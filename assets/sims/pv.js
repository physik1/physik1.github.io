// Zustandsänderungen des idealen Gases in der pV-Ebene. ν = 1 mol.
// Erster Hauptsatz ΔU = Q + W, W = −∫p dV (am Gas verrichtete Arbeit).
import { C, el, fmt, geruest, legende, Leinwand, Diagramm, Schleife, pfeil, beschriftung } from "../sim.js";

const R = 8.314;

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Zustandsänderungen im pV-Diagramm",
    hinweis: "1 mol ideales Gas, Start bei 1 bar und 25 L",
  });

  const p = { prozess: "adiabatisch", f: 5, ende: 10 };
  const V1 = 25e-3, p1 = 1e5;
  const T1 = p1 * V1 / R;
  const reihe = el("div", { class: "zweispaltig" });
  const links = el("div"), rechts = el("div");
  reihe.append(links, rechts);
  buehne.append(reihe);
  const lwD = new Leinwand(links, { verhaeltnis: 0.85, maxHoehe: 400 });
  const lwZ = new Leinwand(rechts, { verhaeltnis: 0.85, maxHoehe: 400 });
  legende(buehne, [[C.ort, "Prozessweg"], [C.F, "Isotherme durch den Startpunkt"], [C.dreh, "Adiabate durch den Startpunkt"], [C.energie, "Fläche = |W|"]]);

  let s = 0; // Fortschritt 0..1
  const reglerInfo = {
    isochor: ["Enddruck p<sub>2</sub>", 0.3, 3, 0.05, 2, "bar"],
    isobar: ["Endvolumen V<sub>2</sub>", 8, 60, 1, 50, "L"],
    isotherm: ["Endvolumen V<sub>2</sub>", 8, 60, 1, 10, "L"],
    adiabatisch: ["Endvolumen V<sub>2</sub>", 8, 60, 1, 10, "L"],
  };

  steuer.auswahl({ label: "Prozess", wert: p.prozess, optionen: [["isochor", "isochor (V = const)"], ["isobar", "isobar (p = const)"], ["isotherm", "isotherm (T = const)"], ["adiabatisch", "adiabatisch (Q = 0)"]],
    onChange: (v) => { p.prozess = v; neuerRegler(); neu(); } });
  steuer.auswahl({ label: "Gas", wert: "5", optionen: [["3", "einatomig (f = 3, κ = 5/3)"], ["5", "zweiatomig (f = 5, κ = 7/5)"], ["6", "nichtlinear (f = 6, κ = 4/3)"]],
    onChange: (v) => { p.f = +v; neu(); } });
  const reglerPlatz = el("div");
  steuer.feld.append(reglerPlatz);
  let regler;
  function neuerRegler() {
    reglerPlatz.textContent = "";
    const [label, min, max, step, wert, einheit] = reglerInfo[p.prozess];
    p.ende = wert;
    const alt = steuer.feld; steuer.feld = reglerPlatz;
    regler = steuer.regler({ label, min, max, step, wert, einheit, onInput: (v) => { p.ende = v; neu(); } });
    steuer.feld = alt;
  }
  neuerRegler();
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, neu);
  const anz = steuer.anzeige([
    ["z2", "Endzustand p<sub>2</sub>, V<sub>2</sub>"], ["t2", "Endtemperatur T<sub>2</sub>"],
    ["dU", "ΔU = ν C<sub>V,mol</sub> ΔT"],
    ["W", "W = −∫p dV (am Gas)"],
    ["Wn", "W numerisch integriert"],
    ["Q", "Q = ΔU − W"],
  ]);

  function neu() { s = 0; schleife.start(); zeichnen(); }

  // Weg als Funktion des Parameters u ∈ [0, 1]: liefert [V, p]
  function weg(u) {
    const kappa = (p.f + 2) / p.f;
    switch (p.prozess) {
      case "isochor": { const p2 = p.ende * 1e5; return [V1, p1 + u * (p2 - p1)]; }
      case "isobar": { const V2 = p.ende * 1e-3; return [V1 + u * (V2 - V1), p1]; }
      case "isotherm": { const V = V1 + u * (p.ende * 1e-3 - V1); return [V, p1 * V1 / V]; }
      default: { const V = V1 + u * (p.ende * 1e-3 - V1); return [V, p1 * Math.pow(V1 / V, kappa)]; }
    }
  }

  function bilanz() {
    const Cv = p.f / 2 * R, kappa = (p.f + 2) / p.f;
    const [V2, p2] = weg(1);
    const T2 = p2 * V2 / R;
    const null0 = (x) => (Math.abs(x) < 1e-6 ? 0 : x);
    const dU = Cv * (T2 - T1);
    let W;
    switch (p.prozess) {
      case "isochor": W = 0; break;
      case "isobar": W = -p1 * (V2 - V1); break;
      case "isotherm": W = -R * T1 * Math.log(V2 / V1); break;
      default: W = (p2 * V2 - p1 * V1) / (kappa - 1); // = ΔU
    }
    // Kontrolle: Simpson-Integration von −∫p dV längs des Weges
    const n = 400; let Wn = 0;
    for (let i = 0; i < n; i++) {
      const [Va, pa] = weg(i / n), [Vb, pb] = weg((i + 1) / n), pm = weg((i + 0.5) / n)[1];
      Wn -= (Vb - Va) * (pa + 4 * pm + pb) / 6;
    }
    return { V2, p2, T2, dU: null0(dU), W: null0(W), Wn: null0(Wn), Q: null0(dU - W) };
  }

  function schritt(dt) {
    s = Math.min(1, s + dt / 2.5);
    if (s >= 1) schleife.stop();
  }

  function zeichnen() {
    const b = bilanz();
    anz.z2(`${fmt(b.p2 / 1e5, 2)} bar, ${fmt(b.V2 * 1e3, 1)} L`); anz.t2(`${fmt(b.T2, 0)} K`);
    anz.dU(fmt(b.dU / 1000, 3) + " kJ");
    anz.W(fmt(b.W / 1000, 3) + " kJ");
    anz.Wn(fmt(b.Wn / 1000, 3) + " kJ");
    anz.Q(fmt(b.Q / 1000, 3) + " kJ");

    // pV-Diagramm (V in L, p in bar)
    {
      const lw = lwD, c = lw.ctx; lw.leeren();
      const d = new Diagramm(lw, { xmin: 0, xmax: 65, ymin: 0, ymax: 4, xlabel: "V / L", ylabel: "p / bar" });
      d.achsen();
      const kappa = (p.f + 2) / p.f;
      d.funktion((V) => (V > 1 ? p1 * V1 / (V * 1e-3) / 1e5 : NaN), C.F, 1.3, 300, [5, 4]);
      d.funktion((V) => (V > 1 ? p1 * Math.pow(V1 / (V * 1e-3), kappa) / 1e5 : NaN), C.dreh, 1.3, 300, [5, 4]);
      // Fläche unter dem Weg bis zum aktuellen Punkt
      const n = 120, pts = [];
      for (let i = 0; i <= n; i++) pts.push(weg(i / n * s));
      c.beginPath();
      c.moveTo(d.X(pts[0][0] * 1e3), d.Y(0));
      for (const [V, pp] of pts) c.lineTo(d.X(V * 1e3), d.Y(pp / 1e5));
      c.lineTo(d.X(pts[n][0] * 1e3), d.Y(0));
      c.closePath(); c.fillStyle = C.energie; c.globalAlpha = 0.18; c.fill(); c.globalAlpha = 1;
      // ganzer Weg schwach, durchlaufener Teil kräftig
      const ganz = []; for (let i = 0; i <= n; i++) ganz.push(weg(i / n));
      d.kurve(ganz.map((q) => q[0] * 1e3), ganz.map((q) => q[1] / 1e5), C.ort, 1.2, [2, 3]);
      d.kurve(pts.map((q) => q[0] * 1e3), pts.map((q) => q[1] / 1e5), C.ort, 2.6);
      const [V, pp] = weg(s);
      d.punkt(V1 * 1e3, p1 / 1e5, C.text_2, 4);
      d.punkt(V * 1e3, pp / 1e5, C.ort, 6);
      beschriftung(c, "1", d.X(V1 * 1e3) - 12, d.Y(p1 / 1e5) - 10, C.text_2, { schrift: "600 12px system-ui" });
    }

    // Zylinder mit Kolben, Farbe nach Temperatur
    {
      const lw = lwZ, c = lw.ctx; lw.leeren();
      const [V, pp] = weg(s);
      const T = pp * V / R;
      const x0 = lw.w * 0.18, breite = lw.w * 0.64, boden = lw.h * 0.88;
      const hMax = lw.h * 0.7, hoehe = hMax * V / 65e-3;
      // Temperaturfarbe zwischen blau (150 K) und rot (600 K)
      const q = Math.max(0, Math.min(1, (T - 150) / 450));
      c.fillStyle = `rgba(${Math.round(60 + 190 * q)}, ${Math.round(110 - 40 * q)}, ${Math.round(220 - 170 * q)}, 0.28)`;
      c.fillRect(x0, boden - hoehe, breite, hoehe);
      c.strokeStyle = C.text_2; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x0, boden - hMax - 14); c.lineTo(x0, boden); c.lineTo(x0 + breite, boden); c.lineTo(x0 + breite, boden - hMax - 14); c.stroke();
      c.fillStyle = C.koerper; c.strokeStyle = C.koerper_rand; c.lineWidth = 1.5;
      c.fillRect(x0 + 2, boden - hoehe - 12, breite - 4, 12); c.strokeRect(x0 + 2, boden - hoehe - 12, breite - 4, 12);
      c.fillRect(x0 + breite / 2 - 5, boden - hoehe - 12 - 40, 10, 40);
      beschriftung(c, `T = ${fmt(T, 0)} K    p = ${fmt(pp / 1e5, 2)} bar    V = ${fmt(V * 1e3, 1)} L`, x0 + breite / 2, 14, C.text, { ausrichtung: "center", schrift: "600 13px system-ui" });
      // Wärmepfeil
      const Q = b.Q;
      if (Math.abs(Q) > 1 && s > 0) {
        const y = boden + 2, lang = 26;
        if (Q > 0) pfeil(c, x0 + breite / 2, y + lang + 4, x0 + breite / 2, y + 4, C.F, 3);
        else pfeil(c, x0 + breite / 2, y + 4, x0 + breite / 2, y + lang + 4, C.F, 3);
        beschriftung(c, Q > 0 ? "Q > 0 (Wärme zu)" : "Q < 0 (Wärme ab)", x0 + breite / 2 + 12, y + 18, C.F, { schrift: "12px system-ui" });
      } else if (p.prozess === "adiabatisch") {
        beschriftung(c, "wärmeisoliert: Q = 0", x0 + breite / 2, boden + 18, C.text_2, { ausrichtung: "center", schrift: "12px system-ui" });
      }
    }
  }

  lwD.beiGroesse = lwZ.beiGroesse = zeichnen;
  neu();
}
