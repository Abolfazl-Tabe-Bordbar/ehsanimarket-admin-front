"use client";

import React, { useMemo } from "react";

export function buildBankLogoSrc(bank, size = 64) {
  if (!bank?.color) return null;
  const short = String(bank.short || bank.name?.slice(0, 3) || "بانک");
  const fontSize = short.length > 5 ? 9 : short.length > 3 ? 11 : 13;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="${bank.color}"/><text x="32" y="36" text-anchor="middle" fill="#ffffff" font-size="${fontSize}" font-family="Tahoma,Segoe UI,sans-serif" font-weight="600">${short}</text></svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function BankLogo({ bank, size = 40, className = "" }) {
  const src = useMemo(() => buildBankLogoSrc(bank, 64), [bank]);
  if (!bank) return null;
  return (
    <img
      src={src}
      alt={bank.name}
      width={size}
      height={size}
      className={`rounded-full object-cover shrink-0 ${className}`}
      loading="lazy"
    />
  );
}

export default BankLogo;