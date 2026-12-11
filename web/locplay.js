// The learning path "The Local Group", made to play with (the phase "play", see widgetOf in learn.js): five steps with small 2D pictures
// and games. Numbers from the step texts: the Local Group has over 50 galaxies (NASA); Triangulum (M33) about 3 million light years away;
// the Small Magellanic Cloud 200,000 light years; Andromeda (M31) 2.5 million light years (NASA), coming nearer at about 250,000 miles per
// hour, about 400,000 km/h; NASA's forecast of 2012: a head-on collision in about 4 billion years, one galaxy after about 6 billion; the
// study of 2025 (Sawala et al., ESA/Hubble): only a 50:50 chance of a collision in the next 10 billion years. The Milky Way is more than
// 100,000 light years across (NASA, path "The Milky Way"). The pictures of galaxies are sketches. Tests: tests/locplay.test.mjs.

import { guessGame } from "./guess.js";
import { el, button, still, stage, disc, label, part, chips, truthGame } from "./alphaplay.js";
import { LIGHT_YEAR_KM } from "./scaleplay.js";

export const MW_LY = 100000;
export const PLACES = { smc: 200000, m31: 2.5e6, m33: 3e6 };
export const APPROACH_KMH = 400000;
// the distance in a model where the Milky Way is a plate of this many centimetres
export const modelMetres = (ly, plateCm = 30) => ((ly / MW_LY) * plateCm) / 100;
// how long Andromeda would need at today's speed, in billion years (the forecast with gravity is different, see the texts)
export const straightGyr = (ly = PLACES.m31, kmh = APPROACH_KMH) => (ly * LIGHT_YEAR_KM) / kmh / (365.25 * 24) / 1e9;

const TEXT = {
  en: {
    nf: "en",
    truth: { title: "True or false?", yes: "True", no: "False", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
    sketch: "A sketch: not a photograph, the shapes are not to measure.",
    names: { mw: "Milky Way", smc: "Small Magellanic Cloud", m31: "Andromeda", m33: "Triangulum" },
    plateTitle: "The Milky Way as a plate",
    plateHint: "Make the Milky Way a plate 30 cm across. How far away would its neighbours be, at the same scale?",
    plateRow: (name, m) => `${name}: ${m} m`,
    plateNote: "The Milky Way is more than 100,000 light years across: so the distances are at most this far, in this model.",
    smcTitle: "Light from the Small Magellanic Cloud",
    smcCard: (y) => `It is 200,000 light years away; the Milky Way itself is more than 100,000 across. Its light set off ${y} years ago.`,
    lightTitle: "How old is the light?",
    lightHint: "The light we see from each place set off this long ago. Each step of the scale is ten times as long.",
    rows: { sun: "Sun: 8 minutes", proxima: "Proxima Centauri: 4.25 years", centre: "centre of the Milky Way: about 26,000 years", m31: "Andromeda: 2.5 million years" },
    approachTitle: "Andromeda comes nearer",
    approachHint: "Move into the future: the forecast of NASA from 2012, as a sketch.",
    future: (y) => `In ${y} billion years`,
    today: "Today",
    stages: { now: "Today: 2.5 million light years apart", hit: "About 4 billion years: head-on collision (forecast 2012)", one: "About 6 billion years: one galaxy (forecast 2012)", between: "On the way" },
    straight: (y) => `At today's 400,000 km/h, without anything else, the way would take about ${y} billion years (worked out). NASA's forecast says about 4: it takes more into account than today's speed.`,
    coinTitle: "50 to 50",
    coinHint: "The study of 2025: the chance of a collision in the next 10 billion years is 50:50 (ESA/Hubble). That is like a coin. Toss it.",
    toss: "Toss",
    heads: "collision",
    tails: "no collision",
    tossed: (h, t) => `Collision ${h} times, no collision ${t} times.`,
    then: "2012: “a head-on collision in about 4 billion years”",
    now: "2025: “a 50:50 chance in the next 10 billion years”",
  },
  de: {
    nf: "de",
    truth: { title: "Stimmt das?", yes: "Stimmt", no: "Stimmt nicht", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
    sketch: "Eine Skizze: kein Foto, die Formen sind nicht maßgenau.",
    names: { mw: "Milchstraße", smc: "Kleine Magellansche Wolke", m31: "Andromeda", m33: "Dreiecksgalaxie" },
    plateTitle: "Die Milchstraße als Teller",
    plateHint: "Mach die Milchstraße zu einem Teller von 30 cm. Wie weit wären ihre Nachbarn im selben Maßstab entfernt?",
    plateRow: (name, m) => `${name}: ${m} m`,
    plateNote: "Die Milchstraße ist mehr als 100.000 Lichtjahre groß: In diesem Modell sind die Abstände also höchstens so groß.",
    smcTitle: "Licht von der Kleinen Magellanschen Wolke",
    smcCard: (y) => `Sie ist 200.000 Lichtjahre entfernt; die Milchstraße selbst ist mehr als 100.000 groß. Ihr Licht flog vor ${y} Jahren los.`,
    lightTitle: "Wie alt ist das Licht?",
    lightHint: "Das Licht, das wir von jedem Ort sehen, flog vor so langer Zeit los. Jeder Schritt der Skala ist zehnmal so lang.",
    rows: { sun: "Sonne: 8 Minuten", proxima: "Proxima Centauri: 4,25 Jahre", centre: "Zentrum der Milchstraße: etwa 26.000 Jahre", m31: "Andromeda: 2,5 Millionen Jahre" },
    approachTitle: "Andromeda kommt näher",
    approachHint: "Geh in die Zukunft: die Vorhersage der NASA von 2012, als Skizze.",
    future: (y) => `In ${y} Milliarden Jahren`,
    today: "Heute",
    stages: { now: "Heute: 2,5 Millionen Lichtjahre auseinander", hit: "In etwa 4 Milliarden Jahren: Frontalzusammenstoß (Vorhersage 2012)", one: "In etwa 6 Milliarden Jahren: eine Galaxie (Vorhersage 2012)", between: "Unterwegs" },
    straight: (y) => `Mit den heutigen 400.000 km/h, ohne alles andere, bräuchte der Weg etwa ${y} Milliarden Jahre (berechnet). Die Vorhersage der NASA sagt etwa 4: Sie berücksichtigt mehr als nur die heutige Geschwindigkeit.`,
    coinTitle: "50 zu 50",
    coinHint: "Die Studie von 2025: Die Chance auf einen Zusammenstoß in den nächsten 10 Milliarden Jahren liegt bei 50 zu 50 (ESA/Hubble). Das ist wie eine Münze. Wirf sie.",
    toss: "Werfen",
    heads: "Zusammenstoß",
    tails: "kein Zusammenstoß",
    tossed: (h, t) => `${h}-mal Zusammenstoß, ${t}-mal keiner.`,
    then: "2012: „ein Frontalzusammenstoß in etwa vier Milliarden Jahren“",
    now: "2025: „eine Chance von 50 zu 50 in den nächsten 10 Milliarden Jahren“",
  },
  ja: {
    nf: "ja",
    truth: { title: "正しい？まちがい？", yes: "正しい", no: "まちがい", right: "正解！", wrong: "不正解。", next: "次へ", done: (n, all) => `${all}問中${n}問正解。`, again: "最初から" },
    guess: { title: "まず予想して、それから確かめよう", ask: "予想する", next: "次の質問", again: "もう一度予想する", verdict: { tight: "ほぼぴったり！", near: "おしい。", far: "大きく外れ。" }, score: (n, all) => `${all}問中${n}問で近い答えでした。` },
    sketch: "スケッチです。写真ではなく、形も正確な縮尺ではありません。",
    names: { mw: "天の川銀河", smc: "小マゼラン雲", m31: "アンドロメダ", m33: "さんかく座銀河" },
    plateTitle: "お皿の大きさの天の川銀河",
    plateHint: "天の川銀河を直径30 cmのお皿にしよう。同じ縮尺で、となりの銀河はどれくらい遠くなる？",
    plateRow: (name, m) => `${name}：${m} m`,
    plateNote: "天の川銀河の直径は10万光年以上です。だからこのモデルでは、距離はせいぜいこのくらいです。",
    smcTitle: "小マゼラン雲からの光",
    smcCard: (y) => `20万光年先にあります。天の川銀河そのものの直径は10万光年以上です。その光は${y}年前に出発しました。`,
    lightTitle: "その光はどれくらい古い？",
    lightHint: "それぞれの場所から見える光は、これだけ前に出発しました。目盛りが1つ進むごとに10倍長くなります。",
    rows: { sun: "太陽：8分", proxima: "プロキシマ・ケンタウリ：4.25年", centre: "天の川銀河の中心：約26,000年", m31: "アンドロメダ：250万年" },
    approachTitle: "アンドロメダが近づいてくる",
    approachHint: "未来へ進もう。2012年のNASAの予測をスケッチにしました。",
    future: (y) => `${y}十億年後`,
    today: "今",
    stages: { now: "今：250万光年離れている", hit: "約40億年後：正面衝突（2012年の予測）", one: "約60億年後：1つの銀河に（2012年の予測）", between: "移動中" },
    straight: (y) => `今の時速40万kmで、ほかに何もなければ、その道のりには約${y}十億年かかります（計算値）。NASAの予測は約40億年です。今の速さ以外のことも考えに入れているからです。`,
    coinTitle: "50対50",
    coinHint: "2025年の研究：今後100億年で衝突する確率は50対50です（ESA/ハッブル）。コインと同じです。投げてみよう。",
    toss: "投げる",
    heads: "衝突",
    tails: "衝突なし",
    tossed: (h, t) => `衝突${h}回、衝突なし${t}回。`,
    then: "2012年：「約40億年後に正面衝突」",
    now: "2025年：「今後100億年で50対50の確率」",
  },
  bg: {
    nf: "bg",
    truth: { title: "Вярно или невярно?", yes: "Вярно", no: "Невярно", right: "Правилно!", wrong: "Не е правилно.", next: "Напред", done: (n, all) => `${n} от ${all} правилни.`, again: "Отначало" },
    guess: { title: "Първо познай, после разбери", ask: "Познай", next: "Следващ въпрос", again: "Познай отново", verdict: { tight: "Почти точно!", near: "Близо.", far: "Далеч." }, score: (n, all) => `Беше близо при ${n} от ${all}.` },
    sketch: "Скица: не е снимка, формите не са в мащаб.",
    names: { mw: "Млечният път", smc: "Малкият Магеланов облак", m31: "Андромеда", m33: "Триъгълник" },
    plateTitle: "Млечният път като чиния",
    plateHint: "Направи Млечния път чиния с диаметър 30 cm. Колко далеч биха били съседите му в същия мащаб?",
    plateRow: (name, m) => `${name}: ${m} m`,
    plateNote: "Млечният път е над 100 000 светлинни години в диаметър: затова в този модел разстоянията са най-много толкова.",
    smcTitle: "Светлина от Малкия Магеланов облак",
    smcCard: (y) => `Той е на 200 000 светлинни години; самият Млечен път е над 100 000 в диаметър. Светлината му е тръгнала преди ${y} години.`,
    lightTitle: "Колко стара е светлината?",
    lightHint: "Светлината, която виждаме от всяко място, е тръгнала толкова отдавна. Всяка стъпка на скалата е десет пъти по-дълга.",
    rows: { sun: "Слънцето: 8 минути", proxima: "Проксима Кентавър: 4,25 години", centre: "центърът на Млечния път: около 26 000 години", m31: "Андромеда: 2,5 милиона години" },
    approachTitle: "Андромеда се приближава",
    approachHint: "Придвижи се в бъдещето: прогнозата на НАСА от 2012 г., като скица.",
    future: (y) => `След ${y} милиарда години`,
    today: "Днес",
    stages: { now: "Днес: на 2,5 милиона светлинни години една от друга", hit: "След около 4 милиарда години: челен сблъсък (прогноза 2012 г.)", one: "След около 6 милиарда години: една галактика (прогноза 2012 г.)", between: "По пътя" },
    straight: (y) => `При днешните 400 000 km/h, без нищо друго, пътят би отнел около ${y} милиарда години (изчислено). Прогнозата на НАСА казва около 4: тя отчита повече от днешната скорост.`,
    coinTitle: "50 на 50",
    coinHint: "Изследването от 2025 г.: шансът за сблъсък в следващите 10 милиарда години е 50:50 (ЕКА/Хъбъл). Това е като монета. Хвърли я.",
    toss: "Хвърли",
    heads: "сблъсък",
    tails: "без сблъсък",
    tossed: (h, t) => `Сблъсък ${h} пъти, без сблъсък ${t} пъти.`,
    then: "2012 г.: „челен сблъсък след около 4 милиарда години“",
    now: "2025 г.: „шанс 50:50 в следващите 10 милиарда години“",
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en;
const isDe = (lang) => lang === "de";
const num = (tx, v, d = 0) => v.toLocaleString(tx.nf, { maximumFractionDigits: d });
const W = 320;
const guesses = (tx, items) => guessGame({ text: tx.guess, items });
const lyText = (tx, v) => (isDe(tx.nf) ? `${num(tx, v)} Lichtjahre` : `${num(tx, v)} light years`);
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
// a small sketch of a spiral galaxy
export function galaxy(ctx, x, y, r, tilt, colour, turn = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, tilt);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, "rgba(255, 235, 190, 0.9)");
  g.addColorStop(0.35, colour);
  g.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(1, r / 10);
  for (const a0 of [turn, turn + Math.PI]) {
    ctx.beginPath();
    for (let t = 0; t <= 1; t += 0.05) {
      const rr = r * (0.2 + 0.75 * t);
      const a = a0 + t * 3;
      if (t === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.lineWidth = 1;
}

// ---- 1. the Local Group
function platePart(tx) {
  const p = part(tx.plateTitle, tx.plateHint);
  const H = 120;
  const far = modelMetres(PLACES.m33);
  p.append(
    stage(W, H, tx.plateTitle, (ctx) => {
      const x0 = 20;
      const x1 = W - 20;
      const xOf = (m) => x0 + (m / far) * (x1 - x0);
      ctx.strokeStyle = "rgba(138, 162, 200, 0.4)";
      ctx.beginPath();
      ctx.moveTo(x0, 60);
      ctx.lineTo(x1, 60);
      ctx.stroke();
      galaxy(ctx, x0, 60, 6, 1, "rgba(159, 208, 255, 0.8)");
      for (const [id, colour] of [["smc", "#c8d4ea"], ["m31", "#ffd25a"], ["m33", "#9fd0ff"]]) {
        const x = xOf(modelMetres(PLACES[id]));
        disc(ctx, x, 60, 3, colour, 4);
        label(ctx, `${num(tx, modelMetres(PLACES[id]), 1)} m`, x, id === "m33" ? 84 : 44, "center", colour);
      }
    }),
    ...Object.keys(PLACES).map((id) => el("p", "", tx.plateRow(tx.names[id], num(tx, modelMetres(PLACES[id]), 1)))),
    el("p", "hint", tx.plateNote)
  );
  return p;
}
const GROUP = {
  en: [
    ["The Milky Way belongs to a group of over 50 galaxies.", true, "Yes: the Local Group (NASA)."],
    ["The Milky Way is the biggest galaxy of the Local Group.", false, "No: Andromeda is the biggest."],
    ["Sharp-eyed observers can see the Triangulum Galaxy without a telescope.", true, "Yes: one of the farthest objects they can see (NASA), about 3 million light years away."],
  ],
  de: [
    ["Die Milchstraße gehört zu einer Gruppe von über 50 Galaxien.", true, "Ja: der Lokalen Gruppe (NASA)."],
    ["Die Milchstraße ist die größte Galaxie der Lokalen Gruppe.", false, "Nein: Andromeda ist die größte."],
    ["Scharfäugige Beobachter können die Dreiecksgalaxie ohne Teleskop sehen.", true, "Ja: eines der fernsten Objekte, die sie sehen können (NASA), etwa 3 Millionen Lichtjahre entfernt."],
  ],
  ja: [
    ["天の川銀河は50を超える銀河の集団に属している。", true, "はい：局所銀河群です（NASA）。"],
    ["天の川銀河は局所銀河群で最も大きな銀河だ。", false, "いいえ：最も大きいのはアンドロメダです。"],
    ["目のいい人は、望遠鏡なしでさんかく座銀河を見られる。", true, "はい：肉眼で見える最も遠い天体の1つで（NASA）、約300万光年先にあります。"],
  ],
  bg: [
    ["Млечният път принадлежи към група от над 50 галактики.", true, "Да: Местната група (НАСА)."],
    ["Млечният път е най-голямата галактика в Местната група.", false, "Не: най-голямата е Андромеда."],
    ["Хора с остро зрение могат да видят галактиката Триъгълник без телескоп.", true, "Да: един от най-далечните обекти, които могат да видят (НАСА), на около 3 милиона светлинни години."],
  ],
};
export function locGroupWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    platePart(tx),
    truthGame((GROUP[lang] ?? GROUP.en), tx.truth),
    guesses(tx, [
      { id: "group50", question: L4({ de: "Aus wie vielen Galaxien besteht die Lokale Gruppe mindestens?", en: "At least how many galaxies make up the Local Group?", ja: "局所銀河群は少なくともいくつの銀河でできている？", bg: "Поне колко галактики съставят Местната група?" }), min: 2, max: 1000, log: true, real: 50, tight: 0.08, near: 0.3, show: (v) => num(tx, v), realText: L4({ de: "Über 50 (NASA).", en: "Over 50 (NASA).", ja: "50以上（NASA）。", bg: "Над 50 (НАСА)." }) },
    ])
  );
  return root;
}

// ---- 2. the Magellanic Clouds
function smcPart(tx) {
  const p = part(tx.smcTitle);
  const H = 120;
  p.append(
    stage(W, H, tx.smcTitle, (ctx) => {
      // the Milky Way (100,000 light years) and the cloud at 200,000, at the same scale
      const k = (W - 60) / 250000;
      const cx = 30 + 50000 * k;
      galaxy(ctx, cx, 60, 50000 * k, 0.35, "rgba(159, 208, 255, 0.7)");
      disc(ctx, cx + PLACES.smc * k, 60, 4, "#c8d4ea", 6);
      ctx.strokeStyle = "rgba(255, 210, 90, 0.5)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, 90);
      ctx.lineTo(cx + PLACES.smc * k, 90);
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, lyText(tx, PLACES.smc), cx + (PLACES.smc * k) / 2, 106, "center", "#ffd25a");
    }),
    el("strong", "", tx.smcCard(num(tx, PLACES.smc))),
    el("p", "hint", tx.sketch)
  );
  return p;
}
export function locMagellanWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    smcPart(tx),
    guesses(tx, [
      { id: "smc", question: L4({ de: "Wie viele Lichtjahre ist die Kleine Magellansche Wolke entfernt?", en: "How many light years away is the Small Magellanic Cloud?", ja: "小マゼラン雲までは何光年？", bg: "На колко светлинни години е Малкият Магеланов облак?" }), min: 1000, max: 100000000, log: true, real: 200000, tight: 0.08, near: 0.3, show: (v) => lyText(tx, v), realText: L4({ de: "200.000 Lichtjahre, im Sternbild Tukan.", en: "200,000 light years, in the constellation Tucana.", ja: "20万光年、きょしちょう座の方向です。", bg: "200 000 светлинни години, в съзвездието Тукан." }) },
    ])
  );
  return root;
}

// ---- 3. the Andromeda Galaxy
function lightPart(tx) {
  const p = part(tx.lightTitle, tx.lightHint);
  // light times in years
  const rows = [
    ["sun", 500 / (365.25 * 86400), "#ffd25a"],
    ["proxima", 4.25, "#ff7a4a"],
    ["centre", 26000, "#c8d4ea"],
    ["m31", 2.5e6, "#9fd0ff"],
  ];
  const H = 140;
  p.append(
    stage(W, H, tx.lightTitle, (ctx) => {
      const lo = -6;
      const hi = 7;
      const xOf = (y) => 10 + ((Math.log10(y) - lo) / (hi - lo)) * (W - 20);
      rows.forEach(([id, y, c], i) => {
        ctx.fillStyle = c;
        ctx.fillRect(10, 10 + i * 32, xOf(y) - 10, 12);
        label(ctx, tx.rows[id], 12, 36 + i * 32, "left", "#c8d4ea");
      });
    })
  );
  return p;
}
export function locAndromedaWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    lightPart(tx),
    guesses(tx, [
      { id: "m31", question: L4({ de: "Wie viele Millionen Lichtjahre ist die Andromedagalaxie entfernt?", en: "How many million light years away is the Andromeda Galaxy?", ja: "アンドロメダ銀河までは何百万光年？", bg: "На колко милиона светлинни години е галактиката Андромеда?" }), min: 0.01, max: 1000, log: true, step: 0.01, real: 2.5, tight: 0.05, near: 0.25, show: (v) => (L4({ de: `${num(tx, v, 2)} Millionen`, en: `${num(tx, v, 2)} million`, ja: `${num(tx, v * 100)}万`, bg: `${num(tx, v, 2)} милиона` })), realText: L4({ de: "2,5 Millionen Lichtjahre (NASA), und doch mit bloßem Auge zu sehen.", en: "2.5 million light years (NASA), and still visible to the naked eye.", ja: "250万光年（NASA）。それでも肉眼で見えます。", bg: "2,5 милиона светлинни години (НАСА), и все пак се вижда с просто око." }) },
    ])
  );
  return root;
}

// ---- 4. Andromeda comes nearer
function approachPart(tx) {
  const p = part(tx.approachTitle, tx.approachHint);
  const s = slider(0, 7, 0.1, 0, tx.approachTitle);
  const at = el("p", "sun-count");
  const stageText = el("strong", "");
  const H = 180;
  const canvas = stage(W, H, tx.approachTitle, (ctx, t) => {
    const y = Number(s.value);
    const cy = H / 2;
    const turn = still() ? 0 : t * 0.2;
    if (y < 4) {
      const gap = 230 * (1 - y / 4);
      galaxy(ctx, W / 2 - gap / 2, cy, 34, 0.45, "rgba(159, 208, 255, 0.7)", turn);
      galaxy(ctx, W / 2 + gap / 2, cy, 44, 0.6, "rgba(255, 210, 90, 0.6)", -turn);
    } else if (y < 6) {
      const k = (y - 4) / 2;
      galaxy(ctx, W / 2 - 20 * (1 - k), cy - 6 * (1 - k), 36, 0.5 + 0.3 * k, "rgba(159, 208, 255, 0.6)", turn);
      galaxy(ctx, W / 2 + 20 * (1 - k), cy + 6 * (1 - k), 42, 0.6 + 0.2 * k, "rgba(255, 210, 90, 0.5)", -turn * 1.3);
    } else {
      // one galaxy
      const g = ctx.createRadialGradient(W / 2, cy, 0, W / 2, cy, 60);
      g.addColorStop(0, "rgba(255, 240, 210, 0.95)");
      g.addColorStop(0.5, "rgba(230, 200, 160, 0.35)");
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.save();
      ctx.translate(W / 2, cy);
      ctx.scale(1, 0.75);
      ctx.beginPath();
      ctx.arc(0, 0, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });
  const update = () => {
    const y = Number(s.value);
    at.textContent = y === 0 ? tx.today : tx.future(num(tx, y, 1));
    stageText.textContent = y === 0 ? tx.stages.now : y >= 6 ? tx.stages.one : y >= 4 ? tx.stages.hit : tx.stages.between;
  };
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, at, stageText, el("p", "", tx.straight(num(tx, straightGyr(), 1))), el("p", "hint", tx.sketch));
  return p;
}
export function locApproachWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    approachPart(tx),
    guesses(tx, [
      { id: "m31speed", question: L4({ de: "Mit wie vielen km/h kommt Andromeda näher?", en: "At how many km/h is Andromeda coming nearer?", ja: "アンドロメダは時速何kmで近づいている？", bg: "С колко km/h се приближава Андромеда?" }), min: 100, max: 100000000, log: true, real: 400000, tight: 0.08, near: 0.3, show: (v) => `${num(tx, v)} km/h`, realText: L4({ de: "Etwa 400.000 km/h, rund 250.000 Meilen pro Stunde (NASA).", en: "About 400,000 km/h, about 250,000 miles per hour (NASA).", ja: "時速約40万km、時速約25万マイルです（NASA）。", bg: "Около 400 000 km/h, около 250 000 мили в час (НАСА)." }) },
      { id: "m31hit", question: L4({ de: "In wie vielen Milliarden Jahren sagte die NASA 2012 den Zusammenstoß voraus?", en: "In how many billion years did NASA forecast the collision in 2012?", ja: "2012年、NASAは何十億年後に衝突すると予測した？", bg: "След колко милиарда години НАСА прогнозира сблъсъка през 2012 г.?" }), min: 0.1, max: 100, log: true, step: 0.1, real: 4, tight: 0.05, near: 0.25, show: (v) => (L4({ de: `${num(tx, v, 1)} Milliarden`, en: `${num(tx, v, 1)} billion`, ja: `${num(tx, v * 10, 0)}億`, bg: `${num(tx, v, 1)} милиарда` })), realText: L4({ de: "In etwa vier Milliarden Jahren.", en: "In about four billion years.", ja: "約40億年後。", bg: "След около четири милиарда години." }) },
    ])
  );
  return root;
}

// ---- 5. how sure is the future?
function coinPart(tx) {
  const p = part(tx.coinTitle, tx.coinHint);
  let h = 0;
  let t = 0;
  let last = null;
  let flip = -1;
  let clock = 0;
  const out = el("p", "sun-count");
  const H = 120;
  const canvas = stage(W, H, tx.coinTitle, (ctx, now) => {
    clock = now;
    if (flip >= 0 && now - flip > 0.6) flip = -1;
    const spin = flip >= 0 ? Math.abs(Math.cos((now - flip) * 20)) : 1;
    ctx.save();
    ctx.translate(W / 2, 54);
    ctx.scale(spin, 1);
    disc(ctx, 0, 0, 34, last === "h" ? "#ff9a4a" : last === "t" ? "#9fd0ff" : "#c8d4ea", 6);
    ctx.restore();
    if (flip < 0 && last) label(ctx, last === "h" ? tx.heads : tx.tails, W / 2, 108, "center", "#ffffff");
  });
  const show = () => (out.textContent = tx.tossed(h, t));
  show();
  p.append(
    canvas,
    button("uni-primary", tx.toss, () => {
      last = Math.random() < 0.5 ? "h" : "t";
      if (last === "h") h++;
      else t++;
      flip = clock;
      show();
    }),
    out,
    el("p", "", tx.then),
    el("strong", "", tx.now)
  );
  return p;
}
const SCIENCE = {
  en: [
    ["A forecast in science holds as long as the data support it.", true, "Yes: with better measurements the collision of 2012 became a possibility."],
    ["The study of 2025 used data from Hubble and Gaia.", true, "Yes (ESA/Hubble)."],
    ["If a forecast changes, science has failed.", false, "No: changing a forecast with better data is how science works."],
  ],
  de: [
    ["Eine Vorhersage der Wissenschaft gilt, solange die Daten sie tragen.", true, "Ja: Mit besseren Messungen wurde aus dem Zusammenstoß von 2012 eine Möglichkeit."],
    ["Die Studie von 2025 nutzte Daten von Hubble und Gaia.", true, "Ja (ESA/Hubble)."],
    ["Ändert sich eine Vorhersage, hat die Wissenschaft versagt.", false, "Nein: Eine Vorhersage mit besseren Daten zu ändern ist genau, wie Wissenschaft arbeitet."],
  ],
  ja: [
    ["科学の予測は、データが支えるかぎり成り立つ。", true, "はい：よりよい測定によって、2012年の衝突は「ありうること」になりました。"],
    ["2025年の研究はハッブルとガイアのデータを使った。", true, "はい（ESA/ハッブル）。"],
    ["予測が変わったら、科学は失敗したということだ。", false, "いいえ：よりよいデータで予測を変えることこそ、科学のやり方です。"],
  ],
  bg: [
    ["Прогнозата в науката важи, докато данните я подкрепят.", true, "Да: с по-добри измервания сблъсъкът от 2012 г. стана възможност."],
    ["Изследването от 2025 г. използва данни от Хъбъл и Гая.", true, "Да (ЕКА/Хъбъл)."],
    ["Ако една прогноза се промени, науката се е провалила.", false, "Не: да промениш прогноза с по-добри данни е начинът, по който работи науката."],
  ],
};
export function locFutureWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  root.append(coinPart(tx), truthGame((SCIENCE[lang] ?? SCIENCE.en), tx.truth));
  return root;
}
