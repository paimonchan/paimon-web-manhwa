import type { Metadata } from "next";
import { SettingsView } from "@/components/settings-view";

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Appearance, reader defaults and local data — dark mode by default, accent colour, reading mode, tap zones.",
};

export default function SettingsPage() {
  return (
    <>
      <div className="mt-6 mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Settings</h1>
        <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-muted">
          Appearance, reader defaults and everything this browser remembers for you. No account, no
          sync — export a JSON backup if you want to carry it to another device.
        </p>
      </div>
      <SettingsView />
    </>
  );
}
