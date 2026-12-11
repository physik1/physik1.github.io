// Cloudflare Worker: nimmt Rückmeldungen der Website entgegen und legt sie als
// Issue im Website-Repo an. Der GitHub-Token liegt nur als Secret GITHUB_TOKEN im
// Worker (Fine-grained Token, nur Issues: Read and write für dieses Repo).

const ERLAUBT = ["https://physik1.github.io"];
const REPO = "physik1/physik1.github.io";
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

    const titel = `${art}: ${abschnitt || seite || "Website"}`.slice(0, 120);
    const koerper = [
      `**Art:** ${art}`,
      `**Seite:** ${seite || "–"}`,
      `**Abschnitt:** ${abschnitt || "–"}`,
      "",
      text.split("\n").map((z) => "> " + z).join("\n"),
      "",
      "---",
      "_Über das Rückmeldeformular der Website gesendet._",
    ].join("\n");

    const r = await fetch(`https://api.github.com/repos/${REPO}/issues`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
        "Accept": "application/vnd.github+json",
        "User-Agent": "physik1-rueckmeldung",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title: titel, body: koerper, labels: ["rückmeldung"] }),
    });
    if (!r.ok) {
      // GitHub-Status mitgeben (nie das Token): erleichtert die Fehlersuche
      let grund = ""; try { grund = (await r.json()).message || ""; } catch {}
      return antwort(502, { ok: false, fehler: "Weiterleitung fehlgeschlagen", github: r.status, grund: String(grund).slice(0, 120) }, cors);
    }
    return antwort(200, { ok: true }, cors);
  },
};
