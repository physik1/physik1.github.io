// Abbildungen zu Kapitel 1: Einführung
import { C, pfeil, kreis, f, t, linie, flaeche, punkt, kurve, achsen, marke, rechteck } from "./_z.js";

function kasten(c, x, y, b, h, titel, unter, hervor = false) {
  rechteck(c, x - b / 2, y - h / 2, b, h, hervor ? C.text : C.flaeche_2, null, 12);
  t(c, titel, x, y - (unter ? 8 : 0), { ausr: "center", farbe: hervor ? C.papier : C.text, gew: 600, gr: 13.5 });
  if (unter) t(c, unter, x, y + 11, { ausr: "center", farbe: hervor ? C.papier : C.text_2, gr: 12 });
}

export default {
  // Kreislauf der physikalischen Methode
  methode(c, w, h) {
    const M = [w / 2, h / 2], rx = w * 0.31, ry = h * 0.3, b = Math.min(150, w * 0.36), hh = 48;
    const P = [[M[0], M[1] - ry], [M[0] + rx, M[1]], [M[0], M[1] + ry], [M[0] - rx, M[1]]];
    const txt = [["Beobachtung", "Messung mit Fehler"], ["Modell", "Idealisierung"], ["Vorhersage", "Rechnung"], ["Experiment", "Test, Gültigkeit"]];
    for (let i = 0; i < 4; i++) {
      const A = P[i], B = P[(i + 1) % 4];
      const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
      const k0 = 0.32, k1 = 0.7;
      pfeil(c, A[0] + dx * k0, A[1] + dy * k0, A[0] + dx * k1, A[1] + dy * k1, C.text_3, 1.6, 8);
    }
    P.forEach((p, i) => kasten(c, p[0], p[1], b, hh, txt[i][0], txt[i][1], i === 1));
  },

  // SI-Präfixe auf logarithmischer Skala
  praefixe(c, w, h) {
    const pr = [["f", -15], ["p", -12], ["n", -9], ["µ", -6], ["m", -3], ["", 0], ["k", 3], ["M", 6], ["G", 9], ["T", 12]];
    const x0 = w * 0.06, x1 = w * 0.94, y = h * 0.5;
    const X = (e) => x0 + (e + 15) / 27 * (x1 - x0);
    linie(c, [[x0, y], [x1, y]], C.text_3, 1.4);
    pr.forEach(([p, e]) => {
      linie(c, [[X(e), y - 6], [X(e), y + 6]], C.text_2, 1.4);
      t(c, p || "—", X(e), y - 20, { ausr: "center", farbe: C.text, gew: 650, gr: 15 });
      f(c, "10^{" + e + "}", X(e), y + 22, C.text_2, "center", 12);
    });
    t(c, "Jeder Schritt: Faktor 1000", w / 2, h * 0.9, { ausr: "center", farbe: C.text_3 });
  },

  // Zahlenwert und Einheit
  einheit(c, w, h) {
    const x0 = w * 0.08, x1 = w * 0.92, L = x1 - x0;
    rechteck(c, x0, h * 0.42, L, 16, C.ort, null, 3);
    const skala = (y, n, wort, oben) => {
      linie(c, [[x0, y], [x1, y]], C.text_3, 1);
      for (let i = 0; i <= n; i++) {
        const x = x0 + L * i / n, lang = i % (n / 2) === 0;
        linie(c, [[x, y], [x, y + (oben ? -1 : 1) * (lang ? 8 : 4)]], C.text_3, 1);
      }
      t(c, wort, x1, y + (oben ? -18 : 20), { ausr: "right", farbe: C.text_2 });
    };
    skala(h * 0.34, 2, "l = 2 m", true);
    skala(h * 0.56, 20, "l = 200 cm", false);
    t(c, "Dieselbe Länge, zwei Zahlenwerte", x0, h * 0.86, { farbe: C.text });
    t(c, "Zahlenwert × Einheit bleibt gleich", x0, h * 0.95, { farbe: C.text_3 });
  },

  // Pendel: T wächst wie Wurzel der Länge
  pendelwurzel(c, w, h) {
    const b = { x0: w * 0.12, x1: w * 0.92, y0: h * 0.1, y1: h * 0.82 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 4.6, ymin: 0, ymax: 4.6 }, { xl: "l", yl: "T" });
    kurve(c, X, Y, (l) => 2 * Math.sqrt(l), 0, 4, C.ort, 2.4);
    for (const l of [1, 4]) {
      linie(c, [[X(l), b.y1], [X(l), Y(2 * Math.sqrt(l))], [b.x0, Y(2 * Math.sqrt(l))]], C.text_3, 1, [3, 3]);
      punkt(c, X(l), Y(2 * Math.sqrt(l)), C.ort);
    }
    marke(c, X(1), b.y1, "l_0"); marke(c, X(4), b.y1, "4l_0");
    marke(c, b.x0, Y(2), "T_0", { lage: "links" }); marke(c, b.x0, Y(4), "2T_0", { lage: "links" });
    f(c, "T ∝ √(l/g)", X(1.6), Y(1.3), C.ort, "left", 15);
  },

  // Aufbau der Mechanik
  aufbau(c, w, h) {
    const schmal = w < 640;
    const k = [["Kinematik", "Wie bewegt sich etwas?"], ["Dynamik", "Warum? Kräfte"], ["Erhaltungssätze", "Energie, Impuls, Drehimpuls"],
      ["Starre Körper", "Ausdehnung, Rotation"], ["Schwingungen", "Lineare Rückstellkraft"], ["Thermodynamik", "Viele Teilchen, Wärme"]];
    const n = k.length;
    if (!schmal) {
      const bw = (w - 40) / n, y = h * 0.5;
      k.forEach(([a, u], i) => {
        const x = 20 + bw * (i + 0.5);
        kasten(c, x, y, bw - 22, 62, a, "", i === 1);
        t(c, u, x, y + 52, { ausr: "center", farbe: C.text_2, gr: 12 });
        if (i < n - 1) pfeil(c, x + bw / 2 - 10, y, x + bw / 2 + 10, y, C.text_3, 1.6, 7);
      });
      t(c, "Newtons Gesetze", 20 + bw * 1.5, h * 0.16, { ausr: "center", farbe: C.text_3 });
      linie(c, [[20 + bw * 1.5, h * 0.22], [20 + bw * 1.5, h * 0.33]], C.text_3, 1, [3, 3]);
    } else {
      const bh = (h - 20) / n;
      k.forEach(([a, u], i) => {
        const y = 10 + bh * (i + 0.5);
        kasten(c, w * 0.3, y, w * 0.5, bh - 18, a, "", i === 1);
        t(c, u, w * 0.58, y, { farbe: C.text_2, gr: 12 });
        if (i < n - 1) pfeil(c, w * 0.3, y + bh / 2 - 9, w * 0.3, y + bh / 2 + 9, C.text_3, 1.4, 6);
      });
    }
  },
};
