"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import Loader from "@/components/modules/Loader";
import {
  getCod24Carriers,
  getCod24ShopAddressesConfig,
  getCod24Status,
  getCod24WebhookLogs,
  saveCod24ShopAddresses,
} from "@/funcs/cod24";

const FALLBACK_CARRIERS = [
  { value: 1, label: "پست جمهوری اسلامی" },
  { value: 2, label: "تیپاکس" },
  { value: 3, label: "چاپار" },
  { value: 4, label: "باکسیت" },
  { value: 5, label: "اسنپ‌باکس" },
  { value: 6, label: "الوپیک" },
  { value: 7, label: "دکاپست" },
  { value: 8, label: "دیجی‌اکسپرس" },
];

function inferCarrierFromServiceText(text) {
  const t = String(text || "").toLowerCase();
  if (/پست|post/i.test(t)) return "1";
  if (/تیپاکس|tipax/i.test(t)) return "2";
  if (/چاپار|chapar/i.test(t)) return "3";
  if (/باکسیت|boxit/i.test(t)) return "4";
  if (/اسنپ|snapp/i.test(t)) return "5";
  if (/الوپیک|alopeyk/i.test(t)) return "6";
  if (/دکاپست|dekapost/i.test(t)) return "7";
  if (/دیجی|digikala/i.test(t)) return "8";
  return "";
}

function emptyRow() {
  return { serial: "", label: "", address: "", service: "", carrierType: "" };
}

export default function Cod24SettingsClient() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [logs, setLogs] = useState([]);
  const [rows, setRows] = useState([]);
  const [carrierOptions, setCarrierOptions] = useState(FALLBACK_CARRIERS);

  const load = useCallback(async () => {
    setLoading(true);
    const [statusRes, configRes, logsRes, carriersRes] = await Promise.all([
      getCod24Status(),
      getCod24ShopAddressesConfig(),
      getCod24WebhookLogs(),
      getCod24Carriers(),
    ]);
    if (carriersRes?.status && Array.isArray(carriersRes.data) && carriersRes.data.length) {
      setCarrierOptions(carriersRes.data);
    } else if (Array.isArray(statusRes?.body?.carriers) && statusRes.body.carriers.length) {
      setCarrierOptions(statusRes.body.carriers);
    }
    setConfigured(Boolean(statusRes?.body?.configured));
    setWebhookUrl(statusRes?.body?.webhook_public_url || "");
    const list = Array.isArray(configRes?.data) ? configRes.data : [];
    setRows(
      list.length
        ? list.map((r) => {
            const carrierType =
              r.carrierType != null && r.carrierType !== ""
                ? String(r.carrierType)
                : inferCarrierFromServiceText(r.service);
            return {
              serial: String(r.serial),
              label: String(r.label || ""),
              address: String(r.address || ""),
              service: String(r.service || ""),
              carrierType,
            };
          })
        : [emptyRow()]
    );
    setLogs(Array.isArray(logsRes?.data) ? logsRes.data : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateRow = (index, field, value) => {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  };

  const updateRowCarrier = (index, carrierValue) => {
    const hit = carrierOptions.find((o) => String(o.value) === String(carrierValue));
    setRows((prev) =>
      prev.map((row, i) =>
        i === index
          ? {
              ...row,
              carrierType: String(carrierValue),
              service: hit?.label || row.service,
            }
          : row
      )
    );
  };

  const addRow = () => setRows((prev) => [...prev, emptyRow()]);

  const removeRow = (index) => {
    setRows((prev) => (prev.length <= 1 ? [emptyRow()] : prev.filter((_, i) => i !== index)));
  };

  const saveAll = async () => {
    const addresses = rows
      .map((r) => {
        const carrierType = parseInt(String(r.carrierType).trim(), 10);
        const hit = carrierOptions.find((o) => o.value === carrierType);
        return {
          serial: parseInt(String(r.serial).trim(), 10),
          label: String(r.label || "").trim(),
          address: String(r.address || "").trim(),
          carrierType: Number.isFinite(carrierType) ? carrierType : null,
          service: (hit?.label || String(r.service || "").trim()).slice(0, 80),
        };
      })
      .filter((r) => Number.isFinite(r.serial) && r.serial > 0 && r.label);

    if (!addresses.length) {
      Swal.fire({
        icon: "warning",
        title: "حداقل یک آدرس معتبر وارد کنید",
        text: "شناسه API و عنوان هر آدرس مبدا الزامی است.",
        confirmButtonText: "متوجه شدم",
      });
      return;
    }

    if (addresses.some((a) => !a.carrierType)) {
      Swal.fire({
        icon: "warning",
        title: "سرویس (حامل) هر آدرس را انتخاب کنید",
        confirmButtonText: "متوجه شدم",
      });
      return;
    }

    const bySerial = new Map();
    for (const a of addresses) {
      if (bySerial.has(a.serial)) {
        Swal.fire({ icon: "error", title: "شناسه تکراری", text: `serial ${a.serial} دو بار وارد شده است.` });
        return;
      }
      bySerial.set(a.serial, a);
    }

    setSaving(true);
    const res = await saveCod24ShopAddresses([...bySerial.values()]);
    setSaving(false);
    if (!res?.status) return;

    setRows(
      res.data.map((r) => ({
        serial: String(r.serial),
        label: String(r.label || ""),
        address: String(r.address || ""),
        service: String(r.service || ""),
        carrierType: r.carrierType != null ? String(r.carrierType) : "",
      }))
    );
    Swal.fire({ icon: "success", title: "ذخیره شد", timer: 1800, showConfirmButton: false });
  };

  return (
    <div className="admin-section space-y-4">
      {(loading || saving) && <Loader />}

      <CardHeader configured={configured} />

      <p className="text-xs leading-6 text-gray-600">
        در این قسمت اطلاعات باید از پنل Cod24 درج شود.
      </p>

      <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-[11px] text-gray-600">
            <tr>
              <th className="px-3 py-2 text-right font-bold">شناسه API (serial)</th>
              <th className="px-3 py-2 text-right font-bold">عنوان نمایشی</th>
              <th className="px-3 py-2 text-right font-bold">آدرس</th>
              <th className="px-3 py-2 text-right font-bold">سرویس</th>
              <th className="px-3 py-2 w-20" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((row, index) => (
              <tr key={index}>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    dir="ltr"
                    className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                    placeholder="14290"
                    value={row.serial}
                    onChange={(e) => updateRow(index, "serial", e.target.value)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="text"
                    className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                    placeholder="انبار بوشهر"
                    value={row.label}
                    onChange={(e) => updateRow(index, "label", e.target.value)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="text"
                    className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                    placeholder="خیابان …"
                    value={row.address}
                    onChange={(e) => updateRow(index, "address", e.target.value)}
                  />
                </td>
                <td className="px-3 py-2">
                  <select
                    className="w-full min-w-[10rem] rounded-lg border border-gray-200 px-2 py-1.5 text-sm bg-white"
                    value={row.carrierType}
                    onChange={(e) => updateRowCarrier(index, e.target.value)}
                  >
                    <option value="">سرویس را انتخاب کنید</option>
                    {carrierOptions.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2 text-center">
                  <button
                    type="button"
                    className="text-[11px] text-red-600 hover:underline"
                    onClick={() => removeRow(index)}
                  >
                    حذف
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2 justify-end">
        <button type="button" className="admin-btn-secondary" onClick={addRow}>
          افزودن ردیف
        </button>
        <button type="button" className="admin-btn-primary" onClick={saveAll} disabled={saving}>
          ذخیره آدرس‌های مبدا
        </button>
      </div>

      <WebhookLogSection logs={logs} webhookUrl={webhookUrl} onRefresh={load} />
    </div>
  );
}

const NOTE_LABELS = {
  applied: "روی سفارش اعمال شد",
  no_order: "سفارش مطابق پیدا نشد",
  verify: "بررسی اتصال",
  empty: "بدنه خالی",
  error: "خطا هنگام پردازش",
};

const NOTE_BADGE_CLASS = {
  applied: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  no_order: "bg-amber-50 text-amber-900 ring-amber-200",
  verify: "bg-sky-50 text-sky-900 ring-sky-200",
  empty: "bg-gray-100 text-gray-700 ring-gray-200",
  error: "bg-rose-50 text-rose-800 ring-rose-200",
};

const NOTE_FILTER_OPTIONS = [
  { value: "all", label: "همه نتایج" },
  { value: "applied", label: NOTE_LABELS.applied },
  { value: "no_order", label: NOTE_LABELS.no_order },
  { value: "verify", label: NOTE_LABELS.verify },
  { value: "error", label: NOTE_LABELS.error },
  { value: "empty", label: NOTE_LABELS.empty },
];

const WEBHOOK_LOG_DISPLAY_LIMIT = 1000;

function formatWhen(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("fa-IR");
}

function formatWebhookBody(raw) {
  if (!raw) return "";
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return String(raw);
  }
}

function WebhookNoteBadge({ note }) {
  const label = NOTE_LABELS[note] || note || "—";
  const cls = NOTE_BADGE_CLASS[note] || "bg-violet-50 text-violet-900 ring-violet-200";
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset ${cls}`}>
      {label}
    </span>
  );
}

function WebhookLogSection({ logs, webhookUrl, onRefresh }) {
  const [noteFilter, setNoteFilter] = useState("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((log) => {
      if (noteFilter !== "all" && log.note !== noteFilter) return false;
      if (!q) return true;
      const hay = [
        log.serial,
        log.barcode,
        log.shop_order_id,
        log.order_id,
        log.status_title,
        log.body,
        NOTE_LABELS[log.note],
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [logs, noteFilter, query]);

  const copyWebhookUrl = async () => {
    if (!webhookUrl) return;
    try {
      await navigator.clipboard.writeText(webhookUrl);
      Swal.fire({ icon: "success", title: "آدرس کپی شد", timer: 1200, showConfirmButton: false });
    } catch {
      Swal.fire({ icon: "info", title: "کپی نشد", text: webhookUrl, confirmButtonText: "بستن" });
    }
  };

  return (
    <section className="mt-6 space-y-3 rounded-2xl border border-violet-100 bg-gradient-to-b from-violet-50/60 to-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="text-sm font-bold text-[#253c8a]">درخواست‌های وب‌هوک</h3>
          <p className="text-xs leading-6 text-gray-600">
            تا {WEBHOOK_LOG_DISPLAY_LIMIT.toLocaleString("fa-IR")} درخواست آخر در پایگاه داده نگه داشته می‌شود و
            اینجا نمایش داده می‌شود.
          </p>
        </div>
        <button type="button" className="admin-btn-secondary shrink-0" onClick={onRefresh}>
          به‌روزرسانی
        </button>
      </div>

      {webhookUrl ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-violet-100 bg-white px-3 py-2">
          <span className="text-[11px] font-bold text-gray-600">آدرس ثبت در پنل Cod24</span>
          <code dir="ltr" className="min-w-0 flex-1 truncate text-left text-[11px] text-violet-900">
            {webhookUrl}
          </code>
          <button
            type="button"
            className="rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1 text-[11px] font-bold text-violet-900 hover:bg-violet-100"
            onClick={copyWebhookUrl}
          >
            کپی
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          className="min-w-[12rem] flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
          placeholder="جستجو: serial، بارکد، شماره سفارش…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
          value={noteFilter}
          onChange={(e) => setNoteFilter(e.target.value)}
        >
          {NOTE_FILTER_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <span className="text-[11px] text-gray-500">
          نمایش {filtered.length.toLocaleString("fa-IR")} از {logs.length.toLocaleString("fa-IR")}
        </span>
      </div>

      {logs.length ? (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="max-h-[min(70vh,36rem)] overflow-auto">
            <table className="w-full min-w-[52rem] text-sm">
              <thead className="sticky top-0 z-[1] bg-gray-50 text-[11px] text-gray-600 shadow-[0_1px_0_#e5e7eb]">
                <tr>
                  <th className="px-3 py-2.5 text-right font-bold">زمان</th>
                  <th className="px-3 py-2.5 text-right font-bold">نتیجه</th>
                  <th className="px-3 py-2.5 text-right font-bold">سفارش</th>
                  <th className="px-3 py-2.5 text-right font-bold">serial</th>
                  <th className="px-3 py-2.5 text-right font-bold">وضعیت</th>
                  <th className="px-3 py-2.5 text-right font-bold">بارکد</th>
                  <th className="px-3 py-2.5 text-right font-bold w-28">بدنه</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.length ? (
                  filtered.map((log) => (
                    <tr key={log.id} className="align-top hover:bg-gray-50/80">
                      <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-700">
                        {formatWhen(log.created_at)}
                      </td>
                      <td className="px-3 py-2.5">
                        <WebhookNoteBadge note={log.note} />
                      </td>
                      <td className="px-3 py-2.5 text-xs font-medium text-gray-800" dir="ltr">
                        {log.order_id ? `#${log.order_id}` : log.shop_order_id || "—"}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-700" dir="ltr">
                        {log.serial || "—"}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-700 max-w-[14rem]">
                        <span className="line-clamp-2" title={log.status_title || undefined}>
                          {log.status_title || "—"}
                        </span>
                        {log.status_code ? (
                          <span className="mt-0.5 block text-[10px] text-gray-400" dir="ltr">
                            code: {log.status_code}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-700" dir="ltr">
                        {log.barcode || "—"}
                      </td>
                      <td className="px-3 py-2.5">
                        {log.body ? (
                          <details className="group">
                            <summary className="cursor-pointer list-none text-[11px] font-bold text-violet-800 hover:text-violet-950">
                              <span className="group-open:hidden">نمایش JSON</span>
                              <span className="hidden group-open:inline">بستن</span>
                            </summary>
                            <pre
                              className="mt-2 max-h-48 overflow-auto rounded-lg border border-violet-100 bg-violet-50/40 p-2 text-left text-[10px] leading-5 text-gray-700 whitespace-pre-wrap break-all dir-ltr"
                            >
                              {formatWebhookBody(log.body)}
                            </pre>
                          </details>
                        ) : (
                          <span className="text-[11px] text-gray-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-3 py-10 text-center text-xs text-gray-500">
                      با فیلتر فعلی موردی نیست.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-gray-200 bg-white px-3 py-8 text-center text-xs text-gray-500">
          هنوز درخواستی از Cod24 نرسیده است.
        </p>
      )}
    </section>
  );
}

function CardHeader({ configured }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-3">
      <LocalShippingOutlinedIcon sx={{ fontSize: 22, color: "#5b21b6" }} />
      <h2 className="text-base font-bold text-[#253c8a]">Cod24 — آدرس‌های مبدا</h2>
      {configured ? (
        <span className="mr-auto rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
          API متصل
        </span>
      ) : (
        <span className="mr-auto rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
          COD24_USERNAME / PASSWORD روی سرور را چک کنید
        </span>
      )}
    </div>
  );
}