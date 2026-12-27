"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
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

const VIDEO_CATEGORY_TO_SERVICE: Record<string, string> = {
  "Cinematic Reels": "Cinematic Reels",
  "Hospitality & Architecture": "Hospitality & Hotel Walkthroughs",
  "Food & Restaurant": "Food Photography & Videography",
  Product: "Product Videography",
  "Weddings & Events": "Wedding Videography",
  "Editing & Post-Production": "Video Editing & Post-Production",
  Advertisements: "Commercial Advertisements",
  "Business Promotions": "Business Promotional Videos",
};

const PHOTO_CATEGORY_TO_SERVICE: Record<string, string> = {
  "Hospitality & Architecture": "Architectural & Location Walkthroughs",
  "Food & Restaurant": "Food Photography & Videography",
  Product: "Product Photography",
  "Weddings & Events": "Wedding Photography",
  Advertisements: "Commercial Advertisements",
  "Business Promotions": "Business Promotional Videos",
};

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatReadableDuration(sec: number): string | null {
  if (!Number.isFinite(sec) || sec <= 0) return null;
  const rounded = Math.round(sec);
  if (rounded < 60) return `${rounded} seconds`;
  return formatSeconds(rounded);
}

interface ViewerProps {
  items: PublicPortfolioItem[];
  navigationList: PublicPortfolioItem[];
  activeId: string | null;
  onSelectId: (id: string | null) => void;
}

export function PortfolioMediaViewer({
  items,
  navigationList,
  activeId,
  onSelectId,
}: ViewerProps) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerStageRef = useRef<HTMLDivElement | null>(null);
  const viewerScrollRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const pushedHistoryRef = useRef(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [loadTimedOut, setLoadTimedOut] = useState(false);
  const [retrySeed, setRetrySeed] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [videoEnded, setVideoEnded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [streamFallback, setStreamFallback] = useState(false);
  const [detectedOrientation, setDetectedOrientation] = useState<
    "portrait" | "landscape" | "square" | null
  >(null);
  const [videoAspectRatio, setVideoAspectRatio] = useState<number | null>(null);
  const [closingItem, setClosingItem] = useState<PublicPortfolioItem | null>(null);

  const activeIndex = activeId ? navigationList.findIndex((x) => x.id === activeId) : -1;
  const activeItem =
    activeIndex >= 0 ? navigationList[activeIndex] : items.find((x) => x.id === activeId) || null;
  const displayItem = activeItem || closingItem;
  const isClosing = !activeItem && Boolean(closingItem);
  const displayIndex = displayItem ? navigationList.findIndex((x) => x.id === displayItem.id) : -1;

  const relatedVideos = useMemo(() => {
    if (!displayItem) return [];
    const pool = displayItem.mediaType.startsWith("video")
      ? items.filter((i) => i.id !== displayItem.id && i.mediaType.startsWith("video"))
      : items.filter((i) => i.id !== displayItem.id && !i.mediaType.startsWith("video"));
    return pool
      .sort((a, b) =>
        a.category === displayItem.category ? -1 : b.category === displayItem.category ? 1 : 0
      )
      .slice(0, 3);
  }, [displayItem, items]);

  function buildEnquireHref(item: PublicPortfolioItem) {
    const isVid = item.mediaType.startsWith("video");
    const matchedService = isVid
      ? VIDEO_CATEGORY_TO_SERVICE[item.category] || "Business Promotional Videos"
      : PHOTO_CATEGORY_TO_SERVICE[item.category] || "Product Photography";
    const params = new URLSearchParams();
    params.set("type", isVid ? "Videography" : "Photography");
    params.set("service", matchedService);
    params.set("ref", item.title);
    params.set("refId", item.id);
    return `/enquire?${params.toString()}`;
  }

  const startClosingAnimation = useCallback((itemToClose: PublicPortfolioItem | null) => {
    if (!itemToClose) return;
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setClosingItem(itemToClose);
    closeTimerRef.current = setTimeout(() => {
      setClosingItem(null);
      closeTimerRef.current = null;
    }, 190);
  }, []);

  const closeViewer = useCallback(() => {
    if (videoRef.current) videoRef.current.pause();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    document.body.style.overflow = "";
    document.documentElement.classList.remove("viewer-open");
    startClosingAnimation(activeItem);
    onSelectId(null);
    if (pushedHistoryRef.current) {
      pushedHistoryRef.current = false;
      window.history.back();
    }
  }, [activeItem, onSelectId, startClosingAnimation]);

  const navigateToEnquire = useCallback(
    (item: PublicPortfolioItem) => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      if (videoRef.current) videoRef.current.pause();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      document.body.style.overflow = "";
      document.documentElement.classList.remove("viewer-open");
      if (pushedHistoryRef.current) {
        pushedHistoryRef.current = false;
        window.history.replaceState(null, "", window.location.href);
      }
      const href = buildEnquireHref(item);
      try {
        sessionStorage.setItem(
          "avf_selected_reference",
          JSON.stringify({
            id: item.id,
            title: item.title,
            coverImage: item.coverImage,
            type: item.mediaType.startsWith("video") ? "Videography" : "Photography",
            service: item.mediaType.startsWith("video")
              ? VIDEO_CATEGORY_TO_SERVICE[item.category] || "Business Promotional Videos"
              : PHOTO_CATEGORY_TO_SERVICE[item.category] || "Product Photography",
          })
        );
      } catch {
        // ignore storage errors
      }
      setClosingItem(null);
      onSelectId(null);
      router.push(href);
    },
    [onSelectId, router]
  );

  // Body scroll lock, hide site header while open, and handle browser Back cleanly
  useEffect(() => {
    if (!activeItem) return;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setClosingItem(null);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.classList.add("viewer-open");

    if (!pushedHistoryRef.current) {
      window.history.pushState({ avfViewer: true }, "");
      pushedHistoryRef.current = true;
    }

    const onPopState = () => {
      pushedHistoryRef.current = false;
      if (videoRef.current) videoRef.current.pause();
      document.body.style.overflow = prevOverflow;
      document.documentElement.classList.remove("viewer-open");
      startClosingAnimation(activeItem);
      onSelectId(null);
    };
    window.addEventListener("popstate", onPopState);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.documentElement.classList.remove("viewer-open");
      window.removeEventListener("popstate", onPopState);
    };
  }, [activeItem, onSelectId, startClosingAnimation]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // Reset player state cleanly whenever active item changes
  useEffect(() => {
    setDetectedOrientation(null);
    setVideoAspectRatio(null);
    setVideoEnded(false);
    setProgress(0);
    setDuration(0);
    setIsPlaying(false);
    setLoadTimedOut(false);
    setIsBuffering(Boolean(activeItem?.mediaType.startsWith("video")));
    setStreamFallback(false);
    if (viewerScrollRef.current) viewerScrollRef.current.scrollTop = 0;
    return () => {
      if (videoRef.current) videoRef.current.pause();
    };
  }, [activeId, activeItem?.mediaType]);

  // Buffering timeout safeguard (12s)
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
        onSelectId(navigationList[activeIndex + 1].id);
      }
      if (!isRangeInput && e.key === "ArrowLeft" && activeIndex > 0) {
        onSelectId(navigationList[activeIndex - 1].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeItem, activeIndex, navigationList, streamFallback, closeViewer, onSelectId, togglePlayPause]);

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
    const el = playerStageRef.current || videoRef.current;
    if (el && el.requestFullscreen) {
      el.requestFullscreen().catch(() => {
        const v = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
        v?.webkitEnterFullscreen?.();
      });
    }
  }

  if (!mounted || !displayItem) return null;

  const isDisplayVideo = displayItem.mediaType.startsWith("video");
  const isDirectMp4 = Boolean(
    displayItem.mediaUrl && /\.(mp4|webm|mov)(\?|$)/i.test(displayItem.mediaUrl)
  );
  const isYouTube = Boolean(
    isDisplayVideo &&
      ((displayItem.mediaUrl && /youtu\.be|youtube\.com/i.test(displayItem.mediaUrl)) ||
        (displayItem.embedUrl && /youtube\.com/i.test(displayItem.embedUrl)))
  );
  const isDriveVideo = Boolean(
    isDisplayVideo &&
      !isDirectMp4 &&
      !isYouTube &&
      ((displayItem.mediaUrl && displayItem.mediaUrl.includes("drive.google.com")) ||
        (displayItem.embedUrl && displayItem.embedUrl.includes("drive.google.com")))
  );
  const streamSrc = isDirectMp4
    ? displayItem.mediaUrl
    : isDriveVideo
    ? `/api/public/video/${displayItem.id}${retrySeed > 0 ? `?r=${retrySeed}` : ""}`
    : undefined;

  const storedPortrait =
    displayItem.aspect === "9:16" ||
    displayItem.aspect === "portrait" ||
    displayItem.mediaType === "video_vertical";
  const effectiveOrientation: "portrait" | "landscape" | "square" = storedPortrait
    ? "portrait"
    : detectedOrientation || "landscape";
  const isPortraitVideo = isDisplayVideo && effectiveOrientation === "portrait";

  const hasValidDuration = Number.isFinite(duration) && duration > 0;
  const progressPct = hasValidDuration ? Math.min(100, (progress / duration) * 100) : 0;
  const readableDuration = formatReadableDuration(duration);
  const formatLabel = isDisplayVideo
    ? effectiveOrientation === "portrait"
      ? "Vertical film"
      : effectiveOrientation === "square"
      ? "Square film"
      : "Widescreen film"
    : "Photography";

  const cleanClient =
    displayItem.clientName && !displayItem.clientName.toLowerCase().includes("verify")
      ? displayItem.clientName
      : null;

  // Retained exact playback controls bar tucked cleanly inside the bottom of the video
  const playbackControlsNode =
    isDisplayVideo && streamSrc && !streamFallback ? (
      <div
        className={`viewer-controls w-full rounded-xl bg-black/55 backdrop-blur-md border border-white/[0.14] px-2 sm:px-2.5 py-1 flex items-center gap-1 sm:gap-1.5 select-none transition-opacity duration-200 ${
          isPlaying ? "opacity-85 hover:opacity-100 focus-within:opacity-100" : "opacity-100"
        }`}
      >
        <button
          type="button"
          onClick={togglePlayPause}
          aria-label={isPlaying ? "Pause" : "Play"}
          className="h-8 w-8 rounded-lg hover:bg-white/15 inline-flex items-center justify-center text-[#F7F4EE] shrink-0"
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
        </button>

        {hasValidDuration && (
          <span className="font-mono-tabular text-[11px] text-[#E5DFD5] shrink-0">
            {formatSeconds(progress)}
          </span>
        )}

        <div className="relative flex-1 min-w-[48px] flex items-center h-6">
          <div className="w-full h-1.5 rounded-full bg-white/25 overflow-hidden">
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
          <span className="font-mono-tabular text-[11px] text-[#E5DFD5] shrink-0">
            {formatSeconds(duration)}
          </span>
        )}

        <button
          type="button"
          onClick={() => {
            const next = !isMuted;
            setIsMuted(next);
            if (videoRef.current) videoRef.current.muted = next;
          }}
          aria-label={isMuted ? "Unmute" : "Mute"}
          className="h-8 w-8 rounded-lg hover:bg-white/15 inline-flex items-center justify-center text-[#F7F4EE] shrink-0"
        >
          {isMuted ? (
            <VolumeX className="h-4 w-4 text-[#B8B2A8]" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          className="h-8 w-8 rounded-lg hover:bg-white/15 inline-flex items-center justify-center text-[#F7F4EE] shrink-0"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>
      </div>
    ) : displayItem.mediaUrl ? (
      <div className="flex items-center justify-between text-xs text-[#E5DFD5]">
        <a
          href={displayItem.mediaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-lg bg-black/55 backdrop-blur-md border border-white/15 px-3 py-1.5 hover:bg-black/75"
        >
          Open Original Video <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    ) : null;

  const mediaElementNode =
    isDisplayVideo && streamSrc && !streamFallback ? (
      <div className="group/player relative h-full w-full flex items-center justify-center overflow-hidden bg-black">
        {/* Ambient blurred fill layer so any aspect gap feels cinematically filled */}
        <img
          src={displayItem.coverImage}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover scale-110 blur-2xl opacity-45 brightness-50"
        />

        <video
          ref={videoRef}
          key={`${displayItem.id}-${retrySeed}`}
          src={streamSrc}
          poster={displayItem.coverImage}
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
            const v = e.currentTarget;
            if (Number.isFinite(v.duration) && v.duration > 0) setDuration(v.duration);
            if (v.videoWidth > 0 && v.videoHeight > 0) {
              const ratio = v.videoWidth / v.videoHeight;
              setVideoAspectRatio(ratio);
              if (ratio < 0.88) setDetectedOrientation("portrait");
              else if (ratio <= 1.15) setDetectedOrientation("square");
              else setDetectedOrientation("landscape");
            }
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
          className="relative z-[1] h-full w-full object-cover cursor-pointer"
        />

        {/* Buffering indicator */}
        {isBuffering && !videoEnded && !loadTimedOut && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-black/70 backdrop-blur-md border border-white/15 px-3.5 py-1.5 text-xs text-[#F7F4EE]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
              Loading video...
            </span>
          </div>
        )}

        {/* Timeout Fallback */}
        {loadTimedOut && !isPlaying && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/75 p-5 text-center space-y-3">
            <p className="text-sm text-[#F7F4EE]">Taking longer than usual to load.</p>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setLoadTimedOut(false);
                  setRetrySeed((s) => s + 1);
                }}
                className="rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover"
              >
                Retry
              </button>
              {displayItem.mediaUrl && (
                <a
                  href={displayItem.mediaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F1E1C] border border-white/15 px-4 py-2 text-xs font-medium text-[#F7F4EE]"
                >
                  Open Original Video <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* Center Play button when paused */}
        {!isPlaying && !isBuffering && !videoEnded && !loadTimedOut && (
          <button
            type="button"
            onClick={togglePlayPause}
            aria-label="Play video"
            className="absolute inset-0 z-10 flex items-center justify-center pb-10"
          >
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-black/65 border border-white/20 text-[#F7F4EE] shadow-xl backdrop-blur-md transition-transform hover:scale-105">
              <Play className="h-6 w-6 fill-current ml-0.5" />
            </span>
          </button>
        )}

        {/* End-of-Video Overlay: retains final frame with subtle dark translucent overlay */}
        {videoEnded && (
          <div className="animate-backdrop absolute inset-0 z-10 bg-black/45 backdrop-blur-[2px] flex flex-col items-center justify-center p-4 pb-16 text-center space-y-3">
            <p className="text-xs sm:text-sm font-medium text-[#F7F4EE] drop-shadow">
              Want a video like this?
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={replayVideo}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#161513]/85 border border-white/20 px-4 py-2 text-xs font-medium text-[#F7F4EE] hover:bg-[#161513]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Replay
              </button>
              <button
                type="button"
                onClick={() => navigateToEnquire(displayItem)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover shadow-md"
              >
                Enquire Now
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Inside-Video Bottom Gradient + Playback Controls */}
        {playbackControlsNode && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-0 bottom-0 z-20 p-2 sm:p-3 pt-8 bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none"
          >
            <div className="pointer-events-auto">{playbackControlsNode}</div>
          </div>
        )}
      </div>
    ) : displayItem.embedUrl ? (
      <iframe
        key={displayItem.id}
        src={displayItem.embedUrl}
        title={displayItem.title}
        allow="autoplay; fullscreen"
        className="w-full h-full bg-black border-0"
      />
    ) : (
      <div className="relative h-full w-full flex items-center justify-center bg-black">
        <img
          src={displayItem.coverImage}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover scale-110 blur-2xl opacity-35 brightness-50"
        />
        <img
          src={displayItem.coverImage}
          alt={displayItem.title}
          className="relative z-[1] h-full w-full object-contain select-none"
        />
      </div>
    );

  const projectInfoNode = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-[0.15em] text-[#D85D35]">
        <span>{displayItem.category}</span>
        {cleanClient && (
          <>
            <span className="text-white/25">·</span>
            <span className="text-[#D4CEC3]">{cleanClient}</span>
          </>
        )}
      </div>

      <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] leading-[1.08] font-medium text-[#F7F4EE]">
        {displayItem.title}
      </h2>

      <p className="text-xs sm:text-sm text-[#A59F95]">
        {readableDuration ? `${readableDuration} · ${formatLabel}` : formatLabel}
        {displayItem.year ? ` · ${displayItem.year}` : ""}
      </p>

      {displayItem.description && (
        <p className="text-sm text-[#C9C3B8] leading-relaxed">{displayItem.description}</p>
      )}
    </div>
  );

  const enquirySectionNode = (
    <div className="space-y-3">
      <p className="text-sm sm:text-base text-[#E7E2D8]">
        {isDisplayVideo ? "Want a video like this?" : "Interested in photography like this?"}
      </p>
      <button
        type="button"
        onClick={() => navigateToEnquire(displayItem)}
        className="w-full sm:w-auto min-h-[46px] px-6 rounded-xl bg-accent hover:bg-accent-hover text-[#FDFBF7] text-sm font-medium inline-flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(184,74,39,0.28)] transition-all duration-150"
      >
        <span>
          {isDisplayVideo ? "Enquire About This Video" : "Enquire About a Similar Shoot"}
        </span>
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );

  const relatedSectionNode =
    relatedVideos.length > 0 ? (
      <div className="space-y-3 pt-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#9B958C]">
          Explore More
        </p>
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          {relatedVideos.map((rel) => (
            <button
              key={rel.id}
              type="button"
              onClick={() => onSelectId(rel.id)}
              title={rel.title}
              className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-[#1D1C1A] border border-white/[0.08] hover:border-accent/70 transition-all duration-200 text-left"
            >
              <img
                src={rel.coverImage}
                alt={rel.title}
                className="h-full w-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-105 transition-all duration-200"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              {rel.mediaType.startsWith("video") && (
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-[#F7F4EE] border border-white/15 group-hover:scale-110 transition-transform">
                    <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                  </span>
                </span>
              )}
              <span className="absolute bottom-1.5 left-2 right-2 text-[10px] sm:text-[11px] font-medium text-[#F7F4EE] truncate">
                {rel.title}
              </span>
            </button>
          ))}
        </div>
      </div>
    ) : null;

  const onStageTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const onStageTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    if (delta > 65 && displayIndex > 0) onSelectId(navigationList[displayIndex - 1].id);
    if (delta < -65 && displayIndex >= 0 && displayIndex < navigationList.length - 1) {
      onSelectId(navigationList[displayIndex + 1].id);
    }
    touchStartX.current = null;
  };

  return createPortal(
    <div
      ref={viewerScrollRef}
      role="dialog"
      aria-modal="true"
      aria-label={displayItem.title}
      onClick={(e) => {
        if (e.target === viewerScrollRef.current) closeViewer();
      }}
      className={`${
        isClosing ? "viewer-exit" : "viewer-enter"
      } fixed inset-0 z-[200] bg-black/84 backdrop-blur-md overflow-y-auto overflow-x-hidden flex justify-center p-0 sm:p-4 lg:p-6`}
    >
      {/* Centered Max-1200px Cinema Panel */}
      <div className="my-auto w-full max-w-[1200px] bg-[#121110] text-[#F7F4EE] sm:rounded-2xl border-0 sm:border sm:border-white/[0.09] sm:shadow-[0_28px_80px_rgba(0,0,0,0.75)] overflow-hidden transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]">
        {/* Compact Header */}
        <header className="flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-3 border-b border-white/[0.08] bg-[#141312]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={closeViewer}
              aria-label="Back to gallery"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-[#F7F4EE] bg-[#22201E] hover:bg-white/15 border border-white/[0.08] shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back</span>
            </button>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-medium text-[#F7F4EE] truncate">
                {displayItem.title}
              </p>
              <p className="text-xs text-[#9B958C] truncate">{displayItem.category}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {displayIndex > 0 && (
              <button
                type="button"
                onClick={() => onSelectId(navigationList[displayIndex - 1].id)}
                aria-label="Previous"
                className="h-9 w-9 rounded-lg bg-[#22201E] hover:bg-white/15 border border-white/[0.08] inline-flex items-center justify-center text-[#F7F4EE]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
            {displayIndex >= 0 && displayIndex < navigationList.length - 1 && (
              <button
                type="button"
                onClick={() => onSelectId(navigationList[displayIndex + 1].id)}
                aria-label="Next Video"
                className="h-9 w-9 rounded-lg bg-[#22201E] hover:bg-white/15 border border-white/[0.08] inline-flex items-center justify-center text-[#F7F4EE]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={closeViewer}
              aria-label="Close"
              className="h-9 w-9 rounded-lg hover:bg-white/10 inline-flex items-center justify-center text-[#F7F4EE]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Adaptive Body: zero wasted outer borders around the video */}
        <div className="p-4 sm:p-6 lg:p-9 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {isPortraitVideo ? (
            /* Vertical Reel: Full-bleed 9:16 Video on Left + Details, CTA & Explore More on Right */
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(280px,335px)_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)] gap-6 sm:gap-8 lg:gap-11 items-center">
              {/* Left Column: Edge-to-edge 9:16 Video Frame with inside controls */}
              <div
                ref={playerStageRef}
                onTouchStart={onStageTouchStart}
                onTouchEnd={onStageTouchEnd}
                style={
                  videoAspectRatio && videoAspectRatio < 0.85
                    ? { aspectRatio: String(Math.max(0.5625, videoAspectRatio)) }
                    : undefined
                }
                className="relative w-full max-w-[360px] mx-auto lg:max-w-none aspect-[9/16] rounded-2xl overflow-hidden bg-black border border-white/[0.1] shadow-[0_24px_60px_rgba(0,0,0,0.65)] flex items-center justify-center"
              >
                {mediaElementNode}
              </div>

              {/* Right Column: Category, Title, Duration, Persistent Enquiry CTA & Explore More */}
              <div className="space-y-6 min-w-0">
                {projectInfoNode}
                {enquirySectionNode}
                {relatedSectionNode}
              </div>
            </div>
          ) : (
            /* Landscape / Square / Photo: Wide 16:9 Theatre-Style Layout with inside controls */
            <div className="space-y-6">
              <div
                ref={playerStageRef}
                onTouchStart={onStageTouchStart}
                onTouchEnd={onStageTouchEnd}
                style={
                  isDisplayVideo && videoAspectRatio
                    ? {
                        aspectRatio: String(videoAspectRatio),
                        maxWidth: `calc(68dvh * ${videoAspectRatio})`,
                      }
                    : isDisplayVideo
                    ? { maxWidth: "calc(68dvh * 16 / 9)" }
                    : undefined
                }
                className={`relative mx-auto overflow-hidden rounded-2xl bg-black border border-white/[0.1] shadow-[0_24px_60px_rgba(0,0,0,0.65)] flex items-center justify-center ${
                  !isDisplayVideo
                    ? "w-full max-h-[65dvh] aspect-[4/3] sm:aspect-[16/10] bg-[#0E0D0C]"
                    : effectiveOrientation === "square"
                    ? "w-full max-w-[520px] aspect-square"
                    : "w-full aspect-video"
                }`}
              >
                {mediaElementNode}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto] gap-6 items-start pt-2 border-t border-white/[0.08]">
                <div className="max-w-2xl min-w-0 pt-2">{projectInfoNode}</div>
                <div className="pt-2 shrink-0">{enquirySectionNode}</div>
              </div>

              {relatedSectionNode && (
                <div className="pt-2 border-t border-white/[0.08]">{relatedSectionNode}</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
