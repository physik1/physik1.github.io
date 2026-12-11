// Bewegungsdiagramme bei konstanter Beschleunigung: z(t), v(t), a(t).
import { C, fmt, geruest, Leinwand, Diagramm, Schleife, kreis, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Ort, Geschwindigkeit und Beschleunigung",
    hinweis: "Konstante Beschleunigung; Fläche unter v(t) = Ortsänderung",
  });
  const p = { z0: 0, v0: 12, a0: -9.81 };
  const TM = 3.0;
  const lwZ = new Leinwand(buehne, { verhaeltnis: 0.3, minHoehe: 170, maxHoehe: 220 });
  const lwV = new Leinwand(buehne, { verhaeltnis: 0.24, minHoehe: 140, maxHoehe: 180 });
  const lwA = new Leinwand(buehne, { verhaeltnis: 0.16, minHoehe: 110, maxHoehe: 130 });
  let t = 0;
  steuer.segment({ label: "Beispiel", optionen: [["wurf", "Wurf nach oben"], ["fall", "Fall"], ["brems", "Bremsen"]], wert: "wurf",
    onChange: (k) => {
      const v = { wurf: [0, 12, -9.81], fall: [40, 0, -9.81], brems: [0, 20, -6] }[k];
      [p.z0, p.v0, p.a0] = v; rZ.wert = v[0]; rV.wert = v[1]; rA.wert = v[2]; t = 0; schleife.start(); zeichnen();
    } });
  const rZ = steuer.regler({ label: "Startort z<sub>0</sub>", min: 0, max: 40, step: 1, wert: p.z0, einheit: "m", onInput: (v) => { p.z0 = v; zeichnen(); } });
  const rV = steuer.regler({ label: "Anfangsgeschwindigkeit v<sub>0</sub>", min: -20, max: 25, step: 0.5, wert: p.v0, einheit: "m/s", onInput: (v) => { p.v0 = v; zeichnen(); } });
  const rA = steuer.regler({ label: "Beschleunigung a<sub>0</sub>", min: -12, max: 6, step: 0.01, wert: p.a0, einheit: "m/s²", stellen: 2, onInput: (v) => { p.a0 = v; zeichnen(); } });
  const schleife = new Schleife(root, (dt) => { t += dt * 0.6; if (t > TM) t = 0; }, zeichnen);
  steuer.laufKnoepfe(schleife, () => { t = 0; zeichnen(); });
  const anz = steuer.anzeige([["t", "t"], ["z", "z(t)"], ["v", "v(t)"], ["s", "Fläche ∫v dt"]]);

  const z = (tt) => p.z0 + p.v0 * tt + 0.5 * p.a0 * tt * tt, v = (tt) => p.v0 + p.a0 * tt;
  function zeichnen() {
    anz.t(fmt(t, 2) + " s"); anz.z(fmt(z(t), 2) + " m"); anz.v(fmt(v(t), 2) + " m/s"); anz.s(fmt(z(t) - p.z0, 2) + " m");
    const rand = [14, 14, 34, 96];
    { // z(t) mit Ball links
      const lw = lwZ; lw.leeren(); const c = lw.ctx;
      const zs = [p.z0, z(TM)]; const tv = -p.v0 / p.a0; if (tv > 0 && tv < TM) zs.push(z(tv));
      const lo = Math.min(0, ...zs), hi = Math.max(...zs) + 2;
      const d = new Diagramm(lw, { xmin: 0, xmax: TM, ymin: lo, ymax: hi, xlabel: "t / s", ylabel: "z / m", rand });
      d.achsen();
      d.funktion(z, C.ort, 2.2);
      // Tangente: Steigung = v
      const dtT = 0.45;
      c.save(); c.strokeStyle = C.v; c.lineWidth = 1.6; c.setLineDash([5, 4]);
      c.beginPath(); c.moveTo(d.X(t - dtT), d.Y(z(t) - v(t) * dtT)); c.lineTo(d.X(t + dtT), d.Y(z(t) + v(t) * dtT)); c.stroke(); c.restore();
      d.punkt(t, z(t), C.ort, 4.5);
      c.strokeStyle = C.linie_2; c.beginPath(); c.moveTo(40, d.y1); c.lineTo(40, d.y0); c.stroke();
      kreis(c, 40, d.Y(z(t)), 8, C.koerper, C.koerper_rand, 1.5);
      formelText(c, "Ball", 40, d.y0 + 14, { farbe: C.text_3, ausrichtung: "center", groesse: 11 });
    }
    { // v(t) mit Fläche
      const lw = lwV; lw.leeren(); const c = lw.ctx;
      const vs = [p.v0, v(TM), 0]; const m = Math.max(...vs.map(Math.abs)) * 1.15 + 0.5;
      const d = new Diagramm(lw, { xmin: 0, xmax: TM, ymin: -m, ymax: m, xlabel: "t / s", ylabel: "v / (m/s)", rand });
      d.achsen();
      c.save(); c.globalAlpha = 0.18; c.fillStyle = C.v;
      c.beginPath(); c.moveTo(d.X(0), d.Y(0));
      for (let i = 0; i <= 60; i++) { const tt = t * i / 60; c.lineTo(d.X(tt), d.Y(v(tt))); }
      c.lineTo(d.X(t), d.Y(0)); c.closePath(); c.fill(); c.restore();
      d.funktion(v, C.v, 2.2);
      d.punkt(t, v(t), C.v, 4.5);
    }
    { // a(t)
      const lw = lwA; lw.leeren();
      const m = Math.max(2, Math.abs(p.a0) * 1.3);
      const d = new Diagramm(lw, { xmin: 0, xmax: TM, ymin: -m, ymax: m, xlabel: "t / s", ylabel: "a / (m/s²)", rand });
      d.achsen({ yticks: [-10, -5, 0, 5].filter((y) => Math.abs(y) <= m) });
      d.funktion(() => p.a0, C.a, 2.2);
      d.punkt(t, p.a0, C.a, 4.5);
    }
  }
  lwZ.beiGroesse = lwV.beiGroesse = lwA.beiGroesse = zeichnen;
  zeichnen();
}
