// Wärmeaustausch zwischen zwei Wassermengen in thermischem Kontakt.
// Wärmestrom P = G (T1 − T2) (G Wärmeleitwert der Kontaktfläche), C_i = c m_i.
// Energieerhaltung: C1 ΔT1 = −C2 ΔT2, Mischtemperatur T_m = (C1 T1 + C2 T2)/(C1 + C2).
import { C, el, fmt, geruest, legende, Leinwand, Diagramm, Schleife, pfeil, formelText } from "../sim.js";
import { tempFarbe } from "./_waerme.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Wärmeaustausch und thermisches Gleichgewicht",
    hinweis: "Wasser, c = 4.19 kJ/(kg K); Wärmestrom proportional zur Temperaturdifferenz",
  });
  const c = 4190, G = 60; // W/K
  const p = { m1: 1, T1: 23, m2: 99, T2: 18 };
  let T1, T2, t, Q, verlauf;
  const zeile = el("div", { class: "zweispaltig" }); buehne.append(zeile);
  const li = el("div"), re = el("div"); zeile.append(li, re);
  const lwK = new Leinwand(li, { verhaeltnis: 0.75, minHoehe: 240, maxHoehe: 340 });
  const lwD = new Leinwand(re, { verhaeltnis: 0.75, minHoehe: 240, maxHoehe: 340 });
  legende(buehne, [[C.F, "Körper 1"], [C.ort, "Körper 2"], [C.text_3, "Mischtemperatur aus der Energiebilanz"]]);

  const C1 = () => c * p.m1, C2 = () => c * p.m2;
  const Tm = () => (C1() * p.T1 + C2() * p.T2) / (C1() + C2());
  const tau = () => C1() * C2() / (G * (C1() + C2())); // Zeitkonstante des Ausgleichs
  function reset() { T1 = p.T1; T2 = p.T2; t = 0; Q = 0; verlauf = [[0, T1, T2]]; schleife.start(); zeichnen(); }

  steuer.regler({ label: "Masse m<sub>1</sub>", min: 0.1, max: 20, step: 0.1, wert: p.m1, einheit: "kg", onInput: (v) => { p.m1 = v; reset(); } });
  steuer.regler({ label: "Anfangstemperatur ϑ<sub>1</sub>", min: 0, max: 90, step: 1, wert: p.T1, einheit: "°C", onInput: (v) => { p.T1 = v; reset(); } });
  steuer.regler({ label: "Masse m<sub>2</sub>", min: 0.1, max: 100, step: 0.1, wert: p.m2, einheit: "kg", onInput: (v) => { p.m2 = v; reset(); } });
  steuer.regler({ label: "Anfangstemperatur ϑ<sub>2</sub>", min: 0, max: 90, step: 1, wert: p.T2, einheit: "°C", onInput: (v) => { p.T2 = v; reset(); } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([["T1", "ϑ<sub>1</sub>"], ["T2", "ϑ<sub>2</sub>"], ["Q", "übertragene Wärme 1 → 2"], ["Tm", "Mischtemperatur ϑ<sub>m</sub>"], ["E", "Bilanz C<sub>1</sub>Δϑ<sub>1</sub> + C<sub>2</sub>Δϑ<sub>2</sub>"]]);

  function schritt(dt) {
    const tEnde = 6 * tau(), h = tEnde / 8 * dt; // ganze Angleichung in etwa 8 s
    const n = 10;
    for (let i = 0; i < n; i++) {
      const P = G * (T1 - T2), dQ = P * h / n;
      T1 -= dQ / C1(); T2 += dQ / C2(); Q += dQ; t += h / n;
    }
    verlauf.push([t, T1, T2]);
    if (t >= tEnde) schleife.stop();
  }

  function zeichnen() {
    const tmin = Math.min(p.T1, p.T2), tmax = Math.max(p.T1, p.T2, tmin + 1);
    const farbe = (T) => tempFarbe(0.12 + 0.76 * (T - tmin) / (tmax - tmin));
    { const lw = lwK, k = lw.ctx; lw.leeren();
      const W = lw.w, H = lw.h;
      const breite = W - 60, b1 = Math.max(26, breite * Math.sqrt(p.m1) / (Math.sqrt(p.m1) + Math.sqrt(p.m2)));
      const b2 = breite - b1, hoehe = H * 0.42, y = H * 0.3;
      k.fillStyle = farbe(T1); k.globalAlpha = 0.75; k.fillRect(30, y, b1, hoehe);
      k.fillStyle = farbe(T2); k.fillRect(30 + b1, y, b2, hoehe); k.globalAlpha = 1;
      k.strokeStyle = C.koerper_rand; k.lineWidth = 1.5; k.strokeRect(30, y, b1, hoehe); k.strokeRect(30 + b1, y, b2, hoehe);
      formelText(k, "1", 30 + b1 / 2, y - 12, { ausrichtung: "center", farbe: C.text_2, groesse: 13 });
      formelText(k, "2", 30 + b1 + b2 / 2, y - 12, { ausrichtung: "center", farbe: C.text_2, groesse: 13 });
      formelText(k, fmt(T1, 2) + " °C", 30 + b1 / 2, y + hoehe + 18, { ausrichtung: "center", groesse: 13 });
      formelText(k, fmt(T2, 2) + " °C", 30 + b1 + b2 / 2, y + hoehe + 18, { ausrichtung: "center", groesse: 13 });
      const P = G * (T1 - T2), Pmax = G * Math.max(1, Math.abs(p.T1 - p.T2));
      if (Math.abs(P) > 0.02 * Pmax) {
        const l = 18 + 50 * Math.abs(P) / Pmax, xm = 30 + b1, ym = y + hoehe / 2;
        pfeil(k, xm - Math.sign(P) * l / 2, ym, xm + Math.sign(P) * l / 2, ym, C.text, 2 + 3 * Math.abs(P) / Pmax, 12);
        formelText(k, "Wärmestrom", xm, y + hoehe + 40, { ausrichtung: "center", farbe: C.text_2, groesse: 12 });
      } else formelText(k, "thermisches Gleichgewicht", 30 + breite / 2, y + hoehe + 40, { ausrichtung: "center", farbe: C.richtig, groesse: 12 });
    }
    { const lw = lwD; lw.leeren();
      const tE = 6 * tau(), skal = tE > 600 ? 60 : 1, ein = skal === 60 ? "min" : "s";
      const d = new Diagramm(lw, { xmin: 0, xmax: tE / skal, ymin: tmin - 0.5 - (tmax - tmin) * 0.08, ymax: tmax + 0.5 + (tmax - tmin) * 0.08, xlabel: "t / " + ein, ylabel: "ϑ / °C" });
      d.achsen();
      const k = lw.ctx; k.save(); k.setLineDash([5, 5]); k.strokeStyle = C.text_3; k.beginPath(); k.moveTo(d.x0, d.Y(Tm())); k.lineTo(d.x1, d.Y(Tm())); k.stroke(); k.restore();
      d.kurve(verlauf.map((q) => q[0] / skal), verlauf.map((q) => q[1]), C.F, 2.2);
      d.kurve(verlauf.map((q) => q[0] / skal), verlauf.map((q) => q[2]), C.ort, 2.2);
    }
    anz.T1(fmt(T1, 2) + " °C"); anz.T2(fmt(T2, 2) + " °C"); anz.Q(fmt(Q / 1000, 2) + " kJ"); anz.Tm(fmt(Tm(), 2) + " °C");
    { const b = C1() * (T1 - p.T1) + C2() * (T2 - p.T2); anz.E(fmt(Math.abs(b) < 1 ? 0 : b / 1000, 2) + " kJ"); }
  }
  lwK.beiGroesse = lwD.beiGroesse = zeichnen;
  reset();
}
