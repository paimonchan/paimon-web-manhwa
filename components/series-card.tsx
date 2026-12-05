"use client";

import Link from "next/link";
import { cn, compactNumber, relativeDate } from "@/lib/utils";
import { useLibrary } from "@/lib/library";
import { useToast, Badge } from "@/components/ui/primitives";
import { IconBookmark, IconCheck, IconEye, IconStar } from "@/components/ui/icons";
import type { SeriesSummary } from "@/lib/types";

type Variant = "grid" | "list" | "compact";

export function SeriesCard({
  series,
  variant = "grid",
  className,
  headingLevel = 3,
}: {
  series: SeriesSummary;
  variant?: Variant;
  className?: string;
  headingLevel?: 2 | 3;
}) {
  const { getProgress, isBookmarked, toggleBookmark, isRead } = useLibrary();
  const toast = useToast();
  const progress = getProgress(series.slug);
  const bookmarked = isBookmarked(series.slug);
  const finished = series.chapterCount > 0 && isRead(series.slug, series.latestChapter);
  const Heading = (headingLevel === 2 ? "h2" : "h3") as "h2" | "h3";

  function onBookmark(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleBookmark(series.slug);
    toast({
      title: added ? "Added to library" : "Removed from library",
      description: added ? series.title : undefined,
      action: added ? { label: "Open library", href: "/library" } : undefined,
    });
  }

  const bookmarkButton = (
    <button
      type="button"
      onClick={onBookmark}
      aria-pressed={bookmarked}
      aria-label={bookmarked ? `Remove ${series.title} from library` : `Add ${series.title} to library`}
      className={cn(
        "press grid h-9 w-9 place-items-center rounded-full border backdrop-blur-md",
        bookmarked
          ? "border-transparent bg-accent text-accent-ink"
          : "border-white/15 bg-black/50 text-white/90 hover:bg-black/70",
      )}
    >
      <IconBookmark size={16} filled={bookmarked} />
    </button>
  );

  if (variant === "compact") {
    return (
      <article className={cn("group relative", className)}>
        <Link
          href={`/series/${series.slug}`}
          className="flex items-center gap-3 rounded-xl p-2 hover:bg-elevated"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={series.cover}
            alt=""
            width={44}
            height={62}
            loading="lazy"
            className="shrink-0 rounded-md border border-line object-cover"
            style={{ width: 44, height: 62 }}
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-ink">{series.title}</span>
            <span className="mt-0.5 block truncate text-xs text-muted">
              {progress ? `Ch. ${progress.chapter} · ${progress.percent}%` : `${series.chapterCount} chapters`}
              {" · "}
              {relativeDate(series.updatedAt)}
            </span>
          </span>
          {finished && <IconCheck size={16} className="shrink-0 text-ok" />}
        </Link>
      </article>
    );
  }

  if (variant === "list") {
    return (
      <article className={cn("card group relative flex gap-4 p-3", className)}>
        <Link
          href={`/series/${series.slug}`}
          className="relative block shrink-0 overflow-hidden rounded-lg border border-line"
          style={{ width: 96, height: 136 }}
          tabIndex={-1}
          aria-hidden="true"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={series.cover}
            alt=""
            width={96}
            height={136}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start gap-3">
            <Heading className="min-w-0 flex-1 text-[15px] font-semibold leading-snug text-ink">
              <Link href={`/series/${series.slug}`} className="hover:text-accent-hover">
                {series.title}
              </Link>
            </Heading>
            <span className="shrink-0">{bookmarkButton}</span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Badge tone={series.status === "Ongoing" ? "ok" : series.status === "Hiatus" ? "warn" : "neutral"}>
              {series.status}
            </Badge>
            <Badge>{series.type}</Badge>
            <span className="inline-flex items-center gap-1 text-xs text-muted">
              <IconStar size={13} className="text-warn" /> {series.rating.toFixed(1)}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-muted">
              <IconEye size={13} /> {compactNumber(series.views)}
            </span>
          </div>
          <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted">
            {series.synopsis}
          </p>
          <div className="mt-auto flex flex-wrap items-center gap-3 pt-3 text-xs text-muted">
            <span>
              {series.chapterCount} chapters · latest{" "}
              <span className="text-ink">Ch. {series.latestChapter}</span>
            </span>
            <span>{relativeDate(series.updatedAt)}</span>
            <Link
              href={`/read/${series.slug}/${progress?.chapter ?? 1}`}
              className="press ml-auto inline-flex h-8 items-center rounded-lg bg-elevated px-3 font-medium text-ink hover:bg-surface"
            >
              {progress ? `Resume ch. ${progress.chapter}` : "Start reading"}
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={cn("group relative", className)}>
      <Link
        href={`/series/${series.slug}`}
        className="block rounded-[var(--r-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <div className="art-card" style={{ aspectRatio: "2 / 3" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={series.cover}
            alt={`${series.title} cover`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-[520ms] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.05]"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent px-3 pt-8 pb-3">
            <div className="flex items-center justify-between gap-2 text-white">
              <span className="truncate text-[12px] font-semibold">
                Ch. {series.latestChapter}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-white/80">
                <IconStar size={12} className="text-warn" />
                {series.rating.toFixed(1)}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-white/65">{relativeDate(series.updatedAt)}</p>
            {progress && (
              <div className="mt-1.5 flex items-center gap-2">
                <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
                  <span
                    className="block h-full rounded-full bg-accent"
                    style={{ width: `${Math.max(4, progress.percent)}%` }}
                  />
                </span>
                <span className="text-[10px] font-semibold tabular-nums text-white/80">
                  {progress.percent}%
                </span>
              </div>
            )}
          </div>
          <span className="absolute left-2 top-2">
            <Badge
              tone={series.status === "Ongoing" ? "ok" : series.status === "Hiatus" ? "warn" : "neutral"}
              className="backdrop-blur-md"
            >
              {series.status}
            </Badge>
          </span>
        </div>
        <Heading className="mt-2.5 line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink transition-colors duration-200 group-hover:text-accent-hover">
          {series.title}
        </Heading>
        <p className="mt-1 line-clamp-1 text-[11.5px] text-subtle">
          {series.tags.slice(0, 3).join(" · ")}
        </p>
      </Link>
      <div className="absolute right-2 top-2 opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100 max-md:opacity-100">
        {bookmarkButton}
      </div>
    </article>
  );
}

export function SeriesGrid({
  items,
  className,
  headingLevel = 3,
}: {
  items: SeriesSummary[];
  className?: string;
  headingLevel?: 2 | 3;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
        className,
      )}
    >
      {items.map((s) => (
        <SeriesCard key={s.slug} series={s} headingLevel={headingLevel} />
      ))}
    </div>
  );
}
