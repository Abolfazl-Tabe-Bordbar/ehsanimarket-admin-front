"use client";

import React, { useEffect, useState } from "react";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import getCookie from "@/funcs/cookies/getCookie";
import getCashPendingReviews from "@/funcs/getCashPendingReviews";
import confirmCashPayment from "@/funcs/confirmCashPayment";
import rejectCashPayment from "@/funcs/rejectCashPayment";
import getRejectionReasons from "@/funcs/getRejectionReasons";
import { uploadUrl } from "@/data/variables";
import { formatOrderItemQuantityFa } from "@/funcs/priceBasisDisplay";
import Swal from "sweetalert2";

function notifyAdminStatusRefresh() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("admin-status-refresh"));
  }
}

export default function CashPendingReviews({ onConfirmed }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [rejectionReasons, setRejectionReasons] = useState([]);

  const load = () => {
    setLoading(true);
    getCashPendingReviews(getCookie("ramian-pakhsh-admin")).then((res) => {
      setRows(res?.status && Array.isArray(res.data) ? res.data : []);
      setLoading(false);
    });
  };

  useEffect(() => {
    load();
    getRejectionReasons(getCookie("ramian-pakhsh-admin")).then((res) => {
      setRejectionReasons(res?.body || []);
    });
  }, []);

  const reject = async (order) => {
    if (!rejectionReasons.length) {
      await Swal.fire({
        icon: "warning",
        title: "دلیلی برای رد ثبت نشده",
        text: "ابتدا از بخش «دلایل رد خرید» حداقل یک دلیل تعریف کنید.",
        confirmButtonText: "متوجه شدم",
      });
      return;
    }

    const inputOptions = Object.fromEntries(
      rejectionReasons.map((reason) => [
        String(reason.id),
        String(reason.admin_message || "").slice(0, 120),
      ])
    );

    const picked = await Swal.fire({
      icon: "warning",
      title: "رد واریز نقدی",
      html: `سفارش <strong>#${order.id}</strong> لغو می‌شود و موجودی برمی‌گردد.<br/>دلیل رد را انتخاب کنید:`,
      input: "select",
      inputOptions,
      inputPlaceholder: "انتخاب دلیل",
      showCancelButton: true,
      confirmButtonText: "رد سفارش",
      cancelButtonText: "انصراف",
      confirmButtonColor: "#dc2626",
      inputValidator: (value) => (!value ? "انتخاب دلیل الزامی است" : undefined),
    });

    if (!picked.isConfirmed || !picked.value) return;

    const selected = rejectionReasons.find((r) => String(r.id) === String(picked.value));
    const preview = selected?.user_message
      ? `<p class="text-sm text-gray-600 mt-3 text-right">پیامک مشتری:<br/>${selected.user_message}</p>`
      : "";

    const sure = await Swal.fire({
      icon: "question",
      title: "تأیید رد؟",
      html: preview,
      showCancelButton: true,
      confirmButtonText: "بله، رد شود",
      cancelButtonText: "انصراف",
      confirmButtonColor: "#dc2626",
    });
    if (!sure.isConfirmed) return;

    setBusyId(order.id);
    const res = await rejectCashPayment(getCookie("ramian-pakhsh-admin"), order.id, picked.value);
    setBusyId(null);

    if (res?.status) {
      Swal.fire({ icon: "success", title: res.message || "رد شد", timer: 2200, showConfirmButton: false });
      load();
      notifyAdminStatusRefresh();
      onConfirmed?.();
    }
  };

  const confirm = async (order) => {
    const itemsHtml =
      Array.isArray(order.orderItems) && order.orderItems.length
        ? `<ul style="text-align:right;margin:8px 0;padding-right:1rem;font-size:13px">${order.orderItems
            .map(
              (item) =>
                `<li>${item.product_name} — ${Number(item.total_price || 0).toLocaleString("fa-IR")} تومان</li>`
            )
            .join("")}</ul>`
        : "";

    const result = await Swal.fire({
      icon: "question",
      title: "تأیید واریز نقدی؟",
      html: `سفارش <strong>#${order.id}</strong> برای <strong>${order.user?.first_name || ""} ${order.user?.last_name || ""}</strong><br/>مبلغ: ${Number(order.total_price || 0).toLocaleString("fa-IR")} تومان${itemsHtml}`,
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
      notifyAdminStatusRefresh();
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
          const items = Array.isArray(order.orderItems) ? order.orderItems : [];
          const shipping = Number(order.shipping_cost || 0);
          const itemsSubtotal = items.reduce(
            (sum, item) => sum + Number(item.total_price || item.product_price * item.count || 0),
            0
          );

          return (
            <div
              key={order.id}
              className="rounded-xl border border-white bg-white p-3 md:p-4 flex flex-col lg:flex-row gap-4 lg:items-start"
            >
              <div className="flex-1 space-y-2 text-sm min-w-0">
                <p className="font-bold text-brand-navy">
                  سفارش #{order.id} — {order.user?.first_name} {order.user?.last_name}
                </p>
                <p className="text-gray-600">
                  جمع کل: {Number(order.total_price || 0).toLocaleString("fa-IR")} تومان
                  {seller ? ` • فروشنده: ${seller.first_name} ${seller.last_name}` : ""}
                </p>
                {items.length > 0 ? (
                  <div className="rounded-lg border border-gray-100 bg-gray-50/80 p-3 space-y-2">
                    <p className="text-xs font-bold text-gray-600">اقلام سفارش</p>
                    <ul className="space-y-1.5">
                      {items.map((item) => (
                        <li
                          key={item.id}
                          className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs text-gray-800"
                        >
                          <span className="font-medium">
                            {item.product_name}
                            <span className="text-gray-500 font-normal mr-1">
                              ({formatOrderItemQuantityFa(item)} ×{" "}
                              {Number(item.product_price || 0).toLocaleString("fa-IR")} تومان)
                            </span>
                          </span>
                          <span className="font-bold text-brand-navy shrink-0">
                            {Number(item.total_price || 0).toLocaleString("fa-IR")} تومان
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="border-t border-gray-200 pt-2 space-y-0.5 text-xs text-gray-600">
                      <div className="flex justify-between">
                        <span>جمع کالا</span>
                        <span>{itemsSubtotal.toLocaleString("fa-IR")} تومان</span>
                      </div>
                      {shipping > 0 ? (
                        <div className="flex justify-between">
                          <span>هزینه ارسال</span>
                          <span>{shipping.toLocaleString("fa-IR")} تومان</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
                {receiptUrl ? (
                  <a
                    href={receiptUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-brand-blue font-bold hover:underline"
                  >
                    مشاهده رسید واریز
                  </a>
                ) : null}
              </div>
              <div className="flex flex-col sm:flex-row gap-2 shrink-0 w-full lg:w-auto">
                <button
                  type="button"
                  disabled={busyId === order.id}
                  onClick={() => reject(order)}
                  className="rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-60"
                >
                  رد واریز
                </button>
                <button
                  type="button"
                  disabled={busyId === order.id}
                  onClick={() => confirm(order)}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {busyId === order.id ? "..." : "تأیید پرداخت نقدی"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}