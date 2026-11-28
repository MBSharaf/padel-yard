/**
 * Small presentational components. Each is a pure function (props) => html.
 * React migration: each export becomes a function component with the same props.
 */
import { html, cx } from "../core/html.js";
import { t, loc } from "../core/i18n.js";
import { icon } from "./icons.js";

export const initials = (name = "") =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export function Avatar({ player, size = "", empty = false } = {}) {
  if (empty || !player) return html`<span class="${"avatar avatar--empty " + size}" title="${t("matches.openSpot")}">${icon("plus", { size: 14 })}</span>`;
  const name = loc(player);
  return html`<span class="${cx("avatar", size)}" title="${name}">${initials(player.name)}</span>`;
}

export const LevelBadge = (level) =>
  html`<span class="${`badge level level--${level}`}">${t("levels.label", { level })}</span>`;

export function StatusBadge(status) {
  const tone = {
    open: "accent", registration_open: "accent", confirmed: "success", completed: "muted", upcoming: "warning",
    ongoing: "success", cancelled: "muted", paid: "success", unpaid: "warning", refunded: "muted",
  }[status] || "muted";
  return html`<span class="${`badge badge--${tone}`}">${t(`status.${status}`)}</span>`;
}

export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return html`
    <header class="page-head">
      <div>
        ${eyebrow ? html`<p class="eyebrow">${eyebrow}</p>` : ""}
        <h1 class="page-head__title" tabindex="-1">${title}</h1>
        ${subtitle ? html`<p class="page-head__sub">${subtitle}</p>` : ""}
      </div>
      ${actions ? html`<div class="row">${actions}</div>` : ""}
    </header>`;
}

/** Filter chips. Clicking a chip fires data-action="filter" with data-key / data-value. */
export function Chips({ name, options, value }) {
  return html`
    <div class="chips" role="tablist" aria-label="${name}">
      ${options.map((o) => html`
        <button class="${cx("chip", { "is-active": String(o.value) === String(value) })}"
          role="tab" aria-selected="${String(String(o.value) === String(value))}"
          data-action="filter" data-key="${name}" data-value="${o.value}">${o.label}</button>`)}
    </div>`;
}

export const levelOptions = () => [
  { value: "all", label: t("common.all") },
  ...["D", "C", "B", "A"].map((l) => ({ value: l, label: t("levels.label", { level: l }) })),
];

export function Select({ name, options, value, label }) {
  return html`
    <label class="field">
      ${label ? html`<span class="field__label">${label}</span>` : ""}
      <select class="select" name="${name}" data-action="select" data-key="${name}">
        ${options.map((o) => html`<option value="${o.value}" ${String(o.value) === String(value) ? html`selected` : ""}>${o.label}</option>`)}
      </select>
    </label>`;
}

export function EmptyState({ iconName = "info", title, text, action }) {
  return html`
    <div class="empty card">
      ${icon(iconName)}
      <p style="font-weight:600;color:var(--color-text)">${title}</p>
      ${text ? html`<p class="text-sm mt-2">${text}</p>` : ""}
      ${action ? html`<div class="mt-4">${action}</div>` : ""}
    </div>`;
}

export const Skeleton = (h = 160, n = 3) =>
  html`<div class="grid grid--3">${Array.from({ length: n }, () => html`<div class="skeleton" style="${`height:${h}px`}"></div>`)}</div>`;

export function Meta(label, value) {
  return html`<div><div class="meta__label">${label}</div><div class="meta__value">${value}</div></div>`;
}

/** Decorative padel court illustration (no external images). */
export function CourtArt({ tone = "var(--pink-500)" } = {}) {
  return html`
    <svg viewBox="0 0 200 120" class="court-art" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="200" height="120" fill="#1a1a1e"/>
      <rect x="20" y="14" width="160" height="92" rx="4" fill="none" stroke="#3a3a42" stroke-width="2"/>
      <line x1="100" y1="14" x2="100" y2="106" stroke="${tone}" stroke-width="2.5"/>
      <line x1="56" y1="14" x2="56" y2="106" stroke="#3a3a42" stroke-width="1.5"/>
      <line x1="144" y1="14" x2="144" y2="106" stroke="#3a3a42" stroke-width="1.5"/>
      <line x1="56" y1="60" x2="144" y2="60" stroke="#3a3a42" stroke-width="1.5"/>
      <circle cx="128" cy="40" r="5" fill="${tone}"/>
    </svg>`;
}

/** Full-bleed photo header for inner website pages (Apple-style product page intro). */
export function PageHero({ image, title, subtitle, actions }) {
  return html`
    <header class="page-hero">
      <img class="page-hero__img" src="${image}" alt="" />
      <h1 tabindex="-1">${title}</h1>
      ${subtitle ? html`<p>${subtitle}</p>` : ""}
      ${actions ? html`<div class="row">${actions}</div>` : ""}
    </header>`;
}
