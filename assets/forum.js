// Forum: Fragen und Diskussionen zum Stoff. Lesen öffentlich, Schreiben mit Anmeldung.
// Ansicht über den Hash: #kategorie=…  bzw.  #b=ID (ein Thema mit Antworten).
import { API, api, konto, kontoName } from "./konto.js?v=d03158c7";

// Bereiche kommen vom Server (Admins legen sie in der Verwaltung an)
let BEREICHE = [];
let KAT = {};
const bereich = (slug) => BEREICHE.find((b) => b.slug === slug);
const stimmeText = (kat) => bereich(kat)?.stimme || "Hilfreich";
function bereicheSetzen(liste) { if (liste) { BEREICHE = liste; KAT = Object.fromEntries(liste.map((b) => [b.slug, b.titel])); } }
const SORT = [["aktiv", "Aktiv"], ["neu", "Neu"], ["top", "Hilfreich"], ["offen", "Unbeantwortet"]];
const wurzel = document.getElementById("forum");
const zustand = { kategorie: "", sort: "aktiv", q: "", seite: 0 };
let ich = null, admin = false;

const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function zeit(ms) {
  const s = (Date.now() - ms) / 1000;
  if (s < 60) return "gerade eben";
  if (s < 3600) return `vor ${Math.floor(s / 60)} min`;
  if (s < 86400) return `vor ${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) { const d = Math.floor(s / 86400); return d === 1 ? "gestern" : `vor ${d} Tagen`; }
  return new Date(ms).toLocaleDateString("de-CH", { day: "numeric", month: "short", year: "numeric" });
}
// Text sicher setzen: Absätze, Zeilenumbrüche, Links; Formeln mit $…$ oder $$…$$ setzt KaTeX
function textHtml(t) {
  return esc(t).split(/\n{2,}/).map((abs) => "<p>" + abs
    .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" rel="nofollow noopener ugc" target="_blank">$1</a>')
    .replace(/\n/g, "<br>") + "</p>").join("");
}
function formeln(el) {
  const los = () => window.renderMathInElement?.(el, {
    delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }, { left: "\\(", right: "\\)", display: false }],
    throwOnError: false,
  });
  if (window.renderMathInElement) los(); else addEventListener("load", los, { once: true });
}
async function holen(pfad, opt) {
  const r = await api(pfad, opt);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.fehler || "Der Server ist gerade nicht erreichbar.");
  return j;
}
const post = (pfad, daten) => holen(pfad, { method: "POST", body: JSON.stringify(daten), headers: { "Content-Type": "text/plain" } });
// Schreiben im Forum: direkt zum ETH-Login (Google-Konten können nur lesen; Admins melden sich über das Konto-Symbol an)
const anmelden = () => { location.href = `${API}/eduid/start?zurueck=${encodeURIComponent(location.pathname + location.search)}`; };

// ---------- Liste ----------
async function liste() {
  const p = new URLSearchParams({ sort: zustand.sort, seite: zustand.seite });
  if (zustand.kategorie) p.set("kategorie", zustand.kategorie);
  if (zustand.q) p.set("q", zustand.q);
  wurzel.querySelector(".fo-liste").innerHTML = '<p class="fo-leer">Wird geladen …</p>';
  let j;
  try { j = await holen("/forum?" + p); } catch (e) { wurzel.querySelector(".fo-liste").innerHTML = `<p class="fo-leer">Das Forum ist im Moment nicht erreichbar. Bitte später nochmals versuchen.</p>`; return; }
  ich = j.ich; admin = j.admin; bereicheSetzen(j.bereiche);
  if (freiWunsch && ich) { freiWunsch = false; if (!ich.freigeschaltet && ich.darf !== false) freischaltDialog(true); }
  const zahl = Object.fromEntries(j.zahlen.map((z) => [z.kategorie, z.n]));
  // Übersicht der Bereiche über der Liste (nur in «Alle Themen», erste Seite, ohne Suche)
  const ueb = wurzel.querySelector(".fo-bereiche");
  ueb.hidden = !!(zustand.kategorie || zustand.q || zustand.seite);
  ueb.innerHTML = BEREICHE.map((b) => `<li><button type="button" data-kat="${esc(b.slug)}"><span class="fb-t">${esc(b.titel)}</span>${b.beschreibung ? `<span class="fb-b">${esc(b.beschreibung)}</span>` : ""}<span class="fb-n">${zahl[b.slug] || 0} ${zahl[b.slug] === 1 ? "Diskussion" : "Diskussionen"}</span></button></li>`).join("");
  const gesamt = j.zahlen.reduce((s, z) => s + z.n, 0);
  wurzel.querySelector(".fo-kategorien").innerHTML = [["", "Alle Themen", gesamt], ...Object.entries(KAT).map(([k, n]) => [k, n, zahl[k] || 0])]
    .map(([k, n, z]) => `<li><button type="button" data-kat="${k}"${k === zustand.kategorie ? ' aria-current="true"' : ""}><span>${esc(n)}</span><span class="fo-z">${z}</span></button></li>`).join("");
  wurzel.querySelector(".fo-titel-kat").textContent = zustand.kategorie ? KAT[zustand.kategorie] : "Alle Themen";
  const besch = wurzel.querySelector(".fo-beschreibung");
  besch.textContent = bereich(zustand.kategorie)?.beschreibung || ""; besch.hidden = !besch.textContent;
  let leiste = wurzel.querySelector(".fo-admin-leiste");
  if (!leiste) { leiste = document.createElement("div"); leiste.className = "fo-admin-leiste"; besch.after(leiste); }
  leiste.hidden = !admin;
  leiste.innerHTML = admin ? `<span class="fo-admin-marke">${HAKEN}Admin</span><button type="button" class="knopf leise fo-thema-neu">Neues Thema anlegen</button>`
    + (zustand.kategorie ? `<button type="button" class="knopf leise fo-thema-bearbeiten">Thema bearbeiten</button>${zustand.kategorie !== "allgemein" ? '<button type="button" class="knopf leise fo-thema-loeschen">Thema löschen</button>' : ""}` : "") : "";
  wurzel.querySelector(".fo-listentitel").textContent = zustand.kategorie || zustand.q ? "" : "Neueste Diskussionen";
  const ul = wurzel.querySelector(".fo-liste");
  if (!j.beitraege.length) {
    ul.innerHTML = `<p class="fo-leer">${zustand.q ? "Keine Treffer." : "Noch keine Diskussionen in diesem Thema. Eröffne die erste mit «Neue Diskussion»."}</p>`;
  } else {
    ul.innerHTML = j.beitraege.map((b) => `<li class="fo-eintrag${b.versteckt ? " fo-versteckt" : ""}"><a href="#b=${b.id}">
      <span class="fo-zahlen"><span class="fo-antw${b.geloest ? " geloest" : ""}" title="${b.geloest ? "Gelöst" : "Antworten"}"><b>${b.antworten}</b>${b.geloest ? "gelöst" : b.antworten === 1 ? "Antwort" : "Antworten"}</span></span>
      <span class="fo-inhalt"><span class="fo-et">${esc(b.titel)}</span>
      <span class="fo-auszug">${esc(b.auszug.replace(/\s+/g, " "))}</span>
      <span class="fo-meta"><span class="fo-kat">${esc(KAT[b.kategorie] || "")}</span><span>${wer(b)}</span><span>${zeit(b.letzte)}</span>${b.punkte ? `<span>${b.punkte} × ${esc(stimmeText(b.kategorie))}</span>` : ""}${b.versteckt ? "<span>ausgeblendet</span>" : ""}</span></span>
    </a></li>`).join("") + (j.weiter || zustand.seite ? `<li class="fo-seiten">${zustand.seite ? '<button type="button" class="knopf" data-seite="-1">Neuere</button>' : ""}${j.weiter ? '<button type="button" class="knopf" data-seite="1">Ältere</button>' : ""}</li>` : "");
    formeln(ul);
  }
  kopfzeile();
}

// Admins: Verifiziert-Häkchen direkt am Namen, Rolle als Abzeichen
const HAKEN = '<svg class="fo-verifiziert" viewBox="0 0 20 20" role="img" aria-label="Verifiziert"><title>Verifiziert: Admin dieser Website</title><path d="M10 1.6l2.1 1.5 2.6-.1.8 2.5 2.1 1.5-.8 2.5.8 2.5-2.1 1.5-.8 2.5-2.6-.1L10 18.4l-2.1-1.5-2.6.1-.8-2.5-2.1-1.5.8-2.5-.8-2.5 2.1-1.5.8-2.5 2.6.1z" fill="currentColor"/><path d="M6.6 10.2l2.3 2.3 4.6-4.7" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const wer = (x) => esc(x.name || "") + (x.rolle ? `${HAKEN} <span class="fo-rolle">${esc(x.rolle)}</span>` : "");
function kopfzeile() {
  const box = wurzel.querySelector(".fo-ich");
  box.classList.toggle("mit-karte", !!(konto() && ich && !ich.gesperrt && !ich.freigeschaltet && ich.darf !== false));
  if (!konto()) {
    box.innerHTML = 'Lesen ist offen. Zum Schreiben mit dem <button type="button" class="textknopf fo-anmelden">ETH-Login anmelden</button>.';
  } else if (ich?.darf === false) {
    box.innerHTML = 'Lesen ist offen. Im Forum schreiben geht nur mit dem <button type="button" class="textknopf fo-anmelden">ETH-Login</button>.';
  } else if (ich?.gesperrt) {
    box.textContent = "Dein Konto ist für das Forum gesperrt.";
  } else if (ich && !ich.freigeschaltet) {
    box.innerHTML = `<span class="fo-frei-karte"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v11H11l-4.5 3.5v-3.5H4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.5 11l2.2 2.2 4.8-4.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="fo-frei-text"><b>Forum freischalten</b><span>Einmal die Regeln bestätigen und einen Benutzernamen wählen, dann kannst du Diskussionen eröffnen und antworten.</span></span>
      <button type="button" class="knopf primaer fo-freischalten-knopf">Jetzt freischalten</button></span>`;
  } else {
    box.innerHTML = (ich?.name ? `Du schreibst als <b>${wer(ich)}</b>. ` : ich?.admin ? "Noch kein Name hinterlegt. " : "Beim ersten Beitrag erhältst du automatisch einen Namen. ")
      + (ich?.admin ? (ich.nameSetzbar ? `<button type="button" class="textknopf fo-adminname">${ich?.name ? "Name und Rolle ändern" : "Name und Rolle festlegen"}</button>` : "")
        : `<button type="button" class="textknopf fo-name-wahl">${ich?.name ? "Namen ändern" : "Eigenen Namen wählen"}</button>`);
  }
}

// Name in den Einstellungen geändert: Anzeige im Forum nachführen
addEventListener("p1-forumname", (e) => { if (!ich) return; ich = { ...ich, name: e.detail.name, ...(e.detail.rolle ? { rolle: e.detail.rolle } : {}) }; kopfzeile(); });

function namensformular() {
  const box = wurzel.querySelector(".fo-ich");
  box.innerHTML = `<form class="fo-namenform">
    <label for="fo-name-eingabe">${ich?.admin ? "Name und Rolle im Forum" : "Benutzername im Forum"}</label>
    <div class="fo-namenzeile">
      <input id="fo-name-eingabe" name="name" maxlength="${ich?.admin ? 48 : 24}" minlength="3"${ich?.admin ? ' placeholder="z. B. Prof. Dr. Anna Muster"' : ""} autocomplete="off" spellcheck="false" value="${esc(ich?.name || "")}" required>
      ${ich?.admin ? `<input name="rolle" maxlength="24" autocomplete="off" value="${esc(ich.rolle || "Admin")}" aria-label="Rolle" title="Rolle, erscheint als Abzeichen neben dem Namen" class="fo-rolle-eingabe">` : ""}
      <button type="submit" class="knopf primaer">Speichern</button>
      ${ich?.admin ? "" : '<button type="button" class="knopf leise fo-name">Zufälligen Namen erzeugen</button>'}
      <button type="button" class="textknopf fo-name-abbruch">Abbrechen</button>
    </div>
    ${ich?.admin ? '<p class="fo-namenregeln">Als Admin schreibst du unter deinem eigenen Namen; die Rolle (z. B. Admin, Dozentin, Assistenz) erscheint als Abzeichen neben jedem deiner Beiträge.</p>' : ""}
    <p class="fo-namenregeln"${ich?.admin ? " hidden" : ""}>3 bis 24 Zeichen: Buchstaben, Ziffern, Leerzeichen, Punkt, Bindestrich, Unterstrich. <strong>Verwende nicht deinen echten Namen, auch nicht teilweise oder abgewandelt</strong>, und keine persönlichen Daten. Keine Beleidigungen. Keine Rollen oder Titel vortäuschen (z. B. Admin, Prof., Dr., Tutor, Assistenz, ETH, offiziell) und keine Namen von Admins verwenden: echte Rollen erscheinen als Abzeichen. Ein eigener Name lässt sich einmal pro Woche ändern; er erscheint auch bei deinen bisherigen Beiträgen.</p>
    <p class="fo-namenfehler" role="alert"></p>
  </form>`;
  const form = box.querySelector("form");
  form.querySelector("input").focus();
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fehler = form.querySelector(".fo-namenfehler");
    fehler.textContent = "";
    try {
      if (ich?.admin) {
        await post("/admin/forumname", { name: form.name.value, rolle: form.rolle.value });
        ich = { ...ich, name: form.name.value.replace(/\s+/g, " ").trim(), rolle: form.rolle.value.trim() || "Admin", nameSetzbar: true }; kopfzeile(); route(); kontoName(ich.name);
        return;
      }
      const j = await post("/forum/ich", { name: form.name.value });
      ich = { ...(ich || {}), name: j.name, rolle: j.rolle ?? ich?.rolle }; kopfzeile(); route(); kontoName(j.name);
    } catch (err) { fehler.textContent = err.message; }
  });
}

// ---------- Thema ----------
async function thema(id) {
  const ansicht = wurzel.querySelector(".fo-thema");
  ansicht.innerHTML = '<p class="fo-leer">Wird geladen …</p>';
  let j;
  try { j = await holen("/forum/b/" + id); } catch (e) { ansicht.innerHTML = `<p><a href="#" class="fo-zurueck">‹ Alle Themen</a></p><p class="fo-leer">${esc(e.message)}</p>`; return; }
  ich = j.ich; admin = j.admin; bereicheSetzen(j.bereiche);
  const seitenliste = wurzel.querySelector(".fo-kategorien");
  if (!seitenliste.children.length) seitenliste.innerHTML = [["", "Alle Themen"], ...Object.entries(KAT)]
    .map(([k, n]) => `<li><button type="button" data-kat="${k}"${k === j.beitrag.kategorie ? ' aria-current="true"' : ""}><span>${esc(n)}</span><span class="fo-z"></span></button></li>`).join("");
  const b = j.beitrag, gestimmt = new Set(j.gestimmt);
  const aktionen = (art, x) => `<div class="fo-aktionen">
    <button type="button" class="fo-hilfreich${gestimmt.has(art + x.id) ? " an" : ""}" data-art="${art}" data-id="${x.id}"${x.eigen ? " disabled" : ""} aria-pressed="${gestimmt.has(art + x.id)}">
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4l5 6h-3.2v6H8.2v-6H5z" fill="currentColor"/></svg>${art === "b" ? stimmeText(b.kategorie) : "Hilfreich"} <span>${x.punkte}</span></button>
    ${art === "a" && b.eigen ? `<button type="button" class="fo-loesung" data-id="${x.id}">${b.loesung === x.id ? "Lösung aufheben" : "Als Lösung markieren"}</button>` : ""}
    ${art === "a" ? `<button type="button" class="fo-antworten-knopf" data-id="${x.id}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 5L3.5 9.5 8 14M4 9.5h7.5a5 5 0 0 1 5 5v1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>Antworten</button>` : ""}
    ${!x.eigen ? `<button type="button" class="fo-melden" data-art="${art}" data-id="${x.id}">Melden</button>` : ""}
    ${x.eigen || admin ? `<button type="button" class="fo-loeschen" data-art="${art}" data-id="${x.id}">Löschen</button>` : ""}
    ${admin && x.versteckt ? `<button type="button" class="fo-freigeben" data-art="${art}" data-id="${x.id}">Freigeben</button>` : ""}
    ${admin && !x.eigen && !x.rolle ? `<button type="button" class="fo-name-reset" data-art="${art}" data-id="${x.id}">Namen zurücksetzen</button>` : ""}
    ${admin && !x.eigen && !x.rolle ? `<button type="button" class="fo-sperren" data-art="${art}" data-id="${x.id}">Autor sperren</button>` : ""}
  </div>`;
  // Antworten als Baum: jede Antwort kann selbst beantwortet werden (Verlauf wie in Reddit)
  const kinder = new Map();
  for (const a of j.antworten) { const k = a.eltern || 0; if (!kinder.has(k)) kinder.set(k, []); kinder.get(k).push(a); }
  const ids = new Set(j.antworten.map((a) => a.id));
  for (const a of j.antworten) if (a.eltern && !ids.has(a.eltern)) { kinder.get(a.eltern).splice(kinder.get(a.eltern).indexOf(a), 1); if (!kinder.has(0)) kinder.set(0, []); kinder.get(0).push(a); }
  const oben = (kinder.get(0) || []).sort((x, y) => (y.id === b.loesung) - (x.id === b.loesung) || x.erstellt - y.erstellt);
  const unter = (id) => (kinder.get(id) || []).reduce((n, k) => n + 1 + unter(k.id), 0);
  const knoten = (a, tiefe) => {
    const k = kinder.get(a.id) || [], n = unter(a.id);
    return `<li class="fo-antwort${a.id === b.loesung ? " ist-loesung" : ""}${a.versteckt ? " fo-versteckt" : ""}${a.geloescht ? " fo-geloescht" : ""}" id="a${a.id}" data-tiefe="${Math.min(tiefe, 8)}">
      ${a.id === b.loesung ? '<p class="fo-loesung-marke">Lösung</p>' : ""}
      <p class="fo-meta">${k.length ? `<button type="button" class="fo-zuklappen" aria-expanded="true" title="Zweig ein- oder ausklappen"><span class="fo-zu-zeichen" aria-hidden="true"></span><span class="fo-zu-text">${n} ${n === 1 ? "Antwort" : "Antworten"}</span></button>` : ""}<span>${a.geloescht ? "gelöscht" : wer(a)}</span><span>${zeit(a.erstellt)}</span>${a.versteckt ? "<span>ausgeblendet</span>" : ""}</p>
      <div class="fo-zweig">
      ${a.geloescht ? '<p class="fo-text fo-leertext">Diese Antwort wurde gelöscht.</p>' : `<div class="fo-text">${textHtml(a.text)}</div>${aktionen("a", a)}`}
      <div class="fo-inline"></div>
      ${k.length ? `<ol class="fo-kinder">${k.map((c) => knoten(c, tiefe + 1)).join("")}</ol>` : ""}
      </div></li>`;
  };
  const anzahl = j.antworten.filter((a) => !a.geloescht).length;
  ansicht.innerHTML = `<p><a href="#${zustand.kategorie ? "kategorie=" + zustand.kategorie : ""}" class="fo-zurueck">‹ ${esc(zustand.kategorie ? KAT[zustand.kategorie] : "Alle Themen")}</a></p>
    <article class="fo-beitrag${b.versteckt ? " fo-versteckt" : ""}">
      <p class="fo-meta"><a class="fo-kat" href="#kategorie=${b.kategorie}">${esc(KAT[b.kategorie] || "")}</a><span>${wer(b)}</span><span>${zeit(b.erstellt)}</span>${b.versteckt ? "<span>wegen Meldungen bis zur Überprüfung ausgeblendet</span>" : ""}</p>
      <h2>${esc(b.titel)}</h2>
      <div class="fo-text">${textHtml(b.text)}</div>
      ${aktionen("b", b)}
    </article>
    <h3 class="fo-antwortzahl">${anzahl} ${anzahl === 1 ? "Antwort" : "Antworten"}</h3>
    <ol class="fo-antworten">${oben.map((a) => knoten(a, 0)).join("")}</ol>
    <div class="fo-antworten-form">${schreibform("antwort")}</div>`;
  formeln(ansicht);
  const nachSenden = async (neu) => { await thema(b.id); const z = neu && document.getElementById("a" + neu); if (z) z.scrollIntoView({ block: "center" }); };
  formularVerdrahten(ansicht.querySelector(".fo-antworten-form .fo-form"), async (d) => { await post(`/forum/b/${b.id}/antwort`, d); nachSenden(); });
  ansicht.onclick = (e) => {
    const zu = e.target.closest(".fo-zuklappen");
    if (zu) { const li = zu.closest(".fo-antwort"), auf = li.classList.toggle("zu"); zu.setAttribute("aria-expanded", String(!auf)); return; }
    const ak = e.target.closest(".fo-antworten-knopf");
    if (!ak) return;
    const li = ak.closest(".fo-antwort"), platz = li.querySelector(":scope > .fo-zweig > .fo-inline");
    if (platz.firstChild) { platz.innerHTML = ""; return; }
    ansicht.querySelectorAll(".fo-inline").forEach((x) => { x.innerHTML = ""; });
    platz.innerHTML = schreibform("antwort", +ak.dataset.id);
    const form = platz.querySelector(".fo-form");
    if (!form) return;
    form.querySelector(".fo-abbrechen").addEventListener("click", () => { platz.innerHTML = ""; });
    form.text.focus();
    formularVerdrahten(form, async (d) => { const r = await post(`/forum/b/${b.id}/antwort`, d); nachSenden(r?.id); });
  };
}

// ---------- Schreiben ----------
function schreibform(art, eltern) {
  if (!konto() || ich?.darf === false) return `<div class="fo-hinweis"><p>${art === "antwort" ? "Zum Antworten" : "Zum Schreiben"} mit dem ETH-Login anmelden.${konto() ? " Mit einem Google-Konto lässt sich das Forum nur lesen." : ""} Im Forum erscheint ein selbst gewählter Benutzername, nie dein echter Name.</p><button type="button" class="knopf primaer fo-anmelden">Mit ETH-Login anmelden</button></div>`;
  if (ich?.gesperrt) return '<div class="fo-hinweis"><p>Dein Konto ist für das Forum gesperrt.</p></div>';
  if (!ich?.freigeschaltet) return freischaltform();
  const kat = art === "thema" ? `<label class="fo-feld"><span>Thema</span><select name="kategorie">${BEREICHE.filter((b) => !b.nur_admin || admin).map((b) => `<option value="${esc(b.slug)}"${b.slug === (zustand.kategorie || "allgemein") ? " selected" : ""}>${esc(b.titel)}</option>`).join("")}</select></label>
    <label class="fo-feld"><span>Titel</span><input name="titel" maxlength="140" required placeholder="Worum geht es? Möglichst konkret."></label>` : "";
  return `<form class="fo-form${eltern ? " fo-form-inline" : ""}" novalidate>${art === "antwort" && !eltern ? '<h3 class="fo-formtitel">Antworten</h3>' : ""}${eltern ? `<input type="hidden" name="eltern" value="${eltern}">` : ""}${kat}
    <label class="fo-feld"><span>${art === "thema" ? "Frage oder Beitrag" : "Deine Antwort"}</span><textarea name="text" rows="${art === "thema" ? 8 : 5}" maxlength="8000" required placeholder="Formeln mit $…$ oder $$…$$, zum Beispiel $F = ma$."></textarea></label>
    <div class="fo-vorschau" hidden></div>
    <p class="fo-regeln-kurz">Sachlich und respektvoll, keine persönlichen Daten. <button type="button" class="textknopf fo-regeln-zeigen">Regeln</button></p>
    <div class="fo-formfuss"><button type="submit" class="knopf primaer">${art === "thema" ? "Veröffentlichen" : "Antwort senden"}</button><button type="button" class="knopf fo-vorschau-knopf">Vorschau</button>${eltern ? '<button type="button" class="textknopf fo-abbrechen">Abbrechen</button>' : ""}<p class="fo-status" role="status" aria-live="polite"></p></div></form>`;
}
// Einmalige Freischaltung: Regeln bestätigen, Namen wählen
// (direkt nach der ersten Anmeldung: forum.html#freischalten bzw. Ereignis aus konto.js)
let freiWunsch = location.hash === "#freischalten", nachLogin = false;
if (freiWunsch) history.replaceState(null, "", location.pathname + location.search);
addEventListener("p1-forum-freischalten", () => { freiWunsch = true; liste(); });
function freischaltDialog(login) {
  nachLogin = login;
  const dlg = document.getElementById("fo-neu");
  neuesThema();
  if (!dlg.open) { dlg.showModal(); document.documentElement.classList.add("overlay-offen"); }
}
let vorschlag = "";
async function vorschlagHolen(neu) {
  const felder = [...document.querySelectorAll(".fo-freischalten input[name=name]")];
  if (!felder.length) return;
  try {
    if (neu || !ich?.name) { const j = await post("/forum/ich", { neu: true }); ich = { ...(ich || {}), name: j.name }; }
    felder.forEach((f) => { if (neu || !f.value) f.value = ich.name; });
  } catch { /* Feld bleibt leer: dann vergibt der Server einen Namen */ }
}
function freischaltform() {
  setTimeout(() => vorschlagHolen(false), 0);
  return `<form class="fo-freischalten">
    <h3 class="fo-formtitel">${nachLogin ? "Willkommen im Forum" : "Einmal bestätigen"}</h3>
    <p>${nachLogin ? "Wähle deinen Benutzernamen und bestätige einmal die Regeln. Danach kannst du direkt Fragen stellen und antworten." : "Vor dem ersten Beitrag einmal bestätigen. Danach schreibst du direkt."}</p>
    <ol class="fo-freiregeln">
<li><b>Respekt.</b> Sachlich und respektvoll bleiben, auch bei Meinungsverschiedenheiten. Keine Beleidigungen, Drohungen, Belästigung oder Mobbing. Keine Diskriminierung wegen Herkunft, Geschlecht, Religion, Behinderung, sexueller Orientierung oder anderer Merkmale.</li>
<li><b>Privatsphäre.</b> Keine persönlichen Daten, weder eigene noch fremde: keine echten Namen, Adressen, Telefonnummern, Matrikelnummern, Fotos oder Profile in sozialen Netzwerken. Keine Beiträge über erkennbare Personen, die diese blossstellen.</li>
<li><b>Ehrliche Identität.</b> Keine falschen Rollen oder Titel. Niemand gibt sich als Admin, Dozentin oder Dozent, Assistenz, Hochschule oder als eine andere Person aus. Echte Rollen erscheinen als Abzeichen neben dem Namen.</li>
<li><b>Redlichkeit.</b> Keine Hilfe bei Unredlichkeit: Aufgaben laufender Prüfungen oder benoteter Abgaben werden weder geteilt noch gelöst.</li>
<li><b>Recht und Urheberrecht.</b> Nichts Rechtswidriges. Keine geschützten Unterlagen wie Bücher, Folien oder fremde Lösungen ohne Erlaubnis hochladen oder verlinken.</li>
<li><b>Bezug zum Kurs.</b> Beim Gegenstand bleiben: Physik, der Stoff dieser Website, die Vorlesung und das Studium. Keine Werbung, kein Spam und keine anstössigen, gewaltverherrlichenden oder pornografischen Inhalte.</li>
<li><b>Moderation.</b> Admins können Beiträge löschen, Namen zurücksetzen und Konten sperren. Fragen zu solchen Entscheiden bitte über «Rückmeldung geben», nicht im Forum.</li>
    </ol>
    <p class="fo-freitrenn">Fehler und Vorschläge zur Website gehören in <button type="button" class="textknopf fo-rm-web" aria-haspopup="dialog">Rückmeldung geben</button>, solche zum Skript in <a href="index.html?rm=skript#skript-titel">Rückmeldung zum Skript</a>. So landen sie direkt bei der Überarbeitung. Ins Forum nur, wenn eine Diskussion nötig ist.</p>
    <label class="fo-check"><input type="checkbox" name="regeln" required> Ich akzeptiere die Regeln und weiss, dass Verstösse zur Löschung von Beiträgen und zur Sperre meines Kontos führen können.</label>
    <label class="fo-check"><input type="checkbox" name="rueckmeldung" required> Rückmeldungen zu Website und Skript gebe ich über die Rückmelde-Knöpfe.</label>
    <label class="fo-feld"><span>Benutzername</span><span class="fo-namenzeile"><input name="name" maxlength="24" autocomplete="off" spellcheck="false" value="${esc(ich?.name || "")}" placeholder="Wird erzeugt …"><button type="button" class="knopf leise fo-vorschlag-neu">Anderer Vorschlag</button></span></label>
    <p class="fo-namenregeln">Zufällig erzeugter Vorschlag; du kannst ihn übernehmen oder ändern, auch später noch. 3 bis 24 Zeichen. <strong>Verwende nicht deinen echten Namen, auch nicht teilweise oder abgewandelt.</strong> Rollen wie Admin oder Dozent sind den echten Rolleninhabern vorbehalten und erscheinen bei ihnen als Abzeichen.</p>
    <div class="fo-formfuss"><button type="submit" class="knopf primaer">Bestätigen und freischalten</button><p class="fo-status" role="status" aria-live="polite"></p></div>
  </form>`;
}
function regelnZeigen() {
  const d = document.getElementById("fo-regeln");
  if (d && !d.open) { d.showModal(); document.documentElement.classList.add("overlay-offen"); }
}
document.addEventListener("click", (e) => {
  if (e.target.closest(".fo-regeln-zeigen")) regelnZeigen();
  if (e.target.closest(".fo-vorschlag-neu")) vorschlagHolen(true);
  if (e.target.closest(".fo-rm-web")) document.querySelector(".fuss-rm, .rm-knopf")?.click();
  if (e.target.closest(".fo-freischalten-knopf")) freischaltDialog(false);
});
document.addEventListener("submit", async (e) => {
  const form = e.target.closest(".fo-freischalten"); if (!form) return;
  e.preventDefault();
  const status = form.querySelector(".fo-status");
  if (!form.regeln.checked || !form.rueckmeldung.checked) { status.textContent = "Bitte beide Punkte bestätigen."; return; }
  const knopf = form.querySelector("[type=submit]"); knopf.disabled = true; status.textContent = "";
  try {
    const j = await post("/forum/freischalten", { regeln: true, rueckmeldung: true, name: form.name.value.trim() });
    ich = { ...(ich || {}), name: j.name, freigeschaltet: true };
    kopfzeile();
    const dlg = form.closest("dialog");
    if (dlg && nachLogin) { nachLogin = false; dlg.close(); liste(); }
    else if (dlg) neuesThema(); else if (aktuellesThema()) thema(aktuellesThema());
  } catch (err) { status.textContent = err.message; knopf.disabled = false; }
});
function formularVerdrahten(form, senden) {
  if (!form) return;
  const status = form.querySelector(".fo-status"), vorschau = form.querySelector(".fo-vorschau");
  form.querySelector(".fo-vorschau-knopf").addEventListener("click", () => {
    vorschau.hidden = !vorschau.hidden;
    if (!vorschau.hidden) { vorschau.innerHTML = textHtml(form.text.value) || "<p>Noch kein Text.</p>"; formeln(vorschau); }
  });
  form.text.addEventListener("input", () => { if (!vorschau.hidden) { vorschau.innerHTML = textHtml(form.text.value); formeln(vorschau); } });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    if ((d.titel !== undefined && d.titel.trim().length < 5) || d.text.trim().length < (d.titel !== undefined ? 10 : 2)) { status.textContent = "Bitte Titel und Text ausfüllen."; return; }
    const knopf = form.querySelector("[type=submit]"); knopf.disabled = true; status.textContent = "Wird gesendet …";
    try { await senden(d); } catch (err) { status.textContent = err.message; knopf.disabled = false; }
  });
}
// Themen direkt im Forum anlegen und bearbeiten (nur Admins)
function themaDialog(b = null) {
  let dlg = document.getElementById("fo-thema-dlg");
  if (!dlg) {
    dlg = document.createElement("dialog"); dlg.className = "ki-dialog fo-dialog"; dlg.id = "fo-thema-dlg";
    document.body.append(dlg);
    dlg.addEventListener("click", (e) => { if (e.target === dlg || e.target.closest(".ki-zu, .fo-abbrechen")) dlg.close(); });
  }
  dlg.innerHTML = `<div class="ki-dinnen"><button type="button" class="ki-zu" aria-label="Schliessen"></button>
    <p class="ki-kat">Forum</p><h3 class="ki-dtitel">${b ? "Thema bearbeiten" : "Neues Thema"}</h3>
    <form class="fo-form" novalidate>
      <label class="fo-feld"><span>Titel</span><input name="titel" maxlength="60" required value="${esc(b?.titel || "")}" placeholder="z. B. Fragen zur Prüfung"></label>
      <label class="fo-feld"><span>Beschreibung</span><textarea name="beschreibung" maxlength="400" rows="3">${esc(b?.beschreibung || "")}</textarea></label>
      <label class="fo-feld"><span>Bezeichnung der Zustimmung (leer = «Hilfreich»)</span><input name="stimme" maxlength="40" value="${esc(b?.stimme || "")}" placeholder="z. B. Betrifft mich auch"></label>
      <label class="fo-check"><input type="checkbox" name="nur_admin"${b?.nur_admin ? " checked" : ""}> Nur Admins dürfen hier Diskussionen eröffnen</label>
      <div class="fo-formfuss"><button type="submit" class="knopf primaer">${b ? "Speichern" : "Thema anlegen"}</button><button type="button" class="textknopf fo-abbrechen">Abbrechen</button><p class="fo-status" role="status"></p></div>
    </form></div>`;
  const form = dlg.querySelector("form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const st = form.querySelector(".fo-status");
    if (form.titel.value.trim().length < 2) { st.textContent = "Bitte einen Titel angeben."; return; }
    try {
      const j = await post("/admin/forum-bereich", { aktion: "speichern", slug: b?.slug || "", titel: form.titel.value, beschreibung: form.beschreibung.value, stimme: form.stimme.value, nur_admin: form.nur_admin.checked });
      dlg.close(); location.hash = "kategorie=" + j.slug; zustand.kategorie = j.slug; liste();
    } catch (err) { st.textContent = err.message; }
  });
  dlg.showModal(); form.titel.focus();
}
function neuesThema() {
  const dlg = document.getElementById("fo-neu");
  dlg.querySelector(".ki-dtitel").textContent = ich && !ich.freigeschaltet ? (nachLogin ? "Benutzername wählen" : "Forum freischalten") : "Neue Diskussion";
  dlg.querySelector(".fo-neu-inhalt").innerHTML = schreibform("thema");
  formularVerdrahten(dlg.querySelector(".fo-form"), async (d) => {
    const j = await post("/forum/b", d);
    dlg.close(); location.hash = "b=" + j.id;
  });
  dlg.querySelector(".fo-anmelden")?.addEventListener("click", () => { dlg.close(); anmelden(); });
}

// ---------- Ereignisse ----------
wurzel.addEventListener("click", async (e) => {
  const t = e.target.closest("button, a");
  if (!t) return;
  if (t.matches("[data-kat]")) { zustand.kategorie = t.dataset.kat; zustand.seite = 0; location.hash = t.dataset.kat ? "kategorie=" + t.dataset.kat : ""; if (!t.dataset.kat) route(); return; }
  if (t.matches("[data-sort]")) { zustand.sort = t.dataset.sort; zustand.seite = 0; wurzel.querySelectorAll("[data-sort]").forEach((x) => x.classList.toggle("aktiv", x === t)); liste(); return; }
  if (t.matches("[data-seite]")) { zustand.seite = Math.max(0, zustand.seite + +t.dataset.seite); liste(); scrollTo({ top: 0 }); return; }
  if (t.matches(".fo-anmelden")) { anmelden(); return; }
  if (t.matches(".fo-neu-knopf")) { neuesThema(); return; }
  if (t.matches(".fo-name-wahl, .fo-adminname")) { namensformular(); return; }
  if (t.matches(".fo-thema-neu")) { themaDialog(); return; }
  if (t.matches(".fo-thema-bearbeiten")) { themaDialog(bereich(zustand.kategorie)); return; }
  if (t.matches(".fo-thema-loeschen")) {
    if (t.dataset.sicher !== "1") { t.dataset.sicher = "1"; t.textContent = "Wirklich löschen? Diskussionen wandern nach «Allgemein»"; return; }
    try { await post("/admin/forum-bereich", { aktion: "loeschen", slug: zustand.kategorie }); location.hash = ""; route(); } catch (err) { alert(err.message); }
    return;
  }
  if (t.matches(".fo-name-abbruch")) { kopfzeile(); return; }
  if (t.matches(".fo-name")) {
    try { const j = await post("/forum/ich", { neu: true }); ich = { ...(ich || {}), name: j.name }; kopfzeile(); } catch (err) { alert(err.message); }
    return;
  }
  const id = t.dataset.id, art = t.dataset.art;
  try {
    if (t.matches(".fo-hilfreich")) {
      if (!konto()) return anmelden();
      const j = await post("/forum/hilfreich", { art, id });
      const n = t.querySelector("span"); n.textContent = +n.textContent + (j.an ? 1 : -1);
      t.classList.toggle("an", j.an); t.setAttribute("aria-pressed", j.an);
    } else if (t.matches(".fo-loesung")) {
      await post("/forum/loesung", { id }); thema(aktuellesThema());
    } else if (t.matches(".fo-melden")) {
      if (!konto()) return anmelden();
      const grund = prompt("Was verstösst gegen die Regeln? (kurz, z. B. «Gibt sich als andere Person aus», «Beleidigung», «persönliche Daten»)");
      if (grund === null) return;
      await post("/forum/melden", { art, id, grund });
      t.textContent = "Gemeldet"; t.disabled = true;
    } else if (t.matches(".fo-freigeben")) {
      await post("/admin/forum", { aktion: "verwerfen", art, id }); thema(aktuellesThema());
    } else if (t.matches(".fo-name-reset")) {
      if (t.dataset.sicher !== "1") { t.dataset.sicher = "1"; t.textContent = "Wirklich zurücksetzen?"; return; }
      await post("/admin/forum", { aktion: "name", art, id }); thema(aktuellesThema());
    } else if (t.matches(".fo-loeschen, .fo-sperren")) {
      if (t.dataset.sicher !== "1") { t.dataset.sicher = "1"; t.textContent = t.matches(".fo-loeschen") ? "Wirklich löschen?" : "Wirklich sperren?"; return; }
      if (t.matches(".fo-loeschen")) {
        await post("/forum/loeschen", { art, id });
        if (art === "b") location.hash = zustand.kategorie ? "kategorie=" + zustand.kategorie : ""; else thema(aktuellesThema());
      } else { await post("/admin/forum", { aktion: "sperren", art, id }); t.textContent = "Gesperrt"; t.disabled = true; }
    }
  } catch (err) { alert(err.message); }
});
wurzel.querySelector(".fo-suche")?.addEventListener("submit", (e) => {
  e.preventDefault(); zustand.q = e.target.q.value.trim(); zustand.seite = 0; liste();
});

const aktuellesThema = () => +(location.hash.match(/b=(\d+)/) || [])[1];
function route() {
  const id = aktuellesThema();
  const k = (location.hash.match(/kategorie=([a-z0-9-]+)/) || [])[1];
  if (location.hash === "#regeln") { regelnZeigen(); return; }
  wurzel.classList.toggle("zeigt-thema", !!id);
  if (id) { thema(id); scrollTo({ top: 0 }); return; }
  if (k !== undefined || !location.hash) zustand.kategorie = k || "";
  liste();
}
addEventListener("hashchange", route);
addEventListener("p1-konto-geaendert", route);
route();
