"use client";

import { useState } from "react";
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
  Smartphone,
  ExternalLink,
  Upload,
  Sparkles,
  X,
} from "lucide-react";
import type { PublicCardData } from "@/components/PublicCardView";
import {
  BLOCK_META,
  THEME_PRESETS,
  buildTemplateConfig,
  createNewBlock,
  type WebsiteBlock,
  type WebsiteBlockType,
  type WebsiteButtonStyle,
  type WebsiteConfig,
  type WebsiteFont,
  type WebsitePreset,
} from "@/lib/website";
import WebsiteRenderer from "./WebsiteRenderer";
import { useConfirmDialog } from "@/components/ConfirmModal";

export default function WebsiteBuilder({
  cardId,
  card,
  subdomain,
  initialEnableWebsite,
  initialConfig,
  dashboardHref,
}: {
  cardId: string;
  card: PublicCardData;
  subdomain: string;
  initialEnableWebsite: boolean;
  initialConfig: WebsiteConfig;
  dashboardHref: string;
}) {
  const { askConfirm, confirmModalElement } = useConfirmDialog();
  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || "taptic.my.id";
  const liveWebsiteUrl = subdomain ? `https://${subdomain}.${rootDomain}` : `/site/${card.slug}`;
  const [enableWebsite, setEnableWebsite] = useState(initialEnableWebsite);
  const [config, setConfig] = useState<WebsiteConfig>(initialConfig);
  const [leftTab, setLeftTab] = useState<"blocks" | "theme">("blocks");
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(
    initialConfig.blocks[0]?.id || null
  );
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [mobileMode, setMobileMode] = useState<"editor" | "preview">("editor");
  const [showAddBlock, setShowAddBlock] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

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

  function updateBlock(id: string, updater: (b: WebsiteBlock) => WebsiteBlock) {
    setConfig((prev) => ({
      ...prev,
      blocks: prev.blocks.map((b) => (b.id === id ? updater(b) : b)),
    }));
  }

  function moveBlock(index: number, delta: -1 | 1) {
    setConfig((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.blocks.length) return prev;
      const next = [...prev.blocks];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...prev, blocks: next };
    });
  }

  function deleteBlock(id: string) {
    const target = config.blocks.find((b) => b.id === id);
    const label = target ? BLOCK_META[target.type]?.label || target.type : "blok ini";
    askConfirm({
      title: "Hapus Blok Website?",
      description: `Blok "${label}" beserta seluruh teks & item di dalamnya akan dihapus dari halaman website Anda.`,
      confirmLabel: "Ya, Hapus Blok",
      variant: "danger",
      icon: "trash",
      onConfirm: () => {
        setConfig((prev) => ({
          ...prev,
          blocks: prev.blocks.filter((b) => b.id !== id),
        }));
        if (selectedBlockId === id) setSelectedBlockId(null);
      },
    });
  }

  function addBlock(type: WebsiteBlockType) {
    const nb = createNewBlock(type);
    setConfig((prev) => ({ ...prev, blocks: [...prev.blocks, nb] }));
    setSelectedBlockId(nb.id);
    setShowAddBlock(false);
  }

  function applyTemplate(tpl: "cafe" | "shop" | "agency") {
    const tplName =
      tpl === "cafe" ? "Kafe & Restoran" : tpl === "shop" ? "Toko & Retail" : "Jasa & Agency";
    askConfirm({
      title: `Terapkan Template "${tplName}"?`,
      description:
        "PERINGATAN: Susunan blok dan teks website saat ini akan diganti seluruhnya dengan template baru.",
      confirmLabel: "Ya, Ganti Template",
      variant: "warning",
      icon: "danger",
      onConfirm: () => {
        const next = buildTemplateConfig(tpl, card.businessName, card.tagline);
        setConfig(next);
        setSelectedBlockId(next.blocks[0]?.id || null);
      },
    });
  }

  async function handleSave() {
    setSaving(true);
    setError("");
    setToast("");
    try {
      const res = await fetch(`/api/owner/cards/${cardId}/website`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enableWebsite, config }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan website");
        return;
      }
      setToast("Website berhasil disimpan!");
      setTimeout(() => setToast(""), 3500);
    } catch {
      setError("Gagal terhubung ke server");
    } finally {
      setSaving(false);
    }
  }

  const selectedBlock = config.blocks.find((b) => b.id === selectedBlockId) || null;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-slate-100 text-slate-900">
      {/* Top Studio Bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2">
        <div className="flex items-center gap-2">
          <Link
            href={dashboardHref}
            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
            title="Kembali ke Dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="text-sm font-extrabold leading-tight">
              Website Builder — {card.businessName || "Usaha Anda"}
            </div>
            <div className="text-[10px] text-slate-500">
              Susun landing page &amp; blog usaha Anda secara visual
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Starter templates */}
          <select
            defaultValue=""
            onChange={(e) => {
              const v = e.target.value as "cafe" | "shop" | "agency" | "";
              if (v) applyTemplate(v);
              e.target.value = "";
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700"
          >
            <option value="" disabled>
              ✨ Pilih Template Cepat...
            </option>
            <option value="cafe">☕ Template Kafe &amp; Resto</option>
            <option value="shop">🛍️ Template Toko / UMKM</option>
            <option value="agency">🚀 Template Jasa &amp; Agency</option>
          </select>

          {/* Toggle Website Mode ON/OFF */}
          <label
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold ${
              enableWebsite
                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                : "border-slate-200 bg-slate-50 text-slate-600"
            }`}
          >
            <input
              type="checkbox"
              checked={enableWebsite}
              onChange={(e) => setEnableWebsite(e.target.checked)}
              className="h-4 w-4 rounded text-emerald-600"
            />
            {enableWebsite ? "Mode Website: AKTIF" : "Mode Website: NONAKTIF"}
          </label>

          {/* Desktop/Mobile preview toggle */}
          <div className="hidden rounded-xl bg-slate-100 p-0.5 lg:inline-flex">
            <button
              type="button"
              onClick={() => setPreviewDevice("desktop")}
              className={`rounded-lg p-1.5 ${
                previewDevice === "desktop" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
              }`}
              title="Preview Desktop"
            >
              <Monitor className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice("mobile")}
              className={`rounded-lg p-1.5 ${
                previewDevice === "mobile" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
              }`}
              title="Preview HP"
            >
              <Smartphone className="h-4 w-4" />
            </button>
          </div>

          <a
            href={liveWebsiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Buka Website <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <button
            type="button"
            disabled={saving || uploading}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Simpan
          </button>
        </div>
      </header>

      {/* Mobile Editor/Preview Switcher */}
      <div className="flex border-b border-slate-200 bg-white lg:hidden">
        <button
          type="button"
          onClick={() => setMobileMode("editor")}
          className={`flex-1 py-2.5 text-xs font-bold ${
            mobileMode === "editor" ? "border-b-2 border-blue-600 text-blue-600" : "text-slate-500"
          }`}
        >
          Editor Website
        </button>
        <button
          type="button"
          onClick={() => setMobileMode("preview")}
          className={`flex-1 py-2.5 text-xs font-bold ${
            mobileMode === "preview" ? "border-b-2 border-blue-600 text-blue-600" : "text-slate-500"
          }`}
        >
          Preview Langsung
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="flex min-h-0 flex-1">
        {/* LEFT: Visual Block & Theme Editor */}
        <aside
          className={`${
            mobileMode === "editor" ? "flex" : "hidden"
          } w-full flex-col border-r border-slate-200 bg-white lg:flex lg:w-[400px] lg:shrink-0`}
        >
          {/* Sub-tabs */}
          <div className="grid grid-cols-2 border-b border-slate-200 p-1.5">
            <button
              type="button"
              onClick={() => setLeftTab("blocks")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold ${
                leftTab === "blocks" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Layers className="h-4 w-4" /> Blok Halaman ({config.blocks.length})
            </button>
            <button
              type="button"
              onClick={() => setLeftTab("theme")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold ${
                leftTab === "theme" ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Palette className="h-4 w-4" /> Tema &amp; Gaya
            </button>
          </div>

          {(toast || error) && (
            <div className="px-3 pt-2">
              {toast && (
                <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" /> {toast}
                </div>
              )}
              {error && (
                <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}
            </div>
          )}

          {/* Scrollable Editor Content */}
          <div className="flex-1 overflow-y-auto p-3">
            {leftTab === "theme" ? (
              <div className="space-y-5">
                <div>
                  <label className="mb-2 block text-xs font-bold text-slate-700">
                    Preset Tema Tampilan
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
                            setConfig((prev) => ({
                              ...prev,
                              preset: key,
                              primaryColor: p.primaryColor,
                              bgColor: p.bgColor,
                            }))
                          }
                          className={`flex items-center gap-2 rounded-xl border-2 p-2.5 text-left text-xs font-bold transition ${
                            active ? "border-blue-600 bg-blue-50/40" : "border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          <span
                            className="h-6 w-6 shrink-0 rounded-full border border-slate-300"
                            style={{ backgroundColor: p.primaryColor }}
                          />
                          <span className="truncate">{p.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Warna Utama</label>
                    <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-2.5 py-1.5">
                      <input
                        type="color"
                        value={config.primaryColor}
                        onChange={(e) => setConfig((p) => ({ ...p, primaryColor: e.target.value }))}
                        className="h-6 w-8 cursor-pointer"
                      />
                      <span className="font-mono text-xs">{config.primaryColor}</span>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Warna Latar</label>
                    <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-2.5 py-1.5">
                      <input
                        type="color"
                        value={config.bgColor}
                        onChange={(e) => setConfig((p) => ({ ...p, bgColor: e.target.value }))}
                        className="h-6 w-8 cursor-pointer"
                      />
                      <span className="font-mono text-xs">{config.bgColor}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">Gaya Huruf (Font)</label>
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
                        onClick={() => setConfig((p) => ({ ...p, font: f.key }))}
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
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">Bentuk Tombol</label>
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
                        onClick={() => setConfig((p) => ({ ...p, buttonStyle: b.key }))}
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
                    Tombol Aksi di Header Atas (Opsional)
                  </label>
                  <input
                    type="text"
                    value={config.navCtaText}
                    onChange={(e) => setConfig((p) => ({ ...p, navCtaText: e.target.value }))}
                    placeholder="Misal: Pesan Sekarang"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={config.navCtaUrl}
                    onChange={(e) => setConfig((p) => ({ ...p, navCtaUrl: e.target.value }))}
                    placeholder="#catalog atau #contact atau https://..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Block List */}
                <div className="space-y-1.5">
                  {config.blocks.map((block, idx) => {
                    const meta = BLOCK_META[block.type];
                    const selected = block.id === selectedBlockId;
                    return (
                      <div
                        key={block.id}
                        className={`rounded-xl border transition ${
                          selected
                            ? "border-blue-500 bg-blue-50/40"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 px-2.5 py-2">
                          <button
                            type="button"
                            onClick={() => setSelectedBlockId(selected ? null : block.id)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                          >
                            <span className="text-base">{meta.emoji}</span>
                            <span className="truncate text-xs font-bold text-slate-800">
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
                              className="rounded p-1 text-slate-400 hover:bg-slate-200/60 disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveBlock(idx, 1)}
                              disabled={idx === config.blocks.length - 1}
                              className="rounded p-1 text-slate-400 hover:bg-slate-200/60 disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateBlock(block.id, (b) => ({ ...b, visible: !b.visible }))
                              }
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
                              className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Inline Block Editor */}
                        {selected && selectedBlock && (
                          <div className="space-y-3 border-t border-blue-200/70 bg-white p-3 text-xs">
                            {selectedBlock.type === "hero" && (
                              <>
                                <div className="grid grid-cols-3 gap-1.5">
                                  {(["center", "split", "overlay"] as const).map((l) => (
                                    <button
                                      key={l}
                                      type="button"
                                      onClick={() =>
                                        updateBlock(selectedBlock.id, (b) =>
                                          b.type === "hero" ? { ...b, layout: l } : b
                                        )
                                      }
                                      className={`rounded-lg border py-1.5 text-[11px] font-bold capitalize ${
                                        selectedBlock.layout === l
                                          ? "border-blue-600 bg-blue-50 text-blue-700"
                                          : "border-slate-200"
                                      }`}
                                    >
                                      {l}
                                    </button>
                                  ))}
                                </div>
                                <input
                                  type="text"
                                  value={selectedBlock.badge}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "hero" ? { ...b, badge: e.target.value } : b
                                    )
                                  }
                                  placeholder="Label kecil (badge)"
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
                                  rows={2}
                                  value={selectedBlock.subtitle}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "hero" ? { ...b, subtitle: e.target.value } : b
                                    )
                                  }
                                  placeholder="Subjudul"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                <div className="flex items-center gap-2">
                                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold hover:bg-slate-50">
                                    <Upload className="h-3.5 w-3.5" /> Foto Banner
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
                                      Hapus Foto
                                    </button>
                                  )}
                                </div>
                                <div className="grid grid-cols-2 gap-1.5">
                                  <input
                                    type="text"
                                    value={selectedBlock.primaryBtnText}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "hero" ? { ...b, primaryBtnText: e.target.value } : b
                                      )
                                    }
                                    placeholder="Tombol 1"
                                    className="rounded-lg border border-slate-300 px-2 py-1.5"
                                  />
                                  <input
                                    type="text"
                                    value={selectedBlock.primaryBtnUrl}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "hero" ? { ...b, primaryBtnUrl: e.target.value } : b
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
                                        b.type === "hero" ? { ...b, secondaryBtnText: e.target.value } : b
                                      )
                                    }
                                    placeholder="Tombol 2"
                                    className="rounded-lg border border-slate-300 px-2 py-1.5"
                                  />
                                  <input
                                    type="text"
                                    value={selectedBlock.secondaryBtnUrl}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "hero" ? { ...b, secondaryBtnUrl: e.target.value } : b
                                      )
                                    }
                                    placeholder="#contact"
                                    className="rounded-lg border border-slate-300 px-2 py-1.5 font-mono"
                                  />
                                </div>
                              </>
                            )}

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
                                  placeholder="Judul"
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
                                  placeholder="Cerita usaha Anda..."
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                <div className="flex items-center justify-between gap-2">
                                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 font-semibold">
                                    <Upload className="h-3.5 w-3.5" /> Upload Foto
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
                                  <select
                                    value={selectedBlock.imageSide}
                                    onChange={(e) =>
                                      updateBlock(selectedBlock.id, (b) =>
                                        b.type === "about"
                                          ? { ...b, imageSide: e.target.value as "left" | "right" }
                                          : b
                                      )
                                    }
                                    className="rounded-lg border border-slate-300 px-2 py-1"
                                  >
                                    <option value="right">Foto Kanan</option>
                                    <option value="left">Foto Kiri</option>
                                  </select>
                                </div>
                              </>
                            )}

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
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                {selectedBlock.items.map((it, i) => (
                                  <div key={i} className="space-y-1 rounded-lg bg-slate-50 p-2">
                                    <div className="flex gap-1">
                                      <input
                                        type="text"
                                        value={it.icon}
                                        onChange={(e) =>
                                          updateBlock(selectedBlock.id, (b) => {
                                            if (b.type !== "features") return b;
                                            const items = [...b.items];
                                            items[i] = { ...items[i], icon: e.target.value };
                                            return { ...b, items };
                                          })
                                        }
                                        className="w-10 rounded border border-slate-300 px-1.5 py-1 text-center"
                                      />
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
                                        className="flex-1 rounded border border-slate-300 px-2 py-1 font-semibold"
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
                                        className="text-red-500"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    </div>
                                    <input
                                      type="text"
                                      value={it.desc}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, (b) => {
                                          if (b.type !== "features") return b;
                                          const items = [...b.items];
                                          items[i] = { ...items[i], desc: e.target.value };
                                          return { ...b, items };
                                        })
                                      }
                                      className="w-full rounded border border-slate-300 px-2 py-1"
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
                                              { icon: "✨", title: "Keunggulan Baru", desc: "Deskripsi singkat" },
                                            ],
                                          }
                                        : b
                                    )
                                  }
                                  className="inline-flex items-center gap-1 font-bold text-blue-600"
                                >
                                  <Plus className="h-3.5 w-3.5" /> Tambah Poin
                                </button>
                              </>
                            )}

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
                                  placeholder="Subjudul"
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                                />
                                <p className="text-[11px] text-slate-500">
                                  Daftar menu &amp; fitur keranjang QRIS otomatis diambil dari tab{" "}
                                  <strong>Katalog</strong> di Dashboard.
                                </p>
                              </>
                            )}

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
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                {selectedBlock.items.map((g, i) => (
                                  <div key={i} className="flex items-center gap-2 rounded-lg bg-slate-50 p-1.5">
                                    {g.imageUrl && (
                                      <img
                                        src={g.imageUrl}
                                        alt=""
                                        className="h-10 w-10 rounded object-cover"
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
                                      placeholder="Keterangan foto"
                                      className="flex-1 rounded border border-slate-300 px-2 py-1"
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
                                      className="text-red-500"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                ))}
                                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-dashed border-slate-300 px-3 py-1.5 font-bold text-blue-600">
                                  <Upload className="h-3.5 w-3.5" /> Tambah Foto Galeri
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
                                          b.type === "gallery"
                                            ? { ...b, items: [...b.items, { imageUrl: url, caption: "" }] }
                                            : b
                                        );
                                      }
                                    }}
                                  />
                                </label>
                              </>
                            )}

                            {selectedBlock.type === "testimonials" && (
                              <>
                                <input
                                  type="text"
                                  value={selectedBlock.title}
                                  onChange={(e) =>
                                    updateBlock(selectedBlock.id, (b) =>
                                      b.type === "testimonials" ? { ...b, title: e.target.value } : b
                                    )
                                  }
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                <label className="flex items-center gap-2 font-semibold">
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
                                  <div key={i} className="space-y-1 rounded-lg bg-slate-50 p-2">
                                    <div className="flex gap-1">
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
                                        placeholder="Nama"
                                        className="flex-1 rounded border border-slate-300 px-2 py-1 font-semibold"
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
                                        className="text-red-500"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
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
                                      placeholder="Isi ulasan"
                                      className="w-full rounded border border-slate-300 px-2 py-1"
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
                                              { name: "Pelanggan", role: "Pembeli", rating: 5, text: "Sangat memuaskan!" },
                                            ],
                                          }
                                        : b
                                    )
                                  }
                                  className="inline-flex items-center gap-1 font-bold text-blue-600"
                                >
                                  <Plus className="h-3.5 w-3.5" /> Tambah Testimoni
                                </button>
                              </>
                            )}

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
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                {selectedBlock.posts.map((post, i) => (
                                  <div key={post.id} className="space-y-1.5 rounded-lg bg-slate-50 p-2.5">
                                    <div className="flex gap-1">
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
                                        placeholder="Judul Artikel"
                                        className="flex-1 rounded border border-slate-300 px-2 py-1 font-bold"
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
                                        className="text-red-500"
                                      >
                                        <X className="h-4 w-4" />
                                      </button>
                                    </div>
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
                                            excerpt: e.target.value.slice(0, 120),
                                          };
                                          return { ...b, posts };
                                        })
                                      }
                                      placeholder="Isi artikel / berita..."
                                      className="w-full rounded border border-slate-300 px-2 py-1"
                                    />
                                    <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold">
                                      <Upload className="h-3 w-3" /> {post.imageUrl ? "Ganti Foto" : "Foto Artikel"}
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
                                                content: "Tulis isi berita atau promo terbaru Anda di sini...",
                                              },
                                              ...b.posts,
                                            ],
                                          }
                                        : b
                                    )
                                  }
                                  className="inline-flex items-center gap-1 font-bold text-blue-600"
                                >
                                  <Plus className="h-3.5 w-3.5" /> Tulis Artikel Baru
                                </button>
                              </>
                            )}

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
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                {selectedBlock.items.map((q, i) => (
                                  <div key={i} className="space-y-1 rounded-lg bg-slate-50 p-2">
                                    <div className="flex gap-1">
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
                                        className="flex-1 rounded border border-slate-300 px-2 py-1 font-semibold"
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
                                        className="text-red-500"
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
                                      placeholder="Jawaban"
                                      className="w-full rounded border border-slate-300 px-2 py-1"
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
                                              { question: "Pertanyaan baru?", answer: "Tulis jawaban di sini." },
                                            ],
                                          }
                                        : b
                                    )
                                  }
                                  className="inline-flex items-center gap-1 font-bold text-blue-600"
                                >
                                  <Plus className="h-3.5 w-3.5" /> Tambah FAQ
                                </button>
                              </>
                            )}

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
                                        b.type === "cta" ? { ...b, buttonText: e.target.value } : b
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
                                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-bold"
                                />
                                <div className="space-y-1.5">
                                  <label className="flex items-center gap-2">
                                    <input
                                      type="checkbox"
                                      checked={selectedBlock.showWifi}
                                      onChange={(e) =>
                                        updateBlock(selectedBlock.id, (b) =>
                                          b.type === "contact" ? { ...b, showWifi: e.target.checked } : b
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
                                          b.type === "contact" ? { ...b, showPayment: e.target.checked } : b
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
                                          b.type === "contact" ? { ...b, showSocials: e.target.checked } : b
                                        )
                                      }
                                    />
                                    Tampilkan Sosial Media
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
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/50 py-2.5 text-xs font-extrabold text-blue-700 hover:bg-blue-50"
                >
                  <Plus className="h-4 w-4" /> Tambah Blok Baru
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* RIGHT: Live Real-Time Preview */}
        <section
          className={`${
            mobileMode === "preview" ? "flex" : "hidden"
          } min-w-0 flex-1 items-start justify-center overflow-y-auto bg-slate-200/80 p-3 lg:flex lg:p-6`}
        >
          <div
            className={`w-full overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-xl transition-all ${
              previewDevice === "mobile" ? "max-w-[390px]" : "max-w-full"
            }`}
          >
            <div className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-100 px-3 py-2 text-[11px] text-slate-500">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="ml-2 truncate font-mono">
                {subdomain ? `${subdomain}.${rootDomain}` : `/site/${card.slug}`}
              </span>
              <span className="ml-auto inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600">
                <Sparkles className="h-3 w-3 text-blue-600" /> Live Preview
              </span>
            </div>
            <div className="max-h-[calc(100vh-140px)] overflow-y-auto">
              <WebsiteRenderer card={card} config={config} previewMode />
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
                <p className="text-xs text-slate-500">Klik blok yang ingin ditampilkan di website Anda.</p>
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
                    <span className="text-2xl">{m.emoji}</span>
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

      {confirmModalElement}
    </div>
  );
}
