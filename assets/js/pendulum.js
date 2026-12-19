/*
 * Double pendulum on the About page, drawn as pixel art.
 * Equations of motion from the Lagrangian (two equal point masses on massless
 * rods of equal length), integrated with fixed-step RK4.
 * Drag a bob to set the angles, let go to release. "Add a twin" starts a second
 * pendulum 0.001° away; chaos makes them split up after a few seconds.
 * Loaded only by about.md. Colours follow the site's CSS variables.
 */
(() => {
  const root = document.querySelector("[data-pendulum]");
  if (!root) return;
  const canvas = root.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const btnRun = root.querySelector("[data-pend-run]");
  const btnTwin = root.querySelector("[data-pend-twin]");
  const btnReset = root.querySelector("[data-pend-reset]");
  const readout = root.querySelector("[data-pend-readout]");
  const status = root.querySelector("[data-pend-status]");

  const W = 200, H = 140;         // pixel grid
  const OX = W / 2, OY = 70;      // pivot, in the middle so it fits any way up
  const L = 34;                   // rod length in pixels (both rods)
  const g = 9.81, len = 1;        // physics units: metres, seconds
  const DT = 1 / 600;             // RK4 step
  const START = [2.2, 2.6];       // starting angles (rad), from straight down
  const TWIN_OFFSET = 0.001 * Math.PI / 180;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let a = null, b = null;         // states: [θ1, θ2, ω1, ω2]
  let running = false, t = 0, drag = null, raf = 0, last = 0, visible = true;
  let splitAt = null;
  const trailA = [], trailB = [];

  function deriv([t1, t2, w1, w2]) {
    const d = t1 - t2, den = 3 - Math.cos(2 * d); // 2m1 + m2 − m2·cos(2Δ) with m1 = m2 = 1
    const a1 = (-g * 3 * Math.sin(t1) - g * Math.sin(t1 - 2 * t2) - 2 * Math.sin(d) * (w2 * w2 * len + w1 * w1 * len * Math.cos(d))) / (len * den);
    const a2 = (2 * Math.sin(d) * (w1 * w1 * len * 2 + g * 2 * Math.cos(t1) + w2 * w2 * len * Math.cos(d))) / (len * den);
    return [w1, w2, a1, a2];
  }
  function rk4(s, h) {
    const add = (x, k, f) => x.map((v, i) => v + k[i] * f);
    const k1 = deriv(s), k2 = deriv(add(s, k1, h / 2)), k3 = deriv(add(s, k2, h / 2)), k4 = deriv(add(s, k3, h));
    return s.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }

  const bobs = (s) => {
    const x1 = OX + L * Math.sin(s[0]), y1 = OY + L * Math.cos(s[0]);
    return [x1, y1, x1 + L * Math.sin(s[1]), y1 + L * Math.cos(s[1])];
  };

  // ---- drawing (integer pixels only) ----
  let col = {};
  function colors() {
    const cs = getComputedStyle(document.documentElement);
    col = { bg: cs.getPropertyValue("--surface").trim() || "#fff", ink: cs.getPropertyValue("--text").trim(), muted: cs.getPropertyValue("--muted").trim(), accent: cs.getPropertyValue("--accent").trim() };
    if (document.documentElement.classList.contains("crt")) col.bg = cs.getPropertyValue("--bg").trim();
  }
  const px = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); };
  function line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    ctx.fillStyle = c;
    for (;;) {
      ctx.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function bob(x, y, c) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x) - 2, Math.round(y) - 3, 5, 7);
    ctx.fillRect(Math.round(x) - 3, Math.round(y) - 2, 7, 5);
  }
  function drawOne(s, trail, c) {
    trail.forEach(([x, y], i) => { if (i % 2 === 0) px(x, y, c === col.ink ? col.muted : c); });
    const [x1, y1, x2, y2] = bobs(s);
    line(OX, OY, x1, y1, col.ink);
    line(x1, y1, x2, y2, col.ink);
    bob(x1, y1, c);
    bob(x2, y2, c);
  }
  function draw() {
    colors();
    ctx.fillStyle = col.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = col.ink; ctx.fillRect(OX - 2, OY - 1, 5, 3); // pivot
    if (b) drawOne(b, trailB, col.accent);
    drawOne(a, trailA, col.ink);
  }

  function setReadout() {
    const deg = (r) => ((((r * 180) / Math.PI + 180) % 360 + 360) % 360 - 180).toFixed(0).padStart(4, " ");
    let txt = `t ${t.toFixed(1).padStart(5, " ")} s   θ₁ ${deg(a[0])}°   θ₂ ${deg(a[1])}°`;
    if (b) {
      const [, , ax, ay] = bobs(a), [, , bx, by] = bobs(b);
      const gap = Math.hypot(ax - bx, ay - by) / L;
      txt += splitAt != null ? `   split after ${splitAt.toFixed(1)} s` : `   gap ${(gap * 100).toFixed(gap < 0.01 ? 3 : 1)}%`;
    }
    readout.textContent = txt;
  }

  function step(dt) {
    let left = Math.min(dt, 0.05);
    while (left > 1e-9) {
      const h = Math.min(DT, left);
      a = rk4(a, h);
      if (b) b = rk4(b, h);
      left -= h;
    }
    t += Math.min(dt, 0.05);
    const pushTrail = (trail, s) => { const [, , x, y] = bobs(s); trail.push([x, y]); if (trail.length > 140) trail.shift(); };
    pushTrail(trailA, a);
    if (b) {
      pushTrail(trailB, b);
      const [, , ax, ay] = bobs(a), [, , bx, by] = bobs(b);
      if (splitAt == null && Math.hypot(ax - bx, ay - by) > L * 0.5) {
        splitAt = t;
        status.textContent = `The twins split up after ${t.toFixed(1)} seconds, from a start just 0.001° apart.`;
        if (window.achievements) window.achievements.unlock("chaos");
      }
    }
  }

  function frame(now) {
    raf = 0;
    if (!running || drag || !visible || document.hidden) { last = 0; return; }
    const dt = last ? (now - last) / 1000 : 0;
    last = now;
    step(dt);
    draw();
    setReadout();
    raf = requestAnimationFrame(frame);
  }
  const loop = () => { if (!raf) raf = requestAnimationFrame(frame); };

  function setRunning(on) {
    running = on;
    btnRun.textContent = on ? "❚❚ Pause" : "▶ Release";
    btnRun.setAttribute("aria-pressed", String(on));
    if (on) loop();
  }

  function reset() {
    a = [START[0], START[1], 0, 0];
    b = null; splitAt = null; t = 0;
    trailA.length = 0; trailB.length = 0;
    btnTwin.disabled = false;
    status.textContent = "";
    draw(); setReadout();
  }

  function addTwin() {
    b = [a[0] + TWIN_OFFSET, a[1], a[2], a[3]];
    trailB.length = 0; splitAt = null;
    btnTwin.disabled = true;
    status.textContent = "Twin added, 0.001° away. Watch the orange one.";
    draw(); setReadout();
    setRunning(true);
  }

  // ---- dragging a bob sets the angles ----
  function toGrid(e) {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  }
  // Touch: only grab the gesture when the finger lands on a weight; otherwise the page scrolls.
  canvas.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    const [x, y] = toGrid(t);
    const [x1, y1, x2, y2] = bobs(a);
    if (Math.min(Math.hypot(x - x1, y - y1), Math.hypot(x - x2, y - y2)) <= 16) e.preventDefault();
  }, { passive: false });
  canvas.addEventListener("pointerdown", (e) => {
    const [x, y] = toGrid(e);
    const [x1, y1, x2, y2] = bobs(a);
    const d1 = Math.hypot(x - x1, y - y1), d2 = Math.hypot(x - x2, y - y2);
    if (Math.min(d1, d2) > 16) return;
    drag = d2 <= d1 ? 2 : 1;
    b = null; splitAt = null; btnTwin.disabled = false; status.textContent = "";
    trailA.length = 0; trailB.length = 0;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add("is-dragging");
    e.preventDefault();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const [x, y] = toGrid(e);
    if (drag === 1) a[0] = Math.atan2(x - OX, y - OY);
    else { const [x1, y1] = bobs(a); a[1] = Math.atan2(x - x1, y - y1); }
    a[2] = a[3] = 0; t = 0;
    draw(); setReadout();
  });
  const endDrag = () => {
    if (!drag) return;
    drag = null;
    canvas.classList.remove("is-dragging");
    setRunning(true);
    loop();
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  // Keyboard: arrows nudge the angles while paused.
  canvas.addEventListener("keydown", (e) => {
    const k = { ArrowLeft: [0, -0.1], ArrowRight: [0, 0.1], ArrowUp: [1, 0.1], ArrowDown: [1, -0.1] }[e.key];
    if (!k) return;
    e.preventDefault();
    setRunning(false);
    a[k[0]] += k[1]; a[2] = a[3] = 0; b = null; t = 0; btnTwin.disabled = false;
    trailA.length = 0; draw(); setReadout();
  });

  btnRun.addEventListener("click", () => setRunning(!running));
  btnTwin.addEventListener("click", addTwin);
  btnReset.addEventListener("click", () => { reset(); setRunning(!reduce); });

  // Only animate while on screen and the tab is visible.
  new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; if (visible) loop(); }).observe(canvas);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) loop(); });
  new MutationObserver(() => { if (!running) draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  canvas.width = W; canvas.height = H;
  reset();
  setRunning(!reduce);
})();
