"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { cn, matchesSearch, relativeDate } from "@/lib/utils";
import { usePrefs } from "@/lib/prefs";
import {
  IconArrowRight,
  IconBookmark,
  IconCompass,
  IconLibrary,
  IconMoon,
  IconSearch,
  IconSettings,
  IconSun,
} from "@/components/ui/icons";
import type { SearchDoc } from "@/lib/types";

interface PaletteItem {
  id: string;
  group: "Series" | "Jump to" | "Actions";
  title: string;
  subtitle?: string;
  href?: string;
  cover?: string;
  run?: () => void;
}

export function CommandPalette({
  open,
  onClose,
  docs,
}: {
  open: boolean;
  onClose: () => void;
  docs: SearchDoc[];
}) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const router = useRouter();
  const { prefs, setTheme } = usePrefs();

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = previous;
    };
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim();
    const matched = docs
      .filter((d) => matchesSearch(d, q))
      .slice(0, 6)
      .map<PaletteItem>((d) => ({
        id: `series:${d.slug}`,
        group: "Series",
        title: d.title,
        subtitle: `${d.type} · ${d.latestChapter} chapters · updated ${relativeDate(d.updatedAt)}`,
        href: `/series/${d.slug}`,
        cover: d.cover,
      }));

    const jumps: PaletteItem[] = [
      { id: "jump:browse", group: "Jump to" as const, title: "Browse everything", href: "/browse", subtitle: "Filters, tags, sorting" },
      { id: "jump:library", group: "Jump to" as const, title: "My library", href: "/library", subtitle: "Bookmarks, history, progress" },
      { id: "jump:settings", group: "Jump to" as const, title: "Reader settings", href: "/settings", subtitle: "Modes, fit, tap zones" },
    ].filter((i) => !q || i.title.toLowerCase().includes(q.toLowerCase()));

    const actions: PaletteItem[] = [
      {
        id: "action:theme",
        group: "Actions" as const,
        title: prefs.theme === "dark" ? "Switch to light theme" : "Switch to dark theme",
        subtitle: "Applies immediately and is remembered",
        run: () => setTheme(prefs.theme === "dark" ? "light" : "dark"),
      },
    ].filter((i) => !q || i.title.toLowerCase().includes(q.toLowerCase()));

    const tagItems: PaletteItem[] = q
      ? Array.from(new Set(docs.flatMap((d) => d.tags)))
          .filter((t) => t.toLowerCase().includes(q.toLowerCase()))
          .slice(0, 3)
          .map((t) => ({
            id: `tag:${t}`,
            group: "Jump to" as const,
            title: `#${t}`,
            subtitle: "Browse this tag",
            href: `/browse?tags=${encodeURIComponent(t)}`,
          }))
      : [];

    return [...matched, ...jumps, ...tagItems, ...actions];
  }, [query, docs, prefs.theme, setTheme]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;

  function commit(item: PaletteItem | undefined) {
    if (!item) return;
    onClose();
    if (item.run) item.run();
    else if (item.href) router.push(item.href);
  }

  const groups = ["Series", "Jump to", "Actions"] as const;

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[10vh] pb-6">
      <button
        type="button"
        aria-label="Close search"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/65 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search manhwa"
        className="animate-float-in relative flex max-h-[70dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-line-strong bg-canvas shadow-pop"
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <IconSearch size={18} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                onClose();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((i) => Math.min(items.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                commit(items[active]);
              } else if (e.key === "Home") {
                setActive(0);
              } else if (e.key === "End") {
                setActive(items.length - 1);
              }
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={items[active]?.id}
            aria-label="Search manhwa"
            placeholder="Search title, author, tag… or jump somewhere"
            className="h-14 w-full bg-transparent text-[15px] text-ink outline-none placeholder:text-subtle"
          />
          <kbd className="hidden shrink-0 rounded border border-line bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-subtle sm:block">
            esc
          </kbd>
        </div>

        <ul
          id="palette-list"
          ref={listRef}
          role="listbox"
          aria-label="Results"
          className="scrollbar-slim flex-1 overflow-y-auto p-2"
        >
          {items.length === 0 && (
            <li className="px-3 py-10 text-center text-sm text-muted">
              Nothing matches “{query}”. Try a genre like <span className="text-ink">Action</span> or
              an author name.
            </li>
          )}
          {groups.map((group) => {
            const groupItems = items.filter((i) => i.group === group);
            if (!groupItems.length) return null;
            return (
              <li key={group}>
                <p className="px-3 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-subtle">
                  {group}
                </p>
                <ul role="group" aria-label={group}>
                  {groupItems.map((item) => {
                    const index = items.indexOf(item);
                    const isActive = index === active;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          data-index={index}
                          id={item.id}
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setActive(index)}
                          onClick={() => commit(item)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left",
                            isActive ? "bg-elevated" : "bg-transparent",
                          )}
                        >
                          {item.cover ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.cover}
                              alt=""
                              width={36}
                              height={54}
                              loading="lazy"
                              className="shrink-0 rounded-md object-cover"
                              style={{ height: 52, width: 36 }}
                            />
                          ) : (
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-surface text-muted">
                              {group === "Actions" ? (
                                prefs.theme === "dark" ? (
                                  <IconSun size={16} />
                                ) : (
                                  <IconMoon size={16} />
                                )
                              ) : item.href?.startsWith("/browse") ? (
                                <IconCompass size={16} />
                              ) : item.href?.startsWith("/library") ? (
                                <IconLibrary size={16} />
                              ) : item.href?.startsWith("/settings") ? (
                                <IconSettings size={16} />
                              ) : item.href?.includes("tags=") ? (
                                <IconBookmark size={16} />
                              ) : (
                                <IconArrowRight size={16} />
                              )}
                            </span>
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-ink">
                              {item.title}
                            </span>
                            {item.subtitle && (
                              <span className="block truncate text-xs text-muted">
                                {item.subtitle}
                              </span>
                            )}
                          </span>
                          <IconArrowRight
                            size={15}
                            className={cn("shrink-0", isActive ? "text-accent-hover" : "text-subtle")}
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 text-[11px] text-subtle">
          <span>↑↓ navigate</span>
          <span>↵ open</span>
          <span className="hidden sm:inline">esc close</span>
          <span className="ml-auto">/ or ⌘K to reopen</span>
        </div>
      </div>
    </div>
  );
}
