import { NextResponse } from "next/server";
import { rupeesToPaise, todayIST } from "@/lib/domain/calculations";
import { requireStudioAuth } from "@/lib/server/auth";
import { createId, logActivity, mutateDB } from "@/lib/server/db";
import type { DocumentKind, DocumentLineItem } from "@/lib/types";

export async function POST(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  const kind = (body.kind || "quotation") as DocumentKind;
  if (!body.clientId || !Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json(
      { error: "Client and at least one line item are required." },
      { status: 400 }
    );
  }

  const doc = await mutateDB((db) => {
    const year = new Date().getFullYear();
    let number = "";
    if (kind === "quotation") {
      const seq = db.settings.nextQuotationSeq++;
      number = `${db.settings.quotationPrefix}-${year}-${String(seq).padStart(3, "0")}`;
    } else if (kind === "invoice") {
      const seq = db.settings.nextInvoiceSeq++;
      number = `${db.settings.invoicePrefix}-${year}-${String(seq).padStart(3, "0")}`;
    } else {
      const seq = db.settings.nextReceiptSeq++;
      number = `${db.settings.receiptPrefix}-${year}-${String(seq).padStart(3, "0")}`;
    }

    const items: DocumentLineItem[] = body.items.map(
      (it: { label: string; quantity: number; unitLabel?: string; rateRupees: number }) => {
        const qty = Math.max(0, Number(it.quantity || 1));
        const ratePaise = rupeesToPaise(it.rateRupees || 0);
        return {
          label: String(it.label || "Service").trim(),
          quantity: qty,
          unitLabel: it.unitLabel || "item",
          ratePaise,
          amountPaise: Math.round(qty * ratePaise),
        };
      }
    );

    const subtotalPaise = items.reduce((s, i) => s + i.amountPaise, 0);
    const discountPaise = Math.max(0, rupeesToPaise(body.discountRupees || 0));
    const taxableBase = Math.max(0, subtotalPaise - discountPaise);
    const taxEnabled = Boolean(body.taxEnabled && db.settings.gstNumber);
    const taxRatePercent = taxEnabled ? Number(body.taxRatePercent ?? db.settings.gstRatePercent ?? 18) : 0;
    const taxAmountPaise = taxEnabled ? Math.round((taxableBase * taxRatePercent) / 100) : 0;
    const totalPaise = taxableBase + taxAmountPaise;
    const amountPaidPaise = body.amountPaidRupees ? rupeesToPaise(body.amountPaidRupees) : 0;

    let version = 1;
    if (body.supersedesId) {
      const prev = db.documents.find((d) => d.id === body.supersedesId);
      if (prev) version = prev.version + 1;
    }

    const id = createId("doc");
    const created = {
      id,
      kind,
      number,
      version,
      clientId: body.clientId,
      projectId: body.projectId || undefined,
      issueDate: body.issueDate || todayIST(),
      dueDate: body.dueDate || undefined,
      items,
      subtotalPaise,
      discountPaise,
      taxEnabled,
      taxLabel: taxEnabled ? "GST" : undefined,
      taxRatePercent: taxEnabled ? taxRatePercent : undefined,
      taxAmountPaise,
      totalPaise,
      advanceExpectedPaise: body.advanceExpectedRupees ? rupeesToPaise(body.advanceExpectedRupees) : undefined,
      amountPaidPaise,
      balanceDuePaise: totalPaise - amountPaidPaise,
      paymentTerms: body.paymentTerms || db.settings.defaultPaymentTerms,
      customerNotes: body.customerNotes || undefined,
      status: (kind === "receipt" ? "paid" : body.status || "sent") as "draft" | "sent" | "accepted" | "paid" | "cancelled",
      supersedesId: body.supersedesId || undefined,
      createdAt: new Date().toISOString(),
    };
    db.documents.unshift(created);
    logActivity(db, {
      entityType: "document",
      entityId: id,
      action: "created",
      summary: `Created ${kind} ${number} (v${version})`,
    });
    return created;
  });

  return NextResponse.json({ document: doc }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireStudioAuth();
  if (auth.error) return auth.error;

  const body = await req.json();
  const updated = await mutateDB((db) => {
    const doc = db.documents.find((d) => d.id === body.id);
    if (!doc) return null;
    if (body.status) doc.status = body.status;
    return doc;
  });

  if (!updated) return NextResponse.json({ error: "Document not found." }, { status: 404 });
  return NextResponse.json({ document: updated });
}
