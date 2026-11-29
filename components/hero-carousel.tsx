"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useLibrary } from "@/lib/library";
import { useToast, Badge, Button, IconButton } from "@/components/ui/primitives";
import {
  IconBookmark,
  IconChevronLeft,
  IconChevronRight,
  IconPlay,
  IconStar,
} from "@/components/ui/icons";
import type { SeriesSummary } from "@/lib/types";

/**
 * Featured shelf. Autoplay stops on hover, focus, tab-away, and under
 * `prefers-reduced-motion`; touch devices can swipe.
 */
export function HeroCarousel({ items }: { items: SeriesSummary[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStart = useRef<number | null>(null);
  const { isBookmarked, toggleBookmark, getProgress } = useLibrary();
  const toast = useToast();
  const count = items.length;

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);

  useEffect(() => {
    if (paused || count < 2) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const t = window.setInterval(() => setIndex((i) => (i + 1) % count), 8000);
    return () => window.clearInterval(t);
  }, [paused, count]);

  if (!count) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured series"
      className="relative mt-4 overflow-hidden rounded-2xl border border-line bg-surface"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStart.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStart.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStart.current;
        if (Math.abs(dx) > 48) go(index + (dx < 0 ? 1 : -1));
        touchStart.current = null;
      }}
    >
      {items.map((s, i) => {
        const active = i === index;
        const progress = getProgress(s.slug);
        const bookmarked = isBookmarked(s.slug);
        return (
          <article
            key={s.slug}
            aria-hidden={!active}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            className={cn(
              "transition-opacity duration-500",
              active ? "opacity-100" : "pointer-events-none absolute inset-0 opacity-0",
            )}
          >
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={s.banner}
                alt=""
                className="h-[230px] w-full object-cover sm:h-[320px] lg:h-[360px]"
                loading={i === 0 ? "eager" : "lazy"}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/85 to-canvas/15" />
              <div className="absolute inset-x-0 bottom-0 flex items-end gap-8 p-4 pb-11 sm:p-7 sm:pb-12 lg:p-9 lg:pb-10">
                <div className="flex min-w-0 flex-1 flex-col gap-2.5 lg:max-w-[60%]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="accent">Featured</Badge>
                    <Badge>{s.type}</Badge>
                    <Badge tone={s.status === "Ongoing" ? "ok" : "neutral"}>{s.status}</Badge>
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-muted">
                      <IconStar size={13} className="text-warn" />
                      {s.rating.toFixed(1)} · {s.chapterCount} chapters
                    </span>
                  </div>

                  <h2 className="text-[22px] font-bold leading-tight tracking-tight text-ink sm:text-3xl lg:text-[34px]">
                    <Link href={`/series/${s.slug}`} className="hover:text-accent-hover">
                      {s.title}
                    </Link>
                  </h2>

                  <p className="line-clamp-2 max-w-2xl text-[13px] leading-relaxed text-muted sm:text-sm lg:line-clamp-3">
                    {s.synopsis}
                  </p>

                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <Button
                      href={`/read/${s.slug}/${progress?.chapter ?? s.latestChapter}`}
                      variant="primary"
                      size="md"
                    >
                      <IconPlay size={16} />
                      {progress ? `Resume ch. ${progress.chapter}` : `Read ch. ${s.latestChapter}`}
                    </Button>
                    <Button href={`/series/${s.slug}`} variant="secondary" size="md">
                      Series page
                    </Button>
                    <IconButton
                      label={bookmarked ? "Remove from library" : "Add to library"}
                      aria-pressed={bookmarked}
                      variant={bookmarked ? "primary" : "outline"}
                      onClick={() => {
                        const added = toggleBookmark(s.slug);
                        toast({
                          title: added ? "Added to library" : "Removed from library",
                          description: added ? s.title : undefined,
                          action: added ? { label: "Open library", href: "/library" } : undefined,
                        });
                      }}
                    >
                      <IconBookmark size={17} filled={bookmarked} />
                    </IconButton>
                  </div>
                </div>

                {/* Key visual — fills the dead half of the banner and gives the
                    slide something to look at besides type. */}
                <div className="hidden shrink-0 lg:block">
                  <div className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute -inset-6 rounded-3xl bg-accent/25 blur-3xl"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={s.cover}
                      alt=""
                      width={190}
                      height={285}
                      loading={i === 0 ? "eager" : "lazy"}
                      className="relative w-[178px] rounded-2xl border border-white/10 object-cover shadow-pop"
                      style={{ aspectRatio: "2 / 3" }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </article>
        );
      })}

      {/* controls read as one unit, bottom-right */}
      <div className="absolute bottom-3 right-3 flex items-center gap-2 sm:bottom-4 sm:right-5">
        <ul className="flex items-center">
          {items.map((s, i) => (
            <li key={s.slug}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-label={`Show slide ${i + 1} of ${count}: ${s.title}`}
                aria-current={i === index}
                className="grid h-7 w-6 place-items-center"
              >
                <span
                  className={cn(
                    "block h-[7px] rounded-full transition-all",
                    i === index ? "w-5 bg-accent" : "w-[7px] bg-white/45 hover:bg-white/80",
                  )}
                />
              </button>
            </li>
          ))}
        </ul>
        <IconButton
          label="Previous featured series"
          variant="outline"
          size="sm"
          className="border-white/20 bg-black/45 text-white hover:bg-black/70"
          onClick={() => go(index - 1)}
        >
          <IconChevronLeft size={16} />
        </IconButton>
        <IconButton
          label="Next featured series"
          variant="outline"
          size="sm"
          className="border-white/20 bg-black/45 text-white hover:bg-black/70"
          onClick={() => go(index + 1)}
        >
          <IconChevronRight size={16} />
        </IconButton>
      </div>
    </section>
  );
}
