"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  Film,
  IndianRupee,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
} from "lucide-react";
import {
  addDays,
  buildWhatsAppUrl,
  calculateProjectFinancials,
  formatDateIN,
  formatDateTimeIN,
  formatINR,
  todayIST,
} from "@/lib/domain/calculations";
import { StatusBadge } from "@/components/studio/StatusBadge";
import { useStudio } from "@/components/studio/StudioContext";

export default function StudioHomePage() {
  const { data, openQuickAction } = useStudio();
  const today = todayIST();
  const nextWeek = addDays(today, 7);

  const summary = useMemo(() => {
    if (!data) return null;
    const todayShoots = data.scheduleEvents
      .filter((e) => e.date === today && (e.type === "shoot" || e.type === "wedding") && e.status !== "cancelled")
      .sort((a, b) => (a.startTime || "").localeCompare(b.startTime || ""));

    const upcomingShoots = data.scheduleEvents
      .filter((e) => e.date > today && e.date <= nextWeek && (e.type === "shoot" || e.type === "wedding") && e.status !== "cancelled")
      .sort((a, b) => a.date.localeCompare(b.date));

    const newEnquiries = data.enquiries.filter((e) => e.status === "new");
    const editingPending = data.projects.filter((p) =>
      ["shoot_completed", "editing", "revisions"].includes(p.status)
    );
    const deliveriesDue = data.projects.filter(
      (p) => p.deliveryDeadline && p.deliveryDeadline <= nextWeek && !["delivered", "completed", "cancelled"].includes(p.status)
    );

    let totalPendingPaise = 0;
    let totalOverduePaise = 0;
    const overdueProjects: { id: string; name: string; clientName: string; phone?: string; amountPaise: number }[] = [];

    for (const p of data.projects) {
      if (p.status === "cancelled") continue;
      const fin = calculateProjectFinancials({
        project: p,
        deliverableLines: data.deliverableLines,
        adjustments: data.deliverableAdjustments,
        payments: data.payments,
        expenses: data.expenses,
        asOfDate: today,
      });
      if (fin.balanceDuePaise > 0) totalPendingPaise += fin.balanceDuePaise;
      if (fin.overdueAmountPaise > 0) {
        totalOverduePaise += fin.overdueAmountPaise;
        const cli = data.clients.find((c) => c.id === p.clientId);
        overdueProjects.push({
          id: p.id,
          name: p.name,
          clientName: cli?.name || "Client",
          phone: cli?.phone,
          amountPaise: fin.overdueAmountPaise,
        });
      }
    }

    const dueReminders = data.reminders.filter((r) => r.status === "due");
    const followUpsDue = data.enquiries.filter(
      (e) => e.followUpDate && e.followUpDate <= today && !["converted", "closed", "cancelled"].includes(e.status)
    );

    return {
      todayShoots,
      upcomingShoots,
      newEnquiries,
      editingPending,
      deliveriesDue,
      totalPendingPaise,
      totalOverduePaise,
      overdueProjects,
      dueReminders,
      followUpsDue,
    };
  }, [data, today, nextWeek]);

  if (!data || !summary) return null;

  const hasAttention =
    summary.overdueProjects.length > 0 ||
    summary.dueReminders.length > 0 ||
    summary.newEnquiries.length > 0 ||
    summary.deliveriesDue.length > 0;

  return (
    <div className="space-y-6">
      {/* Greeting + date */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono-tabular text-[11px] uppercase tracking-wider text-muted">
            {formatDateIN(today)} · Asia/Kolkata
          </p>
          <h1 className="text-2xl font-semibold text-ink tracking-tight">
            Today at AV Films
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { k: "booking", l: "New booking" },
            { k: "payment", l: "Record payment" },
            { k: "reminder", l: "Add reminder" },
            { k: "enquiry", l: "New enquiry" },
          ].map((a) => (
            <button
              key={a.k}
              type="button"
              onClick={() => openQuickAction(a.k as "booking" | "payment" | "reminder" | "enquiry")}
              className="inline-flex items-center gap-1 rounded-md border border-border-warm bg-white px-3 py-1.5 text-xs font-medium text-ink hover:border-accent hover:text-accent transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              {a.l}
            </button>
          ))}
        </div>
      </div>

      {/* Top concise KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Link href="/studio/calendar" className="studio-card rounded-lg p-4 hover:border-ink/25 transition-colors">
          <p className="text-xs text-muted flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-accent" /> Shoots today</p>
          <p className="mt-1.5 text-2xl font-semibold text-ink">{summary.todayShoots.length}</p>
          <p className="text-[11px] text-muted mt-0.5">{summary.upcomingShoots.length} more in 7 days</p>
        </Link>

        <Link href="/studio/work" className="studio-card rounded-lg p-4 hover:border-ink/25 transition-colors">
          <p className="text-xs text-muted flex items-center gap-1.5"><Film className="h-3.5 w-3.5 text-accent" /> Editing pending</p>
          <p className="mt-1.5 text-2xl font-semibold text-ink">{summary.editingPending.length}</p>
          <p className="text-[11px] text-muted mt-0.5">{summary.deliveriesDue.length} delivery due soon</p>
        </Link>

        <Link href="/studio/money" className="studio-card rounded-lg p-4 hover:border-ink/25 transition-colors">
          <p className="text-xs text-muted flex items-center gap-1.5"><IndianRupee className="h-3.5 w-3.5 text-accent" /> To collect</p>
          <p className="mt-1.5 text-2xl font-semibold text-ink">{formatINR(summary.totalPendingPaise)}</p>
          <p className={`text-[11px] mt-0.5 ${summary.totalOverduePaise > 0 ? "text-danger font-medium" : "text-muted"}`}>
            {summary.totalOverduePaise > 0 ? `${formatINR(summary.totalOverduePaise)} overdue` : "Nothing overdue"}
          </p>
        </Link>

        <Link href="/studio/work?tab=enquiries" className="studio-card rounded-lg p-4 hover:border-ink/25 transition-colors">
          <p className="text-xs text-muted flex items-center gap-1.5"><Bell className="h-3.5 w-3.5 text-accent" /> New enquiries</p>
          <p className="mt-1.5 text-2xl font-semibold text-ink">{summary.newEnquiries.length}</p>
          <p className="text-[11px] text-muted mt-0.5">{summary.followUpsDue.length} follow-up(s) due</p>
        </Link>
      </div>

      {/* Needs Attention Queue */}
      <section className="studio-card rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border-warm bg-[#FAF8F4] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-accent" />
            Needs Attention
          </h2>
          <Link href="/studio/reminders" className="text-xs text-accent hover:underline font-medium">
            Open reminders →
          </Link>
        </div>

        {!hasAttention ? (
          <div className="p-8 text-center text-sm text-muted flex flex-col items-center gap-2">
            <CheckCircle2 className="h-6 w-6 text-success" />
            You&apos;re all caught up. No overdue payments or missed reminders right now.
          </div>
        ) : (
          <div className="divide-y divide-border-warm">
            {summary.overdueProjects.map((op) => (
              <div key={op.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-ink">
                    Overdue balance: {formatINR(op.amountPaise)} — {op.name}
                  </p>
                  <p className="text-xs text-muted">{op.clientName}</p>
                </div>
                <div className="flex items-center gap-2">
                  {op.phone && (
                    <a
                      href={buildWhatsAppUrl(op.phone, `Hello ${op.clientName}, friendly reminder regarding ${op.name}. Remaining balance: ${formatINR(op.amountPaise)}. — AV Films`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-border-warm px-2.5 py-1 text-xs font-medium text-success hover:bg-success/5"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </a>
                  )}
                  <Link href={`/studio/work/${op.id}`} className="rounded bg-ink text-paper px-2.5 py-1 text-xs font-medium hover:bg-accent">
                    View project
                  </Link>
                </div>
              </div>
            ))}

            {summary.newEnquiries.map((enq) => (
              <div key={enq.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-ink">
                    New {enq.source} enquiry — {enq.customerName}
                  </p>
                  <p className="text-xs text-muted">{enq.serviceName}{enq.location ? ` · ${enq.location}` : ""}</p>
                </div>
                <div className="flex items-center gap-2">
                  <a href={`tel:${enq.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 rounded border border-border-warm px-2.5 py-1 text-xs text-graphite hover:text-ink">
                    <Phone className="h-3 w-3" /> Call
                  </a>
                  <Link href="/studio/work?tab=enquiries" className="rounded border border-ink/20 px-2.5 py-1 text-xs font-medium text-ink hover:border-accent hover:text-accent">
                    Open enquiry
                  </Link>
                </div>
              </div>
            ))}

            {summary.dueReminders.slice(0, 3).map((r) => (
              <div key={r.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-ink">{r.title}</p>
                  <p className="text-xs text-muted">Due {formatDateTimeIN(r.dueAt)}</p>
                </div>
                <StatusBadge status="due" />
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Today's & Upcoming Shoots */}
        <section className="studio-card rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border-warm flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Next Shoots</h2>
            <Link href="/studio/calendar" className="text-xs text-accent hover:underline font-medium">
              Full calendar →
            </Link>
          </div>
          <div className="divide-y divide-border-warm">
            {[...summary.todayShoots, ...summary.upcomingShoots].length === 0 ? (
              <p className="p-6 text-sm text-muted text-center">No shoots scheduled in the next 7 days.</p>
            ) : (
              [...summary.todayShoots, ...summary.upcomingShoots].slice(0, 5).map((ev) => (
                <div key={ev.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-sm font-medium text-ink truncate">{ev.title}</p>
                    <p className="text-xs text-muted">
                      {ev.date === today ? "Today" : formatDateIN(ev.date)}
                      {ev.startTime ? ` · ${ev.startTime}–${ev.endTime || ""}` : ""}
                    </p>
                    {ev.location && (
                      <a
                        href={ev.mapsUrl || `https://maps.google.com/?q=${encodeURIComponent(ev.location)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
                      >
                        <MapPin className="h-3 w-3" /> {ev.location}
                      </a>
                    )}
                  </div>
                  <StatusBadge status={ev.date === today ? "shooting" : "scheduled"} customLabel={ev.date === today ? "Today" : ev.type} />
                </div>
              ))
            )}
          </div>
        </section>

        {/* Active Editing & Recent Activity */}
        <section className="studio-card rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border-warm flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink">Active Projects</h2>
            <Link href="/studio/work" className="text-xs text-accent hover:underline font-medium">
              All work →
            </Link>
          </div>
          <div className="divide-y divide-border-warm">
            {data.projects.filter((p) => !["completed", "cancelled"].includes(p.status)).slice(0, 5).map((p) => {
              const cli = data.clients.find((c) => c.id === p.clientId);
              const fin = calculateProjectFinancials({
                project: p,
                deliverableLines: data.deliverableLines,
                adjustments: data.deliverableAdjustments,
                payments: data.payments,
                expenses: data.expenses,
                asOfDate: today,
              });
              return (
                <Link
                  key={p.id}
                  href={`/studio/work/${p.id}`}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAF8F4] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink truncate">{p.name}</p>
                    <p className="text-xs text-muted truncate">
                      {cli?.name} · Due {formatINR(Math.max(0, fin.balanceDuePaise))}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={p.status} />
                    <ArrowRight className="h-3.5 w-3.5 text-muted" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Activity */}
      <section className="studio-card rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-semibold text-ink">Recent activity</h2>
        {data.activityLog.length === 0 ? (
          <p className="text-xs text-muted">Activity will appear here as you manage enquiries, shoots, and payments.</p>
        ) : (
          <ul className="space-y-2 text-xs">
            {data.activityLog.slice(0, 6).map((act) => (
              <li key={act.id} className="flex items-start justify-between gap-4 text-graphite border-b border-border-warm/60 pb-2 last:border-0 last:pb-0">
                <span>{act.summary}</span>
                <span className="font-mono-tabular text-[10px] text-muted shrink-0">
                  {formatDateTimeIN(act.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
