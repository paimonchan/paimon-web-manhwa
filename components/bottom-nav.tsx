"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  IconCompass,
  IconHome,
  IconLibrary,
  IconSettings,
} from "@/components/ui/icons";

const ITEMS = [
  { href: "/", label: "Home", Icon: IconHome },
  { href: "/browse", label: "Browse", Icon: IconCompass },
  { href: "/library", label: "Library", Icon: IconLibrary },
  { href: "/settings", label: "Settings", Icon: IconSettings },
];

/** Mobile-only bottom tab bar — the reader owns the screen, so it hides there. */
export function BottomNav() {
  const pathname = usePathname();
  if (pathname?.startsWith("/read/")) return null;

  return (
    <nav
      aria-label="Primary mobile"
      className="glass safe-b fixed inset-x-0 bottom-0 z-40 border-t border-line md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-between px-2 pt-1.5">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname?.startsWith(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "press flex h-14 min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium",
                  active ? "text-accent-hover" : "text-muted",
                )}
              >
                <Icon size={21} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
