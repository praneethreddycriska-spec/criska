"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";

const PDF = "/criska-cmmi-level-3-certificate.pdf";
const IMG = "/criska-cmmi-level-3-certificate.jpg";

/**
 * Featured CMMI card that opens the certificate in an animated, responsive
 * in-site lightbox (instead of navigating away to the raw PDF). Esc / backdrop
 * click / the close button all dismiss it; the body scroll is locked while open.
 */
export function CertificateModal() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <>
      {/* Trigger — the featured certification card */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="group flex h-full w-full cursor-pointer flex-col items-center gap-4 rounded-[var(--radius)] px-6 py-6 text-center transition-colors hover:border-[var(--navy-accent)] sm:flex-row sm:text-left"
        style={{ background: "var(--navy-surface)", border: "1px solid var(--navy-border-strong)" }}
      >
        <div
          className="grid h-16 w-16 shrink-0 place-items-center rounded-full text-[13px] font-semibold tracking-wide"
          style={{
            border: "1.5px solid var(--navy-accent)",
            color: "var(--navy-accent)",
            background: "color-mix(in srgb, var(--navy-accent) 10%, transparent)",
          }}
        >
          ML3
        </div>
        <div className="flex-1">
          <div className="text-[16px] font-semibold" style={{ color: "var(--navy-text)" }}>
            CMMI Level 3 · Appraised
          </div>
          <div className="mt-1 text-[12.5px]" style={{ color: "var(--navy-muted)" }}>
            Development &amp; Services — Benchmark appraisal, valid to Aug 2029
          </div>
        </div>
        <span
          className="inline-flex items-center gap-1 whitespace-nowrap text-[13px] font-medium transition-transform group-hover:translate-x-0.5"
          style={{ color: "var(--navy-accent)" }}
        >
          View certificate
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </svg>
        </span>
      </button>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                className="fixed inset-0 z-[120] flex items-center justify-center p-4 sm:p-8"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setOpen(false)}
                style={{ background: "rgba(10,22,34,0.72)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
                role="dialog"
                aria-modal="true"
                aria-label="Criska CMMI Level 3 Certificate of Appraisal"
              >
                <motion.div
                  onClick={(e) => e.stopPropagation()}
                  initial={{ opacity: 0, scale: 0.94, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 10 }}
                  transition={{ type: "spring", duration: 0.5, bounce: 0.16 }}
                  className="relative flex w-full max-w-5xl flex-col items-center"
                >
                  {/* Close */}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close certificate"
                    className="absolute -top-11 right-0 grid h-9 w-9 place-items-center rounded-full text-white/90 transition-colors hover:bg-white/10 sm:-right-2"
                    style={{ border: "1px solid rgba(255,255,255,0.25)" }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>

                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={IMG}
                    alt="Criska Business Consulting — CMMI Level 3 Certificate of Appraisal"
                    className="h-auto max-h-[80vh] w-full rounded-xl object-contain shadow-2xl"
                    style={{ background: "#fff" }}
                  />

                  {/* Actions */}
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={PDF}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-medium text-white transition-colors hover:bg-white/10"
                      style={{ border: "1px solid rgba(255,255,255,0.25)" }}
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
                        <path d="M5 21h14" />
                      </svg>
                      Download PDF
                    </a>
                    <span className="text-[12px] text-white/50">CMMI ML3 · Dev &amp; Services · valid to Aug 2029</span>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
