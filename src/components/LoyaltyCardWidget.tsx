"use client";

import { useState } from "react";
import { Award, Check, Gift, Loader2, Search } from "lucide-react";
import { formatRupiah } from "@/lib/utils";

interface LoyaltyLookupResult {
  phone: string;
  target: number;
  reward: string;
  minOrder: number;
  member: {
    name: string;
    stamps: number;
    totalStamps: number;
    redeemedCount: number;
    lastStampAt: string | null;
  };
}

export default function LoyaltyCardWidget({
  slug,
  target,
  reward,
  minOrder,
  cardSurface,
  subSurface,
  mutedText,
}: {
  slug: string;
  target: number;
  reward: string;
  minOrder: number;
  cardSurface: string;
  subSurface: string;
  mutedText: string;
}) {
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<LoyaltyLookupResult | null>(null);

  async function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = phone.trim();
    if (!cleaned) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(
        `/api/cards/${encodeURIComponent(slug)}/loyalty?phone=${encodeURIComponent(cleaned)}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal memeriksa kartu stamp");
        setResult(null);
        return;
      }
      setResult(data as LoyaltyLookupResult);
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setLoading(false);
    }
  }

  const effectiveTarget = Math.max(2, result?.target ?? target);
  const stamps = result?.member.stamps ?? 0;
  const filledCount = Math.min(effectiveTarget, stamps);
  const canRedeem = stamps >= effectiveTarget;
  const slotCount = Math.min(effectiveTarget, 20);

  const isDarkSurface = cardSurface.includes("slate-900") || cardSurface.includes("slate-800");
  const accentTextClass = isDarkSurface ? "text-indigo-300" : "text-indigo-600";

  return (
    <div className={`rounded-2xl border p-4 shadow-xs ${cardSurface}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 ${accentTextClass}`}>
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold">Kartu Stamp Member</h2>
            <p className={`text-xs ${mutedText}`}>
              Kumpulkan {target} stamp → <strong>{reward}</strong>
            </p>
          </div>
        </div>
        <span className={`shrink-0 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[10px] font-extrabold ${accentTextClass}`}>
          LOYALTY
        </span>
      </div>

      {minOrder > 0 && (
        <p className={`mt-1.5 text-[11px] ${mutedText}`}>
          Minimal belanja {formatRupiah(minOrder)} per stamp.
        </p>
      )}

      <form onSubmit={handleCheck} className="mt-3 flex gap-2">
        <input
          type="tel"
          aria-label="Nomor WhatsApp atau HP untuk cek stamp"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Masukkan No. WA / HP untuk cek stamp..."
          className={`min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs outline-none focus:border-indigo-500 ${subSurface}`}
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
          Cek
        </button>
      </form>

      {error && <p className="mt-2 text-xs font-medium text-red-500">{error}</p>}

      {result && (
        <div className={`mt-3 rounded-xl border p-3 ${subSurface}`}>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold">
              {result.member.name ? result.member.name : result.phone}
            </span>
            <span className="font-extrabold text-indigo-600">
              {stamps} / {effectiveTarget} Stamp
            </span>
          </div>

          <div className="mt-2.5 grid grid-cols-5 gap-1.5">
            {Array.from({ length: slotCount }, (_, idx) => {
              const filled = idx < filledCount;
              const isLast = idx === slotCount - 1;
              return (
                <div
                  key={idx}
                  className={`flex h-9 items-center justify-center rounded-xl border text-xs font-extrabold transition ${
                    filled
                      ? "border-indigo-500 bg-indigo-600 text-white shadow-2xs"
                      : "border-dashed border-slate-300/80 text-slate-400"
                  }`}
                >
                  {filled ? (
                    isLast ? (
                      <Gift className="h-4 w-4" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )
                  ) : isLast ? (
                    <Gift className="h-3.5 w-3.5 opacity-60" />
                  ) : (
                    idx + 1
                  )}
                </div>
              );
            })}
          </div>

          {canRedeem ? (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-700">
              <Gift className="h-4 w-4 shrink-0" />
              <span>
                Selamat! Stamp Anda penuh. Tunjukkan ke kasir untuk klaim{" "}
                <strong>{result.reward}</strong>!
              </span>
            </div>
          ) : (
            <p className={`mt-2.5 text-[11px] ${mutedText}`}>
              Kurang <strong>{Math.max(0, effectiveTarget - stamps)} stamp</strong> lagi untuk
              mendapatkan <strong>{result.reward}</strong>.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
