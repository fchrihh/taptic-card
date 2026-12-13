"use client";

import { useState } from "react";
import { Award, CheckCircle2, QrCode, Smartphone, Star, Wifi } from "lucide-react";

const TAP_DEMOS = [
  {
    icon: <Star className="h-4 w-4 text-amber-500" />,
    title: "Google Review 1-Tap",
    desc: "Langsung buka halaman ulasan bintang 5 usaha Anda!",
    tone: "border-amber-200 bg-amber-50 text-amber-900",
  },
  {
    icon: <QrCode className="h-4 w-4 text-indigo-600" />,
    title: "Order & QRIS Dinamis",
    desc: "Nominal Rp 45.018 terisi otomatis + notif masuk kasir!",
    tone: "border-indigo-200 bg-indigo-50 text-indigo-900",
  },
  {
    icon: <Wifi className="h-4 w-4 text-emerald-600" />,
    title: "Multi Wi-Fi Instan",
    desc: "Pilih Wi-Fi Lantai 1 / Outdoor, salin password 1 klik!",
    tone: "border-emerald-200 bg-emerald-50 text-emerald-900",
  },
  {
    icon: <Award className="h-4 w-4 text-purple-600" />,
    title: "Stamp Member Digital",
    desc: "+1 Stamp otomatis masuk — 10 stamp gratis 1 menu!",
    tone: "border-purple-200 bg-purple-50 text-purple-900",
  },
];

export default function HeroCardShowcase() {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  const [demoIdx, setDemoIdx] = useState(0);
  const [tapping, setTapping] = useState(false);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 18;
    const rx = (0.5 - py) * 14;
    setTilt({ rx, ry, gx: px * 100, gy: py * 100, active: true });
  }

  function handleMouseLeave() {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  }

  function handleSimulateTap() {
    setTapping(true);
    setDemoIdx((prev) => (prev + 1) % TAP_DEMOS.length);
    setTimeout(() => setTapping(false), 550);
  }

  const activeDemo = TAP_DEMOS[demoIdx];

  return (
    <div className="relative mx-auto w-full max-w-[540px] overflow-hidden px-1 py-4 sm:overflow-visible sm:px-0 sm:py-6">
      {/* Concentric NFC Ripple Rings behind the card */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <div className="animate-nfc-ripple h-52 w-52 rounded-full border-2 border-blue-400/35 sm:h-80 sm:w-80" />
        <div className="animate-nfc-ripple-delayed absolute h-52 w-52 rounded-full border-2 border-indigo-400/30 sm:h-80 sm:w-80" />
      </div>

      {/* Floating Badge Top-Left: Google Review */}
      <div className="animate-float-delayed pointer-events-none absolute -left-2 -top-2 z-20 hidden items-center gap-2 rounded-2xl border border-white/80 bg-white/95 px-3.5 py-2 shadow-lg shadow-slate-900/10 backdrop-blur sm:flex">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
          <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
        </div>
        <div className="text-left">
          <div className="text-[11px] font-extrabold text-slate-900">4.9 ★ Google Review</div>
          <div className="text-[10px] font-medium text-emerald-600">+142 ulasan baru</div>
        </div>
      </div>

      {/* Floating Badge Top-Right: QRIS Dinamis */}
      <div className="animate-float-reverse pointer-events-none absolute -right-2 top-3 z-20 hidden items-center gap-2 rounded-2xl border border-white/80 bg-white/95 px-3.5 py-2 shadow-lg shadow-slate-900/10 backdrop-blur sm:flex">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-4 w-4" />
        </div>
        <div className="text-left">
          <div className="text-[11px] font-extrabold text-slate-900">QRIS Dinamis Lunas</div>
          <div className="text-[10px] font-semibold text-slate-500">Rp 45.018 • Meja 04</div>
        </div>
      </div>

      {/* 3D Interactive Physical Card Container */}
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleSimulateTap}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleSimulateTap();
          }
        }}
        title="Gerakkan kursor atau klik kartu untuk simulasi Tap NFC!"
        className="relative z-10 cursor-pointer select-none [perspective:1200px]"
      >
        <div
          className={`relative mx-auto overflow-hidden rounded-[22px] border border-slate-200/90 bg-white shadow-[0_28px_65px_-18px_rgba(15,23,42,0.35),0_10px_25px_-10px_rgba(37,99,235,0.22)] transition-transform duration-200 ease-out sm:rounded-[26px] ${
            !tilt.active ? "animate-float-slow" : ""
          } ${tapping ? "scale-[0.97]" : ""}`}
          style={
            tilt.active
              ? {
                  transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.02)`,
                }
              : undefined
          }
        >
          {/* Real TapTic Smart Card Image */}
          <img
            src="/39.png"
            alt="Contoh Kartu Fisik NFC & QR TapTic Card"
            className="block w-full object-cover"
          />

          {/* Dynamic Pointer Specular Glare */}
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: tilt.active ? 0.35 : 0,
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.9), transparent 55%)`,
            }}
          />

          {/* Continuous Luxury Sheen Sweep */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="animate-sheen absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/65 to-transparent" />
          </div>

          {/* Tap Pulse Flash */}
          {tapping && (
            <div className="pointer-events-none absolute inset-0 bg-blue-500/15 transition-opacity" />
          )}
        </div>
      </div>

      {/* Interactive Tap Simulation Bar Below Card */}
      <div className="relative z-20 mt-4 flex w-full flex-col items-center gap-2 sm:mt-5 sm:gap-2.5">
        <div
          key={demoIdx}
          className={`flex w-full max-w-md items-center gap-2.5 rounded-2xl border px-3 py-2.5 shadow-sm transition-all duration-300 sm:gap-3 sm:px-4 ${activeDemo.tone}`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white shadow-2xs">
            {activeDemo.icon}
          </div>
          <div className="min-w-0 flex-1 text-left">
            <div className="truncate text-xs font-extrabold">{activeDemo.title}</div>
            <div className="truncate text-[11px] opacity-85">{activeDemo.desc}</div>
          </div>
          <button
            type="button"
            onClick={handleSimulateTap}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-slate-800 active:scale-95 sm:px-3"
          >
            <Smartphone className="h-3 w-3 text-amber-400" />
            Tap
          </button>
        </div>
        <p className="px-2 text-center text-[11px] font-medium text-slate-400">
          Ketuk kartu atau tombol <strong>Tap</strong> untuk simulasi aksi NFC
        </p>
      </div>
    </div>
  );
}
