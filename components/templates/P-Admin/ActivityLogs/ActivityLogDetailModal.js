"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import CircularProgress from "@mui/material/CircularProgress";

function formatDateTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("fa-IR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function DetailRow({ label, children }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-3 py-2 border-b border-gray-100 last:border-0">
      <dt className="text-gray-500 text-sm">{label}</dt>
      <dd className="sm:col-span-2 text-sm text-gray-800 break-words">{children}</dd>
    </div>
  );
}

function ActivityLogDetailModal({ log, loading, onClose, actionLabel }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-brand-navy/50 p-4 overscroll-none"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="admin-card w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 p-4 border-b border-gray-100">
          <h3 className="text-base font-bold text-[#253c8a]">جزئیات رویداد</h3>
          <button type="button" className="admin-btn-secondary text-sm py-1.5 px-3" onClick={onClose}>
            بستن
          </button>
        </div>

        <div className="p-4 overflow-y-auto min-h-[120px]">
          {loading ? (
            <div className="flex justify-center py-10">
              <CircularProgress sx={{ color: "#CA8549" }} size={36} />
            </div>
          ) : log ? (
            <dl>
              <DetailRow label="زمان">{formatDateTime(log.at)}</DetailRow>
              <DetailRow label="ادمین">{log.admin_name || "—"}</DetailRow>
              <DetailRow label="نوع فعالیت">{actionLabel(log.action)}</DetailRow>
              <DetailRow label="شرح">{log.summary || "—"}</DetailRow>
              {log.entity ? (
                <DetailRow label="موجودیت">
                  {log.entity}
                  {log.entity_id != null ? ` #${log.entity_id}` : ""}
                </DetailRow>
              ) : null}
              {log.ip ? <DetailRow label="IP">{log.ip}</DetailRow> : null}
            </dl>
          ) : null}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default ActivityLogDetailModal;