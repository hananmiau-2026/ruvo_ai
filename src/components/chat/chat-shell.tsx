"use client";

import * as React from "react";
import { Sidebar } from "./sidebar";
import { ChatHeader } from "./chat-header";
import { SearchModal } from "./search-modal";
import { LibraryModal } from "./library-modal";
import { SettingsModal } from "@/components/settings/settings-modal";

export function ChatShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[var(--bg-main)] text-[var(--text-primary)]">
      <Sidebar />
      <main className="flex flex-1 flex-col min-w-0 min-h-0 overflow-hidden bg-[var(--bg-main)]">
        <ChatHeader />
        {children}
      </main>
      <SearchModal />
      <LibraryModal />
      <SettingsModal />
    </div>
  );
}
