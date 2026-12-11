// Kreisbewegung mit Winkelbeschleunigung: Zentripetal- und Tangentialbeschleunigung.
import { C, fmt, geruest, legende, Leinwand, Ansicht, Schleife, pfeil, kreis, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Kreisbewegung",
    hinweis: "R = 1 m; Pfeile massstäblich für v und a",
  });
  const p = { w0: 1.5, alpha: 0, zerlegen: true };
  const lw = new Leinwand(buehne, { verhaeltnis: 0.62, minHoehe: 300, maxHoehe: 440 });
  legende(buehne, [[C.ort, "Ort"], [C.v, "Geschwindigkeit v"], [C.a, "Beschleunigung a"], [C.text_3, "Komponenten a<sub>⊥</sub>, a<sub>∥</sub>"]]);
  let phi = 0, w = p.w0, frei = null, spur = [];
  function reset() { phi = 0; w = p.w0; frei = null; spur = []; schleife.start(); zeichnen(); }
  steuer.regler({ label: "Winkelgeschwindigkeit ω (Start)", min: 0, max: 3, step: 0.05, wert: p.w0, einheit: "s⁻¹", onInput: (v) => { p.w0 = v; reset(); } });
  steuer.regler({ label: "Winkelbeschleunigung α", min: -0.5, max: 0.5, step: 0.05, wert: p.alpha, einheit: "s⁻²", onInput: (v) => { p.alpha = v; } });
  steuer.schalter({ label: "Beschleunigung zerlegen", wert: true, onChange: (v) => { p.zerlegen = v; zeichnen(); } });
  steuer.knoepfe([{ text: "Loslassen", primaer: false, onClick: () => {
    if (frei) return;
    frei = { x: Math.cos(phi), y: Math.sin(phi), vx: -w * Math.sin(phi), vy: w * Math.cos(phi) };
  } }]);
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([["w", "ω"], ["v", "v = ωR"], ["ap", "a<sub>⊥</sub> = ω²R"], ["at", "a<sub>∥</sub> = αR"], ["a", "|a|"]]);

  function schritt(dt) {
    if (frei) {
      frei.x += frei.vx * dt; frei.y += frei.vy * dt;
      spur.push([frei.x, frei.y]);
      if (Math.hypot(frei.x, frei.y) > 3) reset();
      return;
    }
    w = Math.max(-4, Math.min(4, w + p.alpha * dt));
    phi += w * dt;
  }
  function zeichnen() {
    const c = lw.ctx; lw.leeren();
    const A = new Ansicht(lw, { xmin: -2.2, xmax: 2.2, ymin: -1.6, ymax: 1.6, rand: 16 });
    const R = 1, s = A.sx;
    anz.w(fmt(w, 2) + " s⁻¹"); anz.v(fmt(Math.abs(w) * R, 2) + " m/s");
    const ap = w * w * R, at = frei ? 0 : p.alpha * R;
    anz.ap(frei ? "0 (frei)" : fmt(ap, 2) + " m/s²"); anz.at(fmt(at, 2) + " m/s²"); anz.a(frei ? "0" : fmt(Math.hypot(ap, at), 2) + " m/s²");
    kreis(c, A.X(0), A.Y(0), R * s, null, C.linie_2, 1.2);
    kreis(c, A.X(0), A.Y(0), 3, C.text_3);
    let x, y, vx, vy;
    if (frei) {
      ({ x, y, vx, vy } = frei);
      c.strokeStyle = C.ort; c.lineWidth = 1.4; c.setLineDash([4, 4]); c.beginPath();
      spur.forEach(([a, b], i) => (i ? c.lineTo(A.X(a), A.Y(b)) : c.moveTo(A.X(a), A.Y(b)))); c.stroke(); c.setLineDash([]);
    } else {
      x = Math.cos(phi); y = Math.sin(phi); vx = -w * Math.sin(phi); vy = w * Math.cos(phi);
      c.strokeStyle = C.text_3; c.lineWidth = 1; c.beginPath(); c.moveTo(A.X(0), A.Y(0)); c.lineTo(A.X(x), A.Y(y)); c.stroke();
    }
    const X = A.X(x), Y = A.Y(y), kv = 0.45, ka = 0.45;
    pfeil(c, X, Y, X + vx * s * kv, Y - vy * s * kv, C.v, 2.4);
    if (!frei) {
      const ax = -ap * x - at * y, ay = -ap * y + at * x;
      if (p.zerlegen) {
        c.globalAlpha = 0.6;
        pfeil(c, X, Y, X - ap * x * s * ka, Y + ap * y * s * ka, C.a, 1.5);
        if (Math.abs(at) > 1e-3) pfeil(c, X, Y, X - at * y * s * ka * 2, Y - at * x * s * ka * 2, C.a, 1.5);
        c.globalAlpha = 1;
      }
      pfeil(c, X, Y, X + ax * s * ka, Y - ay * s * ka, C.a, 2.6);
      formelText(c, "a", X + ax * s * ka + 8 * Math.sign(ax || 1), Y - ay * s * ka, { farbe: C.a, groesse: 14 });
    }
    formelText(c, "v", X + vx * s * kv + 8, Y - vy * s * kv - 6, { farbe: C.v, groesse: 14 });
    kreis(c, X, Y, 7, C.koerper, C.koerper_rand, 1.5);
    if (p.zerlegen && !frei && Math.abs(at) > 1e-3) formelText(c, "Tangentialanteil doppelt so lang gezeichnet", A.X(-2.1), lw.h - 14, { farbe: C.text_3, groesse: 11 });
  }
  lw.beiGroesse = zeichnen;
  reset();
}
