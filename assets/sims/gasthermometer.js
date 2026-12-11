// Gasthermometer bei konstantem Volumen: p = ν R T / V mit T = ϑ + 273.15 K.
// Messbereich oberhalb der Verflüssigung; darunter nur Extrapolation.
import { C, el, fmt, geruest, legende, Leinwand, Diagramm, Schleife, kreis, formelText } from "../sim.js";

const R = 8.314;
export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Gasthermometer und absoluter Nullpunkt",
    hinweis: "starres Gefäss, V = 1 L; drei verschiedene Gasmengen",
  });
  const V = 1e-3, mengen = [0.02, 0.04, 0.06]; // mol
  const p = { theta: 20, gas: 1, extra: true };
  const zeile = el("div", { class: "zweispaltig" }); buehne.append(zeile);
  const li = el("div"), re = el("div"); zeile.append(li, re);
  const lwG = new Leinwand(li, { verhaeltnis: 0.8, minHoehe: 250, maxHoehe: 360 });
  const lwD = new Leinwand(re, { verhaeltnis: 0.8, minHoehe: 250, maxHoehe: 360 });
  legende(buehne, [[C.ort, "Messwerte p(ϑ) für 0.02, 0.04, 0.06 mol"], [C.text_3, "Extrapolation unter den Messbereich"], [C.F, "aktueller Zustand"]]);
  steuer.regler({ label: "Celsius-Temperatur ϑ", min: -180, max: 300, step: 1, wert: p.theta, einheit: "°C", onInput: (v) => { p.theta = v; zeichnen(); } });
  steuer.segment({ label: "Gasmenge im Gefäss", wert: 1, optionen: [[0, "0.02 mol"], [1, "0.04 mol"], [2, "0.06 mol"]], onChange: (v) => { p.gas = v; zeichnen(); } });
  steuer.schalter({ label: "Geraden bis p = 0 verlängern", wert: p.extra, onChange: (v) => { p.extra = v; zeichnen(); } });
  const anz = steuer.anzeige([["p", "Druck p"], ["T", "absolute Temperatur T"], ["pT", "p / T"], ["pt", "p / ϑ"]]);

  // Teilchen im Gefäss, Geschwindigkeit ∝ √T
  const N = 70, x = [], y = [], ux = [], uy = [];
  for (let i = 0; i < N; i++) { x.push(Math.random()); y.push(Math.random()); const a = Math.random() * 6.283; const r = 0.5 + Math.random(); ux.push(r * Math.cos(a)); uy.push(r * Math.sin(a)); }
  const schleife = new Schleife(root, (dt) => {
    const s = 0.25 * Math.sqrt((p.theta + 273.15) / 293);
    for (let i = 0; i < N; i++) {
      x[i] += ux[i] * s * dt; y[i] += uy[i] * s * dt;
      if (x[i] < 0) { x[i] = -x[i]; ux[i] = -ux[i]; } if (x[i] > 1) { x[i] = 2 - x[i]; ux[i] = -ux[i]; }
      if (y[i] < 0) { y[i] = -y[i]; uy[i] = -uy[i]; } if (y[i] > 1) { y[i] = 2 - y[i]; uy[i] = -uy[i]; }
    }
  }, zeichnen);
  schleife.start();

  function zeichnen() {
    const T = p.theta + 273.15, nu = mengen[p.gas], pa = nu * R * T / V;
    { const lw = lwG, c = lw.ctx; lw.leeren();
      const s = Math.min(lw.w * 0.5, lw.h * 0.62), x0 = lw.w * 0.18, y0 = lw.h * 0.2;
      c.fillStyle = C.flaeche; c.fillRect(x0, y0, s, s);
      c.strokeStyle = C.text_2; c.lineWidth = 3; c.strokeRect(x0, y0, s, s);
      const n = Math.round(N * nu / 0.06);
      c.fillStyle = C.ort;
      for (let i = 0; i < n; i++) kreis(c, x0 + 5 + x[i] * (s - 10), y0 + 5 + y[i] * (s - 10), 2.6, C.ort);
      // Manometer
      const mx = x0 + s + 26, my = y0 + 24, r = 22;
      c.strokeStyle = C.text_2; c.lineWidth = 2; c.beginPath(); c.moveTo(x0 + s, my); c.lineTo(mx - r, my); c.stroke();
      kreis(c, mx, my, r, C.papier, C.text_2, 2);
      const pmax = 0.06 * R * 573 / V, w = -Math.PI * 1.2 + Math.PI * 1.4 * Math.min(1, pa / pmax);
      c.strokeStyle = C.F; c.lineWidth = 2; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + 0.8 * r * Math.cos(w), my + 0.8 * r * Math.sin(w)); c.stroke();
      formelText(c, "V = const", x0, y0 + s + 20, { farbe: C.text_2, groesse: 13 });
      formelText(c, fmt(pa / 1e5, 3) + " bar", mx - r, my + r + 16, { farbe: C.F, groesse: 13 });
      formelText(c, (p.theta < -150 ? "nahe der Verflüssigung" : ""), x0, y0 - 12, { farbe: C.text_3, groesse: 12 });
    }
    { const lw = lwD, c = lw.ctx; lw.leeren();
      const d = new Diagramm(lw, { xmin: -300, xmax: 300, ymin: 0, ymax: 3, xlabel: "ϑ / °C", ylabel: "p / bar", rand: [16, 14, 40, 44] });
      d.achsen({ xticks: [-273, -200, -100, 0, 100, 200, 300], xfmt: (v) => String(v) });
      mengen.forEach((m, i) => {
        const f = (th) => m * R * (th + 273.15) / V / 1e5;
        d.funktion((th) => (th >= -180 ? f(th) : NaN), C.ort, i === p.gas ? 2.6 : 1.4);
        if (p.extra) d.funktion((th) => (th >= -273.15 && th < -180 ? f(th) : NaN), C.text_3, 1.4, 100, [4, 4]);
      });
      if (p.extra) { kreis(c, d.X(-273.15), d.Y(0), 4, C.text); formelText(c, "−273.15 °C", d.X(-273.15) + 6, d.Y(0) - 14, { farbe: C.text, groesse: 12 }); }
      d.punkt(p.theta, pa / 1e5, C.F, 5.5);
    }
    anz.p(fmt(pa / 1e5, 3) + " bar"); anz.T(fmt(T, 2) + " K");
    anz.pT(fmt(pa / T, 2) + " Pa/K"); anz.pt(Math.abs(p.theta) < 0.5 ? "nicht definiert" : fmt(pa / p.theta, 1) + " Pa/°C");
  }
  lwG.beiGroesse = lwD.beiGroesse = zeichnen;
  zeichnen();
}
