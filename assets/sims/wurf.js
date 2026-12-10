// Schiefer Wurf mit Starthöhe; optional mit Newtonscher Luftreibung F = −k v |v|.
import { C, fmt, geruest, legende, Leinwand, Ansicht, Schleife, rk4, pfeil, kreis, beschriftung, schritte } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Schiefer Wurf",
    hinweis: "Superposition aus gleichförmiger Bewegung in x und freiem Fall in y",
  });

  const g = 9.81;
  const p = { v0: 15, alpha: 45, h: 5, reibung: false, kProM: 0.02 };
  const lw = new Leinwand(buehne, { verhaeltnis: 0.55, minHoehe: 260, maxHoehe: 480 });
  legende(buehne, [[C.ort, "Bahn"], [C.v, "Geschwindigkeit <b>v</b> und Komponenten"], [C.a, "Beschleunigung <b>a</b>"], [C.hilf, "frühere Würfe"]]);

  let t, y, spur, alte = [], fertig;
  const f = (_t, [x, z, vx, vz]) => {
    if (!p.reibung) return [vx, vz, 0, -g];
    const v = Math.hypot(vx, vz);
    return [vx, vz, -p.kProM * v * vx, -g - p.kProM * v * vz];
  };

  function reset(merken = true) {
    if (merken && spur && spur.length > 2) { alte.push(spur); if (alte.length > 4) alte.shift(); }
    const a = p.alpha * Math.PI / 180;
    t = 0; y = [0, p.h, p.v0 * Math.cos(a), p.v0 * Math.sin(a)]; spur = [[0, p.h]]; fertig = false;
    schleife.start();
    zeichnen();
  }

  steuer.regler({ label: "Abwurfgeschwindigkeit v<sub>0</sub>", min: 1, max: 30, step: 0.5, wert: p.v0, einheit: "m/s", onInput: (v) => { p.v0 = v; reset(); } });
  steuer.regler({ label: "Abwurfwinkel α", min: -30, max: 90, step: 1, wert: p.alpha, einheit: "°", onInput: (v) => { p.alpha = v; reset(); } });
  steuer.regler({ label: "Starthöhe h", min: 0, max: 30, step: 0.5, wert: p.h, einheit: "m", onInput: (v) => { p.h = v; reset(); } });
  steuer.schalter({ label: "mit Luftwiderstand F = −k v|v|", wert: false, onChange: (v) => { p.reibung = v; reset(); } });
  steuer.regler({ label: "k/m (Luftwiderstand)", min: 0.002, max: 0.1, step: 0.002, wert: p.kProM, einheit: "m⁻¹", onInput: (v) => { p.kProM = v; if (p.reibung) reset(); } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, () => reset());
  steuer.knoepfe([{ text: "Spuren löschen", onClick: () => { alte = []; zeichnen(); } }]);
  steuer.text("Formelwerte ohne Reibung; «gemessen» aus der Simulation");
  const anz = steuer.anzeige([
    ["t", "Zeit t"],
    ["xw", "Wurfweite x<sub>W</sub>"],
    ["hmax", "Gipfelhöhe"],
    ["tw", "Flugzeit t<sub>W</sub>"],
    ["mess", "Wurfweite gemessen"],
  ]);

  function analytisch() {
    const a = p.alpha * Math.PI / 180, vx = p.v0 * Math.cos(a), vz = p.v0 * Math.sin(a);
    const tw = (vz + Math.sqrt(vz * vz + 2 * g * p.h)) / g;
    return { tw, xw: vx * tw, hmax: p.h + (vz > 0 ? vz * vz / (2 * g) : 0) };
  }

  function schritt(dt) {
    if (fertig) return;
    const h = 1 / 2000;
    let n = Math.round(dt / h);
    while (n-- > 0) {
      const neu = rk4(f, t, y, h);
      if (neu[1] < 0) {
        // Aufprall: linear auf z = 0 interpolieren
        const s = y[1] / (y[1] - neu[1]);
        y = y.map((w, i) => w + s * (neu[i] - w)); t += s * h; fertig = true;
        spur.push([y[0], 0]);
        schleife.stop();
        break;
      }
      y = neu; t += h;
    }
    if (!fertig) spur.push([y[0], y[1]]);
  }

  function zeichnen() {
    const an0 = analytisch();
    anz.t(fmt(t, 2) + " s");
    anz.xw(fmt(an0.xw, 2) + " m");
    anz.hmax(fmt(an0.hmax, 2) + " m");
    anz.tw(fmt(an0.tw, 2) + " s");
    anz.mess(fertig ? fmt(y[0], 2) + " m" : "…");

    lw.leeren();
    const c = lw.ctx;
    const xmax = Math.max(20, 1.1 * an0.xw, ...alte.map((s) => s[s.length - 1][0] * 1.05));
    const zmax = Math.max(10, 1.15 * an0.hmax, ...alte.flatMap((s) => s.map((q) => q[1] * 1.1)));
    const an = new Ansicht(lw, { xmin: -2, xmax, ymin: -1, ymax: zmax, rand: 26, gleich: true });
    // Gitter
    c.strokeStyle = C.gitter; c.lineWidth = 1;
    const sx = schritte(0, xmax, 8), sz = schritte(0, zmax, 5);
    c.beginPath();
    for (const x of sx) { c.moveTo(an.X(x), an.Y(0)); c.lineTo(an.X(x), an.Y(zmax)); }
    for (const z of sz) { c.moveTo(an.X(-2), an.Y(z)); c.lineTo(an.X(xmax), an.Y(z)); }
    c.stroke();
    c.font = "11px system-ui"; c.fillStyle = C.text_2; c.textAlign = "center"; c.textBaseline = "top";
    for (const x of sx) c.fillText(fmt(x, 0), an.X(x), an.Y(0) + 4);
    c.textAlign = "right"; c.textBaseline = "middle";
    for (const z of sz) if (z > 0) c.fillText(fmt(z, 0), an.X(-2) - 3, an.Y(z));
    beschriftung(c, "x / m", an.X(xmax), an.Y(0) + 18, C.text, { ausrichtung: "right", schrift: "italic 12px system-ui" });
    // Boden und Turm
    c.strokeStyle = C.hilf; c.lineWidth = 2; c.beginPath(); c.moveTo(an.X(-2), an.Y(0)); c.lineTo(an.X(xmax), an.Y(0)); c.stroke();
    if (p.h > 0) { c.fillStyle = C.koerper; c.fillRect(an.X(-1.2), an.Y(p.h), an.X(0) - an.X(-1.2), an.Y(0) - an.Y(p.h)); }
    // frühere Würfe
    c.lineWidth = 1.4; c.strokeStyle = C.hilf; c.globalAlpha = 0.5;
    for (const s of alte) { c.beginPath(); s.forEach((q, i) => (i ? c.lineTo(an.X(q[0]), an.Y(q[1])) : c.moveTo(an.X(q[0]), an.Y(q[1])))); c.stroke(); }
    c.globalAlpha = 1;
    // Parabel ohne Reibung als Vergleich, falls Reibung aktiv
    if (p.reibung) {
      const a = p.alpha * Math.PI / 180, vx = p.v0 * Math.cos(a), vz = p.v0 * Math.sin(a);
      c.setLineDash([5, 5]); c.strokeStyle = C.ort; c.globalAlpha = 0.45; c.beginPath();
      for (let i = 0; i <= 100; i++) { const tt = an0.tw * i / 100; const X = an.X(vx * tt), Y = an.Y(p.h + vz * tt - g * tt * tt / 2); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }
      c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    }
    c.strokeStyle = C.ort; c.lineWidth = 2.2; c.beginPath();
    spur.forEach((q, i) => (i ? c.lineTo(an.X(q[0]), an.Y(q[1])) : c.moveTo(an.X(q[0]), an.Y(q[1]))));
    c.stroke();
    // Vektoren am Körper
    const P = [an.X(y[0]), an.Y(y[1])];
    const s = Math.min(0.25 * an.sx, 90 / p.v0); // px pro m/s, Startpfeil höchstens 90 px
    c.globalAlpha = 0.55;
    pfeil(c, P[0], P[1], P[0] + y[2] * s, P[1], C.v, 1.6, 7);
    pfeil(c, P[0], P[1], P[0], P[1] - y[3] * s, C.v, 1.6, 7);
    c.globalAlpha = 1;
    pfeil(c, P[0], P[1], P[0] + y[2] * s, P[1] - y[3] * s, C.v, 2.4);
    const acc = f(t, y);
    pfeil(c, P[0], P[1], P[0] + acc[2] * 4.5, P[1] - acc[3] * 4.5, C.a, 2.4); // 4.5 px pro m/s²
    kreis(c, P[0], P[1], 6, C.ort, null);
  }

  lw.beiGroesse = zeichnen;
  reset(false);
}
