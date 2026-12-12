// Taylorpolynome verschiedener Funktionen um einen wählbaren Entwicklungspunkt.
import { C, fmt, geruest, legende, Leinwand, Diagramm, beiFarbwechsel } from "../sim.js";

// Ableitungen k-ter Ordnung an der Stelle x0
const FUNKTIONEN = {
  sin: { name: "sin x", f: Math.sin, abl: (k, x) => Math.sin(x + k * Math.PI / 2), xmin: -7, xmax: 7, ymin: -2.2, ymax: 2.2 },
  exp: { name: "e^x", f: Math.exp, abl: (k, x) => Math.exp(x), xmin: -4, xmax: 3, ymin: -1, ymax: 8 },
  ln: { name: "ln(1+x)", f: (x) => (x > -1 ? Math.log(1 + x) : NaN),
    abl: (k, x) => (k === 0 ? Math.log(1 + x) : ((k % 2 ? 1 : -1) * fak(k - 1)) / (1 + x) ** k), xmin: -1, xmax: 3, ymin: -3, ymax: 2.5 },
  wurzel: { name: "√(1+x)", f: (x) => (x >= -1 ? Math.sqrt(1 + x) : NaN),
    abl: (k, x) => { let c = 1; for (let j = 0; j < k; j++) c *= 0.5 - j; return c * (1 + x) ** (0.5 - k); }, xmin: -1, xmax: 4, ymin: -0.5, ymax: 3 },
};
function fak(n) { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Taylorpolynome",
    hinweis: "Grad und Entwicklungspunkt wählen",
  });
  const p = { fn: "sin", n: 3, x0: 0, xt: 1 };
  const lw = new Leinwand(buehne, { verhaeltnis: 0.52, minHoehe: 260, maxHoehe: 420 });
  legende(buehne, [[C.ort, "Funktion"], [C.a, "Taylorpolynom vom Grad n"], [C.text_2, "Entwicklungspunkt x₀"]]);
  let rx0;
  steuer.segment({ label: "Funktion", optionen: Object.entries(FUNKTIONEN).map(([k, v]) => [k, v.name]), wert: p.fn,
    onChange: (k) => { p.fn = k; p.x0 = 0; rx0.wert = 0; zeichnen(); } });
  steuer.regler({ label: "Grad n", min: 0, max: 15, step: 1, wert: p.n, onInput: (v) => { p.n = v; zeichnen(); } });
  rx0 = steuer.regler({ label: "Entwicklungspunkt x₀", min: -0.9, max: 2, step: 0.1, wert: p.x0, onInput: (v) => { p.x0 = v; zeichnen(); } });
  steuer.regler({ label: "Prüfstelle x", min: -0.9, max: 3, step: 0.05, wert: p.xt, onInput: (v) => { p.xt = v; zeichnen(); } });
  const anz = steuer.anzeige([["f", "f(x) an der Prüfstelle"], ["p", "Polynom an der Prüfstelle"], ["e", "Fehler"], ["t", "nächster Term"]]);

  function poly(F, x) {
    let s = 0, pot = 1;
    for (let k = 0; k <= p.n; k++) { s += F.abl(k, p.x0) / fak(k) * pot; pot *= x - p.x0; }
    return s;
  }
  function zeichnen() {
    const F = FUNKTIONEN[p.fn], c = lw.ctx; lw.leeren();
    const d = new Diagramm(lw, { xmin: F.xmin, xmax: F.xmax, ymin: F.ymin, ymax: F.ymax, xlabel: "x", ylabel: "y" });
    d.achsen();
    d.funktion(F.f, C.ort, 2.6, 500);
    d.funktion((x) => poly(F, x), C.a, 2.2, 500, [7, 4]);
    c.save(); c.strokeStyle = C.text_3; c.setLineDash([3, 4]); c.beginPath();
    c.moveTo(d.X(p.x0), d.y0); c.lineTo(d.X(p.x0), d.y1); c.stroke(); c.restore();
    d.punkt(p.x0, F.f(p.x0), C.text, 5);
    const fx = F.f(p.xt), px = poly(F, p.xt);
    if (isFinite(fx)) { d.punkt(p.xt, fx, C.ort, 4.5); }
    if (isFinite(px) && px > F.ymin && px < F.ymax) d.punkt(p.xt, px, C.a, 4.5);
    const naechst = F.abl(p.n + 1, p.x0) / fak(p.n + 1) * (p.xt - p.x0) ** (p.n + 1);
    anz.f(isFinite(fx) ? fmt(fx, 5) : "nicht definiert");
    anz.p(fmt(px, 5));
    anz.e(isFinite(fx) ? fmt(Math.abs(px - fx), 3) : "–");
    anz.t(isFinite(naechst) ? (Math.abs(naechst) < 1e-12 ? "0" : fmt(naechst, 3)) : "–");
  }
  lw.beiGroesse = zeichnen;
  beiFarbwechsel(zeichnen);
  zeichnen();
}
