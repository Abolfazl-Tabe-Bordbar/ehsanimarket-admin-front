"use client";

import { useState } from "react";
import FestivalsList from "@/components/templates/P-Admin/Festivals/FestivalsList";
import FestivalFormPanel from "@/components/templates/P-Admin/Festivals/FestivalFormPanel";
import AdminPageShell from "@/components/admin/ui/AdminPageShell";

function FreeShippingMain({ data }) {
  const [formState, setFormState] = useState(null);
  const [listRefreshKey, setListRefreshKey] = useState(0);

  const closeForm = () => setFormState(null);

  const handleSaved = () => {
    closeForm();
    setListRefreshKey((key) => key + 1);
  };

  const openCreate = () => setFormState({ mode: "create" });

  const openEdit = (festival) => {
    if (festival?.type !== "free_shipping") return;
    setFormState({ mode: "edit", festival });
  };

  const editingId = formState?.mode === "edit" ? formState.festival?.id : null;

  return (
    <AdminPageShell
      title="ارسال رایگان"
      description="از تاریخ مشخص تا تاریخ مشخص، برای شهرهای انتخابی اگر مبلغ سبد از حد تعیین‌شده بیشتر باشد هزینه ارسال صفر می‌شود"
      actions={
        <button
          type="button"
          className="admin-btn-primary"
          onClick={() => {
            if (formState?.mode === "create") {
              closeForm();
              return;
            }
            openCreate();
          }}
        >
          {formState?.mode === "create" ? "بستن فرم" : "قانون جدید"}
        </button>
      }
    >
      {formState ? (
        <FestivalFormPanel
          key={formState.mode === "edit" ? `edit-${formState.festival.id}` : "create"}
          festival={formState.mode === "edit" ? formState.festival : undefined}
          onClose={closeForm}
          onSaved={handleSaved}
          forceFreeShippingOnly
        />
      ) : null}

      <FestivalsList
        data={data}
        refreshKey={listRefreshKey}
        editingId={editingId}
        onEdit={openEdit}
        listKind="free_shipping"
        emptyText="هنوز قانون ارسال رایگانی ثبت نشده است."
      />
    </AdminPageShell>
  );
}

export default FreeShippingMain;