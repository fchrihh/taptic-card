import crypto from "crypto";

const SLUG_CHARS = "abcdefghjkmnpqrstuvwxyz23456789";

export function generateCardSlug(length = 8): string {
  const bytes = crypto.randomBytes(length);
  let result = "";
  for (let i = 0; i < length; i++) {
    result += SLUG_CHARS[bytes[i] % SLUG_CHARS.length];
  }
  return result;
}

export function generateActivationCode(): string {
  const part1 = crypto.randomInt(1000, 9999);
  const part2 = crypto.randomInt(1000, 9999);
  return `${part1}-${part2}`;
}

export function generateOrderCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(5);
  let code = "TT-";
  for (let i = 0; i < 5; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

export function getAppBaseUrl(): string {
  let raw = (process.env.NEXT_PUBLIC_APP_URL || "https://taptic.my.id")
    .trim()
    .replace(/\/+$/, "");
  if (!raw) return "https://taptic.my.id";
  // Fix common protocol typos like "https//domain" or "https:/domain"
  raw = raw.replace(/^(https?):?\/+/i, "$1://");
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://${raw.replace(/^\/+/, "")}`;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function normalizeWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    return "62" + digits.slice(1);
  }
  if (digits.startsWith("8")) {
    return "62" + digits;
  }
  return digits;
}

export function buildWifiQrPayload(ssid: string, password: string, security: string): string {
  const escape = (val: string) => val.replace(/([\\;,:"])/g, "\\$1");
  const sec = security === "nopass" ? "nopass" : security === "WEP" ? "WEP" : "WPA";
  if (sec === "nopass") {
    return `WIFI:T:nopass;S:${escape(ssid)};;`;
  }
  return `WIFI:T:${sec};S:${escape(ssid)};P:${escape(password)};;`;
}
