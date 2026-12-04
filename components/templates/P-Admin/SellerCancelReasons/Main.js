import React from "react";
import AdminPageShell from "@/components/admin/ui/AdminPageShell";
import SellerCancelReasonsClient from "./SellerCancelReasonsClient";

function Main({ data }) {
  return (
    <AdminPageShell
      title="دلایل لغو سفارش (اپ فروشنده)"
      description="فروشنده هنگام لغو سفارش پرداخت‌نشده باید یکی از این دلایل را انتخاب کند؛ پیام مشتری روی سفارش ذخیره می‌شود."
    >
      <SellerCancelReasonsClient data={data} />
    </AdminPageShell>
  );
}

export default Main;