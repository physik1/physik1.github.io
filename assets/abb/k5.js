// Abbildungen zu Kapitel 5: Starre Körper
import { C, pfeil, kreis, f, t, linie, flaeche, punkt, bogen, kurve, achsen, marke, rechteck } from "./_z.js";

function kreuz(c, x, y, farbe = C.text) { linie(c, [[x - 6, y - 6], [x + 6, y + 6]], farbe, 1.8); linie(c, [[x - 6, y + 6], [x + 6, y - 6]], farbe, 1.8); }

export default {
  // Schwerpunkt durch Aufhängen finden
  aufhaengen(c, w, h) {
    const form = [[-0.5, -0.35], [0.45, -0.45], [0.55, 0.1], [0.1, 0.5], [-0.45, 0.3]];
    const S = [0.02, -0.02];
    [0, 1].forEach((i) => {
      const M = [w * (0.27 + 0.48 * i), h * 0.56], s = Math.min(w * 0.36, h * 0.6);
      const P = form[i === 0 ? 0 : 2];
      const ang = Math.atan2(S[0] - P[0], S[1] - P[1]);
      const rot = ([x, y]) => { const dx = x - P[0], dy = y - P[1]; const cs = Math.cos(ang), sn = Math.sin(ang); return [M[0] + s * (dx * cs - dy * sn), h * 0.1 + s * (dx * sn + dy * cs)]; };
      flaeche(c, form.map(rot), C.koerper, 1, C.koerper_rand);
      const A = rot(P), B = rot(S);
      linie(c, [[A[0], h * 0.04], A], C.text_2, 1.4);
      linie(c, [A, [A[0] + (B[0] - A[0]) * 2.2, A[1] + (B[1] - A[1]) * 2.2]], C.F, 1.4, [5, 4]);
      punkt(c, A[0], A[1], C.text);
      if (i === 1) {
        const Q = rot(form[0]); linie(c, [Q, [Q[0] + (B[0] - Q[0]) * 2.2, Q[1] + (B[1] - Q[1]) * 2.2]], C.text_3, 1.2, [5, 4]);
        kreuz(c, B[0], B[1]); f(c, "S", B[0] + 10, B[1] - 8, C.text, "left");
      }
      t(c, i ? "zweiter Punkt" : "erster Punkt", M[0], h * 0.97, { ausr: "center", farbe: C.text_2 });
    });
  },

  // Stabiles, indifferentes, labiles Gleichgewicht
  gleichgewicht(c, w, h) {
    const n = 3, bw = w / n, yb = h * 0.66;
        const namen = ["stabil", "indifferent", "labil"];
    namen.forEach((name, i) => {
      const cx = bw * (i + 0.5), s = bw * 0.38;
      const kurveY = (x) => (i === 0 ? yb - 0.5 * s * x * x : i === 2 ? yb - 0.5 * s * (1 - x * x) : yb);
      const q = []; for (let k = 0; k <= 40; k++) { const x = -1 + 2 * k / 40; q.push([cx + x * s, kurveY(x)]); }
      linie(c, q, C.text_2, 2);
      const yk = kurveY(0) - 11;
      kreis(c, cx, yk, 10, C.koerper, C.koerper_rand, 1.4);
      t(c, name, cx, h * 0.86, { ausr: "center", farbe: C.text, gew: 600 });
      t(c, ["kehrt zurück", "bleibt liegen", "rollt weg"][i], cx, h * 0.96, { ausr: "center", farbe: C.text_2, gr: 11.5 });
    });
  },

  // Trägheitsmomente einfacher Körper
  traegheit(c, w, h) {
    const k = [["Stab, Mitte", "1/12 ml²"], ["Stab, Ende", "1/3 ml²"], ["Vollzylinder", "1/2 mR²"], ["Hohlzylinder", "mR²"], ["Vollkugel", "2/5 mR²"], ["Hohlkugel", "2/3 mR²"]];
    const n = k.length, bw = w / n, y = h * 0.42, R = Math.min(bw * 0.28, h * 0.24);
    k.forEach(([name, formel], i) => {
      const x = bw * (i + 0.5);
      linie(c, [[x, y - R - 22], [x, y + R + 22]], C.dreh, 1.6, [6, 4]);
      if (i === 0) rechteck(c, x - R * 1.2, y - 5, R * 2.4, 10, C.koerper, C.koerper_rand, 3);
      if (i === 1) rechteck(c, x, y - 5, R * 2.2, 10, C.koerper, C.koerper_rand, 3);
      if (i === 2 || i === 3) {
        c.save(); c.fillStyle = i === 2 ? C.koerper : C.papier; c.strokeStyle = C.koerper_rand; c.lineWidth = 1.4;
        c.beginPath(); c.rect(x - R, y - R * 0.8, 2 * R, R * 1.6); if (i === 2) c.fill(); c.stroke();
        c.beginPath(); c.ellipse(x, y - R * 0.8, R, R * 0.25, 0, 0, 2 * Math.PI); c.fillStyle = C.koerper; c.fill(); c.stroke();
        if (i === 3) { c.beginPath(); c.ellipse(x, y - R * 0.8, R * 0.82, R * 0.2, 0, 0, 2 * Math.PI); c.fillStyle = C.papier; c.fill(); c.stroke(); }
        c.restore();
      }
      if (i === 4) kreis(c, x, y, R, C.koerper, C.koerper_rand, 1.4);
      if (i === 5) { kreis(c, x, y, R, null, C.koerper_rand, 3); c.save(); c.strokeStyle = C.koerper_rand; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, R, R * 0.28, 0, 0, Math.PI); c.stroke(); c.restore(); }
      if (i === 4) { c.save(); c.strokeStyle = C.koerper_rand; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, R, R * 0.28, 0, 0, Math.PI); c.stroke(); c.restore(); }
      t(c, name, x, h * 0.8, { ausr: "center", farbe: C.text_2 });
      t(c, "I = " + formel, x, h * 0.92, { ausr: "center", farbe: C.text, gew: 600, gr: 14 });
    });
  },

  // Satz von Steiner
  steiner(c, w, h) {
    const S = [w * 0.58, h * 0.55];
    c.save(); c.fillStyle = C.koerper; c.strokeStyle = C.koerper_rand; c.lineWidth = 1.4;
    c.beginPath(); c.ellipse(S[0], S[1], w * 0.26, h * 0.3, 0.3, 0, 2 * Math.PI); c.fill(); c.stroke(); c.restore();
    const A = [w * 0.16, h * 0.55];
    linie(c, [[A[0], h * 0.06], [A[0], h * 0.94]], C.dreh, 1.8, [6, 4]);
    linie(c, [[S[0], h * 0.06], [S[0], h * 0.94]], C.dreh, 1.8, [6, 4]);
    kreuz(c, S[0], S[1]);
    pfeil(c, A[0], h * 0.86, S[0], h * 0.86, C.text_2, 1.4, 7); pfeil(c, S[0], h * 0.86, A[0], h * 0.86, C.text_2, 1.4, 7);
    f(c, "a", (A[0] + S[0]) / 2, h * 0.86 - 12, C.text, "center");
    f(c, "I_A", A[0] - 8, h * 0.1, C.dreh, "right"); f(c, "I_S", S[0] + 8, h * 0.1, C.dreh, "left");
    f(c, "S", S[0] + 10, S[1] - 10, C.text, "left");
    t(c, "I_A = I_S + ma²", w * 0.98, h * 0.97, { ausr: "right", farbe: C.text, gew: 600 });
  },

  // Physikalisches Pendel
  physpendel(c, w, h) {
    const A = [w * 0.42, h * 0.12], th = 0.4, L = h * 0.7;
    const rot = (x, y) => [A[0] + x * Math.cos(th) + y * Math.sin(th), A[1] - x * Math.sin(th) + y * Math.cos(th)];
    flaeche(c, [rot(-18, -14), rot(18, -14), rot(26, L), rot(-26, L)], C.koerper, 1, C.koerper_rand);
    linie(c, [[A[0] - 40, A[1]], [A[0] + 40, A[1]]], C.text_3, 2);
    punkt(c, A[0], A[1], C.text, 4);
    linie(c, [A, [A[0], A[1] + L]], C.text_3, 1, [4, 4]);
    const S = rot(0, L * 0.6);
    kreuz(c, S[0], S[1]);
    linie(c, [A, S], C.text, 1.4);
    f(c, "s", (A[0] + S[0]) / 2 + 8, (A[1] + S[1]) / 2, C.text, "left");
    pfeil(c, S[0], S[1], S[0], S[1] + h * 0.2, C.F, 2.2); f(c, "mg", S[0] + 6, S[1] + h * 0.2, C.F, "left");
    linie(c, [[A[0], S[1]], [S[0], S[1]]], C.text_3, 1, [3, 3]);
    f(c, "s sin φ", (A[0] + S[0]) / 2, S[1] - 12, C.text_2, "center", 13);
    bogen(c, A[0], A[1], 46, Math.PI / 2 - 0.02, Math.PI / 2 + th, C.text_2, 1.2, false);
    f(c, "φ", A[0] - 18, A[1] + 58, C.text, "center");
  },

  // Unwucht: L nicht parallel zu ω
  unwucht(c, w, h) {
    const M = [w * 0.5, h * 0.52], L = h * 0.38, a = 0.5;
    linie(c, [[M[0], h * 0.04], [M[0], h * 0.96]], C.text_3, 1.4);
    pfeil(c, M[0], M[1], M[0], h * 0.06, C.dreh, 2.6, 9); f(c, "ω", M[0] + 8, h * 0.1, C.dreh, "left");
    const P1 = [M[0] + L * Math.sin(a), M[1] - L * Math.cos(a)], P2 = [M[0] - L * Math.sin(a), M[1] + L * Math.cos(a)];
    linie(c, [P1, P2], C.text, 2.4);
    kreis(c, P1[0], P1[1], 11, C.koerper, C.koerper_rand, 1.4); kreis(c, P2[0], P2[1], 11, C.koerper, C.koerper_rand, 1.4);
    const Ldir = [-Math.cos(a), -Math.sin(a)], LL = h * 0.34;
    pfeil(c, M[0], M[1], M[0] + Ldir[0] * LL, M[1] + Ldir[1] * LL, C.dreh, 2.4, 9);
    f(c, "L", M[0] + Ldir[0] * LL - 8, M[1] + Ldir[1] * LL, C.dreh, "right");
    bogen(c, M[0], h * 0.12, 16, 0.3, Math.PI * 1.7, C.dreh, 1.2);
    t(c, "L läuft um die Achse: Lager spüren ein Drehmoment", w * 0.02, h * 0.98, { farbe: C.text_2, gr: 11.5, basis: "bottom" });
  },

  // Schwerer Kreisel: Präzession
  praezession(c, w, h) {
    const O = [w * 0.38, h * 0.86], a = 0.6, L = h * 0.56;
    const S = [O[0] + L * 0.6 * Math.sin(a), O[1] - L * 0.6 * Math.cos(a)];
    linie(c, [[O[0] - 50, O[1]], [O[0] + 80, O[1]]], C.text_3, 1.6);
    linie(c, [O, [O[0] + L * Math.sin(a), O[1] - L * Math.cos(a)]], C.text_2, 1.6);
    c.save(); c.translate(S[0], S[1]); c.rotate(a); c.fillStyle = C.koerper; c.strokeStyle = C.koerper_rand; c.lineWidth = 1.4;
    c.beginPath(); c.ellipse(0, 0, w * 0.13, h * 0.04, 0, 0, 2 * Math.PI); c.fill(); c.stroke(); c.restore();
    const Le = [O[0] + L * 1.05 * Math.sin(a), O[1] - L * 1.05 * Math.cos(a)];
    pfeil(c, O[0], O[1], Le[0], Le[1], C.dreh, 2.6, 9); f(c, "L", Le[0] + 8, Le[1], C.dreh, "left");
    pfeil(c, S[0], S[1], S[0], S[1] + h * 0.18, C.F, 2.2); f(c, "mg", S[0] - 8, S[1] + h * 0.16, C.F, "right");
    pfeil(c, Le[0], Le[1], Le[0] + w * 0.16, Le[1] + 6, C.a, 2.2); f(c, "dL ∥ M", Le[0] + w * 0.08, Le[1] - 14, C.a, "center", 13);
    c.save(); c.strokeStyle = C.text_3; c.setLineDash([4, 4]); c.lineWidth = 1.2; c.beginPath(); c.ellipse(O[0], Le[1], L * 1.05 * Math.sin(a), h * 0.05, 0, 0, 2 * Math.PI); c.stroke(); c.restore();
    t(c, "Präzession", O[0] - L * Math.sin(a) * 1.05 - 4, Le[1] - 16, { farbe: C.text_2 });
  },

  // Zykloide eines Randpunkts
  zykloide(c, w, h) {
    const R = h * 0.2, y0 = h * 0.88, x0 = w * 0.08;
    linie(c, [[0, y0], [w, y0]], C.text_3, 1.4);
    const pts = []; for (let i = 0; i <= 200; i++) { const p = 4 * Math.PI * i / 200; const x = x0 + R * (p - Math.sin(p)); if (x > w * 0.96) break; pts.push([x, y0 - R * (1 - Math.cos(p))]); }
    linie(c, pts, C.ort, 2.2);
    const p = Math.PI * 1.4, M = [x0 + R * p, y0 - R];
    kreis(c, M[0], M[1], R, null, C.text_2, 1.4);
    const P = [x0 + R * (p - Math.sin(p)), y0 - R * (1 - Math.cos(p))];
    punkt(c, P[0], P[1], C.ort, 4.5);
    const K = [M[0], y0];
    linie(c, [K, P], C.text_3, 1, [3, 3]);
    const dx = P[0] - K[0], dy = P[1] - K[1];
    pfeil(c, P[0], P[1], P[0] - dy * 0.55, P[1] + dx * 0.55, C.v, 2.2);
    punkt(c, K[0], K[1], C.text, 3.5);
    t(c, "Auflagepunkt ruht momentan", w * 0.02, y0 + 14, { farbe: C.text_2 });
    t(c, "v steht senkrecht zur Verbindung mit dem Auflagepunkt", w * 0.02, h * 0.06, { farbe: C.text_2, gr: 11.5 });
  },

  // Rollwettlauf
  wettlauf(c, w, h) {
    const k = [["Vollkugel", 2 / 5], ["Vollzylinder", 1 / 2], ["Hohlzylinder", 1], ["Gleiten ohne Reibung", 0]];
    const x0 = w * 0.38, x1 = w * 0.94, bh = h / (k.length + 1);
    k.forEach(([name, kk], i) => {
      const y = bh * (i + 0.8), a = 1 / (1 + kk);
      t(c, name, x0 - 10, y + 8, { ausr: "right", farbe: C.text_2 });
      rechteck(c, x0, y, (x1 - x0) * a, 16, i === 3 ? C.flaeche_2 : C.v, null, 4);
      f(c, (i === 3 ? "1" : (1 / (1 + kk)).toFixed(2)), x0 + (x1 - x0) * a + 6, y + 8, C.text, "left", 13);
    });
    t(c, "Beschleunigung in Einheiten von g sin θ", x0, h * 0.95, { farbe: C.text_3 });
  },

  // Rollreibung: verschobene Normalkraft
  rollreibung(c, w, h) {
    const R = Math.min(w * 0.24, h * 0.36), M = [w * 0.45, h * 0.12 + R], y0 = M[1] + R;
    linie(c, [[0, y0], [M[0] - 30, y0]], C.text_3, 1.4);
    c.save(); c.strokeStyle = C.text_3; c.lineWidth = 1.4; c.beginPath(); c.moveTo(M[0] - 30, y0); c.quadraticCurveTo(M[0], y0 + 10, M[0] + 30, y0); c.lineTo(w, y0); c.stroke(); c.restore();
    kreis(c, M[0], M[1], R, C.koerper, C.koerper_rand, 1.4);
    pfeil(c, M[0] + R * 0.95, M[1] - R * 0.2, M[0] + R * 0.95 + 50, M[1] - R * 0.2, C.v, 2); f(c, "v", M[0] + R + 56, M[1] - R * 0.2, C.v, "left");
    const e = R * 0.22;
    pfeil(c, M[0] + e, y0 + 4, M[0] + e, y0 - R * 0.7, C.F, 2.4); f(c, "F_N", M[0] + e + 6, y0 - R * 0.6, C.F, "left");
    linie(c, [[M[0], M[1]], [M[0], y0 + 16]], C.text_3, 1, [3, 3]);
    pfeil(c, M[0], y0 + 14, M[0] + e, y0 + 14, C.text_2, 1.2, 6);
    f(c, "e", M[0] + e / 2, y0 + 28, C.text_2, "center", 14);
    t(c, "Drehmoment e·F_N bremst", w * 0.02, h * 0.08, { farbe: C.text_2 });
  },

  // Beispiel Kreiskegel
  kegel(c, w, h) {
    const B = [w * 0.42, h * 0.9], H = h * 0.8, R0 = Math.min(w * 0.3, H * 0.55);
    flaeche(c, [[B[0] - R0, B[1]], [B[0] + R0, B[1]], [B[0], B[1] - H]], C.koerper, 1, C.koerper_rand);
    const z = 0.42, r = R0 * (1 - z), y = B[1] - H * z;
    rechteck(c, B[0] - r, y - 5, 2 * r, 10, C.ort, null, 2);
    linie(c, [[B[0], B[1]], [B[0], B[1] - H - 10]], C.text_3, 1, [4, 4]);
    pfeil(c, B[0] + R0 + 20, B[1], B[0] + R0 + 20, y, C.text_2, 1.2, 6); f(c, "z", B[0] + R0 + 26, (B[1] + y) / 2, C.text_2, "left");
    f(c, "R(z)", B[0] + r / 2, y - 16, C.ort, "center", 13.5);
    f(c, "dz", B[0] - r - 6, y, C.ort, "right", 13);
    kreuz(c, B[0], B[1] - H / 4); f(c, "S", B[0] + 10, B[1] - H / 4 + 2, C.text, "left");
    f(c, "h/4", B[0] - R0 * 0.5 - 4, B[1] - H / 8, C.text_2, "right", 13);
    f(c, "R_0", B[0] + R0 / 2, B[1] + 14, C.text_2, "center", 13);
  },
  // Garnrolle: Zugrichtung und Auflagepunkt
  garnrolle(c, w, h) {
    const yb = h * 0.84, R = h * 0.36, r = R * 0.5, M = [w * 0.36, yb - R];
    linie(c, [[w * 0.04, yb], [w * 0.96, yb]], C.text_3, 1.6);
    kreis(c, M[0], M[1], R, C.koerper, C.koerper_rand, 1.4);
    kreis(c, M[0], M[1], r, C.flaeche_2, C.koerper_rand, 1.2);
    punkt(c, M[0], M[1], C.text_3, 2.5);
    const th = 0.75, A = [M[0] + r * Math.sin(th), M[1] + r * Math.cos(th)], L = w * 0.4;
    const E = [A[0] + L * Math.cos(th), A[1] - L * Math.sin(th)];
    linie(c, [A, E], C.text, 1.3);
    pfeil(c, E[0] - 0.35 * L * Math.cos(th), E[1] + 0.35 * L * Math.sin(th), E[0], E[1], C.F, 2, 7);
    f(c, "F", E[0] + 6, E[1] - 4, C.F, "left", 15);
    const P = [M[0], yb];
    punkt(c, P[0], P[1], C.text, 3.5);
    f(c, "P", P[0] - 8, P[1] + 16, C.text, "right", 15);
    linie(c, [[A[0] - 0.55 * L * Math.cos(th), A[1] + 0.55 * L * Math.sin(th)], A], C.text_3, 1, [4, 4]);
    bogen(c, A[0], A[1], 34, -th, 0, C.text_2, 1.2);
    f(c, "θ", A[0] + 40, A[1] - 12, C.text_2, "left", 14);
    linie(c, [[M[0], M[1]], [M[0] + R * 0.7071, M[1] - R * 0.7071]], C.text_3, 1);
    f(c, "R", M[0] + R * 0.42, M[1] - R * 0.5, C.text_2, "left", 14);
    linie(c, [[M[0], M[1]], [M[0] - r, M[1]]], C.text_3, 1);
    f(c, "r", M[0] - r * 0.55, M[1] - 10, C.text_2, "center", 14);
  },
};
