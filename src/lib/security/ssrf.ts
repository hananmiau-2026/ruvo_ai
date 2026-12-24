import net from "net";
import dns from "dns/promises";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
  "metadata.goog",
  "metadata",
  "169.254.169.254",
]);

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split(".").map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local & cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::" || normalized === "::1") return true;
  if (normalized.startsWith("fe80:")) return true; // link-local
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // unique local
  if (normalized.startsWith("::ffff:")) {
    const mapped = normalized.replace("::ffff:", "");
    if (net.isIPv4(mapped)) return isPrivateIPv4(mapped);
  }
  return false;
}

function isPrivateIP(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIPv4(ip);
  if (version === 6) return isPrivateIPv6(ip);
  return true;
}

export interface EndpointValidationResult {
  valid: boolean;
  normalizedUrl?: string;
  error?: string;
}

/**
 * Validates custom AI provider base URLs to prevent SSRF and internal network probing.
 * Blocks http (except never allowed in prod), loopback, link-local, RFC1918 private IPs,
 * cloud metadata hosts, and credentials embedded in URLs.
 */
export async function validateSafeEndpoint(rawUrl: string): Promise<EndpointValidationResult> {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { valid: false, error: "Base URL tidak boleh kosong." };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, error: "Format Base URL tidak valid." };
  }

  if (parsed.protocol !== "https:") {
    return {
      valid: false,
      error: "Demi keamanan, Base URL wajib menggunakan protokol HTTPS.",
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      error: "Base URL tidak boleh mengandung kredensial username/password.",
    };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!hostname || BLOCKED_HOSTNAMES.has(hostname) || hostname.endsWith(".local") || hostname.endsWith(".internal")) {
    return {
      valid: false,
      error: "Endpoint jaringan internal atau lokal tidak diizinkan.",
    };
  }

  // If hostname is a literal IP address, check immediately
  if (net.isIP(hostname) !== 0) {
    if (isPrivateIP(hostname)) {
      return {
        valid: false,
        error: "Alamat IP privat atau internal tidak diizinkan.",
      };
    }
  } else {
    // Resolve DNS to defend against DNS rebinding / hostnames pointing to private IPs
    try {
      const addresses = await dns.lookup(hostname, { all: true, verbatim: true });
      if (!addresses.length) {
        return { valid: false, error: "Domain endpoint tidak dapat ditemukan." };
      }
      for (const addr of addresses) {
        if (isPrivateIP(addr.address)) {
          return {
            valid: false,
            error: "Endpoint mengarah ke jaringan internal dan diblokir demi keamanan.",
          };
        }
      }
    } catch {
      return {
        valid: false,
        error: "Gagal memverifikasi domain Base URL. Pastikan URL dapat diakses.",
      };
    }
  }

  // Strip trailing slash for consistent path joining
  const normalizedUrl = parsed.toString().replace(/\/+$/, "");
  return { valid: true, normalizedUrl };
}
