"use client";

import { useCallback, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { FitMode, ReaderMode } from "@/lib/types";

export interface PagedProps {
  pages: string[];
  index: number;
  mode: Extract<ReaderMode, "paged-ltr" | "paged-rtl" | "paged-vertical">;
  fit: FitMode;
  brightness: number;
  onIndexChange: (index: number) => void;
  onEdge?: (dir: 1 | -1) => void;
}

/**
 * Paged view: one page at a time with a swipe/pointer track. Double-tap zooms
 * into the point you tapped (the oldest interaction in comic readers, and still
 * the fastest way to read small lettering).
 */
export function PagedView({
  pages,
  index,
  mode,
  fit,
  brightness,
  onIndexChange,
  onEdge,
}: PagedProps) {
  const [drag, setDrag] = useState(0);
  const [zoom, setZoom] = useState<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 50,
    y: 50,
  });
  const start = useRef<{ x: number; y: number } | null>(null);
  const lastTap = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const vertical = mode === "paged-vertical";
  const rtl = mode === "paged-rtl";

  const clampIndex = useCallback(
    (next: number) => Math.min(pages.length - 1, Math.max(0, next)),
    [pages.length],
  );

  const go = useCallback(
    (next: number) => {
      const clamped = clampIndex(next);
      if (clamped === index) {
        onEdge?.(next > index ? 1 : -1);
        return;
      }
      onIndexChange(clamped);
    },
    [clampIndex, index, onIndexChange, onEdge],
  );

  const onPointerDown = (e: React.PointerEvent) => {
    start.current = { x: e.clientX, y: e.clientY };
    setDrag(0);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    setDrag(0);
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    const main = vertical ? dy : dx;
    if (Math.abs(main) > 48) {
      const forward = vertical ? main < 0 : rtl ? main > 0 : main < 0;
      go(index + (forward ? 1 : -1));
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s) return;
    setDrag(vertical ? e.clientY - s.y : e.clientX - s.x);
  };

  const handleTap = (e: React.MouseEvent) => {
    const now = Date.now();
    const rect = containerRef.current?.getBoundingClientRect();
    if (now - lastTap.current < 300) {
      setZoom((z) =>
        z.active
          ? { active: false, x: 50, y: 50 }
          : {
              active: true,
              x: rect ? ((e.clientX - rect.left) / rect.width) * 100 : 50,
              y: rect ? ((e.clientY - rect.top) / rect.height) * 100 : 50,
            },
      );
    }
    lastTap.current = now;
  };

  const fitStyle: React.CSSProperties =
    fit === "original"
      ? { maxWidth: "none", maxHeight: "none", width: "auto", height: "auto" }
      : fit === "height"
        ? { height: "100%", width: "auto", maxWidth: "100%", objectFit: "contain" }
        : fit === "screen"
          ? { maxWidth: "100%", maxHeight: "100%", width: "auto", height: "auto", objectFit: "contain" }
          : { width: "100%", maxWidth: "var(--reader-page-width)", height: "auto", objectFit: "contain" };

  // The track is `pages.length` screens wide, so one page = 100 / n percent of it.
  const pagePercent = 100 / Math.max(1, pages.length);
  const offset = index * pagePercent;

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full touch-pan-y overflow-hidden"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        start.current = null;
        setDrag(0);
      }}
      onClick={handleTap}
    >
      <div
        className={cn(
          "paged-track flex h-full",
          vertical && "flex-col",
        )}
        style={{
          width: vertical ? "100%" : `${pages.length * 100}%`,
          height: vertical ? `${pages.length * 100}%` : "100%",
          transform: vertical
            ? `translateY(calc(-${offset}% + ${drag}px))`
            : `translateX(calc(${rtl ? offset : -offset}% + ${drag}px))`,
        }}
      >
        {pages.map((src, i) => (
          <div
            key={`${src}-${i}`}
            className="grid h-full shrink-0 place-items-center px-1 py-2"
            style={{ width: vertical ? "100%" : `${pagePercent}%`, height: vertical ? `${pagePercent}%` : "100%" }}
            aria-hidden={i !== index}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={`Page ${i + 1} of ${pages.length}`}
              loading={Math.abs(i - index) <= 1 ? "eager" : "lazy"}
              decoding="async"
              draggable={false}
              className="select-none rounded-[3px]"
              style={{
                ...fitStyle,
                filter: brightness !== 100 ? `brightness(${brightness}%)` : undefined,
                transform: zoom.active && i === index ? "scale(2)" : undefined,
                transformOrigin: zoom.active ? `${zoom.x}% ${zoom.y}%` : undefined,
                transition: "transform 220ms cubic-bezier(0.16,1,0.3,1)",
              }}
            />
          </div>
        ))}
      </div>

      {zoom.active && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setZoom({ active: false, x: 50, y: 50 });
          }}
          className="chrome-surface chrome-ink absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full px-3 py-1.5 text-[11.5px] font-semibold"
        >
          Reset zoom ({Math.round(200)}%)
        </button>
      )}
    </div>
  );
}
