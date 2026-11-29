# Reader references — what was studied, and what was taken

Every reader feature in this app was decided by reading how established readers do it, not from
memory. This file records the sources, what they actually specify, and the decision that followed.
It exists so the next change can argue with the decisions instead of re-deriving them.

## Sources read

| Source | What it actually specifies |
|---|---|
| **Tsumiru reader settings** (tsumiru.app/docs/guides/reader-settings) | The most complete mode/tap-zone spec found. Five modes (long strip, long strip + gaps, paged LTR, paged RTL, paged vertical), long-strip scale incl. *original size* and a **max width cap in % or px**, "reaching the end of a chapter scrolls straight on into the next one", seekbar side/behaviour options, **auto-scroll with a per-mode pace and hold-to-stop**, page-number overlay, background colour (black/grey/white/auto), "smaller tap zones", "animate page transitions", and the wording *"There's no next chapter"* on the final chapter. Per-series overrides are stored server-side. |
| **Komic — reader controls & reading direction** (pruizlezcano.github.io/komic) | Mode definitions: *webtoon* = continuous scroll with **page boundaries removed**, double-page disabled, **tap areas disabled by default**, page numbers count sections rather than pages; *vertical* = page-by-page. Five tap-zone presets (left-right, Kindle, L-shape, Kobo nine-grid, disabled) and keyboard mapping (→/← for LTR/RTL, ↓/↑ for vertical/webtoon, Esc for controls). |
| **Omoi Manga Reader case study** (evanminto.com) | Origin of the three-mode split (single page, two-page spread, vertical scroll). Key interaction finding: **hiding the controls by default made it hard to teach navigation**, so the controls were kept visible but made to squish the page instead of covering it. Also: reader metadata top, reading controls bottom. |
| **Boundless — "Rebuilding the reader around the tap"** (boundless.moe) | Tap zones: left/right page-turn, centre toggles chrome, edge zones proportional but capped in absolute width. Auto-scroll design: **hold-to-stop matters more than the speed setting** — panels aren't evenly sized, so any fixed speed is wrong somewhere. Also **cross-chapter scrolling** with no modal transition and **precise resume** ("reopening a title puts you back exactly where you left"). |
| **MangaDex reader-settings threads** (forums.mangadex.org, r/manga) | Users talk about *fit-to-width* vs fit-to-container/height, "stretch small pages", and where the settings panel lives (bottom of the reader menu). Confirms fit mode is per-user muscle memory, not a nice-to-have. |
| **Suwayomi-WebUI README** (github.com/Suwayomi/Suwayomi-WebUI) | Feature list for the reader: default settings **per reading mode**, settings **per manga**, page scale modes (limit by width/height/screen, scale small pages, custom reader width), image filters, customizable keybinds, auto scrolling, **infinite chapter scrolling**, per-device settings. |
| **Komga** (github.com/gotson/komga) | "Webreader with multiple reading modes"; per-user library access; the webreader is the core of the product, not an attachment. |
| **Webtoon / scanlation sites (Asura, Comick, WEBTOON)** — public feature overviews, Feb–Nov 2026 | What the audience for manhwa specifically expects: **dark-tinted reading layout**, vertical long-strip first, bookmarks that auto-update, reading history, genre/tag browse, update feeds. Asura's own beta announcement frames its rewrite around speed, less downtime, more filtering and smarter bookmarks — i.e. reading comfort and discovery are the two axes that matter. |
| **"Design a mobile comics / manga reader"** (techinterview.org) | The systems view: reading direction per series/user, *virtualized scroll — only nearby pages mounted*, **auto-load next chapter at the end**, save scroll position per chapter. |
| **Clean-reading-mode survey** (raptormanga.com/blog) | Confirms the architecture point that matters here: the reader chrome must be a **separate layer** that can be hidden without touching the page-rendering layer, and that scroll modes should have tap-zone overlays **disabled** by default. |

## Decisions that came directly from the sources

| Decision | Why |
|---|---|
| **Long strip is the default mode** | Manhwa is drawn as one tall strip; Tsumiru and Komic both special-case webtoons to continuous scroll, and Asura/Webtoon audiences read vertically. Paged modes exist for chapters drawn as spreads. |
| **Tap zones off by default in long strip, on in paged** | Komic: webtoon mode disables tap areas; raptormanga's guidance is explicit about accidental page turns mid-panel. Turning them on is one tap in settings. |
| **Controls auto-hide after 3 s, return on tap / edge pointer / `h`** | Omoi's finding that hidden controls hurt learnability, balanced with Boundless's immersion goal. Compromise: they start visible, a one-time hint explains the shortcuts, and the position rail stays visible even when the chrome is hidden. |
| **Hold-to-stop on auto-scroll, not just a speed slider** | Boundless: panels aren't evenly sized so no fixed speed is right everywhere; pausing with the thumb already on the glass is the real control. |
| **Precise resume: page + scroll percent per chapter** | Boundless "precise resume", techinterview "save scroll position per chapter", Tsumiru/others doing it server-side. Here it is localStorage, with a regression guard so a stale tab can't rewind your position. |
| **Cross-chapter continuation as an end card + optional auto-advance** | Boundless does it inside the same scroll; Tsumiru continues automatically and prints "There's no next chapter" at the end. Doing it in the same scroll would require fetching the next chapter client-side; instead the end card carries the action, keeps the per-session auto-advance toggle next to it, and the last chapter says there is no next chapter. |
| **Fit modes + max strip width cap** | MangaDex users' fit-mode debates and Tsumiru's "long strip scale / maximum width" — a fixed 880 px default with a 480–1200 px slider (still capped by the viewport). |
| **Page-number overlay + ticks on the scrubber** | Tsumiru's "show page number"; page ticks give a sense of chapter length, which long strips otherwise hide completely. |
| **Reader chrome gets its own ink and surfaces** | Clean-mode architecture: the chrome floats over arbitrary page content, so it uses its own colours (`chrome-ink`, `chrome-surface`) rather than theme tokens that assume the app background. |
| **Dark canvas instead of pure black** | Reader guidance for OLED + long sessions; page imagery sits on `#05050a`, app canvas on `#0a0a0e`. |

## Explicitly not taken (yet)

* **Per-series settings override** (Tsumiru stores them server-side). Needs a backend; noted in the
  roadmap rather than faked locally.
* **Virtualized scroll.** Techinterview describes only mounting nearby pages. Long strips here use
  native lazy loading (`loading="lazy"`, first two pages eager) — correct for a ≤12-page demo
  chapter, insufficient for a 200-page strip, so it is listed as a limitation rather than claimed
  as a feature.
* **Image filters, crop borders, wide-page split/rotate, double-page spread.** All present in
  Tsumiru; all are real work with real edge cases, so they are in the roadmap table instead of
  half-implemented.
* **Source scraping.** Suwayomi's model is a server plus extensions; this app deliberately reads a
  manifest you control.
