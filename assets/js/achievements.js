/*
 * Pixel achievements. The list lives in _data/achievements.yml (rendered into
 * #site-data by _includes/site-data.html). Progress is saved only in the
 * visitor's own browser (localStorage "achievements"); nothing is sent anywhere.
 *
 * Other scripts call: window.achievements.unlock("id")
 * This file unlocks the page-based ones itself (Tourist, Was here, Night owl),
 * shows the pop-up badge, the footer counter and the /achievements/ page.
 * Loaded first on every page by _layouts/default.html.
 */
(() => {
  const KEY = "achievements";
  const TOUR_KEY = "tour-visited";
  let data = { achievements: [], tour: [] };
  try { data = JSON.parse(document.getElementById("site-data").textContent); } catch (e) { /* no data: stay quiet */ }
  const list = data.achievements || [];
  const byId = Object.fromEntries(list.map((a) => [a.id, a]));
  const pageUrl = (data.pages || []).find((p) => p.name === "achievements");
  const listUrl = pageUrl ? pageUrl.url : "/achievements/";

  function load(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } }
  function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked */ } }

  let got = load(KEY, {});
  const has = (id) => Boolean(got[id]);
  const count = () => list.filter((a) => has(a.id)).length;

  // ---- pop-up badge (one at a time) ----
  const queue = [];
  let toast = null, showing = false;
  function showNext() {
    if (showing || !queue.length) return;
    const a = queue.shift();
    showing = true;
    if (!toast) {
      toast = document.createElement("a");
      toast.className = "ach-toast";
      toast.href = listUrl;
      toast.setAttribute("role", "status");
      document.body.appendChild(toast);
    }
    toast.innerHTML = "";
    const icon = document.createElement("span");
    icon.className = "ach-toast__icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = a.icon;
    const text = document.createElement("span");
    text.className = "ach-toast__text";
    const small = document.createElement("small");
    small.textContent = `Achievement unlocked · ${count()}/${list.length}`;
    const strong = document.createElement("strong");
    strong.textContent = a.title;
    text.append(small, strong);
    toast.append(icon, text);
    requestAnimationFrame(() => toast.classList.add("is-on"));
    setTimeout(() => {
      toast.classList.remove("is-on");
      setTimeout(() => { showing = false; showNext(); }, 350);
    }, 3200);
  }

  function unlock(id) {
    if (!byId[id] || has(id)) return false;
    got = load(KEY, {}); // another tab may have unlocked some meanwhile
    if (got[id]) return false;
    got[id] = Date.now();
    save(KEY, got);
    queue.push(byId[id]);
    showNext();
    if (window.sfx) window.sfx.play("unlock");
    document.dispatchEvent(new CustomEvent("achievement:unlock", { detail: byId[id] })); // buddy.js cheers
    render();
    return true;
  }

  function reset() {
    got = {};
    save(KEY, got);
    try { localStorage.removeItem(TOUR_KEY); } catch (e) { /* ignore */ }
    render();
  }

  // ---- footer counter and the /achievements/ page ----
  function render() {
    document.querySelectorAll("[data-ach-count]").forEach((el) => { el.textContent = `${count()}/${list.length}`; });
    const box = document.querySelector("[data-ach-list]");
    if (!box) return;
    box.innerHTML = "";
    list.forEach((a) => {
      const on = has(a.id);
      const li = document.createElement("li");
      li.className = "ach" + (on ? " is-on" : "");
      const icon = document.createElement("span");
      icon.className = "ach__icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = on ? a.icon : "?";
      const body = document.createElement("div");
      const title = document.createElement("h2");
      title.className = "ach__title";
      title.textContent = on || !a.secret ? a.title : "Secret achievement";
      const hint = document.createElement("p");
      hint.className = "ach__hint";
      hint.textContent = on || !a.secret ? a.hint : "Keep exploring.";
      const state = document.createElement("p");
      state.className = "ach__state";
      state.textContent = on ? `Unlocked ${new Date(got[a.id]).toLocaleDateString()}` : "Locked";
      body.append(title, hint, state);
      li.append(icon, body);
      box.appendChild(li);
    });
    const bar = document.querySelector("[data-ach-bar]");
    if (bar) bar.style.setProperty("--p", list.length ? count() / list.length : 0);
    const resetBtn = document.querySelector("[data-ach-reset]");
    if (resetBtn) resetBtn.hidden = count() === 0;
  }

  // Keep tabs in step.
  window.addEventListener("storage", (e) => { if (e.key === KEY) { got = load(KEY, {}); render(); } });

  const resetBtn = document.querySelector("[data-ach-reset]");
  if (resetBtn) resetBtn.addEventListener("click", () => {
    if (window.confirm("Reset all achievements in this browser?")) reset();
  });

  window.achievements = { unlock, has, reset, count, total: list.length, list };
  render();

  // ---- page-based achievements (after every script has loaded, so others can react) ----
  document.addEventListener("DOMContentLoaded", pageBased);
  function pageBased() {
  const here = location.pathname.replace(/index\.html$/, "");
  const tour = data.tour || [];
  if (tour.includes(here)) {
    const seen = new Set(load(TOUR_KEY, []));
    seen.add(here);
    save(TOUR_KEY, [...seen]);
    if (tour.every((p) => seen.has(p))) unlock("tourist");
  }
  if (/\/guestbook\/$/.test(here)) unlock("guestbook");
  try {
    const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Berlin" }).format(new Date()));
    if (hour >= 0 && hour < 5) unlock("night-owl");
  } catch (e) { /* old browser */ }
  }
})();
