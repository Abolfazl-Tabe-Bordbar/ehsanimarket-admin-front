"use client";

import { useEffect, useRef, useState } from "react";
import CloseIcon from "@mui/icons-material/Close";
import AdminModal from "@/components/admin/ui/AdminModal";
import { getCod24ShopAddresses, testCod24SnappboxOrder, testCod24SnappboxPrice } from "@/funcs/cod24";

const BUSHEHR = [28.9234, 50.8203];

/** نام‌ها از پاسخ زنده Cod24 (کد ۸۰ / getSnappboxPrice) */
const SNAPP_DELIVERY_CATEGORIES = [
  { value: 1, label: "موتور بدون جعبه" },
  { value: 2, label: "موتور جعبه‌دار" },
  { value: 3, label: "ارسال اشتراکی" },
  { value: 4, label: "وانت خالی" },
  { value: 5, label: "وانت کف‌دار" },
  { value: 6, label: "وانت مسقف" },
  { value: 7, label: "وانت سنگین" },
  { value: 8, label: "وانت با کارگر" },
  { value: 9, label: "کارباکس" },
];
const LEAFLET_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
const LEAFLET_JS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

function loadLeaflet() {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.L) return Promise.resolve(window.L);

  return new Promise((resolve, reject) => {
    if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = LEAFLET_CSS;
      document.head.appendChild(css);
    }
    const existing = document.querySelector(`script[src="${LEAFLET_JS}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(window.L));
      existing.addEventListener("error", () => reject(new Error("leaflet")));
      return;
    }
    const script = document.createElement("script");
    script.src = LEAFLET_JS;
    script.onload = () => resolve(window.L);
    script.onerror = () => reject(new Error("leaflet"));
    document.body.appendChild(script);
  });
}

function unwrapQuote(quote) {
  if (quote == null || typeof quote !== "object") return null;
  if (quote.data && typeof quote.data === "object") return quote.data;
  if (quote.result && typeof quote.result === "object") return quote.result;
  return quote;
}

function parseQuoteTomans(quote) {
  const obj = unwrapQuote(quote);
  if (!obj) return null;
  for (const key of [
    "totalPostPrice",
    "totalPrice",
    "finalPrice",
    "totalFare",
    "fare",
    "price",
    "amount",
    "totalAmount",
  ]) {
    const n = Number(String(obj[key] ?? "").replace(/,/g, ""));
    if (Number.isFinite(n)) return Math.round(n);
  }
  return null;
}

function formatCoord(value) {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  return Number(value).toFixed(6);
}

function shopAddressLabel(a) {
  const parts = [a.service, a.label, a.address].filter(Boolean);
  const main = parts.length ? parts.join(" — ") : `شناسه ${a.serial}`;
  return `${main} (${a.serial})`;
}

function pickDefaultSnappShop(list) {
  if (!Array.isArray(list) || !list.length) return "";
  const snapp = list.find((a) =>
    /اسنپ|snapp/i.test(`${a.service || ""} ${a.label || ""} ${a.address || ""}`)
  );
  return String((snapp || list[0])?.serial ?? "");
}

export default function SnappboxTestModal({ open, onClose }) {
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef({ origin: null, dest: null, line: null });
  const pickModeRef = useRef("origin");
  const [pickMode, setPickMode] = useState("origin");
  const [origin, setOrigin] = useState(null);
  const [dest, setDest] = useState(null);
  const [deliveryCategory, setDeliveryCategory] = useState(1);
  const [quoting, setQuoting] = useState(false);
  const [quoteError, setQuoteError] = useState("");
  const [quoteText, setQuoteText] = useState("");
  const [mapReady, setMapReady] = useState(false);
  const [shopAddresses, setShopAddresses] = useState([]);
  const [shopSerial, setShopSerial] = useState("");
  const [firstName, setFirstName] = useState("تست");
  const [lastName, setLastName] = useState("اسنپ");
  const [mobile, setMobile] = useState("");
  const [address, setAddress] = useState("آدرس تست — بوشهر");
  const [weightGrams, setWeightGrams] = useState("500");
  const [readyToSend, setReadyToSend] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [orderResult, setOrderResult] = useState(null);

  pickModeRef.current = pickMode;

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    getCod24ShopAddresses().then((res) => {
      if (cancelled) return;
      const list = Array.isArray(res?.data) ? res.data : [];
      setShopAddresses(list);
      setShopSerial((prev) => prev || pickDefaultSnappShop(list));
      if (!res?.status && !list.length) {
        setOrderError(res?.message || "آدرس‌های فروشگاه Cod24 بارگذاری نشد");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;

    const drawLine = (L, map, from, to) => {
      if (markersRef.current.line) {
        map.removeLayer(markersRef.current.line);
        markersRef.current.line = null;
      }
      if (!from || !to) return;
      markersRef.current.line = L.polyline([from, to], {
        color: "#047857",
        weight: 3,
        dashArray: "6 6",
      }).addTo(map);
      map.fitBounds(L.latLngBounds(from, to).pad(0.25));
    };

    const upsertMarker = (L, map, kind, latlng) => {
      const color = kind === "origin" ? "#047857" : "#b91c1c";
      const label = kind === "origin" ? "مبدا" : "مقصد";
      if (markersRef.current[kind]) {
        markersRef.current[kind].setLatLng(latlng);
      } else {
        markersRef.current[kind] = L.circleMarker(latlng, {
          radius: 10,
          color: "#fff",
          weight: 2,
          fillColor: color,
          fillOpacity: 1,
        })
          .bindTooltip(label, { permanent: true, direction: "top", offset: [0, -10] })
          .addTo(map);
      }
    };

    loadLeaflet()
      .then((L) => {
        if (cancelled || !mapEl.current) return;
        const map = L.map(mapEl.current, { zoomControl: true }).setView(BUSHEHR, 13);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "&copy; OpenStreetMap",
          maxZoom: 19,
        }).addTo(map);
        mapRef.current = map;
        setMapReady(true);

        map.on("click", (event) => {
          const latlng = [event.latlng.lat, event.latlng.lng];
          const mode = pickModeRef.current;
          upsertMarker(L, map, mode, latlng);
          if (mode === "origin") {
            setOrigin(latlng);
            setPickMode("dest");
          } else {
            setDest(latlng);
          }
        });

        setTimeout(() => map.invalidateSize(), 80);
      })
      .catch(() => {
        setQuoteError("بارگذاری نقشه ناموفق بود");
      });

    return () => {
      cancelled = true;
      setMapReady(false);
      const map = mapRef.current;
      if (map) {
        map.remove();
        mapRef.current = null;
      }
      markersRef.current = { origin: null, dest: null, line: null };
    };
  }, [open]);

  useEffect(() => {
    const L = typeof window !== "undefined" ? window.L : null;
    const map = mapRef.current;
    if (!L || !map || !origin || !dest) return;
    const draw = () => {
      if (markersRef.current.line) {
        map.removeLayer(markersRef.current.line);
      }
      markersRef.current.line = L.polyline([origin, dest], {
        color: "#047857",
        weight: 3,
        dashArray: "6 6",
      }).addTo(map);
      map.fitBounds(L.latLngBounds(origin, dest).pad(0.25));
    };
    draw();
  }, [origin, dest]);

  const quote = async () => {
    if (!origin || !dest) {
      setQuoteError("مبدا و مقصد را روی نقشه مشخص کنید");
      return;
    }
    setQuoting(true);
    setQuoteError("");
    setQuoteText("");
    const res = await testCod24SnappboxPrice({
      originLatitude: origin[0],
      originLongitude: origin[1],
      destLatitude: dest[0],
      destLongitude: dest[1],
      deliveryCategory,
    });
    setQuoting(false);
    if (!res?.status) {
      setQuoteError(res?.message || "استعلام ناموفق بود");
      return;
    }
    const amount = parseQuoteTomans(res.body?.quote ?? res.body);
    if (amount == null) {
      const payload = unwrapQuote(res.body?.quote ?? res.body);
      const msg =
        payload && typeof payload.message === "string" ? payload.message : res.message;
      setQuoteText(msg || "پاسخ اسنپ برگشت؛ مبلغ مشخصی در پاسخ نبود.");
      return;
    }
    setQuoteText(`${amount.toLocaleString("fa-IR")} تومان`);
  };

  const sendTestOrder = async () => {
    if (!dest) {
      setOrderError("مقصد را روی نقشه مشخص کنید");
      return;
    }
    if (!shopSerial) {
      setOrderError("آدرس مبدا Cod24 را انتخاب کنید");
      return;
    }
    setOrdering(true);
    setOrderError("");
    setOrderResult(null);
    const res = await testCod24SnappboxOrder({
      shopInfoAddressSerial: Number(shopSerial),
      destLatitude: dest[0],
      destLongitude: dest[1],
      deliveryCategory,
      firstName,
      lastName,
      mobile,
      address,
      weightGrams: Number(weightGrams) || 500,
      readyToSend,
    });
    setOrdering(false);
    if (!res?.status) {
      setOrderError(res?.message || "ثبت سفارش تست ناموفق بود");
      return;
    }
    setOrderResult({
      serial: res.body?.serial,
      message: res.message,
      readyToSend: res.body?.readyToSend,
    });
  };

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      ariaLabelledby="snappbox-test-title"
      panelClassName="!max-w-[960px] !p-0 !overflow-hidden"
    >
      <div className="flex max-h-[min(92vh,920px)] flex-col">
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <h2 id="snappbox-test-title" className="text-base font-bold text-[#253c8a]">
              تست اسنپ باکس
            </h2>
            <p className="mt-1 text-xs leading-6 text-gray-500">
              مبدا و مقصد را روی نقشه بزنید، کرایه بگیرید، یا یک سفارش تست واقعی در Cod24 ثبت کنید.
              مبدأ سفارش از آدرس فروشگاه Cod24 است؛ مقصد مختصات نقشه است.
              در بوشهر اسنپ موتور (۱ و ۲) و وانت خالی (۴) را قبول می‌کند؛ وانت کف‌دار/مسقف/سنگین/با کارگر (۵ تا ۸) فعال نیستند.
            </p>
          </div>
          <button
            type="button"
            className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
            onClick={onClose}
            aria-label="بستن"
          >
            <CloseIcon fontSize="small" />
          </button>
        </div>

        <div className="space-y-3 overflow-auto px-5 py-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                pickMode === "origin"
                  ? "bg-emerald-700 text-white"
                  : "border border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
              onClick={() => setPickMode("origin")}
            >
              تعیین مبدا
            </button>
            <button
              type="button"
              className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                pickMode === "dest"
                  ? "bg-red-700 text-white"
                  : "border border-red-200 bg-red-50 text-red-800"
              }`}
              onClick={() => setPickMode("dest")}
            >
              تعیین مقصد
            </button>
            <p className="self-center text-[11px] text-gray-500">
              {pickMode === "origin" ? "روی نقشه کلیک کنید تا مبدا ثبت شود" : "روی نقشه کلیک کنید تا مقصد ثبت شود"}
            </p>
            <label className="mr-auto flex items-center gap-2 text-[11px] text-gray-600">
              نوع سرویس
              <select
                className="admin-input !min-w-[12rem] !w-auto !py-1.5 text-xs"
                value={deliveryCategory}
                onChange={(e) => setDeliveryCategory(Number(e.target.value))}
              >
                {SNAPP_DELIVERY_CATEGORIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.value} — {item.label}
                    {item.value === 1 ? " (پیش‌فرض)" : ""}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div dir="ltr" className="overflow-hidden rounded-xl border border-gray-200">
            <div ref={mapEl} className="h-[380px] w-full bg-gray-100" />
          </div>
          {!mapReady ? <p className="text-xs text-gray-400">در حال بارگذاری نقشه...</p> : null}

          <div className="grid gap-2 text-xs sm:grid-cols-2">
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-emerald-900" dir="ltr">
              مبدا lat,lng: {origin ? `${formatCoord(origin[0])}, ${formatCoord(origin[1])}` : "—"}
            </p>
            <p className="rounded-xl bg-red-50 px-3 py-2 text-red-900" dir="ltr">
              مقصد lat,lng: {dest ? `${formatCoord(dest[0])}, ${formatCoord(dest[1])}` : "—"}
            </p>
          </div>

          {quoteError ? <p className="text-sm text-red-600">{quoteError}</p> : null}
          {quoteText ? (
            <p className="rounded-xl bg-violet-50 px-4 py-3 text-center text-lg font-extrabold text-violet-900">
              {quoteText}
            </p>
          ) : null}

          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-3">
            <p className="text-xs font-bold text-amber-900">سفارش تست Cod24</p>
            <p className="mt-1 text-[11px] leading-5 text-amber-800">
              این دکمه سفارش واقعی در پنل Cod24 می‌سازد. اگر «آماده‌به‌ارسال» فعال باشد، پیک اسنپ هم درخواست می‌شود.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="text-[11px] text-gray-700 sm:col-span-2">
                آدرس مبدا Cod24
                <select
                  className="admin-input mt-1 w-full !py-1.5 text-xs"
                  value={shopSerial}
                  onChange={(e) => setShopSerial(e.target.value)}
                >
                  <option value="">انتخاب کنید</option>
                  {shopAddresses.map((item) => (
                    <option key={item.serial} value={item.serial}>
                      {shopAddressLabel(item)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-[11px] text-gray-700">
                نام گیرنده
                <input
                  className="admin-input mt-1 w-full !py-1.5 text-xs"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </label>
              <label className="text-[11px] text-gray-700">
                نام خانوادگی
                <input
                  className="admin-input mt-1 w-full !py-1.5 text-xs"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </label>
              <label className="text-[11px] text-gray-700">
                موبایل گیرنده
                <input
                  className="admin-input mt-1 w-full !py-1.5 text-xs"
                  dir="ltr"
                  placeholder="0912xxxxxxx"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                />
              </label>
              <label className="text-[11px] text-gray-700">
                وزن (گرم)
                <input
                  className="admin-input mt-1 w-full !py-1.5 text-xs"
                  dir="ltr"
                  value={weightGrams}
                  onChange={(e) => setWeightGrams(e.target.value)}
                />
              </label>
              <label className="text-[11px] text-gray-700 sm:col-span-2">
                آدرس متنی مقصد
                <input
                  className="admin-input mt-1 w-full !py-1.5 text-xs"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </label>
              <label className="flex items-center gap-2 text-[11px] text-gray-700 sm:col-span-2">
                <input
                  type="checkbox"
                  checked={readyToSend}
                  onChange={(e) => setReadyToSend(e.target.checked)}
                />
                بعد از ثبت، آماده‌به‌ارسال شود
              </label>
            </div>
            {orderError ? <p className="mt-2 text-sm text-red-600">{orderError}</p> : null}
            {orderResult ? (
              <p className="mt-2 rounded-lg bg-white px-3 py-2 text-sm font-bold text-emerald-800">
                {orderResult.message}
                {orderResult.serial ? ` — serial ${orderResult.serial}` : ""}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 px-5 py-3">
          <button type="button" className="admin-btn-secondary" onClick={onClose}>
            بستن
          </button>
          <button
            type="button"
            className="admin-btn-primary"
            disabled={quoting || !origin || !dest}
            onClick={quote}
          >
            {quoting ? "در حال استعلام..." : "استعلام از اسنپ"}
          </button>
          <button
            type="button"
            className="rounded-xl bg-amber-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
            disabled={ordering || !dest || !shopSerial}
            onClick={sendTestOrder}
          >
            {ordering ? "در حال ثبت سفارش..." : "ارسال سفارش تست"}
          </button>
        </div>
      </div>
    </AdminModal>
  );
}
