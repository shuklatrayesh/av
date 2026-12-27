import { Instagram, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { EnquiryForm } from "@/components/public/EnquiryForm";
import { buildWhatsAppUrl } from "@/lib/domain/calculations";
import { getPublicSitePayload } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export default async function EnquirePage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string }>;
}) {
  const { service } = await searchParams;
  const { site, services } = getPublicSitePayload();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="grid gap-10 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2">
            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.15em] text-accent">
              Contact / Enquire
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-normal text-ink leading-tight">
              Let&apos;s plan your shoot
            </h1>
            <p className="text-sm sm:text-base text-graphite leading-relaxed">
              No account, login, or upfront online payment required. Share a short enquiry here or message us directly on WhatsApp to discuss scope, dates, and pricing.
            </p>
          </div>

          <div className="surface-card rounded-lg p-6 space-y-4">
            <h2 className="font-display text-xl font-medium text-ink">Direct Desk</h2>
            <a
              href={buildWhatsAppUrl(
                site.primaryWhatsapp,
                "Hello AV Films, I'd like to discuss a photography/video project."
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-ink px-4 py-3 text-sm font-medium text-paper hover:bg-accent transition-colors"
            >
              <MessageCircle className="h-4 w-4 text-[#66E099]" />
              Chat Directly on WhatsApp
            </a>
            <div className="space-y-2.5 text-sm text-graphite pt-2 border-t border-border-warm">
              <p className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-accent" />
                <span>{site.primaryPhone} (Vedant) · {site.secondaryPhone} (Ankush)</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-accent" />
                <a href={`mailto:${site.email}`} className="hover:text-ink break-all">{site.email}</a>
              </p>
              <p className="flex items-center gap-2">
                <Instagram className="h-4 w-4 text-accent" />
                <a href={site.instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
                  {site.instagramHandle}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-accent" />
                <span>{site.location}</span>
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-border-warm bg-linen/50 p-4 text-xs text-graphite space-y-1.5">
            <p className="font-medium text-ink">Simple & flexible booking</p>
            <p>• You can pay via UPI, QR code, bank transfer, or cash once terms are agreed.</p>
            <p>• Not sure about your exact date or budget yet? That&apos;s completely fine — just tell us what you&apos;re planning.</p>
            <p>• Submitting this form sends an enquiry only; bookings are confirmed after discussion.</p>
          </div>
        </div>

        <div className="lg:col-span-7">
          <EnquiryForm
            services={services}
            primaryWhatsapp={site.primaryWhatsapp}
            defaultService={service}
            bookedDates={site.bookedDates}
            showAvailability={site.showAvailabilityPublicly}
          />
        </div>
      </div>
    </div>
  );
}
