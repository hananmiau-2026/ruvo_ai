import type { Metadata } from "next";
import { SettingsPageClient } from "@/components/settings/settings-page-client";

export const metadata: Metadata = {
  title: "Koneksi AI — Ruvo",
};

export default function SettingsConnectionsPage() {
  return <SettingsPageClient initialTab="connections" />;
}
