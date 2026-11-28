/**
 * Accessible carousel built on native scroll-snap (swipe works everywhere, RTL included).
 * Markup: Carousel({ id, label, slides: SafeHtml[], variant, autoplay })
 * Behaviour: mountCarousels(root) → arrows, dots, autoplay with pause, keyboard, mouse drag.
 * React migration: same markup in a <Carousel> component, mount logic in useEffect.
 */
import { html, cx } from "../core/html.js";
import { t } from "../core/i18n.js";
import { icon } from "./icons.js";
import { prefersReducedMotion } from "../core/motion.js";

export function Carousel({ id, label, slides, variant = "cards", autoplay = 0, dots = true }) {
  return html`
    <section class="${cx("carousel", `carousel--${variant}`)}" data-carousel="${id}" data-autoplay="${autoplay}" style="${`--autoplay:${autoplay || 6000}ms`}" aria-roledescription="carousel" aria-label="${label}">
      <div class="carousel__track" tabindex="0">
        ${slides.map((s, i) => html`<div class="carousel__slide" role="group" aria-roledescription="slide" aria-label="${`${i + 1} / ${slides.length}`}">${s}</div>`)}
      </div>
      <div class="carousel__controls">
        ${dots ? html`<div class="carousel__dots" role="tablist">
          ${slides.map((_, i) => html`<button class="${cx("carousel__dot", { "is-active": i === 0 })}" data-dot="${i}" role="tab" aria-label="${t("carousel.goTo", { n: i + 1 })}"><span></span></button>`)}
        </div>` : ""}
        ${autoplay ? html`<button class="carousel__btn" data-play aria-label="${t("carousel.pause")}">${icon("pause")}</button>` : ""}
        <div class="carousel__arrows">
          <button class="carousel__btn" data-prev aria-label="${t("carousel.prev")}">${icon("chevronLeft", { className: "flip-rtl" })}</button>
          <button class="carousel__btn" data-next aria-label="${t("carousel.next")}">${icon("chevronRight", { className: "flip-rtl" })}</button>
        </div>
      </div>
    </section>`;
}

function setup(el) {
  const track = el.querySelector(".carousel__track");
  const slides = [...track.children];
  const dots = [...el.querySelectorAll("[data-dot]")];
  const playBtn = el.querySelector("[data-play]");
  const prevBtn = el.querySelector("[data-prev]");
  const nextBtn = el.querySelector("[data-next]");
  let index = 0;
  let timer = null;
  let playing = Number(el.dataset.autoplay) > 0 && !prefersReducedMotion();
  let visible = true;

  const go = (i, smooth = true) => {
    index = (i + slides.length) % slides.length;
    const slide = slides[index];
    const rtl = getComputedStyle(track).direction === "rtl";
    const trackBox = track.getBoundingClientRect();
    const box = slide.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(track).scrollPaddingInlineStart) || 0;
    const delta = rtl ? box.right - trackBox.right + pad : box.left - trackBox.left - pad;
    track.scrollBy({ left: delta, behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto" });
    sync();
  };

  function sync() {
    dots.forEach((d, i) => { d.classList.toggle("is-active", i === index); d.setAttribute("aria-selected", String(i === index)); });
    const atStart = index === 0, atEnd = index >= slides.length - 1;
    if (!Number(el.dataset.autoplay)) { prevBtn.disabled = atStart; nextBtn.disabled = atEnd; }
  }

  // Track which slide is most visible.
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting && e.intersectionRatio > 0.6) { index = slides.indexOf(e.target); sync(); } });
  }, { root: track, threshold: [0.6] });
  slides.forEach((s) => io.observe(s));

  // Pause autoplay when the carousel is offscreen.
  const vis = new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); });
  vis.observe(el);

  function schedule() {
    clearInterval(timer);
    el.classList.toggle("is-playing", playing);
    if (playing && visible) timer = setInterval(() => go(index + 1), Number(el.dataset.autoplay));
  }
  const setPlaying = (p) => {
    playing = p;
    if (playBtn) {
      playBtn.innerHTML = p ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>';
      playBtn.setAttribute("aria-label", p ? t("carousel.pause") : t("carousel.play"));
    }
    schedule();
  };

  const onClick = (e) => {
    if (e.target.closest("[data-prev]")) { setPlaying(false); go(index - 1); }
    else if (e.target.closest("[data-next]")) { setPlaying(false); go(index + 1); }
    else if (e.target.closest("[data-dot]")) { setPlaying(false); go(Number(e.target.closest("[data-dot]").dataset.dot)); }
    else if (e.target.closest("[data-play]")) setPlaying(!playing);
  };
  const onKey = (e) => {
    const rtl = getComputedStyle(track).direction === "rtl";
    if (e.key === "ArrowRight") { e.preventDefault(); go(index + (rtl ? -1 : 1)); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(index + (rtl ? 1 : -1)); }
  };
  const stopOnTouch = () => playing && setPlaying(false);

  // Mouse drag (touch already scrolls natively).
  let drag = null;
  const down = (e) => { if (e.pointerType !== "mouse") return; drag = { x: e.clientX, left: track.scrollLeft, moved: false }; track.classList.add("is-dragging"); };
  const moveDrag = (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) drag.moved = true; track.scrollLeft = drag.left - dx; };
  const up = () => { if (!drag) return; track.classList.remove("is-dragging"); const moved = drag.moved; drag = null; if (moved) { track.classList.add("was-dragged"); setTimeout(() => track.classList.remove("was-dragged"), 0); setPlaying(false); go(index); } };
  const cancelClickAfterDrag = (e) => { if (track.classList.contains("was-dragged")) e.preventDefault(); };

  el.addEventListener("click", onClick);
  track.addEventListener("keydown", onKey);
  track.addEventListener("touchstart", stopOnTouch, { passive: true });
  track.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", moveDrag);
  window.addEventListener("pointerup", up);
  track.addEventListener("click", cancelClickAfterDrag, true);
  el.addEventListener("mouseenter", () => clearInterval(timer));
  el.addEventListener("mouseleave", schedule);
  el.addEventListener("focusin", () => clearInterval(timer));

  setPlaying(playing);
  sync();
  return () => {
    clearInterval(timer); io.disconnect(); vis.disconnect();
    el.removeEventListener("click", onClick);
    window.removeEventListener("pointermove", moveDrag);
    window.removeEventListener("pointerup", up);
  };
}

export function mountCarousels(root) {
  const cleanups = [...root.querySelectorAll("[data-carousel]")].map(setup);
  return () => cleanups.forEach((c) => c());
}
