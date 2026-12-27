"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, MapPin, Plus, X } from "lucide-react";
import { addDays, formatDateIN, todayIST } from "@/lib/domain/calculations";
import { useStudio } from "@/components/studio/StudioContext";
import type { CalendarEventType, ScheduleEvent } from "@/lib/types";

const EVENT_COLORS: Record<CalendarEventType, { label: string; badge: string; dot: string }> = {
  shoot: { label: "Shoot", badge: "bg-accent/12 text-accent border-accent/25", dot: "bg-accent" },
  wedding: { label: "Wedding", badge: "bg-[#8B4B75]/12 text-[#7A3562] border-[#8B4B75]/25", dot: "bg-[#8B4B75]" },
  client_meeting: { label: "Meeting", badge: "bg-info/12 text-info border-info/25", dot: "bg-info" },
  editing: { label: "Editing", badge: "bg-warn/12 text-warn border-warn/25", dot: "bg-warn" },
  delivery: { label: "Delivery", badge: "bg-success/12 text-success border-success/25", dot: "bg-success" },
  payment_due: { label: "Payment due", badge: "bg-danger/12 text-danger border-danger/25", dot: "bg-danger" },
  follow_up: { label: "Follow-up", badge: "bg-info/10 text-info border-info/20", dot: "bg-info" },
  personal_reminder: { label: "Reminder", badge: "bg-linen text-ink border-border-warm", dot: "bg-ink" },
  unavailable: { label: "Unavailable", badge: "bg-ink/10 text-ink border-ink/20", dot: "bg-ink" },
};

export default function CalendarPage() {
  const { data, refresh, toast } = useStudio();
  const [view, setView] = useState<"month" | "week" | "day" | "agenda">("month");
  const [anchorDate, setAnchorDate] = useState(todayIST());
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<ScheduleEvent | null>(null);
  const [dragEventId, setDragEventId] = useState<string | null>(null);

  // Add event form
  const [evTitle, setEvTitle] = useState("");
  const [evDate, setEvDate] = useState(todayIST());
  const [evType, setEvType] = useState<CalendarEventType>("shoot");
  const [evAllDay, setEvAllDay] = useState(false);
  const [evStart, setEvStart] = useState("10:00");
  const [evEnd, setEvEnd] = useState("13:00");
  const [evLoc, setEvLoc] = useState("");
  const [evNotes, setEvNotes] = useState("");

  const today = todayIST();

  const events = useMemo(() => {
    if (!data) return [];
    return data.scheduleEvents
      .filter((e) => e.status !== "cancelled")
      .filter((e) => typeFilter === "all" || e.type === typeFilter)
      .sort((a, b) => (a.date + (a.startTime || "")).localeCompare(b.date + (b.startTime || "")));
  }, [data, typeFilter]);

  // Month grid builder
  const monthDays = useMemo(() => {
    const [y, m] = anchorDate.split("-").map(Number);
    const first = new Date(Date.UTC(y, m - 1, 1));
    const startWeekday = first.getUTCDay();
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < startWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
    }
    return { year: y, month: m, cells };
  }, [anchorDate]);

  const monthTitle = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(
    new Date(`${anchorDate}T00:00:00+05:30`)
  );

  function shiftPeriod(dir: number) {
    if (view === "month") {
      const [y, m] = anchorDate.split("-").map(Number);
      const next = new Date(Date.UTC(y, m - 1 + dir, 1));
      setAnchorDate(`${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-01`);
    } else if (view === "week") {
      setAnchorDate(addDays(anchorDate, dir * 7));
    } else {
      setAnchorDate(addDays(anchorDate, dir));
    }
  }

  function openNewOn(dateStr: string) {
    setSelectedEvent(null);
    setEvTitle("");
    setEvDate(dateStr);
    setEvType("shoot");
    setEvAllDay(false);
    setEvStart("10:00");
    setEvEnd("13:00");
    setEvLoc("");
    setEvNotes("");
    setModalOpen(true);
  }

  async function saveEvent(e: React.FormEvent) {
    e.preventDefault();
    const url = "/api/studio/calendar";
    const res = await fetch(url, {
      method: selectedEvent ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: selectedEvent?.id,
        title: evTitle,
        date: evDate,
        type: evType,
        allDay: evAllDay,
        startTime: evStart,
        endTime: evEnd,
        location: evLoc,
        notes: evNotes,
      }),
    });
    if (res.ok) {
      await refresh();
      setModalOpen(false);
      toast(selectedEvent ? "Event updated & synced." : "Event added to calendar.");
    } else {
      toast("Could not save calendar event.", "error");
    }
  }

  async function moveEventToDate(eventId: string, targetDate: string) {
    const ev = events.find((x) => x.id === eventId);
    if (!ev || ev.date === targetDate) return;
    if (ev.bookingId) {
      const res = await fetch(`/api/studio/bookings/${ev.bookingId}/reschedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: targetDate, sessionId: ev.sessionId, overrideConflict: false }),
      });
      if (res.status === 409) {
        toast("Conflict detected on that date! Open the booking to review or override.", "error");
        return;
      }
      if (res.ok) {
        await refresh();
        toast(`Rescheduled to ${formatDateIN(targetDate)} — reminders synced.`);
      }
    } else {
      await fetch("/api/studio/calendar", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: eventId, date: targetDate }),
      });
      await refresh();
      toast(`Moved to ${formatDateIN(targetDate)}.`);
    }
  }

  const weekDates = Array.from({ length: 7 }, (_, i) => addDays(anchorDate, i));

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Schedule & Calendar</h1>
          <p className="text-xs text-muted">
            Asia/Kolkata · Moving a shoot automatically syncs linked booking dates and reminders.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openNewOn(today)}
          className="inline-flex items-center gap-1.5 rounded-md bg-ink px-4 py-2 text-xs font-medium text-paper hover:bg-accent self-start"
        >
          <Plus className="h-3.5 w-3.5" /> Add event
        </button>
      </div>

      {/* Controls */}
      <div className="studio-card rounded-lg p-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => shiftPeriod(-1)} className="h-8 w-8 inline-flex items-center justify-center rounded border border-border-warm hover:bg-linen" aria-label="Previous">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => setAnchorDate(today)} className="rounded border border-border-warm px-3 py-1 text-xs font-medium hover:bg-linen">
            Today
          </button>
          <button type="button" onClick={() => shiftPeriod(1)} className="h-8 w-8 inline-flex items-center justify-center rounded border border-border-warm hover:bg-linen" aria-label="Next">
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="ml-2 text-sm font-semibold text-ink">{monthTitle}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded border border-border-warm bg-[#FAF8F4] px-2.5 py-1.5 text-xs"
          >
            <option value="all">All event types</option>
            {Object.entries(EVENT_COLORS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>

          <div className="inline-flex rounded border border-border-warm bg-[#FAF8F4] p-0.5 text-xs">
            {(["month", "week", "day", "agenda"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`px-2.5 py-1 rounded capitalize ${view === v ? "bg-white text-ink font-medium shadow-xs" : "text-muted"}`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Month View */}
      {view === "month" && (
        <div className="studio-card rounded-lg overflow-hidden">
          <div className="grid grid-cols-7 border-b border-border-warm bg-[#FAF8F4] text-[11px] font-medium text-muted text-center py-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-border-warm">
            {monthDays.cells.map((dateStr, idx) => {
              if (!dateStr) return <div key={`e-${idx}`} className="min-h-[92px] bg-[#FAF8F4]/50" />;
              const dayEvents = events.filter((e) => e.date === dateStr);
              const isToday = dateStr === today;
              return (
                <div
                  key={dateStr}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => { if (dragEventId) { moveEventToDate(dragEventId, dateStr); setDragEventId(null); } }}
                  onClick={() => openNewOn(dateStr)}
                  className={`min-h-[92px] p-1.5 cursor-pointer hover:bg-[#FAF8F4] transition-colors ${isToday ? "bg-accent/[0.04]" : ""}`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className={`text-xs font-mono-tabular px-1.5 py-0.5 rounded ${isToday ? "bg-accent text-white font-medium" : "text-graphite"}`}>
                      {Number(dateStr.slice(8))}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map((ev) => {
                      const c = EVENT_COLORS[ev.type] || EVENT_COLORS.personal_reminder;
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          draggable
                          onDragStart={() => setDragEventId(ev.id)}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEvent(ev);
                            setEvTitle(ev.title);
                            setEvDate(ev.date);
                            setEvType(ev.type);
                            setEvAllDay(ev.allDay);
                            setEvStart(ev.startTime || "10:00");
                            setEvEnd(ev.endTime || "12:00");
                            setEvLoc(ev.location || "");
                            setEvNotes(ev.notes || "");
                            setModalOpen(true);
                          }}
                          className={`w-full text-left truncate rounded border px-1.5 py-0.5 text-[10px] font-medium ${c.badge}`}
                        >
                          {ev.startTime ? `${ev.startTime} ` : ""}{ev.title}
                        </button>
                      );
                    })}
                    {dayEvents.length > 3 && (
                      <p className="text-[10px] text-muted px-1">+{dayEvents.length - 3} more</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Week View */}
      {view === "week" && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDates.map((d) => {
            const list = events.filter((e) => e.date === d);
            return (
              <div key={d} className={`studio-card rounded-lg p-3 space-y-2 ${d === today ? "ring-1 ring-accent" : ""}`}>
                <div className="flex items-center justify-between border-b border-border-warm pb-1.5">
                  <span className="text-xs font-semibold text-ink">{formatDateIN(d)}</span>
                  <button type="button" onClick={() => openNewOn(d)} className="text-muted hover:text-accent"><Plus className="h-3.5 w-3.5" /></button>
                </div>
                {list.length === 0 ? (
                  <p className="text-[11px] text-muted">Free</p>
                ) : (
                  list.map((ev) => (
                    <div key={ev.id} className={`rounded border p-2 text-[11px] space-y-0.5 ${EVENT_COLORS[ev.type].badge}`}>
                      <p className="font-medium">{ev.title}</p>
                      {ev.startTime && <p className="opacity-80">{ev.startTime}–{ev.endTime}</p>}
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Day & Agenda Views */}
      {(view === "day" || view === "agenda") && (
        <div className="studio-card rounded-lg divide-y divide-border-warm">
          {(view === "day" ? events.filter((e) => e.date === anchorDate) : events).length === 0 ? (
            <p className="p-8 text-center text-sm text-muted">No events scheduled.</p>
          ) : (
            (view === "day" ? events.filter((e) => e.date === anchorDate) : events).map((ev) => {
              const c = EVENT_COLORS[ev.type];
              return (
                <div key={ev.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className={`mt-1.5 h-2.5 w-2.5 rounded-full shrink-0 ${c.dot}`} />
                    <div>
                      <p className="text-sm font-medium text-ink">
                        {ev.title}
                        {ev.status === "overdue" && <span className="ml-2 text-[10px] font-semibold uppercase text-danger">Overdue</span>}
                      </p>
                      <p className="text-xs text-muted">
                        {formatDateIN(ev.date)} {ev.allDay ? "· All day" : `· ${ev.startTime || ""}–${ev.endTime || ""}`} · {c.label}
                      </p>
                      {ev.location && (
                        <a href={ev.mapsUrl || `https://maps.google.com/?q=${encodeURIComponent(ev.location)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-accent hover:underline mt-0.5">
                          <MapPin className="h-3 w-3" /> {ev.location}
                        </a>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEvent(ev);
                      setEvTitle(ev.title);
                      setEvDate(ev.date);
                      setEvType(ev.type);
                      setEvAllDay(ev.allDay);
                      setEvStart(ev.startTime || "10:00");
                      setEvEnd(ev.endTime || "12:00");
                      setEvLoc(ev.location || "");
                      setEvNotes(ev.notes || "");
                      setModalOpen(true);
                    }}
                    className="rounded border border-border-warm px-3 py-1.5 text-xs font-medium text-ink hover:bg-linen self-start"
                  >
                    Edit / Move
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Integration Status Note */}
      <p className="text-[11px] text-muted">
        Google Calendar sync: {data?.integrationStatus.googleCalendarConfigured ? "Connected" : "Not configured yet (add GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET in environment variables to enable real two-way sync)."}
      </p>

      {/* Add / Edit Event Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-ink-deep/45 flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
          <div className="w-full max-w-md rounded-xl bg-white border border-border-warm shadow-xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border-warm bg-[#FAF8F4]">
              <h2 className="text-sm font-semibold text-ink">{selectedEvent ? "Edit / Reschedule Event" : "New Calendar Event"}</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close"><X className="h-4 w-4 text-muted" /></button>
            </div>
            <form onSubmit={saveEvent} className="p-5 space-y-3 text-sm">
              <input required value={evTitle} onChange={(e) => setEvTitle(e.target.value)} placeholder="Event title *" className="w-full rounded-md border border-border-warm px-3 py-2" />
              <div className="grid grid-cols-2 gap-3">
                <select value={evType} onChange={(e) => setEvType(e.target.value as CalendarEventType)} className="rounded-md border border-border-warm px-3 py-2">
                  {Object.entries(EVENT_COLORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <input required type="date" value={evDate} onChange={(e) => setEvDate(e.target.value)} className="rounded-md border border-border-warm px-3 py-2" />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-graphite">
                <input type="checkbox" checked={evAllDay} onChange={(e) => setEvAllDay(e.target.checked)} className="accent-accent" /> All-day event
              </label>
              {!evAllDay && (
                <div className="grid grid-cols-2 gap-3">
                  <input type="time" value={evStart} onChange={(e) => setEvStart(e.target.value)} className="rounded-md border border-border-warm px-3 py-2" />
                  <input type="time" value={evEnd} onChange={(e) => setEvEnd(e.target.value)} className="rounded-md border border-border-warm px-3 py-2" />
                </div>
              )}
              <input value={evLoc} onChange={(e) => setEvLoc(e.target.value)} placeholder="Location / venue (generates Maps link)" className="w-full rounded-md border border-border-warm px-3 py-2" />
              <textarea rows={2} value={evNotes} onChange={(e) => setEvNotes(e.target.value)} placeholder="Notes (optional)" className="w-full rounded-md border border-border-warm px-3 py-2" />
              <div className="pt-2 flex justify-between items-center">
                {selectedEvent && (
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/studio/calendar?id=${selectedEvent.id}`, { method: "DELETE" });
                      await refresh();
                      setModalOpen(false);
                      toast("Event removed.");
                    }}
                    className="text-xs text-danger hover:underline"
                  >
                    Delete
                  </button>
                )}
                <div className="flex gap-2 ml-auto">
                  <button type="button" onClick={() => setModalOpen(false)} className="rounded border border-border-warm px-3 py-1.5 text-xs">Cancel</button>
                  <button type="submit" className="rounded bg-ink text-paper px-4 py-1.5 text-xs font-medium hover:bg-accent">Save</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
