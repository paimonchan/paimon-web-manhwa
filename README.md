# Paimon Web Manhwa

**Live:** https://paimon-web-manhwa.vercel.app — dark-first manhwa reader. Long-strip webtoon
scrolling by default, four more reading modes, per-chapter resume, a local library, and a reader
that stays out of the way.

The repo ships **zero copyrighted material**: every cover and strip page is a generated SVG
placeholder, and the reader simply loads whatever image URLs the manifest points at. Swap the
manifest and it reads your own chapter pages.

| Home | Mobile | Reader (chapter end) |
|---|---|---|
| ![Home](docs/screenshots/home-desktop.png) | ![Mobile home](docs/screenshots/home-mobile.png) | ![Reader end card](docs/screenshots/reader-mobile-end.png) |

```
npm install
npm run gen      # regenerate demo covers + catalog.json (optional; both are committed)
npm run dev      # http://localhost:3000
```

Production: `npm run build && npm start`. Deploys as-is on Vercel (or any Node host — no
database, no server state, no API keys).

---

## What's in the box

| Route | What it does |
|---|---|
| `/` | Featured carousel, continue-reading shelf, trending / latest / top-rated rails, genre shortcuts |
| `/browse` | Search + multi-select genre/type/status/year/rating filters, 6 sort orders, 3 layouts, shareable URL |
| `/series/[slug]` | Metadata, stats, expandable synopsis, chapter list (search, sort, hide-read, bulk mark, clear progress), "readers also read" |
| `/read/[slug]/[chapter]` | The reader (below) |
| `/library` | Bookmarks, in-progress, history, finished — all from localStorage |
| `/settings` | Theme + accent, the reader panel, JSON backup/restore of local data |

State lives in two React contexts backed by `localStorage`: `pwm:prefs:v1` (theme + reader
settings) and `pwm:library:v1` (bookmarks, progress, history, read marks). No account, no sync,
no server round trip.

### The reader

* **Modes** — long strip, long strip with gaps, paged LTR, paged RTL, paged vertical.
* **Fit** — fit width / height / screen / original size, plus a max-strip-width cap (480–1200 px).
* **Resume** — per-chapter scroll position and page are stored; the seekbar shows page ticks, and
  reopening a chapter (or hitting Resume) lands you exactly where you stopped. Entering from a
  link with `?p=<page>` jumps to that page.
* **Chrome** — auto-hides after 3 s, returns on tap / pointer near the edges / `h`. Header carries
  chapter jump, read toggle, bookmark, settings and fullscreen; footer carries the seekbar,
  prev/next chapter and auto-scroll.
* **Auto-scroll** — rAF-driven in long strips with adjustable px/frame, **hold-to-stop** (press and
  hold anywhere to pause); auto-advance with a configurable interval in paged modes. Stops by
  itself at the end, on manual scroll, or on any keypress.
* **Chapter end card** — continue into the next chapter in one click, with a per-session
  auto-advance toggle; the last chapter says so instead of pretending.
* **Tap zones** — five presets (left/right, Kindle, L-shape, edges, disabled). Disabled by default
  in long strips, which is what manga reader guidance recommends for vertical scrolling.
* **Reading background** — black / charcoal / sepia / white, plus a page-brightness slider.
* **Zoom** — double-tap to zoom into the point you tapped (paged modes), reset chip to zoom out.
* **Wake lock** — optional "keep the screen awake" via the Wake Lock API where available.
* **Keyboard** — everything: arrows/`j``k` page or scroll, `n`/`p` chapters, `space` auto-scroll,
  `1…9` jump to page, `s` settings, `f` fullscreen, `b` bookmark, `m` mark read, `h`/`Esc` chrome,
  `?` shortcut list. The full list also lives in the reader settings sheet.

Progress is saved on scroll-stop (debounced) and the chapter self-marks read at ≥95 %.

---

## Where the images come from

`data/catalog.json` is the only place a host has to be wired in:

```jsonc
{
  "series": [{
    "slug": "shadow-of-the-ninth-gate",
    "cover": "/covers/shadow-of-the-ninth-gate.svg",   // cover image URL
    "banner": "/banners/shadow-of-the-ninth-gate.svg", // hero image URL
    "chapters": [{
      "number": 1,
      "title": "The Eighth Floor",
      "pages": ["/strip/p01.svg", "/strip/p02.svg"]     // chapter pages, in order
    }]
  }]
}
```

Everything is a plain `<img src>` — no loader config, no build step, no domain allow-list. Point
those strings at object storage (Cloudflare R2, Backblaze B2, S3), a CDN, or a folder inside this
same deployment and it works unchanged. `scripts/gen-catalog.mjs` is the generator for the demo
data; delete it once you're on your own catalogue.

**Serving notes (2026 pricing, checked while building this):** Cloudflare R2 gives 10 GB-month of
free storage, 1 M Class A + 10 M Class B ops/month and **zero egress**, at $0.015/GB-month after
that — for an image-heavy reader the egress line is the one that usually decides the bill, and R2
doesn't charge it. Backblaze B2 is cheaper per stored TB (~$6.95/TB-month) but bills downloads.
Either way the app only needs read access to a public bucket.

---

## Design system

Dark is the default (`:root`) and light is opt-in (`.light` on `<html>`) — a reading app is used at
night, so the "default theme" decision is the product decision. Tokens live in
`app/globals.css`; components never hard-code a colour.

The layout language is **Modern Dark**: a near-black canvas with two ambient light pools baked into
`body`, hairline `rgba` borders (a solid grey line on a near-black page reads as an unfinished
wireframe — there are zero of them in the shipped UI), layered elevation with a top-edge sheen, and
one radius scale with nested corners (inner radius = outer − padding).

| Token | Dark | Light | Used for |
|---|---|---|---|
| `--canvas` | `#08080d` | `#ffffff` | page background |
| `--surface` | `#101017` | `#f7f7fa` | cards, inputs |
| `--elevated` | `#17171f` | `#ffffff` | hover, chips, popovers |
| `--line` / `--line-strong` | `rgb(255 255 255 / .07)` / `.14` | `rgb(16 16 24 / .10)` / `.18` | hairline borders |
| `--ink` / `--muted` / `--subtle` | `#f6f6f8` / `#aeaec0` / `#8b8b9e` | `#101014` / `#55556a` / `#6b6b80` | text tiers |
| `--accent` | `#8b5cf6` | `#6d28d9` | interactive fill |
| `--r-1 … --r-4` | `10 / 14 / 18 / 26px` | same | radius scale (cards use `--r-3`) |
| `--shadow-1 … 3` + `--sheen` | layered | lighter | elevation |
| `--reader-bg` | `#05050a` | `#d9d9e0` | reader canvas |

Motion is CSS-only (no motion library): `--dur-1/2/3` = 140/220/340 ms, easing
`cubic-bezier(.16,1,.3,1)`. Entrances run through `<Reveal>` (IntersectionObserver, once), which
cascades direct children with a 40 ms stagger; `prefers-reduced-motion` disables all of it and
`@media (scripting: none)` restores content if scripting is off, so nothing can stay invisible.

Contrast was measured, not eyeballed — every text pair clears WCAG AA (4.5:1):

| Pair | Dark | Light |
|---|---|---|
| ink / canvas | 18.5 | 19.0 |
| muted / canvas | 9.2 | 7.3 |
| subtle / canvas | 6.0 | 5.2 |
| accent-ink / accent (buttons) | 4.6 | 7.1 |
| ok / canvas | 10.4 | 5.5 |
| warn / canvas | 12.0 | 5.0 |

`#000000` is deliberately avoided (OLED smear) and the reader keeps page imagery on a near-black
canvas with its own chrome ink so nothing depends on the page colour underneath.

Also enforced: `prefers-reduced-motion` disables motion, every icon-only control has an
`aria-label`, the command palette and modal sheets trap focus and close on `Esc`, tap targets are
≥36 px (44 px for the primary actions), and there is a skip link plus visible focus rings.

---

## Feature parity with established readers

Checked against the reference implementations below (source-level, not memory) — see
[`docs/reader-references.md`](docs/reader-references.md) for what each one actually does and what
was taken from it.

| Capability | MangaDex | Tsumiru | Suwayomi WebUI | Komga | **This app** |
|---|---|---|---|---|---|
| Long strip (seamless / with gaps) | ✓ | ✓ | ✓ | ✓ | ✓ |
| Paged LTR / RTL / vertical | ✓ | ✓ | ✓ | ✓ | ✓ |
| Fit width / height / screen / original | ✓ | ✓ | ✓ | ✓ | ✓ |
| Max strip width cap | ✓ | ✓ | ✓ | ✓ | ✓ |
| Per-chapter scroll resume | ✓ | ✓ | ✓ | ✓ | ✓ |
| Reading progress + history | ✓ (account) | ✓ (server) | ✓ (server) | ✓ (server) | ✓ (localStorage) |
| Ticks / scrubber with jump | ✓ | ✓ | ✓ | ✓ | ✓ |
| Auto-scroll with speed + hold-to-stop | – | ✓ | ✓ | ✓ | ✓ |
| Auto-advance (paged) | – | ✓ | ✓ | ✓ | ✓ |
| Cross-chapter continuation | ✓ | ✓ | ✓ | ✓ | ✓ (end card + auto-advance) |
| Tap zones (presets) | ✓ | ✓ | ✓ | ✓ | ✓ (5 presets) |
| Keyboard shortcuts | ✓ | ✓ | ✓ | ✓ | ✓ |
| Reading background / brightness | ✓ | ✓ | ✓ | ✓ | ✓ |
| Double-tap zoom, pan | ✓ | ✓ | ✓ | ✓ | double-tap zoom; no pan |
| Custom colour/greyscale/invert filters | – | ✓ | ✓ | – | ✗ (roadmap) |
| Double-page spread + wide-page split | ✓ | ✓ | ✓ | ✓ | ✗ (roadmap) |
| Crop borders | – | ✓ | ✓ | ✓ | ✗ (roadmap) |
| In-reader chapter jump | ✓ | ✓ | ✓ | ✓ | ✓ |
| Library / bookmarks / categories | ✓ | ✓ | ✓ | ✓ | ✓ (flat, local) |
| Offline download | ✓ | ✓ | ✓ | ✓ | ✗ |
| Accounts, cross-device sync | ✓ | ✓ | ✓ | ✓ | ✗ (JSON backup instead) |
| Source scraping / extensions | – | – | ✓ | ✗ | ✗ (by design) |

Deliberate omissions this round: **no scraper** (the app reads a manifest you control), **no
accounts/sync**, and **no service worker** (offline reading is a bigger design than a cache drop).
Those are listed in the roadmap below rather than half-built.

---

## Architecture

```
app/
  layout.tsx                 theme boot script (no flash), providers, header, bottom nav, palette
  page.tsx                   home shelves
  browse/                    server-parsed URL → client filters (instant + shareable)
  series/[slug]/             SSG metadata + chapter list
  read/[slug]/[chapter]/     loads chapter, passes plain data to the reader
  library/  settings/  not-found.tsx  icon.svg
components/
  reader/reader.tsx          state machine: mode dispatch, chrome, seekbar, tap zones, hotkeys
  reader/webtoon-strip.tsx   long-strip view
  reader/paged-view.tsx      paged view (track transform, swipe, double-tap zoom)
  reader/reader-settings*.tsx shared settings panel + in-reader sheet wrapper
  ...                        header, rails, cards, browse view, library view, command palette
lib/
  types.ts                   data + prefs contract
  data.ts                    server-side catalogue access (never imported by client code)
  utils.ts                   formatting + pure filtering/sorting (shared by server & client)
  prefs.tsx / library.tsx    localStorage-backed contexts
  hooks.ts                   media query, hotkeys, wake lock, fullscreen, click-outside, body lock
data/catalog.json            the catalogue (generator: scripts/gen-catalog.mjs)
scripts/gen-*.mjs            demo art + demo catalogue generators
```

Client bundles only ever receive trimmed DTOs (`SeriesSummary`, `SearchDoc`) — the chapter payload
stays on the server until a chapter page asks for it.

## Roadmap

1. Double-page spread, wide-page split/rotate, crop borders.
2. Reader image filters (greyscale, invert, colour tint) with live preview.
3. Service-worker offline reading of the current + next chapter.
4. Optional sync backend (progress + library) behind a flag.
5. Import from a remote manifest URL, so one deployment can serve several catalogues.

## Licence / content

Code is provided for self-hosting. The demo catalogue and all placeholder art are generated by the
scripts in this repo. No chapter images, covers or translations of any published work are included
or fetched — if you point this at content, that content and its licensing are your responsibility.
