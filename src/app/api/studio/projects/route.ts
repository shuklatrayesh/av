import { NextResponse } from "next/server";
import { rupeesToPaise } from "@/lib/domain/calculations";
import { requireStudioAuth } from "@/lib/server/auth";
import { createId, logActivity, mutateDB } from "@/lib/server/db";

export async function POST(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  if (!body.clientId || !body.name) {
    return NextResponse.json({ error: "Client and project name are required." }, { status: 400 });
  }

  const now = new Date().toISOString();
  const project = await mutateDB((db) => {
    const id = createId("proj");
    const created = {
      id,
      clientId: body.clientId,
      name: String(body.name).trim(),
      serviceId: body.serviceId || undefined,
      serviceName: body.serviceName || "Custom Creative Project",
      status: body.status || "planning",
      pricingModel: body.pricingModel || "fixed",
      baseAgreedAmountPaise: body.agreedAmountRupees ? rupeesToPaise(body.agreedAmountRupees) : 0,
      discountPaise: 0,
      paymentMilestones: [],
      editingDeadline: body.editingDeadline || undefined,
      deliveryDeadline: body.deliveryDeadline || undefined,
      requirements: body.requirements || undefined,
      deliveryLinks: [],
      notes: body.notes || undefined,
      createdAt: now,
      updatedAt: now,
    };
    db.projects.unshift(created);
    logActivity(db, {
      entityType: "project",
      entityId: id,
      action: "created",
      summary: `Project created: ${created.name}`,
    });
    return created;
  });

  return NextResponse.json({ project }, { status: 201 });
}
