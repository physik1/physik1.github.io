// Rakete ohne äussere Kräfte: Δv = v_rel ln(m0/m1), wahlweise zweistufig.
import { C, fmt, geruest, legende, Leinwand, Diagramm, Schleife, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Raketengleichung",
    hinweis: "ohne Schwerkraft und Luft; konstanter Massenstrom",
  });
  const p = { vrel: 3, verh: 8, stufen: 1 };
  const TB = 10; // Brenndauer insgesamt in s
  const lwR = new Leinwand(buehne, { verhaeltnis: 0.18, minHoehe: 120, maxHoehe: 150 });
  const lwD = new Leinwand(buehne, { verhaeltnis: 0.4, minHoehe: 230, maxHoehe: 320 });
  legende(buehne, [[C.v, "Geschwindigkeit v(t)"], [C.ort, "Masse m(t)/m₀"], [C.text_3, "einstufig zum Vergleich"]]);
  let t = 0, teilchen = [];
  steuer.regler({ label: "Ausströmgeschwindigkeit v<sub>rel</sub>", min: 1, max: 4.5, step: 0.1, wert: p.vrel, einheit: "km/s", onInput: (x) => { p.vrel = x; t = 0; } });
  steuer.regler({ label: "Massenverhältnis m<sub>0</sub>/m<sub>1</sub>", min: 1.5, max: 20, step: 0.5, wert: p.verh, onInput: (x) => { p.verh = x; t = 0; } });
  steuer.segment({ label: "Bauart", optionen: [[1, "einstufig"], [2, "zweistufig"]], wert: 1, onChange: (w) => { p.stufen = w; t = 0; } });
  const schleife = new Schleife(root, (dt) => { t += dt; if (t > TB + 3) t = 0; }, zeichnen);
  steuer.laufKnoepfe(schleife, () => { t = 0; zeichnen(); });
  const anz = steuer.anzeige([["dv", "Δv am Brennschluss"], ["ln", "v<sub>rel</sub> ln(m<sub>0</sub>/m<sub>1</sub>)"], ["m", "m/m<sub>0</sub>"]]);

  // Modell: Nutzlast + Struktur = m1 (einstufig). Zweistufig: gleiche Start- und Endmasse,
  // aber 10 % der Startmasse sind ein Tank, der nach der Hälfte des Treibstoffs abgeworfen wird.
  function zustand(tt) {
    const m0 = 1, m1 = 1 / p.verh, treib = m0 - m1, mdot = treib / TB;
    const ta = Math.min(tt, TB);
    if (p.stufen === 1) {
      const m = m0 - mdot * ta;
      return { m, v: p.vrel * Math.log(m0 / m) };
    }
    const tank = Math.min(0.1, treib * 0.5), th = TB / 2, treib2 = treib - tank, mdot2 = treib2 / TB;
    // Treibstoff (ohne Tank) gleichmässig verbrannt; Tank nach der Hälfte abgeworfen
    if (ta <= th) { const m = m0 - mdot2 * ta; return { m, v: p.vrel * Math.log(m0 / m) }; }
    const mh = m0 - mdot2 * th, vh = p.vrel * Math.log(m0 / mh), mn = mh - tank;
    const m = mn - mdot2 * (ta - th);
    return { m, v: vh + p.vrel * Math.log(mn / m) };
  }
  function zeichnen() {
    const z = zustand(t), einst = p.vrel * Math.log(p.verh), end = zustand(TB);
    { // Rakete
      const lw = lwR, c = lw.ctx; lw.leeren();
      const x = 30 + (lw.w - 120) * Math.min(1, z.v / (p.vrel * Math.log(20) * 1.15) * 0.9 + 0.02);
      const y = lw.h / 2, L = 60, H = 22;
      if (t < TB) for (let i = 0; i < 3; i++) teilchen.push({ x: x - L / 2, y: y + (Math.random() - 0.5) * 10, vx: -(60 + Math.random() * 60) * p.vrel / 3, a: 1 });
      teilchen = teilchen.filter((q) => q.a > 0.02);
      teilchen.forEach((q) => { q.x += q.vx / 60; q.a *= 0.93; c.globalAlpha = q.a * 0.6; c.fillStyle = C.a; c.fillRect(q.x, q.y, 3, 3); });
      c.globalAlpha = 1;
      c.fillStyle = C.koerper; c.strokeStyle = C.koerper_rand; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(x - L / 2, y - H / 2); c.lineTo(x + L / 4, y - H / 2); c.lineTo(x + L / 2, y); c.lineTo(x + L / 4, y + H / 2); c.lineTo(x - L / 2, y + H / 2); c.closePath(); c.fill(); c.stroke();
      // Füllstand
      const f = (z.m - 1 / p.verh) / (1 - 1 / p.verh);
      c.fillStyle = C.ort; c.globalAlpha = 0.35; c.fillRect(x - L / 2 + 3, y - H / 2 + 3, (L * 0.7 - 6) * Math.max(0, f), H - 6); c.globalAlpha = 1;
      formelText(c, "v = " + fmt(z.v, 2) + " km/s", 14, 18, { farbe: C.text_2, groesse: 13 });
    }
    { // Diagramm
      const lw = lwD; lw.leeren();
      const vmax = Math.max(4, p.vrel * Math.log(20) * 1.15);
      const d = new Diagramm(lw, { xmin: 0, xmax: TB + 3, ymin: 0, ymax: vmax, xlabel: "t / s", ylabel: "v / (km/s)", rand: [16, 54, 38, 46] });
      d.achsen();
      if (p.stufen === 2) {
        const p1 = p.stufen; p.stufen = 1;
        d.funktion((tt) => zustand(tt).v, C.text_3, 1.4, 200, [5, 4]);
        p.stufen = p1;
      }
      d.funktion((tt) => zustand(tt).m * vmax, C.ort, 1.6, 200);
      const xs = [], ys = [];
      for (let i = 0; i <= 200; i++) { const tt = t * i / 200; xs.push(tt); ys.push(zustand(tt).v); }
      d.kurve(xs, ys, C.v, 2.4);
      d.punkt(t, z.v, C.v, 4.5);
      formelText(lw.ctx, "m/m_0", d.x1 + 6, d.Y(vmax) + 8, { farbe: C.ort, groesse: 12 });
      formelText(lw.ctx, "1", d.x1 + 6, d.Y(vmax) + 26, { farbe: C.ort, groesse: 11 });
    }
    anz.dv(fmt(end.v, 2) + " km/s"); anz.ln(fmt(einst, 2) + " km/s"); anz.m(fmt(z.m, 3));
  }
  lwD.beiGroesse = zeichnen;
  zeichnen();
}
