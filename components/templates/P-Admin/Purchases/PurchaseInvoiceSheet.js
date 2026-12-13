"use client";

import React, { forwardRef } from "react";
import Image from "next/image";
import { faNum } from "@/utils/purchaseInvoice";

const cell = "border border-gray-400 px-2 py-1.5 align-middle";
const th = `${cell} bg-gray-100 font-bold text-[11px] text-center`;

const PurchaseInvoiceSheet = forwardRef(function PurchaseInvoiceSheet({ model }, ref) {
  if (!model) return null;

  return (
    <div
      ref={ref}
      dir="rtl"
      className="purchase-invoice-sheet mx-auto w-full max-w-[210mm] bg-white text-gray-900 text-[11px] leading-6 print:text-black"
      style={{ fontFamily: "Tahoma, Vazirmatn, sans-serif" }}
    >
      <InvoiceHeader model={model} />

      <table className="w-full border-collapse border border-gray-400 mb-3 text-[11px]">
        <tbody>
          <tr>
            <td className={`${cell} w-1/2 align-top`} colSpan={1}>
              <p className="font-bold text-xs mb-2 border-b border-gray-300 pb-1">فروشنده</p>
              <p className="font-bold">{model.seller.name}</p>
              {model.seller.address ? <p className="mt-1">{model.seller.address}</p> : null}
              {model.seller.phone ? <p className="mt-1">تلفن: {model.seller.phone}</p> : null}
              {model.seller.email ? <p className="mt-0.5">ایمیل: {model.seller.email}</p> : null}
            </td>
            <td className={`${cell} w-1/2 align-top`}>
              <p className="font-bold text-xs mb-2 border-b border-gray-300 pb-1">خریدار</p>
              <p className="font-bold">{model.buyer.name}</p>
              <p className="mt-1">تلفن: {model.buyer.phone}</p>
              <p className="mt-1">
                استان / شهر: {model.buyer.province} — {model.buyer.city}
              </p>
              <p className="mt-1">آدرس: {model.buyer.address}</p>
              <p className="mt-1">کد پستی: {model.buyer.postCode}</p>
            </td>
          </tr>
        </tbody>
      </table>

      <table className="w-full border-collapse border border-gray-400 mb-4">
        <thead>
          <tr>
            <th className={`${th} w-10`}>ردیف</th>
            <th className={th}>شرح کالا / خدمت</th>
            <th className={`${th} w-24`}>تعداد</th>
            <th className={`${th} w-28`}>فی (تومان)</th>
            <th className={`${th} w-32`}>مبلغ (تومان)</th>
          </tr>
        </thead>
        <tbody>
          {model.items.map((row) => (
            <tr key={row.index}>
              <td className={`${cell} text-center`}>{faNum(row.index)}</td>
              <td className={cell}>
                <span className="font-medium">{row.name}</span>
                {row.basis > 1 ? (
                  <span className="block text-[10px] text-gray-600 mt-0.5">
                    قیمت هر {faNum(row.basis)} عدد: {faNum(row.bundlePrice)} تومان
                  </span>
                ) : null}
              </td>
              <td className={`${cell} text-center text-[10px]`}>{row.quantityLabel}</td>
              <td className={`${cell} text-left dir-ltr text-center`}>{faNum(row.unitPrice)}</td>
              <td className={`${cell} text-left dir-ltr text-center font-bold`}>
                {faNum(row.lineTotal)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex flex-col items-end gap-1 text-[11px] mb-4">
        <SummaryRow label={`جمع کالاها (${faNum(model.items.length)} قلم)`} value={model.productsSubtotal} />
        {model.shippingCost > 0 ? (
          <SummaryRow label="هزینه ارسال پستی" value={model.shippingCost} />
        ) : null}
        {model.pickupFee > 0 ? (
          <SummaryRow label="هزینه جمع‌آوری (تحویل حضوری)" value={model.pickupFee} />
        ) : null}
        {model.discountAmount > 0 ? (
          <SummaryRow label="تخفیف" value={-model.discountAmount} accent="text-red-700" />
        ) : null}
        {model.loyaltySavings > 0 ? (
          <p className="text-[10px] text-gray-600 w-full max-w-xs text-left">
            سود امتیاز{model.loyaltyClassName ? ` (${model.loyaltyClassName})` : ""}:{" "}
            {faNum(model.loyaltySavings)} تومان (در قیمت کالا لحاظ شده)
          </p>
        ) : null}
        <div className="flex justify-between gap-8 border-t-2 border-gray-800 pt-2 mt-2 w-full max-w-xs font-bold text-sm">
          <span>جمع کل قابل پرداخت</span>
          <span>{faNum(model.grandTotal)} تومان</span>
        </div>
      </div>

      <div className="border border-gray-300 rounded-lg p-3 text-[10px] text-gray-700 space-y-1">
        <p>
          <span className="font-bold">روش تحویل:</span> {model.deliveryLabel}
        </p>
        <p>
          <span className="font-bold">روش پرداخت:</span> {model.paymentMethod}
          {model.paymentRef ? ` — پیگیری: ${model.paymentRef}` : ""}
        </p>
        <p className="text-gray-500 pt-2 border-t border-gray-200 mt-2">
          این صورتحساب به‌صورت الکترونیکی از سامانه فروشگاه صادر شده و بدون مهر فیزیکی معتبر است.
        </p>
      </div>
    </div>
  );
});

function SummaryRow({ label, value, accent = "" }) {
  return (
    <div className={`flex justify-between gap-6 w-full max-w-xs ${accent}`}>
      <span>{label}</span>
      <span>
        {value < 0 ? "−" : ""}
        {faNum(Math.abs(value))} تومان
      </span>
    </div>
  );
}

function InvoiceHeader({ model }) {
  return (
    <div className="text-center mb-4 pb-3 border-b-2 border-gray-800">
      <div className="flex justify-center mb-2">
        <Image src="/images/logo-1.png" alt="" width={120} height={48} className="h-10 w-auto object-contain" />
      </div>
      <h1 className="text-base font-bold">{model.seller.name}</h1>
      <p className="text-sm font-bold mt-2">صورتحساب فروش کالا و خدمات</p>
      <div className="flex flex-wrap justify-center gap-4 mt-3 text-[11px] text-gray-700">
        <span>
          شماره فاکتور: <strong className="text-gray-900">{faNum(model.invoiceNumber)}</strong>
        </span>
        <span>
          شماره سفارش: <strong className="text-gray-900">{faNum(model.orderId)}</strong>
        </span>
        <span>
          تاریخ: <strong className="text-gray-900">{model.issueDate}</strong>
        </span>
      </div>
    </div>
  );
}

export default PurchaseInvoiceSheet;