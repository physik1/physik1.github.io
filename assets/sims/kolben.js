// Erster Hauptsatz am Gas unter einem Kolben: isochore und isobare Erwärmung.
// ν = 1 mol, Start T = 300 K, p = 1 bar. δQ = ν C dT; isobar: δW = −p dV = −ν R dT.
import { C, el, fmt, geruest, legende, Leinwand, Schleife, pfeil, formelText } from "../sim.js";
import { tempFarbe, vorzeichenBalken } from "./_waerme.js";

const R = 8.314;
export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Erster Hauptsatz: Wärme, Arbeit, innere Energie",
    hinweis: "1 mol ideales Gas, Start bei 300 K und 1 bar; Heizleistung 400 W",
  });
  const p = { art: "isobar", f: 3 }, p0 = 1e5, T0 = 300, V0 = R * T0 / p0, P = 400;
  let T, V, Q, W, heizt;
  const zeile = el("div", { class: "zweispaltig" }); buehne.append(zeile);
  const li = el("div"), re = el("div"); zeile.append(li, re);
  const lwZ = new Leinwand(li, { verhaeltnis: 0.85, minHoehe: 260, maxHoehe: 360 });
  const lwB = new Leinwand(re, { verhaeltnis: 0.85, minHoehe: 260, maxHoehe: 360 });
  legende(buehne, [[C.F, "zugeführte Wärme Q"], [C.ort, "am Gas verrichtete Arbeit W"], [C.energie, "Änderung der inneren Energie ΔU"]]);
  steuer.segment({ label: "Kolben (fest: V = const, frei: p = const)", wert: p.art, optionen: [["isochor", "fest"], ["isobar", "frei"]], onChange: (v) => { p.art = v; reset(); } });
  steuer.segment({ label: "Gas: einatomig oder zweiatomig", wert: p.f, optionen: [[3, "f = 3"], [5, "f = 5"]], onChange: (v) => { p.f = v; reset(); } });
  const [knopf] = steuer.knoepfe([{ text: "Heizen", primaer: true, onClick: () => { heizt = !heizt; knopf.textContent = heizt ? "Heizung aus" : "Heizen"; if (heizt) schleife.start(); } }, { text: "Zurücksetzen", onClick: () => reset() }]);
  const anz = steuer.anzeige([["T", "Temperatur T"], ["V", "Volumen V"], ["p", "Druck p"], ["Q", "Q"], ["W", "W = −∫p dV"], ["U", "ΔU = ν C<sub>V,mol</sub> ΔT"], ["C", "Q/(ν ΔT)"]]);
  const schleife = new Schleife(root, schritt, zeichnen);

  const Cv = () => p.f / 2 * R;
  const druck = () => R * T / V;
  function reset() { T = T0; V = V0; Q = 0; W = 0; heizt = false; knopf.textContent = "Heizen"; zeichnen(); }
  function schritt(dt) {
    if (!heizt) return;
    const dQ = P * dt;
    if (p.art === "isochor") T += dQ / Cv();
    else { const dT = dQ / (Cv() + R); const dV = R * dT / p0; T += dT; V += dV; W -= p0 * dV; }
    Q += dQ;
    if (T > 700) { heizt = false; knopf.textContent = "Heizen"; }
  }
  function zeichnen() {
    { const lw = lwZ, c = lw.ctx; lw.leeren();
      const b = Math.min(lw.w * 0.38, 150), x0 = lw.w / 2 - b / 2, boden = lw.h - 46, hmax = lw.h - 90;
      const hoehe = hmax * 0.38 * V / V0;
      c.fillStyle = tempFarbe((T - 280) / 420); c.globalAlpha = 0.35; c.fillRect(x0, boden - hoehe, b, hoehe); c.globalAlpha = 1;
      c.strokeStyle = C.text_2; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, boden - hmax); c.lineTo(x0, boden); c.lineTo(x0 + b, boden); c.lineTo(x0 + b, boden - hmax); c.stroke();
      const ky = boden - hoehe;
      c.fillStyle = C.koerper_rand; c.fillRect(x0 + 2, ky - 10, b - 4, 10);
      if (p.art === "isobar") {
        c.fillStyle = C.koerper; c.strokeStyle = C.koerper_rand; c.lineWidth = 1.5; c.fillRect(x0 + b * 0.25, ky - 44, b * 0.5, 34); c.strokeRect(x0 + b * 0.25, ky - 44, b * 0.5, 34);
        formelText(c, "m", x0 + b / 2, ky - 27, { ausrichtung: "center", groesse: 14 });
        if (V > V0 * 1.01) { pfeil(c, x0 + b + 20, boden - 0.38 * hmax, x0 + b + 20, ky, C.ort, 1.6, 7); formelText(c, "Δh", x0 + b + 26, (boden - 0.38 * hmax + ky) / 2, { groesse: 13, farbe: C.ort }); }
      } else {
        c.fillStyle = C.text; [x0 - 8, x0 + b].forEach((x) => c.fillRect(x, ky - 14, 8, 6));
        formelText(c, "Kolben arretiert", x0 + b / 2, ky - 26, { ausrichtung: "center", farbe: C.text_2, groesse: 12 });
      }
      if (heizt) for (let i = 0; i < 4; i++) { const x = x0 + b * (0.2 + 0.2 * i); c.strokeStyle = C.F; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 6, boden + 24); c.quadraticCurveTo(x, boden + 4, x + 6, boden + 24); c.stroke(); }
      formelText(c, "Gas, " + fmt(T, 0) + " K", x0 + b / 2, boden - Math.max(18, hoehe / 2), { ausrichtung: "center", groesse: 13 });
    }
    { const lw = lwB, c = lw.ctx; lw.leeren();
      vorzeichenBalken(c, 40, 30, lw.w - 80, lw.h - 80, [["Q", Q, C.F], ["W", W, C.ort], ["ΔU", Cv() * (T - T0), C.energie]], 8000, formelText, { titel: "Energiebilanz (Balkenhöhe ∝ Energie)" });
      formelText(c, "ΔU = Q + W", lw.w / 2, lw.h - 16, { ausrichtung: "center", farbe: C.text_2, groesse: 13 });
    }
    const dU = Cv() * (T - T0);
    anz.T(fmt(T, 1) + " K"); anz.V(fmt(V * 1000, 2) + " L"); anz.p(fmt(druck() / 1e5, 3) + " bar");
    anz.Q(fmt(Q / 1000, 2) + " kJ"); anz.W(fmt(W / 1000, 2) + " kJ"); anz.U(fmt(dU / 1000, 2) + " kJ");
    anz.C(T > T0 + 0.5 ? fmt(Q / (T - T0), 2) + " J/(mol K)" : "–");
  }
  lwZ.beiGroesse = lwB.beiGroesse = zeichnen;
  schleife.start();
  reset();
}
