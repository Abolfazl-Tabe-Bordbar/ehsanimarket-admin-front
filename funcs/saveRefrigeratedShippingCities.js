import axios from "axios";
import { baseUrl } from "@/data/variables";
import getCookie from "./cookies/getCookie";
import { TopRightToast } from "@/components/modules/Toast";

async function saveRefrigeratedShippingCities(cityNames) {
  try {
    const { data } = await axios.put(
      `${baseUrl}/refrigerated-shipping/cities`,
      { city_names: cityNames },
      { headers: { cookies: getCookie("ramian-pakhsh-admin") } }
    );
    TopRightToast.fire({
      icon: data.status ? "success" : "error",
      title: data.message,
    });
    return data;
  } catch {
    TopRightToast.fire({
      icon: "error",
      title: "خطا در ذخیره شهرهای یخچالی",
    });
    return { status: false };
  }
}

export default saveRefrigeratedShippingCities;