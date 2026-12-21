"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  Lock,
  Mail,
  Play,
  Printer,
  RefreshCw,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useConfirmDialog } from "@/components/ConfirmModal";
import {
  PAYMENT_LABELS,
  dateKey,
  endOfDay,
  isRevenueStatus,
  orderSubtotal,
  printSummary,
  rp,
  startOfDay,
  type PosCardInfo,
  type PosOrder,
  type SummaryRow,
} from "@/lib/pos";
import { CHANNEL_META, isOnlineDeliveryChannel, type OrderChannel } from "@/lib/delivery";

interface PosShiftData {
  id: string;
  cashierName: string;
  openedAt: string;
  closedAt: string | null;
  openingCash: number;
  cashSales: number;
  nonCashSales: number;
  totalSales: number;
  totalProfit: number;
  orderCount: number;
  expectedCash: number;
  closingCash: number | null;
  variance: number | null;
  notes: string;
  status: string;
}

type RangeKey = "today" | "yesterday" | "7d" | "30d" | "month";

const RANGES: { key: RangeKey; label: string }[] = [
  { key: "today", label: "Hari Ini" },
  { key: "yesterday", label: "Kemarin" },
  { key: "7d", label: "7 Hari" },
  { key: "30d", label: "30 Hari" },
  { key: "month", label: "Bulan Ini" },
];

function computeRange(key: RangeKey): { from: Date; to: Date; label: string } {
  const today = new Date();
  const label = RANGES.find((r) => r.key === key)?.label || "";
  if (key === "yesterday") {
    const y = new Date(today);
    y.setDate(y.getDate() - 1);
    return { from: startOfDay(y), to: endOfDay(y), label };
  }
  if (key === "7d" || key === "30d") {
    const d = new Date(today);
    d.setDate(d.getDate() - (key === "7d" ? 6 : 29));
    return { from: startOfDay(d), to: endOfDay(today), label };
  }
  if (key === "month") {
    return { from: startOfDay(new Date(today.getFullYear(), today.getMonth(), 1)), to: endOfDay(today), label };
  }
  return { from: startOfDay(today), to: endOfDay(today), label };
}

function csvEscape(v: string | number): string {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function PosReports({
  card,
  active,
}: {
  card: PosCardInfo;
  active: boolean;
}) {
  const { askConfirm, confirmModalElement } = useConfirmDialog();
  const [rangeKey, setRangeKey] = useState<RangeKey>("today");
  const [orders, setOrders] = useState<PosOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Shift Closing state
  const [activeShift, setActiveShift] = useState<PosShiftData | null>(null);
  const [shiftHistory, setShiftHistory] = useState<PosShiftData[]>([]);
  const [shiftLoading, setShiftLoading] = useState(false);
  const [shiftBusy, setShiftBusy] = useState(false);
  const [shiftToast, setShiftToast] = useState("");
  const [shiftError, setShiftError] = useState("");
  const [openingCashInput, setOpeningCashInput] = useState("200000");
  const [cashierNameInput, setCashierNameInput] = useState("");
  const [closingCashInput, setClosingCashInput] = useState("");
  const [closingNotesInput, setClosingNotesInput] = useState("");

  const range = useMemo(() => computeRange(rangeKey), [rangeKey]);

  const loadShifts = useCallback(async () => {
    setShiftLoading(true);
    try {
      const res = await fetch(`/api/owner/cards/${card.id}/pos/shifts`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setActiveShift(data.activeShift || null);
        setShiftHistory(Array.isArray(data.history) ? data.history : []);
      }
    } catch {
      // silent
    } finally {
      setShiftLoading(false);
    }
  }, [card.id]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const url = `/api/owner/cards/${card.id}/orders?from=${encodeURIComponent(
        range.from.toISOString()
      )}&to=${encodeURIComponent(range.to.toISOString())}&take=5000`;
      const res = await fetch(url, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memuat laporan");
        return;
      }
      setOrders(data.orders as PosOrder[]);
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setLoading(false);
    }
  }, [card.id, range]);

  useEffect(() => {
    if (active) {
      load();
      loadShifts();
    }
  }, [active, load, loadShifts]);

  async function handleOpenShift(e: React.FormEvent) {
    e.preventDefault();
    setShiftBusy(true);
    setShiftError("");
    setShiftToast("");
    try {
      const openingCash = Math.max(0, Math.round(Number(openingCashInput) || 0));
      const res = await fetch(`/api/owner/cards/${card.id}/pos/shifts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          openingCash,
          cashierName: cashierNameInput.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setShiftError(data.error || "Gagal membuka shift kasir");
        return;
      }
      setShiftToast("Shift kasir dibuka! Semua transaksi mulai sekarang akan direkap ke shift ini.");
      setCashierNameInput("");
      await loadShifts();
    } catch {
      setShiftError("Gagal terhubung ke server");
    } finally {
      setShiftBusy(false);
    }
  }

  function handleCloseShiftSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeShift) return;
    const closingCash = Math.max(0, Math.round(Number(closingCashInput) || 0));
    const estVariance = closingCash - activeShift.expectedCash;
    const varLabel =
      estVariance === 0
        ? "Pas (Rp 0)"
        : estVariance > 0
        ? `Lebih +${rp(estVariance)}`
        : `Kurang -${rp(Math.abs(estVariance))}`;

    askConfirm({
      title: "Tutup Shift Kasir Sekarang?",
      description: `Kas fisik di laci: ${rp(closingCash)} (Kas seharusnya: ${rp(activeShift.expectedCash)}, Selisih: ${varLabel}). Laporan tutup shift akan otomatis dikirim ke email Owner.`,
      confirmLabel: "Ya, Tutup Shift & Kirim Laporan",
      variant: estVariance < 0 ? "danger" : "warning",
      icon: "danger",
      onConfirm: async () => {
        setShiftBusy(true);
        setShiftError("");
        setShiftToast("");
        try {
          const res = await fetch(`/api/owner/cards/${card.id}/pos/shifts/${activeShift.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              closingCash,
              notes: closingNotesInput.trim(),
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            setShiftError(data.error || "Gagal menutup shift kasir");
            return;
          }
          setClosingCashInput("");
          setClosingNotesInput("");
          setShiftToast(
            data.emailSent
              ? "Shift kasir berhasil ditutup & laporan rekap otomatis terkirim ke email Owner!"
              : "Shift kasir berhasil ditutup dan tersimpan di riwayat."
          );
          await loadShifts();
        } catch {
          setShiftError("Gagal terhubung ke server");
        } finally {
          setShiftBusy(false);
        }
      },
    });
  }

  const stats = useMemo(() => {
    const paid = orders.filter((o) => isRevenueStatus(o.status));
    const revenue = paid.reduce((s, o) => s + o.totalAmount, 0);
    const itemsRevenue = paid.reduce((s, o) => s + orderSubtotal(o), 0);
    const totalCost = paid.reduce(
      (s, o) => s + o.items.reduce((a, i) => a + (i.costPrice || 0) * i.quantity, 0),
      0
    );
    const itemsSold = paid.reduce((s, o) => s + o.items.reduce((a, i) => a + i.quantity, 0), 0);
    const discount = paid.reduce((s, o) => s + o.discountAmount, 0);
    const platformFee = paid.reduce((s, o) => s + (o.platformFee || 0), 0);
    const netProfit = Math.max(0, itemsRevenue - discount - totalCost - platformFee);
    const tax = paid.reduce((s, o) => s + o.taxAmount, 0);
    const service = paid.reduce((s, o) => s + o.serviceAmount, 0);
    const cancelled = orders.filter((o) => o.status === "CANCELLED").length;
    const unpaid = orders.filter((o) => o.status === "PENDING_PAYMENT").length;

    const byPayment = new Map<string, { count: number; amount: number }>();
    const bySource = new Map<string, { count: number; amount: number }>();
    const byType = new Map<string, { count: number; amount: number }>();
    const byChannel = new Map<OrderChannel, { count: number; amount: number; fee: number }>();
    const products = new Map<string, { qty: number; revenue: number }>();

    paid.forEach((o) => {
      const add = (m: Map<string, { count: number; amount: number }>, k: string) => {
        const cur = m.get(k) || { count: 0, amount: 0 };
        m.set(k, { count: cur.count + 1, amount: cur.amount + o.totalAmount });
      };
      add(byPayment, o.paymentMethod);
      add(bySource, o.source);
      add(byType, o.orderType);
      const ch: OrderChannel = isOnlineDeliveryChannel(o.channel) ? o.channel : "DIRECT";
      const curCh = byChannel.get(ch) || { count: 0, amount: 0, fee: 0 };
      byChannel.set(ch, {
        count: curCh.count + 1,
        amount: curCh.amount + o.totalAmount,
        fee: curCh.fee + (o.platformFee || 0),
      });
      o.items.forEach((i) => {
        const cur = products.get(i.productName) || { qty: 0, revenue: 0 };
        products.set(i.productName, { qty: cur.qty + i.quantity, revenue: cur.revenue + i.subtotal });
      });
    });

    // chart buckets
    const spanDays = Math.round((range.to.getTime() - range.from.getTime()) / 86400000);
    const buckets: { label: string; value: number }[] = [];
    if (spanDays <= 1) {
      for (let h = 0; h < 24; h++) buckets.push({ label: String(h), value: 0 });
      paid.forEach((o) => {
        const h = new Date(o.paidAt || o.createdAt).getHours();
        buckets[h].value += o.totalAmount;
      });
    } else {
      const idx = new Map<string, number>();
      const cursor = new Date(range.from);
      while (cursor <= range.to) {
        idx.set(dateKey(cursor), buckets.length);
        buckets.push({
          label: `${String(cursor.getDate()).padStart(2, "0")}/${String(cursor.getMonth() + 1).padStart(2, "0")}`,
          value: 0,
        });
        cursor.setDate(cursor.getDate() + 1);
      }
      paid.forEach((o) => {
        const i = idx.get(dateKey(new Date(o.paidAt || o.createdAt)));
        if (i !== undefined) buckets[i].value += o.totalAmount;
      });
    }

    return {
      paid,
      revenue,
      totalCost,
      platformFee,
      netProfit,
      count: paid.length,
      avg: paid.length ? Math.round(revenue / paid.length) : 0,
      itemsSold,
      discount,
      tax,
      service,
      cancelled,
      unpaid,
      byPayment: Array.from(byPayment.entries()).sort((a, b) => b[1].amount - a[1].amount),
      bySource,
      byType,
      byChannel: Array.from(byChannel.entries()).sort((a, b) => b[1].amount - a[1].amount),
      hasDeliveryOrders:
        (byChannel.get("GOFOOD")?.count || 0) +
          (byChannel.get("GRABFOOD")?.count || 0) +
          (byChannel.get("SHOPEEFOOD")?.count || 0) >
        0,
      topProducts: Array.from(products.entries())
        .sort((a, b) => b[1].qty - a[1].qty)
        .slice(0, 10),
      buckets,
      maxBucket: Math.max(1, ...buckets.map((b) => b.value)),
    };
  }, [orders, range]);

  function exportCsv() {
    const header = [
      "Kode", "Tanggal", "Sumber", "Channel", "No. Order Ojol", "Jenis", "Meja", "Pelanggan", "Kasir", "Item",
      "Subtotal", "Modal (HPP)", "Diskon", "Komisi Platform", "Laba Bersih", "Service", "Pajak", "Kode Unik", "Total", "Pembayaran", "Status",
    ];
    const rows = orders.map((o) => {
      const sub = orderSubtotal(o);
      const cost = o.items.reduce((a, i) => a + (i.costPrice || 0) * i.quantity, 0);
      const fee = o.platformFee || 0;
      const profit = Math.max(0, sub - o.discountAmount - cost - fee);
      const ch = isOnlineDeliveryChannel(o.channel) ? CHANNEL_META[o.channel].shortLabel : "Direct";
      return [
        o.orderCode,
        new Date(o.createdAt).toLocaleString("id-ID"),
        o.source,
        ch,
        o.externalOrderId || "",
        o.orderType === "TAKEAWAY" ? "Bawa Pulang" : "Makan di Tempat",
        o.tableNumber,
        o.customerName,
        o.cashierName,
        o.items.map((i) => `${i.quantity}x ${i.productName}`).join("; "),
        sub,
        cost,
        o.discountAmount,
        fee,
        profit,
        o.serviceAmount,
        o.taxAmount,
        o.uniqueCode,
        o.totalAmount,
        PAYMENT_LABELS[o.paymentMethod] || o.paymentMethod,
        o.status,
      ];
    });
    const csv = "\uFEFF" + [header, ...rows].map((r) => r.map(csvEscape).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-${card.slug}-${dateKey(range.from)}_${dateKey(range.to)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function printRecap() {
    const rows: SummaryRow[] = [
      { label: "Omzet", value: rp(stats.revenue), bold: true },
      { label: "Total Modal (HPP)", value: rp(stats.totalCost) },
      ...(stats.platformFee > 0
        ? [{ label: "Potongan Komisi Ojol", value: `-${rp(stats.platformFee)}` }]
        : []),
      { label: "Estimasi Laba Bersih", value: rp(stats.netProfit), bold: true },
      { label: "Jumlah Transaksi", value: String(stats.count) },
      { label: "Rata-rata / Transaksi", value: rp(stats.avg) },
      { label: "Item Terjual", value: String(stats.itemsSold) },
      { label: "Diskon Diberikan", value: rp(stats.discount) },
      { label: "Service Charge", value: rp(stats.service) },
      { label: "Pajak", value: rp(stats.tax) },
      { label: "Pesanan Batal", value: String(stats.cancelled) },
      { label: "PEMBAYARAN", header: true },
      ...stats.byPayment.map(([m, v]) => ({
        label: `${PAYMENT_LABELS[m] || m} (${v.count}x)`,
        value: rp(v.amount),
      })),
      { label: "MENU TERLARIS", header: true },
      ...stats.topProducts.slice(0, 8).map(([name, v]) => ({
        label: `${v.qty}x ${name}`,
        value: rp(v.revenue),
      })),
    ];
    printSummary(card, "REKAP PENJUALAN", `${range.label} • ${range.from.toLocaleDateString("id-ID")}`, rows);
  }

  const kpis = [
    { label: "Omzet", value: rp(stats.revenue), tone: "bg-emerald-600 text-white" },
    { label: "Laba Bersih (HPP)", value: rp(stats.netProfit), tone: "bg-indigo-600 text-white" },
    { label: "Transaksi", value: String(stats.count), tone: "bg-white text-slate-900" },
    { label: "Rata-rata", value: rp(stats.avg), tone: "bg-white text-slate-900" },
    { label: "Item Terjual", value: String(stats.itemsSold), tone: "bg-white text-slate-900" },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-4">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap rounded-xl bg-white p-0.5 text-xs font-bold shadow-xs ring-1 ring-slate-200">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRangeKey(r.key)}
                className={`rounded-lg px-3 py-2 ${rangeKey === r.key ? "bg-slate-900 text-white" : "text-slate-600"}`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex gap-1.5">
            <button type="button" onClick={load} className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 hover:bg-slate-50">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button type="button" onClick={printRecap} disabled={loading} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
              <Printer className="h-4 w-4" /> Cetak Rekap
            </button>
            <button type="button" onClick={exportCsv} disabled={orders.length === 0} className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50">
              <Download className="h-4 w-4" /> Ekspor CSV
            </button>
          </div>
        </div>

        {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        {loading && orders.length === 0 ? (
          <div className="flex items-center justify-center py-20 text-sm text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Memuat laporan...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {kpis.map((k) => (
                <div key={k.label} className={`rounded-2xl border border-slate-200 p-4 shadow-xs ${k.tone}`}>
                  <div className="text-[11px] font-semibold uppercase tracking-wide opacity-75">{k.label}</div>
                  <div className="mt-1 text-lg font-extrabold sm:text-xl">{k.value}</div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="mb-3 flex items-center gap-2 text-sm font-extrabold">
                <TrendingUp className="h-4 w-4 text-emerald-600" />
                Grafik Omzet {range.to.getTime() - range.from.getTime() <= 86400000 * 1.5 ? "per Jam" : "per Hari"}
              </div>
              <div className="flex h-40 items-end gap-1">
                {stats.buckets.map((b, i) => (
                  <div key={i} className="group flex h-full flex-1 flex-col items-center justify-end">
                    <div
                      title={`${b.label}: ${rp(b.value)}`}
                      className="w-full rounded-t bg-emerald-500 transition group-hover:bg-emerald-600"
                      style={{ height: `${Math.max(b.value > 0 ? 4 : 0, (b.value / stats.maxBucket) * 100)}%` }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-1 flex gap-1">
                {stats.buckets.map((b, i) => (
                  <div key={i} className="flex-1 truncate text-center text-[9px] text-slate-400">
                    {stats.buckets.length > 15 && i % 2 === 1 ? "" : b.label}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-3 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="mb-2 text-sm font-extrabold">Metode Pembayaran</div>
                {stats.byPayment.length === 0 ? (
                  <p className="text-xs text-slate-400">Belum ada transaksi.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {stats.byPayment.map(([m, v]) => (
                      <li key={m}>
                        <div className="flex justify-between text-xs">
                          <span className="font-bold">{PAYMENT_LABELS[m] || m} <span className="font-normal text-slate-400">({v.count}x)</span></span>
                          <span className="font-extrabold">{rp(v.amount)}</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full rounded-full bg-blue-500" style={{ width: `${stats.revenue ? (v.amount / stats.revenue) * 100 : 0}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="mb-2 text-sm font-extrabold">Ringkasan Lainnya</div>
                <dl className="space-y-1.5 text-xs">
                  {[
                    ["Pesanan Online", `${stats.bySource.get("ONLINE")?.count || 0}x • ${rp(stats.bySource.get("ONLINE")?.amount || 0)}`],
                    ["Pesanan Kasir (POS)", `${stats.bySource.get("POS")?.count || 0}x • ${rp(stats.bySource.get("POS")?.amount || 0)}`],
                    ["Pesanan Ojol (Delivery)", `${stats.bySource.get("DELIVERY")?.count || 0}x • ${rp(stats.bySource.get("DELIVERY")?.amount || 0)}`],
                    ["Makan di Tempat", `${stats.byType.get("DINE_IN")?.count || 0}x`],
                    ["Bawa Pulang", `${stats.byType.get("TAKEAWAY")?.count || 0}x`],
                    ["Total Modal (HPP)", rp(stats.totalCost)],
                    ...(stats.platformFee > 0 ? [["Komisi Platform Ojol", `-${rp(stats.platformFee)}`]] : []),
                    ["Laba Bersih", rp(stats.netProfit)],
                    ["Total Diskon", rp(stats.discount)],
                    ["Total Service", rp(stats.service)],
                    ["Total Pajak", rp(stats.tax)],
                    ["Dibatalkan", String(stats.cancelled)],
                    ["Belum Dibayar", String(stats.unpaid)],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-slate-50 pb-1">
                      <dt className="text-slate-500">{k}</dt>
                      <dd className="font-bold">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="mb-2 text-sm font-extrabold">Menu Terlaris</div>
                {stats.topProducts.length === 0 ? (
                  <p className="text-xs text-slate-400">Belum ada penjualan.</p>
                ) : (
                  <ol className="space-y-1.5">
                    {stats.topProducts.map(([name, v], i) => (
                      <li key={name} className="flex items-center gap-2 text-xs">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[10px] font-extrabold text-white">{i + 1}</span>
                        <span className="min-w-0 flex-1 truncate font-semibold">{name}</span>
                        <span className="font-bold text-slate-500">{v.qty}x</span>
                        <span className="w-20 text-right font-extrabold">{rp(v.revenue)}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
            {stats.hasDeliveryOrders && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Ringkasan per Channel &amp; Komisi Ojol
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Komisi platform otomatis dipotong dari estimasi Laba Bersih dan tidak masuk hitungan laci tunai.
                    </p>
                  </div>
                  <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold tabular-nums text-amber-800">
                    Total Komisi: -{rp(stats.platformFee)}
                  </span>
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-bold text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Channel</th>
                        <th className="px-3 py-2 text-right">Order</th>
                        <th className="px-3 py-2 text-right">Omzet Bruto</th>
                        <th className="px-3 py-2 text-right">Komisi Platform</th>
                        <th className="px-3 py-2 text-right">Terima Bersih</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 tabular-nums">
                      {stats.byChannel.map(([ch, v]) => (
                        <tr key={ch} className="hover:bg-slate-50/60">
                          <td className="px-3 py-2 font-bold text-slate-900">
                            <span className="inline-flex items-center gap-1.5">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: CHANNEL_META[ch].dotColor }}
                              />
                              {CHANNEL_META[ch].label}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-right font-semibold">{v.count}x</td>
                          <td className="px-3 py-2 text-right font-bold">{rp(v.amount)}</td>
                          <td className="px-3 py-2 text-right font-semibold text-amber-700">
                            {v.fee > 0 ? `-${rp(v.fee)}` : "Rp 0"}
                          </td>
                          <td className="px-3 py-2 text-right font-extrabold text-emerald-700">
                            {rp(Math.max(0, v.amount - v.fee))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TUTUP SHIFT KASIR (CASH DRAWER CLOSING) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Tutup Shift Kasir (Rekonsiliasi Laci Uang)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Catat modal awal laci, cocokkan kas fisik saat tutup shift, dan kirim laporan otomatis ke email Owner.
                    </p>
                  </div>
                </div>
                {activeShift ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                    <Clock className="h-3.5 w-3.5" /> Shift Aktif • {activeShift.cashierName}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                    Belum Ada Shift Aktif
                  </span>
                )}
              </div>

              {shiftToast && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {shiftToast}
                </div>
              )}
              {shiftError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  {shiftError}
                </div>
              )}

              {shiftLoading && !activeShift && shiftHistory.length === 0 ? (
                <div className="flex items-center gap-2 py-6 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Memuat data shift kasir...
                </div>
              ) : !activeShift ? (
                <form
                  onSubmit={handleOpenShift}
                  className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-3 sm:items-end"
                >
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-700">
                      Modal Awal Laci (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={openingCashInput}
                      onChange={(e) => setOpeningCashInput(e.target.value)}
                      placeholder="200000"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-700">
                      Nama Kasir (Opsional)
                    </label>
                    <input
                      type="text"
                      value={cashierNameInput}
                      onChange={(e) => setCashierNameInput(e.target.value)}
                      placeholder="Kosongkan untuk nama akun aktif"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={shiftBusy}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {shiftBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                    Buka Shift Kasir
                  </button>
                </form>
              ) : (
                <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5">
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    <div className="rounded-xl bg-white p-2.5 ring-1 ring-slate-200">
                      <div className="text-[10px] font-semibold text-slate-500">Modal Awal</div>
                      <div className="text-sm font-extrabold text-slate-900">{rp(activeShift.openingCash)}</div>
                    </div>
                    <div className="rounded-xl bg-white p-2.5 ring-1 ring-slate-200">
                      <div className="text-[10px] font-semibold text-slate-500">Penjualan Tunai</div>
                      <div className="text-sm font-extrabold text-emerald-700">{rp(activeShift.cashSales)}</div>
                    </div>
                    <div className="rounded-xl bg-white p-2.5 ring-1 ring-slate-200">
                      <div className="text-[10px] font-semibold text-slate-500">Non-Tunai (QRIS/Tf)</div>
                      <div className="text-sm font-extrabold text-blue-700">{rp(activeShift.nonCashSales)}</div>
                    </div>
                    <div className="rounded-xl bg-indigo-600 p-2.5 text-white">
                      <div className="text-[10px] font-semibold text-indigo-100">Kas Seharusnya</div>
                      <div className="text-sm font-extrabold">{rp(activeShift.expectedCash)}</div>
                    </div>
                    <div className="rounded-xl bg-white p-2.5 ring-1 ring-slate-200">
                      <div className="text-[10px] font-semibold text-slate-500">Laba Shift ({activeShift.orderCount} trx)</div>
                      <div className="text-sm font-extrabold text-indigo-700">{rp(activeShift.totalProfit)}</div>
                    </div>
                  </div>

                  <form onSubmit={handleCloseShiftSubmit} className="grid gap-3 pt-1 sm:grid-cols-3 sm:items-end">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-700">
                        Hitung Uang Tunai Fisik di Laci (Rp) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={closingCashInput}
                        onChange={(e) => setClosingCashInput(e.target.value)}
                        placeholder={String(activeShift.expectedCash)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-700">
                        Catatan Shift (Opsional)
                      </label>
                      <input
                        type="text"
                        value={closingNotesInput}
                        onChange={(e) => setClosingNotesInput(e.target.value)}
                        placeholder="Contoh: Beli es batu Rp 10.000 dari laci"
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={shiftBusy || closingCashInput.trim() === ""}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs hover:bg-slate-800 disabled:opacity-50"
                    >
                      {shiftBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <Mail className="h-3.5 w-3.5" />
                        </>
                      )}
                      Tutup Shift &amp; Email Owner
                    </button>
                  </form>
                </div>
              )}

              {shiftHistory.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-extrabold text-slate-700">Riwayat Tutup Shift Terbaru</div>
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-[11px] font-bold text-slate-500">
                        <tr>
                          <th className="px-3 py-2">Kasir</th>
                          <th className="px-3 py-2">Waktu</th>
                          <th className="px-3 py-2 text-right">Omzet</th>
                          <th className="px-3 py-2 text-right">Laba</th>
                          <th className="px-3 py-2 text-right">Kas Sistem</th>
                          <th className="px-3 py-2 text-right">Kas Fisik</th>
                          <th className="px-3 py-2 text-right">Selisih</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {shiftHistory.map((sh) => {
                          const v = sh.variance ?? 0;
                          return (
                            <tr key={sh.id} className="hover:bg-slate-50/60">
                              <td className="px-3 py-2 font-bold text-slate-900">
                                {sh.cashierName}
                                {sh.notes && (
                                  <div className="text-[10px] font-normal text-slate-500">{sh.notes}</div>
                                )}
                              </td>
                              <td className="px-3 py-2 text-[11px] text-slate-600">
                                {new Date(sh.openedAt).toLocaleString("id-ID", {
                                  day: "2-digit",
                                  month: "short",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                                {sh.closedAt
                                  ? ` – ${new Date(sh.closedAt).toLocaleTimeString("id-ID", {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}`
                                  : ""}
                              </td>
                              <td className="px-3 py-2 text-right font-bold">{rp(sh.totalSales)}</td>
                              <td className="px-3 py-2 text-right font-bold text-indigo-700">
                                {rp(sh.totalProfit)}
                              </td>
                              <td className="px-3 py-2 text-right">{rp(sh.expectedCash)}</td>
                              <td className="px-3 py-2 text-right font-bold">
                                {rp(sh.closingCash ?? 0)}
                              </td>
                              <td className="px-3 py-2 text-right">
                                <span
                                  className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                    v === 0
                                      ? "bg-emerald-100 text-emerald-800"
                                      : v > 0
                                      ? "bg-blue-100 text-blue-800"
                                      : "bg-red-100 text-red-700"
                                  }`}
                                >
                                  {v === 0 ? "Pas" : v > 0 ? `+${rp(v)}` : `-${rp(Math.abs(v))}`}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
      {confirmModalElement}
    </div>
  );
}
