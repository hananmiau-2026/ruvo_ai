"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, Monitor, Globe, Check } from "lucide-react";
import { toast } from "sonner";
import { useChatContext } from "@/components/chat/chat-context";
import { cn } from "@/lib/utils";
import type { LanguageCode, ThemeMode } from "@/types/database";

export function GeneralTab() {
  const { settings, updateSettings } = useChatContext();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const currentTheme = (mounted ? theme : settings.theme) as ThemeMode;

  const themeOptions: Array<{
    id: ThemeMode;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "light", label: "Terang", desc: "Latar putih bersih", icon: Sun },
    { id: "dark", label: "Gelap", desc: "Nyaman di malam hari", icon: Moon },
    { id: "system", label: "Ikuti sistem", desc: "Otomatis sesuai perangkat", icon: Monitor },
  ];

  const languages: Array<{ id: LanguageCode; label: string; sub: string }> = [
    { id: "id", label: "Bahasa Indonesia", sub: "Default" },
    { id: "en", label: "English", sub: "International" },
  ];

  const handleTheme = async (mode: ThemeMode) => {
    setTheme(mode);
    const ok = await updateSettings({ theme: mode });
    if (ok) toast.success("Tema berhasil diperbarui.");
  };

  const handleLanguage = async (lang: LanguageCode) => {
    const ok = await updateSettings({ language: lang });
    if (ok) {
      toast.success(
        lang === "id"
          ? "Bahasa diubah ke Bahasa Indonesia."
          : "Language switched to English."
      );
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-base font-semibold">Tampilan Tema</h3>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Pilih mode tampilan yang paling nyaman untukmu.
        </p>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const active = currentTheme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleTheme(opt.id)}
                className={cn(
                  "flex flex-col items-start rounded-xl border p-3.5 text-left transition-all cursor-pointer",
                  active
                    ? "border-[var(--text-primary)] bg-[var(--bg-input)]/70"
                    : "border-[var(--border-color)] hover:bg-[var(--bg-hover)]/60"
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <Icon className="h-4.5 w-4.5" />
                  {active && <Check className="h-4 w-4" />}
                </div>
                <span className="mt-3 text-sm font-medium">{opt.label}</span>
                <span className="text-[11.5px] text-[var(--text-secondary)]">
                  {opt.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[var(--border-color)] pt-6">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-[var(--text-secondary)]" />
          <h3 className="text-base font-semibold">Bahasa Antarmuka</h3>
        </div>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          Bahasa yang digunakan pada tombol, menu, dan jawaban default Ruvo.
        </p>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {languages.map((lang) => {
            const active = settings.language === lang.id;
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => handleLanguage(lang.id)}
                className={cn(
                  "flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-all cursor-pointer",
                  active
                    ? "border-[var(--text-primary)] bg-[var(--bg-input)]/70"
                    : "border-[var(--border-color)] hover:bg-[var(--bg-hover)]/60"
                )}
              >
                <div>
                  <p className="text-sm font-medium">{lang.label}</p>
                  <p className="text-[11.5px] text-[var(--text-secondary)]">
                    {lang.sub}
                  </p>
                </div>
                {active && <Check className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
