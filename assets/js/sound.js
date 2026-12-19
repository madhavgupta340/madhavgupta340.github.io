/*
 * Optional 8-bit sound effects, made on the fly with the Web Audio API (no files).
 * Off by default. The footer button ([data-sound-toggle]) or the terminal's
 * "sound" command turns them on; the choice is saved in localStorage "sound".
 * Other scripts call: window.sfx.play("hit") — it does nothing while sound is off.
 * Loaded first on every page by _layouts/default.html.
 */
(() => {
  const KEY = "sound";
  const VOLUME = 0.07;
  let on = false, ac = null, master = null;
  try { on = localStorage.getItem(KEY) === "1"; } catch (e) { /* storage blocked */ }

  function ctx() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = VOLUME;
      master.connect(ac.destination);
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }

  // One note: frequency (or [from, to] for a slide), length in seconds, wave, delay, loudness.
  function tone(freq, len, type = "square", delay = 0, vol = 1) {
    const a = ctx();
    if (!a) return;
    const t = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type;
    if (Array.isArray(freq)) { o.frequency.setValueAtTime(freq[0], t); o.frequency.exponentialRampToValueAtTime(freq[1], t + len); }
    else o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + len + 0.02);
  }
  const seq = (notes, step, type, vol) => notes.forEach((f, i) => f && tone(f, step * 0.95, type, i * step, vol));

  const SOUNDS = {
    click: () => tone(660, 0.03, "square", 0, 0.5),
    type: () => tone(1100 + Math.random() * 200, 0.015, "square", 0, 0.25),
    hit: () => tone([260, 520], 0.07, "square"),
    bounce: () => tone(170, 0.05, "triangle", 0, 0.9),
    point: () => seq([523, 784], 0.07),
    win: () => seq([523, 659, 784, 1047, 0, 1047], 0.09),
    lose: () => seq([392, 330, 262, 196], 0.12, "triangle"),
    unlock: () => seq([659, 784, 1047, 1319], 0.06),
    cheat: () => seq([262, 330, 392, 523, 659, 784, 1047], 0.045),
    open: () => tone([440, 880], 0.08),
    close: () => tone([880, 440], 0.08),
    boot: () => tone(880, 0.04, "square", 0, 0.4),
    ready: () => seq([784, 1047], 0.08),
    warp: () => { tone([180, 1600], 0.6, "square", 0, 0.6); tone([90, 800], 0.6, "triangle", 0.05, 0.6); },
    catch: () => tone([880, 1320], 0.05),
    miss: () => tone([180, 90], 0.18, "sawtooth", 0, 0.6),
  };

  function play(name) { if (on && SOUNDS[name]) { try { SOUNDS[name](); } catch (e) { /* audio not ready */ } } }

  function render() {
    document.querySelectorAll("[data-sound-toggle]").forEach((b) => {
      b.setAttribute("aria-pressed", String(on));
      b.textContent = on ? "♪ sound on" : "♪ sound off";
    });
  }

  function set(value) {
    on = value;
    try { on ? localStorage.setItem(KEY, "1") : localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    render();
    if (on) { ctx(); play("ready"); }
    return on;
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest && e.target.closest("[data-sound-toggle]")) set(!on);
  });
  // Browsers only allow audio after a click or key press: wake it up then.
  const wake = () => { if (on) ctx(); };
  document.addEventListener("pointerdown", wake, { once: true });
  document.addEventListener("keydown", wake, { once: true });

  window.sfx = { play, set, get on() { return on; } };
  render();
})();
