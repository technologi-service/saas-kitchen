"use client";

import { useState } from "react";
import type { ReactNode } from "react";

interface SettingsTabsProps {
  generalContent: ReactNode;
  brandingContent: ReactNode;
}

export function SettingsTabs({ generalContent, brandingContent }: SettingsTabsProps) {
  const [tab, setTab] = useState<"general" | "branding">("general");

  return (
    <div>
      {/* Tab bar */}
      <div className="flex gap-1 mb-6 border-b border-border">
        {(["general", "branding"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
              tab === t
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t === "general" ? "General" : "Branding"}
          </button>
        ))}
      </div>

      {tab === "general" ? generalContent : brandingContent}
    </div>
  );
}
