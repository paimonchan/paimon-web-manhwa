export type SeriesStatus = "Ongoing" | "Completed" | "Hiatus";
export type SeriesType = "Manhwa" | "Manhua" | "Manga";

export interface Chapter {
  /** 1-based chapter number. */
  number: number;
  title: string;
  /** ISO date (YYYY-MM-DD). */
  releasedAt: string;
  scanlator?: string;
  /** Image URLs, in reading order. The only place a real host has to be wired in. */
  pages: string[];
}

/** Everything a card / list / search result needs — no chapter payload. */
export interface SeriesSummary {
  slug: string;
  title: string;
  altTitles: string[];
  author: string;
  artist: string;
  type: SeriesType;
  status: SeriesStatus;
  year: number;
  rating: number;
  votes: number;
  views: number;
  bookmarks: number;
  hue: number;
  featured: boolean;
  tags: string[];
  synopsis: string;
  cover: string;
  banner: string;
  updatedAt: string;
  chapterCount: number;
  latestChapter: number;
  /** Total pages across all chapters — used for reading-time estimates. */
  pageCount: number;
}

export interface Series extends SeriesSummary {
  chapters: Chapter[];
}

/** Trimmed record used by client-side search (command palette, header search). */
export interface SearchDoc {
  slug: string;
  title: string;
  altTitles: string[];
  author: string;
  tags: string[];
  cover: string;
  hue: number;
  type: SeriesType;
  status: SeriesStatus;
  latestChapter: number;
  updatedAt: string;
}

export interface Catalog {
  generatedAt: string;
  series: Series[];
}

export type SortKey = "latest" | "popular" | "rating" | "bookmarks" | "title" | "year";

export interface BrowseQuery {
  q: string;
  tags: string[];
  types: SeriesType[];
  statuses: SeriesStatus[];
  year: number | null;
  minRating: number | null;
  sort: SortKey;
  view: "grid" | "list" | "compact";
}

export const SORT_LABELS: Record<SortKey, string> = {
  latest: "Latest update",
  popular: "Most read",
  rating: "Highest rated",
  bookmarks: "Most bookmarked",
  title: "Title (A–Z)",
  year: "Newest release",
};

export const READER_MODES = [
  "webtoon",
  "webtoon-gaps",
  "paged-rtl",
  "paged-ltr",
  "paged-vertical",
] as const;
export type ReaderMode = (typeof READER_MODES)[number];

export const READER_MODE_LABELS: Record<ReaderMode, { title: string; hint: string }> = {
  webtoon: { title: "Long strip", hint: "Continuous vertical scroll — best for manhwa" },
  "webtoon-gaps": { title: "Long strip · gaps", hint: "Same, with a breathing gap between pages" },
  "paged-rtl": { title: "Paged · right to left", hint: "Traditional manga order" },
  "paged-ltr": { title: "Paged · left to right", hint: "Western reading order" },
  "paged-vertical": { title: "Paged · vertical", hint: "One page at a time, turning down" },
};

export const FIT_MODES = ["width", "height", "screen", "original"] as const;
export type FitMode = (typeof FIT_MODES)[number];

export const FIT_LABELS: Record<FitMode, string> = {
  width: "Fit width",
  height: "Fit height",
  screen: "Fit screen",
  original: "Original size",
};

export const READER_BACKGROUNDS = ["black", "charcoal", "sepia", "white"] as const;
export type ReaderBackground = (typeof READER_BACKGROUNDS)[number];

export const READER_BG_COLORS: Record<ReaderBackground, { label: string; color: string }> = {
  black: { label: "Black", color: "#05050a" },
  charcoal: { label: "Charcoal", color: "#1c1c22" },
  sepia: { label: "Sepia", color: "#211a12" },
  white: { label: "White", color: "#d9d9e0" },
};

export const TAP_ZONE_PRESETS = ["lr", "kindle", "l-shape", "edge", "off"] as const;
export type TapZonePreset = (typeof TAP_ZONE_PRESETS)[number];

export const TAP_ZONE_LABELS: Record<TapZonePreset, { title: string; hint: string }> = {
  lr: { title: "Left / right", hint: "Thirds — left back, right forward, middle chrome" },
  kindle: { title: "Kindle style", hint: "Wide forward zone, thin back strip" },
  "l-shape": { title: "L-shape", hint: "Thumb reach — back top-left, forward bottom-right" },
  edge: { title: "Edges", hint: "Only the outer bands turn pages" },
  off: { title: "Disabled", hint: "Taps only toggle the chrome (best for long strips)" },
};

export interface ReaderPrefs {
  mode: ReaderMode;
  fit: FitMode;
  /** Long-strip width cap in px (`0` = follow the viewport). */
  maxWidth: number;
  background: ReaderBackground;
  brightness: number;
  autoScrollSpeed: number;
  tapZones: TapZonePreset;
  showPageNumber: boolean;
  keepScreenOn: boolean;
  rightToLeft: boolean;
  /** Seconds between steps in paged auto-advance. */
  autoAdvanceSpeed: number;
}

export interface Prefs {
  theme: "dark" | "light";
  accent: string;
  reader: ReaderPrefs;
}

export const DEFAULT_ACCENT = "#8b5cf6";

export const ACCENT_CHOICES: { name: string; value: string }[] = [
  { name: "Violet", value: "#8b5cf6" },
  { name: "Azure", value: "#3b82f6" },
  { name: "Emerald", value: "#10b981" },
  { name: "Amber", value: "#f59e0b" },
  { name: "Rose", value: "#f43f5e" },
  { name: "Slate", value: "#64748b" },
];

export const DEFAULT_PREFS: Prefs = {
  theme: "dark",
  accent: DEFAULT_ACCENT,
  reader: {
    mode: "webtoon",
    fit: "width",
    maxWidth: 880,
    background: "black",
    brightness: 100,
    autoScrollSpeed: 6,
    tapZones: "off",
    showPageNumber: true,
    keepScreenOn: false,
    rightToLeft: true,
    autoAdvanceSpeed: 5,
  },
};

export interface ReadingProgress {
  slug: string;
  chapter: number;
  /** 0-based index of the page in view. */
  page: number;
  /** 0–100 overall position inside the chapter. */
  percent: number;
  updatedAt: number;
}

export interface HistoryEntry {
  slug: string;
  chapter: number;
  at: number;
}

export interface LibraryState {
  bookmarks: string[];
  progress: Record<string, ReadingProgress>;
  readChapters: Record<string, number[]>;
  history: HistoryEntry[];
}
