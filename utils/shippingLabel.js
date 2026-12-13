import { buildPurchaseInvoiceModel, faNum, instagramHandleFromUrl } from "@/utils/purchaseInvoice";
import { uploadUrl } from "@/data/variables";

export { faNum };

function firstFilled(...values) {
  for (const value of values) {
    const text = String(value || "").trim();
    if (text) return text;
  }
  return "";
}

export function shippingLabelLogoSrc(filename) {
  if (filename) return `${uploadUrl}/site_settings/${filename}`;
  return "/images/logo-1.png";
}

export function buildShippingLabelModel(purchaseInfo, siteSettings = {}) {
  const invoice = buildPurchaseInvoiceModel(purchaseInfo, siteSettings);
  const sellerPhone = firstFilled(
    siteSettings.shipping_label_phone,
    siteSettings.phone_mobile,
    siteSettings.phone_landline
  );

  return {
    seller: {
      name: firstFilled(siteSettings.shipping_label_name, invoice.seller.name),
      province: firstFilled(siteSettings.shipping_label_province),
      city: firstFilled(siteSettings.shipping_label_city),
      address: firstFilled(siteSettings.shipping_label_address, invoice.seller.address),
      phone: sellerPhone,
      postCode: firstFilled(siteSettings.shipping_label_post_code),
      instagram: instagramHandleFromUrl(
        firstFilled(siteSettings.shipping_label_instagram, siteSettings.instagram_url)
      ),
      logoSrc: shippingLabelLogoSrc(siteSettings.shipping_label_logo),
    },
    buyer: invoice.buyer,
    orderId: invoice.orderId,
    shippingMethodLabel: invoice.shippingMethodLabel,
  };
}