# Panduan Konfigurasi Supabase

1. **Buat Proyek Baru**
   - Masuk ke [Supabase Dashboard](https://supabase.com/dashboard).
   - Klik **New Project**, beri nama (misal: `ruvo-ai`), pilih region terdekat (misal: Singapore), dan simpan password database dengan aman.

2. **Jalankan Migration SQL**
   - Buka menu **SQL Editor** → **New Query**.
   - Salin seluruh isi file `supabase/migrations/0001_init_ruvo.sql`.
   - Klik **Run**.
   - Migration ini otomatis membuat:
     - Tabel `profiles`, `ai_connections`, `user_settings`, `conversations`, `messages`
     - Foreign key, index, dan trigger `updated_at`
     - Trigger pendaftaran pengguna baru (`handle_new_user`)
     - Kebijakan **Row Level Security (RLS)** untuk isolasi data per pengguna
     - Private Storage bucket `ruvo-attachments` beserta kebijakan akses per folder `user_id`

3. **Aktifkan Email Auth (OTP & Magic Link)**
   - Buka **Authentication** → **Providers** → **Email**.
   - Pastikan **Enable Email provider** aktif.
   - Agar pengguna bisa memasukkan kode OTP 6 digit *maupun* mengklik Magic Link, buka **Authentication** → **Email Templates** → **Magic Link** dan pastikan template berisi `{{ .ConfirmationURL }}` dan `{{ .Token }}`.

4. **Atur Redirect URLs**
   - Buka **Authentication** → **URL Configuration**.
   - **Site URL**: `http://localhost:3000` (ganti dengan domain produksi saat deploy).
   - **Redirect URLs**: tambahkan:
     - `http://localhost:3000/auth/callback`
     - `https://domain-anda.vercel.app/auth/callback`

5. **Salin Kredensial ke `.env.local`**
   - Buka **Project Settings** → **API**:
     - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
     - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
     - `service_role secret` key → `SUPABASE_SERVICE_ROLE_KEY` (**hanya di server, jangan expose ke client**)
