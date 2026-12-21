"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  PauseCircle,
  PlayCircle,
  Percent,
  Ban,
  CheckCircle2,
  X,
  Utensils,
  ShoppingBag,
  Store,
  RefreshCw,
  PackagePlus,
  Loader2,
  Receipt,
  Bike,
} from "lucide-react";
import {
  CHANNEL_META,
  ONLINE_DELIVERY_CHANNELS,
  calcDeliveryItemPrice,
  calcPlatformFee,
  isOnlineDeliveryChannel,
  parseDeliveryConfig,
  type OrderChannel,
} from "@/lib/delivery";
import {
  calcTotals,
  rp,
  type CreateOrderPayload,
  type DiscountType,
  type PaymentMethod,
  type PosCardInfo,
  type PosOrder,
  type PosProduct,
} from "@/lib/pos";
import { PaidModal, PosPayModal } from "./PosPayModal";
import { useConfirmDialog } from "@/components/ConfirmModal";
import VariantPickerModal from "@/components/VariantPickerModal";
import { buildCartLineKey, resolveSelectedVariants } from "@/lib/variants";

interface CustomLine {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

interface CartMeta {
  channel: OrderChannel;
  externalOrderId: string;
  orderType: "DINE_IN" | "TAKEAWAY";
  tableNumber: string;
  customerName: string;
  customerPhone: string;
  notes: string;
  discountType: DiscountType;
  discountValue: string;
}

interface CartLineState {
  productId: string;
  optionIds: string[];
  quantity: number;
}

interface HeldCart {
  id: string;
  label: string;
  at: number;
  cart: Record<string, CartLineState | number>;
  custom: CustomLine[];
  meta: CartMeta;
}

const EMPTY_META: CartMeta = {
  channel: "DIRECT",
  externalOrderId: "",
  orderType: "DINE_IN",
  tableNumber: "",
  customerName: "",
  customerPhone: "",
  notes: "",
  discountType: "NONE",
  discountValue: "",
};

export default function PosCashier({
  card,
  products,
  onRefreshProducts,
  onToggleAvailability,
  onCreateOrder,
  onToast,
}: {
  card: PosCardInfo;
  products: PosProduct[];
  onRefreshProducts: () => Promise<void>;
  onToggleAvailability: (productId: string, isAvailable: boolean) => Promise<void>;
  onCreateOrder: (payload: CreateOrderPayload) => Promise<PosOrder>;
  onToast: (text: string) => void;
}) {
  const { askConfirm, confirmModalElement } = useConfirmDialog();
  const [category, setCategory] = useState("Semua");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, CartLineState>>({});
  const [variantTarget, setVariantTarget] = useState<PosProduct | null>(null);
  const [custom, setCustom] = useState<CustomLine[]>([]);
  const [meta, setMeta] = useState<CartMeta>(EMPTY_META);
  const [showCartMobile, setShowCartMobile] = useState(false);
  const [showPay, setShowPay] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [showHeld, setShowHeld] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customPrice, setCustomPrice] = useState("");
  const [paidOrder, setPaidOrder] = useState<PosOrder | null>(null);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [held, setHeld] = useState<HeldCart[]>([]);

  const heldKey = `taptic_pos_held_${card.id}`;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(heldKey);
      if (raw) setHeld(JSON.parse(raw) as HeldCart[]);
    } catch {
      /* ignore corrupted storage */
    }
  }, [heldKey]);

  function persistHeld(next: HeldCart[]) {
    setHeld(next);
    try {
      localStorage.setItem(heldKey, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }

  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => set.add(p.category || "Umum"));
    const hasFeatured = products.some((p) => p.isFeatured);
    return ["Semua", ...(hasFeatured ? ["Favorit"] : []), ...Array.from(set)];
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category === "Favorit" && !p.isFeatured) return false;
      if (category !== "Semua" && category !== "Favorit" && (p.category || "Umum") !== category)
        return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
    });
  }, [products, category, search]);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const deliveryConfig = useMemo(
    () => parseDeliveryConfig(card.deliveryConfig),
    [card.deliveryConfig]
  );

  const enabledDeliveryChannels = useMemo(
    () => ONLINE_DELIVERY_CHANNELS.filter((ch) => deliveryConfig[ch].enabled),
    [deliveryConfig]
  );

  const activeChannelRule = isOnlineDeliveryChannel(meta.channel)
    ? deliveryConfig[meta.channel]
    : null;
  const isDeliveryChannel = activeChannelRule !== null;

  const lines = useMemo(() => {
    const out: {
      key: string;
      product: PosProduct;
      optionIds: string[];
      suffix: string;
      unitPrice: number;
      quantity: number;
      subtotal: number;
    }[] = [];
    for (const [key, line] of Object.entries(cart)) {
      if (line.quantity <= 0) continue;
      const product = productMap.get(line.productId);
      if (!product) continue;
      const resolved = resolveSelectedVariants(product.variants || [], line.optionIds);
      const extra = resolved.ok ? resolved.extraPrice : 0;
      const suffix = resolved.ok ? resolved.suffix : "";
      const baseUnitPrice = product.price + extra;
      const unitPrice = activeChannelRule
        ? calcDeliveryItemPrice(baseUnitPrice, activeChannelRule.markupPct)
        : baseUnitPrice;
      out.push({
        key,
        product,
        optionIds: line.optionIds,
        suffix,
        unitPrice,
        quantity: line.quantity,
        subtotal: unitPrice * line.quantity,
      });
    }
    return out;
  }, [cart, productMap, activeChannelRule]);

  const productQtyMap = useMemo(() => {
    const m: Record<string, number> = {};
    for (const l of lines) {
      m[l.product.id] = (m[l.product.id] || 0) + l.quantity;
    }
    return m;
  }, [lines]);

  const subtotal = useMemo(
    () =>
      lines.reduce((s, l) => s + l.subtotal, 0) +
      custom.reduce((s, c) => s + c.price * c.quantity, 0),
    [lines, custom]
  );

  const discountNum = Number(meta.discountValue.replace(/\D/g, "")) || 0;
  const totals = useMemo(
    () =>
      calcTotals(subtotal, {
        discountType: meta.discountType,
        discountValue: discountNum,
        servicePercent: card.serviceChargePercent,
        taxPercent: card.taxPercent,
      }),
    [subtotal, meta.discountType, discountNum, card.serviceChargePercent, card.taxPercent]
  );

  const estimatedPlatformFee = activeChannelRule
    ? calcPlatformFee(subtotal, activeChannelRule.commissionPct)
    : 0;

  const itemCount =
    lines.reduce((s, l) => s + l.quantity, 0) + custom.reduce((s, c) => s + c.quantity, 0);

  function addLineWithVariants(productId: string, optionIds: string[] = []) {
    const key = buildCartLineKey(productId, optionIds);
    setCart((prev) => ({
      ...prev,
      [key]: { productId, optionIds, quantity: (prev[key]?.quantity || 0) + 1 },
    }));
  }

  function addProduct(p: PosProduct) {
    if (!p.isAvailable || p.stock === 0) return;
    if ((p.variants?.length || 0) > 0) {
      setVariantTarget(p);
      return;
    }
    addLineWithVariants(p.id, []);
  }

  function changeQty(key: string, delta: number) {
    setCart((prev) => {
      const existing = prev[key];
      if (!existing) return prev;
      const next = Math.max(0, existing.quantity + delta);
      const copy = { ...prev };
      if (next === 0) delete copy[key];
      else copy[key] = { ...existing, quantity: next };
      return copy;
    });
  }

  function changeCustomQty(id: string, delta: number) {
    setCustom((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  }

  function resetCart() {
    setCart({});
    setCustom([]);
    setMeta(EMPTY_META);
    setShowCartMobile(false);
  }

  function holdCart() {
    if (itemCount === 0) return;
    const label =
      meta.tableNumber.trim() ? `Meja ${meta.tableNumber}` : meta.customerName.trim() || `Tahan ${held.length + 1}`;
    persistHeld([{ id: String(Date.now()), label, at: Date.now(), cart, custom, meta }, ...held]);
    resetCart();
    onToast(`Pesanan "${label}" ditahan`);
  }

  function restoreHeld(h: HeldCart) {
    if (itemCount > 0) {
      onToast("Kosongkan/tahan keranjang saat ini dulu");
      return;
    }
    const normalized: Record<string, CartLineState> = {};
    for (const [k, v] of Object.entries(h.cart || {})) {
      if (typeof v === "number") {
        normalized[k] = { productId: k, optionIds: [], quantity: v };
      } else if (v && typeof v === "object") {
        normalized[k] = v;
      }
    }
    setCart(normalized);
    setCustom(h.custom);
    setMeta({
      ...EMPTY_META,
      ...h.meta,
      channel: h.meta?.channel || "DIRECT",
      externalOrderId: h.meta?.externalOrderId || "",
    });
    persistHeld(held.filter((x) => x.id !== h.id));
    setShowHeld(false);
  }

  function buildPayload(payNow: boolean, method: PaymentMethod, cashReceived: number): CreateOrderPayload {
    const isOjol = isOnlineDeliveryChannel(meta.channel);
    return {
      items: lines.map((l) => ({
        productId: l.product.id,
        quantity: l.quantity,
        variantOptionIds: l.optionIds,
      })),
      customItems: custom.map((c) => ({ name: c.name, price: c.price, quantity: c.quantity })),
      customerName: meta.customerName,
      customerPhone: meta.customerPhone,
      tableNumber: isOjol ? "" : meta.tableNumber,
      orderType: isOjol ? "TAKEAWAY" : meta.orderType,
      notes: meta.notes,
      paymentMethod: isOjol ? "OJOL" : method,
      discountType: meta.discountType,
      discountValue: discountNum,
      payNow: isOjol ? true : payNow,
      cashReceived: isOjol ? 0 : cashReceived,
      channel: meta.channel,
      externalOrderId: isOjol ? meta.externalOrderId.trim() : "",
    };
  }

  async function handlePay(method: PaymentMethod, cashReceived: number) {
    const order = await onCreateOrder(buildPayload(true, method, cashReceived));
    setShowPay(false);
    resetCart();
    setPaidOrder(order);
  }

  async function handleCreateDeliveryOrder() {
    if (itemCount === 0 || !isDeliveryChannel) return;
    setSaving(true);
    try {
      const order = await onCreateOrder(buildPayload(true, "OJOL", 0));
      resetCart();
      setPaidOrder(order);
      onToast(
        `Order ${CHANNEL_META[meta.channel].shortLabel} (${order.orderCode}) tercatat & masuk antrean dapur`
      );
    } catch (e) {
      onToast(e instanceof Error ? e.message : "Gagal mencatat pesanan ojol");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveBill() {
    if (itemCount === 0) return;
    setSaving(true);
    try {
      const order = await onCreateOrder(buildPayload(false, "CASH", 0));
      resetCart();
      onToast(`Tagihan ${order.orderCode} disimpan — bayar nanti dari tab Pesanan`);
    } catch (e) {
      onToast(e instanceof Error ? e.message : "Gagal menyimpan tagihan");
    } finally {
      setSaving(false);
    }
  }

  async function handleRefresh() {
    setRefreshing(true);
    await onRefreshProducts();
    setRefreshing(false);
  }

  function addCustomItem(e: React.FormEvent) {
    e.preventDefault();
    const price = Number(customPrice.replace(/\D/g, "")) || 0;
    if (!customName.trim() || price <= 0) return;
    setCustom((prev) => [
      ...prev,
      { id: String(Date.now()), name: customName.trim(), price, quantity: 1 },
    ]);
    setCustomName("");
    setCustomPrice("");
    setShowCustomForm(false);
  }

  const tableOptions = Array.from({ length: Math.min(card.tableCount || 10, 100) }, (_, i) => i + 1);

  return (
    <div className="flex h-full min-h-0 flex-1">
      {/* LEFT: Menu grid */}
      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2.5">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari menu..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowCustomForm(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <PackagePlus className="h-4 w-4" /> Item Bebas
          </button>
          <button
            type="button"
            onClick={() => setShowHeld(true)}
            className="relative inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <PlayCircle className="h-4 w-4" /> Ditahan
            {held.length > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 text-[10px] font-extrabold text-white">
                {held.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={handleRefresh}
            title="Muat ulang menu"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto border-b border-slate-200 bg-white px-3 py-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                category === c
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-3 pb-24 lg:pb-3">
          {filtered.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center text-sm text-slate-400">
              <Store className="mb-2 h-10 w-10" />
              {products.length === 0
                ? "Belum ada menu. Tambahkan menu di Dashboard → tab Katalog."
                : "Menu tidak ditemukan."}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
              {filtered.map((p) => {
                const qty = productQtyMap[p.id] || 0;
                const soldOut = !p.isAvailable || p.stock === 0;
                const displayPrice = activeChannelRule
                  ? calcDeliveryItemPrice(p.price, activeChannelRule.markupPct)
                  : p.price;
                return (
                  <div
                    key={p.id}
                    className={`relative overflow-hidden rounded-2xl border bg-white shadow-xs transition ${
                      qty > 0 ? "border-blue-500 ring-2 ring-blue-500/20" : "border-slate-200"
                    } ${soldOut ? "opacity-60" : "hover:shadow-md"}`}
                  >
                    <button
                      type="button"
                      onClick={() => addProduct(p)}
                      disabled={soldOut}
                      className="block w-full text-left"
                    >
                      <div className="flex h-20 items-center justify-center overflow-hidden bg-slate-100">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                        ) : (
                          <ShoppingBag className="h-7 w-7 text-slate-300" />
                        )}
                      </div>
                      <div className="p-2.5">
                        <div className="line-clamp-2 min-h-[2.2rem] text-xs font-bold leading-tight text-slate-900">
                          {p.name}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-extrabold tabular-nums text-blue-700">
                            {rp(displayPrice)}
                          </span>
                          {activeChannelRule && displayPrice !== p.price && (
                            <span className="rounded bg-amber-50 px-1 py-0.5 text-[9px] font-bold text-amber-800">
                              +{activeChannelRule.markupPct}%
                            </span>
                          )}
                          {(p.variants?.length || 0) > 0 && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">
                              Varian
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                    {qty > 0 && (
                      <span className="absolute right-1.5 top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-blue-600 px-1 text-xs font-extrabold text-white shadow">
                        {qty}
                      </span>
                    )}
                    {soldOut ? (
                      <span className="absolute left-1.5 top-1.5 rounded-md bg-red-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                        HABIS
                      </span>
                    ) : (
                      p.stock !== null &&
                      p.stock !== undefined && (
                        <span
                          className={`absolute left-1.5 top-1.5 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                            p.stock <= 5
                              ? "bg-amber-500 text-white"
                              : "bg-slate-900/75 text-white"
                          }`}
                        >
                          Stok {p.stock}
                        </span>
                      )
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleAvailability(p.id, !p.isAvailable)}
                      title={p.isAvailable ? "Tandai habis" : "Tandai tersedia"}
                      className="absolute bottom-1.5 right-1.5 rounded-lg bg-white/90 p-1 text-slate-400 shadow-xs hover:text-slate-700"
                    >
                      {p.isAvailable ? <Ban className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* RIGHT: Cart */}
      <aside
        className={`${
          showCartMobile ? "fixed inset-0 z-40 flex" : "hidden"
        } flex-col bg-white lg:static lg:z-auto lg:flex lg:w-[390px] lg:shrink-0 lg:border-l lg:border-slate-200`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <ShoppingCart className="h-4 w-4 text-blue-600" /> Pesanan Saat Ini
            {itemCount > 0 && (
              <span className="rounded-full bg-blue-600 px-2 text-[11px] text-white">{itemCount}</span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {itemCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  askConfirm({
                    title: "Kosongkan Keranjang?",
                    description: `Semua ${itemCount} item di keranjang pesanan saat ini akan dihapus.`,
                    confirmLabel: "Ya, Kosongkan",
                    variant: "danger",
                    icon: "trash",
                    onConfirm: () => resetCart(),
                  })
                }
                className="rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                Kosongkan
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowCartMobile(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Order meta */}
        <div className="space-y-2 border-b border-slate-100 px-4 py-3">
          {enabledDeliveryChannels.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {(["DIRECT", ...enabledDeliveryChannels] as OrderChannel[]).map((ch) => {
                const active = meta.channel === ch;
                const info = CHANNEL_META[ch];
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() =>
                      setMeta((m) => ({
                        ...m,
                        channel: ch,
                        orderType: ch === "DIRECT" ? m.orderType : "TAKEAWAY",
                        externalOrderId: ch === "DIRECT" ? "" : m.externalOrderId,
                      }))
                    }
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                      active
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: active ? "#ffffff" : info.dotColor }}
                    />
                    {ch === "DIRECT" ? "Langsung" : info.shortLabel}
                  </button>
                );
              })}
            </div>
          )}

          {isDeliveryChannel ? (
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                <span className="inline-flex items-center gap-1">
                  <Bike className="h-3.5 w-3.5" />
                  Order {CHANNEL_META[meta.channel].label}
                </span>
                {activeChannelRule && activeChannelRule.markupPct > 0 && (
                  <span className="text-[10px] font-semibold text-slate-500">
                    Markup +{activeChannelRule.markupPct}% • Komisi {activeChannelRule.commissionPct}%
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={meta.externalOrderId}
                  onChange={(e) => setMeta((m) => ({ ...m, externalOrderId: e.target.value }))}
                  placeholder="No. Order / PIN Driver"
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  value={meta.customerName}
                  onChange={(e) => setMeta((m) => ({ ...m, customerName: e.target.value }))}
                  placeholder="Nama driver / pelanggan"
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
                />
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { key: "DINE_IN", label: "Makan di Tempat", icon: <Utensils className="h-3.5 w-3.5" /> },
                    { key: "TAKEAWAY", label: "Bawa Pulang", icon: <ShoppingBag className="h-3.5 w-3.5" /> },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setMeta((m) => ({ ...m, orderType: t.key }))}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-2 px-2 py-2 text-[11px] font-bold ${
                      meta.orderType === t.key
                        ? "border-blue-600 bg-blue-50 text-blue-800"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    {t.icon} {t.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {card.enableTableNumber ? (
                  <select
                    value={meta.tableNumber}
                    onChange={(e) => setMeta((m) => ({ ...m, tableNumber: e.target.value }))}
                    className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs outline-none focus:border-blue-500"
                  >
                    <option value="">No. Meja</option>
                    {tableOptions.map((n) => (
                      <option key={n} value={String(n)}>
                        Meja {n}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={meta.tableNumber}
                    onChange={(e) => setMeta((m) => ({ ...m, tableNumber: e.target.value }))}
                    placeholder="No. Meja (opsional)"
                    className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs outline-none focus:border-blue-500"
                  />
                )}
                <input
                  type="text"
                  value={meta.customerName}
                  onChange={(e) => setMeta((m) => ({ ...m, customerName: e.target.value }))}
                  placeholder="Nama pelanggan"
                  className="rounded-xl border border-slate-300 px-2.5 py-2 text-xs outline-none focus:border-blue-500"
                />
              </div>
              <input
                type="tel"
                value={meta.customerPhone}
                onChange={(e) => setMeta((m) => ({ ...m, customerPhone: e.target.value }))}
                placeholder="No. WhatsApp (untuk kirim struk, opsional)"
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs outline-none focus:border-blue-500"
              />
            </>
          )}
        </div>

        {/* Lines */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
          {itemCount === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center text-xs text-slate-400">
              <ShoppingCart className="mb-2 h-9 w-9" />
              Ketuk menu di sebelah kiri untuk menambah pesanan
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {lines.map((l) => (
                <li key={l.key} className="flex items-center gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold">
                      {l.product.name}
                      {l.suffix && <span className="font-normal text-slate-500">{l.suffix}</span>}
                    </div>
                    <div className="text-[11px] text-slate-500">{rp(l.unitPrice)}</div>
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
                    <button type="button" onClick={() => changeQty(l.key, -1)} className="rounded-md p-1 hover:bg-white">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-5 text-center text-xs font-extrabold">{l.quantity}</span>
                    <button type="button" onClick={() => changeQty(l.key, 1)} className="rounded-md p-1 hover:bg-white">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="w-20 text-right text-xs font-extrabold">{rp(l.subtotal)}</div>
                </li>
              ))}
              {custom.map((c) => (
                <li key={c.id} className="flex items-center gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold">
                      {c.name} <span className="rounded bg-amber-100 px-1 text-[9px] text-amber-800">BEBAS</span>
                    </div>
                    <div className="text-[11px] text-slate-500">{rp(c.price)}</div>
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
                    <button type="button" onClick={() => changeCustomQty(c.id, -1)} className="rounded-md p-1 hover:bg-white">
                      {c.quantity === 1 ? <Trash2 className="h-3.5 w-3.5 text-red-500" /> : <Minus className="h-3.5 w-3.5" />}
                    </button>
                    <span className="min-w-5 text-center text-xs font-extrabold">{c.quantity}</span>
                    <button type="button" onClick={() => changeCustomQty(c.id, 1)} className="rounded-md p-1 hover:bg-white">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="w-20 text-right text-xs font-extrabold">{rp(c.price * c.quantity)}</div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Discount + notes */}
        <div className="space-y-2 border-t border-slate-100 px-4 py-3">
          <div className="flex items-center gap-1.5">
            <Percent className="h-4 w-4 shrink-0 text-slate-400" />
            <select
              value={meta.discountType}
              onChange={(e) =>
                setMeta((m) => ({ ...m, discountType: e.target.value as DiscountType, discountValue: "" }))
              }
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold"
            >
              <option value="NONE">Tanpa Diskon</option>
              <option value="PERCENT">Diskon %</option>
              <option value="NOMINAL">Diskon Rp</option>
            </select>
            {meta.discountType !== "NONE" && (
              <input
                type="text"
                inputMode="numeric"
                value={meta.discountValue}
                onChange={(e) => setMeta((m) => ({ ...m, discountValue: e.target.value }))}
                placeholder={meta.discountType === "PERCENT" ? "10" : "5000"}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
              />
            )}
          </div>
          <input
            type="text"
            value={meta.notes}
            onChange={(e) => setMeta((m) => ({ ...m, notes: e.target.value }))}
            placeholder="Catatan pesanan (misal: pedas sedang)"
            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
          />
        </div>

        {/* Totals + actions */}
        <div className="space-y-1.5 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span className="font-semibold">{rp(totals.subtotal)}</span>
          </div>
          {totals.discount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Diskon</span>
              <span className="font-semibold">-{rp(totals.discount)}</span>
            </div>
          )}
          {totals.service > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>Service ({card.serviceChargePercent}%)</span>
              <span className="font-semibold">{rp(totals.service)}</span>
            </div>
          )}
          {totals.tax > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>Pajak ({card.taxPercent}%)</span>
              <span className="font-semibold">{rp(totals.tax)}</span>
            </div>
          )}
          {isDeliveryChannel && estimatedPlatformFee > 0 && activeChannelRule && (
            <div className="flex justify-between text-amber-700">
              <span>
                Est. Komisi {CHANNEL_META[meta.channel].shortLabel} ({activeChannelRule.commissionPct}%)
              </span>
              <span className="font-semibold tabular-nums">-{rp(estimatedPlatformFee)}</span>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
            <span>TOTAL</span>
            <span className="tabular-nums">{rp(totals.total)}</span>
          </div>

          <div className="grid grid-cols-5 gap-1.5 pt-1">
            <button
              type="button"
              disabled={itemCount === 0}
              onClick={holdCart}
              title="Tahan pesanan"
              className="col-span-1 flex flex-col items-center justify-center gap-0.5 rounded-xl border border-slate-300 bg-white py-2 text-[10px] font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <PauseCircle className="h-4 w-4" /> Tahan
            </button>
            {isDeliveryChannel ? (
              <button
                type="button"
                disabled={itemCount === 0 || saving}
                onClick={handleCreateDeliveryOrder}
                className="col-span-4 flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-slate-800 disabled:opacity-40 sm:text-sm"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Bike className="h-4 w-4" />
                )}
                Catat {CHANNEL_META[meta.channel].shortLabel} (Lunas Aplikasi)
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={itemCount === 0 || saving}
                  onClick={handleSaveBill}
                  title="Simpan tagihan, bayar nanti"
                  className="col-span-1 flex flex-col items-center justify-center gap-0.5 rounded-xl border border-amber-300 bg-amber-50 py-2 text-[10px] font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-40"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Receipt className="h-4 w-4" />}
                  Bayar Nanti
                </button>
                <button
                  type="button"
                  disabled={itemCount === 0}
                  onClick={() => setShowPay(true)}
                  className="col-span-3 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-40"
                >
                  <CheckCircle2 className="h-5 w-5" /> BAYAR {itemCount > 0 && rp(totals.total)}
                </button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile cart bar */}
      {!showCartMobile && itemCount > 0 && (
        <div className="fixed inset-x-0 bottom-3 z-30 px-3 lg:hidden">
          <button
            type="button"
            onClick={() => setShowCartMobile(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-slate-900 px-4 py-3.5 text-white shadow-xl"
          >
            <span className="flex items-center gap-2 text-sm font-bold">
              <ShoppingCart className="h-4 w-4" /> {itemCount} item
            </span>
            <span className="text-sm font-extrabold">{rp(totals.total)} • Lihat Pesanan</span>
          </button>
        </div>
      )}

      {showPay && (
        <PosPayModal
          card={card}
          total={totals.total}
          title="Pembayaran Kasir"
          subtitle={`${itemCount} item${meta.tableNumber ? ` • Meja ${meta.tableNumber}` : ""}`}
          onClose={() => setShowPay(false)}
          onConfirm={handlePay}
        />
      )}

      {paidOrder && <PaidModal order={paidOrder} card={card} onClose={() => setPaidOrder(null)} closeLabel="Transaksi Baru" />}

      {showCustomForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <form onSubmit={addCustomItem} className="max-h-[90dvh] w-full max-w-sm space-y-3 overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Tambah Item Bebas</h3>
              <button type="button" onClick={() => setShowCustomForm(false)} aria-label="Tutup modal" className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">Untuk menu/jasa yang belum ada di katalog (misal: biaya parkir, bungkus tambahan).</p>
            <input
              type="text"
              required
              autoFocus
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Nama item"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
            <input
              type="text"
              inputMode="numeric"
              required
              value={customPrice}
              onChange={(e) => setCustomPrice(e.target.value)}
              placeholder="Harga (Rp)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
            <button type="submit" className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white hover:bg-blue-700">
              Tambahkan ke Pesanan
            </button>
          </form>
        </div>
      )}

      {showHeld && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <div className="max-h-[80vh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Pesanan Ditahan ({held.length})</h3>
              <button type="button" onClick={() => setShowHeld(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            {held.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">Tidak ada pesanan yang ditahan.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {held.map((h) => {
                  const count =
                    Object.values(h.cart).reduce<number>(
                      (s, q) => s + (typeof q === "number" ? q : q.quantity),
                      0
                    ) + h.custom.reduce((s, c) => s + c.quantity, 0);
                  return (
                    <li key={h.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
                      <div>
                        <div className="text-sm font-bold">{h.label}</div>
                        <div className="text-[11px] text-slate-500">
                          {count} item • {new Date(h.at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => restoreHeld(h)} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700">
                          Lanjutkan
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            askConfirm({
                              title: "Hapus Pesanan Tertahan?",
                              description: `Pesanan tertahan "${h.label}" akan dihapus permanen.`,
                              confirmLabel: "Ya, Hapus",
                              variant: "danger",
                              icon: "trash",
                              onConfirm: () => persistHeld(held.filter((x) => x.id !== h.id)),
                            })
                          }
                          className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {confirmModalElement}

      {variantTarget && (
        <VariantPickerModal
          productName={variantTarget.name}
          basePrice={variantTarget.price}
          groups={variantTarget.variants || []}
          onClose={() => setVariantTarget(null)}
          onConfirm={(optionIds) => {
            addLineWithVariants(variantTarget.id, optionIds);
            setVariantTarget(null);
          }}
        />
      )}
    </div>
  );
}
