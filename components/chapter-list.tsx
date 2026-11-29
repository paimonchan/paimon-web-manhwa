"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { cn, relativeDate, shortDate } from "@/lib/utils";
import { useLibrary } from "@/lib/library";
import { useToast, Badge, Button, IconButton, Segmented } from "@/components/ui/primitives";
import {
  IconCheck,
  IconChevronDown,
  IconChevronUp,
  IconSearch,
  IconTrash,
  IconX,
} from "@/components/ui/icons";
import type { Chapter } from "@/lib/types";

type Order = "desc" | "asc";

export function ChapterList({
  slug,
  chapters,
}: {
  slug: string;
  chapters: Chapter[];
}) {
  const [term, setTerm] = useState("");
  const [order, setOrder] = useState<Order>("desc");
  const [hideRead, setHideRead] = useState(false);
  const { isRead, readFor, markRead, markRangeRead, getProgress, clearProgress } = useLibrary();
  const toast = useToast();
  const progress = getProgress(slug);
  const readCount = readFor(slug).length;

  const rows = useMemo(() => {
    const needle = term.trim().toLowerCase();
    const filtered = chapters.filter((c) => {
      if (hideRead && isRead(slug, c.number)) return false;
      if (!needle) return true;
      return (
        String(c.number).includes(needle) ||
        c.title.toLowerCase().includes(needle) ||
        (c.scanlator ?? "").toLowerCase().includes(needle)
      );
    });
    return order === "desc" ? [...filtered].reverse() : filtered;
  }, [chapters, term, order, hideRead, isRead, slug]);

  return (
    <section aria-labelledby="chapters" className="mt-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="chapters" className="text-lg font-semibold tracking-tight text-ink sm:text-xl">
            Chapters
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            {chapters.length} chapters
            {readCount > 0 && ` · ${readCount} marked read`}
            {progress && ` · last read: ch. ${progress.chapter}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <IconSearch
              size={15}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-subtle"
            />
            <input
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Find chapter…"
              aria-label="Search chapters"
              className="h-9 w-40 rounded-lg border border-line bg-surface pl-8 pr-8 text-[13px] text-ink outline-none placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:w-52"
            />
            {term && (
              <span className="absolute right-0.5 top-1/2 -translate-y-1/2">
                <IconButton label="Clear chapter search" size="sm" onClick={() => setTerm("")}>
                  <IconX size={14} />
                </IconButton>
              </span>
            )}
          </div>
          <Segmented
            label="Chapter order"
            value={order}
            onChange={setOrder}
            options={[
              { value: "desc", label: "Newest", icon: <IconChevronDown size={14} /> },
              { value: "asc", label: "Oldest", icon: <IconChevronUp size={14} /> },
            ]}
          />
          <Button
            variant={hideRead ? "primary" : "outline"}
            size="sm"
            aria-pressed={hideRead}
            onClick={() => setHideRead((v) => !v)}
          >
            <IconCheck size={14} />
            Hide read
          </Button>
          <IconButton
            label="Mark every chapter read"
            size="sm"
            variant="outline"
            onClick={() => {
              markRangeRead(slug, chapters.map((c) => c.number), true);
              toast({ title: "All chapters marked read" });
            }}
          >
            <IconCheck size={15} />
          </IconButton>
          <IconButton
            label="Clear reading progress for this series"
            size="sm"
            variant="outline"
            disabled={!readCount && !progress}
            onClick={() => {
              clearProgress(slug);
              toast({ title: "Progress cleared for this series" });
            }}
          >
            <IconTrash size={15} />
          </IconButton>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="card px-4 py-8 text-center text-sm text-muted">
          No chapter matches “{term}”.
        </p>
      ) : (
        <ol className="card divide-y divide-[var(--line)] overflow-hidden">
          {rows.map((c) => {
            const read = isRead(slug, c.number);
            const inProgress = progress?.chapter === c.number && progress.percent > 0;
            return (
              <li key={c.number}>
                <div className="group flex items-center gap-3 px-3 py-2.5 hover:bg-elevated sm:px-4">
                  <button
                    type="button"
                    onClick={() => markRead(slug, c.number, !read)}
                    aria-pressed={read}
                    aria-label={read ? `Mark chapter ${c.number} unread` : `Mark chapter ${c.number} read`}
                    className={cn(
                      "press grid h-7 w-7 shrink-0 place-items-center rounded-full border",
                      read
                        ? "border-transparent bg-ok/15 text-ok"
                        : "border-line-strong text-subtle hover:text-ink",
                    )}
                  >
                    <IconCheck size={14} />
                  </button>

                  <span className="w-11 shrink-0 text-[13px] font-semibold tabular-nums text-muted">
                    #{c.number}
                  </span>

                  <Link
                    href={`/read/${slug}/${c.number}`}
                    className="min-w-0 flex-1 rounded-lg py-1"
                  >
                    <span
                      className={cn(
                        "block truncate text-[13.5px] font-medium",
                        read ? "text-muted" : "text-ink",
                      )}
                    >
                      {c.title}
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11.5px] text-subtle">
                      <span>{shortDate(c.releasedAt)}</span>
                      <span>{relativeDate(c.releasedAt)}</span>
                      <span>
                        {c.pages.length} {c.pages.length === 1 ? "page" : "pages"}
                      </span>
                      {c.scanlator && <span>{c.scanlator}</span>}
                    </span>
                  </Link>

                  {inProgress && (
                    <Badge tone="accent" className="shrink-0">
                      {progress.percent}%
                    </Badge>
                  )}

                  <Link
                    href={`/read/${slug}/${c.number}${inProgress && progress.page > 0 ? `?p=${progress.page}` : ""}`}
                    className="press hidden h-8 shrink-0 items-center rounded-lg bg-elevated px-3 text-[12.5px] font-medium text-ink hover:bg-surface sm:inline-flex"
                  >
                    {inProgress ? "Resume" : "Read"}
                  </Link>
                  <Link
                    href={`/read/${slug}/${c.number}`}
                    aria-label={`Read chapter ${c.number}`}
                    className="press grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted hover:text-ink sm:hidden"
                  >
                    <IconChevronDown size={16} className="-rotate-90" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
