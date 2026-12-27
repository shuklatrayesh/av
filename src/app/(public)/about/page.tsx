import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/domain/calculations";
import { getPublicSitePayload } from "@/lib/server/db";

export const dynamic = "force-dynamic";

export default function AboutPage() {
  const { site } = getPublicSitePayload();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16 space-y-16">
      <div className="grid gap-10 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-5">
          <p className="font-mono-tabular text-[11px] uppercase tracking-[0.15em] text-accent">
            About AV Films
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-normal text-ink leading-tight">
            Crafted with real light, clear process, and care for every frame.
          </h1>
          <p className="text-base text-graphite leading-relaxed">{site.aboutStory}</p>
          <p className="text-base text-graphite leading-relaxed">{site.aboutApproach}</p>
          <p className="inline-flex items-center gap-2 text-sm text-ink font-medium pt-2">
            <MapPin className="h-4 w-4 text-accent" />
            {site.location} ({site.coordinates})
          </p>
        </div>
        <div className="lg:col-span-5">
          <div className="aspect-[4/3] overflow-hidden rounded-lg bg-linen photo-frame">
            <img
              src="/gallery/frame-4.webp"
              alt="AV Films Pimpri studio lighting setup"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Team */}
      <section className="space-y-6">
        <h2 className="font-display text-3xl font-normal text-ink border-b border-border-warm pb-2">
          The people behind the lens
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          {site.team.map((member) => (
            <div key={member.id} className="surface-card rounded-lg p-7 space-y-4">
              <div>
                <p className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-muted">
                  {member.unitLabel}
                </p>
                <h3 className="font-display text-3xl font-medium text-ink mt-1">
                  {member.name}
                </h3>
                <p className="text-sm text-accent font-medium">{member.role}</p>
              </div>
              <p className="text-sm italic text-graphite">&ldquo;{member.quote}&rdquo;</p>
              <div className="pt-3 border-t border-border-warm space-y-2 text-sm text-graphite">
                <a href={`tel:${member.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 hover:text-ink">
                  <Phone className="h-4 w-4 text-accent" /> {member.phone}
                </a>
                <a href={`mailto:${member.email}`} className="flex items-center gap-2 hover:text-ink break-all">
                  <Mail className="h-4 w-4 text-accent" /> {member.email}
                </a>
                <a
                  href={buildWhatsAppUrl(member.whatsapp, `Hello ${member.name}, I'd like to discuss a shoot with AV Films.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-success font-medium hover:underline pt-1"
                >
                  <MessageCircle className="h-4 w-4" /> Message on WhatsApp
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Process */}
      <section className="space-y-6">
        <h2 className="font-display text-3xl font-normal text-ink border-b border-border-warm pb-2">
          How we work
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {site.processSteps.map((step) => (
            <div key={step.title} className="rounded-lg border border-border-warm bg-surface p-5 space-y-2">
              <h3 className="font-display text-xl font-medium text-ink">{step.title}</h3>
              <p className="text-sm text-graphite leading-relaxed">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="text-center pt-4">
        <Link
          href="/enquire"
          className="inline-flex items-center rounded-md bg-ink px-6 py-3 text-sm font-medium text-paper hover:bg-accent transition-colors"
        >
          Start a Project / Enquire
        </Link>
      </div>
    </div>
  );
}
