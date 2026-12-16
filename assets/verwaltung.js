// Verwaltung: Nutzungsstatistik und Rückmeldungen (nur mit Verwaltungsschlüssel oder Admin-Konto).
import { api, konto, verwaltungsSchluessel } from "./konto.js?v=d03158c7";

const KAP = {
  index: "Startseite", einfuehrung: "1 Einführung", kinematik: "2 Kinematik", dynamik: "3 Dynamik",
  erhaltungsgroessen: "4 Erhaltungsgrössen", "starre-koerper": "5 Starre Körper", schwingungen: "6 Schwingungen",
  thermodynamik: "7 Thermodynamik", formelsammlung: "Formelsammlung", datenschutz: "Datenschutz", verwaltung: "Verwaltung",
};
const ART = {
  genauer: "Genauer erklärt", kernidee: "Kernidee", "formel-herleitung": "Herleitung (Formelsammlung)", overlay: "Overlay",
  hinweis: "Tipp", loesungsweg: "Lösungsweg", aufgeklappt: "Aufgeklappt", "rueckmeldung-geoeffnet": "Rückmeldeformular", "konto-geoeffnet": "Konto-Dialog",
  aufruf: "Seitenaufruf", frage: "Frage", aufgabe: "Aufgabe", vorhersage: "Vorhersage", "sim-bedient": "Simulation bedient",
  "sim-gesehen": "Simulation gesehen", pdf: "Skript-PDF", "link-extern": "Externer Link", suche: "Suche", rechner: "Rechner",
  "rueckmeldung-gesendet": "Rückmeldung gesendet",
};
const WT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

const $ = (s, r = document) => r.querySelector(s);
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const zahl = (n) => (+n || 0).toLocaleString("de-CH");
const prozent = (a, b) => (b ? Math.round((100 * a) / b) + " %" : "–");
const seiteName = (s) => KAP[s] || s || "–";
function dauer(s) {
  s = Math.round(+s || 0);
  if (s < 60) return s + " s";
  if (s < 3600) return Math.floor(s / 60) + " min " + (s % 60 ? (s % 60) + " s" : "");
  return (s / 3600).toFixed(1) + " h";
}
const zeit = (ts) => new Date(ts).toLocaleString("de-CH", { timeZone: "Europe/Zurich", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const datum = (iso) => new Date(iso).toLocaleDateString("de-CH", { timeZone: "Europe/Zurich", day: "numeric", month: "short", year: "numeric" });

let tage = 30, fragenText = {}, daten = null, meldungen = null;
const wurzel = $("#vw");

// ---------- Tooltip ----------
const tip = document.createElement("div");
tip.className = "vw-tip"; tip.hidden = true; document.body.append(tip);
wurzel.addEventListener("pointerover", (e) => {
  const z = e.target.closest("[data-tip]"); if (!z) return;
  tip.innerHTML = z.dataset.tip; tip.hidden = false;
});
wurzel.addEventListener("pointermove", (e) => {
  if (tip.hidden) return;
  const b = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.min(innerWidth - b - 8, Math.max(8, e.clientX - b / 2)) + "px";
  tip.style.top = (e.clientY - h - 14 < 8 ? e.clientY + 18 : e.clientY - h - 14) + "px";
});
wurzel.addEventListener("pointerout", (e) => { if (e.target.closest("[data-tip]") && !e.relatedTarget?.closest?.("[data-tip]")) tip.hidden = true; });

// ---------- Bausteine ----------
function karte(titel, inhalt, extra = "", breit = false) {
  return `<section class="vw-karte${breit ? " breit" : ""}"><header><h2>${titel}</h2>${extra}</header>${inhalt}</section>`;
}
function liste(zeilen, { max, wert = (z) => z.n, label = (z) => esc(z.ziel || "–"), sub = () => "", tipp, leer = "Noch keine Daten." } = {}) {
  if (!zeilen.length) return `<p class="vw-leer">${leer}</p>`;
  const m = max ?? Math.max(1, ...zeilen.map(wert));
  return `<ol class="vw-balken">${zeilen.map((z) => {
    const w = wert(z);
    return `<li data-tip="${esc(tipp ? tipp(z) : `${label(z)}: <b>${zahl(w)}</b>`)}"><span class="vb-label">${label(z)}${sub(z) ? `<small>${sub(z)}</small>` : ""}</span>
      <span class="vb-spur"><i style="width:${((100 * w) / m).toFixed(1)}%"></i></span><span class="vb-wert">${zahl(w)}</span></li>`;
  }).join("")}</ol>`;
}
function saeulen(reihe, { x, y, xLabel = (r) => r[x], tipp, hoehe = 180, alle = false }) {
  if (!reihe.length) return '<p class="vw-leer">Noch keine Daten.</p>';
  const max = Math.max(1, ...reihe.map((r) => +r[y] || 0));
  const schritt = Math.pow(10, Math.floor(Math.log10(max)));
  const oben = Math.ceil(max / schritt) * schritt;
  const linien = [0, 0.5, 1].map((f) => f * oben);
  const n = reihe.length, jede = alle ? 1 : Math.ceil(n / 8);
  return `<div class="vw-saeulen" style="--h:${hoehe}px"><div class="vs-achse">${linien.slice().reverse().map((l) => `<span>${zahl(Math.round(l))}</span>`).join("")}</div>
    <div class="vs-flaeche">${linien.map((l) => `<i class="vs-linie" style="bottom:${(100 * l) / oben}%"></i>`).join("")}
    <div class="vs-reihe">${reihe.map((r, i) => `<div class="vs-spalte" data-tip="${esc(tipp(r))}"><b style="height:${(100 * (+r[y] || 0)) / oben}%"></b>
      <span class="vs-x">${i % jede === 0 ? esc(xLabel(r)) : ""}</span></div>`).join("")}</div></div></div>`;
}
function stapel(richtig, falsch) {
  const n = richtig + falsch || 1;
  return `<span class="vw-stapel" data-tip="${esc(`Richtig: <b>${zahl(richtig)}</b> · Falsch: <b>${zahl(falsch)}</b>`)}"><i class="r" style="width:${(100 * richtig) / n}%"></i><i class="f" style="width:${(100 * falsch) / n}%"></i></span>`;
}

// ---------- Zugang ----------
function zugangZeigen(meldung = "") {
  $(".vw-steuer").hidden = $(".vw-reiter").hidden = true;
  $(".vw-statistik").innerHTML = ""; $(".vw-meldungen").hidden = true;
  const z = $(".vw-zugang"); z.hidden = false;
  const an = !!konto();
  z.innerHTML = `<div class="vw-karte vw-schmal"><h2>Zugang</h2>
    <p>Diese Seite ist nur für Admins. ${an ? "Dein Konto hat keine Verwaltungsrechte." : "Mit einem Konto anmelden, das Verwaltungsrechte hat."}</p>
    ${an ? "" : '<div class="rm-fuss"><button type="button" class="knopf primaer konto-oeffnen-vw">Mit Konto anmelden</button></div>'}
    ${an ? `<details class="vw-notfall"><summary>Notfallzugang über GitHub</summary>
      <p>Für den Fall, dass der Hauptadmin keinen Zugang mehr hat. Funktioniert nur mit dem GitHub-Konto, dem die Website gehört.</p>
      <ol><li>Hier einen Code anfordern (30 Minuten gültig).</li><li>Auf GitHub im Repository der Website: Actions → «Notfallzugang» → «Run workflow», Code einfügen, starten.</li><li>Nach etwa einer Minute diese Seite neu laden: Dieses Konto ist dann Hauptadmin.</li></ol>
      <div class="rm-fuss"><button type="button" class="knopf vw-notfall-code">Code anfordern</button></div><p class="vw-notfall-aus" role="status"></p></details>` : ""}
    <details class="vw-notfall"><summary>Mit Verwaltungsschlüssel öffnen</summary>
    <form class="vw-schluessel"><label class="rm-feld"><span>Verwaltungsschlüssel</span><input type="password" autocomplete="current-password" required></label>
    <div class="rm-fuss"><button class="knopf">Öffnen</button></div></form></details>
    <p class="rm-status" role="status">${esc(meldung)}</p></div>`;
  z.querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    try { localStorage.setItem("p1-verwaltung", z.querySelector("input").value.trim()); } catch {}
    laden();
  });
  z.querySelector(".vw-notfall-code")?.addEventListener("click", async () => {
    const aus = z.querySelector(".vw-notfall-aus");
    const r = await api("/notfall/anfordern", { method: "POST", body: "{}", headers: { "Content-Type": "text/plain" } }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    aus.innerHTML = r?.ok ? `Code: <b class="vw-code">${esc(j.code)}</b> (gültig bis ${new Date(j.ablauf).toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" })})` : esc(j.fehler || "Nicht möglich.");
  });
  z.querySelector(".konto-oeffnen-vw")?.addEventListener("click", () => document.querySelector(".konto-knopf")?.click());
}

// ---------- Laden ----------
async function laden() {
  if (!verwaltungsSchluessel() && !konto()?.admin) return zugangZeigen();
  $(".vw-statistik").innerHTML = '<p class="vw-leer">Lade Statistik …</p>';
  let r;
  try { r = await api(`/admin/statistik?tage=${tage}`); } catch { return zugangZeigen("Der Server ist nicht erreichbar."); }
  if (r.status === 403) { try { localStorage.removeItem("p1-verwaltung"); } catch {} return zugangZeigen(verwaltungsSchluessel() ? "Schlüssel ungültig." : ""); }
  if (!r.ok) return zugangZeigen("Fehler beim Laden (" + r.status + ").");
  daten = await r.json();
  $(".vw-zugang").hidden = true; $(".vw-steuer").hidden = $(".vw-reiter").hidden = false;
  if (!Object.keys(fragenText).length) fragenText = await fetch("assets/fragen.json").then((x) => x.json()).catch(() => ({}));
  statistikZeigen();
  const ziel = (location.hash.match(/^#(admins|forum|meldungen|sichtbarkeit)$/) || [])[1];
  if (ziel) wurzel.querySelector(`[data-reiter="${ziel}"]`)?.click();
}

function statistikZeigen() {
  const d = daten, k = d.kennzahlen || {};
  const besuche = +k.besuche || 0;
  const tiefe = Object.fromEntries((d.tiefe || []).map((t) => [t.seite, t.tiefe]));
  const kacheln = [
    ["Besuche", zahl(besuche), `${zahl(k.besuche_konto)} mit Konto`],
    ["Seitenaufrufe", zahl(k.aufrufe), besuche ? (k.aufrufe / besuche).toFixed(1) + " pro Besuch" : ""],
    ["Aktive Zeit", dauer(k.sekunden), besuche ? "Ø " + dauer(k.sekunden / besuche) + " pro Besuch" : ""],
    ["Antworten", zahl(k.antworten), prozent(k.richtig, k.antworten) + " richtig"],
    ["Simulationen bedient", zahl(k.sims_bedient), zahl(k.sims_gesehen) + " angesehen"],
    ["Vertiefungen geöffnet", zahl(k.overlays), "Genauer erklärt, Kernideen, Herleitungen"],
    ["Skript-PDF", zahl(k.pdf), "Öffnen und Herunterladen"],
    ["Konten", zahl(d.konten?.n), `${zahl(d.konten?.aktiv)} im Zeitraum aktiv`],
  ];
  // Fragen nach Kapitel und schwierigste Fragen
  const proKap = {};
  const fragen = (d.fragen || []).filter((f) => f.typ !== "vorhersage").map((f) => {
    const info = fragenText[f.ziel];
    const seite = info?.[0] || f.seite;
    proKap[seite] ??= { r: 0, f: 0, g: 0 };
    proKap[seite].r += f.richtig; proKap[seite].f += f.falsch; proKap[seite].g += f.gezeigt;
    return { ...f, seite, abschnitt: info?.[1] || "", text: info?.[2] || f.ziel };
  });
  const schwer = fragen.filter((f) => f.richtig + f.falsch >= 3)
    .sort((a, b) => b.falsch / (b.richtig + b.falsch) - a.falsch / (a.richtig + a.falsch) || b.falsch - a.falsch).slice(0, 12);
  const vorhersagen = (d.fragen || []).filter((f) => f.typ === "vorhersage");
  const metrik = $(".vs-wahl.aktiv")?.dataset.y || "besuche";
  const metrikName = { besuche: "Besuche", aufrufe: "Seitenaufrufe", antworten: "Antworten", sims: "Simulationen bedient" };
  // Lücken im Verlauf mit null auffüllen
  const verlauf = [];
  if (d.verlauf?.length) {
    const map = Object.fromEntries(d.verlauf.map((v) => [v.tag, v]));
    const start = new Date(Date.now() - (tage - 1) * 864e5);
    for (let i = 0; i < Math.max(tage, 1); i++) {
      const t = new Date(start.getTime() + i * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Zurich" });
      verlauf.push(map[t] || { tag: t, besuche: 0, aufrufe: 0, antworten: 0, sims: 0 });
    }
  }
  const stunden = Array.from({ length: 24 }, (_, h) => ({ h, n: (d.stunden || []).find((x) => x.h === h)?.n || 0 }));
  const wochentage = [1, 2, 3, 4, 5, 6, 0].map((w) => ({ w, n: (d.wochentage || []).find((x) => x.w === w)?.n || 0 }));
  const overlays = (d.overlays || []).filter((o) => ["genauer", "kernidee", "formel-herleitung", "overlay"].includes(o.typ));
  const hilfen = (d.overlays || []).filter((o) => ["hinweis", "loesungsweg", "aufgeklappt"].includes(o.typ));
  const abschnitte = {};
  (d.abschnitte || []).forEach((a) => { (abschnitte[a.seite] ??= []).push(a); });

  $(".vw-statistik").innerHTML = `
    <p class="vw-stand">Zeitraum: ${tage === 1 ? "letzte 24 Stunden" : `letzte ${tage} Tage`} · Stand ${zeit(d.stand)} · Geräte mit gespeichertem Verwaltungsschlüssel werden nicht mitgezählt.</p>
    <ul class="vw-kacheln">${kacheln.map(([t, w, s]) => `<li><span class="vk-t">${t}</span><span class="vk-w">${w}</span><span class="vk-s">${s}</span></li>`).join("")}</ul>
    <div class="vw-raster">
    ${karte("Verlauf", saeulen(verlauf, { x: "tag", y: metrik, xLabel: (r) => r.tag.slice(8) + "." + r.tag.slice(5, 7) + ".",
        tipp: (r) => `${datum(r.tag)}<br>${metrikName[metrik]}: <b>${zahl(r[metrik])}</b>` }),
      `<div class="vw-seg klein">${Object.entries(metrikName).map(([y, n]) => `<button type="button" class="vs-wahl${y === metrik ? " aktiv" : ""}" data-y="${y}">${n}</button>`).join("")}</div>`, true)}
    ${karte("Seiten", `<div class="vw-tabelle"><table><thead><tr><th>Seite</th><th>Aufrufe</th><th>Besuche</th><th>Aktive Zeit</th><th>Ø pro Besuch</th><th>Ø Scrolltiefe</th></tr></thead><tbody>
      ${(d.seiten || []).filter((s) => s.aufrufe || s.sekunden).map((s) => `<tr><td>${esc(seiteName(s.seite))}</td><td>${zahl(s.aufrufe)}</td><td>${zahl(s.besuche)}</td><td>${dauer(s.sekunden)}</td>
        <td>${s.besuche ? dauer(s.sekunden / s.besuche) : "–"}</td><td><span class="vw-mini"><i style="width:${Math.round(tiefe[s.seite] || 0)}%"></i></span>${tiefe[s.seite] != null ? Math.round(tiefe[s.seite]) + " %" : "–"}</td></tr>`).join("") || '<tr><td colspan="6" class="vw-leer">Noch keine Daten.</td></tr>'}
      </tbody></table></div>`, "", true)}
    ${karte("Kontrollfragen und Aufgaben nach Kapitel", Object.keys(proKap).length ? `<ol class="vw-balken vw-stapelliste">${Object.entries(proKap).sort((a, b) => (KAP[a[0]] || a[0]).localeCompare(KAP[b[0]] || b[0], "de")).map(([s, p]) =>
        `<li><span class="vb-label">${esc(seiteName(s))}<small>${zahl(p.r + p.f)} Antworten · ${prozent(p.r, p.r + p.f)} richtig${p.g ? ` · ${zahl(p.g)}× Lösung gezeigt` : ""}</small></span>${stapel(p.r, p.f)}</li>`).join("")}</ol>
        <p class="vw-legende"><span><i class="r"></i>richtig</span><span><i class="f"></i>falsch</span></p>` : '<p class="vw-leer">Noch keine Antworten.</p>')}
    ${karte("Schwierigste Fragen", schwer.length ? `<ol class="vw-fragen">${schwer.map((f) => `<li><span class="vf-q">${esc(f.text)}<small>${esc(seiteName(f.seite))}${f.abschnitt ? " · " + esc(f.abschnitt) : ""} · ${esc(f.ziel)}</small></span>
        <span class="vf-w">${prozent(f.falsch, f.richtig + f.falsch)} falsch<small>${zahl(f.richtig + f.falsch)} Antworten</small></span></li>`).join("")}</ol>` : '<p class="vw-leer">Erst ab drei Antworten pro Frage.</p>')}
    ${karte("Simulationen", liste(d.sims || [], { wert: (z) => z.bedient, label: (z) => esc(z.ziel), sub: (z) => `${zahl(z.gesehen)}× angesehen · ${esc(seiteName(z.seite))}`,
        tipp: (z) => `${esc(z.ziel)}<br>Bedient: <b>${zahl(z.bedient)}</b> · Angesehen: <b>${zahl(z.gesehen)}</b>` }) + '<p class="vw-notiz">Balken: Besuche, in denen die Simulation bedient wurde. Angesehen: mindestens 3 s zur Hälfte sichtbar.</p>')}
    ${karte("Geöffnete Vertiefungen", liste(overlays.slice(0, 25), { label: (z) => esc(z.ziel), sub: (z) => ART[z.typ] || z.typ }))}
    ${karte("Tipps und Lösungswege", liste(hilfen.slice(0, 25), { label: (z) => esc(z.ziel), sub: (z) => ART[z.typ] || z.typ }))}
    ${karte("Vorhersagefragen", vorhersagen.length ? `<ol class="vw-balken vw-stapelliste">${vorhersagen.map((f) => `<li><span class="vb-label">${esc(fragenText[f.ziel]?.[2] || f.ziel)}<small>${zahl(f.richtig + f.falsch)} Antworten</small></span>${stapel(f.richtig, f.falsch)}</li>`).join("")}</ol>` : '<p class="vw-leer">Noch keine Daten.</p>')}
    ${karte("Tageszeit", saeulen(stunden, { x: "h", y: "n", xLabel: (r) => (r.h % 3 === 0 ? r.h + "h" : ""), alle: true, hoehe: 140, tipp: (r) => `${r.h}–${r.h + 1} Uhr: <b>${zahl(r.n)}</b> Seitenaufrufe` }))}
    ${karte("Wochentag", saeulen(wochentage, { x: "w", y: "n", xLabel: (r) => WT[r.w], alle: true, hoehe: 140, tipp: (r) => `${WT[r.w]}: <b>${zahl(r.n)}</b> Seitenaufrufe` }))}
    ${karte("Herkunft", liste(d.herkunft || [], { label: (z) => esc(z.ziel === "direkt" ? "Direkt oder Lesezeichen" : z.ziel) }))}
    ${karte("Geräte", liste(d.geraete || []))}
    ${karte("Browser", liste(d.browser || []))}
    ${karte("Länder", liste(d.laender || [], { label: (z) => esc(z.ziel ? (new Intl.DisplayNames(["de-CH"], { type: "region" }).of(z.ziel) || z.ziel) : "unbekannt") }))}
    ${karte("Suchbegriffe in der Formelsammlung", liste(d.suche || []))}
    ${karte("Skript, Links und Rechner", liste(d.sonstiges || [], { label: (z) => esc(ART[z.typ] || z.typ), sub: (z) => esc([z.ziel, z.wert].filter(Boolean).join(" · ")) }))}
    ${karte("Gelesene Abschnitte", Object.keys(abschnitte).length ? Object.entries(abschnitte).map(([s, l]) =>
        `<details class="vw-auf"><summary>${esc(seiteName(s))}<span>${l.length} Abschnitte</span></summary>${liste(l, { label: (z) => esc(z.ziel) })}</details>`).join("") + '<p class="vw-notiz">Besuche, in denen die Überschrift des Abschnitts ins Bild gescrollt wurde.</p>' : '<p class="vw-leer">Noch keine Daten.</p>', "", true)}
    ${karte("Letzte Ereignisse", `<div class="vw-tabelle"><table><thead><tr><th>Zeit</th><th>Seite</th><th>Ereignis</th><th>Detail</th><th>Gerät</th></tr></thead><tbody>
      ${(d.zuletzt || []).map((e) => `<tr><td>${zeit(e.ts)}</td><td>${esc(seiteName(e.seite))}</td><td>${esc(ART[e.typ] || e.typ)}</td><td>${esc(fragenText[e.ziel]?.[2]?.slice(0, 70) || e.ziel)}${e.wert ? ` <span class="vw-wert">${esc(e.wert)}</span>` : ""}</td><td>${esc(e.geraet)} · ${esc(e.land)}</td></tr>`).join("") || '<tr><td colspan="5" class="vw-leer">Noch keine Daten.</td></tr>'}
      </tbody></table></div>`, "", true)}
    </div>`;  formeln($(".vw-statistik"));
}
function formeln(el) {
  const go = () => window.renderMathInElement?.(el, { delimiters: [{ left: "$$", right: "$$", display: true }, { left: "\\(", right: "\\)", display: false }], throwOnError: false });
  window.renderMathInElement ? go() : addEventListener("load", go, { once: true });
}

// ---------- Rückmeldungen und Issues ----------
let filterQuelle = "", filterZustand = "open";
async function meldungenLaden(neu = false) {
  const box = $(".vw-meldungen");
  if (!meldungen || neu) {
    box.innerHTML = '<p class="vw-leer">Lade Rückmeldungen …</p>';
    const r = await api("/admin/issues").catch(() => null);
    if (!r || !r.ok) { box.innerHTML = '<p class="vw-leer">Rückmeldungen konnten nicht geladen werden.</p>'; return; }
    meldungen = (await r.json()).issues || [];
  }
  const gef = meldungen.filter((m) => !m.fehler && (!filterQuelle || m.quelle === filterQuelle) && (filterZustand === "all" || m.zustand === filterZustand));
  const zaehl = (q, z) => meldungen.filter((m) => !m.fehler && (!q || m.quelle === q) && (z === "all" || m.zustand === z)).length;
  const text = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/_(.+?)_/g, "<i>$1</i>")
    .split("\n").map((z) => (z.startsWith("&gt; ") ? `<q>${z.slice(5)}</q>` : z === "---" ? "" : z)).filter((z, i, a) => z || a[i - 1]).join("<br>");
  box.innerHTML = `<div class="vw-filter"><div class="vw-seg klein">${[["", "Alle"], ["Website", "Website"], ["Skript", "Skript"]].map(([q, n]) =>
      `<button type="button" data-quelle="${q}" class="${q === filterQuelle ? "aktiv" : ""}">${n} <span>${zaehl(q, filterZustand)}</span></button>`).join("")}</div>
    <div class="vw-seg klein">${[["open", "Offen"], ["closed", "Erledigt"], ["all", "Alle"]].map(([z, n]) =>
      `<button type="button" data-zustand="${z}" class="${z === filterZustand ? "aktiv" : ""}">${n}</button>`).join("")}</div>
    ${meldungen.filter((m) => m.fehler).map((m) => `<span class="vw-warn">${esc(m.quelle)}: GitHub-Fehler ${m.fehler}</span>`).join("")}</div>
    ${gef.length ? `<ol class="vw-issues">${gef.map((m) => `<li class="${m.zustand}"><header><span class="vi-quelle">${esc(m.quelle)}</span><span class="vi-nr">#${m.nr}</span>
      ${m.labels.map((l) => `<span class="vi-label">${esc(l)}</span>`).join("")}<span class="vi-zeit">${datum(m.erstellt)}${m.kommentare ? ` · ${m.kommentare} Kommentar${m.kommentare > 1 ? "e" : ""}` : ""}</span></header>
      <h3>${esc(m.titel)}</h3><div class="vi-text">${text(m.text)}</div>
      <div class="vi-aktionen">${m.zustand === "open"
        ? `<button type="button" class="knopf primaer vi-akt" data-aktion="schliessen" data-quelle="${esc(m.quelle)}" data-nr="${m.nr}">Als erledigt markieren</button>`
        : `<button type="button" class="knopf vi-akt" data-aktion="oeffnen" data-quelle="${esc(m.quelle)}" data-nr="${m.nr}">Wieder öffnen</button>`}
        <button type="button" class="knopf leise vi-akt" data-aktion="loeschen" data-quelle="${esc(m.quelle)}" data-nr="${m.nr}">Löschen</button>
        <a class="vi-link" href="${esc(m.url)}" target="_blank" rel="noopener">Auf GitHub ›</a><span class="vi-meldung" role="status"></span></div></li>`).join("")}</ol>` : '<p class="vw-leer">Keine Einträge.</p>'}`;
}

async function issueAktion(b) {
  const li = b.closest("li"), meldung = li.querySelector(".vi-meldung");
  if (b.dataset.aktion === "loeschen" && b.dataset.sicher !== "1") { b.dataset.sicher = "1"; b.textContent = "Endgültig löschen?"; return; }
  li.querySelectorAll("button").forEach((x) => { x.disabled = true; });
  const r = await api("/admin/issue", { method: "POST", body: JSON.stringify({ quelle: b.dataset.quelle, nr: b.dataset.nr, aktion: b.dataset.aktion }), headers: { "Content-Type": "text/plain" } }).catch(() => null);
  if (!r || !r.ok) {
    const j = r ? await r.json().catch(() => ({})) : {};
    meldung.textContent = j.fehler || "Fehlgeschlagen.";
    li.querySelectorAll("button").forEach((x) => { x.disabled = false; });
    return;
  }
  const m = meldungen.find((x) => x.quelle === b.dataset.quelle && String(x.nr) === b.dataset.nr);
  if (b.dataset.aktion === "loeschen") meldungen = meldungen.filter((x) => x !== m);
  else if (m) m.zustand = b.dataset.aktion === "oeffnen" ? "open" : "closed";
  meldungenLaden();
}

// ---------- Admins ----------
let neuerLink = "";
async function adminsLaden() {
  const box = $(".vw-admins");
  const r = await api("/admin/admins").catch(() => null);
  if (!r || !r.ok) { box.innerHTML = '<p class="vw-leer">Admins konnten nicht geladen werden.</p>'; return; }
  const { admins = [], einladungen = [], schluessel = false } = await r.json();
  const tag = (ts) => (ts ? new Date(ts).toLocaleDateString("de-CH", { timeZone: "Europe/Zurich", day: "numeric", month: "short", year: "numeric" }) : "–");
  box.innerHTML = `<div class="vw-raster">
    ${karte("Konten mit Verwaltungsrechten", (admins.length ? `<ol class="vw-admliste">${admins.map((a) => `<li>
      <span class="va-name">${esc(a.name || a.notiz || "Noch kein Name")} <span class="fo-rolle">${esc(a.rolle || "Admin")}</span>${a.ich ? ' <span class="vi-label">du</span>' : ""}<small>seit ${tag(a.erstellt)} · zuletzt aktiv ${tag(a.zuletzt)}</small></span>
      <span class="va-knoepfe">${a.ich || schluessel ? `<button type="button" class="knopf leise va-bearbeiten" data-sub="${esc(a.sub)}" data-name="${esc(a.name || a.notiz || "")}" data-rolle="${esc(a.rolle || "Admin")}">Bearbeiten</button>` : ""}
      ${a.ich && !a.haupt && (admins.length > 1 || schluessel) ? `<button type="button" class="knopf leise va-entziehen" data-sub="${esc(a.sub)}">Eigene Rechte abgeben</button>` : ""}
      ${!a.ich && !a.haupt && schluessel ? `<button type="button" class="knopf leise va-haupt" data-sub="${esc(a.sub)}">Zum Hauptadmin machen</button>` : ""}
      ${!a.ich && !a.haupt && schluessel ? `<button type="button" class="knopf leise va-entziehen" data-sub="${esc(a.sub)}">Rechte entziehen</button>` : ""}</span></li>`).join("")}</ol>`
      : '<p class="vw-leer">Noch kein Konto mit Verwaltungsrechten. Melde dich auf diesem Gerät mit Google an; weil der Verwaltungsschlüssel hier gespeichert ist, erhält dein Konto die Rechte automatisch.</p>')
      + '<p class="vw-notiz">Gespeichert ist nur eine anonyme Kennung. Name und Rolle gelten überall auf der Website, auch im Forum. Alle Admins können neue Admins einladen und die eigenen Rechte abgeben. Name und Rolle ändert jeder Admin selbst (hier oder direkt im Forum). Nur der Hauptadmin kann anderen die Rechte entziehen und ihre Angaben ändern; ihm selbst lassen sich die Rechte nicht entziehen. Er kann die Hauptadmin-Rolle aber mit «Zum Hauptadmin machen» an einen anderen Admin übertragen und danach die eigenen Rechte abgeben und sein Konto löschen. Es gibt immer genau einen Hauptadmin. Wer die Rechte abgibt, schreibt danach unter einem Zufallsnamen. Notfall: Auf der Verwaltungsseite mit dem gewünschten Konto einen Code anfordern und auf GitHub den Workflow «Notfallzugang» starten.</p>')}
    ${karte("Neuen Admin einladen", `<form class="vw-einladen"><label class="rm-feld"><span>Name (mit Titel, z. B. Prof. Dr. Anna Muster)</span><input name="name" maxlength="48" required></label>
      <label class="rm-feld"><span>Rolle (z. B. Dozentin, Assistenz, Admin)</span><input name="rolle" maxlength="30" value="Admin"></label>
      <div class="rm-fuss"><button class="knopf primaer">Einladungslink erstellen</button></div></form>
      ${neuerLink ? `<div class="vw-link"><p>Diesen Link an die Person schicken. Er gilt 7 Tage und nur einmal; beim Öffnen meldet sie sich mit Google an und erhält die Rechte.</p>
        <div class="vw-kopie"><input readonly value="${esc(neuerLink)}"><button type="button" class="knopf va-kopieren">Kopieren</button></div></div>` : ""}
      ${einladungen.length ? `<p class="vw-notiz">Offene Einladungen: ${einladungen.map((e) => `${esc(e.name || e.notiz || "ohne Namen")}${e.rolle ? ` (${esc(e.rolle)})` : ""}, bis ${tag(e.ablauf)}`).join(", ")}</p>` : ""}`)}
  </div>`;
  box.querySelector(".vw-einladen").addEventListener("submit", async (e) => {
    e.preventDefault();
    const el = e.target.elements;
    const r2 = await api("/admin/einladung", { method: "POST", body: JSON.stringify({ notiz: el.name.value.trim(), name: el.name.value.trim(), rolle: el.rolle.value.trim() }), headers: { "Content-Type": "text/plain" } }).catch(() => null);
    if (r2?.ok) { const j = await r2.json(); neuerLink = `${location.origin}/verwaltung.html#einladung=${j.code}`; }
    else if (r2) { const j = await r2.json().catch(() => ({})); neuerLink = ""; adminsLaden().then(() => alertText(j.fehler || "Nicht möglich.")); return; }
    adminsLaden();
  });
  box.querySelector(".va-kopieren")?.addEventListener("click", (e) => {
    navigator.clipboard?.writeText(neuerLink).then(() => { e.target.textContent = "Kopiert"; }).catch(() => box.querySelector(".vw-kopie input").select());
  });
  box.querySelectorAll(".va-entziehen").forEach((b) => b.addEventListener("click", async () => {
    if (b.dataset.sicher !== "1") { b.dataset.sicher = "1"; b.textContent = "Wirklich? Nochmals klicken"; return; }
    const r3 = await api("/admin/entziehen", { method: "POST", body: JSON.stringify({ sub: b.dataset.sub }), headers: { "Content-Type": "text/plain" } }).catch(() => null);
    if (r3 && !r3.ok) { const j = await r3.json().catch(() => ({})); alertText(j.fehler || "Nicht möglich."); }
    adminsLaden();
  }));
  box.querySelectorAll(".va-haupt").forEach((b) => b.addEventListener("click", async () => {
    if (b.dataset.sicher !== "1") { b.dataset.sicher = "1"; b.textContent = "Rolle wirklich übertragen? Nochmals klicken"; return; }
    const r4 = await api("/admin/hauptuebertragen", { method: "POST", body: JSON.stringify({ sub: b.dataset.sub }), headers: { "Content-Type": "text/plain" } }).catch(() => null);
    if (r4 && !r4.ok) { const j = await r4.json().catch(() => ({})); alertText(j.fehler || "Nicht möglich."); }
    adminsLaden();
  }));
  // Ein Formular: Name und Rolle gelten überall (Verwaltung und Forum)
  box.querySelectorAll(".va-bearbeiten").forEach((b) => b.addEventListener("click", () => {
    const li = b.closest("li");
    li.innerHTML = `<form class="vw-einladen va-bearbeiten-form">
      <label class="rm-feld"><span>Name (mit Titel, z. B. Prof. Dr. Anna Muster)</span><input name="name" maxlength="48" required value="${esc(b.dataset.name)}"></label>
      <label class="rm-feld"><span>Rolle (z. B. Dozentin, Assistenz, Admin)</span><input name="rolle" maxlength="30" value="${esc(b.dataset.rolle)}"></label>
      <div class="rm-fuss"><button class="knopf primaer">Speichern</button><button type="button" class="knopf va-abbrechen">Abbrechen</button></div></form>`;
    li.querySelector("input").focus();
    li.querySelector(".va-abbrechen").addEventListener("click", () => adminsLaden());
    li.querySelector("form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const el = e.target.elements, h = { "Content-Type": "text/plain" };
      let fehler = "";
      const r4 = await api("/admin/forumname", { method: "POST", body: JSON.stringify({ sub: b.dataset.sub, name: el.name.value.trim(), rolle: el.rolle.value.trim() }), headers: h }).catch(() => null);
      if (!r4?.ok) fehler = (r4 ? (await r4.json().catch(() => ({}))).fehler : "") || "Name und Rolle: nicht möglich.";
      else await api("/admin/notiz", { method: "POST", body: JSON.stringify({ sub: b.dataset.sub, notiz: el.name.value.trim() }), headers: h }).catch(() => null);
      await adminsLaden();
      if (fehler) alertText(fehler);
    });
  }));
}
function alertText(t) { const p = document.createElement("p"); p.className = "vw-warn"; p.textContent = t; $(".vw-admins").prepend(p); }

// ---------- Sichtbarkeit: Bereiche für Besucher ausblenden ----------
const SICHT = [
  ["Kapitel", [["kap-einfuehrung", "1 Einführung"], ["kap-kinematik", "2 Kinematik"], ["kap-dynamik", "3 Dynamik"],
    ["kap-erhaltungsgroessen", "4 Erhaltungsgrössen"], ["kap-starre-koerper", "5 Starre Körper"], ["kap-schwingungen", "6 Schwingungen"],
    ["kap-thermodynamik", "7 Thermodynamik"], ["mathematik", "M Mathematische Werkzeuge"]]],
  ["Inhalte auf allen Seiten", [["simulationen", "Simulationen", "In den Kapiteln und die Galerie auf der Startseite"],
    ["fragen", "Kontrollfragen und Übungsaufgaben", "Mit Fortschrittsanzeige und Prüfungsvorbereitung"]]],
  ["Weitere Seiten", [["formelsammlung", "Formelsammlung", "Auch die Grundgleichungen auf der Startseite"],
    ["skript", "Skript-PDF", "Download, Kapitel-PDFs und Rückmeldung zum Skript"], ["forum", "Forum"]]],
];
const NUR_SKRIPT = ["kap-einfuehrung", "kap-kinematik", "kap-dynamik", "kap-erhaltungsgroessen", "kap-starre-koerper", "kap-schwingungen",
  "kap-thermodynamik", "mathematik", "simulationen", "fragen", "formelsammlung"];
const HINWEISE = [
  ["Überarbeitung", "Dieser Teil der Website wird zurzeit überarbeitet und ist bald wieder verfügbar. Das Skript steht weiterhin als PDF zur Verfügung."],
  ["Im Aufbau", "Dieser Teil der Website befindet sich noch im Aufbau und wird freigeschaltet, sobald er fertig ist. Das Skript steht bereits als PDF zur Verfügung."],
  ["Schrittweise Freigabe", "Weitere Inhalte werden schrittweise freigeschaltet. Bis dahin steht das Skript als PDF zur Verfügung."],
  ["Vorübergehend ausgeblendet", "Ein Teil der Inhalte ist vorübergehend ausgeblendet. Das Skript als PDF, das Forum und die Rückmeldung bleiben verfügbar."],
  ["Kein Hinweis", ""],
];
async function sichtbarkeitLaden() {
  const box = $(".vw-sichtbarkeit");
  if (!box.innerHTML) box.innerHTML = '<p class="vw-leer">Lade …</p>';
  const r = await api("/admin/sperre").catch(() => null);
  if (!r || !r.ok) { box.innerHTML = '<p class="vw-leer">Einstellung konnte nicht geladen werden.</p>'; return; }
  sichtbarkeitZeigen(await r.json());
}
function sichtbarkeitZeigen(st, meldung = "") {
  const box = $(".vw-sichtbarkeit"), zu = new Set(st.bereiche || []);
  const stand = st.zeit ? `Zuletzt geändert ${zeit(st.zeit)}${st.von ? " von " + esc(st.von) : ""}.` : "Noch nie geändert: Alles ist sichtbar.";
  box.innerHTML = `<div class="vw-raster">
    ${karte("Für Besucher sichtbar", `<form class="vw-sicht">
      <div class="vw-sicht-vorlagen"><button type="button" class="knopf leise vs-vorlage" data-vorlage="nur-skript">Nur Skript, Forum und Rückmeldung</button>
      <button type="button" class="knopf leise vs-vorlage" data-vorlage="alles">Alles sichtbar</button></div>
      <div class="vw-sicht-gruppe"><h3>Zugang</h3><div class="vs-eintrag"><label class="vw-sicht-zeile"><span>Nur mit ETH-Login</span>
        <input type="checkbox" class="vs-eth" name="nur-eth" role="switch"${zu.has("nur-eth") ? " checked" : ""} aria-label="Zugang nur mit ETH-Login"></label>
        <p class="vs-erkl">Eingeschaltet sieht die Website nur, wer mit dem ETH-Login angemeldet ist. Alle anderen sehen nur eine Anmeldeseite. Admins sehen weiterhin alles, auch mit Google-Login.</p></div></div>
      ${SICHT.map(([titel, zeilen]) => `<div class="vw-sicht-gruppe"><h3>${titel}</h3>${zeilen.map(([id, name, erkl]) => `
        <div class="vs-eintrag"><label class="vw-sicht-zeile${zu.has(id) ? " zu" : ""}"><span>${esc(name)}</span>
        <input type="checkbox" name="${id}" role="switch"${zu.has(id) ? "" : " checked"} aria-label="${esc(name)} sichtbar"></label>${erkl ? `<p class="vs-erkl">${esc(erkl)}</p>` : ""}</div>`).join("")}</div>`).join("")}
      <div class="vs-hinweis"><p class="vs-hinweis-titel">Hinweis für Besucher (freiwillig)</p>
      <div class="vs-vorlagen" role="group" aria-label="Standardnachricht wählen">${HINWEISE.map(([n, t]) => `<button type="button" class="vs-chip${t === (st.text || "") ? " aktiv" : ""}" data-text="${esc(t)}">${esc(n)}</button>`).join("")}<button type="button" class="vs-chip vs-eigen${st.text && !HINWEISE.some(([, t]) => t === st.text) ? " aktiv" : ""}">Eigener Text</button></div>
      <div class="vs-feld"${st.text ? "" : " hidden"}><textarea name="text" rows="3" maxlength="300" aria-label="Hinweis für Besucher" placeholder="Standardnachricht wählen oder eigenen Text schreiben">${esc(st.text || "")}</textarea>
      <p class="vs-erkl">Erscheint auf der Startseite und auf ausgeblendeten Seiten, nur solange etwas ausgeblendet ist.</p></div></div>
      <div class="rm-fuss"><button class="knopf primaer">Speichern</button><a class="knopf leise" href="index.html" data-vorschau>Besucheransicht öffnen</a><span class="vi-meldung" role="status">${esc(meldung)}</span></div>
      <p class="vw-notiz">${stand}</p></form>`)}
    ${karte("So funktioniert es", `<ol>
      <li>Ausgeblendete Bereiche verschwinden für Besucher aus Navigation, Startseite und Fusszeile. Wer eine ausgeblendete Seite direkt aufruft, sieht einen kurzen Hinweis mit Links zur Startseite, zum Skript und zum Forum.</li>
      <li>Admins sehen weiterhin alles. Oben auf jeder Seite steht dann eine Leiste mit den ausgeblendeten Bereichen; «Als Besucher ansehen» zeigt die Website so, wie Besucher sie sehen (nur im aktuellen Tab).</li>
      <li>«Nur mit ETH-Login» zeigt allen ohne ETH-Anmeldung nur eine Anmeldeseite. ETH-Konten und Admins (auch mit Google) sehen die Website normal.</li>
      <li>Die Änderung gilt sofort nach dem Speichern, ohne neuen Upload. Die Rückmeldung bleibt immer erreichbar.</li>
      <li>Es ist ein Ausblenden, kein Zugriffsschutz: Die Seiten liegen öffentlich auf GitHub, wer den Quellcode kennt, findet die Inhalte weiterhin.</li></ol>`)}
  </div>`;
  const form = box.querySelector("form");
  form.addEventListener("change", (e) => {
    const l = e.target.closest(".vw-sicht-zeile"); if (!l) return;
    l.classList.toggle("zu", !e.target.checked);
    form.querySelector(".vi-meldung").textContent = "Noch nicht gespeichert.";
  });
  form.querySelectorAll(".vs-vorlage").forEach((b) => b.addEventListener("click", () => {
    form.querySelectorAll('input[type="checkbox"]:not(.vs-eth)').forEach((c) => {
      c.checked = !(b.dataset.vorlage === "nur-skript" && NUR_SKRIPT.includes(c.name));
      c.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }));
  const feld = form.elements.text;
  // Bei «Kein Hinweis» verschwindet das Textfeld
  const feldZeigen = () => { form.querySelector(".vs-feld").hidden = form.querySelector(".vs-chip.aktiv")?.dataset.text === ""; };
  const chipsAbgleichen = () => {
    const t = feld.value.trim(), vorlage = HINWEISE.some(([, x]) => x === t);
    form.querySelectorAll(".vs-chip").forEach((c) => c.classList.toggle("aktiv", c.classList.contains("vs-eigen") ? !!t && !vorlage : c.dataset.text === t));
    feldZeigen();
  };
  form.querySelector(".vs-eigen").addEventListener("click", (e) => {
    if (HINWEISE.some(([, x]) => x === feld.value.trim())) feld.value = "";
    form.querySelectorAll(".vs-chip").forEach((c) => c.classList.toggle("aktiv", c === e.currentTarget));
    feldZeigen(); feld.focus();
  });
  form.querySelectorAll(".vs-chip:not(.vs-eigen)").forEach((c) => c.addEventListener("click", () => {
    feld.value = c.dataset.text; chipsAbgleichen();
    form.querySelector(".vi-meldung").textContent = "Noch nicht gespeichert.";
  }));
  feld.addEventListener("input", chipsAbgleichen);
  form.querySelector("[data-vorschau]").addEventListener("click", () => { try { sessionStorage.setItem("p1-sperre-vorschau", "1"); } catch {} });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const knopf = form.querySelector(".knopf.primaer"); knopf.disabled = true;
    const bereiche = [...form.querySelectorAll('input[type="checkbox"]:not(.vs-eth):not(:checked)')].map((c) => c.name);
    if (form.querySelector(".vs-eth").checked) bereiche.push("nur-eth");
    const r = await api("/admin/sperre", { method: "POST", body: JSON.stringify({ bereiche, text: form.elements.text.value.trim() }), headers: { "Content-Type": "text/plain" } }).catch(() => null);
    if (!r || !r.ok) { knopf.disabled = false; form.querySelector(".vi-meldung").textContent = "Speichern fehlgeschlagen."; return; }
    const j = await r.json();
    try { localStorage.setItem("p1-sperre", JSON.stringify({ bereiche: j.bereiche, text: j.text, zeit: j.zeit })); } catch {}
    const n = j.bereiche.filter((b) => b !== "nur-eth").length, eth = j.bereiche.includes("nur-eth") ? " Zugang nur mit ETH-Login." : "";
    sichtbarkeitZeigen(j, (n ? `Gespeichert: ${n} Bereich${n > 1 ? "e" : ""} ausgeblendet.` : "Gespeichert: Alle Bereiche sichtbar.") + eth);
  });
}

// ---------- Forum-Moderation ----------
async function forumLaden() {
  const box = $(".vw-forum");
  const r = await api("/admin/forum").catch(() => null);
  if (!r || !r.ok) { box.innerHTML = '<p class="vw-leer">Forum konnte nicht geladen werden.</p>'; return; }
  const { meldungen = [], gesperrt = [], zahlen = {}, bereiche = [] } = await r.json();
  const zeitpunkt = (ts) => new Date(ts).toLocaleString("de-CH", { timeZone: "Europe/Zurich", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  box.innerHTML = `<ul class="vw-kacheln"><li><span class="vk-w">${zahlen.beitraege || 0}</span><span class="vk-n">Diskussionen</span></li><li><span class="vk-w">${zahlen.antworten || 0}</span><span class="vk-n">Antworten</span></li><li><span class="vk-w">${zahlen.schreibende || 0}</span><span class="vk-n">Schreibende</span></li><li><span class="vk-w">${meldungen.length}</span><span class="vk-n">Offene Meldungen</span></li></ul>
  <div class="vw-raster">
  ${karte("Gemeldete Beiträge", meldungen.length ? `<ol class="vw-issues">${meldungen.map((m) => `<li class="vw-issue">
    <p class="vi-kopf"><a href="forum.html#b=${m.beitrag}" target="_blank" rel="noopener">${esc(m.titel || "Beitrag")}</a> <span class="vi-label">${m.art === "a" ? "Antwort" : "Diskussion"}</span>${m.versteckt ? ' <span class="vi-label">ausgeblendet</span>' : ""}${m.gesperrt ? ' <span class="vi-label">Autor gesperrt</span>' : ""}</p>
    <p class="vi-meta">${esc(m.name || "")} · ${m.n} ${m.n === 1 ? "Meldung" : "Meldungen"} · zuletzt ${zeitpunkt(m.zuletzt)}</p>
    <blockquote class="vi-text">${esc((m.text || "(bereits gelöscht)").slice(0, 600))}</blockquote>
    ${m.gruende ? `<p class="vi-meta">Gründe: ${esc(m.gruende.slice(0, 400))}</p>` : ""}
    <p class="vi-aktionen"><button type="button" class="knopf fa-akt" data-aktion="loeschen" data-art="${m.art}" data-id="${m.ziel}">Beitrag löschen</button>
    ${m.gesperrt ? "" : `<button type="button" class="knopf fa-akt" data-aktion="sperren" data-art="${m.art}" data-id="${m.ziel}">Autor sperren</button>`}
    <button type="button" class="knopf leise fa-akt" data-aktion="name" data-art="${m.art}" data-id="${m.ziel}">Namen zurücksetzen</button>
    <button type="button" class="knopf leise fa-akt" data-aktion="verwerfen" data-art="${m.art}" data-id="${m.ziel}">Meldung verwerfen</button></p></li>`).join("")}</ol>`
    : '<p class="vw-leer">Keine offenen Meldungen.</p>')}
  ${karte("Themen", `<ol class="vw-bereiche">${bereiche.map((b, i) => `<li><span class="va-name">${esc(b.titel)}${b.nur_admin ? ' <span class="vi-label">nur Admins eröffnen</span>' : ""}<small>${esc(b.beschreibung || "")}</small></span>
      <span class="va-knoepfe"><button type="button" class="knopf leise fb-akt" data-aktion="hoch" data-slug="${esc(b.slug)}"${i ? "" : " disabled"} aria-label="Nach oben">↑</button><button type="button" class="knopf leise fb-akt" data-aktion="runter" data-slug="${esc(b.slug)}"${i < bereiche.length - 1 ? "" : " disabled"} aria-label="Nach unten">↓</button>
      <button type="button" class="knopf leise fb-bearbeiten" data-slug="${esc(b.slug)}">Bearbeiten</button><button type="button" class="knopf leise fb-akt" data-aktion="loeschen" data-slug="${esc(b.slug)}">Löschen</button></span></li>`).join("")}</ol>
    <form class="vw-bereichform"><input type="hidden" name="slug"><p class="vw-notiz fb-modus">Neues Thema anlegen</p>
      <label class="rm-feld"><span>Titel</span><input name="titel" maxlength="60" required placeholder="z. B. Fragen zur Prüfung"></label>
      <label class="rm-feld"><span>Beschreibung</span><input name="beschreibung" maxlength="400"></label>
      <label class="rm-feld"><span>Bezeichnung der Zustimmung (leer = «Hilfreich»)</span><input name="stimme" maxlength="40" placeholder="z. B. Betrifft mich auch"></label>
      <label class="zeile"><input type="checkbox" name="nur_admin"> Nur Admins dürfen hier Diskussionen eröffnen (Antworten bleiben offen)</label>
      <div class="rm-fuss"><button class="knopf primaer">Speichern</button></div></form>
    <p class="vw-notiz">Nur Admins legen Themen an; Diskussionen darin eröffnen alle freigeschalteten Nutzer. Beim Löschen eines Themas werden seine Diskussionen nach «Allgemein» verschoben.</p>`)}
  ${karte("Gesperrte Namen", (gesperrt.length ? `<ul class="vw-admliste">${gesperrt.map((g) => `<li><span class="va-name">${esc(g.name || "ohne Namen")}</span><span class="va-knoepfe"><button type="button" class="knopf leise fa-akt" data-aktion="entsperren" data-name="${esc(g.name || "")}">Entsperren</button></span></li>`).join("")}</ul>`
    : '<p class="vw-leer">Niemand gesperrt.</p>') + '<p class="vw-notiz">Im Forum selbst können Admins jeden Beitrag löschen und Autoren sperren. Beiträge mit drei Meldungen werden automatisch ausgeblendet, bis sie hier überprüft sind. «Namen zurücksetzen» ersetzt einen unpassenden selbst gewählten Namen durch einen zufälligen; die Person kann danach eine Woche lang keinen eigenen Namen wählen.</p>')}
  </div>`;
  forumBereiche = bereiche; bereichFormular();
}
let forumBereiche = [];
async function bereichAktion(b) {
  if (b.dataset.aktion === "loeschen" && b.dataset.sicher !== "1") { b.dataset.sicher = "1"; b.textContent = "Wirklich?"; return; }
  await api("/admin/forum-bereich", { method: "POST", body: JSON.stringify({ aktion: b.dataset.aktion, slug: b.dataset.slug }), headers: { "Content-Type": "text/plain" } }).catch(() => null);
  forumLaden();
}
function bereichFormular() {
  const f = $(".vw-bereichform"); if (!f) return;
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = { aktion: "speichern", slug: f.slug.value, titel: f.titel.value.trim(), beschreibung: f.beschreibung.value.trim(), stimme: f.stimme.value.trim(), nur_admin: f.nur_admin.checked };
    await api("/admin/forum-bereich", { method: "POST", body: JSON.stringify(d), headers: { "Content-Type": "text/plain" } }).catch(() => null);
    forumLaden();
  });
  $(".vw-forum").querySelectorAll(".fb-bearbeiten").forEach((b) => b.addEventListener("click", () => {
    const x = forumBereiche.find((y) => y.slug === b.dataset.slug); if (!x) return;
    f.slug.value = x.slug; f.titel.value = x.titel; f.beschreibung.value = x.beschreibung || ""; f.stimme.value = x.stimme || ""; f.nur_admin.checked = !!x.nur_admin;
    f.querySelector(".fb-modus").textContent = `«${x.titel}» bearbeiten`; f.titel.focus();
  }));
}
async function forumAktion(b) {
  if (["loeschen", "sperren"].includes(b.dataset.aktion) && b.dataset.sicher !== "1") { b.dataset.sicher = "1"; b.textContent = "Wirklich? Nochmals klicken"; return; }
  b.disabled = true;
  const pfad = b.dataset.aktion === "loeschen" ? "/forum/loeschen" : "/admin/forum";
  const daten = { aktion: b.dataset.aktion, art: b.dataset.art, id: b.dataset.id, name: b.dataset.name };
  await api(pfad, { method: "POST", body: JSON.stringify(daten), headers: { "Content-Type": "text/plain" } }).catch(() => null);
  forumLaden();
}

// ---------- Steuerung ----------
wurzel.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.tage) { tage = +b.dataset.tage; wurzel.querySelectorAll("[data-tage]").forEach((x) => x.classList.toggle("aktiv", x === b)); laden(); }
  else if (b.classList.contains("vw-neu")) { laden(); if (meldungen) meldungenLaden(true); }
  else if (b.classList.contains("vs-wahl")) { wurzel.querySelectorAll(".vs-wahl").forEach((x) => x.classList.toggle("aktiv", x === b)); statistikZeigen(); }
  else if (b.dataset.reiter) {
    wurzel.querySelectorAll("[data-reiter]").forEach((x) => x.classList.toggle("aktiv", x === b));
    wurzel.querySelectorAll("[data-teil]").forEach((t) => { t.hidden = t.dataset.teil !== b.dataset.reiter; });
    if (b.dataset.reiter === "meldungen") meldungenLaden();
    if (b.dataset.reiter === "admins") adminsLaden();
    if (b.dataset.reiter === "forum") forumLaden();
    if (b.dataset.reiter === "sichtbarkeit") sichtbarkeitLaden();
  }
  else if (b.classList.contains("fa-akt")) forumAktion(b);
  else if (b.classList.contains("fb-akt")) bereichAktion(b);
  else if (b.classList.contains("vi-akt")) issueAktion(b);
  else if (b.dataset.quelle != null) { filterQuelle = b.dataset.quelle; meldungenLaden(); }
  else if (b.dataset.zustand) { filterZustand = b.dataset.zustand; meldungenLaden(); }
});
addEventListener("storage", (e) => { if (e.key === "p1-konto" || e.key === "p1-verwaltung") laden(); });
addEventListener("p1-konto-geaendert", () => laden());
// Nach einer Anmeldung im Konto-Dialog neu laden
document.getElementById("konto")?.addEventListener("close", () => setTimeout(laden, 300));
laden();
