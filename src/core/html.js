/**
 * Tiny, safe HTML templating.
 *
 *   html`<p>${userText}</p>`   -> userText is escaped automatically
 *   html`<ul>${items.map(i => html`<li>${i}</li>`)}</ul>`  -> nested templates are trusted
 *   raw(svgString)             -> opt-out of escaping for trusted markup (icons)
 *
 * React migration: every `html\`...\`` maps directly to JSX. Escaping is what React does by default,
 * and `raw()` is the equivalent of dangerouslySetInnerHTML (only used for our own SVG icons).
 */
class SafeHtml {
  constructor(value) { this.value = value; }
  toString() { return this.value; }
}

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ESCAPES[c]);

function serialize(value) {
  if (value === null || value === undefined || value === false) return "";
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(serialize).join("");
  return escape(value);
}

export function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i++) out += serialize(values[i]) + strings[i + 1];
  return new SafeHtml(out);
}

export const raw = (s) => new SafeHtml(String(s));

/** Conditional class names, like the `clsx` package used in React projects. */
export const cx = (...parts) =>
  parts.flatMap((p) => (typeof p === "object" && p ? Object.keys(p).filter((k) => p[k]) : p)).filter(Boolean).join(" ");
