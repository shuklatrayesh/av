import { Suspense } from "react";
import { Instagram, Mail, MapPin, Phone } from "lucide-react";
import { EnquiryForm } from "@/components/public/EnquiryForm";
import { Reveal } from "@/components/public/Reveal";
import { getPublicSitePayload } from "@/lib/server/db";

export default function EnquirePage() {
  const { site, services, portfolio } = getPublicSitePayload();

  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-14 py-10 sm:py-16 lg:py-20">
      <div className="grid gap-10 lg:grid-cols-12 items-start">
        <Reveal className="lg:col-span-5 space-y-6">
          <div className="space-y-2">
            <h1 className="font-display text-4xl sm:text-5xl font-medium text-ink leading-tight">
              Book a Shoot
            </h1>
            <p className="text-sm sm:text-base text-graphite leading-relaxed">
              No account, login, or upfront payment required. Share your shoot brief here and our team will call or email back to confirm dates and pricing.
            </p>
          </div>

          <div className="surface-card rounded-xl p-6 space-y-4">
            <h2 className="font-display text-xl font-medium text-ink">Direct Studio Desk</h2>
            <div className="space-y-3 text-sm text-graphite pt-1 border-t border-border-warm">
              <p className="flex items-center gap-2.5 pt-2">
                <Phone className="h-4 w-4 text-accent shrink-0" />
                <span>
                  <a href={`tel:${site.primaryPhone.replace(/\s/g, "")}`} className="hover:text-ink font-medium">
                    {site.primaryPhone}
                  </a>{" "}
                  (Vedant) ·{" "}
                  <a href={`tel:${site.secondaryPhone.replace(/\s/g, "")}`} className="hover:text-ink font-medium">
                    {site.secondaryPhone}
                  </a>{" "}
                  (Ankush)
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-accent shrink-0" />
                <a href={`mailto:${site.email}`} className="hover:text-ink break-all">
                  {site.email}
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <Instagram className="h-4 w-4 text-accent shrink-0" />
                <a href={site.instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
                  {site.instagramHandle}
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-accent shrink-0" />
                <span>{site.location}</span>
              </p>
            </div>
          </div>

          <div className="surface-card rounded-xl p-5 text-xs text-graphite space-y-1.5">
            <p className="font-medium text-ink">Simple &amp; flexible booking</p>
            <p>• Pay via UPI, QR code, bank transfer, or cash once scope is agreed.</p>
            <p>• Date or budget still undecided? Just share your idea and we&apos;ll help plan it.</p>
            <p>• Submitting sends a booking request; dates are confirmed after a quick discussion.</p>
          </div>
        </Reveal>

        <Reveal delayMs={60} className="lg:col-span-7">
          <Suspense fallback={<div className="mount-card rounded-2xl p-8 text-sm text-muted">Loading enquiry form...</div>}>
            <EnquiryForm
              services={services}
              portfolioOptions={portfolio.map((p) => ({
                id: p.id,
                title: p.title,
                category: p.category,
                coverImage: p.coverImage,
                mediaType: p.mediaType,
              }))}
              bookedDates={site.bookedDates}
              showAvailability={site.showAvailabilityPublicly}
            />
          </Suspense>
        </Reveal>
      </div>
    </div>
  );
}
