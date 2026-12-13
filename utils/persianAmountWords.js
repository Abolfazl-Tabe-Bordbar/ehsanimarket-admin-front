const ones = ["", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه"];
const tens = ["", "ده", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
const teens = [
  "ده",
  "یازده",
  "دوازده",
  "سیزده",
  "چهارده",
  "پانزده",
  "شانزده",
  "هفده",
  "هجده",
  "نوزده",
];
const hundreds = ["", "یکصد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"];
const scales = ["", "هزار", "میلیون", "میلیارد"];

function chunkToWords(n) {
  if (n === 0) return "";
  const parts = [];
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const o = n % 10;

  if (h) parts.push(hundreds[h]);
  if (t === 1) {
    parts.push(teens[o]);
  } else {
    if (t) parts.push(tens[t]);
    if (o) parts.push(ones[o]);
  }
  return parts.join(" و ");
}

function numberToWords(n) {
  if (!Number.isFinite(n) || n < 0) return "";
  if (n === 0) return "صفر";
  const chunks = [];
  let scale = 0;
  let num = Math.floor(n);
  while (num > 0) {
    const chunk = num % 1000;
    if (chunk) {
      const words = chunkToWords(chunk);
      chunks.unshift(scales[scale] ? `${words} ${scales[scale]}` : words);
    }
    num = Math.floor(num / 1000);
    scale += 1;
  }
  return chunks.join(" و ");
}

/** مبلغ به تومان — برای خط «به حروف» فاکتور */
export function tomansToPersianWords(amount) {
  const n = Math.round(Number(amount) || 0);
  if (n === 0) return "صفر تومان";
  return `${numberToWords(n)} تومان`;
}