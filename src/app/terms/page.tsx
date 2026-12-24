import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { RuvoWordmark } from "@/components/brand/ruvo-logo";

export const metadata: Metadata = {
  title: "Ketentuan Layanan — Ruvo Labs",
};

export default function TermsPage() {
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
          Ketentuan Layanan
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mb-10">
          Ruvo Labs · Terakhir diperbarui: Desember 2026
        </p>

        <article className="space-y-7 text-[15px] leading-relaxed text-[var(--text-primary)]">
          <section>
            <h2 className="text-lg font-semibold mb-2">1. Penggunaan Layanan</h2>
            <p className="text-[var(--text-secondary)]">
              Ruvo adalah antarmuka asisten AI yang memungkinkan pengguna menghubungkan API Key
              provider AI pilihan mereka secara mandiri. Pengguna bertanggung jawab menjaga keamanan
              akun serta mematuhi kebijakan penggunaan masing-masing provider AI.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">2. Akurasi Jawaban AI</h2>
            <p className="text-[var(--text-secondary)]">
              Model AI dapat menghasilkan informasi yang tidak akurat atau tidak lengkap. Selalu
              verifikasi informasi penting terkait medis, hukum, keuangan, maupun keamanan siber
              sebelum mengambil keputusan.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">3. Endpoint Kustom &amp; Keamanan</h2>
            <p className="text-[var(--text-secondary)]">
              Pengguna dilarang memanfaatkan fitur Custom OpenAI-Compatible API untuk memindai
              jaringan internal, melakukan serangan SSRF, atau menyalahgunakan infrastruktur server.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">4. Perubahan Ketentuan</h2>
            <p className="text-[var(--text-secondary)]">
              Ruvo Labs dapat memperbarui ketentuan ini sewaktu-waktu seiring pengembangan fitur
              baru dan peningkatan keamanan platform.
            </p>
          </section>
        </article>

        <div className="mt-12 pt-6 border-t border-[var(--border-color)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>© 2026 Ruvo Labs</span>
          <Link href="/privacy" className="underline hover:text-[var(--text-primary)]">
            Kebijakan Privasi
          </Link>
        </div>
      </div>
    </main>
  );
}
