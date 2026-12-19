function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function fillCreditTicketMessage(template, ctx = {}) {
  if (!template) return "";
  const c = ctx;
  const pairs = {
    fullname: c.fullname,
    firstname: c.firstName,
    first_name: c.firstName,
    lastname: c.lastName,
    last_name: c.lastName,
    orderId: c.orderId,
    orderDate: c.orderDate,
    orderItems: c.orderItems,
    orderTotal: c.orderTotal,
    totalPrice: c.orderTotal,
    phone: c.phone,
    mobile: c.phone,
    ticketId: c.ticketId,
    subject: c.subject,
    نام: c.firstName,
    نام_خانوادگی: c.lastName,
    نام_کامل: c.fullname,
    شماره_خرید: c.orderId,
    تاریخ_خرید: c.orderDate,
    اقلام_خرید: c.orderItems,
    مبلغ_خرید: c.orderTotal,
    شماره_موبایل: c.phone,
    شماره_تیکت: c.ticketId,
    موضوع_تیکت: c.subject,
  };

  let out = String(template);
  for (const [key, value] of Object.entries(pairs)) {
    const safe = value == null ? "" : String(value);
    out = out.replace(new RegExp(`\\{\\{\\s*${escapeRegExp(key)}\\s*\\}\\}`, "gu"), safe);
  }

  return out
    .replace(/fullname/g, c.fullname || "")
    .replace(/firstname/g, c.firstName || "")
    .replace(/first_name/g, c.firstName || "")
    .replace(/lastname/g, c.lastName || "")
    .replace(/last_name/g, c.lastName || "")
    .replace(/orderId/g, c.orderId || "")
    .replace(/orderDate/g, c.orderDate || "")
    .replace(/orderItems/g, c.orderItems || "")
    .replace(/orderTotal/g, c.orderTotal || "")
    .replace(/totalPrice/g, c.orderTotal || "")
    .replace(/ticketId/g, c.ticketId || "");
}

export const CREDIT_MESSAGE_VARIABLES_HELP =
  "متغیرها: {{نام}} {{نام_خانوادگی}} {{نام_کامل}} {{شماره_خرید}} {{تاریخ_خرید}} {{اقلام_خرید}} {{مبلغ_خرید}} {{شماره_موبایل}} {{شماره_تیکت}} یا انگلیسی: fullname، orderId، orderDate، orderItems، orderTotal";