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

export async function getAdminActivityLogDetail(id) {
  try {
    const res = await fetch(`${baseUrl}/activity-logs/${encodeURIComponent(id)}`, {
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
  "category.create": "ایجاد دسته",
  "category.update": "ویرایش دسته",
  "category.delete": "حذف دسته",
  "subcategory.create": "ایجاد زیردسته",
  "subcategory.update": "ویرایش زیردسته",
  "subcategory.delete": "حذف زیردسته",
  "ticket.reply": "پاسخ به تیکت",
  "ticket.internal_note": "یادداشت داخلی تیکت",
  "ticket.update": "به‌روزرسانی تیکت",
  "order.status_change": "بررسی / تغییر وضعیت خرید",
  "article.create": "ایجاد مقاله",
  "article.update": "ویرایش مقاله",
  "article.delete": "حذف مقاله",
  "article.category.create": "ایجاد دسته مقاله",
  "article.category.update": "ویرایش دسته مقاله",
  "article.category.delete": "حذف دسته مقاله",
  "article.tag.create": "ایجاد برچسب مقاله",
  "article.tag.update": "ویرایش برچسب مقاله",
  "article.tag.delete": "حذف برچسب مقاله",
  "article.comment.approve": "تأیید نظر مقاله",
  "article.comment.reply": "پاسخ به نظر مقاله",
  "article.comment.delete": "حذف نظر مقاله",
  "banner.create": "ایجاد بنر",
  "banner.update": "ویرایش بنر",
  "banner.delete": "حذف بنر",
  "faq.create": "ایجاد سوال متداول",
  "faq.update": "ویرایش سوال متداول",
  "faq.delete": "حذف سوال متداول",
  "testimonial.create": "ثبت نظر مشتری",
  "testimonial.update": "ویرایش نظر مشتری",
  "testimonial.delete": "حذف نظر مشتری",
  "newsletter.subscriber.toggle": "تغییر وضعیت مشترک خبرنامه",
  "newsletter.subscriber.delete": "حذف مشترک خبرنامه",
  "newsletter.import": "ورود مشترکین خبرنامه",
  "seller_app_release.create": "انتشار نسخهٔ اپ فروشنده",
  "seller_app_release.activate": "فعال‌سازی نسخهٔ اپ فروشنده",
  "seller_app_release.delete": "حذف نسخهٔ اپ فروشنده",
};