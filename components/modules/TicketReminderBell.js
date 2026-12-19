"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import NotificationsOutlinedIcon from "@mui/icons-material/NotificationsOutlined";
import { getTicketRemindersDue, markTicketReminderRead } from "@/funcs/support";
import { faId, formatDateTime } from "@/components/templates/P-Admin/Support/supportHelpers";

function TicketReminderBell({ enabled }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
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

  return (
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
        <div className="absolute left-0 top-full z-50 mt-2 w-[min(100vw-2rem,22rem)] rounded-xl border border-gray-200 bg-white shadow-lg">
          <div className="border-b border-gray-100 px-3 py-2">
            <p className="text-xs font-bold text-gray-900">یادآوری پیگیری تیکت</p>
            <p className="text-[10px] text-gray-500">سررسید شده — زنگوله بالای پنل</p>
          </div>
          <ul className="max-h-72 overflow-y-auto divide-y divide-gray-100">
            {!items.length ? (
              <li className="px-3 py-4 text-xs text-gray-500 text-center">یادآوری سررسیدی نیست.</li>
            ) : (
              items.map((row) => (
                <li key={row.id} className="px-3 py-2.5 space-y-1">
                  <p className="text-xs font-bold text-gray-900">{row.title}</p>
                  {row.description ? <p className="text-[11px] text-gray-600 leading-5">{row.description}</p> : null}
                  <p className="text-[10px] text-gray-500">{formatDateTime(row.remind_at)}</p>
                  {row.ticket ? (
                    <Link
                      href={`/p-admin/tickets/${row.ticket_id}`}
                      className="block text-[11px] font-medium text-violet-800 hover:underline"
                      onClick={() => setOpen(false)}
                    >
                      تیکت {faId(row.ticket_id)} — {row.ticket.subject}
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    className="mt-1 rounded-md bg-gray-100 px-2 py-1 text-[10px] font-medium text-gray-800 hover:bg-gray-200"
                    onClick={() => dismiss(row.id)}
                  >
                    خوانده شد
                  </button>
                </li>
              ))
            )}
          </ul>
          <div className="border-t border-gray-100 px-3 py-2">
            <Link
              href="/p-admin/tickets"
              className="text-[11px] font-medium text-violet-800 hover:underline"
              onClick={() => setOpen(false)}
            >
              رفتن به تیکت‌ها / دستیار
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default TicketReminderBell;