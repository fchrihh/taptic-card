"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Crown, MessageCircle } from "lucide-react";

export function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out will-change-transform ${
        visible ? "translate-y-0 opacity-100 scale-100" : "translate-y-7 opacity-0 scale-[0.98]"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function InteractiveFaq({ items }: { items: { q: string; a: string }[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={item.q}
            className={`overflow-hidden rounded-2xl border bg-white transition-all duration-300 ${
              isOpen
                ? "border-blue-300 shadow-md shadow-blue-900/5"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span className="text-sm font-bold text-slate-900 sm:text-base">{item.q}</span>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-300 ${
                  isOpen ? "rotate-180 text-blue-600" : ""
                }`}
              />
            </button>
            <div
              className={`grid transition-all duration-300 ease-out ${
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <p className="border-t border-slate-100 px-5 pb-4 pt-3 text-sm leading-relaxed text-slate-600">
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function LandingPricing({ waOrderUrl }: { waOrderUrl: string }) {
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");

  return (
    <div>
      {/* Animated Billing Switch */}
      <div className="mt-6 flex justify-center">
        <div className="inline-flex items-center rounded-2xl border border-slate-200 bg-slate-100/90 p-1">
          <button
            type="button"
            onClick={() => setBilling("monthly")}
            className={`rounded-xl px-4 py-2 text-xs font-extrabold transition-all ${
              billing === "monthly"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Bayar Bulanan
          </button>
          <button
            type="button"
            onClick={() => setBilling("yearly")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-all ${
              billing === "yearly"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Bayar Tahunan
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                billing === "yearly"
                  ? "bg-white/20 text-white"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              Hemat 16%
            </span>
          </button>
        </div>
      </div>

      <div className="mx-auto mt-8 grid max-w-6xl gap-5 md:grid-cols-3">
        {/* 1. BASIC */}
        <Reveal delay={0}>
          <div className="flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:shadow-lg">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              PAKET BASIC
            </div>
            <div className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Gratis Selamanya
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Sudah termasuk saat membeli kartu fisik NFC &amp; QR TapTic.
            </p>
            <ul className="mt-6 flex-1 space-y-2.5 text-sm text-slate-700">
              {[
                "Halaman Kartu Pintar (/c/kode)",
                "Tombol Google Review & Kontak WA/Maps",
                "1 Jaringan Wi-Fi Instan (+ QR) & Banner Promo",
                "Hingga 2 akun Sosial Media",
                "Hingga 5 item Katalog Produk/Menu",
              ].map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <a
              href={waOrderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-50"
            >
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              Pesan Kartu Fisik via WA
            </a>
          </div>
        </Reveal>

        {/* 2. PRO */}
        <Reveal delay={100}>
          <div className="flex h-full flex-col rounded-3xl border-2 border-amber-300 bg-gradient-to-b from-amber-50/70 to-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-amber-500/10">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                TAPTIC PRO
              </div>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                BRANDING &amp; WEB
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
              <span className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {billing === "monthly" ? "Rp 49.000" : "Rp 499.000"}
              </span>
              <span className="text-sm font-medium text-slate-500">
                / {billing === "monthly" ? "bulan" : "tahun"}
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-amber-800">
              {billing === "monthly"
                ? "Atau Rp 499.000 / tahun (Hemat Rp 89.000)"
                : "Hemat Rp 89.000 dibanding bayar bulanan!"}
            </p>
            <ul className="mt-6 flex-1 space-y-2.5 text-sm text-slate-800">
              {[
                "Semua fitur BASIC + Unlimited Sosmed & Katalog",
                "Website Builder + Subdomain (usaha.taptic.my.id) + SEO",
                "Link Cantik (/c/namausaha) & Mode 1-Tap Direct Review",
                "Kartu Stamp Member Digital, Multi Wi-Fi & QRIS Statis",
                "Analitik 5 Metrik + Cari Link Review Otomatis",
                "Tema Premium, Custom Favicon & Hapus Watermark",
              ].map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <a
              href={waOrderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-amber-600"
            >
              <Crown className="h-4 w-4" />
              Order / Upgrade PRO
            </a>
          </div>
        </Reveal>

        {/* 3. BUSINESS */}
        <Reveal delay={200}>
          <div className="relative flex h-full flex-col rounded-3xl border-2 border-indigo-500 bg-gradient-to-b from-indigo-50/85 via-white to-white p-6 shadow-xl shadow-indigo-500/15 transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl hover:shadow-indigo-500/20">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                TAPTIC BUSINESS
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                <Crown className="h-3 w-3" /> PALING LENGKAP
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
              <span className="text-sm font-semibold text-slate-400 line-through">
                {billing === "monthly" ? "Rp 149.000" : "Rp 1.188.000"}
              </span>
              <span className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {billing === "monthly" ? "Rp 99.000" : "Rp 999.000"}
              </span>
              <span className="text-sm font-medium text-slate-500">
                / {billing === "monthly" ? "bulan" : "tahun"}
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-indigo-700">
              {billing === "monthly"
                ? "Atau Rp 999.000 / tahun (Hemat Rp 189.000!)"
                : "Hemat Rp 189.000 + Gratis Setup Awal!"}
            </p>
            <ul className="mt-6 flex-1 space-y-2.5 text-sm text-slate-800">
              {[
                "Semua fitur PRO (Website Builder + Subdomain SEO)",
                "Self-Ordering QRIS Dinamis + Kode Unik + QR No. Meja",
                "Varian/Topping, Voucher Diskon Otomatis & Auto-Stok",
                "Kasir POS + Open Bill + Split Bill + PIN Karyawan",
                "Layar Dapur (KDS), Layar TV Antrean & Auto-Stamp POS",
                "Tutup Shift Kasir (Auto Email) & Laba Bersih (HPP)",
              ].map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <a
              href={waOrderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-indigo-600/25 transition hover:bg-indigo-700"
            >
              <Crown className="h-4 w-4" />
              Order / Upgrade BUSINESS
            </a>
          </div>
        </Reveal>
      </div>
    </div>
  );
}
