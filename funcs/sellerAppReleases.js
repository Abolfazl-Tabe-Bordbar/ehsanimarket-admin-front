import axios from "axios";
import { apiBaseUrl, baseUrl } from "@/data/variables";
import getCookie from "./cookies/getCookie";
import { TopRightToast } from "@/components/modules/Toast";

const authHeaders = () => ({ cookies: getCookie("ramian-pakhsh-admin") });

async function request(path, options = {}) {
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      cache: "no-store",
      headers: authHeaders(),
      ...options,
    });
    return await res.json();
  } catch {
    return { status: false, message: "خطایی رخ داده است. دوباره تلاش کنید" };
  }
}

export const getSellerAppReleases = (platform) => {
  const q = platform ? `?platform=${encodeURIComponent(platform)}` : "";
  return request(`/seller-app-releases${q}`);
};

const directAdminsUrl = `${apiBaseUrl.replace(/\/$/, "")}/admins`;

/**
 * apk/exe از پروکسی Next رد نمی‌شود — توکن کوچک از پروکسی، فایل مستقیم به api.ehsanimarket.ir.
 */
export async function createSellerAppRelease({ platform, version_name, version_code, release_notes, package: file }) {
  try {
    const tokenRes = await request("/seller-app-releases/upload-token");
    if (!tokenRes?.status || !tokenRes.upload_token) {
      TopRightToast.fire({
        icon: "error",
        title: tokenRes?.message || "دریافت مجوز آپلود ممکن نشد. صفحه را رفرش کنید.",
      });
      return { status: false };
    }

    const formData = new FormData();
    formData.append("platform", platform);
    formData.append("version_name", version_name);
    formData.append("version_code", String(version_code));
    if (release_notes) formData.append("release_notes", release_notes);
    formData.append("package", file);

    const { data } = await axios.post(`${directAdminsUrl}/seller-app-releases`, formData, {
      headers: { "X-Seller-App-Upload-Token": tokenRes.upload_token },
      timeout: 10 * 60 * 1000,
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    });
    if (data?.message) {
      TopRightToast.fire({ icon: data.status ? "success" : "error", title: data.message });
    }
    return data;
  } catch (error) {
    const status = error?.response?.status;
    const msg =
      status === 502 || status === 413 || error?.code === "ERR_NETWORK"
        ? "آپلود ناموفق بود. API را دیپلوی کنید و روی دامنهٔ api حد client_max_body_size (حداقل 100m) را تنظیم کنید."
        : error?.response?.data?.message || "خطایی رخ داده است. دوباره تلاش کنید";
    TopRightToast.fire({ icon: "error", title: msg });
    return { status: false };
  }
}

export async function activateSellerAppRelease(id) {
  try {
    const { data } = await axios.put(`${baseUrl}/seller-app-releases/${id}/activate`, null, { headers: authHeaders() });
    if (data?.message) TopRightToast.fire({ icon: data.status ? "success" : "error", title: data.message });
    return data;
  } catch {
    TopRightToast.fire({ icon: "error", title: "خطایی رخ داده است. دوباره تلاش کنید" });
    return { status: false };
  }
}

export async function deleteSellerAppRelease(id) {
  try {
    const { data } = await axios.delete(`${baseUrl}/seller-app-releases/${id}`, { headers: authHeaders() });
    if (data?.message) TopRightToast.fire({ icon: data.status ? "success" : "error", title: data.message });
    return data;
  } catch {
    TopRightToast.fire({ icon: "error", title: "خطایی رخ داده است. دوباره تلاش کنید" });
    return { status: false };
  }
}

export function sellerAppDownloadHref(downloadPath) {
  if (!downloadPath) return "#";
  if (downloadPath.startsWith("http")) return downloadPath;
  return `${apiBaseUrl.replace(/\/$/, "")}${downloadPath}`;
}