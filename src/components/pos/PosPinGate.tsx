"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { KeyRound, Loader2, Lock, Store, User } from "lucide-react";

export default function PosPinGate({
  cardId,
  businessName,
  logoUrl,
}: {
  cardId: string;
  businessName: string;
  logoUrl: string;
}) {
  const router = useRouter();
  const [staffName, setStaffName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`/api/pos/${encodeURIComponent(cardId)}/pin-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ staffName: staffName.trim(), pin: pin.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "PIN Kasir salah");
        setLoading(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
            {logoUrl ? (
              <img src={logoUrl} alt={businessName} className="h-full w-full object-cover" />
            ) : (
              <Store className="h-7 w-7 text-slate-400" />
            )}
          </div>
          <h1 className="mt-3 text-lg font-extrabold text-slate-900">
            Masuk Kasir POS
          </h1>
          <p className="text-xs font-medium text-slate-500">{businessName || "TapTic POS"}</p>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <User className="h-3.5 w-3.5 text-slate-400" />
              Nama Kasir / Shift
            </label>
            <input
              type="text"
              required
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              placeholder="Contoh: Rina (Shift Pagi)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <KeyRound className="h-3.5 w-3.5 text-slate-400" />
              PIN Kasir (4–6 digit)
            </label>
            <input
              type="password"
              inputMode="numeric"
              required
              maxLength={10}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-center font-mono text-lg tracking-[0.4em] outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !staffName.trim() || pin.length < 4}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-extrabold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {loading ? "Memverifikasi..." : "Buka Layar Kasir"}
          </button>
        </form>

        <div className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
          Owner toko?{" "}
          <Link href="/login" className="font-bold text-blue-600 hover:underline">
            Login Akun Owner
          </Link>
        </div>
      </div>
    </div>
  );
}
