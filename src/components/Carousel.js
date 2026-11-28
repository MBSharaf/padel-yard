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

  const loop = Number(el.dataset.autoplay) > 0;
  const isRtl = () => getComputedStyle(track).direction === "rtl";

  // How far (px) the track must scroll so `slide` sits at its snap position (start or centre).
  const offsetOf = (slide) => {
    const tb = track.getBoundingClientRect();
    const b = slide.getBoundingClientRect();
    if (getComputedStyle(slide).scrollSnapAlign.includes("center")) return (b.left + b.width / 2) - (tb.left + tb.width / 2);
    const pad = parseFloat(getComputedStyle(track).scrollPaddingInlineStart) || 0;
    return isRtl() ? b.right - (tb.right - pad) : b.left - (tb.left + pad);
  };
  const maxScroll = () => track.scrollWidth - track.clientWidth;
  const atStart = () => Math.abs(track.scrollLeft) < 2;
  const atEnd = () => Math.abs(track.scrollLeft) >= maxScroll() - 2;

  // Quick eased scroll (native smooth scrolling is slow and uneven across browsers).
  let anim = 0;
  const animateBy = (delta, smooth) => {
    cancelAnimationFrame(anim);
    if (!smooth || Math.abs(delta) < 1) { track.scrollLeft += delta; return; }
    const from = track.scrollLeft;
    const t0 = performance.now();
    const dur = Math.min(520, 300 + Math.abs(delta) * 0.12);
    track.classList.add("is-animating");
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 4); // easeOutQuart
      track.scrollLeft = from + delta * e;
      if (p < 1) anim = requestAnimationFrame(step);
      else { track.classList.remove("is-animating"); sync(); }
    };
    anim = requestAnimationFrame(step);
  };

  const go = (i, smooth = true) => {
    if (loop) i = (i + slides.length) % slides.length;
    else {
      if (i > index && atEnd()) return;
      i = Math.max(0, Math.min(slides.length - 1, i));
    }
    index = i;
    animateBy(offsetOf(slides[index]), smooth && !prefersReducedMotion());
    sync(false);
  };

  // The slide closest to its snap position is the current one.
  const nearest = () => {
    let best = 0, dist = Infinity;
    slides.forEach((s, i) => { const d = Math.abs(offsetOf(s)); if (d < dist) { dist = d; best = i; } });
    return best;
  };

  function sync(measure = true) {
    if (measure) index = nearest();
    dots.forEach((d, i) => { d.classList.toggle("is-active", i === index); d.setAttribute("aria-selected", String(i === index)); });
    if (!loop) { prevBtn.disabled = atStart(); nextBtn.disabled = atEnd(); }
  }

  let ticking = false;
  const onScroll = () => {
    if (ticking || track.classList.contains("is-animating")) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; sync(); });
  };
  track.addEventListener("scroll", onScroll, { passive: true });
  const onResize = () => sync();
  window.addEventListener("resize", onResize);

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
    const rtl = isRtl();
    if (e.key === "ArrowRight") { e.preventDefault(); go(index + (rtl ? -1 : 1)); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(index + (rtl ? 1 : -1)); }
  };
  const stopOnTouch = () => playing && setPlaying(false);

  // Mouse drag (touch already scrolls natively).
  let drag = null;
  const down = (e) => { if (e.pointerType !== "mouse") return; cancelAnimationFrame(anim); track.classList.remove("is-animating"); drag = { x: e.clientX, left: track.scrollLeft, moved: false }; };
  const moveDrag = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    // Only a real drag disables clicks inside the slides; a plain click must reach buttons/links.
    if (!drag.moved && Math.abs(dx) > 4) { drag.moved = true; track.classList.add("is-dragging"); }
    if (drag.moved) track.scrollLeft = drag.left - dx;
  };
  const up = () => { if (!drag) return; track.classList.remove("is-dragging"); const moved = drag.moved; drag = null; if (moved) { track.classList.add("was-dragged"); setTimeout(() => track.classList.remove("was-dragged"), 0); setPlaying(false); go(nearest()); } };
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
    clearInterval(timer); cancelAnimationFrame(anim); vis.disconnect();
    window.removeEventListener("resize", onResize);
    el.removeEventListener("click", onClick);
    window.removeEventListener("pointermove", moveDrag);
    window.removeEventListener("pointerup", up);
  };
}

export function mountCarousels(root) {
  const cleanups = [...root.querySelectorAll("[data-carousel]")].map(setup);
  return () => cleanups.forEach((c) => c());
}
