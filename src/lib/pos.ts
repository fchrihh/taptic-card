/**
 * Shared POS (Point of Sale) helpers: totals calculation, types, receipts & printing.
 * Pure TypeScript — safe to import from both server routes and client components.
 */

import type { VariantGroup } from "./variants";
import type { DeliveryConfig, OrderChannel } from "./delivery";

export type DiscountType = "NONE" | "PERCENT" | "NOMINAL";
export type PaymentMethod = "CASH" | "QRIS" | "TRANSFER" | "CARD" | "OJOL";

export interface PosTotals {
  subtotal: number;
  discount: number;
  service: number;
  tax: number;
  total: number;
}

export function calcTotals(
  subtotal: number,
  opts: {
    discountType?: DiscountType;
    discountValue?: number;
    servicePercent?: number;
    taxPercent?: number;
  } = {}
): PosTotals {
  const sub = Math.max(0, Math.round(subtotal));
  const dv = Math.max(0, opts.discountValue || 0);
  let discount = 0;
  if (opts.discountType === "PERCENT") {
    discount = Math.round((sub * Math.min(100, dv)) / 100);
  } else if (opts.discountType === "NOMINAL") {
    discount = Math.min(sub, Math.round(dv));
  }
  const base = sub - discount;
  const service = Math.round((base * Math.max(0, opts.servicePercent || 0)) / 100);
  const tax = Math.round(((base + service) * Math.max(0, opts.taxPercent || 0)) / 100);
  return { subtotal: sub, discount, service, tax, total: base + service + tax };
}

export const PAYMENT_LABELS: Record<string, string> = {
  CASH: "Tunai",
  QRIS: "QRIS",
  TRANSFER: "Transfer",
  CARD: "Kartu / EDC",
  OJOL: "Piutang Ojol",
};

export const STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Belum Dibayar",
  CONFIRMED: "Antrean Dapur",
  PREPARING: "Diproses",
  READY: "Siap Disajikan",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

export const ACTIVE_STATUSES = ["PENDING_PAYMENT", "CONFIRMED", "PREPARING", "READY"];

export function isRevenueStatus(status: string): boolean {
  return status !== "PENDING_PAYMENT" && status !== "CANCELLED";
}

export function rp(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export interface PosProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  costPrice?: number;
  description: string;
  imageUrl: string;
  isAvailable: boolean;
  isFeatured: boolean;
  stock: number | null;
  variants: VariantGroup[];
}

export interface PosOrderItem {
  id: string;
  productName: string;
  price: number;
  costPrice?: number;
  quantity: number;
  subtotal: number;
}

export interface PosOrder {
  id: string;
  orderCode: string;
  source: string;
  channel?: string;
  externalOrderId?: string;
  orderType: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  tableNumber: string;
  notes: string;
  promoCode?: string;
  cashierName: string;
  paymentMethod: string;
  uniqueCode: number;
  subtotal: number;
  discountAmount: number;
  serviceAmount: number;
  taxAmount: number;
  platformFee?: number;
  totalAmount: number;
  cashReceived: number;
  changeAmount: number;
  status: string;
  paymentNotifiedAt?: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: PosOrderItem[];
}

export interface PosCardInfo {
  id: string;
  slug: string;
  businessName: string;
  address: string;
  whatsappNumber: string;
  logoUrl: string;
  accentColor: string;
  qrisPayload: string;
  qrisImageUrl: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  enableTableNumber: boolean;
  tableCount: number;
  taxPercent: number;
  serviceChargePercent: number;
  receiptFooter: string;
  receiptPaperWidth: number;
  posPin?: string;
  deliveryConfig?: DeliveryConfig;
  deliveryWebhookSecret?: string;
}

export interface CreateOrderPayload {
  items: { productId: string; quantity: number; variantOptionIds?: string[] }[];
  customItems: { name: string; price: number; quantity: number }[];
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  tableNumber: string;
  orderType: "DINE_IN" | "TAKEAWAY";
  channel?: OrderChannel;
  externalOrderId?: string;
  notes: string;
  paymentMethod: PaymentMethod;
  discountType: DiscountType;
  discountValue: number;
  payNow: boolean;
  cashReceived: number;
}

export function orderSubtotal(order: PosOrder): number {
  return order.subtotal || order.items.reduce((sum, i) => sum + i.subtotal, 0);
}

export function agoLabel(iso: string, now: number): { text: string; minutes: number } {
  const diffMs = Math.max(0, now - new Date(iso).getTime());
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return { text: "Baru saja", minutes };
  if (minutes < 60) return { text: `${minutes} mnt lalu`, minutes };
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return { text: `${hours} jam ${minutes % 60} mnt lalu`, minutes };
  return { text: `${Math.floor(hours / 24)} hari lalu`, minutes };
}

export function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function endOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

/* ------------------------------------------------------------------ */
/* Receipt & printing                                                  */
/* ------------------------------------------------------------------ */

function esc(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const PRINT_SCRIPT =
  "<script>window.onload=function(){setTimeout(function(){window.focus();window.print();},250);};</script>";

export function openPrintWindow(html: string): void {
  const w = window.open("", "_blank", "width=420,height=720");
  if (!w) {
    alert("Popup diblokir browser. Izinkan popup untuk situs ini agar bisa mencetak struk.");
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
}

function receiptStyles(paperWidth: number): string {
  const width = paperWidth === 80 ? "76mm" : "54mm";
  return `
    @page { size: ${paperWidth === 80 ? "80mm" : "58mm"} auto; margin: 2mm; }
    * { box-sizing: border-box; }
    body { width: ${width}; margin: 0 auto; font-family: "Courier New", monospace; font-size: 11px; color: #000; }
    .c { text-align: center; }
    .b { font-weight: 700; }
    .big { font-size: 14px; }
    .row { display: flex; justify-content: space-between; gap: 6px; }
    .row span:first-child { flex: 1; }
    .hr { border-top: 1px dashed #000; margin: 5px 0; }
    .muted { color: #333; }
  `;
}

export function buildReceiptHtml(order: PosOrder, card: PosCardInfo): string {
  const sub = orderSubtotal(order);
  const when = new Date(order.paidAt || order.createdAt).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const row = (l: string, r: string, bold = false) =>
    `<div class="row${bold ? " b" : ""}"><span>${esc(l)}</span><span>${esc(r)}</span></div>`;

  const items = order.items
    .map(
      (i) =>
        `<div>${esc(i.productName)}</div>` +
        row(`  ${i.quantity} x ${rp(i.price)}`, rp(i.subtotal))
    )
    .join("");

  const lines: string[] = [];
  lines.push(row("Subtotal", rp(sub)));
  if (order.discountAmount > 0) lines.push(row("Diskon", `-${rp(order.discountAmount)}`));
  if (order.serviceAmount > 0) {
    lines.push(
      row(`Service${card.serviceChargePercent ? ` (${card.serviceChargePercent}%)` : ""}`, rp(order.serviceAmount))
    );
  }
  if (order.taxAmount > 0) {
    lines.push(row(`Pajak${card.taxPercent ? ` (${card.taxPercent}%)` : ""}`, rp(order.taxAmount)));
  }
  if (order.uniqueCode > 0) lines.push(row("Kode Unik QRIS", rp(order.uniqueCode)));

  const payLines: string[] = [];
  payLines.push(row("Metode", PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod));
  if (order.paymentMethod === "CASH" && order.cashReceived > 0) {
    payLines.push(row("Tunai", rp(order.cashReceived)));
    payLines.push(row("Kembali", rp(order.changeAmount)));
  }

  return `<!doctype html><html><head><meta charset="utf-8"><title>Struk ${esc(
    order.orderCode
  )}</title><style>${receiptStyles(card.receiptPaperWidth)}</style></head><body>
    <div class="c b big">${esc(card.businessName || "Toko")}</div>
    ${card.address ? `<div class="c muted">${esc(card.address)}</div>` : ""}
    ${card.whatsappNumber ? `<div class="c muted">WA ${esc(card.whatsappNumber)}</div>` : ""}
    <div class="hr"></div>
    ${row("No. Pesanan", order.orderCode)}
    ${order.channel && order.channel !== "DIRECT" ? row("Channel", order.channel) : ""}
    ${order.externalOrderId ? row("No. Order Ojol", order.externalOrderId) : ""}
    ${row("Tanggal", when)}
    ${order.cashierName ? row("Kasir", order.cashierName) : ""}
    ${order.customerName ? row("Pelanggan", order.customerName) : ""}
    ${row("Jenis", order.orderType === "TAKEAWAY" ? "Bawa Pulang" : "Makan di Tempat")}
    ${order.tableNumber ? row("Meja", order.tableNumber) : ""}
    <div class="hr"></div>
    ${items}
    <div class="hr"></div>
    ${lines.join("")}
    <div class="hr"></div>
    ${row("TOTAL", rp(order.totalAmount), true)}
    <div class="hr"></div>
    ${payLines.join("")}
    ${order.notes ? `<div class="hr"></div><div>Catatan: ${esc(order.notes)}</div>` : ""}
    <div class="hr"></div>
    <div class="c" style="margin-top:6px">${esc(card.receiptFooter || "Terima kasih!")}</div>
    <div class="c muted" style="margin-top:4px;font-size:9px">Powered by TapTic POS</div>
    ${PRINT_SCRIPT}
  </body></html>`;
}

export function printReceipt(order: PosOrder, card: PosCardInfo): void {
  openPrintWindow(buildReceiptHtml(order, card));
}

export function buildReceiptText(order: PosOrder, card: PosCardInfo): string {
  const sub = orderSubtotal(order);
  const lines: string[] = [];
  lines.push(`*${card.businessName || "Struk Pesanan"}*`);
  lines.push(`No. Pesanan: ${order.orderCode}`);
  if (order.tableNumber) lines.push(`Meja: ${order.tableNumber}`);
  lines.push("");
  order.items.forEach((i) => lines.push(`${i.quantity}x ${i.productName} — ${rp(i.subtotal)}`));
  lines.push("");
  lines.push(`Subtotal: ${rp(sub)}`);
  if (order.discountAmount > 0) lines.push(`Diskon: -${rp(order.discountAmount)}`);
  if (order.serviceAmount > 0) lines.push(`Service: ${rp(order.serviceAmount)}`);
  if (order.taxAmount > 0) lines.push(`Pajak: ${rp(order.taxAmount)}`);
  if (order.uniqueCode > 0) lines.push(`Kode unik: ${rp(order.uniqueCode)}`);
  lines.push(`*Total: ${rp(order.totalAmount)}*`);
  lines.push(`Pembayaran: ${PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}`);
  if (order.paymentMethod === "CASH" && order.cashReceived > 0) {
    lines.push(`Tunai: ${rp(order.cashReceived)} • Kembali: ${rp(order.changeAmount)}`);
  }
  lines.push("");
  lines.push(card.receiptFooter || "Terima kasih sudah berkunjung!");
  return lines.join("\n");
}

export interface SummaryRow {
  label: string;
  value?: string;
  bold?: boolean;
  header?: boolean;
}

export function printSummary(card: PosCardInfo, title: string, subtitle: string, rows: SummaryRow[]): void {
  const body = rows
    .map((r) => {
      if (r.header) return `<div class="hr"></div><div class="b">${esc(r.label)}</div>`;
      return `<div class="row${r.bold ? " b" : ""}"><span>${esc(r.label)}</span><span>${esc(
        r.value || ""
      )}</span></div>`;
    })
    .join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(
    title
  )}</title><style>${receiptStyles(card.receiptPaperWidth)}</style></head><body>
    <div class="c b big">${esc(card.businessName || "Toko")}</div>
    <div class="c b">${esc(title)}</div>
    <div class="c muted">${esc(subtitle)}</div>
    ${body}
    <div class="hr"></div>
    <div class="c muted" style="font-size:9px">Dicetak ${esc(new Date().toLocaleString("id-ID"))}</div>
    ${PRINT_SCRIPT}
  </body></html>`;
  openPrintWindow(html);
}

export function playBeep(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [880, 1175].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.14;
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.28, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.32);
    });
    setTimeout(() => ctx.close().catch(() => {}), 800);
  } catch {
    // ignore audio errors
  }
}
