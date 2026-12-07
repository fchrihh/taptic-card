/**
 * Shared Product Variants / Modifiers (e.g. Panas/Dingin, Ukuran, Extra Topping).
 * Pure TypeScript — safe for both server APIs and client components.
 */

export interface VariantOption {
  id: string;
  label: string;
  priceDelta: number; // Extra price in IDR (0 for no extra charge)
}

export interface VariantGroup {
  id: string;
  name: string; // e.g. "Suhu", "Ukuran", "Extra Topping"
  required: boolean;
  multiple: boolean; // true = checkbox (multiple toppings), false = radio (pick one)
  options: VariantOption[];
}

export interface SelectedVariantChoice {
  groupId: string;
  groupName: string;
  optionId: string;
  label: string;
  priceDelta: number;
}

export function parseVariants(raw: string | null | undefined): VariantGroup[] {
  if (!raw || typeof raw !== "string") return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const result: VariantGroup[] = [];
    for (const g of parsed) {
      if (!g || typeof g !== "object") continue;
      const name = String(g.name || "").trim();
      if (!name) continue;
      const rawOptions = Array.isArray(g.options) ? g.options : [];
      const options: VariantOption[] = [];
      for (const opt of rawOptions) {
        if (!opt || typeof opt !== "object") continue;
        const label = String(opt.label || "").trim();
        if (!label) continue;
        options.push({
          id: String(opt.id || `opt-${options.length + 1}`),
          label,
          priceDelta: Math.max(0, Math.round(Number(opt.priceDelta) || 0)),
        });
      }
      if (options.length === 0) continue;
      result.push({
        id: String(g.id || `grp-${result.length + 1}`),
        name,
        required: Boolean(g.required),
        multiple: Boolean(g.multiple),
        options,
      });
    }
    return result;
  } catch {
    return [];
  }
}

export function serializeVariants(groups: VariantGroup[] | undefined | null): string | null {
  if (!groups || !Array.isArray(groups) || groups.length === 0) return null;
  const cleaned = groups
    .map((g, gi) => ({
      id: g.id || `grp-${gi + 1}`,
      name: String(g.name || "").trim().slice(0, 60),
      required: Boolean(g.required),
      multiple: Boolean(g.multiple),
      options: (Array.isArray(g.options) ? g.options : [])
        .map((o, oi) => ({
          id: o.id || `opt-${oi + 1}`,
          label: String(o.label || "").trim().slice(0, 60),
          priceDelta: Math.max(0, Math.round(Number(o.priceDelta) || 0)),
        }))
        .filter((o) => o.label.length > 0),
    }))
    .filter((g) => g.name.length > 0 && g.options.length > 0);
  if (cleaned.length === 0) return null;
  return JSON.stringify(cleaned);
}

/**
 * Validates and computes server-trusted price delta & display suffix from option IDs.
 */
export function resolveSelectedVariants(
  groups: VariantGroup[],
  selectedOptionIds: string[] = []
): { ok: true; extraPrice: number; suffix: string; choices: SelectedVariantChoice[] } | { ok: false; error: string } {
  const idSet = new Set(selectedOptionIds);
  const choices: SelectedVariantChoice[] = [];
  let extraPrice = 0;

  for (const g of groups) {
    const picked = g.options.filter((o) => idSet.has(o.id));
    if (g.required && picked.length === 0) {
      return { ok: false, error: `Wajib memilih varian "${g.name}"` };
    }
    const finalPicked = g.multiple ? picked : picked.slice(0, 1);
    for (const opt of finalPicked) {
      extraPrice += opt.priceDelta;
      choices.push({
        groupId: g.id,
        groupName: g.name,
        optionId: opt.id,
        label: opt.label,
        priceDelta: opt.priceDelta,
      });
    }
  }

  const suffix = choices.length > 0 ? ` (${choices.map((c) => c.label).join(", ")})` : "";
  return { ok: true, extraPrice, suffix, choices };
}

export function buildCartLineKey(productId: string, optionIds: string[] = []): string {
  if (!optionIds || optionIds.length === 0) return productId;
  const sorted = [...optionIds].sort().join(",");
  return `${productId}::${sorted}`;
}
