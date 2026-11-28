import { html } from "../core/html.js";
import { t, fmt } from "../core/i18n.js";
import { rankingsApi } from "../services/api.js";
import { icon } from "../components/icons.js";
import { PageHeader } from "../components/ui.js";

const REWARD_KEYS = ["groupWin", "quarterFinal", "runnerUp", "winner"];

export default {
  title: () => t("rankings.rules"),

  async render() {
    const levels = await rankingsApi.levels();
    return html`
      <a href="#/rankings" class="back-link">${icon("chevronLeft", { className: "flip-rtl" })} ${t("nav.rankings")}</a>
      ${PageHeader({ eyebrow: t("rankings.rulesEyebrow"), title: t("rankings.rulesTitle"), subtitle: t("rankings.rulesSubtitle") })}
      <div class="grid grid--4">
        ${levels.map((l) => html`
          <article class="card level-card level--${l.code}" style="border-top:3px solid var(--lvl)">
            <p class="level-card__code" style="color:var(--lvl)">${l.code}</p>
            <p class="text-sm muted">${l.max === null ? `${fmt.number(l.min)}+` : `${fmt.number(l.min)} – ${fmt.number(l.max)}`} ${t("common.pts")}</p>
            <ul class="reward-list mt-4">
              ${REWARD_KEYS.map((k) => html`<li><span>${t(`rankings.reward.${k}`)}</span><strong>+${fmt.number(l.rewards[k])}</strong></li>`)}
              <li><span>${t("rankings.reward.regCoupons")}</span><strong>+${l.rewards.regCoupons} 🎟</strong></li>
              <li><span>${t("rankings.reward.winnerCoupons")}</span><strong>+${l.rewards.winnerCoupons} 🎟</strong></li>
            </ul>
          </article>`)}
      </div>
      <div class="grid grid--2 mt-8">
        <div class="card"><h2 class="card__title">${icon("users", { size: 20, className: "inline-icon accent" })} ${t("rankings.eligibilityTitle")}</h2><p class="muted mt-2">${t("rankings.eligibilityText")}</p></div>
        <div class="card"><h2 class="card__title">${icon("chart", { size: 20, className: "inline-icon accent" })} ${t("rankings.progressTitle")}</h2><p class="muted mt-2">${t("rankings.progressText")}</p></div>
      </div>
      <a class="btn btn--primary mt-8" href="#/rankings">${t("rankings.viewRankings")}</a>`;
  },
};
