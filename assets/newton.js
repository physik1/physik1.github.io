// Startseite: Der Apfel fällt vom Baum auf Newton, springt auf die Wiese, die Kamera
// fährt auf den Apfel zu, und er wird zum Logo, dessen Newton-Pendel zu schwingen beginnt.
// Bei reduzierter Bewegung erscheint direkt das fertige Logo (Pendel in Ruhe).

const NS = "http://www.w3.org/2000/svg";
const APFEL = "M32 19.5c-3.2-2.4-8.6-3.6-13.4-1.6C11.3 21 8.6 29.4 10.2 37.6c1.7 8.6 7.3 17.4 13.6 18.6 3.2.6 5.2-1 8.2-1s5 1.6 8.2 1c6.3-1.2 11.9-10 13.6-18.6 1.6-8.2-1.1-16.6-8.4-19.7-4.8-2-10.2-.8-13.4 1.6z";
const BLATT = "M33.6 15.2c.6-4.8 4.6-8.6 11-9.4-.4 5.6-4.6 9.6-11 9.4z";
const STIEL = "M31.6 19.2c.2-4.2-1.2-7.6-4.4-10";
const PIVOT = [19.2, 25.6, 32, 38.4, 44.8], LAENGE = 14.1, AMPL = 32;

const W = 1200, H = 560;
// Stationen: Apfel am Baum, auf Newtons Kopf, auf der Wiese, Logo in der Mitte
const AM_BAUM = [704, 300], KOPF = [704, 342], WIESE = [520, 470], MITTE = [600, 292];
const KLEIN = 0.42, GROSS = 6.6;

const ruhig = () => document.documentElement.hasAttribute("data-ruhig") || matchMedia("(prefers-reduced-motion: reduce)").matches;
const el = (tag, attr = {}, kinder = []) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
  kinder.forEach((k) => e.append(k));
  return e;
};
const lerp = (a, b, t) => a + (b - a) * t;
const klemm = (t) => Math.max(0, Math.min(1, t));
const glatt = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const abschnitt = (t, a, b) => klemm((t - a) / (b - a));

export function newtonIntro(fig) {
  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Ein Apfel fällt vom Baum auf Newton und wird zum Logo mit einem Newton-Pendel." });
  // Landschaft
  const welt = el("g", { class: "hn-welt" }, [
    el("path", { class: "hn-huegel", d: "M0 430 C200 380 380 400 560 420 S900 380 1200 410 V560 H0Z" }),
    el("path", { class: "hn-wiese", d: "M0 468 C260 448 420 470 640 466 S980 452 1200 462 V560 H0Z" }),
    el("rect", { class: "hn-stamm", x: 628, y: 250, width: 30, height: 218, rx: 10 }),
    el("path", { class: "hn-stamm", d: "M650 300 C680 280 700 262 712 236", fill: "none", "stroke-width": 12, "stroke-linecap": "round" }),
    el("g", { class: "hn-krone" }, [[650, 190, 112], [570, 230, 70], [735, 225, 78], [610, 140, 70], [700, 140, 66]].map(([x, y, r]) => el("circle", { cx: x, cy: y, r }))),
    // Newton, an den Stamm gelehnt
    el("g", { class: "hn-newton" }, [
      el("path", { class: "hn-bein", d: "M676 452 L736 440 L758 466", fill: "none", "stroke-width": 15, "stroke-linecap": "round", "stroke-linejoin": "round" }),
      el("path", { class: "hn-rock", d: "M664 458 C660 430 664 400 686 384 C700 376 716 386 716 404 L712 456 Z" }),
      el("path", { class: "hn-arm", d: "M700 398 L726 424 L744 430", fill: "none", "stroke-width": 9, "stroke-linecap": "round", "stroke-linejoin": "round" }),
      el("circle", { class: "hn-peruecke", cx: 694, cy: 364, r: 17 }),
      el("circle", { class: "hn-peruecke", cx: 690, cy: 380, r: 10 }),
      el("circle", { class: "hn-gesicht", cx: 706, cy: 362, r: 12 }),
    ]),
    el("path", { class: "hn-zweig", d: "M704 287 L704 296", "stroke-width": 2, "stroke-linecap": "round" }),
  ]);
  // Apfel = Logo (64er-Koordinaten, Mitte bei 32/36)
  const kugeln = PIVOT.map((x) => el("g", {}, [
    el("path", { d: `M${x} 26.5V${26.5 + LAENGE - 3}`, "stroke-width": 1.5 }),
    el("circle", { cx: x, cy: 26.5 + LAENGE, r: 3, class: "hn-kugel" }),
  ]));
  const pendel = el("g", { class: "hn-pendel" }, [el("path", { d: "M17.6 26.5h28.8", "stroke-width": 2.4 }), ...kugeln]);
  const apfelInnen = el("g", {}, [
    el("path", { d: APFEL, class: "hn-apfel" }), el("path", { d: BLATT, class: "hn-apfel" }),
    el("path", { d: STIEL, class: "hn-stiel", "stroke-width": 2.8, "stroke-linecap": "round", fill: "none" }), pendel,
  ]);
  const apfel = el("g", {}, [apfelInnen]);
  svg.append(welt, apfel);
  fig.prepend(svg);

  const winkel = (i, grad) => kugeln[i].setAttribute("transform", `rotate(${grad} ${PIVOT[i]} 26.5)`);
  const apfelSetzen = ([x, y], s, dreh = 0) => apfel.setAttribute("transform", `translate(${x} ${y}) scale(${s}) rotate(${dreh}) translate(-32 -36)`);
  const pendelPhase = (u) => { // u in Perioden; links aussen bei u = 0.25
    const s = Math.sin(2 * Math.PI * u);
    winkel(0, s > 0 ? -AMPL * s : 0); winkel(4, s < 0 ? -AMPL * s : 0);
  };

  const ENDE_ZOOM = 4300, PERIODE = 2400;
  function bild(t) {
    // 1 Hängen (leichtes Pendeln am Zweig), 2 Fall, 3 Sprung auf die Wiese, 4 Nachhüpfen, 5 Zoom
    let pos = AM_BAUM, s = KLEIN, dreh = Math.sin(t / 260) * 4 * (1 - abschnitt(t, 0, 900));
    if (t > 900) { const u = abschnitt(t, 900, 1330); pos = [AM_BAUM[0], lerp(AM_BAUM[1], KOPF[1], u * u)]; dreh = 0; }
    if (t > 1330) {
      const u = abschnitt(t, 1330, 2150);
      pos = [lerp(KOPF[0], WIESE[0] + 26, u), lerp(KOPF[1], WIESE[1], u) - 120 * 4 * u * (1 - u)];
      dreh = -260 * u;
    }
    if (t > 2150) {
      const u = abschnitt(t, 2150, 2500);
      pos = [lerp(WIESE[0] + 26, WIESE[0], u), WIESE[1] - 18 * 4 * u * (1 - u)]; dreh = lerp(-260, -360, u);
    }
    const z = glatt(abschnitt(t, 2700, ENDE_ZOOM));
    if (t > 2700) {
      pos = [lerp(WIESE[0], MITTE[0], z), lerp(WIESE[1], MITTE[1], z)]; s = lerp(KLEIN, GROSS, z); dreh = -360 * (1 - z);
    }
    apfelSetzen(pos, s, dreh);
    // Kamera fährt mit: die Landschaft wächst um den Landepunkt und verblasst
    const k = 1 + 5 * z;
    welt.setAttribute("transform", `translate(${lerp(WIESE[0], MITTE[0], z)} ${lerp(WIESE[1], MITTE[1], z)}) scale(${k}) translate(${-WIESE[0]} ${-WIESE[1]})`);
    welt.style.opacity = 1 - abschnitt(t, 2900, 3900);
    pendel.style.opacity = abschnitt(t, 3700, ENDE_ZOOM);
    fig.classList.toggle("hn-fertig", t >= ENDE_ZOOM);
    if (t > ENDE_ZOOM) pendelPhase(0.25 + (t - ENDE_ZOOM) / PERIODE); else pendelPhase(0.25);
  }

  if (ruhig()) { bild(ENDE_ZOOM); fig.classList.add("hn-fertig"); return; }
  let start = null, laeuft = false, sichtbar = false;
  const schritt = (jetzt) => {
    if (!sichtbar) { laeuft = false; return; }
    if (start === null) start = jetzt;
    bild(jetzt - start);
    requestAnimationFrame(schritt);
  };
  bild(0);
  new IntersectionObserver(([e]) => {
    sichtbar = e.isIntersecting;
    if (sichtbar && !laeuft) {
      laeuft = true;
      // nach einer Pause im Pendeln weiterschwingen statt neu zu starten
      if (start !== null) start = performance.now() - Math.max(ENDE_ZOOM, performance.now() - start);
      requestAnimationFrame(schritt);
    }
  }, { threshold: 0.2 }).observe(fig);
  // Klick spielt die Szene noch einmal ab
  fig.addEventListener("click", () => { start = null; });
}
