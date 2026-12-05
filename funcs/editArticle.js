import axios from "axios";
import { baseUrl } from "@/data/variables";
import getCookie from "./cookies/getCookie";
import { TopRightToast } from "@/components/modules/Toast";
import Swal from "sweetalert2";

async function editArticle(id, articleData, options = {}) {
  try {
    const formData = new FormData();
    Object.entries(articleData).forEach(([key, value]) => {
      if (key === "cover" && value instanceof File) {
        formData.append("cover", value);
      } else if (value !== undefined && value !== null && key !== "cover") {
        formData.append(key, value);
      }
    });

    const { data } = await axios.put(`${baseUrl}/articles/${id}`, formData, {
      headers: { cookies: getCookie("ramian-pakhsh-admin") },
    });

    if (data.status) {
      if (typeof options.onSuccess === "function") {
        options.onSuccess(data);
      } else {
        Swal.fire({ icon: "success", title: data.message }).then(() =>
          window.location.reload()
        );
      }
    } else {
      Swal.fire({ icon: "error", title: data.message });
    }
    return data;
  } catch (error) {
    TopRightToast.fire({
      icon: "error",
      title: "خطایی رخ داده است. دوباره تلاش کنید",
    });
  }
}

export default editArticle;
