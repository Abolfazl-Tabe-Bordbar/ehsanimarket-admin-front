"use client";

import { uploadUrl, siteUrl } from "@/data/variables";
import React, { useEffect, useState } from "react";
import BorderColorOutlinedIcon from "@mui/icons-material/BorderColorOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import RemoveIcon from "@mui/icons-material/Remove";
import AddIcon from "@mui/icons-material/Add";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import LocalOfferOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import Link from "next/link";
import ProductCommentsModal from "./ProductCommentsModal";
import Loader from "@/components/modules/Loader";
import { TopRightToast } from "@/components/modules/Toast";
import deleteProduct from "@/funcs/deleteProduct";
import deleteOffer from "@/funcs/deleteOffer";
import adjustProductStock from "@/funcs/adjustProductStock";
import patchProductCode from "@/funcs/patchProductCode";
import {
  applyProductKcoStock,
  inquiryProductKcoStock,
} from "@/funcs/productKcoStock";
import { auditKcoWarehouse } from "@/funcs/kco";
import WarehouseOutlinedIcon from "@mui/icons-material/WarehouseOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import SyncProblemOutlinedIcon from "@mui/icons-material/SyncProblemOutlined";
import TagOutlinedIcon from "@mui/icons-material/TagOutlined";
import AcUnitOutlinedIcon from "@mui/icons-material/AcUnitOutlined";

function MetaItem({ icon: Icon, label, value, highlight = false, children = null }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50/80 px-3 py-2.5 min-w-[140px]">
      <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-500 mb-1">
        <Icon sx={{ fontSize: 14 }} />
        {label}
      </div>
      {children || (
        <p
          className={`text-sm leading-6 break-words ${
            highlight ? "font-bold text-brand-navy" : "font-medium text-gray-700"
          }`}
        >
          {value}
        </p>
      )}
    </div>
  );
}

function ProductBox(props) {
  const [isCommentsModalShow, setIsCommentsModalShow] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [stockCount, setStockCount] = useState(Number(props.count || 0));
  const [isStockUpdating, setIsStockUpdating] = useState(false);
  const [kcoPreview, setKcoPreview] = useState(null);
  const [kcoInquiryBusy, setKcoInquiryBusy] = useState(false);
  const [kcoApplyBusy, setKcoApplyBusy] = useState(false);
  const [kcoSyncCheckBusy, setKcoSyncCheckBusy] = useState(false);
  const [localWarehouseUnsynced, setLocalWarehouseUnsynced] = useState(null);
  const [productCode, setProductCode] = useState(String(props.product_code || "").trim());
  const [isProductCodeSaving, setIsProductCodeSaving] = useState(false);
  const [productCodeDirty, setProductCodeDirty] = useState(false);

  useEffect(() => {
    setStockCount(Number(props.count || 0));
  }, [props.count]);

  useEffect(() => {
    setProductCode(String(props.product_code || "").trim());
    setProductCodeDirty(false);
  }, [props.product_code]);

  let discountPercent = null;
  if (
    props.totalPrice &&
    props.price &&
    props.price > props.totalPrice &&
    props.price > 0
  ) {
    const rawPercent = ((props.price - props.totalPrice) / props.price) * 100;
    discountPercent = Math.round(rawPercent);
  }

  const deleteProductHandler = () => {
    setIsLoading(true);
    deleteProduct(props.id).then(() => {
      setIsLoading(false);
      props.getProductsHandler();
    });
  };

  const deleteOfferHandler = () => {
    setIsLoading(true);
    deleteOffer(props.id).then(() => {
      setIsLoading(false);
      props.getProductsHandler();
    });
  };

  const kcoInquiryHandler = async () => {
    if (kcoInquiryBusy || kcoApplyBusy) return;
    if (!String(props.product_code || "").trim()) {
      TopRightToast.fire({
        icon: "warning",
        title: "برای این محصول شناسه GoodsId کارآمد ثبت نشده است",
      });
      return;
    }
    setKcoInquiryBusy(true);
    setKcoPreview(null);
    const res = await inquiryProductKcoStock(props.id);
    setKcoInquiryBusy(false);
    if (!res?.status) {
      TopRightToast.fire({
        icon: "error",
        title: res?.message || "خطا در استعلام کارآمد",
      });
      return;
    }
    setKcoPreview(res.body);
  };

  const kcoWarehouseSyncHandler = async () => {
    if (kcoSyncCheckBusy || kcoInquiryBusy || kcoApplyBusy) return;
    setKcoSyncCheckBusy(true);
    const res = await auditKcoWarehouse([props.id]);
    setKcoSyncCheckBusy(false);
    const row = res?.body?.items?.[0];
    const synced = Boolean(row?.synced);
    if (!res?.status) {
      setLocalWarehouseUnsynced(true);
      props.onKcoWarehouseSync?.(props.id, false);
      TopRightToast.fire({
        icon: "error",
        title: res?.message || "بررسی همگام‌سازی ناموفق بود",
      });
      return;
    }
    setLocalWarehouseUnsynced(!synced);
    props.onKcoWarehouseSync?.(props.id, synced);
    TopRightToast.fire({
      icon: synced ? "success" : "warning",
      title: synced ? "این کالا در کارآمد همگام است" : row?.message || "همگام‌سازی نشده",
    });
  };

  const kcoApplyHandler = async () => {
    if (kcoApplyBusy || kcoInquiryBusy) return;
    setKcoApplyBusy(true);
    const res = await applyProductKcoStock(props.id);
    setKcoApplyBusy(false);
    if (!res?.status) {
      TopRightToast.fire({
        icon: "error",
        title: res?.message || "اعمال موجودی ناموفق بود",
      });
      return;
    }
    const next = Number(res.body?.count ?? kcoPreview?.suggestedCount ?? stockCount);
    setStockCount(next);
    setKcoPreview((prev) =>
      prev
        ? { ...prev, suggestedCount: next, currentCount: next }
        : { suggestedCount: next, currentCount: next }
    );
    TopRightToast.fire({
      icon: "success",
      title: res.message || "موجودی از کارآمد اعمال شد",
      text: `موجودی فعلی: ${next.toLocaleString("fa-IR")}`,
    });
  };

  const saveProductCodeHandler = async () => {
    const next = productCode.trim();
    const prev = String(props.product_code || "").trim();
    if (next === prev || isProductCodeSaving) {
      setProductCodeDirty(false);
      return;
    }

    setIsProductCodeSaving(true);
    const res = await patchProductCode(props.id, next);
    setIsProductCodeSaving(false);
    if (res?.status) {
      const saved = res.body?.product_code ?? (next || null);
      setProductCode(saved ? String(saved).trim() : "");
      setProductCodeDirty(false);
      props.getProductsHandler?.();
    } else {
      setProductCode(prev);
      setProductCodeDirty(false);
    }
  };

  const adjustStockHandler = async (delta) => {
    if (isStockUpdating) return;
    if (delta < 0 && stockCount <= 0) return;

    setIsStockUpdating(true);
    const res = await adjustProductStock(props.id, delta);
    if (res?.status && res?.body?.count !== undefined) {
      setStockCount(Number(res.body.count));
    }
    setIsStockUpdating(false);
  };

  const displayPrice =
    props?.totalPrice > 0 ? Number(props.totalPrice) : Number(props?.price || 0);

  const stockBadge =
    stockCount <= 0
      ? {
          label: "ناموجود",
          className: "border-red-200 bg-red-50 text-red-700",
        }
      : {
          label: "موجود",
          className: "border-emerald-200 bg-emerald-50 text-emerald-700",
        };

  const warehouseUnsynced =
    Boolean(props.kcoWarehouseUnsynced) || localWarehouseUnsynced === true;
  const showUnsyncedTag = warehouseUnsynced;

  return (
    <div className="space-y-3">
      {(isLoading || kcoInquiryBusy || kcoApplyBusy || kcoSyncCheckBusy || isProductCodeSaving) && (
        <Loader />
      )}
      {isCommentsModalShow && (
        <ProductCommentsModal
          product={props}
          onClose={() => setIsCommentsModalShow(false)}
          onCommentsChange={props.getProductsHandler}
        />
      )}

      <div
        className={`admin-card overflow-hidden !p-0 ${
          showUnsyncedTag
            ? "ring-2 ring-red-400/70 border-red-300 bg-red-50/50"
            : ""
        }`}
      >
        <div className="p-4 md:p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-gray-100 bg-white p-1.5">
                <img
                  src={`${uploadUrl}/products/${props.images_path[0]}`}
                  className="h-full w-full object-contain"
                  alt=""
                />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm md:text-base font-bold text-brand-navy line-clamp-2">
                  {props?.name}
                </h2>
                {props?.brand?.name ? (
                  <p className="mt-1 text-xs text-gray-500">{props.brand.name}</p>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start">
              {showUnsyncedTag ? (
                <span className="inline-flex items-center rounded-full border border-red-300 bg-red-100 px-3 py-1 text-xs font-bold text-red-800">
                  همگام‌سازی نشده
                </span>
              ) : null}
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${stockBadge.className}`}
              >
                {stockBadge.label}
              </span>
              {props.is_refrigerated ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-sky-300 bg-sky-50 px-3 py-1 text-xs font-medium text-sky-800">
                  <AcUnitOutlinedIcon sx={{ fontSize: 14 }} />
                  یخچالی
                </span>
              ) : null}
              {discountPercent > 0 ? (
                <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
                  {discountPercent.toLocaleString("fa-IR")}% تخفیف
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <MetaItem
              icon={CategoryOutlinedIcon}
              label="دسته‌بندی"
              value={props?.senf?.name || "—"}
            />
            {props?.brand?.name ? (
              <MetaItem icon={LocalOfferOutlinedIcon} label="برند" value={props.brand.name} />
            ) : null}
            <MetaItem
              icon={VisibilityOutlinedIcon}
              label="بازدید"
              value={Number(props?.view_count || 0).toLocaleString("fa-IR")}
            />
            <MetaItem icon={PaymentsOutlinedIcon} label="مبلغ" highlight>
              <div className="flex flex-wrap items-center gap-2">
                {props?.totalPrice > 0 ? (
                  <span className="text-xs text-gray-400 line-through">
                    {Number(props?.price).toLocaleString("fa-IR")}
                  </span>
                ) : null}
                <span className="text-sm font-bold text-brand-navy">
                  {displayPrice.toLocaleString("fa-IR")} تومان
                </span>
                {Number(props?.price_basis) > 1 ? (
                  <span className="text-[10px] text-violet-800 w-full">
                    مبنا: هر {Number(props.price_basis).toLocaleString("fa-IR")} عدد
                  </span>
                ) : null}
              </div>
            </MetaItem>
            <MetaItem icon={TagOutlinedIcon} label="شناسه">
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
                <input
                  type="text"
                  className={`w-full min-w-[6.5rem] flex-1 rounded-lg border bg-white px-2 py-1.5 text-sm font-medium text-brand-navy dir-ltr text-left outline-none focus:ring-1 disabled:opacity-50 ${
                    productCodeDirty
                      ? "border-amber-400 focus:border-amber-500 focus:ring-amber-200"
                      : "border-gray-200 focus:border-brand-navy/40 focus:ring-brand-navy/20"
                  }`}
                  value={productCode}
                  onChange={(e) => {
                    setProductCode(e.target.value);
                    setProductCodeDirty(
                      e.target.value.trim() !== String(props.product_code || "").trim()
                    );
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      saveProductCodeHandler();
                    }
                  }}
                  disabled={isProductCodeSaving}
                  placeholder="وارد کنید"
                  aria-label="شناسه کالا در کارآمد"
                />
                <button
                  type="button"
                  onClick={saveProductCodeHandler}
                  disabled={isProductCodeSaving || !productCodeDirty}
                  className="shrink-0 rounded-lg border border-brand-navy/25 bg-brand-navy/5 px-2.5 py-1.5 text-[11px] font-bold text-brand-navy hover:bg-brand-navy/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  ذخیره
                </button>
              </div>
            </MetaItem>
            <MetaItem icon={Inventory2OutlinedIcon} label="موجودی">
              <div
                className={`inline-flex items-center rounded-lg border overflow-hidden ${
                  stockCount <= 0
                    ? "border-red-200 bg-white"
                    : "border-gray-200 bg-white"
                }`}
              >
                <button
                  type="button"
                  disabled={isStockUpdating || stockCount <= 0}
                  onClick={() => adjustStockHandler(-1)}
                  className="flex h-8 w-8 items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  aria-label="کاهش موجودی"
                >
                  <RemoveIcon sx={{ fontSize: 18 }} />
                </button>
                <span
                  className={`min-w-[2.75rem] px-1 text-center text-sm font-bold tabular-nums ${
                    stockCount <= 0 ? "text-red-600" : "text-brand-navy"
                  }`}
                >
                  {stockCount.toLocaleString("fa-IR")}
                </span>
                <button
                  type="button"
                  disabled={isStockUpdating}
                  onClick={() => adjustStockHandler(1)}
                  className="flex h-8 w-8 items-center justify-center text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  aria-label="افزایش موجودی"
                >
                  <AddIcon sx={{ fontSize: 18 }} />
                </button>
              </div>
            </MetaItem>
          </div>

          <div className="rounded-xl border border-gray-100 bg-gray-50/60 px-3 py-2.5 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={kcoWarehouseSyncHandler}
                disabled={kcoSyncCheckBusy || kcoInquiryBusy || kcoApplyBusy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-800 hover:bg-red-50 disabled:opacity-50 transition-colors"
              >
                <SyncProblemOutlinedIcon sx={{ fontSize: 16 }} />
                بررسی همگام‌سازی انبار
              </button>
              <button
                type="button"
                onClick={kcoInquiryHandler}
                disabled={kcoInquiryBusy || kcoApplyBusy || kcoSyncCheckBusy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-brand-navy/20 bg-white px-3 py-1.5 text-xs font-bold text-brand-navy hover:bg-brand-navy/5 disabled:opacity-50 transition-colors"
              >
                <WarehouseOutlinedIcon sx={{ fontSize: 16 }} />
                بررسی موجودی انبار کارآمد
              </button>
              <button
                type="button"
                onClick={kcoApplyHandler}
                disabled={kcoApplyBusy || kcoInquiryBusy || kcoSyncCheckBusy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 transition-colors"
              >
                <CheckCircleOutlineIcon sx={{ fontSize: 16 }} />
                اعمال
              </button>
            </div>
            {kcoPreview ? (
              <div className="space-y-2">
                <p className="text-xs text-gray-600 leading-6">
                  {kcoPreview.warehouseWarning ? (
                    <span className="mb-1 block text-amber-800">{kcoPreview.warehouseWarning}</span>
                  ) : null}
                  <span className="font-semibold text-gray-800">
                    {kcoPreview.goodsName || props.name}
                  </span>
                  {" — "}
                  جمع انبارهای فعال:{" "}
                  <span className="dir-ltr tabular-nums font-bold text-brand-navy">
                    {Number(kcoPreview.totalFree || 0).toLocaleString("fa-IR")}
                  </span>
                  {kcoPreview.stockSyncPercent != null && kcoPreview.stockSyncPercent < 100 ? (
                    <>
                      {" "}
                      (درصد {Number(kcoPreview.stockSyncPercent).toLocaleString("fa-IR")}٪)
                    </>
                  ) : null}
                  {"؛ "}
                  پیشنهاد برای سایت:{" "}
                  <span className="dir-ltr tabular-nums font-bold text-emerald-700">
                    {Number(kcoPreview.suggestedCount || 0).toLocaleString("fa-IR")}
                  </span>
                  {" "}
                  (فعلی: {Number(kcoPreview.currentCount ?? stockCount).toLocaleString("fa-IR")})
                </p>
                {(kcoPreview.kcoStores || kcoPreview.stores)?.length ? (
                  <ul className="rounded-lg border border-gray-200 bg-white divide-y divide-gray-100">
                    <li className="px-2.5 py-1.5 text-[10px] font-bold text-gray-500">
                      موجودی قابل فروش به تفکیک انبار (کارآمد)
                    </li>
                    {(kcoPreview.kcoStores || kcoPreview.stores).map((store) => (
                      <li
                        key={store.id}
                        className="flex items-center justify-between gap-3 px-2.5 py-1.5 text-[11px]"
                      >
                        <span className="text-gray-700 min-w-0 truncate">
                          {store.name || `انبار ${store.id}`}
                          {store.activeOnSite === false ? (
                            <span className="mr-1 text-amber-700">(غیرفعال در سایت)</span>
                          ) : null}
                        </span>
                        <span className="shrink-0 dir-ltr tabular-nums font-bold text-brand-navy">
                          {Number(store.free || 0).toLocaleString("fa-IR")}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : (
              <p className="text-[11px] text-gray-500">
                استعلام فقط نمایش می‌دهد؛ «اعمال» موجودی سایت را طبق کارآمد (انبارهای فعال + درصد محصول) می‌نویسد.
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-1 border-t border-gray-100">
            <Link
              href={`${siteUrl}/product/${props.id}`}
              target="_blank"
              className="inline-flex items-center justify-center gap-1 text-sm font-medium text-brand-navy hover:text-[#00386b] transition-colors"
            >
              مشاهده در سایت
              <VisibilityOutlinedIcon sx={{ fontSize: 18 }} />
            </Link>

            <div className="admin-card-actions shrink-0 !flex-row flex-wrap">
              <button
                type="button"
                onClick={() => setIsCommentsModalShow(true)}
                className="admin-action-comments"
              >
                نظرات
                <ChatBubbleOutlineIcon sx={{ fontSize: 16 }} />
                {(props.pendingCommentsCount || 0) > 0 && (
                  <span className="inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                    {Number(props.pendingCommentsCount).toLocaleString("fa-IR")}
                  </span>
                )}
              </button>
              <Link
                href={`/p-admin/products/${props.id}/edit`}
                className="admin-action-edit"
              >
                ویرایش
                <BorderColorOutlinedIcon sx={{ fontSize: 16 }} />
              </Link>
              {discountPercent > 0 ? (
                <button
                  type="button"
                  onClick={deleteOfferHandler}
                  className="admin-action-discount"
                >
                  حذف تخفیف
                  <RemoveIcon sx={{ fontSize: 16 }} />
                </button>
              ) : null}
              <button
                type="button"
                onClick={deleteProductHandler}
                className="admin-action-delete"
              >
                حذف
                <DeleteOutlineIcon sx={{ fontSize: 16 }} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductBox;
