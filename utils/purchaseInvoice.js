import { formatOrderItemQuantityFa, unitPriceFromBasis } from "@/funcs/priceBasisDisplay";

export const faNum = (value) => Number(value || 0).toLocaleString("fa-IR");

export function formatInvoiceDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}

export function buildPurchaseInvoiceModel(purchaseInfo, siteSettings = {}) {
  const user = purchaseInfo?.user || {};
  const items = (purchaseInfo?.orderItems || []).map((item, index) => {
    const basis = item.price_basis || 1;
    const unitPrice = unitPriceFromBasis(item.product_price, basis);
    const lineTotal = Number(item.total_price) || unitPrice * Number(item.count || 0);
    const variantParts = [item.variant_color, item.variant_design].filter(Boolean);
    const name = [item.product_name, variantParts.length ? `(${variantParts.join(" / ")})` : ""]
      .filter(Boolean)
      .join(" ");

    return {
      index: index + 1,
      name,
      quantityLabel: formatOrderItemQuantityFa(item),
      unitPrice,
      lineTotal,
      basis,
      bundlePrice: Number(item.product_price) || 0,
    };
  });

  const productsSubtotal = items.reduce((sum, row) => sum + row.lineTotal, 0);
  const shippingCost = Number(purchaseInfo?.shipping_cost || 0);
  const pickupFee = Number(purchaseInfo?.pickup_collection_fee || 0);
  const discountAmount = Number(purchaseInfo?.discount_amount || 0);
  const loyaltySavings = Number(purchaseInfo?.customer_class_loyalty_savings || 0);
  const grandTotal = Number(purchaseInfo?.total_price) || 0;
  const isPickup = purchaseInfo?.delivery_method === "pickup";

  const seller = {
    name:
      siteSettings?.about_title?.trim() || "لوازم قنادی و ظروف یکبارمصرف احسانی",
    address: siteSettings?.address?.trim() || "",
    phone:
      [siteSettings?.phone_mobile, siteSettings?.phone_landline]
        .filter((p) => String(p || "").trim())
        .join(" — ") || "",
    email: siteSettings?.email?.trim() || "",
  };

  const buyer = {
    name: `${user.first_name || ""} ${user.last_name || ""}`.trim() || "—",
    phone: user.phone_number || "—",
    province: user.province?.trim() || "—",
    city: user.city?.trim() || "—",
    address: user.address?.trim() || "—",
    postCode: user.post_code || "—",
  };

  return {
    orderId: purchaseInfo?.id,
    invoiceNumber: String(purchaseInfo?.id || "").padStart(6, "0"),
    issueDate: formatInvoiceDate(purchaseInfo?.paid_at || purchaseInfo?.createdAt),
    paymentRef: purchaseInfo?.payment?.ref_id || null,
    paymentMethod:
      purchaseInfo?.payment_method === "cash" ? "نقد / کارت‌به‌کارت" : "درگاه آنلاین",
    seller,
    buyer,
    items,
    productsSubtotal,
    shippingCost,
    pickupFee,
    discountAmount,
    loyaltySavings,
    loyaltyClassName: purchaseInfo?.customer_class_name || "",
    grandTotal,
    isPickup,
    deliveryLabel: isPickup ? "تحویل از شعبه" : "ارسال پستی",
  };
}