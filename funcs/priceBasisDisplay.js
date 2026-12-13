export function normalizePriceBasis(value) {
  const n = parseInt(value, 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  return n;
}

export function calcLineTotalFromBasis(count, bundlePrice, basis) {
  const c = Number(count) || 0;
  const price = Number(bundlePrice) || 0;
  const b = normalizePriceBasis(basis);
  if (c <= 0 || price <= 0) return 0;
  if (b <= 1) return Math.round(price * c);
  return Math.round((c * price) / b);
}

export function unitPriceFromBasis(bundlePrice, basis) {
  return calcLineTotalFromBasis(1, bundlePrice, basis);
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