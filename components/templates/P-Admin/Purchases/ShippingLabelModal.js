"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import CloseIcon from "@mui/icons-material/Close";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import Loader from "@/components/modules/Loader";
import getCookie from "@/funcs/cookies/getCookie";
import getSiteSettings from "@/funcs/getSiteSettings";
import { buildShippingLabelModel } from "@/utils/shippingLabel";
import ShippingLabelSheet from "./ShippingLabelSheet";

function ShippingLabelModal({ purchaseInfo, onClose }) {
  const [mounted, setMounted] = useState(false);
  const [siteSettings, setSiteSettings] = useState(null);
  const [loadingSettings, setLoadingSettings] = useState(true);

  useEffect(() => {
    setMounted(true);
    const beforePrint = () => document.documentElement.classList.add("printing-label");
    const afterPrint = () => {
      document.documentElement.classList.remove("printing-label");
      document.getElementById("label-print-page")?.remove();
    };
    window.addEventListener("beforeprint", beforePrint);
    window.addEventListener("afterprint", afterPrint);
    return () => {
      window.removeEventListener("beforeprint", beforePrint);
      window.removeEventListener("afterprint", afterPrint);
      afterPrint();
    };
  }, []);

  useEffect(() => {
    getSiteSettings(getCookie("ramian-pakhsh-admin")).then((res) => {
      if (res?.status) setSiteSettings(res.body || {});
      setLoadingSettings(false);
    });
  }, []);

  const model = useMemo(() => {
    if (loadingSettings) return null;
    return buildShippingLabelModel(purchaseInfo, siteSettings || {});
  }, [purchaseInfo, siteSettings, loadingSettings]);

  const printLabel = () => {
    document.documentElement.classList.add("printing-label");
    if (!document.getElementById("label-print-page")) {
      const style = document.createElement("style");
      style.id = "label-print-page";
      style.textContent = "@page { size: A5 portrait; margin: 8mm; }";
      document.head.appendChild(style);
    }
    const restore = () => {
      document.documentElement.classList.remove("printing-label");
      document.getElementById("label-print-page")?.remove();
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.print();
    window.setTimeout(restore, 1000);
  };

  if (!mounted) return null;

  return createPortal(
    <div className="admin-modal-overlay label-print-root z-[10040]" onClick={onClose}>
      <div
        className="admin-modal-panel label-print-panel !max-w-[min(96vw,560px)] !py-5 !px-4 sm:!px-6 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {loadingSettings && <Loader />}

        <button
          type="button"
          className="admin-modal-close no-print"
          onClick={onClose}
          aria-label="بستن"
        >
          <CloseIcon fontSize="small" />
        </button>

        <div className="no-print flex flex-wrap items-center justify-between gap-3 pr-8 pb-4 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-bold text-brand-navy">لیبل ارسال</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              سفارش {Number(purchaseInfo?.id || 0).toLocaleString("fa-IR")} —{" "}
              {purchaseInfo?.user?.first_name} {purchaseInfo?.user?.last_name}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="admin-btn-secondary !py-2 !px-3 text-sm inline-flex items-center gap-1"
              onClick={printLabel}
              disabled={!model}
            >
              <PrintOutlinedIcon sx={{ fontSize: 16 }} />
              چاپ
            </button>
            <button
              type="button"
              className="admin-btn-primary !py-2 !px-3 text-sm inline-flex items-center gap-1"
              onClick={printLabel}
              disabled={!model}
            >
              <DownloadOutlinedIcon sx={{ fontSize: 16 }} />
              دانلود PDF
            </button>
            <button type="button" className="admin-btn-secondary !py-2 !px-3 text-sm" onClick={onClose}>
              بستن
            </button>
          </div>
        </div>

        <div className="label-print-body overflow-y-auto flex-1 min-h-0 py-4 px-1 bg-gray-100/80 rounded-xl">
          {model ? <ShippingLabelSheet model={model} /> : null}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default ShippingLabelModal;