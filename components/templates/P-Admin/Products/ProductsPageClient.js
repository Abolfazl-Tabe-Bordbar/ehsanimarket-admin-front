"use client";

import React, { Suspense, useState } from "react";
import ProductsList from "@/components/templates/P-Admin/Products/ProductsList";
import AddProductButton from "@/components/templates/P-Admin/Products/AddProductButton";
import AdminPageShell from "@/components/admin/ui/AdminPageShell";

function ProductsPageClient({ data, asnaf = [], brands = [] }) {
  const [excelImportOpen, setExcelImportOpen] = useState(false);
  const [kcoUnsyncedIds, setKcoUnsyncedIds] = useState(() => new Set());

  const handleProductWarehouseSync = (productId, synced) => {
    setKcoUnsyncedIds((prev) => {
      const next = new Set(prev);
      if (!synced) next.add(productId);
      else next.delete(productId);
      return next;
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
        />
      }
    >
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