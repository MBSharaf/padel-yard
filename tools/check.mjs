// Checks that Arabic and English dictionaries have exactly the same keys: `node tools/check.mjs`
import ar from "../src/locales/ar.js";
import en from "../src/locales/en.js";

const flat = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? flat(v, `${p}${k}.`) : [`${p}${k}`]));
const a = new Set(flat(ar)), e = new Set(flat(en));
const onlyEn = [...e].filter((k) => !a.has(k));
const onlyAr = [...a].filter((k) => !e.has(k));
if (onlyEn.length) console.log("Missing in ar:", onlyEn);
if (onlyAr.length) console.log("Missing in en:", onlyAr);
console.log(onlyEn.length || onlyAr.length ? "i18n: FAIL" : `i18n: OK (${a.size} keys)`);
process.exit(onlyEn.length || onlyAr.length ? 1 : 0);
