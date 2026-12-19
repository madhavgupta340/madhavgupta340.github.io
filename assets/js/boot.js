/*
 * Retro "boot screen" the first time someone opens each project page:
 *   LOADING NEEDLE.EXE  [▓▓▓▓▓░░░░░]
 * About 1.5 seconds; any key, click or tap skips it. Never shown with reduced
 * motion. Seen projects are remembered in localStorage "booted".
 * The <head> of _layouts/default.html hides the page (html.booting) until this runs,
 * with a 4-second safety net. Loaded by _layouts/project.html.
 */
(() => {
  const html = document.documentElement;
  const root = document.querySelector("[data-boot]");
  const KEY = "booted";
  const done = () => html.classList.remove("booting");
  if (!root || !html.classList.contains("booting")) return done();

  const slug = root.dataset.bootSlug;
  let seen = [];
  try { seen = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { /* ignore */ }
  if (!seen.includes(slug)) { seen.push(slug); try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) { /* ignore */ } }

  const exe = root.dataset.bootName.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, "") + ".EXE";
  const tech = root.dataset.bootTech || "";
  const sfx = (n) => window.sfx && window.sfx.play(n);

  const box = document.createElement("div");
  box.className = "boot";
  box.setAttribute("role", "status");
  box.setAttribute("aria-label", `Loading ${root.dataset.bootName}`);
  const pre = document.createElement("pre");
  pre.setAttribute("aria-hidden", "true");
  box.appendChild(pre);
  const hint = document.createElement("p");
  hint.className = "boot__skip";
  hint.textContent = "press any key to skip";
  box.appendChild(hint);
  document.body.appendChild(box);

  const head = "MADHAV-OS v1.9 · MUNICH\n\n";
  const typed = `> LOADING ${exe}`;
  const CELLS = 14;
  let finished = false;
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const bar = (n) => `[${"▓".repeat(n)}${"░".repeat(CELLS - n)}] ${String(Math.round((n / CELLS) * 100)).padStart(3, " ")}%`;
  const modules = tech ? `\n  modules: ${tech}` : "";

  function finish() {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    box.classList.add("is-done");
    done();
    setTimeout(() => box.remove(), 320);
    removeEventListener("keydown", finish, true);
    removeEventListener("pointerdown", finish, true);
  }
  addEventListener("keydown", finish, true);
  addEventListener("pointerdown", finish, true);

  // The overlay now covers the screen, so the page underneath can render.
  done();

  let t = 0;
  for (let i = 1; i <= typed.length; i++) later(() => { pre.textContent = head + typed.slice(0, i) + "▌"; if (i % 3 === 0) sfx("type"); }, (t += 18));
  t += 120;
  for (let n = 0; n <= CELLS; n++) later(() => { pre.textContent = head + typed + modules + "\n\n" + bar(n); if (n % 4 === 0) sfx("boot"); }, (t += 55));
  later(() => { pre.textContent = head + typed + modules + "\n\n" + bar(CELLS) + "\n\nREADY."; sfx("ready"); }, (t += 120));
  later(finish, t + 380);
})();
