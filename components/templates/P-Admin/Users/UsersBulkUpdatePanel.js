"use client";

import React, { useRef, useState } from "react";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import PreviewOutlinedIcon from "@mui/icons-material/PreviewOutlined";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import SyncOutlinedIcon from "@mui/icons-material/SyncOutlined";
import CloseIcon from "@mui/icons-material/Close";
import Loader from "@/components/modules/Loader";
import getUsersBulkUpdateTemplate from "@/funcs/getUsersBulkUpdateTemplate";
import previewUsersBulkUpdate from "@/funcs/previewUsersBulkUpdate";
import confirmUsersBulkUpdate from "@/funcs/confirmUsersBulkUpdate";

const STATUS_LABELS = {
  valid: { text: "آماده", className: "text-emerald-700 bg-emerald-50" },
  invalid: { text: "نامعتبر", className: "text-red-700 bg-red-50" },
  not_found: { text: "کاربر یافت نشد", className: "text-amber-700 bg-amber-50" },
  duplicate: { text: "تکراری در فایل", className: "text-orange-700 bg-orange-50" },
};

function isExcelFile(file) {
  if (!file) return false;
  const name = file.name?.toLowerCase() || "";
  return name.endsWith(".xlsx") || name.endsWith(".xls");
}

function UsersBulkUpdatePanel({ onUpdated }) {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewData, setPreviewData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const clearFile = () => {
    setSelectedFile(null);
    setPreviewData(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const selectFile = (file) => {
    if (!isExcelFile(file)) return;
    setSelectedFile(file);
    setPreviewData(null);
  };

  const downloadTemplate = () => {
    setIsLoading(true);
    getUsersBulkUpdateTemplate().finally(() => setIsLoading(false));
  };

  const previewHandler = () => {
    if (!selectedFile) return;
    setIsLoading(true);
    previewUsersBulkUpdate(selectedFile)
      .then((res) => {
        if (res?.status) setPreviewData(res.body);
      })
      .finally(() => setIsLoading(false));
  };

  const confirmHandler = () => {
    if (!previewData?.rows?.length) return;
    const validRows = previewData.rows.filter((row) => row.status === "valid");
    if (!validRows.length) return;

    setIsLoading(true);
    confirmUsersBulkUpdate(validRows)
      .then((res) => {
        if (res?.status) {
          clearFile();
          onUpdated?.();
        }
      })
      .finally(() => setIsLoading(false));
  };

  const validCount = previewData?.summary?.valid || 0;

  return (
    <div className="rounded-2xl border border-sky-100 bg-gradient-to-b from-sky-50/40 to-white p-4 sm:p-5 space-y-4 shadow-sm">
      {isLoading && <Loader />}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-bold text-gray-800">به‌روزرسانی تگ و کلاس کاربران (اکسل)</p>
          <p className="mt-1 text-xs leading-6 text-gray-500">
            فقط کاربران <strong>موجود</strong> با ستون‌های شماره تماس، تگ کاربر و کلاس مشتری.
            ستون خالی = بدون تغییر در همان فیلد؛ «-» برای تگ = حذف همه تگ‌ها؛ «بدون کلاس»
            = حذف کلاس وفاداری.
          </p>
        </div>
        <button
          type="button"
          className="admin-btn-secondary !py-2 !px-3 text-sm shrink-0 self-start"
          onClick={downloadTemplate}
        >
          <DownloadOutlinedIcon sx={{ fontSize: 16 }} />
          دانلود قالب ۳ ستونی
        </button>
      </div>

      <input
        ref={fileInputRef}
        id="users-bulk-update-file"
        type="file"
        accept=".xlsx,.xls"
        className="sr-only"
        onChange={(e) => selectFile(e.target.files?.[0] || null)}
      />

      {!selectedFile ? (
        <label
          htmlFor="users-bulk-update-file"
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${
            isDragging ? "border-sky-400 bg-sky-50" : "border-gray-200 hover:border-sky-300"
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            selectFile(e.dataTransfer.files?.[0] || null);
          }}
        >
          <CloudUploadOutlinedIcon sx={{ fontSize: 32, color: "#64748b" }} />
          <span className="text-sm font-medium text-gray-700">فایل اکسل را اینجا بگذارید یا انتخاب کنید</span>
        </label>
      ) : (
        <div className="rounded-xl border border-gray-100 bg-white p-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-800 truncate">{selectedFile.name}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="admin-btn-secondary !py-2 !px-3 text-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              تغییر فایل
            </button>
            <button
              type="button"
              className="admin-btn-ghost !py-2 !px-2 text-sm text-red-600"
              onClick={clearFile}
              aria-label="حذف فایل"
            >
              <CloseIcon sx={{ fontSize: 18 }} />
            </button>
            <button
              type="button"
              className="admin-btn-primary !py-2 !px-3 text-sm"
              onClick={previewHandler}
            >
              <PreviewOutlinedIcon sx={{ fontSize: 16 }} />
              پیش‌نمایش
            </button>
          </div>
        </div>
      )}

      {previewData && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {[
              { label: "کل", value: previewData.summary.total, className: "bg-gray-100 text-gray-700" },
              { label: "آماده", value: previewData.summary.valid, className: "bg-emerald-50 text-emerald-700" },
              { label: "نامعتبر", value: previewData.summary.invalid, className: "bg-red-50 text-red-700" },
              { label: "یافت نشد", value: previewData.summary.not_found, className: "bg-amber-50 text-amber-700" },
              { label: "تکراری", value: previewData.summary.duplicate, className: "bg-orange-50 text-orange-700" },
            ].map((item) => (
              <span
                key={item.label}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${item.className}`}
              >
                {item.label}
                <span className="font-bold">{item.value.toLocaleString("fa-IR")}</span>
              </span>
            ))}
          </div>

          <div className="admin-table-wrap max-h-80 overflow-y-auto">
            <table className="admin-table text-xs">
              <thead>
                <tr>
                  <th>ردیف</th>
                  <th>شماره</th>
                  <th>کاربر</th>
                  <th>تگ جدید</th>
                  <th>کلاس جدید</th>
                  <th>تگ فعلی</th>
                  <th>کلاس فعلی</th>
                  <th>وضعیت</th>
                  <th>توضیح</th>
                </tr>
              </thead>
              <tbody>
                {previewData.rows.map((row) => {
                  const statusInfo = STATUS_LABELS[row.status] || STATUS_LABELS.invalid;
                  return (
                    <tr key={row.rowNumber}>
                      <td>{row.rowNumber}</td>
                      <td className="dir-ltr text-left">{row.phone_number || "—"}</td>
                      <td>{row.user_name || "—"}</td>
                      <td>{row.user_tags || "—"}</td>
                      <td>{row.customer_class || "—"}</td>
                      <td>{row.current_tags || "—"}</td>
                      <td>{row.current_class || "—"}</td>
                      <td>
                        <span className={`rounded-full px-2 py-0.5 ${statusInfo.className}`}>
                          {statusInfo.text}
                        </span>
                      </td>
                      <td>{row.message}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" className="admin-btn-secondary" onClick={() => setPreviewData(null)}>
              انصراف
            </button>
            <button
              type="button"
              className="admin-btn-success"
              disabled={!validCount || isLoading}
              onClick={confirmHandler}
            >
              <SyncOutlinedIcon sx={{ fontSize: 16 }} />
              اعمال به‌روزرسانی {validCount ? `(${validCount} کاربر)` : ""}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UsersBulkUpdatePanel;