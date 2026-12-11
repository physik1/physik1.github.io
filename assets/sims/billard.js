// Nicht zentraler elastischer Stoss zweier glatter Kugeln; Kugel 2 ruht anfangs.
// Der Impulsübertrag erfolgt längs der Verbindungslinie der Mittelpunkte im Berührmoment.
import { C, fmt, geruest, legende, Leinwand, Ansicht, Schleife, kreis, pfeil, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Schiefer elastischer Stoss",
    hinweis: "Radius beider Kugeln 0.5; Kugel 2 ruht anfangs",
  });
  const R = 0.5;
  const p = { b: 0.5, m2: 1, e: 1 };
  const lw = new Leinwand(buehne, { verhaeltnis: 0.5, minHoehe: 280, maxHoehe: 400 });
  legende(buehne, [[C.ort, "Kugel 1"], [C.dreh, "Kugel 2"], [C.v, "Geschwindigkeiten nach dem Stoss"], [C.text_3, "Schwerpunkt"]]);
  let k1, k2, gestossen, spur1, spur2, spurS, nach;
  function reset() {
    k1 = { x: -4, y: p.b, vx: 2, vy: 0 }; k2 = { x: 0, y: 0, vx: 0, vy: 0 };
    gestossen = false; spur1 = []; spur2 = []; spurS = []; nach = null; schleife.start();
  }
  steuer.regler({ label: "Stossparameter b", min: 0, max: 0.98, step: 0.01, wert: p.b, einheit: "", anzeige: (x) => fmt(x, 2) + " · 2R", onInput: (x) => { p.b = x * 2 * R; reset(); } });
  steuer.regler({ label: "Massenverhältnis m<sub>2</sub>/m<sub>1</sub>", min: 0.25, max: 4, step: 0.05, wert: p.m2, onInput: (x) => { p.m2 = x; reset(); } });
  steuer.regler({ label: "Stosszahl e", min: 0, max: 1, step: 0.05, wert: p.e, onInput: (x) => { p.e = x; reset(); } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([["w", "Winkel zwischen v<sub>1</sub>′ und v<sub>2</sub>′"], ["p", "Impuls nachher (vorher 2, 0)"], ["T", "T nachher / T vorher"]]);

  function schritt(dt) {
    const n = 10, h = dt / n;
    for (let i = 0; i < n; i++) {
      k1.x += k1.vx * h; k1.y += k1.vy * h; k2.x += k2.vx * h; k2.y += k2.vy * h;
      if (!gestossen) {
        const dx = k2.x - k1.x, dy = k2.y - k1.y, d = Math.hypot(dx, dy);
        if (d <= 2 * R) {
          const nx = dx / d, ny = dy / d, m1 = 1, m2 = p.m2;
          const vrel = (k1.vx - k2.vx) * nx + (k1.vy - k2.vy) * ny;
          const J = (1 + p.e) * vrel * m1 * m2 / (m1 + m2);
          k1.vx -= J / m1 * nx; k1.vy -= J / m1 * ny; k2.vx += J / m2 * nx; k2.vy += J / m2 * ny;
          gestossen = true;
          nach = { v1: [k1.vx, k1.vy], v2: [k2.vx, k2.vy] };
        }
      }
    }
    spur1.push([k1.x, k1.y]); spur2.push([k2.x, k2.y]);
    const M = 1 + p.m2; spurS.push([(k1.x + p.m2 * k2.x) / M, (k1.y + p.m2 * k2.y) / M]);
    if (Math.max(Math.abs(k1.x), Math.abs(k2.x), Math.abs(k1.y) * 1.8, Math.abs(k2.y) * 1.8) > 6.5) schleife.stop();
  }
  function zeichnen() {
    const c = lw.ctx; lw.leeren();
    const A = new Ansicht(lw, { xmin: -4.8, xmax: 6.2, ymin: -2.9, ymax: 2.9, rand: 10 });
    const linie = (pts, farbe, strich) => { c.save(); c.strokeStyle = farbe; c.lineWidth = 1.4; if (strich) c.setLineDash(strich); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(A.X(x), A.Y(y)) : c.moveTo(A.X(x), A.Y(y)))); c.stroke(); c.restore(); };
    linie(spur1, C.ort); linie(spur2, C.dreh); linie(spurS, C.text_3, [3, 4]);
    const kugel = (k, farbe, m) => { kreis(c, A.X(k.x), A.Y(k.y), R * A.sx, C.koerper, farbe, 2); };
    kugel(k1, C.ort, 1); kugel(k2, C.dreh, p.m2);
    const M = 1 + p.m2; const Sx = (k1.x + p.m2 * k2.x) / M, Sy = (k1.y + p.m2 * k2.y) / M;
    kreis(c, A.X(Sx), A.Y(Sy), 3.5, C.text_3);
    if (nach) {
      const kv = 0.9 * A.sx;
      pfeil(c, A.X(k1.x), A.Y(k1.y), A.X(k1.x + nach.v1[0] * kv / A.sx), A.Y(k1.y + nach.v1[1] * kv / A.sx), C.v, 2);
      pfeil(c, A.X(k2.x), A.Y(k2.y), A.X(k2.x + nach.v2[0] * kv / A.sx), A.Y(k2.y + nach.v2[1] * kv / A.sx), C.v, 2);
      const [a1, b1] = nach.v1, [a2, b2] = nach.v2, n1 = Math.hypot(a1, b1), n2 = Math.hypot(a2, b2);
      anz.w(n1 > 1e-3 && n2 > 1e-3 ? fmt(Math.acos((a1 * a2 + b1 * b2) / (n1 * n2)) * 180 / Math.PI, 1) + "°" : "–");
      const px = a1 + p.m2 * a2, py = b1 + p.m2 * b2;
      anz.p("(" + fmt(px, 2) + ", " + fmt(py, 2) + ")");
      anz.T(fmt((n1 * n1 + p.m2 * n2 * n2) / 4, 3));
    } else { anz.w("–"); anz.p("–"); anz.T("–"); }
  }
  lw.beiGroesse = zeichnen;
  reset();
}
