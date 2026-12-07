"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  CheckCircle2,
  Clock,
  ChefHat,
  Bell,
  Download,
  RefreshCw,
  Utensils,
  ShoppingBag,
  MessageCircle,
  XCircle,
  ArrowLeft,
  Store,
  Sparkles,
} from "lucide-react";
import { formatRupiah, normalizeWhatsApp } from "@/lib/utils";
import { removeRecentOrder, saveRecentOrder } from "@/lib/recent-orders";

export interface TrackedOrder {
  id: string;
  orderCode: string;
  orderType?: string;
  customerName: string;
  customerPhone: string;
  tableNumber: string;
  notes: string;
  paymentMethod: string;
  uniqueCode: number;
  subtotal?: number;
  discountAmount?: number;
  serviceAmount?: number;
  taxAmount?: number;
  totalAmount: number;
  status: string;
  paymentNotifiedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  items: {
    id: string;
    productName: string;
    price: number;
    quantity: number;
    subtotal: number;
  }[];
  card: {
    slug: string;
    businessName: string;
    logoUrl: string;
    accentColor: string;
    whatsappNumber: string;
    qrisImageUrl: string;
    bankName: string;
    bankAccountNumber: string;
    bankAccountHolder: string;
  };
}

const STEPS = [
  { key: "PENDING_PAYMENT", label: "Menunggu Konfirmasi", icon: Clock },
  { key: "CONFIRMED", label: "Dikonfirmasi", icon: CheckCircle2 },
  { key: "PREPARING", label: "Diproses", icon: ChefHat },
  { key: "READY", label: "Siap Disajikan", icon: Bell },
  { key: "COMPLETED", label: "Selesai", icon: CheckCircle2 },
];

export default function OrderTrackingView({
  initialOrder,
  initialDynamicQris,
}: {
  initialOrder: TrackedOrder;
  initialDynamicQris: string | null;
}) {
  const [order, setOrder] = useState<TrackedOrder>(initialOrder);
  const [dynamicQris, setDynamicQris] = useState<string | null>(initialDynamicQris);
  const [qrisDataUrl, setQrisDataUrl] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [notifying, setNotifying] = useState(false);
  const [notifyError, setNotifyError] = useState("");

  async function handleNotifyCashier() {
    setNotifying(true);
    setNotifyError("");
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(order.orderCode)}/confirm-payment`,
        { method: "POST" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotifyError(data.error || "Gagal mengirim notifikasi ke kasir");
        return;
      }
      setOrder((prev) => ({
        ...prev,
        paymentNotifiedAt: data.paymentNotifiedAt || new Date().toISOString(),
      }));
    } catch {
      setNotifyError("Gagal terhubung ke server. Silakan coba lagi.");
    } finally {
      setNotifying(false);
    }
  }

  const refreshOrder = useCallback(
    async (silent = true) => {
      if (!silent) setRefreshing(true);
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(order.orderCode)}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          setOrder(data.order);
          setDynamicQris(data.dynamicQris || null);
        }
      } finally {
        setRefreshing(false);
      }
    },
    [order.orderCode]
  );

  useEffect(() => {
    if (order.status === "COMPLETED" || order.status === "CANCELLED") {
      removeRecentOrder(order.orderCode);
      return;
    }
    saveRecentOrder({
      orderCode: order.orderCode,
      slug: order.card.slug,
      businessName: order.card.businessName,
      totalAmount: order.totalAmount,
    });
    const timer = setInterval(() => refreshOrder(true), 5000);
    return () => clearInterval(timer);
  }, [order.status, order.orderCode, order.card.slug, order.card.businessName, order.totalAmount, refreshOrder]);

  useEffect(() => {
    if (!dynamicQris) {
      setQrisDataUrl("");
      return;
    }
    QRCode.toDataURL(dynamicQris, {
      width: 360,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then(setQrisDataUrl)
      .catch(console.error);
  }, [dynamicQris]);

  const currentStepIdx = STEPS.findIndex((s) => s.key === order.status);
  const isCancelled = order.status === "CANCELLED";
  const normalizedWa = normalizeWhatsApp(order.card.whatsappNumber);

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-6 sm:py-10">
      <div className="mx-auto w-full max-w-md space-y-4">
        <div className="flex items-center justify-between">
          <Link
            href={`/c/${order.card.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" /> Kembali ke {order.card.businessName || "Toko"}
          </Link>
          <button
            type="button"
            onClick={() => refreshOrder(false)}
            disabled={refreshing}
            className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 shadow-2xs hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Perbarui
          </button>
        </div>

        {/* Header Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
              {order.card.logoUrl ? (
                <img
                  src={order.card.logoUrl}
                  alt={order.card.businessName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Store className="h-6 w-6 text-slate-400" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-slate-500">{order.card.businessName}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                <h1 className="font-mono text-lg font-extrabold text-slate-900">
                  {order.orderCode}
                </h1>
                {order.orderType === "TAKEAWAY" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                    <ShoppingBag className="h-3 w-3" /> Bawa Pulang
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                    <Utensils className="h-3 w-3" />{" "}
                    {order.tableNumber ? `Meja ${order.tableNumber}` : "Makan di Tempat"}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">Pemesan: {order.customerName}</p>
            </div>
          </div>

          {/* Live Status Tracker */}
          {isCancelled ? (
            <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
              <XCircle className="h-5 w-5 shrink-0" />
              Pesanan ini telah dibatalkan.
            </div>
          ) : (
            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Status Pesanan (Live)</span>
                <span className="text-blue-600">
                  {STEPS[Math.max(0, currentStepIdx)]?.label}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {STEPS.map((step, idx) => {
                  const reached = idx <= currentStepIdx;
                  const Icon = step.icon;
                  return (
                    <div key={step.key} className="flex flex-col items-center text-center">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition ${
                          reached
                            ? "border-emerald-500 bg-emerald-500 text-white"
                            : "border-slate-200 bg-slate-50 text-slate-300"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <span
                        className={`mt-1 text-[9px] font-semibold leading-tight ${
                          reached ? "text-slate-800" : "text-slate-400"
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Dynamic QRIS Payment Card (when pending payment) */}
        {order.status === "PENDING_PAYMENT" && order.paymentMethod === "QRIS" && (
          <div className="rounded-3xl border border-blue-200 bg-white p-5 text-center shadow-sm">
            <div className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
              <Sparkles className="h-3.5 w-3.5" />
              {qrisDataUrl ? "QRIS Dinamis — Nominal Otomatis" : "Pembayaran QRIS"}
            </div>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">
              {formatRupiah(order.totalAmount)}
            </p>
            {order.uniqueCode > 0 && (
              <p className="mt-1 inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                Termasuk kode unik verifikasi +Rp {order.uniqueCode} (bukan pajak tambahan)
              </p>
            )}
            <p className="mt-1 text-xs text-slate-500">
              {qrisDataUrl
                ? "Scan QRIS di bawah dengan m-Banking / e-Wallet (nominal terisi otomatis)"
                : "Scan QRIS di bawah dan masukkan nominal sesuai total di atas"}
            </p>

            <div className="my-4 flex justify-center rounded-2xl border border-slate-200 bg-slate-50 p-4">
              {qrisDataUrl ? (
                <img
                  src={qrisDataUrl}
                  alt={`QRIS Dinamis ${order.orderCode}`}
                  className="h-60 w-60 rounded-xl bg-white p-2 shadow-xs"
                />
              ) : order.card.qrisImageUrl ? (
                <img
                  src={order.card.qrisImageUrl}
                  alt="QRIS Toko"
                  className="max-h-64 w-auto rounded-xl object-contain"
                />
              ) : (
                <p className="py-8 text-xs text-slate-400">
                  Silakan lakukan pembayaran langsung ke kasir.
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              {(qrisDataUrl || order.card.qrisImageUrl) && (
                <a
                  href={qrisDataUrl || order.card.qrisImageUrl}
                  download={`qris-${order.orderCode}.png`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
                >
                  <Download className="h-4 w-4" />
                  Simpan Gambar QRIS (untuk Scan dari Galeri)
                </a>
              )}
              {order.paymentNotifiedAt ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-left text-xs text-emerald-900">
                  <div className="flex items-center gap-1.5 font-extrabold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    Notifikasi Pembayaran Terkirim ke Kasir!
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-emerald-700">
                    Kasir sudah menerima notifikasi untuk memverifikasi pembayaran{" "}
                    <strong>{formatRupiah(order.totalAmount)}</strong>. Status pesanan ini otomatis
                    berubah begitu kasir mengonfirmasi.
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={notifying}
                  onClick={handleNotifyCashier}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Bell className="h-4 w-4" />
                  {notifying
                    ? "Mengirim Notifikasi ke Kasir..."
                    : "Saya Sudah Bayar — Konfirmasi ke Kasir"}
                </button>
              )}
              {notifyError && (
                <p className="text-[11px] font-semibold text-red-600">{notifyError}</p>
              )}
            </div>
          </div>
        )}

        {order.status === "PENDING_PAYMENT" && order.paymentMethod === "CASH" && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center text-xs text-amber-900">
            <strong className="block text-sm">Bayar di Kasir (Tunai)</strong>
            Tunjukkan kode pesanan <span className="font-mono font-bold">{order.orderCode}</span> ke
            kasir agar pesanan segera diproses.
          </div>
        )}

        {/* Order Summary Receipt */}
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Rincian Pesanan</h2>
          <ul className="divide-y divide-slate-100 text-xs">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between py-2">
                <div>
                  <span className="font-bold text-slate-900">{item.quantity}x</span>{" "}
                  <span className="text-slate-700">{item.productName}</span>
                </div>
                <span className="font-semibold text-slate-800">{formatRupiah(item.subtotal)}</span>
              </li>
            ))}
          </ul>
          {order.notes && (
            <div className="mt-2 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600">
              <strong>Catatan:</strong> {order.notes}
            </div>
          )}
          {(order.uniqueCode > 0 ||
            (order.discountAmount || 0) > 0 ||
            (order.serviceAmount || 0) > 0 ||
            (order.taxAmount || 0) > 0) && (
            <div className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span>Subtotal Menu</span>
                <span>
                  {formatRupiah(
                    order.subtotal ||
                      order.items.reduce((sum, item) => sum + item.subtotal, 0)
                  )}
                </span>
              </div>
              {(order.discountAmount || 0) > 0 && (
                <div className="flex items-center justify-between text-emerald-700">
                  <span>Diskon</span>
                  <span className="font-semibold">-{formatRupiah(order.discountAmount || 0)}</span>
                </div>
              )}
              {(order.serviceAmount || 0) > 0 && (
                <div className="flex items-center justify-between">
                  <span>Biaya Layanan</span>
                  <span className="font-semibold">{formatRupiah(order.serviceAmount || 0)}</span>
                </div>
              )}
              {(order.taxAmount || 0) > 0 && (
                <div className="flex items-center justify-between">
                  <span>Pajak / PPN</span>
                  <span className="font-semibold">{formatRupiah(order.taxAmount || 0)}</span>
                </div>
              )}
              {order.uniqueCode > 0 && (
                <div className="flex items-center justify-between text-blue-700">
                  <span>Kode Unik Verifikasi QRIS</span>
                  <span className="font-semibold">+{formatRupiah(order.uniqueCode)}</span>
                </div>
              )}
            </div>
          )}
          <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3">
            <span className="text-xs font-bold text-slate-600">Total Pembayaran</span>
            <span className="text-base font-extrabold text-slate-900">
              {formatRupiah(order.totalAmount)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
