// Abbildungen zum Teil M: Mathematische Werkzeuge
import { C, pfeil, kreis, f, t, linie, flaeche, punkt, bogen, kurve, achsen, marke, rechteck } from "./_z.js";

// Schrägbild: x nach vorn links, y nach rechts, z nach oben
function raum(O, s, k = 0.45) {
  return (x, y, z) => [O[0] + s * (y - k * 0.86 * x), O[1] - s * (z - k * 0.5 * x)];
}
function raumAchsen(c, P, L, namen = ["x", "y", "z"]) {
  const O = P(0, 0, 0), X = P(L[0], 0, 0), Y = P(0, L[1], 0), Z = P(0, 0, L[2]);
  pfeil(c, O[0], O[1], X[0], X[1], C.text_3, 1.2, 7);
  pfeil(c, O[0], O[1], Y[0], Y[1], C.text_3, 1.2, 7);
  pfeil(c, O[0], O[1], Z[0], Z[1], C.text_3, 1.2, 7);
  f(c, namen[0], X[0] - 6, X[1] + 12, C.text_2, "right", 14);
  f(c, namen[1], Y[0] + 4, Y[1] + 14, C.text_2, "left", 14);
  f(c, namen[2], Z[0] + 9, Z[1] + 4, C.text_2, "left", 14);
}

// Buchstabe mit Dach, Strich oder Tilde (kombinierende Zeichen setzt die Leinwand nicht sauber)
function hut(c, vor, b, x, y, farbe, ausr = "left", gr = 15, art = "dach") {
  c.save(); c.globalAlpha = 0; const w1 = vor ? f(c, vor, 0, 0, farbe, "left", gr) : 0; const w2 = f(c, b, 0, 0, farbe, "left", gr); c.restore();
  const ges = w1 + w2, x0 = ausr === "right" ? x - ges : ausr === "center" ? x - ges / 2 : x;
  if (vor) f(c, vor, x0, y, farbe, "left", gr);
  f(c, b, x0 + w1, y, farbe, "left", gr);
  const cx = x0 + w1 + w2 * 0.55, oben = y - gr * 0.62, s = gr * 0.2;
  if (art === "dach") linie(c, [[cx - s, oben + s * 0.8], [cx, oben], [cx + s, oben + s * 0.8]], farbe, 1.2);
  else if (art === "strich") linie(c, [[cx - s * 1.1, oben + 1], [cx + s * 1.1, oben + 1]], farbe, 1.2);
  else { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push([cx - s * 1.1 + 2.2 * s * u, oben + 1.5 - 1.6 * Math.sin(2 * Math.PI * u)]); } linie(c, pts, farbe, 1.1); }
  return ges;
}
const gestr = (c, a, b, farbe = C.text_3) => linie(c, [a, b], farbe, 1.1, [4, 4]);
function feldpfeil(c, x, y, vx, vy, farbe, breite = 1.6, kopf = 6) {
  pfeil(c, x - vx / 2, y - vy / 2, x + vx / 2, y + vy / 2, farbe, breite, kopf);
}

export default {
  // Vektor mit Komponenten im Quader
  komponenten(c, w, h) {
    const s = Math.min(w / 4.6, h / 3.7);
    const P = raum([w * 0.4, h * 0.8], s);
    raumAchsen(c, P, [2.4, 2.9, 2.5]);
    const a = [2.0, 2.2, 1.7];
    const A = P(...a), Bx = P(a[0], 0, 0), Bxy = P(a[0], a[1], 0), By = P(0, a[1], 0), O = P(0, 0, 0);
    gestr(c, Bx, Bxy); gestr(c, By, Bxy); gestr(c, Bxy, A); gestr(c, O, Bxy);
    gestr(c, P(0, 0, a[2]), A, C.linie_2); gestr(c, P(0, a[1], a[2]), A, C.linie_2);
    pfeil(c, O[0], O[1], Bx[0], Bx[1], C.hilf, 2.2);
    pfeil(c, Bx[0], Bx[1], Bxy[0], Bxy[1], C.hilf, 2.2);
    pfeil(c, Bxy[0], Bxy[1], A[0], A[1], C.hilf, 2.2);
    pfeil(c, O[0], O[1], A[0], A[1], C.ort, 2.8);
    f(c, "a", (O[0] + A[0]) / 2 - 12, (O[1] + A[1]) / 2 - 6, C.ort, "right", 16);
    f(c, "a_x", (O[0] + Bx[0]) / 2 - 10, (O[1] + Bx[1]) / 2 - 8, C.hilf, "right", 14);
    f(c, "a_y", (Bx[0] + Bxy[0]) / 2, (Bx[1] + Bxy[1]) / 2 + 16, C.hilf, "center", 14);
    f(c, "a_z", Bxy[0] + 8, (Bxy[1] + A[1]) / 2, C.hilf, "left", 14);
    punkt(c, A[0], A[1], C.ort, 3.5);
  },

  // Addition (Parallelogramm) und Subtraktion
  addition(c, w, h) {
    const s = Math.min(w / 6.6, h / 2.9);
    const tafel = (ox, oy, diff) => {
      const a = [2.1, 1.25], b = [0.7, 1.85];
      const Q = (p) => [ox + p[0] * s, oy - p[1] * s];
      const O = Q([0, 0]), A = Q(a), B = Q(b), S = Q([a[0] + b[0], a[1] + b[1]]);
      if (!diff) {
        flaeche(c, [O, A, S, B], C.flaeche_2, 0.7);
        gestr(c, A, S); gestr(c, B, S);
        pfeil(c, O[0], O[1], A[0], A[1], C.ort, 2.4);
        pfeil(c, O[0], O[1], B[0], B[1], C.v, 2.4);
        pfeil(c, O[0], O[1], S[0], S[1], C.text, 2.6);
        f(c, "a", (O[0] + A[0]) / 2 + 4, (O[1] + A[1]) / 2 + 16, C.ort, "center", 15);
        f(c, "b", (O[0] + B[0]) / 2 - 10, (O[1] + B[1]) / 2, C.v, "right", 15);
        f(c, "a + b", S[0] + 8, S[1] - 4, C.text, "left", 15);
      } else {
        pfeil(c, O[0], O[1], A[0], A[1], C.ort, 2.4);
        pfeil(c, O[0], O[1], B[0], B[1], C.v, 2.4);
        pfeil(c, B[0], B[1], A[0], A[1], C.text, 2.6);
        f(c, "a", (O[0] + A[0]) / 2 + 4, (O[1] + A[1]) / 2 + 16, C.ort, "center", 15);
        f(c, "b", (O[0] + B[0]) / 2 - 10, (O[1] + B[1]) / 2, C.v, "right", 15);
        f(c, "a − b", (A[0] + B[0]) / 2 + 12, (A[1] + B[1]) / 2 - 8, C.text, "left", 15);
      }
      punkt(c, O[0], O[1], C.text, 3);
    };
    tafel(w * 0.06, h * 0.9, false);
    tafel(w * 0.58, h * 0.9, true);
  },

  // Skalarprodukt als Projektion
  projektion(c, w, h) {
    const O = [w * 0.1, h * 0.8], L = Math.min(w * 0.82, h * 1.2), th = 0.62;
    const E = [O[0] + L, O[1]];
    pfeil(c, O[0], O[1], E[0], E[1], C.text_3, 1.3, 8);
    f(c, "ê", E[0] - 4, E[1] + 16, C.text_2, "right", 15);
    const la = L * 0.68, A = [O[0] + la * Math.cos(th), O[1] - la * Math.sin(th)], Fp = [A[0], O[1]];
    gestr(c, A, Fp);
    linie(c, [O, Fp], C.F, 5);
    rechteck(c, Fp[0] - 10, Fp[1] - 10, 10, 10, null, C.text_3, 0, 1);
    pfeil(c, O[0], O[1], A[0], A[1], C.ort, 2.6);
    bogen(c, O[0], O[1], L * 0.16, -th, 0, C.text_2, 1.3);
    f(c, "θ", O[0] + L * 0.2, O[1] - L * 0.05, C.text, "left", 15);
    f(c, "a", (O[0] + A[0]) / 2 - 8, (O[1] + A[1]) / 2 - 8, C.ort, "right", 16);
    f(c, "a·ê = a cos θ", (O[0] + Fp[0]) / 2, O[1] + 22, C.F, "center", 14);
  },

  // Kreuzprodukt: Parallelogramm und Normale
  kreuz(c, w, h) {
    const s = Math.min(w / 4.4, h / 3.9);
    const P = raum([w * 0.3, h * 0.74], s, 0.55);
    const a = [2.1, -0.2, 0], b = [0.1, 2.3, 0];
    const O = P(0, 0, 0), A = P(...a), B = P(...b), S = P(a[0] + b[0], a[1] + b[1], 0);
    flaeche(c, [O, A, S, B], C.flaeche_2, 0.8, C.linie_2, 1);
    pfeil(c, O[0], O[1], A[0], A[1], C.ort, 2.4);
    pfeil(c, O[0], O[1], B[0], B[1], C.v, 2.4);
    const N = P(0, 0, 2.3);
    pfeil(c, O[0], O[1], N[0], N[1], C.dreh, 2.6);
    f(c, "a", A[0] - 6, A[1] + 16, C.ort, "center", 16);
    f(c, "b", B[0] + 8, B[1] + 4, C.v, "left", 16);
    f(c, "a × b", N[0] + 10, N[1] + 6, C.dreh, "left", 15);
    t(c, "Fläche = ab sin θ", O[0] + (S[0] - O[0]) * 0.68, O[1] + (S[1] - O[1]) * 0.68 + 2, { ausr: "center", farbe: C.text_2 });
    // Winkelbogen zwischen a und b
    const wa = Math.atan2(A[1] - O[1], A[0] - O[0]), wb = Math.atan2(B[1] - O[1], B[0] - O[0]);
    bogen(c, O[0], O[1], s * 0.42, Math.min(wa, wb), Math.max(wa, wb), C.text_2, 1.2);
    const wm = (wa + wb) / 2;
    f(c, "θ", O[0] + s * 0.56 * Math.cos(wm), O[1] + s * 0.56 * Math.sin(wm) + 4, C.text, "center", 14);
  },

  // Sekanten nähern sich der Tangente
  tangente(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.93, y0: h * 0.07, y1: h * 0.86 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 1, ymin: 0, ymax: 1 }, { xl: "x", yl: "y" });
    const fn = (x) => 0.08 + 0.15 * x + 0.75 * x * x;
    const x0 = 0.3, m = 0.15 + 1.5 * x0;
    const farben = [C.text_3, C.hilf, C.text_2];
    [0.6, 0.38, 0.2].forEach((dx, i) => {
      const x1 = x0 + dx, ms = (fn(x1) - fn(x0)) / dx;
      linie(c, [[X(x0 - 0.22), Y(fn(x0) - 0.22 * ms)], [X(Math.min(1, x1 + 0.08)), Y(fn(x0) + (Math.min(1, x1 + 0.08) - x0) * ms)]], farben[i], 1.2, [5, 4]);
      punkt(c, X(x1), Y(fn(x1)), farben[i], 3);
    });
    kurve(c, X, Y, fn, 0, 1, C.ort, 2.4);
    linie(c, [[X(x0 - 0.25), Y(fn(x0) - 0.25 * m)], [X(x0 + 0.55), Y(fn(x0) + 0.55 * m)]], C.v, 2.2);
    punkt(c, X(x0), Y(fn(x0)), C.text, 4);
    marke(c, X(x0), b.y1, "x_0");
    t(c, "Sekanten", X(0.06), Y(0.95), { farbe: C.text_2 });
    t(c, "Tangente", X(x0 + 0.55), Y(fn(x0) + 0.55 * m) + 16, { ausr: "right", farbe: C.v });
    f(c, "f(x)", X(0.92), Y(fn(0.92)) + 18, C.ort, "left", 14);
  },

  // Riemann-Summe
  riemann(c, w, h) {
    const b = { x0: w * 0.08, x1: w * 0.93, y0: h * 0.07, y1: h * 0.84 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 1, ymin: 0, ymax: 1 }, { xl: "x", yl: "f(x)" });
    const fn = (x) => 0.35 + 0.45 * Math.sin(2.6 * x + 0.3) + 0.15 * x;
    const a = 0.12, e = 0.9, n = 8, dx = (e - a) / n;
    for (let k = 0; k < n; k++) {
      const xm = a + (k + 0.5) * dx;
      const hervor = k === 5;
      rechteck(c, X(a + k * dx), Y(fn(xm)), X(a + (k + 1) * dx) - X(a + k * dx), Y(0) - Y(fn(xm)), hervor ? C.ort : C.flaeche_2, C.linie_2, 0, 1);
      if (hervor) { c.save(); c.globalAlpha = 0.25; rechteck(c, X(a + k * dx), Y(fn(xm)), X(a + (k + 1) * dx) - X(a + k * dx), Y(0) - Y(fn(xm)), C.papier); c.restore(); }
    }
    kurve(c, X, Y, fn, 0.02, 0.98, C.ort, 2.4);
    marke(c, X(a), b.y1, "a"); marke(c, X(e), b.y1, "b");
    const k = 5, xm = a + (k + 0.5) * dx;
    f(c, "Δx", X(xm), b.y1 + 30, C.text_2, "center", 13.5);
    linie(c, [[X(a + k * dx), b.y1 + 20], [X(a + (k + 1) * dx), b.y1 + 20]], C.text_2, 1);
    f(c, "f(x_k)", X(a + (k + 1) * dx) + 6, (Y(fn(xm)) + Y(0)) / 2, C.text, "left", 13.5);
  },

  // Taylorpolynome von sin x
  taylor(c, w, h) {
    const b = { x0: w * 0.06, x1: w * 0.95, y0: h * 0.07, y1: h * 0.83 };
    const { X, Y } = achsen(c, b, { xmin: -4.2, xmax: 4.2, ymin: -2, ymax: 2 }, { xl: "x", yl: "y" });
    const p1 = (x) => x, p3 = (x) => x - x ** 3 / 6, p5 = (x) => x - x ** 3 / 6 + x ** 5 / 120;
    const clip = (g) => (x) => { const v = g(x); return v > 2.05 || v < -2.05 ? NaN : v; };
    kurve(c, X, Y, clip(p1), -4.2, 4.2, C.hilf, 1.8, [6, 4]);
    kurve(c, X, Y, clip(p3), -4.2, 4.2, C.v, 1.9, [6, 4]);
    kurve(c, X, Y, clip(p5), -4.2, 4.2, C.a, 1.9, [6, 4]);
    kurve(c, X, Y, Math.sin, -4.2, 4.2, C.ort, 2.6);
    marke(c, X(Math.PI), Y(0), "π"); marke(c, X(-Math.PI), Y(0), "−π");
    const ly = h * 0.95, sp = (b.x1 - b.x0) / 4;
    [["sin x", C.ort, []], ["Grad 1", C.hilf, [6, 4]], ["Grad 3", C.v, [6, 4]], ["Grad 5", C.a, [6, 4]]].forEach(([name, farbe, st], i) => {
      const x = b.x0 + i * sp + 4;
      linie(c, [[x, ly], [x + 18, ly]], farbe, 2.2, st.length ? st : null);
      t(c, name, x + 24, ly, { farbe });
    });
  },

  // Relativer Fehler der Kleinwinkelnäherung
  kleinwinkel(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.94, y0: h * 0.1, y1: h * 0.8 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 30, ymin: 0, ymax: 5 }, { xl: "φ in Grad", yl: "Fehler in %" });
    for (let g = 5; g <= 25; g += 5) marke(c, X(g), b.y1, String(g));
    for (let p = 1; p <= 4; p++) { marke(c, b.x0, Y(p), String(p), { lage: "links" }); linie(c, [[b.x0, Y(p)], [b.x1, Y(p)]], C.linie_2, 0.8, [2, 4]); }
    const fehler = (g) => { const x = g * Math.PI / 180; return x === 0 ? 0 : (x - Math.sin(x)) / Math.sin(x) * 100; };
    kurve(c, X, Y, fehler, 0, 30, C.ort, 2.4);
    gestr(c, [X(10), Y(0)], [X(10), Y(fehler(10))]); gestr(c, [b.x0, Y(fehler(10))], [X(10), Y(fehler(10))]);
    punkt(c, X(10), Y(fehler(10)), C.a, 4);
    t(c, "10°: 0.5 %", X(10) + 10, Y(fehler(10)) + 12, { farbe: C.a });
    punkt(c, X(14), Y(fehler(14)), C.a, 4);
    t(c, "14°: 1 %", X(14) + 10, Y(fehler(14)) + 12, { farbe: C.a });
  },

  // Verschobenes Koordinatensystem
  verschiebung(c, w, h) {
    const s = Math.min(w / 5.2, h / 3.7);
    const Q = (x, y) => [w * 0.1 + x * s, h * 0.88 - y * s];
    const O = Q(0, 0), O2 = Q(2.4, 0.9), Pp = Q(1.6, 2.9);
    pfeil(c, O[0], O[1], Q(4.6, 0)[0], O[1], C.text_3, 1.2, 7); pfeil(c, O[0], O[1], O[0], Q(0, 3.4)[1], C.text_3, 1.2, 7);
    f(c, "S", O[0] - 8, O[1] + 12, C.text_2, "right", 14);
    pfeil(c, O2[0], O2[1], Q(4.6, 0.9)[0], O2[1], C.hilf, 1.2, 7); pfeil(c, O2[0], O2[1], O2[0], Q(0, 3.4)[1], C.hilf, 1.2, 7);
    f(c, "S′", O2[0] + 8, O2[1] + 14, C.hilf, "left", 14);
    pfeil(c, O[0], O[1], O2[0], O2[1], C.text, 2.2);
    pfeil(c, O[0], O[1], Pp[0], Pp[1], C.ort, 2.4);
    pfeil(c, O2[0], O2[1], Pp[0], Pp[1], C.v, 2.4);
    punkt(c, Pp[0], Pp[1], C.text, 4);
    f(c, "P", Pp[0] + 8, Pp[1] - 6, C.text, "left", 15);
    f(c, "R", (O[0] + O2[0]) / 2 + 4, (O[1] + O2[1]) / 2 + 16, C.text, "left", 15);
    f(c, "r", (O[0] + Pp[0]) / 2 - 10, (O[1] + Pp[1]) / 2, C.ort, "right", 15);
    f(c, "r′ = r − R", (O2[0] + Pp[0]) / 2 + 10, (O2[1] + Pp[1]) / 2, C.v, "left", 15);
  },

  // Wirkung einer symmetrischen Matrix
  matrix(c, w, h) {
    const s = Math.min(w / 5.6, h / 4.4);
    const O = [w * 0.3, h * 0.72];
    const Q = (x, y) => [O[0] + x * s, O[1] - y * s];
    const A = [[1.5, 0.5], [0.5, 1.5]];
    const M = (v) => [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
    pfeil(c, Q(-1, 0)[0], O[1], Q(3.4, 0)[0], O[1], C.text_3, 1.1, 7);
    pfeil(c, O[0], Q(0, -0.8)[1], O[0], Q(0, 2.6)[1], C.text_3, 1.1, 7);
    const q = [[0, 0], [1, 0], [1, 1], [0, 1]];
    flaeche(c, q.map((p) => Q(...p)), C.flaeche_2, 0.9, C.text_3, 1);
    flaeche(c, q.map((p) => Q(...M(p))), C.ort, 0.12, C.ort, 1.6);
    // gewöhnlicher Vektor wird gedreht
    const u = [1, 0], Mu = M(u);
    pfeil(c, O[0], O[1], Q(...u)[0], Q(...u)[1], C.text_2, 2);
    pfeil(c, O[0], O[1], Q(...Mu)[0], Q(...Mu)[1], C.ort, 2.2);
    hut(c, "", "x", Q(...u)[0] - 2, Q(...u)[1] + 18, C.text_2, "center", 14);
    hut(c, "A", "x", Q(...Mu)[0] + 8, Q(...Mu)[1] + 12, C.ort, "left", 14);
    // Eigenvektoren
    const e1 = [0.7071, 0.7071], e2 = [-0.7071, 0.7071];
    pfeil(c, O[0], O[1], Q(...e1.map((x) => 2 * x))[0], Q(...e1.map((x) => 2 * x))[1], C.F, 2.6);
    pfeil(c, O[0], O[1], Q(...e2)[0], Q(...e2)[1], C.F, 2.6);
    f(c, "λ₁ = 2", Q(1.2, 0.78)[0], Q(1.2, 0.78)[1], C.F, "left", 14);
    f(c, "λ₂ = 1", Q(-0.72, 0.72)[0] - 8, Q(-0.72, 0.72)[1] - 6, C.F, "right", 14);
  },

  // Gedrehtes Koordinatensystem
  drehung(c, w, h) {
    const s = Math.min(w, h) * 0.78;
    const O = [w * 0.16, h * 0.86], ph = 0.5;
    pfeil(c, O[0], O[1], O[0] + s, O[1], C.text_3, 1.2, 7);
    pfeil(c, O[0], O[1], O[0], O[1] - s, C.text_3, 1.2, 7);
    f(c, "x", O[0] + s, O[1] + 15, C.text_2, "right", 14);
    f(c, "y", O[0] + 9, O[1] - s + 2, C.text_2, "left", 14);
    const ex = [Math.cos(ph), -Math.sin(ph)], ey = [Math.sin(ph), Math.cos(ph)];
    pfeil(c, O[0], O[1], O[0] + s * 0.92 * ex[0], O[1] + s * 0.92 * ex[1], C.hilf, 1.4, 7);
    pfeil(c, O[0], O[1], O[0] - s * 0.92 * ey[0], O[1] - s * 0.92 * ey[1], C.hilf, 1.4, 7);
    f(c, "x′", O[0] + s * 0.92 * ex[0] + 6, O[1] + s * 0.92 * ex[1] + 4, C.hilf, "left", 14);
    f(c, "y′", O[0] - s * 0.92 * ey[0] - 8, O[1] - s * 0.92 * ey[1] + 6, C.hilf, "right", 14);
    bogen(c, O[0], O[1], s * 0.26, -ph, 0, C.text_2, 1.3);
    f(c, "φ", O[0] + s * 0.3, O[1] - s * 0.08, C.text, "left", 14);
    const P = [O[0] + s * 0.58, O[1] - s * 0.62];
    pfeil(c, O[0], O[1], P[0], P[1], C.ort, 2.5);
    punkt(c, P[0], P[1], C.text, 4);
    f(c, "P", P[0] + 8, P[1] - 6, C.text, "left", 15);
    // Lote auf die gedrehten Achsen
    const r = [P[0] - O[0], P[1] - O[1]];
    const kx = r[0] * ex[0] + r[1] * ex[1], ky = -(r[0] * ey[0] + r[1] * ey[1]);
    const Fx = [O[0] + kx * ex[0], O[1] + kx * ex[1]], Fy = [O[0] - ky * ey[0], O[1] - ky * ey[1]];
    gestr(c, P, Fx, C.hilf); gestr(c, P, Fy, C.hilf);
    gestr(c, P, [P[0], O[1]]); gestr(c, P, [O[0], P[1]]);
    f(c, "r", (O[0] + P[0]) / 2 - 8, (O[1] + P[1]) / 2 - 4, C.ort, "right", 15);
  },

  // Polarkoordinaten mit Basisvektoren
  polar(c, w, h) {
    const s = Math.min(w, h) * 0.8;
    const O = [w * 0.14, h * 0.88], ph = 0.75, r = s * 0.66;
    pfeil(c, O[0], O[1], O[0] + s * 1.05, O[1], C.text_3, 1.2, 7);
    pfeil(c, O[0], O[1], O[0], O[1] - s * 1.02, C.text_3, 1.2, 7);
    f(c, "x", O[0] + s * 1.05, O[1] + 15, C.text_2, "right", 14);
    f(c, "y", O[0] + 9, O[1] - s * 1.0, C.text_2, "left", 14);
    const P = [O[0] + r * Math.cos(ph), O[1] - r * Math.sin(ph)];
    bogen(c, O[0], O[1], r, -ph - 0.35, 0.02, C.linie_2, 1.2);
    pfeil(c, O[0], O[1], P[0], P[1], C.ort, 2.4);
    bogen(c, O[0], O[1], s * 0.2, -ph, 0, C.text_2, 1.3);
    f(c, "φ", O[0] + s * 0.24, O[1] - s * 0.09, C.text, "left", 14);
    f(c, "r", (O[0] + P[0]) / 2 + 6, (O[1] + P[1]) / 2 + 12, C.ort, "left", 15);
    const L = s * 0.27, er = [Math.cos(ph), -Math.sin(ph)], ep = [-Math.sin(ph), -Math.cos(ph)];
    pfeil(c, P[0], P[1], P[0] + L * er[0], P[1] + L * er[1], C.F, 2.4);
    pfeil(c, P[0], P[1], P[0] + L * ep[0], P[1] + L * ep[1], C.v, 2.4);
    punkt(c, P[0], P[1], C.text, 4);
    hut(c, "", "r", P[0] + L * er[0] + 6, P[1] + L * er[1] + 6, C.F, "left", 15);
    hut(c, "", "φ", P[0] + L * ep[0] - 6, P[1] + L * ep[1] + 4, C.v, "right", 15);
  },

  // Volumenelement in Zylinderkoordinaten
  zylinder(c, w, h) {
    const s = Math.min(w / 4.4, h / 3.9);
    const P = raum([w * 0.3, h * 0.82], s, 0.55);
    raumAchsen(c, P, [2.4, 3.0, 2.9]);
    const zyl = (r, ph, z) => P(r * Math.cos(ph), r * Math.sin(ph), z);
    const r0 = 1.4, dr = 0.6, p0 = 0.6, dp = 0.5, z0 = 0.9, dz = 0.75;
    // Hilfskreisbögen am Boden
    const bog = (r, z, a, b, farbe, strich) => { const pts = []; for (let i = 0; i <= 40; i++) pts.push(zyl(r, a + (b - a) * i / 40, z)); linie(c, pts, farbe, 1.1, strich); return pts; };
    bog(r0, 0, 0, 1.55, C.linie_2, [3, 4]);
    gestr(c, P(0, 0, 0), zyl(r0, p0, 0)); gestr(c, zyl(r0, p0, 0), zyl(r0, p0, z0));
    // Klötzchen: Flächen
    const unten = [...bog(r0, z0, p0, p0 + dp, C.text_2), ...bog(r0 + dr, z0, p0 + dp, p0, C.text_2)];
    const oben = [...bog(r0, z0 + dz, p0, p0 + dp, C.text_2), ...bog(r0 + dr, z0 + dz, p0 + dp, p0, C.text_2)];
    const aussen = [...bog(r0 + dr, z0, p0, p0 + dp, C.text_2), ...bog(r0 + dr, z0 + dz, p0 + dp, p0, C.text_2)];
    flaeche(c, unten, C.ort, 0.15); flaeche(c, aussen, C.ort, 0.28, C.ort, 1.2); flaeche(c, oben, C.ort, 0.22, C.ort, 1.2);
    [[r0, p0], [r0 + dr, p0], [r0 + dr, p0 + dp]].forEach(([r, p]) => linie(c, [zyl(r, p, z0), zyl(r, p, z0 + dz)], C.ort, 1.2));
    // Beschriftungen
    const m1 = zyl(r0 + dr / 2, p0, z0); f(c, "dr", m1[0] - 6, m1[1] + 16, C.text, "center", 14);
    const m2 = zyl(r0 + dr, p0 + dp / 2, z0 + dz); f(c, "r dφ", m2[0] + 4, m2[1] - 22, C.text, "left", 14);
    const m3 = zyl(r0 + dr, p0 + dp, z0 + dz / 2); f(c, "dz", m3[0] + 8, m3[1], C.text, "left", 14);
    const B = zyl(r0 * 0.5, 0.3, 0); f(c, "r", B[0], B[1] + 4, C.text_2, "center", 14);
  },

  // Kugelkoordinaten
  kugel(c, w, h) {
    const s = Math.min(w / 3.9, h / 3.9);
    const P = raum([w * 0.42, h * 0.74], s, 0.55);
    raumAchsen(c, P, [2.1, 2.5, 2.5]);
    const r = 2.0, th = 0.75, ph = 0.95;
    const A = P(r * Math.sin(th) * Math.cos(ph), r * Math.sin(th) * Math.sin(ph), r * Math.cos(th));
    const Fp = P(r * Math.sin(th) * Math.cos(ph), r * Math.sin(th) * Math.sin(ph), 0), O = P(0, 0, 0);
    // Breitenkreis
    const pts = []; for (let i = 0; i <= 80; i++) { const p = 2 * Math.PI * i / 80; pts.push(P(r * Math.sin(th) * Math.cos(p), r * Math.sin(th) * Math.sin(p), r * Math.cos(th))); }
    linie(c, pts, C.linie_2, 1.1, [3, 4]);
    gestr(c, O, Fp); gestr(c, Fp, A); gestr(c, A, P(0, 0, r * Math.cos(th)));
    pfeil(c, O[0], O[1], A[0], A[1], C.ort, 2.6);
    punkt(c, A[0], A[1], C.text, 4);
    // Winkel θ (zwischen z-Achse und r)
    const tb = []; for (let i = 0; i <= 20; i++) { const tt = th * i / 20, rr = 0.6; tb.push(P(rr * Math.sin(tt) * Math.cos(ph), rr * Math.sin(tt) * Math.sin(ph), rr * Math.cos(tt))); }
    linie(c, tb, C.text_2, 1.3);
    const tm = P(0.78 * Math.sin(th / 2) * Math.cos(ph), 0.78 * Math.sin(th / 2) * Math.sin(ph), 0.78 * Math.cos(th / 2));
    f(c, "ϑ", tm[0] + 2, tm[1] - 2, C.text, "center", 15);
    // Winkel φ (in der xy-Ebene)
    const pb = []; for (let i = 0; i <= 20; i++) { const pp = ph * i / 20; pb.push(P(0.75 * Math.cos(pp), 0.75 * Math.sin(pp), 0)); }
    linie(c, pb, C.text_2, 1.3);
    const pm = P(1.0 * Math.cos(ph / 2), 1.0 * Math.sin(ph / 2), 0);
    f(c, "φ", pm[0], pm[1] + 8, C.text, "center", 15);
    f(c, "r", (O[0] + A[0]) / 2 + 8, (O[1] + A[1]) / 2 + 4, C.ort, "left", 15);
    f(c, "r sin ϑ", Fp[0] + 8, Fp[1] + 14, C.text_2, "left", 13);
  },

  // Fubini: Streifen bei festem x
  fubini(c, w, h) {
    const b = { x0: w * 0.12, x1: w * 0.92, y0: h * 0.08, y1: h * 0.86 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 1, ymin: 0, ymax: 1 }, { xl: "x", yl: "y" });
    rechteck(c, X(0.12), Y(0.86), X(0.88) - X(0.12), Y(0.3) - Y(0.86), C.flaeche_2, C.text_3, 0, 1.2);
    for (let i = 0; i < 8; i++) { const x = 0.12 + i * 0.095; linie(c, [[X(x), Y(0.3)], [X(x), Y(0.86)]], C.linie_2, 0.8); }
    const xs = 0.5;
    rechteck(c, X(xs), Y(0.86), X(xs + 0.095) - X(xs), Y(0.3) - Y(0.86), C.ort, null);
    c.save(); c.globalAlpha = 0.65; rechteck(c, X(xs), Y(0.86), X(xs + 0.095) - X(xs), Y(0.3) - Y(0.86), C.papier); c.restore();
    pfeil(c, X(xs + 0.047), Y(0.35), X(xs + 0.047), Y(0.8), C.ort, 2);
    marke(c, X(0.12), b.y1, "a"); marke(c, X(0.88), b.y1, "b");
    marke(c, b.x0, Y(0.3), "c", { lage: "links" }); marke(c, b.x0, Y(0.86), "d", { lage: "links" });
    t(c, "innen: y bei festem x", X(xs + 0.12), Y(0.58), { farbe: C.ort });
    pfeil(c, X(0.16), Y(0.18), X(0.84), Y(0.18), C.text_2, 1.4, 7);
    t(c, "aussen: Streifen summieren", X(0.5), Y(0.18) + 14, { ausr: "center", farbe: C.text_2 });
  },

  // Torus: Querschnitt und Ring mit rechteckigem Querschnitt
  torus(c, w, h) {
    const s = Math.min(w / 16.5, h / 3.3);
    const tafel = (ox, rechteckig) => {
      const Q = (x, z) => [ox + x * s, h * 0.5 - z * s];
      const R = 2.6, r = 1.1;
      linie(c, [Q(0, -1.6), Q(0, 1.6)], C.text_3, 1.2, [6, 4]);
      t(c, "z-Achse", Q(0, 1.6)[0] + 6, Q(0, 1.6)[1] + 2, { farbe: C.text_3 });
      for (const sg of [1, -1]) {
        const M = Q(sg * R, 0);
        if (rechteckig) {
          rechteck(c, Q(sg * R - r, r)[0], Q(0, r)[1], 2 * r * s, 2 * r * s, C.F, C.F, 0, 1.4);
          c.save(); c.globalAlpha = 0.8; rechteck(c, Q(sg * R - r, r)[0], Q(0, r)[1], 2 * r * s, 2 * r * s, C.papier); c.restore();
          rechteck(c, Q(sg * R - r, r)[0], Q(0, r)[1], 2 * r * s, 2 * r * s, null, C.F, 0, 1.4);
        } else {
          kreis(c, M[0], M[1], r * s, C.flaeche_2, C.ort, 1.6);
        }
        punkt(c, M[0], M[1], C.text, 3);
      }
      const M = Q(R, 0);
      linie(c, [Q(0, 0), M], C.text_2, 1.1);
      f(c, "R", Q(R / 2, 0)[0], Q(0, 0)[1] + 14, C.text_2, "center", 14);
      if (!rechteckig) {
        const th = 0.8, P = [M[0] + 0.75 * r * s * Math.cos(th), M[1] - 0.75 * r * s * Math.sin(th)];
        pfeil(c, M[0], M[1], P[0], P[1], C.ort, 2);
        bogen(c, M[0], M[1], 0.32 * r * s, -th, 0, C.text_2, 1.2);
        f(c, "χ", (M[0] + P[0]) / 2 - 6, (M[1] + P[1]) / 2 - 6, C.ort, "right", 14);
        f(c, "ϑ", M[0] + 0.45 * r * s, M[1] - 8, C.text, "left", 13);
        f(c, "r", Q(R, -r)[0] + 8, Q(R, -r)[1] - 6, C.text_2, "left", 13);
      } else {
        t(c, "R − r ≤ ϱ ≤ R + r,  −r ≤ z ≤ r", ox, h * 0.94, { ausr: "center", farbe: C.F });
      }
    };
    tafel(w * 0.25, false);
    tafel(w * 0.75, true);
  },

  // Höhenlinien und Gradient
  gradient(c, w, h) {
    const b = { x0: w * 0.04, x1: w * 0.96, y0: h * 0.04, y1: h * 0.96 };
    const xr = [-2.4, 2.4], yr = [-2.1, 2.1];
    const X = (x) => b.x0 + (x - xr[0]) / (xr[1] - xr[0]) * (b.x1 - b.x0), Y = (y) => b.y1 - (y - yr[0]) / (yr[1] - yr[0]) * (b.y1 - b.y0);
    const fn = (x, y) => 1.0 * Math.exp(-((x + 0.8) ** 2 + (y - 0.3) ** 2) / 0.9) + 0.65 * Math.exp(-((x - 1.0) ** 2 + (y + 0.5) ** 2) / 0.7);
    const gr = (x, y) => { const e = 1e-4; return [(fn(x + e, y) - fn(x - e, y)) / (2 * e), (fn(x, y + e) - fn(x, y - e)) / (2 * e)]; };
    // Höhenlinien per Marching Squares
    const n = 90, dx = (xr[1] - xr[0]) / n, dy = (yr[1] - yr[0]) / n;
    c.save(); c.strokeStyle = C.text_3; c.lineWidth = 1;
    for (const lev of [0.1, 0.2, 0.35, 0.5, 0.65, 0.8, 0.92]) {
      c.beginPath();
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x0 = xr[0] + i * dx, y0 = yr[0] + j * dy;
        const v = [fn(x0, y0), fn(x0 + dx, y0), fn(x0 + dx, y0 + dy), fn(x0, y0 + dy)];
        const ecken = [[x0, y0], [x0 + dx, y0], [x0 + dx, y0 + dy], [x0, y0 + dy]];
        const pkt = [];
        for (let k = 0; k < 4; k++) {
          const a = v[k], bb = v[(k + 1) % 4];
          if ((a - lev) * (bb - lev) < 0) { const tt = (lev - a) / (bb - a), p = ecken[k], q = ecken[(k + 1) % 4]; pkt.push([p[0] + tt * (q[0] - p[0]), p[1] + tt * (q[1] - p[1])]); }
        }
        if (pkt.length >= 2) { c.moveTo(X(pkt[0][0]), Y(pkt[0][1])); c.lineTo(X(pkt[1][0]), Y(pkt[1][1])); }
        if (pkt.length === 4) { c.moveTo(X(pkt[2][0]), Y(pkt[2][1])); c.lineTo(X(pkt[3][0]), Y(pkt[3][1])); }
      }
      c.stroke();
    }
    c.restore();
    const sk = Math.min(w, h) * 0.11;
    for (let x = -2.0; x <= 2.01; x += 0.5) for (let y = -1.75; y <= 1.76; y += 0.5) {
      const g = gr(x, y), m = Math.hypot(...g);
      if (m < 0.06) continue;
      const L = Math.min(sk * m, sk * 0.95);
      pfeil(c, X(x), Y(y), X(x) + L * g[0] / m, Y(y) - L * g[1] / m, C.a, 1.6, 6);
    }
    punkt(c, X(-0.8), Y(0.3), C.text, 3.5); punkt(c, X(1.0), Y(-0.5), C.text, 3.5);
    f(c, "∇f", X(-2.2), Y(1.85), C.a, "left", 15);
  },

  // Divergenz und Rotation: sechs kleine Felder
  divrot(c, w, h) {
    const sp = w / 6, mh = h * 0.76;
    const felder = [
      ["Quellenfrei", (x, y) => [1, 0]],
      ["Quelle", (x, y) => [x, y]],
      ["Senke", (x, y) => [-x, -y]],
      ["Wirbel links", (x, y) => [-y, x]],
      ["Wirbel rechts", (x, y) => [y, -x]],
      ["Wirbelfrei", (x, y) => [0.9, 0.35]],
    ];
    const gr = Math.min(sp * 0.92, mh * 0.95);
    felder.forEach(([name, F], k) => {
      const cx = sp * (k + 0.5), cy = mh * 0.52;
      rechteck(c, cx - gr * 0.45, cy - gr * 0.45, gr * 0.9, gr * 0.9, null, C.text_3, 2, 1);
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        if (Math.abs(i) === 2 && Math.abs(j) === 2) continue;
        const x = i / 2, y = j / 2, v = F(x, y), m = Math.hypot(...v);
        if (m < 1e-6) continue;
        const L = gr * 0.14 * (k === 0 || k === 5 ? 1 : Math.min(1, m)), u = [v[0] / m, v[1] / m];
        feldpfeil(c, cx + x * gr * 0.34, cy - y * gr * 0.34, L * u[0], -L * u[1], k < 3 ? C.ort : C.dreh, 1.4, 5);
      }
      if (k >= 3) {
        const R = gr * 0.07;
        kreis(c, cx, cy, R, C.papier, C.F, 1.6);
        for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + 0.3; linie(c, [[cx, cy], [cx + R * Math.cos(a), cy + R * Math.sin(a)]], C.F, 1.6); }
      }
      t(c, name, cx, h * 0.84, { ausr: "center", farbe: C.text_2 });
      const formel = ["∇·v = 0", "∇·v > 0", "∇·v < 0", "(∇×v)_z > 0", "(∇×v)_z < 0", "∇×v = 0"][k];
      f(c, formel, cx, h * 0.96, k < 3 ? C.ort : C.dreh, "center", 13);
    });
  },

  // Wegintegral in einem Vektorfeld
  wegintegral(c, w, h) {
    const b = { x0: w * 0.05, x1: w * 0.95, y0: h * 0.05, y1: h * 0.95 };
    const X = (x) => b.x0 + x * (b.x1 - b.x0), Y = (y) => b.y1 - y * (b.y1 - b.y0);
    const F = (x, y) => [0.6 + 0.4 * y, 0.35 * Math.sin(3 * x)];
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 6; j++) {
      const x = 0.06 + i * 0.11, y = 0.08 + j * 0.14, v = F(x, y), m = Math.hypot(...v);
      const L = 0.075 * (b.x1 - b.x0) * m;
      feldpfeil(c, X(x), Y(y), L * v[0] / m, -L * v[1] / m, C.linie_2, 1.2, 5);
    }
    const g = (s) => [0.12 + 0.76 * s, 0.25 + 0.55 * Math.sin(Math.PI * s * 0.9) * (1 - 0.3 * s)];
    const pts = []; for (let i = 0; i <= 80; i++) { const p = g(i / 80); pts.push([X(p[0]), Y(p[1])]); }
    linie(c, pts, C.ort, 2.6);
    const A = g(0), E = g(1);
    punkt(c, X(A[0]), Y(A[1]), C.text, 4); punkt(c, X(E[0]), Y(E[1]), C.text, 4);
    f(c, "γ(a)", X(A[0]) - 6, Y(A[1]) + 16, C.text, "center", 14);
    f(c, "γ(b)", X(E[0]) + 4, Y(E[1]) + 18, C.text, "center", 14);
    const s0 = 0.2, P = g(s0), Pn = g(s0 + 0.01), d = [Pn[0] - P[0], Pn[1] - P[1]], m = Math.hypot(...d);
    const L = 0.16 * (b.x1 - b.x0);
    pfeil(c, X(P[0]), Y(P[1]), X(P[0]) + L * d[0] / m, Y(P[1]) - L * d[1] / m, C.v, 2.4);
    const v = F(...P);
    pfeil(c, X(P[0]), Y(P[1]), X(P[0]) + 0.14 * (b.x1 - b.x0) * v[0], Y(P[1]) - 0.14 * (b.x1 - b.x0) * v[1], C.F, 2.4);
    f(c, "ds", X(P[0]) + L * d[0] / m - 2, Y(P[1]) - L * d[1] / m - 12, C.v, "center", 14);
    f(c, "v", X(P[0]) + 0.14 * (b.x1 - b.x0) * v[0] + 8, Y(P[1]) - 0.14 * (b.x1 - b.x0) * v[1] + 12, C.F, "left", 14);
    punkt(c, X(P[0]), Y(P[1]), C.text, 3.5);
  },

  // Zwei Wege mit gleichen Endpunkten
  konservativ(c, w, h) {
    const A = [w * 0.12, h * 0.78], B = [w * 0.86, h * 0.3];
    const weg = (k) => { const pts = []; for (let i = 0; i <= 60; i++) { const s = i / 60, bx = A[0] + (B[0] - A[0]) * s, by = A[1] + (B[1] - A[1]) * s; const n = k * Math.sin(Math.PI * s) * h * 0.34; pts.push([bx - n * 0.45, by - n]); } return pts; };
    const w1 = weg(1), w2 = weg(-0.85);
    linie(c, w1, C.ort, 2.4); linie(c, w2, C.v, 2.4);
    const pf = (pts, farbe) => { const i = 30; pfeil(c, pts[i][0], pts[i][1], pts[i + 3][0], pts[i + 3][1], farbe, 2.4, 10); };
    pf(w1, C.ort); pf(w2, C.v);
    punkt(c, A[0], A[1], C.text, 4.5); punkt(c, B[0], B[1], C.text, 4.5);
    f(c, "r_1", A[0] - 8, A[1] + 6, C.text, "right", 15);
    f(c, "r_2", B[0] + 8, B[1] - 4, C.text, "left", 15);
    f(c, "γ_1", w1[22][0] - 10, w1[22][1] - 8, C.ort, "right", 15);
    f(c, "γ_2", w2[40][0] + 8, w2[40][1] + 14, C.v, "left", 15);
  },

  // Kegelschnitte mit gemeinsamem Brennpunkt
  kegelschnitte(c, w, h) {
    const s = Math.min(w / 4.4, h / 4.6), F = [w * 0.62, h * 0.42], p = 1;
    const Q = (x, y) => [F[0] + x * s, F[1] - y * s];
    linie(c, [Q(-3.2, 0), Q(1.9, 0)], C.linie_2, 1);
    const kurven = [[0, C.text_2, "Kreis"], [0.6, C.ort, "Ellipse"], [1, C.v, "Parabel"], [1.6, C.a, "Hyperbel"]];
    for (const [e, farbe] of kurven) {
      const pts = [];
      for (let i = 0; i <= 600; i++) {
        const ph = -Math.PI + 2 * Math.PI * i / 600, n = 1 + e * Math.cos(ph);
        if (n <= 0.04) { if (pts.length > 1) linie(c, pts.splice(0), farbe, 2.2); pts.length = 0; continue; }
        const r = p / n, x = r * Math.cos(ph), y = r * Math.sin(ph);
        if (Math.abs(x) > 3.3 || Math.abs(y) > 1.75) { if (pts.length > 1) linie(c, pts.splice(0), farbe, 2.2); pts.length = 0; continue; }
        pts.push(Q(x, y));
      }
      if (pts.length > 1) linie(c, pts, farbe, 2.2);
    }
    punkt(c, F[0], F[1], C.text, 4);
    f(c, "F", F[0] + 6, F[1] + 14, C.text, "left", 14);
    linie(c, [Q(0, 0), Q(0, p)], C.text, 1.4, [3, 3]);
    f(c, "p", Q(0, p / 2)[0] + 6, Q(0, p / 2)[1], C.text, "left", 14);
    const lx = w * 0.03;
    kurven.forEach(([e, farbe, name], i) => t(c, `${name} (ε = ${e})`, lx + (i % 2) * w * 0.5, h * 0.88 + Math.floor(i / 2) * 20, { farbe }));
  },

  // Herleitung der Ellipsengleichung
  ellipse(c, w, h) {
    const a = 2.4, b = 1.45, cc = Math.sqrt(a * a - b * b);
    const s = Math.min(w / (2 * a + 1.2), h / (2 * b + 0.9));
    const M = [w * 0.5, h * 0.52], Q = (x, y) => [M[0] + x * s, M[1] - y * s];
    const pts = []; for (let i = 0; i <= 120; i++) { const tt = 2 * Math.PI * i / 120; pts.push(Q(a * Math.cos(tt), b * Math.sin(tt))); }
    linie(c, pts, C.ort, 2.2);
    linie(c, [Q(-a - 0.3, 0), Q(a + 0.3, 0)], C.linie_2, 1);
    const F = Q(cc, 0), F2 = Q(-cc, 0);
    const tt = 1.15, Pm = [a * Math.cos(tt), b * Math.sin(tt)], P = Q(...Pm), L = Q(Pm[0], 0);
    linie(c, [F, P], C.v, 2); linie(c, [F2, P], C.a, 2);
    gestr(c, P, L);
    rechteck(c, L[0] - 9, L[1] - 9, 9, 9, null, C.text_3, 0, 1);
    punkt(c, F[0], F[1], C.text, 4); punkt(c, F2[0], F2[1], C.text, 4); punkt(c, P[0], P[1], C.text, 4);
    f(c, "F", F[0] + 4, F[1] + 16, C.text, "left", 14);
    const wf = f(c, "F", F2[0] - 10, F2[1] + 16, C.text, "right", 14); t(c, "′", F2[0] - 9, F2[1] + 12, { farbe: C.text, gr: 14 });
    f(c, "P", P[0] + 4, P[1] - 10, C.text, "left", 15);
    f(c, "r", (F[0] + P[0]) / 2 + 8, (F[1] + P[1]) / 2, C.v, "left", 15);
    hut(c, "", "r", (F2[0] + P[0]) / 2 - 8, (F2[1] + P[1]) / 2 - 4, C.a, "right", 15, "tilde");
    const phi = Math.atan2(Pm[1], Pm[0] - cc);
    bogen(c, F[0], F[1], s * 0.32, -phi, 0, C.text_2, 1.3);
    f(c, "φ", F[0] + s * 0.46 * Math.cos(phi / 2), F[1] - s * 0.46 * Math.sin(phi / 2), C.text, "center", 14);
    linie(c, [[F2[0], M[1] + s * 0.32], [F[0], M[1] + s * 0.32]], C.text_2, 1);
    f(c, "2c", M[0], M[1] + s * 0.32 + 14, C.text_2, "center", 13.5);
  },

  // Komplexe Ebene: Produkt und Konjugation
  komplex(c, w, h) {
    const s = Math.min(w, h) * 0.26, O = [w * 0.36, h * 0.6];
    pfeil(c, O[0] - s * 1.2, O[1], O[0] + s * 2.4, O[1], C.text_3, 1.2, 7);
    pfeil(c, O[0], O[1] + s * 1.45, O[0], O[1] - s * 2.2, C.text_3, 1.2, 7);
    t(c, "Re", O[0] + s * 2.4, O[1] + 14, { ausr: "right", farbe: C.text_2 });
    t(c, "Im", O[0] + 8, O[1] - s * 2.15, { farbe: C.text_2 });
    const Z = (r, a) => [O[0] + r * s * Math.cos(a), O[1] - r * s * Math.sin(a)];
    const rz = 1.35, az = 0.38, rw = 1.2, aw = 0.62;
    const z = Z(rz, az), wv = Z(rw, aw), zw = Z(rz * rw, az + aw), zq = Z(rz, -az);
    bogen(c, O[0], O[1], s, -Math.PI, 0.001, C.linie_2, 1); bogen(c, O[0], O[1], s, 0, Math.PI, C.linie_2, 1);
    pfeil(c, O[0], O[1], z[0], z[1], C.ort, 2.4);
    pfeil(c, O[0], O[1], wv[0], wv[1], C.v, 2.4);
    pfeil(c, O[0], O[1], zw[0], zw[1], C.F, 2.6);
    pfeil(c, O[0], O[1], zq[0], zq[1], C.text_3, 1.8);
    gestr(c, z, zq);
    f(c, "z", z[0] + 8, z[1] + 4, C.ort, "left", 15);
    f(c, "w", wv[0] + 8, wv[1] - 2, C.v, "left", 15);
    f(c, "zw", zw[0] + 6, zw[1] - 8, C.F, "left", 15);
    hut(c, "", "z", zq[0] + 8, zq[1] + 8, C.text_2, "left", 15, "strich");
    bogen(c, O[0], O[1], s * 0.55, -(az + aw), -az, C.F, 1.4);
    bogen(c, O[0], O[1], s * 0.38, -az, 0, C.ort, 1.4);
    f(c, "φ_z", O[0] + s * 0.42, O[1] - s * 0.1, C.ort, "left", 12.5);
    t(c, "Einheitskreis", Z(1, -2.0)[0] - 6, Z(1, -2.0)[1] + 10, { ausr: "right", farbe: C.text_3 });
  },

  // Umlaufender Zeiger und seine Projektion
  zeiger(c, w, h) {
    const R = Math.min(h * 0.36, w * 0.17), O = [w * 0.2, h * 0.5];
    kreis(c, O[0], O[1], R, null, C.linie_2, 1);
    linie(c, [[O[0] - R - 10, O[1]], [O[0] + R + 10, O[1]]], C.text_3, 1);
    linie(c, [[O[0], O[1] - R - 10], [O[0], O[1] + R + 10]], C.text_3, 1);
    const ph = 0.9, Z = [O[0] + R * Math.cos(ph), O[1] - R * Math.sin(ph)];
    pfeil(c, O[0], O[1], Z[0], Z[1], C.ort, 2.4);
    linie(c, [Z, [Z[0], O[1]]], C.text_3, 1.1, [3, 3]);
    linie(c, [[O[0], O[1]], [Z[0], O[1]]], C.F, 4);
    bogen(c, O[0], O[1], R * 0.3, -ph, 0, C.text_2, 1.2);
    f(c, "ωt", O[0] + R * 0.56 * Math.cos(ph / 2), O[1] - R * 0.56 * Math.sin(ph / 2), C.text, "center", 13);
    f(c, "A", (O[0] + Z[0]) / 2 - 8, (O[1] + Z[1]) / 2 - 6, C.ort, "right", 14);
    // Zeitverlauf rechts, Zeitachse nach unten gedreht wäre ungewohnt: Realteil über der Zeit
    const x0 = w * 0.46, x1 = w * 0.96;
    pfeil(c, x0, O[1], x1, O[1], C.text_3, 1.1, 7);
    pfeil(c, x0, O[1] + R + 8, x0, O[1] - R - 12, C.text_3, 1.1, 7);
    t(c, "t", x1, O[1] + 14, { ausr: "right", farbe: C.text_2 });
    const pts = []; for (let i = 0; i <= 200; i++) { const tt = i / 200; pts.push([x0 + tt * (x1 - x0 - 12), O[1] - 0.78 * R * Math.cos(ph + tt * 4 * Math.PI)]); }
    linie(c, pts, C.F, 2.2);
    f(c, "Re = A cos ωt", x0 + 10, O[1] - R - 4, C.F, "left", 13.5);
    punkt(c, x0, O[1] - 0.78 * R * Math.cos(ph), C.F, 3.5);
    gestr(c, [O[0] + R * Math.cos(ph), O[1] - R - 4], [O[0] + R * Math.cos(ph), O[1] + R + 4], C.linie_2);
  },

  // Richtungsfeld für den Fall mit Reibung
  richtungsfeld(c, w, h) {
    const b = { x0: w * 0.17, x1: w * 0.94, y0: h * 0.07, y1: h * 0.86 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 5, ymin: 0, ymax: 2 }, { xl: "t", yl: "v" });
    const F = (tt, v) => 1 - v; // in Einheiten mg/b und m/b
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 8; j++) {
      const tt = 0.2 + i * 0.4, v = 0.1 + j * 0.23, m = F(tt, v);
      const dx = (X(1) - X(0)), dy = (Y(0) - Y(1));
      const ux = dx, uy = m * dy, n = Math.hypot(ux, uy), L = 11;
      linie(c, [[X(tt) - L * ux / n, Y(v) + L * uy / n], [X(tt) + L * ux / n, Y(v) - L * uy / n]], C.linie_2, 1.3);
    }
    linie(c, [[X(0), Y(1)], [X(5), Y(1)]], C.text_2, 1.2, [6, 4]);
    for (const v0 of [0, 0.4, 1.7, 2.0]) kurve(c, X, Y, (tt) => 1 + (v0 - 1) * Math.exp(-tt), 0, 5, v0 === 0 ? C.v : C.ort, 2.2);
    marke(c, b.x0, Y(1), "mg/b", { lage: "links" });
    marke(c, X(1), b.y1, "m/b");
    t(c, "v(0) = 0", X(0.25), Y(0.2) + 14, { farbe: C.v });
  },

  // Barometrische Höhenformel
  barometrisch(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.94, y0: h * 0.08, y1: h * 0.84 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 20, ymin: 0, ymax: 1 }, { xl: "Höhe y in km", yl: "p/p₀" });
    for (let k = 5; k <= 15; k += 5) marke(c, X(k), b.y1, String(k));
    for (const p of [0.25, 0.5, 0.75, 1]) { marke(c, b.x0, Y(p), String(p), { lage: "links" }); linie(c, [[b.x0, Y(p)], [b.x1, Y(p)]], C.linie_2, 0.8, [2, 4]); }
    const H = 8.314 * 288 / (0.029 * 9.81) / 1000, G = 6.5, T0 = 288, ex = 0.029 * 9.81 / (8.314 * 0.0065);
    kurve(c, X, Y, (y) => Math.exp(-y / H), 0, 20, C.ort, 2.4);
    kurve(c, X, Y, (y) => Math.pow(1 - G * y / T0, ex), 0, 20, C.a, 2.4, [7, 4]);
    t(c, "isotherm, 288 K", X(12.5), Y(Math.exp(-12.5 / H)) - 16, { farbe: C.ort });
    t(c, "T linear abnehmend", X(16), Y(Math.pow(1 - G * 16 / T0, ex)) + 16, { ausr: "center", farbe: C.a });
    gestr(c, [X(H), Y(0)], [X(H), Y(Math.exp(-1))]);
    marke(c, X(H), b.y1 + 16, "H");
  },

  // Nullstellen des charakteristischen Polynoms und Lösungen
  wurzeln(c, w, h) {
    const reihen = [
      ["Kriechfall", [[-0.45, 0], [-1.55, 0]], (tt) => 1.15 * Math.exp(-0.45 * tt) - 0.15 * Math.exp(-1.55 * tt)],
      ["Grenzfall", [[-1, 0]], (tt) => (1 + tt) * Math.exp(-tt)],
      ["Schwingfall", [[-0.25, 1.4], [-0.25, -1.4]], (tt) => Math.exp(-0.25 * tt) * (Math.cos(1.4 * tt) + 0.18 * Math.sin(1.4 * tt))],
    ];
    const hz = h / 3;
    reihen.forEach(([name, nst, fn], k) => {
      const y0 = hz * k, cy = y0 + hz * 0.5, r = Math.min(hz * 0.36, w * 0.16);
      const cx = w * 0.2;
      linie(c, [[cx - r * 1.1, cy], [cx + r * 0.55, cy]], C.text_3, 1);
      linie(c, [[cx, cy - r], [cx, cy + r]], C.text_3, 1);
      nst.forEach(([re, im]) => {
        const px = cx + re * r * 0.6, py = cy - im * r * 0.6;
        linie(c, [[px - 5, py - 5], [px + 5, py + 5]], C.F, 2); linie(c, [[px - 5, py + 5], [px + 5, py - 5]], C.F, 2);
        if (nst.length === 1) { kreis(c, px, py, 8, null, C.F, 1.2); }
      });
      t(c, name, w * 0.96, y0 + 14, { ausr: "right", farbe: C.text_2, gew: 600 });
      const x0 = w * 0.44, x1 = w * 0.96;
      linie(c, [[x0, cy + r * 0.2], [x1, cy + r * 0.2]], C.text_3, 1);
      const pts = []; for (let i = 0; i <= 160; i++) { const tt = 10 * i / 160; pts.push([x0 + (x1 - x0) * i / 160, cy + r * 0.2 - r * 0.95 * fn(tt)]); }
      linie(c, pts, C.ort, 2.2);
      if (k < 2) linie(c, [[0, y0 + hz], [w, y0 + hz]], C.linie_2, 0.8);
    });
  },

  // Angetriebenes, stark gedämpftes Pendel
  angetrieben(c, w, h) {
    const d = 1.5, w0 = 1, eps = 1, Om = 1.6;
    const N = (w0 * w0 - Om * Om) ** 2 + (2 * d * Om) ** 2, a = (w0 * w0 - Om * Om) * eps / N, bb = -2 * d * Om * eps / N;
    const ph = (tt) => a * Math.sin(Om * tt) + bb * Math.cos(Om * tt), dph = (tt) => Om * (a * Math.cos(Om * tt) - bb * Math.sin(Om * tt));
    const q = Math.sqrt(d * d - w0 * w0), l1 = -d + q, l2 = -d - q;
    // Homogener Anteil mit phi(0)=0.5, dphi(0)=0
    const r0 = 0.5 - ph(0), v0 = -dph(0);
    const B = (v0 - l1 * r0) / (l2 - l1), A = r0 - B;
    const hom = (tt) => A * Math.exp(l1 * tt) + B * Math.exp(l2 * tt);
    const b = { x0: w * 0.07, x1: w * 0.96, y0: h * 0.16, y1: h * 0.94 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 20, ymin: -0.45, ymax: 0.6 }, { xl: "t", yl: "φ" });
    kurve(c, X, Y, hom, 0, 20, C.v, 2, [6, 4]);
    kurve(c, X, Y, ph, 0, 20, C.ort, 2, [3, 3]);
    kurve(c, X, Y, (tt) => hom(tt) + ph(tt), 0, 20, C.F, 2.4);
    [["homogen", C.v, [6, 4]], ["partikulär", C.ort, [3, 3]], ["Summe", C.F, null]].forEach(([name, farbe, st], i) => {
      const x = w * 0.3 + i * w * 0.2;
      linie(c, [[x, h * 0.06], [x + 22, h * 0.06]], farbe, 2.2, st);
      t(c, name, x + 28, h * 0.06, { farbe });
    });
  },

  // Euler gegen Verlet beim harmonischen Oszillator
  euler(c, w, h) {
    const b = { x0: w * 0.08, x1: w * 0.95, y0: h * 0.06, y1: h * 0.94 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 20, ymin: -3, ymax: 3 }, { xl: "t", yl: "x" });
    const dt = 0.1;
    const eul = [], ver = [];
    let x = 1, v = 0;
    for (let tt = 0; tt <= 20.001; tt += dt) { eul.push([X(tt), Y(x)]); const a = -x; x += v * dt; v += a * dt; }
    x = 1; v = 0; let a = -x;
    for (let tt = 0; tt <= 20.001; tt += dt) { ver.push([X(tt), Y(x)]); x += v * dt + 0.5 * a * dt * dt; const an = -x; v += 0.5 * (a + an) * dt; a = an; }
    kurve(c, X, Y, Math.cos, 0, 20, C.linie_2, 4);
    linie(c, eul, C.a, 2);
    linie(c, ver, C.ort, 2);
    t(c, "Euler", X(19.8), Y(2.85), { ausr: "right", farbe: C.a });
    t(c, "Verlet", X(19.8), Y(-1.25) + 12, { ausr: "right", farbe: C.ort });
  },
};
