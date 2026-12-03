import { TopRightToast } from "@/components/modules/Toast";
import { baseUrl } from "@/data/variables";

async function getShopBankCards(token) {
  try {
    const res = await fetch(`${baseUrl}/shop-bank-cards`, {
      headers: { cookies: token },
      cache: "no-store",
    });
    return await res.json();
  } catch (error) {
    TopRightToast.fire({
      icon: "error",
      title: "خطایی رخ داده است. دوباره تلاش کنید",
    });
    return { status: false, body: [], banks: [] };
  }
}

export default getShopBankCards;