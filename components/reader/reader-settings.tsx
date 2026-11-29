"use client";

import { useEffect, useState } from "react";
import { Sheet } from "@/components/ui/primitives";
import {
  ReaderSettingsPanel,
  type SettingsTab,
} from "@/components/reader/reader-settings-panel";

/** In-reader settings sheet — the panel itself is shared with /settings. */
export function ReaderSettings({
  open,
  onClose,
  initialTab = "mode",
}: {
  open: boolean;
  onClose: () => void;
  initialTab?: SettingsTab;
}) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Reader settings"
      description="Applies immediately · remembered per browser"
      side="right"
      width={420}
    >
      <ReaderSettingsPanel tab={tab} onTabChange={setTab} />
    </Sheet>
  );
}
