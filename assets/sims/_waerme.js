// Hilfsfunktionen der Thermodynamik-Simulationen (kein eigenständiges Modul für data-sim).
import { C } from "../sim.js";

function hex(h) { const s = h.replace("#", ""); return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)); }

// Farbe zwischen «kalt» (Ort, blau) und «warm» (Kraft, rot); t in [0, 1]
export function tempFarbe(t) {
  t = Math.max(0, Math.min(1, t));
  const a = hex(C.ort), b = hex(C.F);
  const m = a.map((x, i) => Math.round(x + (b[i] - x) * t));
  return `rgb(${m[0]},${m[1]},${m[2]})`;
}

// Balken mit Vorzeichen: liste = [[label, wert, farbe]], skala = Betrag für halbe Höhe
export function vorzeichenBalken(c, x, y, b, h, liste, skala, formelText, { titel } = {}) {
  const n = liste.length, lueck = 12, bb = (b - lueck * (n - 1)) / n, y0 = y + h / 2;
  c.save();
  c.strokeStyle = C.linie_2; c.lineWidth = 1;
  c.beginPath(); c.moveTo(x - 4, y0 + 0.5); c.lineTo(x + b + 4, y0 + 0.5); c.stroke();
  liste.forEach(([label, wert, farbe], i) => {
    const xi = x + i * (bb + lueck);
    const hi = Math.max(-1.05, Math.min(1.05, wert / skala)) * h / 2;
    c.fillStyle = farbe; c.globalAlpha = 0.85;
    c.fillRect(xi, hi >= 0 ? y0 - hi : y0, bb, Math.abs(hi));
    c.globalAlpha = 1;
    formelText(c, label, xi + bb / 2, y + h + 14, { farbe: C.text_2, ausrichtung: "center", groesse: 13 });
  });
  if (titel) formelText(c, titel, x - 4, y - 12, { farbe: C.text_3, groesse: 12 });
  c.restore();
}
