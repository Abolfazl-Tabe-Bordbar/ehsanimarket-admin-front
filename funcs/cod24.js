import { baseUrl } from "@/data/variables";
import { TopRightToast } from "@/components/modules/Toast";
import getCookie from "./cookies/getCookie";

function authHeaders(extra = {}) {
  return {
    cookies: getCookie("ramian-pakhsh-admin"),
    ...extra,
  };
}

async function request(path, options = {}, { toast = false } = {}) {
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      cache: "no-store",
      ...options,
      headers: { ...authHeaders(), ...(options.headers || {}) },
    });
    const data = await res.json();
    if (toast && data?.message) {
      TopRightToast.fire({ icon: data.status ? "success" : "error", title: data.message });
    }
    return data;
  } catch {
    if (toast) TopRightToast.fire({ icon: "error", title: "خطایی رخ داده است. دوباره تلاش کنید" });
    return { status: false, message: "خطایی رخ داده است. دوباره تلاش کنید" };
  }
}

export const getCod24Status = () => request("/cod24/status");

export const getCod24WebhookLogs = (limit = 1000) =>
  request(`/cod24/webhook-logs?limit=${encodeURIComponent(String(limit))}`);

export const getCod24Carriers = () => request("/cod24/carriers");

export const getCod24ShopAddresses = () => request("/cod24/shop-addresses");

export const getCod24ShopAddressesConfig = () => request("/cod24/shop-addresses/config");

export const saveCod24ShopAddresses = (addresses) =>
  request("/cod24/shop-addresses", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ addresses }),
  }, { toast: true });

export const resolveCod24OrderCity = (orderId) =>
  request(`/orders/${orderId}/cod24/city`);

export const searchCod24Cities = (q) =>
  request(`/cod24/cities?q=${encodeURIComponent(q)}`);

export const getCod24PostPrice = (orderId, body = {}) =>
  request(`/orders/${orderId}/cod24/post-price`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

export const getCod24SnappboxPrice = (orderId, body = {}) =>
  request(`/orders/${orderId}/cod24/snappbox-price`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

export const testCod24SnappboxPrice = (body = {}) =>
  request("/cod24/snappbox-price-test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

export const testCod24SnappboxOrder = (body = {}) =>
  request("/cod24/snappbox-order-test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

export const queueOrderOnCod24 = (orderId, body = {}) =>
  request(`/orders/${orderId}/cod24/queue`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }, { toast: true });

export const setCod24Carrier = (orderId, body) =>
  request(`/orders/${orderId}/cod24/carrier`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }, { toast: true });

export const refreshCod24OrderStatus = (orderId) =>
  request(`/orders/${orderId}/cod24/refresh`, { method: "GET" }, { toast: true });