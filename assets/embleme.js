// Ruhige Leitbilder für Kapitelköpfe und Startseite: je Kapitel ein Mechanismus,
// mit dünnen Linien gezeichnet und langsam bewegt. Keine Bedienung.
// <div class="emblem" data-emblem="wurf" data-ton="dunkel|hell"></div>

const TON = {
  dunkel: { linie: "rgba(255,255,255,0.86)", fein: "rgba(255,255,255,0.22)", zart: "rgba(255,255,255,0.10)", text: "rgba(255,255,255,0.62)",
    ort: "#6ea8ff", v: "#52d394", a: "#ffa552", F: "#ff6f73", dreh: "#c290ff", energie: "#4fd3cf", flaeche: "rgba(255,255,255,0.06)" },
  hell: { linie: "#1d1d1f", fein: "rgba(0,0,0,0.20)", zart: "rgba(0,0,0,0.07)", text: "rgba(0,0,0,0.55)",
    ort: "#1c5496", v: "#16804a", a: "#d67014", F: "#be202c", dreh: "#76328c", energie: "#00807f", flaeche: "rgba(0,0,0,0.04)" },
};
const SCHRIFT = '500 12px "Inter Variable", Inter, system-ui, sans-serif';

function pfeil(c, x0, y0, x1, y1, farbe, b = 1.6, k = 7) {
  const w = Math.atan2(y1 - y0, x1 - x0);
  c.strokeStyle = farbe; c.fillStyle = farbe; c.lineWidth = b;
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - Math.cos(w) * k * 0.6, y1 - Math.sin(w) * k * 0.6); c.stroke();
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - k * Math.cos(w - 0.4), y1 - k * Math.sin(w - 0.4)); c.lineTo(x1 - k * Math.cos(w + 0.4), y1 - k * Math.sin(w + 0.4)); c.closePath(); c.fill();
}
function punkt(c, x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); }
function linie(c, pts, farbe, b = 1, strich) { c.strokeStyle = farbe; c.lineWidth = b; c.setLineDash(strich || []); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.setLineDash([]); }

// ---------------------------------------------------------------- Leitbilder
const BILDER = {
  // Startseite: Bahn in einem leicht gestörten Zentralpotential, Periheldrehung
  titel(c, W, H, t, T) {
    const breit = W > 760, cx = breit ? W * 0.66 : W * 0.5, cy = breit ? H * 0.46 : H * 0.5, p = Math.min(W * (breit ? 0.17 : 0.22), H * 0.3), e = 0.62, k = 0.915;
    const phiMax = 2 * Math.PI * 14, phiNow = (t * 0.55 + 30) % (phiMax + 6);
    const pts = [];
    for (let ph = 0; ph <= Math.min(phiNow, phiMax); ph += 0.02) { const r = p / (1 + e * Math.cos(k * ph)); pts.push([cx + r * Math.cos(ph), cy - r * Math.sin(ph) * 0.9]); }
    c.globalAlpha = 1; linie(c, pts, T.fein, 1);
    const n = Math.min(pts.length, 260); linie(c, pts.slice(-n), T.linie, 1.4);
    punkt(c, cx, cy, 4, T.a);
    if (pts.length) { const [x, y] = pts[pts.length - 1]; punkt(c, x, y, 4.5, T.ort); }
  },

  // 1 Einführung: Grössenordnungen auf logarithmischer Skala
  groessen(c, W, H, t, T) {
    const lo = -15, hi = 27, x0 = W * 0.07, x1 = W * 0.93, y = H * 0.55;
    const X = (e) => x0 + (e - lo) / (hi - lo) * (x1 - x0);
    linie(c, [[x0, y], [x1, y]], T.linie, 1.2);
    c.font = SCHRIFT; c.textAlign = "center"; c.textBaseline = "top";
    for (let e = lo; e <= hi; e++) {
      const gross = e % 5 === 0;
      linie(c, [[X(e), y - (gross ? 8 : 4)], [X(e), y + (gross ? 8 : 4)]], gross ? T.linie : T.fein, 1);
      if (gross && (!(W < 640) || e % 10 === 0)) { c.fillStyle = T.text; c.fillText(`10${hochz(e)} m`, X(e), y + 14); }
    }
    const dinge = [["Proton", -15], ["Atom", -10], ["Virus", -7], ["Haar", -4], ["Mensch", 0.25], ["Matterhorn", 3.65], ["Erde", 7.1], ["Sonne", 9.14], ["Erdbahn", 11.5], ["Lichtjahr", 15.98], ["Milchstrasse", 21], ["Universum", 26.9]];
    const cur = lo + ((t * 1.1) % (hi - lo + 4)) - 2;
    const schmal = W < 640;
    dinge.forEach(([n, e], i) => {
      if (schmal && ![1, 4, 6, 9, 11].includes(i)) { punkt(c, X(e), y, 2.5, T.linie); return; }
      const nah = Math.max(0, 1 - Math.abs(e - cur) / 2.2);
      const yy = schmal ? y - 30 : i % 2 ? y - 34 : y - 58;
      linie(c, [[X(e), y - 3], [X(e), yy + 8]], T.fein, 1);
      c.fillStyle = nah > 0 ? T.linie : T.text; c.textBaseline = "bottom";
      c.font = nah > 0.3 ? '600 13px "Inter Variable", Inter, sans-serif' : SCHRIFT;
      const bw = c.measureText(n).width / 2 + 4; c.fillText(n, Math.min(W - bw, Math.max(bw, X(e))), yy + 4);
      punkt(c, X(e), y, 2.5 + 2.5 * nah, nah > 0 ? T.a : T.linie);
    });
    if (cur >= lo && cur <= hi) { linie(c, [[X(cur), y - 70], [X(cur), y + 34]], T.ort, 1.2); }
  },

  // 2 Kinematik: Wurfparabeln gleicher Anfangsgeschwindigkeit und ihre Hüllkurve
  wurf(c, W, H, t, T) {
    const ox = W * 0.06, oy = H * 0.86, Lx = W * 0.86, s = Lx; // Reichweite bei 45° = s
    const Hmax = Math.min(H * 0.74, s * 0.5);
    const sy = Hmax / (s * 0.5); // vertikale Skalierung, damit alles passt
    const bahn = (al) => { const pts = []; const R = s * Math.sin(2 * al); for (let i = 0; i <= 80; i++) { const x = R * i / 80; const y = x * Math.tan(al) - x * x / (s * 2 * Math.cos(al) ** 2) * 1; pts.push([ox + x, oy - y * sy]); } return pts; };
    linie(c, [[ox - 10, oy], [W * 0.97, oy]], T.fein, 1);
    const huelle = []; for (let i = 0; i <= 100; i++) { const x = s * i / 100; huelle.push([ox + x, oy - (s / 2 - x * x / (2 * s)) * sy]); }
    linie(c, huelle, T.fein, 1, [4, 5]);
    const winkel = []; for (let a = 15; a <= 80; a += 7.5) winkel.push(a * Math.PI / 180);
    winkel.forEach((al) => linie(c, bahn(al), T.zart.replace("0.10", "0.30").replace("0.07", "0.25"), 1));
    const zyklus = 4.2, k = Math.floor(t / zyklus) % winkel.length, al = winkel[k], u = (t % zyklus) / (zyklus * 0.85);
    const pts = bahn(al), n = Math.min(pts.length - 1, Math.floor(Math.min(1, u) * (pts.length - 1)));
    linie(c, pts.slice(0, n + 1), T.ort, 1.8);
    const [x, y] = pts[n], [xa, ya] = pts[Math.max(0, n - 1)], [xb, yb] = pts[Math.min(pts.length - 1, n + 1)];
    const d = Math.hypot(xb - xa, yb - ya) || 1;
    pfeil(c, x, y, x + (xb - xa) / d * 46, y + (yb - ya) / d * 46, T.v);
    pfeil(c, x, y, x, y + 30, T.a);
    punkt(c, x, y, 4.5, T.linie);
  },

  // 3 Dynamik: Newtons Kanone, Bahnen um die Erde
  kanone(c, W, H, t, T) {
    const cx = W * 0.5, cy = H * 0.52, R = H * (W < 640 ? 0.25 : 0.2), r0 = R * 1.1;
    c.fillStyle = T.flaeche; c.beginPath(); c.arc(cx, cy, R, 0, 2 * Math.PI); c.fill();
    c.strokeStyle = T.fein; c.lineWidth = 1; c.stroke();
    const fakt = [0.55, 0.7, 0.82, 0.92, 1, 1.12];
    const bahnen = fakt.map((f) => { // Integration in Einheiten GM = 1, r0 = 1
      let x = 0, y = 1, vx = f, vy = 0; const pts = [[x, y]]; const h = 0.004;
      for (let i = 0; i < 6000; i++) { const r3 = Math.hypot(x, y) ** 3; vx -= x / r3 * h; vy -= y / r3 * h; x += vx * h; y += vy * h; pts.push([x, y]); if (Math.hypot(x, y) < R / r0 || (i > 50 && Math.hypot(x, y - 1) < 0.004)) break; }
      return pts;
    });
    const P = ([x, y]) => [cx + x * r0, cy - y * r0];
    bahnen.forEach((b, i) => linie(c, b.map(P), i === 4 ? T.fein : T.zart.replace("0.10", "0.32").replace("0.07", "0.28"), 1));
    const b = bahnen[5], k = Math.floor((t * 160) % b.length), [x, y] = P(b[k]);
    linie(c, b.slice(Math.max(0, k - 180), k + 1).map(P), T.ort, 1.8);
    const [xc, yc] = [x - cx, y - cy], d = Math.hypot(xc, yc);
    pfeil(c, x, y, x - xc / d * 34, y - yc / d * 34, T.F);
    punkt(c, x, y, 4.5, T.linie);
    linie(c, [[cx, cy - R], [cx, cy - r0]], T.linie, 2);
  },

  // 4 Erhaltungsgrössen: Keplerellipse, in gleichen Zeiten gleiche Flächen
  kepler(c, W, H, t, T) {
    const e = 0.62, a = Math.min(W * 0.3, H * 0.42 / Math.sqrt(1 - e * e)), b = a * Math.sqrt(1 - e * e);
    const fx = W * 0.5 + a * e * 0.5, fy = H * 0.5, cx = fx - a * e;
    const lage = (M) => { let E = M; for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return [cx + a * Math.cos(E), fy - b * Math.sin(E)]; };
    const n = 12;
    for (let k = 0; k < n; k++) {
      c.fillStyle = k % 2 ? T.flaeche : (T === TON.dunkel ? "rgba(79,211,207,0.16)" : "rgba(0,128,127,0.10)");
      c.beginPath(); c.moveTo(fx, fy);
      for (let j = 0; j <= 20; j++) { const [x, y] = lage(2 * Math.PI * (k + j / 20) / n); c.lineTo(x, y); }
      c.closePath(); c.fill();
    }
    const ell = []; for (let j = 0; j <= 200; j++) ell.push(lage(2 * Math.PI * j / 200));
    linie(c, ell, T.fein, 1.2);
    for (let k = 0; k < n; k++) { const [x, y] = lage(2 * Math.PI * k / n); linie(c, [[fx, fy], [x, y]], T.fein, 1); }
    const M = (t * 0.45) % (2 * Math.PI), [x, y] = lage(M), [x2, y2] = lage(M + 0.01);
    const v = Math.hypot(x2 - x, y2 - y) * 4.2;
    pfeil(c, x, y, x + (x2 - x) * 4.2 * 9, y + (y2 - y) * 4.2 * 9, T.v);
    void v;
    punkt(c, fx, fy, 6, T.a); punkt(c, x, y, 4.5, T.linie);
  },

  // 5 Starre Körper: rollendes Rad, Zykloiden von Punkten auf und im Rad
  rad(c, W, H, t, T) {
    const R = H * 0.24, yb = H * 0.8, spur = W + 4 * R;
    const xs = ((t * R * 0.9) % spur) - 2 * R, phi = xs / R;
    linie(c, [[0, yb], [W, yb]], T.fein, 1);
    const punkte = [[1, T.ort], [0.55, T.dreh]];
    punkte.forEach(([q, f]) => {
      const pts = [];
      for (let x = -2 * R; x <= xs; x += 3) { const p = x / R; pts.push([x + q * R * Math.sin(-p + Math.PI), yb - R - q * R * Math.cos(-p + Math.PI)]); }
      linie(c, pts, f, 1.5);
    });
    c.strokeStyle = T.linie; c.lineWidth = 1.5; c.beginPath(); c.arc(xs, yb - R, R, 0, 2 * Math.PI); c.stroke();
    for (let k = 0; k < 6; k++) { const w = -phi + k * Math.PI / 3; linie(c, [[xs, yb - R], [xs + R * Math.sin(w), yb - R - R * Math.cos(w)]], T.fein, 1); }
    punkte.forEach(([q, f]) => punkt(c, xs + q * R * Math.sin(-phi + Math.PI), yb - R - q * R * Math.cos(-phi + Math.PI), 4, f));
    punkt(c, xs, yb - R, 3, T.linie);
    pfeil(c, xs, yb - R, xs + 50, yb - R, T.v);
  },

  // 6 Schwingungen: gedämpfter Oszillator im Phasenraum und als Zeitverlauf
  schwingung(c, W, H, t, T) {
    const d = 0.13, w = 2.2, per = 22, tt = t % per;
    const x = (s) => Math.exp(-d * s) * Math.cos(w * s), v = (s) => -Math.exp(-d * s) * (d * Math.cos(w * s) + w * Math.sin(w * s));
    const pr = Math.min(H * 0.38, W * 0.16), pcx = W * 0.2, pcy = H * 0.5;
    linie(c, [[pcx - pr * 1.15, pcy], [pcx + pr * 1.15, pcy]], T.zart.replace("0.10", "0.3").replace("0.07", "0.25"), 1);
    linie(c, [[pcx, pcy - pr * 1.1], [pcx, pcy + pr * 1.1]], T.zart.replace("0.10", "0.3").replace("0.07", "0.25"), 1);
    const ph = []; for (let s = 0; s <= tt; s += 0.02) ph.push([pcx + pr * x(s), pcy - pr * v(s) / w]);
    linie(c, ph, T.dreh, 1.5);
    if (ph.length) punkt(c, ...ph[ph.length - 1], 4.5, T.linie);
    c.font = SCHRIFT; c.fillStyle = T.text; c.textAlign = "left"; c.textBaseline = "middle";
    c.fillText("x", pcx + pr * 1.18, pcy); c.fillText("v/ω", pcx + 6, pcy - pr * 1.08);
    const x0 = W * 0.42, x1 = W * 0.96, A = H * 0.36;
    linie(c, [[x0, pcy], [x1, pcy]], T.zart.replace("0.10", "0.3").replace("0.07", "0.25"), 1);
    const hu = []; const hd = []; for (let s = 0; s <= per; s += 0.1) { const X = x0 + (x1 - x0) * s / per; hu.push([X, pcy - A * Math.exp(-d * s)]); hd.push([X, pcy + A * Math.exp(-d * s)]); }
    linie(c, hu, T.fein, 1, [4, 5]); linie(c, hd, T.fein, 1, [4, 5]);
    const kurve = []; for (let s = 0; s <= tt; s += 0.03) kurve.push([x0 + (x1 - x0) * s / per, pcy - A * x(s)]);
    linie(c, kurve, T.ort, 1.6);
    if (kurve.length) punkt(c, ...kurve[kurve.length - 1], 4, T.linie);
    c.fillText("t", x1 + 6, pcy);
  },

  // 7 Thermodynamik: Isothermen, Adiabaten und ein Kreisprozess in der pV-Ebene
  kreisprozess(c, W, H, t, T) {
    // Carnot-Prozess eines einatomigen idealen Gases (κ = 5/3), Einheiten mit nR = 1.
    // Links das p-V-Diagramm, rechts (bei genug Breite) der Energiefluss der Maschine.
    const breit = W > H * 2.2;
    const sx = breit ? Math.min(W * 0.5, H * 1.3) : W * 0.8, sy = H * 0.8;
    const x0 = breit ? W * 0.06 : W * 0.1, y0 = H * 0.9, kap = 5 / 3, Vmax = 7.8, pmax = 8.6;
    const P = (V, p) => [x0 + sx * V / Vmax, y0 - sy * p / pmax];
    linie(c, [[x0, y0], [x0 + sx * 1.02, y0]], T.fein, 1); linie(c, [[x0, y0], [x0, y0 - sy * 1.02]], T.fein, 1);
    c.font = SCHRIFT; c.fillStyle = T.text; c.textAlign = "left"; c.textBaseline = "middle";
    c.fillText("V", x0 + sx * 1.04, y0); c.fillText("p", x0 - 4, y0 - sy * 1.06);
    c.save(); c.beginPath(); c.rect(x0, y0 - sy * 1.02, sx * 1.02, sy * 1.02); c.clip();
    for (let k = 1; k <= 8; k++) { const pts = []; for (let V = 0.2; V <= Vmax; V += 0.03) pts.push(P(V, 1.4 * k / V)); linie(c, pts, T.zart.replace("0.10", "0.20").replace("0.07", "0.14"), 1); }
    const Th = 8, Tt = 4, Va = 1, Vb = 2.6;
    const f = (Th / Tt) ** (1 / (kap - 1)), Vc = Vb * f, Vd = Va * f;
    const iso = (TT, A, B) => { const q = []; for (let i = 0; i <= 60; i++) { const V = A + (B - A) * i / 60; q.push([V, TT / V]); } return q; };
    const adi = (A, pA, B) => { const q = []; for (let i = 0; i <= 60; i++) { const V = A + (B - A) * i / 60; q.push([V, pA * (A / V) ** kap]); } return q; };
    const wege = [[iso(Th, Va, Vb), T.F], [adi(Vb, Th / Vb, Vc), T.linie], [iso(Tt, Vc, Vd), T.ort], [adi(Vd, Tt / Vd, Va), T.linie]];
    c.fillStyle = T === TON.dunkel ? "rgba(79,211,207,0.14)" : "rgba(0,128,127,0.10)";
    c.beginPath(); wege.flatMap((w) => w[0]).forEach((q, i) => { const [x, y] = P(...q); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill();
    wege.forEach(([w, farbe]) => linie(c, w.map((q) => P(...q)), farbe, 2));
    c.restore();
    // Punkt: jede Teilstrecke dauert gleich lang, er bleibt auf dem geschlossenen Zyklus
    const dauer = 2.2, phase = (t / dauer) % 4, stufe = Math.floor(phase), u = phase - stufe;
    const weg = wege[stufe][0], q = weg[Math.min(weg.length - 1, Math.round(u * (weg.length - 1)))];
    punkt(c, ...P(...q), 5, T.linie);
    if (!breit) return;
    // Energiefluss: heisses Reservoir, Maschine, kaltes Reservoir
    const mx = W * 0.06 + sx + (W - (W * 0.06 + sx)) * 0.5, oben = H * 0.12, unten = H * 0.88, mitte = H * 0.5, bb = Math.min(220, W * 0.16);
    const kasten = (y, farbe, txt, aktiv) => {
      c.fillStyle = farbe; c.globalAlpha = aktiv ? 0.32 : 0.14; c.beginPath(); c.roundRect(mx - bb / 2, y - 22, bb, 44, 10); c.fill(); c.globalAlpha = 1;
      c.fillStyle = T.linie; c.textAlign = "center"; c.fillText(txt, mx, y);
    };
    kasten(oben, T.F, "heisses Reservoir  T₁", stufe === 0);
    kasten(unten, T.ort, "kaltes Reservoir  T₂", stufe === 2);
    c.strokeStyle = T.fein; c.lineWidth = 1.4; c.beginPath(); c.arc(mx, mitte, 34, 0, 2 * Math.PI); c.stroke();
    c.fillStyle = T.text; c.textAlign = "center"; c.fillText("Gas", mx, mitte);
    const an = (x) => x ? 1 : 0.28;
    c.globalAlpha = an(stufe === 0); pfeil(c, mx, oben + 24, mx, mitte - 38, T.F, 2.4, 9); c.globalAlpha = 1;
    c.globalAlpha = an(stufe === 2); pfeil(c, mx, mitte + 38, mx, unten - 24, T.ort, 2.4, 9); c.globalAlpha = 1;
    c.globalAlpha = an(stufe === 0 || stufe === 1); pfeil(c, mx + 38, mitte, mx + bb * 0.75, mitte, T.energie, 2.4, 9); c.globalAlpha = 1;
    c.fillStyle = T.text; c.textAlign = "left";
    c.fillText("Q₁ zugeführt", mx + 10, (oben + mitte) / 2);
    c.fillText("Q₂ abgegeben", mx + 10, (unten + mitte) / 2);
    c.fillText("Arbeit W = Q₁ − Q₂", mx + 42, mitte - 16);
  },
};
function hochz(e) { const z = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" }; return String(e).split("").map((ch) => z[ch]).join(""); }

// ---------------------------------------------------------------- Laufzeit
export function emblemeStarten() {
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(".emblem[data-emblem]").forEach((box) => {
    const zeichne = BILDER[box.dataset.emblem]; if (!zeichne) return;
    const cv = document.createElement("canvas"); box.append(cv);
    const c = cv.getContext("2d");
    let W = 0, H = 0, sichtbar = false, start = performance.now(), anfrage = 0;
    const T = TON[box.dataset.ton || "dunkel"];
    const groesse = () => { const r = box.getBoundingClientRect(), d = devicePixelRatio || 1; W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); c.setTransform(d, 0, 0, d, 0, 0); bild(); };
    const bild = () => { c.clearRect(0, 0, W, H); if (W > 0) zeichne(c, W, H, ruhig ? 30 : (performance.now() - start) / 1000, T); };
    const schleife = () => { bild(); if (sichtbar && !ruhig) anfrage = requestAnimationFrame(schleife); };
    new ResizeObserver(groesse).observe(box);
    new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; cancelAnimationFrame(anfrage); if (sichtbar) schleife(); }).observe(box);
  });
}
