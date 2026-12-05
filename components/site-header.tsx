"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { usePrefs } from "@/lib/prefs";
import { IconButton } from "@/components/ui/primitives";
import { CommandPalette } from "@/components/command-palette";
import {
  IconCompass,
  IconHome,
  IconLibrary,
  IconMoon,
  IconSearch,
  IconSettings,
  IconSun,
} from "@/components/ui/icons";
import type { SearchDoc } from "@/lib/types";

const NAV = [
  { href: "/", label: "Home", Icon: IconHome },
  { href: "/browse", label: "Browse", Icon: IconCompass },
  { href: "/library", label: "Library", Icon: IconLibrary },
];

export function SiteHeader({ docs }: { docs: SearchDoc[] }) {
  const pathname = usePathname();
  const { prefs, setTheme } = usePrefs();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [hidden, setHidden] = useState(false);

  // Auto-hide on scroll down, reveal on scroll up (keeps the viewport free while
  // browsing covers, but the nav is always one scroll-up away).
  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - last;
        if (Math.abs(delta) > 8) {
          setHidden(delta > 0 && y > 140);
          last = y;
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // ⌘K / Ctrl+K and "/" open the palette from anywhere.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const typing =
        !!target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
      } else if (!typing && !mod && e.key === "/") {
        e.preventDefault();
        setPaletteOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const close = useCallback(() => setPaletteOpen(false), []);

  const isReader = pathname?.startsWith("/read/");

  return (
    <>
      <header
        className={cn(
          "glass safe-t sticky top-0 z-40 border-b border-line transition-transform duration-300",
          hidden && !paletteOpen ? "-translate-y-full" : "translate-y-0",
          isReader && "hidden",
        )}
      >
        <div className="mx-auto flex h-14 w-full max-w-[1400px] items-center gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="hit flex shrink-0 items-center gap-2 text-ink"
            aria-label="Paimon Web Manhwa home"
          >
            <span
              aria-hidden="true"
              className="grid h-8 w-8 place-items-center rounded-xl bg-accent text-[15px] font-extrabold text-accent-ink"
            >
              P
            </span>
            <span className="hidden text-[15px] font-semibold tracking-tight sm:block">
              Paimon <span className="text-muted">Manhwa</span>
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {NAV.map(({ href, label, Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname?.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "press hit flex h-10 items-center gap-2 rounded-2 px-3 text-sm font-medium",
                    active ? "bg-elevated text-ink" : "text-muted hover:text-ink",
                  )}
                >
                  <Icon size={17} />
                  {label}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="press ml-auto hidden h-10 min-w-0 flex-1 items-center gap-2 rounded-2 border border-line bg-surface px-3 text-left text-sm text-muted hover:border-line-strong md:flex md:max-w-md"
            aria-label="Search manhwa (opens command palette)"
          >
            <IconSearch size={16} />
            <span className="truncate">Search manhwa, author, tag…</span>
            <kbd className="ml-auto hidden shrink-0 items-center gap-0.5 rounded border border-line bg-canvas px-1.5 py-0.5 text-[10px] font-semibold text-subtle md:flex">
              ⌘K
            </kbd>
          </button>

          <IconButton
            label={prefs.theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            onClick={() => setTheme(prefs.theme === "dark" ? "light" : "dark")}
            className="shrink-0"
          >
            {prefs.theme === "dark" ? <IconSun size={18} /> : <IconMoon size={18} />}
          </IconButton>

          <Link
            href="/settings"
            aria-label="Settings"
            className={cn(
              "press hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl md:inline-flex",
              pathname?.startsWith("/settings") ? "bg-elevated text-ink" : "text-muted hover:text-ink",
            )}
          >
            <IconSettings size={18} />
          </Link>

          <IconButton
            label="Search"
            className="shrink-0 md:hidden"
            onClick={() => setPaletteOpen(true)}
          >
            <IconSearch size={18} />
          </IconButton>
        </div>
      </header>

      <CommandPalette open={paletteOpen} onClose={close} docs={docs} />
    </>
  );
}
