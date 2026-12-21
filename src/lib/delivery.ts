export type OnlineDeliveryChannel = "GOFOOD" | "GRABFOOD" | "SHOPEEFOOD";
export type OrderChannel = "DIRECT" | OnlineDeliveryChannel;

export interface DeliveryPlatformRule {
  enabled: boolean;
  commissionPct: number; // Potongan komisi platform (misal 20%)
  markupPct: number; // Markup harga menu di aplikasi Ojol (misal 20%)
}

export interface DeliveryConfig {
  GOFOOD: DeliveryPlatformRule;
  GRABFOOD: DeliveryPlatformRule;
  SHOPEEFOOD: DeliveryPlatformRule;
}

export const DEFAULT_DELIVERY_CONFIG: DeliveryConfig = {
  GOFOOD: { enabled: true, commissionPct: 20, markupPct: 20 },
  GRABFOOD: { enabled: true, commissionPct: 20, markupPct: 20 },
  SHOPEEFOOD: { enabled: true, commissionPct: 20, markupPct: 20 },
};

export const ONLINE_DELIVERY_CHANNELS: OnlineDeliveryChannel[] = [
  "GOFOOD",
  "GRABFOOD",
  "SHOPEEFOOD",
];

export const CHANNEL_META: Record<
  OrderChannel,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    dotColor: string;
  }
> = {
  DIRECT: {
    label: "Langsung / Kasir",
    shortLabel: "Direct",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    dotColor: "#475569",
  },
  GOFOOD: {
    label: "GoFood",
    shortLabel: "GoFood",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
    dotColor: "#EE2737",
  },
  GRABFOOD: {
    label: "GrabFood",
    shortLabel: "GrabFood",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotColor: "#00B14F",
  },
  SHOPEEFOOD: {
    label: "ShopeeFood",
    shortLabel: "ShopeeFood",
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
    dotColor: "#EE4D2D",
  },
};

export function isOnlineDeliveryChannel(ch?: string | null): ch is OnlineDeliveryChannel {
  return ch === "GOFOOD" || ch === "GRABFOOD" || ch === "SHOPEEFOOD";
}

function clampPct(v: unknown, fallback: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(80, Math.round(n * 10) / 10));
}

export function parseDeliveryConfig(raw?: string | DeliveryConfig | null): DeliveryConfig {
  if (!raw) return { ...DEFAULT_DELIVERY_CONFIG };
  try {
    const parsed = (typeof raw === "string" ? JSON.parse(raw) : raw) as Partial<
      Record<OnlineDeliveryChannel, Partial<DeliveryPlatformRule>>
    >;
    const build = (key: OnlineDeliveryChannel): DeliveryPlatformRule => {
      const def = DEFAULT_DELIVERY_CONFIG[key];
      const src = parsed?.[key];
      return {
        enabled: typeof src?.enabled === "boolean" ? src.enabled : def.enabled,
        commissionPct: clampPct(src?.commissionPct, def.commissionPct),
        markupPct: clampPct(src?.markupPct, def.markupPct),
      };
    };
    return {
      GOFOOD: build("GOFOOD"),
      GRABFOOD: build("GRABFOOD"),
      SHOPEEFOOD: build("SHOPEEFOOD"),
    };
  } catch {
    return { ...DEFAULT_DELIVERY_CONFIG };
  }
}

/**
 * Applies channel markup percentage to a base menu price, rounded neatly to the nearest Rp 100.
 */
export function calcDeliveryItemPrice(basePrice: number, markupPct: number): number {
  if (basePrice <= 0 || markupPct <= 0) return Math.max(0, Math.round(basePrice));
  const raw = basePrice * (1 + markupPct / 100);
  return Math.round(raw / 100) * 100;
}

export function calcPlatformFee(subtotal: number, commissionPct: number): number {
  if (subtotal <= 0 || commissionPct <= 0) return 0;
  return Math.round((subtotal * commissionPct) / 100);
}
