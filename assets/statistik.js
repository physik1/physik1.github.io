// Anonyme Nutzungsstatistik: zählt, welche Teile der Seite genutzt werden.
// Keine Cookies, keine Namen, keine IP-Adressen. Eine zufällige Kennung pro Browser-Tab
// (sessionStorage) fasst die Seitenaufrufe eines Besuchs zusammen.
const ZIEL = "https://rueckmeldung.physik1.workers.dev/e";
const seite = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "") || "index";

let sitzung = "";
try {
  sitzung = sessionStorage.getItem("p1-sitzung") || "";
  if (!sitzung) { sitzung = Math.random().toString(36).slice(2, 12); sessionStorage.setItem("p1-sitzung", sitzung); }
} catch { sitzung = Math.random().toString(36).slice(2, 12); }

const schlange = [];
const kurz = (t, n = 120) => String(t ?? "").replace(/\s+/g, " ").trim().slice(0, n);
function melden(typ, ziel = "", wert = "") { schlange.push([typ, kurz(ziel), kurz(wert, 60)]); if (schlange.length >= 25) senden(); }
// Geräte der Betreiber (Verwaltungsschlüssel gespeichert) zählen nicht mit
let betreiber = false;
try { betreiber = !!localStorage.getItem("p1-verwaltung"); } catch {}
// Wer in den Einstellungen die Statistik abschaltet, sendet nichts (wirkt sofort)
const abgeschaltet = () => { try { return JSON.parse(localStorage.getItem("p1-einstellungen"))?.statistik === "aus"; } catch { return false; } };
function senden(ende = false) {
  if (betreiber || abgeschaltet()) { schlange.length = 0; return; }
  if (!schlange.length) return;
  let k = 0; try { k = localStorage.getItem("p1-konto") ? 1 : 0; } catch {}
  const daten = JSON.stringify({ s: sitzung, p: seite, k, e: schlange.splice(0, 40) });
  try {
    if (ende && navigator.sendBeacon) navigator.sendBeacon(ZIEL, daten);
    else fetch(ZIEL, { method: "POST", body: daten, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(() => {});
  } catch { /* Statistik darf nie stören */ }
}
setInterval(senden, 15000);

// Seitenaufruf mit Herkunft und Gerätegrösse
let herkunft = "";
try { const r = document.referrer && new URL(document.referrer); herkunft = r && r.host !== location.host ? r.host : (r ? "intern" : "direkt"); } catch {}
const breite = innerWidth < 700 ? "Handy" : innerWidth < 1100 ? "Tablet" : "Computer";
melden("aufruf", herkunft || "direkt", breite);

// Abschnitt eines Elements (für Fragen ohne Kennung)
const abschnitt = (el) => { let n = el; while (n && n.parentElement && !n.parentElement.classList?.contains("lesen")) n = n.parentElement; let h = n; while (h && !(h.tagName === "H2" && h.id)) h = h.previousElementSibling; return h ? kurz(h.textContent, 80) : ""; };

// Auswahlfragen und Vorhersagen
document.addEventListener("click", (e) => {
  const b = e.target.closest(".mc > ul > li > button");
  if (b) {
    const box = b.closest(".mc"), li = b.parentElement;
    setTimeout(() => melden(box.classList.contains("vorhersage") ? "vorhersage" : "frage",
      box.dataset.id || abschnitt(box), li.classList.contains("richtig") ? "richtig" : "falsch"), 0);
    return;
  }
  const zeigen = e.target.closest(".zahl .zeigen");
  if (zeigen) { const box = zeigen.closest(".zahl"); melden("aufgabe", box.dataset.id || abschnitt(box), "Lösung gezeigt"); return; }
  const dlg = e.target.closest("[data-dialog]");
  if (dlg) {
    const d = document.getElementById(dlg.dataset.dialog);
    const titel = d?.querySelector(".ki-dtitel, h3, h2")?.textContent || dlg.textContent;
    const art = dlg.classList.contains("gz-knopf") ? "genauer" : dlg.classList.contains("ki-karte") ? "kernidee"
      : dlg.classList.contains("fs-herl") ? "formel-herleitung" : /rueckmeldung/.test(dlg.dataset.dialog) ? "rueckmeldung-geoeffnet" : dlg.dataset.dialog === "konto" ? "konto-geoeffnet" : "overlay";
    melden(art, titel);
    return;
  }
  const a = e.target.closest("a[href]");
  if (a) {
    const href = a.getAttribute("href");
    if (/\.pdf(\?|$)/.test(href)) melden("pdf", a.hasAttribute("download") ? "herunterladen" : "öffnen");
    else if (/^https?:/.test(href) && !href.includes(location.host)) melden("link-extern", new URL(href).host);
  }
}, true);

// Rechenaufgaben: Ergebnis nach dem Prüfen ablesen
document.addEventListener("submit", (e) => {
  const box = e.target.closest(".zahl");
  if (box) { setTimeout(() => melden("aufgabe", box.dataset.id || abschnitt(box), box.classList.contains("ok") ? "richtig" : "falsch"), 0); return; }
  const rm = e.target.closest("dialog");
  if (rm && /rueckmeldung/.test(rm.id)) melden("rueckmeldung-gesendet", rm.id === "rueckmeldung-skript" ? "Skript" : "Website");
}, true);

// Aufgeklappte Hinweise, Lösungswege und Herleitungen
document.addEventListener("toggle", (e) => {
  const d = e.target;
  if (d.tagName !== "DETAILS" || !d.open) return;
  const art = d.classList.contains("tipp") ? "hinweis" : d.classList.contains("loesung") ? "loesungsweg" : "aufgeklappt";
  const ue = d.closest(".uebung");
  melden(art, (ue?.querySelector("h3, .ue-titel")?.textContent || abschnitt(d)) + " · " + kurz(d.querySelector("summary")?.textContent, 40));
}, true);

// Simulationen: gesehen (mind. 3 s im Bild) und bedient (erste Eingabe)
const simTitel = (s) => (s.dataset.nr ? s.dataset.nr + " " : "") + kurz(s.querySelector("h3, .sim-titel, figcaption b, figcaption")?.textContent || s.dataset.sim, 70);
const bedient = new Set(), gesehen = new Set();
["pointerdown", "input", "change", "keydown"].forEach((t) => document.addEventListener(t, (e) => {
  const s = e.target.closest?.(".sim"); if (!s || bedient.has(s)) return;
  bedient.add(s); melden("sim-bedient", simTitel(s));
}, true));
if ("IntersectionObserver" in window) {
  const zeiten = new Map();
  const io = new IntersectionObserver((eintraege) => {
    for (const e of eintraege) {
      const s = e.target;
      if (e.isIntersecting) zeiten.set(s, setTimeout(() => { if (!gesehen.has(s)) { gesehen.add(s); melden("sim-gesehen", simTitel(s)); } io.unobserve(s); }, 3000));
      else clearTimeout(zeiten.get(s));
    }
  }, { threshold: 0.5 });
  document.querySelectorAll(".sim").forEach((s) => io.observe(s));
}

// Formelsammlung: Suche und Rechner
let suchTimer;
document.addEventListener("input", (e) => {
  if (e.target.matches?.(".fs-suche input, input[type=search]")) {
    clearTimeout(suchTimer);
    suchTimer = setTimeout(() => { const q = e.target.value.trim(); if (q.length >= 3) melden("suche", q.toLowerCase()); }, 1500);
  }
  const r = e.target.closest?.(".fs-rechner");
  if (r && !r.dataset.gezaehlt) { r.dataset.gezaehlt = "1"; melden("rechner", r.closest("[id]")?.id || ""); }
}, true);

// Gelesene Abschnitte, Scrolltiefe und aktive Verweildauer
const gelesen = new Set();
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { gelesen.add(e.target); io.unobserve(e.target); melden("abschnitt", kurz(e.target.textContent, 80)); } }), { rootMargin: "0px 0px -40% 0px" });
  document.querySelectorAll(".lesen > h2[id], .startseite section > h2").forEach((h) => io.observe(h));
}
let tiefe = 0, aktiv = 0, letzte = Date.now(), zuletztAktiv = Date.now();
const regung = () => { zuletztAktiv = Date.now(); };
["scroll", "pointermove", "pointerdown", "keydown", "wheel", "touchstart"].forEach((t) => addEventListener(t, regung, { passive: true }));
addEventListener("scroll", () => {
  const h = document.documentElement.scrollHeight - innerHeight;
  if (h > 0) tiefe = Math.max(tiefe, Math.min(100, Math.round(100 * scrollY / h)));
}, { passive: true });
setInterval(() => {
  const jetzt = Date.now();
  if (!document.hidden && jetzt - zuletztAktiv < 60000) aktiv += jetzt - letzte;
  letzte = jetzt;
}, 5000);
let gemeldet = 0, gemeldeteTiefe = -1;
function zwischenstand() {
  const d = Math.round((aktiv - gemeldet) / 1000);
  if (d > 0) { melden("verweildauer", seite, String(d)); gemeldet += d * 1000; }
  if (tiefe > gemeldeteTiefe) { melden("scrolltiefe", seite, String(tiefe)); gemeldeteTiefe = tiefe; }
  senden(true);
}
addEventListener("pagehide", zwischenstand);
document.addEventListener("visibilitychange", () => { if (document.hidden) zwischenstand(); });
