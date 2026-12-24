import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { isToday, isYesterday, subDays, isAfter } from "date-fns";
import type { Conversation } from "@/types/database";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface GroupedConversations {
  pinned: Conversation[];
  today: Conversation[];
  yesterday: Conversation[];
  last7Days: Conversation[];
  last30Days: Conversation[];
  older: Conversation[];
}

export function groupConversationsByDate(
  conversations: Conversation[]
): GroupedConversations {
  const now = new Date();
  const sevenDaysAgo = subDays(now, 7);
  const thirtyDaysAgo = subDays(now, 30);

  const groups: GroupedConversations = {
    pinned: [],
    today: [],
    yesterday: [],
    last7Days: [],
    last30Days: [],
    older: [],
  };

  for (const conv of conversations) {
    if (conv.is_archived) continue;
    if (conv.is_pinned) {
      groups.pinned.push(conv);
      continue;
    }

    const updated = new Date(conv.updated_at || conv.created_at);
    if (isToday(updated)) {
      groups.today.push(conv);
    } else if (isYesterday(updated)) {
      groups.yesterday.push(conv);
    } else if (isAfter(updated, sevenDaysAgo)) {
      groups.last7Days.push(conv);
    } else if (isAfter(updated, thirtyDaysAgo)) {
      groups.last30Days.push(conv);
    } else {
      groups.older.push(conv);
    }
  }

  return groups;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function getInitials(name?: string | null, email?: string | null): string {
  const source = (name || email || "R").trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}
