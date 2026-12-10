// Kräftefreie Bewegung über einer rotierenden Scheibe, betrachtet aus dem Inertialsystem S
// und aus dem mitrotierenden System S'. In S' gilt  m a' = −2m ω⃗×v⃗' − m ω⃗×(ω⃗×r⃗').
import { C, el, fmt, geruest, legende, Leinwand, Ansicht, Schleife, rk4, pfeil, kreis, beschriftung } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Rotierendes Bezugssystem",
    hinweis: "reibungsfreier Körper über einer Scheibe (Radius 5 m)",
  });

  const R = 5;
  const p = { w: 0.6, v0: 3, start: "mitte", richtung: 0 };
  const reihe = el("div", { class: "zweispaltig" });
  const links = el("div"), rechts = el("div");
  reihe.append(links, rechts);
  buehne.append(reihe);
  const lwI = new Leinwand(links, { verhaeltnis: 1, maxHoehe: 400 });
  const lwR = new Leinwand(rechts, { verhaeltnis: 1, maxHoehe: 400 });
  legende(buehne, [[C.ort, "Bahn"], [C.v, "Geschwindigkeit"], [C.F, "Corioliskraft −2m<b>ω</b>×<b>v</b>′"], [C.a, "Zentrifugalkraft mω²<b>r</b>′"], [C.dreh, "Drehsinn <b>ω</b>"]]);

  let t, sI, sR, spurI, spurR;
  // Bewegungsgleichung in S' (Ebene, ω⃗ = ω e_z):  a' = −2ω e_z×v' + ω² r'
  const fR = (_t, [x, y, vx, vy]) => [vx, vy, 2 * p.w * vy + p.w * p.w * x, -2 * p.w * vx + p.w * p.w * y];

  function anfang() {
    const phi = p.richtung * Math.PI / 180;
    const r0 = p.start === "mitte" ? [0, 0] : [-R, 0];
    // Startgeschwindigkeit relativ zur Scheibe (in S'), Richtung bezogen auf +x
    const vR = [p.v0 * Math.cos(phi), p.v0 * Math.sin(phi)];
    // in S kommt die Führungsgeschwindigkeit ω⃗×r⃗ hinzu
    const vI = [vR[0] - p.w * r0[1], vR[1] + p.w * r0[0]];
    return { r0, vR, vI };
  }

  function reset() {
    const { r0, vR, vI } = anfang();
    t = 0; sI = [...r0, ...vI]; sR = [...r0, ...vR];
    spurI = [r0.slice()]; spurR = [r0.slice()];
    schleife.start();
    zeichnen();
  }

  steuer.regler({ label: "Winkelgeschwindigkeit ω", min: -1.5, max: 1.5, step: 0.05, wert: p.w, einheit: "s⁻¹", onInput: (v) => { p.w = v; reset(); } });
  steuer.regler({ label: "Startgeschwindigkeit relativ zur Scheibe", min: 0.5, max: 8, step: 0.1, wert: p.v0, einheit: "m/s", onInput: (v) => { p.v0 = v; reset(); } });
  steuer.regler({ label: "Startrichtung", min: -90, max: 90, step: 1, wert: p.richtung, einheit: "°", onInput: (v) => { p.richtung = v; reset(); } });
  steuer.auswahl({ label: "Startpunkt", wert: p.start, optionen: [["mitte", "Scheibenmitte"], ["rand", "Scheibenrand (links)"]], onChange: (v) => { p.start = v; reset(); } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([
    ["t", "Zeit t"],
    ["vI", "|<b>v</b>| in S"],
    ["vR", "|<b>v</b>′| in S′"],
    ["kontr", "Abweichung S′ ↔ transformiert"],
  ]);

  function schritt(dt) {
    const h = 1 / 1000;
    let n = Math.round(dt / h);
    while (n-- > 0) {
      sI = [sI[0] + sI[2] * h, sI[1] + sI[3] * h, sI[2], sI[3]]; // kräftefrei: geradlinig
      sR = rk4(fR, t, sR, h); // numerisch in S'
      t += h;
    }
    spurI.push([sI[0], sI[1]]); spurR.push([sR[0], sR[1]]);
    if (Math.hypot(sI[0], sI[1]) > R * 1.02 && t > 0.2 || t > 30) schleife.stop();
  }

  // S → S': Drehung um −ωt
  const nachR = ([x, y], tt) => {
    const c = Math.cos(-p.w * tt), s = Math.sin(-p.w * tt);
    return [c * x - s * y, s * x + c * y];
  };

  function scheibe(c, an, winkel) {
    kreis(c, an.X(0), an.Y(0), R * an.sx, C.gitter, C.hilf, 1.5);
    c.strokeStyle = C.linie; c.lineWidth = 1;
    for (let k = 0; k < 6; k++) {
      const a = winkel + k * Math.PI / 3;
      c.beginPath(); c.moveTo(an.X(0), an.Y(0)); c.lineTo(an.X(R * Math.cos(a)), an.Y(R * Math.sin(a))); c.stroke();
    }
    // Markierung, die mit der Scheibe dreht
    kreis(c, an.X(0.85 * R * Math.cos(winkel)), an.Y(0.85 * R * Math.sin(winkel)), 5, C.dreh, null);
  }

  function drehpfeil(c, an) {
    if (Math.abs(p.w) < 1e-3) return;
    const r = (R + 0.45) * an.sx, x = an.X(0), y = an.Y(0);
    const a0 = -0.35, a1 = 0.35, ccw = p.w > 0;
    c.strokeStyle = C.dreh; c.lineWidth = 2;
    c.beginPath(); c.arc(x, y, r, -a1 - Math.PI / 4, -a0 - Math.PI / 4); c.stroke();
    const e = ccw ? -a1 - Math.PI / 4 : -a0 - Math.PI / 4;
    const ex = x + r * Math.cos(e), ey = y + r * Math.sin(e);
    const tx = (ccw ? 1 : -1) * Math.sin(e), ty = -(ccw ? 1 : -1) * Math.cos(e);
    pfeil(c, ex - tx * 6, ey - ty * 6, ex + tx * 2, ey + ty * 2, C.dreh, 2, 8);
  }

  function spurZeichnen(c, an, spur) {
    c.strokeStyle = C.ort; c.lineWidth = 2; c.beginPath();
    spur.forEach((q, i) => (i ? c.lineTo(an.X(q[0]), an.Y(q[1])) : c.moveTo(an.X(q[0]), an.Y(q[1]))));
    c.stroke();
  }

  function zeichnen() {
    const vIb = Math.hypot(sI[2], sI[3]), vRb = Math.hypot(sR[2], sR[3]);
    anz.t(fmt(t, 2) + " s");
    anz.vI(fmt(vIb, 2) + " m/s");
    anz.vR(fmt(vRb, 2) + " m/s");
    const tr = nachR([sI[0], sI[1]], t);
    anz.kontr(fmt(Math.hypot(tr[0] - sR[0], tr[1] - sR[1]), 1) + " m");

    const B = { xmin: -R - 0.8, xmax: R + 0.8, ymin: -R - 0.8, ymax: R + 0.8, rand: 6 };
    // Inertialsystem
    {
      const lw = lwI, c = lw.ctx; lw.leeren();
      const an = new Ansicht(lw, B);
      scheibe(c, an, p.w * t);
      drehpfeil(c, an);
      spurZeichnen(c, an, spurI);
      const P = [an.X(sI[0]), an.Y(sI[1])];
      pfeil(c, P[0], P[1], P[0] + sI[2] * 12, P[1] - sI[3] * 12, C.v, 2.2);
      kreis(c, P[0], P[1], 5.5, C.ort, null);
      beschriftung(c, "Inertialsystem S", 8, 12, C.text, { schrift: "600 13px system-ui" });
      beschriftung(c, "keine Kraft: gerade Bahn", 8, 30, C.text_2, { schrift: "12px system-ui" });
    }
    // mitrotierendes System
    {
      const lw = lwR, c = lw.ctx; lw.leeren();
      const an = new Ansicht(lw, B);
      scheibe(c, an, 0);
      spurZeichnen(c, an, spurR);
      const [x, y, vx, vy] = sR;
      const P = [an.X(x), an.Y(y)];
      const fC = [2 * p.w * vy, -2 * p.w * vx], fZ = [p.w * p.w * x, p.w * p.w * y]; // pro Masse
      pfeil(c, P[0], P[1], P[0] + vx * 12, P[1] - vy * 12, C.v, 2.2);
      pfeil(c, P[0], P[1], P[0] + fC[0] * 14, P[1] - fC[1] * 14, C.F, 2.2);
      pfeil(c, P[0], P[1], P[0] + fZ[0] * 14, P[1] - fZ[1] * 14, C.a, 2.2);
      kreis(c, P[0], P[1], 5.5, C.ort, null);
      beschriftung(c, "mitrotierendes System S′", 8, 12, C.text, { schrift: "600 13px system-ui" });
      beschriftung(c, "Coriolis- und Zentrifugalkraft", 8, 30, C.text_2, { schrift: "12px system-ui" });
    }
  }

  lwI.beiGroesse = lwR.beiGroesse = zeichnen;
  reset();
}
