// Waagrechter Wurf von einem hohen Berg mit wachsender Geschwindigkeit: vom Wurf zur Umlaufbahn.
import { C, fmt, geruest, legende, Leinwand, Ansicht, Schleife, kreis, pfeil, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Vom Wurf zur Umlaufbahn",
    hinweis: "Erdradius 6371 km, Abwurf waagrecht aus 400 km Höhe, ohne Luft",
  });
  const GM = 3.986e14, RE = 6.371e6, h0 = 4.0e5;
  const p = { v0: 6.0 };
  const lw = new Leinwand(buehne, { verhaeltnis: 0.62, minHoehe: 320, maxHoehe: 500 });
  legende(buehne, [[C.ort, "Bahn"], [C.v, "Geschwindigkeit"], [C.F, "Gravitationskraft (zum Erdmittelpunkt)"]]);
  let s, spur, t, fertig;
  const bahnen = [];
  function reset() { s = [0, RE + h0, p.v0 * 1000, 0]; spur = [[s[0], s[1]]]; t = 0; fertig = false; schleife.start(); }
  steuer.regler({ label: "Abwurfgeschwindigkeit v<sub>0</sub>", min: 1, max: 11.5, step: 0.1, wert: p.v0, einheit: "km/s", onInput: (x) => { p.v0 = x; reset(); } });
  steuer.knoepfe([{ text: "Bahn behalten", onClick: () => { bahnen.push(spur.slice()); if (bahnen.length > 5) bahnen.shift(); } }, { text: "Bahnen löschen", onClick: () => { bahnen.length = 0; zeichnen(); } }]);
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([["vk", "Kreisbahn v<sub>K</sub> = √(GM/r)"], ["h", "Höhe"], ["v", "|v|"], ["t", "Flugzeit"]]);

  function acc(x, y) { const r = Math.hypot(x, y), f = -GM / (r * r * r); return [f * x, f * y]; }
  function schritt(dt) {
    if (fertig) return;
    const T = dt * 1200, n = 60, h = T / n; // 1 s Echtzeit = 20 min
    for (let i = 0; i < n; i++) {
      let [ax, ay] = acc(s[0], s[1]);
      s[2] += ax * h / 2; s[3] += ay * h / 2;
      s[0] += s[2] * h; s[1] += s[3] * h;
      [ax, ay] = acc(s[0], s[1]);
      s[2] += ax * h / 2; s[3] += ay * h / 2;
      t += h;
      const r = Math.hypot(s[0], s[1]);
      if (r < RE) { fertig = true; break; }
      if (r > 6 * RE) { fertig = true; break; }
    }
    spur.push([s[0], s[1]]);
    if (spur.length > 4000) spur.shift();
    if (t > 3.2e4) fertig = true;
  }
  function zeichnen() {
    const c = lw.ctx; lw.leeren();
    const A = new Ansicht(lw, { xmin: -2.6 * RE, xmax: 2.6 * RE, ymin: -1.6 * RE, ymax: 1.6 * RE, rand: 10 });
    kreis(c, A.X(0), A.Y(0), RE * A.sx, C.flaeche_2, C.text_3, 1);
    formelText(c, "Erde", A.X(0), A.Y(0), { farbe: C.text_3, ausrichtung: "center", groesse: 13 });
    // Berg/Turm
    c.strokeStyle = C.text_2; c.lineWidth = 2; c.beginPath(); c.moveTo(A.X(0), A.Y(RE)); c.lineTo(A.X(0), A.Y(RE + h0)); c.stroke();
    const linie = (pts, farbe, b, strich) => {
      c.save(); c.strokeStyle = farbe; c.lineWidth = b; if (strich) c.setLineDash(strich);
      c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(A.X(x), A.Y(y)) : c.moveTo(A.X(x), A.Y(y)))); c.stroke(); c.restore();
    };
    bahnen.forEach((b) => linie(b, C.text_3, 1.2, [4, 4]));
    linie(spur, C.ort, 2);
    const X = A.X(s[0]), Y = A.Y(s[1]), r = Math.hypot(s[0], s[1]);
    if (!fertig || r > RE) {
      const kv = A.sx * 250; // 1 m/s -> 250 m
      pfeil(c, X, Y, X + s[2] * kv, Y - s[3] * kv, C.v, 2);
      const gl = 28;
      pfeil(c, X, Y, X - s[0] / r * gl, Y + s[1] / r * gl, C.F, 2);
    }
    kreis(c, X, Y, 5, C.koerper, C.koerper_rand, 1.5);
    anz.vk(fmt(Math.sqrt(GM / (RE + h0)) / 1000, 2) + " km/s");
    anz.h(fmt(Math.max(0, r - RE) / 1000, 0) + " km");
    anz.v(fmt(Math.hypot(s[2], s[3]) / 1000, 2) + " km/s");
    anz.t(fmt(t / 60, 0) + " min");
  }
  lw.beiGroesse = zeichnen;
  reset();
}
