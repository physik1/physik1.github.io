// Mathematisches Pendel ohne Kleinwinkelnäherung:  φ'' = −(g/l) sin φ
// Exakte Periode: T = 2π √(l/g) / AGM(1, cos(φ0/2))  (arithmetisch-geometrisches Mittel)
import { C, el, fmt, geruest, legende, Leinwand, Diagramm, Schleife, rk4, kreis, beschriftung } from "../sim.js";

function agm(a, b) { for (let i = 0; i < 30; i++) { const m = (a + b) / 2; b = Math.sqrt(a * b); a = m; } return a; }

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Fadenpendel: was die Dimensionsanalyse sagt und was nicht",
    hinweis: "numerische Lösung von d²φ/dt² = −(g/l) sin φ",
  });

  const p = { l: 1, g: 9.81, m: 1, phi0: 20 };
  const reihe = el("div", { class: "zweispaltig" });
  const links = el("div"), rechts = el("div");
  reihe.append(links, rechts);
  buehne.append(reihe);
  const lwA = new Leinwand(links, { verhaeltnis: 0.85, maxHoehe: 360 });
  const lwT = new Leinwand(rechts, { verhaeltnis: 0.85, maxHoehe: 360 });
  legende(buehne, [[C.ort, "Pendel"], [C.dreh, "exakt T/T₀ = 1/AGM(1, cos(φ₀/2))"], [C.v, "● gemessen (Simulation)"]]);

  let t, y, nulldurchgaenge, gemessen, messpunkte = [];
  const f = (_t, [phi, w]) => [w, -p.g / p.l * Math.sin(phi)];

  function reset() {
    t = 0; y = [p.phi0 * Math.PI / 180, 0]; nulldurchgaenge = 0; gemessen = null;
    schleife.start(); zeichnen();
  }
  steuer.regler({ label: "Fadenlänge l", min: 0.2, max: 2, step: 0.05, wert: p.l, einheit: "m", onInput: (v) => { p.l = v; reset(); } });
  steuer.regler({ label: "Masse m", min: 0.1, max: 5, step: 0.1, wert: p.m, einheit: "kg", onInput: (v) => { p.m = v; reset(); } });
  steuer.regler({ label: "Fallbeschleunigung g", min: 1.6, max: 25, step: 0.1, wert: p.g, einheit: "m/s²", onInput: (v) => { p.g = v; reset(); } });
  steuer.regler({ label: "Amplitude φ<sub>0</sub>", min: 2, max: 175, step: 1, wert: p.phi0, einheit: "°", onInput: (v) => { p.phi0 = v; reset(); } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  steuer.knoepfe([{ text: "Messpunkte löschen", onClick: () => { messpunkte = []; zeichnen(); } }]);
  const anz = steuer.anzeige([
    ["T0", "T<sub>0</sub> = 2π√(l/g)"],
    ["Tex", "T exakt"],
    ["Tm", "T gemessen"],
  ]);

  function schritt(dt) {
    const h = 1 / 2000;
    let n = Math.round(dt / h);
    while (n-- > 0) {
      const alt = y;
      y = rk4(f, t, y, h);
      // Umkehrpunkte (ω wechselt Vorzeichen) zeitlich linear interpoliert
      if (alt[1] * y[1] < 0) {
        const tu = t + h * alt[1] / (alt[1] - y[1]);
        nulldurchgaenge++;
        if (nulldurchgaenge === 2) {
          gemessen = tu; // Start im Umkehrpunkt, 2. Wechsel = eine Periode
          messpunkte = messpunkte.filter((q) => Math.abs(q[0] - p.phi0) > 0.5);
          const T0 = 2 * Math.PI * Math.sqrt(p.l / p.g);
          messpunkte.push([p.phi0, gemessen / T0]);
        }
      }
      t += h;
    }
  }

  function zeichnen() {
    const T0 = 2 * Math.PI * Math.sqrt(p.l / p.g);
    const Tex = T0 / agm(1, Math.cos(p.phi0 * Math.PI / 360));
    anz.T0(fmt(T0, 3) + " s");
    anz.Tex(fmt(Tex, 3) + " s");
    anz.Tm(gemessen ? fmt(gemessen, 3) + " s" : "misst …");
    {
      const lw = lwA, c = lw.ctx; lw.leeren();
      const L = Math.min(lw.w * 0.42, lw.h * 0.42), ax = lw.w / 2, ay = lw.h / 2 - L * 0.1;
      c.strokeStyle = C.gitter; c.setLineDash([3, 4]);
      c.beginPath(); c.arc(ax, ay, L, 0, 2 * Math.PI); c.stroke(); c.setLineDash([]);
      c.strokeStyle = C.hilf; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax, ay + L + 10); c.stroke();
      const bx = ax + L * Math.sin(y[0]), by = ay + L * Math.cos(y[0]);
      c.strokeStyle = C.text_2; c.lineWidth = 1.6; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
      kreis(c, ax, ay, 3, C.text_2, null);
      kreis(c, bx, by, 7 + 4 * Math.cbrt(p.m), C.koerper, C.ort, 2.2);
      beschriftung(c, `φ = ${fmt(y[0] * 180 / Math.PI, 0)}°`, 8, 14, C.text_2, { schrift: "12px system-ui" });
      beschriftung(c, `t = ${fmt(t, 2)} s`, 8, 32, C.text_2, { schrift: "12px system-ui" });
    }
    {
      const lw = lwT; lw.leeren();
      const d = new Diagramm(lw, { xmin: 0, xmax: 180, ymin: 0.9, ymax: 3, xlabel: "φ₀ / °", ylabel: "T / T₀" });
      d.achsen({ xticks: [0, 30, 60, 90, 120, 150, 180] });
      d.funktion((a) => (a < 179.5 ? 1 / agm(1, Math.cos(a * Math.PI / 360)) : NaN), C.dreh, 2.2, 400);
      d.funktion(() => 1, C.hilf, 1.2, 2, [4, 4]);
      for (const [a, r] of messpunkte) d.punkt(a, r, C.v, 4.5);
    }
  }

  lwA.beiGroesse = lwT.beiGroesse = zeichnen;
  reset();
}
