import Link from "next/link";
import {
  Star,
  Wifi,
  ShoppingBag,
  Share2,
  ShieldCheck,
  Smartphone,
  QrCode,
  ArrowRight,
  KeyRound,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center">
            <img
              src="/logo-taptic.png"
              alt="TapTic Card"
              className="h-10 w-auto object-contain sm:h-11"
            />
          </Link>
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
            Kartu Pintar NFC & QR untuk UMKM, Kafe & Toko
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Satu Kartu Pintar untuk{" "}
            <span className="text-blue-600">Google Review, Wi-Fi & Katalog</span>
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            Pelanggan cukup tap kartu NFC atau scan QR di meja kasir. Owner cukup aktivasi sekali
            dengan PIN lalu bebas ubah isi kartu kapan saja langsung dari HP.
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
        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <Star className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-slate-900">Google Review</h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Arahkan pelanggan langsung ke halaman ulasan Google Maps toko Anda dengan 1 kali tap.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
              <Wifi className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-slate-900">Wi-Fi Instan + QR</h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Tampilkan nama Wi-Fi, tombol salin password 1 klik, serta QR Wi-Fi otomatis.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-slate-900">Katalog Produk & Menu</h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Tampilkan daftar menu atau produk lengkap dengan foto, harga, kategori, dan order WA.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <Share2 className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-slate-900">Sosmed & Aktivasi PIN</h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Kartu baru terkunci PIN aktivasi sebelum diserahkan ke owner agar aman & siap kelola.
            </p>
          </div>
        </div>

        {/* How it works CTA Banner */}
        <div className="mt-12 rounded-2xl border border-slate-200 bg-slate-900 p-6 text-white sm:p-8">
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
                  <p>Atur Google Review, Wi-Fi, Sosmed & Katalog kapan saja.</p>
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
      </section>
    </div>
  );
}
