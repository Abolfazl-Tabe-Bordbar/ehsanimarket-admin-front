export function normalizePriceBasis(value) {
  const n = parseInt(value, 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  return n;
}

export function formatOrderItemQuantityFa(item) {
  const count = Number(item?.count) || 0;
  const basis = normalizePriceBasis(item?.price_basis);
  if (basis <= 1) {
    return `${count.toLocaleString("fa-IR")} عدد`;
  }
  const full = Math.floor(count / basis);
  const rest = count % basis;
  const parts = [];
  parts.push(`جمع: ${count.toLocaleString("fa-IR")} عدد`);
  if (full > 0) parts.push(`${full.toLocaleString("fa-IR")}×مبنای ${basis.toLocaleString("fa-IR")}`);
  if (rest > 0) parts.push(`+ ${rest.toLocaleString("fa-IR")} عدد`);
  return parts.join(" · ");
}

export function formatProductPriceBasisHint(basis, price) {
  const b = normalizePriceBasis(basis);
  if (b <= 1) return null;
  return `قیمت برای هر ${b.toLocaleString("fa-IR")} عدد: ${Number(price || 0).toLocaleString("fa-IR")} تومان`;
}