"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckSquare,
  ExternalLink,
  MessageCircle,
  Phone,
  Plus,
  Square,
  Trash2,
} from "lucide-react";
import {
  buildWhatsAppUrl,
  calculateDeliverableLine,
  calculateProjectFinancials,
  formatDateIN,
  formatINR,
  paiseToRupees,
} from "@/lib/domain/calculations";
import { StatusBadge } from "@/components/studio/StatusBadge";
import { useStudio } from "@/components/studio/StudioContext";
import type { DeliverableStatus, ProjectStatus } from "@/lib/types";

const PROJECT_STATUSES: ProjectStatus[] = [
  "planning",
  "scheduled",
  "shooting",
  "shoot_completed",
  "editing",
  "client_review",
  "revisions",
  "ready_for_delivery",
  "delivered",
  "completed",
  "on_hold",
  "cancelled",
];

const ITEM_STATUSES: DeliverableStatus[] = [
  "planned",
  "shot",
  "editing",
  "ready",
  "sent_for_review",
  "revision_requested",
  "approved",
  "delivered",
  "published",
];

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const { data, refresh, openQuickAction, toast } = useStudio();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<DeliverableStatus>("delivered");
  const [newTask, setNewTask] = useState("");
  const [newLinkLabel, setNewLinkLabel] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");

  // Add deliverable line form
  const [showAddLine, setShowAddLine] = useState(false);
  const [lineName, setLineName] = useState("Instagram Reels");
  const [lineUnit, setLineUnit] = useState("reel");
  const [lineQty, setLineQty] = useState("10");
  const [lineRate, setLineRate] = useState("800");
  const [genItems, setGenItems] = useState(true);

  const project = data?.projects.find((p) => p.id === params.id);
  const client = data?.clients.find((c) => c.id === project?.clientId);
  const booking = data?.bookings.find((b) => b.id === project?.bookingId);

  const fin = useMemo(() => {
    if (!data || !project) return null;
    return calculateProjectFinancials({
      project,
      deliverableLines: data.deliverableLines,
      adjustments: data.deliverableAdjustments,
      payments: data.payments,
      expenses: data.expenses,
    });
  }, [data, project]);

  if (!data) return null;
  if (!project || !fin) {
    return (
      <div className="studio-card rounded-lg p-10 text-center space-y-3">
        <p className="text-sm text-graphite">Project not found.</p>
        <Link href="/studio/work" className="text-xs text-accent hover:underline">← Back to Work</Link>
      </div>
    );
  }

  const lines = data.deliverableLines.filter((l) => l.projectId === project.id);
  const items = data.deliverableItems.filter((i) => i.projectId === project.id);
  const tasks = data.tasks.filter((t) => t.projectId === project.id);
  const payments = data.payments.filter((p) => p.projectId === project.id);
  const expenses = data.expenses.filter((e) => e.projectId === project.id);
  const reminders = data.reminders.filter((r) => r.projectId === project.id);

  async function patchProject(payload: Record<string, unknown>, message?: string) {
    const res = await fetch(`/api/studio/projects/${project!.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refresh();
      if (message) toast(message);
    } else {
      toast("Update failed.", "error");
    }
  }

  async function applyBulkStatus() {
    if (selectedIds.length === 0) return;
    await patchProject(
      { action: "update_deliverable_items_bulk", itemIds: selectedIds, status: bulkStatus, syncLineCounts: true },
      `Updated ${selectedIds.length} item(s) to "${bulkStatus.replace(/_/g, " ")}".`
    );
    setSelectedIds([]);
  }

  async function addLine(e: React.FormEvent) {
    e.preventDefault();
    await patchProject(
      {
        action: "add_deliverable_line",
        name: lineName,
        unitLabel: lineUnit,
        includedQuantity: Number(lineQty),
        ratePerUnitRupees: Number(lineRate),
        generateItems: genItems,
      },
      `Added ${lineQty} ${lineUnit}(s) to project.`
    );
    setShowAddLine(false);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-1.5">
          <Link href="/studio/work" className="inline-flex items-center gap-1 text-xs text-muted hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Work
          </Link>
          <h1 className="text-2xl font-semibold text-ink">{project.name}</h1>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <StatusBadge status={project.status} />
            {booking && <StatusBadge status={booking.status} customLabel={`Booking: ${booking.status.replace(/_/g, " ")}`} />}
            <StatusBadge status={fin.paymentState} customLabel={`Money: ${fin.paymentState.replace(/_/g, " ")}`} />
          </div>
          {client && (
            <p className="text-xs text-graphite pt-1">
              Client: <span className="font-medium text-ink">{client.name}</span>
              {client.businessName ? ` (${client.businessName})` : ""} · {client.phone}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Change project status"
            value={project.status}
            onChange={(e) => patchProject({ action: "update_project", status: e.target.value }, "Project status saved.")}
            className="rounded-md border border-border-warm bg-white px-3 py-2 text-xs font-medium text-ink"
          >
            {PROJECT_STATUSES.map((s) => (
              <option key={s} value={s}>Status: {s.replace(/_/g, " ")}</option>
            ))}
          </select>

          {client && (
            <>
              <a href={`tel:${client.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 rounded-md border border-border-warm bg-white px-3 py-2 text-xs hover:bg-linen">
                <Phone className="h-3.5 w-3.5" /> Call
              </a>
              <a
                href={buildWhatsAppUrl(
                  client.phone,
                  `Hello ${client.name}, update regarding ${project.name}. Remaining balance: ${formatINR(Math.max(0, fin.balanceDuePaise))}. — AV Films`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-border-warm bg-white px-3 py-2 text-xs font-medium text-success hover:bg-success/5"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
            </>
          )}
          {booking && (
            <button
              type="button"
              onClick={async () => {
                const next = booking.status === "completed" ? "confirmed" : "completed";
                const res = await fetch("/api/studio/bookings", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ id: booking.id, status: next }),
                });
                if (res.ok) {
                  await refresh();
                  toast(next === "completed" ? "✓ Shoot marked complete (payments & editing unchanged)." : "Shoot reopened.");
                }
              }}
              className={`studio-btn rounded-lg px-3.5 py-2 text-xs font-medium ${
                booking.status === "completed"
                  ? "border border-[#E3E5E7] bg-white text-[#202124] hover:border-accent"
                  : "bg-success text-white hover:bg-success/90"
              }`}
            >
              {booking.status === "completed" ? "Reopen Shoot" : "✓ Mark Shoot Complete"}
            </button>
          )}
          <button
            type="button"
            onClick={() => openQuickAction("payment")}
            className="studio-btn rounded-lg bg-[#202124] text-white px-3.5 py-2 text-xs font-medium hover:bg-accent"
          >
            + Record Payment
          </button>
        </div>
      </div>

      {/* Money summary strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="studio-card rounded-lg p-3.5">
          <p className="text-[11px] text-muted">Original Agreed</p>
          <p className="text-base font-semibold text-ink">{formatINR(fin.originalAgreedPaise)}</p>
        </div>
        <div className="studio-card rounded-lg p-3.5">
          <p className="text-[11px] text-muted">Approved Extras</p>
          <p className="text-base font-semibold text-accent">+{formatINR(fin.approvedDeliverableExtrasPaise + fin.approvedAdjustmentsPaise)}</p>
        </div>
        <div className="studio-card rounded-lg p-3.5">
          <p className="text-[11px] text-muted">Updated Total</p>
          <p className="text-base font-semibold text-ink">{formatINR(fin.updatedTotalPaise)}</p>
        </div>
        <div className="studio-card rounded-lg p-3.5">
          <p className="text-[11px] text-muted">Received (net)</p>
          <p className="text-base font-semibold text-success">{formatINR(fin.amountReceivedPaise)}</p>
        </div>
        <div className="studio-card rounded-lg p-3.5">
          <p className="text-[11px] text-muted">{fin.balanceDuePaise < 0 ? "Overpaid / Credit" : "Balance Due"}</p>
          <p className={`text-base font-semibold ${fin.balanceDuePaise > 0 ? "text-warn" : "text-success"}`}>
            {formatINR(Math.abs(fin.balanceDuePaise))}
          </p>
        </div>
      </div>

      {/* Deliverables & Clip Counting */}
      <section className="studio-card rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">Deliverables & Clip Counting</h2>
            <p className="text-xs text-muted">
              RAW captured clips are tracked separately and never auto-billed. Only approved extra deliverables update the total.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddLine((v) => !v)}
            className="inline-flex items-center gap-1 rounded border border-border-warm px-3 py-1.5 text-xs font-medium hover:border-accent hover:text-accent"
          >
            <Plus className="h-3.5 w-3.5" /> Add deliverable type
          </button>
        </div>

        {showAddLine && (
          <form onSubmit={addLine} className="rounded-md bg-[#FAF8F4] border border-border-warm p-4 grid sm:grid-cols-5 gap-3 items-end text-xs">
            <label className="space-y-1 sm:col-span-2">
              <span className="font-medium text-ink">Deliverable name</span>
              <input required value={lineName} onChange={(e) => setLineName(e.target.value)} className="w-full rounded border border-border-warm bg-white px-2.5 py-1.5" />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink">Unit</span>
              <input required value={lineUnit} onChange={(e) => setLineUnit(e.target.value)} placeholder="reel" className="w-full rounded border border-border-warm bg-white px-2.5 py-1.5" />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink">Included Qty</span>
              <input required type="number" min="0" value={lineQty} onChange={(e) => setLineQty(e.target.value)} className="w-full rounded border border-border-warm bg-white px-2.5 py-1.5" />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink">Rate / unit (₹)</span>
              <input required type="number" min="0" value={lineRate} onChange={(e) => setLineRate(e.target.value)} className="w-full rounded border border-border-warm bg-white px-2.5 py-1.5" />
            </label>
            <label className="sm:col-span-3 inline-flex items-center gap-2 text-graphite">
              <input type="checkbox" checked={genItems} onChange={(e) => setGenItems(e.target.checked)} className="accent-accent" />
              Auto-create numbered checklist items (e.g., Reel 01, Reel 02...)
            </label>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button type="button" onClick={() => setShowAddLine(false)} className="px-3 py-1.5 border border-border-warm rounded">Cancel</button>
              <button type="submit" className="px-3 py-1.5 bg-ink text-paper rounded font-medium">Add</button>
            </div>
          </form>
        )}

        {lines.length === 0 ? (
          <p className="text-xs text-muted py-4">No deliverable counters added yet. Click &ldquo;Add deliverable type&rdquo; to track reels, clips, videos, or photos.</p>
        ) : (
          <div className="space-y-4">
            {lines.map((line) => {
              const s = calculateDeliverableLine(line);
              return (
                <div key={line.id} className="rounded-lg border border-border-warm bg-[#FAF8F4] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-ink">{line.name}</h3>
                      <p className="text-xs text-muted">
                        {line.deliveredQuantity} of {line.includedQuantity} included {line.unitLabel}s delivered
                        {line.approvedChargeableExtraQuantity > 0
                          ? ` · +${line.approvedChargeableExtraQuantity} approved extra (${formatINR(s.approvedExtrasPaise)})`
                          : ""}
                        {` · ${s.remainingTotal} pending`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted">₹{paiseToRupees(line.ratePerUnitPaise)} / {line.unitLabel}</p>
                      <p className="text-sm font-semibold text-ink">{formatINR(s.totalLinePaise)}</p>
                    </div>
                  </div>

                  <div className="h-2 rounded-full bg-white border border-border-warm overflow-hidden">
                    <div className="h-full bg-accent transition-all" style={{ width: `${s.progressPercent}%` }} />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
                    {[
                      { key: "includedQuantity", label: "Agreed qty", val: line.includedQuantity },
                      { key: "capturedQuantity", label: "RAW captured (no bill)", val: line.capturedQuantity },
                      { key: "editingCompletedQuantity", label: "Edited", val: line.editingCompletedQuantity },
                      { key: "deliveredQuantity", label: "Delivered", val: line.deliveredQuantity },
                      { key: "approvedChargeableExtraQuantity", label: "Approved chargeable extras", val: line.approvedChargeableExtraQuantity },
                    ].map((field) => (
                      <div key={field.key} className="bg-white rounded-lg border border-[#E3E5E7] p-2.5 space-y-1.5">
                        <span className="text-[11px] text-[#686C73] block leading-tight">{field.label}</span>
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              patchProject({
                                action: "update_deliverable_line",
                                lineId: line.id,
                                [field.key]: Math.max(0, field.val - 1),
                              })
                            }
                            aria-label={`Decrease ${field.label}`}
                            className="h-7 w-7 rounded border border-[#E3E5E7] text-sm font-medium hover:bg-[#F5F6F7]"
                          >
                            −
                          </button>
                          <span className="font-semibold text-[#202124] text-sm tabular-nums">{field.val}</span>
                          <button
                            type="button"
                            onClick={() =>
                              patchProject({
                                action: "update_deliverable_line",
                                lineId: line.id,
                                [field.key]: field.val + 1,
                              })
                            }
                            aria-label={`Increase ${field.label}`}
                            className="h-7 w-7 rounded border border-[#E3E5E7] text-sm font-medium hover:bg-[#F5F6F7]"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Individual numbered deliverables + Bulk status update */}
        {items.length > 0 && (
          <div className="pt-3 border-t border-border-warm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                Individual Deliverables ({items.length})
              </h3>
              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-graphite">{selectedIds.length} selected →</span>
                  <select
                    value={bulkStatus}
                    onChange={(e) => setBulkStatus(e.target.value as DeliverableStatus)}
                    className="rounded border border-border-warm px-2 py-1"
                  >
                    {ITEM_STATUSES.map((st) => <option key={st} value={st}>{st.replace(/_/g, " ")}</option>)}
                  </select>
                  <button type="button" onClick={applyBulkStatus} className="rounded bg-ink text-paper px-3 py-1 font-medium hover:bg-accent">
                    Apply to selected
                  </button>
                </div>
              )}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {items.map((item) => {
                const checked = selectedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`rounded-md border px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                      checked ? "border-accent bg-accent/[0.04]" : "border-border-warm bg-white"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIds((prev) =>
                          prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id]
                        )
                      }
                      className="flex items-center gap-2 text-left min-w-0 flex-1"
                    >
                      {checked ? <CheckSquare className="h-4 w-4 text-accent shrink-0" /> : <Square className="h-4 w-4 text-muted shrink-0" />}
                      <div className="min-w-0">
                        <p className="font-medium text-ink truncate">
                          {item.code} — {item.title}
                        </p>
                        {item.isExtra && <span className="text-[10px] text-accent">Extra · {item.chargeable ? "Chargeable" : "Complimentary"}</span>}
                      </div>
                    </button>
                    <select
                      aria-label={`Status for ${item.code}`}
                      value={item.status}
                      onChange={(e) =>
                        patchProject({
                          action: "update_deliverable_items_bulk",
                          itemIds: [item.id],
                          status: e.target.value,
                          syncLineCounts: true,
                        })
                      }
                      className="text-[11px] rounded border border-border-warm bg-[#FAF8F4] px-1.5 py-1 shrink-0"
                    >
                      {ITEM_STATUSES.map((st) => <option key={st} value={st}>{st.replace(/_/g, " ")}</option>)}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Tasks & Checklist */}
        <section className="studio-card rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-semibold text-ink">Tasks & Checklist</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newTask.trim()) return;
              await patchProject({ action: "add_task", title: newTask });
              setNewTask("");
            }}
            className="flex gap-2"
          >
            <input value={newTask} onChange={(e) => setNewTask(e.target.value)} placeholder="Add task (e.g., Colour grade Reel 09)" className="flex-1 rounded border border-border-warm px-3 py-1.5 text-xs" />
            <button type="submit" className="rounded bg-ink text-paper px-3 py-1.5 text-xs font-medium">Add</button>
          </form>
          <ul className="divide-y divide-border-warm text-xs">
            {tasks.length === 0 ? (
              <li className="py-3 text-muted">No tasks yet.</li>
            ) : (
              tasks.map((t) => (
                <li key={t.id} className="py-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => patchProject({ action: "toggle_task", taskId: t.id })}
                    className={`flex items-center gap-2 text-left ${t.completed ? "line-through text-muted" : "text-ink"}`}
                  >
                    {t.completed ? <CheckSquare className="h-4 w-4 text-success" /> : <Square className="h-4 w-4 text-muted" />}
                    {t.title}
                  </button>
                  <button type="button" onClick={() => patchProject({ action: "delete_task", taskId: t.id })} className="text-muted hover:text-danger" aria-label="Delete task">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))
            )}
          </ul>
        </section>

        {/* Delivery Links */}
        <section className="studio-card rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-semibold text-ink">Delivery Links</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newLinkUrl.trim()) return;
              const next = [...project.deliveryLinks, { label: newLinkLabel || "Delivery Folder", url: newLinkUrl }];
              await patchProject({ action: "update_project", deliveryLinks: next }, "Delivery link saved.");
              setNewLinkLabel("");
              setNewLinkUrl("");
            }}
            className="grid sm:grid-cols-3 gap-2"
          >
            <input value={newLinkLabel} onChange={(e) => setNewLinkLabel(e.target.value)} placeholder="Label" className="rounded border border-border-warm px-2.5 py-1.5 text-xs" />
            <input value={newLinkUrl} onChange={(e) => setNewLinkUrl(e.target.value)} placeholder="https://drive.google.com/..." className="rounded border border-border-warm px-2.5 py-1.5 text-xs" />
            <button type="submit" className="rounded bg-ink text-paper px-3 py-1.5 text-xs font-medium">Add link</button>
          </form>
          {project.deliveryLinks.length === 0 ? (
            <p className="text-xs text-muted">Keep Google Drive, Dropbox, or gallery delivery links here.</p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {project.deliveryLinks.map((lnk, idx) => (
                <li key={idx}>
                  <a href={lnk.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-accent font-medium hover:underline">
                    <ExternalLink className="h-3.5 w-3.5" /> {lnk.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Payment & Expense History */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="studio-card rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Payment History</h2>
            <button type="button" onClick={() => openQuickAction("payment")} className="text-xs text-accent font-medium hover:underline">+ Record</button>
          </div>
          {payments.length === 0 ? (
            <p className="text-xs text-muted">No payments recorded yet.</p>
          ) : (
            <div className="divide-y divide-border-warm text-xs">
              {payments.map((pay) => (
                <div key={pay.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-ink">
                      {formatINR(pay.amountPaise)} · <span className="uppercase">{pay.method}</span> ({pay.kind})
                    </p>
                    <p className="text-muted">{formatDateIN(pay.date)} {pay.receiptNumber ? `· ${pay.receiptNumber}` : ""}</p>
                  </div>
                  <StatusBadge status={pay.verificationStatus} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="studio-card rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Project Expenses & Margin</h2>
            <button type="button" onClick={() => openQuickAction("expense")} className="text-xs text-accent font-medium hover:underline">+ Add</button>
          </div>
          <p className="text-xs text-graphite">
            Expenses: <strong>{formatINR(fin.totalExpensesPaise)}</strong> · Project margin (agreed − expenses): <strong>{formatINR(fin.projectMarginPaise)}</strong> · Actual cash net: <strong>{formatINR(fin.actualCashNetPaise)}</strong>
          </p>
          {expenses.length > 0 && (
            <div className="divide-y divide-border-warm text-xs">
              {expenses.map((ex) => (
                <div key={ex.id} className="py-2 flex justify-between">
                  <span>{ex.title} <span className="text-muted">({ex.category})</span></span>
                  <span className="font-medium">{formatINR(ex.amountPaise)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Linked reminders */}
      {reminders.length > 0 && (
        <section className="studio-card rounded-lg p-5 space-y-2">
          <h2 className="text-sm font-semibold text-ink">Linked Reminders</h2>
          <div className="divide-y divide-border-warm text-xs">
            {reminders.map((r) => (
              <div key={r.id} className="py-2 flex items-center justify-between gap-2">
                <span>{r.title}</span>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
