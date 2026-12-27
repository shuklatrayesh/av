"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Download,
  FileText,
  MessageCircle,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";
import {
  buildWhatsAppUrl,
  calculateProjectFinancials,
  formatDateIN,
  formatINR,
  paiseToRupees,
  todayIST,
} from "@/lib/domain/calculations";
import { StatusBadge } from "@/components/studio/StatusBadge";
import { useStudio } from "@/components/studio/StudioContext";
import type { BusinessDocument, DocumentKind } from "@/lib/types";

function MoneyContent() {
  const params = useSearchParams();
  const [tab, setTab] = useState(params.get("tab") || "overview");
  const [payFilter, setPayFilter] = useState("all");
  const { data, refresh, openQuickAction, toast } = useStudio();

  // Document creator state
  const [docKind, setDocKind] = useState<DocumentKind>("quotation");
  const [docClientId, setDocClientId] = useState("");
  const [docProjectId, setDocProjectId] = useState("");
  const [docDueDate, setDocDueDate] = useState(todayIST());
  const [docItemLabel, setDocItemLabel] = useState("Instagram Reels Package");
  const [docItemQty, setDocItemQty] = useState("10");
  const [docItemRate, setDocItemRate] = useState("800");
  const [docDiscount, setDocDiscount] = useState("0");
  const [docTax, setDocTax] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<BusinessDocument | null>(null);

  const today = todayIST();
  const thisMonth = today.slice(0, 7);

  const stats = useMemo(() => {
    if (!data) return null;
    let toCollectPaise = 0;
    let overduePaise = 0;
    let contractedTotalPaise = 0;

    const projectSummaries = data.projects
      .filter((p) => p.status !== "cancelled")
      .map((p) => {
        const fin = calculateProjectFinancials({
          project: p,
          deliverableLines: data.deliverableLines,
          adjustments: data.deliverableAdjustments,
          payments: data.payments,
          expenses: data.expenses,
          asOfDate: today,
        });
        contractedTotalPaise += fin.updatedTotalPaise;
        if (fin.balanceDuePaise > 0) toCollectPaise += fin.balanceDuePaise;
        overduePaise += fin.overdueAmountPaise;
        return { project: p, fin, client: data.clients.find((c) => c.id === p.clientId) };
      });

    const receivedThisMonthPaise = data.payments
      .filter((p) => p.date.startsWith(thisMonth))
      .reduce((acc, p) => acc + p.amountPaise, 0);

    const totalReceivedPaise = data.payments.reduce((acc, p) => acc + p.amountPaise, 0);
    const totalExpensesPaise = data.expenses.reduce((acc, e) => acc + e.amountPaise, 0);

    return {
      toCollectPaise,
      overduePaise,
      receivedThisMonthPaise,
      contractedTotalPaise,
      totalReceivedPaise,
      totalExpensesPaise,
      projectMarginPaise: contractedTotalPaise - totalExpensesPaise,
      actualCashNetPaise: totalReceivedPaise - totalExpensesPaise,
      projectSummaries,
    };
  }, [data, today, thisMonth]);

  if (!data || !stats) return null;

  const filteredSummaries = stats.projectSummaries.filter(({ fin }) => {
    if (payFilter === "all") return true;
    return fin.paymentState === payFilter;
  });

  async function createDocument(e: React.FormEvent) {
    e.preventDefault();
    const client = data!.clients.find((c) => c.id === docClientId) || data!.clients[0];
    if (!client) {
      toast("Add a client first before creating documents.", "error");
      return;
    }
    const res = await fetch("/api/studio/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: docKind,
        clientId: client.id,
        projectId: docProjectId || undefined,
        dueDate: docDueDate || undefined,
        discountRupees: Number(docDiscount || 0),
        taxEnabled: docTax,
        items: [{ label: docItemLabel, quantity: Number(docItemQty), unitLabel: "unit", rateRupees: Number(docItemRate) }],
      }),
    });
    const json = await res.json();
    if (res.ok) {
      await refresh();
      setPreviewDoc(json.document);
      toast(`Created ${json.document.number}`);
    } else {
      toast(json.error || "Could not create document.", "error");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-semibold text-[#202124]">Money</h1>
          <p className="text-xs text-[#686C73]">Track pending balances, UPI/cash payments, expenses, and branded invoices.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => openQuickAction("expense")} className="inline-flex items-center gap-1 rounded-md border border-border-warm bg-white px-3 py-1.5 text-xs font-medium hover:border-accent">
            <Plus className="h-3.5 w-3.5" /> Expense
          </button>
          <button type="button" onClick={() => openQuickAction("payment")} className="inline-flex items-center gap-1 rounded-md bg-ink px-3.5 py-1.5 text-xs font-medium text-paper hover:bg-accent">
            <Plus className="h-3.5 w-3.5" /> Record Payment
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 no-print">
        <div className="studio-card rounded-lg p-4">
          <p className="text-xs text-muted">To Collect</p>
          <p className="mt-1 text-2xl font-semibold text-ink">{formatINR(stats.toCollectPaise)}</p>
          <p className={`text-[11px] mt-0.5 ${stats.overduePaise > 0 ? "text-danger font-medium" : "text-muted"}`}>
            {formatINR(stats.overduePaise)} overdue
          </p>
        </div>
        <div className="studio-card rounded-lg p-4">
          <p className="text-xs text-muted">Received This Month</p>
          <p className="mt-1 text-2xl font-semibold text-success">{formatINR(stats.receivedThisMonthPaise)}</p>
          <p className="text-[11px] text-muted mt-0.5">All-time cash: {formatINR(stats.totalReceivedPaise)}</p>
        </div>
        <div className="studio-card rounded-lg p-4">
          <p className="text-xs text-muted">Recorded Expenses</p>
          <p className="mt-1 text-2xl font-semibold text-ink">{formatINR(stats.totalExpensesPaise)}</p>
          <p className="text-[11px] text-muted mt-0.5">{data.expenses.length} entries</p>
        </div>
        <div className="studio-card rounded-lg p-4">
          <p className="text-xs text-muted">Actual Cash Net</p>
          <p className="mt-1 text-2xl font-semibold text-ink">{formatINR(stats.actualCashNetPaise)}</p>
          <p className="text-[11px] text-muted mt-0.5">Projected margin: {formatINR(stats.projectMarginPaise)}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-warm no-print">
        <div className="flex flex-wrap gap-1">
          {[
            { k: "overview", l: "Balances" },
            { k: "payments", l: `Payments (${data.payments.length})` },
            { k: "expenses", l: `Expenses (${data.expenses.length})` },
            { k: "docs", l: `Quotations & Invoices (${data.documents.length})` },
          ].map((t) => (
            <button
              key={t.k}
              type="button"
              onClick={() => setTab(t.k)}
              className={`px-4 py-2 text-xs font-medium border-b-2 transition-colors ${
                tab === t.k ? "border-accent text-accent" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {t.l}
            </button>
          ))}
        </div>
        <div className="flex gap-2 pb-1">
          <a href="/api/studio/export?type=payments_csv" className="inline-flex items-center gap-1 text-[11px] text-graphite hover:text-ink">
            <Download className="h-3.5 w-3.5" /> Payments CSV
          </a>
          <a href="/api/studio/export?type=expenses_csv" className="inline-flex items-center gap-1 text-[11px] text-graphite hover:text-ink">
            <Download className="h-3.5 w-3.5" /> Expenses CSV
          </a>
        </div>
      </div>

      {/* Balances Tab */}
      {tab === "overview" && (
        <div className="space-y-3 no-print">
          <div className="flex flex-wrap gap-1.5">
            {["all", "overdue", "unpaid", "partially_paid", "paid", "overpaid"].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setPayFilter(f)}
                className={`px-3 py-1 rounded-full text-[11px] border capitalize ${
                  payFilter === f ? "bg-ink text-paper border-ink" : "bg-white border-border-warm text-graphite"
                }`}
              >
                {f.replace(/_/g, " ")}
              </button>
            ))}
          </div>

          <div className="studio-card rounded-lg divide-y divide-border-warm">
            {filteredSummaries.map(({ project, fin, client }) => (
              <div key={project.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/studio/work/${project.id}`} className="text-sm font-semibold text-ink hover:text-accent">
                      {project.name}
                    </Link>
                    <StatusBadge
                      status={fin.updatedTotalPaise === 0 && fin.balanceDuePaise === 0 ? "completed" : fin.paymentState}
                      customLabel={fin.updatedTotalPaise === 0 && fin.balanceDuePaise === 0 ? "No balance" : undefined}
                    />
                  </div>
                  <p className="text-xs text-muted">
                    {client?.name} · Agreed {formatINR(fin.updatedTotalPaise)} · Received {formatINR(fin.amountReceivedPaise)}
                    {fin.nextDueDate ? ` · Next due ${formatDateIN(fin.nextDueDate)}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink mr-2">
                    {fin.balanceDuePaise < 0 ? `Credit ${formatINR(fin.overpaymentCreditPaise)}` : `${formatINR(fin.balanceDuePaise)} due`}
                  </span>
                  {fin.balanceDuePaise > 0 && client && (
                    <a
                      href={buildWhatsAppUrl(
                        client.phone,
                        `Hello ${client.name}, friendly reminder regarding ${project.name}. Remaining balance: ${formatINR(fin.balanceDuePaise)}. ${data.settings.upiId ? `UPI ID: ${data.settings.upiId}.` : ""} Thank you! — AV Films`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-border-warm px-2.5 py-1.5 text-xs text-success hover:bg-success/5"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Remind
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payments Tab */}
      {tab === "payments" && (
        <div className="studio-card rounded-lg divide-y divide-border-warm no-print">
          {data.payments.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted">No payments recorded yet.</p>
          ) : (
            data.payments.map((pay) => {
              const cli = data.clients.find((c) => c.id === pay.clientId);
              const proj = data.projects.find((p) => p.id === pay.projectId);
              return (
                <div key={pay.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {formatINR(pay.amountPaise)} · <span className="uppercase">{pay.method}</span> · {pay.kind}
                    </p>
                    <p className="text-muted">
                      {cli?.name} · {proj?.name} · {formatDateIN(pay.date)} {pay.receiptNumber ? `· ${pay.receiptNumber}` : ""} {pay.reference ? `· Ref: ${pay.reference}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={pay.verificationStatus} />
                    {pay.verificationStatus !== "verified" && (
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch("/api/studio/payments", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: pay.id, verificationStatus: "verified" }),
                          });
                          await refresh();
                          toast("Payment marked verified.");
                        }}
                        className="rounded border border-success/30 text-success px-2 py-1 hover:bg-success/10"
                      >
                        Verify
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Delete payment ${pay.receiptNumber || ""} (${formatINR(pay.amountPaise)})?`)) return;
                        await fetch(`/api/studio/payments?id=${pay.id}`, { method: "DELETE" });
                        await refresh();
                        toast("Payment deleted.");
                      }}
                      className="text-muted hover:text-danger p-1"
                      aria-label="Delete payment"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Expenses Tab */}
      {tab === "expenses" && (
        <div className="studio-card rounded-lg divide-y divide-border-warm no-print">
          {data.expenses.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted">No expenses logged yet.</p>
          ) : (
            data.expenses.map((ex) => {
              const proj = ex.projectId ? data.projects.find((p) => p.id === ex.projectId) : null;
              return (
                <div key={ex.id} className="p-4 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="text-sm font-medium text-ink">{ex.title}</p>
                    <p className="text-muted">{formatDateIN(ex.date)} · {ex.category.replace(/_/g, " ")} · {proj?.name || "General business"}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-ink">{formatINR(ex.amountPaise)}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm(`Remove expense "${ex.title}"?`)) return;
                        await fetch(`/api/studio/expenses?id=${ex.id}`, { method: "DELETE" });
                        await refresh();
                      }}
                      className="text-muted hover:text-danger"
                      aria-label="Delete expense"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Documents Tab */}
      {tab === "docs" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <form onSubmit={createDocument} className="lg:col-span-5 studio-card rounded-lg p-5 space-y-3 text-xs no-print">
            <h2 className="text-sm font-semibold text-ink">Create Branded Document</h2>
            <div className="grid grid-cols-3 gap-2">
              {(["quotation", "invoice", "receipt"] as DocumentKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setDocKind(k)}
                  className={`py-1.5 rounded border capitalize font-medium ${docKind === k ? "bg-ink text-paper border-ink" : "border-border-warm text-graphite"}`}
                >
                  {k}
                </button>
              ))}
            </div>
            <select value={docClientId || data.clients[0]?.id || ""} onChange={(e) => setDocClientId(e.target.value)} className="w-full rounded border border-border-warm px-3 py-2">
              {data.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={docProjectId} onChange={(e) => setDocProjectId(e.target.value)} className="w-full rounded border border-border-warm px-3 py-2">
              <option value="">Link to project (optional)</option>
              {data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input required value={docItemLabel} onChange={(e) => setDocItemLabel(e.target.value)} placeholder="Service / line item description" className="w-full rounded border border-border-warm px-3 py-2" />
            <div className="grid grid-cols-3 gap-2">
              <input required type="number" min="1" value={docItemQty} onChange={(e) => setDocItemQty(e.target.value)} placeholder="Qty" className="rounded border border-border-warm px-2.5 py-2" />
              <input required type="number" min="0" value={docItemRate} onChange={(e) => setDocItemRate(e.target.value)} placeholder="Rate ₹" className="rounded border border-border-warm px-2.5 py-2" />
              <input type="number" min="0" value={docDiscount} onChange={(e) => setDocDiscount(e.target.value)} placeholder="Discount ₹" className="rounded border border-border-warm px-2.5 py-2" />
            </div>
            <input type="date" value={docDueDate} onChange={(e) => setDocDueDate(e.target.value)} className="w-full rounded border border-border-warm px-3 py-2" />
            {data.settings.gstNumber ? (
              <label className="inline-flex items-center gap-2 text-graphite">
                <input type="checkbox" checked={docTax} onChange={(e) => setDocTax(e.target.checked)} className="accent-accent" />
                Include GST ({data.settings.gstRatePercent}%)
              </label>
            ) : (
              <p className="text-[11px] text-muted">GST is hidden because no GST number is configured in Settings.</p>
            )}
            <button type="submit" className="w-full rounded bg-ink text-paper py-2.5 font-medium hover:bg-accent">
              Generate {docKind}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <div className="studio-card rounded-lg divide-y divide-border-warm no-print">
              {data.documents.map((doc) => {
                const cli = data.clients.find((c) => c.id === doc.clientId);
                return (
                  <div key={doc.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-ink">{doc.number} <span className="uppercase text-accent">({doc.kind})</span></p>
                      <p className="text-muted">{cli?.name} · {formatDateIN(doc.issueDate)} · Total {formatINR(doc.totalPaise)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="inline-flex items-center gap-1 rounded border border-border-warm px-3 py-1.5 font-medium hover:bg-linen"
                    >
                      <FileText className="h-3.5 w-3.5" /> View / PDF
                    </button>
                  </div>
                );
              })}
            </div>

            {previewDoc && (
              <div className="print-sheet rounded-lg border border-border-warm bg-white p-6 sm:p-8 space-y-6 shadow-sm">
                <div className="flex items-start justify-between gap-4 border-b border-border-warm pb-4">
                  <div className="flex items-center gap-3">
                    <img src={data.settings.logoUrl} alt="AV Films" className="h-11 w-11 object-contain" />
                    <div>
                      <p className="font-display text-2xl font-semibold text-ink">{data.settings.businessName}</p>
                      <p className="text-xs text-muted">{data.settings.location} · {data.settings.primaryPhone}</p>
                      {previewDoc.taxEnabled && data.settings.gstNumber && (
                        <p className="text-[11px] text-muted">GSTIN: {data.settings.gstNumber}</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-mono-tabular uppercase tracking-widest text-accent">{previewDoc.kind}</p>
                    <p className="text-sm font-semibold text-ink">{previewDoc.number}</p>
                    <p className="text-[11px] text-muted">Date: {formatDateIN(previewDoc.issueDate)}</p>
                  </div>
                </div>

                <div className="text-xs text-graphite">
                  <p className="text-muted">Bill to:</p>
                  <p className="text-sm font-semibold text-ink">
                    {data.clients.find((c) => c.id === previewDoc.clientId)?.name}
                  </p>
                  <p>{data.clients.find((c) => c.id === previewDoc.clientId)?.phone}</p>
                </div>

                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border-warm text-left text-muted">
                      <th className="py-2">Description</th>
                      <th className="py-2 text-right">Qty</th>
                      <th className="py-2 text-right">Rate</th>
                      <th className="py-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-warm">
                    {previewDoc.items.map((it, i) => (
                      <tr key={i}>
                        <td className="py-2.5 text-ink">{it.label}</td>
                        <td className="py-2.5 text-right">{it.quantity}</td>
                        <td className="py-2.5 text-right">₹{paiseToRupees(it.ratePaise)}</td>
                        <td className="py-2.5 text-right font-medium">{formatINR(it.amountPaise)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="ml-auto max-w-xs space-y-1 text-xs">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatINR(previewDoc.subtotalPaise)}</span></div>
                  {previewDoc.discountPaise > 0 && (
                    <div className="flex justify-between text-success"><span>Discount</span><span>-{formatINR(previewDoc.discountPaise)}</span></div>
                  )}
                  {previewDoc.taxEnabled && (
                    <div className="flex justify-between"><span>GST ({previewDoc.taxRatePercent}%)</span><span>{formatINR(previewDoc.taxAmountPaise)}</span></div>
                  )}
                  <div className="flex justify-between border-t border-border-warm pt-1.5 text-sm font-semibold text-ink">
                    <span>Total</span><span>{formatINR(previewDoc.totalPaise)}</span>
                  </div>
                </div>

                <div className="border-t border-border-warm pt-3 text-[11px] text-muted space-y-1">
                  {data.settings.upiId && <p>Payment via UPI: <strong className="text-ink">{data.settings.upiId}</strong> ({data.settings.paymentReceivingName})</p>}
                  {previewDoc.paymentTerms && <p>{previewDoc.paymentTerms}</p>}
                </div>

                <div className="flex justify-end gap-2 no-print">
                  <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded bg-ink text-paper px-4 py-2 text-xs font-medium hover:bg-accent">
                    <Printer className="h-3.5 w-3.5" /> Print / Save PDF
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MoneyPage() {
  return (
    <Suspense fallback={<p className="py-12 text-center text-sm text-muted">Loading money...</p>}>
      <MoneyContent />
    </Suspense>
  );
}
