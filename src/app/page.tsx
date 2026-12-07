import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getAppBaseUrl } from "@/lib/utils";
import {
  Star,
  Wifi,
  ShoppingBag,
  ShieldCheck,
  Smartphone,
  ArrowRight,
  KeyRound,
  Globe,
  ShoppingCart,
  Check,
  Crown,
  MessageCircle,
  HelpCircle,
  ChevronDown,
  Mail,
} from "lucide-react";

const HOME_FAQS = [
  {
    q: "Apakah semua HP pelanggan bisa membuka kartu TapTic?",
    a: "Ya! Kartu fisik TapTic dilengkapi chip NFC (cukup tempel di HP Android/iPhone) sekaligus QR Code cadangan yang bisa di-scan kamera HP apa pun tanpa perlu install aplikasi.",
  },
  {
    q: "Bagaimana cara mengaktifkan kartu baru setelah dibeli?",
    a: "Cukup tap kartu NFC atau scan QR pada fisik kartu Anda, masukkan PIN Aktivasi dari kemasan, lalu buat akun owner. Anda langsung bisa mengatur isi kartu dari HP dan otomatis mendapat Gratis Trial BUSINESS 30 Hari.",
  },
  {
    q: "Apakah kartu fisik mati jika paket PRO tidak diperpanjang?",
    a: "Tidak! Kartu Anda tetap aktif selamanya di paket BASIC (Profil, Google Review, Kontak WA/Maps, 2 Sosmed, dan 5 Katalog). Data PRO Anda tetap tersimpan aman dan aktif kembali kapan pun Anda perpanjang.",
  },
  {
    q: "Bagaimana cara kerja QRIS Dinamis, Kasir POS & Struk Email TapTic?",
    a: "Owner cukup mengunggah foto QRIS statis tokonya sekali. Pelanggan bisa pilih Makan di Tempat / Bawa Pulang, membayar via QRIS Dinamis (nominal otomatis + kode unik anti-bentrok), memantau status pesanan live, serta menerima struk thermal 58/80mm, WhatsApp, maupun Email resmi (namausaha@taptic.my.id).",
  },
  {
    q: "Apa bedanya halaman Kartu (/c/) dan Website Subdomain?",
    a: "Halaman Kartu (/c/kode) didesain ringkas untuk tap cepat di meja kasir (Google Review, Wi-Fi, Sosmed, dan Katalog). Sedangkan Website Subdomain (namausaha.taptic.my.id) adalah landing page lengkap yang bisa didesain sendiri dengan 10 blok visual, galeri, artikel blog, serta optimasi SEO Google.",
  },
];

export default async function HomePage() {
  const session = await getSession();
  const panelHref = session ? (session.role === "ADMIN" ? "/admin" : "/dashboard") : "/login";
  const panelLabel = session ? (session.role === "ADMIN" ? "Panel Admin" : "Dashboard") : "Masuk";
  const heroCtaLabel = session
    ? session.role === "ADMIN"
      ? "Buka Panel Admin"
      : "Buka Dashboard"
    : "Masuk ke Dashboard";

  const appUrl = getAppBaseUrl();
  const adminWa = (process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || "6281234567890").replace(/\D/g, "");
  const waOrderUrl = `https://wa.me/${adminWa}?text=${encodeURIComponent(
    "Halo Admin TapTic, saya tertarik pesan kartu pintar TapTic / informasi paket PRO!"
  )}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "TapTic",
        url: appUrl,
        logo: `${appUrl}/logo-taptic.png`,
        description:
          "Platform kartu pintar NFC & QR untuk Google Review, Wi-Fi, Katalog QRIS Dinamis, Kasir POS, dan Website Builder UMKM Indonesia.",
      },
      {
        "@type": "SoftwareApplication",
        name: "TapTic Smart Card, POS & Website Builder",
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: appUrl,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "IDR",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: HOME_FAQS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-3.5">
          <Link href="/" className="flex shrink-0 items-center">
            <img
              src="/logo-taptic.png"
              alt="TapTic Card"
              className="h-8 w-auto object-contain sm:h-11"
            />
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a href="#fitur" className="hover:text-slate-900">
              Fitur
            </a>
            <a href="#paket" className="hover:text-slate-900">
              Paket &amp; Harga
            </a>
            <a href="#faq" className="hover:text-slate-900">
              FAQ
            </a>
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <Link
              href="/activate"
              className="rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 sm:px-3 sm:text-sm"
            >
              Aktivasi
            </Link>
            <Link
              href={panelHref}
              className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 sm:px-4 sm:text-sm"
            >
              {panelLabel}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
            <Smartphone className="h-3.5 w-3.5" />
            Satu Tap, Bisnis Lebih Pintar
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Satu Kartu Pintar,{" "}
            <span className="text-blue-600">Semua Kebutuhan Bisnis Anda</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            Hubungkan pelanggan ke Google Review, Wi-Fi instan, Katalog QRIS Dinamis, Kasir POS,
            hingga Website Usaha — cukup sekali tap NFC atau scan QR.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/activate"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              <KeyRound className="h-4 w-4" />
              Aktivasi Kartu Anda
            </Link>
            <Link
              href={panelHref}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              {heroCtaLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-600" /> Tanpa Install Aplikasi
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-600" /> Gratis Trial BUSINESS 30 Hari
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-600" /> QRIS Dinamis &amp; Kasir POS
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-emerald-600" /> Subdomain &amp; Struk Email
            </span>
          </div>
        </div>

        {/* Feature Grid */}
        <div id="fitur" className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Star className="h-5 w-5" />
            </div>
            <h2 className="font-bold text-slate-900">Google Review &amp; Direct Mode</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Naikkan rating Google Maps dengan tombol ulasan 1-tap, banner promo voucher kasir,
              jam buka otomatis, atau mode redirect langsung.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
              <Wifi className="h-5 w-5" />
            </div>
            <h2 className="font-bold text-slate-900">Wi-Fi Instan + QR Otomatis</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Pengunjung kafe/toko cukup salin password 1 klik atau scan QR Wi-Fi otomatis tanpa
              tanya kasir, lengkap dengan seluruh tautan sosial media.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <h2 className="font-bold text-slate-900">Order Katalog &amp; QRIS Dinamis</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Pilih Makan di Tempat / Bawa Pulang + No. Meja, bayar QRIS Dinamis (nominal otomatis
              + kode unik), dan pantau status pesanan live anti-hilang.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <ShoppingCart className="h-5 w-5" />
            </div>
            <h2 className="font-bold text-slate-900">Kasir POS &amp; Struk Digital</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Layar kasir layar penuh, papan antrean dapur bersuara, cetak struk thermal 58/80mm,
              kirim struk via WhatsApp &amp; Email, plus laporan omzet CSV.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
              <Globe className="h-5 w-5" />
            </div>
            <h2 className="font-bold text-slate-900">Website Builder &amp; Subdomain SEO</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Buat website resmi usaha (<span className="font-mono text-xs">usaha.taptic.my.id</span>)
              dengan 10 blok visual, galeri, artikel blog &amp; struktur SEO Google otomatis.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
              <Mail className="h-5 w-5" />
            </div>
            <h2 className="font-bold text-slate-900">Email Struk Resmi &amp; PIN Aman</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Struk elektronik terkirim atas nama subdomain toko (<span className="font-mono text-xs">usaha@taptic.my.id</span>),
              plus kartu fisik terkunci PIN rahasia &amp; reset mandiri.
            </p>
          </div>
        </div>

        {/* Pricing Comparison — 3 Tiers (BASIC, PRO, BUSINESS) */}
        <div id="paket" className="mt-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Pilih Paket Sesuai Kebutuhan Usaha
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Setiap aktivasi kartu baru otomatis mendapatkan{" "}
              <strong className="text-indigo-700">Gratis Trial BUSINESS 30 Hari</strong> — rasakan
              semua fitur terlengkap tanpa komitmen!
            </p>
          </div>

          <div className="mx-auto mt-8 grid max-w-6xl gap-5 md:grid-cols-3">
            {/* 1. BASIC */}
            <div className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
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
                  "Hingga 2 akun Sosial Media",
                  "Hingga 5 item Katalog Produk/Menu",
                  "Edit kapan saja langsung dari HP",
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
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                Pesan Kartu Fisik via WA
              </a>
            </div>

            {/* 2. PRO */}
            <div className="flex flex-col rounded-3xl border-2 border-amber-300 bg-gradient-to-b from-amber-50/60 to-white p-6 shadow-sm">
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
                  Rp 49.000
                </span>
                <span className="text-sm font-medium text-slate-500">/ bulan</span>
              </div>
              <p className="mt-1 text-xs font-semibold text-amber-800">
                Atau Rp 499.000 / tahun (Hemat Rp 89.000)
              </p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm text-slate-800">
                {[
                  "Semua fitur BASIC + Unlimited Sosmed & Katalog",
                  "Website Builder + Subdomain (usaha.taptic.my.id) + SEO",
                  "Link Cantik (/c/namausaha) & Mode 1-Tap Direct Review",
                  "Wi-Fi QR, Banner Promo, Jam Buka & QRIS Statis",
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
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-amber-600"
              >
                <Crown className="h-4 w-4" />
                Order / Upgrade PRO
              </a>
            </div>

            {/* 3. BUSINESS */}
            <div className="relative flex flex-col rounded-3xl border-2 border-indigo-500 bg-gradient-to-b from-indigo-50/80 via-white to-white p-6 shadow-lg">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                  TAPTIC BUSINESS
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                  <Crown className="h-3 w-3" /> PALING LENGKAP
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
                <span className="text-sm font-semibold text-slate-400 line-through">
                  Rp 149.000
                </span>
                <span className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                  Rp 99.000
                </span>
                <span className="text-sm font-medium text-slate-500">/ bulan</span>
              </div>
              <p className="mt-1 text-xs font-semibold text-indigo-700">
                Atau Rp 999.000 / tahun (Hemat Rp 189.000!)
              </p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm text-slate-800">
                {[
                  "Semua fitur PRO (Website Builder + Subdomain SEO)",
                  "Self-Ordering QRIS Dinamis + Kode Unik + QR No. Meja",
                  "Varian/Topping Menu, Voucher Diskon Otomatis & Auto-Stok",
                  "Kasir POS Layar Penuh + Notif Bayar Live & Antrean Dapur",
                  "PIN Kasir Karyawan + Print Bluetooth Thermal + Email Struk",
                  "Tutup Shift Kasir (Rekonsiliasi Laci) & Laba Bersih (HPP)",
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
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-indigo-700"
              >
                <Crown className="h-4 w-4" />
                Order / Upgrade BUSINESS
              </a>
            </div>
          </div>
        </div>

        {/* How it works CTA Banner */}
        <div className="mt-16 rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white sm:p-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-400">
                <ShieldCheck className="h-4 w-4" />
                3 Langkah Mudah Mulai
              </div>
              <h2 className="mt-1 text-xl font-bold">Sudah Punya Kartu Fisik TapTic?</h2>
              <div className="mt-3 grid gap-2 text-sm text-slate-300 sm:grid-cols-3 sm:gap-6">
                <div>
                  <p className="font-semibold text-white">1. Tap atau Scan QR</p>
                  <p>Tempelkan kartu NFC ke HP atau scan QR di fisik kartu Anda.</p>
                </div>
                <div>
                  <p className="font-semibold text-white">2. Masukkan PIN Aktivasi</p>
                  <p>Input PIN rahasia dari kemasan untuk mengklaim kartu.</p>
                </div>
                <div>
                  <p className="font-semibold text-white">3. Kelola dari HP</p>
                  <p>Atur Google Review, Wi-Fi, Katalog, POS &amp; Website kapan saja.</p>
                </div>
              </div>
            </div>
            <Link
              href="/activate"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 hover:bg-slate-100"
            >
              Aktivasi Sekarang
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* FAQ Section for SEO & Conversion */}
        <div id="faq" className="mx-auto mt-20 max-w-3xl">
          <div className="mb-8 text-center">
            <h2 className="inline-flex items-center gap-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              <HelpCircle className="h-6 w-6 text-blue-600" />
              Pertanyaan Umum (FAQ)
            </h2>
          </div>
          <div className="space-y-3">
            {HOME_FAQS.map((item) => (
              <details
                key={item.q}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold text-slate-900">
                  <span>{item.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white px-4 py-8 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 sm:flex-row">
          <div>© {new Date().getFullYear()} TapTic. Platform Kartu Pintar NFC, POS &amp; Website UMKM.</div>
          <div className="flex items-center gap-4">
            <Link href="/activate" className="hover:text-slate-900">
              Aktivasi Kartu
            </Link>
            <Link href={panelHref} className="hover:text-slate-900">
              {panelLabel}
            </Link>
            <a href={waOrderUrl} target="_blank" rel="noopener noreferrer" className="hover:text-slate-900">
              Hubungi Admin
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
