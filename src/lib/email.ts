import nodemailer from "nodemailer";
import { getAppBaseUrl } from "@/lib/utils";
import { PAYMENT_LABELS, rp } from "@/lib/pos";

export interface ReceiptEmailItem {
  productName: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface ReceiptEmailData {
  orderCode: string;
  businessName: string;
  subdomain?: string;
  replyTo?: string;
  subjectPrefix?: string;
  address?: string;
  whatsappNumber?: string;
  logoUrl?: string;
  receiptFooter?: string;
  hideBranding?: boolean;
  customerName: string;
  orderType?: string;
  tableNumber?: string;
  notes?: string;
  cashierName?: string;
  paymentMethod: string;
  subtotal: number;
  discountAmount: number;
  serviceAmount: number;
  taxAmount: number;
  uniqueCode: number;
  totalAmount: number;
  cashReceived: number;
  changeAmount: number;
  createdAt: Date | string;
  items: ReceiptEmailItem[];
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isEmailConfigured(): boolean {
  if (process.env.RESEND_API_KEY?.trim()) return true;
  if (process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()) {
    return true;
  }
  return false;
}

function escapeHtml(val: string): string {
  return String(val || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function resolveAbsoluteUrl(url: string | undefined): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${getAppBaseUrl()}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
}

export function buildReceiptEmailHtml(data: ReceiptEmailData): string {
  const baseUrl = getAppBaseUrl();
  const trackUrl = `${baseUrl}/order/${encodeURIComponent(data.orderCode)}`;
  const logoSrc = resolveAbsoluteUrl(data.logoUrl);
  const created = new Date(data.createdAt);
  const formattedDate = created.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const sub =
    data.subtotal || data.items.reduce((acc, item) => acc + item.subtotal, 0);
  const paymentLabel = PAYMENT_LABELS[data.paymentMethod] || data.paymentMethod;
  const orderTypeLabel = data.orderType === "TAKEAWAY" ? "Takeaway / Bawa Pulang" : "Dine In";

  const rowsHtml = data.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;vertical-align:top;">
          <div style="font-size:14px;font-weight:600;color:#0f172a;">${escapeHtml(item.productName)}</div>
          <div style="font-size:12px;color:#64748b;margin-top:2px;">${item.quantity} x ${rp(item.price)}</div>
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;text-align:right;font-size:14px;font-weight:600;color:#0f172a;white-space:nowrap;vertical-align:top;">
          ${rp(item.subtotal)}
        </td>
      </tr>`
    )
    .join("");

  const extraLines: string[] = [];
  if (data.discountAmount > 0) {
    extraLines.push(`
      <tr>
        <td style="padding:4px 0;font-size:13px;color:#475569;">Diskon</td>
        <td style="padding:4px 0;font-size:13px;color:#dc2626;text-align:right;font-weight:600;">-${rp(data.discountAmount)}</td>
      </tr>`);
  }
  if (data.serviceAmount > 0) {
    extraLines.push(`
      <tr>
        <td style="padding:4px 0;font-size:13px;color:#475569;">Service Charge</td>
        <td style="padding:4px 0;font-size:13px;color:#0f172a;text-align:right;">${rp(data.serviceAmount)}</td>
      </tr>`);
  }
  if (data.taxAmount > 0) {
    extraLines.push(`
      <tr>
        <td style="padding:4px 0;font-size:13px;color:#475569;">Pajak</td>
        <td style="padding:4px 0;font-size:13px;color:#0f172a;text-align:right;">${rp(data.taxAmount)}</td>
      </tr>`);
  }
  if (data.uniqueCode > 0) {
    extraLines.push(`
      <tr>
        <td style="padding:4px 0;font-size:13px;color:#475569;">Kode Unik QRIS</td>
        <td style="padding:4px 0;font-size:13px;color:#0f172a;text-align:right;">+${rp(data.uniqueCode)}</td>
      </tr>`);
  }

  const cashLines =
    data.paymentMethod === "CASH" && data.cashReceived > 0
      ? `
      <tr>
        <td style="padding:4px 0;font-size:13px;color:#475569;">Tunai Diterima</td>
        <td style="padding:4px 0;font-size:13px;color:#0f172a;text-align:right;">${rp(data.cashReceived)}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-size:13px;color:#475569;">Kembalian</td>
        <td style="padding:4px 0;font-size:13px;color:#059669;text-align:right;font-weight:600;">${rp(data.changeAmount)}</td>
      </tr>`
      : "";

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Struk ${escapeHtml(data.orderCode)} — ${escapeHtml(data.businessName)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="padding:24px 24px 18px 24px;text-align:center;border-bottom:1px dashed #cbd5e1;">
              ${
                logoSrc
                  ? `<img src="${escapeHtml(logoSrc)}" alt="${escapeHtml(data.businessName)}" style="width:56px;height:56px;object-fit:cover;border-radius:12px;margin-bottom:10px;border:1px solid #e2e8f0;" />`
                  : ""
              }
              <div style="font-size:20px;font-weight:800;color:#0f172a;">${escapeHtml(data.businessName || "Struk Pesanan")}</div>
              ${
                data.address
                  ? `<div style="font-size:12px;color:#64748b;margin-top:4px;">${escapeHtml(data.address)}</div>`
                  : ""
              }
              ${
                data.whatsappNumber
                  ? `<div style="font-size:12px;color:#64748b;margin-top:2px;">WA: ${escapeHtml(data.whatsappNumber)}</div>`
                  : ""
              }
            </td>
          </tr>

          <!-- Order Meta -->
          <tr>
            <td style="padding:18px 24px;background-color:#f8fafc;border-bottom:1px solid #e2e8f0;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="padding:3px 0;font-size:12px;color:#64748b;">Kode Pesanan</td>
                  <td style="padding:3px 0;font-size:13px;font-weight:700;color:#0f172a;text-align:right;font-family:monospace;">${escapeHtml(data.orderCode)}</td>
                </tr>
                <tr>
                  <td style="padding:3px 0;font-size:12px;color:#64748b;">Tanggal</td>
                  <td style="padding:3px 0;font-size:12px;color:#334155;text-align:right;">${escapeHtml(formattedDate)}</td>
                </tr>
                <tr>
                  <td style="padding:3px 0;font-size:12px;color:#64748b;">Pelanggan</td>
                  <td style="padding:3px 0;font-size:12px;font-weight:600;color:#0f172a;text-align:right;">${escapeHtml(data.customerName)}</td>
                </tr>
                <tr>
                  <td style="padding:3px 0;font-size:12px;color:#64748b;">Tipe</td>
                  <td style="padding:3px 0;font-size:12px;color:#334155;text-align:right;">${escapeHtml(orderTypeLabel)}${data.tableNumber ? ` • Meja ${escapeHtml(data.tableNumber)}` : ""}</td>
                </tr>
                ${
                  data.cashierName
                    ? `<tr>
                  <td style="padding:3px 0;font-size:12px;color:#64748b;">Kasir</td>
                  <td style="padding:3px 0;font-size:12px;color:#334155;text-align:right;">${escapeHtml(data.cashierName)}</td>
                </tr>`
                    : ""
                }
              </table>
            </td>
          </tr>

          <!-- Items -->
          <tr>
            <td style="padding:16px 24px 8px 24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                ${rowsHtml}
              </table>
            </td>
          </tr>

          <!-- Totals -->
          <tr>
            <td style="padding:12px 24px 20px 24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="padding:4px 0;font-size:13px;color:#475569;">Subtotal</td>
                  <td style="padding:4px 0;font-size:13px;color:#0f172a;text-align:right;">${rp(sub)}</td>
                </tr>
                ${extraLines.join("")}
                <tr>
                  <td style="padding:12px 0 6px 0;border-top:1px dashed #cbd5e1;font-size:16px;font-weight:800;color:#0f172a;">Total Bayar</td>
                  <td style="padding:12px 0 6px 0;border-top:1px dashed #cbd5e1;font-size:16px;font-weight:800;color:#2563eb;text-align:right;">${rp(data.totalAmount)}</td>
                </tr>
                <tr>
                  <td style="padding:4px 0;font-size:13px;color:#475569;">Metode Pembayaran</td>
                  <td style="padding:4px 0;font-size:13px;font-weight:600;color:#0f172a;text-align:right;">${escapeHtml(paymentLabel)}</td>
                </tr>
                ${cashLines}
              </table>

              ${
                data.notes
                  ? `<div style="margin-top:14px;padding:10px 12px;background-color:#f8fafc;border-radius:10px;font-size:12px;color:#475569;"><strong>Catatan:</strong> ${escapeHtml(data.notes)}</div>`
                  : ""
              }

              <div style="margin-top:20px;text-align:center;">
                <a href="${escapeHtml(trackUrl)}" style="display:inline-block;background-color:#0f172a;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;padding:11px 22px;border-radius:10px;">
                  Lihat Status &amp; Struk Digital
                </a>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:16px 24px;background-color:#f8fafc;border-top:1px solid #e2e8f0;text-align:center;">
              <div style="font-size:12px;color:#475569;">${escapeHtml(data.receiptFooter || "Terima kasih atas kunjungan Anda!")}</div>
              ${
                !data.hideBranding
                  ? `<div style="font-size:11px;color:#94a3b8;margin-top:6px;">Struk elektronik dikirim melalui <a href="${escapeHtml(baseUrl)}" style="color:#64748b;text-decoration:underline;">TapTic</a></div>`
                  : ""
              }
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendReceiptEmail(
  toEmail: string,
  data: ReceiptEmailData
): Promise<{ ok: boolean; provider?: "resend" | "smtp"; error?: string }> {
  const to = toEmail.trim().toLowerCase();
  if (!isValidEmail(to)) {
    return { ok: false, error: "Format alamat email tidak valid." };
  }

  const defaultFrom = (process.env.EMAIL_FROM || "struk@taptic.my.id").trim();
  const rootDomain = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "taptic.my.id")
    .trim()
    .toLowerCase()
    .replace(/^www\./, "");
  const cleanSub = (data.subdomain || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "");

  // For Resend (verified @taptic.my.id domain), automatically send from <subdomain>@taptic.my.id!
  const resendFromAddress = cleanSub ? `${cleanSub}@${rootDomain}` : defaultFrom;
  const displayName = (data.businessName?.trim() || "TapTic").replace(/["\\\r\n<>]/g, "").trim() || "TapTic";
  const resendFromHeader = resendFromAddress.includes("<")
    ? resendFromAddress
    : `"${displayName}" <${resendFromAddress}>`;
  const smtpFromHeader = defaultFrom.includes("<")
    ? defaultFrom
    : `"${displayName}" <${defaultFrom}>`;

  const replyTo = data.replyTo && isValidEmail(data.replyTo) ? data.replyTo.trim().toLowerCase() : undefined;
  const baseSubject = `Struk Pesanan ${data.orderCode} — ${displayName}`;
  const subject = data.subjectPrefix ? `${data.subjectPrefix} ${baseSubject}` : baseSubject;
  const html = buildReceiptEmailHtml(data);

  // 1. Prefer Resend API if RESEND_API_KEY is configured (ideal for Cloudflare DNS @taptic.my.id)
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resendFromHeader,
          to: [to],
          ...(replyTo ? { reply_to: replyTo } : {}),
          subject,
          html,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const msg =
          (typeof body?.message === "string" && body.message) ||
          (typeof body?.error?.message === "string" && body.error.message) ||
          `Resend error (${res.status})`;
        return { ok: false, error: msg };
      }
      return { ok: true, provider: "resend" };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal menghubungi layanan email Resend.",
      };
    }
  }

  // 2. Fallback to Nodemailer SMTP (Gmail App Password, Brevo, Zoho, aaPanel Mail Server)
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpHost && smtpUser && smtpPass) {
    const smtpPort = Number(process.env.SMTP_PORT || 465);
    const secure =
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === "true"
        : smtpPort === 465;

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      await transporter.sendMail({
        from: smtpFromHeader,
        to,
        ...(replyTo ? { replyTo } : {}),
        subject,
        html,
      });

      return { ok: true, provider: "smtp" };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Gagal mengirim email via SMTP.",
      };
    }
  }

  return {
    ok: false,
    error:
      "Layanan email belum dikonfigurasi di server (.env). Tambahkan RESEND_API_KEY atau SMTP_HOST/SMTP_USER/SMTP_PASS.",
  };
}

export async function sendProExpiryReminderEmail(opts: {
  toEmail: string;
  ownerName: string;
  businessName: string;
  slug: string;
  remainingDays: number;
  renewWaUrl: string;
  planName?: "PRO" | "BUSINESS";
}): Promise<{ ok: boolean; error?: string }> {
  const to = opts.toEmail.trim().toLowerCase();
  if (!isValidEmail(to) || !isEmailConfigured()) {
    return { ok: false, error: "Email tidak valid atau belum dikonfigurasi" };
  }

  const tier = opts.planName === "BUSINESS" ? "BUSINESS" : "PRO";
  const isBiz = tier === "BUSINESS";
  const baseUrl = getAppBaseUrl();
  const fromEmail = (process.env.EMAIL_FROM || "struk@taptic.my.id").trim();
  const fromHeader = fromEmail.includes("<") ? fromEmail : `TapTic <${fromEmail}>`;
  const urgentLabel =
    opts.remainingDays <= 3
      ? `Sisa ${opts.remainingDays} Hari!`
      : `Berakhir dalam ${opts.remainingDays} Hari`;
  const subject = `[Pengingat TapTic ${tier}] ${urgentLabel} — ${opts.businessName || opts.slug}`;
  const headerGradient = isBiz
    ? "linear-gradient(135deg,#4f46e5,#7c3aed)"
    : "linear-gradient(135deg,#f59e0b,#ea580c)";
  const ctaBg = isBiz ? "#4f46e5" : "#f59e0b";
  const featuresDesc = isBiz
    ? "Kasir POS, Self-Ordering QRIS Dinamis, Layar Dapur KDS, Kartu Stamp Loyalty, Tutup Shift, Laba Bersih & Website Subdomain"
    : "Website Subdomain SEO, Wi-Fi QR, Banner Promo, Tema Premium & Unlimited Katalog";

  const html = `<!DOCTYPE html>
<html lang="id">
<body style="margin:0;padding:24px 12px;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:24px;background:${headerGradient};color:#ffffff;text-align:center;">
              <div style="font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;opacity:0.9;">PENGINGAT LANGGANAN TAPTIC ${tier}</div>
              <div style="font-size:24px;font-weight:800;margin-top:6px;">${escapeHtml(urgentLabel)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;font-size:14px;line-height:1.6;color:#334155;">
              <p style="margin-top:0;">Halo <strong>${escapeHtml(opts.ownerName || "Owner")}</strong>,</p>
              <p>Masa aktif paket <strong>TapTic ${tier}</strong> untuk usaha <strong>${escapeHtml(opts.businessName || opts.slug)}</strong> (<code>/c/${escapeHtml(opts.slug)}</code>) akan berakhir dalam <strong>${opts.remainingDays} hari lagi</strong>.</p>
              <p>Perpanjang sekarang agar fitur ${tier} Anda (${featuresDesc}) tetap aktif tanpa gangguan. Tenang, data Anda tetap tersimpan aman.</p>
              <div style="margin:24px 0;text-align:center;">
                <a href="${escapeHtml(opts.renewWaUrl)}" style="display:inline-block;background-color:${ctaBg};color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:12px;">
                  Perpanjang TapTic ${tier} via WhatsApp
                </a>
              </div>
              <div style="text-align:center;">
                <a href="${escapeHtml(baseUrl)}/dashboard" style="font-size:12px;color:#2563eb;text-decoration:underline;">Buka Dashboard TapTic</a>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ from: fromHeader, to: [to], subject, html }),
      });
      return res.ok ? { ok: true } : { ok: false, error: `Resend ${res.status}` };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Error" };
    }
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpHost && smtpUser && smtpPass) {
    const smtpPort = Number(process.env.SMTP_PORT || 465);
    const secure =
      process.env.SMTP_SECURE !== undefined ? process.env.SMTP_SECURE === "true" : smtpPort === 465;
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({ from: fromHeader, to, subject, html });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "SMTP Error" };
    }
  }

  return { ok: false };
}

export async function sendShiftClosingEmail(opts: {
  toEmail: string;
  businessName: string;
  subdomain?: string;
  cashierName: string;
  openedAt: Date | string;
  closedAt: Date | string;
  openingCash: number;
  cashSales: number;
  nonCashSales: number;
  totalSales: number;
  totalProfit: number;
  expectedCash: number;
  closingCash: number;
  variance: number;
  orderCount: number;
  notes?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const to = opts.toEmail.trim().toLowerCase();
  if (!isValidEmail(to) || !isEmailConfigured()) {
    return { ok: false, error: "Email tidak valid atau belum dikonfigurasi" };
  }

  const defaultFrom = (process.env.EMAIL_FROM || "struk@taptic.my.id").trim();
  const rootDomain = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || "taptic.my.id")
    .trim()
    .toLowerCase()
    .replace(/^www\./, "");
  const cleanSub = (opts.subdomain || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
  const resendFromAddress = cleanSub ? `${cleanSub}@${rootDomain}` : defaultFrom;
  const displayName = opts.businessName?.trim() || "TapTic POS";
  const resendFromHeader = resendFromAddress.includes("<")
    ? resendFromAddress
    : `${displayName} <${resendFromAddress}>`;
  const smtpFromHeader = defaultFrom.includes("<")
    ? defaultFrom
    : `${displayName} <${defaultFrom}>`;

  const fmtTime = (d: Date | string) =>
    new Date(d).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const varianceLabel =
    opts.variance === 0
      ? "Cocok (Rp 0)"
      : opts.variance > 0
      ? `Lebih +${rp(opts.variance)}`
      : `Kurang -${rp(Math.abs(opts.variance))}`;
  const varianceColor =
    opts.variance === 0 ? "#059669" : opts.variance > 0 ? "#2563eb" : "#dc2626";

  const subject = `[Tutup Shift Kasir] ${displayName} • ${rp(opts.totalSales)} (${opts.cashierName})`;
  const html = `<!DOCTYPE html>
<html lang="id">
<body style="margin:0;padding:24px 12px;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:20px 24px;background-color:#0f172a;color:#ffffff;">
              <div style="font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#94a3b8;">LAPORAN TUTUP SHIFT KASIR</div>
              <div style="font-size:20px;font-weight:800;margin-top:4px;">${escapeHtml(displayName)}</div>
              <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">Kasir: ${escapeHtml(opts.cashierName)} • ${opts.orderCount} transaksi</div>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;">
                <tr>
                  <td style="padding:5px 0;color:#64748b;">Waktu Shift</td>
                  <td style="padding:5px 0;text-align:right;font-weight:600;">${escapeHtml(fmtTime(opts.openedAt))} – ${escapeHtml(fmtTime(opts.closedAt))}</td>
                </tr>
                <tr>
                  <td style="padding:5px 0;color:#64748b;">Total Omzet Shift</td>
                  <td style="padding:5px 0;text-align:right;font-weight:800;color:#2563eb;font-size:15px;">${rp(opts.totalSales)}</td>
                </tr>
                <tr>
                  <td style="padding:5px 0;color:#64748b;">Estimasi Laba Bersih (HPP)</td>
                  <td style="padding:5px 0;text-align:right;font-weight:700;color:#059669;">${rp(opts.totalProfit)}</td>
                </tr>
                <tr>
                  <td colspan="2" style="padding:8px 0;border-bottom:1px dashed #cbd5e1;"></td>
                </tr>
                <tr>
                  <td style="padding:6px 0;color:#64748b;">Modal Awal Laci</td>
                  <td style="padding:6px 0;text-align:right;">${rp(opts.openingCash)}</td>
                </tr>
                <tr>
                  <td style="padding:5px 0;color:#64748b;">Penjualan Tunai (Cash)</td>
                  <td style="padding:5px 0;text-align:right;">${rp(opts.cashSales)}</td>
                </tr>
                <tr>
                  <td style="padding:5px 0;color:#64748b;">Penjualan Non-Tunai (QRIS/Transfer/EDC)</td>
                  <td style="padding:5px 0;text-align:right;">${rp(opts.nonCashSales)}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0;font-weight:700;">Uang Tunai Seharusnya di Laci</td>
                  <td style="padding:6px 0;text-align:right;font-weight:700;">${rp(opts.expectedCash)}</td>
                </tr>
                <tr>
                  <td style="padding:5px 0;font-weight:700;">Uang Tunai Fisik Dihitung Kasir</td>
                  <td style="padding:5px 0;text-align:right;font-weight:700;">${rp(opts.closingCash)}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;font-weight:800;border-top:1px dashed #cbd5e1;">Selisih Kas</td>
                  <td style="padding:8px 0;text-align:right;font-weight:800;border-top:1px dashed #cbd5e1;color:${varianceColor};">${escapeHtml(varianceLabel)}</td>
                </tr>
              </table>
              ${
                opts.notes
                  ? `<div style="margin-top:14px;padding:10px 12px;background-color:#f8fafc;border-radius:10px;font-size:12px;color:#475569;"><strong>Catatan Kasir:</strong> ${escapeHtml(opts.notes)}</div>`
                  : ""
              }
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ from: resendFromHeader, to: [to], subject, html }),
      });
      return res.ok ? { ok: true } : { ok: false, error: `Resend ${res.status}` };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Error" };
    }
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpHost && smtpUser && smtpPass) {
    const smtpPort = Number(process.env.SMTP_PORT || 465);
    const secure =
      process.env.SMTP_SECURE !== undefined ? process.env.SMTP_SECURE === "true" : smtpPort === 465;
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({ from: smtpFromHeader, to, subject, html });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "SMTP Error" };
    }
  }

  return { ok: false };
}

async function sendSystemEmail(opts: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ ok: boolean; error?: string }> {
  const to = opts.to.trim().toLowerCase();
  if (!isValidEmail(to)) return { ok: false, error: "Email tidak valid" };

  const rootDomain =
    process.env.NEXT_PUBLIC_ROOT_DOMAIN?.trim().toLowerCase() || "taptic.my.id";
  const defaultFrom =
    process.env.SMTP_FROM?.trim() ||
    process.env.SMTP_USER?.trim() ||
    `TapTic Card <no-reply@${rootDomain}>`;

  const fromHeader = defaultFrom.includes("<")
    ? defaultFrom
    : `"TapTic Card" <${defaultFrom}>`;

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromHeader,
          to: [to],
          subject: opts.subject,
          html: opts.html,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      return res.ok ? { ok: true } : { ok: false, error: `Resend ${res.status}` };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Error" };
    }
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpHost && smtpUser && smtpPass) {
    const smtpPort = Number(process.env.SMTP_PORT || 465);
    const secure =
      process.env.SMTP_SECURE !== undefined ? process.env.SMTP_SECURE === "true" : smtpPort === 465;
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure,
      auth: { user: smtpUser, pass: smtpPass },
    });
    try {
      await transporter.sendMail({
        from: fromHeader,
        to,
        subject: opts.subject,
        html: opts.html,
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "SMTP Error" };
    } finally {
      transporter.close();
    }
  }

  return { ok: false, error: "Email server belum dikonfigurasi" };
}

export async function sendSubscriptionInvoiceEmail(opts: {
  toEmail: string;
  ownerName: string;
  businessName: string;
  orderId: string;
  plan: string;
  billingCycle: string;
  amount: number;
  discountAmount?: number;
  promoCode?: string;
  paymentType?: string;
  expiresAt: Date | null;
}): Promise<{ ok: boolean; error?: string }> {
  const rp = (n: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(n);

  const expiryText = opts.expiresAt
    ? opts.expiresAt.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Selamanya (Lifetime)";
  const cycleText = opts.billingCycle === "YEARLY" ? "Tahunan (365 Hari)" : "Bulanan (30 Hari)";
  const subject = `Kwitansi Pembayaran TapTic ${opts.plan} — ${opts.orderId}`;

  const html = `<!DOCTYPE html>
<html lang="id">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background-color:#1e293b;padding:24px;text-align:center;color:#ffffff;">
              <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#34d399;">PEMBAYARAN LUNAS</div>
              <div style="font-size:20px;font-weight:800;margin-top:6px;">TapTic ${escapeHtml(opts.plan)} Aktif!</div>
              <div style="font-size:12px;opacity:0.85;margin-top:4px;">${escapeHtml(opts.businessName || "Kartu Bisnis TapTic")}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;">
              <p style="margin:0 0 14px;font-size:13px;line-height:1.6;">Halo <strong>${escapeHtml(opts.ownerName || "Owner")}</strong>, terima kasih telah berlangganan <strong>TapTic Card</strong>. Berikut rincian kwitansi pembayaran Anda:</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;padding:10px 0;">
                <tr><td style="padding:5px 0;color:#64748b;">No. Invoice</td><td style="padding:5px 0;text-align:right;font-family:monospace;font-weight:700;">${escapeHtml(opts.orderId)}</td></tr>
                <tr><td style="padding:5px 0;color:#64748b;">Paket</td><td style="padding:5px 0;text-align:right;font-weight:700;">TapTic ${escapeHtml(opts.plan)} — ${cycleText}</td></tr>
                ${
                  opts.promoCode && opts.discountAmount
                    ? `<tr><td style="padding:5px 0;color:#64748b;">Diskon (${escapeHtml(opts.promoCode)})</td><td style="padding:5px 0;text-align:right;font-weight:700;color:#059669;">-${rp(opts.discountAmount)}</td></tr>`
                    : ""
                }
                <tr><td style="padding:5px 0;color:#64748b;">Total Dibayar</td><td style="padding:5px 0;text-align:right;font-weight:800;font-size:15px;">${rp(opts.amount)}</td></tr>
                ${
                  opts.paymentType
                    ? `<tr><td style="padding:5px 0;color:#64748b;">Metode</td><td style="padding:5px 0;text-align:right;text-transform:uppercase;font-weight:600;">${escapeHtml(opts.paymentType.replace(/_/g, " "))}</td></tr>`
                    : ""
                }
                <tr><td style="padding:5px 0;color:#64748b;">Aktif Hingga</td><td style="padding:5px 0;text-align:right;font-weight:700;color:#2563eb;">${escapeHtml(expiryText)}</td></tr>
              </table>
              <div style="text-align:center;margin-top:20px;">
                <a href="${escapeHtml(getAppBaseUrl())}/dashboard" style="display:inline-block;background-color:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 24px;border-radius:12px;">Buka Dashboard Owner</a>
              </div>
              <p style="margin:18px 0 0;font-size:11px;color:#94a3b8;text-align:center;">Email ini dikirim otomatis oleh sistem TapTic Card. Simpan sebagai bukti pembayaran resmi.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return sendSystemEmail({ to: opts.toEmail, subject, html });
}

export async function sendPasswordResetEmail(opts: {
  toEmail: string;
  userName: string;
  resetUrl: string;
}): Promise<{ ok: boolean; error?: string }> {
  const subject = "Reset Password Akun TapTic Anda (Berlaku 15 Menit)";
  const html = `<!DOCTYPE html>
<html lang="id">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:500px;background-color:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background-color:#2563eb;padding:22px;text-align:center;color:#ffffff;">
              <div style="font-size:18px;font-weight:800;">Permintaan Reset Password</div>
              <div style="font-size:12px;opacity:0.9;margin-top:4px;">TapTic Card</div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px;">
              <p style="margin:0 0 12px;font-size:13px;line-height:1.6;">Halo <strong>${escapeHtml(opts.userName || "Pengguna")}</strong>,</p>
              <p style="margin:0 0 18px;font-size:13px;line-height:1.6;color:#334155;">Kami menerima permintaan untuk mengatur ulang password akun TapTic Anda. Klik tombol di bawah ini untuk membuat password baru (tautan hanya berlaku <strong>15 menit</strong> dan hanya bisa dipakai sekali):</p>
              <div style="text-align:center;margin:20px 0;">
                <a href="${escapeHtml(opts.resetUrl)}" style="display:inline-block;background-color:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 26px;border-radius:12px;">Buat Password Baru</a>
              </div>
              <p style="margin:16px 0 0;font-size:11px;color:#64748b;line-height:1.5;">Jika Anda tidak merasa meminta reset password, abaikan saja email ini — password akun Anda tetap aman.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return sendSystemEmail({ to: opts.toEmail, subject, html });
}

export async function sendFormSubmissionEmail(opts: {
  toEmail: string;
  ownerName: string;
  businessName: string;
  formTitle: string;
  senderName: string;
  senderContact: string;
  entries: { label: string; value: string }[];
}): Promise<{ ok: boolean; error?: string }> {
  const subject = `Pesan Baru dari Website ${opts.businessName || "TapTic"}: ${opts.formTitle}`;
  const rowsHtml = opts.entries
    .map(
      (e) =>
        `<tr>
          <td style="padding:7px 0;color:#64748b;vertical-align:top;width:38%;border-bottom:1px solid #f1f5f9;">${escapeHtml(e.label)}</td>
          <td style="padding:7px 0;color:#0f172a;font-weight:600;border-bottom:1px solid #f1f5f9;white-space:pre-line;">${escapeHtml(e.value)}</td>
        </tr>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="id">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background-color:#0f172a;padding:20px 24px;color:#ffffff;">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:#93c5fd;">Pesan Masuk Website</div>
              <div style="font-size:18px;font-weight:800;margin-top:4px;">${escapeHtml(opts.formTitle)}</div>
              <div style="font-size:12px;opacity:0.85;margin-top:2px;">${escapeHtml(opts.businessName || "Website TapTic")}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 24px;">
              <p style="margin:0 0 14px;font-size:13px;line-height:1.6;">Halo <strong>${escapeHtml(opts.ownerName || "Owner")}</strong>, ada pengunjung baru yang mengisi formulir di website Anda:</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;border-top:1px solid #e2e8f0;">
                ${rowsHtml}
              </table>
              <div style="text-align:center;margin-top:20px;">
                <a href="${escapeHtml(getAppBaseUrl())}/dashboard" style="display:inline-block;background-color:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:11px 22px;border-radius:10px;">Lihat di Dashboard Owner</a>
              </div>
              <p style="margin:16px 0 0;font-size:11px;color:#94a3b8;text-align:center;">Pesan ini juga tersimpan otomatis di tab Pesan pada Dashboard Owner Anda.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return sendSystemEmail({ to: opts.toEmail, subject, html });
}
