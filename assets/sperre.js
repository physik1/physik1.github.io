// Bereiche für Besucher ausblenden (in der Verwaltung einstellbar, Reiter «Sichtbarkeit»).
// Das ist bewusst nur ein Ausblenden: Die Seiten liegen öffentlich auf GitHub Pages.
// Admins sehen alles; die Leiste unter dem Kopf zeigt, was Besucher nicht sehen,
// und schaltet auf Wunsch die Besucheransicht ein (nur in diesem Tab).
const API = "https://rueckmeldung.physik1.workers.dev";
const CACHE = "p1-sperre", VORSCHAU = "p1-sperre-vorschau";
const KAPITEL = ["einfuehrung", "kinematik", "dynamik", "erhaltungsgroessen", "starre-koerper", "schwingungen", "thermodynamik"];
const KAP_BEREICHE = [...KAPITEL.map((k) => "kap-" + k), "mathematik"];
const INHALT = [...KAP_BEREICHE, "simulationen", "fragen"];
const NAMEN = {
  "kap-einfuehrung": "Kapitel 1", "kap-kinematik": "Kapitel 2", "kap-dynamik": "Kapitel 3", "kap-erhaltungsgroessen": "Kapitel 4",
  "kap-starre-koerper": "Kapitel 5", "kap-schwingungen": "Kapitel 6", "kap-thermodynamik": "Kapitel 7", mathematik: "Mathematische Werkzeuge",
  simulationen: "Simulationen", fragen: "Kontrollfragen und Übungen", formelsammlung: "Formelsammlung", skript: "Skript-PDF", forum: "Forum",
};
// Abschnitte der Startseite, die zu einem Bereich gehören («*» = sobald ein Lerninhalt ausgeblendet ist)
const START = [[".kennzahlen", "*"], [".lernweg", "*"], [".galerie", "simulationen"], [".formeln-kurs", "formelsammlung"],
  [".pruefung", "fragen"], [".hinweise", "*"], ["section.skript", "skript"], [".einstieg .ein-text", "alle-kapitel"]];
const ANKER = { "galerie-titel": "simulationen", "formeln-titel": "formelsammlung", "pruefung-titel": "fragen", "skript-titel": "skript",
  "lernweg-titel": "*", kapitel: "alle-kapitel", uebungen: "fragen", benutzung: "*", darstellung: "*" };

const d = document.documentElement;
const seite = (location.pathname.split("/").pop() || "index.html").replace(/\.html$/, "") || "index";
const lesen = (k, s = localStorage) => { try { return JSON.parse(s.getItem(k)); } catch { return null; } };
const kontoDaten = () => { const k = lesen("p1-konto"); return k && k.token && (!k.ablauf || k.ablauf > Date.now()) ? k : null; };
// Zugang nur mit ETH-Login: ETH-Konten und Admins (Google oder ETH) kommen durch
const ethZugang = () => { const k = kontoDaten(); try { return !!(k && (k.eth || k.admin)) || !!localStorage.getItem("p1-verwaltung"); } catch { return false; } };
const istAdmin = () => { try { return !!lesen("p1-konto")?.admin || !!localStorage.getItem("p1-verwaltung"); } catch { return false; } };
const vorschau = () => { try { return sessionStorage.getItem(VORSCHAU) === "1"; } catch { return false; } };
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

let gesperrt = new Set();
function zu(b) {
  if (b === "*") return INHALT.some((x) => gesperrt.has(x));
  if (b === "alle-kapitel") return KAP_BEREICHE.every((x) => gesperrt.has(x));
  return gesperrt.has(b);
}
const weg = (el) => { if (el) el.setAttribute("data-gesperrt", ""); };
const sichtbar = (el) => !el.closest("[data-gesperrt]");

function seitenBereich(name) {
  if (KAPITEL.includes(name)) return "kap-" + name;
  return { mathematik: "mathematik", formelsammlung: "formelsammlung", forum: "forum", skript: "skript" }[name] || null;
}
function bereicheVon(href) {
  let u; try { u = new URL(href, location.href); } catch { return []; }
  if (u.origin !== location.origin) return [];
  if (/\/skript\/.+\.pdf$/.test(u.pathname)) return ["skript"];
  const name = (u.pathname.split("/").pop() || "index.html").replace(/\.html$/, "") || "index";
  const b = [], h = u.hash.slice(1);
  const sb = seitenBereich(name); if (sb) b.push(sb);
  if (/^sim-/.test(h)) b.push("simulationen");
  if (/^ue-/.test(h) || h === "uebungen") b.push("fragen");
  if (name === "index" && ANKER[h]) b.push(ANKER[h]);
  return b;
}

function linkAus(a) {
  const karte = a.closest("li.kkarte, li.gk, article.schau");
  if (karte) return weg(karte);
  if (a.closest(".kopf, .fuss, .kk-abschnitte, .seitenleiste li")) return weg(a.closest("li") || a);
  if (a.closest(".seitenleiste") || a.matches(".knopf, .kk-formeln, .schau-link, .sk-stapel, .leiste-formeln")) return weg(a);
  // Verweis im Fliesstext: Text bleibt, Link entfällt
  a.removeAttribute("href"); a.classList.add("sperr-link"); a.removeAttribute("target");
}

function seiteSperren(text) {
  for (const el of document.body.children) {
    if (el.matches(".kopf, .nav-schleier, .fuss, dialog, script, .rm-knopf, .sperr-leiste")) continue;
    weg(el);
  }
  const knoepfe = [['<a class="knopf primaer" href="index.html">Zur Startseite</a>', true],
    ['<a class="knopf" href="skript/Physik1_Skript.pdf" target="_blank" rel="noopener">Skript als PDF</a>', !zu("skript")],
    ['<a class="knopf" href="forum.html">Forum</a>', !zu("forum") && seite !== "forum"]].filter(([, ja]) => ja).map(([k]) => k).join("");
  const m = document.createElement("main");
  m.className = "sperr-seite";
  m.innerHTML = `<div class="sperr-karte"><p class="sperr-kz">Physik I</p><h1>Dieser Bereich ist zurzeit nicht verfügbar</h1>
    <p>${esc(text) || "Der Inhalt ist vorübergehend ausgeblendet und wird später wieder freigegeben."}</p>
    <p class="sperr-knoepfe">${knoepfe}</p></div>`;
  (document.querySelector(".fuss") ? document.querySelector(".fuss").before(m) : document.body.append(m));
}

function torSperren() {
  const k = kontoDaten();
  d.setAttribute("data-tor", "");
  for (const el of document.body.children) {
    if (el.matches(".kopf, .nav-schleier, dialog, script, .sperr-leiste")) continue;
    weg(el);
  }
  document.querySelectorAll(".kopf .kapitelnav, .kopf .kopf-forum, .kopf .menue-knopf").forEach(weg);
  const zurueck = location.pathname.split("/").pop() || "index.html";
  const m = document.createElement("main");
  m.className = "sperr-seite";
  m.innerHTML = `<div class="sperr-karte"><p class="sperr-kz">Physik I</p><h1>Zugang nur mit ETH-Login</h1>
    <p>Diese Website ist zurzeit nur für Angehörige der ETH Zürich zugänglich. Bitte melde dich mit deinem ETH-Konto an.</p>
    ${k && !k.eth ? "<p>Du bist mit einem anderen Konto angemeldet. Für den Zugang braucht es den ETH-Login.</p>" : ""}
    <p class="sperr-knoepfe"><a class="knopf primaer" href="${API}/eduid/start?zurueck=${encodeURIComponent(zurueck + location.search)}">Mit ETH-Login anmelden</a></p>
    <p class="sperr-klein">Gespeichert wird nur eine anonyme Kennung, kein Name und keine E-Mail-Adresse. <a href="datenschutz.html">Datenschutz</a></p></div>`;
  document.body.append(m);
}

function aufraeumen() {
  // Kapitelreihe, Schaufenster, Galerie: leer → ganzer Block weg
  document.querySelectorAll("ol.inhalt.karten").forEach((ol) => {
    if ([...ol.children].every((li) => !sichtbar(li))) {
      const reihe = ol.closest(".reihe"); weg(reihe);
      if (reihe?.nextElementSibling?.matches(".reihe-pfeile")) weg(reihe.nextElementSibling);
      weg(document.getElementById("kapitel"));
    }
  });
  document.querySelectorAll("section.schaufenster").forEach((s) => { if ([...s.querySelectorAll("article.schau")].every((a) => !sichtbar(a))) weg(s); });
  document.querySelectorAll(".gk-liste").forEach((ol) => { if ([...ol.children].every((li) => !sichtbar(li))) weg(ol.closest("section")); });
  document.querySelectorAll(".ein-knoepfe").forEach((p) => { if ([...p.querySelectorAll("a")].every((a) => !sichtbar(a))) weg(p); });
  // Kapitelmenü im Kopf: Zwischenüberschriften ohne Einträge, leere Spalten, leeres Menü
  document.querySelectorAll(".nk-spalte").forEach((sp) => {
    let kopf = null, voll = false;
    const fertig = () => { if (kopf && !voll) weg(kopf); };
    for (const el of sp.children) {
      if (el.matches(".nk-kopf")) { fertig(); kopf = el; voll = false; } else if (el.matches("a") && sichtbar(el)) voll = true;
    }
    fertig();
    if ([...sp.querySelectorAll("a")].every((a) => !sichtbar(a))) weg(sp);
  });
  // Kapitelmenü weg, sobald alle Kapitel ausgeblendet sind (Forum und Skript stehen ohnehin im Kopf)
  document.querySelectorAll(".nav-kap").forEach((n) => { if ([...n.querySelectorAll(".nk-haupt a, a.nk-mathe")].every((a) => !sichtbar(a))) weg(n); });
  document.querySelectorAll(".fuss .innen > div").forEach((sp) => { const li = sp.querySelectorAll("li"); if (li.length && [...li].every((x) => !sichtbar(x))) weg(sp); });
}

function anwenden(cfg) {
  gesperrt = new Set(cfg.bereiche || []);
  const sb = seitenBereich(seite);
  if (sb && zu(sb)) seiteSperren(cfg.text);
  document.querySelectorAll("a[href]").forEach((a) => { if (bereicheVon(a.getAttribute("href")).some(zu)) linkAus(a); });
  if (seite === "index") START.forEach(([sel, b]) => { if (zu(b)) document.querySelectorAll(sel).forEach(weg); });
  if (zu("simulationen")) document.querySelectorAll(".sim, .kk-sims").forEach((s) => {
    weg(s); const n = s.nextElementSibling; if (n?.matches("p.aufgabe")) weg(n);
  });
  if (zu("fragen")) {
    document.querySelectorAll(".kontrolle, .mc, .zahl, section.uebung, .fortschritt, .gesamtstand, .kk-fragen, li[data-ziel=uebungen]").forEach(weg);
    const h = document.getElementById("uebungen");
    if (h?.matches("h2")) { weg(h); for (let n = h.nextElementSibling; n && !n.matches("h2"); n = n.nextElementSibling) weg(n); }
  }
  if (zu("skript")) document.querySelectorAll('[data-dialog="rueckmeldung-skript"], .kk-pdf').forEach(weg);
  aufraeumen();
  // Hinweis für Besucher auf der Startseite
  if (seite === "index" && cfg.text && gesperrt.size) {
    const p = document.createElement("div");
    p.className = "sperr-hinweis"; p.setAttribute("role", "note"); p.textContent = cfg.text;
    document.querySelector(".einstieg")?.append(p);
  }
}

function leiste(cfg, alsBesucher) {
  document.querySelector(".sperr-leiste")?.remove();
  const alleKap = KAP_BEREICHE.every((b) => cfg.bereiche?.includes(b));
  const nurEth = cfg.bereiche?.includes("nur-eth");
  const liste = [...(alleKap ? ["alle Kapitel und die Mathematischen Werkzeuge"] : []),
    ...(cfg.bereiche || []).filter((b) => !(alleKap && KAP_BEREICHE.includes(b))).map((b) => NAMEN[b]).filter(Boolean)];
  if (!liste.length && !nurEth) return;
  const el = document.createElement("div");
  el.className = "sperr-leiste" + (alsBesucher ? " vorschau" : "");
  const sb = seitenBereich(seite);
  const dieseSeite = sb && cfg.bereiche.includes(sb);
  el.innerHTML = `<div class="sl-innen"><span class="sl-marke">${alsBesucher ? "Besucheransicht" : "Admin-Ansicht"}</span>
    <span class="sl-text">${alsBesucher ? "So sehen Besucher die Website." : `${nurEth ? "<b>Zugang nur mit ETH-Login.</b> " : ""}${dieseSeite ? "<b>Diese Seite ist für Besucher ausgeblendet.</b> " : ""}${liste.length ? `Für Besucher ausgeblendet: ${esc(liste.join(", "))}.` : ""}`}</span>
    <span class="sl-knoepfe"><button type="button" class="sl-wechsel">${alsBesucher ? "Zur Admin-Ansicht" : "Als Besucher ansehen"}</button>
    <a href="verwaltung.html#sichtbarkeit">Ändern</a></span></div>`;
  el.querySelector(".sl-wechsel").addEventListener("click", () => {
    try { alsBesucher ? sessionStorage.removeItem(VORSCHAU) : sessionStorage.setItem(VORSCHAU, "1"); } catch {}
    location.reload();
  });
  (document.querySelector(".kopf") || document.body.firstElementChild).after(el);
}

const schluessel = (c) => JSON.stringify([(c?.bereiche || []).slice().sort(), c?.text || ""]);
let angewendet = null;
function zeigen(cfg) {
  const admin = istAdmin(), alsBesucher = admin && vorschau();
  const tor = (cfg.bereiche || []).includes("nur-eth") && (alsBesucher || !ethZugang()) && !["datenschutz", "verwaltung"].includes(seite);
  if (tor) torSperren();
  else if (!admin || alsBesucher) anwenden(cfg);
  if (admin && seite !== "verwaltung") leiste(cfg, alsBesucher);
  angewendet = schluessel(cfg);
  d.removeAttribute("data-sperre-warten");
}

const cache = lesen(CACHE);
if (cache) zeigen(cache);
(async () => {
  let frisch = null;
  try { frisch = await (window.p1Sperre || fetch(API + "/sperre").then((r) => r.json())); } catch {}
  if (!frisch?.ok) { if (!cache) zeigen({ bereiche: [] }); return; }
  const cfg = { bereiche: frisch.bereiche || [], text: frisch.text || "", zeit: frisch.zeit || 0 };
  try { localStorage.setItem(CACHE, JSON.stringify(cfg)); } catch {}
  if (angewendet === null) return zeigen(cfg);
  if (schluessel(cfg) === angewendet) return;
  // Einstellung hat sich seit dem letzten Besuch geändert
  if (istAdmin() && !vorschau()) leiste(cfg, false); else location.reload();
})();

// Nach An- oder Abmelden: Zugang neu prüfen
let zugangVorher = ethZugang();
addEventListener("p1-konto-geaendert", () => {
  const jetzt = ethZugang();
  if (jetzt !== zugangVorher && (lesen(CACHE)?.bereiche || []).includes("nur-eth")) location.reload();
  zugangVorher = jetzt;
});

// Verwaltung: nach dem Speichern sofort übernehmen
addEventListener("p1-sperre", (e) => { try { localStorage.setItem(CACHE, JSON.stringify(e.detail)); } catch {} });
