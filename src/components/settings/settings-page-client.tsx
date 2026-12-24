"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SettingsTabsContent } from "./settings-modal";
import type { SettingsTabKey } from "@/components/chat/chat-context";
import { RuvoWordmark } from "@/components/brand/ruvo-logo";

const TAB_ROUTES: Partial<Record<SettingsTabKey, string>> = {
  general: "/settings",
  connections: "/settings/connections",
  account: "/settings/account",
};

export function SettingsPageClient({
  initialTab,
}: {
  initialTab: SettingsTabKey;
}) {
  const router = useRouter();
  const [tab, setTab] = React.useState<SettingsTabKey>(initialTab);

  const handleSelect = (next: SettingsTabKey) => {
    setTab(next);
    const route = TAB_ROUTES[next];
    if (route) {
      router.replace(route);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--bg-main)] text-[var(--text-primary)]">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-main)]/90 px-4 sm:px-6 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <Link
            href="/chat"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Chat</span>
          </Link>
        </div>
        <RuvoWordmark size={20} textClassName="text-lg" />
      </header>

      <div className="mx-auto flex w-full max-w-4xl flex-1 p-0 sm:p-6 min-h-0">
        <div className="flex w-full flex-1 flex-col overflow-hidden sm:rounded-2xl sm:border sm:border-[var(--border-color)] bg-[var(--bg-surface)] min-h-[540px]">
          <SettingsTabsContent activeTab={tab} onSelectTab={handleSelect} />
        </div>
      </div>
    </div>
  );
}
