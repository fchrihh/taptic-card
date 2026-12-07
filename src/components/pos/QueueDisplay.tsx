"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, ChefHat, Maximize2, Volume2, VolumeX } from "lucide-react";
import { playBeep } from "@/lib/pos";

interface QueueOrderItem {
  id: string;
  orderCode: string;
  customerName: string;
  tableNumber: string;
  orderType: string;
  status: string;
  updatedAt: string;
}

export default function QueueDisplay({
  cardId,
  businessName,
  logoUrl,
}: {
  cardId: string;
  businessName: string;
  logoUrl: string;
}) {
  const [orders, setOrders] = useState<QueueOrderItem[]>([]);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [clock, setClock] = useState("");
  const announcedReadyRef = useRef<Set<string>>(new Set());
  const firstLoadRef = useRef(true);

  const speakOrder = useCallback((order: QueueOrderItem) => {
    playBeep();
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      const codeSpoken = order.orderCode.replace("TT-", "").split("").join(" ");
      const who =
        order.customerName && order.customerName.toLowerCase() !== "pelanggan"
          ? ` atas nama ${order.customerName}`
          : "";
      const text = `Pesanan nomor ${codeSpoken}${who}, sudah siap diambil. Terima kasih.`;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = "id-ID";
      utter.rate = 0.95;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech synthesis errors
    }
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/queue/${cardId}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const list = (data.orders || []) as QueueOrderItem[];
      const readyList = list.filter((o) => o.status === "READY");

      if (firstLoadRef.current) {
        readyList.forEach((o) => announcedReadyRef.current.add(o.id));
        firstLoadRef.current = false;
      } else {
        for (const o of readyList) {
          if (!announcedReadyRef.current.has(o.id)) {
            announcedReadyRef.current.add(o.id);
            if (voiceEnabled) speakOrder(o);
          }
        }
      }
      setOrders(list);
    } catch {
      // silent retry
    }
  }, [cardId, voiceEnabled, speakOrder]);

  useEffect(() => {
    load();
    const poll = setInterval(load, 4000);
    const updateClock = () =>
      setClock(
        new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    updateClock();
    const tClock = setInterval(updateClock, 10000);
    return () => {
      clearInterval(poll);
      clearInterval(tClock);
    };
  }, [load]);

  function toggleFullscreen() {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  const preparing = orders.filter((o) => o.status === "CONFIRMED" || o.status === "PREPARING");
  const ready = orders.filter((o) => o.status === "READY");

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-white">
      <header className="flex items-center justify-between gap-4 border-b border-slate-800 bg-slate-900 px-6 py-4">
        <div className="flex items-center gap-3">
          {logoUrl ? (
            <img src={logoUrl} alt="" className="h-11 w-11 rounded-2xl bg-white object-cover" />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500 text-slate-950">
              <Bell className="h-6 w-6" />
            </div>
          )}
          <div>
            <h1 className="text-xl font-black tracking-tight sm:text-2xl">
              {businessName || "Antrean Pesanan"}
            </h1>
            <p className="text-xs text-slate-400">Status Antrean Pesanan Live</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="font-mono text-2xl font-black text-slate-200">{clock}</div>
          <button
            type="button"
            onClick={() => {
              const next = !voiceEnabled;
              setVoiceEnabled(next);
              if (next) playBeep();
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold ${
              voiceEnabled
                ? "bg-emerald-500 text-slate-950"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            {voiceEnabled ? "Panggilan Suara ON" : "Aktifkan Suara"}
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded-xl bg-slate-800 p-2.5 text-slate-300 hover:bg-slate-700"
            title="Layar Penuh"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </header>

      <main className="grid flex-1 gap-6 p-6 lg:grid-cols-2">
        {/* Preparing Column */}
        <section className="flex flex-col rounded-3xl border border-amber-500/30 bg-slate-900/70 p-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <h2 className="flex items-center gap-2.5 text-xl font-black text-amber-400 sm:text-2xl">
              <ChefHat className="h-7 w-7" /> SEDANG DISIAPKAN
            </h2>
            <span className="rounded-full bg-amber-500/20 px-3.5 py-1 text-lg font-black text-amber-300">
              {preparing.length}
            </span>
          </div>

          {preparing.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-base text-slate-500">
              Belum ada pesanan dalam proses
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {preparing.map((o) => (
                <div
                  key={o.id}
                  className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-center"
                >
                  <div className="font-mono text-2xl font-black text-amber-300 sm:text-3xl">
                    {o.orderCode.replace("TT-", "")}
                  </div>
                  <div className="mt-1 truncate text-sm font-bold text-slate-200">
                    {o.customerName}
                  </div>
                  {o.tableNumber && (
                    <div className="mt-1 text-xs font-semibold text-amber-200/80">
                      Meja {o.tableNumber}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Ready Column */}
        <section className="flex flex-col rounded-3xl border-2 border-emerald-500/50 bg-emerald-950/30 p-5">
          <div className="flex items-center justify-between border-b border-emerald-500/30 pb-4">
            <h2 className="flex items-center gap-2.5 text-xl font-black text-emerald-400 sm:text-2xl">
              <Bell className="h-7 w-7" /> SIAP DIAMBIL
            </h2>
            <span className="rounded-full bg-emerald-500 px-3.5 py-1 text-lg font-black text-slate-950">
              {ready.length}
            </span>
          </div>

          {ready.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-base text-slate-500">
              Pesanan yang siap diambil akan muncul di sini
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {ready.map((o) => (
                <div
                  key={o.id}
                  className="rounded-2xl border-2 border-emerald-400 bg-emerald-500 p-5 text-center text-slate-950 shadow-xl"
                >
                  <div className="font-mono text-4xl font-black tracking-wider sm:text-5xl">
                    {o.orderCode.replace("TT-", "")}
                  </div>
                  <div className="mt-1.5 truncate text-lg font-extrabold">{o.customerName}</div>
                  {o.tableNumber && (
                    <div className="mt-1 inline-block rounded-lg bg-slate-950/15 px-2.5 py-0.5 text-xs font-extrabold">
                      Meja {o.tableNumber}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
