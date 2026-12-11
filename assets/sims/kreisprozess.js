// Kreisprozesse des idealen Gases (ν = 1 mol) in der pV-Ebene.
// Für jeden kleinen Schritt: δQ = ν C_V dT + p dV (erster Hauptsatz), positiv: aufgenommen.
// Uhrzeigersinn: Wärmekraftmaschine; Gegenuhrzeigersinn: Wärmepumpe bzw. Kühlschrank.
import { C, el, fmt, geruest, legende, Leinwand, Diagramm, Schleife, pfeil, kreis, formelText } from "../sim.js";

const R = 8.314, V1 = 10; // L
export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Kreisprozesse: Wärmekraftmaschine und Wärmepumpe",
    hinweis: "1 mol zweiatomiges ideales Gas (κ = 1.4), kleinstes Volumen 10 L, T_tief = 300 K",
  });
  const p = { art: "stirling", r: 3, tau: 3, sinn: 1 };
  const Ttief = 300, kap = 1.4, Cv = 2.5 * R;
  let s = 0, pfad = null;
  const zeile = el("div", { class: "zweispaltig" }); buehne.append(zeile);
  const li = el("div"), re = el("div"); zeile.append(li, re);
  const lwD = new Leinwand(li, { verhaeltnis: 0.85, minHoehe: 270, maxHoehe: 380 });
  const lwE = new Leinwand(re, { verhaeltnis: 0.85, minHoehe: 270, maxHoehe: 380 });
  legende(buehne, [[C.F, "Gas nimmt Wärme auf"], [C.ort, "Gas gibt Wärme ab"], [C.text_2, "adiabatisch"], [C.text_3, "Isothermen T<sub>hoch</sub>, T<sub>tief</sub>"], [C.energie, "umschlossene Fläche = |W|"]]);
  steuer.auswahl({ label: "Prozess", wert: p.art, optionen: [["rechteck", "zwei Isobaren, zwei Isochoren"], ["stirling", "Stirling: zwei Isothermen, zwei Isochoren"], ["otto", "Otto: zwei Adiabaten, zwei Isochoren"]], onChange: (v) => { p.art = v; neu(); } });
  steuer.segment({ label: "Umlaufsinn", wert: 1, optionen: [[1, "im Uhrzeigersinn (WKM)"], [-1, "Gegenuhrzeigersinn (WP, KS)"]], onChange: (v) => { p.sinn = v; neu(); } });
  steuer.regler({ label: "Volumenverhältnis r = V<sub>max</sub>/V<sub>min</sub>", min: 1.5, max: 8, step: 0.1, wert: p.r, onInput: (v) => { p.r = v; neu(); } });
  steuer.regler({ label: "Temperaturverhältnis T<sub>hoch</sub>/T<sub>tief</sub>", min: 1.3, max: 6, step: 0.1, wert: p.tau, onInput: (v) => { p.tau = v; neu(); } });
  const hinweis = steuer.text("");
  const anz = steuer.anzeige([["qzu", "Q<sub>zu</sub> (aufgenommen)"], ["qab", "Q<sub>ab</sub> (abgegeben)"], ["w", "|W| = |∮p dV|"], ["g1", "Wirkungsgrad η = W/Q<sub>zu</sub>"], ["g2", "ε<sub>WP</sub> = Q<sub>ab</sub>/W"], ["g3", "ε<sub>KS</sub> = Q<sub>zu</sub>/W"]]);
  const schleife = new Schleife(root, (dt) => { s = (s + 0.09 * dt) % 1; }, zeichnen);

  // Ecken und Teilwege; jeder Teilweg liefert Punkte [V/L, p/bar]
  const pBar = (T, V) => R * T / V / 100; // V in L → bar
  function bauen() {
    const V2 = V1 * p.r, Th = Ttief * p.tau, n = 120;
    const lin = (a, b) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
    const iso = (T, Va, Vb) => Array.from({ length: n + 1 }, (_, i) => { const V = Va + (Vb - Va) * i / n; return [V, pBar(T, V)]; });
    const adi = (Va, pa, Vb) => Array.from({ length: n + 1 }, (_, i) => { const V = Va + (Vb - Va) * i / n; return [V, pa * (Va / V) ** kap]; });
    let wege, meldung = "";
    if (p.art === "rechteck") {
      let ph = pBar(Th, V2), pt = pBar(Ttief, V1);
      if (ph < pt * 1.1) { ph = pt * 1.1; meldung = "Hier muss T<sub>hoch</sub>/T<sub>tief</sub> grösser als r sein; der obere Druck wurde angehoben."; }
      const A = [V1, ph], B = [V2, ph], Cc = [V2, pt], D = [V1, pt];
      wege = [lin(A, B), lin(B, Cc), lin(Cc, D), lin(D, A)];
    } else if (p.art === "stirling") {
      wege = [iso(Th, V1, V2), lin([V2, pBar(Th, V2)], [V2, pBar(Ttief, V2)]), iso(Ttief, V2, V1), lin([V1, pBar(Ttief, V1)], [V1, pBar(Th, V1)])];
    } else {
      // 1: (V2, T_tief) adiabatisch auf V1; dann isochor auf T_hoch; adiabatisch auf V2; isochor zurück
      const p1 = pBar(Ttief, V2), T2 = Ttief * p.r ** (kap - 1);
      let T3 = Th; if (T3 < T2 * 1.1) { T3 = T2 * 1.1; meldung = "T<sub>hoch</sub> muss über der Temperatur nach der Verdichtung liegen; angehoben auf " + fmt(T3, 0) + " K."; }
      const p2 = p1 * p.r ** kap, p3 = pBar(T3, V1), p4 = p3 / p.r ** kap;
      wege = [adi(V1, p3, V2), lin([V2, p4], [V2, p1]), adi(V2, p1, V1), lin([V1, p2], [V1, p3])];
    }
    if (p.sinn < 0) wege = wege.slice().reverse().map((w) => w.slice().reverse());
    // Bilanz
    let qzu = 0, qab = 0, w = 0; const seg = [];
    for (const weg of wege) for (let i = 1; i < weg.length; i++) {
      const [Va, pa] = weg[i - 1], [Vb, pb] = weg[i];
      const dT = (pb * Vb - pa * Va) * 100 / R, dV = (Vb - Va) * 1e-3, pm = (pa + pb) / 2 * 1e5;
      const dQ = Cv * dT + pm * dV; w += pm * dV;
      if (dQ > 1e-6) qzu += dQ; else if (dQ < -1e-6) qab -= dQ;
      seg.push([Va, pa, Vb, pb, Math.abs(dQ) < 2e-2 * Math.abs(pm * dV) + 1e-9 ? 0 : Math.sign(dQ)]);
    }
    hinweis.innerHTML = meldung;
    return { wege, seg, qzu, qab, w, punkte: wege.flat() };
  }
  function neu() { pfad = bauen(); s = 0; schleife.start(); zeichnen(); }

  function zeichnen() {
    if (!pfad) return;
    const { seg, qzu, qab, w, punkte } = pfad;
    { const lw = lwD, c = lw.ctx; lw.leeren();
      const Vmax = V1 * p.r * 1.08, pmax = Math.max(...punkte.map((q) => q[1])) * 1.12;
      const d = new Diagramm(lw, { xmin: 0, xmax: Vmax, ymin: 0, ymax: pmax, xlabel: "V / L", ylabel: "p / bar", rand: [16, 14, 40, 44] });
      d.achsen();
      c.fillStyle = C.energie; c.globalAlpha = 0.14; c.beginPath(); punkte.forEach(([V, pp], i) => (i ? c.lineTo(d.X(V), d.Y(pp)) : c.moveTo(d.X(V), d.Y(pp)))); c.closePath(); c.fill(); c.globalAlpha = 1;
      [Ttief, Ttief * p.tau].forEach((T) => d.funktion((V) => (V > 1 ? pBar(T, V) : NaN), C.text_3, 1, 200, [2, 4]));
      c.lineWidth = 2.6; c.lineCap = "round";
      for (const [Va, pa, Vb, pb, sg] of seg) { c.strokeStyle = sg > 0 ? C.F : sg < 0 ? C.ort : C.text_2; c.beginPath(); c.moveTo(d.X(Va), d.Y(pa)); c.lineTo(d.X(Vb), d.Y(pb)); c.stroke(); }
      c.lineCap = "butt";
      // Richtungspfeile in der Mitte jedes Teilwegs
      for (const weg of pfad.wege) { const m = Math.floor(weg.length / 2); const [Va, pa] = weg[m - 3], [Vb, pb] = weg[m + 3]; pfeil(c, d.X(Va), d.Y(pa), d.X(Vb), d.Y(pb), C.text, 1.5, 10); }
      const k = Math.floor(s * punkte.length) % punkte.length; kreis(c, d.X(punkte[k][0]), d.Y(punkte[k][1]), 5.5, C.text);
    }
    { const lw = lwE, c = lw.ctx; lw.leeren();
      const cx = lw.w / 2, bw = Math.min(lw.w * 0.7, 260), bh = 34, yo = 20, yu = lw.h - 20 - bh, cy = lw.h / 2, rm = 30;
      c.fillStyle = C.F; c.globalAlpha = 0.12; c.fillRect(cx - bw / 2, yo, bw, bh); c.fillStyle = C.ort; c.fillRect(cx - bw / 2, yu, bw, bh); c.globalAlpha = 1;
      formelText(c, "warmes Reservoir  T_{hoch} = " + fmt(Ttief * p.tau, 0) + " K", cx, yo + bh / 2, { ausrichtung: "center", groesse: 12, farbe: C.F });
      formelText(c, "kaltes Reservoir  T_{tief} = 300 K", cx, yu + bh / 2, { ausrichtung: "center", groesse: 12, farbe: C.ort });
      kreis(c, cx, cy, rm, C.papier, C.text, 2);
      formelText(c, p.sinn > 0 ? "WKM" : "WP/KS", cx, cy, { ausrichtung: "center", groesse: 12 });
      const qmax = Math.max(qzu, qab, 1), br = (q) => 2 + 14 * q / qmax;
      const oben = p.sinn > 0 ? qzu : qab, unten = p.sinn > 0 ? qab : qzu;
      if (p.sinn > 0) { pfeil(c, cx, yo + bh + 2, cx, cy - rm - 2, C.F, br(oben), 12); pfeil(c, cx, cy + rm + 2, cx, yu - 2, C.ort, br(unten), 12); pfeil(c, cx + rm + 2, cy, cx + rm + 70, cy, C.energie, br(Math.abs(w)), 12); }
      else { pfeil(c, cx, cy - rm - 2, cx, yo + bh + 2, C.F, br(oben), 12); pfeil(c, cx, yu - 2, cx, cy + rm + 2, C.ort, br(unten), 12); pfeil(c, cx + rm + 70, cy, cx + rm + 2, cy, C.energie, br(Math.abs(w)), 12); }
      formelText(c, (p.sinn > 0 ? "Q_{zu} = " : "Q_{ab} = ") + fmt(oben / 1000, 2) + " kJ", cx + 16, (yo + bh + cy - rm) / 2, { groesse: 12 });
      formelText(c, (p.sinn > 0 ? "Q_{ab} = " : "Q_{zu} = ") + fmt(unten / 1000, 2) + " kJ", cx + 16, (yu + cy + rm) / 2, { groesse: 12 });
      formelText(c, "W = " + fmt(Math.abs(w) / 1000, 2) + " kJ", cx + rm + 8, cy - 22, { groesse: 12, farbe: C.energie });
    }
    anz.qzu(fmt(qzu / 1000, 2) + " kJ"); anz.qab(fmt(qab / 1000, 2) + " kJ"); anz.w(fmt(Math.abs(w) / 1000, 2) + " kJ");
    const W = Math.abs(w);
    anz.g1(p.sinn > 0 ? fmt(W / qzu, 3) : "–"); anz.g2(p.sinn < 0 ? fmt(qab / W, 2) : "–"); anz.g3(p.sinn < 0 ? fmt(qzu / W, 2) : "–");
  }
  lwD.beiGroesse = lwE.beiGroesse = zeichnen;
  neu();
}
