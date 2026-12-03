"use client";

import React from "react";
import BankLogo from "@/components/modules/BankLogo";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import { TopRightToast } from "@/components/modules/Toast";

function bankGradient(hex = "#1e3a5f") {
  return `linear-gradient(145deg, color-mix(in srgb, ${hex} 25%, #0c1424) 0%, color-mix(in srgb, ${hex} 55%, #101828) 45%, color-mix(in srgb, ${hex} 35%, #05080f) 100%)`;
}

function copyValue(value, label) {
  if (!value) return;
  navigator.clipboard?.writeText(String(value));
  TopRightToast.fire({ icon: "success", title: `${label} کپی شد` });
}

function InfoRow({ label, value, display, onCopy, alwaysShow }) {
  if (!alwaysShow && !display && !value) return null;
  const shown = display || value || "—";
  const canCopy = Boolean(value || (display && display !== "—"));
  return (
    <div className="flex items-center gap-2 py-1.5 border-b border-white/10 last:border-0">
      <button
        type="button"
        onClick={() => onCopy()}
        disabled={!canCopy}
        className="shrink-0 w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white/90 disabled:opacity-30"
        title="کپی"
      >
        <ContentCopyOutlinedIcon sx={{ fontSize: 15 }} />
      </button>
      <div className="flex-1 min-w-0 dir-ltr text-left font-mono text-sm tracking-wide text-white/95">{shown}</div>
      <span className="text-[11px] text-amber-200/90 shrink-0 w-16 text-right">{label}</span>
    </div>
  );
}

function ShopBankCardTile({ row, bank, onEdit, onDelete, onToggleActive }) {
  const accent = bank?.color || "#c9a227";
  const subtitle = bank?.name_en || bank?.short || bank?.code || "";

  return (
    <article className="shrink-0 w-[min(100%,400px)] snap-center">
      <div
        className="relative rounded-[22px] overflow-hidden p-5 min-h-[220px] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.45)] text-white"
        style={{ background: bankGradient(accent) }}
      >
        <div
          className="pointer-events-none absolute -left-12 -top-16 h-48 w-48 rounded-full border border-white/[0.12]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-20 top-6 h-64 w-64 rounded-full border border-white/[0.1]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute right-8 top-24 h-40 w-40 rounded-full border border-amber-400/10"
          aria-hidden
        />

        <div className="relative flex items-start justify-between gap-3 mb-6">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => onEdit(row)}
              className="w-9 h-9 rounded-xl bg-black/25 hover:bg-black/40 flex items-center justify-center"
              title="ویرایش"
            >
              <EditOutlinedIcon sx={{ fontSize: 17 }} />
            </button>
            <button
              type="button"
              onClick={() => onDelete(row)}
              className="w-9 h-9 rounded-xl bg-black/25 hover:bg-red-900/50 flex items-center justify-center"
              title="حذف"
            >
              <DeleteOutlineOutlinedIcon sx={{ fontSize: 17 }} />
            </button>
          </div>
          <div className="flex items-center gap-2.5 text-right">
            <div>
              <p className="font-bold text-sm leading-tight text-amber-100">{bank?.name || row.bank_code}</p>
              <p className="text-[10px] text-white/60 mt-0.5 uppercase tracking-wide">{subtitle}</p>
            </div>
            <span className="rounded-xl bg-white p-1.5 shadow-inner">
              <BankLogo bank={bank} size={36} />
            </span>
          </div>
        </div>

        <div className="relative space-y-0.5 text-sm">
          <InfoRow
            label="شماره کارت"
            value={row.card_number}
            display={row.card_number_display}
            onCopy={() => copyValue(row.card_number, "شماره کارت")}
          />
          <InfoRow
            label="شماره حساب"
            value={row.account_number}
            display={row.account_number}
            alwaysShow
            onCopy={() => copyValue(row.account_number, "شماره حساب")}
          />
          <InfoRow
            label="شماره شبا"
            value={row.iban}
            display={row.iban_display}
            onCopy={() => copyValue(row.iban, "شبا")}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 mt-3 px-1">
        <button
          type="button"
          onClick={() => onToggleActive(row)}
          className={`rounded-full px-3 py-1 text-[11px] font-bold ${
            row.is_active
              ? "bg-emerald-500/15 text-emerald-700 border border-emerald-500/30"
              : "bg-gray-100 text-gray-500 border border-gray-200"
          }`}
        >
          {row.is_active ? "فعال" : "غیرفعال"}
        </button>
        <p className="text-xs text-slate-400 truncate text-left" dir="rtl">
          <span className="font-semibold text-slate-200">{row.account_holder}</span>
          {row.label ? <span className="text-slate-500"> · {row.label}</span> : null}
        </p>
      </div>
    </article>
  );
}

export default ShopBankCardTile;