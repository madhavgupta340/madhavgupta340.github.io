/*
 * Warp zone mini game: "Newton's orchard". Apples fall; catch them.
 * Three misses and it's over. It gets faster every 5 apples.
 * Controls: ← → or A D (or move the mouse / your finger over the field),
 * Space / Enter / click / tap to start.
 * Best score: localStorage "apple-best". Loaded only by warp-zone/index.html.
 */
(() => {
  const root = document.querySelector("[data-orchard]");
  if (!root) return;
  const canvas = root.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const startBtn = root.querySelector("[data-orchard-start]");
  const scoreEl = root.querySelector("[data-orchard-score]");
  const bestEl = root.querySelector("[data-orchard-best]");
  const livesEl = root.querySelector("[data-orchard-lives]");
  const msg = root.querySelector("[data-orchard-msg]");
  const status = root.querySelector("[data-orchard-status]");
  const sfx = (n) => window.sfx && window.sfx.play(n);
  const ach = (id) => window.achievements && window.achievements.unlock(id);

  const W = 192, H = 108, GROUND = 98;
  canvas.width = W; canvas.height = H;
  let best = 0;
  try { best = Number(localStorage.getItem("apple-best")) || 0; } catch (e) { /* ignore */ }

  let state = "ready", score = 0, lives = 3, apples = [], spawnIn = 0, px = W / 2, target = null;
  let keys = { l: false, r: false }, raf = 0, last = 0, flash = 0;

  function say(text) { msg.textContent = text; msg.hidden = !text; status.textContent = text; }
  function hud() {
    scoreEl.textContent = score;
    bestEl.textContent = best;
    livesEl.textContent = "●".repeat(lives) + "○".repeat(3 - lives);
    livesEl.setAttribute("aria-label", `${lives} lives left`);
  }

  const speed = () => 34 + Math.floor(score / 5) * 9;          // fall speed, px/s
  const gap = () => Math.max(0.45, 1.25 - score * 0.03);        // seconds between apples

  function start() {
    state = "play"; score = 0; lives = 3; apples = []; spawnIn = 0.4; flash = 0;
    startBtn.hidden = true;
    say("");
    hud();
    canvas.focus();
    loop();
  }

  function gameOver() {
    state = "over";
    if (score > best) { best = score; try { localStorage.setItem("apple-best", String(best)); } catch (e) { /* ignore */ } }
    hud();
    sfx("lose");
    startBtn.textContent = "▶ Again";
    startBtn.hidden = false;
    say(`Game over: ${score} apple${score === 1 ? "" : "s"}. ${score >= best && score > 0 ? "New best!" : `Best: ${best}.`}`);
  }

  function update(dt) {
    const move = 120 * dt;
    if (keys.l) px -= move;
    if (keys.r) px += move;
    if (target != null) px += Math.max(-move * 1.4, Math.min(move * 1.4, target - px));
    px = Math.max(8, Math.min(W - 8, px));

    if ((spawnIn -= dt) <= 0) {
      apples.push({ x: 10 + Math.random() * (W - 20), y: -4, v: speed() * (0.85 + Math.random() * 0.3) });
      spawnIn = gap();
    }
    for (const a of apples) {
      a.v += 30 * dt;            // a little gravity, of course
      a.y += a.v * dt;
      if (!a.done && a.y >= GROUND - 14 && a.y <= GROUND - 6 && Math.abs(a.x - px) <= 8) {
        a.done = "caught"; score++; sfx("catch"); hud();
        if (score === 25) ach("gravity");
      } else if (!a.done && a.y >= GROUND - 2) {
        a.done = "missed"; lives--; flash = 0.25; sfx("miss"); hud();
        if (lives <= 0) return gameOver();
      }
    }
    apples = apples.filter((a) => !a.done || (a.done === "missed" && a.y < GROUND + 2));
    flash = Math.max(0, flash - dt);
  }

  // ---- drawing ----
  function col(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function render() {
    const ink = col("--text"), bg = document.documentElement.classList.contains("crt") ? col("--bg") : col("--surface"), muted = col("--muted"), accent = col("--accent");
    ctx.fillStyle = flash > 0 ? accent : bg;
    ctx.fillRect(0, 0, W, H);
    // tree canopy along the top
    ctx.fillStyle = muted;
    for (let x = 0; x < W; x += 6) ctx.fillRect(x, 0, 4, 3 + ((x * 7) % 5));
    // ground
    ctx.fillStyle = ink;
    ctx.fillRect(0, GROUND, W, 1);
    for (let x = 2; x < W; x += 5) ctx.fillRect(x, GROUND + 3, 2, 1);
    // apples
    for (const a of apples) {
      const x = Math.round(a.x), y = Math.round(a.y);
      ctx.fillStyle = ink; ctx.fillRect(x, y - 2, 1, 1);          // stalk
      ctx.fillStyle = accent; ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillRect(x - 2, y, 5, 1);
    }
    // pixel Madhav holding a basket
    const x = Math.round(px), b = GROUND - 1;
    ctx.fillStyle = ink;
    ctx.fillRect(x - 2, b - 14, 4, 4);          // head
    ctx.fillRect(x - 1, b - 10, 2, 5);          // body
    ctx.fillRect(x - 2, b - 5, 1, 5); ctx.fillRect(x + 1, b - 5, 1, 5); // legs
    ctx.fillRect(x - 7, b - 9, 14, 1);          // basket rim
    ctx.fillRect(x - 6, b - 8, 1, 2); ctx.fillRect(x + 5, b - 8, 1, 2);
    ctx.fillRect(x - 5, b - 6, 10, 1);
    ctx.fillStyle = bg; ctx.fillRect(x - 1, b - 13, 1, 1); ctx.fillRect(x + 1, b - 13, 1, 1); // eyes
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state === "play" && !document.hidden) update(dt);
    render();
    if (state === "play") raf = requestAnimationFrame(frame);
  }
  function loop() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  // ---- input ----
  const press = () => { if (state !== "play") start(); };
  startBtn.addEventListener("click", press);
  canvas.addEventListener("pointerdown", (e) => { press(); aim(e); });
  function aim(e) { const r = canvas.getBoundingClientRect(); target = ((e.clientX - r.left) / r.width) * W; }
  canvas.addEventListener("pointermove", aim);
  canvas.addEventListener("pointerleave", () => { target = null; });
  canvas.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === " " || k === "enter") { e.preventDefault(); press(); }
    if (k === "arrowleft" || k === "a") { e.preventDefault(); keys.l = true; target = null; }
    if (k === "arrowright" || k === "d") { e.preventDefault(); keys.r = true; target = null; }
  });
  canvas.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    if (k === "arrowleft" || k === "a") keys.l = false;
    if (k === "arrowright" || k === "d") keys.r = false;
  });

  hud();
  render();
  new MutationObserver(() => { if (state !== "play") render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  // achievements.js loads after this page's scripts.
  document.addEventListener("DOMContentLoaded", () => { ach("warp-zone"); sfx("warp"); });
})();
