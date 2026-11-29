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
import {
  DEFAULT_PREFS,
  READER_BG_COLORS,
  type Prefs,
  type ReaderPrefs,
} from "@/lib/types";

const STORAGE_KEY = "pwm:prefs:v1";

interface PrefsContextValue {
  prefs: Prefs;
  /** True once the stored prefs have been read (avoids acting on defaults). */
  ready: boolean;
  patchReader: (patch: Partial<ReaderPrefs>) => void;
  setTheme: (theme: Prefs["theme"]) => void;
  setAccent: (accent: string) => void;
  resetReader: () => void;
}

const PrefsContext = createContext<PrefsContextValue | null>(null);

function mergePrefs(raw: unknown): Prefs {
  if (!raw || typeof raw !== "object") return DEFAULT_PREFS;
  const p = raw as Partial<Prefs>;
  return {
    theme: p.theme === "light" ? "light" : "dark",
    accent: typeof p.accent === "string" && p.accent ? p.accent : DEFAULT_PREFS.accent,
    reader: { ...DEFAULT_PREFS.reader, ...(p.reader ?? {}) },
  };
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setPrefs(mergePrefs(JSON.parse(raw)));
    } catch {
      /* corrupt payload — keep defaults */
    }
    setReady(true);
  }, []);

  // Persist + push the theme onto <html> so CSS tokens switch in one frame.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("light", prefs.theme === "light");
    root.style.setProperty("--accent", prefs.accent);
    root.style.setProperty(
      "--reader-bg",
      READER_BG_COLORS[prefs.reader.background]?.color ?? READER_BG_COLORS.black.color,
    );
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", prefs.theme === "light" ? "#ffffff" : "#0a0a0e");
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      /* private mode */
    }
  }, [prefs]);

  const patchReader = useCallback((patch: Partial<ReaderPrefs>) => {
    setPrefs((prev) => ({ ...prev, reader: { ...prev.reader, ...patch } }));
  }, []);

  const setTheme = useCallback((theme: Prefs["theme"]) => {
    setPrefs((prev) => ({ ...prev, theme }));
  }, []);

  const setAccent = useCallback((accent: string) => {
    setPrefs((prev) => ({ ...prev, accent }));
  }, []);

  const resetReader = useCallback(() => {
    setPrefs((prev) => ({ ...prev, reader: DEFAULT_PREFS.reader }));
  }, []);

  const value = useMemo(
    () => ({ prefs, ready, patchReader, setTheme, setAccent, resetReader }),
    [prefs, ready, patchReader, setTheme, setAccent, resetReader],
  );

  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs(): PrefsContextValue {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error("usePrefs must be used inside <PrefsProvider>");
  return ctx;
}

/** Reader prefs only — the common case inside the reader. */
export function useReaderPrefs(): [ReaderPrefs, (patch: Partial<ReaderPrefs>) => void] {
  const { prefs, patchReader } = usePrefs();
  return [prefs.reader, patchReader];
}
