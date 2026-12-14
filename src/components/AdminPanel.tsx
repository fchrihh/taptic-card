"use client";

import { useMemo, useState } from "react";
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
  Users,
  Crown,
  KeyRound,
  X,
  Search,
  FileSpreadsheet,
  Download,
} from "lucide-react";
import QrModal from "./QrModal";
import { useConfirmDialog } from "./ConfirmModal";
import { getEffectivePlan, getPlanRemainingDays } from "@/lib/plans";
import { getAppBaseUrl } from "@/lib/utils";

export interface AdminCardItem {
  id: string;
  slug: string;
  activationCode: string;
  label: string | null;
  status: string;
  plan: string;
  planExpiresAt: string | null;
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
  const { askConfirm, confirmModalElement } = useConfirmDialog();
  const [cards, setCards] = useState<AdminCardItem[]>(initialCards);
  const [count, setCount] = useState(1);
  const [label, setLabel] = useState("");
  const [customSlug, setCustomSlug] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrCard, setQrCard] = useState<AdminCardItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [resetModal, setResetModal] = useState<{
    name: string;
    email: string;
    username: string | null;
    tempPassword: string;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "UNACTIVATED" | "DISABLED">("ALL");
  const [planFilter, setPlanFilter] = useState<"ALL" | "BUSINESS" | "PRO" | "BASIC">("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [lastGenerated, setLastGenerated] = useState<AdminCardItem[]>([]);
  const [exporting, setExporting] = useState(false);

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cards.filter((card) => {
      if (statusFilter !== "ALL" && card.status !== statusFilter) return false;
      const effectivePlan = getEffectivePlan(card);
      if (planFilter === "BUSINESS" && effectivePlan !== "BUSINESS") return false;
      if (planFilter === "PRO" && effectivePlan !== "PRO") return false;
      if (planFilter === "BASIC" && effectivePlan !== "BASIC") return false;

      if (!q) return true;
      return (
        card.slug.toLowerCase().includes(q) ||
        (card.label || "").toLowerCase().includes(q) ||
        card.activationCode.toLowerCase().includes(q) ||
        card.businessName.toLowerCase().includes(q) ||
        (card.owner?.name || "").toLowerCase().includes(q) ||
        (card.owner?.email || "").toLowerCase().includes(q) ||
        (card.owner?.phone || "").toLowerCase().includes(q)
      );
    });
  }, [cards, searchQuery, statusFilter, planFilter]);

  const hasActiveFilter =
    searchQuery.trim() !== "" || statusFilter !== "ALL" || planFilter !== "ALL";

  const origin = typeof window !== "undefined" ? window.location.origin : getAppBaseUrl();

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const exportTargets = useMemo(() => {
    if (selectedIds.length > 0) {
      return cards.filter((c) => selectedSet.has(c.id));
    }
    return filteredCards;
  }, [cards, filteredCards, selectedIds.length, selectedSet]);

  const allFilteredSelected =
    filteredCards.length > 0 && filteredCards.every((c) => selectedSet.has(c.id));

  function toggleSelectCard(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleSelectAllFiltered() {
    if (allFilteredSelected) {
      const filteredIdSet = new Set(filteredCards.map((c) => c.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredIdSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filteredCards.map((c) => c.id)]);
      setSelectedIds(Array.from(merged));
    }
  }

  async function handleExportMailing(targetList: AdminCardItem[], format: "xlsx" | "csv", tag = "mailing") {
    if (targetList.length === 0) return;
    setExporting(true);
    try {
      const baseUrl = getAppBaseUrl();
      const rows = targetList.map((c, idx) => ({
        No: idx + 1,
        "Kode Kartu": c.slug,
        "PIN Kartu": c.activationCode,
        "Kode QR": `${baseUrl}/c/${c.slug}`,
        "Link Gambar QR": `${baseUrl}/api/qr/${c.slug}.png`,
        "Label Batch": c.label || "",
        Status: c.status,
      }));

      const stamp = new Date().toISOString().slice(0, 10);
      const filenameBase = `taptic-${tag}-${targetList.length}kartu-${stamp}`;

      if (format === "csv") {
        const headers = Object.keys(rows[0]);
        const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
        const csvLines = [
          headers.map(esc).join(","),
          ...rows.map((r) => headers.map((h) => esc(r[h as keyof typeof r])).join(",")),
        ];
        const blob = new Blob(["\uFEFF" + csvLines.join("\r\n")], {
          type: "text/csv;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${filenameBase}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        const XLSX = await import("xlsx");
        const ws = XLSX.utils.json_to_sheet(rows);
        ws["!cols"] = [
          { wch: 5 },
          { wch: 16 },
          { wch: 14 },
          { wch: 34 },
          { wch: 42 },
          { wch: 22 },
          { wch: 14 },
        ];
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Mailing Canva");
        XLSX.writeFile(wb, `${filenameBase}.xlsx`);
      }
    } finally {
      setExporting(false);
    }
  }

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
      setLastGenerated(data.cards as AdminCardItem[]);
      setLabel("");
      setCustomSlug("");
      setCount(1);
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setCreating(false);
    }
  }

  async function executeToggleStatus(card: AdminCardItem) {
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

  async function handleToggleStatus(card: AdminCardItem) {
    if (card.status === "UNACTIVATED") return;
    if (card.status === "ACTIVE") {
      askConfirm({
        title: "Nonaktifkan Kartu?",
        description: `Kartu "${card.slug}"${card.businessName ? ` (${card.businessName})` : ""} akan dinonaktifkan sementara sehingga tidak bisa diakses oleh pelanggan.`,
        confirmLabel: "Ya, Nonaktifkan",
        variant: "warning",
        icon: "danger",
        onConfirm: () => executeToggleStatus(card),
      });
      return;
    }
    await executeToggleStatus(card);
  }

  async function executePlanChange(
    card: AdminCardItem,
    planAction:
      | "pro_30d"
      | "pro_1y"
      | "pro_lifetime"
      | "biz_30d"
      | "biz_1y"
      | "biz_lifetime"
      | "basic"
  ) {
    setBusyId(card.id);
    try {
      const res = await fetch(`/api/admin/cards/${card.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planAction }),
      });
      if (res.ok) {
        const data = await res.json();
        setCards((prev) => prev.map((c) => (c.id === card.id ? { ...c, ...data.card } : c)));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handlePlanChange(
    card: AdminCardItem,
    planAction:
      | "pro_30d"
      | "pro_1y"
      | "pro_lifetime"
      | "biz_30d"
      | "biz_1y"
      | "biz_lifetime"
      | "basic"
  ) {
    if (planAction === "basic") {
      askConfirm({
        title: "Turunkan ke Paket BASIC?",
        description: `Paket berbayar untuk kartu "${card.slug}" akan dicabut dan fitur PRO/BUSINESS (Website, Kasir POS, QRIS Dinamis, dll.) akan nonaktif.`,
        confirmLabel: "Ya, Turunkan ke BASIC",
        variant: "warning",
        icon: "danger",
        onConfirm: () => executePlanChange(card, planAction),
      });
      return;
    }
    await executePlanChange(card, planAction);
  }

  function handleResetOwnerPassword(card: AdminCardItem) {
    if (!card.owner) return;
    const owner = card.owner;
    askConfirm({
      title: "Reset Password Owner?",
      description: `Password akun "${owner.name}" (${owner.email}) akan diganti dengan password sementara baru. Owner tidak bisa login dengan password lamanya.`,
      confirmLabel: "Ya, Reset Password",
      variant: "warning",
      icon: "danger",
      onConfirm: async () => {
        setBusyId(card.id);
        try {
          const res = await fetch(`/api/admin/users/${owner.id}/reset-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          });
          if (res.ok) {
            const data = await res.json();
            setResetModal({
              name: data.user.name,
              email: data.user.email,
              username: data.user.username,
              tempPassword: data.tempPassword,
            });
          }
        } finally {
          setBusyId(null);
        }
      },
    });
  }

  function handleReset(card: AdminCardItem) {
    askConfirm({
      title: "Reset Kartu ke Belum Aktif?",
      description: `PERINGATAN FATAL: Semua isi kartu "${card.slug}" (profil, produk, sosmed, website) akan dikosongkan, tautan owner dilepas, dan PIN aktivasi baru akan dibuat.`,
      confirmLabel: "Ya, Reset Kartu",
      variant: "danger",
      icon: "danger",
      onConfirm: async () => {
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
      },
    });
  }

  function handleDelete(card: AdminCardItem) {
    askConfirm({
      title: "Hapus Permanen Kartu?",
      description: `Kartu "${card.slug}"${card.businessName ? ` (${card.businessName})` : ""} beserta seluruh data dan statistiknya akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.`,
      confirmLabel: "Ya, Hapus Permanen",
      variant: "danger",
      icon: "trash",
      onConfirm: async () => {
        setBusyId(card.id);
        try {
          const res = await fetch(`/api/admin/cards/${card.id}`, { method: "DELETE" });
          if (res.ok) {
            setCards((prev) => prev.filter((c) => c.id !== card.id));
          }
        } finally {
          setBusyId(null);
        }
      },
    });
  }

  function handleLogout() {
    askConfirm({
      title: "Keluar dari Akun?",
      description: "Anda akan keluar dari panel Super Admin dan perlu login kembali untuk mengaksesnya.",
      confirmLabel: "Ya, Keluar",
      variant: "warning",
      icon: "logout",
      onConfirm: async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/login");
        router.refresh();
      },
    });
  }

  const totalCards = cards.length;
  const activeCount = cards.filter((c) => c.status === "ACTIVE").length;
  const unactivatedCount = cards.filter((c) => c.status === "UNACTIVATED").length;
  const disabledCount = cards.filter((c) => c.status === "DISABLED").length;

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link href="/" className="shrink-0">
              <img
                src="/logo-taptic.png"
                alt="TapTic Card"
                className="h-8 w-auto object-contain sm:h-10"
              />
            </Link>
            <div className="border-l border-slate-200 pl-2.5 sm:pl-3">
              <h1 className="text-sm font-bold text-slate-900 sm:text-base">
                Super Admin
              </h1>
              <p className="text-[11px] text-slate-500 sm:text-xs">Halo, {adminName}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Link
              href="/admin/subscriptions"
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 sm:px-3 sm:text-sm"
            >
              <Crown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Omzet
            </Link>
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 sm:px-3 sm:text-sm"
            >
              <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              User
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:px-3 sm:text-sm"
            >
              Dashboard
            </Link>
            <Link
              href="/profile"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:px-3 sm:text-sm"
            >
              <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Profil
            </Link>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 sm:px-3 sm:text-sm"
            >
              <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6 sm:px-6">
        {/* Stats (Clickable quick filters) */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <button
            type="button"
            onClick={() => setStatusFilter("ALL")}
            className={`rounded-2xl border bg-white p-4 text-left shadow-xs transition hover:border-slate-300 ${
              statusFilter === "ALL" ? "border-blue-500 ring-2 ring-blue-500/20" : "border-slate-200"
            }`}
          >
            <p className="text-xs font-medium text-slate-500">Total Kartu</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{totalCards}</p>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("UNACTIVATED")}
            className={`rounded-2xl border bg-amber-50/50 p-4 text-left shadow-xs transition hover:border-amber-300 ${
              statusFilter === "UNACTIVATED"
                ? "border-amber-500 ring-2 ring-amber-500/20"
                : "border-amber-200"
            }`}
          >
            <p className="text-xs font-medium text-amber-700">Belum Aktif (Stok)</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-800">{unactivatedCount}</p>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("ACTIVE")}
            className={`rounded-2xl border bg-emerald-50/50 p-4 text-left shadow-xs transition hover:border-emerald-300 ${
              statusFilter === "ACTIVE"
                ? "border-emerald-500 ring-2 ring-emerald-500/20"
                : "border-emerald-200"
            }`}
          >
            <p className="text-xs font-medium text-emerald-700">Sudah Aktif</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-800">{activeCount}</p>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("DISABLED")}
            className={`rounded-2xl border bg-white p-4 text-left shadow-xs transition hover:border-slate-300 ${
              statusFilter === "DISABLED"
                ? "border-slate-500 ring-2 ring-slate-500/20"
                : "border-slate-200"
            }`}
          >
            <p className="text-xs font-medium text-slate-500">Dinonaktifkan</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-700">{disabledCount}</p>
          </button>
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

          {lastGenerated.length > 0 && (
            <div className="mb-4 flex flex-col justify-between gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 sm:flex-row sm:items-center">
              <div className="text-xs font-semibold text-emerald-900 sm:text-sm">
                Berhasil generate <strong>{lastGenerated.length} kartu baru</strong>! Langsung unduh
                file mailing untuk Canva:
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => handleExportMailing(lastGenerated, "xlsx", "batch-baru")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Excel Canva (.xlsx)
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => handleExportMailing(lastGenerated, "csv", "batch-baru")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV (.csv)
                </button>
                <button
                  type="button"
                  onClick={() => setLastGenerated([])}
                  className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100"
                  title="Tutup"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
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
          <div className="space-y-3 border-b border-slate-200 px-5 py-4">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Daftar Semua Kartu ({filteredCards.length}
                  {hasActiveFilter ? ` dari ${cards.length}` : ""})
                </h2>
                <p className="text-xs text-slate-500">
                  Salin URL untuk ditulis ke tag NFC, cetak QR Code, dan sertakan PIN Aktivasi di
                  paket owner.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={exporting || exportTargets.length === 0}
                  onClick={() => handleExportMailing(exportTargets, "xlsx", "canva")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-2xs hover:bg-emerald-700 disabled:opacity-50"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Export Excel Canva ({exportTargets.length})
                </button>
                <button
                  type="button"
                  disabled={exporting || exportTargets.length === 0}
                  onClick={() => handleExportMailing(exportTargets, "csv", "canva")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV
                </button>
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                  >
                    Batal Pilih ({selectedIds.length})
                  </button>
                )}
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setStatusFilter("ALL");
                      setPlanFilter("ALL");
                    }}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
            </div>

            {/* Search & Filter Bar */}
            <div className="grid gap-2.5 sm:grid-cols-12">
              <div className="relative sm:col-span-6">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kode kartu, batch, PIN, nama usaha, owner, atau email..."
                  className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div className="sm:col-span-3">
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(
                      e.target.value as "ALL" | "ACTIVE" | "UNACTIVATED" | "DISABLED"
                    )
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="ACTIVE">Sudah Aktif</option>
                  <option value="UNACTIVATED">Belum Aktif (Stok)</option>
                  <option value="DISABLED">Dinonaktifkan</option>
                </select>
              </div>
              <div className="sm:col-span-3">
                <select
                  value={planFilter}
                  onChange={(e) =>
                    setPlanFilter(e.target.value as "ALL" | "BUSINESS" | "PRO" | "BASIC")
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                >
                  <option value="ALL">Semua Paket</option>
                  <option value="BUSINESS">Paket BUSINESS</option>
                  <option value="PRO">Paket PRO</option>
                  <option value="BASIC">Paket BASIC</option>
                </select>
              </div>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="divide-y divide-slate-100 md:hidden">
            {filteredCards.map((card) => {
              const fullUrl = `${origin}/c/${card.slug}`;
              const effectivePlan = getEffectivePlan(card);
              const days = getPlanRemainingDays(card.planExpiresAt);
              return (
                <div
                  key={card.id}
                  className={`space-y-3 p-4 ${selectedSet.has(card.id) ? "bg-blue-50/40" : ""}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={selectedSet.has(card.id)}
                        onChange={() => toggleSelectCard(card.id)}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600"
                      />
                      <div className="min-w-0">
                        <div className="font-mono text-sm font-extrabold text-slate-900">
                          /c/{card.slug}
                        </div>
                        {card.label && <div className="text-xs text-slate-500">{card.label}</div>}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      {card.status === "ACTIVE" && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          Aktif
                        </span>
                      )}
                      {card.status === "UNACTIVATED" && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                          Belum Aktif
                        </span>
                      )}
                      {card.status === "DISABLED" && (
                        <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                          Nonaktif
                        </span>
                      )}
                      {effectivePlan === "BUSINESS" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                          <Crown className="h-3 w-3" /> BIZ {days !== null ? `• ${days}h` : "• Life"}
                        </span>
                      ) : effectivePlan === "PRO" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          <Crown className="h-3 w-3" /> PRO {days !== null ? `• ${days}h` : "• Life"}
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          BASIC
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs">
                    <div>
                      <span className="text-[10px] uppercase text-slate-400">PIN Aktivasi</span>
                      <div className="font-mono font-bold tracking-wider text-slate-800">
                        {card.activationCode}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyText(card.activationCode, `mpin-${card.id}`)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                      >
                        {copiedId === `mpin-${card.id}` ? "Disalin ✓" : "Salin PIN"}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText(fullUrl, `murl-${card.id}`)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                      >
                        {copiedId === `murl-${card.id}` ? "Disalin ✓" : "URL"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setQrCard(card)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                      >
                        QR
                      </button>
                    </div>
                  </div>

                  {card.owner && (
                    <div className="text-xs">
                      <span className="font-bold text-slate-900">
                        {card.businessName || "(Belum dinamai)"}
                      </span>{" "}
                      <span className="text-slate-500">
                        • {card.owner.name} ({card.owner.email})
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        disabled={busyId === card.id}
                        onClick={() => handlePlanChange(card, "pro_30d")}
                        className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-800"
                      >
                        PRO +30h
                      </button>
                      <button
                        type="button"
                        disabled={busyId === card.id}
                        onClick={() => handlePlanChange(card, "pro_1y")}
                        className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-800"
                      >
                        PRO +1th
                      </button>
                      <button
                        type="button"
                        disabled={busyId === card.id}
                        onClick={() => handlePlanChange(card, "biz_30d")}
                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-800"
                      >
                        BIZ +30h
                      </button>
                      <button
                        type="button"
                        disabled={busyId === card.id}
                        onClick={() => handlePlanChange(card, "biz_1y")}
                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-800"
                      >
                        BIZ +1th
                      </button>
                      <button
                        type="button"
                        disabled={busyId === card.id}
                        onClick={() => handlePlanChange(card, "biz_lifetime")}
                        className="rounded-lg border border-purple-200 bg-purple-50 px-2 py-1 text-[10px] font-semibold text-purple-800"
                      >
                        BIZ Life
                      </button>
                      {effectivePlan !== "BASIC" && (
                        <button
                          type="button"
                          disabled={busyId === card.id}
                          onClick={() => handlePlanChange(card, "basic")}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600"
                        >
                          Basic
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Link
                        href={`/c/${card.slug}`}
                        target="_blank"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                      {card.status !== "UNACTIVATED" && (
                        <button
                          type="button"
                          disabled={busyId === card.id}
                          onClick={() => handleToggleStatus(card)}
                          className="rounded-lg border border-slate-200 p-1.5 text-amber-600"
                        >
                          <Power className="h-4 w-4" />
                        </button>
                      )}
                      {card.owner && (
                        <button
                          type="button"
                          disabled={busyId === card.id}
                          onClick={() => handleResetOwnerPassword(card)}
                          className="rounded-lg border border-slate-200 p-1.5 text-blue-600"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === card.id}
                        onClick={() => handleReset(card)}
                        className="rounded-lg border border-slate-200 p-1.5 text-indigo-600"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === card.id}
                        onClick={() => handleDelete(card)}
                        className="rounded-lg border border-red-200 p-1.5 text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {filteredCards.length === 0 && (
              <div className="px-4 py-10 text-center text-sm text-slate-400">
                Tidak ada kartu yang cocok dengan pencarian/filter Anda.
              </div>
            )}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="w-10 px-3 py-3">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAllFiltered}
                      title="Pilih semua kartu yang tampil"
                      className="h-4 w-4 rounded border-slate-300 text-blue-600"
                    />
                  </th>
                  <th className="px-4 py-3">Kartu & URL NFC</th>
                  <th className="px-4 py-3">PIN Aktivasi</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Paket (Basic / Pro)</th>
                  <th className="px-4 py-3">Pemilik / Usaha</th>
                  <th className="px-4 py-3">Statistik</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCards.map((card) => {
                  const fullUrl = `${origin}/c/${card.slug}`;
                  return (
                    <tr
                      key={card.id}
                      className={`hover:bg-slate-50/70 ${selectedSet.has(card.id) ? "bg-blue-50/40" : ""}`}
                    >
                      <td className="px-3 py-3.5">
                        <input
                          type="checkbox"
                          checked={selectedSet.has(card.id)}
                          onChange={() => toggleSelectCard(card.id)}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600"
                        />
                      </td>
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
                        {(() => {
                          const effectivePlan = getEffectivePlan(card);
                          const days = getPlanRemainingDays(card.planExpiresAt);
                          return (
                            <div className="space-y-1.5">
                              <div>
                                {effectivePlan === "BUSINESS" ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
                                    <Crown className="h-3 w-3" />
                                    BUSINESS {days !== null ? `• ${days}h` : "• Lifetime"}
                                  </span>
                                ) : effectivePlan === "PRO" ? (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                                    <Crown className="h-3 w-3" />
                                    PRO {days !== null ? `• ${days}h` : "• Lifetime"}
                                  </span>
                                ) : (
                                  <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                                    BASIC
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-1">
                                <button
                                  type="button"
                                  disabled={busyId === card.id}
                                  onClick={() => handlePlanChange(card, "pro_30d")}
                                  className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-40"
                                >
                                  PRO+30h
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === card.id}
                                  onClick={() => handlePlanChange(card, "pro_1y")}
                                  className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-40"
                                >
                                  PRO+1th
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === card.id}
                                  onClick={() => handlePlanChange(card, "biz_30d")}
                                  className="rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800 hover:bg-indigo-100 disabled:opacity-40"
                                >
                                  BIZ+30h
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === card.id}
                                  onClick={() => handlePlanChange(card, "biz_1y")}
                                  className="rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800 hover:bg-indigo-100 disabled:opacity-40"
                                >
                                  BIZ+1th
                                </button>
                                <button
                                  type="button"
                                  disabled={busyId === card.id}
                                  onClick={() => handlePlanChange(card, "biz_lifetime")}
                                  className="rounded border border-purple-200 bg-purple-50 px-1.5 py-0.5 text-[10px] font-semibold text-purple-800 hover:bg-purple-100 disabled:opacity-40"
                                >
                                  BIZ Life
                                </button>
                                {effectivePlan !== "BASIC" && (
                                  <button
                                    type="button"
                                    disabled={busyId === card.id}
                                    onClick={() => handlePlanChange(card, "basic")}
                                    className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                                  >
                                    Basic
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })()}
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
                          {card.owner && (
                            <button
                              type="button"
                              disabled={busyId === card.id}
                              onClick={() => handleResetOwnerPassword(card)}
                              title="Reset password akun owner"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40"
                            >
                              <KeyRound className="h-4 w-4" />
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
                {filteredCards.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-400">
                      Tidak ada kartu yang cocok dengan pencarian/filter Anda.
                    </td>
                  </tr>
                )}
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

      {resetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">Password Owner Direset</h3>
                <p className="text-xs text-slate-500">
                  Kirim info login sementara ini ke owner via WhatsApp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResetModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="my-4 space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs text-slate-800">
              <div>
                <span className="text-slate-500">Nama:</span> {resetModal.name}
              </div>
              <div>
                <span className="text-slate-500">Email:</span> <strong>{resetModal.email}</strong>
              </div>
              {resetModal.username && (
                <div>
                  <span className="text-slate-500">Username:</span>{" "}
                  <strong>{resetModal.username}</strong>
                </div>
              )}
              <div>
                <span className="text-slate-500">Password Baru:</span>{" "}
                <strong className="text-blue-700">{resetModal.tempPassword}</strong>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const text = `Halo ${resetModal.name}, berikut akses login TapTic Anda:\n• Email: ${resetModal.email}${
                  resetModal.username ? `\n• Username: ${resetModal.username}` : ""
                }\n• Password sementara: ${resetModal.tempPassword}\n\nSilakan login di ${origin}/login lalu ubah password di menu Profil.`;
                copyText(text, "reset-msg");
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              {copiedId === "reset-msg" ? (
                <>
                  <Check className="h-4 w-4" /> Pesan Disalin!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" /> Salin Pesan untuk WA Owner
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {confirmModalElement}
    </div>
  );
}
