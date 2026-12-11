// Kippen eines Quaders um eine Kante: Stabilität über die Höhe des Schwerpunkts.
// Drehung um die Kante: I_K θ'' = −m g s sin(θ − θ_k) mit s = ½√(b²+h²), θ_k = arctan(b/h).
import { C, fmt, geruest, legende, Leinwand, Ansicht, Diagramm, Schleife, kreis, pfeil, formelText } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Stabilität und Kippen",
    hinweis: "Quader, um die rechte untere Kante gekippt; g = 9.81 m/s²",
  });
  const g = 9.81;
  const p = { b: 0.5, h: 1.0, theta0: 15 };
  let th = 0, w = 0, frei = false;
  const zeile = document.createElement("div"); zeile.className = "zweispaltig"; buehne.append(zeile);
  const li = document.createElement("div"), re = document.createElement("div"); zeile.append(li, re);
  const lwK = new Leinwand(li, { verhaeltnis: 0.9, minHoehe: 260, maxHoehe: 360 });
  const lwU = new Leinwand(re, { verhaeltnis: 0.9, minHoehe: 260, maxHoehe: 360 });
  legende(buehne, [[C.F, "Gewichtskraft im Schwerpunkt"], [C.energie, "potentielle Energie U(θ) = mg z<sub>S</sub>"], [C.text_3, "Lot durch die Kante"]]);
  const geo = () => ({ s: 0.5 * Math.hypot(p.b, p.h), tk: Math.atan(p.b / p.h) });
  function setzen() { th = p.theta0 * Math.PI / 180; w = 0; frei = false; }
  steuer.regler({ label: "Breite b", min: 0.2, max: 1.0, step: 0.05, wert: p.b, einheit: "m", onInput: (v) => { p.b = v; setzen(); zeichnen(); } });
  steuer.regler({ label: "Höhe h", min: 0.3, max: 1.4, step: 0.05, wert: p.h, einheit: "m", onInput: (v) => { p.h = v; setzen(); zeichnen(); } });
  steuer.regler({ label: "Kippwinkel θ beim Loslassen", min: 0, max: 70, step: 0.5, wert: p.theta0, einheit: "°", stellen: 1, onInput: (v) => { p.theta0 = v; setzen(); zeichnen(); } });
  steuer.knoepfe([{ text: "Loslassen", primaer: true, onClick: () => { setzen(); frei = true; } }, { text: "Zurücksetzen", onClick: () => { setzen(); zeichnen(); } }]);
  const anz = steuer.anzeige([["tk", "Kippwinkel θ<sub>k</sub> = arctan(b/h)"], ["th", "θ"], ["z", "Ergebnis"]]);
  const schleife = new Schleife(root, schritt, zeichnen);

  function schritt(dt) {
    if (!frei) return;
    const { s, tk } = geo(), IK = (p.b * p.b + p.h * p.h) / 3; // pro Masse
    const n = 20, h = dt / n;
    for (let i = 0; i < n; i++) {
      const al = (g * s * Math.sin(th - tk)) / IK;
      w += al * h; th += w * h;
      if (th <= 0) { th = 0; w = -w * 0.3; if (Math.abs(w) < 0.05) { w = 0; frei = false; } }
      if (th >= Math.PI / 2) { th = Math.PI / 2; w = 0; frei = false; }
    }
  }
  function zeichnen() {
    const { s, tk } = geo();
    { const lw = lwK, c = lw.ctx; lw.leeren();
      const A = new Ansicht(lw, { xmin: -1.2, xmax: 1.6, ymin: -0.1, ymax: 1.6, rand: 10 });
      c.strokeStyle = C.linie_2; c.beginPath(); c.moveTo(0, A.Y(0)); c.lineTo(lw.w, A.Y(0)); c.stroke();
      // Kante K im Ursprung; Quader nach links, um K um θ im Uhrzeigersinn gekippt (nach rechts)
      const rot = ([x, y]) => [x * Math.cos(th) + y * Math.sin(th), -x * Math.sin(th) + y * Math.cos(th)];
      const ecken = [[0, 0], [-p.b, 0], [-p.b, p.h], [0, p.h]].map(rot);
      c.fillStyle = C.koerper; c.strokeStyle = C.koerper_rand; c.lineWidth = 1.6;
      c.beginPath(); ecken.forEach(([x, y], i) => (i ? c.lineTo(A.X(x), A.Y(y)) : c.moveTo(A.X(x), A.Y(y)))); c.closePath(); c.fill(); c.stroke();
      const [sx, sy] = rot([-p.b / 2, p.h / 2]);
      c.save(); c.setLineDash([4, 4]); c.strokeStyle = C.text_3; c.beginPath(); c.moveTo(A.X(0), A.Y(0)); c.lineTo(A.X(0), A.Y(1.55)); c.stroke(); c.restore();
      kreis(c, A.X(sx), A.Y(sy), 4, C.text);
      pfeil(c, A.X(sx), A.Y(sy), A.X(sx), A.Y(sy) + 46, C.F, 2.2);
      formelText(c, "S", A.X(sx) - 16, A.Y(sy) - 8, { farbe: C.text, groesse: 13 });
      kreis(c, A.X(0), A.Y(0), 3.5, C.dreh);
      formelText(c, sx < 0 ? "S links der Kante: Drehmoment richtet auf" : sx > 0 ? "S rechts der Kante: Drehmoment kippt" : "S über der Kante: labil", 10, 16, { farbe: C.text_2, groesse: 12 });
    }
    { const lw = lwU; lw.leeren();
      const d = new Diagramm(lw, { xmin: 0, xmax: 90, ymin: 0, ymax: 0.9, xlabel: "θ / °", ylabel: "z_S / m", rand: [16, 14, 40, 46] });
      d.achsen({ xticks: [0, 30, 60, 90] });
      const zS = (deg) => s * Math.cos(deg * Math.PI / 180 - tk);
      d.funktion(zS, C.energie, 2.2);
      const tkd = tk * 180 / Math.PI;
      lw.ctx.save(); lw.ctx.setLineDash([3, 4]); lw.ctx.strokeStyle = C.text_3; lw.ctx.beginPath(); lw.ctx.moveTo(d.X(tkd), d.y0); lw.ctx.lineTo(d.X(tkd), d.Y(s)); lw.ctx.stroke(); lw.ctx.restore();
      formelText(lw.ctx, "θ_k", d.X(tkd) + 5, d.y0 - 12, { farbe: C.text_2, groesse: 12 });
      d.punkt(th * 180 / Math.PI, zS(th * 180 / Math.PI), C.text, 5);
    }
    const tkd = tk * 180 / Math.PI;
    anz.tk(fmt(tkd, 1) + "°"); anz.th(fmt(th * 180 / Math.PI, 1) + "°");
    anz.z(th >= Math.PI / 2 - 1e-6 ? "gekippt" : th === 0 && !frei ? "steht" : p.theta0 < tkd ? "fällt zurück" : "kippt um");
  }
  lwK.beiGroesse = zeichnen; lwU.beiGroesse = zeichnen;
  setzen(); zeichnen();
}
