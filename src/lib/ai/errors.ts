export class AIProviderError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = "PROVIDER_ERROR") {
    super(message);
    this.name = "AIProviderError";
    this.status = status;
    this.code = code;
  }
}

/**
 * Converts raw upstream API HTTP errors into safe, friendly Indonesian messages
 * without leaking API keys or raw internal stack traces.
 */
export function mapProviderHttpError(
  providerLabel: string,
  status: number,
  rawBody: string
): AIProviderError {
  let detail = "";
  try {
    const parsed = JSON.parse(rawBody);
    detail =
      parsed?.error?.message ||
      parsed?.message ||
      (typeof parsed?.error === "string" ? parsed.error : "");
  } catch {
    detail = rawBody.slice(0, 200);
  }

  // Strip anything resembling an API key from echoed detail
  detail = detail
    .replace(/(sk-[a-zA-Z0-9_-]{8,}|AIza[a-zA-Z0-9_-]{8,}|gsk_[a-zA-Z0-9_-]{8,})/g, "[API_KEY_DISEMBUNYIKAN]")
    .trim();

  if (status === 401 || status === 403) {
    return new AIProviderError(
      `API Key ${providerLabel} tidak valid atau tidak memiliki izin akses. Periksa kembali di Pengaturan > Koneksi AI.`,
      status,
      "INVALID_API_KEY"
    );
  }

  if (status === 404) {
    return new AIProviderError(
      `Model atau endpoint ${providerLabel} tidak ditemukan. Pastikan Model ID dan Base URL sudah benar.${detail ? ` (${detail})` : ""}`,
      status,
      "MODEL_NOT_FOUND"
    );
  }

  if (status === 429) {
    return new AIProviderError(
      `Batas kuota atau rate limit ${providerLabel} tercapai. Tunggu beberapa saat atau periksa saldo akun API kamu.${detail ? ` (${detail})` : ""}`,
      status,
      "RATE_LIMITED"
    );
  }

  if (status === 402) {
    return new AIProviderError(
      `Saldo atau kredit ${providerLabel} tidak mencukupi. Isi ulang kredit pada dashboard provider.`,
      status,
      "INSUFFICIENT_QUOTA"
    );
  }

  if (status === 400) {
    return new AIProviderError(
      `Permintaan ditolak oleh ${providerLabel}: ${detail || "parameter tidak didukung oleh model ini."}`,
      status,
      "BAD_REQUEST"
    );
  }

  if (status >= 500) {
    return new AIProviderError(
      `Server ${providerLabel} sedang mengalami gangguan (${status}). Silakan coba lagi sebentar lagi.`,
      status,
      "UPSTREAM_ERROR"
    );
  }

  return new AIProviderError(
    `Gagal menghubungi ${providerLabel} (${status})${detail ? `: ${detail}` : "."}`,
    status,
    "PROVIDER_ERROR"
  );
}
