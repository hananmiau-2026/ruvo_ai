"use client";

import * as React from "react";
import {
  SlidersHorizontal,
  User,
  PlugZap,
  Sparkles,
  Database,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { useChatContext, type SettingsTabKey } from "@/components/chat/chat-context";
import { getStrings } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { GeneralTab } from "./general-tab";
import { AccountTab } from "./account-tab";
import { ConnectionsTab } from "./connections-tab";
import { PersonalizationTab } from "./personalization-tab";
import { DataControlsTab } from "./data-controls-tab";

export function SettingsTabsContent({
  activeTab,
  onSelectTab,
}: {
  activeTab: SettingsTabKey;
  onSelectTab: (tab: SettingsTabKey) => void;
}) {
  const { language } = useChatContext();
  const t = getStrings(language);

  const navItems: Array<{
    key: SettingsTabKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { key: "general", label: t.settingsTabs.general, icon: SlidersHorizontal },
    { key: "account", label: t.settingsTabs.account, icon: User },
    { key: "connections", label: t.settingsTabs.connections, icon: PlugZap },
    { key: "personalization", label: t.settingsTabs.personalization, icon: Sparkles },
    { key: "data", label: t.settingsTabs.data, icon: Database },
  ];

  return (
    <div className="flex flex-1 flex-col md:flex-row min-h-0 overflow-hidden">
      {/* Left navigation */}
      <nav className="flex md:w-[210px] shrink-0 overflow-x-auto md:overflow-x-visible md:flex-col gap-1 border-b md:border-b-0 md:border-r border-[var(--border-color)] p-2.5 bg-[var(--bg-sidebar)]/60">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectTab(item.key)}
              className={cn(
                "flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm transition-colors cursor-pointer",
                active
                  ? "bg-[var(--bg-hover)] font-medium text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]/60 hover:text-[var(--text-primary)]"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Content panel */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-6">
        {activeTab === "general" && <GeneralTab />}
        {activeTab === "account" && <AccountTab />}
        {activeTab === "connections" && <ConnectionsTab />}
        {activeTab === "personalization" && <PersonalizationTab />}
        {activeTab === "data" && <DataControlsTab />}
      </div>
    </div>
  );
}

export function SettingsModal() {
  const { settingsOpen, closeSettings, settingsTab, setSettingsTab, language } =
    useChatContext();
  const t = getStrings(language);

  return (
    <Dialog open={settingsOpen} onOpenChange={(open) => !open && closeSettings()}>
      <DialogContent
        hideClose
        className="p-0 gap-0 w-screen h-[100dvh] max-w-none rounded-none border-0 md:w-[calc(100%-32px)] md:max-w-[880px] md:h-[640px] md:max-h-[88vh] md:rounded-2xl md:border md:border-[var(--border-color)] flex flex-col overflow-hidden"
      >
        <div className="flex h-14 items-center justify-between border-b border-[var(--border-color)] px-5 shrink-0">
          <DialogTitle className="text-base font-semibold">
            {t.settings}
          </DialogTitle>
          <button
            type="button"
            onClick={closeSettings}
            aria-label="Tutup pengaturan"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <SettingsTabsContent
          activeTab={settingsTab}
          onSelectTab={setSettingsTab}
        />
      </DialogContent>
    </Dialog>
  );
}
