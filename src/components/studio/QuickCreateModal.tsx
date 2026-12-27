"use client";

import { useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { toISTTimestamp, todayIST } from "@/lib/domain/calculations";
import { useStudio } from "./StudioContext";

export function QuickCreateModal() {
  const { data, quickAction, openQuickAction, refresh, toast } = useStudio();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflictWarning, setConflictWarning] = useState<string | null>(null);

  // Shared fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [serviceName, setServiceName] = useState("");
  const [clientId, setClientId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [date, setDate] = useState(todayIST());
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("14:00");
  const [location, setLocation] = useState("");
  const [amount, setAmount] = useState("");
  const [advance, setAdvance] = useState("");
  const [method, setMethod] = useState("upi");
  const [kind, setKind] = useState("advance");
  const [category, setCategory] = useState("travel");
  const [source, setSource] = useState("whatsapp");
  const [notes, setNotes] = useState("");
  const [repeat, setRepeat] = useState("none");
  const [recipient, setRecipient] = useState("owner");
  const [showMore, setShowMore] = useState(false);
  const [overrideConflict, setOverrideConflict] = useState(false);
  const [evType, setEvType] = useState("shoot");
  const [evReminder, setEvReminder] = useState(true);
  const [tentativeDate, setTentativeDate] = useState(false);

  if (!quickAction || !data) return null;

  function reset() {
    setError(null);
    setConflictWarning(null);
    setOverrideConflict(false);
    setName("");
    setPhone("");
    setBusinessName("");
    setProjectName("");
    setLocation("");
    setAmount("");
    setAdvance("");
    setNotes("");
    setShowMore(false);
  }

  function close() {
    reset();
    openQuickAction(null);
  }

  async function submit(e: React.FormEvent, forceOverride = false) {
    e.preventDefault();
    if (!data) return;
    setError(null);
    setSaving(true);
    try {
      const selectedService = serviceName || data.services[0]?.title || "Custom Creative Project";
      let res: Response;

      if (quickAction === "event") {
        res = await fetch("/api/studio/calendar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: name,
            type: evType,
            date,
            allDay: !startTime,
            startTime: startTime || undefined,
            endTime: endTime || undefined,
            location,
            projectId: projectId || undefined,
            notes,
          }),
        });
        if (res.ok && evReminder) {
          await fetch("/api/studio/reminders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: name,
              projectId: projectId || undefined,
              dueAt: toISTTimestamp(date, startTime || "09:00"),
              recipient: "owner",
              repeat: "none",
            }),
          });
        }
      } else if (quickAction === "enquiry") {
        res = await fetch("/api/studio/enquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerName: name,
            businessName,
            phone,
            source,
            serviceName: selectedService,
            preferredDate: date || undefined,
            location,
            estimatedValueRupees: amount ? Number(amount) : undefined,
            requirements: notes,
          }),
        });
      } else if (quickAction === "booking") {
        res = await fetch("/api/studio/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clientId: clientId || undefined,
            clientName: name,
            phone,
            projectName: projectName || `${name || "Client"} — ${selectedService}`,
            serviceName: selectedService,
            date: tentativeDate ? undefined : (date || undefined),
            startTime,
            endTime,
            location,
            agreedAmountRupees: amount ? Number(amount) : undefined,
            advanceReceivedRupees: advance ? Number(advance) : undefined,
            advanceMethod: method,
            notes,
            overrideConflict: forceOverride || overrideConflict,
          }),
        });
      } else if (quickAction === "client") {
        res = await fetch("/api/studio/clients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            businessName,
            phone,
            address: location,
            privateNotes: notes,
          }),
        });
      } else if (quickAction === "payment") {
        const proj = data.projects.find((p) => p.id === projectId) || data.projects[0];
        if (!proj) throw new Error("Create a project first before recording payment.");
        res = await fetch("/api/studio/payments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clientId: proj.clientId,
            projectId: proj.id,
            amountRupees: Number(amount),
            kind,
            method,
            date,
            reference: notes,
            allowDuplicate: forceOverride,
          }),
        });
      } else if (quickAction === "expense") {
        res = await fetch("/api/studio/expenses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            projectId: projectId || "",
            category,
            title: name,
            amountRupees: Number(amount),
            date,
            notes,
          }),
        });
      } else {
        // reminder
        res = await fetch("/api/studio/reminders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: name,
            projectId: projectId || undefined,
            clientId: clientId || undefined,
            dueAt: toISTTimestamp(date, startTime),
            recipient,
            repeat,
            notes,
          }),
        });
      }

      const json = await res.json();
      if (res.status === 409) {
        setConflictWarning(json.error + (json.conflicts?.[0] ? ` (${json.conflicts[0].title} on ${json.conflicts[0].date})` : ""));
        setSaving(false);
        return;
      }
      if (!res.ok) {
        setError(json.error || "Could not save record.");
        setSaving(false);
        return;
      }

      await refresh();
      toast(
        quickAction === "payment" && json.cancelledReminders > 0
          ? `Payment saved! ${json.cancelledReminders} pending reminder(s) stopped automatically.`
          : `Saved ${quickAction} successfully.`
      );
      close();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSaving(false);
    }
  }

  const TITLES: Record<string, string> = {
    event: "Add Event",
    enquiry: "New Enquiry",
    booking: "New Booking",
    client: "Add Client",
    payment: "Record Payment",
    expense: "Add Expense",
    reminder: "Add Reminder",
  };

  return (
    <div
      className="animate-backdrop fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink-deep/45 sm:p-4"
      onClick={close}
    >
      <div
        className="studio-sheet sm:studio-modal w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl bg-white border border-[#E3E5E7] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border-warm bg-[#FAF8F4]">
          <h2 className="text-base font-semibold text-ink">{TITLES[quickAction]}</h2>
          <button type="button" onClick={close} className="p-1 text-muted hover:text-ink" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => submit(e)} className="p-5 space-y-3.5 overflow-y-auto text-sm">
          {quickAction === "event" && (
            <>
              <input
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Event title * (e.g., Wakad Café Shoot)"
                className="w-full rounded-lg border border-[#E3E5E7] px-3 py-2 text-sm focus:border-accent focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {[
                  { k: "shoot", l: "Shoot" },
                  { k: "wedding", l: "Wedding" },
                  { k: "editing", l: "Editing" },
                  { k: "client_meeting", l: "Meeting" },
                  { k: "payment_due", l: "Payment" },
                  { k: "delivery", l: "Delivery" },
                  { k: "personal_reminder", l: "Other" },
                ].map((t) => (
                  <button
                    key={t.k}
                    type="button"
                    onClick={() => setEvType(t.k)}
                    className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                      evType === t.k ? "bg-[#202124] text-white border-[#202124] font-medium" : "bg-white border-[#E3E5E7] text-[#686C73] hover:text-[#202124]"
                    }`}
                  >
                    {t.l}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDate(todayIST())}
                  className={`px-2.5 py-1 rounded-md text-xs border ${date === todayIST() ? "border-accent text-accent bg-accent/5 font-medium" : "border-[#E3E5E7] text-[#686C73]"}`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setDate(d.getDate() + 1);
                    setDate(d.toISOString().slice(0, 10));
                  }}
                  className="px-2.5 py-1 rounded-md text-xs border border-[#E3E5E7] text-[#686C73]"
                >
                  Tomorrow
                </button>
                <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="rounded-md border border-[#E3E5E7] px-2.5 py-1 text-xs" />
                <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="rounded-md border border-[#E3E5E7] px-2.5 py-1 text-xs" />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#686C73]">
                <input type="checkbox" checked={evReminder} onChange={(e) => setEvReminder(e.target.checked)} className="accent-accent" />
                Add in-app reminder for this event
              </label>
              <div>
                <button type="button" onClick={() => setShowMore((v) => !v)} className="text-xs text-accent font-medium hover:underline">
                  {showMore ? "Hide more details" : "+ More details (end time, location, project, notes)"}
                </button>
              </div>
              {showMore && (
                <div className="space-y-2.5 pt-1 border-t border-[#E3E5E7]">
                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="rounded-md border border-[#E3E5E7] px-2.5 py-1.5 text-xs" />
                    <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="rounded-md border border-[#E3E5E7] px-2.5 py-1.5 text-xs">
                      <option value="">No linked project</option>
                      {data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location / venue" className="w-full rounded-md border border-[#E3E5E7] px-3 py-1.5 text-xs" />
                  <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes" className="w-full rounded-md border border-[#E3E5E7] px-3 py-1.5 text-xs" />
                </div>
              )}
            </>
          )}

          {quickAction === "booking" && (
            <>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-ink">Existing client (optional)</span>
                <select
                  value={clientId}
                  onChange={(e) => {
                    setClientId(e.target.value);
                    const c = data.clients.find((x) => x.id === e.target.value);
                    if (c) { setName(c.name); setPhone(c.phone); }
                  }}
                  className="w-full rounded-md border border-border-warm bg-[#FAF8F4] px-3 py-2 text-sm"
                >
                  <option value="">+ New client</option>
                  {data.clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
                  ))}
                </select>
              </label>
              {!clientId && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Client name *" className="rounded-md border border-border-warm px-3 py-2" />
                  <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile number *" className="rounded-md border border-border-warm px-3 py-2" />
                </div>
              )}
              <input required value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="Project name * (e.g., Store Launch Reels)" className="w-full rounded-md border border-border-warm px-3 py-2" />
              <select value={serviceName || data.services[0]?.title || ""} onChange={(e) => setServiceName(e.target.value)} className="w-full rounded-md border border-border-warm px-3 py-2">
                {data.services.map((s) => <option key={s.id} value={s.title}>{s.title}</option>)}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-md border border-border-warm px-2 py-2 text-xs" />
                <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="rounded-md border border-border-warm px-2 py-2 text-xs" />
                <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="rounded-md border border-border-warm px-2 py-2 text-xs" />
              </div>
              <p className="text-[11px] text-muted">Leave date blank if tentative — you can confirm it later.</p>
              <button type="button" onClick={() => setShowMore((v) => !v)} className="text-xs text-accent font-medium hover:underline">
                {showMore ? "Hide extra details" : "+ Add location, price, advance & notes"}
              </button>
              {showMore && (
                <div className="space-y-3 pt-1">
                  <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location / venue" className="w-full rounded-md border border-border-warm px-3 py-2" />
                  <div className="grid grid-cols-2 gap-3">
                    <input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Agreed ₹ (optional)" className="rounded-md border border-border-warm px-3 py-2" />
                    <input type="number" min="0" value={advance} onChange={(e) => setAdvance(e.target.value)} placeholder="Advance received ₹" className="rounded-md border border-border-warm px-3 py-2" />
                  </div>
                  <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes, gear list, or requirements" className="w-full rounded-md border border-border-warm px-3 py-2" />
                </div>
              )}
            </>
          )}

          {quickAction === "enquiry" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name *" className="rounded-md border border-border-warm px-3 py-2" />
                <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile number *" className="rounded-md border border-border-warm px-3 py-2" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select value={source} onChange={(e) => setSource(e.target.value)} className="rounded-md border border-border-warm px-3 py-2">
                  <option value="whatsapp">WhatsApp</option>
                  <option value="phone">Phone call</option>
                  <option value="instagram">Instagram</option>
                  <option value="referral">Referral</option>
                  <option value="returning_client">Returning client</option>
                  <option value="other">Other</option>
                </select>
                <select value={serviceName || data.services[0]?.title || ""} onChange={(e) => setServiceName(e.target.value)} className="rounded-md border border-border-warm px-3 py-2">
                  {data.services.map((s) => <option key={s.id} value={s.title}>{s.title}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-md border border-border-warm px-3 py-2" />
                <input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Est. value ₹ (optional)" className="rounded-md border border-border-warm px-3 py-2" />
              </div>
              <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location (optional)" className="w-full rounded-md border border-border-warm px-3 py-2" />
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Customer requirements..." className="w-full rounded-md border border-border-warm px-3 py-2" />
            </>
          )}

          {quickAction === "client" && (
            <>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Client name *" className="w-full rounded-md border border-border-warm px-3 py-2" />
              <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone / WhatsApp *" className="w-full rounded-md border border-border-warm px-3 py-2" />
              <input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Business name (optional)" className="w-full rounded-md border border-border-warm px-3 py-2" />
              <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Address / area (optional)" className="w-full rounded-md border border-border-warm px-3 py-2" />
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Private notes" className="w-full rounded-md border border-border-warm px-3 py-2" />
            </>
          )}

          {quickAction === "payment" && (
            <>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-ink">Project</span>
                <select required value={projectId || data.projects[0]?.id || ""} onChange={(e) => setProjectId(e.target.value)} className="w-full rounded-md border border-border-warm px-3 py-2">
                  {data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <input required type="number" step="0.01" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount in ₹ *" className="rounded-md border border-border-warm px-3 py-2" />
                <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-md border border-border-warm px-3 py-2" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select value={kind} onChange={(e) => setKind(e.target.value)} className="rounded-md border border-border-warm px-3 py-2">
                  <option value="advance">Advance</option>
                  <option value="partial">Partial / Installment</option>
                  <option value="final">Final payment</option>
                  <option value="refund">Refund</option>
                </select>
                <select value={method} onChange={(e) => setMethod(e.target.value)} className="rounded-md border border-border-warm px-3 py-2">
                  <option value="upi">UPI</option>
                  <option value="qr_code">QR Code</option>
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank transfer</option>
                  <option value="payment_link">Payment link</option>
                </select>
              </div>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="UPI ref / transaction ID / note (optional)" className="w-full rounded-md border border-border-warm px-3 py-2" />
            </>
          )}

          {quickAction === "expense" && (
            <>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="What did you spend on? *" className="w-full rounded-md border border-border-warm px-3 py-2" />
              <div className="grid grid-cols-2 gap-3">
                <input required type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount in ₹ *" className="rounded-md border border-border-warm px-3 py-2" />
                <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-md border border-border-warm px-3 py-2" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-md border border-border-warm px-3 py-2">
                  <option value="travel">Travel</option>
                  <option value="fuel">Fuel</option>
                  <option value="equipment_rental">Equipment rental</option>
                  <option value="camera_rental">Camera rental</option>
                  <option value="assistants">Assistants</option>
                  <option value="freelance_editors">Freelance editors</option>
                  <option value="studio_rental">Studio rental</option>
                  <option value="props">Props</option>
                  <option value="food">Food</option>
                  <option value="software_subscriptions">Software</option>
                  <option value="printing">Printing</option>
                  <option value="marketing">Marketing</option>
                  <option value="miscellaneous">Miscellaneous</option>
                </select>
                <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="rounded-md border border-border-warm px-3 py-2">
                  <option value="">General business expense</option>
                  {data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" className="w-full rounded-md border border-border-warm px-3 py-2" />
            </>
          )}

          {quickAction === "reminder" && (
            <>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="What do you want to be reminded about? *" className="w-full rounded-md border border-border-warm px-3 py-2" />
              <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-full rounded-md border border-border-warm px-3 py-2">
                <option value="">Related project (optional)</option>
                {data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-md border border-border-warm px-3 py-2" />
                <input required type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="rounded-md border border-border-warm px-3 py-2" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select value={recipient} onChange={(e) => setRecipient(e.target.value)} className="rounded-md border border-border-warm px-3 py-2">
                  <option value="owner">Only me</option>
                  <option value="customer">Customer (draft)</option>
                  <option value="both">Both</option>
                </select>
                <select value={repeat} onChange={(e) => setRepeat(e.target.value)} className="rounded-md border border-border-warm px-3 py-2">
                  <option value="none">Repeat: Never</option>
                  <option value="daily">Daily</option>
                  <option value="every_few_days">Every few days</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
            </>
          )}

          {conflictWarning && (
            <div className="rounded-md border border-warn/40 bg-warn/10 p-3 text-xs text-warn space-y-2">
              <p className="flex items-start gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{conflictWarning}</span>
              </p>
              <button
                type="button"
                onClick={(e) => submit(e, true)}
                className="rounded bg-warn text-white px-3 py-1.5 font-medium"
              >
                Save anyway (override warning)
              </button>
            </div>
          )}

          {error && (
            <p className="rounded-md bg-danger/10 border border-danger/20 px-3 py-2 text-xs text-danger">
              {error}
            </p>
          )}

          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={close} className="rounded-md border border-border-warm px-4 py-2 text-xs font-medium text-graphite hover:text-ink">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-md bg-ink px-4 py-2 text-xs font-medium text-paper hover:bg-accent disabled:opacity-60">
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
