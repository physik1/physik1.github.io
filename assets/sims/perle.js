// Perle auf rotierender Stange: r = r0 + u t, φ = ω t. Polarkoordinaten.
import { C, fmt, geruest, legende, Leinwand, Ansicht, Schleife, pfeil, kreis, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Perle auf einer rotierenden Stange",
    hinweis: "konstantes ṙ = u und konstantes ω",
  });
  const p = { w: 1.0, u: 0.15 };
  const lw = new Leinwand(buehne, { verhaeltnis: 0.62, minHoehe: 300, maxHoehe: 440 });
  legende(buehne, [[C.ort, "Bahn im Labor"], [C.v, "v und Komponenten ṙ r̂, rω φ̂"], [C.a, "a und Komponenten −rω² r̂, 2ṙω φ̂"]]);
  let t = 0, spur = [];
  const r0 = 0.08, RM = 1.25;
  function reset() { t = 0; spur = []; schleife.start(); zeichnen(); }
  steuer.regler({ label: "Winkelgeschwindigkeit ω", min: 0.2, max: 2.5, step: 0.05, wert: p.w, einheit: "s⁻¹", onInput: (v) => { p.w = v; reset(); } });
  steuer.regler({ label: "Radialgeschwindigkeit u", min: 0.02, max: 0.4, step: 0.01, wert: p.u, einheit: "m/s", onInput: (v) => { p.u = v; reset(); } });
  const schleife = new Schleife(root, (dt) => { t += dt; if (r0 + p.u * t > RM) reset(); }, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([["r", "r"], ["vt", "rω"], ["ar", "−rω² (radial)"], ["at", "2ṙω (tangential)"]]);
  function zeichnen() {
    const c = lw.ctx; lw.leeren();
    const A = new Ansicht(lw, { xmin: -1.4, xmax: 1.4, ymin: -1.4, ymax: 1.4, rand: 14 });
    const r = r0 + p.u * t, ph = p.w * t, s = A.sx;
    spur.push([r * Math.cos(ph), r * Math.sin(ph)]);
    anz.r(fmt(r, 2) + " m"); anz.vt(fmt(r * p.w, 2) + " m/s"); anz.ar(fmt(-r * p.w * p.w, 2) + " m/s²"); anz.at(fmt(2 * p.u * p.w, 2) + " m/s²");
    // Stange
    const ex = Math.cos(ph), ey = Math.sin(ph);
    c.strokeStyle = C.text_2; c.lineWidth = 3; c.lineCap = "round";
    c.beginPath(); c.moveTo(A.X(-0.15 * ex), A.Y(-0.15 * ey)); c.lineTo(A.X(RM * ex), A.Y(RM * ey)); c.stroke();
    kreis(c, A.X(0), A.Y(0), 5, C.text_2);
    c.strokeStyle = C.ort; c.lineWidth = 1.6; c.beginPath();
    spur.forEach(([a, b], i) => (i ? c.lineTo(A.X(a), A.Y(b)) : c.moveTo(A.X(a), A.Y(b)))); c.stroke();
    const X = A.X(r * ex), Y = A.Y(r * ey);
    const fx = -ey, fy = ex; // φ̂
    const kv = 0.9, ka = 0.6;
    c.globalAlpha = 0.55;
    pfeil(c, X, Y, X + p.u * ex * s * kv, Y - p.u * ey * s * kv, C.v, 1.4);
    pfeil(c, X, Y, X + r * p.w * fx * s * kv, Y - r * p.w * fy * s * kv, C.v, 1.4);
    pfeil(c, X, Y, X - r * p.w * p.w * ex * s * ka, Y + r * p.w * p.w * ey * s * ka, C.a, 1.4);
    pfeil(c, X, Y, X + 2 * p.u * p.w * fx * s * ka, Y - 2 * p.u * p.w * fy * s * ka, C.a, 1.4);
    c.globalAlpha = 1;
    const vx = p.u * ex + r * p.w * fx, vy = p.u * ey + r * p.w * fy;
    const ax = -r * p.w * p.w * ex + 2 * p.u * p.w * fx, ay = -r * p.w * p.w * ey + 2 * p.u * p.w * fy;
    pfeil(c, X, Y, X + vx * s * kv, Y - vy * s * kv, C.v, 2.4);
    pfeil(c, X, Y, X + ax * s * ka, Y - ay * s * ka, C.a, 2.4);
    kreis(c, X, Y, 6.5, C.koerper, C.koerper_rand, 1.5);
    formelText(c, "Pfeile: v ×0.9 s, a ×0.6 s²", A.X(-1.38), lw.h - 14, { farbe: C.text_3, groesse: 11 });
  }
  lw.beiGroesse = zeichnen;
  reset();
}
