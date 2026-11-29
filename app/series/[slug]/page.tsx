import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChapterList } from "@/components/chapter-list";
import { SeriesActions } from "@/components/series-actions";
import { SeriesCard } from "@/components/series-card";
import { SeriesSynopsis } from "@/components/series-synopsis";
import { Badge, SectionHeading } from "@/components/ui/primitives";
import { IconClock, IconEye, IconLayers, IconStar, IconUsers } from "@/components/ui/icons";
import { allSeries, getSeries, getSlugs } from "@/lib/data";
import { compactNumber, fullNumber, readingTime, relativeDate, shortDate } from "@/lib/utils";
import type { SeriesSummary } from "@/lib/types";

export function generateStaticParams() {
  return getSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const series = getSeries(slug);
  if (!series) return { title: "Series not found" };
  return {
    title: series.title,
    description: series.synopsis.slice(0, 180),
    openGraph: {
      title: series.title,
      description: series.synopsis.slice(0, 180),
      type: "book",
    },
  };
}

function similarTo(series: SeriesSummary, limit = 4): SeriesSummary[] {
  return allSeries
    .filter((s) => s.slug !== series.slug)
    .map((s) => ({
      s,
      score: s.tags.filter((t) => series.tags.includes(t)).length * 2 + (s.author === series.author ? 3 : 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.s.rating - a.s.rating)
    .slice(0, limit)
    .map((x) => x.s);
}

export default async function SeriesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const series = getSeries(slug);
  if (!series) notFound();

  const totalPages = series.chapters.reduce((n, c) => n + c.pages.length, 0);
  const similar = similarTo(series);

  const stats = [
    { icon: <IconLayers size={15} />, label: "Chapters", value: fullNumber(series.chapterCount) },
    { icon: <IconEye size={15} />, label: "Reads", value: compactNumber(series.views) },
    { icon: <IconUsers size={15} />, label: "In libraries", value: compactNumber(series.bookmarks) },
    { icon: <IconStar size={15} />, label: "Rating", value: `${series.rating.toFixed(1)} (${compactNumber(series.votes)})` },
    { icon: <IconClock size={15} />, label: "Total pages", value: `${fullNumber(totalPages)} · ${readingTime(totalPages)}` },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BookSeries",
            name: series.title,
            alternateName: series.altTitles,
            author: { "@type": "Person", name: series.author },
            genre: series.tags,
            numberOfItems: series.chapterCount,
            description: series.synopsis,
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: series.rating,
              ratingCount: series.votes,
            },
          }),
        }}
      />

      <div className="relative mt-4 overflow-hidden rounded-2xl border border-line">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={series.banner}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-105 object-cover opacity-30 blur-[2px]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/85 to-canvas/55" />
        <div className="relative flex flex-col gap-5 p-4 sm:flex-row sm:p-6 lg:p-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={series.cover}
            alt={`${series.title} cover`}
            width={168}
            height={252}
            className="w-[132px] shrink-0 self-start rounded-xl border border-line-strong object-cover shadow-pop sm:w-[168px]"
            style={{ aspectRatio: "2 / 3" }}
          />
          <div className="min-w-0 flex-1">
            <nav aria-label="Breadcrumb" className="mb-2 text-[12.5px] text-muted">
              <Link href="/" className="hover:text-ink">
                Home
              </Link>
              <span className="mx-1.5 text-subtle">/</span>
              <Link href="/browse" className="hover:text-ink">
                Browse
              </Link>
              <span className="mx-1.5 text-subtle">/</span>
              <span className="text-ink">{series.title}</span>
            </nav>

            <h1 className="text-2xl font-bold leading-tight tracking-tight text-ink sm:text-3xl lg:text-4xl">
              {series.title}
            </h1>
            {series.altTitles.length > 0 && (
              <p className="mt-1.5 text-[13px] text-muted">{series.altTitles.join(" · ")}</p>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <Badge tone={series.status === "Ongoing" ? "ok" : series.status === "Hiatus" ? "warn" : "neutral"}>
                {series.status}
              </Badge>
              <Badge>{series.type}</Badge>
              <Badge>{series.year}</Badge>
              <span className="ml-1 inline-flex items-center gap-1 text-[13px] font-semibold text-ink">
                <IconStar size={14} className="text-warn" />
                {series.rating.toFixed(1)}
              </span>
              <span className="text-[12.5px] text-muted">
                updated {relativeDate(series.updatedAt)}
              </span>
            </div>

            <dl className="mt-3 grid gap-x-6 gap-y-1 text-[12.5px] sm:grid-cols-2">
              <div className="flex gap-1.5">
                <dt className="text-subtle">Author</dt>
                <dd className="text-ink">{series.author}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="text-subtle">Artist</dt>
                <dd className="text-ink">{series.artist}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="text-subtle">Started</dt>
                <dd className="text-ink">{series.year}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="text-subtle">Latest</dt>
                <dd className="text-ink">
                  Ch. {series.latestChapter} · {shortDate(series.updatedAt)}
                </dd>
              </div>
            </dl>

            <div className="mt-4">
              <SeriesActions series={series} />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <section aria-labelledby="synopsis">
            <h2 id="synopsis" className="text-lg font-semibold tracking-tight text-ink">
              Synopsis
            </h2>
            <SeriesSynopsis text={series.synopsis} className="mt-2" />
          </section>

          <section aria-labelledby="tags" className="mt-6">
            <h2 id="tags" className="text-lg font-semibold tracking-tight text-ink">
              Genres & tags
            </h2>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {series.tags.map((t) => (
                <li key={t}>
                  <Link
                    href={`/browse?tags=${encodeURIComponent(t)}`}
                    className="press inline-flex h-8 items-center rounded-full border border-line bg-surface px-3 text-[12.5px] font-medium text-muted hover:border-line-strong hover:text-ink"
                  >
                    {t}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <ChapterList slug={series.slug} chapters={series.chapters} />
        </div>

        <aside className="min-w-0" aria-label="Series statistics">
          <div className="card p-4 lg:sticky lg:top-20">
            <h2 className="text-sm font-semibold text-ink">At a glance</h2>
            <dl className="mt-3 space-y-2.5">
              {stats.map((s) => (
                <div key={s.label} className="flex items-center justify-between gap-3">
                  <dt className="inline-flex items-center gap-2 text-[12.5px] text-muted">
                    <span className="text-subtle">{s.icon}</span>
                    {s.label}
                  </dt>
                  <dd className="text-[12.5px] font-medium tabular-nums text-ink">{s.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 border-t border-line pt-3 text-[11.5px] leading-relaxed text-subtle">
              Demo data. Reading progress, bookmarks and read marks are stored in this browser only.
            </p>
          </div>
        </aside>
      </div>

      {similar.length > 0 && (
        <section aria-labelledby="similar" className="mt-14">
          <SectionHeading id="similar" title="Readers of this also read" hint="Matched on shared genres and authors" />
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
            {similar.map((s) => (
              <SeriesCard key={s.slug} series={s} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
