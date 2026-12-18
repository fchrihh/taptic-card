import Link from "next/link";
import {
  Smartphone,
  Star,
  Wifi,
  ShoppingBag,
  ShieldCheck,
  ArrowRight,
  KeyRound,
  Check,
  MessageCircle,
  HelpCircle,
  Globe,
  ShoppingCart,
  Eye,
  Tag,
  Award,
  ChefHat,
  Zap,
  Coffee,
  Utensils,
  Scissors,
  Stethoscope,
  Building2,
  Wrench,
  Camera,
  CakeSlice,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { getAppBaseUrl } from "@/lib/utils";
import HeroCardShowcase from "@/components/landing/HeroCardShowcase";
import {
  InteractiveFaq,
  LandingPricing,
  Reveal,
} from "@/components/landing/LandingMotion";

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
    q: "Apakah kartu fisik mati jika paket PRO / BUSINESS tidak diperpanjang?",
    a: "Tidak! Kartu Anda tetap aktif selamanya di paket BASIC (Profil, Google Review, Kontak WA/Maps, 2 Sosmed, dan 5 Katalog). Data PRO/BUSINESS Anda tetap tersimpan aman dan aktif kembali kapan pun Anda perpanjang.",
  },
  {
    q: "Bagaimana cara kerja QRIS Dinamis, Kasir POS & Layar Dapur (KDS)?",
    a: "Owner cukup mengunggah foto QRIS statis tokonya sekali. Pelanggan bisa pilih Makan di Tempat / Bawa Pulang, membayar via QRIS Dinamis (nominal otomatis + kode unik), mengonfirmasi langsung ke kasir, sementara dapur menerima tiket live di Layar Dapur (KDS) & Layar TV Antrean.",
  },
  {
    q: "Apa bedanya halaman Kartu (/c/) dan Website Subdomain?",
    a: "Halaman Kartu (/c/kode) didesain ringkas untuk tap cepat di meja kasir (Google Review, Multi Wi-Fi, Stamp Member, Sosmed, dan Katalog). Sedangkan Website Subdomain (namausaha.taptic.my.id) adalah landing page lengkap yang bisa didesain sendiri dengan 10 blok visual, galeri, artikel blog, serta optimasi SEO Google.",
  },
];

const USE_CASES = [
  { icon: <Coffee className="h-3.5 w-3.5 text-amber-700" />, label: "Kafe & Coffee Shop" },
  { icon: <Utensils className="h-3.5 w-3.5 text-orange-600" />, label: "Restoran & Warung Makan" },
  { icon: <Scissors className="h-3.5 w-3.5 text-slate-700" />, label: "Barbershop & Salon" },
  { icon: <Stethoscope className="h-3.5 w-3.5 text-emerald-600" />, label: "Klinik & Apotek" },
  { icon: <ShoppingBag className="h-3.5 w-3.5 text-blue-600" />, label: "Toko Retail & Butik" },
  { icon: <Building2 className="h-3.5 w-3.5 text-indigo-600" />, label: "Hotel & Villa" },
  { icon: <Wrench className="h-3.5 w-3.5 text-slate-600" />, label: "Bengkel & Cuci Mobil" },
  { icon: <Camera className="h-3.5 w-3.5 text-slate-700" />, label: "Studio & Agency Jasa" },
  { icon: <CakeSlice className="h-3.5 w-3.5 text-rose-600" />, label: "Bakery & Dessert Shop" },
];

const FEATURES = [
  {
    icon: <Star className="h-5 w-5" />,
    iconTone: "bg-amber-100 text-amber-600",
    glow: "hover:border-amber-300/80 hover:shadow-amber-500/10",
    title: "Google Review 1-Tap & Cari Otomatis",
    desc: "Cari nama usaha langsung dari dashboard untuk dapat link review otomatis. Naikkan rating bintang 5 Google Maps tanpa ribet.",
  },
  {
    icon: <Wifi className="h-5 w-5" />,
    iconTone: "bg-emerald-100 text-emerald-600",
    glow: "hover:border-emerald-300/80 hover:shadow-emerald-500/10",
    title: "Multi Wi-Fi Instan & QR per Area",
    desc: "Punya Wi-Fi Lantai 1, Lantai 2, dan Outdoor? Tampilkan semuanya lengkap dengan tombol salin password 1 klik & QR siap cetak.",
  },
  {
    icon: <ShoppingBag className="h-5 w-5" />,
    iconTone: "bg-purple-100 text-purple-600",
    glow: "hover:border-purple-300/80 hover:shadow-purple-500/10",
    title: "Self-Order QRIS Dinamis & Notif Live",
    desc: "Pilih Dine-In / Takeaway + No. Meja + Varian/Topping, bayar QRIS Dinamis otomatis, dan konfirmasi bayar langsung berbunyi di kasir.",
  },
  {
    icon: <ShoppingCart className="h-5 w-5" />,
    iconTone: "bg-blue-100 text-blue-600",
    glow: "hover:border-blue-300/80 hover:shadow-blue-500/10",
    title: "Kasir POS, Open Bill, Split Bill & HPP",
    desc: "Kasir layar penuh + PIN karyawan, Open Bill & Split Bill, cetak Bluetooth Thermal, Tutup Shift auto-email Owner, & Laba Bersih (HPP).",
  },
  {
    icon: <ChefHat className="h-5 w-5" />,
    iconTone: "bg-orange-100 text-orange-600",
    glow: "hover:border-orange-300/80 hover:shadow-orange-500/10",
    title: "Layar Dapur (KDS) & TV Antrean Suara",
    desc: "Kirim pesanan langsung ke tablet dapur lengkap dengan timer masak, plus layar TV ruang tunggu dengan panggilan suara Bahasa Indonesia.",
  },
  {
    icon: <Globe className="h-5 w-5" />,
    iconTone: "bg-indigo-100 text-indigo-600",
    glow: "hover:border-indigo-300/80 hover:shadow-indigo-500/10",
    title: "Website Subdomain SEO & Stamp Member",
    desc: "Website resmi usaha.taptic.my.id dengan 10 blok visual & SEO Google otomatis, plus Kartu Stamp Loyalty Digital agar pelanggan balik lagi.",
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
    "Halo Admin TapTic, saya tertarik pesan kartu pintar TapTic / informasi paket PRO & BUSINESS!"
  )}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "TapTic Card",
        url: appUrl,
        logo: `${appUrl}/logo-taptic.png`,
        description:
          "Platform kartu pintar NFC & QR untuk Google Review, Multi Wi-Fi, Katalog QRIS Dinamis, Kasir POS, Layar Dapur KDS, Stamp Loyalty, dan Website Builder UMKM Indonesia.",
      },
      {
        "@type": "SoftwareApplication",
        name: "TapTic Card — Smart Card, POS & Website Builder",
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
    <div className="min-h-screen overflow-x-clip bg-white text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Sticky Glassmorphic Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-3.5">
          <Link href="/" className="flex shrink-0 items-center transition hover:opacity-90">
            <img
              src="/logo-taptic.png"
              alt="TapTic Card"
              className="h-8 w-auto object-contain sm:h-10"
            />
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 md:flex">
            <a href="#fitur" className="transition hover:text-blue-600">
              Fitur
            </a>
            <a href="#cara-kerja" className="transition hover:text-blue-600">
              Cara Kerja
            </a>
            <a href="#paket" className="transition hover:text-blue-600">
              Paket &amp; Harga
            </a>
            <a href="#faq" className="transition hover:text-blue-600">
              FAQ
            </a>
            <Link href="/demo" className="text-indigo-600 transition hover:text-indigo-700">
              Demo Live
            </Link>
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <Link
              href="/activate"
              className="rounded-xl px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 sm:px-3.5 sm:text-sm"
            >
              Aktivasi
            </Link>
            <Link
              href={panelHref}
              className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800 active:scale-95 sm:px-4 sm:text-sm"
            >
              {panelLabel}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section — Split Layout with Ambient Aurora + 3D Interactive Card (/39.png) */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white pb-16 pt-10 sm:pb-24 sm:pt-16">
        {/* Ambient Animated Aurora Blobs */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="animate-blob absolute -left-24 -top-24 h-80 w-80 rounded-full bg-blue-400/20 blur-3xl sm:h-[420px] sm:w-[420px]" />
          <div className="animate-blob-delayed absolute -right-24 top-12 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl sm:h-[420px] sm:w-[420px]" />
          <div className="absolute bottom-0 left-1/2 h-40 w-[80%] -translate-x-1/2 rounded-full bg-amber-300/10 blur-3xl" />
        </div>

        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-8">
          {/* Left Copy & CTA */}
          <div className="min-w-0 text-center lg:col-span-6 lg:text-left">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-200/90 bg-blue-50/90 px-3.5 py-1.5 text-xs font-bold text-blue-700 shadow-2xs backdrop-blur sm:mb-5">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-600" />
              </span>
              Satu Tap, Bisnis Lebih Pintar
            </div>

            <h1 className="text-[1.85rem] font-black leading-[1.15] tracking-tight text-slate-900 sm:text-5xl lg:text-[3.25rem]">
              Satu Kartu Pintar,{" "}
              <span className="animate-gradient-text bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Semua Kebutuhan Bisnis Anda
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:mt-5 sm:text-lg lg:mx-0">
              Hubungkan pelanggan ke <strong>Google Review</strong>, <strong>Multi Wi-Fi</strong>,{" "}
              <strong>Self-Order QRIS Dinamis</strong>, <strong>Kasir POS + KDS</strong>,{" "}
              <strong>Stamp Member</strong>, hingga <strong>Website Subdomain SEO</strong> — cukup
              sekali tap NFC atau scan QR.
            </p>

            <div className="mt-6 flex flex-col items-stretch justify-center gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center lg:justify-start">
              <Link
                href="/activate"
                className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-blue-600/25 transition hover:-translate-y-0.5 hover:bg-blue-700 active:scale-95 sm:px-6 sm:py-3.5"
              >
                <KeyRound className="h-4 w-4" />
                Aktivasi Kartu Anda
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <div className="grid grid-cols-2 gap-2.5 sm:contents">
                <Link
                  href="/demo"
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-3.5 py-3 text-xs font-extrabold text-indigo-700 shadow-2xs transition hover:-translate-y-0.5 hover:bg-indigo-100 sm:gap-2 sm:px-5 sm:py-3.5 sm:text-sm"
                >
                  <Eye className="h-4 w-4 shrink-0" />
                  Demo Live
                </Link>
                <a
                  href={waOrderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-300 bg-white px-3.5 py-3 text-xs font-bold text-slate-800 shadow-2xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:bg-emerald-50/50 sm:gap-2 sm:px-5 sm:py-3.5 sm:text-sm"
                >
                  <MessageCircle className="h-4 w-4 shrink-0 text-emerald-600" />
                  Pesan Kartu
                </a>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-slate-500 sm:mt-7 sm:gap-x-5 sm:text-xs lg:justify-start">
              <span className="inline-flex items-center gap-1">
                <Check className="h-3.5 w-3.5 text-emerald-600" /> Tanpa Install Aplikasi
              </span>
              <span className="inline-flex items-center gap-1">
                <Check className="h-3.5 w-3.5 text-emerald-600" /> Gratis Trial BUSINESS 30 Hari
              </span>
              <span className="inline-flex items-center gap-1">
                <Check className="h-3.5 w-3.5 text-emerald-600" /> Android &amp; iPhone
              </span>
            </div>
          </div>

          {/* Right Interactive 3D Physical Card Showcase (/39.png) */}
          <div className="min-w-0 lg:col-span-6">
            <HeroCardShowcase />
          </div>
        </div>
      </section>

      {/* Infinite Smooth Use-Case Marquee Strip */}
      <div className="relative w-full max-w-full overflow-hidden border-y border-slate-200/80 bg-slate-50/80 py-3.5">
        <div className="flex w-max animate-marquee items-center gap-4">
          {[...USE_CASES, ...USE_CASES].map((item, i) => (
            <span
              key={i}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-bold text-slate-700 shadow-2xs"
            >
              {item.icon}
              {item.label}
            </span>
          ))}
        </div>
      </div>

      {/* Animated Bento Feature Grid */}
      <section id="fitur" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-extrabold text-indigo-700">
              <Zap className="h-3.5 w-3.5" /> EKOSISTEM ALL-IN-ONE
            </span>
            <h2 className="mt-3 text-2xl font-black tracking-tight text-slate-900 sm:text-4xl">
              Semua Fitur Canggih dalam Satu Kartu
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
              Tidak perlu bayar 4 aplikasi terpisah. Dari ulasan Google, menu digital, kasir POS,
              sampai website SEO — semuanya terintegrasi rapi.
            </p>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feat, idx) => (
            <Reveal key={feat.title} delay={idx * 70}>
              <div
                className={`group flex h-full flex-col rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl ${feat.glow}`}
              >
                <div
                  className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 ${feat.iconTone}`}
                >
                  {feat.icon}
                </div>
                <h3 className="text-base font-extrabold text-slate-900">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Visual How-It-Works Dark Showcase */}
      <section id="cara-kerja" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-[32px] bg-slate-950 p-6 text-white shadow-2xl sm:p-10 lg:p-12">
            {/* Subtle glowing gradient accents */}
            <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-blue-600/25 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-20 h-72 w-72 rounded-full bg-indigo-600/25 blur-3xl" />

            <div className="relative grid items-center gap-8 lg:grid-cols-12">
              <div className="min-w-0 lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/15 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-blue-300 ring-1 ring-blue-400/30">
                  <ShieldCheck className="h-4 w-4" />3 Langkah Mudah Mulai
                </div>
                <h2 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
                  Sudah Punya Kartu Fisik TapTic? Aktifkan dalam 60 Detik!
                </h2>

                <div className="mt-7 grid gap-4 sm:grid-cols-3">
                  {[
                    {
                      step: "01",
                      title: "Tap NFC / Scan QR",
                      desc: "Tempelkan kartu fisik ke HP atau scan QR di sudut kiri kartu.",
                    },
                    {
                      step: "02",
                      title: "Masukkan PIN Rahasia",
                      desc: "Input kode PIN aktivasi dari kemasan untuk klaim kepemilikan.",
                    },
                    {
                      step: "03",
                      title: "Kelola dari HP",
                      desc: "Atur Google Review, Multi Wi-Fi, Menu, POS & Website kapan saja.",
                    },
                  ].map((s) => (
                    <div
                      key={s.step}
                      className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur transition hover:border-blue-400/40 hover:bg-white/10"
                    >
                      <div className="font-mono text-xs font-black text-blue-400">STEP {s.step}</div>
                      <div className="mt-1.5 text-sm font-extrabold text-white">{s.title}</div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">{s.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-7 flex flex-wrap gap-3">
                  <Link
                    href="/activate"
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-slate-950 shadow-md transition hover:bg-blue-50 active:scale-95"
                  >
                    Aktivasi Sekarang
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href={panelHref}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/15"
                  >
                    {heroCtaLabel}
                  </Link>
                </div>
              </div>

              {/* Right Mini Physical Card Preview */}
              <div className="min-w-0 lg:col-span-5">
                <div className="relative mx-auto max-w-sm">
                  <div className="animate-float-slow overflow-hidden rounded-2xl border border-white/20 shadow-2xl shadow-blue-950/60">
                    <img
                      src="/39.png"
                      alt="Desain Kartu Fisik TapTic"
                      className="block w-full object-cover"
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-center gap-4 text-[11px] font-semibold text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Smartphone className="h-3.5 w-3.5 text-blue-400" /> Chip NFC NTAG215
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Award className="h-3.5 w-3.5 text-amber-400" /> Anti Air &amp; Tahan Lama
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 3-Tier Animated Pricing Section */}
      <section id="paket" className="bg-slate-50/70 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
                <Tag className="h-3.5 w-3.5" /> HARGA TRANSPARAN
              </span>
              <h2 className="mt-3 text-2xl font-black tracking-tight text-slate-900 sm:text-4xl">
                Pilih Paket Sesuai Skala Usaha Anda
              </h2>
              <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
                Setiap aktivasi kartu baru otomatis mendapatkan{" "}
                <strong className="text-indigo-700">Gratis Trial BUSINESS 30 Hari</strong> — rasakan
                semua fitur terlengkap tanpa komitmen!
              </p>
            </div>
          </Reveal>

          <LandingPricing waOrderUrl={waOrderUrl} />
        </div>
      </section>

      {/* Interactive Accordion FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
        <Reveal>
          <div className="mb-8 text-center">
            <h2 className="inline-flex items-center gap-2 text-2xl font-black text-slate-900 sm:text-3xl">
              <HelpCircle className="h-6 w-6 text-blue-600" />
              Pertanyaan Umum (FAQ)
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Masih ragu? Klik pertanyaan di bawah untuk melihat jawabannya.
            </p>
          </div>
        </Reveal>

        <Reveal delay={80}>
          <InteractiveFaq items={HOME_FAQS} />
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <img src="/logo-taptic.png" alt="TapTic" className="h-7 w-auto object-contain" />
            <span>© {new Date().getFullYear()} TapTic Card — Satu Tap, Bisnis Lebih Pintar.</span>
          </div>
          <div className="flex items-center gap-5 font-semibold">
            <Link href="/activate" className="transition hover:text-slate-900">
              Aktivasi Kartu
            </Link>
            <Link href={panelHref} className="transition hover:text-slate-900">
              {panelLabel}
            </Link>
            <a
              href={waOrderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-600 transition hover:text-emerald-700"
            >
              WhatsApp Admin
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
