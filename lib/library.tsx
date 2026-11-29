"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { progressKey } from "@/lib/utils";
import type { HistoryEntry, LibraryState, ReadingProgress } from "@/lib/types";

const STORAGE_KEY = "pwm:library:v1";
const HISTORY_LIMIT = 60;

const EMPTY: LibraryState = { bookmarks: [], progress: {}, readChapters: {}, history: [] };

interface LibraryContextValue extends LibraryState {
  ready: boolean;
  isBookmarked: (slug: string) => boolean;
  toggleBookmark: (slug: string) => boolean;
  getProgress: (slug: string) => ReadingProgress | undefined;
  saveProgress: (p: Omit<ReadingProgress, "updatedAt">) => void;
  isRead: (slug: string, chapter: number) => boolean;
  /** Chapters of a series that are marked read. */
  readFor: (slug: string) => number[];
  markRead: (slug: string, chapter: number, read?: boolean) => void;
  markRangeRead: (slug: string, chapters: number[], read?: boolean) => void;
  clearProgress: (slug: string) => void;
  clearHistory: () => void;
  history: HistoryEntry[];
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

function merge(raw: unknown): LibraryState {
  if (!raw || typeof raw !== "object") return EMPTY;
  const s = raw as Partial<LibraryState>;
  return {
    bookmarks: Array.isArray(s.bookmarks) ? s.bookmarks.filter((x) => typeof x === "string") : [],
    progress: s.progress && typeof s.progress === "object" ? s.progress : {},
    readChapters:
      s.readChapters && typeof s.readChapters === "object" ? s.readChapters : {},
    history: Array.isArray(s.history) ? s.history.slice(0, HISTORY_LIMIT) : [],
  };
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LibraryState>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setState(merge(JSON.parse(raw)));
    } catch {
      /* corrupt payload — start clean */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* quota / private mode */
    }
  }, [state, ready]);

  const isBookmarked = useCallback(
    (slug: string) => state.bookmarks.includes(slug),
    [state.bookmarks],
  );

  const toggleBookmark = useCallback((slug: string) => {
    let added = false;
    setState((prev) => {
      const has = prev.bookmarks.includes(slug);
      added = !has;
      return {
        ...prev,
        bookmarks: has ? prev.bookmarks.filter((s) => s !== slug) : [slug, ...prev.bookmarks],
      };
    });
    return added;
  }, []);

  const getProgress = useCallback(
    (slug: string) => state.progress[slug],
    [state.progress],
  );

  const saveProgress = useCallback((p: Omit<ReadingProgress, "updatedAt">) => {
    setState((prev) => {
      const existing = prev.progress[p.slug];
      const next: ReadingProgress = { ...p, updatedAt: Date.now() };
      // Ignore regressions from a stale tab mid-scroll, but always accept a
      // chapter change (that is a deliberate jump, not a scroll event).
      if (
        existing &&
        existing.chapter === p.chapter &&
        p.percent + 2 < existing.percent
      ) {
        return prev;
      }
      const history: HistoryEntry[] = [
        { slug: p.slug, chapter: p.chapter, at: Date.now() },
        ...prev.history.filter((h) => !(h.slug === p.slug && h.chapter === p.chapter)),
      ].slice(0, HISTORY_LIMIT);

      return { ...prev, progress: { ...prev.progress, [p.slug]: next }, history };
    });
  }, []);

  const isRead = useCallback(
    (slug: string, chapter: number) => (state.readChapters[slug] ?? []).includes(chapter),
    [state.readChapters],
  );

  const readFor = useCallback(
    (slug: string) => state.readChapters[slug] ?? [],
    [state.readChapters],
  );

  const markRead = useCallback((slug: string, chapter: number, read = true) => {
    setState((prev) => {
      const current = prev.readChapters[slug] ?? [];
      const has = current.includes(chapter);
      if (read === has) return prev;
      const next = read
        ? [...current, chapter].sort((a, b) => a - b)
        : current.filter((n) => n !== chapter);
      return { ...prev, readChapters: { ...prev.readChapters, [slug]: next } };
    });
  }, []);

  const markRangeRead = useCallback((slug: string, chapters: number[], read = true) => {
    setState((prev) => {
      const current = new Set(prev.readChapters[slug] ?? []);
      for (const n of chapters) {
        if (read) current.add(n);
        else current.delete(n);
      }
      return {
        ...prev,
        readChapters: { ...prev.readChapters, [slug]: [...current].sort((a, b) => a - b) },
      };
    });
  }, []);

  const clearProgress = useCallback((slug: string) => {
    setState((prev) => {
      const progress = { ...prev.progress };
      delete progress[slug];
      const readChapters = { ...prev.readChapters };
      delete readChapters[slug];
      return {
        ...prev,
        progress,
        readChapters,
        history: prev.history.filter((h) => h.slug !== slug),
      };
    });
  }, []);

  const clearHistory = useCallback(() => {
    setState((prev) => ({ ...prev, history: [], progress: {} }));
  }, []);

  const value = useMemo<LibraryContextValue>(
    () => ({
      ...state,
      ready,
      isBookmarked,
      toggleBookmark,
      getProgress,
      saveProgress,
      isRead,
      readFor,
      markRead,
      markRangeRead,
      clearProgress,
      clearHistory,
    }),
    [
      state,
      ready,
      isBookmarked,
      toggleBookmark,
      getProgress,
      saveProgress,
      isRead,
      readFor,
      markRead,
      markRangeRead,
      clearProgress,
      clearHistory,
    ],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryContextValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used inside <LibraryProvider>");
  return ctx;
}

export { progressKey };
