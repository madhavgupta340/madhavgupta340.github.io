/*
 * The 404 page's tennis game: you (left) against pixel Madhav (right), side view.
 * Real-ish tennis rules: the ball has to clear the net and land in, and it may bounce
 * once on your side before you hit it. First to 5 points wins.
 * Controls: ← → or A D to move (or move the mouse / your finger over the court),
 * Space, Enter, click or tap to start and to serve.
 * Loaded only by 404.html.
 */
(() => {
  const root = document.querySelector("[data-rally]");
  if (!root) return;
  // achievements.js loads after this page's own scripts, so wait for it.
  document.addEventListener("DOMContentLoaded", () => { if (window.achievements) window.achievements.unlock("found-404"); });
  const canvas = root.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const msg = root.querySelector("[data-rally-msg]");
  const scoreYou = root.querySelector("[data-score-you]");
  const scoreCpu = root.querySelector("[data-score-cpu]");
  const status = root.querySelector("[data-rally-status]"); // read out by screen readers
  const startBtn = root.querySelector("[data-rally-start]");

  const W = 192, H = 108, GROUND = 96, NET_X = 96, NET_TOP = 80;
  const G = 230, WIN = 5;
  canvas.width = W; canvas.height = H;
  const C = { ink: "#141414", skin: "#d9d6d0", shirt: "#3c3c3c", you: "#ff6a1a", court: "#e4e4e0",
    line: "#c9c9c4", ball: "#cfdc3c", net: "#8a8a8a", bg: "#fbfbf9" };

  const you = { x: 40, side: -1, speed: 92, swing: 0, step: 0 };
  const cpu = { x: 152, side: 1, speed: 64, swing: 0, step: 0, aim: 0 };
  const ball = { x: 0, y: 0, vx: 0, vy: 0 };
  let state = "ready";          // ready → serve → play → point → … → over
  let server = you, lastHitter = null, bounces = 0, timer = 0, hits = 0;
  let score = { you: 0, cpu: 0 };
  let keys = { l: false, r: false }, pointerX = null;
  let raf = 0, last = 0;

  // ---------- Text ----------
  function say(text, aria = text) { msg.textContent = text; msg.hidden = !text; if (aria) status.textContent = aria; }
  function showScore() { scoreYou.textContent = score.you; scoreCpu.textContent = score.cpu; }

  // ---------- Physics helpers ----------
  // Launch the ball from where it is so it lands at targetX, high enough to clear the net.
  function shoot(targetX) {
    let vy = -(100 + Math.random() * 25) + Math.min(36, hits * 4); // flatter and faster as the rally goes on
    for (let i = 0; i < 6; i++) {
      const dy = GROUND - ball.y;
      const t = (-vy + Math.sqrt(vy * vy + 2 * G * dy)) / G;
      const vx = (targetX - ball.x) / t;
      const tn = (NET_X - ball.x) / vx;
      const yNet = ball.y + vy * tn + 0.5 * G * tn * tn;
      ball.vx = vx; ball.vy = vy;
      if (tn < 0 || yNet < NET_TOP - 4) return;
      vy -= 12;
    }
  }

  // Where will the ball first touch the ground? (for pixel Madhav's footwork)
  function landingX() {
    const dy = GROUND - ball.y;
    const t = (-ball.vy + Math.sqrt(ball.vy * ball.vy + 2 * G * Math.max(0, dy))) / G;
    return ball.x + ball.vx * t;
  }

  function canHit(p) {
    const front = p.x - p.side * 4;            // racket is on the net side
    const onSide = p === you ? ball.x < NET_X : ball.x > NET_X;
    return onSide && lastHitter !== p && bounces <= 1 &&
      Math.abs(ball.x - front) < 9 && ball.y > GROUND - 28 && ball.y < GROUND - 1;
  }

  // ---------- Game flow ----------
  function serve() {
    state = "serve";
    lastHitter = null; bounces = 0; hits = 0;
    you.x = 40; cpu.x = 152;
    ball.x = server.x - server.side * 4; ball.y = GROUND - 24; ball.vx = ball.vy = 0;
    if (server === you) say("Your serve. Press Space or tap.", "Your serve. Press Space, Enter, or tap the court.");
    else { say(""); timer = 0.9; }
  }

  function hit(p) {
    p.swing = 0.2;
    lastHitter = p; bounces = 0; hits++;
    if (window.sfx) window.sfx.play("hit");
    if (p === you) {
      // aim deeper when you're moving forward into the shot
      const moving = keys.r || (pointerX !== null && pointerX > you.x + 3);
      shoot(moving ? 150 + Math.random() * 30 : 116 + Math.random() * 54);
    } else {
      shoot(Math.random() < 0.2 ? 72 + Math.random() * 14 : 12 + Math.random() * 56); // sometimes a drop shot
    }
  }

  function point(winner, why) {
    score[winner === you ? "you" : "cpu"]++;
    if (window.sfx && score.you < WIN && score.cpu < WIN) window.sfx.play(winner === you ? "point" : "miss");
    showScore();
    state = "point";
    timer = 1.3;
    const who = winner === you ? "Your point" : "Pixel me’s point";
    say(`${why} ${who}.`, `${why} ${who}. ${score.you} to ${score.cpu}.`);
    server = winner === you ? cpu : you; // the loser serves next
    if (score.you >= WIN || score.cpu >= WIN) {
      state = "over";
      const won = score.you > score.cpu;
      if (won && window.achievements) window.achievements.unlock("beat-cpu");
      if (window.sfx) window.sfx.play(won ? "win" : "lose");
      startBtn.textContent = won ? "▶ Play again" : "▶ Rematch";
      startBtn.hidden = false;
      say(won ? "You win! Press Space or tap to play again." : "Pixel me wins. Press Space or tap for a rematch.",
          won ? `You win, ${score.you} to ${score.cpu}. Press Space to play again.` : `Pixel me wins, ${score.cpu} to ${score.you}. Press Space for a rematch.`);
    }
  }

  function press() {
    if (state === "ready" || state === "over") {
      score = { you: 0, cpu: 0 }; showScore();
      startBtn.hidden = true;
      server = you; serve(); loop();
    } else if (state === "serve" && server === you) {
      say(""); state = "play"; hit(you);
    }
  }

  // ---------- Update ----------
  function move(p, target, dt) {
    const d = target - p.x;
    const s = Math.min(Math.abs(d), p.speed * dt);
    p.x += Math.sign(d) * s;
    if (s > 0.2) p.step += dt * 10;
    const min = p === you ? 6 : NET_X + 8, max = p === you ? NET_X - 8 : W - 6;
    p.x = Math.max(min, Math.min(max, p.x));
  }

  function update(dt) {
    you.swing = Math.max(0, you.swing - dt);
    cpu.swing = Math.max(0, cpu.swing - dt);

    // you
    if (state === "play" || state === "serve") {
      if (keys.l || keys.r) move(you, you.x + (keys.r ? 1 : -1) * 50, dt);
      else if (pointerX !== null) move(you, pointerX, dt);
    }

    if (state === "serve") {
      if (server === you) ball.x = you.x - you.side * 4;
      else if ((timer -= dt) <= 0) { state = "play"; hit(cpu); }
      return;
    }
    if (state === "point" && (timer -= dt) <= 0) { serve(); return; }
    if (state !== "play" && state !== "point") return;

    // pixel Madhav: go to where the ball will come down, with a little error
    if (state === "play") {
      let target = 152;
      if (ball.vx > 0 || ball.x > NET_X) {
        const land = bounces === 0 ? landingX() : ball.x + ball.vx * 0.25;
        target = land + 6 + cpu.aim;
      }
      move(cpu, target, dt);
    }

    // ball
    const px = ball.x;
    ball.vy += G * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    if (state !== "play") return;

    // net
    if ((px - NET_X) * (ball.x - NET_X) <= 0 && ball.y > NET_TOP) {
      ball.x = px < NET_X ? NET_X - 2 : NET_X + 2;
      ball.vx *= -0.3;
    }
    // ground
    if (ball.y >= GROUND - 1) {
      ball.y = GROUND - 1;
      ball.vy = -ball.vy * 0.62;
      ball.vx *= 0.9;
      const side = ball.x < NET_X ? you : cpu;
      if (side === lastHitter) return point(side === you ? cpu : you, "Net!");
      if (++bounces >= 2) return point(lastHitter, "Double bounce!");
    }
    // left the court
    if (ball.x < 0 || ball.x > W) {
      const receiver = lastHitter === you ? cpu : you;
      return bounces === 0 ? point(receiver, "Out!") : point(lastHitter, "Winner!");
    }
    // hits
    if (canHit(you)) hit(you);
    else if (canHit(cpu)) { hit(cpu); cpu.aim = (Math.random() - 0.5) * (14 + hits * 4); }
  }

  // ---------- Drawing ----------
  const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

  function player(p, shirt) {
    const x = Math.round(p.x), f = -p.side; // f: direction he faces (towards the net)
    const leg = state === "play" && Math.floor(p.step) % 2;
    // legs
    rect(x - 2, GROUND - 4, 1, 4, C.ink); rect(x + 1, GROUND - 4, 1, 4, C.ink);
    if (leg) { rect(x - 2, GROUND - 1, 1, 1, C.bg); rect(x - 3, GROUND - 1, 1, 1, C.ink); }
    // body
    rect(x - 2, GROUND - 9, 4, 5, shirt);
    // head
    rect(x - 2, GROUND - 13, 4, 4, C.skin);
    rect(x - 2, GROUND - 14, 4, 2, C.ink);
    rect(x + (f > 0 ? 1 : -2), GROUND - 12, 1, 1, C.ink);
    // arm + racket: low and back normally, up and forward right after a hit
    const up = p.swing > 0;
    const hx = x + f * 3, hy = GROUND - (up ? 11 : 7);
    rect(hx, hy, 1, 1, C.skin);
    const rx = hx + f * (up ? 2 : 3), ry = hy - (up ? 4 : 2);
    rect(rx - 1, ry - 1, 3, 3, C.ink);
    rect(rx, ry, 1, 1, C.bg);
  }

  function render() {
    rect(0, 0, W, H, C.bg);
    // court
    rect(0, GROUND, W, H - GROUND, C.court);
    rect(0, GROUND, W, 1, C.ink);
    rect(4, GROUND + 1, 1, 3, C.line); rect(W - 5, GROUND + 1, 1, 3, C.line);
    // net
    rect(NET_X - 1, NET_TOP - 1, 2, 1, C.ink);
    for (let y = NET_TOP; y < GROUND; y++) rect(NET_X - (y % 2), y, 1, 1, y % 2 ? C.net : C.ink);
    // players
    player(you, C.you);
    player(cpu, C.shirt);
    // ball + its shadow
    if (state === "play" || state === "serve" || state === "point") {
      rect(ball.x - 1, GROUND, 2, 1, C.line);
      rect(ball.x - 1, ball.y - 1, 2, 2, C.ball);
      rect(ball.x - 1, ball.y - 1, 1, 1, C.ink);
    }
  }

  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
    last = now;
    update(dt);
    render();
    raf = state === "over" ? 0 : requestAnimationFrame(frame);
    if (!raf) render();
  }
  function loop() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { cancelAnimationFrame(raf); raf = 0; }

  // ---------- Input ----------
  canvas.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === "arrowleft" || k === "a") keys.l = true;
    else if (k === "arrowright" || k === "d") keys.r = true;
    else if (k === " " || k === "enter") press();
    else return;
    e.preventDefault();
  });
  canvas.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    if (k === "arrowleft" || k === "a") keys.l = false;
    if (k === "arrowright" || k === "d") keys.r = false;
  });
  canvas.addEventListener("blur", () => { keys = { l: false, r: false }; });

  function toCourt(e) {
    const r = canvas.getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * W;
  }
  canvas.addEventListener("pointermove", (e) => { pointerX = toCourt(e); });
  canvas.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") pointerX = null; });
  canvas.addEventListener("pointerdown", (e) => { pointerX = toCourt(e); canvas.focus(); press(); });
  startBtn.addEventListener("click", () => { canvas.focus(); press(); });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else if (state !== "ready" && state !== "over") loop();
  });

  render();
})();
