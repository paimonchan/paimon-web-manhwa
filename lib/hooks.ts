"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/** SSR-safe media query subscription. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(query);
    setMatches(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);

  return matches;
}

export function useDebouncedValue<T>(value: T, delay = 180): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export interface HotkeyMap {
  [combo: string]: (e: KeyboardEvent) => void;
}

/**
 * Keyboard shortcuts. `combo` is written as `mod+k`, `shift+?`, `ArrowDown`,
 * `Escape`, ` `/`space`. `mod` = ⌘ on macOS, Ctrl elsewhere.
 */
export function useHotkeys(map: HotkeyMap, enabled = true) {
  const ref = useRef(map);
  ref.current = map;

  useEffect(() => {
    if (!enabled) return;
    const isMac =
      typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform ?? "");

    function handler(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable ||
          target.getAttribute("role") === "textbox");

      const parts: string[] = [];
      if (e.metaKey || e.ctrlKey) parts.push("mod");
      if (e.shiftKey) parts.push("shift");
      const key = e.key === " " ? "space" : e.key.length === 1 ? e.key.toLowerCase() : e.key;
      parts.push(key);
      const combo = parts.join("+");

      const handlerFn = ref.current[combo];
      if (!handlerFn) return;
      // Bare letters and space must not fire while the user types.
      const bareLetter = !e.metaKey && !e.ctrlKey && !e.altKey && parts.length === 1;
      if (typing && bareLetter && !["Escape"].includes(e.key)) return;

      handlerFn(e);
    }

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [enabled]);
}

/** Screen Wake Lock (reading without the phone sleeping). */
export function useWakeLock(enabled: boolean) {
  const sentinelRef = useRef<{ release: () => Promise<void> } | null>(null);
  const active = useMemo(
    () => enabled && typeof navigator !== "undefined" && "wakeLock" in navigator,
    [enabled],
  );

  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    async function acquire() {
      try {
        const nav = navigator as Navigator & {
          wakeLock: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
        };
        const sentinel = await nav.wakeLock.request("screen");
        if (cancelled) {
          void sentinel.release();
          return;
        }
        sentinelRef.current = sentinel;
      } catch {
        /* denied by the browser — not fatal */
      }
    }

    void acquire();
    const onVisible = () => {
      if (document.visibilityState === "visible") void acquire();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void sentinelRef.current?.release().catch(() => {});
      sentinelRef.current = null;
    };
  }, [active]);

  return active;
}

/** Fires when a click/tap lands outside the given element. */
export function useOnClickOutside(
  ref: React.RefObject<HTMLElement | null>,
  handler: () => void,
  enabled = true,
) {
  useEffect(() => {
    if (!enabled) return;
    function onDown(e: MouseEvent | TouchEvent) {
      const el = ref.current;
      if (!el) return;
      if (!el.contains(e.target as Node)) handler();
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [ref, handler, enabled]);
}

/** Locks body scroll while a modal/sheet owns the viewport. */
export function useLockBodyScroll(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [locked]);
}

/** Tracks a boolean that flips after `delay` ms of no calls (mobile tap hint). */
export function useTransientFlag(delay = 1200): [boolean, () => void] {
  const [on, setOn] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const ping = useCallback(() => {
    setOn(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOn(false), delay);
  }, [delay]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [on, ping];
}

/** Fullscreen API with live state. */
export function useFullscreen(target?: React.RefObject<HTMLElement | null>) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggle = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await (target?.current ?? document.documentElement).requestFullscreen();
      }
    } catch {
      /* unsupported / blocked */
    }
  }, [target]);

  return { isFullscreen, toggle };
}
