"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Film, Image as ImageIcon, Play, X } from "lucide-react";

export interface PublicPortfolioItem {
  id: string;
  title: string;
  slug: string;
  clientName?: string;
  category: string;
  serviceId?: string;
  mediaType: "photo" | "video_vertical" | "video_landscape" | "gallery";
  description: string;
  contribution: string;
  coverImage: string;
  mediaUrl?: string;
  embedUrl?: string;
  externalUrl?: string;
  aspect: "portrait" | "landscape" | "9:16" | "16:9";
  year: string;
  featured: boolean;
  tags: string[];
}

interface Props {
  items: PublicPortfolioItem[];
  initialCategory?: string;
  compact?: boolean;
}

export function PortfolioGallery({ items, initialCategory = "All", compact = false }: Props) {
  const [category, setCategory] = useState(initialCategory);
  const [mediaFilter, setMediaFilter] = useState<"all" | "video" | "photo">("all");
  const [activeId, setActiveId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(items.map((i) => i.category));
    return ["All", ...Array.from(set)];
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (mediaFilter === "video") {
        return item.mediaType === "video_vertical" || item.mediaType === "video_landscape";
      }
      if (mediaFilter === "photo") {
        return item.mediaType === "photo" || item.mediaType === "gallery";
      }
      return true;
    });
  }, [items, category, mediaFilter]);

  const displayItems = compact ? filtered.slice(0, 12) : filtered;
  const activeIndex = activeId ? filtered.findIndex((x) => x.id === activeId) : -1;
  const activeItem = activeIndex >= 0 ? filtered[activeIndex] : null;

  useEffect(() => {
    if (!activeItem) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveId(null);
      if (e.key === "ArrowRight" && activeIndex < filtered.length - 1) {
        setActiveId(filtered[activeIndex + 1].id);
      }
      if (e.key === "ArrowLeft" && activeIndex > 0) {
        setActiveId(filtered[activeIndex - 1].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeItem, activeIndex, filtered]);

  const videoCount = items.filter((i) => i.mediaType.startsWith("video")).length;
  const photoCount = items.filter((i) => i.mediaType === "photo" || i.mediaType === "gallery").length;

  return (
    <div className="space-y-6">
      {/* Filter bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border-warm pb-4">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by category">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs rounded-md transition-colors border ${
                category === cat
                  ? "bg-ink text-paper border-ink font-medium"
                  : "bg-surface text-graphite border-border-warm hover:border-ink/40 hover:text-ink"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1 self-start rounded-md border border-border-warm bg-surface p-1 text-xs">
          <button
            type="button"
            onClick={() => setMediaFilter("all")}
            className={`px-2.5 py-1 rounded ${mediaFilter === "all" ? "bg-linen text-ink font-medium" : "text-muted hover:text-ink"}`}
          >
            All ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setMediaFilter("video")}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded ${mediaFilter === "video" ? "bg-linen text-ink font-medium" : "text-muted hover:text-ink"}`}
          >
            <Film className="h-3 w-3" /> Reels & Films ({videoCount})
          </button>
          <button
            type="button"
            onClick={() => setMediaFilter("photo")}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded ${mediaFilter === "photo" ? "bg-linen text-ink font-medium" : "text-muted hover:text-ink"}`}
          >
            <ImageIcon className="h-3 w-3" /> Stills ({photoCount})
          </button>
        </div>
      </div>

      {displayItems.length === 0 ? (
        <div className="surface-card rounded-lg p-12 text-center">
          <p className="text-sm text-graphite">No published work matches this filter yet.</p>
          <button
            type="button"
            onClick={() => { setCategory("All"); setMediaFilter("all"); }}
            className="mt-3 text-xs font-medium text-accent hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayItems.map((item) => {
            const isVideo = item.mediaType.startsWith("video");
            const isVertical = item.aspect === "9:16" || item.aspect === "portrait";
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className="group text-left flex flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-md"
              >
                <div
                  className={`relative w-full overflow-hidden rounded-md bg-linen photo-frame ${
                    isVertical ? "aspect-[4/5]" : "aspect-[16/10]"
                  }`}
                >
                  <img
                    src={item.coverImage}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />

                  {isVideo && (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded bg-ink/85 px-2 py-1 text-[10px] font-mono-tabular uppercase tracking-wider text-paper">
                      <Play className="h-2.5 w-2.5 fill-current" />
                      {item.aspect === "16:9" ? "Film · 16:9" : "Reel · 9:16"}
                    </span>
                  )}

                  {isVideo && (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-paper/90 text-ink shadow-md transition-transform duration-300 group-hover:scale-105">
                        <Play className="h-5 w-5 fill-current ml-0.5" />
                      </span>
                    </span>
                  )}

                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-paper">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{item.title}</p>
                      <p className="text-[11px] text-paper/80 truncate">{item.category}</p>
                    </div>
                    <span className="font-mono-tabular text-[10px] text-paper/75 shrink-0">{item.year}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Lightbox / Video Modal (only loads ONE video iframe on demand!) */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-deep/92 p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={() => setActiveId(null)}
        >
          <div
            className="relative w-full max-w-4xl rounded-lg bg-surface border border-border-warm overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-border-warm px-4 py-3 bg-paper">
              <div className="min-w-0">
                <h3 className="font-display text-xl font-medium text-ink truncate">{activeItem.title}</h3>
                <p className="text-xs text-muted truncate">
                  {activeItem.category} · {activeItem.contribution}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveId(null)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border-warm bg-surface text-ink hover:bg-linen"
                aria-label="Close preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative bg-ink-deep flex items-center justify-center overflow-hidden min-h-[300px] sm:min-h-[420px]">
              {activeItem.embedUrl ? (
                <iframe
                  key={activeItem.id}
                  src={activeItem.embedUrl}
                  title={activeItem.title}
                  allow="autoplay; fullscreen"
                  className={`w-full border-0 ${
                    activeItem.aspect === "16:9" ? "aspect-video max-h-[65vh]" : "h-[60vh] max-w-[400px]"
                  }`}
                />
              ) : (
                <img
                  src={activeItem.coverImage}
                  alt={activeItem.title}
                  className="max-h-[68vh] w-auto object-contain"
                />
              )}

              {activeIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveId(filtered[activeIndex - 1].id)}
                  aria-label="Previous item"
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-paper/90 text-ink flex items-center justify-center hover:bg-paper"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}
              {activeIndex < filtered.length - 1 && (
                <button
                  type="button"
                  onClick={() => setActiveId(filtered[activeIndex + 1].id)}
                  aria-label="Next item"
                  className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-paper/90 text-ink flex items-center justify-center hover:bg-paper"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            <div className="px-4 py-3 sm:px-5 bg-surface border-t border-border-warm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 text-sm">
                <p className="text-graphite">{activeItem.description}</p>
                {activeItem.clientName && (
                  <p className="text-xs text-muted">Client: {activeItem.clientName}</p>
                )}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {activeItem.mediaUrl && (
                  <a
                    href={activeItem.mediaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
                  >
                    Open full video <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                <span className="font-mono-tabular text-[11px] text-muted">
                  {activeIndex + 1} / {filtered.length}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
