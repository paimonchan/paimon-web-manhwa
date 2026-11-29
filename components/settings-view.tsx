"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useLibrary } from "@/lib/library";
import { usePrefs } from "@/lib/prefs";
import { Badge, Button, Segmented, useToast } from "@/components/ui/primitives";
import {
  ReaderSettingsPanel,
  type SettingsTab,
} from "@/components/reader/reader-settings-panel";
import { ACCENT_CHOICES, DEFAULT_ACCENT } from "@/lib/types";
import { IconTrash, IconWarning, IconWifi } from "@/components/ui/icons";

const LIBRARY_KEY = "pwm:library:v1";

export function SettingsView() {
  const { prefs, setTheme, setAccent } = usePrefs();
  const { bookmarks, progress, readChapters, history, clearHistory, clearProgress } = useLibrary();
  const [tab, setTab] = useState<SettingsTab>("mode");
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const exportLibrary = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: "paimon-web-manhwa",
      version: 1,
      library: window.localStorage.getItem(LIBRARY_KEY),
      prefs: window.localStorage.getItem("pwm:prefs:v1"),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `paimon-manhwa-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Backup downloaded", description: "Library + reader settings" });
  };

  const importLibrary = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { library?: string; prefs?: string };
      if (parsed.library) window.localStorage.setItem(LIBRARY_KEY, parsed.library);
      if (parsed.prefs) window.localStorage.setItem("pwm:prefs:v1", parsed.prefs);
      toast({ title: "Backup restored", description: "Reloading to apply it" });
      window.setTimeout(() => window.location.reload(), 700);
    } catch {
      toast({ title: "That file could not be read", tone: "danger" });
    }
  };

  const wipe = () => {
    window.localStorage.removeItem(LIBRARY_KEY);
    window.localStorage.removeItem("pwm:prefs:v1");
    toast({ title: "Local data erased", description: "Reloading" });
    window.setTimeout(() => window.location.reload(), 600);
  };

  const librarySize =
    bookmarks.length + Object.keys(progress).length + Object.keys(readChapters).length + history.length;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-10">
        <section aria-labelledby="appearance">
          <h2 id="appearance" className="text-lg font-semibold tracking-tight text-ink">
            Appearance
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            Dark is the default — the reader is built for long sessions at night. The light theme is
            an opt-in per browser.
          </p>
          <div className="mt-4 space-y-5">
            <Segmented
              label="Theme"
              value={prefs.theme}
              onChange={(t) => setTheme(t)}
              options={[
                { value: "dark", label: "Dark (default)" },
                { value: "light", label: "Light" },
              ]}
            />
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">
                Accent
              </p>
              <ul className="flex flex-wrap gap-2">
                {ACCENT_CHOICES.map((a) => {
                  const active = prefs.accent.toLowerCase() === a.value.toLowerCase();
                  return (
                    <li key={a.value}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={`${a.name} accent`}
                        onClick={() => setAccent(a.value)}
                        className={cn(
                          "press grid h-9 w-9 place-items-center rounded-full border-2",
                          active ? "border-ink" : "border-line",
                        )}
                        style={{ backgroundColor: a.value }}
                      />
                    </li>
                  );
                })}
                {prefs.accent.toLowerCase() !== DEFAULT_ACCENT && (
                  <li>
                    <Button variant="ghost" size="sm" onClick={() => setAccent(DEFAULT_ACCENT)}>
                      Reset accent
                    </Button>
                  </li>
                )}
              </ul>
            </div>
          </div>
        </section>

        <section aria-labelledby="reader-defaults">
          <h2 id="reader-defaults" className="text-lg font-semibold tracking-tight text-ink">
            Reader defaults
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            The same panel you get inside a chapter with <kbd className="rounded border border-line bg-surface px-1 text-[11px]">s</kbd>.
            Changing something here changes it everywhere.
          </p>
          <div className="mt-4">
            <ReaderSettingsPanel tab={tab} onTabChange={setTab} />
          </div>
        </section>
      </div>

      <aside className="space-y-6">
        <section className="card p-4" aria-labelledby="storage">
          <h2 id="storage" className="text-sm font-semibold text-ink">
            Local data
          </h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
            Bookmarks, history and progress never leave this browser. Export a JSON backup if you
            want to move them to another device.
          </p>
          <dl className="mt-3 space-y-2 text-[12.5px]">
            <div className="flex justify-between">
              <dt className="text-muted">Bookmarks</dt>
              <dd className="font-medium tabular-nums text-ink">{bookmarks.length}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Series in progress</dt>
              <dd className="font-medium tabular-nums text-ink">{Object.keys(progress).length}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">History entries</dt>
              <dd className="font-medium tabular-nums text-ink">{history.length}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={exportLibrary}>
              Export backup
            </Button>
            <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
              Import backup
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void importLibrary(f);
                e.target.value = "";
              }}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                clearHistory();
                toast({ title: "History cleared" });
              }}
            >
              Clear history
            </Button>
            <Button variant="danger" size="sm" onClick={wipe}>
              <IconTrash size={14} />
              Erase all local data
            </Button>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-subtle">
            {librarySize} stored records · keyed in localStorage as{" "}
            <code className="rounded bg-elevated px-1 py-0.5">pwm:library:v1</code>
          </p>
        </section>

        <section className="card p-4" aria-labelledby="hosting">
          <h2 id="hosting" className="flex items-center gap-2 text-sm font-semibold text-ink">
            <IconWifi size={16} className="text-accent-hover" />
            Where images come from
          </h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
            The reader loads whatever URLs are in the manifest. Nothing is baked into the app, so you
            can point it at object storage, a CDN, or files served from this same deployment:
          </p>
          <pre className="mt-3 overflow-x-auto rounded-xl border border-line bg-surface p-3 text-[11.5px] leading-relaxed text-ink">
{`data/catalog.json
  series[].cover          → cover image URL
  series[].chapters[].pages[] → chapter page URLs`}
          </pre>
          <p className="mt-2 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-subtle">
            <IconWarning size={14} className="mt-0.5 shrink-0" />
            Covers and pages are plain <code className="rounded bg-elevated px-1">&lt;img&gt;</code>{" "}
            sources, so any host (R2, B2, S3, a folder in this repo) works without a config change.
          </p>
        </section>

        <section className="card p-4">
          <h2 className="text-sm font-semibold text-ink">Keyboard-first</h2>
          <ul className="mt-2 space-y-1.5 text-[12.5px] text-muted">
            <li>
              <Badge tone="accent">⌘K</Badge> opens search from anywhere
            </li>
            <li>
              <Badge tone="accent">s</Badge> reader settings inside a chapter
            </li>
            <li>
              <Badge tone="accent">space</Badge> auto-scroll the long strip
            </li>
          </ul>
        </section>
      </aside>
    </div>
  );
}
