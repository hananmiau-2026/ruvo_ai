"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useChatContext } from "@/components/chat/chat-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ResponseStyle } from "@/types/database";

const STYLES: Array<{ id: ResponseStyle; label: string; desc: string }> = [
  { id: "balanced", label: "Seimbang", desc: "Jelas dan mudah diikuti" },
  { id: "concise", label: "Ringkas", desc: "Langsung ke inti" },
  { id: "detailed", label: "Mendalam", desc: "Penjelasan lengkap & contoh" },
  { id: "professional", label: "Profesional", desc: "Formal dan rapi" },
  { id: "casual", label: "Santai", desc: "Ramah dan komunikatif" },
  { id: "technical", label: "Teknis", desc: "Presisi dengan kode/rumus" },
];

export function PersonalizationTab() {
  const { settings, updateSettings } = useChatContext();
  const [nickname, setNickname] = React.useState(settings.nickname || "");
  const [customInstructions, setCustomInstructions] = React.useState(
    settings.custom_instructions || ""
  );
  const [systemPrompt, setSystemPrompt] = React.useState(
    settings.system_prompt || ""
  );
  const [responseStyle, setResponseStyle] = React.useState<ResponseStyle>(
    settings.response_style || "balanced"
  );
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setNickname(settings.nickname || "");
    setCustomInstructions(settings.custom_instructions || "");
    setSystemPrompt(settings.system_prompt || "");
    setResponseStyle(settings.response_style || "balanced");
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const ok = await updateSettings({
      nickname: nickname.trim(),
      custom_instructions: customInstructions,
      system_prompt: systemPrompt,
      response_style: responseStyle,
    });
    setSaving(false);
    if (ok) toast.success("Personalisasi berhasil disimpan.");
  };

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div>
        <h3 className="text-base font-semibold">Personalisasi Ruvo</h3>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Sesuaikan cara Ruvo menyapa dan menjawab pesanmu di semua percakapan.
        </p>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium">Nama Panggilan Kamu</label>
        <Input
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="Contoh: Wahyu, Budi, atau Sarah"
          maxLength={80}
        />
      </div>

      <div className="space-y-2">
        <label className="text-xs font-medium">Gaya Jawaban AI</label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {STYLES.map((style) => {
            const active = responseStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => setResponseStyle(style.id)}
                className={`rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer ${
                  active
                    ? "border-[var(--text-primary)] bg-[var(--bg-input)]/70"
                    : "border-[var(--border-color)] hover:bg-[var(--bg-hover)]/60"
                }`}
              >
                <p className="text-xs font-semibold">{style.label}</p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  {style.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium">Instruksi Khusus AI</label>
        <Textarea
          rows={3}
          value={customInstructions}
          onChange={(e) => setCustomInstructions(e.target.value)}
          placeholder="Contoh: Saya adalah developer web Next.js. Selalu sertakan tipe TypeScript pada contoh kode."
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-medium">System Prompt Global (Opsional)</label>
        <Textarea
          rows={3}
          value={systemPrompt}
          onChange={(e) => setSystemPrompt(e.target.value)}
          placeholder="Tambahkan aturan global untuk semua model AI..."
        />
      </div>

      <div className="flex justify-end pt-1">
        <Button type="submit" disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Menyimpan...
            </>
          ) : (
            "Simpan Personalisasi"
          )}
        </Button>
      </div>
    </form>
  );
}
