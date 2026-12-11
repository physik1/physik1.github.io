// Abbildungen zu Kapitel 3: Dynamik
import { C, pfeil, kreis, feder, f, t, linie, flaeche, punkt, bogen, kurve, achsen, marke, rechteck } from "./_z.js";

export default {
  // Zwei Inertialsysteme, Galilei-Transformation
  galilei(c, w, h) {
    const O = [w * 0.1, h * 0.86], O2 = [w * 0.42, h * 0.7];
    const ach = (P, L, farbe, n) => {
      pfeil(c, P[0], P[1], P[0] + L, P[1], farbe, 1.4, 7);
      pfeil(c, P[0], P[1], P[0], P[1] - L * 0.62, farbe, 1.4, 7);
      f(c, "x" + n, P[0] + L, P[1] + 14, farbe, "right", 14);
      f(c, "y" + n, P[0] + 8, P[1] - L * 0.6, farbe, "left", 14);
    };
    ach(O, w * 0.85, C.text_3, ""); ach(O2, w * 0.5, C.ort, "'");
    f(c, "S", O[0] - 6, O[1] + 12, C.text_2, "right", 14);
    f(c, "S'", O2[0] - 6, O2[1] + 14, C.ort, "right", 14);
    const P = [w * 0.78, h * 0.2];
    pfeil(c, O[0], O[1], O2[0], O2[1], C.text_2, 1.8);
    pfeil(c, O[0], O[1], P[0], P[1], C.text, 2.2);
    pfeil(c, O2[0], O2[1], P[0], P[1], C.ort, 2.2);
    punkt(c, P[0], P[1]);
    f(c, "P", P[0] + 8, P[1] - 4, C.text, "left");
    f(c, "r", (O[0] + P[0]) / 2 - 8, (O[1] + P[1]) / 2 - 6, C.text, "right");
    f(c, "r'", (O2[0] + P[0]) / 2 + 10, (O2[1] + P[1]) / 2 + 6, C.ort, "left");
    f(c, "ut", (O[0] + O2[0]) / 2 + 10, (O[1] + O2[1]) / 2 + 16, C.text_2, "left");
    pfeil(c, O2[0] + 4, O2[1] + 18, O2[0] + w * 0.16, O2[1] + 18, C.v, 2);
    f(c, "u", O2[0] + w * 0.16 + 6, O2[1] + 18, C.v, "left");
  },

  // Kraftstoss: Fläche unter F(t)
  kraftstoss(c, w, h) {
    const b = { x0: w * 0.12, x1: w * 0.92, y0: h * 0.1, y1: h * 0.82 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 1, ymin: 0, ymax: 1 }, { xl: "t", yl: "F" });
    const F = (s) => (s > 0.2 && s < 0.7 ? Math.sin(Math.PI * (s - 0.2) / 0.5) ** 2 * 0.9 : 0);
    const pts = [[X(0.2), Y(0)]]; for (let i = 0; i <= 80; i++) { const s = 0.2 + 0.5 * i / 80; pts.push([X(s), Y(F(s))]); } pts.push([X(0.7), Y(0)]);
    flaeche(c, pts, C.F, 0.13);
    kurve(c, X, Y, F, 0, 1, C.F, 2.4);
    const Fm = 0.45;
    linie(c, [[X(0.2), Y(Fm)], [X(0.7), Y(Fm)]], C.text_2, 1.2, [5, 4]);
    f(c, "Δp = ∫F dt", X(0.45), Y(0.18), C.F, "center", 14);
    t(c, "mittlere Kraft", X(0.72), Y(Fm), { farbe: C.text_2 });
    marke(c, X(0.2), b.y1, "t_1"); marke(c, X(0.7), b.y1, "t_2");
  },

  // Hookesches Gesetz: Federkraft gegen Auslenkung
  hooke(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.92, y0: h * 0.08, y1: h * 0.92 };
    const { X, Y } = achsen(c, b, { xmin: -1, xmax: 1, ymin: -1, ymax: 1 }, { xl: "x", yl: "F" });
    kurve(c, X, Y, (x) => -0.8 * x, -0.95, 0.95, C.F, 2.4);
    kurve(c, X, Y, (x) => -0.8 * x - 0.9 * x ** 3, -0.95, 0.95, C.text_3, 1.4, [5, 4]);
    f(c, "F = −Dx", X(-0.62), Y(0.7), C.F, "left", 14);
    t(c, "linearer Bereich", X(-0.92), Y(-0.15), { farbe: C.text_2 });
    t(c, "reale Feder (gestrichelt)", X(0.08), Y(-0.92), { farbe: C.text_3 });
    t(c, "gedehnt: Kraft zurück", X(0.95), Y(0.22), { ausr: "right", farbe: C.text_3 });
  },

  // Reibungskraft gegen angreifende Kraft
  reibung(c, w, h) {
    const b = { x0: w * 0.12, x1: w * 0.92, y0: h * 0.1, y1: h * 0.84 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 1, ymin: 0, ymax: 1 }, { xl: "F", yl: "F_R" });
    const xh = 0.5, H = 0.8, G = 0.55;
    linie(c, [[X(0), Y(0)], [X(xh), Y(H)]], C.F, 2.4);
    linie(c, [[X(xh), Y(H)], [X(xh), Y(G)]], C.F, 1.4, [3, 3]);
    linie(c, [[X(xh), Y(G)], [X(1), Y(G)]], C.F, 2.4);
    linie(c, [[X(0), Y(H)], [X(xh), Y(H)]], C.text_3, 1, [3, 3]);
    linie(c, [[X(0), Y(G)], [X(xh), Y(G)]], C.text_3, 1, [3, 3]);
    marke(c, b.x0, Y(H), "μ_HF_N", { lage: "links" });
    marke(c, b.x0, Y(G), "μ_GF_N", { lage: "links" });
    t(c, "Haften", X(0.12), Y(0.12), { farbe: C.text_2 });
    t(c, "Gleiten", X(0.72), Y(G) - 14, { farbe: C.text_2 });
  },

  // Fallgeschwindigkeit mit Reibung
  fallv(c, w, h) {
    const b = { x0: w * 0.12, x1: w * 0.92, y0: h * 0.1, y1: h * 0.84 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 5, ymin: 0, ymax: 1.4 }, { xl: "t", yl: "v" });
    linie(c, [[X(0), Y(1)], [X(5), Y(1)]], C.text_3, 1.2, [5, 4]);
    kurve(c, X, Y, (s) => s, 0, 1.4, C.text_3, 1.6);
    kurve(c, X, Y, (s) => 1 - Math.exp(-s), 0, 5, C.v, 2.4);
    kurve(c, X, Y, (s) => Math.tanh(s), 0, 5, C.ort, 2.4, [7, 4]);
    marke(c, b.x0, Y(1), "v_∞", { lage: "links" });
    t(c, "ohne Reibung", X(1.42), Y(1.32), { farbe: C.text_3 });
    t(c, "F_R ∝ v", X(2.6), Y(0.82), { farbe: C.v });
    t(c, "F_R ∝ v² (gestrichelt)", X(2.6), Y(1.1), { farbe: C.ort });
  },

  // Auftrieb: Druckkräfte auf einen eingetauchten Quader
  auftrieb(c, w, h) {
    const sp = h * 0.18;
    flaeche(c, [[0, sp], [w, sp], [w, h], [0, h]], C.ort, 0.08);
    linie(c, [[0, sp], [w, sp]], C.ort, 1.4);
    const x0 = w * 0.32, x1 = w * 0.62, y0 = h * 0.4, y1 = h * 0.72;
    rechteck(c, x0, y0, x1 - x0, y1 - y0, C.koerper, C.koerper_rand, 3);
    const n = 4;
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * (i + 0.5) / n;
      pfeil(c, x, y0 - 30, x, y0 - 2, C.F, 1.8, 7);
      pfeil(c, x, y1 + 46, x, y1 + 2, C.F, 2.4, 8);
    }
    for (const y of [y0 + 12, (y0 + y1) / 2, y1 - 12]) {
      const L = 14 + 22 * (y - y0) / (y1 - y0);
      pfeil(c, x0 - L - 4, y, x0 - 2, y, C.F, 1.4, 6);
      pfeil(c, x1 + L + 4, y, x1 + 2, y, C.F, 1.4, 6);
    }
    f(c, "p_1A", x1 + 40, y0 - 18, C.F, "left", 14);
    f(c, "p_2A > p_1A", x1 + 40, y1 + 26, C.F, "left", 14);
    f(c, "F_A = ρ_{Fl}gV", w * 0.04, h * 0.08, C.text, "left", 15);
    t(c, "Seitenkräfte heben sich auf", w * 0.04, h * 0.95, { farbe: C.text_3 });
  },

  // Personenwaage im Aufzug
  aufzug(c, w, h) {
    const n = 3, bw = w / n;
    const faelle = [["a nach oben", 1.35, 1], ["a = 0", 1, 0], ["a nach unten", 0.65, -1]];
    faelle.forEach(([titel, fakt, ar], i) => {
      const x = i * bw + bw / 2, y0 = h * 0.12, y1 = h * 0.82, kb = bw * 0.62;
      rechteck(c, x - kb / 2, y0, kb, y1 - y0, null, C.text_3, 6, 1.4);
      rechteck(c, x - kb * 0.3, y1 - 12, kb * 0.6, 10, C.flaeche_2, C.text_3, 3, 1);
      kreis(c, x, y1 - 64, 11, C.koerper, C.koerper_rand, 1.4);
      rechteck(c, x - 9, y1 - 52, 18, 38, C.koerper, C.koerper_rand, 5, 1.4);
      pfeil(c, x - 4, y1 - 46, x - 4, y1 - 46 + 30, C.F, 2, 7);
      pfeil(c, x + 4, y1 - 14, x + 4, y1 - 14 - 30 * fakt, C.F, 2, 7);
      if (ar) pfeil(c, x + kb / 2 + 8, (y0 + y1) / 2 + 18 * ar, x + kb / 2 + 8, (y0 + y1) / 2 - 18 * ar, C.a, 2, 7);
      t(c, titel, x, h * 0.06, { ausr: "center", farbe: C.text_2 });
      t(c, "Waage: " + (fakt > 1 ? "mehr" : fakt < 1 ? "weniger" : "mg"), x, h * 0.92, { ausr: "center", farbe: C.text, gew: 550 });
    });
  },

  // Rotierende Scheibe: Inertialsystem und mitrotierendes System
  rotierend(c, w, h) {
    const halb = w / 2;
    [0, 1].forEach((i) => {
      const M = [halb * i + halb / 2, h * 0.5], R = Math.min(halb, h) * 0.36;
      kreis(c, M[0], M[1], R, C.flaeche_2, C.text_3, 1.2);
      punkt(c, M[0], M[1], C.text);
      const P = [M[0] + R * 0.7, M[1]];
      linie(c, [M, P], C.text_2, 1.4);
      kreis(c, P[0], P[1], 7, C.koerper, C.koerper_rand, 1.4);
      if (i === 0) {
        pfeil(c, P[0], P[1], P[0] - R * 0.45, P[1], C.F, 2.2);
        pfeil(c, P[0], P[1] - 10, P[0], P[1] - R * 0.55, C.v, 2);
        f(c, "F_Z", P[0] - R * 0.45, P[1] + 16, C.F, "center", 14);
        f(c, "v", P[0] + 8, P[1] - R * 0.5, C.v, "left");
        bogen(c, M[0], M[1], R + 10, -2.4, -1.2, C.dreh, 1.6);
        t(c, "von aussen: beschleunigt", M[0], h * 0.94, { ausr: "center", farbe: C.text_2 });
      } else {
        pfeil(c, P[0], P[1], P[0] - R * 0.45, P[1], C.F, 2.2);
        pfeil(c, P[0], P[1], P[0] + R * 0.45, P[1], C.text_2, 2.2);
        f(c, "F_Z", P[0] - R * 0.45, P[1] + 16, C.F, "center", 14);
        f(c, "mω^2r", P[0] + R * 0.1, P[1] - 18, C.text_2, "center", 14);
        t(c, "mitrotierend: in Ruhe", M[0], h * 0.94, { ausr: "center", farbe: C.text_2 });
      }
      t(c, i ? "Rotierendes System" : "Inertialsystem", M[0], h * 0.06, { ausr: "center", farbe: C.text, gew: 600 });
    });
    linie(c, [[halb, h * 0.12], [halb, h * 0.88]], C.linie_2, 1);
  },

  // Corioliskraft auf der Erde
  coriolis(c, w, h) {
    const M = [w * 0.42, h * 0.52], R = Math.min(w * 0.36, h * 0.42);
    kreis(c, M[0], M[1], R, C.flaeche_2, C.text_3, 1.2);
    for (const lat of [-60, -30, 0, 30, 60]) {
      const y = M[1] - R * Math.sin(lat * Math.PI / 180), rx = R * Math.cos(lat * Math.PI / 180);
      c.save(); c.strokeStyle = lat ? C.linie_2 : C.text_3; c.lineWidth = 1; c.beginPath(); c.ellipse(M[0], y, rx, rx * 0.12, 0, 0, Math.PI); c.stroke(); c.restore();
    }
    pfeil(c, M[0], M[1] + R + 16, M[0], M[1] - R - 26, C.dreh, 2, 9);
    f(c, "ω", M[0] + 8, M[1] - R - 22, C.dreh, "left", 15);
    // Bewegung nach Norden, Ablenkung nach rechts (Osten) auf der Nordhalbkugel
    const n0 = [M[0] - R * 0.25, M[1] - R * 0.2];
    const pts = []; for (let i = 0; i <= 30; i++) { const s = i / 30; pts.push([n0[0] + R * 0.35 * s * s, n0[1] - R * 0.45 * s]); }
    linie(c, pts, C.v, 2.2); const e = pts[pts.length - 1], v = pts[pts.length - 3];
    pfeil(c, v[0], v[1], e[0] + (e[0] - v[0]) * 2, e[1] + (e[1] - v[1]) * 2, C.v, 2.2);
    const s0 = [M[0] - R * 0.25, M[1] + R * 0.2];
    const pts2 = []; for (let i = 0; i <= 30; i++) { const s = i / 30; pts2.push([s0[0] + R * 0.35 * s * s, s0[1] + R * 0.45 * s]); }
    linie(c, pts2, C.v, 2.2); const e2 = pts2[pts2.length - 1], v2 = pts2[pts2.length - 3];
    pfeil(c, v2[0], v2[1], e2[0] + (e2[0] - v2[0]) * 2, e2[1] + (e2[1] - v2[1]) * 2, C.v, 2.2);
    t(c, "Norden: rechts", M[0] + R + 8, M[1] - R * 0.5, { farbe: C.text_2 });
    t(c, "Süden: links", M[0] + R + 8, M[1] + R * 0.5, { farbe: C.text_2 });
  },

  // Gravitationsfeld der Erde und g(r)
  feld(c, w, h) {
    const M = [w * 0.5, h * 0.5], R = Math.min(w, h) * 0.16;
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, r1 = R * 2.9, r0 = R * 1.12;
      pfeil(c, M[0] + r1 * Math.cos(a), M[1] + r1 * Math.sin(a), M[0] + r0 * Math.cos(a), M[1] + r0 * Math.sin(a), C.F, 1.4, 7);
    }
    for (const r of [1.6, 2.3]) kreis(c, M[0], M[1], R * r, null, C.linie_2, 1);
    kreis(c, M[0], M[1], R, C.koerper, C.koerper_rand, 1.4);
    f(c, "M", M[0], M[1], C.koerper_rand, "center", 15);
    t(c, "Feldlinien zeigen zur Masse", w * 0.02, h * 0.05, { farbe: C.text_2 });
    t(c, "Dichte der Linien ∝ 1/r²", w * 0.02, h * 0.95, { farbe: C.text_3 });
  },
  gvonr(c, w, h) {
    const b = { x0: w * 0.12, x1: w * 0.92, y0: h * 0.1, y1: h * 0.82 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 4, ymin: 0, ymax: 1.15 }, { xl: "r", yl: "g" });
    kurve(c, X, Y, (r) => r, 0, 1, C.F, 2.4);
    kurve(c, X, Y, (r) => 1 / (r * r), 1, 4, C.F, 2.4);
    linie(c, [[X(1), b.y1], [X(1), Y(1)]], C.text_3, 1, [3, 3]);
    marke(c, X(1), b.y1, "R");
    marke(c, b.x0, Y(1), "g_0", { lage: "links" });
    t(c, "innen ∝ r", X(0.12), Y(0.75), { farbe: C.text_2 });
    t(c, "aussen ∝ 1/r²", X(1.6), Y(0.55), { farbe: C.text_2 });
  },
  // Beispiel: zwei Seile an einer Kiste (Draufsicht)
  zweiseile(c, w, h) {
    const K = [w * 0.16, h * 0.5], L = Math.min(w * 0.36, h * 0.72), a = Math.PI / 6;
    c.save(); c.translate(K[0], K[1]);
    flaeche(c, [[-26, -20], [26, -20], [26, 20], [-26, 20]], C.koerper, 1, C.koerper_rand);
    c.restore();
    const F1 = [L * Math.cos(a), -L * Math.sin(a)], F2 = [L * Math.cos(a), L * Math.sin(a)];
    linie(c, [K, [K[0] + w * 0.6, K[1]]], C.text_3, 1, [4, 4]);
    pfeil(c, K[0], K[1], K[0] + F1[0], K[1] + F1[1], C.F, 2.2);
    pfeil(c, K[0], K[1], K[0] + F2[0], K[1] + F2[1], C.F, 2.2);
    linie(c, [[K[0] + F1[0], K[1] + F1[1]], [K[0] + F1[0], K[1]]], C.text_3, 1, [3, 3]);
    linie(c, [[K[0] + F2[0], K[1] + F2[1]], [K[0] + F2[0], K[1]]], C.text_3, 1, [3, 3]);
    pfeil(c, K[0], K[1], K[0] + 2 * F1[0], K[1], C.F, 3);
    f(c, "F_1", K[0] + F1[0] + 6, K[1] + F1[1] - 6, C.F, "left");
    f(c, "F_2", K[0] + F2[0] + 6, K[1] + F2[1] + 8, C.F, "left");
    f(c, "F_{res}", K[0] + 2 * F1[0] - 4, K[1] - 14, C.F, "right");
    bogen(c, K[0], K[1], 46, -a, a, C.text_2, 1.2);
    f(c, "60°", K[0] + 52, K[1] - 22, C.text_2, "left", 13);
  },

  // Beispiel: Auto in der Kurve (Draufsicht)
  kurve(c, w, h) {
    const M = [w * 0.22, h * 0.5], R = Math.min(w * 0.55, h * 0.42);
    bogen(c, M[0], M[1], R - 14, -1.1, 1.1, C.text_3, 1.2);
    bogen(c, M[0], M[1], R + 14, -1.1, 1.1, C.text_3, 1.2);
    punkt(c, M[0], M[1], C.text);
    const P = [M[0] + R, M[1]];
    linie(c, [M, P], C.text_3, 1, [4, 4]);
    f(c, "R", (M[0] + P[0]) / 2, M[1] + 14, C.text_2, "center");
    c.save(); c.translate(P[0], P[1]);
    flaeche(c, [[-9, -16], [9, -16], [9, 16], [-9, 16]], C.koerper, 1, C.koerper_rand);
    c.restore();
    pfeil(c, P[0] - 12, P[1], P[0] - R * 0.5, P[1], C.F, 2.4);
    f(c, "F_{Haft}", P[0] - R * 0.5 + 2, P[1] - 14, C.F, "left");
    pfeil(c, P[0], P[1] - 18, P[0], P[1] - h * 0.36, C.v, 2.2);
    f(c, "v", P[0] + 8, P[1] - h * 0.33, C.v, "left");
    t(c, "Mittelpunkt", M[0], M[1] + 18, { ausr: "center", farbe: C.text_3 });
  },

  // Beispiel: Pfefferkorn in Öl
  pfefferkorn(c, w, h) {
    const hb = h * 0.52;
    // Ölbad mit Bahn
    flaeche(c, [[0, 16], [w, 16], [w, hb], [0, hb]], C.ort, 0.07);
    linie(c, [[0, 16], [w, 16]], C.ort, 1.2);
    const tau = 1, vxa = 1.2, vs = 0.5;
    const X = (s) => w * 0.06 + w * 0.62 * vxa * tau * (1 - Math.exp(-s / tau)) / (vxa * tau);
    const Z = (s) => 16 + (hb - 26) * (vs * (s - tau * (1 - Math.exp(-s / tau)))) / (vs * (5 - tau * (1 - Math.exp(-5 / tau))));
    const pts = []; for (let i = 0; i <= 80; i++) { const s = 5 * i / 80; pts.push([X(s), Z(s)]); }
    linie(c, pts, C.text_3, 1.4, [4, 4]);
    const s0 = 1.5, P = [X(s0), Z(s0)];
    const vx = Math.exp(-s0), vz = 1 - Math.exp(-s0), Lv = 46;
    kreis(c, P[0], P[1], 6, C.koerper, C.koerper_rand, 1.4);
    pfeil(c, P[0], P[1] + 8, P[0], P[1] + 44, C.F, 2);
    pfeil(c, P[0], P[1], P[0] - vx * Lv, P[1] - vz * Lv * 0.7, C.dreh, 2);
    pfeil(c, P[0], P[1], P[0] + vx * Lv, P[1] + vz * Lv * 0.7, C.v, 2);
    f(c, "F_G − F_A", P[0] + 8, P[1] + 40, C.F, "left", 13);
    f(c, "F_R", P[0] - vx * Lv - 4, P[1] - vz * Lv * 0.7 - 8, C.dreh, "right", 13);
    f(c, "v", P[0] + vx * Lv + 4, P[1] + vz * Lv * 0.7 + 2, C.v, "left", 13);
    t(c, "Öl", w * 0.95, 30, { ausr: "right", farbe: C.ort });
    // Geschwindigkeiten
    const b = { x0: w * 0.17, x1: w * 0.92, y0: hb + 24, y1: h * 0.93 };
    const A = achsen(c, b, { xmin: 0, xmax: 5, ymin: 0, ymax: 1.25 }, { xl: "t", yl: "" });
    kurve(c, A.X, A.Y, (s) => Math.exp(-s), 0, 5, C.v, 2.2);
    kurve(c, A.X, A.Y, (s) => 0.6 * (1 - Math.exp(-s)), 0, 5, C.ort, 2.2);
    linie(c, [[A.X(0), A.Y(0.6)], [A.X(5), A.Y(0.6)]], C.text_3, 1, [3, 3]);
    f(c, "v_x", A.X(0.5), A.Y(0.78), C.v, "left", 14);
    f(c, "v_z", A.X(3.2), A.Y(0.75), C.ort, "left", 14);
    f(c, "v_{sink}", b.x0 - 6, A.Y(0.6), C.text_2, "right", 12.5);
    marke(c, A.X(1), b.y1, "τ");
  },

  // Beispiel: Federkarussell
  karussell(c, w, h) {
    const A = [w * 0.3, h * 0.12];
    linie(c, [[A[0], h * 0.04], [A[0], h * 0.96]], C.text_3, 2);
    linie(c, [[A[0] - 40, A[1]], [A[0] + w * 0.5, A[1]]], C.text_3, 2);
    const al = 0.62, L = h * 0.62;
    const P = [A[0] + L * Math.sin(al), A[1] + L * Math.cos(al)];
    feder(c, A[0], A[1], P[0], P[1], { windungen: 9, breite: 6, farbe: C.text_2 });
    kreis(c, P[0], P[1], 9, C.koerper, C.koerper_rand, 1.4);
    linie(c, [A, [A[0], A[1] + L * 0.9]], C.text_3, 1, [3, 3]);
    bogen(c, A[0], A[1], 40, Math.PI / 2 - al, Math.PI / 2, C.text_2, 1.2);
    f(c, "α", A[0] + 10, A[1] + 54, C.text, "left", 14);
    const k = h * 0.2;
    pfeil(c, P[0], P[1], P[0], P[1] + k, C.F, 2.2);
    pfeil(c, P[0], P[1], P[0] + k * Math.tan(al), P[1], C.F, 2.2);
    pfeil(c, P[0], P[1], P[0] - k * Math.tan(al), P[1] - k, C.F, 2.2);
    f(c, "mg", P[0] + 6, P[1] + k, C.F, "left", 14);
    f(c, "mω^2l_2 sin α", P[0] + k * Math.tan(al) + 6, P[1] + 2, C.F, "left", 13.5);
    f(c, "F_{Feder}", P[0] - k * Math.tan(al) - 6, P[1] - k + 4, C.F, "right", 13.5);
    f(c, "l_2", (A[0] + P[0]) / 2 + 12, (A[1] + P[1]) / 2 - 8, C.text_2, "left", 14);
    bogen(c, A[0], h * 0.9, 18, 0.3, Math.PI * 1.7, C.dreh, 1.4);
    f(c, "ω", A[0] + 24, h * 0.9, C.dreh, "left", 14);
  },
  // Atwoodsche Maschine: zwei Massen an einem Seil über eine Rolle
  atwood(c, w, h) {
    const cx = w * 0.42, ry = h * 0.16, r = Math.min(w, h) * 0.09;
    linie(c, [[cx - r * 2.2, h * 0.04], [cx + r * 2.2, h * 0.04]], C.text_3, 2);
    linie(c, [[cx, h * 0.04], [cx, ry]], C.text_3, 1.4);
    kreis(c, cx, ry, r, C.flaeche_2, C.text_3, 1.4);
    punkt(c, cx, ry, C.text_3, 2.5);
    const yl = h * 0.48, yr = h * 0.6, bb = r * 1.6;
    linie(c, [[cx - r, ry], [cx - r, yl]], C.text, 1.4);
    linie(c, [[cx + r, ry], [cx + r, yr]], C.text, 1.4);
    rechteck(c, cx - r - bb / 2, yl, bb, bb * 0.85, C.koerper, C.koerper_rand, 3, 1.4);
    rechteck(c, cx + r - bb / 2, yr, bb, bb * 1.15, C.koerper, C.koerper_rand, 3, 1.4);
    f(c, "m_1", cx - r - bb / 2 - 8, yl + bb * 0.42, C.text, "right", 15);
    f(c, "m_2", cx + r + bb / 2 + 8, yr + bb * 0.58, C.text, "left", 15);
    pfeil(c, cx - r, yl - 6, cx - r, yl - 6 - h * 0.14, C.F, 2, 7);
    f(c, "T", cx - r - 10, yl - h * 0.12, C.F, "right", 14);
    pfeil(c, cx - r, yl + bb * 0.85 + 4, cx - r, yl + bb * 0.85 + 4 + h * 0.1, C.F, 2, 7);
    f(c, "m_1g", cx - r - 14, yl + bb * 0.85 + h * 0.1, C.F, "right", 14);
    pfeil(c, cx + r, yr - 6, cx + r, yr - 6 - h * 0.14, C.F, 2, 7);
    f(c, "T", cx + r + 8, yr - h * 0.12, C.F, "left", 14);
    pfeil(c, cx + r, yr + bb * 1.15 + 4, cx + r, yr + bb * 1.15 + 4 + h * 0.1, C.F, 2, 7);
    f(c, "m_2g", cx + r + 10, yr + bb * 1.15 + h * 0.1, C.F, "left", 14);
    pfeil(c, w * 0.7, h * 0.5, w * 0.7, h * 0.68, C.a, 2, 7);
    f(c, "a", w * 0.7 + 8, h * 0.6, C.a, "left", 15);
    t(c, "für m₂ > m₁", w * 0.7, h * 0.76, { ausr: "center" });
  },

  // Konisches Pendel: Kräfte im Inertialsystem
  konisch(c, w, h) {
    const A = [w * 0.38, h * 0.08], L = h * 0.7, th = 0.52;
    const P = [A[0] + L * Math.sin(th), A[1] + L * Math.cos(th)];
    linie(c, [[A[0] - 50, A[1]], [A[0] + 50, A[1]]], C.text_3, 2);
    linie(c, [A, [A[0], P[1] + 10]], C.text_3, 1, [4, 4]);
    linie(c, [A, P], C.text, 1.5);
    bogen(c, A[0], A[1], 38, Math.PI / 2 - th, Math.PI / 2, C.text_2, 1.2);
    f(c, "θ", A[0] + 12, A[1] + 52, C.text_2, "left", 14);
    f(c, "L", (A[0] + P[0]) / 2 + 10, (A[1] + P[1]) / 2 - 6, C.text, "left", 15);
    c.save(); c.strokeStyle = C.ort; c.lineWidth = 1.3; c.setLineDash([5, 4]);
    c.beginPath(); c.ellipse(A[0], P[1], P[0] - A[0], h * 0.07, 0, 0, 2 * Math.PI); c.stroke(); c.restore();
    f(c, "r", (A[0] + P[0]) / 2, P[1] + h * 0.1, C.ort, "center", 15);
    kreis(c, P[0], P[1], 10, C.koerper, C.koerper_rand, 1.4);
    const s = h * 0.24;
    pfeil(c, P[0], P[1], P[0] - s * Math.sin(th), P[1] - s * Math.cos(th), C.F, 2, 7);
    f(c, "T", P[0] - s * Math.sin(th) - 6, P[1] - s * Math.cos(th), C.F, "right", 14);
    pfeil(c, P[0], P[1] + 10, P[0], P[1] + 10 + s * 0.8, C.F, 2, 7);
    f(c, "mg", P[0] + 8, P[1] + 10 + s * 0.7, C.F, "left", 14);
    pfeil(c, P[0] + 70, P[1] - 30, P[0] + 70 - s * 0.6, P[1] - 30, C.a, 2, 7);
    f(c, "a = ω²r", P[0] + 76, P[1] - 30, C.a, "left", 14);
  },
};
