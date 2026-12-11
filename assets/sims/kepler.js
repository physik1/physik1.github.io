// Keplerproblem (reduzierte Bewegung um ein festes Zentrum):  r'' = −GM r / r³
// Einheiten: AE, Jahr;  GM = 4π² AE³/a².  Integration: Leapfrog (symplektisch), adaptive Schrittweite.
import { C, el, fmt, geruest, legende, Leinwand, Ansicht, Diagramm, Schleife, pfeil, kreis, beschriftung } from "../sim.js";

const GM = 4 * Math.PI * Math.PI;
const AE_PRO_JAHR = 4.7404; // km/s

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Keplerbahnen",
    hinweis: "Massenpunkt im Gravitationsfeld der Sonne (M ≫ m)",
  });

  const p = { r0: 1, faktor: 1.15, winkel: 90, tempo: 0.25, flaeche: true };
  const reihe = el("div", { class: "zweispaltig" });
  const links = el("div"), rechts = el("div");
  reihe.append(links, rechts);
  buehne.append(reihe);
  const lwB = new Leinwand(links, { verhaeltnis: 1, maxHoehe: 440 });
  const lwU = new Leinwand(rechts, { verhaeltnis: 1, maxHoehe: 440 });
  legende(buehne, [[C.ort, "Bahn"], [C.v, "Geschwindigkeit"], [C.F, "Gravitationskraft"],
    [C.dreh, "überstrichene Flächen in gleichen Zeiten"], [C.energie, "effektives Potential"]]);

  let t, pos, vel, spur, sektoren, sektorStart, umlauf, letzterWinkel, winkelSumme;

  function reset() {
    const vk = Math.sqrt(GM / p.r0) * p.faktor;
    const a = p.winkel * Math.PI / 180; // Winkel zwischen Ortsvektor und Geschwindigkeit
    pos = [p.r0, 0];
    vel = [vk * Math.cos(a), vk * Math.sin(a)];
    t = 0; spur = [pos.slice()];
    sektoren = []; sektorStart = { t: 0, punkte: [pos.slice()] };
    umlauf = null; letzterWinkel = 0; winkelSumme = 0;
    schleife.start();
    zeichnen();
  }

  steuer.regler({ label: "Startabstand r<sub>0</sub>", min: 0.4, max: 2, step: 0.05, wert: p.r0, einheit: "AE",
    onInput: (v) => { p.r0 = v; reset(); } });
  steuer.regler({ label: "Startgeschwindigkeit v<sub>0</sub>/v<sub>Kreis</sub>", min: 0.3, max: 1.6, step: 0.01, wert: p.faktor,
    onInput: (v) => { p.faktor = v; reset(); } });
  steuer.regler({ label: "Winkel zwischen <b>r</b><sub>0</sub> und <b>v</b><sub>0</sub>", min: 30, max: 150, step: 1, wert: p.winkel, einheit: "°",
    onInput: (v) => { p.winkel = v; reset(); } });
  steuer.auswahl({ label: "Zeitraffer", wert: "0.25", optionen: [["0.1", "0.1 Jahr/s"], ["0.25", "0.25 Jahr/s"], ["0.5", "0.5 Jahr/s"], ["1", "1 Jahr/s"]],
    onChange: (v) => { p.tempo = +v; } });
  steuer.schalter({ label: "Flächensatz anzeigen", wert: true, onChange: (v) => { p.flaeche = v; } });
  const schleife = new Schleife(root, schritt, zeichnen, { tempo: 1, eigenesTempo: true });
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([
    ["v0", "v<sub>0</sub>"],
    ["E", "E/m"],
    ["L", "L/m"],
    ["eps", "Exzentrizität ε"],
    ["bahn", "Bahnform"],
    ["a", "grosse Halbachse a"],
    ["T", "T = a<sup>3/2</sup> | gemessen"],
  ]);

  const SEKTOR_DT = 0.05; // Jahr

  function beschl([x, y]) {
    const r = Math.hypot(x, y), k = -GM / (r * r * r);
    return [k * x, k * y];
  }

  function schritt(dt) {
    let rest = dt * p.tempo;
    while (rest > 0) {
      const r = Math.hypot(pos[0], pos[1]);
      if (r < 0.03 || r > 60) { schleife.stop(); break; }
      const h = Math.min(rest, 0.0015 * Math.pow(r, 1.5));
      // Kick-Drift-Kick
      let a = beschl(pos);
      vel[0] += a[0] * h / 2; vel[1] += a[1] * h / 2;
      pos[0] += vel[0] * h; pos[1] += vel[1] * h;
      a = beschl(pos);
      vel[0] += a[0] * h / 2; vel[1] += a[1] * h / 2;
      t += h; rest -= h;
      // Umlaufzeit messen (Polarwinkel überstreicht 2π)
      const w = Math.atan2(pos[1], pos[0]);
      let dw = w - letzterWinkel;
      if (dw > Math.PI) dw -= 2 * Math.PI; if (dw < -Math.PI) dw += 2 * Math.PI;
      winkelSumme += dw; letzterWinkel = w;
      if (umlauf == null && Math.abs(winkelSumme) >= 2 * Math.PI) umlauf = t;
      sektorStart.punkte.push(pos.slice());
      if (t - sektorStart.t >= SEKTOR_DT) {
        sektoren.push(sektorStart.punkte);
        if (sektoren.length > 400) sektoren.shift();
        sektorStart = { t, punkte: [pos.slice()] };
      }
    }
    spur.push(pos.slice());
    if (spur.length > 4000) spur.shift();
  }

  function groessen() {
    const r = Math.hypot(...pos), v2 = vel[0] ** 2 + vel[1] ** 2;
    const E = v2 / 2 - GM / r;
    const L = pos[0] * vel[1] - pos[1] * vel[0];
    const eps = Math.sqrt(Math.max(0, 1 + 2 * E * L * L / (GM * GM)));
    return { r, E, L, eps, a: -GM / (2 * E), halb: L * L / GM };
  }

  function zeichnen() {
    // Die Erhaltungsgrössen aus den Anfangswerten (zeigt auch die Güte der Integration)
    const g = groessen();
    const v0 = Math.sqrt(GM / p.r0) * p.faktor;
    anz.v0(`${fmt(v0, 2)} AE/a = ${fmt(v0 * AE_PRO_JAHR, 1)} km/s`);
    anz.E(fmt(g.E, 3) + " AE²/a²");
    anz.L(fmt(Math.abs(g.L), 3) + " AE²/a");
    anz.eps(fmt(g.eps, 3));
    anz.bahn(g.E < 0 ? (g.eps < 0.005 ? "Kreis" : "Ellipse") : Math.abs(g.E) < 0.02 ? "≈ Parabel" : "Hyperbel");
    anz.a(g.E < 0 ? fmt(g.a, 3) + " AE" : "– (ungebunden)");
    anz.T(g.E < 0 ? `${fmt(Math.pow(g.a, 1.5), 3)} | ${umlauf ? fmt(umlauf, 3) : "…"} a` : "–");

    // Bahnebene
    {
      const lw = lwB, c = lw.ctx; lw.leeren();
      let R = 1.25 * p.r0;
      if (g.E < 0) R = Math.max(R, 1.1 * g.a * (1 + g.eps));
      else R = Math.max(R, 3.2 * p.r0);
      R = Math.min(R, 12);
      const an = new Ansicht(lw, { xmin: -R, xmax: R, ymin: -R, ymax: R, rand: 12 });
      // Gitter: Kreise im Abstand 1 AE
      c.strokeStyle = C.gitter; c.lineWidth = 1;
      for (let k = 1; k <= R; k++) { c.beginPath(); c.arc(an.X(0), an.Y(0), k * an.sx, 0, 7); c.stroke(); }
      if (p.flaeche) {
        sektoren.forEach((pts, i) => {
          if (i % 2) return;
          c.beginPath(); c.moveTo(an.X(0), an.Y(0));
          for (const q of pts) c.lineTo(an.X(q[0]), an.Y(q[1]));
          c.closePath();
          c.fillStyle = C.dreh; c.globalAlpha = 0.16; c.fill(); c.globalAlpha = 1;
        });
      }
      c.strokeStyle = C.ort; c.lineWidth = 1.8;
      c.beginPath();
      spur.forEach((q, i) => (i ? c.lineTo(an.X(q[0]), an.Y(q[1])) : c.moveTo(an.X(q[0]), an.Y(q[1]))));
      c.stroke();
      kreis(c, an.X(0), an.Y(0), 8, "#f2b632", "#c98a0b", 1.5);
      const P = [an.X(pos[0]), an.Y(pos[1])];
      const s = 0.13 * an.sx; // Pfeillänge pro AE/a
      pfeil(c, P[0], P[1], P[0] + vel[0] * s, P[1] - vel[1] * s, C.v, 2.2);
      // Kraftpfeil: Länge ∝ |F| (am Startpunkt 45 px), auf 130 px begrenzt
      const a = beschl(pos), am = Math.hypot(...a);
      const lp = Math.min(130, 45 * am / (GM / (p.r0 * p.r0)));
      pfeil(c, P[0], P[1], P[0] + a[0] / am * lp, P[1] - a[1] / am * lp, C.F, 2.2);
      kreis(c, P[0], P[1], 5.5, C.ort, null);
      beschriftung(c, `t = ${fmt(t, 2)} a`, 10, 14, C.text_2, { schrift: "12px system-ui" });
      beschriftung(c, "1 AE", an.X(1) + 4, an.Y(0) - 8, C.text_2, { schrift: "11px system-ui" });
    }

    // Effektives Potential pro Masse: U_eff/m = −GM/r + L²/(2 m² r²)
    {
      const lw = lwU; lw.leeren();
      const L2 = g.L * g.L;
      const rmax = Math.min(12, Math.max(3 * p.r0, g.E < 0 ? 1.3 * g.a * (1 + g.eps) : 4 * p.r0));
      const Umin = -GM / (2 * g.halb);
      const ymin = Math.min(1.25 * Umin, g.E - 5);
      const ymax = Math.max(0.6 * -Umin, g.E + 0.4 * -Umin, 5);
      const d = new Diagramm(lw, { xmin: 0, xmax: rmax, ymin, ymax, xlabel: "r / AE", ylabel: "U_{eff}/m,  E/m  /  AE² a⁻²" });
      d.achsen();
      d.funktion((r) => -GM / r, C.linie, 1.4, 300, [4, 4]);
      d.funktion((r) => L2 / (2 * r * r), C.linie, 1.4, 300, [4, 4]);
      d.funktion((r) => -GM / r + L2 / (2 * r * r), C.energie, 2.2, 500);
      // Energielinie, nur im erlaubten Bereich durchgezogen
      d.funktion((r) => (g.E >= -GM / r + L2 / (2 * r * r) ? g.E : NaN), C.F, 2, 500);
      d.funktion(() => g.E, C.F, 1, 2, [3, 4]);
      d.punkt(g.r, g.E, C.ort, 5.5);
      const c = lw.ctx;
      c.strokeStyle = C.ort; c.setLineDash([2, 3]);
      c.beginPath(); c.moveTo(d.X(g.r), d.Y(g.E)); c.lineTo(d.X(g.r), d.Y(-GM / g.r + L2 / (2 * g.r * g.r))); c.stroke();
      c.setLineDash([]);
      beschriftung(c, "E/m", d.x1 - 4, d.Y(g.E) - 9, C.F, { ausrichtung: "right", schrift: "12px system-ui" });
    }
  }

  lwB.beiGroesse = lwU.beiGroesse = zeichnen;
  reset();
}
