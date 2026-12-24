import type { Metadata } from "next";
import { SettingsPageClient } from "@/components/settings/settings-page-client";

export const metadata: Metadata = {
  title: "Pengaturan — Ruvo",
};

export default function SettingsPage() {
  return <SettingsPageClient initialTab="general" />;
}
