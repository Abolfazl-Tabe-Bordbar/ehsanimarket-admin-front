"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Loader from "@/components/modules/Loader";
import getAdmins from "@/funcs/getAdmins";
import getCookie from "@/funcs/cookies/getCookie";
import {
  ACTIVITY_ACTION_LABELS,
  getAdminActivityLogDetail,
  getAdminActivityLogs,
  getAdminActivitySummary,
} from "@/funcs/adminActivityLogs";
import PersianDateField from "@/components/templates/P-Admin/Articles/PersianDateField";
import ActivityLogDetailModal from "@/components/templates/P-Admin/ActivityLogs/ActivityLogDetailModal";

function formatDateTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("fa-IR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toTehranIso(date) {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function dateFromTehranIso(iso) {
  if (!iso) return null;
  const d = new Date(`${iso}T12:00:00+03:30`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function defaultToIso() {
  return toTehranIso(new Date());
}

function defaultFromIso(days = 7) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toTehranIso(d);
}

function formatTehranDayKey(iso) {
  const d = dateFromTehranIso(iso);
  if (!d) return iso || "—";
  return d.toLocaleDateString("fa-IR", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

function ActivityLogsClient() {
  const [tab, setTab] = useState("summary");
  const [busy, setBusy] = useState(false);
  const [configError, setConfigError] = useState(null);
  const [from, setFrom] = useState(defaultFromIso(7));
  const [to, setTo] = useState(defaultToIso());
  const [adminId, setAdminId] = useState("");
  const [action, setAction] = useState("");
  const [admins, setAdmins] = useState([]);
  const [rows, setRows] = useState([]);
  const [summaryRows, setSummaryRows] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLog, setDetailLog] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const filters = useMemo(
    () => ({
      from,
      to,
      admin_id: adminId || undefined,
      action: action || undefined,
    }),
    [from, to, adminId, action]
  );

  useEffect(() => {
    const token = getCookie("ramian-pakhsh-admin");
    getAdmins(token).then((res) => {
      const list = res?.body || res?.data || [];
      if (Array.isArray(list)) setAdmins(list);
    });
  }, []);

  const loadSummary = useCallback(async () => {
    setBusy(true);
    setConfigError(null);
    const res = await getAdminActivitySummary(filters);
    setBusy(false);
    if (!res?.status) {
      setConfigError(res?.message || "خطا در دریافت خلاصه");
      setSummaryRows([]);
      return;
    }
    setSummaryRows(res.body || []);
  }, [filters]);

  const loadList = useCallback(
    async (p = 1) => {
      setBusy(true);
      setConfigError(null);
      const res = await getAdminActivityLogs({ ...filters, page: p, limit: 25 });
      setBusy(false);
      if (!res?.status) {
        setConfigError(res?.message || "خطا در دریافت لاگ‌ها");
        setRows([]);
        return;
      }
      setRows(res.body || []);
      setPage(res.pagination?.page || p);
      setPages(res.pagination?.pages || 1);
    },
    [filters]
  );

  const applyFilters = () => {
    if (tab === "summary") loadSummary();
    else loadList(1);
  };

  useEffect(() => {
    if (tab === "summary") loadSummary();
    else loadList(1);
  }, [tab, loadSummary, loadList]);

  const actionLabel = (key) => ACTIVITY_ACTION_LABELS[key] || key;

  const openSummaryDetails = async (row) => {
    const day = row.tehran_date;
    setFrom(day);
    setTo(day);
    setAdminId(String(row.admin_id));
    setAction(row.action);
    setTab("detail");
    setBusy(true);
    setConfigError(null);
    const res = await getAdminActivityLogs({
      from: day,
      to: day,
      tehran_date: day,
      admin_id: row.admin_id,
      action: row.action,
      page: 1,
      limit: 25,
    });
    setBusy(false);
    if (!res?.status) {
      setConfigError(res?.message || "خطا در دریافت لاگ‌ها");
      setRows([]);
      return;
    }
    setRows(res.body || []);
    setPage(res.pagination?.page || 1);
    setPages(res.pagination?.pages || 1);
  };

  const openEventDetail = async (id) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailLog(null);
    const res = await getAdminActivityLogDetail(id);
    setDetailLoading(false);
    if (!res?.status) {
      setDetailOpen(false);
      setConfigError(res?.message || "خطا در دریافت جزئیات");
      return;
    }
    setDetailLog(res.body);
  };

  const closeEventDetail = () => {
    setDetailOpen(false);
    setDetailLog(null);
    setDetailLoading(false);
  };

  const detailLinkClass =
    "text-[#253c8a] text-xs font-semibold hover:text-[#CA8549] whitespace-nowrap";

  return (
    <section className="admin-section space-y-4">
      {busy && <Loader />}

      <div className="admin-card p-5 space-y-4">
        <div className="flex flex-col lg:flex-row flex-wrap gap-3 items-end">
          <label className="flex flex-col gap-1 text-sm min-w-[180px]">
            <span className="text-gray-600">از تاریخ</span>
            <PersianDateField
              value={dateFromTehranIso(from)}
              onChange={(date) => setFrom(toTehranIso(date))}
              placeholder="انتخاب تاریخ شروع"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm min-w-[180px]">
            <span className="text-gray-600">تا تاریخ</span>
            <PersianDateField
              value={dateFromTehranIso(to)}
              onChange={(date) => setTo(toTehranIso(date))}
              placeholder="انتخاب تاریخ پایان"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm min-w-[160px]">
            <span className="text-gray-600">ادمین</span>
            <select
              className="admin-input"
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
            >
              <option value="">همه</option>
              {admins.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.first_name} {a.last_name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm min-w-[200px]">
            <span className="text-gray-600">نوع فعالیت</span>
            <select
              className="admin-input"
              value={action}
              onChange={(e) => setAction(e.target.value)}
            >
              <option value="">همه</option>
              {Object.entries(ACTIVITY_ACTION_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="admin-btn-primary" onClick={applyFilters}>
            اعمال فیلتر
          </button>
        </div>

        <div className="flex gap-2 border-b border-gray-100 pb-2">
          <button
            type="button"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              tab === "summary" ? "bg-[#253c8a] text-white" : "bg-gray-100 text-gray-700"
            }`}
            onClick={() => setTab("summary")}
          >
            خلاصه روزانه
          </button>
          <button
            type="button"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              tab === "detail" ? "bg-[#253c8a] text-white" : "bg-gray-100 text-gray-700"
            }`}
            onClick={() => setTab("detail")}
          >
            جزئیات رویدادها
          </button>
        </div>

        {configError ? (
          <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
            {configError}
          </p>
        ) : null}
      </div>

      {tab === "summary" ? (
        <div className="admin-card overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3 font-semibold">تاریخ</th>
                <th className="p-3 font-semibold">ادمین</th>
                <th className="p-3 font-semibold">فعالیت</th>
                <th className="p-3 font-semibold">تعداد</th>
                <th className="p-3 font-semibold w-[120px]"> </th>
              </tr>
            </thead>
            <tbody>
              {summaryRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-gray-500">
                    رکوردی یافت نشد
                  </td>
                </tr>
              ) : (
                summaryRows.map((row, idx) => (
                  <tr key={`${row.tehran_date}-${row.admin_id}-${row.action}-${idx}`} className="border-t border-gray-100">
                    <td className="p-3">{formatTehranDayKey(row.tehran_date)}</td>
                    <td className="p-3">{row.admin_name || "—"}</td>
                    <td className="p-3">{actionLabel(row.action)}</td>
                    <td className="p-3 font-semibold text-[#253c8a]">
                      {Number(row.count || 0).toLocaleString("fa-IR")}
                    </td>
                    <td className="p-3 text-left">
                      <button type="button" className={detailLinkClass} onClick={() => openSummaryDetails(row)}>
                        مشاهده جزئیات
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <div className="admin-card overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-3 font-semibold">زمان</th>
                  <th className="p-3 font-semibold">ادمین</th>
                  <th className="p-3 font-semibold">فعالیت</th>
                  <th className="p-3 font-semibold">شرح</th>
                  <th className="p-3 font-semibold w-[120px]"> </th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-gray-500">
                      رکوردی یافت نشد
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.id} className="border-t border-gray-100 align-top">
                      <td className="p-3 whitespace-nowrap">{formatDateTime(row.at)}</td>
                      <td className="p-3 whitespace-nowrap">{row.admin_name || "—"}</td>
                      <td className="p-3 whitespace-nowrap">{actionLabel(row.action)}</td>
                      <td className="p-3 text-gray-700">{row.summary}</td>
                      <td className="p-3 text-left">
                        <button type="button" className={detailLinkClass} onClick={() => openEventDetail(row.id)}>
                          مشاهده جزئیات
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {pages > 1 ? (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                className="admin-btn-secondary"
                disabled={page <= 1 || busy}
                onClick={() => loadList(page - 1)}
              >
                قبلی
              </button>
              <span className="text-sm text-gray-600">
                صفحه {page.toLocaleString("fa-IR")} از {pages.toLocaleString("fa-IR")}
              </span>
              <button
                type="button"
                className="admin-btn-secondary"
                disabled={page >= pages || busy}
                onClick={() => loadList(page + 1)}
              >
                بعدی
              </button>
            </div>
          ) : null}
        </>
      )}

      {detailOpen && (
        <ActivityLogDetailModal
          log={detailLog}
          loading={detailLoading}
          onClose={closeEventDetail}
          actionLabel={actionLabel}
        />
      )}
    </section>
  );
}

export default ActivityLogsClient;