"use client";

import React, { forwardRef } from "react";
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
      className="purchase-invoice-sheet mx-auto bg-white text-[#222] leading-relaxed p-6 shadow-sm rounded-lg print:shadow-none print:rounded-none print:text-black"
      style={{ width: "794px", maxWidth: "100%", boxSizing: "border-box" }}
    >
      <table className="w-full border-collapse mb-4 pb-3 border-b border-[#ccc]">
        <tbody>
          <tr>
            <td className="align-top">
              <table className="border-collapse">
                <tbody>
                  <tr>
                    <td className="align-middle pr-3">
                      <div className="w-14 h-14 rounded-full border border-[#ddd] overflow-hidden bg-white text-center leading-[52px]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/logo-1.png"
                          alt=""
                          width={44}
                          height={44}
                          className="inline-block align-middle w-11 h-11 object-contain"
                        />
                      </div>
                    </td>
                    <td className="align-middle text-[10px]">
                      <p className="font-bold text-[11px] leading-5 m-0">{model.seller.name}</p>
                      {model.seller.instagram ? (
                        <p className="text-[#555] mt-1 m-0">{model.seller.instagram}</p>
                      ) : null}
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
            <td className="align-top text-left whitespace-nowrap pr-0" style={{ width: "160px" }}>
              <h1 className="text-2xl font-bold text-[#111] m-0">فاکتور فروش</h1>
            </td>
          </tr>
        </tbody>
      </table>

      <table className="w-full border-collapse mb-4">
        <tbody>
          <tr>
            <td className="align-top w-1/2 pl-1.5">
              <PartyCard
                label="فروشنده"
                rows={[
                  ["نام", model.seller.name],
                  ["شماره تماس", model.seller.phone],
                  ["آدرس", model.seller.address],
                ]}
              />
            </td>
            <td className="align-top w-1/2 pr-1.5">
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
            </td>
          </tr>
        </tbody>
      </table>

      <table className="w-full border-collapse border border-[#bdbdbd] mb-3">
        <thead>
          <tr>
            <th className={`${th}`} style={{ width: "32px" }}>
              ردیف
            </th>
            <th className={th}>نام محصول</th>
            <th className={th} style={{ width: "56px" }}>
              تعداد
            </th>
            <th className={th} style={{ width: "72px" }}>
              مبلغ واحد (تومان)
            </th>
            <th className={th} style={{ width: "72px" }}>
              مبلغ کل (تومان)
            </th>
            <th className={th} style={{ width: "56px" }}>
              تخفیف (تومان)
            </th>
            <th className={th} style={{ width: "88px" }}>
              مبلغ کل پس از تخفیف (تومان)
            </th>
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

      <table className="w-full border-collapse mb-4" dir="ltr">
        <tbody>
          <tr>
            <td className="align-top" style={{ width: "230px", verticalAlign: "top" }}>
              <TotalsBox model={model} />
            </td>
            <td className="align-top px-3" dir="rtl" style={{ verticalAlign: "top" }}>
              <p className="text-[11px] text-[#333] m-0 leading-6">
                <span className="font-bold">به حروف: </span>
                {model.amountInWords}
              </p>
            </td>
          </tr>
        </tbody>
      </table>

      <table className="w-full border-collapse mb-6 text-[9px]">
        <tbody>
          <tr>
            <MetaCellTd label="کد پیگیری" value={faNum(model.trackingCode)} />
            <MetaCellTd label="شناسه سفارش" value={faNum(model.orderId)} />
            <MetaCellTd label="روش پرداخت" value={model.paymentMethod} />
            <MetaCellTd label="زمان ثبت" value={model.issueDateTime} />
            <MetaCellTd label="روش ارسال" value={model.shippingMethodLabel} />
          </tr>
        </tbody>
      </table>

      <table className="w-full border-collapse pt-4 text-[10px]">
        <tbody>
          <tr>
            <td className="align-top w-1/2 pr-4">
              <SignatureBlock label="مهر و امضای فروشنده:" />
            </td>
            <td className="align-top w-1/2 pl-4">
              <SignatureBlock label="مهر و امضای خریدار:" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
});

function PartyCard({ label, rows }) {
  return (
    <table
      className="w-full border border-[#ccc] border-collapse rounded-lg overflow-hidden bg-white"
      style={{ minHeight: "110px" }}
    >
      <tbody>
        <tr>
          <td
            className="bg-[#ebebeb] border-l border-[#ccc] text-center align-middle"
            style={{ width: "32px", verticalAlign: "middle" }}
          >
            <VerticalLabel text={label} />
          </td>
          <td
            className="align-top p-3 text-[10px] bg-white"
            style={{ verticalAlign: "top" }}
          >
            {rows.map(([title, value]) => {
              const text = String(value || "").trim();
              if (!text) return null;
              return (
                <p key={title} className="leading-5 m-0 mb-1.5 last:mb-0">
                  <span className="font-bold">{title}:</span> {text}
                </p>
              );
            })}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** بدون writing-mode — برای html2pdf پایدارتر است */
function VerticalLabel({ text }) {
  return (
    <div className="py-2 px-0.5">
      {String(text)
        .split("")
        .map((ch, i) => (
          <span
            key={`${ch}-${i}`}
            className="block text-[11px] font-bold text-[#444] leading-4"
          >
            {ch}
          </span>
        ))}
    </div>
  );
}

function TotalsBox({ model }) {
  return (
    <table
      className="border border-[#bdbdbd] border-collapse text-[10px]"
      dir="rtl"
      style={{ width: "220px" }}
    >
      <tbody>
        <tr className="bg-[#fafafa]">
          <td className="px-3 py-2 border-b border-[#bdbdbd]">جمع کل</td>
          <td className="px-3 py-2 border-b border-[#bdbdbd] text-left font-bold whitespace-nowrap">
            {faNum(model.productsSubtotal)}
          </td>
        </tr>
        {model.shippingCost > 0 ? (
          <tr>
            <td className="px-3 py-2 border-b border-[#bdbdbd]">هزینه ارسال</td>
            <td className="px-3 py-2 border-b border-[#bdbdbd] text-left whitespace-nowrap">
              {faNum(model.shippingCost)} +
            </td>
          </tr>
        ) : null}
        {model.pickupFee > 0 ? (
          <tr>
            <td className="px-3 py-2 border-b border-[#bdbdbd]">هزینه جمع‌آوری</td>
            <td className="px-3 py-2 border-b border-[#bdbdbd] text-left whitespace-nowrap">
              {faNum(model.pickupFee)} +
            </td>
          </tr>
        ) : null}
        {model.discountAmount > 0 ? (
          <tr className="text-red-700">
            <td className="px-3 py-2 border-b border-[#bdbdbd]">تخفیف</td>
            <td className="px-3 py-2 border-b border-[#bdbdbd] text-left whitespace-nowrap">
              −{faNum(model.discountAmount)}
            </td>
          </tr>
        ) : null}
        <tr className="bg-[#f5f5f5] font-bold text-[11px]">
          <td className="px-3 py-2.5">مبلغ کل قابل پرداخت</td>
          <td className="px-3 py-2.5 text-left whitespace-nowrap">{faNum(model.grandTotal)}</td>
        </tr>
        {model.loyaltySavings > 0 ? (
          <tr>
            <td colSpan={2} className="px-3 py-2 text-[9px] text-[#666] border-t border-[#e0e0e0]">
              سود امتیاز{model.loyaltyClassName ? ` (${model.loyaltyClassName})` : ""}:{" "}
              {faNum(model.loyaltySavings)} تومان (در قیمت کالا لحاظ شده)
            </td>
          </tr>
        ) : null}
      </tbody>
    </table>
  );
}

function MetaCellTd({ label, value }) {
  return (
    <td className="align-top p-1" style={{ width: "20%" }}>
      <div className="border border-[#ccc] rounded-md px-2 py-2 bg-[#fafafa] text-center h-full box-border">
        <p className="text-[#888] mb-1 m-0 leading-4">{label}</p>
        <p className="font-bold text-[#222] m-0 leading-4 break-words">{value}</p>
      </div>
    </td>
  );
}

function SignatureBlock({ label }) {
  return (
    <div>
      <p className="mb-8 text-[#444] m-0">{label}</p>
      <div className="border-b border-dotted border-[#999]" style={{ height: "1px" }} />
    </div>
  );
}

export default PurchaseInvoiceSheet;