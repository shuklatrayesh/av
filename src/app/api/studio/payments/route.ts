import { NextResponse } from "next/server";
import { formatINR, rupeesToPaise } from "@/lib/domain/calculations";
import { requireStudioAuth } from "@/lib/server/auth";
import { createId, logActivity, mutateDB, syncPaymentRemindersForProject } from "@/lib/server/db";
import { paymentSchema } from "@/lib/server/validation";

export async function POST(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = paymentSchema.safeParse({
    ...body,
    amountRupees: Number(body.amountRupees),
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payment details." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  // Refunds are stored as negative paise so ledger sums stay exact.
  const signedPaise =
    d.kind === "refund"
      ? -Math.abs(rupeesToPaise(d.amountRupees))
      : rupeesToPaise(d.amountRupees);

  const result = await mutateDB((db) => {
    // Duplicate guard: same project + same amount + same date + same method within existing records
    if (!d.allowDuplicate) {
      const dup = db.payments.find(
        (p) =>
          p.projectId === d.projectId &&
          p.amountPaise === signedPaise &&
          p.date === d.date &&
          p.method === d.method &&
          (d.reference ? p.reference === d.reference : true)
      );
      if (dup) {
        return {
          status: 409 as const,
          error: `A matching payment of ${formatINR(signedPaise)} on ${d.date} already exists. Confirm if this is a second payment.`,
        };
      }
    }

    const seq = db.settings.nextReceiptSeq++;
    const receiptNumber = `${db.settings.receiptPrefix}-${new Date().getFullYear()}-${String(seq).padStart(3, "0")}`;
    const id = createId("pay");

    // Screenshot upload never automatically marks payment as verified.
    const verificationStatus =
      d.verificationStatus ||
      (d.screenshotUrl ? "pending_verification" : "recorded");

    const payment = {
      id,
      clientId: d.clientId,
      projectId: d.projectId,
      amountPaise: signedPaise,
      kind: d.kind,
      method: d.method,
      date: d.date,
      reference: d.reference || undefined,
      screenshotUrl: d.screenshotUrl || undefined,
      verificationStatus,
      privateNote: d.privateNote || undefined,
      receiptNumber,
      createdAt: new Date().toISOString(),
    };
    db.payments.unshift(payment);

    // Automatically cancel pending payment reminders when project balance hits zero!
    const cancelledReminders = syncPaymentRemindersForProject(db, d.projectId);

    const proj = db.projects.find((p) => p.id === d.projectId);
    logActivity(db, {
      entityType: "payment",
      entityId: id,
      action: d.kind === "refund" ? "refunded" : "recorded",
      summary: `${d.kind === "refund" ? "Refund" : "Payment"} ${formatINR(Math.abs(signedPaise))} (${d.method.toUpperCase()}) recorded for "${proj?.name || d.projectId}"${cancelledReminders > 0 ? ` — ${cancelledReminders} payment reminder(s) stopped` : ""}`,
    });

    return { status: 201 as const, payment, cancelledReminders };
  });

  return NextResponse.json(result, { status: result.status });
}

export async function PATCH(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  if (!body.id) return NextResponse.json({ error: "Missing payment ID." }, { status: 400 });

  const updated = await mutateDB((db) => {
    const pay = db.payments.find((p) => p.id === body.id);
    if (!pay) return null;
    if (body.verificationStatus) pay.verificationStatus = body.verificationStatus;
    if (body.privateNote !== undefined) pay.privateNote = body.privateNote;
    logActivity(db, {
      entityType: "payment",
      entityId: pay.id,
      action: "updated",
      summary: `Payment ${pay.receiptNumber || pay.id} updated (${pay.verificationStatus})`,
    });
    return pay;
  });

  if (!updated) return NextResponse.json({ error: "Payment not found." }, { status: 404 });
  return NextResponse.json({ payment: updated });
}

export async function DELETE(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing ID." }, { status: 400 });

  await mutateDB((db) => {
    const target = db.payments.find((p) => p.id === id);
    if (!target) return;
    db.payments = db.payments.filter((p) => p.id !== id);
    logActivity(db, {
      entityType: "payment",
      entityId: id,
      action: "deleted",
      summary: `Payment ${target.receiptNumber || id} (${formatINR(target.amountPaise)}) deleted by owner`,
    });
  });

  return NextResponse.json({ ok: true });
}
