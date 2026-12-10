// The learning path "Names in space", made to play with (the phase "play", see widgetOf in learn.js): five steps with small 2D pictures and
// games. Sources, read in December 2026:
// - the NASA table of the map (data/stars.json, the Exoplanet Archive of 29 October 2026): the names, letters, distances and years of
//   discovery of the planets, and the names of their stars;
// - the IAU Catalog of Star Names (WGSN, IAU-CSN.txt, E. Mamajek, as of 4 April 2022): the Greek letters (Bayer) of the named stars below;
//   their brightness (magnitude) is the Hipparcos value of the map (data/constellations.json);
// - NASA's facts pages of the planets: what each planet is named after (Uranus after a Greek god, the others after Roman gods).
// Nothing is stored or sent anywhere. Tests: tests/nameplay.test.mjs.

import { guessGame } from "./guess.js";
import { el, button, stage, disc, label, part, chips, truthGame } from "./alphaplay.js";
import { loadTable, planetsOf } from "./exoplay.js";
import { loadSky, figureStars, viewFigure } from "./zodplay.js";

const GREEK = { alf: "α", bet: "β", gam: "γ", gam01: "γ¹", del: "δ", eps: "ε", zet: "ζ", kap: "κ" };
// the named stars of four figures with their Greek letter (IAU-CSN) and their Hipparcos number
export const BAYER = {
  Ori: [["alf", "Betelgeuse", "27989"], ["bet", "Rigel", "24436"], ["gam", "Bellatrix", "25336"], ["del", "Mintaka", "25930"], ["eps", "Alnilam", "26311"], ["zet", "Alnitak", "26727"], ["kap", "Saiph", "27366"]],
  Gem: [["alf", "Castor", "36850"], ["bet", "Pollux", "37826"]],
  Tau: [["alf", "Aldebaran", "21421"], ["bet", "Elnath", "25428"]],
  Leo: [["alf", "Regulus", "49669"], ["bet", "Denebola", "57632"], ["gam01", "Algieba", "50583"]],
};
// is the alpha the brightest of the named stars? (a smaller magnitude is brighter)
export function alphaBrightest(list, mags) {
  const alpha = mags[list.find((x) => x[0] === "alf")[2]];
  return list.every(([, , hip]) => mags[hip] == null || mags[hip] >= alpha);
}
export const letterOf = (name) => name.split(" ").pop();
export const prefixOf = (host) => host.split(/[ -]/)[0];
export function countLetters(planets) {
  const out = {};
  for (const p of planets) {
    const l = letterOf(p.pl_name);
    if (/^[b-z]$/.test(l)) out[l] = (out[l] ?? 0) + 1;
  }
  return out;
}

const TEXT = {
  en: {
    nf: "en",
    loading: "Loading …",
    truth: { title: "True or false?", yes: "True", no: "False", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    starOrPlanet: { title: "Star or planet?", yes: "Star", no: "Planet", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
    source: "Numbers: the NASA Exoplanet Archive, the table of this map (October 2026).",
    systemTitle: "Letters in real systems",
    systemHint: "The planets from the star outwards (the distance on a scale where equal gaps mean equal multiples), with their letter and the year they were found.",
    order: (list) => `From inside out: ${list}`,
    lettersTitle: "How often each letter",
    lettersHint: "All planets of the table by their letter. Most stars have only one known planet: b.",
    greekTitle: "Greek letters",
    greekHint: "The named stars of a figure with their Greek letter (IAU). The smaller the magnitude, the brighter the star.",
    greekCard: (g, name, mag) => `${g} = ${name}, magnitude ${mag}`,
    alphaYes: "Here α is also the brightest.",
    alphaNo: "Here α is not the brightest: the letters are old and do not always follow the brightness.",
    greekSource: "Letters: IAU Catalog of Star Names; brightness: Hipparcos, as in the map.",
    prefixTitle: "Where the names come from",
    prefixHint: "The first part of the star's name for all planets of the table.",
    prefixMeaning: { Kepler: "the Kepler space telescope", TOI: "candidates of the TESS satellite", HD: "the Henry Draper Catalogue", GJ: "the catalogue of nearby stars by Gliese and Jahreiß", HIP: "the catalogue of the Hipparcos satellite", TRAPPIST: "a telescope in Chile" },
    decodeTitle: "Name decoder",
    decodeHint: "A planet from the table, chosen at random.",
    decodeGo: "Another planet",
    decode: (name, star, letter) => [`${name}: the planet ${letter} of the star ${star}.`],
    decodePrefix: (p, m) => `${p}: ${m}.`,
    decodeOther: (p) => `${p}: another catalogue, survey or name.`,
    decodeYear: (y, m) => `Found in ${y}, by ${m}.`,
    godTitle: "Who gave the name?",
    godHint: "Each planet of our Solar System except the Earth is named after a god or goddess. Choose the right one (NASA).",
    gods: { Mercury: "the swiftest of the Roman gods", Venus: "the Roman goddess of love and beauty", Mars: "the Roman god of war", Jupiter: "the king of the Roman gods", Saturn: "the Roman god of agriculture and wealth", Uranus: "the Greek god of the sky", Neptune: "the Roman god of the sea" },
    planetNames: { Mercury: "Mercury", Venus: "Venus", Mars: "Mars", Jupiter: "Jupiter", Saturn: "Saturn", Uranus: "Uranus", Neptune: "Neptune" },
    godRight: "Right!",
    godWrong: (g) => `Not quite: ${g}.`,
    godDone: (n, all) => `${n} of ${all} right.`,
    godNext: "Next",
    godAgain: "Start again",
  },
  de: {
    nf: "de",
    loading: "Wird geladen …",
    truth: { title: "Stimmt das?", yes: "Stimmt", no: "Stimmt nicht", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    starOrPlanet: { title: "Stern oder Planet?", yes: "Stern", no: "Planet", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
    source: "Zahlen: das Exoplanet Archive der NASA, die Tabelle dieser Karte (Oktober 2026).",
    systemTitle: "Buchstaben in echten Systemen",
    systemHint: "Die Planeten vom Stern nach außen (der Abstand auf einer Skala, auf der gleiche Lücken gleiche Vielfache bedeuten), mit Buchstabe und Entdeckungsjahr.",
    order: (list) => `Von innen nach außen: ${list}`,
    lettersTitle: "Wie oft jeder Buchstabe",
    lettersHint: "Alle Planeten der Tabelle nach ihrem Buchstaben. Um die meisten Sterne kennt man nur einen Planeten: b.",
    greekTitle: "Griechische Buchstaben",
    greekHint: "Die Sterne einer Figur, die einen Namen haben, mit ihrem griechischen Buchstaben (IAU). Je kleiner die Größenklasse, desto heller der Stern.",
    greekCard: (g, name, mag) => `${g} = ${name}, Größenklasse ${mag}`,
    alphaYes: "Hier ist α auch der hellste.",
    alphaNo: "Hier ist α nicht der hellste: Die Buchstaben sind alt und folgen nicht immer der Helligkeit.",
    greekSource: "Buchstaben: IAU-Katalog der Sternnamen; Helligkeit: Hipparcos, wie in der Karte.",
    prefixTitle: "Woher die Namen kommen",
    prefixHint: "Der erste Teil des Sternnamens bei allen Planeten der Tabelle.",
    prefixMeaning: { Kepler: "das Weltraumteleskop Kepler", TOI: "Kandidaten des Satelliten TESS", HD: "der Henry-Draper-Katalog", GJ: "der Katalog naher Sterne von Gliese und Jahreiß", HIP: "der Katalog des Satelliten Hipparcos", TRAPPIST: "ein Teleskop in Chile" },
    decodeTitle: "Namen-Entschlüssler",
    decodeHint: "Ein zufälliger Planet aus der Tabelle.",
    decodeGo: "Anderer Planet",
    decode: (name, star, letter) => [`${name}: der Planet ${letter} des Sterns ${star}.`],
    decodePrefix: (p, m) => `${p}: ${m}.`,
    decodeOther: (p) => `${p}: ein anderer Katalog, eine Durchmusterung oder ein Name.`,
    decodeYear: (y, m) => `Gefunden ${y}, mit der Methode: ${m}.`,
    godTitle: "Wer gab den Namen?",
    godHint: "Jeder Planet unseres Sonnensystems außer der Erde ist nach einem Gott oder einer Göttin benannt. Wähle den richtigen (NASA).",
    gods: { Mercury: "der schnellste der römischen Götter", Venus: "die römische Göttin der Liebe und Schönheit", Mars: "der römische Kriegsgott", Jupiter: "der König der römischen Götter", Saturn: "der römische Gott des Ackerbaus und des Reichtums", Uranus: "der griechische Gott des Himmels", Neptune: "der römische Gott des Meeres" },
    planetNames: { Mercury: "Merkur", Venus: "Venus", Mars: "Mars", Jupiter: "Jupiter", Saturn: "Saturn", Uranus: "Uranus", Neptune: "Neptun" },
    godRight: "Richtig!",
    godWrong: (g) => `Nicht ganz: ${g}.`,
    godDone: (n, all) => `${n} von ${all} richtig.`,
    godNext: "Weiter",
    godAgain: "Von vorn",
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en; // Japanese and Bulgarian show the English text for now
const isDe = (lang) => lang === "de";
const num = (tx, v, d = 0) => v.toLocaleString(tx.nf, { maximumFractionDigits: d });
const W = 320;
const guesses = (tx, items) => guessGame({ text: tx.guess, items });
function loaded(tx, title, hint, load, fill) {
  const p = part(title, hint);
  const wait = el("p", "hint", tx.loading);
  p.append(wait);
  load()
    .then((data) => {
      wait.remove();
      fill(p, data);
    })
    .catch(() => (wait.textContent = "—"));
  return p;
}
function bars(tx, rows, colour) {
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

// ---- 1. planets get letters
const SYSTEMS = ["Proxima Cen", "55 Cnc", "TRAPPIST-1", "KOI-351"];
function systemPart(tx) {
  return loaded(tx, tx.systemTitle, tx.systemHint, loadTable, (p, stars) => {
    let chosen = "55 Cnc";
    const byName = Object.fromEntries(stars.filter((s) => SYSTEMS.includes(s.hostname)).map((s) => [s.hostname, s]));
    const card = el("div", "sun-card");
    const H = 120;
    const canvas = stage(W, H, tx.systemTitle, (ctx) => {
      const planets = [...byName[chosen].planets].filter((q) => q.pl_orbsmax).sort((a, b) => a.pl_orbsmax - b.pl_orbsmax);
      const lo = Math.log(planets[0].pl_orbsmax) - 0.3;
      const hi = Math.log(planets[planets.length - 1].pl_orbsmax) + 0.3;
      const xOf = (au) => 40 + ((Math.log(au) - lo) / (hi - lo)) * (W - 60);
      disc(ctx, 14, 50, 9, "#ffd25a", 6);
      ctx.strokeStyle = "rgba(138, 162, 200, 0.35)";
      ctx.beginPath();
      ctx.moveTo(24, 50);
      ctx.lineTo(W - 10, 50);
      ctx.stroke();
      planets.forEach((q, i) => {
        const x = xOf(q.pl_orbsmax);
        disc(ctx, x, 50, 5, "#c9806a");
        label(ctx, letterOf(q.pl_name), x, 36, "center", "#ffffff");
        label(ctx, String(q.disc_year), x, i % 2 ? 84 : 72, "center", "#8aa2c8");
      });
    });
    const show = () => {
      const planets = [...byName[chosen].planets].sort((a, b) => a.pl_orbsmax - b.pl_orbsmax);
      card.replaceChildren(el("p", "", tx.order(planets.map((q) => `${letterOf(q.pl_name)} (${q.disc_year})`).join(" · "))), el("p", "hint", tx.source));
    };
    const { row, set } = chips(SYSTEMS, Object.fromEntries(SYSTEMS.map((s) => [s, s === "KOI-351" ? "Kepler-90" : s])), { "Proxima Cen": "#ff5a3a", "55 Cnc": "#ffd25a", "TRAPPIST-1": "#ff7a4a", "KOI-351": "#ffe6a0" }, (id) => ((chosen = id), show()));
    set(chosen);
    p.append(row, canvas, card);
  });
}
function lettersPart(tx) {
  return loaded(tx, tx.lettersTitle, tx.lettersHint, loadTable, (p, stars) => {
    const counts = countLetters(planetsOf(stars));
    p.append(bars(tx, Object.keys(counts).sort().map((l) => [l, counts[l]]), "#c9806a"), el("p", "hint", tx.source));
  });
}
export function nameLettersWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    systemPart(tx),
    lettersPart(tx),
    guesses(tx, [
      { id: "letterB", question: de ? "Wie viele der 6.423 Planeten der Tabelle heißen b?" : "How many of the 6,423 planets of the table are called b?", min: 10, max: 6423, log: true, real: 4757, tight: 0.08, near: 0.3, show: (v) => num(tx, v), realText: de ? "4.757: Um die meisten Sterne kennt man nur einen Planeten." : "4,757: round most stars only one planet is known." },
      { id: "cnc55", question: de ? "In welchem Jahr wurde 55 Cancri e gefunden, der innerste Planet seines Sterns?" : "In which year was 55 Cancri e found, the innermost planet of its star?", min: 1990, max: 2026, real: 2004, tight: 0.001, near: 0.002, show: (v) => String(v), realText: de ? "2004: nach b (1996) und d (2002). Darum heißt der innerste e." : "2004: after b (1996) and d (2002). That is why the innermost is called e." },
    ])
  );
  return root;
}

// ---- 2. stars get capital letters
const STAR_OR_PLANET = {
  en: [
    ["Alpha Centauri B", true, "A star: a capital letter."],
    ["Proxima Cen b", false, "A planet: a small letter."],
    ["16 Cyg B b", false, "A planet: the planet b of the star 16 Cyg B."],
    ["GJ 667 C", true, "A star: the third star of the system GJ 667. Five planets of the table go round it."],
    ["TRAPPIST-1 h", false, "A planet: the seventh of TRAPPIST-1."],
    ["55 Cnc B", true, "A star: the companion of 55 Cancri."],
  ],
  de: [
    ["Alpha Centauri B", true, "Ein Stern: ein großer Buchstabe."],
    ["Proxima Cen b", false, "Ein Planet: ein kleiner Buchstabe."],
    ["16 Cyg B b", false, "Ein Planet: der Planet b des Sterns 16 Cyg B."],
    ["GJ 667 C", true, "Ein Stern: der dritte Stern des Systems GJ 667. Fünf Planeten der Tabelle kreisen um ihn."],
    ["TRAPPIST-1 h", false, "Ein Planet: der siebte von TRAPPIST-1."],
    ["55 Cnc B", true, "Ein Stern: der Begleiter von 55 Cancri."],
  ],
};
export function nameStarsWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    truthGame(STAR_OR_PLANET[de ? "de" : "en"], tx.starOrPlanet),
    guesses(tx, [
      { id: "capital", question: de ? "Wie viele der 4.819 Sterne der Tabelle tragen einen großen Buchstaben (A, B oder C) am Ende?" : "How many of the 4,819 stars of the table carry a capital letter (A, B or C) at the end?", min: 1, max: 4819, log: true, real: 112, tight: 0.1, near: 0.4, show: (v) => num(tx, v), realText: de ? "112: Sterne in Systemen mit mehreren Sternen." : "112: stars in systems with several stars." },
    ])
  );
  return root;
}

// ---- 3. Greek letters
function greekPart(tx, lang) {
  return loaded(tx, tx.greekTitle, tx.greekHint, loadSky, (p, data) => {
    const ids = Object.keys(BAYER);
    let chosen = "Ori";
    let pts = [];
    let lines = [];
    const card = el("div", "sun-card");
    const H = 220;
    const canvas = stage(W, H, tx.greekTitle, (ctx) => {
      if (!pts.length) return;
      const xs = pts.map((q) => q.x);
      const ys = pts.map((q) => q.y);
      const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) || 1;
      const k = Math.min((W - 50) / span, (H - 40) / span);
      const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
      const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
      const X = (q) => W / 2 + (q.x - cx) * k;
      const Y = (q) => H / 2 - (q.y - cy) * k;
      const byId = Object.fromEntries(pts.map((q) => [q.id, q]));
      ctx.strokeStyle = "rgba(138, 162, 200, 0.45)";
      for (const line of lines)
        for (let i = 1; i < line.length; i++) {
          const a = byId[line[i - 1]];
          const b = byId[line[i]];
          if (!a || !b) continue;
          ctx.beginPath();
          ctx.moveTo(X(a), Y(a));
          ctx.lineTo(X(b), Y(b));
          ctx.stroke();
        }
      for (const q of pts) disc(ctx, X(q), Y(q), Math.max(1.5, 4.2 - q.mag * 0.6), "#e8eef8");
      for (const [g, , hip] of BAYER[chosen]) {
        const q = byId[hip];
        if (q) label(ctx, GREEK[g], X(q) + 9, Y(q) - 5, "left", "#ffd25a");
      }
    });
    const show = (id) => {
      chosen = id;
      const stars = figureStars(data, id);
      pts = viewFigure(stars, 0);
      lines = data.constellations.find((c) => c.id === id).lines;
      const mags = Object.fromEntries(stars.map((s) => [s.id, s.mag]));
      card.replaceChildren(
        ...BAYER[id].map(([g, name, hip]) => el("p", "", tx.greekCard(GREEK[g], name, mags[hip] != null ? num(tx, mags[hip], 2) : "?"))),
        el("strong", "", alphaBrightest(BAYER[id], mags) ? tx.alphaYes : tx.alphaNo),
        el("p", "hint", tx.greekSource)
      );
    };
    const names = Object.fromEntries(ids.map((id) => [id, data.constellations.find((c) => c.id === id)[isDe(lang) ? "de" : "en"]]));
    const { row, set } = chips(ids, names, { Ori: "#9fd0ff", Gem: "#ffd25a", Tau: "#ffb35c", Leo: "#ffe6a0" }, show);
    set(chosen);
    p.append(row, canvas, card);
  });
}
export function nameGreekWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    greekPart(tx, lang),
    guesses(tx, [
      { id: "greek24", question: de ? "Wie viele Buchstaben hat das griechische Alphabet?" : "How many letters does the Greek alphabet have?", min: 5, max: 50, real: 24, tight: 0.01, near: 0.1, show: (v) => String(v), realText: de ? "24, von Alpha bis Omega." : "24, from alpha to omega." },
      { id: "iau1922", question: de ? "In welchem Jahr einigte sich die IAU auf die 88 Sternbilder?" : "In which year did the IAU agree on the 88 constellations?", min: 1800, max: 2026, real: 1922, tight: 0.002, near: 0.01, show: (v) => String(v), realText: de ? "1922; auf ihre Grenzen 1928." : "1922; on their boundaries in 1928." },
    ])
  );
  return root;
}

// ---- 4. catalogues and telescopes
function prefixPart(tx) {
  return loaded(tx, tx.prefixTitle, tx.prefixHint, loadTable, (p, stars) => {
    const counts = {};
    for (const s of stars) counts[prefixOf(s.hostname)] = (counts[prefixOf(s.hostname)] ?? 0) + s.planets.length;
    const rows = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    p.append(bars(tx, rows, "#9fd0ff"), el("p", "hint", tx.source));
  });
}
const METHOD_NAMES = {
  en: { Transit: "transit", "Radial Velocity": "the wobble of its star", Microlensing: "microlensing", Imaging: "a photo" },
  de: { Transit: "Transit", "Radial Velocity": "Wackeln des Sterns", Microlensing: "Mikrolinse", Imaging: "Foto" },
};
function decodePart(tx, lang) {
  return loaded(tx, tx.decodeTitle, tx.decodeHint, loadTable, (p, stars) => {
    const planets = planetsOf(stars).filter((q) => /^[b-z]$/.test(letterOf(q.pl_name)));
    const card = el("div", "sun-card");
    const methods = METHOD_NAMES[isDe(lang) ? "de" : "en"];
    const pick = () => {
      const q = planets[Math.floor(Math.random() * planets.length)];
      const pre = prefixOf(q.star.hostname);
      const meaning = tx.prefixMeaning[pre];
      card.replaceChildren(
        el("strong", "", q.pl_name),
        ...tx.decode(q.pl_name, q.star.hostname, letterOf(q.pl_name)).map((l) => el("p", "", l)),
        el("p", "", meaning ? tx.decodePrefix(pre, meaning) : tx.decodeOther(pre)),
        el("p", "", tx.decodeYear(q.disc_year, methods[q.discoverymethod] ?? q.discoverymethod))
      );
    };
    pick();
    p.append(card, button("uni-primary", tx.decodeGo, pick));
  });
}
export function nameCatalogWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    prefixPart(tx),
    decodePart(tx, lang),
    guesses(tx, [
      { id: "keplerN", question: de ? "Wie viele Planeten der Tabelle haben einen Stern, der mit „Kepler“ beginnt?" : "How many planets of the table have a star whose name begins with “Kepler”?", min: 10, max: 6423, log: true, real: 2743, tight: 0.08, near: 0.3, show: (v) => num(tx, v), realText: de ? "2.743: mehr als von jedem anderen Namen." : "2,743: more than for any other name." },
    ])
  );
  return root;
}

// ---- 5. names with a story
function godPart(tx) {
  const p = part(tx.godTitle, tx.godHint);
  const box = el("div", "sun-stage");
  p.append(box);
  const planets = Object.keys(tx.gods);
  let i = 0;
  let score = 0;
  const show = () => {
    box.replaceChildren();
    if (i >= planets.length) {
      box.append(el("p", "sun-score", tx.godDone(score, planets.length)), button("uni-link", tx.godAgain, () => ((i = 0), (score = 0), show())));
      return;
    }
    const id = planets[i];
    // the right answer and two others, in a fixed but mixed order
    const others = planets.filter((x) => x !== id);
    const options = [id, others[(i * 2 + 1) % others.length], others[(i * 3 + 4) % others.length]];
    const order = [0, 1, 2].sort((a, b) => ((a * 7 + i) % 3) - ((b * 7 + i) % 3));
    box.append(el("p", "sun-q", `${i + 1}/${planets.length} · ${tx.planetNames[id]}`));
    const row = el("div", "learn-quiz-options");
    row.style.display = "grid";
    row.style.gap = "6px";
    for (const k of order) {
      const o = options[k];
      row.append(
        button("sun-layer", tx.gods[o], () => {
          const ok = o === id;
          if (ok) score++;
          row.replaceChildren();
          const a = el("div", `sun-answer ${ok ? "tight" : "far"}`);
          a.setAttribute("role", "status");
          a.append(el("strong", "", ok ? tx.godRight : tx.godWrong(tx.gods[id])));
          box.append(a, button("uni-primary", tx.godNext, () => (i++, show())));
        })
      );
    }
    box.append(row);
  };
  show();
  return p;
}
const STORIES = {
  en: [
    ["You can buy the name of a star.", false, "No: the IAU sells no names and distances itself from such offers."],
    ["51 Pegasi b is also called Dimidium.", true, "Yes, from a public contest of the IAU; its star is called Helvetios."],
    ["Uranus is named after a Greek god.", true, "Yes: after the Greek god of the sky (NASA). The other planets bear Roman names."],
    ["A name like Dimidium replaces the scientific name.", false, "No: both stay side by side."],
  ],
  de: [
    ["Man kann den Namen eines Sterns kaufen.", false, "Nein: Die IAU verkauft keine Namen und distanziert sich von solchen Angeboten."],
    ["51 Pegasi b heißt auch Dimidium.", true, "Ja, aus einem öffentlichen Wettbewerb der IAU; sein Stern heißt Helvetios."],
    ["Uranus ist nach einem griechischen Gott benannt.", true, "Ja: nach dem griechischen Gott des Himmels (NASA). Die anderen Planeten tragen römische Namen."],
    ["Ein Name wie Dimidium ersetzt die wissenschaftliche Bezeichnung.", false, "Nein: Beide bleiben nebeneinander bestehen."],
  ],
};
export function nameStoriesWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(godPart(tx), truthGame(STORIES[de ? "de" : "en"], tx.truth));
  return root;
}
