"use client";

import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import type { VariantGroup } from "@/lib/variants";

export default function VariantPickerModal({
  productName,
  basePrice,
  groups,
  onClose,
  onConfirm,
}: {
  productName: string;
  basePrice: number;
  groups: VariantGroup[];
  onClose: () => void;
  onConfirm: (selectedOptionIds: string[]) => void;
}) {
  // Default-select the first option for required single-choice groups for faster UX
  const [selected, setSelected] = useState<Record<string, string[]>>(() => {
    const init: Record<string, string[]> = {};
    for (const g of groups) {
      if (g.required && !g.multiple && g.options[0]) {
        init[g.id] = [g.options[0].id];
      } else {
        init[g.id] = [];
      }
    }
    return init;
  });

  function toggleOption(group: VariantGroup, optionId: string) {
    setSelected((prev) => {
      const current = prev[group.id] || [];
      if (group.multiple) {
        const exists = current.includes(optionId);
        return {
          ...prev,
          [group.id]: exists ? current.filter((id) => id !== optionId) : [...current, optionId],
        };
      }
      return { ...prev, [group.id]: [optionId] };
    });
  }

  let extraPrice = 0;
  let missingRequired = "";
  const allIds: string[] = [];

  for (const g of groups) {
    const picks = selected[g.id] || [];
    if (g.required && picks.length === 0 && !missingRequired) {
      missingRequired = g.name;
    }
    for (const id of picks) {
      allIds.push(id);
      const opt = g.options.find((o) => o.id === id);
      if (opt) extraPrice += opt.priceDelta;
    }
  }

  const finalPrice = basePrice + extraPrice;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 text-slate-900 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">{productName}</h3>
            <p className="text-xs text-slate-500">Harga dasar {formatRupiah(basePrice)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          {groups.map((g) => {
            const picks = selected[g.id] || [];
            return (
              <div key={g.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-800">{g.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      g.required
                        ? "bg-blue-50 text-blue-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {g.required ? "Wajib" : "Opsional"} •{" "}
                    {g.multiple ? "Bisa pilih >1" : "Pilih 1"}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {g.options.map((opt) => {
                    const active = picks.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleOption(g, opt.id)}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                          active
                            ? "border-blue-600 bg-blue-50/70 text-blue-900"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded ${
                              g.multiple ? "rounded-md" : "rounded-full"
                            } border ${
                              active
                                ? "border-blue-600 bg-blue-600 text-white"
                                : "border-slate-300 bg-white"
                            }`}
                          >
                            {active && <Check className="h-3 w-3" />}
                          </span>
                          {opt.label}
                        </span>
                        <span className="text-slate-500">
                          {opt.priceDelta > 0 ? `+${formatRupiah(opt.priceDelta)}` : "Gratis"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          disabled={Boolean(missingRequired)}
          onClick={() => onConfirm(allIds)}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {missingRequired
            ? `Pilih ${missingRequired} terlebih dahulu`
            : `Tambah ke Keranjang • ${formatRupiah(finalPrice)}`}
        </button>
      </div>
    </div>
  );
}
