/**
 * Builds `data/catalog.json` — the demo catalogue.
 *
 *   npm run gen:catalog
 *
 * The generated file is the source of truth the app reads (committed on
 * purpose so it can be edited by hand). Re-running overwrites it.
 *
 * Shape (one entry per series):
 *   {
 *     slug, title, altTitles[], author, artist, type, status, year,
 *     rating, votes, views, bookmarks, synopsis, cover, banner, hue,
 *     tags[], updatedAt,
 *     chapters: [{ number, title, releasedAt, scanlator, pages: [url] }]
 *   }
 *
 * `chapters[].pages` is a plain list of image URLs — that is the only place a
 * real image host (R2, B2, S3, same-origin folder, …) has to be wired in.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const PAGE_POOL = 12;

const RAW = [
  {
    slug: "shadow-of-the-ninth-gate",
    title: "Shadow of the Ninth Gate",
    altTitles: ["아홉 번째 문의 그림자"],
    author: "Ha Jun-woo",
    artist: "Studio Baekho",
    type: "Manhwa",
    status: "Ongoing",
    year: 2024,
    rating: 4.8,
    tags: ["Action", "Fantasy", "Regression", "Overpowered MC", "Murim"],
    synopsis:
      "Kang Sion dies on the eighth floor of the Gate and wakes up nine years earlier with the memory of every floor he never cleared. The Association calls him a lucky survivor. The Gates call him something else — a key that was never supposed to turn twice. He has one advantage nobody else has: he already knows how this ends. He just has to survive the part where he loses.",
    featured: true,
    hue: 268,
    chapters: 34,
    chapterTitles: ["The Eighth Floor", "Nine Years Earlier", "Registration Day", "A Debt Repaid", "Second Awakening"],
  },
  {
    slug: "the-cartographers-daughter",
    title: "The Cartographer's Daughter",
    altTitles: ["지도 제작자의 딸"],
    author: "Seo Mirae",
    artist: "Seo Mirae",
    type: "Manhwa",
    status: "Ongoing",
    year: 2023,
    rating: 4.6,
    tags: ["Adventure", "Drama", "Historical", "Female Lead", "Mystery"],
    synopsis:
      "Every map her father drew is wrong, and the blanks he left are the only places still honest. When the Empire orders a new survey, his daughter takes the commission under his name and walks into the margins — where the cartographers who came before her stopped sending letters home.",
    featured: true,
    hue: 196,
    chapters: 27,
    chapterTitles: ["Ink and Salt", "The Blank Quarter", "A Survey Under His Name", "Margin Notes"],
  },
  {
    slug: "iron-lotus-academy",
    title: "Iron Lotus Academy",
    altTitles: ["철련학원"],
    author: "Baek Do-yun",
    artist: "Hwin",
    type: "Manhwa",
    status: "Ongoing",
    year: 2025,
    rating: 4.4,
    tags: ["Action", "Academy", "Fantasy", "Rivalry", "Tournament"],
    synopsis:
      "The Academy admits twelve students a year and graduates six. Yun Gaeul arrives ranked last, carrying a sword nobody forged and a name her family spent two generations erasing. The first tournament is in four months. She has that long to decide which half of her class deserves to graduate.",
    featured: true,
    hue: 12,
    chapters: 41,
    chapterTitles: ["Admission Rank 12", "The Unforged Blade", "Sparring Rules", "First Elimination"],
  },
  {
    slug: "moonlit-bureaucrat",
    title: "Moonlit Bureaucrat",
    altTitles: ["월광의 관리"],
    author: "Nam Hyeon",
    artist: "Grimwa",
    type: "Manhwa",
    status: "Ongoing",
    year: 2024,
    rating: 4.7,
    tags: ["Office", "Slice of Life", "Supernatural", "Comedy", "Isekai"],
    synopsis:
      "Dying of overwork in Seoul and reincarnating into the Celestial Bureau should have been an upgrade. It is not. The paperwork is the same, the deadline is the broken moonlight dial, and the gods are exactly like the managers he left behind — except the gods can end a mortal bloodline with a stamp. Hari has one advantage: he was a public servant first.",
    featured: true,
    hue: 222,
    chapters: 22,
    chapterTitles: ["Form 7-B: Reincarnation", "The Broken Moon Dial", "Stamp of Consequence", "Overtime"],
  },
  {
    slug: "reborn-as-the-dungeons-hr-manager",
    title: "Reborn as the Dungeon's HR Manager",
    altTitles: ["던전 인사팀장으로 환생했습니다"],
    author: "Ji Sohee",
    artist: "Mokdan",
    type: "Manhwa",
    status: "Ongoing",
    year: 2025,
    rating: 4.3,
    tags: ["Comedy", "Fantasy", "Isekai", "Office", "Overpowered MC"],
    synopsis:
      "The 98th floor boss quit, the kobold division is three weeks from a strike, and the salary budget is written in souls. Somebody has to run onboarding, and the System has decided it is the one human resources manager who died holding a resignation letter.",
    hue: 288,
    chapters: 18,
    chapterTitles: ["Notice of Resignation", "Floor 98, Vacancy", "Kobold Union", "Performance Review"],
  },
  {
    slug: "seventeen-seasons-of-you",
    title: "Seventeen Seasons of You",
    altTitles: ["너의 열일곱 계절"],
    author: "Yoon Hana",
    artist: "Studio Cheongsae",
    type: "Manhwa",
    status: "Completed",
    year: 2022,
    rating: 4.9,
    tags: ["Romance", "Drama", "School Life", "Time Travel", "Emotional"],
    synopsis:
      "Dohyun promised to find her again in every season, and then forgot why. Seventeen winters later, a woman he has never met hands him a notebook written in his own handwriting with one instruction: read it in order, and do not skip the last page.",
    hue: 334,
    chapters: 30,
    chapterTitles: ["First Snow, Again", "The Notebook", "Do Not Skip the Last Page", "Spring, Finally"],
  },
  {
    slug: "the-last-train-to-yeongdeungpo",
    title: "The Last Train to Yeongdeungpo",
    altTitles: ["영등포행 막차"],
    author: "Park Mujin",
    artist: "LOOP",
    type: "Manhwa",
    status: "Hiatus",
    year: 2024,
    rating: 4.2,
    tags: ["Thriller", "Horror", "Time Loop", "City", "Survival"],
    synopsis:
      "The 23:40 train to Yeongdeungpo has no return schedule and no station announcements. Nine passengers get on. The conductor counts ten. Every time the doors close, one of the nine forgets their own name — and the tenth remembers all of them.",
    hue: 206,
    chapters: 16,
    chapterTitles: ["23:40", "No Announcements", "Nine of Nine", "Byeongjeom, Unexpected"],
  },
  {
    slug: "barbarian-chef-of-the-court",
    title: "Barbarian Chef of the Court",
    altTitles: ["궁중의 야만인 요리사"],
    author: "Han Yujin",
    artist: "Miga",
    type: "Manhwa",
    status: "Ongoing",
    year: 2023,
    rating: 4.5,
    tags: ["Cooking", "Historical", "Comedy", "Politics", "Male Lead"],
    synopsis:
      "Brought to the capital as a hostage, from the steppe as a cook, and retained by the Empress because he is the only person in the palace honest about the food. In a court where poison is a love language, the man who tastes everything first is the most valuable servant alive.",
    hue: 30,
    chapters: 24,
    chapterTitles: ["Hostage, Then Cook", "The Empress's Table", "Taste First", "A Recipe Disguised as Treason"],
  },
  {
    slug: "quantum-sword-saint",
    title: "Quantum Sword Saint",
    altTitles: ["양자 검성"],
    author: "Choi Inha",
    artist: "NEXUS-9",
    type: "Manhwa",
    status: "Ongoing",
    year: 2026,
    rating: 4.6,
    tags: ["Sci-Fi", "Action", "Murim", "Virtual Reality", "Progression"],
    synopsis:
      "The simulation has been run four million times. In three million nine hundred thousand of them, the Sword Saint kills the sky. Kang Ryeo is the four-millionth attempt and the only one the simulation has ever asked to stop trying.",
    hue: 252,
    chapters: 20,
    chapterTitles: ["Attempt 4,000,000", "The Simulation Asks", "Sword Data", "Stopping Is a Technique"],
  },
  {
    slug: "a-little-tea-shop-at-the-end-of-the-world",
    title: "A Little Tea Shop at the End of the World",
    altTitles: ["세상 끝의 작은 찻집"],
    author: "Eun Sora",
    artist: "Eun Sora",
    type: "Manhwa",
    status: "Ongoing",
    year: 2025,
    rating: 4.8,
    tags: ["Slice of Life", "Fantasy", "Healing", "Anthology", "Supernatural"],
    synopsis:
      "The world ended on a Tuesday. The tea shop opened the next morning, as usual. One cup per customer, no charge, and a rule posted above the counter: leave the war outside, and take the receipt with you when you go.",
    hue: 160,
    chapters: 15,
    chapterTitles: ["It Ended on a Tuesday", "One Cup, No Charge", "The Receipt Rule", "The Deer Who Asked for Oolong"],
  },
];

/** Small deterministic PRNG so reruns produce a stable catalogue. */
function rng(seedStr) {
  let h = 2166136261;
  for (const ch of seedStr) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const iso = (d) => d.toISOString().slice(0, 10);

const catalog = RAW.map((s) => {
  const rand = rng(s.slug);
  const now = new Date("2026-11-30T00:00:00Z");
  const chapters = [];
  for (let n = 1; n <= s.chapters; n += 1) {
    const pageCount = 6 + Math.floor(rand() * 5);
    const pages = Array.from({ length: pageCount }, (_, i) => {
      const idx = (n * 3 + i * 5 + Math.floor(rand() * 3)) % PAGE_POOL;
      return `/strip/p${String(idx + 1).padStart(2, "0")}.svg`;
    });
    const releasedAt = new Date(now);
    releasedAt.setUTCDate(now.getUTCDate() - (s.chapters - n) * (3 + Math.floor(rand() * 4)));
    chapters.push({
      number: n,
      title: s.chapterTitles[(n - 1) % s.chapterTitles.length],
      releasedAt: iso(releasedAt),
      scanlator: ["Paimon Scan", "Paimon Scan", "Paimon Scan", "Lotus Team"][Math.floor(rand() * 4)],
      pages,
    });
  }

  const latest = chapters[chapters.length - 1].releasedAt;
  return {
    slug: s.slug,
    title: s.title,
    altTitles: s.altTitles,
    author: s.author,
    artist: s.artist,
    type: s.type,
    status: s.status,
    year: s.year,
    rating: s.rating,
    votes: 400 + Math.floor(rand() * 26_000),
    views: 90_000 + Math.floor(rand() * 4_800_000),
    bookmarks: 2_000 + Math.floor(rand() * 180_000),
    hue: s.hue,
    featured: Boolean(s.featured),
    tags: s.tags,
    synopsis: s.synopsis,
    cover: `/covers/${s.slug}.svg`,
    banner: `/banners/${s.slug}.svg`,
    updatedAt: latest,
    chapters,
  };
});

await mkdir(join(root, "data"), { recursive: true });
await writeFile(
  join(root, "data", "catalog.json"),
  JSON.stringify({ generatedAt: "2026-11-30", series: catalog }, null, 2) + "\n",
  "utf8",
);

console.log(
  `✓ ${catalog.length} series, ${catalog.reduce((a, s) => a + s.chapters.length, 0)} chapters → data/catalog.json`,
);
