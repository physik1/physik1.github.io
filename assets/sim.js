// Gemeinsame Bausteine der Simulationen: Leinwand, Bedienelemente, Diagramme,
// Integratoren und Animationsschleife. Keine Abhängigkeiten.

// ---------- Farben (aus den CSS-Variablen, folgen hell/dunkel) ----------
export const C = {};
function farbenLesen() {
  const s = getComputedStyle(document.documentElement);
  for (const k of ["ort", "v", "a", "F", "dreh", "energie", "hilf", "koerper", "koerper-rand",
    "text", "text-2", "text-3", "richtig", "linie", "linie-2", "gitter", "flaeche", "flaeche-2", "papier", "akzent"]) {
    C[k.replace("-", "_")] = s.getPropertyValue("--" + k).trim();
  }
}
farbenLesen();
const farbBeobachter = new Set();
addEventListener("p1-design", () => {
  farbenLesen();
  farbBeobachter.forEach((f) => f());
});
export function beiFarbwechsel(f) { farbBeobachter.add(f); }

// ---------- DOM ----------
export function el(tag, attrs = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  for (const k of kinder) if (k != null) e.append(k);
  return e;
}

// Zahl mit fester Anzahl signifikanter Stellen bzw. Nachkommastellen
export function fmt(x, n = 2) {
  if (!isFinite(x)) return "–";
  if (Math.abs(x) >= 1e5 || (Math.abs(x) < 1e-3 && x !== 0)) {
    const [m, e] = x.toExponential(n).split("e");
    return `${m}·10${hoch(+e)}`;
  }
  return x.toFixed(n).replace("-", "−");
}
function hoch(e) {
  const z = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
  return String(e).split("").map((c) => z[c]).join("");
}

// ---------- Grundgerüst einer Simulation ----------
// Erzeugt Kopf, Bühne (für Leinwände) und Steuerfeld im Container.
export function geruest(root, { titel, hinweis } = {}) {
  root.textContent = "";
  if (titel) {
    const t = el("span", { class: "sim-titel" });
    if (root.dataset.nr) t.append(el("span", { class: "n", text: "Simulation " + root.dataset.nr }));
    t.append(titel);
    root.append(el("div", { class: "sim-kopf" }, t,
      hinweis ? el("span", { class: "sim-hinweis", text: hinweis }) : null));
  }
  const buehne = el("div", { class: "sim-buehne" });
  const steuer = el("div", { class: "sim-steuer" });
  root.append(el("div", { class: "sim-koerper" }, buehne, steuer));
  return { buehne, steuer: new Steuerung(steuer) };
}

export class Steuerung {
  constructor(feld) { this.feld = feld; }

  regler({ label, min, max, step, wert, einheit = "", stellen, onInput, anzeige }) {
    const id = "r" + Math.random().toString(36).slice(2, 9);
    const inp = el("input", { type: "range", id, min, max, step, value: wert });
    const out = el("output", { for: id });
    const st = stellen ?? Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
    const zeigen = () => {
      const v = +inp.value;
      out.textContent = anzeige ? anzeige(v) : `${fmt(v, st)}${einheit ? " " + einheit : ""}`;
    };
    inp.addEventListener("input", () => { zeigen(); onInput && onInput(+inp.value); });
    zeigen();
    const lab = el("label", { for: id });
    lab.innerHTML = label;
    this.feld.append(el("div", { class: "regler" }, lab, out, inp));
    return {
      get wert() { return +inp.value; },
      set wert(v) { inp.value = v; zeigen(); },
      element: inp,
    };
  }

  auswahl({ label, optionen, wert, onChange }) {
    const id = "a" + Math.random().toString(36).slice(2, 9);
    const sel = el("select", { id });
    for (const [w, t] of optionen) sel.append(el("option", { value: w, text: t }));
    if (wert != null) sel.value = wert;
    sel.addEventListener("change", () => onChange && onChange(sel.value));
    const lab = el("label", { for: id });
    lab.innerHTML = label;
    this.feld.append(el("div", { class: "auswahl" }, lab, sel));
    return { get wert() { return sel.value; }, set wert(v) { sel.value = v; }, element: sel };
  }

  segment({ label, optionen, wert, onChange }) {
    const box = el("div", { class: "auswahl" });
    if (label) { const l = el("label"); l.innerHTML = label; box.append(l); }
    const seg = el("div", { class: "segment", role: "group" });
    const knoepfe = optionen.map(([w, t]) => {
      const b = el("button", { type: "button", "aria-pressed": String(w === wert) });
      b.innerHTML = t;
      b.addEventListener("click", () => { setze(w); onChange && onChange(w); });
      seg.append(b);
      return [w, b];
    });
    function setze(w) { knoepfe.forEach(([x, b]) => b.setAttribute("aria-pressed", String(x === w))); }
    box.append(seg);
    this.feld.append(box);
    return { setze };
  }

  schalter({ label, wert = false, onChange }) {
    const inp = el("input", { type: "checkbox" });
    inp.checked = wert;
    inp.addEventListener("change", () => onChange && onChange(inp.checked));
    const lab = el("label", { class: "schalter" }, inp);
    lab.append(document.createRange().createContextualFragment(label));
    this.feld.append(lab);
    return { get wert() { return inp.checked; }, set wert(v) { inp.checked = v; } };
  }

  knoepfe(liste) {
    const reihe = el("div", { class: "knopfreihe" });
    const res = liste.map(({ text, primaer, onClick }) => {
      const b = el("button", { class: "knopf" + (primaer ? " primaer" : ""), type: "button", text });
      b.addEventListener("click", onClick);
      reihe.append(b);
      return b;
    });
    this.feld.append(reihe);
    return res;
  }

  // Start/Pause + Zurücksetzen für eine Schleife
  laufKnoepfe(schleife, zuruecksetzen) {
    const [start] = this.knoepfe([
      { text: "Pause", primaer: true, onClick: () => { schleife.umschalten(); } },
      { text: "Zurücksetzen", onClick: () => { zuruecksetzen(); } },
    ]);
    schleife.beiStatus((laeuft) => { start.textContent = laeuft ? "Pause" : "Start"; });
    if (!schleife.eigenesTempo) this.tempoWahl(schleife);
    return start;
  }

  // Wiedergabegeschwindigkeit (Zeitlupe); Messwerte bleiben in echter Zeit
  tempoWahl(schleife) {
    const opt = [[0.25, "0.25×"], [0.5, "0.5×"], [1, "1× Echtzeit"]];
    const seg = this.segment({ label: "Wiedergabe", optionen: opt, wert: schleife.tempo,
      onChange: (w) => { schleife.tempo = w; } });
    this.feld.lastElementChild.classList.add("tempo-wahl");
    return seg;
  }

  // Tabelle mit Messwerten; liefert Setter je Zeile
  anzeige(zeilen) {
    const box = el("div", { class: "anzeige" });
    const setter = {};
    for (const [key, label] of zeilen) {
      const w = el("span", { text: "–" });
      const l = el("span");
      l.innerHTML = label;
      box.append(el("div", {}, l, w));
      setter[key] = (t) => { w.textContent = t; };
    }
    this.feld.append(box);
    return setter;
  }

  text(html, klasse = "sim-hinweis") {
    const p = el("div", { class: klasse });
    p.innerHTML = html;
    this.feld.append(p);
    return p;
  }
}

export function legende(parent, eintraege) {
  const l = el("div", { class: "legende" });
  for (const [farbe, text] of eintraege) {
    const s = el("span");
    s.append(el("i", { style: `background:${farbe}` }));
    s.append(document.createRange().createContextualFragment(text));
    l.append(s);
  }
  parent.append(l);
  return l;
}

// ---------- Leinwand mit HiDPI und automatischer Grösse ----------
export class Leinwand {
  // verhaeltnis = Höhe/Breite; maxHoehe begrenzt auf grossen Bildschirmen
  constructor(parent, { verhaeltnis = 0.56, minHoehe = 220, maxHoehe = 520 } = {}) {
    this.canvas = el("canvas");
    parent.append(this.canvas);
    this.ctx = this.canvas.getContext("2d");
    this.verhaeltnis = verhaeltnis;
    this.minHoehe = minHoehe;
    this.maxHoehe = maxHoehe;
    this.w = 0; this.h = 0;
    this.beiGroesse = null;
    const ro = new ResizeObserver(() => this.anpassen());
    ro.observe(parent);
    this.anpassen();
  }
  anpassen() {
    const par = this.canvas.parentElement;
    const cs = getComputedStyle(par);
    const breite = par.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (breite <= 0) return;
    const w = Math.max(200, breite);
    const h = Math.round(Math.min(this.maxHoehe, Math.max(this.minHoehe, w * this.verhaeltnis)));
    if (w === this.w && h === this.h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.height = h + "px";
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w; this.h = h;
    this.beiGroesse && this.beiGroesse();
  }
  leeren() {
    this.ctx.clearRect(0, 0, this.w, this.h);
  }
  // Zeigerposition in CSS-Pixeln
  zeiger(e) {
    const r = this.canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
}

// ---------- Weltkoordinaten -> Pixel (gleicher Massstab in x und y) ----------
export class Ansicht {
  constructor(lw, { xmin, xmax, ymin, ymax, rand = 30, gleich = true }) {
    Object.assign(this, { lw, xmin, xmax, ymin, ymax, rand, gleich });
    this.berechnen();
  }
  setze(b) { Object.assign(this, b); this.berechnen(); }
  berechnen() {
    const { w, h } = this.lw;
    const r = this.rand;
    const sx = (w - 2 * r) / (this.xmax - this.xmin);
    const sy = (h - 2 * r) / (this.ymax - this.ymin);
    if (this.gleich) {
      const s = Math.min(sx, sy);
      this.sx = this.sy = s;
      this.ox = r + ((w - 2 * r) - s * (this.xmax - this.xmin)) / 2 - s * this.xmin;
      this.oy = h - r - ((h - 2 * r) - s * (this.ymax - this.ymin)) / 2 + s * this.ymin;
    } else {
      this.sx = sx; this.sy = sy;
      this.ox = r - sx * this.xmin;
      this.oy = h - r + sy * this.ymin;
    }
  }
  X(x) { return this.ox + this.sx * x; }
  Y(y) { return this.oy - this.sy * y; }
  inv(px, py) { return [(px - this.ox) / this.sx, (this.oy - py) / this.sy]; }
}

// ---------- Diagramm mit Achsen ----------
export class Diagramm {
  constructor(lw, { xmin, xmax, ymin, ymax, xlabel = "", ylabel = "", rand = [16, 14, 40, 46] }) {
    // rand: oben, rechts, unten, links
    Object.assign(this, { lw, xmin, xmax, ymin, ymax, xlabel, ylabel, rand });
  }
  get x0() { return this.rand[3]; }
  get x1() { return this.lw.w - this.rand[1]; }
  get y0() { return this.lw.h - this.rand[2]; }
  get y1() { return this.rand[0]; }
  X(x) { return this.x0 + (x - this.xmin) / (this.xmax - this.xmin) * (this.x1 - this.x0); }
  Y(y) { return this.y0 - (y - this.ymin) / (this.ymax - this.ymin) * (this.y0 - this.y1); }

  achsen({ xticks, yticks, xfmt = (v) => fmt(v, stellenFuer(xticks)), yfmt = (v) => fmt(v, stellenFuer(yticks)), nullLinie = true } = {}) {
    const c = this.lw.ctx;
    xticks = xticks ?? schritte(this.xmin, this.xmax, Math.max(3, Math.floor((this.x1 - this.x0) / 80)));
    yticks = yticks ?? schritte(this.ymin, this.ymax, Math.max(3, Math.floor((this.y0 - this.y1) / 45)));
    c.save();
    c.lineWidth = 1;
    c.strokeStyle = C.gitter;
    c.beginPath();
    for (const t of xticks) { const x = Math.round(this.X(t)) + .5; c.moveTo(x, this.y0); c.lineTo(x, this.y1); }
    for (const t of yticks) { const y = Math.round(this.Y(t)) + .5; c.moveTo(this.x0, y); c.lineTo(this.x1, y); }
    c.stroke();
    c.strokeStyle = C.text_3;
    c.beginPath();
    c.moveTo(this.x0 + .5, this.y1); c.lineTo(this.x0 + .5, this.y0 + .5); c.lineTo(this.x1, this.y0 + .5);
    if (nullLinie && this.ymin < 0 && this.ymax > 0) {
      const y = Math.round(this.Y(0)) + .5; c.moveTo(this.x0, y); c.lineTo(this.x1, y);
    }
    c.stroke();
    c.fillStyle = C.text_3;
    c.font = SCHRIFT(11);
    c.textAlign = "center"; c.textBaseline = "top";
    for (const t of xticks) c.fillText(xfmt(t), this.X(t), this.y0 + 6);
    c.textAlign = "right"; c.textBaseline = "middle";
    for (const t of yticks) c.fillText(yfmt(t), this.x0 - 7, this.Y(t));
    c.restore();
    formelText(c, this.xlabel, this.x1, this.y0 + 27, { farbe: C.text_2, ausrichtung: "right", groesse: 13 });
    formelText(c, this.ylabel, this.x0 + 7, this.y1 + 8, { farbe: C.text_2, ausrichtung: "left", groesse: 13 });
  }

  kurve(xs, ys, farbe, breite = 2, strich = null) {
    const c = this.lw.ctx;
    c.save();
    c.beginPath();
    c.rect(this.x0, this.y1 - 2, this.x1 - this.x0, this.y0 - this.y1 + 4);
    c.clip();
    c.strokeStyle = farbe; c.lineWidth = breite; c.lineJoin = "round";
    if (strich) c.setLineDash(strich);
    c.beginPath();
    let erst = true;
    for (let i = 0; i < xs.length; i++) {
      if (!isFinite(ys[i])) { erst = true; continue; }
      const X = this.X(xs[i]), Y = this.Y(ys[i]);
      if (erst) { c.moveTo(X, Y); erst = false; } else c.lineTo(X, Y);
    }
    c.stroke();
    c.restore();
  }

  funktion(f, farbe, breite = 2, n = 300, strich = null) {
    const xs = [], ys = [];
    for (let i = 0; i <= n; i++) { const x = this.xmin + (this.xmax - this.xmin) * i / n; xs.push(x); ys.push(f(x)); }
    this.kurve(xs, ys, farbe, breite, strich);
  }

  punkt(x, y, farbe, r = 5) {
    const c = this.lw.ctx;
    c.fillStyle = farbe;
    c.beginPath(); c.arc(this.X(x), this.Y(y), r, 0, 2 * Math.PI); c.fill();
  }
}

function stellenFuer(ticks) {
  if (!ticks || ticks.length < 2) return 1;
  const d = Math.abs(ticks[1] - ticks[0]);
  return Math.max(0, -Math.floor(Math.log10(d) + 1e-9));
}

// «Schöne» Teilstriche
export function schritte(a, b, n = 5) {
  const roh = (b - a) / n;
  const p = Math.pow(10, Math.floor(Math.log10(roh)));
  const m = roh / p;
  const s = (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p;
  const out = [];
  for (let t = Math.ceil(a / s - 1e-9) * s; t <= b + 1e-9 * s; t += s) out.push(Math.abs(t) < 1e-12 * s ? 0 : +t.toPrecision(12));
  return out;
}

// ---------- Zeichenhilfen ----------
export function pfeil(c, x0, y0, x1, y1, farbe, breite = 2.4, kopf = 9) {
  const dx = x1 - x0, dy = y1 - y0;
  const L = Math.hypot(dx, dy);
  if (L < 1) return;
  const k = Math.min(kopf, L * 0.6);
  const ux = dx / L, uy = dy / L;
  c.save();
  c.strokeStyle = farbe; c.fillStyle = farbe; c.lineWidth = breite; c.lineCap = "round";
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - ux * k * 0.8, y1 - uy * k * 0.8); c.stroke();
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x1 - ux * k - uy * k * 0.45, y1 - uy * k + ux * k * 0.45);
  c.lineTo(x1 - ux * k + uy * k * 0.45, y1 - uy * k - ux * k * 0.45);
  c.closePath(); c.fill();
  c.restore();
}

export function kreis(c, x, y, r, fuellung, rand, breite = 1.5) {
  c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI);
  if (fuellung) { c.fillStyle = fuellung; c.fill(); }
  if (rand) { c.strokeStyle = rand; c.lineWidth = breite; c.stroke(); }
}

export const SCHRIFT = (px, gewicht = 450) => `${gewicht} ${px}px "Inter Variable", Inter, system-ui, sans-serif`;
export const SERIF_KURSIV = (px) => `italic 400 ${px}px "Source Serif 4 Variable", Georgia, serif`;
export const SERIF = (px) => `400 ${px}px "Source Serif 4 Variable", Georgia, serif`;

// Einfacher Formelsatz auf der Leinwand: einzelne Buchstaben (lateinisch und
// griechisch) kursiv in Serifenschrift, Wörter und Zahlen aufrecht.
// _x bzw. _{xy} tiefgestellt, ^x bzw. ^{xy} hochgestellt.
export function formelText(c, text, x, y, { farbe = C.text, ausrichtung = "left", groesse = 14, basis = "middle" } = {}) {
  const teile = [];
  let i = 0;
  const gruppe = () => {
    if (text[i] === "{") { const e = text.indexOf("}", i); const g = text.slice(i + 1, e); i = e + 1; return g; }
    return text[i++];
  };
  while (i < text.length) {
    const ch = text[i];
    if (ch === "_" || ch === "^") { i++; teile.push({ t: gruppe(), lage: ch === "_" ? "tief" : "hoch" }); continue; }
    let j = i;
    if (/[A-Za-zÄÖÜäöü]/.test(ch)) { while (j < text.length && /[A-Za-zÄÖÜäöü]/.test(text[j])) j++; }
    else j = i + 1;
    teile.push({ t: text.slice(i, j), lage: "" });
    i = j;
  }
  const stuecke = teile.map((p) => {
    const gr = p.lage ? groesse * 0.72 : groesse;
    const tok = [];
    // in Teilstücken mehrere Zeichen getrennt behandeln (z. B. «st» aufrecht, «0» aufrecht)
    const re = /[A-Za-zÄÖÜäöü]+|./g;
    let m;
    while ((m = re.exec(p.t))) {
      const w = m[0];
      const einzeln = w.length === 1 && /[A-Za-z\u0370-\u03FF]/.test(w) && !p.lage;
      const f = (w.length === 1 && /[A-Za-z]/.test(w) && p.lage) ? SERIF_KURSIV(gr * 1.1) : (einzeln || /^[\u0370-\u03FF]$/.test(w)) ? SERIF_KURSIV(gr * 1.12) : SCHRIFT(gr);
      c.font = f;
      tok.push({ w, f, b: c.measureText(w).width });
    }
    return { tok, dy: p.lage === "tief" ? groesse * 0.32 : p.lage === "hoch" ? -groesse * 0.42 : 0 };
  });
  let breite = 0;
  for (const s of stuecke) for (const t of s.tok) breite += t.b;
  let px = ausrichtung === "right" ? x - breite : ausrichtung === "center" ? x - breite / 2 : x;
  c.save();
  c.fillStyle = farbe; c.textAlign = "left"; c.textBaseline = basis;
  for (const s of stuecke) for (const t of s.tok) { c.font = t.f; c.fillText(t.w, px, y + s.dy); px += t.b; }
  c.restore();
  return breite;
}

// Ziehen mit Maus oder Finger. treffer(x, y) entscheidet, ob ein Ziehen beginnt.
export function ziehbar(lw, { treffer, bewegen, ende }) {
  const cv = lw.canvas;
  cv.classList.add("ziehbar");
  let aktiv = false;
  cv.addEventListener("pointerdown", (e) => {
    const [x, y] = lw.zeiger(e);
    if (!treffer(x, y)) return;
    aktiv = true; cv.setPointerCapture(e.pointerId); e.preventDefault();
    bewegen(x, y);
  });
  cv.addEventListener("pointermove", (e) => { if (aktiv) { const [x, y] = lw.zeiger(e); bewegen(x, y); } });
  const stop = () => { if (aktiv) { aktiv = false; ende && ende(); } };
  cv.addEventListener("pointerup", stop);
  cv.addEventListener("pointercancel", stop);
}

// Energiebalken: liste = [[label, wert, farbe], …], skala = Wert für volle Höhe
export function energieBalken(c, x, y, b, h, liste, skala, { titel } = {}) {
  const n = liste.length, lueck = 10, bb = (b - lueck * (n - 1)) / n;
  c.save();
  c.strokeStyle = C.linie_2; c.lineWidth = 1;
  c.beginPath(); c.moveTo(x - 4, y + h + .5); c.lineTo(x + b + 4, y + h + .5); c.stroke();
  liste.forEach(([label, wert, farbe], i) => {
    const xi = x + i * (bb + lueck);
    const hi = Math.max(0, Math.min(1.08, wert / skala)) * h;
    c.fillStyle = farbe; c.globalAlpha = 0.85;
    c.fillRect(xi, y + h - hi, bb, hi);
    c.globalAlpha = 1;
    formelText(c, label, xi + bb / 2, y + h + 13, { farbe: C.text_2, ausrichtung: "center", groesse: 12 });
  });
  if (titel) { c.font = SCHRIFT(11, 550); c.fillStyle = C.text_3; c.textAlign = "left"; c.textBaseline = "top"; c.fillText(titel, x - 4, y - 16); }
  c.restore();
}

export function beschriftung(c, text, x, y, farbe, { ausrichtung = "left", basis = "middle", schrift = SCHRIFT(12) } = {}) {
  c.save();
  c.font = schrift; c.fillStyle = farbe; c.textAlign = ausrichtung; c.textBaseline = basis;
  c.fillText(text, x, y);
  c.restore();
}

// Feder als Zickzack zwischen zwei Punkten
export function feder(c, x0, y0, x1, y1, { windungen = 10, breite = 8, farbe = C.hilf, ende = 8 } = {}) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
  if (L < 1) return;
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const e = Math.min(ende, L / 4);
  c.save();
  c.strokeStyle = farbe; c.lineWidth = 1.6; c.lineJoin = "round";
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(x0 + ux * e, y0 + uy * e);
  const n = windungen * 2;
  for (let i = 1; i < n; i++) {
    const s = e + (L - 2 * e) * i / n;
    const q = (i % 2 ? 1 : -1) * breite;
    c.lineTo(x0 + ux * s + nx * q, y0 + uy * s + ny * q);
  }
  c.lineTo(x1 - ux * e, y1 - uy * e);
  c.lineTo(x1, y1);
  c.stroke();
  c.restore();
}

// ---------- Integratoren ----------
// Klassisches Runge-Kutta-Verfahren 4. Ordnung für y' = f(t, y), y als Array
export function rk4(f, t, y, h) {
  const n = y.length;
  const k1 = f(t, y);
  const y2 = new Array(n); for (let i = 0; i < n; i++) y2[i] = y[i] + h / 2 * k1[i];
  const k2 = f(t + h / 2, y2);
  const y3 = new Array(n); for (let i = 0; i < n; i++) y3[i] = y[i] + h / 2 * k2[i];
  const k3 = f(t + h / 2, y3);
  const y4 = new Array(n); for (let i = 0; i < n; i++) y4[i] = y[i] + h * k3[i];
  const k4 = f(t + h, y4);
  const out = new Array(n);
  for (let i = 0; i < n; i++) out[i] = y[i] + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return out;
}

// ---------- Animationsschleife ----------
// schritt(dt) wird mit der verstrichenen Echtzeit in s aufgerufen (begrenzt),
// zeichnen() danach. Läuft nur, solange die Simulation sichtbar ist.
// tempo: Wiedergabefaktor (Standard ruhige Zeitlupe). Die Simulation rechnet
// in Simulationszeit, gemessene Zeiten (z. B. Perioden) bleiben physikalisch.
export class Schleife {
  // Standard aus den Einstellungen der Website (0.25, 0.5 oder 1), sonst ruhige Zeitlupe
  static STANDARD = (() => { try { const t = +JSON.parse(localStorage.getItem("p1-einstellungen"))?.tempo; return [0.25, 0.5, 1].includes(t) ? t : 0.5; } catch { return 0.5; } })();
  constructor(root, schritt, zeichnen, { tempo = Schleife.STANDARD, eigenesTempo = false } = {}) {
    this.schritt = schritt; this.zeichnen = zeichnen;
    this.tempo = tempo; this.eigenesTempo = eigenesTempo;
    this.laeuft = true; this.sichtbar = false; this.tAlt = null;
    this.statusBeobachter = [];
    this.raf = null;
    new IntersectionObserver((e) => {
      this.sichtbar = e[0].isIntersecting;
      this.planen();
    }, { rootMargin: "100px" }).observe(root);
    document.addEventListener("visibilitychange", () => this.planen());
  }
  planen() {
    const soll = this.laeuft && this.sichtbar && !document.hidden;
    if (soll && this.raf == null) {
      this.tAlt = null;
      this.raf = requestAnimationFrame((t) => this.bild(t));
    }
  }
  bild(t) {
    this.raf = null;
    if (!(this.laeuft && this.sichtbar && !document.hidden)) return;
    const dt = this.tAlt == null ? 0 : Math.min(0.05, (t - this.tAlt) / 1000);
    this.tAlt = t;
    this.schritt(dt * this.tempo);
    this.zeichnen();
    this.raf = requestAnimationFrame((tt) => this.bild(tt));
  }
  start() { this.laeuft = true; this.meldeStatus(); this.planen(); }
  stop() { this.laeuft = false; this.meldeStatus(); }
  umschalten() { this.laeuft ? this.stop() : this.start(); }
  beiStatus(f) { this.statusBeobachter.push(f); f(this.laeuft); }
  meldeStatus() { this.statusBeobachter.forEach((f) => f(this.laeuft)); }
}
