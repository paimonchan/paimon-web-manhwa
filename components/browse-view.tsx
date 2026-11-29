"use client";

import { useEffect, useMemo, useState } from "react";
import { cn, browseQueryToParams, countActiveFilters, filterSeries } from "@/lib/utils";
import {
  SORT_LABELS,
  type BrowseQuery,
  type SeriesSummary,
  type SeriesStatus,
  type SeriesType,
  type SortKey,
} from "@/lib/types";
import type { Facets } from "@/lib/data";
import { SeriesCard } from "@/components/series-card";
import {
  Badge,
  Button,
  Chip,
  EmptyState,
  IconButton,
  Segmented,
  Sheet,
  Slider,
} from "@/components/ui/primitives";
import {
  IconCompass,
  IconFilter,
  IconGrid,
  IconList,
  IconRows,
  IconSearch,
  IconTrash,
  IconX,
} from "@/components/ui/icons";

const DEFAULT_VIEW = "grid" as const;

export function BrowseView({
  series,
  facets,
  initial,
}: {
  series: SeriesSummary[];
  facets: Facets;
  initial: BrowseQuery;
}) {
  const [query, setQuery] = useState<BrowseQuery>(initial);
  const [tagLimit, setTagLimit] = useState(16);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [term, setTerm] = useState(initial.q);

  const results = useMemo(() => filterSeries(series, query), [series, query]);
  const activeCount = countActiveFilters(query);

  // Debounce the search box into the query object.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setQuery((prev) => (prev.q === term ? prev : { ...prev, q: term }));
    }, 160);
    return () => window.clearTimeout(t);
  }, [term]);

  // Keep the URL shareable without a server round trip.
  useEffect(() => {
    const params = browseQueryToParams(query);
    const search = params.toString();
    const url = `${window.location.pathname}${search ? `?${search}` : ""}`;
    window.history.replaceState(null, "", url);
  }, [query]);

  const patch = (p: Partial<BrowseQuery>) => setQuery((prev) => ({ ...prev, ...p }));

  const toggleFrom = <T extends string>(list: T[], value: T): T[] =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  const reset = () => {
    setTerm("");
    setQuery({ ...initial, q: "", tags: [], types: [], statuses: [], year: null, minRating: null });
  };

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">Genre</p>
        <ul className="flex flex-wrap gap-1.5">
          {(tagLimit >= facets.tags.length ? facets.tags : facets.tags.slice(0, tagLimit)).map((t) => (
            <li key={t.name}>
              <Chip
                active={query.tags.includes(t.name)}
                count={t.count}
                onClick={() => patch({ tags: toggleFrom(query.tags, t.name) })}
              >
                {t.name}
              </Chip>
            </li>
          ))}
        </ul>
        {facets.tags.length > 16 && (
          <button
            type="button"
            onClick={() => setTagLimit(tagLimit >= facets.tags.length ? 16 : facets.tags.length)}
            className="mt-2 text-xs font-medium text-accent-hover hover:underline"
          >
            {tagLimit >= facets.tags.length
              ? "Show fewer genres"
              : `Show all ${facets.tags.length} genres`}
          </button>
        )}
      </div>

      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">Type</p>
        <ul className="flex flex-wrap gap-1.5">
          {facets.types.map((t) => (
            <li key={t.name}>
              <Chip
                active={query.types.includes(t.name as SeriesType)}
                count={t.count}
                onClick={() => patch({ types: toggleFrom(query.types, t.name as SeriesType) })}
              >
                {t.name}
              </Chip>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">Status</p>
        <ul className="flex flex-wrap gap-1.5">
          {facets.statuses.map((s) => (
            <li key={s.name}>
              <Chip
                active={query.statuses.includes(s.name as SeriesStatus)}
                count={s.count}
                onClick={() =>
                  patch({ statuses: toggleFrom(query.statuses, s.name as SeriesStatus) })
                }
              >
                {s.name}
              </Chip>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <label className="block">
          <span className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-subtle">
            Release year
          </span>
          <select
            value={query.year ?? ""}
            onChange={(e) => patch({ year: e.target.value ? Number(e.target.value) : null })}
            className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <option value="">Any year</option>
            {facets.years.map((y) => (
              <option key={y.name} value={y.name}>
                {y.name} ({y.count})
              </option>
            ))}
          </select>
        </label>
      </div>

      <Slider
        label="Minimum rating"
        min={0}
        max={5}
        step={0.5}
        value={query.minRating ?? 0}
        display={query.minRating ? `${query.minRating.toFixed(1)}+` : "Any"}
        onChange={(v) => patch({ minRating: v > 0 ? v : null })}
      />

      <div className="flex gap-2 border-t border-line pt-4">
        <Button variant="outline" size="sm" onClick={reset} disabled={!activeCount && !query.q}>
          <IconTrash size={14} />
          Reset filters
        </Button>
      </div>
    </div>
  );

  const activeChips = [
    ...query.tags.map((t) => ({ key: `tag:${t}`, label: t, clear: () => patch({ tags: toggleFrom(query.tags, t) }) })),
    ...query.types.map((t) => ({ key: `type:${t}`, label: t, clear: () => patch({ types: toggleFrom(query.types, t) }) })),
    ...query.statuses.map((s) => ({ key: `status:${s}`, label: s, clear: () => patch({ statuses: toggleFrom(query.statuses, s) }) })),
    ...(query.year
      ? [{ key: `year:${query.year}`, label: String(query.year), clear: () => patch({ year: null }) }]
      : []),
    ...(query.minRating
      ? [
          {
            key: `rating:${query.minRating}`,
            label: `${query.minRating.toFixed(1)}+ rating`,
            clear: () => patch({ minRating: null }),
          },
        ]
      : []),
  ];

  return (
    <div className="lg:flex lg:gap-8">
      <aside className="hidden w-[264px] shrink-0 lg:block" aria-label="Filters">
        <div className="scroll-mt-header sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto pr-1 pb-6 scrollbar-slim">
          {filterPanel}
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <IconSearch
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle"
            />
            <input
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Search title, author, or tag…"
              aria-label="Search the catalogue"
              className="h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-10 text-sm text-ink outline-none placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            {term && (
              <span className="absolute right-1.5 top-1/2 -translate-y-1/2">
                <IconButton label="Clear search" size="sm" onClick={() => setTerm("")}>
                  <IconX size={15} />
                </IconButton>
              </span>
            )}
          </div>

          <Button
            variant="secondary"
            size="md"
            className="lg:hidden"
            onClick={() => setFiltersOpen(true)}
          >
            <IconFilter size={16} />
            Filters
            {activeCount > 0 && (
              <span className="ml-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold text-accent-ink">
                {activeCount}
              </span>
            )}
          </Button>

          <label className="sr-only" htmlFor="sort">
            Sort results
          </label>
          <select
            id="sort"
            value={query.sort}
            onChange={(e) => patch({ sort: e.target.value as SortKey })}
            className="h-11 rounded-xl border border-line bg-surface px-3 text-sm text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
              <option key={k} value={k}>
                {SORT_LABELS[k]}
              </option>
            ))}
          </select>

          <Segmented
            label="Layout"
            value={query.view}
            onChange={(view) => patch({ view })}
            options={[
              { value: "grid", label: "", icon: <IconGrid size={16} />, hint: "Grid" },
              { value: "list", label: "", icon: <IconRows size={16} />, hint: "Cards" },
              { value: "compact", label: "", icon: <IconList size={16} />, hint: "Compact" },
            ]}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <p className="text-[13px] text-muted" aria-live="polite">
            <span className="font-semibold text-ink tabular-nums">{results.length}</span>{" "}
            {results.length === 1 ? "series" : "series"}
            {query.q ? ` matching “${query.q}”` : ""}
          </p>
          {activeChips.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={c.clear}
              className="press inline-flex h-7 items-center gap-1 rounded-full border border-line bg-surface px-2.5 text-[12px] text-muted hover:text-ink"
            >
              {c.label}
              <IconX size={12} />
            </button>
          ))}
          {activeChips.length > 0 && (
            <button
              type="button"
              onClick={reset}
              className="text-[12px] font-medium text-accent-hover hover:underline"
            >
              Clear all
            </button>
          )}
        </div>

        <div className="mt-5">
          {results.length === 0 ? (
            <EmptyState
              icon={<IconCompass size={26} />}
              title="No series match those filters"
              description="Try removing a genre, widening the rating, or searching a different spelling — search also matches Korean alt titles and author names."
              action={
                <Button variant="secondary" size="sm" onClick={reset}>
                  Reset filters
                </Button>
              }
            />
          ) : query.view === "grid" ? (
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 xl:grid-cols-4">
              {results.map((s) => (
                <SeriesCard key={s.slug} series={s} />
              ))}
            </div>
          ) : query.view === "list" ? (
            <div className="grid gap-3 xl:grid-cols-2">
              {results.map((s) => (
                <SeriesCard key={s.slug} series={s} variant="list" />
              ))}
            </div>
          ) : (
            <ul className="card divide-y divide-[var(--line)] overflow-hidden">
              {results.map((s) => (
                <li key={s.slug}>
                  <SeriesCard series={s} variant="compact" />
                </li>
              ))}
            </ul>
          )}
        </div>

        {results.length > 0 && (
          <p className="mt-6 text-center text-xs text-subtle">
            Showing all {results.length} matching series · sorting by{" "}
            <span className="text-muted">{SORT_LABELS[query.sort]}</span>
          </p>
        )}
      </div>

      <Sheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filters"
        description={`${results.length} series match`}
        side="bottom"
      >
        {filterPanel}
        <div className="sticky bottom-0 mt-4 border-t border-line bg-canvas pt-4">
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => setFiltersOpen(false)}
          >
            Show {results.length} results
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

export function BrowseHeader({ total, tags }: { total: number; tags: string[] }) {
  return (
    <div className="mt-6 mb-6">
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Browse</h1>
      <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-muted">
        {total} series in the demo catalogue. Filters combine with AND, the search box matches titles,
        alt titles, authors and tags, and the URL always reflects what you see — copy it to share.
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {tags.slice(0, 6).map((t) => (
          <Badge key={t}>{t}</Badge>
        ))}
      </div>
    </div>
  );
}

export { DEFAULT_VIEW };
