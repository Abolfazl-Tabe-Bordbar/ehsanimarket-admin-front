"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import CircularProgress from "@mui/material/CircularProgress";
import Link from "next/link";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import CloseIcon from "@mui/icons-material/Close";
import OpenInNewOutlinedIcon from "@mui/icons-material/OpenInNewOutlined";
import Swal from "sweetalert2";
import {
  getCod24Status,
  getCod24Carriers,
  getCod24ShopAddresses,
  resolveCod24OrderCity,
  getCod24PostPrice,
  getCod24SnappboxPrice,
  queueOrderOnCod24,
  searchCod24Cities,
  setCod24Carrier,
  refreshCod24OrderStatus,
} from "@/funcs/cod24";
import { isSnappboxDelivery } from "./purchaseHelpers";

/** Cod24 purchase modal uses z-[10050]; SweetAlert must stack above it. */
function cod24PanelSwal(options = {}) {
  const custom =
    options.customClass && typeof options.customClass === "object" ? options.customClass : {};
  return Swal.fire({
    ...options,
    customClass: {
      ...custom,
      container: ["cod24-swal-above-modal", custom.container].filter(Boolean).join(" "),
    },
  });
}

function unwrapCod24Quote(quote) {
  if (quote == null) return null;
  if (typeof quote !== "object") return null;
  if (quote.data && typeof quote.data === "object") return quote.data;
  if (quote.result && typeof quote.result === "object") return quote.result;
  return quote;
}

function parseQuoteTomans(quote, keys) {
  const obj = unwrapCod24Quote(quote);
  if (!obj || typeof obj !== "object") return null;
  for (const key of keys) {
    const raw = obj[key];
    if (raw == null || raw === "") continue;
    const n = Number(String(raw).replace(/,/g, ""));
    if (Number.isFinite(n)) return Math.round(n);
  }
  return null;
}

function formatFreightTomans(amount) {
  if (amount == null) return null;
  return `${amount.toLocaleString("fa-IR")} تومان`;
}

function escapeHtmlText(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const FREIGHT_MAIN_PRICE_KEYS = [
  "totalPostPrice",
  "totalPrice",
  "finalPrice",
  "totalFare",
  "fare",
  "price",
  "amount",
  "totalAmount",
];

const FREIGHT_PACKAGING_KEYS = ["packageingPrice", "packagingPrice", "packagePrice", "packaging"];

function showFreightQuoteModal(kind, quote, extraNote = "") {
  const isPost = kind === "post";
  const title = isPost ? "کرایه پست" : "کرایه اسنپ‌باکس";
  const accent = isPost ? "text-violet-800" : "text-emerald-800";

  const main = parseQuoteTomans(quote, FREIGHT_MAIN_PRICE_KEYS);
  const packaging = parseQuoteTomans(quote, FREIGHT_PACKAGING_KEYS);
  const payload = unwrapCod24Quote(quote);
  const apiMessage =
    payload && typeof payload.message === "string" && payload.message.trim()
      ? payload.message.trim()
      : null;

  if (main == null) {
    cod24PanelSwal({
      icon: "info",
      title,
      text: apiMessage || "قیمتی از Cod24 برنگشت. تنظیمات یا ورودی‌ها را بررسی کنید.",
      confirmButtonText: "بستن",
    });
    return;
  }

  const packagingLine =
    packaging != null && packaging > 0
      ? `<p class="mt-3 text-sm text-gray-600">هزینه بسته‌بندی: <span class="font-bold">${formatFreightTomans(packaging)}</span></p>`
      : "";

  cod24PanelSwal({
    icon: "success",
    title,
    html: `
      <div class="py-1 text-center">
        <p class="text-sm text-gray-600 mb-3">برآورد Cod24 برای این مرسوله</p>
        <p class="text-3xl font-extrabold ${accent} leading-tight">${formatFreightTomans(main)}</p>
        ${packagingLine}
        ${extraNote ? `<p class="mt-3 text-xs text-gray-500">${escapeHtmlText(extraNote)}</p>` : ""}
        ${apiMessage ? `<p class="mt-4 text-xs text-gray-500">${escapeHtmlText(apiMessage)}</p>` : ""}
      </div>
    `,
    confirmButtonText: "متوجه شدم",
    confirmButtonColor: isPost ? "#5b21b6" : "#047857",
  });
}

function toLatinDigits(value) {
  return String(value ?? "")
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

const SNAPPBOX_CARRIER_TYPE = 5;
const SNAPP_VAN_MIN_KG = 25;
const SNAPP_DELIVERY_CATEGORIES = [
  { value: 1, label: "موتور بدون جعبه" },
  { value: 2, label: "موتور جعبه‌دار" },
  { value: 3, label: "ارسال اشتراکی" },
  { value: 4, label: "سواری" },
  { value: 5, label: "وانت کف‌دار" },
  { value: 6, label: "وانت مسقف" },
  { value: 7, label: "وانت سنگین" },
  { value: 8, label: "وانت با کارگر" },
  { value: 9, label: "کارباکس" },
];

function snappCategoryForKg(kg) {
  return Number(kg) < SNAPP_VAN_MIN_KG ? 2 : 4;
}

function tehranHourNow() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tehran",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  return Number(parts.find((p) => p.type === "hour")?.value);
}

function isSnappboxHoursNow() {
  const hour = tehranHourNow();
  return Number.isFinite(hour) && hour >= 8 && hour < 20;
}

function shopSupportsCarrier(address, carrier) {
  if (Array.isArray(address?.carrierTypes) && address.carrierTypes.length) {
    return address.carrierTypes.map((t) => parseInt(t, 10)).includes(carrier);
  }
  return parseInt(address?.carrierType, 10) === carrier;
}

function pickShopSerial(addresses, saved, preferCarrier) {
  if (saved && addresses.some((a) => String(a.serial) === saved)) return saved;
  if (preferCarrier) {
    const hit = addresses.find((a) => shopSupportsCarrier(a, preferCarrier));
    if (hit?.serial != null) return String(hit.serial);
  }
  return addresses[0]?.serial != null ? String(addresses[0].serial) : "";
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

function shopAddressLabel(a) {
  const parts = [a.service, a.label, a.address].filter(Boolean);
  const main = parts.length ? parts.join(" — ") : `شناسه ${a.serial}`;
  return `${main} (${a.serial})`;
}

function shopSnappOriginCoords(addresses, serial) {
  const hit = addresses.find((a) => String(a.serial) === String(serial));
  if (!hit) return { lat: "", lng: "" };
  const lat =
    hit.snappOriginLatitude != null && String(hit.snappOriginLatitude).trim() !== ""
      ? String(hit.snappOriginLatitude)
      : hit.latitude != null && String(hit.latitude).trim() !== ""
        ? String(hit.latitude)
        : "";
  const lng =
    hit.snappOriginLongitude != null && String(hit.snappOriginLongitude).trim() !== ""
      ? String(hit.snappOriginLongitude)
      : hit.longitude != null && String(hit.longitude).trim() !== ""
        ? String(hit.longitude)
        : "";
  return { lat, lng };
}

function carrierTypesFromOrigin(addresses, serial) {
  const hit = addresses.find((a) => String(a.serial) === String(serial));
  if (!hit) return [];
  if (Array.isArray(hit.carrierTypes) && hit.carrierTypes.length) {
    return hit.carrierTypes
      .map((t) => parseInt(t, 10))
      .filter((n) => Number.isFinite(n) && n > 0);
  }
  const single = parseInt(hit.carrierType, 10);
  return Number.isFinite(single) && single > 0 ? [single] : [];
}

function Cod24ModalSection({ title, hint, children }) {
  return (
    <section className="rounded-xl border border-gray-100 bg-gray-50/80 p-3 space-y-2">
      <div>
        <h3 className="text-xs font-bold text-gray-800">{title}</h3>
        {hint ? <p className="text-[10px] text-gray-500 mt-0.5 leading-5">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

export default function Cod24PurchasePanel({ purchaseInfo, tabStatus, onSuccess }) {
  const [configured, setConfigured] = useState(null);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [serial, setSerial] = useState(purchaseInfo?.cod24_serial ? String(purchaseInfo.cod24_serial) : null);
  const [carrierType, setCarrierType] = useState(
    purchaseInfo?.cod24_carrier_type
      ? String(purchaseInfo.cod24_carrier_type)
      : isSnappboxDelivery(purchaseInfo)
        ? String(SNAPPBOX_CARRIER_TYPE)
        : "1"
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
  const [destLatitude, setDestLatitude] = useState("");
  const [destLongitude, setDestLongitude] = useState("");
  const [originLatitude, setOriginLatitude] = useState("");
  const [originLongitude, setOriginLongitude] = useState("");
  const [statusSummary, setStatusSummary] = useState(null);
  const [shopAddresses, setShopAddresses] = useState([]);
  const [shopAddressSerial, setShopAddressSerial] = useState("");
  const [shopAddressLoadError, setShopAddressLoadError] = useState("");
  const [deliveryCategory, setDeliveryCategory] = useState("2");
  const [categoryTouched, setCategoryTouched] = useState(false);

  const orderIsSnappbox = isSnappboxDelivery(purchaseInfo);
  const isSnappCarrier = parseInt(carrierType, 10) === SNAPPBOX_CARRIER_TYPE;

  const rejectedTab = tabStatus === "not-send";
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

  const originCarrierTypeIds = useMemo(
    () => carrierTypesFromOrigin(shopAddresses, shopAddressSerial),
    [shopAddresses, shopAddressSerial]
  );

  const carrierChoices = useMemo(() => {
    if (!originCarrierTypeIds.length) return carrierOptions;
    const allowed = new Set(originCarrierTypeIds);
    const filtered = carrierOptions.filter((o) => allowed.has(Number(o.value)));
    return filtered.length ? filtered : carrierOptions;
  }, [carrierOptions, originCarrierTypeIds]);

  const displaySerial = serial || (purchaseInfo?.cod24_serial ? String(purchaseInfo.cod24_serial) : null);
  const statusTitle = purchaseInfo?.cod24_status_title;
  const removedStatus = /حذف|لغو|انصراف|cancel/i.test(String(statusTitle || ""));

  useEffect(() => {
    if (!modalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape" && !loading) setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [modalOpen, loading]);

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
        if (!purchaseInfo?.cod24_carrier_type && !isSnappboxDelivery(purchaseInfo)) {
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
      const preferSnapp = isSnappboxDelivery(purchaseInfo) ? SNAPPBOX_CARRIER_TYPE : null;
      setShopAddressSerial(pickShopSerial(res.data, saved, preferSnapp));
    });
  }, [purchaseInfo?.cod24_carrier_type, purchaseInfo?.cod24_shop_address_serial]);

  useEffect(() => {
    if (!shopAddressSerial || !shopAddresses.length) return;
    const types = carrierTypesFromOrigin(shopAddresses, shopAddressSerial);
    if (!types.length) return;

    const savedOnOrder = parseInt(purchaseInfo?.cod24_carrier_type, 10);
    if (Number.isFinite(savedOnOrder) && types.includes(savedOnOrder)) {
      setCarrierType(String(savedOnOrder));
      return;
    }

    if (isSnappboxDelivery(purchaseInfo) && types.includes(SNAPPBOX_CARRIER_TYPE)) {
      setCarrierType(String(SNAPPBOX_CARRIER_TYPE));
      return;
    }

    setCarrierType((prev) => {
      const current = parseInt(prev, 10);
      return types.includes(current) ? prev : String(types[0]);
    });
  }, [shopAddressSerial, shopAddresses, purchaseInfo?.cod24_carrier_type, purchaseInfo?.delivery_method]);

  useEffect(() => {
    if (!shopAddressSerial || !shopAddresses.length) {
      setOriginLatitude("");
      setOriginLongitude("");
      return;
    }
    const { lat, lng } = shopSnappOriginCoords(shopAddresses, shopAddressSerial);
    setOriginLatitude(lat);
    setOriginLongitude(lng);
  }, [shopAddressSerial, shopAddresses]);

  const onShopOriginChange = (value) => {
    setShopAddressSerial(value);
    const types = carrierTypesFromOrigin(shopAddresses, value);
    if (!types.length) return;
    if (orderIsSnappbox && types.includes(SNAPPBOX_CARRIER_TYPE)) {
      setCarrierType(String(SNAPPBOX_CARRIER_TYPE));
      return;
    }
    const current = parseInt(carrierType, 10);
    if (!types.includes(current)) setCarrierType(String(types[0]));
  };

  useEffect(() => {
    if (!purchaseInfo?.id) return;
    const u = purchaseInfo.user;
    setShipAddress(u?.address ? String(u.address) : "");
    setShipPostal(u?.post_code ? String(u.post_code).replace(/\D/g, "") : "");
    setShipMobile(u?.phone_number ? String(u.phone_number) : "");
    const lat = u?.latitude != null && u?.latitude !== "" ? String(u.latitude) : "";
    const lng = u?.longitude != null && u?.longitude !== "" ? String(u.longitude) : "";
    setDestLatitude(lat);
    setDestLongitude(lng);
    const kg = Number(purchaseInfo.total_weight_kg);
    setWeightKg(kg > 0 ? String(kg) : "");
    if (kg > 0) setDeliveryCategory(String(snappCategoryForKg(kg)));
  }, [purchaseInfo?.id, purchaseInfo?.total_weight_kg, purchaseInfo?.user]);

  useEffect(() => {
    if (categoryTouched) return;
    if (!Number.isFinite(weightKgNum) || weightKgNum <= 0) return;
    setDeliveryCategory(String(snappCategoryForKg(weightKgNum)));
  }, [weightKgNum, categoryTouched]);

  useEffect(() => {
    if (displaySerial || !purchaseInfo?.id) return;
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
  }, [purchaseInfo?.id, purchaseInfo?.cod24_city_code, displaySerial, purchaseInfo?.user]);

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
      cod24PanelSwal({
        icon: "warning",
        title: "Cod24 پیکربندی نشده",
        text: "روی سرور API متغیرهای COD24_USERNAME و COD24_PASSWORD را در .env بگذارید.",
        confirmButtonText: "متوجه شدم",
      });
      return;
    }

    if (displaySerial) {
      cod24PanelSwal({
        icon: "info",
        title: "قبلاً ثبت شده",
        text: `serial Cod24: ${displaySerial}`,
        confirmButtonText: "باشه",
      });
      return;
    }

    const confirm = await cod24PanelSwal({
      icon: "question",
      title: isSnappCarrier ? "ثبت اسنپ‌باکس در Cod24" : "ثبت در صف Cod24",
      html: isSnappCarrier
        ? `<p class="text-sm text-gray-600">سفارش #${purchaseInfo.id} با addOrderBatch اسنپ‌باکس ثبت می‌شود.</p>`
        : `<p class="text-sm text-gray-600">سفارش #${purchaseInfo.id} با آدرس کاربر به Cod24 ارسال می‌شود.</p>`,
      showCancelButton: true,
      confirmButtonText: "ثبت",
      cancelButtonText: "انصراف",
    });
    if (!confirm.isConfirmed) return;

    if (!addressOk) {
      cod24PanelSwal({ icon: "warning", title: "آدرس خالی است", confirmButtonText: "متوجه شدم" });
      return;
    }
    if (!isSnappCarrier && !postalOk) {
      cod24PanelSwal({ icon: "warning", title: "کد پستی باید ۱۰ رقم باشد", confirmButtonText: "متوجه شدم" });
      return;
    }
    if (!weightGrams) {
      cod24PanelSwal({ icon: "warning", title: "وزن مرسوله را وارد کنید", confirmButtonText: "متوجه شدم" });
      return;
    }
    if (!shopAddressSerial) {
      cod24PanelSwal({
        icon: "warning",
        title: "آدرس مبدا Cod24 را انتخاب کنید",
        text: shopAddressLoadError || undefined,
        confirmButtonText: "متوجه شدم",
      });
      return;
    }
    if (isSnappCarrier) {
      const dLat = toLatinDigits(destLatitude).trim();
      const dLng = toLatinDigits(destLongitude).trim();
      if (!dLat || !dLng) {
        cod24PanelSwal({
          icon: "warning",
          title: "مختصات گیرنده لازم است",
          text: "برای ثبت اسنپ‌باکس عرض و طول جغرافیایی مقصد را وارد کنید.",
          confirmButtonText: "متوجه شدم",
        });
        return;
      }
      if (!isSnappboxHoursNow()) {
        const hoursOk = await cod24PanelSwal({
          icon: "warning",
          title: "خارج از ساعات اسنپ‌باکس",
          text: "ارسال اسنپ‌باکس معمولاً از ۸ صبح تا ۸ شب است. ادامه می‌دهید؟",
          showCancelButton: true,
          confirmButtonText: "ادامه",
          cancelButtonText: "انصراف",
        });
        if (!hoursOk.isConfirmed) return;
      }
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
    if (isSnappCarrier) {
      body.destLatitude = toLatinDigits(destLatitude).trim();
      body.destLongitude = toLatinDigits(destLongitude).trim();
      body.deliveryCategory = parseInt(deliveryCategory, 10) || snappCategoryForKg(weightKgNum);
      const u = purchaseInfo?.user;
      if (u?.first_name) body.firstName = u.first_name;
      if (u?.last_name) body.lastName = u.last_name;
    }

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
      cod24PanelSwal({ icon: "warning", title: "کد شهر Cod24 را مشخص کنید", confirmButtonText: "متوجه شدم" });
      return;
    }
    if (!weightGrams) {
      cod24PanelSwal({ icon: "warning", title: "وزن مرسوله را وارد کنید", confirmButtonText: "متوجه شدم" });
      return;
    }
    setLoading(true);
    const res = await getCod24PostPrice(purchaseInfo.id, {
      cityCode: parseInt(cityCode, 10),
      totalWeightKg: weightKgNum,
    });
    setLoading(false);
    if (res?.status) {
      showFreightQuoteModal("post", res.body?.quote ?? res.body);
    } else if (res?.message) {
      cod24PanelSwal({ icon: "error", title: "استعلام کرایه پست", text: res.message, confirmButtonText: "بستن" });
    }
  };

  const estimateSnappboxPrice = async () => {
    const oLat = toLatinDigits(originLatitude).trim();
    const oLng = toLatinDigits(originLongitude).trim();
    const dLat = toLatinDigits(destLatitude).trim();
    const dLng = toLatinDigits(destLongitude).trim();
    if (!oLat || !oLng) {
      cod24PanelSwal({
        icon: "warning",
        title: "مختصات مبدا لازم است",
        text: "عرض و طول جغرافیایی فروشگاه (مبدا) را برای استعلام اسنپ‌باکس وارد کنید.",
        confirmButtonText: "متوجه شدم",
      });
      return;
    }
    if (!dLat || !dLng) {
      cod24PanelSwal({
        icon: "warning",
        title: "مختصات مقصد لازم است",
        text: "عرض و طول جغرافیایی گیرنده را برای استعلام اسنپ‌باکس وارد کنید.",
        confirmButtonText: "متوجه شدم",
      });
      return;
    }
    if (!shopAddressSerial) {
      cod24PanelSwal({
        icon: "warning",
        title: "آدرس مبدا را انتخاب کنید",
        confirmButtonText: "متوجه شدم",
      });
      return;
    }
    setLoading(true);
    const res = await getCod24SnappboxPrice(purchaseInfo.id, {
      shopInfoAddressSerial: parseInt(shopAddressSerial, 10),
      originLatitude: oLat,
      originLongitude: oLng,
      destLatitude: dLat,
      destLongitude: dLng,
      deliveryCategory: parseInt(deliveryCategory, 10) || snappCategoryForKg(weightKgNum),
    });
    setLoading(false);
    if (res?.status) {
      const cat = parseInt(deliveryCategory, 10) || snappCategoryForKg(weightKgNum);
      const catLabel = SNAPP_DELIVERY_CATEGORIES.find((c) => c.value === cat)?.label || "";
      showFreightQuoteModal(
        "snappbox",
        res.body?.quote ?? res.body,
        catLabel ? `سرویس: ${catLabel}` : ""
      );
    } else if (res?.message) {
      cod24PanelSwal({
        icon: "error",
        title: "استعلام کرایه اسنپ‌باکس",
        text: res.message,
        confirmButtonText: "بستن",
      });
    }
  };

  const refreshStatusHandler = async () => {
    if (!displaySerial) return;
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
    if (!displaySerial) return;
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

  const modal =
    modalOpen &&
    typeof document !== "undefined" &&
    createPortal(
      <div
        className="fixed inset-0 z-[10050] flex items-end sm:items-center justify-center p-0 sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cod24-ship-modal-title"
      >
        <button
          type="button"
          className="absolute inset-0 bg-[#0f2744]/45 backdrop-blur-[2px]"
          onClick={loading ? undefined : () => setModalOpen(false)}
          aria-label="بستن"
        />
        <div className="relative flex h-[min(92vh,760px)] w-full max-w-[min(96vw,52rem)] flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl border border-white/80 bg-white shadow-[0_24px_64px_-12px_rgba(15,39,68,0.35)]">
          {loading ? (
            <div
              className="absolute inset-0 z-30 flex items-center justify-center bg-white/65 backdrop-blur-[1px]"
              aria-busy="true"
            >
              <CircularProgress size={36} sx={{ color: "#5b21b6" }} />
            </div>
          ) : null}
          <header className="relative z-20 shrink-0 border-b border-violet-900/20 bg-gradient-to-l from-violet-800 via-[#5b21b6] to-[#4c1d95] px-5 py-4 text-white">
            <div className="pointer-events-none absolute -left-6 -top-6 h-24 w-24 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
                <LocalShippingOutlinedIcon sx={{ fontSize: 22 }} />
              </span>
              <div className="min-w-0">
                <h2 id="cod24-ship-modal-title" className="text-base font-bold">
                  ارسال Cod24 — سفارش #{purchaseInfo.id}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-white/80">
                  {orderIsSnappbox || isSnappCarrier
                    ? "برای اسنپ‌باکس مختصات گیرنده، وزن و نوع سرویس (موتور/وانت) لازم است."
                    : "آدرس، شهر، مبدا و حامل را تنظیم کنید؛ فرم از کارت سفارش جدا است."}
                </p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => setModalOpen(false)}
                className="mr-auto rounded-lg p-1 text-white/75 hover:bg-white/10 hover:text-white disabled:opacity-40"
                aria-label="بستن"
              >
                <CloseIcon sx={{ fontSize: 20 }} />
              </button>
            </div>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-5 space-y-4 admin-scroll-y">
              {!displaySerial ? (
                <>
                  <Cod24ModalSection
                    title="گیرنده و مرسوله"
                    hint="پیش‌فرض از پروفایل مشتری — قبل از ثبت قابل ویرایش"
                  >
                    <label className="block text-[11px] text-gray-600">
                      آدرس دقیق گیرنده
                      <textarea
                        rows={2}
                        className={`mt-1 w-full rounded-lg border px-2 py-1.5 text-sm resize-y min-h-[52px] ${
                          addressOk ? "border-gray-200 bg-white" : "border-red-300 bg-red-50/30"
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
                          className={`mt-1 w-full rounded-lg border px-2 py-1.5 text-sm bg-white ${
                            postalOk || isSnappCarrier ? "border-gray-200" : "border-red-300"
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
                          className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm"
                          value={shipMobile}
                          onChange={(e) => setShipMobile(e.target.value)}
                          maxLength={11}
                        />
                      </label>
                      <label className="block text-[11px] text-gray-600">
                        وزن (کیلوگرم)
                        <input
                          type="number"
                          min="0.01"
                          step="0.001"
                          className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm"
                          value={weightKg}
                          onChange={(e) => setWeightKg(e.target.value)}
                        />
                        <span className="text-[10px] text-gray-500 mt-0.5 block">
                          {weightGrams
                            ? `${weightGrams.toLocaleString("fa")} گرم`
                            : "وزن را وارد کنید"}
                        </span>
                      </label>
                    </div>
                    <label className="block text-[11px] text-gray-600">
                      نوع سرویس اسنپ‌باکس
                      <select
                        className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm"
                        value={deliveryCategory}
                        onChange={(e) => {
                          setCategoryTouched(true);
                          setDeliveryCategory(e.target.value);
                        }}
                      >
                        {SNAPP_DELIVERY_CATEGORIES.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                      <span className="text-[10px] text-gray-500 mt-0.5 block">
                        پیش‌فرض از وزن: کمتر از {SNAPP_VAN_MIN_KG} کیلو موتور جعبه‌دار، از {SNAPP_VAN_MIN_KG} کیلو سواری (وانت در بوشهر فعال نیست).
                      </span>
                    </label>
                    <div className="grid gap-2 sm:grid-cols-2 pt-1 border-t border-gray-200/80">
                      <label className="block text-[11px] text-gray-600">
                        عرض جغرافیایی گیرنده (اسنپ‌باکس)
                        <input
                          type="text"
                          dir="ltr"
                          className={`mt-1 w-full rounded-lg border bg-white px-2 py-1.5 text-sm ${
                            isSnappCarrier && !toLatinDigits(destLatitude).trim()
                              ? "border-red-300"
                              : "border-gray-200"
                          }`}
                          placeholder="28.9642"
                          value={destLatitude}
                          onChange={(e) => setDestLatitude(e.target.value)}
                        />
                      </label>
                      <label className="block text-[11px] text-gray-600">
                        طول جغرافیایی گیرنده (اسنپ‌باکس)
                        <input
                          type="text"
                          dir="ltr"
                          className={`mt-1 w-full rounded-lg border bg-white px-2 py-1.5 text-sm ${
                            isSnappCarrier && !toLatinDigits(destLongitude).trim()
                              ? "border-red-300"
                              : "border-gray-200"
                          }`}
                          placeholder="50.8342"
                          value={destLongitude}
                          onChange={(e) => setDestLongitude(e.target.value)}
                        />
                      </label>
                      <p className="sm:col-span-2 text-[10px] text-gray-500 leading-5">
                        مختصات گیرنده از پروفایل مشتری پر می‌شود؛ برای ثبت اسنپ‌باکس الزامی است.
                      </p>
                    </div>
                  </Cod24ModalSection>

                  <Cod24ModalSection
                    title="شهر مقصد"
                    hint={
                      isSnappCarrier
                        ? "برای پست لازم است؛ اسنپ‌باکس به کد شهر Cod24 نیاز ندارد."
                        : cityResolveNote || undefined
                    }
                  >
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label className="block text-[11px] text-gray-600">
                        جستجوی شهر
                        <input
                          type="text"
                          className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm"
                          placeholder="نام شهر..."
                          value={cityQuery}
                          onChange={(e) => setCityQuery(e.target.value)}
                        />
                      </label>
                      <label className="block text-[11px] text-gray-600">
                        کد شهر
                        <input
                          type="number"
                          className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm"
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
                  </Cod24ModalSection>

                  <Cod24ModalSection title="مبدا و حامل">
                    <label className="block text-[11px] text-gray-600">
                      آدرس مبدا (انبار)
                      <select
                        className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm"
                        value={shopAddressSerial}
                        onChange={(e) => onShopOriginChange(e.target.value)}
                        disabled={!shopAddresses.length}
                      >
                        {!shopAddresses.length ? (
                          <option value="">آدرسی تعریف نشده</option>
                        ) : (
                          shopAddresses.map((a) => (
                            <option key={a.serial} value={String(a.serial)}>
                              {shopAddressLabel(a)}
                            </option>
                          ))
                        )}
                      </select>
                    </label>
                    {shopAddressLoadError ? (
                      <p className="text-[10px] text-amber-800">{shopAddressLoadError}</p>
                    ) : null}
                    {!shopAddresses.length ? (
                      <p className="text-[10px] text-amber-900">
                        در{" "}
                        <Link href="/p-admin/cod24" className="font-bold text-violet-800 underline">
                          Cod24
                        </Link>{" "}
                        آدرس مبدا ثبت کنید.
                      </p>
                    ) : null}
                    <div className="grid gap-2 sm:grid-cols-2 pt-1 border-t border-gray-200/80">
                      <label className="block text-[11px] text-gray-600">
                        عرض جغرافیایی مبدا / فروشگاه (اسنپ‌باکس)
                        <input
                          type="text"
                          dir="ltr"
                          className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm"
                          placeholder="28.9127414"
                          value={originLatitude}
                          onChange={(e) => setOriginLatitude(e.target.value)}
                        />
                      </label>
                      <label className="block text-[11px] text-gray-600">
                        طول جغرافیایی مبدا / فروشگاه (اسنپ‌باکس)
                        <input
                          type="text"
                          dir="ltr"
                          className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm"
                          placeholder="50.8203694"
                          value={originLongitude}
                          onChange={(e) => setOriginLongitude(e.target.value)}
                        />
                      </label>
                      <p className="sm:col-span-2 text-[10px] text-gray-500 leading-5">
                        با تغییر آدرس مبدا از تنظیمات Cod24 یا env پیش‌فرض پر می‌شود؛ فقط برای همین استعلام قابل
                        ویرایش است و در پایگاه ذخیره نمی‌شود.
                      </p>
                    </div>
                    <label className="block text-[11px] text-gray-600">
                      شرکت حمل‌ونقل
                      <select
                        className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm"
                        value={carrierType}
                        onChange={(e) => setCarrierType(e.target.value)}
                      >
                        {carrierChoices.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                      <span className="text-[10px] text-violet-800 mt-0.5 block">
                        {orderIsSnappbox
                          ? "این سفارش اسنپ‌باکس است؛ ثبت با حامل اسنپ‌باکس از API اسنپ انجام می‌شود."
                          : carrierChoices.length > 1
                            ? "فقط سرویس‌های مجاز این آدرس مبدا در لیست است؛ یکی را انتخاب کنید."
                            : "با تغییر آدرس مبدا، در صورت یک سرویس خودکار تنظیم می‌شود."}
                      </span>
                    </label>
                    {isSnappCarrier && !isSnappboxHoursNow() ? (
                      <p className="text-[10px] text-amber-800">
                        الان خارج از بازه ۸ تا ۲۰ تهران است؛ مشتری در چک‌اوت اسنپ را نمی‌بیند، ثبت دستی همچنان ممکن است.
                      </p>
                    ) : null}
                  </Cod24ModalSection>

                </>
              ) : (
                <>
                  <Cod24ModalSection title="وضعیت فعلی">
                    <p className="text-xs text-gray-700">
                      serial:{" "}
                      <span dir="ltr" className="font-mono font-bold">
                        {displaySerial}
                      </span>
                    </p>
                    {statusSummary ? (
                      <div
                        className={`rounded-lg border px-3 py-2 text-xs ${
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
                    ) : statusTitle ? (
                      <p className={`text-xs ${removedStatus ? "text-red-700" : "text-violet-900"}`}>{statusTitle}</p>
                    ) : null}
                    {purchaseInfo?.cod24_barcode ? (
                      <p className="text-[11px] dir-ltr text-left text-gray-600">بارکد: {purchaseInfo.cod24_barcode}</p>
                    ) : null}
                  </Cod24ModalSection>

                  <Cod24ModalSection title="تغییر حامل">
                    <div className="flex flex-wrap items-end gap-2">
                      <label className="block text-[11px] text-gray-600 flex-1 min-w-[140px]">
                        حامل
                        <select
                          className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm"
                          value={carrierType}
                          onChange={(e) => setCarrierType(e.target.value)}
                        >
                          {carrierChoices.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        disabled={loading}
                        className="admin-btn-secondary !py-2 !px-4 text-sm"
                        onClick={carrierHandler}
                      >
                        اعمال حامل
                      </button>
                    </div>
                  </Cod24ModalSection>
                </>
              )}
            </div>

          <footer className="relative z-20 shrink-0 flex flex-wrap gap-2 border-t border-gray-200 bg-gray-50 px-5 py-3">
              {!displaySerial ? (
                <>
                  <button
                    type="button"
                    disabled={loading}
                    className="admin-btn-secondary !py-2 !px-3 text-sm flex-1 sm:flex-none min-w-[7.5rem]"
                    onClick={estimatePostPrice}
                  >
                    کرایه پست
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    className="admin-btn-secondary !py-2 !px-3 text-sm flex-1 sm:flex-none min-w-[7.5rem] !border-emerald-200 !text-emerald-900 hover:!bg-emerald-50"
                    onClick={estimateSnappboxPrice}
                  >
                    کرایه اسنپ‌باکس
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    className="admin-btn !py-2 !px-4 text-sm !bg-violet-700 !text-white hover:!bg-violet-800 flex-1 sm:flex-none"
                    onClick={queueHandler}
                  >
                    {isSnappCarrier ? "ثبت اسنپ‌باکس" : "ثبت در Cod24"}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={loading}
                  className="admin-btn !py-2 !px-4 text-sm !bg-violet-700 !text-white hover:!bg-violet-800 w-full sm:w-auto"
                  onClick={refreshStatusHandler}
                >
                  استعلام وضعیت
                </button>
              )}
            <button
              type="button"
              disabled={loading}
              className="admin-btn-secondary !py-2 !px-4 text-sm mr-auto"
              onClick={() => setModalOpen(false)}
            >
              بستن
            </button>
          </footer>
        </div>
      </div>,
      document.body
    );

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-violet-200/80 bg-gradient-to-l from-violet-50 to-white px-3 py-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-800">
          <LocalShippingOutlinedIcon sx={{ fontSize: 20 }} />
        </span>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-xs font-bold text-violet-950">ارسال Cod24</p>
          {configured === false ? (
            <p className="text-[10px] text-amber-800">اتصال API روی سرور فعال نیست</p>
          ) : displaySerial ? (
            <p className="text-[10px] text-gray-600">
              serial{" "}
              <span dir="ltr" className="font-mono text-violet-900">
                {displaySerial}
              </span>
              {purchaseInfo?.cod24_carrier_type ? (
                <span> · {carrierLabel(purchaseInfo.cod24_carrier_type)}</span>
              ) : null}
            </p>
          ) : (
            <p className="text-[10px] text-gray-500">هنوز در Cod24 ثبت نشده</p>
          )}
          {statusTitle ? (
            <p className={`text-[10px] ${removedStatus ? "text-red-700" : "text-violet-800"}`}>
              وضعیت: {statusTitle}
            </p>
          ) : null}
          {purchaseInfo?.cod24_last_error ? (
            <p className="text-[10px] text-red-600 line-clamp-2">{purchaseInfo.cod24_last_error}</p>
          ) : null}
        </div>
        <button
          type="button"
          className="admin-btn !py-2 !px-3.5 text-xs !bg-violet-700 !text-white hover:!bg-violet-800 shrink-0 inline-flex items-center gap-1"
          onClick={() => setModalOpen(true)}
        >
          <OpenInNewOutlinedIcon sx={{ fontSize: 16 }} />
          {displaySerial ? "مدیریت" : "ثبت ارسال"}
        </button>
      </div>
      {modal}
    </>
  );
}