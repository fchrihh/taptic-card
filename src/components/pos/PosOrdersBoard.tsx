"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Clock,
  FileText,
  Utensils,
  ShoppingBag,
  CheckCircle2,
  ChefHat,
  Bell,
  XCircle,
  Printer,
  Mail,
  MessageCircle,
  Loader2,
  Inbox,
  Split,
  Plus,
  X,
} from "lucide-react";
import {
  PAYMENT_LABELS,
  agoLabel,
  orderSubtotal,
  printReceipt,
  rp,
  type PaymentMethod,
  type PosCardInfo,
  type PosOrder,
  type PosProduct,
} from "@/lib/pos";
import { normalizeWhatsApp } from "@/lib/utils";
import { CHANNEL_META, isOnlineDeliveryChannel } from "@/lib/delivery";
import { PaidModal, PosPayModal } from "./PosPayModal";
import PosSplitBillModal from "./PosSplitBillModal";
import { useConfirmDialog } from "@/components/ConfirmModal";

type PatchPayload = {
  status?: string;
  paymentMethod?: string;
  paymentBreakdown?: string;
  cashReceived?: number;
  notes?: string;
};

const COLUMNS = [
  {
    status: "PENDING_PAYMENT",
    title: "Menunggu Pembayaran",
    head: "bg-amber-500 text-white",
    body: "bg-amber-50/60 border-amber-200",
  },
  {
    status: "CONFIRMED",
    title: "Antrean Dapur",
    head: "bg-blue-600 text-white",
    body: "bg-blue-50/60 border-blue-200",
  },
  {
    status: "PREPARING",
    title: "Sedang Diproses",
    head: "bg-indigo-600 text-white",
    body: "bg-indigo-50/60 border-indigo-200",
  },
  {
    status: "READY",
    title: "Siap Disajikan",
    head: "bg-emerald-600 text-white",
    body: "bg-emerald-50/60 border-emerald-200",
  },
];

export default function PosOrdersBoard({
  orders,
  card,
  products = [],
  refreshing,
  onRefresh,
  onUpdate,
}: {
  orders: PosOrder[];
  card: PosCardInfo;
  products?: PosProduct[];
  refreshing: boolean;
  onRefresh: () => void;
  onUpdate: (orderId: string, patch: PatchPayload) => Promise<PosOrder | null>;
}) {
  const { askConfirm, confirmModalElement } = useConfirmDialog();
  const [now, setNow] = useState(() => Date.now());
  const [search, setSearch] = useState("");
  const [source, setSource] = useState<"ALL" | "ONLINE" | "POS" | "DELIVERY">("ALL");
  const [view, setView] = useState<"active" | "history">("active");
  const [payTarget, setPayTarget] = useState<PosOrder | null>(null);
  const [splitTarget, setSplitTarget] = useState<PosOrder | null>(null);
  const [addItemTarget, setAddItemTarget] = useState<PosOrder | null>(null);
  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const [addItemSearch, setAddItemSearch] = useState("");
  const [paidOrder, setPaidOrder] = useState<PosOrder | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 20000);
    return () => clearInterval(t);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (source !== "ALL" && o.source !== source) return false;
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        (o.externalOrderId || "").toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.tableNumber.toLowerCase() === q ||
        `meja ${o.tableNumber}`.toLowerCase().includes(q) ||
        o.items.some((i) => i.productName.toLowerCase().includes(q))
      );
    });
  }, [orders, search, source]);

  const history = useMemo(
    () =>
      filtered
        .filter((o) => o.status === "COMPLETED" || o.status === "CANCELLED")
        .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)),
    [filtered]
  );

  async function move(order: PosOrder, status: string) {
    setBusyId(order.id);
    try {
      await onUpdate(order.id, { status });
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmPayment(method: PaymentMethod, cashReceived: number) {
    if (!payTarget) return;
    const updated = await onUpdate(payTarget.id, {
      status: "CONFIRMED",
      paymentMethod: method,
      cashReceived: method === "CASH" ? cashReceived : undefined,
    });
    setPayTarget(null);
    if (updated) setPaidOrder(updated);
  }

  async function handleSplitComplete(
    primaryMethod: PaymentMethod,
    splitNotes: string,
    paymentBreakdownJson?: string
  ) {
    if (!splitTarget) return;
    const updated = await onUpdate(splitTarget.id, {
      status: "CONFIRMED",
      paymentMethod: primaryMethod,
      paymentBreakdown: paymentBreakdownJson,
      cashReceived: primaryMethod === "CASH" ? splitTarget.totalAmount : undefined,
      notes: splitNotes,
    });
    setSplitTarget(null);
    if (updated) setPaidOrder(updated);
  }

  async function handleAddItemToOpenBill(productId: string) {
    if (!addItemTarget) return;
    setAddingProductId(productId);
    try {
      const res = await fetch(`/api/owner/cards/${card.id}/orders/${addItemTarget.id}/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: [{ productId, quantity: 1 }] }),
      });
      if (res.ok) {
        const data = await res.json();
        setAddItemTarget(data.order as PosOrder);
        onRefresh();
      }
    } finally {
      setAddingProductId(null);
    }
  }

  function OrderCard({ order }: { order: PosOrder }) {
    const age = agoLabel(order.createdAt, now);
    const isActive = ["PENDING_PAYMENT", "CONFIRMED", "PREPARING", "READY"].includes(order.status);
    const ageTone =
      !isActive || order.status === "READY"
        ? "text-slate-500"
        : age.minutes >= 15
          ? "text-red-600"
          : age.minutes >= 8
            ? "text-amber-600"
            : "text-emerald-600";
    const wa = normalizeWhatsApp(order.customerPhone);
    const busy = busyId === order.id;

    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-sm font-extrabold">{order.orderCode}</span>
              {isOnlineDeliveryChannel(order.channel) ? (
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                    CHANNEL_META[order.channel].badgeClass
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: CHANNEL_META[order.channel].dotColor }}
                  />
                  {CHANNEL_META[order.channel].shortLabel}
                  {order.externalOrderId ? ` • ${order.externalOrderId}` : ""}
                </span>
              ) : (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    order.source === "ONLINE"
                      ? "bg-blue-50 text-blue-800"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {order.source === "ONLINE" ? "ONLINE" : "KASIR"}
                </span>
              )}
            </div>
            <div className="mt-0.5 truncate text-xs font-semibold text-slate-700">{order.customerName}</div>
          </div>
          <div className="text-right">
            <div className={`inline-flex items-center gap-1 text-[11px] font-bold ${ageTone}`}>
              <Clock className="h-3 w-3" /> {age.text}
            </div>
            <div className="mt-0.5 text-sm font-extrabold">{rp(order.totalAmount)}</div>
          </div>
        </div>

        {order.status === "PENDING_PAYMENT" && order.paymentNotifiedAt && (
          <div className="mb-2.5 flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-2 text-[11px] font-extrabold text-emerald-800">
            <Bell className="h-3.5 w-3.5 shrink-0 animate-bounce text-emerald-600" />
            <span>Pelanggan sudah bayar — cek mutasi &amp; verifikasi!</span>
          </div>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {order.tableNumber ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2 py-1 text-xs font-extrabold text-white">
              <Utensils className="h-3 w-3" /> Meja {order.tableNumber}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600">
              <ShoppingBag className="h-3 w-3" />
              {order.orderType === "TAKEAWAY" ? "Bawa Pulang" : "Tanpa Meja"}
            </span>
          )}
          <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600">
            {PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}
          </span>
          {order.uniqueCode > 0 && (
            <span className="rounded-lg bg-amber-100 px-2 py-1 text-[11px] font-extrabold text-amber-900">
              Kode Unik +{order.uniqueCode}
            </span>
          )}
        </div>

        <ul className="mt-2.5 space-y-1 rounded-xl bg-slate-50 p-2.5">
          {order.items.map((i) => (
            <li key={i.id} className="flex items-start gap-2 text-xs">
              <span className="min-w-7 rounded-md bg-slate-900 px-1.5 py-0.5 text-center text-[11px] font-extrabold text-white">
                {i.quantity}x
              </span>
              <span className="flex-1 font-semibold text-slate-800">{i.productName}</span>
            </li>
          ))}
        </ul>

        {order.notes && (
          <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900">
            <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
            <span>{order.notes}</span>
          </div>
        )}

        {(order.discountAmount > 0 ||
          order.serviceAmount > 0 ||
          order.taxAmount > 0 ||
          (order.platformFee || 0) > 0) && (
          <div className="mt-2 text-[10px] text-slate-500">
            Subtotal {rp(orderSubtotal(order))}
            {order.discountAmount > 0 && ` • Diskon -${rp(order.discountAmount)}`}
            {order.serviceAmount > 0 && ` • Service ${rp(order.serviceAmount)}`}
            {order.taxAmount > 0 && ` • Pajak ${rp(order.taxAmount)}`}
            {(order.platformFee || 0) > 0 && ` • Komisi Ojol -${rp(order.platformFee || 0)}`}
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-1.5">
          {order.status === "PENDING_PAYMENT" && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => setPayTarget(order)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" /> Bayar
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setSplitTarget(order)}
                title="Split Bill (Bagi Rata / per Item)"
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-2.5 text-xs font-extrabold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
              >
                <Split className="h-3.5 w-3.5" /> Split
              </button>
              {products.length > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setAddItemSearch("");
                    setAddItemTarget(order);
                  }}
                  title="Tambah Menu ke Open Bill"
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-2.5 text-xs font-extrabold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" /> Menu
                </button>
              )}
            </>
          )}
          {order.status === "CONFIRMED" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => move(order, "PREPARING")}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ChefHat className="h-4 w-4" />}
              Mulai Proses
            </button>
          )}
          {order.status === "PREPARING" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => move(order, "READY")}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Bell className="h-4 w-4" /> Siap Disajikan
            </button>
          )}
          {order.status === "READY" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => move(order, "COMPLETED")}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" /> Selesaikan
            </button>
          )}
          <button
            type="button"
            onClick={() => printReceipt(order, card)}
            title="Cetak struk"
            className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setPaidOrder(order)}
            title="Kirim struk via Email / WhatsApp"
            className="rounded-xl border border-blue-200 p-2.5 text-blue-600 hover:bg-blue-50"
          >
            <Mail className="h-4 w-4" />
          </button>
          {wa && (
            <a
              href={`https://wa.me/${wa}?text=${encodeURIComponent(
                `Halo ${order.customerName}, pesanan ${order.orderCode} di ${card.businessName}: ${
                  order.status === "READY" ? "sudah siap diambil." : "sedang kami proses."
                }`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              title="Chat pelanggan"
              className="rounded-xl border border-emerald-200 p-2.5 text-emerald-600 hover:bg-emerald-50"
            >
              <MessageCircle className="h-4 w-4" />
            </a>
          )}
          {isActive && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                askConfirm({
                  title: "Batalkan Pesanan?",
                  description: `Pesanan ${order.orderCode} atas nama ${order.customerName} (${rp(order.totalAmount)}) akan dibatalkan.`,
                  confirmLabel: "Ya, Batalkan",
                  variant: "danger",
                  icon: "danger",
                  onConfirm: () => move(order, "CANCELLED"),
                })
              }
              title="Batalkan pesanan"
              className="rounded-xl border border-red-200 p-2.5 text-red-500 hover:bg-red-50 disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2.5">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode, nama, nomor meja, atau menu..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
          />
        </div>
        <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-bold">
          {(["ALL", "ONLINE", "POS", "DELIVERY"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSource(s)}
              className={`rounded-lg px-3 py-1.5 ${source === s ? "bg-white shadow-xs text-slate-900" : "text-slate-500"}`}
            >
              {s === "ALL" ? "Semua" : s === "ONLINE" ? "Online" : s === "POS" ? "Kasir" : "Ojol"}
            </button>
          ))}
        </div>
        <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => setView("active")}
            className={`rounded-lg px-3 py-1.5 ${view === "active" ? "bg-white shadow-xs text-slate-900" : "text-slate-500"}`}
          >
            Aktif
          </button>
          <button
            type="button"
            onClick={() => setView("history")}
            className={`rounded-lg px-3 py-1.5 ${view === "history" ? "bg-white shadow-xs text-slate-900" : "text-slate-500"}`}
          >
            Riwayat Hari Ini ({history.length})
          </button>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          title="Refresh"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
        </button>
      </div>

      {view === "active" ? (
        <div className="flex min-h-0 flex-1 snap-x snap-mandatory gap-3 overflow-x-auto p-3">
          {COLUMNS.map((col) => {
            const list = filtered
              .filter((o) => o.status === col.status)
              .sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
            return (
              <div
                key={col.status}
                className={`flex min-w-[85vw] shrink-0 snap-center flex-col overflow-hidden rounded-2xl border sm:min-w-[300px] sm:flex-1 ${col.body}`}
              >
                <div className={`flex items-center justify-between px-3.5 py-2.5 text-sm font-extrabold ${col.head}`}>
                  <span>{col.title}</span>
                  <span className="rounded-full bg-white/25 px-2 py-0.5 text-xs">{list.length}</span>
                </div>
                <div className="flex-1 space-y-2.5 overflow-y-auto p-2.5">
                  {list.length === 0 ? (
                    <div className="flex h-32 flex-col items-center justify-center text-xs text-slate-400">
                      <Inbox className="mb-1 h-6 w-6" /> Kosong
                    </div>
                  ) : (
                    list.map((o) => <OrderCard key={o.id} order={o} />)
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3">
          {history.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center text-sm text-slate-400">
              <Inbox className="mb-2 h-8 w-8" /> Belum ada riwayat hari ini
            </div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {history.map((o) => (
                <div key={o.id} className={o.status === "CANCELLED" ? "opacity-60" : ""}>
                  <OrderCard order={o} />
                  <div className="mt-1 text-center text-[10px] font-bold text-slate-500">
                    {o.status === "CANCELLED" ? "DIBATALKAN" : "SELESAI"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {payTarget && (
        <PosPayModal
          card={card}
          total={payTarget.totalAmount}
          title={`Terima Pembayaran ${payTarget.orderCode}`}
          subtitle={`${payTarget.customerName}${payTarget.tableNumber ? ` • Meja ${payTarget.tableNumber}` : ""}`}
          defaultMethod={(payTarget.paymentMethod as PaymentMethod) || "CASH"}
          onClose={() => setPayTarget(null)}
          onConfirm={handleConfirmPayment}
        />
      )}

      {splitTarget && (
        <PosSplitBillModal
          card={card}
          order={splitTarget}
          onClose={() => setSplitTarget(null)}
          onComplete={handleSplitComplete}
        />
      )}

      {addItemTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/70 p-0 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="flex max-h-[85vh] w-full max-w-md flex-col rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-3xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold">
                  Tambah Menu — {addItemTarget.orderCode}
                </h3>
                <p className="text-xs text-slate-500">
                  {addItemTarget.customerName}
                  {addItemTarget.tableNumber ? ` • Meja ${addItemTarget.tableNumber}` : ""} • Total
                  saat ini: <strong>{rp(addItemTarget.totalAmount)}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddItemTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <input
              type="text"
              value={addItemSearch}
              onChange={(e) => setAddItemSearch(e.target.value)}
              placeholder="Cari nama menu..."
              className="mt-3 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
            />
            <div className="mt-3 flex-1 space-y-1.5 overflow-y-auto">
              {products
                .filter(
                  (p) =>
                    p.isAvailable &&
                    (!addItemSearch.trim() ||
                      p.name.toLowerCase().includes(addItemSearch.trim().toLowerCase()))
                )
                .map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-bold text-slate-900">{p.name}</div>
                      <div className="text-[11px] font-semibold text-emerald-700">
                        {rp(p.price)}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={addingProductId === p.id}
                      onClick={() => handleAddItemToOpenBill(p.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      {addingProductId === p.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Plus className="h-3.5 w-3.5" />
                      )}
                      Tambah
                    </button>
                  </div>
                ))}
            </div>
            <button
              type="button"
              onClick={() => setAddItemTarget(null)}
              className="mt-3 w-full rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Selesai
            </button>
          </div>
        </div>
      )}

      {paidOrder && <PaidModal order={paidOrder} card={card} onClose={() => setPaidOrder(null)} />}

      {confirmModalElement}
    </div>
  );
}
