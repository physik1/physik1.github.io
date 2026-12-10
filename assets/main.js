// Lädt jede Simulation erst, wenn sie in die Nähe des sichtbaren Bereichs kommt,
// rendert die Formeln (KaTeX) und steuert das Menü auf kleinen Bildschirmen.

const geladen = new WeakSet();
const beobachter = new IntersectionObserver((eintraege) => {
  for (const e of eintraege) {
    if (!e.isIntersecting || geladen.has(e.target)) continue;
    geladen.add(e.target);
    beobachter.unobserve(e.target);
    laden(e.target);
  }
}, { rootMargin: "400px" });

async function laden(root) {
  const name = root.dataset.sim;
  try {
    const modul = await import(`./sims/${name}.js`);
    modul.default(root);
  } catch (err) {
    console.error(err);
    root.textContent = "Die Simulation konnte nicht geladen werden.";
  }
}

document.querySelectorAll(".sim[data-sim]").forEach((s) => beobachter.observe(s));

const knopf = document.querySelector(".menue-knopf");
const nav = document.querySelector(".kapitelnav");
if (knopf && nav) {
  knopf.addEventListener("click", () => {
    const offen = nav.classList.toggle("offen");
    knopf.setAttribute("aria-expanded", offen);
  });
}

function formeln() {
  if (!window.renderMathInElement) return;
  window.renderMathInElement(document.body, {
    delimiters: [
      { left: "$$", right: "$$", display: true },
      { left: "\\(", right: "\\)", display: false },
    ],
    ignoredClasses: ["sim"],
    throwOnError: false,
  });
}
if (window.renderMathInElement) formeln();
else window.addEventListener("load", formeln);
