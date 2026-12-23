// Seitenlogik: Simulationen bei Bedarf laden, Formeln setzen, Auswahlfragen
// auswerten, Lernfortschritt speichern (nur lokal im Browser) und anzeigen.

import { Leinwand, beiFarbwechsel } from "./sim.js";

const SPEICHER = "physik1-fortschritt-v1";

function fortschrittLesen() {
  try { return JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch { return {}; }
}
function fortschrittSchreiben(f) {
  try { localStorage.setItem(SPEICHER, JSON.stringify(f)); } catch { /* privat: ignorieren */ }
  dispatchEvent(new Event("p1-fortschritt-geaendert")); // konto.js gleicht mit dem Konto ab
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
// Kapitel-Menü im Kopf (Desktop): Klick öffnet, Klick daneben oder Esc schliesst
{
  const kk = document.querySelector(".nav-kap-knopf"), kap = kk?.parentElement;
  const zu = () => { kap?.classList.remove("offen"); kk?.setAttribute("aria-expanded", "false"); document.documentElement.classList.remove("kap-offen"); };
  kk?.addEventListener("click", (e) => { e.stopPropagation(); const auf = kap.classList.toggle("offen"); kk.setAttribute("aria-expanded", auf); document.documentElement.classList.toggle("kap-offen", auf); });
  document.addEventListener("click", (e) => { if (kap && !kap.contains(e.target)) zu(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && kap?.classList.contains("offen")) { zu(); kk.focus(); } });
}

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
addEventListener("p1-fortschritt-geladen", fortschrittAnzeigen);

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
const breitRand = matchMedia("(min-width: 1400px)");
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
    pfeile.classList.toggle("unnoetig", liste.scrollWidth <= liste.clientWidth + 4);
    knoepfe[0].disabled = liste.scrollLeft < 4;
    knoepfe[1].disabled = liste.scrollLeft + liste.clientWidth > liste.scrollWidth - 4;
  };
  knoepfe.forEach((k) => k.addEventListener("click", () => liste.scrollBy({ left: +k.dataset.richtung * schritt(), behavior: "smooth" })));
  liste.addEventListener("scroll", aktualisieren, { passive: true });
  addEventListener("resize", aktualisieren);
  if ("ResizeObserver" in window) new ResizeObserver(aktualisieren).observe(liste);
  aktualisieren();
});

// ---------- Waagrechte Reihen: senkrechtes Scrollen nie abfangen ----------
// Trackpads liefern bei einer senkrechten Geste oft eine kleine waagrechte Komponente;
// der Browser bindet die Geste dann an die Kartenreihe, und die Seite bleibt stehen.
// Pro Geste wird die Achse einmal bestimmt: senkrecht → Seite scrollt, waagrecht → Reihe.
document.querySelectorAll(".inhalt.karten, .ki-liste, .gk-liste, .kf-liste").forEach((liste) => {
  let achse = null, zuletzt = 0;
  liste.addEventListener("wheel", (e) => {
    if (e.ctrlKey) return; // Zoomgeste
    const jetzt = performance.now();
    if (jetzt - zuletzt > 180) achse = null; // neue Geste
    zuletzt = jetzt;
    const dx = Math.abs(e.deltaX), dy = Math.abs(e.deltaY);
    if (achse === null && (dx || dy)) achse = e.shiftKey || dx > dy * 1.2 ? "x" : "y";
    if (achse !== "y" || e.shiftKey) return;
    e.preventDefault();
    const f = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    scrollBy({ top: e.deltaY * f, behavior: "instant" });
  }, { passive: false });
});

// ---------- Vertiefungen im Overlay ----------
document.querySelectorAll(".ki-karte, .gz-knopf, .fs-herl, .rm-oeffnen, .sk-rm-oeffnen, .konto-oeffnen, .einst-oeffnen, .fo-neu-knopf, .fo-regeln-knopf").forEach((karte) => {
  const dlg = document.getElementById(karte.dataset.dialog);
  if (!dlg || !dlg.showModal) return;
  const schliessen = () => {
    if (!dlg.open || dlg.classList.contains("schliesst")) return;
    dlg.classList.add("schliesst");
    const fertig = () => { dlg.classList.remove("schliesst"); dlg.close(); };
    if (document.documentElement.hasAttribute("data-ruhig")) fertig();
    else dlg.addEventListener("animationend", fertig, { once: true });
  };
  karte.addEventListener("click", () => {
    // Rückmeldeknöpfe: zuerst die Stelle markieren lassen (assets/markieren.js), dann das Formular
    if (karte.matches(".rm-oeffnen, .sk-rm-oeffnen") && window.p1Markieren?.knopf(karte)) return;
    if (dlg.id === "rueckmeldung" && window.p1Rm) return window.p1Rm.oeffnen();
    if (dlg.id === "rueckmeldung-skript" && window.p1SkriptRm) return window.p1SkriptRm.oeffnen();
    dlg.showModal(); document.documentElement.classList.add("overlay-offen");
  });
  dlg.addEventListener("close", () => { document.documentElement.classList.remove("overlay-offen"); karte.focus({ preventScroll: true }); });
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); schliessen(); });
  dlg.querySelector(".ki-zu")?.addEventListener("click", schliessen);
  dlg.addEventListener("click", (e) => { if (e.target === dlg) schliessen(); });
});

// ---------- Einblenden beim Scrollen ----------
if (!document.documentElement.hasAttribute("data-ruhig") && "IntersectionObserver" in window) {
  document.documentElement.classList.add("anim");
  const ziele = document.querySelectorAll([
    ".lesen > h2", ".lesen > h3", ".lesen > p", ".lesen > ul", ".lesen > ol", ".lesen > .formel", ".lesen > .kern",
    ".lesen > .merke", ".lesen > .gueltig", ".lesen > .randnotiz", ".lesen > .frage", ".lesen > figure",
    ".lesen > .sim", ".lesen > .kontrolle", ".lesen > .uebung", ".lesen > details", ".lesen > .tabrahmen",
    ".lesen > .katex-display", ".lesen > .gz", ".kapitelkopf > *", ".ki-titel", ".ki", ".kkarte", ".einstieg > *", ".startseite > h2", ".startseite > p",
    ".startseite section > h2", ".kennzahlen li", ".schau-text > *", ".schau-bild", ".gk", ".fk-raster > li", ".pr-raster > li", ".gesamtstand", ".hinweise > div", ".held-bahn", ".fs-gruppe", ".kf-liste li", ".fs-kerne > h2",
  ].join(","));
  const io = new IntersectionObserver((eintraege) => {
    for (const e of eintraege) if (e.isIntersecting) { e.target.classList.add("da2"); io.unobserve(e.target); }
  }, { rootMargin: "0px 0px -6% 0px" });
  ziele.forEach((el) => {
    if (el.matches(".ki, .kkarte, .einstieg > *, .kapitelkopf > *, .kennzahlen li, .gk, .fk-raster > li, .pr-raster > li")) {
      const i = [...el.parentElement.children].indexOf(el);
      el.style.transitionDelay = (el.matches(".fk-raster > li") ? (i % 3) * 90 : Math.min(i, 6) * 80) + "ms";
    }
    el.classList.add("auf");
    io.observe(el);
  });
}


// ---------- Startseite: Bewegung ----------
const ruhig = document.documentElement.hasAttribute("data-ruhig");
const farbe = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

function leinwand(cv) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const r = cv.getBoundingClientRect();
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [c, r.width, r.height];
}
function sichtbarSchleife(el, zeichne) {
  let laeuft = false, t0 = performance.now();
  const schritt = (t) => { if (!laeuft) return; zeichne((t - t0) / 1000 * 0.4); requestAnimationFrame(schritt); };
  new IntersectionObserver(([e]) => {
    const vorher = laeuft; laeuft = e.isIntersecting && !ruhig;
    if (laeuft && !vorher) requestAnimationFrame(schritt);
    if (ruhig) zeichne(2.2);
  }).observe(el);
}

// Keplerbahn im Kopf der Startseite (Keplergleichung M = E - e sin E)
{
  const cv = document.querySelector(".held-bahn canvas");
  if (cv) {
    const e = 0.6, T = 9;
    let c, w, h;
    const groesse = () => { [c, w, h] = leinwand(cv); };
    groesse(); addEventListener("resize", groesse);
    const lage = (t) => {
      const M = 2 * Math.PI * ((t / T) % 1);
      let E = M; for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      return [Math.cos(E) - e, Math.sqrt(1 - e * e) * Math.sin(E), E];
    };
    sichtbarSchleife(cv, (t) => {
      const a = Math.min(w * 0.4, (h * 0.44) / Math.sqrt(1 - e * e)), b = a * Math.sqrt(1 - e * e);
      const cx = w / 2, cy = h / 2, fx = cx + a * e;
      const X = (x) => fx + a * x, Y = (y) => cy - a * y;
      const sx = fx, sy = cy;
      c.clearRect(0, 0, w, h);
      const text = farbe("--text"), akz = farbe("--akzent"), grau = farbe("--text-3"), vf = farbe("--v");
      // Sektoren gleicher Zeit
      for (let k = 0; k < 6; k++) {
        const ta = (k / 6) * T, tb = ta + T / 12;
        c.beginPath(); c.moveTo(sx, sy);
        for (let s = 0; s <= 24; s++) { const [x, y] = lage(ta + (tb - ta) * s / 24); c.lineTo(X(x), Y(y)); }
        c.closePath(); c.fillStyle = akz; c.globalAlpha = 0.07; c.fill(); c.globalAlpha = 1;
      }
      c.beginPath(); c.ellipse(cx, cy, a, b, 0, 0, 2 * Math.PI);
      c.strokeStyle = text; c.globalAlpha = 0.85; c.lineWidth = 1.4; c.stroke(); c.globalAlpha = 1;
      // Fahrstrahl und Planet
      const [x, y] = lage(t), px = X(x), py = Y(y);
      const [x2, y2] = lage(t + 0.02), vx = (X(x2) - px) / 0.02, vy = (Y(y2) - py) / 0.02;
      c.beginPath(); c.moveTo(sx, sy); c.lineTo(px, py); c.strokeStyle = grau; c.lineWidth = 1; c.setLineDash([3, 4]); c.stroke(); c.setLineDash([]);
      const k = 0.22, ex = px + vx * k, ey = py + vy * k, ang = Math.atan2(vy, vx);
      c.beginPath(); c.moveTo(px, py); c.lineTo(ex, ey); c.strokeStyle = vf; c.lineWidth = 2.2; c.lineCap = "round"; c.stroke();
      c.beginPath(); c.moveTo(ex + 7 * Math.cos(ang), ey + 7 * Math.sin(ang));
      c.lineTo(ex + 7 * Math.cos(ang + 2.5), ey + 7 * Math.sin(ang + 2.5)); c.lineTo(ex + 7 * Math.cos(ang - 2.5), ey + 7 * Math.sin(ang - 2.5));
      c.closePath(); c.fillStyle = vf; c.fill();
      c.beginPath(); c.arc(sx, sy, 9, 0, 2 * Math.PI); c.fillStyle = text; c.fill();
      c.beginPath(); c.arc(px, py, 7, 0, 2 * Math.PI); c.fillStyle = akz; c.fill();
      c.lineWidth = 2.5; c.strokeStyle = farbe("--papier"); c.stroke();
      c.font = "500 13px Inter Variable, Inter, system-ui, sans-serif"; c.fillStyle = vf; c.fillText("v", ex + 8, ey - 6);
    });
  }
}

// Wurfbahnen im Lernweg
{
  const cv = document.querySelector(".lw-wurf");
  if (cv) {
    let c, w, h; const groesse = () => { [c, w, h] = leinwand(cv); }; groesse(); addEventListener("resize", groesse);
    const winkel = [15, 30, 45, 60, 75];
    sichtbarSchleife(cv, (t) => {
      c.clearRect(0, 0, w, h);
      const g = 9.81, v0 = 20, xmax = v0 * v0 / g, m = 18, s = (w - 2 * m) / xmax, boden = h - 26;
      c.strokeStyle = farbe("--linie-2") || "#d2d2d7"; c.lineWidth = 1; c.beginPath(); c.moveTo(m, boden); c.lineTo(w - m, boden); c.stroke();
      const zyklus = 4.2, u = (t % zyklus) / 3.2;
      winkel.forEach((wg, i) => {
        const al = wg * Math.PI / 180, tl = 2 * v0 * Math.sin(al) / g, tt = Math.min(u, 1) * tl;
        c.beginPath();
        for (let k = 0; k <= 60; k++) { const tk = tt * k / 60; const x = v0 * Math.cos(al) * tk, y = v0 * Math.sin(al) * tk - g * tk * tk / 2; const X = m + x * s, Y = boden - y * s; k ? c.lineTo(X, Y) : c.moveTo(X, Y); }
        const hervor = wg === 45;
        c.strokeStyle = hervor ? farbe("--akzent") : farbe("--text-3"); c.lineWidth = hervor ? 2.6 : 1.4; c.stroke();
        const x = v0 * Math.cos(al) * tt, y = v0 * Math.sin(al) * tt - g * tt * tt / 2;
        c.beginPath(); c.arc(m + x * s, boden - y * s, hervor ? 5 : 3.5, 0, 2 * Math.PI); c.fillStyle = hervor ? farbe("--akzent") : farbe("--text-2"); c.fill();
        if (u >= 1) { c.font = "500 12px Inter Variable, Inter, system-ui, sans-serif"; c.fillStyle = hervor ? farbe("--akzent") : farbe("--text-3");
          const xe = v0 * v0 * Math.sin(2 * al) / g; c.fillText(wg + "°", m + xe * s - 10, boden + 18 - (i % 2 ? 0 : 0)); }
      });
    });
  }
}

// Lernweg: Tafel wechselt mit dem Schritt, der gerade in der Mitte steht
{
  const schritte = document.querySelectorAll(".lw-schritte > li");
  const tafeln = document.querySelectorAll(".lw-tafel");
  if (schritte.length) {
    const setzen = (n) => {
      tafeln.forEach((t) => t.classList.toggle("aktiv", t.dataset.schritt === n));
      schritte.forEach((s) => s.classList.toggle("aktiv", s.dataset.schritt === n));
    };
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setzen(e.target.dataset.schritt); },
      { rootMargin: "-45% 0px -45% 0px" });
    schritte.forEach((s) => io.observe(s));
    setzen("1");
  }
}

// Kennzahlen zählen hoch
{
  const zahlen = document.querySelectorAll("[data-zahl]");
  if (zahlen.length && !ruhig && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const ziel = +e.target.dataset.zahl, t0 = performance.now(), dauer = 1400;
        const lauf = (t) => {
          const u = Math.min((t - t0) / dauer, 1), f = 1 - Math.pow(1 - u, 4);
          e.target.textContent = Math.round(ziel * f);
          if (u < 1) requestAnimationFrame(lauf);
        };
        e.target.textContent = "0"; requestAnimationFrame(lauf);
      }
    }, { threshold: 0.6 });
    zahlen.forEach((z) => io.observe(z));
  }
}

// Kopf der Startseite: Bahn wächst beim Scrollen leicht an, Text tritt zurück
{
  const bahn = document.querySelector(".held-bahn"), kopf = document.querySelector(".einstieg");
  if (bahn && kopf && !ruhig) {
    let wartet = false;
    const neu = () => {
      wartet = false;
      const u = Math.min(Math.max(scrollY / (innerHeight * 0.9), 0), 1);
      kopf.style.transform = `translateY(${u * -40}px)`; kopf.style.opacity = String(1 - u * 0.75);
      bahn.style.setProperty("--zoom", String(0.94 + 0.06 * Math.min(scrollY / (innerHeight * 0.5), 1)));
    };
    addEventListener("scroll", () => { if (!wartet) { wartet = true; requestAnimationFrame(neu); } }, { passive: true });
    neu();
  }
}

// ---------- Schaufenster: kleine Live-Szenen ----------
const SZENEN = {
  // Newtons Kanone: Abschuss von einem Berg mit wachsender Geschwindigkeit, Gravitation ~ 1/r²
  kanone(c, w, h) {
    const R = Math.min(w, h) * 0.25, cx = w / 2, cy = h / 2 - R * 0.35, GM = 1;
    const faelle = [0.72, 0.84, 0.92, 1.0, 1.1].map((f) => f / Math.sqrt(1.3)); // v in Einheiten von sqrt(GM/r0)
    const bahnen = faelle.map((f) => {
      let x = 0, y = 1.3, vx = f, vy = 0; const pts = [[x, y]]; const dt = 0.004;
      for (let k = 0; k < 6000; k++) {
        let r = Math.hypot(x, y), ax = -GM * x / r ** 3, ay = -GM * y / r ** 3;
        vx += ax * dt / 2; vy += ay * dt / 2; x += vx * dt; y += vy * dt;
        r = Math.hypot(x, y); ax = -GM * x / r ** 3; ay = -GM * y / r ** 3; vx += ax * dt / 2; vy += ay * dt / 2;
        if (k % 4 === 0) pts.push([x, y]);
        if (r < 1) break;
        if (k > 400 && Math.hypot(x, y - 1.3) < 0.01) break;
      }
      return pts;
    });
    return (t) => {
      c.clearRect(0, 0, w, h);
      const text = farbe("--text"), grau = farbe("--text-3"), akz = farbe("--akzent");
      c.beginPath(); c.arc(cx, cy, R, 0, 2 * Math.PI); c.fillStyle = farbe("--flaeche-2"); c.fill();
      c.beginPath(); c.moveTo(cx - 9, cy - R + 2); c.lineTo(cx, cy - R * 1.3); c.lineTo(cx + 9, cy - R + 2); c.fillStyle = grau; c.fill();
      const dauer = 2.6, n = Math.floor(t / dauer) % (bahnen.length + 1), u = (t % dauer) / dauer;
      bahnen.forEach((pts, i) => {
        if (i > n) return;
        const bis = i < n ? pts.length : Math.max(2, Math.floor(pts.length * Math.min(u * 1.15, 1)));
        c.beginPath(); pts.slice(0, bis).forEach(([x, y], k) => { const X = cx + x * R, Y = cy - y * R; k ? c.lineTo(X, Y) : c.moveTo(X, Y); });
        const kreis = i === 3; c.strokeStyle = kreis ? akz : grau; c.lineWidth = kreis ? 2.4 : 1.3; c.stroke();
        if (i === n) { const [x, y] = pts[bis - 1]; c.beginPath(); c.arc(cx + x * R, cy - y * R, 4.5, 0, 2 * Math.PI); c.fillStyle = kreis ? akz : text; c.fill(); }
      });
      c.font = "600 13px Inter Variable, Inter, system-ui, sans-serif"; c.fillStyle = akz; c.textAlign = "left";
      if (n >= 3) c.fillText("Kreisbahn: v = √(GM/r)", cx + R * 0.72, cy - R * 1.22);
    };
  },
  // Resonanzkurve, der Antrieb fährt langsam über die Eigenfrequenz
  resonanz(c, w, h) {
    const xi = 0.1, A = (eta) => 1 / Math.sqrt((1 - eta * eta) ** 2 + 4 * xi * xi * eta * eta);
    let alt = null, phase = 0; // Phase aufintegrieren: sonst wächst die scheinbare Frequenz mit t
    return (t) => {
      c.clearRect(0, 0, w, h);
      const m = 30, gx = m + 70, gw = w - gx - m, gy = h - 40, gh = h - 80, amax = 5.4;
      const X = (eta) => gx + (eta / 2) * gw, Y = (a) => gy - (a / amax) * gh;
      c.strokeStyle = farbe("--linie-2"); c.lineWidth = 1; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + gw, gy); c.moveTo(gx, gy); c.lineTo(gx, gy - gh); c.stroke();
      c.beginPath(); for (let k = 0; k <= 300; k++) { const e = 2 * k / 300; k ? c.lineTo(X(e), Y(A(e))) : c.moveTo(X(e), Y(A(e))); }
      c.strokeStyle = farbe("--text"); c.lineWidth = 1.6; c.stroke();
      const eta = 1 + 0.85 * Math.sin(t * 0.3), a = A(eta);
      const dt = alt === null ? 0 : Math.min(Math.max(t - alt, 0), 0.1); alt = t;
      phase += 2 * Math.PI * 1.1 * eta * dt;
      c.setLineDash([3, 4]); c.strokeStyle = farbe("--text-3"); c.beginPath(); c.moveTo(X(eta), gy); c.lineTo(X(eta), Y(a)); c.stroke(); c.setLineDash([]);
      c.beginPath(); c.arc(X(eta), Y(a), 6, 0, 2 * Math.PI); c.fillStyle = farbe("--akzent"); c.fill();
      // schwingender Körper links, Auslenkung proportional zur Amplitude
      const bx = m + 22, y0 = gy - gh / 2, aus = (a / amax) * gh * 0.48 * Math.cos(phase);
      c.strokeStyle = farbe("--text-3"); c.lineWidth = 1.2; c.beginPath(); c.moveTo(bx, gy - gh); c.lineTo(bx, y0 + aus - 12); c.stroke();
      c.fillStyle = farbe("--ort"); c.fillRect(bx - 14, y0 + aus - 12, 28, 24);
      c.font = "500 12.5px Inter Variable, Inter, system-ui, sans-serif"; c.fillStyle = farbe("--text-3"); c.textAlign = "center";
      c.fillText("Ω/ω₀", gx + gw - 18, gy + 22); c.fillText("1", X(1), gy + 22); c.textAlign = "left"; c.fillText("Amplitude", gx + 8, gy - gh + 4);
    };
  },
  // Zwei gekoppelte Pendel: Schwebung der Energie
  pendel(c, w, h) {
    const w1 = 2 * Math.PI * 0.75, w2 = w1 * 1.1, phi0 = 0.32;
    return (t) => {
      c.clearRect(0, 0, w, h);
      const L = h * 0.62, top = h * 0.12, d = Math.min(w * 0.32, 170), ax1 = w / 2 - d / 2, ax2 = w / 2 + d / 2;
      const p1 = phi0 * Math.cos((w2 - w1) / 2 * t) * Math.cos((w1 + w2) / 2 * t);
      const p2 = phi0 * Math.sin((w2 - w1) / 2 * t) * Math.sin((w1 + w2) / 2 * t);
      c.strokeStyle = farbe("--text"); c.lineWidth = 2; c.beginPath(); c.moveTo(ax1 - 60, top); c.lineTo(ax2 + 60, top); c.stroke();
      const k1 = [ax1 + L * Math.sin(p1), top + L * Math.cos(p1)], k2 = [ax2 + L * Math.sin(p2), top + L * Math.cos(p2)];
      const s1 = [ax1 + L * 0.55 * Math.sin(p1), top + L * 0.55 * Math.cos(p1)], s2 = [ax2 + L * 0.55 * Math.sin(p2), top + L * 0.55 * Math.cos(p2)];
      // Feder als Zickzack
      c.beginPath(); c.moveTo(...s1); const n = 12;
      for (let k = 1; k < n; k++) { const u = k / n, x = s1[0] + (s2[0] - s1[0]) * u, y = s1[1] + (s2[1] - s1[1]) * u; c.lineTo(x, y + (k % 2 ? -6 : 6)); }
      c.lineTo(...s2); c.strokeStyle = farbe("--text-3"); c.lineWidth = 1.2; c.stroke();
      [[ax1, k1, p1], [ax2, k2, p2]].forEach(([ax, k]) => {
        c.beginPath(); c.moveTo(ax, top); c.lineTo(...k); c.strokeStyle = farbe("--text-2"); c.lineWidth = 1.4; c.stroke();
        c.beginPath(); c.arc(...k, 15, 0, 2 * Math.PI); c.fillStyle = farbe("--ort"); c.fill();
      });
      // Energieanteile
      const e1 = Math.cos((w2 - w1) / 2 * t) ** 2, bw = Math.min(w * 0.6, 300), bx = w / 2 - bw / 2, by = h - 26;
      c.fillStyle = farbe("--flaeche-2"); c.fillRect(bx, by, bw, 8);
      c.fillStyle = farbe("--energie"); c.fillRect(bx, by, bw * e1, 8);
      c.font = "500 12px Inter Variable, Inter, system-ui, sans-serif"; c.fillStyle = farbe("--text-3");
      c.textAlign = "left"; c.fillText("Energie links", bx, by - 8); c.textAlign = "right"; c.fillText("rechts", bx + bw, by - 8);
    };
  },
  // Ideales Gas: elastische Wandstösse
  gas(c, w, h) {
    const N = 70, teil = [];
    for (let i = 0; i < N; i++) {
      const v = 60 + 120 * Math.sqrt(-2 * Math.log(Math.random() + 1e-9)) * 0.6, a = Math.random() * 2 * Math.PI;
      teil.push({ x: Math.random(), y: Math.random(), vx: v * Math.cos(a), vy: v * Math.sin(a) });
    }
    let alt = 0, stoesse = [];
    return (t) => {
      const dt = Math.min(t - alt, 0.05); alt = t;
      const m = 24, bx = m, by = m, bw = w - 2 * m, bh = h - 2 * m;
      c.clearRect(0, 0, w, h);
      c.strokeStyle = farbe("--text"); c.lineWidth = 2; c.strokeRect(bx, by, bw, bh);
      for (const p of teil) {
        p.x += p.vx * dt / bw; p.y += p.vy * dt / bh;
        if (p.x < 0) { p.x = -p.x; p.vx *= -1; } if (p.x > 1) { p.x = 2 - p.x; p.vx *= -1; stoesse.push({ y: p.y, t }); }
        if (p.y < 0) { p.y = -p.y; p.vy *= -1; } if (p.y > 1) { p.y = 2 - p.y; p.vy *= -1; }
        const v = Math.hypot(p.vx, p.vy);
        c.beginPath(); c.arc(bx + p.x * bw, by + p.y * bh, 3.6, 0, 2 * Math.PI); c.fillStyle = v > 160 ? farbe("--a") : farbe("--ort"); c.fill();
      }
      stoesse = stoesse.filter((s) => t - s.t < 0.35);
      for (const s of stoesse) { const u = (t - s.t) / 0.35; c.beginPath(); c.arc(bx + bw, by + s.y * bh, 4 + 14 * u, Math.PI / 2, 1.5 * Math.PI);
        c.strokeStyle = farbe("--F"); c.globalAlpha = 1 - u; c.lineWidth = 1.5; c.stroke(); c.globalAlpha = 1; }
    };
  },
};
document.querySelectorAll("canvas[data-live]").forEach((cv) => {
  const bau = SZENEN[cv.dataset.live]; if (!bau) return;
  let c, w, h, zeichne;
  const neu = () => { [c, w, h] = leinwand(cv); zeichne = bau(c, w, h); };
  neu(); addEventListener("resize", neu);
  sichtbarSchleife(cv, (t) => zeichne(t));
});

// ---------- Formelsammlung: Suche und Filter ----------
{
  const feld = document.querySelector(".fs-suche input");
  if (feld) {
    const chips = document.querySelectorAll(".fs-chip"), gruppen = document.querySelectorAll(".fs-gruppe"), leer = document.querySelector(".fs-leer");
    let kap = new URLSearchParams(location.search).get("kapitel") || "";
    const nurKern = document.querySelector(".fs-nurkern");
    const anwenden = () => {
      const woerter = feld.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      let treffer = 0;
      gruppen.forEach((g) => {
        let n = 0;
        const passtKap = !kap || g.dataset.kap === kap;
        g.querySelectorAll(".fs-z").forEach((z) => {
          const ok = passtKap && woerter.every((w) => z.dataset.such.includes(w))
            && (nurKern?.getAttribute("aria-pressed") !== "true" || z.classList.contains("kern"));
          z.hidden = !ok; if (ok) n++;
        });
        g.hidden = n === 0; treffer += n;
      });
      leer.hidden = treffer > 0;
      chips.forEach((c) => c.classList.toggle("aktiv", c.dataset.kap === kap));
    };
    chips.forEach((c) => c.addEventListener("click", () => { kap = c.dataset.kap; anwenden(); }));
    nurKern?.addEventListener("click", () => { nurKern.setAttribute("aria-pressed", String(nurKern.getAttribute("aria-pressed") !== "true")); anwenden(); });
    feld.addEventListener("input", anwenden);
    addEventListener("keydown", (e) => { if (e.key === "/" && document.activeElement !== feld) { e.preventDefault(); feld.focus(); } });
    anwenden();
    // Übersicht: Sprung zu einer Gruppe, die Filter oder Suche gerade ausblenden, löst die Filter
    document.querySelectorAll(".fs-uebersicht a").forEach((a) => a.addEventListener("click", () => {
      const g = document.querySelector(a.getAttribute("href"));
      if (g?.hidden) { kap = ""; feld.value = ""; nurKern?.setAttribute("aria-pressed", "false"); anwenden(); }
    }));

    // Details auf- und zuklappen
    const umschalten = (z, auf) => {
      z.classList.toggle("offen", auf);
      z.querySelector(".fs-auf")?.setAttribute("aria-expanded", String(auf));
    };
    document.querySelectorAll(".fs-z.hat-mehr").forEach((z) => {
      z.addEventListener("click", (e) => {
        if (e.target.closest("a, input, .fs-mehr button, .fs-rechner, .fs-felder")) return;
        if (getSelection().toString()) return;
        umschalten(z, !z.classList.contains("offen"));
      });
    });
    // Sprung zu einer Formel (Kernformeln, Verweise): Filter lösen und aufklappen
    const zeigen = () => {
      const z = location.hash && document.getElementById(location.hash.slice(1));
      if (!z || !z.classList.contains("fs-z")) return;
      if (z.hidden) { kap = ""; feld.value = ""; nurKern?.setAttribute("aria-pressed", "false"); anwenden(); }
      if (z.classList.contains("hat-mehr")) umschalten(z, true);
      z.scrollIntoView({ block: "center", behavior: document.documentElement.hasAttribute("data-ruhig") ? "auto" : "smooth" });
    };
    addEventListener("hashchange", zeigen);
    if (location.hash) setTimeout(zeigen, 300);

    // Rechner
    const hoch = (n) => String(n).replace(/./g, (c) => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)] || c);
    const zahl = (x) => {
      if (!isFinite(x)) return "–";
      const a = Math.abs(x);
      if (a !== 0 && (a >= 1e6 || a < 1e-3)) { const [m, e] = x.toExponential(3).split("e"); return `${+m} · 10${hoch(+e)}`; }
      return String(+x.toPrecision(4));
    };
    document.querySelectorAll(".fs-rechner").forEach((r) => {
      const ein = [...r.querySelectorAll("input[data-var]")];
      let f;
      try { f = new Function(...ein.map((i) => i.dataset.var), "const {sin,cos,tan,sqrt,log,exp,abs,PI}=Math; return " + r.dataset.ausdruck + ";"); } catch { return; }
      const aus = r.querySelector("output");
      const rechnen = () => { aus.textContent = zahl(f(...ein.map((i) => parseFloat(i.value)))); };
      ein.forEach((i) => i.addEventListener("input", rechnen));
      rechnen();
    });
  }
}

// ---------- Skript: aktueller Stand aus skript/stand.json ----------
{
  const felder = document.querySelectorAll("[data-skript]"), links = document.querySelectorAll("a.sk-pdf");
  if (felder.length || links.length) {
    const basis = location.pathname.includes("/skript/") ? "" : "skript/";
    fetch(basis + "stand.json", { cache: "no-cache" }).then((r) => r.ok ? r.json() : null).then((d) => {
      if (!d) return;
      felder.forEach((el) => { if (d[el.dataset.skript] !== undefined) el.textContent = String(d[el.dataset.skript]); });
      // neue Fassung nicht aus dem Browser-Cache laden
      if (d.version) links.forEach((a) => { a.href = a.getAttribute("href").split("?")[0] + "?v=" + encodeURIComponent(d.version); });
    }).catch(() => {});
  }
}

// ---------- Skript: Inhaltsverzeichnis, Kapitel und Anhänge als PDF (skript/kapitel/kapitel.json) ----------
{
  const box = document.querySelector(".sk-kapitel");
  if (box) fetch("skript/kapitel/kapitel.json", { cache: "no-cache" }).then((r) => r.ok ? r.json() : null).then((liste) => {
    if (!Array.isArray(liste) || !liste.length) return;
    const flach = (t) => t.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/Ä/g, "Ae").replace(/Ö/g, "Oe").replace(/Ü/g, "Ue").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_|_$/g, "");
    const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    box.querySelector(".sk-kliste").innerHTML = liste.map((k, i) => {
      const anhang = k.art === "anhang";
      const name = ["Physik1", k.nr && (anhang ? "Anhang" : "Kapitel"), k.nr, flach(k.titel)].filter(Boolean).join("_") + ".pdf";
      // Zwischentitel, wo die Kapitel bzw. die Anhänge beginnen
      const gruppe = k.nr && k.art !== liste[i - 1]?.art ? `<li class="sk-k-gruppe">${anhang ? "Anhang" : "Kapitel"}</li>` : "";
      const marke = k.nr ? esc(k.nr) : '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h.01M7 5h10M3 10h.01M7 10h10M3 15h.01M7 15h10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
      const href = `skript/kapitel/${encodeURIComponent(k.datei)}?v=${encodeURIComponent(k.seiten + "-" + k.mb)}`;
      return `${gruppe}<li><a href="${href}" download="${esc(name)}"><span class="sk-k-nr">${marke}</span><span class="sk-k-titel">${esc(k.titel)}</span>`
        + `<span class="sk-k-meta">${k.seiten} S. · ${k.mb} MB</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3.5v9M6 9l4 4 4-4M4 16.5h12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></a></li>`;
    }).join("");
    box.hidden = false;
  }).catch(() => {});
}

// ---------- Rückmeldung ----------
// Adresse des Cloudflare Workers; leer = Rückmeldefunktion ausgeblendet
const RUECKMELDUNG_URL = "https://rueckmeldung.physik1.workers.dev/";
// Erst einschalten, wenn der Worker Skript-Meldungen annimmt.
const RUECKMELDUNG_SKRIPT = true;

// Dialog öffnen wie über einen Knopf (Animation, Overlay-Klasse)
const dialogOeffnen = (dlg) => {
  if (!dlg || dlg.open) return;
  dlg.showModal(); document.documentElement.classList.add("overlay-offen");
};

// Anzeige der markierten Stellen im Formular (markieren.js sammelt sie, je Ziel «website» oder «skript»)
function stellenFeld(dlg, name, neuMarkieren) {
  const box = dlg.querySelector(".rm-stelle"), knopf = dlg.querySelector(".rm-markieren-knopf");
  const listeEl = box.querySelector(".rm-stellen"), wahl = box.querySelector(".rm-stelle-bildwahl");
  let stellen = [];
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  // Formeln ($…$) für die Vorschau mit KaTeX setzen, sonst als Text
  const vorschau = (t) => String(t).split(/(\$[^$]+\$)/g).map((x) => {
    if (/^\$[^$]+\$$/.test(x) && window.katex) {
      try { return window.katex.renderToString(x.slice(1, -1), { throwOnError: false }); } catch { /* Text */ }
    }
    return esc(x);
  }).join("");
  const zeigen = () => {
    box.hidden = !stellen.length;
    box.querySelector(".rm-stelle-titel").textContent = stellen.length > 1 ? `Markierte Stellen (${stellen.length})` : "Markierte Stelle";
    knopf.querySelector("span").textContent = stellen.length ? "Weitere Stelle markieren" : knopf.dataset.text;
    listeEl.innerHTML = stellen.map((s, i) => {
      const t = s.text ? (s.text.length > 400 ? s.text.slice(0, 400) + " …" : s.text) : "";
      return `<li><div class="rm-stelle-kopf"><span class="rm-stelle-nr">${i + 1}</span><span class="rm-stelle-art">${esc(s.art || "Stelle")}</span>`
        + `<button type="button" class="rm-stelle-weg" data-i="${i}" aria-label="Stelle ${i + 1} entfernen">Entfernen</button></div>`
        + (t ? `<div class="rm-stelle-text">${vorschau(t)}</div>` : "")
        + (s.bild ? `<img class="rm-stelle-bild" alt="Ausschnitt ${i + 1}" src="${s.bild}">` : "") + "</li>";
    }).join("");
    wahl.hidden = !stellen.some((s) => s.bild);
  };
  knopf.dataset.text = knopf.querySelector("span").textContent;
  listeEl.addEventListener("click", (e) => {
    const b = e.target.closest(".rm-stelle-weg"); if (!b) return;
    window.p1Markieren?.entfernen(name, +b.dataset.i);
    stellen = window.p1Markieren?.liste(name) || [];
    zeigen();
  });
  // neuMarkieren() === false: Dialog bleibt offen (z. B. noch kein Kapitel gewählt)
  knopf.addEventListener("click", () => { if (neuMarkieren() !== false) dlg.close(); });
  return {
    setzen(l) { stellen = l ? [...l] : []; zeigen(); },
    daten() {
      const bildMit = wahl.querySelector("input").checked;
      return stellen.map((s) => ({ art: s.art || "", text: s.text || "", link: s.link || "", bild: bildMit ? s.bild || "" : "" }));
    },
    get stellen() { return stellen; },
  };
}

{
  const dlg = document.getElementById("rueckmeldung");
  if (!RUECKMELDUNG_URL) document.documentElement.classList.add("rm-aus");
  if (dlg && RUECKMELDUNG_URL) {
    const form = dlg.querySelector("form"), wahl = form.elements.abschnitt, status = dlg.querySelector(".rm-status");
    const titel = (h) => [...h.childNodes].map((n) => n.textContent).join(" ").replace(/\s+/g, " ").trim();
    const abschnitte = [...document.querySelectorAll(".lesen > h2[id], .fs-gruppe h2, .startseite section > h2")].filter((h) => h.id !== "skript-titel");
    // Abschnitt einer Stelle: letzte Überschrift vor dem Element, sonst die Lage im Fenster
    const abschnittVon = (el) => {
      if (el) {
        let best = null;
        for (const h of abschnitte) if (h === el || h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) best = h;
        return best;
      }
      let best = null;
      for (const h of abschnitte) { if (h.getBoundingClientRect().top < innerHeight * 0.4) best = h; else break; }
      return best;
    };
    const fuellen = (el) => {
      const jetzt = abschnittVon(el);
      wahl.textContent = "";
      wahl.append(new Option("Ganze Seite / allgemein", ""));
      abschnitte.forEach((h) => { const o = new Option(titel(h), titel(h)); if (h === jetzt) o.selected = true; wahl.append(o); });
      if (RUECKMELDUNG_SKRIPT && !document.querySelector(".sv")) wahl.append(new Option("Skript (PDF) …", "__skript"));
    };
    const feld = stellenFeld(dlg, "website", () => window.p1Markieren?.starten("website"));
    const oeffnen = (stellen) => {
      stellen = stellen || window.p1Markieren?.liste("website") || [];
      const stelle = stellen[0] || null;
      fuellen(stelle?.element || null);
      feld.setzen(stellen);
      if (stelle) { const f = form.querySelector('input[name=art][value="Fehler"]'); if (f && !form.elements.text.value.trim()) f.checked = true; }
      status.textContent = ""; status.className = "rm-status";
      dialogOeffnen(dlg);
      setTimeout(() => form.elements.text.focus(), 60);
    };
    window.p1Rm = { oeffnen };
    dlg.addEventListener("close", () => document.dispatchEvent(new CustomEvent("p1-rm-zu")));
    // Meldungen zum Skript laufen über das eigene Formular mit Kapitel und Abschnitt
    wahl.addEventListener("change", () => {
      if (wahl.value !== "__skript") return;
      const sf = document.querySelector("#rueckmeldung-skript form");
      if (sf && window.p1SkriptRm) {
        if (!sf.elements.text.value.trim()) sf.elements.text.value = form.elements.text.value;
        const art = [...sf.querySelectorAll("input[name=art]")].find((r) => r.value === form.elements.art.value);
        if (art) art.checked = true;
        wahl.value = ""; dlg.close(); window.p1SkriptRm.oeffnen();
      }
      else location.href = "index.html?rm=skript#skript-titel";
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = form.elements.text.value.trim();
      if (text.length < 5) { status.textContent = "Bitte beschreibe kurz, worum es geht."; status.className = "rm-status fehler"; return; }
      const knopf = form.querySelector("button[type=submit]");
      knopf.disabled = true; status.textContent = "Wird gesendet …"; status.className = "rm-status";
      try {
        const r = await fetch(RUECKMELDUNG_URL, { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ art: form.elements.art.value, abschnitt: wahl.value, text, stellen: feld.daten(),
            seite: document.title.replace(/ · Physik I$/, "") + " (" + location.pathname.split("/").pop() + ")", website: form.elements.website.value }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.ok) throw new Error(d.fehler || "Fehler");
        status.textContent = "Danke, die Meldung ist angekommen."; status.className = "rm-status ok";
        form.elements.text.value = ""; window.p1Markieren?.leeren("website"); feld.setzen(null);
      } catch (err) {
        status.textContent = err.message === "Bitte kurz warten" ? "Bitte einen Moment warten und nochmals senden." : "Senden hat nicht geklappt. Bitte später nochmals versuchen.";
        status.className = "rm-status fehler";
      } finally { knopf.disabled = false; }
    });
  }
}

// ---------- Rückmeldung zum Skript (Issue im Skript-Repo) ----------
{
  const dlg = document.getElementById("rueckmeldung-skript");
  if (dlg && RUECKMELDUNG_URL && RUECKMELDUNG_SKRIPT) {
    document.documentElement.classList.add("skrm-an");
    const form = dlg.querySelector("form"), kap = form.elements.kapitel, ab = form.elements.abschnitt, status = dlg.querySelector(".rm-status");
    let gliederung = [], version = "", geladen = null;
    const abschnitteFuellen = () => {
      const k = gliederung.find((g) => g.nr === kap.value);
      ab.textContent = "";
      ab.append(new Option(k && k.abschnitte.length ? "Ganzes Kapitel / nicht sicher" : "–", ""));
      (k ? k.abschnitte : []).forEach((a) => ab.append(new Option(a.nr + "  " + a.titel, a.nr + " " + a.titel)));
      ab.disabled = !(k && k.abschnitte.length);
    };
    const laden = () => geladen || (geladen = Promise.all([
      fetch("skript/gliederung.json", { cache: "no-cache" }).then((r) => r.json()).catch(() => []),
      fetch("skript/stand.json", { cache: "no-cache" }).then((r) => r.json()).catch(() => ({})),
    ]).then(([g, st]) => {
      gliederung = g; version = st.version ? `Vorlesung ${st.vorlesung}, ${st.version}` : "";
      kap.textContent = "";
      kap.append(new Option("Bitte wählen", ""));
      g.forEach((k) => kap.append(new Option((/^\d/.test(k.nr) ? "Kapitel " : "Anhang ") + k.nr + "  " + k.titel, k.nr)));
      abschnitteFuellen();
    }));
    kap.addEventListener("change", abschnitteFuellen);
    // Im Skript-Viewer direkt markieren, sonst dorthin wechseln
    // Entwurf über den Seitenwechsel ins Skript retten (sessionStorage), dort beim Öffnen des Formulars zurückholen
    const ENTWURF = "p1-skrm-entwurf";
    const entwurfSichern = () => {
      try { sessionStorage.setItem(ENTWURF, JSON.stringify({ art: form.elements.art.value, kapitel: kap.value, abschnitt: ab.value,
        seite: form.elements.seite.value, stelle: form.elements.stelle.value, text: form.elements.text.value })); } catch { /* egal */ }
    };
    const entwurfHolen = () => {
      let e = null; try { e = JSON.parse(sessionStorage.getItem(ENTWURF)); sessionStorage.removeItem(ENTWURF); } catch { /* egal */ }
      if (!e) return;
      const r = [...form.querySelectorAll("input[name=art]")].find((x) => x.value === e.art); if (r) r.checked = true;
      if (e.kapitel && gliederung.some((g) => g.nr === e.kapitel)) { kap.value = e.kapitel; abschnitteFuellen(); if ([...ab.options].some((o) => o.value === e.abschnitt)) ab.value = e.abschnitt; }
      for (const n of ["seite", "stelle", "text"]) if (e[n] && !form.elements[n].value) form.elements[n].value = e[n];
    };
    // Im Skript-Viewer direkt markieren; sonst das Skript beim gewählten Kapitel bzw. Unterkapitel im Markiermodus öffnen
    const feld = stellenFeld(dlg, "skript", () => {
      if (window.p1Markieren?.skript) return window.p1Markieren.starten("skript");
      const nr = ab.value.split(" ")[0] || kap.value;
      if (!nr) {
        status.textContent = "Bitte zuerst das Kapitel wählen, dann öffnet sich das Skript genau dort.";
        status.className = "rm-status fehler"; kap.focus(); return false;
      }
      entwurfSichern();
      location.href = "skript.html#markieren&abschnitt=" + encodeURIComponent(nr);
    });
    kap.addEventListener("change", () => { if (status.classList.contains("fehler")) { status.textContent = ""; status.className = "rm-status"; } });
    const oeffnen = async (stellen) => {
      stellen = stellen || window.p1Markieren?.liste("skript") || [];
      const stelle = stellen[0] || null;
      status.textContent = ""; status.className = "rm-status";
      feld.setzen(stellen);
      dialogOeffnen(dlg);
      await laden();
      entwurfHolen();
      if (stelle) {
        const f = form.querySelector('input[name=art][value="Fehler"]'); if (f && !form.elements.text.value.trim()) f.checked = true;
        const seiten = [...new Set(stellen.map((x) => x.seite).filter(Boolean))];
        if (seiten.length) form.elements.seite.value = seiten[0];
        if (stelle.kapitel && gliederung.some((g) => g.nr === stelle.kapitel)) {
          kap.value = stelle.kapitel; abschnitteFuellen();
          const o = [...ab.options].find((x) => stelle.abschnitt && x.value.startsWith(stelle.abschnitt + " "));
          if (o) ab.value = o.value;
        }
      }
      setTimeout(() => form.elements.text.focus(), 60);
    };
    window.p1SkriptRm = { oeffnen };
    dlg.addEventListener("close", () => document.dispatchEvent(new CustomEvent("p1-rm-zu")));
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = form.elements.text.value.trim();
      if (!kap.value) { status.textContent = "Bitte das Kapitel wählen."; status.className = "rm-status fehler"; kap.focus(); return; }
      if (text.length < 5) { status.textContent = "Bitte beschreibe kurz, worum es geht."; status.className = "rm-status fehler"; return; }
      const k = gliederung.find((g) => g.nr === kap.value);
      const knopf = form.querySelector("button[type=submit]");
      knopf.disabled = true; status.textContent = "Wird gesendet …"; status.className = "rm-status";
      try {
        const r = await fetch(RUECKMELDUNG_URL, { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ziel: "skript", art: form.elements.art.value,
            kapitel: k ? k.nr + " " + k.titel : kap.value, abschnitt: ab.value,
            pdfseite: form.elements.seite.value, stelle_text: form.elements.stelle.value.trim(), stellen: feld.daten(),
            text, version, website: form.elements.website.value }) });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || !d.ok) throw new Error(d.fehler || "Fehler");
        status.textContent = "Danke, die Meldung ist angekommen."; status.className = "rm-status ok";
        form.elements.text.value = ""; form.elements.stelle.value = ""; form.elements.seite.value = ""; window.p1Markieren?.leeren("skript"); feld.setzen(null);
      } catch (err) {
        status.textContent = err.message === "Bitte kurz warten" ? "Bitte einen Moment warten und nochmals senden." : "Senden hat nicht geklappt. Bitte später nochmals versuchen.";
        status.className = "rm-status fehler";
      } finally { knopf.disabled = false; }
    });
    // Aufruf von einer anderen Seite: index.html?rm=skript öffnet direkt dieses Formular
    if (new URLSearchParams(location.search).get("rm") === "skript") {
      history.replaceState(null, "", location.pathname + location.hash);
      setTimeout(() => oeffnen([]), 400);
    }
  }
}
