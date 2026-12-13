import crypto from "crypto";

export const RESERVED_SUBDOMAINS = new Set([
  "www",
  "admin",
  "api",
  "app",
  "mail",
  "panel",
  "cpanel",
  "dashboard",
  "login",
  "activate",
  "smtp",
  "struk",
  "pos",
  "kds",
  "queue",
  "builder",
  "demo",
  "c",
  "site",
  "order",
]);

/**
 * Safely serializes JSON-LD for embedding inside <script type="application/ld+json">.
 * Escapes `<`, `>`, and `&` to prevent </script> breakout XSS.
 */
export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

/**
 * Validates and normalizes a user-supplied URL so only safe http(s) links
 * (and optionally relative `/...` or anchor `#...` links) are allowed.
 * Returns "" if the URL uses an unsafe scheme (javascript:, data:, vbscript:, etc.).
 */
export function sanitizeHttpUrl(
  raw: string | null | undefined,
  opts: { allowRelative?: boolean; allowHash?: boolean } = {}
): string {
  const value = (raw || "").trim();
  if (!value) return "";
  if (opts.allowHash && value.startsWith("#")) return value;
  if (opts.allowRelative && value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    // Invalid URL
  }
  return "";
}

/**
 * Masks a customer phone number for public tracking responses (e.g. 0812****7890).
 */
export function maskPhone(phone: string | null | undefined): string {
  const raw = (phone || "").trim();
  if (!raw) return "";
  if (raw.length <= 6) return raw.slice(0, 2) + "****";
  return `${raw.slice(0, 4)}****${raw.slice(-3)}`;
}

/**
 * Creates a short irreversible fingerprint of a card's POS PIN so changing the PIN
 * immediately invalidates previously issued staff session cookies.
 */
export function hashPosPinFingerprint(pin: string): string {
  return crypto
    .createHash("sha256")
    .update(`taptic-pos-pin:${pin.trim()}`)
    .digest("hex")
    .slice(0, 16);
}
