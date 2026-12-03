"use client";

import React, { useState } from "react";
import CloseIcon from "@mui/icons-material/Close";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import SmsOutlinedIcon from "@mui/icons-material/SmsOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import getCookie from "@/funcs/cookies/getCookie";
import rejectCashPayment from "@/funcs/rejectCashPayment";
import Loader from "@/components/modules/Loader";
import { TopRightToast } from "@/components/modules/Toast";

export default function CashRejectPaymentModal({
  order,
  rejectionReasons = [],
  onClose,
  onSuccess,
}) {
  const [selectedReasonId, setSelectedReasonId] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const selectedReason = rejectionReasons.find(
    (reason) => String(reason.id) === String(selectedReasonId)
  );

  const handleSubmit = async () => {
    if (!selectedReason) {
      setError("لطفاً یکی از دلایل رد را انتخاب کنید.");
      return;
    }

    setError("");
    setIsLoading(true);
    const res = await rejectCashPayment(
      getCookie("ramian-pakhsh-admin"),
      order.id,
      selectedReason.id
    );
    setIsLoading(false);

    if (res?.status) {
      TopRightToast.fire({
        icon: "success",
        title: res.message || "واریز نقدی رد شد",
      });
      onSuccess?.();
      onClose?.();
    }
  };

  return (
    <>
      {isLoading ? <Loader /> : null}
      <div className="admin-modal-overlay" onClick={onClose} role="presentation">
        <div
          className="admin-modal-panel !max-w-2xl !py-6 sm:!py-7"
          onClick={(event) => event.stopPropagation()}
          role="dialog"
          aria-labelledby="cash-reject-title"
          aria-modal="true"
        >
          <button
            type="button"
            className="admin-modal-close"
            onClick={onClose}
            aria-label="بستن"
          >
            <CloseIcon fontSize="small" />
          </button>

          <div className="space-y-5 pr-2 sm:pr-8">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600">
                <BlockOutlinedIcon fontSize="small" />
              </div>
              <div className="min-w-0">
                <h2
                  id="cash-reject-title"
                  className="text-lg font-bold text-brand-navy"
                >
                  رد واریز نقدی
                </h2>
                <p className="mt-1 text-sm text-gray-500 leading-6">
                  سفارش{" "}
                  <span className="font-bold text-brand-navy">#{order.id}</span>
                  {order.user?.first_name || order.user?.last_name
                    ? ` — ${order.user?.first_name || ""} ${order.user?.last_name || ""}`
                    : ""}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-3">
              <WarningAmberOutlinedIcon
                sx={{ fontSize: 20 }}
                className="text-amber-700 shrink-0 mt-0.5"
              />
              <p className="text-sm text-amber-950 leading-6">
                با تأیید رد، سفارش لغو می‌شود، موجودی کالاها برمی‌گردد و در صورت
                تنظیم، پیامک برای مشتری ارسال می‌شود.
              </p>
            </div>

            <div>
              <p className="text-sm font-bold text-brand-navy mb-3">
                دلیل رد را انتخاب کنید
              </p>
              <p className="mb-3 inline-flex items-center gap-1.5 rounded-lg border border-sky-100 bg-sky-50/80 px-2.5 py-1.5 text-xs text-sky-800 leading-5">
                <SmsOutlinedIcon sx={{ fontSize: 15 }} />
                متن پیام کاربر از بخش «دلایل رد خرید» خوانده می‌شود.
              </p>

              <div className="grid gap-2 max-h-[min(52vh,380px)] overflow-y-auto pr-1">
                {rejectionReasons.map((reason) => {
                  const isSelected =
                    String(selectedReasonId) === String(reason.id);

                  return (
                    <button
                      key={reason.id}
                      type="button"
                      onClick={() => {
                        setSelectedReasonId(String(reason.id));
                        setError("");
                      }}
                      className={`w-full rounded-xl border px-4 py-3 text-right transition-all ${
                        isSelected
                          ? "border-red-300 bg-white shadow-sm ring-2 ring-red-200"
                          : "border-gray-200 bg-gray-50/50 hover:border-red-200 hover:bg-white"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            isSelected
                              ? "border-red-500 bg-red-500"
                              : "border-gray-300 bg-white"
                          }`}
                        >
                          {isSelected ? (
                            <span className="h-1.5 w-1.5 rounded-full bg-white" />
                          ) : null}
                        </span>
                        <div className="min-w-0 space-y-1 text-right">
                          <p className="text-sm font-bold text-brand-navy leading-6">
                            {reason.admin_message}
                          </p>
                          <p className="text-xs text-gray-500 leading-5 line-clamp-2">
                            {reason.user_message}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedReason ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50/70 px-3 py-3">
                  <StorefrontOutlinedIcon
                    sx={{ fontSize: 18 }}
                    className="text-amber-700 mt-0.5 shrink-0"
                  />
                  <div className="min-w-0 text-right">
                    <p className="text-xs font-bold text-brand-navy">
                      یادداشت داخلی
                    </p>
                    <p className="mt-1 text-sm text-gray-600 leading-6">
                      {selectedReason.admin_message}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-3">
                  <InfoOutlinedIcon
                    sx={{ fontSize: 18 }}
                    className="text-brand-blue mt-0.5 shrink-0"
                  />
                  <div className="min-w-0 text-right">
                    <p className="text-xs font-bold text-brand-navy">
                      پیامک مشتری
                    </p>
                    <p className="mt-1 text-sm text-gray-600 leading-6">
                      {selectedReason.user_message}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {error ? (
              <p className="text-sm text-red-600 font-medium">{error}</p>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
              <button
                type="button"
                className="admin-btn !bg-red-600 !text-white hover:!bg-red-700 !py-2.5 !px-6 text-sm disabled:opacity-60"
                disabled={isLoading}
                onClick={handleSubmit}
              >
                رد سفارش و لغو واریز
              </button>
              <button
                type="button"
                className="admin-btn-secondary !py-2.5 !px-6 text-sm"
                disabled={isLoading}
                onClick={onClose}
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}