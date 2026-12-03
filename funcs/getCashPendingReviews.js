import { TopRightToast } from "@/components/modules/Toast";
import { baseUrl } from "@/data/variables";

export default async function getCashPendingReviews(token) {
  try {
    const res = await fetch(`${baseUrl}/orders/cash-pending-reviews`, {
      headers: { cookies: token },
      cache: "no-store",
    });
    return await res.json();
  } catch (error) {
    TopRightToast.fire({
      icon: "error",
      title: "خطا در دریافت سفارش‌های نقدی",
    });
    return { status: false, data: [] };
  }
}