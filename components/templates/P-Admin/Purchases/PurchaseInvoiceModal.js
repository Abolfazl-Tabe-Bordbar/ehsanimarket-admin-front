"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import CloseIcon from "@mui/icons-material/Close";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import Loader from "@/components/modules/Loader";
import getCookie from "@/funcs/cookies/getCookie";
import getSiteSettings from "@/funcs/getSiteSettings";
import { buildPurchaseInvoiceModel } from "@/utils/purchaseInvoice";
import PurchaseInvoiceSheet from "./PurchaseInvoiceSheet";

function PurchaseInvoiceModal({ purchaseInfo, onClose }) {
  const sheetRef = useRef(null);
  const [siteSettings, setSiteSettings] = useState(null);
  const [loadingSettings, setLoadingSettings] = useState(true);

  useEffect(() => {
    getSiteSettings(getCookie("ramian-pakhsh-admin")).then((res) => {
      if (res?.status) setSiteSettings(res.body || {});
      setLoadingSettings(false);
    });
  }, []);

  const model = useMemo(() => {
    if (loadingSettings) return null;
    return buildPurchaseInvoiceModel(purchaseInfo, siteSettings || {});
  }, [purchaseInfo, siteSettings, loadingSettings]);

  const downloadPdf = () => {
    window.print();
  };

  return (
    <div className="admin-modal-overlay invoice-print-root z-[10040]" onClick={onClose}>
      <div
        className="admin-modal-panel invoice-print-panel !max-w-[min(96vw,900px)] !py-5 !px-4 sm:!px-6 max-h-[92vh] flex flex-col"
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
          <InvoiceModalTitle purchaseInfo={purchaseInfo} />
          <InvoiceModalActions onDownload={downloadPdf} onClose={onClose} disabled={!model} />
        </div>

        <div className="invoice-print-body overflow-y-auto flex-1 min-h-0 py-4 px-1 bg-gray-100/80 rounded-xl">
          {model ? <PurchaseInvoiceSheet ref={sheetRef} model={model} /> : null}
        </div>
      </div>
    </div>
  );
}

function InvoiceModalTitle({ purchaseInfo }) {
  return (
    <div>
      <h2 className="text-lg font-bold text-brand-navy">فاکتور فروش</h2>
      <p className="text-xs text-gray-500 mt-0.5">
        سفارش {Number(purchaseInfo?.id || 0).toLocaleString("fa-IR")} —{" "}
        {purchaseInfo?.user?.first_name} {purchaseInfo?.user?.last_name}
      </p>
    </div>
  );
}

function InvoiceModalActions({ onDownload, onClose, disabled }) {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className="admin-btn-secondary !py-2 !px-3 text-sm inline-flex items-center gap-1"
        onClick={() => window.print()}
        disabled={disabled}
      >
        <PrintOutlinedIcon sx={{ fontSize: 16 }} />
        چاپ
      </button>
      <button
        type="button"
        className="admin-btn-primary !py-2 !px-3 text-sm inline-flex items-center gap-1"
        onClick={onDownload}
        disabled={disabled}
      >
        <DownloadOutlinedIcon sx={{ fontSize: 16 }} />
        دانلود PDF
      </button>
      <button type="button" className="admin-btn-secondary !py-2 !px-3 text-sm" onClick={onClose}>
        بستن
      </button>
    </div>
  );
}

export default PurchaseInvoiceModal;