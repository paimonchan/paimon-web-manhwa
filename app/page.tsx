import Link from "next/link";
import { ContinueReading } from "@/components/continue-reading";
import { HeroCarousel } from "@/components/hero-carousel";
import { SeriesCard } from "@/components/series-card";
import { SeriesRail } from "@/components/series-rail";
import { Badge, Button, SectionHeading } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/reveal";
import {
  IconClock,
  IconFlame,
  IconHash,
  IconLayers,
  IconSparkles,
  IconStar,
  IconTrending,
} from "@/components/ui/icons";
import {
  allSeries,
  getFacets,
  getFeatured,
  getLatestUpdates,
  getTopRated,
  getTrending,
} from "@/lib/data";

export default function HomePage() {
  const featured = getFeatured(4);
  const trending = getTrending(12);
  const latest = getLatestUpdates(12);
  const topRated = getTopRated(12);
  const facets = getFacets();
  const tags = facets.tags.slice(0, 18);

  return (
    <>
      <h1 className="sr-only">Paimon Web Manhwa — read manhwa in a distraction-free reader</h1>

      <HeroCarousel items={featured} />

      <ContinueReading items={allSeries} limit={6} title="Continue reading" />

      <SeriesRail
        id="trending"
        title="Trending now"
        hint="Most read across the catalogue"
        icon={<IconFlame size={19} className="text-accent-hover" />}
        action={
          <Button href="/browse?sort=popular" variant="ghost" size="sm">
            View all
          </Button>
        }
      >
        {trending.map((s) => (
          <div key={s.slug} className="w-[150px] shrink-0 snap-start sm:w-[164px]">
            <SeriesCard series={s} headingLevel={3} />
          </div>
        ))}
      </SeriesRail>

      <SeriesRail
        id="latest"
        title="Latest updates"
        hint="Fresh chapters, newest first"
        icon={<IconClock size={19} className="text-accent-hover" />}
        action={
          <Button href="/browse" variant="ghost" size="sm">
            View all
          </Button>
        }
      >
        {latest.map((s) => (
          <div key={s.slug} className="w-[150px] shrink-0 snap-start sm:w-[164px]">
            <SeriesCard series={s} headingLevel={3} />
          </div>
        ))}
      </SeriesRail>

      <Reveal as="section" aria-labelledby="rated" className="mt-12">
        <SectionHeading
          id="rated"
          title="Highest rated"
          hint="Reader scores, weighted by votes"
          icon={<IconStar size={19} className="text-warn" />}
          action={
            <Button href="/browse?sort=rating" variant="ghost" size="sm">
              View all
            </Button>
          }
        />
        <div className="stagger grid gap-3 lg:grid-cols-2">
          {topRated.slice(0, 4).map((s) => (
            <SeriesCard key={s.slug} series={s} variant="list" headingLevel={3} />
          ))}
        </div>
      </Reveal>

      <Reveal as="section" aria-labelledby="genres" className="mt-12">
        <SectionHeading
          id="genres"
          title="Browse by genre"
          hint="Tags are multi-select on the browse page"
          icon={<IconHash size={19} className="text-accent-hover" />}
          action={
            <Button href="/browse" variant="ghost" size="sm">
              All filters
            </Button>
          }
        />
        <ul className="stagger flex flex-wrap gap-2">
          {tags.map((t) => (
            <li key={t.name}>
              <Link
                href={`/browse?tags=${encodeURIComponent(t.name)}`}
                className="press inline-flex h-9 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-[13px] font-medium text-muted hover:border-line-strong hover:bg-elevated hover:text-ink md:h-10"
              >
                {t.name}
                <span className="text-[11px] text-subtle">{t.count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Reveal>

      <Reveal as="section" aria-labelledby="reader" className="mt-12">
        <SectionHeading
          id="reader"
          title="Built for long-strip reading"
          hint="Everything below ships in the reader at /read/<series>/<chapter>"
          icon={<IconLayers size={19} className="text-accent-hover" />}
        />
        <div className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: <IconSparkles size={18} />,
              title: "Dark by default",
              body: "Near-black canvas, muted chrome, no pure #000 smear. Light theme opt-in per browser.",
            },
            {
              icon: <IconTrending size={18} />,
              title: "Five reading modes",
              body: "Long strip, long strip with gaps, paged LTR/RTL/vertical — with fit modes and a width cap.",
            },
            {
              icon: <IconClock size={18} />,
              title: "Resumes exactly",
              body: "Per-chapter scroll position, page ticks on the scrubber, and cross-chapter continuation.",
            },
            {
              icon: <IconStar size={18} />,
              title: "Local library",
              body: "Bookmarks, history and read marks live in the browser — no account, no server round trip.",
            },
          ].map((f) => (
            <div key={f.title} className="card p-4">
              <span className="inline-grid h-9 w-9 place-items-center rounded-xl bg-accent-soft text-accent-hover">
                {f.icon}
              </span>
              <p className="mt-3 text-sm font-semibold text-ink">{f.title}</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </Reveal>

      <Reveal as="section" className="mt-12">
        <div className="card flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink">
              Demo catalogue — {allSeries.length} series, placeholder art
            </p>
            <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-muted">
              Nothing here is copyrighted: covers and strips are generated SVGs. Point{" "}
              <code className="rounded bg-elevated px-1.5 py-0.5 text-[12px] text-ink">
                data/catalog.json
              </code>{" "}
              at your own image host and the reader works unchanged.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="accent">Manhwa</Badge>
            <Button
              href="https://github.com/paimonchan/paimon-web-manhwa"
              target="_blank"
              rel="noreferrer"
              variant="secondary"
              size="sm"
            >
              Source
            </Button>
          </div>
        </div>
      </Reveal>
    </>
  );
}
