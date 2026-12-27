import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Play } from "lucide-react";
import { getPublicSitePayload } from "@/lib/server/db";
import { PortfolioGallery } from "@/components/public/PortfolioGallery";
import { EnquiryForm } from "@/components/public/EnquiryForm";
import { Reveal } from "@/components/public/Reveal";

export default function HomePage() {
  const { site, counts, portfolio, services, clientSpotlights, testimonials } =
    getPublicSitePayload();

  const featuredWork = portfolio.filter((p) => p.featured);
  const heroLandscape = site.heroPosterImage || "https://lh3.googleusercontent.com/d/1FDxLkPQQYTe39ZOxs0CRSlIQz5hvfJVc=w800";
  const heroReel = "https://lh3.googleusercontent.com/d/16534JXEgQ2q1R98rPEnxF4M2YlBJAoko=w800";
  const heroCommercial = "/gallery/frame-4.webp";

  const PARENT_SERVICES = [
    {
      title: "Commercial & Business Films",
      description: "Shop promotions, brand advertisements, hospitality walkthroughs, and promotional videos.",
      cover: "https://lh3.googleusercontent.com/d/1FDxLkPQQYTe39ZOxs0CRSlIQz5hvfJVc=w800",
      query: "Commercial Advertisements",
    },
    {
      title: "Product Photography & Videos",
      description: "Clean product stills, unboxing clips, food visuals, and e-commerce catalogue shoots.",
      cover: "/gallery/frame-4.webp",
      query: "Product Photography",
    },
    {
      title: "Reels & Social Media Content",
      description: "Vertical 9:16 Instagram Reels, YouTube Shorts, cinematic reels, and platform-ready edits.",
      cover: "https://lh3.googleusercontent.com/d/12YD-HqotPmT_Eb4EtbuYobfrsivPVxJt=w800",
      query: "Instagram Reels",
    },
    {
      title: "Weddings & Events",
      description: "Wedding photography, highlight films, pre-wedding shoots, and shop inauguration coverage.",
      cover: "https://lh3.googleusercontent.com/d/1rtf0KbZZz4WSAEvabY9M8Y99HVExN21Y=w800",
      query: "Wedding Photography",
    },
    {
      title: "Editing & Post-Production",
      description: "Video editing, colour grading, sound design, and digital creatives for existing footage.",
      cover: "/gallery/frame-32.webp",
      query: "Video Editing & Post-Production",
    },
    {
      title: "Social Media Management",
      description: "Ongoing monthly planning, captions, scheduling, and consistent account handling.",
      cover: "https://lh3.googleusercontent.com/d/16534JXEgQ2q1R98rPEnxF4M2YlBJAoko=w800",
      query: "Social Media Management",
    },
  ];

  return (
    <div>
      {/* 5.1 Hero section */}
      <section className="relative border-b border-border-warm bg-paper">
        <div className="mx-auto max-w-[1320px] px-4 py-12 sm:px-8 sm:py-16 lg:px-14 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-5 animate-fade-up">
              <p className="text-xs font-medium text-accent">
                {site.businessName} · {site.location}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-medium leading-[1.08] tracking-[-0.02em] text-ink text-balance">
                Creative visuals. Real stories. Lasting impressions.
              </h1>
              <p className="text-base sm:text-lg text-graphite max-w-xl leading-relaxed">
                From business advertisements and product shoots to social media content, weddings and events, we create professional visuals tailored to your story.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/enquire"
                  className="inline-flex items-center gap-2 rounded-[10px] bg-ink px-5 py-3 text-sm font-medium text-paper shadow-[0_4px_14px_rgba(31,27,22,0.18)] hover:bg-accent hover:shadow-[0_8px_22px_rgba(184,74,39,0.28)] transition-all"
                >
                  Book a Shoot
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/work"
                  className="inline-flex items-center gap-2 rounded-[10px] border border-border-warm bg-surface px-5 py-3 text-sm font-medium text-ink shadow-[0_2px_8px_rgba(31,27,22,0.05)] hover:border-ink/40 hover:shadow-[0_6px_16px_rgba(31,27,22,0.08)] transition-all"
                >
                  View Our Work
                </Link>
              </div>
            </div>

            {/* Diverse visual showcase across film, reels, and commercial */}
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
                <div className="grid grid-cols-12 gap-3 items-stretch">
                  <div className="col-span-5 aspect-[3/4] overflow-hidden rounded-lg bg-linen photo-frame">
                    <img
                      src={heroReel}
                      alt="AV Films hospitality and culinary reel"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="col-span-7 flex flex-col gap-3">
                    <div className="aspect-[16/10] overflow-hidden rounded-lg bg-linen photo-frame">
                      <img
                        src={heroLandscape}
                        alt="AV Films hospitality and architectural film"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="relative flex-1 min-h-[120px] overflow-hidden rounded-lg bg-linen photo-frame">
                      <img
                        src={heroCommercial}
                        alt="AV Films commercial studio production"
                        className="h-full w-full object-cover"
                      />
                      <Link
                        href="/work"
                        className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-md bg-ink/88 px-3 py-1.5 text-xs font-medium text-paper hover:bg-accent transition-colors"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        Watch reels & work
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Marquee services strip copied from live AV Films showcase */}
      <div aria-label="Services overview" className="w-full overflow-hidden border-b border-ink/[0.08] bg-linen/55 py-3 select-none">
        <div className="flex w-max marquee-track">
          {[0, 1].map((dup) => (
            <div key={dup} aria-hidden={dup === 1} className="flex shrink-0 items-center gap-6 pr-6">
              {[
                "Commercial advertisements",
                "Product photography & videos",
                "Instagram Reels & Shorts",
                "Hospitality & hotel tours",
                "Weddings & events",
                "Social media management",
                "Pimpri · Pune",
              ].map((label) => (
                <span key={`${dup}-${label}`} className="inline-flex items-center gap-6">
                  <span className="text-xs md:text-sm text-graphite whitespace-nowrap">{label}</span>
                  <span aria-hidden="true" className="w-1 h-1 rounded-full bg-accent shrink-0" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* 5.2 Selected Work */}
      <Reveal>
        <section className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-14 py-12 sm:py-16 lg:py-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="space-y-1.5">
              <p className="font-mono-tabular text-[11px] uppercase tracking-[0.15em] text-accent">
                Selected Work
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-normal text-ink">
                Real frames &amp; commercial reels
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
          <Suspense fallback={null}>
            <PortfolioGallery items={featuredWork.length >= 3 ? featuredWork : portfolio.slice(0, 9)} compact />
          </Suspense>
        </section>
      </Reveal>

      {/* 5.3 Services */}
      <Reveal>
        <section className="border-y border-border-warm bg-surface">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-14 py-12 sm:py-16 lg:py-24">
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
              {PARENT_SERVICES.map((service, idx) => (
                <Reveal key={service.title} delayMs={idx * 60}>
                  <div className="surface-card card-lift rounded-xl overflow-hidden flex flex-col h-full">
                    <div className="aspect-[16/9] bg-linen overflow-hidden">
                      <img
                        src={service.cover}
                        alt={service.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <h3 className="font-display text-2xl font-medium text-ink leading-snug">
                        {service.title}
                      </h3>
                      <p className="mt-2 text-sm text-graphite flex-1 leading-relaxed">
                        {service.description}
                      </p>
                      <div className="mt-4 pt-3 border-t border-border-warm flex items-center justify-between text-xs">
                        <Link href="/services" className="text-graphite hover:text-ink font-medium">
                          Explore details
                        </Link>
                        <Link
                          href={`/enquire?service=${encodeURIComponent(service.query)}`}
                          className="text-accent font-medium hover:underline inline-flex items-center gap-1"
                        >
                          Enquire <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </Reveal>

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

      {/* 5.5 Behind the Frames */}
      <section className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-14 py-12 sm:py-16 lg:py-24">
        <div className="space-y-1.5 mb-8 max-w-2xl">
          <p className="text-xs text-accent font-medium">Behind the Frames</p>
          <h2 className="font-display text-3xl sm:text-4xl font-normal text-ink">
            Real setups, natural lighting, honest craft
          </h2>
          <p className="text-sm text-graphite">
            How we prepare, light, film, and edit projects at AV Films in Pimpri, Pune.
          </p>
        </div>
        <div className="grid gap-5 md:grid-cols-12 items-start">
          {site.btsItems.map((b, idx) => (
            <figure
              key={b.id}
              className={`space-y-2.5 animate-fade-up ${
                idx === 0 ? "md:col-span-6" : "md:col-span-3"
              }`}
              style={{ animationDelay: `${idx * 90}ms` }}
            >
              <div
                className={`overflow-hidden rounded-lg bg-linen photo-frame ${
                  idx === 0 ? "aspect-[16/10]" : "aspect-[4/5]"
                }`}
              >
                <img
                  src={b.image}
                  alt={b.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                />
              </div>
              <figcaption className="space-y-0.5">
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
        <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-14 py-12 sm:py-16 lg:py-24">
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
            <div className="lg:col-span-7 grid gap-5 sm:grid-cols-2">
              {site.team.map((member) => (
                <div key={member.id} className="surface-card card-lift rounded-xl p-6 space-y-3">
                  <p className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
                    {member.unitLabel}
                  </p>
                  <div>
                    <h3 className="font-display text-2xl font-medium text-ink">{member.name}</h3>
                    <p className="text-xs text-accent font-medium">{member.role}</p>
                  </div>
                  <p className="text-sm italic text-graphite">&ldquo;{member.quote}&rdquo;</p>
                  <div className="pt-2 border-t border-border-warm flex flex-wrap gap-3 text-xs">
                    <a href={`tel:${member.phone.replace(/\s/g, "")}`} className="text-graphite hover:text-ink font-medium">
                      {member.phone}
                    </a>
                    <a href={`mailto:${member.email}`} className="text-muted hover:text-ink truncate">
                      {member.email}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5.8 Direct booking right on homepage */}
      <Reveal>
        <section id="book" className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="space-y-2 mb-8">
            <p className="text-xs text-accent font-medium">Direct booking</p>
            <h2 className="font-display text-3xl sm:text-5xl font-normal text-ink">
              Book a shoot in under a minute
            </h2>
            <p className="text-sm text-graphite max-w-xl">
              Choose your shoot type and share a short brief — our team will call or email back to confirm your dates.
            </p>
          </div>
          <Suspense fallback={null}>
            <EnquiryForm
              services={services}
              bookedDates={site.bookedDates}
              showAvailability={site.showAvailabilityPublicly}
            />
          </Suspense>
        </section>
      </Reveal>
    </div>
  );
}
