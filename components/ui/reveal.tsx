"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** How long to wait for the observer's first report before showing anyway. */
const FAILSAFE_MS = 900;

/**
 * Reveals its children the first time they scroll into view.
 *
 * Entrance animation is a progressive enhancement, never a gate on content:
 *  - no `IntersectionObserver` → content shows immediately;
 *  - an observer that never reports (background tab, prerender, a throttling
 *    engine) → a failsafe timer shows the content instead of leaving a blank
 *    page behind an `opacity: 0`;
 *  - no scripting at all → `@media (scripting: none)` in globals.css restores it;
 *  - `prefers-reduced-motion` → the animation is skipped entirely.
 *
 * Passing `stagger` cascades the entrance across direct children, so a grid can
 * be its own reveal element: <Reveal stagger className="grid …">{cards}</Reveal>
 */
export function Reveal({
  children,
  className,
  stagger = false,
  threshold = 0.12,
  as: Tag = "div",
  ...rest
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: boolean;
  threshold?: number;
  as?: "div" | "section";
} & React.HTMLAttributes<HTMLElement>) {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;

    if (typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }

    let reported = false;
    const io = new IntersectionObserver(
      (entries) => {
        reported = true;
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold },
    );
    io.observe(el);

    // Any report — intersecting or not — proves the observer is alive, so the
    // failsafe only ever fires when the platform gave us nothing at all.
    const failsafe = window.setTimeout(() => {
      if (!reported) setSeen(true);
    }, FAILSAFE_MS);

    return () => {
      io.disconnect();
      window.clearTimeout(failsafe);
    };
  }, [seen, threshold]);

  return (
    <Tag
      ref={ref as never}
      className={cn("reveal", stagger && "stagger", seen && "is-in", className)}
      {...rest}
    >
      {children}
    </Tag>
  );
}
