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
import SnappboxTestModal from "./SnappboxTestModal";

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

function carrierTypesFromRecord(r) {
  if (Array.isArray(r?.carrierTypes) && r.carrierTypes.length) {
    return r.carrierTypes.map((t) => String(t));
  }
  const legacy =
    r?.carrierType != null && r.carrierType !== ""
      ? String(r.carrierType)
      : inferCarrierFromServiceText(r?.service);
  return legacy ? [legacy] : [];
}

function serviceLabelFromCarrierValues(values, carrierOptions) {
  const labels = values
    .map((v) => carrierOptions.find((o) => String(o.value) === String(v))?.label)
    .filter(Boolean);
  return labels.join("، ");
}

function emptyRow() {
  return {
    serial: "",
    label: "",
    address: "",
    service: "",
    carrierTypes: [],
    latitude: "",
    longitude: "",
  };
}

function fieldClass(hasError) {
  return [
    "w-full rounded-lg border px-3 py-2 text-sm outline-none transition",
    hasError
      ? "border-amber-300 bg-amber-50/40 focus:border-amber-400 focus:ring-2 focus:ring-amber-100"
      : "border-gray-200 bg-white focus:border-violet-300 focus:ring-2 focus:ring-violet-100",
  ].join(" ");
}

function Cod24OriginAddressCard({ index, row, carrierOptions, onUpdate, onToggleCarrier, onRemove }) {
  const selectedCount = row.carrierTypes?.length || 0;
  const servicesOk = selectedCount > 0;

  return (
    <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      <header className="flex flex-wrap items-center gap-2 border-b border-gray-100 bg-gray-50/80 px-4 py-2.5">
        <span className="text-xs font-bold text-[#253c8a]">
          آدرس مبدا {index + 1}
          {row.serial ? (
            <span className="mr-2 font-normal text-gray-500" dir="ltr">
              #{row.serial}
            </span>
          ) : null}
        </span>
        {!servicesOk ? (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200">
            سرویس انتخاب نشده
          </span>
        ) : (
          <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-900 ring-1 ring-violet-200">
            {selectedCount.toLocaleString("fa-IR")} سرویس فعال
          </span>
        )}
        <button
          type="button"
          className="mr-auto rounded-lg px-2 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50"
          onClick={() => onRemove(index)}
        >
          حذف ردیف
        </button>
      </header>

      <div className="space-y-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[8.5rem_1fr]">
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-gray-600">شناسه API</span>
            <input
              type="number"
              dir="ltr"
              className={fieldClass(false)}
              placeholder="14290"
              value={row.serial}
              onChange={(e) => onUpdate(index, "serial", e.target.value)}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-gray-600">عنوان نمایشی</span>
            <input
              type="text"
              className={fieldClass(false)}
              placeholder="انبار بوشهر"
              value={row.label}
              onChange={(e) => onUpdate(index, "label", e.target.value)}
            />
          </label>
          <label className="block space-y-1 sm:col-span-2 lg:col-span-2">
            <span className="text-[11px] font-bold text-gray-600">آدرس (از پنل Cod24)</span>
            <input
              type="text"
              className={fieldClass(false)}
              placeholder="خیابان …"
              value={row.address}
              onChange={(e) => onUpdate(index, "address", e.target.value)}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-gray-600">عرض جغرافیایی مبدا (اسنپ‌باکس)</span>
            <input
              type="text"
              dir="ltr"
              className={fieldClass(false)}
              placeholder="28.9642"
              value={row.latitude}
              onChange={(e) => onUpdate(index, "latitude", e.target.value)}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-gray-600">طول جغرافیایی مبدا (اسنپ‌باکس)</span>
            <input
              type="text"
              dir="ltr"
              className={fieldClass(false)}
              placeholder="50.8342"
              value={row.longitude}
              onChange={(e) => onUpdate(index, "longitude", e.target.value)}
            />
          </label>
        </div>

        <div className="rounded-xl border border-violet-100 bg-violet-50/30 p-3">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-gray-700">سرویس‌های مجاز این شناسه</span>
            <span className="text-[10px] text-gray-500">روی هر سرویس بزنید تا فعال/غیرفعال شود</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {carrierOptions.map((o) => {
              const checked = (row.carrierTypes || []).includes(String(o.value));
              return (
                <button
                  key={o.value}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => onToggleCarrier(index, o.value)}
                  className={[
                    "rounded-full border px-3 py-1.5 text-[11px] font-bold transition",
                    checked
                      ? "border-violet-300 bg-violet-600 text-white shadow-sm shadow-violet-200"
                      : "border-gray-200 bg-white text-gray-600 hover:border-violet-200 hover:bg-violet-50",
                  ].join(" ")}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function Cod24SettingsClient() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [logs, setLogs] = useState([]);
  const [rows, setRows] = useState([]);
  const [carrierOptions, setCarrierOptions] = useState(FALLBACK_CARRIERS);
  const [snappTestOpen, setSnappTestOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [statusRes, configRes, logsRes, carriersRes] = await Promise.all([
      getCod24Status(),
      getCod24ShopAddressesConfig(),
      getCod24WebhookLogs(),
      getCod24Carriers(),
    ]);
    const carriers =
      carriersRes?.status && Array.isArray(carriersRes.data) && carriersRes.data.length
        ? carriersRes.data
        : Array.isArray(statusRes?.body?.carriers) && statusRes.body.carriers.length
          ? statusRes.body.carriers
          : FALLBACK_CARRIERS;
    setCarrierOptions(carriers);
    setConfigured(Boolean(statusRes?.body?.configured));
    setWebhookUrl(statusRes?.body?.webhook_public_url || "");
    const list = Array.isArray(configRes?.data) ? configRes.data : [];
    setRows(
      list.length
        ? list.map((r) => {
            const carrierTypes = carrierTypesFromRecord(r);
            return {
              serial: String(r.serial),
              label: String(r.label || ""),
              address: String(r.address || ""),
              latitude: String(r.latitude || ""),
              longitude: String(r.longitude || ""),
              service:
                String(r.service || "").trim() ||
                serviceLabelFromCarrierValues(carrierTypes, carriers),
              carrierTypes,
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

  const toggleRowCarrier = (index, carrierValue) => {
    const id = String(carrierValue);
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== index) return row;
        const set = new Set(row.carrierTypes || []);
        if (set.has(id)) set.delete(id);
        else set.add(id);
        const carrierTypes = [...set].sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
        return {
          ...row,
          carrierTypes,
          service: serviceLabelFromCarrierValues(carrierTypes, carrierOptions),
        };
      })
    );
  };

  const addRow = () => setRows((prev) => [...prev, emptyRow()]);

  const removeRow = (index) => {
    setRows((prev) => (prev.length <= 1 ? [emptyRow()] : prev.filter((_, i) => i !== index)));
  };

  const saveAll = async () => {
    const addresses = rows
      .map((r) => {
        const carrierTypes = (r.carrierTypes || [])
          .map((v) => parseInt(String(v).trim(), 10))
          .filter((n) => Number.isFinite(n) && n > 0);
        const uniqueTypes = [...new Set(carrierTypes)].sort((a, b) => a - b);
        return {
          serial: parseInt(String(r.serial).trim(), 10),
          label: String(r.label || "").trim(),
          address: String(r.address || "").trim(),
          latitude: String(r.latitude || "").trim(),
          longitude: String(r.longitude || "").trim(),
          carrierTypes: uniqueTypes,
          carrierType: uniqueTypes[0] ?? null,
          service: (serviceLabelFromCarrierValues(
            uniqueTypes.map(String),
            carrierOptions
          ) ||
            String(r.service || "").trim()).slice(0, 80),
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

    if (addresses.some((a) => !a.carrierTypes?.length)) {
      Swal.fire({
        icon: "warning",
        title: "حداقل یک سرویس (حامل) برای هر آدرس انتخاب کنید",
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
        carrierTypes: carrierTypesFromRecord(r),
      }))
    );
    Swal.fire({ icon: "success", title: "ذخیره شد", timer: 1800, showConfirmButton: false });
  };

  return (
    <div className="admin-section space-y-4">
      {(loading || saving) && <Loader />}

      <CardHeader configured={configured} onTestSnapp={() => setSnappTestOpen(true)} />
      <SnappboxTestModal open={snappTestOpen} onClose={() => setSnappTestOpen(false)} />

      <p className="text-xs leading-6 text-gray-600">
        در این قسمت اطلاعات باید از پنل Cod24 درج شود. اگر یک آدرس API چند سرویس دارد، همه را تیک بزنید.
      </p>

      <div className="space-y-3">
        {rows.map((row, index) => (
          <Cod24OriginAddressCard
            key={index}
            index={index}
            row={row}
            carrierOptions={carrierOptions}
            onUpdate={updateRow}
            onToggleCarrier={toggleRowCarrier}
            onRemove={removeRow}
          />
        ))}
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
            <table className="w-full min-w-[44rem] text-sm">
              <thead className="sticky top-0 z-[1] bg-gray-50 text-[11px] text-gray-600 shadow-[0_1px_0_#e5e7eb]">
                <tr>
                  <th className="px-3 py-2.5 text-right font-bold">زمان</th>
                  <th className="px-3 py-2.5 text-right font-bold">نتیجه</th>
                  <th className="px-3 py-2.5 text-right font-bold">سفارش</th>
                  <th className="px-3 py-2.5 text-right font-bold">serial</th>
                  <th className="px-3 py-2.5 text-right font-bold">وضعیت</th>
                  <th className="px-3 py-2.5 text-right font-bold">بارکد</th>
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
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-3 py-10 text-center text-xs text-gray-500">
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

function CardHeader({ configured, onTestSnapp }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-3">
      <LocalShippingOutlinedIcon sx={{ fontSize: 22, color: "#5b21b6" }} />
      <h2 className="text-base font-bold text-[#253c8a]">Cod24 — آدرس‌های مبدا</h2>
      {configured ? (
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
          API متصل
        </span>
      ) : (
        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
          COD24_USERNAME / PASSWORD روی سرور را چک کنید
        </span>
      )}
      <button type="button" className="admin-btn-secondary mr-auto" onClick={onTestSnapp}>
        تست اسنپ باکس
      </button>
    </div>
  );
}