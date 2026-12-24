import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const NONCE_LENGTH = 12; // Standard 96-bit GCM nonce

function getEncryptionKey(): Buffer {
  const secret = process.env.API_KEY_ENCRYPTION_SECRET;
  if (!secret || secret.trim().length === 0) {
    throw new Error(
      "API_KEY_ENCRYPTION_SECRET belum dikonfigurasi di environment variable server."
    );
  }

  // Accept 64-char hex string (32 bytes)
  if (/^[0-9a-fA-F]{64}$/.test(secret.trim())) {
    return Buffer.from(secret.trim(), "hex");
  }

  // Accept base64 encoded 32-byte key
  const decodedBase64 = Buffer.from(secret.trim(), "base64");
  if (decodedBase64.length === 32) {
    return decodedBase64;
  }

  // Derive 32-byte key via SHA-256 as fallback if user provided a strong passphrase
  if (secret.trim().length >= 32) {
    return crypto.createHash("sha256").update(secret.trim()).digest();
  }

  throw new Error(
    "API_KEY_ENCRYPTION_SECRET harus berupa 32-byte hex (64 karakter) atau passphrase minimal 32 karakter."
  );
}

export interface EncryptedPayload {
  encryptedApiKey: string;
  encryptionNonce: string;
  authenticationTag: string;
  keyPreview: string;
}

/**
 * Encrypts a plaintext API key using AES-256-GCM with a fresh unique 96-bit nonce.
 */
export function encryptApiKey(plaintext: string): EncryptedPayload {
  const key = getEncryptionKey();
  const nonce = crypto.randomBytes(NONCE_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, nonce);

  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return {
    encryptedApiKey: encrypted.toString("base64"),
    encryptionNonce: nonce.toString("base64"),
    authenticationTag: authTag.toString("base64"),
    keyPreview: maskApiKey(plaintext),
  };
}

/**
 * Decrypts a stored API key on the server only. Never return the result to the client.
 */
export function decryptApiKey(
  encryptedApiKey: string,
  encryptionNonce: string,
  authenticationTag: string
): string {
  const key = getEncryptionKey();
  const nonce = Buffer.from(encryptionNonce, "base64");
  const authTag = Buffer.from(authenticationTag, "base64");
  const ciphertext = Buffer.from(encryptedApiKey, "base64");

  const decipher = crypto.createDecipheriv(ALGORITHM, key, nonce);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

/**
 * Returns a masked representation of an API key safe for frontend display.
 * Example: "sk-proj-••••••••••••a9f2"
 */
export function maskApiKey(rawKey: string): string {
  const trimmed = (rawKey || "").trim();
  if (!trimmed) return "";
  if (trimmed.length <= 8) {
    return "••••••••";
  }
  const prefix = trimmed.slice(0, Math.min(6, Math.floor(trimmed.length / 4)));
  const suffix = trimmed.slice(-4);
  return `${prefix}••••••••••••${suffix}`;
}
