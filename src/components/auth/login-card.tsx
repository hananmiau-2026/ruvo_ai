"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, Mail, ArrowLeft, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { RuvoLogo } from "@/components/brand/ruvo-logo";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured, getAppUrl } from "@/lib/env";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export function LoginCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get("redirect") || "/chat";
  const callbackError = searchParams.get("error");

  const [email, setEmail] = React.useState("");
  const [otpCode, setOtpCode] = React.useState("");
  const [step, setStep] = React.useState<"login" | "otp">("login");
  const [googleLoading, setGoogleLoading] = React.useState(false);
  const [emailLoading, setEmailLoading] = React.useState(false);
  const [verifyLoading, setVerifyLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(
    callbackError === "auth_callback_failed"
      ? "Verifikasi login gagal atau tautan sudah kedaluwarsa. Silakan coba lagi."
      : null
  );
  const [infoMsg, setInfoMsg] = React.useState<string | null>(null);

  const supabaseReady = isSupabaseConfigured();

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    if (!supabaseReady) {
      setErrorMsg(
        "Supabase belum dikonfigurasi. Lengkapi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di file .env.local."
      );
      return;
    }

    try {
      setGoogleLoading(true);
      const supabase = createClient();
      const callbackUrl = `${getAppUrl()}/auth/callback?next=${encodeURIComponent(
        redirectPath
      )}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (error) {
        setErrorMsg("Gagal memulai login dengan Google. " + error.message);
        setGoogleLoading(false);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menghubungkan ke Google."
      );
      setGoogleLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMsg("Masukkan alamat email yang valid.");
      return;
    }

    if (!supabaseReady) {
      setErrorMsg(
        "Supabase belum dikonfigurasi. Lengkapi file .env.local terlebih dahulu."
      );
      return;
    }

    try {
      setEmailLoading(true);
      const supabase = createClient();
      const callbackUrl = `${getAppUrl()}/auth/callback?next=${encodeURIComponent(
        redirectPath
      )}`;

      const { error } = await supabase.auth.signInWithOtp({
        email: trimmed,
        options: {
          shouldCreateUser: true,
          emailRedirectTo: callbackUrl,
        },
      });

      if (error) {
        if (error.message.toLowerCase().includes("rate limit")) {
          setErrorMsg(
            "Terlalu banyak percobaan pengiriman email. Silakan tunggu beberapa menit."
          );
        } else {
          setErrorMsg("Gagal mengirim tautan/kode masuk: " + error.message);
        }
        return;
      }

      setStep("otp");
      setInfoMsg(
        `Kami telah mengirim kode OTP dan Magic Link ke ${trimmed}. Periksa kotak masuk atau folder spam kamu.`
      );
      toast.success("Email verifikasi berhasil dikirim!");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memproses login email."
      );
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const code = otpCode.trim();
    if (code.length < 6) {
      setErrorMsg("Masukkan kode verifikasi 6 digit dari email kamu.");
      return;
    }

    try {
      setVerifyLoading(true);
      const supabase = createClient();
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: code,
        type: "email",
      });

      if (error) {
        setErrorMsg("Kode verifikasi salah atau sudah kedaluwarsa.");
        return;
      }

      toast.success("Berhasil masuk ke Ruvo!");
      router.push(redirectPath);
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat memverifikasi kode."
      );
    } finally {
      setVerifyLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-[450px] flex flex-col items-center"
    >
      {/* Brand header */}
      <div className="mb-7 inline-flex items-center gap-2.5 text-[#171717] select-none">
        <RuvoLogo size={28} className="text-[#171717]" />
        <span className="font-serif text-[26px] font-bold tracking-tight leading-none">
          Ruvo
        </span>
      </div>

      {/* Main Heading */}
      <h1 className="font-serif text-[38px] sm:text-[42px] font-medium tracking-tight text-[#171717] leading-[1.15] text-center">
        {step === "login" ? "Masuk" : "Cek email kamu"}
      </h1>

      <p className="mt-2.5 mb-8 text-[15px] text-[#737373] text-center">
        {step === "login"
          ? "Gunakan akun Ruvo kamu untuk melanjutkan"
          : `Masukkan kode verifikasi yang dikirim ke ${email}`}
      </p>

      {/* Card container — exact reference specifications */}
      <div
        className="w-full bg-white border border-[#EAEAEA] rounded-[32px] p-[28px]"
        style={{
          boxShadow:
            "0 10px 30px -12px rgba(0, 0, 0, 0.06), 0 2px 6px -2px rgba(0, 0, 0, 0.03)",
        }}
      >
        {!supabaseReady && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 leading-relaxed">
            <strong>Mode Setup:</strong> Konfigurasikan{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
              .env.local
            </code>{" "}
            dengan kredensial Supabase agar autentikasi Google &amp; email aktif.
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 leading-relaxed"
          >
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 leading-relaxed">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{infoMsg}</span>
          </div>
        )}

        {step === "login" ? (
          <>
            {/* Google Sign-In Button */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleLoading || emailLoading}
              className="w-full h-[46px] rounded-[12px] bg-[#F2F2F2] hover:bg-[#E7E7E7] active:scale-[0.99] text-[#171717] text-[14.5px] font-medium flex items-center justify-center gap-2.5 transition-all duration-150 disabled:opacity-60 cursor-pointer"
            >
              {googleLoading ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#171717]" />
              ) : (
                <GoogleIcon />
              )}
              <span>
                {googleLoading ? "Menghubungkan ke Google..." : "Lanjut dengan Google"}
              </span>
            </button>

            {/* Divider "ATAU" */}
            <div className="my-5 flex items-center justify-center">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#8A8A8A]">
                ATAU
              </span>
            </div>

            {/* Email Form */}
            <form onSubmit={handleEmailLogin} className="space-y-3">
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Alamat Gmail atau email lainnya"
                disabled={emailLoading || googleLoading}
                className="w-full h-[46px] rounded-[12px] bg-[#F2F2F2] px-4 text-[14.5px] text-[#171717] placeholder:text-[#8A8A8A] border border-transparent focus:border-[#D4D4D4] focus:bg-[#EFEFEF] focus:outline-none transition-all duration-150 disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={emailLoading || googleLoading}
                className="w-full h-[46px] rounded-[12px] bg-[#191919] hover:bg-[#2C2C2C] active:scale-[0.99] text-white text-[14.5px] font-bold flex items-center justify-center gap-2 transition-all duration-150 disabled:opacity-60 cursor-pointer"
              >
                {emailLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Mengirim tautan...</span>
                  </>
                ) : (
                  <span>Lanjut dengan email</span>
                )}
              </button>
            </form>

            {/* Legal fine print */}
            <p className="mt-5 text-center text-[12px] leading-relaxed text-[#737373]">
              Dengan melanjutkan, kamu menyetujui{" "}
              <Link
                href="/privacy"
                className="text-[#171717] underline underline-offset-2 hover:text-[#404040] transition-colors"
              >
                Kebijakan Privasi
              </Link>{" "}
              Ruvo Labs.
            </p>
          </>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-3.5">
            <div className="flex items-center gap-2 rounded-xl bg-[#F5F5F5] px-3.5 py-2.5 text-xs text-[#525252]">
              <Mail className="h-4 w-4 shrink-0 text-[#171717]" />
              <span className="truncate">
                Kamu juga dapat mengklik <strong>Magic Link</strong> langsung di email kamu.
              </span>
            </div>

            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
              placeholder="Masukkan kode OTP (6 digit)"
              disabled={verifyLoading}
              className="w-full h-[46px] rounded-[12px] bg-[#F2F2F2] px-4 text-center font-mono text-lg tracking-[0.35em] text-[#171717] placeholder:tracking-normal placeholder:font-sans placeholder:text-[14px] placeholder:text-[#8A8A8A] border border-transparent focus:border-[#D4D4D4] focus:outline-none transition-all duration-150"
            />

            <button
              type="submit"
              disabled={verifyLoading}
              className="w-full h-[46px] rounded-[12px] bg-[#191919] hover:bg-[#2C2C2C] text-white text-[14.5px] font-bold flex items-center justify-center gap-2 transition-all duration-150 disabled:opacity-60 cursor-pointer"
            >
              {verifyLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <span>Verifikasi &amp; Masuk</span>
              )}
            </button>

            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setStep("login");
                  setOtpCode("");
                  setErrorMsg(null);
                  setInfoMsg(null);
                }}
                className="inline-flex items-center gap-1 text-[#737373] hover:text-[#171717] transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Ganti email
              </button>

              <button
                type="button"
                onClick={handleEmailLogin}
                disabled={emailLoading}
                className="text-[#171717] font-medium hover:underline cursor-pointer disabled:opacity-50"
              >
                {emailLoading ? "Mengirim ulang..." : "Kirim ulang kode"}
              </button>
            </div>
          </form>
        )}
      </div>
    </motion.div>
  );
}
