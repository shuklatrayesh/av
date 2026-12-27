"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Film, X } from "lucide-react";
import type { ServiceCategory } from "@/lib/types";

interface ReferenceOption {
  id: string;
  title: string;
  category: string;
  coverImage: string;
}

interface Props {
  services: ServiceCategory[];
  defaultService?: string;
  referenceId?: string;
  referenceTitle?: string;
  referenceImage?: string;
  portfolioOptions?: ReferenceOption[];
  bookedDates?: string[];
  showAvailability?: boolean;
}

const SHOOT_TYPES = [
  { id: "Photography", label: "Photography" },
  { id: "Videography", label: "Videography" },
  { id: "Both", label: "Both" },
] as const;

const QUICK_LOCATIONS = ["Pimpri / Pune", "Mumbai", "Outstation"];

export function EnquiryForm({
  services,
  defaultService = "",
  referenceId = "",
  referenceTitle = "",
  referenceImage = "",
  portfolioOptions = [],
  bookedDates = [],
  showAvailability = true,
}: Props) {
  const searchParams = useSearchParams();
  const paramService = searchParams.get("service") || defaultService || "";
  const paramRefId = searchParams.get("refId") || referenceId || "";
  const paramRef = searchParams.get("ref") || referenceTitle || "";
  const matchedOption = paramRefId
    ? portfolioOptions.find((p) => p.id === paramRefId)
    : paramRef
    ? portfolioOptions.find((p) => p.title.toLowerCase() === paramRef.toLowerCase())
    : undefined;

  const [shootType, setShootType] = useState<"Photography" | "Videography" | "Both">(
    paramService.toLowerCase().includes("photo")
      ? "Photography"
      : paramService.toLowerCase().includes("video") || paramService.toLowerCase().includes("reel")
      ? "Videography"
      : "Both"
  );
  const [serviceName, setServiceName] = useState(paramService);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [location, setLocation] = useState("Pimpri / Pune");
  const [requirements, setRequirements] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [approxBudget, setApproxBudget] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [dateUndecided, setDateUndecided] = useState(false);
  const [preferredContact, setPreferredContact] = useState<"phone" | "email">("phone");
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [showMore, setShowMore] = useState(false);

  const [refId, setRefId] = useState(matchedOption?.id || paramRefId);
  const [refSelected, setRefSelected] = useState(matchedOption?.title || paramRef);
  const [refImg, setRefImg] = useState(matchedOption?.coverImage || referenceImage);

  useEffect(() => {
    if (paramService) {
      setServiceName(paramService);
      setShootType(
        paramService.toLowerCase().includes("photo")
          ? "Photography"
          : paramService.toLowerCase().includes("video") || paramService.toLowerCase().includes("reel")
          ? "Videography"
          : "Both"
      );
    }
    if (matchedOption) {
      setRefId(matchedOption.id);
      setRefSelected(matchedOption.title);
      setRefImg(matchedOption.coverImage);
    } else if (paramRef) {
      setRefId(paramRefId);
      setRefSelected(paramRef);
    }
  }, [paramService, paramRefId, paramRef, matchedOption]);
  const [showReplaceRef, setShowReplaceRef] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  const effectiveService =
    serviceName ||
    (shootType === "Photography"
      ? "Product Photography"
      : shootType === "Videography"
      ? "Business Promotional Videos"
      : "Photography & Videography");

  const selectedDateBusy =
    showAvailability && !dateUndecided && preferredDate && bookedDates.includes(preferredDate);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const matched = services.find((s) => s.title === effectiveService);
      const res = await fetch("/api/public/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          businessName,
          phone,
          email,
          serviceId: matched?.id,
          serviceName: effectiveService,
          preferredDate: dateUndecided ? "" : preferredDate,
          preferredTime: dateUndecided ? "" : preferredTime,
          dateUndecided,
          location,
          approxBudget,
          requirements: requirements.trim(),
          referenceId: refId,
          referenceTitle: refSelected,
          preferredContact,
          privacyConsent,
          website_url: websiteUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Please check your details and try again.");
      } else {
        setSubmittedName(customerName.trim() || "there");
      }
    } catch {
      setError("Could not submit right now. Please try again or call +91 75172 18149.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedName) {
    return (
      <div className="mount-card rounded-2xl p-6 md:p-8 space-y-4 smooth-panel">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-success">
          <CheckCircle2 className="h-4 w-4" />
          <span>Shoot request received</span>
        </div>
        <h3 className="font-display text-3xl text-ink font-normal">Thank you, {submittedName}.</h3>
        <p className="text-sm text-graphite max-w-md leading-relaxed">
          We&apos;ve received your shoot request and saved it to our studio desk. Our team will reach out shortly from +91 75172 18149 to confirm dates and details.
        </p>
        <div className="pt-1">
          <button
            type="button"
            onClick={() => {
              setSubmittedName(null);
              setRequirements("");
              setPreferredDate("");
            }}
            className="min-h-[44px] px-5 rounded-[10px] bg-linen text-ink border border-ink/[0.08] text-xs md:text-sm font-medium hover:bg-linen/80 shadow-xs"
          >
            Send another request
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mount-card rounded-2xl p-5 md:p-8 space-y-5">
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

      {refSelected && (
        <div className="rounded-[10px] border border-accent/25 bg-accent/[0.06] px-3.5 py-3 space-y-2.5 smooth-panel shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {refImg ? (
                <img
                  src={refImg}
                  alt={refSelected}
                  className="h-11 w-11 rounded-md object-cover bg-linen shrink-0 shadow-xs"
                />
              ) : (
                <span className="h-10 w-10 rounded-md bg-accent/15 text-accent flex items-center justify-center shrink-0">
                  <Film className="h-4 w-4" />
                </span>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-accent">Your selected reference</p>
                <p className="text-xs sm:text-sm font-medium text-ink truncate">{refSelected}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {portfolioOptions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowReplaceRef((v) => !v)}
                  className="px-2.5 py-1 rounded-md border border-ink/[0.1] bg-surface text-[11px] font-medium text-ink hover:border-accent"
                >
                  Replace
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setRefId("");
                  setRefSelected("");
                  setRefImg("");
                  setShowReplaceRef(false);
                }}
                aria-label="Remove reference"
                className="p-1.5 text-muted hover:text-ink rounded-md"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {showReplaceRef && portfolioOptions.length > 0 && (
            <select
              aria-label="Choose a different reference project"
              value={refId}
              onChange={(e) => {
                const chosen = portfolioOptions.find((p) => p.id === e.target.value);
                if (chosen) {
                  setRefId(chosen.id);
                  setRefSelected(chosen.title);
                  setRefImg(chosen.coverImage);
                  setShowReplaceRef(false);
                }
              }}
              className="w-full rounded-lg border border-ink/[0.1] bg-surface px-3 py-2 text-xs text-ink smooth-panel"
            >
              <option value="">Choose another project reference...</option>
              {portfolioOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.title} ({opt.category})
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* Clean 3-pill Service Type */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium text-ink">Service type</span>
        <div role="group" aria-label="Service type" className="grid grid-cols-3 gap-2">
          {SHOOT_TYPES.map((item) => {
            const active = shootType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setShootType(item.id)}
                className={`min-h-[44px] px-3 rounded-[10px] text-xs md:text-sm font-medium border cursor-pointer ${
                  active
                    ? "bg-ink text-surface border-ink shadow-[0_3px_10px_rgba(31,27,22,0.16)]"
                    : "bg-linen/80 text-graphite border-ink/[0.08] hover:text-ink hover:bg-linen"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Name + Phone */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-ink">Name *</span>
          <input
            type="text"
            required
            autoComplete="name"
            placeholder="Your name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="w-full min-h-[44px] rounded-[10px] bg-linen/70 border border-ink/[0.08] px-3.5 py-2.5 text-base md:text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-ink/40 focus:bg-surface"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-ink">Phone number *</span>
          <input
            type="tel"
            required
            autoComplete="tel"
            placeholder="+91 98000 00000"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full min-h-[44px] rounded-[10px] bg-linen/70 border border-ink/[0.08] px-3.5 py-2.5 text-base md:text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-ink/40 focus:bg-surface"
          />
        </label>
      </div>

      {/* Email + Preferred date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-ink">Email (optional)</span>
          <input
            type="email"
            autoComplete="email"
            placeholder="you@brand.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full min-h-[44px] rounded-[10px] bg-linen/70 border border-ink/[0.08] px-3.5 py-2.5 text-base md:text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-ink/40 focus:bg-surface"
          />
        </label>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="booking-date" className="text-xs font-medium text-ink">
              Preferred date (optional)
            </label>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-graphite cursor-pointer">
              <input
                type="checkbox"
                checked={dateUndecided}
                onChange={(e) => setDateUndecided(e.target.checked)}
                className="accent-accent"
              />
              Not decided
            </label>
          </div>
          {!dateUndecided && (
            <input
              id="booking-date"
              type="date"
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              className="w-full min-h-[44px] rounded-[10px] bg-linen/70 border border-ink/[0.08] px-3.5 py-2.5 text-base md:text-sm text-ink focus:outline-none focus:border-ink/40 focus:bg-surface"
            />
          )}
          {selectedDateBusy && (
            <span className="text-[11px] text-warn">
              This date already has a shoot slot — we&apos;ll confirm alternate times with you.
            </span>
          )}
        </div>
      </div>

      {/* Shoot city or venue */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="booking-location" className="text-xs font-medium text-ink">
            Shoot city or venue
          </label>
          <div className="flex items-center gap-1.5">
            {QUICK_LOCATIONS.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => setLocation(city)}
                className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-medium border cursor-pointer ${
                  location === city
                    ? "bg-ink text-surface border-ink shadow-xs"
                    : "bg-paper text-graphite border-ink/[0.08] hover:text-ink"
                }`}
              >
                {city}
              </button>
            ))}
          </div>
        </div>
        <input
          id="booking-location"
          type="text"
          placeholder="City or venue"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          className="w-full min-h-[44px] rounded-[10px] bg-linen/70 border border-ink/[0.08] px-3.5 py-2.5 text-base md:text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-ink/40 focus:bg-surface"
        />
      </div>

      {/* Project details */}
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-ink">Project details (optional)</span>
        <textarea
          rows={3}
          placeholder="Product count, reel deliverables, or reference link"
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
          className="w-full rounded-[10px] bg-linen/70 border border-ink/[0.08] px-3.5 py-2.5 text-base md:text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-ink/40 focus:bg-surface resize-none"
        />
      </label>

      {/* Expandable optional details */}
      <div>
        <button
          type="button"
          onClick={() => setShowMore((v) => !v)}
          className="text-xs font-medium text-accent hover:underline"
        >
          {showMore ? "Hide extra options" : "+ Add specific service, business name or budget"}
        </button>
      </div>

      {showMore && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-ink/[0.08] smooth-panel">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink">Specific service (optional)</span>
            <select
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              className="w-full min-h-[42px] rounded-[10px] bg-linen/70 border border-ink/[0.08] px-3 py-2 text-sm text-ink"
            >
              <option value="">Select Your Service</option>
              {services.map((s) => (
                <option key={s.id} value={s.title}>
                  {s.title}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink">Business / Brand name</span>
            <input
              type="text"
              placeholder="Shop or brand name"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full min-h-[42px] rounded-[10px] bg-linen/70 border border-ink/[0.08] px-3 py-2 text-sm text-ink"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink">Preferred time</span>
            <input
              type="text"
              placeholder="Morning / Evening"
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              className="w-full min-h-[42px] rounded-[10px] bg-linen/70 border border-ink/[0.08] px-3 py-2 text-sm text-ink"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-ink">Approximate budget</span>
            <input
              type="text"
              placeholder="Open to discussion"
              value={approxBudget}
              onChange={(e) => setApproxBudget(e.target.value)}
              className="w-full min-h-[42px] rounded-[10px] bg-linen/70 border border-ink/[0.08] px-3 py-2 text-sm text-ink"
            />
          </label>
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-xs font-medium text-ink">Preferred contact</span>
            <select
              value={preferredContact}
              onChange={(e) => setPreferredContact(e.target.value as "phone" | "email")}
              className="w-full min-h-[42px] rounded-[10px] bg-linen/70 border border-ink/[0.08] px-3 py-2 text-sm text-ink"
            >
              <option value="phone">Phone call</option>
              <option value="email">Email</option>
            </select>
          </label>
        </div>
      )}

      <label className="flex items-start gap-2.5 text-xs text-graphite cursor-pointer">
        <input
          type="checkbox"
          required
          checked={privacyConsent}
          onChange={(e) => setPrivacyConsent(e.target.checked)}
          className="mt-0.5 accent-accent"
        />
        <span>I agree that AV Films may contact me regarding this shoot booking request.</span>
      </label>

      {error && (
        <p className="rounded-[10px] bg-danger/10 border border-danger/20 px-3.5 py-2.5 text-xs text-danger smooth-panel">
          {error}
        </p>
      )}

      <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-xs text-muted">Direct response from +91 75172 18149</span>
        <button
          type="submit"
          disabled={submitting}
          className="min-h-[46px] px-6 rounded-[10px] bg-ink text-surface text-xs md:text-sm font-medium inline-flex items-center justify-center gap-2 shadow-[0_4px_14px_rgba(31,27,22,0.18)] hover:bg-accent hover:shadow-[0_8px_22px_rgba(184,74,39,0.28)] disabled:opacity-60 cursor-pointer"
        >
          <span>{submitting ? "Sending..." : "Book a Shoot"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
