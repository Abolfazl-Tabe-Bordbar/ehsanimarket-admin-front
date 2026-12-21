import FreeShippingMain from "@/components/templates/P-Admin/FreeShipping/Main";
import { cookies } from "next/headers";
import getFestivals from "@/funcs/getFestivals";

export const metadata = {
  title: "احسانی مارکت - ارسال رایگان",
};

async function FreeShippingPage() {
  const token = (await cookies()).get("ramian-pakhsh-admin");
  const data = await getFestivals(token?.value);

  return <FreeShippingMain data={data} />;
}

export default FreeShippingPage;