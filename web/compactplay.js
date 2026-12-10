// The learning path "Neutron stars and black holes", made to play with (the phase "play", see widgetOf in learn.js): five steps with small
// 2D pictures and games. Numbers from the step texts: a neutron star packs more mass than the Sun into about 20 km; a sugar cube of it would
// weigh about 1 trillion kg; pulsars pulse every few milliseconds to seconds (NASA); Sagittarius A* has 4 million Sun masses and is about
// 27,000 light years away; M87* is 55 million light years away with 6.5 billion Sun masses (ESO); first images 10 April 2019 and 12 May 2022.
// Pulsar planets: the NASA table of the map (data/stars.json). The planets of the inner Solar System (NASA fact sheet): innerplay.js and
// scaleplay.js. Worked out by physics: the mean density of a ball (mass / volume), the speed needed to escape from a ball
// (the square root of 2 G M / R), and the size at which this speed reaches the speed of light (2 G M / c², the event horizon).
// Tests: tests/compactplay.test.mjs.

import { guessGame } from "./guess.js";
import { el, button, still, stage, disc, label, part, chips, truthGame } from "./alphaplay.js";
import { loadTable, SUN_KM } from "./exoplay.js";
import { INNER } from "./innerplay.js";
import { BODIES } from "./scaleplay.js";
import { SUN_KG } from "./lifeplay.js";

export const G = 6.674e-11;
export const C_M_S = 299792458;
export const AU_KM = 149.6e6;
// the escape speed from the surface of a ball, in km/s
export const escapeKmS = (kg, km) => Math.sqrt((2 * G * kg) / (km * 1000)) / 1000;
// the radius at which nothing escapes, not even light, in km
export const horizonKm = (kg) => (2 * G * kg) / C_M_S ** 2 / 1000;
export const densityOf = (kg, km) => kg / ((4 / 3) * Math.PI * (km * 1000) ** 3);
export const NEUTRON_KM = 10; // a ball of about 20 km across
export const SGR_A = { suns: 4e6, ly: 27000 };
export const M87 = { suns: 6.5e9, ly: 55e6 };

const TEXT = {
  en: {
    nf: "en",
    loading: "Loading …",
    truth: { title: "True or false?", yes: "True", no: "False", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
    source: "Numbers: the NASA Exoplanet Archive, the table of this map (October 2026).",
    squeezeTitle: "Squeeze the Sun",
    squeezeHint: "Keep the Sun's whole mass and make it smaller. Watch how dense it gets, and how fast you would have to be to escape from it. Worked out by physics.",
    radius: (km) => `Radius: ${km} km`,
    cube: (kg) => `A sugar cube (1 cm³) would weigh ${kg} kg`,
    escape: (v) => `To escape you need ${v} km/s`,
    escapeLight: "Faster than light: nothing escapes. A black hole.",
    stage: { sun: "as big as the Sun today", earth: "about as big as the Earth: like a white dwarf", ns: "about 20 km across: like a neutron star", bh: "smaller than about 3 km: a black hole" },
    pulsarTitle: "A lighthouse in space",
    pulsarHint: "A pulsar turns and sweeps its beam past us: each time it flashes. Set how often it turns.",
    turns: (n) => `${n} turns per second`,
    pulsarPlanetsTitle: "Planets round a pulsar",
    pulsarPlanetsHint: "The three planets of PSR B1257+12, as in the NASA table, from the inside out.",
    pulsarPlanet: (name, days, earths, year) => `${name}: once round in ${days} days, ${earths} Earth masses, found ${year}.`,
    swapTitle: "Swap the Sun for a black hole",
    swapHint: "A black hole with the same mass as the Sun: the planets keep going round on the same paths, in the same time. Only the light is missing.",
    sunBtn: "Sun",
    holeBtn: "Black hole",
    swapNote: (km) => `A black hole with the Sun's mass would be only about ${km} km across (worked out).`,
    sgrTitle: "How big is Sagittarius A*?",
    sgrHint: "The black hole at the centre of the Milky Way, 4 million times the Sun's mass (ESO), against the orbit of Mercury, at the same scale.",
    sgrCard: (au, mer) => `Its edge, from which nothing escapes, has a radius of about ${au} AU (worked out from its mass). Mercury goes round the Sun at ${mer} AU.`,
    sgrLight: (y) => `Its light (that of the matter round it) needs ${y} years to reach us.`,
    massTitle: "Three masses",
    massHint: "In Sun masses; the scale goes up ten times with every step.",
    massRows: { sun: "Sun", sgr: "Sagittarius A*", m87: "M87*" },
    ringTitle: "A ring with a dark centre",
    ringHint: "A sketch of what the Event Horizon Telescope saw: a ring-like structure round a dark centre, the shadow (ESO). Not a photograph.",
    sizeTitle: "M87* and Sagittarius A*",
    sizeCard: (m87, sgr, nep) => `Edge of M87*: about ${m87} AU across · of Sagittarius A*: about ${sgr} AU · orbit of Neptune: ${nep} AU across.`,
  },
  de: {
    nf: "de",
    loading: "Wird geladen …",
    truth: { title: "Stimmt das?", yes: "Stimmt", no: "Stimmt nicht", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
    source: "Zahlen: das Exoplanet Archive der NASA, die Tabelle dieser Karte (Oktober 2026).",
    squeezeTitle: "Drück die Sonne zusammen",
    squeezeHint: "Behalte die ganze Masse der Sonne und mach sie kleiner. Sieh zu, wie dicht sie wird und wie schnell man sein müsste, um ihr zu entkommen. Berechnet mit Physik.",
    radius: (km) => `Radius: ${km} km`,
    cube: (kg) => `Ein Würfelzucker (1 cm³) wöge ${kg} kg`,
    escape: (v) => `Zum Entkommen braucht man ${v} km/s`,
    escapeLight: "Schneller als das Licht: Nichts entkommt. Ein Schwarzes Loch.",
    stage: { sun: "so groß wie die Sonne heute", earth: "etwa so groß wie die Erde: wie ein Weißer Zwerg", ns: "etwa 20 km groß: wie ein Neutronenstern", bh: "kleiner als etwa 3 km: ein Schwarzes Loch" },
    pulsarTitle: "Ein Leuchtturm im All",
    pulsarHint: "Ein Pulsar dreht sich und streicht mit seinem Strahl an uns vorbei: Jedes Mal blitzt er. Stell ein, wie oft er sich dreht.",
    turns: (n) => `${n} Umdrehungen pro Sekunde`,
    pulsarPlanetsTitle: "Planeten um einen Pulsar",
    pulsarPlanetsHint: "Die drei Planeten von PSR B1257+12, wie in der NASA-Tabelle, von innen nach außen.",
    pulsarPlanet: (name, days, earths, year) => `${name}: einmal herum in ${days} Tagen, ${earths} Erdmassen, gefunden ${year}.`,
    swapTitle: "Tausch die Sonne gegen ein Schwarzes Loch",
    swapHint: "Ein Schwarzes Loch mit derselben Masse wie die Sonne: Die Planeten kreisen weiter auf denselben Bahnen, in derselben Zeit. Nur das Licht fehlt.",
    sunBtn: "Sonne",
    holeBtn: "Schwarzes Loch",
    swapNote: (km) => `Ein Schwarzes Loch mit der Masse der Sonne wäre nur etwa ${km} km groß (berechnet).`,
    sgrTitle: "Wie groß ist Sagittarius A*?",
    sgrHint: "Das Schwarze Loch im Zentrum der Milchstraße, viermillionenmal so schwer wie die Sonne (ESO), neben der Bahn des Merkur, im selben Maßstab.",
    sgrCard: (au, mer) => `Sein Rand, aus dem nichts entkommt, hat einen Radius von etwa ${au} AE (berechnet aus seiner Masse). Merkur kreist in ${mer} AE um die Sonne.`,
    sgrLight: (y) => `Licht aus seiner Nähe braucht ${y} Jahre bis zu uns.`,
    massTitle: "Drei Massen",
    massHint: "In Sonnenmassen; die Skala wird mit jedem Schritt zehnmal größer.",
    massRows: { sun: "Sonne", sgr: "Sagittarius A*", m87: "M87*" },
    ringTitle: "Ein Ring mit dunkler Mitte",
    ringHint: "Eine Skizze dessen, was das Event Horizon Telescope sah: eine ringartige Struktur um eine dunkle Mitte, den Schatten (ESO). Kein Foto.",
    sizeTitle: "M87* und Sagittarius A*",
    sizeCard: (m87, sgr, nep) => `Rand von M87*: etwa ${m87} AE groß · von Sagittarius A*: etwa ${sgr} AE · Bahn des Neptun: ${nep} AE groß.`,
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en; // Japanese and Bulgarian show the English text for now
const isDe = (lang) => lang === "de";
const num = (tx, v, d = 0) => v.toLocaleString(tx.nf, { maximumFractionDigits: d });
const sig = (tx, v, n = 2) => v.toLocaleString(tx.nf, { maximumSignificantDigits: n });
const W = 320;
const guesses = (tx, items) => guessGame({ text: tx.guess, items });
function slider(min, max, step, value, text) {
  const s = el("input");
  s.type = "range";
  s.min = String(min);
  s.max = String(max);
  s.step = String(step);
  s.value = String(value);
  s.className = "sun-slider";
  s.setAttribute("aria-label", text);
  return s;
}
// big numbers in words: 1.2 trillion, 4.8 billion …
function big(tx, v) {
  const de = tx.nf === "de";
  const steps = de
    ? [[1e24, "Quadrillionen"], [1e21, "Trilliarden"], [1e18, "Trillionen"], [1e15, "Billiarden"], [1e12, "Billionen"], [1e9, "Milliarden"], [1e6, "Millionen"]]
    : [[1e24, "septillion"], [1e21, "sextillion"], [1e18, "quintillion"], [1e15, "quadrillion"], [1e12, "trillion"], [1e9, "billion"], [1e6, "million"]];
  for (const [k, w] of steps) if (v >= k) return `${sig(tx, v / k)} ${w}`;
  return sig(tx, v, 3);
}

// ---- 1. neutron stars
function squeezePart(tx) {
  const p = part(tx.squeezeTitle, tx.squeezeHint);
  // the slider runs on a scale of powers of ten from the Sun's radius down to 1 km
  const s = slider(0, 1000, 1, 0, tx.squeezeTitle);
  const kmOf = () => SUN_KM * (1 / SUN_KM) ** (Number(s.value) / 1000);
  const card = el("div", "sun-card");
  const H = 160;
  const canvas = stage(W, H, tx.squeezeTitle, (ctx) => {
    const km = kmOf();
    const k = Math.log10(km) / Math.log10(SUN_KM); // 1: Sun, 0: 1 km
    const hole = km < horizonKm(SUN_KG);
    const r = 4 + k * 66;
    if (hole) {
      disc(ctx, W / 2, H / 2, r + 6, "#ff9a4a", 10);
      disc(ctx, W / 2, H / 2, r + 3, "#000000");
    } else disc(ctx, W / 2, H / 2, r, k > 0.6 ? "#ffd25a" : k > 0.25 ? "#eaf2ff" : "#9fd0ff", 8);
  });
  const update = () => {
    const km = kmOf();
    const v = escapeKmS(SUN_KG, km);
    const near = (a, b) => Math.abs(Math.log10(a / b)) < 0.15;
    const st = near(km, SUN_KM) ? "sun" : near(km, 6378) ? "earth" : near(km, NEUTRON_KM) ? "ns" : km < horizonKm(SUN_KG) ? "bh" : null;
    card.replaceChildren(
      el("strong", "", tx.radius(num(tx, km, km < 10 ? 1 : 0))),
      ...(st ? [el("p", "", tx.stage[st])] : []),
      ...(st === "bh" ? [] : [el("p", "", tx.cube(big(tx, densityOf(SUN_KG, km) / 1e6)))]),
      el("p", "", v * 1000 >= C_M_S ? tx.escapeLight : tx.escape(num(tx, v)))
    );
  };
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, card);
  return p;
}
export function nsWhatWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    squeezePart(tx),
    guesses(tx, [
      { id: "nsSize", question: de ? "Wie viele Kilometer misst ein Neutronenstern im Durchmesser?" : "How many kilometres across is a neutron star?", min: 1, max: 100000, log: true, real: 20, tight: 0.1, near: 0.4, show: (v) => `${num(tx, v)} km`, realText: de ? "Etwa 20 km, mit mehr Masse als die Sonne (NASA)." : "About 20 km, with more mass than the Sun (NASA)." },
      { id: "sugar", question: de ? "Wie viele Milliarden Kilogramm wöge ein Würfelzucker aus Neutronenstern?" : "How many billion kilograms would a sugar cube of neutron star weigh?", min: 0.001, max: 1000000, log: true, real: 1000, tight: 0.15, near: 0.5, show: (v) => (de ? `${sig(tx, v)} Milliarden kg` : `${sig(tx, v)} billion kg`), realText: de ? "Etwa 1.000 Milliarden, also 1 Billion Kilogramm (NASA)." : "About 1,000 billion, that is 1 trillion kilograms (NASA)." },
    ])
  );
  return root;
}

// ---- 2. pulsars
function pulsarPart(tx) {
  const p = part(tx.pulsarTitle, tx.pulsarHint);
  const s = slider(0.2, 3, 0.1, 1, tx.pulsarTitle);
  const at = el("p", "sun-count");
  const H = 160;
  let angle = 0;
  let last = null;
  const canvas = stage(W, H, tx.pulsarTitle, (ctx, t) => {
    const dt = last == null ? 0 : t - last;
    last = t;
    if (!still()) angle += dt * Number(s.value) * Math.PI * 2;
    const cx = W / 2;
    const cy = 70;
    // two beams, opposite each other; we sit below and see a flash when one points at us
    for (const off of [0, Math.PI]) {
      const a = angle + off;
      const g = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * 150, cy + Math.sin(a) * 150);
      g.addColorStop(0, "rgba(160, 200, 255, 0.8)");
      g.addColorStop(1, "rgba(160, 200, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - 0.12) * 150, cy + Math.sin(a - 0.12) * 150);
      ctx.lineTo(cx + Math.cos(a + 0.12) * 150, cy + Math.sin(a + 0.12) * 150);
      ctx.fill();
    }
    disc(ctx, cx, cy, 6, "#eaf2ff", 6);
    // the flash at the observer (the beam points down when angle is Pi/2)
    const toUs = Math.cos(((angle % Math.PI) + Math.PI) % Math.PI - Math.PI / 2);
    const flash = Math.max(0, (toUs - 0.97) / 0.03);
    disc(ctx, cx, H - 14, 6, `rgba(255, 255, 255, ${0.2 + 0.8 * flash})`, flash * 14);
  });
  const update = () => (at.textContent = tx.turns(num(tx, Number(s.value), 1)));
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, at);
  return p;
}
function pulsarPlanetsPart(tx) {
  const p = part(tx.pulsarPlanetsTitle, tx.pulsarPlanetsHint);
  const wait = el("p", "hint", tx.loading);
  p.append(wait);
  loadTable().then((stars) => {
    wait.remove();
    const s = stars.find((x) => x.hostname === "PSR B1257+12");
    const planets = [...s.planets].sort((a, b) => a.pl_orbsmax - b.pl_orbsmax);
    p.append(...planets.map((q) => el("p", "", tx.pulsarPlanet(q.pl_name, num(tx, q.pl_orbper, 1), num(tx, q.pl_bmasse, 2), q.disc_year))), el("p", "hint", tx.source));
  });
  return p;
}
export function nsPulsarWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    pulsarPart(tx),
    pulsarPlanetsPart(tx),
    guesses(tx, [
      { id: "pulsar1992", question: de ? "In welchem Jahr wurden die ersten Planeten um den Pulsar PSR B1257+12 gefunden?" : "In which year were the first planets round the pulsar PSR B1257+12 found?", min: 1950, max: 2026, real: 1992, tight: 0.001, near: 0.003, show: (v) => String(v), realText: de ? "1992: zwei Planeten, der dritte 1994 (NASA-Tabelle)." : "1992: two planets, the third in 1994 (NASA table)." },
    ])
  );
  return root;
}

// ---- 3. what is a black hole?
function swapPart(tx) {
  const p = part(tx.swapTitle, tx.swapHint);
  let hole = false;
  const H = 220;
  const maxKm = INNER[INNER.length - 1].distance;
  const canvas = stage(W, H, tx.swapTitle, (ctx, t) => {
    const cx = W / 2;
    const cy = H / 2;
    const k = 100 / maxKm;
    for (const q of INNER) {
      const r = q.distance * k;
      ctx.strokeStyle = "rgba(138, 162, 200, 0.3)";
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      const a = (still() ? 1 : t) * ((2 * Math.PI) / (q.year / 30)); // 30 days a second, the real periods
      disc(ctx, cx + Math.cos(a) * r, cy - Math.sin(a) * r, 3.5, q.id === "earth" ? "#5b9bff" : "#c9a27a");
    }
    if (hole) {
      disc(ctx, cx, cy, 7, "#ff9a4a", 6);
      disc(ctx, cx, cy, 5, "#000000");
    } else disc(ctx, cx, cy, 8, "#ffd25a", 10);
  });
  const { row, set } = chips(["sun", "hole"], { sun: tx.sunBtn, hole: tx.holeBtn }, { sun: "#ffd25a", hole: "#8aa2c8" }, (id) => (hole = id === "hole"));
  row.classList.add("two");
  set("sun");
  p.append(row, canvas, el("p", "", tx.swapNote(num(tx, 2 * horizonKm(SUN_KG)))));
  return p;
}
const BH_TRUTH = {
  en: [
    ["Nothing escapes from a black hole, not even light.", true, "Yes (NASA)."],
    ["Black holes suck in everything around them like a vacuum cleaner.", false, "No: they suck in no other matter (NASA). The planets would keep their paths."],
    ["The core of a very heavy star can collapse into a black hole.", true, "Yes: a star with more than about 8 Sun masses can leave one behind (NASA)."],
  ],
  de: [
    ["Aus einem Schwarzen Loch entkommt nichts, nicht einmal Licht.", true, "Ja (NASA)."],
    ["Schwarze Löcher saugen alles um sich herum an wie ein Staubsauger.", false, "Nein: Sie saugen keine andere Materie an (NASA). Die Planeten blieben auf ihren Bahnen."],
    ["Der Kern eines sehr schweren Sterns kann zu einem Schwarzen Loch zusammenstürzen.", true, "Ja: Ein Stern mit mehr als etwa 8 Sonnenmassen kann eines hinterlassen (NASA)."],
  ],
};
export function bhWhatWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  root.append(swapPart(tx), truthGame(BH_TRUTH[isDe(lang) ? "de" : "en"], tx.truth));
  return root;
}

// ---- 4. the black hole at our centre
function sgrPart(tx) {
  const p = part(tx.sgrTitle, tx.sgrHint);
  const rAu = horizonKm(SGR_A.suns * SUN_KG) / AU_KM;
  const merAu = INNER[0].distance / 149.6;
  const H = 200;
  p.append(
    stage(W, H, tx.sgrTitle, (ctx) => {
      const cx = W / 2;
      const cy = H / 2;
      const k = 85 / merAu;
      ctx.strokeStyle = "rgba(201, 162, 122, 0.6)";
      ctx.beginPath();
      ctx.arc(cx, cy, merAu * k, 0, Math.PI * 2);
      ctx.stroke();
      label(ctx, isDe(tx.nf) ? "Merkurbahn" : "Mercury's orbit", cx, cy - merAu * k - 6, "center", "#c9a27a");
      disc(ctx, cx, cy, rAu * k + 3, "#ff9a4a", 8);
      disc(ctx, cx, cy, rAu * k, "#000000");
    }),
    el("p", "", tx.sgrCard(num(tx, rAu, 2), num(tx, merAu, 2))),
    el("p", "", tx.sgrLight(num(tx, SGR_A.ly)))
  );
  return p;
}
function massPart(tx) {
  const p = part(tx.massTitle, tx.massHint);
  const rows = [
    ["sun", 1, "#ffd25a"],
    ["sgr", SGR_A.suns, "#ff9a4a"],
    ["m87", M87.suns, "#ff6a3a"],
  ];
  const H = 110;
  p.append(
    stage(W, H, tx.massTitle, (ctx) => {
      const xOf = (v) => 10 + (Math.log10(v) + 0.3) / 10.3 * (W - 20);
      rows.forEach(([id, v, c], i) => {
        ctx.fillStyle = c;
        ctx.fillRect(10, 12 + i * 32, xOf(v) - 10, 12);
        label(ctx, `${tx.massRows[id]}: ${big(tx, v)}`, 12, 38 + i * 32, "left", "#c8d4ea");
      });
    })
  );
  return p;
}
export function bhCenterWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    sgrPart(tx),
    massPart(tx),
    guesses(tx, [
      { id: "sgrMass", question: de ? "Wie viele Millionen Sonnenmassen hat Sagittarius A*?" : "How many million Sun masses does Sagittarius A* have?", min: 0.01, max: 10000, log: true, step: 0.01, real: 4, tight: 0.1, near: 0.4, show: (v) => (de ? `${sig(tx, v)} Millionen` : `${sig(tx, v)} million`), realText: de ? "4 Millionen (ESO)." : "4 million (ESO)." },
      { id: "sgrDist", question: de ? "Wie viele Lichtjahre ist das Zentrum der Milchstraße entfernt?" : "How many light years away is the centre of the Milky Way?", min: 100, max: 10000000, log: true, real: 27000, tight: 0.08, near: 0.3, show: (v) => (de ? `${num(tx, v)} Lichtjahre` : `${num(tx, v)} light years`), realText: de ? "Etwa 27.000 Lichtjahre, in Richtung Schütze (ESO)." : "About 27,000 light years, towards Sagittarius (ESO)." },
    ])
  );
  return root;
}

// ---- 5. the first image of a black hole
function ringPart(tx) {
  const p = part(tx.ringTitle, tx.ringHint);
  const H = 180;
  p.append(
    stage(W, H, tx.ringTitle, (ctx) => {
      const cx = W / 2;
      const cy = H / 2;
      const g = ctx.createRadialGradient(cx, cy, 30, cx, cy, 70);
      g.addColorStop(0, "rgba(0, 0, 0, 1)");
      g.addColorStop(0.45, "rgba(255, 140, 40, 0.9)");
      g.addColorStop(0.7, "rgba(255, 90, 20, 0.35)");
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 70, 0, Math.PI * 2);
      ctx.fill();
    })
  );
  return p;
}
function sizePart(tx) {
  const p = part(tx.sizeTitle);
  const m87 = (2 * horizonKm(M87.suns * SUN_KG)) / AU_KM;
  const sgr = (2 * horizonKm(SGR_A.suns * SUN_KG)) / AU_KM;
  const nep = (2 * BODIES.find((b) => b.id === "neptune").distance) / 149.6;
  const H = 170;
  p.append(
    stage(W, H, tx.sizeTitle, (ctx) => {
      const k = 150 / m87;
      const cx = W / 2;
      const cy = H / 2;
      disc(ctx, cx, cy, (m87 / 2) * k, "#000000");
      ctx.strokeStyle = "#ff9a4a";
      ctx.beginPath();
      ctx.arc(cx, cy, (m87 / 2) * k, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(91, 155, 255, 0.8)";
      ctx.beginPath();
      ctx.arc(cx, cy, (nep / 2) * k, 0, Math.PI * 2);
      ctx.stroke();
      disc(ctx, cx, cy, Math.max(1, (sgr / 2) * k), "#ff9a4a");
      label(ctx, "M87*", cx + (m87 / 2) * k * 0.72, cy - (m87 / 2) * k * 0.72, "left", "#ff9a4a");
      label(ctx, isDe(tx.nf) ? "Neptunbahn" : "Neptune's orbit", cx, cy - (nep / 2) * k - 5, "center", "#5b9bff");
    }),
    el("p", "", tx.sizeCard(num(tx, m87), num(tx, sgr, 2), num(tx, nep)))
  );
  return p;
}
export function bhImageWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    ringPart(tx),
    sizePart(tx),
    guesses(tx, [
      { id: "m87Dist", question: de ? "Wie viele Millionen Lichtjahre ist M87 entfernt?" : "How many million light years away is M87?", min: 0.1, max: 10000, log: true, step: 0.1, real: 55, tight: 0.08, near: 0.3, show: (v) => (de ? `${sig(tx, v)} Millionen Lichtjahre` : `${sig(tx, v)} million light years`), realText: de ? "55 Millionen Lichtjahre (ESO)." : "55 million light years (ESO)." },
      { id: "eht2019", question: de ? "In welchem Jahr wurde das erste Bild eines Schwarzen Lochs gezeigt?" : "In which year was the first image of a black hole shown?", min: 1950, max: 2026, real: 2019, tight: 0.001, near: 0.003, show: (v) => String(v), realText: de ? "Am 10. April 2019; Sagittarius A* folgte am 12. Mai 2022." : "On 10 April 2019; Sagittarius A* followed on 12 May 2022." },
    ])
  );
  return root;
}
