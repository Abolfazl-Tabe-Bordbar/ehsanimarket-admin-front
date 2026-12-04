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
  defaultMessage = "",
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
    defaultValues: { message: defaultMessage },
  });

  const onSubmit = (data) => {
    const payload = { message: data.message?.trim() };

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
            <label htmlFor={`seller-cancel-message-${reasonId || "new"}`} className="block text-sm font-bold">
              متن دلیل (همان را فروشنده در اپ انتخاب می‌کند)
            </label>
            <textarea
              id={`seller-cancel-message-${reasonId || "new"}`}
              rows={3}
              className="admin-input w-full"
              placeholder="مثلاً: مشتری منصرف شد"
              {...register("message", { required: "متن دلیل الزامی است", minLength: 2 })}
            />
            {errors.message ? <p className="text-xs text-red-600">{errors.message.message}</p> : null}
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