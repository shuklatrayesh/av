import { PortfolioGallery } from "@/components/public/PortfolioGallery";
import { getPublicSitePayload } from "@/lib/server/db";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default function WorkPage() {
  const { portfolio, counts } = getPublicSitePayload();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="font-mono-tabular text-[11px] uppercase tracking-[0.15em] text-accent">
            Our Work
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-normal text-ink">
            Films, reels & photography archive
          </h1>
          <p className="text-sm sm:text-base text-graphite">
            Showing {counts.totalPublished} published works ({counts.reelsCount} reels & films, {counts.stillsCount} still photographs). Tap any frame or reel to inspect in full detail.
          </p>
        </div>
        <Link
          href="/enquire"
          className="inline-flex items-center justify-center rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-paper hover:bg-accent transition-colors shrink-0"
        >
          Discuss a Similar Shoot
        </Link>
      </div>

      <PortfolioGallery items={portfolio} />
    </div>
  );
}
