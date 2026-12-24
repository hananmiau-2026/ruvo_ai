"use client";

import * as React from "react";
import {
  Check,
  Copy,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Pencil,
  FileText,
  Image as ImageIcon,
} from "lucide-react";
import { toast } from "sonner";
import { RuvoLogo } from "@/components/brand/ruvo-logo";
import { MarkdownRenderer } from "./markdown-renderer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatBytes } from "@/lib/utils";
import type { Message } from "@/types/database";

interface MessageItemProps {
  message: Message;
  isStreaming?: boolean;
  isLastAssistant?: boolean;
  onRegenerate?: () => void;
  onEditSubmit?: (messageId: string, newContent: string) => void;
  onFeedback?: (messageId: string, feedback: "like" | "dislike" | null) => void;
}

export function MessageItem({
  message,
  isStreaming = false,
  isLastAssistant = false,
  onRegenerate,
  onEditSubmit,
  onFeedback,
}: MessageItemProps) {
  const [copied, setCopied] = React.useState(false);
  const [isEditing, setIsEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(message.content);

  React.useEffect(() => {
    setDraft(message.content);
  }, [message.content]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      toast.success("Teks berhasil disalin.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Gagal menyalin teks.");
    }
  };

  if (message.role === "user") {
    return (
      <div className="group flex w-full flex-col items-end">
        {isEditing ? (
          <div className="w-full max-w-[680px] rounded-[20px] border border-[var(--border-color)] bg-[var(--bg-surface)] p-3.5 shadow-sm">
            <Textarea
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
              className="border-0 bg-transparent p-1 focus-visible:ring-0"
            />
            <div className="mt-2.5 flex items-center justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setDraft(message.content);
                  setIsEditing(false);
                }}
              >
                Batal
              </Button>
              <Button
                size="sm"
                disabled={!draft.trim()}
                onClick={() => {
                  setIsEditing(false);
                  onEditSubmit?.(message.id, draft.trim());
                }}
              >
                Simpan &amp; Kirim
              </Button>
            </div>
          </div>
        ) : (
          <>
            {message.attachments && message.attachments.length > 0 && (
              <div className="mb-2 flex flex-wrap justify-end gap-2 max-w-[85%] sm:max-w-[75%]">
                {message.attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                  >
                    {att.mimeType.startsWith("image/") ? (
                      <ImageIcon className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                    ) : (
                      <FileText className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                    )}
                    <div className="min-w-0 max-w-[180px]">
                      <p className="truncate font-medium">{att.name}</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {formatBytes(att.size)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="max-w-[88%] sm:max-w-[76%] rounded-[20px] bg-[var(--bg-user-bubble)] px-4.5 py-3 text-[15px] leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap break-words">
              {message.content}
            </div>

            {onEditSubmit && (
              <div className="mt-1 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                <button
                  type="button"
                  onClick={handleCopy}
                  title="Salin pesan"
                  aria-label="Salin pesan"
                  className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  title="Edit & kirim ulang"
                  aria-label="Edit pesan"
                  className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // Assistant message: left-aligned, unbubbled, clean ChatGPT layout with Ruvo logo
  return (
    <div className="group flex w-full items-start gap-3.5 sm:gap-4">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--bg-main)]">
        <RuvoLogo
          size={16}
          className={cn(isStreaming && "animate-spin")}
        />
      </div>

      <div className="min-w-0 flex-1">
        {!message.content && isStreaming ? (
          <div className="flex items-center gap-2 py-1 text-sm text-[var(--text-secondary)]">
            <span className="inline-flex gap-1">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--text-secondary)] [animation-delay:-0.3s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--text-secondary)] [animation-delay:-0.15s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--text-secondary)]" />
            </span>
            <span>Ruvo sedang berpikir...</span>
          </div>
        ) : (
          <MarkdownRenderer content={message.content} />
        )}

        {/* Action toolbar */}
        {!isStreaming && message.content && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1 text-[var(--text-secondary)]">
            <button
              type="button"
              onClick={handleCopy}
              title="Salin jawaban"
              aria-label="Salin jawaban"
              className="rounded-lg p-1.5 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>

            {onFeedback && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onFeedback(
                      message.id,
                      message.feedback === "like" ? null : "like"
                    )
                  }
                  title="Suka"
                  aria-label="Suka"
                  className={cn(
                    "rounded-lg p-1.5 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer",
                    message.feedback === "like" && "text-emerald-600 dark:text-emerald-400"
                  )}
                >
                  <ThumbsUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onFeedback(
                      message.id,
                      message.feedback === "dislike" ? null : "dislike"
                    )
                  }
                  title="Tidak suka"
                  aria-label="Tidak suka"
                  className={cn(
                    "rounded-lg p-1.5 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer",
                    message.feedback === "dislike" && "text-red-500"
                  )}
                >
                  <ThumbsDown className="h-4 w-4" />
                </button>
              </>
            )}

            {isLastAssistant && onRegenerate && (
              <button
                type="button"
                onClick={onRegenerate}
                title="Buat ulang jawaban"
                aria-label="Buat ulang jawaban"
                className="rounded-lg p-1.5 hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}

            {message.model && (
              <span className="ml-2 text-[11px] text-[var(--text-secondary)]/75">
                {message.model}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
