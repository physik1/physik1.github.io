// Körper an einem Faden durch ein Loch im Tisch: L = m r² ω bleibt erhalten,
// beim Einziehen wächst ω ∝ 1/r² und T = L²/(2 m r²); die Zugarbeit erhöht T.
import { C, fmt, geruest, legende, Leinwand, Ansicht, Schleife, kreis, pfeil, formelText, energieBalken } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Drehimpulserhaltung",
    hinweis: "Masse 1 kg auf reibungsfreiem Tisch, Faden durch ein Loch in der Mitte",
  });
  const m = 1, L = 1.2; // kg m²/s
  const p = { rSoll: 1.0, flaeche: true };
  let r = 1.0, phi = 0, spur = [], sektoren = [], tS = 0;
  const lw = new Leinwand(buehne, { verhaeltnis: 0.56, minHoehe: 300, maxHoehe: 430 });
  legende(buehne, [[C.v, "Geschwindigkeit"], [C.F, "Fadenkraft"], [C.dreh, "überstrichene Fläche je 0.5 s"]]);
  steuer.regler({ label: "Fadenlänge r (ziehen oder nachlassen)", min: 0.3, max: 1.4, step: 0.01, wert: p.rSoll, einheit: "m", onInput: (x) => { p.rSoll = x; } });
  steuer.schalter({ label: "Flächen anzeigen", wert: true, onChange: (x) => { p.flaeche = x; } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, () => { r = p.rSoll; phi = 0; spur = []; sektoren = []; zeichnen(); });
  const anz = steuer.anzeige([["L", "L = m r² ω"], ["w", "ω"], ["v", "v = rω"], ["T", "T = L²/(2mr²)"], ["dA", "dA/dt = L/(2m)"]]);

  let sektorStart = null;
  function schritt(dt) {
    const n = 10, h = dt / n;
    for (let i = 0; i < n; i++) {
      // Fadenlänge folgt dem Sollwert mit begrenzter Geschwindigkeit (radiale Bewegung)
      const dr = Math.max(-0.6 * h, Math.min(0.6 * h, p.rSoll - r));
      r += dr;
      phi += L / (m * r * r) * h;
    }
    tS += dt;
    spur.push([r * Math.cos(phi), r * Math.sin(phi)]); if (spur.length > 400) spur.shift();
    if (!sektorStart) sektorStart = { phi, pts: [] };
    sektorStart.pts.push([r * Math.cos(phi), r * Math.sin(phi)]);
    if (tS >= 0.5) { sektoren.push(sektorStart.pts); if (sektoren.length > 4) sektoren.shift(); sektorStart = null; tS = 0; }
  }
  function zeichnen() {
    const c = lw.ctx; lw.leeren();
    const bb = Math.min(150, lw.w * 0.22);
    const A = new Ansicht({ w: lw.w - bb, h: lw.h }, { xmin: -1.55, xmax: 1.55, ymin: -1.55, ymax: 1.55, rand: 14 });
    kreis(c, A.X(0), A.Y(0), 1.5 * A.sx, C.flaeche_2, C.linie_2, 1);
    if (p.flaeche) sektoren.forEach((pts, k) => {
      c.globalAlpha = 0.12 + 0.05 * k; c.fillStyle = C.dreh; c.beginPath(); c.moveTo(A.X(0), A.Y(0));
      pts.forEach(([x, y]) => c.lineTo(A.X(x), A.Y(y))); c.closePath(); c.fill(); c.globalAlpha = 1;
    });
    c.strokeStyle = C.ort; c.lineWidth = 1.2; c.beginPath(); spur.forEach(([x, y], i) => (i ? c.lineTo(A.X(x), A.Y(y)) : c.moveTo(A.X(x), A.Y(y)))); c.stroke();
    const x = r * Math.cos(phi), y = r * Math.sin(phi), w = L / (m * r * r), v = r * w;
    c.strokeStyle = C.text; c.lineWidth = 1.3; c.beginPath(); c.moveTo(A.X(0), A.Y(0)); c.lineTo(A.X(x), A.Y(y)); c.stroke();
    kreis(c, A.X(0), A.Y(0), 4, C.papier, C.text, 1.5);
    const vl = Math.min(v * 0.35, 0.8) * A.sx, F = m * v * v / r, fl = Math.min(F * 0.3, r * 0.85) * A.sx;
    pfeil(c, A.X(x), A.Y(y), A.X(x) - Math.sin(phi) * vl, A.Y(y) - Math.cos(phi) * vl, C.v, 2.2);
    pfeil(c, A.X(x), A.Y(y), A.X(x) - Math.cos(phi) * fl, A.Y(y) + Math.sin(phi) * fl, C.F, 2.2);
    kreis(c, A.X(x), A.Y(y), 8, C.koerper, C.koerper_rand, 1.5);
    const T = L * L / (2 * m * r * r);
    energieBalken(c, lw.w - bb + 20, 34, bb - 40, lw.h - 80, [["T", T, C.v]], L * L / (2 * m * 0.3 * 0.3), { titel: "kinetische Energie" });
    anz.L(fmt(m * r * r * w, 2) + " kg m²/s"); anz.w(fmt(w, 2) + " s⁻¹"); anz.v(fmt(v, 2) + " m/s"); anz.T(fmt(T, 2) + " J"); anz.dA(fmt(L / (2 * m), 2) + " m²/s");
  }
  lw.beiGroesse = zeichnen;
  zeichnen();
}
