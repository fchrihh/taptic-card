/**
 * EMVCo / Bank Indonesia QRIS Static-to-Dynamic Converter
 * Converts a merchant's static QRIS string into a dynamic QRIS string
 * with an exact transaction amount (Tag 54) and recalculated CRC-16/CCITT-FALSE (Tag 63).
 */

interface TlvEntry {
  tag: string;
  value: string;
}

function parseTlv(payload: string): TlvEntry[] {
  const entries: TlvEntry[] = [];
  let i = 0;
  while (i + 4 <= payload.length) {
    const tag = payload.slice(i, i + 2);
    const lenStr = payload.slice(i + 2, i + 4);
    const len = parseInt(lenStr, 10);
    if (Number.isNaN(len) || len < 0 || i + 4 + len > payload.length) {
      break;
    }
    const value = payload.slice(i + 4, i + 4 + len);
    entries.push({ tag, value });
    i += 4 + len;
  }
  return entries;
}

function serializeTlv(entries: TlvEntry[]): string {
  return entries
    .map((e) => `${e.tag}${String(e.value.length).padStart(2, "0")}${e.value}`)
    .join("");
}

export function computeCrc16CcittFalse(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function isValidQrisPayload(raw: string): boolean {
  const clean = raw.trim();
  if (!clean.startsWith("000201")) return false;
  const entries = parseTlv(clean);
  if (entries.length < 4) return false;
  return entries.some((e) => e.tag === "58" && e.value === "ID");
}

export function generateDynamicQris(staticPayload: string, amount: number): string | null {
  const clean = staticPayload.trim();
  if (!isValidQrisPayload(clean)) return null;
  if (!Number.isFinite(amount) || Math.round(amount) <= 0) return null;

  const roundedAmount = Math.round(amount);
  const entries = parseTlv(clean);

  // Filter out existing Tag 54 (Amount) and Tag 63 (CRC)
  const filtered = entries
    .filter((e) => e.tag !== "54" && e.tag !== "63")
    .map((e) => (e.tag === "01" ? { tag: "01", value: "12" } : e));

  // Ensure Tag 01 = 12 (Dynamic) exists
  if (!filtered.some((e) => e.tag === "01")) {
    filtered.splice(1, 0, { tag: "01", value: "12" });
  }

  // Insert Tag 54 (Transaction Amount) right before Tag 58 (Country Code)
  const amountEntry: TlvEntry = { tag: "54", value: String(roundedAmount) };
  const idx58 = filtered.findIndex((e) => e.tag === "58");
  if (idx58 >= 0) {
    filtered.splice(idx58, 0, amountEntry);
  } else {
    filtered.push(amountEntry);
  }

  const bodyWithCrcPrefix = `${serializeTlv(filtered)}6304`;
  const crc = computeCrc16CcittFalse(bodyWithCrcPrefix);
  return `${bodyWithCrcPrefix}${crc}`;
}
