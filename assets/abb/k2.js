// Abbildungen zu Kapitel 2: Kinematik
import { C, pfeil, kreis, f, t, linie, flaeche, punkt, bogen, kurve, achsen, marke, rechteck } from "./_z.js";

export default {
  // Ortsvektoren zu zwei Zeiten und Verschiebung
  ortsvektor(c, w, h) {
    const O = [w * 0.14, h * 0.84];
    const bahn = (s) => [w * (0.2 + 0.68 * s), h * (0.72 - 0.62 * Math.sin(Math.PI * s * 0.9) + 0.1 * s)];
    pfeil(c, O[0] - 6, O[1], w * 0.95, O[1], C.text_3, 1.1, 7);
    pfeil(c, O[0], O[1] + 6, O[0], h * 0.05, C.text_3, 1.1, 7);
    f(c, "x", w * 0.95, O[1] + 15, C.text_2, "right", 14);
    f(c, "y", O[0] + 9, h * 0.06, C.text_2, "left", 14);
    const pts = []; for (let i = 0; i <= 80; i++) pts.push(bahn(i / 80));
    linie(c, pts, C.text_3, 1.6, [5, 5]);
    const A = bahn(0.22), B = bahn(0.7);
    pfeil(c, O[0], O[1], A[0], A[1], C.ort, 2.2);
    pfeil(c, O[0], O[1], B[0], B[1], C.ort, 2.2);
    pfeil(c, A[0], A[1], B[0], B[1], C.text, 2);
    punkt(c, A[0], A[1], C.text); punkt(c, B[0], B[1], C.text);
    f(c, "r(t_1)", (O[0] + A[0]) / 2 - 8, (O[1] + A[1]) / 2, C.ort, "right");
    f(c, "r(t_2)", (O[0] + B[0]) / 2 + 12, (O[1] + B[1]) / 2 + 12, C.ort, "left");
    f(c, "Δr", (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - 14, C.text, "center");
    t(c, "Bahn", bahn(0.95)[0] - 4, bahn(0.95)[1] - 14, { ausr: "right", farbe: C.text_3 });
    f(c, "O", O[0] - 8, O[1] + 12, C.text_2, "right", 13);
  },

  // Bogenmass: Bogenlänge s = r φ
  bogen(c, w, h) {
    const M = [w * 0.3, h * 0.78], r = Math.min(w * 0.55, h * 0.66), a = -0.85;
    const P = [M[0] + r * Math.cos(a), M[1] + r * Math.sin(a)];
    flaeche(c, [M, ...Array.from({ length: 41 }, (_, i) => { const s = a * i / 40; return [M[0] + r * Math.cos(s), M[1] + r * Math.sin(s)]; })], C.flaeche_2, 0.8);
    linie(c, [M, [M[0] + r + 10, M[1]]], C.text_2, 1.4);
    linie(c, [M, P], C.text_2, 1.4);
    bogen(c, M[0], M[1], r, a, 0, C.ort, 3);
    bogen(c, M[0], M[1], r * 0.24, a, 0, C.text_2, 1.2);
    f(c, "φ", M[0] + r * 0.3, M[1] - r * 0.12, C.text, "left");
    f(c, "r", M[0] + r * 0.5, M[1] + 14, C.text_2, "center");
    f(c, "s = rφ", M[0] + r * Math.cos(a / 2) + 10, M[1] + r * Math.sin(a / 2), C.ort, "left");
    punkt(c, M[0], M[1], C.text);
    t(c, "Ein Radiant: s = r", w * 0.04, h * 0.1, { farbe: C.text_3 });
  },

  // Sekante und Tangente im x-t-Diagramm
  sekante(c, w, h) {
    const b = { x0: w * 0.12, x1: w * 0.92, y0: h * 0.08, y1: h * 0.84 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 1, ymin: 0, ymax: 1 }, { xl: "t", yl: "x" });
    const x = (s) => 0.1 + 0.25 * s + 0.65 * s * s;
    kurve(c, X, Y, x, 0, 1, C.ort, 2.4);
    const t1 = 0.35, t2 = 0.82, m = 0.25 + 1.3 * t1;
    const ms = (x(t2) - x(t1)) / (t2 - t1);
    linie(c, [[X(t1 - 0.3), Y(x(t1) - 0.3 * ms)], [X(t2 + 0.12), Y(x(t1) + (t2 - t1 + 0.12) * ms)]], C.text_2, 1.4, [5, 4]);
    linie(c, [[X(t1 - 0.3), Y(x(t1) - 0.3 * m)], [X(t1 + 0.5), Y(x(t1) + 0.5 * m)]], C.v, 2);
    linie(c, [[X(t1), Y(x(t1))], [X(t2), Y(x(t1))], [X(t2), Y(x(t2))]], C.text_3, 1.1, [3, 3]);
    punkt(c, X(t1), Y(x(t1))); punkt(c, X(t2), Y(x(t2)));
    f(c, "Δt", (X(t1) + X(t2)) / 2, Y(x(t1)) + 14, C.text_2, "center", 14);
    f(c, "Δx", X(t2) + 6, (Y(x(t1)) + Y(x(t2))) / 2, C.text_2, "left", 14);
    t(c, "Sekante: mittlere Geschwindigkeit", X(0.06), b.y0 + 14, { farbe: C.text_2 });
    t(c, "Tangente: v(t₁)", X(0.06), b.y0 + 32, { farbe: C.v });
    marke(c, X(t1), b.y1, "t_1"); marke(c, X(t2), b.y1, "t_2");
  },

  // Beschleunigung auf gekrümmter Bahn: Δv zeigt ins Innere der Krümmung
  beschl(c, w, h) {
    const M = [w * 0.5, h * 1.25], R = h * 1.0;
    const P = (a) => [M[0] + R * Math.cos(a), M[1] + R * Math.sin(a)];
    const pts = []; for (let i = 0; i <= 60; i++) pts.push(P(-Math.PI / 2 - 0.75 + 1.5 * i / 60));
    linie(c, pts, C.text_3, 1.5, [5, 5]);
    const a1 = -Math.PI / 2 - 0.42, a2 = -Math.PI / 2 + 0.42, L = w * 0.24;
    const A = P(a1), B = P(a2);
    const v1 = [-Math.sin(a1) * L, Math.cos(a1) * L], v2 = [-Math.sin(a2) * L, Math.cos(a2) * L];
    const u1 = v1, u2 = v2;
    pfeil(c, A[0], A[1], A[0] + u1[0], A[1] + u1[1], C.v, 2.2);
    pfeil(c, B[0], B[1], B[0] + u2[0], B[1] + u2[1], C.v, 2.2);
    punkt(c, A[0], A[1]); punkt(c, B[0], B[1]);
    f(c, "v_1", A[0] + u1[0] / 2 + 4, A[1] + u1[1] / 2 + 16, C.v, "center");
    f(c, "v_2", B[0] + u2[0] / 2 + 14, B[1] + u2[1] / 2 - 6, C.v, "center");
    // Dreieck der Geschwindigkeiten rechts oben
    const Q = [w * 0.66, h * 0.16];
    pfeil(c, Q[0], Q[1], Q[0] + u1[0], Q[1] + u1[1], C.v, 1.8);
    pfeil(c, Q[0], Q[1], Q[0] + u2[0], Q[1] + u2[1], C.v, 1.8);
    pfeil(c, Q[0] + u1[0], Q[1] + u1[1], Q[0] + u2[0], Q[1] + u2[1], C.a, 2.2);
    f(c, "Δv", Q[0] + (u1[0] + u2[0]) / 2 + 10, Q[1] + (u1[1] + u2[1]) / 2 + 12, C.a, "left");
    t(c, "Δv zeigt zur Innenseite der Kurve", w * 0.04, h * 0.94, { farbe: C.text_2 });
  },

  // v-t-Diagramm: Fläche = Ortsänderung
  vtflaeche(c, w, h) {
    const b = { x0: w * 0.12, x1: w * 0.92, y0: h * 0.1, y1: h * 0.84 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 1, ymin: 0, ymax: 1 }, { xl: "t", yl: "v" });
    const v = (s) => 0.22 + 0.62 * s;
    const t1 = 0.15, t2 = 0.85;
    flaeche(c, [[X(t1), Y(0)], [X(t1), Y(v(t1))], [X(t2), Y(v(t2))], [X(t2), Y(0)]], C.ort, 0.14);
    linie(c, [[X(t1), Y(0)], [X(t1), Y(v(t1))]], C.text_3, 1, [3, 3]);
    linie(c, [[X(t2), Y(0)], [X(t2), Y(v(t2))]], C.text_3, 1, [3, 3]);
    kurve(c, X, Y, v, 0, 1, C.v, 2.4);
    linie(c, [[X(0.45), Y(v(0.45))], [X(0.75), Y(v(0.45))], [X(0.75), Y(v(0.75))]], C.a, 1.6);
    f(c, "a = Steigung", X(0.77), Y(v(0.58)), C.a, "left", 13.5);
    f(c, "Δx = Fläche", X(0.5), Y(0.22), C.ort, "center");
    marke(c, X(t1), b.y1, "t_1"); marke(c, X(t2), b.y1, "t_2");
    marke(c, b.x0, Y(v(0)), "v_0", { lage: "links" });
  },

  // senkrechter Wurf: a, v, z untereinander
  dreidiagramme(c, w, h) {
    const T = 1, g = 2, v0 = 1; // schematisch: v0/g = 0.5
    const zeile = (i, yl, f0, ymin, ymax, farbe) => {
      const hh = h / 3;
      const b = { x0: w * 0.13, x1: w * 0.9, y0: i * hh + hh * 0.14, y1: i * hh + hh * 0.84 };
      const { X, Y } = achsen(c, b, { xmin: 0, xmax: T, ymin, ymax }, { xl: "t", yl });
      kurve(c, X, Y, f0, 0, T, farbe, 2.3);
      linie(c, [[X(0.5), b.y0], [X(0.5), b.y1]], C.text_3, 1, [3, 3]);
      return { X, Y, b };
    };
    zeile(0, "a", () => -g * 0.5, -1.3, 0.4, C.a);
    zeile(1, "v", (s) => v0 - g * s, -1.2, 1.2, C.v);
    const z = zeile(2, "z", (s) => v0 * s - g * s * s / 2, -0.05, 0.3, C.ort);
    t(c, "Umkehrpunkt: v = 0", z.X(0.52), h / 3 + h / 3 * 0.18, { farbe: C.text_2 });
    t(c, "a = −g ist konstant", w * 0.5, h / 3 * 0.42, { farbe: C.text_2 });
  },

  // waagrechter Wurf: stroboskopische Positionen
  waagrecht(c, w, h) {
    const n = 6, dt = 1, vx = 1, g = 0.3;
    const sx = w * 0.12, sz = h * 0.07, X0 = w * 0.16, Z0 = h * 0.12;
    const P = (k) => [X0 + sx * vx * k * dt, Z0 + sz * g * (k * dt) ** 2 / 0.6];
    linie(c, [[X0 - 30, Z0 + 8], [X0, Z0 + 8]], C.text_3, 1.4);
    const pts = []; for (let i = 0; i <= 60; i++) { const k = n * i / 60; pts.push(P(k)); }
    linie(c, pts, C.text_3, 1.4, [4, 4]);
    for (let k = 0; k <= n; k++) {
      const [x, z] = P(k);
      if (z > h * 0.9) break;
      linie(c, [[x, h * 0.92], [x, h * 0.95]], C.text_3, 1);
      linie(c, [[X0 - 14, z], [X0 - 10, z]], C.text_3, 1);
      kreis(c, x, z, 6, C.koerper, C.koerper_rand, 1.4);
      if (k === 3) {
        const vz = (P(3.05)[1] - P(2.95)[1]) / 0.1;
        pfeil(c, x, z, x + sx * 0.9, z, C.v, 2);
        pfeil(c, x, z, x, z + vz * 0.9, C.v, 2);
        f(c, "v_x", x + sx * 0.9 + 4, z - 10, C.v, "left");
        f(c, "v_z", x + 8, z + vz * 0.9, C.v, "left");
      }
    }
    t(c, "gleiche Abstände in x", w * 0.04, h * 0.99, { farbe: C.text_3, basis: "bottom" });
    t(c, "wachsende Abstände in z", w * 0.95, h * 0.1, { ausr: "right", farbe: C.text_3 });
  },

  // Wurfweiten für verschiedene Winkel bei gleichem v0
  winkel(c, w, h) {
    const b = { x0: w * 0.06, x1: w * 0.96, y0: h * 0.08, y1: h * 0.86 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 1.08, ymin: 0, ymax: 0.56 }, { xl: "x", yl: "z" });
    const wink = [15, 30, 45, 60, 75];
    const farben = [C.text_3, C.ort, C.text, C.ort, C.text_3];
    wink.forEach((a, i) => {
      const r = (a * Math.PI) / 180, R = Math.sin(2 * r);
      kurve(c, X, Y, (x) => x * Math.tan(r) - x * x * Math.tan(r) / R, 0, R, farben[i], a === 45 ? 2.6 : 1.8, a === 45 ? null : (a > 45 ? [6, 4] : null));
      const xs = R * 0.5, zs = R * Math.tan(r) / 4;
      f(c, a + "°", X(xs), Y(zs) - 10, farben[i], "center", 13);
    });
    t(c, "45°: grösste Weite", X(1), Y(0) + 16, { ausr: "center", farbe: C.text });
    t(c, "30° und 60° (gestrichelt) treffen am selben Punkt", X(0.02), b.y0 + 4, { farbe: C.text_2 });
  },

  // gleichförmige Kreisbewegung: r, v, a
  kreisvek(c, w, h) {
    const M = [w * 0.42, h * 0.52], R = Math.min(w, h) * 0.34;
    kreis(c, M[0], M[1], R, null, C.text_3, 1.4);
    const a = -0.75, P = [M[0] + R * Math.cos(a), M[1] + R * Math.sin(a)];
    pfeil(c, M[0], M[1], P[0], P[1], C.ort, 2.2);
    const L = R * 0.8, tv = [Math.sin(a), -Math.cos(a)];
    pfeil(c, P[0], P[1], P[0] + tv[0] * L, P[1] + tv[1] * L, C.v, 2.4);
    pfeil(c, P[0], P[1], P[0] - Math.cos(a) * R * 0.55, P[1] - Math.sin(a) * R * 0.55, C.a, 2.4);
    punkt(c, M[0], M[1]); kreis(c, P[0], P[1], 6, C.koerper, C.koerper_rand, 1.4);
    f(c, "r", (M[0] + P[0]) / 2 - 10, (M[1] + P[1]) / 2 - 2, C.ort, "right");
    f(c, "v", P[0] + tv[0] * L + 8, P[1] + tv[1] * L, C.v, "left");
    f(c, "a", P[0] - Math.cos(a) * R * 0.35 + 12, P[1] - Math.sin(a) * R * 0.35 + 8, C.a, "left");
    bogen(c, M[0], M[1], R * 0.22, a, 0, C.text_2, 1.2);
    f(c, "φ", M[0] + R * 0.3, M[1] - R * 0.1, C.text, "left");
    linie(c, [M, [M[0] + R + 14, M[1]]], C.text_3, 1, [3, 3]);
  },

  // Polarkoordinaten: Einheitsvektoren
  polar(c, w, h) {
    const O = [w * 0.16, h * 0.84];
    pfeil(c, O[0] - 6, O[1], w * 0.95, O[1], C.text_3, 1.1, 7);
    pfeil(c, O[0], O[1] + 6, O[0], h * 0.05, C.text_3, 1.1, 7);
    f(c, "x", w * 0.95, O[1] + 15, C.text_2, "right", 14);
    f(c, "y", O[0] + 9, h * 0.06, C.text_2, "left", 14);
    const phi = 0.72, r = Math.min(w * 0.55, h * 0.62);
    const P = [O[0] + r * Math.cos(phi), O[1] - r * Math.sin(phi)];
    pfeil(c, O[0], O[1], P[0], P[1], C.ort, 2);
    const L = Math.min(w, h) * 0.2;
    pfeil(c, P[0], P[1], P[0] + L * Math.cos(phi), P[1] - L * Math.sin(phi), C.text, 2.2);
    pfeil(c, P[0], P[1], P[0] - L * Math.sin(phi), P[1] - L * Math.cos(phi), C.text, 2.2);
    punkt(c, P[0], P[1]);
    f(c, "e_r", P[0] + L * Math.cos(phi) + 6, P[1] - L * Math.sin(phi), C.text, "left");
    f(c, "e_φ", P[0] - L * Math.sin(phi) - 6, P[1] - L * Math.cos(phi) - 4, C.text, "right");
    f(c, "r", (O[0] + P[0]) / 2 + 6, (O[1] + P[1]) / 2 + 12, C.ort, "left");
    bogen(c, O[0], O[1], r * 0.28, -phi, 0, C.text_2, 1.2);
    f(c, "φ", O[0] + r * 0.33, O[1] - r * 0.1, C.text, "left");
    linie(c, [[P[0], P[1]], [P[0], O[1]]], C.text_3, 1, [3, 3]);
    linie(c, [[P[0], P[1]], [O[0], P[1]]], C.text_3, 1, [3, 3]);
    f(c, "r cos φ", P[0], O[1] + 15, C.text_2, "center", 13);
    f(c, "r sin φ", O[0] - 6, P[1], C.text_2, "right", 13);
  },

  // beschleunigte Kreisbewegung: Tangential- und Normalkomponente
  tangential(c, w, h) {
    const M = [w * 0.38, h * 0.6], R = Math.min(w * 0.42, h * 0.46);
    bogen(c, M[0], M[1], R, Math.PI * 1.02, Math.PI * 2.1, C.text_3, 1.4);
    const a = -0.95, P = [M[0] + R * Math.cos(a), M[1] + R * Math.sin(a)];
    const er = [Math.cos(a), Math.sin(a)], ep = [-Math.sin(a), Math.cos(a)];
    // Bewegung im Gegenuhrzeigersinn (Bildschirm): Tangente = -ep
    const at = [-ep[0] * R * 0.42, -ep[1] * R * 0.42], an = [-er[0] * R * 0.55, -er[1] * R * 0.55];
    linie(c, [M, P], C.text_3, 1, [3, 3]);
    pfeil(c, P[0], P[1], P[0] + at[0], P[1] + at[1], C.a, 2);
    pfeil(c, P[0], P[1], P[0] + an[0], P[1] + an[1], C.a, 2);
    linie(c, [[P[0] + at[0], P[1] + at[1]], [P[0] + at[0] + an[0], P[1] + at[1] + an[1]], [P[0] + an[0], P[1] + an[1]]], C.text_3, 1, [3, 3]);
    pfeil(c, P[0], P[1], P[0] + at[0] + an[0], P[1] + at[1] + an[1], C.a, 2.8);
    kreis(c, P[0], P[1], 6, C.koerper, C.koerper_rand, 1.4); punkt(c, M[0], M[1]);
    f(c, "a_t", P[0] + at[0] - 4, P[1] + at[1] - 12, C.a, "center", 14);
    f(c, "a_n = v^2/r", P[0] + an[0] + 8, P[1] + an[1] + 16, C.a, "left", 14);
    f(c, "a", P[0] + (at[0] + an[0]) * 0.55 - 10, P[1] + (at[1] + an[1]) * 0.55 - 4, C.a, "right", 15);
  },

  // Winkelgeschwindigkeit als Vektor, v = ω × r
  omega(c, w, h) {
    const M = [w * 0.46, h * 0.62], rx = w * 0.3, ry = h * 0.11;
    c.save(); c.strokeStyle = C.text_3; c.lineWidth = 1.4; c.beginPath(); c.ellipse(M[0], M[1], rx, ry, 0, 0, 2 * Math.PI); c.stroke(); c.restore();
    pfeil(c, M[0], M[1] + ry + 30, M[0], h * 0.06, C.dreh, 2.6, 10);
    f(c, "ω", M[0] + 10, h * 0.1, C.dreh, "left", 16);
    linie(c, [[M[0], M[1]], [M[0], M[1] + ry + 30]], C.dreh, 2.6);
    const a = 0.5, P = [M[0] + rx * Math.cos(a), M[1] + ry * Math.sin(a)];
    const O = [M[0], M[1] - h * 0.2];
    pfeil(c, O[0], O[1], P[0], P[1], C.ort, 2);
    linie(c, [M, P], C.text_3, 1, [3, 3]);
    const tx = -rx * Math.sin(a), ty = ry * Math.cos(a), L = Math.hypot(tx, ty);
    pfeil(c, P[0], P[1], P[0] + tx / L * w * 0.22, P[1] + ty / L * w * 0.22, C.v, 2.4);
    kreis(c, P[0], P[1], 5.5, C.koerper, C.koerper_rand, 1.4);
    f(c, "r", (O[0] + P[0]) / 2 + 10, (O[1] + P[1]) / 2 - 6, C.ort, "left");
    f(c, "v = ω × r", P[0] + tx / L * w * 0.22 - 4, P[1] + ty / L * w * 0.22 + 16, C.v, "center");
    // Drehsinn
    bogen(c, M[0], h * 0.2, 16, 0.2, Math.PI * 1.6, C.dreh, 1.4);
    t(c, "Rechte-Hand-Regel", w * 0.04, h * 0.94, { farbe: C.text_3 });
  },

  // Beispiel Weitsprung
  weitsprung(c, w, h) {
    const g = 9.81, v0 = 10, a = 25 * Math.PI / 180, y0 = 0.7, tL = 1.0, xL = v0 * Math.cos(a) * tL;
    const sx = (w * 0.84) / xL, sy = sx, X = (x) => w * 0.08 + x * sx, Y = (y) => h * 0.86 - y * sy * 1.6;
    linie(c, [[X(-0.4), Y(0)], [X(xL + 0.5), Y(0)]], C.text_3, 1.4);
    linie(c, [[X(-0.4), Y(y0)], [X(0), Y(y0)]], C.text_3, 1.4);
    kurve(c, X, Y, (x) => { const t = x / (v0 * Math.cos(a)); return y0 + v0 * Math.sin(a) * t - g * t * t / 2; }, 0, xL, C.ort, 2.4);
    const tm = v0 * Math.sin(a) / g, xm = v0 * Math.cos(a) * tm, ym = y0 + v0 * v0 * Math.sin(a) ** 2 / (2 * g);
    linie(c, [[X(xm), Y(ym)], [X(xm), Y(0)]], C.text_3, 1, [3, 3]);
    pfeil(c, X(0), Y(y0), X(0) + 60 * Math.cos(a), Y(y0) - 60 * Math.sin(a), C.v, 2.2);
    f(c, "v_0", X(0) + 64 * Math.cos(a) + 4, Y(y0) - 60 * Math.sin(a) - 4, C.v, "left", 14);
    f(c, "y_{max}", X(xm) + 6, Y(ym) - 12, C.text_2, "left", 13.5);
    f(c, "0.70 m", X(-0.2), Y(y0 / 2), C.text_2, "center", 13);
    f(c, "x ≈ 9.1 m", X(xL), Y(0) + 15, C.text_2, "right", 13);
  },
  // Schuss auf eine fallende Scheibe
  zielscheibe(c, w, h) {
    const b = { x0: w * 0.08, x1: w * 0.94, y0: h * 0.08, y1: h * 0.9 };
    const S = 4, H = 1.5, g = 9.81, v0 = 7.5, L = Math.hypot(S, H), ca = S / L, sa = H / L;
    const X = (x) => b.x0 + x / 4.6 * (b.x1 - b.x0), Y = (y) => b.y1 - (y + 1.3) / 3.2 * (b.y1 - b.y0);
    linie(c, [[X(-0.2), Y(-1.2)], [X(4.6), Y(-1.2)]], C.text_3, 1.4);
    linie(c, [[X(0), Y(0)], [X(S), Y(H)]], C.text_3, 1.2, [5, 4]);
    const t1 = L / v0;
    kurve(c, (s) => X(s), Y, (x) => { const t = x / (v0 * ca); return v0 * sa * t - 0.5 * g * t * t; }, 0, S, C.ort, 2.4);
    // Kanone
    c.save(); c.translate(X(0), Y(0)); c.rotate(-Math.atan2(Y(0) - Y(H), X(S) - X(0)));
    rechteck(c, -26, -7, 32, 14, C.koerper, C.koerper_rand, 3); c.restore();
    // Scheibe: Start und Treffpunkt
    const yt = H - 0.5 * g * t1 * t1;
    rechteck(c, X(S) - 3, Y(H) - 16, 8, 32, C.flaeche_2, C.text_3, 2, 1);
    rechteck(c, X(S) - 3, Y(yt) - 16, 8, 32, C.F, null, 2);
    pfeil(c, X(S) + 18, Y(H), X(S) + 18, Y(yt) - 4, C.F, 1.8, 8);
    f(c, "½gt²", X(S) + 24, Y((H + yt) / 2), C.F, "left", 13);
    pfeil(c, X(S) * 0 + X(S * 0.5), Y(H * 0.5), X(S * 0.5), Y(H * 0.5 - 0.5 * g * (t1 / 2) ** 2) - 3, C.text_3, 1.2, 6);
    punkt(c, X(0), Y(0), C.text, 3.5);
    f(c, "s", X(S / 2), Y(-1.2) + 14, C.text_2, "center", 14);
    linie(c, [[X(S), Y(-1.2)], [X(S), Y(H)]], C.text_3, 1, [2, 3]);
    f(c, "h", X(S) - 10, Y(H / 2 + 0.25), C.text_2, "right", 14);
    t(c, "Ziellinie", X(1.4), Y(0.53) - 14, { farbe: C.text_2 });
    t(c, "Boden", X(0.1), Y(-1.2) - 10, { farbe: C.text_3 });
  },
};
