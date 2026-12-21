"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCircle2,
  ChefHat,
  Clock,
  FileText,
  Loader2,
  Maximize2,
  RefreshCw,
  ShoppingBag,
  Utensils,
  Volume2,
  VolumeX,
  ArrowLeft,
} from "lucide-react";
import { playBeep, type PosOrder } from "@/lib/pos";
import { CHANNEL_META, isOnlineDeliveryChannel } from "@/lib/delivery";

export default function KdsBoard({
  cardId,
  businessName,
  logoUrl,
}: {
  cardId: string;
  businessName: string;
  logoUrl: string;
}) {
  const [orders, setOrders] = useState<PosOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [muted, setMuted] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const seenIdsRef = useRef<Set<string>>(new Set());
  const firstLoadRef = useRef(true);

  const load = useCallback(async () => {
    try {
      const from = new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString();
      const res = await fetch(
        `/api/owner/cards/${cardId}/orders?from=${encodeURIComponent(from)}&take=100`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = await res.json();
      const list = (data.orders as PosOrder[]).filter(
        (o) => o.status === "CONFIRMED" || o.status === "PREPARING"
      );

      if (!firstLoadRef.current) {
        const hasNew = list.some((o) => !seenIdsRef.current.has(o.id));
        if (hasNew && !muted) playBeep();
      }
      seenIdsRef.current = new Set(list.map((o) => o.id));
      firstLoadRef.current = false;
      setOrders(list.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt)));
    } finally {
      setLoading(false);
    }
  }, [cardId, muted]);

  useEffect(() => {
    load();
    const poll = setInterval(load, 5000);
    const tick = setInterval(() => setNow(Date.now()), 15000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [load]);

  async function advanceOrder(order: PosOrder, nextStatus: "PREPARING" | "READY") {
    setBusyId(order.id);
    try {
      const res = await fetch(`/api/owner/cards/${cardId}/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) await load();
    } finally {
      setBusyId(null);
    }
  }

  function toggleFullscreen() {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  const queued = orders.filter((o) => o.status === "CONFIRMED");
  const cooking = orders.filter((o) => o.status === "PREPARING");

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-white">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-3">
        <div className="flex items-center gap-3">
          {logoUrl ? (
            <img src={logoUrl} alt="" className="h-9 w-9 rounded-xl bg-white object-cover" />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
              <ChefHat className="h-5 w-5" />
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-extrabold tracking-tight sm:text-lg">
                Layar Dapur (KDS) — {businessName || "TapTic"}
              </h1>
              <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                {orders.length} Aktif
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Auto-refresh tiap 5 detik • Ketuk tombol untuk ubah status pesanan
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${
              muted
                ? "bg-slate-800 text-slate-400"
                : "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40"
            }`}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            {muted ? "Suara Mati" : "Suara Aktif"}
          </button>
          <button
            type="button"
            onClick={load}
            className="rounded-xl bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
            title="Segarkan"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded-xl bg-slate-800 p-2 text-slate-300 hover:bg-slate-700"
            title="Layar Penuh"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
          <Link
            href={`/pos/${cardId}`}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Kasir
          </Link>
        </div>
      </header>

      <main className="flex-1 p-4">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-sm text-slate-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Memuat antrean dapur...
          </div>
        ) : orders.length === 0 ? (
          <div className="flex h-[65vh] flex-col items-center justify-center text-center">
            <ChefHat className="h-16 w-16 text-slate-700" />
            <h2 className="mt-4 text-xl font-extrabold text-slate-300">
              Semua Pesanan Sudah Beres!
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Pesanan baru yang sudah dikonfirmasi akan muncul otomatis di layar ini.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Column 1: Antrean Baru */}
            <section className="space-y-3">
              <div className="flex items-center justify-between rounded-2xl bg-amber-500/15 px-4 py-2.5 ring-1 ring-amber-500/30">
                <span className="flex items-center gap-2 text-sm font-extrabold text-amber-300">
                  <Bell className="h-4 w-4" /> ANTREAN MASUK
                </span>
                <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-extrabold text-slate-950">
                  {queued.length}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {queued.map((o) => {
                  const mins = Math.max(0, Math.floor((now - +new Date(o.createdAt)) / 60000));
                  const timerTone =
                    mins >= 20
                      ? "bg-red-500 text-white"
                      : mins >= 10
                      ? "bg-amber-400 text-slate-950"
                      : "bg-slate-800 text-slate-200";
                  return (
                    <div
                      key={o.id}
                      className="flex flex-col rounded-2xl border-2 border-amber-500/40 bg-slate-900 p-4 shadow-lg"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono text-lg font-black text-white">
                            {o.orderCode}
                          </div>
                          <div className="text-xs font-semibold text-slate-300">
                            {o.customerName}
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-extrabold ${timerTone}`}
                        >
                          <Clock className="h-3.5 w-3.5" /> {mins}m
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {isOnlineDeliveryChannel(o.channel) ? (
                          <span
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-extrabold text-white"
                            style={{ backgroundColor: CHANNEL_META[o.channel].dotColor }}
                          >
                            {CHANNEL_META[o.channel].shortLabel}
                            {o.externalOrderId ? ` • ${o.externalOrderId}` : ""}
                          </span>
                        ) : o.tableNumber ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-500 px-2.5 py-1 text-xs font-extrabold text-white">
                            <Utensils className="h-3.5 w-3.5" /> Meja {o.tableNumber}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-200">
                            <ShoppingBag className="h-3.5 w-3.5" />
                            {o.orderType === "TAKEAWAY" ? "Bawa Pulang" : "Dine-In"}
                          </span>
                        )}
                      </div>

                      <ul className="mt-3 flex-1 space-y-2 rounded-xl bg-slate-950/70 p-3">
                        {o.items.map((it) => (
                          <li key={it.id} className="flex items-start gap-2.5 text-base">
                            <span className="min-w-9 rounded-lg bg-amber-500 px-2 py-0.5 text-center font-black text-slate-950">
                              {it.quantity}x
                            </span>
                            <span className="font-bold leading-snug text-white">
                              {it.productName}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {o.notes && (
                        <div className="mt-2.5 flex items-start gap-1.5 rounded-xl bg-amber-400/20 px-3 py-2 text-xs font-bold text-amber-200 ring-1 ring-amber-400/40">
                          <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{o.notes}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={busyId === o.id}
                        onClick={() => advanceOrder(o, "PREPARING")}
                        className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 text-sm font-black text-white shadow-md hover:bg-blue-500 disabled:opacity-50"
                      >
                        {busyId === o.id ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                          <ChefHat className="h-5 w-5" />
                        )}
                        MULAI MASAK / BUAT
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Column 2: Sedang Dimasak */}
            <section className="space-y-3">
              <div className="flex items-center justify-between rounded-2xl bg-blue-500/15 px-4 py-2.5 ring-1 ring-blue-500/30">
                <span className="flex items-center gap-2 text-sm font-extrabold text-blue-300">
                  <ChefHat className="h-4 w-4" /> SEDANG DIMASAK / DIRACIK
                </span>
                <span className="rounded-full bg-blue-500 px-2.5 py-0.5 text-xs font-extrabold text-white">
                  {cooking.length}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {cooking.map((o) => {
                  const mins = Math.max(0, Math.floor((now - +new Date(o.createdAt)) / 60000));
                  const timerTone =
                    mins >= 20
                      ? "bg-red-500 text-white"
                      : mins >= 10
                      ? "bg-amber-400 text-slate-950"
                      : "bg-slate-800 text-slate-200";
                  return (
                    <div
                      key={o.id}
                      className="flex flex-col rounded-2xl border-2 border-blue-500/40 bg-slate-900 p-4 shadow-lg"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono text-lg font-black text-white">
                            {o.orderCode}
                          </div>
                          <div className="text-xs font-semibold text-slate-300">
                            {o.customerName}
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-extrabold ${timerTone}`}
                        >
                          <Clock className="h-3.5 w-3.5" /> {mins}m
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {isOnlineDeliveryChannel(o.channel) ? (
                          <span
                            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-extrabold text-white"
                            style={{ backgroundColor: CHANNEL_META[o.channel].dotColor }}
                          >
                            {CHANNEL_META[o.channel].shortLabel}
                            {o.externalOrderId ? ` • ${o.externalOrderId}` : ""}
                          </span>
                        ) : o.tableNumber ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-500 px-2.5 py-1 text-xs font-extrabold text-white">
                            <Utensils className="h-3.5 w-3.5" /> Meja {o.tableNumber}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-200">
                            <ShoppingBag className="h-3.5 w-3.5" />
                            {o.orderType === "TAKEAWAY" ? "Bawa Pulang" : "Dine-In"}
                          </span>
                        )}
                      </div>

                      <ul className="mt-3 flex-1 space-y-2 rounded-xl bg-slate-950/70 p-3">
                        {o.items.map((it) => (
                          <li key={it.id} className="flex items-start gap-2.5 text-base">
                            <span className="min-w-9 rounded-lg bg-blue-500 px-2 py-0.5 text-center font-black text-white">
                              {it.quantity}x
                            </span>
                            <span className="font-bold leading-snug text-white">
                              {it.productName}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {o.notes && (
                        <div className="mt-2.5 flex items-start gap-1.5 rounded-xl bg-amber-400/20 px-3 py-2 text-xs font-bold text-amber-200 ring-1 ring-amber-400/40">
                          <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>{o.notes}</span>
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={busyId === o.id}
                        onClick={() => advanceOrder(o, "READY")}
                        className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-black text-white shadow-md hover:bg-emerald-500 disabled:opacity-50"
                      >
                        {busyId === o.id ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-5 w-5" />
                        )}
                        SIAP DISAJIKAN
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
