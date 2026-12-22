import { formatOrderItemQuantityFa, unitPriceFromBasis } from "@/funcs/priceBasisDisplay";
import { tomansToPersianWords } from "@/utils/persianAmountWords";

export const faNum = (value) => Number(value || 0).toLocaleString("fa-IR");

function formatInvoiceDateTime(value) {
  if (!value) return "—";
  try {
    const d = new Date(value);
    const date = d.toLocaleDateString("fa-IR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const time = d.toLocaleTimeString("fa-IR", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    return `${date} ${time}`;
  } catch {
    return "—";
  }
}

export function instagramHandleFromUrl(url) {
  const raw = String(url || "").trim();
  if (!raw) return "";
  const match = raw.match(/instagram\.com\/([^/?#]+)/i);
  if (match?.[1]) return `@${match[1].replace(/^@/, "")}`;
  return raw.startsWith("@") ? raw : `@${raw.replace(/^@/, "")}`;
}

export function buildPurchaseInvoiceModel(purchaseInfo, siteSettings = {}) {
  const user = purchaseInfo?.user || {};
  const items = (purchaseInfo?.orderItems || []).map((item, index) => {
    const basis = item.price_basis || 1;
    const unitPrice = unitPriceFromBasis(item.product_price, basis);
    const lineTotal = Number(item.total_price) || unitPrice * Number(item.count || 0);
    const variantParts = [item.variant_color, item.variant_design].filter(Boolean);
    const variantLabel = variantParts.length ? variantParts.join(" / ") : "";

    return {
      index: index + 1,
      name: item.product_name || "—",
      variantLabel,
      quantityLabel: formatOrderItemQuantityFa(item),
      unitPrice,
      lineTotal,
      lineDiscount: 0,
      lineTotalAfterDiscount: lineTotal,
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

  const sellerPhone = [siteSettings?.phone_mobile, siteSettings?.phone_landline]
    .map((p) => String(p || "").trim())
    .find(Boolean);

  const seller = {
    name:
      siteSettings?.about_title?.trim() || "لوازم قنادی و ظروف یکبارمصرف احسانی",
    address: siteSettings?.address?.trim() || "",
    phone: sellerPhone || "",
    instagram: instagramHandleFromUrl(siteSettings?.instagram_url),
  };

  const buyer = {
    name: `${user.first_name || ""} ${user.last_name || ""}`.trim() || "—",
    phone: user.phone_number || "—",
    province: user.province?.trim() || "—",
    city: user.city?.trim() || "—",
    address: user.address?.trim() || "—",
    postCode: user.post_code || "—",
    shipTo: [
      user.province?.trim(),
      user.city?.trim(),
      user.address?.trim(),
    ]
      .filter(Boolean)
      .join("، "),
  };

  const issuedAt = purchaseInfo?.paid_at || purchaseInfo?.createdAt;
  const rawRef =
    purchaseInfo?.payment?.ref_id ??
    purchaseInfo?.payment_ref ??
    purchaseInfo?.ref_id ??
    null;
  const trackingCode = rawRef === 0 || rawRef === "0" || rawRef == null || rawRef === ""
    ? "—"
    : String(rawRef);

  return {
    orderId: purchaseInfo?.id,
    trackingCode,
    issueDateTime: formatInvoiceDateTime(issuedAt),
    paymentMethod: (() => {
      const m = purchaseInfo?.payment_method;
      if (m === "cash") return "کارت به کارت";
      if (m === "credit") return "خرید اعتباری";
      if (m === "pickup") return "تحویل در محل";
      return "درگاه آنلاین";
    })(),
    shippingMethodLabel: isPickup
      ? "تحویل از شعبه"
      : purchaseInfo?.delivery_method === "express"
        ? "ارسال سریع"
        : purchaseInfo?.delivery_method === "snappbox"
          ? "اسنپ‌باکس"
          : "پست پیشتاز",
    amountInWords: tomansToPersianWords(grandTotal),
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
  };
}