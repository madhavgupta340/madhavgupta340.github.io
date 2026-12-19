/*
 * Easter egg: type ↑ ↑ ↓ ↓ ← → ← → B A (or tap pixel Madhav 7 times quickly)
 * to switch the site into green "terminal mode". Leave it with the "exit" button
 * in the corner, the Esc key, or the code again. The choice is remembered in
 * localStorage, so it survives page changes, new tabs and the Back button.
 * Styles: html.crt in style.css.
 * Loaded on every page by _layouts/default.html.
 */
(() => {
  const CODE = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
  const KEY = "crt-mode";
  const html = document.documentElement;
  let pos = 0, toast = null, toastTimer = 0, exitBtn = null;

  // Also written to sessionStorage: copies of pages that a browser cached before
  // this version (GitHub Pages allows 10 minutes) still read the mode from there.
  function remember(on) {
    for (const store of ["localStorage", "sessionStorage"]) {
      try { on ? window[store].setItem(KEY, "1") : window[store].removeItem(KEY); } catch (e) { /* storage blocked */ }
    }
  }
  function stored() { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return false; } }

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
  }
  const toggle = () => set(!html.classList.contains("crt"));

  apply(stored());
  if (stored()) remember(true);
  // Back/forward restores pages from memory without rerunning scripts: re-check.
  window.addEventListener("pageshow", () => apply(stored()));
  // Keep other open tabs in step.
  window.addEventListener("storage", (e) => { if (e.key === KEY) apply(e.newValue === "1"); });

  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
    const k = e.key.toLowerCase();
    if (k === "escape" && html.classList.contains("crt")) { set(false); pos = 0; return; }
    if (k === CODE[pos]) {
      pos++;
      if (pos === CODE.length) { pos = 0; toggle(); }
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
    if (taps.length >= 7) { taps = []; toggle(); }
  });
})();
