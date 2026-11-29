"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  QrCode,
  Copy,
  Check,
  RotateCcw,
  Trash2,
  ExternalLink,
  LogOut,
  Power,
  Loader2,
  Shield,
  CreditCard,
  User,
} from "lucide-react";
import QrModal from "./QrModal";

export interface AdminCardItem {
  id: string;
  slug: string;
  activationCode: string;
  label: string | null;
  status: string;
  businessName: string;
  viewsCount: number;
  reviewClicks: number;
  createdAt: string;
  owner: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
  } | null;
}

export default function AdminPanel({
  initialCards,
  adminName,
}: {
  initialCards: AdminCardItem[];
  adminName: string;
}) {
  const router = useRouter();
  const [cards, setCards] = useState<AdminCardItem[]>(initialCards);
  const [count, setCount] = useState(1);
  const [label, setLabel] = useState("");
  const [customSlug, setCustomSlug] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrCard, setQrCard] = useState<AdminCardItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";

  function copyText(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1800);
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCreating(true);
    try {
      const res = await fetch("/api/admin/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          count,
          label: label.trim() || undefined,
          customSlug: count === 1 && customSlug.trim() ? customSlug.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat kartu");
        setCreating(false);
        return;
      }
      setCards((prev) => [...data.cards, ...prev]);
      setLabel("");
      setCustomSlug("");
      setCount(1);
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleStatus(card: AdminCardItem) {
    if (card.status === "UNACTIVATED") return;
    setBusyId(card.id);
    const nextStatus = card.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
    try {
      const res = await fetch(`/api/admin/cards/${card.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        const data = await res.json();
        setCards((prev) => prev.map((c) => (c.id === card.id ? { ...c, ...data.card } : c)));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleReset(card: AdminCardItem) {
    if (
      !confirm(
        `Reset kartu "${card.slug}"? Data owner & isi kartu akan dihapus dan PIN aktivasi baru akan dibuat.`
      )
    ) {
      return;
    }
    setBusyId(card.id);
    try {
      const res = await fetch(`/api/admin/cards/${card.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset" }),
      });
      if (res.ok) {
        const data = await res.json();
        setCards((prev) => prev.map((c) => (c.id === card.id ? { ...c, ...data.card } : c)));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(card: AdminCardItem) {
    if (!confirm(`Hapus permanen kartu "${card.slug}"?`)) return;
    setBusyId(card.id);
    try {
      const res = await fetch(`/api/admin/cards/${card.id}`, { method: "DELETE" });
      if (res.ok) {
        setCards((prev) => prev.filter((c) => c.id !== card.id));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const totalCards = cards.length;
  const activeCount = cards.filter((c) => c.status === "ACTIVE").length;
  const unactivatedCount = cards.filter((c) => c.status === "UNACTIVATED").length;
  const disabledCount = cards.filter((c) => c.status === "DISABLED").length;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="shrink-0">
              <img
                src="/logo-taptic.png"
                alt="TapTic Card"
                className="h-9 w-auto object-contain sm:h-10"
              />
            </Link>
            <div className="border-l border-slate-200 pl-3">
              <h1 className="text-sm font-bold text-slate-900 sm:text-base">
                Super Admin
              </h1>
              <p className="text-xs text-slate-500">Halo, {adminName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:text-sm"
            >
              Dashboard Owner
            </Link>
            <Link
              href="/profile"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:text-sm"
            >
              <User className="h-4 w-4" />
              Profil
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 sm:text-sm"
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6 sm:px-6">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Total Kartu</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{totalCards}</p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-xs">
            <p className="text-xs font-medium text-amber-700">Belum Aktif (Stok)</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-800">{unactivatedCount}</p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-xs">
            <p className="text-xs font-medium text-emerald-700">Sudah Aktif</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-800">{activeCount}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Dinonaktifkan</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-700">{disabledCount}</p>
          </div>
        </div>

        {/* Batch Generate Form */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">
              Generate Kartu Baru (Siap Write ke Chip NFC / Cetak QR)
            </h2>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleGenerate} className="grid gap-3 sm:grid-cols-12">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-600">Jumlah</label>
              <input
                type="number"
                min={1}
                max={50}
                value={count}
                onChange={(e) => setCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Label / Catatan Batch (Opsional)
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Misal: Batch Hitam Matte"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Custom Slug (Khusus 1 Kartu)
              </label>
              <input
                type="text"
                disabled={count > 1}
                value={customSlug}
                onChange={(e) => setCustomSlug(e.target.value.toLowerCase())}
                placeholder="Otomatis acak"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:bg-slate-100"
              />
            </div>

            <div className="flex items-end sm:col-span-3">
              <button
                type="submit"
                disabled={creating}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Buat Kartu
              </button>
            </div>
          </form>
        </div>

        {/* Cards List */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-bold text-slate-900">Daftar Semua Kartu</h2>
            <p className="text-xs text-slate-500">
              Salin URL untuk ditulis ke tag NFC, cetak QR Code, dan sertakan PIN Aktivasi di paket
              owner.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Kartu & URL NFC</th>
                  <th className="px-4 py-3">PIN Aktivasi</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Pemilik / Usaha</th>
                  <th className="px-4 py-3">Statistik</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cards.map((card) => {
                  const fullUrl = `${origin}/c/${card.slug}`;
                  return (
                    <tr key={card.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="font-mono text-xs font-bold text-slate-900">
                          /c/{card.slug}
                        </div>
                        {card.label && (
                          <div className="mt-0.5 text-xs text-slate-500">{card.label}</div>
                        )}
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => copyText(fullUrl, `url-${card.id}`)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                          >
                            {copiedId === `url-${card.id}` ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" /> Disalin
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" /> Salin URL
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setQrCard(card)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                          >
                            <QrCode className="h-3 w-3" /> QR
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-slate-800">
                            {card.activationCode}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText(card.activationCode, `pin-${card.id}`)}
                            title="Salin PIN"
                            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          >
                            {copiedId === `pin-${card.id}` ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        {card.status === "ACTIVE" && (
                          <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                            Aktif
                          </span>
                        )}
                        {card.status === "UNACTIVATED" && (
                          <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                            Belum Aktif
                          </span>
                        )}
                        {card.status === "DISABLED" && (
                          <span className="inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                            Nonaktif
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        {card.owner ? (
                          <div>
                            <div className="font-semibold text-slate-900">
                              {card.businessName || "(Belum dinamai)"}
                            </div>
                            <div className="text-xs text-slate-500">
                              {card.owner.name} • {card.owner.email}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs italic text-slate-400">Belum diklaim</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        <div>{card.viewsCount} tap</div>
                        <div className="text-slate-400">{card.reviewClicks} klik review</div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/c/${card.slug}`}
                            target="_blank"
                            title="Buka halaman kartu"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                          {card.status !== "UNACTIVATED" && (
                            <button
                              type="button"
                              disabled={busyId === card.id}
                              onClick={() => handleToggleStatus(card)}
                              title={card.status === "ACTIVE" ? "Nonaktifkan kartu" : "Aktifkan kartu"}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600 disabled:opacity-40"
                            >
                              <Power className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === card.id}
                            onClick={() => handleReset(card)}
                            title="Reset aktivasi kartu"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600 disabled:opacity-40"
                          >
                            <RotateCcw className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={busyId === card.id}
                            onClick={() => handleDelete(card)}
                            title="Hapus kartu"
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {qrCard && (
        <QrModal
          title={`QR Kartu /c/${qrCard.slug}`}
          subtitle={`PIN Aktivasi: ${qrCard.activationCode}`}
          value={`${origin}/c/${qrCard.slug}`}
          onClose={() => setQrCard(null)}
        />
      )}
    </div>
  );
}
