// Cloudflare Worker: nimmt Rückmeldungen der Website entgegen und legt sie als
// Issue an: allgemeine Meldungen im Website-Repo, Meldungen zum Skript-PDF
// (ziel: "skript") im privaten Skript-Repo.
// Secrets im Worker: GITHUB_TOKEN (klassisch, public_repo, für das Website-Repo)
// und SKRIPT_TOKEN (klassisch, Scope repo, für das private Skript-Repo).

const ERLAUBT = ["https://physik1.github.io"];
const REPO = "physik1/physik1.github.io";
const SKRIPT_REPO = "physik1/Physik-Skript-HS26-Mitschrift";
const SKRIPT_LABEL = { Fehler: "fehler", Vorschlag: "vorschlag", Unklar: "question" };
const ARTEN = ["Fehler", "Unklar", "Vorschlag", "Lob"];

function antwort(status, daten, cors) {
  return new Response(JSON.stringify(daten), { status, headers: { ...cors, "Content-Type": "application/json" } });
}

// Keine Erwähnungen auslösen, kein Markdown-Einfluss auf den Rahmen
const entschaerfen = (t) => String(t || "").replace(/\r/g, "").replace(/@/g, "@​").trim();

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ERLAUBT.includes(origin) ? origin : ERLAUBT[0],
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin",
    };
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST" || !ERLAUBT.includes(origin)) return antwort(403, { ok: false }, cors);

    let d;
    try { d = await req.json(); } catch { return antwort(400, { ok: false, fehler: "Ungültige Anfrage" }, cors); }
    if (d.website) return antwort(200, { ok: true }, cors); // Honigtopf-Feld: Bots still verwerfen

    const art = ARTEN.includes(d.art) ? d.art : "Rückmeldung";
    const text = entschaerfen(d.text).slice(0, 4000);
    const seite = entschaerfen(d.seite).slice(0, 200);
    const abschnitt = entschaerfen(d.abschnitt).slice(0, 200);
    if (text.length < 5) return antwort(400, { ok: false, fehler: "Text zu kurz" }, cors);

    // Einfache Bremse: höchstens eine Meldung pro 20 s und Adresse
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
        `**Art:** ${art}`,
        `**Kapitel:** ${kapitel || "–"}`,
        `**Unterkapitel:** ${abschnitt || "–"}`,
        `**Seite im PDF:** ${pdfseite || "–"}`,
        `**Stelle:** ${stelle || "–"}`,
        `**PDF-Stand:** ${version || "–"}`,
        "",
        text.split("\n").map((z) => "> " + z).join("\n"),
        "",
        "---",
        "_Über das Rückmeldeformular zum Skript auf der Website gesendet._",
      ].join("\n");
      labels = SKRIPT_LABEL[art] ? [SKRIPT_LABEL[art]] : [];
    } else {
      titel = `${art}: ${abschnitt || seite || "Website"}`.slice(0, 120);
      koerper = [
        `**Art:** ${art}`,
        `**Seite:** ${seite || "–"}`,
        `**Abschnitt:** ${abschnitt || "–"}`,
        "",
        text.split("\n").map((z) => "> " + z).join("\n"),
        "",
        "---",
        "_Über das Rückmeldeformular der Website gesendet._",
      ].join("\n");
      labels = ["rückmeldung"];
    }

    const r = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Accept": "application/vnd.github+json",
        "User-Agent": "physik1-rueckmeldung",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title: titel, body: koerper, labels }),
    });
    if (!r.ok) {
      // GitHub-Status mitgeben (nie das Token): erleichtert die Fehlersuche
      let grund = ""; try { grund = (await r.json()).message || ""; } catch {}
      return antwort(502, { ok: false, fehler: "Weiterleitung fehlgeschlagen", github: r.status, grund: String(grund).slice(0, 120) }, cors);
    }
    return antwort(200, { ok: true }, cors);
  },
};
