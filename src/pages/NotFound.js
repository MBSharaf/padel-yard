import { html } from "../core/html.js";
import { t } from "../core/i18n.js";
import { EmptyState } from "../components/ui.js";

export default {
  title: () => "404",
  render: () => html`<div class="mt-8">${EmptyState({ iconName: "racket", title: t("errors.notFound"), text: t("errors.notFoundText"), action: html`<a class="btn btn--primary" href="#/">${t("nav.home")}</a>` })}</div>`,
};
