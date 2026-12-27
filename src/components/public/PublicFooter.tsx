import Link from "next/link";
import { Instagram, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/domain/calculations";
import type { TeamMember } from "@/lib/types";

interface FooterProps {
  site: {
    businessName: string;
    tagline: string;
    location: string;
    primaryPhone: string;
    primaryWhatsapp: string;
    secondaryPhone: string;
    email: string;
    instagramHandle: string;
    instagramUrl: string;
    logoUrl: string;
    team: TeamMember[];
  };
}

export function PublicFooter({ site }: FooterProps) {
  return (
    <footer className="border-t border-border-warm bg-surface pb-20 md:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1 space-y-3">
            <div className="flex items-center gap-3">
              <img
                src={site.logoUrl}
                alt={site.businessName}
                className="h-10 w-10 rounded object-contain bg-paper border border-border-warm p-0.5"
              />
              <div>
                <p className="font-display text-xl font-semibold text-ink">{site.businessName}</p>
                <p className="text-xs text-muted">{site.location}</p>
              </div>
            </div>
            <p className="text-sm text-graphite leading-relaxed">{site.tagline}.</p>
          </div>

          <div>
            <h3 className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-muted mb-3">
              Navigation
            </h3>
            <ul className="space-y-2 text-sm text-graphite">
              <li><Link href="/" className="hover:text-ink transition-colors">Home</Link></li>
              <li><Link href="/work" className="hover:text-ink transition-colors">Our Work</Link></li>
              <li><Link href="/services" className="hover:text-ink transition-colors">Services</Link></li>
              <li><Link href="/about" className="hover:text-ink transition-colors">About AV Films</Link></li>
              <li><Link href="/enquire" className="hover:text-ink transition-colors">Contact / Enquire</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-muted mb-3">
              Direct Contact
            </h3>
            <ul className="space-y-2.5 text-sm text-graphite">
              <li className="flex items-start gap-2">
                <Phone className="h-4 w-4 text-accent mt-0.5 shrink-0" />
                <div>
                  <a href={`tel:${site.primaryPhone.replace(/\s/g, "")}`} className="hover:text-ink block">
                    {site.primaryPhone}
                  </a>
                  <a href={`tel:${site.secondaryPhone.replace(/\s/g, "")}`} className="hover:text-ink block text-xs text-muted">
                    {site.secondaryPhone}
                  </a>
                </div>
              </li>
              <li className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-success shrink-0" />
                <a
                  href={buildWhatsAppUrl(site.primaryWhatsapp, "Hello AV Films, I saw your website and would like to enquire.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-ink"
                >
                  Chat on WhatsApp
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-accent shrink-0" />
                <a href={`mailto:${site.email}`} className="hover:text-ink break-all">
                  {site.email}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Instagram className="h-4 w-4 text-accent shrink-0" />
                <a href={site.instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
                  {site.instagramHandle}
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-muted mb-3">
              Location & Privacy
            </h3>
            <p className="flex items-start gap-2 text-sm text-graphite mb-3">
              <MapPin className="h-4 w-4 text-accent mt-0.5 shrink-0" />
              <span>{site.location}</span>
            </p>
            <p className="text-xs text-muted leading-relaxed">
              Enquiry details submitted on this website are used solely to respond to your project request and are never sold or shared with third parties.
            </p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border-warm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted">
          <p>© {new Date().getFullYear()} {site.businessName} · Pimpri, Pune, Maharashtra.</p>
          <div className="flex items-center gap-4">
            <Link href="/enquire" className="hover:text-ink">Privacy notice</Link>
            <Link href="/studio" className="hover:text-ink">Studio login</Link>
          </div>
        </div>
      </div>

      {/* Subtle sticky WhatsApp dock on mobile without covering key form/footer controls */}
      <div className="fixed bottom-4 right-4 z-30 md:hidden">
        <a
          href={buildWhatsAppUrl(site.primaryWhatsapp, "Hello AV Films, I'd like to discuss a project.")}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-ink text-paper shadow-lg border border-gold/40 hover:bg-accent transition-colors"
        >
          <MessageCircle className="h-5 w-5 text-[#66E099]" />
        </a>
      </div>
    </footer>
  );
}
