import Link from "next/link";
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
} from "lucide-react";

const HOME_FAQS = [
  {
    q: "Apakah semua HP pelanggan bisa membuka kartu TapTic?",
    a: "Ya! Kartu fisik TapTic dilengkapi chip NFC (cukup tempel di HP Android/iPhone) sekaligus QR Code cadangan yang bisa di-scan kamera HP apa pun tanpa perlu install aplikasi.",
  },
  {
    q: "Bagaimana cara mengaktifkan kartu baru setelah dibeli?",
    a: "Cukup tap kartu NFC atau scan QR pada fisik kartu Anda, masukkan PIN Aktivasi dari kemasan, lalu buat akun owner. Anda langsung bisa mengatur isi kartu dari HP.",
  },
  {
    q: "Apakah kartu fisik mati jika paket PRO tidak diperpanjang?",
    a: "Tidak! Kartu Anda tetap aktif selamanya di paket BASIC (Profil, Google Review, Kontak WA/Maps, 2 Sosmed, dan 5 Katalog). Data PRO Anda tetap tersimpan aman dan aktif kembali kapan pun Anda perpanjang.",
  },
  {
    q: "Bagaimana cara kerja QRIS Dinamis & Kasir POS TapTic?",
    a: "Owner cukup mengunggah foto QRIS statis tokonya sekali. Sistem otomatis menghasilkan QRIS Dinamis dengan nominal pesanan + kode unik anti-bentrok, lengkap dengan layar Kasir POS, cetak struk thermal 58/80mm, dan laporan omzet.",
  },
];

export default function HomePage() {
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://taptic.my.id").replace(/\/$/, "");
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
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center">
            <img
              src="/logo-taptic.png"
              alt="TapTic Card"
              className="h-10 w-auto object-contain sm:h-11"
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
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/activate"
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Aktivasi Kartu
            </Link>
            <Link
              href="/login"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Masuk
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-blue-700">
            <Smartphone className="h-3.5 w-3.5" />
            All-in-One Kartu Pintar NFC, Kasir POS &amp; Website UMKM
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Satu Kartu Pintar untuk{" "}
            <span className="text-blue-600">Google Review, Katalog QRIS &amp; Website Usaha</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            Pelanggan cukup tap kartu NFC atau scan QR di meja kasir. Owner cukup aktivasi sekali
            dengan PIN lalu bebas kelola kartu, terima pesanan QRIS Dinamis, pakai Kasir POS, hingga
            punya website subdomain sendiri langsung dari HP.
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
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Masuk ke Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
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
              Naikkan rating Google Maps dengan tombol ulasan 1-tap, banner promo kasir, atau mode
              redirect langsung.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
              <Wifi className="h-5 w-5" />
            </div>
            <h2 className="font-bold text-slate-900">Wi-Fi Instan + QR Otomatis</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Pengunjung kafe/toko cukup salin password 1 klik atau scan QR Wi-Fi otomatis tanpa
              tanya kasir.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <h2 className="font-bold text-slate-900">Katalog &amp; QRIS Dinamis</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Pemesanan langsung dari meja dengan QRIS Dinamis (nominal otomatis + kode unik) &amp;
              status pesanan live.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <ShoppingCart className="h-5 w-5" />
            </div>
            <h2 className="font-bold text-slate-900">Kasir POS &amp; Cetak Struk</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Layar kasir lengkap + papan antrean dapur dengan notifikasi suara, struk thermal
              58/80mm, dan laporan omzet.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
              <Globe className="h-5 w-5" />
            </div>
            <h2 className="font-bold text-slate-900">Website Builder &amp; Subdomain</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Buat website resmi usaha (<span className="font-mono text-xs">namausaha.taptic.my.id</span>)
              dengan editor visual, galeri, artikel blog &amp; SEO Google.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="font-bold text-slate-900">Aktivasi PIN Aman</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Setiap kartu fisik terkunci PIN rahasia sebelum diklaim owner, lengkap dengan fitur
              reset mandiri.
            </p>
          </div>
        </div>

        {/* Pricing Comparison */}
        <div id="paket" className="mt-20">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Pilih Paket Sesuai Kebutuhan Usaha
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Setiap aktivasi kartu baru otomatis mendapatkan <strong>Gratis Trial PRO 30 Hari</strong>!
            </p>
          </div>

          <div className="mx-auto mt-8 grid max-w-4xl gap-6 md:grid-cols-2">
            {/* BASIC */}
            <div className="flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
              <div className="text-sm font-bold text-slate-500">PAKET BASIC</div>
              <div className="mt-2 text-3xl font-extrabold text-slate-900">Gratis Selamanya</div>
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

            {/* PRO */}
            <div className="relative flex flex-col rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-amber-50/70 to-white p-6 shadow-md sm:p-8">
              <span className="absolute right-6 top-6 inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-[11px] font-extrabold text-white">
                <Crown className="h-3.5 w-3.5" /> PALING LARIS
              </span>
              <div className="text-sm font-bold text-amber-800">TAPTIC PRO</div>
              <div className="mt-2 flex flex-wrap items-baseline gap-2">
                <span className="text-sm font-semibold text-slate-400 line-through">
                  Rp 99.000
                </span>
                <span className="text-3xl font-extrabold text-slate-900">Rp 49.000</span>
                <span className="text-sm font-medium text-slate-500">/ bulan</span>
              </div>
              <p className="mt-1 text-xs font-semibold text-amber-800">
                Atau Rp 499.000 / tahun (Hemat Rp 89.000!)
              </p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm text-slate-800">
                {[
                  "Semua fitur BASIC + Unlimited Sosmed & Katalog",
                  "Website Builder + Custom Subdomain (usaha.taptic.my.id) + SEO",
                  "Pemesanan Katalog + QRIS Dinamis + Kode Unik + No. Meja",
                  "Kasir POS Layar Penuh + Struk Thermal + Laporan Omzet",
                  "Wi-Fi QR, Banner Promo Voucher, Jam Buka Otomatis",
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
                Order / Upgrade PRO via WA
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
                <summary className="cursor-pointer list-none font-bold text-slate-900">
                  {item.q}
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
            <Link href="/login" className="hover:text-slate-900">
              Masuk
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
