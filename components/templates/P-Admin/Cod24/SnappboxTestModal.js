"use client";

import { useEffect, useRef, useState } from "react";
import CloseIcon from "@mui/icons-material/Close";
import AdminModal from "@/components/admin/ui/AdminModal";
import { testCod24SnappboxPrice } from "@/funcs/cod24";

const BUSHEHR = [28.9234, 50.8203];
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

  pickModeRef.current = pickMode;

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
              مبدا و مقصد را روی نقشه بزنید، بعد از اسنپ استعلام کرایه بگیرید.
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
                className="admin-input !w-auto !py-1.5 text-xs"
                value={deliveryCategory}
                onChange={(e) => setDeliveryCategory(Number(e.target.value))}
              >
                <option value={1}>۱ — موتور / پیش‌فرض</option>
                <option value={2}>۲</option>
                <option value={3}>۳</option>
                <option value={4}>۴</option>
                <option value={5}>۵</option>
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
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-3">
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
        </div>
      </div>
    </AdminModal>
  );
}
