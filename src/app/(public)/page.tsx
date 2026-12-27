import Link from "next/link";
import { ArrowRight, MessageCircle, Play } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/domain/calculations";
import { getPublicSitePayload } from "@/lib/server/db";
import { PortfolioGallery } from "@/components/public/PortfolioGallery";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const { site, counts, portfolio, services, clientSpotlights, testimonials } =
    getPublicSitePayload();

  const featuredWork = portfolio.filter((p) => p.featured);
  const heroPortrait = "/gallery/frame-13.webp";
  const heroLandscape = site.heroPosterImage || "/gallery/frame-4.webp";
  const heroDetail = "/gallery/frame-22.webp";

  const creationServices = services.filter((s) => !s.isOngoingManagement).slice(0, 6);
  const managementService = services.find((s) => s.isOngoingManagement);

  return (
    <div>
      {/* 5.1 Hero section */}
      <section className="relative border-b border-border-warm bg-paper overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              "radial-gradient(circle at 82% 24%, rgba(184, 74, 39, 0.11) 0%, transparent 50%)",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-6 animate-fade-up">
              <p className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-accent">
                Photography · Filmmaking · Creative Production · {site.location}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-normal leading-[1.08] tracking-[-0.02em] text-ink text-balance">
                {site.heroHeadline}
              </h1>
              <p className="text-base sm:text-lg text-graphite max-w-xl leading-relaxed">
                {site.heroSubheadline}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/work"
                  className="inline-flex items-center gap-2 rounded-md bg-ink px-5 py-3 text-sm font-medium text-paper hover:bg-accent transition-colors"
                >
                  View Our Work
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/enquire"
                  className="inline-flex items-center gap-2 rounded-md border border-ink/25 bg-surface px-5 py-3 text-sm font-medium text-ink hover:border-ink transition-colors"
                >
                  Start a Project
                </Link>
              </div>
              <p className="font-mono-tabular text-[11px] text-muted pt-1">
                {counts.stillsCount} published stills · {counts.reelsCount} reels & films · Direct WhatsApp response
              </p>
            </div>

            {/* Real AV Films frames composition / optional showreel */}
            <div className="lg:col-span-6">
              {site.heroShowreelUrl ? (
                <div className="overflow-hidden rounded-lg photo-frame bg-ink-deep aspect-video relative">
                  <video
                    src={site.heroShowreelUrl}
                    poster={heroLandscape}
                    muted
                    autoPlay
                    loop
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-12 gap-3 items-start">
                  <div className="col-span-5">
                    <div className="aspect-[3/4] overflow-hidden rounded-md bg-linen photo-frame">
                      <img
                        src={heroPortrait}
                        alt="AV Films vertical product photography frame"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between font-mono-tabular text-[10px] text-muted px-0.5">
                      <span>Frame 13</span>
                      <span>Portrait</span>
                    </div>
                  </div>
                  <div className="col-span-7 space-y-3">
                    <div>
                      <div className="aspect-[16/10] overflow-hidden rounded-md bg-linen photo-frame">
                        <img
                          src={heroLandscape}
                          alt="AV Films ceramic lighting studio frame"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between font-mono-tabular text-[10px] text-muted px-0.5">
                        <span>Frame 04</span>
                        <span>Studio light</span>
                      </div>
                    </div>
                    <div className="relative aspect-[16/9] overflow-hidden rounded-md bg-linen photo-frame">
                      <img
                        src={heroDetail}
                        alt="AV Films object photography showcase"
                        className="h-full w-full object-cover"
                      />
                      <Link
                        href="/work"
                        className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded bg-ink/88 px-3 py-1.5 font-mono-tabular text-[11px] text-paper hover:bg-accent transition-colors"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        Browse {counts.totalPublished} works
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 5.2 Selected Work */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="space-y-1.5">
            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.15em] text-accent">
              Selected Work
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-normal text-ink">
              Real frames & commercial reels
            </h2>
          </div>
          <Link
            href="/work"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-accent transition-colors"
          >
            View full portfolio ({counts.totalPublished})
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <PortfolioGallery items={featuredWork.length >= 3 ? featuredWork : portfolio.slice(0, 9)} compact />
      </section>

      {/* 5.3 Services */}
      <section className="border-y border-border-warm bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-1.5 max-w-2xl">
              <p className="font-mono-tabular text-[11px] uppercase tracking-[0.15em] text-accent">
                Services
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-normal text-ink">
                Practical creative production for every project size
              </h2>
              <p className="text-sm text-graphite">
                Whether you are a local shop, restaurant, family celebrating a wedding, or an established brand, we scope clearly so you pay for what you actually need.
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-accent shrink-0"
            >
              See all {services.length} services
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {creationServices.map((service) => (
              <div key={service.id} className="rounded-lg border border-border-warm bg-paper overflow-hidden flex flex-col">
                <div className="aspect-[16/9] bg-linen overflow-hidden">
                  <img
                    src={service.coverImage || "/gallery/frame-4.webp"}
                    alt={service.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-display text-2xl font-medium text-ink leading-snug">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm text-graphite flex-1 leading-relaxed">
                    {service.summary}
                  </p>
                  <div className="mt-4 pt-3 border-t border-border-warm flex items-center justify-between text-xs">
                    <Link href="/work" className="text-graphite hover:text-ink font-medium">
                      See related work
                    </Link>
                    <Link
                      href={`/enquire?service=${encodeURIComponent(service.title)}`}
                      className="text-accent font-medium hover:underline inline-flex items-center gap-1"
                    >
                      Enquire <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Clear distinction: Ongoing Social Media Management vs one-time content creation */}
          {managementService && (
            <div className="mt-8 rounded-lg border border-gold/40 bg-linen/60 p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-2xl">
                <span className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-accent">
                  Ongoing Monthly Retainer · Separate from One-Time Shoots
                </span>
                <h3 className="font-display text-2xl font-medium text-ink">
                  {managementService.title}
                </h3>
                <p className="text-sm text-graphite leading-relaxed">
                  {managementService.description}
                </p>
              </div>
              <Link
                href={`/enquire?service=${encodeURIComponent(managementService.title)}`}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-paper hover:bg-accent transition-colors shrink-0"
              >
                Discuss Monthly Plan
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 5.4 Selected Clients & Projects (rendered ONLY once verified & permissioned!) */}
      {clientSpotlights.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="space-y-1.5 mb-8">
            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.15em] text-accent">
              Selected Clients & Projects
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-normal text-ink">
              Verified collaborations
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {clientSpotlights.map((c) => (
              <div key={c.id} className="surface-card rounded-lg p-6 space-y-2">
                {c.logoUrl && (
                  <img src={c.logoUrl} alt={c.name} className="h-10 object-contain mb-3" />
                )}
                <h3 className="font-display text-2xl font-medium text-ink">{c.name}</h3>
                <p className="text-sm text-graphite">{c.projectTitle}</p>
                <p className="font-mono-tabular text-[11px] text-muted pt-1">
                  Contribution: {c.contribution}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5.5 Behind the Scenes */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="space-y-1.5 mb-8 max-w-2xl">
          <p className="font-mono-tabular text-[11px] uppercase tracking-[0.15em] text-accent">
            Behind the Scenes
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-normal text-ink">
            Real setups, intentional lighting, honest craft
          </h2>
          <p className="text-sm text-graphite">
            A glimpse into how frames are composed, lit, and refined at AV Films in Pimpri, Pune.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          {site.btsItems.map((b) => (
            <figure key={b.id} className="space-y-2.5">
              <div className="aspect-[4/3] overflow-hidden rounded-md bg-linen photo-frame">
                <img
                  src={b.image}
                  alt={b.title}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="space-y-0.5">
                <p className="font-mono-tabular text-[10px] uppercase tracking-wider text-accent">
                  {b.tag}
                </p>
                <p className="text-sm font-medium text-ink">{b.title}</p>
                <p className="text-xs text-graphite">{b.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* 5.6 Testimonials (hidden until genuine verified reviews exist!) */}
      {testimonials.length > 0 && (
        <section className="border-t border-border-warm bg-surface">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="space-y-1.5 mb-8">
              <p className="font-mono-tabular text-[11px] uppercase tracking-[0.15em] text-accent">
                Client Reviews
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-normal text-ink">
                Words from people we&apos;ve worked with
              </h2>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {testimonials.map((t) => (
                <blockquote key={t.id} className="rounded-lg border border-border-warm bg-paper p-6 flex flex-col justify-between gap-4">
                  <p className="text-sm text-ink leading-relaxed">&ldquo;{t.review}&rdquo;</p>
                  <footer className="flex items-center gap-3">
                    {t.photoUrl && (
                      <img src={t.photoUrl} alt={t.customerName} className="h-9 w-9 rounded-full object-cover" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-ink">{t.customerName}</p>
                      <p className="text-xs text-muted">
                        {[t.businessName, t.projectType].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5.7 About AV Films */}
      <section className="border-t border-border-warm bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <p className="font-mono-tabular text-[11px] uppercase tracking-[0.15em] text-accent">
                About AV Films
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-normal text-ink">
                Small hands-on unit. Clear communication. Real results.
              </h2>
              <p className="text-sm text-graphite leading-relaxed">{site.aboutStory}</p>
              <Link
                href="/about"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline pt-1"
              >
                Meet the team & our process
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="lg:col-span-7 grid gap-4 sm:grid-cols-2">
              {site.team.map((member) => (
                <div key={member.id} className="rounded-lg border border-border-warm bg-paper p-6 space-y-3">
                  <p className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
                    {member.unitLabel}
                  </p>
                  <div>
                    <h3 className="font-display text-2xl font-medium text-ink">{member.name}</h3>
                    <p className="text-xs text-accent font-medium">{member.role}</p>
                  </div>
                  <p className="text-sm italic text-graphite">&ldquo;{member.quote}&rdquo;</p>
                  <div className="pt-2 border-t border-border-warm flex flex-wrap gap-3 text-xs">
                    <a href={`tel:${member.phone.replace(/\s/g, "")}`} className="text-graphite hover:text-ink">
                      {member.phone}
                    </a>
                    <a
                      href={buildWhatsAppUrl(member.whatsapp, `Hello ${member.name}, I found AV Films online.`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-success font-medium hover:underline"
                    >
                      WhatsApp
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5.8 Final CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="rounded-xl bg-ink text-paper px-6 py-12 sm:px-12 sm:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-3 max-w-2xl">
            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.15em] text-[#D8A36A]">
              Pimpri, Pune · Available for Pune, Mumbai & Outstation
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-normal leading-tight">
              Have a shoot or campaign in mind? Let&apos;s talk it through.
            </h2>
            <p className="text-sm sm:text-base text-paper/75">
              No account or upfront online payment needed. Share a quick brief or message us directly on WhatsApp.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Link
              href="/enquire"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-paper px-6 py-3 text-sm font-medium text-ink hover:bg-accent hover:text-paper transition-colors"
            >
              Submit an Enquiry
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={buildWhatsAppUrl(site.primaryWhatsapp, "Hello AV Films, I'd like to discuss a project.")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-md border border-paper/25 px-6 py-3 text-sm font-medium text-paper hover:bg-paper/10 transition-colors"
            >
              <MessageCircle className="h-4 w-4 text-[#66E099]" />
              Chat on WhatsApp
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
