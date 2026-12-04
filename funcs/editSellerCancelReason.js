import { TopRightToast } from "@/components/modules/Toast";
import { baseUrl } from "@/data/variables";
import getCookie from "@/funcs/cookies/getCookie";

export default async function editSellerCancelReason(payload, reasonId) {
  try {
    const res = await fetch(`${baseUrl}/seller-order-cancel-reasons/${reasonId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        cookies: getCookie("ramian-pakhsh-admin"),
      },
      body: JSON.stringify(payload),
    });
    const resData = await res.json();
    TopRightToast.fire({
      icon: resData?.status ? "success" : "error",
      title: resData?.message || "خطا",
    });
    return resData;
  } catch (error) {
    TopRightToast.fire({ icon: "error", title: "خطایی رخ داده است" });
  }
}