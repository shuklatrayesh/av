import { NextResponse } from "next/server";
import { normalizePhone, rupeesToPaise } from "@/lib/domain/calculations";
import { requireStudioAuth } from "@/lib/server/auth";
import { createId, logActivity, mutateDB } from "@/lib/server/db";
import type { EnquiryStatus } from "@/lib/types";

export async function POST(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  if (!body.customerName || !body.phone || !body.serviceName) {
    return NextResponse.json({ error: "Name, phone, and service are required." }, { status: 400 });
  }

  const now = new Date().toISOString();
  const normalized = normalizePhone(body.phone);
  const created = await mutateDB((db) => {
    const match = db.clients.find((c) => c.normalizedPhone === normalized);
    const id = createId("enq");
    const enquiry = {
      id,
      clientId: body.clientId || match?.id,
      customerName: String(body.customerName).trim(),
      businessName: body.businessName?.trim() || undefined,
      phone: String(body.phone).trim(),
      normalizedPhone: normalized,
      email: body.email?.trim() || undefined,
      source: body.source || "phone",
      serviceId: body.serviceId || undefined,
      serviceName: String(body.serviceName).trim(),
      preferredDate: body.preferredDate || undefined,
      preferredTime: body.preferredTime || undefined,
      dateUndecided: !body.preferredDate,
      location: body.location?.trim() || undefined,
      approxBudget: body.approxBudget?.trim() || undefined,
      estimatedValuePaise: body.estimatedValueRupees ? rupeesToPaise(body.estimatedValueRupees) : undefined,
      requirements: body.requirements?.trim() || "",
      preferredContact: body.preferredContact || "whatsapp",
      notes: body.notes?.trim() || undefined,
      followUpDate: body.followUpDate || undefined,
      status: (body.status || "new") as EnquiryStatus,
      privacyConsent: true,
      createdAt: now,
      updatedAt: now,
    };
    db.enquiries.unshift(enquiry);
    logActivity(db, {
      entityType: "enquiry",
      entityId: id,
      action: "created",
      summary: `Manual enquiry (${enquiry.source}) added for ${enquiry.customerName}`,
    });
    return enquiry;
  });

  return NextResponse.json({ enquiry: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "Missing enquiry ID." }, { status: 400 });

  const updated = await mutateDB((db) => {
    const enq = db.enquiries.find((e) => e.id === body.id);
    if (!enq) return null;
    if (body.status) enq.status = body.status;
    if (body.notes !== undefined) enq.notes = body.notes;
    if (body.followUpDate !== undefined) enq.followUpDate = body.followUpDate || undefined;
    if (body.estimatedValueRupees !== undefined) {
      enq.estimatedValuePaise = body.estimatedValueRupees ? rupeesToPaise(body.estimatedValueRupees) : undefined;
    }
    if (body.requirements !== undefined) enq.requirements = body.requirements;
    enq.updatedAt = new Date().toISOString();
    logActivity(db, {
      entityType: "enquiry",
      entityId: enq.id,
      action: "updated",
      summary: `Enquiry for ${enq.customerName} updated (${enq.status})`,
    });
    return enq;
  });

  if (!updated) return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
  return NextResponse.json({ enquiry: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing ID." }, { status: 400 });

  await mutateDB((db) => {
    db.enquiries = db.enquiries.filter((e) => e.id !== id);
  });
  return NextResponse.json({ ok: true });
}
