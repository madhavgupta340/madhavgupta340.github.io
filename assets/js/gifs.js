// GIF TVs on /gifs/: each shows a still frame and plays on hover (mouse) or on click, tap or Enter.
// A video loads only when it first plays. With reduced motion, nothing plays on hover.
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var hover = window.matchMedia("(hover: hover) and (pointer: fine)");

  var tvs = document.querySelectorAll("[data-tv]");
  var played = {};
  tvs.forEach(function (tv, i) {
    var video = tv.querySelector("video");
    var label = tv.querySelector("[data-tv-label]");
    var pinned = false; // set by a click: stays on after the mouse leaves

    function set(on) {
      tv.classList.toggle("is-on", on);
      tv.setAttribute("aria-pressed", String(on));
      tv.setAttribute("aria-label", tv.getAttribute("aria-label").replace(/^(Play|Pause) GIF/, on ? "Pause GIF" : "Play GIF"));
      label.textContent = on ? "● On air" : "▶ Play";
      if (on) {
        played[i] = true;
        if (Object.keys(played).length === tvs.length && window.achievements) window.achievements.unlock("channel-surfer");
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        video.pause();
      }
    }

    tv.addEventListener("click", function () {
      pinned = !(pinned && tv.classList.contains("is-on"));
      set(pinned);
    });
    tv.addEventListener("mouseenter", function () {
      if (hover.matches && !reduce.matches) set(true);
    });
    tv.addEventListener("mouseleave", function () {
      if (hover.matches && !pinned) set(false);
    });
  });

  // Stop everything in a background tab.
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) document.querySelectorAll("[data-tv] video").forEach(function (v) { v.pause(); });
  });
})();
