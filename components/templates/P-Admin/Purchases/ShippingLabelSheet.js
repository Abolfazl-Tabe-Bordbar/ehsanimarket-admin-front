"use client";

import React, { forwardRef } from "react";
import { faNum } from "@/utils/shippingLabel";

const ShippingLabelSheet = forwardRef(function ShippingLabelSheet({ model }, ref) {
  if (!model) return null;

  return (
    <div ref={ref} dir="rtl" className="ship-label-sheet">
      <table className="ship-label-table">
        <tbody>
          <tr>
            <td className="ship-label-main">
              <PartyBlock
                titlePrefix="فرستنده"
                name={model.seller.name}
                province={model.seller.province}
                city={model.seller.city}
                address={model.seller.address}
                phone={model.seller.phone}
                postCode={model.seller.postCode}
              />
            </td>
            <td className="ship-label-side">
              <div className="ship-label-logo-box">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={model.seller.logoSrc} alt="" className="ship-label-logo" />
                {model.seller.instagram ? (
                  <div className="ship-label-ig">{model.seller.instagram}</div>
                ) : null}
              </div>
            </td>
          </tr>
          <tr>
            <td className="ship-label-main">
              <PartyBlock
                titlePrefix="گیرنده"
                name={model.buyer.name}
                province={model.buyer.province}
                city={model.buyer.city}
                address={model.buyer.address}
                phone={model.buyer.phone}
                postCode={model.buyer.postCode}
              />
            </td>
            <td className="ship-label-side">
              <div className="ship-label-sticker">محل نصب لیبل</div>
            </td>
          </tr>
          <tr>
            <td className="ship-label-foot">
              <div className="ship-label-chip">روش ارسال: {model.shippingMethodLabel}</div>
            </td>
            <td className="ship-label-foot">
              <div className="ship-label-chip">
                شناسه سفارش: {model.orderId != null ? faNum(model.orderId) : "—"}
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
});

function PartyBlock({ titlePrefix, name, province, city, address, phone, postCode }) {
  const provinceText = dashIfEmpty(province);
  const cityText = dashIfEmpty(city);

  return (
    <div className="ship-label-party">
      <div className="ship-label-party-title">
        {titlePrefix}: {name || "—"}
      </div>
      <table className="ship-label-fields">
        <tbody>
          <tr>
            <td>استان: {provinceText}</td>
            <td>شهر: {cityText}</td>
          </tr>
          <tr>
            <td colSpan={2}>آدرس: {dashIfEmpty(address)}</td>
          </tr>
          <tr>
            <td>تلفن: {dashIfEmpty(phone)}</td>
            <td>کدپستی: {dashIfEmpty(postCode)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function dashIfEmpty(value) {
  const text = String(value || "").trim();
  if (!text || text === "—") return "—";
  return text;
}

export default ShippingLabelSheet;