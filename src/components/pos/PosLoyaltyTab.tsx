"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, CheckCircle2, Gift, Loader2, Plus, RefreshCw, Search, Stamp } from "lucide-react";
import { useConfirmDialog } from "@/components/ConfirmModal";
import { rp, type PosCardInfo } from "@/lib/pos";

interface LoyaltyMemberRow {
  id: string;
  phone: string;
  name: string;
  stamps: number;
  totalStamps: number;
  redeemedCount: number;
  lastStampAt: string | null;
}

interface LoyaltyConfig {
  enableLoyalty: boolean;
  target: number;
  reward: string;
  minOrder: number;
}

export default function PosLoyaltyTab({
  card,
  active,
  embedded = false,
}: {
  card: { id: string };
  active: boolean;
  embedded?: boolean;
}) {
  const { askConfirm, confirmModalElement } = useConfirmDialog();
  const [config, setConfig] = useState<LoyaltyConfig>({
    enableLoyalty: false,
    target: 10,
    reward: "Gratis 1 Menu Pilihan",
    minOrder: 0,
  });
  const [members, setMembers] = useState<LoyaltyMemberRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [countInput, setCountInput] = useState(1);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : "";
      const res = await fetch(`/api/owner/cards/${card.id}/pos/loyalty${q}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.config) setConfig(data.config);
        setMembers(Array.isArray(data.members) ? data.members : []);
      }
    } finally {
      setLoading(false);
    }
  }, [card.id, search]);

  useEffect(() => {
    if (active) load();
  }, [active, load]);

  async function handleAddStamp(e: React.FormEvent) {
    e.preventDefault();
    if (!phoneInput.trim()) return;
    setBusy(true);
    setError("");
    setToast("");
    try {
      const res = await fetch(`/api/owner/cards/${card.id}/pos/loyalty`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add",
          phone: phoneInput.trim(),
          name: nameInput.trim(),
          count: countInput,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal menambah stamp");
        return;
      }
      setToast(data.message || "Stamp ditambahkan!");
      setPhoneInput("");
      setNameInput("");
      setCountInput(1);
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function quickAdd(member: LoyaltyMemberRow) {
    setBusy(true);
    setError("");
    setToast("");
    try {
      const res = await fetch(`/api/owner/cards/${card.id}/pos/loyalty`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add",
          phone: member.phone,
          name: member.name,
          count: 1,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal menambah stamp");
        return;
      }
      setToast(`+1 stamp untuk ${member.name || member.phone}`);
      await load();
    } finally {
      setBusy(false);
    }
  }

  function handleRedeem(member: LoyaltyMemberRow) {
    askConfirm({
      title: "Tukar Hadiah Stamp?",
      description: `${member.name || member.phone} akan menukarkan ${config.target} stamp dengan hadiah "${config.reward}".`,
      confirmLabel: "Ya, Tukar Hadiah",
      variant: "warning",
      icon: "danger",
      onConfirm: async () => {
        setBusy(true);
        setError("");
        setToast("");
        try {
          const res = await fetch(`/api/owner/cards/${card.id}/pos/loyalty`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "redeem", phone: member.phone }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            setError(data.error || "Gagal menukar hadiah");
            return;
          }
          setToast(data.message || "Hadiah berhasil ditukar!");
          await load();
        } finally {
          setBusy(false);
        }
      },
    });
  }

  return (
    <div className={embedded ? "space-y-4" : "flex-1 overflow-y-auto p-3 sm:p-4"}>
      <div className={embedded ? "space-y-4" : "mx-auto max-w-5xl space-y-4"}>
        {/* Program Info Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-purple-50 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold text-indigo-950">
                  Kartu Stamp &amp; Member Digital
                </h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    config.enableLoyalty
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {config.enableLoyalty ? "Aktif di Kartu Publik" : "Belum Aktif di Kartu Publik"}
                </span>
              </div>
              <p className="text-xs text-indigo-900/75">
                Target: <strong>{config.target} stamp</strong> → Hadiah:{" "}
                <strong>{config.reward}</strong>
                {config.minOrder > 0 ? ` (Min. belanja ${rp(config.minOrder)})` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-bold text-indigo-800 hover:bg-indigo-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Segarkan
          </button>
        </div>

        {toast && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {toast}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        {/* Quick Add Stamp Form */}
        <form
          onSubmit={handleAddStamp}
          className="grid gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-4">
            <label className="mb-1 block text-[11px] font-bold text-slate-700">
              No. HP / WhatsApp Pelanggan *
            </label>
            <input
              type="tel"
              required
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="0812xxxxxxxx"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="mb-1 block text-[11px] font-bold text-slate-700">
              Nama Pelanggan (Opsional)
            </label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Contoh: Budi"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
            />
          </div>
          <div className="sm:col-span-1">
            <label className="mb-1 block text-[11px] font-bold text-slate-700">Jml</label>
            <input
              type="number"
              min={1}
              max={20}
              value={countInput}
              onChange={(e) => setCountInput(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-center text-sm font-bold"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Stamp className="h-4 w-4" />}
              Beri Stamp
            </button>
          </div>
        </form>

        {/* Search & Members List */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-slate-900">
              Daftar Member ({members.length})
            </h3>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari no. HP atau nama..."
                className="w-full rounded-xl border border-slate-300 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {loading && members.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" /> Memuat data member...
            </div>
          ) : members.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Belum ada member terdaftar. Tambahkan stamp pertama di atas atau transaksi dengan no.
              HP pelanggan akan otomatis mendapat stamp!
            </div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {members.map((m) => {
                const canRedeem = m.stamps >= config.target;
                const pct = Math.min(100, Math.round((m.stamps / config.target) * 100));
                return (
                  <div
                    key={m.id}
                    className={`rounded-2xl border p-3.5 ${
                      canRedeem
                        ? "border-emerald-300 bg-emerald-50/50"
                        : "border-slate-200 bg-slate-50/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-slate-900">
                          {m.name || "Pelanggan"}
                        </div>
                        <div className="font-mono text-xs text-slate-500">{m.phone}</div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                          canRedeem
                            ? "bg-emerald-600 text-white"
                            : "bg-indigo-100 text-indigo-800"
                        }`}
                      >
                        {m.stamps} / {config.target} Stamp
                      </span>
                    </div>

                    <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all ${
                          canRedeem ? "bg-emerald-500" : "bg-indigo-500"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500">
                        Total: {m.totalStamps} • Ditukar: {m.redeemedCount}x
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => quickAdd(m)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 hover:bg-indigo-50"
                        >
                          <Plus className="h-3 w-3" /> 1 Stamp
                        </button>
                        {canRedeem && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRedeem(m)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-emerald-700"
                          >
                            <Gift className="h-3 w-3" /> Tukar Hadiah
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {confirmModalElement}
    </div>
  );
}
