"use client";

import { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import Loader from "@/components/modules/Loader";
import {
  getCod24ShopAddressesConfig,
  getCod24Status,
  saveCod24ShopAddresses,
} from "@/funcs/cod24";

function emptyRow() {
  return { serial: "", label: "" };
}

export default function Cod24SettingsClient() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [rows, setRows] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    const [statusRes, configRes] = await Promise.all([getCod24Status(), getCod24ShopAddressesConfig()]);
    setConfigured(Boolean(statusRes?.body?.configured));
    const list = Array.isArray(configRes?.data) ? configRes.data : [];
    setRows(list.length ? list.map((r) => ({ serial: String(r.serial), label: String(r.label || "") })) : [emptyRow()]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateRow = (index, field, value) => {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  };

  const addRow = () => setRows((prev) => [...prev, emptyRow()]);

  const removeRow = (index) => {
    setRows((prev) => (prev.length <= 1 ? [emptyRow()] : prev.filter((_, i) => i !== index)));
  };

  const saveAll = async () => {
    const addresses = rows
      .map((r) => ({
        serial: parseInt(String(r.serial).trim(), 10),
        label: String(r.label || "").trim(),
      }))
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

    setRows(res.data.map((r) => ({ serial: String(r.serial), label: String(r.label || "") })));
    Swal.fire({ icon: "success", title: "ذخیره شد", timer: 1800, showConfirmButton: false });
  };

  return (
    <div className="admin-section space-y-4">
      {(loading || saving) && <Loader />}

      <CardHeader configured={configured} />

      <p className="text-xs leading-6 text-gray-600">
        از پنل Cod24 برای هر آدرس مبدا (پست، تیپاکس، …) ستون <strong>«شناسه آدرس (API)»</strong> را بردارید —
        نه serial فروشگاه در getInfo. اگر حامل «پست» است، آدرس مبدا باید در Cod24 برای پست فعال باشد. هنگام ثبت
        سفارش از همین لیست انتخاب کنید.
      </p>

      <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-[11px] text-gray-600">
            <tr>
              <th className="px-3 py-2 text-right font-bold">شناسه API (serial)</th>
              <th className="px-3 py-2 text-right font-bold">عنوان نمایشی</th>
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
                    placeholder="تیپاکس — انبار اصلی"
                    value={row.label}
                    onChange={(e) => updateRow(index, "label", e.target.value)}
                  />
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
    </div>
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