"use client";

import * as React from "react";
import { Download, Archive, Trash2, RotateCcw, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useChatContext } from "@/components/chat/chat-context";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function DataControlsTab() {
  const {
    conversations,
    toggleArchiveConversation,
    deleteAllConversations,
  } = useChatContext();

  const [exporting, setExporting] = React.useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = React.useState(false);
  const [deletingAll, setDeletingAll] = React.useState(false);

  const archived = conversations.filter((c) => c.is_archived);

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/conversations/export");
      if (!res.ok) {
        toast.error("Gagal mengekspor percakapan.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ruvo-conversations-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Riwayat percakapan berhasil diunduh.");
    } catch {
      toast.error("Gagal mengekspor data.");
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAll = async () => {
    setDeletingAll(true);
    await deleteAllConversations();
    setDeletingAll(false);
    setConfirmDeleteAll(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-base font-semibold">Kontrol Data</h3>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Kelola arsip, ekspor cadangan, atau bersihkan riwayat percakapanmu.
        </p>
      </div>

      {/* Export conversations */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--border-color)] p-4">
        <div>
          <p className="text-sm font-medium">Ekspor percakapan</p>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Unduh seluruh riwayat chat dalam format JSON yang terstruktur.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={handleExport}
          disabled={exporting}
          className="shrink-0"
        >
          {exporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          Ekspor JSON
        </Button>
      </div>

      {/* Archived conversations */}
      <div className="rounded-2xl border border-[var(--border-color)] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Archive className="h-4 w-4 text-[var(--text-secondary)]" />
          <p className="text-sm font-medium">Arsip percakapan ({archived.length})</p>
        </div>
        {archived.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">
            Tidak ada percakapan yang sedang diarsipkan.
          </p>
        ) : (
          <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
            {archived.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-input)]/50 px-3 py-2 text-xs"
              >
                <span className="truncate flex-1">{c.title}</span>
                <button
                  type="button"
                  onClick={() => toggleArchiveConversation(c.id, true)}
                  className="inline-flex items-center gap-1 font-medium hover:underline cursor-pointer shrink-0"
                >
                  <RotateCcw className="h-3 w-3" />
                  Pulihkan
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete all conversations */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 p-4">
        <div>
          <p className="text-sm font-semibold text-red-700 dark:text-red-300">
            Hapus semua percakapan
          </p>
          <p className="text-xs text-red-600/80 dark:text-red-300/75 mt-0.5">
            Semua riwayat chat aktif maupun arsip akan dihapus permanen.
          </p>
        </div>
        <Button
          size="sm"
          variant="destructive"
          onClick={() => setConfirmDeleteAll(true)}
          disabled={conversations.length === 0}
          className="shrink-0"
        >
          <Trash2 className="h-4 w-4" />
          Hapus Semua
        </Button>
      </div>

      <Dialog open={confirmDeleteAll} onOpenChange={setConfirmDeleteAll}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Hapus semua percakapan?</DialogTitle>
            <DialogDescription>
              Tindakan ini akan menghapus seluruh {conversations.length} percakapan
              secara permanen dan tidak dapat dibatalkan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDeleteAll(false)}
              disabled={deletingAll}
            >
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAll}
              disabled={deletingAll}
            >
              {deletingAll ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menghapus...
                </>
              ) : (
                "Ya, Hapus Semua"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
