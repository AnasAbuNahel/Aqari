import type { Lang } from "./i18n";

const LOCALE: Record<Lang, string> = { ar: "ar-SA-u-nu-latn", en: "en-US" };
const CURRENCY_AR: Record<string, string> = { SAR: "ر.س", AED: "د.إ" };
const MILLION = 1_000_000;
const THOUSAND = 1_000;

export function price(value: string | number, currency: string, lang: Lang): string {
  const n = Number(value).toLocaleString(LOCALE[lang], { maximumFractionDigits: 0 });
  return lang === "ar" ? `${n} ${CURRENCY_AR[currency] ?? currency}` : `${currency} ${n}`;
}

/** 2,450,000 -> "2.45M" / "2.45 مليون" for compact map pins. */
export function compact(value: string | number, lang: Lang): string {
  const n = Number(value);
  if (n >= MILLION) return `${(n / MILLION).toFixed(n >= 10 * MILLION ? 0 : 2).replace(/\.?0+$/, "")}${lang === "ar" ? " م" : "M"}`;
  if (n >= THOUSAND) return `${Math.round(n / THOUSAND)}${lang === "ar" ? " ألف" : "K"}`;
  return String(n);
}

export function date(value: string, lang: Lang): string {
  return new Date(value).toLocaleDateString(LOCALE[lang], { year: "numeric", month: "short", day: "numeric" });
}

/** Monthly instalment for an amortising loan: P·r / (1 − (1+r)^−n). */
export function monthlyPayment(principal: number, annualRatePct: number, years: number): number {
  const MONTHS = 12;
  const n = years * MONTHS;
  if (principal <= 0 || n <= 0) return 0;
  const r = annualRatePct / 100 / MONTHS;
  if (r === 0) return principal / n;
  return (principal * r) / (1 - (1 + r) ** -n);
}

export function waLink(number: string, text: string): string {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}
