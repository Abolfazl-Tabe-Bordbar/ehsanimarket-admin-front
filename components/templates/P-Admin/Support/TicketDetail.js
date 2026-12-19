"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import CloseIcon from "@mui/icons-material/Close";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import StarIcon from "@mui/icons-material/Star";
import Loader from "@/components/modules/Loader";
import { TopRightToast } from "@/components/modules/Toast";
import { adminTicketFileUrl, getAdminTicket, replyAdminTicket, sendTicketUserSms, updateTicket } from "@/funcs/support";
import SmsOutlinedIcon from "@mui/icons-material/SmsOutlined";
import PhoneIphoneOutlinedIcon from "@mui/icons-material/PhoneIphoneOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import TicketAssistantPanel from "./TicketAssistantPanel";
import { fillCreditTicketMessage } from "@/utils/fillCreditTicketMessage";
import {
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  PriorityBadge,
  StatusBadge,
  fa,
  faId,
  formatDateTime,
  formatDuration,
} from "./supportHelpers";

const MAX_FILES = 3;
const MAX_MB = 5;
const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";
const ORDER_STATUS = { 0: "در انتظار پرداخت", 1: "پرداخت‌شده", 2: "لغوشده" };
const SMS_OPT_OUT_LEN = 6;

function insertAtCursor(field, snippet, onChange) {
  const value = field.value;
  const start = field.selectionStart ?? value.length;
  const end = field.selectionEnd ?? value.length;
  const before = value.slice(0, start);
  const after = value.slice(end);
  const lead = before && !/\s$/.test(before) ? " " : "";
  const trail = after && !/^\s/.test(after) ? " " : "";
  const insert = `${lead}${snippet}${trail}`;
  const next = before + insert + after;
  const caret = before.length + insert.length;
  onChange(next);
  field.focus();
  requestAnimationFrame(() => field.setSelectionRange(caret, caret));
}

function TicketCustomerSmsModal({
  open,
  onClose,
  phone,
  customerName,
  value,
  onChange,
  onSend,
  sending,
  isCreditTicket,
  creditTemplates,
  creditContext,
}) {
  const textareaRef = useRef(null);
  if (!open) return null;

  const totalLen = value.length + (/\nلغو11\s*$/i.test(value.trim()) ? 0 : SMS_OPT_OUT_LEN);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="ticket-sms-modal-title">
      <button
        type="button"
        className="absolute inset-0 bg-[#0f2744]/45 backdrop-blur-[2px]"
        onClick={sending ? undefined : onClose}
        aria-label="بستن"
      />
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-white/80 bg-white shadow-[0_24px_64px_-12px_rgba(15,39,68,0.35)]">
        <div className="relative overflow-hidden bg-gradient-to-l from-brand-navy via-[#1a3560] to-[#243b6b] px-5 py-5 text-white">
          <div className="pointer-events-none absolute -left-8 -top-8 h-28 w-28 rounded-full bg-[#CA8549]/25 blur-2xl" />
          <div className="relative flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/20">
              <SmsOutlinedIcon sx={{ fontSize: 26 }} />
            </span>
            <div className="min-w-0 pt-0.5">
              <h2 id="ticket-sms-modal-title" className="text-base font-bold leading-snug">
                ارسال پیامک به مشتری
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-white/75">
                پیام مستقیم به موبایل مشتری — جدا از پاسخ داخل تیکت
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={sending}
              className="mr-auto rounded-lg p-1 text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
              aria-label="بستن"
            >
              <CloseIcon sx={{ fontSize: 20 }} />
            </button>
          </div>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-800">
              <PhoneIphoneOutlinedIcon sx={{ fontSize: 16 }} className="text-[#CA8549]" />
              <span className="text-gray-500">گیرنده</span>
              <span dir="ltr" className="font-bold tracking-wide">
                {phone}
              </span>
            </span>
            {customerName ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-navy/5 px-2.5 py-1 text-[11px] text-brand-navy">
                <PersonOutlineIcon sx={{ fontSize: 14 }} />
                {customerName}
              </span>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="ticket-sms-body" className="text-xs font-bold text-gray-700">
                متن پیامک
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {isCreditTicket && creditTemplates?.length > 0 ? (
                  <select
                    className="admin-input !w-auto !py-1 !text-[11px] max-w-[11rem]"
                    value=""
                    onChange={(e) => {
                      const item = creditTemplates.find((row) => String(row.id) === e.target.value);
                      if (!item || !creditContext) return;
                      const filled = fillCreditTicketMessage(item.body, creditContext);
                      onChange(filled);
                    }}
                  >
                    <option value="">پیام خرید اعتباری...</option>
                    {creditTemplates.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                ) : null}
                <button
                  type="button"
                  className="rounded-lg border border-dashed border-[#CA8549]/40 bg-[#CA8549]/5 px-2 py-1 text-[11px] font-bold text-[#a56a38] transition hover:bg-[#CA8549]/10"
                  onClick={() => {
                    const field = textareaRef.current;
                    if (field) insertAtCursor(field, "fullname", onChange);
                    else onChange(value ? `${value} fullname` : "fullname");
                  }}
                >
                  + fullname
                </button>
              </div>
            </div>
            <textarea
              id="ticket-sms-body"
              ref={textareaRef}
              rows={5}
              maxLength={900}
              className="admin-input !rounded-xl !leading-7 resize-y min-h-[140px]"
              placeholder="مثال: fullname عزیز، برای پیگیری تیکت با شما تماس گرفتیم..."
              value={value}
              onChange={(e) => onChange(e.target.value)}
              disabled={sending}
            />
            <p className="text-left text-[11px] tabular-nums text-gray-400 dir-ltr">
              ~{totalLen.toLocaleString("fa-IR")} نویسه با احتساب لغو11
            </p>
          </div>

          <div className="flex gap-2 rounded-xl border border-amber-200/80 bg-gradient-to-l from-amber-50 to-orange-50/40 px-3 py-2.5 text-xs leading-6 text-amber-950">
            <InfoOutlinedIcon sx={{ fontSize: 18 }} className="shrink-0 text-amber-600 mt-0.5" />
            <span>
              عبارت <strong className="font-bold">لغو11</strong> به‌صورت خودکار در خط بعد به انتهای پیام اضافه می‌شود.
            </span>
          </div>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              className="admin-btn-secondary w-full sm:w-auto justify-center"
              onClick={onClose}
              disabled={sending}
            >
              انصراف
            </button>
            <button
              type="button"
              className="admin-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-1.5 !px-6"
              disabled={sending || !value.trim()}
              onClick={onSend}
            >
              <SendRoundedIcon sx={{ fontSize: 18 }} />
              {sending ? "در حال ارسال..." : "ارسال پیامک"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Attachments({ ticketId, files = [], dark }) {
  if (!files.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {files.map((name) =>
        /\.(jpe?g|png|webp)$/i.test(name) ? (
          <a key={name} href={adminTicketFileUrl(ticketId, name)} target="_blank" rel="noopener noreferrer">
            <img src={adminTicketFileUrl(ticketId, name)} alt="پیوست" className="h-20 w-20 rounded-lg border border-gray-200 bg-white object-cover" />
          </a>
        ) : (
          <a
            key={name}
            href={adminTicketFileUrl(ticketId, name)}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs ${dark ? "bg-white/15 text-white" : "border border-gray-200 bg-white text-gray-700"}`}
          >
            <PictureAsPdfOutlinedIcon sx={{ fontSize: 16 }} />
            فایل PDF
          </a>
        )
      )}
    </div>
  );
}

function SideBox({ title, children }) {
  return (
    <div className="admin-card space-y-3">
      <h3 className="text-sm font-bold text-brand-navy">{title}</h3>
      {children}
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-3 text-xs">
      <span className="shrink-0 text-gray-500">{label}</span>
      <span className="text-left text-gray-800">{children}</span>
    </div>
  );
}

function TicketDetail({ ticketId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [body, setBody] = useState("");
  const [files, setFiles] = useState([]);
  const [isInternal, setIsInternal] = useState(false);
  const [nextStatus, setNextStatus] = useState("waiting_customer");
  const [busy, setBusy] = useState(false);
  const [smsModalOpen, setSmsModalOpen] = useState(false);
  const [smsModalText, setSmsModalText] = useState("");
  const [smsSending, setSmsSending] = useState(false);
  const fileRef = useRef(null);
  const bottomRef = useRef(null);

  const load = useCallback(() => {
    getAdminTicket(ticketId).then((res) => {
      if (res?.status) setData(res.body);
      else setError(res?.message || "تیکت یافت نشد");
    });
  }, [ticketId]);

  useEffect(load, [load]);
  useEffect(() => {
    if (data) bottomRef.current?.scrollIntoView({ block: "nearest" });
  }, [data]);

  const change = async (payload) => {
    setBusy(true);
    const res = await updateTicket(ticketId, payload);
    setBusy(false);
    if (res?.status) load();
  };

  const addFiles = (list) => {
    const next = [...files];
    for (const file of list) {
      if (next.length >= MAX_FILES) break;
      if (!ACCEPT.split(",").includes(file.type) || file.size > MAX_MB * 1024 * 1024) {
        TopRightToast.fire({ icon: "error", title: `فقط تصویر یا pdf تا ${MAX_MB} مگابایت` });
        continue;
      }
      next.push(file);
    }
    setFiles(next);
  };

  const openSmsModal = () => {
    const phone = data?.ticket?.user?.phone_number;
    if (!phone) {
      TopRightToast.fire({ icon: "error", title: "شماره موبایل مشتری موجود نیست" });
      return;
    }
    setSmsModalText("");
    setSmsModalOpen(true);
  };

  const submitTicketSms = async () => {
    const text = smsModalText.trim();
    if (!text) {
      TopRightToast.fire({ icon: "warning", title: "متن پیام الزامی است" });
      return;
    }
    setSmsSending(true);
    const res = await sendTicketUserSms(ticketId, { message: text });
    setSmsSending(false);
    if (res?.status) {
      setSmsModalOpen(false);
      setSmsModalText("");
    }
  };

  const send = async (event) => {
    event.preventDefault();
    if (!body.trim() && !files.length) return;
    const formData = new FormData();
    formData.append("body", body.trim());
    formData.append("is_internal", isInternal ? "true" : "false");
    if (!isInternal) formData.append("next_status", nextStatus);
    files.forEach((file) => formData.append("files", file));
    setBusy(true);
    const res = await replyAdminTicket(ticketId, formData);
    setBusy(false);
    if (!res?.status) return;
    setBody("");
    setFiles([]);
    setIsInternal(false);
    load();
  };

  if (error) {
    return (
      <div className="admin-card text-center text-sm text-gray-500">
        {error}
        <Link href="/p-admin/tickets" className="mt-3 block text-brand-navy">بازگشت به تیکت‌ها</Link>
      </div>
    );
  }
  if (!data) return <p className="p-10 text-center text-sm text-gray-400">در حال بارگذاری...</p>;

  const {
    ticket,
    messages,
    order,
    previousTickets,
    agents,
    cannedReplies,
    isManager,
    currentAdminId,
    isCreditTicket,
    creditMessageTemplates,
    creditMessageContext,
  } = data;
  const firstResponse = ticket.first_response_at
    ? (new Date(ticket.first_response_at) - new Date(ticket.createdAt)) / 60000
    : null;

  const smsPhone = data?.ticket?.user?.phone_number;
  const smsCustomerName = data?.ticket?.user?.name;

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
      <TicketCustomerSmsModal
        open={smsModalOpen}
        onClose={() => !smsSending && setSmsModalOpen(false)}
        phone={smsPhone}
        customerName={smsCustomerName}
        value={smsModalText}
        onChange={setSmsModalText}
        onSend={submitTicketSms}
        sending={smsSending}
        isCreditTicket={isCreditTicket}
        creditTemplates={creditMessageTemplates}
        creditContext={creditMessageContext}
      />
      {busy && <Loader />}

      <div className="space-y-4 min-w-0">
        <div className="admin-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-gray-500">تیکت {faId(ticket.id)} — {ticket.category?.title || "بدون موضوع"}</p>
              <h2 className="mt-1 text-base font-bold text-gray-900">{ticket.subject}</h2>
            </div>
            <div className="flex items-center gap-2">
              <PriorityBadge priority={ticket.priority} />
              <StatusBadge status={ticket.status} />
            </div>
          </div>
        </div>

        <div className="admin-card space-y-4 bg-gray-50/60">
          {messages.map((message) => {
            if (message.sender_type === "system") {
              return (
                <p key={message.id} className="text-center text-[11px] text-gray-400">
                  {message.is_internal && <LockOutlinedIcon sx={{ fontSize: 12 }} className="ml-1" />}
                  {message.body} — {formatDateTime(message.createdAt)}
                </p>
              );
            }
            const fromUser = message.sender_type === "user";
            return (
              <div key={message.id} className={`flex ${fromUser ? "justify-start" : "justify-end"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 md:max-w-[75%] ${
                    message.is_internal
                      ? "border border-dashed border-amber-300 bg-amber-50"
                      : fromUser
                        ? "rounded-tr-sm border border-gray-100 bg-white"
                        : "rounded-tl-sm bg-brand-navy text-white"
                  }`}
                >
                  <p className={`mb-1 flex items-center gap-1 text-[11px] font-bold ${message.is_internal ? "text-amber-700" : fromUser ? "text-[#CA8549]" : "text-white/70"}`}>
                    {message.is_internal && <LockOutlinedIcon sx={{ fontSize: 12 }} />}
                    {message.sender_label}
                    {message.is_internal && " — یادداشت داخلی (مشتری نمی‌بیند)"}
                  </p>
                  {message.body && <p className="whitespace-pre-wrap text-sm leading-7">{message.body}</p>}
                  <Attachments ticketId={ticket.id} files={message.attachments} dark={!fromUser && !message.is_internal} />
                  <p className={`mt-1 text-[10px] ${!fromUser && !message.is_internal ? "text-white/60" : "text-gray-400"}`}>
                    {formatDateTime(message.createdAt)}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={send} className="admin-card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex rounded-xl bg-gray-100 p-1 text-xs">
              <button
                type="button"
                onClick={() => setIsInternal(false)}
                className={`rounded-lg px-3 py-1.5 ${!isInternal ? "bg-white font-bold text-brand-navy shadow-sm" : "text-gray-500"}`}
              >
                پاسخ به مشتری
              </button>
              <button
                type="button"
                onClick={() => setIsInternal(true)}
                className={`rounded-lg px-3 py-1.5 ${isInternal ? "bg-white font-bold text-amber-700 shadow-sm" : "text-gray-500"}`}
              >
                یادداشت داخلی
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {cannedReplies.length > 0 && !isInternal && (
                <select
                  className="admin-input !w-auto !py-1.5 text-xs"
                  value=""
                  onChange={(e) => {
                    const reply = cannedReplies.find((item) => String(item.id) === e.target.value);
                    if (reply) setBody((prev) => (prev ? `${prev}\n${reply.body}` : reply.body));
                  }}
                >
                  <option value="">درج پاسخ آماده...</option>
                  {cannedReplies.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              )}
              {isCreditTicket && creditMessageTemplates?.length > 0 && !isInternal && creditMessageContext && (
                <select
                  className="admin-input !w-auto !py-1.5 text-xs !border-violet-200 !bg-violet-50"
                  value=""
                  onChange={(e) => {
                    const item = creditMessageTemplates.find((row) => String(row.id) === e.target.value);
                    if (!item) return;
                    const filled = fillCreditTicketMessage(item.body, creditMessageContext);
                    setBody((prev) => (prev ? `${prev}\n\n${filled}` : filled));
                  }}
                >
                  <option value="">پیام خرید اعتباری...</option>
                  {creditMessageTemplates.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <textarea
            rows={5}
            maxLength={3000}
            className={`admin-input !rounded-xl ${isInternal ? "!border-amber-300 !bg-amber-50/50" : ""}`}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={isInternal ? "یادداشت برای همکاران (مشتری نمی‌بیند)" : "پاسخ به مشتری..."}
          />

          <input
            ref={fileRef}
            type="file"
            multiple
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => {
              addFiles(Array.from(e.target.files || []));
              e.target.value = "";
            }}
          />
          {files.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {files.map((file, index) => (
                <span key={`${file.name}-${index}`} className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2 py-1 text-xs">
                  <span className="max-w-[160px] truncate" dir="ltr">{file.name}</span>
                  <button type="button" onClick={() => setFiles(files.filter((_, i) => i !== index))} aria-label="حذف">
                    <CloseIcon sx={{ fontSize: 14 }} />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={files.length >= MAX_FILES}
              className="inline-flex items-center gap-1 text-xs text-gray-600 hover:text-brand-navy disabled:opacity-50"
            >
              <AttachFileIcon sx={{ fontSize: 16 }} />
              پیوست (حداکثر {fa(MAX_FILES)} فایل)
            </button>
            <div className="flex flex-wrap items-center gap-2">
              {!isInternal && (
                <label className="flex items-center gap-2 text-xs text-gray-600">
                  وضعیت بعد از ارسال:
                  <select className="admin-input !w-auto !py-1.5 text-xs" value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
                    {STATUS_OPTIONS.filter((item) => item.value !== "open").map((item) => (
                      <option key={item.value} value={item.value}>{item.label}</option>
                    ))}
                  </select>
                </label>
              )}
              <button type="submit" className={isInternal ? "admin-btn-secondary" : "admin-btn-primary"} disabled={!body.trim() && !files.length}>
                {isInternal ? "ثبت یادداشت" : "ارسال پاسخ"}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div className="space-y-4">
        <TicketAssistantPanel
          ticketId={ticket.id}
          ticketLabel={`#${faId(ticket.id)} — ${ticket.subject}`}
          compact
        />
        <SideBox title="مدیریت تیکت">
          <label className="block space-y-1 text-xs text-gray-600">
            وضعیت
            <select className="admin-input" value={ticket.status} onChange={(e) => change({ status: e.target.value })}>
              {STATUS_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-xs text-gray-600">
            اولویت
            <select className="admin-input" value={ticket.priority} onChange={(e) => change({ priority: e.target.value })}>
              {PRIORITY_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </label>
          <div className="space-y-1 text-xs text-gray-600">
            کارشناس مسئول
            {isManager ? (
              <select
                className="admin-input"
                value={ticket.assigned_admin_id || ""}
                onChange={(e) => change({ assigned_admin_id: e.target.value || null })}
              >
                <option value="">بدون کارشناس</option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>{agent.name}{agent.is_manager ? " (مدیر)" : ""}</option>
                ))}
              </select>
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 px-3 py-2">
                <span className="text-gray-800">{ticket.assignee?.name || "بدون کارشناس"}</span>
                {!ticket.assigned_admin_id && (
                  <button type="button" className="text-brand-navy hover:underline" onClick={() => change({ assigned_admin_id: currentAdminId })}>
                    برداشتن تیکت
                  </button>
                )}
              </div>
            )}
          </div>
        </SideBox>

        <SideBox title="مشتری">
          <Row label="نام">{ticket.user?.name || "—"}</Row>
          <Row label="موبایل"><span dir="ltr">{ticket.user?.phone_number || "—"}</span></Row>
          {ticket.user?.id && (
            <Link href={`/p-admin/users/${ticket.user.id}`} className="block text-xs text-brand-navy hover:underline">
              مشاهده پرونده کاربر
            </Link>
          )}
          <button
            type="button"
            className="admin-btn-secondary w-full inline-flex items-center justify-center gap-1.5 text-xs"
            onClick={openSmsModal}
            disabled={!ticket.user?.phone_number}
          >
            <SmsOutlinedIcon sx={{ fontSize: 16 }} />
            ارسال پیامک به مشتری
          </button>
        </SideBox>

        {order && (
          <SideBox title={`سفارش ${faId(order.id)}`}>
            <Row label="مبلغ">{fa(order.total_price)} تومان</Row>
            <Row label="وضعیت">{ORDER_STATUS[order.status] || "—"}</Row>
            <Row label="تاریخ">{formatDateTime(order.createdAt)}</Row>
            {order.payment_method === "credit" ? (
              <Link
                href="/p-admin/purchases?p=1&status=credit"
                className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-800 transition hover:bg-violet-100"
              >
                خریدهای اعتباری
              </Link>
            ) : null}
          </SideBox>
        )}

        <SideBox title="زمان‌ها">
          <Row label="ثبت">{formatDateTime(ticket.createdAt)}</Row>
          <Row label="اولین پاسخ">{firstResponse === null ? "هنوز پاسخ داده نشده" : formatDuration(firstResponse)}</Row>
          {ticket.resolved_at && <Row label="بسته‌شده">{formatDateTime(ticket.resolved_at)}{ticket.closed_automatically ? " (خودکار)" : ""}</Row>}
          {ticket.rating && (
            <Row label="رضایت مشتری">
              <span className="inline-flex items-center gap-0.5 text-[#e0a100]">
                {fa(ticket.rating)} <StarIcon sx={{ fontSize: 14 }} />
              </span>
              {ticket.rating_comment && <span className="mt-1 block text-gray-500">{ticket.rating_comment}</span>}
            </Row>
          )}
        </SideBox>

        <SideBox title="سوابق تیکت‌های این مشتری">
          {previousTickets.length ? (
            <ul className="space-y-2">
              {previousTickets.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-2 text-xs">
                  <Link href={`/p-admin/tickets/${item.id}`} className="truncate text-brand-navy hover:underline">
                    {faId(item.id)} — {item.subject}
                  </Link>
                  <StatusBadge status={item.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-gray-400">تیکت دیگری ندارد</p>
          )}
        </SideBox>
      </div>
    </div>
  );
}

export default TicketDetail;
