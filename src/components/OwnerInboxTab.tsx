"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Inbox,
  Mail,
  MessageCircle,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { normalizeWhatsApp } from "@/lib/utils";
import { useConfirmDialog } from "./ConfirmModal";

interface SubmissionItem {
  id: string;
  formTitle: string;
  senderName: string;
  senderContact: string;
  entries: { label: string; value: string }[];
  status: "NEW" | "READ" | "DONE";
  createdAt: string;
}

export default function OwnerInboxTab({
  cardId,
  onUnreadCountChange,
}: {
  cardId: string;
  onUnreadCountChange?: (count: number) => void;
}) {
  const { askConfirm, confirmModalElement } = useConfirmDialog();
  const [items, setItems] = useState<SubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/owner/cards/${cardId}/forms`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal memuat pesan masuk");
        return;
      }
      setItems(Array.isArray(data.submissions) ? data.submissions : []);
      if (onUnreadCountChange && typeof data.unreadCount === "number") {
        onUnreadCountChange(data.unreadCount);
      }
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setLoading(false);
    }
  }, [cardId, onUnreadCountChange]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(submissionId: string, status: "NEW" | "READ" | "DONE") {
    setBusyId(submissionId);
    try {
      const res = await fetch(`/api/owner/cards/${cardId}/forms`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId, status }),
      });
      if (res.ok) {
        setItems((prev) => {
          const next = prev.map((it) => (it.id === submissionId ? { ...it, status } : it));
          if (onUnreadCountChange) {
            onUnreadCountChange(next.filter((x) => x.status === "NEW").length);
          }
          return next;
        });
      }
    } finally {
      setBusyId(null);
    }
  }

  function confirmDelete(item: SubmissionItem) {
    askConfirm({
      title: "Hapus Pesan Masuk?",
      description: `Pesan dari "${item.senderName || "Pengunjung"}" (${item.formTitle}) akan dihapus permanen.`,
      confirmLabel: "Ya, Hapus",
      variant: "danger",
      icon: "trash",
      onConfirm: async () => {
        setBusyId(item.id);
        try {
          const res = await fetch(
            `/api/owner/cards/${cardId}/forms?submissionId=${encodeURIComponent(item.id)}`,
            { method: "DELETE" }
          );
          if (res.ok) {
            setItems((prev) => {
              const next = prev.filter((x) => x.id !== item.id);
              if (onUnreadCountChange) {
                onUnreadCountChange(next.filter((x) => x.status === "NEW").length);
              }
              return next;
            });
          }
        } finally {
          setBusyId(null);
        }
      },
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Mail className="h-4 w-4 text-blue-600" />
            Kotak Masuk Formulir Website
          </h2>
          <p className="text-xs text-slate-500">
            Semua pesan dari blok Formulir di website Anda tersimpan di sini sekaligus dikirim ke email Anda.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Muat Ulang
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="space-y-2.5">
          {[0, 1, 2].map((k) => (
            <div key={k} className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-slate-100/70" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
          <Inbox className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-2.5 text-sm font-bold text-slate-700">Belum ada pesan formulir masuk</p>
          <p className="mt-1 text-xs text-slate-500">
            Tambahkan blok <strong>Formulir Booking / Kontak</strong> di Website Builder untuk mulai menerima pesan langsung di sini.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const waDigits = normalizeWhatsApp(item.senderContact);
            const waReplyUrl =
              waDigits.length >= 9
                ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
                    `Halo ${item.senderName || "Kak"}, terima kasih telah menghubungi kami melalui formulir "${item.formTitle}".`
                  )}`
                : "";
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 transition ${
                  item.status === "NEW"
                    ? "border-blue-200 bg-blue-50/30"
                    : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-slate-900">
                        {item.senderName || "Pengunjung Website"}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          item.status === "NEW"
                            ? "bg-blue-600 text-white"
                            : item.status === "DONE"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.status === "NEW"
                          ? "Baru"
                          : item.status === "DONE"
                            ? "Selesai"
                            : "Dibaca"}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {item.formTitle} •{" "}
                      {new Date(item.createdAt).toLocaleString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {waReplyUrl && (
                      <a
                        href={waReplyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          if (item.status === "NEW") updateStatus(item.id, "READ");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> Balas WA
                      </a>
                    )}
                    {item.status !== "DONE" && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => updateStatus(item.id, "DONE")}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Tandai Selesai
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => confirmDelete(item)}
                      aria-label="Hapus pesan"
                      title="Hapus pesan"
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <dl className="mt-3 grid gap-2 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
                  {item.entries.map((entry, idx) => (
                    <div key={idx} className="min-w-0">
                      <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                        {entry.label}
                      </dt>
                      <dd className="mt-0.5 whitespace-pre-line break-words font-medium text-slate-800">
                        {entry.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
      )}

      {confirmModalElement}
    </div>
  );
}
