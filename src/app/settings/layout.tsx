import * as React from "react";
import { loadWorkspaceBootstrap } from "@/lib/workspace-data";
import { ChatProvider } from "@/components/chat/chat-context";

export const dynamic = "force-dynamic";

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const data = await loadWorkspaceBootstrap();

  return (
    <ChatProvider
      initialProfile={data.profile}
      initialSettings={data.settings}
      initialConversations={data.conversations}
      initialConnections={data.connections}
    >
      {children}
    </ChatProvider>
  );
}
