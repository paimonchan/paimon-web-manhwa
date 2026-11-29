/**
 * Server-side catalogue access. Only import this from server components —
 * it pulls the whole JSON payload (chapters included).
 */
import catalogJson from "@/data/catalog.json";
import type { Catalog, Chapter, SearchDoc, Series, SeriesSummary, SortKey, BrowseQuery } from "@/lib/types";

const catalog = catalogJson as unknown as Catalog;

function toSummary(s: Series): SeriesSummary {
  const chapters = [...s.chapters].sort((a, b) => a.number - b.number);
  const latest = chapters[chapters.length - 1];
  const { chapters: _drop, ...rest } = s;
  return {
    ...rest,
    chapterCount: chapters.length,
    latestChapter: latest?.number ?? 0,
    pageCount: chapters.reduce((n, c) => n + c.pages.length, 0),
  };
}

export const allSeries: SeriesSummary[] = catalog.series
  .map(toSummary)
  .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

export const catalogMeta = { generatedAt: catalog.generatedAt, count: catalog.series.length };

export function getSummaries(): SeriesSummary[] {
  return allSeries;
}

export function getSummary(slug: string): SeriesSummary | undefined {
  return allSeries.find((s) => s.slug === slug);
}

export function getSeries(slug: string): Series | undefined {
  const s = catalog.series.find((x) => x.slug === slug);
  if (!s) return undefined;
  return { ...s, chapters: [...s.chapters].sort((a, b) => a.number - b.number) };
}

export function getChapter(slug: string, number: number): Chapter | undefined {
  return getSeries(slug)?.chapters.find((c) => c.number === number);
}

export function getSlugs(): string[] {
  return catalog.series.map((s) => s.slug);
}

/** Compact payload for client-side search (no synopsis, no chapters). */
export function getSearchDocs(): SearchDoc[] {
  return allSeries.map((s) => ({
    slug: s.slug,
    title: s.title,
    altTitles: s.altTitles,
    author: s.author,
    tags: s.tags,
    cover: s.cover,
    hue: s.hue,
    type: s.type,
    status: s.status,
    latestChapter: s.latestChapter,
    updatedAt: s.updatedAt,
  }));
}

export function getFeatured(limit = 4): SeriesSummary[] {
  return allSeries.filter((s) => s.featured).slice(0, limit);
}

export function getTrending(limit = 12): SeriesSummary[] {
  return [...allSeries].sort((a, b) => b.views - a.views).slice(0, limit);
}

export function getTopRated(limit = 12): SeriesSummary[] {
  return [...allSeries].sort((a, b) => b.rating - a.rating).slice(0, limit);
}

export function getLatestUpdates(limit = 12): SeriesSummary[] {
  return [...allSeries]
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
    .slice(0, limit);
}

export interface Facets {
  tags: { name: string; count: number }[];
  types: { name: string; count: number }[];
  statuses: { name: string; count: number }[];
  years: { name: string; count: number }[];
  maxRating: number;
}

export function getFacets(): Facets {
  const tags = new Map<string, number>();
  const types = new Map<string, number>();
  const statuses = new Map<string, number>();
  const years = new Map<string, number>();

  for (const s of allSeries) {
    for (const t of s.tags) tags.set(t, (tags.get(t) ?? 0) + 1);
    types.set(s.type, (types.get(s.type) ?? 0) + 1);
    statuses.set(s.status, (statuses.get(s.status) ?? 0) + 1);
    years.set(String(s.year), (years.get(String(s.year)) ?? 0) + 1);
  }

  const toSorted = (m: Map<string, number>) =>
    [...m.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return {
    tags: toSorted(tags),
    types: toSorted(types),
    statuses: toSorted(statuses),
    years: toSorted(years).sort((a, b) => Number(b.name) - Number(a.name)),
    maxRating: 5,
  };
}

export function parseBrowseQuery(params: Record<string, string | string[] | undefined>): BrowseQuery {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const list = (v: string | string[] | undefined) =>
    (Array.isArray(v) ? v.join(",") : (v ?? ""))
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);

  const sort = one(params.sort) as SortKey;
  const view = one(params.view);
  const rating = Number(one(params.rating));

  return {
    q: one(params.q),
    tags: list(params.tags),
    types: list(params.type) as BrowseQuery["types"],
    statuses: list(params.status) as BrowseQuery["statuses"],
    year: Number(one(params.year)) || null,
    minRating: Number.isFinite(rating) && rating > 0 ? rating : null,
    sort:
      sort && ["latest", "popular", "rating", "bookmarks", "title", "year"].includes(sort)
        ? sort
        : "latest",
    view: view === "list" || view === "compact" ? view : "grid",
  };
}
