// Zweidimensionales Gas harter Scheiben (elastische Stösse) in einem Kasten.
// Messgrössen: Druck aus dem Impulsübertrag auf die Wände, Geschwindigkeitsverteilung.
// In 2D gilt  ⟨E_kin⟩ = k_B T  (zwei Freiheitsgrade)  und  p A = N k_B T  (ideales Gas).
// Simulationseinheiten: m = 1, Kastenbreite 1.
import { C, el, fmt, geruest, legende, Leinwand, Diagramm, Schleife, kreis } from "../sim.js";

export default function (root) {
  const { buehne, steuer } = geruest(root, {
    titel: "Kinetische Gastheorie",
    hinweis: "2D-Gas harter Scheiben; Simulationseinheiten (m = 1, Kastenbreite 1)",
  });

  const W = 1, H = 0.62;
  const p = { N: 300, kT: 0.05, r: 0.005, start: "gleich" };
  const reihe = el("div", { class: "zweispaltig" });
  const links = el("div"), rechts = el("div");
  reihe.append(links, rechts);
  buehne.append(reihe);
  const lwK = new Leinwand(links, { verhaeltnis: H / W, maxHoehe: 360 });
  const lwH = new Leinwand(rechts, { verhaeltnis: H / W, maxHoehe: 360 });
  legende(buehne, [[C.ort, "Teilchen"], [C.F, "markiertes Teilchen und seine Bahn"], [C.v, "Histogramm |<b>v</b>|"], [C.dreh, "Maxwell-Verteilung (2D) mit k<sub>B</sub>T = ⟨E<sub>kin</sub>⟩"]]);

  let x, y, vx, vy, impuls, tMess, pGlatt, spur, histo, histoN;

  function reset() {
    const N = p.N;
    x = new Float64Array(N); y = new Float64Array(N); vx = new Float64Array(N); vy = new Float64Array(N);
    // Anordnung auf einem Gitter, damit sich keine Scheiben überlappen
    const nx = Math.ceil(Math.sqrt(N * W / H)), ny = Math.ceil(N / nx);
    const v0 = Math.sqrt(2 * p.kT); // ½ v0² = kT
    for (let i = 0; i < N; i++) {
      x[i] = (i % nx + 0.5) * W / nx; y[i] = (Math.floor(i / nx) + 0.5) * H / ny;
      const phi = Math.random() * 2 * Math.PI;
      // «gleich»: alle gleich schnell, zufällige Richtung; «maxwell»: Gaussverteilte Komponenten
      if (p.start === "gleich") { vx[i] = v0 * Math.cos(phi); vy[i] = v0 * Math.sin(phi); }
      else { const s = Math.sqrt(p.kT); vx[i] = s * gauss(); vy[i] = s * gauss(); }
    }
    impuls = 0; tMess = 0; pGlatt = null; spur = []; histo = new Float64Array(30); histoN = 0;
    schleife.start();
    zeichnen();
  }

  steuer.regler({ label: "Teilchenzahl N", min: 20, max: 600, step: 10, wert: p.N, onInput: (v) => { p.N = v; reset(); } });
  steuer.regler({ label: "Temperatur (k<sub>B</sub>T)", min: 0.01, max: 0.15, step: 0.005, wert: p.kT, stellen: 3,
    onInput: (v) => { skalieren(v); } });
  steuer.regler({ label: "Teilchenradius r", min: 0.002, max: 0.014, step: 0.001, wert: p.r, stellen: 3, onInput: (v) => { p.r = v; reset(); } });
  steuer.auswahl({ label: "Anfangszustand", wert: p.start, optionen: [["gleich", "alle gleich schnell"], ["maxwell", "Maxwell-verteilt"]],
    onChange: (v) => { p.start = v; reset(); } });
  const schleife = new Schleife(root, schritt, zeichnen);
  steuer.laufKnoepfe(schleife, reset);
  const anz = steuer.anzeige([
    ["kT", "k<sub>B</sub>T = ⟨E<sub>kin</sub>⟩"],
    ["vrms", "v<sub>rms</sub> = √⟨v²⟩ = √(2k<sub>B</sub>T/m)"],
    ["p", "Druck p (gemessen)"],
    ["ideal", "p A/(N k<sub>B</sub>T)"],
    ["eta", "Flächenanteil der Scheiben"],
  ]);

  // Temperatur ändern: alle Geschwindigkeiten mit demselben Faktor skalieren
  function skalieren(kTneu) {
    const f = Math.sqrt(kTneu / Math.max(1e-9, aktuellesKT()));
    for (let i = 0; i < p.N; i++) { vx[i] *= f; vy[i] *= f; }
    p.kT = kTneu; impuls = 0; tMess = 0; pGlatt = null; histo.fill(0); histoN = 0;
    schleife.start();
  }
  function aktuellesKT() {
    let e = 0;
    for (let i = 0; i < p.N; i++) e += 0.5 * (vx[i] ** 2 + vy[i] ** 2);
    return e / p.N; // 2D: ⟨E_kin⟩ = k_B T
  }

  function schritt(dt) {
    const N = p.N, r = p.r, d = 2 * r;
    const vmax = Math.sqrt(2 * p.kT) * 4;
    const tSim = dt * 0.35; // Zeitraffer der Darstellung
    const nSub = Math.max(1, Math.ceil(tSim * vmax / (0.4 * r)));
    const h = tSim / nSub;
    const zellen = Math.max(1, Math.floor(W / d)), zy = Math.max(1, Math.floor(H / d));
    const kopf = new Int32Array(zellen * zy), naechst = new Int32Array(N);
    for (let sub = 0; sub < nSub; sub++) {
      for (let i = 0; i < N; i++) {
        x[i] += vx[i] * h; y[i] += vy[i] * h;
        // Wände: Impulsübertrag 2 m |v_n|
        if (x[i] < r) { x[i] = 2 * r - x[i]; if (vx[i] < 0) { impuls += -2 * vx[i]; vx[i] = -vx[i]; } }
        else if (x[i] > W - r) { x[i] = 2 * (W - r) - x[i]; if (vx[i] > 0) { impuls += 2 * vx[i]; vx[i] = -vx[i]; } }
        if (y[i] < r) { y[i] = 2 * r - y[i]; if (vy[i] < 0) { impuls += -2 * vy[i]; vy[i] = -vy[i]; } }
        else if (y[i] > H - r) { y[i] = 2 * (H - r) - y[i]; if (vy[i] > 0) { impuls += 2 * vy[i]; vy[i] = -vy[i]; } }
      }
      // Zellenliste für die Nachbarsuche
      kopf.fill(-1);
      for (let i = 0; i < N; i++) {
        const cx = Math.min(zellen - 1, Math.floor(x[i] / W * zellen)), cy = Math.min(zy - 1, Math.floor(y[i] / H * zy));
        const k = cy * zellen + cx; naechst[i] = kopf[k]; kopf[k] = i;
      }
      for (let cy = 0; cy < zy; cy++) for (let cx = 0; cx < zellen; cx++) {
        for (let i = kopf[cy * zellen + cx]; i !== -1; i = naechst[i]) {
          for (let oy = 0; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
            if (oy === 0 && ox < 0) continue;
            const nx = cx + ox, ny = cy + oy;
            if (nx < 0 || nx >= zellen || ny >= zy) continue;
            const start = (ox === 0 && oy === 0) ? naechst[i] : kopf[ny * zellen + nx];
            for (let j = start; j !== -1; j = naechst[j]) stoss(i, j, d);
          }
        }
      }
    }
    tMess += tSim;
    // Druck in 2D: Kraft pro Wandlänge, gemittelt über gleitendes Fenster
    if (tMess > 0.5) {
      const pNeu = impuls / (tMess * 2 * (W + H));
      pGlatt = pGlatt == null ? pNeu : 0.8 * pGlatt + 0.2 * pNeu;
      impuls = 0; tMess = 0;
    }
    // markiertes Teilchen
    spur.push([x[0], y[0]]); if (spur.length > 400) spur.shift();
    // Histogramm (gleitend)
    const vm = histoVmax();
    for (let i = 0; i < N; i++) {
      const b = Math.floor(Math.hypot(vx[i], vy[i]) / vm * histo.length);
      if (b < histo.length) histo[b] += 1;
    }
    histoN += N;
    if (histoN > 40 * N) { for (let k = 0; k < histo.length; k++) histo[k] *= 0.5; histoN *= 0.5; }
  }

  function stoss(i, j, d) {
    const dx = x[j] - x[i], dy = y[j] - y[i];
    const q = dx * dx + dy * dy;
    if (q >= d * d || q === 0) return;
    const L = Math.sqrt(q), nx = dx / L, ny = dy / L;
    const vn = (vx[j] - vx[i]) * nx + (vy[j] - vy[i]) * ny;
    if (vn < 0) {
      // gleiche Massen, elastisch: Normalkomponenten der Geschwindigkeit tauschen
      vx[i] += vn * nx; vy[i] += vn * ny; vx[j] -= vn * nx; vy[j] -= vn * ny;
    }
    const ueber = (d - L) / 2; // Überlappung auflösen
    x[i] -= nx * ueber; y[i] -= ny * ueber; x[j] += nx * ueber; y[j] += ny * ueber;
  }

  const histoVmax = () => 3.2 * Math.sqrt(p.kT);

  function zeichnen() {
    const kT = aktuellesKT();
    anz.kT(fmt(kT, 4));
    anz.vrms(fmt(Math.sqrt(2 * kT), 3));
    anz.p(pGlatt == null ? "misst …" : fmt(pGlatt, 3));
    anz.ideal(pGlatt == null ? "…" : fmt(pGlatt * W * H / (p.N * kT), 3));
    anz.eta(`${fmt(100 * p.N * Math.PI * p.r * p.r / (W * H), 1)} %`);

    {
      const lw = lwK, c = lw.ctx; lw.leeren();
      const s = Math.min((lw.w - 4) / W, (lw.h - 4) / H), ox = (lw.w - s * W) / 2, oy = (lw.h - s * H) / 2;
      c.strokeStyle = C.text_2; c.lineWidth = 2; c.strokeRect(ox, oy, s * W, s * H);
      c.fillStyle = C.ort;
      const rp = Math.max(1.2, p.r * s);
      c.beginPath();
      for (let i = 1; i < p.N; i++) { c.moveTo(ox + x[i] * s + rp, oy + y[i] * s); c.arc(ox + x[i] * s, oy + y[i] * s, rp, 0, 2 * Math.PI); }
      c.fill();
      c.strokeStyle = C.F; c.lineWidth = 1; c.globalAlpha = 0.7; c.beginPath();
      spur.forEach((q, i) => (i ? c.lineTo(ox + q[0] * s, oy + q[1] * s) : c.moveTo(ox + q[0] * s, oy + q[1] * s)));
      c.stroke(); c.globalAlpha = 1;
      kreis(c, ox + x[0] * s, oy + y[0] * s, Math.max(2.5, rp * 1.2), C.F, null);
    }
    {
      const lw = lwH, c = lw.ctx; lw.leeren();
      const vm = histoVmax(), nb = histo.length, db = vm / nb;
      let summe = 0; for (const h of histo) summe += h;
      const dichte = Array.from(histo, (h) => (summe ? h / (summe * db) : 0));
      // 2D-Maxwell: f(v) = (m v / k_BT) exp(−m v² / 2k_BT)
      const f = (v) => v / kT * Math.exp(-v * v / (2 * kT));
      const ymax = 1.35 * Math.max(f(Math.sqrt(kT)), ...dichte);
      const d = new Diagramm(lw, { xmin: 0, xmax: vm, ymin: 0, ymax, xlabel: "|v|", ylabel: "f(|v|)" });
      d.achsen();
      c.fillStyle = C.v; c.globalAlpha = 0.55;
      for (let k = 0; k < nb; k++) {
        const X0 = d.X(k * db) + 0.5, X1 = d.X((k + 1) * db) - 0.5;
        c.fillRect(X0, d.Y(dichte[k]), X1 - X0, d.y0 - d.Y(dichte[k]));
      }
      c.globalAlpha = 1;
      d.funktion(f, C.dreh, 2.2);
    }
  }

  lwK.beiGroesse = lwH.beiGroesse = zeichnen;
  reset();
}

function gauss() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
