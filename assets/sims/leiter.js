// Angelehnte Leiter an glatter Wand: Kräfte- und Drehmomentgleichgewicht, Rutschgrenze.
// Drehmoment um den Fusspunkt: F_W l sin α = g cos α (m l/2 + M x)
import { C, fmt, geruest, legende, Leinwand, Ansicht, pfeil, kreis, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Angelehnte Leiter",
    hinweis: "Leiter 4 m, 15 kg; Person 75 kg; Wand glatt (nur waagrechte Kraft)",
  });
  const l = 4, m = 15, Mp = 75, g = 9.81;
  const p = { alpha: 65, mu: 0.4, x: 0.5, person: true };
  const lw = new Leinwand(buehne, { verhaeltnis: 0.62, minHoehe: 320, maxHoehe: 460 });
  legende(buehne, [[C.F, "Gewichtskräfte"], [C.ort, "Normalkraft F<sub>N</sub>, Wandkraft F<sub>W</sub>"], [C.dreh, "Haftreibung F<sub>H</sub> (nötig)"], [C.text_3, "Grenze μ<sub>H</sub>F<sub>N</sub>"]]);
  steuer.regler({ label: "Anstellwinkel α", min: 30, max: 85, step: 0.5, wert: p.alpha, einheit: "°", stellen: 1, onInput: (v) => { p.alpha = v; zeichnen(); } });
  steuer.regler({ label: "Haftreibungszahl μ<sub>H</sub> am Boden", min: 0, max: 1, step: 0.01, wert: p.mu, onInput: (v) => { p.mu = v; zeichnen(); } });
  steuer.regler({ label: "Position der Person (Anteil der Länge)", min: 0, max: 1, step: 0.01, wert: p.x, onInput: (v) => { p.x = v; zeichnen(); } });
  steuer.schalter({ label: "Person auf der Leiter", wert: true, onChange: (v) => { p.person = v; zeichnen(); } });
  const anz = steuer.anzeige([["FN", "F<sub>N</sub> = (m + M)g"], ["FW", "F<sub>W</sub> = F<sub>H</sub>"], ["Hmax", "μ<sub>H</sub>F<sub>N</sub>"], ["z", "Zustand"], ["grenz", "Grenzwinkel"]]);

  function zeichnen() {
    const c = lw.ctx; lw.leeren();
    const a = p.alpha * Math.PI / 180, Mx = p.person ? Mp : 0;
    const FN = (m + Mx) * g;
    const FW = g * Math.cos(a) * (m * l / 2 + Mx * p.x * l) / (l * Math.sin(a));
    const Hmax = p.mu * FN, rutscht = FW > Hmax + 1e-9;
    // Grenzwinkel: tan α_g = (m/2 + M x)/(μ (m + M))
    const gr = p.mu > 0 ? Math.atan((m / 2 + Mx * p.x) / (p.mu * (m + Mx))) * 180 / Math.PI : 90;
    const A = new Ansicht(lw, { xmin: -0.6, xmax: 4.2, ymin: -0.5, ymax: 4.3, rand: 14 });
    const wx = 3.4; // Wand
    c.fillStyle = C.flaeche_2; c.fillRect(A.X(wx), A.Y(4.3), A.X(4.2) - A.X(wx), A.Y(0) - A.Y(4.3));
    c.strokeStyle = C.text_3; c.lineWidth = 1; c.beginPath(); c.moveTo(A.X(wx), A.Y(4.3)); c.lineTo(A.X(wx), A.Y(0)); c.lineTo(A.X(-0.6), A.Y(0)); c.stroke();
    const fx = wx - l * Math.cos(a), top = l * Math.sin(a);
    // Leiter: zwei Holme und Sprossen
    c.strokeStyle = C.text; c.lineWidth = 2.2;
    const nx = -Math.sin(a) * 0.1, ny = Math.cos(a) * 0.1;
    for (const q of [0, 2]) { c.beginPath(); c.moveTo(A.X(fx + q * nx), A.Y(q * ny)); c.lineTo(A.X(wx + q * nx), A.Y(top + q * ny)); c.stroke(); }
    c.lineWidth = 1.2;
    for (let i = 1; i < 12; i++) { const t = i / 12; const x = fx + t * l * Math.cos(a), y = t * top; c.beginPath(); c.moveTo(A.X(x), A.Y(y)); c.lineTo(A.X(x + 2 * nx), A.Y(y + 2 * ny)); c.stroke(); }
    const k = A.sx * 0.0016; // 1 N -> 1.6 mm
    // Gewicht Leiter in der Mitte
    const mx = fx + 0.5 * l * Math.cos(a), my = 0.5 * top;
    pfeil(c, A.X(mx), A.Y(my), A.X(mx), A.Y(my) + m * g * k, C.F, 2.2);
    formelText(c, "mg", A.X(mx) - 9, A.Y(my) + m * g * k + 17, { farbe: C.F, groesse: 13 });
    if (p.person) {
      const px = fx + p.x * l * Math.cos(a), py = p.x * top;
      kreis(c, A.X(px), A.Y(py) - 16, 7, C.koerper, C.koerper_rand, 1.5);
      c.strokeStyle = C.koerper_rand; c.lineWidth = 2; c.beginPath(); c.moveTo(A.X(px), A.Y(py) - 9); c.lineTo(A.X(px), A.Y(py) + 4); c.stroke();
      pfeil(c, A.X(px) + 12, A.Y(py), A.X(px) + 12, A.Y(py) + Mx * g * k, C.F, 2.2);
      formelText(c, "Mg", A.X(px) + 3, A.Y(py) + Mx * g * k + 17, { farbe: C.F, groesse: 13 });
    }
    // Bodenkräfte
    pfeil(c, A.X(fx), A.Y(0), A.X(fx), A.Y(0) - FN * k, C.ort, 2.4);
    formelText(c, "F_N", A.X(fx) - 34, A.Y(0) - FN * k + 8, { farbe: C.ort, groesse: 13 });
    pfeil(c, A.X(fx), A.Y(0) + 6, A.X(fx) + FW * k, A.Y(0) + 6, C.dreh, 2.4);
    formelText(c, "F_H", A.X(fx) + FW * k + 6, A.Y(0) + 16, { farbe: C.dreh, groesse: 13 });
    // Grenze
    c.save(); c.strokeStyle = C.text_3; c.setLineDash([3, 3]); c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(A.X(fx) + Hmax * k, A.Y(0) + 0); c.lineTo(A.X(fx) + Hmax * k, A.Y(0) + 14); c.stroke(); c.restore();
    // Wandkraft
    pfeil(c, A.X(wx), A.Y(top), A.X(wx) - FW * k, A.Y(top), C.ort, 2.4);
    formelText(c, "F_W", A.X(wx) - FW * k - 4, A.Y(top) - 14, { farbe: C.ort, groesse: 13, ausrichtung: "right" });
    // Winkel
    c.strokeStyle = C.text_2; c.lineWidth = 1; c.beginPath(); c.arc(A.X(fx), A.Y(0), 30, -a, 0); c.stroke();
    formelText(c, "α", A.X(fx) + 36, A.Y(0) - 12, { farbe: C.text_2, groesse: 14 });
    if (rutscht) formelText(c, "Die Haftreibung reicht nicht: Die Leiter rutscht weg.", 14, 18, { farbe: C.F, groesse: 13 });
    anz.FN(fmt(FN, 0) + " N"); anz.FW(fmt(FW, 0) + " N"); anz.Hmax(fmt(Hmax, 0) + " N");
    anz.z(rutscht ? "rutscht" : "steht"); anz.grenz(fmt(gr, 1) + "°");
  }
  lw.beiGroesse = zeichnen;
  zeichnen();
}
