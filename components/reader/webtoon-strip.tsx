"use client";

import { cn } from "@/lib/utils";
import type { FitMode } from "@/lib/types";

export interface StripProps {
  pages: string[];
  gap: boolean;
  fit: FitMode;
  brightness: number;
  showPageNumber: boolean;
  /** Page index the reader currently considers active (for the page-number chip). */
  currentPage: number;
}

/**
 * Long-strip view: every page stacked in one column. This is the mode manhwa
 * is drawn for — no page breaks, no tap zones, native scroll.
 */
export function WebtoonStrip({
  pages,
  gap,
  fit,
  brightness,
  showPageNumber,
  currentPage,
}: StripProps) {
  const pageStyle: React.CSSProperties =
    fit === "screen" || fit === "height"
      ? { height: "calc(100dvh - 8px)", width: "auto", maxWidth: "100%", objectFit: "contain" }
      : fit === "original"
        ? { width: "auto", maxWidth: "none" }
        : { width: "var(--reader-page-width)", maxWidth: "100%" };

  return (
    <div className={cn("strip mx-auto", gap ? "strip--gaps" : "strip--continuous")}>
      {pages.map((src, i) => (
        <figure
          key={`${src}-${i}`}
          data-page={i}
          className={cn(
            "page-shell relative m-0",
            gap && "rounded-[4px] shadow-[0_2px_18px_-8px_rgb(0_0_0/0.6)]",
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={`Page ${i + 1} of ${pages.length}`}
            width={900}
            height={1400}
            loading={i < 2 ? "eager" : "lazy"}
            decoding="async"
            fetchPriority={i === 0 ? "high" : "auto"}
            className="strip-page mx-auto block select-none"
            style={{ ...pageStyle, filter: brightness !== 100 ? `brightness(${brightness}%)` : undefined }}
            draggable={false}
          />
          {showPageNumber && Math.abs(i - currentPage) === 0 && (
            <figcaption className="chrome-surface chrome-ink pointer-events-none absolute bottom-3 right-3 rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums opacity-80">
              {i + 1} / {pages.length}
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}
