"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  CreditCard,
  Crown,
  Loader2,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { buildUpgradeWhatsAppUrl, type PlanTier } from "@/lib/plans";
import { formatRupiah } from "@/lib/utils";

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

interface SubPaymentItem {
  id: string;
  orderId: string;
  targetPlan: string;
  billingCycle: string;
  durationDays: number;
  amount: number;
  status: string;
  snapToken: string;
  snapRedirectUrl: string;
  paymentType: string;
  paidAt: string | null;
  createdAt: string;
}

const PLAN_DETAILS = {
  PRO: {
    name: "TapTic PRO",
    monthly: 49_000,
    yearly: 499_000,
    saveYearly: 89_000,
    accent: "amber",
    features: [
      "Unlimited Sosmed & Katalog Menu",
      "Website Builder (12 Template) + Custom Subdomain SEO",
      "Multi Wi-Fi (hingga 10 SSID), Jam Buka & QRIS Toko",
      "Kartu Stamp Member Digital & Analitik 5 Metrik",
      "Tema Premium, Custom Favicon & Hapus Watermark",
    ],
  },
  BUSINESS: {
    name: "TapTic BUSINESS",
    monthly: 99_000,
    yearly: 999_000,
    saveYearly: 189_000,
    accent: "indigo",
    features: [
      "Semua fitur PRO (Website Builder + Subdomain SEO)",
      "Self-Ordering QRIS Dinamis + Kode Unik + QR No. Meja",
      "Kasir POS Fullscreen + Open Bill + Split Bill + PIN Staff",
      "Layar Dapur (KDS), Layar TV Antrean & Auto-Stamp",
      "Tutup Shift Kasir (Auto Email) & Laba Bersih (HPP)",
    ],
  },
} as const;

function loadSnapScript(clientKey: string, isProduction: boolean): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if (window.snap) {
      resolve(true);
      return;
    }
    const existing = document.getElementById("midtrans-snap-script");
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.snap)), { once: true });
      setTimeout(() => resolve(Boolean(window.snap)), 2000);
      return;
    }
    const script = document.createElement("script");
    script.id = "midtrans-snap-script";
    script.src = isProduction
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";
    script.setAttribute("data-client-key", clientKey);
    script.async = true;
    script.onload = () => resolve(Boolean(window.snap));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function UpgradePlanModal({
  cardId,
  cardSlug,
  businessName,
  currentPlan,
  defaultTarget = "PRO",
  onClose,
  onPlanActivated,
}: {
  cardId: string;
  cardSlug: string;
  businessName: string;
  currentPlan: PlanTier;
  defaultTarget?: "PRO" | "BUSINESS";
  onClose: () => void;
  onPlanActivated: (plan: string, planExpiresAt: string | null) => void;
}) {
  const [targetPlan, setTargetPlan] = useState<"PRO" | "BUSINESS">(defaultTarget);
  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "YEARLY">("MONTHLY");
  const [promoCode, setPromoCode] = useState("");
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [clientKey, setClientKey] = useState("");
  const [isProduction, setIsProduction] = useState(false);
  const [payments, setPayments] = useState<SubPaymentItem[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [paying, setPaying] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [error, setError] = useState("");

  const fetchSubscriptionInfo = useCallback(
    async (syncOrderId?: string) => {
      if (syncOrderId) setSyncingId(syncOrderId);
      try {
        const qs = syncOrderId ? `?syncOrderId=${encodeURIComponent(syncOrderId)}` : "";
        const res = await fetch(`/api/owner/cards/${cardId}/subscription${qs}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        setConfigured(Boolean(data.configured));
        setClientKey(data.clientKey || "");
        setIsProduction(Boolean(data.isProduction));
        setPayments(Array.isArray(data.payments) ? data.payments : []);
        if (data.syncedStatus === "PAID") {
          setSuccessMsg(
            `Pembayaran berhasil! Paket TapTic ${data.plan} Anda sudah langsung aktif.`
          );
          onPlanActivated(data.plan, data.planExpiresAt || null);
        }
      } finally {
        setLoadingInit(false);
        setSyncingId(null);
      }
    },
    [cardId, onPlanActivated]
  );

  useEffect(() => {
    fetchSubscriptionInfo();
  }, [fetchSubscriptionInfo]);

  useEffect(() => {
    if (configured && clientKey) {
      loadSnapScript(clientKey, isProduction);
    }
  }, [configured, clientKey, isProduction]);

  async function openSnapWithToken(
    orderId: string,
    snapToken: string,
    snapRedirectUrl: string,
    key: string,
    prod: boolean
  ) {
    const ready = await loadSnapScript(key, prod);
    if (ready && window.snap) {
      window.snap.pay(snapToken, {
        onSuccess: async () => {
          await fetchSubscriptionInfo(orderId);
        },
        onPending: async () => {
          await fetchSubscriptionInfo();
        },
        onError: async () => {
          setError("Pembayaran gagal atau kedaluwarsa. Anda dapat membuat tagihan baru.");
          await fetchSubscriptionInfo(orderId);
        },
        onClose: async () => {
          await fetchSubscriptionInfo(orderId);
        },
      });
    } else if (snapRedirectUrl) {
      window.open(snapRedirectUrl, "_blank", "noopener,noreferrer");
    } else {
      setError("Gagal memuat popup pembayaran Midtrans. Coba muat ulang halaman.");
    }
  }

  async function handleCheckout() {
    setPaying(true);
    setError("");
    setSuccessMsg("");
    try {
      const res = await fetch(`/api/owner/cards/${cardId}/subscription/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetPlan, billingCycle, promoCode: promoCode.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.payment?.snapToken) {
        setError(data.error || "Gagal membuat transaksi pembayaran");
        return;
      }

      await fetchSubscriptionInfo();
      await openSnapWithToken(
        data.payment.orderId,
        data.payment.snapToken,
        data.payment.snapRedirectUrl,
        data.clientKey || clientKey,
        Boolean(data.isProduction ?? isProduction)
      );
    } catch {
      setError("Gagal terhubung ke server pembayaran");
    } finally {
      setPaying(false);
    }
  }

  const info = PLAN_DETAILS[targetPlan];
  const price = billingCycle === "MONTHLY" ? info.monthly : info.yearly;
  const waFallbackUrl = buildUpgradeWhatsAppUrl(cardSlug, businessName, targetPlan);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/70 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white text-slate-900 shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="flex items-center gap-2 text-base font-extrabold sm:text-lg">
              <Crown className="h-5 w-5 text-indigo-600" />
              Upgrade / Perpanjang Paket Otomatis
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Kartu: <strong>{businessName || cardSlug}</strong> • Paket saat ini:{" "}
              <strong>{currentPlan}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {successMsg && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {/* Plan Selector */}
          <div className="grid grid-cols-2 gap-2.5">
            {(["PRO", "BUSINESS"] as const).map((tier) => {
              const active = targetPlan === tier;
              const isBiz = tier === "BUSINESS";
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setTargetPlan(tier)}
                  className={`rounded-2xl border-2 p-3.5 text-left transition ${
                    active
                      ? isBiz
                        ? "border-indigo-600 bg-indigo-50/70"
                        : "border-amber-500 bg-amber-50/70"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-xs font-black ${
                        isBiz ? "text-indigo-700" : "text-amber-700"
                      }`}
                    >
                      TAPTIC {tier}
                    </span>
                    {isBiz && (
                      <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[9px] font-extrabold text-white">
                        LENGKAP
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 text-lg font-black text-slate-900">
                    {formatRupiah(
                      billingCycle === "MONTHLY"
                        ? PLAN_DETAILS[tier].monthly
                        : PLAN_DETAILS[tier].yearly
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    per {billingCycle === "MONTHLY" ? "bulan (30 hari)" : "tahun (365 hari)"}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Billing Cycle Toggle */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setBillingCycle("MONTHLY")}
              className={`rounded-lg py-2 text-xs font-extrabold transition ${
                billingCycle === "MONTHLY"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Bulanan (30 Hari)
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle("YEARLY")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-extrabold transition ${
                billingCycle === "YEARLY"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Tahunan (365 Hari)
              <span
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-black ${
                  billingCycle === "YEARLY"
                    ? "bg-white/20 text-white"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                Hemat 16%
              </span>
            </button>
          </div>

          {/* Feature Checklist */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="text-xs font-extrabold text-slate-800">
              Yang Anda dapatkan di {info.name}:
            </div>
            <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700">
              {info.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Primary Payment CTA */}
          {loadingInit ? (
            <div className="flex items-center justify-center py-4 text-xs text-slate-400">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Memuat metode pembayaran...
            </div>
          ) : configured ? (
            <div className="space-y-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-600">
                  Kode Promo / Reseller (Opsional)
                </label>
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="Contoh: LAUNCH20"
                  maxLength={40}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs uppercase outline-none focus:border-blue-500"
                />
              </div>
              <button
                type="button"
                disabled={paying}
                onClick={handleCheckout}
                className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold text-white shadow-md transition active:scale-[0.99] disabled:opacity-60 ${
                  targetPlan === "BUSINESS"
                    ? "bg-indigo-600 hover:bg-indigo-700"
                    : "bg-amber-600 hover:bg-amber-700"
                }`}
              >
                {paying ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                Bayar Otomatis {formatRupiah(price)} (QRIS / VA / e-Wallet)
              </button>
              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Diproses aman oleh <strong>Midtrans</strong> • Paket aktif otomatis 24 jam
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-center text-xs text-amber-900">
              Pembayaran otomatis Midtrans sedang disiapkan. Sementara Anda dapat upgrade langsung
              melalui WhatsApp Admin di bawah ini.
            </div>
          )}

          {/* Secondary WhatsApp Option */}
          <a
            href={waFallbackUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <MessageCircle className="h-4 w-4 text-emerald-600" />
            Transfer Manual / Tanya Admin via WhatsApp
          </a>

          {/* Payment History */}
          {payments.length > 0 && (
            <div className="space-y-2 border-t border-slate-200 pt-4">
              <div className="text-xs font-extrabold text-slate-700">
                Riwayat Transaksi Paket
              </div>
              <div className="space-y-2">
                {payments.slice(0, 5).map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">
                        TapTic {p.targetPlan} ({p.billingCycle === "YEARLY" ? "1 Tahun" : "1 Bulan"})
                      </div>
                      <div className="font-mono text-[10px] text-slate-500">
                        {p.orderId} • {formatRupiah(p.amount)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {p.status === "PAID" ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                          Lunas ✓
                        </span>
                      ) : p.status === "PENDING" ? (
                        <>
                          {configured &&
                            p.snapToken &&
                            Date.now() - new Date(p.createdAt).getTime() < 23 * 60 * 60 * 1000 && (
                              <button
                                type="button"
                                onClick={() =>
                                  openSnapWithToken(
                                    p.orderId,
                                    p.snapToken,
                                    p.snapRedirectUrl,
                                    clientKey,
                                    isProduction
                                  )
                                }
                                className="rounded-lg bg-blue-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-blue-700"
                              >
                                Bayar
                              </button>
                            )}
                          <button
                            type="button"
                            disabled={syncingId === p.orderId}
                            onClick={() => fetchSubscriptionInfo(p.orderId)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-slate-50"
                          >
                            <RefreshCw
                              className={`h-3 w-3 ${syncingId === p.orderId ? "animate-spin" : ""}`}
                            />
                            Cek
                          </button>
                        </>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-500">
                          {p.status}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
