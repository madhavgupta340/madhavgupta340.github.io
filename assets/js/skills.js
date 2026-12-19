/*
 * "Tools I've shipped with" on /projects/: clicking a tool shows only the
 * projects that used it ("All" shows everything again). Without JavaScript the
 * list still shows every tool and how many projects used it.
 * Loaded only by projects/index.html.
 */
(() => {
  const root = document.querySelector("[data-skills]");
  if (!root) return;
  const chips = [...root.querySelectorAll("[data-skill]")];
  const cards = [...document.querySelectorAll(".project-card[data-tech]")];
  const status = root.querySelector("[data-skills-status]");

  function pick(skill, label) {
    chips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.skill === skill)));
    let shown = 0;
    cards.forEach((card) => {
      const on = !skill || card.dataset.tech.split(" ").includes(skill);
      card.hidden = !on;
      if (on) shown++;
    });
    status.textContent = skill ? `${shown} project${shown === 1 ? "" : "s"} built with ${label}.` : "";
  }

  chips.forEach((c) => c.addEventListener("click", () => {
    const same = c.getAttribute("aria-pressed") === "true";
    const label = c.firstChild.textContent.trim();
    pick(same ? "" : c.dataset.skill, label);
  }));
})();
