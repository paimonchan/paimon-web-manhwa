import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Reader, type ReaderData } from "@/components/reader/reader";
import { getSeries } from "@/lib/data";
import { clamp } from "@/lib/utils";

interface PageProps {
  params: Promise<{ slug: string; chapter: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, chapter } = await params;
  const series = getSeries(slug);
  const n = Number(chapter);
  if (!series || !Number.isInteger(n)) return { title: "Chapter not found" };
  const ch = series.chapters.find((c) => c.number === n);
  if (!ch) return { title: "Chapter not found" };
  return {
    title: `${series.title} — Chapter ${ch.number}`,
    description: `Read ${series.title} chapter ${ch.number}: ${ch.title}.`,
    robots: { index: false, follow: true },
  };
}

export default async function ReadPage({ params, searchParams }: PageProps) {
  const { slug, chapter } = await params;
  const query = await searchParams;
  const series = getSeries(slug);
  const number = Number(chapter);

  if (!series || !Number.isInteger(number)) notFound();
  const index = series.chapters.findIndex((c) => c.number === number);
  if (index === -1) notFound();

  const ch = series.chapters[index];
  const rawPage = Number(Array.isArray(query.p) ? query.p[0] : query.p);

  const data: ReaderData = {
    series: {
      slug: series.slug,
      title: series.title,
      cover: series.cover,
      hue: series.hue,
    },
    chapter: {
      number: ch.number,
      title: ch.title,
      pages: ch.pages,
      releasedAt: ch.releasedAt,
      scanlator: ch.scanlator,
    },
    chapters: series.chapters.map((c) => ({ number: c.number, title: c.title })),
    prev: series.chapters[index - 1]?.number ?? null,
    next: series.chapters[index + 1]?.number ?? null,
  };

  const initialPage = Number.isFinite(rawPage)
    ? clamp(Math.trunc(rawPage), 0, Math.max(0, ch.pages.length - 1))
    : 0;

  return <Reader key={`${series.slug}-${ch.number}`} data={data} initialPage={initialPage} />;
}
