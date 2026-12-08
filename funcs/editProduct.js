import axios from "axios";
import { baseUrl } from "@/data/variables";
import getCookie from "./cookies/getCookie";
import { TopRightToast } from "@/components/modules/Toast";
import { appendVariantOptionsToFormData } from "./variantOptionsForm";

async function editProduct(productData, productId, options = {}) {
  try {
    const formData = new FormData();
    formData.append("name", productData.name);
    formData.append("senf_id", productData.senf_id);
    formData.append("price", productData.price);
    formData.append("totalPrice", productData.totalPrice);
    formData.append("description", productData.description);
    formData.append("features", JSON.stringify(productData.features));
    appendVariantOptionsToFormData(formData, {
      colorOptions: productData.color_options || [],
      designOptions: productData.design_options || [],
    });
    for (let i = 0; i < productData.images.length; i++) {
      formData.append("image", productData.images[i]);
    }
    formData.append("delete_images", JSON.stringify(productData.delete_images));
    formData.append("count", productData.count);
    formData.append("stock_sync_percent", productData.stock_sync_percent ?? 100);
    formData.append("weight_kg", productData.weight_kg ?? 0);
    formData.append("price_basis", productData.price_basis ?? 1);
    formData.append(
      "customer_class_discount_eligible",
      productData.customer_class_discount_eligible === false ? "0" : "1",
    );
    formData.append("is_refrigerated", productData.is_refrigerated ? "1" : "0");
    formData.append("brand_id", productData.brand_id || "");
    if (productData.product_code?.trim()) {
      formData.append("product_code", productData.product_code.trim());
    } else {
      formData.append("product_code", "");
    }

    const { data } = await axios.put(
      `${baseUrl}/products/${productId}`,
      formData,
      {
        headers: {
          cookies: getCookie("ramian-pakhsh-admin"),
        },
      }
    );

    TopRightToast.fire({
      icon: data.status ? "success" : "error",
      title: data.message,
    });
    if (data.status && typeof options.onSuccess === "function") {
      options.onSuccess(data);
    }
    return data;
  } catch (error) {
    TopRightToast.fire({
      icon: "error",
      title: "خطایی رخ داده است. دوباره تلاش کنید",
    });
  }
}

export default editProduct;
