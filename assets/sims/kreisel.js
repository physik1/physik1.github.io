// Schwerer Kreisel mit waagrechter Achse, an einem Ende unterstützt: Präzession ω_P = m g d/(I ω).
// Darstellung in Schrägansicht; Vektoren L (Achse), M = r × F_G und dL = M dt.
import { C, fmt, geruest, legende, Leinwand, Schleife, pfeil, kreis, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Präzession des Kreisels",
    hinweis: "Scheibe 1 kg, Radius 10 cm (I = 0.005 kg m²); schneller Kreisel",
  });
  const m = 1, g = 9.81, R = 0.1, I = 0.5 * m * R * R;
  const p = { w: 150, d: 0.12 };
  let psi = 0, spin = 0;
  const lw = new Leinwand(buehne, { verhaeltnis: 0.56, minHoehe: 300, maxHoehe: 420 });
  legende(buehne, [[C.dreh, "Drehimpuls L"], [C.F, "Gewichtskraft"], [C.a, "Drehmoment M = r × F<sub>G</sub>"], [C.text_3, "Bahn der Achsenspitze"]]);
  steuer.regler({ label: "Eigendrehung ω", min: 40, max: 400, step: 5, wert: p.w, einheit: "s⁻¹", onInput: (v) => { p.w = v; } });
  steuer.regler({ label: "Abstand d des Schwerpunkts", min: 0.05, max: 0.2, step: 0.01, wert: p.d, einheit: "m", onInput: (v) => { p.d = v; } });
  const schleife = new Schleife(root, (dt) => { psi += wP() * dt; spin += Math.min(p.w, 30) * dt; }, zeichnen);
  steuer.laufKnoepfe(schleife, () => { psi = 0; zeichnen(); });
  const anz = steuer.anzeige([["L", "L = Iω"], ["M", "M = mgd"], ["wp", "ω<sub>P</sub> = M/L"], ["Tp", "Umlaufzeit der Präzession"], ["v", "ω<sub>P</sub>/ω"]]);
  const wP = () => m * g * p.d / (I * p.w);

  function zeichnen() {
    const c = lw.ctx; lw.leeren();
    const s = Math.min(lw.w, lw.h * 1.6) * 1.55, el = 0.38;
    const ox = lw.w / 2, oy = lw.h * 0.55;
    const P = (X, Y, Z) => [ox + s * X, oy - s * (Z * Math.cos(el) + Y * Math.sin(el))];
    const L = (pts, farbe, b, strich) => { c.save(); c.strokeStyle = farbe; c.lineWidth = b; if (strich) c.setLineDash(strich); c.beginPath(); pts.forEach((q, i) => { const [x, y] = P(...q); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); c.restore(); };
    // Säule
    L([[0, 0, -0.17], [0, 0, 0]], C.text_2, 3);
    const ex = Math.cos(psi), ey = Math.sin(psi);
    // Bahn der Achsenspitze
    const bahn = []; for (let i = 0; i <= 80; i++) { const a = i / 80 * 2 * Math.PI; bahn.push([p.d * Math.cos(a), p.d * Math.sin(a), 0]); }
    L(bahn, C.text_3, 1, [4, 4]);
    // Achse
    L([[0, 0, 0], [ex * (p.d + 0.03), ey * (p.d + 0.03), 0]], C.text, 2.4);
    // Scheibe senkrecht zur Achse: Basis u = (−ey, ex, 0), v = (0,0,1)
    const cx = ex * p.d, cy = ey * p.d;
    const rand = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * 2 * Math.PI; rand.push([cx - ey * R * Math.cos(a), cy + ex * R * Math.cos(a), R * Math.sin(a)]); }
    c.save(); c.fillStyle = C.koerper; c.globalAlpha = 0.85; c.beginPath(); rand.forEach((q, i) => { const [x, y] = P(...q); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill(); c.restore();
    L(rand, C.koerper_rand, 1.5);
    for (let k = 0; k < 3; k++) { const a = spin + k * 2 * Math.PI / 3; L([[cx, cy, 0], [cx - ey * R * Math.cos(a), cy + ex * R * Math.cos(a), R * Math.sin(a)]], C.koerper_rand, 1); }
    kreis(c, ...P(0, 0, 0), 4, C.text);
    // Vektoren
    const etikett = (t, x0, y0, x1, y1, farbe) => { const dx = x1 - x0, dy = y1 - y0, n = Math.hypot(dx, dy) || 1; const x = x1 + dx / n * 16, y = y1 + dy / n * 16 + 5; c.save(); c.font = "italic 14px 'Source Serif 4', serif"; const b = c.measureText(t).width; c.fillStyle = C.papier; c.globalAlpha = 0.85; c.fillRect(x - b / 2 - 3, y - 13, b + 6, 17); c.restore(); formelText(c, t, x - b / 2, y, { farbe, groesse: 14 }); };
    const lL = 0.12 + 0.12 * (p.w / 400);
    const [a0x, a0y] = P(cx, cy, 0), [a1x, a1y] = P(cx + ex * lL, cy + ey * lL, 0);
    pfeil(c, a0x, a0y, a1x, a1y, C.dreh, 2.6);
    etikett("L", a0x, a0y, a1x, a1y, C.dreh);
    const [gx, gy] = P(cx, cy, -0.07);
    pfeil(c, a0x, a0y, gx, gy, C.F, 2.2);
    etikett("mg", a0x, a0y, gx, gy, C.F);
    const mx = -ey, my = ex; // Richtung der Präzession (Gegenuhrzeigersinn von oben)
    const lM = 0.1;
    const [m1x, m1y] = P(cx + mx * lM, cy + my * lM, 0);
    pfeil(c, a1x, a1y, a1x + (m1x - a0x), a1y + (m1y - a0y), C.a, 2.2);
    etikett("dL ∥ M", a1x, a1y, a1x + (m1x - a0x), a1y + (m1y - a0y), C.a);
    const wp = wP();
    anz.L(fmt(I * p.w, 3) + " kg m²/s"); anz.M(fmt(m * g * p.d, 3) + " N m"); anz.wp(fmt(wp, 2) + " s⁻¹");
    anz.Tp(fmt(2 * Math.PI / wp, 1) + " s"); anz.v(fmt(wp / p.w, 4));
  }
  lw.beiGroesse = zeichnen;
  zeichnen();
}
