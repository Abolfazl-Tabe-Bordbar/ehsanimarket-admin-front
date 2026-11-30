import { baseUrl } from "@/data/variables";
import { TopRightToast } from "@/components/modules/Toast";
import getCookie from "./cookies/getCookie";

async function request(path, options = {}, { toast = false } = {}) {
  try {
    const res = await fetch(`${baseUrl}${path}`, { cache: "no-store", ...options });
    const data = await res.json();
    if (toast && data?.message) TopRightToast.fire({ icon: data.status ? "success" : "error", title: data.message });
    return data;
  } catch {
    if (toast) TopRightToast.fire({ icon: "error", title: "خطایی رخ داده است. دوباره تلاش کنید" });
    return { status: false, message: "خطایی رخ داده است. دوباره تلاش کنید" };
  }
}

export const getKcoSettings = () => request("/kco/settings");
export const saveKcoSettings = (token) =>
  request("/kco/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) }, { toast: true });

export const getKcoStockSyncLogs = (page = 1) =>
  request(`/kco/stock-sync/logs?page=${page}&limit=20`);

export const runKcoStockSyncNow = () =>
  request("/kco/stock-sync/run", { method: "POST" }, { toast: true });

export const previewKcoStock = (code) =>
  request(`/kco/stock-preview?code=${encodeURIComponent(code)}`);

export const getKcoStockSyncSettings = () => request("/kco/stock-sync/settings");

export const saveKcoStockSyncSettings = (payload) =>
  request(
    "/kco/stock-sync/settings",
    { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
    { toast: true }
  );

/** هر محصول با کارآمد چک می‌شود؛ بدون product_ids همه محصولات فعال */
export const auditKcoWarehouse = (productIds) =>
  request("/kco/warehouse-audit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      cookies: getCookie("ramian-pakhsh-admin"),
    },
    body: JSON.stringify(
      Array.isArray(productIds) && productIds.length ? { product_ids: productIds } : {}
    ),
  });
