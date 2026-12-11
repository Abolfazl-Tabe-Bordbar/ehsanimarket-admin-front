"use client";

import React, { useEffect, useState } from "react";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import Swal from "sweetalert2";
import {
  getCod24Status,
  getCod24Carriers,
  getCod24ShopAddresses,
  saveCod24ShopAddresses,
  resolveCod24OrderCity,
  getCod24PostPrice,
  queueOrderOnCod24,
  searchCod24Cities,
  setCod24Carrier,
  refreshCod24OrderStatus,
} from "@/funcs/cod24";

function toLatinDigits(value) {
  return String(value ?? "")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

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
  const [shipAddress, setShipAddress] = useState("");
  const [shipPostal, setShipPostal] = useState("");
  const [shipMobile, setShipMobile] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [postQuote, setPostQuote] = useState(null);
  const [statusSummary, setStatusSummary] = useState(null);
  const [shopAddresses, setShopAddresses] = useState([]);
  const [shopAddressSerial, setShopAddressSerial] = useState("");
  const [shopAddressLoadError, setShopAddressLoadError] = useState("");
  const [newOriginSerial, setNewOriginSerial] = useState("");
  const [newOriginLabel, setNewOriginLabel] = useState("");

  const rejectedTab = tabStatus === "not-send";
  const user = purchaseInfo?.user;
  const postalDigits = toLatinDigits(shipPostal).replace(/\D/g, "");
  const postalOk = postalDigits.length === 10;
  const addressOk = Boolean(String(shipAddress).trim());
  const weightKgNum = parseFloat(String(weightKg).replace(",", "."));
  const weightGrams =
    Number.isFinite(weightKgNum) && weightKgNum > 0
      ? Math.max(Math.round(weightKgNum * 1000), 100)
      : null;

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
    getCod24ShopAddresses().then((res) => {
      if (!res?.status || !Array.isArray(res.data)) {
        setShopAddresses([]);
        setShopAddressLoadError(res?.message || "بارگذاری آدرس‌های مبدا Cod24 ناموفق بود");
        return;
      }
      setShopAddressLoadError("");
      setShopAddresses(res.data);
      const saved = purchaseInfo?.cod24_shop_address_serial
        ? String(purchaseInfo.cod24_shop_address_serial)
        : "";
      const first = saved && res.data.some((a) => String(a.serial) === saved)
        ? saved
        : res.data[0]?.serial != null
          ? String(res.data[0].serial)
          : "";
      setShopAddressSerial(first);
    });
  }, [purchaseInfo?.cod24_carrier_type, purchaseInfo?.cod24_shop_address_serial]);

  useEffect(() => {
    if (!purchaseInfo?.id) return;
    const u = purchaseInfo.user;
    setShipAddress(u?.address ? String(u.address) : "");
    setShipPostal(u?.post_code ? String(u.post_code).replace(/\D/g, "") : "");
    setShipMobile(u?.phone_number ? String(u.phone_number) : "");
    const kg = Number(purchaseInfo.total_weight_kg);
    setWeightKg(kg > 0 ? String(kg) : "");
  }, [purchaseInfo?.id, purchaseInfo?.total_weight_kg, purchaseInfo?.user]);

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

    if (!addressOk) {
      Swal.fire({ icon: "warning", title: "آدرس خالی است", confirmButtonText: "متوجه شدم" });
      return;
    }
    if (!postalOk) {
      Swal.fire({ icon: "warning", title: "کد پستی باید ۱۰ رقم باشد", confirmButtonText: "متوجه شدم" });
      return;
    }
    if (!weightGrams) {
      Swal.fire({ icon: "warning", title: "وزن مرسوله را وارد کنید", confirmButtonText: "متوجه شدم" });
      return;
    }
    if (!shopAddressSerial) {
      Swal.fire({
        icon: "warning",
        title: "آدرس مبدا Cod24 را انتخاب کنید",
        text: shopAddressLoadError || undefined,
        confirmButtonText: "متوجه شدم",
      });
      return;
    }

    setLoading(true);
    const body = {
      address: shipAddress.trim(),
      postalCode: postalDigits,
      mobile: shipMobile.trim(),
      totalWeightKg: weightKgNum,
    };
    if (cityCode) body.cityCode = parseInt(cityCode, 10);
    if (carrierType) body.carrierType = parseInt(carrierType, 10);
    body.shopInfoAddressSerial = parseInt(shopAddressSerial, 10);

    const res = await queueOrderOnCod24(purchaseInfo.id, body);
    setLoading(false);
    if (res?.status) {
      const s = res?.body?.cod24_serial;
      if (s) setSerial(String(s));
      onSuccess?.();
    }
  };

  const estimatePostPrice = async () => {
    if (!cityCode) {
      Swal.fire({ icon: "warning", title: "کد شهر Cod24 را مشخص کنید", confirmButtonText: "متوجه شدم" });
      return;
    }
    if (!weightGrams) {
      Swal.fire({ icon: "warning", title: "وزن مرسوله را وارد کنید", confirmButtonText: "متوجه شدم" });
      return;
    }
    setLoading(true);
    setPostQuote(null);
    const res = await getCod24PostPrice(purchaseInfo.id, {
      cityCode: parseInt(cityCode, 10),
      totalWeightKg: weightKgNum,
    });
    setLoading(false);
    if (res?.status) setPostQuote(res.body?.quote ?? res.body);
  };

  const refreshStatusHandler = async () => {
    if (!serial && !purchaseInfo?.cod24_serial) return;
    setLoading(true);
    const res = await refreshCod24OrderStatus(purchaseInfo.id);
    setLoading(false);
    if (!res?.status) return;
    const summary = res.body?.summary;
    setStatusSummary(summary || null);
    const nextSerial = res.body?.cod24_serial;
    if (nextSerial) setSerial(String(nextSerial));
    else if (summary?.is_removed) setSerial(null);
    onSuccess?.();
  };

  const carrierHandler = async () => {
    if (!serial) return;
    setLoading(true);
    const carrierBody = { carrierType: parseInt(carrierType, 10) };
    const origin =
      shopAddressSerial ||
      (purchaseInfo?.cod24_shop_address_serial ? String(purchaseInfo.cod24_shop_address_serial) : "");
    if (origin) carrierBody.shopInfoAddressSerial = parseInt(origin, 10);
    const res = await setCod24Carrier(purchaseInfo.id, carrierBody);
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
          <div className="rounded-lg border border-gray-100 bg-white/80 px-3 py-2.5 space-y-2">
            <p className="text-xs font-bold text-gray-700">
              آدرس و وزن ارسال
              <span className="font-normal text-gray-500 mr-1">(پیش‌فرض از پروفایل / سفارش — قابل ویرایش)</span>
            </p>
            <label className="block text-[11px] text-gray-600">
              آدرس دقیق گیرنده
              <textarea
                rows={2}
                className={`mt-1 w-full rounded-lg border px-2 py-1.5 text-sm resize-y min-h-[52px] ${
                  addressOk ? "border-gray-200" : "border-red-300"
                }`}
                value={shipAddress}
                onChange={(e) => setShipAddress(e.target.value)}
                maxLength={250}
              />
            </label>
            <div className="grid gap-2 sm:grid-cols-3">
              <label className="block text-[11px] text-gray-600">
                کد پستی
                <input
                  type="text"
                  inputMode="numeric"
                  className={`mt-1 w-full rounded-lg border px-2 py-1.5 text-sm ${
                    postalOk ? "border-gray-200" : "border-red-300"
                  }`}
                  value={shipPostal}
                  onChange={(e) => setShipPostal(e.target.value.replace(/[^\d۰-۹]/g, ""))}
                  maxLength={10}
                />
              </label>
              <label className="block text-[11px] text-gray-600">
                موبایل گیرنده
                <input
                  type="text"
                  className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                  value={shipMobile}
                  onChange={(e) => setShipMobile(e.target.value)}
                  maxLength={11}
                />
              </label>
              <label className="block text-[11px] text-gray-600">
                وزن مرسوله (کیلوگرم)
                <input
                  type="number"
                  min="0.01"
                  step="0.001"
                  className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                />
                <span className="text-[10px] text-gray-500 mt-0.5 block">
                  {weightGrams
                    ? `ارسال به Cod24: ${weightGrams.toLocaleString("fa")} گرم`
                    : "وزن سفارش خالی است — مقدار را وارد کنید"}
                </span>
              </label>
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
            آدرس مبدا (انبار Cod24)
            <select
              className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-1.5 text-sm"
              value={shopAddressSerial}
              onChange={(e) => setShopAddressSerial(e.target.value)}
              disabled={!shopAddresses.length}
            >
              {!shopAddresses.length ? (
                <option value="">آدرسی از Cod24 دریافت نشد</option>
              ) : (
                shopAddresses.map((a) => (
                  <option key={a.serial} value={String(a.serial)}>
                    {a.label} — serial {a.serial}
                  </option>
                ))
              )}
            </select>
          </label>
          {shopAddressLoadError ? (
            <p className="text-[10px] text-amber-800 leading-5">{shopAddressLoadError}</p>
          ) : null}
          {!shopAddresses.length ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 space-y-2">
              <p className="text-[10px] text-amber-950 leading-5">
                از پنل Cod24 ستون «شناسه آدرس (API)» را بردارید و اینجا یک‌بار ذخیره کنید (برای همه سفارش‌ها).
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="number"
                  placeholder="شناسه API (مثلاً 14290)"
                  className="rounded-lg border border-amber-200 px-2 py-1.5 text-sm dir-ltr"
                  value={newOriginSerial}
                  onChange={(e) => setNewOriginSerial(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="عنوان (مثلاً تیپاکس — انبار اصلی)"
                  className="rounded-lg border border-amber-200 px-2 py-1.5 text-sm"
                  value={newOriginLabel}
                  onChange={(e) => setNewOriginLabel(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="admin-btn-secondary !py-1.5 !px-3 text-[11px]"
                disabled={loading}
                onClick={async () => {
                  const serial = parseInt(newOriginSerial, 10);
                  const label = String(newOriginLabel || "").trim();
                  if (!Number.isFinite(serial) || serial <= 0 || !label) {
                    Swal.fire({ icon: "warning", title: "شناسه و عنوان را وارد کنید", confirmButtonText: "باشه" });
                    return;
                  }
                  setLoading(true);
                  const res = await saveCod24ShopAddresses([{ serial, label }]);
                  setLoading(false);
                  if (!res?.status) return;
                  setShopAddresses(res.data || [{ serial, label }]);
                  setShopAddressSerial(String(serial));
                  setShopAddressLoadError("");
                  setNewOriginSerial("");
                  setNewOriginLabel("");
                }}
              >
                ذخیره آدرس مبدا
              </button>
            </div>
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
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading}
              className="admin-btn-secondary !py-2 !px-4 text-sm"
              onClick={estimatePostPrice}
            >
              استعلام کرایه پست
            </button>
            <button
              type="button"
              disabled={loading}
              className="admin-btn !py-2 !px-4 text-sm !bg-violet-700 !text-white hover:!bg-violet-800 disabled:opacity-60"
              onClick={queueHandler}
            >
              {loading ? "در حال ارسال..." : "ثبت در صف Cod24"}
            </button>
          </div>
          {postQuote ? (
            <pre className="max-h-32 overflow-auto rounded-lg border border-violet-100 bg-white p-2 text-[10px] text-gray-700 leading-relaxed whitespace-pre-wrap dir-ltr text-left">
              {typeof postQuote === "string" ? postQuote : JSON.stringify(postQuote, null, 2)}
            </pre>
          ) : null}
        </>
      ) : (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading}
              className="admin-btn-secondary !py-2 !px-4 text-sm"
              onClick={refreshStatusHandler}
            >
              استعلام وضعیت Cod24
            </button>
          </div>
          {statusSummary ? (
            <div
              className={`rounded-lg border px-3 py-2 text-xs leading-6 ${
                statusSummary.is_removed
                  ? "border-red-200 bg-red-50 text-red-900"
                  : "border-emerald-200 bg-emerald-50 text-emerald-900"
              }`}
            >
              <p className="font-bold">{statusSummary.label}</p>
              {statusSummary.hint ? <p className="text-[11px] opacity-90">{statusSummary.hint}</p> : null}
              {statusSummary.barcode ? (
                <p className="text-[11px] dir-ltr text-left mt-1">بارکد: {statusSummary.barcode}</p>
              ) : null}
            </div>
          ) : null}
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
        </div>
      )}

      {purchaseInfo?.cod24_status_title ? (
        <p className="text-[11px] text-violet-900 leading-5">
          وضعیت Cod24: {purchaseInfo.cod24_status_title}
          {purchaseInfo.cod24_barcode ? (
            <span className="block dir-ltr text-left text-[10px] text-gray-600">بارکد: {purchaseInfo.cod24_barcode}</span>
          ) : null}
        </p>
      ) : null}

      {purchaseInfo?.cod24_last_error ? (
        <p className="text-[11px] text-red-700 leading-5">{purchaseInfo.cod24_last_error}</p>
      ) : null}
    </div>
  );
}