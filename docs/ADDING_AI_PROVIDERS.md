# Panduan Menambahkan Provider AI Baru

Arsitektur Ruvo memisahkan konfigurasi provider dari logika chat melalui pola adapter (`AIProviderAdapter`).

## Opsi A: Provider Kompatibel dengan OpenAI API

Jika provider mendukung endpoint standar `/chat/completions` dan `/models`:

1. Tambahkan ID provider baru ke tipe `AIProvider` di `src/types/database.ts`.
2. Perbarui constraint `CHECK (provider IN (...))` pada `supabase/migrations/0001_init_ruvo.sql` (dan jalankan `ALTER TABLE` di Supabase SQL Editor).
3. Tambahkan metadata provider di `PROVIDER_LIST` dalam `src/lib/ai/providers.ts`:
   ```ts
   {
     id: "provider_baru",
     label: "Provider Baru",
     shortLabel: "Baru",
     defaultBaseUrl: "https://api.providerbaru.com/v1",
     baseUrlPlaceholder: "https://api.providerbaru.com/v1",
     apiKeyPlaceholder: "pb-...",
     supportsDynamicModels: true,
     supportsVision: false,
     supportsTopP: true,
     supportsStreaming: true,
     docsUrl: "https://docs.providerbaru.com",
     descriptionId: "Deskripsi singkat provider baru.",
     descriptionEn: "Short description of the new provider.",
   }
   ```
4. Tambahkan ID provider tersebut ke enum `zod` pada route:
   - `src/app/api/connections/route.ts`
   - `src/app/api/connections/[id]/route.ts`
   - `src/app/api/connections/test/route.ts`
   - `src/app/api/connections/models/route.ts`
5. `getAIAdapter()` di `src/lib/ai/factory.ts` akan otomatis menggunakan `OpenAICompatibleAdapter`.

## Opsi B: Provider dengan Format API Khusus

1. Buat file adapter baru di `src/lib/ai/adapters/<nama-provider>.ts` yang mengimplementasikan interface `AIProviderAdapter` dari `src/lib/ai/types.ts`:
   - `streamChat(config, messages, callbacks)`
   - `listModels(baseUrl, apiKey)`
   - `testConnection(config)`
2. Daftarkan adapter baru tersebut di switch statement `src/lib/ai/factory.ts`.
3. Ikuti langkah metadata & validasi enum seperti pada Opsi A.
