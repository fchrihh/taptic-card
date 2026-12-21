"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Bell,
  ChefHat,
  ClipboardList,
  LogOut,
  Maximize,
  Minimize,
  Monitor,
  Settings,
  ShoppingCart,
  TrendingUp,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useConfirmDialog } from "@/components/ConfirmModal";
import {
  startOfDay,
  rp,
  type CreateOrderPayload,
  type PosCardInfo,
  type PosOrder,
  type PosProduct,
} from "@/lib/pos";
import PosCashier from "./PosCashier";
import PosOrdersBoard from "./PosOrdersBoard";
import PosReports from "./PosReports";
import PosLoyaltyTab from "./PosLoyaltyTab";
import PosSettings, { type PosSettingsValues } from "./PosSettings";

type TabKey = "cashier" | "orders" | "loyalty" | "reports" | "settings";

type PatchPayload = {
  status?: string;
  paymentMethod?: string;
  cashReceived?: number;
  notes?: string;
};

export default function PosApp({
  card: initialCard,
  initialProducts,
  userName,
  isStaff = false,
  dashboardHref,
}: {
  card: PosCardInfo;
  initialProducts: PosProduct[];
  userName: string;
  isStaff?: boolean;
  dashboardHref: string;
}) {
  const router = useRouter();
  const { askConfirm, confirmModalElement } = useConfirmDialog();
  const [card, setCard] = useState<PosCardInfo>(initialCard);
  const [products, setProducts] = useState<PosProduct[]>(initialProducts);
  const [orders, setOrders] = useState<PosOrder[]>([]);
  const [tab, setTab] = useState<TabKey>("cashier");
  const [refreshing, setRefreshing] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [clock, setClock] = useState("");
  const [toast, setToast] = useState<{ text: string; tone: "info" | "alert" } | null>(null);

  const audioRef = useRef<AudioContext | null>(null);
  const knownIdsRef = useRef<Set<string> | null>(null);
  const notifiedPaymentIdsRef = useRef<Set<string> | null>(null);
  const lastChimeRef = useRef(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((text: string, tone: "info" | "alert" = "info") => {
    setToast({ text, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), tone === "alert" ? 7000 : 3500);
  }, []);

  const playChime = useCallback(() => {
    const ctx = audioRef.current;
    if (!ctx) return;
    const t0 = ctx.currentTime;
    [880, 1175, 1568].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = t0 + i * 0.16;
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.4);
    });
  }, []);

  function toggleSound() {
    if (!soundOn) {
      if (!audioRef.current) {
        const Ctor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioRef.current = new Ctor();
      }
      audioRef.current.resume().catch(() => {});
      setSoundOn(true);
      setTimeout(playChime, 50);
    } else {
      setSoundOn(false);
    }
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    const tick = () =>
      setClock(
        new Date().toLocaleString("id-ID", {
          weekday: "short",
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    tick();
    const t = setInterval(tick, 20000);
    return () => clearInterval(t);
  }, []);

  const fetchOrders = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      try {
        const from = startOfDay(new Date()).toISOString();
        const res = await fetch(
          `/api/owner/cards/${card.id}/orders?active=1&from=${encodeURIComponent(from)}&take=1000`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        const list = data.orders as PosOrder[];
        setOrders(list);

        const known = knownIdsRef.current;
        const knownNotified = notifiedPaymentIdsRef.current;

        if (knownNotified) {
          const newlyPaidClaim = list.filter(
            (o) =>
              o.status === "PENDING_PAYMENT" &&
              Boolean(o.paymentNotifiedAt) &&
              !knownNotified.has(o.id)
          );
          if (newlyPaidClaim.length > 0) {
            const first = newlyPaidClaim[0];
            showToast(
              `Pelanggan ${first.customerName} (${first.orderCode} • ${rp(
                first.totalAmount
              )}) sudah konfirmasi bayar — klik untuk cek & verifikasi`,
              "alert"
            );
            lastChimeRef.current = Date.now();
            playChime();
          }
        }
        notifiedPaymentIdsRef.current = new Set(
          list.filter((o) => Boolean(o.paymentNotifiedAt)).map((o) => o.id)
        );

        if (known) {
          const fresh = list.filter(
            (o) =>
              !known.has(o.id) &&
              ((o.source === "ONLINE" && o.status === "PENDING_PAYMENT") ||
                (o.source === "DELIVERY" && o.status === "CONFIRMED"))
          );
          if (fresh.length > 0) {
            const first = fresh[0];
            const label =
              first.source === "DELIVERY"
                ? `Order ${first.channel || "Ojol"} masuk (${first.externalOrderId || first.orderCode})`
                : `Pesanan baru ${first.orderCode}${first.tableNumber ? ` • Meja ${first.tableNumber}` : ""}`;
            showToast(
              `${label} • ${rp(first.totalAmount)}${fresh.length > 1 ? ` (+${fresh.length - 1} lainnya)` : ""}`,
              "alert"
            );
            lastChimeRef.current = Date.now();
            playChime();
          }
        }
        knownIdsRef.current = new Set(list.map((o) => o.id));

        // Gentle reminder while online orders still wait for payment confirmation
        const waitingOnline = list.some((o) => o.source === "ONLINE" && o.status === "PENDING_PAYMENT");
        if (waitingOnline && Date.now() - lastChimeRef.current > 30000) {
          lastChimeRef.current = Date.now();
          playChime();
        }
      } finally {
        if (manual) setRefreshing(false);
      }
    },
    [card.id, playChime, showToast]
  );

  useEffect(() => {
    fetchOrders();
    const t = setInterval(() => fetchOrders(), 5000);
    return () => clearInterval(t);
  }, [fetchOrders]);

  const pendingCount = useMemo(
    () => orders.filter((o) => o.status === "PENDING_PAYMENT").length,
    [orders]
  );
  const activeCount = useMemo(
    () => orders.filter((o) => ["CONFIRMED", "PREPARING", "READY"].includes(o.status)).length,
    [orders]
  );

  useEffect(() => {
    const base = `Kasir POS — ${card.businessName || "TapTic"}`;
    document.title = pendingCount > 0 ? `(${pendingCount}) Pesanan menunggu • ${base}` : base;
  }, [pendingCount, card.businessName]);

  const createOrder = useCallback(
    async (payload: CreateOrderPayload): Promise<PosOrder> => {
      const res = await fetch(`/api/owner/cards/${card.id}/pos/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat pesanan");
      const order = data.order as PosOrder;
      knownIdsRef.current?.add(order.id);
      setOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)]);
      return order;
    },
    [card.id]
  );

  const updateOrder = useCallback(
    async (orderId: string, patch: PatchPayload): Promise<PosOrder | null> => {
      const res = await fetch(`/api/owner/cards/${card.id}/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Gagal memperbarui pesanan");
        throw new Error(data.error || "Gagal memperbarui pesanan");
      }
      const order = data.order as PosOrder;
      setOrders((prev) => prev.map((o) => (o.id === orderId ? order : o)));
      return order;
    },
    [card.id, showToast]
  );

  const refreshProducts = useCallback(async () => {
    try {
      const res = await fetch(`/api/owner/cards/${card.id}/pos/products`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products as PosProduct[]);
      }
    } catch {
      /* ignore */
    }
  }, [card.id]);

  useEffect(() => {
    const t = setInterval(refreshProducts, 60000);
    return () => clearInterval(t);
  }, [refreshProducts]);

  const toggleAvailability = useCallback(
    async (productId: string, isAvailable: boolean) => {
      setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, isAvailable } : p)));
      const res = await fetch(`/api/owner/cards/${card.id}/pos/products/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable }),
      });
      if (!res.ok) {
        showToast("Gagal mengubah ketersediaan menu");
        refreshProducts();
      }
    },
    [card.id, refreshProducts, showToast]
  );

  const tabs: { key: TabKey; label: string; icon: React.ReactNode; badge?: number }[] = [
    { key: "cashier", label: "Kasir", icon: <ShoppingCart className="h-4 w-4" /> },
    { key: "orders", label: "Pesanan", icon: <ClipboardList className="h-4 w-4" />, badge: pendingCount },
    { key: "loyalty", label: "Member", icon: <Award className="h-4 w-4" /> },
    { key: "reports", label: "Laporan", icon: <TrendingUp className="h-4 w-4" /> },
    ...(!isStaff
      ? [{ key: "settings" as TabKey, label: "Pengaturan", icon: <Settings className="h-4 w-4" /> }]
      : []),
  ];

  function handleStaffLogout() {
    askConfirm({
      title: "Keluar dari Kasir POS?",
      description: `Sesi kasir "${userName}" akan diakhiri dan Anda perlu memasukkan PIN Kasir kembali untuk masuk.`,
      confirmLabel: "Ya, Keluar Kasir",
      variant: "warning",
      icon: "logout",
      onConfirm: async () => {
        await fetch(`/api/pos/${encodeURIComponent(card.id)}/pin-logout`, { method: "POST" });
        router.refresh();
      },
    });
  }

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-slate-100 text-slate-900">
      <header className="flex shrink-0 items-center gap-1.5 border-b border-slate-200 bg-white px-2 py-2 sm:gap-2 sm:px-3">
        {isStaff ? (
          <button
            type="button"
            onClick={handleStaffLogout}
            title="Keluar Kasir"
            className="rounded-xl border border-red-200 bg-red-50 p-2 text-red-600 hover:bg-red-100"
          >
            <LogOut className="h-4 w-4" />
          </button>
        ) : (
          <Link
            href={dashboardHref}
            title="Kembali ke Dashboard"
            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        )}
        <div className="hidden min-w-0 sm:block">
          <div className="truncate text-sm font-extrabold leading-tight">{card.businessName || "Kasir"}</div>
          <div className="text-[10px] font-semibold text-slate-500">
            TapTic POS • {userName} {isStaff ? "(Staff)" : ""}
          </div>
        </div>

        <nav className="mx-auto flex gap-0.5 rounded-2xl bg-slate-100 p-1 sm:gap-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              aria-label={t.label}
              title={t.label}
              className={`relative inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-extrabold transition sm:px-4 ${
                tab === t.key ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {t.icon}
              <span className="hidden sm:inline">{t.label}</span>
              {t.badge ? (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 animate-pulse items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-extrabold text-white">
                  {t.badge}
                </span>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="hidden text-right text-[11px] font-semibold text-slate-500 md:block">
          <div>{clock}</div>
          <div>{activeCount} diproses</div>
        </div>
        <Link
          href={`/kds/${card.id}`}
          target="_blank"
          title="Buka Layar Dapur (KDS)"
          className="hidden items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 xl:inline-flex"
        >
          <ChefHat className="h-4 w-4 text-amber-600" /> KDS
        </Link>
        <Link
          href={`/queue/${card.id}`}
          target="_blank"
          title="Buka Layar Antrean TV"
          className="hidden items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 xl:inline-flex"
        >
          <Monitor className="h-4 w-4 text-emerald-600" /> TV
        </Link>
        <button
          type="button"
          onClick={toggleSound}
          title={soundOn ? "Matikan suara notifikasi" : "Aktifkan suara notifikasi pesanan baru"}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold ${
            soundOn
              ? "border-emerald-300 bg-emerald-50 text-emerald-700"
              : "border-amber-300 bg-amber-50 text-amber-800"
          }`}
        >
          {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          <span className="hidden lg:inline">{soundOn ? "Suara Aktif" : "Aktifkan Suara"}</span>
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          title="Layar penuh"
          aria-label="Layar penuh"
          className="hidden rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 sm:inline-flex"
        >
          {fullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
        </button>
      </header>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-[70] flex justify-center px-4">
          <button
            type="button"
            onClick={() => {
              setToast(null);
              if (toast.tone === "alert") setTab("orders");
            }}
            className={`pointer-events-auto flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold shadow-2xl ${
              toast.tone === "alert" ? "bg-red-600 text-white" : "bg-slate-900 text-white"
            }`}
          >
            {toast.tone === "alert" && <Bell className="h-4 w-4 animate-bounce" />}
            {toast.text}
          </button>
        </div>
      )}

      <main className="flex min-h-0 flex-1">
        <div className={tab === "cashier" ? "flex min-h-0 flex-1" : "hidden"}>
          <PosCashier
            card={card}
            products={products}
            onRefreshProducts={refreshProducts}
            onToggleAvailability={toggleAvailability}
            onCreateOrder={createOrder}
            onToast={(text) => showToast(text)}
          />
        </div>
        <div className={tab === "orders" ? "flex min-h-0 flex-1" : "hidden"}>
          <PosOrdersBoard
            orders={orders}
            card={card}
            products={products}
            refreshing={refreshing}
            onRefresh={() => fetchOrders(true)}
            onUpdate={updateOrder}
          />
        </div>
        <div className={tab === "loyalty" ? "flex min-h-0 flex-1" : "hidden"}>
          <PosLoyaltyTab card={card} active={tab === "loyalty"} />
        </div>
        <div className={tab === "reports" ? "flex min-h-0 flex-1" : "hidden"}>
          <PosReports card={card} active={tab === "reports"} />
        </div>
        {!isStaff && (
          <div className={tab === "settings" ? "flex min-h-0 flex-1" : "hidden"}>
            <PosSettings
              key={card.id}
              card={card}
              onSaved={(s: PosSettingsValues) => setCard((prev) => ({ ...prev, ...s }))}
            />
          </div>
        )}
      </main>

      {confirmModalElement}
    </div>
  );
}
