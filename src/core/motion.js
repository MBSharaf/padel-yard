/**
 * Motion helpers: GSAP + ScrollTrigger (lazy-loaded from CDN via the import map),
 * pointer tilt, and reduced-motion handling.
 * React migration: same calls inside useGSAP() / useEffect.
 */
export const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const isTouch = () => window.matchMedia("(hover: none)").matches;

let gsapPromise = null;
export function loadGsap() {
  if (!gsapPromise) {
    gsapPromise = Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([g, st]) => {
      const gsap = g.gsap || g.default;
      const ScrollTrigger = st.ScrollTrigger || st.default;
      gsap.registerPlugin(ScrollTrigger);
      return { gsap, ScrollTrigger };
    });
  }
  return gsapPromise;
}

/**
 * Run scroll animations for a page. Returns a cleanup that reverts every tween/trigger
 * created inside (gsap.context), so SPA navigation never leaks ScrollTriggers.
 */
export async function scrollScene(root, build) {
  if (prefersReducedMotion()) return () => {};
  let ctx = null;
  let cancelled = false;
  const ready = loadGsap().then(({ gsap, ScrollTrigger }) => {
    if (cancelled) return;
    ctx = gsap.context(() => build({ gsap, ScrollTrigger }), root);
    // Fonts/images change layout after first paint.
    document.fonts?.ready.then(() => !cancelled && ScrollTrigger.refresh());
  }).catch((e) => console.warn("[motion] GSAP unavailable, continuing without scroll animation", e));
  return () => { cancelled = true; ready.then(() => ctx?.revert()); };
}

/** Apple-style headline: fades from dim to full as it scrolls into view. */
export function brightenHeadlines(gsap, selector = "[data-brighten]") {
  gsap.utils.toArray(selector).forEach((el) => {
    gsap.fromTo(el, { opacity: 0.18 }, {
      opacity: 1, ease: "none",
      scrollTrigger: { trigger: el, start: "top 88%", end: "top 55%", scrub: true },
    });
  });
}

/** Subtle 3D tilt that follows the pointer. Cards opt in with [data-tilt]. */
export function tilt(root, selector = "[data-tilt]", max = 6) {
  if (isTouch() || prefersReducedMotion()) return () => {};
  const move = (e) => {
    const el = e.target.closest(selector);
    if (!el || !root.contains(el)) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--ry", `${(x * max * 2).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-y * max * 2).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${((x + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${((y + 0.5) * 100).toFixed(1)}%`);
  };
  const leave = (e) => {
    const el = e.target.closest?.(selector);
    if (el && !el.contains(e.relatedTarget)) { el.style.removeProperty("--rx"); el.style.removeProperty("--ry"); }
  };
  root.addEventListener("pointermove", move);
  root.addEventListener("pointerout", leave);
  return () => { root.removeEventListener("pointermove", move); root.removeEventListener("pointerout", leave); };
}

/**
 * Count `[data-count]` numbers up from 0 when they scroll into view.
 * `format` turns the number into text (e.g. fmt.number). Returns a cleanup function.
 */
export function countUp(root, format = String, dur = 1200) {
  const els = [...root.querySelectorAll("[data-count]")];
  if (prefersReducedMotion() || !els.length) return () => {};
  const run = (el) => {
    const to = Number(el.dataset.count), suffix = el.dataset.suffix || "", t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = format(Math.round(to * (1 - Math.pow(1 - p, 3)))) + suffix;
      if (p < 1 && el.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { io.unobserve(e.target); run(e.target); }
  }), { threshold: 0.4 });
  els.forEach((el) => io.observe(el));
  return () => io.disconnect();
}
