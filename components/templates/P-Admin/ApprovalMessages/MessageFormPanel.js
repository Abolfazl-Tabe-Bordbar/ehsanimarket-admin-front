"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import CloseIcon from "@mui/icons-material/Close";
import Loader from "@/components/modules/Loader";
import createApprovalMessage from "@/funcs/createApprovalMessage";
import editApprovalMessage from "@/funcs/editApprovalMessage";

function MessageFormPanel({
  mode = "add",
  stage = "approve",
  messageId,
  defaultUserMessage = "",
  defaultMessageTitle = "",
  title,
  submitLabel,
  onClose,
  onSuccess,
}) {
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    formState: { errors },
    handleSubmit,
    reset,
  } = useForm({
    defaultValues: { title: defaultMessageTitle, user_message: defaultUserMessage },
  });

  const onSubmit = (data) => {
    const payload = {
      title: data.title?.trim(),
      user_message: data.user_message?.trim(),
      stage,
    };

    setIsLoading(true);
    const request =
      mode === "edit"
        ? editApprovalMessage(payload, messageId)
        : createApprovalMessage(payload);

    request.then((res) => {
      setIsLoading(false);
      if (res?.status) {
        if (mode === "add") reset();
        onSuccess?.();
        onClose?.();
      }
    });
  };

  return (
    <>
      {isLoading && <Loader />}
      <div className="admin-card px-4 py-4 mb-4">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-sm md:text-base font-bold text-brand-navy">{title}</h2>
          <button
            type="button"
            className="text-gray-400 hover:text-gray-600"
            onClick={onClose}
            aria-label="بستن"
          >
            <CloseIcon fontSize="small" />
          </button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label
              htmlFor={`approval-title-${mode}-${messageId || "new"}`}
              className="block text-sm font-bold"
            >
              عنوان
            </label>
            <input
              id={`approval-title-${mode}-${messageId || "new"}`}
              type="text"
              className="admin-input"
              placeholder="مثلاً: تأیید و شروع آماده‌سازی"
              {...register("title", { required: true, minLength: 2, maxLength: 120 })}
            />
            {errors.title?.type === "minLength" && (
              <p className="text-red-500 text-xs mr-2">عنوان باید حداقل ۲ کاراکتر باشد</p>
            )}
            {errors.title?.type === "required" && (
              <p className="text-red-500 text-xs mr-2">عنوان اجباری است</p>
            )}
          </div>
          <div className="space-y-2">
            <label
              htmlFor={`approval-user-${mode}-${messageId || "new"}`}
              className="block text-sm font-bold"
            >
              پیام برای کاربر
            </label>
            <textarea
              id={`approval-user-${mode}-${messageId || "new"}`}
              rows={3}
              className="admin-input !rounded-2xl"
              placeholder="این پیام در پنل سفارشات کاربر نمایش داده می‌شود"
              {...register("user_message", { required: true, minLength: 2 })}
            />
            {errors.user_message?.type === "minLength" && (
              <p className="text-red-500 text-xs mr-2">
                پیام کاربر باید حداقل ۲ کاراکتر باشد
              </p>
            )}
            {errors.user_message?.type === "required" && (
              <p className="text-red-500 text-xs mr-2">پیام کاربر اجباری است</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="submit" className="admin-btn-primary !py-2 !px-5 text-sm">
              {submitLabel}
            </button>
            <button
              type="button"
              className="admin-btn-secondary !py-2 !px-5 text-sm"
              onClick={onClose}
            >
              انصراف
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

export default MessageFormPanel;
