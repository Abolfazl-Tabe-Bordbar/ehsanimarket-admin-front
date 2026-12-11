"use client";

import { useCallback, useEffect, useState } from "react";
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

function formatWhen(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("fa-IR");
}

function WebhookLogSection({ logs, webhookUrl, onRefresh }) {
  return (
    <section className="space-y-3 border-t border-gray-100 pt-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-bold text-[#253c8a]">درخواست‌های وب‌هوک</h3>
        <button type="button" className="admin-btn-secondary mr-auto" onClick={onRefresh}>
          به‌روزرسانی
        </button>
      </div>
      <p className="text-xs leading-6 text-gray-600">
        هر درخواستی که Cod24 به این آدرس بفرستد اینجا می‌ماند (حداکثر ۱۰۰ مورد آخر).
        {webhookUrl ? (
          <>
            {" "}
            آدرس ثبت در پنل Cod24: <span dir="ltr" className="font-mono text-[11px]">{webhookUrl}</span>
          </>
        ) : null}
      </p>
      {logs.length ? (
        <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-[11px] text-gray-600">
              <tr>
                <th className="px-3 py-2 text-right font-bold">زمان</th>
                <th className="px-3 py-2 text-right font-bold">نتیجه</th>
                <th className="px-3 py-2 text-right font-bold">سفارش</th>
                <th className="px-3 py-2 text-right font-bold">serial</th>
                <th className="px-3 py-2 text-right font-bold">وضعیت</th>
                <th className="px-3 py-2 text-right font-bold">بارکد</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logs.map((log) => (
                <tr key={log.id} className="align-top">
                  <td className="px-3 py-2 whitespace-nowrap text-xs text-gray-700">{formatWhen(log.created_at)}</td>
                  <td className="px-3 py-2 text-xs">{NOTE_LABELS[log.note] || log.note || "—"}</td>
                  <td className="px-3 py-2 text-xs" dir="ltr">
                    {log.order_id ? `#${log.order_id}` : log.shop_order_id || "—"}
                  </td>
                  <td className="px-3 py-2 text-xs" dir="ltr">{log.serial || "—"}</td>
                  <td className="px-3 py-2 text-xs">
                    {log.status_title || "—"}
                    {log.status_code ? <span className="text-gray-400"> ({log.status_code})</span> : null}
                  </td>
                  <td className="px-3 py-2 text-xs" dir="ltr">
                    <div>{log.barcode || "—"}</div>
                    {log.body ? (
                      <details className="mt-1">
                        <summary className="cursor-pointer text-[11px] text-violet-800">بدنه درخواست</summary>
                        <pre className="mt-1 max-w-xs overflow-x-auto whitespace-pre-wrap break-all text-[10px] leading-5 text-gray-600" dir="ltr">
                          {log.body}
                        </pre>
                      </details>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-gray-200 px-3 py-6 text-center text-xs text-gray-500">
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