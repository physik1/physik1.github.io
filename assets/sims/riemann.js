// Riemann-Summe: Rechtecke mit Stützstelle links, Mitte oder rechts, Fehler gegen das exakte Integral.
import { C, fmt, geruest, legende, Leinwand, Diagramm, beiFarbwechsel } from "../sim.js";

const FUNKTIONEN = {
  sin: { name: "sin x", f: Math.sin, a: 0, b: Math.PI, F: (x) => -Math.cos(x), ymin: 0, ymax: 1.15 },
  para: { name: "x²", f: (x) => x * x, a: 0, b: 2, F: (x) => x ** 3 / 3, ymin: 0, ymax: 4.3 },
  exp: { name: "e<sup>−x</sup>", f: (x) => Math.exp(-x), a: 0, b: 3, F: (x) => -Math.exp(-x), ymin: 0, ymax: 1.1 },
};

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Integral als Grenzwert von Rechtecksummen",
    hinweis: "sin x auf [0, π], x² auf [0, 2], e^(−x) auf [0, 3]",
  });
  const p = { fn: "sin", n: 6, lage: "mitte" };
  const lw = new Leinwand(buehne, { verhaeltnis: 0.5, minHoehe: 260, maxHoehe: 400 });
  legende(buehne, [[C.ort, "f(x)"], [C.flaeche_2, "Rechtecke f(x<sub>k</sub>) Δx"], [C.a, "Stützstellen x<sub>k</sub>"]]);
  steuer.segment({ label: "Funktion", optionen: Object.entries(FUNKTIONEN).map(([k, v]) => [k, v.name]), wert: p.fn, onChange: (k) => { p.fn = k; zeichnen(); } });
  steuer.regler({ label: "Zahl der Streifen n", min: 1, max: 60, step: 1, wert: p.n, onInput: (v) => { p.n = v; zeichnen(); } });
  steuer.segment({ label: "Stützstelle", optionen: [["links", "links"], ["mitte", "Mitte"], ["rechts", "rechts"]], wert: p.lage, onChange: (k) => { p.lage = k; zeichnen(); } });
  const anz = steuer.anzeige([["s", "Summe Σ f(x<sub>k</sub>) Δx"], ["i", "exaktes Integral F(b) − F(a)"], ["e", "relativer Fehler"]]);

  function zeichnen() {
    const F = FUNKTIONEN[p.fn], c = lw.ctx; lw.leeren();
    const d = new Diagramm(lw, { xmin: F.a - 0.05 * (F.b - F.a), xmax: F.b + 0.05 * (F.b - F.a), ymin: F.ymin, ymax: F.ymax, xlabel: "x", ylabel: "f(x)" });
    d.achsen();
    const dx = (F.b - F.a) / p.n, versatz = { links: 0, mitte: 0.5, rechts: 1 }[p.lage];
    let summe = 0;
    for (let k = 0; k < p.n; k++) {
      const xk = F.a + (k + versatz) * dx, y = F.f(xk);
      summe += y * dx;
      const x0 = d.X(F.a + k * dx), x1 = d.X(F.a + (k + 1) * dx);
      c.fillStyle = C.flaeche_2; c.fillRect(x0, d.Y(y), x1 - x0, d.Y(0) - d.Y(y));
      c.strokeStyle = C.linie_2; c.lineWidth = 1; c.strokeRect(x0 + .5, d.Y(y) + .5, x1 - x0, d.Y(0) - d.Y(y));
      if (p.n <= 30) d.punkt(xk, y, C.a, 3);
    }
    d.funktion((x) => (x >= F.a - 1e-9 && x <= F.b + 1e-9 ? F.f(x) : NaN), C.ort, 2.4);
    const exakt = F.F(F.b) - F.F(F.a);
    anz.s(fmt(summe, 5)); anz.i(fmt(exakt, 5));
    anz.e(fmt(Math.abs(summe - exakt) / exakt * 100, 3) + " %");
  }
  lw.beiGroesse = zeichnen;
  beiFarbwechsel(zeichnen);
  zeichnen();
}
