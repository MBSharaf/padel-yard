import { html } from "../core/html.js";
import { t } from "../core/i18n.js";
import { actions } from "../core/store.js";
import { navigate } from "../core/router.js";
import { authApi } from "../services/api.js";
import { AuthShell } from "./SignIn.js";
import { toast, toastError } from "../components/feedback.js";

export default {
  title: () => t("auth.signUp"),

  render() {
    return AuthShell(t("auth.signUpTitle"), t("auth.signUpSubtitle"), html`
      <form id="signup" class="stack mt-6">
        <label class="field"><span class="field__label">${t("auth.name")}</span><input class="input" name="name" required autocomplete="name" /></label>
        <div class="form-grid form-grid--2">
          <label class="field"><span class="field__label">${t("auth.email")}</span><input class="input ltr" type="email" name="email" required autocomplete="email" /></label>
          <label class="field"><span class="field__label">${t("auth.phone")}</span><input class="input ltr" type="tel" name="phone" required pattern="01[0-9]{9}" placeholder="01xxxxxxxxx" /></label>
        </div>
        <div class="form-grid form-grid--2">
          <label class="field"><span class="field__label">${t("rankings.side")}</span>
            <select class="select" name="side">${["right", "left", "flexible"].map((v) => html`<option value="${v}">${t(`side.${v}`)}</option>`)}</select></label>
          <label class="field"><span class="field__label">${t("rankings.hand")}</span>
            <select class="select" name="hand">${["right", "left"].map((v) => html`<option value="${v}">${t(`hand.${v}`)}</option>`)}</select></label>
        </div>
        <label class="field"><span class="field__label">${t("auth.password")}</span><input class="input" type="password" name="password" required minlength="6" autocomplete="new-password" /></label>
        <label class="toggle-row"><input type="checkbox" name="terms" required /><span class="text-sm">${t("auth.terms")}</span></label>
        <button class="btn btn--primary btn--block" type="submit">${t("auth.createAccount")}</button>
        <p class="text-sm muted" style="text-align:center">${t("auth.haveAccount")} <a class="accent" href="#/sign-in">${t("nav.signIn")}</a></p>
      </form>`);
  },

  mount(root) {
    const form = root.querySelector("#signup");
    const onSubmit = async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      try {
        const auth = await authApi.register(Object.fromEntries(new FormData(form)));
        actions.signIn(auth);
        toast(t("auth.welcome"));
        navigate("/", { replace: true });
      } catch (err) { toastError(err); }
    };
    form.addEventListener("submit", onSubmit);
    return () => form.removeEventListener("submit", onSubmit);
  },
};
