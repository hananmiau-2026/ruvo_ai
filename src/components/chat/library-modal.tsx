"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Pin, Archive, RotateCcw, FolderOpen } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useChatContext } from "./chat-context";
import { Badge } from "@/components/ui/badge";

export function LibraryModal() {
  const router = useRouter();
  const {
    libraryOpen,
    setLibraryOpen,
    conversations,
    toggleArchiveConversation,
  } = useChatContext();

  const pinned = conversations.filter((c) => c.is_pinned && !c.is_archived);
  const archived = conversations.filter((c) => c.is_archived);

  return (
    <Dialog open={libraryOpen} onOpenChange={setLibraryOpen}>
      <DialogContent className="max-w-xl max-h-[82vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FolderOpen className="h-5 w-5" />
            Koleksi Percakapan
          </DialogTitle>
          <DialogDescription>
            Kumpulan percakapan yang kamu sematkan dan arsipkan.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-6 pr-1 mt-2">
          <section>
            <div className="flex items-center gap-2 mb-2.5">
              <Pin className="h-4 w-4 text-[var(--text-secondary)]" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Disematkan
              </h3>
              <Badge>{pinned.length}</Badge>
            </div>
            {pinned.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)] rounded-xl border border-dashed border-[var(--border-color)] p-4 text-center">
                Belum ada percakapan yang disematkan.
              </p>
            ) : (
              <div className="space-y-1.5">
                {pinned.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setLibraryOpen(false);
                      router.push(`/chat/${c.id}`);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-[var(--border-color)] px-3.5 py-2.5 text-left text-sm hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                  >
                    <span className="truncate font-medium">{c.title}</span>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="flex items-center gap-2 mb-2.5">
              <Archive className="h-4 w-4 text-[var(--text-secondary)]" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Arsip
              </h3>
              <Badge>{archived.length}</Badge>
            </div>
            {archived.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)] rounded-xl border border-dashed border-[var(--border-color)] p-4 text-center">
                Belum ada percakapan yang diarsipkan.
              </p>
            ) : (
              <div className="space-y-1.5">
                {archived.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-color)] px-3.5 py-2 text-sm"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setLibraryOpen(false);
                        router.push(`/chat/${c.id}`);
                      }}
                      className="truncate flex-1 text-left hover:underline cursor-pointer"
                    >
                      {c.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleArchiveConversation(c.id, true)}
                      title="Pulihkan dari arsip"
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Pulihkan
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
