import axios from "axios";
import { baseUrl } from "@/data/variables";
import getCookie from "./cookies/getCookie";
import { TopRightToast } from "@/components/modules/Toast";

function adminHeaders() {
  return { cookies: getCookie("ramian-pakhsh-admin") };
}

export async function getExpressShippingRequests(status) {
  const params = status ? { status } : {};
  const { data } = await axios.get(`${baseUrl}/express-shipping`, {
    headers: adminHeaders(),
    params,
  });
  return data;
}

export async function reviewExpressShippingRequest(id, decision) {
  try {
    const { data } = await axios.post(
      `${baseUrl}/express-shipping/${id}/review`,
      { decision },
      { headers: adminHeaders() }
    );
    TopRightToast.fire({ icon: data.status ? "success" : "error", title: data.message });
    return data;
  } catch {
    TopRightToast.fire({ icon: "error", title: "خطایی رخ داده است" });
    return { status: false };
  }
}
