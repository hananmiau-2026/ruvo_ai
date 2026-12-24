import type { ResponseStyle, UserSettings } from "@/types/database";

const STYLE_PROMPTS: Record<ResponseStyle, string> = {
  balanced: "Berikan jawaban yang seimbang, jelas, terstruktur, dan mudah dipahami.",
  concise: "Berikan jawaban yang ringkas, padat, dan langsung ke inti permasalahan.",
  detailed: "Berikan jawaban yang mendalam, menyeluruh, lengkap dengan contoh relevan.",
  professional: "Gunakan nada bahasa profesional, formal, dan terstruktur rapi.",
  casual: "Gunakan gaya bahasa santai, ramah, dan komunikatif seperti rekan kerja.",
  technical: "Gunakan penjelasan teknis yang akurat, presisi, lengkap dengan contoh kode atau rumus bila relevan.",
};

export function buildSystemPrompt(
  connectionPrompt?: string | null,
  settings?: Partial<UserSettings> | null
): string {
  const parts: string[] = [
    "Kamu adalah Ruvo, asisten AI yang cerdas, membantu, jujur, dan ramah.",
  ];

  if (settings?.language === "en") {
    parts.push("Respond in English unless the user explicitly writes in another language.");
  } else {
    parts.push("Gunakan Bahasa Indonesia yang alami dan jelas kecuali pengguna meminta bahasa lain.");
  }

  if (settings?.nickname?.trim()) {
    parts.push(`Nama panggilan pengguna adalah "${settings.nickname.trim()}". Sapa dengan wajar bila relevan.`);
  }

  if (settings?.response_style && STYLE_PROMPTS[settings.response_style]) {
    parts.push(STYLE_PROMPTS[settings.response_style]);
  }

  if (settings?.custom_instructions?.trim()) {
    parts.push(`Instruksi khusus pengguna:\n${settings.custom_instructions.trim()}`);
  }

  if (settings?.system_prompt?.trim()) {
    parts.push(settings.system_prompt.trim());
  }

  if (connectionPrompt?.trim()) {
    parts.push(connectionPrompt.trim());
  }

  return parts.join("\n\n");
}
