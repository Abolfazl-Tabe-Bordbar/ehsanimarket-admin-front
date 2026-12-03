import { TopRightToast } from "@/components/modules/Toast";
import { baseUrl } from "@/data/variables";

export default async function confirmCashPayment(token, orderId) {
  try {
    const res = await fetch(`${baseUrl}/orders/confirm-cash-payment`, {
      method: "POST",
      headers: {
        cookies: token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ orderId }),
    });
    const data = await res.json();
    if (!data?.status) {
      TopRightToast.fire({ icon: "error", title: data?.message || "تأیید پرداخت ناموفق بود" });
    }
    return data;
  } catch (error) {
    TopRightToast.fire({ icon: "error", title: "خطا در تأیید پرداخت نقدی" });
    return { status: false };
  }
}