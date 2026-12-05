"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { useLibrary } from "@/lib/library";
import { Button, ProgressBar, SectionHeading } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/reveal";
import { IconArrowRight, IconPlay } from "@/components/ui/icons";
import type { SeriesSummary } from "@/lib/types";

/**
 * "Pick up where you left off" shelf. Ordering follows the library's own
 * history, not the catalogue, so the newest read is always first.
 */
export function ContinueReading({
  items,
  limit = 8,
  className,
  title,
}: {
  items: SeriesSummary[];
  limit?: number;
  className?: string;
  /** When set, the shelf renders its own (section) heading. */
  title?: string;
}) {
  const { progress, ready } = useLibrary();
  const bySlug = new Map(items.map((s) => [s.slug, s]));

  const rows = Object.values(progress)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, limit)
    .map((p) => ({ progress: p, series: bySlug.get(p.slug) }))
    .filter((r): r is { progress: typeof r.progress; series: SeriesSummary } => Boolean(r.series));

  // Render nothing until storage is read — avoids a one-frame empty flash.
  if (!ready || !rows.length) return null;

  return (
    <Reveal as="section" className={cn("mt-12", className)}>
      {title && <SectionHeading title={title} hint="Synced to this browser's reading progress" />}
      <ul className="stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map(({ series, progress: p }) => (
        <li key={series.slug} className="card group relative flex gap-3 p-3">
          <Link
            href={`/series/${series.slug}`}
            className="block shrink-0 overflow-hidden rounded-lg border border-line"
            style={{ width: 58, height: 84 }}
            tabIndex={-1}
            aria-hidden="true"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={series.cover}
              alt=""
              width={58}
              height={84}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <Link
              href={`/series/${series.slug}`}
              className="line-clamp-1 text-sm font-semibold text-ink hover:text-accent-hover"
            >
              {series.title}
            </Link>
            <p className="mt-0.5 text-xs text-muted">
              Ch. {p.chapter}
              {p.percent > 0 ? ` · page ${p.page + 1}` : " · just opened"}
            </p>
            <div className="mt-2">
              <ProgressBar value={p.percent} className="h-1.5" />
              <p className="mt-1 text-[11px] tabular-nums text-subtle">
                {p.percent > 0 ? `${p.percent}% of this chapter` : "Not scrolled into yet"}
              </p>
            </div>
            <Button
              href={`/read/${series.slug}/${p.chapter}${p.page > 0 ? `?p=${p.page}` : ""}`}
              size="sm"
              variant="primary"
              className="mt-2.5 self-start"
            >
              <IconPlay size={14} />
              Resume
            </Button>
          </div>
        </li>
      ))}
      </ul>
    </Reveal>
  );
}

/** Small "continue reading" strip used at the top of the library page. */
export function ContinueBanner({ items }: { items: SeriesSummary[] }) {
  const { progress, ready } = useLibrary();
  const latest = Object.values(progress).sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const series = latest ? items.find((s) => s.slug === latest.slug) : undefined;
  if (!ready || !latest || !series) return null;

  return (
    <Link
      href={`/read/${series.slug}/${latest.chapter}${latest.page > 0 ? `?p=${latest.page}` : ""}`}
      className="card press flex items-center gap-4 p-3 hover:border-line-strong"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={series.cover}
        alt=""
        width={48}
        height={68}
        loading="lazy"
        className="rounded-lg border border-line object-cover"
        style={{ width: 48, height: 68 }}
      />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-accent-hover">
          Continue reading
        </p>
        <p className="mt-0.5 truncate text-sm font-semibold text-ink">{series.title}</p>
        <p className="text-xs text-muted">
          Chapter {latest.chapter} · {latest.percent}% in
        </p>
      </div>
      <IconArrowRight size={18} className="shrink-0 text-muted" />
    </Link>
  );
}
