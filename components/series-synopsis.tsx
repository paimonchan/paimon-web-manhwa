"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Clamped synopsis with an explicit expand toggle (never truncates silently). */
export function SeriesSynopsis({ text, className }: { text: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 260;

  return (
    <div className={className}>
      <p
        id="series-synopsis"
        className={cn(
          "text-[13.5px] leading-relaxed text-muted",
          long && !open && "line-clamp-4",
        )}
      >
        {text}
      </p>
      {long && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="series-synopsis"
          className="mt-2 text-[13px] font-semibold text-accent-hover hover:underline"
        >
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
