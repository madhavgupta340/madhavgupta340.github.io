/*
 * Pixel Madhav: a tiny companion drawn on a 32×28 canvas.
 * Every activity is a function that draws one frame. Add your own to ACTS.
 * It pauses when the tab is hidden or it's scrolled out of view, starts paused
 * for people who prefer reduced motion, and remembers the Pause/Play choice.
 * Reactions: while hanging out it looks toward your mouse, it waves when you open
 * the Contact page or the guestbook, and it cheers when you unlock an achievement.
 * Weather: it checks the current weather in Munich (Open-Meteo, free, no key; only
 * Munich's coordinates are sent) and dresses for it: umbrella in the rain, beanie
 * in the snow, a scarf when it's cold, sunglasses when it's hot. Cached 30 minutes.
 */
(() => {
  const root = document.querySelector("[data-buddy]");
  if (!root) return;
  const canvas = root.querySelector("canvas");
  const view = canvas.getContext("2d");
  // Frames are drawn on an offscreen canvas first, then copied to the visible one.
  const off = document.createElement("canvas");
  const ctx = off.getContext("2d");
  const figure = root.querySelector("[data-buddy-next]");
  const toggle = root.querySelector("[data-buddy-toggle]");
  const toggleLabel = root.querySelector("[data-buddy-toggle-label]");

  const W = 32, H = 28, FRAME_MS = 150;
  off.width = W; off.height = H;
  const C = {
    ink: "#141414", skin: "#d9d6d0", shirt: "#3c3c3c", pants: "#1f1f1f",
    mid: "#8a8a8a", light: "#c4c4c0", paper: "#ffffff", shadow: "#e6e6e2",
    apple: "#5a5a5a", ball: "#cfdc3c", bulb: "#f0cf45",
    scarf: "#ff6a1a", rain: "#9aa7b4", snow: "#b9b9b4",
  };

  // ---------- Drawing helpers ----------
  const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  const px = (x, y, c) => rect(x, y, 1, 1, c);
  const glyph = (rows, x, y, c) =>
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === "1") px(x + i, y + j, c); }));

  function line(x0, y0, x1, y1, each) {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    const pts = [];
    let err = dx + dy;
    for (;;) {
      pts.push([x0, y0]);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
    pts.forEach((p, i) => each(p[0], p[1], i / Math.max(1, pts.length - 1)));
  }

  const FONT = {
    G: ["111", "100", "101", "101", "111"],
    I: ["111", "010", "010", "010", "111"],
    F: ["111", "100", "110", "100", "100"],
    Z: ["111", "010", "111"],
    BIGZ: ["1111", "0010", "0100", "1111"],
    NOTE: ["011", "010", "010", "110"],
    BANG: ["1", "1", "1", "0", "1"],
  };

  // ---------- The character ----------
  // Hands are given as the top-left of a 2×2 block. Shoulders are at (11,12) and (19,12).
  function arm(sx, sy, hx, hy) {
    line(sx, sy, hx, hy, (x, y, t) => rect(x, y, 2, 2, t < 0.45 ? C.shirt : C.skin));
    rect(hx, hy, 2, 2, C.skin);
  }

  let headBob = 0; // remembered for hats and sunglasses drawn on top
  function body(o = {}) {
    const b = o.bob || 0;
    headBob = b;
    const lh = o.lh || [11, 16];
    const rh = o.rh || [19, 16];

    // legs and shoes
    rect(13, 18, 6, 2, C.pants);
    rect(13, 20, 2, 5, C.pants);
    rect(17, 20, 2, 5, C.pants);
    rect(12, 25, 3, 1, C.ink);
    rect(17, 25, 3, 1, C.ink);
    // torso
    rect(13, 12, 6, 6, C.shirt);
    // head
    rect(13, 5 + b, 6, 2, C.ink);
    rect(12, 6 + b, 1, 3, C.ink);
    rect(19, 6 + b, 1, 3, C.ink);
    rect(13, 7 + b, 6, 4, C.skin);
    rect(12, 9 + b, 1, 2, C.ink);
    rect(19, 9 + b, 1, 2, C.ink);
    rect(13, 11 + b, 6, 1, C.ink);
    // eyes
    const eyes = o.eyes || "open";
    if (eyes === "closed") { px(14, 9 + b, C.ink); px(17, 9 + b, C.ink); }
    else if (eyes === "wide") { rect(14, 7 + b, 1, 3, C.ink); rect(17, 7 + b, 1, 3, C.ink); }
    else if (eyes === "right") { rect(15, 8 + b, 1, 2, C.ink); rect(18, 8 + b, 1, 2, C.ink); }
    else if (eyes === "left") { rect(13, 8 + b, 1, 2, C.ink); rect(16, 8 + b, 1, 2, C.ink); }
    else if (eyes === "up") { rect(14, 7 + b, 1, 2, C.ink); rect(17, 7 + b, 1, 2, C.ink); }
    else { rect(14, 8 + b, 1, 2, C.ink); rect(17, 8 + b, 1, 2, C.ink); }
    // mouth
    const mouth = o.mouth || "smile";
    if (mouth === "open") rect(15, 10 + b, 2, 2, C.ink);
    else if (mouth === "grin") { rect(15, 10 + b, 2, 1, C.ink); px(14, 10 + b, C.mid); px(17, 10 + b, C.mid); }
    else if (mouth === "flat") rect(15, 10 + b, 2, 1, C.mid);
    else { px(15, 10 + b, C.mid); px(16, 10 + b, C.mid); }

    if (o.under) o.under();
    arm(11, 12, lh[0], lh[1]);
    arm(19, 12, rh[0], rh[1]);
    if (o.over) o.over();
  }

  // ---------- Props ----------
  function racket(hx, hy, deg) {
    const a = (deg * Math.PI) / 180, gx = hx + 0.5, gy = hy + 0.5;
    for (let d = 1; d <= 4; d++) px(Math.round(gx + d * Math.cos(a)), Math.round(gy + d * Math.sin(a)), C.ink);
    const cx = gx + 7 * Math.cos(a), cy = gy + 7 * Math.sin(a);
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++)
      if (dx * dx + dy * dy <= 4) px(Math.round(cx + dx), Math.round(cy + dy), (dx + dy) % 2 ? C.light : C.paper);
    for (let t = 0; t < 24; t++) {
      const th = (t / 24) * Math.PI * 2;
      px(Math.round(cx + 2.8 * Math.cos(th)), Math.round(cy + 2.8 * Math.sin(th)), C.ink);
    }
  }
  const ball = (x, y) => rect(x, y, 2, 2, C.ball);
  function dumbbell(hx, hy) { rect(hx - 1, hy - 1, 1, 4, C.ink); rect(hx + 2, hy - 1, 1, 4, C.ink); }
  function apple(x, y) { px(x + 1, y, C.ink); px(x + 2, y, C.mid); rect(x, y + 1, 3, 3, C.apple); }
  function keyboard(pressL, pressR) {
    rect(6, 17, 20, 4, C.paper);
    rect(6, 17, 20, 1, C.ink); rect(6, 20, 20, 1, C.ink);
    rect(6, 17, 1, 4, C.ink); rect(25, 17, 1, 4, C.ink);
    for (let x = 8; x < 25; x += 2) px(x, 19, C.light);
    [8, 10, 14, 16, 18, 22].forEach((x) => px(x, 18, C.ink));
    if (pressL) px(11, 19, C.mid);
    if (pressR) px(21, 19, C.mid);
    rect(7, 21, 1, 5, C.ink); rect(24, 21, 1, 5, C.ink);
  }
  function bubble(letters) {
    rect(19, 0, 13, 7, C.paper);
    rect(19, 0, 13, 1, C.ink); rect(19, 6, 13, 1, C.ink);
    rect(19, 0, 1, 7, C.ink); rect(31, 0, 1, 7, C.ink);
    px(20, 7, C.ink);
    [FONT.G, FONT.I, FONT.F].slice(0, letters).forEach((g, i) => glyph(g, 20 + i * 4, 1, C.ink));
  }

  // ---------- Activities ----------
  // len: frames per loop, loops: how many times it repeats, label: used in the accessible name.
  const ACTS = {
    idle: {
      label: "hanging out", len: 30, loops: 1,
      // Looks toward the mouse if it's around, otherwise glances to the side now and then.
      draw: (f) => body({ eyes: f >= 27 ? "closed" : look || (f >= 14 && f < 20 ? "right" : "open") }),
    },

    tennis: {
      label: "playing tennis", len: 8, loops: 3,
      draw(f) {
        const hands = [[20, 14], [20, 15], [21, 15], [21, 16], [20, 13], [18, 12], [16, 11], [19, 14]];
        const angles = [-60, -30, 10, 30, -45, -110, -150, -90];
        const balls = [[30, 6], [28, 9], [27, 12], [27, 10], [27, 7], [29, 5], [31, 3], null];
        const rh = hands[f];
        body({ rh, mouth: f === 4 ? "flat" : "smile", under: () => racket(rh[0], rh[1], angles[f]) });
        if (balls[f]) ball(balls[f][0], balls[f][1]);
      },
    },

    piano: {
      label: "playing piano", len: 8, loops: 4,
      draw(f) {
        const left = f % 2 === 0;
        body({
          lh: [10, left ? 16 : 15], rh: [20, left ? 15 : 16],
          bob: f % 4 < 2 ? 0 : 1, eyes: f % 8 < 4 ? "closed" : "open",
          over: () => keyboard(left, !left),
        });
        for (let i = 0; i < 2; i++) {
          const t = (f + i * 4) % 8;
          glyph(FONT.NOTE, 22 + i * 5, 12 - t, i ? C.mid : C.ink);
        }
      },
    },

    gym: {
      label: "lifting weights", len: 8, loops: 3,
      draw(f) {
        const ys = [16, 12, 8, 3, 3, 3, 8, 12];
        const y = ys[f], up = y === 3;
        const lh = [up ? 10 : 11, y], rh = [up ? 20 : 19, y];
        body({ lh, rh, eyes: up ? "closed" : "open", mouth: up ? "flat" : "smile",
          over: () => { dumbbell(lh[0], lh[1]); dumbbell(rh[0], rh[1]); } });
        if (f === 4 || f === 5) { px(21, 7 + (f - 4), C.light); px(21, 8 + (f - 4), C.mid); }
      },
    },

    nap: {
      label: "yawning and taking a nap", len: 34, loops: 1,
      draw(f) {
        if (f < 10) {
          const ys = [16, 13, 8, 3, 3, 3, 3, 8, 13, 16];
          const y = ys[f], up = y === 3;
          body({ lh: [up ? 10 : 11, y], rh: [up ? 20 : 19, y],
            eyes: f >= 3 ? "closed" : "open", mouth: up ? "open" : "smile" });
          return;
        }
        const s = f - 10;
        body({ eyes: "closed", mouth: "flat", bob: s % 8 < 4 ? 0 : 1 });
        glyph(FONT.Z, 22, 6 - (s % 6), C.mid);
        if (s % 12 >= 4) glyph(FONT.BIGZ, 25, 4 - ((s - 4) % 6) / 2 | 0, C.ink);
      },
    },

    gif: {
      label: "replying with a GIF", len: 22, loops: 1,
      draw(f) {
        const typing = f < 8;
        body({
          lh: [13, typing && f % 2 ? 15 : 14], rh: [17, typing && f % 2 === 0 ? 15 : 14],
          mouth: f >= 9 ? "grin" : "smile",
          under: () => {
            rect(14, 13, 4, 5, C.ink);
            rect(15, 14, 2, 3, typing && f % 2 ? C.light : C.mid);
          },
        });
        if (f === 8) { rect(21, 4, 2, 2, C.ink); }
        else if (f > 8 && f < 20) bubble(Math.min(3, f - 8));
      },
    },

    apple: {
      label: "getting bonked by Newton's apple", len: 24, loops: 1,
      draw(f) {
        const fall = [[15, -4], [15, -2], [15, 0], [15, 2]];
        const bounce = [[18, 1], [21, 3], [23, 8], [24, 15], [25, 22]];
        const hit = f >= 4 && f <= 7;
        const idea = f >= 14;
        body({
          eyes: hit ? "wide" : f >= 9 && f < 14 ? "right" : "open",
          mouth: idea ? "grin" : hit ? "open" : "flat",
          bob: f === 4 ? 1 : 0,
          rh: idea ? [20, 6] : undefined,
        });
        if (f < 4) apple(...fall[f]);
        else if (f < 9) apple(...bounce[f - 4]);
        else apple(25, 22);
        if (hit) {
          glyph(FONT.BANG, 22, 0, C.ink);
          const c = f % 2 ? C.light : C.mid;
          px(10, 4, c); px(21, 6, c); px(11, 2, c);
        }
        if (idea) {
          glyph(["010", "111", "111", "010"], 15, 0, C.bulb);
          px(16, 3, C.mid);
          if (f % 2) { px(13, 0, C.light); px(19, 0, C.light); px(13, 3, C.light); px(19, 3, C.light); }
        }
      },
    },

    juggle: {
      label: "juggling tennis balls", len: 12, loops: 3,
      draw(f) {
        body({ lh: [10, f % 2 ? 13 : 15], rh: [20, f % 2 ? 15 : 13], eyes: "wide" });
        for (let i = 0; i < 3; i++) {
          const th = (((f + i * 4) % 12) / 12) * Math.PI * 2;
          ball(Math.round(15 + 6 * Math.cos(th)), Math.round(9 + 6 * Math.sin(th)));
        }
      },
    },

    wave: {
      label: "waving hello", len: 4, loops: 3,
      draw: (f) => body({ rh: f < 2 ? [20, 5] : [21, 7], mouth: "grin" }),
    },

    // Hitting back the tennis ball you threw (see ball.js). Not in the playlist.
    swing: {
      label: "hitting your tennis ball back", len: 6, loops: 1,
      draw(f) {
        const hands = [[20, 13], [18, 12], [16, 11], [15, 12], [19, 14], [20, 15]];
        const angles = [-45, -110, -150, -170, -90, -30];
        const rh = hands[f];
        body({ rh, eyes: f < 3 ? "wide" : "open", mouth: f < 3 ? "flat" : "grin", under: () => racket(rh[0], rh[1], angles[f]) });
      },
    },

    // Only joins the playlist while it's raining in Munich (see weather below).
    umbrella: {
      label: "holding an umbrella, because it's raining in Munich", len: 8, loops: 3,
      draw(f) {
        body({ rh: [19, 13], bob: f % 4 < 2 ? 0 : 1, mouth: f % 8 < 4 ? "smile" : "flat" });
        for (let y = 2; y <= 13; y++) px(20, y, C.ink);           // pole
        rect(14, 0, 13, 1, C.ink); rect(12, 1, 17, 1, C.ink);      // canopy
        rect(10, 2, 21, 1, C.ink);
        for (let x = 10; x <= 30; x += 4) px(x, 3, C.ink);         // scalloped edge
        px(26 - (f % 2), 1, C.mid);
      },
    },

    // Cheering when you unlock an achievement (see achievements.js). Not in the playlist.
    cheer: {
      label: "cheering for your achievement", len: 4, loops: 3,
      draw(f) {
        const up = f % 2 === 0;
        body({ lh: up ? [9, 3] : [10, 6], rh: up ? [21, 3] : [20, 6], bob: up ? 0 : 1, eyes: up ? "closed" : "open", mouth: "grin" });
        const c = up ? C.bulb : C.mid;
        px(6, 2 + f, c); px(25, 5 - f, c); px(4, 9, up ? C.mid : C.bulb); px(27, 8, up ? C.mid : C.bulb);
      },
    },

    // Victory dance for the cheat code (see cheat.js). Not in the playlist.
    dance: {
      label: "doing a victory dance", len: 8, loops: 3,
      draw(f) {
        const up = f % 4 < 2;
        body({
          lh: up ? [9, 4] : [10, 15], rh: up ? [21, 14] : [21, 4],
          bob: f % 2, eyes: f % 8 < 4 ? "closed" : "open", mouth: "grin",
        });
        const c = f % 2 ? C.bulb : C.mid;
        px(4 + (f % 3), 3, c); px(27 - (f % 3), 5, c); px(6, 10 + (f % 2), c); px(26, 12 - (f % 2), c);
      },
    },
  };

  const PLAYLIST = ["tennis", "piano", "gym", "nap", "gif", "apple", "juggle"]; // + "umbrella" while it rains

  // ---------- State ----------
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let stored = null;
  try { stored = localStorage.getItem("buddy-paused"); } catch (e) { /* storage blocked */ }
  let paused = stored === null ? reduceMotion.matches : stored === "1";
  let visible = !document.hidden;
  let inView = true;
  let queue = [];
  let act = "idle", frame = 0, loop = 0, last = null, timer = null;
  let look = null; // "left" / "right" / "up" while the mouse is near, else null

  function pickNext() {
    if (queue.length) return queue.shift();
    if (act !== "idle") return "idle";
    const options = PLAYLIST.filter((a) => a !== last);
    return options[Math.floor(Math.random() * options.length)];
  }

  function start(name) {
    if (name !== "idle" && name !== "wave") last = name;
    act = name; frame = 0;
    loop = name === "idle" ? -Math.floor(Math.random() * 2) : 0; // idle lasts 1–2 loops
    figure.setAttribute("aria-label", `Pixel Madhav, ${ACTS[name].label}. Click for something new`);
  }

  // Copy the frame onto the visible canvas, with a soft ground shadow behind it.
  function composite() {
    view.clearRect(0, 0, W, H);
    view.fillStyle = C.shadow;
    view.fillRect(11, 26, 10, 1);
    view.drawImage(off, 0, 0);
  }

  // ---------- Munich weather ----------
  // kind: clear | cloudy | fog | rain | snow | storm. Set by fetchWeather() below.
  let weather = null, tick = 0;
  function weatherBack() {
    if (!weather) return;
    const { kind, day } = weather;
    if (!day && kind !== "rain" && kind !== "snow" && kind !== "storm") {  // a little moon and stars at night
      rect(27, 1, 2, 3, C.light); px(29, 1, C.light); px(29, 3, C.light);
      if (tick % 4 < 2) px(3, 2, C.light); else px(6, 4, C.light);
    }
    if (kind === "rain" || kind === "storm") {
      for (let i = 0; i < 7; i++) {
        const x = (i * 5 + 2) % W, y = (tick * 2 + i * 7) % (H - 2);
        if (act === "umbrella" && x >= 10 && x <= 30 && y < 4) continue;
        px(x, y, C.rain); px(x, y + 1, C.rain);
      }
      if (kind === "storm" && tick % 23 === 0) rect(0, 0, W, H, C.shadow);
    }
    if (kind === "snow") {
      for (let i = 0; i < 6; i++) {
        const x = (i * 6 + 1 + (Math.floor(tick / 3 + i) % 2)) % W, y = (tick + i * 5) % (H - 2);
        px(x, y, C.snow);
      }
    }
  }
  function weatherFront() {
    if (!weather) return;
    const b = headBob;
    if (weather.kind === "snow" && act !== "umbrella") {           // beanie with a pompom
      rect(13, 4 + b, 6, 2, C.scarf); rect(12, 5 + b, 8, 1, C.scarf); px(15, 3 + b, C.paper); px(16, 3 + b, C.paper);
    }
    if (weather.temp <= 5) {                                         // scarf
      rect(13, 12, 6, 1, C.scarf); px(17, 13, C.scarf); px(17, 14, C.scarf); px(18, 15, C.scarf);
    }
    if (weather.temp >= 26 && weather.day && weather.kind === "clear") {  // sunglasses
      rect(13, 8 + b, 2, 2, C.ink); rect(16, 8 + b, 2, 2, C.ink); px(15, 8 + b, C.ink);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    weatherBack();
    ACTS[act].draw(frame);
    weatherFront();
    composite();
  }

  function step() {
    frame++;
    tick++; // drives rain and snow
    if (frame >= ACTS[act].len) {
      frame = 0;
      loop++;
      if (loop >= ACTS[act].loops) start(pickNext());
    }
    draw();
  }

  function schedule() {
    clearTimeout(timer);
    if (!paused && visible && inView) timer = setTimeout(() => { step(); schedule(); }, FRAME_MS);
  }

  function setPaused(value, remember) {
    paused = value;
    toggleLabel.textContent = paused ? "Play" : "Pause";
    if (remember) { try { localStorage.setItem("buddy-paused", paused ? "1" : "0"); } catch (e) { /* ignore */ } }
    schedule();
  }

  // Clicking shows something new. When paused, show a still frame from it instead of animating.
  figure.addEventListener("click", () => {
    const next = PLAYLIST.filter((a) => a !== last)[Math.floor(Math.random() * (PLAYLIST.length - 1))];
    if (paused) {
      start(next);
      frame = Math.floor(ACTS[next].len / 2);
      draw();
      return;
    }
    queue = [next];
    start("wave");
    draw();
    schedule();
  });
  toggle.addEventListener("click", () => setPaused(!paused, true));

  document.addEventListener("visibilitychange", () => { visible = !document.hidden; schedule(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => { inView = entries[0].isIntersecting; schedule(); }).observe(root);
  }
  reduceMotion.addEventListener?.("change", (e) => {
    let saved = null;
    try { saved = localStorage.getItem("buddy-paused"); } catch (err) { /* ignore */ }
    if (saved === null) setPaused(e.matches, false);
  });

  // ---------- Reactions ----------
  // Eyes follow the mouse (only while hanging out, and not with reduced motion).
  let lookFrame = 0;
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || paused || reduceMotion.matches || lookFrame) return;
    lookFrame = requestAnimationFrame(() => {
      lookFrame = 0;
      const r = canvas.getBoundingClientRect();
      if (!r.width) return;
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const next = Math.hypot(dx, dy) < r.width * 0.6 ? "up"
        : Math.abs(dx) < r.width * 0.75 ? (dy < 0 ? "up" : null)
        : dx < 0 ? "left" : "right";
      if (next !== look) { look = next; if (act === "idle") draw(); }
    });
  });
  document.addEventListener("mouseleave", () => { look = null; if (act === "idle") draw(); });

  function react(name, delay = 0) {
    if (paused) return;
    setTimeout(() => { if (!paused) { queue = []; start(name); draw(); schedule(); } }, delay);
  }
  // A wave hello on the Contact page and the guestbook.
  if (/\/(contact|guestbook)\/$/.test(location.pathname)) react("wave", 700);
  // A cheer for every achievement.
  document.addEventListener("achievement:unlock", () => react("cheer", 150));

  // ---------- Fetch the weather ----------
  const weatherLabel = root.querySelector("[data-buddy-weather]");
  const WEATHER_KEY = "munich-weather";
  function kindOf(code) {
    if (code <= 1) return "clear";
    if (code <= 3) return "cloudy";
    if (code === 45 || code === 48) return "fog";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
    if (code >= 95) return "storm";
    return "rain"; // drizzle, rain, showers
  }
  const WORDS = { clear: "clear", cloudy: "cloudy", fog: "foggy", rain: "rain", snow: "snow", storm: "storm" };
  function useWeather(cur) {
    weather = { temp: cur.temperature_2m, kind: kindOf(cur.weather_code), day: cur.is_day === 1 };
    const i = PLAYLIST.indexOf("umbrella");
    if (weather.kind === "rain" || weather.kind === "storm") { if (i < 0) PLAYLIST.push("umbrella"); }
    else if (i >= 0) PLAYLIST.splice(i, 1);
    if (weatherLabel) {
      weatherLabel.textContent = `Munich · ${Math.round(weather.temp)}°C · ${WORDS[weather.kind]}`;
      weatherLabel.hidden = false;
    }
    draw();
  }
  async function fetchWeather() {
    try {
      const cached = JSON.parse(localStorage.getItem(WEATHER_KEY) || "null");
      if (cached && Date.now() - cached.at < 30 * 60 * 1000) return useWeather(cached.current);
    } catch (e) { /* ignore */ }
    try {
      const res = await fetch("https://api.open-meteo.com/v1/forecast?latitude=48.14&longitude=11.58&current=temperature_2m,weather_code,is_day&timezone=Europe%2FBerlin");
      if (!res.ok) return;
      const data = await res.json();
      if (!data.current) return;
      try { localStorage.setItem(WEATHER_KEY, JSON.stringify({ at: Date.now(), current: data.current })); } catch (e) { /* ignore */ }
      useWeather(data.current);
    } catch (e) { /* offline or blocked: no weather, that's fine */ }
  }

  root.hidden = false;
  start("idle");
  draw();
  setPaused(paused, false);
  fetchWeather();

  // For previewing from the browser console: buddy.play("gif"), or buddy.show("tennis", 4) for one still frame.
  window.buddy = {
    activities: Object.keys(ACTS),
    play: (name) => { if (ACTS[name]) { queue = []; start(name); draw(); schedule(); } },
    // Preview a weather from the console: buddy.weather({ temperature_2m: -2, weather_code: 73, is_day: 1 })
    weather: (cur) => useWeather(cur),
    show: (name, f = 0) => { if (ACTS[name]) { setPaused(true, false); start(name); frame = f % ACTS[name].len; draw(); } },
    // Used by ball.js and cheat.js.
    get paused() { return paused; },
    el: canvas,
    swing: () => { if (paused) return false; queue = []; start("swing"); draw(); schedule(); return true; },
  };
  document.dispatchEvent(new CustomEvent("buddy:ready"));
})();
