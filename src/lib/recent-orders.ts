export interface RecentOrderEntry {
  orderCode: string;
  slug: string;
  businessName: string;
  totalAmount: number;
  savedAt: number;
}

const STORAGE_KEY = "taptic_recent_orders_v1";
const MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

function readAll(): RecentOrderEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed.filter(
      (item): item is RecentOrderEntry =>
        item &&
        typeof item.orderCode === "string" &&
        typeof item.savedAt === "number" &&
        now - item.savedAt < MAX_AGE_MS
    );
  } catch {
    return [];
  }
}

function writeAll(entries: RecentOrderEntry[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, 8)));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function saveRecentOrder(entry: Omit<RecentOrderEntry, "savedAt">) {
  const existing = readAll().filter((item) => item.orderCode !== entry.orderCode);
  const next: RecentOrderEntry = {
    ...entry,
    savedAt: Date.now(),
  };
  writeAll([next, ...existing]);
}

export function getRecentOrdersForSlug(slug: string): RecentOrderEntry[] {
  const normalized = slug.trim().toLowerCase();
  const all = readAll();
  const matching = all.filter((item) => item.slug.trim().toLowerCase() === normalized);
  return matching.length > 0 ? matching : all.slice(0, 1);
}

export function removeRecentOrder(orderCode: string) {
  const remaining = readAll().filter((item) => item.orderCode !== orderCode);
  writeAll(remaining);
}
