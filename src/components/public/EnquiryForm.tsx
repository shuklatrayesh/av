"use client";

import { useState } from "react";
import { Calendar, CheckCircle2, MessageCircle, Send } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/domain/calculations";
import type { ServiceCategory } from "@/lib/types";

interface Props {
  services: ServiceCategory[];
  primaryWhatsapp: string;
  defaultService?: string;
  bookedDates?: string[];
  showAvailability?: boolean;
}

export function EnquiryForm({
  services,
  primaryWhatsapp,
  defaultService = "",
  bookedDates = [],
  showAvailability = true,
}: Props) {
  const [customerName, setCustomerName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [serviceName, setServiceName] = useState(defaultService || services[0]?.title || "");
  const [dateUndecided, setDateUndecided] = useState(false);
  const [preferredDate, setPreferredDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [location, setLocation] = useState("");
  const [approxBudget, setApproxBudget] = useState("");
  const [requirements, setRequirements] = useState("");
  const [preferredContact, setPreferredContact] = useState<"whatsapp" | "phone" | "email">("whatsapp");
  const [privacyConsent, setPrivacyConsent] = useState(true);
  const [websiteUrl, setWebsiteUrl] = useState(""); // honeypot

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  const selectedDateBusy =
    showAvailability && !dateUndecided && preferredDate && bookedDates.includes(preferredDate);

  const waSummary = `Hello AV Films, I'm ${customerName || "interested in a project"}. Service: ${serviceName}. ${
    !dateUndecided && preferredDate ? `Preferred date: ${preferredDate}. ` : "Date undecided. "
  }${location ? `Location: ${location}. ` : ""}${requirements ? `Details: ${requirements}` : ""}`.trim();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const matched = services.find((s) => s.title === serviceName);
      const res = await fetch("/api/public/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          businessName,
          phone,
          email,
          serviceId: matched?.id,
          serviceName,
          preferredDate: dateUndecided ? "" : preferredDate,
          preferredTime: dateUndecided ? "" : preferredTime,
          dateUndecided,
          location,
          approxBudget,
          requirements,
          preferredContact,
          privacyConsent,
          website_url: websiteUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit enquiry. Please check your details.");
      } else {
        setDoneMessage(data.message || "Thank you! We received your enquiry.");
      }
    } catch {
      setError("Network issue while sending enquiry. You can also reach us directly on WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  }

  if (doneMessage) {
    return (
      <div className="surface-card rounded-lg p-8 text-center space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/10 text-success">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="font-display text-2xl font-medium text-ink">Enquiry received</h3>
        <p className="text-sm text-graphite max-w-md mx-auto leading-relaxed">{doneMessage}</p>
        <p className="text-xs text-muted">
          Note: This is an enquiry, not a confirmed booking yet. AV Films will confirm dates and details with you directly.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href={buildWhatsAppUrl(primaryWhatsapp, waSummary)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-paper hover:bg-accent transition-colors"
          >
            <MessageCircle className="h-4 w-4 text-[#66E099]" />
            Continue on WhatsApp
          </a>
          <button
            type="button"
            onClick={() => {
              setDoneMessage(null);
              setRequirements("");
              setPreferredDate("");
            }}
            className="text-sm text-graphite hover:text-ink underline-offset-4 hover:underline"
          >
            Send another enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="surface-card rounded-lg p-6 sm:p-8 space-y-5">
      {/* Honeypot */}
      <input
        type="text"
        name="website_url"
        value={websiteUrl}
        onChange={(e) => setWebsiteUrl(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-ink">
            Your Name <span className="text-accent">*</span>
          </span>
          <input
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="e.g., Rohan Deshmukh"
            className="w-full rounded-md border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-ink">
            Mobile / WhatsApp Number <span className="text-accent">*</span>
          </span>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98XXX XXXXX"
            className="w-full rounded-md border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-ink">
            Required Service <span className="text-accent">*</span>
          </span>
          <select
            required
            value={serviceName}
            onChange={(e) => setServiceName(e.target.value)}
            className="w-full rounded-md border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
          >
            {services.map((s) => (
              <option key={s.id} value={s.title}>
                {s.title}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-ink">Business / Brand Name (optional)</span>
          <input
            type="text"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Shop, café, company, or family name"
            className="w-full rounded-md border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
          />
        </label>
      </div>

      {/* Preferred Date / Time */}
      <div className="rounded-md border border-border-warm bg-paper/70 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
            <Calendar className="h-3.5 w-3.5 text-accent" />
            Preferred Shoot Date & Time (optional)
          </span>
          <label className="inline-flex items-center gap-2 text-xs text-graphite cursor-pointer">
            <input
              type="checkbox"
              checked={dateUndecided}
              onChange={(e) => setDateUndecided(e.target.checked)}
              className="rounded border-border-warm accent-accent"
            />
            Not decided yet
          </label>
        </div>

        {!dateUndecided && (
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="date"
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              className="w-full rounded-md border border-border-warm bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
            <input
              type="text"
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              placeholder="Morning / Evening / e.g. 4:00 PM"
              className="w-full rounded-md border border-border-warm bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
            />
          </div>
        )}

        {selectedDateBusy && (
          <p className="text-xs text-warn bg-warn/10 border border-warn/20 rounded px-3 py-2">
            This date currently has a busy slot on our schedule. You can still submit your enquiry and we&apos;ll confirm alternate times or availability.
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-ink">Location or Venue (optional)</span>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g., Pimpri, Wakad, Pune, or Outstation"
            className="w-full rounded-md border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-ink">Approximate Budget (optional)</span>
          <input
            type="text"
            value={approxBudget}
            onChange={(e) => setApproxBudget(e.target.value)}
            placeholder="Open to discussion"
            className="w-full rounded-md border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-ink">Email (optional)</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-md border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-ink">Preferred Contact Method</span>
          <select
            value={preferredContact}
            onChange={(e) => setPreferredContact(e.target.value as "whatsapp" | "phone" | "email")}
            className="w-full rounded-md border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
          >
            <option value="whatsapp">WhatsApp</option>
            <option value="phone">Phone call</option>
            <option value="email">Email</option>
          </select>
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-ink">Project Details (optional)</span>
        <textarea
          rows={3}
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
          placeholder="Tell us what you're looking for — number of reels/photos, event details, or any reference idea."
          className="w-full rounded-md border border-border-warm bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
        />
      </label>

      <label className="flex items-start gap-2.5 text-xs text-graphite cursor-pointer">
        <input
          type="checkbox"
          required
          checked={privacyConsent}
          onChange={(e) => setPrivacyConsent(e.target.checked)}
          className="mt-0.5 rounded border-border-warm accent-accent"
        />
        <span>
          I agree that AV Films may contact me via WhatsApp, phone, or email regarding this project enquiry. No payment or account is required.
        </span>
      </label>

      {error && (
        <p className="rounded-md bg-danger/10 border border-danger/20 px-3.5 py-2.5 text-xs text-danger">
          {error}
        </p>
      )}

      <div className="pt-1 flex flex-col sm:flex-row gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-ink px-5 py-3 text-sm font-medium text-paper hover:bg-accent disabled:opacity-60 transition-colors"
        >
          <Send className="h-4 w-4" />
          {submitting ? "Sending enquiry..." : "Submit Project Enquiry"}
        </button>

        <a
          href={buildWhatsAppUrl(primaryWhatsapp, waSummary)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-md border border-border-warm bg-paper px-5 py-3 text-sm font-medium text-ink hover:border-ink/40 transition-colors"
        >
          <MessageCircle className="h-4 w-4 text-success" />
          Chat on WhatsApp
        </a>
      </div>
    </form>
  );
}
