"use client";

import { useEffect, useState } from "react";
import CloseIcon from "@mui/icons-material/Close";
import DatePicker from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import { createTicketReminder, updateTicketReminder } from "@/funcs/support";

function defaultRemindMoment() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(10, 0, 0, 0);
  const pad = (n) => String(n).padStart(2, "0");
  return {
    date: d,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

function toGregorianDateString(date) {
  if (!date) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function fromReminderRow(row) {
  if (!row?.remind_at) return defaultRemindMoment();
  const d = new Date(row.remind_at);
  if (Number.isNaN(d.getTime())) return defaultRemindMoment();
  const pad = (n) => String(n).padStart(2, "0");
  return {
    date: d,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

export default function TicketReminderFormModal({
  open,
  onClose,
  ticketId,
  ticketLabel,
  editingReminder = null,
  onCreated,
  onUpdated,
}) {
  const isEdit = Boolean(editingReminder?.id);
  const effectiveTicketId = isEdit ? editingReminder.ticket_id : ticketId;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [remindDate, setRemindDate] = useState(null);
  const [remindTime, setRemindTime] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (isEdit) {
      const { date, time } = fromReminderRow(editingReminder);
      setTitle(editingReminder.title || "");
      setDescription(editingReminder.description || "");
      setRemindDate(date);
      setRemindTime(time);
      return;
    }
    const { date, time } = defaultRemindMoment();
    setTitle(ticketLabel ? `پیگیری تیکت ${ticketLabel}` : "");
    setDescription("");
    setRemindDate(date);
    setRemindTime(time);
  }, [open, ticketId, ticketLabel, isEdit, editingReminder]);

  if (!open) return null;

  const submit = async (e) => {
    e.preventDefault();
    if (!effectiveTicketId) return;
    if (!remindDate) return;
    setSaving(true);
    const payload = {
      ticket_id: effectiveTicketId,
      title: title.trim(),
      description: description.trim(),
      remind_date: toGregorianDateString(remindDate),
      remind_time: remindTime,
    };
    const res = isEdit
      ? await updateTicketReminder(editingReminder.id, payload)
      : await createTicketReminder(payload);
    setSaving(false);
    if (res?.status) {
      window.dispatchEvent(new Event("ticket-reminders-changed"));
      if (isEdit) onUpdated?.(res.body);
      else onCreated?.(res.body);
      onClose?.();
    }
  };

  const displayLabel =
    ticketLabel ||
    (editingReminder?.ticket
      ? `تیکت #${editingReminder.ticket_id} — ${editingReminder.ticket.subject}`
      : null);

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button type="button" className="absolute inset-0 bg-black/40" aria-label="بستن" onClick={() => !saving && onClose?.()} />
      <div className="relative w-full max-w-md rounded-2xl border border-gray-200 bg-white shadow-xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              {isEdit ? "ویرایش یادآوری" : "یادآوری پیگیری تیکت"}
            </h3>
            {displayLabel ? <p className="text-[11px] text-gray-500 mt-0.5">{displayLabel}</p> : null}
          </div>
          <button
            type="button"
            className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
            onClick={() => !saving && onClose?.()}
          >
            <CloseIcon fontSize="small" />
          </button>
        </div>
        <form className="space-y-3" onSubmit={submit}>
          <label className="block text-[11px] font-medium text-gray-700">
            عنوان
            <input
              className="admin-input mt-1"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={160}
              placeholder="مثلاً تماس با مشتری برای مدارک"
            />
          </label>
          <label className="block text-[11px] font-medium text-gray-700">
            توضیحات
            <textarea
              className="admin-input mt-1 min-h-[72px] resize-y"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="جزئیات پیگیری..."
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <div className="block text-[11px] font-medium text-gray-700">
              تاریخ
              <DatePicker
                calendar={persian}
                locale={persian_fa}
                value={remindDate}
                onChange={(picked) => setRemindDate(picked?.toDate?.() || null)}
                placeholder="انتخاب تاریخ شمسی"
                inputClass="admin-input mt-1 w-full"
                containerStyle={{ width: "100%" }}
                calendarPosition="bottom-center"
                minDate={(() => {
                  const t = new Date();
                  t.setHours(0, 0, 0, 0);
                  return t;
                })()}
              />
            </div>
            <label className="block text-[11px] font-medium text-gray-700">
              ساعت
              <input
                type="time"
                dir="ltr"
                className="admin-input mt-1"
                value={remindTime}
                onChange={(e) => setRemindTime(e.target.value)}
                required
              />
            </label>
          </div>
          <div className="flex gap-2 justify-end pt-1">
            <button type="button" className="admin-btn-secondary" disabled={saving} onClick={() => onClose?.()}>
              انصراف
            </button>
            <button type="submit" className="admin-btn-primary" disabled={saving}>
              {saving ? "در حال ذخیره..." : isEdit ? "ذخیره تغییرات" : "ثبت یادآوری"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}