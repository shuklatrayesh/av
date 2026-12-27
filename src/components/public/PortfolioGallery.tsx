"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Play } from "lucide-react";
import {
  PortfolioMediaViewer,
  type PublicPortfolioItem,
} from "@/components/public/PortfolioMediaViewer";

export type { PublicPortfolioItem };

interface Props {
  items: PublicPortfolioItem[];
  initialTab?: "all" | "reels" | "photos";
  initialCategory?: string;
  initialItemId?: string;
  compact?: boolean;
}

const CUSTOMER_CATEGORIES = [
  { key: "All", label: "All" },
  { key: "business", label: "Business & Advertisements" },
  { key: "products", label: "Products" },
  { key: "reels", label: "Reels" },
  { key: "events", label: "Weddings & Events" },
  { key: "hospitality", label: "Food & Hospitality" },
] as const;

function matchesCustomerCategory(item: PublicPortfolioItem, catKey: string): boolean {
  if (catKey === "All") return true;
  const c = item.category.toLowerCase();
  if (catKey === "business") {
    return (
      c.includes("business") ||
      c.includes("advertisement") ||
      c.includes("editing") ||
      c.includes("commercial")
    );
  }
  if (catKey === "products") return c.includes("product");
  if (catKey === "reels") return c.includes("reel") || c.includes("cinematic");
  if (catKey === "events") return c.includes("wedding") || c.includes("event");
  if (catKey === "hospitality") {
    return (
      c.includes("food") ||
      c.includes("hospitality") ||
      c.includes("architecture") ||
      c.includes("restaurant")
    );
  }
  return true;
}

export function PortfolioGallery({
  items,
  initialTab = "all",
  initialCategory = "All",
  initialItemId,
  compact = false,
}: Props) {
  const searchParams = useSearchParams();

  const urlTab = !compact ? searchParams.get("tab") : null;
  const urlCat = !compact ? searchParams.get("cat") : null;
  const urlItem = !compact ? searchParams.get("item") : null;

  const [mediaTab, setMediaTab] = useState<"all" | "reels" | "photos">(
    urlTab === "reels" || urlTab === "photos" ? urlTab : initialTab
  );
  const [category, setCategory] = useState<string>(urlCat || initialCategory);
  const [activeId, setActiveId] = useState<string | null>(urlItem || initialItemId || null);

  useEffect(() => {
    if (compact) return;
    if (urlTab === "reels" || urlTab === "photos") setMediaTab(urlTab);
    if (urlCat) setCategory(urlCat);
    if (urlItem) setActiveId(urlItem);
  }, [compact, urlTab, urlCat, urlItem]);

  const categoryFiltered = useMemo(
    () => items.filter((item) => matchesCustomerCategory(item, category)),
    [items, category]
  );

  const videos = useMemo(
    () =>
      categoryFiltered.filter(
        (i) => i.mediaType === "video_vertical" || i.mediaType === "video_landscape"
      ),
    [categoryFiltered]
  );
  const verticalVideos = useMemo(
    () => videos.filter((v) => v.aspect === "9:16" || v.mediaType === "video_vertical"),
    [videos]
  );
  const landscapeVideos = useMemo(
    () => videos.filter((v) => v.aspect === "16:9" || v.mediaType === "video_landscape"),
    [videos]
  );
  const photos = useMemo(
    () =>
      categoryFiltered.filter((i) => i.mediaType === "photo" || i.mediaType === "gallery"),
    [categoryFiltered]
  );

  const navigationList = useMemo(() => {
    if (compact) return categoryFiltered.slice(0, 6);
    if (mediaTab === "reels") return videos;
    if (mediaTab === "photos") return photos;
    return [...videos, ...photos];
  }, [compact, mediaTab, categoryFiltered, videos, photos]);

  function renderVideoCard(item: PublicPortfolioItem, forceLandscape = false) {
    return (
      <div key={item.id} className="group flex flex-col">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setActiveId(item.id)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setActiveId(item.id);
            }
          }}
          className={`relative w-full overflow-hidden rounded-xl bg-ink-deep photo-frame card-lift cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            forceLandscape ? "aspect-[16/9]" : "aspect-[9/16]"
          }`}
        >
          <img
            src={item.coverImage}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-deep/65 via-transparent to-transparent" />
          <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-paper/92 text-ink shadow-md transition-transform duration-200 group-hover:scale-105">
              <Play className="h-5 w-5 fill-current ml-0.5" />
            </span>
          </span>
          <div className="absolute bottom-3 left-3 right-3 text-paper pointer-events-none">
            <p className="text-sm font-medium truncate">{item.title}</p>
            <p className="text-[11px] text-paper/80 truncate">{item.category}</p>
          </div>
        </div>
      </div>
    );
  }

  function renderPhotoCard(item: PublicPortfolioItem) {
    const isPortrait = item.aspect === "portrait";
    return (
      <div key={item.id} className="group break-inside-avoid mb-4 md:mb-5">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setActiveId(item.id)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setActiveId(item.id);
            }
          }}
          className={`relative w-full overflow-hidden rounded-xl bg-linen photo-frame card-lift cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            isPortrait ? "aspect-[3/4]" : "aspect-[3/2]"
          }`}
        >
          <img
            src={item.coverImage}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Navigation & Secondary Categories on /work */}
      {!compact && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/[0.08] pb-4">
            <div
              className="inline-flex items-center gap-1 rounded-xl bg-linen/80 p-1 border border-ink/[0.06]"
              role="tablist"
            >
              {[
                { k: "all", l: "All Work" },
                { k: "reels", l: `Reels & Films (${videos.length})` },
                { k: "photos", l: `Photography (${photos.length})` },
              ].map((t) => (
                <button
                  key={t.k}
                  type="button"
                  role="tab"
                  aria-selected={mediaTab === t.k}
                  onClick={() => setMediaTab(t.k as "all" | "reels" | "photos")}
                  className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 ${
                    mediaTab === t.k
                      ? "bg-surface text-ink shadow-[0_1px_2px_rgba(31,27,22,0.08)]"
                      : "text-graphite hover:text-ink"
                  }`}
                >
                  {t.l}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by type of project">
            {CUSTOMER_CATEGORIES.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setCategory(cat.key)}
                className={`px-3 py-1.5 rounded-lg text-xs transition-colors duration-150 border ${
                  category === cat.key
                    ? "bg-ink text-paper border-ink font-medium"
                    : "bg-surface text-graphite border-ink/[0.08] hover:border-ink/30 hover:text-ink"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Compact homepage curated grid */}
      {compact ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
          {navigationList.map((item) => {
            const isVideo = item.mediaType.startsWith("video");
            return (
              <div key={item.id} className="group flex flex-col">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveId(item.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActiveId(item.id);
                    }
                  }}
                  className="relative w-full aspect-[4/3] overflow-hidden rounded-xl bg-linen photo-frame card-lift cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <img
                    src={item.coverImage}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
                  {isVideo && (
                    <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-paper/92 text-ink shadow-md transition-transform duration-200 group-hover:scale-105">
                        <Play className="h-5 w-5 fill-current ml-0.5" />
                      </span>
                    </span>
                  )}
                  <div className="absolute bottom-3 left-3 right-3 text-paper pointer-events-none">
                    <p className="text-sm font-medium truncate">{item.title}</p>
                    <p className="text-[11px] text-paper/80 truncate">{item.category}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-12">
          {(mediaTab === "all" || mediaTab === "reels") && videos.length > 0 && (
            <section className="space-y-6">
              {mediaTab === "all" && (
                <div className="flex items-baseline justify-between border-b border-ink/[0.08] pb-2">
                  <h2 className="font-display text-2xl sm:text-3xl font-normal text-ink">
                    Reels &amp; Films
                  </h2>
                  <button
                    type="button"
                    onClick={() => setMediaTab("reels")}
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    View only videos
                  </button>
                </div>
              )}

              {landscapeVideos.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
                  {landscapeVideos.map((v) => renderVideoCard(v, true))}
                </div>
              )}

              {verticalVideos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
                  {verticalVideos.map((v) => renderVideoCard(v, false))}
                </div>
              )}
            </section>
          )}

          {(mediaTab === "all" || mediaTab === "photos") && photos.length > 0 && (
            <section className="space-y-6">
              {mediaTab === "all" && (
                <div className="flex items-baseline justify-between border-b border-ink/[0.08] pb-2">
                  <h2 className="font-display text-2xl sm:text-3xl font-normal text-ink">
                    Photography
                  </h2>
                  <button
                    type="button"
                    onClick={() => setMediaTab("photos")}
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    View only photography
                  </button>
                </div>
              )}
              <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 md:gap-5">
                {photos.map((p) => renderPhotoCard(p))}
              </div>
            </section>
          )}

          {videos.length === 0 && photos.length === 0 && (
            <div className="surface-card rounded-xl p-12 text-center">
              <p className="text-sm text-graphite">No projects found in this category yet.</p>
              <button
                type="button"
                onClick={() => {
                  setCategory("All");
                  setMediaTab("all");
                }}
                className="mt-3 text-xs font-medium text-accent hover:underline"
              >
                Show all work
              </button>
            </div>
          )}
        </div>
      )}

      <PortfolioMediaViewer
        items={items}
        navigationList={navigationList}
        activeId={activeId}
        onSelectId={setActiveId}
      />
    </div>
  );
}
