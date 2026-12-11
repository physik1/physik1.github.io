// Rad auf dem Boden: Geschwindigkeit einzelner Punkte v = v_S + ω × r', vier Bewegungsfälle.
import { C, fmt, geruest, legende, Leinwand, Ansicht, Schleife, kreis, pfeil, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Rollbedingung",
    hinweis: "Radius 0.5 m; Pfeile: Geschwindigkeit ausgewählter Punkte",
  });
  const R = 0.5;
  const faelle = { rollen: [1.0, 2.0], gleiten: [1.0, 0], drehen: [0, 2.0], rutschen: [1.0, 3.2] };
  const p = { fall: "rollen", zerlegen: false };
  let x = -2.5, phi = 0, spur = [];
  const lw = new Leinwand(buehne, { verhaeltnis: 0.42, minHoehe: 260, maxHoehe: 360 });
  legende(buehne, [[C.v, "Geschwindigkeit v = v<sub>S</sub> + ω × r′"], [C.ort, "Bahn eines Randpunkts"], [C.text_3, "Anteile v<sub>S</sub> und ω × r′"]]);
  steuer.segment({ label: "Bewegung", optionen: [["rollen", "Rollen"], ["gleiten", "Gleiten"], ["drehen", "Durchdrehen"], ["rutschen", "Rollen mit Rutschen"]], wert: "rollen", onChange: (w) => { p.fall = w; x = -2.5; phi = 0; spur = []; } });
  steuer.schalter({ label: "Geschwindigkeit zerlegen", wert: false, onChange: (v) => { p.zerlegen = v; } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, () => { x = -2.5; phi = 0; spur = []; zeichnen(); });
  const anz = steuer.anzeige([["vs", "v<sub>S</sub>"], ["wr", "ωR"], ["unten", "v unten (Kontaktpunkt)"], ["oben", "v oben"]]);

  function schritt(dt) {
    const [vS, w] = faelle[p.fall];
    x += vS * dt * 0.8; phi -= w * dt * 0.8;
    if (x > 3.2) { x = -2.5; spur = []; }
    spur.push([x + R * Math.cos(phi - Math.PI / 2), R + R * Math.sin(phi - Math.PI / 2)]);
    if (spur.length > 900) spur.shift();
  }
  function zeichnen() {
    const c = lw.ctx; lw.leeren();
    const A = new Ansicht(lw, { xmin: -3, xmax: 3.4, ymin: -0.15, ymax: 1.7, rand: 12 });
    const [vS, w] = faelle[p.fall];
    c.strokeStyle = C.linie_2; c.lineWidth = 1; c.beginPath(); c.moveTo(0, A.Y(0)); c.lineTo(lw.w, A.Y(0)); c.stroke();
    c.strokeStyle = C.ort; c.lineWidth = 1.4; c.beginPath(); spur.forEach(([a, b], i) => (i ? c.lineTo(A.X(a), A.Y(b)) : c.moveTo(A.X(a), A.Y(b)))); c.stroke();
    kreis(c, A.X(x), A.Y(R), R * A.sx, C.koerper, C.koerper_rand, 2);
    // Speichen
    c.strokeStyle = C.koerper_rand; c.lineWidth = 1;
    for (let i = 0; i < 6; i++) { const a = phi + i * Math.PI / 3; c.beginPath(); c.moveTo(A.X(x), A.Y(R)); c.lineTo(A.X(x + R * Math.cos(a)), A.Y(R + R * Math.sin(a))); c.stroke(); }
    // markierter Randpunkt
    kreis(c, A.X(x + R * Math.cos(phi - Math.PI / 2)), A.Y(R + R * Math.sin(phi - Math.PI / 2)), 4.5, C.ort);
    const k = 0.32 * A.sx;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, rx = R * Math.cos(a), ry = R * Math.sin(a);
      // ω × r' mit ω = −w ẑ (Drehung im Uhrzeigersinn bei Fahrt nach rechts)
      const ox = w * ry, oy = -w * rx;
      const vx = vS + ox, vy = oy;
      const X0 = A.X(x + rx), Y0 = A.Y(R + ry);
      if (p.zerlegen) {
        c.save(); c.globalAlpha = 0.55;
        pfeil(c, X0, Y0, X0 + vS * k, Y0, C.text_3, 1.3, 7);
        pfeil(c, X0, Y0, X0 + ox * k, Y0 - oy * k, C.text_3, 1.3, 7);
        c.restore();
      }
      pfeil(c, X0, Y0, X0 + vx * k, Y0 - vy * k, C.v, 2);
      if (Math.hypot(vx, vy) < 1e-6) kreis(c, X0, Y0, 3.5, C.v);
    }
    pfeil(c, A.X(x), A.Y(R), A.X(x) + vS * k, A.Y(R), C.v, 2);
    anz.vs(fmt(vS, 2) + " m/s"); anz.wr(fmt(w * R, 2) + " m/s");
    anz.unten(fmt(vS - w * R, 2) + " m/s"); anz.oben(fmt(vS + w * R, 2) + " m/s");
  }
  lw.beiGroesse = zeichnen;
  zeichnen();
}
