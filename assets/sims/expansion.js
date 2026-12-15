// Freie Expansion: N Teilchen in der linken Hälfte eines isolierten Behälters,
// Trennwand entfernen. Rechts der Anteil N_links/N über der Zeit mit dem
// Schwankungsband ±1/(2√N). Anzeige: Wahrscheinlichkeit 2^(−N), ΔS = N k_B ln 2.
import { C, el, fmt, geruest, legende, Leinwand, Diagramm, Schleife, kreis, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Freie Expansion und Entropie",
    hinweis: "Ideales Gas: Teilchen ohne Wechselwirkung, elastische Wandstösse; Bewegung im Bild stark verlangsamt",
  });
  const p = { N: 40 };
  let teilchen = [], offen = false, t = 0, verlauf = [];
  const zeile = el("div", { class: "zweispaltig" }); buehne.append(zeile);
  const li = el("div"), re = el("div"); zeile.append(li, re);
  const lwB = new Leinwand(li, { verhaeltnis: 0.62, minHoehe: 220, maxHoehe: 340 });
  const lwD = new Leinwand(re, { verhaeltnis: 0.62, minHoehe: 220, maxHoehe: 340 });
  legende(buehne, [[C.ort, "Anteil der Teilchen in der linken Hälfte"], [C.text_3, "Gleichverteilung 1/2 und typische Schwankung ±1/(2√N)"]]);
  steuer.regler({ label: "Teilchenzahl N", min: 2, max: 400, step: 1, wert: p.N, onInput: (v) => { p.N = Math.round(v); reset(); } });
  const [knopf] = steuer.knoepfe([{ text: "Trennwand entfernen", primaer: true, onClick: () => { offen = !offen; knopf.textContent = offen ? "Trennwand einsetzen" : "Trennwand entfernen"; } }]);
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([
    ["nl", "Teilchen links / rechts"],
    ["P", "Wahrscheinlichkeit, alle links zu finden: 2<sup>−N</sup>"],
    ["S", "Entropiezunahme ΔS/k<sub>B</sub> = N ln 2"],
    ["max", "seit dem Öffnen grösster Anteil links"],
  ]);
  let maxLinks = 0;

  function reset() {
    teilchen = [];
    for (let i = 0; i < p.N; i++) {
      const a = Math.random() * 2 * Math.PI, v = 0.18 + 0.12 * Math.random();
      teilchen.push({ x: 0.02 + 0.46 * Math.random(), y: 0.03 + 0.94 * Math.random(), vx: v * Math.cos(a), vy: v * Math.sin(a) });
    }
    offen = false; t = 0; verlauf = []; maxLinks = 0;
    knopf.textContent = "Trennwand entfernen";
    schleife.start(); zeichnen();
  }

  function schritt(dt) {
    t += dt;
    for (const q of teilchen) {
      q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.y < 0) { q.y = -q.y; q.vy = -q.vy; }
      if (q.y > 1) { q.y = 2 - q.y; q.vy = -q.vy; }
      if (q.x < 0) { q.x = -q.x; q.vx = -q.vx; }
      if (q.x > 1) { q.x = 2 - q.x; q.vx = -q.vx; }
      if (!offen) {
        // Trennwand bei x = 1/2: Teilchen bleiben auf ihrer Seite
        if (q.x > 0.5 && q.x - q.vx * dt <= 0.5) { q.x = 1 - q.x; q.vx = -q.vx; }
        else if (q.x < 0.5 && q.x - q.vx * dt >= 0.5) { q.x = 1 - q.x; q.vx = -q.vx; }
      }
    }
    const nl = teilchen.filter((q) => q.x < 0.5).length / p.N;
    verlauf.push([t, nl]);
    if (offen) maxLinks = Math.max(maxLinks, nl);
    while (verlauf.length && verlauf[0][0] < t - 30) verlauf.shift();
  }

  function zeichnen() {
    const nl = teilchen.filter((q) => q.x < 0.5).length;
    { const lw = lwB, c = lw.ctx; lw.leeren();
      const r0 = 14, bx = r0, by = r0, bw = lw.w - 2 * r0, bh = lw.h - 2 * r0 - 22;
      c.fillStyle = C.flaeche; c.fillRect(bx, by, bw, bh);
      c.strokeStyle = C.text_2; c.lineWidth = 4; c.strokeRect(bx, by, bw, bh);
      if (!offen) { c.fillStyle = C.text_2; c.fillRect(bx + bw / 2 - 2.5, by, 5, bh); }
      else { c.strokeStyle = C.text_3; c.lineWidth = 1; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(bx + bw / 2, by); c.lineTo(bx + bw / 2, by + bh); c.stroke(); c.setLineDash([]); }
      const r = p.N > 150 ? 2.6 : p.N > 60 ? 3.4 : 4.4;
      for (const q of teilchen) kreis(c, bx + q.x * bw, by + (1 - q.y) * bh, r, C.ort);
      formelText(c, "links: " + nl, bx + bw * 0.25, by + bh + 14, { ausrichtung: "center", groesse: 12.5, farbe: C.text_2 });
      formelText(c, "rechts: " + (p.N - nl), bx + bw * 0.75, by + bh + 14, { ausrichtung: "center", groesse: 12.5, farbe: C.text_2 });
    }
    { const lw = lwD; lw.leeren();
      const t0 = Math.max(0, t - 30);
      const d = new Diagramm(lw, { xmin: t0, xmax: t0 + 30, ymin: 0, ymax: 1, xlabel: "t / s", ylabel: "N_links / N", rand: [16, 14, 40, 50] });
      d.achsen();
      const s = 0.5 / Math.sqrt(p.N);
      d.funktion(() => 0.5, C.text_3, 1.4, 2, [5, 4]);
      d.funktion(() => 0.5 + s, C.text_3, 1, 2, [2, 4]);
      d.funktion(() => 0.5 - s, C.text_3, 1, 2, [2, 4]);
      if (verlauf.length > 1) d.kurve(verlauf.map((v) => v[0]), verlauf.map((v) => v[1]), C.ort, 2.2);
    }
    anz.nl(nl + " / " + (p.N - nl));
    const log10P = -p.N * Math.log10(2);
    anz.P(log10P > -4 ? fmt(Math.pow(10, log10P), 4) : "10^" + fmt(log10P, 1));
    anz.S(fmt(p.N * Math.LN2, 2));
    anz.max(offen ? fmt(maxLinks, 3) : "–");
  }
  lwB.beiGroesse = lwD.beiGroesse = zeichnen;
  reset();
}
