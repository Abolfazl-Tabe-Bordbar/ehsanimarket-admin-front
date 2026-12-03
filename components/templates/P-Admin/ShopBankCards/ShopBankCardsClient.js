"use client";

import React, { useMemo, useState } from "react";
import Swal from "sweetalert2";
import Loader from "@/components/modules/Loader";
import BankLogo from "@/components/modules/BankLogo";
import saveShopBankCard from "@/funcs/saveShopBankCard";
import deleteShopBankCard from "@/funcs/deleteShopBankCard";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";
import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import CloseIcon from "@mui/icons-material/Close";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";

const fa = (v) => Number(v || 0).toLocaleString("fa-IR");

function digitsOnly(value) {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  let s = String(value || "");
  for (let i = 0; i < 10; i++) s = s.replaceAll(persian[i], String(i));
  return s.replace(/\D/g, "");
}

function formatCardInput(value) {
  const d = digitsOnly(value).slice(0, 19);
  return d.replace(/(\d{4})(?=\d)/g, "$1-");
}

function formatIbanInput(value) {
  let s = String(value || "").toUpperCase().replace(/\s/g, "");
  if (!s.startsWith("IR")) {
    const d = digitsOnly(s).slice(0, 24);
    s = d ? `IR${d}` : "";
  } else {
    s = `IR${digitsOnly(s.slice(2)).slice(0, 24)}`;
  }
  return s.replace(/(.{4})/g, "$1 ").trim();
}

function copyText(text) {
  if (!text) return;
  navigator.clipboard?.writeText(text);
}

function ShopBankCardsClient({ initialCards = [], initialBanks = [] }) {
  const [cards, setCards] = useState(initialCards);
  const [banks] = useState(initialBanks);
  const [isLoading, setIsLoading] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [bankCode, setBankCode] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [iban, setIban] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [label, setLabel] = useState("");
  const [sortOrder, setSortOrder] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [bankFilter, setBankFilter] = useState("");

  const banksByCode = useMemo(() => new Map(banks.map((b) => [b.code, b])), [banks]);

  const filteredBanks = useMemo(() => {
    const q = bankFilter.trim();
    if (!q) return banks;
    return banks.filter(
      (b) => b.name.includes(q) || b.short?.includes(q) || b.code.includes(q)
    );
  }, [banks, bankFilter]);

  const resetForm = () => {
    setEditing(null);
    setBankCode("");
    setCardNumber("");
    setIban("");
    setAccountHolder("");
    setLabel("");
    setSortOrder("");
    setIsActive(true);
    setBankFilter("");
    setFormOpen(false);
  };

  const openAdd = () => {
    resetForm();
    setFormOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setBankCode(row.bank_code);
    setCardNumber(formatCardInput(row.card_number));
    setIban(formatIbanInput(row.iban));
    setAccountHolder(row.account_holder);
    setLabel(row.label || "");
    setSortOrder(String(row.sort_order ?? ""));
    setIsActive(row.is_active !== false);
    setFormOpen(true);
  };

  const sortList = (list) =>
    [...list].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id);

  const handleSave = async () => {
    if (!bankCode) {
      Swal.fire("توجه!", "بانک را انتخاب کنید", "warning");
      return;
    }
    if (digitsOnly(cardNumber).length < 16) {
      Swal.fire("توجه!", "شماره کارت معتبر نیست", "warning");
      return;
    }
    if (digitsOnly(iban.replace(/^IR/i, "")).length !== 24) {
      Swal.fire("توجه!", "شماره شبا باید ۲۴ رقم (با IR) باشد", "warning");
      return;
    }
    if (accountHolder.trim().length < 3) {
      Swal.fire("توجه!", "نام صاحب حساب را وارد کنید", "warning");
      return;
    }

    const payload = {
      bank_code: bankCode,
      card_number: digitsOnly(cardNumber),
      iban: `IR${digitsOnly(iban.replace(/^IR/i, ""))}`,
      account_holder: accountHolder.trim(),
      label: label.trim() || null,
      is_active: isActive,
    };
    if (sortOrder !== "") payload.sort_order = Number(sortOrder);

    setIsLoading(true);
    const result = await saveShopBankCard(payload, editing?.id || null);
    setIsLoading(false);
    if (!result?.status) return;

    if (editing) {
      setCards((prev) =>
        sortList(prev.map((item) => (item.id === editing.id ? { ...item, ...result.body } : item)))
      );
    } else if (result.body) {
      setCards((prev) => sortList([...prev, result.body]));
    }
    resetForm();
  };

  const handleDelete = async (row) => {
    const confirm = await Swal.fire({
      title: "حذف کارت",
      text: `حذف کارت ${row.bank?.name || ""}؟`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "بله، حذف شود",
      cancelButtonText: "انصراف",
    });
    if (!confirm.isConfirmed) return;
    setIsLoading(true);
    const result = await deleteShopBankCard(row.id);
    setIsLoading(false);
    if (result?.status) setCards((prev) => prev.filter((item) => item.id !== row.id));
  };

  const toggleActive = async (row) => {
    setIsLoading(true);
    const result = await saveShopBankCard(
      {
        bank_code: row.bank_code,
        card_number: row.card_number,
        iban: row.iban,
        account_holder: row.account_holder,
        label: row.label,
        is_active: !row.is_active,
        sort_order: row.sort_order,
      },
      row.id
    );
    setIsLoading(false);
    if (result?.status && result.body) {
      setCards((prev) => prev.map((item) => (item.id === row.id ? { ...item, ...result.body } : item)));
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
                <CreditCardOutlinedIcon sx={{ fontSize: 22 }} />
              </span>
              <div>
                <h3 className="font-semibold text-base text-brand-navy">کارت‌های فروشگاه</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  تعریف کارت‌های واریز با بانک، شماره کارت، شبا و نام صاحب حساب — برای نمایش به مشتری.
                </p>
              </div>
            </div>
            <button
              type="button"
              className="admin-btn-primary inline-flex items-center justify-center gap-1.5 shrink-0"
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
                  افزودن کارت
                </>
              )}
            </button>
          </div>

          {formOpen && (
            <div className="p-5 sm:p-6 bg-gray-50/70 border-b border-gray-100 space-y-4">
              <h4 className="font-semibold text-sm text-brand-navy">
                {editing ? "ویرایش کارت" : "کارت جدید"}
              </h4>

              <div className="space-y-2">
                <label className="text-sm text-gray-600 block">بانک</label>
                <input
                  type="search"
                  className="admin-input text-sm mb-2"
                  placeholder="جستجوی بانک…"
                  value={bankFilter}
                  onChange={(e) => setBankFilter(e.target.value)}
                />
                <div className="max-h-44 overflow-y-auto border border-gray-200 rounded-xl bg-white p-2 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {filteredBanks.map((bank) => {
                    const selected = bankCode === bank.code;
                    return (
                      <button
                        key={bank.code}
                        type="button"
                        onClick={() => setBankCode(bank.code)}
                        className={`flex items-center gap-2 rounded-lg border px-2 py-2 text-right text-xs transition ${
                          selected
                            ? "border-brand-navy bg-brand-navy/5 text-brand-navy"
                            : "border-gray-100 hover:border-gray-200"
                        }`}
                      >
                        <BankLogo bank={bank} size={32} />
                        <span className="leading-tight font-medium">{bank.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-600 mb-1.5 block">شماره کارت</label>
                  <input
                    className="admin-input dir-ltr text-left"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                    placeholder="۶۰۳۷-xxxxxxxx-xxxx"
                    inputMode="numeric"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 mb-1.5 block">شماره شبا</label>
                  <input
                    className="admin-input dir-ltr text-left uppercase"
                    value={iban}
                    onChange={(e) => setIban(formatIbanInput(e.target.value))}
                    placeholder="IRxx xxxx xxxx ..."
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 mb-1.5 block">نام صاحب کارت / حساب</label>
                  <input
                    className="admin-input"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    placeholder="نام و نام خانوادگی"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 mb-1.5 block">عنوان (اختیاری)</label>
                  <input
                    className="admin-input"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="مثلاً حساب اصلی فروشگاه"
                  />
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

              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                فعال (قابل نمایش در سایت)
              </label>

              <div className="flex justify-end gap-2">
                <button type="button" className="admin-btn-secondary" onClick={resetForm}>
                  انصراف
                </button>
                <button type="button" className="admin-btn-accent" onClick={handleSave}>
                  {editing ? "ذخیره" : "ثبت کارت"}
                </button>
              </div>
            </div>
          )}

          <div className="p-5 sm:p-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {!cards.length ? (
              <p className="text-sm text-gray-500 col-span-full text-center py-8">
                هنوز کارتی ثبت نشده است.
              </p>
            ) : (
              cards.map((row) => {
                const bank = row.bank || banksByCode.get(row.bank_code);
                return (
                  <article
                    key={row.id}
                    className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <BankLogo bank={bank} size={44} />
                        <div>
                          <p className="font-semibold text-sm text-brand-navy">{bank?.name || row.bank_code}</p>
                          {row.label ? <p className="text-xs text-gray-500">{row.label}</p> : null}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleActive(row)}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                          row.is_active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {row.is_active ? "فعال" : "غیرفعال"}
                      </button>
                    </div>
                    <dl className="text-xs space-y-2 text-gray-700">
                      <div>
                        <dt className="text-gray-400">صاحب حساب</dt>
                        <dd className="font-medium">{row.account_holder}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <dt className="text-gray-400">شماره کارت</dt>
                          <dd className="dir-ltr text-left font-mono text-sm">{row.card_number_display}</dd>
                        </div>
                        <button
                          type="button"
                          className="text-gray-400 hover:text-brand-navy"
                          onClick={() => copyText(row.card_number)}
                          title="کپی"
                        >
                          <ContentCopyOutlinedIcon sx={{ fontSize: 16 }} />
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <dt className="text-gray-400">شبا</dt>
                          <dd className="dir-ltr text-left font-mono text-[11px] leading-relaxed break-all">
                            {row.iban_display}
                          </dd>
                        </div>
                        <button
                          type="button"
                          className="text-gray-400 hover:text-brand-navy shrink-0"
                          onClick={() => copyText(row.iban)}
                          title="کپی"
                        >
                          <ContentCopyOutlinedIcon sx={{ fontSize: 16 }} />
                        </button>
                      </div>
                    </dl>
                    <div className="flex justify-end gap-1.5 mt-auto pt-2 border-t border-gray-50">
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2 py-1 text-xs"
                        onClick={() => openEdit(row)}
                      >
                        <EditOutlinedIcon sx={{ fontSize: 14 }} />
                        ویرایش
                      </button>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 text-red-600 px-2 py-1 text-xs"
                        onClick={() => handleDelete(row)}
                      >
                        <DeleteOutlineOutlinedIcon sx={{ fontSize: 14 }} />
                        حذف
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </section>
    </>
  );
}

export default ShopBankCardsClient;