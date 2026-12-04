import React from "react";
import { cookies } from "next/headers";
import getSellerCancelReasons from "@/funcs/getSellerCancelReasons";
import Main from "@/components/templates/P-Admin/SellerCancelReasons/Main";

export const metadata = {
  title: "احسانی مارکت - دلایل لغو سفارش فروشنده",
};

async function page() {
  const token = (await cookies()).get("ramian-pakhsh-admin");
  const data = await getSellerCancelReasons(token?.value);
  return <Main data={data} />;
}

export default page;