import type { Metadata } from "next";
import { BrowseHeader, BrowseView } from "@/components/browse-view";
import { getFacets, getSummaries, parseBrowseQuery } from "@/lib/data";

export const metadata: Metadata = {
  title: "Browse manhwa",
  description:
    "Filter the manhwa catalogue by genre, type, status, year and rating; sort by popularity, recency or score.",
};

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const initial = parseBrowseQuery(params);
  const series = getSummaries();
  const facets = getFacets();
  const topTags = facets.tags.slice(0, 6).map((t) => t.name);

  return (
    <>
      <BrowseHeader total={series.length} tags={topTags} />
      <BrowseView series={series} facets={facets} initial={initial} />
    </>
  );
}
