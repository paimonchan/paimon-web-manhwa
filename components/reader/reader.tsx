"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn, clamp, percent as toPercent } from "@/lib/utils";
import { usePrefs } from "@/lib/prefs";
import { useLibrary } from "@/lib/library";
import { useFullscreen, useHotkeys, useLockBodyScroll, useWakeLock } from "@/lib/hooks";
import { WebtoonStrip } from "@/components/reader/webtoon-strip";
import { PagedView } from "@/components/reader/paged-view";
import { ReaderSettings } from "@/components/reader/reader-settings";
import { Badge, Button, IconButton, useToast } from "@/components/ui/primitives";
import {
  IconBookmark,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconExpand,
  IconKeyboard,
  IconPause,
  IconPlay,
  IconSettings,
  IconShrink,
  IconX,
} from "@/components/ui/icons";
import type { ReaderMode } from "@/lib/types";

export interface ReaderData {
  series: { slug: string; title: string; cover: string; hue: number };
  chapter: { number: number; title: string; pages: string[]; releasedAt: string; scanlator?: string };
  chapters: { number: number; title: string }[];
  prev: number | null;
  next: number | null;
}

type SettingsTab = "mode" | "display" | "keys";

export function Reader({ data, initialPage }: { data: ReaderData; initialPage: number }) {
  const { prefs, patchReader } = usePrefs();
  const r = prefs.reader;
  const isStrip = r.mode === "webtoon" || r.mode === "webtoon-gaps";
  const pages = data.chapter.pages;
  const total = Math.max(1, pages.length);

  const [page, setPage] = useState(clamp(initialPage, 0, total - 1));
  const [pct, setPct] = useState(0);
  const [chrome, setChrome] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("mode");
  const [autoScroll, setAutoScroll] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  const scroller = useRef<HTMLDivElement>(null);
  const saveTimer = useRef<number | undefined>(undefined);
  const { ready: libraryReady, getProgress, saveProgress, markRead, isRead, isBookmarked, toggleBookmark } = useLibrary();
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen(scroller);
  const wakeLocked = useWakeLock(r.keepScreenOn);
  // The reader owns the viewport: never let the page behind it scroll.
  useLockBodyScroll(true);
  const toast = useToast();
  const router = useRouter();

  const read = isRead(data.series.slug, data.chapter.number);
  const bookmarked = isBookmarked(data.series.slug);

  const goChapter = useCallback(
    (n: number | null) => {
      if (!n) return;
      router.push(`/read/${data.series.slug}/${n}`);
    },
    [router, data.series.slug],
  );

  const persist = useCallback(
    (pageIndex: number, percent: number, immediate = false) => {
      window.clearTimeout(saveTimer.current);
      const run = () =>
        saveProgress({
          slug: data.series.slug,
          chapter: data.chapter.number,
          page: pageIndex,
          percent: Math.round(percent),
        });
      if (immediate) run();
      else saveTimer.current = window.setTimeout(run, 350);
    },
    [data.chapter.number, data.series.slug, saveProgress],
  );

  /* --- restore position once, after storage is read and the strip laid out -- */
  useEffect(() => {
    // Wait for the library store: acting before it hydrates would both skip the
    // resume and overwrite the saved position with zeros.
    if (!libraryReady) return;
    const el = scroller.current;
    const stored = getProgress(data.series.slug);
    const sameChapter = stored?.chapter === data.chapter.number;
    const targetPage = initialPage > 0 ? initialPage : sameChapter ? (stored?.page ?? 0) : 0;
    const targetPercent = initialPage > 0 ? 0 : sameChapter ? (stored?.percent ?? 0) : 0;

    persist(targetPage, targetPercent, true);
    if (!el || !isStrip) return;

    let done = false;
    const apply = () => {
      if (done || !el) return;
      const max = Math.max(0, el.scrollHeight - el.clientHeight);
      // Prefer the exact scroll percentage — page-aligned jumping is a visible
      // little lie when you stopped mid-panel. Fall back to the page top when
      // the chapter was only ever opened.
      if (targetPercent > 0 && max > 0) {
        el.scrollTop = (max * targetPercent) / 100;
        done = true;
        return;
      }
      if (targetPage > 0) {
        const node = el.querySelector<HTMLElement>(`[data-page="${targetPage}"]`);
        if (node) {
          el.scrollTop = node.offsetTop;
          done = true;
        }
      }
    };
    const raf = requestAnimationFrame(apply);
    const t1 = window.setTimeout(apply, 250);
    const t2 = window.setTimeout(apply, 900);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [libraryReady, data.series.slug, data.chapter.number]);

  /* --- progress tracking (strip) ---------------------------------------- */
  useEffect(() => {
    const el = scroller.current;
    if (!el || !isStrip || !libraryReady) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const max = Math.max(1, el.scrollHeight - el.clientHeight);
        const p = toPercent(el.scrollTop, max);
        const nodes = el.querySelectorAll<HTMLElement>("[data-page]");
        const anchor = el.scrollTop + el.clientHeight * 0.35;
        let idx = 0;
        nodes.forEach((n) => {
          if (n.offsetTop <= anchor) idx = Number(n.dataset.page);
        });
        setPage(idx);
        setPct(p);
        persist(idx, p);
        if (p >= 95 && !isRead(data.series.slug, data.chapter.number)) {
          markRead(data.series.slug, data.chapter.number, true);
        }
      });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [isStrip, libraryReady, persist, markRead, isRead, data.series.slug, data.chapter.number]);

  /* --- paged mode: chrome + progress bookkeeping ------------------------ */
  useEffect(() => {
    if (isStrip || !libraryReady) return;
    const p = toPercent(page, total - 1);
    setPct(p);
    persist(page, page >= total - 1 ? 100 : p);
    if (page >= total - 1) markRead(data.series.slug, data.chapter.number, true);
  }, [page, isStrip, libraryReady, total, persist, markRead, data.series.slug, data.chapter.number]);

  /* --- auto-hide chrome ------------------------------------------------- */
  useEffect(() => {
    if (!chrome || settingsOpen || autoScroll) return;
    const t = window.setTimeout(() => setChrome(false), 3200);
    return () => window.clearTimeout(t);
  }, [chrome, settingsOpen, autoScroll]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (e.clientY < 88 || e.clientY > window.innerHeight - 88) setChrome(true);
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  /* --- auto-scroll (strip) --------------------------------------------- */
  useEffect(() => {
    if (!autoScroll || !isStrip) return;
    const el = scroller.current;
    if (!el) return;
    let raf = 0;
    let held = false;
    const step = () => {
      if (!held) {
        el.scrollTop += r.autoScrollSpeed;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) {
          setAutoScroll(false);
          setChrome(true);
          return;
        }
      }
      raf = requestAnimationFrame(step);
    };
    const hold = () => {
      held = true;
    };
    const release = () => {
      held = false;
    };
    const stop = () => setAutoScroll(false);
    raf = requestAnimationFrame(step);
    el.addEventListener("pointerdown", hold);
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);
    el.addEventListener("wheel", stop, { passive: true });
    el.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("keydown", stop);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", hold);
      el.removeEventListener("pointerup", release);
      el.removeEventListener("pointercancel", release);
      el.removeEventListener("wheel", stop);
      el.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", stop);
    };
  }, [autoScroll, isStrip, r.autoScrollSpeed]);

  /* --- auto-advance (paged) ------------------------------------------- */
  useEffect(() => {
    if (!autoAdvance || isStrip) return;
    const t = window.setInterval(() => {
      setPage((p) => {
        if (p + 1 < total) return p + 1;
        if (data.next) goChapter(data.next);
        return p;
      });
    }, r.autoAdvanceSpeed * 1000);
    return () => window.clearInterval(t);
  }, [autoAdvance, isStrip, r.autoAdvanceSpeed, total, data.next, goChapter]);

  /* --- affordances ----------------------------------------------------- */
  const scrollScreen = useCallback((dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ top: dir * el.clientHeight * 0.88, behavior: "smooth" });
  }, []);

  const nextPage = useCallback(() => {
    if (isStrip) scrollScreen(1);
    else
      setPage((p) => {
        if (p + 1 < total) return p + 1;
        return p;
      });
  }, [isStrip, scrollScreen, total]);

  const prevPage = useCallback(() => {
    if (isStrip) scrollScreen(-1);
    else setPage((p) => Math.max(0, p - 1));
  }, [isStrip, scrollScreen]);

  const jumpToPercent = useCallback(
    (value: number) => {
      const el = scroller.current;
      if (!el || !isStrip) return;
      const max = Math.max(0, el.scrollHeight - el.clientHeight);
      el.scrollTop = (max * value) / 100;
    },
    [isStrip],
  );

  const openSettings = useCallback((tab: SettingsTab = "mode") => {
    setSettingsTab(tab);
    setSettingsOpen(true);
    setChrome(true);
  }, []);

  const toggleChrome = useCallback(() => setChrome((v) => !v), []);

  useHotkeys({
    ArrowDown: (e) => {
      e.preventDefault();
      nextPage();
    },
    ArrowRight: (e) => {
      e.preventDefault();
      nextPage();
    },
    ArrowUp: (e) => {
      e.preventDefault();
      prevPage();
    },
    ArrowLeft: (e) => {
      e.preventDefault();
      prevPage();
    },
    PageDown: (e) => {
      e.preventDefault();
      nextPage();
    },
    PageUp: (e) => {
      e.preventDefault();
      prevPage();
    },
    Home: (e) => {
      e.preventDefault();
      if (isStrip) {
        setChrome(true);
        scroller.current?.scrollTo({ top: 0, behavior: "smooth" });
      } else setPage(0);
    },
    End: (e) => {
      e.preventDefault();
      if (isStrip)
        scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
      else setPage(total - 1);
    },
    j: () => nextPage(),
    k: () => prevPage(),
    n: () => goChapter(data.next),
    p: () => goChapter(data.prev),
    space: (e) => {
      e.preventDefault();
      if (isStrip) setAutoScroll((v) => !v);
      else if (autoAdvance) setAutoAdvance(false);
      else setAutoAdvance(true);
    },
    s: () => openSettings("mode"),
    f: () => void toggleFullscreen(),
    h: () => toggleChrome(),
    Escape: () => {
      if (settingsOpen) setSettingsOpen(false);
      else setChrome((v) => !v);
    },
    b: () => {
      const added = toggleBookmark(data.series.slug);
      toast({ title: added ? "Added to library" : "Removed from library", description: data.series.title });
    },
    m: () => {
      const nextRead = !read;
      markRead(data.series.slug, data.chapter.number, nextRead);
      toast({ title: nextRead ? "Marked as read" : "Marked as unread" });
    },
    "shift+?": () => openSettings("keys"),
    "?": () => openSettings("keys"),
  });

  /* --- preload the next chapter's first pages -------------------------- */
  useEffect(() => {
    if (!data.next) return;
    router.prefetch(`/read/${data.series.slug}/${data.next}`);
  }, [router, data.next, data.series.slug]);

  /* --- one-time affordance hint ---------------------------------------- */
  useEffect(() => {
    const show = window.setTimeout(() => {
      setHint("Space = auto-scroll · s = settings · h = hide controls");
      window.setTimeout(() => setHint(null), 5200);
    }, 3400);
    return () => window.clearTimeout(show);
  }, []);

  const showTapZones = r.tapZones !== "off";
  const zones = useMemo(() => {
    if (!showTapZones) return null;
    switch (r.tapZones) {
      case "lr":
        return [
          { key: "l", style: { left: 0, width: "33.33%" }, action: prevPage },
          { key: "r", style: { right: 0, width: "33.33%" }, action: nextPage },
        ];
      case "kindle":
        return [
          { key: "l", style: { left: 0, width: "22%" }, action: prevPage },
          { key: "r", style: { left: "22%", right: 0 }, action: nextPage },
        ];
      case "edge":
        return [
          { key: "l", style: { left: 0, width: "12%" }, action: prevPage },
          { key: "r", style: { right: 0, width: "12%" }, action: nextPage },
        ];
      case "l-shape":
        return [
          { key: "l", style: { left: 0, top: 0, width: "38%", height: "42%" }, action: prevPage },
          { key: "r", style: { right: 0, bottom: 0, width: "52%", height: "58%" }, action: nextPage },
        ];
      default:
        return null;
    }
  }, [r.tapZones, showTapZones, nextPage, prevPage]);

  const pageLabel = `${page + 1} / ${total}`;

  return (
    <div
      ref={scroller}
      className={cn(
        "fixed inset-0 z-50 flex flex-col",
        isStrip ? "reader-scroll overflow-y-auto" : "overflow-hidden",
      )}
      style={{
        backgroundColor: "var(--reader-bg)",
        ["--reader-page-width" as string]: r.fit === "original" ? "auto" : `${r.maxWidth}px`,
      }}
      onClick={(e) => {
        // Clicking empty space (not a control) toggles the chrome — the oldest
        // reader idiom there is. Controls opt out with data-tap="control".
        if ((e.target as HTMLElement).closest('[data-tap="control"]')) return;
        toggleChrome();
      }}
    >
      {/* header */}
      <header
        className={cn(
          "chrome-surface chrome-ink fixed inset-x-0 top-0 z-30 border-b border-white/10 transition-transform duration-300",
          chrome ? "translate-y-0" : "-translate-y-full",
        )}
      >
        <div className="safe-t mx-auto flex h-14 max-w-[1400px] items-center gap-2 px-2 sm:px-4">
          <IconButton
            label="Back to series"
            className="text-white hover:bg-white/10"
            data-tap="control"
            onClick={() => router.push(`/series/${data.series.slug}`)}
          >
            <IconX size={19} />
          </IconButton>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold">{data.series.title}</p>
            <p className="truncate text-[11px] opacity-70 sm:hidden">
              Ch. {data.chapter.number} — {data.chapter.title}
            </p>
          </div>

          <label className="relative hidden sm:block">
            <span className="sr-only">Jump to chapter</span>
            <select
              value={data.chapter.number}
              data-tap="control"
              onChange={(e) => goChapter(Number(e.target.value))}
              className="h-9 appearance-none rounded-lg border border-white/15 bg-black/40 pl-3 pr-8 text-[12.5px] font-medium text-white"
            >
              {data.chapters.map((c) => (
                <option key={c.number} value={c.number} className="bg-black text-white">
                  Ch. {c.number} — {c.title}
                </option>
              ))}
            </select>
            <IconChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </label>

          <IconButton
            label={read ? "Mark chapter unread" : "Mark chapter read"}
            className="text-white hover:bg-white/10"
            data-tap="control"
            onClick={() => {
              markRead(data.series.slug, data.chapter.number, !read);
              toast({ title: read ? "Marked as unread" : "Marked as read" });
            }}
          >
            <IconCheck size={18} className={read ? "text-ok" : undefined} />
          </IconButton>
          <IconButton
            label={bookmarked ? "Remove from library" : "Add to library"}
            className="text-white hover:bg-white/10"
            data-tap="control"
            onClick={() => {
              const added = toggleBookmark(data.series.slug);
              toast({ title: added ? "Added to library" : "Removed from library" });
            }}
          >
            <IconBookmark size={18} filled={bookmarked} />
          </IconButton>
          <IconButton
            label="Reader settings (s)"
            className="text-white hover:bg-white/10"
            data-tap="control"
            onClick={() => openSettings("mode")}
          >
            <IconSettings size={18} />
          </IconButton>
          <IconButton
            label={isFullscreen ? "Exit fullscreen (f)" : "Fullscreen (f)"}
            className="text-white hover:bg-white/10"
            data-tap="control"
            onClick={() => void toggleFullscreen()}
          >
            {isFullscreen ? <IconShrink size={18} /> : <IconExpand size={18} />}
          </IconButton>
        </div>
      </header>

      {/* content */}
      <div className="min-h-0 flex-1">
        {isStrip ? (
          <>
            {data.chapter.pages.length === 0 ? (
              <p className="chrome-ink p-10 text-center text-sm">This chapter has no pages yet.</p>
            ) : (
              <WebtoonStrip
                pages={pages}
                gap={r.mode === "webtoon-gaps"}
                fit={r.fit}
                brightness={r.brightness}
                showPageNumber={r.showPageNumber}
                currentPage={page}
              />
            )}

            <section className="mx-auto w-full max-w-xl px-4 pb-[26vh] pt-10 text-center">
              <div className="card border-white/10 bg-black/40 p-6 backdrop-blur-md">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-accent-hover">
                  End of chapter {data.chapter.number}
                </p>
                <h2 className="mt-2 text-lg font-semibold text-white">{data.chapter.title}</h2>
                {data.next ? (
                  <>
                    <p className="mt-1.5 text-[13px] text-white/70">
                      Next up — chapter {data.next}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <Button
                        variant="primary"
                        size="md"
                        data-tap="control"
                        onClick={() => goChapter(data.next)}
                      >
                        Continue to ch. {data.next}
                        <IconChevronRight size={16} />
                      </Button>
                      <Button
                        variant="outline"
                        size="md"
                        className="border-white/25 text-white hover:bg-white/10"
                        data-tap="control"
                        onClick={() => setAutoAdvance((v) => !v)}
                        aria-pressed={autoAdvance}
                      >
                        {autoAdvance ? "Auto-advance on" : "Auto-advance off"}
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className="mt-2 text-[13px] text-white/70">
                    There&apos;s no next chapter yet — this is the latest release.
                  </p>
                )}
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  <Link
                    href={`/series/${data.series.slug}`}
                    data-tap="control"
                    className="text-[12.5px] font-medium text-white/80 underline decoration-white/30 hover:text-white"
                  >
                    Back to {data.series.title}
                  </Link>
                  {data.next && autoAdvance && (
                    <Badge tone="accent">auto-advancing…</Badge>
                  )}
                </div>
              </div>
            </section>
          </>
        ) : pages.length === 0 ? (
          <p className="chrome-ink p-10 text-center text-sm">This chapter has no pages yet.</p>
        ) : (
          <PagedView
            pages={pages}
            index={page}
            mode={r.mode as Extract<ReaderMode, "paged-ltr" | "paged-rtl" | "paged-vertical">}
            fit={r.fit}
            brightness={r.brightness}
            onIndexChange={setPage}
            onEdge={(dir) => {
              if (dir === 1 && data.next) goChapter(data.next);
              if (dir === -1 && data.prev) goChapter(data.prev);
            }}
          />
        )}
      </div>

      {/* tap zones */}
      {zones?.map((z) => (
        <button
          key={z.key}
          type="button"
          aria-label={z.key === "l" ? "Previous page" : "Next page"}
          onClick={(e) => {
            e.stopPropagation();
            z.action();
          }}
          style={z.style}
          className="tap-zone bg-transparent"
        />
      ))}

      {/* side rail — position stays visible even with the chrome hidden */}
      {isStrip && (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none fixed right-3 top-1/2 z-20 hidden h-[46vh] w-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-white/15 lg:block",
            chrome && "opacity-0",
          )}
        >
          <span
            className="block w-full rounded-full bg-accent transition-[height] duration-200"
            style={{ height: `${Math.max(4, pct)}%` }}
          />
        </div>
      )}

      {/* footer */}
      <footer
        className={cn(
          "chrome-surface chrome-ink safe-b fixed inset-x-0 bottom-0 z-30 border-t border-white/10 transition-transform duration-300",
          chrome ? "translate-y-0" : "translate-y-full",
        )}
      >
        <div className="mx-auto max-w-[1400px] px-3 pt-3 sm:px-4">
          <div className="flex items-center gap-3">
            <span className="shrink-0 text-[11.5px] font-semibold tabular-nums opacity-80">
              {pageLabel}
            </span>
            <div className="relative min-w-0 flex-1">
              <input
                type="range"
                min={0}
                max={100}
                value={isStrip ? pct : toPercent(page, total - 1)}
                data-tap="control"
                aria-label={isStrip ? "Scroll position" : "Page position"}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (isStrip) jumpToPercent(v);
                  else setPage(Math.round((v / 100) * (total - 1)));
                }}
                className="h-6 w-full cursor-pointer appearance-none bg-transparent accent-[var(--accent)]"
              />
              {!isStrip && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2">
                  {Array.from({ length: Math.min(total, 30) }, (_, i) => (
                    <span
                      key={i}
                      className="absolute h-1.5 w-px bg-white/35"
                      style={{ left: `${(i / Math.max(1, total - 1)) * 100}%` }}
                    />
                  ))}
                </div>
              )}
            </div>
            <span className="hidden shrink-0 text-[11px] opacity-70 sm:block">{pct}%</span>

            <IconButton
              label={autoScroll || autoAdvance ? "Stop auto-scroll (space)" : "Start auto-scroll (space)"}
              className="text-white hover:bg-white/10"
              data-tap="control"
              onClick={() => {
                if (isStrip) setAutoScroll((v) => !v);
                else setAutoAdvance((v) => !v);
              }}
            >
              {autoScroll || autoAdvance ? <IconPause size={17} /> : <IconPlay size={17} />}
            </IconButton>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 pb-2">
            <Button
              variant="ghost"
              size="sm"
              className="text-white hover:bg-white/10"
              data-tap="control"
              disabled={!data.prev}
              onClick={() => goChapter(data.prev)}
            >
              <IconChevronLeft size={16} />
              Prev chapter
            </Button>

            <div className="flex items-center gap-1.5">
              <IconButton
                label="Keyboard shortcuts"
                className="text-white hover:bg-white/10"
                data-tap="control"
                onClick={() => openSettings("keys")}
              >
                <IconKeyboard size={17} />
              </IconButton>
              {wakeLocked && <Badge tone="ok">screen awake</Badge>}
            </div>

            <Button
              variant="ghost"
              size="sm"
              className="text-white hover:bg-white/10"
              data-tap="control"
              disabled={!data.next}
              onClick={() => goChapter(data.next)}
            >
              Next chapter
              <IconChevronRight size={16} />
            </Button>
          </div>
        </div>
      </footer>

      {/* first-run hint */}
      {hint && (
        <div className="chrome-surface chrome-ink pointer-events-none fixed bottom-28 left-1/2 z-40 -translate-x-1/2 rounded-full px-5 py-3 text-[13px] font-medium">
          {hint}
        </div>
      )}

      <ReaderSettings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        initialTab={settingsTab}
      />
    </div>
  );
}
