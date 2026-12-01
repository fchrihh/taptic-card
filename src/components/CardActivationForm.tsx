"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sparkles, CheckCircle2, Loader2, ArrowLeft, Eye, EyeOff } from "lucide-react";

interface CardActivationFormProps {
  initialSlug?: string;
  isLoggedIn?: boolean;
  loggedInEmail?: string;
}

export default function CardActivationForm({
  initialSlug = "",
  isLoggedIn = false,
  loggedInEmail = "",
}: CardActivationFormProps) {
  const router = useRouter();
  const [slug, setSlug] = useState(initialSlug);
  const [activationCode, setActivationCode] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [useExisting, setUseExisting] = useState(isLoggedIn);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: slug.trim(),
          activationCode: activationCode.trim(),
          businessName: businessName.trim(),
          useExistingAccount: useExisting,
          ...(useExisting
            ? {}
            : {
                ownerName: ownerName.trim(),
                email: email.trim(),
                phone: phone.trim(),
                password,
              }),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengaktivasi kartu");
        setLoading(false);
        return;
      }

      router.push(`/dashboard?activated=${encodeURIComponent(data.card.slug)}`);
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-blue-50/70 via-slate-50 to-white px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Beranda
        </Link>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md sm:p-8">
          <div className="mb-6 text-center">
            <img
              src="/logo-taptic.png"
              alt="TapTic Card"
              className="mx-auto mb-3 h-14 w-auto object-contain"
            />
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-semibold text-amber-800">
              <Sparkles className="h-3.5 w-3.5" />
              Kartu Baru — Siap Diaktifkan
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold text-slate-900">Aktivasi Kartu Pintar</h1>
            <p className="mt-1 text-sm text-slate-500">
              Masukkan PIN Aktivasi yang tertera pada stiker kemasan kartu Anda untuk mulai
              mengelola isi kartu.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!initialSlug ? (
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Kode Kartu
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="Contoh: x7k9m2p4"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2.5 text-sm">
                <span className="text-slate-600">ID Kartu Terdeteksi</span>
                <span className="font-mono font-bold text-blue-700">{initialSlug}</span>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                PIN Aktivasi (dari Kemasan)
              </label>
              <input
                type="text"
                required
                value={activationCode}
                onChange={(e) => setActivationCode(e.target.value)}
                placeholder="Contoh: 1234-5678"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-base font-bold tracking-widest outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Nama Usaha / Toko / Kafe
              </label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Contoh: Kedai Kopi Bahagia"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            {isLoggedIn && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm">
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={useExisting}
                    onChange={(e) => setUseExisting(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-emerald-300 text-emerald-600"
                  />
                  <span>
                    <strong className="block text-emerald-900">
                      Tautkan ke akun yang sedang login
                    </strong>
                    <span className="text-xs text-emerald-700">{loggedInEmail}</span>
                  </span>
                </label>
              </div>
            )}

            {!useExisting && (
              <div className="space-y-3 border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold text-slate-500">
                  Buat Akun Owner (untuk edit isi kartu kapan saja):
                </p>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Nama Pemilik
                  </label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@toko.com"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      No. WhatsApp
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0812xxxx"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Password Baru (min. 6 karakter)
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-3.5 pr-10 text-sm outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      title={showPassword ? "Sembunyikan password" : "Lihat password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              {loading ? "Mengaktifkan Kartu..." : "Aktifkan Kartu Sekarang"}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            Sudah pernah aktivasi kartu?{" "}
            <Link href="/login" className="font-semibold text-blue-600 hover:underline">
              Masuk ke Dashboard
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
