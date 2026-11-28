/**
 * 3D hero: a padel racket (perforated carbon face, hot-pink edge guard) and a ball, built in Three.js.
 * - idle: slow float + pointer parallax
 * - setProgress(0..1): scroll-driven "serve" — racket turns face-on, ball flies at the camera
 * Pauses when offscreen; renders a single static frame for reduced motion.
 * React migration: wrap in a <Hero3D progress={p}/> component (or react-three-fiber).
 */
const PINK = 0xff2d78;

function ballTexture(THREE) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#d9f24a";
  g.fillRect(0, 0, 512, 256);
  // felt noise
  for (let i = 0; i < 4000; i++) {
    g.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`;
    g.fillRect(Math.random() * 512, Math.random() * 256, 2, 2);
  }
  g.strokeStyle = "#ffffff";
  g.lineWidth = 10;
  g.beginPath();
  for (let x = 0; x <= 512; x += 4) {
    const y = 128 + Math.sin((x / 512) * Math.PI * 2) * 70;
    x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
  }
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function courtTexture(THREE) {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 1024;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(512, 512, 40, 512, 512, 520);
  grad.addColorStop(0, "rgba(255,45,120,0.22)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = "rgba(232,232,237,0.35)";
  g.lineWidth = 4;
  g.strokeRect(212, 112, 600, 800);           // court outline (10 × 20 proportion)
  g.beginPath(); g.moveTo(212, 512); g.lineTo(812, 512); g.stroke(); // net
  g.beginPath(); g.moveTo(212, 292); g.lineTo(812, 292); g.moveTo(212, 732); g.lineTo(812, 732); g.stroke(); // service lines
  g.beginPath(); g.moveTo(512, 292); g.lineTo(512, 732); g.stroke(); // centre line
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRacket(THREE) {
  const group = new THREE.Group();
  const rx = 1.25, ry = 1.45;

  // Face with perforations
  const face = new THREE.Shape();
  face.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false);
  const holeR = 0.065;
  for (let y = -1.1; y <= 1.15; y += 0.24) {
    for (let x = -1.0; x <= 1.0; x += 0.24) {
      const off = (Math.round((y + 1.1) / 0.24) % 2) * 0.12;
      const hx = x + off;
      if ((hx * hx) / ((rx - 0.22) ** 2) + (y * y) / ((ry - 0.22) ** 2) < 1) {
        const h = new THREE.Path();
        h.absarc(hx, y, holeR, 0, Math.PI * 2, true);
        face.holes.push(h);
      }
    }
  }
  const faceGeo = new THREE.ExtrudeGeometry(face, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3, curveSegments: 48 });
  faceGeo.center();
  const carbon = new THREE.MeshPhysicalMaterial({ color: 0x2a2a2e, metalness: 0.35, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.18 });
  group.add(new THREE.Mesh(faceGeo, carbon));

  // Hot-pink edge guard
  const guard = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.075, 16, 120),
    new THREE.MeshPhysicalMaterial({ color: PINK, metalness: 0.2, roughness: 0.3, clearcoat: 0.8, emissive: PINK, emissiveIntensity: 0.18 })
  );
  guard.scale.set(rx + 0.02, ry + 0.02, 2.2);
  group.add(guard);

  // Throat
  const throat = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.5, 24), carbon);
  throat.position.y = -ry - 0.2;
  group.add(throat);

  // Handle with silver grip and pink cap
  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.14, 1.25, 24),
    new THREE.MeshStandardMaterial({ color: 0xe8e8ed, roughness: 0.75 })
  );
  grip.position.y = -ry - 1.05;
  group.add(grip);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 24), new THREE.MeshStandardMaterial({ color: PINK, roughness: 0.4 }));
  cap.position.y = -ry - 1.72;
  group.add(cap);

  group.position.y = 0.55;
  return group;
}

export async function mountHero3D(host) {
  let THREE;
  try { THREE = await import("three"); } catch (e) { host.classList.add("is-fallback"); return { setProgress() {}, dispose() {} }; }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0.2, 9);

  // Lights: soft key, silver fill, pink rim
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 5, 6); scene.add(key);
  const fill = new THREE.DirectionalLight(0xd2d2d7, 0.8); fill.position.set(-5, 1, 3); scene.add(fill);
  const rim = new THREE.PointLight(PINK, 40, 20); rim.position.set(-2.5, 2, -3); scene.add(rim);
  const rim2 = new THREE.PointLight(PINK, 18, 20); rim2.position.set(3, -2, -2); scene.add(rim2);

  const rig = new THREE.Group();
  scene.add(rig);
  const racket = buildRacket(THREE);
  rig.add(racket);

  const ballTex = ballTexture(THREE);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.33, 48, 48), new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.85 }));
  rig.add(ball);

  const courtTex = courtTexture(THREE);
  const court = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ map: courtTex, transparent: true, depthWrite: false }));
  court.rotation.x = -Math.PI / 2;
  court.position.y = -2.6;
  scene.add(court);

  const state = { progress: 0, px: 0, py: 0, t: 0, raf: 0, running: true };
  const layout = { x0: 2.3, y0: -0.35, bx: -2.7, by: -0.9, s0: 1, y1: 1.05, s1: 0.9 };

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the racket in frame on narrow screens
    camera.position.z = w < 700 ? 11.5 : 9;
    camera.updateProjectionMatrix();
    // Wide screens: racket sits beside the headline; narrow: below it.
    const wide = w / h > 1.15;
    layout.x0 = wide ? 2.3 : 0.2;
    layout.y0 = wide ? -0.35 : -1.55;
    layout.bx = wide ? -2.7 : -1.4;
    layout.by = wide ? -0.9 : -2.2;
    layout.s0 = wide ? 1 : 0.8;
    layout.y1 = wide ? 1.05 : 1.3;
    layout.s1 = wide ? 0.9 : 0.72;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  const onPointer = (e) => {
    state.px = (e.clientX / window.innerWidth - 0.5) * 2;
    state.py = (e.clientY / window.innerHeight - 0.5) * 2;
  };
  window.addEventListener("pointermove", onPointer, { passive: true });

  const ease = (x) => 1 - Math.pow(1 - x, 3);

  function frame(dt = 0) {
    state.t += dt;
    const p = state.progress;
    const t = state.t;

    const lerp = (a, b, k) => a + (b - a) * k;
    const e = ease(Math.min(1, p * 1.4));

    // Racket: beside the headline in 3/4 view → centred and face-on
    racket.rotation.y = -0.75 + e * 0.75 + Math.sin(t * 0.6) * 0.06 * (1 - p);
    racket.rotation.z = 0.32 - e * 0.32 + Math.sin(t * 0.4) * 0.03;
    racket.rotation.x = -0.12 + p * 0.1;
    racket.position.x = lerp(layout.x0, 0, e);
    racket.position.y = lerp(layout.y0, layout.y1, e) + Math.sin(t * 0.9) * 0.08;
    racket.scale.setScalar(lerp(layout.s0, layout.s1, e));

    // Ball: floats in idle, travels to the racket face, then flies at the camera
    if (p < 0.5) {
      const k = ease(p / 0.5);
      ball.position.set(
        lerp(layout.bx, racket.position.x, k) + Math.sin(t * 0.8) * 0.12 * (1 - k),
        lerp(layout.by, racket.position.y, k) + Math.cos(t * 1.1) * 0.14 * (1 - k),
        lerp(1.2, 0.75, k)
      );
    } else {
      const k = ease((p - 0.5) / 0.5);
      ball.position.set(racket.position.x - k * 1.2, racket.position.y + k * 0.8, 0.75 + k * 7.5);
    }
    ball.rotation.x += 0.02 + p * 0.1;
    ball.rotation.y += 0.015;

    // Pointer parallax on the whole rig
    rig.rotation.y += ((state.px * 0.18) - rig.rotation.y) * 0.05;
    rig.rotation.x += ((state.py * 0.1) - rig.rotation.x) * 0.05;

    camera.position.y = 0.2 - p * 0.4;
    court.material.opacity = 1 - p * 0.6;
    rim.intensity = 40 + Math.sin(t * 1.5) * 6;

    renderer.render(scene, camera);
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    frame(dt);
    state.raf = requestAnimationFrame(loop);
  }

  const io = new IntersectionObserver(([e]) => {
    if (reduce) return;
    if (e.isIntersecting && !state.raf) { last = performance.now(); state.raf = requestAnimationFrame(loop); }
    if (!e.isIntersecting && state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
  });
  io.observe(host);
  frame(0); // first frame right away, even before the RAF loop starts
  host.classList.add("is-ready");

  return {
    setProgress(p) { state.progress = Math.max(0, Math.min(1, p)); if (reduce) frame(0); },
    dispose() {
      cancelAnimationFrame(state.raf);
      io.disconnect(); ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      scene.traverse((o) => { o.geometry?.dispose(); if (o.material) [].concat(o.material).forEach((m) => { m.map?.dispose(); m.dispose(); }); });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
