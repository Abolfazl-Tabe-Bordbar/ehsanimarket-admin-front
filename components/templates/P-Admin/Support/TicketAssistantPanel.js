"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import NotificationsActiveOutlinedIcon from "@mui/icons-material/NotificationsActiveOutlined";
import AddAlarmOutlinedIcon from "@mui/icons-material/AddAlarmOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";
import Swal from "sweetalert2";
import { deleteTicketReminder, getTicketReminders, markTicketReminderRead } from "@/funcs/support";
import { faId, formatDateTime } from "./supportHelpers";
import TicketReminderFormModal from "./TicketReminderFormModal";

export default function TicketAssistantPanel({
  ticketId = null,
  ticketLabel = null,
  compact = false,
  className = "",
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    const params = ticketId ? { ticket_id: ticketId } : {};
    getTicketReminders(params).then((res) => {
      setItems(res?.status && Array.isArray(res.body) ? res.body : []);
      setLoading(false);
    });
  }, [ticketId]);

  useEffect(() => {
    load();
    const onChange = () => load();
    window.addEventListener("ticket-reminders-changed", onChange);
    return () => window.removeEventListener("ticket-reminders-changed", onChange);
  }, [load]);

  const markRead = async (id) => {
    const res = await markTicketReminderRead(id);
    if (res?.status) {
      window.dispatchEvent(new Event("ticket-reminders-changed"));
      load();
    }
  };

  const remove = async (row) => {
    const confirm = await Swal.fire({
      title: "حذف یادآوری؟",
      text: row.title,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "حذف",
      cancelButtonText: "انصراف",
      confirmButtonColor: "#dc2626",
    });
    if (!confirm.isConfirmed) return;
    const res = await deleteTicketReminder(row.id);
    if (res?.status) {
      window.dispatchEvent(new Event("ticket-reminders-changed"));
      load();
    }
  };

  const openCreate = () => {
    setEditingReminder(null);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingReminder(row);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingReminder(null);
  };

  const now = Date.now();
  const dueCount = items.filter((r) => !r.read_at && new Date(r.remind_at).getTime() <= now).length;

  return (
    <div
      className={`rounded-xl border border-violet-200/80 bg-gradient-to-l from-violet-50/90 to-white ${compact ? "p-3" : "p-4"} ${className}`.trim()}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-white">
            <NotificationsActiveOutlinedIcon sx={{ fontSize: 20 }} />
          </span>
          <div>
            <h3 className="text-sm font-bold text-gray-900">دستیار تیکت</h3>
            <p className="text-[10px] text-gray-500">یادآوری پیگیری در تاریخ و ساعت مشخص</p>
          </div>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-lg bg-violet-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-violet-800 transition-colors"
          onClick={openCreate}
          disabled={!ticketId}
          title={ticketId ? "یادآوری جدید" : "از صفحهٔ تیکت یا با انتخاب تیکت استفاده کنید"}
        >
          <AddAlarmOutlinedIcon sx={{ fontSize: 16 }} />
          یادآوری جدید
        </button>
      </div>

      {!ticketId && !compact ? (
        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-2 py-1.5 mb-2">
          برای ثبت یادآوری، وارد جزئیات یک تیکت شوید یا از لیست زیر یادآوری‌های قبلی را مدیریت کنید.
        </p>
      ) : null}

      {dueCount > 0 ? (
        <p className="text-[11px] font-medium text-violet-800 mb-2">
          {dueCount.toLocaleString("fa-IR")} یادآوری سررسید شده
        </p>
      ) : null}

      {loading ? (
        <p className="text-xs text-gray-500">در حال بارگذاری...</p>
      ) : !items.length ? (
        <p className="text-xs text-gray-500">یادآوری فعالی ثبت نشده است.</p>
      ) : (
        <ul className={`space-y-2 ${compact ? "max-h-48" : "max-h-64"} overflow-y-auto`}>
          {items.map((row) => {
            const isDue = !row.read_at && new Date(row.remind_at).getTime() <= now;
            return (
              <li
                key={row.id}
                className={`rounded-lg border px-2.5 py-2 text-xs ${
                  isDue ? "border-violet-300 bg-violet-50/80" : "border-gray-200 bg-white"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="font-bold text-gray-900">{row.title}</p>
                    {row.description ? <p className="text-gray-600 leading-5">{row.description}</p> : null}
                    <p className="text-[10px] text-gray-500">{formatDateTime(row.remind_at)}</p>
                    {row.ticket ? (
                      <Link
                        href={`/p-admin/tickets/${row.ticket_id}`}
                        className="text-[11px] font-medium text-violet-800 hover:underline"
                      >
                        تیکت {faId(row.ticket_id)} — {row.ticket.subject}
                      </Link>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {!row.read_at ? (
                      <button
                        type="button"
                        className="rounded-md border border-violet-200 bg-violet-50 px-2 py-1 text-[10px] font-medium text-violet-900 hover:bg-violet-100"
                        onClick={() => markRead(row.id)}
                      >
                        خوانده شد
                      </button>
                    ) : (
                      <span className="text-[10px] text-gray-400">خوانده شده</span>
                    )}
                    <div className="flex gap-1">
                      <button
                        type="button"
                        title="ویرایش"
                        className="rounded-md border border-gray-200 bg-white p-1 text-gray-600 hover:bg-gray-50"
                        onClick={() => openEdit(row)}
                      >
                        <EditOutlinedIcon sx={{ fontSize: 16 }} />
                      </button>
                      <button
                        type="button"
                        title="حذف"
                        className="rounded-md border border-red-200 bg-red-50 p-1 text-red-700 hover:bg-red-100"
                        onClick={() => remove(row)}
                      >
                        <DeleteOutlineOutlinedIcon sx={{ fontSize: 16 }} />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <TicketReminderFormModal
        open={modalOpen || Boolean(editingReminder)}
        onClose={closeModal}
        ticketId={ticketId}
        ticketLabel={ticketLabel}
        editingReminder={editingReminder}
        onCreated={() => load()}
        onUpdated={() => load()}
      />
    </div>
  );
}