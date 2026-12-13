"use client";

import React, { forwardRef } from "react";
import Image from "next/image";
import { faNum } from "@/utils/purchaseInvoice";

const th =
  "border border-[#bdbdbd] bg-[#f0f0f0] px-1.5 py-2 text-center font-bold text-[10px] text-[#333]";
const td = "border border-[#bdbdbd] px-1.5 py-2 align-middle text-[10px] text-[#222]";

const PurchaseInvoiceSheet = forwardRef(function PurchaseInvoiceSheet({ model }, ref) {
  if (!model) return null;

  return (
    <div
      ref={ref}
      dir="rtl"
      className="purchase-invoice-sheet mx-auto w-full max-w-[210mm] bg-white text-[#222] leading-relaxed p-6 sm:p-8 shadow-sm rounded-lg print:shadow-none print:rounded-none print:text-black"
    >
      <header className="flex items-start justify-between gap-4 mb-4 pb-3 border-b border-[#ccc]">
        <div className="flex gap-3 items-start min-w-0 flex-1">
          <div className="shrink-0 w-14 h-14 rounded-full border border-[#ddd] overflow-hidden bg-white flex items-center justify-center">
            <Image
              src="/images/logo-1.png"
              alt=""
              width={52}
              height={52}
              className="w-11 h-11 object-contain"
            />
          </div>
          <div className="min-w-0 text-[10px]">
            <p className="font-bold text-[11px] leading-5">{model.seller.name}</p>
            {model.seller.instagram ? (
              <p className="text-[#555] mt-1">{model.seller.instagram}</p>
            ) : null}
          </div>
        </div>
        <h1 className="text-2xl font-bold text-[#111] shrink-0 pt-1">فاکتور فروش</h1>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <PartyCard
          label="فروشنده"
          rows={[
            ["نام", model.seller.name],
            ["شماره تماس", model.seller.phone],
            ["آدرس", model.seller.address],
          ]}
        />
        <PartyCard
          label="خریدار"
          rows={[
            ["نام و نام خانوادگی", model.buyer.name],
            ["شماره موبایل", model.buyer.phone],
            ["کد پستی", model.buyer.postCode],
            [
              "آدرس",
              model.buyer.shipTo
                ? `ارسال به ${model.buyer.shipTo}`
                : model.buyer.address || "—",
            ],
          ]}
        />
      </div>

      <table className="w-full border-collapse border border-[#bdbdbd] mb-3">
        <thead>
          <tr>
            <th className={`${th} w-8`}>ردیف</th>
            <th className={th}>نام محصول</th>
            <th className={`${th} w-16`}>تعداد</th>
            <th className={`${th} w-24`}>مبلغ واحد (تومان)</th>
            <th className={`${th} w-24`}>مبلغ کل (تومان)</th>
            <th className={`${th} w-20`}>تخفیف (تومان)</th>
            <th className={`${th} w-28`}>مبلغ کل پس از تخفیف (تومان)</th>
          </tr>
        </thead>
        <tbody>
          {model.items.map((row) => (
            <tr key={row.index}>
              <td className={`${td} text-center`}>{faNum(row.index)}</td>
              <td className={td}>
                <span className="font-medium block">{row.name}</span>
                {row.variantLabel ? (
                  <span className="block text-[9px] text-[#666] mt-0.5">
                    تنوع: {row.variantLabel}
                  </span>
                ) : null}
              </td>
              <td className={`${td} text-center`}>{row.quantityLabel}</td>
              <td className={`${td} text-center`}>{faNum(row.unitPrice)}</td>
              <td className={`${td} text-center`}>{faNum(row.lineTotal)}</td>
              <td className={`${td} text-center`}>{faNum(row.lineDiscount)}</td>
              <td className={`${td} text-center font-bold`}>{faNum(row.lineTotalAfterDiscount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4" dir="ltr">
        <TotalsBox model={model} />
        <p className="text-[11px] text-[#333] sm:text-right sm:flex-1 sm:max-w-md" dir="rtl">
          <span className="font-bold">به حروف: </span>
          {model.amountInWords}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-6 text-[9px]">
        <MetaCell label="کد پیگیری" value={faNum(model.trackingCode)} />
        <MetaCell label="شناسه سفارش" value={faNum(model.orderId)} />
        <MetaCell label="روش پرداخت" value={model.paymentMethod} />
        <MetaCell label="زمان ثبت" value={model.issueDateTime} />
        <MetaCell label="روش ارسال" value={model.shippingMethodLabel} className="col-span-2 sm:col-span-1" />
      </div>

      <div className="grid grid-cols-2 gap-8 pt-4 text-[10px]">
        <SignatureBlock label="مهر و امضای فروشنده:" />
        <SignatureBlock label="مهر و امضای خریدار:" />
      </div>
    </div>
  );
});

function PartyCard({ label, rows }) {
  return (
    <div className="flex rounded-lg border border-[#ccc] overflow-hidden min-h-[110px] bg-white">
      <h2 className="w-9 shrink-0 bg-[#ebebeb] border-l border-[#ccc] flex items-center justify-center text-[11px] font-bold text-[#444] [writing-mode:vertical-rl] rotate-180">
        {label}
      </h2>
      <div className="flex-1 p-3 space-y-1.5 text-[10px]">
        {rows.map(([title, value]) => {
          const text = String(value || "").trim();
          if (!text) return null;
          return (
            <p key={title} className="leading-5">
              <span className="font-bold">{title}:</span> {text}
            </p>
          );
        })}
      </div>
    </div>
  );
}

function TotalsBox({ model }) {
  return (
    <div className="border border-[#bdbdbd] rounded-sm overflow-hidden w-full max-w-[220px] shrink-0 text-[10px]" dir="rtl">
      <div className="flex justify-between gap-4 px-3 py-2 border-b border-[#bdbdbd] bg-[#fafafa]">
        <span>جمع کل</span>
        <span className="font-bold">{faNum(model.productsSubtotal)}</span>
      </div>
      {model.shippingCost > 0 ? (
        <div className="flex justify-between gap-4 px-3 py-2 border-b border-[#bdbdbd]">
          <span>هزینه ارسال</span>
          <span>
            {faNum(model.shippingCost)} <span className="text-[9px]">+</span>
          </span>
        </div>
      ) : null}
      {model.pickupFee > 0 ? (
        <div className="flex justify-between gap-4 px-3 py-2 border-b border-[#bdbdbd]">
          <span>هزینه جمع‌آوری</span>
          <span>
            {faNum(model.pickupFee)} <span className="text-[9px]">+</span>
          </span>
        </div>
      ) : null}
      {model.discountAmount > 0 ? (
        <div className="flex justify-between gap-4 px-3 py-2 border-b border-[#bdbdbd] text-red-700">
          <span>تخفیف</span>
          <span>−{faNum(model.discountAmount)}</span>
        </div>
      ) : null}
      <div className="flex justify-between gap-4 px-3 py-2.5 font-bold text-[11px] bg-[#f5f5f5]">
        <span>مبلغ کل قابل پرداخت</span>
        <span>{faNum(model.grandTotal)}</span>
      </div>
      {model.loyaltySavings > 0 ? (
        <p className="px-3 py-2 text-[9px] text-[#666] border-t border-[#e0e0e0]" dir="rtl">
          سود امتیاز{model.loyaltyClassName ? ` (${model.loyaltyClassName})` : ""}:{" "}
          {faNum(model.loyaltySavings)} تومان (در قیمت کالا لحاظ شده)
        </p>
      ) : null}
    </div>
  );
}

function MetaCell({ label, value, className = "" }) {
  return (
    <div
      className={`border border-[#ccc] rounded-md px-2 py-2 bg-[#fafafa] text-center ${className}`}
    >
      <p className="text-[#888] mb-0.5">{label}</p>
      <p className="font-bold text-[#222] break-all">{value}</p>
    </div>
  );
}

function SignatureBlock({ label }) {
  return (
    <div>
      <p className="mb-8 text-[#444]">{label}</p>
      <div className="border-b border-dotted border-[#999] min-h-[1px]" />
    </div>
  );
}

export default PurchaseInvoiceSheet;