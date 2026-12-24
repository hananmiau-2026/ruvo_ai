# Panduan Konfigurasi Google OAuth

1. **Buat Proyek di Google Cloud Console**
   - Kunjungi [Google Cloud Console](https://console.cloud.google.com/).
   - Buat proyek baru (misal: `Ruvo AI Auth`).

2. **Atur OAuth Consent Screen**
   - Buka **APIs & Services** → **OAuth consent screen**.
   - Pilih **External** lalu isi:
     - App name: `Ruvo`
     - User support email & developer email
     - Privacy policy URL: `https://domain-anda.com/privacy`
     - Terms of service URL: `https://domain-anda.com/terms`

3. **Buat OAuth 2.0 Client ID**
   - Buka **APIs & Services** → **Credentials** → **Create Credentials** → **OAuth client ID**.
   - Application type: **Web application**.
   - Name: `Ruvo Web`.
   - **Authorized JavaScript origins**:
     - `http://localhost:3000`
     - `https://domain-anda.vercel.app`
   - **Authorized redirect URIs**:
     - `https://<PROJECT-REF>.supabase.co/auth/v1/callback`
     *(Salin URL callback persis dari halaman Supabase Dashboard → Authentication → Providers → Google.)*
   - Simpan **Client ID** dan **Client Secret**.

4. **Aktifkan Google Provider di Supabase**
   - Kembali ke **Supabase Dashboard** → **Authentication** → **Providers** → **Google**.
   - Aktifkan toggle **Enable Sign in with Google**.
   - Tempel **Client ID** dan **Client Secret** dari Google Cloud.
   - Klik **Save**.

5. **Uji Login**
   - Jalankan `npm run dev`, buka `http://localhost:3000/login`, klik **Lanjut dengan Google**.
   - Setelah berhasil, kamu akan otomatis diarahkan ke `/chat` dengan nama, email, dan foto profil Google tersimpan di tabel `profiles`.
