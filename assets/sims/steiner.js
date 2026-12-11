// Physikalisches Pendel (Stab) mit verschiebbarer Drehachse: I_A = I_S + m a²,
// T = 2π √(I_A/(m g a)); Minimum bei a = √(I_S/m).
import { C, fmt, geruest, legende, Leinwand, Ansicht, Diagramm, Schleife, kreis, formelText, pfeil } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Physikalisches Pendel und Satz von Steiner",
    hinweis: "homogener Stab, Länge 1 m; Achse im Abstand a vom Schwerpunkt",
  });
  const g = 9.81, L = 1, IS = L * L / 12; // pro Masse
  const p = { a: 0.5 };
  let phi = 0.35, w = 0, t = 0, letzte = null, gemessen = null;
  const zeile = document.createElement("div"); zeile.className = "zweispaltig"; buehne.append(zeile);
  const li = document.createElement("div"), re = document.createElement("div"); zeile.append(li, re);
  const lwP = new Leinwand(li, { verhaeltnis: 1, minHoehe: 280, maxHoehe: 380 });
  const lwD = new Leinwand(re, { verhaeltnis: 1, minHoehe: 280, maxHoehe: 380 });
  legende(buehne, [[C.dreh, "Drehachse"], [C.text_3, "Schwerpunkt S"], [C.ort, "Periode T(a)"], [C.a, "Minimum bei a = √(I_S/m)"]]);
  steuer.regler({ label: "Achsabstand a vom Schwerpunkt", min: 0.02, max: 0.5, step: 0.01, wert: p.a, einheit: "m", onInput: (v) => { p.a = v; phi = 0.35; w = 0; gemessen = null; letzte = null; t = 0; } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, () => { phi = 0.35; w = 0; t = 0; gemessen = null; letzte = null; });
  const anz = steuer.anzeige([["I", "I<sub>A</sub>/m = I<sub>S</sub>/m + a²"], ["T", "T = 2π√(I<sub>A</sub>/(mga))"], ["Tm", "T gemessen"], ["lr", "reduzierte Länge I<sub>A</sub>/(ma)"]]);

  const IA = () => IS + p.a * p.a;
  const Tth = (a) => 2 * Math.PI * Math.sqrt((IS + a * a) / (g * a));
  function schritt(dt) {
    const n = 20, h = dt / n;
    for (let i = 0; i < n; i++) {
      const al = -g * p.a / IA() * Math.sin(phi);
      w += al * h; phi += w * h; t += h;
      if (w > 0 && w - al * h <= 0) { // Umkehrpunkt links -> Periode messen
        if (letzte != null) gemessen = t - letzte;
        letzte = t;
      }
    }
  }
  function zeichnen() {
    { const lw = lwP, c = lw.ctx; lw.leeren();
      const A = new Ansicht(lw, { xmin: -1, xmax: 1, ymin: -1.05, ymax: 0.6, rand: 10 });
      // Achse im Ursprung; Stab: Schwerpunkt im Abstand a unterhalb
      const ux = Math.sin(phi), uy = -Math.cos(phi);
      const top = [-(L / 2 - p.a) * ux, -(L / 2 - p.a) * uy], bot = [(L / 2 + p.a) * ux, (L / 2 + p.a) * uy];
      c.save(); c.setLineDash([4, 4]); c.strokeStyle = C.text_3; c.beginPath(); c.moveTo(A.X(0), A.Y(0)); c.lineTo(A.X(0), A.Y(-1)); c.stroke(); c.restore();
      c.strokeStyle = C.koerper_rand; c.lineWidth = 12; c.lineCap = "round";
      c.beginPath(); c.moveTo(A.X(top[0]), A.Y(top[1])); c.lineTo(A.X(bot[0]), A.Y(bot[1])); c.stroke();
      c.strokeStyle = C.koerper; c.lineWidth = 9; c.beginPath(); c.moveTo(A.X(top[0]), A.Y(top[1])); c.lineTo(A.X(bot[0]), A.Y(bot[1])); c.stroke();
      c.lineCap = "butt";
      kreis(c, A.X(p.a * ux), A.Y(p.a * uy), 4, C.text_3);
      formelText(c, "S", A.X(p.a * ux) + 8, A.Y(p.a * uy), { farbe: C.text_2, groesse: 13 });
      kreis(c, A.X(0), A.Y(0), 5.5, C.papier, C.dreh, 2.2);
      formelText(c, "A", A.X(0) - 18, A.Y(0) - 8, { farbe: C.dreh, groesse: 13 });
    }
    { const lw = lwD; lw.leeren();
      const d = new Diagramm(lw, { xmin: 0, xmax: 0.5, ymin: 1.4, ymax: 3.4, xlabel: "a / m", ylabel: "T / s", rand: [16, 14, 40, 44] });
      d.achsen();
      d.funktion((a) => (a > 0.005 && Tth(a) < 3.15 ? Tth(a) : NaN), C.ort, 2.2);
      const amin = Math.sqrt(IS);
      d.punkt(amin, Tth(amin), C.a, 4.5);
      d.punkt(p.a, Tth(p.a), C.ort, 5);
      formelText(lw.ctx, "a = √(I_S/m)", d.X(amin) - 30, d.Y(Tth(amin)) - 12, { farbe: C.a, groesse: 12 });
    }
    anz.I(fmt(IA(), 4) + " m²"); anz.T(fmt(Tth(p.a), 3) + " s"); anz.Tm(gemessen ? fmt(gemessen, 3) + " s" : "–");
    anz.lr(fmt(IA() / p.a, 3) + " m");
  }
  lwP.beiGroesse = zeichnen; lwD.beiGroesse = zeichnen;
  zeichnen();
}
