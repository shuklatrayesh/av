import { NextResponse } from "next/server";
import { rupeesToPaise } from "@/lib/domain/calculations";
import { requireStudioAuth } from "@/lib/server/auth";
import { createId, logActivity, mutateDB, syncPaymentRemindersForProject } from "@/lib/server/db";
import type { DeliverableStatus } from "@/lib/types";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await req.json();

  const updated = await mutateDB((db) => {
    const proj = db.projects.find((p) => p.id === id);
    if (!proj) return null;
    const now = new Date().toISOString();

    switch (body.action) {
      case "update_project": {
        if (body.status) proj.status = body.status;
        if (body.name) proj.name = String(body.name).trim();
        if (body.notes !== undefined) proj.notes = body.notes;
        if (body.requirements !== undefined) proj.requirements = body.requirements;
        if (body.editingDeadline !== undefined) proj.editingDeadline = body.editingDeadline || undefined;
        if (body.deliveryDeadline !== undefined) proj.deliveryDeadline = body.deliveryDeadline || undefined;
        if (body.baseAgreedAmountRupees !== undefined) {
          proj.baseAgreedAmountPaise = rupeesToPaise(body.baseAgreedAmountRupees);
        }
        if (body.discountRupees !== undefined) {
          proj.discountPaise = Math.max(0, rupeesToPaise(body.discountRupees));
        }
        if (Array.isArray(body.deliveryLinks)) {
          proj.deliveryLinks = body.deliveryLinks;
        }
        if (Array.isArray(body.paymentMilestones)) {
          proj.paymentMilestones = body.paymentMilestones.map((m: { id?: string; label: string; amountRupees: number; dueDate?: string }) => ({
            id: m.id || createId("ms"),
            label: m.label,
            amountPaise: rupeesToPaise(m.amountRupees),
            dueDate: m.dueDate || undefined,
          }));
        }
        proj.updatedAt = now;
        logActivity(db, {
          entityType: "project",
          entityId: proj.id,
          action: "updated",
          summary: `Project "${proj.name}" updated (${proj.status})`,
        });
        syncPaymentRemindersForProject(db, proj.id);
        break;
      }

      case "add_deliverable_line": {
        const lineId = createId("dl");
        const qty = Math.max(0, Number(body.includedQuantity || 0));
        const ratePaise = rupeesToPaise(body.ratePerUnitRupees || 0);
        const line = {
          id: lineId,
          projectId: proj.id,
          deliverableTypeId: body.deliverableTypeId || undefined,
          name: String(body.name || "Deliverable").trim(),
          unitLabel: String(body.unitLabel || "item").trim(),
          pricingModel: body.pricingModel || proj.pricingModel,
          includedQuantity: qty,
          ratePerUnitPaise: ratePaise,
          capturedQuantity: Math.max(0, Number(body.capturedQuantity || 0)),
          editingCompletedQuantity: 0,
          approvedQuantity: 0,
          deliveredQuantity: 0,
          additionalRequestedQuantity: 0,
          approvedChargeableExtraQuantity: 0,
          notes: body.notes || undefined,
          updatedAt: now,
        };
        db.deliverableLines.push(line);

        // Optionally scaffold individual numbered items (e.g., Reel 01 .. Reel 10)
        if (body.generateItems && qty > 0 && qty <= 50) {
          const cap = line.unitLabel.charAt(0).toUpperCase() + line.unitLabel.slice(1);
          for (let i = 1; i <= qty; i++) {
            db.deliverableItems.push({
              id: createId("di"),
              projectId: proj.id,
              lineId,
              code: `${cap} ${String(i).padStart(2, "0")}`,
              title: `${line.name} #${i}`,
              status: "planned",
              isExtra: false,
              chargeable: true,
              updatedAt: now,
            });
          }
        }
        logActivity(db, {
          entityType: "deliverable",
          entityId: lineId,
          action: "added",
          summary: `Added ${qty} × ${line.name} to "${proj.name}"`,
        });
        break;
      }

      case "update_deliverable_line": {
        const line = db.deliverableLines.find((l) => l.id === body.lineId && l.projectId === proj.id);
        if (line) {
          const fields = [
            "includedQuantity",
            "capturedQuantity",
            "editingCompletedQuantity",
            "approvedQuantity",
            "deliveredQuantity",
            "additionalRequestedQuantity",
            "approvedChargeableExtraQuantity",
          ] as const;
          for (const f of fields) {
            if (body[f] !== undefined) line[f] = Math.max(0, Number(body[f]));
          }
          if (body.ratePerUnitRupees !== undefined) {
            line.ratePerUnitPaise = Math.max(0, rupeesToPaise(body.ratePerUnitRupees));
          }
          if (body.notes !== undefined) line.notes = body.notes;
          line.updatedAt = now;
          logActivity(db, {
            entityType: "deliverable",
            entityId: line.id,
            action: "updated",
            summary: `Updated deliverable counts for ${line.name} (${line.deliveredQuantity}/${line.includedQuantity + line.approvedChargeableExtraQuantity} delivered)`,
          });
          syncPaymentRemindersForProject(db, proj.id);
        }
        break;
      }

      case "add_deliverable_item": {
        db.deliverableItems.push({
          id: createId("di"),
          projectId: proj.id,
          lineId: body.lineId,
          code: String(body.code || "Item").trim(),
          title: String(body.title || "Untitled").trim(),
          status: (body.status || "planned") as DeliverableStatus,
          isExtra: Boolean(body.isExtra),
          chargeable: Boolean(body.chargeable ?? true),
          deliveryLink: body.deliveryLink || undefined,
          notes: body.notes || undefined,
          updatedAt: now,
        });
        break;
      }

      case "update_deliverable_items_bulk": {
        const ids: string[] = Array.isArray(body.itemIds) ? body.itemIds : [];
        const newStatus = body.status as DeliverableStatus;
        for (const item of db.deliverableItems) {
          if (item.projectId === proj.id && ids.includes(item.id)) {
            item.status = newStatus;
            item.updatedAt = now;
          }
        }
        // Recount delivered/approved/editing on affected lines if requested
        if (body.syncLineCounts) {
          for (const line of db.deliverableLines.filter((l) => l.projectId === proj.id)) {
            const lineItems = db.deliverableItems.filter((i) => i.lineId === line.id);
            if (lineItems.length > 0) {
              line.editingCompletedQuantity = lineItems.filter((i) =>
                ["ready", "sent_for_review", "revision_requested", "approved", "delivered", "published"].includes(i.status)
              ).length;
              line.approvedQuantity = lineItems.filter((i) =>
                ["approved", "delivered", "published"].includes(i.status)
              ).length;
              line.deliveredQuantity = lineItems.filter((i) =>
                ["delivered", "published"].includes(i.status)
              ).length;
              line.updatedAt = now;
            }
          }
        }
        break;
      }

      case "add_adjustment": {
        const amountPaise = rupeesToPaise(body.amountRupees || 0);
        if (amountPaise !== 0) {
          db.deliverableAdjustments.push({
            id: createId("adj"),
            projectId: proj.id,
            label: String(body.label || "Approved scope change").trim(),
            amountPaise,
            approvedByOwner: true,
            approvedAt: now,
            note: body.note || undefined,
          });
          logActivity(db, {
            entityType: "project",
            entityId: proj.id,
            action: "adjustment_added",
            summary: `Approved adjustment "${body.label}" on "${proj.name}"`,
          });
        }
        break;
      }

      case "add_task": {
        db.tasks.push({
          id: createId("tsk"),
          projectId: proj.id,
          title: String(body.title || "").trim(),
          dueDate: body.dueDate || undefined,
          completed: false,
        });
        break;
      }

      case "toggle_task": {
        const task = db.tasks.find((t) => t.id === body.taskId && t.projectId === proj.id);
        if (task) {
          task.completed = !task.completed;
          task.completedAt = task.completed ? now : undefined;
        }
        break;
      }

      case "delete_task": {
        db.tasks = db.tasks.filter((t) => !(t.id === body.taskId && t.projectId === proj.id));
        break;
      }
    }

    return proj;
  });

  if (!updated) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  return NextResponse.json({ project: updated });
}
