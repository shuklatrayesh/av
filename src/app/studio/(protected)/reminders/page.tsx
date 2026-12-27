"use client";

import { useState } from "react";
import { Bell, CheckCircle2, Clock, MessageCircle, Plus, RefreshCw } from "lucide-react";
import {
  buildWhatsAppUrl,
  formatDateTimeIN,
  toISTTimestamp,
  todayIST,
  WHATSAPP_TEMPLATES,
} from "@/lib/domain/calculations";
import { StatusBadge } from "@/components/studio/StatusBadge";
import { useStudio } from "@/components/studio/StudioContext";

export default function RemindersPage() {
  const { data, refresh, toast } = useStudio();
  const [tab, setTab] = useState<"reminders" | "notifications" | "automations" | "templates">("reminders");

  // 5-question quick reminder creator
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState("");
  const [date, setDate] = useState(todayIST());
  const [time, setTime] = useState("10:00");
  const [recipient, setRecipient] = useState<"owner" | "customer" | "both">("owner");
  const [repeat, setRepeat] = useState("none");
  const [templateLang, setTemplateLang] = useState<"en" | "hi" | "mr">("en");

  if (!data) return null;

  const unread = data.notifications.filter((n) => n.status === "unread" || n.status === "prepared").length;

  async function createReminder(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/studio/reminders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        projectId: projectId || undefined,
        dueAt: toISTTimestamp(date, time),
        recipient,
        repeat,
        channels: recipient === "owner" ? ["in_app"] : ["in_app", "whatsapp_manual"],
        templateLanguage: templateLang,
      }),
    });
    if (res.ok) {
      setTitle("");
      await refresh();
      toast("Reminder saved.");
    }
  }

  async function updateReminder(id: string, payload: Record<string, unknown>, msg: string) {
    const res = await fetch("/api/studio/reminders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...payload }),
    });
    if (res.ok) {
      await refresh();
      toast(msg);
    }
  }

  async function toggleAutomation(id: string, enabled: boolean) {
    const res = await fetch("/api/studio/reminders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "automation", id, enabled }),
    });
    if (res.ok) {
      await refresh();
      toast(enabled ? "Automation turned on." : "Automation turned off.");
    }
  }

  async function runSchedulerCheck() {
    const res = await fetch("/api/studio/reminders/tick", { method: "POST" });
    const json = await res.json();
    await refresh();
    toast(`Checked due reminders (${json.triggered || 0} triggered).`);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Reminders & Automations</h1>
          <p className="text-xs text-muted">
            Never miss a shoot, editing deadline, follow-up, or pending payment.
          </p>
        </div>
        <button
          type="button"
          onClick={runSchedulerCheck}
          className="inline-flex items-center gap-1.5 rounded-md border border-border-warm bg-white px-3 py-1.5 text-xs font-medium hover:border-accent self-start"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Check due reminders now
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-border-warm">
        {[
          { k: "reminders", l: `My Reminders (${data.reminders.length})` },
          { k: "notifications", l: `Notification Centre (${unread} new)` },
          { k: "automations", l: `Smart Automations (${data.automationRules.filter((a) => a.enabled).length} on)` },
          { k: "templates", l: "WhatsApp Templates (EN / HI / MR)" },
        ].map((t) => (
          <button
            key={t.k}
            type="button"
            onClick={() => setTab(t.k as typeof tab)}
            className={`px-4 py-2 text-xs font-medium border-b-2 transition-colors ${
              tab === t.k ? "border-accent text-accent" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.l}
          </button>
        ))}
      </div>

      {/* Reminders Tab */}
      {tab === "reminders" && (
        <div className="grid gap-5 lg:grid-cols-12">
          <form onSubmit={createReminder} className="lg:col-span-5 studio-card rounded-lg p-5 space-y-3 text-xs self-start">
            <h2 className="text-sm font-semibold text-ink flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-accent" /> Create a reminder in seconds
            </h2>
            <label className="block space-y-1">
              <span className="font-medium text-ink">1. What do you want to be reminded about?</span>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Charge batteries for Wakad shoot" className="w-full rounded border border-border-warm px-3 py-2 text-sm" />
            </label>
            <label className="block space-y-1">
              <span className="font-medium text-ink">2. Related project (optional)</span>
              <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-full rounded border border-border-warm px-3 py-2">
                <option value="">General / no project</option>
                {data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <div className="space-y-1">
              <span className="font-medium text-ink block">3. When?</span>
              <div className="grid grid-cols-2 gap-2">
                <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded border border-border-warm px-2.5 py-2" />
                <input required type="time" value={time} onChange={(e) => setTime(e.target.value)} className="rounded border border-border-warm px-2.5 py-2" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 block">
                <span className="font-medium text-ink">4. Who?</span>
                <select value={recipient} onChange={(e) => setRecipient(e.target.value as "owner" | "customer" | "both")} className="w-full rounded border border-border-warm px-2.5 py-2">
                  <option value="owner">Only me</option>
                  <option value="customer">Customer (draft)</option>
                  <option value="both">Both</option>
                </select>
              </label>
              <label className="space-y-1 block">
                <span className="font-medium text-ink">5. Repeat?</span>
                <select value={repeat} onChange={(e) => setRepeat(e.target.value)} className="w-full rounded border border-border-warm px-2.5 py-2">
                  <option value="none">Never</option>
                  <option value="daily">Daily</option>
                  <option value="every_few_days">Every few days</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </label>
            </div>
            <button type="submit" className="w-full rounded bg-ink text-paper py-2.5 font-medium hover:bg-accent">
              Save Reminder
            </button>
          </form>

          <div className="lg:col-span-7 studio-card rounded-lg divide-y divide-border-warm">
            {data.reminders.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted">No reminders yet.</p>
            ) : (
              data.reminders.map((r) => (
                <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-ink">{r.title}</p>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="text-muted">
                      {formatDateTimeIN(r.dueAt)} · {r.recipient === "owner" ? "Only me" : r.recipient}
                      {r.repeat !== "none" ? ` · Repeats ${r.repeat.replace(/_/g, " ")}` : ""}
                    </p>
                  </div>
                  {r.status !== "completed" && r.status !== "cancelled" && (
                    <div className="flex flex-wrap gap-1.5 shrink-0">
                      <button type="button" onClick={() => updateReminder(r.id, { status: "completed" }, "Marked complete!")} className="inline-flex items-center gap-1 rounded border border-success/30 text-success px-2 py-1 hover:bg-success/10">
                        <CheckCircle2 className="h-3 w-3" /> Done
                      </button>
                      <button type="button" onClick={() => updateReminder(r.id, { snoozeMinutes: 60 }, "Snoozed 1 hour.")} className="inline-flex items-center gap-1 rounded border border-border-warm px-2 py-1 hover:bg-linen">
                        <Clock className="h-3 w-3" /> +1h
                      </button>
                      <button type="button" onClick={() => updateReminder(r.id, { status: "cancelled" }, "Reminder cancelled.")} className="rounded border border-danger/25 text-danger px-2 py-1 hover:bg-danger/10">
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Notification Centre */}
      {tab === "notifications" && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/studio/reminders", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ entity: "notification_read_all" }),
                });
                await refresh();
              }}
              className="text-xs text-accent font-medium hover:underline"
            >
              Mark all read
            </button>
          </div>
          <div className="studio-card rounded-lg divide-y divide-border-warm">
            {data.notifications.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted">No notifications yet.</p>
            ) : (
              data.notifications.map((n) => (
                <div key={n.id} className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${n.status === "unread" ? "bg-accent/[0.03]" : ""}`}>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Bell className="h-3.5 w-3.5 text-accent shrink-0" />
                      <p className="text-sm font-medium text-ink">{n.title}</p>
                      <span className="text-[10px] rounded bg-linen px-1.5 py-0.5 text-muted">
                        {n.status === "prepared" ? "Prepared (not sent)" : n.status}
                      </span>
                    </div>
                    <p className="text-graphite">{n.body}</p>
                    <p className="text-[11px] text-muted">{formatDateTimeIN(n.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {n.whatsappPhone && (
                      <a
                        href={buildWhatsAppUrl(n.whatsappPhone, n.whatsappMessage)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded border border-border-warm px-2.5 py-1.5 text-success font-medium hover:bg-success/5"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> Open WhatsApp
                      </a>
                    )}
                    {n.status !== "read" && (
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch("/api/studio/reminders", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ entity: "notification", id: n.id, status: "read" }),
                          });
                          await refresh();
                        }}
                        className="rounded border border-border-warm px-2.5 py-1.5 hover:bg-linen"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
          <p className="text-[11px] text-muted">
            Push notifications: {data.integrationStatus.webPushConfigured ? "Configured" : "Not configured yet (add VAPID keys in .env.local to receive background alerts while the browser is closed)."} · WhatsApp Cloud API: {data.integrationStatus.whatsappApiConfigured ? "Connected" : "Manual prefilled handoff active (never falsely marks messages as delivered)."}
          </p>
        </div>
      )}

      {/* Smart Automations */}
      {tab === "automations" && (
        <div className="studio-card rounded-lg divide-y divide-border-warm">
          {data.automationRules.map((rule) => (
            <div key={rule.id} className="p-4 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-medium text-ink">{rule.name}</p>
                <p className="text-xs text-graphite">{rule.plainDescription}</p>
                <p className="text-[11px] text-muted">
                  Recipient: {rule.recipient} · Channel: {rule.channel === "whatsapp_manual" ? "WhatsApp draft (review before send)" : rule.channel.replace(/_/g, " ")} · Window: {rule.sendWindowStart}–{rule.sendWindowEnd} IST
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={rule.enabled}
                onClick={() => toggleAutomation(rule.id, !rule.enabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors ${
                  rule.enabled ? "bg-accent" : "bg-border-warm"
                }`}
              >
                <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${rule.enabled ? "translate-x-5" : "translate-x-0"}`} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* EN / HI / MR Templates */}
      {tab === "templates" && (
        <div className="space-y-4">
          <div className="inline-flex gap-1 rounded border border-border-warm bg-white p-1 text-xs">
            {([["en", "English"], ["hi", "हिंदी (Hindi)"], ["mr", "मराठी (Marathi)"]] as const).map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => setTemplateLang(code)}
                className={`px-3 py-1 rounded ${templateLang === code ? "bg-ink text-paper font-medium" : "text-graphite"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {Object.entries(WHATSAPP_TEMPLATES).map(([key, langs]) => (
              <div key={key} className="studio-card rounded-lg p-4 space-y-2 text-xs">
                <p className="font-semibold text-ink capitalize">{key.replace(/_/g, " ")}</p>
                <p className="text-graphite leading-relaxed bg-[#FAF8F4] border border-border-warm rounded p-3">
                  {langs[templateLang]}
                </p>
                <p className="text-[10px] text-muted">Manual WhatsApp shortcut prepares this text for your review before sending.</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
