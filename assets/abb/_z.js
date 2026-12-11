// Zeichenwerkzeug für die statischen Abbildungen. Alle Masse in CSS-Pixeln.
// Jede Abbildung ist eine Funktion (c, w, h), die bei jeder Grössenänderung neu zeichnet.
import { C, pfeil, kreis, formelText, SCHRIFT, feder } from "../sim.js";
export { C, pfeil, kreis, feder };

// Formel (Buchstaben kursiv, Indizes mit _ und ^)
export function f(c, text, x, y, farbe = C.text, ausr = "left", gr = 15) {
  return formelText(c, text, x, y, { farbe, ausrichtung: ausr, groesse: gr });
}
// Wort in der Bedienschrift
export function t(c, text, x, y, { farbe = C.text_2, ausr = "left", gr = 12.5, gew = 450, basis = "middle" } = {}) {
  c.save(); c.font = SCHRIFT(gr, gew); c.fillStyle = farbe; c.textAlign = ausr; c.textBaseline = basis;
  c.fillText(text, x, y); c.restore();
}
export function linie(c, pts, farbe = C.text, breite = 1.6, strich = null) {
  c.save(); c.strokeStyle = farbe; c.lineWidth = breite; c.lineJoin = "round"; c.lineCap = "round";
  if (strich) c.setLineDash(strich);
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.restore();
}
export function flaeche(c, pts, farbe, alpha = 1, rand = null, breite = 1.4) {
  c.save(); c.globalAlpha = alpha; c.fillStyle = farbe;
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
  c.globalAlpha = 1;
  if (rand) { c.strokeStyle = rand; c.lineWidth = breite; c.stroke(); }
  c.restore();
}
export function rechteck(c, x, y, b, h, fuell, rand = null, r = 0, breite = 1.4) {
  c.save(); c.beginPath();
  if (r) c.roundRect(x, y, b, h, r); else c.rect(x, y, b, h);
  if (fuell) { c.fillStyle = fuell; c.fill(); }
  if (rand) { c.strokeStyle = rand; c.lineWidth = breite; c.stroke(); }
  c.restore();
}
export function punkt(c, x, y, farbe = C.text, r = 3.5) { kreis(c, x, y, r, farbe, null); }
export function bogen(c, x, y, r, a0, a1, farbe = C.text_2, breite = 1.3, gegen = false) {
  c.save(); c.strokeStyle = farbe; c.lineWidth = breite; c.beginPath(); c.arc(x, y, r, a0, a1, gegen); c.stroke(); c.restore();
}
// Kurve aus Funktion in Pixelkoordinaten
export function kurve(c, X, Y, f0, a, b, farbe, breite = 2, strich = null, n = 240) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const s = a + (b - a) * i / n; const v = f0(s); if (isFinite(v)) pts.push([X(s), Y(v)]); }
  linie(c, pts, farbe, breite, strich);
  return pts;
}

// Schematische Achsen mit Pfeilspitzen, ohne Zahlen. Gibt Abbildungen X(x), Y(y) zurück.
// b = {x0, y0, x1, y1} Pixelrahmen der Zeichenfläche; Bereich {xmin,xmax,ymin,ymax}
export function achsen(c, b, bereich, { xl = "", yl = "", farbe = C.text_3, nullX = true } = {}) {
  const { xmin, xmax, ymin, ymax } = bereich;
  const X = (x) => b.x0 + (x - xmin) / (xmax - xmin) * (b.x1 - b.x0);
  const Y = (y) => b.y1 - (y - ymin) / (ymax - ymin) * (b.y1 - b.y0);
  const y0 = nullX && ymin < 0 && ymax > 0 ? Y(0) : b.y1;
  const x0 = xmin < 0 && xmax > 0 ? X(0) : b.x0;
  pfeil(c, b.x0 - 4, y0, b.x1 + 10, y0, farbe, 1.2, 7);
  pfeil(c, x0, b.y1 + 4, x0, b.y0 - 10, farbe, 1.2, 7);
  if (xl) f(c, xl, b.x1 + 8, y0 + 15, C.text_2, "right", 14);
  if (yl) f(c, yl, x0 + 9, b.y0 - 4, C.text_2, "left", 14);
  return { X, Y };
}
// Markierung auf einer Achse (kurzer Strich mit Beschriftung)
export function marke(c, x, y, text, { lage = "unten", farbe = C.text_2 } = {}) {
  linie(c, lage === "unten" ? [[x, y - 3], [x, y + 3]] : [[x - 3, y], [x + 3, y]], C.text_3, 1.2);
  if (lage === "unten") f(c, text, x, y + 14, farbe, "center", 13.5);
  else f(c, text, x - 7, y, farbe, "right", 13.5);
}
// Massstab für Inhalte, die in w×h eingepasst werden sollen (Breite bw, Höhe bh in Modelleinheiten)
export function einpassen(w, h, bw, bh, rand = 14) {
  const s = Math.min((w - 2 * rand) / bw, (h - 2 * rand) / bh);
  return { s, ox: (w - s * bw) / 2, oy: (h - s * bh) / 2 };
}
export const FARBE = () => ({ ort: C.ort, v: C.v, a: C.a, F: C.F, dreh: C.dreh, E: C.energie, hilf: C.hilf, koerper: C.koerper, rand: C.koerper_rand, text: C.text, t2: C.text_2, t3: C.text_3, linie: C.linie_2, flaeche: C.flaeche_2 });
