"use client";

import { useState } from "react";
import {
  Bike,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  KeyRound,
  Loader2,
  Printer,
  RefreshCw,
  Save,
  ShieldCheck,
} from "lucide-react";
import { printReceipt, type PosCardInfo, type PosOrder } from "@/lib/pos";
import {
  CHANNEL_META,
  ONLINE_DELIVERY_CHANNELS,
  parseDeliveryConfig,
  type DeliveryConfig,
  type OnlineDeliveryChannel,
} from "@/lib/delivery";

export interface PosSettingsValues {
  taxPercent: number;
  serviceChargePercent: number;
  receiptFooter: string;
  receiptPaperWidth: number;
  posPin?: string;
  deliveryConfig?: DeliveryConfig;
  deliveryWebhookSecret?: string;
}

export default function PosSettings({
  card,
  onSaved,
}: {
  card: PosCardInfo;
  onSaved: (settings: PosSettingsValues) => void;
}) {
  const [tax, setTax] = useState(String(card.taxPercent));
  const [service, setService] = useState(String(card.serviceChargePercent));
  const [footer, setFooter] = useState(card.receiptFooter);
  const [paper, setPaper] = useState(card.receiptPaperWidth === 80 ? 80 : 58);
  const [posPin, setPosPin] = useState(card.posPin || "");
  const [deliveryConfig, setDeliveryConfig] = useState<DeliveryConfig>(() =>
    parseDeliveryConfig(card.deliveryConfig)
  );
  const [webhookSecret, setWebhookSecret] = useState(card.deliveryWebhookSecret || "");
  const [rotatingSecret, setRotatingSecret] = useState(false);
  const [copiedWebhookUrl, setCopiedWebhookUrl] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [showPayloadExample, setShowPayloadExample] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function updateDeliveryRule(
    ch: OnlineDeliveryChannel,
    patch: Partial<{ enabled: boolean; commissionPct: number; markupPct: number }>
  ) {
    setDeliveryConfig((prev) => ({
      ...prev,
      [ch]: { ...prev[ch], ...patch },
    }));
  }

  async function handleRotateSecret() {
    setRotatingSecret(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch(`/api/owner/cards/${card.id}/pos/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rotateWebhookSecret: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat secret webhook");
        return;
      }
      const nextSecret = String(data.settings?.deliveryWebhookSecret || "");
      setWebhookSecret(nextSecret);
      onSaved(data.settings as PosSettingsValues);
      setMessage("Webhook secret baru berhasil dibuat. Segera perbarui konfigurasi aggregator Anda.");
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setRotatingSecret(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const body = {
        taxPercent: Math.min(100, Math.max(0, Math.round(Number(tax) || 0))),
        serviceChargePercent: Math.min(100, Math.max(0, Math.round(Number(service) || 0))),
        receiptFooter: footer.trim(),
        receiptPaperWidth: paper,
        posPin: posPin.trim(),
        deliveryConfig,
      };
      const res = await fetch(`/api/owner/cards/${card.id}/pos/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan pengaturan");
        return;
      }
      onSaved(data.settings as PosSettingsValues);
      setMessage("Pengaturan kasir tersimpan & langsung berlaku untuk semua pesanan baru.");
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setSaving(false);
    }
  }

  function testPrint() {
    const now = new Date().toISOString();
    const sample: PosOrder = {
      id: "sample",
      orderCode: "TT-CONTOH",
      source: "POS",
      orderType: "DINE_IN",
      customerName: "Pelanggan Contoh",
      customerPhone: "",
      tableNumber: "5",
      notes: "",
      cashierName: "Kasir",
      paymentMethod: "CASH",
      uniqueCode: 0,
      subtotal: 45000,
      discountAmount: 0,
      serviceAmount: Math.round((45000 * (Number(service) || 0)) / 100),
      taxAmount: 0,
      totalAmount: 50000,
      cashReceived: 50000,
      changeAmount: 0,
      status: "COMPLETED",
      paidAt: now,
      createdAt: now,
      updatedAt: now,
      items: [
        { id: "1", productName: "Es Kopi Susu", price: 25000, quantity: 1, subtotal: 25000 },
        { id: "2", productName: "Butter Croissant", price: 20000, quantity: 1, subtotal: 20000 },
      ],
    };
    printReceipt(sample, { ...card, taxPercent: Number(tax) || 0, serviceChargePercent: Number(service) || 0, receiptFooter: footer, receiptPaperWidth: paper });
  }

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-4">
      <form onSubmit={handleSave} className="mx-auto max-w-2xl space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-extrabold">Pajak &amp; Biaya Layanan</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Otomatis dihitung di kasir <strong>dan</strong> pesanan online pelanggan, lengkap dengan rincian transparan di
            halaman checkout &amp; struk. Isi <strong>0</strong> jika tidak dipakai.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Pajak / PPN / PB1 (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={tax}
                onChange={(e) => setTax(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
              />
              <p className="mt-1 text-[11px] text-slate-400">Contoh: 10 (PB1 restoran) atau 11 (PPN).</p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Service Charge (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={service}
                onChange={(e) => setService(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
              />
              <p className="mt-1 text-[11px] text-slate-400">Pajak dihitung dari (subtotal − diskon + service).</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-extrabold">Struk &amp; Printer</h2>
          <div className="mt-3 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Lebar Kertas Thermal</label>
              <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs font-bold">
                {[58, 80].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setPaper(w)}
                    className={`rounded-lg px-4 py-2 ${paper === w ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"}`}
                  >
                    {w} mm
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Pesan di Bawah Struk</label>
              <input
                type="text"
                maxLength={200}
                value={footer}
                onChange={(e) => setFooter(e.target.value)}
                placeholder="Terima kasih sudah berkunjung!"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="button"
              onClick={testPrint}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" /> Cetak Struk Contoh
            </button>
            <p className="text-[11px] text-slate-400">
              Tip: di dialog cetak browser, pilih printer thermal Anda dan set margin ke &quot;None / Tidak ada&quot;.
            </p>
          </div>
        </div>

        {/* Staff Cashier PIN */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-base font-extrabold">
            <KeyRound className="h-4 w-4 text-blue-600" />
            PIN Kasir Khusus Karyawan
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Aktifkan PIN 4–6 digit agar pegawai kasir bisa membuka layar POS ini tanpa perlu
            mengetahui email/password akun Owner (pegawai tidak bisa mengakses Dashboard atau
            Pengaturan).
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                PIN Kasir (4–6 angka, kosongkan untuk nonaktif)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={posPin}
                onChange={(e) => setPosPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="Contoh: 1234"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm tracking-widest outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex flex-col justify-end">
              <button
                type="button"
                onClick={() => {
                  const link = `${window.location.origin}/pos/${card.id}`;
                  navigator.clipboard?.writeText(link);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 2000);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
              >
                {copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedLink ? "Link Kasir Disalin!" : "Salin Link Login Kasir"}
              </button>
            </div>
          </div>
        </div>

        {/* Pesan Antar Online (GoFood, GrabFood, ShopeeFood) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-base font-extrabold">
            <Bike className="h-4 w-4 text-blue-600" />
            Channel Pesan Antar Online (Ojol)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Atur persentase <strong>Markup Harga</strong> otomatis saat kasir memilih channel Ojol serta{" "}
            <strong>Komisi Platform</strong> agar estimasi Laba Bersih di laporan tetap akurat.
          </p>

          <div className="mt-4 space-y-2.5">
            {ONLINE_DELIVERY_CHANNELS.map((ch) => {
              const rule = deliveryConfig[ch];
              const meta = CHANNEL_META[ch];
              return (
                <div
                  key={ch}
                  className="grid items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-12"
                >
                  <div className="flex items-center justify-between sm:col-span-4">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: meta.dotColor }}
                      />
                      <span className="text-sm font-bold text-slate-900">{meta.label}</span>
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600">
                      <input
                        type="checkbox"
                        checked={rule.enabled}
                        onChange={(e) => updateDeliveryRule(ch, { enabled: e.target.checked })}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      Aktif
                    </label>
                  </div>
                  <div className="sm:col-span-4">
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Markup Harga (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      step={0.5}
                      disabled={!rule.enabled}
                      value={rule.markupPct}
                      onChange={(e) =>
                        updateDeliveryRule(ch, {
                          markupPct: Math.max(0, Math.min(80, Number(e.target.value) || 0)),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums outline-none focus:border-blue-500 disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Komisi Platform (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={80}
                      step={0.5}
                      disabled={!rule.enabled}
                      value={rule.commissionPct}
                      onChange={(e) =>
                        updateDeliveryRule(ch, {
                          commissionPct: Math.max(0, Math.min(80, Number(e.target.value) || 0)),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums outline-none focus:border-blue-500 disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Webhook Bridge Layer 3 */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-extrabold">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                Webhook Bridge (Auto-Order dari Aggregator)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Sambungkan aggregator resmi (OrderOut, Deliverect, atau otomasi n8n/Make) agar pesanan
                GoFood/GrabFood/ShopeeFood masuk otomatis ke antrean dapur &amp; potong stok.
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Endpoint URL (POST)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={
                    typeof window !== "undefined"
                      ? `${window.location.origin}/api/integrations/delivery/${card.id}`
                      : `/api/integrations/delivery/${card.id}`
                  }
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700"
                />
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/api/integrations/delivery/${card.id}`;
                    navigator.clipboard?.writeText(url);
                    setCopiedWebhookUrl(true);
                    setTimeout(() => setCopiedWebhookUrl(false), 2000);
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  {copiedWebhookUrl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedWebhookUrl ? "Disalin" : "Salin"}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Header Secret (<code className="font-mono">x-taptic-secret</code>)
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  readOnly
                  value={webhookSecret || "Belum dibuat — klik tombol Generate Secret"}
                  className="min-w-[200px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700"
                />
                {webhookSecret && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(webhookSecret);
                      setCopiedSecret(true);
                      setTimeout(() => setCopiedSecret(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    {copiedSecret ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedSecret ? "Disalin" : "Salin"}
                  </button>
                )}
                <button
                  type="button"
                  disabled={rotatingSecret}
                  onClick={handleRotateSecret}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                >
                  {rotatingSecret ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  {webhookSecret ? "Ganti Secret" : "Generate Secret"}
                </button>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowPayloadExample((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:underline"
              >
                <Code2 className="h-3.5 w-3.5" />
                {showPayloadExample ? "Sembunyikan contoh payload JSON" : "Lihat contoh payload JSON"}
              </button>
              {showPayloadExample && (
                <pre className="mt-2 overflow-x-auto rounded-xl bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
{`POST /api/integrations/delivery/${card.id}
Header: x-taptic-secret: ${webhookSecret || "<SECRET_ANDA>"}

{
  "channel": "GOFOOD",
  "externalOrderId": "F-104299",
  "customerName": "Driver GoFood - Budi",
  "notes": "Tanpa sambal",
  "items": [
    { "name": "Es Kopi Susu", "quantity": 2, "price": 30000 }
  ]
}`}
                </pre>
              )}
            </div>
          </div>
        </div>

        {message && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {message}
          </div>
        )}
        {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Simpan Pengaturan Kasir
        </button>
      </form>
    </div>
  );
}
