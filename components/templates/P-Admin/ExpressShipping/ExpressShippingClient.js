"use client";

import { useCallback, useEffect, useState } from "react";
import Loader from "@/components/modules/Loader";
import { getExpressShippingRequests, reviewExpressShippingRequest } from "@/funcs/expressShipping";

const FILTERS = [
  { id: "", label: "همه" },
  { id: "pending", label: "در انتظار" },
  { id: "approved", label: "تأییدشده" },
  { id: "rejected", label: "ردشده" },
];

const STATUS = {
  pending: { label: "در انتظار بررسی", className: "bg-amber-50 text-amber-800 border-amber-200" },
  approved: { label: "تأیید شده", className: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  rejected: { label: "رد شده", className: "bg-rose-50 text-rose-800 border-rose-200" },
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
  const [filter, setFilter] = useState("pending");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await getExpressShippingRequests(filter);
    setRows(Array.isArray(res?.body) ? res.body : []);
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const review = async (id, decision) => {
    setBusyId(id);
    await reviewExpressShippingRequest(id, decision);
    setBusyId(null);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id || "all"}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
              filter === item.id
                ? "border-brand-navy bg-brand-navy text-white"
                : "border-gray-200 bg-white text-gray-600"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Loader />
      ) : !rows.length ? (
        <div className="admin-card text-sm text-gray-500">درخواستی یافت نشد.</div>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => {
            const meta = STATUS[row.express_shipping_status] || STATUS.pending;
            return (
              <div key={row.id} className="admin-card space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-brand-navy">
                      {row.first_name} {row.last_name}
                      <span className="mr-2 text-xs font-medium text-gray-400">#{row.id}</span>
                    </p>
                    <p className="mt-1 text-sm text-gray-600">{row.phone_number}</p>
                    <p className="mt-1 text-xs leading-6 text-gray-500">
                      {row.province} / {row.city}
                      {row.address ? ` — ${row.address}` : ""}
                    </p>
                    <p className="text-[11px] text-gray-400">
                      درخواست: {formatDate(row.express_shipping_requested_at)}
                    </p>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs font-bold ${meta.className}`}>
                    {meta.label}
                  </span>
                </div>
                {row.express_shipping_status === "pending" ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId === row.id}
                      onClick={() => review(row.id, "approved")}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
                    >
                      تأیید
                    </button>
                    <button
                      type="button"
                      disabled={busyId === row.id}
                      onClick={() => review(row.id, "rejected")}
                      className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
                    >
                      رد
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
