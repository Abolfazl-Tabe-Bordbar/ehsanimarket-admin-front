"use client";
import React, { useState } from "react";
import Link from "next/link";
import ExelOutputModal from "./ExelOutputModal";

function AddProductButton({ excelImportOpen = false, onToggleExcelImport }) {
  const [isExelOutputModalShow, setIsExelOutputModalShow] = useState(false);

  return (
    <>
      {isExelOutputModalShow && (
        <ExelOutputModal setIsExelOutputModalShow={setIsExelOutputModalShow} />
      )}
      <div className="flex flex-wrap gap-2">
        <Link href="/p-admin/products/new" className="admin-btn-primary">
          ایجاد محصول جدید
        </Link>
        <button
          className="admin-btn-success"
          onClick={() => setIsExelOutputModalShow(true)}
        >
          دریافت خروجی اکسل
        </button>
        {onToggleExcelImport ? (
          <button
            type="button"
            className={
              excelImportOpen
                ? "admin-btn-secondary ring-2 ring-[#CA8549]/40"
                : "admin-btn-secondary"
            }
            onClick={onToggleExcelImport}
            aria-expanded={excelImportOpen}
          >
            {excelImportOpen ? "بستن ورود اکسل" : "ورود اکسل قیمت و موجودی"}
          </button>
        ) : null}
      </div>
    </>
  );
}

export default AddProductButton;
