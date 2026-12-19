/*
 * Easter egg: type ↑ ↑ ↓ ↓ ← → ← → B A (or tap pixel Madhav 7 times quickly)
 * to switch the site into green "terminal mode". Leave it with the "exit" button
 * in the corner, the Esc key, or the code again. It stays on while you click
 * around the site (sessionStorage), and a refresh or a new tab resets it.
 * Styles: html.crt in style.css.
 * Loaded on every page by _layouts/default.html.
 */
(() => {
  const CODE = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
  const KEY = "crt-mode";
  const html = document.documentElement;
  let pos = 0, toast = null, toastTimer = 0, exitBtn = null;

  function remember(on) { try { on ? sessionStorage.setItem(KEY, "1") : sessionStorage.removeItem(KEY); } catch (e) { /* storage blocked */ } }
  function stored() { try { return sessionStorage.getItem(KEY) === "1"; } catch (e) { return false; } }
  function reloaded() {
    try { const nav = performance.getEntriesByType("navigation")[0]; return !!nav && nav.type === "reload"; } catch (e) { return false; }
  }

  // Small terminal prompt in the corner, only visible in terminal mode.
  function ensureExit() {
    if (exitBtn) return;
    exitBtn = document.createElement("button");
    exitBtn.type = "button";
    exitBtn.className = "crt-exit";
    exitBtn.setAttribute("aria-label", "Exit terminal mode");
    exitBtn.innerHTML = '<span class="crt-exit__prompt">&gt;</span> exit<span class="crt-exit__cursor" aria-hidden="true"></span> <kbd>esc</kbd>';
    exitBtn.addEventListener("click", () => set(false));
    document.body.appendChild(exitBtn);
  }

  function apply(on) {
    html.classList.toggle("crt", on);
    if (on) ensureExit();
  }

  function say(text) {
    if (!toast) {
      toast = document.createElement("p");
      toast.className = "cheat-toast";
      toast.setAttribute("role", "status");
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-on"), 2600);
  }

  function set(on) {
    apply(on);
    remember(on);
    say(on ? "Cheat code accepted · terminal mode on" : "Terminal mode off");
    if (on && window.buddy) window.buddy.play("dance");
    if (window.sfx) window.sfx.play(on ? "cheat" : "close");
  }
  const toggle = () => set(!html.classList.contains("crt"));
  // Only the real cheat code (or the taps) counts for the achievement, not the "crt" command.
  const cheat = () => { toggle(); if (html.classList.contains("crt") && window.achievements) window.achievements.unlock("cheat-code"); };
  window.crt = { set, toggle, get on() { return html.classList.contains("crt"); } }; // used by terminal.js

  try { localStorage.removeItem(KEY); } catch (e) { /* left over from an older version */ }
  if (reloaded()) remember(false); // a refresh ends the "run"
  apply(stored());
  // Back/forward restores pages from memory without rerunning scripts: re-check.
  window.addEventListener("pageshow", () => apply(stored()));

  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
    const k = e.key.toLowerCase();
    if (k === "escape" && html.classList.contains("crt")) { set(false); pos = 0; return; }
    if (k === CODE[pos]) {
      pos++;
      if (pos === CODE.length) { pos = 0; cheat(); }
    } else {
      pos = k === CODE[0] ? 1 : 0;
    }
  });

  // Touch screens: 7 quick taps on pixel Madhav.
  let taps = [];
  document.addEventListener("click", (e) => {
    if (!e.target.closest || !e.target.closest("[data-buddy-next]")) return;
    const now = Date.now();
    taps = taps.filter((t) => now - t < 3000);
    taps.push(now);
    if (taps.length >= 7) { taps = []; cheat(); }
  });
})();
