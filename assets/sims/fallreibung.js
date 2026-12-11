// Fall mit Reibung: laminar (F_R = k v) oder turbulent (F_R = c v²). Grenzgeschwindigkeit.
import { C, fmt, geruest, legende, Leinwand, Diagramm, Schleife, kreis, formelText, pfeil } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Fall mit Reibung",
    hinweis: "g = 9.81 m/s²; gestrichelt: freier Fall",
  });
  const g = 9.81, TM = 6;
  const p = { art: "lam", m: 1, k: 1.5 };
  const lw = new Leinwand(buehne, { verhaeltnis: 0.5, minHoehe: 280, maxHoehe: 400 });
  legende(buehne, [[C.v, "v(t)"], [C.text_3, "Grenzgeschwindigkeit v<sub>∞</sub>"], [C.F, "Gewichtskraft"], [C.dreh, "Reibungskraft"]]);
  let t = 0;
  steuer.segment({ label: "Reibungsgesetz", optionen: [["lam", "laminar F<sub>R</sub> = kv"], ["turb", "turbulent F<sub>R</sub> = cv²"]], wert: "lam",
    onChange: (w) => { p.art = w; rK.wert = w === "lam" ? 1.5 : 0.3; p.k = rK.wert; t = 0; zeichnen(); } });
  steuer.regler({ label: "Masse m", min: 0.2, max: 3, step: 0.1, wert: p.m, einheit: "kg", onInput: (x) => { p.m = x; t = 0; zeichnen(); } });
  const rK = steuer.regler({ label: "Reibungskoeffizient k bzw. c", min: 0.05, max: 3, step: 0.05, wert: p.k, anzeige: (x) => fmt(x, 2) + (p.art === "lam" ? " kg/s" : " kg/m"), onInput: (x) => { p.k = x; t = 0; zeichnen(); } });
  const schleife = new Schleife(root, (dt) => { t += dt; if (t > TM) t = 0; }, zeichnen);
  steuer.laufKnoepfe(schleife, () => { t = 0; zeichnen(); });
  const anz = steuer.anzeige([["vinf", "v<sub>∞</sub>"], ["tau", "Zeitskala τ"], ["v", "v(t)"], ["anteil", "F<sub>R</sub>/mg"]]);

  // analytische Lösungen
  const vinf = () => p.art === "lam" ? p.m * g / p.k : Math.sqrt(p.m * g / p.k);
  const tau = () => p.art === "lam" ? p.m / p.k : vinf() / g;
  const vt = (tt) => p.art === "lam" ? vinf() * (1 - Math.exp(-tt / tau())) : vinf() * Math.tanh(tt / tau());

  function zeichnen() {
    const c = lw.ctx; lw.leeren();
    const vi = vinf(), ta = tau(), v = vt(t);
    const vmax = Math.max(10, Math.min(60, vi * 1.25));
    const links = Math.min(150, lw.w * 0.22);
    const d = new Diagramm(lw, { xmin: 0, xmax: TM, ymin: 0, ymax: vmax, xlabel: "t / s", ylabel: "v / (m/s)", rand: [16, 16, 38, links + 46] });
    d.achsen();
    d.funktion((x) => g * x, C.text_3, 1.2, 50, [5, 5]);
    if (vi < vmax) { d.funktion(() => vi, C.text_3, 1, 2, [2, 4]); formelText(c, "v_∞", d.x1 - 4, d.Y(vi) - 10, { farbe: C.text_2, ausrichtung: "right", groesse: 13 }); }
    // Tangente im Ursprung bis τ (Steigung g)
    c.save(); c.strokeStyle = C.a; c.lineWidth = 1; c.setLineDash([3, 3]);
    c.beginPath(); c.moveTo(d.X(0), d.Y(0)); c.lineTo(d.X(ta), d.Y(g * ta)); c.lineTo(d.X(ta), d.Y(0)); c.stroke(); c.restore();
    formelText(c, "τ", d.X(ta), d.y0 - 10, { farbe: C.a, ausrichtung: "center", groesse: 13 });
    const xs = [], ys = [];
    for (let i = 0; i <= 200; i++) { const tt = t * i / 200; xs.push(tt); ys.push(vt(tt)); }
    d.kurve(xs, ys, C.v, 2.4);
    d.punkt(t, v, C.v, 4.5);
    // Körper mit Kräften links
    const kx = links / 2 + 10, ky = lw.h * 0.42, sk = Math.min(9, 110 / (p.m * g));
    const FR = p.art === "lam" ? p.k * v : p.k * v * v;
    pfeil(c, kx, ky + 14, kx, ky + 14 + p.m * g * sk, C.F, 2.4);
    if (FR * sk > 2) pfeil(c, kx, ky - 14, kx, ky - 14 - FR * sk, C.dreh, 2.4);
    kreis(c, kx, ky, 13, C.koerper, C.koerper_rand, 1.5);
    formelText(c, "mg", kx + 10, ky + 14 + p.m * g * sk - 6, { farbe: C.F, groesse: 13 });
    formelText(c, "F_R", kx + 10, ky - 14 - FR * sk + 6, { farbe: C.dreh, groesse: 13 });
    anz.vinf(fmt(vi, 2) + " m/s"); anz.tau(fmt(ta, 2) + " s"); anz.v(fmt(v, 2) + " m/s"); anz.anteil(fmt(FR / (p.m * g), 2));
  }
  lw.beiGroesse = zeichnen;
  zeichnen();
}
