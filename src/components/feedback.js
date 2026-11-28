/**
 * Toasts + modal dialog (imperative API, mounted outside the page outlet).
 * React migration: toast -> react-hot-toast / sonner; openModal -> a <Dialog> component.
 */
import { html } from "../core/html.js";
import { t } from "../core/i18n.js";
import { icon } from "./icons.js";

export function toast(message, { type = "info", timeout = 3500 } = {}) {
  let host = document.querySelector(".toasts");
  if (!host) {
    host = document.createElement("div");
    host.className = "toasts";
    host.setAttribute("role", "status");
    host.setAttribute("aria-live", "polite");
    document.body.appendChild(host);
  }
  const el = document.createElement("div");
  el.className = `toast toast--${type}`;
  el.textContent = message;
  host.appendChild(el);
  setTimeout(() => el.remove(), timeout);
}

export const toastError = (err) => toast(err?.message || t("errors.generic"), { type: "error" });

/**
 * openModal({ title, body, onMount }) -> { close, el }
 * body: SafeHtml. onMount(panelEl, close) attaches events and may return a cleanup.
 */
export function openModal({ title, body, onMount }) {
  const prevFocus = document.activeElement;
  const root = document.createElement("div");
  root.className = "modal";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.innerHTML = String(html`
    <div class="modal__backdrop" data-close></div>
    <div class="modal__panel">
      <div class="modal__head">
        <h2 style="font-size:var(--fs-xl)">${title}</h2>
        <button class="icon-btn" data-close aria-label="${t("common.close")}">${icon("x")}</button>
      </div>
      <div class="modal__body">${body}</div>
    </div>`);
  document.body.appendChild(root);
  document.body.style.overflow = "hidden";

  let dispose = null;
  const onKey = (e) => e.key === "Escape" && close();
  function close() {
    dispose?.();
    document.removeEventListener("keydown", onKey);
    root.remove();
    document.body.style.overflow = "";
    prevFocus?.focus?.();
  }
  root.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) close(); });
  document.addEventListener("keydown", onKey);
  const panel = root.querySelector(".modal__panel");
  dispose = onMount?.(panel, close) || null;
  (panel.querySelector("input,select,textarea,button:not([data-close])") || panel).focus?.();
  return { close, el: panel };
}

export function confirmDialog({ title, text, confirmLabel, danger = false }) {
  return new Promise((resolve) => {
    let result = false;
    const m = openModal({
      title,
      body: html`
        <p class="muted">${text}</p>
        <div class="row mt-6" style="justify-content:flex-end">
          <button class="btn btn--ghost" data-close>${t("common.cancel")}</button>
          <button class="btn ${danger ? "btn--danger" : "btn--primary"}" data-confirm>${confirmLabel || t("common.confirm")}</button>
        </div>`,
      onMount: (panel, close) => {
        panel.querySelector("[data-confirm]").addEventListener("click", () => { result = true; close(); });
        return () => resolve(result);
      },
    });
    return m;
  });
}
