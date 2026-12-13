import { buildPurchaseInvoiceModel, faNum } from "@/utils/purchaseInvoice";

export { faNum };

export function buildShippingLabelModel(purchaseInfo, siteSettings = {}) {
  const invoice = buildPurchaseInvoiceModel(purchaseInfo, siteSettings);
  return {
    seller: invoice.seller,
    buyer: invoice.buyer,
    orderId: invoice.orderId,
    shippingMethodLabel: invoice.shippingMethodLabel,
  };
}