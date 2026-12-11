// Überlagerung zweier Schwingungen: Zeigeraddition und Schwebung.
import { C, fmt, geruest, legende, Leinwand, Diagramm, Schleife, pfeil, kreis } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Überlagerung und Schwebung",
    hinweis: "Zeiger links, Zeitverlauf rechts; x ist die Höhe der Zeigerspitze.",
  });
  const w1 = 2 * Math.PI * 0.5; // s⁻¹
  const p = { modus: "gleich", A2: 0.7, dphi: 60, r: 1.15 };
  const lw = new Leinwand(buehne, { verhaeltnis: 0.42, minHoehe: 260, maxHoehe: 380 });
  legende(buehne, [[C.energie, "x<sub>1</sub> = A<sub>1</sub>cos(ω<sub>1</sub>t)"], [C.dreh, "x<sub>2</sub> = A<sub>2</sub>cos(ω<sub>2</sub>t + Δφ)"], [C.ort, "Summe x = x<sub>1</sub> + x<sub>2</sub>"], [C.text_3, "Einhüllende"]]);
  let t = 0;

  const seg = steuer.segment({ label: "Fall", optionen: [["gleich", "gleiche Frequenz"], ["schwebung", "Schwebung"]], wert: p.modus,
    onChange: (m) => { p.modus = m; rR.element.disabled = m === "gleich"; rP.element.disabled = m !== "gleich"; t = 0; zeichnen(); } });
  void seg;
  steuer.regler({ label: "Amplitudenverhältnis A<sub>2</sub>/A<sub>1</sub>", min: 0, max: 1.5, step: 0.05, wert: p.A2, onInput: (v) => { p.A2 = v; zeichnen(); } });
  const rP = steuer.regler({ label: "Phasendifferenz Δφ", min: 0, max: 360, step: 5, wert: p.dphi, anzeige: (v) => `${fmt(v, 0)}°`, onInput: (v) => { p.dphi = v; zeichnen(); } });
  const rR = steuer.regler({ label: "Frequenzverhältnis ω<sub>2</sub>/ω<sub>1</sub>", min: 1.02, max: 1.5, step: 0.01, wert: p.r, onInput: (v) => { p.r = v; t = 0; zeichnen(); } });
  rR.element.disabled = true;
  const schleife = new Schleife(root, (dt) => { t += dt; if (t > fenster()) t = 0; }, zeichnen);
  steuer.laufKnoepfe(schleife, () => { t = 0; zeichnen(); });
  const anz = steuer.anzeige([["A", "Amplitude A"], ["gr", "A<sub>1</sub>+A<sub>2</sub> | |A<sub>1</sub>−A<sub>2</sub>|"], ["ts", "Schwebung T<sub>S</sub>"]]);

  const w2 = () => (p.modus === "gleich" ? w1 : w1 * p.r);
  const ph = () => (p.modus === "gleich" ? p.dphi * Math.PI / 180 : 0);
  function fenster() { return p.modus === "gleich" ? 6 : Math.min(40, Math.max(8, 2.2 * 2 * Math.PI / (w2() - w1))); }

  function zeichnen() {
    const c = lw.ctx; lw.leeren();
    const A1 = 1, A2 = p.A2, W = fenster();
    const A = Math.sqrt(A1 * A1 + A2 * A2 + 2 * A1 * A2 * Math.cos(ph()));
    if (p.modus === "gleich") { anz.A(fmt(A, 3)); anz.ts("–"); }
    else { anz.A("schwankt"); anz.ts(fmt(2 * Math.PI / (w2() - w1), 2) + " s"); }
    anz.gr(`${fmt(A1 + A2, 2)} | ${fmt(Math.abs(A1 - A2), 2)}`);

    // Zeigerbild (Projektion auf die senkrechte Achse: x = Re → wir zeichnen cos als Höhe)
    const bk = Math.min(lw.h, lw.w * 0.42);
    const hoehe = lw.h - 56;
    const s = Math.min(hoehe / 5.2, bk * 0.42 / 2.5);
    const ym = hoehe / (2 * s);
    const d = new Diagramm(lw, { xmin: 0, xmax: W, ymin: -ym, ymax: ym, xlabel: "t / s", ylabel: "x", rand: [16, 14, 40, bk + 34] });
    const cx = bk * 0.5, cy = d.Y(0);
    c.strokeStyle = C.linie_2; c.lineWidth = 1;
    c.beginPath(); c.moveTo(cx - bk * 0.46, cy); c.lineTo(cx + bk * 0.46, cy); c.moveTo(cx, d.y1); c.lineTo(cx, d.y0); c.stroke();
    kreis(c, cx, cy, A1 * s, null, C.linie_2, 1);
    // Winkel von der Waagrechten; die Höhe der Spitze ist der Kosinus der Phase (um π/2 gedrehte Darstellung)
    const pt = (r, th) => [-r * s * Math.sin(th), -r * s * Math.cos(th)];
    const th1 = w1 * t, th2 = w2() * t + ph();
    const [ax, ay] = pt(A1, th1), [bx, by] = pt(A2, th2);
    pfeil(c, cx, cy, cx + ax, cy + ay, C.energie, 2.2);
    pfeil(c, cx + ax, cy + ay, cx + ax + bx, cy + ay + by, C.dreh, 2.2);
    c.globalAlpha = 0.35; pfeil(c, cx, cy, cx + bx, cy + by, C.dreh, 1.4); c.globalAlpha = 1;
    pfeil(c, cx, cy, cx + ax + bx, cy + ay + by, C.ort, 2.8);
    const xs = A1 * Math.cos(th1) + A2 * Math.cos(th2);
    d.achsen({ yticks: [-2, -1, 0, 1, 2] });
    const n = 900, T = [], X1 = [], X2 = [], X = [], Ep = [], Em = [];
    for (let i = 0; i <= n; i++) {
      const tt = W * i / n; T.push(tt);
      const a = A1 * Math.cos(w1 * tt), b = A2 * Math.cos(w2() * tt + ph());
      X1.push(a); X2.push(b); X.push(a + b);
      const env = Math.sqrt(A1 * A1 + A2 * A2 + 2 * A1 * A2 * Math.cos((w2() - w1) * tt + ph()));
      Ep.push(env); Em.push(-env);
    }
    d.kurve(T, X1, C.energie, 1.2); d.kurve(T, X2, C.dreh, 1.2);
    if (p.modus === "schwebung") { d.kurve(T, Ep, C.text_3, 1.2, [5, 4]); d.kurve(T, Em, C.text_3, 1.2, [5, 4]); }
    d.kurve(T, X, C.ort, 2.2);
    c.save(); c.setLineDash([3, 4]); c.strokeStyle = C.ort; c.globalAlpha = 0.5;
    c.beginPath(); c.moveTo(cx + ax + bx, cy + ay + by); c.lineTo(d.X(t), d.Y(xs)); c.stroke(); c.restore();
    d.punkt(t, xs, C.ort, 4.5);
  }
  lw.beiGroesse = zeichnen;
  zeichnen();
}
