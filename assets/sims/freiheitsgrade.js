// Gleichverteilungssatz und eingefrorene Freiheitsgrade.
// Beitrag eines Freiheitsgrads mit Anregungstemperatur Θ: Einstein-Funktion E(Θ/T), E → 1 für T ≫ Θ.
// Gase: C_V/R = 3/2 + (Rotation) + (Schwingung); Festkörper (Einstein-Modell): C/R = 3 E(Θ_E/T).
// Rotation stark vereinfacht mit derselben Funktion (qualitativ).
import { C, el, fmt, geruest, legende, Leinwand, Diagramm, Schleife, kreis, pfeil, formelText } from "../sim.js";

const E = (x) => (x > 60 ? 0 : x < 1e-6 ? 1 : (x * x * Math.exp(x)) / (Math.exp(x) - 1) ** 2);
const STOFFE = {
  he: { name: "Helium (einatomig)", art: "gas", trans: 1.5, rot: [], vib: [] },
  h2: { name: "Wasserstoff H₂", art: "gas", trans: 1.5, rot: [[1, 255]], vib: [[1, 6330]] },
  n2: { name: "Stickstoff N₂", art: "gas", trans: 1.5, rot: [[1, 9]], vib: [[1, 3390]] },
  h2o: { name: "Wasserdampf H₂O (nichtlinear)", art: "gas", trans: 1.5, rot: [[1.5, 120]], vib: [[1, 2290], [1, 5160], [1, 5360]] },
  cu: { name: "Kupfer (Festkörper)", art: "fest", theta: 240 },
  c: { name: "Diamant (Festkörper)", art: "fest", theta: 1320 },
};

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Freiheitsgrade und molare Wärmekapazität",
    hinweis: "vereinfachtes Modell; Schwingungen nach Einstein, Rotation qualitativ",
  });
  const p = { stoff: "h2", T: 300 };
  const zeile = el("div", { class: "zweispaltig" }); buehne.append(zeile);
  const li = el("div"), re = el("div"); zeile.append(li, re);
  const lwM = new Leinwand(li, { verhaeltnis: 0.8, minHoehe: 250, maxHoehe: 360 });
  const lwD = new Leinwand(re, { verhaeltnis: 0.8, minHoehe: 250, maxHoehe: 360 });
  legende(buehne, [[C.ort, "Translation"], [C.dreh, "Rotation"], [C.a, "Schwingung"], [C.energie, "C<sub>V,mol</sub>/R"]]);
  steuer.auswahl({ label: "Stoff", wert: p.stoff, optionen: Object.entries(STOFFE).map(([k, s]) => [k, s.name]), onChange: (v) => { p.stoff = v; zeichnen(); } });
  steuer.regler({ label: "Temperatur T", min: Math.log10(10), max: Math.log10(5000), step: 0.01, wert: Math.log10(p.T), anzeige: (v) => fmt(10 ** v, 0) + " K", onInput: (v) => { p.T = 10 ** v; zeichnen(); } });
  const anz = steuer.anzeige([["tr", "Translation"], ["ro", "Rotation"], ["vi", "Schwingung"], ["cv", "C<sub>V,mol</sub>"], ["f", "wirksame Zahl f = 2C<sub>V,mol</sub>/R"], ["k", "κ = C<sub>p</sub>/C<sub>V</sub>"]]);

  function anteile(s, T) {
    if (s.art === "fest") return { tr: 0, ro: 0, vi: 3 * E(s.theta / T) };
    return { tr: s.trans, ro: s.rot.reduce((a, [g, th]) => a + g * E(th / T), 0), vi: s.vib.reduce((a, [g, th]) => a + g * E(th / T), 0) };
  }
  function maxAnteile(s) { return s.art === "fest" ? { tr: 0, ro: 0, vi: 3 } : { tr: 1.5, ro: s.rot.reduce((a, [g]) => a + g, 0), vi: s.vib.reduce((a, [g]) => a + g, 0) }; }
  let zeit = 0;
  const schleife = new Schleife(root, (dt) => { zeit += dt; }, zeichnen);
  schleife.start();

  function zeichnen() {
    const s = STOFFE[p.stoff], a0 = anteile(s, p.T), a = { tr: a0.tr, ro: a0.ro < 5e-4 ? 0 : a0.ro, vi: a0.vi < 5e-4 ? 0 : a0.vi }, m = maxAnteile(s), cv = a.tr + a.ro + a.vi;
    const fr = { ro: m.ro ? a.ro / m.ro : 0, vi: m.vi ? a.vi / m.vi : 0 };
    { const lw = lwM, c = lw.ctx; lw.leeren();
      const cx = lw.w / 2, cy = lw.h * 0.46, r = Math.min(lw.w, lw.h) * 0.07;
      if (s.art === "fest") {
        const d = r * 3.2, amp = 0.35 * r * Math.sqrt(fr.vi);
        for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) {
          const ph = 1.7 * i + 2.3 * j;
          const X = cx + i * d + amp * Math.sin(zeit * 9 + ph), Y = cy + j * d + amp * Math.cos(zeit * 7.3 + 2 * ph);
          c.strokeStyle = C.linie_2; c.lineWidth = 1;
          if (i < 2) { c.beginPath(); c.moveTo(X, Y); c.lineTo(cx + (i + 1) * d, cy + j * d); c.stroke(); }
          if (j < 1) { c.beginPath(); c.moveTo(X, Y); c.lineTo(cx + i * d, cy + (j + 1) * d); c.stroke(); }
          kreis(c, X, Y, r * 0.7, C.koerper, C.koerper_rand, 1.4);
        }
        formelText(c, "jedes Atom: 3 Richtungen × (kinetisch + potentiell)", cx, lw.h - 22, { ausrichtung: "center", farbe: C.text_2, groesse: 12 });
      } else {
        const jit = 6 * Math.sin(zeit * 3), jy = 4 * Math.cos(zeit * 2.3);
        const phi = zeit * 2.5 * fr.ro, aus = 0.25 * r * fr.vi * Math.sin(zeit * 14);
        const X = cx + jit, Y = cy + jy;
        if (p.stoff === "he") kreis(c, X, Y, r, C.koerper, C.koerper_rand, 1.6);
        else if (p.stoff === "h2o") {
          const pts = [[0, 0], [-1, 0.8], [1, 0.8]].map(([u, v], k) => { const dd = k ? 2.2 * r + aus : 0; const ux = u * dd / 1.28, vy = v * dd / 1.28; return [X + ux * Math.cos(phi) - vy * Math.sin(phi), Y + ux * Math.sin(phi) + vy * Math.cos(phi)]; });
          c.strokeStyle = C.koerper_rand; c.lineWidth = 3; pts.slice(1).forEach((q) => { c.beginPath(); c.moveTo(...pts[0]); c.lineTo(...q); c.stroke(); });
          kreis(c, ...pts[0], r, C.koerper, C.koerper_rand, 1.6); pts.slice(1).forEach((q) => kreis(c, ...q, r * 0.65, C.koerper, C.koerper_rand, 1.4));
        } else {
          const dd = 1.5 * r + aus, ux = Math.cos(phi) * dd, uy = Math.sin(phi) * dd;
          c.strokeStyle = C.koerper_rand; c.lineWidth = 3; c.beginPath(); c.moveTo(X - ux, Y - uy); c.lineTo(X + ux, Y + uy); c.stroke();
          kreis(c, X - ux, Y - uy, r * 0.85, C.koerper, C.koerper_rand, 1.6); kreis(c, X + ux, Y + uy, r * 0.85, C.koerper, C.koerper_rand, 1.6);
        }
        // Symbole der Freiheitsgrade
        const zeilen = [["Translation", C.ort, 1, `3 × ½k_BT`], ["Rotation", C.dreh, fr.ro, m.ro ? `${fmt(2 * m.ro, 0)} × ½k_BT` : "keine"], ["Schwingung", C.a, fr.vi, m.vi ? `${fmt(2 * m.vi, 0)} × ½k_BT` : "keine"]];
        zeilen.forEach(([t, f, w, z], i) => {
          const y = lw.h - 70 + i * 22;
          c.fillStyle = C.linie; c.fillRect(20, y - 4, 110, 8);
          c.fillStyle = f; c.globalAlpha = 0.9; c.fillRect(20, y - 4, 110 * w, 8); c.globalAlpha = 1;
          formelText(c, t + " (" + fmt(100 * w, 0) + " %)", 140, y, { farbe: C.text_2, groesse: 12 });
          formelText(c, z, lw.w - 12, y, { farbe: C.text_3, groesse: 12, ausrichtung: "right" });
        });
        if (fr.ro > 0.05) { c.save(); c.globalAlpha = fr.ro; c.strokeStyle = C.dreh; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, 3 * r, -0.6, 0.9); c.stroke(); pfeil(c, X + 3 * r * Math.cos(0.8), Y + 3 * r * Math.sin(0.8), X + 3 * r * Math.cos(0.95), Y + 3 * r * Math.sin(0.95), C.dreh, 2, 8); c.restore(); }
        pfeil(c, X, Y, X - 3.4 * r, Y - 2.2 * r, C.ort, 2.2, 9);
      }
    }
    { const lw = lwD, c = lw.ctx; lw.leeren();
      const ymax = s.art === "fest" ? 3.5 : Math.ceil(m.tr + m.ro + m.vi + 0.6);
      const d = new Diagramm(lw, { xmin: 1, xmax: Math.log10(5000), ymin: 0, ymax, xlabel: "T / K", ylabel: "C_{V,mol} / R", rand: [16, 14, 40, 44] });
      d.achsen({ xticks: [1, 2, 3], xfmt: (v) => String(Math.round(10 ** v)) });
      const lin = s.art === "fest" ? [3] : [1.5, 1.5 + m.ro, 1.5 + m.ro + m.vi];
      c.save(); c.setLineDash([3, 4]); c.strokeStyle = C.text_3; lin.forEach((v) => { c.beginPath(); c.moveTo(d.x0, d.Y(v)); c.lineTo(d.x1, d.Y(v)); c.stroke(); formelText(c, fmt(v, 1), d.x1 - 4, d.Y(v) - 9, { ausrichtung: "right", farbe: C.text_3, groesse: 11 }); }); c.restore();
      d.funktion((lg) => { const q = anteile(s, 10 ** lg); return q.tr + q.ro + q.vi; }, C.energie, 2.4);
      if (s.art === "fest") { c.save(); c.setLineDash([4, 4]); c.strokeStyle = C.text_3; c.beginPath(); c.moveTo(d.X(Math.log10(293)), d.y0); c.lineTo(d.X(Math.log10(293)), d.y1); c.stroke(); c.restore(); formelText(c, "293 K", d.X(Math.log10(293)) + 4, d.y1 + 10, { farbe: C.text_3, groesse: 11 }); }
      d.punkt(Math.log10(p.T), cv, C.text, 5);
    }
    const R = 8.314;
    anz.tr(fmt(a.tr, 2) + " R"); anz.ro(fmt(a.ro, 2) + " R"); anz.vi(fmt(a.vi, 2) + " R");
    anz.cv(fmt(cv * R, 1) + " J/(mol K)"); anz.f(fmt(2 * cv, 2)); anz.k(s.art === "fest" ? "≈ 1" : fmt((cv + 1) / cv, 3));
  }
  lwM.beiGroesse = lwD.beiGroesse = zeichnen;
  zeichnen();
}
