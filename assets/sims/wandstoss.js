// Druck aus Wandstössen: N Teilchen (Masse m = 1) in einem Würfel der Kantenlänge l = 1,
// keine Stösse untereinander. Gezeigt ist die Projektion auf die xy-Ebene; v_z zählt für ⟨v²⟩. Kraft auf die rechte Wand: Folge von Kraftstössen 2 m |v_x|.
// Zeitmittel: F = (N m / l) ⟨v_x²⟩.
import { C, el, fmt, geruest, legende, Leinwand, Diagramm, Schleife, kreis, pfeil } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Druck als mittlerer Impulsübertrag",
    hinweis: "Teilchen ohne gegenseitige Stösse; m = 1, l = 1 (Simulationseinheiten)",
  });
  const p = { N: 5, v: 1, nurX: false };
  let x, y, vx, vy, vz, t, impuls, stoesse, blitz;
  const zeile = el("div", { class: "zweispaltig" }); buehne.append(zeile);
  const li = el("div"), re = el("div"); zeile.append(li, re);
  const lwK = new Leinwand(li, { verhaeltnis: 0.85, minHoehe: 250, maxHoehe: 360 });
  const lwD = new Leinwand(re, { verhaeltnis: 0.85, minHoehe: 250, maxHoehe: 360 });
  legende(buehne, [[C.F, "Kraftstösse auf die rechte Wand (Höhe ∝ 2m|v<sub>x</sub>|)"], [C.ort, "zeitlich gemittelte Kraft (gemessen)"], [C.energie, "Vorhersage F = (Nm/l)⟨v<sub>x</sub>²⟩"]]);
  steuer.regler({ label: "Teilchenzahl N", min: 1, max: 200, step: 1, wert: p.N, onInput: (v) => { p.N = v; reset(); } });
  steuer.regler({ label: "Geschwindigkeitsskala", min: 0.3, max: 2, step: 0.1, wert: p.v, onInput: (v) => { p.v = v; reset(); } });
  steuer.schalter({ label: "nur Bewegung in x-Richtung", wert: false, onChange: (v) => { p.nurX = v; reset(); } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([["vx2", "⟨v<sub>x</sub>²⟩"], ["v2", "⟨v²⟩/3"], ["th", "Vorhersage (Nm/l)⟨v<sub>x</sub>²⟩"], ["F", "gemessen Σ 2m|v<sub>x</sub>| / t"], ["n", "Stösse auf die Wand"]]);

  function gauss() { let u = 0; while (u === 0) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); }
  function reset() {
    x = []; y = []; vx = []; vy = []; vz = [];
    for (let i = 0; i < p.N; i++) {
      x.push(Math.random()); y.push(Math.random());
      vx.push(p.v * gauss()); vy.push(p.nurX ? 0 : p.v * gauss()); vz.push(p.nurX ? 0 : p.v * gauss());
    }
    t = 0; impuls = 0; stoesse = []; blitz = new Map();
    schleife.start(); zeichnen();
  }
  function schritt(dt) {
    const h = dt * 0.5;
    t += h;
    for (let i = 0; i < p.N; i++) {
      x[i] += vx[i] * h; y[i] += vy[i] * h;
      if (x[i] > 1) { x[i] = 2 - x[i]; impuls += 2 * Math.abs(vx[i]); stoesse.push([t, 2 * Math.abs(vx[i])]); vx[i] = -vx[i]; blitz.set(i, 0.25); }
      if (x[i] < 0) { x[i] = -x[i]; vx[i] = -vx[i]; }
      if (y[i] > 1) { y[i] = 2 - y[i]; vy[i] = -vy[i]; }
      if (y[i] < 0) { y[i] = -y[i]; vy[i] = -vy[i]; }
    }
    for (const [k, w] of blitz) { if (w - dt <= 0) blitz.delete(k); else blitz.set(k, w - dt); }
    if (stoesse.length > 4000) stoesse.splice(0, 1000);
  }
  function zeichnen() {
    let sx2 = 0, sv2 = 0;
    for (let i = 0; i < p.N; i++) { sx2 += vx[i] ** 2; sv2 += vx[i] ** 2 + vy[i] ** 2 + vz[i] ** 2; }
    const vx2 = sx2 / p.N, Fth = p.N * vx2;
    const Fmess = t > 0 ? impuls / t : 0;
    { const lw = lwK, c = lw.ctx; lw.leeren();
      const s = Math.min(lw.w - 50, lw.h - 30), x0 = (lw.w - s) / 2, y0 = (lw.h - s) / 2;
      c.fillStyle = C.flaeche; c.fillRect(x0, y0, s, s);
      c.strokeStyle = C.text_2; c.lineWidth = 2; c.strokeRect(x0, y0, s, s);
      c.strokeStyle = C.F; c.lineWidth = 4; c.beginPath(); c.moveTo(x0 + s, y0); c.lineTo(x0 + s, y0 + s); c.stroke();
      const r = p.N > 60 ? 2.5 : 4;
      for (let i = 0; i < p.N; i++) {
        const X = x0 + x[i] * s, Y = y0 + (1 - y[i]) * s;
        kreis(c, X, Y, blitz.has(i) ? r + 2 : r, blitz.has(i) ? C.F : C.ort);
        if (p.N <= 10) pfeil(c, X, Y, X + vx[i] * 18, Y - vy[i] * 18, C.v, 1.6, 6);
      }
    }
    { const lw = lwD, c = lw.ctx; lw.leeren();
      const fen = 6, t0 = Math.max(0, t - fen);
      const ymax = Math.max(4 * p.v * 2, Fth * 1.6, 1);
      const d = new Diagramm(lw, { xmin: t0, xmax: t0 + fen, ymin: 0, ymax, xlabel: "t", ylabel: "F", rand: [16, 14, 40, 46] });
      d.achsen();
      c.strokeStyle = C.F; c.lineWidth = 2;
      for (const [ts, j] of stoesse) if (ts >= t0) { c.beginPath(); c.moveTo(d.X(ts), d.y0); c.lineTo(d.X(ts), d.Y(Math.min(ymax * 0.95, j * ymax * 0.3 / (2 * p.v)))); c.stroke(); }
      c.save(); c.setLineDash([6, 4]); c.strokeStyle = C.energie; c.lineWidth = 2; c.beginPath(); c.moveTo(d.x0, d.Y(Fth)); c.lineTo(d.x1, d.Y(Fth)); c.stroke(); c.restore();
      if (t > 0.3) { c.strokeStyle = C.ort; c.lineWidth = 2.4; c.beginPath(); c.moveTo(d.x0, d.Y(Fmess)); c.lineTo(d.x1, d.Y(Fmess)); c.stroke(); }
    }
    anz.vx2(fmt(vx2, 3)); anz.v2(p.nurX ? "–" : fmt(sv2 / p.N / 3, 3)); anz.th(fmt(Fth, 3)); anz.F(t > 0.3 ? fmt(Fmess, 3) : "misst …"); anz.n(String(stoesse.length));
  }
  lwK.beiGroesse = lwD.beiGroesse = zeichnen;
  reset();
}
