# Panduan Deployment ke Vercel

1. **Push Kode ke Repository GitHub/GitLab/Bitbucket**
   - Pastikan `.env.local` **tidak** ikut di-commit (sudah terdaftar di `.gitignore`).

2. **Impor Proyek di Vercel**
   - Buka [Vercel Dashboard](https://vercel.com/new).
   - Pilih repository proyek `ruvo`.
   - Framework Preset akan terdeteksi otomatis sebagai **Next.js**.

3. **Tambahkan Environment Variables**
   Di menu **Settings** → **Environment Variables**, isi:
   - `NEXT_PUBLIC_APP_URL` = `https://domain-anda.vercel.app`
   - `NEXT_PUBLIC_SUPABASE_URL` = URL proyek Supabase kamu
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = Anon key Supabase
   - `SUPABASE_SERVICE_ROLE_KEY` = Service role key Supabase
   - `API_KEY_ENCRYPTION_SECRET` = 64-character hex secret yang dihasilkan dengan:
     ```bash
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
     ```
   - Opsional:
     - `RATE_LIMIT_CHAT_PER_MINUTE` = `30`
     - `RATE_LIMIT_API_PER_MINUTE` = `60`

4. **Deploy**
   - Klik **Deploy** dan tunggu proses build selesai.

5. **Perbarui Redirect URL**
   - Setelah domain produksi aktif, tambahkan `https://domain-anda.vercel.app/auth/callback` ke **Supabase Authentication → URL Configuration → Redirect URLs** dan **Site URL**.
   - Tambahkan juga domain tersebut pada **Authorized JavaScript origins** di Google Cloud Console.
