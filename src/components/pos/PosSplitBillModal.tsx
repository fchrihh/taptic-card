"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  CheckCircle2,
  Loader2,
  QrCode,
  Split,
  Users,
  X,
  ListChecks,
} from "lucide-react";
import { generateDynamicQris, isValidQrisPayload } from "@/lib/qris";
import {
  PAYMENT_LABELS,
  rp,
  type PaymentMethod,
  type PosCardInfo,
  type PosOrder,
} from "@/lib/pos";

interface SplitPart {
  index: number;
  amount: number;
  method: PaymentMethod;
  paid: boolean;
}

export default function PosSplitBillModal({
  card,
  order,
  onClose,
  onComplete,
}: {
  card: PosCardInfo;
  order: PosOrder;
  onClose: () => void;
  onComplete: (
    primaryMethod: PaymentMethod,
    splitSummaryNote: string,
    paymentBreakdownJson?: string
  ) => Promise<void>;
}) {
  const [mode, setMode] = useState<"EQUAL" | "ITEM">("EQUAL");
  const [ways, setWays] = useState(2);
  const [parts, setParts] = useState<SplitPart[]>([]);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [paidItemIds, setPaidItemIds] = useState<string[]>([]);
  const [itemPayMethod, setItemPayMethod] = useState<PaymentMethod>("CASH");
  const [itemPaymentsLog, setItemPaymentsLog] = useState<
    { amount: number; method: PaymentMethod }[]
  >([]);
  const [qrAmount, setQrAmount] = useState<number | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [busy, setBusy] = useState(false);

  const hasDynamic = isValidQrisPayload(card.qrisPayload);

  // Build equal split parts whenever `ways` changes
  useEffect(() => {
    const base = Math.floor(order.totalAmount / ways);
    const remainder = order.totalAmount - base * ways;
    setParts(
      Array.from({ length: ways }, (_, i) => ({
        index: i + 1,
        amount: i === ways - 1 ? base + remainder : base,
        method: "CASH",
        paid: false,
      }))
    );
  }, [ways, order.totalAmount]);

  // Generate Dynamic QRIS preview when cashier clicks QR on a split portion
  useEffect(() => {
    if (!qrAmount || qrAmount <= 0 || !hasDynamic) {
      setQrDataUrl("");
      return;
    }
    const dyn = generateDynamicQris(card.qrisPayload, qrAmount);
    if (!dyn) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(dyn, {
      width: 280,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [qrAmount, hasDynamic, card.qrisPayload]);

  const equalAllPaid = parts.length > 0 && parts.every((p) => p.paid);
  const equalPaidTotal = parts.filter((p) => p.paid).reduce((s, p) => s + p.amount, 0);

  // Item split calculations (proportional adjustment if order has tax/service/discount)
  const itemsRawSum = useMemo(
    () => Math.max(1, order.items.reduce((s, it) => s + it.subtotal, 0)),
    [order.items]
  );

  const unpaidItems = useMemo(
    () => order.items.filter((it) => !paidItemIds.includes(it.id)),
    [order.items, paidItemIds]
  );

  const selectedItemsTotal = useMemo(() => {
    if (selectedItemIds.length === 0) return 0;
    const allRemainingSelected =
      unpaidItems.length > 0 && unpaidItems.every((it) => selectedItemIds.includes(it.id));
    if (allRemainingSelected) {
      const alreadyLogged = itemPaymentsLog.reduce((s, l) => s + l.amount, 0);
      return Math.max(0, order.totalAmount - alreadyLogged);
    }
    const raw = order.items
      .filter((it) => selectedItemIds.includes(it.id))
      .reduce((s, it) => s + it.subtotal, 0);
    return Math.round((raw / itemsRawSum) * order.totalAmount);
  }, [selectedItemIds, unpaidItems, itemPaymentsLog, order.items, order.totalAmount, itemsRawSum]);

  const itemAllPaid = unpaidItems.length === 0 && order.items.length > 0;

  function markSelectedItemsPaid() {
    if (selectedItemIds.length === 0 || selectedItemsTotal <= 0) return;
    setPaidItemIds((prev) => [...prev, ...selectedItemIds]);
    setItemPaymentsLog((prev) => [...prev, { amount: selectedItemsTotal, method: itemPayMethod }]);
    setSelectedItemIds([]);
    setQrAmount(null);
  }

  async function handleFinishSplit() {
    setBusy(true);
    try {
      const list =
        mode === "EQUAL"
          ? parts.map((p) => ({ amount: p.amount, method: p.method }))
          : itemPaymentsLog;
      const counts = new Map<PaymentMethod, number>();
      const totalsByMethod: Record<string, number> = {};
      list.forEach((p) => {
        counts.set(p.method, (counts.get(p.method) || 0) + 1);
        totalsByMethod[p.method] = (totalsByMethod[p.method] || 0) + p.amount;
      });
      const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
      const primaryMethod: PaymentMethod = sorted[0]?.[0] || "CASH";
      const summaryParts = sorted
        .map(([m, c]) => `${c}x ${PAYMENT_LABELS[m] || m}`)
        .join(", ");
      const tag = `[Split Bill ${list.length} bag: ${summaryParts}]`;
      const combinedNotes = (order.notes ? `${order.notes} ${tag}` : tag).slice(0, 300);
      await onComplete(primaryMethod, combinedNotes, JSON.stringify(totalsByMethod));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/70 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-extrabold">
              <Split className="h-5 w-5 text-indigo-600" />
              Split Bill — {order.orderCode}
            </h3>
            <p className="text-xs text-slate-500">
              {order.customerName}
              {order.tableNumber ? ` • Meja ${order.tableNumber}` : ""} • Total{" "}
              <strong className="text-slate-900">{rp(order.totalAmount)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("EQUAL");
              setQrAmount(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              mode === "EQUAL" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600"
            }`}
          >
            <Users className="h-3.5 w-3.5" /> Bagi Rata (N Orang)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("ITEM");
              setQrAmount(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              mode === "ITEM" ? "bg-white text-indigo-700 shadow-xs" : "text-slate-600"
            }`}
          >
            <ListChecks className="h-3.5 w-3.5" /> Pilih per Item
          </button>
        </div>

        {/* Optional Dynamic QRIS Preview for active portion */}
        {qrAmount && qrAmount > 0 && (
          <div className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-center">
            <div className="flex items-center justify-between text-xs font-bold text-indigo-900">
              <span>QRIS Dinamis Porsi Split</span>
              <button
                type="button"
                onClick={() => setQrAmount(null)}
                className="text-indigo-600 underline"
              >
                Tutup QR
              </button>
            </div>
            <div className="mt-1 text-lg font-extrabold text-indigo-950">{rp(qrAmount)}</div>
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QRIS Split"
                className="mx-auto mt-2 h-44 w-44 rounded-xl bg-white p-2 shadow-xs"
              />
            ) : (
              <p className="mt-2 text-[11px] text-slate-600">
                QRIS Dinamis belum aktif. Gunakan QRIS statis toko untuk nominal {rp(qrAmount)}.
              </p>
            )}
          </div>
        )}

        {mode === "EQUAL" ? (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
              <span className="text-xs font-bold text-slate-700">Bagi menjadi berapa orang?</span>
              <div className="flex items-center gap-1">
                {[2, 3, 4, 5, 6].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setWays(n)}
                    className={`h-8 w-8 rounded-lg text-xs font-extrabold transition ${
                      ways === n
                        ? "bg-indigo-600 text-white"
                        : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {parts.map((part, idx) => (
                <div
                  key={part.index}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 transition ${
                    part.paid
                      ? "border-emerald-300 bg-emerald-50/70"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold text-slate-500">Orang #{part.index}</div>
                    <div className="text-sm font-extrabold text-slate-900">{rp(part.amount)}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={part.method}
                      disabled={part.paid}
                      onChange={(e) => {
                        const next = [...parts];
                        next[idx] = { ...next[idx], method: e.target.value as PaymentMethod };
                        setParts(next);
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-bold"
                    >
                      <option value="CASH">Tunai</option>
                      <option value="QRIS">QRIS</option>
                      <option value="TRANSFER">Transfer</option>
                      <option value="CARD">EDC</option>
                    </select>
                    {part.method === "QRIS" && !part.paid && (
                      <button
                        type="button"
                        onClick={() => setQrAmount(part.amount)}
                        title="Tampilkan QRIS Dinamis"
                        className="rounded-lg border border-indigo-200 bg-indigo-50 p-1.5 text-indigo-700 hover:bg-indigo-100"
                      >
                        <QrCode className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...parts];
                        next[idx] = { ...next[idx], paid: !next[idx].paid };
                        setParts(next);
                      }}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-extrabold ${
                        part.paid
                          ? "bg-emerald-600 text-white"
                          : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {part.paid ? "Lunas ✓" : "Tandai Bayar"}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-100 px-3 py-2 text-xs">
              <span className="text-slate-600">Terbayar:</span>
              <span className="font-extrabold text-slate-900">
                {rp(equalPaidTotal)} / {rp(order.totalAmount)}
              </span>
            </div>

            <button
              type="button"
              disabled={!equalAllPaid || busy}
              onClick={handleFinishSplit}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-40"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              {equalAllPaid
                ? "Selesaikan Split Bill & Tandai Lunas"
                : "Tandai Semua Orang Lunas Dulu"}
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <p className="text-[11px] text-slate-500">
              Centang item yang akan dibayar oleh orang pertama, pilih metode bayar, lalu klik{" "}
              <strong>Tandai Porsi Lunas</strong> hingga semua item selesai.
            </p>

            <div className="space-y-1.5">
              {order.items.map((it) => {
                const isPaid = paidItemIds.includes(it.id);
                const isChecked = selectedItemIds.includes(it.id);
                return (
                  <label
                    key={it.id}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-2.5 text-xs ${
                      isPaid
                        ? "border-emerald-200 bg-emerald-50/70 opacity-70"
                        : isChecked
                        ? "border-indigo-400 bg-indigo-50/60"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        disabled={isPaid}
                        checked={isPaid || isChecked}
                        onChange={() => {
                          if (isPaid) return;
                          setSelectedItemIds((prev) =>
                            prev.includes(it.id)
                              ? prev.filter((x) => x !== it.id)
                              : [...prev, it.id]
                          );
                        }}
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                      />
                      <span className={isPaid ? "line-through text-slate-500" : "font-bold"}>
                        {it.quantity}x {it.productName}
                      </span>
                    </div>
                    <span className="font-extrabold">
                      {isPaid ? "Lunas ✓" : rp(it.subtotal)}
                    </span>
                  </label>
                );
              })}
            </div>

            {!itemAllPaid && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600">Subtotal Item Dipilih:</span>
                  <span className="text-base font-extrabold text-indigo-700">
                    {rp(selectedItemsTotal)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={itemPayMethod}
                    onChange={(e) => setItemPayMethod(e.target.value as PaymentMethod)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold"
                  >
                    <option value="CASH">Tunai</option>
                    <option value="QRIS">QRIS</option>
                    <option value="TRANSFER">Transfer</option>
                    <option value="CARD">EDC</option>
                  </select>
                  {itemPayMethod === "QRIS" && selectedItemsTotal > 0 && (
                    <button
                      type="button"
                      onClick={() => setQrAmount(selectedItemsTotal)}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-xs font-bold text-indigo-700"
                    >
                      <QrCode className="h-3.5 w-3.5" /> QRIS
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={selectedItemIds.length === 0}
                    onClick={markSelectedItemsPaid}
                    className="ml-auto rounded-lg bg-indigo-600 px-3 py-2 text-xs font-extrabold text-white hover:bg-indigo-700 disabled:opacity-40"
                  >
                    Tandai Porsi Lunas
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={!itemAllPaid || busy}
              onClick={handleFinishSplit}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-40"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              {itemAllPaid
                ? "Selesaikan Split Bill & Tandai Lunas"
                : `Sisa ${unpaidItems.length} item belum ditandai lunas`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
