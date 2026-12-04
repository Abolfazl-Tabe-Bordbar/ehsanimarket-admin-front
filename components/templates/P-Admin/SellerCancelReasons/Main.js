import React from "react";
import AdminPageShell from "@/components/admin/ui/AdminPageShell";
import SellerCancelReasonsClient from "./SellerCancelReasonsClient";

function Main({ data }) {
  return (
    <AdminPageShell
      title="دلایل لغو سفارش (اپ فروشنده)"
      description="فروشنده هنگام لغو سفارش پرداخت‌نشده (قبل از نهایی شدن خرید) یکی از این دلایل را انتخاب می‌کند."
    >
      <SellerCancelReasonsClient data={data} />
    </AdminPageShell>
  );
}

export default Main;