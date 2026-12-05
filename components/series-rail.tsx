"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { IconChevronLeft, IconChevronRight } from "@/components/ui/icons";
import { IconButton, SectionHeading } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/reveal";

/** Horizontally scrolling shelf with keyboard + pointer affordances. */
export function SeriesRail({
  title,
  hint,
  icon,
  action,
  children,
  id,
}: {
  title: string;
  hint?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  id?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft <= 8,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8,
    });
  }, []);

  useEffect(() => {
    measure();
    const el = scroller.current;
    if (!el) return;
    el.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      ro.disconnect();
    };
  }, [measure]);

  const scrollBy = (dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.8), behavior: "smooth" });
  };

  return (
    <section aria-labelledby={id} className="mt-12">
      <div className="flex items-end justify-between gap-3">
        <SectionHeading title={title} hint={hint} icon={icon} id={id} />
        <div className="flex items-center gap-2 pb-4">
          {action}
          <div className="hidden gap-1 md:flex">
            <IconButton
              label="Scroll left"
              size="sm"
              variant="secondary"
              onClick={() => scrollBy(-1)}
              disabled={edges.start}
            >
              <IconChevronLeft size={16} />
            </IconButton>
            <IconButton
              label="Scroll right"
              size="sm"
              variant="secondary"
              onClick={() => scrollBy(1)}
              disabled={edges.end}
            >
              <IconChevronRight size={16} />
            </IconButton>
          </div>
        </div>
      </div>
      <Reveal className="relative">
        <div
          ref={scroller}
          tabIndex={0}
          role="group"
          aria-label={`${title} — scrollable list`}
          className={cn(
            "scrollbar-none stagger -mx-4 flex snap-x snap-mandatory scroll-pl-4 gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-pl-6 sm:px-6",
            "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
          )}
        >
          {children}
        </div>
        {/* Right-edge fade: signals “there is more” instead of a card that
            looks clipped by accident. */}
        {!edges.end && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-canvas to-transparent"
          />
        )}
      </Reveal>
    </section>
  );
}
