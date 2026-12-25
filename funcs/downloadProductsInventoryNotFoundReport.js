import axios from "axios";
import { baseUrl } from "@/data/variables";
import getCookie from "./cookies/getCookie";
import { TopRightToast } from "@/components/modules/Toast";

async function downloadProductsInventoryNotFoundReport(file) {
  try {
    const formData = new FormData();
    formData.append("file", file);

    const response = await axios.post(
      `${baseUrl}/products/import-inventory/not-found-report`,
      formData,
      {
        headers: {
          cookies: getCookie("ramian-pakhsh-admin"),
        },
        responseType: "blob",
      }
    );

    if (response.data?.type?.includes("application/json")) {
      const text = await response.data.text();
      const payload = JSON.parse(text);
      const title =
        payload.message === "This route is not in my api"
          ? "مسیر گزارش در API فعال نیست. سرور API را restart کنید."
          : payload.message || "خطا در ساخت گزارش";
      TopRightToast.fire({ icon: "error", title });
      return { status: false };
    }

    const blob = new Blob([response.data], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const url = window.URL.createObjectURL(blob);
    const linkElem = document.createElement("a");
    linkElem.href = url;
    linkElem.download = "not_found_products.xlsx";
    linkElem.click();
    window.URL.revokeObjectURL(url);

    return { status: true };
  } catch (error) {
    TopRightToast.fire({
      icon: "error",
      title:
        error?.response?.status === 404
          ? "مسیر گزارش در API یافت نشد. API را restart کنید."
          : "خطایی رخ داده است. دوباره تلاش کنید",
    });
    return { status: false };
  }
}

export default downloadProductsInventoryNotFoundReport;
