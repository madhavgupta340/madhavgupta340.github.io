/*
 * Easter egg: type ↑ ↑ ↓ ↓ ← → ← → B A (or tap pixel Madhav 7 times quickly)
 * to switch the site into green "terminal mode". Do it again to switch back.
 * The choice lasts for this browser tab (sessionStorage). Styles: html.crt in style.css.
 * Loaded on every page by _layouts/default.html.
 */
(() => {
  const CODE = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
  const KEY = "crt-mode";
  const html = document.documentElement;
  let pos = 0, toast = null, toastTimer = 0;

  function remember(on) { try { on ? sessionStorage.setItem(KEY, "1") : sessionStorage.removeItem(KEY); } catch (e) { /* storage blocked */ } }
  function stored() { try { return sessionStorage.getItem(KEY) === "1"; } catch (e) { return false; } }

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

  function toggle() {
    const on = !html.classList.contains("crt");
    html.classList.toggle("crt", on);
    remember(on);
    say(on ? "Cheat code accepted · terminal mode on" : "Terminal mode off");
    if (on && window.buddy) window.buddy.play("dance");
  }

  if (stored()) html.classList.add("crt");

  document.addEventListener("keydown", (e) => {
    const t = e.target;
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
    const k = e.key.toLowerCase();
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
