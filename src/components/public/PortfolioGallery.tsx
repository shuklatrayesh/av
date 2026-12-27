"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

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
  likesCount?: number;
  tags: string[];
}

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
    return c.includes("business") || c.includes("advertisement") || c.includes("editing") || c.includes("commercial");
  }
  if (catKey === "products") return c.includes("product");
  if (catKey === "reels") return c.includes("reel") || c.includes("cinematic");
  if (catKey === "events") return c.includes("wedding") || c.includes("event");
  if (catKey === "hospitality") {
    return c.includes("food") || c.includes("hospitality") || c.includes("architecture") || c.includes("restaurant");
  }
  return true;
}

const CATEGORY_TO_SERVICE: Record<string, string> = {
  "Cinematic Reels": "Cinematic Reels",
  "Hospitality & Architecture": "Hospitality & Hotel Walkthroughs",
  "Food & Restaurant": "Food Photography & Videography",
  Product: "Product Photography",
  "Weddings & Events": "Wedding Photography",
  "Editing & Post-Production": "Video Editing & Post-Production",
  Advertisements: "Commercial Advertisements",
  "Business Promotions": "Business Promotional Videos",
};

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function PortfolioGallery({
  items,
  initialTab = "all",
  initialCategory = "All",
  initialItemId,
  compact = false,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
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

  // Video viewer state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const viewerScrollRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [loadTimedOut, setLoadTimedOut] = useState(false);
  const [retrySeed, setRetrySeed] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [videoEnded, setVideoEnded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [streamFallback, setStreamFallback] = useState(false);

  // Mobile swipe support for prev/next
  const touchStartX = useRef<number | null>(null);
  const pushedHistoryRef = useRef(false);

  // Customer likes on gallery cards (persisted in DB + localStorage)
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const it of items) map[it.id] = it.likesCount ?? 0;
    return map;
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem("avf_customer_likes");
      if (saved) setLikedIds(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  const categoryFiltered = useMemo(
    () => items.filter((item) => matchesCustomerCategory(item, category)),
    [items, category]
  );

  const videos = useMemo(
    () => categoryFiltered.filter((i) => i.mediaType === "video_vertical" || i.mediaType === "video_landscape"),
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
    () => categoryFiltered.filter((i) => i.mediaType === "photo" || i.mediaType === "gallery"),
    [categoryFiltered]
  );

  const navigationList = useMemo(() => {
    if (compact) return categoryFiltered.slice(0, 6);
    if (mediaTab === "reels") return videos;
    if (mediaTab === "photos") return photos;
    return [...videos, ...photos];
  }, [compact, mediaTab, categoryFiltered, videos, photos]);

  const activeIndex = activeId ? navigationList.findIndex((x) => x.id === activeId) : -1;
  const activeItem = activeIndex >= 0 ? navigationList[activeIndex] : items.find((x) => x.id === activeId) || null;

  const relatedVideos = useMemo(() => {
    if (!activeItem || !activeItem.mediaType.startsWith("video")) return [];
    return items
      .filter((i) => i.id !== activeItem.id && i.mediaType.startsWith("video"))
      .sort((a, b) => (a.category === activeItem.category ? -1 : b.category === activeItem.category ? 1 : 0))
      .slice(0, 3);
  }, [activeItem, items]);

  const closeViewer = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    document.body.style.overflow = "";
    setActiveId(null);
    if (pushedHistoryRef.current) {
      pushedHistoryRef.current = false;
      window.history.back();
    }
  }, []);

  const navigateToEnquire = useCallback(
    (item: PublicPortfolioItem) => {
      if (videoRef.current) {
        videoRef.current.pause();
      }
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      document.body.style.overflow = "";
      pushedHistoryRef.current = false;
      setActiveId(null);
      router.push(buildEnquireHref(item));
    },
    [router]
  );

  // Body scroll lock + browser back button support while fullscreen viewer is open
  useEffect(() => {
    if (!activeItem) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    if (!pushedHistoryRef.current) {
      window.history.pushState({ avfViewer: true }, "");
      pushedHistoryRef.current = true;
    }

    const onPopState = () => {
      pushedHistoryRef.current = false;
      if (videoRef.current) videoRef.current.pause();
      setActiveId(null);
    };
    window.addEventListener("popstate", onPopState);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("popstate", onPopState);
    };
  }, [Boolean(activeItem)]);

  // Reset player state cleanly whenever active item changes or closes
  useEffect(() => {
    setVideoEnded(false);
    setProgress(0);
    setDuration(0);
    setIsPlaying(false);
    setLoadTimedOut(false);
    setIsBuffering(Boolean(activeItem?.mediaType.startsWith("video")));
    setStreamFallback(false);
    if (viewerScrollRef.current) {
      viewerScrollRef.current.scrollTop = 0;
    }
    return () => {
      if (videoRef.current) {
        videoRef.current.pause();
      }
    };
  }, [activeId, activeItem?.mediaType]);

  // Buffering timeout safeguard (12s) so users never face an infinite spinner
  useEffect(() => {
    if (!isBuffering || !activeItem?.mediaType.startsWith("video") || streamFallback) return;
    const timer = setTimeout(() => {
      setLoadTimedOut(true);
      setIsBuffering(false);
    }, 12000);
    return () => clearTimeout(timer);
  }, [isBuffering, activeItem?.mediaType, streamFallback, retrySeed]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const togglePlayPause = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setVideoEnded(false);
    } else {
      v.pause();
    }
  }, []);

  useEffect(() => {
    if (!activeItem) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isRangeInput = target?.tagName === "INPUT";
      if (e.key === "Escape") closeViewer();
      if (e.key === " " && activeItem.mediaType.startsWith("video") && !streamFallback && !isRangeInput) {
        e.preventDefault();
        togglePlayPause();
      }
      if (!isRangeInput && e.key === "ArrowRight" && activeIndex >= 0 && activeIndex < navigationList.length - 1) {
        setActiveId(navigationList[activeIndex + 1].id);
      }
      if (!isRangeInput && e.key === "ArrowLeft" && activeIndex > 0) {
        setActiveId(navigationList[activeIndex - 1].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeItem, activeIndex, navigationList, streamFallback, closeViewer, togglePlayPause]);

  async function toggleLike(itemId: string, e?: React.MouseEvent) {
    e?.stopPropagation();
    const nextLiked = !likedIds[itemId];
    const nextMap = { ...likedIds, [itemId]: nextLiked };
    setLikedIds(nextMap);
    setLikeCounts((prev) => ({
      ...prev,
      [itemId]: Math.max(0, (prev[itemId] ?? 0) + (nextLiked ? 1 : -1)),
    }));
    try {
      localStorage.setItem("avf_customer_likes", JSON.stringify(nextMap));
      const res = await fetch("/api/public/like", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: itemId, liked: nextLiked }),
      });
      if (res.ok) {
        const json = await res.json();
        setLikeCounts((prev) => ({ ...prev, [itemId]: json.likesCount }));
      }
    } catch {
      // keep optimistic UI
    }
  }

  function buildEnquireHref(item: PublicPortfolioItem) {
    const matchedService = CATEGORY_TO_SERVICE[item.category] || "";
    const params = new URLSearchParams();
    if (matchedService) params.set("service", matchedService);
    params.set("ref", item.title);
    params.set("refId", item.id);
    return `/enquire?${params.toString()}`;
  }

  function replayVideo() {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.play().catch(() => {});
    setVideoEnded(false);
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      return;
    }
    const el = playerContainerRef.current || videoRef.current;
    if (el && el.requestFullscreen) {
      el.requestFullscreen().catch(() => {
        const v = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
        v?.webkitEnterFullscreen?.();
      });
    }
  }

  const isActiveVideo = Boolean(activeItem?.mediaType.startsWith("video"));
  const isDirectMp4 = Boolean(
    activeItem?.mediaUrl && /\.(mp4|webm|mov)(\?|$)/i.test(activeItem.mediaUrl)
  );
  const isDriveVideo = Boolean(
    activeItem &&
      isActiveVideo &&
      !isDirectMp4 &&
      ((activeItem.mediaUrl && activeItem.mediaUrl.includes("drive.google.com")) ||
        (activeItem.embedUrl && activeItem.embedUrl.includes("drive.google.com")))
  );
  const streamSrc = isDirectMp4
    ? activeItem?.mediaUrl
    : isDriveVideo && activeItem
    ? `/api/public/video/${activeItem.id}${retrySeed > 0 ? `?r=${retrySeed}` : ""}`
    : undefined;

  function renderVideoCard(item: PublicPortfolioItem, forceLandscape = false) {
    const liked = Boolean(likedIds[item.id]);
    const likes = likeCounts[item.id] ?? 0;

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
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-deep/65 via-transparent to-transparent" />

          <button
            type="button"
            onClick={(e) => toggleLike(item.id, e)}
            aria-label={liked ? `Unlike ${item.title}` : `Like ${item.title}`}
            className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium backdrop-blur-sm transition-all duration-150 active:scale-95 ${
              liked ? "bg-accent text-white" : "bg-paper/90 text-ink hover:bg-paper"
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} />
            {likes > 0 && <span>{likes}</span>}
          </button>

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
    const liked = Boolean(likedIds[item.id]);
    const likes = likeCounts[item.id] ?? 0;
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
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          />
          <button
            type="button"
            onClick={(e) => toggleLike(item.id, e)}
            aria-label={liked ? `Unlike ${item.title}` : `Like ${item.title}`}
            className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium backdrop-blur-sm transition-all duration-150 active:scale-95 ${
              liked ? "bg-accent text-white" : "bg-paper/85 text-ink opacity-90 sm:opacity-0 sm:group-hover:opacity-100"
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} />
            {likes > 0 && <span>{likes}</span>}
          </button>
        </div>
      </div>
    );
  }

  const hasValidDuration = Number.isFinite(duration) && duration > 0;
  const progressPct = hasValidDuration ? Math.min(100, (progress / duration) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* Navigation & Secondary Categories on /work */}
      {!compact && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/[0.08] pb-4">
            <div className="inline-flex items-center gap-1 rounded-xl bg-linen/80 p-1 border border-ink/[0.06]" role="tablist">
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
            const liked = Boolean(likedIds[item.id]);
            const likes = likeCounts[item.id] ?? 0;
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
                    className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
                  <button
                    type="button"
                    onClick={(e) => toggleLike(item.id, e)}
                    aria-label={liked ? `Unlike ${item.title}` : `Like ${item.title}`}
                    className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium backdrop-blur-sm transition-all duration-150 active:scale-95 ${
                      liked ? "bg-accent text-white" : "bg-paper/90 text-ink hover:bg-paper"
                    }`}
                  >
                    <Heart className={`h-3.5 w-3.5 ${liked ? "fill-current" : ""}`} />
                    {likes > 0 && <span>{likes}</span>}
                  </button>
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

      {/* Edge-to-Edge Cinematic Fullscreen Viewer (#0D0D0D) mounted directly on document.body via Portal */}
      {mounted &&
        activeItem &&
        createPortal(
          <div
            ref={viewerScrollRef}
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.title}
            className="viewer-enter fixed inset-0 z-[100] w-screen h-[100dvh] overflow-y-auto overflow-x-hidden bg-[#0D0D0D] text-[#F5F5F5]"
          >
          {/* Minimal Compact Dark Header (subtle during active playback) */}
          <header
            className={`sticky top-0 z-30 flex items-center justify-between gap-3 px-3 sm:px-6 h-14 bg-[#0D0D0D]/88 backdrop-blur-md border-b border-white/[0.07] transition-opacity duration-200 ${
              isPlaying && isActiveVideo ? "opacity-75 hover:opacity-100" : "opacity-100"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={closeViewer}
                aria-label="Back to gallery"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#F5F5F5] bg-[#1A1A1A] hover:bg-white/15 border border-white/10 shrink-0"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Back</span>
              </button>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-medium text-[#F5F5F5] truncate">
                  {activeItem.title}
                </h3>
                <p className="text-[11px] text-[#A3A3A3] truncate">{activeItem.category}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {activeIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveId(navigationList[activeIndex - 1].id)}
                  aria-label="Previous"
                  className="h-9 w-9 rounded-lg bg-[#1A1A1A] hover:bg-white/15 border border-white/10 inline-flex items-center justify-center text-[#F5F5F5]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}
              {activeIndex >= 0 && activeIndex < navigationList.length - 1 && (
                <button
                  type="button"
                  onClick={() => setActiveId(navigationList[activeIndex + 1].id)}
                  aria-label="Next"
                  className="h-9 w-9 rounded-lg bg-[#1A1A1A] hover:bg-white/15 border border-white/10 inline-flex items-center justify-center text-[#F5F5F5]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={closeViewer}
                aria-label="Close"
                className="h-9 w-9 rounded-lg bg-[#1A1A1A] hover:bg-white/15 border border-white/10 inline-flex items-center justify-center text-[#F5F5F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Primary Full-Viewport Stage */}
          <div
            ref={playerContainerRef}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
              if (delta > 65 && activeIndex > 0) setActiveId(navigationList[activeIndex - 1].id);
              if (delta < -65 && activeIndex >= 0 && activeIndex < navigationList.length - 1) {
                setActiveId(navigationList[activeIndex + 1].id);
              }
              touchStartX.current = null;
            }}
            className="min-h-[calc(100dvh-56px)] flex flex-col items-center justify-center px-2 sm:px-6 py-3 sm:py-5"
          >
            {isActiveVideo && streamSrc && !streamFallback ? (
              <div className="w-full max-w-5xl flex flex-col items-center gap-3">
                {/* Aspect-preserved Stage */}
                <div
                  className={`relative w-full overflow-hidden rounded-lg bg-black flex items-center justify-center ${
                    isFullscreen
                      ? "h-[calc(100vh-84px)]"
                      : activeItem.aspect === "16:9"
                      ? "aspect-video max-h-[calc(100dvh-165px)]"
                      : "max-w-[400px] aspect-[9/16] max-h-[calc(100dvh-165px)]"
                  }`}
                >
                  <video
                    ref={videoRef}
                    key={`${activeItem.id}-${retrySeed}`}
                    src={streamSrc}
                    poster={activeItem.coverImage}
                    autoPlay
                    playsInline
                    preload="metadata"
                    muted={isMuted}
                    onLoadStart={() => {
                      setIsBuffering(true);
                      setLoadTimedOut(false);
                    }}
                    onCanPlay={() => setIsBuffering(false)}
                    onWaiting={() => setIsBuffering(true)}
                    onPlaying={() => {
                      setIsBuffering(false);
                      setLoadTimedOut(false);
                      setIsPlaying(true);
                      setVideoEnded(false);
                    }}
                    onPause={() => setIsPlaying(false)}
                    onLoadedMetadata={(e) => {
                      const d = e.currentTarget.duration;
                      if (Number.isFinite(d) && d > 0) setDuration(d);
                    }}
                    onTimeUpdate={(e) => {
                      const v = e.currentTarget;
                      if (Number.isFinite(v.duration) && v.duration > 0) setDuration(v.duration);
                      setProgress(v.currentTime || 0);
                    }}
                    onEnded={() => {
                      setIsPlaying(false);
                      setVideoEnded(true);
                    }}
                    onError={() => {
                      setIsBuffering(false);
                      setStreamFallback(true);
                    }}
                    onClick={togglePlayPause}
                    className="h-full w-full object-contain cursor-pointer"
                  />

                  {/* Unobtrusive Buffering State (poster stays visible underneath) */}
                  {isBuffering && !videoEnded && !loadTimedOut && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30">
                      <span className="inline-flex items-center gap-2 rounded-full bg-[#1A1A1A]/90 border border-white/10 px-3.5 py-1.5 text-xs text-[#F5F5F5]">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Loading video...
                      </span>
                    </div>
                  )}

                  {/* Timeout Fallback */}
                  {loadTimedOut && !isPlaying && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-5 text-center space-y-3">
                      <p className="text-sm text-[#F5F5F5]">Taking longer than usual to load.</p>
                      <div className="flex flex-wrap justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setLoadTimedOut(false);
                            setRetrySeed((s) => s + 1);
                          }}
                          className="rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white"
                        >
                          Retry
                        </button>
                        {activeItem.mediaUrl && (
                          <a
                            href={activeItem.mediaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1A1A] border border-white/15 px-4 py-2 text-xs font-medium text-[#F5F5F5]"
                          >
                            Open Original Video <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Tap-to-play center icon when paused */}
                  {!isPlaying && !isBuffering && !videoEnded && !loadTimedOut && (
                    <button
                      type="button"
                      onClick={togglePlayPause}
                      aria-label="Play video"
                      className="absolute inset-0 flex items-center justify-center bg-black/20"
                    >
                      <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#F5F5F5] text-[#0D0D0D] shadow-xl transition-transform hover:scale-105">
                        <Play className="h-6 w-6 fill-current ml-0.5" />
                      </span>
                    </button>
                  )}

                  {/* Clean End-of-Video State */}
                  {videoEnded && (
                    <div className="animate-backdrop absolute inset-0 bg-[#0D0D0D]/88 flex flex-col items-center justify-center p-5 text-center space-y-4">
                      <p className="font-display text-2xl sm:text-3xl font-normal text-[#F5F5F5]">
                        Want a Video Like This?
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => navigateToEnquire(activeItem)}
                          className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-accent-hover transition-colors"
                        >
                          Enquire About This Video
                          <ArrowRight className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={replayVideo}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A1A1A] border border-white/15 px-4 py-2.5 text-xs font-medium text-[#F5F5F5] hover:bg-white/15"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Replay
                        </button>
                        <button
                          type="button"
                          onClick={closeViewer}
                          className="rounded-lg border border-white/15 px-4 py-2.5 text-xs text-[#A3A3A3] hover:text-[#F5F5F5]"
                        >
                          Continue Exploring
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Minimal Discreet Playback Control Bar (never clipped, outside video frame) */}
                <div
                  className={`viewer-controls w-full max-w-2xl rounded-xl bg-[#1A1A1A] border border-white/[0.08] px-3 sm:px-4 py-2 flex items-center gap-2.5 sm:gap-3 select-none ${
                    isPlaying ? "opacity-80 hover:opacity-100" : "opacity-100"
                  }`}
                >
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    aria-label={isPlaying ? "Pause" : "Play"}
                    className="h-8 w-8 rounded-lg hover:bg-white/10 inline-flex items-center justify-center text-[#F5F5F5] shrink-0"
                  >
                    {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                  </button>

                  {hasValidDuration && (
                    <span className="font-mono-tabular text-[11px] text-[#A3A3A3] shrink-0">
                      {formatSeconds(progress)}
                    </span>
                  )}

                  <div className="relative flex-1 flex items-center h-6">
                    <div className="w-full h-1 rounded-full bg-white/20 overflow-hidden">
                      <div
                        className="h-full bg-accent transition-[width] duration-75"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    <input
                      type="range"
                      aria-label="Seek video"
                      min={0}
                      max={hasValidDuration ? duration : 1}
                      step={0.1}
                      disabled={!hasValidDuration}
                      value={hasValidDuration ? progress : 0}
                      onChange={(e) => {
                        const t = Number(e.target.value);
                        setProgress(t);
                        if (videoRef.current) videoRef.current.currentTime = t;
                      }}
                      className="absolute inset-0 w-full opacity-0 cursor-pointer disabled:cursor-default"
                    />
                  </div>

                  {hasValidDuration && (
                    <span className="font-mono-tabular text-[11px] text-[#A3A3A3] shrink-0">
                      {formatSeconds(duration)}
                    </span>
                  )}

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !isMuted;
                        setIsMuted(next);
                        if (videoRef.current) videoRef.current.muted = next;
                      }}
                      aria-label={isMuted ? "Unmute" : "Mute"}
                      className="h-8 w-8 rounded-lg hover:bg-white/10 inline-flex items-center justify-center text-[#F5F5F5]"
                    >
                      {isMuted || volume === 0 ? (
                        <VolumeX className="h-4 w-4 text-[#A3A3A3]" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                    <input
                      type="range"
                      aria-label="Volume"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setVolume(val);
                        setIsMuted(val === 0);
                        if (videoRef.current) {
                          videoRef.current.volume = val;
                          videoRef.current.muted = val === 0;
                        }
                      }}
                      className="hidden sm:block w-14 accent-accent cursor-pointer h-1"
                    />
                    <button
                      type="button"
                      onClick={replayVideo}
                      aria-label="Replay"
                      className="h-8 w-8 rounded-lg hover:bg-white/10 inline-flex items-center justify-center text-[#F5F5F5]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                      className="h-8 w-8 rounded-lg hover:bg-white/10 inline-flex items-center justify-center text-[#F5F5F5]"
                    >
                      {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>
            ) : activeItem.embedUrl ? (
              /* Fallback to provider-native Drive iframe (never displays a second fake control bar) */
              <div className="w-full max-w-5xl flex flex-col items-center gap-3">
                <iframe
                  key={activeItem.id}
                  src={activeItem.embedUrl}
                  title={activeItem.title}
                  allow="autoplay; fullscreen"
                  className={`w-full rounded-lg border border-white/10 bg-black ${
                    activeItem.aspect === "16:9"
                      ? "aspect-video max-h-[calc(100dvh-140px)]"
                      : "max-w-[400px] aspect-[9/16] max-h-[calc(100dvh-140px)]"
                  }`}
                />
              </div>
            ) : (
              /* Fullscreen Photo Stage */
              <div className="w-full max-w-5xl flex items-center justify-center">
                <img
                  src={activeItem.coverImage}
                  alt={activeItem.title}
                  className="max-h-[calc(100dvh-120px)] w-auto rounded-lg object-contain select-none"
                />
              </div>
            )}
          </div>

          {/* Scrollable Details, Primary Enquiry CTA & Related Work Below Player */}
          <div className="mx-auto max-w-4xl px-4 sm:px-8 py-8 pb-14 border-t border-white/[0.08] space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                {activeItem.description && (
                  <p className="text-sm text-[#A3A3A3] leading-relaxed">{activeItem.description}</p>
                )}
                {activeItem.mediaUrl && (
                  <a
                    href={activeItem.mediaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-[#A3A3A3] hover:text-[#F5F5F5]"
                  >
                    Open Original Video <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={() => navigateToEnquire(activeItem)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-5 py-3 text-sm font-medium text-white hover:bg-accent-hover transition-colors shrink-0"
              >
                {isActiveVideo ? "Want a Video Like This?" : "Enquire About a Similar Shoot"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {relatedVideos.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-medium text-[#A3A3A3]">Related Videos</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {relatedVideos.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => setActiveId(rel.id)}
                      className="group flex items-center gap-3 rounded-lg border border-white/[0.08] bg-[#1A1A1A] p-2 text-left hover:border-accent/60 transition-colors"
                    >
                      <div className="h-12 w-12 rounded overflow-hidden shrink-0 bg-black">
                        <img
                          src={rel.coverImage}
                          alt={rel.title}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F5F5F5] truncate group-hover:text-accent">
                          {rel.title}
                        </p>
                        <p className="text-[11px] text-[#A3A3A3] truncate">{rel.category}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
