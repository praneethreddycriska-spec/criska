"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Event image carousel. The card shows an auto-scrolling, hover-reactive slider;
 * clicking it opens a centered full-screen lightbox that auto-scrolls through all
 * images. Respects prefers-reduced-motion and falls back to a placeholder.
 */
export function EventCarousel({
  images,
  alt,
  className = "",
  interval = 3800,
}: {
  images: string[];
  alt: string;
  className?: string;
  interval?: number;
}) {
  const slides = images.filter(Boolean);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [lightbox, setLightbox] = useState(false);

  const count = slides.length;
  const go = (i: number) => setIndex(((i % count) + count) % count);

  useEffect(() => {
    if (count <= 1 || paused || lightbox) return;
    if (prefersReducedMotion()) return;
    const id = setInterval(() => setIndex((p) => (p + 1) % count), interval);
    return () => clearInterval(id);
  }, [count, paused, lightbox, interval]);

  if (count === 0) return <EventPlaceholder />;

  return (
    <>
      <div
        className={`group/carousel relative h-full w-full cursor-zoom-in overflow-hidden ${className}`}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
        onClick={() => setLightbox(true)}
        role="button"
        tabIndex={0}
        aria-label={`${alt} — open gallery (${count} image${count === 1 ? "" : "s"})`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setLightbox(true);
          }
        }}
      >
        {/* Sliding track */}
        <div
          className="flex h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {slides.map((src, i) => (
            <div key={i} className="relative h-full w-full shrink-0 basis-full overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={count > 1 ? `${alt} (${i + 1} of ${count})` : alt}
                className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover/carousel:scale-110"
                loading={i === 0 ? "eager" : "lazy"}
                draggable={false}
              />
            </div>
          ))}
        </div>

        {/* Hover affordance — distinct style on hover: darken + expand pill */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/45 via-black/0 to-black/0 opacity-0 transition-opacity duration-300 group-hover/carousel:opacity-100">
          <span className="flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-[13px] font-medium text-neutral-900 shadow-lg backdrop-blur translate-y-1.5 transition-transform duration-300 group-hover/carousel:translate-y-0">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" /></svg>
            View gallery{count > 1 ? ` · ${count}` : ""}
          </span>
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              onClick={(e) => { e.stopPropagation(); go(index - 1); }}
              className="absolute left-2 top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-paper/80 text-foreground opacity-0 backdrop-blur transition-opacity duration-200 group-hover/carousel:opacity-100 focus-visible:opacity-100"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={(e) => { e.stopPropagation(); go(index + 1); }}
              className="absolute right-2 top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-paper/80 text-foreground opacity-0 backdrop-blur transition-opacity duration-200 group-hover/carousel:opacity-100 focus-visible:opacity-100"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
            </button>

            <div className="absolute inset-x-0 bottom-3 z-10 flex items-center justify-center gap-1.5">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Go to image ${i + 1}`}
                  aria-current={i === index}
                  onClick={(e) => { e.stopPropagation(); go(i); }}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === index ? "w-5 bg-paper" : "w-1.5 bg-paper/55 hover:bg-paper/80"
                  }`}
                />
              ))}
            </div>

            <span className="pointer-events-none absolute right-3 top-3 z-10 rounded-full bg-paper/85 px-2 py-0.5 text-[11px] font-medium text-foreground backdrop-blur">
              {index + 1}/{count}
            </span>
          </>
        )}
      </div>

      {lightbox && (
        <Lightbox images={slides} alt={alt} start={index} onClose={() => setLightbox(false)} />
      )}
    </>
  );
}

/** Centered full-screen gallery that auto-scrolls as soon as it opens. */
function Lightbox({
  images,
  alt,
  start,
  onClose,
}: {
  images: string[];
  alt: string;
  start: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(start);
  const [paused, setPaused] = useState(false);
  const [mounted, setMounted] = useState(false);
  const count = images.length;
  const go = (i: number) => setIndex(((i % count) + count) % count);

  useEffect(() => setMounted(true), []);

  // Auto-scroll on open (pauses on hover), unless reduced-motion.
  useEffect(() => {
    if (count <= 1 || paused || prefersReducedMotion()) return;
    const id = setInterval(() => setIndex((p) => (p + 1) % count), 3000);
    return () => clearInterval(id);
  }, [count, paused]);

  // Esc / arrow keys + lock background scroll while open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") setIndex((p) => (p + 1) % count);
      else if (e.key === "ArrowLeft") setIndex((p) => (p - 1 + count) % count);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [count, onClose]);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm sm:p-8"
      style={{ animation: "ctkFade 0.2s ease-out" }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${alt} gallery`}
    >
      <button
        type="button"
        aria-label="Close gallery"
        onClick={onClose}
        className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>

      <div
        className="relative flex max-h-[88vh] max-w-[94vw] items-center justify-center"
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={images[index]}
          alt={count > 1 ? `${alt} (${index + 1} of ${count})` : alt}
          className="max-h-[88vh] max-w-[94vw] rounded-xl object-contain shadow-2xl"
          draggable={false}
        />

        {count > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              onClick={() => go(index - 1)}
              className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25 sm:-left-16"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={() => go(index + 1)}
              className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25 sm:-right-16"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
            </button>

            <div className="absolute inset-x-0 -bottom-9 flex items-center justify-center gap-2">
              {images.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Go to image ${i + 1}`}
                  aria-current={i === index}
                  onClick={() => go(i)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    i === index ? "w-6 bg-white" : "w-2 bg-white/40 hover:bg-white/70"
                  }`}
                />
              ))}
            </div>
            <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[12px] font-medium text-white">
              {index + 1} / {count}
            </span>
          </>
        )}
      </div>
      <style>{`@keyframes ctkFade{from{opacity:0}to{opacity:1}}`}</style>
    </div>,
    document.body,
  );
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

function EventPlaceholder() {
  return (
    <div className="grid h-full w-full place-items-center bg-[linear-gradient(135deg,var(--panel),var(--panel-2))] text-faint">
      <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 9h18M8 2v4M16 2v4" />
        <circle cx="8.5" cy="14" r="1.2" fill="currentColor" stroke="none" />
        <path d="M11 16l2-2 3 3" />
      </svg>
    </div>
  );
}
