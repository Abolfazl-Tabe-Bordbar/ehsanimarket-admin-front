import axios from "axios";
import { baseUrl } from "@/data/variables";
import getCookie from "./cookies/getCookie";
import { TopRightToast } from "@/components/modules/Toast";

export default async function patchProductCode(productId, productCode) {
  try {
    const { data } = await axios.patch(
      `${baseUrl}/products/${productId}/product-code`,
      { product_code: productCode },
      {
        headers: {
          cookies: getCookie("ramian-pakhsh-admin"),
        },
      }
    );

    if (data.status) {
      if (data.message !== "تغییری نیست") {
        TopRightToast.fire({
          icon: "success",
          title: data.message || "کد محصول ذخیره شد",
        });
      }
    } else {
      TopRightToast.fire({
        icon: "error",
        title: data.message || "ذخیره کد محصول ناموفق بود",
      });
    }

    return data;
  } catch {
    TopRightToast.fire({
      icon: "error",
      title: "خطایی رخ داده است. دوباره تلاش کنید",
    });
    return { status: false };
  }
}