"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Banknote,
  QrCode,
  Landmark,
  CreditCard,
  X,
  Loader2,
  CheckCircle2,
  Printer,
  MessageCircle,
  Mail,
  Send,
  Bluetooth,
  Bike,
} from "lucide-react";
import { generateDynamicQris, isValidQrisPayload } from "@/lib/qris";
import {
  isBluetoothPrintSupported,
  printReceiptBluetooth,
  printReceiptRawBt,
} from "@/lib/thermal-bt";
import {
  PAYMENT_LABELS,
  buildReceiptText,
  printReceipt,
  rp,
  type PaymentMethod,
  type PosCardInfo,
  type PosOrder,
} from "@/lib/pos";
import { normalizeWhatsApp } from "@/lib/utils";

const METHOD_ICONS: Record<PaymentMethod, React.ReactNode> = {
  CASH: <Banknote className="h-4 w-4" />,
  QRIS: <QrCode className="h-4 w-4" />,
  TRANSFER: <Landmark className="h-4 w-4" />,
  CARD: <CreditCard className="h-4 w-4" />,
  OJOL: <Bike className="h-4 w-4" />,
};

const METHODS: PaymentMethod[] = ["CASH", "QRIS", "TRANSFER", "CARD"];

export function PosPayModal({
  card,
  total,
  title = "Pembayaran",
  subtitle,
  defaultMethod = "CASH",
  confirmLabel = "Terima Pembayaran",
  onClose,
  onConfirm,
}: {
  card: PosCardInfo;
  total: number;
  title?: string;
  subtitle?: string;
  defaultMethod?: PaymentMethod;
  confirmLabel?: string;
  onClose: () => void;
  onConfirm: (method: PaymentMethod, cashReceived: number) => Promise<void>;
}) {
  const [method, setMethod] = useState<PaymentMethod>(defaultMethod);
  const [received, setReceived] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const hasDynamic = isValidQrisPayload(card.qrisPayload);

  useEffect(() => {
    if (method !== "QRIS" || !hasDynamic) {
      setQrDataUrl("");
      return;
    }
    const dyn = generateDynamicQris(card.qrisPayload, total);
    if (!dyn) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(dyn, { width: 320, margin: 2, color: { dark: "#0f172a", light: "#ffffff" } })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [method, hasDynamic, card.qrisPayload, total]);

  const quick = useMemo(() => {
    const set = new Set<number>([total]);
    [5000, 10000, 20000, 50000, 100000].forEach((step) => set.add(Math.ceil(total / step) * step));
    return Array.from(set)
      .sort((a, b) => a - b)
      .slice(0, 5);
  }, [total]);

  const receivedNum = Number(received.replace(/\D/g, "")) || 0;
  const effectiveReceived = receivedNum > 0 ? receivedNum : total;
  const change = effectiveReceived - total;
  const canConfirm = method !== "CASH" || effectiveReceived >= total;

  async function handleConfirm() {
    setBusy(true);
    setError("");
    try {
      await onConfirm(method, method === "CASH" ? effectiveReceived : 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memproses pembayaran");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/70 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="my-4 rounded-2xl bg-slate-900 p-4 text-center text-white">
          <div className="text-[11px] uppercase tracking-wider text-slate-400">Total Tagihan</div>
          <div className="text-3xl font-extrabold">{rp(total)}</div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {METHODS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={`flex flex-col items-center gap-1 rounded-xl border-2 px-2 py-2.5 text-[11px] font-bold transition ${
                method === m
                  ? "border-blue-600 bg-blue-50 text-blue-800"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {METHOD_ICONS[m]}
              {PAYMENT_LABELS[m]}
            </button>
          ))}
        </div>

        <div className="mt-4">
          {method === "CASH" && (
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-700">Uang Diterima</label>
              <input
                type="text"
                inputMode="numeric"
                value={received ? receivedNum.toLocaleString("id-ID") : ""}
                onChange={(e) => setReceived(e.target.value)}
                placeholder={`Kosongkan jika uang pas (${rp(total)})`}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-lg font-bold outline-none focus:border-blue-500"
              />
              <div className="flex flex-wrap gap-1.5">
                {quick.map((amt, idx) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setReceived(String(amt))}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                  >
                    {idx === 0 && amt === total ? "Uang Pas" : rp(amt)}
                  </button>
                ))}
              </div>
              <div
                className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-extrabold ${
                  change >= 0 ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"
                }`}
              >
                <span>{change >= 0 ? "Kembalian" : "Kurang"}</span>
                <span className="text-xl">{rp(Math.abs(change))}</span>
              </div>
            </div>
          )}

          {method === "QRIS" && (
            <div className="space-y-2 text-center">
              {qrDataUrl ? (
                <>
                  <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-50 p-3">
                    <img src={qrDataUrl} alt="QRIS Dinamis" className="h-56 w-56 rounded-lg bg-white p-2" />
                  </div>
                  <p className="text-xs text-slate-500">
                    QRIS Dinamis — nominal <strong>{rp(total)}</strong> terisi otomatis. Minta pelanggan
                    scan lalu konfirmasi setelah notifikasi pembayaran masuk.
                  </p>
                </>
              ) : card.qrisImageUrl ? (
                <>
                  <div className="inline-flex rounded-2xl border border-slate-200 bg-slate-50 p-3">
                    <img src={card.qrisImageUrl} alt="QRIS Toko" className="max-h-56 w-auto rounded-lg" />
                  </div>
                  <p className="text-xs text-amber-700">
                    QRIS statis: pelanggan perlu mengetik nominal <strong>{rp(total)}</strong> sendiri.
                  </p>
                </>
              ) : (
                <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                  QRIS toko belum diatur. Upload foto QRIS di Dashboard → tab Promo &amp; QRIS.
                </p>
              )}
            </div>
          )}

          {method === "TRANSFER" && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              {card.bankAccountNumber ? (
                <>
                  <div className="text-xs text-slate-500">{card.bankName || "Rekening"}</div>
                  <div className="font-mono text-xl font-extrabold">{card.bankAccountNumber}</div>
                  {card.bankAccountHolder && (
                    <div className="text-xs text-slate-600">a.n. {card.bankAccountHolder}</div>
                  )}
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  Rekening belum diatur di Dashboard. Konfirmasi setelah transfer diterima.
                </p>
              )}
            </div>
          )}

          {method === "CARD" && (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
              Proses pembayaran melalui mesin EDC, lalu tekan tombol konfirmasi setelah transaksi berhasil.
            </p>
          )}
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={busy || !canConfirm}
          onClick={handleConfirm}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          {busy ? "Memproses..." : confirmLabel}
        </button>
      </div>
    </div>
  );
}

export function PaidModal({
  order,
  card,
  onClose,
  closeLabel = "Selesai",
}: {
  order: PosOrder;
  card: PosCardInfo;
  onClose: () => void;
  closeLabel?: string;
}) {
  const wa = normalizeWhatsApp(order.customerPhone);
  const [emailInput, setEmailInput] = useState(order.customerEmail || "");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [btPrinting, setBtPrinting] = useState(false);
  const [btStatus, setBtStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const btSupported = isBluetoothPrintSupported();

  async function handleBluetoothPrint() {
    setBtPrinting(true);
    setBtStatus(null);
    try {
      const printerName = await printReceiptBluetooth(order, card);
      setBtStatus({ type: "ok", text: `Berhasil dicetak ke ${printerName}` });
    } catch (err) {
      setBtStatus({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal mencetak via Bluetooth",
      });
    } finally {
      setBtPrinting(false);
    }
  }

  async function handleSendEmail(e: React.FormEvent) {
    e.preventDefault();
    const target = emailInput.trim();
    if (!target) return;
    setSendingEmail(true);
    setEmailStatus(null);
    try {
      const res = await fetch(`/api/owner/cards/${card.id}/pos/orders/${order.id}/send-receipt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: target }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setEmailStatus({ type: "err", text: data.error || "Gagal mengirim email struk" });
      } else {
        setEmailStatus({ type: "ok", text: `Struk terkirim ke ${data.email || target}` });
      }
    } catch {
      setEmailStatus({ type: "err", text: "Gagal terhubung ke server" });
    } finally {
      setSendingEmail(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs">
      <div className="max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-6 text-center text-slate-900 shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h3 className="mt-3 text-lg font-extrabold">Struk Pesanan</h3>
        <p className="font-mono text-sm font-bold text-slate-500">{order.orderCode}</p>
        <div className="mt-3 text-3xl font-extrabold">{rp(order.totalAmount)}</div>
        <div className="text-xs text-slate-500">
          {PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}
        </div>

        {order.paymentMethod === "CASH" && order.cashReceived > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-2 text-left text-xs">
            <div className="rounded-xl bg-slate-50 p-2.5">
              <div className="text-slate-500">Diterima</div>
              <div className="font-extrabold">{rp(order.cashReceived)}</div>
            </div>
            <div className="rounded-xl bg-emerald-50 p-2.5">
              <div className="text-emerald-700">Kembalian</div>
              <div className="text-lg font-extrabold text-emerald-800">{rp(order.changeAmount)}</div>
            </div>
          </div>
        )}

        {/* Send Receipt via Email */}
        <form
          onSubmit={handleSendEmail}
          className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-left"
        >
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <Mail className="h-3.5 w-3.5 text-blue-600" />
            Kirim Struk ke Email / Gmail
          </label>
          <div className="flex gap-1.5">
            <input
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="pelanggan@gmail.com"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={sendingEmail || !emailInput.trim()}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {sendingEmail ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              Kirim
            </button>
          </div>
          {emailStatus && (
            <p
              className={`mt-1.5 text-[11px] font-semibold ${
                emailStatus.type === "ok" ? "text-emerald-700" : "text-red-600"
              }`}
            >
              {emailStatus.text}
            </p>
          )}
        </form>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => printReceipt(order, card)}
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white hover:bg-slate-800"
          >
            <Printer className="h-4 w-4" /> Cetak Struk (Browser / USB)
          </button>
          {btSupported && (
            <button
              type="button"
              disabled={btPrinting}
              onClick={handleBluetoothPrint}
              className="flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-bold text-blue-700 hover:bg-blue-100 disabled:opacity-60"
            >
              {btPrinting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Bluetooth className="h-4 w-4" />
              )}
              {btPrinting ? "Mencetak Bluetooth..." : "Cetak Thermal Bluetooth (BLE)"}
            </button>
          )}
          <button
            type="button"
            onClick={() => printReceiptRawBt(order, card)}
            className="flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
          >
            <Printer className="h-4 w-4" /> Cetak Android Thermal (RawBT 58mm)
          </button>
          {btStatus && (
            <p
              className={`text-[11px] font-semibold ${
                btStatus.type === "ok" ? "text-emerald-700" : "text-red-600"
              }`}
            >
              {btStatus.text}
            </p>
          )}
          {wa && (
            <a
              href={`https://wa.me/${wa}?text=${encodeURIComponent(buildReceiptText(order, card))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 hover:bg-emerald-100"
            >
              <MessageCircle className="h-4 w-4" /> Kirim Struk via WhatsApp
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
