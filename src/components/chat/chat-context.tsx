"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type {
  Conversation,
  LanguageCode,
  Profile,
  PublicAIConnection,
  UserSettings,
} from "@/types/database";

export type SettingsTabKey =
  | "general"
  | "account"
  | "connections"
  | "personalization"
  | "data";

interface ChatContextValue {
  profile: Profile;
  settings: UserSettings;
  language: LanguageCode;
  conversations: Conversation[];
  connections: PublicAIConnection[];
  activeConnection: PublicAIConnection | null;
  activeConversationId: string | null;
  sidebarOpen: boolean;
  mobileSidebarOpen: boolean;
  settingsOpen: boolean;
  settingsTab: SettingsTabKey;
  searchOpen: boolean;
  libraryOpen: boolean;
  loadingData: boolean;
  setActiveConversationId: (id: string | null) => void;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setMobileSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  openSettings: (tab?: SettingsTabKey) => void;
  closeSettings: () => void;
  setSettingsTab: (tab: SettingsTabKey) => void;
  setSearchOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setLibraryOpen: React.Dispatch<React.SetStateAction<boolean>>;
  refreshConversations: () => Promise<void>;
  refreshConnections: () => Promise<void>;
  upsertConversation: (conv: Conversation) => void;
  selectActiveConnection: (connectionId: string) => Promise<void>;
  updateSettings: (partial: Partial<UserSettings>) => Promise<boolean>;
  renameConversation: (id: string, title: string) => Promise<void>;
  togglePinConversation: (id: string, isPinned: boolean) => Promise<void>;
  toggleArchiveConversation: (id: string, isArchived: boolean) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  deleteAllConversations: () => Promise<void>;
  signOut: () => Promise<void>;
}

const ChatContext = React.createContext<ChatContextValue | null>(null);

export function useChatContext(): ChatContextValue {
  const ctx = React.useContext(ChatContext);
  if (!ctx) {
    throw new Error("useChatContext must be used inside ChatProvider");
  }
  return ctx;
}

export function ChatProvider({
  initialProfile,
  initialSettings,
  initialConversations,
  initialConnections,
  children,
}: {
  initialProfile: Profile;
  initialSettings: UserSettings;
  initialConversations: Conversation[];
  initialConnections: PublicAIConnection[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { setTheme } = useTheme();

  const [profile] = React.useState<Profile>(initialProfile);
  const [settings, setSettings] = React.useState<UserSettings>(initialSettings);
  const [conversations, setConversations] =
    React.useState<Conversation[]>(initialConversations);
  const [connections, setConnections] =
    React.useState<PublicAIConnection[]>(initialConnections);

  const [activeConnectionId, setActiveConnectionId] = React.useState<string | null>(
    () => {
      const bySettings = initialConnections.find(
        (c) => c.id === initialSettings.default_connection_id
      );
      if (bySettings) return bySettings.id;
      const byDefault = initialConnections.find((c) => c.is_default);
      if (byDefault) return byDefault.id;
      return initialConnections[0]?.id ?? null;
    }
  );

  const [activeConversationId, setActiveConversationId] = React.useState<
    string | null
  >(null);
  const [sidebarOpen, setSidebarOpen] = React.useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = React.useState(false);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [settingsTab, setSettingsTab] = React.useState<SettingsTabKey>("general");
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [libraryOpen, setLibraryOpen] = React.useState(false);
  const [loadingData] = React.useState(false);

  // Sync saved theme on mount
  React.useEffect(() => {
    if (initialSettings?.theme) {
      setTheme(initialSettings.theme);
    }
  }, [initialSettings?.theme, setTheme]);

  // Keep activeConnectionId valid whenever connections list changes
  React.useEffect(() => {
    if (connections.length === 0) {
      setActiveConnectionId(null);
      return;
    }
    const stillExists = connections.some((c) => c.id === activeConnectionId);
    if (!stillExists) {
      const preferred =
        connections.find((c) => c.is_default) || connections[0];
      setActiveConnectionId(preferred.id);
    }
  }, [connections, activeConnectionId]);

  const activeConnection = React.useMemo(
    () => connections.find((c) => c.id === activeConnectionId) ?? null,
    [connections, activeConnectionId]
  );

  const openSettings = React.useCallback((tab: SettingsTabKey = "general") => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  }, []);

  const closeSettings = React.useCallback(() => {
    setSettingsOpen(false);
  }, []);

  const refreshConversations = React.useCallback(async () => {
    try {
      const res = await fetch("/api/conversations", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.conversations)) {
        setConversations(data.conversations);
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  const refreshConnections = React.useCallback(async () => {
    try {
      const res = await fetch("/api/connections", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.connections)) {
        setConnections(data.connections);
      }
    } catch {
      // Ignore
    }
  }, []);

  const upsertConversation = React.useCallback((conv: Conversation) => {
    setConversations((prev) => {
      const idx = prev.findIndex((c) => c.id === conv.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], ...conv };
        return next.sort((a, b) => {
          if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
          return (
            new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
          );
        });
      }
      return [conv, ...prev];
    });
  }, []);

  const updateSettings = React.useCallback(
    async (partial: Partial<UserSettings>) => {
      try {
        const res = await fetch("/api/settings", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(partial),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          toast.error(err.error || "Gagal menyimpan pengaturan.");
          return false;
        }
        const data = await res.json();
        if (data.settings) {
          setSettings(data.settings);
          if (partial.theme) setTheme(partial.theme);
        }
        return true;
      } catch {
        toast.error("Gagal menghubungi server.");
        return false;
      }
    },
    [setTheme]
  );

  const selectActiveConnection = React.useCallback(
    async (connectionId: string) => {
      setActiveConnectionId(connectionId);
      setConnections((prev) =>
        prev.map((c) => ({ ...c, is_default: c.id === connectionId }))
      );
      await updateSettings({ default_connection_id: connectionId });
      const chosen = connections.find((c) => c.id === connectionId);
      if (chosen) {
        toast.success(`Model aktif: ${chosen.connection_name} (${chosen.model_id})`);
      }
    },
    [connections, updateSettings]
  );

  const renameConversation = React.useCallback(
    async (id: string, title: string) => {
      const clean = title.trim();
      if (!clean) return;
      const res = await fetch(`/api/conversations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: clean }),
      });
      if (!res.ok) {
        toast.error("Gagal mengganti nama percakapan.");
        return;
      }
      const data = await res.json();
      if (data.conversation) upsertConversation(data.conversation);
      toast.success("Nama percakapan diperbarui.");
    },
    [upsertConversation]
  );

  const togglePinConversation = React.useCallback(
    async (id: string, isPinned: boolean) => {
      const res = await fetch(`/api/conversations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_pinned: !isPinned }),
      });
      if (!res.ok) {
        toast.error("Gagal mengubah status sematan.");
        return;
      }
      const data = await res.json();
      if (data.conversation) upsertConversation(data.conversation);
      toast.success(!isPinned ? "Percakapan disematkan." : "Sematan dilepas.");
    },
    [upsertConversation]
  );

  const toggleArchiveConversation = React.useCallback(
    async (id: string, isArchived: boolean) => {
      const res = await fetch(`/api/conversations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_archived: !isArchived }),
      });
      if (!res.ok) {
        toast.error("Gagal mengarsipkan percakapan.");
        return;
      }
      const data = await res.json();
      if (data.conversation) upsertConversation(data.conversation);
      if (!isArchived && activeConversationId === id) {
        router.push("/chat");
      }
      toast.success(!isArchived ? "Percakapan diarsipkan." : "Percakapan dipulihkan.");
    },
    [activeConversationId, router, upsertConversation]
  );

  const deleteConversation = React.useCallback(
    async (id: string) => {
      const res = await fetch(`/api/conversations/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("Gagal menghapus percakapan.");
        return;
      }
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConversationId === id) {
        router.push("/chat");
      }
      toast.success("Percakapan dihapus.");
    },
    [activeConversationId, router]
  );

  const deleteAllConversations = React.useCallback(async () => {
    const res = await fetch("/api/conversations", { method: "DELETE" });
    if (!res.ok) {
      toast.error("Gagal menghapus semua percakapan.");
      return;
    }
    setConversations([]);
    router.push("/chat");
    toast.success("Semua percakapan telah dihapus.");
  }, [router]);

  const signOut = React.useCallback(async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } catch {
      toast.error("Gagal keluar dari akun.");
    }
  }, [router]);

  const value: ChatContextValue = {
    profile,
    settings,
    language: (settings.language || "id") as LanguageCode,
    conversations,
    connections,
    activeConnection,
    activeConversationId,
    sidebarOpen,
    mobileSidebarOpen,
    settingsOpen,
    settingsTab,
    searchOpen,
    libraryOpen,
    loadingData,
    setActiveConversationId,
    setSidebarOpen,
    setMobileSidebarOpen,
    openSettings,
    closeSettings,
    setSettingsTab,
    setSearchOpen,
    setLibraryOpen,
    refreshConversations,
    refreshConnections,
    upsertConversation,
    selectActiveConnection,
    updateSettings,
    renameConversation,
    togglePinConversation,
    toggleArchiveConversation,
    deleteConversation,
    deleteAllConversations,
    signOut,
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}
