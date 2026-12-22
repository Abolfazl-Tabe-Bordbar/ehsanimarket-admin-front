"use client";

import { useCallback, useEffect, useState } from "react";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import HourglassTopOutlinedIcon from "@mui/icons-material/HourglassTopOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import HighlightOffOutlinedIcon from "@mui/icons-material/HighlightOffOutlined";
import FlashOnOutlinedIcon from "@mui/icons-material/FlashOnOutlined";
import Loader from "@/components/modules/Loader";
import { getExpressShippingRequests, reviewExpressShippingRequest } from "@/funcs/expressShipping";

const FILTERS = [
  { id: "", label: "همه", countKey: "all" },
  { id: "pending", label: "در انتظار", countKey: "pending" },
  { id: "approved", label: "تأییدشده", countKey: "approved" },
  { id: "rejected", label: "ردشده", countKey: "rejected" },
];

const STATUS = {
  pending: {
    label: "در انتظار بررسی",
    card: "border-amber-200 bg-gradient-to-l from-amber-50/90 to-white ring-1 ring-amber-100",
    badge: "bg-amber-500 text-white",
    iconWrap: "bg-amber-100 text-amber-700",
    Icon: HourglassTopOutlinedIcon,
  },
  approved: {
    label: "تأیید شده",
    card: "border-emerald-200 bg-gradient-to-l from-emerald-50/90 to-white ring-1 ring-emerald-100",
    badge: "bg-emerald-600 text-white",
    iconWrap: "bg-emerald-100 text-emerald-700",
    Icon: CheckCircleOutlineIcon,
  },
  rejected: {
    label: "رد شده",
    card: "border-rose-200 bg-gradient-to-l from-rose-50/80 to-white ring-1 ring-rose-100",
    badge: "bg-rose-500 text-white",
    iconWrap: "bg-rose-100 text-rose-700",
    Icon: HighlightOffOutlinedIcon,
  },
};

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("fa-IR");
  } catch {
    return "—";
  }
}

export default function ExpressShippingClient() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0, all: 0 });
  const [filter, setFilter] = useState("pending");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await getExpressShippingRequests(filter);
    setRows(Array.isArray(res?.body) ? res.body : []);
    if (res?.counts) setCounts(res.counts);
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const review = async (id, decision) => {
    setBusyId(id);
    await reviewExpressShippingRequest(id, decision);
    setBusyId(null);
    try {
      window.dispatchEvent(new Event("admin-status-refresh"));
    } catch {}
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => {
          const count = Number(counts[item.countKey] || 0);
          const active = filter === item.id;
          return (
            <button
              key={item.id || "all"}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                active
                  ? "border-brand-navy bg-brand-navy text-white shadow-sm"
                  : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
              }`}
            >
              {item.label}
              <span
                className={`min-w-[1.25rem] rounded-full px-1.5 py-0.5 text-center text-[10px] ${
                  active ? "bg-white/20 text-white" : "bg-gray-100 text-gray-600"
                }`}
              >
                {count.toLocaleString("fa-IR")}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <Loader />
      ) : !rows.length ? (
        <div className="admin-card flex items-center gap-3 text-sm text-gray-500">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-400">
            <FlashOnOutlinedIcon />
          </span>
          درخواستی در این وضعیت یافت نشد.
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => {
            const meta = STATUS[row.express_shipping_status] || STATUS.pending;
            const StatusIcon = meta.Icon;
            return (
              <article
                key={row.id}
                className={`overflow-hidden rounded-2xl border shadow-sm ${meta.card}`}
              >
                <div className="flex flex-col gap-4 p-4 md:flex-row md:items-start md:justify-between md:p-5">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${meta.iconWrap}`}>
                      <PersonOutlineOutlinedIcon />
                    </span>
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-brand-navy">
                          {row.first_name} {row.last_name}
                        </h3>
                        <span className="rounded-md bg-white/70 px-1.5 py-0.5 text-[11px] font-medium text-gray-500">
                          #{row.id}
                        </span>
                      </div>
                      <p className="flex items-center gap-1.5 text-sm text-gray-700">
                        <PhoneOutlinedIcon sx={{ fontSize: 16 }} className="text-gray-400" />
                        {row.phone_number}
                      </p>
                      <p className="flex items-start gap-1.5 text-xs leading-6 text-gray-600">
                        <PlaceOutlinedIcon sx={{ fontSize: 16 }} className="mt-0.5 text-gray-400" />
                        <span>
                          {row.province} / {row.city}
                          {row.address ? ` — ${row.address}` : ""}
                          {row.post_code ? ` | کدپستی ${row.post_code}` : ""}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5 text-[11px] text-gray-500">
                        <AccessTimeOutlinedIcon sx={{ fontSize: 14 }} />
                        درخواست: {formatDate(row.express_shipping_requested_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-stretch gap-3 md:items-end">
                    <span
                      className={`inline-flex items-center justify-center gap-1 self-start rounded-full px-3 py-1 text-xs font-bold shadow-sm md:self-end ${meta.badge}`}
                    >
                      <StatusIcon sx={{ fontSize: 16 }} />
                      {meta.label}
                    </span>
                    {row.express_shipping_status === "pending" ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={() => review(row.id, "approved")}
                          className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                        >
                          تأیید
                        </button>
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={() => review(row.id, "rejected")}
                          className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700 disabled:opacity-60"
                        >
                          رد
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
