import type { BrowseQuery, SeriesSummary, SortKey } from "@/lib/types";

/** Tiny classname joiner — avoids pulling in `clsx` for a 6-line job. */
export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

/** 1_234_567 → "1.2M" */
export function compactNumber(n: number): string {
  if (!Number.isFinite(n)) return "0";
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(Math.round(n));
}

export function fullNumber(n: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(n));
}

const DAY = 86_400_000;

export function relativeDate(iso: string, now = Date.now()): string {
  const t = new Date(`${iso}T00:00:00Z`).getTime();
  if (!Number.isFinite(t)) return iso;
  const days = Math.round((now - t) / DAY);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) {
    const w = Math.round(days / 7);
    return `${w} week${w === 1 ? "" : "s"} ago`;
  }
  if (days < 365) {
    const m = Math.round(days / 30);
    return `${m} month${m === 1 ? "" : "s"} ago`;
  }
  const y = Math.round(days / 365);
  return `${y} year${y === 1 ? "" : "s"} ago`;
}

export function shortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function chapterLabel(n: number): string {
  return `Chapter ${n}`;
}

/** ~55 pages a minute is a reasonable long-strip estimate for manhwa. */
export function readingTime(pages: number): string {
  const minutes = Math.max(1, Math.round(pages / 12));
  if (minutes < 60) return `${minutes} min read`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function percent(a: number, b: number): number {
  if (!b) return 0;
  return clamp(Math.round((a / b) * 100), 0, 100);
}

/** Reading-progress key: one entry per series (mirrors the library store). */
export function progressKey(slug: string, chapter: number): string {
  return `${slug}:${chapter}`;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/* --- browse filtering (pure, so client controls can reuse it) ------------- */

/** Loose shape so both `SeriesSummary` and the trimmed `SearchDoc` can be searched. */
export interface Searchable {
  title: string;
  altTitles?: string[];
  author?: string;
  artist?: string;
  tags?: string[];
  synopsis?: string;
}

export function matchesSearch(s: Searchable, q: string): boolean {
  if (!q) return true;
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [s.title, ...(s.altTitles ?? []), s.author, s.artist, ...(s.tags ?? []), s.synopsis]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  // Every whitespace-separated token must appear somewhere (AND semantics).
  return needle.split(/\s+/).every((token) => haystack.includes(token));
}

export function sortSeries(list: SeriesSummary[], sort: SortKey): SeriesSummary[] {
  const out = [...list];
  switch (sort) {
    case "popular":
      return out.sort((a, b) => b.views - a.views);
    case "rating":
      return out.sort((a, b) => b.rating - a.rating || b.votes - a.votes);
    case "bookmarks":
      return out.sort((a, b) => b.bookmarks - a.bookmarks);
    case "title":
      return out.sort((a, b) => a.title.localeCompare(b.title));
    case "year":
      return out.sort((a, b) => b.year - a.year || b.rating - a.rating);
    case "latest":
    default:
      return out.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  }
}

export function filterSeries(list: SeriesSummary[], query: BrowseQuery): SeriesSummary[] {
  const filtered = list.filter((s) => {
    if (!matchesSearch(s, query.q)) return false;
    if (query.tags.length && !query.tags.every((t) => s.tags.includes(t))) return false;
    if (query.types.length && !query.types.includes(s.type)) return false;
    if (query.statuses.length && !query.statuses.includes(s.status)) return false;
    if (query.year && s.year !== query.year) return false;
    if (query.minRating && s.rating < query.minRating) return false;
    return true;
  });
  return sortSeries(filtered, query.sort);
}

export function browseQueryToParams(query: BrowseQuery): URLSearchParams {
  const p = new URLSearchParams();
  if (query.q) p.set("q", query.q);
  if (query.tags.length) p.set("tags", query.tags.join(","));
  if (query.types.length) p.set("type", query.types.join(","));
  if (query.statuses.length) p.set("status", query.statuses.join(","));
  if (query.year) p.set("year", String(query.year));
  if (query.minRating) p.set("rating", String(query.minRating));
  if (query.sort !== "latest") p.set("sort", query.sort);
  if (query.view !== "grid") p.set("view", query.view);
  return p;
}

export function countActiveFilters(query: BrowseQuery): number {
  return (
    query.tags.length +
    query.types.length +
    query.statuses.length +
    (query.year ? 1 : 0) +
    (query.minRating ? 1 : 0)
  );
}
