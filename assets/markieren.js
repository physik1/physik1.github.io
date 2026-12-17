// Fehlerstellen direkt markieren.
// Weg 1: Text auswählen → kleines Feld «Fehler melden» → Formular mit der Stelle.
// Weg 2: Rückmeldeknopf → Markiermodus (Text auswählen oder Formel, Abbildung, Absatz anklicken;
//         im Skript-Viewer einen Rahmen ziehen) → Formular mit der Stelle; «Ohne Markierung weiter» möglich.
// Das Formular selbst steht in main.js (window.p1Rm, window.p1SkriptRm); der Skript-Viewer
// (assets/skript.js) meldet sich über window.p1Markieren.skript an.

const html = document.documentElement;
const beruehrung = matchMedia("(pointer: coarse)").matches;
const ausgeschlossen = () => !!document.querySelector(".fo, .vw");
const inhalt = () => document.querySelector("main");
const SPERRE = ".kopf, .fuss, dialog, .mk-leiste, .mk-pille, .seitenleiste, .kapitelnav, .nav-schleier, .rm-knopf, .sperr-leiste, input, textarea, select";

// ---------- Text mit Formeln ($…$) aus einem Bereich ----------
function katexWurzel(n) {
  const el = n?.nodeType === 1 ? n : n?.parentElement;
  const k = el?.closest(".katex");
  return k ? (k.parentElement?.closest(".katex-display") || k) : null;
}
export function textMitTex(range) {
  const r = range.cloneRange();
  const a = katexWurzel(r.startContainer), b = katexWurzel(r.endContainer);
  if (a) r.setStartBefore(a);
  if (b) r.setEndAfter(b);
  const frag = r.cloneContents();
  frag.querySelectorAll(".katex").forEach((k) => {
    const tex = k.querySelector('annotation[encoding="application/x-tex"]')?.textContent?.trim();
    k.replaceWith(tex ? ` $${tex.replace(/\s+/g, " ")}$ ` : k.textContent);
  });
  frag.querySelectorAll("button, .mk-pille, script, style, svg, canvas, .sim-steuer").forEach((x) => x.remove());
  return frag.textContent.replace(/\s+/g, " ").replace(/ ([.,;:!?)])/g, "$1").trim();
}

// ---------- Hervorhebung ----------
let gewaehlt = null;
function hervorheben(ziel) {
  aufheben();
  if (ziel instanceof Range) {
    if (window.CSS?.highlights && window.Highlight) CSS.highlights.set("p1-stelle", new Highlight(ziel));
  } else if (ziel) { ziel.classList.add("mk-gewaehlt"); gewaehlt = ziel; }
}
function aufheben() {
  if (window.CSS?.highlights) CSS.highlights.delete("p1-stelle");
  gewaehlt?.classList.remove("mk-gewaehlt"); gewaehlt = null;
  document.querySelectorAll(".mk-gewaehlt").forEach((e) => e.classList.remove("mk-gewaehlt"));
}
document.addEventListener("p1-rm-zu", aufheben);
document.addEventListener("p1-stelle-weg", aufheben);

// ---------- Website: Stelle aus Auswahl oder Element ----------
const KANDIDATEN = [".katex-display", ".katex", ".formel", "figure", ".sim", ".kern", ".merke", ".gueltig", ".randnotiz", ".mc", ".zahl",
  ".tabrahmen", "table", "li", "p", "h1", "h2", "h3", "h4", "dt", "dd", "blockquote", "summary", ".fs-zeile", ".zf-liste > *"].join(",");

function kandidat(t) {
  const el = t?.nodeType === 1 ? t : t?.parentElement;
  if (!el || el.closest(SPERRE) || !inhalt()?.contains(el)) return null;
  let k = el.closest(KANDIDATEN);
  if (!k || !inhalt().contains(k)) return null;
  if (k.matches(".katex")) k = k.parentElement?.closest(".katex-display") || k;
  if (k.matches(".katex-display") && k.parentElement?.matches(".formel")) k = k.parentElement;
  if (k.closest(".sim") && !k.matches(".sim")) k = k.closest(".sim");
  if (k.closest("figure") && !k.matches("figure")) k = k.closest("figure");
  return k;
}
function artVon(el) {
  if (el.matches(".katex, .katex-display, .formel")) return "Formel";
  if (el.matches(".kern")) return "Kernformel";
  if (el.matches("figure")) return el.querySelector("figcaption b")?.textContent.trim() || "Abbildung";
  if (el.matches(".sim")) return (el.querySelector(".sim-nr, .sim-kopf b, h3")?.textContent.trim().split(/\s{2,}/)[0]) || "Simulation";
  if (el.matches(".mc, .zahl")) return "Kontrollfrage";
  if (el.matches(".merke, .gueltig, .randnotiz")) return "Infobox";
  if (el.matches("table, .tabrahmen")) return "Tabelle";
  if (el.matches("h1, h2, h3, h4, summary")) return "Überschrift";
  if (el.matches("li")) return "Aufzählungspunkt";
  return "Absatz";
}
function ankerVon(el) {
  let best = null;
  for (const x of inhalt().querySelectorAll("[id]")) {
    if (x.matches("input, select, textarea, canvas, dialog") || x.closest("dialog")) continue;
    if (x === el || x.contains(el) || (x.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) best = x; else break;
  }
  return best ? location.origin + location.pathname + "#" + encodeURIComponent(best.id) : location.origin + location.pathname;
}
function canvasBild(el) {
  const c = el.querySelector("canvas");
  if (!c || !c.width || !c.height) return "";
  try {
    const f = Math.min(1, 1100 / c.width), z = document.createElement("canvas");
    z.width = Math.round(c.width * f); z.height = Math.round(c.height * f);
    const g = z.getContext("2d");
    g.fillStyle = getComputedStyle(document.body).backgroundColor || "#fff"; g.fillRect(0, 0, z.width, z.height);
    g.drawImage(c, 0, 0, z.width, z.height);
    return z.toDataURL("image/jpeg", 0.86);
  } catch { return ""; }
}
function elementStelle(el) {
  const r = document.createRange(); r.selectNodeContents(el);
  let text = "";
  if (el.matches("figure")) text = el.querySelector("figcaption") ? textMitTex((() => { const q = document.createRange(); q.selectNodeContents(el.querySelector("figcaption")); return q; })()) : "";
  else if (el.matches(".sim")) text = (el.querySelector("h3, .sim-titel, .sim-kopf")?.textContent || "").replace(/\s+/g, " ").trim();
  else text = textMitTex(r);
  return { art: artVon(el), text: text.slice(0, 1500), link: ankerVon(el), bild: el.matches("figure, .sim") ? canvasBild(el) : "", element: el };
}
function auswahlStelle(range) {
  const text = textMitTex(range);
  const nurFormel = /^\$[^$]+\$$/.test(text);
  const el = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
  return { art: nurFormel ? "Formel" : "Textauswahl", text: text.slice(0, 1500), link: ankerVon(el), bild: "", element: el };
}

// ---------- Ziele: Website oder Skript ----------
const WEBSITE = {
  bereich: () => inhalt(),
  auswahl: async (range) => auswahlStelle(range),
  oeffnen: (s) => window.p1Rm?.oeffnen(s),
  titel: "Markiere die Stelle, die du meinst",
  hilfe: beruehrung ? "Auf eine Formel, Abbildung oder einen Absatz tippen oder Text auswählen." : "Text auswählen oder auf eine Formel, Abbildung oder einen Absatz klicken.",
};
const ziel = (name) => (name === "skript" ? api.skript : WEBSITE);

// ---------- Weg 1: Auswahl → «Fehler melden» ----------
const pille = document.createElement("button");
pille.type = "button"; pille.className = "mk-pille"; pille.hidden = true;
pille.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4h12a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 16 14H9l-4 3v-3H4a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 4 4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 6.6v3.6M10 12.2v.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>Fehler melden</span>';
document.body.append(pille);

function aktuelleAuswahl(zielname) {
  const sel = getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
  const r = sel.getRangeAt(0), b = ziel(zielname)?.bereich();
  if (!b || !b.contains(r.commonAncestorContainer)) return null;
  const el = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement;
  if (el.closest(SPERRE)) return null;
  if (sel.toString().replace(/\s/g, "").length < 2 && !katexWurzel(r.startContainer)) return null;
  return r;
}
const zielJetzt = () => (api.skript && api.skript.bereich()?.isConnected ? "skript" : "website");
let pillenRange = null;
function pilleZeigen() {
  if (modus || ausgeschlossen() || html.classList.contains("overlay-offen")) return pilleWeg();
  const r = aktuelleAuswahl(zielJetzt());
  if (!r) return pilleWeg();
  pillenRange = r;
  const rects = [...r.getClientRects()].filter((x) => x.width > 0);
  const a = rects[0] || r.getBoundingClientRect(), e = rects[rects.length - 1] || a;
  pille.hidden = false;
  const w = pille.offsetWidth, h = pille.offsetHeight;
  let x, y;
  if (beruehrung) { x = e.left + e.width / 2 - w / 2; y = e.bottom + 30; }       // unter der Auswahl (über ihr liegt das Systemmenü)
  else { x = a.left + Math.min(a.width, 80) / 2 - w / 2 + (a.width > 80 ? 0 : 0); y = a.top - h - 10; if (y < 70) y = e.bottom + 10; }
  pille.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + "px";
  pille.style.top = Math.max(8, Math.min(innerHeight - h - 8, y)) + "px";
}
function pilleWeg() { pille.hidden = true; pillenRange = null; }
let pt = 0;
const pillePlanen = (ms = 0) => { clearTimeout(pt); pt = setTimeout(pilleZeigen, ms); };
document.addEventListener("mouseup", (e) => { if (!pille.contains(e.target)) pillePlanen(10); });
document.addEventListener("keyup", (e) => { if (e.shiftKey || e.key === "Shift") pillePlanen(10); });
document.addEventListener("selectionchange", () => {
  const sel = getSelection();
  if (!sel || sel.isCollapsed) { if (!pille.matches(":hover")) pilleWeg(); leisteAuswahl(); return; }
  if (beruehrung) pillePlanen(450);
  leisteAuswahl();
});
addEventListener("scroll", () => { if (!pille.hidden) requestAnimationFrame(pilleZeigen); }, { passive: true });
addEventListener("resize", () => pilleWeg());
pille.addEventListener("mousedown", (e) => e.preventDefault()); // Auswahl nicht verlieren
pille.addEventListener("click", async () => {
  const r = pillenRange; if (!r) return;
  const name = zielJetzt(), z = ziel(name);
  pilleWeg();
  const s = await z.auswahl(r.cloneRange());
  if (!s) return;
  hervorheben(r.cloneRange());
  getSelection()?.removeAllRanges();
  z.oeffnen(s);
});

// ---------- Weg 2: Markiermodus ----------
const leiste = document.createElement("div");
leiste.className = "mk-leiste"; leiste.hidden = true;
leiste.setAttribute("role", "dialog"); leiste.setAttribute("aria-label", "Stelle markieren");
leiste.innerHTML = '<div class="mk-symbol" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="M3.5 7V4.5a1 1 0 0 1 1-1H7M13 3.5h2.5a1 1 0 0 1 1 1V7M16.5 13v2.5a1 1 0 0 1-1 1H13M7 16.5H4.5a1 1 0 0 1-1-1V13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></div>'
  + '<div class="mk-text"><b class="mk-titel"></b><span class="mk-hilfe"></span></div>'
  + '<div class="mk-knoepfe"><button type="button" class="knopf primaer mk-uebernehmen" hidden>Auswahl übernehmen</button>'
  + '<button type="button" class="knopf mk-ohne">Ohne Markierung weiter</button>'
  + '<button type="button" class="mk-zu" aria-label="Abbrechen"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 5.5l9 9M14.5 5.5l-9 9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button></div>';
document.body.append(leiste);
const uebernehmen = leiste.querySelector(".mk-uebernehmen");

let modus = null, hover = null;
function starten(name = "website") {
  const z = ziel(name);
  if (!z) return false;
  if (modus) beenden();
  modus = name;
  pilleWeg(); aufheben();
  leiste.querySelector(".mk-titel").textContent = z.titel;
  leiste.querySelector(".mk-hilfe").textContent = z.hilfe;
  leiste.hidden = false; uebernehmen.hidden = true;
  html.classList.add("markiermodus", "mk-" + name);
  requestAnimationFrame(() => leiste.classList.add("da"));
  z.start?.();
  leiste.querySelector(".mk-ohne").focus({ preventScroll: true });
  return true;
}
function beenden() {
  if (!modus) return;
  ziel(modus)?.stopp?.();
  html.classList.remove("markiermodus", "mk-website", "mk-skript");
  leiste.classList.remove("da"); leiste.hidden = true;
  hover?.classList.remove("mk-ziel"); hover = null;
  modus = null;
}
function fertig(stelle, hervor) {
  const name = modus || zielJetzt();
  beenden();
  if (hervor) hervorheben(hervor);
  setTimeout(() => ziel(name).oeffnen(stelle), stelle ? 260 : 0);
}
leiste.querySelector(".mk-ohne").addEventListener("click", () => fertig(null));
leiste.querySelector(".mk-zu").addEventListener("click", () => beenden());
uebernehmen.addEventListener("click", async () => {
  const r = aktuelleAuswahl(modus); if (!r) return;
  const s = await ziel(modus).auswahl(r.cloneRange());
  getSelection()?.removeAllRanges();
  fertig(s, r.cloneRange());
});
function leisteAuswahl() {
  if (modus !== "website") return;
  uebernehmen.hidden = !aktuelleAuswahl("website");
}
addEventListener("keydown", (e) => { if (e.key === "Escape" && modus) { e.preventDefault(); beenden(); } });

// Website: Elemente hervorheben und anklicken
const imInhalt = (t) => t && t.nodeType === 1 && inhalt()?.contains(t) && !t.closest(SPERRE);
document.addEventListener("pointermove", (e) => {
  if (modus !== "website" || e.pointerType === "touch") return;
  const k = imInhalt(e.target) ? kandidat(e.target) : null;
  if (k === hover) return;
  hover?.classList.remove("mk-ziel"); hover = k; k?.classList.add("mk-ziel");
}, true);
for (const typ of ["pointerdown", "mousedown", "touchstart"]) {
  document.addEventListener(typ, (e) => { if (modus === "website" && imInhalt(e.target)) e.stopPropagation(); }, { capture: true, passive: true });
}
document.addEventListener("click", async (e) => {
  if (modus !== "website" || !imInhalt(e.target)) return;
  e.preventDefault(); e.stopPropagation();
  const r = aktuelleAuswahl("website");
  if (r && !beruehrung) {
    const s = await WEBSITE.auswahl(r.cloneRange());
    getSelection()?.removeAllRanges();
    return fertig(s, r.cloneRange());
  }
  if (r) return; // Berührung: «Auswahl übernehmen» in der Leiste
  const k = kandidat(e.target);
  if (k) fertig(elementStelle(k), k);
}, true);

// ---------- Rückmeldeknöpfe abfangen ----------
function knopf(karte) {
  if (!window.p1Rm && !window.p1SkriptRm) return false;
  if (karte.matches(".sk-rm-oeffnen")) {
    if (api.skript) return starten("skript");
    location.href = "skript.html#markieren";
    return true;
  }
  if (api.skript) return starten("skript");
  if (ausgeschlossen() || !inhalt()) return false;
  return starten("website");
}

const api = { knopf, starten, beenden, fertig, hervorheben, aufheben, textMitTex, skript: null };
window.p1Markieren = api;
