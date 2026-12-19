/*
 * "Reply in GIF" on the Contact page: pick one of the GIFs (or paste any GIPHY
 * link), add a short note, and it opens the visitor's own mail app with the
 * message ready. Nothing is sent or stored by the site itself.
 * Loaded only by contact.md.
 */
(() => {
  const root = document.querySelector("[data-gif-reply]");
  if (!root) return;
  let data = {};
  try { data = JSON.parse(document.getElementById("site-data").textContent); } catch (e) { return; }
  const email = (data.author || {}).email;
  const form = root.querySelector("form");
  const note = root.querySelector("[data-gr-note]");
  const paste = root.querySelector("[data-gr-paste]");
  const pasteMsg = root.querySelector("[data-gr-paste-msg]");
  const copyBtn = root.querySelector("[data-gr-copy]");
  const status = root.querySelector("[data-gr-status]");
  const choices = [...root.querySelectorAll("input[name=gif]")];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // GIPHY page, media or short links → GIF id.
  function giphyId(url) {
    const m = String(url).trim().match(/^https?:\/\/(?:www\.|media\d?\.|i\.)?giphy\.com\/(?:gifs\/(?:[\w-]*-)?|media\/(?:v1\.[^/]+\/)?|embed\/)([A-Za-z0-9]{6,})/i);
    return m ? m[1] : null;
  }

  function pickedId() {
    const pasted = paste.value.trim();
    if (pasted) return giphyId(pasted);
    const c = choices.find((x) => x.checked);
    return c ? c.value : null;
  }
  const link = (id) => `https://giphy.com/gifs/${id}`;

  // Selected GIF plays; others show their still frame.
  function syncPlaying() {
    choices.forEach((c) => {
      const v = c.closest("label").querySelector("video");
      if (c.checked && !paste.value.trim() && !reduce) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
      else v.pause();
    });
  }
  choices.forEach((c) => c.addEventListener("change", () => { paste.value = ""; pasteMsg.textContent = ""; syncPlaying(); }));

  paste.addEventListener("input", () => {
    const v = paste.value.trim();
    if (!v) { pasteMsg.textContent = ""; syncPlaying(); return; }
    pasteMsg.textContent = giphyId(v) ? "Got it: using your GIF." : "That doesn’t look like a GIPHY link yet.";
    syncPlaying();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = pickedId();
    if (!id) { status.textContent = "Pick a GIF first (or paste a GIPHY link)."; return; }
    const text = note.value.trim();
    const body = (text ? text + "\n\n" : "") + link(id) + "\n\n(sent from the GIF reply on your website)";
    const href = `mailto:${email}?subject=${encodeURIComponent("A GIF for you")}&body=${encodeURIComponent(body)}`;
    status.textContent = "Opening your mail app with the GIF ready to send…";
    if (window.achievements) window.achievements.unlock("gif-reply");
    location.href = href;
  });

  copyBtn.addEventListener("click", async () => {
    const id = pickedId();
    if (!id) { status.textContent = "Pick a GIF first (or paste a GIPHY link)."; return; }
    try {
      await navigator.clipboard.writeText(link(id));
      status.textContent = "GIF link copied. Paste it wherever you like.";
    } catch (e) {
      status.textContent = `Copy this link: ${link(id)}`;
    }
  });

  syncPlaying();
})();
