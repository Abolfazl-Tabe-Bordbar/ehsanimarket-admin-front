import { buildVariantOptionsPayload } from "@/components/modules/ProductVariantOptionsEditor";

export function appendVariantOptionsToFormData(formData, { colorOptions, designOptions }) {
  const color = buildVariantOptionsPayload(colorOptions);
  const design = buildVariantOptionsPayload(designOptions);
  formData.append("color_options", JSON.stringify(color.payload));
  formData.append("design_options", JSON.stringify(design.payload));
  for (const file of color.files) {
    formData.append("variant_image", file);
  }
  for (const file of design.files) {
    formData.append("variant_image", file);
  }
}