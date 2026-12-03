"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * مودال تمام‌صفحه روی document.body — بدون بریدگی کنار سایدبار یا نوار بالا
 */
export default function AdminModal({
  open,
  onClose,
  children,
  panelClassName = "",
  closeOnOverlay = true,
  ariaLabelledby,
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="admin-modal-overlay"
      onClick={closeOnOverlay ? onClose : undefined}
      role="presentation"
    >
      <div
        className={`admin-modal-panel ${panelClassName}`.trim()}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={ariaLabelledby}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}