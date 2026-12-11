// Bewegung in einem beliebigen Potential und harmonische Näherung.
// Dimensionslose Einheiten: m = 1, Energie und Länge in Einheiten des Potentials.
import { C, el, fmt, geruest, legende, Leinwand, Diagramm, Schleife, rk4, formelText } from "../sim.js";

const POT = {
  pendel: {
    name: "Pendel: U = 1 − cos x", U: (x) => 1 - Math.cos(x), F: (x) => -Math.sin(x),
    U2: 1, U3: 0, xmin: -3.4, xmax: 3.4, umax: 2.2, a: [0.05, 3.0], start: 0.5,
    grenze: "keine (U‴ = 0), erst 4. Ordnung",
  },
  morse: {
    name: "Molekül: U = (1 − e^{−x})²", U: (x) => (1 - Math.exp(-x)) ** 2, F: (x) => -2 * (1 - Math.exp(-x)) * Math.exp(-x),
    U2: 2, U3: -6, xmin: -1, xmax: 4.5, umax: 1.3, a: [-0.6, 2.5], start: 0.3,
    grenze: "|x| ≪ 3U″/|U‴| = 1",
  },
  quartisch: {
    name: "Quartisch: U = x⁴/4", U: (x) => x ** 4 / 4, F: (x) => -(x ** 3),
    U2: 0, U3: 0, xmin: -2.2, xmax: 2.2, umax: 1.6, a: [0.15, 1.6], start: 0.8,
    grenze: "keine harmonische Näherung (U″ = 0)",
  },
};

// Periode durch Integration: Zeit bis zum zweiten Vorzeichenwechsel von v
function periode(P, x0) {
  if (Math.abs(x0) < 1e-6) return NaN;
  let y = [x0, 0], t = 0, wechsel = 0, vAlt = 0;
  const f = (_t, [x, v]) => [v, P.F(x)];
  const h = 0.002;
  while (t < 400) {
    const yn = rk4(f, t, y, h);
    if (vAlt !== 0 && Math.sign(yn[1]) !== Math.sign(vAlt) && yn[1] !== 0) {
      wechsel++;
      if (wechsel === 2) return t + h * Math.abs(vAlt) / (Math.abs(vAlt) + Math.abs(yn[1]));
    }
    vAlt = yn[1] !== 0 ? yn[1] : vAlt;
    y = yn; t += h;
  }
  return NaN;
}

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Harmonische Näherung in einem beliebigen Potential",
    hinweis: "Masse m = 1, dimensionslose Einheiten",
  });
  let P = POT.morse, x0 = P.start, t = 0, y = [x0, 0], spur = [], Texakt = NaN, kurveTA = [];
  const reihe = el("div", { class: "zweispaltig" }), li = el("div"), re = el("div");
  reihe.append(li, re); buehne.append(reihe);
  const lwU = new Leinwand(li, { verhaeltnis: 0.72, maxHoehe: 300 });
  const lwT = new Leinwand(re, { verhaeltnis: 0.72, maxHoehe: 300 });
  const lwX = new Leinwand(buehne, { verhaeltnis: 0.26, minHoehe: 170, maxHoehe: 230 });
  legende(buehne, [[C.energie, "Potential U(x)"], [C.text_3, "Parabelnäherung ½U″(0)x²"], [C.ort, "exakte Bewegung x(t)"], [C.text_2, "harmonische Lösung x<sub>0</sub>cos ω<sub>0</sub>t"]]);

  const w0 = () => Math.sqrt(P.U2);
  function neuePeriode() {
    Texakt = periode(P, x0);
    kurveTA = [];
    const [a, b] = P.a;
    for (let i = 0; i <= 36; i++) {
      const A = a + (b - a) * i / 36;
      if (Math.abs(A) < 0.03) continue;
      kurveTA.push([A, periode(P, A)]);
    }
  }
  function reset() { t = 0; y = [x0, 0]; spur = [[0, x0]]; schleife.start(); zeichnen(); }

  const sel = steuer.segment({ label: "Potential", optionen: [["pendel", "Pendel"], ["morse", "Molekül"], ["quartisch", "x⁴"]], wert: "morse",
    onChange: (k) => { P = POT[k]; x0 = P.start; rA.element.min = P.a[0]; rA.element.max = P.a[1]; rA.wert = x0; neuePeriode(); reset(); } });
  void sel;
  const rA = steuer.regler({ label: "Startauslenkung x<sub>0</sub> (aus der Ruhe)", min: P.a[0], max: P.a[1], step: 0.01, wert: x0,
    onInput: (v) => { x0 = Math.abs(v) < 0.02 ? 0.02 : v; Texakt = periode(P, x0); reset(); } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([["T", "T exakt"], ["T0", "T<sub>0</sub> = 2π/√U″(0)"], ["q", "T / T<sub>0</sub>"], ["g", "Gültigkeit"]]);

  const f = (_t, [x, v]) => [v, P.F(x)];
  function fenster() { return 3 * (P.U2 > 0 ? 2 * Math.PI / w0() : (isFinite(Texakt) ? Texakt : 20)); }
  function schritt(dt) {
    const h = 1 / 600;
    for (let n = Math.round(dt * 2 / h); n > 0; n--) { y = rk4(f, t, y, h); t += h; }
    spur.push([t, y[0]]);
    if (t > fenster()) { t = 0; y = [x0, 0]; spur = [[0, x0]]; }
  }

  function zeichnen() {
    const T0 = P.U2 > 0 ? 2 * Math.PI / w0() : NaN;
    anz.T(fmt(Texakt, 3)); anz.T0(isFinite(T0) ? fmt(T0, 3) : "–");
    anz.q(isFinite(T0) ? fmt(Texakt / T0, 3) : "–"); anz.g(P.grenze);
    const E = P.U(x0);
    { // Potential
      const c = lwU.ctx; lwU.leeren();
      const d = new Diagramm(lwU, { xmin: P.xmin, xmax: P.xmax, ymin: 0, ymax: P.umax, xlabel: "x", ylabel: "U" });
      d.achsen();
      if (P.U2 > 0) d.funktion((x) => 0.5 * P.U2 * x * x, C.text_3, 1.4, 300, [5, 4]);
      d.funktion(P.U, C.energie, 2.4, 500);
      d.kurve([P.xmin, P.xmax], [E, E], C.text_2, 1.2, [2, 3]);
      d.punkt(y[0], P.U(y[0]), C.ort, 6);
      formelText(c, "E", d.x1 - 4, d.Y(E) - 9, { farbe: C.text_2, ausrichtung: "right", groesse: 12 });
    }
    { // Periode in Abhängigkeit der Amplitude
      const c = lwT.ctx; lwT.leeren();
      const ys = kurveTA.map((k) => isFinite(T0) ? k[1] / T0 : k[1]);
      const ymax = isFinite(T0) ? Math.max(1.6, ...ys.filter(isFinite)) * 1.05 : Math.min(60, Math.max(...ys.filter(isFinite)) * 1.05);
      const ymin = isFinite(T0) ? Math.min(0.9, ...ys.filter(isFinite)) : 0;
      const d = new Diagramm(lwT, { xmin: P.a[0], xmax: P.a[1], ymin, ymax, xlabel: "x_0", ylabel: isFinite(T0) ? "T / T_0" : "T" });
      d.achsen();
      if (isFinite(T0)) d.kurve([P.a[0], P.a[1]], [1, 1], C.text_3, 1.4, [5, 4]);
      const xs = kurveTA.map((k) => k[0]);
      // Teile links und rechts von null getrennt zeichnen
      const links = kurveTA.map((k, i) => (k[0] < 0 ? ys[i] : NaN)), rechts = kurveTA.map((k, i) => (k[0] > 0 ? ys[i] : NaN));
      d.kurve(xs, links, C.dreh, 2.2); d.kurve(xs, rechts, C.dreh, 2.2);
      d.punkt(x0, isFinite(T0) ? Texakt / T0 : Texakt, C.dreh, 5.5);
      formelText(c, "Periode gegen Startauslenkung", d.x1 - 2, d.y1 + 8, { farbe: C.text_3, ausrichtung: "right", groesse: 11 });
    }
    { // Zeitverlauf
      lwX.leeren();
      const W = fenster();
      const am = Math.max(Math.abs(P.a[0]), Math.abs(P.a[1]), 0.2);
      const ym = Math.max(Math.abs(x0) * 1.25, 0.3);
      const d = new Diagramm(lwX, { xmin: 0, xmax: W, ymin: -Math.min(ym, am * 1.3) * (P === POT.morse ? 1.6 : 1), ymax: Math.min(ym * (P === POT.morse ? 1.6 : 1), am * 2), xlabel: "t", ylabel: "x" });
      d.achsen();
      if (P.U2 > 0) d.funktion((tt) => x0 * Math.cos(w0() * tt), C.text_2, 1.4, 600, [5, 4]);
      d.kurve(spur.map((s) => s[0]), spur.map((s) => s[1]), C.ort, 2.2);
      d.punkt(t, y[0], C.ort, 4);
    }
  }
  lwU.beiGroesse = lwT.beiGroesse = lwX.beiGroesse = zeichnen;
  neuePeriode();
  reset();
}
