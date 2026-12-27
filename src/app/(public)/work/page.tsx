import Link from "next/link";
import { Suspense } from "react";
import { PortfolioGallery } from "@/components/public/PortfolioGallery";
import { Reveal } from "@/components/public/Reveal";
import { getPublicSitePayload } from "@/lib/server/db";

export default function WorkPage() {
  const { portfolio } = getPublicSitePayload();

  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-14 py-10 sm:py-16 lg:py-20 space-y-8">
      <Reveal>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-xl">
            <h1 className="font-display text-4xl sm:text-5xl font-medium text-ink">
              Explore Our Work
            </h1>
            <p className="text-sm sm:text-base text-graphite">
              Tap any video or photograph to view it in full detail and enquire about a similar shoot.
            </p>
          </div>
          <Link
            href="/enquire"
            className="inline-flex items-center justify-center rounded-[10px] bg-ink px-5 py-2.5 text-sm font-medium text-paper shadow-[0_3px_12px_rgba(31,27,22,0.16)] hover:bg-accent hover:shadow-[0_6px_18px_rgba(184,74,39,0.26)] transition-all shrink-0 self-start md:self-auto"
          >
            Book a Shoot
          </Link>
        </div>
      </Reveal>

      <Reveal delayMs={60}>
        <Suspense fallback={null}>
          <PortfolioGallery items={portfolio} />
        </Suspense>
      </Reveal>
    </div>
  );
}
