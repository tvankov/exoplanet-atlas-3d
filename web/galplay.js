// The learning path "Galaxies", made to play with (the phase "play", see widgetOf in learn.js): five steps with small 2D pictures and
// games. Numbers from the step texts: the Sombrero Galaxy (M104) 28 million light years away (NASA), the Whirlpool Galaxy (M51) 31 million
// (NASA), Andromeda 2.5 million (NASA, path "The Local Group"); most galaxies are spirals or ellipticals, others irregular, lenticulars a
// kind of mix (NASA); the Hubble Deep Field of 1995 with about 3,000 galaxies in a patch the size of a pinhead at arm's length (NASA);
// Webb's first deep field of 12 July 2022 around the cluster SMACS 0723, a patch the size of a grain of sand at arm's length, the cluster
// seen as it was 4.6 billion years ago. All pictures of galaxies are sketches, not photographs; the texts say so. Tests: tests/galplay.test.mjs.

import { guessGame } from "./guess.js";
import { el, button, still, stage, disc, label, part, chips, truthGame } from "./alphaplay.js";
import { galaxy } from "./locplay.js";

export const DIST_MLY = { m31: 2.5, m104: 28, m51: 31 };
export const HDF_GALAXIES = 3000;
export const SMACS_GYR = 4.6;
export const KINDS = ["spiral", "elliptical", "lenticular", "irregular"];
// a fixed set of sketches to sort: kind and a seed for its look
export const SORT_ROUND = [
  ["spiral", 1],
  ["elliptical", 2],
  ["irregular", 3],
  ["lenticular", 4],
  ["spiral", 5],
  ["elliptical", 6],
];
// how many of the guessed kinds are right
export const scoreSort = (guesses) => guesses.filter((g, i) => g === SORT_ROUND[i][0]).length;

const TEXT = {
  en: {
    nf: "en",
    truth: { title: "True or false?", yes: "True", no: "False", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
    sketch: "A sketch: not a photograph.",
    farTitle: "How far are the galaxies?",
    farHint: "Each bar is the way the light came. The light from the Sombrero Galaxy set off 28 million years ago.",
    rows: { m31: "Andromeda: 2.5 million light years", m104: "Sombrero (M104): 28 million", m51: "Whirlpool (M51): 31 million" },
    timesFar: (n) => `The Sombrero Galaxy is about ${n} times as far away as Andromeda.`,
    sortTitle: "Sort the galaxies",
    sortHint: "What kind is this sketch? Spirals have arms, ellipticals are smooth ovals, irregulars have no clear shape, lenticulars are a kind of mix of spiral and elliptical (NASA).",
    kinds: { spiral: "Spiral", elliptical: "Elliptical", lenticular: "Lenticular", irregular: "Irregular" },
    sortOf: (i, n) => `Galaxy ${i} of ${n}`,
    sortRight: "Right!",
    sortWrong: (k) => `Not quite: this one is ${k}.`,
    sortNext: "Next galaxy",
    sortDone: (n, all) => `${n} of ${all} right.`,
    sortAgain: "Start again",
    whirlTitle: "A close encounter",
    whirlHint: "The small yellowish galaxy NGC 5195 seems to pull at one of the arms of the Whirlpool Galaxy (NASA). Watch the sketch.",
    deepTitle: "A pinhead full of galaxies",
    deepHint: "Hubble looked for a long time at a tiny patch of sky, as big as a pinhead at arm's length. Zoom in.",
    zoom: "Zoom",
    deepCard: "In it: about 3,000 distant galaxies (NASA). The dots here are a sketch, not the real picture.",
    webbTitle: "Light from the time the Sun formed",
    webbHint: "The light of the cluster SMACS 0723 travelled for 4.6 billion years. Follow it on its way.",
    webbNow: (g) => `${g} billion years ago`,
    webbStart: "The light sets off; at about this time the Sun formed.",
    webbEnd: "12 July 2022: Webb's first deep field is shown.",
    webbWay: "The light is on its way.",
    patchTitle: "Two tiny patches",
    patchHint: "Both pictures show a tiny piece of sky: Hubble's as big as a pinhead at arm's length, Webb's as big as a grain of sand.",
  },
  de: {
    nf: "de",
    truth: { title: "Stimmt das?", yes: "Stimmt", no: "Stimmt nicht", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
    sketch: "Eine Skizze: kein Foto.",
    farTitle: "Wie weit sind die Galaxien?",
    farHint: "Jeder Balken ist der Weg, den das Licht kam. Das Licht der Sombrerogalaxie flog vor 28 Millionen Jahren los.",
    rows: { m31: "Andromeda: 2,5 Millionen Lichtjahre", m104: "Sombrero (M104): 28 Millionen", m51: "Whirlpool (M51): 31 Millionen" },
    timesFar: (n) => `Die Sombrerogalaxie ist etwa ${n}-mal so weit weg wie Andromeda.`,
    sortTitle: "Sortier die Galaxien",
    sortHint: "Welche Art ist diese Skizze? Spiralen haben Arme, Ellipsen sind glatte Ovale, irreguläre haben keine klare Form, linsenförmige sind eine Art Mischung aus Spirale und Ellipse (NASA).",
    kinds: { spiral: "Spirale", elliptical: "Ellipse", lenticular: "Linsenförmig", irregular: "Irregulär" },
    sortOf: (i, n) => `Galaxie ${i} von ${n}`,
    sortRight: "Richtig!",
    sortWrong: (k) => `Nicht ganz: Diese ist ${k}.`,
    sortNext: "Nächste Galaxie",
    sortDone: (n, all) => `${n} von ${all} richtig.`,
    sortAgain: "Von vorn",
    whirlTitle: "Eine enge Begegnung",
    whirlHint: "Die kleine, gelbliche Galaxie NGC 5195 scheint an einem Arm der Whirlpool-Galaxie zu ziehen (NASA). Schau dir die Skizze an.",
    deepTitle: "Ein Stecknadelkopf voller Galaxien",
    deepHint: "Hubble schaute lange auf ein winziges Stück Himmel, so groß wie ein Stecknadelkopf auf Armeslänge. Zoom hinein.",
    zoom: "Zoomen",
    deepCard: "Darin: rund 3.000 ferne Galaxien (NASA). Die Punkte hier sind eine Skizze, nicht das echte Bild.",
    webbTitle: "Licht aus der Zeit, als die Sonne entstand",
    webbHint: "Das Licht des Haufens SMACS 0723 war 4,6 Milliarden Jahre unterwegs. Folge ihm auf seinem Weg.",
    webbNow: (g) => `vor ${g} Milliarden Jahren`,
    webbStart: "Das Licht fliegt los; etwa zu dieser Zeit entstand die Sonne.",
    webbEnd: "12. Juli 2022: Webbs erstes tiefes Feld wird gezeigt.",
    webbWay: "Das Licht ist unterwegs.",
    patchTitle: "Zwei winzige Stücke",
    patchHint: "Beide Bilder zeigen ein winziges Stück Himmel: Hubbles so groß wie ein Stecknadelkopf auf Armeslänge, Webbs so groß wie ein Sandkorn.",
  },
  ja: {
    nf: "ja",
    truth: { title: "正しい？まちがい？", yes: "正しい", no: "まちがい", right: "正解！", wrong: "不正解。", next: "次へ", done: (n, all) => `${all}問中${n}問正解。`, again: "最初から" },
    guess: { title: "まず予想して、それから確かめよう", ask: "予想する", next: "次の質問", again: "もう一度予想する", verdict: { tight: "ほぼぴったり！", near: "おしい。", far: "大きく外れ。" }, score: (n, all) => `${all}問中${n}問で近い答えでした。` },
    sketch: "スケッチです。写真ではありません。",
    farTitle: "銀河はどれくらい遠い？",
    farHint: "棒の1本1本は光が進んできた道のりです。ソンブレロ銀河の光は2800万年前に出発しました。",
    rows: { m31: "アンドロメダ：250万光年", m104: "ソンブレロ（M104）：2800万", m51: "子持ち銀河（M51）：3100万" },
    timesFar: (n) => `ソンブレロ銀河はアンドロメダの約${n}倍遠くにあります。`,
    sortTitle: "銀河を分けよう",
    sortHint: "このスケッチはどの種類？渦巻銀河には腕があり、楕円銀河はなめらかな楕円、不規則銀河ははっきりした形がなく、レンズ状銀河は渦巻と楕円の中間のようなものです（NASA）。",
    kinds: { spiral: "渦巻", elliptical: "楕円", lenticular: "レンズ状", irregular: "不規則" },
    sortOf: (i, n) => `銀河 ${i}／${n}`,
    sortRight: "正解！",
    sortWrong: (k) => `少し違います：これは${k}です。`,
    sortNext: "次の銀河",
    sortDone: (n, all) => `${all}問中${n}問正解。`,
    sortAgain: "最初から",
    whirlTitle: "近づきあう銀河",
    whirlHint: "小さな黄色っぽい銀河NGC 5195が、子持ち銀河の腕の1本を引っぱっているように見えます（NASA）。スケッチを見てみよう。",
    deepTitle: "ピンの頭ほどの空に銀河がいっぱい",
    deepHint: "ハッブルは、腕をのばしたときのピンの頭ほどの小さな空を長い時間見つめました。拡大してみよう。",
    zoom: "拡大",
    deepCard: "そこには遠くの銀河が約3,000個（NASA）。ここの点はスケッチで、本物の画像ではありません。",
    webbTitle: "太陽ができたころの光",
    webbHint: "銀河団SMACS 0723の光は46億年旅をしてきました。その道のりをたどろう。",
    webbNow: (g) => `${g}十億年前`,
    webbStart: "光が出発します。このころ太陽ができました。",
    webbEnd: "2022年7月12日：ウェッブの最初のディープフィールドが公開されます。",
    webbWay: "光は旅の途中です。",
    patchTitle: "2つの小さな空",
    patchHint: "どちらの画像も小さな空の一部です。ハッブルのものは腕をのばしたときのピンの頭ほど、ウェッブのものは砂粒ほどの大きさです。",
  },
  bg: {
    nf: "bg",
    truth: { title: "Вярно или невярно?", yes: "Вярно", no: "Невярно", right: "Правилно!", wrong: "Не е правилно.", next: "Напред", done: (n, all) => `${n} от ${all} правилни.`, again: "Отначало" },
    guess: { title: "Първо познай, после разбери", ask: "Познай", next: "Следващ въпрос", again: "Познай отново", verdict: { tight: "Почти точно!", near: "Близо.", far: "Далеч." }, score: (n, all) => `Беше близо при ${n} от ${all}.` },
    sketch: "Скица: не е снимка.",
    farTitle: "Колко далеч са галактиките?",
    farHint: "Всеки стълб е пътят, който е изминала светлината. Светлината от галактиката Сомбреро е тръгнала преди 28 милиона години.",
    rows: { m31: "Андромеда: 2,5 милиона светлинни години", m104: "Сомбреро (M104): 28 милиона", m51: "Водовъртеж (M51): 31 милиона" },
    timesFar: (n) => `Галактиката Сомбреро е около ${n} пъти по-далеч от Андромеда.`,
    sortTitle: "Подреди галактиките",
    sortHint: "Какъв вид е тази скица? Спиралните имат ръкави, елиптичните са гладки овали, неправилните нямат ясна форма, лещовидните са нещо средно между спирална и елиптична (НАСА).",
    kinds: { spiral: "Спирална", elliptical: "Елиптична", lenticular: "Лещовидна", irregular: "Неправилна" },
    sortOf: (i, n) => `Галактика ${i} от ${n}`,
    sortRight: "Правилно!",
    sortWrong: (k) => `Не съвсем: тази е ${k}.`,
    sortNext: "Следваща галактика",
    sortDone: (n, all) => `${n} от ${all} правилни.`,
    sortAgain: "Отначало",
    whirlTitle: "Близка среща",
    whirlHint: "Малката жълтеникава галактика NGC 5195 сякаш дърпа един от ръкавите на галактиката Водовъртеж (НАСА). Гледай скицата.",
    deepTitle: "Главичка на карфица, пълна с галактики",
    deepHint: "Хъбъл гледа дълго време мъничко петно от небето, голямо колкото главичка на карфица на една ръка разстояние. Увеличи.",
    zoom: "Увеличи",
    deepCard: "В него: около 3000 далечни галактики (НАСА). Точките тук са скица, а не истинската снимка.",
    webbTitle: "Светлина от времето, когато се е образувало Слънцето",
    webbHint: "Светлината на купа SMACS 0723 е пътувала 4,6 милиарда години. Проследи я по пътя ѝ.",
    webbNow: (g) => `Преди ${g} милиарда години`,
    webbStart: "Светлината тръгва; горе-долу по това време се образува Слънцето.",
    webbEnd: "12 юли 2022 г.: показано е първото дълбоко поле на Уеб.",
    webbWay: "Светлината е на път.",
    patchTitle: "Две мънички петна",
    patchHint: "И двете снимки показват мъничко парче небе: това на Хъбъл е голямо колкото главичка на карфица на една ръка разстояние, това на Уеб колкото песъчинка.",
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en;
const isDe = (lang) => lang === "de";
const num = (tx, v, d = 0) => v.toLocaleString(tx.nf, { maximumFractionDigits: d });
const W = 320;
const guesses = (tx, items) => guessGame({ text: tx.guess, items });
const mly = (tx, v) => (isDe(tx.nf) ? `${num(tx, v, 1)} Millionen Lichtjahre` : `${num(tx, v, 1)} million light years`);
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
// sketches of the four kinds
function drawKind(ctx, kind, x, y, r, seed) {
  const rnd = random(seed);
  if (kind === "spiral") galaxy(ctx, x, y, r, 0.5 + rnd() * 0.4, "rgba(159, 208, 255, 0.75)", rnd() * 6);
  else if (kind === "elliptical" || kind === "lenticular") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rnd() * 3);
    ctx.scale(1, kind === "lenticular" ? 0.28 : 0.55 + rnd() * 0.3);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, "rgba(255, 238, 200, 0.95)");
    g.addColorStop(kind === "lenticular" ? 0.25 : 0.5, "rgba(240, 200, 150, 0.45)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    for (let i = 0; i < (r > 20 ? 26 : 8); i++) {
      const a = rnd() * Math.PI * 2;
      const d = rnd() * r * 0.8;
      disc(ctx, x + Math.cos(a) * d + (rnd() - 0.5) * r * 0.3, y + Math.sin(a) * d * 0.7, (2 + rnd() * 5) * (r / 62), i % 3 ? "rgba(159, 208, 255, 0.5)" : "rgba(255, 190, 220, 0.6)", 4);
    }
  }
}

// ---- 1. what is a galaxy
function farPart(tx) {
  const p = part(tx.farTitle, tx.farHint);
  const H = 120;
  p.append(
    stage(W, H, tx.farTitle, (ctx) => {
      const k = (W - 20) / DIST_MLY.m51;
      Object.entries(DIST_MLY).forEach(([id, d], i) => {
        ctx.fillStyle = ["#ffd25a", "#9fd0ff", "#c8d4ea"][i];
        ctx.fillRect(10, 10 + i * 36, Math.max(2, d * k), 12);
        label(ctx, tx.rows[id], 12, 36 + i * 36, "left", "#c8d4ea");
      });
    }),
    el("strong", "", tx.timesFar(num(tx, DIST_MLY.m104 / DIST_MLY.m31)))
  );
  return p;
}
const WHAT = {
  en: [
    ["A galaxy is made of stars, planets and huge clouds of gas and dust, held together by gravity.", true, "Yes (NASA)."],
    ["The Milky Way is the only galaxy.", false, "No: it is one galaxy among many."],
    ["The Sombrero Galaxy is a spiral galaxy.", true, "Yes, 28 million light years away in Virgo (NASA)."],
  ],
  de: [
    ["Eine Galaxie besteht aus Sternen, Planeten und riesigen Wolken aus Gas und Staub, von der Schwerkraft zusammengehalten.", true, "Ja (NASA)."],
    ["Die Milchstraße ist die einzige Galaxie.", false, "Nein: Sie ist eine Galaxie unter vielen."],
    ["Die Sombrerogalaxie ist eine Spiralgalaxie.", true, "Ja, 28 Millionen Lichtjahre entfernt in der Jungfrau (NASA)."],
  ],
  ja: [
    ["銀河は恒星、惑星、ガスとちりの巨大な雲でできていて、重力でまとまっている。", true, "はい（NASA）。"],
    ["天の川銀河はただ1つの銀河だ。", false, "いいえ：たくさんある銀河の1つです。"],
    ["ソンブレロ銀河は渦巻銀河だ。", true, "はい。おとめ座の方向、2800万光年先にあります（NASA）。"],
  ],
  bg: [
    ["Галактиката е изградена от звезди, планети и огромни облаци газ и прах, държани заедно от гравитацията.", true, "Да (НАСА)."],
    ["Млечният път е единствената галактика.", false, "Не: той е една галактика сред много."],
    ["Галактиката Сомбреро е спирална галактика.", true, "Да, на 28 милиона светлинни години в съзвездието Дева (НАСА)."],
  ],
};
export function galWhatWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    farPart(tx),
    truthGame((WHAT[lang] ?? WHAT.en), tx.truth),
    guesses(tx, [
      { id: "m104", question: L4({ de: "Wie viele Millionen Lichtjahre ist die Sombrerogalaxie entfernt?", en: "How many million light years away is the Sombrero Galaxy?", ja: "ソンブレロ銀河までは何百万光年？", bg: "На колко милиона светлинни години е галактиката Сомбреро?" }), min: 0.1, max: 10000, log: true, step: 0.1, real: 28, tight: 0.08, near: 0.3, show: (v) => mly(tx, v), realText: L4({ de: "28 Millionen Lichtjahre (NASA).", en: "28 million light years (NASA).", ja: "2800万光年（NASA）。", bg: "28 милиона светлинни години (НАСА)." }) },
    ])
  );
  return root;
}

// ---- 2. kinds of galaxies
function sortPart(tx) {
  const p = part(tx.sortTitle, tx.sortHint);
  let i = 0;
  let picked = [];
  let answered = false;
  const count = el("p", "sun-count");
  const verdict = el("strong", "");
  const H = 150;
  const canvas = stage(W, H, tx.sortTitle, (ctx) => {
    if (i < SORT_ROUND.length) drawKind(ctx, SORT_ROUND[i][0], W / 2, H / 2, 62, SORT_ROUND[i][1]);
  });
  const next = button("uni-primary", tx.sortNext, () => {
    i++;
    show();
  });
  const { row } = chips(KINDS, tx.kinds, { spiral: "#9fd0ff", elliptical: "#ffd25a", lenticular: "#f0c896", irregular: "#ffbedc" }, (id) => {
    if (answered || i >= SORT_ROUND.length) return;
    answered = true;
    picked[i] = id;
    const real = SORT_ROUND[i][0];
    verdict.textContent = id === real ? tx.sortRight : tx.sortWrong(tx.kinds[real]);
    next.hidden = false;
  });
  const show = () => {
    answered = false;
    next.hidden = true;
    for (const b of row.children) b.classList.remove("on");
    if (i >= SORT_ROUND.length) {
      count.textContent = "";
      verdict.textContent = tx.sortDone(scoreSort(picked), SORT_ROUND.length);
      next.hidden = false;
      next.textContent = tx.sortAgain;
      next.onclick = () => {
        i = 0;
        picked = [];
        next.textContent = tx.sortNext;
        next.onclick = null;
        show();
      };
      return;
    }
    count.textContent = tx.sortOf(i + 1, SORT_ROUND.length);
    verdict.textContent = "";
  };
  show();
  p.append(count, canvas, row, verdict, next, el("p", "hint", tx.sketch));
  return p;
}
const TYPES = {
  en: [
    ["Most galaxies are spirals or ellipticals.", true, "Yes (NASA)."],
    ["The stars of elliptical galaxies are generally younger than those of spirals.", false, "No: they are generally older."],
    ["In spirals the youngest stars form in the gas-rich arms.", true, "Yes (NASA)."],
  ],
  de: [
    ["Die meisten Galaxien sind Spiralen oder Ellipsen.", true, "Ja (NASA)."],
    ["Die Sterne elliptischer Galaxien sind im Allgemeinen jünger als die in Spiralen.", false, "Nein: Sie sind im Allgemeinen älter."],
    ["In Spiralen entstehen die jüngsten Sterne in den gasreichen Armen.", true, "Ja (NASA)."],
  ],
  ja: [
    ["ほとんどの銀河は渦巻銀河か楕円銀河だ。", true, "はい（NASA）。"],
    ["楕円銀河の恒星は、ふつう渦巻銀河の恒星より若い。", false, "いいえ：ふつうはより年をとっています。"],
    ["渦巻銀河では、最も若い恒星はガスの多い腕の中でできる。", true, "はい（NASA）。"],
  ],
  bg: [
    ["Повечето галактики са спирални или елиптични.", true, "Да (НАСА)."],
    ["Звездите на елиптичните галактики обикновено са по-млади от тези на спиралните.", false, "Не: обикновено са по-стари."],
    ["В спиралните галактики най-младите звезди се образуват в богатите на газ ръкави.", true, "Да (НАСА)."],
  ],
};
export function galTypesWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  root.append(sortPart(tx), truthGame((TYPES[lang] ?? TYPES.en), tx.truth));
  return root;
}

// ---- 3. the Whirlpool Galaxy
function whirlPart(tx) {
  const p = part(tx.whirlTitle, tx.whirlHint);
  const H = 190;
  p.append(
    stage(W, H, tx.whirlTitle, (ctx, t) => {
      const turn = still() ? 0 : t * 0.15;
      const cx = 130;
      const cy = 90;
      galaxy(ctx, cx, cy, 70, 0.85, "rgba(159, 208, 255, 0.7)", turn);
      // the arm reaching to the companion
      const a = turn + Math.PI + 3;
      const ex = cx + Math.cos(a) * 70 * 0.95;
      const ey = cy + Math.sin(a) * 70 * 0.95 * 0.85;
      const sx = 238;
      const sy = 64;
      ctx.strokeStyle = "rgba(159, 208, 255, 0.45)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.quadraticCurveTo((ex + sx) / 2, Math.min(ey, sy) - 10, sx, sy);
      ctx.stroke();
      ctx.lineWidth = 1;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 24);
      g.addColorStop(0, "rgba(255, 230, 150, 0.95)");
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 24, 0, Math.PI * 2);
      ctx.fill();
      label(ctx, "M51", cx, H - 8, "center", "#9fd0ff");
      label(ctx, "NGC 5195", sx, sy + 38, "center", "#ffd25a");
    }),
    el("p", "hint", tx.sketch)
  );
  return p;
}
export function galWhirlWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    whirlPart(tx),
    guesses(tx, [
      { id: "m51", question: L4({ de: "Wie viele Millionen Lichtjahre ist die Whirlpool-Galaxie entfernt?", en: "How many million light years away is the Whirlpool Galaxy?", ja: "子持ち銀河までは何百万光年？", bg: "На колко милиона светлинни години е галактиката Водовъртеж?" }), min: 0.1, max: 10000, log: true, step: 0.1, real: 31, tight: 0.08, near: 0.3, show: (v) => mly(tx, v), realText: L4({ de: "31 Millionen Lichtjahre, im Sternbild Jagdhunde (NASA).", en: "31 million light years, in Canes Venatici (NASA).", ja: "3100万光年、りょうけん座の方向です（NASA）。", bg: "31 милиона светлинни години, в Ловджийски кучета (НАСА)." }) },
    ])
  );
  return root;
}

// ---- 4. Hubble's deep field
function deepPart(tx) {
  const p = part(tx.deepTitle, tx.deepHint);
  const s = slider(0, 1, 0.01, 0, tx.zoom);
  const H = 200;
  const sky = random(11);
  const stars = Array.from({ length: 90 }, () => [sky() * W, sky() * H, 0.5 + sky() * 1.2]);
  const deep = random(23);
  const kinds = ["spiral", "elliptical", "irregular", "lenticular"];
  const field = Array.from({ length: 70 }, (_, i) => [deep() * W, deep() * H, 3 + deep() * 9, kinds[i % 4], i + 1]);
  const canvas = stage(W, H, tx.deepTitle, (ctx) => {
    const z = Number(s.value);
    // the night sky fades out while the tiny box grows, then the field of galaxies fades in
    ctx.globalAlpha = Math.max(0, 1 - z * 2);
    for (const [x, y, r] of stars) disc(ctx, x, y, r, "#c8d4ea");
    const box = 3 + z * 2 * 300;
    ctx.strokeStyle = "#ffd25a";
    ctx.strokeRect(W / 2 - box / 2, H / 2 - box / 2, box, box);
    ctx.globalAlpha = Math.max(0, z * 2 - 1);
    for (const [x, y, r, kind, seed] of field) drawKind(ctx, kind, x, y, r, seed);
    ctx.globalAlpha = 1;
  });
  p.append(canvas, s, el("p", "", tx.deepCard));
  return p;
}
export function galHubbleWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    deepPart(tx),
    guesses(tx, [
      { id: "hdf", question: L4({ de: "Wie viele Galaxien fing das Hubble Deep Field ein?", en: "How many galaxies did the Hubble Deep Field capture?", ja: "ハッブル・ディープ・フィールドには銀河がいくつ写った？", bg: "Колко галактики улови Дълбокото поле на Хъбъл?" }), min: 1, max: 1000000, log: true, real: HDF_GALAXIES, tight: 0.08, near: 0.3, show: (v) => num(tx, v), realText: L4({ de: "Rund 3.000 (NASA).", en: "About 3,000 (NASA).", ja: "約3,000個（NASA）。", bg: "Около 3000 (НАСА)." }) },
      { id: "hdfYear", question: L4({ de: "In welchem Jahr entstand das Hubble Deep Field?", en: "In which year was the Hubble Deep Field taken?", ja: "ハッブル・ディープ・フィールドが撮られたのは何年？", bg: "През коя година е заснето Дълбокото поле на Хъбъл?" }), min: 1950, max: 2025, real: 1995, tight: 0.0003, near: 0.002, show: (v) => String(v), realText: L4({ de: "1995.", en: "1995.", ja: "1995年。", bg: "През 1995 г." }) },
    ])
  );
  return root;
}

// ---- 5. Webb's first deep field
function webbPart(tx) {
  const p = part(tx.webbTitle, tx.webbHint);
  const s = slider(0, SMACS_GYR, 0.1, SMACS_GYR, tx.webbTitle);
  const at = el("p", "sun-count");
  const what = el("strong", "");
  const H = 110;
  const canvas = stage(W, H, tx.webbTitle, (ctx) => {
    const ago = Number(s.value);
    const x0 = 30;
    const x1 = W - 30;
    const x = x0 + (1 - ago / SMACS_GYR) * (x1 - x0);
    galaxy(ctx, x0, 50, 16, 0.6, "rgba(255, 210, 150, 0.7)");
    label(ctx, "SMACS 0723", x0, 90, "left", "#ffd25a");
    disc(ctx, x1, 50, 5, "#9fd0ff", 6);
    label(ctx, "Webb", x1, 90, "right", "#9fd0ff");
    ctx.strokeStyle = "rgba(255, 210, 90, 0.6)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x0 + 16, 50);
    ctx.lineTo(x, 50);
    ctx.stroke();
    ctx.setLineDash([]);
    disc(ctx, x, 50, 3, "#ffffff", 6);
  });
  const update = () => {
    const ago = Number(s.value);
    at.textContent = tx.webbNow(num(tx, ago, 1));
    what.textContent = ago >= SMACS_GYR ? tx.webbStart : ago <= 0 ? tx.webbEnd : tx.webbWay;
  };
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, at, what, el("p", "hint", tx.sketch));
  return p;
}
function patchPart(tx) {
  const p = part(tx.patchTitle, tx.patchHint);
  const H = 90;
  p.append(
    stage(W, H, tx.patchTitle, (ctx) => {
      disc(ctx, 100, 40, 9, "#c8d4ea");
      label(ctx, "Hubble 1995", 100, 80, "center", "#c8d4ea");
      disc(ctx, 220, 40, 3, "#ffd25a");
      label(ctx, "Webb 2022", 220, 80, "center", "#ffd25a");
    }),
    el("p", "hint", tx.sketch)
  );
  return p;
}
export function galWebbWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    webbPart(tx),
    patchPart(tx),
    guesses(tx, [
      { id: "smacs", question: L4({ de: "Vor wie vielen Milliarden Jahren flog das Licht von SMACS 0723 los?", en: "How many billion years ago did the light of SMACS 0723 set off?", ja: "SMACS 0723の光は何十億年前に出発した？", bg: "Преди колко милиарда години е тръгнала светлината на SMACS 0723?" }), min: 0.01, max: 100, log: true, step: 0.01, real: SMACS_GYR, tight: 0.05, near: 0.25, show: (v) => (L4({ de: `vor ${num(tx, v, 2)} Milliarden Jahren`, en: `${num(tx, v, 2)} billion years ago`, ja: `${num(tx, v * 10, 1)}億年前`, bg: `преди ${num(tx, v, 2)} милиарда години` })), realText: L4({ de: "Vor 4,6 Milliarden Jahren, etwa als die Sonne entstand.", en: "4.6 billion years ago, about when the Sun formed.", ja: "46億年前、太陽ができたころです。", bg: "Преди 4,6 милиарда години, горе-долу когато се е образувало Слънцето." }) },
    ])
  );
  return root;
}
