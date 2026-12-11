// Seitenlogik: Simulationen bei Bedarf laden, Formeln setzen, Auswahlfragen
// auswerten, Lernfortschritt speichern (nur lokal im Browser) und anzeigen.

import { Leinwand, beiFarbwechsel } from "./sim.js";

const SPEICHER = "physik1-fortschritt-v1";

function fortschrittLesen() {
  try { return JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch { return {}; }
}
function fortschrittSchreiben(f) {
  try { localStorage.setItem(SPEICHER, JSON.stringify(f)); } catch { /* privat: ignorieren */ }
}

// ---------- Simulationen ----------
const geladen = new WeakSet();
const beobachter = new IntersectionObserver((eintraege) => {
  for (const e of eintraege) {
    if (!e.isIntersecting || geladen.has(e.target)) continue;
    geladen.add(e.target);
    beobachter.unobserve(e.target);
    laden(e.target);
  }
}, { rootMargin: "500px" });

async function laden(root) {
  try {
    await document.fonts.ready;
    const modul = await import(`./sims/${root.dataset.sim}.js`);
    modul.default(root);
  } catch (err) {
    console.error(err);
    root.textContent = "Die Simulation konnte nicht geladen werden.";
  }
}
document.querySelectorAll(".sim[data-sim]").forEach((s) => beobachter.observe(s));

// ---------- Gezeichnete Abbildungen ----------
// Markup: <figure class="abb [rand|breit]" data-abb="k2/sekante" data-verh="0.7"><figcaption>…</figcaption></figure>
const abbBeobachter = new IntersectionObserver((eintraege) => {
  for (const e of eintraege) {
    if (!e.isIntersecting) continue;
    abbBeobachter.unobserve(e.target);
    abbLaden(e.target);
  }
}, { rootMargin: "800px" });
document.querySelectorAll("figure[data-abb]").forEach((f) => {
  const fl = document.createElement("div");
  fl.className = "abb-flaeche";
  fl.style.aspectRatio = String(1 / (+f.dataset.verh || 0.62));
  f.prepend(fl);
  abbBeobachter.observe(f);
});
async function abbLaden(fig) {
  const [modul, name] = fig.dataset.abb.split("/");
  try {
    await document.fonts.ready;
    const z = (await import(`./abb/${modul}.js`)).default[name];
    const fl = fig.querySelector(".abb-flaeche");
    const verh = +fig.dataset.verh || 0.62;
    const lw = new Leinwand(fl, { verhaeltnis: verh, minHoehe: 60, maxHoehe: 2000 });
    fl.style.aspectRatio = "";
    const zeichne = () => { lw.leeren(); z(lw.ctx, lw.w, lw.h); };
    lw.beiGroesse = zeichne;
    zeichne();
    beiFarbwechsel(zeichne);
  } catch (err) { console.error(fig.dataset.abb, err); }
}

// ---------- Menü ----------
const knopf = document.querySelector(".menue-knopf");
const nav = document.querySelector(".kapitelnav");
if (knopf && nav) knopf.addEventListener("click", () => knopf.setAttribute("aria-expanded", nav.classList.toggle("offen")));

// ---------- Auswahlfragen ----------
// Markup: <div class="mc [vorhersage]" data-id="..."><p class="f">…</p>
//   <ul><li data-richtig>…</li><li data-hinweis="…">…</li></ul>
//   <div class="erklaerung">…</div></div>
const BUCHSTABEN = "ABCDEFG";

function nummerIn(box) {
  const k = box.closest(".kontrolle");
  if (!k) return "";
  return " " + ([...k.querySelectorAll(":scope > .mc, :scope > .zahl")].indexOf(box) + 1);
}

function abschnittVon(el) {
  let n = el;
  while (n && n.parentElement && !n.parentElement.matches(".raster, .lesen")) n = n.parentElement;
  for (let s = n; s; s = s.previousElementSibling) if (s.tagName === "H2" && s.id) return s.id;
  return null;
}

function mcEinrichten(box) {
  const id = box.dataset.id;
  const vorhersage = box.classList.contains("vorhersage");
  const optionen = [...box.querySelectorAll(":scope > ul > li")];
  const erklaerung = box.querySelector(":scope > .erklaerung");
  box.dataset.abschnitt = abschnittVon(box) || "";

  const kopf = document.createElement("div");
  kopf.className = "etikett";
  kopf.innerHTML = vorhersage ? "<b>Vorhersage</b><span class=\"status\">zuerst überlegen, dann prüfen</span>" : `<span>${box.dataset.titel || (nummerIn(box) ? "Frage" + nummerIn(box) : "Kontrollfrage")}</span><span class="status">Auswahl</span>`;
  box.prepend(kopf);

  const rueck = document.createElement("div");
  rueck.className = "rueckmeldung";
  box.append(rueck);
  if (erklaerung) erklaerung.remove();

  const buttons = optionen.map((li, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = `<span class="bst">${BUCHSTABEN[i]}</span><span>${li.innerHTML}</span>`;
    li.textContent = "";
    li.append(b);
    b.addEventListener("click", () => waehlen(i));
    return b;
  });

  function waehlen(i, still = false) {
    const ok = optionen[i].hasAttribute("data-richtig");
    box.classList.add("beantwortet");
    optionen.forEach((li, j) => {
      buttons[j].disabled = true;
      if (j === i) li.classList.add(ok ? "richtig" : "falsch");
      if (!ok && !vorhersage && li.hasAttribute("data-richtig")) li.classList.remove("richtig");
      if (vorhersage && li.hasAttribute("data-richtig")) li.classList.add("richtig");
    });
    const hinweis = optionen[i].dataset.hinweis;
    rueck.innerHTML = "";
    const kopfzeile = document.createElement("p");
    if (vorhersage) {
      kopfzeile.innerHTML = ok ? '<span class="urteil ja">Richtig vorhergesagt.</span>' : '<span class="urteil nein">Nicht ganz.</span>' + (hinweis ? " " + hinweis : "");
    } else {
      kopfzeile.innerHTML = ok ? '<span class="urteil ja">Richtig.</span>' : '<span class="urteil nein">Noch nicht.</span>' + (hinweis ? " " + hinweis : " Überlege noch einmal.");
    }
    rueck.append(kopfzeile);
    // Bei Kontrollfragen gibt es die Erklärung erst nach der richtigen Antwort
    if (erklaerung && (ok || vorhersage)) rueck.append(...[...erklaerung.cloneNode(true).childNodes]);
    if (!ok && !vorhersage) {
      const n = document.createElement("button");
      n.type = "button"; n.className = "nochmal"; n.textContent = "Neuer Versuch";
      n.addEventListener("click", zuruecksetzen);
      rueck.append(n);
    }
    formelnSetzen(rueck);
    if (!still && id) {
      const f = fortschrittLesen();
      if (ok || !(id in f)) f[id] = ok;
      fortschrittSchreiben(f);
      fortschrittAnzeigen();
    }
  }
  function zuruecksetzen() {
    box.classList.remove("beantwortet");
    optionen.forEach((li, j) => { li.classList.remove("richtig", "falsch"); buttons[j].disabled = false; });
    rueck.innerHTML = "";
  }
  // Bereits richtig beantwortete Kontrollfragen bleiben gelöst
  const f = fortschrittLesen();
  if (id && f[id] === true && !vorhersage) waehlen(optionen.findIndex((li) => li.hasAttribute("data-richtig")), true);
}
document.querySelectorAll(".mc").forEach(mcEinrichten);

// ---------- Rechenaufgaben mit Zahleingabe ----------
// Markup: <div class="zahl" data-id="..." data-wert="0.44" data-tol="0.03" data-einheit="s" data-hinweis="...">
//   <p class="f">…</p><div class="erklaerung">…</div></div>   (tol = relative Toleranz)
function zahlEinrichten(box) {
  const id = box.dataset.id;
  const soll = +box.dataset.wert, tol = +(box.dataset.tol || 0.02);
  box.dataset.abschnitt = abschnittVon(box) || "";
  const erklaerung = box.querySelector(":scope > .erklaerung");
  if (erklaerung) erklaerung.remove();
  const kopf = document.createElement("div");
  kopf.className = "etikett";
  kopf.innerHTML = `<span>${box.dataset.titel || (nummerIn(box) ? "Frage" + nummerIn(box) : "Rechenaufgabe")}</span><span class="status">Zahl eingeben</span>`;
  box.prepend(kopf);
  const form = document.createElement("form");
  form.className = "eingabe";
  form.innerHTML = `<input type="text" inputmode="decimal" autocomplete="off" aria-label="Ergebnis" placeholder="Ergebnis">`
    + (box.dataset.einheit ? `<span class="einheit">${box.dataset.einheit}</span>` : "")
    + `<button type="submit" class="knopf primaer">Prüfen</button><button type="button" class="knopf zeigen">Lösung zeigen</button>`;
  box.append(form);
  const rueck = document.createElement("div");
  rueck.className = "rueckmeldung";
  box.append(rueck);
  const inp = form.querySelector("input");
  function auswerten(wert, still = false, gezeigt = false) {
    const ok = !gezeigt && isFinite(wert) && Math.abs(wert - soll) <= Math.abs(soll) * tol + 1e-12;
    box.classList.add("beantwortet");
    box.classList.toggle("ok", ok);
    rueck.innerHTML = "";
    const p = document.createElement("p");
    if (gezeigt) p.innerHTML = `<span class="urteil">Lösung:</span> ${String(soll).replace("-", "−")}${box.dataset.einheit ? " " + box.dataset.einheit : ""}`;
    else if (ok) p.innerHTML = '<span class="urteil ja">Richtig.</span>';
    else {
      const richtung = wert > soll ? "zu gross" : "zu klein";
      p.innerHTML = `<span class="urteil nein">Noch nicht.</span> Dein Ergebnis ist ${isFinite(wert) ? richtung : "keine Zahl"}.` + (box.dataset.hinweis ? " " + box.dataset.hinweis : "");
    }
    rueck.append(p);
    if (erklaerung && (ok || gezeigt)) rueck.append(...[...erklaerung.cloneNode(true).childNodes]);
    formelnSetzen(rueck);
    if (ok) inp.disabled = true;
    if (!still && id && ok) { const f = fortschrittLesen(); f[id] = true; fortschrittSchreiben(f); fortschrittAnzeigen(); }
  }
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const t = inp.value.trim().replace(/\s/g, "").replace(",", ".").replace("−", "-").replace(/·10\^?/, "e").replace(/\*10\^/, "e");
    auswerten(parseFloat(t));
  });
  form.querySelector(".zeigen").addEventListener("click", () => auswerten(NaN, false, true));
  if (id && fortschrittLesen()[id] === true) { inp.value = String(soll); auswerten(soll, true); }
}
document.querySelectorAll(".zahl").forEach(zahlEinrichten);

// ---------- Fortschritt ----------
function fortschrittAnzeigen() {
  const f = fortschrittLesen();
  const proAbschnitt = {};
  document.querySelectorAll(".mc:not(.vorhersage), .zahl").forEach((m) => {
    const a = m.dataset.abschnitt; if (!a) return;
    proAbschnitt[a] ??= { n: 0, ok: 0 };
    proAbschnitt[a].n++;
    if (f[m.dataset.id] === true) proAbschnitt[a].ok++;
  });
  document.querySelectorAll("[data-ziel]").forEach((li) => {
    const p = proAbschnitt[li.dataset.ziel];
    li.classList.toggle("erledigt", !!p && p.ok === p.n);
  });
  // Startseite: Anteil gelöster Kontrollfragen pro Kapitel
  document.querySelectorAll("[data-kapitel-fragen]").forEach((el) => {
    const ids = el.dataset.kapitelFragen.split(" ").filter(Boolean);
    const ok = ids.filter((i) => f[i] === true).length;
    const anteil = ids.length ? ok / ids.length : 0;
    const balken = el.querySelector(".fb i"), text = el.querySelector(".ft");
    if (balken) balken.style.width = (anteil * 100).toFixed(1) + "%";
    if (text) text.textContent = ok ? `${ok} von ${ids.length} gelöst` : "Noch nicht begonnen";
    el.classList.toggle("fertig", ids.length > 0 && ok === ids.length);
  });
}
fortschrittAnzeigen();

// ---------- Aktiver Abschnitt in der Seitenleiste ----------
const leiste = document.querySelectorAll(".seitenleiste a");
if (leiste.length) {
  const ueberschriften = [...document.querySelectorAll("main h2[id]")];
  const aktualisieren = () => {
    let aktiv = ueberschriften[0];
    for (const h of ueberschriften) if (h.getBoundingClientRect().top < 140) aktiv = h;
    leiste.forEach((a) => a.classList.toggle("aktiv", aktiv && a.getAttribute("href") === "#" + aktiv.id));
    const ab = document.querySelector(".lk-ab"), a = document.querySelector(".seitenleiste a.aktiv");
    if (ab && a) ab.textContent = a.querySelector(".nr").textContent + "  " + a.querySelector(".nr + span").textContent;
  };
  addEventListener("scroll", aktualisieren, { passive: true });
  aktualisieren();
}

// ---------- Einklappbares Inhaltsverzeichnis ----------
{
  const lk = document.querySelector(".leiste-knopf"), nav = document.querySelector(".seitenleiste"), schleier = document.querySelector(".leiste-schleier");
  if (lk && nav) {
    const setzen = (offen) => {
      document.documentElement.classList.toggle("leiste-offen", offen);
      lk.setAttribute("aria-expanded", offen);
      if (schleier) schleier.hidden = !offen;
      if (offen) nav.querySelector("a.aktiv, a")?.focus({ preventScroll: true });
    };
    lk.addEventListener("click", () => setzen(!document.documentElement.classList.contains("leiste-offen")));
    nav.querySelector(".leiste-zu")?.addEventListener("click", () => { setzen(false); lk.focus(); });
    schleier?.addEventListener("click", () => setzen(false));
    nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setzen(false)));
    addEventListener("keydown", (e) => { if (e.key === "Escape" && document.documentElement.classList.contains("leiste-offen")) { setzen(false); lk.focus(); } });
  }
}

// ---------- Formeln ----------
function formelnSetzen(el) {
  if (!window.renderMathInElement) return;
  window.renderMathInElement(el, {
    delimiters: [{ left: "$$", right: "$$", display: true }, { left: "\\(", right: "\\)", display: false }],
    ignoredClasses: ["sim"],
    throwOnError: false,
  });
}
if (window.renderMathInElement) formelnSetzen(document.body);
else addEventListener("load", () => formelnSetzen(document.body));

// Randspalte: Notizen und kleine Abbildungen auf breiten Bildschirmen auf die Höhe des
// zugehörigen Absatzes heben, statt sie erst nach dem Absatz beginnen zu lassen.
// In schmalen Ansichten bleibt die ursprüngliche Reihenfolge erhalten.
const RAND = ".lesen > .merke, .lesen > .gueltig, .lesen > .randnotiz, .lesen > .abb.rand";
const breitRand = matchMedia("(min-width: 1320px)");
const randElemente = [...document.querySelectorAll(RAND)].map((el) => {
  const marke = document.createComment("rand");
  el.before(marke);
  return { el, marke };
});
const schlicht = (n) => [...n.classList].every((k) => k === "einblenden" || k === "da");
const hebbar = (n) => n && ((n.tagName === "P" && schlicht(n)) || (n.tagName === "DIV" && n.classList.contains("formel")) || n.tagName === "UL" || n.tagName === "OL");
function randAusrichten() {
  for (const { el, marke } of randElemente) marke.after(el);
  if (!breitRand.matches) return;
  for (const { el, marke } of randElemente) {
    const hoehe = el.offsetHeight;
    let ziel = null, summe = 0, n = marke.previousElementSibling, schritte = 0;
    // höchstens drei Absätze nach oben, nie über eine Überschrift oder ein anderes Randelement
    while (hebbar(n) && schritte < 3 && summe < hoehe - 60) {
      summe += n.offsetHeight; ziel = n; n = n.previousElementSibling; schritte++;
    }
    if (!ziel) { const p = marke.previousElementSibling; if (hebbar(p)) ziel = p; }
    if (ziel) ziel.before(el);
  }
}
if (randElemente.length) {
  document.fonts.ready.then(randAusrichten);
  breitRand.addEventListener("change", randAusrichten);
  let warte;
  addEventListener("resize", () => { clearTimeout(warte); warte = setTimeout(randAusrichten, 200); });
}

// ---------- Kartenreihe auf der Startseite ----------
document.querySelectorAll(".reihe, .ki-reihe").forEach((reihe) => {
  const liste = reihe.querySelector("ol");
  const pfeile = reihe.nextElementSibling;
  if (!liste || !pfeile) return;
  const knoepfe = pfeile.querySelectorAll(".rp");
  const schritt = () => (liste.querySelector("li")?.getBoundingClientRect().width || 400) + 20;
  const aktualisieren = () => {
    knoepfe[0].disabled = liste.scrollLeft < 4;
    knoepfe[1].disabled = liste.scrollLeft + liste.clientWidth > liste.scrollWidth - 4;
  };
  knoepfe.forEach((k) => k.addEventListener("click", () => liste.scrollBy({ left: +k.dataset.richtung * schritt(), behavior: "smooth" })));
  liste.addEventListener("scroll", aktualisieren, { passive: true });
  addEventListener("resize", aktualisieren);
  aktualisieren();
});

// ---------- Vertiefungen im Overlay ----------
document.querySelectorAll(".ki-karte, .gz-knopf").forEach((karte) => {
  const dlg = document.getElementById(karte.dataset.dialog);
  if (!dlg || !dlg.showModal) return;
  const schliessen = () => {
    if (!dlg.open || dlg.classList.contains("schliesst")) return;
    dlg.classList.add("schliesst");
    const fertig = () => { dlg.classList.remove("schliesst"); dlg.close(); };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) fertig();
    else dlg.addEventListener("animationend", fertig, { once: true });
  };
  karte.addEventListener("click", () => { dlg.showModal(); document.documentElement.classList.add("overlay-offen"); });
  dlg.addEventListener("close", () => { document.documentElement.classList.remove("overlay-offen"); karte.focus({ preventScroll: true }); });
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); schliessen(); });
  dlg.querySelector(".ki-zu")?.addEventListener("click", schliessen);
  dlg.addEventListener("click", (e) => { if (e.target === dlg) schliessen(); });
});

// ---------- Einblenden beim Scrollen ----------
if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
  document.documentElement.classList.add("anim");
  const ziele = document.querySelectorAll([
    ".lesen > h2", ".lesen > h3", ".lesen > p", ".lesen > ul", ".lesen > ol", ".lesen > .formel", ".lesen > .kern",
    ".lesen > .merke", ".lesen > .gueltig", ".lesen > .randnotiz", ".lesen > .frage", ".lesen > figure",
    ".lesen > .sim", ".lesen > .kontrolle", ".lesen > .uebung", ".lesen > details", ".lesen > .tabrahmen",
    ".lesen > .katex-display", ".lesen > .gz", ".kapitelkopf > *", ".ki-titel", ".ki", ".kkarte", ".einstieg > *", ".startseite > h2", ".startseite > p",
  ].join(","));
  const io = new IntersectionObserver((eintraege) => {
    for (const e of eintraege) if (e.isIntersecting) { e.target.classList.add("da2"); io.unobserve(e.target); }
  }, { rootMargin: "0px 0px -6% 0px" });
  ziele.forEach((el) => {
    if (el.matches(".ki, .kkarte, .einstieg > *, .kapitelkopf > *")) {
      const i = [...el.parentElement.children].indexOf(el);
      el.style.transitionDelay = Math.min(i, 6) * 80 + "ms";
    }
    el.classList.add("auf");
    io.observe(el);
  });
}
