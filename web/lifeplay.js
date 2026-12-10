// The learning path "The life of stars", made to play with (the phase "play", see widgetOf in learn.js): five steps with small 2D pictures
// and games. Numbers from the step texts (NASA): about 90 % of stars are on the main sequence; the Sun spends about 10 billion years there,
// is about 4.6 billion years old and becomes a red giant in about 5 billion years; the heaviest stars live only a few million years, some
// light ones trillions of years; stars up to about 7 Sun masses end as white dwarfs, stars above about 8 (another NASA page: 7) as
// supernovae. From the NASA table of the map (data/stars.json): temperature, radius and mass of the stars; the brightness is worked out
// from them (radius squared times (temperature / 5,772 K) to the fourth power). The Sun's mass: 1.9885e30 kg (NASA Sun fact sheet), its
// radius 695,700 km. Tests: tests/lifeplay.test.mjs.

import { guessGame } from "./guess.js";
import { el, button, still, stage, disc, label, part, chips, truthGame } from "./alphaplay.js";
import { loadTable, SUN_KM, EARTH_KM } from "./exoplay.js";
import { luminosity } from "./starplay.js";

export const SUN_KG = 1.9885e30;
export const TEASPOON_M3 = 5e-6;
// the mean density of a star in kg per cubic metre
export const density = (mass, radius) => (mass * SUN_KG) / ((4 / 3) * Math.PI * (radius * SUN_KM * 1000) ** 3);
export const teaspoonKg = (mass, radius) => density(mass, radius) * TEASPOON_M3;
// what the end of a star of this mass is, after the NASA pages
export const endOf = (mass) => (mass < 7 ? "white" : mass > 8 ? "nova" : "unsure");
// the kind of star in a diagram of brightness against temperature: white dwarfs below, giants above the main sequence
export function kindOf(star) {
  if (star.st_rad < 0.05) return "dwarf";
  if (star.st_rad > 10) return "giant";
  return "main";
}

const TEXT = {
  en: {
    nf: "en",
    loading: "Loading …",
    truth: { title: "True or false?", yes: "True", no: "False", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
    source: "Numbers: the NASA Exoplanet Archive, the table of this map (October 2026).",
    hrTitle: "Brightness against temperature",
    hrHint: "Each dot is a star of the table: to the left hot, to the right cool; up bright, down faint. Most lie on a band: the main sequence. Giants lie above it, white dwarfs below.",
    hrAxisHot: "hot",
    hrAxisCool: "cool",
    hrAxisBright: "bright",
    hrCounts: (m, g, d) => `Main sequence: ${m} · bigger than 10 Suns: ${g} · white dwarfs and the like: ${d}`,
    sunLifeTitle: "The Sun's life",
    sunLifeHint: "A bar of the Sun's main sequence, about 10 billion years (NASA). The arrow shows today: about 4.6 billion years.",
    birth: "birth",
    today: "today",
    giant: "red giant",
    tankTitle: "Who lives how long?",
    tankHint: "Heavy stars use their fuel faster (NASA). Each bar is a lifetime; the scale goes up ten times with every step.",
    lives: { heavy: "Heaviest stars: a few million years", sun: "Sun: about 10 billion years on the main sequence", light: "Some light stars: trillions of years" },
    massTitle: "How heavy are the stars of the table?",
    massHint: "The masses of the stars, in Sun masses. Proxima Centauri has about an eighth.",
    futureTitle: "The Sun in the future",
    futureHint: "Move the slider into the future. In about 5 billion years the hydrogen in the core runs out, the core collapses and the Sun swells into a red giant (NASA). Its size is only suggested here.",
    future: (y) => `In ${y} billion years`,
    futureNow: "Today",
    giantsTitle: "Giants in the table",
    giantsHint: "The biggest star of the table next to the Sun (small dot on the left), at the same scale.",
    giantsCount: (n) => `${n} stars of the table are more than 10 times as big as the Sun.`,
    wdTitle: "As small as the Earth",
    wdHint: "WD 1856+534, a white dwarf of the table, next to the Earth, at the same scale. Its planet is bigger than the star itself.",
    wdCard: (km, e) => `WD 1856+534: ${km} km in radius, ${e} times the Earth.`,
    wdPlanet: (r) => `Its planet b: ${r} Earth radii.`,
    spoonTitle: "A teaspoon of white dwarf",
    spoonCard: (t) => `Worked out from mass and size in the table: on average ${t} tonnes per teaspoon.`,
    spoonNasa: "NASA says: more than a pickup truck. The average here is less, because the star is denser inside than on average.",
    endTitle: "How does a star end?",
    endHint: "Choose the mass of a star at its birth, in Sun masses.",
    ends: { white: "It ends as a white dwarf, like the Sun.", nova: "It explodes as a supernova; its core can become a black hole.", unsure: "Here the NASA pages differ: one sets the border at 7, the other at 8 Sun masses." },
    massNow: (m) => `${m} Sun masses`,
  },
  de: {
    nf: "de",
    loading: "Wird geladen …",
    truth: { title: "Stimmt das?", yes: "Stimmt", no: "Stimmt nicht", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
    source: "Zahlen: das Exoplanet Archive der NASA, die Tabelle dieser Karte (Oktober 2026).",
    hrTitle: "Helligkeit gegen Temperatur",
    hrHint: "Jeder Punkt ist ein Stern der Tabelle: links heiß, rechts kühl; oben hell, unten schwach. Die meisten liegen auf einem Band: der Hauptreihe. Riesen liegen darüber, Weiße Zwerge darunter.",
    hrAxisHot: "heiß",
    hrAxisCool: "kühl",
    hrAxisBright: "hell",
    hrCounts: (m, g, d) => `Hauptreihe: ${m} · größer als 10 Sonnen: ${g} · Weiße Zwerge und Ähnliche: ${d}`,
    sunLifeTitle: "Das Leben der Sonne",
    sunLifeHint: "Ein Balken für die Hauptreihe der Sonne, etwa 10 Milliarden Jahre (NASA). Der Pfeil zeigt heute: etwa 4,6 Milliarden Jahre.",
    birth: "Geburt",
    today: "heute",
    giant: "Roter Riese",
    tankTitle: "Wer lebt wie lange?",
    tankHint: "Schwere Sterne verbrauchen ihren Brennstoff schneller (NASA). Jeder Balken ist eine Lebenszeit; die Skala wird mit jedem Schritt zehnmal größer.",
    lives: { heavy: "Schwerste Sterne: wenige Millionen Jahre", sun: "Sonne: etwa 10 Milliarden Jahre auf der Hauptreihe", light: "Manche leichten Sterne: Billionen Jahre" },
    massTitle: "Wie schwer sind die Sterne der Tabelle?",
    massHint: "Die Massen der Sterne, in Sonnenmassen. Proxima Centauri hat etwa ein Achtel.",
    futureTitle: "Die Sonne in der Zukunft",
    futureHint: "Schieb den Regler in die Zukunft. In etwa 5 Milliarden Jahren geht im Kern der Wasserstoff aus, der Kern stürzt ein, und die Sonne bläht sich zum Roten Riesen auf (NASA). Ihre Größe ist hier nur angedeutet.",
    future: (y) => `In ${y} Milliarden Jahren`,
    futureNow: "Heute",
    giantsTitle: "Riesen in der Tabelle",
    giantsHint: "Der größte Stern der Tabelle neben der Sonne (kleiner Punkt links), im selben Maßstab.",
    giantsCount: (n) => `${n} Sterne der Tabelle sind mehr als 10-mal so groß wie die Sonne.`,
    wdTitle: "So klein wie die Erde",
    wdHint: "WD 1856+534, ein Weißer Zwerg der Tabelle, neben der Erde, im selben Maßstab. Sein Planet ist größer als der Stern selbst.",
    wdCard: (km, e) => `WD 1856+534: ${km} km Radius, ${e}-mal die Erde.`,
    wdPlanet: (r) => `Sein Planet b: ${r} Erdradien.`,
    spoonTitle: "Ein Teelöffel Weißer Zwerg",
    spoonCard: (t) => `Berechnet aus Masse und Größe der Tabelle: im Mittel ${t} Tonnen pro Teelöffel.`,
    spoonNasa: "Die NASA sagt: mehr als ein Pick-up. Der Mittelwert hier ist kleiner, weil der Stern innen dichter ist als im Mittel.",
    endTitle: "Wie endet ein Stern?",
    endHint: "Wähle die Masse eines Sterns bei seiner Geburt, in Sonnenmassen.",
    ends: { white: "Er endet als Weißer Zwerg, wie die Sonne.", nova: "Er explodiert als Supernova; sein Kern kann zu einem Schwarzen Loch werden.", unsure: "Hier sind sich die NASA-Seiten nicht einig: Eine setzt die Grenze bei 7, die andere bei 8 Sonnenmassen." },
    massNow: (m) => `${m} Sonnenmassen`,
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en; // Japanese and Bulgarian show the English text for now
const isDe = (lang) => lang === "de";
const num = (tx, v, d = 0) => v.toLocaleString(tx.nf, { maximumFractionDigits: d });
const sig = (tx, v) => v.toLocaleString(tx.nf, { maximumSignificantDigits: 2 });
const W = 320;
const guesses = (tx, items) => guessGame({ text: tx.guess, items });
function loaded(tx, title, hint, fill) {
  const p = part(title, hint);
  const wait = el("p", "hint", tx.loading);
  p.append(wait);
  loadTable()
    .then((stars) => {
      wait.remove();
      fill(p, stars);
    })
    .catch(() => (wait.textContent = "—"));
  return p;
}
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

// ---- 1. the main sequence
const HR_MARK = ["Proxima Cen", "51 Peg", "HD 18438", "WD 1856+534"];
function hrPart(tx, lang) {
  return loaded(tx, tx.hrTitle, tx.hrHint, (p, stars) => {
    const list = stars.filter((s) => s.st_teff && s.st_rad && s.st_teff < 30000);
    const H = 240;
    const tLo = Math.log(2000);
    const tHi = Math.log(30000);
    const lLo = Math.log10(1e-5);
    const lHi = Math.log10(1e4);
    const X = (k) => 30 + ((tHi - Math.log(k)) / (tHi - tLo)) * (W - 40); // hot to the left
    const Y = (l) => H - 24 - ((Math.log10(l) - lLo) / (lHi - lLo)) * (H - 40);
    let mark = "51 Peg";
    const canvas = stage(W, H, tx.hrTitle, (ctx) => {
      for (const s of list) {
        const x = X(s.st_teff);
        const y = Y(luminosity(s.st_rad, s.st_teff));
        ctx.fillStyle = s.color;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
      ctx.globalAlpha = 1;
      disc(ctx, X(5772), Y(1), 4, "#ffd25a", 6);
      label(ctx, isDe(lang) ? "Sonne" : "Sun", X(5772) + 7, Y(1) + 4, "left", "#ffd25a");
      const s = list.find((x) => x.hostname === mark);
      if (s) {
        const x = X(s.st_teff);
        const y = Y(luminosity(s.st_rad, s.st_teff));
        ctx.strokeStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.stroke();
        label(ctx, s.hostname, x + (x > W - 90 ? -10 : 10), y - 8, x > W - 90 ? "right" : "left", "#ffffff");
      }
      label(ctx, tx.hrAxisHot, 30, H - 6, "left", "#8aa2c8");
      label(ctx, tx.hrAxisCool, W - 10, H - 6, "right", "#8aa2c8");
      label(ctx, tx.hrAxisBright, 4, 14, "left", "#8aa2c8");
    });
    const kinds = { main: 0, giant: 0, dwarf: 0 };
    for (const s of list) kinds[kindOf(s)]++;
    const { row, set } = chips(HR_MARK, Object.fromEntries(HR_MARK.map((h) => [h, h])), Object.fromEntries(HR_MARK.map((h) => [h, stars.find((s) => s.hostname === h).color])), (id) => (mark = id));
    set(mark);
    p.append(row, canvas, el("p", "", tx.hrCounts(num(tx, kinds.main), num(tx, kinds.giant), num(tx, kinds.dwarf))), el("p", "hint", tx.source));
  });
}
function sunLifePart(tx) {
  const p = part(tx.sunLifeTitle, tx.sunLifeHint);
  const H = 90;
  p.append(
    stage(W, H, tx.sunLifeTitle, (ctx) => {
      const x0 = 20;
      const x1 = W - 20;
      const xOf = (gyr) => x0 + (gyr / 10) * (x1 - x0);
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, "#ffe6a0");
      g.addColorStop(1, "#ffb35c");
      ctx.fillStyle = g;
      ctx.fillRect(x0, 34, x1 - x0, 16);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(xOf(4.6), 30);
      ctx.lineTo(xOf(4.6) - 6, 20);
      ctx.lineTo(xOf(4.6) + 6, 20);
      ctx.fill();
      label(ctx, tx.today, xOf(4.6), 14, "center", "#ffffff");
      label(ctx, tx.birth, x0, 68, "left", "#8aa2c8");
      label(ctx, tx.giant, x1, 68, "right", "#ff7a4a");
    })
  );
  return p;
}
export function lifeMainWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    hrPart(tx, lang),
    sunLifePart(tx),
    guesses(tx, [
      { id: "main90", question: de ? "Wie viel Prozent der Sterne sind auf der Hauptreihe?" : "What per cent of stars are on the main sequence?", min: 1, max: 100, real: 90, tight: 0.03, near: 0.12, show: (v) => `${v} %`, realText: de ? "Rund 90 % (NASA)." : "About 90 % (NASA)." },
      { id: "sunMain", question: de ? "Wie viele Milliarden Jahre verbringt die Sonne auf der Hauptreihe?" : "How many billion years does the Sun spend on the main sequence?", min: 0.1, max: 1000, log: true, step: 0.1, real: 10, tight: 0.05, near: 0.25, show: (v) => (de ? `${num(tx, v, 1)} Milliarden Jahre` : `${num(tx, v, 1)} billion years`), realText: de ? "Etwa 10 Milliarden Jahre (NASA): Sie ist etwa in der Mitte." : "About 10 billion years (NASA): it is about halfway." },
    ])
  );
  return root;
}

// ---- 2. mass decides
function tankPart(tx) {
  const p = part(tx.tankTitle, tx.tankHint);
  // lifetimes in years, on a scale of powers of ten: a few million, 10 billion, trillions (the bars end at 1e6 · 3, 1e10, 1e12)
  const rows = [
    ["heavy", 3e6, "#9fd0ff"],
    ["sun", 1e10, "#ffd25a"],
    ["light", 1e12, "#ff7a4a"],
  ];
  const H = 120;
  p.append(
    stage(W, H, tx.tankTitle, (ctx) => {
      const lo = 5;
      const hi = 12.5;
      const xOf = (y) => 10 + ((Math.log10(y) - lo) / (hi - lo)) * (W - 20);
      rows.forEach(([id, y, c], i) => {
        ctx.fillStyle = c;
        ctx.fillRect(10, 14 + i * 32, xOf(y) - 10, 12);
        label(ctx, tx.lives[id], 12, 40 + i * 32, "left", "#c8d4ea");
      });
    })
  );
  return p;
}
function massPart(tx) {
  return loaded(tx, tx.massTitle, tx.massHint, (p, stars) => {
    const edges = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 10];
    const rows = edges.slice(0, -1).map((a, i) => [`${num(tx, a, 2)}–${num(tx, edges[i + 1], 2)}`, stars.filter((s) => s.st_mass >= a && s.st_mass < edges[i + 1]).length]);
    const max = Math.max(...rows.map((r) => r[1]));
    const list = el("div", "exo-bars");
    for (const [name, n] of rows) {
      const row = el("div", "exo-bar");
      const bar = el("span", "exo-bar-fill");
      bar.style.width = `${Math.max(1.5, (n / max) * 100)}%`;
      bar.style.background = "#ffd25a";
      row.append(el("span", "exo-bar-name", name), bar, el("span", "exo-bar-n", num(tx, n)));
      list.append(row);
    }
    p.append(list, el("p", "hint", tx.source));
  });
}
export function lifeMassWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    tankPart(tx),
    massPart(tx),
    guesses(tx, [
      { id: "proximaMass", question: de ? "Welchen Bruchteil der Sonnenmasse hat Proxima Centauri? (in Prozent)" : "What part of the Sun's mass does Proxima Centauri have? (in per cent)", min: 1, max: 100, step: 0.1, real: 12.2, tight: 0.08, near: 0.3, show: (v) => `${num(tx, v, 1)} %`, realText: de ? "12,2 %, etwa ein Achtel (NASA-Tabelle)." : "12.2 %, about an eighth (NASA table)." },
    ])
  );
  return root;
}

// ---- 3. the red giant
function futurePart(tx) {
  const p = part(tx.futureTitle, tx.futureHint);
  const s = slider(0, 6, 0.1, 0, tx.futureTitle);
  const at = el("p", "sun-count");
  const H = 200;
  const canvas = stage(W, H, tx.futureTitle, (ctx) => {
    const y = Number(s.value);
    const swell = y < 5 ? 0 : (y - 5) / 1; // only suggested, not to scale
    const r = 14 + swell * 70;
    const c = y < 5 ? "#ffd25a" : `rgb(255, ${Math.round(210 - swell * 90)}, ${Math.round(90 - swell * 40)})`;
    disc(ctx, W / 2, H / 2, r, c, 10);
  });
  const update = () => (at.textContent = Number(s.value) === 0 ? tx.futureNow : tx.future(num(tx, Number(s.value), 1)));
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, at);
  return p;
}
function giantsPart(tx) {
  return loaded(tx, tx.giantsTitle, tx.giantsHint, (p, stars) => {
    const big = stars.filter((s) => s.st_rad).sort((a, b) => b.st_rad - a.st_rad).slice(0, 3);
    const H = 210;
    const unit = 95 / big[0].st_rad; // pixels per Sun radius
    p.append(
      stage(W, H, tx.giantsTitle, (ctx) => {
        disc(ctx, 8, H / 2, Math.max(1, unit), "#ffd25a", 3);
        const r = big[0].st_rad * unit;
        disc(ctx, 22 + r, H / 2, r, big[0].color);
        label(ctx, big[0].hostname, 22 + r, H / 2 + 4, "center", "#3a2410");
      }),
      el("p", "", big.map((s) => `${s.hostname}: ${num(tx, s.st_rad, 1)} × ☉`).join(" · ")),
      el("strong", "", tx.giantsCount(num(tx, stars.filter((s) => s.st_rad > 10).length))),
      el("p", "hint", tx.source)
    );
  });
}
export function lifeGiantWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    futurePart(tx),
    giantsPart(tx),
    guesses(tx, [
      { id: "giant5", question: de ? "In wie vielen Milliarden Jahren wird die Sonne ein Roter Riese?" : "In how many billion years will the Sun become a red giant?", min: 0.1, max: 100, log: true, step: 0.1, real: 5, tight: 0.05, near: 0.25, show: (v) => (de ? `${num(tx, v, 1)} Milliarden Jahren` : `${num(tx, v, 1)} billion years`), realText: de ? "In etwa 5 Milliarden Jahren (NASA)." : "In about 5 billion years (NASA)." },
    ])
  );
  return root;
}

// ---- 4. white dwarfs
function wdPart(tx) {
  return loaded(tx, tx.wdTitle, tx.wdHint, (p, stars) => {
    const s = stars.find((x) => x.hostname === "WD 1856+534");
    const planet = s.planets[0];
    const starKm = s.st_rad * SUN_KM;
    const H = 170;
    const unit = 55 / Math.max(starKm, planet.pl_rade * EARTH_KM, EARTH_KM);
    p.append(
      stage(W, H, tx.wdTitle, (ctx) => {
        disc(ctx, 60, H / 2, starKm * unit, s.color, 8);
        label(ctx, "WD 1856+534", 60, H - 12, "center", "#8aa2c8");
        disc(ctx, 160, H / 2, EARTH_KM * unit, "#3f7fd6");
        label(ctx, isDe(tx.nf) ? "Erde" : "Earth", 160, H - 12, "center", "#8aa2c8");
        disc(ctx, 255, H / 2, planet.pl_rade * EARTH_KM * unit, "#c9806a");
        label(ctx, "b", 255, H - 12, "center", "#8aa2c8");
      }),
      el("p", "", tx.wdCard(num(tx, Math.round(starKm / 10) * 10), num(tx, starKm / EARTH_KM, 1))),
      el("p", "", tx.wdPlanet(num(tx, planet.pl_rade, 1))),
      el("h4", "", tx.spoonTitle),
      el("strong", "", tx.spoonCard(num(tx, teaspoonKg(s.st_mass, s.st_rad) / 1000, 1))),
      el("p", "", tx.spoonNasa),
      el("p", "hint", tx.source)
    );
  });
}
const WD_TRUTH = {
  en: [
    ["The Sun will end as a white dwarf.", true, "Yes: stars up to about 7 Sun masses end as white dwarfs (NASA)."],
    ["A white dwarf is usually as big as the Sun.", false, "No: usually as big as the Earth (NASA)."],
    ["A white dwarf cools down over billions of years.", true, "Yes, slowly (NASA)."],
  ],
  de: [
    ["Die Sonne wird als Weißer Zwerg enden.", true, "Ja: Sterne bis etwa zur siebenfachen Sonnenmasse enden als Weiße Zwerge (NASA)."],
    ["Ein Weißer Zwerg ist meist so groß wie die Sonne.", false, "Nein: meist so groß wie die Erde (NASA)."],
    ["Ein Weißer Zwerg kühlt über Milliarden Jahre ab.", true, "Ja, langsam (NASA)."],
  ],
};
export function lifeWhiteWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  root.append(wdPart(tx), truthGame(WD_TRUTH[isDe(lang) ? "de" : "en"], tx.truth));
  return root;
}

// ---- 5. supernova and stardust
function endPart(tx) {
  const p = part(tx.endTitle, tx.endHint);
  const s = slider(0, 100, 1, 30, tx.endTitle);
  // the slider runs on a scale of powers of ten from 0.1 to 50 Sun masses
  const massOf = () => 0.1 * 500 ** (Number(s.value) / 100);
  const at = el("p", "sun-count");
  const card = el("strong", "");
  const H = 150;
  const canvas = stage(W, H, tx.endTitle, (ctx, t) => {
    const m = massOf();
    const end = endOf(m);
    const cx = W / 2;
    const cy = H / 2;
    if (end === "nova") {
      const k = still() ? 0.5 : (t % 2.5) / 2.5;
      ctx.strokeStyle = `rgba(255, 200, 120, ${1 - k})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 10 + k * 60, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
      disc(ctx, cx, cy, 4, "#ffffff", 10);
    } else if (end === "white") {
      ctx.strokeStyle = "rgba(120, 220, 200, 0.45)";
      ctx.beginPath();
      ctx.arc(cx, cy, 50, 0, Math.PI * 2);
      ctx.stroke();
      disc(ctx, cx, cy, 4, "#eaf2ff", 8);
    } else {
      label(ctx, "?", cx, cy + 8, "center", "#ffd25a");
    }
  });
  const update = () => {
    const m = massOf();
    at.textContent = tx.massNow(num(tx, m, m < 1 ? 2 : 1));
    card.textContent = tx.ends[endOf(m)];
  };
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, at, card);
  return p;
}
const NOVA_TRUTH = {
  en: [
    ["Everything on the Earth, our bodies too, is made of elements that formed in the cores of stars.", true, "Yes (NASA)."],
    ["Stars fuse carbon into heavier elements such as oxygen, neon and magnesium.", true, "Yes, in their core."],
    ["The Sun will explode as a supernova.", false, "No: it is too light; it ends as a white dwarf."],
  ],
  de: [
    ["Alles auf der Erde, auch unser Körper, besteht aus Elementen, die in den Kernen von Sternen entstanden sind.", true, "Ja (NASA)."],
    ["Sterne verschmelzen Kohlenstoff zu schwereren Elementen wie Sauerstoff, Neon und Magnesium.", true, "Ja, in ihrem Kern."],
    ["Die Sonne wird als Supernova explodieren.", false, "Nein: Sie ist zu leicht; sie endet als Weißer Zwerg."],
  ],
};
export function lifeNovaWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    endPart(tx),
    truthGame(NOVA_TRUTH[de ? "de" : "en"], tx.truth),
    guesses(tx, [
      { id: "nova8", question: de ? "Ab wie vielen Sonnenmassen endet ein Stern als Supernova?" : "From how many Sun masses does a star end as a supernova?", min: 1, max: 100, log: true, step: 0.5, real: 8, tight: 0.13, near: 0.4, show: (v) => (de ? `${num(tx, v, 1)} Sonnenmassen` : `${num(tx, v, 1)} Sun masses`), realText: de ? "Mehr als etwa 8 (NASA); eine andere NASA-Seite nennt 7." : "More than about 8 (NASA); another NASA page says 7." },
    ])
  );
  return root;
}
