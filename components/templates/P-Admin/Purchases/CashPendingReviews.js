"use client";

import React, { useEffect, useState } from "react";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import getCookie from "@/funcs/cookies/getCookie";
import getCashPendingReviews from "@/funcs/getCashPendingReviews";
import confirmCashPayment from "@/funcs/confirmCashPayment";
import { uploadUrl } from "@/data/variables";
import Swal from "sweetalert2";

export default function CashPendingReviews({ onConfirmed }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = () => {
    setLoading(true);
    getCashPendingReviews(getCookie("ramian-pakhsh-admin")).then((res) => {
      setRows(res?.status && Array.isArray(res.data) ? res.data : []);
      setLoading(false);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const confirm = async (order) => {
    const result = await Swal.fire({
      icon: "question",
      title: "تأیید واریز نقدی؟",
      html: `سفارش <strong>#${order.id}</strong> برای <strong>${order.user?.first_name || ""} ${order.user?.last_name || ""}</strong><br/>مبلغ: ${Number(order.total_price || 0).toLocaleString("fa-IR")} تومان`,
      showCancelButton: true,
      confirmButtonText: "تأیید پرداخت",
      cancelButtonText: "انصراف",
    });
    if (!result.isConfirmed) return;

    setBusyId(order.id);
    const res = await confirmCashPayment(getCookie("ramian-pakhsh-admin"), order.id);
    setBusyId(null);
    if (res?.status) {
      Swal.fire({ icon: "success", title: res.message || "تأیید شد", timer: 2000, showConfirmButton: false });
      load();
      onConfirmed?.();
    }
  };

  if (loading) {
    return (
      <div className="mb-5 rounded-2xl border border-amber-100 bg-amber-50/50 p-4 text-sm text-amber-800">
        در حال بررسی واریزهای نقدی...
      </div>
    );
  }

  if (!rows.length) return null;

  return (
    <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 md:p-5 space-y-4">
      <div className="flex items-center gap-2 text-amber-900 font-bold">
        <AccountBalanceWalletOutlinedIcon sx={{ fontSize: 20 }} />
        در انتظار تأیید واریز نقدی ({rows.length.toLocaleString("fa-IR")})
      </div>
      <div className="space-y-3">
        {rows.map((order) => {
          const receiptUrl = order.cash_receipt_path ? `${uploadUrl}/${order.cash_receipt_path}` : null;
          const seller = order.seller;
          return (
            <div key={order.id} className="rounded-xl border border-white bg-white p-3 md:p-4 flex flex-col md:flex-row gap-3 md:items-center">
              <div className="flex-1 space-y-1 text-sm">
                <p className="font-bold text-brand-navy">
                  سفارش #{order.id} — {order.user?.first_name} {order.user?.last_name}
                </p>
                <p className="text-gray-600">
                  مبلغ: {Number(order.total_price || 0).toLocaleString("fa-IR")} تومان
                  {seller ? ` • فروشنده: ${seller.first_name} ${seller.last_name}` : ""}
                </p>
                {receiptUrl ? (
                  <a href={receiptUrl} target="_blank" rel="noopener noreferrer" className="text-brand-blue font-bold hover:underline">
                    مشاهده رسید واریز
                  </a>
                ) : null}
              </div>
              <button
                type="button"
                disabled={busyId === order.id}
                onClick={() => confirm(order)}
                className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {busyId === order.id ? "..." : "تأیید پرداخت نقدی"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}