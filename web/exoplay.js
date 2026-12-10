// The learning path "Exoplanets", made to play with (the phase "play", see widgetOf in learn.js): seven steps, each with small 2D pictures
// and games. Almost every number comes straight from the NASA table that the map is built on (data/stars.json: the Exoplanet Archive,
// pscomppars of 29 October 2026; 6,423 planets round 4,819 stars): years of discovery, methods, radii, masses, years and distances. Where the
// table only estimated a radius from the mass (radius_calculated), the text says so. The temperatures are the table's equilibrium
// temperatures (pl_eqt, in kelvin, minus 273 for °C): what the planet would have without air, a calculation, not a measurement.
// Outside the table: the Sun's radius 695,700 km, the radii of the Earth (6,378 km), Neptune (24,764 km) and Jupiter (71,492 km) and the
// distance of Mercury from the Sun (57.9 million km = 0.387 AU) from the NASA fact sheets; the 41 days in which the two stars of Kepler-16
// go round each other as in the text of the step (NASA). A transit dims a star by the share of its disc the planet covers: (planet radius /
// star radius)². Orbits are drawn as circles. Nothing is stored or sent anywhere. The pure parts are tested in tests/exoplay.test.mjs.

import { guessGame } from "./guess.js";
import { el, button, still, stage, disc, label, part, chips, truthGame } from "./alphaplay.js";

export const SUN_KM = 695700;
export const EARTH_KM = 6378;
export const RADII_KM = { earth: 6378, neptune: 24764, jupiter: 71492 };
export const MERCURY_AU = 0.387;
// how much a planet dims its star in front of it, as a share (0 to 1)
export const transitDepth = (planetKm, starKm = SUN_KM) => (planetKm / starKm) ** 2;
export const celsius = (kelvin) => Math.round(kelvin - 273.15);
export const KEPLER16 = { starsDays: 41, planetDays: 228.776 };

// ---- the NASA table, loaded once (the map has already fetched it, so it comes from the cache)
let table = null;
export function loadTable() {
  table ??= fetch("data/stars.json")
    .then((r) => r.json())
    .then((d) => d.stars);
  return table;
}
export const planetsOf = (stars) => stars.flatMap((s) => s.planets.map((p) => ({ ...p, star: s })));
export function countByYear(planets) {
  const years = {};
  for (const p of planets) years[p.disc_year] = (years[p.disc_year] ?? 0) + 1;
  return years;
}
export function countBy(planets, key) {
  const out = {};
  for (const p of planets) out[p[key]] = (out[p[key]] ?? 0) + 1;
  return Object.entries(out).sort((a, b) => b[1] - a[1]);
}
export function planetCounts(stars) {
  const out = {};
  for (const s of stars) out[s.planets.length] = (out[s.planets.length] ?? 0) + 1;
  return out;
}
const find = (planets, name) => planets.find((p) => p.pl_name === name);

const METHODS = {
  en: { Transit: "Transit", "Radial Velocity": "Wobble (radial velocity)", Microlensing: "Microlensing", Imaging: "Photo (imaging)", other: "Other methods" },
  de: { Transit: "Transit", "Radial Velocity": "Wackeln (Radialgeschwindigkeit)", Microlensing: "Mikrolinse", Imaging: "Foto (direkte Abbildung)", other: "Andere Methoden" },
};
const TEXT = {
  en: {
    nf: "en",
    loading: "Loading the NASA table …",
    truth: { title: "True or false?", yes: "True", no: "False", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
    source: "Numbers: the NASA Exoplanet Archive, the table of this map (October 2026).",
    years: (n) => `${n} years`,
    days: (n) => `${n} days`,
    hours: (n) => `${n} hours`,
    growTitle: "Discoveries year by year",
    growHint: "Each bar is one year, from the table of this map. Watch how the number grows.",
    grow: (y, n) => `Up to ${y}: ${n} planets`,
    growAgain: "Play again",
    methodTitle: "How were they found?",
    methodHint: "All 6,423 planets of the table by the method that found them.",
    transitTitle: "A planet passes its star",
    transitHint: "Choose a planet in front of a star like the Sun. Below, the light of the star: when the planet passes, it gets a little darker.",
    transitNames: { earth: "Earth size", neptune: "Neptune size", jupiter: "Jupiter size" },
    dip: (p) => `The star gets ${p} % darker.`,
    zoom: "The curve is enlarged so that you can see it.",
    sizesTitle: "The seven planets of TRAPPIST-1",
    sizesHint: "To scale with each other, the Earth on the left. Tap a planet.",
    planetCard: (p) => [`Radius ${p.r} × the Earth, mass ${p.m} × the Earth.`, `A year lasts ${p.days} days; ${p.au} AU from its star.`, `Calculated temperature without air: about ${p.t} °C.`],
    estimated: "The radius is only estimated from the mass.",
    nearTitle: "How close is a hot Jupiter?",
    nearHint: "The distances from the star to scale.",
    near: { peg: "51 Pegasi b: 0.052 AU", hd: "HD 209458 b: 0.047 AU", mercury: "Mercury: 0.387 AU", earth: "Earth: 1 AU" },
    giantTitle: "How big are they?",
    giantHint: "To scale: the Earth, Neptune, Jupiter and two hot Jupiters.",
    giants: { earth: "Earth", neptune: "Neptune", jupiter: "Jupiter", hd: "HD 209458 b", peg: "51 Peg b*" },
    giantNote: "* The radius of 51 Pegasi b is only estimated from its mass.",
    clockTitle: "A year shorter than a day",
    clockHint: "55 Cancri e races round its star. The clock runs: one second is one hour.",
    clock: (h, n) => `${h} hours have passed: 55 Cancri e has gone round ${n} times.`,
    orbitTitle: "Seven planets inside Mercury's orbit",
    orbitHint: "The orbits of TRAPPIST-1 to scale, the dashed circle is Mercury's orbit round the Sun. One second is one day. The planets are drawn much too large.",
    zoomNames: { whole: "With Mercury's orbit", zoom: "Enlarged" },
    countTitle: "How many planets per star?",
    countHint: "All 4,819 stars of the table by how many planets are known round them.",
    countRow: (n) => (n === 1 ? "1 planet" : `${n} planets`),
    twinTitle: "Two suns",
    twinHint: "Kepler-16: two stars go round each other in 41 days, and the planet goes round both in 229 days. One second is ten days; circles instead of the real orbits, not to scale.",
    twinClock: (d) => `Day ${d} of 229`,
  },
  de: {
    nf: "de",
    loading: "Die NASA-Tabelle wird geladen …",
    truth: { title: "Stimmt das?", yes: "Stimmt", no: "Stimmt nicht", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
    source: "Zahlen: das Exoplanet Archive der NASA, die Tabelle dieser Karte (Oktober 2026).",
    years: (n) => `${n} Jahre`,
    days: (n) => `${n} Tage`,
    hours: (n) => `${n} Stunden`,
    growTitle: "Entdeckungen Jahr für Jahr",
    growHint: "Jeder Balken ist ein Jahr, aus der Tabelle dieser Karte. Sieh zu, wie die Zahl wächst.",
    grow: (y, n) => `Bis ${y}: ${n} Planeten`,
    growAgain: "Nochmal abspielen",
    methodTitle: "Wie wurden sie gefunden?",
    methodHint: "Alle 6.423 Planeten der Tabelle nach der Methode, mit der man sie fand.",
    transitTitle: "Ein Planet zieht vor seinem Stern vorbei",
    transitHint: "Wähle einen Planeten vor einem Stern wie der Sonne. Unten das Licht des Sterns: Zieht der Planet vorbei, wird es ein wenig dunkler.",
    transitNames: { earth: "So groß wie die Erde", neptune: "So groß wie Neptun", jupiter: "So groß wie Jupiter" },
    dip: (p) => `Der Stern wird um ${p} % dunkler.`,
    zoom: "Die Kurve ist vergrößert, damit man es sieht.",
    sizesTitle: "Die sieben Planeten von TRAPPIST-1",
    sizesHint: "Im selben Maßstab, links die Erde. Tippe einen Planeten an.",
    planetCard: (p) => [`Radius ${p.r} × die Erde, Masse ${p.m} × die Erde.`, `Ein Jahr dauert ${p.days} Tage; ${p.au} AE von seinem Stern.`, `Berechnete Temperatur ohne Luft: etwa ${p.t} °C.`],
    estimated: "Der Radius ist nur aus der Masse geschätzt.",
    nearTitle: "Wie nah ist ein heißer Jupiter?",
    nearHint: "Die Abstände vom Stern im selben Maßstab.",
    near: { peg: "51 Pegasi b: 0,052 AE", hd: "HD 209458 b: 0,047 AE", mercury: "Merkur: 0,387 AE", earth: "Erde: 1 AE" },
    giantTitle: "Wie groß sind sie?",
    giantHint: "Im selben Maßstab: die Erde, Neptun, Jupiter und zwei heiße Jupiter.",
    giants: { earth: "Erde", neptune: "Neptun", jupiter: "Jupiter", hd: "HD 209458 b", peg: "51 Peg b*" },
    giantNote: "* Der Radius von 51 Pegasi b ist nur aus seiner Masse geschätzt.",
    clockTitle: "Ein Jahr kürzer als ein Tag",
    clockHint: "55 Cancri e rast um seinen Stern. Die Uhr läuft: Eine Sekunde ist eine Stunde.",
    clock: (h, n) => `${h} Stunden sind vergangen: 55 Cancri e ist ${n}-mal herumgelaufen.`,
    orbitTitle: "Sieben Planeten innerhalb der Merkurbahn",
    orbitHint: "Die Bahnen von TRAPPIST-1 im selben Maßstab, der gestrichelte Kreis ist die Bahn des Merkur um die Sonne. Eine Sekunde ist ein Tag. Die Planeten sind viel zu groß gezeichnet.",
    zoomNames: { whole: "Mit Merkurbahn", zoom: "Vergrößert" },
    countTitle: "Wie viele Planeten pro Stern?",
    countHint: "Alle 4.819 Sterne der Tabelle danach, wie viele Planeten man um sie kennt.",
    countRow: (n) => (n === 1 ? "1 Planet" : `${n} Planeten`),
    twinTitle: "Zwei Sonnen",
    twinHint: "Kepler-16: Zwei Sterne laufen in 41 Tagen umeinander, und der Planet umrundet beide in 229 Tagen. Eine Sekunde sind zehn Tage; Kreise statt der echten Bahnen, nicht maßstäblich.",
    twinClock: (d) => `Tag ${d} von 229`,
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en; // Japanese and Bulgarian show the English text for now
const isDe = (lang) => lang === "de";
const num = (tx, v, d = 0) => v.toLocaleString(tx.nf, { maximumFractionDigits: d });

const TRUTHS = {
  exoWhat: {
    en: [
      ["An exoplanet is a planet outside our Solar System.", true, "Yes: most go round another star."],
      ["The first exoplanet was found in 1995.", false, "No: the first ones in 1992, round a pulsar. 1995 was the first round a star like the Sun."],
      ["Some exoplanets have no sun at all.", true, "Yes: they wander alone through the Galaxy, in darkness."],
      ["The discoverers of 51 Pegasi b received the Nobel Prize.", true, "Yes: Michel Mayor and Didier Queloz, Physics 2019."],
    ],
    de: [
      ["Ein Exoplanet ist ein Planet außerhalb unseres Sonnensystems.", true, "Ja: Die meisten kreisen um einen anderen Stern."],
      ["Der erste Exoplanet wurde 1995 gefunden.", false, "Nein: die ersten 1992, um einen Pulsar. 1995 war der erste um einen Stern wie die Sonne."],
      ["Manche Exoplaneten haben gar keine Sonne.", true, "Ja: Sie wandern allein durch die Galaxie, im Dunkeln."],
      ["Die Entdecker von 51 Pegasi b bekamen den Nobelpreis.", true, "Ja: Michel Mayor und Didier Queloz, Physik 2019."],
    ],
  },
  exoStrange: {
    en: [
      ["A year on 55 Cancri e lasts less than 18 hours.", true, "Yes: 0.74 days."],
      ["55 Cancri e is a cold ice world.", false, "No: NASA describes it as super hot, with an ocean of lava."],
      ["Every exoplanet goes round a star.", false, "No: some wander through the Galaxy without a sun."],
      ["New exoplanets are found every year.", true, "Yes: 360 of the table were found in 2026 alone."],
    ],
    de: [
      ["Ein Jahr auf 55 Cancri e dauert weniger als 18 Stunden.", true, "Ja: 0,74 Tage."],
      ["55 Cancri e ist eine kalte Eiswelt.", false, "Nein: Die NASA beschreibt sie als superheiß, mit einem Ozean aus Lava."],
      ["Jeder Exoplanet kreist um einen Stern.", false, "Nein: Manche wandern ohne Sonne durch die Galaxie."],
      ["Jedes Jahr werden neue Exoplaneten gefunden.", true, "Ja: 360 der Tabelle wurden allein 2026 gefunden."],
    ],
  },
  exoFamous: {
    en: [
      ["HD 189733 b is cobalt blue.", true, "Yes, after NASA: from a hazy, scorching air with clouds containing glass."],
      ["The blue of HD 189733 b comes from an ocean.", false, "No: from its hot, hazy air (NASA)."],
      ["Kepler-16 b goes round two stars at once.", true, "Yes: an orange and a red dwarf."],
      ["Kepler-16 b is a small rocky planet.", false, "No: in size and mass it is like Saturn."],
    ],
    de: [
      ["HD 189733 b ist kobaltblau.", true, "Ja, nach der NASA: von einer dunstigen, glühend heißen Luft mit Wolken, die Glas enthalten."],
      ["Das Blau von HD 189733 b kommt von einem Ozean.", false, "Nein: von seiner heißen, dunstigen Luft (NASA)."],
      ["Kepler-16 b umkreist zwei Sterne zugleich.", true, "Ja: einen orangen und einen roten Zwerg."],
      ["Kepler-16 b ist ein kleiner Gesteinsplanet.", false, "Nein: In Größe und Masse ähnelt er dem Saturn."],
    ],
  },
};

// a part that fills itself once the table is there
function dataPart(tx, title, hint, fill) {
  const p = part(title, hint);
  const wait = el("p", "hint", tx.loading);
  p.append(wait);
  loadTable()
    .then((stars) => {
      wait.remove();
      fill(p, stars, planetsOf(stars));
    })
    .catch(() => (wait.textContent = "—"));
  return p;
}
const W = 320;
// a list of horizontal bars, each with its label and count
function barList(tx, rows, colour = "#5be3a0") {
  const max = Math.max(...rows.map((r) => r[1]));
  const list = el("div", "exo-bars");
  for (const [name, n] of rows) {
    const row = el("div", "exo-bar");
    const bar = el("span", "exo-bar-fill");
    bar.style.width = `${Math.max(1.5, (n / max) * 100)}%`;
    bar.style.background = colour;
    row.append(el("span", "exo-bar-name", name), bar, el("span", "exo-bar-n", num(tx, n)));
    list.append(row);
  }
  return list;
}
const guesses = (tx, items) => guessGame({ text: tx.guess, items });

// ---- 1. what are exoplanets?
function growPart(tx) {
  return dataPart(tx, tx.growTitle, tx.growHint, (p, stars, planets) => {
    const years = countByYear(planets);
    const first = 1992;
    const last = Math.max(...Object.keys(years).map(Number));
    const max = Math.max(...Object.values(years));
    const count = el("p", "sun-count");
    let t0 = performance.now() / 1000;
    let shown = -1;
    const H = 150;
    const canvas = stage(W, H, tx.growTitle, (ctx) => {
      const t = performance.now() / 1000 - t0;
      const upTo = still() ? last : Math.min(last, first + Math.floor(t * 4));
      const bw = (W - 30) / (last - first + 1);
      let total = 0;
      for (let y = first; y <= last; y++) {
        const n = years[y] ?? 0;
        if (y <= upTo) total += n;
        const h = (n / max) * (H - 40);
        ctx.fillStyle = y <= upTo ? "#5be3a0" : "rgba(91, 227, 160, 0.12)";
        ctx.fillRect(15 + (y - first) * bw, H - 22 - h, bw - 1.5, h);
      }
      label(ctx, String(first), 15, H - 8, "left");
      label(ctx, String(last), W - 15, H - 8, "right");
      if (upTo !== shown) {
        shown = upTo;
        count.textContent = tx.grow(upTo, num(tx, total));
      }
    });
    p.append(canvas, count, button("uni-link", tx.growAgain, () => (t0 = performance.now() / 1000)), el("p", "hint", tx.source));
  });
}
export function exoWhatWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    growPart(tx),
    truthGame(TRUTHS.exoWhat[de ? "de" : "en"], tx.truth),
    guesses(tx, [
      { id: "exoCount", question: de ? "Wie viele bestätigte Exoplaneten zählt die NASA-Tabelle dieser Karte?" : "How many confirmed exoplanets does the NASA table of this map count?", min: 10, max: 100000, log: true, step: 10, real: 6423, tight: 0.1, near: 0.4, show: (v) => num(tx, v), realText: de ? "6.423 (Oktober 2026)." : "6,423 (October 2026)." },
      { id: "exoFirst", question: de ? "In welchem Jahr wurden die ersten Exoplaneten gefunden?" : "In which year were the first exoplanets found?", min: 1900, max: 2026, real: 1992, tight: 0.0015, near: 0.005, show: (v) => String(v), realText: de ? "1992, um einen Pulsar." : "1992, round a pulsar." },
      { id: "exo2016", question: de ? "Wie viele Planeten der Tabelle wurden allein 2016 gefunden, im Rekordjahr?" : "How many planets of the table were found in 2016 alone, the record year?", min: 10, max: 10000, log: true, step: 10, real: 1504, tight: 0.1, near: 0.4, show: (v) => num(tx, v), realText: de ? "1.504: mehr als in jedem anderen Jahr." : "1,504: more than in any other year." },
    ])
  );
  return root;
}

// ---- 2. how do we find them?
export function transitPart(tx) {
  const p = part(tx.transitTitle, tx.transitHint);
  const colours = { earth: "#5b9bff", neptune: "#7fd3e8", jupiter: "#d9a066" };
  const out = el("p", "sun-count");
  let chosen = "jupiter";
  let t0 = 0;
  let now = 0;
  const H = 210;
  const canvas = stage(W, H, tx.transitTitle, (ctx, t) => {
    now = t;
    const share = transitDepth(RADII_KM[chosen]);
    const R = 52; // the star
    const r = Math.max(2, R * (RADII_KM[chosen] / SUN_KM)); // the planet, to scale with the star
    const cx = W / 2;
    const cy = 64;
    disc(ctx, cx, cy, R, "#ffe6a0", 10);
    const phase = still() ? 0.5 : ((t - t0) / 6) % 1; // one passage in 6 seconds
    const x = cx - 1.6 * R + phase * 3.2 * R;
    disc(ctx, x, cy + 6, r, "#05070d");
    // the light curve: drawn so that the dip fills about a third of its height
    const y0 = 150;
    const scale = 40 / share;
    ctx.strokeStyle = "#ffe6a0";
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const f = i / 200;
      const px = cx - 1.6 * R + f * 3.2 * R;
      const over = Math.abs(px - cx) < R - r ? 1 : Math.abs(px - cx) < R + r ? (R + r - Math.abs(px - cx)) / (2 * r) : 0;
      const y = y0 + (f <= phase ? over * share * scale : 0);
      if (i === 0) ctx.moveTo(10 + f * (W - 20), y);
      else if (f <= phase) ctx.lineTo(10 + f * (W - 20), y);
    }
    ctx.stroke();
    label(ctx, "100 %", 8, y0 - 6, "left", "#8aa2c8");
  });
  const show = () => (out.textContent = `${tx.dip(num(tx, transitDepth(RADII_KM[chosen]) * 100, chosen === "earth" ? 4 : 2))} ${chosen === "jupiter" ? "" : tx.zoom}`);
  const { row, set } = chips(["earth", "neptune", "jupiter"], tx.transitNames, colours, (id) => {
    chosen = id;
    t0 = now;
    show();
  });
  set("jupiter");
  p.append(row, canvas, out);
  return p;
}
function methodPart(tx, lang) {
  return dataPart(tx, tx.methodTitle, tx.methodHint, (p, stars, planets) => {
    const names = METHODS[isDe(lang) ? "de" : "en"];
    const rows = [];
    let other = 0;
    for (const [m, n] of countBy(planets, "discoverymethod")) names[m] ? rows.push([names[m], n]) : (other += n);
    rows.push([names.other, other]);
    p.append(barList(tx, rows), el("p", "hint", tx.source));
  });
}
export function exoHowWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    transitPart(tx),
    methodPart(tx, lang),
    guesses(tx, [
      { id: "transitShare", question: de ? "Wie viel Prozent der Planeten der Tabelle wurden mit der Transitmethode gefunden?" : "What share of the table's planets, in per cent, were found by the transit method?", min: 1, max: 100, real: 74, tight: 0.06, near: 0.2, show: (v) => `${v} %`, realText: de ? "Etwa 74 %: 4.770 von 6.423." : "About 74 %: 4,770 of 6,423." },
      { id: "jupiterDip", question: de ? "Um wie viel Prozent wird ein Stern wie die Sonne dunkler, wenn ein Planet so groß wie Jupiter vorbeizieht?" : "By how many per cent does a star like the Sun get darker when a planet as big as Jupiter passes?", min: 0.001, max: 50, log: true, step: 0.001, real: 1.06, tight: 0.15, near: 0.5, show: (v) => `${num(tx, v, 3)} %`, realText: de ? "Nur etwa 1 %. Bei einem Planeten so groß wie die Erde sind es nicht einmal 0,01 %." : "Only about 1 %. For a planet as big as the Earth, not even 0.01 %." },
    ])
  );
  return root;
}

// ---- 3. rocky worlds: TRAPPIST-1
const TRAPPIST = ["b", "c", "d", "e", "f", "g", "h"].map((k) => `TRAPPIST-1 ${k}`);
function trappistSizes(tx) {
  return dataPart(tx, tx.sizesTitle, tx.sizesHint, (p, stars, planets) => {
    const list = TRAPPIST.map((n) => find(planets, n)).filter(Boolean);
    let chosen = "TRAPPIST-1 e";
    const H = 110;
    const canvas = stage(W, H, tx.sizesTitle, (ctx) => {
      const unit = 15;
      let x = 8;
      const all = [{ pl_name: "Erde", pl_rade: 1, earth: true }, ...list];
      for (const q of all) {
        const r = q.pl_rade * unit;
        x += r;
        disc(ctx, x, 50, r, q.earth ? "#5b9bff" : "#c9806a", q.pl_name === chosen ? 6 : 0);
        if (q.pl_name === chosen) {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, 50, r + 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.lineWidth = 1;
        }
        label(ctx, q.earth ? (tx.nf === "de" ? "Erde" : "Earth") : q.pl_name.slice(-1), x, 98);
        x += r + 5;
      }
    });
    const card = el("div", "sun-card");
    const names = Object.fromEntries(list.map((q) => [q.pl_name, q.pl_name.slice(-1)]));
    const colours = Object.fromEntries(list.map((q) => [q.pl_name, "#c9806a"]));
    const { row, set } = chips(Object.keys(names), names, colours, (id) => {
      chosen = id;
      const q = find(list, id);
      card.replaceChildren(
        el("strong", "", q.pl_name),
        ...tx.planetCard({ r: num(tx, q.pl_rade, 2), m: num(tx, q.pl_bmasse, 2), days: num(tx, q.pl_orbper, 1), au: num(tx, q.pl_orbsmax, 3), t: num(tx, celsius(q.pl_eqt)) }).map((l) => el("p", "", l)),
        el("p", "hint", tx.source)
      );
    });
    row.classList.add("seven");
    set(chosen);
    p.append(canvas, row, card);
  });
}
export function exoRockyWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    trappistSizes(tx),
    guesses(tx, [
      { id: "trappistLy", question: de ? "Wie viele Lichtjahre ist TRAPPIST-1 entfernt?" : "How many light years away is TRAPPIST-1?", min: 1, max: 10000, log: true, real: 40.5, tight: 0.1, near: 0.4, show: (v) => (de ? `${num(tx, v)} Lichtjahre` : `${num(tx, v)} light years`), realText: de ? "Etwa 40,5 Lichtjahre laut NASA-Tabelle (SIMBAD: 40,7)." : "About 40.5 light years by the NASA table (SIMBAD: 40.7)." },
      { id: "trappistE", question: de ? "Wie viele Tage dauert ein Jahr auf TRAPPIST-1 e?" : "How many days does a year on TRAPPIST-1 e last?", min: 1, max: 1000, log: true, step: 0.1, real: 6.1, tight: 0.08, near: 0.35, show: (v) => tx.days(num(tx, v, 1)), realText: de ? "6,1 Tage." : "6.1 days." },
      { id: "trappistStar", question: de ? "Wie viel Prozent des Sonnenradius hat der Stern TRAPPIST-1?" : "What share of the Sun's radius, in per cent, does the star TRAPPIST-1 have?", min: 1, max: 100, real: 12, tight: 0.1, near: 0.35, show: (v) => `${v} %`, realText: de ? "Etwa 12 %: kaum größer als Jupiter." : "About 12 %: hardly bigger than Jupiter." },
    ])
  );
  return root;
}

// ---- 4. gas giants and hot Jupiters
function nearPart(tx) {
  const p = part(tx.nearTitle, tx.nearHint);
  const rows = [
    ["hd", 0.04707, "#d9a066"],
    ["peg", 0.052, "#d9a066"],
    ["mercury", MERCURY_AU, "#b8a99a"],
    ["earth", 1, "#5b9bff"],
  ];
  const canvas = stage(W, 150, tx.nearTitle, (ctx) => {
    const x0 = 22;
    const k = W - 44;
    rows.forEach(([id, au, colour], i) => {
      const y = 22 + i * 34;
      disc(ctx, x0, y, 6, "#ffd25a");
      ctx.strokeStyle = "rgba(138, 162, 200, 0.35)";
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + au * k, y);
      ctx.stroke();
      disc(ctx, x0 + au * k, y, 3, colour);
      label(ctx, tx.near[id], id === "earth" ? W - 20 : x0 + au * k + 8, y - 8, id === "earth" ? "right" : "left");
    });
  });
  p.append(canvas);
  return p;
}
function giantSizes(tx) {
  return dataPart(tx, tx.giantTitle, tx.giantHint, (p, stars, planets) => {
    const hd = find(planets, "HD 209458 b");
    const peg = find(planets, "51 Peg b");
    const rows = [
      ["earth", 1, "#5b9bff"],
      ["neptune", RADII_KM.neptune / EARTH_KM, "#7fd3e8"],
      ["jupiter", RADII_KM.jupiter / EARTH_KM, "#d9a066"],
      ["hd", hd.pl_rade, "#e07a4a"],
      ["peg", peg.pl_rade, "#e07a4a"],
    ];
    const canvas = stage(W, 120, tx.giantTitle, (ctx) => {
      const unit = 2.8;
      let x = 8;
      for (const [id, r0, colour] of rows) {
        const r = Math.max(1.5, r0 * unit);
        x += r;
        disc(ctx, x, 58, r, colour);
        label(ctx, tx.giants[id], x, id === "earth" ? 40 : 112);
        x += r + 6;
      }
    });
    p.append(canvas, el("p", "hint", `${tx.giantNote} ${tx.source}`));
  });
}
export function exoGiantsWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    nearPart(tx),
    giantSizes(tx),
    guesses(tx, [
      { id: "pegDays", question: de ? "Wie viele Tage dauert ein Jahr auf 51 Pegasi b?" : "How many days does a year on 51 Pegasi b last?", min: 0.5, max: 1000, log: true, step: 0.1, real: 4.2, tight: 0.08, near: 0.35, show: (v) => tx.days(num(tx, v, 1)), realText: de ? "4,2 Tage." : "4.2 days." },
      { id: "hdHot", question: de ? "Wie heiß ist HD 209458 b, berechnet ohne Luft, in °C?" : "How hot is HD 209458 b, calculated without air, in °C?", min: 0, max: 3000, step: 10, real: 1190, tight: 0.08, near: 0.3, show: (v) => `${num(tx, v)} °C`, realText: de ? "Etwa 1.190 °C (1.459 Kelvin in der Tabelle)." : "About 1,190 °C (1,459 kelvin in the table)." },
      { id: "hdSize", question: de ? "Wie viele Erden passen nebeneinander in den Durchmesser von HD 209458 b?" : "How many Earths fit side by side across HD 209458 b?", min: 1, max: 100, log: true, step: 0.5, real: 15.6, tight: 0.1, near: 0.35, show: (v) => num(tx, v, 1), realText: de ? "Etwa 15,6: Er ist größer als Jupiter (11,2)." : "About 15.6: it is bigger than Jupiter (11.2)." },
    ])
  );
  return root;
}

// ---- 5. strange worlds
function clockPart(tx) {
  const p = part(tx.clockTitle, tx.clockHint);
  const out = el("p", "sun-count");
  const hours = 0.7365474 * 24;
  let shown = -1;
  const canvas = stage(W, 170, tx.clockTitle, (ctx, t) => {
    const h = still() ? 24 : t % 48;
    const a = (h / hours) * Math.PI * 2;
    const cx = 110;
    const cy = 85;
    disc(ctx, cx, cy, 20, "#ffcf7a", 8);
    ctx.strokeStyle = "rgba(150, 190, 255, 0.3)";
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.stroke();
    disc(ctx, cx + Math.cos(a) * 52, cy + Math.sin(a) * 52, 6, "#ff6a2a", 4);
    // a clock face for the hours
    const kx = 250;
    ctx.strokeStyle = "#8aa2c8";
    ctx.beginPath();
    ctx.arc(kx, cy, 34, 0, Math.PI * 2);
    ctx.stroke();
    const ha = ((h % 12) / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = "#e8eef8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(kx, cy);
    ctx.lineTo(kx + Math.cos(ha) * 26, cy + Math.sin(ha) * 26);
    ctx.stroke();
    ctx.lineWidth = 1;
    label(ctx, "55 Cancri e", cx, 160);
    const whole = Math.floor(h);
    if (whole !== shown) {
      shown = whole;
      out.textContent = tx.clock(whole, num(tx, Math.floor(h / hours)));
    }
  });
  p.append(canvas, out);
  return p;
}
export function exoStrangeWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    clockPart(tx),
    truthGame(TRUTHS.exoStrange[de ? "de" : "en"], tx.truth),
    guesses(tx, [
      { id: "cncHours", question: de ? "Wie viele Stunden dauert ein Jahr auf 55 Cancri e?" : "How many hours does a year on 55 Cancri e last?", min: 1, max: 1000, log: true, step: 0.1, real: 17.7, tight: 0.08, near: 0.35, show: (v) => tx.hours(num(tx, v, 1)), realText: de ? "Etwa 17,7 Stunden (0,74 Tage)." : "About 17.7 hours (0.74 days)." },
      { id: "cncHot", question: de ? "Wie heiß ist 55 Cancri e, berechnet ohne Luft, in °C?" : "How hot is 55 Cancri e, calculated without air, in °C?", min: 0, max: 3000, step: 10, real: 1685, tight: 0.08, near: 0.3, show: (v) => `${num(tx, v)} °C`, realText: de ? "Etwa 1.685 °C (1.958 Kelvin in der Tabelle): heiß genug für Lava." : "About 1,685 °C (1,958 kelvin in the table): hot enough for lava." },
      { id: "cncMass", question: de ? "Wie viele Erden schwer ist 55 Cancri e?" : "How many Earths heavy is 55 Cancri e?", min: 0.5, max: 500, log: true, step: 0.5, real: 8, tight: 0.1, near: 0.4, show: (v) => num(tx, v, 1), realText: de ? "Etwa 8 Erden: eine Supererde." : "About 8 Earths: a super-Earth." },
    ])
  );
  return root;
}

// ---- 6. planetary systems
function trappistOrbits(tx) {
  return dataPart(tx, tx.orbitTitle, tx.orbitHint, (p, stars, planets) => {
    const list = TRAPPIST.map((n) => find(planets, n)).filter(Boolean);
    const H = 260;
    let zoomed = false;
    const canvas = stage(W, H, tx.orbitTitle, (ctx, t) => {
      const cx = W / 2;
      const cy = H / 2;
      const k = (H / 2 - 12) / (zoomed ? list[list.length - 1].pl_orbsmax : MERCURY_AU);
      ctx.setLineDash([3, 4]);
      ctx.strokeStyle = "rgba(184, 169, 154, 0.7)";
      ctx.beginPath();
      ctx.arc(cx, cy, MERCURY_AU * k, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, tx.nf === "de" ? "Merkurbahn" : "Mercury's orbit", cx, cy - MERCURY_AU * k + 12, "center", "rgba(184, 169, 154, 0.9)");
      disc(ctx, cx, cy, 2.5, "#ff5a3a", 3);
      const days = still() ? 0 : t;
      for (const q of list) {
        const r = q.pl_orbsmax * k;
        ctx.strokeStyle = "rgba(150, 190, 255, 0.25)";
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        const a = (days / q.pl_orbper) * Math.PI * 2;
        disc(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.6, "#c9806a");
      }
    });
    const { row, set } = chips(["whole", "zoom"], tx.zoomNames, { whole: "#b8a99a", zoom: "#c9806a" }, (id) => (zoomed = id === "zoom"));
    set("whole");
    p.append(row, canvas, el("p", "hint", tx.source));
  });
}
function countPart(tx) {
  return dataPart(tx, tx.countTitle, tx.countHint, (p, stars) => {
    const counts = planetCounts(stars);
    const rows = Object.keys(counts)
      .map(Number)
      .sort((a, b) => a - b)
      .map((n) => [tx.countRow(n), counts[n]]);
    p.append(barList(tx, rows, "#9fd0ff"), el("p", "hint", tx.source));
  });
}
export function exoSystemsWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    trappistOrbits(tx),
    countPart(tx),
    guesses(tx, [
      { id: "multi", question: de ? "Um wie viele Sterne der Tabelle kennt man mehr als einen Planeten?" : "Round how many stars of the table is more than one planet known?", min: 10, max: 4819, log: true, step: 1, real: 1069, tight: 0.1, near: 0.4, show: (v) => num(tx, v), realText: de ? "1.069 von 4.819 Sternen." : "1,069 of 4,819 stars." },
      { id: "kepler90", question: de ? "Wie viele Planeten kennt man um Kepler-90?" : "How many planets are known round Kepler-90?", min: 1, max: 20, real: 8, tight: 0.01, near: 0.15, show: (v) => String(v), realText: de ? "Acht, so viele wie in unserem Sonnensystem." : "Eight, as many as in our Solar System." },
      { id: "trappistB", question: de ? "Wie viele Tage dauert ein Jahr auf TRAPPIST-1 b, dem innersten Planeten?" : "How many days does a year on TRAPPIST-1 b, the innermost planet, last?", min: 0.5, max: 365, log: true, step: 0.1, real: 1.5, tight: 0.1, near: 0.4, show: (v) => tx.days(num(tx, v, 1)), realText: de ? "Etwa 1,5 Tage." : "About 1.5 days." },
    ])
  );
  return root;
}

// ---- 7. famous exoplanets
function twinPart(tx) {
  const p = part(tx.twinTitle, tx.twinHint);
  const out = el("p", "sun-count");
  let shown = -1;
  const H = 200;
  const canvas = stage(W, H, tx.twinTitle, (ctx, t) => {
    const days = still() ? 0 : (t * 10) % KEPLER16.planetDays;
    const cx = W / 2;
    const cy = H / 2;
    const s = (days / KEPLER16.starsDays) * Math.PI * 2;
    const a = (days / KEPLER16.planetDays) * Math.PI * 2;
    ctx.strokeStyle = "rgba(150, 190, 255, 0.3)";
    ctx.beginPath();
    ctx.arc(cx, cy, 82, 0, Math.PI * 2);
    ctx.stroke();
    disc(ctx, cx + Math.cos(s) * 12, cy + Math.sin(s) * 12, 9, "#ffb35c", 6); // the orange dwarf, heavier, the smaller circle
    disc(ctx, cx - Math.cos(s) * 30, cy - Math.sin(s) * 30, 5, "#ff5a3a", 4); // the red dwarf
    disc(ctx, cx + Math.cos(a) * 82, cy + Math.sin(a) * 82, 6, "#cdb48a");
    label(ctx, "Kepler-16 b", cx + Math.cos(a) * 82, cy + Math.sin(a) * 82 - 10);
    const d = Math.floor(days);
    if (d !== shown) {
      shown = d;
      out.textContent = tx.twinClock(d);
    }
  });
  p.append(canvas, out);
  return p;
}
export function exoFamousWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    twinPart(tx),
    truthGame(TRUTHS.exoFamous[de ? "de" : "en"], tx.truth),
    guesses(tx, [
      { id: "k16Days", question: de ? "Wie viele Tage braucht Kepler-16 b für eine Runde um seine beiden Sterne?" : "How many days does Kepler-16 b take to go round its two stars?", min: 1, max: 10000, log: true, real: 229, tight: 0.08, near: 0.35, show: (v) => tx.days(num(tx, v)), realText: de ? "229 Tage." : "229 days." },
      { id: "hd189Days", question: de ? "Wie viele Tage dauert ein Jahr auf HD 189733 b?" : "How many days does a year on HD 189733 b last?", min: 0.5, max: 1000, log: true, step: 0.1, real: 2.2, tight: 0.1, near: 0.4, show: (v) => tx.days(num(tx, v, 1)), realText: de ? "Etwa 2,2 Tage." : "About 2.2 days." },
      { id: "hd189Ly", question: de ? "Wie viele Lichtjahre ist HD 189733 b entfernt?" : "How many light years away is HD 189733 b?", min: 1, max: 10000, log: true, real: 64.5, tight: 0.1, near: 0.4, show: (v) => (de ? `${num(tx, v)} Lichtjahre` : `${num(tx, v)} light years`), realText: de ? "Etwa 64,5 Lichtjahre laut NASA-Tabelle." : "About 64.5 light years by the NASA table." },
    ])
  );
  return root;
}
