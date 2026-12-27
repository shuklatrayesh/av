"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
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
  const tomorrow = addDays(today, 1);
  const [dateFilter, setDateFilter] = useState<"today" | "tomorrow" | "upcoming" | "custom">("today");
  const [customDate, setCustomDate] = useState(today);

  const summary = useMemo(() => {
    if (!data) return null;

    const activeEvents = data.scheduleEvents
      .filter((e) => e.status !== "cancelled")
      .sort((a, b) => (a.date + (a.startTime || "")).localeCompare(b.date + (b.startTime || "")));

    const filteredEvents = activeEvents.filter((e) => {
      if (dateFilter === "today") return e.date === today;
      if (dateFilter === "tomorrow") return e.date === tomorrow;
      if (dateFilter === "custom") return e.date === customDate;
      return e.date >= today;
    });

    const newEnquiries = data.enquiries.filter((e) => e.status === "new");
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
      if (fin.overdueAmountPaise > 0) {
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

    return {
      filteredEvents,
      newEnquiries,
      overdueProjects,
      dueReminders,
    };
  }, [data, today, tomorrow, dateFilter, customDate]);

  if (!data || !summary) return null;

  const hasAttention =
    summary.overdueProjects.length > 0 ||
    summary.dueReminders.length > 0 ||
    summary.newEnquiries.length > 0;

  return (
    <div className="space-y-6 studio-page">
      {/* Header + Quick Add */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[#6B7077]">{formatDateIN(today)}</p>
          <h1 className="text-2xl font-semibold text-[#202124] tracking-tight">Home</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openQuickAction("event")}
            className="studio-btn inline-flex items-center gap-1.5 rounded-lg bg-[#202124] px-3.5 py-2 text-xs font-medium text-white hover:bg-accent"
          >
            <Plus className="h-3.5 w-3.5" /> Schedule Shoot / Event
          </button>
          <button
            type="button"
            onClick={() => openQuickAction("payment")}
            className="studio-btn inline-flex items-center gap-1.5 rounded-lg border border-[#E3E5E7] bg-white px-3.5 py-2 text-xs font-medium text-[#202124] hover:border-accent hover:text-accent"
          >
            <Plus className="h-3.5 w-3.5" /> Record Payment
          </button>
        </div>
      </div>

      {/* Chronological Schedule with compact date selector */}
      <section className="studio-card rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E3E5E7] bg-[#F8F9FA] flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#202124] flex items-center gap-2">
            <Calendar className="h-4 w-4 text-accent" />
            Schedule
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { k: "today", l: "Today" },
                { k: "tomorrow", l: "Tomorrow" },
                { k: "upcoming", l: "Upcoming" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.k}
                type="button"
                onClick={() => setDateFilter(opt.k)}
                className={`studio-btn px-2.5 py-1 rounded-md text-xs border ${
                  dateFilter === opt.k
                    ? "bg-[#202124] text-white border-[#202124] font-medium"
                    : "bg-white text-[#6B7077] border-[#E3E5E7] hover:text-[#202124]"
                }`}
              >
                {opt.l}
              </button>
            ))}
            <input
              type="date"
              aria-label="Choose date"
              value={customDate}
              onChange={(e) => {
                setCustomDate(e.target.value);
                setDateFilter("custom");
              }}
              className={`rounded-md border px-2 py-1 text-xs bg-white ${
                dateFilter === "custom" ? "border-accent text-[#202124]" : "border-[#E3E5E7] text-[#6B7077]"
              }`}
            />
          </div>
        </div>

        {summary.filteredEvents.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#6B7077]">
            Nothing scheduled for this view.{" "}
            <button type="button" onClick={() => openQuickAction("event")} className="text-accent font-medium hover:underline">
              Add an event
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E3E5E7]">
            {summary.filteredEvents.slice(0, 10).map((ev) => {
              const cli = ev.clientId ? data.clients.find((c) => c.id === ev.clientId) : undefined;
              const proj = ev.projectId ? data.projects.find((p) => p.id === ev.projectId) : undefined;
              return (
                <div key={ev.id} className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#F8F9FA] transition-colors">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-accent tabular-nums">
                        {ev.date === today ? "Today" : ev.date === tomorrow ? "Tomorrow" : formatDateIN(ev.date)}
                        {ev.startTime ? ` · ${ev.startTime}` : ""}
                      </span>
                      {proj ? (
                        <Link href={`/studio/work/${proj.id}`} className="text-sm font-medium text-[#202124] hover:text-accent truncate">
                          {ev.title}
                        </Link>
                      ) : (
                        <span className="text-sm font-medium text-[#202124] truncate">{ev.title}</span>
                      )}
                    </div>
                    <p className="text-xs text-[#6B7077] flex flex-wrap items-center gap-2">
                      {cli && <span>{cli.name}</span>}
                      {ev.location && (
                        <a
                          href={ev.mapsUrl || `https://maps.google.com/?q=${encodeURIComponent(ev.location)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-accent hover:underline"
                        >
                          <MapPin className="h-3 w-3" /> {ev.location}
                        </a>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={ev.status === "overdue" ? "overdue" : "scheduled"} customLabel={ev.type.replace(/_/g, " ")} />
                    {proj && (
                      <Link href={`/studio/work/${proj.id}`} className="text-xs font-medium text-[#202124] hover:text-accent">
                        Open →
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Needs Attention: Overdue payments, new enquiries, due reminders */}
      <section className="studio-card rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E3E5E7] bg-[#F8F9FA] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#202124] flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-accent" />
            Needs Attention
          </h2>
          <Link href="/studio/reminders" className="text-xs text-accent hover:underline font-medium">
            All reminders →
          </Link>
        </div>

        {!hasAttention ? (
          <div className="p-6 text-center text-sm text-[#6B7077] flex items-center justify-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-success" />
            All caught up — no overdue payments or unanswered enquiries.
          </div>
        ) : (
          <div className="divide-y divide-[#E3E5E7]">
            {summary.overdueProjects.map((op) => (
              <div key={op.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-[#202124]">
                    Overdue {formatINR(op.amountPaise)} — {op.name}
                  </p>
                  <p className="text-xs text-[#6B7077]">{op.clientName}</p>
                </div>
                <div className="flex items-center gap-2">
                  {op.phone && (
                    <a
                      href={buildWhatsAppUrl(op.phone, `Hello ${op.clientName}, friendly reminder regarding ${op.name}. Remaining balance: ${formatINR(op.amountPaise)}. — AV Films`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="studio-btn inline-flex items-center gap-1 rounded-md border border-[#E3E5E7] px-2.5 py-1 text-xs font-medium text-success hover:bg-success/5"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </a>
                  )}
                  <Link href={`/studio/work/${op.id}`} className="studio-btn rounded-md bg-[#202124] text-white px-2.5 py-1 text-xs font-medium hover:bg-accent">
                    Open
                  </Link>
                </div>
              </div>
            ))}

            {summary.newEnquiries.map((enq) => (
              <div key={enq.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-[#202124]">
                    New {enq.source} enquiry — {enq.customerName}
                  </p>
                  <p className="text-xs text-[#6B7077]">{enq.serviceName}</p>
                </div>
                <div className="flex items-center gap-2">
                  <a href={`tel:${enq.phone.replace(/\s/g, "")}`} className="studio-btn inline-flex items-center gap-1 rounded-md border border-[#E3E5E7] px-2.5 py-1 text-xs">
                    <Phone className="h-3 w-3" /> Call
                  </a>
                  <Link href="/studio/work?tab=enquiries" className="studio-btn rounded-md border border-[#E3E5E7] px-2.5 py-1 text-xs font-medium text-[#202124] hover:border-accent">
                    View
                  </Link>
                </div>
              </div>
            ))}

            {summary.dueReminders.slice(0, 4).map((r) => (
              <div key={r.id} className="px-4 py-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-[#202124]">{r.title}</p>
                  <p className="text-xs text-[#6B7077]">Due {formatDateTimeIN(r.dueAt)}</p>
                </div>
                <StatusBadge status="due" />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Active Work shortcut */}
      <div className="flex items-center justify-between text-xs text-[#6B7077] pt-1">
        <span>{data.projects.filter((p) => !["completed", "cancelled"].includes(p.status)).length} active projects</span>
        <Link href="/studio/work" className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
          View all work <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
