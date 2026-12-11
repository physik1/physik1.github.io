// Pendel in einem beschleunigten Wagen, beschrieben im Inertialsystem und im Wagensystem.
// Im Wagen: θ'' = −(g sin θ + A cos θ)/l − γ θ'; Gleichgewicht tan θ = −A/g.
import { C, fmt, geruest, legende, Leinwand, Schleife, pfeil, kreis, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Pendel im beschleunigten Wagen",
    hinweis: "l = 1 m, g = 9.81 m/s²; Kraftpfeile pro Masse",
  });
  const g = 9.81, l = 1;
  const p = { A: 3, sys: "inertial", daempfung: true };
  const lw = new Leinwand(buehne, { verhaeltnis: 0.5, minHoehe: 290, maxHoehe: 400 });
  legende(buehne, [[C.F, "Gewichtskraft, Fadenkraft"], [C.a, "Beschleunigung A<sub>0</sub>"], [C.dreh, "Trägheitskraft −mA<sub>0</sub> (nur im Wagen)"]]);
  let th = 0, w = 0, X = 0, V = 0;
  steuer.segment({ label: "Beschreibung im", optionen: [["inertial", "Inertialsystem (Strasse)"], ["wagen", "Wagensystem"]], wert: "inertial", onChange: (s) => { p.sys = s; zeichnen(); } });
  steuer.regler({ label: "Beschleunigung des Wagens A<sub>0</sub>", min: -6, max: 6, step: 0.1, wert: p.A, einheit: "m/s²", onInput: (x) => { p.A = x; } });
  steuer.schalter({ label: "Pendel gedämpft", wert: true, onChange: (x) => { p.daempfung = x; } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, () => { th = 0; w = 0; X = 0; V = 0; zeichnen(); });
  const anz = steuer.anzeige([["soll", "Gleichgewicht arctan(A<sub>0</sub>/g)"], ["ist", "Auslenkung θ"], ["v", "Geschwindigkeit Wagen"]]);

  function schritt(dt) {
    const n = 8, h = dt / n;
    for (let i = 0; i < n; i++) {
      const al = -(g * Math.sin(th) + p.A * Math.cos(th)) / l - (p.daempfung ? 1.2 : 0) * w;
      w += al * h; th += w * h;
    }
    V += p.A * dt; X += V * dt;
    if (Math.abs(V) > 25) V = Math.sign(V) * 25;
  }
  function zeichnen() {
    const c = lw.ctx; lw.leeren();
    const W = lw.w, H = lw.h, s = Math.min(H / 2.6, W / 5);
    const boden = H - 34;
    // Bodenmarken: im Inertialsystem bewegt sich der Wagen relativ zu ihnen
    c.strokeStyle = C.linie_2; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, boden + .5); c.lineTo(W, boden + .5); c.stroke();
    const raster = 0.8 * s, off = ((X * s) % raster + raster) % raster;
    c.strokeStyle = C.text_3;
    for (let x = -off; x < W + raster; x += raster) { c.beginPath(); c.moveTo(x, boden + 6); c.lineTo(x - 8, boden + 14); c.stroke(); }
    // Wagen
    const cx = W / 2, bw = 2.0 * s, bh = 1.45 * s, top = boden - 14 - bh;
    c.fillStyle = C.flaeche; c.strokeStyle = C.text_3; c.lineWidth = 1.3;
    c.beginPath(); c.rect(cx - bw / 2, top, bw, bh); c.fill(); c.stroke();
    kreis(c, cx - bw * 0.3, boden - 9, 9, C.flaeche_2, C.text_3, 1.3);
    kreis(c, cx + bw * 0.3, boden - 9, 9, C.flaeche_2, C.text_3, 1.3);
    // Lot und Pendel
    const px = cx, py = top + 10;
    c.save(); c.setLineDash([4, 4]); c.strokeStyle = C.text_3; c.beginPath(); c.moveTo(px, py); c.lineTo(px, py + l * s * 1.08); c.stroke(); c.restore();
    const bx = px + l * s * 0.95 * Math.sin(th), by = py + l * s * 0.95 * Math.cos(th);
    c.strokeStyle = C.text; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px, py); c.lineTo(bx, by); c.stroke();
    c.fillStyle = C.text; c.fillRect(px - 16, py - 3, 32, 3);
    // Kräfte (pro Masse), Skala
    const k = s * 0.055;
    const FS = Math.max(0, g * Math.cos(th) - p.A * Math.sin(th) + l * w * w);
    const fsx = -FS * Math.sin(th), fsy = -FS * Math.cos(th); // zur Aufhängung, Bildschirm-y nach unten
    pfeil(c, bx, by, bx, by + g * k, C.F, 2.2);
    formelText(c, "mg", bx + 7, by + g * k - 4, { farbe: C.F, groesse: 13 });
    pfeil(c, bx, by, bx + fsx * k, by + fsy * k, C.F, 2.2);
    formelText(c, "F_S", bx + fsx * k + (fsx > 0 ? 6 : -26), by + fsy * k + 4, { farbe: C.F, groesse: 13 });
    if (p.sys === "wagen") {
      if (Math.abs(p.A) > 0.05) {
        c.save(); c.setLineDash([5, 3]); pfeil(c, bx, by, bx - p.A * k, by, C.dreh, 2.2); c.restore();
        formelText(c, "−mA_0", bx - p.A * k + (p.A > 0 ? -44 : 6), by - 12, { farbe: C.dreh, groesse: 13 });
      }
      formelText(c, "Wagen ruht; Kräfte im Gleichgewicht, sobald das Pendel ruht", 12, 18, { farbe: C.text_2, groesse: 12 });
    } else {
      if (Math.abs(p.A) > 0.05) {
        pfeil(c, cx - p.A * k * 0.5 * 2, top - 14, cx + p.A * k, top - 14, C.a, 2.2);
        formelText(c, "A_0", cx + p.A * k + (p.A > 0 ? 6 : -28), top - 26, { farbe: C.a, groesse: 13 });
      }
      formelText(c, "Strasse ruht; F_S + mg = mA_0 bewirkt die Beschleunigung", 12, 18, { farbe: C.text_2, groesse: 12 });
    }
    kreis(c, bx, by, 9, C.koerper, C.koerper_rand, 1.5);
    anz.soll(fmt(Math.atan(p.A / g) * 180 / Math.PI, 1) + "°");
    anz.ist(fmt(-th * 180 / Math.PI, 1) + "°");
    anz.v(fmt(V, 1) + " m/s");
  }
  lw.beiGroesse = zeichnen;
  zeichnen();
}
