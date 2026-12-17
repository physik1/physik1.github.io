// Abbildungen zu Kapitel 7: Thermodynamik
import { C, pfeil, kreis, f, t, linie, flaeche, punkt, bogen, kurve, achsen, marke, rechteck } from "./_z.js";


export default {
  // Wärmekapazität: T(t) bei konstanter Heizleistung
  tauchsieder(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.92, y0: h * 0.1, y1: h * 0.86 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 10, ymin: 0, ymax: 10 }, { xl: "t", yl: "T" });
    linie(c, [[X(0), Y(2)], [X(9.5), Y(2 + 0.85 * 9.5)]], C.F, 2.4);
    linie(c, [[X(0), Y(2)], [X(9.5), Y(2 + 0.42 * 9.5)]], C.ort, 2.4);
    marke(c, b.x0, Y(2), "T_0", { lage: "links" });
    t(c, "kleines C", X(6.4), Y(2 + 0.85 * 6.4) - 14, { farbe: C.F, ausr: "right" });
    t(c, "grosses C", X(9.4), Y(2 + 0.42 * 9.4) + 18, { farbe: C.ort, ausr: "right" });
    // Steigungsdreieck
    const x1 = 3.2, x2 = 5.2, m = 0.42;
    linie(c, [[X(x1), Y(2 + m * x1)], [X(x2), Y(2 + m * x1)], [X(x2), Y(2 + m * x2)]], C.text_3, 1.2, [3, 3]);
    f(c, "Δt", X((x1 + x2) / 2), Y(2 + m * x1) + 14, C.text_2, "center", 13);
    f(c, "ΔT", X(x2) + 6, Y(2 + m * (x1 + x2) / 2), C.text_2, "left", 13);
    t(c, "Steigung ΔT/Δt = P/C", w * 0.2, h * 0.04, { farbe: C.text_2 });
  },

  // Isotherme und Adiabate bei Kompression auf V/10
  feuerpumpe(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.92, y0: h * 0.1, y1: h * 0.86 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 1.08, ymin: 0, ymax: 26 }, { xl: "V", yl: "p" });
    const k = 1.4;
    kurve(c, X, Y, (v) => 1 / v, 0.1, 1, C.ort, 2.4);
    kurve(c, X, Y, (v) => Math.pow(v, -k), 0.1, 1, C.F, 2.4);
    punkt(c, X(1), Y(1), C.text);
    punkt(c, X(0.1), Y(10), C.ort);
    punkt(c, X(0.1), Y(Math.pow(0.1, -k)), C.F);
    linie(c, [[X(0.1), Y(0)], [X(0.1), Y(25.1)]], C.text_3, 1, [3, 3]);
    marke(c, X(0.1), b.y1, "V_0/10");
    marke(c, X(1), b.y1, "V_0");
    linie(c, [[X(0.5), Y(22)], [X(0.58), Y(22)]], C.F, 2.4); t(c, "Adiabate, p₂ ≈ 25 p₁", X(0.61), Y(22), { farbe: C.F });
    linie(c, [[X(0.5), Y(18.5)], [X(0.58), Y(18.5)]], C.ort, 2.4); t(c, "Isotherme, p₂ = 10 p₁", X(0.61), Y(18.5), { farbe: C.ort });
    t(c, "Start", X(1) - 6, Y(1) - 16, { ausr: "right" });
  },

  // Nullter Hauptsatz: A~C und B~C ⇒ A~B
  nullter(c, w, h) {
    const s = Math.min(w / 420, h / 300);
    const cx = w / 2, y0 = h * 0.5;
    const box = (x, y, n, farbe) => {
      rechteck(c, x - 50 * s, y - 34 * s, 100 * s, 68 * s, C.flaeche, farbe, 10 * s, 2);
      f(c, n, x, y, farbe, "center", 20);
    };
    const A = [cx - 130 * s, y0 + 55 * s], B = [cx + 130 * s, y0 + 55 * s], T = [cx, y0 - 70 * s];
    box(...A, "A", C.ort); box(...B, "B", C.F); box(...T, "C", C.text);
    t(c, "Thermometer", T[0], T[1] - 50 * s, { ausr: "center" });
    linie(c, [[A[0] + 30 * s, A[1] - 36 * s], [T[0] - 40 * s, T[1] + 36 * s]], C.text_2, 1.6);
    linie(c, [[B[0] - 30 * s, B[1] - 36 * s], [T[0] + 40 * s, T[1] + 36 * s]], C.text_2, 1.6);
    t(c, "im Gleichgewicht", (A[0] + T[0]) / 2 - 14 * s, (A[1] + T[1]) / 2 - 6 * s, { ausr: "right" });
    t(c, "im Gleichgewicht", (B[0] + T[0]) / 2 + 14 * s, (B[1] + T[1]) / 2 - 6 * s, { ausr: "left" });
    linie(c, [[A[0] + 54 * s, A[1]], [B[0] - 54 * s, B[1]]], C.richtig, 2, [6, 4]);
    t(c, "folgt: ebenfalls im Gleichgewicht", cx, A[1] + 56 * s, { ausr: "center", farbe: C.richtig });
  },

  // Gasthermometer: p(ϑ) für verschiedene Gasmengen, Extrapolation auf p = 0
  gasthermo(c, w, h) {
    const b = { x0: w * 0.06, x1: w * 0.94, y0: h * 0.1, y1: h * 0.84 };
    const tmin = -300, tmax = 160;
    const { X, Y } = achsen(c, b, { xmin: tmin, xmax: tmax, ymin: 0, ymax: 1.6 }, { xl: "ϑ", yl: "p" });
    const T0 = -273.15;
    for (const [m, farbe] of [[1.15, C.F], [0.8, C.a], [0.45, C.ort]]) {
      const p = (th) => m * (th - T0) / 273.15;
      linie(c, [[X(T0), Y(0)], [X(0), Y(p(0))]], farbe, 1.4, [5, 4]);
      linie(c, [[X(0), Y(p(0))], [X(140), Y(p(140))]], farbe, 2.4);
      punkt(c, X(0), Y(p(0)), farbe); punkt(c, X(100), Y(p(100)), farbe);
    }
    linie(c, [[X(0), b.y1], [X(0), b.y0 + 6]], C.text_3, 1);
    punkt(c, X(T0), Y(0), C.text, 4.5);
    marke(c, X(T0), b.y1, "−273.15");
    marke(c, X(0), b.y1, "0");
    marke(c, X(100), b.y1, "100");
    t(c, "gemessen", X(150), Y(0.22), { ausr: "right", farbe: C.text_2 });
    t(c, "extrapoliert", X(-170), Y(0.62), { ausr: "center", farbe: C.text_2 });
    t(c, "alle Geraden treffen sich bei p = 0", X(-290), Y(1.5), { farbe: C.text });
    linie(c, [[X(-275), Y(1.4)], [X(T0) + 2, Y(0) - 8]], C.text_3, 1, [2, 3]);
  },

  // Isothermen des idealen Gases
  isothermen(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.92, y0: h * 0.08, y1: h * 0.86 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 5, ymin: 0, ymax: 5 }, { xl: "V", yl: "p" });
    const Ts = [1, 2, 3.4];
    const farben = [C.ort, C.a, C.F];
    Ts.forEach((T, i) => {
      kurve(c, X, Y, (v) => T / v, T / 4.9, 4.9, farben[i], 2.2);
      t(c, ["T₁", "T₂", "T₃"][i], X(T / 4.4) + 10, Y(4.4), { farbe: farben[i] });
    });
    t(c, "T₁ < T₂ < T₃", w * 0.62, h * 0.3, { farbe: C.text_2 });
    t(c, "pV = νRT: Hyperbeln, höhere T liegen weiter aussen", w * 0.18, h * 0.03, { farbe: C.text_2 });
  },



  // Maxwell-Verteilung (2D-Form aus dem Text) für zwei Temperaturen
  maxwell(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.92, y0: h * 0.1, y1: h * 0.86 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 4, ymin: 0, ymax: 0.98 }, { xl: "v", yl: "f(v)" });
    const fv = (v, T) => (v / T) * Math.exp(-v * v / (2 * T));
    kurve(c, X, Y, (v) => fv(v, 0.5), 0, 4, C.ort, 2.4);
    kurve(c, X, Y, (v) => fv(v, 1.4), 0, 4, C.F, 2.4);
    for (const [T, farbe] of [[0.5, C.ort], [1.4, C.F]]) {
      const vp = Math.sqrt(T);
      linie(c, [[X(vp), Y(0)], [X(vp), Y(fv(vp, T))]], farbe, 1, [3, 3]);
    }
    t(c, "tiefe T", X(Math.sqrt(0.5)) + 14, Y(fv(Math.sqrt(0.5), 0.5)) - 6, { farbe: C.ort });
    t(c, "hohe T", X(Math.sqrt(1.4)) + 14, Y(fv(Math.sqrt(1.4), 1.4)) - 8, { farbe: C.F });
    t(c, "Fläche unter jeder Kurve = 1", X(2.1), Y(0.75), { farbe: C.text_2 });
  },

  // Freiheitsgrade ein- und zweiatomiger Moleküle
  freiheitsgrade(c, w, h) {
    const s = Math.min(w / 440, h / 300);
    const y = h * 0.47;
    const x1 = w * 0.26, x2 = w * 0.7;
    kreis(c, x1, y, 16 * s, C.koerper, C.koerper_rand);
    pfeil(c, x1, y, x1 + 55 * s, y, C.v, 2); pfeil(c, x1, y, x1, y - 55 * s, C.v, 2); pfeil(c, x1, y, x1 - 34 * s, y + 34 * s, C.v, 2);
    t(c, "einatomig", x1, h * 0.1, { ausr: "center", farbe: C.text, gew: 600 });
    t(c, "3 Translationen", x1, h * 0.82, { ausr: "center" });
    f(c, "f = 3", x1, h * 0.91, C.text, "center", 15);
    // Hantel
    const d = 34 * s;
    linie(c, [[x2 - d, y], [x2 + d, y]], C.text_2, 3);
    kreis(c, x2 - d, y, 13 * s, C.koerper, C.koerper_rand);
    kreis(c, x2 + d, y, 13 * s, C.koerper, C.koerper_rand);
    pfeil(c, x2, y, x2, y - 60 * s, C.v, 2);
    pfeil(c, x2, y, x2 + 26 * s, y + 40 * s, C.v, 2);
    pfeil(c, x2, y, x2 - 26 * s, y - 40 * s, C.v, 2);
    c.save(); c.strokeStyle = C.dreh; c.lineWidth = 1.8;
    c.beginPath(); c.ellipse(x2, y, 14 * s, 50 * s, 0, 0.3, 2 * Math.PI - 0.3); c.stroke();
    c.beginPath(); c.ellipse(x2, y, 60 * s, 16 * s, 0, Math.PI + 0.4, 3 * Math.PI - 0.4); c.stroke();
    c.restore();
    t(c, "zweiatomig", x2, h * 0.1, { ausr: "center", farbe: C.text, gew: 600 });
    t(c, "3 Translationen + 2 Rotationen", x2, h * 0.82, { ausr: "center" });
    f(c, "f = 5", x2, h * 0.91, C.text, "center", 15);
  },

  // Vorzeichenkonvention ΔU = Q + W
  vorzeichen(c, w, h) {
    const s = Math.min(w / 420, h / 300);
    const cx = w / 2, cy = h * 0.52;
    rechteck(c, cx - 80 * s, cy - 60 * s, 160 * s, 120 * s, C.flaeche, C.text, 14 * s, 2);
    f(c, "U", cx, cy - 12 * s, C.text, "center", 22);
    t(c, "System", cx, cy + 24 * s, { ausr: "center" });
    pfeil(c, cx - 190 * s, cy, cx - 88 * s, cy, C.F, 5, 13);
    f(c, "ΔQ > 0", cx - 140 * s, cy - 22 * s, C.F, "center", 15);
    t(c, "Wärme zugeführt", cx - 140 * s, cy + 22 * s, { ausr: "center", farbe: C.F });
    pfeil(c, cx, cy - 140 * s, cx, cy - 68 * s, C.energie, 5, 13);
    f(c, "ΔW > 0", cx + 12 * s, cy - 110 * s, C.energie, "left", 15);
    t(c, "Arbeit am System verrichtet", cx + 12 * s, cy - 88 * s, { farbe: C.energie });
    f(c, "ΔU = ΔQ + ΔW", cx, cy + 90 * s, C.text, "center", 17);
    t(c, "was hineingeht, zählt positiv", cx, cy + 116 * s, { ausr: "center", farbe: C.text_2 });
  },

  // Volumenarbeit am Kolben und als Fläche im pV-Diagramm
  volumenarbeit(c, w, h) {
    const s = Math.min(w / 460, h / 300);
    // Zylinder links
    const zx = w * 0.06, zy = h * 0.28, zb = 150 * s, zh = 120 * s, k = 96 * s;
    linie(c, [[zx + zb, zy], [zx, zy], [zx, zy + zh], [zx + zb, zy + zh]], C.text, 2.4);
    flaeche(c, [[zx, zy], [zx + k, zy], [zx + k, zy + zh], [zx, zy + zh]], C.ort, 0.12);
    rechteck(c, zx + k, zy + 2, 12 * s, zh - 4, C.koerper, C.koerper_rand, 2);
    linie(c, [[zx + k + 12 * s, zy + zh / 2], [zx + zb + 20 * s, zy + zh / 2]], C.text_2, 3);
    pfeil(c, zx + k + 6 * s, zy - 14 * s, zx + k + 6 * s + 40 * s, zy - 14 * s, C.ort, 2);
    f(c, "dx", zx + k + 26 * s, zy - 30 * s, C.ort, "center", 13);
    pfeil(c, zx + k * 0.5, zy + zh / 2, zx + k - 4 * s, zy + zh / 2, C.F, 2.2);
    f(c, "F = pA", zx + k * 0.42, zy + zh / 2 - 18 * s, C.F, "center", 13.5);
    f(c, "δW = −p dV", zx + zb / 2, zy + zh + 34 * s, C.text, "center", 15);
    // pV-Diagramm rechts
    const b = { x0: w * 0.56, x1: w * 0.95, y0: h * 0.12, y1: h * 0.8 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 4, ymin: 0, ymax: 4 }, { xl: "V", yl: "p" });
    const p = (v) => 3.2 / v;
    const pts = [[X(1), Y(0)]];
    for (let i = 0; i <= 50; i++) { const v = 1 + 2.5 * i / 50; pts.push([X(v), Y(p(v))]); }
    pts.push([X(3.5), Y(0)]);
    flaeche(c, pts, C.ort, 0.16);
    kurve(c, X, Y, p, 0.9, 3.8, C.ort, 2.2);
    marke(c, X(1), b.y1, "V_1"); marke(c, X(3.5), b.y1, "V_2");
    f(c, "∫ p dV", X(2.1), Y(0.7), C.ort, "center", 15);
    t(c, "Fläche = abgegebene Arbeit", (b.x0 + b.x1) / 2, h * 0.95, { ausr: "center", farbe: C.text_2 });
  },

  // Die vier Grundprozesse im pV-Diagramm
  vierprozesse(c, w, h) {
    const n = 4, sp = w / n;
    const titel = ["isochor", "isobar", "isotherm", "adiabatisch"];
    const unter = ["V = const, W = 0", "p = const, W = −pΔV", "T = const, ΔU = 0", "Q = 0, pV^κ = const"];
    for (let i = 0; i < n; i++) {
      const b = { x0: i * sp + sp * 0.16, x1: i * sp + sp * 0.9, y0: h * 0.2, y1: h * 0.76 };
      const { X, Y } = achsen(c, b, { xmin: 0, xmax: 4, ymin: 0, ymax: 4 }, { xl: "V", yl: "p" });
      for (const T of [1.6, 3.2]) kurve(c, X, Y, (v) => T / v, T / 3.9, 3.9, C.linie_2, 1, [3, 3]);
      const farbe = [C.F, C.a, C.ort, C.dreh][i];
      let pts;
      if (i === 0) pts = [[X(1.4), Y(1.6 / 1.4)], [X(1.4), Y(3.2 / 1.4)]];
      if (i === 1) pts = [[X(1.0), Y(1.6)], [X(2.0), Y(1.6)]];
      if (i === 2) pts = kurve(c, X, Y, (v) => 3.2 / v, 1.1, 3.2, farbe, 2.6);
      if (i === 3) pts = kurve(c, X, Y, (v) => 3.2 * Math.pow(1.1, 5 / 3 - 1) / Math.pow(v, 5 / 3), 1.1, 2.9, farbe, 2.6);
      if (i < 2) linie(c, pts, farbe, 2.6);
      const a = pts[pts.length - 2], e = pts[pts.length - 1];
      pfeil(c, a[0], a[1], e[0], e[1], farbe, 2.6, 9);
      punkt(c, pts[0][0], pts[0][1], farbe);
      t(c, titel[i], (b.x0 + b.x1) / 2, h * 0.07, { ausr: "center", farbe: C.text, gew: 600, gr: 13.5 });
      if (unter[i].includes("^")) f(c, unter[i], (b.x0 + b.x1) / 2, h * 0.92, farbe, "center", 12.5);
      else t(c, unter[i], (b.x0 + b.x1) / 2, h * 0.92, { ausr: "center", farbe, gr: 12 });
    }
  },



  // Kreisprozess: Fläche = Nettoarbeit, Umlaufsinn
  kreisflaeche(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.92, y0: h * 0.1, y1: h * 0.84 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 5, ymin: 0, ymax: 5 }, { xl: "V", yl: "p" });
    const n = 120, pts = [];
    for (let i = 0; i <= n; i++) {
      const a = 2 * Math.PI * i / n;
      pts.push([X(2.5 + 1.5 * Math.cos(a) + 0.25 * Math.cos(2 * a)), Y(2.5 + 1.3 * Math.sin(a) - 0.2 * Math.sin(a) * Math.cos(a))]);
    }
    flaeche(c, pts, C.energie, 0.14);
    linie(c, pts, C.text, 2.2);
    for (const i of [10, 40, 70, 100]) {
      const a = pts[n - i], e = pts[n - i - 3];
      pfeil(c, a[0], a[1], e[0], e[1], C.text, 2.2, 10);
    }
    f(c, "∮ p dV", X(2.5), Y(2.5), C.energie, "center", 17);
    t(c, "Uhrzeigersinn: Wärmekraftmaschine", w * 0.12, h * 0.04, { farbe: C.text_2 });
  },

  // Carnot-Prozess: zwei Isothermen, zwei Adiabaten (κ = 5/3), Uhrzeigersinn
  carnot(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.86, y0: h * 0.1, y1: h * 0.86 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 5, ymin: 0, ymax: 3.2 }, { xl: "V", yl: "p" });
    const k = 5 / 3, Th = 1.7, Tk = 1.0, cst = 1.25;
    const V1 = 0.75, V2 = 1.6;
    const V4 = V1 * Math.pow(Th / Tk, 1 / (k - 1)), V3 = V2 * Math.pow(Th / Tk, 1 / (k - 1));
    const sk = 4.4 / V3, v1 = V1 * sk, v2 = V2 * sk, v3 = V3 * sk, v4 = V4 * sk;
    const c0 = cst * v1 * 1.45;
    const iso = (T) => (v) => c0 * T / v;
    const adi = (va, T) => (v) => c0 * T / va * Math.pow(va / v, k);
    const teil = (f0, a, e, n = 80) => { const pts = []; for (let i = 0; i <= n; i++) { const v = a + (e - a) * i / n; pts.push([X(v), Y(f0(v))]); } return pts; };
    const p12 = teil(iso(Th), v1, v2), p23 = teil(adi(v2, Th), v2, v3), p34 = teil(iso(Tk), v3, v4), p41 = teil(adi(v4, Tk), v4, v1);
    flaeche(c, [...p12, ...p23, ...p34, ...p41], C.energie, 0.13);
    kurve(c, X, Y, iso(Th), v1 * 0.85, 4.9, C.F, 1, [4, 4]);
    kurve(c, X, Y, iso(Tk), v1 * 0.85, 4.9, C.ort, 1, [4, 4]);
    for (const [pts, farbe] of [[p12, C.F], [p23, C.text_2], [p34, C.ort], [p41, C.text_2]]) {
      linie(c, pts, farbe, 2.6);
      const a = pts[38], e = pts[42];
      pfeil(c, a[0], a[1], e[0], e[1], farbe, 2.6, 10);
    }
    const ecken = [[v1, iso(Th)(v1), "1", -14, -6], [v2, iso(Th)(v2), "2", 10, -8], [v3, iso(Tk)(v3), "3", 2, 16], [v4, iso(Tk)(v4), "4", -12, 14]];
    for (const [v, pp, lab, dx, dy] of ecken) { punkt(c, X(v), Y(pp), C.text, 4); f(c, lab, X(v) + dx, Y(pp) + dy, C.text, "center", 14); }
    f(c, "T_{hoch}", X(4.98), Y(iso(Th)(4.98)) - 12, C.F, "right", 14);
    f(c, "T_{tief}", X(4.98), Y(iso(Tk)(4.98)) - 12, C.ort, "right", 14);
    const vm = (v1 + v2) / 2;
    pfeil(c, X(vm) + 46, Y(iso(Th)(vm)) - 40, X(vm) + 6, Y(iso(Th)(vm)) - 6, C.F, 2, 9);
    f(c, "Q_{zu}", X(vm) + 50, Y(iso(Th)(vm)) - 46, C.F, "left", 14);
    const vn = (v3 + v4) / 2;
    pfeil(c, X(vn), Y(iso(Tk)(vn)) + 6, X(vn) - 30, Y(iso(Tk)(vn)) + 34, C.ort, 2, 9);
    f(c, "Q_{ab}", X(vn) - 36, Y(iso(Tk)(vn)) + 40, C.ort, "right", 14);
  },



  // Freie Expansion: vorher (Gas links, Vakuum rechts) und nachher
  expansion(c, w, h) {
    const sp = w / 2, bh = h * 0.66, oy = h * 0.05;
    let z = 7;
    const zufall = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
    for (let i = 0; i < 2; i++) {
      const bx = i * sp + sp * 0.06, bw = sp * 0.82;
      rechteck(c, bx, oy, bw, bh, C.flaeche_2, C.text_2, 4, 3);
      const breite = i === 0 ? bw / 2 : bw;
      flaeche(c, [[bx + 2, oy + 2], [bx + breite - 2, oy + 2], [bx + breite - 2, oy + bh - 2], [bx + 2, oy + bh - 2]], C.ort, 0.13);
      if (i === 0) { rechteck(c, bx + bw / 2 - 2, oy, 4, bh, C.text_2); t(c, "Vakuum", bx + bw * 0.75, oy + bh / 2, { ausr: "center", farbe: C.text_3 }); }
      for (let n = 0; n < 30; n++) punkt(c, bx + 8 + zufall() * (breite - 16), oy + 8 + zufall() * (bh - 16), C.ort, 3.4);
      t(c, i === 0 ? "vorher: alle N Teilchen in V/2" : "nachher: gleichmässig in V", bx + bw / 2, oy + bh + 22, { ausr: "center", farbe: C.text, gew: 600, gr: 13 });
      f(c, i === 0 ? "Q = 0,  W = 0" : "ΔU = 0,  ΔS = νR ln 2", bx + bw / 2, oy + bh + 46, i === 0 ? C.text_2 : C.energie, "center", 14);
    }
  },
  // Phasendiagramm eines reinen Stoffs (schematisch)
  phasendiagramm(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.9, y0: h * 0.08, y1: h * 0.86 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 3.4, ymin: 0, ymax: 3.4 }, { xl: "T", yl: "p" });
    const Ttr = 1.0, ptr = 0.55, Tkr = 2.6, pkr = 2.7;
    const k = Math.log(pkr / ptr) / (Tkr - Ttr);
    kurve(c, X, Y, (T) => ptr * Math.exp(4.5 * (T - Ttr)), 0.35, Ttr, C.ort, 2.4);
    kurve(c, X, Y, (T) => ptr * Math.exp(k * (T - Ttr)), Ttr, Tkr, C.ort, 2.4);
    linie(c, [[X(Ttr), Y(ptr)], [X(Ttr + 0.06 * (3.3 - ptr)), Y(3.3)]], C.ort, 2.4);
    const p0 = 1.6, Ts = Ttr + 0.06 * (p0 - ptr), Tv = Ttr + Math.log(p0 / ptr) / k;
    pfeil(c, X(0.25), Y(p0), X(3.1), Y(p0), C.v, 2, 9);
    marke(c, b.x0, Y(p0), "p_0", { lage: "links" });
    for (const [T, lab] of [[Ts, "T_s"], [Tv, "T_v"]]) {
      punkt(c, X(T), Y(p0), C.v);
      linie(c, [[X(T), Y(p0)], [X(T), b.y1]], C.text_3, 1, [3, 3]);
      marke(c, X(T), b.y1, lab);
    }
    const Tr = 1.45, pr = ptr * Math.exp(k * (Tr - Ttr));
    pfeil(c, X(Tr), Y(2.35), X(Tr), Y(0.55), C.F, 2, 9);
    punkt(c, X(Tr), Y(pr), C.F);
    t(c, "Druck senken", X(Tr) + 8, Y(2.25), { farbe: C.F });
    punkt(c, X(Ttr), Y(ptr), C.text, 4.5);
    punkt(c, X(Tkr), Y(pkr), C.text, 4.5);
    linie(c, [[X(Ttr) + 4, Y(ptr) + 3], [X(1.75) - 4, Y(0.22)]], C.text_3, 1);
    t(c, "Tripelpunkt", X(1.75), Y(0.22), { farbe: C.text_2 });
    t(c, "kritischer Punkt", X(Tkr) + 9, Y(pkr) - 2, { farbe: C.text_2 });
    t(c, "fest", X(0.5), Y(2.3), { ausr: "center", farbe: C.text, gew: 600, gr: 14 });
    t(c, "flüssig", X(1.85), Y(2.9), { ausr: "center", farbe: C.text, gew: 600, gr: 14 });
    t(c, "gasförmig", X(2.65), Y(0.9), { ausr: "center", farbe: C.text, gew: 600, gr: 14 });
  },

  // Van-der-Waals-Isothermen (reduzierte Grössen) mit Maxwell-Konstruktion
  vdw(c, w, h) {
    const b = { x0: w * 0.08, x1: w * 0.8, y0: h * 0.08, y1: h * 0.88 };
    const vmax = 4.6;
    const { X, Y } = achsen(c, b, { xmin: 0.3, xmax: vmax, ymin: 0, ymax: 2.6 }, { xl: "V", yl: "p" });
    const p = (v, T) => 8 * T / (3 * v - 1) - 3 / (v * v);
    // Maxwell-Konstruktion: Druck ps, bei dem die Flächen gleich sind
    const maxwell = (T) => {
      const wurzeln = (ps) => {
        const r = []; let alt = p(0.36, T) - ps;
        for (let v = 0.36; v < 40; v += 0.0005) { const n = p(v, T) - ps; if ((n > 0) !== (alt > 0)) r.push(v); alt = n; }
        return r;
      };
      const flaeche = (ps) => { const r = wurzeln(ps); const a = r[0], e = r[r.length - 1]; let s = 0; const n = 2000; for (let i = 0; i < n; i++) { const v = a + (e - a) * (i + 0.5) / n; s += (p(v, T) - ps) * (e - a) / n; } return s; };
      let lo = 0.01, hi = 0.999;
      // Grenzen der Schleife
      let pmin = Infinity, pmax = -Infinity, fallend = true;
      for (let v = 0.4; v < 8; v += 0.001) {
        const d = p(v + 0.001, T) - p(v, T);
        if (fallend && d > 0) { pmin = p(v, T); fallend = false; }
        else if (!fallend && d < 0) { pmax = p(v, T); break; }
      }
      lo = Math.max(pmin, 0.001) + 1e-6; hi = pmax - 1e-6;
      for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (flaeche(m) > 0) lo = m; else hi = m; }
      const ps = (lo + hi) / 2, r = wurzeln(ps);
      return { ps, vl: r[0], vg: r[r.length - 1] };
    };
    // Koexistenzgebiet
    const links = [], rechts = [];
    for (let T = 0.85; T < 0.999; T += 0.01) { const m = maxwell(T); links.push([X(m.vl), Y(m.ps)]); rechts.push([X(Math.min(m.vg, vmax)), Y(m.ps)]); }
    linie(c, [...links, [X(1), Y(1)], ...rechts.reverse()], C.text_3, 1.2, [4, 4]);
    // Isothermen
    const T1 = 0.85, m = maxwell(T1);
    // Flächen schraffieren (als getönte Flächen)
    const unten = [], oben = [];
    for (let i = 0; i <= 200; i++) {
      const v = m.vl + (m.vg - m.vl) * i / 200, pv = p(v, T1);
      if (pv < m.ps) unten.push([X(v), Y(Math.max(pv, 0))]); else oben.push([X(v), Y(pv)]);
    }
    if (unten.length) flaeche(c, [[unten[0][0], Y(m.ps)], ...unten, [unten[unten.length - 1][0], Y(m.ps)]], C.F, 0.28);
    if (oben.length) flaeche(c, [[oben[0][0], Y(m.ps)], ...oben, [oben[oben.length - 1][0], Y(m.ps)]], C.F, 0.28);
    kurve(c, X, Y, (v) => { const q = p(v, T1); return q >= 0 && q < 2.6 ? q : NaN; }, 0.45, vmax, C.ort, 1.2, [3, 3], 600);
    kurve(c, X, Y, (v) => { if (v > m.vl && v < m.vg) return m.ps; const q = p(v, T1); return q < 2.6 ? q : NaN; }, 0.45, vmax, C.ort, 2.4, null, 600);
    kurve(c, X, Y, (v) => { const q = p(v, 1); return q < 2.6 ? q : NaN; }, 0.5, vmax, C.dreh, 2.4, null, 600);
    kurve(c, X, Y, (v) => { const q = p(v, 1.25); return q < 2.6 ? q : NaN; }, 0.55, vmax, C.F, 2.4, null, 600);
    punkt(c, X(1), Y(1), C.text, 4.5);
    t(c, "K", X(1) + 8, Y(1) - 12, { farbe: C.text, gew: 600 });
    f(c, "T > T_{krit}", X(vmax) + 10, Y(p(vmax, 1.25)) - 4, C.F, "left", 13.5);
    f(c, "T = T_{krit}", X(vmax) + 10, Y(p(vmax, 1)) + 2, C.dreh, "left", 13.5);
    f(c, "T < T_{krit}", X(vmax) + 10, Y(p(vmax, T1)) + 16, C.ort, "left", 13.5);
    t(c, "Flüssigkeit + Dampf", X(1.9), Y(0.28), { ausr: "center", farbe: C.text_3 });
    t(c, "Gas", X(3.6), Y(1.4), { ausr: "center", farbe: C.text_2 });
    if (w > 600) t(c, "flüssig", X(0.42), Y(2.2), { ausr: "right", farbe: C.text_2 });
  },
  // Stirling-Prozess: Isothermen bei T_hoch (rot) und T_tief (blau), Isochoren grün
  stirling(c, w, h) {
    const b = { x0: w * 0.1, x1: w * 0.86, y0: h * 0.1, y1: h * 0.86 };
    const { X, Y } = achsen(c, b, { xmin: 0, xmax: 5, ymin: 0, ymax: 3.4 }, { xl: "V", yl: "p" });
    const Th = 1.6, Tk = 1.0, v1 = 1.2, v3 = 3.4, c0 = 2.3;
    const iso = (T) => (v) => c0 * T / v;
    const teil = (f0, a, e, n = 80) => { const pts = []; for (let i = 0; i <= n; i++) { const v = a + (e - a) * i / n; pts.push([X(v), Y(f0(v))]); } return pts; };
    const p23 = teil(iso(Th), v1, v3), p41 = teil(iso(Tk), v3, v1);
    const p12 = [[X(v1), Y(iso(Tk)(v1))], [X(v1), Y(iso(Th)(v1))]], p34 = [[X(v3), Y(iso(Th)(v3))], [X(v3), Y(iso(Tk)(v3))]];
    flaeche(c, [...p23, ...p41], C.energie, 0.13);
    kurve(c, X, Y, iso(Th), v3, 4.9, C.F, 1, [4, 4]);
    kurve(c, X, Y, iso(Tk), v3, 4.9, C.ort, 1, [4, 4]);
    for (const [pts, farbe] of [[p23, C.F], [p41, C.ort]]) {
      linie(c, pts, farbe, 2.6);
      const a = pts[38], e = pts[42];
      pfeil(c, a[0], a[1], e[0], e[1], farbe, 2.6, 10);
    }
    for (const pts of [p12, p34]) {
      linie(c, pts, C.v, 2.6);
      const [a, e] = pts, ym = (a[1] + e[1]) / 2, d = Math.sign(e[1] - a[1]) * 5;
      pfeil(c, a[0], ym - d, a[0], ym + d, C.v, 2.6, 10);
    }
    const ecken = [[v1, iso(Tk)(v1), "1", -12, 10], [v1, iso(Th)(v1), "2", -12, -8], [v3, iso(Th)(v3), "3", 12, -8], [v3, iso(Tk)(v3), "4", 12, 12]];
    for (const [v, pp, lab, dx, dy] of ecken) { punkt(c, X(v), Y(pp), C.text, 4); f(c, lab, X(v) + dx, Y(pp) + dy, C.text, "center", 14); }
    f(c, "T_{hoch}", X(4.98), Y(iso(Th)(4.98)) - 12, C.F, "right", 14);
    f(c, "T_{tief}", X(4.98), Y(iso(Tk)(4.98)) + 16, C.ort, "right", 14);
    t(c, "isochor", X(v1) - 10, Y((iso(Th)(v1) + iso(Tk)(v1)) / 2), { farbe: C.v, ausr: "right" });
    t(c, "isochor", X(v3) + 10, Y((iso(Th)(v3) + iso(Tk)(v3)) / 2), { farbe: C.v, ausr: "left" });
  },
};
