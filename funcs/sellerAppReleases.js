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

export async function createSellerAppRelease({ platform, version_name, version_code, release_notes, package: file }) {
  try {
    const formData = new FormData();
    formData.append("platform", platform);
    formData.append("version_name", version_name);
    formData.append("version_code", String(version_code));
    if (release_notes) formData.append("release_notes", release_notes);
    formData.append("package", file);

    const { data } = await axios.post(`${baseUrl}/seller-app-releases`, formData, { headers: authHeaders() });
    if (data?.message) {
      TopRightToast.fire({ icon: data.status ? "success" : "error", title: data.message });
    }
    return data;
  } catch {
    TopRightToast.fire({ icon: "error", title: "خطایی رخ داده است. دوباره تلاش کنید" });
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