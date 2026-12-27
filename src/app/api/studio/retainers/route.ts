import { NextResponse } from "next/server";
import { addDays, rupeesToPaise } from "@/lib/domain/calculations";
import { requireStudioAuth } from "@/lib/server/auth";
import { createId, logActivity, mutateDB } from "@/lib/server/db";

export async function POST(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  const now = new Date().toISOString();

  // Generate next monthly cycle without overwriting previous months!
  if (body.action === "generate_cycle" && body.id) {
    const result = await mutateDB((db) => {
      const pkg = db.recurringPackages.find((r) => r.id === body.id);
      if (!pkg) return { status: 404 as const, error: "Package not found." };

      const periodLabel = body.periodLabel || new Date().toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
      const periodKey = body.periodKey || new Date().toISOString().slice(0, 7);
      const projId = createId("proj");

      const project = {
        id: projId,
        clientId: pkg.clientId,
        recurringPackageId: pkg.id,
        billingPeriodLabel: periodLabel,
        name: `${pkg.title} — ${periodLabel}`,
        serviceName: pkg.serviceName,
        status: "planning" as const,
        pricingModel: "monthly_package" as const,
        baseAgreedAmountPaise: pkg.monthlyAmountPaise,
        discountPaise: 0,
        paymentMilestones: [
          {
            id: createId("ms"),
            label: `${periodLabel} Retainer`,
            amountPaise: pkg.monthlyAmountPaise,
            dueDate: addDays(new Date().toISOString().slice(0, 10), 7),
          },
        ],
        requirements: pkg.promisedSummary,
        deliveryLinks: [],
        createdAt: now,
        updatedAt: now,
      };
      db.projects.unshift(project);

      for (const def of pkg.defaultDeliverables) {
        db.deliverableLines.push({
          id: createId("dl"),
          projectId: projId,
          name: def.name,
          unitLabel: def.unitLabel,
          pricingModel: "monthly_package",
          includedQuantity: def.quantity,
          ratePerUnitPaise: def.ratePerUnitPaise,
          capturedQuantity: 0,
          editingCompletedQuantity: 0,
          approvedQuantity: 0,
          deliveredQuantity: 0,
          additionalRequestedQuantity: 0,
          approvedChargeableExtraQuantity: 0,
          updatedAt: now,
        });
      }

      pkg.lastGeneratedPeriod = periodKey;
      pkg.nextRenewalDate = addDays(pkg.nextRenewalDate, 30);
      pkg.updatedAt = now;

      logActivity(db, {
        entityType: "project",
        entityId: projId,
        action: "monthly_cycle_generated",
        summary: `Generated monthly cycle "${project.name}" (previous months preserved)`,
      });

      return { status: 201 as const, project, package: pkg };
    });
    return NextResponse.json(result, { status: result.status });
  }

  // Create new recurring package
  if (!body.clientId || !body.title) {
    return NextResponse.json({ error: "Client and package title are required." }, { status: 400 });
  }

  const pkg = await mutateDB((db) => {
    const id = createId("ret");
    const created = {
      id,
      clientId: body.clientId,
      title: String(body.title).trim(),
      serviceName: body.serviceName || "Social Media Content Creation",
      monthlyAmountPaise: rupeesToPaise(body.monthlyAmountRupees || 0),
      billingDay: Math.min(28, Math.max(1, Number(body.billingDay || 1))),
      startDate: body.startDate || new Date().toISOString().slice(0, 10),
      nextRenewalDate: body.nextRenewalDate || addDays(new Date().toISOString().slice(0, 10), 30),
      carryForwardAgreed: Boolean(body.carryForwardAgreed),
      promisedSummary: body.promisedSummary || "",
      defaultDeliverables: Array.isArray(body.defaultDeliverables) ? body.defaultDeliverables : [],
      active: true,
      notes: body.notes || undefined,
      createdAt: now,
      updatedAt: now,
    };
    db.recurringPackages.unshift(created);
    return created;
  });

  return NextResponse.json({ package: pkg }, { status: 201 });
}
