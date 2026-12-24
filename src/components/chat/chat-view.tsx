"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowDown,
  Code2,
  PenLine,
  BookOpen,
  Lightbulb,
  AlertCircle,
  Settings,
} from "lucide-react";
import { toast } from "sonner";
import { RuvoLogo } from "@/components/brand/ruvo-logo";
import { useChatContext } from "./chat-context";
import { ChatComposer } from "./chat-composer";
import { MessageItem } from "./message-item";
import { getStrings } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import type { AttachmentItem, Message } from "@/types/database";

const SUGGESTION_ICONS = [Code2, PenLine, BookOpen, Lightbulb];

interface ChatViewProps {
  conversationId?: string | null;
  initialMessages?: Message[];
}

export function ChatView({
  conversationId = null,
  initialMessages = [],
}: ChatViewProps) {
  const router = useRouter();
  const {
    language,
    connections,
    activeConnection,
    setActiveConversationId,
    upsertConversation,
    openSettings,
  } = useChatContext();
  const t = getStrings(language);

  const [messages, setMessages] = React.useState<Message[]>(initialMessages);
  const [input, setInput] = React.useState("");
  const [isStreaming, setIsStreaming] = React.useState(false);
  const [errorBanner, setErrorBanner] = React.useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = React.useState(false);

  const currentConvIdRef = React.useRef<string | null>(conversationId);
  const abortControllerRef = React.useRef<AbortController | null>(null);
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const shouldAutoScrollRef = React.useRef(true);

  React.useEffect(() => {
    currentConvIdRef.current = conversationId;
    setActiveConversationId(conversationId);
    setMessages(initialMessages);
    setErrorBanner(null);
  }, [conversationId, initialMessages, setActiveConversationId]);

  const scrollToBottom = React.useCallback((smooth = false) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
  }, []);

  React.useEffect(() => {
    if (shouldAutoScrollRef.current) {
      scrollToBottom(false);
    }
  }, [messages, scrollToBottom]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distance < 120;
    shouldAutoScrollRef.current = nearBottom;
    setShowScrollBottom(distance > 180);
  };

  const stopGeneration = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsStreaming(false);
  };

  const executeStream = async ({
    text,
    attachments = [],
    regenerate = false,
    editMessageId = null,
  }: {
    text: string;
    attachments?: AttachmentItem[];
    regenerate?: boolean;
    editMessageId?: string | null;
  }) => {
    setErrorBanner(null);

    if (connections.length === 0 || !activeConnection) {
      setErrorBanner(
        "Belum ada API Key AI yang terhubung. Tambahkan koneksi terlebih dahulu di Pengaturan > Koneksi AI."
      );
      openSettings("connections");
      return;
    }

    const tempUserId = `temp-user-${Date.now()}`;
    const tempAiId = `temp-ai-${Date.now()}`;

    if (editMessageId) {
      setMessages((prev) => {
        const idx = prev.findIndex((m) => m.id === editMessageId);
        const kept = idx >= 0 ? prev.slice(0, idx) : prev;
        return [
          ...kept,
          {
            id: tempUserId,
            conversation_id: currentConvIdRef.current || "",
            role: "user",
            content: text,
            provider: null,
            model: null,
            attachments,
            created_at: new Date().toISOString(),
          },
          {
            id: tempAiId,
            conversation_id: currentConvIdRef.current || "",
            role: "assistant",
            content: "",
            provider: activeConnection.provider,
            model: activeConnection.model_id,
            attachments: [],
            created_at: new Date().toISOString(),
          },
        ];
      });
    } else if (regenerate) {
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        const kept = last?.role === "assistant" ? prev.slice(0, -1) : prev;
        return [
          ...kept,
          {
            id: tempAiId,
            conversation_id: currentConvIdRef.current || "",
            role: "assistant",
            content: "",
            provider: activeConnection.provider,
            model: activeConnection.model_id,
            attachments: [],
            created_at: new Date().toISOString(),
          },
        ];
      });
    } else {
      setMessages((prev) => [
        ...prev,
        {
          id: tempUserId,
          conversation_id: currentConvIdRef.current || "",
          role: "user",
          content: text,
          provider: null,
          model: null,
          attachments,
          created_at: new Date().toISOString(),
        },
        {
          id: tempAiId,
          conversation_id: currentConvIdRef.current || "",
          role: "assistant",
          content: "",
          provider: activeConnection.provider,
          model: activeConnection.model_id,
          attachments: [],
          created_at: new Date().toISOString(),
        },
      ]);
    }

    shouldAutoScrollRef.current = true;
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let resolvedConvId = currentConvIdRef.current;
    let wasNewConversation = false;
    let streamedText = "";

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          conversationId: currentConvIdRef.current,
          connectionId: activeConnection.id,
          message: text,
          attachments,
          regenerate,
          editMessageId,
        }),
      });

      if (!res.ok || !res.body) {
        const errData = await res.json().catch(() => ({}));
        const msg =
          errData.error ||
          "Gagal terhubung dengan server AI. Silakan periksa pengaturan koneksimu.";
        setErrorBanner(msg);
        toast.error(msg);
        setMessages((prev) => prev.filter((m) => m.id !== tempAiId));
        if (errData.code === "NO_AI_CONNECTION") {
          openSettings("connections");
        }
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const chunk of events) {
          const line = chunk.trim();
          if (!line.startsWith("data:")) continue;
          const payloadStr = line.slice(5).trim();
          if (!payloadStr) continue;

          try {
            const event = JSON.parse(payloadStr);

            if (event.type === "meta") {
              resolvedConvId = event.conversationId;
              wasNewConversation = Boolean(event.isNewConversation);
              currentConvIdRef.current = resolvedConvId;
              setActiveConversationId(resolvedConvId);

              if (event.userMessageId) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === tempUserId
                      ? {
                          ...m,
                          id: event.userMessageId,
                          conversation_id: resolvedConvId || "",
                        }
                      : m
                  )
                );
              }

              if (wasNewConversation && resolvedConvId) {
                const nowIso = new Date().toISOString();
                upsertConversation({
                  id: resolvedConvId,
                  user_id: "",
                  title: text.trim().slice(0, 48) || "Chat Baru",
                  is_pinned: false,
                  is_archived: false,
                  created_at: nowIso,
                  updated_at: nowIso,
                });
                // Update URL cleanly without unmounting streaming view
                window.history.replaceState(null, "", `/chat/${resolvedConvId}`);
              }
            } else if (event.type === "token" && typeof event.content === "string") {
              streamedText += event.content;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === tempAiId
                    ? { ...m, content: m.content + event.content }
                    : m
                )
              );
            } else if (event.type === "error") {
              const msg = event.error || "Terjadi kesalahan dari provider AI.";
              setErrorBanner(msg);
              toast.error(msg);
              if (!streamedText) {
                setMessages((prev) => prev.filter((m) => m.id !== tempAiId));
              }
            } else if (event.type === "done") {
              if (event.assistantMessageId) {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === tempAiId
                      ? {
                          ...m,
                          id: event.assistantMessageId,
                          conversation_id: resolvedConvId || "",
                        }
                      : m
                  )
                );
              }
            }
          } catch {
            // Skip malformed event
          }
        }
      }

      // Generate concise conversation title asynchronously after first exchange
      if (wasNewConversation && resolvedConvId && streamedText.trim()) {
        fetch("/api/title", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            conversationId: resolvedConvId,
            connectionId: activeConnection.id,
            firstMessage: text,
          }),
        })
          .then((r) => r.json())
          .then((data) => {
            if (data?.title && resolvedConvId) {
              const nowIso = new Date().toISOString();
              upsertConversation({
                id: resolvedConvId,
                user_id: "",
                title: data.title,
                is_pinned: false,
                is_archived: false,
                created_at: nowIso,
                updated_at: nowIso,
              });
            }
          })
          .catch(() => {});
      }
    } catch (err) {
      const aborted = err instanceof Error && err.name === "AbortError";
      if (!aborted) {
        const msg = "Koneksi terputus. Silakan coba kirim ulang pesan.";
        setErrorBanner(msg);
        toast.error(msg);
      }
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
      if (wasNewConversation && resolvedConvId) {
        router.refresh();
      }
    }
  };

  const handleSend = (attachments: AttachmentItem[]) => {
    const text = input.trim();
    if (!text && attachments.length === 0) return;
    setInput("");
    void executeStream({ text, attachments });
  };

  const handleRegenerate = () => {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
    void executeStream({
      text: lastUserMsg?.content || "",
      regenerate: true,
    });
  };

  const handleEditSubmit = (messageId: string, newContent: string) => {
    void executeStream({
      text: newContent,
      editMessageId: messageId,
    });
  };

  const handleFeedback = async (
    messageId: string,
    feedback: "like" | "dislike" | null
  ) => {
    if (messageId.startsWith("temp-")) return;
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, feedback } : m))
    );
    await fetch(`/api/messages/${messageId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feedback }),
    }).catch(() => {});
  };

  const isEmptyState = messages.length === 0;
  const lastAssistantId = [...messages]
    .reverse()
    .find((m) => m.role === "assistant")?.id;

  return (
    <div className="relative flex flex-1 flex-col min-h-0 overflow-hidden">
      {/* Error banner */}
      {errorBanner && (
        <div className="mx-auto mt-2 w-full max-w-[800px] px-3 sm:px-4 shrink-0">
          <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => openSettings("connections")}
              className="shrink-0 font-semibold underline cursor-pointer"
            >
              Pengaturan
            </button>
          </div>
        </div>
      )}

      {isEmptyState ? (
        /* Centered New Chat Welcome View */
        <div className="flex flex-1 flex-col items-center justify-center px-3 sm:px-6 pb-10 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="flex w-full max-w-[800px] flex-col items-center"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-sm">
              <RuvoLogo size={26} />
            </div>

            <h1 className="mb-7 text-center text-[26px] sm:text-[32px] font-semibold tracking-tight text-[var(--text-primary)]">
              {t.welcomeHeading}
            </h1>

            {/* Gentle setup banner when user hasn't added any API key yet */}
            {connections.length === 0 && (
              <div className="mb-5 w-full max-w-[740px] rounded-2xl border border-[var(--border-color)] bg-[var(--bg-sidebar)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {t.noConnectionTitle}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {t.noConnectionDesc}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => openSettings("connections")}
                  className="shrink-0"
                >
                  <Settings className="h-3.5 w-3.5" />
                  {t.setupConnectionBtn}
                </Button>
              </div>
            )}

            <div className="w-full">
              <ChatComposer
                value={input}
                onChange={setInput}
                onSend={handleSend}
                onStop={stopGeneration}
                isStreaming={isStreaming}
                placeholder={t.inputPlaceholder}
                disclaimer=""
              />
            </div>

            {/* Prompt Suggestion Cards */}
            <div className="mt-6 grid w-full max-w-[760px] grid-cols-1 sm:grid-cols-2 gap-2.5 px-3 sm:px-4">
              {t.suggestions.map((item, idx) => {
                const Icon = SUGGESTION_ICONS[idx % SUGGESTION_ICONS.length];
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => setInput(item.prompt)}
                    className="group flex items-start gap-3 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] px-4 py-3.5 text-left transition-all duration-150 hover:bg-[var(--bg-hover)]/60 cursor-pointer"
                  >
                    <div className="mt-0.5 rounded-lg bg-[var(--bg-input)] p-1.5 text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-medium text-[var(--text-primary)]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[var(--text-secondary)] line-clamp-1">
                        {item.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>
      ) : (
        /* Active Conversation Thread */
        <>
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto px-3 sm:px-6 pt-4 pb-8"
          >
            <div className="mx-auto flex w-full max-w-[780px] flex-col gap-7">
              {messages.map((msg, idx) => (
                <MessageItem
                  key={msg.id}
                  message={msg}
                  isStreaming={isStreaming && idx === messages.length - 1 && msg.role === "assistant"}
                  isLastAssistant={msg.id === lastAssistantId}
                  onRegenerate={handleRegenerate}
                  onEditSubmit={handleEditSubmit}
                  onFeedback={handleFeedback}
                />
              ))}
            </div>
          </div>

          {/* Floating Scroll-to-bottom button */}
          {showScrollBottom && (
            <button
              type="button"
              onClick={() => scrollToBottom(true)}
              aria-label="Gulir ke bawah"
              className="absolute bottom-[132px] left-1/2 -translate-x-1/2 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-md hover:bg-[var(--bg-hover)] transition-all cursor-pointer"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
          )}

          {/* Pinned bottom composer */}
          <div className="shrink-0 bg-gradient-to-t from-[var(--bg-main)] via-[var(--bg-main)] to-transparent pt-2">
            <ChatComposer
              value={input}
              onChange={setInput}
              onSend={handleSend}
              onStop={stopGeneration}
              isStreaming={isStreaming}
              placeholder={t.inputPlaceholder}
              disclaimer={t.disclaimer}
            />
          </div>
        </>
      )}
    </div>
  );
}
