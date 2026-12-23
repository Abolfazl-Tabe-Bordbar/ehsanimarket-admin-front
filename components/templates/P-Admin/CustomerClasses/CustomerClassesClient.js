"use client";

import React, { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import Loader from "@/components/modules/Loader";
import saveCustomerClass from "@/funcs/saveCustomerClass";
import deleteCustomerClass from "@/funcs/deleteCustomerClass";
import setDefaultCustomerClass from "@/funcs/setDefaultCustomerClass";
import clearDefaultCustomerClass from "@/funcs/clearDefaultCustomerClass";
import getSubcategories from "@/funcs/getSubcategories";
import getCookie from "@/funcs/cookies/getCookie";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import CloseIcon from "@mui/icons-material/Close";
import StarOutlinedIcon from "@mui/icons-material/StarOutlined";
import StarIcon from "@mui/icons-material/Star";

const fa = (value) => Number(value || 0).toLocaleString("fa-IR");

function buildSenfMaps(categories = []) {
  const idToLabel = new Map();
  for (const parent of categories) {
    for (const sub of parent.subcategories || []) {
      idToLabel.set(Number(sub.id), `${parent.name} / ${sub.name}`);
    }
  }
  return { categories, idToLabel };
}

function formatSenfScope(row, idToLabel) {
  const ids = Array.isArray(row.discount_senf_ids) ? row.discount_senf_ids : [];
  if (!ids.length) return "همه زیردسته‌ها";
  if (ids.length <= 2) {
    return ids.map((id) => idToLabel.get(Number(id)) || `زیردسته ${id}`).join("، ");
  }
  return `${fa(ids.length)} زیردسته`;
}

function CustomerClassesClient({ initialClasses = [] }) {
  const [classes, setClasses] = useState(initialClasses);
  const [isLoading, setIsLoading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [discountPercent, setDiscountPercent] = useState("");
  const [aiDailyLimit, setAiDailyLimit] = useState("20");
  const [sortOrder, setSortOrder] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [limitToSubcategories, setLimitToSubcategories] = useState(false);
  const [selectedSenfIds, setSelectedSenfIds] = useState([]);
  const [categoryTree, setCategoryTree] = useState([]);
  const [senfFilter, setSenfFilter] = useState("");

  const { idToLabel } = useMemo(() => buildSenfMaps(categoryTree), [categoryTree]);
  const hasDefaultRegistration = useMemo(
    () => classes.some((row) => row.is_default_registration),
    [classes]
  );

  useEffect(() => {
    getSubcategories(getCookie("ramian-pakhsh-admin")).then((res) => {
      if (res?.status && Array.isArray(res.body)) setCategoryTree(res.body);
    });
  }, []);

  const resetForm = () => {
    setEditing(null);
    setName("");
    setDiscountPercent("");
    setAiDailyLimit("20");
    setSortOrder("");
    setIsActive(true);
    setLimitToSubcategories(false);
    setSelectedSenfIds([]);
    setSenfFilter("");
    setFormOpen(false);
  };

  const openAdd = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEdit = (row) => {
    const ids = Array.isArray(row.discount_senf_ids)
      ? row.discount_senf_ids.map((id) => Number(id))
      : [];
    setEditing(row);
    setName(row.name);
    setDiscountPercent(String(row.discount_percent ?? ""));
    setAiDailyLimit(String(row.ai_daily_limit ?? 20));
    setSortOrder(String(row.sort_order ?? ""));
    setIsActive(row.is_active !== false);
    setLimitToSubcategories(ids.length > 0);
    setSelectedSenfIds(ids);
    setSenfFilter("");
    setFormOpen(true);
  };

  const sortList = (list) =>
    [...list].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id);

  const toggleSenfId = (id) => {
    setSelectedSenfIds((prev) => {
      const n = Number(id);
      if (prev.includes(n)) return prev.filter((x) => x !== n);
      return [...prev, n];
    });
  };

  const filteredCategories = useMemo(() => {
    const q = senfFilter.trim().toLowerCase();
    if (!q) return categoryTree;
    return categoryTree
      .map((parent) => ({
        ...parent,
        subcategories: (parent.subcategories || []).filter(
          (sub) =>
            String(sub.name || "").toLowerCase().includes(q) ||
            String(parent.name || "").toLowerCase().includes(q)
        ),
      }))
      .filter((parent) => parent.subcategories?.length);
  }, [categoryTree, senfFilter]);

  const handleSave = async () => {
    if (name.trim().length < 2) {
      Swal.fire("توجه!", "نام کلاس باید حداقل ۲ کاراکتر باشد", "warning");
      return;
    }
    const percent = parseInt(discountPercent, 10);
    if (!Number.isFinite(percent) || percent < 1 || percent > 100) {
      Swal.fire("توجه!", "درصد تخفیف باید بین ۱ تا ۱۰۰ باشد", "warning");
      return;
    }
    if (limitToSubcategories && selectedSenfIds.length === 0) {
      Swal.fire(
        "توجه!",
        "حداقل یک زیردسته انتخاب کنید یا محدودیت زیردسته را خاموش کنید.",
        "warning"
      );
      return;
    }

    const dailyLimit = parseInt(aiDailyLimit, 10);
    if (!Number.isFinite(dailyLimit) || dailyLimit < 0 || dailyLimit > 1000) {
      Swal.fire("توجه!", "سقف چت روزانه باید بین ۰ تا ۱۰۰۰ باشد (۰ یعنی بدون دسترسی)", "warning");
      return;
    }

    const payload = {
      name: name.trim(),
      discount_percent: percent,
      is_active: isActive,
      ai_daily_limit: dailyLimit,
      discount_senf_ids: limitToSubcategories ? selectedSenfIds : [],
    };
    if (sortOrder !== "") payload.sort_order = Number(sortOrder);

    setIsLoading(true);
    const result = await saveCustomerClass(payload, editing?.id || null);
    setIsLoading(false);
    if (!result?.status) return;

    if (editing) {
      setClasses((prev) =>
        sortList(
          prev.map((item) =>
            item.id === editing.id
              ? { ...item, ...result.body, users_count: item.users_count }
              : item
          )
        )
      );
    } else if (result.body) {
      setClasses((prev) => sortList([...prev, result.body]));
    }
    resetForm();
  };

  const toggleActive = async (row) => {
    setIsLoading(true);
    const result = await saveCustomerClass(
      {
        name: row.name,
        discount_percent: row.discount_percent,
        is_active: !row.is_active,
        ai_daily_limit: row.ai_daily_limit ?? 20,
        discount_senf_ids: row.discount_senf_ids || [],
      },
      row.id
    );
    setIsLoading(false);
    if (result?.status) {
      const nextActive = !row.is_active;
      setClasses((prev) =>
        prev.map((item) =>
          item.id === row.id
            ? {
                ...item,
                is_active: nextActive,
                is_default_registration: nextActive ? item.is_default_registration : false,
              }
            : item
        )
      );
    }
  };

  const handleClearDefault = async () => {
    const confirm = await Swal.fire({
      title: "برداشتن کلاس پیش‌فرض",
      text: "کاربران جدید دیگر به‌صورت خودکار کلاسی نمی‌گیرند (مثل قبل از تعیین پیش‌فرض).",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "بله، بردار",
      cancelButtonText: "انصراف",
    });
    if (!confirm.isConfirmed) return;

    setIsLoading(true);
    const result = await clearDefaultCustomerClass();
    setIsLoading(false);
    if (!result?.status) return;

    setClasses((prev) => prev.map((item) => ({ ...item, is_default_registration: false })));
  };

  const handleSetDefault = async (row) => {
    if (row.is_default_registration) return;
    if (!row.is_active) {
      Swal.fire("توجه!", "کلاس غیرفعال را نمی‌توان پیش‌فرض ثبت‌نام کرد", "warning");
      return;
    }
    const confirm = await Swal.fire({
      title: "کلاس پیش‌فرض ثبت‌نام",
      text: `کاربران تازه‌ثبت‌نام‌شده کلاس «${row.name}» را می‌گیرند. کلاس قبلی (در صورت وجود) از پیش‌فرض برداشته می‌شود.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "بله، تنظیم شود",
      cancelButtonText: "انصراف",
    });
    if (!confirm.isConfirmed) return;

    setIsLoading(true);
    const result = await setDefaultCustomerClass(row.id);
    setIsLoading(false);
    if (!result?.status) return;

    setClasses((prev) =>
      prev.map((item) => ({
        ...item,
        is_default_registration: item.id === row.id,
      }))
    );
  };

  const handleDelete = async (row) => {
    const confirm = await Swal.fire({
      title: "حذف کلاس مشتری",
      text: `آیا از حذف «${row.name}» مطمئن هستید؟`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "بله، حذف شود",
      cancelButtonText: "انصراف",
    });
    if (!confirm.isConfirmed) return;

    setIsLoading(true);
    const result = await deleteCustomerClass(row.id);
    setIsLoading(false);
    if (result?.status) {
      setClasses((prev) => prev.filter((item) => item.id !== row.id));
    }
  };

  return (
    <>
      {isLoading && <Loader />}
      <section className="admin-section space-y-5">
        <div className="admin-card overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 sm:p-6 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-brand-navy/8 text-brand-navy shrink-0">
                <WorkspacePremiumOutlinedIcon sx={{ fontSize: 22 }} />
              </span>
              <div>
                <h3 className="font-semibold text-base text-brand-navy">کلاس‌های مشتری</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  تخفیف درصدی روی قیمت پایه و سقف چت روزانه با دستیار. با «پیش‌فرض ثبت‌نام» مشخص کنید کاربران جدید کدام کلاس را بگیرند.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {hasDefaultRegistration ? (
                <button
                  type="button"
                  className="admin-btn-secondary text-xs inline-flex items-center gap-1"
                  onClick={handleClearDefault}
                >
                  برداشتن پیش‌فرض ثبت‌نام
                </button>
              ) : null}
              <button
                type="button"
                className="admin-btn-primary inline-flex items-center justify-center gap-1.5"
                onClick={formOpen ? resetForm : openAdd}
              >
              {formOpen ? (
                <>
                  <CloseIcon sx={{ fontSize: 18 }} />
                  بستن فرم
                </>
              ) : (
                <>
                  <AddOutlinedIcon sx={{ fontSize: 18 }} />
                  افزودن کلاس
                </>
              )}
              </button>
            </div>
          </div>

          {formOpen && (
            <div className="p-5 sm:p-6 bg-gray-50/70 border-b border-gray-100 space-y-4">
              <h4 className="font-semibold text-sm text-brand-navy">
                {editing ? `ویرایش «${editing.name}»` : "افزودن کلاس جدید"}
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                <div>
                  <label className="text-sm text-gray-600 mb-1.5 block">نام کلاس</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={name}
                    maxLength={64}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثلاً: VIP"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 mb-1.5 block">درصد تخفیف از قیمت کالا</label>
                  <input
                    type="number"
                    dir="ltr"
                    min={1}
                    max={100}
                    className="admin-input text-center"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(e.target.value)}
                    placeholder="۳۰"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 mb-1.5 block">چت هوش مصنوعی در روز</label>
                  <input
                    type="number"
                    dir="ltr"
                    min={0}
                    max={1000}
                    className="admin-input text-center"
                    value={aiDailyLimit}
                    onChange={(e) => setAiDailyLimit(e.target.value)}
                    placeholder="۲۰"
                  />
                  <p className="mt-1 text-[11px] text-gray-500">۰ یعنی این کلاس به چت دسترسی ندارد</p>
                </div>
                <div>
                  <label className="text-sm text-gray-600 mb-1.5 block">ترتیب نمایش</label>
                  <input
                    type="number"
                    dir="ltr"
                    className="admin-input text-center"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    placeholder="خودکار"
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
                <label className="flex items-start gap-2 text-sm text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={limitToSubcategories}
                    onChange={(e) => {
                      setLimitToSubcategories(e.target.checked);
                      if (!e.target.checked) setSelectedSenfIds([]);
                    }}
                  />
                  <span>
                    <span className="font-semibold block">محدود به زیردسته‌های مشخص</span>
                    <span className="text-xs text-gray-500">
                      اگر خاموش باشد، تخفیف کلاس روی همه زیردسته‌ها اعمال می‌شود (به‌جز کالاهایی که در خود محصول
                      «مشمول تخفیف کلاس» غیرفعال شده باشد).
                    </span>
                  </span>
                </label>

                {limitToSubcategories && (
                  <>
                    <input
                      type="search"
                      className="admin-input text-sm"
                      placeholder="جستجو در دسته / زیردسته…"
                      value={senfFilter}
                      onChange={(e) => setSenfFilter(e.target.value)}
                    />
                    <div className="max-h-56 overflow-y-auto space-y-3 pr-1">
                      {!filteredCategories.length ? (
                        <p className="text-xs text-gray-500">زیردسته‌ای یافت نشد.</p>
                      ) : (
                        filteredCategories.map((parent) => (
                          <div key={parent.id}>
                            <p className="text-xs font-bold text-brand-navy mb-1.5">{parent.name}</p>
                            <div className="flex flex-wrap gap-2">
                              {(parent.subcategories || []).map((sub) => {
                                const id = Number(sub.id);
                                const checked = selectedSenfIds.includes(id);
                                return (
                                  <label
                                    key={sub.id}
                                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs cursor-pointer ${
                                      checked
                                        ? "border-brand-navy bg-brand-navy/5 text-brand-navy"
                                        : "border-gray-200 bg-gray-50 text-gray-700"
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      className="sr-only"
                                      checked={checked}
                                      onChange={() => toggleSenfId(id)}
                                    />
                                    {sub.name}
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    <p className="text-xs text-gray-500">
                      {fa(selectedSenfIds.length)} زیردسته انتخاب شده
                    </p>
                  </>
                )}
              </div>

              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
                فعال (تخفیف برای کاربران این کلاس اعمال شود)
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" className="admin-btn-secondary" onClick={resetForm}>
                  انصراف
                </button>
                <button type="button" className="admin-btn-accent" onClick={handleSave}>
                  {editing ? "ذخیره تغییرات" : "ثبت کلاس"}
                </button>
              </div>
            </div>
          )}

          <div className="admin-table-wrap border-0 rounded-none shadow-none">
            <table className="admin-table">
              <thead>
                <tr>
                  <th className="w-16">ترتیب</th>
                  <th>نام</th>
                  <th className="w-28">تخفیف</th>
                  <th className="w-32">چت روزانه</th>
                  <th className="min-w-[140px]">زیردسته‌های مشمول</th>
                  <th className="w-24">وضعیت</th>
                  <th className="w-36">پیش‌فرض ثبت‌نام</th>
                  <th className="w-32">کاربران</th>
                  <th className="w-52 text-left">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {!classes.length ? (
                  <tr>
                    <td colSpan={9} className="text-center text-sm text-gray-500 py-8">
                      هنوز کلاسی تعریف نشده است.
                    </td>
                  </tr>
                ) : (
                  classes.map((row) => (
                    <tr key={row.id}>
                      <td className="text-gray-400 text-xs">{fa(row.sort_order)}</td>
                      <td className="font-medium text-gray-800">{row.name}</td>
                      <td className="text-sm">{fa(row.discount_percent)}٪</td>
                      <td className="text-sm text-gray-700">
                        {Number(row.ai_daily_limit) > 0
                          ? `${fa(row.ai_daily_limit)} پیام`
                          : "بدون دسترسی"}
                      </td>
                      <td className="text-xs text-gray-600 leading-relaxed max-w-[220px]">
                        {formatSenfScope(row, idToLabel)}
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => toggleActive(row)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            row.is_active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-gray-100 text-gray-500"
                          }`}
                          title="تغییر وضعیت"
                        >
                          {row.is_active ? "فعال" : "غیرفعال"}
                        </button>
                      </td>
                      <td>
                        {row.is_default_registration ? (
                          <button
                            type="button"
                            onClick={handleClearDefault}
                            className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                            title="برداشتن پیش‌فرض ثبت‌نام"
                          >
                            <StarIcon sx={{ fontSize: 14 }} />
                            فعال — برداشتن
                          </button>
                        ) : (
                          <span className="text-[11px] text-gray-400">—</span>
                        )}
                      </td>
                      <td className="text-xs text-gray-600">{fa(row.users_count)} نفر</td>
                      <td>
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={row.is_default_registration || !row.is_active}
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50/60 px-2.5 py-1.5 text-xs text-amber-900 hover:bg-amber-50 disabled:opacity-40 disabled:cursor-not-allowed"
                            onClick={() => handleSetDefault(row)}
                            title="کلاس پیش‌فرض برای ثبت‌نام جدید"
                          >
                            <StarOutlinedIcon sx={{ fontSize: 14 }} />
                            پیش‌فرض ثبت‌نام
                          </button>
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 hover:bg-gray-50"
                            onClick={() => openEdit(row)}
                          >
                            <EditOutlinedIcon sx={{ fontSize: 14 }} />
                            ویرایش
                          </button>
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50/50 px-2.5 py-1.5 text-xs text-red-600 hover:bg-red-50"
                            onClick={() => handleDelete(row)}
                          >
                            <DeleteOutlineOutlinedIcon sx={{ fontSize: 14 }} />
                            حذف
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}

export default CustomerClassesClient;