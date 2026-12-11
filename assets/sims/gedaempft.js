// Gedämpfter harmonischer Oszillator: x'' + 2δ x' + ω0² x = 0
import { C, el, fmt, geruest, legende, Leinwand, Diagramm, Schleife, rk4, feder, pfeil } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Gedämpfter Oszillator",
    hinweis: "Federpendel mit geschwindigkeitsproportionaler Reibung",
  });

  const p = { w0: 3.1, delta: 0.31, x0: 1, v0: 0 };
  const lwAnim = new Leinwand(buehne, { verhaeltnis: 0.18, minHoehe: 90, maxHoehe: 130 });
  const reihe = el("div", { class: "zweispaltig" });
  const links = el("div"), rechts = el("div");
  reihe.append(links, rechts);
  buehne.append(reihe);
  const lwX = new Leinwand(links, { verhaeltnis: 0.62, maxHoehe: 300 });
  const lwP = new Leinwand(rechts, { verhaeltnis: 0.62, maxHoehe: 300 });
  legende(buehne, [[C.ort, "Auslenkung x(t)"], [C.hilf, "Einhüllende ±A<sub>0</sub>e<sup>−δt</sup>"], [C.v, "Phasenraum (x, ẋ/ω<sub>0</sub>)"], [C.energie, "Energie E(t)/E<sub>0</sub>"], [C.text_3, "Mittel e<sup>−2δt</sup>"]]);
  let rechtsModus = "phase";

  const TMAX = 12; // s im Zeitdiagramm
  let t = 0, y = [p.x0, p.v0], spur = [];

  function reset() {
    t = 0; y = [p.x0, p.v0]; spur = [[0, p.x0, p.v0]];
    schleife.start();
    zeichnen();
  }

  const f = (_t, [x, v]) => [v, -2 * p.delta * v - p.w0 * p.w0 * x];

  const rW0 = { wert: 0 };
  steuer.segment({ label: "Dämpfungsfall", optionen: [["s", "Schwingfall"], ["g", "Grenzfall"], ["k", "Kriechfall"]], wert: "s",
    onChange: (k) => { p.delta = k === "s" ? 0.1 * p.w0 : k === "g" ? p.w0 : Math.min(10, 2.5 * p.w0); rD.wert = p.delta; reset(); } });
  steuer.segment({ label: "Rechtes Diagramm", optionen: [["phase", "Phasenraum"], ["energie", "Energie"]], wert: "phase",
    onChange: (k) => { rechtsModus = k; zeichnen(); } });
  void rW0;
  steuer.regler({ label: "Eigenkreisfrequenz ω<sub>0</sub>", min: 1, max: 8, step: 0.1, wert: p.w0.toFixed(1), einheit: "s⁻¹",
    onInput: (v) => { p.w0 = v; reset(); } });
  const rD = steuer.regler({ label: "Abklingkonstante δ", min: 0, max: 10, step: 0.05, wert: p.delta, einheit: "s⁻¹",
    onInput: (v) => { p.delta = v; reset(); } });
  steuer.regler({ label: "Anfangsauslenkung x<sub>0</sub>", min: -1, max: 1, step: 0.05, wert: p.x0, einheit: "m",
    onInput: (v) => { p.x0 = v; reset(); } });
  steuer.regler({ label: "Anfangsgeschwindigkeit v<sub>0</sub>", min: -8, max: 8, step: 0.1, wert: p.v0, einheit: "m/s",
    onInput: (v) => { p.v0 = v; reset(); } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([
    ["fall", "Fall"],
    ["xi", "δ/ω<sub>0</sub>"],
    ["omega", "ω = √(ω<sub>0</sub>² − δ²)"],
    ["Q", "Güte Q = ω<sub>0</sub>/(2δ)"],
    ["tE", "τ<sub>E</sub> = 1/(2δ)"],
    ["E", "E/E(0)"],
  ]);

  function schritt(dt) {
    const h = 1 / 1000;
    let n = Math.round(dt / h);
    while (n-- > 0) { y = rk4(f, t, y, h); t += h; }
    spur.push([t, y[0], y[1]]);
    if (t > TMAX) { schleife.stop(); }
  }

  function energie(x, v) { return 0.5 * v * v + 0.5 * p.w0 * p.w0 * x * x; } // pro Masse

  function zeichnen() {
    const xi = p.delta / p.w0;
    anz.fall(xi < 0.999 ? "Schwingfall" : xi <= 1.001 ? "aperiodischer Grenzfall" : "Kriechfall");
    anz.xi(fmt(xi, 2));
    anz.omega(xi < 1 ? fmt(Math.sqrt(p.w0 ** 2 - p.delta ** 2), 2) + " s⁻¹" : "– (keine Schwingung)");
    anz.Q(p.delta > 0 ? fmt(p.w0 / (2 * p.delta), 2) : "∞");
    anz.tE(p.delta > 0 ? fmt(1 / (2 * p.delta), 2) + " s" : "∞");
    const E0 = energie(p.x0, p.v0);
    anz.E(E0 > 0 ? fmt(energie(y[0], y[1]) / E0, 3) : "–");

    // Skala aus der maximal möglichen Auslenkung
    const xm = Math.max(0.2, Math.sqrt(2 * E0) / p.w0) * 1.1;

    // --- Animation Feder-Masse ---
    {
      const lw = lwAnim, c = lw.ctx; lw.leeren();
      const mitte = lw.w / 2, s = (lw.w * 0.36) / xm;
      const yb = lw.h / 2;
      c.fillStyle = C.hilf; c.fillRect(14, yb - 28, 6, 56);
      const xk = mitte + s * y[0];
      feder(c, 20, yb, xk - 22, yb, { windungen: 12, breite: 9, farbe: C.hilf });
      c.strokeStyle = C.linie; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(mitte, yb - 34); c.lineTo(mitte, yb + 34); c.stroke(); c.setLineDash([]);
      c.fillStyle = C.koerper; c.strokeStyle = C.koerper_rand; c.lineWidth = 1.5;
      c.beginPath(); c.roundRect(xk - 22, yb - 22, 44, 44, 5); c.fill(); c.stroke();
      pfeil(c, mitte, yb + 32, xk, yb + 32, C.ort, 2);
      pfeil(c, xk, yb - 30, xk + y[1] * s * 0.12, yb - 30, C.v, 2);
    }

    // --- x(t) ---
    {
      const lw = lwX; lw.leeren();
      const d = new Diagramm(lw, { xmin: 0, xmax: TMAX, ymin: -xm, ymax: xm, xlabel: "t / s", ylabel: "x / m" });
      d.achsen();
      if (xi < 1) {
        // Einhüllende mit der Amplitude der analytischen Lösung
        const w = Math.sqrt(p.w0 ** 2 - p.delta ** 2);
        const A = Math.hypot(p.x0, (p.v0 + p.delta * p.x0) / w);
        d.funktion((tt) => A * Math.exp(-p.delta * tt), C.hilf, 1.3, 200, [5, 4]);
        d.funktion((tt) => -A * Math.exp(-p.delta * tt), C.hilf, 1.3, 200, [5, 4]);
      }
      d.kurve(spur.map((s) => s[0]), spur.map((s) => s[1]), C.ort, 2.2);
      d.punkt(t, y[0], C.ort, 4.5);
    }

    // --- Phasenraum oder Energie ---
    {
      const lw = lwP; lw.leeren();
      if (rechtsModus === "phase") {
        const d = new Diagramm(lw, { xmin: -xm, xmax: xm, ymin: -xm, ymax: xm, xlabel: "x / m", ylabel: "v/ω_0 / m" });
        d.achsen();
        d.kurve(spur.map((s) => s[1]), spur.map((s) => s[2] / p.w0), C.v, 2);
        d.punkt(y[0], y[1] / p.w0, C.v, 4.5);
      } else {
        const d = new Diagramm(lw, { xmin: 0, xmax: TMAX, ymin: 0, ymax: 1.05, xlabel: "t / s", ylabel: "E / E_0" });
        d.achsen();
        d.funktion((tt) => Math.exp(-2 * p.delta * tt), C.text_3, 1.3, 200, [5, 4]);
        if (E0 > 0) d.kurve(spur.map((s) => s[0]), spur.map((s) => energie(s[1], s[2]) / E0), C.energie, 2.2);
        if (E0 > 0) d.punkt(t, energie(y[0], y[1]) / E0, C.energie, 4.5);
      }
    }
  }

  lwAnim.beiGroesse = lwX.beiGroesse = lwP.beiGroesse = zeichnen;
  reset();
}
