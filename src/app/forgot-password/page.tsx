"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Mail,
  Send,
} from "lucide-react";

function ForgotPasswordContent() {
  const searchParams = useSearchParams();
  const tokenParam = (searchParams.get("token") || "").trim();

  const [mode, setMode] = useState<"email" | "pin">("email");
  const [emailRequest, setEmailRequest] = useState("");
  const [emailSentMsg, setEmailSentMsg] = useState("");

  const [slug, setSlug] = useState("");
  const [emailPin, setEmailPin] = useState("");
  const [activationCode, setActivationCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ name: string } | null>(null);

  const adminWa = (process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || "6281234567890").replace(/\D/g, "");
  const waHelpUrl = `https://wa.me/${adminWa}?text=${encodeURIComponent(
    "Halo Admin TapTic, saya lupa username/password akun owner saya dan butuh bantuan reset."
  )}`;

  async function handleRequestEmail(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setEmailSentMsg("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailRequest.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengirim email reset");
        return;
      }
      setEmailSentMsg(data.message || "Tautan reset password telah dikirim ke email Anda.");
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetWithToken(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: tokenParam,
          newPassword,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mereset password");
        return;
      }
      setResult(data.account);
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetWithPin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: slug.trim().replace(/^.*\/c\//, ""),
          email: emailPin.trim(),
          activationCode: activationCode.trim(),
          newPassword,
          confirmPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mereset password");
        return;
      }
      setResult(data.account);
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          href="/login"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Login
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-5 flex flex-col items-center text-center">
            <img
              src="/logo-taptic.png"
              alt="TapTic Card"
              className="mb-3 h-12 w-auto object-contain"
            />
            <h1 className="text-xl font-bold text-slate-900">
              {tokenParam ? "Buat Password Baru" : "Lupa Password"}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              {tokenParam
                ? "Masukkan password baru untuk akun TapTic Anda."
                : "Atur ulang password dengan mudah lewat email terdaftar atau PIN kemasan kartu."}
            </p>
          </div>

          {result ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  Password Berhasil Direset!
                </div>
                <p className="mt-2 text-xs text-emerald-800">
                  Password untuk akun <strong>{result.name}</strong> telah diperbarui. Silakan login
                  menggunakan email terdaftar dan password baru Anda.
                </p>
              </div>
              <Link
                href="/login"
                className="flex w-full items-center justify-center rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Masuk Sekarang
              </Link>
            </div>
          ) : tokenParam ? (
            <>
              {error && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}
              <form onSubmit={handleResetWithToken} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Password Baru (min. 6 karakter)
                  </label>
                  <div className="relative">
                    <input
                      type={showPass ? "text" : "password"}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Masukkan password baru"
                      className="w-full rounded-xl border border-slate-300 py-2.5 pl-3.5 pr-10 text-sm outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label={showPass ? "Sembunyikan password" : "Lihat password"}
                    >
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Ulangi Password Baru
                  </label>
                  <input
                    type={showPass ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ketik ulang password baru"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                  {loading ? "Menyimpan..." : "Simpan Password Baru"}
                </button>
              </form>
            </>
          ) : (
            <>
              {/* Mode Switcher */}
              <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("email");
                    setError("");
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    mode === "email"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" /> Via Email
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("pin");
                    setError("");
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    mode === "pin"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5" /> PIN Kemasan
                </button>
              </div>

              {error && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              {mode === "email" ? (
                emailSentMsg ? (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs leading-relaxed text-emerald-900">
                      <div className="mb-1.5 flex items-center gap-2 text-sm font-bold">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        Cek Kotak Masuk Email Anda
                      </div>
                      {emailSentMsg}
                    </div>
                    <button
                      type="button"
                      onClick={() => setEmailSentMsg("")}
                      className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      Kirim Ulang ke Email Lain
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleRequestEmail} className="space-y-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Email Akun TapTic Anda
                      </label>
                      <input
                        type="email"
                        required
                        value={emailRequest}
                        onChange={(e) => setEmailRequest(e.target.value)}
                        placeholder="email@usahaanda.com"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      {loading ? "Mengirim..." : "Kirim Tautan Reset ke Email"}
                    </button>
                  </form>
                )
              ) : (
                <form onSubmit={handleResetWithPin} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Kode Kartu (di belakang /c/...)
                    </label>
                    <input
                      type="text"
                      required
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="Contoh: x7k9m2p4"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Email Akun Terdaftar
                    </label>
                    <input
                      type="email"
                      required
                      value={emailPin}
                      onChange={(e) => setEmailPin(e.target.value)}
                      placeholder="email@usahaanda.com"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      PIN Aktivasi (dari Kemasan)
                    </label>
                    <input
                      type="text"
                      required
                      value={activationCode}
                      onChange={(e) => setActivationCode(e.target.value)}
                      placeholder="Contoh: 1234-5678"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Password Baru (min. 6 karakter)
                    </label>
                    <div className="relative">
                      <input
                        type={showPass ? "text" : "password"}
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Masukkan password baru"
                        className="w-full rounded-xl border border-slate-300 py-2.5 pl-3.5 pr-10 text-sm outline-none focus:border-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        aria-label={showPass ? "Sembunyikan password" : "Lihat password"}
                      >
                        {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Ulangi Password Baru
                    </label>
                    <input
                      type={showPass ? "text" : "password"}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ketik ulang password baru"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                    {loading ? "Memproses..." : "Reset Password Sekarang"}
                  </button>
                </form>
              )}

              <div className="mt-5 border-t border-slate-100 pt-4 text-center">
                <p className="text-xs text-slate-500">Butuh bantuan langsung?</p>
                <a
                  href={waHelpUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  <MessageCircle className="h-4 w-4" />
                  Minta Bantuan Reset ke Admin via WA
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">Memuat...</div>}>
      <ForgotPasswordContent />
    </Suspense>
  );
}
