// The learning path "The Big Bang", made to play with (the phase "play", see widgetOf in learn.js): five steps with small 2D pictures and
// games. Facts from the step texts: the universe began about 13.8 billion years ago with a rapid expansion (NASA); one second after, an
// extremely hot soup of light and particles; the first elements hydrogen, helium and traces of lithium and beryllium, most of today's
// helium after five minutes, heavier elements later from stars (NASA); the oldest light about 380,000 years after the Big Bang (path "The
// observable universe"), then about 200 million years dark (NASA), the first galaxies gathering over several hundred million years;
// 1998 the accelerating expansion, Nobel Prize 2011 for Riess, Perlmutter and Schmidt; dark energy about 68 % (NASA; other NASA pages
// 68.3 to 70 %), dark matter 27 %, normal matter 5 %; the Sun a red giant in about 5 billion years; Milky Way and Andromeda 50:50 in the
// next 10 billion years (2025). Pictures are sketches and play models; the texts say so. Tests: tests/bbplay.test.mjs.

import { guessGame } from "./guess.js";
import { el, button, still, stage, disc, label, part, chips, truthGame } from "./alphaplay.js";

const YEAR_S = 365.25 * 86400;
export const AGE_YEARS = 13.8e9;
// the moments of the early universe, in seconds after the Big Bang
export const MOMENTS = [
  ["soup", 1],
  ["helium", 5 * 60],
  ["light", 380000 * YEAR_S],
  ["dark", (380000 + 200e6) * YEAR_S],
  ["sun", (AGE_YEARS - 4.6e9) * YEAR_S],
  ["now", AGE_YEARS * YEAR_S],
];
// the moment last reached at a time t (seconds after the Big Bang)
export const momentAt = (t) => MOMENTS.filter(([, s]) => s <= t).pop()?.[0] ?? null;
// where each element came from, as the step text says
export const ORIGIN = { H: "bang", He: "bang", Li: "bang", Be: "bang", C: "stars", O: "stars", Fe: "stars" };
// the play model of the expansion: the distance between two galaxies after time t, at a constant or a growing speed
export const spread = (t, speedingUp) => 1 + t + (speedingUp ? t * t * 0.6 : 0);

const TEXT = {
  en: {
    nf: "en",
    truth: { title: "True or false?", yes: "True", no: "False", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
    sketch: "A sketch: not to measure.",
    model: "A play model: it shows the idea, not real numbers.",
    timeTitle: "From the first second until today",
    timeHint: "Each step of the slider is ten times as long as the one before.",
    moments: {
      soup: "1 second: an extremely hot soup of light and particles.",
      helium: "5 minutes: most of today's helium has formed.",
      light: "380,000 years: the oldest light we can see.",
      dark: "About 200 million years later: the dark times end, the first stars and galaxies gather.",
      sun: "9.2 billion years: the Sun forms.",
      now: "13.8 billion years: today.",
    },
    before: "Before the first second.",
    after: (v) => `after ${v}`,
    units: { s: "seconds", min: "minutes", y: "years", my: "million years", gy: "billion years" },
    sortTitle: "Big Bang or stars?",
    sortHint: "Where does each element come from? The first ones formed in the Big Bang, the heavier ones later in the stars.",
    elements: { H: "Hydrogen", He: "Helium", Li: "Lithium", Be: "Beryllium", C: "Carbon", O: "Oxygen", Fe: "Iron" },
    origins: { bang: "Big Bang", stars: "Stars" },
    sortRight: "Right!",
    sortWrong: (o) => `Not quite: the answer is ${o}.`,
    traces: "Only traces of lithium and beryllium formed in the Big Bang.",
    sortDone: (n, all) => `${n} of ${all} right.`,
    sortAgain: "Start again",
    sortNext: "Next element",
    darkTitle: "The dark times",
    darkHint: "After the oldest light the universe stays dark. Move through the time: when do the first stars light up?",
    darkAt: (m) => `${m} million years after the Big Bang`,
    darkStill: "Still dark: no stars yet.",
    darkFirst: "The first stars light up and gather into the first galaxies, over several hundred million years.",
    energyTitle: "Faster and faster",
    energyHint: "Two galaxies move apart. Compare a steady expansion with one that gets faster, as found in 1998.",
    kinds: { steady: "steady", faster: "faster" },
    pieTitle: "What is the universe made of?",
    pie: { energy: "dark energy about 68 %", dark: "dark matter about 27 %", normal: "normal matter about 5 %" },
    pieNote: "NASA; other NASA pages give 68.3 to 70 % for dark energy.",
    futureTitle: "Into the future",
    futureHint: "Move into the future. In about 5 billion years the Sun becomes a red giant.",
    futureAt: (g) => `In ${g} billion years`,
    futureNow: "Today",
    futureSun: "The Sun has become a red giant.",
    futureYet: "The Sun still shines as today.",
  },
  de: {
    nf: "de",
    truth: { title: "Stimmt das?", yes: "Stimmt", no: "Stimmt nicht", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
    sketch: "Eine Skizze: nicht maßgenau.",
    model: "Ein Spielmodell: Es zeigt die Idee, keine echten Zahlen.",
    timeTitle: "Von der ersten Sekunde bis heute",
    timeHint: "Jeder Schritt des Reglers ist zehnmal so lang wie der davor.",
    moments: {
      soup: "1 Sekunde: eine extrem heiße Suppe aus Licht und Teilchen.",
      helium: "5 Minuten: Das meiste heutige Helium ist entstanden.",
      light: "380.000 Jahre: das älteste Licht, das wir sehen können.",
      dark: "Etwa 200 Millionen Jahre später: Die dunklen Zeiten enden, die ersten Sterne und Galaxien sammeln sich.",
      sun: "9,2 Milliarden Jahre: Die Sonne entsteht.",
      now: "13,8 Milliarden Jahre: heute.",
    },
    before: "Vor der ersten Sekunde.",
    after: (v) => `nach ${v}`,
    units: { s: "Sekunden", min: "Minuten", y: "Jahren", my: "Millionen Jahren", gy: "Milliarden Jahren" },
    sortTitle: "Urknall oder Sterne?",
    sortHint: "Woher kommt jedes Element? Die ersten entstanden im Urknall, die schwereren später in den Sternen.",
    elements: { H: "Wasserstoff", He: "Helium", Li: "Lithium", Be: "Beryllium", C: "Kohlenstoff", O: "Sauerstoff", Fe: "Eisen" },
    origins: { bang: "Urknall", stars: "Sterne" },
    sortRight: "Richtig!",
    sortWrong: (o) => `Nicht ganz: richtig wäre ${o}.`,
    traces: "Lithium und Beryllium entstanden im Urknall nur in Spuren.",
    sortDone: (n, all) => `${n} von ${all} richtig.`,
    sortAgain: "Von vorn",
    sortNext: "Nächstes Element",
    darkTitle: "Die dunklen Zeiten",
    darkHint: "Nach dem ältesten Licht bleibt das Universum dunkel. Geh durch die Zeit: Wann leuchten die ersten Sterne auf?",
    darkAt: (m) => `${m} Millionen Jahre nach dem Urknall`,
    darkStill: "Noch dunkel: noch keine Sterne.",
    darkFirst: "Die ersten Sterne leuchten auf und sammeln sich über mehrere hundert Millionen Jahre zu den ersten Galaxien.",
    energyTitle: "Immer schneller",
    energyHint: "Zwei Galaxien rücken auseinander. Vergleiche eine gleichmäßige Ausdehnung mit einer, die schneller wird, wie 1998 gefunden.",
    kinds: { steady: "gleichmäßig", faster: "schneller" },
    pieTitle: "Woraus besteht das Universum?",
    pie: { energy: "Dunkle Energie etwa 68 %", dark: "Dunkle Materie etwa 27 %", normal: "normale Materie etwa 5 %" },
    pieNote: "NASA; andere NASA-Seiten nennen 68,3 bis 70 % für die Dunkle Energie.",
    futureTitle: "In die Zukunft",
    futureHint: "Geh in die Zukunft. In etwa 5 Milliarden Jahren wird die Sonne ein Roter Riese.",
    futureAt: (g) => `In ${g} Milliarden Jahren`,
    futureNow: "Heute",
    futureSun: "Die Sonne ist ein Roter Riese geworden.",
    futureYet: "Die Sonne leuchtet noch wie heute.",
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en; // Japanese and Bulgarian show the English text for now
const isDe = (lang) => lang === "de";
const num = (tx, v, d = 0) => v.toLocaleString(tx.nf, { maximumFractionDigits: d });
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
function random(seed) {
  let r = seed * 7919 + 13;
  return () => ((r = (r * 16807) % 2147483647) / 2147483647);
}
// a time in seconds as words
export function timeWords(t, units, nf = "en") {
  const n = (v) => v.toLocaleString(nf, { maximumFractionDigits: v < 100 ? 1 : 0 });
  if (t < 120) return `${n(t)} ${units.s}`;
  if (t < 2 * YEAR_S) return `${n(t / 60)} ${units.min}`;
  const y = t / YEAR_S;
  if (y < 1e6) return `${n(y)} ${units.y}`;
  if (y < 1e9) return `${n(y / 1e6)} ${units.my}`;
  return `${n(y / 1e9)} ${units.gy}`;
}

// ---- 1. the beginning
function timePart(tx) {
  const p = part(tx.timeTitle, tx.timeHint);
  const top = Math.log10(AGE_YEARS * YEAR_S);
  const s = slider(0, top, 0.01, 0, tx.timeTitle);
  const at = el("p", "sun-count");
  const what = el("strong", "");
  const H = 80;
  const canvas = stage(W, H, tx.timeTitle, (ctx) => {
    const x0 = 12;
    const x1 = W - 12;
    const xOf = (t) => x0 + (Math.log10(t) / top) * (x1 - x0);
    // from glowing hot to dark, then the light of stars
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, "#fff3c0");
    g.addColorStop(0.35, "#ff8a3a");
    g.addColorStop(0.75, "#2a1810");
    g.addColorStop(0.86, "#05070d");
    g.addColorStop(1, "#3a5a8a");
    ctx.fillStyle = g;
    ctx.fillRect(x0, 30, x1 - x0, 14);
    for (const [, t] of MOMENTS) disc(ctx, xOf(t), 37, 3, "#ffffff", 3);
    const x = xOf(10 ** Number(s.value));
    ctx.strokeStyle = "#ffd25a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 20);
    ctx.lineTo(x, 54);
    ctx.stroke();
    ctx.lineWidth = 1;
  });
  const update = () => {
    const t = 10 ** Number(s.value);
    at.textContent = tx.after(timeWords(t, tx.units, tx.nf));
    const m = momentAt(t);
    what.textContent = m ? tx.moments[m] : tx.before;
  };
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, at, what, el("p", "hint", tx.sketch));
  return p;
}
const START = {
  en: [
    ["The universe began about 13.8 billion years ago.", true, "Yes (NASA)."],
    ["One second after the Big Bang the universe was cold and dark.", false, "No: an extremely hot soup of light and particles."],
    ["Cosmology thinks it likely that the universe keeps expanding forever.", true, "Yes (NASA)."],
  ],
  de: [
    ["Das Universum begann vor etwa 13,8 Milliarden Jahren.", true, "Ja (NASA)."],
    ["Eine Sekunde nach dem Urknall war das Universum kalt und dunkel.", false, "Nein: eine extrem heiße Suppe aus Licht und Teilchen."],
    ["Die Kosmologie hält es für wahrscheinlich, dass sich das Universum für immer ausdehnt.", true, "Ja (NASA)."],
  ],
};
export function bbStartWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  root.append(timePart(tx), truthGame(START[isDe(lang) ? "de" : "en"], tx.truth));
  return root;
}

// ---- 2. the first elements
const SORT = ["H", "C", "He", "Fe", "Li", "O", "Be"];
function sortPart(tx) {
  const p = part(tx.sortTitle, tx.sortHint);
  let i = 0;
  let right = 0;
  let answered = false;
  const count = el("p", "sun-count");
  const big = el("p", "sun-count");
  big.style.fontSize = "1.6em";
  const verdict = el("strong", "");
  const next = button("uni-primary", tx.sortNext, () => {
    i++;
    show();
  });
  const { row } = chips(["bang", "stars"], tx.origins, { bang: "#ffd25a", stars: "#9fd0ff" }, (id) => {
    if (answered || i >= SORT.length) return;
    answered = true;
    const real = ORIGIN[SORT[i]];
    if (id === real) right++;
    verdict.textContent = (id === real ? tx.sortRight : tx.sortWrong(tx.origins[real])) + (SORT[i] === "Li" || SORT[i] === "Be" ? ` ${tx.traces}` : "");
    next.hidden = false;
  });
  const show = () => {
    answered = false;
    next.hidden = true;
    for (const b of row.children) b.classList.remove("on");
    if (i >= SORT.length) {
      count.textContent = "";
      big.textContent = "";
      verdict.textContent = tx.sortDone(right, SORT.length);
      next.hidden = false;
      next.textContent = tx.sortAgain;
      next.onclick = () => {
        i = 0;
        right = 0;
        next.textContent = tx.sortNext;
        next.onclick = null;
        show();
      };
      return;
    }
    count.textContent = `${i + 1} / ${SORT.length}`;
    big.textContent = `${SORT[i]} · ${tx.elements[SORT[i]]}`;
    verdict.textContent = "";
  };
  show();
  p.append(count, big, row, verdict, next);
  return p;
}
export function bbElementsWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    sortPart(tx),
    guesses(tx, [
      { id: "heliumMin", question: de ? "Nach wie vielen Minuten war das meiste heutige Helium entstanden?" : "After how many minutes had most of today's helium formed?", min: 0, max: 600, real: 5, tight: 0.05, near: 0.25, show: (v) => `${v} min`, realText: de ? "Nach fünf Minuten (NASA)." : "After five minutes (NASA)." },
    ])
  );
  return root;
}

// ---- 3. the dark times
function darkPart(tx) {
  const p = part(tx.darkTitle, tx.darkHint);
  const s = slider(0.4, 600, 1, 0.4, tx.darkTitle);
  const at = el("p", "sun-count");
  const what = el("strong", "");
  const H = 170;
  const rnd = random(5);
  const stars = Array.from({ length: 140 }, () => [rnd() * W, rnd() * H, 200 + rnd() * 400, rnd()]);
  const canvas = stage(W, H, tx.darkTitle, (ctx) => {
    const m = Number(s.value);
    for (const [x, y, born, b] of stars) {
      if (m < born) continue;
      // the stars gather towards a few places, the first galaxies, as time goes on
      const k = Math.min(1, (m - born) / 400);
      const gx = x < W / 2 ? W * 0.3 : W * 0.72;
      const gy = y < H / 2 ? H * 0.32 : H * 0.7;
      disc(ctx, x + (gx - x) * k * 0.7, y + (gy - y) * k * 0.7, 0.8 + b, "#ffe6b0", 3);
    }
  });
  const update = () => {
    const m = Number(s.value);
    at.textContent = tx.darkAt(num(tx, m, m < 1 ? 2 : 0));
    what.textContent = m < 200 ? tx.darkStill : tx.darkFirst;
  };
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, at, what, el("p", "hint", tx.sketch));
  return p;
}
export function bbDarkWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    darkPart(tx),
    guesses(tx, [
      { id: "darkMyr", question: de ? "Wie viele Millionen Jahre blieb das Universum nach dem ältesten Licht dunkel?" : "For how many million years did the universe stay dark after the oldest light?", min: 1, max: 10000, log: true, real: 200, tight: 0.05, near: 0.3, show: (v) => num(tx, v), realText: de ? "Etwa 200 Millionen Jahre (NASA)." : "About 200 million years (NASA)." },
    ])
  );
  return root;
}

// ---- 4. dark energy
function energyPart(tx) {
  const p = part(tx.energyTitle, tx.energyHint);
  const H = 120;
  p.append(
    stage(W, H, tx.energyTitle, (ctx, t) => {
      const time = still() ? 1.5 : (t * 0.4) % 2.2;
      [
        ["steady", false, 32, "#9fd0ff"],
        ["faster", true, 86, "#ffd25a"],
      ].forEach(([id, fast, y, c]) => {
        const d = Math.min(spread(time, fast), 9) * 14;
        disc(ctx, W / 2 - d, y, 4, c, 5);
        disc(ctx, W / 2 + d, y, 4, c, 5);
        label(ctx, tx.kinds[id], 8, y - 10, "left", c);
      });
    }),
    el("p", "hint", tx.model)
  );
  return p;
}
function piePart(tx) {
  const p = part(tx.pieTitle);
  const H = 150;
  const parts = [
    ["energy", 68, "#5a6c9a"],
    ["dark", 27, "#9b7be0"],
    ["normal", 5, "#ffd25a"],
  ];
  p.append(
    stage(W, H, tx.pieTitle, (ctx) => {
      let a = -Math.PI / 2;
      parts.forEach(([id, share, c], i) => {
        const b = a + (share / 100) * Math.PI * 2;
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(70, H / 2);
        ctx.arc(70, H / 2, 60, a, b);
        ctx.fill();
        a = b;
        ctx.fillRect(150, 40 + i * 30, 10, 10);
        label(ctx, tx.pie[id], 166, 49 + i * 30, "left", "#c8d4ea");
      });
    }),
    el("p", "hint", tx.pieNote)
  );
  return p;
}
export function bbEnergyWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    energyPart(tx),
    piePart(tx),
    guesses(tx, [
      { id: "accel", question: de ? "In welchem Jahr fanden zwei Teams, dass sich das Universum beschleunigt ausdehnt?" : "In which year did two teams find that the expansion speeds up?", min: 1900, max: 2025, real: 1998, tight: 0.0003, near: 0.002, show: (v) => String(v), realText: de ? "1998, mit fernen Supernovae; Nobelpreis 2011 für Riess, Perlmutter und Schmidt." : "1998, with distant supernovae; Nobel Prize 2011 for Riess, Perlmutter and Schmidt." },
      { id: "energyShare", question: de ? "Wie viel Prozent des Universums ist Dunkle Energie?" : "What percentage of the universe is dark energy?", min: 0, max: 100, real: 68, tight: 0.02, near: 0.06, show: (v) => `${v} %`, realText: de ? "Etwa 68 % (NASA); andere NASA-Seiten nennen 68,3 bis 70 %." : "About 68 % (NASA); other NASA pages give 68.3 to 70 %." },
    ])
  );
  return root;
}

// ---- 5. the future
function futurePart(tx) {
  const p = part(tx.futureTitle, tx.futureHint);
  const s = slider(0, 10, 0.1, 0, tx.futureTitle);
  const at = el("p", "sun-count");
  const what = el("strong", "");
  const H = 160;
  const canvas = stage(W, H, tx.futureTitle, (ctx) => {
    const g = Number(s.value);
    const giant = g >= 5;
    disc(ctx, W / 2, H / 2, giant ? 62 : 14, giant ? "#ff6a3a" : "#ffd25a", giant ? 14 : 10);
  });
  const update = () => {
    const g = Number(s.value);
    at.textContent = g === 0 ? tx.futureNow : tx.futureAt(num(tx, g, 1));
    what.textContent = g >= 5 ? tx.futureSun : tx.futureYet;
  };
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, at, what, el("p", "hint", tx.sketch));
  return p;
}
const FUTURE = {
  en: [
    ["The Sun becomes a red giant in about 5 billion years.", true, "Yes."],
    ["It is certain that the Milky Way and Andromeda will collide.", false, "No: the study of 2025 gives only 50:50 in the next 10 billion years."],
    ["A forecast of the future holds as long as the data support it.", true, "Yes: new data can change it."],
  ],
  de: [
    ["Die Sonne wird in etwa 5 Milliarden Jahren ein Roter Riese.", true, "Ja."],
    ["Es ist sicher, dass Milchstraße und Andromeda zusammenstoßen.", false, "Nein: Die Studie von 2025 gibt nur 50 zu 50 in den nächsten 10 Milliarden Jahren."],
    ["Eine Vorhersage der Zukunft gilt, solange die Daten sie tragen.", true, "Ja: Neue Daten können sie ändern."],
  ],
};
export function bbFutureWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  root.append(futurePart(tx), truthGame(FUTURE[isDe(lang) ? "de" : "en"], tx.truth));
  return root;
}
