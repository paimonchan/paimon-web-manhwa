"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Reveals its children the first time they scroll into view.
 *
 * Progressive enhancement, not a gate: the `.reveal` rule leaves content hidden
 * only while scripting is available to unhide it (`@media (scripting: none)`
 * restores it, and `prefers-reduced-motion` skips the animation entirely).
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
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold },
    );
    io.observe(el);
    return () => io.disconnect();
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
