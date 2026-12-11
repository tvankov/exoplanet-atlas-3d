// The learning path "The observable universe", made to play with (the phase "play", see widgetOf in learn.js): five steps with small 2D
// pictures and games. Facts from the step texts: looking out is looking back in time (NASA); the Sun as it was about 8 minutes ago,
// Proxima Centauri 4.24 years, Andromeda 2.5 million years; the universe expands and the expansion speeds up (NASA), light is stretched to
// longer, redder waves; the oldest light about 380,000 years after the Big Bang (NASA, ESA; NASA's WMAP page: about 375,000), COBE 1992,
// WMAP and Planck; the universe about 13.8 billion years old (NASA; WMAP 13.77), the Sun about 4.6 billion; MoM-z14 with a redshift of
// 14.44 since June 2025, seen about 280 million years after the Big Bang (NASA); JADES-GS-z14-0 14.32. A redshift z stretches every
// wavelength by the factor 1 + z (the definition of z). The distances of stars from data/stars.json (NASA table). Pictures are sketches
// and play models; the texts say so. Tests: tests/obsplay.test.mjs.

import { guessGame } from "./guess.js";
import { el, button, still, stage, disc, label, part, chips, truthGame } from "./alphaplay.js";
import { loadTable } from "./exoplay.js";

export const AGE_GYR = 13.8;
export const CMB_YEARS = [380000, 375000];
export const SUN_GYR = 4.6;
export const MOM_Z = 14.44;
export const MOM_MYR = 280;
// the star of the table whose light set off closest to a number of years ago (its distance in light years)
export const starAt = (stars, years) => stars.filter((s) => s.dist_ly).reduce((a, b) => (Math.abs(b.dist_ly - years) < Math.abs(a.dist_ly - years) ? b : a));
// the cosmic year: the whole age of the universe as one year; an event so many years after the Big Bang falls on this day of the year
// (0 = the first moment of 1 January, 365.25 = midnight of 31 December)
export const dayOf = (yearsAfter, age = AGE_GYR * 1e9) => (yearsAfter / age) * 365.25;
export const stretch = (z) => 1 + z;

const TEXT = {
  en: {
    nf: "en",
    truth: { title: "True or false?", yes: "True", no: "False", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
    sketch: "A sketch: not a photograph, not a real map.",
    model: "A play model: it shows the idea, not real distances.",
    ageTitle: "Light from the year you were born",
    ageHint: "Move the slider to an age. Which star of the map sends us light that set off that many years ago?",
    age: (n) => `${n} years ago`,
    ageStar: (name, ly) => `${name}, ${ly} light years away: we see it as it was then.`,
    loading: "Loading the stars…",
    expandTitle: "Space stretches",
    expandHint: "Stretch space: the galaxies move apart, and the light wave travelling between them is stretched too, to longer, redder waves.",
    stretchBy: (f) => `Space stretched ${f} times`,
    cmbTitle: "The oldest light",
    cmbHint: "If the whole age of the universe were one day, when would the oldest light have set off?",
    cmbCard: (s) => `After about ${s} seconds of the 24 hours (worked out from 380,000 of 13.8 billion years).`,
    cmbSketch: "The patches are a sketch, not the real map of COBE, WMAP or Planck.",
    calTitle: "The cosmic year",
    calHint: "The 13.8 billion years of the universe as one year. Move through the year.",
    events: { bang: "Big Bang", cmb: "oldest light", mom: "MoM-z14 as we see it", sun: "the Sun forms", now: "today" },
    onDay: (d) => `${d}`,
    farTitle: "Stretched light",
    farHint: "Redshift z stretches every light wave by 1 + z. Move to MoM-z14.",
    zNow: (z, f) => `z = ${z}: every wave ${f} times as long`,
    farCard: "So light that set off as visible light arrives as infrared: that is why Webb looks in infrared.",
  },
  de: {
    nf: "de",
    truth: { title: "Stimmt das?", yes: "Stimmt", no: "Stimmt nicht", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
    sketch: "Eine Skizze: kein Foto, keine echte Karte.",
    model: "Ein Spielmodell: Es zeigt die Idee, keine echten Abstände.",
    ageTitle: "Licht aus deinem Geburtsjahr",
    ageHint: "Schieb den Regler auf ein Alter. Welcher Stern der Karte schickt uns Licht, das vor so vielen Jahren losflog?",
    age: (n) => `vor ${n} Jahren`,
    ageStar: (name, ly) => `${name}, ${ly} Lichtjahre entfernt: Wir sehen ihn, wie er damals war.`,
    loading: "Sterne werden geladen …",
    expandTitle: "Der Raum dehnt sich",
    expandHint: "Dehn den Raum: Die Galaxien rücken auseinander, und die Lichtwelle zwischen ihnen wird mitgedehnt, zu längeren, röteren Wellen.",
    stretchBy: (f) => `Raum ${f}-fach gedehnt`,
    cmbTitle: "Das älteste Licht",
    cmbHint: "Wäre das ganze Alter des Universums ein Tag: Wann wäre das älteste Licht losgeflogen?",
    cmbCard: (s) => `Nach etwa ${s} Sekunden der 24 Stunden (berechnet aus 380.000 von 13,8 Milliarden Jahren).`,
    cmbSketch: "Die Flecken sind eine Skizze, nicht die echte Karte von COBE, WMAP oder Planck.",
    calTitle: "Das kosmische Jahr",
    calHint: "Die 13,8 Milliarden Jahre des Universums als ein Jahr. Geh durch das Jahr.",
    events: { bang: "Urknall", cmb: "ältestes Licht", mom: "MoM-z14, wie wir es sehen", sun: "die Sonne entsteht", now: "heute" },
    onDay: (d) => `${d}`,
    farTitle: "Gedehntes Licht",
    farHint: "Die Rotverschiebung z dehnt jede Lichtwelle auf das (1 + z)-Fache. Geh zu MoM-z14.",
    zNow: (z, f) => `z = ${z}: jede Welle ${f}-mal so lang`,
    farCard: "So kommt Licht, das als sichtbares Licht losflog, als Infrarot an: Darum schaut Webb im Infrarot.",
  },
  ja: {
    nf: "ja",
    truth: { title: "正しい？まちがい？", yes: "正しい", no: "まちがい", right: "正解！", wrong: "不正解。", next: "次へ", done: (n, all) => `${all}問中${n}問正解。`, again: "最初から" },
    guess: { title: "まず予想して、それから確かめよう", ask: "予想する", next: "次の質問", again: "もう一度予想する", verdict: { tight: "ほぼぴったり！", near: "おしい。", far: "大きく外れ。" }, score: (n, all) => `${all}問中${n}問で近い答えでした。` },
    sketch: "スケッチです。写真ではなく、本物の地図でもありません。",
    model: "遊びのモデルです。考え方を示すもので、本当の距離ではありません。",
    ageTitle: "あなたが生まれた年の光",
    ageHint: "スライダーを年齢に合わせよう。その年数だけ前に出発した光を私たちに送っているのは、地図のどの恒星？",
    age: (n) => `${n}年前`,
    ageStar: (name, ly) => `${name}、${ly}光年先：私たちはそれを当時の姿で見ています。`,
    loading: "恒星を読み込んでいます…",
    expandTitle: "空間が伸びる",
    expandHint: "空間を伸ばしてみよう。銀河どうしが離れ、その間を進む光の波も、より長く赤い波へと引き伸ばされます。",
    stretchBy: (f) => `空間が${f}倍に伸びました`,
    cmbTitle: "最も古い光",
    cmbHint: "宇宙の年齢全体を1日とすると、最も古い光が出発したのはいつ？",
    cmbCard: (s) => `24時間のうち約${s}秒後です（138億年のうちの38万年から計算）。`,
    cmbSketch: "模様はスケッチで、COBE、WMAP、プランクの本物の地図ではありません。",
    calTitle: "宇宙カレンダー",
    calHint: "宇宙の138億年を1年にしました。1年を進んでみよう。",
    events: { bang: "ビッグバン", cmb: "最も古い光", mom: "私たちに見えるMoM-z14", sun: "太陽ができる", now: "今" },
    onDay: (d) => `${d}`,
    farTitle: "引き伸ばされた光",
    farHint: "赤方偏移zは、光の波をすべて1 + z倍に引き伸ばします。MoM-z14まで動かそう。",
    zNow: (z, f) => `z = ${z}：どの波も${f}倍の長さ`,
    farCard: "だから可視光として出発した光は、赤外線として届きます。ウェッブが赤外線で見るのはそのためです。",
  },
  bg: {
    nf: "bg",
    truth: { title: "Вярно или невярно?", yes: "Вярно", no: "Невярно", right: "Правилно!", wrong: "Не е правилно.", next: "Напред", done: (n, all) => `${n} от ${all} правилни.`, again: "Отначало" },
    guess: { title: "Първо познай, после разбери", ask: "Познай", next: "Следващ въпрос", again: "Познай отново", verdict: { tight: "Почти точно!", near: "Близо.", far: "Далеч." }, score: (n, all) => `Беше близо при ${n} от ${all}.` },
    sketch: "Скица: не е снимка и не е истинска карта.",
    model: "Игрови модел: показва идеята, а не истински разстояния.",
    ageTitle: "Светлина от годината, в която си роден",
    ageHint: "Премести плъзгача на определена възраст. Коя звезда от картата ни изпраща светлина, тръгнала преди толкова години?",
    age: (n) => `преди ${n} години`,
    ageStar: (name, ly) => `${name}, на ${ly} светлинни години: виждаме я такава, каквато е била тогава.`,
    loading: "Звездите се зареждат…",
    expandTitle: "Пространството се разтяга",
    expandHint: "Разтегни пространството: галактиките се раздалечават, а светлинната вълна, която пътува между тях, също се разтяга до по-дълги, по-червени вълни.",
    stretchBy: (f) => `Пространството се разтегна ${f} пъти`,
    cmbTitle: "Най-старата светлина",
    cmbHint: "Ако цялата възраст на вселената беше един ден, кога би тръгнала най-старата светлина?",
    cmbCard: (s) => `След около ${s} секунди от 24-те часа (изчислено от 380 000 от 13,8 милиарда години).`,
    cmbSketch: "Петната са скица, а не истинската карта на COBE, WMAP или Планк.",
    calTitle: "Космическата година",
    calHint: "13,8-те милиарда години на вселената като една година. Придвижи се през годината.",
    events: { bang: "Големия взрив", cmb: "най-старата светлина", mom: "MoM-z14, както го виждаме", sun: "образува се Слънцето", now: "днес" },
    onDay: (d) => `${d}`,
    farTitle: "Разтегната светлина",
    farHint: "Червеното отместване z разтяга всяка светлинна вълна 1 + z пъти. Придвижи се до MoM-z14.",
    zNow: (z, f) => `z = ${z}: всяка вълна е ${f} пъти по-дълга`,
    farCard: "Затова светлина, тръгнала като видима, пристига като инфрачервена: ето защо Уеб гледа в инфрачервено.",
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
// a colour from blue to red for a wave stretched by f (1 = blue, 2.5 and more = deep red)
const waveColour = (f) => {
  const k = Math.min(1, (f - 1) / 1.5);
  return `rgb(${Math.round(110 + 145 * k)}, ${Math.round(170 - 110 * k)}, ${Math.round(255 - 205 * k)})`;
};
function wave(ctx, x0, x1, y, length, amp, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = x0; x <= x1; x += 1) {
    const v = y + Math.sin(((x - x0) / length) * Math.PI * 2) * amp;
    if (x === x0) ctx.moveTo(x, v);
    else ctx.lineTo(x, v);
  }
  ctx.stroke();
  ctx.lineWidth = 1;
}

// ---- 1. looking back in time
function agePart(tx) {
  const p = part(tx.ageTitle, tx.ageHint);
  const s = slider(5, 100, 1, 30, tx.ageTitle);
  const at = el("p", "sun-count", tx.age(30));
  const found = el("strong", "", tx.loading);
  let star = null;
  const H = 110;
  const canvas = stage(W, H, tx.ageTitle, (ctx, t) => {
    const x0 = 24;
    const x1 = W - 24;
    disc(ctx, x0, 50, 5, "#9fd0ff", 4);
    label(ctx, isDe(tx.nf) ? "Erde" : "Earth", x0, 82, "center", "#9fd0ff");
    disc(ctx, x1, 50, 6, star ? star.color || "#ffd25a" : "#ffd25a", 8);
    // light pulses travelling from the star to the Earth
    const phase = still() ? 0.5 : (t * 0.25) % 1;
    for (let k = 0; k < 4; k++) {
      const f = (phase + k / 4) % 1;
      disc(ctx, x1 - f * (x1 - x0), 50, 2, "#ffffff", 4);
    }
  });
  const update = () => {
    const years = Number(s.value);
    at.textContent = tx.age(years);
    loadTable().then((stars) => {
      star = starAt(stars, years);
      found.textContent = tx.ageStar(star.hostname, num(tx, star.dist_ly, 2));
    });
  };
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, at, found);
  return p;
}
export function obsBackWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    agePart(tx),
    guesses(tx, [
      { id: "sunLight", question: L4({ de: "Vor wie vielen Minuten flog das Sonnenlicht los, das du gerade siehst?", en: "How many minutes ago did the sunlight you see right now set off?", ja: "今見えている太陽の光は何分前に出発した？", bg: "Преди колко минути е тръгнала слънчевата светлина, която виждаш точно сега?" }), min: 0, max: 120, real: 8, tight: 0.02, near: 0.15, show: (v) => `${v} min`, realText: L4({ de: "Vor etwa 8 Minuten.", en: "About 8 minutes ago.", ja: "約8分前。", bg: "Преди около 8 минути." }) },
      { id: "proximaLight", question: L4({ de: "Vor wie vielen Jahren flog das Licht von Proxima Centauri los?", en: "How many years ago did the light of Proxima Centauri set off?", ja: "プロキシマ・ケンタウリの光は何年前に出発した？", bg: "Преди колко години е тръгнала светлината на Проксима Кентавър?" }), min: 0.1, max: 1000, log: true, step: 0.01, real: 4.24, tight: 0.05, near: 0.25, show: (v) => num(tx, v, 2), realText: L4({ de: "Vor 4,24 Jahren.", en: "4.24 years ago.", ja: "4.24年前。", bg: "Преди 4,24 години." }) },
    ])
  );
  return root;
}

// ---- 2. the expanding universe
function expandPart(tx) {
  const p = part(tx.expandTitle, tx.expandHint);
  const s = slider(1, 3, 0.05, 1, tx.expandTitle);
  const at = el("p", "sun-count");
  const H = 170;
  const rnd = random(4);
  const dots = Array.from({ length: 26 }, () => [(rnd() - 0.5) * 140, (rnd() - 0.5) * 70]);
  const canvas = stage(W, H, tx.expandTitle, (ctx) => {
    const f = Number(s.value);
    const cx = W / 2;
    const cy = 60;
    for (const [x, y] of dots) disc(ctx, cx + x * f * 0.7, cy + y * f * 0.55, 2.2, "#c8d4ea", 3);
    // the wave between two galaxies
    const w0 = cx - 45 * f;
    const w1 = cx + 45 * f;
    disc(ctx, w0, 140, 4, "#ffe6b0", 5);
    disc(ctx, w1, 140, 4, "#ffe6b0", 5);
    wave(ctx, w0 + 6, w1 - 6, 140, 12 * f, 8, waveColour(f));
  });
  const update = () => (at.textContent = tx.stretchBy(num(tx, Number(s.value), 2)));
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, at, el("p", "hint", tx.model));
  return p;
}
const EXPAND = {
  en: [
    ["The universe expands.", true, "Yes (NASA)."],
    ["The expansion is slowing down.", false, "No: it is getting faster (NASA)."],
    ["Light travelling through stretching space becomes longer, redder waves.", true, "Yes: that is why Webb looks at the earliest galaxies in infrared."],
  ],
  de: [
    ["Das Universum dehnt sich aus.", true, "Ja (NASA)."],
    ["Die Ausdehnung wird langsamer.", false, "Nein: Sie wird schneller (NASA)."],
    ["Licht, das durch sich dehnenden Raum reist, wird zu längeren, röteren Wellen.", true, "Ja: Darum blickt Webb im Infrarot auf die frühesten Galaxien."],
  ],
  ja: [
    ["宇宙は膨張している。", true, "はい（NASA）。"],
    ["膨張はゆっくりになってきている。", false, "いいえ：速くなっています（NASA）。"],
    ["伸びていく空間を進む光は、より長く赤い波になる。", true, "はい：だからウェッブは最初期の銀河を赤外線で見るのです。"],
  ],
  bg: [
    ["Вселената се разширява.", true, "Да (НАСА)."],
    ["Разширението се забавя.", false, "Не: ускорява се (НАСА)."],
    ["Светлината, която пътува през разтягащо се пространство, става на по-дълги, по-червени вълни.", true, "Да: затова Уеб гледа най-ранните галактики в инфрачервено."],
  ],
};
export function obsExpandWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  root.append(expandPart(tx), truthGame((EXPAND[lang] ?? EXPAND.en), tx.truth));
  return root;
}

// ---- 3. the oldest light
function cmbPart(tx) {
  const p = part(tx.cmbTitle, tx.cmbHint);
  const H = 150;
  const rnd = random(31);
  const blobs = Array.from({ length: 260 }, () => {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd());
    return [Math.cos(a) * r, Math.sin(a) * r, 3 + rnd() * 7, rnd() < 0.5];
  });
  p.append(
    stage(W, H, tx.cmbTitle, (ctx) => {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(W / 2, H / 2, 140, 68, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#3a5a8a";
      ctx.fillRect(0, 0, W, H);
      for (const [x, y, r, warm] of blobs) disc(ctx, W / 2 + x * 140, H / 2 + y * 68, r, warm ? "rgba(255, 170, 80, 0.45)" : "rgba(60, 110, 220, 0.5)");
      ctx.restore();
    }),
    el("strong", "", tx.cmbCard(num(tx, (CMB_YEARS[0] / (AGE_GYR * 1e9)) * 86400, 1))),
    el("p", "hint", tx.cmbSketch)
  );
  return p;
}
export function obsCmbWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    cmbPart(tx),
    guesses(tx, [
      { id: "cmbYears", question: L4({ de: "Wie viele Jahre nach dem Urknall stammt das älteste Licht?", en: "How many years after the Big Bang is the oldest light from?", ja: "最も古い光は、ビッグバンから何年後のもの？", bg: "Колко години след Големия взрив е най-старата светлина?" }), min: 1, max: 1e9, log: true, real: 380000, tight: 0.05, near: 0.25, show: (v) => num(tx, v), realText: L4({ de: "Etwa 380.000 Jahre (NASA, ESA); die WMAP-Seite der NASA sagt etwa 375.000.", en: "About 380,000 years (NASA, ESA); NASA's WMAP page says about 375,000.", ja: "約38万年（NASA、ESA）。NASAのWMAPのページでは約37万5000年です。", bg: "Около 380 000 години (НАСА, ЕКА); страницата на НАСА за WMAP казва около 375 000." }) },
      { id: "cobe", question: L4({ de: "In welchem Jahr fand COBE die winzigen Muster?", en: "In which year did COBE find the tiny patterns?", ja: "COBEが小さな模様を見つけたのは何年？", bg: "През коя година COBE откри мъничките шарки?" }), min: 1900, max: 2025, real: 1992, tight: 0.0003, near: 0.003, show: (v) => String(v), realText: L4({ de: "1992.", en: "1992.", ja: "1992年。", bg: "През 1992 г." }) },
    ])
  );
  return root;
}

// ---- 4. 13.8 billion years
const dateOf = (day, nf) => {
  const d = new Date(Date.UTC(2025, 0, 1) + Math.min(day, 364.999) * 86400000); // 2025 has no 29 February
  return d.toLocaleDateString(nf, { day: "numeric", month: "long", timeZone: "UTC" });
};
function calendarPart(tx) {
  const p = part(tx.calTitle, tx.calHint);
  const events = [
    ["bang", 0, "#ffffff"],
    ["cmb", dayOf(CMB_YEARS[0]), "#ff9a4a"],
    ["mom", dayOf(MOM_MYR * 1e6), "#be78ff"],
    ["sun", dayOf((AGE_GYR - SUN_GYR) * 1e9), "#ffd25a"],
    ["now", 365.25, "#9fd0ff"],
  ];
  const s = slider(0, 365, 1, 0, tx.calTitle);
  const at = el("strong", "");
  const H = 110;
  const canvas = stage(W, H, tx.calTitle, (ctx) => {
    const x0 = 14;
    const x1 = W - 14;
    const xOf = (d) => x0 + (d / 365.25) * (x1 - x0);
    for (let m = 0; m <= 12; m++) {
      const x = xOf((m / 12) * 365.25);
      ctx.strokeStyle = "rgba(138, 162, 200, 0.4)";
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, 60);
      ctx.stroke();
    }
    ctx.strokeStyle = "#8aa2c8";
    ctx.beginPath();
    ctx.moveTo(x0, 50);
    ctx.lineTo(x1, 50);
    ctx.stroke();
    for (const [, d, c] of events) disc(ctx, xOf(d), 50, 3.5, c, 4);
    const x = xOf(Number(s.value));
    ctx.strokeStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(x, 30);
    ctx.lineTo(x, 70);
    ctx.stroke();
  });
  const update = () => {
    const day = Number(s.value);
    const near = events.filter(([, d]) => Math.abs(d - day) <= 4).map(([id, d]) => `${tx.events[id]}: ${dateOf(d, tx.nf)}`);
    at.textContent = `${dateOf(day, tx.nf)}${near.length ? ` · ${near.join(" · ")}` : ""}`;
  };
  s.addEventListener("input", update);
  update();
  const list = el("div", "");
  for (const [id, d, c] of events) {
    const row = el("p", "", `${tx.events[id]}: ${id === "now" ? (isDe(tx.nf) ? "31. Dezember, Mitternacht" : "31 December, midnight") : dateOf(d, tx.nf)}`);
    row.style.color = c;
    list.append(row);
  }
  p.append(canvas, s, at, list);
  return p;
}
export function obsAgeWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    calendarPart(tx),
    guesses(tx, [
      { id: "age", question: L4({ de: "Wie viele Milliarden Jahre ist das Universum alt?", en: "How many billion years old is the universe?", ja: "宇宙の年齢は何十億年？（単位：10億年）", bg: "На колко милиарда години е вселената?" }), min: 0.1, max: 1000, log: true, step: 0.1, real: AGE_GYR, tight: 0.03, near: 0.15, show: (v) => num(tx, v, 1), realText: L4({ de: "Etwa 13,8 Milliarden Jahre (NASA); WMAP: 13,77.", en: "About 13.8 billion years (NASA); WMAP: 13.77.", ja: "約138億歳（NASA）。WMAP：137.7億歳。", bg: "Около 13,8 милиарда години (НАСА); WMAP: 13,77." }) },
    ])
  );
  return root;
}

// ---- 5. the farthest galaxy
function farPart(tx) {
  const p = part(tx.farTitle, tx.farHint);
  const s = slider(0, 15, 0.01, 0, tx.farTitle);
  const at = el("p", "sun-count");
  const H = 120;
  const canvas = stage(W, H, tx.farTitle, (ctx) => {
    const f = stretch(Number(s.value));
    wave(ctx, 10, W - 10, 35, 14, 10, "#9fd0ff");
    label(ctx, isDe(tx.nf) ? "losgeflogen" : "set off", 10, 60, "left", "#9fd0ff");
    wave(ctx, 10, W - 10, 85, 14 * f, 10, waveColour(f));
    label(ctx, isDe(tx.nf) ? "angekommen" : "arrived", 10, 112, "left", waveColour(f));
  });
  const update = () => {
    const z = Number(s.value);
    at.textContent = tx.zNow(num(tx, z, 2), num(tx, stretch(z), 2));
  };
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, at, el("p", "", tx.farCard));
  return p;
}
const FAR = {
  en: [
    ["In June 2025 MoM-z14 took the record from JADES-GS-z14-0.", true, "Yes: with a redshift of 14.44 instead of 14.32."],
    ["We see MoM-z14 as it is today.", false, "No: as it was about 280 million years after the Big Bang."],
    ["The light of MoM-z14 is older than the Sun and the Earth.", true, "Yes: it set off long before they formed."],
  ],
  de: [
    ["Im Juni 2025 übernahm MoM-z14 den Rekord von JADES-GS-z14-0.", true, "Ja: mit einer Rotverschiebung von 14,44 statt 14,32."],
    ["Wir sehen MoM-z14, wie es heute ist.", false, "Nein: wie es etwa 280 Millionen Jahre nach dem Urknall war."],
    ["Das Licht von MoM-z14 ist älter als die Sonne und die Erde.", true, "Ja: Es flog los, lange bevor sie entstanden."],
  ],
  ja: [
    ["2025年6月、MoM-z14はJADES-GS-z14-0から記録を奪った。", true, "はい：赤方偏移14.32に対して14.44です。"],
    ["私たちはMoM-z14を今の姿で見ている。", false, "いいえ：ビッグバンから約2億8000万年後の姿です。"],
    ["MoM-z14の光は太陽や地球より古い。", true, "はい：それらができるずっと前に出発しました。"],
  ],
  bg: [
    ["През юни 2025 г. MoM-z14 отне рекорда от JADES-GS-z14-0.", true, "Да: с червено отместване 14,44 вместо 14,32."],
    ["Виждаме MoM-z14 такава, каквато е днес.", false, "Не: такава, каквато е била около 280 милиона години след Големия взрив."],
    ["Светлината на MoM-z14 е по-стара от Слънцето и Земята.", true, "Да: тръгнала е много преди те да се образуват."],
  ],
};
export function obsFarWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    farPart(tx),
    truthGame((FAR[lang] ?? FAR.en), tx.truth),
    guesses(tx, [
      { id: "momz", question: L4({ de: "Welche Rotverschiebung hat MoM-z14?", en: "What redshift does MoM-z14 have?", ja: "MoM-z14の赤方偏移はいくつ？", bg: "Какво е червеното отместване на MoM-z14?" }), min: 0, max: 30, step: 0.01, real: MOM_Z, tight: 0.01, near: 0.08, show: (v) => num(tx, v, 2), realText: L4({ de: "14,44 (NASA).", en: "14.44 (NASA).", ja: "14.44（NASA）。", bg: "14,44 (НАСА)." }) },
    ])
  );
  return root;
}
