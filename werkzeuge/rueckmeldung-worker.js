// Cloudflare Worker «rueckmeldung» für physik1.github.io
//
//   POST /                 Rückmeldung → GitHub-Issue (Website-Repo oder, mit ziel "skript", Skript-Repo);
//                          optional mit markierter Stelle und Bildausschnitt (D1-Tabelle ausschnitt)
//   GET /ausschnitt/ID     Bildausschnitt einer Meldung (öffentlich, für die Anzeige im Issue)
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
//   GET /admin/admins, POST /admin/einladung {notiz}, POST /admin/entziehen {sub}, POST /admin/hauptuebertragen {sub}   Admins verwalten
//   POST /admin/issue {quelle, nr, aktion: schliessen|oeffnen|loeschen}   Rückmeldung bearbeiten
//   GET /forum, GET /forum/b/ID          Forum lesen (öffentlich)
//   POST /forum/b, /forum/b/ID/antwort   schreiben (angemeldet, Pseudonym, Vorprüfung, Bremse)
//   POST /forum/hilfreich|loesung|melden|loeschen|ich   Bewertung, Lösung, Meldung, Löschen, Pseudonym
//   GET|POST /admin/forum                Meldungen prüfen, verwerfen, Autor sperren
//   GET /sperre              öffentlich: für Besucher ausgeblendete Bereiche der Website
//   POST /admin/sperre {bereiche, text}   Admins legen fest, welche Bereiche ausgeblendet sind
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
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS forum_beitraege (id INTEGER PRIMARY KEY AUTOINCREMENT, kategorie TEXT, titel TEXT, text TEXT, autor TEXT, name TEXT, erstellt INTEGER, letzte INTEGER, antworten INTEGER DEFAULT 0, punkte INTEGER DEFAULT 0, loesung INTEGER DEFAULT 0, geloescht INTEGER DEFAULT 0, versteckt INTEGER DEFAULT 0)"),
    db.prepare("CREATE INDEX IF NOT EXISTS forum_b_letzte ON forum_beitraege(geloescht, letzte)"),
    db.prepare("CREATE TABLE IF NOT EXISTS forum_antworten (id INTEGER PRIMARY KEY AUTOINCREMENT, beitrag INTEGER, text TEXT, autor TEXT, name TEXT, erstellt INTEGER, punkte INTEGER DEFAULT 0, geloescht INTEGER DEFAULT 0, versteckt INTEGER DEFAULT 0)"),
    db.prepare("CREATE INDEX IF NOT EXISTS forum_a_beitrag ON forum_antworten(beitrag)"),
    db.prepare("CREATE TABLE IF NOT EXISTS forum_stimmen (sub TEXT, art TEXT, ziel INTEGER, PRIMARY KEY (sub, art, ziel))"),
    db.prepare("CREATE TABLE IF NOT EXISTS forum_bereiche (slug TEXT PRIMARY KEY, titel TEXT, beschreibung TEXT, reihenfolge INTEGER, nur_admin INTEGER DEFAULT 0, stimme TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS sperre (id INTEGER PRIMARY KEY CHECK (id = 1), bereiche TEXT, text TEXT, zeit INTEGER, von TEXT)"),
    db.prepare("CREATE TABLE IF NOT EXISTS forum_meldungen (id INTEGER PRIMARY KEY AUTOINCREMENT, art TEXT, ziel INTEGER, grund TEXT, sub TEXT, erstellt INTEGER, erledigt INTEGER DEFAULT 0, UNIQUE (art, ziel, sub))"),
  ]);
  const nb = await db.prepare("SELECT COUNT(*) AS n FROM forum_bereiche").first();
  if (!nb?.n) await db.batch(BEREICHE_START.map(([slug, titel, beschreibung, stimme], i) =>
    db.prepare("INSERT OR IGNORE INTO forum_bereiche (slug, titel, beschreibung, reihenfolge, stimme) VALUES (?, ?, ?, ?, ?)").bind(slug, titel, beschreibung, i * 10, stimme || null)));
  for (const spalte of ["notiz TEXT", "pseudonym TEXT", "gesperrt INTEGER DEFAULT 0", "name_zeit INTEGER DEFAULT 0", "name_eigen INTEGER DEFAULT 0", "forum_ok INTEGER DEFAULT 0", "rolle TEXT", "haupt INTEGER DEFAULT 0"]) {
    try { await db.prepare("ALTER TABLE nutzer ADD COLUMN " + spalte).run(); } catch { /* Spalte existiert schon */ }
  }
  for (const spalte of ["name TEXT", "rolle TEXT"]) {
    try { await db.prepare("ALTER TABLE einladungen ADD COLUMN " + spalte).run(); } catch { /* Spalte existiert schon */ }
  }
  for (const t of ["forum_beitraege", "forum_antworten"]) {
    try { await db.prepare(`ALTER TABLE ${t} ADD COLUMN rolle TEXT`).run(); } catch { /* Spalte existiert schon */ }
  }
  try { await db.prepare("ALTER TABLE forum_antworten ADD COLUMN eltern INTEGER").run(); } catch { /* Spalte existiert schon */ }
  await db.prepare("CREATE TABLE IF NOT EXISTS ausschnitt (id TEXT PRIMARY KEY, typ TEXT, daten BLOB, erstellt INTEGER)").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS notfall (hash TEXT PRIMARY KEY, sub TEXT, ablauf INTEGER)").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS eduid_schluessel (id INTEGER PRIMARY KEY, privat TEXT, oeffentlich TEXT, erstellt INTEGER)").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS eduid_anfragen (state TEXT PRIMARY KEY, verifier TEXT, nonce TEXT, zurueck TEXT, ablauf INTEGER)").run();
  // Hauptadmin: gibt es keinen, wird das älteste Admin-Konto dazu (einmalige Umstellung)
  const h = await db.prepare("SELECT COUNT(*) AS n FROM nutzer WHERE haupt = 1 AND admin = 1").first();
  if (!h?.n) await db.prepare("UPDATE nutzer SET haupt = 1 WHERE sub = (SELECT sub FROM nutzer WHERE admin = 1 ORDER BY erstellt LIMIT 1)").run();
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
async function jwtPruefen(token, schluesselHolen) {
  const [k, n, s] = String(token).split(".");
  if (!k || !n || !s) throw new Error("Token unvollständig");
  const kopf = JSON.parse(new TextDecoder().decode(b64url(k)));
  const daten = JSON.parse(new TextDecoder().decode(b64url(n)));
  if (kopf.alg !== "RS256") throw new Error("Algorithmus");
  const jwk = (await schluesselHolen()).keys.find((x) => x.kid === kopf.kid);
  if (!jwk) throw new Error("Schlüssel unbekannt");
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64url(s), new TextEncoder().encode(k + "." + n)))) throw new Error("Signatur");
  if (!(daten.exp * 1000 > Date.now())) throw new Error("abgelaufen");
  return daten;
}
// Notfallzugang über GitHub: nur ein von Martins GitHub-Konto gestarteter Workflow im Website-Repo
// (GitHub-OIDC-Token, kein gespeichertes Geheimnis) kann ein Konto zum Hauptadmin machen.
const NOTFALL = { aud: "physik1-notfall", repository_id: "1491855810", actor_id: "208366142" };
async function githubPruefen(token) {
  const d = await jwtPruefen(token, async () => (await fetch("https://token.actions.githubusercontent.com/.well-known/jwks")).json());
  if (d.iss !== "https://token.actions.githubusercontent.com") throw new Error("Aussteller");
  if (d.aud !== NOTFALL.aud) throw new Error("Empfänger");
  if (String(d.repository_id) !== NOTFALL.repository_id || String(d.actor_id) !== NOTFALL.actor_id) throw new Error("Nicht berechtigt");
  if (d.event_name !== "workflow_dispatch" || d.ref !== "refs/heads/main") throw new Error("Falscher Auslöser");
  return d;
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
  const s = await env.DB.prepare("SELECT s.sub, s.hash, s.ablauf, n.admin, n.haupt, n.name_eigen, n.pseudonym, n.gesperrt, n.forum_ok, n.rolle FROM sitzungen s JOIN nutzer n ON n.sub = s.sub WHERE s.hash = ? AND s.ablauf > ?")
    .bind(await sha256(m[1]), Date.now()).first();
  return s || null;
}
async function schluesselOk(req) {
  const key = req.headers.get("X-Verwaltung") || "";
  return !!key && (await sha256(key)) === ADMIN_HASH;
}
async function istAdmin(req, env) {
  const key = req.headers.get("X-Verwaltung") || "";
  if (key && (await sha256(key)) === ADMIN_HASH) return true;
  const n = await nutzerVon(req, env);
  return !!(n && n.admin);
}

// ---------- Bereiche sperren ----------
// Ausblenden, keine echte Zugangssperre: Die Seiten liegen öffentlich auf GitHub Pages.
// Standard (keine Zeile in der Tabelle): nichts gesperrt.
const SPERR_BEREICHE = ["kap-einfuehrung", "kap-kinematik", "kap-dynamik", "kap-erhaltungsgroessen", "kap-starre-koerper",
  "kap-schwingungen", "kap-thermodynamik", "mathematik", "simulationen", "fragen", "formelsammlung", "skript", "forum", "nur-eth"];
async function sperreLesen(env) {
  const z = await env.DB.prepare("SELECT bereiche, text, zeit, von FROM sperre WHERE id = 1").first();
  let bereiche = []; try { bereiche = JSON.parse(z?.bereiche || "[]").filter((b) => SPERR_BEREICHE.includes(b)); } catch {}
  return { bereiche, text: z?.text || "", zeit: z?.zeit || 0, von: z?.von || "" };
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

// ---------- Forum ----------
// Lesen öffentlich, Schreiben nur angemeldet. Namen sind automatisch erzeugte Pseudonyme;
// die Google-Kennung (autor) wird nie ausgegeben. Moderation: Wortfilter, Melden (ab 3 Meldungen
// automatisch ausgeblendet), Löschen und Sperren durch Admins.
// Bereiche legen Admins an (Verwaltung → Forum); dies ist nur die Erstausstattung
const BEREICHE_START = [
  ["vorlesung", "Zur Vorlesung", "Was in der Vorlesung unklar blieb oder besonders gut erklärt war. Mit «Betrifft mich auch» zeigst du, welche Punkte viele beschäftigen.", "Betrifft mich auch"],
  ["pruefung", "Fragen zur Prüfung", "Prüfungsvorbereitung, Aufgabentypen und Lernstrategien."],
  ["einfuehrung", "1 Einführung", ""], ["kinematik", "2 Kinematik", ""], ["dynamik", "3 Dynamik", ""],
  ["erhaltungsgroessen", "4 Erhaltungsgrössen", ""], ["starre-koerper", "5 Starre Körper", ""], ["schwingungen", "6 Schwingungen", ""],
  ["thermodynamik", "7 Thermodynamik", ""], ["skript", "Skript", "Fragen und Hinweise zum Skript."], ["allgemein", "Allgemein", "Alles andere rund um den Kurs."],
];
const bereiche = async (env) => (await env.DB.prepare("SELECT slug, titel, beschreibung, reihenfolge, nur_admin, stimme FROM forum_bereiche ORDER BY reihenfolge, titel").all()).results;
const ADJ = ["schnell", "ruhig", "stabil", "elastisch", "träg", "leicht", "gedämpft", "harmonisch", "kohärent", "isotherm", "adiabatisch", "frei", "rollend", "stehend", "kreisend", "schwingend", "neutral", "konstant", "linear", "periodisch"];
const NOMEN = [["Impuls", "er"], ["Oszillator", "er"], ["Kreisel", "er"], ["Planet", "er"], ["Komet", "er"], ["Vektor", "er"], ["Satellit", "er"], ["Resonator", "er"], ["Körper", "er"], ["Massepunkt", "er"],
  ["Welle", "e"], ["Feder", "e"], ["Bahn", "e"], ["Ellipse", "e"], ["Schwingung", "e"], ["Rolle", "e"], ["Achse", "e"], ["Kugel", "e"], ["Walze", "e"], ["Parabel", "e"],
  ["Pendel", "es"], ["Teilchen", "es"], ["Photon", "es"], ["Neutrino", "es"], ["Gas", "es"], ["Elektron", "es"], ["Proton", "es"], ["Feld", "es"], ["Lot", "es"], ["Rad", "es"]];
function pseudonymNeu() {
  const z = crypto.getRandomValues(new Uint32Array(3));
  const [n, e] = NOMEN[z[0] % NOMEN.length], a = ADJ[z[1] % ADJ.length];
  return a[0].toUpperCase() + a.slice(1) + e + " " + n + " " + (10 + (z[2] % 90));
}
const nameFrei = async (env, p, sub) => !(await env.DB.prepare("SELECT 1 FROM nutzer WHERE lower(pseudonym) = lower(?) AND sub != ?").bind(p, sub).first());
async function nameSetzen(env, sub, p, eigen) {
  await env.DB.batch([
    eigen ? env.DB.prepare("UPDATE nutzer SET pseudonym = ?, name_eigen = 1, name_zeit = ? WHERE sub = ?").bind(p, Date.now(), sub)
      : env.DB.prepare("UPDATE nutzer SET pseudonym = ?, name_eigen = 0 WHERE sub = ?").bind(p, sub),
    env.DB.prepare("UPDATE forum_beitraege SET name = ? WHERE autor = ?").bind(p, sub),
    env.DB.prepare("UPDATE forum_antworten SET name = ? WHERE autor = ?").bind(p, sub),
  ]);
}
async function pseudonym(env, nutzer, neu = false) {
  if (nutzer.pseudonym && !neu) return nutzer.pseudonym;
  for (let i = 0; i < 8; i++) {
    const p = pseudonymNeu();
    if (!(await nameFrei(env, p, nutzer.sub))) continue;
    await nameSetzen(env, nutzer.sub, p, false);
    nutzer.pseudonym = p;
    return p;
  }
  throw new Error("Kein freier Name");
}
// Name und Rolle eines Admins: fest, nur über die Verwaltung (Einladung oder Verwaltungsschlüssel)
async function adminNameSetzen(env, sub, name, rolle) {
  const r = kurz(String(rolle || "").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, "").replace(/\s+/g, " ").trim(), 30) || "Admin";
  if (NAME_SCHIMPF.some((w) => r.toLowerCase().includes(w))) return "Diese Rolle ist nicht zulässig.";
  const st = [
    env.DB.prepare("UPDATE nutzer SET rolle = ? WHERE sub = ?").bind(r, sub),
    env.DB.prepare("UPDATE forum_beitraege SET rolle = ? WHERE autor = ?").bind(r, sub),
    env.DB.prepare("UPDATE forum_antworten SET rolle = ? WHERE autor = ?").bind(r, sub),
  ];
  if (name && String(name).trim()) {
    const [p, fehler] = nameRegelwidrig(name, true);
    if (fehler) return fehler;
    if (!(await nameFrei(env, p, sub))) return "Dieser Name ist schon vergeben.";
    st.push(env.DB.prepare("UPDATE nutzer SET pseudonym = ?, name_eigen = 1 WHERE sub = ?").bind(p, sub),
      env.DB.prepare("UPDATE forum_beitraege SET name = ? WHERE autor = ?").bind(p, sub),
      env.DB.prepare("UPDATE forum_antworten SET name = ? WHERE autor = ?").bind(p, sub));
  }
  await env.DB.batch(st);
  return "";
}
// Selbst gewählte Namen: Richtlinien
const NAME_TAGE = 7;
// Rollen, Titel und Zugehörigkeiten, die nur echte Rolleninhaber (als Abzeichen) tragen.
// Kurze Einträge (bis 4 Zeichen) gelten nur als ganzes Wort, längere auch als Wortteil.
const NAME_RESERVIERT = ["admin", "adm", "moderat", "mod", "mods", "verwaltung", "physiki", "physik1", "offiziell", "official", "officiel",
  "dozent", "dozier", "doz", "professor", "prof", "profs", "doktor", "doctor", "dr", "phd", "assistent", "assistant", "assist", "assi", "hilfsassist", "ta", "tutor", "tutorin",
  "lehrer", "lehrkraft", "lehrperson", "leitung", "kursleit", "betreuer", "betreuung", "korrektor", "rektor", "dekan", "praesident", "staff", "owner", "inhaber", "betreiber",
  "gruender", "founder", "hauptadmin", "superuser", "root", "sysop", "system", "support", "team", "bot", "anonym", "geloescht", "eth", "ethz", "ethzurich", "ethzuerich",
  "uzh", "epfl", "unizh", "hochschule", "universitaet", "institut", "departement", "rupp"];
const NAME_SCHIMPF = ["hurensohn", "missgeburt", "spast", "schwuchtel", "kanake", "nigg", "neger", "untermensch", "fotze", "wichser", "arschloch", "bastard", "idiot", "behindert", "retard", "faggot", "cunt", "nazi", "hitler", "fick", "fuck", "porn", "sex", "penis", "vagina", "schlampe", "hure", "nutte", "kys", "suizid", "kanacke", "zigeuner", "shit", "scheiss", "bitch", "pussy", "nsdap", "kkk", "1488"];
// Vergleichsform: klein, Umlaute aufgelöst, Akzente weg, Leetspeak zurückübersetzt, ohne Trennzeichen
function nameFlach(t) {
  return String(t || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t").replace(/8/g, "b").replace(/9/g, "g")
    .replace(/[^a-z]/g, "");
}
function abstand(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// Nicht-Admins dürfen keinen Admin-Namen, keinen Teil davon und keine Abwandlung davon verwenden.
// Grundlage sind die aktuellen Admin-Namen (pseudonym und notiz), neue Admins zählen automatisch mit.
const NAME_FUELL = new Set(["prof", "professor", "dr", "doktor", "phd", "msc", "bsc", "dipl", "ing", "von", "van", "der", "den", "de", "und", "admin", "moderator", "dozentin", "dozent", "assistent", "assistentin", "tutor", "tutorin", "team", "eth", "ethz"]);
async function adminNameAehnlich(env, p) {
  const r = await env.DB.prepare("SELECT pseudonym, notiz FROM nutzer WHERE admin = 1").all();
  const teile = new Set();
  for (const a of r.results) for (const n of [a.pseudonym, a.notiz]) {
    if (!n) continue;
    const ganz = nameFlach(n); if (ganz.length >= 4) teile.add(ganz);
    for (const w of String(n).split(/[\s._,-]+/)) { const f = nameFlach(w); if (f.length >= 3 && !NAME_FUELL.has(f)) teile.add(f); }
  }
  if (!teile.size) return "";
  const flach = nameFlach(p), verdichtet = flach.replace(/(.)\1+/g, "$1");
  const woerter = p.split(/[\s._-]+/).map(nameFlach).filter(Boolean);
  for (const t of teile) {
    const tv = t.replace(/(.)\1+/g, "$1");
    const treffer = t.length >= 4
      ? flach.includes(t) || verdichtet.includes(tv) || woerter.some((w) => w.length >= 4 && abstand(w, t) <= (t.length >= 6 ? 1 : 0))
      : woerter.includes(t);
    if (treffer) return "Dieser Name ist einem Admin-Namen zu ähnlich. Bitte einen anderen wählen.";
  }
  return "";
}
// Namen, die wie echte Personennamen aussehen (Vorname + Nachname), sind für Nicht-Admins gesperrt:
// So kann niemand unter dem echten Namen einer anderen Person schreiben. Listen: häufige Namen CH/DACH (vereinfachte Schreibweise).
const VORNAMEN = new Set(("anna lena laura sara sarah lea leah mia emma lara julia lisa nina elena elina alina selina michelle jessica jennifer vanessa vera eva maria marie "
  + "sophie sofia sophia luisa louisa olivia emilia nora noemi jana jasmin yasmin chiara aurora livia lina leonie amelie alessia giulia valentina martina andrea "
  + "sandra claudia nicole melanie stefanie daniela barbara monika katharina kathrin katrin christina carmen ruth susanne silvia simone sabine petra ursula elisabeth "
  + "hanna hannah johanna charlotte clara klara ella zoe lia alice aline celine fabienne carla nadine tamara rebecca rahel deborah miriam isabelle isabel natalie "
  + "luca luka noah liam leon leo lukas lucas elias levin levi nico niklas nicolas jonas julian julien david daniel samuel simon tim timo jan janis joel "
  + "matteo mattia gabriel diego alessandro andrea marco mario fabio fabian florian dominik dominic patrick pascal philipp philip raphael rafael michael "
  + "thomas markus marcus martin stefan stephan christian christoph peter paul hans urs beat reto roger rolf bruno kurt walter werner heinz franz josef "
  + "andreas alexander alex sebastian benjamin tobias matthias mathias manuel adrian cedric cyrill kevin marcel marc robin sandro silvan severin yannick yanick "
  + "jonathan nathan aaron ben finn max maximilian moritz felix oliver oskar oscar anton emil theo jakob jacob johannes lorenz louis mathis maxim milan "
  + "elia ryan sven lars nils jens kai karl carl lino laurin gian dario enea nevio luan arian ali mohammed mohamed ahmed ivan luis jose juan carlos lucia "
  + "albert isaac richard niels erwin werner marie mirjam salome sina selin aylin elif zeynep mila lana luana elea malea ladina seraina flurina corina tanja sonja manuela").split(" "));
const NACHNAMEN = new Set(("mueller muller meier meyer maier mayer schmid schmidt schmitt keller weber huber schneider fischer gerber brunner baumann frei frey "
  + "zimmermann moser widmer wyss graf roth suter steiner bachmann kaufmann buehler buhler berger koch hofmann hoffmann schmid luethi luthi marti "
  + "lehmann zbinden kuhn wenger hess ammann fuchs wagner becker schulz hoffmann schaefer schafer bauer richter klein wolf schroeder neumann schwarz "
  + "braun hofer lang weiss walther walter ziegler kunz egli stucki studer siegrist rieder rossi bianchi russo ferrari romano colombo ricci marino "
  + "bruno gallo costa fontana conti esposito martin bernard dubois durand favre bonvin rochat perrin morel girard blanc fournier muster mustermann "
  + "senn rupp nguyen tran garcia rodriguez martinez fernandez lopez gonzalez sanchez perez da silva santos oliveira pereira ferreira rodrigues "
  + "yilmaz kaya demir sahin celik krasniqi berisha gashi hoxha shala morina smith johnson williams brown jones miller davis wilson taylor anderson "
  + "thompson white harris clark lewis walker young allen king wright scott hill green adams baker nelson carter mitchell roberts turner phillips "
  + "campbell parker evans edwards collins stewart morris murphy cook rogers morgan cooper peterson bailey reed kelly howard ward cox richardson "
  + "wood watson brooks bennett gray james hughes price sanders myers long ross foster einstein newton feynman planck bohr heisenberg schroedinger curie").split(" "));
// Unverwechselbare Namen bekannter Persönlichkeiten: schon ein einzelnes Wort genügt (z. B. «Einstein», «Federer»)
const BERUEHMT = new Set(("einstein newton feynman planck bohr heisenberg schroedinger curie hawking galilei galileo kepler kopernikus copernicus tesla edison "
  + "faraday maxwell boltzmann dirac pauli fermi oppenheimer noether gauss euler leibniz riemann hilbert godel goedel turing darwin pasteur lavoisier "
  + "archimedes pythagoras aristoteles platon sokrates descartes kant nietzsche hegel marx engels freud jung "
  + "federer nadal djokovic messi ronaldo neymar mbappe haaland lewandowski beckenbauer maradona pele zidane jordan lebron kobe bolt phelps schumacher "
  + "hamilton verstappen vettel odermatt shaqiri xhaka sommer hingis wawrinka cologna "
  + "trump biden obama clinton merkel scholz macron putin selenskyj zelensky erdogan johnson sunak starmer musk bezos zuckerberg gates jobs "
  + "berset blocher cassis amherd keller-sutter parmelin baumeschneider jans rosti "
  + "beyonce rihanna madonna shakira adele swift eilish drake eminem kanye ye snoop jayz bieber gaga sheeran mozart beethoven bach chopin vivaldi "
  + "dicaprio pitt jolie clooney depp cruise hanks streep kardashian jenner hilton "
  + "hitler stalin mussolini mao napoleon caesar cleopatra churchill gandhi mandela luther jesus mohammed buddha "
  + "elon taylorswift billieeilish harrypotter potter dumbledore voldemort batman superman spiderman").split(" "));
// Umstrittene Personen und Gruppen (Diktatoren, NS-Täter, Terroristen, Verbrecher, Extremisten, umstrittene Politiker und Influencer)
const UMSTRITTEN = new Set(("hitler adolf fuehrer fuhrer goebbels himmler goering heydrich eichmann mengele hess bormann speer ribbentrop rudolfhess "
  + "stalin lenin beria trotzki mussolini franco pinochet polpot khomeini khamenei gaddafi gadaffi saddam hussein assad kimjongun kimjongil kimilsung "
  + "idiamin mugabe ceausescu milosevic mladic karadzic lukaschenko lukashenko kadyrow kadyrov prigoschin prigozhin "
  + "binladen osama zarqawi baghdadi breivik tarrant mcveigh kaczynski unabomber manson bundy dahmer gacy zodiac "
  + "epstein maxwell weinstein cosby rkelly savile diddy tate andrewtate escobar elchapo capone madoff bankmanfried "
  + "hoecke hocke weidel lepen orban bolsonaro duterte netanyahu bannon tucker carlson alexjones milei salvini meloni "
  + "nazi nazis neonazi hamas hisbollah hezbollah isis daesh taliban alkaida qaida kkk antifa").split(" "));
function personenname(p) {
  const w = p.split(/[\s._-]+/).filter(Boolean).map(nameFlach);
  const ganz = nameFlach(p);
  if (w.some((x) => BERUEHMT.has(x)) || [...BERUEHMT].some((b) => b.length >= 6 && ganz.includes(b))) return true;
  if (w.some((x) => UMSTRITTEN.has(x)) || [...UMSTRITTEN].some((b) => b.length >= 6 && b !== "maxwell" && b !== "tucker" && b !== "franco" && ganz.includes(b))) return true;
  if (w.length < 2) return false;
  const vor = w.some((x) => VORNAMEN.has(x)), nach = w.some((x) => NACHNAMEN.has(x));
  const initiale = p.split(/[\s._-]+/).some((x) => /^[A-Za-zÄÖÜäöü]$/.test(x));
  // Vorname + Nachname, Vorname + Initiale, Initiale + Nachname, zwei Vornamen (einer kann Nachname sein, z. B. «Martin»)
  return (vor && nach) || (vor && initiale) || (nach && initiale) || w.filter((x) => VORNAMEN.has(x)).length >= 2;
}
function nameRegelwidrig(roh, admin = false) {
  // Steuerzeichen und unsichtbare Zeichen entfernen; Admins dürfen sonst alle Zeichen verwenden
  const p = String(roh || "").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, "").replace(/\s+/g, " ").trim();
  if (p.length < 3 || p.length > (admin ? 48 : 24)) return ["", `Der Name muss 3 bis ${admin ? 48 : 24} Zeichen lang sein.`];
  if (!admin && !/^[A-Za-zÄÖÜäöüÀ-ÿ][A-Za-zÄÖÜäöüÀ-ÿ0-9 ._-]*$/.test(p)) return ["", "Erlaubt sind Buchstaben, Ziffern, Leerzeichen, Punkt, Bindestrich und Unterstrich; am Anfang ein Buchstabe."];
  if (!admin && (/[ ._-]{2}/.test(p) || /[ ._-]$/.test(p))) return ["", "Keine doppelten oder abschliessenden Satzzeichen."];
  if (!admin && /\d{5}/.test(p)) return ["", "Keine langen Zahlenfolgen (z. B. Telefon- oder Matrikelnummern)."];
  const flach = nameFlach(p);
  if (NAME_SCHIMPF.some((w) => flach.includes(w)) || VERBOTEN.test(p)) return ["", "Dieser Name verstösst gegen die Forenregeln."];
  const woerter = p.split(/[ ._-]+/).map(nameFlach).filter(Boolean);
  const verdichtet = flach.replace(/(.)\1+/g, "$1");
  if (!admin && NAME_RESERVIERT.some((w) => w.length <= 4 ? woerter.some((x) => x === w || x.replace(/(.)\1+/g, "$1") === w) : flach.includes(w) || verdichtet.includes(w)))
    return ["", "Der Name darf keine Rolle, keinen Titel und keine Zugehörigkeit vortäuschen (z. B. Admin, Prof., Dr., Tutor, Assistenz, ETH, offiziell)."];
  if (!admin && personenname(p)) return ["", "Der Name sieht wie der Name einer echten oder bekannten Person aus. Bitte einen Fantasienamen wählen, nicht den eigenen oder den einer anderen Person."];
  return [p, ""];
}
// Grobe Vorprüfung: Beleidigungen, Hetze, Aufforderungen zur Selbstverletzung
const VERBOTEN = /\b(hurensohn|hurens[oö]hne|missgeburt|spast(i|en)?|schwuchtel|kanake|nigg|neger|untermensch|fotze|wichser|arschloch|bastard|vollidiot|idiot(en)?|behindert|retard(ed)?|faggot|cunt|kys|kill yourself|bring dich um|häng dich auf|stirb)\b/i;
function pruefen(text) {
  if (VERBOTEN.test(text)) return "Der Text enthält Formulierungen, die gegen die Forenregeln verstossen.";
  if ((text.match(/https?:\/\//g) || []).length > 3) return "Bitte höchstens drei Links pro Beitrag.";
  return "";
}
async function bremse(env, sub) {
  const r = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM forum_beitraege WHERE autor = ?1 AND erstellt > ?2) + (SELECT COUNT(*) FROM forum_antworten WHERE autor = ?1 AND erstellt > ?2) AS kurz, (SELECT COUNT(*) FROM forum_beitraege WHERE autor = ?1 AND erstellt > ?3) + (SELECT COUNT(*) FROM forum_antworten WHERE autor = ?1 AND erstellt > ?3) AS tag")
    .bind(sub, Date.now() - 30e3, Date.now() - 864e5).first();
  if (r.kurz > 0) return "Bitte warte einen Moment vor dem nächsten Beitrag.";
  if (r.tag >= 40) return "Tageslimit erreicht. Morgen geht es weiter.";
  return "";
}
// Im Forum schreiben nur Konten mit ETH-Login (SWITCH edu-ID); Admins mit jeder Anmeldung
const ethKonto = (n) => !!n && String(n.sub || "").startsWith("eduid:");
const darfForum = (n) => !!n && (n.admin || ethKonto(n));
const NUR_ETH = "Im Forum schreiben geht nur mit dem ETH-Login. Bitte mit dem ETH-Login anmelden.";
const ichDaten = (nutzer) => nutzer ? { name: nutzer.pseudonym || null, gesperrt: !!nutzer.gesperrt, freigeschaltet: !!(nutzer.forum_ok || nutzer.admin), admin: !!nutzer.admin, haupt: !!nutzer.haupt, nameSetzbar: !!nutzer.admin, rolle: nutzer.admin ? (nutzer.rolle || "Admin") : null, eth: ethKonto(nutzer), darf: darfForum(nutzer) } : null;
async function forum(req, env, pfad, nutzer, admin, cors) {
  const url = new URL(req.url), jetzt = Date.now();
  const sichtbar = admin ? "geloescht = 0" : "geloescht = 0 AND versteckt = 0";
  const schreiber = () => {
    if (!nutzer) return antwort(401, { ok: false, fehler: "Zum Schreiben bitte anmelden." }, cors);
    if (!darfForum(nutzer)) return antwort(403, { ok: false, fehler: NUR_ETH, nurEth: true }, cors);
    if (nutzer.gesperrt) return antwort(403, { ok: false, fehler: "Dein Konto ist für das Forum gesperrt." }, cors);
    if (!nutzer.forum_ok && !nutzer.admin) return antwort(403, { ok: false, fehler: "Bitte zuerst die Forenregeln bestätigen.", freischalten: true }, cors);
    return null;
  };
  if (pfad === "/forum" && req.method === "GET") {
    const kat = url.searchParams.get("kategorie"), sort = url.searchParams.get("sort");
    const seite = Math.max(0, parseInt(url.searchParams.get("seite"), 10) || 0);
    const such = kurz(url.searchParams.get("q"), 60);
    const ord = sort === "neu" ? "erstellt DESC" : sort === "top" ? "punkte DESC, letzte DESC" : sort === "offen" ? "loesung > 0, antworten, erstellt DESC" : "letzte DESC";
    const w = [`${sichtbar}`], p = [], liste = await bereiche(env);
    if (liste.some((b) => b.slug === kat)) { w.push("kategorie = ?"); p.push(kat); }
    if (such) { w.push("(titel LIKE ? OR text LIKE ?)"); p.push(`%${such}%`, `%${such}%`); }
    const r = await env.DB.prepare(`SELECT id, kategorie, titel, substr(text, 1, 260) AS auszug, name, rolle, erstellt, letzte, antworten, punkte, loesung > 0 AS geloest, versteckt FROM forum_beitraege WHERE ${w.join(" AND ")} ORDER BY ${ord} LIMIT 31 OFFSET ?`)
      .bind(...p, seite * 30).all();
    const zahlen = await env.DB.prepare(`SELECT kategorie, COUNT(*) AS n FROM forum_beitraege WHERE ${sichtbar} GROUP BY kategorie`).all();
    return antwort(200, { ok: true, beitraege: r.results.slice(0, 30), weiter: r.results.length > 30, zahlen: zahlen.results, bereiche: liste,
      ich: ichDaten(nutzer), admin }, cors);
  }
  let m = pfad.match(/^\/forum\/b\/(\d+)$/);
  if (m && req.method === "GET") {
    const b = await env.DB.prepare(`SELECT id, kategorie, titel, text, name, rolle, erstellt, antworten, punkte, loesung, versteckt, autor FROM forum_beitraege WHERE id = ? AND ${sichtbar}`).bind(+m[1]).first();
    if (!b) return antwort(404, { ok: false, fehler: "Diskussion nicht gefunden" }, cors);
    // Gelöschte Antworten bleiben als Platzhalter stehen, wenn darunter noch Antworten hängen (Verlauf bleibt lesbar)
    const a = await env.DB.prepare(`SELECT id, eltern, text, name, rolle, erstellt, punkte, versteckt, geloescht, autor FROM forum_antworten WHERE beitrag = ?1 AND ((${sichtbar}) OR (geloescht = 1 AND id IN (SELECT eltern FROM forum_antworten WHERE beitrag = ?1 AND eltern IS NOT NULL))) ORDER BY erstellt`).bind(b.id).all();
    for (const x of a.results) if (x.geloescht) { x.text = ""; x.name = null; x.rolle = null; x.autor = null; }
    let gestimmt = [];
    if (nutzer) gestimmt = (await env.DB.prepare("SELECT art || ziel AS k FROM forum_stimmen WHERE sub = ? AND ((art = 'b' AND ziel = ?) OR (art = 'a' AND ziel IN (SELECT id FROM forum_antworten WHERE beitrag = ?)))").bind(nutzer.sub, b.id, b.id).all()).results.map((x) => x.k);
    const ohne = (x) => { const { autor, ...rest } = x; return { ...rest, eigen: !!nutzer && autor === nutzer.sub }; };
    return antwort(200, { ok: true, beitrag: ohne(b), antworten: a.results.map(ohne), gestimmt, admin, bereiche: await bereiche(env),
      ich: ichDaten(nutzer) }, cors);
  }
  if (pfad === "/forum/freischalten" && req.method === "POST") {
    if (!nutzer) return antwort(401, { ok: false, fehler: "Zum Schreiben bitte anmelden." }, cors);
    if (!darfForum(nutzer)) return antwort(403, { ok: false, fehler: NUR_ETH, nurEth: true }, cors);
    if (nutzer.gesperrt) return antwort(403, { ok: false, fehler: "Dein Konto ist für das Forum gesperrt." }, cors);
    const d = await req.json().catch(() => ({}));
    if (d.regeln !== true || d.rueckmeldung !== true) return antwort(400, { ok: false, fehler: "Bitte beide Punkte bestätigen." }, cors);
    let name = "";
    if (d.name && String(d.name).trim() && String(d.name).trim() !== nutzer.pseudonym) {
      const [p, fehler] = nameRegelwidrig(d.name, !!nutzer.admin);
      if (fehler) return antwort(422, { ok: false, fehler }, cors);
      const aehnlich = nutzer.admin ? "" : await adminNameAehnlich(env, p);
      if (aehnlich) return antwort(422, { ok: false, fehler: aehnlich }, cors);
      if (!(await nameFrei(env, p, nutzer.sub))) return antwort(409, { ok: false, fehler: "Dieser Name ist schon vergeben." }, cors);
      await nameSetzen(env, nutzer.sub, p, true);
      name = p;
    } else name = await pseudonym(env, nutzer);
    await env.DB.prepare("UPDATE nutzer SET forum_ok = ? WHERE sub = ?").bind(jetzt, nutzer.sub).run();
    return antwort(200, { ok: true, name }, cors);
  }
  if (pfad === "/forum/ich" && req.method === "GET") {
    if (!nutzer) return antwort(401, { ok: false }, cors);
    const z = await env.DB.prepare("SELECT name_zeit FROM nutzer WHERE sub = ?").bind(nutzer.sub).first();
    const bis = (z?.name_zeit || 0) + NAME_TAGE * 864e5;
    return antwort(200, { ok: true, ich: { ...ichDaten(nutzer), nameAb: !nutzer.admin && bis > jetzt ? bis : 0 } }, cors);
  }
  if (pfad === "/forum/ich" && req.method === "POST") {
    if (!nutzer) return antwort(401, { ok: false }, cors);
    if (!darfForum(nutzer)) return antwort(403, { ok: false, fehler: NUR_ETH, nurEth: true }, cors);
    if (nutzer.gesperrt) return antwort(403, { ok: false, fehler: "Dein Konto ist für das Forum gesperrt." }, cors);
    const d = await req.json().catch(() => ({}));
    if (nutzer.admin && (d.name !== undefined || d.rolle !== undefined || d.neu)) return antwort(403, { ok: false, fehler: "Name und Rolle von Admins werden in der Verwaltung festgelegt." }, cors);
    if (d.name !== undefined) {
      const [p, fehler] = nameRegelwidrig(d.name, !!nutzer.admin);
      if (fehler) return antwort(422, { ok: false, fehler }, cors);
      const aehnlich = nutzer.admin ? "" : await adminNameAehnlich(env, p);
      if (aehnlich) return antwort(422, { ok: false, fehler: aehnlich }, cors);
      if (p === nutzer.pseudonym) return antwort(200, { ok: true, name: p }, cors);
      const z = await env.DB.prepare("SELECT name_zeit FROM nutzer WHERE sub = ?").bind(nutzer.sub).first();
      const bis = (z?.name_zeit || 0) + NAME_TAGE * 864e5;
      if (bis > Date.now() && !nutzer.admin) return antwort(429, { ok: false, fehler: "Den Namen kannst du nur einmal pro Woche ändern, wieder ab " + new Date(bis).toLocaleDateString("de-CH") + "." }, cors);
      if (!(await nameFrei(env, p, nutzer.sub))) return antwort(409, { ok: false, fehler: "Dieser Name ist schon vergeben." }, cors);
      await nameSetzen(env, nutzer.sub, p, true);
      return antwort(200, { ok: true, name: p, rolle: nutzer.admin ? (nutzer.rolle || "Admin") : null }, cors);
    }
    const name = await pseudonym(env, nutzer, !!d.neu);
    return antwort(200, { ok: true, name }, cors);
  }
  if (pfad === "/forum/b" && req.method === "POST") {
    const f = schreiber(); if (f) return f;
    const d = await req.json().catch(() => ({}));
    const titel = kurz(d.titel, 140), text = String(d.text || "").replace(/\r/g, "").trim().slice(0, 8000);
    const bereich = (await bereiche(env)).find((b) => b.slug === d.kategorie);
    if (!bereich) return antwort(400, { ok: false, fehler: "Bitte ein Thema wählen." }, cors);
    if (bereich.nur_admin && !admin) return antwort(403, { ok: false, fehler: "In diesem Thema können nur Admins Diskussionen eröffnen." }, cors);
    const kat = bereich.slug;
    if (titel.length < 5 || text.length < 10) return antwort(400, { ok: false, fehler: "Titel und Text sind zu kurz." }, cors);
    const p = pruefen(titel + "\n" + text) || await bremse(env, nutzer.sub);
    if (p) return antwort(422, { ok: false, fehler: p }, cors);
    const name = await pseudonym(env, nutzer);
    const r = await env.DB.prepare("INSERT INTO forum_beitraege (kategorie, titel, text, autor, name, rolle, erstellt, letzte) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(kat, titel, text, nutzer.sub, name, nutzer.admin ? (nutzer.rolle || "Admin") : null, jetzt, jetzt).run();
    return antwort(200, { ok: true, id: r.meta.last_row_id }, cors);
  }
  m = pfad.match(/^\/forum\/b\/(\d+)\/antwort$/);
  if (m && req.method === "POST") {
    const f = schreiber(); if (f) return f;
    const b = await env.DB.prepare("SELECT id FROM forum_beitraege WHERE id = ? AND geloescht = 0 AND versteckt = 0").bind(+m[1]).first();
    if (!b) return antwort(404, { ok: false, fehler: "Diskussion nicht gefunden" }, cors);
    const d = await req.json().catch(() => ({}));
    const text = String(d.text || "").replace(/\r/g, "").trim().slice(0, 8000);
    if (text.length < 2) return antwort(400, { ok: false, fehler: "Die Antwort ist leer." }, cors);
    const p = pruefen(text) || await bremse(env, nutzer.sub);
    if (p) return antwort(422, { ok: false, fehler: p }, cors);
    let eltern = null;
    if (d.eltern != null && d.eltern !== "") {
      const e = await env.DB.prepare("SELECT id FROM forum_antworten WHERE id = ? AND beitrag = ? AND geloescht = 0").bind(parseInt(d.eltern, 10), b.id).first();
      if (!e) return antwort(404, { ok: false, fehler: "Die Antwort, auf die du antwortest, gibt es nicht mehr." }, cors);
      eltern = e.id;
    }
    const name = await pseudonym(env, nutzer);
    const erg = await env.DB.batch([
      env.DB.prepare("INSERT INTO forum_antworten (beitrag, eltern, text, autor, name, rolle, erstellt) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(b.id, eltern, text, nutzer.sub, name, nutzer.admin ? (nutzer.rolle || "Admin") : null, jetzt),
      env.DB.prepare("UPDATE forum_beitraege SET antworten = antworten + 1, letzte = ? WHERE id = ?").bind(jetzt, b.id),
    ]);
    return antwort(200, { ok: true, id: erg[0].meta.last_row_id }, cors);
  }
  if (pfad === "/forum/hilfreich" && req.method === "POST") {
    const f = schreiber(); if (f) return f;
    const d = await req.json().catch(() => ({}));
    const art = d.art === "a" ? "a" : "b", id = parseInt(d.id, 10), tab = art === "a" ? "forum_antworten" : "forum_beitraege";
    const ziel = await env.DB.prepare(`SELECT autor FROM ${tab} WHERE id = ? AND geloescht = 0`).bind(id).first();
    if (!ziel) return antwort(404, { ok: false }, cors);
    if (ziel.autor === nutzer.sub) return antwort(400, { ok: false, fehler: "Eigene Beiträge lassen sich nicht bewerten." }, cors);
    const da = await env.DB.prepare("SELECT 1 FROM forum_stimmen WHERE sub = ? AND art = ? AND ziel = ?").bind(nutzer.sub, art, id).first();
    await env.DB.batch(da ? [
      env.DB.prepare("DELETE FROM forum_stimmen WHERE sub = ? AND art = ? AND ziel = ?").bind(nutzer.sub, art, id),
      env.DB.prepare(`UPDATE ${tab} SET punkte = punkte - 1 WHERE id = ?`).bind(id),
    ] : [
      env.DB.prepare("INSERT INTO forum_stimmen (sub, art, ziel) VALUES (?, ?, ?)").bind(nutzer.sub, art, id),
      env.DB.prepare(`UPDATE ${tab} SET punkte = punkte + 1 WHERE id = ?`).bind(id),
    ]);
    return antwort(200, { ok: true, an: !da }, cors);
  }
  if (pfad === "/forum/loesung" && req.method === "POST") {
    if (!nutzer) return antwort(401, { ok: false }, cors);
    const d = await req.json().catch(() => ({}));
    const a = await env.DB.prepare("SELECT a.id, a.beitrag, b.autor, b.loesung FROM forum_antworten a JOIN forum_beitraege b ON b.id = a.beitrag WHERE a.id = ?").bind(parseInt(d.id, 10)).first();
    if (!a || (a.autor !== nutzer.sub && !admin)) return antwort(403, { ok: false }, cors);
    await env.DB.prepare("UPDATE forum_beitraege SET loesung = ? WHERE id = ?").bind(a.loesung === a.id ? 0 : a.id, a.beitrag).run();
    return antwort(200, { ok: true }, cors);
  }
  if (pfad === "/forum/melden" && req.method === "POST") {
    if (!nutzer) return antwort(401, { ok: false, fehler: "Zum Melden bitte anmelden." }, cors);
    const d = await req.json().catch(() => ({}));
    const art = d.art === "a" ? "a" : "b", id = parseInt(d.id, 10), tab = art === "a" ? "forum_antworten" : "forum_beitraege";
    await env.DB.prepare("INSERT OR IGNORE INTO forum_meldungen (art, ziel, grund, sub, erstellt) VALUES (?, ?, ?, ?, ?)").bind(art, id, kurz(d.grund, 300), nutzer.sub, jetzt).run();
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM forum_meldungen WHERE art = ? AND ziel = ? AND erledigt = 0").bind(art, id).first();
    if (n.n >= 3) await env.DB.prepare(`UPDATE ${tab} SET versteckt = 1 WHERE id = ?`).bind(id).run();
    return antwort(200, { ok: true }, cors);
  }
  if (pfad === "/forum/loeschen" && req.method === "POST") {
    const d = await req.json().catch(() => ({}));
    const art = d.art === "a" ? "a" : "b", id = parseInt(d.id, 10), tab = art === "a" ? "forum_antworten" : "forum_beitraege";
    const z = await env.DB.prepare(`SELECT autor${art === "a" ? ", beitrag" : ""} FROM ${tab} WHERE id = ? AND geloescht = 0`).bind(id).first();
    if (!z) return antwort(404, { ok: false }, cors);
    if (!admin && !(nutzer && z.autor === nutzer.sub)) return antwort(403, { ok: false }, cors);
    const st = [env.DB.prepare(`UPDATE ${tab} SET geloescht = 1, text = '' WHERE id = ?`).bind(id),
      env.DB.prepare("UPDATE forum_meldungen SET erledigt = 1 WHERE art = ? AND ziel = ?").bind(art, id)];
    if (art === "a") st.push(env.DB.prepare("UPDATE forum_beitraege SET antworten = MAX(0, antworten - 1), loesung = CASE WHEN loesung = ? THEN 0 ELSE loesung END WHERE id = ?").bind(id, z.beitrag));
    await env.DB.batch(st);
    return antwort(200, { ok: true }, cors);
  }
  return null;
}
async function forumAdmin(req, env, pfad, cors) {
  // Bestehende Namen von Nicht-Admins gegen die Regeln prüfen (Rollen/Titel, Admin-Namen)
  if (pfad === "/admin/namenpruefung" && req.method === "GET") {
    const r = await env.DB.prepare("SELECT pseudonym FROM nutzer WHERE admin = 0 AND pseudonym IS NOT NULL AND name_eigen = 1").all();
    const aus = [];
    for (const n of r.results) {
      const [, f1] = nameRegelwidrig(n.pseudonym);
      const f2 = f1 ? "" : await adminNameAehnlich(env, n.pseudonym);
      if (f1 || f2) aus.push({ name: n.pseudonym, grund: f1 || f2 });
    }
    return antwort(200, { ok: true, geprueft: r.results.length, verstoesse: aus }, cors);
  }
  if (pfad === "/admin/forum-bereich" && req.method === "POST") {
    const d = await req.json().catch(() => ({}));
    const liste = await bereiche(env);
    if (d.aktion === "speichern") {
      const titel = kurz(d.titel, 60);
      if (titel.length < 2) return antwort(400, { ok: false, fehler: "Titel fehlt." }, cors);
      let slug = kurz(d.slug, 40);
      if (!slug) {
        slug = titel.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "bereich";
        while (liste.some((b) => b.slug === slug)) slug += "-2";
        await env.DB.prepare("INSERT INTO forum_bereiche (slug, titel, beschreibung, reihenfolge, nur_admin, stimme) VALUES (?, ?, ?, ?, ?, ?)")
          .bind(slug, titel, kurz(d.beschreibung, 400), (liste.at(-1)?.reihenfolge ?? 0) + 10, d.nur_admin ? 1 : 0, kurz(d.stimme, 40) || null).run();
      } else {
        await env.DB.prepare("UPDATE forum_bereiche SET titel = ?, beschreibung = ?, nur_admin = ?, stimme = ? WHERE slug = ?")
          .bind(titel, kurz(d.beschreibung, 400), d.nur_admin ? 1 : 0, kurz(d.stimme, 40) || null, slug).run();
      }
      return antwort(200, { ok: true, slug }, cors);
    }
    const i = liste.findIndex((b) => b.slug === d.slug);
    if (i < 0) return antwort(404, { ok: false }, cors);
    if (d.aktion === "hoch" || d.aktion === "runter") {
      const j = d.aktion === "hoch" ? i - 1 : i + 1;
      if (j < 0 || j >= liste.length) return antwort(200, { ok: true }, cors);
      const neu = [...liste]; [neu[i], neu[j]] = [neu[j], neu[i]];
      await env.DB.batch(neu.map((b, k) => env.DB.prepare("UPDATE forum_bereiche SET reihenfolge = ? WHERE slug = ?").bind(k * 10, b.slug)));
      return antwort(200, { ok: true }, cors);
    }
    if (d.aktion === "loeschen") {
      if (liste.length <= 1) return antwort(409, { ok: false, fehler: "Mindestens ein Thema muss bleiben." }, cors);
      const ziel = liste.find((b) => b.slug !== d.slug && b.slug === "allgemein") || liste.find((b) => b.slug !== d.slug);
      await env.DB.batch([
        env.DB.prepare("UPDATE forum_beitraege SET kategorie = ? WHERE kategorie = ?").bind(ziel.slug, d.slug),
        env.DB.prepare("DELETE FROM forum_bereiche WHERE slug = ?").bind(d.slug),
      ]);
      return antwort(200, { ok: true, verschoben: ziel.titel }, cors);
    }
    return antwort(400, { ok: false }, cors);
  }
  if (pfad === "/admin/forum" && req.method === "GET") {
    const r = await env.DB.prepare(`SELECT m.art, m.ziel, COUNT(*) AS n, GROUP_CONCAT(m.grund, ' | ') AS gruende, MAX(m.erstellt) AS zuletzt,
      COALESCE(b.titel, bb.titel) AS titel, COALESCE(b.text, a.text) AS text, COALESCE(b.name, a.name) AS name, COALESCE(b.id, a.beitrag) AS beitrag,
      COALESCE(b.versteckt, a.versteckt) AS versteckt, COALESCE(nb.gesperrt, na.gesperrt) AS gesperrt
      FROM forum_meldungen m
      LEFT JOIN forum_beitraege b ON m.art = 'b' AND b.id = m.ziel LEFT JOIN nutzer nb ON nb.sub = b.autor
      LEFT JOIN forum_antworten a ON m.art = 'a' AND a.id = m.ziel LEFT JOIN nutzer na ON na.sub = a.autor
      LEFT JOIN forum_beitraege bb ON bb.id = a.beitrag
      WHERE m.erledigt = 0 GROUP BY m.art, m.ziel ORDER BY zuletzt DESC LIMIT 100`).all();
    const gesperrt = await env.DB.prepare("SELECT pseudonym AS name FROM nutzer WHERE gesperrt = 1 ORDER BY pseudonym").all();
    const z = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM forum_beitraege WHERE geloescht = 0) AS beitraege, (SELECT COUNT(*) FROM forum_antworten WHERE geloescht = 0) AS antworten, (SELECT COUNT(DISTINCT autor) FROM (SELECT autor FROM forum_beitraege UNION ALL SELECT autor FROM forum_antworten)) AS schreibende").first();
    return antwort(200, { ok: true, meldungen: r.results, gesperrt: gesperrt.results, zahlen: z, bereiche: await bereiche(env) }, cors);
  }
  if (pfad === "/admin/forum" && req.method === "POST") {
    const d = await req.json().catch(() => ({}));
    const art = d.art === "a" ? "a" : "b", id = parseInt(d.id, 10), tab = art === "a" ? "forum_antworten" : "forum_beitraege";
    if (d.aktion === "verwerfen") {
      await env.DB.batch([
        env.DB.prepare("UPDATE forum_meldungen SET erledigt = 1 WHERE art = ? AND ziel = ?").bind(art, id),
        env.DB.prepare(`UPDATE ${tab} SET versteckt = 0 WHERE id = ?`).bind(id),
      ]);
    } else if (d.aktion === "sperren" || d.aktion === "entsperren") {
      const wert = d.aktion === "sperren" ? 1 : 0;
      if (d.name) await env.DB.prepare("UPDATE nutzer SET gesperrt = ? WHERE pseudonym = ?").bind(wert, kurz(d.name, 60)).run();
      else await env.DB.prepare(`UPDATE nutzer SET gesperrt = ? WHERE sub = (SELECT autor FROM ${tab} WHERE id = ?)`).bind(wert, id).run();
    } else if (d.aktion === "name") {
      const n = d.name ? await env.DB.prepare("SELECT sub, pseudonym FROM nutzer WHERE pseudonym = ?").bind(kurz(d.name, 60)).first()
        : await env.DB.prepare(`SELECT sub, pseudonym FROM nutzer WHERE sub = (SELECT autor FROM ${tab} WHERE id = ?)`).bind(id).first();
      if (!n) return antwort(404, { ok: false, fehler: "Nutzer nicht gefunden" }, cors);
      await pseudonym(env, n, true);
      await env.DB.prepare("UPDATE nutzer SET name_zeit = ? WHERE sub = ?").bind(Date.now(), n.sub).run();
    } else return antwort(400, { ok: false }, cors);
    return antwort(200, { ok: true }, cors);
  }
  return null;
}

// ---------- Rückmeldung → Issue ----------
const BASIS_SEITE = "https://physik1.github.io/";
const zitat = (t) => t.split("\n").map((z) => "> " + z).join("\n");

// Bildausschnitt (data:-URL, PNG oder JPEG) speichern; liefert die öffentliche Adresse oder ""
async function ausschnittSpeichern(env, url, bild) {
  const m = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(String(bild || ""));
  if (!m || !env.DB || m[2].length > 800000) return "";
  let roh;
  try { roh = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0)); } catch { return ""; }
  const png = roh[0] === 0x89 && roh[1] === 0x50, jpg = roh[0] === 0xff && roh[1] === 0xd8;
  if (!(m[1] === "png" ? png : jpg)) return "";
  await schema(env.DB);
  const id = zufall(12);
  await env.DB.prepare("INSERT INTO ausschnitt (id, typ, daten, erstellt) VALUES (?, ?, ?, ?)").bind(id, m[1], roh.buffer, Date.now()).run();
  return `${url.origin}/ausschnitt/${id}.${m[1] === "png" ? "png" : "jpg"}`;
}

// Markierte Stelle als Markdown-Block; Formeln als $…$ bleiben lesbar (GitHub rendert sie)
function stelleBlock(s, bildUrl, nr) {
  if (!s || typeof s !== "object") return [];
  const art = kurz(s.art, 60), text = entschaerfen(s.text).slice(0, 1500);
  let link = String(s.link || "");
  if (!link.startsWith(BASIS_SEITE) || /[\s()<>\[\]]/.test(link)) link = "";
  link = link.slice(0, 300);
  if (!text && !bildUrl && !link) return [];
  const z = [`**Markierte Stelle${nr ? " " + nr : ""}${art ? ` (${art})` : ""}:**`];
  if (text) z.push("", zitat(text));
  if (bildUrl) z.push("", `![Ausschnitt](${bildUrl})`);
  if (link) z.push("", `[Zur Stelle](${link})`);
  return [...z, ""];
}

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

  // Markierte Stellen (höchstens 8), früher als einzelnes Objekt «stelle»
  const stellen = (Array.isArray(d.stellen) ? d.stellen : d.stelle && typeof d.stelle === "object" ? [d.stelle] : [])
    .filter((x) => x && typeof x === "object").slice(0, 8);
  const markiert = [];
  for (const [i, st] of stellen.entries()) {
    let bildUrl = "";
    try { bildUrl = await ausschnittSpeichern(env, new URL(req.url), st.bild); } catch { bildUrl = ""; }
    markiert.push(...stelleBlock(st, bildUrl, stellen.length > 1 ? i + 1 : 0));
  }

  let repo = REPO, token = env.GITHUB_TOKEN, titel, koerper, labels;
  if (d.ziel === "skript") {
    const kapitel = entschaerfen(d.kapitel).slice(0, 120);
    const pdfseite = String(parseInt(d.pdfseite, 10) || "").slice(0, 4);
    const stelle = entschaerfen(d.stelle_text ?? (typeof d.stelle === "string" ? d.stelle : "")).slice(0, 160);
    const version = entschaerfen(d.version).slice(0, 60);
    repo = SKRIPT_REPO; token = env.SKRIPT_TOKEN || env.GITHUB_TOKEN;
    titel = `${art}: ${abschnitt || kapitel || "Skript"}${pdfseite ? ` (S. ${pdfseite})` : ""}`.slice(0, 120);
    koerper = [
      `**Art:** ${art}`, `**Kapitel:** ${kapitel || "–"}`, `**Unterkapitel:** ${abschnitt || "–"}`,
      `**Seite im PDF:** ${pdfseite ? `[${pdfseite}](${BASIS_SEITE}skript.html#seite=${pdfseite})` : "–"}`, `**Stelle:** ${stelle || "–"}`, `**PDF-Stand:** ${version || "–"}`, "",
      ...markiert,
      "**Meldung:**", "", zitat(text), "", "---", "_Über das Rückmeldeformular zum Skript auf der Website gesendet._",
    ].join("\n");
    labels = SKRIPT_LABEL[art] ? [SKRIPT_LABEL[art]] : [];
  } else {
    titel = `${art}: ${abschnitt || seite || "Website"}`.slice(0, 120);
    koerper = [
      `**Art:** ${art}`, `**Seite:** ${seite || "–"}`, `**Abschnitt:** ${abschnitt || "–"}`, "",
      ...markiert,
      ...(markiert.length ? ["**Meldung:**", ""] : []), zitat(text), "", "---", "_Über das Rückmeldeformular der Website gesendet._",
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

// Bildausschnitt ausliefern (ohne Herkunftsprüfung: GitHub lädt das Bild über seinen Bild-Proxy)
async function ausschnittLiefern(env, pfad) {
  const m = /^\/ausschnitt\/([0-9a-f]{24})\.(png|jpg)$/.exec(pfad);
  if (!m || !env.DB) return new Response("Nicht gefunden", { status: 404 });
  await schema(env.DB);
  const z = await env.DB.prepare("SELECT typ, daten FROM ausschnitt WHERE id = ?").bind(m[1]).first();
  if (!z) return new Response("Nicht gefunden", { status: 404 });
  return new Response(new Uint8Array(z.daten), { headers: {
    "Content-Type": z.typ === "png" ? "image/png" : "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'",
  } });
}

function antwort(status, daten, cors) {
  return new Response(JSON.stringify(daten), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
}


// ---------- SWITCH edu-ID (ETH-Login), OpenID Connect mit private_key_jwt ----------
// Der Worker erzeugt sein Schlüsselpaar selbst und legt es in D1 ab; SWITCH liest den
// öffentlichen Teil unter /eduid/jwks. Kein Geheimnis muss von Hand eingetragen werden.
const EDUID = {
  client: "ethz_physik1",
  authorize: "https://login.eduid.ch/idp/profile/oidc/authorize",
  token: "https://login.eduid.ch/idp/profile/oidc/token",
  jwks: "https://login.eduid.ch/idp/profile/oidc/keyset",
  issuer: "https://login.eduid.ch/",
  rueckruf: "https://rueckmeldung.physik1.workers.dev/eduid/rueckruf",
};
const b64urlKodieren = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const textB64url = (s) => b64urlKodieren(new TextEncoder().encode(s));
async function eduidSchluessel(env) {
  let r = await env.DB.prepare("SELECT privat, oeffentlich FROM eduid_schluessel WHERE id = 1").first();
  if (!r) {
    const paar = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
    const privat = await crypto.subtle.exportKey("jwk", paar.privateKey);
    const pub = await crypto.subtle.exportKey("jwk", paar.publicKey);
    const kid = (await sha256(pub.n)).slice(0, 16);
    const oeffentlich = { kty: "RSA", n: pub.n, e: pub.e, use: "sig", alg: "RS256", kid };
    privat.kid = kid;
    await env.DB.prepare("INSERT OR IGNORE INTO eduid_schluessel (id, privat, oeffentlich, erstellt) VALUES (1, ?, ?, ?)").bind(JSON.stringify(privat), JSON.stringify(oeffentlich), Date.now()).run();
    r = await env.DB.prepare("SELECT privat, oeffentlich FROM eduid_schluessel WHERE id = 1").first();
  }
  return { privat: JSON.parse(r.privat), oeffentlich: JSON.parse(r.oeffentlich) };
}
async function eduidAssertion(env) {
  const { privat } = await eduidSchluessel(env);
  const jetzt = Math.floor(Date.now() / 1000);
  const kopf = textB64url(JSON.stringify({ alg: "RS256", typ: "JWT", kid: privat.kid }));
  const inhalt = textB64url(JSON.stringify({ iss: EDUID.client, sub: EDUID.client, aud: EDUID.token, jti: zufall(16), iat: jetzt, exp: jetzt + 300 }));
  const { kid, ...jwk } = privat;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(kopf + "." + inhalt));
  return kopf + "." + inhalt + "." + b64urlKodieren(sig);
}
function zurueckPfad(p) {
  p = String(p || "/");
  return /^\/(?!\/)[\w\-./?=&%#]*$/.test(p) ? p.split("#")[0] : "/";
}
async function eduid(req, env, pfad) {
  const url = new URL(req.url);
  const weiter = (ziel, hash) => Response.redirect(ERLAUBT[0] + ziel + "#" + hash, 302);
  if (pfad === "/eduid/jwks") {
    const { oeffentlich } = await eduidSchluessel(env);
    return new Response(JSON.stringify({ keys: [oeffentlich] }), { headers: { "Content-Type": "application/json", "Cache-Control": "max-age=300", "Access-Control-Allow-Origin": "*" } });
  }
  if (pfad === "/eduid/start") {
    const state = zufall(16), nonce = zufall(16), verifier = zufall(32);
    const challenge = b64urlKodieren(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
    await env.DB.batch([
      env.DB.prepare("DELETE FROM eduid_anfragen WHERE ablauf < ?").bind(Date.now()),
      env.DB.prepare("INSERT INTO eduid_anfragen (state, verifier, nonce, zurueck, ablauf) VALUES (?, ?, ?, ?, ?)").bind(state, verifier, nonce, zurueckPfad(url.searchParams.get("zurueck")), Date.now() + 15 * 6e4),
    ]);
    const z = new URL(EDUID.authorize);
    for (const [k, v] of Object.entries({ response_type: "code", client_id: EDUID.client, redirect_uri: EDUID.rueckruf, scope: "openid https://eduid.ch/scope/userinfo.read", state, nonce, code_challenge: challenge, code_challenge_method: "S256" })) z.searchParams.set(k, v);
    return Response.redirect(z.href, 302);
  }
  if (pfad === "/eduid/rueckruf") {
    const state = url.searchParams.get("state") || "", code = url.searchParams.get("code") || "";
    const a = await env.DB.prepare("SELECT verifier, nonce, zurueck FROM eduid_anfragen WHERE state = ? AND ablauf > ?").bind(state, Date.now()).first();
    if (!a) return weiter("/", "anmeldung-fehler=abgelaufen");
    await env.DB.prepare("DELETE FROM eduid_anfragen WHERE state = ?").bind(state).run();
    if (!code) return weiter(a.zurueck, "anmeldung-fehler=abgebrochen");
    try {
      const body = new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: EDUID.rueckruf, client_id: EDUID.client, code_verifier: a.verifier,
        client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer", client_assertion: await eduidAssertion(env) });
      const r = await fetch(EDUID.token, { method: "POST", body, headers: { "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json" } });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.id_token) throw new Error("Token " + r.status + " " + String(j.error || "").slice(0, 40));
      const d = await jwtPruefen(j.id_token, async () => (await fetch(EDUID.jwks)).json());
      const aud = Array.isArray(d.aud) ? d.aud : [d.aud];
      if (d.iss !== EDUID.issuer || !aud.includes(EDUID.client) || d.nonce !== a.nonce || !d.sub) throw new Error("ID-Token");
      const sub = "eduid:" + d.sub, jetzt = Date.now(), token = zufall();
      await env.DB.batch([
        env.DB.prepare("INSERT INTO nutzer (sub, erstellt, admin, zuletzt) VALUES (?1, ?2, 0, ?2) ON CONFLICT(sub) DO UPDATE SET zuletzt = ?2").bind(sub, jetzt),
        env.DB.prepare("INSERT INTO sitzungen (hash, sub, ablauf) VALUES (?, ?, ?)").bind(await sha256(token), sub, jetzt + SITZUNG_TAGE * 864e5),
      ]);
      return weiter(a.zurueck, "anmeldung=" + token);
    } catch (e) {
      return weiter(a.zurueck, "anmeldung-fehler=" + encodeURIComponent(String(e.message || e).slice(0, 60)));
    }
  }
  return null;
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
    // ETH-Login: Weiterleitungen von und zu SWITCH (ohne Origin/Referer der Website)
    if (pfad.startsWith("/eduid/") && req.method === "GET" && env.DB) {
      try { await schema(env.DB); const r = await eduid(req, env, pfad); if (r) return r; }
      catch (e) { return Response.redirect(ERLAUBT[0] + "/#anmeldung-fehler=server", 302); }
    }
    if (pfad.startsWith("/ausschnitt/") && req.method === "GET") {
      try { return await ausschnittLiefern(env, pfad); } catch { return new Response("Fehler", { status: 500 }); }
    }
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
      if (pfad === "/sperre" && req.method === "GET") {
        const { bereiche, text, zeit } = await sperreLesen(env);
        return antwort(200, { ok: true, bereiche, text, zeit }, { ...cors, "Cache-Control": "no-store" });
      }
      if (pfad === "/abmelden" && req.method === "POST") {
        const m = (req.headers.get("Authorization") || "").match(/^Bearer ([0-9a-f]{64})$/);
        if (m) await env.DB.prepare("DELETE FROM sitzungen WHERE hash = ?").bind(await sha256(m[1])).run();
        return antwort(200, { ok: true }, cors);
      }
      if (pfad === "/forum" || pfad.startsWith("/forum/")) {
        const r = await forum(req, env, pfad, nutzer, await istAdmin(req, env), cors);
        if (r) return r;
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
      if (nutzer.admin) return antwort(409, { ok: false, fehler: nutzer.haupt ? "Als Hauptadmin zuerst die Hauptadmin-Rolle an einen anderen Admin übertragen und dann die Admin-Rechte abgeben (Verwaltung → Admins). Danach lässt sich das Konto löschen." : "Als Admin zuerst die Admin-Rechte abgeben (Verwaltung → Admins), dann lässt sich das Konto löschen." }, cors);
          await env.DB.batch([
            env.DB.prepare("DELETE FROM fortschritt WHERE sub = ?").bind(nutzer.sub),
            env.DB.prepare("DELETE FROM einstellungen WHERE sub = ?").bind(nutzer.sub),
            env.DB.prepare("UPDATE forum_beitraege SET autor = NULL WHERE autor = ?").bind(nutzer.sub),
            env.DB.prepare("UPDATE forum_antworten SET autor = NULL WHERE autor = ?").bind(nutzer.sub),
            env.DB.prepare("DELETE FROM forum_stimmen WHERE sub = ?").bind(nutzer.sub),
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
        return antwort(200, { ok: true, daten, admin: !!nutzer.admin, haupt: !!nutzer.haupt, name: nutzer.pseudonym || null, eth: String(nutzer.sub).startsWith("eduid:"), ablauf }, cors);
      }
      if (pfad === "/notfall/anfordern" && req.method === "POST") {
        if (!nutzer) return antwort(401, { ok: false, fehler: "Zuerst anmelden." }, cors);
        const zeichen = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", z = crypto.getRandomValues(new Uint8Array(8));
        const code = [...z].map((b) => zeichen[b % zeichen.length]).join("").replace(/^(.{4})/, "$1-");
        await env.DB.batch([
          env.DB.prepare("DELETE FROM notfall WHERE sub = ? OR ablauf < ?").bind(nutzer.sub, Date.now()),
          env.DB.prepare("INSERT INTO notfall (hash, sub, ablauf) VALUES (?, ?, ?)").bind(await sha256(code), nutzer.sub, Date.now() + 30 * 6e4),
        ]);
        return antwort(200, { ok: true, code, ablauf: Date.now() + 30 * 6e4 }, cors);
      }
      if (pfad === "/notfall/bestaetigen" && req.method === "POST") {
        const t = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
        try { await githubPruefen(t); } catch (e) { return antwort(403, { ok: false, fehler: "GitHub-Nachweis ungültig: " + e.message }, cors); }
        const d = await req.json().catch(() => ({}));
        const code = String(d.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^(.{4})/, "$1-");
        const n = await env.DB.prepare("SELECT sub FROM notfall WHERE hash = ? AND ablauf > ?").bind(await sha256(code), Date.now()).first();
        if (!n) return antwort(404, { ok: false, fehler: "Code unbekannt oder abgelaufen. Auf der Verwaltungsseite einen neuen anfordern." }, cors);
        const st = [
          env.DB.prepare("DELETE FROM notfall WHERE hash = ?").bind(await sha256(code)),
          env.DB.prepare("UPDATE nutzer SET haupt = 0 WHERE sub != ?").bind(n.sub),
          env.DB.prepare("UPDATE nutzer SET admin = 1, haupt = 1, forum_ok = 1, notiz = COALESCE(notiz, 'Hauptadmin') WHERE sub = ?").bind(n.sub),
        ];
        if (d.alle_entfernen === true || d.alle_entfernen === "true") st.push(
          env.DB.prepare("UPDATE nutzer SET admin = 0, rolle = NULL WHERE sub != ? AND admin = 1").bind(n.sub),
          env.DB.prepare("UPDATE forum_beitraege SET rolle = NULL WHERE autor != ?").bind(n.sub),
          env.DB.prepare("UPDATE forum_antworten SET rolle = NULL WHERE autor != ?").bind(n.sub),
          env.DB.prepare("DELETE FROM einladungen"));
        await env.DB.batch(st);
        return antwort(200, { ok: true, alle_entfernt: st.length > 3 }, cors);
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
        const e = await env.DB.prepare("SELECT notiz, name, rolle FROM einladungen WHERE hash = ? AND ablauf > ?").bind(h, Date.now()).first();
        if (!e) return antwort(404, { ok: false, fehler: "Einladung ungültig oder abgelaufen" }, cors);
        await env.DB.batch([
          env.DB.prepare("UPDATE nutzer SET admin = 1, notiz = COALESCE(notiz, ?) WHERE sub = ?").bind(e.notiz, nutzer.sub),
          env.DB.prepare("DELETE FROM einladungen WHERE hash = ?").bind(h),
        ]);
        await adminNameSetzen(env, nutzer.sub, e.name, e.rolle);
        return antwort(200, { ok: true, admin: true }, cors);
      }
      if (pfad.startsWith("/admin/")) {
        if (!(await istAdmin(req, env))) return antwort(403, { ok: false }, cors);
        if (pfad === "/admin/statistik") {
          const tage = Math.min(400, Math.max(1, parseInt(new URL(req.url).searchParams.get("tage"), 10) || 30));
          return antwort(200, await statistik(env, tage), cors);
        }
        const fa = await forumAdmin(req, env, pfad, cors); if (fa) return fa;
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
          const r = await env.DB.prepare("SELECT sub, notiz, erstellt, zuletzt, pseudonym AS name, rolle, haupt FROM nutzer WHERE admin = 1 ORDER BY haupt DESC, erstellt").all();
          const offen = await env.DB.prepare("SELECT notiz, name, rolle, ablauf, erstellt FROM einladungen WHERE ablauf > ? ORDER BY erstellt DESC").bind(Date.now()).all();
          return antwort(200, { admins: r.results.map((a) => ({ ...a, ich: a.sub === nutzer?.sub })), einladungen: offen.results, schluessel: await schluesselOk(req) || !!nutzer?.haupt, haupt: !!nutzer?.haupt }, cors);
        }
        if (pfad === "/admin/einladung" && req.method === "POST") {
          const d = await req.json().catch(() => ({}));
          const code = zufall(12), jetzt = Date.now();
          if (d.name) { const [, fehler] = nameRegelwidrig(d.name, true); if (fehler) return antwort(422, { ok: false, fehler }, cors); }
          await env.DB.prepare("INSERT INTO einladungen (hash, notiz, ablauf, erstellt, name, rolle) VALUES (?, ?, ?, ?, ?, ?)").bind(await sha256(code), kurz(d.notiz, 60) || null, jetzt + 7 * 864e5, jetzt, kurz(d.name, 48) || null, kurz(d.rolle, 30) || null).run();
          return antwort(200, { ok: true, code, ablauf: jetzt + 7 * 864e5 }, cors);
        }
        // Admins können nur die eigenen Rechte abgeben. Andere entfernen geht nur mit dem
        // Verwaltungsschlüssel (Notfallzugang), der auch das letzte Konto entfernen darf.
        if (pfad === "/admin/entziehen" && req.method === "POST") {
          const d = await req.json().catch(() => ({}));
          const ziel = kurz(d.sub, 64), schluessel = await schluesselOk(req) || !!nutzer?.haupt;
          const zh = await env.DB.prepare("SELECT haupt FROM nutzer WHERE sub = ?").bind(ziel).first();
          if (zh?.haupt) return antwort(403, { ok: false, fehler: ziel === nutzer?.sub ? "Zuerst die Hauptadmin-Rolle an einen anderen Admin übertragen, dann lassen sich die eigenen Rechte abgeben." : "Dem Hauptadmin lassen sich die Rechte nicht entziehen. Er kann die Rolle selbst übertragen (oder über den Notfallzugang auf GitHub)." }, cors);
          if (ziel !== nutzer?.sub && !schluessel) return antwort(403, { ok: false, fehler: "Anderen Admins kann nur der Hauptadmin die Rechte entziehen." }, cors);
          const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM nutzer WHERE admin = 1").first();
          if ((n?.n || 0) <= 1 && !schluessel) return antwort(409, { ok: false, fehler: "Mindestens ein Admin muss bleiben" }, cors);
          await env.DB.batch([
      env.DB.prepare("UPDATE nutzer SET admin = 0 WHERE sub = ?").bind(ziel),
      env.DB.prepare("UPDATE forum_beitraege SET rolle = NULL WHERE autor = ?").bind(ziel),
      env.DB.prepare("UPDATE forum_antworten SET rolle = NULL WHERE autor = ?").bind(ziel),
    ]);
          await pseudonym(env, { sub: ziel }, true);
          return antwort(200, { ok: true }, cors);
        }
        // Hauptadmin-Rolle übertragen: nur der Hauptadmin selbst (oder der Verwaltungsschlüssel).
        // Es gibt danach immer genau einen Hauptadmin.
        if (pfad === "/admin/hauptuebertragen" && req.method === "POST") {
          const d = await req.json().catch(() => ({}));
          if (!nutzer?.haupt && !(await schluesselOk(req))) return antwort(403, { ok: false, fehler: "Nur der Hauptadmin kann die Rolle übertragen." }, cors);
          const ziel = kurz(d.sub, 64);
          const z = await env.DB.prepare("SELECT sub, haupt FROM nutzer WHERE sub = ? AND admin = 1").bind(ziel).first();
          if (!z) return antwort(404, { ok: false, fehler: "Admin nicht gefunden" }, cors);
          if (z.haupt) return antwort(200, { ok: true }, cors);
          await env.DB.batch([
            env.DB.prepare("UPDATE nutzer SET haupt = 1 WHERE sub = ? AND admin = 1").bind(z.sub),
            env.DB.prepare("UPDATE nutzer SET haupt = 0 WHERE sub != ?").bind(z.sub),
          ]);
          return antwort(200, { ok: true }, cors);
        }
        if (pfad === "/admin/forumname" && req.method === "POST") {
          const d = await req.json().catch(() => ({}));
          const zielSub = d.sub ? kurz(d.sub, 64) : nutzer?.sub;
          // Jeder Admin ändert den eigenen Namen und die Rolle; der Hauptadmin (oder Schlüssel) auch die der anderen
          const darf = (await schluesselOk(req)) || nutzer?.haupt || (nutzer?.admin && zielSub === nutzer.sub);
          if (!darf) return antwort(403, { ok: false, fehler: "Name und Rolle legt der Hauptadmin fest." }, cors);
          const z = await env.DB.prepare("SELECT sub FROM nutzer WHERE sub = ? AND admin = 1").bind(zielSub).first();
          if (!z) return antwort(404, { ok: false, fehler: "Admin nicht gefunden" }, cors);
          const fehler = await adminNameSetzen(env, z.sub, d.name, d.rolle);
          if (fehler) return antwort(422, { ok: false, fehler }, cors);
          return antwort(200, { ok: true }, cors);
        }
        if (pfad === "/admin/sperre") {
          if (req.method === "POST") {
            const d = await req.json().catch(() => ({}));
            const bereiche = [...new Set((Array.isArray(d.bereiche) ? d.bereiche : []).map(String))].filter((b) => SPERR_BEREICHE.includes(b));
            const von = nutzer?.admin ? (nutzer.pseudonym || "Admin") : "Verwaltungsschlüssel";
            await env.DB.prepare("INSERT INTO sperre (id, bereiche, text, zeit, von) VALUES (1, ?1, ?2, ?3, ?4) ON CONFLICT(id) DO UPDATE SET bereiche = ?1, text = ?2, zeit = ?3, von = ?4")
              .bind(JSON.stringify(bereiche), kurz(d.text, 300).replace(/[<>]/g, ""), Date.now(), kurz(von, 60)).run();
          }
          return antwort(200, { ok: true, ...(await sperreLesen(env)), moeglich: SPERR_BEREICHE }, cors);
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
