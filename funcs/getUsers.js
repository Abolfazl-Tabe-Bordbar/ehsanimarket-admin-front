import { TopRightToast } from "@/components/modules/Toast";
import { baseUrl } from "@/data/variables";

async function getUsers(token, page, limit, filters = {}) {
  try {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });

    if (filters.province) params.set("province", filters.province);
    if (filters.city) params.set("city", filters.city);
    if (filters.q) params.set("q", filters.q);
    if (filters.tag_id) params.set("tag_id", filters.tag_id);
    if (filters.customer_class_id) params.set("customer_class_id", filters.customer_class_id);

    const res = await fetch(`${baseUrl}/users?${params.toString()}`, {
      headers: {
        cookies: token,
      },
    });
    const resData = await res.json();

    return resData;
  } catch (error) {
    TopRightToast.fire({
      icon: "error",
      title: "خطایی رخ داده است. دوباره تلاش کنید",
    });
  }
}

export default getUsers;
