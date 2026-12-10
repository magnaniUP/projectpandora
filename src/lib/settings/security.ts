import crypto from "node:crypto";
import net from "node:net";

const PRIVATE_HOSTNAME_SUFFIXES = [".local", ".internal", ".localhost", ".lan", ".home"];

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

function isPrivateIpv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === "::1" || lower === "::") return true;
  if (lower.startsWith("fe80:") || lower.startsWith("fc") || lower.startsWith("fd")) {
    return true;
  }
  if (lower.startsWith("::ffff:")) {
    return isPrivateIpv4(lower.slice(7));
  }
  return false;
}

export function validateWebhookUrl(rawUrl: string): { ok: true; url: string } | { ok: false; error: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: "URL de webhook inválida." };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, error: "Webhooks externos exigem protocolo HTTPS." };
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || host === "localhost" || PRIVATE_HOSTNAME_SUFFIXES.some((s) => host.endsWith(s))) {
    return { ok: false, error: "Endereço interno ou localhost bloqueado (proteção SSRF)." };
  }

  const ipVersion = net.isIP(host);
  if (ipVersion === 4 && isPrivateIpv4(host)) {
    return { ok: false, error: "Endereços IPv4 privados ou de loopback são bloqueados (SSRF)." };
  }
  if (ipVersion === 6 && isPrivateIpv6(host)) {
    return { ok: false, error: "Endereços IPv6 privados ou de loopback são bloqueados (SSRF)." };
  }

  return { ok: true, url: parsed.toString() };
}

export function validateBrandHexColor(hex: string): { ok: true; hex: string } | { ok: false; error: string } {
  const clean = hex.trim().toUpperCase();
  if (!/^#[0-9A-F]{6}$/.test(clean)) {
    return { ok: false, error: "Informe uma cor hexadecimal válida (#RRGGBB)." };
  }

  const r = parseInt(clean.slice(1, 3), 16) / 255;
  const g = parseInt(clean.slice(3, 5), 16) / 255;
  const b = parseInt(clean.slice(5, 7), 16) / 255;
  const toLin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);

  // Evita cores muito claras que prejudicam legibilidade com texto branco
  if (luminance > 0.52) {
    return {
      ok: false,
      error: "Cor muito clara para manter contraste adequado com texto branco (#FFFFFF).",
    };
  }

  return { ok: true, hex: clean };
}

function getDerivedSecretKey(): Buffer {
  const seed = process.env.SUPABASE_SERVICE_ROLE_KEY || "ecmdb-dev-fallback-key";
  return crypto.createHash("sha256").update(seed, "utf8").digest();
}

export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getDerivedSecretKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${enc.toString("hex")}`;
}

export function decryptSecret(packed: string): string {
  const [ivHex, tagHex, encHex] = packed.split(":");
  if (!ivHex || !tagHex || !encHex) {
    throw new Error("Formato de segredo cifrado inválido.");
  }
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getDerivedSecretKey(),
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const dec = Buffer.concat([
    decipher.update(Buffer.from(encHex, "hex")),
    decipher.final(),
  ]);
  return dec.toString("utf8");
}

export function checkIsPlatformAdmin(profileFlag: boolean | null | undefined, email: string): boolean {
  if (profileFlag) return true;
  const allowlist = (process.env.PLATFORM_ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowlist.includes(email.toLowerCase());
}
