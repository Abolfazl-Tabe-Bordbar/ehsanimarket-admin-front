import axios from "axios";
import { baseUrl } from "@/data/variables";
import getCookie from "./cookies/getCookie";
import { TopRightToast } from "@/components/modules/Toast";

async function reverseZarinpalPayment(orderId) {
  try {
    const { data } = await axios.post(
      `${baseUrl}/orders/${orderId}/zarinpal-reverse`,
      { orderId },
      {
        headers: {
          cookies: getCookie("ramian-pakhsh-admin"),
        },
      }
    );
    TopRightToast.fire({
      icon: data.status ? "success" : "error",
      title: data.message,
    });
    return data;
  } catch {
    TopRightToast.fire({
      icon: "error",
      title: "خطایی رخ داده است. دوباره تلاش کنید",
    });
    return { status: false };
  }
}

export default reverseZarinpalPayment;
