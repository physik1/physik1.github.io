// Körper auf einer Führungsbahn: Energieerhaltung und Umwandlung in Wärme bei Reibung.
// Bewegung längs der Bogenlänge s:  s'' = −g dy/ds − (b/m) s'
import { C, fmt, geruest, legende, Leinwand, Ansicht, Schleife, kreis, energieBalken, formelText, pfeil } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Energie auf einer Bahn",
    hinweis: "m = 1 kg, g = 9.81 m/s²; Nullpunkt von U am Boden",
  });
  const g = 9.81;
  const p = { form: "huegel", h0: 4, reibung: 0 };
  const lw = new Leinwand(buehne, { verhaeltnis: 0.5, minHoehe: 300, maxHoehe: 420 });
  legende(buehne, [[C.v, "kinetische Energie T"], [C.ort, "potentielle Energie U"], [C.F, "Wärme (Reibungsarbeit)"], [C.text_3, "Gesamtenergie"]]);
  const wand = (x) => 6.6 * Math.exp(-((x + 6) ** 2) / 1.5) + 6.6 * Math.exp(-((x - 6) ** 2) / 1.5);
  const formen = {
    huegel: (x) => wand(x) + 2.8 * Math.exp(-(x * x) / 1.3) + 1.4 * Math.exp(-((x - 3.2) ** 2) / 0.8),
    tal: (x) => 0.18 * x * x,
    stufe: (x) => wand(x) + 1.5 * (1 + Math.tanh(1.5 * x)),
  };
  let pts = [], s = 0, v = 0, Q = 0, spur = [];
  function aufbauen() {
    const f = formen[p.form]; pts = []; let S = 0;
    for (let i = 0; i <= 1200; i++) {
      const x = -6 + 12 * i / 1200, y = f(x);
      if (i) S += Math.hypot(x - pts[i - 1].x, y - pts[i - 1].y);
      pts.push({ x, y, s: S });
    }
  }
  function ort(ss) {
    let lo = 0, hi = pts.length - 1;
    ss = Math.max(0, Math.min(pts[hi].s, ss));
    while (hi - lo > 1) { const m = (lo + hi) >> 1; (pts[m].s < ss ? lo = m : hi = m); }
    const a = pts[lo], b = pts[hi], t = (ss - a.s) / ((b.s - a.s) || 1);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dyds: (b.y - a.y) / ((b.s - a.s) || 1), dxds: (b.x - a.x) / ((b.s - a.s) || 1) };
  }
  function start() {
    // Startpunkt auf der linken Wand in der Höhe h0
    let i = 0; while (i < pts.length - 1 && pts[i].y > p.h0) i++;
    s = pts[i].s; v = 0; Q = 0; spur = [];
    schleife.start();
  }
  steuer.segment({ label: "Bahnform", optionen: [["huegel", "Hügel"], ["tal", "Mulde"], ["stufe", "Stufe"]], wert: "huegel", onChange: (w) => { p.form = w; aufbauen(); start(); zeichnen(); } });
  steuer.regler({ label: "Starthöhe h<sub>0</sub>", min: 1, max: 6, step: 0.1, wert: p.h0, einheit: "m", onInput: (x) => { p.h0 = x; start(); } });
  steuer.regler({ label: "Reibung b", min: 0, max: 0.6, step: 0.02, wert: p.reibung, einheit: "kg/s", onInput: (x) => { p.reibung = x; } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, () => { start(); zeichnen(); });
  const anz = steuer.anzeige([["v", "|v|"], ["vt", "√(2g(h<sub>0</sub> − y))"], ["E", "T + U + Wärme"]]);

  function schritt(dt) {
    const n = 20, h = dt / n;
    for (let i = 0; i < n; i++) {
      const o = ort(s);
      const acc = -g * o.dyds - p.reibung * v;
      v += acc * h; const ds = v * h; s += ds; Q += p.reibung * v * v * h;
      if (s <= 0 || s >= pts[pts.length - 1].s) { v = 0; s = Math.max(0, Math.min(pts[pts.length - 1].s, s)); }
    }
    const o = ort(s); spur.push([o.x, o.y]); if (spur.length > 120) spur.shift();
  }
  function zeichnen() {
    const c = lw.ctx; lw.leeren();
    const breiteBalken = Math.min(170, lw.w * 0.24);
    const A = new Ansicht({ w: lw.w - breiteBalken, h: lw.h }, { xmin: -6.2, xmax: 6.2, ymin: -0.4, ymax: 6.4, rand: 16 });
    // Bahn
    c.fillStyle = C.flaeche_2; c.beginPath(); c.moveTo(A.X(pts[0].x), A.Y(-0.4));
    pts.forEach((q) => c.lineTo(A.X(q.x), A.Y(q.y))); c.lineTo(A.X(pts[pts.length - 1].x), A.Y(-0.4)); c.closePath(); c.fill();
    c.strokeStyle = C.text_2; c.lineWidth = 1.6; c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(A.X(q.x), A.Y(q.y)) : c.moveTo(A.X(q.x), A.Y(q.y)))); c.stroke();
    // Höhe h0 (Energielinie bei b = 0)
    c.save(); c.setLineDash([5, 5]); c.strokeStyle = C.text_3; c.beginPath(); c.moveTo(A.X(-6.2), A.Y(p.h0)); c.lineTo(A.X(6.2), A.Y(p.h0)); c.stroke(); c.restore();
    formelText(c, "h_0", A.X(-6.1), A.Y(p.h0) - 10, { farbe: C.text_2, groesse: 13 });
    const o = ort(s), nx = -o.dyds, ny = o.dxds, R = 0.22;
    const bx = o.x + nx * R, by = o.y + ny * R;
    const kv = 0.16;
    pfeil(c, A.X(bx), A.Y(by), A.X(bx + v * o.dxds * kv), A.Y(by + v * o.dyds * kv), C.v, 2.2);
    kreis(c, A.X(bx), A.Y(by), R * A.sx, C.koerper, C.koerper_rand, 1.5);
    const T = 0.5 * v * v, U = g * o.y, E0 = g * p.h0;
    const bx0 = lw.w - breiteBalken + 18, by0 = 30, bh = lw.h - 76;
    energieBalken(c, bx0, by0, breiteBalken - 34, bh, [["T", T, C.v], ["U", U, C.ort], ["Q", Q, C.F]], E0 * 1.05, { titel: "Energie" });
    c.save(); c.setLineDash([4, 4]); c.strokeStyle = C.text_3; const yE = by0 + bh - bh / 1.05; c.beginPath(); c.moveTo(bx0 - 4, yE); c.lineTo(lw.w - 12, yE); c.stroke(); c.restore();
    anz.v(fmt(Math.abs(v), 2) + " m/s");
    anz.vt(p.h0 >= o.y ? fmt(Math.sqrt(2 * g * (p.h0 - o.y)), 2) + " m/s" : "–");
    anz.E(fmt(T + U + Q, 1) + " J");
  }
  lw.beiGroesse = zeichnen;
  aufbauen();
  start();
  zeichnen();
}
