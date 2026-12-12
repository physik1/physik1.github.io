// Multiplikation komplexer Zahlen: Beträge multiplizieren, Winkel addieren.
import { C, fmt, geruest, legende, Leinwand, Ansicht, pfeil, kreis, formelText, ziehbar, beiFarbwechsel } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Multiplikation in der komplexen Ebene",
    hinweis: "z und w mit der Maus oder dem Finger ziehen",
  });
  const z = [1.2, 0.5], w = [0.6, 0.9];
  let zeigeKonj = false;
  const lw = new Leinwand(buehne, { verhaeltnis: 0.62, minHoehe: 300, maxHoehe: 460 });
  legende(buehne, [[C.ort, "z"], [C.v, "w"], [C.F, "z · w"], [C.text_3, "Einheitskreis"]]);
  steuer.schalter({ label: "Konjugierte z̄ zeigen", wert: false, onChange: (v) => { zeigeKonj = v; zeichnen(); } });
  steuer.knoepfe([
    { text: "w auf Einheitskreis", onClick: () => { const a = Math.atan2(w[1], w[0]); w[0] = Math.cos(a); w[1] = Math.sin(a); zeichnen(); } },
    { text: "w = i", onClick: () => { w[0] = 0; w[1] = 1; zeichnen(); } },
  ]);
  const anz = steuer.anzeige([["z", "z = |z| e<sup>iφ</sup>"], ["w", "w = |w| e<sup>iφ</sup>"], ["p", "z · w"], ["k", "kartesisch z · w"]]);
  let A;
  const pol = (q) => `${fmt(Math.hypot(...q), 3)} · e^(i·${fmt(Math.atan2(q[1], q[0]) * 180 / Math.PI, 1)}°)`;
  function zeichnen() {
    const c = lw.ctx; lw.leeren();
    A = new Ansicht(lw, { xmin: -2.6, xmax: 2.6, ymin: -1.9, ymax: 2.2, rand: 16 });
    c.strokeStyle = C.gitter; c.lineWidth = 1; c.beginPath();
    for (let k = -2; k <= 2; k++) { c.moveTo(A.X(k), A.Y(-1.9)); c.lineTo(A.X(k), A.Y(2.2)); }
    for (let k = -1; k <= 2; k++) { c.moveTo(A.X(-2.6), A.Y(k)); c.lineTo(A.X(2.6), A.Y(k)); }
    c.stroke();
    pfeil(c, A.X(-2.5), A.Y(0), A.X(2.5), A.Y(0), C.text_3, 1.2, 7);
    pfeil(c, A.X(0), A.Y(-1.8), A.X(0), A.Y(2.1), C.text_3, 1.2, 7);
    formelText(c, "Re", A.X(2.45), A.Y(0) + 14, { farbe: C.text_2, ausrichtung: "right", groesse: 13 });
    formelText(c, "Im", A.X(0) + 8, A.Y(2.05), { farbe: C.text_2, groesse: 13 });
    c.strokeStyle = C.text_3; c.setLineDash([3, 4]); c.beginPath(); c.arc(A.X(0), A.Y(0), A.X(1) - A.X(0), 0, 2 * Math.PI); c.stroke(); c.setLineDash([]);
    const p = [z[0] * w[0] - z[1] * w[1], z[0] * w[1] + z[1] * w[0]];
    // Winkelbögen
    const bog = (r, a0, a1, farbe) => { c.strokeStyle = farbe; c.lineWidth = 1.6; c.beginPath(); c.arc(A.X(0), A.Y(0), r, -a1, -a0, a1 < a0); c.stroke(); };
    const az = Math.atan2(z[1], z[0]), aw = Math.atan2(w[1], w[0]);
    bog(26, 0, az, C.ort); bog(36, az, az + aw, C.v);
    if (zeigeKonj) { pfeil(c, A.X(0), A.Y(0), A.X(z[0]), A.Y(-z[1]), C.text_3, 1.8); const bz = formelText(c, "z", A.X(z[0]) + 9, A.Y(-z[1]) + 8, { farbe: C.text_2, groesse: 15 }); c.strokeStyle = C.text_2; c.lineWidth = 1.2; c.beginPath(); c.moveTo(A.X(z[0]) + 9, A.Y(-z[1]) - 2); c.lineTo(A.X(z[0]) + 10 + bz, A.Y(-z[1]) - 2); c.stroke(); }
    pfeil(c, A.X(0), A.Y(0), A.X(p[0]), A.Y(p[1]), C.F, 2.6);
    pfeil(c, A.X(0), A.Y(0), A.X(z[0]), A.Y(z[1]), C.ort, 2.4);
    pfeil(c, A.X(0), A.Y(0), A.X(w[0]), A.Y(w[1]), C.v, 2.4);
    kreis(c, A.X(z[0]), A.Y(z[1]), 7, C.papier, C.ort, 2);
    kreis(c, A.X(w[0]), A.Y(w[1]), 7, C.papier, C.v, 2);
    formelText(c, "z", A.X(z[0]) + 11, A.Y(z[1]) - 8, { farbe: C.ort, groesse: 16 });
    formelText(c, "w", A.X(w[0]) + 11, A.Y(w[1]) - 8, { farbe: C.v, groesse: 16 });
    formelText(c, "zw", A.X(p[0]) + 8, A.Y(p[1]) - 10, { farbe: C.F, groesse: 16 });
    anz.z(pol(z)); anz.w(pol(w)); anz.p(pol(p));
    anz.k(`${fmt(p[0], 3)} ${p[1] < 0 ? "−" : "+"} ${fmt(Math.abs(p[1]), 3)} i`);
  }
  let greift = null;
  ziehbar(lw, {
    treffer: (x, y) => {
      const d = (q) => Math.hypot(x - A.X(q[0]), y - A.Y(q[1]));
      greift = d(z) < 22 ? z : d(w) < 22 ? w : null;
      return !!greift;
    },
    bewegen: (x, y) => {
      const q = A.inv(x, y);
      greift[0] = Math.max(-2.4, Math.min(2.4, Math.round(q[0] * 20) / 20));
      greift[1] = Math.max(-1.7, Math.min(2.0, Math.round(q[1] * 20) / 20));
      zeichnen();
    },
  });
  lw.beiGroesse = zeichnen;
  beiFarbwechsel(zeichnen);
  zeichnen();
}
