"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  delayMs?: number;
  className?: string;
  direction?: "up" | "fade" | "scale";
}

export function Reveal({
  children,
  delayMs = 0,
  className = "",
  direction = "up",
}: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }

    // Immediate reveal if already near or inside viewport so zero delay on page open
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight + 60) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: "60px 0px 60px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const hiddenTransform =
    direction === "scale"
      ? "opacity-0 scale-[0.985] translate-y-1.5"
      : direction === "fade"
      ? "opacity-0"
      : "opacity-0 translate-y-2.5";

  return (
    <div
      ref={ref}
      style={{ transitionDelay: visible ? `${Math.min(delayMs, 160)}ms` : "0ms" }}
      className={`transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[opacity,transform] ${
        visible ? "opacity-100 translate-y-0 scale-100" : hiddenTransform
      } ${className}`}
    >
      {children}
    </div>
  );
}
