import type { Metadata } from "next";
import { SettingsPageClient } from "@/components/settings/settings-page-client";

export const metadata: Metadata = {
  title: "Akun — Ruvo",
};

export default function SettingsAccountPage() {
  return <SettingsPageClient initialTab="account" />;
}
