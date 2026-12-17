// Abbildungen zu Kapitel 6: Schwingungen
import { C, pfeil, kreis, f, t, linie, flaeche, punkt, bogen, kurve, achsen, marke, rechteck } from "./_z.js";

export default {
  // Ort, Geschwindigkeit, Beschleunigung einer harmonischen Schwingung
  xva(c, w, h) {
    const b = { x0: w * 0.08, x1: w * 0.94, y0: h * 0.08, y1: h * 0.92 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 2.2, ymin: -1.25, ymax: 1.25 }, { xl: "t", yl: "" });
    const W = 2 * Math.PI;
    kurve(c, X, Y, (s) => Math.cos(W * s), 0, 2.2, C.ort, 2.4);
    kurve(c, X, Y, (s) => -0.8 * Math.sin(W * s), 0, 2.2, C.v, 2.2);
    kurve(c, X, Y, (s) => -0.6 * Math.cos(W * s), 0, 2.2, C.a, 2.2);
    for (const s of [0.5, 1, 1.5, 2]) linie(c, [[X(s), b.y0 + 10], [X(s), b.y1]], C.linie_2, 1, [3, 4]);
    f(c, "x(t)", X(0.08), Y(1.08), C.ort, "left", 14);
    f(c, "v(t)", X(0.27), Y(-0.98), C.v, "center", 14);
    f(c, "a(t)", X(1.0), Y(-0.78), C.a, "center", 14);
    marke(c, X(1), Y(0), "T");
    t(c, "a ist gegenphasig zu x", w * 0.1, h * 0.03, { farbe: C.text_2 });
  },

  // Potentialminimum und Parabelnäherung
  taylor(c, w, h) {
    const b = { x0: w * 0.08, x1: w * 0.94, y0: h * 0.08, y1: h * 0.9 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 4, ymin: -1.1, ymax: 1 }, { xl: "x", yl: "U" });
    const U = (x) => 1 / (x * x) - 2 / x; // Minimum bei x = 1
    kurve(c, X, Y, U, 0.6, 4, C.energie, 2.4);
    kurve(c, X, Y, (x) => -1 + (x - 1) ** 2, 0.15, 1.9, C.text_2, 1.6, [6, 4]);
    linie(c, [[X(1), Y(-1)], [X(1), b.y1]], C.text_3, 1, [3, 3]);
    marke(c, X(1), b.y1, "x_0");
    linie(c, [[X(0.78), Y(-0.9)], [X(1.27), Y(-0.9)]], C.ort, 2);
    t(c, "kleine Schwingung", X(1.3), Y(-0.75), { farbe: C.ort });
    t(c, "U(x)", X(3.2), Y(-0.42), { farbe: C.energie });
    t(c, "Parabel ½U''(x₀)(x−x₀)²", X(1.75), Y(0.55), { farbe: C.text_2 });
  },

  // Gleiche Frequenz, verschiedene Anfangsbedingungen
  anfang(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.94, y0: h * 0.08, y1: h * 0.9 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 2, ymin: -1.25, ymax: 1.25 }, { xl: "t", yl: "x" });
    const W = 2 * Math.PI;
    kurve(c, X, Y, (s) => Math.cos(W * s), 0, 2, C.ort, 2.2);
    kurve(c, X, Y, (s) => 0.6 * Math.sin(W * s), 0, 2, C.v, 2.2);
    kurve(c, X, Y, (s) => 1.1 * Math.sin(W * s + 0.7), 0, 2, C.dreh, 2.2, [6, 4]);
    punkt(c, X(0), Y(1), C.ort); punkt(c, X(0), Y(0), C.v); punkt(c, X(0), Y(1.1 * Math.sin(0.7)), C.dreh);
    t(c, "alle mit derselben Periode T = 2π/ω₀", w * 0.2, h * 0.03, { farbe: C.text_2 });
  },

  // Energie im Lauf der Zeit
  energie(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.94, y0: h * 0.1, y1: h * 0.88 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 1.5, ymin: 0, ymax: 1.25 }, { xl: "t", yl: "E" });
    const W = 2 * Math.PI;
    kurve(c, X, Y, (s) => Math.cos(W * s) ** 2, 0, 1.5, C.ort, 2.2);
    kurve(c, X, Y, (s) => Math.sin(W * s) ** 2, 0, 1.5, C.a, 2.2);
    linie(c, [[X(0), Y(1)], [X(1.5), Y(1)]], C.text, 2);
    t(c, "E_pot", X(0.03), Y(1.14), { farbe: C.ort });
    t(c, "E_kin", X(0.25), Y(1.14), { farbe: C.a });
    t(c, "E = ½DA₀² = const", X(0.8), Y(1.14), { farbe: C.text });
    marke(c, X(0.5), b.y1, "T/2");
  },

  // Gedämpfte Schwingung mit Hüllkurve
  huelle(c, w, h) {
    const b = { x0: w * 0.08, x1: w * 0.94, y0: h * 0.08, y1: h * 0.92 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 6, ymin: -1.15, ymax: 1.15 }, { xl: "t", yl: "x" });
    const d = 0.35, om = 2 * Math.PI * 0.9;
    kurve(c, X, Y, (s) => Math.exp(-d * s), 0, 6, C.text_3, 1.4, [5, 4]);
    kurve(c, X, Y, (s) => -Math.exp(-d * s), 0, 6, C.text_3, 1.4, [5, 4]);
    kurve(c, X, Y, (s) => Math.exp(-d * s) * Math.cos(om * s), 0, 6, C.ort, 2.2, null, 600);
    f(c, "A e^{−δt}", X(1.5), Y(Math.exp(-d * 1.5)) - 14, C.text_2, "left", 14);
    linie(c, [[X(1 / d), Y(0)], [X(1 / d), Y(Math.exp(-1))]], C.text_3, 1, [3, 3]);
    marke(c, X(1 / d), Y(0), "1/δ");
  },

  // Drei Fälle der Dämpfung
  dreifaelle(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.94, y0: h * 0.08, y1: h * 0.9 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 6, ymin: -0.7, ymax: 1.1 }, { xl: "t", yl: "x" });
    const w0 = 2;
    const schwing = (s) => { const d = 0.3, om = Math.sqrt(w0 * w0 - d * d); return Math.exp(-d * s) * (Math.cos(om * s) + d / om * Math.sin(om * s)); };
    const grenz = (s) => Math.exp(-w0 * s) * (1 + w0 * s);
    const kriech = (s) => { const d = 5, k = Math.sqrt(d * d - w0 * w0); return ((k + d) / (2 * k)) * Math.exp((-d + k) * s) + ((k - d) / (2 * k)) * Math.exp((-d - k) * s); };
    kurve(c, X, Y, schwing, 0, 6, C.ort, 2.2, null, 500);
    kurve(c, X, Y, grenz, 0, 6, C.text, 2.4);
    kurve(c, X, Y, kriech, 0, 6, C.a, 2.2);
    [["Schwingfall ξ < 1", C.ort], ["Grenzfall ξ = 1", C.text], ["Kriechfall ξ > 1", C.a]].forEach(([s, farbe], i) => {
      const y = Y(1.02) + i * 20;
      linie(c, [[X(3.6), y], [X(4.0), y]], farbe, 2.4);
      t(c, s, X(4.1), y, { farbe });
    });
  },

  // Amplitudenresonanz
  resonanz(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.94, y0: h * 0.08, y1: h * 0.88 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 2.5, ymin: 0, ymax: 5.4 }, { xl: "η", yl: "A_{os}/x_{st}" });
    const farben = [C.F, C.ort, C.v, C.text_3];
    [0.1, 0.2, 0.4, 1].forEach((xi, i) => {
      kurve(c, X, Y, (e) => 1 / Math.sqrt((1 - e * e) ** 2 + 4 * xi * xi * e * e), 0, 2.5, farben[i], 2.2, null, 400);
      const em = Math.sqrt(Math.max(0, 1 - 2 * xi * xi)), Am = 1 / Math.sqrt((1 - em * em) ** 2 + 4 * xi * xi * em * em);
      t(c, "ξ = " + xi, X(Math.max(em, 0.05)) + 8, Y(Math.min(Am, 5.2)) - 2, { farbe: farben[i] });
    });
    linie(c, [[X(1), b.y0 + 10], [X(1), b.y1]], C.text_3, 1, [3, 3]);
    marke(c, X(1), b.y1, "1");
    marke(c, b.x0, Y(1), "1", { lage: "links" });
  },

  // Phase gegen Frequenz
  phase(c, w, h) {
    const b = { x0: w * 0.14, x1: w * 0.94, y0: h * 0.08, y1: h * 0.86 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 2.5, ymin: -Math.PI * 1.08, ymax: 0.15 }, { xl: "η", yl: "φ_0" });
    const farben = [C.F, C.ort, C.v, C.text_3];
    [0.1, 0.2, 0.4, 1].forEach((xi, i) => kurve(c, X, Y, (e) => -Math.atan2(2 * xi * e, 1 - e * e), 0, 2.5, farben[i], 2.2, null, 400));
    linie(c, [[b.x0, Y(-Math.PI / 2)], [b.x1, Y(-Math.PI / 2)]], C.text_3, 1, [3, 3]);
    linie(c, [[b.x0, Y(-Math.PI)], [b.x1, Y(-Math.PI)]], C.text_3, 1, [3, 3]);
    marke(c, b.x0, Y(-Math.PI / 2), "−π/2", { lage: "links" }); marke(c, b.x0, Y(-Math.PI), "−π", { lage: "links" });
    marke(c, X(1), Y(0), "1");
    t(c, "in Phase", X(1.15), Y(-0.3), { farbe: C.text_2 });
    t(c, "gegenphasig", X(2.45), Y(-Math.PI) + 14, { farbe: C.text_2, ausr: "right" });
  },

  // Leistungsresonanz und Halbwertsbreite
  leistung(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.94, y0: h * 0.08, y1: h * 0.86 };
    const { X, Y } = achsen(c, b, { xmin: 0.4, xmax: 1.6, ymin: 0, ymax: 1.15 }, { xl: "Ω", yl: "P̄" });
    const xi = 0.08, P = (e) => (4 * xi * xi * e * e) / ((1 - e * e) ** 2 + 4 * xi * xi * e * e);
    const pts = []; for (let i = 0; i <= 300; i++) { const e = 0.4 + 1.2 * i / 300; pts.push([X(e), Y(P(e))]); }
    kurve(c, X, Y, P, 0.4, 1.6, C.energie, 2.4, null, 400);
    const e1 = Math.sqrt(1 + xi * xi) - xi, e2 = Math.sqrt(1 + xi * xi) + xi;
    linie(c, [[X(e1), Y(0.5)], [X(e2), Y(0.5)]], C.text, 1.6);
    linie(c, [[X(e1), Y(0.5)], [X(e1), b.y1]], C.text_3, 1, [3, 3]); linie(c, [[X(e2), Y(0.5)], [X(e2), b.y1]], C.text_3, 1, [3, 3]);
    f(c, "ΔΩ = 2δ", X(e2) + 8, Y(0.5), C.text, "left", 14);
    marke(c, X(1), b.y1, "ω_0");
    t(c, "Q = ω₀/ΔΩ: je schmaler, desto höher die Güte", w * 0.2, h * 0.03, { farbe: C.text_2 });
  },

  // Zeigeraddition bei gleicher Frequenz
  zeiger(c, w, h) {
    const O = [w * 0.2, h * 0.72], L1 = w * 0.36, L2 = w * 0.26, a1 = -0.35, a2 = -1.35;
    pfeil(c, O[0] - 20, O[1], w * 0.96, O[1], C.text_3, 1.1, 7);
    pfeil(c, O[0], O[1] + 20, O[0], h * 0.04, C.text_3, 1.1, 7);
    const P1 = [O[0] + L1 * Math.cos(a1), O[1] + L1 * Math.sin(a1)];
    const P = [P1[0] + L2 * Math.cos(a2), P1[1] + L2 * Math.sin(a2)];
    pfeil(c, O[0], O[1], P1[0], P1[1], C.ort, 2.2);
    pfeil(c, P1[0], P1[1], P[0], P[1], C.v, 2.2);
    pfeil(c, O[0], O[1], P[0], P[1], C.text, 2.6);
    linie(c, [[O[0], O[1]], [O[0] + L2 * Math.cos(a2), O[1] + L2 * Math.sin(a2)], P], C.text_3, 1, [3, 3]);
    f(c, "A_1", (O[0] + P1[0]) / 2 + 4, (O[1] + P1[1]) / 2 + 14, C.ort, "center");
    f(c, "A_2", (P1[0] + P[0]) / 2 + 14, (P1[1] + P[1]) / 2, C.v, "left");
    f(c, "A", (O[0] + P[0]) / 2 - 12, (O[1] + P[1]) / 2, C.text, "right");
    bogen(c, O[0], O[1], 30, a1, 0, C.text_2, 1.2); f(c, "φ_1", O[0] + 36, O[1] - 8, C.text_2, "left", 13);
    t(c, "alle Zeiger drehen gemeinsam mit ω", w * 0.04, h * 0.95, { farbe: C.text_2 });
  },

  // Schwebung
  schwebung(c, w, h) {
    const b = { x0: w * 0.06, x1: w * 0.95, y0: h * 0.08, y1: h * 0.92 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 10, ymin: -2.3, ymax: 2.3 }, { xl: "t", yl: "x" });
    const w1 = 2 * Math.PI * 2.0, w2 = 2 * Math.PI * 2.2, dw = (w2 - w1) / 2, wm = (w1 + w2) / 2;
    kurve(c, X, Y, (s) => 2 * Math.cos(dw * s), 0, 10, C.text_3, 1.4, [5, 4]);
    kurve(c, X, Y, (s) => -2 * Math.cos(dw * s), 0, 10, C.text_3, 1.4, [5, 4]);
    kurve(c, X, Y, (s) => Math.cos(w1 * s) + Math.cos(w2 * s), 0, 10, C.ort, 1.6, null, 1600);
    linie(c, [[X(0), Y(2.15)], [X(5), Y(2.15)]], C.text, 1.2);
    linie(c, [[X(0), Y(2.05)], [X(0), Y(2.25)]], C.text, 1.2); linie(c, [[X(5), Y(2.05)], [X(5), Y(2.25)]], C.text, 1.2);
    t(c, "Schwebungsperiode 2π/|ω₁ − ω₂|", X(5.2), Y(2.15), { farbe: C.text });
  },

  // Normalmoden zweier gekoppelter Pendel
  moden(c, w, h) {
    const halb = w / 2;
    [0, 1].forEach((i) => {
      const y0 = h * 0.12, L = h * 0.58, d = halb * 0.36, cx = halb * (i + 0.5), a = 0.22;
      linie(c, [[cx - d - 24, y0], [cx + d + 24, y0]], C.text_3, 2);
      const A1 = [cx - d / 2, y0], A2 = [cx + d / 2, y0];
      const s1 = i === 0 ? 1 : -1, s2 = 1;
      const P1 = [A1[0] + s1 * L * Math.sin(a), y0 + L * Math.cos(a)], P2 = [A2[0] + s2 * L * Math.sin(a), y0 + L * Math.cos(a)];
      linie(c, [A1, P1], C.text_2, 1.4); linie(c, [A2, P2], C.text_2, 1.4);
      linie(c, [[A1[0], y0], [A1[0], y0 + L]], C.linie_2, 1, [3, 3]); linie(c, [[A2[0], y0], [A2[0], y0 + L]], C.linie_2, 1, [3, 3]);
      const F1 = [A1[0] + s1 * L * 0.6 * Math.sin(a), y0 + L * 0.6 * Math.cos(a)], F2 = [A2[0] + s2 * L * 0.6 * Math.sin(a), y0 + L * 0.6 * Math.cos(a)];
      const n = 14, q = []; for (let k = 0; k <= n; k++) { const s = k / n; q.push([F1[0] + (F2[0] - F1[0]) * s, F1[1] + (k % 2 ? 4 : -4) * (k > 0 && k < n ? 1 : 0)]); }
      linie(c, q, C.text_3, 1.2);
      kreis(c, P1[0], P1[1], 10, C.koerper, C.koerper_rand, 1.4); kreis(c, P2[0], P2[1], 10, C.koerper, C.koerper_rand, 1.4);
      t(c, i ? "gegenphasig" : "gleichphasig", cx, h * 0.88, { ausr: "center", farbe: C.text, gew: 600 });
      f(c, i ? "ω^2 = ω_0^2 + 2D/m" : "ω = ω_0", cx, h * 0.97, C.text_2, "center", 13);
    });
  },
  // Momentane Bahn des Schwerpunkts bei zwei senkrechten Schwingungen; die Phasendifferenz wächst langsam
  lissajous(c, w, h) {
    const n = 3, bw = w / n;
    const fall = [[0, "Δφ = 0", "t = 0"], [Math.PI / 2, "Δφ = π/2", "t = 6.4 s"], [Math.PI, "Δφ = π", "t = 12.9 s"]];
    fall.forEach(([dphi, oben, unten], i) => {
      const cx = bw * (i + 0.5), rx = bw * 0.32, ry = Math.min(rx * 0.8, (h - 80) / 2), cy = (42 + h - 38) / 2;
      linie(c, [[cx - rx - 8, cy], [cx + rx + 8, cy]], C.text_3, 1);
      linie(c, [[cx, cy + ry + 10], [cx, cy - ry - 12]], C.text_3, 1);
      linie(c, [[cx - rx, cy - ry], [cx + rx, cy - ry], [cx + rx, cy + ry], [cx - rx, cy + ry], [cx - rx, cy - ry]], C.hilf, 1, [4, 4]);
      const pts = [];
      for (let k = 0; k <= 200; k++) { const s0 = 2 * Math.PI * k / 200; pts.push([cx + rx * Math.sin(s0), cy - ry * Math.sin(s0 - dphi)]); }
      linie(c, pts, C.ort, 2.4);
      if (w > 560) {
        f(c, "x", cx + rx + 8, cy + 14, C.text_2, "left", 13);
        f(c, "y", cx + 7, cy - ry - 12, C.text_2, "left", 13);
      }
      t(c, oben, cx, 12, { ausr: "center", farbe: C.text, gew: 600 });
      t(c, unten, cx, h - 12, { ausr: "center", farbe: C.text_2 });
    });
  },
};
