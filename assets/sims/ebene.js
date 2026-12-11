// Klotz auf der schiefen Ebene mit Haft- und Gleitreibung.
// Ruhe, solange m g sin α ≤ μ_H m g cos α; beim Gleiten a = g (sin α − μ_G cos α).
import { C, fmt, geruest, legende, Leinwand, Ansicht, Schleife, pfeil, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Schiefe Ebene mit Reibung",
    hinweis: "m = 1 kg, g = 9.81 m/s²; Kräfte in N, massstäblich",
  });
  const g = 9.81, L = 3;
  const p = { alpha: 20, muH: 0.5, muG: 0.3, zerlegen: true };
  const lw = new Leinwand(buehne, { verhaeltnis: 0.56, minHoehe: 300, maxHoehe: 440 });
  legende(buehne, [[C.F, "Gewichtskraft und ihre Komponenten"], [C.ort, "Normalkraft F<sub>N</sub>"], [C.dreh, "Reibungskraft F<sub>R</sub>"], [C.a, "Beschleunigung"]]);
  let s = 0.25, v = 0;

  steuer.regler({ label: "Neigungswinkel α", min: 0, max: 60, step: 0.5, wert: p.alpha, einheit: "°", stellen: 1, onInput: (x) => { p.alpha = x; zeichnen(); } });
  const rH = steuer.regler({ label: "Haftreibungszahl μ<sub>H</sub>", min: 0, max: 1, step: 0.01, wert: p.muH, onInput: (x) => { p.muH = x; if (p.muG > x) { p.muG = x; rG.wert = x; } zeichnen(); } });
  const rG = steuer.regler({ label: "Gleitreibungszahl μ<sub>G</sub>", min: 0, max: 1, step: 0.01, wert: p.muG, onInput: (x) => { p.muG = Math.min(x, p.muH); if (x > p.muH) rG.wert = p.muH; zeichnen(); } });
  steuer.schalter({ label: "Gewichtskraft zerlegen", wert: true, onChange: (x) => { p.zerlegen = x; zeichnen(); } });
  steuer.knoepfe([
    { text: "Anstossen", onClick: () => { if (v < 1.2) v = 1.2; } },
    { text: "Nach oben", onClick: () => { s = 0.25; v = 0; zeichnen(); } },
  ]);
  const schleife = new Schleife(root, schritt, zeichnen);
  const anz = steuer.anzeige([["tan", "tan α"], ["hang", "Hangabtrieb mg sin α"], ["haft", "max. Haftreibung μ<sub>H</sub>F<sub>N</sub>"], ["zust", "Zustand"], ["a", "Beschleunigung a"]]);

  function kraefte() {
    const a = p.alpha * Math.PI / 180, FN = g * Math.cos(a), Fh = g * Math.sin(a);
    let FR, acc;
    if (v > 1e-6) { FR = p.muG * FN; acc = Fh - FR; }
    else if (Fh <= p.muH * FN + 1e-9) { FR = Fh; acc = 0; }
    else { FR = p.muG * FN; acc = Fh - FR; }
    return { a, FN, Fh, FR, acc };
  }
  function schritt(dt) {
    const k = kraefte();
    if (v > 1e-6) {
      const vn = v + k.acc * dt;
      if (vn <= 0) { v = 0; } else { s += (v + vn) / 2 * dt; v = vn; }
    } else if (k.acc > 0) { v = k.acc * dt; s += v * dt / 2; }
    if (s > L - 0.25) { s = 0.25; v = 0; }
  }
  function zeichnen() {
    const c = lw.ctx; lw.leeren();
    const k = kraefte(), ca = Math.cos(k.a), sa = Math.sin(k.a);
    const A = new Ansicht(lw, { xmin: -0.35, xmax: 3.4, ymin: -0.35, ymax: 2.75, rand: 14 });
    const h = L * sa, xb = L * ca;
    // Ebene
    c.fillStyle = C.flaeche_2; c.strokeStyle = C.text_3; c.lineWidth = 1;
    c.beginPath(); c.moveTo(A.X(0), A.Y(h)); c.lineTo(A.X(xb), A.Y(0)); c.lineTo(A.X(0), A.Y(0)); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = C.linie_2; c.beginPath(); c.moveTo(A.X(-0.3), A.Y(0)); c.lineTo(A.X(3.35), A.Y(0)); c.stroke();
    // Winkel
    if (p.alpha > 2) {
      c.strokeStyle = C.text_2; c.lineWidth = 1.2; c.beginPath(); c.arc(A.X(xb), A.Y(0), 42, Math.PI, Math.PI + k.a); c.stroke();
      formelText(c, "α", A.X(xb) - 58, A.Y(0) - 10, { farbe: C.text_2, groesse: 15 });
    }
    // Klotz: Mittelpunkt der Unterseite bei Bogen s von oben
    const ux = ca, uy = -sa, nx = sa, ny = ca; // längs (hangabwärts) und normal (nach aussen), Welt
    const bx = s * ux, by = h + s * uy, b = 0.36, hh = 0.26;
    const ecke = (u, n) => [A.X(bx + u * ux + n * nx), A.Y(by + u * uy + n * ny)];
    c.fillStyle = C.koerper; c.strokeStyle = C.koerper_rand; c.lineWidth = 1.5;
    c.beginPath(); [[-b / 2, 0], [b / 2, 0], [b / 2, hh], [-b / 2, hh]].forEach(([u, n], i) => { const [X, Y] = ecke(u, n); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); c.fill(); c.stroke();
    const [mx, my] = ecke(0, hh / 2), sk = A.sx * 0.09; // 1 N -> 0.09 m
    const P = (fx, fy) => [mx + fx * sk, my - fy * sk];
    // Gewichtskraft
    pfeil(c, mx, my, ...P(0, -g), C.F, 2.4);
    formelText(c, "mg", P(0, -g)[0] + 7, P(0, -g)[1] - 4, { farbe: C.F, groesse: 14 });
    if (p.zerlegen && p.alpha > 1) {
      c.save(); c.globalAlpha = 0.55;
      pfeil(c, mx, my, ...P(k.Fh * ux, k.Fh * uy), C.F, 1.6);
      pfeil(c, mx, my, ...P(-k.FN * nx, -k.FN * ny), C.F, 1.6);
      c.setLineDash([3, 4]); c.strokeStyle = C.F; c.lineWidth = 1;
      c.beginPath(); c.moveTo(...P(k.Fh * ux, k.Fh * uy)); c.lineTo(...P(0, -g)); c.lineTo(...P(-k.FN * nx, -k.FN * ny)); c.stroke();
      c.restore();
      formelText(c, "F_∥", P(k.Fh * ux, k.Fh * uy)[0] + 6, P(k.Fh * ux, k.Fh * uy)[1] + 12, { farbe: C.F, groesse: 13 });
    }
    // Normalkraft
    pfeil(c, mx, my, ...P(k.FN * nx, k.FN * ny), C.ort, 2.4);
    formelText(c, "F_N", P(k.FN * nx, k.FN * ny)[0] + 6, P(k.FN * nx, k.FN * ny)[1], { farbe: C.ort, groesse: 14 });
    // Reibung (hangaufwärts)
    if (k.FR > 0.02) {
      const [rx, ry] = ecke(-b / 2, 0.03), e = [rx - k.FR * ux * sk, ry + k.FR * uy * sk];
      pfeil(c, rx, ry, e[0], e[1], C.dreh, 2.4);
      formelText(c, "F_R", e[0] - 10, e[1] - 14, { farbe: C.dreh, groesse: 14, ausrichtung: "right" });
    }
    // Beschleunigung
    if (k.acc > 0.01 || v > 1e-6) {
      const [ox, oy] = ecke(0, hh + 0.12), ka = A.sx * 0.08;
      pfeil(c, ox, oy, ox + k.acc * ux * ka, oy - k.acc * uy * ka, C.a, 2.2);
    }
    const haftMax = p.muH * k.FN;
    anz.tan(fmt(Math.tan(k.a), 2));
    anz.hang(fmt(k.Fh, 2) + " N"); anz.haft(fmt(haftMax, 2) + " N");
    anz.zust(v > 1e-6 ? (k.acc > 0 ? "gleitet, beschleunigt" : "gleitet, bremst") : (k.acc > 0 ? "beginnt zu gleiten" : "haftet"));
    anz.a(fmt(v > 1e-6 || k.acc > 0 ? k.acc : 0, 2) + " m/s²");
  }
  lw.beiGroesse = zeichnen;
  zeichnen();
}
