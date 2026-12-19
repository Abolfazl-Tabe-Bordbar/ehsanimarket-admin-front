"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import NotificationsOutlinedIcon from "@mui/icons-material/NotificationsOutlined";
import Swal from "sweetalert2";
import { deleteTicketReminder, getTicketRemindersDue, markTicketReminderRead } from "@/funcs/support";
import { faId, formatDateTime } from "@/components/templates/P-Admin/Support/supportHelpers";
import TicketReminderFormModal from "@/components/templates/P-Admin/Support/TicketReminderFormModal";

function TicketReminderBell({ enabled }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [editingReminder, setEditingReminder] = useState(null);
  const panelRef = useRef(null);

  const load = useCallback(() => {
    if (!enabled) return;
    getTicketRemindersDue().then((res) => {
      if (res?.status && Array.isArray(res.body)) setItems(res.body);
      else setItems([]);
    });
  }, [enabled]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 60 * 1000);
    const onChange = () => load();
    window.addEventListener("ticket-reminders-changed", onChange);
    return () => {
      clearInterval(timer);
      window.removeEventListener("ticket-reminders-changed", onChange);
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  if (!enabled) return null;

  const count = items.length;

  const dismiss = async (id) => {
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

  const openEdit = (row) => {
    setEditingReminder(row);
    setOpen(false);
  };

  return (
    <>
      <div className="relative" ref={panelRef}>
        <button
          type="button"
          title="یادآوری پیگیری تیکت"
          onClick={() => setOpen((v) => !v)}
          className={`relative inline-flex items-center justify-center rounded-xl border p-2 transition-colors ${
            count > 0
              ? "border-violet-300 bg-violet-50 text-violet-800 hover:bg-violet-100"
              : "border-gray-200 text-gray-500 hover:bg-gray-50"
          }`}
        >
          <NotificationsOutlinedIcon sx={{ fontSize: 22 }} className={count > 0 ? "animate-pulse" : ""} />
          {count > 0 ? (
            <span className="absolute -top-1 -left-1 min-w-[1.1rem] rounded-full bg-violet-600 px-1 text-center text-[10px] font-bold text-white">
              {count.toLocaleString("fa-IR")}
            </span>
          ) : null}
        </button>

        {open ? (
          <div className="absolute left-0 top-full z-50 mt-2 w-[min(100vw-2rem,24rem)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
            <div className="flex items-center justify-between gap-2 border-b border-gray-100 bg-violet-50/60 px-3 py-2.5">
              <p className="text-xs font-bold text-gray-900">یادآوری پیگیری تیکت</p>
              {count > 0 ? (
                <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  {count.toLocaleString("fa-IR")} سررسید
                </span>
              ) : null}
            </div>
            <ul className="max-h-80 overflow-y-auto divide-y divide-gray-100">
              {!items.length ? (
                <li className="px-4 py-6 text-center text-xs text-gray-500">یادآوری سررسیدی نیست.</li>
              ) : (
                items.map((row) => (
                  <li key={row.id} className="px-3 py-3 hover:bg-gray-50/80 transition-colors">
                    <div className="flex items-start gap-2">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-violet-500" aria-hidden />
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-xs font-bold text-gray-900 leading-5">{row.title}</p>
                        <p className="text-[10px] text-violet-800">{formatDateTime(row.remind_at)}</p>
                        {row.description ? (
                          <p className="text-[11px] text-gray-600 leading-5 line-clamp-2">{row.description}</p>
                        ) : null}
                        {row.ticket ? (
                          <Link
                            href={`/p-admin/tickets/${row.ticket_id}`}
                            className="inline-block text-[11px] font-medium text-violet-800 hover:underline"
                            onClick={() => setOpen(false)}
                          >
                            تیکت {faId(row.ticket_id)} — {row.ticket.subject}
                          </Link>
                        ) : null}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <button
                            type="button"
                            className="rounded-lg bg-violet-700 px-2 py-1 text-[10px] font-medium text-white hover:bg-violet-800"
                            onClick={() => dismiss(row.id)}
                          >
                            خوانده شد
                          </button>
                          <button
                            type="button"
                            className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-[10px] font-medium text-gray-700 hover:bg-gray-50"
                            onClick={() => openEdit(row)}
                          >
                            ویرایش
                          </button>
                          <button
                            type="button"
                            className="rounded-lg border border-red-200 bg-red-50 px-2 py-1 text-[10px] font-medium text-red-700 hover:bg-red-100"
                            onClick={() => remove(row)}
                          >
                            حذف
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))
              )}
            </ul>
            <div className="border-t border-gray-100 px-3 py-2.5 bg-gray-50/50">
              <Link
                href="/p-admin/tickets"
                className="text-[11px] font-medium text-violet-800 hover:underline"
                onClick={() => setOpen(false)}
              >
                مشاهده دستیار در صفحه تیکت‌ها
              </Link>
            </div>
          </div>
        ) : null}
      </div>

      <TicketReminderFormModal
        open={Boolean(editingReminder)}
        onClose={() => setEditingReminder(null)}
        editingReminder={editingReminder}
        onUpdated={() => load()}
      />
    </>
  );
}

export default TicketReminderBell;