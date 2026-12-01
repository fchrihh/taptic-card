"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Loader2, LogOut, Trash2, X } from "lucide-react";

export type ConfirmVariant = "danger" | "warning";

export interface ConfirmDialogConfig {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
  icon?: "danger" | "logout" | "trash";
  onConfirm: () => void | Promise<void>;
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
  icon?: "danger" | "logout" | "trash";
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Ya, Lanjutkan",
  cancelLabel = "Batal",
  variant = "danger",
  icon = "danger",
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !loading) {
        onCancel();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const isDanger = variant === "danger";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={() => {
        if (!loading) onCancel();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isDanger ? "bg-red-100 text-red-600" : "bg-amber-100 text-amber-600"
            }`}
          >
            {icon === "logout" ? (
              <LogOut className="h-5 w-5" />
            ) : icon === "trash" ? (
              <Trash2 className="h-5 w-5" />
            ) : (
              <AlertTriangle className="h-5 w-5" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 id="confirm-modal-title" className="text-base font-bold text-slate-900">
                {title}
              </h3>
              <button
                type="button"
                disabled={loading}
                onClick={onCancel}
                aria-label="Tutup"
                className="-mr-1 -mt-1 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-xs disabled:opacity-60 sm:w-auto ${
              isDanger
                ? "bg-red-600 hover:bg-red-700"
                : "bg-amber-600 hover:bg-amber-700"
            }`}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function useConfirmDialog() {
  const [config, setConfig] = useState<ConfirmDialogConfig | null>(null);
  const [loading, setLoading] = useState(false);

  const askConfirm = useCallback((next: ConfirmDialogConfig) => {
    setConfig(next);
  }, []);

  const close = useCallback(() => {
    if (!loading) setConfig(null);
  }, [loading]);

  const handleConfirm = useCallback(async () => {
    if (!config) return;
    setLoading(true);
    try {
      await config.onConfirm();
    } finally {
      setLoading(false);
      setConfig(null);
    }
  }, [config]);

  const confirmModalElement = (
    <ConfirmModal
      open={Boolean(config)}
      title={config?.title || ""}
      description={config?.description || ""}
      confirmLabel={config?.confirmLabel}
      cancelLabel={config?.cancelLabel}
      variant={config?.variant}
      icon={config?.icon}
      loading={loading}
      onCancel={close}
      onConfirm={handleConfirm}
    />
  );

  return { askConfirm, confirmModalElement };
}
