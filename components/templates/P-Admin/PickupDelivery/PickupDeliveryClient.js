"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Swal from "sweetalert2";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import Loader from "@/components/modules/Loader";
import {
  deletePickupBranch,
  getPickupBranches,
  getPickupDeliverySettings,
  savePickupBranch,
  savePickupDeliverySettings,
} from "@/funcs/pickupDelivery";

function emptyForm() {
  return { name: "", address: "", city: "", phone: "", sort_order: "0", is_active: true };
}

export default function PickupDeliveryClient() {
  const [loading, setLoading] = useState(true);
  const [savingFee, setSavingFee] = useState(false);
  const [collectionFee, setCollectionFee] = useState("0");
  const [rows, setRows] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm());
  const [portalReady, setPortalReady] = useState(false);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  useEffect(() => {
    if (!formOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [formOpen]);

  const load = useCallback(async () => {
    setLoading(true);
    const [settingsRes, branchesRes] = await Promise.all([
      getPickupDeliverySettings(),
      getPickupBranches(),
    ]);
    if (settingsRes?.status) {
      setCollectionFee(String(settingsRes.body?.pickup_staff_collection_fee ?? 0));
    }
    setRows(Array.isArray(branchesRes?.body) ? branchesRes.body : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const saveFee = async () => {
    const n = parseInt(String(collectionFee).replace(/,/g, ""), 10);
    if (!Number.isFinite(n) || n < 0) {
      Swal.fire({ icon: "warning", title: "مبلغ نامعتبر است", confirmButtonText: "بستن" });
      return;
    }
    setSavingFee(true);
    await savePickupDeliverySettings({ pickup_staff_collection_fee: n });
    setSavingFee(false);
    load();
  };

  const openAdd = () => {
    setEditing(null);
    setForm(emptyForm());
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      name: row.name || "",
      address: row.address || "",
      city: row.city || "",
      phone: row.phone || "",
      sort_order: String(row.sort_order ?? 0),
      is_active: row.is_active !== false,
    });
    setFormOpen(true);
  };

  const submitBranch = async () => {
    if (form.name.trim().length < 2) {
      Swal.fire({ icon: "warning", title: "نام شعبه را وارد کنید" });
      return;
    }
    if (form.address.trim().length < 5) {
      Swal.fire({ icon: "warning", title: "آدرس شعبه را کامل وارد کنید" });
      return;
    }
    const payload = {
      name: form.name.trim(),
      address: form.address.trim(),
      city: form.city.trim() || null,
      phone: form.phone.trim() || null,
      sort_order: parseInt(form.sort_order, 10) || 0,
      is_active: form.is_active,
    };
    const res = await savePickupBranch(payload, editing?.id || null);
    if (!res?.status) return;
    setFormOpen(false);
    load();
  };

  const removeBranch = async (row) => {
    const confirm = await Swal.fire({
      icon: "warning",
      title: "حذف شعبه؟",
      text: row.name,
      showCancelButton: true,
      confirmButtonText: "حذف",
      cancelButtonText: "انصراف",
    });
    if (!confirm.isConfirmed) return;
    const res = await deletePickupBranch(row.id);
    if (res?.status) load();
  };

  return (
    <div className="admin-section space-y-5">
      {(loading || savingFee) && <Loader />}

      <CardHeader />

      <section className="rounded-2xl border border-violet-100 bg-violet-50/40 p-4 space-y-3">
        <h3 className="text-sm font-bold text-[#253c8a]">هزینه جمع‌آوری سبد (تحویل حضوری)</h3>
        <p className="text-xs text-gray-600 leading-6">
          وقتی مشتری «تحویل از شعبه» را انتخاب می‌کند، این مبلغ به جمع سفارش اضافه می‌شود.
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-gray-600">مبلغ (تومان)</span>
            <input
              type="number"
              dir="ltr"
              min={0}
              className="w-40 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
              value={collectionFee}
              onChange={(e) => setCollectionFee(e.target.value)}
            />
          </label>
          <button type="button" className="admin-btn-primary" onClick={saveFee}>
            ذخیره هزینه
          </button>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-bold text-gray-800">شعب فروشگاه</h3>
        <button type="button" className="admin-btn-secondary mr-auto" onClick={openAdd}>
          افزودن شعبه
        </button>
      </div>

      {!rows.length ? (
        <p className="rounded-xl border border-dashed border-gray-200 px-4 py-8 text-center text-sm text-gray-500">
          هنوز شعبه‌ای ثبت نشده است.
        </p>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <article
              key={row.id}
              className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm flex flex-wrap gap-3 items-start justify-between"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-bold text-gray-900">{row.name}</h4>
                  {row.is_active ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      فعال
                    </span>
                  ) : (
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-600">
                      غیرفعال
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-600 leading-6">{row.address}</p>
                <p className="text-[11px] text-gray-500">
                  {[row.city, row.phone].filter(Boolean).join(" · ") || "—"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button type="button" className="admin-btn-secondary !text-xs" onClick={() => openEdit(row)}>
                  ویرایش
                </button>
                <button
                  type="button"
                  className="text-xs font-bold text-red-600 hover:underline px-2"
                  onClick={() => removeBranch(row)}
                >
                  حذف
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {formOpen && portalReady
        ? createPortal(
            <div
              className="fixed inset-0 z-[10050] flex items-start justify-center overflow-y-auto bg-black/45 p-4 pt-10 sm:pt-14 pb-10"
              role="dialog"
              aria-modal="true"
              onClick={() => setFormOpen(false)}
            >
              <div
                className="w-full max-w-lg shrink-0 rounded-2xl bg-white p-5 shadow-xl space-y-4 max-h-[calc(100vh-5rem)] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
            <div className="sticky top-0 z-[1] -mx-5 -mt-5 mb-2 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-3 rounded-t-2xl">
              <h3 className="text-base font-bold text-gray-900">{editing ? "ویرایش شعبه" : "شعبه جدید"}</h3>
              <button
                type="button"
                className="rounded-lg px-2 py-1 text-xs font-bold text-gray-500 hover:bg-gray-100"
                onClick={() => setFormOpen(false)}
              >
                بستن
              </button>
            </div>
            <label className="block space-y-1 text-sm">
              <span className="text-gray-600">نام شعبه</span>
              <input
                className="w-full rounded-lg border border-gray-200 px-3 py-2"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="text-gray-600">آدرس</span>
              <textarea
                className="w-full rounded-lg border border-gray-200 px-3 py-2 min-h-[80px]"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-sm">
                <span className="text-gray-600">شهر (نمایشی)</span>
                <input
                  className="w-full rounded-lg border border-gray-200 px-3 py-2"
                  value={form.city}
                  onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                />
              </label>
              <label className="block space-y-1 text-sm">
                <span className="text-gray-600">تلفن</span>
                <input
                  dir="ltr"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </label>
            </div>
            <label className="block space-y-1 text-sm">
              <span className="text-gray-600">ترتیب نمایش</span>
              <input
                type="number"
                dir="ltr"
                className="w-28 rounded-lg border border-gray-200 px-3 py-2"
                value={form.sort_order}
                onChange={(e) => setForm((f) => ({ ...f, sort_order: e.target.value }))}
              />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              />
              فعال برای مشتریان
            </label>
            <div className="flex flex-wrap gap-2 justify-end pt-2 sticky bottom-0 bg-white border-t border-gray-100 -mx-5 px-5 py-3 -mb-5 rounded-b-2xl">
              <button type="button" className="admin-btn-secondary" onClick={() => setFormOpen(false)}>
                انصراف
              </button>
              <button type="button" className="admin-btn-primary" onClick={submitBranch}>
                ذخیره
              </button>
            </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}

function CardHeader() {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-3">
      <StorefrontOutlinedIcon sx={{ fontSize: 22, color: "#5b21b6" }} />
      <h2 className="text-base font-bold text-[#253c8a]">تحویل حضوری از شعبه</h2>
    </div>
  );
}