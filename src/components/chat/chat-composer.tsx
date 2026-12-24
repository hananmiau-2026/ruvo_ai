"use client";

import * as React from "react";
import {
  Plus,
  Mic,
  MicOff,
  ArrowUp,
  Square,
  X,
  FileText,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { cn, formatBytes } from "@/lib/utils";
import { MAX_FILES_PER_MESSAGE, validateUploadFile } from "@/lib/security/upload";
import type { AttachmentItem } from "@/types/database";

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: (attachments: AttachmentItem[]) => void;
  onStop?: () => void;
  isStreaming?: boolean;
  disabled?: boolean;
  placeholder?: string;
  disclaimer?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export function ChatComposer({
  value,
  onChange,
  onSend,
  onStop,
  isStreaming = false,
  disabled = false,
  placeholder = "Tanyakan apa saja kepada Ruvo",
  disclaimer = "Ruvo dapat membuat kesalahan. Periksa informasi penting.",
}: ChatComposerProps) {
  const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const recognitionRef = React.useRef<SpeechRecognitionInstance | null>(null);

  const [attachments, setAttachments] = React.useState<AttachmentItem[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const [listening, setListening] = React.useState(false);

  // Auto-grow textarea height smoothly
  React.useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  // Cleanup speech recognition on unmount
  React.useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore
      }
    };
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;

    if (attachments.length + files.length > MAX_FILES_PER_MESSAGE) {
      toast.error(`Maksimal ${MAX_FILES_PER_MESSAGE} lampiran per pesan.`);
      return;
    }

    setUploading(true);
    try {
      for (const file of files) {
        const check = validateUploadFile({
          name: file.name,
          size: file.size,
          type: file.type,
        });
        if (!check.valid) {
          toast.error(check.error || "File tidak valid.");
          continue;
        }

        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.attachment) {
          toast.error(data.error || `Gagal mengunggah ${file.name}`);
          continue;
        }

        setAttachments((prev) => [...prev, data.attachment]);
      }
    } catch {
      toast.error("Gagal mengunggah file lampiran.");
    } finally {
      setUploading(false);
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const toggleVoiceInput = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      toast.info("Browser kamu belum mendukung input suara (Speech Recognition).");
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = "id-ID";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        onChange(value ? `${value} ${transcript}` : transcript);
      }
    };
    recognition.onerror = () => {
      setListening(false);
      toast.error("Gagal mengenali suara. Pastikan izin mikrofon aktif.");
    };
    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  const triggerSend = () => {
    if (isStreaming || uploading || disabled) return;
    if (!value.trim() && attachments.length === 0) return;
    const toSend = [...attachments];
    setAttachments([]);
    onSend(toSend);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      triggerSend();
    }
  };

  const canSend = (value.trim().length > 0 || attachments.length > 0) && !uploading && !disabled;

  return (
    <div className="w-full max-w-[800px] mx-auto px-3 sm:px-4">
      <div
        className={cn(
          "relative flex flex-col rounded-[28px] border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-2.5 transition-shadow duration-150",
          "focus-within:border-[#CFCFCF] dark:focus-within:border-[#555555]"
        )}
        style={{
          boxShadow: "0 4px 20px -6px rgba(0, 0, 0, 0.06)",
        }}
      >
        {/* Attachment previews */}
        {attachments.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2 px-1 pt-1">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="group relative flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs"
              >
                {att.mimeType.startsWith("image/") ? (
                  <ImageIcon className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                ) : (
                  <FileText className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                )}
                <div className="max-w-[150px] min-w-0">
                  <p className="truncate font-medium">{att.name}</p>
                  <p className="text-[10px] text-[var(--text-secondary)]">
                    {formatBytes(att.size)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeAttachment(att.id)}
                  aria-label="Hapus lampiran"
                  className="ml-0.5 rounded-full p-0.5 text-[var(--text-secondary)] hover:bg-[var(--border-color)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className="w-full max-h-[200px] min-h-[28px] resize-none bg-transparent px-1.5 pt-1 pb-2 text-[15px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none disabled:opacity-60"
        />

        <div className="flex items-center justify-between pt-0.5">
          {/* Left: File / Image / PDF Upload (+) */}
          <div className="flex items-center gap-1">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,.pdf,.txt,.md,.csv,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || isStreaming}
              title="Lampirkan file, gambar, atau PDF"
              aria-label="Lampirkan file"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <Plus className="h-4.5 w-4.5" />
              )}
            </button>
          </div>

          {/* Right: Microphone + Send/Stop */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleVoiceInput}
              disabled={isStreaming}
              title={listening ? "Hentikan dikte suara" : "Input suara"}
              aria-label="Input suara"
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full transition-colors cursor-pointer disabled:opacity-50",
                listening
                  ? "bg-red-500/15 text-red-600 animate-pulse"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              )}
            >
              {listening ? (
                <MicOff className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </button>

            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                title="Hentikan jawaban"
                aria-label="Hentikan jawaban"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)] transition-transform active:scale-95 cursor-pointer"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={triggerSend}
                disabled={!canSend}
                title="Kirim pesan"
                aria-label="Kirim pesan"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)] transition-all active:scale-95 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ArrowUp className="h-4.5 w-4.5 stroke-[2.25]" />
              </button>
            )}
          </div>
        </div>
      </div>

      {disclaimer && (
        <p className="mt-2 pb-2 text-center text-[11.5px] text-[var(--text-secondary)]">
          {disclaimer}
        </p>
      )}
    </div>
  );
}
