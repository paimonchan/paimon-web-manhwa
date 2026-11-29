"use client";

import { cn } from "@/lib/utils";
import { usePrefs } from "@/lib/prefs";
import { Button, Segmented, Slider, Switch } from "@/components/ui/primitives";
import {
  FIT_LABELS,
  FIT_MODES,
  READER_BACKGROUNDS,
  READER_BG_COLORS,
  READER_MODES,
  READER_MODE_LABELS,
  TAP_ZONE_LABELS,
  TAP_ZONE_PRESETS,
  type ReaderBackground,
  type ReaderMode,
  type TapZonePreset,
} from "@/lib/types";

export type SettingsTab = "mode" | "display" | "keys";

const SHORTCUTS: [string, string][] = [
  ["↑ ↓ ← →", "Scroll the strip (turn the page in paged modes)"],
  ["Space", "Start / stop auto-scroll (auto-advance when paged)"],
  ["j / k", "Next / previous page"],
  ["n / p", "Next / previous chapter"],
  ["Home / End", "Jump to the start or end of the chapter"],
  ["s", "Reader settings"],
  ["h / Esc", "Show or hide the chrome"],
  ["f", "Fullscreen"],
  ["b", "Bookmark this series"],
  ["m", "Mark this chapter read / unread"],
  ["? ", "This shortcut list"],
];

/**
 * The reader's own settings, shared by the in-reader sheet and the /settings
 * page so both surfaces can never drift apart.
 */
export function ReaderSettingsPanel({
  tab,
  onTabChange,
  showTabs = true,
}: {
  tab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
  showTabs?: boolean;
}) {
  const { prefs, patchReader, resetReader } = usePrefs();
  const r = prefs.reader;
  const isStrip = r.mode === "webtoon" || r.mode === "webtoon-gaps";

  return (
    <div>
      {showTabs && (
        <Segmented
          label="Settings section"
          value={tab}
          onChange={onTabChange}
          className="mb-5 w-full"
          options={[
            { value: "mode", label: "Mode" },
            { value: "display", label: "Display" },
            { value: "keys", label: "Shortcuts" },
          ]}
        />
      )}

      {tab === "mode" && (
        <div className="space-y-4">
          <fieldset>
            <legend className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">
              Reading mode
            </legend>
            <ul className="space-y-1.5">
              {READER_MODES.map((m: ReaderMode) => {
                const active = r.mode === m;
                const { title, hint } = READER_MODE_LABELS[m];
                return (
                  <li key={m}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => patchReader({ mode: m })}
                      className={cn(
                        "press flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left",
                        active
                          ? "border-accent/50 bg-accent-soft"
                          : "border-line bg-surface hover:border-line-strong",
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border",
                          active ? "border-accent bg-accent" : "border-line-strong",
                        )}
                        aria-hidden="true"
                      >
                        {active && <span className="h-1.5 w-1.5 rounded-full bg-accent-ink" />}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13.5px] font-medium text-ink">{title}</span>
                        <span className="mt-0.5 block text-[12px] leading-snug text-muted">
                          {hint}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </fieldset>
          <p className="text-[11.5px] leading-relaxed text-subtle">
            Manhwa is drawn for long-strip reading, so that is the default. Paged modes are there for
            the chapters drawn as spreads. Auto-advance between chapters is toggled from the
            chapter-end card, so it stays a per-session choice instead of an invisible global default.
          </p>
        </div>
      )}

      {tab === "display" && (
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">
              Page fit
            </p>
            <Segmented
              label="Page fit"
              value={r.fit}
              onChange={(fit) => patchReader({ fit })}
              className="w-full"
              options={FIT_MODES.map((f) => ({ value: f, label: FIT_LABELS[f] }))}
            />
          </div>

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">
              Reading background
            </p>
            <ul className="flex flex-wrap gap-2">
              {READER_BACKGROUNDS.map((b: ReaderBackground) => {
                const active = r.background === b;
                return (
                  <li key={b}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={`${READER_BG_COLORS[b].label} reading background`}
                      title={READER_BG_COLORS[b].label}
                      onClick={() => patchReader({ background: b })}
                      className={cn(
                        "press grid h-9 w-9 place-items-center rounded-full border-2",
                        active ? "border-accent" : "border-line",
                      )}
                      style={{ backgroundColor: READER_BG_COLORS[b].color }}
                    >
                      {active && <span className="h-2 w-2 rounded-full bg-white/80" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {isStrip && (
            <Slider
              label="Maximum strip width"
              min={480}
              max={1200}
              step={20}
              value={r.maxWidth}
              display={`${r.maxWidth}px`}
              onChange={(maxWidth) => patchReader({ maxWidth })}
            />
          )}

          <Slider
            label="Page brightness"
            min={40}
            max={120}
            step={5}
            value={r.brightness}
            display={`${r.brightness}%`}
            onChange={(brightness) => patchReader({ brightness })}
          />

          <div className="rounded-xl border border-line bg-surface px-3.5 py-1">
            <Switch
              label="Long strip · gaps"
              hint="A small break between pages instead of a seamless scroll."
              checked={r.mode === "webtoon-gaps"}
              onChange={(on) => patchReader({ mode: on ? "webtoon-gaps" : "webtoon" })}
            />
            <Switch
              label="Show page number"
              hint="Overlays “3 / 12” on the page you are currently on."
              checked={r.showPageNumber}
              onChange={(showPageNumber) => patchReader({ showPageNumber })}
            />
            <Switch
              label="Keep the screen awake"
              hint="Uses the Wake Lock API where the browser supports it."
              checked={r.keepScreenOn}
              onChange={(keepScreenOn) => patchReader({ keepScreenOn })}
            />
            <Switch
              label="Right to left (paged modes)"
              hint="Traditional manga page order."
              checked={r.rightToLeft}
              onChange={(rightToLeft) => patchReader({ rightToLeft })}
            />
          </div>

          {isStrip ? (
            <Slider
              label="Auto-scroll speed"
              min={1}
              max={40}
              step={1}
              value={r.autoScrollSpeed}
              display={`${r.autoScrollSpeed} px/frame`}
              onChange={(autoScrollSpeed) => patchReader({ autoScrollSpeed })}
            />
          ) : (
            <Slider
              label="Auto-advance interval"
              min={1}
              max={20}
              step={1}
              value={r.autoAdvanceSpeed}
              display={`${r.autoAdvanceSpeed}s per page`}
              onChange={(autoAdvanceSpeed) => patchReader({ autoAdvanceSpeed })}
            />
          )}

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-subtle">
              Tap zones (touch &amp; mouse)
            </p>
            <ul className="space-y-1.5">
              {TAP_ZONE_PRESETS.map((p: TapZonePreset) => {
                const active = r.tapZones === p;
                return (
                  <li key={p}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => patchReader({ tapZones: p })}
                      className={cn(
                        "press flex w-full items-start gap-3 rounded-xl border px-3 py-2 text-left",
                        active ? "border-accent/50 bg-accent-soft" : "border-line bg-surface",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border",
                          active ? "border-accent bg-accent" : "border-line-strong",
                        )}
                      >
                        {active && <span className="h-1.5 w-1.5 rounded-full bg-accent-ink" />}
                      </span>
                      <span>
                        <span className="block text-[13px] font-medium text-ink">
                          {TAP_ZONE_LABELS[p].title}
                        </span>
                        <span className="block text-[11.5px] text-muted">
                          {TAP_ZONE_LABELS[p].hint}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <Button variant="outline" size="sm" onClick={resetReader}>
            Reset reader defaults
          </Button>
        </div>
      )}

      {tab === "keys" && (
        <div>
          <p className="mb-3 text-[12.5px] leading-relaxed text-muted">
            Everything in the reader is reachable from the keyboard — no pointer required.
          </p>
          <dl className="divide-y divide-[var(--line)] overflow-hidden rounded-xl border border-line">
            {SHORTCUTS.map(([keys, what]) => (
              <div key={keys} className="flex items-start gap-3 px-3 py-2.5">
                <dt className="shrink-0">
                  <kbd className="rounded-md border border-line bg-surface px-2 py-1 text-[11px] font-semibold text-ink">
                    {keys.trim()}
                  </kbd>
                </dt>
                <dd className="text-[12.5px] leading-snug text-muted">{what}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
