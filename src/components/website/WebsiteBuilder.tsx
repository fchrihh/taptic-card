"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  Loader2,
  CheckCircle2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Palette,
  Layers,
  Monitor,
  Tablet,
  Smartphone,
  ExternalLink,
  Upload,
  X,
  Copy,
  Check,
  Globe,
  LayoutTemplate,
  Star,
  Pencil,
  Coffee,
  Scissors,
  Car,
  ShoppingBag,
  Undo2,
  Redo2,
  GripVertical,
  PanelTop,
  PanelBottom,
} from "lucide-react";
import SiteIcon, { FEATURE_ICON_OPTIONS } from "./SiteIcon";
import type { PublicCardData } from "@/components/PublicCardView";
import {
  BLOCK_META,
  DEFAULT_FOOTER,
  DEFAULT_NAVBAR,
  THEME_PRESETS,
  WEBSITE_TEMPLATES,
  buildTemplateConfig,
  createNewBlock,
  type FooterConfig,
  type NavbarConfig,
  type WebsiteBlock,
  type WebsiteBlockType,
  type WebsiteButtonStyle,
  type WebsiteConfig,
  type WebsiteFont,
  type WebsitePreset,
  type WebsiteTemplateId,
  type WebsiteTemplateMeta,
} from "@/lib/website";
import WebsiteRenderer from "./WebsiteRenderer";
import { useConfirmDialog } from "@/components/ConfirmModal";

interface SeoSettings {
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
}

export default function WebsiteBuilder({
  cardId,
  card,
  initialSubdomain,
  initialCustomDomain = "",
  isBusiness = false,
  initialSeo,
  initialEnableWebsite,
  initialConfig,
  dashboardHref,
}: {
  cardId: string;
  card: PublicCardData;
  initialSubdomain: string;
  initialCustomDomain?: string;
  isBusiness?: boolean;
  initialSeo: SeoSettings;
  initialEnableWebsite: boolean;
  initialConfig: WebsiteConfig;
  dashboardHref: string;
}) {
  const { askConfirm, confirmModalElement } = useConfirmDialog();
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "taptic.my.id";

  const [enableWebsite, setEnableWebsite] = useState(initialEnableWebsite);
  const [savedEnableWebsite, setSavedEnableWebsite] = useState(initialEnableWebsite);
  const [subdomain, setSubdomain] = useState(initialSubdomain);
  const [savedSubdomain, setSavedSubdomain] = useState(initialSubdomain);
  const [customDomain, setCustomDomain] = useState(initialCustomDomain);
  const [savedCustomDomain, setSavedCustomDomain] = useState(initialCustomDomain);
  const [verifyingDns, setVerifyingDns] = useState(false);
  const [dnsResult, setDnsResult] = useState<{ verified: boolean; message: string } | null>(null);
  const [seo, setSeo] = useState<SeoSettings>(initialSeo);
  const [config, setConfig] = useState<WebsiteConfig>(initialConfig);
  const [pastConfigs, setPastConfigs] = useState<WebsiteConfig[]>([]);
  const [futureConfigs, setFutureConfigs] = useState<WebsiteConfig[]>([]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  const [leftTab, setLeftTab] = useState<"blocks" | "theme" | "domain">("blocks");
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(
    initialConfig.blocks[0]?.id || null
  );
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [mobileMode, setMobileMode] = useState<"editor" | "preview">("editor");
  const [showAddBlock, setShowAddBlock] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [templateCategory, setTemplateCategory] = useState<
    "ALL" | WebsiteTemplateMeta["category"]
  >("ALL");
  const [copiedUrl, setCopiedUrl] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const previewScrollRef = useRef<HTMLDivElement | null>(null);

  const liveWebsiteUrl = savedSubdomain
    ? `https://${savedSubdomain}.${rootDomain}`
    : `/site/${card.slug}`;

  const previewDisplayDomain = subdomain.trim()
    ? `${subdomain.trim()}.${rootDomain}`
    : `taptic.my.id/site/${card.slug}`;

  function markDirty() {
    setIsDirty(true);
  }

  function updateConfig(updater: (prev: WebsiteConfig) => WebsiteConfig) {
    setConfig((prev) => {
      const next = updater(prev);
      setPastConfigs((h) => [...h.slice(-29), prev]);
      setFutureConfigs([]);
      return next;
    });
    markDirty();
  }

  const handleUndo = useCallback(() => {
    setPastConfigs((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setConfig((curr) => {
        setFutureConfigs((f) => [curr, ...f.slice(0, 29)]);
        return previous;
      });
      setIsDirty(true);
      return past.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFutureConfigs((future) => {
      if (future.length === 0) return future;
      const next = future[0];
      setConfig((curr) => {
        setPastConfigs((p) => [...p.slice(-29), curr]);
        return next;
      });
      setIsDirty(true);
      return future.slice(1);
    });
  }, []);

  // Keyboard shortcuts: Ctrl+Z (Undo) and Ctrl+Y / Ctrl+Shift+Z (Redo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  function reorderBlock(fromIndex: number, toIndex: number) {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    updateConfig((prev) => {
      const blocks = [...prev.blocks];
      const [moved] = blocks.splice(fromIndex, 1);
      if (!moved) return prev;
      blocks.splice(toIndex, 0, moved);
      return { ...prev, blocks };
    });
  }

  const navbarCfg: NavbarConfig = {
    ...DEFAULT_NAVBAR,
    ...(config.navbar || {}),
    customLinks: Array.isArray(config.navbar?.customLinks)
      ? config.navbar.customLinks
      : DEFAULT_NAVBAR.customLinks,
  };

  const footerCfg: FooterConfig = {
    ...DEFAULT_FOOTER,
    ...(config.footer || {}),
    links: Array.isArray(config.footer?.links) ? config.footer.links : DEFAULT_FOOTER.links,
  };

  function updateNavbar(patch: Partial<NavbarConfig>) {
    updateConfig((prev) => ({
      ...prev,
      navbar: {
        ...DEFAULT_NAVBAR,
        ...(prev.navbar || {}),
        ...patch,
      },
    }));
  }

  function updateFooter(patch: Partial<FooterConfig>) {
    updateConfig((prev) => ({
      ...prev,
      footer: {
        ...DEFAULT_FOOTER,
        ...(prev.footer || {}),
        ...patch,
      },
    }));
  }

  // Warn before closing tab when there are unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  async function uploadImage(file: File): Promise<string | null> {
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengunggah gambar");
        return null;
      }
      return data.url;
    } catch {
      setError("Gagal mengunggah gambar");
      return null;
    } finally {
      setUploading(false);
    }
  }

  function scrollToPreviewBlock(blockId: string) {
    const container = previewScrollRef.current;
    if (!container) return;
    const target = container.querySelector(`[data-block-id="${blockId}"]`);
    if (target instanceof HTMLElement) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function selectBlock(blockId: string | null, scrollPreview = false) {
    setSelectedBlockId(blockId);
    if (blockId) {
      setLeftTab("blocks");
      if (scrollPreview) {
        setTimeout(() => scrollToPreviewBlock(blockId), 60);
      }
    }
  }

  function updateBlock(id: string, updater: (b: WebsiteBlock) => WebsiteBlock) {
    updateConfig((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === id ? updater(b) : b)),
    }));
  }

  function moveBlock(index: number, delta: -1 | 1) {
    updateConfig((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.blocks.length) return prev;
      const next = [...prev.blocks];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...prev, blocks: next };
    });
  }

  function duplicateBlock(block: WebsiteBlock, index: number) {
    const copy: WebsiteBlock = {
      ...JSON.parse(JSON.stringify(block)),
      id: `${block.type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    updateConfig((prev) => {
      const next = [...prev.blocks];
      next.splice(index + 1, 0, copy);
      return { ...prev, blocks: next };
    });
    selectBlock(copy.id, true);
  }

  function deleteBlock(id: string) {
    const target = config.blocks.find((b) => b.id === id);
    const label = target ? BLOCK_META[target.type]?.label || target.type : "blok ini";
    askConfirm({
      title: "Hapus Blok Website?",
      description: `Blok "${label}" beserta seluruh teks & foto di dalamnya akan dihapus dari halaman website Anda.`,
      confirmLabel: "Ya, Hapus Blok",
      variant: "danger",
      icon: "trash",
      onConfirm: () => {
        updateConfig((prev) => ({
          ...prev,
          blocks: prev.blocks.filter((b) => b.id !== id),
        }));
        if (selectedBlockId === id) setSelectedBlockId(null);
      },
    });
  }

  function addBlock(type: WebsiteBlockType) {
    const nb = createNewBlock(type);
    updateConfig((prev) => ({ ...prev, blocks: [...prev.blocks, nb] }));
    setShowAddBlock(false);
    selectBlock(nb.id, true);
  }

  function applyTemplate(tpl: WebsiteTemplateMeta) {
    askConfirm({
      title: `Pakai Template "${tpl.name}"?`,
      description:
        "Susunan blok, warna tema, dan teks contoh website saat ini akan diganti dengan template baru. (Produk katalog, Wi-Fi, & sosmed Anda tetap aman!)",
      confirmLabel: "Ya, Terapkan Template",
      variant: "warning",
      icon: "danger",
      onConfirm: () => {
        const next = buildTemplateConfig(tpl.id as WebsiteTemplateId, card.businessName, card.tagline);
        setConfig(next);
        setSelectedBlockId(next.blocks[0]?.id || null);
        setShowTemplateModal(false);
        setLeftTab("blocks");
        markDirty();
        setToast(`Template "${tpl.name}" diterapkan! Jangan lupa klik Simpan.`);
        setTimeout(() => setToast(""), 4000);
      },
    });
  }

  const handleSave = useCallback(
    async (forcePublish?: boolean) => {
      const nextEnable = forcePublish !== undefined ? forcePublish : enableWebsite;
      setSaving(true);
      setError("");
      setToast("");
      try {
        const res = await fetch(`/api/owner/cards/${cardId}/website`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            enableWebsite: nextEnable,
            subdomain,
            customDomain,
            seoTitle: seo.seoTitle,
            seoDescription: seo.seoDescription,
            seoKeywords: seo.seoKeywords,
            config,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Gagal menyimpan website");
          return;
        }
        setEnableWebsite(data.enableWebsite);
        setSavedEnableWebsite(data.enableWebsite);
        if (typeof data.subdomain === "string") {
          setSubdomain(data.subdomain);
          setSavedSubdomain(data.subdomain);
        }
        if (typeof data.customDomain === "string") {
          setCustomDomain(data.customDomain);
          setSavedCustomDomain(data.customDomain);
        }
        setIsDirty(false);
        setToast(
          data.enableWebsite
            ? "Website berhasil disimpan & sudah tayang (LIVE)!"
            : "Draft website berhasil disimpan (belum dipublikasikan)."
        );
        setTimeout(() => setToast(""), 4000);
      } catch {
        setError("Gagal terhubung ke server");
      } finally {
        setSaving(false);
      }
    },
    [cardId, config, enableWebsite, seo, subdomain]
  );

  // Ctrl+S / Cmd+S shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!saving && !uploading) handleSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSave, saving, uploading]);

  const filteredTemplates = useMemo(() => {
    if (templateCategory === "ALL") return WEBSITE_TEMPLATES;
    return WEBSITE_TEMPLATES.filter((t) => t.category === templateCategory);
  }, [templateCategory]);

  const selectedBlock = config.blocks.find((b) => b.id === selectedBlockId) || null;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-slate-100 text-slate-900">
      {/* Top Studio Bar */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href={dashboardHref}
            className="shrink-0 rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
            title="Kembali ke Dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="truncate text-xs font-extrabold leading-tight sm:text-sm">
                {card.businessName || "Website Builder"}
              </span>
              <span
                className={`hidden shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold sm:inline-flex ${
                  savedEnableWebsite
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    savedEnableWebsite ? "bg-emerald-500" : "bg-slate-400"
                  }`}
                />
                {savedEnableWebsite ? "LIVE" : "DRAFT"}
              </span>
              {isDirty && (
                <span className="hidden shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 md:inline-flex">
                  • Belum disimpan
                </span>
              )}
            </div>
            <div className="hidden truncate font-mono text-[11px] text-slate-500 sm:block">
              {previewDisplayDomain}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Undo / Redo */}
          <div className="hidden items-center rounded-xl border border-slate-200 bg-white p-0.5 sm:inline-flex">
            <button
              type="button"
              onClick={handleUndo}
              disabled={pastConfigs.length === 0}
              title="Undo (Ctrl+Z)"
              aria-label="Undo perubahan"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={futureConfigs.length === 0}
              title="Redo (Ctrl+Y)"
              aria-label="Redo perubahan"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Open Visual Template Gallery */}
          <button
            type="button"
            onClick={() => setShowTemplateModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-xs font-extrabold text-indigo-700 hover:bg-indigo-100 sm:px-3"
          >
            <LayoutTemplate className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Galeri Template</span>
            <span className="sm:hidden">Template</span>
          </button>

          {/* Publish Switch (Desktop) */}
          <label
            className={`hidden cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold md:inline-flex ${
              enableWebsite
                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                : "border-slate-200 bg-slate-50 text-slate-600"
            }`}
          >
            <input
              type="checkbox"
              checked={enableWebsite}
              onChange={(e) => {
                setEnableWebsite(e.target.checked);
                markDirty();
              }}
              className="h-4 w-4 rounded text-emerald-600"
            />
            {enableWebsite ? "Publikasi: ON" : "Publikasi: OFF"}
          </label>

          {/* Desktop / Tablet / Mobile preview toggle */}
          <div className="hidden rounded-xl bg-slate-100 p-0.5 lg:inline-flex">
            {(
              [
                { key: "desktop", icon: <Monitor className="h-4 w-4" />, title: "Preview Desktop" },
                { key: "tablet", icon: <Tablet className="h-4 w-4" />, title: "Preview Tablet" },
                { key: "mobile", icon: <Smartphone className="h-4 w-4" />, title: "Preview HP" },
              ] as const
            ).map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => setPreviewDevice(d.key)}
                className={`rounded-lg p-1.5 transition ${
                  previewDevice === d.key
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
                title={d.title}
              >
                {d.icon}
              </button>
            ))}
          </div>

          {savedEnableWebsite ? (
            <a
              href={liveWebsiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Buka Website Live"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 sm:px-3"
            >
              <span className="hidden sm:inline">Lihat Live</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <button
              type="button"
              disabled={saving || uploading}
              onClick={() => handleSave(true)}
              className="hidden items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60 sm:inline-flex"
            >
              <Globe className="h-3.5 w-3.5" /> Publikasikan
            </button>
          )}

          <button
            type="button"
            disabled={saving || uploading}
            onClick={() => handleSave()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60 sm:px-4"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Simpan</span>
          </button>
        </div>
      </header>

      {/* Mobile Editor / Preview Switcher */}
      <div className="grid grid-cols-2 border-b border-slate-200 bg-white lg:hidden">
        <button
          type="button"
          onClick={() => setMobileMode("editor")}
          className={`inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-extrabold ${
            mobileMode === "editor"
              ? "border-b-2 border-blue-600 text-blue-600"
              : "text-slate-500"
          }`}
        >
          <Pencil className="h-3.5 w-3.5" /> Editor ({config.blocks.length} Blok)
        </button>
        <button
          type="button"
          onClick={() => setMobileMode("preview")}
          className={`inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-extrabold ${
            mobileMode === "preview"
              ? "border-b-2 border-blue-600 text-blue-600"
              : "text-slate-500"
          }`}
        >
          <Eye className="h-3.5 w-3.5" /> Preview Langsung
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="flex min-h-0 flex-1">
        {/* LEFT: Visual Block, Theme & Domain/SEO Editor */}
        <aside
          className={`${
            mobileMode === "editor" ? "flex" : "hidden"
          } w-full flex-col border-r border-slate-200 bg-white lg:flex lg:w-[420px] lg:shrink-0`}
        >
          {/* 3 Studio Sub-tabs */}
          <div className="grid grid-cols-3 gap-1 border-b border-slate-200 bg-slate-50 p-1.5">
            <button
              type="button"
              onClick={() => setLeftTab("blocks")}
              className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-extrabold transition ${
                leftTab === "blocks"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-200/60"
              }`}
            >
              <Layers className="h-3.5 w-3.5" /> Blok ({config.blocks.length})
            </button>
            <button
              type="button"
              onClick={() => setLeftTab("theme")}
              className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-extrabold transition ${
                leftTab === "theme"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-200/60"
              }`}
            >
              <Palette className="h-3.5 w-3.5" /> Tema
            </button>
            <button
              type="button"
              onClick={() => setLeftTab("domain")}
              className={`inline-flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-extrabold transition ${
                leftTab === "domain"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-200/60"
              }`}
            >
              <Globe className="h-3.5 w-3.5" /> Domain &amp; SEO
            </button>
          </div>

          {(toast || error || uploading) && (
            <div className="space-y-1.5 px-3 pt-2.5">
              {uploading && (
                <div className="flex items-center gap-2 rounded-xl bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Mengompres &amp; mengunggah foto...
                </div>
              )}
              {toast && (
                <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" /> {toast}
                </div>
              )}
              {error && (
                <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}
            </div>
          )}

          {/* Scrollable Editor Content */}
          <div className="flex-1 overflow-y-auto p-3.5">
            {/* TAB: DOMAIN & SEO */}
            {leftTab === "domain" && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-slate-900">
                        Status Publikasi Website
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Aktifkan agar website bisa diakses publik &amp; diindeks Google.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={enableWebsite}
                      onChange={(e) => {
                        setEnableWebsite(e.target.checked);
                        markDirty();
                      }}
                      className="h-5 w-5 rounded border-slate-300 text-emerald-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-slate-800">
                    Custom Subdomain Website
                  </label>
                  <div className="flex items-center overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-blue-500">
                    <span className="bg-slate-50 px-2.5 py-2 text-xs text-slate-400">https://</span>
                    <input
                      type="text"
                      value={subdomain}
                      onChange={(e) => {
                        setSubdomain(
                          e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]/g, "")
                        );
                        markDirty();
                      }}
                      placeholder="namausaha"
                      className="min-w-0 flex-1 py-2 font-mono text-xs font-bold outline-none"
                    />
                    <span className="bg-slate-50 px-2.5 py-2 font-mono text-xs text-slate-500">
                      .{rootDomain}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[11px] text-slate-500">
                      {liveWebsiteUrl}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const full = savedSubdomain
                          ? `https://${savedSubdomain}.${rootDomain}`
                          : `${window.location.origin}/site/${card.slug}`;
                        navigator.clipboard?.writeText(full);
                        setCopiedUrl(true);
                        setTimeout(() => setCopiedUrl(false), 2000);
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                    >
                      {copiedUrl ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" /> Disalin
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Salin Link
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <div className="text-xs font-extrabold text-slate-900">
                    Optimasi Mesin Pencari (Google SEO)
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Judul Halaman Google (Meta Title)
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={seo.seoTitle}
                      onChange={(e) => {
                        setSeo((p) => ({ ...p, seoTitle: e.target.value }));
                        markDirty();
                      }}
                      placeholder={`${card.businessName || "Nama Usaha"} — ${card.tagline || "Website Resmi"}`}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] font-bold text-slate-600">
                      <span>Deskripsi Google (Meta Description)</span>
                      <span className="text-slate-400">{seo.seoDescription.length}/160</span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={300}
                      value={seo.seoDescription}
                      onChange={(e) => {
                        setSeo((p) => ({ ...p, seoDescription: e.target.value }));
                        markDirty();
                      }}
                      placeholder="Jelaskan layanan, menu unggulan, dan kota lokasi usaha Anda agar mudah ditemukan di Google..."
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Kata Kunci (Pisahkan dengan koma)
                    </label>
                    <input
                      type="text"
                      maxLength={250}
                      value={seo.seoKeywords}
                      onChange={(e) => {
                        setSeo((p) => ({ ...p, seoKeywords: e.target.value }));
                        markDirty();
                      }}
                      placeholder="Contoh: kafe surabaya, kopi susu enak, barbershop terdekat"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Custom Domain Sendiri (BUSINESS) */}
                <div className="space-y-2.5 border-t border-slate-200 pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900">
                      Custom Domain Sendiri
                    </span>
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-extrabold text-indigo-800">
                      BUSINESS
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    Gunakan domain milik Anda sendiri (misal <code className="font-mono">kopisenja.com</code>).
                    Arahkan record <strong>CNAME</strong> domain Anda ke{" "}
                    <code className="font-mono font-bold text-slate-700">{rootDomain}</code>.
                  </p>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      disabled={!isBusiness}
                      value={customDomain}
                      onChange={(e) => {
                        setCustomDomain(e.target.value.toLowerCase().trim());
                        setDnsResult(null);
                        markDirty();
                      }}
                      placeholder={isBusiness ? "kopisenja.com" : "Khusus paket BUSINESS"}
                      className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs outline-none focus:border-blue-500 disabled:bg-slate-100 disabled:text-slate-400"
                    />
                    {isBusiness && savedCustomDomain && (
                      <button
                        type="button"
                        disabled={verifyingDns}
                        onClick={async () => {
                          setVerifyingDns(true);
                          setDnsResult(null);
                          try {
                            const r = await fetch(`/api/owner/cards/${cardId}/domain/verify`, {
                              cache: "no-store",
                            });
                            const d = await r.json();
                            setDnsResult({
                              verified: Boolean(d.verified),
                              message: d.message || d.error || "Gagal mengecek DNS",
                            });
                          } catch {
                            setDnsResult({ verified: false, message: "Gagal terhubung ke server" });
                          } finally {
                            setVerifyingDns(false);
                          }
                        }}
                        className="shrink-0 rounded-xl border border-slate-300 bg-white px-3 py-2 text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        {verifyingDns ? "Cek..." : "Cek DNS"}
                      </button>
                    )}
                  </div>
                  {dnsResult && (
                    <div
                      className={`rounded-xl border px-3 py-2 text-[11px] font-semibold ${
                        dnsResult.verified
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                      }`}
                    >
                      {dnsResult.message}
                    </div>
                  )}
                </div>

                {/* Custom OG Share Image & Favicon */}
                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <div className="text-xs font-extrabold text-slate-900">
                    Gambar Share Link (WA/IG) &amp; Favicon
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-center text-[11px] font-bold text-slate-700 hover:bg-slate-100">
                      <Upload className="h-4 w-4 text-slate-500" />
                      <span>{config.ogImageUrl ? "Ganti OG Banner" : "Upload OG Banner"}</span>
                      <span className="text-[10px] font-normal text-slate-400">1200×630 px</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          const url = await uploadImage(file);
                          if (url) updateConfig((p) => ({ ...p, ogImageUrl: url }));
                        }}
                      />
                    </label>
                    <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-center text-[11px] font-bold text-slate-700 hover:bg-slate-100">
                      <Upload className="h-4 w-4 text-slate-500" />
                      <span>{config.faviconUrl ? "Ganti Favicon" : "Upload Favicon"}</span>
                      <span className="text-[10px] font-normal text-slate-400">Ikon tab browser</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          const url = await uploadImage(file);
                          if (url) updateConfig((p) => ({ ...p, faviconUrl: url }));
                        }}
                      />
                    </label>
                  </div>
                </div>

                {/* Tracking & Pixel Iklan (GA4, Meta, TikTok) */}
                <div className="space-y-2.5 border-t border-slate-200 pt-4">
                  <div className="text-xs font-extrabold text-slate-900">
                    Tracking &amp; Pixel Iklan (Opsional)
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Google Analytics 4 (Measurement ID)
                    </label>
                    <input
                      type="text"
                      value={config.gaMeasurementId || ""}
                      onChange={(e) =>
                        updateConfig((p) => ({ ...p, gaMeasurementId: e.target.value.trim() }))
                      }
                      placeholder="G-XXXXXXXXXX"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      Meta / Facebook Pixel ID
                    </label>
                    <input
                      type="text"
                      value={config.metaPixelId || ""}
                      onChange={(e) =>
                        updateConfig((p) => ({
                          ...p,
                          metaPixelId: e.target.value.replace(/\D/g, ""),
                        }))
                      }
                      placeholder="123456789012345"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-600">
                      TikTok Pixel ID
                    </label>
                    <input
                      type="text"
                      value={config.tiktokPixelId || ""}
                      onChange={(e) =>
                        updateConfig((p) => ({ ...p, tiktokPixelId: e.target.value.trim() }))
                      }
                      placeholder="CXXXXXXXXXXXXXXXXX"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB: THEME & STYLE */}
            {leftTab === "theme" && (
              <div className="space-y-5">
                <div>
                  <label className="mb-2 block text-xs font-extrabold text-slate-800">
                    8 Preset Tema Warna Profesional
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(THEME_PRESETS) as WebsitePreset[]).map((key) => {
                      const p = THEME_PRESETS[key];
                      const active = config.preset === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            updateConfig((prev) => ({
                              ...prev,
                              preset: key,
                              primaryColor: p.primaryColor,
                              bgColor: p.bgColor,
                            }))
                          }
                          className={`flex items-center gap-2.5 rounded-xl border-2 p-2.5 text-left text-xs font-bold transition ${
                            active
                              ? "border-blue-600 bg-blue-50/40"
                              : "border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          <span className="relative flex h-6 w-6 shrink-0 overflow-hidden rounded-full border border-slate-300 shadow-2xs">
                            <span
                              className="h-full w-1/2"
                              style={{ backgroundColor: p.bgColor }}
                            />
                            <span
                              className="h-full w-1/2"
                              style={{ backgroundColor: p.primaryColor }}
                            />
                          </span>
                          <span className="truncate">{p.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Warna Aksen Utama
                    </label>
                    <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-2.5 py-1.5">
                      <input
                        type="color"
                        value={config.primaryColor}
                        onChange={(e) =>
                          updateConfig((p) => ({ ...p, primaryColor: e.target.value }))
                        }
                        className="h-6 w-8 cursor-pointer rounded border-0"
                      />
                      <span className="font-mono text-xs">{config.primaryColor}</span>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Warna Latar Halaman
                    </label>
                    <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-2.5 py-1.5">
                      <input
                        type="color"
                        value={config.bgColor}
                        onChange={(e) =>
                          updateConfig((p) => ({ ...p, bgColor: e.target.value }))
                        }
                        className="h-6 w-8 cursor-pointer rounded border-0"
                      />
                      <span className="font-mono text-xs">{config.bgColor}</span>
                    </div>
                  </div>
                </div>
                <p className="-mt-2 text-[11px] text-slate-500">
                  Kontras warna teks otomatis menyesuaikan terang/gelap latar pilihan Anda.
                </p>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Tipografi / Gaya Huruf
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { key: "sans", label: "Sans Modern" },
                        { key: "serif", label: "Serif Elegan" },
                        { key: "rounded", label: "Ramah" },
                      ] as { key: WebsiteFont; label: string }[]
                    ).map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => updateConfig((p) => ({ ...p, font: f.key }))}
                        className={`rounded-xl border-2 py-2 text-xs font-bold ${
                          config.font === f.key
                            ? "border-blue-600 bg-blue-50 text-blue-800"
                            : "border-slate-200 text-slate-600"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    Bentuk Sudut Tombol
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { key: "pill", label: "Bulat (Pill)" },
                        { key: "rounded", label: "Rounded" },
                        { key: "sharp", label: "Tegas" },
                      ] as { key: WebsiteButtonStyle; label: string }[]
                    ).map((b) => (
                      <button
                        key={b.key}
                        type="button"
                        onClick={() => updateConfig((p) => ({ ...p, buttonStyle: b.key }))}
                        className={`rounded-xl border-2 py-2 text-xs font-bold ${
                          config.buttonStyle === b.key
                            ? "border-blue-600 bg-blue-50 text-blue-800"
                            : "border-slate-200 text-slate-600"
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <label className="block text-xs font-bold text-slate-700">
                    Tombol Aksi di Navbar Atas (Opsional)
                  </label>
                  <input
                    type="text"
                    value={config.navCtaText}
                    onChange={(e) =>
                      updateConfig((p) => ({ ...p, navCtaText: e.target.value }))
                    }
                    placeholder="Misal: Pesan Sekarang / Booking"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={config.navCtaUrl}
                    onChange={(e) =>
                      updateConfig((p) => ({ ...p, navCtaUrl: e.target.value }))
                    }
                    placeholder="#catalog atau #contact atau https://..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700">
                  <span>Tombol WhatsApp Melayang (Pojok Kanan Bawah)</span>
                  <input
                    type="checkbox"
                    checked={config.showFloatingWa !== false}
                    onChange={(e) =>
                      updateConfig((p) => ({ ...p, showFloatingWa: e.target.checked }))
                    }
                    className="h-4 w-4 rounded text-emerald-600"
                  />
                </label>
              </div>
            )}

            {/* TAB: BLOCKS */}
            {leftTab === "blocks" && (
              <div className="space-y-3">
                {/* NAVBAR / HEADER EDITOR CARD */}
                <div
                  className={`rounded-2xl border transition ${
                    selectedBlockId === "__navbar__"
                      ? "border-blue-500 bg-blue-50/30 shadow-2xs"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 px-2.5 py-2">
                    <button
                      type="button"
                      onClick={() =>
                        selectBlock(selectedBlockId === "__navbar__" ? null : "__navbar__", true)
                      }
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-900 text-white">
                        <PanelTop className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate text-xs font-extrabold text-slate-800">
                        Navbar / Header
                      </span>
                      {!navbarCfg.visible && (
                        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[9px] font-bold text-slate-500">
                          Sembunyi
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateNavbar({ visible: !navbarCfg.visible })}
                      title={navbarCfg.visible ? "Sembunyikan Navbar" : "Tampilkan Navbar"}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200/60"
                    >
                      {navbarCfg.visible ? (
                        <Eye className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  {selectedBlockId === "__navbar__" && (
                    <div className="space-y-3 rounded-b-2xl border-t border-blue-200/70 bg-white p-3 text-xs">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            Latar Navbar
                          </label>
                          <select
                            value={navbarCfg.style}
                            onChange={(e) =>
                              updateNavbar({
                                style: e.target.value as "auto" | "light" | "dark",
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold"
                          >
                            <option value="auto">Ikuti Tema</option>
                            <option value="light">Putih (Terang)</option>
                            <option value="dark">Gelap</option>
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-600">
                            Mode Menu Link
                          </label>
                          <select
                            value={navbarCfg.linksMode}
                            onChange={(e) =>
                              updateNavbar({
                                linksMode: e.target.value as "auto" | "custom",
                              })
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold"
                          >
                            <option value="auto">Otomatis dari Blok</option>
                            <option value="custom">Menu Kustom</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-slate-600">
                          Nama Brand Kustom (opsional)
                        </label>
                        <input
                          type="text"
                          value={navbarCfg.brandText}
                          onChange={(e) => updateNavbar({ brandText: e.target.value })}
                          placeholder={card.businessName || "Pakai nama usaha"}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 text-[11px] font-semibold text-slate-700">
                        <label className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1.5">
                          <input
                            type="checkbox"
                            checked={navbarCfg.sticky}
                            onChange={(e) => updateNavbar({ sticky: e.target.checked })}
                          />
                          Sticky (Menempel)
                        </label>
                        <label className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1.5">
                          <input
                            type="checkbox"
                            checked={navbarCfg.showLogo}
                            onChange={(e) => updateNavbar({ showLogo: e.target.checked })}
                          />
                          Tampilkan Logo
                        </label>
                        <label className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1.5">
                          <input
                            type="checkbox"
                            checked={navbarCfg.showHours}
                            onChange={(e) => updateNavbar({ showHours: e.target.checked })}
                          />
                          Status Jam Buka
                        </label>
                        <label className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1.5">
                          <input
                            type="checkbox"
                            checked={config.showPromoStrip !== false}
                            onChange={(e) =>
                              updateConfig((p) => ({ ...p, showPromoStrip: e.target.checked }))
                            }
                          />
                          Strip Promo Atas
                        </label>
                      </div>

                      {navbarCfg.linksMode === "custom" && (
                        <div className="space-y-1.5 border-t border-slate-100 pt-2">
                          <label className="block text-[11px] font-bold text-slate-600">
                            Daftar Menu Navigasi Kustom
                          </label>
                          {navbarCfg.customLinks.map((lnk, i) => (
                            <div key={i} className="flex gap-1.5">
                              <input
                                type="text"
                                value={lnk.label}
                                onChange={(e) => {
                                  const next = [...navbarCfg.customLinks];
                                  next[i] = { ...next[i], label: e.target.value };
                                  updateNavbar({ customLinks: next });
                                }}
                                placeholder="Label menu"
                                className="w-24 rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-semibold"
                              />
                              <input
                                type="text"
                                value={lnk.url}
                                onChange={(e) => {
                                  const next = [...navbarCfg.customLinks];
                                  next[i] = { ...next[i], url: e.target.value };
                                  updateNavbar({ customLinks: next });
                                }}
                                placeholder="#catalog atau https://..."
                                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2 py-1 font-mono text-[11px]"
                              />
                              <button
                                type="button"
                                aria-label="Hapus link menu"
                                onClick={() =>
                                  updateNavbar({
                                    customLinks: navbarCfg.customLinks.filter((_, k) => k !== i),
                                  })
                                }
                                className="rounded p-1 text-red-500 hover:bg-red-50"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateNavbar({
                                customLinks: [
                                  ...navbarCfg.customLinks,
                                  { label: "Menu Baru", url: "#contact" },
                                ],
                              })
                            }
                            className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline"
                          >
                            <Plus className="h-3.5 w-3.5" /> Tambah Link Menu
                          </button>
                        </div>
                      )}

                      <div className="space-y-1.5 border-t border-slate-100 pt-2">
                        <label className="block text-[11px] font-bold text-slate-600">
                          Tombol CTA Kanan (kosongkan untuk sembunyi)
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="text"
                            value={config.navCtaText}
                            onChange={(e) =>
                              updateConfig((p) => ({ ...p, navCtaText: e.target.value }))
                            }
                            placeholder="Konsultasi WA"
                            className="rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-semibold"
                          />
                          <input
                            type="text"
                            value={config.navCtaUrl}
                            onChange={(e) =>
                              updateConfig((p) => ({ ...p, navCtaUrl: e.target.value }))
                            }
                            placeholder="#contact"
                            className="rounded-lg border border-slate-300 px-2 py-1 font-mono text-[11px]"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  {config.blocks.map((block, idx) => {
                    const meta = BLOCK_META[block.type];
                    const selected = block.id === selectedBlockId;
                    return (
                      <div
                        key={block.id}
                        draggable
                        onDragStart={() => setDragIdx(idx)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (dragOverIdx !== idx) setDragOverIdx(idx);
                        }}
                        onDragLeave={() => {
                          if (dragOverIdx === idx) setDragOverIdx(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (dragIdx !== null && dragIdx !== idx) {
                            reorderBlock(dragIdx, idx);
                          }
                          setDragIdx(null);
                          setDragOverIdx(null);
                        }}
                        onDragEnd={() => {
                          setDragIdx(null);
                          setDragOverIdx(null);
                        }}
                        className={`rounded-2xl border transition ${
                          dragOverIdx === idx && dragIdx !== idx
                            ? "border-blue-500 ring-2 ring-blue-300"
                            : selected
                              ? "border-blue-500 bg-blue-50/30 shadow-2xs"
                              : "border-slate-200 bg-white hover:bg-slate-50"
                        } ${dragIdx === idx ? "opacity-50" : ""}`}
                      >
                        <div className="flex items-center justify-between gap-1 px-2 py-2">
                          <span
                            title="Seret untuk ubah urutan"
                            className="cursor-grab p-0.5 text-slate-300 hover:text-slate-500 active:cursor-grabbing"
                          >
                            <GripVertical className="h-3.5 w-3.5" />
                          </span>
                          <button
                            type="button"
                            onClick={() => selectBlock(selected ? null : block.id, !selected)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                          >
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-700">
                              <SiteIcon name={meta.emoji} className="h-3.5 w-3.5" />
                            </span>
                            <span className="truncate text-xs font-extrabold text-slate-800">
                              {meta.label}
                            </span>
                            {!block.visible && (
                              <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[9px] font-bold text-slate-500">
                                Sembunyi
                              </span>
                            )}
                          </button>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => moveBlock(idx, -1)}
                              disabled={idx === 0}
                              title="Geser ke atas"
                              className="rounded p-1 text-slate-400 hover:bg-slate-200/60 disabled:opacity-25"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveBlock(idx, 1)}
                              disabled={idx === config.blocks.length - 1}
                              title="Geser ke bawah"
                              className="rounded p-1 text-slate-400 hover:bg-slate-200/60 disabled:opacity-25"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => duplicateBlock(block, idx)}
                              title="Duplikat blok"
                              className="rounded p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateBlock(block.id, (b) => ({ ...b, visible: !b.visible }))
                              }
                              title={block.visible ? "Sembunyikan blok" : "Tampilkan blok"}
                              className="rounded p-1 text-slate-400 hover:bg-slate-200/60"
                            >
                              {block.visible ? (
                                <Eye className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteBlock(block.id)}
                              title="Hapus blok"
                              className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Inline Block Editor */}
                        {selected && selectedBlock && (
                          <div className="space-y-3 rounded-b-2xl border-t border-blue-200/70 bg-white p-3 text-xs">
                            {/* Universal Per-Block Style Bar */}
                            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-50 p-2">
                              <div>
                                <label className="mb-0.5 block text-[10px] font-bold text-slate-500">
                                  Latar Bagian
                                </label>
                                <select
                                  value={selectedBlock.surface || "default"}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) => ({
                                      ...b,
                                      surface: e.target.value as "default" | "tinted",
                                    }))
                                  }
                                  className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                                >
                                  <option value="default">Polos</option>
                                  <option value="tinted">Kontras Lembut</option>
                                </select>
                              </div>
                              <div>
                                <label className="mb-0.5 block text-[10px] font-bold text-slate-500">
                                  Jarak Ruang
                                </label>
                                <select
                                  value={selectedBlock.padding || "normal"}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) => ({
                                      ...b,
                                      padding: e.target.value as "compact" | "normal" | "spacious",
                                    }))
                                  }
                                  className="w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700"
                                >
                                  <option value="compact">Rapat</option>
                                  <option value="normal">Normal</option>
                                  <option value="spacious">Lega</option>
                                </select>
                              </div>
                            </div>

                            {/* HERO EDITOR */}
                            {selectedBlock.type === "hero" && (
                              <>
                                <div>
                                  <label className="mb-1 block text-[11px] font-bold text-slate-500">
                                    Tata Letak Hero
                                  </label>
                                  <div className="grid grid-cols-3 gap-1.5">
                                    {(
                                      [
                                        { k: "center", label: "Tengah" },
                                        { k: "split", label: "2 Kolom" },
                                        { k: "overlay", label: "Banner Gelap" },
                                      ] as const
                                    ).map((l) => (
                                      <button
                                        key={l.k}
                                        type="button"
                                        onClick={() =>
                                          updateBlock(selectedBlock.id, (b) =>
                                            b.type === "hero" ? { ...b, layout: l.k } : b
                                          )
                                        }
                                        className={`rounded-lg border py-1.5 text-[11px] font-bold ${
                                          selectedBlock.layout === l.k
                                            ? "border-blue-600 bg-blue-50 text-blue-700"
                                            : "border-slate-200 text-slate-600"
                                        }`}
                                      >
                                        {l.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                <input
                                  type="text"
                                  value={selectedBlock.badge}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "hero" ? { ...b, badge: e.target.value } : b
                                    )
                                  }
                                  placeholder="Label atas (contoh: Specialty Coffee & Roastery)"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                <input
                                  type="text"
                                  value={selectedBlock.title}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "hero" ? { ...b, title: e.target.value } : b
                                    )
                                  }
                                  placeholder="Judul Utama Hero"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                <textarea
                                  rows={3}
                                  value={selectedBlock.subtitle}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "hero" ? { ...b, subtitle: e.target.value } : b
                                    )
                                  }
                                  placeholder="Subjudul penjelas usaha Anda..."
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                <div className="flex items-center gap-2.5">
                                  {selectedBlock.imageUrl && (
                                    <img
                                      src={selectedBlock.imageUrl}
                                      alt="Hero"
                                      className="h-12 w-16 rounded-lg border border-slate-200 object-cover"
                                    />
                                  )}
                                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-semibold hover:bg-slate-100">
                                    <Upload className="h-3.5 w-3.5" />{" "}
                                    {selectedBlock.imageUrl ? "Ganti Foto" : "Upload Foto Hero"}
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={async (e) => {
                                        const f = e.target.files?.[0];
                                        if (!f) return;
                                        const url = await uploadImage(f);
                                        if (url) {
                                          updateBlock(selectedBlock.id, (b) =>
                                            b.type === "hero" ? { ...b, imageUrl: url } : b
                                          );
                                        }
                                      }}
                                    />
                                  </label>
                                  {selectedBlock.imageUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBlock(selectedBlock.id, (b) =>
                                          b.type === "hero" ? { ...b, imageUrl: "" } : b
                                        )
                                      }
                                      className="text-red-600 hover:underline"
                                    >
                                      Hapus
                                    </button>
                                  )}
                                </div>
                                <div className="grid grid-cols-2 gap-1.5 pt-1">
                                  <input
                                    type="text"
                                    value={selectedBlock.primaryBtnText}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "hero"
                                          ? { ...b, primaryBtnText: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="Teks Tombol 1"
                                    className="rounded-lg border border-slate-300 px-2 py-1.5"
                                  />
                                  <input
                                    type="text"
                                    value={selectedBlock.primaryBtnUrl}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "hero"
                                          ? { ...b, primaryBtnUrl: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="#catalog"
                                    className="rounded-lg border border-slate-300 px-2 py-1.5 font-mono"
                                  />
                                  <input
                                    type="text"
                                    value={selectedBlock.secondaryBtnText}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "hero"
                                          ? { ...b, secondaryBtnText: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="Teks Tombol 2"
                                    className="rounded-lg border border-slate-300 px-2 py-1.5"
                                  />
                                  <input
                                    type="text"
                                    value={selectedBlock.secondaryBtnUrl}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "hero"
                                          ? { ...b, secondaryBtnUrl: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="#contact"
                                    className="rounded-lg border border-slate-300 px-2 py-1.5 font-mono"
                                  />
                                </div>
                              </>
                            )}

                            {/* ABOUT EDITOR */}
                            {selectedBlock.type === "about" && (
                              <>
                                <input
                                  type="text"
                                  value={selectedBlock.title}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "about" ? { ...b, title: e.target.value } : b
                                    )
                                  }
                                  placeholder="Judul Tentang Kami"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                <textarea
                                  rows={4}
                                  value={selectedBlock.body}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "about" ? { ...b, body: e.target.value } : b
                                    )
                                  }
                                  placeholder="Ceritakan profil & keunggulan usaha Anda..."
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    {selectedBlock.imageUrl && (
                                      <img
                                        src={selectedBlock.imageUrl}
                                        alt="About"
                                        className="h-10 w-12 rounded-lg border object-cover"
                                      />
                                    )}
                                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-semibold hover:bg-slate-100">
                                      <Upload className="h-3.5 w-3.5" />{" "}
                                      {selectedBlock.imageUrl ? "Ganti" : "Upload Foto"}
                                      <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={async (e) => {
                                          const f = e.target.files?.[0];
                                          if (!f) return;
                                          const url = await uploadImage(f);
                                          if (url) {
                                            updateBlock(selectedBlock.id, (b) =>
                                              b.type === "about" ? { ...b, imageUrl: url } : b
                                            );
                                          }
                                        }}
                                      />
                                    </label>
                                    {selectedBlock.imageUrl && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(selectedBlock.id, (b) =>
                                            b.type === "about" ? { ...b, imageUrl: "" } : b
                                          )
                                        }
                                        className="text-red-600 hover:underline"
                                      >
                                        Hapus
                                      </button>
                                    )}
                                  </div>
                                  <select
                                    value={selectedBlock.imageSide}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "about"
                                          ? {
                                              ...b,
                                              imageSide: e.target.value as "left" | "right",
                                            }
                                          : b
                                      )
                                    }
                                    className="rounded-lg border border-slate-300 px-2 py-1.5"
                                  >
                                    <option value="right">Foto di Kanan</option>
                                    <option value="left">Foto di Kiri</option>
                                  </select>
                                </div>
                              </>
                            )}

                            {/* FEATURES EDITOR */}
                            {selectedBlock.type === "features" && (
                              <>
                                <input
                                  type="text"
                                  value={selectedBlock.title}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "features" ? { ...b, title: e.target.value } : b
                                    )
                                  }
                                  placeholder="Judul Bagian"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                <input
                                  type="text"
                                  value={selectedBlock.subtitle}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "features" ? { ...b, subtitle: e.target.value } : b
                                    )
                                  }
                                  placeholder="Subjudul"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                {selectedBlock.items.map((it, i) => (
                                  <div key={i} className="space-y-1.5 rounded-xl bg-slate-50 p-2.5">
                                    <div className="flex gap-1.5">
                                      <div className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-1.5 py-1">
                                        <SiteIcon name={it.icon} className="h-3.5 w-3.5 shrink-0 text-slate-600" />
                                        <select
                                          value={it.icon}
                                          onChange={(e) =>
                                            updateBlock(selectedBlock.id, (b) => {
                                              if (b.type !== "features") return b;
                                              const items = [...b.items];
                                              items[i] = { ...items[i], icon: e.target.value };
                                              return { ...b, items };
                                            })
                                          }
                                          aria-label="Pilih Ikon"
                                          className="w-20 bg-transparent text-[11px] font-semibold text-slate-700 outline-none"
                                        >
                                          {!FEATURE_ICON_OPTIONS.some((o) => o.key === it.icon) && (
                                            <option value={it.icon}>Default</option>
                                          )}
                                          {FEATURE_ICON_OPTIONS.map((opt) => (
                                            <option key={opt.key} value={opt.key}>
                                              {opt.label}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                      <input
                                        type="text"
                                        value={it.title}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "features") return b;
                                            const items = [...b.items];
                                            items[i] = { ...items[i], title: e.target.value };
                                            return { ...b, items };
                                          })
                                        }
                                        placeholder="Judul keunggulan"
                                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 font-semibold"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(selectedBlock.id, (b) =>
                                            b.type === "features"
                                              ? { ...b, items: b.items.filter((_, k) => k !== i) }
                                              : b
                                          )
                                        }
                                        className="rounded p-1 text-red-500 hover:bg-red-50"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    </div>
                                    <textarea
                                      rows={2}
                                      value={it.desc}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, (b) => {
                                          if (b.type !== "features") return b;
                                          const items = [...b.items];
                                          items[i] = { ...items[i], desc: e.target.value };
                                          return { ...b, items };
                                        })
                                      }
                                      placeholder="Penjelasan singkat..."
                                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1"
                                    />
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "features"
                                        ? {
                                            ...b,
                                            items: [
                                              ...b.items,
                                              {
                                                icon: "check",
                                                title: "Keunggulan Baru",
                                                desc: "Deskripsi singkat keunggulan Anda.",
                                              },
                                            ],
                                          }
                                        : b
                                    )
                                  }
                                  className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline"
                                >
                                  <Plus className="h-3.5 w-3.5" /> Tambah Poin Keunggulan
                                </button>
                              </>
                            )}

                            {/* STATS EDITOR */}
                            {selectedBlock.type === "stats" && (
                              <>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-bold text-slate-600">Latar Bagian</span>
                                  <select
                                    value={selectedBlock.surface || "default"}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "stats"
                                          ? { ...b, surface: e.target.value as "default" | "tinted" }
                                          : b
                                      )
                                    }
                                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold"
                                  >
                                    <option value="default">Polos</option>
                                    <option value="tinted">Kontras Lembut</option>
                                  </select>
                                </div>
                                <input
                                  type="text"
                                  value={selectedBlock.title}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "stats" ? { ...b, title: e.target.value } : b
                                    )
                                  }
                                  placeholder="Judul opsional (kosongkan jika langsung angka)"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold"
                                />
                                {selectedBlock.items.map((st, i) => (
                                  <div key={i} className="space-y-1.5 rounded-xl bg-slate-50 p-2.5">
                                    <div className="flex gap-1.5">
                                      <input
                                        type="text"
                                        value={st.value}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "stats") return b;
                                            const items = [...b.items];
                                            items[i] = { ...items[i], value: e.target.value };
                                            return { ...b, items };
                                          })
                                        }
                                        placeholder="4.9/5"
                                        className="w-24 rounded-lg border border-slate-300 bg-white px-2 py-1 font-extrabold"
                                      />
                                      <input
                                        type="text"
                                        value={st.label}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "stats") return b;
                                            const items = [...b.items];
                                            items[i] = { ...items[i], label: e.target.value };
                                            return { ...b, items };
                                          })
                                        }
                                        placeholder="Label angka"
                                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 font-semibold"
                                      />
                                      <button
                                        type="button"
                                        aria-label="Hapus statistik"
                                        onClick={() =>
                                          updateBlock(selectedBlock.id, (b) =>
                                            b.type === "stats"
                                              ? { ...b, items: b.items.filter((_, k) => k !== i) }
                                              : b
                                          )
                                        }
                                        className="rounded p-1 text-red-500 hover:bg-red-50"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    </div>
                                    <input
                                      type="text"
                                      value={st.note || ""}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, (b) => {
                                          if (b.type !== "stats") return b;
                                          const items = [...b.items];
                                          items[i] = { ...items[i], note: e.target.value };
                                          return { ...b, items };
                                        })
                                      }
                                      placeholder="Keterangan singkat (opsional)"
                                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px]"
                                    />
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "stats"
                                        ? {
                                            ...b,
                                            items: [
                                              ...b.items,
                                              { value: "100%", label: "Pelanggan Puas", note: "" },
                                            ],
                                          }
                                        : b
                                    )
                                  }
                                  className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline"
                                >
                                  <Plus className="h-3.5 w-3.5" /> Tambah Angka Statistik
                                </button>
                              </>
                            )}

                            {/* PRICING / PRICELIST EDITOR */}
                            {selectedBlock.type === "pricing" && (
                              <>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-bold text-slate-600">Latar Bagian</span>
                                  <select
                                    value={selectedBlock.surface || "default"}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "pricing"
                                          ? { ...b, surface: e.target.value as "default" | "tinted" }
                                          : b
                                      )
                                    }
                                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold"
                                  >
                                    <option value="default">Polos</option>
                                    <option value="tinted">Kontras Lembut</option>
                                  </select>
                                </div>
                                <input
                                  type="text"
                                  value={selectedBlock.title}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "pricing" ? { ...b, title: e.target.value } : b
                                    )
                                  }
                                  placeholder="Judul Daftar Harga"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                <input
                                  type="text"
                                  value={selectedBlock.subtitle}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "pricing" ? { ...b, subtitle: e.target.value } : b
                                    )
                                  }
                                  placeholder="Subjudul"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                {selectedBlock.tiers.map((tier, i) => (
                                  <div key={i} className="space-y-1.5 rounded-xl bg-slate-50 p-2.5">
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        value={tier.name}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "pricing") return b;
                                            const tiers = [...b.tiers];
                                            tiers[i] = { ...tiers[i], name: e.target.value };
                                            return { ...b, tiers };
                                          })
                                        }
                                        placeholder="Nama paket"
                                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 font-bold"
                                      />
                                      <label className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600">
                                        <input
                                          type="checkbox"
                                          checked={Boolean(tier.highlight)}
                                          onChange={(e) =>
                                            updateBlock(selectedBlock.id, (b) => {
                                              if (b.type !== "pricing") return b;
                                              const tiers = [...b.tiers];
                                              tiers[i] = { ...tiers[i], highlight: e.target.checked };
                                              return { ...b, tiers };
                                            })
                                          }
                                        />
                                        Populer
                                      </label>
                                      <button
                                        type="button"
                                        aria-label="Hapus paket"
                                        onClick={() =>
                                          updateBlock(selectedBlock.id, (b) =>
                                            b.type === "pricing"
                                              ? { ...b, tiers: b.tiers.filter((_, k) => k !== i) }
                                              : b
                                          )
                                        }
                                        className="rounded p-1 text-red-500 hover:bg-red-50"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    </div>
                                    <div className="grid grid-cols-2 gap-1.5">
                                      <input
                                        type="text"
                                        value={tier.price}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "pricing") return b;
                                            const tiers = [...b.tiers];
                                            tiers[i] = { ...tiers[i], price: e.target.value };
                                            return { ...b, tiers };
                                          })
                                        }
                                        placeholder="Rp 85.000"
                                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-semibold"
                                      />
                                      <input
                                        type="text"
                                        value={tier.period}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "pricing") return b;
                                            const tiers = [...b.tiers];
                                            tiers[i] = { ...tiers[i], period: e.target.value };
                                            return { ...b, tiers };
                                          })
                                        }
                                        placeholder="/ layanan"
                                        className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                                      />
                                    </div>
                                    <textarea
                                      rows={3}
                                      value={tier.features.join("\n")}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, (b) => {
                                          if (b.type !== "pricing") return b;
                                          const tiers = [...b.tiers];
                                          tiers[i] = {
                                            ...tiers[i],
                                            features: e.target.value
                                              .split("\n")
                                              .map((line) => line.trim())
                                              .filter(Boolean),
                                          };
                                          return { ...b, tiers };
                                        })
                                      }
                                      placeholder="1 baris = 1 fitur/fasilitas..."
                                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px]"
                                    />
                                    <div className="grid grid-cols-2 gap-1.5">
                                      <input
                                        type="text"
                                        value={tier.ctaText}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "pricing") return b;
                                            const tiers = [...b.tiers];
                                            tiers[i] = { ...tiers[i], ctaText: e.target.value };
                                            return { ...b, tiers };
                                          })
                                        }
                                        placeholder="Teks tombol"
                                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px]"
                                      />
                                      <input
                                        type="text"
                                        value={tier.ctaUrl}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "pricing") return b;
                                            const tiers = [...b.tiers];
                                            tiers[i] = { ...tiers[i], ctaUrl: e.target.value };
                                            return { ...b, tiers };
                                          })
                                        }
                                        placeholder="#contact"
                                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px]"
                                      />
                                    </div>
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "pricing"
                                        ? {
                                            ...b,
                                            tiers: [
                                              ...b.tiers,
                                              {
                                                name: "Paket Baru",
                                                price: "Rp 100.000",
                                                period: "/ layanan",
                                                description: "",
                                                features: ["Fasilitas utama"],
                                                highlight: false,
                                                ctaText: "Pilih Paket",
                                                ctaUrl: "#contact",
                                              },
                                            ],
                                          }
                                        : b
                                    )
                                  }
                                  className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline"
                                >
                                  <Plus className="h-3.5 w-3.5" /> Tambah Paket Tarif
                                </button>
                              </>
                            )}

                            {/* CATALOG EDITOR */}
                            {selectedBlock.type === "catalog" && (
                              <>
                                <input
                                  type="text"
                                  value={selectedBlock.title}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "catalog" ? { ...b, title: e.target.value } : b
                                    )
                                  }
                                  placeholder="Judul Katalog"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                <input
                                  type="text"
                                  value={selectedBlock.subtitle}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "catalog" ? { ...b, subtitle: e.target.value } : b
                                    )
                                  }
                                  placeholder="Subjudul Katalog"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[11px] text-slate-600">
                                  Saat ini terdaftar <strong>{card.products.length} item</strong> di
                                  katalog Anda. Tambah/ubah menu &amp; harga dari{" "}
                                  <Link
                                    href={dashboardHref}
                                    className="font-bold text-blue-600 underline"
                                  >
                                    Dashboard → Katalog
                                  </Link>
                                  .
                                </div>
                              </>
                            )}

                            {/* GALLERY EDITOR (with Multi-Upload!) */}
                            {selectedBlock.type === "gallery" && (
                              <>
                                <input
                                  type="text"
                                  value={selectedBlock.title}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "gallery" ? { ...b, title: e.target.value } : b
                                    )
                                  }
                                  placeholder="Judul Galeri"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                <input
                                  type="text"
                                  value={selectedBlock.subtitle}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "gallery" ? { ...b, subtitle: e.target.value } : b
                                    )
                                  }
                                  placeholder="Subjudul Galeri"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                {selectedBlock.items.map((g, i) => (
                                  <div
                                    key={i}
                                    className="flex items-center gap-2 rounded-xl bg-slate-50 p-2"
                                  >
                                    {g.imageUrl && (
                                      <img
                                        src={g.imageUrl}
                                        alt=""
                                        className="h-11 w-11 shrink-0 rounded-lg border object-cover"
                                      />
                                    )}
                                    <input
                                      type="text"
                                      value={g.caption}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, (b) => {
                                          if (b.type !== "gallery") return b;
                                          const items = [...b.items];
                                          items[i] = { ...items[i], caption: e.target.value };
                                          return { ...b, items };
                                        })
                                      }
                                      placeholder="Keterangan foto (opsional)"
                                      className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                                    />
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBlock(selectedBlock.id, (b) =>
                                          b.type === "gallery"
                                            ? { ...b, items: b.items.filter((_, k) => k !== i) }
                                            : b
                                        )
                                      }
                                      className="rounded p-1 text-red-500 hover:bg-red-50"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                ))}
                                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-blue-300 bg-blue-50/50 px-3 py-2 font-bold text-blue-700 hover:bg-blue-50">
                                  <Upload className="h-3.5 w-3.5" /> Upload Foto Galeri (Bisa Banyak)
                                  <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    className="hidden"
                                    onChange={async (e) => {
                                      const files = Array.from(e.target.files || []);
                                      if (files.length === 0) return;
                                      const uploadedUrls: string[] = [];
                                      for (const file of files.slice(0, 10)) {
                                        const url = await uploadImage(file);
                                        if (url) uploadedUrls.push(url);
                                      }
                                      if (uploadedUrls.length > 0) {
                                        updateBlock(selectedBlock.id, (b) =>
                                          b.type === "gallery"
                                            ? {
                                                ...b,
                                                items: [
                                                  ...b.items,
                                                  ...uploadedUrls.map((u) => ({
                                                    imageUrl: u,
                                                    caption: "",
                                                  })),
                                                ],
                                              }
                                            : b
                                        );
                                      }
                                      e.target.value = "";
                                    }}
                                  />
                                </label>
                              </>
                            )}

                            {/* TESTIMONIALS EDITOR (Now with Role & Star Rating!) */}
                            {selectedBlock.type === "testimonials" && (
                              <>
                                <input
                                  type="text"
                                  value={selectedBlock.title}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "testimonials"
                                        ? { ...b, title: e.target.value }
                                        : b
                                    )
                                  }
                                  placeholder="Judul Testimoni"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                <input
                                  type="text"
                                  value={selectedBlock.subtitle}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "testimonials"
                                        ? { ...b, subtitle: e.target.value }
                                        : b
                                    )
                                  }
                                  placeholder="Subjudul Testimoni"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                <label className="flex items-center gap-2 font-semibold text-slate-700">
                                  <input
                                    type="checkbox"
                                    checked={selectedBlock.showGoogleReviewBtn}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "testimonials"
                                          ? { ...b, showGoogleReviewBtn: e.target.checked }
                                          : b
                                      )
                                    }
                                  />
                                  Tampilkan tombol Google Review
                                </label>
                                {selectedBlock.items.map((t, i) => (
                                  <div key={i} className="space-y-1.5 rounded-xl bg-slate-50 p-2.5">
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        value={t.name}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "testimonials") return b;
                                            const items = [...b.items];
                                            items[i] = { ...items[i], name: e.target.value };
                                            return { ...b, items };
                                          })
                                        }
                                        placeholder="Nama Pelanggan"
                                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 font-semibold"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(selectedBlock.id, (b) =>
                                            b.type === "testimonials"
                                              ? { ...b, items: b.items.filter((_, k) => k !== i) }
                                              : b
                                          )
                                        }
                                        className="rounded p-1 text-red-500 hover:bg-red-50"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        value={t.role}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "testimonials") return b;
                                            const items = [...b.items];
                                            items[i] = { ...items[i], role: e.target.value };
                                            return { ...b, items };
                                          })
                                        }
                                        placeholder="Label (misal: Pelanggan Setia)"
                                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px]"
                                      />
                                      <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-white px-1.5 py-1">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                          <button
                                            key={star}
                                            type="button"
                                            onClick={() =>
                                              updateBlock(selectedBlock.id, (b) => {
                                                if (b.type !== "testimonials") return b;
                                                const items = [...b.items];
                                                items[i] = { ...items[i], rating: star };
                                                return { ...b, items };
                                              })
                                            }
                                            title={`${star} Bintang`}
                                          >
                                            <Star
                                              className={`h-3.5 w-3.5 ${
                                                star <= (t.rating || 5)
                                                  ? "fill-amber-400 text-amber-400"
                                                  : "text-slate-300"
                                              }`}
                                            />
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                    <textarea
                                      rows={2}
                                      value={t.text}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, (b) => {
                                          if (b.type !== "testimonials") return b;
                                          const items = [...b.items];
                                          items[i] = { ...items[i], text: e.target.value };
                                          return { ...b, items };
                                        })
                                      }
                                      placeholder="Isi ulasan pelanggan..."
                                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1"
                                    />
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "testimonials"
                                        ? {
                                            ...b,
                                            items: [
                                              ...b.items,
                                              {
                                                name: "Pelanggan Baru",
                                                role: "Pelanggan",
                                                rating: 5,
                                                text: "Pelayanan sangat ramah dan memuaskan!",
                                              },
                                            ],
                                          }
                                        : b
                                    )
                                  }
                                  className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline"
                                >
                                  <Plus className="h-3.5 w-3.5" /> Tambah Testimoni
                                </button>
                              </>
                            )}

                            {/* BLOG EDITOR (Now with Date, Thumbnail, Remove Image & Excerpt!) */}
                            {selectedBlock.type === "blog" && (
                              <>
                                <input
                                  type="text"
                                  value={selectedBlock.title}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "blog" ? { ...b, title: e.target.value } : b
                                    )
                                  }
                                  placeholder="Judul Bagian Artikel"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                <input
                                  type="text"
                                  value={selectedBlock.subtitle}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "blog" ? { ...b, subtitle: e.target.value } : b
                                    )
                                  }
                                  placeholder="Subjudul Artikel"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                {selectedBlock.posts.map((post, i) => (
                                  <div
                                    key={post.id}
                                    className="space-y-1.5 rounded-xl bg-slate-50 p-2.5"
                                  >
                                    <div className="flex gap-1.5">
                                      <input
                                        type="text"
                                        value={post.title}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "blog") return b;
                                            const posts = [...b.posts];
                                            posts[i] = { ...posts[i], title: e.target.value };
                                            return { ...b, posts };
                                          })
                                        }
                                        placeholder="Judul Artikel / Promo"
                                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 font-bold"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(selectedBlock.id, (b) =>
                                            b.type === "blog"
                                              ? { ...b, posts: b.posts.filter((_, k) => k !== i) }
                                              : b
                                          )
                                        }
                                        className="rounded p-1 text-red-500 hover:bg-red-50"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    </div>
                                    <input
                                      type="text"
                                      value={post.date}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, (b) => {
                                          if (b.type !== "blog") return b;
                                          const posts = [...b.posts];
                                          posts[i] = { ...posts[i], date: e.target.value };
                                          return { ...b, posts };
                                        })
                                      }
                                      placeholder="Tanggal (contoh: 12 Desember 2026)"
                                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px]"
                                    />
                                    <textarea
                                      rows={3}
                                      value={post.content}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, (b) => {
                                          if (b.type !== "blog") return b;
                                          const posts = [...b.posts];
                                          posts[i] = {
                                            ...posts[i],
                                            content: e.target.value,
                                            excerpt: e.target.value.slice(0, 130),
                                          };
                                          return { ...b, posts };
                                        })
                                      }
                                      placeholder="Tulis isi lengkap artikel atau pengumuman promo..."
                                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1"
                                    />
                                    <div className="flex items-center gap-2">
                                      {post.imageUrl && (
                                        <img
                                          src={post.imageUrl}
                                          alt=""
                                          className="h-9 w-12 rounded border object-cover"
                                        />
                                      )}
                                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold">
                                        <Upload className="h-3 w-3" />{" "}
                                        {post.imageUrl ? "Ganti Foto" : "Foto Artikel"}
                                        <input
                                          type="file"
                                          accept="image/*"
                                          className="hidden"
                                          onChange={async (e) => {
                                            const f = e.target.files?.[0];
                                            if (!f) return;
                                            const url = await uploadImage(f);
                                            if (url) {
                                              updateBlock(selectedBlock.id, (b) => {
                                                if (b.type !== "blog") return b;
                                                const posts = [...b.posts];
                                                posts[i] = { ...posts[i], imageUrl: url };
                                                return { ...b, posts };
                                              });
                                            }
                                          }}
                                        />
                                      </label>
                                      {post.imageUrl && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            updateBlock(selectedBlock.id, (b) => {
                                              if (b.type !== "blog") return b;
                                              const posts = [...b.posts];
                                              posts[i] = { ...posts[i], imageUrl: "" };
                                              return { ...b, posts };
                                            })
                                          }
                                          className="text-[11px] text-red-600 hover:underline"
                                        >
                                          Hapus Foto
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "blog"
                                        ? {
                                            ...b,
                                            posts: [
                                              {
                                                id: `post-${Date.now()}`,
                                                title: "Artikel / Pengumuman Baru",
                                                date: new Date().toLocaleDateString("id-ID", {
                                                  day: "2-digit",
                                                  month: "long",
                                                  year: "numeric",
                                                }),
                                                imageUrl: "",
                                                excerpt: "",
                                                content:
                                                  "Tulis isi berita, tips, atau promo terbaru usaha Anda di sini...",
                                              },
                                              ...b.posts,
                                            ],
                                          }
                                        : b
                                    )
                                  }
                                  className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline"
                                >
                                  <Plus className="h-3.5 w-3.5" /> Tulis Artikel Baru
                                </button>
                              </>
                            )}

                            {/* FAQ EDITOR */}
                            {selectedBlock.type === "faq" && (
                              <>
                                <input
                                  type="text"
                                  value={selectedBlock.title}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "faq" ? { ...b, title: e.target.value } : b
                                    )
                                  }
                                  placeholder="Judul Bagian FAQ"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                {selectedBlock.items.map((q, i) => (
                                  <div key={i} className="space-y-1.5 rounded-xl bg-slate-50 p-2.5">
                                    <div className="flex gap-1.5">
                                      <input
                                        type="text"
                                        value={q.question}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "faq") return b;
                                            const items = [...b.items];
                                            items[i] = { ...items[i], question: e.target.value };
                                            return { ...b, items };
                                          })
                                        }
                                        placeholder="Pertanyaan"
                                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 font-semibold"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(selectedBlock.id, (b) =>
                                            b.type === "faq"
                                              ? { ...b, items: b.items.filter((_, k) => k !== i) }
                                              : b
                                          )
                                        }
                                        className="rounded p-1 text-red-500 hover:bg-red-50"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    </div>
                                    <textarea
                                      rows={2}
                                      value={q.answer}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, (b) => {
                                          if (b.type !== "faq") return b;
                                          const items = [...b.items];
                                          items[i] = { ...items[i], answer: e.target.value };
                                          return { ...b, items };
                                        })
                                      }
                                      placeholder="Jawaban lengkap..."
                                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1"
                                    />
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "faq"
                                        ? {
                                            ...b,
                                            items: [
                                              ...b.items,
                                              {
                                                question: "Pertanyaan baru?",
                                                answer: "Tulis jawaban di sini.",
                                              },
                                            ],
                                          }
                                        : b
                                    )
                                  }
                                  className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline"
                                >
                                  <Plus className="h-3.5 w-3.5" /> Tambah Pertanyaan FAQ
                                </button>
                              </>
                            )}

                            {/* VIDEO YOUTUBE EDITOR */}
                            {selectedBlock.type === "video" && (
                              <>
                                <input
                                  type="text"
                                  value={selectedBlock.title}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "video" ? { ...b, title: e.target.value } : b
                                    )
                                  }
                                  placeholder="Judul Bagian Video"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                <input
                                  type="text"
                                  value={selectedBlock.subtitle}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "video" ? { ...b, subtitle: e.target.value } : b
                                    )
                                  }
                                  placeholder="Subjudul"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                <div>
                                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                    Link Video YouTube
                                  </label>
                                  <input
                                    type="url"
                                    value={selectedBlock.youtubeUrl}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "video"
                                          ? { ...b, youtubeUrl: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="https://www.youtube.com/watch?v=..."
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-[11px]"
                                  />
                                </div>
                                <input
                                  type="text"
                                  value={selectedBlock.caption}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "video" ? { ...b, caption: e.target.value } : b
                                    )
                                  }
                                  placeholder="Keterangan singkat di bawah video (opsional)"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                              </>
                            )}

                            {/* FORM BOOKING / KONTAK EDITOR */}
                            {selectedBlock.type === "form" && (
                              <>
                                <div>
                                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                                    Tujuan Kirim Formulir
                                  </label>
                                  <select
                                    value={selectedBlock.submitMode || "inbox_email"}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "form"
                                          ? {
                                              ...b,
                                              submitMode: e.target.value as
                                                | "inbox_email"
                                                | "inbox_wa"
                                                | "whatsapp",
                                            }
                                          : b
                                      )
                                    }
                                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold"
                                  >
                                    <option value="inbox_email">
                                      Simpan ke Dashboard &amp; Email Owner
                                    </option>
                                    <option value="inbox_wa">
                                      Simpan ke Dashboard + Email + Buka WhatsApp
                                    </option>
                                    <option value="whatsapp">Langsung ke WhatsApp Saja</option>
                                  </select>
                                </div>
                                <input
                                  type="text"
                                  value={selectedBlock.title}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "form" ? { ...b, title: e.target.value } : b
                                    )
                                  }
                                  placeholder="Judul Formulir"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                <input
                                  type="text"
                                  value={selectedBlock.subtitle}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "form" ? { ...b, subtitle: e.target.value } : b
                                    )
                                  }
                                  placeholder="Subjudul Formulir"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                <input
                                  type="text"
                                  value={selectedBlock.submitText}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "form" ? { ...b, submitText: e.target.value } : b
                                    )
                                  }
                                  placeholder="Teks Tombol Kirim (misal: Kirim ke WhatsApp)"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold"
                                />
                                {selectedBlock.fields.map((f, i) => (
                                  <div key={f.id} className="space-y-1.5 rounded-xl bg-slate-50 p-2.5">
                                    <div className="flex gap-1.5">
                                      <input
                                        type="text"
                                        value={f.label}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "form") return b;
                                            const fields = [...b.fields];
                                            fields[i] = { ...fields[i], label: e.target.value };
                                            return { ...b, fields };
                                          })
                                        }
                                        placeholder="Label kolom"
                                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 font-semibold"
                                      />
                                      <select
                                        value={f.type}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "form") return b;
                                            const fields = [...b.fields];
                                            fields[i] = {
                                              ...fields[i],
                                              type: e.target.value as
                                                | "text"
                                                | "tel"
                                                | "date"
                                                | "textarea"
                                                | "select",
                                            };
                                            return { ...b, fields };
                                          })
                                        }
                                        className="rounded-lg border border-slate-300 bg-white px-1.5 py-1 text-[11px]"
                                      >
                                        <option value="text">Teks</option>
                                        <option value="tel">No. HP</option>
                                        <option value="date">Tanggal</option>
                                        <option value="textarea">Catatan</option>
                                        <option value="select">Pilihan</option>
                                      </select>
                                      <button
                                        type="button"
                                        aria-label="Hapus kolom form"
                                        onClick={() =>
                                          updateBlock(selectedBlock.id, (b) =>
                                            b.type === "form"
                                              ? {
                                                  ...b,
                                                  fields: b.fields.filter((_, k) => k !== i),
                                                }
                                              : b
                                          )
                                        }
                                        className="rounded p-1 text-red-500 hover:bg-red-50"
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="text"
                                        value={f.placeholder}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "form") return b;
                                            const fields = [...b.fields];
                                            fields[i] = {
                                              ...fields[i],
                                              placeholder: e.target.value,
                                            };
                                            return { ...b, fields };
                                          })
                                        }
                                        placeholder="Placeholder..."
                                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px]"
                                      />
                                      <label className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-slate-600">
                                        <input
                                          type="checkbox"
                                          checked={f.required}
                                          onChange={(e) =>
                                            updateBlock(selectedBlock.id, (b) => {
                                              if (b.type !== "form") return b;
                                              const fields = [...b.fields];
                                              fields[i] = {
                                                ...fields[i],
                                                required: e.target.checked,
                                              };
                                              return { ...b, fields };
                                            })
                                          }
                                        />
                                        Wajib
                                      </label>
                                    </div>
                                    {f.type === "select" && (
                                      <input
                                        type="text"
                                        value={f.options || ""}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "form") return b;
                                            const fields = [...b.fields];
                                            fields[i] = { ...fields[i], options: e.target.value };
                                            return { ...b, fields };
                                          })
                                        }
                                        placeholder="Opsi pisahkan koma (misal: Reguler, VIP, Grup)"
                                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px]"
                                      />
                                    )}
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "form"
                                        ? {
                                            ...b,
                                            fields: [
                                              ...b.fields,
                                              {
                                                id: `fld-${Date.now()}`,
                                                label: "Kolom Baru",
                                                type: "text",
                                                placeholder: "Isi di sini...",
                                                required: false,
                                              },
                                            ],
                                          }
                                        : b
                                    )
                                  }
                                  className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline"
                                >
                                  <Plus className="h-3.5 w-3.5" /> Tambah Kolom Formulir
                                </button>
                              </>
                            )}

                            {/* CTA EDITOR */}
                            {selectedBlock.type === "cta" && (
                              <>
                                <input
                                  type="text"
                                  value={selectedBlock.title}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "cta" ? { ...b, title: e.target.value } : b
                                    )
                                  }
                                  placeholder="Judul Ajakan"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                <input
                                  type="text"
                                  value={selectedBlock.subtitle}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "cta" ? { ...b, subtitle: e.target.value } : b
                                    )
                                  }
                                  placeholder="Subjudul"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                <div className="grid grid-cols-2 gap-1.5">
                                  <input
                                    type="text"
                                    value={selectedBlock.buttonText}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "cta"
                                          ? { ...b, buttonText: e.target.value }
                                          : b
                                      )
                                    }
                                    placeholder="Teks Tombol"
                                    className="rounded-lg border border-slate-300 px-2 py-1.5"
                                  />
                                  <input
                                    type="text"
                                    value={selectedBlock.buttonUrl}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "cta" ? { ...b, buttonUrl: e.target.value } : b
                                      )
                                    }
                                    placeholder="#contact / https://..."
                                    className="rounded-lg border border-slate-300 px-2 py-1.5 font-mono"
                                  />
                                </div>
                              </>
                            )}

                            {/* CONTACT EDITOR */}
                            {selectedBlock.type === "contact" && (
                              <>
                                <input
                                  type="text"
                                  value={selectedBlock.title}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "contact" ? { ...b, title: e.target.value } : b
                                    )
                                  }
                                  placeholder="Judul Kontak"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                <input
                                  type="text"
                                  value={selectedBlock.subtitle}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "contact"
                                        ? { ...b, subtitle: e.target.value }
                                        : b
                                    )
                                  }
                                  placeholder="Subjudul Kontak"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                <div className="space-y-1.5 pt-1">
                                  <label className="flex items-center gap-2">
                                    <input
                                      type="checkbox"
                                      checked={selectedBlock.showWifi}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, (b) =>
                                          b.type === "contact"
                                            ? { ...b, showWifi: e.target.checked }
                                            : b
                                        )
                                      }
                                    />
                                    Tampilkan Wi-Fi &amp; QR
                                  </label>
                                  <label className="flex items-center gap-2">
                                    <input
                                      type="checkbox"
                                      checked={selectedBlock.showPayment}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, (b) =>
                                          b.type === "contact"
                                            ? { ...b, showPayment: e.target.checked }
                                            : b
                                        )
                                      }
                                    />
                                    Tampilkan QRIS &amp; Rekening
                                  </label>
                                  <label className="flex items-center gap-2">
                                    <input
                                      type="checkbox"
                                      checked={selectedBlock.showSocials}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, (b) =>
                                          b.type === "contact"
                                            ? { ...b, showSocials: e.target.checked }
                                            : b
                                        )
                                      }
                                    />
                                    Tampilkan Sosial Media
                                  </label>
                                  <label className="flex items-center gap-2">
                                    <input
                                      type="checkbox"
                                      checked={selectedBlock.showMapEmbed !== false}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, (b) =>
                                          b.type === "contact"
                                            ? { ...b, showMapEmbed: e.target.checked }
                                            : b
                                        )
                                      }
                                    />
                                    Tampilkan Peta Google Maps Interaktif
                                  </label>
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddBlock(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/50 py-3 text-xs font-extrabold text-blue-700 hover:bg-blue-50"
                >
                  <Plus className="h-4 w-4" /> Tambah Blok Baru
                </button>

                {/* FOOTER EDITOR CARD */}
                <div
                  className={`rounded-2xl border transition ${
                    selectedBlockId === "__footer__"
                      ? "border-blue-500 bg-blue-50/30 shadow-2xs"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 px-2.5 py-2">
                    <button
                      type="button"
                      onClick={() =>
                        selectBlock(selectedBlockId === "__footer__" ? null : "__footer__", true)
                      }
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-900 text-white">
                        <PanelBottom className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate text-xs font-extrabold text-slate-800">
                        Footer (Bagian Bawah)
                      </span>
                      {!footerCfg.visible && (
                        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[9px] font-bold text-slate-500">
                          Sembunyi
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateFooter({ visible: !footerCfg.visible })}
                      title={footerCfg.visible ? "Sembunyikan Footer" : "Tampilkan Footer"}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200/60"
                    >
                      {footerCfg.visible ? (
                        <Eye className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  {selectedBlockId === "__footer__" && (
                    <div className="space-y-3 rounded-b-2xl border-t border-blue-200/70 bg-white p-3 text-xs">
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-slate-600">
                          Latar Footer
                        </label>
                        <select
                          value={footerCfg.style}
                          onChange={(e) =>
                            updateFooter({
                              style: e.target.value as "auto" | "light" | "dark",
                            })
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold"
                        >
                          <option value="auto">Ikuti Tema</option>
                          <option value="dark">Gelap (Elegan)</option>
                          <option value="light">Terang (Putih)</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-slate-600">
                          Tagline / Deskripsi Footer
                        </label>
                        <input
                          type="text"
                          value={footerCfg.tagline}
                          onChange={(e) => updateFooter({ tagline: e.target.value })}
                          placeholder="Contoh: Melayani sejak 2019 • Buka setiap hari"
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-slate-600">
                          Teks Copyright Kustom (opsional)
                        </label>
                        <input
                          type="text"
                          value={footerCfg.copyrightText}
                          onChange={(e) => updateFooter({ copyrightText: e.target.value })}
                          placeholder={`© ${new Date().getFullYear()} ${card.businessName || "Usaha Anda"}`}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                        />
                      </div>
                      <div className="space-y-1.5 border-t border-slate-100 pt-2">
                        <label className="block text-[11px] font-bold text-slate-600">
                          Link Navigasi Footer
                        </label>
                        {footerCfg.links.map((lnk, i) => (
                          <div key={i} className="flex gap-1.5">
                            <input
                              type="text"
                              value={lnk.label}
                              onChange={(e) => {
                                const next = [...footerCfg.links];
                                next[i] = { ...next[i], label: e.target.value };
                                updateFooter({ links: next });
                              }}
                              placeholder="Label"
                              className="w-24 rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-semibold"
                            />
                            <input
                              type="text"
                              value={lnk.url}
                              onChange={(e) => {
                                const next = [...footerCfg.links];
                                next[i] = { ...next[i], url: e.target.value };
                                updateFooter({ links: next });
                              }}
                              placeholder="#catalog / https://..."
                              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2 py-1 font-mono text-[11px]"
                            />
                            <button
                              type="button"
                              aria-label="Hapus link footer"
                              onClick={() =>
                                updateFooter({
                                  links: footerCfg.links.filter((_, k) => k !== i),
                                })
                              }
                              className="rounded p-1 text-red-500 hover:bg-red-50"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateFooter({
                              links: [...footerCfg.links, { label: "Link Baru", url: "#contact" }],
                            })
                          }
                          className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" /> Tambah Link Footer
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* RIGHT: Live Real-Time Preview (Container-Query Accurate!) */}
        <section
          className={`${
            mobileMode === "preview" ? "flex" : "hidden"
          } min-w-0 flex-1 items-start justify-center overflow-y-auto bg-slate-200/80 p-3 lg:flex lg:p-6`}
        >
          <div
            className={`w-full overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-2xl transition-all duration-300 ${
              previewDevice === "mobile"
                ? "max-w-[390px]"
                : previewDevice === "tablet"
                ? "max-w-[768px]"
                : "max-w-full"
            }`}
          >
            <div className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-100 px-3 py-2 text-[11px] text-slate-500">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="ml-2 truncate font-mono">{previewDisplayDomain}</span>
              <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600">
                <Eye className="h-3 w-3 text-blue-600" /> Klik blok untuk edit
              </span>
            </div>
            <div ref={previewScrollRef} className="max-h-[calc(100dvh-132px)] overflow-y-auto">
              <WebsiteRenderer
                card={card}
                config={config}
                previewMode
                selectedBlockId={selectedBlockId}
                onSelectBlock={(id) => {
                  selectBlock(id, false);
                  setMobileMode("editor");
                }}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Add Block Modal */}
      {showAddBlock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold">Pilih Blok untuk Ditambahkan</h3>
                <p className="text-xs text-slate-500">
                  Klik blok yang ingin ditampilkan di halaman website Anda.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddBlock(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(Object.keys(BLOCK_META) as WebsiteBlockType[]).map((type) => {
                const m = BLOCK_META[type];
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => addBlock(type)}
                    className="flex items-start gap-3 rounded-2xl border border-slate-200 p-3 text-left transition hover:border-blue-500 hover:bg-blue-50/40"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                      <SiteIcon name={m.emoji} className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-xs font-extrabold text-slate-900">{m.label}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">{m.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 12-Template Visual Gallery Modal */}
      {showTemplateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-3 backdrop-blur-xs sm:p-5">
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div>
                <h3 className="flex items-center gap-2 text-base font-extrabold sm:text-lg">
                  <LayoutTemplate className="h-5 w-5 text-indigo-600" />
                  Galeri Template Spesifik Usaha (12 Desain Siap Pakai)
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Pilih kategori usaha Anda — warna, tata letak, dan teks otomatis menyesuaikan!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTemplateModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
              {(
                [
                  { key: "ALL", label: "Semua (12)", icon: null },
                  { key: "Kuliner", label: "Kuliner & Kafe", icon: <Coffee className="h-3.5 w-3.5" /> },
                  { key: "Gaya Hidup", label: "Barbershop, Salon & Penginapan", icon: <Scissors className="h-3.5 w-3.5" /> },
                  { key: "Jasa & Rental", label: "Jasa, Sewa & Bengkel", icon: <Car className="h-3.5 w-3.5" /> },
                  { key: "Retail & UMKM", label: "Retail & UMKM", icon: <ShoppingBag className="h-3.5 w-3.5" /> },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setTemplateCategory(cat.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold transition ${
                    templateCategory === cat.key
                      ? "bg-indigo-600 text-white shadow-2xs"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {cat.icon}
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Template Cards Grid */}
            <div className="flex-1 overflow-y-auto p-5">
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-lg"
                  >
                    {/* Mini-Wireframe Visual Preview */}
                    <div>
                      <div
                        className="relative px-3.5 pt-3 pb-3.5"
                        style={{
                          backgroundColor: tpl.bgSwatch,
                          borderBottom: "1px solid rgba(148,163,184,0.22)",
                        }}
                      >
                        {/* Mini Navbar */}
                        <div className="mb-2.5 flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="flex h-6 w-6 items-center justify-center rounded-md text-white shadow-2xs"
                              style={{ backgroundColor: tpl.accentSwatch }}
                            >
                              <SiteIcon name={tpl.emoji} className="h-3.5 w-3.5" />
                            </span>
                            <span className="h-1.5 w-12 rounded-full bg-slate-400/40" />
                          </div>
                          <span
                            className="rounded-full px-2 py-0.5 text-[9px] font-extrabold text-white"
                            style={{ backgroundColor: tpl.accentSwatch }}
                          >
                            {tpl.category}
                          </span>
                        </div>

                        {/* Mini Hero Wireframe */}
                        <div className="space-y-1.5 py-1.5">
                          <div className="h-2 w-3/4 rounded-full bg-slate-400/50" />
                          <div className="h-1.5 w-1/2 rounded-full bg-slate-400/30" />
                          <div className="flex gap-1.5 pt-1">
                            <span
                              className="h-3.5 w-14 rounded-md"
                              style={{ backgroundColor: tpl.accentSwatch }}
                            />
                            <span className="h-3.5 w-10 rounded-md border border-slate-400/40" />
                          </div>
                        </div>

                        {/* Mini 3-Card Strip */}
                        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                          {[0, 1, 2].map((k) => (
                            <div
                              key={k}
                              className="h-7 rounded-md border border-slate-400/25 bg-slate-400/10 p-1"
                            >
                              <div className="h-1 w-2/3 rounded-full bg-slate-400/40" />
                              <div className="mt-1 h-1 w-1/2 rounded-full bg-slate-400/25" />
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="p-4">
                        <h4 className="text-sm font-extrabold text-slate-900">{tpl.name}</h4>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">
                          {tpl.tagline}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-1">
                          {tpl.highlights.map((h) => (
                            <span
                              key={h}
                              className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600"
                            >
                              {h}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 p-3">
                      <button
                        type="button"
                        onClick={() => applyTemplate(tpl)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-extrabold text-white transition group-hover:bg-indigo-600"
                      >
                        Pakai Template Ini
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {confirmModalElement}
    </div>
  );
}
