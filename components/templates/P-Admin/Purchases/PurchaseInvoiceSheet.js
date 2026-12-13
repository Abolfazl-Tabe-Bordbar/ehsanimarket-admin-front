"use client";

import React, { forwardRef } from "react";
import { faNum } from "@/utils/purchaseInvoice";

const PurchaseInvoiceSheet = forwardRef(function PurchaseInvoiceSheet({ model }, ref) {
  if (!model) return null;

  return (
    <div ref={ref} dir="rtl" className="inv-sheet">
      <table className="inv-header">
        <tbody>
          <tr>
            <td className="inv-header-brand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/logo-1.png" alt="" className="inv-logo" />
              <div>
                <div className="inv-shop-name">{model.seller.name}</div>
                {model.seller.instagram ? (
                  <div className="inv-shop-ig">{model.seller.instagram}</div>
                ) : null}
              </div>
            </td>
            <td className="inv-header-title">فاکتور فروش</td>
          </tr>
        </tbody>
      </table>

      <table className="inv-parties">
        <tbody>
          <tr>
            <td className="inv-party-cell">
              <PartyCard
                label="فروشنده"
                rows={[
                  ["نام", model.seller.name],
                  ["شماره تماس", model.seller.phone],
                  ["آدرس", model.seller.address],
                ]}
              />
            </td>
            <td className="inv-party-cell">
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

      <table className="inv-items">
        <thead>
          <tr>
            <th className="c-idx">ردیف</th>
            <th>نام محصول</th>
            <th className="c-qty">تعداد</th>
            <th className="c-num">مبلغ واحد (تومان)</th>
            <th className="c-num">مبلغ کل (تومان)</th>
            <th className="c-num">تخفیف (تومان)</th>
            <th className="c-num">مبلغ کل پس از تخفیف (تومان)</th>
          </tr>
        </thead>
        <tbody>
          {model.items.map((row) => (
            <tr key={row.index}>
              <td className="c-idx">{faNum(row.index)}</td>
              <td>
                {row.name}
                {row.variantLabel ? (
                  <span className="inv-variant">تنوع: {row.variantLabel}</span>
                ) : null}
              </td>
              <td className="c-qty">{row.quantityLabel}</td>
              <td className="c-num">{faNum(row.unitPrice)}</td>
              <td className="c-num">{faNum(row.lineTotal)}</td>
              <td className="c-num">{faNum(row.lineDiscount)}</td>
              <td className="c-num">{faNum(row.lineTotalAfterDiscount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <table className="inv-summary-wrap">
        <tbody>
          <tr>
            <td className="inv-words">
              <strong>به حروف: </strong>
              {model.amountInWords}
            </td>
            <td className="inv-totals-cell">
              <TotalsBox model={model} />
            </td>
          </tr>
        </tbody>
      </table>

      <table className="inv-meta">
        <tbody>
          <tr>
            <MetaCell label="کد پیگیری" value={model.trackingCode} />
            <MetaCell label="شناسه سفارش" value={faNum(model.orderId)} />
            <MetaCell label="روش پرداخت" value={model.paymentMethod} />
            <MetaCell label="زمان ثبت" value={model.issueDateTime} />
            <MetaCell label="روش ارسال" value={model.shippingMethodLabel} />
          </tr>
        </tbody>
      </table>

      <table className="inv-signs">
        <tbody>
          <tr>
            <td>
              مهر و امضای فروشنده:
              <div className="inv-sign-line" />
            </td>
            <td>
              مهر و امضای خریدار:
              <div className="inv-sign-line" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
});

function PartyCard({ label, rows }) {
  return (
    <table className="inv-party">
      <tbody>
        <tr>
          <td className="inv-party-label">
            {label.split("").map((ch, i) => (
              <span key={`${ch}-${i}`}>
                {ch}
                {i < label.length - 1 ? <br /> : null}
              </span>
            ))}
          </td>
          <td className="inv-party-body">
            {rows.map(([title, value]) => {
              const text = String(value || "").trim();
              if (!text) return null;
              return (
                <div key={title} className="inv-party-row">
                  <strong>{title}:</strong> {text}
                </div>
              );
            })}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function TotalsBox({ model }) {
  return (
    <table className="inv-totals">
      <tbody>
        <tr>
          <td>جمع کل</td>
          <td>{faNum(model.productsSubtotal)}</td>
        </tr>
        {model.shippingCost > 0 ? (
          <tr>
            <td>هزینه ارسال</td>
            <td>{faNum(model.shippingCost)} +</td>
          </tr>
        ) : null}
        {model.pickupFee > 0 ? (
          <tr>
            <td>هزینه جمع‌آوری</td>
            <td>{faNum(model.pickupFee)} +</td>
          </tr>
        ) : null}
        {model.discountAmount > 0 ? (
          <tr>
            <td>تخفیف</td>
            <td>−{faNum(model.discountAmount)}</td>
          </tr>
        ) : null}
        <tr className="inv-grand">
          <td>مبلغ کل قابل پرداخت</td>
          <td>{faNum(model.grandTotal)}</td>
        </tr>
        {model.loyaltySavings > 0 ? (
          <tr>
            <td colSpan={2} className="inv-loyalty">
              سود امتیاز{model.loyaltyClassName ? ` (${model.loyaltyClassName})` : ""}:{" "}
              {faNum(model.loyaltySavings)} تومان (در قیمت کالا لحاظ شده)
            </td>
          </tr>
        ) : null}
      </tbody>
    </table>
  );
}

function MetaCell({ label, value }) {
  return (
    <td>
      <div className="inv-meta-box">
        <div className="inv-meta-label">{label}</div>
        <div className="inv-meta-value">{value || "—"}</div>
      </div>
    </td>
  );
}

export default PurchaseInvoiceSheet;