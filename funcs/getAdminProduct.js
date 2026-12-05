import { TopRightToast } from "@/components/modules/Toast";
import { baseUrl } from "@/data/variables";

async function getAdminProduct(token, productId) {
  try {
    const res = await fetch(`${baseUrl}/products/${productId}`, {
      headers: { cookies: token },
      cache: "no-store",
    });
    return res.json();
  } catch (error) {
    TopRightToast.fire({
      icon: "error",
      title: "خطایی رخ داده است. دوباره تلاش کنید",
    });
    return { status: false };
  }
}

export default getAdminProduct;