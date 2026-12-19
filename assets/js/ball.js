/*
 * A pixel tennis ball next to pixel Madhav (wide screens with a mouse only).
 * Grab it and throw it: it falls with gravity and bounces off the edges of the window.
 * If it reaches pixel Madhav, he swings and hits it back (see "swing" in buddy.js).
 * Keyboard: focus the ball and press Enter or Space to toss it to him.
 * Loaded on every page by _layouts/default.html.
 */
(() => {
  const wide = window.matchMedia("(min-width: 1180px) and (hover: hover) and (pointer: fine)");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  const SIZE = 14;            // ball diameter in CSS px (7×7 pixel art at 2×)
  const R = SIZE / 2;
  const G = 2600;             // gravity, px/s²
  const BOUNCE = 0.7;         // energy kept on a floor bounce
  const WALL = 0.8;           // ... on a wall or ceiling bounce
  const MAX_SPEED = 3600;

  let el = null, x = 0, y = 0, vx = 0, vy = 0, moving = false, raf = 0, last = 0;
  let dragging = false, trail = [], restTimer = 0, hopTimer = 0, cooldown = 0, rally = 0;
  let label = null, labelTimer = 0;

  function buddyBox() {
    const b = window.buddy;
    if (!b || !b.el) return null;
    const r = b.el.getBoundingClientRect();
    if (!r.width) return null;
    const s = r.width / 32; // buddy canvas is 32×28 pixels
    return { left: r.left, top: r.top, s, feet: r.top + 26 * s,
      // where his racket can reach: canvas columns 8–26, rows 0–26
      hit: { l: r.left + 8 * s, r: r.left + 26 * s, t: r.top, b: r.top + 26 * s } };
  }

  const floor = () => window.innerHeight - 10;

  function home() {
    const box = buddyBox();
    if (!box) return null;
    return { x: box.left + 2 * box.s, y: box.feet - R };
  }

  function place() {
    el.style.transform = `translate(${Math.round(x - R)}px, ${Math.round(y - R)}px)`;
  }

  function goHome() {
    const h = home();
    if (!h) return;
    x = h.x; y = h.y; vx = vy = 0; moving = false; rally = 0;
    el.classList.remove("is-out");
    place();
  }

  function draw(canvas) {
    const c = canvas.getContext("2d");
    const rows = [
      "..kkk..",
      ".kyyyk.",
      "kyylyyk",
      "kylyyyk",
      "kyyyylk",
      ".kyyyk.",
      "..kkk..",
    ];
    const col = { k: "#141414", y: "#cfdc3c", l: "#f3f7c8" };
    rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (col[ch]) { c.fillStyle = col[ch]; c.fillRect(i, j, 1, 1); }
    }));
  }

  function showRally() {
    if (rally < 2) return;
    const box = buddyBox();
    if (!box) return;
    if (!label) {
      label = document.createElement("span");
      label.className = "toy-ball__rally";
      label.setAttribute("aria-hidden", "true");
      document.body.appendChild(label);
    }
    label.textContent = `Rally ×${rally}`;
    label.style.left = `${Math.round(box.left + 10 * box.s)}px`;
    label.style.top = `${Math.round(box.top - 18)}px`;
    label.classList.add("is-on");
    clearTimeout(labelTimer);
    labelTimer = setTimeout(() => label.classList.remove("is-on"), 1400);
  }

  function tick(now) {
    const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
    last = now;
    if (!moving) { raf = 0; return; }

    vy += G * dt;
    x += vx * dt;
    y += vy * dt;

    const W = window.innerWidth, F = floor();
    if (x < R) { x = R; vx = Math.abs(vx) * WALL; }
    if (x > W - R) { x = W - R; vx = -Math.abs(vx) * WALL; }
    if (y < R) { y = R; vy = Math.abs(vy) * WALL; }
    if (y > F - R) {
      y = F - R;
      if (Math.abs(vy) < 90) vy = 0; else { if (vy > 300 && window.sfx) window.sfx.play("bounce"); vy = -vy * BOUNCE; }
      vx *= 0.86;
      if (vy === 0) vx *= Math.pow(0.15, dt); // rolling friction
    }

    // Pixel Madhav hits it back.
    cooldown -= dt;
    const box = buddyBox();
    if (box && cooldown <= 0 &&
        x > box.hit.l && x < box.hit.r && y > box.hit.t && y < box.hit.b) {
      cooldown = 0.5;
      if (window.buddy.swing()) {
        if (window.sfx) window.sfx.play("hit");
        rally++;
        if (rally >= 10 && window.achievements) window.achievements.unlock("rally-10");
        vx = -(650 + Math.random() * 600);
        vy = -(950 + Math.random() * 450);
        showRally();
      } else {
        vx = -Math.abs(vx) * 0.5 - 60; // he's paused: it just bounces off him
      }
    }

    place();

    if (vy === 0 && Math.abs(vx) < 8) {
      moving = false;
      raf = 0;
      // Lying somewhere random: after a few seconds it pops back next to him.
      clearTimeout(restTimer);
      restTimer = setTimeout(() => {
        if (moving || dragging) return;
        el.classList.add("is-out");
        setTimeout(goHome, 250);
      }, 3500);
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  function launch(nvx, nvy) {
    const speed = Math.hypot(nvx, nvy);
    if (speed > MAX_SPEED) { nvx *= MAX_SPEED / speed; nvy *= MAX_SPEED / speed; }
    vx = nvx; vy = nvy; moving = true;
    clearTimeout(restTimer);
    el.classList.remove("is-out");
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }

  function onDown(e) {
    if (e.button !== 0) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    dragging = true; moving = false; rally = 0;
    clearTimeout(restTimer);
    el.classList.add("is-held");
    trail = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
  }
  function onMove(e) {
    if (!dragging) return;
    x = e.clientX; y = e.clientY;
    place();
    const t = performance.now();
    trail.push({ x, y, t });
    while (trail.length > 2 && t - trail[0].t > 80) trail.shift();
  }
  function onUp() {
    if (!dragging) return;
    dragging = false;
    el.classList.remove("is-held");
    const a = trail[0], b = trail[trail.length - 1];
    const dt = Math.max(0.016, (b.t - a.t) / 1000);
    launch((b.x - a.x) / dt, (b.y - a.y) / dt);
  }
  function onKey(e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (moving) return;
    rally = 0;
    // up, and down onto his racket: time in the air ≈ 2·|vy|/G, so vx sets how far it travels
    const box = buddyBox();
    const dx = box ? box.left + 16 * box.s - x : 60;
    launch(dx / (2 * 1000 / G), -1000);
  }

  // A little hop now and then, so people notice it.
  function hop() {
    clearTimeout(hopTimer);
    hopTimer = setTimeout(() => {
      if (el && !moving && !dragging && !reduce.matches && !document.hidden) launch(0, -380);
      hop();
    }, 9000 + Math.random() * 6000);
  }

  function mount() {
    if (el || !wide.matches || !window.buddy || window.buddy.el.offsetParent === null) return;
    el = document.createElement("button");
    el.type = "button";
    el.className = "toy-ball";
    el.title = "Throw me";
    el.setAttribute("aria-label", "Tennis ball. Drag and throw it, or press Enter to toss it to pixel Madhav");
    const c = document.createElement("canvas");
    c.width = 7; c.height = 7;
    c.setAttribute("aria-hidden", "true");
    draw(c);
    el.appendChild(c);
    // Put it right after the buddy in tab order.
    window.buddy.el.closest("[data-buddy]").appendChild(el);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("keydown", onKey);
    goHome();
    hop();
  }

  function unmount() {
    if (!el) return;
    cancelAnimationFrame(raf); raf = 0;
    clearTimeout(restTimer); clearTimeout(hopTimer);
    el.remove(); el = null; moving = false;
  }

  wide.addEventListener?.("change", () => (wide.matches ? mount() : unmount()));
  window.addEventListener("resize", () => { if (el && !moving && !dragging) goHome(); });
  if (window.buddy) mount();
  else document.addEventListener("buddy:ready", mount, { once: true });
})();
