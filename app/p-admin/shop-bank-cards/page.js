import React from "react";
import AdminPageShell from "@/components/admin/ui/AdminPageShell";
import ShopBankCardsClient from "@/components/templates/P-Admin/ShopBankCards/ShopBankCardsClient";
import getShopBankCards from "@/funcs/getShopBankCards";
import { cookies } from "next/headers";

export const metadata = {
  title: "احسانی مارکت - کارت‌های فروشگاه",
};

async function page() {
  const token = (await cookies()).get("ramian-pakhsh-admin");
  const data = await getShopBankCards(token?.value);

  return (
    <AdminPageShell
      title="کارت‌های فروشگاه"
      description="مدیریت شماره کارت و شبا برای واریز مشتریان"
    >
      <ShopBankCardsClient initialCards={data?.body || []} initialBanks={data?.banks || []} />
    </AdminPageShell>
  );
}

export default page;