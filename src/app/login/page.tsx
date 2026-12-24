import * as React from "react";
import type { Metadata } from "next";
import { LoginCard } from "@/components/auth/login-card";

export const metadata: Metadata = {
  title: "Masuk — Ruvo",
  description: "Masuk ke akun Ruvo untuk mulai mengobrol dengan asisten AI.",
};

export default function LoginPage() {
  return (
    <main className="light min-h-screen w-full bg-[#FFFFFF] text-[#171717] flex items-center justify-center px-5 py-12">
      <React.Suspense
        fallback={
          <div className="w-full max-w-[450px] h-[420px] rounded-[32px] border border-[#EAEAEA] bg-white animate-pulse" />
        }
      >
        <LoginCard />
      </React.Suspense>
    </main>
  );
}
