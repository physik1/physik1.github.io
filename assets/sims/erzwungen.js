// Erzwungene Schwingung: x'' + 2δ x' + ω0² x = (F0/m) cos(Ωt)
// Längen in Einheiten der statischen Auslenkung x_st = F0/(m ω0²).
import { C, el, fmt, geruest, legende, Leinwand, Diagramm, Schleife, rk4 } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Erzwungene Schwingung und Resonanz",
    hinweis: "ω₀ = 2π s⁻¹ fest; Auslenkung bezogen auf die statische Auslenkung F₀/D",
  });

  const w0 = 2 * Math.PI;
  const p = { eta: 0.8, xi: 0.1, tempo: 1 };
  const reihe = el("div", { class: "zweispaltig" });
  const links = el("div"), rechts = el("div");
  reihe.append(links, rechts);
  buehne.append(reihe);
  const lwT = new Leinwand(links, { verhaeltnis: 0.66, maxHoehe: 320 });
  const lwR = new Leinwand(rechts, { verhaeltnis: 0.66, maxHoehe: 320 });
  legende(buehne, [
    [C.ort, "Auslenkung x(t)/x<sub>st</sub>"], [C.F, "Antrieb F(t)/F<sub>0</sub>"],
    [C.dreh, "Theorie A<sub>os</sub>(η)/x<sub>st</sub>"], [C.ort, "● gemessene Amplitude"],
  ]);

  const FENSTER = 6; // s
  let t, y, spur, maxPeriode, gemessen, tPeriode;

  const f = (tt, [x, v]) => {
    const d = p.xi * w0, W = p.eta * w0;
    return [v, -2 * d * v - w0 * w0 * x + w0 * w0 * Math.cos(W * tt)];
  };

  function reset() {
    t = 0; y = [0, 0]; spur = []; maxPeriode = 0; gemessen = []; tPeriode = 0;
    schleife.start();
    zeichnen();
  }

  steuer.regler({ label: "Anregung η = Ω/ω<sub>0</sub>", min: 0.1, max: 2.5, step: 0.01, wert: p.eta,
    onInput: (v) => { p.eta = v; reset(); } });
  steuer.regler({ label: "Dämpfung ξ = δ/ω<sub>0</sub>", min: 0.03, max: 1, step: 0.01, wert: p.xi,
    onInput: (v) => { p.xi = v; reset(); } });
  let ansicht = "A";
  steuer.segment({ label: "Rechtes Diagramm", optionen: [["A", "Amplitude"], ["phi", "Phase"], ["P", "Leistung"]], wert: "A",
    onChange: (k) => { ansicht = k; zeichnen(); } });
  steuer.auswahl({ label: "Zeitraffer", optionen: [["1", "1× (Echtzeit)"], ["3", "3×"], ["8", "8×"]], wert: "1",
    onChange: (v) => { p.tempo = +v; } });
  const schleife = new Schleife(root, schritt, zeichnen, { tempo: 1, eigenesTempo: true });
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([
    ["theo", "A<sub>os</sub>/x<sub>st</sub> Theorie"],
    ["mess", "A/x<sub>st</sub> gemessen"],
    ["phase", "Phase φ<sub>0</sub>"],
    ["einschw", "Einschwingzeit ~ 1/δ"],
    ["res", "η<sub>res</sub> = √(1 − 2ξ²)"],
  ]);

  const Atheo = (eta, xi) => 1 / Math.sqrt((1 - eta * eta) ** 2 + 4 * xi * xi * eta * eta);

  function schritt(dt) {
    const h = 1 / 2000;
    let n = Math.round(dt * p.tempo / h);
    const T = 2 * Math.PI / (p.eta * w0);
    while (n-- > 0) {
      y = rk4(f, t, y, h); t += h;
      maxPeriode = Math.max(maxPeriode, Math.abs(y[0]));
      if (t - tPeriode >= T) {
        gemessen.push(maxPeriode);
        maxPeriode = 0; tPeriode += T;
      }
      if (spur.length === 0 || t - spur[spur.length - 1][0] > 0.01) spur.push([t, y[0], Math.cos(p.eta * w0 * t)]);
    }
    while (spur.length && spur[0][0] < t - FENSTER) spur.shift();
  }

  function zeichnen() {
    const At = Atheo(p.eta, p.xi);
    const delta = p.xi * w0;
    const eingeschwungen = t > 5 / delta && gemessen.length > 1;
    const Am = gemessen.length ? gemessen[gemessen.length - 1] : NaN;
    anz.theo(fmt(At, 3));
    anz.mess(eingeschwungen ? fmt(Am, 3) : "schwingt ein …");
    const phi = -Math.atan2(2 * p.xi * p.eta, 1 - p.eta * p.eta);
    anz.phase(`${fmt(phi * 180 / Math.PI, 0)}°`);
    anz.einschw(fmt(1 / delta, 2) + " s");
    anz.res(p.xi < Math.SQRT1_2 ? fmt(Math.sqrt(1 - 2 * p.xi ** 2), 3) : "keines");

    // Zeitverlauf
    {
      const lw = lwT; lw.leeren();
      const ym = Math.max(1.3, Math.min(25, 1.25 * Math.max(At, ...spur.map((s) => Math.abs(s[1])))));
      const t0 = Math.max(0, t - FENSTER);
      const d = new Diagramm(lw, { xmin: t0, xmax: t0 + FENSTER, ymin: -ym, ymax: ym, xlabel: "t / s", ylabel: "x / x_{st}" });
      d.achsen();
      d.kurve(spur.map((s) => s[0]), spur.map((s) => s[2]), C.F, 1.6, [6, 4]);
      d.kurve(spur.map((s) => s[0]), spur.map((s) => s[1]), C.ort, 2.2);
    }
    // Resonanzkurven: Amplitude, Phase oder mittlere Leistung
    {
      const lw = lwR; lw.leeren();
      const c = lw.ctx;
      const marke = (d) => {
        c.strokeStyle = C.hilf; c.setLineDash([3, 4]); c.beginPath();
        c.moveTo(d.X(p.eta), d.y0); c.lineTo(d.X(p.eta), d.y1); c.stroke(); c.setLineDash([]);
      };
      if (ansicht === "A") {
        const ymax = Math.min(28, Math.max(3, 1.2 * Atheo(Math.sqrt(Math.max(0, 1 - 2 * p.xi ** 2)), p.xi)));
        const d = new Diagramm(lw, { xmin: 0, xmax: 2.5, ymin: 0, ymax, xlabel: "η = Ω/ω_0", ylabel: "A / x_{st}" });
        d.achsen();
        for (const xi of [0.05, 0.1, 0.2, 0.5, 1]) if (Math.abs(xi - p.xi) > 0.005) d.funktion((e) => Atheo(e, xi), C.linie_2, 1.1, 400);
        d.funktion((e) => Atheo(e, p.xi), C.dreh, 2.2, 500);
        marke(d);
        d.punkt(p.eta, At, C.dreh, 4);
        if (eingeschwungen) d.punkt(p.eta, Am, C.ort, 6);
      } else if (ansicht === "phi") {
        const ph = (e, xi) => -Math.atan2(2 * xi * e, 1 - e * e) * 180 / Math.PI;
        const d = new Diagramm(lw, { xmin: 0, xmax: 2.5, ymin: -180, ymax: 0, xlabel: "η = Ω/ω_0", ylabel: "φ_0 / °" });
        d.achsen({ yticks: [-180, -135, -90, -45, 0] });
        for (const xi of [0.05, 0.1, 0.2, 0.5, 1]) if (Math.abs(xi - p.xi) > 0.005) d.funktion((e) => ph(e, xi), C.linie_2, 1.1, 400);
        d.funktion((e) => ph(e, p.xi), C.dreh, 2.2, 500);
        marke(d);
        d.punkt(p.eta, ph(p.eta, p.xi), C.dreh, 5);
      } else {
        // mittlere Leistung bezogen auf ihr Maximum bei η = 1
        const P = (e, xi) => 4 * xi * xi * e * e / ((1 - e * e) ** 2 + 4 * xi * xi * e * e);
        const d = new Diagramm(lw, { xmin: 0, xmax: 2.5, ymin: 0, ymax: 1.1, xlabel: "η = Ω/ω_0", ylabel: "⟨P⟩ / ⟨P⟩_{max}" });
        d.achsen();
        d.funktion((e) => P(e, p.xi), C.energie, 2.2, 600);
        const em = Math.sqrt(1 + p.xi ** 2) - p.xi, ep = Math.sqrt(1 + p.xi ** 2) + p.xi;
        c.strokeStyle = C.text_2; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(d.X(em), d.Y(0.5)); c.lineTo(d.X(ep), d.Y(0.5)); c.stroke();
        for (const e of [em, ep]) { c.beginPath(); c.moveTo(d.X(e), d.Y(0.5) - 5); c.lineTo(d.X(e), d.Y(0.5) + 5); c.stroke(); }
        c.font = "500 11px Inter Variable, system-ui, sans-serif"; c.fillStyle = C.text_2; c.textAlign = "left"; c.textBaseline = "middle";
        c.fillText(`Breite Δη = 2ξ = ${fmt(2 * p.xi, 2)}`, d.X(ep) + 8, d.Y(0.5));
        marke(d);
        d.punkt(p.eta, P(p.eta, p.xi), C.energie, 5);
      }
    }
  }

  lwT.beiGroesse = lwR.beiGroesse = zeichnen;
  reset();
}
