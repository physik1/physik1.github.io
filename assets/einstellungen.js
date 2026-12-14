// Einstellungen der Website: Darstellung, Bewegung, Simulationen, Statistik, Fortschritt, Konto.
// Gespeichert im Browser (p1-einstellungen); mit Anmeldung zusätzlich beim Konto, damit sie auf
// allen Geräten gleich sind (die neuere Fassung gewinnt). Angewendet werden sie schon im <head>
// durch ein kleines Skript (window.p1Einst), damit beim Laden nichts aufblitzt.
import { api, konto, kontoEntfernen, kontoName } from "./konto.js?v=d03158c7";

const SPEICHER = "p1-einstellungen", FORTSCHRITT = "physik1-fortschritt-v1";
const STANDARD = { design: "auto", schrift: "normal", bewegung: "auto", tempo: 0.5, statistik: "an" };
const ERLAUBT = {
  design: ["auto", "hell", "dunkel"], schrift: ["normal", "gross", "sehr-gross"],
  bewegung: ["auto", "reduziert"], tempo: [0.25, 0.5, 1], statistik: ["an", "aus"],
};

function lesen() {
  let e = {};
  try { e = JSON.parse(localStorage.getItem(SPEICHER)) || {}; } catch {}
  const out = { ...STANDARD, zeit: +e.zeit || 0 };
  for (const [k, w] of Object.entries(ERLAUBT)) {
    const v = k === "tempo" ? +e[k] : e[k];
    if (w.includes(v)) out[k] = v;
  }
  return out;
}
export const einstellungen = lesen;

function speichern(e) {
  try { localStorage.setItem(SPEICHER, JSON.stringify(e)); } catch {}
  window.p1Einst?.(e);
  dispatchEvent(new Event("p1-design"));
}

// ---------- Abgleich mit dem Konto ----------
let timer;
async function hochladen(e) {
  if (!konto()) return;
  try { await api("/einstellungen", { method: "PUT", body: JSON.stringify(e), headers: { "Content-Type": "text/plain" } }); } catch {}
}
async function abgleichen() {
  if (!konto()) return;
  let r; try { r = await api("/einstellungen"); } catch { return; }
  if (!r.ok) return;
  const { daten } = await r.json();
  const lokal = lesen();
  if (daten && +daten.zeit > lokal.zeit) {
    const alt = JSON.stringify(lokal);
    try { localStorage.setItem(SPEICHER, JSON.stringify(daten)); } catch {}
    const neu = lesen();
    if (JSON.stringify(neu) !== alt) {
      const tempoAnders = neu.tempo !== lokal.tempo;
      speichern(neu); anzeigen();
      // Das Wiedergabetempo wird beim Aufbau der Simulationen gelesen
      if (tempoAnders && document.querySelector(".tempo-wahl")) hinweis("Neues Wiedergabetempo gilt nach dem Neuladen der Seite.");
    }
  } else if (lokal.zeit && (!daten || lokal.zeit > +daten.zeit)) {
    await hochladen(lokal);
  }
}
addEventListener("p1-konto-geaendert", abgleichen);

function setzen(k, v) {
  const e = lesen();
  e[k] = v; e.zeit = Date.now();
  speichern(e);
  clearTimeout(timer);
  timer = setTimeout(() => hochladen(e), 800);
  if (k === "tempo") hinweis("Gilt für Simulationen, die neu geladen werden. In jeder Simulation lässt sich das Tempo zusätzlich direkt wählen.");
  if (k === "statistik") hinweis(v === "aus" ? "Von diesem Browser werden keine Nutzungsdaten mehr gesendet." : "");
}

// ---------- Benutzername im Forum (gleiche Regeln wie im Forum, Prüfung im Worker) ----------
let ichForum = null;
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
async function forumName() {
  const box = dlg?.querySelector(".es-forumname");
  if (!box) return;
  if (!konto()) { box.hidden = true; return; }
  let j;
  try { const r = await api("/forum/ich"); if (!r.ok) { box.hidden = true; return; } j = await r.json(); } catch { box.hidden = true; return; }
  ichForum = j.ich;
  const form = box.querySelector(".es-namenform"), ohne = box.querySelector(".es-name-ohne");
  box.hidden = false;
  form.querySelector(".es-namenfehler").textContent = "";
  let sperre = "";
  if (!ichForum.darf) sperre = 'Einen Benutzernamen gibt es nur mit dem ETH-Login, weil nur damit im Forum geschrieben werden kann.';
  else if (ichForum.gesperrt) sperre = "Dein Konto ist für das Forum gesperrt.";
  else if (!ichForum.freigeschaltet) sperre = 'Den Benutzernamen wählst du beim Freischalten des Forums. <a href="forum.html">Zum Forum</a>';
  form.hidden = !!sperre; ohne.hidden = !sperre; ohne.innerHTML = sperre;
  if (sperre) return;
  const adm = ichForum.admin, name = form.elements.name, rolle = form.elements.rolle;
  name.value = ichForum.name || ""; name.maxLength = adm ? 48 : 24;
  box.querySelector(".es-zufall").hidden = adm;
  rolle.hidden = !adm; rolle.value = adm ? (ichForum.rolle || "Admin") : "";
  form.querySelector("label").textContent = adm ? "Name und Rolle im Forum" : "Benutzername";
  form.querySelector(".es-name-erkl").innerHTML = adm
    ? "Als Admin schreibst du unter deinem eigenen Namen; die Rolle erscheint als Abzeichen neben deinen Beiträgen."
    : "3 bis 24 Zeichen. <strong>Nicht den echten Namen verwenden</strong>, auch nicht teilweise; keine Namen anderer oder bekannter Personen, keine Titel oder Rollen. "
      + (ichForum.nameAb ? `Nächste Änderung möglich ab ${new Date(ichForum.nameAb).toLocaleDateString("de-CH")}.` : "Änderbar einmal pro Woche; der Name erscheint auch bei bisherigen Beiträgen.");
}
async function nameSpeichern(e) {
  e.preventDefault();
  const form = e.currentTarget, fehler = form.querySelector(".es-namenfehler"), knopf = form.querySelector("button");
  fehler.textContent = "";
  const name = form.elements.name.value.replace(/\s+/g, " ").trim();
  if (name === (ichForum?.name || "") && !ichForum?.admin) { hinweis("Der Name ist unverändert."); return; }
  knopf.disabled = true;
  try {
    const adm = !!ichForum?.admin;
    const r = await api(adm ? "/admin/forumname" : "/forum/ich", { method: "POST", headers: { "Content-Type": "text/plain" },
      body: JSON.stringify(adm ? { name, rolle: form.elements.rolle.value } : { name }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.ok === false) throw new Error(j.fehler || "Speichern fehlgeschlagen.");
    const neu = j.name || name;
    kontoName(neu);
    dispatchEvent(new CustomEvent("p1-forumname", { detail: { name: neu, rolle: adm ? (form.elements.rolle.value.trim() || "Admin") : null } }));
    hinweis((adm ? "Name und Rolle gespeichert: " : "Benutzername gespeichert: ") + neu);
    await forumName();
  } catch (err) { fehler.textContent = err.message; }
  knopf.disabled = false;
}

// ---------- Oberfläche ----------
const dlg = document.getElementById("einstellungen");
function hinweis(t) { const p = dlg?.querySelector(".es-status"); if (p) p.textContent = t; }

function anzeigen() {
  if (!dlg) return;
  const e = lesen();
  dlg.querySelectorAll(".es-wahl input").forEach((i) => { i.checked = String(e[i.name]) === i.value; });
  const k = konto();
  const box = dlg.querySelector(".es-konto");
  if (box) {
    box.querySelector(".es-konto-text").textContent = k
      ? "Angemeldet. Fortschritt und Einstellungen werden mit dem Konto abgeglichen."
      : "Nicht angemeldet. Fortschritt und Einstellungen gelten nur in diesem Browser.";
    box.querySelector(".es-anmelden").textContent = k ? "Konto verwalten" : "Anmelden";
    const l = box.querySelector(".es-loeschen");
    l.hidden = !k; l.disabled = !!k?.admin;
    box.querySelector(".es-loeschen-text").innerHTML = k?.admin
      ? 'Als Admin kannst du dein Konto erst löschen, wenn du deine Admin-Rechte abgegeben hast (<a href="verwaltung.html">Verwaltung</a> → Admins → «Eigene Rechte abgeben»).'
      : "Löscht die anonyme Kennung samt gespeichertem Fortschritt und Einstellungen endgültig.";
    box.hidden = !document.querySelector(".konto-knopf") || document.querySelector(".konto-knopf").hidden;
  }
}

if (dlg) {
  dlg.querySelectorAll(".es-wahl input").forEach((i) => i.addEventListener("change", () => {
    if (i.checked) setzen(i.name, i.name === "tempo" ? +i.value : i.value);
  }));
  // Zweistufige Bestätigung für endgültige Schritte
  const sicher = (b, frage, tun) => b.addEventListener("click", async () => {
    if (b.dataset.sicher !== "1") {
      b.dataset.sicher = "1"; b.dataset.text = b.textContent; b.textContent = frage;
      setTimeout(() => { if (b.dataset.sicher === "1") { b.dataset.sicher = ""; b.textContent = b.dataset.text; } }, 6000);
      return;
    }
    b.dataset.sicher = ""; b.textContent = b.dataset.text;
    await tun();
  });
  sicher(dlg.querySelector(".es-zuruecksetzen"), "Wirklich zurücksetzen? Nochmals klicken", async () => {
    try { localStorage.removeItem(FORTSCHRITT); } catch {}
    if (konto()) { try { await api("/fortschritt", { method: "DELETE" }); } catch {} }
    hinweis("Fortschritt zurückgesetzt.");
    setTimeout(() => location.reload(), 700);
  });
  sicher(dlg.querySelector(".es-loeschen"), "Wirklich löschen? Nochmals klicken", async () => {
    try { await kontoEntfernen(); } catch (err) { hinweis(err.message); return; }
    hinweis("Konto gelöscht. Der Fortschritt in diesem Browser bleibt erhalten.");
    anzeigen();
  });
  dlg.querySelector(".es-anmelden")?.addEventListener("click", () => {
    dlg.close();
    document.querySelector(".konto-knopf")?.click();
  });
  document.querySelectorAll(".einst-oeffnen").forEach((b) => b.addEventListener("click", () => { hinweis(""); anzeigen(); forumName(); }));
  dlg.querySelector(".es-namenform")?.addEventListener("submit", nameSpeichern);
  dlg.querySelector(".es-zufall")?.addEventListener("click", async (e) => {
    const knopf = e.currentTarget, fehler = dlg.querySelector(".es-namenfehler");
    fehler.textContent = ""; knopf.disabled = true;
    try {
      const r = await api("/forum/ich", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ neu: true }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.name) throw new Error(j.fehler || "Kein neuer Name möglich.");
      kontoName(j.name);
      dispatchEvent(new CustomEvent("p1-forumname", { detail: { name: j.name } }));
      hinweis("Neuer Benutzername: " + j.name);
      await forumName();
    } catch (err) { fehler.textContent = err.message; }
    knopf.disabled = false;
  });
  addEventListener("p1-einstellungen-oeffnen", () => { document.querySelector(".einst-oeffnen")?.click(); });
  addEventListener("p1-konto-geaendert", () => { anzeigen(); if (dlg.open) forumName(); });
  anzeigen();
}
