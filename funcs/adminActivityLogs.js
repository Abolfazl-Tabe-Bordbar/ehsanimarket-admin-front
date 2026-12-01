import { baseUrl } from "@/data/variables";
import getCookie from "./cookies/getCookie";

function authHeaders() {
  return { cookies: getCookie("ramian-pakhsh-admin") };
}

function qs(params) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : "";
}

export async function getAdminActivityLogs(filters = {}) {
  try {
    const res = await fetch(`${baseUrl}/activity-logs${qs(filters)}`, {
      headers: authHeaders(),
      cache: "no-store",
    });
    return await res.json();
  } catch {
    return { status: false, message: "خطایی رخ داده است. دوباره تلاش کنید" };
  }
}

export async function getAdminActivitySummary(filters = {}) {
  try {
    const res = await fetch(`${baseUrl}/activity-logs/summary${qs(filters)}`, {
      headers: authHeaders(),
      cache: "no-store",
    });
    return await res.json();
  } catch {
    return { status: false, message: "خطایی رخ داده است. دوباره تلاش کنید" };
  }
}

export const ACTIVITY_ACTION_LABELS = {
  "product.create": "ایجاد محصول",
  "product.update": "ویرایش محصول",
  "product.delete": "حذف (غیرفعال) محصول",
  "product.stock_adjust": "تغییر دستی موجودی",
  "product.product_code": "تغییر شناسه کارآمد",
  "product.kco_apply": "اعمال موجودی از کارآمد",
  "product.import_inventory": "ورود موجودی از اکسل",
  "product.update_prices": "به‌روزرسانی قیمت گروهی",
};