"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { cn, relativeDate } from "@/lib/utils";
import { useLibrary } from "@/lib/library";
import { ContinueBanner } from "@/components/continue-reading";
import { SeriesCard } from "@/components/series-card";
import {
  Badge,
  Button,
  EmptyState,
  IconButton,
  ProgressBar,
  Segmented,
  useToast,
} from "@/components/ui/primitives";
import {
  IconBookmark,
  IconCheck,
  IconClock,
  IconLibrary,
  IconTrash,
} from "@/components/ui/icons";
import type { SeriesSummary } from "@/lib/types";

type Tab = "bookmarks" | "reading" | "history" | "finished";

export function LibraryView({ items }: { items: SeriesSummary[] }) {
  const {
    ready,
    bookmarks,
    progress,
    history,
    readChapters,
    clearHistory,
    clearProgress,
    toggleBookmark,
  } = useLibrary();
  const [tab, setTab] = useState<Tab>("bookmarks");
  const toast = useToast();

  const bySlug = useMemo(() => new Map(items.map((s) => [s.slug, s])), [items]);

  const bookmarkSeries = useMemo(
    () => bookmarks.map((slug) => bySlug.get(slug)).filter(Boolean) as SeriesSummary[],
    [bookmarks, bySlug],
  );

  const reading = useMemo(
    () =>
      Object.values(progress)
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .map((p) => ({ p, s: bySlug.get(p.slug) }))
        .filter((r): r is { p: typeof r.p; s: SeriesSummary } => Boolean(r.s)),
    [progress, bySlug],
  );

  const finished = useMemo(
    () =>
      (Object.keys(readChapters) as string[])
        .map((slug) => bySlug.get(slug))
        .filter((s): s is SeriesSummary => Boolean(s))
        .filter((s) => (readChapters[s.slug]?.length ?? 0) >= s.chapterCount),
    [readChapters, bySlug],
  );

  const historyRows = useMemo(
    () =>
      history
        .map((h) => ({ h, s: bySlug.get(h.slug) }))
        .filter((r): r is { h: typeof r.h; s: SeriesSummary } => Boolean(r.s))
        .slice(0, 40),
    [history, bySlug],
  );

  const totalRead = Object.values(readChapters).reduce((n, list) => n + list.length, 0);

  if (!ready) {
    return <div className="card h-40 animate-pulse-soft" aria-hidden="true" />;
  }

  const emptyOut = !bookmarkSeries.length && !reading.length && !historyRows.length;

  if (emptyOut) {
    return (
      <EmptyState
        icon={<IconLibrary size={26} />}
        title="Your library is empty"
        description="Bookmark a series from any cover or the series page and it lands here, together with your reading progress and history."
        action={
          <Button href="/browse" variant="primary" size="sm">
            Browse the catalogue
          </Button>
        }
      />
    );
  }

  const tabs: { value: Tab; label: string; count: number }[] = [
    { value: "bookmarks", label: "Bookmarks", count: bookmarkSeries.length },
    { value: "reading", label: "Reading", count: reading.length },
    { value: "history", label: "History", count: historyRows.length },
    { value: "finished", label: "Finished", count: finished.length },
  ];

  return (
    <div className="space-y-6">
      <ContinueBanner items={items} />

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Bookmarked", value: bookmarkSeries.length },
          { label: "In progress", value: reading.length },
          { label: "Chapters read", value: totalRead },
          { label: "Series finished", value: finished.length },
        ].map((s) => (
          <div key={s.label} className="card px-3.5 py-3">
            <dt className="text-[11.5px] text-muted">{s.label}</dt>
            <dd className="mt-0.5 text-xl font-bold tabular-nums text-ink">{s.value}</dd>
          </div>
        ))}
      </dl>

      <Segmented
        label="Library section"
        value={tab}
        onChange={setTab}
        options={tabs.map((t) => ({
          value: t.value,
          label: `${t.label} (${t.count})`,
        }))}
      />

      {tab === "bookmarks" &&
        (bookmarkSeries.length ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {bookmarkSeries.map((s) => (
              <SeriesCard key={s.slug} series={s} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<IconBookmark size={24} />}
            title="No bookmarks yet"
            description="Tap the bookmark icon on any cover to follow a series."
          />
        ))}

      {tab === "reading" &&
        (reading.length ? (
          <ul className="grid gap-3 lg:grid-cols-2">
            {reading.map(({ s, p }) => (
              <li key={s.slug} className="card flex gap-3 p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.cover}
                  alt=""
                  width={56}
                  height={80}
                  loading="lazy"
                  className="shrink-0 rounded-lg border border-line object-cover"
                  style={{ width: 56, height: 80 }}
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link
                    href={`/series/${s.slug}`}
                    className="line-clamp-1 text-sm font-semibold text-ink hover:text-accent-hover"
                  >
                    {s.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted">
                    Chapter {p.chapter} of {s.chapterCount} · page {p.page + 1} ·{" "}
                    {relativeDate(new Date(p.updatedAt).toISOString().slice(0, 10))}
                  </p>
                  <div className="mt-2">
                    <ProgressBar value={p.percent} />
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <Button
                      href={`/read/${s.slug}/${p.chapter}${p.page > 0 ? `?p=${p.page}` : ""}`}
                      variant="primary"
                      size="sm"
                    >
                      Resume
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        clearProgress(s.slug);
                        toast({ title: "Removed from reading list", description: s.title });
                      }}
                    >
                      <IconTrash size={14} />
                      Forget
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<IconClock size={24} />}
            title="Nothing in progress"
            description="Open a chapter and your position is saved automatically — you can leave mid-scroll and pick it up here."
          />
        ))}

      {tab === "history" &&
        (historyRows.length ? (
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <p className="text-[13px] text-muted">
                Last {historyRows.length} chapters you opened, newest first
              </p>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  clearHistory();
                  toast({ title: "History cleared" });
                }}
              >
                <IconTrash size={14} />
                Clear history
              </Button>
            </div>
            <ul className="divide-y divide-[var(--line)]">
              {historyRows.map(({ s, h }) => (
                <li key={`${h.slug}-${h.chapter}-${h.at}`} className="flex items-center gap-3 px-3 py-2.5 sm:px-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={s.cover}
                    alt=""
                    width={34}
                    height={48}
                    loading="lazy"
                    className="shrink-0 rounded-md border border-line object-cover"
                    style={{ width: 34, height: 48 }}
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/series/${s.slug}`}
                      className="line-clamp-1 text-[13.5px] font-medium text-ink hover:text-accent-hover"
                    >
                      {s.title}
                    </Link>
                    <p className="text-[11.5px] text-subtle">
                      Chapter {h.chapter} · {new Date(h.at).toLocaleString()}
                    </p>
                  </div>
                  <Link
                    href={`/read/${s.slug}/${h.chapter}`}
                    className="press inline-flex h-8 shrink-0 items-center rounded-lg bg-elevated px-3 text-[12.5px] font-medium text-ink"
                  >
                    Re-read
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <EmptyState
            icon={<IconClock size={24} />}
            title="No history yet"
            description="Chapters you open show up here, so you can jump back into one you closed by accident."
          />
        ))}

      {tab === "finished" &&
        (finished.length ? (
          <ul className="grid gap-3 lg:grid-cols-2">
            {finished.map((s) => (
              <li key={s.slug} className="card flex items-center gap-3 p-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ok/15 text-ok">
                  <IconCheck size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/series/${s.slug}`}
                    className="line-clamp-1 text-sm font-semibold text-ink hover:text-accent-hover"
                  >
                    {s.title}
                  </Link>
                  <p className="text-[11.5px] text-subtle">
                    All {s.chapterCount} chapters marked read
                  </p>
                </div>
                <Badge tone="ok">{s.status}</Badge>
                <IconButton
                  label={`Remove ${s.title} from library`}
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (bookmarks.includes(s.slug)) toggleBookmark(s.slug);
                    clearProgress(s.slug);
                    toast({ title: "Cleared", description: s.title });
                  }}
                >
                  <IconTrash size={15} />
                </IconButton>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<IconCheck size={24} />}
            title="Nothing finished yet"
            description="Mark chapters read from the chapter list, or just reach the end of a chapter in the reader."
          />
        ))}

      {bookmarkSeries.length > 0 && tab === "bookmarks" && (
        <p className={cn("text-center text-xs text-subtle")}>
          {bookmarkSeries.length} bookmarked series · stored locally
        </p>
      )}
    </div>
  );
}
