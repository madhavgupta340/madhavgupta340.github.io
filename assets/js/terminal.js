/*
 * A tiny command line for the site. Press "/" (or the "terminal" button in the
 * footer) to open it; Esc or "exit" closes it. Type "help" for commands.
 * Uses the page list, projects and GIFs from #site-data (_includes/site-data.html).
 * Keeps its scrollback for this tab (sessionStorage "term-state"), so after "cd"
 * it reopens on the new page. Loaded on every page by _layouts/default.html.
 */
(() => {
  const STATE_KEY = "term-state";
  let data = {};
  try { data = JSON.parse(document.getElementById("site-data").textContent); } catch (e) { return; }
  const pages = data.pages || [], projects = data.projects || [], gifs = data.gifs || [];
  const me = data.author || {};
  const ach = () => window.achievements;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const load = () => { try { return JSON.parse(sessionStorage.getItem(STATE_KEY)) || {}; } catch (e) { return {}; } };
  // "reopen" is set only when the terminal itself navigates (cd, open, tennis…).
  let reopen = false;
  const persist = () => { try { sessionStorage.setItem(STATE_KEY, JSON.stringify({ reopen, log: log.slice(-60), history: history.slice(-50) })); } catch (e) { /* ignore */ } };

  const saved = load();
  let log = saved.log || [];
  let history = saved.history || [];
  let hIndex = history.length;
  let isOpen = false, lastFocus = null, root, out, input;

  const PROMPT = "guest@madhav:~$";

  function build() {
    root = document.createElement("div");
    root.className = "term";
    root.hidden = true;
    root.innerHTML = `
      <div class="term__backdrop" data-term-close></div>
      <section class="term__win" role="dialog" aria-modal="true" aria-label="Command line">
        <header class="term__bar">
          <span class="term__title">guest@madhav: ~</span>
          <button type="button" class="term__x" data-term-close aria-label="Close the command line">×</button>
        </header>
        <div class="term__out" role="log" aria-live="polite"></div>
        <form class="term__row" autocomplete="off">
          <label class="term__prompt" for="term-input">${PROMPT}</label>
          <input id="term-input" class="term__input" type="text" spellcheck="false" autocapitalize="off" autocorrect="off" enterkeyhint="send">
        </form>
        <div class="term__chips" aria-label="Quick commands">${["help", "ls", "projects", "neofetch", "gif", "tennis", "achievements", "sound", "clear", "exit"].map((c) => `<button type="button" class="term__chip" data-cmd="${c}">${c}</button>`).join("")}</div>
      </section>`;
    document.body.appendChild(root);
    out = root.querySelector(".term__out");
    input = root.querySelector(".term__input");
    out.innerHTML = log.join("");
    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-term-close]")) return close();
      const cmd = e.target.closest("[data-cmd]");
      if (cmd) { e.preventDefault(); run(cmd.dataset.cmd); if (matchMedia("(pointer: fine)").matches) input.focus(); }
    });
    // Phones: keep the window above the on-screen keyboard.
    if (window.visualViewport) {
      const fit = () => {
        if (!isOpen) return;
        const vv = window.visualViewport;
        const squeezed = vv.height < window.innerHeight - 80;
        root.classList.toggle("is-fitted", squeezed);
        root.style.top = squeezed ? `${vv.offsetTop}px` : "";
        root.style.height = squeezed ? `${vv.height}px` : "";
        root.style.setProperty("--vvh", squeezed ? `${vv.height}px` : "");
        out.scrollTop = out.scrollHeight;
      };
      visualViewport.addEventListener("resize", fit);
      visualViewport.addEventListener("scroll", fit);
    }
    root.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); run(input.value); input.value = ""; });
    input.addEventListener("keydown", onKey);
    input.addEventListener("input", () => { if (window.sfx) window.sfx.play("type"); });
    root.querySelector(".term__win").addEventListener("click", (e) => { if (!e.target.closest("a, button, video")) input.focus(); });
  }

  function print(html, cls = "") {
    const line = `<div class="term__line ${cls}">${html}</div>`;
    log.push(line);
    out.insertAdjacentHTML("beforeend", line);
    out.scrollTop = out.scrollHeight;
  }

  function open() {
    if (!root) build();
    if (isOpen) return;
    isOpen = true;
    lastFocus = document.activeElement;
    root.hidden = false;
    document.documentElement.classList.add("term-open");
    if (!log.length) print(`Welcome to Madhav’s site, terminal edition. Type <b>help</b> to see what you can do.`, "term__muted");
    out.scrollTop = out.scrollHeight;
    input.focus();
    if (ach()) ach().unlock("terminal");
    if (window.sfx) window.sfx.play("open");
    persist();
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    root.hidden = true;
    document.documentElement.classList.remove("term-open");
    if (window.sfx) window.sfx.play("close");
    persist();
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function go(url, label) {
    reopen = true;
    print(`→ opening ${esc(label)}…`, "term__muted");
    persist();
    location.href = url;
  }

  const findPage = (name) => pages.find((p) => p.name === name);
  const findProject = (name) => projects.find((p) => p.name === name || p.title.toLowerCase() === name);

  const munichTime = () => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" }).format(new Date());

  const COMMANDS = {
    help: () => print(`<table class="term__table">
      <tr><td data-cmd="ls">ls</td><td>list pages and projects</td></tr>
      <tr><td>cd &lt;page&gt;</td><td>go to a page (e.g. <i>cd gifs</i>)</td></tr>
      <tr><td>open &lt;project&gt;</td><td>open a project (e.g. <i>open needle</i>)</td></tr>
      <tr><td data-cmd="projects">projects</td><td>what I’ve built</td></tr>
      <tr><td data-cmd="neofetch">neofetch</td><td>about me, terminal style</td></tr>
      <tr><td data-cmd="gif">gif [1-${gifs.length}]</td><td>play a GIF right here</td></tr>
      <tr><td data-cmd="tennis">tennis</td><td>play tennis against pixel me</td></tr>
      <tr><td data-cmd="crt">crt</td><td>toggle the green terminal look</td></tr>
      <tr><td data-cmd="achievements">achievements</td><td>see what you’ve found</td></tr>
      <tr><td>sound [on|off]</td><td>8-bit sound effects</td></tr>
      <tr><td>email · github</td><td>get in touch</td></tr>
      <tr><td>date · echo · history · clear</td><td>the usual</td></tr>
      <tr><td>exit</td><td>close (or press Esc)</td></tr></table>`),
    ls: (arg) => {
      if (/^-\w*a/.test(arg || "")) print(`<span class="term__muted">./  ../</span>  <a href="${esc(findPage("home").url)}warp-zone/">.warp-zone/</a>`);
      print(pages.map((p) => `<a href="${esc(p.url)}">${esc(p.name)}/</a>`).join("  "));
      print(projects.map((p) => `<a href="${esc(p.url)}">projects/${esc(p.name)}</a>`).join("  "));
    },
    cd: (arg) => {
      const name = (arg || "").toLowerCase().replace(/^\/|\/$/g, "").replace(/^projects\//, "");
      if (!name || name === "~" || name === ".." || name === "home") return go(findPage("home").url, "home");
      const page = findPage(name);
      if (page) return go(page.url, page.title);
      const proj = findProject(name);
      if (proj) return go(proj.url, proj.title);
      print(`cd: no such page: ${esc(arg)}. Try <b>ls</b>.`, "term__err");
    },
    open: (arg) => {
      if (!arg) return print("open: which one? Try <b>projects</b>.", "term__err");
      COMMANDS.cd(arg);
    },
    projects: () => {
      projects.forEach((p) => print(`<a href="${esc(p.url)}"><b>${esc(p.title)}</b></a> <span class="term__muted">(open ${esc(p.name)})</span><br>${esc(p.tagline || "")}`));
    },
    neofetch: () => print(`<div class="term__fetch"><pre aria-hidden="true">  ▄▄▄▄▄
 █ ▀ ▀ █
 █  ▄  █
  ▀▀▀▀▀
  ▐█ █▌</pre><div>
      <b>${esc(me.name || "")}</b><br>
      <span class="term__k">age</span> ${esc(me.age || "")}<br>
      <span class="term__k">study</span> ${esc(me.study || "")}, ${esc(me.semester || "")} @ ${esc(me.university || "")}<br>
      <span class="term__k">location</span> ${esc(me.location || "")}<br>
      <span class="term__k">sport</span> tennis</div></div>`),
    whoami: () => print("guest <span class=\"term__muted\">(try <b>neofetch</b> to see who I am)</span>"),
    date: () => print(`${esc(munichTime())} <span class="term__muted">in ${esc(me.location || "Munich")}</span>`),
    gif: (arg) => {
      if (!gifs.length) return print("No GIFs here.", "term__err");
      let i = parseInt(arg, 10) - 1;
      if (!(i >= 0 && i < gifs.length)) i = Math.floor(Math.random() * gifs.length);
      const g = gifs[i];
      print(`<figure class="term__gif"><video autoplay muted loop playsinline aria-label="${esc(g.alt)}" poster="https://media.giphy.com/media/${esc(g.id)}/480w_s.jpg"><source src="https://media.giphy.com/media/${esc(g.id)}/giphy.mp4" type="video/mp4"></video><figcaption>CH 0${i + 1} · ${esc(g.caption)}</figcaption></figure>`);
      out.querySelectorAll(".term__gif video").forEach((v, n, all) => {
        if (n < all.length - 1) v.pause();
        else v.addEventListener("loadedmetadata", () => { out.scrollTop = out.scrollHeight; }, { once: true });
      });
    },
    tennis: () => go(`${findPage("home").url}tennis/`, "the tennis court"),
    crt: () => {
      if (!window.crt) return print("crt: not available here.", "term__err");
      window.crt.toggle();
      print(window.crt.on ? "Terminal look on. Type <b>crt</b> again or press the exit button to leave." : "Terminal look off.");
    },
    achievements: () => {
      const a = ach();
      if (!a) return;
      print(`${a.count()}/${a.total} found · <a href="${esc(findPage("achievements").url)}">see all</a>`);
      print(a.list.map((x) => (a.has(x.id) ? `<span class="term__ok">[x]</span> ${esc(x.title)}` : `<span class="term__muted">[ ] ${x.secret ? "???" : esc(x.title)}</span>`)).join("<br>"));
    },
    email: () => { print(`Opening your mail app… <a href="mailto:${esc(me.email)}">${esc(me.email)}</a>`); location.href = `mailto:${me.email}`; },
    github: () => { print(`<a href="https://github.com/${esc(me.github)}" target="_blank" rel="noopener">github.com/${esc(me.github)}</a>`); window.open(`https://github.com/${me.github}`, "_blank", "noopener"); },
    echo: (arg) => print(esc(arg || "")),
    history: () => print(history.map((h, i) => `${String(i + 1).padStart(3, " ")}  ${esc(h)}`).join("<br>").replace(/ /g, "&nbsp;") || "(empty)"),
    clear: () => { log = []; out.innerHTML = ""; },
    exit: () => close(),
    sudo: () => {
      print("guest is not in the sudoers file. This incident will be reported.", "term__err");
      if (ach()) ach().unlock("sudo");
    },
    sound: (arg) => {
      if (!window.sfx) return print("sound: not available here.", "term__err");
      const want = arg === "on" ? true : arg === "off" ? false : !window.sfx.on;
      window.sfx.set(want);
      print(want ? "Sound on. ♪" : "Sound off.");
    },
    warp: () => { if (window.sfx) window.sfx.play("warp"); go(`${findPage("home").url}warp-zone/`, "the warp zone"); },
    rm: () => print("Nice try. This website is read-only.", "term__err"),
    hi: () => print("Hi! Type <b>help</b> to see what I can do."),
  };
  const ALIASES = { hello: "hi", hey: "hi", man: "help", "?": "help", dir: "ls", cls: "clear", quit: "exit", q: "exit", whois: "neofetch", about: "cd about", contact: "cd contact", guestbook: "cd guestbook", writing: "cd writing", gifs: "cd gifs", home: "cd home", matrix: "crt", vim: "exit" };

  function run(raw) {
    const line = raw.trim();
    print(`<span class="term__p">${PROMPT}</span> ${esc(line)}`);
    if (!line) return persist();
    history.push(line);
    hIndex = history.length;
    let [cmd, ...rest] = line.split(/\s+/);
    cmd = cmd.toLowerCase();
    if (ALIASES[cmd]) { const [c, ...r] = ALIASES[cmd].split(" "); cmd = c; rest = r.concat(rest); }
    const fn = COMMANDS[cmd];
    if (fn) fn(rest.join(" "));
    else if (findPage(cmd)) COMMANDS.cd(cmd);
    else if (findProject(cmd)) COMMANDS.cd(cmd);
    else print(`command not found: ${esc(cmd)}. Type <b>help</b>.`, "term__err");
    persist();
  }

  // Tab completes commands, pages and projects.
  function complete() {
    const v = input.value;
    const parts = v.split(/\s+/);
    const pool = parts.length > 1
      ? pages.map((p) => p.name).concat(projects.map((p) => p.name))
      : Object.keys(COMMANDS).concat(pages.map((p) => p.name));
    const word = parts[parts.length - 1].toLowerCase();
    const hits = [...new Set(pool)].filter((w) => w.startsWith(word));
    if (hits.length === 1) { parts[parts.length - 1] = hits[0]; input.value = parts.join(" ") + " "; }
    else if (hits.length > 1) print(hits.join("  "), "term__muted");
  }

  function onKey(e) {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === "Tab") { e.preventDefault(); complete(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (hIndex > 0) input.value = history[--hIndex]; }
    else if (e.key === "ArrowDown") { e.preventDefault(); hIndex = Math.min(history.length, hIndex + 1); input.value = history[hIndex] || ""; }
    else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); COMMANDS.clear(); }
  }

  document.addEventListener("keydown", (e) => {
    if (isOpen || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
    if (e.key === "/" || e.key === "`") { e.preventDefault(); open(); }
  });
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("[data-term-open]")) open(); });

  // Came here with "cd"? Reopen where we left off.
  if (saved.reopen) { open(); persist(); } // persist clears the flag again
})();
