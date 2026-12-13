"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, X } from "lucide-react";

interface QrModalProps {
  title: string;
  subtitle?: string;
  value: string;
  onClose: () => void;
}

export default function QrModal({ title, subtitle, value, onClose }: QrModalProps) {
  const [dataUrl, setDataUrl] = useState("");

  useEffect(() => {
    QRCode.toDataURL(value, {
      width: 320,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then(setDataUrl)
      .catch(console.error);
  }, [value]);

  const isWifiPayload = value.startsWith("WIFI:");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal QR"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="my-5 flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-4">
          {dataUrl ? (
            <img src={dataUrl} alt={title} className="h-56 w-56 rounded-lg bg-white p-2 shadow-xs" />
          ) : (
            <div className="flex h-56 w-56 items-center justify-center text-sm text-slate-400">
              Membuat QR...
            </div>
          )}
          {!isWifiPayload && (
            <p className="mt-3 max-w-full break-all text-center font-mono text-xs text-slate-600">
              {value}
            </p>
          )}
        </div>

        {dataUrl && (
          <a
            href={dataUrl}
            download={`qr-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Download className="h-4 w-4" />
            Unduh Gambar QR (PNG)
          </a>
        )}
      </div>
    </div>
  );
}
