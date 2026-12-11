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
  ja: {
    nf: "ja",
    truth: { title: "正しい？まちがい？", yes: "正しい", no: "まちがい", right: "正解！", wrong: "不正解。", next: "次へ", done: (n, all) => `${all}問中${n}問正解。`, again: "最初から" },
    guess: { title: "まず予想して、それから確かめよう", ask: "予想する", next: "次の質問", again: "もう一度予想する", verdict: { tight: "ほぼぴったり！", near: "おしい。", far: "大きく外れ。" }, score: (n, all) => `${all}問中${n}問で近い答えでした。` },
    sketch: "スケッチです。測るためのものではありません。",
    model: "遊びのモデルです。考え方を示すもので、本当の数値ではありません。",
    timeTitle: "最初の1秒から今まで",
    timeHint: "スライダーの1目盛りは、1つ前の10倍の長さです。",
    moments: {
      soup: "1秒：光と粒子のとても熱いスープ。",
      helium: "5分：今あるヘリウムのほとんどができた。",
      light: "38万年：私たちが見られる最も古い光。",
      dark: "約2億年後：暗黒の時代が終わり、最初の恒星と銀河が集まる。",
      sun: "92億年：太陽ができる。",
      now: "138億年：今。",
    },
    before: "最初の1秒より前。",
    after: (v) => `${v}後`,
    units: { s: "秒", min: "分", y: "年", my: "百万年", gy: "十億年" },
    sortTitle: "ビッグバン？それとも恒星？",
    sortHint: "それぞれの元素はどこから来た？最初の元素はビッグバンで、重い元素はあとで恒星の中でできました。",
    elements: { H: "水素", He: "ヘリウム", Li: "リチウム", Be: "ベリリウム", C: "炭素", O: "酸素", Fe: "鉄" },
    origins: { bang: "ビッグバン", stars: "恒星" },
    sortRight: "正解！",
    sortWrong: (o) => `少し違います：答えは${o}です。`,
    traces: "ビッグバンでできたリチウムとベリリウムはごくわずかです。",
    sortDone: (n, all) => `${all}問中${n}問正解。`,
    sortAgain: "最初から",
    sortNext: "次の元素",
    darkTitle: "暗黒の時代",
    darkHint: "最も古い光のあと、宇宙は暗いままです。時間を進めよう。最初の恒星が輝くのはいつ？",
    darkAt: (m) => `ビッグバンから${m}百万年後`,
    darkStill: "まだ暗い：恒星はまだありません。",
    darkFirst: "最初の恒星が輝き、数億年かけて最初の銀河に集まります。",
    energyTitle: "どんどん速く",
    energyHint: "2つの銀河が離れていきます。一定の膨張と、1998年に見つかったように速くなっていく膨張を比べよう。",
    kinds: { steady: "一定", faster: "加速" },
    pieTitle: "宇宙は何でできている？",
    pie: { energy: "ダークエネルギー 約68 %", dark: "ダークマター 約27 %", normal: "ふつうの物質 約5 %" },
    pieNote: "NASA。NASAのほかのページでは、ダークエネルギーは68.3から70 %です。",
    futureTitle: "未来へ",
    futureHint: "未来へ進もう。約50億年後、太陽は赤色巨星になります。",
    futureAt: (g) => `${g}十億年後`,
    futureNow: "今",
    futureSun: "太陽は赤色巨星になりました。",
    futureYet: "太陽は今と同じように輝いています。",
  },
  bg: {
    nf: "bg",
    truth: { title: "Вярно или невярно?", yes: "Вярно", no: "Невярно", right: "Правилно!", wrong: "Не е правилно.", next: "Напред", done: (n, all) => `${n} от ${all} правилни.`, again: "Отначало" },
    guess: { title: "Първо познай, после разбери", ask: "Познай", next: "Следващ въпрос", again: "Познай отново", verdict: { tight: "Почти точно!", near: "Близо.", far: "Далеч." }, score: (n, all) => `Беше близо при ${n} от ${all}.` },
    sketch: "Скица: не е за измерване.",
    model: "Игрови модел: показва идеята, а не истински числа.",
    timeTitle: "От първата секунда до днес",
    timeHint: "Всяка стъпка на плъзгача е десет пъти по-дълга от предишната.",
    moments: {
      soup: "1 секунда: изключително гореща супа от светлина и частици.",
      helium: "5 минути: образувал се е по-голямата част от днешния хелий.",
      light: "380 000 години: най-старата светлина, която можем да видим.",
      dark: "Около 200 милиона години по-късно: тъмните времена свършват, първите звезди и галактики се събират.",
      sun: "9,2 милиарда години: образува се Слънцето.",
      now: "13,8 милиарда години: днес.",
    },
    before: "Преди първата секунда.",
    after: (v) => `след ${v}`,
    units: { s: "секунди", min: "минути", y: "години", my: "милиона години", gy: "милиарда години" },
    sortTitle: "Големия взрив или звездите?",
    sortHint: "Откъде идва всеки елемент? Първите са се образували при Големия взрив, по-тежките по-късно в звездите.",
    elements: { H: "Водород", He: "Хелий", Li: "Литий", Be: "Берилий", C: "Въглерод", O: "Кислород", Fe: "Желязо" },
    origins: { bang: "Големия взрив", stars: "Звездите" },
    sortRight: "Правилно!",
    sortWrong: (o) => `Не съвсем: отговорът е ${o}.`,
    traces: "При Големия взрив са се образували само следи от литий и берилий.",
    sortDone: (n, all) => `${n} от ${all} правилни.`,
    sortAgain: "Отначало",
    sortNext: "Следващ елемент",
    darkTitle: "Тъмните времена",
    darkHint: "След най-старата светлина вселената остава тъмна. Придвижи се във времето: кога светват първите звезди?",
    darkAt: (m) => `${m} милиона години след Големия взрив`,
    darkStill: "Още е тъмно: все още няма звезди.",
    darkFirst: "Първите звезди светват и се събират в първите галактики, за няколкостотин милиона години.",
    energyTitle: "Все по-бързо",
    energyHint: "Две галактики се отдалечават. Сравни равномерно разширение с такова, което се ускорява, както беше открито през 1998 г.",
    kinds: { steady: "равномерно", faster: "по-бързо" },
    pieTitle: "От какво е направена вселената?",
    pie: { energy: "тъмна енергия около 68 %", dark: "тъмна материя около 27 %", normal: "обикновена материя около 5 %" },
    pieNote: "НАСА; други страници на НАСА дават от 68,3 до 70 % за тъмната енергия.",
    futureTitle: "В бъдещето",
    futureHint: "Придвижи се в бъдещето. След около 5 милиарда години Слънцето става червен гигант.",
    futureAt: (g) => `След ${g} милиарда години`,
    futureNow: "Днес",
    futureSun: "Слънцето е станало червен гигант.",
    futureYet: "Слънцето още свети като днес.",
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en;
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
  ja: [
    ["宇宙は約138億年前に始まった。", true, "はい（NASA）。"],
    ["ビッグバンの1秒後、宇宙は冷たくて暗かった。", false, "いいえ：光と粒子のとても熱いスープでした。"],
    ["宇宙論では、宇宙は永遠に膨張し続ける可能性が高いと考えられている。", true, "はい（NASA）。"],
  ],
  bg: [
    ["Вселената е започнала преди около 13,8 милиарда години.", true, "Да (НАСА)."],
    ["Една секунда след Големия взрив вселената е била студена и тъмна.", false, "Не: изключително гореща супа от светлина и частици."],
    ["Космологията смята за вероятно вселената да се разширява вечно.", true, "Да (НАСА)."],
  ],
};
export function bbStartWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  root.append(timePart(tx), truthGame((START[lang] ?? START.en), tx.truth));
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
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    sortPart(tx),
    guesses(tx, [
      { id: "heliumMin", question: L4({ de: "Nach wie vielen Minuten war das meiste heutige Helium entstanden?", en: "After how many minutes had most of today's helium formed?", ja: "今あるヘリウムのほとんどは何分後にできた？", bg: "След колко минути се е образувал по-голямата част от днешния хелий?" }), min: 0, max: 600, real: 5, tight: 0.05, near: 0.25, show: (v) => `${v} min`, realText: L4({ de: "Nach fünf Minuten (NASA).", en: "After five minutes (NASA).", ja: "5分後（NASA）。", bg: "След пет минути (НАСА)." }) },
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
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    darkPart(tx),
    guesses(tx, [
      { id: "darkMyr", question: L4({ de: "Wie viele Millionen Jahre blieb das Universum nach dem ältesten Licht dunkel?", en: "For how many million years did the universe stay dark after the oldest light?", ja: "最も古い光のあと、宇宙は何百万年暗いままだった？", bg: "Колко милиона години вселената е останала тъмна след най-старата светлина?" }), min: 1, max: 10000, log: true, real: 200, tight: 0.05, near: 0.3, show: (v) => num(tx, v), realText: L4({ de: "Etwa 200 Millionen Jahre (NASA).", en: "About 200 million years (NASA).", ja: "約2億年（NASA）。", bg: "Около 200 милиона години (НАСА)." }) },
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
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    energyPart(tx),
    piePart(tx),
    guesses(tx, [
      { id: "accel", question: L4({ de: "In welchem Jahr fanden zwei Teams, dass sich das Universum beschleunigt ausdehnt?", en: "In which year did two teams find that the expansion speeds up?", ja: "膨張が速くなっていることを2つのチームが見つけたのは何年？", bg: "През коя година два екипа откриха, че разширението се ускорява?" }), min: 1900, max: 2025, real: 1998, tight: 0.0003, near: 0.002, show: (v) => String(v), realText: L4({ de: "1998, mit fernen Supernovae; Nobelpreis 2011 für Riess, Perlmutter und Schmidt.", en: "1998, with distant supernovae; Nobel Prize 2011 for Riess, Perlmutter and Schmidt.", ja: "1998年、遠くの超新星によって。2011年にリース、パールマッター、シュミットがノーベル賞を受けました。", bg: "През 1998 г., с далечни свръхнови; Нобелова награда 2011 г. за Рийс, Пърлмутър и Шмит." }) },
      { id: "energyShare", question: L4({ de: "Wie viel Prozent des Universums ist Dunkle Energie?", en: "What percentage of the universe is dark energy?", ja: "宇宙の何パーセントがダークエネルギー？", bg: "Колко процента от вселената е тъмна енергия?" }), min: 0, max: 100, real: 68, tight: 0.02, near: 0.06, show: (v) => `${v} %`, realText: L4({ de: "Etwa 68 % (NASA); andere NASA-Seiten nennen 68,3 bis 70 %.", en: "About 68 % (NASA); other NASA pages give 68.3 to 70 %.", ja: "約68 %（NASA）。NASAのほかのページでは68.3から70 %です。", bg: "Около 68 % (НАСА); други страници на НАСА дават от 68,3 до 70 %." }) },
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
  ja: [
    ["太陽は約50億年後に赤色巨星になる。", true, "はい。"],
    ["天の川銀河とアンドロメダ銀河が衝突するのは確実だ。", false, "いいえ：2025年の研究では、今後100億年で50対50にすぎません。"],
    ["未来の予測は、データが支えるかぎり成り立つ。", true, "はい：新しいデータで変わることがあります。"],
  ],
  bg: [
    ["Слънцето става червен гигант след около 5 милиарда години.", true, "Да."],
    ["Сигурно е, че Млечният път и Андромеда ще се сблъскат.", false, "Не: изследването от 2025 г. дава само 50:50 в следващите 10 милиарда години."],
    ["Прогнозата за бъдещето важи, докато данните я подкрепят.", true, "Да: нови данни могат да я променят."],
  ],
};
export function bbFutureWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  root.append(futurePart(tx), truthGame((FUTURE[lang] ?? FUTURE.en), tx.truth));
  return root;
}
