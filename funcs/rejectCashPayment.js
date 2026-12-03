import { TopRightToast } from "@/components/modules/Toast";
import { baseUrl } from "@/data/variables";

export default async function rejectCashPayment(token, orderId, rejectionReasonId) {
  try {
    const res = await fetch(`${baseUrl}/orders/reject-cash-payment`, {
      method: "POST",
      headers: {
        cookies: token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ orderId, rejection_reason_id: rejectionReasonId }),
    });
    const data = await res.json();
    if (!data?.status) {
      TopRightToast.fire({ icon: "error", title: data?.message || "رد سفارش ناموفق بود" });
    }
    return data;
  } catch (error) {
    TopRightToast.fire({ icon: "error", title: "خطا در رد سفارش نقدی" });
    return { status: false };
  }
}