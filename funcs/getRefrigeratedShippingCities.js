import axios from "axios";
import { baseUrl } from "@/data/variables";
import getCookie from "./cookies/getCookie";

async function getRefrigeratedShippingCities() {
  const { data } = await axios.get(`${baseUrl}/refrigerated-shipping/cities`, {
    headers: { cookies: getCookie("ramian-pakhsh-admin") },
  });
  return data;
}

export default getRefrigeratedShippingCities;