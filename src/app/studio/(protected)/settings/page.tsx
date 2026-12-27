"use client";

import { useState } from "react";
import { Download, Save, Trash2 } from "lucide-react";
import { useStudio } from "@/components/studio/StudioContext";

export default function SettingsPage() {
  const { data, refresh, toast } = useStudio();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState(() => ({
    businessName: data?.settings.businessName || "",
    primaryPhone: data?.settings.primaryPhone || "",
    primaryWhatsapp: data?.settings.primaryWhatsapp || "",
    email: data?.settings.email || "",
    location: data?.settings.location || "",
    instagramUrl: data?.settings.instagramUrl || "",
    paymentReceivingName: data?.settings.paymentReceivingName || "",
    upiId: data?.settings.upiId || "",
    gstNumber: data?.settings.gstNumber || "",
    gstRatePercent: String(data?.settings.gstRatePercent ?? 18),
    quotationPrefix: data?.settings.quotationPrefix || "AVF-Q",
    invoicePrefix: data?.settings.invoicePrefix || "AVF-INV",
    receiptPrefix: data?.settings.receiptPrefix || "AVF-REC",
    showAvailabilityPublicly: Boolean(data?.settings.showAvailabilityPublicly),
    heroHeadline: data?.settings.heroHeadline || "",
    heroSubheadline: data?.settings.heroSubheadline || "",
    heroShowreelUrl: data?.settings.heroShowreelUrl || "",
  }));

  if (!data) return null;

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/studio/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          gstRatePercent: Number(form.gstRatePercent || 18),
        }),
      });
      if (res.ok) {
        await refresh();
        toast("Settings saved.");
      } else {
        toast("Could not save settings.", "error");
      }
    } finally {
      setSaving(false);
    }
  }

  async function clearDemo() {
    if (!window.confirm("Remove all sample demo records? Your real website content and real records will stay untouched.")) return;
    const res = await fetch("/api/studio/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "clear_demo_data" }),
    });
    if (res.ok) {
      await refresh();
      toast("Demo records removed.");
    }
  }

  async function restoreDemo() {
    const res = await fetch("/api/studio/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "restore_demo_data" }),
    });
    if (res.ok) {
      await refresh();
      toast("Sample demo records restored.");
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Settings</h1>
        <p className="text-xs text-muted">Business identity, Indian UPI payment details, GST/tax options, integrations, and backups.</p>
      </div>

      <form onSubmit={saveSettings} className="space-y-5 text-xs">
        <section className="studio-card rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold text-ink">Business Identity & Contact</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-medium text-ink">Business Name</span>
              <input value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="w-full rounded border border-border-warm px-3 py-2" />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink">Location</span>
              <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="w-full rounded border border-border-warm px-3 py-2" />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink">Primary Phone</span>
              <input value={form.primaryPhone} onChange={(e) => setForm({ ...form, primaryPhone: e.target.value })} className="w-full rounded border border-border-warm px-3 py-2" />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink">WhatsApp Number (digits w/ country code)</span>
              <input value={form.primaryWhatsapp} onChange={(e) => setForm({ ...form, primaryWhatsapp: e.target.value })} className="w-full rounded border border-border-warm px-3 py-2" />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink">Email</span>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded border border-border-warm px-3 py-2" />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink">Instagram URL</span>
              <input value={form.instagramUrl} onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })} className="w-full rounded border border-border-warm px-3 py-2" />
            </label>
          </div>
          <label className="inline-flex items-center gap-2 text-graphite">
            <input type="checkbox" checked={form.showAvailabilityPublicly} onChange={(e) => setForm({ ...form, showAvailabilityPublicly: e.target.checked })} className="accent-accent" />
            Show only busy/available status on the public enquiry page (never reveals client names or shoot details)
          </label>
        </section>

        <section className="studio-card rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold text-ink">Hero Messaging (Public Website)</h2>
          <input value={form.heroHeadline} onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })} placeholder="Hero headline" className="w-full rounded border border-border-warm px-3 py-2" />
          <textarea rows={2} value={form.heroSubheadline} onChange={(e) => setForm({ ...form, heroSubheadline: e.target.value })} placeholder="Hero subheadline" className="w-full rounded border border-border-warm px-3 py-2" />
          <input value={form.heroShowreelUrl} onChange={(e) => setForm({ ...form, heroShowreelUrl: e.target.value })} placeholder="Optional muted 10-15s showreel MP4 URL (leave blank to use real still collage)" className="w-full rounded border border-border-warm px-3 py-2" />
        </section>

        <section className="studio-card rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-semibold text-ink">Payment Receiving & Tax (INR · Asia/Kolkata)</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-medium text-ink">Receiving Name</span>
              <input value={form.paymentReceivingName} onChange={(e) => setForm({ ...form, paymentReceivingName: e.target.value })} className="w-full rounded border border-border-warm px-3 py-2" />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink">Business UPI ID</span>
              <input value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} placeholder="e.g., avfilms@okaxis" className="w-full rounded border border-border-warm px-3 py-2" />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink">GST Number (leave empty if not applicable)</span>
              <input value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} placeholder="Only enter verified GSTIN" className="w-full rounded border border-border-warm px-3 py-2" />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink">Default GST Rate %</span>
              <input type="number" value={form.gstRatePercent} onChange={(e) => setForm({ ...form, gstRatePercent: e.target.value })} className="w-full rounded border border-border-warm px-3 py-2" />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-medium text-ink">Quote prefix</span>
              <input value={form.quotationPrefix} onChange={(e) => setForm({ ...form, quotationPrefix: e.target.value })} className="w-full rounded border border-border-warm px-3 py-2" />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink">Invoice prefix</span>
              <input value={form.invoicePrefix} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })} className="w-full rounded border border-border-warm px-3 py-2" />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-ink">Receipt prefix</span>
              <input value={form.receiptPrefix} onChange={(e) => setForm({ ...form, receiptPrefix: e.target.value })} className="w-full rounded border border-border-warm px-3 py-2" />
            </label>
          </div>
        </section>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-md bg-ink text-paper px-5 py-2.5 text-xs font-medium hover:bg-accent disabled:opacity-60">
            <Save className="h-3.5 w-3.5" /> {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>

      {/* Integrations Status */}
      <section className="studio-card rounded-lg p-5 space-y-3 text-xs">
        <h2 className="text-sm font-semibold text-ink">Integrations Readiness</h2>
        <div className="divide-y divide-border-warm">
          {[
            { name: "Database & Auth Mode", ok: true, detail: data.integrationStatus.dataMode === "firebase" ? "Firebase Cloud Firestore" : "Local atomic server JSON (.data/studio-db.json)" },
            { name: "Firebase Cloud (optional upgrade)", ok: data.integrationStatus.firebaseConfigured, detail: data.integrationStatus.firebaseConfigured ? "Configured" : "Add Firebase keys in .env.local to migrate to Cloud Firestore + Auth" },
            { name: "Background Web Push (VAPID)", ok: data.integrationStatus.webPushConfigured, detail: data.integrationStatus.webPushConfigured ? "Configured" : "Requires VAPID keys in .env.local + Cron hitting /api/studio/reminders/tick" },
            { name: "Google Calendar Sync", ok: data.integrationStatus.googleCalendarConfigured, detail: data.integrationStatus.googleCalendarConfigured ? "Connected" : "Requires GOOGLE_CLIENT_ID / SECRET OAuth credentials" },
            { name: "WhatsApp Business Cloud API", ok: data.integrationStatus.whatsappApiConfigured, detail: data.integrationStatus.whatsappApiConfigured ? "Connected" : "Using honest manual prefilled WhatsApp shortcuts" },
            { name: "Email Alerts (Resend)", ok: data.integrationStatus.emailConfigured, detail: data.integrationStatus.emailConfigured ? "Connected" : "Optional — add RESEND_API_KEY in .env.local" },
          ].map((item) => (
            <div key={item.name} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span className="font-medium text-ink">{item.name}</span>
              <span className={item.ok ? "text-success font-medium" : "text-muted"}>{item.detail}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Backups & Demo Data */}
      <section className="studio-card rounded-lg p-5 space-y-4 text-xs">
        <h2 className="text-sm font-semibold text-ink">Data Export & Demo Controls</h2>
        <div className="flex flex-wrap gap-2">
          <a href="/api/studio/export?type=backup" className="inline-flex items-center gap-1.5 rounded border border-border-warm px-3 py-2 font-medium hover:bg-linen">
            <Download className="h-3.5 w-3.5" /> Download Full JSON Backup
          </a>
          <a href="/api/studio/export?type=payments_csv" className="inline-flex items-center gap-1.5 rounded border border-border-warm px-3 py-2 font-medium hover:bg-linen">
            <Download className="h-3.5 w-3.5" /> Payments CSV
          </a>
          <a href="/api/studio/export?type=expenses_csv" className="inline-flex items-center gap-1.5 rounded border border-border-warm px-3 py-2 font-medium hover:bg-linen">
            <Download className="h-3.5 w-3.5" /> Expenses CSV
          </a>
          {data.demoSeeded ? (
            <button type="button" onClick={clearDemo} className="inline-flex items-center gap-1.5 rounded border border-danger/30 text-danger px-3 py-2 font-medium hover:bg-danger/5">
              <Trash2 className="h-3.5 w-3.5" /> Clear Demo Sample Data
            </button>
          ) : (
            <button type="button" onClick={restoreDemo} className="inline-flex items-center gap-1.5 rounded border border-border-warm px-3 py-2 font-medium hover:bg-linen">
              Restore Demo Samples
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
