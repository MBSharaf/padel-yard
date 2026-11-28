/**
 * i18n — Arabic (default, RTL) and English.
 * React migration: same dictionaries plug into react-i18next (`t('key', vars)` is identical).
 */
import { store } from "./store.js";
import ar from "../locales/ar.js";
import en from "../locales/en.js";

const dictionaries = { ar, en };
const missing = new Set();

export const getLang = () => store.getState().lang;
export const isRTL = () => getLang() === "ar";

function lookup(dict, key) {
  return key.split(".").reduce((o, k) => (o == null ? o : o[k]), dict);
}

/** t("booking.total", { amount: 300 }) -> "الإجمالي 300" */
export function t(key, vars = {}) {
  let s = lookup(dictionaries[getLang()], key) ?? lookup(dictionaries.en, key);
  if (s == null) {
    if (!missing.has(key)) { missing.add(key); console.warn(`[i18n] missing key: ${key}`); }
    return key;
  }
  return String(s).replace(/\{(\w+)\}/g, (_, v) => (vars[v] ?? `{${v}}`));
}

/** Pick a localized field from API data: { name: "Maadi", nameAr: "المعادي" } */
export const loc = (obj, field = "name") => (isRTL() && obj?.[`${field}Ar`]) || obj?.[field] || "";

export function applyDocumentLang() {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
}

const locale = () => (getLang() === "ar" ? "ar-EG-u-nu-latn" : "en-GB");
/** Parse "YYYY-MM-DD" as a LOCAL date (new Date("YYYY-MM-DD") would be UTC). */
export const toDate = (d) => (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T00:00`) : new Date(d));

export const fmt = {
  date: (d, opts = { weekday: "short", day: "numeric", month: "short" }) =>
    new Intl.DateTimeFormat(locale(), opts).format(toDate(d)),
  dateLong: (d) => new Intl.DateTimeFormat(locale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(toDate(d)),
  time: (hhmm) => {
    const [h, m] = hhmm.split(":").map(Number);
    const d = new Date(2000, 0, 1, h, m);
    return new Intl.DateTimeFormat(locale(), { hour: "numeric", minute: "2-digit" }).format(d);
  },
  money: (n) => `${new Intl.NumberFormat(locale()).format(n)} ${t("common.egp")}`,
  number: (n) => new Intl.NumberFormat(locale()).format(n),
};
