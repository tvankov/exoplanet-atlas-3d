// The learning path "Galaxy clusters", made to play with (the phase "play", see widgetOf in learn.js): five steps with small 2D pictures
// and games. Facts from the step texts: clusters hold hundreds to thousands of galaxies held by gravity (NASA), the largest gravitationally
// bound objects (NASA Chandra); the Virgo Cluster has about 2,000 galaxies, M87 at its centre 54 million light years away (ESO, path
// "Neutron stars and black holes": 55 million); hot thin gas between the galaxies, seen only in X-rays, with more mass than all the galaxies
// (NASA Chandra); Zwicky 1933 and the Coma Cluster; dark matter about 27 % of the universe, normal matter about 5 % (NASA), dark energy about
// 68 % (NASA, path "The Big Bang"); gravitational lenses (NASA), the Bullet Cluster 2006 (Chandra); the cosmic web (NASA). Pictures are
// sketches and play models, not to measure; the texts say so. Tests: tests/clusterplay.test.mjs.

import { guessGame } from "./guess.js";
import { el, button, still, stage, disc, label, part, chips, truthGame } from "./alphaplay.js";

export const VIRGO = 2000;
export const LOCAL_MIN = 50;
export const SHARES = { dark: 27, normal: 5, energy: 68 };
// the play model of Zwicky's puzzle: a galaxy at distance r with speed v stays in a cluster of mass m (in model units, g = 1) only if its
// speed is below the escape speed, v² < 2 g m / r
export const stays = (m, r, v, g = 1) => v * v < (2 * g * m) / r;
// the play model of a lens: a point mass bends the light; a point of the image at distance t from the lens shows the light of the source
// point at distance t - e²/t (e: the Einstein radius of the model)
export const sourceOf = (x, y, e) => {
  const t2 = x * x + y * y || 1e-9;
  return [x - (e * e * x) / t2, y - (e * e * y) / t2];
};

const TEXT = {
  en: {
    nf: "en",
    truth: { title: "True or false?", yes: "True", no: "False", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
    sketch: "A sketch: not a photograph, not to measure.",
    model: "A play model: it shows the idea, not real numbers.",
    virgoTitle: "The Virgo Cluster",
    virgoHint: "One dot for each galaxy: about 2,000, with the giant galaxy M87 in the middle.",
    virgoCard: (n) => `The Local Group has over 50 galaxies; the Virgo Cluster about 2,000, some ${n} times as many.`,
    gasTitle: "What lies between the galaxies?",
    gasHint: "Switch between the light our eyes see and X-rays.",
    lights: { seen: "Visible light", xray: "X-rays" },
    gasSeen: "In visible light: the galaxies, with dark space between them.",
    gasXray: "In X-rays: hot, thin gas fills the space between them, with more mass than all the galaxies (NASA Chandra).",
    zwickyTitle: "Zwicky's puzzle",
    zwickyHint: "The galaxies move as fast as measured. Give the cluster more mass: when do they stay together?",
    mass: (m) => `Mass: ${m} × the mass you can see`,
    stay: (n, all) => `${n} of ${all} galaxies stay in the cluster.`,
    zwickyCard: "Zwicky saw in 1933: with only the mass you can see, the galaxies of the Coma Cluster would fly apart. There had to be much more mass than seen.",
    pieTitle: "What is the universe made of?",
    pie: { energy: "dark energy about 68 %", dark: "dark matter about 27 %", normal: "normal matter about 5 %" },
    pieNote: "NASA. Stars, planets and gas, everything we can see, belong to the 5 %.",
    lensTitle: "A lens of mass",
    lensHint: "Move the distant galaxy behind the cluster. Its light is bent, distorted and magnified.",
    move: "Move the galaxy",
    webTitle: "The cosmic web",
    webHint: "Galaxies and clusters lie in twisted threads, with empty spaces between them (NASA).",
    views: { dots: "Galaxies", net: "Threads" },
  },
  de: {
    nf: "de",
    truth: { title: "Stimmt das?", yes: "Stimmt", no: "Stimmt nicht", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
    sketch: "Eine Skizze: kein Foto, nicht maßgenau.",
    model: "Ein Spielmodell: Es zeigt die Idee, keine echten Zahlen.",
    virgoTitle: "Der Virgohaufen",
    virgoHint: "Ein Punkt für jede Galaxie: etwa 2.000, mit der Riesengalaxie M87 in der Mitte.",
    virgoCard: (n) => `Die Lokale Gruppe hat über 50 Galaxien, der Virgohaufen etwa 2.000, rund ${n}-mal so viele.`,
    gasTitle: "Was liegt zwischen den Galaxien?",
    gasHint: "Schalte um zwischen dem Licht, das unsere Augen sehen, und Röntgenlicht.",
    lights: { seen: "Sichtbares Licht", xray: "Röntgenlicht" },
    gasSeen: "Im sichtbaren Licht: die Galaxien, mit dunklem Raum dazwischen.",
    gasXray: "Im Röntgenlicht: Heißes, dünnes Gas füllt den Raum dazwischen, mit mehr Masse als alle Galaxien (NASA Chandra).",
    zwickyTitle: "Zwickys Rätsel",
    zwickyHint: "Die Galaxien bewegen sich so schnell wie gemessen. Gib dem Haufen mehr Masse: Wann bleiben sie zusammen?",
    mass: (m) => `Masse: ${m} × die Masse, die man sieht`,
    stay: (n, all) => `${n} von ${all} Galaxien bleiben im Haufen.`,
    zwickyCard: "Zwicky sah 1933: Mit nur der sichtbaren Masse würden die Galaxien des Coma-Haufens auseinanderfliegen. Es musste viel mehr Masse geben, als man sah.",
    pieTitle: "Woraus besteht das Universum?",
    pie: { energy: "Dunkle Energie etwa 68 %", dark: "Dunkle Materie etwa 27 %", normal: "gewöhnliche Materie etwa 5 %" },
    pieNote: "NASA. Sterne, Planeten und Gas, alles, was wir sehen können, gehören zu den 5 %.",
    lensTitle: "Eine Linse aus Masse",
    lensHint: "Schieb die ferne Galaxie hinter den Haufen. Ihr Licht wird abgelenkt, verzerrt und vergrößert.",
    move: "Galaxie verschieben",
    webTitle: "Das kosmische Netz",
    webHint: "Galaxien und Haufen liegen in verdrehten Fäden, mit leeren Räumen dazwischen (NASA).",
    views: { dots: "Galaxien", net: "Fäden" },
  },
  ja: {
    nf: "ja",
    truth: { title: "正しい？まちがい？", yes: "正しい", no: "まちがい", right: "正解！", wrong: "不正解。", next: "次へ", done: (n, all) => `${all}問中${n}問正解。`, again: "最初から" },
    guess: { title: "まず予想して、それから確かめよう", ask: "予想する", next: "次の質問", again: "もう一度予想する", verdict: { tight: "ほぼぴったり！", near: "おしい。", far: "大きく外れ。" }, score: (n, all) => `${all}問中${n}問で近い答えでした。` },
    sketch: "スケッチです。写真ではなく、測るためのものでもありません。",
    model: "遊びのモデルです。考え方を示すもので、本当の数値ではありません。",
    virgoTitle: "おとめ座銀河団",
    virgoHint: "銀河1つにつき点1つ。約2,000個で、まん中に巨大銀河M87があります。",
    virgoCard: (n) => `局所銀河群には50を超える銀河があり、おとめ座銀河団には約2,000個、およそ${n}倍です。`,
    gasTitle: "銀河と銀河の間には何がある？",
    gasHint: "目に見える光とX線を切りかえよう。",
    lights: { seen: "可視光", xray: "X線" },
    gasSeen: "可視光では：銀河と、その間の暗い空間。",
    gasXray: "X線では：熱く薄いガスが間の空間を満たしていて、すべての銀河を合わせたより多くの質量があります（NASAチャンドラ）。",
    zwickyTitle: "ツビッキーのなぞ",
    zwickyHint: "銀河は測定どおりの速さで動きます。銀河団に質量を足してみよう。いつ銀河はまとまったままになる？",
    mass: (m) => `質量：見える質量の${m}倍`,
    stay: (n, all) => `${all}個中${n}個の銀河が銀河団にとどまります。`,
    zwickyCard: "ツビッキーは1933年に気づきました。見える質量だけでは、かみのけ座銀河団の銀河はばらばらに飛び散ってしまうはずです。見えるよりずっと多くの質量があるにちがいありません。",
    pieTitle: "宇宙は何でできている？",
    pie: { energy: "ダークエネルギー 約68 %", dark: "ダークマター 約27 %", normal: "ふつうの物質 約5 %" },
    pieNote: "NASA。恒星、惑星、ガスなど、私たちに見えるものはすべて5 %の中に入ります。",
    lensTitle: "質量でできたレンズ",
    lensHint: "遠くの銀河を銀河団の後ろに動かそう。その光は曲げられ、ゆがみ、拡大されます。",
    move: "銀河を動かす",
    webTitle: "宇宙の大規模構造",
    webHint: "銀河と銀河団は、ねじれた糸のように並び、その間には空っぽの空間があります（NASA）。",
    views: { dots: "銀河", net: "糸" },
  },
  bg: {
    nf: "bg",
    truth: { title: "Вярно или невярно?", yes: "Вярно", no: "Невярно", right: "Правилно!", wrong: "Не е правилно.", next: "Напред", done: (n, all) => `${n} от ${all} правилни.`, again: "Отначало" },
    guess: { title: "Първо познай, после разбери", ask: "Познай", next: "Следващ въпрос", again: "Познай отново", verdict: { tight: "Почти точно!", near: "Близо.", far: "Далеч." }, score: (n, all) => `Беше близо при ${n} от ${all}.` },
    sketch: "Скица: не е снимка и не е за измерване.",
    model: "Игрови модел: показва идеята, а не истински числа.",
    virgoTitle: "Купът Дева",
    virgoHint: "Една точка за всяка галактика: около 2000, с гигантската галактика M87 в средата.",
    virgoCard: (n) => `Местната група има над 50 галактики; купът Дева около 2000, около ${n} пъти повече.`,
    gasTitle: "Какво има между галактиките?",
    gasHint: "Превключи между светлината, която виждат очите ни, и рентгеновите лъчи.",
    lights: { seen: "Видима светлина", xray: "Рентгенови лъчи" },
    gasSeen: "Във видима светлина: галактиките, с тъмно пространство между тях.",
    gasXray: "В рентгенови лъчи: горещ, рядък газ изпълва пространството между тях, с повече маса от всички галактики (НАСА Чандра).",
    zwickyTitle: "Загадката на Цвики",
    zwickyHint: "Галактиките се движат толкова бързо, колкото е измерено. Дай на купа повече маса: кога остават заедно?",
    mass: (m) => `Маса: ${m} × видимата маса`,
    stay: (n, all) => `${n} от ${all} галактики остават в купа.`,
    zwickyCard: "Цвики видя през 1933 г.: само с видимата маса галактиките на купа Косата на Вероника биха се разлетели. Трябваше да има много повече маса от видимата.",
    pieTitle: "От какво е направена вселената?",
    pie: { energy: "тъмна енергия около 68 %", dark: "тъмна материя около 27 %", normal: "обикновена материя около 5 %" },
    pieNote: "НАСА. Звездите, планетите и газът, всичко, което можем да видим, са в тези 5 %.",
    lensTitle: "Леща от маса",
    lensHint: "Премести далечната галактика зад купа. Светлината ѝ се огъва, изкривява и увеличава.",
    move: "Премести галактиката",
    webTitle: "Космическата мрежа",
    webHint: "Галактиките и куповете лежат в усукани нишки, с празни пространства между тях (НАСА).",
    views: { dots: "Галактики", net: "Нишки" },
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
const gauss = (rnd) => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());

// ---- 1. what is a cluster
function virgoPart(tx) {
  const p = part(tx.virgoTitle, tx.virgoHint);
  const H = 200;
  const rnd = random(3);
  const dots = Array.from({ length: VIRGO }, () => [W / 2 + gauss(rnd) * 55, H / 2 + gauss(rnd) * 42, rnd()]);
  p.append(
    stage(W, H, tx.virgoTitle, (ctx) => {
      for (const [x, y, b] of dots) disc(ctx, x, y, 0.6 + b * 0.6, b > 0.8 ? "#ffe6b0" : "#c8d4ea");
      disc(ctx, W / 2, H / 2, 5, "#ffd25a", 10);
      label(ctx, "M87", W / 2 + 10, H / 2 - 8, "left", "#ffd25a");
    }),
    el("strong", "", tx.virgoCard(num(tx, VIRGO / LOCAL_MIN))),
    el("p", "hint", tx.sketch)
  );
  return p;
}
const WHAT = {
  en: [
    ["Galaxy clusters are the largest objects in the universe held together by gravity.", true, "Yes (NASA Chandra)."],
    ["A galaxy cluster holds at most ten galaxies.", false, "No: hundreds to thousands (NASA)."],
    ["The giant galaxy M87 sits in the middle of the Virgo Cluster.", true, "Yes: its black hole was the first to be photographed."],
  ],
  de: [
    ["Galaxienhaufen sind die größten durch Schwerkraft gebundenen Objekte im Universum.", true, "Ja (NASA Chandra)."],
    ["Ein Galaxienhaufen enthält höchstens zehn Galaxien.", false, "Nein: Hunderte bis Tausende (NASA)."],
    ["Die Riesengalaxie M87 sitzt in der Mitte des Virgohaufens.", true, "Ja: Ihr Schwarzes Loch wurde als erstes fotografiert."],
  ],
  ja: [
    ["銀河団は、重力でまとまっている宇宙で最大の天体だ。", true, "はい（NASAチャンドラ）。"],
    ["銀河団にある銀河は多くても10個だ。", false, "いいえ：数百から数千個です（NASA）。"],
    ["巨大銀河M87はおとめ座銀河団のまん中にある。", true, "はい：そのブラックホールは初めて撮影されたブラックホールです。"],
  ],
  bg: [
    ["Галактичните купове са най-големите обекти във вселената, държани заедно от гравитацията.", true, "Да (НАСА Чандра)."],
    ["Галактичният куп съдържа най-много десет галактики.", false, "Не: от стотици до хиляди (НАСА)."],
    ["Гигантската галактика M87 е в средата на купа Дева.", true, "Да: нейната черна дупка беше първата снимана."],
  ],
};
export function clWhatWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    virgoPart(tx),
    truthGame((WHAT[lang] ?? WHAT.en), tx.truth),
    guesses(tx, [
      { id: "virgo", question: L4({ de: "Wie viele Galaxien hat der Virgohaufen?", en: "How many galaxies does the Virgo Cluster have?", ja: "おとめ座銀河団には銀河がいくつある？", bg: "Колко галактики има купът Дева?" }), min: 10, max: 1000000, log: true, real: VIRGO, tight: 0.08, near: 0.3, show: (v) => num(tx, v), realText: L4({ de: "Etwa 2.000.", en: "About 2,000.", ja: "約2,000個。", bg: "Около 2000." }) },
      { id: "m87far", question: L4({ de: "Wie viele Millionen Lichtjahre ist M87 entfernt?", en: "How many million light years away is M87?", ja: "M87までは何百万光年？", bg: "На колко милиона светлинни години е M87?" }), min: 1, max: 10000, log: true, real: 54, tight: 0.05, near: 0.3, show: (v) => num(tx, v), realText: L4({ de: "54 Millionen Lichtjahre; die ESO nennt 55 Millionen.", en: "54 million light years; ESO gives 55 million.", ja: "5400万光年。ESOでは5500万光年です。", bg: "54 милиона светлинни години; ESO дава 55 милиона." }) },
    ])
  );
  return root;
}

// ---- 2. hot gas
function gasPart(tx) {
  const p = part(tx.gasTitle, tx.gasHint);
  let light = "seen";
  const H = 200;
  const rnd = random(7);
  const galaxies = Array.from({ length: 60 }, () => [W / 2 + gauss(rnd) * 60, H / 2 + gauss(rnd) * 45, 1.2 + rnd() * 2.5]);
  const note = el("p", "");
  const canvas = stage(W, H, tx.gasTitle, (ctx) => {
    if (light === "xray") {
      const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 120);
      g.addColorStop(0, "rgba(190, 120, 255, 0.85)");
      g.addColorStop(0.5, "rgba(120, 80, 220, 0.4)");
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    } else for (const [x, y, r] of galaxies) disc(ctx, x, y, r, "#ffe6b0", 3);
  });
  const { row, set } = chips(["seen", "xray"], tx.lights, { seen: "#ffe6b0", xray: "#be78ff" }, (id) => {
    light = id;
    note.textContent = id === "xray" ? tx.gasXray : tx.gasSeen;
  });
  set("seen");
  p.append(row, canvas, note, el("p", "hint", tx.sketch));
  return p;
}
const GAS = {
  en: [
    ["The gas between the galaxies of a cluster is hot and thin.", true, "Yes, and visible only in X-rays."],
    ["This gas holds less mass than a single galaxy.", false, "No: more mass than all the galaxies of the cluster (NASA Chandra)."],
    ["You can see the gas with your own eyes through a telescope.", false, "No: it shows only in X-rays."],
  ],
  de: [
    ["Das Gas zwischen den Galaxien eines Haufens ist heiß und dünn.", true, "Ja, und nur im Röntgenlicht sichtbar."],
    ["Dieses Gas hat weniger Masse als eine einzige Galaxie.", false, "Nein: mehr Masse als alle Galaxien des Haufens (NASA Chandra)."],
    ["Man kann das Gas mit eigenen Augen durch ein Teleskop sehen.", false, "Nein: Es zeigt sich nur im Röntgenlicht."],
  ],
  ja: [
    ["銀河団の銀河の間にあるガスは熱くて薄い。", true, "はい。そしてX線でしか見えません。"],
    ["このガスの質量は銀河1つより少ない。", false, "いいえ：銀河団のすべての銀河を合わせたより多くの質量があります（NASAチャンドラ）。"],
    ["望遠鏡を使えば、このガスを自分の目で見られる。", false, "いいえ：X線でしか見えません。"],
  ],
  bg: [
    ["Газът между галактиките на един куп е горещ и рядък.", true, "Да, и се вижда само в рентгенови лъчи."],
    ["Този газ има по-малко маса от една галактика.", false, "Не: повече маса от всички галактики на купа (НАСА Чандра)."],
    ["Можеш да видиш газа с очите си през телескоп.", false, "Не: показва се само в рентгенови лъчи."],
  ],
};
export function clGasWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  root.append(gasPart(tx), truthGame((GAS[lang] ?? GAS.en), tx.truth));
  return root;
}

// ---- 3. dark matter
const ZW_N = 20;
const ZW_V = Math.sqrt(10 / 70); // the measured speed of the model: a circular orbit at r = 70 needs 10 units of mass
function zwickyPart(tx) {
  const p = part(tx.zwickyTitle, tx.zwickyHint);
  const s = slider(1, 20, 1, 1, tx.zwickyTitle);
  const at = el("p", "sun-count");
  const kept = el("strong", "");
  const H = 220;
  let bodies = [];
  const start = () => {
    const rnd = random(9);
    bodies = Array.from({ length: ZW_N }, () => {
      const r = 45 + rnd() * 45;
      const a = rnd() * Math.PI * 2;
      return { x: Math.cos(a) * r, y: Math.sin(a) * r, vx: -Math.sin(a) * ZW_V, vy: Math.cos(a) * ZW_V };
    });
    begun = last;
    const m = Number(s.value);
    at.textContent = tx.mass(m);
    kept.textContent = tx.stay(bodies.filter((b) => stays(m, Math.hypot(b.x, b.y), ZW_V)).length, ZW_N);
  };
  let last = -1;
  let begun = 0;
  const canvas = stage(W, H, tx.zwickyTitle, (ctx, t) => {
    const m = Number(s.value);
    const steps = still() || last < 0 ? 0 : Math.min(40, Math.round((t - last) * 60));
    if (t - begun > 10) start(); // start again, so the flight can be watched once more
    last = t;
    for (let k = 0; k < steps; k++)
      for (const b of bodies) {
        const r = Math.hypot(b.x, b.y);
        if (r > 400) continue;
        const a = -m / (r * r * r);
        b.vx += a * b.x;
        b.vy += a * b.y;
        b.x += b.vx;
        b.y += b.vy;
      }
    disc(ctx, W / 2, H / 2, 6, "#ffd25a", 8);
    for (const b of bodies) disc(ctx, W / 2 + b.x, H / 2 + b.y, 2.5, "#9fd0ff", 3);
  });
  s.addEventListener("input", start);
  start();
  p.append(canvas, s, at, kept, el("p", "", tx.zwickyCard), el("p", "hint", tx.model));
  return p;
}
function piePart(tx) {
  const p = part(tx.pieTitle);
  const H = 150;
  const parts = [
    ["energy", SHARES.energy, "#5a6c9a"],
    ["dark", SHARES.dark, "#9b7be0"],
    ["normal", SHARES.normal, "#ffd25a"],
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
export function clDarkWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    zwickyPart(tx),
    piePart(tx),
    guesses(tx, [
      { id: "darkShare", question: L4({ de: "Wie viel Prozent des Universums ist Dunkle Materie?", en: "What percentage of the universe is dark matter?", ja: "宇宙の何パーセントがダークマター？", bg: "Колко процента от вселената е тъмна материя?" }), min: 0, max: 100, real: 27, tight: 0.03, near: 0.1, show: (v) => `${v} %`, realText: L4({ de: "Etwa 27 %, gewöhnliche Materie nur etwa 5 % (NASA).", en: "About 27 %, normal matter only about 5 % (NASA).", ja: "約27 %、ふつうの物質はわずか約5 %です（NASA）。", bg: "Около 27 %, обикновената материя само около 5 % (НАСА)." }) },
      { id: "zwicky", question: L4({ de: "In welchem Jahr bemerkte Zwicky die zu schnellen Galaxien?", en: "In which year did Zwicky notice the too fast galaxies?", ja: "ツビッキーが速すぎる銀河に気づいたのは何年？", bg: "През коя година Цвики забеляза твърде бързите галактики?" }), min: 1850, max: 2025, real: 1933, tight: 0.0003, near: 0.003, show: (v) => String(v), realText: L4({ de: "1933, im Coma-Haufen.", en: "1933, in the Coma Cluster.", ja: "1933年、かみのけ座銀河団で。", bg: "През 1933 г., в купа Косата на Вероника." }) },
    ])
  );
  return root;
}

// ---- 4. gravitational lenses
export function lensImage(w, h, sx, sy, e, size = 9) {
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [bx, by] = sourceOf(x - w / 2, y - h / 2, e);
      const d2 = (bx - sx) ** 2 + (by - sy) ** 2;
      const v = Math.exp(-d2 / (2 * size * size));
      const i = (y * w + x) * 4;
      out[i] = 160 * v;
      out[i + 1] = 200 * v;
      out[i + 2] = 255 * v;
      out[i + 3] = 255;
    }
  return out;
}
function lensPart(tx) {
  const p = part(tx.lensTitle, tx.lensHint);
  const s = slider(-100, 100, 1, 70, tx.move);
  const H = 170;
  const img = document.createElement("canvas");
  img.width = W;
  img.height = H;
  const render = () => {
    const data = new ImageData(lensImage(W, H, Number(s.value), 6, 32), W, H);
    img.getContext("2d").putImageData(data, 0, 0);
  };
  s.addEventListener("input", render);
  render();
  p.append(
    stage(W, H, tx.lensTitle, (ctx) => {
      ctx.drawImage(img, 0, 0, W, H);
      disc(ctx, W / 2, H / 2, 4, "#ffd25a", 10);
    }),
    s,
    el("p", "hint", tx.model)
  );
  return p;
}
const LENS = {
  en: [
    ["A massive galaxy cluster bends the light of galaxies behind it.", true, "Yes: as Einstein's general relativity describes (NASA)."],
    ["A gravitational lens makes the galaxies behind it smaller.", false, "No: their light is distorted and magnified."],
    ["In 2006 Chandra showed at the Bullet Cluster that almost all matter in clusters is dark.", true, "Yes (NASA)."],
  ],
  de: [
    ["Ein massereicher Galaxienhaufen lenkt das Licht von Galaxien dahinter ab.", true, "Ja: wie Einsteins Allgemeine Relativitätstheorie es beschreibt (NASA)."],
    ["Eine Gravitationslinse macht die Galaxien dahinter kleiner.", false, "Nein: Ihr Licht wird verzerrt und vergrößert."],
    ["2006 zeigte Chandra am Bullet-Haufen, dass fast die ganze Materie in Haufen dunkel ist.", true, "Ja (NASA)."],
  ],
  ja: [
    ["質量の大きな銀河団は、後ろにある銀河の光を曲げる。", true, "はい：アインシュタインの一般相対性理論が説明するとおりです（NASA）。"],
    ["重力レンズは後ろの銀河を小さくする。", false, "いいえ：光はゆがみ、拡大されます。"],
    ["2006年、チャンドラは弾丸銀河団で、銀河団の物質のほとんどが見えない物質だと示した。", true, "はい（NASA）。"],
  ],
  bg: [
    ["Масивен галактичен куп огъва светлината на галактиките зад него.", true, "Да: както описва общата теория на относителността на Айнщайн (НАСА)."],
    ["Гравитационната леща прави галактиките зад нея по-малки.", false, "Не: светлината им се изкривява и увеличава."],
    ["През 2006 г. Чандра показа при купа Куршум, че почти цялата материя в куповете е тъмна.", true, "Да (НАСА)."],
  ],
};
export function clLensWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  root.append(lensPart(tx), truthGame((LENS[lang] ?? LENS.en), tx.truth));
  return root;
}

// ---- 5. the cosmic web
function webPart(tx) {
  const p = part(tx.webTitle, tx.webHint);
  let view = "dots";
  const H = 220;
  const rnd = random(17);
  const nodes = Array.from({ length: 16 }, () => [15 + rnd() * (W - 30), 15 + rnd() * (H - 30)]);
  const edges = [];
  nodes.forEach((a, i) => {
    const near = nodes.map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1]), j]).filter(([, j]) => j !== i).sort((u, v) => u[0] - v[0]);
    for (const [, j] of near.slice(0, 2)) if (!edges.some(([u, v]) => (u === j && v === i) || (u === i && v === j))) edges.push([i, j]);
  });
  const dots = [];
  for (const [i, j] of edges)
    for (let k = 0; k < 60; k++) {
      const t = rnd();
      const bend = Math.sin(t * Math.PI) * 12 * (i % 2 ? 1 : -1);
      const [ax, ay] = nodes[i];
      const [bx, by] = nodes[j];
      const len = Math.hypot(bx - ax, by - ay) || 1;
      dots.push([ax + (bx - ax) * t - ((by - ay) / len) * bend + gauss(rnd) * 3, ay + (by - ay) * t + ((bx - ax) / len) * bend + gauss(rnd) * 3]);
    }
  for (const [x, y] of nodes) for (let k = 0; k < 25; k++) dots.push([x + gauss(rnd) * 4, y + gauss(rnd) * 4]);
  const canvas = stage(W, H, tx.webTitle, (ctx) => {
    for (const [x, y] of dots) disc(ctx, x, y, 0.8, "#c8d4ea");
    if (view === "net") {
      ctx.strokeStyle = "rgba(255, 210, 90, 0.55)";
      ctx.lineWidth = 1.5;
      for (const [i, j] of edges) {
        ctx.beginPath();
        ctx.moveTo(nodes[i][0], nodes[i][1]);
        ctx.lineTo(nodes[j][0], nodes[j][1]);
        ctx.stroke();
      }
      ctx.lineWidth = 1;
      for (const [x, y] of nodes) disc(ctx, x, y, 3, "#ffd25a", 5);
    }
  });
  const { row, set } = chips(["dots", "net"], tx.views, { dots: "#c8d4ea", net: "#ffd25a" }, (id) => (view = id));
  set("dots");
  p.append(row, canvas, el("p", "hint", tx.sketch));
  return p;
}
const WEB = {
  en: [
    ["Between the threads of the cosmic web lie empty spaces.", true, "Yes (NASA)."],
    ["Superclusters are usually held to each other by gravity.", false, "No: they are usually not bound to each other."],
    ["Groups of superclusters can form walls or sheets of galaxies.", true, "Yes (NASA)."],
  ],
  de: [
    ["Zwischen den Fäden des kosmischen Netzes liegen leere Räume.", true, "Ja (NASA)."],
    ["Superhaufen sind in der Regel durch Schwerkraft aneinander gebunden.", false, "Nein: In der Regel sind sie nicht aneinander gebunden."],
    ["Gruppen von Superhaufen können Wände oder Flächen aus Galaxien bilden.", true, "Ja (NASA)."],
  ],
  ja: [
    ["宇宙の大規模構造の糸と糸の間には、空っぽの空間がある。", true, "はい（NASA）。"],
    ["超銀河団どうしは、ふつう重力で結びついている。", false, "いいえ：ふつうは互いに結びついていません。"],
    ["超銀河団の集まりは、銀河の壁や膜をつくることがある。", true, "はい（NASA）。"],
  ],
  bg: [
    ["Между нишките на космическата мрежа има празни пространства.", true, "Да (НАСА)."],
    ["Свръхкуповете обикновено са свързани помежду си от гравитацията.", false, "Не: обикновено не са свързани помежду си."],
    ["Групи свръхкупове могат да образуват стени или пластове от галактики.", true, "Да (НАСА)."],
  ],
};
export function clWebWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  root.append(webPart(tx), truthGame((WEB[lang] ?? WEB.en), tx.truth));
  return root;
}
