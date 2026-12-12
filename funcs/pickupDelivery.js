import axios from "axios";
import { baseUrl } from "@/data/variables";
import getCookie from "./cookies/getCookie";
import { TopRightToast } from "@/components/modules/Toast";

function adminHeaders() {
  return { cookies: getCookie("ramian-pakhsh-admin") };
}

export async function getPickupDeliverySettings() {
  const { data } = await axios.get(`${baseUrl}/pickup-delivery/settings`, { headers: adminHeaders() });
  return data;
}

export async function savePickupDeliverySettings(payload) {
  try {
    const { data } = await axios.put(`${baseUrl}/pickup-delivery/settings`, payload, {
      headers: adminHeaders(),
    });
    TopRightToast.fire({ icon: data.status ? "success" : "error", title: data.message });
    return data;
  } catch {
    TopRightToast.fire({ icon: "error", title: "خطایی رخ داده است" });
    return { status: false };
  }
}

export async function getPickupBranches() {
  const { data } = await axios.get(`${baseUrl}/pickup-branches`, { headers: adminHeaders() });
  return data;
}

export async function savePickupBranch(payload, id = null) {
  try {
    const url = id ? `${baseUrl}/pickup-branches/${id}` : `${baseUrl}/pickup-branches`;
    const method = id ? "put" : "post";
    const { data } = await axios[method](url, payload, { headers: adminHeaders() });
    TopRightToast.fire({ icon: data.status ? "success" : "error", title: data.message });
    return data;
  } catch {
    TopRightToast.fire({ icon: "error", title: "خطایی رخ داده است" });
    return { status: false };
  }
}

export async function deletePickupBranch(id) {
  try {
    const { data } = await axios.delete(`${baseUrl}/pickup-branches/${id}`, { headers: adminHeaders() });
    TopRightToast.fire({ icon: data.status ? "success" : "error", title: data.message });
    return data;
  } catch {
    TopRightToast.fire({ icon: "error", title: "خطایی رخ داده است" });
    return { status: false };
  }
}