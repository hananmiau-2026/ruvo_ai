"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  SquarePen,
  Search,
  FolderOpen,
  PanelLeftClose,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Archive,
  Trash2,
  Settings,
  LogOut,
  X,
} from "lucide-react";
import { RuvoWordmark } from "@/components/brand/ruvo-logo";
import { useChatContext } from "./chat-context";
import { getStrings } from "@/lib/i18n";
import { cn, getInitials, groupConversationsByDate } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Conversation } from "@/types/database";

function SidebarConversationRow({
  conv,
  isActive,
  onNavigate,
  onRequestRename,
  onRequestDelete,
}: {
  conv: Conversation;
  isActive: boolean;
  onNavigate: () => void;
  onRequestRename: (conv: Conversation) => void;
  onRequestDelete: (conv: Conversation) => void;
}) {
  const { language, togglePinConversation, toggleArchiveConversation } =
    useChatContext();
  const t = getStrings(language);

  return (
    <div
      className={cn(
        "group relative flex items-center rounded-lg px-2.5 py-2 text-[13.5px] transition-colors duration-150",
        isActive
          ? "bg-[var(--bg-hover)] text-[var(--text-primary)] font-medium"
          : "text-[var(--text-primary)]/90 hover:bg-[var(--bg-hover)]/75"
      )}
    >
      <Link
        href={`/chat/${conv.id}`}
        onClick={onNavigate}
        className="flex min-w-0 flex-1 items-center gap-2 pr-6"
      >
        {conv.is_pinned && (
          <Pin className="h-3 w-3 shrink-0 text-[var(--text-secondary)]" />
        )}
        <span className="truncate">{conv.title || "Chat Baru"}</span>
      </Link>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Opsi percakapan"
            className={cn(
              "absolute right-1.5 flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-secondary)] transition-opacity hover:bg-[var(--border-color)]/60 hover:text-[var(--text-primary)] cursor-pointer",
              isActive
                ? "opacity-100"
                : "opacity-0 group-hover:opacity-100 focus:opacity-100"
            )}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuItem onClick={() => onRequestRename(conv)}>
            <Pencil className="h-4 w-4 text-[var(--text-secondary)]" />
            <span>{t.rename}</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => togglePinConversation(conv.id, conv.is_pinned)}
          >
            {conv.is_pinned ? (
              <>
                <PinOff className="h-4 w-4 text-[var(--text-secondary)]" />
                <span>{t.unpin}</span>
              </>
            ) : (
              <>
                <Pin className="h-4 w-4 text-[var(--text-secondary)]" />
                <span>{t.pin}</span>
              </>
            )}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => toggleArchiveConversation(conv.id, conv.is_archived)}
          >
            <Archive className="h-4 w-4 text-[var(--text-secondary)]" />
            <span>{t.archive}</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => onRequestDelete(conv)}
            className="text-red-600 dark:text-red-400 focus:bg-red-500/10 focus:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
            <span>{t.delete}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function SidebarContent({ onCloseMobile }: { onCloseMobile?: () => void }) {
  const router = useRouter();
  const {
    profile,
    language,
    conversations,
    activeConversationId,
    setSidebarOpen,
    setSearchOpen,
    setLibraryOpen,
    openSettings,
    renameConversation,
    deleteConversation,
    signOut,
  } = useChatContext();

  const t = getStrings(language);
  const grouped = React.useMemo(
    () => groupConversationsByDate(conversations),
    [conversations]
  );

  const [renamingConv, setRenamingConv] = React.useState<Conversation | null>(
    null
  );
  const [renameInput, setRenameInput] = React.useState("");
  const [deletingConv, setDeletingConv] = React.useState<Conversation | null>(
    null
  );

  const hasAny =
    grouped.pinned.length > 0 ||
    grouped.today.length > 0 ||
    grouped.yesterday.length > 0 ||
    grouped.last7Days.length > 0 ||
    grouped.last30Days.length > 0 ||
    grouped.older.length > 0;

  const sections: Array<{ label: string; items: Conversation[] }> = [
    { label: t.pinned, items: grouped.pinned },
    { label: t.today, items: grouped.today },
    { label: t.yesterday, items: grouped.yesterday },
    { label: t.last7Days, items: grouped.last7Days },
    { label: t.last30Days, items: grouped.last30Days },
    { label: t.older, items: grouped.older },
  ];

  const handleConfirmRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingConv || !renameInput.trim()) return;
    await renameConversation(renamingConv.id, renameInput.trim());
    setRenamingConv(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingConv) return;
    await deleteConversation(deletingConv.id);
    setDeletingConv(null);
  };

  return (
    <div className="flex h-full w-full flex-col bg-[var(--bg-sidebar)] text-[var(--text-primary)] border-r border-[var(--border-color)]/70">
      {/* Top logo & collapse toggle */}
      <div className="flex h-14 items-center justify-between px-3.5 shrink-0">
        <Link
          href="/chat"
          onClick={onCloseMobile}
          className="px-1 py-1 rounded-lg hover:bg-[var(--bg-hover)]/70 transition-colors"
        >
          <RuvoWordmark size={22} textClassName="text-[19px]" />
        </Link>

        {onCloseMobile ? (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup sidebar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Sembunyikan sidebar"
            title="Sembunyikan sidebar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <PanelLeftClose className="h-4.5 w-4.5" />
          </button>
        )}
      </div>

      {/* Primary actions */}
      <div className="px-2.5 pb-2 space-y-0.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            router.push("/chat");
            onCloseMobile?.();
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[14px] font-medium hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
        >
          <SquarePen className="h-4 w-4 text-[var(--text-primary)]" />
          <span>{t.newChat}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSearchOpen(true);
            onCloseMobile?.();
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[14px] text-[var(--text-primary)]/90 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
        >
          <Search className="h-4 w-4 text-[var(--text-secondary)]" />
          <span>{t.searchChats}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setLibraryOpen(true);
            onCloseMobile?.();
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[14px] text-[var(--text-primary)]/90 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
        >
          <FolderOpen className="h-4 w-4 text-[var(--text-secondary)]" />
          <span>{t.library}</span>
        </button>
      </div>

      {/* Scrollable History */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-4">
        {!hasAny ? (
          <p className="px-2.5 py-4 text-xs text-[var(--text-secondary)]">
            {t.noHistory}
          </p>
        ) : (
          sections.map(
            (section) =>
              section.items.length > 0 && (
                <div key={section.label} className="space-y-0.5">
                  <div className="px-2.5 pb-1 text-[11px] font-medium text-[var(--text-secondary)]">
                    {section.label}
                  </div>
                  {section.items.map((conv) => (
                    <SidebarConversationRow
                      key={conv.id}
                      conv={conv}
                      isActive={conv.id === activeConversationId}
                      onNavigate={() => onCloseMobile?.()}
                      onRequestRename={(c) => {
                        setRenamingConv(c);
                        setRenameInput(c.title);
                      }}
                      onRequestDelete={(c) => setDeletingConv(c)}
                    />
                  ))}
                </div>
              )
          )
        )}
      </div>

      {/* User profile footer */}
      <div className="border-t border-[var(--border-color)]/70 p-2.5 shrink-0">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center gap-2.5 rounded-xl p-2 text-left hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              <Avatar className="h-8 w-8">
                <AvatarImage
                  src={profile.avatar_url || undefined}
                  alt={profile.full_name || "Profil"}
                />
                <AvatarFallback>
                  {getInitials(profile.full_name, profile.email)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium leading-tight">
                  {profile.full_name || profile.email.split("@")[0]}
                </p>
                <p className="truncate text-[11.5px] text-[var(--text-secondary)] leading-tight mt-0.5">
                  {profile.email}
                </p>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-[236px]">
            <DropdownMenuItem
              onClick={() => {
                openSettings("general");
                onCloseMobile?.();
              }}
            >
              <Settings className="h-4 w-4 text-[var(--text-secondary)]" />
              <span>{t.settings}</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={signOut}
              className="text-red-600 dark:text-red-400 focus:bg-red-500/10 focus:text-red-600"
            >
              <LogOut className="h-4 w-4" />
              <span>{t.logout}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Quick visible buttons below profile for convenience */}
        <div className="mt-1 flex items-center gap-1 px-1">
          <button
            type="button"
            onClick={() => {
              openSettings("general");
              onCloseMobile?.();
            }}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>{t.settings}</span>
          </button>
          <button
            type="button"
            onClick={signOut}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs text-[var(--text-secondary)] hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t.logout}</span>
          </button>
        </div>
      </div>

      {/* Rename Dialog */}
      <Dialog
        open={Boolean(renamingConv)}
        onOpenChange={(open) => !open && setRenamingConv(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t.rename}</DialogTitle>
            <DialogDescription>
              Masukkan judul baru untuk percakapan ini.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmRename} className="space-y-4">
            <Input
              autoFocus
              value={renameInput}
              onChange={(e) => setRenameInput(e.target.value)}
              placeholder="Judul percakapan..."
              maxLength={120}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRenamingConv(null)}
              >
                {t.cancel}
              </Button>
              <Button type="submit" disabled={!renameInput.trim()}>
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingConv)}
        onOpenChange={(open) => !open && setDeletingConv(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Hapus percakapan?</DialogTitle>
            <DialogDescription>
              Percakapan &ldquo;{deletingConv?.title}&rdquo; akan dihapus secara
              permanen dan tidak dapat dikembalikan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingConv(null)}
            >
              {t.cancel}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
            >
              {t.delete}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function Sidebar() {
  const { sidebarOpen, mobileSidebarOpen, setMobileSidebarOpen } =
    useChatContext();

  return (
    <>
      {/* Desktop Sidebar (260px collapsible) */}
      <aside
        className={cn(
          "hidden md:block h-full shrink-0 transition-[width] duration-200 ease-out overflow-hidden",
          sidebarOpen ? "w-[260px]" : "w-0"
        )}
      >
        <div className="h-full w-[260px]">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-black/45 md:hidden"
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 left-0 z-50 w-[280px] max-w-[85vw] md:hidden shadow-2xl"
            >
              <SidebarContent
                onCloseMobile={() => setMobileSidebarOpen(false)}
              />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
