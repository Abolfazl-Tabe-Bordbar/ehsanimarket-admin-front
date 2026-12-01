"use client";

import Loader from "@/components/modules/Loader";
import { ACTIVITY_ACTION_LABELS } from "@/funcs/adminActivityLogs";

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

  const metaKeys =
    log?.meta && typeof log.meta === "object" ? Object.keys(log.meta).filter((k) => log.meta[k] != null) : [];

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/40" role="dialog">
      <div className="admin-card w-full max-w-lg max-h-[90vh] overflow-hidden flex flex-col shadow-xl">
        <div className="flex items-center justify-between gap-3 p-4 border-b border-gray-100">
          <h3 className="text-base font-bold text-[#253c8a]">جزئیات رویداد</h3>
          <button type="button" className="admin-btn-secondary text-sm py-1.5 px-3" onClick={onClose}>
            بستن
          </button>
        </div>

        <div className="p-4 overflow-y-auto relative min-h-[120px]">
          {loading && <Loader />}
          {!loading && log ? (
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
              {log.method || log.path ? (
                <DetailRow label="درخواست">
                  {[log.method, log.path].filter(Boolean).join(" ")}
                </DetailRow>
              ) : null}
              {log.ip ? <DetailRow label="IP">{log.ip}</DetailRow> : null}
              {metaKeys.length > 0 ? (
                <DetailRow label="اطلاعات تکمیلی">
                  <ul className="space-y-1 text-xs font-mono bg-gray-50 rounded-lg p-3 border border-gray-100">
                    {metaKeys.map((key) => (
                      <li key={key}>
                        <span className="text-gray-500">{key}: </span>
                        <span>{typeof log.meta[key] === "object" ? JSON.stringify(log.meta[key]) : String(log.meta[key])}</span>
                      </li>
                    ))}
                  </ul>
                </DetailRow>
              ) : null}
            </dl>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default ActivityLogDetailModal;