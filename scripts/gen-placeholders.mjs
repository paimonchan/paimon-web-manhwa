/**
 * Generates the placeholder art for the demo catalogue.
 *
 *   npm run gen:placeholders
 *
 * Everything it writes lives in `public/` (covers, banners, strip pages) — no
 * external image host is involved, so the repo works offline and with the
 * reader's offline-ish behaviour. Replace the URLs in `data/catalog.json` with
 * real chapter pages and this folder can be deleted.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = (...p) => join(root, "public", ...p);

const PAGES = 12; // pool size for strip pages
const PAGE_HEIGHTS = [1400, 1760, 1180, 2000, 1520, 1320, 1880, 1240, 1640, 1440, 1960, 1280];

const series = [
  { slug: "shadow-of-the-ninth-gate", title: "Shadow of the Ninth Gate", hue: [268, 200] },
  { slug: "the-cartographers-daughter", title: "The Cartographer's Daughter", hue: [196, 268] },
  { slug: "iron-lotus-academy", title: "Iron Lotus Academy", hue: [12, 340] },
  { slug: "moonlit-bureaucrat", title: "Moonlit Bureaucrat", hue: [222, 268] },
  { slug: "reborn-as-the-dungeons-hr-manager", title: "Reborn as the Dungeon's HR Manager", hue: [288, 200] },
  { slug: "seventeen-seasons-of-you", title: "Seventeen Seasons of You", hue: [334, 268] },
  { slug: "the-last-train-to-yeongdeungpo", title: "The Last Train to Yeongdeungpo", hue: [206, 268] },
  { slug: "barbarian-chef-of-the-court", title: "Barbarian Chef of the Court", hue: [30, 268] },
  { slug: "quantum-sword-saint", title: "Quantum Sword Saint", hue: [252, 190] },
  { slug: "a-little-tea-shop-at-the-end-of-the-world", title: "A Little Tea Shop at the End of the World", hue: [160, 268] },
];

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Wrap a long title onto at most `max` lines. */
function wrap(title, max = 18, lines = 3) {
  const words = title.split(" ");
  const rows = [];
  let row = "";
  for (const w of words) {
    if ((row + " " + w).trim().length > max && row) {
      rows.push(row);
      row = w;
    } else {
      row = (row + " " + w).trim();
    }
  }
  if (row) rows.push(row);
  return rows.slice(0, lines);
}

function cover({ title, hue: [h1, h2], slug }) {
  const rows = wrap(title);
  const tspans = rows
    .map(
      (r, i) =>
        `<tspan x="48" dy="${i === 0 ? 0 : 60}">${esc(r)}</tspan>`,
    )
    .join("");
  const textY = 720 - (rows.length - 1) * 60;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" width="600" height="900" role="img" aria-label="${esc(title)} cover">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${h1} 52% 22%)"/>
      <stop offset="1" stop-color="hsl(${h2} 46% 9%)"/>
    </linearGradient>
    <pattern id="p" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
      <rect width="40" height="40" fill="none"/>
      <line x1="0" y1="0" x2="0" y2="40" stroke="hsl(${h1} 70% 72%)" stroke-opacity="0.10" stroke-width="8"/>
    </pattern>
  </defs>
  <rect width="600" height="900" fill="url(#g)"/>
  <rect width="600" height="900" fill="url(#p)"/>
  <circle cx="470" cy="190" r="230" fill="hsl(${h1} 80% 62%)" fill-opacity="0.16"/>
  <circle cx="120" cy="760" r="180" fill="hsl(${h2} 80% 60%)" fill-opacity="0.12"/>
  <g font-family="ui-sans-serif, system-ui, sans-serif" fill="#ffffff">
    <text x="48" y="${textY}" font-size="54" font-weight="700" letter-spacing="-1">${tspans}</text>
    <text x="48" y="828" font-size="22" font-weight="600" fill-opacity="0.62" letter-spacing="3">PAIMON · DEMO ART</text>
  </g>
  <rect x="48" y="60" width="148" height="34" rx="17" fill="#ffffff" fill-opacity="0.14"/>
  <text x="122" y="83" font-family="ui-sans-serif, system-ui, sans-serif" font-size="17" font-weight="700" fill="#ffffff" fill-opacity="0.9" text-anchor="middle">WEBTOON</text>
</svg>`;
}

function banner({ title, hue: [h1, h2] }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 700" width="1600" height="700" role="img" aria-label="${esc(title)} banner">
  <defs>
    <linearGradient id="b" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${h1} 48% 20%)"/>
      <stop offset="0.55" stop-color="hsl(${h2} 44% 10%)"/>
      <stop offset="1" stop-color="#0a0a0e"/>
    </linearGradient>
    <radialGradient id="r" cx="0.78" cy="0.24" r="0.7">
      <stop offset="0" stop-color="hsl(${h1} 90% 66%)" stop-opacity="0.55"/>
      <stop offset="1" stop-color="hsl(${h1} 90% 66%)" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1600" height="700" fill="url(#b)"/>
  <rect width="1600" height="700" fill="url(#r)"/>
  <g stroke="#ffffff" stroke-opacity="0.06" stroke-width="2">
    ${Array.from({ length: 9 }, (_, i) => `<line x1="${i * 200}" y1="0" x2="${i * 200 - 260}" y2="700"/>`).join("")}
  </g>
  <text x="96" y="620" font-family="ui-sans-serif, system-ui, sans-serif" font-size="96" font-weight="800" fill="#ffffff" fill-opacity="0.10" letter-spacing="-3">${esc(title).slice(0, 34)}</text>
</svg>`;
}

function page(i, hue) {
  const h = PAGE_HEIGHTS[i % PAGE_HEIGHTS.length];
  const panels = [];
  let y = 90;
  let k = 0;
  while (y < h - 200) {
    const ph = 300 + ((i * 97 + k * 131) % 380);
    const wide = (i + k) % 3 === 0;
    const x = wide ? 60 : 60 + ((i + k) % 2) * 470;
    const w = wide ? 780 : 410;
    panels.push(
      `<rect x="${x}" y="${y}" width="${w}" height="${ph}" rx="18" fill="hsl(${hue} ${18 + ((k * 7) % 12)}% ${11 + ((k * 5) % 8)}%)" stroke="hsl(${hue} 60% 70%)" stroke-opacity="0.16" stroke-width="2"/>`,
    );
    y += ph + 60;
    k += 1;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 ${h}" width="900" height="${h}" role="img" aria-label="Demo page ${i + 1}">
  <defs>
    <linearGradient id="pg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0d0d14"/>
      <stop offset="1" stop-color="#08080d"/>
    </linearGradient>
  </defs>
  <rect width="900" height="${h}" fill="url(#pg)"/>
  ${panels.join("\n  ")}
  <g font-family="ui-sans-serif, system-ui, sans-serif" fill="hsl(${hue} 70% 78%)" fill-opacity="0.5">
    <text x="60" y="${h - 90}" font-size="34" font-weight="700">DEMO PAGE ${String(i + 1).padStart(2, "0")}</text>
    <text x="60" y="${h - 48}" font-size="24">placeholder art — swap manifest URLs for real pages</text>
  </g>
</svg>`;
}

await mkdir(out("covers"), { recursive: true });
await mkdir(out("banners"), { recursive: true });
await mkdir(out("strip"), { recursive: true });

await Promise.all([
  ...series.flatMap((s) => [
    writeFile(out("covers", `${s.slug}.svg`), cover(s), "utf8"),
    writeFile(out("banners", `${s.slug}.svg`), banner(s), "utf8"),
  ]),
  ...Array.from({ length: PAGES }, (_, i) =>
    writeFile(out("strip", `p${String(i + 1).padStart(2, "0")}.svg`), page(i, [268, 206, 330, 160][i % 4]), "utf8"),
  ),
]);

console.log(
  `✓ ${series.length} covers, ${series.length} banners, ${PAGES} strip pages → public/`,
);
