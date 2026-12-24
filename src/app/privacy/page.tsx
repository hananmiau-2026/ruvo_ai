import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { RuvoWordmark } from "@/components/brand/ruvo-logo";

export const metadata: Metadata = {
  title: "Kebijakan Privasi — Ruvo Labs",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] px-6 py-12">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between mb-10">
          <RuvoWordmark size={24} textClassName="text-xl" />
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </Link>
        </div>

        <h1 className="font-serif text-4xl font-semibold tracking-tight mb-3">
          Kebijakan Privasi
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mb-10">
          Ruvo Labs · Terakhir diperbarui: Desember 2026
        </p>

        <article className="space-y-7 text-[15px] leading-relaxed text-[var(--text-primary)]">
          <section>
            <h2 className="text-lg font-semibold mb-2">1. Data yang Kami Kumpulkan</h2>
            <p className="text-[var(--text-secondary)]">
              Saat kamu masuk menggunakan Google OAuth atau email, Ruvo menyimpan informasi dasar akun
              seperti nama, alamat email, dan foto profil. Kami juga menyimpan riwayat percakapan,
              lampiran file yang kamu unggah, serta preferensi pengaturan pribadi.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">2. Keamanan API Key Provider AI</h2>
            <p className="text-[var(--text-secondary)]">
              API Key yang kamu tambahkan di menu <strong>Pengaturan &gt; Koneksi AI</strong>{" "}
              selalu dienkripsi di server menggunakan algoritma <strong>AES-256-GCM</strong> dengan
              nonce unik untuk setiap koneksi. API Key tidak pernah disimpan di{" "}
              <code>localStorage</code>, tidak dicatat di log server, dan tidak pernah dikirimkan
              kembali secara penuh ke browser.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">3. Isolasi Data &amp; Penyimpanan</h2>
            <p className="text-[var(--text-secondary)]">
              Seluruh tabel database PostgreSQL dilindungi dengan Row Level Security (RLS) Supabase
              sehingga hanya kamu yang dapat mengakses percakapan, file, dan koneksi API milikmu.
              File lampiran disimpan pada bucket privat yang dilindungi autentikasi.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">4. Komunikasi dengan Provider Pihak Ketiga</h2>
            <p className="text-[var(--text-secondary)]">
              Pesan yang kamu kirimkan diteruskan melalui server backend Ruvo ke provider AI yang
              kamu pilih sendiri (misalnya OpenAI, Google Gemini, Anthropic, OpenRouter, DeepSeek,
              Groq, Mistral AI, atau endpoint custom HTTPS). Kebijakan privasi provider tersebut
              berlaku untuk pemrosesan prompt pada sisi mereka.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">5. Kontrol &amp; Penghapusan Data</h2>
            <p className="text-[var(--text-secondary)]">
              Kamu dapat mengekspor seluruh percakapan, menghapus percakapan tertentu, menghapus
              semua percakapan, atau menghapus akun secara permanen kapan saja melalui menu{" "}
              <strong>Pengaturan &gt; Akun</strong> dan <strong>Kontrol Data</strong>.
            </p>
          </section>
        </article>

        <div className="mt-12 pt-6 border-t border-[var(--border-color)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>© 2026 Ruvo Labs</span>
          <Link href="/terms" className="underline hover:text-[var(--text-primary)]">
            Ketentuan Layanan
          </Link>
        </div>
      </div>
    </main>
  );
}
