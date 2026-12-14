// Freiwilliges Konto: Anmeldung mit Google, damit der Lernfortschritt auf allen Geräten
// gleich ist. Gespeichert wird beim Worker nur die anonyme Google-Kennung und die Liste der
// gelösten Fragen, keine E-Mail-Adresse und kein Name. Ohne Anmeldung bleibt alles lokal.
export const API = "https://rueckmeldung.physik1.workers.dev";
// Öffentliche OAuth-Client-ID (Google Cloud, Webanwendung). Leer = Anmeldung ausgeblendet.
const CLIENT_ID = "139311893113-7sk9ik2rjlm7r9pr52hsmrf5fi3mga0b.apps.googleusercontent.com";
const SPEICHER = "physik1-fortschritt-v1", KONTO = "p1-konto", VERWALTUNG = "p1-verwaltung";

const lesenJSON = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const schreibenJSON = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
export const konto = () => { const k = lesenJSON(KONTO, null); return k && k.token && (!k.ablauf || k.ablauf > Date.now()) ? k : null; };
export const verwaltungsSchluessel = () => { try { return localStorage.getItem(VERWALTUNG) || ""; } catch { return ""; } };

export async function api(pfad, opt = {}) {
  const k = konto(), h = { ...(opt.headers || {}) };
  if (k) h.Authorization = "Bearer " + k.token;
  const v = verwaltungsSchluessel(); if (v && pfad.startsWith("/admin")) h["X-Verwaltung"] = v;
  return fetch(API + pfad, { ...opt, headers: h });
}

// Grund und Zeitpunkt einer Abmeldung festhalten (Fehlersuche, im Konto-Dialog sichtbar)
function abgemeldet(grund) {
  schreibenJSON(KONTO, null);
  schreibenJSON("p1-konto-ende", { zeit: Date.now(), grund });
  anzeigen();
  dispatchEvent(new Event("p1-konto-geaendert"));
}

// ---------- Fortschritt abgleichen ----------
let hochladenTimer, unterdrueckt = false;
async function hochladen(daten, ende = false) {
  if (!konto()) return;
  try { await api("/fortschritt", { method: "PUT", body: JSON.stringify(daten), keepalive: ende, headers: { "Content-Type": "text/plain" } }); } catch {}
}
async function abgleichen() {
  if (!konto()) return;
  let r;
  try { r = await api("/fortschritt"); } catch { return; }
  if (r.status === 401) {
    // Erst nach einer zweiten Prüfung abmelden: ein einzelner Fehler darf die Anmeldung nicht kosten
    await new Promise((ok) => setTimeout(ok, 1500));
    let nochmals = null;
    try { nochmals = await (await api("/ich")).json(); } catch { return; }
    if (nochmals && nochmals.ok) return abgleichen();
    abgemeldet("Die Sitzung war beim Server nicht mehr gültig.");
    return;
  }
  if (!r.ok) return;
  const { daten = {}, admin, ablauf, name = null, haupt = false, eth } = await r.json();
  // Sitzung gleitend verlängert: neues Ablaufdatum übernehmen, damit man angemeldet bleibt
  const k = konto();
  if (k && (k.admin !== admin || k.name !== name || k.haupt !== haupt || (eth !== undefined && k.eth !== eth) || (ablauf && ablauf > k.ablauf))) { k.admin = admin; k.name = name; k.haupt = haupt; if (eth !== undefined) k.eth = eth; if (ablauf > k.ablauf) k.ablauf = ablauf; schreibenJSON(KONTO, k); anzeigen(); }
  const lokal = lesenJSON(SPEICHER, {});
  let neuLokal = false, neuServer = false;
  for (const [id, v] of Object.entries(daten)) {
    if (v === true && lokal[id] !== true) { lokal[id] = true; neuLokal = true; }
    else if (!(id in lokal)) { lokal[id] = v; neuLokal = true; }
  }
  for (const [id, v] of Object.entries(lokal)) if (!(id in daten) || (v === true && daten[id] !== true)) neuServer = true;
  if (neuLokal) {
    unterdrueckt = true; schreibenJSON(SPEICHER, lokal); unterdrueckt = false;
    dispatchEvent(new Event("p1-fortschritt-geladen"));
  }
  if (neuServer) await hochladen(lokal);
  await verwaltungBeanspruchen();
  await einladungEinloesen();
  anzeigen();
  dispatchEvent(new Event("p1-konto-geaendert"));
}
addEventListener("p1-fortschritt-geaendert", () => {
  if (unterdrueckt || !konto()) return;
  clearTimeout(hochladenTimer);
  hochladenTimer = setTimeout(() => hochladen(lesenJSON(SPEICHER, {})), 1500);
});
addEventListener("pagehide", () => { if (hochladenTimer && konto()) { clearTimeout(hochladenTimer); hochladen(lesenJSON(SPEICHER, {}), true); } });

// Wer den Verwaltungsschlüssel auf diesem Gerät hat und angemeldet ist, wird Admin des Kontos
async function verwaltungBeanspruchen() {
  const k = konto();
  if (!k || k.admin || !verwaltungsSchluessel()) return;
  try {
    const r = await api("/admin/beanspruchen", { method: "POST" });
    if (r.ok) { k.admin = true; schreibenJSON(KONTO, k); }
  } catch {}
}

// ---------- Google-Anmeldung ----------
let gisLaden, werbung = false;
function gis() {
  gisLaden ??= new Promise((ok, nein) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onload = ok; s.onerror = nein;
    document.head.append(s);
  });
  return gisLaden;
}
async function angemeldet(antwort) {
  const status = document.querySelector("#konto .konto-status");
  if (status) status.textContent = "Anmeldung wird geprüft …";
  try {
    const r = await fetch(API + "/anmelden", { method: "POST", body: JSON.stringify({ credential: antwort.credential }), headers: { "Content-Type": "text/plain" } });
    const j = await r.json();
    if (!r.ok || !j.token) throw new Error(j.fehler || "Anmeldung fehlgeschlagen");
    schreibenJSON(KONTO, { token: j.token, ablauf: j.ablauf, admin: !!j.admin, eth: false });
    await abgleichen();
    forumEinrichten();
  } catch (e) {
    if (status) status.textContent = "Die Anmeldung hat nicht geklappt. Bitte später nochmals versuchen.";
  }
  anzeigen();
}
async function abmelden() {
  try { await api("/abmelden", { method: "POST" }); } catch {}
  schreibenJSON("p1-konto-ende", { zeit: Date.now(), grund: "Über «Abmelden»." });
  schreibenJSON(KONTO, null);
  try { window.google?.accounts.id.disableAutoSelect(); } catch {}
  anzeigen();
  dispatchEvent(new Event("p1-konto-geaendert"));
}
// Forum-Name im Konto-Knopf sofort nachführen (nach Namenswechsel)
export function kontoName(name) { const k = konto(); if (!k) return; k.name = name; schreibenJSON(KONTO, k); anzeigen(); }
export async function kontoEntfernen() {
  const r = await api("/konto", { method: "DELETE" }).catch(() => null);
  if (r && r.status === 409) { const j = await r.json().catch(() => ({})); throw new Error(j.fehler || "Admins müssen zuerst ihre Rechte abgeben."); }
  schreibenJSON(KONTO, null);
  anzeigen();
  dispatchEvent(new Event("p1-konto-geaendert"));
}

// Neue Konten: direkt nach der Anmeldung im Forum den Benutzernamen festlegen
async function forumEinrichten() {
  try {
    const r = await api("/forum?seite=0"); const j = await r.json();
    if (!j.ich || j.ich.freigeschaltet || j.ich.darf === false) return;
    document.getElementById("konto")?.close();
    if (/forum(\.html)?$/.test(location.pathname)) dispatchEvent(new Event("p1-forum-freischalten"));
    else location.href = "forum.html#freischalten";
  } catch {}
}

// ---------- Oberfläche ----------
function anzeigen() {
  const k = konto();
  const knopf = document.querySelector(".konto-knopf");
  if (knopf) {
    knopf.hidden = !CLIENT_ID && !verwaltungsSchluessel();
    knopf.classList.toggle("an", !!k);
    knopf.querySelector("span").textContent = k ? (k.name || "Konto") : "Anmelden";
    // Admins: Verifiziert-Häkchen neben dem Namen
    let haken = knopf.querySelector(".konto-haken");
    if (k?.admin && !haken) {
      knopf.insertAdjacentHTML("beforeend", '<svg class="konto-haken" viewBox="0 0 20 20" role="img" aria-label="Verifiziert: Admin"><title>Verifiziert: Admin</title><path d="M10 1.6l2.1 1.5 2.6-.1.8 2.5 2.1 1.5-.8 2.5.8 2.5-2.1 1.5-.8 2.5-2.6-.1L10 18.4l-2.1-1.5-2.6.1-.8-2.5-2.1-1.5.8-2.5-.8-2.5 2.1-1.5.8-2.5 2.6.1z" fill="currentColor"/><path d="M6.6 10.2l2.3 2.3 4.6-4.7" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    } else if (!k?.admin && haken) haken.remove();
  }
  document.querySelectorAll(".konto-nur").forEach((el) => { el.hidden = !CLIENT_ID; });
  document.querySelectorAll(".verwaltung-nur").forEach((el) => { el.hidden = !(k?.admin || verwaltungsSchluessel()); });
  const dlg = document.getElementById("konto");
  const box = dlg?.querySelector(".konto-inhalt");
  // Inhalt nur bei offenem Dialog aufbauen: Googles Skript lädt erst, wenn jemand die Anmeldung öffnet
  if (!box || !dlg.open) return;
  dlg.classList.toggle("werbung", werbung && !k);
  const titel = dlg.querySelector(".ki-dtitel");
  const verwaltung = k?.admin || verwaltungsSchluessel()
    ? '<p class="konto-verwaltung"><a class="knopf" href="verwaltung.html">Verwaltung: Statistik und Rückmeldungen</a></p>' : "";
  const hinweis = einladungHinweis ? `<p class="konto-einladung">${einladungHinweis}</p>` : "";
  if (k) {
    if (titel) titel.textContent = "Dein Konto";
    const nurGoogle = k.eth === false && !k.admin;
    box.innerHTML = `${hinweis}<p>Du bist ${k.eth ? "mit dem ETH-Login " : k.eth === false ? "mit Google " : ""}angemeldet. Gelöste Fragen und Aufgaben werden mit deinem Konto abgeglichen und erscheinen auf jedem Gerät, auf dem du dich anmeldest.</p>
      ${nurGoogle ? `<p class="konto-klein">Im Forum schreiben geht nur mit dem ETH-Login. Damit entsteht ein eigenes Konto; der Fortschritt dieses Browsers wird übernommen.</p>${ethKnopf()}` : ""}
      ${verwaltung}
      <p class="konto-knoepfe"><button type="button" class="knopf konto-abmelden">Abmelden</button></p>`;
    box.querySelector(".konto-abmelden").addEventListener("click", abmelden);
    return;
  }
  if (titel) titel.textContent = "Mitreden im Forum";
  const ende = lesenJSON("p1-konto-ende", null);
  const endeText = ende && Date.now() - ende.zeit < 30 * 864e5
    ? `<p class="konto-klein">Zuletzt abgemeldet am ${new Date(ende.zeit).toLocaleString("de-CH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}. ${ende.grund || ""}</p>` : "";
  // Hauptweg: ETH-Login. Google nur, wenn jemand das Konto-Fenster selbst öffnet (nicht im Angebot beim Besuch)
  const googleTeil = !werbung && CLIENT_ID
    ? `<details class="konto-andere"><summary>Andere Anmeldung</summary><div class="konto-google"></div><p class="konto-klein">Mit Google wird nur der Lernfortschritt abgeglichen. Im Forum schreiben geht damit nicht.</p></details>` : "";
  box.innerHTML = `${hinweis}${endeText}<ul class="konto-vorteile"><li><b>Im Forum mitschreiben:</b> Fragen zur Vorlesung stellen, antworten und mitdiskutieren, unter einem selbst gewählten Benutzernamen statt deinem echten Namen.</li><li><b>Fortschritt auf allen Geräten:</b> Gelöste Fragen und Aufgaben werden mit dem Konto abgeglichen; ohne Anmeldung bleiben sie nur in diesem Browser.</li></ul>
    ${ETH_LOGIN ? ethKnopf() + '<p class="konto-eth-hinweis">Mit deinem ETH-Konto über SWITCH edu-ID. Gespeichert wird nur eine anonyme Kennung, kein Name und keine E-Mail-Adresse. <a href="datenschutz.html">Datenschutz</a></p>' : ""}
    <p class="konto-status" role="status"></p>${googleTeil}${verwaltung}${werbung ? '<p class="konto-ohne"><button type="button" class="textknopf konto-ohne-knopf">Ohne Anmeldung weiter</button></p>' : ""}`;
  box.querySelector(".konto-ohne-knopf")?.addEventListener("click", () => dlg.close());
  { let fehler = ""; try { fehler = sessionStorage.getItem("p1-anmeldung-fehler") || ""; sessionStorage.removeItem("p1-anmeldung-fehler"); } catch {}
    if (fehler) box.querySelector(".konto-status").textContent = fehler === "abgebrochen" ? "Die Anmeldung wurde abgebrochen." : "Die Anmeldung mit dem ETH-Login hat nicht geklappt. Bitte nochmals versuchen."; }
  if (!googleTeil) return;
  // Googles Knopf erst laden, wenn jemand «Andere Anmeldung» ausdrücklich aufklappt
  const andere = box.querySelector(".konto-andere");
  andere.addEventListener("toggle", () => {
    if (!andere.open || andere.dataset.geladen) return;
    andere.dataset.geladen = "1";
    gis().then(() => {
      const dunkel = document.documentElement.hasAttribute("data-dunkel");
      google.accounts.id.initialize({ client_id: CLIENT_ID, callback: angemeldet, ux_mode: "popup", auto_select: false, itp_support: true });
      google.accounts.id.renderButton(box.querySelector(".konto-google"), { theme: dunkel ? "filled_black" : "outline", size: "large", text: "signin_with", shape: "pill", locale: "de-CH", width: 300 });
    }).catch(() => { box.querySelector(".konto-status").textContent = "Der Anmeldedienst von Google ist nicht erreichbar."; });
  });
}

// ETH-Zürich-Logo (Wortmarke) für den Anmeldeknopf
const ETH_LOGO = '<svg class="eth-logo" viewBox="0 11.8 192.67 31.04" fill="currentColor" role="img" aria-label="ETH Zürich"><path d="M118.45,34.56c-1.11,5.5-5.35,5.78-6.2,5.78-2.4,0-3.83-1.38-3.83-3.7a11.05,11.05,0,0,1,.22-2l2.62-13.09,0,0h-3.11L105.49,35l0,.19a9.31,9.31,0,0,0-.22,1.93,5.64,5.64,0,0,0,5.89,6,8,8,0,0,0,6.18-2.52l-.41,2.21v.05H120l4.23-21.26v0H121l-2.59,13Z"/><path d="M139.61,21.27a7.29,7.29,0,0,0-5.86,2.7l.48-2.39v0h-3.06L127,42.79v.05h3.11l2.59-13c.66-3.35,3.23-5.77,6.11-5.77a3.53,3.53,0,0,1,3,1.49l0,0,2.52-2.25,0,0a5.78,5.78,0,0,0-4.64-2Z"/><polygon points="88.29 24.23 88.28 24.28 98.87 24.28 84.77 40.23 84.76 40.23 84.23 42.84 99.26 42.84 99.8 40.08 88.56 40.08 102.71 24.14 102.71 24.13 103.24 21.53 88.82 21.53 88.29 24.23 88.29 24.23"/><polygon points="144.67 42.79 144.66 42.84 147.77 42.84 152 21.53 148.95 21.53 144.67 42.79 144.67 42.79"/><path d="M186.76,21.27a7.91,7.91,0,0,0-6.08,2.4l2.41-11.87H180l-6.23,31h3.1l2.59-13c1.11-5.49,5.4-5.77,6.24-5.77a3.44,3.44,0,0,1,3.79,3.7,12.16,12.16,0,0,1-.21,2l-2.64,13.14h3.1l2.73-13.43a10.84,10.84,0,0,0,.22-2.11,5.65,5.65,0,0,0-5.91-6Z"/><path d="M166.18,21.27c-5.63,0-9.58,4-10.85,10.88a19.13,19.13,0,0,0-.3,3.28c0,4.73,2.87,7.67,7.49,7.67a9.85,9.85,0,0,0,7.09-3l0,0-1.79-2.19,0,0,0,0a6.54,6.54,0,0,1-5.09,2.44c-2.2,0-4.56-1.31-4.56-5a16.39,16.39,0,0,1,.34-3.18,12.18,12.18,0,0,1,2.75-6.09,6.32,6.32,0,0,1,4.66-2A4.47,4.47,0,0,1,170,26.37l0,.05,2.28-1.93,0,0,0,0a6.92,6.92,0,0,0-6.15-3.16Z"/><polygon points="150.1 15.68 153.21 15.68 153.99 11.8 150.89 11.8 150.1 15.68 150.1 15.68"/><polygon points="119.92 15.68 123.03 15.68 123.8 11.8 120.7 11.8 119.92 15.68 119.92 15.68"/><polygon points="111.64 15.68 114.75 15.68 115.52 11.8 112.42 11.8 111.64 15.68 111.64 15.68"/><polygon points="70.16 23.83 63.18 23.83 65.63 11.8 6.26 11.8 0.03 42.84 23.7 42.84 25.25 35.08 11.27 35.08 12.12 30.81 26.09 30.81 27.5 23.83 13.52 23.83 14.37 19.56 36.52 19.56 31.84 42.84 41.55 42.84 46.22 19.56 54.37 19.56 49.69 42.84 59.4 42.84 61.79 30.81 68.78 30.81 66.38 42.84 76.08 42.84 82.32 11.8 72.62 11.8 70.16 23.83 70.16 23.83"/></svg>';
const ethKnopf = () => `<p class="konto-eth"><a class="konto-eth-knopf" href="${API}/eduid/start?zurueck=${encodeURIComponent(location.pathname + location.search)}">${ETH_LOGO}<span>Mit ETH-Login anmelden</span></a></p>`;

// ETH-Login (SWITCH edu-ID): true, sobald SWITCH/ETH den Dienst freigegeben hat
const ETH_LOGIN = true;
{
  const a = location.hash.match(/anmeldung=([0-9a-f]{64})/);
  const f = location.hash.match(/anmeldung-fehler=([^&]*)/);
  if (a || f) history.replaceState(null, "", location.pathname + location.search);
  if (a) {
    schreibenJSON(KONTO, { token: a[1], ablauf: Date.now() + 365 * 864e5, admin: false, eth: true });
    queueMicrotask(async () => { try { await abgleichen(); } catch {} anzeigen(); forumEinrichten(); dispatchEvent(new Event("p1-konto-geaendert")); });
  } else if (f) {
    try { sessionStorage.setItem("p1-anmeldung-fehler", decodeURIComponent(f[1])); } catch {}
    queueMicrotask(() => { if (!konto()) document.querySelector(".konto-knopf")?.click(); });
  }
}

// Verwaltungsschlüssel (#verwaltung=…) bzw. Admin-Einladung (#einladung=…) aus dem Link übernehmen
let einladungHinweis = "";
{
  const m = location.hash.match(/verwaltung=([A-Za-z0-9]{16,64})/);
  if (m) { try { localStorage.setItem(VERWALTUNG, m[1]); } catch {} history.replaceState(null, "", location.pathname + location.search); }
  const e = location.hash.match(/einladung=([0-9a-f]{24})/);
  if (e) { try { sessionStorage.setItem("p1-einladung", e[1]); } catch {} history.replaceState(null, "", location.pathname + location.search); }
}
async function einladungEinloesen() {
  let code = ""; try { code = sessionStorage.getItem("p1-einladung") || ""; } catch {}
  if (!code) return;
  if (!konto()) {
    einladungHinweis = "Du wurdest als Admin eingeladen. Melde dich an, um die Einladung anzunehmen.";
    const dlg = document.getElementById("konto");
    if (dlg && !dlg.open) document.querySelector(".konto-knopf")?.click();
    return;
  }
  try {
    const r = await api("/einloesen", { method: "POST", body: JSON.stringify({ code }), headers: { "Content-Type": "text/plain" } });
    try { sessionStorage.removeItem("p1-einladung"); } catch {}
    if (r.ok) { const k = konto(); k.admin = true; schreibenJSON(KONTO, k); einladungHinweis = "Einladung angenommen: Dein Konto hat jetzt Zugang zur Verwaltung."; }
    else einladungHinweis = "Die Einladung ist ungültig oder abgelaufen.";
  } catch {}
  anzeigen();
  dispatchEvent(new Event("p1-konto-geaendert"));
}
document.querySelectorAll(".konto-oeffnen").forEach((b) => b.addEventListener("click", () => setTimeout(anzeigen, 0)));
anzeigen();
abgleichen().then(einladungEinloesen).then(anmeldungAnbieten);

// Nicht angemeldete Besucher: Anmeldung einmal anbieten, nach «Ohne Anmeldung weiter»
// (oder Schliessen) erst nach 7 Tagen wieder. Nicht auf Verwaltung/Datenschutz.
function anmeldungAnbieten() {
  const PAUSE = "p1-anmeldung-angeboten";
  if (konto() || !CLIENT_ID || /verwaltung|datenschutz/.test(location.pathname)) return;
  if (Date.now() - (lesenJSON(PAUSE, 0) || 0) < 7 * 864e5) return;
  setTimeout(() => {
    const dlg = document.getElementById("konto");
    if (!dlg || dlg.open || konto() || document.querySelector("dialog[open]")) return;
    schreibenJSON(PAUSE, Date.now());
    werbung = true;
    dlg.addEventListener("close", () => { werbung = false; }, { once: true });
    document.querySelector(".konto-knopf")?.click();
  }, 1500);
}
