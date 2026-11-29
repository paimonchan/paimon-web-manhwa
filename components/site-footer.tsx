import Link from "next/link";

export function SiteFooter({ count, generatedAt }: { count: number; generatedAt: string }) {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-4 px-4 py-8 text-[13px] text-muted sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="font-semibold text-ink">Paimon Web Manhwa</p>
          <p className="mt-1 max-w-xl leading-relaxed">
            {count} demo series · catalogue generated {generatedAt}. All art here is placeholder
            SVG — the reader reads whatever image URLs the manifest points at, so the repo ships
            without a single copyrighted page.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/browse" className="hover:text-ink">
            Browse
          </Link>
          <Link href="/library" className="hover:text-ink">
            Library
          </Link>
          <Link href="/settings" className="hover:text-ink">
            Reader settings
          </Link>
          <a
            href="https://github.com/paimonchan/paimon-web-manhwa"
            className="hover:text-ink"
            rel="noreferrer"
          >
            Source
          </a>
        </nav>
      </div>
    </footer>
  );
}
