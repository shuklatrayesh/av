import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getPublicSitePayload } from "@/lib/server/db";

export const dynamic = "force-dynamic";

const GROUP_LABELS: Record<string, string> = {
  commercial: "Commercial & Business",
  production: "Video, Reels & Production",
  photography: "Photography & Product Visuals",
  events_weddings: "Weddings, Pre-Weddings & Events",
  social_media: "Social Media Content vs Ongoing Management",
  editing_design: "Editing, Post-Production & Creatives",
};

export default function ServicesPage() {
  const { services } = getPublicSitePayload();
  const groups = Object.keys(GROUP_LABELS);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16 space-y-14">
      <div className="max-w-2xl space-y-2.5">
        <p className="font-mono-tabular text-[11px] uppercase tracking-[0.15em] text-accent">
          Services
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-normal text-ink">
          Creative production tailored to your story & budget
        </h1>
        <p className="text-sm sm:text-base text-graphite leading-relaxed">
          From single product shoots and local shop promotions to monthly reels, weddings, and institutional editing — every project is scoped transparently before we roll.
        </p>
      </div>

      {groups.map((groupKey) => {
        const items = services.filter((s) => s.group === groupKey);
        if (items.length === 0) return null;
        return (
          <section key={groupKey} className="space-y-5">
            <h2 className="font-display text-2xl sm:text-3xl font-normal text-ink border-b border-border-warm pb-2">
              {GROUP_LABELS[groupKey]}
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((service) => (
                <article
                  key={service.id}
                  className={`rounded-lg border p-5 flex flex-col ${
                    service.isOngoingManagement
                      ? "border-gold/50 bg-linen/50"
                      : "border-border-warm bg-surface"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-display text-xl font-medium text-ink leading-snug">
                      {service.title}
                    </h3>
                    {service.isOngoingManagement && (
                      <span className="shrink-0 font-mono-tabular text-[10px] uppercase tracking-wider bg-accent/10 text-accent px-2 py-0.5 rounded">
                        Ongoing
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-graphite leading-relaxed flex-1">
                    {service.description}
                  </p>
                  {service.sampleDeliverables.length > 0 && (
                    <p className="mt-3 text-xs text-muted">
                      Typical deliverables: {service.sampleDeliverables.join(" · ")}
                    </p>
                  )}
                  <div className="mt-4 pt-3 border-t border-border-warm flex items-center justify-between text-xs">
                    <Link href="/work" className="text-graphite hover:text-ink font-medium">
                      View portfolio
                    </Link>
                    <Link
                      href={`/enquire?service=${encodeURIComponent(service.title)}`}
                      className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                    >
                      Enquire <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
