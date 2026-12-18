// Skript-Viewer (skript.html): zeigt das Skript-PDF mit PDF.js (lokal, Apache-2.0, assets/pdfjs/).
// Seiten werden erst gezeichnet, wenn sie in die Nähe des Fensters kommen, und weit entfernte wieder freigegeben.
// Fehlerstellen: Text auswählen («Fehler melden») oder im Markiermodus einen Rahmen ziehen (assets/markieren.js).
import * as pdfjs from "./pdfjs/pdf.min.mjs";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("./pdfjs/pdf.worker.min.mjs", import.meta.url).href;
// Den Worker hat skript.html schon beim Laden der Seite gestartet (window.svVorab), parallel zu PDF.js.
const vorab = window.svVorab || {};
if (vorab.worker) pdfjs.GlobalWorkerOptions.workerPort = vorab.worker;

const BASIS = "https://physik1.github.io/";
const sv = document.querySelector(".sv");
const seitenEl = sv.querySelector(".sv-seiten"), eingabe = sv.querySelector(".sv-seite"), anzahlEl = sv.querySelector(".sv-anzahl");
const zoomWert = sv.querySelector(".sv-zoomwert"), toc = sv.querySelector(".sv-toc"), tocKnopf = sv.querySelector(".sv-inhalt-knopf");
const ladeEl = sv.querySelector(".sv-laedt");
const LUECKE = 16;

let doc = null, n = 0, basisB = 595, basisH = 842, massstab = 1, passend = "breite";   // passend: "breite", "seite" oder "" (freier Zoom)
let labels = null, gliederung = [];
const seiten = [];            // { el, canvas, text, task, gezeichnet (Massstab), inhalt (Promise textContent) }
const dpr = () => Math.min(window.devicePixelRatio || 1, 2.5);

// ---------- Aufbau ----------
function passendMassstab(art = passend || "breite") {
  const breite = seitenEl.clientWidth - (innerWidth < 700 ? 0 : 32);
  const mb = Math.max(0.4, Math.min(breite / basisB, 2.2));
  if (art !== "seite") return mb;
  const hoehe = innerHeight - sv.querySelector(".sv-leiste").offsetHeight - 2 * LUECKE;
  return Math.max(0.4, Math.min(hoehe / basisH, mb));
}
// Kopfzeile der Website: weicht beim Lesen nach oben aus (mehr Höhe für das Skript), kommt beim Zurückscrollen wieder.
const kopfEl = document.querySelector(".kopf"), wurzel = document.documentElement;
let kopfWeg = false;
const kopfHoehe = () => (kopfWeg ? 0 : kopfEl?.offsetHeight || 0);
// Oberkante unter Kopf und Werkzeugleiste (für die Seitenleiste)
function obenSetzen() {
  wurzel.style.setProperty("--sv-kopf", (kopfEl?.offsetHeight || 0) + "px");
  wurzel.style.setProperty("--sv-oben", kopfHoehe() + sv.querySelector(".sv-leiste").offsetHeight + "px");
}
function kopfZeigen(zeigen) {
  const weg = !zeigen || !!document.fullscreenElement;
  if (weg === kopfWeg) return;
  kopfWeg = weg;
  wurzel.classList.toggle("sv-kopf-weg", weg);
  obenSetzen();
}
obenSetzen();
addEventListener("resize", obenSetzen);
function groesseSetzen() {
  seitenEl.style.setProperty("--scale-factor", massstab);
  seitenEl.style.setProperty("--sv-b", Math.floor(basisB * massstab) + "px");
  seitenEl.style.setProperty("--sv-h", Math.floor(basisH * massstab) + "px");
  zoomWert.textContent = Math.round(massstab / (passendMassstab("breite") || 1) * 100) + " %";
  zoomWert.title = passend === "breite" ? "Ganze Seite anzeigen" : "Auf Breite einpassen";
}
function seiteAnlegen(i) {
  const el = document.createElement("div");
  el.className = "sv-blatt"; el.dataset.seite = i + 1;
  el.setAttribute("aria-label", "Seite " + (i + 1));
  seitenEl.append(el);
  seiten[i] = { el, canvas: null, text: null, task: null, gezeichnet: 0, inhalt: null, seite: null };
}

async function seiteHolen(i) {
  const s = seiten[i];
  if (!s.seite) s.seite = await doc.getPage(i + 1);
  return s.seite;
}
async function zeichnen(i) {
  const s = seiten[i];
  if (s.gezeichnet === massstab || s.laeuft === massstab) return;
  s.laeuft = massstab;
  const m = massstab;
  try {
    const page = await seiteHolen(i);
    const vp = page.getViewport({ scale: m });
    const canvas = document.createElement("canvas");
    const f = dpr();
    canvas.width = Math.floor(vp.width * f); canvas.height = Math.floor(vp.height * f);
    s.task?.cancel();
    s.task = page.render({ canvasContext: canvas.getContext("2d"), viewport: vp, transform: f !== 1 ? [f, 0, 0, f, 0, 0] : null });
    await s.task.promise;
    if (m !== massstab) return;
    s.canvas?.remove(); s.canvas = canvas; s.el.prepend(canvas);
    if (!s.inhalt) s.inhalt = page.getTextContent();
    const tl = document.createElement("div"); tl.className = "textLayer";
    const layer = new pdfjs.TextLayer({ textContentSource: await s.inhalt, container: tl, viewport: vp });
    await layer.render();
    if (m !== massstab) return;
    s.text?.remove(); s.text = tl; s.el.append(tl);
    s.gezeichnet = m;
  } catch (e) {
    if (e?.name !== "RenderingCancelledException") console.warn("Seite", i + 1, e);
  } finally { if (s.laeuft === m) s.laeuft = 0; }
}
function freigeben(i) {
  const s = seiten[i];
  if (!s.gezeichnet) return;
  s.task?.cancel();
  if (s.canvas) { s.canvas.width = 0; s.canvas.height = 0; s.canvas.remove(); }
  s.text?.remove();
  s.canvas = s.text = null; s.gezeichnet = 0;
  s.seite?.cleanup(); s.seite = null;
}

const nahe = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) zeichnen(+e.target.dataset.seite - 1); }, { rootMargin: "120% 0px" });
const fern = new IntersectionObserver((es) => { for (const e of es) if (!e.isIntersecting) freigeben(+e.target.dataset.seite - 1); }, { rootMargin: "500% 0px" });

// ---------- Navigation ----------
const seitenTop = (i) => seiten[i].el.getBoundingClientRect().top + scrollY;
const versatz = () => kopfHoehe() + sv.querySelector(".sv-leiste").offsetHeight + 12;
function aktuelleSeite() {
  if (!n) return 1;
  const linie = scrollY + versatz() + innerHeight * 0.25 - seitenTop(0);
  const takt = n > 1 ? seitenTop(1) - seitenTop(0) : basisH * massstab + LUECKE;
  return Math.max(1, Math.min(n, Math.floor(linie / takt) + 1));
}
let selbst = 0;   // Zeitpunkt des letzten programmatischen Scrollens (Kopfzeile dann nicht umschalten)
// y: optional Höhe im PDF (Punkte von unten, wie in den Lesezeichen), sonst Seitenanfang
function gehe(nr, sanft = false, y = null) {
  nr = Math.max(1, Math.min(n, nr | 0));
  if (nr > 1) kopfZeigen(false);
  selbst = performance.now() + (sanft ? 900 : 150);
  const tief = y == null ? 0 : Math.max(0, (basisH - y) * massstab - 24);
  scrollTo({ top: seitenTop(nr - 1) + tief - versatz(), behavior: sanft ? "smooth" : "instant" });
  eingabe.value = nr;
}
let hashT = 0, zuletzt = 0, letzteY = scrollY;
addEventListener("scroll", () => {
  const y = scrollY, dy = y - letzteY;
  if (y < 40) { kopfZeigen(true); letzteY = y; }
  else if (performance.now() < selbst) letzteY = y;
  else if (dy > 12) { if (!kopfEl?.contains(document.activeElement) && !kopfEl?.querySelector('[aria-expanded="true"]')) kopfZeigen(false); letzteY = y; }
  else if (dy < -40) { kopfZeigen(true); letzteY = y; }   // kleinere Bewegungen werden gesammelt
  const a = aktuelleSeite();
  if (a !== zuletzt) {
    zuletzt = a;
    if (document.activeElement !== eingabe) eingabe.value = a;
    clearTimeout(hashT);
    hashT = setTimeout(() => history.replaceState(null, "", "#seite=" + a), 400);
    tocMarkieren(a);
  }
}, { passive: true });
eingabe.addEventListener("change", () => gehe(parseInt(eingabe.value, 10) || 1));
eingabe.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); gehe(parseInt(eingabe.value, 10) || 1); eingabe.blur(); } });
sv.querySelector(".sv-zurueck").addEventListener("click", () => gehe(aktuelleSeite() - 1));
sv.querySelector(".sv-vor").addEventListener("click", () => gehe(aktuelleSeite() + 1));

// Zoom mit Ankerpunkt: der Punkt (cx, cy) im Fenster bleibt beim Vergrössern an derselben Stelle der Seite.
// zeichnenJetzt = false: nur die Grösse anpassen (während einer Geste), neu gezeichnet wird erst danach.
const spalte = sv.querySelector(".sv-spalte");
function zoomen(neu, modus = "", anker = null, zeichnenJetzt = true) {
  neu = Math.max(0.4, Math.min(4, neu));
  passend = modus;
  if (!n) { massstab = neu; groesseSetzen(); return; }
  const cx = anker ? anker[0] : innerWidth / 2, cy = anker ? anker[1] : versatz();
  const yDoc = scrollY + cy;
  let i = aktuelleSeite() - 1;
  if (anker) { for (let k = Math.max(0, i - 3); k < Math.min(n, i + 4); k++) if (seitenTop(k) <= yDoc) i = k; }
  const r0 = seiten[i].el.getBoundingClientRect();
  const relY = (yDoc - seitenTop(i)) / (basisH * massstab), relX = (cx - r0.left) / r0.width;
  massstab = neu;
  groesseSetzen();
  for (let k = 0; k < n; k++) { seiten[k].laeuft = 0; if (seiten[k].gezeichnet) seiten[k].gezeichnet = -1; }
  selbst = performance.now() + 150;
  scrollTo({ top: seitenTop(i) + relY * basisH * massstab - cy, behavior: "instant" });
  const r1 = seiten[i].el.getBoundingClientRect();
  spalte.scrollLeft += r1.left + relX * r1.width - cx;
  if (zeichnenJetzt) neuZeichnen(); else { clearTimeout(zt); zt = setTimeout(neuZeichnen, 180); }
}
let zt = 0;
function neuZeichnen() {
  clearTimeout(zt);
  const a = aktuelleSeite();
  // sichtbare Seiten sofort neu zeichnen, die übrigen beim Hineinscrollen
  for (let i = Math.max(0, a - 3); i < Math.min(n, a + 3); i++) zeichnen(i);
  for (const s of seiten) { nahe.unobserve(s.el); nahe.observe(s.el); }
}
sv.querySelector(".sv-kleiner").addEventListener("click", () => zoomen(massstab / 1.2));
sv.querySelector(".sv-groesser").addEventListener("click", () => zoomen(massstab * 1.2));
// Klick auf die Prozentzahl: Seitenbreite ↔ ganze Seite
zoomWert.addEventListener("click", () => { const art = passend === "breite" ? "seite" : "breite"; zoomen(passendMassstab(art), art); });
let rt = 0;
addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (passend && Math.abs(passendMassstab() - massstab) > 0.01) zoomen(passendMassstab(), passend); else groesseSetzen(); }, 200); });

// Ctrl/Cmd + Mausrad und Trackpad-Geste (Chrome, Firefox, Edge senden die Geste als wheel mit ctrlKey)
const imViewer = (e) => e.target instanceof Element && !!e.target.closest(".sv-spalte, .sv-leiste");
addEventListener("wheel", (e) => {
  if (!(e.ctrlKey || e.metaKey) || !imViewer(e)) return;
  e.preventDefault();
  let d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
  // Mausrad: grobe Rasten (≈ 100 px) → feste Stufe; Trackpad: kleine Werte → stufenlos
  const f = Math.abs(d) >= 50 && Number.isInteger(e.deltaY) ? (d > 0 ? 1 / 1.12 : 1.12) : Math.exp(-Math.max(-60, Math.min(60, d)) * 0.01);
  zoomen(massstab * f, "", [e.clientX, e.clientY], false);
}, { passive: false });
// Safari (macOS): Zwei-Finger-Zoom als GestureEvent; auf Touch-Geräten bleibt das Zoomen des Browsers.
if ("GestureEvent" in window && matchMedia("(pointer: fine)").matches) {
  let start = 1;
  const g = (e) => { if (!imViewer(e)) return false; e.preventDefault(); return true; };
  addEventListener("gesturestart", (e) => { if (g(e)) start = massstab; }, { passive: false });
  addEventListener("gesturechange", (e) => { if (g(e)) zoomen(start * e.scale, "", [e.clientX, e.clientY], false); }, { passive: false });
  addEventListener("gestureend", (e) => { g(e); }, { passive: false });
}
// Tastatur: Ctrl/Cmd + Plus/Minus/0 zoomt das Skript statt der ganzen Website
addEventListener("keydown", (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || document.querySelector("dialog[open]")) return;
  if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomen(massstab * 1.2); }
  else if (e.key === "-") { e.preventDefault(); zoomen(massstab / 1.2); }
  else if (e.key === "0") { e.preventDefault(); zoomen(passendMassstab("breite"), "breite"); }
});

// Vollbild: Browserleisten und Kopfzeile weg, nur Werkzeugleiste und Skript
const vollKnopf = sv.querySelector(".sv-vollbild");
if (vollKnopf) {
  if (!document.fullscreenEnabled) vollKnopf.hidden = true;
  vollKnopf.addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else wurzel.requestFullscreen?.().catch(() => {});
  });
  document.addEventListener("fullscreenchange", () => {
    const an = !!document.fullscreenElement;
    vollKnopf.setAttribute("aria-pressed", an); vollKnopf.setAttribute("aria-label", an ? "Vollbild beenden" : "Vollbild");
    vollKnopf.title = an ? "Vollbild beenden" : "Vollbild";
    kopfZeigen(!an && scrollY < 40);
  });
}

// ---------- Inhaltsverzeichnis ----------
async function zielSeite(dest) {
  try {
    const d = typeof dest === "string" ? await doc.getDestination(dest) : dest;
    if (!d) return 0;
    const seite = (typeof d[0] === "number" ? d[0] : await doc.getPageIndex(d[0])) + 1;
    return { seite, y: d[1]?.name === "XYZ" && typeof d[3] === "number" ? d[3] : null };
  } catch { return 0; }
}
async function inhaltLaden() {
  const outline = await doc.getOutline().catch(() => null);
  if (!outline) { tocKnopf.hidden = true; return; }
  const zeilen = [];
  const lauf = async (liste, ebene) => {
    for (const o of liste) {
      const { seite, y } = (await zielSeite(o.dest)) || {};
      const m = /^([A-Z]|\d+)(\.\d+)*\s+/.exec(o.title);
      zeilen.push({ titel: o.title, seite, y, ebene, nr: m ? m[0].trim() : "" });
      if (ebene < 1 && o.items?.length) await lauf(o.items, ebene + 1);
    }
  };
  await lauf(outline, 0);
  gliederung = zeilen.filter((z) => z.seite);
  toc.innerHTML = '<p class="sv-toc-titel">Inhalt</p><ol>' + gliederung.map((z, k) =>
    `<li class="e${z.ebene}"><a href="#seite=${z.seite}" data-k="${k}"><span>${z.titel.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])}</span><i>${labels?.[z.seite - 1] || z.seite}</i></a></li>`).join("") + "</ol>";
  toc.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-k]"); if (!a) return;
    e.preventDefault(); const z = gliederung[+a.dataset.k]; gehe(z.seite, false, z.y);
    if (innerWidth < 1100) tocUmschalten(false);
  });
  tocMarkieren(aktuelleSeite());
}
function tocMarkieren(a) {
  let k = -1;
  gliederung.forEach((z, j) => { if (z.seite <= a) k = j; });
  toc.querySelectorAll("a.aktiv").forEach((x) => x.classList.remove("aktiv"));
  toc.querySelector(`a[data-k="${k}"]`)?.classList.add("aktiv");
}
function tocUmschalten(an = toc.hidden) {
  toc.hidden = !an; tocKnopf.setAttribute("aria-expanded", String(an)); sv.classList.toggle("toc-offen", an);
  try { localStorage.setItem("p1-skript-inhalt", an ? "1" : "0"); } catch { /* egal */ }
  // Auf breiten Schirmen steht das Verzeichnis neben den Seiten: Seitenbreite neu einpassen
  if (passend && n) requestAnimationFrame(() => { if (Math.abs(passendMassstab() - massstab) > 0.01) zoomen(passendMassstab(), passend); });
  if (an) toc.querySelector("a.aktiv")?.scrollIntoView({ block: "center" });
}
tocKnopf.addEventListener("click", () => tocUmschalten());
// Schmale Schirme: das Verzeichnis liegt über den Seiten und schliesst bei einem Klick daneben
document.addEventListener("pointerdown", (e) => {
  if (!toc.hidden && innerWidth < 1100 && !toc.contains(e.target) && !tocKnopf.contains(e.target)) tocUmschalten(false);
});

// Kapitel und Abschnitt einer Seite aus den Lesezeichen
function ortVon(seite) {
  let kap = null, ab = null;
  for (const z of gliederung) {
    if (z.seite > seite) break;
    if (z.ebene === 0) { kap = z; ab = null; } else if (z.nr) ab = z;
  }
  return { kapitel: kap?.nr || "", abschnitt: ab?.nr || "", titel: (ab || kap)?.titel || "" };
}

// ---------- Ausschnitt und Text einer Stelle ----------
async function sicherGezeichnet(i) {
  if (seiten[i].gezeichnet !== massstab) await zeichnen(i);
}
function zuschneiden(i, r) {
  const s = seiten[i], c = s.canvas;
  if (!c) return "";
  const f = c.width / s.el.clientWidth, pad = 8;
  const x = Math.max(0, (r.x - pad) * f), y = Math.max(0, (r.y - pad) * f);
  const w = Math.min(c.width - x, (r.w + 2 * pad) * f), h = Math.min(c.height - y, (r.h + 2 * pad) * f);
  if (w < 4 || h < 4) return "";
  const k = Math.min(1, 1400 / w, 1400 / h), z = document.createElement("canvas");
  z.width = Math.round(w * k); z.height = Math.round(h * k);
  const g = z.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, z.width, z.height);
  g.drawImage(c, x, y, w, h, 0, 0, z.width, z.height);
  let url = z.toDataURL("image/png");
  if (url.length > 560000) url = z.toDataURL("image/jpeg", 0.88);
  if (url.length > 560000) url = z.toDataURL("image/jpeg", 0.7);
  return url;
}
async function textIn(i, r) {
  const s = seiten[i], page = await seiteHolen(i);
  const vp = page.getViewport({ scale: massstab });
  if (!s.inhalt) s.inhalt = page.getTextContent();
  const tc = await s.inhalt;
  const [ax, ay] = vp.convertToPdfPoint(r.x, r.y), [bx, by] = vp.convertToPdfPoint(r.x + r.w, r.y + r.h);
  const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by);
  let t = "";
  for (const it of tc.items) {
    if (!("str" in it)) continue;
    const ix = it.transform[4], iy = it.transform[5], ih = it.height || Math.abs(it.transform[3]) || 8;
    const mitte = iy + ih * 0.35;
    if (it.str && ix + it.width > x0 && ix < x1 && mitte > y0 && mitte < y1) t += it.str + (it.hasEOL ? "\n" : "");
    else if (it.hasEOL && t && !t.endsWith("\n")) t += "\n";
  }
  return t.replace(/[ \t]+/g, " ").replace(/\n{2,}/g, "\n").trim();
}
function stelleFuer(i, text, bild, art) {
  const seite = i + 1, ort = ortVon(seite), label = labels?.[i];
  return { art: art + (label && label !== String(seite) ? `, gedruckte Seitenzahl ${label}` : ""), text: text.slice(0, 1500), bild,
    link: `${BASIS}skript.html#seite=${seite}`, seite, kapitel: ort.kapitel, abschnitt: ort.abschnitt };
}

// Weg 1: Textauswahl
async function auswahl(range) {
  const el = (range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement)?.closest(".sv-blatt");
  if (!el) return null;
  const i = +el.dataset.seite - 1, b = el.getBoundingClientRect();
  const rects = [...range.getClientRects()].filter((r) => r.width > 0.5 && r.top >= b.top - 2 && r.bottom <= b.bottom + 2);
  const text = range.toString().replace(/\s+/g, " ").trim();
  let bild = "";
  if (rects.length) {
    const x0 = Math.min(...rects.map((r) => r.left)), y0 = Math.min(...rects.map((r) => r.top));
    const x1 = Math.max(...rects.map((r) => r.right)), y1 = Math.max(...rects.map((r) => r.bottom));
    await sicherGezeichnet(i);
    // ganze Zeilenbreite des Satzspiegels mitnehmen, damit Formeln daneben sichtbar bleiben
    // und eine Zeile darüber und darunter als Zusammenhang
    const rand = b.width * 0.1, zeile = Math.max(14, (y1 - y0) / Math.max(1, rects.length) * 1.3);
    bild = zuschneiden(i, { x: Math.min(x0 - b.left, rand), y: y0 - b.top - zeile, w: Math.max(x1 - b.left, b.width - rand) - Math.min(x0 - b.left, rand), h: y1 - y0 + 2 * zeile });
  }
  return stelleFuer(i, text, bild, "Textauswahl");
}

// Weg 2: Rahmen ziehen (mehrere möglich; Lage in Prozent der Seite, damit Zoomen sie nicht verschiebt)
let rahmen = null;
const imModus = () => document.documentElement.classList.contains("mk-skript");
function punkt(el, x, y) { const b = el.getBoundingClientRect(); return { x: Math.max(0, Math.min(b.width, x - b.left)), y: Math.max(0, Math.min(b.height, y - b.top)) }; }
function rahmenStart(blatt, x, y) {
  const p = punkt(blatt, x, y), d = document.createElement("div");
  d.className = "sv-rahmen zieht"; blatt.append(d);
  rahmen = { blatt, p, d, q: p };
  rahmenZiehen(x, y);
}
function rahmenZiehen(x, y) {
  if (!rahmen) return;
  const q = punkt(rahmen.blatt, x, y); rahmen.q = q;
  const r = { x: Math.min(rahmen.p.x, q.x), y: Math.min(rahmen.p.y, q.y), w: Math.abs(q.x - rahmen.p.x), h: Math.abs(q.y - rahmen.p.y) };
  const b = rahmen.blatt.clientWidth, h = rahmen.blatt.clientHeight, pz = (v, g) => (100 * v / g).toFixed(3) + "%";
  Object.assign(rahmen.d.style, { left: pz(r.x, b), top: pz(r.y, h), width: pz(r.w, b), height: pz(r.h, h) });
  rahmen.r = r;
}
async function rahmenEnde() {
  const z = rahmen; rahmen = null;
  if (!z) return;
  if (!z.r || z.r.w < 12 || z.r.h < 8) { z.d.remove(); window.p1Markieren.hinweis(ADAPTER.hilfe); return; }
  const i = +z.blatt.dataset.seite - 1;
  await sicherGezeichnet(i);
  const [text, bild] = [await textIn(i, z.r), zuschneiden(i, z.r)];
  z.d.classList.remove("zieht");
  window.p1Markieren.hinzufuegen("skript", stelleFuer(i, text, bild, "Bereich"), z.d);
}
// Maus und Stift: direkt ziehen
seitenEl.addEventListener("pointerdown", (e) => {
  if (!imModus() || e.pointerType === "touch" || e.button !== 0) return;
  const blatt = e.target.closest(".sv-blatt"); if (!blatt) return;
  e.preventDefault(); seitenEl.setPointerCapture(e.pointerId);
  rahmenStart(blatt, e.clientX, e.clientY);
});
seitenEl.addEventListener("pointermove", (e) => { if (rahmen && e.pointerType !== "touch") rahmenZiehen(e.clientX, e.clientY); });
seitenEl.addEventListener("pointerup", (e) => { if (rahmen && e.pointerType !== "touch") rahmenEnde(); });
// Berührung: kurz halten, dann ziehen (sonst wird gescrollt)
let halten = null;
seitenEl.addEventListener("touchstart", (e) => {
  if (!imModus() || e.touches.length !== 1) { clearTimeout(halten?.t); halten = null; return; }
  const blatt = e.target.closest(".sv-blatt"); if (!blatt) return;
  const t = e.touches[0];
  halten = { x: t.clientX, y: t.clientY, blatt, aktiv: false };
  halten.t = setTimeout(() => {
    if (!halten) return;
    halten.aktiv = true; navigator.vibrate?.(12);
    rahmenStart(blatt, halten.x, halten.y);
  }, 280);
}, { passive: true });
seitenEl.addEventListener("touchmove", (e) => {
  if (!halten) return;
  const t = e.touches[0];
  if (halten.aktiv) { e.preventDefault(); rahmenZiehen(t.clientX, t.clientY); }
  else if (Math.hypot(t.clientX - halten.x, t.clientY - halten.y) > 8) { clearTimeout(halten.t); halten = null; }
}, { passive: false });
seitenEl.addEventListener("touchend", () => {
  if (!halten) return;
  clearTimeout(halten.t);
  const aktiv = halten.aktiv; halten = null;
  if (aktiv) rahmenEnde();
});
seitenEl.addEventListener("contextmenu", (e) => { if (imModus()) e.preventDefault(); });

// ---------- Anmeldung bei markieren.js ----------
const beruehrung = matchMedia("(pointer: coarse)").matches;
const ADAPTER = {
  bereich: () => seitenEl,
  auswahl,
  oeffnen: (l) => window.p1SkriptRm?.oeffnen(l),
  titel: "Markiere die Stellen im Skript",
  hilfe: beruehrung ? "Finger kurz halten, dann einen Rahmen um die Stelle ziehen." : "Mit der Maus einen Rahmen um die Stelle ziehen, etwa um eine Formel oder Abbildung.",
  mehr: beruehrung ? "Für weitere Stellen wieder Finger halten und Rahmen ziehen, auch auf anderen Seiten." : "Weitere Rahmen ziehen, auch auf anderen Seiten.",
  start() { getSelection()?.removeAllRanges(); },
  stopp() { if (rahmen) { rahmen.d.remove(); rahmen = null; } },
};
(function anmelden() { if (window.p1Markieren) window.p1Markieren.skript = ADAPTER; else setTimeout(anmelden, 30); })();

// ---------- Laden ----------
async function laden() {
  const url = sv.dataset.pdf;
  // Schon einmal geladen? Dann liegt das PDF (zum aktuellen Stand) im Browser-Speicher und muss nicht übers Netz.
  const bis = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise((r) => setTimeout(() => r(null), ms))]);
  const stand = await bis(vorab.stand, 1500);
  const daten = await bis(vorab.pdf, 1500);
  const schluessel = stand?.version ? url + "?v=" + stand.version : "";
  try {
    const quelle = daten ? { data: new Uint8Array(daten) } : { url, rangeChunkSize: 131072, disableStream: true, disableAutoFetch: true };
    doc = await pdfjs.getDocument({ ...quelle, isEvalSupported: false, enableXfa: false }).promise;
  } catch (e) {
    sv.querySelector(".sv-vorschau")?.remove();
    ladeEl.innerHTML = 'Das Skript konnte nicht geladen werden. <a href="' + url + '">PDF direkt öffnen</a>';
    return;
  }
  n = doc.numPages; anzahlEl.textContent = n; eingabe.max = n;
  const p1 = await doc.getPage(1), vp = p1.getViewport({ scale: 1 });
  basisB = vp.width; basisH = vp.height;
  labels = await doc.getPageLabels().catch(() => null);
  massstab = passendMassstab();
  groesseSetzen();
  for (let i = 0; i < n; i++) seiteAnlegen(i);
  ladeEl.hidden = true; sv.classList.add("bereit");
  sv.querySelector(".sv-vorschau")?.remove();
  if (!daten && schluessel && window.caches) setTimeout(() => speichern(schluessel), 4000);   // erst wenn die ersten Seiten stehen
  for (const s of seiten) { nahe.observe(s.el); fern.observe(s.el); }
  await inhaltLaden();
  // Inhaltsverzeichnis beim Öffnen des Skripts immer zeigen (schmal als Schublade, die sich nach der Wahl eines Eintrags schliesst),
  // kurz verzögert, damit zuerst das Skript erscheint und das Inhaltsverzeichnis dann hereingleitet
  const h = location.hash;
  const mark = /markieren/.test(h);
  // auf schmalen Bildschirmen im Markiermodus nicht, sonst verdeckt die Schublade die Stelle
  if (!tocKnopf.hidden && !(mark && innerWidth < 1100)) setTimeout(() => { if (toc.hidden) { toc.classList.add("sv-toc-ein"); tocUmschalten(true); } }, 800);
  let m = /seite=(\d+)/.exec(h)?.[1];
  // #abschnitt=3.2 (bzw. 3, A): Anfang dieses Kapitels/Abschnitts laut Lesezeichen des PDFs
  const ab = /abschnitt=([\w.]+)/.exec(h)?.[1];
  const ziel = !m && ab ? gliederung.find((z) => z.nr === decodeURIComponent(ab)) : null;
  if (ziel) { m = ziel.seite; gehe(ziel.seite, false, ziel.y); }
  else if (m) gehe(+m);
  if (mark) {
    history.replaceState(null, "", location.pathname + (m ? "#seite=" + m : ""));
    setTimeout(() => window.p1Markieren?.starten("skript"), 300);
  }
}
// Vollständiges PDF im Hintergrund in den Browser-Speicher legen (ältere Stände ersetzen)
async function speichern(schluessel) {
  try {
    const d = await doc.getData();
    const c = await caches.open("p1-skript");
    for (const k of await c.keys()) await c.delete(k);
    await c.put(schluessel, new Response(d, { headers: { "Content-Type": "application/pdf" } }));
  } catch { /* Speicher voll oder gesperrt: dann eben übers Netz */ }
}
addEventListener("hashchange", () => { const m = /seite=(\d+)/.exec(location.hash); if (m && +m[1] !== aktuelleSeite()) gehe(+m[1]); });
laden();
