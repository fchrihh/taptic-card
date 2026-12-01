"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Loader2, Printer, RefreshCw, TrendingUp } from "lucide-react";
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
  const [rangeKey, setRangeKey] = useState<RangeKey>("today");
  const [orders, setOrders] = useState<PosOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const range = useMemo(() => computeRange(rangeKey), [rangeKey]);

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
    if (active) load();
  }, [active, load]);

  const stats = useMemo(() => {
    const paid = orders.filter((o) => isRevenueStatus(o.status));
    const revenue = paid.reduce((s, o) => s + o.totalAmount, 0);
    const itemsSold = paid.reduce((s, o) => s + o.items.reduce((a, i) => a + i.quantity, 0), 0);
    const discount = paid.reduce((s, o) => s + o.discountAmount, 0);
    const tax = paid.reduce((s, o) => s + o.taxAmount, 0);
    const service = paid.reduce((s, o) => s + o.serviceAmount, 0);
    const cancelled = orders.filter((o) => o.status === "CANCELLED").length;
    const unpaid = orders.filter((o) => o.status === "PENDING_PAYMENT").length;

    const byPayment = new Map<string, { count: number; amount: number }>();
    const bySource = new Map<string, { count: number; amount: number }>();
    const byType = new Map<string, { count: number; amount: number }>();
    const products = new Map<string, { qty: number; revenue: number }>();

    paid.forEach((o) => {
      const add = (m: Map<string, { count: number; amount: number }>, k: string) => {
        const cur = m.get(k) || { count: 0, amount: 0 };
        m.set(k, { count: cur.count + 1, amount: cur.amount + o.totalAmount });
      };
      add(byPayment, o.paymentMethod);
      add(bySource, o.source);
      add(byType, o.orderType);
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
      topProducts: Array.from(products.entries())
        .sort((a, b) => b[1].qty - a[1].qty)
        .slice(0, 10),
      buckets,
      maxBucket: Math.max(1, ...buckets.map((b) => b.value)),
    };
  }, [orders, range]);

  function exportCsv() {
    const header = [
      "Kode", "Tanggal", "Sumber", "Jenis", "Meja", "Pelanggan", "Kasir", "Item",
      "Subtotal", "Diskon", "Service", "Pajak", "Kode Unik", "Total", "Pembayaran", "Status",
    ];
    const rows = orders.map((o) => [
      o.orderCode,
      new Date(o.createdAt).toLocaleString("id-ID"),
      o.source,
      o.orderType === "TAKEAWAY" ? "Bawa Pulang" : "Makan di Tempat",
      o.tableNumber,
      o.customerName,
      o.cashierName,
      o.items.map((i) => `${i.quantity}x ${i.productName}`).join("; "),
      orderSubtotal(o),
      o.discountAmount,
      o.serviceAmount,
      o.taxAmount,
      o.uniqueCode,
      o.totalAmount,
      PAYMENT_LABELS[o.paymentMethod] || o.paymentMethod,
      o.status,
    ]);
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
    { label: "Transaksi", value: String(stats.count), tone: "bg-white text-slate-900" },
    { label: "Rata-rata / Transaksi", value: rp(stats.avg), tone: "bg-white text-slate-900" },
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
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {kpis.map((k) => (
                <div key={k.label} className={`rounded-2xl border border-slate-200 p-4 shadow-xs ${k.tone}`}>
                  <div className="text-[11px] font-semibold uppercase tracking-wide opacity-70">{k.label}</div>
                  <div className="mt-1 text-xl font-extrabold sm:text-2xl">{k.value}</div>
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
                    ["Makan di Tempat", `${stats.byType.get("DINE_IN")?.count || 0}x`],
                    ["Bawa Pulang", `${stats.byType.get("TAKEAWAY")?.count || 0}x`],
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
          </>
        )}
      </div>
    </div>
  );
}
