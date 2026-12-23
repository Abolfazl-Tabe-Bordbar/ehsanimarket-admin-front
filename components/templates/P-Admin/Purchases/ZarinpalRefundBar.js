"use client";

import React, { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import reverseZarinpalPayment from "@/funcs/reverseZarinpalPayment";

const REVERSE_WINDOW_MS = 30 * 60 * 1000;

function isZarinpalGateway(purchaseInfo) {
  const method = String(purchaseInfo?.payment_method || "gateway").toLowerCase();
  return method === "gateway" || method === "pickup";
}

function remainingMsFromPaidAt(paidAt) {
  const start = paidAt ? new Date(paidAt).getTime() : NaN;
  if (!Number.isFinite(start) || start <= 0) return 0;
  return Math.max(0, start + REVERSE_WINDOW_MS - Date.now());
}

function formatRemain(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function ZarinpalRefundBar({ purchaseInfo, onSuccess }) {
  const refundedAt = purchaseInfo?.zarinpal_refunded_at;
  const paidAt = purchaseInfo?.paid_at;
  const authority = String(purchaseInfo?.payment_authority || "").trim();
  const eligible = isZarinpalGateway(purchaseInfo) && Boolean(authority);

  const [remainMs, setRemainMs] = useState(() => remainingMsFromPaidAt(paidAt));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setRemainMs(remainingMsFromPaidAt(paidAt));
    if (refundedAt) return undefined;
    const t = setInterval(() => setRemainMs(remainingMsFromPaidAt(paidAt)), 1000);
    return () => clearInterval(t);
  }, [paidAt, refundedAt]);

  const canReverse = useMemo(
    () => eligible && !refundedAt && remainMs > 0,
    [eligible, refundedAt, remainMs]
  );

  if (!eligible) return null;

  const handleRefund = async () => {
    if (!canReverse || loading) return;
    const confirm = await Swal.fire({
      icon: "warning",
      title: "بازگشت وجه به کاربر؟",
      html: `<p class="text-sm text-gray-600">مبلغ سفارش #${purchaseInfo.id} از زرین‌پال به همان حساب پرداخت‌کننده برمی‌گردد. این کار فقط تا ۳۰ دقیقه بعد از پرداخت ممکن است.</p>`,
      showCancelButton: true,
      confirmButtonText: "بازگشت وجه",
      cancelButtonText: "انصراف",
      confirmButtonColor: "#b45309",
    });
    if (!confirm.isConfirmed) return;
    setLoading(true);
    const res = await reverseZarinpalPayment(purchaseInfo.id);
    setLoading(false);
    if (res?.status) onSuccess?.();
  };

  if (refundedAt) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5">
        <p className="text-xs font-bold text-emerald-900">وجه این سفارش به کاربر بازگردانده شد</p>
        <p className="text-[11px] text-emerald-800">
          {new Date(refundedAt).toLocaleString("fa-IR")}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5">
      <div className="min-w-0">
        <p className="text-xs font-bold text-amber-950">بازگشت وجه زرین‌پال</p>
        <p className="text-[11px] text-amber-800 mt-0.5">
          {remainMs > 0
            ? (
                <>
                  مهلت ریورس بدون کارمزد:{" "}
                  <bdi dir="ltr" className="font-mono font-bold">
                    {formatRemain(remainMs)}
                  </bdi>
                </>
              )
            : "مهلت ۳۰ دقیقه‌ای ریورس تمام شده است"}
        </p>
      </div>
      <button
        type="button"
        disabled={!canReverse || loading}
        onClick={handleRefund}
        className="admin-btn !py-2 !px-3 text-xs !bg-amber-700 !text-white hover:!bg-amber-800 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? "در حال بازگشت..." : "بازگشت وجه به کاربر"}
      </button>
    </div>
  );
}

export default ZarinpalRefundBar;
