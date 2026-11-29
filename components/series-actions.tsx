"use client";

import { useCallback } from "react";
import { useLibrary } from "@/lib/library";
import { Button, IconButton, useToast } from "@/components/ui/primitives";
import {
  IconBookmark,
  IconCheck,
  IconLink,
  IconPlay,
  IconTrending,
} from "@/components/ui/icons";
import type { Series } from "@/lib/types";

export function SeriesActions({ series }: { series: Series }) {
  const { getProgress, isBookmarked, toggleBookmark, isRead } = useLibrary();
  const toast = useToast();
  const progress = getProgress(series.slug);
  const bookmarked = isBookmarked(series.slug);
  const firstUnread = series.chapters.find((c) => !isRead(series.slug, c.number))?.number ?? 1;

  const share = useCallback(async () => {
    const url = `${window.location.origin}/series/${series.slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: series.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast({ title: "Link copied", description: url });
    } catch {
      toast({ title: "Could not copy the link", tone: "danger" });
    }
  }, [series.slug, series.title, toast]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button href={`/read/${series.slug}/${progress?.chapter ?? firstUnread}`} variant="primary" size="lg">
        <IconPlay size={16} />
        {progress ? `Continue ch. ${progress.chapter} · ${progress.percent}%` : "Start reading"}
      </Button>
      <Button
        href={`/read/${series.slug}/${series.latestChapter}`}
        variant="secondary"
        size="lg"
      >
        <IconTrending size={16} />
        Latest · ch. {series.latestChapter}
      </Button>
      <IconButton
        label={bookmarked ? "Remove from library" : "Add to library"}
        aria-pressed={bookmarked}
        variant={bookmarked ? "primary" : "outline"}
        size="icon"
        className="h-12 w-12"
        onClick={() => {
          const added = toggleBookmark(series.slug);
          toast({
            title: added ? "Added to library" : "Removed from library",
            description: series.title,
            action: added ? { label: "Open library", href: "/library" } : undefined,
          });
        }}
      >
        <IconBookmark size={18} filled={bookmarked} />
      </IconButton>
      <IconButton
        label="Copy series link"
        variant="outline"
        size="icon"
        className="h-12 w-12"
        onClick={share}
      >
        <IconLink size={18} />
      </IconButton>
      {progress && progress.percent >= 100 && (
        <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ok">
          <IconCheck size={16} /> Chapter finished
        </span>
      )}
    </div>
  );
}
