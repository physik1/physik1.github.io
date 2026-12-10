// Zwei gleiche, durch eine Feder gekoppelte Fadenpendel (harmonische Näherung):
// m x1'' + (mg/l) x1 + D (x1 − x2) = 0,  m x2'' + (mg/l) x2 + D (x2 − x1) = 0
import { C, el, fmt, geruest, legende, Leinwand, Diagramm, Schleife, rk4, feder, kreis, beschriftung } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Gekoppelte Pendel und Normalmoden",
    hinweis: "harmonische Näherung, ungedämpft",
  });

  const g = 9.81;
  const p = { l: 1.0, k: 1.0, start: "eins" }; // k = D/m in s⁻²
  const lwA = new Leinwand(buehne, { verhaeltnis: 0.36, minHoehe: 180, maxHoehe: 260 });
  const lwX = new Leinwand(buehne, { verhaeltnis: 0.3, minHoehe: 170, maxHoehe: 240 });
  const lwZ = new Leinwand(buehne, { verhaeltnis: 0.3, minHoehe: 170, maxHoehe: 240 });
  legende(buehne, [
    [C.ort, "x<sub>1</sub>(t)"], [C.F, "x<sub>2</sub>(t)"],
    [C.v, "z<sub>2</sub> = x<sub>1</sub> + x<sub>2</sub> (gleichläufig, ω<sub>2</sub>)"],
    [C.dreh, "z<sub>1</sub> = x<sub>1</sub> − x<sub>2</sub> (gegenläufig, ω<sub>1</sub>)"],
  ]);

  const X0 = 0.1; // m
  const FENSTER = 20;
  let t, y, spur;
  const f = (_t, [x1, x2, v1, v2]) => {
    const w0q = g / p.l;
    return [v1, v2, -w0q * x1 - p.k * (x1 - x2), -w0q * x2 - p.k * (x2 - x1)];
  };

  function reset() {
    t = 0;
    y = p.start === "gleich" ? [X0, X0, 0, 0] : p.start === "gegen" ? [X0, -X0, 0, 0] : [X0, 0, 0, 0];
    spur = [[0, y[0], y[1]]];
    schleife.start();
    zeichnen();
  }

  steuer.auswahl({ label: "Anfangsbedingung (aus der Ruhe)", wert: p.start, optionen: [
    ["eins", "nur Pendel 1 ausgelenkt"], ["gleich", "gleichläufige Mode x₁ = x₂"], ["gegen", "gegenläufige Mode x₁ = −x₂"],
  ], onChange: (v) => { p.start = v; reset(); } });
  steuer.regler({ label: "Pendellänge l", min: 0.3, max: 2, step: 0.05, wert: p.l, einheit: "m",
    onInput: (v) => { p.l = v; reset(); } });
  steuer.regler({ label: "Kopplung D/m", min: 0, max: 6, step: 0.05, wert: p.k, einheit: "s⁻²",
    onInput: (v) => { p.k = v; reset(); } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([
    ["w2", "ω<sub>2</sub> = ω<sub>0</sub> = √(g/l)"],
    ["w1", "ω<sub>1</sub> = √(ω<sub>0</sub>² + 2D/m)"],
    ["ts", "Übertrag π/(ω<sub>1</sub> − ω<sub>2</sub>)"],
    ["E", "E<sub>1</sub> : E<sub>2</sub>"],
  ]);

  function schritt(dt) {
    const h = 1 / 1000;
    let n = Math.round(dt / h);
    while (n-- > 0) { y = rk4(f, t, y, h); t += h; }
    spur.push([t, y[0], y[1]]);
    while (spur.length && spur[0][0] < t - FENSTER) spur.shift();
  }

  function zeichnen() {
    const w0 = Math.sqrt(g / p.l), w1 = Math.sqrt(g / p.l + 2 * p.k);
    anz.w2(fmt(w0, 3) + " s⁻¹");
    anz.w1(fmt(w1, 3) + " s⁻¹");
    anz.ts(p.k > 0 ? fmt(Math.PI / (w1 - w0), 2) + " s" : "–");
    // Energie je Pendel (ohne Federenergie), pro Masse
    const E1 = 0.5 * y[2] ** 2 + 0.5 * g / p.l * y[0] ** 2;
    const E2 = 0.5 * y[3] ** 2 + 0.5 * g / p.l * y[1] ** 2;
    const s = E1 + E2 || 1;
    anz.E(`${fmt(100 * E1 / s, 0)} % : ${fmt(100 * E2 / s, 0)} %`);

    // Pendel (Auslenkungen übertrieben dargestellt, Winkel = x/l · Faktor)
    {
      const lw = lwA, c = lw.ctx; lw.leeren();
      const L = lw.h * 0.72, top = 18, abst = Math.min(lw.w * 0.3, 260);
      const xa = [lw.w / 2 - abst / 2, lw.w / 2 + abst / 2];
      c.strokeStyle = C.hilf; c.lineWidth = 3;
      c.beginPath(); c.moveTo(xa[0] - 50, top); c.lineTo(xa[1] + 50, top); c.stroke();
      const verst = 2.2; // nur Darstellung
      const pos = [0, 1].map((i) => {
        const phi = verst * y[i] / p.l;
        return [xa[i] + L * Math.sin(phi), top + L * Math.cos(phi)];
      });
      // Feder auf halber Höhe
      const fa = [0, 1].map((i) => [xa[i] + (pos[i][0] - xa[i]) * 0.55, top + (pos[i][1] - top) * 0.55]);
      feder(c, fa[0][0], fa[0][1], fa[1][0], fa[1][1], { windungen: 9, breite: 6, farbe: C.hilf });
      [C.ort, C.F].forEach((farbe, i) => {
        c.strokeStyle = C.text_2; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(xa[i], top); c.lineTo(pos[i][0], pos[i][1]); c.stroke();
        kreis(c, pos[i][0], pos[i][1], 13, C.koerper, farbe, 2.5);
        beschriftung(c, String(i + 1), pos[i][0], pos[i][1], farbe, { ausrichtung: "center", schrift: "600 12px system-ui" });
      });
      beschriftung(c, "Winkel 2.2-fach überhöht", 8, lw.h - 10, C.text_2, { schrift: "12px system-ui" });
    }

    const t0 = Math.max(0, t - FENSTER);
    const ts = spur.map((s) => s[0]);
    {
      const lw = lwX; lw.leeren();
      const d = new Diagramm(lw, { xmin: t0, xmax: t0 + FENSTER, ymin: -0.12, ymax: 0.12, xlabel: "t / s", ylabel: "x / m" });
      d.achsen({ yticks: [-0.1, 0, 0.1] });
      d.kurve(ts, spur.map((s) => s[1]), C.ort, 1.8);
      d.kurve(ts, spur.map((s) => s[2]), C.F, 1.8);
    }
    {
      const lw = lwZ; lw.leeren();
      const d = new Diagramm(lw, { xmin: t0, xmax: t0 + FENSTER, ymin: -0.22, ymax: 0.22, xlabel: "t / s", ylabel: "z / m" });
      d.achsen({ yticks: [-0.2, 0, 0.2] });
      d.kurve(ts, spur.map((s) => s[1] + s[2]), C.v, 1.8);
      d.kurve(ts, spur.map((s) => s[1] - s[2]), C.dreh, 1.8);
    }
  }

  lwA.beiGroesse = lwX.beiGroesse = lwZ.beiGroesse = zeichnen;
  reset();
}
