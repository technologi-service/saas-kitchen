"use client";

import { useState } from "react";
import type { ReactNode } from "react";

interface SettingsTabsProps {
  generalContent: ReactNode;
  brandingContent: ReactNode;
  billingContent: ReactNode;
}

const TABS = [
  { id: "general", label: "General" },
  { id: "branding", label: "Branding" },
  { id: "billing", label: "Facturación" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function SettingsTabs({ generalContent, brandingContent, billingContent }: SettingsTabsProps) {
  const [tab, setTab] = useState<TabId>("general");

  return (
    <div>
      <div className="flex gap-1 mb-6 border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              tab === t.id
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "general" && generalContent}
      {tab === "branding" && brandingContent}
      {tab === "billing" && billingContent}
    </div>
  );
}
