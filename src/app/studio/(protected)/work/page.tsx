"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  buildWhatsAppUrl,
  calculateDeliverableLine,
  calculateProjectFinancials,
  formatDateIN,
  formatINR,
  todayIST,
} from "@/lib/domain/calculations";
import { StatusBadge } from "@/components/studio/StatusBadge";
import { useStudio } from "@/components/studio/StudioContext";

function WorkContent() {
  const params = useSearchParams();
  const initialTab = params.get("tab") || "projects";
  const [tab, setTab] = useState(initialTab);
  const { data, refresh, openQuickAction, toast } = useStudio();
  const [rescheduleBookingId, setRescheduleBookingId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState(todayIST());
  const [rescheduleTime, setRescheduleTime] = useState("10:00");

  if (!data) return null;

  async function convertEnquiry(enqId: string) {
    const res = await fetch(`/api/studio/enquiries/${enqId}/convert`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const json = await res.json();
    if (res.status === 409) {
      const ok = window.confirm(`${json.error} Convert anyway as override?`);
      if (ok) {
        const res2 = await fetch(`/api/studio/enquiries/${enqId}/convert`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ overrideConflict: true }),
        });
        if (res2.ok) {
          await refresh();
          toast("Enquiry converted into booking & project!");
        }
      }
      return;
    }
    if (res.ok) {
      await refresh();
      toast("Enquiry converted into booking, project & calendar event!");
    } else {
      toast(json.error || "Conversion failed.", "error");
    }
  }

  async function updateBookingStatus(id: string, status: string) {
    if (status === "cancelled" && !window.confirm("Cancel this booking and stop all future reminders linked to it?")) return;
    const res = await fetch("/api/studio/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      await refresh();
      toast(status === "cancelled" ? "Booking cancelled & reminders stopped." : "Booking updated.");
    }
  }

  async function submitReschedule(e: React.FormEvent) {
    e.preventDefault();
    if (!rescheduleBookingId) return;
    const res = await fetch(`/api/studio/bookings/${rescheduleBookingId}/reschedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date: rescheduleDate, startTime: rescheduleTime }),
    });
    const json = await res.json();
    if (res.status === 409) {
      if (window.confirm(`${json.error} Reschedule anyway?`)) {
        await fetch(`/api/studio/bookings/${rescheduleBookingId}/reschedule`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ date: rescheduleDate, startTime: rescheduleTime, overrideConflict: true }),
        });
      } else return;
    }
    await refresh();
    setRescheduleBookingId(null);
    toast("Booking rescheduled — calendar & reminders synced automatically.");
  }

  async function generateNextCycle(pkgId: string) {
    const res = await fetch("/api/studio/retainers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "generate_cycle", id: pkgId }),
    });
    if (res.ok) {
      await refresh();
      toast("New monthly cycle created. Previous months preserved!");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Work</h1>
          <p className="text-xs text-muted">Projects, enquiries, confirmed bookings, and monthly client plans in one place.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => openQuickAction("event")} className="studio-btn inline-flex items-center gap-1 rounded-md border border-[#E3E5E7] bg-white px-3 py-1.5 text-xs font-medium text-[#202124] hover:border-accent">
            <Plus className="h-3.5 w-3.5" /> Shoot / Event
          </button>
          <button type="button" onClick={() => openQuickAction("booking")} className="studio-btn inline-flex items-center gap-1 rounded-md bg-[#202124] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-accent">
            <Plus className="h-3.5 w-3.5" /> Booking
          </button>
        </div>
      </div>

      {/* Tabs: All, Upcoming, In progress, Completed, Enquiries */}
      <div className="flex flex-wrap gap-1 border-b border-[#E3E5E7]">
        {[
          { k: "projects", l: `All (${data.projects.length})` },
          { k: "upcoming", l: `Upcoming (${data.bookings.filter((b) => !["completed", "cancelled"].includes(b.status)).length})` },
          { k: "in_progress", l: `In progress (${data.projects.filter((p) => ["shooting", "shoot_completed", "editing", "client_review", "revisions", "ready_for_delivery"].includes(p.status)).length})` },
          { k: "completed", l: `Completed (${data.projects.filter((p) => ["delivered", "completed"].includes(p.status)).length})` },
          { k: "enquiries", l: `Enquiries (${data.enquiries.length})` },
        ].map((t) => (
          <button
            key={t.k}
            type="button"
            onClick={() => setTab(t.k)}
            className={`px-4 py-2 text-xs font-medium border-b-2 transition-colors ${
              tab === t.k ? "border-accent text-accent" : "border-transparent text-[#6B7077] hover:text-[#202124]"
            }`}
          >
            {t.l}
          </button>
        ))}
      </div>

      {/* Projects (All / In progress / Completed) */}
      {(tab === "projects" || tab === "in_progress" || tab === "completed") && (
        <div className="grid gap-3">
          {data.projects
            .filter((p) => {
              if (tab === "in_progress") return ["shooting", "shoot_completed", "editing", "client_review", "revisions", "ready_for_delivery"].includes(p.status);
              if (tab === "completed") return ["delivered", "completed"].includes(p.status);
              return true;
            })
            .map((p) => {
              const cli = data.clients.find((c) => c.id === p.clientId);
              const fin = calculateProjectFinancials({
                project: p,
                deliverableLines: data.deliverableLines,
                adjustments: data.deliverableAdjustments,
                payments: data.payments,
                expenses: data.expenses,
              });
              const lines = data.deliverableLines.filter((l) => l.projectId === p.id);
              const mainLine = lines[0];
              const lineSummary = mainLine ? calculateDeliverableLine(mainLine) : null;
              return (
                <Link key={p.id} href={`/studio/work/${p.id}`} className="studio-card rounded-lg p-5 hover:border-ink/25 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold text-ink">{p.name}</h2>
                      <StatusBadge status={p.status} />
                      <StatusBadge status={fin.paymentState} />
                    </div>
                    <p className="text-xs text-muted">
                      {cli?.name || "Client"} · {p.serviceName}
                      {p.deliveryDeadline ? ` · Delivery: ${formatDateIN(p.deliveryDeadline)}` : ""}
                    </p>
                    {mainLine && lineSummary && (
                      <div className="pt-1 max-w-sm">
                        <div className="flex justify-between text-[11px] text-graphite mb-1">
                          <span>{mainLine.deliveredQuantity} of {mainLine.includedQuantity + mainLine.approvedChargeableExtraQuantity} {mainLine.unitLabel}s delivered</span>
                          <span>{lineSummary.progressPercent}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-linen overflow-hidden">
                          <div className="h-full bg-accent rounded-full" style={{ width: `${lineSummary.progressPercent}%` }} />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-5 shrink-0">
                    <div className="text-right">
                      <p className="text-xs text-muted">Total</p>
                      <p className="text-sm font-semibold text-ink">{formatINR(fin.updatedTotalPaise)}</p>
                      <p className={`text-[11px] ${fin.balanceDuePaise > 0 ? "text-warn" : "text-success"}`}>
                        {fin.balanceDuePaise < 0 ? `Credit ${formatINR(fin.overpaymentCreditPaise)}` : fin.balanceDuePaise === 0 ? "Fully paid" : `${formatINR(fin.balanceDuePaise)} due`}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted" />
                  </div>
                </Link>
              );
            })}
        </div>
      )}

      {/* Enquiries */}
      {tab === "enquiries" && (
        <div className="studio-card rounded-lg divide-y divide-border-warm">
          {data.enquiries.length === 0 ? (
            <p className="p-10 text-center text-sm text-muted">No enquiries yet.</p>
          ) : (
            data.enquiries.map((e) => (
              <div key={e.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-ink">{e.customerName}</p>
                    <StatusBadge status={e.status} />
                    <span className="text-[10px] uppercase tracking-wider bg-linen px-2 py-0.5 rounded text-graphite">{e.source}</span>
                  </div>
                  <p className="text-xs text-graphite">
                    {e.serviceName} · {e.dateUndecided ? "Date undecided" : `Pref: ${formatDateIN(e.preferredDate)}`}
                    {e.location ? ` · ${e.location}` : ""}
                  </p>
                  {e.referenceTitle && (
                    <p className="text-xs text-accent font-medium">
                      Reference: {e.referenceTitle}
                    </p>
                  )}
                  {e.requirements && <p className="text-xs text-muted line-clamp-2">{e.requirements}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a href={`tel:${e.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 rounded border border-border-warm px-2.5 py-1.5 text-xs hover:bg-linen">
                    <Phone className="h-3.5 w-3.5" /> Call
                  </a>
                  <a href={buildWhatsAppUrl(e.phone, `Hello ${e.customerName}, thank you for enquiring with AV Films about ${e.serviceName}.`)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded border border-border-warm px-2.5 py-1.5 text-xs text-success hover:bg-success/5">
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                  </a>
                  {e.status !== "converted" ? (
                    <button type="button" onClick={() => convertEnquiry(e.id)} className="rounded bg-ink text-paper px-3 py-1.5 text-xs font-medium hover:bg-accent">
                      Convert to Booking
                    </button>
                  ) : e.convertedProjectId ? (
                    <Link href={`/studio/work/${e.convertedProjectId}`} className="text-xs text-accent font-medium hover:underline">
                      Open project →
                    </Link>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Upcoming Shoots (chronological) */}
      {tab === "upcoming" && (
        <div className="studio-card rounded-xl divide-y divide-[#E3E5E7]">
          {data.bookings
            .filter((b) => !["completed", "cancelled"].includes(b.status))
            .sort((a, b) => (a.sessions[0]?.date || "9999").localeCompare(b.sessions[0]?.date || "9999"))
            .map((b) => {
              const cli = data.clients.find((c) => c.id === b.clientId);
              const s = b.sessions[0];
              return (
                <div key={b.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-ink">{b.projectName}</p>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="text-xs text-muted">
                      {cli?.name} · {s ? `${formatDateIN(s.date)} ${s.startTime}–${s.endTime}` : "Date TBD"}
                      {s?.location ? ` · ${s.location}` : ""} · {formatINR(b.agreedAmountPaise)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {b.status !== "cancelled" && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setRescheduleBookingId(b.id);
                            setRescheduleDate(s?.date || todayIST());
                            setRescheduleTime(s?.startTime || "10:00");
                          }}
                          className="inline-flex items-center gap-1 rounded border border-border-warm px-2.5 py-1.5 text-xs hover:bg-linen"
                        >
                          <CalendarClock className="h-3.5 w-3.5" /> Reschedule
                        </button>
                        {b.status !== "confirmed" && (
                          <button type="button" onClick={() => updateBookingStatus(b.id, "confirmed")} className="rounded border border-success/30 text-success px-2.5 py-1.5 text-xs font-medium hover:bg-success/10">
                            Confirm
                          </button>
                        )}
                        <button type="button" onClick={() => updateBookingStatus(b.id, "cancelled")} className="rounded border border-danger/25 text-danger px-2.5 py-1.5 text-xs hover:bg-danger/10">
                          Cancel
                        </button>
                      </>
                    )}
                    {b.projectId && (
                      <Link href={`/studio/work/${b.projectId}`} className="text-xs text-accent font-medium hover:underline px-1">
                        Project →
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Monthly / Recurring Packages */}
      {tab === "monthly" && (
        <div className="grid gap-4 md:grid-cols-2">
          {data.recurringPackages.map((pkg) => {
            const cli = data.clients.find((c) => c.id === pkg.clientId);
            return (
              <div key={pkg.id} className="studio-card rounded-lg p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">{pkg.title}</h2>
                    <p className="text-xs text-muted">{cli?.name} · {pkg.serviceName}</p>
                  </div>
                  <span className="text-sm font-semibold text-ink">{formatINR(pkg.monthlyAmountPaise)}/mo</span>
                </div>
                <p className="text-xs text-graphite">{pkg.promisedSummary}</p>
                <p className="text-[11px] text-muted">
                  Next renewal: {formatDateIN(pkg.nextRenewalDate)} · Carry-forward: {pkg.carryForwardAgreed ? "Yes (agreed)" : "No"}
                </p>
                <div className="pt-2 border-t border-border-warm flex justify-between items-center">
                  <span className="text-[11px] text-muted">Last cycle: {pkg.lastGeneratedPeriod || "None"}</span>
                  <button
                    type="button"
                    onClick={() => generateNextCycle(pkg.id)}
                    className="inline-flex items-center gap-1.5 rounded bg-ink text-paper px-3 py-1.5 text-xs font-medium hover:bg-accent"
                  >
                    <RefreshCw className="h-3 w-3" /> Start next month&apos;s cycle
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reschedule modal */}
      {rescheduleBookingId && (
        <div className="fixed inset-0 z-50 bg-ink-deep/45 flex items-center justify-center p-4" onClick={() => setRescheduleBookingId(null)}>
          <form onSubmit={submitReschedule} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-xl bg-white border border-border-warm p-5 space-y-3.5 shadow-xl">
            <h3 className="text-sm font-semibold text-ink">Reschedule booking</h3>
            <p className="text-xs text-muted">Associated calendar events and shoot reminders update automatically.</p>
            <input required type="date" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} className="w-full rounded border border-border-warm px-3 py-2 text-sm" />
            <input required type="time" value={rescheduleTime} onChange={(e) => setRescheduleTime(e.target.value)} className="w-full rounded border border-border-warm px-3 py-2 text-sm" />
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setRescheduleBookingId(null)} className="rounded border border-border-warm px-3 py-1.5 text-xs">Cancel</button>
              <button type="submit" className="rounded bg-ink text-paper px-4 py-1.5 text-xs font-medium hover:bg-accent">Save new date</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function WorkPage() {
  return (
    <Suspense fallback={<p className="text-sm text-muted py-12 text-center">Loading work...</p>}>
      <WorkContent />
    </Suspense>
  );
}
