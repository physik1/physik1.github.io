// Cloudflare Worker «rueckmeldung» für physik1.github.io
//
//   POST /                 Rückmeldung → GitHub-Issue (Website-Repo oder, mit ziel "skript", Skript-Repo)
//   POST /e                anonyme Nutzungsereignisse (statistik.js) → D1-Tabelle ereignis
//   POST /anmelden         Google-ID-Token prüfen → Sitzungsschlüssel (freiwilliges Konto)
//   POST /abmelden         Sitzung beenden
//   GET|PUT /fortschritt   Lernfortschritt des Kontos lesen/zusammenführen
//   DELETE /fortschritt    beim Konto gespeicherten Fortschritt zurücksetzen
//   GET|PUT /einstellungen Darstellungs-Einstellungen des Kontos (neuere gewinnt)
//   DELETE /konto          Konto samt Fortschritt löschen
//   GET /ich               Anmeldestatus (admin ja/nein)
//   POST /admin/beanspruchen  angemeldetes Konto mit Verwaltungsschlüssel zum Admin machen
//   GET /admin/statistik?tage=N, GET /admin/issues   nur für Admins
//   GET /admin/admins, POST /admin/einladung {notiz}, POST /admin/entziehen {sub}   Admins verwalten
//   POST /admin/issue {quelle, nr, aktion: schliessen|oeffnen|loeschen}   Rückmeldung bearbeiten
//   POST /einloesen {code}   angemeldetes Konto nimmt eine Admin-Einladung an (einmalig, 7 Tage gültig)
//
// Bindungen: DB (D1 «physik1»). Secrets: GITHUB_TOKEN (klassisch, public_repo),
// SKRIPT_TOKEN (klassisch, repo). Variable: GOOGLE_CLIENT_ID (öffentlich).
// Gespeichert wird vom Google-Konto nur die anonyme Kennung «sub», keine E-Mail, kein Name.
// Ereignisse enthalten keine IP-Adresse; nur Land (von Cloudflare), Geräteklasse und Browserfamilie.

const ERLAUBT = ["https://physik1.github.io"];
const REPO = "physik1/physik1.github.io";
const SKRIPT_REPO = "physik1/Physik-Skript-HS26-Mitschrift";
const SKRIPT_LABEL = { Fehler: "fehler", Vorschlag: "vorschlag", Unklar: "question" };
const ARTEN = ["Fehler", "Unklar", "Vorschlag", "Lob"];
// SHA-256 des Verwaltungsschlüssels (der Schlüssel selbst steht nirgends im Code)
const ADMIN_HASH = "4cd89c5685b94ebdbbd2e6b09ee47eebcb5717123574d98748ee4618eaacd382";
const SITZUNG_TAGE = 365; // gleitend: jede Nutzung verlängert die Sitzung wieder auf ein Jahr

const entschaerfen = (t) => String(t || "").replace(/\r/g, "").replace(/@/g, "@​").trim();
const kurz = (t, n) => String(t ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

async function sha256(t) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function zufall(n = 32) {
  const a = crypto.getRandomValues(new Uint8Array(n));
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---------- Datenbank ----------
let schemaBereit = false;
async function schema(db) {
  if (schemaBereit) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS ereignis (ts INTEGER, tag TEXT, sitzung TEXT, seite TEXT, typ TEXT, ziel TEXT, wert TEXT, land TEXT, geraet TEXT, browser TEXT, konto INTEGER DEFAULT 0)"),
    db.prepare("CREATE INDEX IF NOT EXISTS ereignis_ts ON ereignis(ts)"),
    db.prepare("CREATE INDEX IF NOT EXISTS ereignis_typ ON ereignis(typ, ts)"),
    db.prepare("CREATE TABLE IF NOT EXISTS nutzer (sub TEXT PRIMARY KEY, erstellt INTEGER, admin INTEGER DEFAULT 0, zuletzt INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS sitzungen (hash TEXT PRIMARY KEY, sub TEXT, ablauf INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS fortschritt (sub TEXT PRIMARY KEY, daten TEXT, aktualisiert INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS einstellungen (sub TEXT PRIMARY KEY, daten TEXT, zeit INTEGER)"),
    db.prepare("CREATE TABLE IF NOT EXISTS einladungen (hash TEXT PRIMARY KEY, notiz TEXT, ablauf INTEGER, erstellt INTEGER)"),
  ]);
  try { await db.prepare("ALTER TABLE nutzer ADD COLUMN notiz TEXT").run(); } catch { /* Spalte existiert schon */ }
  schemaBereit = true;
}

// ---------- Google-Anmeldung ----------
const b64url = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
async function googleSchluessel() {
  const cache = caches.default, k = new Request("https://schluessel.invalid/google");
  const c = await cache.match(k);
  if (c) return c.json();
  const r = await fetch("https://www.googleapis.com/oauth2/v3/certs");
  const j = await r.json();
  await cache.put(k, new Response(JSON.stringify(j), { headers: { "Cache-Control": "max-age=3600" } }));
  return j;
}
async function googlePruefen(token, clientId) {
  const [k, n, s] = String(token).split(".");
  if (!k || !n || !s) throw new Error("Token unvollständig");
  const kopf = JSON.parse(new TextDecoder().decode(b64url(k)));
  const daten = JSON.parse(new TextDecoder().decode(b64url(n)));
  if (kopf.alg !== "RS256") throw new Error("Algorithmus");
  const jwk = (await googleSchluessel()).keys.find((x) => x.kid === kopf.kid);
  if (!jwk) throw new Error("Schlüssel unbekannt");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64url(s), new TextEncoder().encode(k + "." + n));
  if (!ok) throw new Error("Signatur");
  if (!["accounts.google.com", "https://accounts.google.com"].includes(daten.iss)) throw new Error("Aussteller");
  if (daten.aud !== clientId) throw new Error("Empfänger");
  if (!(daten.exp * 1000 > Date.now())) throw new Error("abgelaufen");
  if (!daten.sub) throw new Error("ohne Kennung");
  return daten.sub;
}
async function nutzerVon(req, env) {
  const m = (req.headers.get("Authorization") || "").match(/^Bearer ([0-9a-f]{64})$/);
  if (!m) return null;
  const s = await env.DB.prepare("SELECT s.sub, s.hash, s.ablauf, n.admin FROM sitzungen s JOIN nutzer n ON n.sub = s.sub WHERE s.hash = ? AND s.ablauf > ?")
    .bind(await sha256(m[1]), Date.now()).first();
  return s || null;
}
async function istAdmin(req, env) {
  const key = req.headers.get("X-Verwaltung") || "";
  if (key && (await sha256(key)) === ADMIN_HASH) return true;
  const n = await nutzerVon(req, env);
  return !!(n && n.admin);
}

// ---------- Ereignisse ----------
function geraet(ua) {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) return "Tablet";
  if (/Mobi|iPhone|Android/i.test(ua)) return "Handy";
  return "Computer";
}
function browser(ua) {
  if (/bot|crawl|spider|slurp|headless|lighthouse/i.test(ua)) return "Bot";
  if (/Edg\//.test(ua)) return "Edge";
  if (/OPR\//.test(ua)) return "Opera";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Chrome\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "andere";
}
async function ereignisse(req, env) {
  const text = await req.text();
  if (text.length > 20000) return 413;
  let d; try { d = JSON.parse(text); } catch { return 400; }
  if (!d || !Array.isArray(d.e)) return 400;
  const ua = req.headers.get("User-Agent") || "";
  const br = browser(ua);
  if (br === "Bot") return 204;
  const jetzt = Date.now();
  const tag = new Date(jetzt).toISOString().slice(0, 10);
  const land = kurz(req.cf?.country || "", 4), ger = geraet(ua);
  const sitzung = kurz(d.s, 16), seite = kurz(d.p, 60), konto = d.k ? 1 : 0;
  const st = env.DB.prepare("INSERT INTO ereignis (ts, tag, sitzung, seite, typ, ziel, wert, land, geraet, browser, konto) VALUES (?,?,?,?,?,?,?,?,?,?,?)");
  const zeilen = d.e.slice(0, 40).filter((x) => Array.isArray(x) && x[0]).map((x) =>
    st.bind(jetzt, tag, sitzung, seite, kurz(x[0], 30), kurz(x[1], 120), kurz(x[2], 60), land, ger, br, konto));
  if (!zeilen.length) return 204;
  await env.DB.batch(zeilen);
  // Gelegentlich aufräumen: Ereignisse nach 400 Tagen, abgelaufene Sitzungen
  if (Math.random() < 0.01) {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM ereignis WHERE ts < ?").bind(jetzt - 400 * 864e5),
      env.DB.prepare("DELETE FROM sitzungen WHERE ablauf < ?").bind(jetzt),
    ]);
  }
  return 204;
}

// ---------- Auswertung für Admins ----------
function zuerichVersatz() {
  const t = new Date();
  const z = new Date(t.toLocaleString("en-US", { timeZone: "Europe/Zurich" }));
  const u = new Date(t.toLocaleString("en-US", { timeZone: "UTC" }));
  return Math.round((z - u) / 1000);
}
async function statistik(env, tage) {
  const ab = Date.now() - tage * 864e5;
  const off = zuerichVersatz();
  const q = (sql, ...p) => env.DB.prepare(sql).bind(ab, ...p);
  const W = "FROM ereignis WHERE ts >= ?1";
  const abfragen = {
    kennzahlen: q(`SELECT
        SUM(typ='aufruf') AS aufrufe,
        COUNT(DISTINCT sitzung) AS besuche,
        COUNT(DISTINCT CASE WHEN konto=1 THEN sitzung END) AS besuche_konto,
        SUM(CASE WHEN typ='verweildauer' THEN CAST(wert AS INTEGER) ELSE 0 END) AS sekunden,
        SUM(typ IN ('frage','aufgabe') AND wert IN ('richtig','falsch')) AS antworten,
        SUM(typ IN ('frage','aufgabe') AND wert='richtig') AS richtig,
        SUM(typ='sim-bedient') AS sims_bedient,
        SUM(typ='sim-gesehen') AS sims_gesehen,
        SUM(typ='pdf') AS pdf,
        SUM(typ IN ('genauer','kernidee','formel-herleitung','overlay')) AS overlays,
        SUM(typ='rueckmeldung-gesendet') AS rueckmeldungen ${W}`),
    verlauf: q(`SELECT strftime('%Y-%m-%d', ts/1000 + ?2, 'unixepoch') AS tag,
        SUM(typ='aufruf') AS aufrufe, COUNT(DISTINCT sitzung) AS besuche,
        SUM(typ IN ('frage','aufgabe') AND wert IN ('richtig','falsch')) AS antworten,
        SUM(typ='sim-bedient') AS sims ${W} GROUP BY 1 ORDER BY 1`, off),
    stunden: q(`SELECT CAST(strftime('%H', ts/1000 + ?2, 'unixepoch') AS INTEGER) AS h, SUM(typ='aufruf') AS n ${W} GROUP BY 1 ORDER BY 1`, off),
    wochentage: q(`SELECT CAST(strftime('%w', ts/1000 + ?2, 'unixepoch') AS INTEGER) AS w, SUM(typ='aufruf') AS n ${W} GROUP BY 1 ORDER BY 1`, off),
    seiten: q(`SELECT seite, SUM(typ='aufruf') AS aufrufe, COUNT(DISTINCT sitzung) AS besuche,
        SUM(CASE WHEN typ='verweildauer' THEN CAST(wert AS INTEGER) ELSE 0 END) AS sekunden,
        MAX(CASE WHEN typ='scrolltiefe' THEN CAST(wert AS INTEGER) END) AS tiefe_max ${W} GROUP BY seite ORDER BY aufrufe DESC LIMIT 40`),
    tiefe: q(`SELECT seite, AVG(t) AS tiefe FROM (SELECT seite, sitzung, MAX(CAST(wert AS INTEGER)) AS t ${W} AND typ='scrolltiefe' GROUP BY seite, sitzung) GROUP BY seite`),
    sims: q(`SELECT ziel, SUM(typ='sim-gesehen') AS gesehen, SUM(typ='sim-bedient') AS bedient, MIN(seite) AS seite ${W} AND typ IN ('sim-gesehen','sim-bedient') GROUP BY ziel ORDER BY bedient DESC, gesehen DESC LIMIT 80`),
    fragen: q(`SELECT seite, typ, ziel, SUM(wert='richtig') AS richtig, SUM(wert='falsch') AS falsch, SUM(wert='Lösung gezeigt') AS gezeigt ${W} AND typ IN ('frage','aufgabe','vorhersage') GROUP BY seite, typ, ziel`),
    overlays: q(`SELECT typ, ziel, COUNT(*) AS n ${W} AND typ IN ('genauer','kernidee','formel-herleitung','overlay','hinweis','loesungsweg','aufgeklappt','rueckmeldung-geoeffnet') GROUP BY typ, ziel ORDER BY n DESC LIMIT 80`),
    abschnitte: q(`SELECT seite, ziel, COUNT(DISTINCT sitzung) AS n ${W} AND typ='abschnitt' GROUP BY seite, ziel ORDER BY seite, n DESC LIMIT 300`),
    herkunft: q(`SELECT ziel, COUNT(*) AS n ${W} AND typ='aufruf' AND ziel <> 'intern' GROUP BY ziel ORDER BY n DESC LIMIT 20`),
    geraete: q(`SELECT geraet AS ziel, COUNT(DISTINCT sitzung) AS n ${W} GROUP BY 1 ORDER BY n DESC`),
    browser: q(`SELECT browser AS ziel, COUNT(DISTINCT sitzung) AS n ${W} GROUP BY 1 ORDER BY n DESC`),
    laender: q(`SELECT land AS ziel, COUNT(DISTINCT sitzung) AS n ${W} GROUP BY 1 ORDER BY n DESC LIMIT 15`),
    suche: q(`SELECT ziel, COUNT(*) AS n ${W} AND typ='suche' GROUP BY ziel ORDER BY n DESC LIMIT 30`),
    sonstiges: q(`SELECT typ, ziel, wert, COUNT(*) AS n ${W} AND typ IN ('pdf','link-extern','rechner','rueckmeldung-gesendet') GROUP BY typ, ziel, wert ORDER BY n DESC LIMIT 40`),
    zuletzt: q(`SELECT ts, seite, typ, ziel, wert, land, geraet ${W} AND typ NOT IN ('verweildauer','scrolltiefe','abschnitt') ORDER BY ts DESC LIMIT 60`),
  };
  const namen = Object.keys(abfragen);
  const erg = await env.DB.batch(namen.map((n) => abfragen[n]));
  const aus = { tage, stand: Date.now() };
  namen.forEach((n, i) => { aus[n] = erg[i].results; });
  aus.kennzahlen = aus.kennzahlen[0] || {};
  const konten = await env.DB.prepare("SELECT COUNT(*) AS n, SUM(zuletzt >= ?) AS aktiv FROM nutzer").bind(ab).first();
  aus.konten = konten || { n: 0, aktiv: 0 };
  return aus;
}
async function issues(env) {
  const holen = async (repo, token, quelle) => {
    if (!token) return [];
    const r = await fetch(`https://api.github.com/repos/${repo}/issues?state=all&per_page=60&sort=created&direction=desc`, {
      headers: { "Authorization": `Bearer ${token}`, "Accept": "application/vnd.github+json", "User-Agent": "physik1-rueckmeldung" },
    });
    if (!r.ok) return [{ quelle, fehler: r.status }];
    return (await r.json()).filter((i) => !i.pull_request).map((i) => ({
      quelle, nr: i.number, titel: i.title, zustand: i.state, erstellt: i.created_at, kommentare: i.comments,
      labels: (i.labels || []).map((l) => l.name), url: i.html_url, id: i.node_id, grund: i.state_reason, text: String(i.body || "").slice(0, 3000),
    }));
  };
  const [a, b] = await Promise.all([holen(REPO, env.GITHUB_TOKEN, "Website"), holen(SKRIPT_REPO, env.SKRIPT_TOKEN, "Skript")]);
  return [...a, ...b];
}

// ---------- Rückmeldung → Issue ----------
async function rueckmeldung(req, env, cors) {
  let d;
  try { d = await req.json(); } catch { return antwort(400, { ok: false, fehler: "Ungültige Anfrage" }, cors); }
  if (d.website) return antwort(200, { ok: true }, cors); // Honigtopf-Feld: Bots still verwerfen

  const art = ARTEN.includes(d.art) ? d.art : "Rückmeldung";
  const text = entschaerfen(d.text).slice(0, 4000);
  const seite = entschaerfen(d.seite).slice(0, 200);
  const abschnitt = entschaerfen(d.abschnitt).slice(0, 200);
  if (text.length < 5) return antwort(400, { ok: false, fehler: "Text zu kurz" }, cors);

  const ip = req.headers.get("CF-Connecting-IP") || "";
  const schluessel = new Request("https://bremse.invalid/" + encodeURIComponent(ip));
  const cache = caches.default;
  if (ip && (await cache.match(schluessel))) return antwort(429, { ok: false, fehler: "Bitte kurz warten" }, cors);
  if (ip) await cache.put(schluessel, new Response("1", { headers: { "Cache-Control": "max-age=20" } }));

  let repo = REPO, token = env.GITHUB_TOKEN, titel, koerper, labels;
  if (d.ziel === "skript") {
    const kapitel = entschaerfen(d.kapitel).slice(0, 120);
    const pdfseite = String(parseInt(d.pdfseite, 10) || "").slice(0, 4);
    const stelle = entschaerfen(d.stelle).slice(0, 160);
    const version = entschaerfen(d.version).slice(0, 60);
    repo = SKRIPT_REPO; token = env.SKRIPT_TOKEN || env.GITHUB_TOKEN;
    titel = `${art}: ${abschnitt || kapitel || "Skript"}${pdfseite ? ` (S. ${pdfseite})` : ""}`.slice(0, 120);
    koerper = [
      `**Art:** ${art}`, `**Kapitel:** ${kapitel || "–"}`, `**Unterkapitel:** ${abschnitt || "–"}`,
      `**Seite im PDF:** ${pdfseite || "–"}`, `**Stelle:** ${stelle || "–"}`, `**PDF-Stand:** ${version || "–"}`, "",
      text.split("\n").map((z) => "> " + z).join("\n"), "", "---", "_Über das Rückmeldeformular zum Skript auf der Website gesendet._",
    ].join("\n");
    labels = SKRIPT_LABEL[art] ? [SKRIPT_LABEL[art]] : [];
  } else {
    titel = `${art}: ${abschnitt || seite || "Website"}`.slice(0, 120);
    koerper = [
      `**Art:** ${art}`, `**Seite:** ${seite || "–"}`, `**Abschnitt:** ${abschnitt || "–"}`, "",
      text.split("\n").map((z) => "> " + z).join("\n"), "", "---", "_Über das Rückmeldeformular der Website gesendet._",
    ].join("\n");
    labels = ["rückmeldung"];
  }
  const r = await fetch(`https://api.github.com/repos/${repo}/issues`, {
    method: "POST",
    headers: { "Authorization": `Bearer ${token}`, "Accept": "application/vnd.github+json", "User-Agent": "physik1-rueckmeldung", "Content-Type": "application/json" },
    body: JSON.stringify({ title: titel, body: koerper, labels }),
  });
  if (!r.ok) {
    let grund = ""; try { grund = (await r.json()).message || ""; } catch {}
    return antwort(502, { ok: false, fehler: "Weiterleitung fehlgeschlagen", github: r.status, grund: String(grund).slice(0, 120) }, cors);
  }
  return antwort(200, { ok: true }, cors);
}

function antwort(status, daten, cors) {
  return new Response(JSON.stringify(daten), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ERLAUBT.includes(origin) ? origin : ERLAUBT[0],
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Verwaltung",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
    };
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const pfad = new URL(req.url).pathname.replace(/\/+$/, "") || "/";
    const referer = req.headers.get("Referer") || "";
    const vonSeite = ERLAUBT.includes(origin) || (!origin && ERLAUBT.some((e) => referer.startsWith(e + "/")));
    if (!vonSeite) return antwort(403, { ok: false }, cors);

    try {
      if (pfad === "/" && req.method === "POST") return await rueckmeldung(req, env, cors);
      if (!env.DB) return antwort(503, { ok: false, fehler: "Datenbank fehlt" }, cors);
      await schema(env.DB);

      if (pfad === "/e" && req.method === "POST") return new Response(null, { status: await ereignisse(req, env), headers: cors });

      if (pfad === "/anmelden" && req.method === "POST") {
        if (!env.GOOGLE_CLIENT_ID) return antwort(503, { ok: false, fehler: "Anmeldung nicht eingerichtet" }, cors);
        const d = await req.json().catch(() => ({}));
        let sub;
        try { sub = await googlePruefen(d.credential, env.GOOGLE_CLIENT_ID); } catch (e) { return antwort(401, { ok: false, fehler: "Anmeldung ungültig" }, cors); }
        const jetzt = Date.now(), token = zufall();
        await env.DB.batch([
          env.DB.prepare("INSERT INTO nutzer (sub, erstellt, admin, zuletzt) VALUES (?1, ?2, 0, ?2) ON CONFLICT(sub) DO UPDATE SET zuletzt = ?2").bind(sub, jetzt),
          env.DB.prepare("INSERT INTO sitzungen (hash, sub, ablauf) VALUES (?, ?, ?)").bind(await sha256(token), sub, jetzt + SITZUNG_TAGE * 864e5),
        ]);
        const n = await env.DB.prepare("SELECT admin FROM nutzer WHERE sub = ?").bind(sub).first();
        return antwort(200, { ok: true, token, admin: !!n?.admin, ablauf: jetzt + SITZUNG_TAGE * 864e5 }, cors);
      }

      const nutzer = await nutzerVon(req, env);
      if (pfad === "/ich" && req.method === "GET") return antwort(200, { ok: !!nutzer, admin: !!nutzer?.admin }, cors);
      if (pfad === "/abmelden" && req.method === "POST") {
        const m = (req.headers.get("Authorization") || "").match(/^Bearer ([0-9a-f]{64})$/);
        if (m) await env.DB.prepare("DELETE FROM sitzungen WHERE hash = ?").bind(await sha256(m[1])).run();
        return antwort(200, { ok: true }, cors);
      }
      if (pfad === "/einstellungen") {
        if (!nutzer) return antwort(401, { ok: false }, cors);
        if (req.method === "PUT") {
          const neu = await req.json().catch(() => ({}));
          const sauber = {};
          for (const [k, v] of Object.entries(neu || {}).slice(0, 30)) {
            const key = kurz(k, 30); if (!key) continue;
            sauber[key] = typeof v === "number" ? v : kurz(String(v), 40);
          }
          const zeit = Number(sauber.zeit) || Date.now();
          await env.DB.prepare("INSERT INTO einstellungen (sub, daten, zeit) VALUES (?1, ?2, ?3) ON CONFLICT(sub) DO UPDATE SET daten = ?2, zeit = ?3 WHERE excluded.zeit >= einstellungen.zeit")
            .bind(nutzer.sub, JSON.stringify(sauber), zeit).run();
        }
        const z = await env.DB.prepare("SELECT daten FROM einstellungen WHERE sub = ?").bind(nutzer.sub).first();
        let daten = null; try { daten = z ? JSON.parse(z.daten) : null; } catch {}
        return antwort(200, { ok: true, daten }, cors);
      }
      if (pfad === "/fortschritt" || pfad === "/konto") {
        if (!nutzer) return antwort(401, { ok: false }, cors);
        if (req.method === "DELETE" && pfad === "/fortschritt") {
          await env.DB.prepare("DELETE FROM fortschritt WHERE sub = ?").bind(nutzer.sub).run();
          return antwort(200, { ok: true, daten: {}, admin: !!nutzer.admin }, cors);
        }
        if (req.method === "DELETE" && pfad === "/konto") {
          await env.DB.batch([
            env.DB.prepare("DELETE FROM fortschritt WHERE sub = ?").bind(nutzer.sub),
            env.DB.prepare("DELETE FROM einstellungen WHERE sub = ?").bind(nutzer.sub),
            env.DB.prepare("DELETE FROM sitzungen WHERE sub = ?").bind(nutzer.sub),
            env.DB.prepare("DELETE FROM nutzer WHERE sub = ?").bind(nutzer.sub),
          ]);
          return antwort(200, { ok: true }, cors);
        }
        // Angemeldet bleiben: bei jeder Nutzung (höchstens einmal pro Tag) die Sitzung verlängern
        let ablauf = nutzer.ablauf;
        if (ablauf - Date.now() < (SITZUNG_TAGE - 1) * 864e5) {
          ablauf = Date.now() + SITZUNG_TAGE * 864e5;
          await env.DB.prepare("UPDATE sitzungen SET ablauf = ? WHERE hash = ?").bind(ablauf, nutzer.hash).run();
        }
        const alt = await env.DB.prepare("SELECT daten FROM fortschritt WHERE sub = ?").bind(nutzer.sub).first();
        let daten = {}; try { daten = JSON.parse(alt?.daten || "{}"); } catch {}
        if (req.method === "PUT") {
          const neu = await req.json().catch(() => ({}));
          // Zusammenführen: «richtig» gewinnt immer, sonst bleibt der vorhandene Eintrag
          for (const [k, v] of Object.entries(neu || {}).slice(0, 3000)) {
            const key = kurz(k, 80); if (!key) continue;
            if (v === true) daten[key] = true; else if (!(key in daten)) daten[key] = !!v;
          }
          await env.DB.batch([
            env.DB.prepare("INSERT INTO fortschritt (sub, daten, aktualisiert) VALUES (?1, ?2, ?3) ON CONFLICT(sub) DO UPDATE SET daten = ?2, aktualisiert = ?3")
              .bind(nutzer.sub, JSON.stringify(daten), Date.now()),
            env.DB.prepare("UPDATE nutzer SET zuletzt = ? WHERE sub = ?").bind(Date.now(), nutzer.sub),
          ]);
        }
        return antwort(200, { ok: true, daten, admin: !!nutzer.admin, ablauf }, cors);
      }
      if (pfad === "/admin/beanspruchen" && req.method === "POST") {
        const key = req.headers.get("X-Verwaltung") || "";
        if (!nutzer || (await sha256(key)) !== ADMIN_HASH) return antwort(403, { ok: false }, cors);
        await env.DB.prepare("UPDATE nutzer SET admin = 1 WHERE sub = ?").bind(nutzer.sub).run();
        return antwort(200, { ok: true, admin: true }, cors);
      }
      if (pfad === "/einloesen" && req.method === "POST") {
        if (!nutzer) return antwort(401, { ok: false }, cors);
        const d = await req.json().catch(() => ({}));
        const h = await sha256(String(d.code || ""));
        const e = await env.DB.prepare("SELECT notiz FROM einladungen WHERE hash = ? AND ablauf > ?").bind(h, Date.now()).first();
        if (!e) return antwort(404, { ok: false, fehler: "Einladung ungültig oder abgelaufen" }, cors);
        await env.DB.batch([
          env.DB.prepare("UPDATE nutzer SET admin = 1, notiz = COALESCE(notiz, ?) WHERE sub = ?").bind(e.notiz, nutzer.sub),
          env.DB.prepare("DELETE FROM einladungen WHERE hash = ?").bind(h),
        ]);
        return antwort(200, { ok: true, admin: true }, cors);
      }
      if (pfad.startsWith("/admin/")) {
        if (!(await istAdmin(req, env))) return antwort(403, { ok: false }, cors);
        if (pfad === "/admin/statistik") {
          const tage = Math.min(400, Math.max(1, parseInt(new URL(req.url).searchParams.get("tage"), 10) || 30));
          return antwort(200, await statistik(env, tage), cors);
        }
        if (pfad === "/admin/issues") return antwort(200, { issues: await issues(env) }, cors);
        if (pfad === "/admin/issue" && req.method === "POST") {
          const d = await req.json().catch(() => ({}));
          const [repo, token] = d.quelle === "Skript" ? [SKRIPT_REPO, env.SKRIPT_TOKEN] : [REPO, env.GITHUB_TOKEN];
          const nr = parseInt(d.nr, 10);
          if (!nr || !token) return antwort(400, { ok: false }, cors);
          const gh = (url, opt = {}) => fetch(url, { ...opt, headers: { "Authorization": `Bearer ${token}`, "Accept": "application/vnd.github+json", "User-Agent": "physik1-rueckmeldung", "Content-Type": "application/json" } });
          let r;
          if (d.aktion === "loeschen") {
            const i = await (await gh(`https://api.github.com/repos/${repo}/issues/${nr}`)).json();
            r = await gh("https://api.github.com/graphql", { method: "POST", body: JSON.stringify({ query: "mutation($id: ID!) { deleteIssue(input: {issueId: $id}) { clientMutationId } }", variables: { id: i.node_id } }) });
            const j = await r.json().catch(() => ({}));
            if (!r.ok || j.errors) return antwort(502, { ok: false, fehler: "Löschen nicht möglich: " + String(j.errors?.[0]?.message || r.status).slice(0, 120) }, cors);
            return antwort(200, { ok: true }, cors);
          }
          const zustand = d.aktion === "oeffnen" ? { state: "open" } : { state: "closed", state_reason: "completed" };
          r = await gh(`https://api.github.com/repos/${repo}/issues/${nr}`, { method: "PATCH", body: JSON.stringify(zustand) });
          if (!r.ok) return antwort(502, { ok: false, fehler: "GitHub " + r.status }, cors);
          return antwort(200, { ok: true }, cors);
        }
        if (pfad === "/admin/admins" && req.method === "GET") {
          const r = await env.DB.prepare("SELECT sub, notiz, erstellt, zuletzt FROM nutzer WHERE admin = 1 ORDER BY erstellt").all();
          const offen = await env.DB.prepare("SELECT notiz, ablauf, erstellt FROM einladungen WHERE ablauf > ? ORDER BY erstellt DESC").bind(Date.now()).all();
          return antwort(200, { admins: r.results.map((a) => ({ ...a, ich: a.sub === nutzer?.sub })), einladungen: offen.results }, cors);
        }
        if (pfad === "/admin/einladung" && req.method === "POST") {
          const d = await req.json().catch(() => ({}));
          const code = zufall(12), jetzt = Date.now();
          await env.DB.prepare("INSERT INTO einladungen (hash, notiz, ablauf, erstellt) VALUES (?, ?, ?, ?)")
            .bind(await sha256(code), kurz(d.notiz, 60) || null, jetzt + 7 * 864e5, jetzt).run();
          return antwort(200, { ok: true, code, ablauf: jetzt + 7 * 864e5 }, cors);
        }
        if (pfad === "/admin/entziehen" && req.method === "POST") {
          const d = await req.json().catch(() => ({}));
          const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM nutzer WHERE admin = 1").first();
          if ((n?.n || 0) <= 1) return antwort(409, { ok: false, fehler: "Mindestens ein Admin muss bleiben" }, cors);
          await env.DB.batch([
            env.DB.prepare("UPDATE nutzer SET admin = 0 WHERE sub = ?").bind(kurz(d.sub, 64)),
          ]);
          return antwort(200, { ok: true }, cors);
        }
        if (pfad === "/admin/notiz" && req.method === "POST") {
          const d = await req.json().catch(() => ({}));
          await env.DB.prepare("UPDATE nutzer SET notiz = ? WHERE sub = ? AND admin = 1").bind(kurz(d.notiz, 60) || null, kurz(d.sub, 64)).run();
          return antwort(200, { ok: true }, cors);
        }
      }
      return antwort(404, { ok: false }, cors);
    } catch (e) {
      return antwort(500, { ok: false, fehler: String(e?.message || e).slice(0, 160) }, cors);
    }
  },
};
