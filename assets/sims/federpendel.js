// Federpendel mit ziehbarem Körper, Potentialparabel und Energiebalken.
import { C, el, fmt, geruest, legende, Leinwand, Diagramm, Schleife, rk4, feder, pfeil, ziehbar, energieBalken, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Federpendel und Energie",
    hinweis: "Körper mit der Maus oder dem Finger ziehen und loslassen.",
  });
  const p = { D: 20, m: 0.5 };
  const XM = 0.3; // m, grösste darstellbare Auslenkung
  const lwA = new Leinwand(buehne, { verhaeltnis: 0.2, minHoehe: 120, maxHoehe: 150 });
  const lwE = new Leinwand(buehne, { verhaeltnis: 0.36, minHoehe: 220, maxHoehe: 300 });
  legende(buehne, [[C.F, "Federkraft F = −Dx"], [C.v, "Geschwindigkeit v"], [C.energie, "potentielle Energie U(x)"], [C.text_2, "Gesamtenergie E"]]);

  let x = 0.2, v = 0, t = 0, ziehen = false, nulldurchgaenge = [];
  const f = (_t, [xx, vv]) => [vv, -p.D / p.m * xx];
  function reset() { x = 0.2; v = 0; t = 0; nulldurchgaenge = []; schleife.start(); zeichnen(); }

  steuer.regler({ label: "Federkonstante D", min: 5, max: 80, step: 1, wert: p.D, einheit: "N/m", onInput: (w) => { p.D = w; nulldurchgaenge = []; zeichnen(); } });
  steuer.regler({ label: "Masse m", min: 0.1, max: 2, step: 0.05, wert: p.m, einheit: "kg", onInput: (w) => { p.m = w; nulldurchgaenge = []; zeichnen(); } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([["w", "ω<sub>0</sub> = √(D/m)"], ["Tt", "T = 2π√(m/D)"], ["Tm", "T gemessen"], ["E", "Energie E"]]);

  function schritt(dt) {
    if (ziehen) return;
    const h = 1 / 2000;
    for (let n = Math.round(dt / h); n > 0; n--) {
      const y = rk4(f, t, [x, v], h);
      if (x < 0 && y[0] >= 0) nulldurchgaenge.push(t + h * (-x) / (y[0] - x));
      x = y[0]; v = y[1]; t += h;
    }
    if (nulldurchgaenge.length > 4) nulldurchgaenge.shift();
  }

  // Animation: Wand bei 18 px, Ruhelage in der Mitte
  const mitte = () => lwA.w * 0.5, skala = () => lwA.w * 0.36 / XM;
  ziehbar(lwA, {
    treffer: (px, py) => Math.abs(px - (mitte() + skala() * x)) < 34 && Math.abs(py - lwA.h * 0.45) < 34,
    bewegen: (px) => { ziehen = true; x = Math.max(-XM, Math.min(XM, (px - mitte()) / skala())); v = 0; nulldurchgaenge = []; zeichnen(); },
    ende: () => { ziehen = false; t = 0; schleife.start(); },
  });

  function zeichnen() {
    const w0 = Math.sqrt(p.D / p.m);
    const Ekin = 0.5 * p.m * v * v, U = 0.5 * p.D * x * x, E = Ekin + U;
    anz.w(fmt(w0, 2) + " s⁻¹"); anz.Tt(fmt(2 * Math.PI / w0, 3) + " s");
    const n = nulldurchgaenge.length;
    anz.Tm(n >= 2 ? fmt(nulldurchgaenge[n - 1] - nulldurchgaenge[n - 2], 3) + " s" : "misst …");
    anz.E(fmt(E, 3) + " J");

    { // Feder und Körper
      const c = lwA.ctx; lwA.leeren();
      const yb = lwA.h * 0.45, m0 = mitte(), s = skala(), xk = m0 + s * x, b = 40;
      c.fillStyle = C.flaeche_2; c.strokeStyle = C.text_3; c.lineWidth = 1;
      c.fillRect(8, yb - 34, 10, 68); c.strokeRect(8.5, yb - 33.5, 9, 67);
      c.strokeStyle = C.linie_2; c.beginPath(); c.moveTo(18, yb + b / 2 + 1.5); c.lineTo(lwA.w - 10, yb + b / 2 + 1.5); c.stroke();
      feder(c, 18, yb, xk - b / 2, yb, { windungen: 11, breite: 8, farbe: C.text_2 });
      c.setLineDash([3, 4]); c.strokeStyle = C.text_3; c.beginPath(); c.moveTo(m0, yb - 36); c.lineTo(m0, yb + 34); c.stroke(); c.setLineDash([]);
      c.fillStyle = C.koerper; c.strokeStyle = C.koerper_rand; c.lineWidth = 1.5;
      c.beginPath(); c.roundRect(xk - b / 2, yb - b / 2, b, b, 4); c.fill(); c.stroke();
      formelText(c, "m", xk, yb, { ausrichtung: "center", groesse: 16 });
      const Fs = 1.6; // px pro N
      if (Math.abs(x) > 0.004) pfeil(c, xk, yb - b / 2 - 10, xk - p.D * x * Fs * 3, yb - b / 2 - 10, C.F, 2.2);
      if (Math.abs(v) > 0.01) pfeil(c, xk, yb + b / 2 + 14, xk + v * s * 0.25, yb + b / 2 + 14, C.v, 2.2);
      formelText(c, "x = " + fmt(x * 100, 1) + " cm", m0, lwA.h - 10, { farbe: C.text_2, ausrichtung: "center", groesse: 12 });
    }
    { // Potential und Energiebalken
      const c = lwE.ctx; lwE.leeren();
      const breiteBalken = Math.min(200, lwE.w * 0.3);
      const Umax = 0.5 * 80 * XM * XM;
      const Uskala = Math.max(E * 1.25, 0.5 * p.D * XM * XM * 0.3);
      const d = new Diagramm(lwE, { xmin: -XM, xmax: XM, ymin: 0, ymax: Math.min(Umax, Math.max(Uskala, 0.05)), xlabel: "x / m", ylabel: "E / J", rand: [16, breiteBalken + 30, 40, 50] });
      d.achsen();
      d.funktion((xx) => 0.5 * p.D * xx * xx, C.energie, 2.2);
      d.kurve([-XM, XM], [E, E], C.text_2, 1.4, [6, 4]);
      // Umkehrpunkte
      const A = Math.sqrt(2 * E / p.D);
      c.strokeStyle = C.text_3; c.setLineDash([2, 3]); c.lineWidth = 1;
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(d.X(s * A), d.Y(E)); c.lineTo(d.X(s * A), d.y0); c.stroke(); }
      c.setLineDash([]);
      // kinetische Energie als Strecke über dem Punkt
      c.strokeStyle = C.v; c.lineWidth = 3;
      c.beginPath(); c.moveTo(d.X(x), d.Y(U)); c.lineTo(d.X(x), d.Y(E)); c.stroke();
      d.punkt(x, U, C.ort, 6);
      // Beschriftung auf der Seite, wo die Parabel unterhalb liegt (keine Überlappung)
      if (d.Y(U) - d.Y(E) > 16) formelText(c, "E_{kin}", d.X(x) + (x >= 0 ? -9 : 9), (d.Y(U) + d.Y(E)) / 2,
        { farbe: C.v, groesse: 12, ausrichtung: x >= 0 ? "right" : "left" });
      formelText(c, "−A_0", d.X(-A), d.y0 - 10, { farbe: C.text_3, ausrichtung: "center", groesse: 11 });
      formelText(c, "A_0", d.X(A), d.y0 - 10, { farbe: C.text_3, ausrichtung: "center", groesse: 11 });
      energieBalken(c, lwE.w - breiteBalken - 6, 30, breiteBalken - 10, lwE.h - 80,
        [["E_{kin}", Ekin, C.v], ["U", U, C.energie], ["E", E, C.text_2]], Math.max(E, 1e-9), { titel: "Energieanteile" });
    }
  }
  lwA.beiGroesse = lwE.beiGroesse = zeichnen;
  reset();
}
