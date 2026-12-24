"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, MessageSquare, Pin } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useChatContext } from "./chat-context";

export function SearchModal() {
  const router = useRouter();
  const { searchOpen, setSearchOpen, conversations } = useChatContext();
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    if (!searchOpen) setQuery("");
  }, [searchOpen]);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return conversations.filter(
      (c) => !c.is_archived && (!q || c.title.toLowerCase().includes(q))
    );
  }, [conversations, query]);

  return (
    <Dialog open={searchOpen} onOpenChange={setSearchOpen}>
      <DialogContent className="max-w-lg p-0 overflow-hidden gap-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Cari percakapan</DialogTitle>
        </DialogHeader>
        <div className="flex items-center border-b border-[var(--border-color)] px-4 py-3 pr-12">
          <Search className="h-4.5 w-4.5 text-[var(--text-secondary)] shrink-0 mr-3" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul percakapan..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
          />
        </div>

        <div className="max-h-[360px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--text-secondary)]">
              Tidak ada percakapan yang cocok.
            </p>
          ) : (
            filtered.map((conv) => (
              <button
                key={conv.id}
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  router.push(`/chat/${conv.id}`);
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                {conv.is_pinned ? (
                  <Pin className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                ) : (
                  <MessageSquare className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                )}
                <span className="truncate flex-1">{conv.title}</span>
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
