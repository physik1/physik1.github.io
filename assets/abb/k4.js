// Abbildungen zu Kapitel 4: Erhaltungsgrössen
import { C, pfeil, kreis, feder, f, t, linie, flaeche, punkt, bogen, kurve, achsen, marke, rechteck } from "./_z.js";

function kugel(c, x, y, r, farbe = C.koerper, rand = C.koerper_rand) { kreis(c, x, y, r, farbe, rand, 1.4); }
function kreuz(c, x, y, farbe = C.text) { linie(c, [[x - 6, y - 6], [x + 6, y + 6]], farbe, 1.8); linie(c, [[x - 6, y + 6], [x + 6, y - 6]], farbe, 1.8); }

export default {
  // Arbeit: nur die Kraftkomponente längs des Weges zählt
  arbeit(c, w, h) {
    const P = (s) => [w * (0.08 + 0.84 * s), h * (0.78 - 0.4 * Math.sin(Math.PI * s * 0.85))];
    const pts = []; for (let i = 0; i <= 60; i++) pts.push(P(i / 60));
    linie(c, pts, C.text_3, 1.6);
    const s = 0.42, A = P(s), B = P(s + 0.08);
    const d = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(...d), e = [d[0] / L, d[1] / L];
    const F = [w * 0.2, h * 0.16], Fp = (F[0] * e[0] + F[1] * e[1]);
    pfeil(c, A[0], A[1], A[0] + F[0], A[1] + F[1], C.F, 2.4);
    pfeil(c, A[0], A[1], A[0] + e[0] * Fp, A[1] + e[1] * Fp, C.F, 1.6);
    linie(c, [[A[0] + F[0], A[1] + F[1]], [A[0] + e[0] * Fp, A[1] + e[1] * Fp]], C.text_3, 1, [3, 3]);
    pfeil(c, A[0], A[1], A[0] + e[0] * 46, A[1] + e[1] * 46, C.ort, 2.2);
    punkt(c, A[0], A[1]);
    f(c, "F", A[0] + F[0] + 6, A[1] + F[1] + 6, C.F, "left");
    f(c, "F cos θ", A[0] + e[0] * Fp + 4, A[1] + e[1] * Fp - 14, C.F, "left", 13);
    f(c, "dr", A[0] + e[0] * 46 - 6, A[1] + e[1] * 46 - 14, C.ort, "center", 14);
    f(c, "1", P(0)[0], P(0)[1] + 16, C.text_2, "center", 13); f(c, "2", P(1)[0], P(1)[1] + 16, C.text_2, "center", 13);
    t(c, "dW = F · dr = F cos θ dr", w * 0.04, h * 0.08, { farbe: C.text });
  },

  // F(x) einer Feder: Arbeit = Dreiecksfläche
  fx(c, w, h) {
    const b = { x0: w * 0.12, x1: w * 0.9, y0: h * 0.1, y1: h * 0.84 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 1, ymin: 0, ymax: 1 }, { xl: "x", yl: "F" });
    const l = 0.8;
    flaeche(c, [[X(0), Y(0)], [X(l), Y(l)], [X(l), Y(0)]], C.energie, 0.16);
    kurve(c, X, Y, (x) => x, 0, 0.95, C.F, 2.4);
    linie(c, [[X(l), Y(0)], [X(l), Y(l)]], C.text_3, 1, [3, 3]);
    marke(c, X(l), b.y1, "ℓ"); marke(c, b.x0, Y(l), "Dℓ", { lage: "links" });
    f(c, "W = ½Dℓ^2", X(0.5), Y(0.18), C.energie, "center", 14);
    f(c, "F = Dx", X(0.6), Y(0.75), C.F, "right", 14);
  },

  // Zwei Wege im Schwerefeld, gleiche Arbeit
  wege(c, w, h) {
    const A = [w * 0.14, h * 0.8], B = [w * 0.82, h * 0.2];
    linie(c, [A, [B[0], A[1]], B], C.ort, 2.2);
    const pts = []; for (let i = 0; i <= 60; i++) { const s = i / 60; pts.push([A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s + Math.sin(Math.PI * s) * h * 0.22]); }
    linie(c, pts, C.v, 2.2, [6, 4]);
    punkt(c, A[0], A[1]); punkt(c, B[0], B[1]);
    f(c, "A", A[0] - 8, A[1], C.text, "right"); f(c, "B", B[0] - 8, B[1] - 6, C.text, "right");
    pfeil(c, w * 0.08, h * 0.2, w * 0.08, h * 0.42, C.F, 2.2); f(c, "mg", w * 0.08 + 8, h * 0.32, C.F, "left", 14);
    linie(c, [[B[0] + 14, A[1]], [B[0] + 24, A[1]]], C.text_3, 1); linie(c, [[B[0] + 14, B[1]], [B[0] + 24, B[1]]], C.text_3, 1);
    pfeil(c, B[0] + 19, A[1], B[0] + 19, B[1], C.text_3, 1.2, 7);
    f(c, "h", B[0] + 26, (A[1] + B[1]) / 2, C.text_2, "left", 14);
    t(c, "Jeder Weg: W = −mgh", w * 0.04, h * 0.96, { farbe: C.text });
  },

  // Gravitationspotential mit gebundenen und ungebundenen Energien
  potgrav(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.92, y0: h * 0.06, y1: h * 0.94 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 6, ymin: -1.15, ymax: 0.5 }, { xl: "r", yl: "U" });
    kurve(c, X, Y, (r) => -1 / r, 0.87, 6, C.energie, 2.4);
    rechteck(c, X(0), Y(0.5), X(0.87) - X(0), Y(-1.15) - Y(0.5), C.flaeche_2, null);
    t(c, "Erde", X(0.43), Y(-0.95), { ausr: "center", farbe: C.text_2 });
    const E1 = -0.42; linie(c, [[X(0.87), Y(E1)], [X(1 / 0.42), Y(E1)]], C.ort, 2);
    punkt(c, X(1 / 0.42), Y(E1), C.ort, 3.5);
    t(c, "E < 0: gebunden, Umkehrpunkt", X(2.5), Y(E1) + 2, { farbe: C.ort });
    linie(c, [[X(0.87), Y(0.25)], [X(6), Y(0.25)]], C.v, 2);
    t(c, "E > 0: entweicht", X(3.6), Y(0.25) - 12, { farbe: C.v });
    marke(c, X(0.87), Y(0) , "r_E");
  },

  // Pendel mit Energiebalken an drei Stellen
  energiebalken(c, w, h) {
    const A = [w * 0.3, h * 0.08], L = h * 0.7, th = 0.75;
    linie(c, [[A[0] - 50, A[1]], [A[0] + 50, A[1]]], C.text_3, 2);
    const pts = []; for (let i = 0; i <= 50; i++) { const a = -th + 2 * th * i / 50; pts.push([A[0] + L * Math.sin(a), A[1] + L * Math.cos(a)]); }
    linie(c, pts, C.text_3, 1.2, [4, 4]);
    const lagen = [-th, -th / 2, 0];
    const balken = (x, y0, a) => {
      const Ep = (1 - Math.cos(a)) / (1 - Math.cos(th)), Ek = 1 - Ep, H = h * 0.5, B = 30;
      rechteck(c, x, y0 - Ek * H, B, Ek * H, C.v); rechteck(c, x + B + 4, y0 - Ep * H, B, Ep * H, C.energie);
      linie(c, [[x - 4, y0], [x + 2 * B + 8, y0]], C.text_3, 1);
      f(c, "T", x + B / 2, y0 + 14, C.v, "center", 15); f(c, "U", x + B * 1.5 + 4, y0 + 14, C.energie, "center", 15);
    };
    lagen.forEach((a, i) => {
      const P = [A[0] + L * Math.sin(a), A[1] + L * Math.cos(a)];
      linie(c, [A, P], C.text_2, 1.4); kugel(c, P[0], P[1], 10);
      f(c, String.fromCharCode(49 + i), P[0] - 18, P[1] + 4, C.text_2, "center", 13);
      balken(w * (0.56 + 0.13 * i), h * 0.82, a);
      t(c, String(i + 1), w * (0.56 + 0.13 * i) + 32, h * 0.95, { ausr: "center", farbe: C.text_2, gr: 14, gew: 600 });
    });
    t(c, "T + U ist in jeder Lage gleich", w * 0.56, h * 0.16, { farbe: C.text, gr: 15, gew: 550 });
  },

  // Schwerpunkt zweier Massen
  schwerpunkt(c, w, h) {
    const y = h * 0.5, x1 = w * 0.14, x2 = w * 0.86, m1 = 3, m2 = 1;
    const xs = (m1 * x1 + m2 * x2) / (m1 + m2);
    linie(c, [[x1, y], [x2, y]], C.text_3, 1.6);
    kugel(c, x1, y, 22); kugel(c, x2, y, 12);
    f(c, "m_1 = 3m", x1, y + 38, C.text_2, "center", 13.5); f(c, "m_2 = m", x2, y + 30, C.text_2, "center", 13.5);
    kreuz(c, xs, y);
    f(c, "S", xs, y - 18, C.text, "center");
    linie(c, [[x1, y - 40], [xs, y - 40]], C.text_3, 1); linie(c, [[xs, y - 44], [xs, y - 36]], C.text_3, 1);
    f(c, "1", (x1 + xs) / 2, y - 52, C.text_2, "center", 13); f(c, "3", (xs + x2) / 2, y - 52, C.text_2, "center", 13);
    linie(c, [[xs, y - 40], [x2, y - 40]], C.text_3, 1);
    t(c, "Abstände umgekehrt wie die Massen", w * 0.5, h * 0.92, { ausr: "center", farbe: C.text_2 });
  },

  // Elastischer Stoss in 1D: drei Grenzfälle
  stossfaelle(c, w, h) {
    const zeilen = [["m₁ = m₂", 12, 12, 0, 1], ["m₁ ≪ m₂ (Wand)", 8, 22, -1, 0.02], ["m₁ ≫ m₂", 22, 8, 1, 2]];
    zeilen.forEach(([titel, r1, r2, v1e, v2e], i) => {
      const y = h * (0.2 + 0.32 * i), xm = w * 0.5;
      t(c, titel, w * 0.02, y - 30, { farbe: C.text, gew: 600 });
      linie(c, [[w * 0.02, y + 24], [w * 0.98, y + 24]], C.linie_2, 1);
      // vorher links, nachher rechts
      kugel(c, w * 0.12, y, r1); kugel(c, w * 0.3, y, r2, C.flaeche_2, C.text_3);
      pfeil(c, w * 0.12 + r1 + 2, y, w * 0.12 + r1 + 40, y, C.v, 2);
      t(c, "vorher", w * 0.21, y + 36, { ausr: "center", farbe: C.text_3, gr: 11.5 });
      linie(c, [[xm, y - 20], [xm, y + 20]], C.linie_2, 1, [3, 3]);
      kugel(c, w * 0.64, y, r1); kugel(c, w * 0.84, y, r2, C.flaeche_2, C.text_3);
      if (Math.abs(v1e) > 0.05) pfeil(c, w * 0.64 + Math.sign(v1e) * (r1 + 2), y, w * 0.64 + Math.sign(v1e) * (r1 + 2) + v1e * 38, y, C.v, 2);
      if (v2e > 0.05) pfeil(c, w * 0.84 + r2 + 2, y, w * 0.84 + r2 + 2 + Math.min(v2e, 1.6) * 30, y, C.v, 2);
      t(c, "nachher", w * 0.74, y + 36, { ausr: "center", farbe: C.text_3, gr: 11.5 });
    });
  },

  // Vollständig inelastischer Stoss: Energieverlust
  inelastisch(c, w, h) {
    const y = h * 0.3;
    kugel(c, w * 0.12, y, 13); kugel(c, w * 0.32, y, 13, C.flaeche_2, C.text_3);
    pfeil(c, w * 0.12 + 15, y, w * 0.12 + 60, y, C.v, 2); f(c, "v", w * 0.12 + 36, y - 16, C.v, "center", 14);
    rechteck(c, w * 0.6, y - 13, 52, 26, C.koerper, C.koerper_rand, 13);
    pfeil(c, w * 0.6 + 54, y, w * 0.6 + 78, y, C.v, 2); f(c, "v/2", w * 0.6 + 66, y - 18, C.v, "center", 14);
    t(c, "vorher", w * 0.22, y + 32, { ausr: "center", farbe: C.text_3 });
    t(c, "nachher", w * 0.68, y + 32, { ausr: "center", farbe: C.text_3 });
    const y0 = h * 0.92, H = h * 0.36, B = 30;
    rechteck(c, w * 0.18, y0 - H, B, H, C.v); rechteck(c, w * 0.64, y0 - H / 2, B, H / 2, C.v);
    rechteck(c, w * 0.64, y0 - H, B, H / 2, null, C.text_3, 0, 1);
    linie(c, [[w * 0.05, y0], [w * 0.95, y0]], C.text_3, 1);
    f(c, "T", w * 0.18 + B / 2, y0 - H - 12, C.v, "center", 14);
    f(c, "T/2", w * 0.64 + B / 2, y0 - H / 2 - 12, C.v, "center", 13);
    t(c, "Wärme", w * 0.64 + B + 8, y0 - H * 0.75, { farbe: C.text_2 });
  },

  // Laborsystem und Schwerpunktsystem
  schwerpunktsystem(c, w, h) {
    const zeile = (y, titel, v1, v2) => {
      t(c, titel, w * 0.02, y - 32, { farbe: C.text, gew: 600 });
      kugel(c, w * 0.25, y, 13); kugel(c, w * 0.7, y, 13, C.flaeche_2, C.text_3);
      if (v1) pfeil(c, w * 0.25 + 15, y, w * 0.25 + 15 + v1, y, C.v, 2);
      if (v2) pfeil(c, w * 0.7 - 15, y, w * 0.7 - 15 + v2, y, C.v, 2);
      kreuz(c, w * 0.475, y, C.text);
    };
    const L = w * 0.22;
    zeile(h * 0.32, "Laborsystem: S bewegt sich", L, 0);
    pfeil(c, w * 0.475, h * 0.32 + 14, w * 0.475 + L / 2, h * 0.32 + 14, C.text_2, 1.4, 6);
    f(c, "v_S", w * 0.475 + L / 4, h * 0.32 + 28, C.text_2, "center", 13);
    zeile(h * 0.78, "Schwerpunktsystem: S ruht, p'_1 = −p'_2", L / 2, -L / 2);
  },

  // Raketengleichung
  rakete(c, w, h) {
    const b = { x0: w * 0.12, x1: w * 0.9, y0: h * 0.08, y1: h * 0.84 };
    const { X, Y } = achsen(c, b, { xmin: 1, xmax: 20, ymin: 0, ymax: 3.3 }, { xl: "m_0/m_1", yl: "Δv/v_{rel}" });
    kurve(c, X, Y, Math.log, 1, 20, C.v, 2.4);
    for (const q of [2.72, 10]) { linie(c, [[X(q), b.y1], [X(q), Y(Math.log(q))], [b.x0, Y(Math.log(q))]], C.text_3, 1, [3, 3]); punkt(c, X(q), Y(Math.log(q)), C.v); }
    marke(c, X(2.72), b.y1, "e"); marke(c, X(10), b.y1, "10");
    marke(c, b.x0, Y(1), "1", { lage: "links" }); marke(c, b.x0, Y(Math.log(10)), "2.3", { lage: "links" });
    t(c, "Der Logarithmus wächst langsam:", X(8), Y(0.9), { farbe: C.text_2 });
    t(c, "Treibstoff bringt immer weniger", X(8), Y(0.62), { farbe: C.text_2 });
  },

  // Flächensatz
  flaechensatz(c, w, h) {
    const a = w * 0.4, e = 0.6, b = a * Math.sqrt(1 - e * e), M = [w * 0.5, h * 0.5], F = [M[0] + a * e, M[1]];
    c.save(); c.strokeStyle = C.text_3; c.lineWidth = 1.4; c.beginPath(); c.ellipse(M[0], M[1], a, b, 0, 0, 2 * Math.PI); c.stroke(); c.restore();
    kreis(c, F[0], F[1], 10, C.a, null);
    // Kepler: E - e sin E = M; gleich lange Zeitintervalle
    const Ppos = (Mm) => { let E = Mm; for (let i = 0; i < 30; i++) E = Mm + e * Math.sin(E); return [M[0] + a * Math.cos(E), M[1] - b * Math.sin(E)]; };
    const sektor = (m0, m1, farbe) => {
      const pts = [F]; for (let i = 0; i <= 30; i++) pts.push(Ppos(m0 + (m1 - m0) * i / 30));
      flaeche(c, pts, farbe, 0.22, farbe, 1);
    };
    sektor(-0.35, 0.35, C.ort); sektor(Math.PI - 0.35, Math.PI + 0.35, C.ort);
    t(c, "gleiche Zeit, gleiche Fläche", w * 0.5, h * 0.95, { ausr: "center", farbe: C.text_2 });
    t(c, "nah: schnell", Ppos(0)[0] + 2, M[1] - b - 12, { ausr: "right", farbe: C.text_2 });
    t(c, "fern: langsam", Ppos(Math.PI)[0], M[1] - b - 12, { farbe: C.text_2 });
  },

  // Effektives Potential
  effpot(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.92, y0: h * 0.06, y1: h * 0.94 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 6, ymin: -1.1, ymax: 1.3 }, { xl: "r", yl: "U_{eff}" });
    const L = 1;
    kurve(c, X, Y, (r) => L / (r * r), 0.88, 6, C.dreh, 1.6, [5, 4]);
    kurve(c, X, Y, (r) => -2 / r, 1.85, 6, C.energie, 1.6, [5, 4]);
    kurve(c, X, Y, (r) => L / (r * r) - 2 / r, 0.45, 6, C.text, 2.4);
    const E = -0.5, disk = Math.sqrt(4 + 4 * E * L), r1 = (2 - disk) / (-2 * E), r2 = (2 + disk) / (-2 * E);
    linie(c, [[X(r1), Y(E)], [X(r2), Y(E)]], C.ort, 2);
    punkt(c, X(r1), Y(E), C.ort, 3.5); punkt(c, X(r2), Y(E), C.ort, 3.5);
    t(c, "Ellipse: r pendelt", X((r1 + r2) / 2), Y(E) - 12, { ausr: "center", farbe: C.ort });
    punkt(c, X(1), Y(-1), C.text, 4);
    t(c, "Kreisbahn", X(1) + 8, Y(-1) + 4, { farbe: C.text_2 });
    t(c, "L²/2μr²", X(1.05), Y(1.05), { farbe: C.dreh });
    t(c, "−Gm₁m₂/r", X(3.6), Y(-0.75), { farbe: C.energie });
  },

  // Beispiel Stabhochsprung
  stabhoch(c, w, h) {
    const y0 = h * 0.88;
    linie(c, [[w * 0.02, y0], [w * 0.98, y0]], C.text_3, 1.4);
    kugel(c, w * 0.16, y0 - 26, 9); pfeil(c, w * 0.16 + 12, y0 - 26, w * 0.16 + 60, y0 - 26, C.v, 2.2);
    f(c, "v_1", w * 0.16 + 36, y0 - 42, C.v, "center", 14);
    const pts = []; for (let i = 0; i <= 40; i++) { const s = i / 40; pts.push([w * 0.16 + w * 0.6 * s, y0 - 26 - (h * 0.62) * Math.sin(Math.PI * s * 0.9) ** 1.3]); }
    linie(c, pts, C.text_3, 1.4, [4, 4]);
    const T = [w * 0.62, y0 - 26 - h * 0.62 * Math.sin(Math.PI * 0.77 * 0.9) ** 1.3];
    kugel(c, w * 0.66, h * 0.17, 9);
    linie(c, [[w * 0.62, y0], [w * 0.66, h * 0.17 + 10]], C.text_2, 2);
    linie(c, [[w * 0.8, y0 - 26], [w * 0.8, h * 0.17]], C.text_3, 1); pfeil(c, w * 0.8, y0 - 26, w * 0.8, h * 0.17, C.text_3, 1.2, 7);
    f(c, "Δh", w * 0.8 + 8, (y0 + h * 0.17) / 2, C.text_2, "left", 14);
    f(c, "1", w * 0.16, y0 + 2 - 46, C.text_2, "center", 12); f(c, "2", w * 0.66, h * 0.17 - 18, C.text_2, "center", 12);
  },

  // Beispiel Rückstoss
  rueckstoss(c, w, h) {
    const y = h * 0.5, xs = w * 0.5;
    linie(c, [[xs, h * 0.1], [xs, h * 0.9]], C.linie_2, 1, [3, 3]);
    kreuz(c, xs, y);
    kugel(c, xs - w * 0.12, y, 22); kugel(c, xs + w * 0.3, y, 8, C.a, null);
    pfeil(c, xs - w * 0.12 - 24, y, xs - w * 0.12 - 24 - w * 0.08, y, C.v, 2.2);
    pfeil(c, xs + w * 0.3 + 10, y, xs + w * 0.3 + 10 + w * 0.12, y, C.v, 2.2);
    f(c, "m_2", xs - w * 0.12, y + 38, C.text_2, "center", 13.5); f(c, "m_1", xs + w * 0.3, y + 26, C.text_2, "center", 13.5);
    f(c, "v_2", xs - w * 0.12 - 24 - w * 0.04, y - 16, C.v, "center", 14); f(c, "v_1", xs + w * 0.3 + 10 + w * 0.06, y - 16, C.v, "center", 14);
    t(c, "Schwerpunkt bleibt", xs + 8, h * 0.12, { farbe: C.text_3 });
  },

  // Beispiel Billard
  billard(c, w, h) {
    const P = [w * 0.42, h * 0.55], L = Math.min(w * 0.5, h * 0.75), phi = 0.6;
    const v1 = [L, 0], v2 = [L * Math.cos(phi) ** 2, -L * Math.cos(phi) * Math.sin(phi)], v1e = [v1[0] - v2[0], v1[1] - v2[1]];
    kugel(c, P[0] - L * 0.6, P[1], 11);
    pfeil(c, P[0] - L * 0.6 + 13, P[1], P[0] - 14, P[1], C.v, 2);
    f(c, "v_{1,A}", P[0] - L * 0.3, P[1] + 18, C.v, "center", 13.5);
    kugel(c, P[0], P[1], 11, C.flaeche_2, C.text_3);
    pfeil(c, P[0], P[1], P[0] + v2[0], P[1] + v2[1], C.v, 2.2);
    pfeil(c, P[0], P[1], P[0] + v1e[0], P[1] + v1e[1], C.v, 2.2);
    linie(c, [[P[0] + v2[0], P[1] + v2[1]], [P[0] + v1[0], P[1]], [P[0] + v1e[0], P[1] + v1e[1]]], C.text_3, 1, [3, 3]);
    linie(c, [P, [P[0] + v1[0], P[1]]], C.text_3, 1, [3, 3]);
    f(c, "v_{2,E}", P[0] + v2[0] + 6, P[1] + v2[1] - 6, C.v, "left", 13.5);
    f(c, "v_{1,E}", P[0] + v1e[0] + 6, P[1] + v1e[1] + 10, C.v, "left", 13.5);
    // rechter Winkel
    const u2 = [v2[0] / Math.hypot(...v2), v2[1] / Math.hypot(...v2)], u1 = [v1e[0] / Math.hypot(...v1e), v1e[1] / Math.hypot(...v1e)], q = 12;
    linie(c, [[P[0] + u2[0] * q, P[1] + u2[1] * q], [P[0] + (u2[0] + u1[0]) * q, P[1] + (u2[1] + u1[1]) * q], [P[0] + u1[0] * q, P[1] + u1[1] * q]], C.text_2, 1.2);
  },

  // Beispiel Swing-by
  swingby(c, w, h) {
    const halb = w / 2;
    [0, 1].forEach((i) => {
      const M = [halb * i + halb * 0.55, h * 0.5];
      kreis(c, M[0], M[1], 18, C.a, null);
      const pts = []; for (let k = 0; k <= 60; k++) { const s = -1 + 2 * k / 60; pts.push([M[0] - halb * 0.4 * Math.abs(s) ** 1.2 * 1 + 26 * (1 - s * s), M[1] + s * h * 0.36]); }
      linie(c, pts, C.text_3, 1.4, [4, 4]);
      const A = pts[4], E = pts[56];
      const vA = [halb * 0.16, -h * 0.12];
      if (i === 0) {
        pfeil(c, A[0], A[1], A[0] + vA[0], A[1] + vA[1], C.v, 2.2);
        pfeil(c, E[0], E[1], E[0] - vA[0], E[1] + vA[1], C.v, 2.2);
        t(c, "System des Planeten", M[0] - halb * 0.1, h * 0.06, { ausr: "center", farbe: C.text, gew: 600 });
        t(c, "gleiches Tempo", M[0] - halb * 0.1, h * 0.96, { ausr: "center", farbe: C.text_2 });
      } else {
        pfeil(c, M[0] + 20, M[1], M[0] + 20 + halb * 0.22, M[1], C.a, 2.2);
        f(c, "v_J", M[0] + 24 + halb * 0.11, M[1] - 12, C.a, "center", 13.5);
        pfeil(c, A[0], A[1], A[0] + vA[0] - halb * 0.22, A[1] + vA[1], C.v, 2.2);
        pfeil(c, E[0], E[1], E[0] - vA[0] + halb * 0.44, E[1] + vA[1], C.v, 2.4);
        t(c, "System der Sonne", M[0] - halb * 0.1, h * 0.06, { ausr: "center", farbe: C.text, gew: 600 });
        t(c, "danach schneller", M[0] - halb * 0.1, h * 0.96, { ausr: "center", farbe: C.text_2 });
      }
    });
    linie(c, [[halb, h * 0.14], [halb, h * 0.86]], C.linie_2, 1);
  },
};
