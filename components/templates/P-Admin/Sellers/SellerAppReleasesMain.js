"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import AndroidOutlinedIcon from "@mui/icons-material/AndroidOutlined";
import DesktopWindowsOutlinedIcon from "@mui/icons-material/DesktopWindowsOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import {
  activateSellerAppRelease,
  createSellerAppRelease,
  deleteSellerAppRelease,
  getSellerAppReleases,
  sellerAppDownloadHref,
} from "@/funcs/sellerAppReleases";

const PLATFORMS = [
  { id: "android", label: "اندروید", icon: AndroidOutlinedIcon },
  { id: "windows", label: "ویندوز", icon: DesktopWindowsOutlinedIcon },
];

const fa = (n) => Number(n || 0).toLocaleString("fa-IR");
const faId = (n) => Number(n || 0).toLocaleString("fa-IR", { useGrouping: false });

function formatBytes(bytes) {
  const b = Number(bytes || 0);
  if (b < 1024) return `${fa(b)} بایت`;
  if (b < 1024 * 1024) return `${fa(Math.round(b / 1024))} کیلوبایت`;
  return `${fa((b / (1024 * 1024)).toFixed(1))} مگابایت`;
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("fa-IR", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

const EMPTY_FORM = { platform: "android", version_name: "", version_code: "", release_notes: "", package: null };

export default function SellerAppReleasesMain() {
  const [tab, setTab] = useState("android");
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setRows(null);
    const res = await getSellerAppReleases();
    setRows(res?.status ? res.data || [] : []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => (rows || []).filter((r) => r.platform === tab), [rows, tab]);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.package) {
      Swal.fire({ icon: "warning", title: "فایل نصب را انتخاب کنید" });
      return;
    }
    const code = parseInt(form.version_code, 10);
    if (!form.version_name.trim() || !Number.isFinite(code) || code < 1) {
      Swal.fire({ icon: "warning", title: "نام نسخه و کد/build را درست وارد کنید" });
      return;
    }

    const ok = await Swal.fire({
      icon: "question",
      title: "انتشار نسخهٔ جدید",
      text: "با ثبت، این نسخه به‌عنوان نسخهٔ فعال همان پلتفرم تنظیم می‌شود.",
      showCancelButton: true,
      confirmButtonText: "ثبت",
      cancelButtonText: "انصراف",
    });
    if (!ok.isConfirmed) return;

    setSubmitting(true);
    const res = await createSellerAppRelease({ ...form, platform: tab, version_code: code });
    setSubmitting(false);
    if (res?.status) {
      setForm({ ...EMPTY_FORM, platform: tab });
      load();
    }
  };

  const onActivate = async (row) => {
    const ok = await Swal.fire({
      icon: "question",
      title: "فعال‌سازی این نسخه؟",
      text: `${row.version_name} (${faId(row.version_code)})`,
      showCancelButton: true,
      confirmButtonText: "فعال کن",
      cancelButtonText: "انصراف",
    });
    if (!ok.isConfirmed) return;
    const res = await activateSellerAppRelease(row.id);
    if (res?.status) load();
  };

  const onDelete = async (row) => {
    const ok = await Swal.fire({
      icon: "warning",
      title: "حذف این نسخه؟",
      text: "فایل از سرور هم حذف می‌شود.",
      showCancelButton: true,
      confirmButtonText: "حذف",
      cancelButtonText: "انصراف",
      confirmButtonColor: "#dc2626",
    });
    if (!ok.isConfirmed) return;
    const res = await deleteSellerAppRelease(row.id);
    if (res?.status) load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {PLATFORMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id);
              setForm((f) => ({ ...f, platform: id, package: null }));
            }}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition ${
              tab === id ? "border-brand-purple bg-brand-purple/10 text-brand-purple" : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
            }`}
          >
            <Icon sx={{ fontSize: 20 }} />
            {label}
          </button>
        ))}
      </div>

      <div className="admin-card">
        <h3 className="mb-1 text-base font-semibold text-brand-navy">آپلود نسخهٔ جدید ({PLATFORMS.find((p) => p.id === tab)?.label})</h3>
        <p className="mb-5 text-xs text-gray-500">
          اندروید: فایل apk — ویندوز: exe، msi یا zip. کد نسخه (version code / build) باید از نسخهٔ قبلی بزرگ‌تر باشد تا اپ آپدیت را تشخیص دهد.
        </p>
        <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm text-gray-600">نام نسخه (مثلاً 1.2.0)</label>
            <input
              className="admin-input w-full"
              value={form.version_name}
              onChange={(e) => setForm({ ...form, version_name: e.target.value })}
              placeholder="1.0.0"
              maxLength={32}
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-gray-600">کد نسخه / build number</label>
            <input
              className="admin-input w-full"
              type="number"
              min={1}
              value={form.version_code}
              onChange={(e) => setForm({ ...form, version_code: e.target.value })}
              placeholder="1"
              required
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-sm text-gray-600">یادداشت انتشار (اختیاری)</label>
            <textarea
              className="admin-input w-full min-h-[88px]"
              value={form.release_notes}
              onChange={(e) => setForm({ ...form, release_notes: e.target.value })}
              placeholder="تغییرات این نسخه..."
            />
          </div>
          <div className="md:col-span-2">
            <label className="mb-1.5 block text-sm text-gray-600">فایل نصب</label>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50/80 px-4 py-8 hover:border-brand-purple/50">
              <CloudUploadOutlinedIcon sx={{ fontSize: 32, color: "#8A48C2" }} />
              <span className="text-sm text-gray-600">{form.package ? form.package.name : "کلیک کنید یا فایل را بکشید"}</span>
              <input
                type="file"
                className="hidden"
                accept={tab === "android" ? ".apk" : ".exe,.msi,.zip"}
                onChange={(e) => setForm({ ...form, package: e.target.files?.[0] || null })}
              />
            </label>
          </div>
          <div className="md:col-span-2">
            <button type="submit" className="admin-btn-primary inline-flex items-center gap-2" disabled={submitting}>
              {submitting ? "در حال آپلود..." : "ثبت و فعال‌سازی نسخه"}
            </button>
          </div>
        </form>
      </div>

      <div className="admin-card !p-0 overflow-hidden">
        <div className="border-b border-gray-100 p-5">
          <h3 className="text-base font-semibold text-brand-navy">تاریخچه نسخه‌ها</h3>
          <p className="mt-0.5 text-xs text-gray-500">نسخهٔ فعال همان است که اپ هنگام بررسی آپدیت دریافت می‌کند.</p>
        </div>
        {rows === null ? (
          <p className="p-10 text-center text-sm text-gray-400">در حال بارگذاری...</p>
        ) : !filtered.length ? (
          <p className="p-10 text-center text-sm text-gray-400">هنوز نسخه‌ای برای این پلتفرم ثبت نشده است</p>
        ) : (
          <div className="admin-table-wrap border-0 rounded-none shadow-none">
            <table className="admin-table !min-w-[720px]">
              <thead>
                <tr>
                  <th>نسخه</th>
                  <th>کد</th>
                  <th>حجم</th>
                  <th>وضعیت</th>
                  <th>تاریخ</th>
                  <th className="text-left">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td className="font-medium text-brand-navy">{row.version_name}</td>
                    <td>{faId(row.version_code)}</td>
                    <td>{formatBytes(row.file_size)}</td>
                    <td>
                      {row.is_active ? (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
                          <CheckCircleOutlineIcon sx={{ fontSize: 14 }} /> فعال
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">غیرفعال</span>
                      )}
                    </td>
                    <td className="text-xs text-gray-500">{formatDate(row.createdAt)}</td>
                    <td>
                      <div className="flex flex-wrap items-center justify-end gap-1">
                        <a
                          href={sellerAppDownloadHref(row.download_url)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                          title="دانلود"
                        >
                          <DownloadOutlinedIcon sx={{ fontSize: 18 }} />
                        </a>
                        {!row.is_active && (
                          <button
                            type="button"
                            className="inline-flex h-8 items-center rounded-lg border border-gray-200 bg-white px-2 text-xs text-gray-600 hover:bg-gray-50"
                            onClick={() => onActivate(row)}
                          >
                            فعال‌سازی
                          </button>
                        )}
                        <button
                          type="button"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-100 bg-white text-red-600 hover:bg-red-50"
                          title="حذف"
                          onClick={() => onDelete(row)}
                        >
                          <DeleteOutlineOutlinedIcon sx={{ fontSize: 18 }} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}