import type { Metadata } from "next";
import { LibraryView } from "@/components/library-view";
import { allSeries } from "@/lib/data";

export const metadata: Metadata = {
  title: "My library",
  description: "Bookmarks, reading history and progress — stored in this browser only.",
};

export default function LibraryPage() {
  return (
    <>
      <div className="mt-6 mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">My library</h1>
        <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-muted">
          Bookmarks, history and per-chapter progress live in this browser (localStorage) — nothing
          is sent anywhere. Clearing site data clears this page.
        </p>
      </div>
      <LibraryView items={allSeries} />
    </>
  );
}
