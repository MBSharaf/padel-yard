import { html } from "../core/html.js";
import { t } from "../core/i18n.js";
import { EmptyState } from "../components/ui.js";

export default {
  render: ({ error }) => html`<div class="mt-8">${EmptyState({
    iconName: "info",
    title: error?.status === 404 ? t("errors.notFound") : t("errors.generic"),
    text: error?.message,
    action: html`<a class="btn btn--primary" href="#/">${t("nav.home")}</a>`,
  })}</div>`,
};
