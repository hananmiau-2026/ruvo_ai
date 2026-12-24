"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LogOut, Trash2, Loader2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useChatContext } from "@/components/chat/chat-context";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getInitials } from "@/lib/utils";

export function AccountTab() {
  const router = useRouter();
  const { profile, signOut } = useChatContext();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Gagal menghapus akun.");
        return;
      }
      toast.success("Akun kamu telah dihapus secara permanen.");
      setConfirmOpen(false);
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Terjadi kesalahan saat menghapus akun.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Profile card */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-input)]/40 p-4">
        <Avatar className="h-14 w-14">
          <AvatarImage
            src={profile.avatar_url || undefined}
            alt={profile.full_name || "Profil"}
          />
          <AvatarFallback className="text-base">
            {getInitials(profile.full_name, profile.email)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold truncate">
            {profile.full_name || "Pengguna Ruvo"}
          </p>
          <p className="text-sm text-[var(--text-secondary)] truncate">
            {profile.email}
          </p>
          <p className="mt-1 text-[11.5px] text-[var(--text-secondary)]">
            Terautentikasi melalui Supabase Auth
          </p>
        </div>
      </div>

      {/* Sign out row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--border-color)] p-4">
        <div>
          <p className="text-sm font-medium">Keluar dari akun</p>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Akhiri sesi aktif pada perangkat ini.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={signOut} className="shrink-0">
          <LogOut className="h-4 w-4" />
          Keluar
        </Button>
      </div>

      {/* Delete account danger zone */}
      <div className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 p-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="h-5 w-5 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-700 dark:text-red-300">
                Hapus akun secara permanen
              </p>
              <p className="text-xs text-red-600/80 dark:text-red-300/75 mt-0.5 leading-relaxed">
                Menghapus seluruh profil, riwayat percakapan, file lampiran, dan koneksi
                API AI milikmu. Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
          </div>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setConfirmOpen(true)}
            className="shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            Hapus Akun
          </Button>
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Konfirmasi hapus akun</DialogTitle>
            <DialogDescription>
              Apakah kamu yakin ingin menghapus akun <strong>{profile.email}</strong>{" "}
              secara permanen? Semua percakapan dan koneksi AI akan hilang.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={deleting}
            >
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAccount}
              disabled={deleting}
            >
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menghapus...
                </>
              ) : (
                "Ya, Hapus Permanen"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
