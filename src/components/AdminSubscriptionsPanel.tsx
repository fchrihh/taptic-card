"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  CreditCard,
  Loader2,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { formatRupiah } from "@/lib/utils";

interface SubData {
  summary: {
    totalRevenue: number;
    totalPaidCount: number;
    monthRevenue: number;
    monthPaidCount: number;
    expiringCount: number;
  };
  payments: {
    id: string;
    orderId: string;
    targetPlan: string;
    billingCycle: string;
    amount: number;
    promoCode: string;
    discountAmount: number;
    status: string;
    paymentType: string;
    paidAt: string | null;
    createdAt: string;
    cardSlug: string;
    businessName: string;
    ownerName: string;
    ownerEmail: string;
  }[];
  expiringCards: {
    id: string;
    slug: string;
    businessName: string;
    plan: string;
    planExpiresAt: string | null;
    ownerName: string;
    ownerEmail: string;
    ownerPhone: string;
  }[];
  vouchers: {
    id: string;
    code: string;
    description: string;
    discountType: string;
    discountValue: number;
    maxUses: number | null;
    usedCount: number;
    isActive: boolean;
    expiresAt: string | null;
    createdAt: string;
  }[];
}

export default function AdminSubscriptionsPanel({ adminName }: { adminName: string }) {
  const [data, setData] = useState<SubData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"transactions" | "expiring" | "vouchers">("transactions");

  // New voucher form
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "NOMINAL">("PERCENT");
  const [discountValue, setDiscountValue] = useState("20");
  const [maxUses, setMaxUses] = useState("");
  const [creating, setCreating] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/subscriptions", { cache: "no-store" });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreateVoucher(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/vouchers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          description: description.trim(),
          discountType,
          discountValue: Number(discountValue) || 0,
          maxUses: maxUses.trim() ? Number(maxUses) : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMsg(json.error || "Gagal membuat kode promo");
        return;
      }
      setCode("");
      setDescription("");
      setDiscountValue("20");
      setMaxUses("");
      setMsg(`Kode promo ${json.voucher.code} berhasil dibuat!`);
      await load();
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleVoucher(id: string, isActive: boolean) {
    await fetch("/api/admin/vouchers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive: !isActive }),
    });
    await load();
  }

  async function handleDeleteVoucher(id: string) {
    await fetch(`/api/admin/vouchers?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await load();
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Panel Kartu
            </Link>
            <div>
              <h1 className="text-sm font-extrabold text-slate-900 sm:text-base">
                Omzet Langganan &amp; Kode Promo
              </h1>
              <p className="text-[11px] text-slate-500">Admin: {adminName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6 sm:px-6">
        {loading && !data ? (
          <div className="flex items-center justify-center py-20 text-sm text-slate-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Memuat data keuangan...
          </div>
        ) : data ? (
          <>
            {/* KPI Cards */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                  <TrendingUp className="h-4 w-4" /> Omzet Bulan Ini
                </div>
                <div className="mt-1.5 text-2xl font-black text-emerald-950">
                  {formatRupiah(data.summary.monthRevenue)}
                </div>
                <div className="mt-0.5 text-[11px] text-emerald-800/80">
                  {data.summary.monthPaidCount} transaksi lunas bulan ini
                </div>
              </div>
              <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-700">
                  <CreditCard className="h-4 w-4" /> Total Omzet Midtrans
                </div>
                <div className="mt-1.5 text-2xl font-black text-blue-950">
                  {formatRupiah(data.summary.totalRevenue)}
                </div>
                <div className="mt-0.5 text-[11px] text-blue-800/80">
                  {data.summary.totalPaidCount} transaksi lunas total
                </div>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                  <CalendarClock className="h-4 w-4" /> Kartu Habis ≤ 7 Hari
                </div>
                <div className="mt-1.5 text-2xl font-black text-amber-950">
                  {data.summary.expiringCount} Kartu
                </div>
                <div className="mt-0.5 text-[11px] text-amber-900/80">
                  Siap di-follow up untuk perpanjangan
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-2">
              {[
                { key: "transactions" as const, label: `Transaksi Midtrans (${data.payments.length})` },
                { key: "expiring" as const, label: `Habis ≤ 7 Hari (${data.expiringCards.length})` },
                { key: "vouchers" as const, label: `Kode Promo / Reseller (${data.vouchers.length})` },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                    tab === t.key
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab === "transactions" && (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Order ID &amp; Tanggal</th>
                      <th className="px-4 py-3">Usaha / Owner</th>
                      <th className="px-4 py-3">Paket</th>
                      <th className="px-4 py-3">Nominal</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.payments.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                          Belum ada transaksi Midtrans.
                        </td>
                      </tr>
                    ) : (
                      data.payments.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3">
                            <div className="font-mono font-bold text-slate-900">{p.orderId}</div>
                            <div className="text-[11px] text-slate-500">
                              {new Date(p.createdAt).toLocaleString("id-ID")}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">{p.businessName}</div>
                            <div className="text-[11px] text-slate-500">
                              {p.ownerName} • {p.ownerEmail}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-bold text-slate-800">
                              {p.targetPlan} ({p.billingCycle === "YEARLY" ? "1 Thn" : "1 Bln"})
                            </span>
                            {p.promoCode && (
                              <div className="text-[10px] font-bold text-emerald-700">
                                Promo: {p.promoCode} (-{formatRupiah(p.discountAmount)})
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 font-extrabold text-slate-900">
                            {formatRupiah(p.amount)}
                            {p.paymentType && (
                              <div className="text-[10px] font-normal uppercase text-slate-500">
                                {p.paymentType.replace(/_/g, " ")}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                p.status === "PAID"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : p.status === "PENDING"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {p.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {tab === "expiring" && (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Usaha</th>
                      <th className="px-4 py-3">Owner</th>
                      <th className="px-4 py-3">Paket</th>
                      <th className="px-4 py-3">Berakhir</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.expiringCards.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-10 text-center text-slate-400">
                          Tidak ada kartu yang berakhir dalam 7 hari ke depan.
                        </td>
                      </tr>
                    ) : (
                      data.expiringCards.map((c) => (
                        <tr key={c.id}>
                          <td className="px-4 py-3 font-bold text-slate-900">
                            {c.businessName} <span className="font-mono text-slate-400">/c/{c.slug}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div>{c.ownerName}</div>
                            <div className="text-[11px] text-slate-500">
                              {c.ownerEmail} {c.ownerPhone ? `• ${c.ownerPhone}` : ""}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-bold">{c.plan}</td>
                          <td className="px-4 py-3 font-semibold text-amber-700">
                            {c.planExpiresAt
                              ? new Date(c.planExpiresAt).toLocaleDateString("id-ID", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "-"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {tab === "vouchers" && (
              <div className="grid gap-6 lg:grid-cols-3">
                <form
                  onSubmit={handleCreateVoucher}
                  className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
                    <Tag className="h-4 w-4 text-blue-600" /> Buat Kode Promo / Reseller
                  </h2>
                  {msg && (
                    <div className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800">
                      {msg}
                    </div>
                  )}
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">Kode Promo</label>
                    <input
                      type="text"
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="LAUNCH20"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs uppercase outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">Keterangan / Nama Reseller</label>
                    <input
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Promo Launching / Reseller Budi"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">Tipe Diskon</label>
                      <select
                        value={discountType}
                        onChange={(e) => setDiscountType(e.target.value as "PERCENT" | "NOMINAL")}
                        className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs outline-none"
                      >
                        <option value="PERCENT">Persen (%)</option>
                        <option value="NOMINAL">Nominal (Rp)</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-slate-600">
                        Nilai {discountType === "PERCENT" ? "(%)" : "(Rp)"}
                      </label>
                      <input
                        type="number"
                        required
                        min={1}
                        max={discountType === "PERCENT" ? 90 : 900000}
                        value={discountValue}
                        onChange={(e) => setDiscountValue(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Batas Pemakaian (kosongkan = unlimited)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={maxUses}
                      onChange={(e) => setMaxUses(e.target.value)}
                      placeholder="Unlimited"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={creating}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-xs font-extrabold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                    Simpan Kode Promo
                  </button>
                </form>

                <div className="space-y-2.5 lg:col-span-2">
                  {data.vouchers.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
                      Belum ada kode promo / reseller. Buat di sebelah kiri.
                    </div>
                  ) : (
                    data.vouchers.map((v) => (
                      <div
                        key={v.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-black text-slate-900">{v.code}</span>
                            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold text-indigo-800">
                              {v.discountType === "PERCENT"
                                ? `Diskon ${v.discountValue}%`
                                : `Potongan ${formatRupiah(v.discountValue)}`}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                v.isActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {v.isActive ? "Aktif" : "Nonaktif"}
                            </span>
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {v.description || "Promo Langganan"} • Dipakai{" "}
                            <strong>
                              {v.usedCount}
                              {v.maxUses ? ` / ${v.maxUses}` : ""}x
                            </strong>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleVoucher(v.id, v.isActive)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                          >
                            {v.isActive ? "Nonaktifkan" : "Aktifkan"}
                          </button>
                          <button
                            type="button"
                            aria-label="Hapus voucher"
                            onClick={() => handleDeleteVoucher(v.id)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}
