"use client";
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import CloseIcon from "@mui/icons-material/Close";
import Loader from "@/components/modules/Loader";
import createSellerCancelReason from "@/funcs/createSellerCancelReason";
import editSellerCancelReason from "@/funcs/editSellerCancelReason";

function ReasonFormPanel({
  mode = "add",
  reasonId,
  defaultTitle = "",
  defaultUserMessage = "",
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
    defaultValues: {
      title: defaultTitle,
      user_message: defaultUserMessage,
    },
  });

  const onSubmit = (data) => {
    const payload = {
      title: data.title?.trim(),
      user_message: data.user_message?.trim(),
    };

    setIsLoading(true);
    const request =
      mode === "edit"
        ? editSellerCancelReason(payload, reasonId)
        : createSellerCancelReason(payload);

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
          <button type="button" className="text-gray-400 hover:text-gray-600" onClick={onClose} aria-label="بستن">
            <CloseIcon fontSize="small" />
          </button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor={`seller-cancel-title-${reasonId || "new"}`} className="block text-sm font-bold">
              عنوان در اپ فروشنده
            </label>
            <input
              id={`seller-cancel-title-${reasonId || "new"}`}
              className="admin-input w-full"
              {...register("title", { required: "عنوان الزامی است", minLength: 2 })}
            />
            {errors.title ? <p className="text-xs text-red-600">{errors.title.message}</p> : null}
          </div>
          <div className="space-y-2">
            <label htmlFor={`seller-cancel-user-${reasonId || "new"}`} className="block text-sm font-bold">
              پیام ذخیره‌شده برای مشتری (روی سفارش)
            </label>
            <textarea
              id={`seller-cancel-user-${reasonId || "new"}`}
              rows={3}
              className="admin-input w-full"
              {...register("user_message", { required: "پیام مشتری الزامی است", minLength: 2 })}
            />
            {errors.user_message ? <p className="text-xs text-red-600">{errors.user_message.message}</p> : null}
          </div>
          <div className="flex justify-end">
            <button type="submit" className="admin-btn-primary">
              {submitLabel}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

export default ReasonFormPanel;