/**
 * DOM helpers used by page `mount()` functions.
 * `on(root, "click", "[data-action=join]", handler)` = event delegation, so re-rendering
 * a section with innerHTML never loses listeners (React does this for you via onClick).
 */
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function on(root, type, selector, handler) {
  const listener = (e) => {
    const target = e.target.closest(selector);
    if (target && root.contains(target)) handler(e, target);
  };
  root.addEventListener(type, listener);
  return () => root.removeEventListener(type, listener);
}

/** Collect cleanups and run them together (like several useEffect cleanups). */
export function disposer() {
  const fns = [];
  return {
    add: (fn) => (fns.push(fn), fn),
    run: () => fns.splice(0).forEach((f) => f()),
  };
}

export const formData = (form) => Object.fromEntries(new FormData(form).entries());

/** Re-render one region of a page in place (like setState on a child component). */
export function patch(el, markup) {
  if (el) el.innerHTML = String(markup);
}
