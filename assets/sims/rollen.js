// Rollen ohne Gleiten auf der schiefen Ebene: a = g sin β / (1 + I_S/(m r²))
import { C, fmt, geruest, legende, Leinwand, Schleife, beschriftung } from "../sim.js";

const KOERPER = [
  { name: "Kugel (voll)", k: 2 / 5, art: "kugel" },
  { name: "Vollzylinder", k: 1 / 2, art: "zylinder" },
  { name: "Hohlkugel (dünn)", k: 2 / 3, art: "hohlkugel" },
  { name: "Hohlzylinder (dünn)", k: 1, art: "ring" },
];

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Rollwettbewerb auf der schiefen Ebene",
    hinweis: "alle Körper gleich gross; Masse und Radius kürzen sich heraus",
  });

  const g = 9.81;
  const p = { beta: 15, laenge: 3, gleiten: true };
  const lw = new Leinwand(buehne, { verhaeltnis: 0.5, minHoehe: 250, maxHoehe: 440 });
  const farben = () => [C.ort, C.v, C.a, C.dreh, C.hilf];
  legende(buehne, [...KOERPER.map((k, i) => [farben()[i], k.name]), [C.hilf, "reibungsfrei gleitender Klotz (Vergleich)"]]);

  let t, s, ziel; // Wege längs der Ebene
  function reset() {
    t = 0; s = KOERPER.map(() => 0).concat([0]); ziel = KOERPER.map(() => null).concat([null]);
    schleife.start();
    zeichnen();
  }
  const beschl = (i) => g * Math.sin(p.beta * Math.PI / 180) / (i < KOERPER.length ? 1 + KOERPER[i].k : 1);

  steuer.regler({ label: "Neigungswinkel β", min: 2, max: 40, step: 1, wert: p.beta, einheit: "°", onInput: (v) => { p.beta = v; reset(); } });
  steuer.regler({ label: "Länge der Ebene", min: 1, max: 6, step: 0.5, wert: p.laenge, einheit: "m", onInput: (v) => { p.laenge = v; reset(); } });
  steuer.schalter({ label: "gleitenden Klotz zeigen", wert: true, onChange: (v) => { p.gleiten = v; reset(); } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  steuer.text("Beschleunigung a | Zeit bis zum Fuss der Ebene; k = I<sub>S</sub>/(mr²)");
  const anz = steuer.anzeige(KOERPER.map((k, i) => [String(i), `${k.name.replace(/ \(.*\)/, "")}, k = ${bruch(k.k)}`]).concat([["g", "Klotz, k = 0"]]));

  function schritt(dt) {
    t += dt;
    let alle = true;
    s = s.map((_, i) => {
      const a = beschl(i), w = 0.5 * a * t * t;
      if (w >= p.laenge) { if (ziel[i] == null) ziel[i] = Math.sqrt(2 * p.laenge / a); return p.laenge; }
      alle = false;
      return w;
    });
    if (alle) schleife.stop();
  }

  function zeichnen() {
    KOERPER.forEach((k, i) => {
      const a = beschl(i);
      anz[String(i)](`${fmt(a, 2)} m/s² | ${fmt(Math.sqrt(2 * p.laenge / a), 2)} s`);
    });
    anz.g(`${fmt(beschl(KOERPER.length), 2)} m/s² | ${fmt(Math.sqrt(2 * p.laenge / beschl(KOERPER.length)), 2)} s`);

    lw.leeren();
    const c = lw.ctx, b = p.beta * Math.PI / 180;
    const n = KOERPER.length + (p.gleiten ? 1 : 0);
    // Für jeden Körper eine eigene Bahn (übereinander), gleiche Geometrie
    const rand = 20, bahnH = (lw.h - 2 * rand) / n;
    const r = Math.min(16, bahnH * 0.28);
    const breite = lw.w - 2 * rand - 150;
    const skal = Math.min(breite / (p.laenge * Math.cos(b)), (bahnH - 2.4 * r) / Math.max(0.05, p.laenge * Math.sin(b)));
    const F = farben();
    for (let i = 0; i < n; i++) {
      const y0 = rand + i * bahnH + 2.2 * r; // oberer Startpunkt
      const x0 = rand + 6;
      const xe = x0 + skal * p.laenge * Math.cos(b), ye = y0 + skal * p.laenge * Math.sin(b);
      c.strokeStyle = C.hilf; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(xe, ye); c.lineTo(lw.w - rand, ye); c.stroke();
      const si = s[i] * skal;
      const px = x0 + si * Math.cos(b), py = y0 + si * Math.sin(b);
      const nx = Math.sin(b), ny = -Math.cos(b); // Normale (nach oben)
      if (i < KOERPER.length) {
        const cx = px + nx * r, cy = py + ny * r;
        const phi = s[i] / (r / skal); // Rollbedingung v = ω r (Darstellung im gleichen Massstab)
        koerper(c, KOERPER[i].art, cx, cy, r, phi, F[i]);
      } else {
        c.save(); c.translate(px, py); c.rotate(b);
        c.fillStyle = C.koerper; c.strokeStyle = C.hilf; c.lineWidth = 2;
        c.fillRect(-r, -1.6 * r, 2 * r, 1.6 * r); c.strokeRect(-r, -1.6 * r, 2 * r, 1.6 * r);
        c.restore();
      }
      const zt = ziel[i];
      if (zt != null) beschriftung(c, `${fmt(zt, 2)} s`, xe + 2.6 * r + 6, ye - r, F[i], { schrift: "600 13px system-ui" });
    }
    beschriftung(c, `t = ${fmt(t, 2)} s`, lw.w - rand, 12, C.text_2, { ausrichtung: "right", schrift: "12px system-ui" });
  }

  lw.beiGroesse = zeichnen;
  reset();
}

function bruch(k) { return { 0.4: "2/5", 0.5: "1/2", [2 / 3]: "2/3", 1: "1" }[k] ?? fmt(k, 2); }

function koerper(c, art, x, y, r, phi, farbe) {
  c.save();
  c.translate(x, y); c.rotate(phi);
  c.lineWidth = 2; c.strokeStyle = farbe;
  if (art === "kugel" || art === "zylinder") {
    c.fillStyle = C.koerper;
    c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke();
  } else {
    c.lineWidth = art === "ring" ? 3.5 : 3;
    c.beginPath(); c.arc(0, 0, r - 1.5, 0, 7); c.stroke();
  }
  if (art === "kugel" || art === "hohlkugel") {
    c.lineWidth = 1; c.beginPath(); c.ellipse(0, 0, r * 0.98, r * 0.35, 0, 0, 7); c.stroke();
  }
  // Speiche zeigt die Drehung
  c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(r - 2, 0); c.stroke();
  c.restore();
}
