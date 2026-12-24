"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import {
  Menu,
  PanelLeftOpen,
  ChevronDown,
  Share2,
  Settings,
  Sun,
  Moon,
  Check,
  Plus,
  Cpu,
} from "lucide-react";
import { toast } from "sonner";
import { useChatContext } from "./chat-context";
import { getProviderMeta } from "@/lib/ai/providers";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function ChatHeader() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  const {
    sidebarOpen,
    setSidebarOpen,
    setMobileSidebarOpen,
    connections,
    activeConnection,
    activeConversationId,
    selectActiveConnection,
    openSettings,
    updateSettings,
  } = useChatContext();

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const handleToggleTheme = async () => {
    const next = resolvedTheme === "dark" ? "light" : "dark";
    setTheme(next);
    await updateSettings({ theme: next });
  };

  const handleShare = async () => {
    if (!activeConversationId) {
      toast.info("Mulai percakapan terlebih dahulu untuk membagikan tautan.");
      return;
    }

    const url = `${window.location.origin}/chat/${activeConversationId}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Tautan percakapan disalin ke clipboard!");
    } catch {
      toast.error("Gagal menyalin tautan.");
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between bg-[var(--bg-main)]/90 px-3 sm:px-4 backdrop-blur-md shrink-0">
      {/* Left: Hamburger (mobile) / Expand sidebar (desktop) + Active Model Dropdown */}
      <div className="flex items-center gap-1.5 min-w-0">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          aria-label="Buka menu"
          className="flex md:hidden h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>

        {!sidebarOpen && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Buka sidebar"
                className="hidden md:flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <PanelLeftOpen className="h-4.5 w-4.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Buka sidebar</TooltipContent>
          </Tooltip>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[15px] font-semibold tracking-tight hover:bg-[var(--bg-hover)] transition-colors cursor-pointer max-w-[230px] sm:max-w-[320px]"
            >
              <span className="truncate">
                {activeConnection ? activeConnection.connection_name : "Ruvo AI"}
              </span>
              {activeConnection && (
                <span className="hidden sm:inline-block truncate text-xs font-normal text-[var(--text-secondary)]">
                  {activeConnection.model_id}
                </span>
              )}
              <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-[290px]">
            <DropdownMenuLabel>Pilih Model &amp; Koneksi AI</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {connections.length === 0 ? (
              <div className="px-2.5 py-3 text-xs text-[var(--text-secondary)] leading-relaxed">
                Belum ada koneksi API AI yang tersimpan. Tambahkan API Key untuk mulai
                mengobrol dengan model nyata.
              </div>
            ) : (
              connections.map((conn) => {
                const meta = getProviderMeta(conn.provider);
                const selected = conn.id === activeConnection?.id;
                return (
                  <DropdownMenuItem
                    key={conn.id}
                    onClick={() => selectActiveConnection(conn.id)}
                    className="flex items-start justify-between py-2.5"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-1.5">
                        <Cpu className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
                        <span className="truncate font-medium text-[13.5px]">
                          {conn.connection_name}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11.5px] text-[var(--text-secondary)] pl-5">
                        {meta.shortLabel} · {conn.model_id}
                      </p>
                    </div>
                    {selected && (
                      <Check className="h-4 w-4 shrink-0 text-[var(--text-primary)] mt-0.5" />
                    )}
                  </DropdownMenuItem>
                );
              })
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => openSettings("connections")}>
              <Plus className="h-4 w-4 text-[var(--text-secondary)]" />
              <span>Kelola Koneksi AI</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Right actions: Share, Settings, Theme toggle */}
      <div className="flex items-center gap-1 shrink-0">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={handleShare}
              aria-label="Bagikan percakapan"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent>Bagikan</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => openSettings("connections")}
              aria-label="Pengaturan"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent>Pengaturan</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label="Ganti tema"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {mounted && resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent>
            {mounted && resolvedTheme === "dark" ? "Mode Terang" : "Mode Gelap"}
          </TooltipContent>
        </Tooltip>
      </div>
    </header>
  );
}
