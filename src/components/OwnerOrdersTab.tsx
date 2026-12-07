"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  RefreshCw,
  CheckCircle2,
  ChefHat,
  Bell,
  XCircle,
  Clock,
  Utensils,
  ExternalLink,
  MessageCircle,
  Loader2,
  ClipboardList,
} from "lucide-react";
import { formatRupiah, normalizeWhatsApp } from "@/lib/utils";
import { useConfirmDialog } from "./ConfirmModal";

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  tableNumber: string;
  notes: string;
  paymentMethod: string;
  uniqueCode?: number;
  totalAmount: number;
  status: string;
  createdAt: string;
  items: {
    id: string;
    productName: string;
    price: number;
    quantity: number;
    subtotal: number;
  }[];
}

const STATUS_META: Record<
  string,
  { label: string; badgeClass: string }
> = {
  PENDING_PAYMENT: {
    label: "Menunggu Konfirmasi",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
  },
  CONFIRMED: {
    label: "Dikonfirmasi",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
  },
  PREPARING: {
    label: "Sedang Diproses",
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
  },
  READY: {
    label: "Siap Disajikan",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  COMPLETED: {
    label: "Selesai",
    badgeClass: "bg-slate-200 text-slate-700 border-slate-300",
  },
  CANCELLED: {
    label: "Dibatalkan",
    badgeClass: "bg-red-100 text-red-700 border-red-200",
  },
};

export default function OwnerOrdersTab({
  cardId,
  businessName,
  onPendingCountChange,
}: {
  cardId: string;
  businessName: string;
  onPendingCountChange?: (count: number) => void;
}) {
  const { askConfirm, confirmModalElement } = useConfirmDialog();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<"ALL" | "PENDING" | "ACTIVE" | "DONE">("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchOrders = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      try {
        const res = await fetch(`/api/owner/cards/${cardId}/orders`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          const list: OrderRecord[] = data.orders || [];
          setOrders(list);
          const pending = list.filter((o) => o.status === "PENDING_PAYMENT").length;
          onPendingCountChange?.(pending);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [cardId, onPendingCountChange]
  );

  useEffect(() => {
    setLoading(true);
    fetchOrders(false);
    const timer = setInterval(() => fetchOrders(true), 8000);
    return () => clearInterval(timer);
  }, [fetchOrders]);

  async function updateStatus(orderId: string, status: string) {
    setBusyId(orderId);
    try {
      const res = await fetch(`/api/owner/cards/${cardId}/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const data = await res.json();
        setOrders((prev) => {
          const next = prev.map((o) => (o.id === orderId ? data.order : o));
          const pending = next.filter((o) => o.status === "PENDING_PAYMENT").length;
          onPendingCountChange?.(pending);
          return next;
        });
      }
    } finally {
      setBusyId(null);
    }
  }

  const filteredOrders = orders.filter((o) => {
    if (filter === "PENDING") return o.status === "PENDING_PAYMENT";
    if (filter === "ACTIVE") return ["CONFIRMED", "PREPARING", "READY"].includes(o.status);
    if (filter === "DONE") return ["COMPLETED", "CANCELLED"].includes(o.status);
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-slate-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Memuat daftar pesanan...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link
        href={`/pos/${cardId}`}
        target="_blank"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-700 p-4 text-white shadow-sm transition hover:opacity-95"
      >
        <div>
          <div className="text-sm font-extrabold">Buka Layar Kasir POS (Layar Penuh)</div>
          <div className="text-xs text-slate-300">
            Papan pesanan real-time + notifikasi suara, kasir lengkap, cetak struk &amp; laporan penjualan.
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-slate-900">
          Buka Kasir <ExternalLink className="h-3.5 w-3.5" />
        </span>
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <ClipboardList className="h-5 w-5 text-blue-600" />
            Pesanan Masuk ({orders.length})
          </h2>
          <p className="text-xs text-slate-500">
            Otomatis diperbarui setiap 8 detik. Konfirmasi pembayaran & ubah status agar pelanggan
            melihat progress secara real-time.
          </p>
        </div>
        <button
          type="button"
          onClick={() => fetchOrders(false)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Filter Pills — Clean 2x2 Grid on Mobile, Inline Row on Desktop */}
      <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
        {[
          { key: "ALL", label: `Semua (${orders.length})` },
          {
            key: "PENDING",
            label: `Baru (${orders.filter((o) => o.status === "PENDING_PAYMENT").length})`,
          },
          {
            key: "ACTIVE",
            label: `Diproses (${
              orders.filter((o) => ["CONFIRMED", "PREPARING", "READY"].includes(o.status)).length
            })`,
          },
          {
            key: "DONE",
            label: `Selesai (${
              orders.filter((o) => ["COMPLETED", "CANCELLED"].includes(o.status)).length
            })`,
          },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key as "ALL" | "PENDING" | "ACTIVE" | "DONE")}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              filter === f.key
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-10 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-2 text-sm font-semibold text-slate-600">Belum ada pesanan</p>
          <p className="mt-1 text-xs text-slate-400">
            Pastikan fitur &quot;Pemesanan via Katalog&quot; sudah diaktifkan di tab Katalog.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const meta = STATUS_META[order.status] || STATUS_META.PENDING_PAYMENT;
            const waNum = normalizeWhatsApp(order.customerPhone);
            const timeStr = new Date(order.createdAt).toLocaleString("id-ID", {
              day: "2-digit",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                key={order.id}
                className={`rounded-2xl border p-4 transition ${
                  order.status === "PENDING_PAYMENT"
                    ? "border-amber-300 bg-amber-50/30"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-slate-900">
                        {order.orderCode}
                      </span>
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      {order.tableNumber && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-bold text-white">
                          <Utensils className="h-3 w-3" /> Meja {order.tableNumber}
                        </span>
                      )}
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        {order.paymentMethod === "QRIS" ? "QRIS Dinamis" : "Bayar Kasir"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">{order.customerName}</span>
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <Clock className="h-3 w-3" /> {timeStr}
                      </span>
                      {waNum && (
                        <a
                          href={`https://wa.me/${waNum}?text=${encodeURIComponent(
                            `Halo ${order.customerName}, terkait pesanan ${order.orderCode} di ${businessName}...`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-emerald-600 hover:underline"
                        >
                          <MessageCircle className="h-3.5 w-3.5" /> WA Pelanggan
                        </a>
                      )}
                      <Link
                        href={`/order/${order.orderCode}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                      >
                        Status <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="block text-[10px] uppercase text-slate-400">Total</span>
                    <span className="text-base font-extrabold text-slate-900">
                      {formatRupiah(order.totalAmount)}
                    </span>
                    {order.uniqueCode && order.uniqueCode > 0 ? (
                      <span className="mt-0.5 block rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                        Kode Unik +{order.uniqueCode}
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Items */}
                <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs">
                  <ul className="space-y-1">
                    {order.items.map((item) => (
                      <li key={item.id} className="flex justify-between gap-2 text-slate-700">
                        <span>
                          <strong>{item.quantity}x</strong> {item.productName}
                        </span>
                        <span className="font-semibold">{formatRupiah(item.subtotal)}</span>
                      </li>
                    ))}
                  </ul>
                  {order.notes && (
                    <div className="mt-2 border-t border-slate-200 pt-2 text-[11px] text-slate-600">
                      <strong>Catatan:</strong> {order.notes}
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                {!["COMPLETED", "CANCELLED"].includes(order.status) && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {order.status === "PENDING_PAYMENT" && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => updateStatus(order.id, "CONFIRMED")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Konfirmasi Pembayaran
                      </button>
                    )}
                    {order.status === "CONFIRMED" && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => updateStatus(order.id, "PREPARING")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        <ChefHat className="h-4 w-4" /> Proses / Buat Pesanan
                      </button>
                    )}
                    {order.status === "PREPARING" && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => updateStatus(order.id, "READY")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        <Bell className="h-4 w-4" /> Siap Disajikan / Diambil
                      </button>
                    )}
                    {order.status === "READY" && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => updateStatus(order.id, "COMPLETED")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Tandai Selesai
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() =>
                        askConfirm({
                          title: "Batalkan Pesanan?",
                          description: `Pesanan ${order.orderCode} atas nama ${order.customerName} (${formatRupiah(order.totalAmount)}) akan dibatalkan dan tidak bisa dikembalikan.`,
                          confirmLabel: "Ya, Batalkan Pesanan",
                          variant: "danger",
                          icon: "danger",
                          onConfirm: () => updateStatus(order.id, "CANCELLED"),
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Batalkan
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {confirmModalElement}
    </div>
  );
}
