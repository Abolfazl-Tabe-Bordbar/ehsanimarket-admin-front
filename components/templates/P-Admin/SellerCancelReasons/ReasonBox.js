"use client";

import React, { useState } from "react";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import BorderColorOutlinedIcon from "@mui/icons-material/BorderColorOutlined";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import Loader from "@/components/modules/Loader";
import deleteSellerCancelReason from "@/funcs/deleteSellerCancelReason";
import ReasonFormPanel from "./ReasonFormPanel";

function displayMessage(props) {
  return props.message || props.title || props.user_message || "";
}

function ReasonBox(props) {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const text = displayMessage(props);

  const deleteHandler = () => {
    setIsLoading(true);
    deleteSellerCancelReason(props.id).then(() => {
      setIsLoading(false);
      props.getReasonsHandler();
    });
  };

  if (isEditing) {
    return (
      <ReasonFormPanel
        key={props.id}
        mode="edit"
        reasonId={props.id}
        defaultMessage={text}
        title="ویرایش دلیل لغو"
        submitLabel="ذخیره تغییرات"
        onClose={() => setIsEditing(false)}
        onSuccess={props.getReasonsHandler}
      />
    );
  }

  return (
    <div>
      {isLoading && <Loader />}
      <div className="admin-card overflow-hidden !p-0">
        <div className="flex flex-col gap-4 p-4 md:p-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 border border-slate-200">
                <CancelOutlinedIcon fontSize="small" />
              </div>
              <p className="text-sm md:text-base font-bold text-brand-navy leading-7">{text}</p>
            </div>

            <div className="admin-card-actions shrink-0">
              <button type="button" className="admin-action-edit" onClick={() => setIsEditing(true)}>
                <BorderColorOutlinedIcon sx={{ fontSize: 16 }} />
                ویرایش
              </button>
              <button type="button" className="admin-action-delete" onClick={deleteHandler}>
                <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                حذف
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReasonBox;