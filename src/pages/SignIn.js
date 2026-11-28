import { html } from "../core/html.js";
import { t } from "../core/i18n.js";
import { actions } from "../core/store.js";
import { navigate } from "../core/router.js";
import { authApi } from "../services/api.js";
import { config } from "../services/config.js";
import { Brand } from "../components/Layout.js";
import { toast, toastError } from "../components/feedback.js";

export const AuthShell = (title, subtitle, form) => html`
  <div class="auth">
    <aside class="auth__side">
      ${Brand()}
      <div>
        <h2 class="hero__title">${t("auth.sideTitle1")} <span class="accent">${t("auth.sideTitle2")}</span></h2>
        <p class="muted mt-4">${t("auth.sideText")}</p>
      </div>
      <button class="btn btn--ghost btn--sm" data-action="toggle-lang" style="align-self:flex-start">${t("nav.language")}</button>
    </aside>
    <section class="auth__panel">
      <div class="auth__brand-mobile">${Brand()}</div>
      <h1 class="page-head__title" tabindex="-1">${title}</h1>
      <p class="muted mt-2">${subtitle}</p>
      ${form}
    </section>
  </div>`;

export default {
  title: () => t("nav.signIn"),

  render() {
    return AuthShell(t("auth.signInTitle"), t("auth.signInSubtitle"), html`
      <form id="signin" class="stack mt-6" novalidate>
        <label class="field"><span class="field__label">${t("auth.email")}</span><input class="input ltr" type="email" name="email" autocomplete="email" required /></label>
        <label class="field"><span class="field__label">${t("auth.password")}</span><input class="input" type="password" name="password" autocomplete="current-password" required minlength="6" /></label>
        <p class="field__error" id="err" role="alert"></p>
        <button class="btn btn--primary btn--block" type="submit">${t("nav.signIn")}</button>
        <p class="text-sm muted" style="text-align:center">${t("auth.noAccount")} <a class="accent" href="#/sign-up">${t("auth.signUp")}</a></p>
        ${config.USE_MOCKS ? html`
          <div class="notice text-xs">
            <div><strong>${t("auth.demo")}</strong><br />
            <button type="button" class="accent" data-demo="player@padelyard.test">player@padelyard.test</button> ·
            <button type="button" class="accent" data-demo="admin@padelyard.test">admin@padelyard.test</button><br />${t("auth.demoHint")}</div>
          </div>` : ""}
      </form>`);
  },

  mount(root, { query }) {
    const form = root.querySelector("#signin");
    const err = root.querySelector("#err");
    const onSubmit = async (e) => {
      e.preventDefault();
      err.textContent = "";
      const { email, password } = Object.fromEntries(new FormData(form));
      if (!email || !password || password.length < 6) { err.textContent = t("auth.invalid"); return; }
      const btn = form.querySelector("[type=submit]");
      btn.disabled = true;
      try {
        const auth = await authApi.login(email, password);
        actions.signIn(auth);
        toast(t("auth.welcome"));
        navigate(query.next || (auth.user.role === "admin" ? "/admin" : "/"), { replace: true });
      } catch (ex) {
        btn.disabled = false;
        err.textContent = ex.status === 401 ? t("auth.invalid") : "";
        if (ex.status !== 401) toastError(ex);
      }
    };
    const onDemo = (e) => {
      const b = e.target.closest("[data-demo]");
      if (!b) return;
      form.email.value = b.dataset.demo;
      form.password.value = "demo1234";
    };
    form.addEventListener("submit", onSubmit);
    form.addEventListener("click", onDemo);
    return () => { form.removeEventListener("submit", onSubmit); form.removeEventListener("click", onDemo); };
  },
};
