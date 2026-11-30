"use client";

import React, { Suspense, useState } from "react";
import ProductsList from "@/components/templates/P-Admin/Products/ProductsList";
import AddProductButton from "@/components/templates/P-Admin/Products/AddProductButton";
import AdminPageShell from "@/components/admin/ui/AdminPageShell";
import Loader from "@/components/modules/Loader";
import { TopRightToast } from "@/components/modules/Toast";
import { auditKcoWarehouse } from "@/funcs/kco";

function ProductsPageClient({ data, asnaf = [], brands = [] }) {
  const [excelImportOpen, setExcelImportOpen] = useState(false);
  const [warehouseAuditBusy, setWarehouseAuditBusy] = useState(false);
  const [kcoUnsyncedIds, setKcoUnsyncedIds] = useState(null);

  const handleProductWarehouseSync = (productId, synced) => {
    setKcoUnsyncedIds((prev) => {
      const next = new Set(prev instanceof Set ? prev : []);
      if (!synced) next.add(productId);
      else next.delete(productId);
      return next;
    });
  };

  const runWarehouseAudit = async () => {
    if (warehouseAuditBusy) return;
    setWarehouseAuditBusy(true);
    const res = await auditKcoWarehouse();
    setWarehouseAuditBusy(false);
    if (!res?.status) {
      TopRightToast.fire({
        icon: "error",
        title: res?.message || "بررسی انبار ناموفق بود",
      });
      return;
    }
    const unsynced = new Set();
    for (const row of res.body?.items || []) {
      if (!row?.synced) unsynced.add(row.id);
    }
    setKcoUnsyncedIds(unsynced);
    TopRightToast.fire({
      icon: unsynced.size ? "warning" : "success",
      title: res.message || "بررسی انبار انجام شد",
    });
  };

  return (
    <AdminPageShell
      title="محصولات"
      description="مدیریت محصولات فروشگاه"
      actions={
        <AddProductButton
          excelImportOpen={excelImportOpen}
          onToggleExcelImport={() => setExcelImportOpen((open) => !open)}
          onWarehouseAudit={runWarehouseAudit}
          warehouseAuditBusy={warehouseAuditBusy}
        />
      }
    >
      {warehouseAuditBusy ? <Loader /> : null}
      <Suspense
        fallback={
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
            در حال بارگذاری محصولات...
          </div>
        }
      >
        <ProductsList
          data={data}
          asnaf={asnaf}
          brands={brands}
          excelImportOpen={excelImportOpen}
          onCloseExcelImport={() => setExcelImportOpen(false)}
          kcoUnsyncedIds={kcoUnsyncedIds}
          onKcoWarehouseSync={handleProductWarehouseSync}
        />
      </Suspense>
    </AdminPageShell>
  );
}

export default ProductsPageClient;