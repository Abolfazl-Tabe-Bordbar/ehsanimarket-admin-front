"use client";

import React, { useEffect, useState } from "react";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import Swal from "sweetalert2";
import {
  getCod24Status,
  getCod24Carriers,
  resolveCod24OrderCity,
  queueOrderOnCod24,
  searchCod24Cities,
  setCod24Carrier,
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

export default function Cod24PurchasePanel({ purchaseInfo, tabStatus, onSuccess }) {
  const [configured, setConfigured] = useState(null);
  const [loading, setLoading] = useState(false);
  const [serial, setSerial] = useState(purchaseInfo?.cod24_serial ? String(purchaseInfo.cod24_serial) : null);
  const [carrierType, setCarrierType] = useState(
    purchaseInfo?.cod24_carrier_type ? String(purchaseInfo.cod24_carrier_type) : "1"
  );
  const [cityQuery, setCityQuery] = useState("");
  const [cityHits, setCityHits] = useState([]);
  const [cityCode, setCityCode] = useState("");
  const [carrierOptions, setCarrierOptions] = useState(FALLBACK_CARRIERS);
  const [cityResolveNote, setCityResolveNote] = useState("");

  const rejectedTab = tabStatus === "not-send";
  const user = purchaseInfo?.user;
  const userPostal = String(user?.post_code ?? "").replace(/\D/g, "");
  const postalOk = userPostal.length === 10;
  const addressOk = Boolean(String(user?.address ?? "").trim());

  const carrierLabel = (value) => {
    const v = parseInt(value, 10);
    const hit = carrierOptions.find((o) => o.value === v);
    return hit?.label || `حامل ${value}`;
  };

  useEffect(() => {
    getCod24Status().then((res) => {
      setConfigured(Boolean(res?.body?.configured));
      if (Array.isArray(res?.body?.carriers) && res.body.carriers.length) {
        setCarrierOptions(res.body.carriers);
      }
    });
    getCod24Carriers().then((res) => {
      if (res?.status && Array.isArray(res.data) && res.data.length) {
        setCarrierOptions(res.data);
        if (!purchaseInfo?.cod24_carrier_type) {
          setCarrierType(String(res.data[0].value));
        }
      }
    });
  }, [purchaseInfo?.cod24_carrier_type]);

  useEffect(() => {
    if (serial || !purchaseInfo?.id) return;
    const user = purchaseInfo.user;
    if (user?.city || user?.province) {
      setCityQuery([user.province, user.city].filter(Boolean).join(" — "));
    }
    if (purchaseInfo.cod24_city_code) {
      setCityCode(String(purchaseInfo.cod24_city_code));
    }

    resolveCod24OrderCity(purchaseInfo.id).then((res) => {
      if (!res?.status) return;
      const d = res.data;
      if (d?.cityCode) setCityCode(String(d.cityCode));
      if (d?.label) setCityQuery(d.label);
      setCityHits([]);
      if (res.matched === false && res.message) {
        setCityResolveNote("شهر پروفایل در Cod24 دقیق پیدا نشد؛ در صورت نیاز دستی اصلاح کنید.");
      } else if (d?.source === "env_fallback") {
        setCityResolveNote("از کد شهر پیش‌فرض سرور استفاده شد.");
      } else if (d?.cityCode) {
        setCityResolveNote("بر اساس شهر ثبت‌شده در پروفایل مشتری پر شد.");
      }
    });
  }, [purchaseInfo?.id, purchaseInfo?.cod24_city_code, serial, purchaseInfo?.user]);

  useEffect(() => {
    if (!cityQuery || cityQuery.length < 2) {
      setCityHits([]);
      return;
    }
    const t = setTimeout(() => {
      searchCod24Cities(cityQuery).then((res) => {
        if (res?.status) setCityHits(res.data || []);
      });
    }, 350);
    return () => clearTimeout(t);
  }, [cityQuery]);

  if (rejectedTab) return null;

  const queueHandler = async () => {
    if (!configured) {
      Swal.fire({
        icon: "warning",
        title: "Cod24 پیکربندی نشده",
        text: "روی سرور API متغیرهای COD24_USERNAME و COD24_PASSWORD را در .env بگذارید.",
        confirmButtonText: "متوجه شدم",
      });
      return;
    }

    if (serial) {
      Swal.fire({
        icon: "info",
        title: "قبلاً ثبت شده",
        text: `serial Cod24: ${serial}`,
        confirmButtonText: "باشه",
      });
      return;
    }

    const confirm = await Swal.fire({
      icon: "question",
      title: "ثبت در صف Cod24",
      html: `<p class="text-sm text-gray-600">سفارش #${purchaseInfo.id} با آدرس کاربر به OrderQueue ارسال می‌شود.</p>`,
      showCancelButton: true,
      confirmButtonText: "ثبت",
      cancelButtonText: "انصراف",
    });
    if (!confirm.isConfirmed) return;

    setLoading(true);
    const body = {};
    if (cityCode) body.cityCode = parseInt(cityCode, 10);
    if (carrierType) body.carrierType = parseInt(carrierType, 10);

    const res = await queueOrderOnCod24(purchaseInfo.id, body);
    setLoading(false);
    if (res?.status) {
      const s = res?.body?.cod24_serial;
      if (s) setSerial(String(s));
      onSuccess?.();
    }
  };

  const carrierHandler = async () => {
    if (!serial) return;
    setLoading(true);
    const res = await setCod24Carrier(purchaseInfo.id, {
      carrierType: parseInt(carrierType, 10),
    });
    setLoading(false);
    if (res?.status) onSuccess?.();
  };

  return (
    <div className="rounded-xl border border-violet-100 bg-violet-50/50 px-3 py-3 space-y-3">
      <div className="flex items-center gap-2 text-violet-900">
        <LocalShippingOutlinedIcon sx={{ fontSize: 18 }} />
        <p className="text-xs font-bold">ارسال Cod24</p>
        {configured === false ? (
          <span className="text-[10px] text-amber-700 mr-auto">غیرفعال (env)</span>
        ) : null}
        {serial ? (
          <span className="text-[10px] text-violet-800 mr-auto text-left" dir="ltr">
            serial: {serial}
            {purchaseInfo?.cod24_carrier_type ? (
              <span className="block font-sans text-[10px] text-gray-600" dir="rtl">
                حامل: {carrierLabel(purchaseInfo.cod24_carrier_type)}
              </span>
            ) : null}
          </span>
        ) : null}
      </div>

      {!serial ? (
        <>
          <div className="rounded-lg border border-gray-100 bg-white/80 px-3 py-2.5 text-xs space-y-1.5">
            <p className="font-bold text-gray-700">آدرس ارسال (از پروفایل مشتری — همراه ثبت در Cod24)</p>
            <p className={`leading-6 ${addressOk ? "text-gray-700" : "text-red-700"}`}>
              {addressOk ? user.address : "آدرس ثبت نشده؛ قبل از ثبت Cod24 پروفایل کاربر را کامل کنید."}
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-gray-600">
              <span className={postalOk ? "" : "text-red-700"}>
                کد پستی: {postalOk ? userPostal : user?.post_code || "نامعتبر / ناقص"}
              </span>
              {user?.phone_number ? <span>موبایل: {user.phone_number}</span> : null}
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {cityResolveNote ? (
              <p className="text-[10px] text-violet-800 leading-5 sm:col-span-2">{cityResolveNote}</p>
            ) : null}
            <label className="block text-[11px] text-gray-600">
              شهر Cod24
              <input
                type="text"
                className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                placeholder="جستجو نام شهر..."
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
              />
            </label>
            <label className="block text-[11px] text-gray-600">
              کد شهر Cod24
              <input
                type="number"
                className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                placeholder="cityCode"
                value={cityCode}
                onChange={(e) => setCityCode(e.target.value)}
              />
            </label>
          </div>
          {cityHits.length ? (
            <ul className="max-h-28 overflow-y-auto rounded-lg border border-violet-100 bg-white text-xs divide-y">
              {cityHits.map((c) => (
                <li key={c.cityCode}>
                  <button
                    type="button"
                    className="w-full px-2 py-1.5 text-right hover:bg-violet-50"
                    onClick={() => {
                      setCityCode(String(c.cityCode));
                      setCityQuery(`${c.cityName}${c.stateName ? ` — ${c.stateName}` : ""}`);
                      setCityHits([]);
                    }}
                  >
                    {c.cityName}
                    {c.stateName ? ` (${c.stateName})` : ""} — {c.cityCode}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <label className="block text-[11px] text-gray-600">
            شرکت حمل‌ونقل
            <select
              className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
              value={carrierType}
              onChange={(e) => setCarrierType(e.target.value)}
            >
              {carrierOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={loading}
            className="admin-btn !py-2 !px-4 text-sm !bg-violet-700 !text-white hover:!bg-violet-800 disabled:opacity-60"
            onClick={queueHandler}
          >
            {loading ? "در حال ارسال..." : "ثبت در صف Cod24"}
          </button>
        </>
      ) : (
        <div className="flex flex-wrap items-end gap-2">
          <label className="block text-[11px] text-gray-600 flex-1 min-w-[140px]">
            تغییر حامل
            <select
              className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
              value={carrierType}
              onChange={(e) => setCarrierType(e.target.value)}
            >
              {carrierOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={loading}
            className="admin-btn !py-2 !px-4 text-sm !bg-violet-700 !text-white hover:!bg-violet-800 disabled:opacity-60"
            onClick={carrierHandler}
          >
            {loading ? "..." : "اعمال حامل"}
          </button>
        </div>
      )}

      {purchaseInfo?.cod24_last_error ? (
        <p className="text-[11px] text-red-700 leading-5">{purchaseInfo.cod24_last_error}</p>
      ) : null}
    </div>
  );
}