// Rüchardt-Versuch: Kugel im Flaschenhals als Kolben auf einem Gaspolster.
// Adiabatisch: ω0² = κ p0 A²/(m V0); isotherm wäre ω0² = p0 A²/(m V0). Schwache Dämpfung δ.
import { C, el, fmt, geruest, legende, Leinwand, Diagramm, Schleife, kreis, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Rüchardt-Versuch",
    hinweis: "Halsquerschnitt A = 2.0 cm², Luftdruck 1.013 bar, g = 9.81 m/s²; Auslenkung im Bild überhöht",
  });
  const A = 2.0e-4, pL = 1.013e5, g = 9.81, dmp = 0.06, x0 = 0.01;
  const p = { V0: 10, m: 17, kappa: 1.4 };
  let t = 0, verlauf = [];
  const zeile = el("div", { class: "zweispaltig" }); buehne.append(zeile);
  const li = el("div"), re = el("div"); zeile.append(li, re);
  const lwF = new Leinwand(li, { verhaeltnis: 0.9, minHoehe: 260, maxHoehe: 360 });
  const lwD = new Leinwand(re, { verhaeltnis: 0.9, minHoehe: 260, maxHoehe: 360 });
  legende(buehne, [[C.ort, "Auslenkung x(t), adiabatisch (wie gemessen)"], [C.text_3, "Vorhersage bei isothermer Annahme"]]);
  steuer.regler({ label: "Gasvolumen V<sub>0</sub>", min: 2, max: 20, step: 0.5, wert: p.V0, einheit: "L", onInput: (v) => { p.V0 = v; reset(); } });
  steuer.regler({ label: "Masse der Kugel m", min: 5, max: 50, step: 1, wert: p.m, einheit: "g", onInput: (v) => { p.m = v; reset(); } });
  steuer.segment({ label: "Gas in der Flasche", wert: 1.4, optionen: [[1.67, "Argon"], [1.4, "Luft"], [1.3, "CO₂"]], onChange: (v) => { p.kappa = v; reset(); } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([["p0", "Gleichgewichtsdruck p<sub>0</sub> = p<sub>L</sub> + mg/A"], ["D", "Luftfeder D = κp<sub>0</sub>A²/V<sub>0</sub>"], ["Ta", "Periode adiabatisch"], ["Ti", "Periode isotherm"], ["k", "κ aus der Periode"], ["f", "f = 2/(κ − 1)"]]);

  const p0 = () => pL + p.m * 1e-3 * g / A;
  const om = (k) => Math.sqrt(k * p0() * A * A / (p.m * 1e-3 * p.V0 * 1e-3));
  const xa = (tt) => x0 * Math.exp(-dmp * tt) * Math.cos(om(p.kappa) * tt);
  const xi = (tt) => x0 * Math.exp(-dmp * tt) * Math.cos(om(1) * tt);
  function reset() { t = 0; schleife.start(); zeichnen(); }
  function schritt(dt) { t += dt; if (t > 40) t = 0; }

  function zeichnen() {
    const x = xa(t);
    { const lw = lwF, c = lw.ctx; lw.leeren();
      const cx = lw.w / 2, R = Math.min(lw.w * 0.3, lw.h * 0.28), cy = lw.h - R - 20, hb = 10, hl = lw.h * 0.42;
      const rf = R * Math.cbrt(p.V0 / 20) * 1.15;
      const a = Math.asin(hb / rf), top = cy - rf * Math.cos(a);
      c.fillStyle = C.flaeche; c.beginPath(); c.arc(cx, cy, rf, 0, 2 * Math.PI); c.fill(); c.fillRect(cx - hb, top - hl, 2 * hb, hl + 2);
      c.strokeStyle = C.text_2; c.lineWidth = 2.5;
      c.beginPath(); c.arc(cx, cy, rf, -Math.PI / 2 + a, 3 * Math.PI / 2 - a); c.lineTo(cx - hb, top - hl); c.moveTo(cx + hb, top - hl); c.lineTo(cx + hb, top); c.stroke();
      const ruhe = top - hl * 0.45, s = hl * 0.35 / x0;
      kreis(c, cx, ruhe - x * s, hb - 1.5, C.koerper_rand);
      c.strokeStyle = C.text_3; c.setLineDash([3, 3]); c.lineWidth = 1; c.beginPath(); c.moveTo(cx + hb + 4, ruhe); c.lineTo(cx + hb + 40, ruhe); c.stroke(); c.setLineDash([]);
      formelText(c, "Ruhelage", cx + hb + 44, ruhe, { farbe: C.text_3, groesse: 12 });
      formelText(c, "V_0 = " + fmt(p.V0, 1) + " L", cx, cy, { ausrichtung: "center", groesse: 13 });
      const dp = -p.kappa * p0() / (p.V0 * 1e-3) * A * x;
      formelText(c, "p − p_0 = " + fmt(dp, 0) + " Pa", cx, cy + 20, { ausrichtung: "center", groesse: 12, farbe: dp > 0 ? C.F : C.ort });
    }
    { const lw = lwD; lw.leeren();
      const tE = 8;
      const d = new Diagramm(lw, { xmin: 0, xmax: tE, ymin: -12, ymax: 12, xlabel: "t / s", ylabel: "x / mm", rand: [16, 14, 40, 44] });
      d.achsen();
      d.funktion((tt) => xi(tt) * 1000, C.text_3, 1.6, 400, [5, 4]);
      d.funktion((tt) => (tt <= t ? xa(tt) * 1000 : NaN), C.ort, 2.4, 400);
      if (t <= tE) d.punkt(t, x * 1000, C.ort, 4.5);
    }
    const Ta = 2 * Math.PI / om(p.kappa), Ti = 2 * Math.PI / om(1);
    anz.p0(fmt(p0() / 1e5, 4) + " bar"); anz.D(fmt(p.kappa * p0() * A * A / (p.V0 * 1e-3), 2) + " N/m");
    anz.Ta(fmt(Ta, 3) + " s"); anz.Ti(fmt(Ti, 3) + " s");
    const k = 4 * Math.PI ** 2 * p.m * 1e-3 * p.V0 * 1e-3 / (p0() * A * A * Ta * Ta);
    anz.k(fmt(k, 3)); anz.f(fmt(2 / (k - 1), 1));
  }
  lwF.beiGroesse = lwD.beiGroesse = zeichnen;
  reset();
}
