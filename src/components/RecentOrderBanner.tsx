"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bell, CheckCircle2, ChefHat, Clock, Receipt, X } from "lucide-react";
import {
  getRecentOrdersForSlug,
  removeRecentOrder,
  type RecentOrderEntry,
} from "@/lib/recent-orders";
import { formatRupiah } from "@/lib/utils";

const STATUS_BADGE: Record<string, { label: string; color: string }> = {
  PENDING_PAYMENT: { label: "Menunggu Konfirmasi", color: "bg-amber-100 text-amber-800" },
  CONFIRMED: { label: "Dikonfirmasi", color: "bg-blue-100 text-blue-800" },
  PREPARING: { label: "Sedang Diproses", color: "bg-indigo-100 text-indigo-800" },
  READY: { label: "Siap Disajikan!", color: "bg-emerald-100 text-emerald-800" },
};

export default function RecentOrderBanner({
  slug,
  className = "",
}: {
  slug: string;
  className?: string;
}) {
  const [recent, setRecent] = useState<RecentOrderEntry | null>(null);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);

  useEffect(() => {
    const list = getRecentOrdersForSlug(slug);
    if (list.length === 0) return;
    const latest = list[0];
    setRecent(latest);

    let cancelled = false;
    fetch(`/api/orders/${encodeURIComponent(latest.orderCode)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.order) return;
        const st = String(data.order.status || "");
        if (st === "COMPLETED" || st === "CANCELLED") {
          removeRecentOrder(latest.orderCode);
          setRecent(null);
        } else {
          setLiveStatus(st);
        }
      })
      .catch(() => {
        // Keep banner visible using cached local data
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (!recent) return null;

  const badge = liveStatus ? STATUS_BADGE[liveStatus] : STATUS_BADGE.PENDING_PAYMENT;

  return (
    <div
      className={`rounded-2xl border border-blue-200 bg-blue-50/95 p-3 shadow-sm backdrop-blur-xs ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <Link
          href={`/order/${recent.orderCode}`}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
            {liveStatus === "READY" ? (
              <Bell className="h-4 w-4 animate-bounce" />
            ) : liveStatus === "PREPARING" ? (
              <ChefHat className="h-4 w-4" />
            ) : liveStatus === "CONFIRMED" ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Clock className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900">
                <Receipt className="h-3.5 w-3.5 text-blue-600" />
                Pesanan Anda ({recent.orderCode})
              </span>
              {badge && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.color}`}
                >
                  {badge.label}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-blue-700">
              <span>{formatRupiah(recent.totalAmount)} • Klik untuk pantau status / QRIS</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => {
            removeRecentOrder(recent.orderCode);
            setRecent(null);
          }}
          title="Tutup notifikasi pesanan"
          className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-blue-100 hover:text-slate-600"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
