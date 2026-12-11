// Harmonische Schwingung als Projektion eines umlaufenden Zeigers.
// x = A0 sin(ω0 t + φ0), v/ω0 und a/ω0² als mitlaufende Zeiger.
import { C, fmt, geruest, legende, Leinwand, Diagramm, Schleife, pfeil, kreis, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Kreisbewegung und harmonische Schwingung",
    hinweis: "Die Höhe der Zeigerspitze ist die Auslenkung x(t).",
  });
  const p = { w0: 2.5, A: 1, phi: 0, v: true, a: false };
  const lw = new Leinwand(buehne, { verhaeltnis: 0.42, minHoehe: 250, maxHoehe: 360 });
  legende(buehne, [[C.ort, "Auslenkung x"], [C.v, "Geschwindigkeit v/ω<sub>0</sub>"], [C.a, "Beschleunigung a/ω<sub>0</sub><sup>2</sup>"]]);

  let t = 0, spur = [];
  const W = 8; // s Zeitfenster
  function reset() { t = 0; spur = []; schleife.start(); zeichnen(); }

  steuer.regler({ label: "Kreisfrequenz ω<sub>0</sub>", min: 0.5, max: 6, step: 0.1, wert: p.w0, einheit: "s⁻¹", onInput: (v) => { p.w0 = v; reset(); } });
  steuer.regler({ label: "Amplitude A<sub>0</sub>", min: 0.2, max: 1, step: 0.05, wert: p.A, einheit: "m", onInput: (v) => { p.A = v; reset(); } });
  steuer.regler({ label: "Phase φ<sub>0</sub>", min: -180, max: 180, step: 5, wert: 0, anzeige: (v) => `${fmt(v, 0)}°`, onInput: (v) => { p.phi = v * Math.PI / 180; reset(); } });
  steuer.schalter({ label: "Geschwindigkeit zeigen", wert: p.v, onChange: (v) => { p.v = v; zeichnen(); } });
  steuer.schalter({ label: "Beschleunigung zeigen", wert: p.a, onChange: (v) => { p.a = v; zeichnen(); } });
  const schleife = new Schleife(root, (dt) => {
    t += dt;
    if (t > W) { t -= W; spur = []; }
    spur.push(t);
  }, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([["T", "Periode T = 2π/ω<sub>0</sub>"], ["f", "Frequenz f"], ["x", "x"], ["v", "v"], ["a", "a"]]);

  function zeichnen() {
    const c = lw.ctx; lw.leeren();
    const th = p.w0 * t + p.phi;
    const x = p.A * Math.sin(th), v = p.A * p.w0 * Math.cos(th), a = -p.w0 * p.w0 * x;
    anz.T(fmt(2 * Math.PI / p.w0, 2) + " s"); anz.f(fmt(p.w0 / (2 * Math.PI), 2) + " Hz");
    anz.x(fmt(x, 2) + " m"); anz.v(fmt(v, 2) + " m/s"); anz.a(fmt(a, 2) + " m/s²");

    // Gemeinsamer Massstab für Kreis und Diagramm, damit die Projektion waagrecht verläuft
    const bk = Math.min(lw.h, lw.w * 0.42);
    const hoehe = lw.h - 56;
    const s = Math.min(hoehe / 2.3, bk * 0.4);
    const ym = hoehe / (2 * s);
    const d = new Diagramm(lw, { xmin: 0, xmax: W, ymin: -ym, ymax: ym, xlabel: "t / s", ylabel: "x / m", rand: [16, 14, 40, bk + 40] });
    const cx = bk * 0.5, cy = d.Y(0), R = s;
    c.strokeStyle = C.linie_2; c.lineWidth = 1;
    c.beginPath(); c.moveTo(cx - R - 14, cy); c.lineTo(cx + R + 14, cy); c.moveTo(cx, cy - R - 14); c.lineTo(cx, cy + R + 14); c.stroke();
    kreis(c, cx, cy, p.A * s, null, C.hilf, 1.2);
    c.strokeStyle = C.dreh; c.lineWidth = 1.5; c.beginPath();
    const th0 = ((th % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    c.arc(cx, cy, 20, 0, -th0, true); c.stroke();
    const zx = cx + p.A * s * Math.cos(th), zy = cy - p.A * s * Math.sin(th);
    if (p.a) pfeil(c, cx, cy, cx - p.A * s * Math.cos(th), cy + p.A * s * Math.sin(th), C.a, 2.2);
    if (p.v) pfeil(c, cx, cy, cx - p.A * s * Math.sin(th), cy - p.A * s * Math.cos(th), C.v, 2.2);
    pfeil(c, cx, cy, zx, zy, C.ort, 2.6);
    kreis(c, zx, zy, 4.5, C.ort);
    formelText(c, "ω_0t + φ_0", cx + 6, cy + R + 26, { farbe: C.dreh, groesse: 12, ausrichtung: "center" });

    d.achsen({ yticks: ym > 1.05 ? [-1, -0.5, 0, 0.5, 1] : undefined });
    const ts = []; for (let i = 0; i <= 400; i++) ts.push(t * i / 400);
    if (p.a) d.kurve(ts, ts.map((tt) => -p.A * Math.sin(p.w0 * tt + p.phi)), C.a, 1.6);
    if (p.v) d.kurve(ts, ts.map((tt) => p.A * Math.cos(p.w0 * tt + p.phi)), C.v, 1.6);
    d.kurve(ts, ts.map((tt) => p.A * Math.sin(p.w0 * tt + p.phi)), C.ort, 2.4);
    // Projektionslinie
    c.save(); c.setLineDash([3, 4]); c.strokeStyle = C.ort; c.globalAlpha = 0.55; c.lineWidth = 1;
    c.beginPath(); c.moveTo(zx, zy); c.lineTo(d.X(t), d.Y(x)); c.stroke(); c.restore();
    d.punkt(t, x, C.ort, 4.5);
  }
  lw.beiGroesse = zeichnen;
  reset();
}
