// Gerader zentraler Stoss zweier Wagen mit Stosszahl e.
// v1' = [m1v1 + m2v2 − m2 e (v1 − v2)]/(m1 + m2),  v2' = [m1v1 + m2v2 + m1 e (v1 − v2)]/(m1 + m2)
import { C, fmt, geruest, legende, Leinwand, Diagramm, Schleife, pfeil, beschriftung } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Gerader Stoss",
    hinweis: "Impulserhaltung, Energiebilanz und Schwerpunktsystem",
  });

  const p = { m1: 1, m2: 2, v1: 2, v2: -0.5, e: 1, sys: "labor" };
  const lwB = new Leinwand(buehne, { verhaeltnis: 0.16, minHoehe: 110, maxHoehe: 130 });
  const lwX = new Leinwand(buehne, { verhaeltnis: 0.42, minHoehe: 200, maxHoehe: 300 });
  legende(buehne, [[C.ort, "Wagen 1"], [C.F, "Wagen 2"], [C.hilf, "Schwerpunkt S"], [C.v, "Geschwindigkeitspfeile"]]);

  const L = 12, B = 0.8; // Bahnlänge und Wagenbreite in m
  let t, x1, x2, u1, u2, gestossen, spur, tStoss;

  function reset() {
    t = 0; x1 = 3; x2 = 8; u1 = p.v1; u2 = p.v2; gestossen = false; tStoss = null;
    spur = [[0, x1, x2]];
    schleife.start();
    zeichnen();
  }

  const r = (o) => steuer.regler(o);
  r({ label: "Masse m<sub>1</sub>", min: 0.2, max: 5, step: 0.1, wert: p.m1, einheit: "kg", onInput: (v) => { p.m1 = v; reset(); } });
  r({ label: "Masse m<sub>2</sub>", min: 0.2, max: 5, step: 0.1, wert: p.m2, einheit: "kg", onInput: (v) => { p.m2 = v; reset(); } });
  r({ label: "Geschwindigkeit v<sub>1</sub>", min: -3, max: 3, step: 0.1, wert: p.v1, einheit: "m/s", onInput: (v) => { p.v1 = v; reset(); } });
  r({ label: "Geschwindigkeit v<sub>2</sub>", min: -3, max: 3, step: 0.1, wert: p.v2, einheit: "m/s", onInput: (v) => { p.v2 = v; reset(); } });
  r({ label: "Stosszahl e", min: 0, max: 1, step: 0.05, wert: p.e, onInput: (v) => { p.e = v; reset(); } });
  steuer.auswahl({ label: "Bezugssystem", wert: p.sys, optionen: [["labor", "Laborsystem"], ["sp", "Schwerpunktsystem"]],
    onChange: (v) => { p.sys = v; zeichnen(); } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([
    ["vs", "Schwerpunkt v<sub>S</sub>"],
    ["nach", "nachher v<sub>1</sub>′ | v<sub>2</sub>′"],
    ["p", "p vor | nach"],
    ["T", "E<sub>kin</sub> vor | nach"],
    ["Q", "Verlust ΔE<sub>kin</sub>"],
    ["Qt", "(1−e²)·½μ(v<sub>1</sub>−v<sub>2</sub>)²"],
  ]);

  const vS = () => (p.m1 * p.v1 + p.m2 * p.v2) / (p.m1 + p.m2);
  function nachStoss() {
    const P = p.m1 * p.v1 + p.m2 * p.v2, M = p.m1 + p.m2, dv = p.v1 - p.v2;
    return [(P - p.m2 * p.e * dv) / M, (P + p.m1 * p.e * dv) / M];
  }

  function schritt(dt) {
    const h = 1 / 1000;
    let n = Math.round(dt / h);
    while (n-- > 0) {
      x1 += u1 * h; x2 += u2 * h; t += h;
      if (!gestossen && x2 - x1 <= B) {
        // Stoss: Geschwindigkeiten nach den Erhaltungssätzen umsetzen
        [u1, u2] = nachStoss();
        gestossen = true; tStoss = t;
        x1 = Math.min(x1, x2 - B);
      }
      if (gestossen && p.e === 0) x2 = x1 + B; // gemeinsame Bewegung
    }
    spur.push([t, x1, x2]);
    const xs = vS() * t + (p.m1 * 3 + p.m2 * 8) / (p.m1 + p.m2);
    const raus = p.sys === "labor"
      ? (x1 < -1 && x2 < -1) || (x1 > L + 1 && x2 > L + 1) || x1 < -B || x2 > L + B
      : Math.abs(x1 - xs) > 8 && Math.abs(x2 - xs) > 8;
    if (raus || t > 20) schleife.stop();
  }

  function zeichnen() {
    const [w1, w2] = nachStoss();
    const vs = vS();
    anz.vs(fmt(vs, 2) + " m/s");
    anz.nach(`${fmt(w1, 2)} | ${fmt(w2, 2)} m/s`);
    anz.p(`${fmt(p.m1 * p.v1 + p.m2 * p.v2, 2)} | ${fmt(p.m1 * w1 + p.m2 * w2, 2)} N·s`);
    const T0 = 0.5 * p.m1 * p.v1 ** 2 + 0.5 * p.m2 * p.v2 ** 2;
    const T1 = 0.5 * p.m1 * w1 ** 2 + 0.5 * p.m2 * w2 ** 2;
    anz.T(`${fmt(T0, 2)} | ${fmt(T1, 2)} J`);
    // Verlust: (1 − e²) · ½ μ (v1 − v2)²
    anz.Q(p.v1 > p.v2 ? `${fmt(T0 - T1, 2)} J` : "kein Stoss");
    const mu = p.m1 * p.m2 / (p.m1 + p.m2);
    anz.Qt(`${fmt((1 - p.e ** 2) * 0.5 * mu * (p.v1 - p.v2) ** 2, 2)} J`);

    const xs0 = (p.m1 * 3 + p.m2 * 8) / (p.m1 + p.m2);
    const ref = (tt) => (p.sys === "sp" ? vs * tt + xs0 - L / 2 : 0); // Verschiebung des Bezugssystems

    // Bahn
    {
      const lw = lwB, c = lw.ctx; lw.leeren();
      const s = (lw.w - 40) / L, X = (x) => 20 + s * (x - ref(t));
      const yb = lw.h * 0.66;
      c.strokeStyle = C.hilf; c.lineWidth = 2; c.beginPath(); c.moveTo(10, yb); c.lineTo(lw.w - 10, yb); c.stroke();
      const wagen = (x, m, farbe, u, name) => {
        const breite = s * B, hoehe = Math.min(46, 18 + 10 * Math.sqrt(m));
        c.fillStyle = C.koerper; c.strokeStyle = farbe; c.lineWidth = 2;
        c.beginPath(); c.roundRect(X(x) - breite / 2, yb - hoehe - 6, breite, hoehe, 4); c.fill(); c.stroke();
        c.fillStyle = farbe;
        for (const dx of [-0.3, 0.3]) { c.beginPath(); c.arc(X(x) + dx * breite, yb - 4, 4, 0, 7); c.fill(); }
        beschriftung(c, name, X(x), yb - hoehe / 2 - 6, farbe, { ausrichtung: "center", schrift: "600 12px system-ui" });
        const ur = u - (p.sys === "sp" ? vs : 0);
        pfeil(c, X(x), yb - hoehe - 14, X(x) + ur * s * 0.6, yb - hoehe - 14, C.v, 2.2, 8);
      };
      wagen(x1, p.m1, C.ort, u1, "1");
      wagen(x2, p.m2, C.F, u2, "2");
      // Schwerpunkt
      const xs = (p.m1 * x1 + p.m2 * x2) / (p.m1 + p.m2);
      c.strokeStyle = C.hilf; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X(xs), yb + 4); c.lineTo(X(xs), yb + 22); c.stroke(); c.setLineDash([]);
      beschriftung(c, "S", X(xs) + 5, yb + 16, C.text_2, { schrift: "600 12px system-ui" });
    }

    // Weg-Zeit-Diagramm
    {
      const lw = lwX; lw.leeren();
      const tmax = Math.max(6, t);
      const d = new Diagramm(lw, { xmin: 0, xmax: tmax, ymin: p.sys === "sp" ? -6 : -1, ymax: p.sys === "sp" ? 6 : L + 1,
        xlabel: "t / s", ylabel: p.sys === "sp" ? "x − x_S / m" : "x / m" });
      d.achsen();
      const ts = spur.map((q) => q[0]);
      const off = (q) => (p.sys === "sp" ? vs * q[0] + xs0 : 0);
      d.funktion((tt) => (p.sys === "sp" ? 0 : xs0 + vs * tt), C.hilf, 1.4, 50, [5, 4]);
      d.kurve(ts, spur.map((q) => q[1] - off(q)), C.ort, 2);
      d.kurve(ts, spur.map((q) => q[2] - off(q)), C.F, 2);
      if (tStoss != null) {
        const c = lw.ctx; c.strokeStyle = C.linie; c.setLineDash([2, 4]);
        c.beginPath(); c.moveTo(d.X(tStoss), d.y0); c.lineTo(d.X(tStoss), d.y1); c.stroke(); c.setLineDash([]);
      }
    }
  }

  lwB.beiGroesse = lwX.beiGroesse = zeichnen;
  reset();
}
