# Ruvo — AI Chat Assistant Full-Stack

Ruvo adalah aplikasi web AI Chat Assistant full-stack dengan desain modern, minimalis, elegan, dan responsif. Dibangun dengan Next.js (App Router), TypeScript, Tailwind CSS, Supabase Auth & PostgreSQL, serta arsitektur multi-provider AI dengan enkripsi API Key **AES-256-GCM** di server.

## Fitur Utama

- **Halaman Login Minimalis** — Autentikasi Google OAuth, login email OTP & Magic Link, registrasi otomatis, dan redirect sesi aman.
- **Antarmuka Percakapan ala ChatGPT** — Sidebar kiri 260px (drawer pada mobile), pengelompokan riwayat (*Hari ini, Kemarin, 7 hari terakhir, 30 hari terakhir, Lebih lama*), sematkan, arsipkan, ganti nama, hapus, dan pencarian percakapan.
- **Streaming Real-Time** — Mendukung Markdown, tabel, KaTeX (rumus matematika), syntax highlighting, tombol **Copy Code**, stop generate, edit & kirim ulang pesan, buat ulang jawaban, suka/tidak suka, auto-scroll, dan pembuatan judul otomatis.
- **Input Pesan Modern** — Textarea auto-grow, unggah gambar/PDF/dokumen ke Supabase private Storage, dikte suara (Speech Recognition), serta shortcut `Enter` / `Shift+Enter`.
- **Multi-Provider API AI Dinamis** — Pengguna dapat menyimpan dan mengganti koneksi langsung dari header tanpa reload:
  - OpenAI
  - Google Gemini
  - Anthropic Claude
  - OpenRouter
  - DeepSeek
  - Groq
  - Mistral AI
  - Custom OpenAI-Compatible API (HTTPS)
- **Keamanan Production** — Enkripsi AES-256-GCM + nonce unik per API key, masking key, Row Level Security (RLS) Supabase, proteksi SSRF pada custom endpoint, rate limiting, validasi file upload, dan sanitasi Markdown (anti-XSS).
- **Tema & Bahasa** — Light mode, Dark mode, ikuti sistem, serta Bahasa Indonesia & English.

## Struktur Folder

```text
ruvo/
├── supabase/migrations/0001_init_ruvo.sql   # Schema PostgreSQL, RLS, Triggers, Storage bucket
├── docs/
│   ├── SUPABASE_SETUP.md                    # Panduan setup Supabase
│   ├── GOOGLE_OAUTH_SETUP.md                # Panduan Google OAuth
│   ├── ADDING_AI_PROVIDERS.md               # Panduan menambah provider AI baru
│   └── VERCEL_DEPLOYMENT.md                 # Panduan deploy ke Vercel
├── src/
│   ├── middleware.ts                        # Proteksi route & refresh sesi Supabase
│   ├── app/
│   │   ├── login/page.tsx                   # Halaman login Ruvo
│   │   ├── auth/callback/route.ts           # Callback OAuth & Magic Link
│   │   ├── chat/                            # Halaman chat baru & [conversationId]
│   │   ├── settings/                        # Pengaturan, /connections, /account
│   │   ├── privacy/page.tsx                 # Kebijakan Privasi
│   │   ├── terms/page.tsx                   # Ketentuan Layanan
│   │   └── api/                             # Route backend aman (chat, connections, upload, dll.)
│   ├── components/                          # Brand, UI (Shadcn), Auth, Chat, Settings
│   ├── lib/
│   │   ├── ai/                              # Registry provider, factory, & adapters
│   │   ├── security/                        # AES-256-GCM crypto, SSRF guard, rate limit, upload validator
│   │   ├── supabase/                        # Client, server, admin, & middleware helper
│   │   ├── i18n.ts                          # Kamus Bahasa Indonesia & English
│   │   └── utils.ts
│   └── types/database.ts
└── .env.example
```

## Mulai Cepat (Lokal)

1. **Instal dependensi:**
   ```bash
   npm install
   ```

2. **Siapkan environment variables:**
   Salin `.env.example` menjadi `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Buat kunci enkripsi 32-byte untuk `API_KEY_ENCRYPTION_SECRET`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. **Jalankan migrasi Supabase:**
   Ikuti [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md) dan jalankan file `supabase/migrations/0001_init_ruvo.sql`.

4. **Konfigurasi Google OAuth:**
   Ikuti [docs/GOOGLE_OAUTH_SETUP.md](docs/GOOGLE_OAUTH_SETUP.md).

5. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000`.

## Panduan Tambahan

- [Setup Supabase & Storage](docs/SUPABASE_SETUP.md)
- [Setup Google OAuth](docs/GOOGLE_OAUTH_SETUP.md)
- [Menambah Provider AI Baru](docs/ADDING_AI_PROVIDERS.md)
- [Deployment ke Vercel](docs/VERCEL_DEPLOYMENT.md)

## Perintah Validasi

```bash
npm run typecheck
npm run build
```

## Catatan Keamanan Penting

- Jangan pernah menaruh API Key AI atau `SUPABASE_SERVICE_ROLE_KEY` pada variabel berawalan `NEXT_PUBLIC_`.
- Pastikan `API_KEY_ENCRYPTION_SECRET` selalu disimpan secara konsisten; mengganti secret ini akan membuat API Key terenkripsi yang sudah tersimpan tidak dapat didekripsi.
- Untuk deployment multi-instance berskala besar, ganti in-memory rate limiter pada `src/lib/security/rate-limit.ts` dengan Redis/Upstash.
