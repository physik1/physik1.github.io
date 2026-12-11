// Dimensionsanalyse: Exponenten so wählen, dass die Einheit stimmt.
import { C, fmt, geruest, Leinwand, formelText, SCHRIFT } from "../sim.js";

const FAELLE = {
  pendel: {
    ziel: "T", zielEinheit: [0, 0, 1], // kg, m, s
    groessen: [["m", "Masse", [1, 0, 0]], ["l", "Länge", [0, 1, 0]], ["g", "Fallbeschleunigung", [0, 1, -2]]],
    loesung: [0, 0.5, -0.5], formel: "T = C·√(l/g)",
  },
  flucht: {
    ziel: "v", zielEinheit: [0, 1, -1],
    groessen: [["G", "Gravitationskonstante", [-1, 3, -2]], ["M", "Masse", [1, 0, 0]], ["r", "Abstand", [0, 1, 0]]],
    loesung: [0.5, 0.5, -0.5], formel: "v = C·√(GM/r)",
  },
};

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Dimensionsanalyse",
    hinweis: "Exponenten wählen, bis links und rechts dieselbe Einheit steht.",
  });
  let F = FAELLE.pendel, exp = [0, 0, 0];
  const lw = new Leinwand(buehne, { verhaeltnis: 0.5, minHoehe: 260, maxHoehe: 340 });
  const regler = [];
  steuer.segment({ label: "Gesuchte Grösse", optionen: [["pendel", "Pendelperiode"], ["flucht", "Fluchtgeschw."]], wert: "pendel",
    onChange: (k) => { F = FAELLE[k]; exp = [0, 0, 0]; aufbauen(); } });
  const box = document.createElement("div");
  box.style.display = "grid"; box.style.gap = "13px";
  steuer.feld.append(box);
  const unter = { feld: box, regler: steuer.regler };
  const anz = steuer.anzeige([["e", "Einheit rechts"], ["z", "Ziel"], ["u", "Ergebnis"]]);

  function aufbauen() {
    box.textContent = "";
    regler.length = 0;
    F.groessen.forEach(([sym, name], i) => {
      regler.push(steuer.regler.call(unter, { label: `Exponent von ${sym} (${name})`, min: -2, max: 2, step: 0.5, wert: 0,
        anzeige: (v) => (v > 0 ? "+" : "") + fmt(v, 1), onInput: (v) => { exp[i] = v; zeichnen(); } }));
    });
    zeichnen();
  }

  function einheit(e) {
    const n = ["kg", "m", "s"];
    const teile = e.map((x, i) => (Math.abs(x) < 1e-9 ? "" : x === 1 ? n[i] : `${n[i]}^${fmt(x, Number.isInteger(x) ? 0 : 1)}`)).filter(Boolean);
    return teile.length ? teile.join(" ") : "1 (dimensionslos)";
  }

  function zeichnen() {
    const ges = [0, 0, 0];
    F.groessen.forEach(([, , d], i) => d.forEach((x, j) => { ges[j] += exp[i] * x; }));
    const ok = ges.every((x, j) => Math.abs(x - F.zielEinheit[j]) < 1e-9);
    anz.e(einheit(ges)); anz.z(einheit(F.zielEinheit)); anz.u(ok ? F.formel : "passt noch nicht");

    const c = lw.ctx; lw.leeren();
    const w = lw.w, h = lw.h;
    // Formelzeile
    let ansatz = `${F.ziel} = C · `;
    F.groessen.forEach(([s], i) => { ansatz += `${s}^{${fmt(exp[i], Number.isInteger(exp[i]) ? 0 : 1)}} `; });
    formelText(c, ansatz, w / 2, 26, { ausrichtung: "center", groesse: 19 });
    // Balken je Basiseinheit
    const namen = ["kg", "m", "s"], spalte = Math.min(150, w / 3.6), x0 = w / 2 - 1.5 * spalte;
    const ym = h * 0.56, sk = (h * 0.28) / 3;
    c.strokeStyle = C.linie_2; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x0 - 20, ym + .5); c.lineTo(x0 + 3 * spalte + 20, ym + .5); c.stroke();
    for (let j = 0; j < 3; j++) {
      const xm = x0 + (j + 0.5) * spalte, b = spalte * 0.34;
      const wert = ges[j], ziel = F.zielEinheit[j], stimmt = Math.abs(wert - ziel) < 1e-9;
      c.fillStyle = stimmt ? C.richtig || "#1d7a46" : C.ort; c.globalAlpha = 0.85;
      const hh = Math.max(-3.2, Math.min(3.2, wert)) * sk;
      c.fillRect(xm - b / 2, ym - Math.max(hh, 0), b, Math.abs(hh));
      c.globalAlpha = 1;
      // Zielmarke
      c.strokeStyle = C.text; c.lineWidth = 2; c.setLineDash([4, 3]);
      c.beginPath(); c.moveTo(xm - b / 2 - 10, ym - ziel * sk); c.lineTo(xm + b / 2 + 10, ym - ziel * sk); c.stroke(); c.setLineDash([]);
      c.font = SCHRIFT(13, 600); c.fillStyle = C.text; c.textAlign = "center"; c.textBaseline = "top";
      c.fillText(namen[j], xm, h - 40);
      c.font = SCHRIFT(12); c.fillStyle = C.text_2;
      c.fillText(`Exponent ${fmt(wert, Number.isInteger(wert) ? 0 : 1)}`, xm, h - 22);
    }
    c.font = SCHRIFT(11); c.fillStyle = C.text_3; c.textAlign = "left"; c.textBaseline = "middle";
    c.fillText("gestrichelt: Ziel", x0 - 20, 58);
  }
  lw.beiGroesse = zeichnen;
  aufbauen();
}
