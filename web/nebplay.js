// The learning path "Nebulae", made to play with (the phase "play", see widgetOf in learn.js): five steps with small 2D pictures and games.
// Numbers from the step texts: Orion Nebula about 1,500 light years (NASA); Eagle Nebula 7,000 (NASA) or 6,500 (ESA), both are given;
// Horsehead about 1,300 (ESA/Hubble); Ring Nebula about 2,000 (NASA); Crab Nebula 6,500 (NASA), its supernova seen in 1054; Webb's image
// of the Pillars on 19 October 2022. The moving pictures are sketches of the idea, not photographs and not to scale; the texts say so.
// Tests: tests/nebplay.test.mjs.

import { guessGame } from "./guess.js";
import { el, button, still, stage, disc, label, part, chips, truthGame } from "./alphaplay.js";

export const NEBULAE = [
  { id: "horse", ly: [1300], kind: "dark" },
  { id: "orion", ly: [1500], kind: "birth" },
  { id: "ring", ly: [2000], kind: "end" },
  { id: "crab", ly: [6500], kind: "end" },
  { id: "eagle", ly: [6500, 7000], kind: "birth" },
];
export const CRAB_SEEN = 1054;
// the year the light set off that reaches us in a given year (negative: before Christ, with no year 0)
export const lightLeft = (year, ly) => year - ly;
export const yearText = (y, bc) => (y > 0 ? String(y) : bc(1 - y));

const TEXT = {
  en: {
    nf: "en",
    truth: { title: "True or false?", yes: "True", no: "False", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    kindTruth: { title: "Birth or end of a star?", yes: "Birth", no: "End", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
    sketch: "A sketch of the idea: not a photograph, not to scale.",
    names: { horse: "Horsehead", orion: "Orion Nebula", ring: "Ring Nebula", crab: "Crab Nebula", eagle: "Eagle Nebula" },
    distTitle: "How far are the nebulae?",
    distHint: "The five nebulae of this path, in light years. For the Eagle Nebula NASA and ESA give different numbers: both are shown.",
    ly: (a) => `${a} light years`,
    timeTitle: "When did their light set off?",
    timeHint: (y) => `The light we see in ${y} set off long ago: the further the nebula, the older the light.`,
    bc: (y) => `${y} BC`,
    darkTitle: "A cloud in front of the stars",
    darkHint: "Make the dust thicker: the stars behind the cloud disappear, and the dark shape of the cloud appears.",
    dust: "dust",
    hidden: (n, all) => `${n} of ${all} stars behind the cloud are hidden`,
    shellTitle: "A star throws off its layers",
    shellHint: "A star like the Sun at its end: its outer layers drift away and form a growing cloud, a planetary nebula. In the middle the core is left: a white dwarf.",
    again: "Once more",
    crabTitle: "When did the Crab star really explode?",
    crabHint: "Chinese astronomers saw the “guest star” in 1054. But its light had been on its way for 6,500 years.",
    crabCard: (y) => `So the star exploded around ${y}; in 1054 its light reached the Earth (worked out from 1054 minus 6,500 years).`,
    crabNow: (n) => `Since 1054 the nebula has been growing for ${n} years, as we see it.`,
    seen: "seen",
    exploded: "exploded",
  },
  de: {
    nf: "de",
    truth: { title: "Stimmt das?", yes: "Stimmt", no: "Stimmt nicht", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    kindTruth: { title: "Geburt oder Ende eines Sterns?", yes: "Geburt", no: "Ende", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
    sketch: "Eine Skizze der Idee: kein Foto, nicht maßstäblich.",
    names: { horse: "Pferdekopfnebel", orion: "Orionnebel", ring: "Ringnebel", crab: "Krebsnebel", eagle: "Adlernebel" },
    distTitle: "Wie weit sind die Nebel entfernt?",
    distHint: "Die fünf Nebel dieses Pfads, in Lichtjahren. Für den Adlernebel nennen NASA und ESA verschiedene Zahlen: Beide sind gezeigt.",
    ly: (a) => `${a} Lichtjahre`,
    timeTitle: "Wann flog ihr Licht los?",
    timeHint: (y) => `Das Licht, das wir ${y} sehen, flog vor langer Zeit los: Je weiter der Nebel, desto älter das Licht.`,
    bc: (y) => `${y} v. Chr.`,
    darkTitle: "Eine Wolke vor den Sternen",
    darkHint: "Mach den Staub dichter: Die Sterne hinter der Wolke verschwinden, und die dunkle Form der Wolke erscheint.",
    dust: "Staub",
    hidden: (n, all) => `${n} von ${all} Sternen hinter der Wolke sind verdeckt`,
    shellTitle: "Ein Stern stößt seine Hülle ab",
    shellHint: "Ein Stern wie die Sonne an seinem Ende: Seine äußeren Schichten treiben davon und bilden eine wachsende Wolke, einen planetarischen Nebel. In der Mitte bleibt der Kern: ein Weißer Zwerg.",
    again: "Noch einmal",
    crabTitle: "Wann explodierte der Krebs-Stern wirklich?",
    crabHint: "Chinesische Astronomen sahen den „Gaststern“ 1054. Aber sein Licht war schon 6.500 Jahre unterwegs.",
    crabCard: (y) => `Der Stern explodierte also um ${y}; 1054 erreichte sein Licht die Erde (berechnet: 1054 minus 6.500 Jahre).`,
    crabNow: (n) => `Seit 1054 wächst der Nebel für uns schon ${n} Jahre.`,
    seen: "gesehen",
    exploded: "explodiert",
  },
  ja: {
    nf: "ja",
    truth: { title: "正しい？まちがい？", yes: "正しい", no: "まちがい", right: "正解！", wrong: "不正解。", next: "次へ", done: (n, all) => `${all}問中${n}問正解。`, again: "最初から" },
    kindTruth: { title: "恒星の誕生？それとも最期？", yes: "誕生", no: "最期", right: "正解！", wrong: "不正解。", next: "次へ", done: (n, all) => `${all}問中${n}問正解。`, again: "最初から" },
    guess: { title: "まず予想して、それから確かめよう", ask: "予想する", next: "次の質問", again: "もう一度予想する", verdict: { tight: "ほぼぴったり！", near: "おしい。", far: "大きく外れ。" }, score: (n, all) => `${all}問中${n}問で近い答えでした。` },
    sketch: "考え方のスケッチです。写真ではなく、縮尺どおりでもありません。",
    names: { horse: "馬頭星雲", orion: "オリオン大星雲", ring: "環状星雲", crab: "かに星雲", eagle: "わし星雲" },
    distTitle: "星雲はどれくらい遠い？",
    distHint: "このコースの5つの星雲を光年で。わし星雲はNASAとESAで数字が違うので、両方を示しています。",
    ly: (a) => `${a}光年`,
    timeTitle: "その光はいつ出発した？",
    timeHint: (y) => `${y}年に私たちが見る光は、ずっと昔に出発しました。星雲が遠いほど、光は古いのです。`,
    bc: (y) => `紀元前${y}年`,
    darkTitle: "星の前にある雲",
    darkHint: "ちりを濃くしてみよう。雲の後ろの星が消え、雲の暗い形が現れます。",
    dust: "ちり",
    hidden: (n, all) => `雲の後ろの星${all}個中${n}個が隠れています`,
    shellTitle: "恒星が外側の層を脱ぎ捨てる",
    shellHint: "最期をむかえた太陽のような恒星：外側の層が流れ去り、広がる雲、惑星状星雲になります。まん中には中心核が残ります。白色矮星です。",
    again: "もう一度",
    crabTitle: "かに星雲の星が本当に爆発したのはいつ？",
    crabHint: "中国の天文学者は1054年に「客星」を見ました。でもその光は6,500年も旅をしてきたのです。",
    crabCard: (y) => `つまり星が爆発したのは${y}ごろで、1054年にその光が地球に届きました（1054年から6,500年を引いて計算）。`,
    crabNow: (n) => `私たちの見るとおり、星雲は1054年から${n}年広がり続けています。`,
    seen: "見えた",
    exploded: "爆発した",
  },
  bg: {
    nf: "bg",
    truth: { title: "Вярно или невярно?", yes: "Вярно", no: "Невярно", right: "Правилно!", wrong: "Не е правилно.", next: "Напред", done: (n, all) => `${n} от ${all} правилни.`, again: "Отначало" },
    kindTruth: { title: "Раждане или край на звезда?", yes: "Раждане", no: "Край", right: "Правилно!", wrong: "Не е правилно.", next: "Напред", done: (n, all) => `${n} от ${all} правилни.`, again: "Отначало" },
    guess: { title: "Първо познай, после разбери", ask: "Познай", next: "Следващ въпрос", again: "Познай отново", verdict: { tight: "Почти точно!", near: "Близо.", far: "Далеч." }, score: (n, all) => `Беше близо при ${n} от ${all}.` },
    sketch: "Скица на идеята: не е снимка и не е в мащаб.",
    names: { horse: "Конска глава", orion: "Мъглявината Орион", ring: "Мъглявината Пръстен", crab: "Мъглявината Рак", eagle: "Мъглявината Орел" },
    distTitle: "Колко далеч са мъглявините?",
    distHint: "Петте мъглявини от този път, в светлинни години. За мъглявината Орел НАСА и ЕКА дават различни числа: показани са и двете.",
    ly: (a) => `${a} светлинни години`,
    timeTitle: "Кога е тръгнала светлината им?",
    timeHint: (y) => `Светлината, която виждаме през ${y} г., е тръгнала отдавна: колкото по-далеч е мъглявината, толкова по-стара е светлината.`,
    bc: (y) => `${y} г. пр.н.е.`,
    darkTitle: "Облак пред звездите",
    darkHint: "Направи праха по-гъст: звездите зад облака изчезват и се появява тъмната форма на облака.",
    dust: "прах",
    hidden: (n, all) => `${n} от ${all} звезди зад облака са скрити`,
    shellTitle: "Звезда изхвърля слоевете си",
    shellHint: "Звезда като Слънцето в края си: външните ѝ слоеве се отдалечават и образуват растящ облак, планетарна мъглявина. В средата остава ядрото: бяло джудже.",
    again: "Още веднъж",
    crabTitle: "Кога наистина е избухнала звездата на Рак?",
    crabHint: "Китайските астрономи видяха „звездата гостенка“ през 1054 г. Но светлината ѝ е пътувала 6500 години.",
    crabCard: (y) => `Значи звездата е избухнала около ${y}; през 1054 г. светлината ѝ е стигнала Земята (изчислено от 1054 минус 6500 години).`,
    crabNow: (n) => `От 1054 г. мъглявината расте вече ${n} години, както я виждаме.`,
    seen: "видяна",
    exploded: "избухнала",
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en;
const isDe = (lang) => lang === "de";
const num = (tx, v, d = 0) => v.toLocaleString(tx.nf, { maximumFractionDigits: d });
const W = 320;
const guesses = (tx, items) => guessGame({ text: tx.guess, items });
const lyText = (tx, n) => tx.ly(n.ly.map((v) => num(tx, v)).join({ de: " oder ", ja: "または", bg: " или " }[tx.nf] ?? " or "));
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

// ---- 1. what is a nebula?
function distPart(tx) {
  const p = part(tx.distTitle, tx.distHint);
  const max = 7000;
  const list = el("div", "exo-bars");
  for (const n of NEBULAE) {
    const row = el("div", "exo-bar");
    const bar = el("span", "exo-bar-fill");
    bar.style.width = `${(Math.max(...n.ly) / max) * 100}%`;
    bar.style.background = n.kind === "end" ? "#ff9a4a" : n.kind === "dark" ? "#8a7a6a" : "#9fd0ff";
    row.append(el("span", "exo-bar-name", tx.names[n.id]), bar, el("span", "exo-bar-n", n.ly.map((v) => num(tx, v)).join("/")));
    list.append(row);
  }
  p.append(list);
  return p;
}
const KIND = {
  en: [
    ["The Orion Nebula", true, "Birth: a region where new stars form (NASA)."],
    ["The Crab Nebula", false, "End: the remains of a supernova (NASA)."],
    ["The Pillars of Creation in the Eagle Nebula", true, "Birth: towers of gas and dust in which new stars form."],
    ["The Ring Nebula", false, "End: the layers thrown off by a dying star like the Sun (NASA)."],
  ],
  de: [
    ["Der Orionnebel", true, "Geburt: ein Gebiet, in dem neue Sterne entstehen (NASA)."],
    ["Der Krebsnebel", false, "Ende: der Überrest einer Supernova (NASA)."],
    ["Die Säulen der Schöpfung im Adlernebel", true, "Geburt: Türme aus Gas und Staub, in denen neue Sterne entstehen."],
    ["Der Ringnebel", false, "Ende: die abgestoßenen Schichten eines sterbenden Sterns wie der Sonne (NASA)."],
  ],
  ja: [
    ["オリオン大星雲", true, "誕生：新しい恒星ができる領域です（NASA）。"],
    ["かに星雲", false, "最期：超新星の残骸です（NASA）。"],
    ["わし星雲の創造の柱", true, "誕生：新しい恒星ができるガスとちりの塔です。"],
    ["環状星雲", false, "最期：太陽のような恒星が死ぬときに脱ぎ捨てた層です（NASA）。"],
  ],
  bg: [
    ["Мъглявината Орион", true, "Раждане: област, в която се образуват нови звезди (НАСА)."],
    ["Мъглявината Рак", false, "Край: останките от свръхнова (НАСА)."],
    ["Стълбовете на сътворението в мъглявината Орел", true, "Раждане: кули от газ и прах, в които се образуват нови звезди."],
    ["Мъглявината Пръстен", false, "Край: слоевете, изхвърлени от умираща звезда като Слънцето (НАСА)."],
  ],
};
export function nebWhatWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    truthGame((KIND[lang] ?? KIND.en), tx.kindTruth),
    distPart(tx),
    guesses(tx, [
      { id: "orion1500", question: L4({ de: "Wie viele Lichtjahre ist der Orionnebel entfernt?", en: "How many light years away is the Orion Nebula?", ja: "オリオン大星雲までは何光年？", bg: "На колко светлинни години е мъглявината Орион?" }), min: 10, max: 100000, log: true, real: 1500, tight: 0.08, near: 0.3, show: (v) => tx.ly(num(tx, v)), realText: L4({ de: "Etwa 1.500 Lichtjahre (NASA).", en: "About 1,500 light years (NASA).", ja: "約1,500光年（NASA）。", bg: "Около 1500 светлинни години (НАСА)." }) },
    ])
  );
  return root;
}

// ---- 2. the Pillars of Creation
function timePart(tx) {
  const year = new Date().getFullYear();
  const p = part(tx.timeTitle, tx.timeHint(year));
  const H = 40 + NEBULAE.length * 30;
  p.append(
    stage(W, H, tx.timeTitle, (ctx) => {
      const x0 = 14;
      const x1 = W - 14;
      const xOf = (y) => x1 - ((year - y) / 7200) * (x1 - x0);
      ctx.strokeStyle = "rgba(138, 162, 200, 0.45)";
      ctx.beginPath();
      ctx.moveTo(x0, H - 22);
      ctx.lineTo(x1, H - 22);
      ctx.stroke();
      label(ctx, String(year), x1, H - 6, "right", "#8aa2c8");
      label(ctx, yearText(year - 7000, tx.bc), x0, H - 6, "left", "#8aa2c8");
      NEBULAE.forEach((n, i) => {
        const y = 18 + i * 30;
        for (const ly of n.ly) disc(ctx, xOf(lightLeft(year, ly)), y, 4, n.kind === "end" ? "#ff9a4a" : n.kind === "dark" ? "#b0a090" : "#9fd0ff");
        const text = `${tx.names[n.id]}: ${n.ly.map((ly) => yearText(lightLeft(year, ly), tx.bc)).join(" / ")}`;
        const x = xOf(lightLeft(year, Math.max(...n.ly)));
        label(ctx, text, x < W / 2 ? x + 8 : x - 8, y + 14, x < W / 2 ? "left" : "right", "#c8d4ea");
      });
    })
  );
  return p;
}
const PILLARS = {
  en: [
    ["The Pillars of Creation are in the Eagle Nebula.", true, "Yes, in the constellation Serpens."],
    ["NASA and ESA give exactly the same distance for the Eagle Nebula.", false, "No: NASA says 7,000 light years, ESA 6,500."],
    ["Webb showed the Pillars in a new image on 19 October 2022.", true, "Yes, full of young stars."],
  ],
  de: [
    ["Die Säulen der Schöpfung stehen im Adlernebel.", true, "Ja, im Sternbild Schlange."],
    ["NASA und ESA nennen für den Adlernebel genau dieselbe Entfernung.", false, "Nein: Die NASA nennt 7.000 Lichtjahre, die ESA 6.500."],
    ["Webb zeigte die Säulen am 19. Oktober 2022 in einem neuen Bild.", true, "Ja, voller junger Sterne."],
  ],
  ja: [
    ["創造の柱はわし星雲にある。", true, "はい、へび座の方向です。"],
    ["NASAとESAは、わし星雲までの距離をまったく同じ値にしている。", false, "いいえ：NASAは7,000光年、ESAは6,500光年としています。"],
    ["ウェッブは2022年10月19日に創造の柱の新しい画像を公開した。", true, "はい、若い恒星でいっぱいでした。"],
  ],
  bg: [
    ["Стълбовете на сътворението са в мъглявината Орел.", true, "Да, в съзвездието Змия."],
    ["НАСА и ЕКА дават точно едно и също разстояние до мъглявината Орел.", false, "Не: НАСА казва 7000 светлинни години, ЕКА 6500."],
    ["Уеб показа Стълбовете в нова снимка на 19 октомври 2022 г.", true, "Да, пълни с млади звезди."],
  ],
};
export function nebPillarsWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    timePart(tx),
    truthGame((PILLARS[lang] ?? PILLARS.en), tx.truth),
    guesses(tx, [
      { id: "webb2022", question: L4({ de: "In welchem Jahr zeigte Webb die Säulen der Schöpfung?", en: "In which year did Webb show the Pillars of Creation?", ja: "ウェッブが創造の柱を公開したのは何年？", bg: "През коя година Уеб показа Стълбовете на сътворението?" }), min: 1990, max: 2026, real: 2022, tight: 0.0005, near: 0.002, show: (v) => String(v), realText: L4({ de: "Am 19. Oktober 2022.", en: "On 19 October 2022.", ja: "2022年10月19日。", bg: "На 19 октомври 2022 г." }) },
    ])
  );
  return root;
}

// ---- 3. dark nebulae
function darkPart(tx) {
  const p = part(tx.darkTitle, tx.darkHint);
  const s = slider(0, 100, 1, 20, tx.dust);
  const count = el("p", "sun-count");
  const H = 200;
  let r = 3;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const stars = Array.from({ length: 160 }, () => ({ x: rnd() * W, y: rnd() * H, m: rnd() }));
  // the shape of the cloud: a few overlapping blobs, roughly like a head on a neck
  const blobs = [
    [150, 150, 46],
    [168, 108, 36],
    [190, 78, 28],
    [212, 72, 20],
    [178, 60, 16],
  ];
  const inCloud = (x, y) => blobs.some(([bx, by, br]) => (x - bx) ** 2 + (y - by) ** 2 < br * br);
  const behind = stars.filter((q) => inCloud(q.x, q.y));
  const canvas = stage(W, H, tx.darkTitle, (ctx) => {
    const d = Number(s.value) / 100;
    // a faint glowing gas behind, so the dark shape shows
    ctx.fillStyle = "rgba(200, 80, 90, 0.18)";
    ctx.fillRect(0, 0, W, H);
    for (const q of stars) {
      const hidden = inCloud(q.x, q.y) && q.m < d;
      if (!hidden) disc(ctx, q.x, q.y, 0.8 + q.m * 1.2, "#e8eef8");
    }
    ctx.fillStyle = `rgba(8, 6, 6, ${d})`;
    for (const [bx, by, br] of blobs) {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const update = () => (count.textContent = tx.hidden(behind.filter((q) => q.m < Number(s.value) / 100).length, behind.length));
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, count, el("p", "hint", tx.sketch));
  return p;
}
export function nebDarkWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    darkPart(tx),
    guesses(tx, [
      { id: "horse1300", question: L4({ de: "Wie viele Lichtjahre ist der Pferdekopfnebel entfernt?", en: "How many light years away is the Horsehead Nebula?", ja: "馬頭星雲までは何光年？", bg: "На колко светлинни години е мъглявината Конска глава?" }), min: 10, max: 100000, log: true, real: 1300, tight: 0.08, near: 0.3, show: (v) => tx.ly(num(tx, v)), realText: L4({ de: "Etwa 1.300 Lichtjahre (ESA/Hubble): etwas näher als der Orionnebel.", en: "About 1,300 light years (ESA/Hubble): a little nearer than the Orion Nebula.", ja: "約1,300光年（ESA/ハッブル）：オリオン大星雲より少し近いのです。", bg: "Около 1300 светлинни години (ЕКА/Хъбъл): малко по-близо от мъглявината Орион." }) },
    ])
  );
  return root;
}

// ---- 4. the Ring Nebula
function shellPart(tx) {
  const p = part(tx.shellTitle, tx.shellHint);
  let t0 = null;
  const H = 200;
  const canvas = stage(W, H, tx.shellTitle, (ctx, t) => {
    t0 ??= t;
    const k = still() ? 0.8 : Math.min(1, (t - t0) / 8);
    const cx = W / 2;
    const cy = H / 2;
    if (k < 0.15) {
      disc(ctx, cx, cy, 30 - k * 60, "#ff7a4a", 10);
    } else {
      const R = 20 + (k - 0.15) * 90;
      const g = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R);
      g.addColorStop(0, "rgba(90, 160, 220, 0.15)");
      g.addColorStop(0.6, "rgba(120, 220, 190, 0.55)");
      g.addColorStop(0.9, "rgba(255, 120, 80, 0.6)");
      g.addColorStop(1, "rgba(255, 120, 80, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
      disc(ctx, cx, cy, 3, "#eaf2ff", 6);
    }
  });
  p.append(canvas, button("uni-link", tx.again, () => (t0 = null)), el("p", "hint", tx.sketch));
  return p;
}
const RING = {
  en: [
    ["The Ring Nebula is a planetary nebula.", true, "Yes: the layers thrown off by a dying star (NASA)."],
    ["A planetary nebula has something to do with planets.", false, "No: only the name sounds like it; it is the cloud of a dying star."],
    ["The Sun will one day make a planetary nebula too.", true, "Yes: that is how the Sun will end (NASA)."],
  ],
  de: [
    ["Der Ringnebel ist ein planetarischer Nebel.", true, "Ja: die abgestoßenen Schichten eines sterbenden Sterns (NASA)."],
    ["Ein planetarischer Nebel hat etwas mit Planeten zu tun.", false, "Nein: Nur der Name klingt so; es ist die Wolke eines sterbenden Sterns."],
    ["Auch die Sonne wird einmal einen planetarischen Nebel bilden.", true, "Ja: So wird die Sonne enden (NASA)."],
  ],
  ja: [
    ["環状星雲は惑星状星雲だ。", true, "はい：死にゆく恒星が脱ぎ捨てた層です（NASA）。"],
    ["惑星状星雲は惑星と関係がある。", false, "いいえ：名前がそう聞こえるだけで、死にゆく恒星の雲です。"],
    ["太陽もいつか惑星状星雲をつくる。", true, "はい：太陽はそのように最期をむかえます（NASA）。"],
  ],
  bg: [
    ["Мъглявината Пръстен е планетарна мъглявина.", true, "Да: слоевете, изхвърлени от умираща звезда (НАСА)."],
    ["Планетарната мъглявина има нещо общо с планетите.", false, "Не: само името звучи така; това е облакът на умираща звезда."],
    ["Някой ден и Слънцето ще образува планетарна мъглявина.", true, "Да: така ще свърши Слънцето (НАСА)."],
  ],
};
export function nebRingWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    shellPart(tx),
    truthGame((RING[lang] ?? RING.en), tx.truth),
    guesses(tx, [
      { id: "ring2000", question: L4({ de: "Wie viele Lichtjahre ist der Ringnebel entfernt?", en: "How many light years away is the Ring Nebula?", ja: "環状星雲までは何光年？", bg: "На колко светлинни години е мъглявината Пръстен?" }), min: 10, max: 100000, log: true, real: 2000, tight: 0.08, near: 0.3, show: (v) => tx.ly(num(tx, v)), realText: L4({ de: "Etwa 2.000 Lichtjahre (NASA).", en: "About 2,000 light years (NASA).", ja: "約2,000光年（NASA）。", bg: "Около 2000 светлинни години (НАСА)." }) },
    ])
  );
  return root;
}

// ---- 5. the Crab Nebula
function crabPart(tx) {
  const p = part(tx.crabTitle, tx.crabHint);
  const exploded = lightLeft(CRAB_SEEN, 6500);
  const H = 90;
  p.append(
    stage(W, H, tx.crabTitle, (ctx) => {
      const x0 = 20;
      const x1 = W - 20;
      const lo = exploded - 200;
      const hi = new Date().getFullYear();
      const xOf = (y) => x0 + ((y - lo) / (hi - lo)) * (x1 - x0);
      ctx.strokeStyle = "rgba(255, 210, 90, 0.6)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(xOf(exploded), 40);
      ctx.lineTo(xOf(CRAB_SEEN), 40);
      ctx.stroke();
      ctx.setLineDash([]);
      disc(ctx, xOf(exploded), 40, 6, "#ff9a4a", 8);
      disc(ctx, xOf(CRAB_SEEN), 40, 5, "#ffd25a", 6);
      label(ctx, `${tx.exploded}: ${yearText(exploded, tx.bc)}`, xOf(exploded), 22, "left", "#ff9a4a");
      label(ctx, `${tx.seen}: 1054`, xOf(CRAB_SEEN), 66, "right", "#ffd25a");
    }),
    el("strong", "", tx.crabCard(yearText(exploded, tx.bc))),
    el("p", "", tx.crabNow(num(tx, new Date().getFullYear() - CRAB_SEEN)))
  );
  return p;
}
const CRAB = {
  en: [
    ["The Crab Nebula is the remains of a supernova.", true, "Yes (NASA)."],
    ["In its centre sits a pulsar: the core of the exploded star.", true, "Yes, a fast-turning neutron star."],
    ["The star exploded in 1054.", false, "No: in 1054 its light reached us; it had been on its way for 6,500 years."],
  ],
  de: [
    ["Der Krebsnebel ist der Überrest einer Supernova.", true, "Ja (NASA)."],
    ["In seiner Mitte sitzt ein Pulsar: der Kern des explodierten Sterns.", true, "Ja, ein schnell rotierender Neutronenstern."],
    ["Der Stern explodierte im Jahr 1054.", false, "Nein: 1054 erreichte uns sein Licht; es war 6.500 Jahre unterwegs."],
  ],
  ja: [
    ["かに星雲は超新星の残骸だ。", true, "はい（NASA）。"],
    ["その中心にはパルサーがある。爆発した星の中心核だ。", true, "はい、速く回る中性子星です。"],
    ["その星は1054年に爆発した。", false, "いいえ：1054年にその光が私たちに届いたのです。光は6,500年旅をしてきました。"],
  ],
  bg: [
    ["Мъглявината Рак е останка от свръхнова.", true, "Да (НАСА)."],
    ["В центъра ѝ има пулсар: ядрото на избухналата звезда.", true, "Да, бързо въртяща се неутронна звезда."],
    ["Звездата е избухнала през 1054 г.", false, "Не: през 1054 г. светлината ѝ е стигнала до нас; била е на път 6500 години."],
  ],
};
export function nebCrabWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    crabPart(tx),
    truthGame((CRAB[lang] ?? CRAB.en), tx.truth),
    guesses(tx, [
      { id: "crab1054", question: L4({ de: "In welchem Jahr sahen chinesische Astronomen den „Gaststern“?", en: "In which year did Chinese astronomers see the “guest star”?", ja: "中国の天文学者が「客星」を見たのは何年？", bg: "През коя година китайските астрономи видяха „звездата гостенка“?" }), min: 0, max: 2026, real: 1054, tight: 0.005, near: 0.03, show: (v) => String(v), realText: L4({ de: "1054.", en: "1054.", ja: "1054年。", bg: "През 1054 г." }) },
    ])
  );
  return root;
}
