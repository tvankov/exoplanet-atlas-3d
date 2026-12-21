// "The outer planets" step of the learning path Our Solar System, made to play with (it sits in the phase "play", see widgetOf in learn.js):
// 1) the four giants side by side, with a card each (and buttons for them in 3D, main.js EXHIBITS.outerworlds, outerinside, outerflyby);
// 2) a sorting puzzle (by size, by density); 3) four guesses with a slider (guess.js); 4) "would it float?": a planet dropped into water.
// The numbers are from the NASA Planetary Fact Sheet (nssdc.gsfc.nasa.gov/planetary/factsheet, last updated 13 November 2026, read in
// December 2026): distance from the Sun in million km, orbital period in days, diameter in km, mean density in kg/m3, mean temperature in °C
// (the giants have no ground; the sheet gives it for a level in their air), the number of known moons and the length of a day in hours.
// NASA Science (science.nasa.gov, facts of each planet, read in December 2026): about 1,000 Earths would fit into Jupiter if it were a hollow
// shell; Saturn is the only planet with a mean density below that of water and "could float in a bathtub" if one were big enough; Neptune is
// the windiest world, with clouds driven at more than 2,000 km/h. The floating is worked out with Archimedes: a ball lighter than water sinks in
// until the water it pushes away weighs as much as the ball (the share under water is its density over that of water). Nothing the visitor
// does is stored or sent anywhere. The pure parts are tested in tests/outerplay.test.mjs.

import { guessGame } from "./guess.js";

export const OUTER = [
  { id: "jupiter", distance: 778.5, days: 4331, diameter: 142984, density: 1326, temp: -110, moons: 95, day: 9.9 },
  { id: "saturn", distance: 1432.0, days: 10747, diameter: 120536, density: 687, temp: -140, moons: 274, day: 10.7 },
  { id: "uranus", distance: 2867.0, days: 30589, diameter: 51118, density: 1270, temp: -195, moons: 28, day: 17.2 },
  { id: "neptune", distance: 4515.0, days: 59800, diameter: 49528, density: 1638, temp: -200, moons: 16, day: 16.1 },
];
export const EARTH = { id: "earth", density: 5514, diameter: 12756 };
export const WATER = 1000; // kg/m3
const byId = (id) => (id === "earth" ? EARTH : OUTER.find((p) => p.id === id));
export const yearsOf = (id) => byId(id).days / 365.25; // the orbital period in Earth years
export const floats = (id) => byId(id).density < WATER;
// how deep a floating ball lies in the water, as a share of its diameter: the cap under water holds the share density/water of the volume
export function depthOf(share) {
  if (share >= 1) return 1;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const h = (lo + hi) / 2; // depth as a share of the diameter; the cap volume over the ball volume is h² (3 - 2h)
    if (h * h * (3 - 2 * h) < share) lo = h;
    else hi = h;
  }
  return (lo + hi) / 2;
}
// the orders asked for in the sorting puzzle
export const ORDERS = {
  size: [...OUTER].sort((a, b) => a.diameter - b.diameter).map((p) => p.id),
  density: [...OUTER].sort((a, b) => a.density - b.density).map((p) => p.id),
};

const TEXT = {
  en: {
    names: { jupiter: "Jupiter", saturn: "Saturn", uranus: "Uranus", neptune: "Neptune", earth: "Earth" },
    compareTitle: "Four giants",
    compareHint: "Tap a planet. The numbers are from the NASA fact sheet.",
    facts: {
      jupiter: "A gas giant and the largest planet: about 1,000 Earths would fit inside. Its day lasts less than 10 hours, the shortest of all planets.",
      saturn: "A gas giant, famous for its rings. Its mean density is lower than that of water.",
      uranus: "An ice giant. It spins the other way round than most planets, like Venus.",
      neptune: "An ice giant, the farthest planet and the windiest: its clouds race along at more than 2,000 km/h.",
    },
    labels: { distance: "Distance from the Sun", year: "A year", diameter: "Diameter", moons: "Known moons", temp: "Mean temperature" },
    value: {
      distance: (v) => `${v.toLocaleString("en", { maximumFractionDigits: 1 })} million km`,
      year: (v) => `${v.toLocaleString("en", { maximumFractionDigits: 1 })} Earth years`,
      diameter: (v) => `${v.toLocaleString("en")} km`,
      moons: (v) => `${v}`,
      temp: (v) => `${v} °C`,
      density: (v) => `${(v / 1000).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} g/cm³`,
    },
    tempNote: "The giants have no ground: the temperature is that of a level in their air.",
    in3d: "The four giants in 3D",
    flyby: "A year of the giants in 3D",
    inside: "Cut open: the inside in 3D",
    sortTitle: "Put them in order",
    sortHint: "Tap the planets one after the other.",
    sortAsk: { size: "From the smallest to the biggest", density: "From the lowest density to the highest" },
    sortRight: "Right!",
    sortWrong: "Not quite. Try again.",
    sortAgain: "Start again",
    sortNext: "Next puzzle",
    sortDone: "Both puzzles solved.",
    guess: {
      title: "First guess, then find out",
      ask: "Guess",
      next: "Next question",
      again: "Guess again",
      verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." },
      score: (n, all) => `You were close on ${n} of ${all}.`,
      q: {
        neptuneYear: "How many Earth years does a year on Neptune last?",
        jupiterEarths: "How many Earths would fit into Jupiter?",
        saturnMoons: "How many known moons does Saturn have?",
        jupiterDay: "How many hours does a day on Jupiter last?",
      },
      real: {
        neptuneYear: "About 164 Earth years (59,800 days).",
        jupiterEarths: "About 1,000 Earths, if Jupiter were a hollow shell (NASA). By volume alone it would be about 1,400, but balls leave gaps.",
        saturnMoons: "274 (NASA fact sheet, November 2026). More are still being found.",
        jupiterDay: "About 10 hours (9.9): the shortest day of all planets.",
      },
      units: { neptuneYear: (v) => `${v} years`, jupiterEarths: (v) => `${v.toLocaleString("en")} Earths`, saturnMoons: (v) => `${v} moons`, jupiterDay: (v) => `${v} hours` },
    },
    floatTitle: "Would it float?",
    floatHint: "Tap a planet and drop it into water. A thought experiment: there is no tub that big.",
    floatYes: (name, d) => `${name}: ${d}, lighter than water (1 g/cm³). It floats.`,
    floatNo: (name, d) => `${name}: ${d}, heavier than water (1 g/cm³). It sinks.`,
  },
  de: {
    names: { jupiter: "Jupiter", saturn: "Saturn", uranus: "Uranus", neptune: "Neptun", earth: "Erde" },
    compareTitle: "Vier Riesen",
    compareHint: "Tippe einen Planeten an. Die Zahlen sind vom NASA Faktenblatt.",
    facts: {
      jupiter: "Ein Gasriese und der größte Planet: Etwa 1.000 Erden würden hineinpassen. Sein Tag dauert keine 10 Stunden, der kürzeste aller Planeten.",
      saturn: "Ein Gasriese, berühmt für seine Ringe. Seine mittlere Dichte ist geringer als die von Wasser.",
      uranus: "Ein Eisriese. Er dreht sich andersherum als die meisten Planeten, wie die Venus.",
      neptune: "Ein Eisriese, der fernste Planet und der windigste: Seine Wolken rasen mit über 2.000 km/h.",
    },
    labels: { distance: "Abstand zur Sonne", year: "Ein Jahr", diameter: "Durchmesser", moons: "Bekannte Monde", temp: "Mittlere Temperatur" },
    value: {
      distance: (v) => `${v.toLocaleString("de", { maximumFractionDigits: 1 })} Mio. km`,
      year: (v) => `${v.toLocaleString("de", { maximumFractionDigits: 1 })} Erdjahre`,
      diameter: (v) => `${v.toLocaleString("de")} km`,
      moons: (v) => `${v}`,
      temp: (v) => `${v} °C`,
      density: (v) => `${(v / 1000).toLocaleString("de", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} g/cm³`,
    },
    tempNote: "Die Riesen haben keinen Boden: Die Temperatur gilt für eine Höhe in ihrer Gashülle.",
    in3d: "Die vier Riesen in 3D",
    flyby: "Ein Jahr der Riesen in 3D",
    inside: "Aufgeschnitten: das Innere in 3D",
    sortTitle: "Bring sie in die richtige Reihenfolge",
    sortHint: "Tippe die Planeten nacheinander an.",
    sortAsk: { size: "Vom kleinsten zum größten", density: "Von der geringsten Dichte zur größten" },
    sortRight: "Richtig!",
    sortWrong: "Nicht ganz. Versuch es nochmal.",
    sortAgain: "Von vorn",
    sortNext: "Nächstes Rätsel",
    sortDone: "Beide Rätsel gelöst.",
    guess: {
      title: "Erst raten, dann erfahren",
      ask: "Raten",
      next: "Nächste Frage",
      again: "Nochmal raten",
      verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." },
      score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.`,
      q: {
        neptuneYear: "Wie viele Erdjahre dauert ein Jahr auf dem Neptun?",
        jupiterEarths: "Wie viele Erden würden in den Jupiter passen?",
        saturnMoons: "Wie viele bekannte Monde hat der Saturn?",
        jupiterDay: "Wie viele Stunden dauert ein Tag auf dem Jupiter?",
      },
      real: {
        neptuneYear: "Etwa 164 Erdjahre (59.800 Tage).",
        jupiterEarths: "Etwa 1.000 Erden, wenn Jupiter eine hohle Kugel wäre (NASA). Nach dem Volumen allein wären es etwa 1.400, aber Kugeln lassen Lücken.",
        saturnMoons: "274 (NASA Faktenblatt, November 2026). Es werden immer noch neue gefunden.",
        jupiterDay: "Etwa 10 Stunden (9,9): der kürzeste Tag aller Planeten.",
      },
      units: { neptuneYear: (v) => `${v} Jahre`, jupiterEarths: (v) => `${v.toLocaleString("de")} Erden`, saturnMoons: (v) => `${v} Monde`, jupiterDay: (v) => `${String(v).replace(".", ",")} Stunden` },
    },
    floatTitle: "Würde er schwimmen?",
    floatHint: "Tippe einen Planeten an und lass ihn ins Wasser fallen. Ein Gedankenexperiment: So eine Wanne gibt es nicht.",
    floatYes: (name, d) => `${name}: ${d}, leichter als Wasser (1 g/cm³). Er schwimmt.`,
    floatNo: (name, d) => `${name}: ${d}, schwerer als Wasser (1 g/cm³). Er sinkt.`,
  },
  ja: {
    names: { jupiter: "木星", saturn: "土星", uranus: "天王星", neptune: "海王星", earth: "地球" },
    compareTitle: "4つの巨大惑星",
    compareHint: "惑星をタップしよう。数値はNASAのファクトシートによります。",
    facts: {
      jupiter: "巨大ガス惑星で、最も大きな惑星です。地球が約1,000個入ります。1日は10時間足らずで、すべての惑星の中で最も短いのです。",
      saturn: "巨大ガス惑星で、環で有名です。平均密度は水より小さいのです。",
      uranus: "巨大氷惑星です。金星と同じく、ほとんどの惑星とは逆向きに自転します。",
      neptune: "巨大氷惑星で、最も遠く、最も風の強い惑星です。雲は時速2,000 km以上で流れています。",
    },
    labels: { distance: "太陽からの距離", year: "1年", diameter: "直径", moons: "既知の衛星", temp: "平均気温" },
    value: {
      distance: (v) => `${v.toLocaleString("ja", { maximumFractionDigits: 1 })}百万km`,
      year: (v) => `${v.toLocaleString("ja", { maximumFractionDigits: 1 })}地球年`,
      diameter: (v) => `${v.toLocaleString("ja")} km`,
      moons: (v) => `${v}`,
      temp: (v) => `${v} °C`,
      density: (v) => `${(v / 1000).toLocaleString("ja", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} g/cm³`,
    },
    tempNote: "巨大惑星には地面がありません。温度は大気のある高さでの値です。",
    in3d: "4つの巨大惑星を3Dで",
    flyby: "巨大惑星の1年を3Dで",
    inside: "切ってみる：内部を3Dで",
    sortTitle: "順番に並べよう",
    sortHint: "惑星を順番にタップしよう。",
    sortAsk: { size: "小さいものから大きいものへ", density: "密度の低いものから高いものへ" },
    sortRight: "正解！",
    sortWrong: "少し違います。もう一度。",
    sortAgain: "やり直す",
    sortNext: "次のパズル",
    sortDone: "2つのパズルを解きました。",
    guess: {
      title: "まず予想して、それから確かめよう",
      ask: "予想する",
      next: "次の質問",
      again: "もう一度予想する",
      verdict: { tight: "ほぼぴったり！", near: "おしい。", far: "大きく外れ。" },
      score: (n, all) => `${all}問中${n}問で近い答えでした。`,
      q: {
        neptuneYear: "海王星の1年は何地球年？",
        jupiterEarths: "木星には地球がいくつ入る？",
        saturnMoons: "土星の既知の衛星はいくつ？",
        jupiterDay: "木星の1日は何時間？",
      },
      real: {
        neptuneYear: "約164地球年（59,800日）。",
        jupiterEarths: "木星が中の空いた殻だとすると、地球約1,000個です（NASA）。体積だけなら約1,400個ですが、球と球の間にはすき間ができます。",
        saturnMoons: "274個（NASAファクトシート、2026年11月）。今も新しく見つかっています。",
        jupiterDay: "約10時間（9.9時間）：すべての惑星で最も短い1日です。",
      },
      units: { neptuneYear: (v) => `${v}年`, jupiterEarths: (v) => `地球${v.toLocaleString("ja")}個`, saturnMoons: (v) => `衛星${v}個`, jupiterDay: (v) => `${v}時間` },
    },
    floatTitle: "浮かぶかな？",
    floatHint: "惑星をタップして水に落としてみよう。思考実験です。そんなに大きな浴槽はありません。",
    floatYes: (name, d) => `${name}：${d}、水（1 g/cm³）より軽いので浮かびます。`,
    floatNo: (name, d) => `${name}：${d}、水（1 g/cm³）より重いので沈みます。`,
  },
  bg: {
    names: { jupiter: "Юпитер", saturn: "Сатурн", uranus: "Уран", neptune: "Нептун", earth: "Земя" },
    compareTitle: "Четирима гиганти",
    compareHint: "Докосни планета. Числата са от справочника на НАСА.",
    facts: {
      jupiter: "Газов гигант и най-голямата планета: в него биха се побрали около 1000 Земи. Денят му трае под 10 часа, най-краткият от всички планети.",
      saturn: "Газов гигант, известен с пръстените си. Средната му плътност е по-малка от тази на водата.",
      uranus: "Леден гигант. Върти се в обратна посока спрямо повечето планети, като Венера.",
      neptune: "Леден гигант, най-далечната и най-ветровитата планета: облаците му се носят с над 2000 km/h.",
    },
    labels: { distance: "Разстояние от Слънцето", year: "Една година", diameter: "Диаметър", moons: "Известни луни", temp: "Средна температура" },
    value: {
      distance: (v) => `${v.toLocaleString("bg", { maximumFractionDigits: 1 })} млн. km`,
      year: (v) => `${v.toLocaleString("bg", { maximumFractionDigits: 1 })} земни години`,
      diameter: (v) => `${v.toLocaleString("bg")} km`,
      moons: (v) => `${v}`,
      temp: (v) => `${v} °C`,
      density: (v) => `${(v / 1000).toLocaleString("bg", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} g/cm³`,
    },
    tempNote: "Гигантите нямат земя: температурата е тази на едно ниво във въздуха им.",
    in3d: "Четирите гиганта в 3D",
    flyby: "Една година на гигантите в 3D",
    inside: "Разрязани: вътрешността в 3D",
    sortTitle: "Подреди ги",
    sortHint: "Докосни планетите една след друга.",
    sortAsk: { size: "От най-малката до най-голямата", density: "От най-ниската плътност до най-високата" },
    sortRight: "Вярно!",
    sortWrong: "Не съвсем. Опитай пак.",
    sortAgain: "Започни отначало",
    sortNext: "Следващ пъзел",
    sortDone: "И двата пъзела са решени.",
    guess: {
      title: "Първо познай, после разбери",
      ask: "Познай",
      next: "Следващ въпрос",
      again: "Познай отново",
      verdict: { tight: "Почти точно!", near: "Близо.", far: "Далеч." },
      score: (n, all) => `Беше близо при ${n} от ${all}.`,
      q: {
        neptuneYear: "Колко земни години трае една година на Нептун?",
        jupiterEarths: "Колко Земи биха се побрали в Юпитер?",
        saturnMoons: "Колко известни луни има Сатурн?",
        jupiterDay: "Колко часа трае един ден на Юпитер?",
      },
      real: {
        neptuneYear: "Около 164 земни години (59 800 дни).",
        jupiterEarths: "Около 1000 Земи, ако Юпитер беше куха черупка (НАСА). Само по обем биха били около 1400, но топките оставят празнини.",
        saturnMoons: "274 (справочник на НАСА, ноември 2026 г.). Все още се откриват нови.",
        jupiterDay: "Около 10 часа (9,9): най-краткият ден от всички планети.",
      },
      units: { neptuneYear: (v) => `${v} години`, jupiterEarths: (v) => `${v.toLocaleString("bg")} Земи`, saturnMoons: (v) => `${v} луни`, jupiterDay: (v) => `${String(v).replace(".", ",")} часа` },
    },
    floatTitle: "Би ли плувал?",
    floatHint: "Докосни планета и я пусни във вода. Мисловен експеримент: няма толкова голяма вана.",
    floatYes: (name, d) => `${name}: ${d}, по-лек от водата (1 g/cm³). Плува.`,
    floatNo: (name, d) => `${name}: ${d}, по-тежък от водата (1 g/cm³). Потъва.`,
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en;

const el = (tag, cls, content) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (content != null) e.textContent = content;
  return e;
};
const button = (cls, text, go) => {
  const b = el("button", cls, text);
  b.type = "button";
  b.addEventListener("click", go);
  return b;
};
const COLOUR = { jupiter: "#d9b38c", saturn: "#e6d3a3", uranus: "#9fe3e8", neptune: "#4b70dd", earth: "#4a8fd0" };

// 4) the tank: a planet falls in and floats or sinks (a drawing, not to scale)
function floatPart(lang, tx) {
  const part = el("div", "sun-part");
  part.append(el("h4", "", tx.floatTitle), el("p", "hint", tx.floatHint));
  const W = 320;
  const H = 200;
  const SCALE = Math.min(2, window.devicePixelRatio || 1);
  const canvas = el("canvas", "sun-canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  canvas.style.aspectRatio = `${W} / ${H}`;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", tx.floatTitle);
  const info = el("div", "sun-info");
  const box = el("div", "sun-stagebox");
  box.append(canvas, info);
  const chips = el("div", "sun-layers");
  const ctx = canvas.getContext("2d");
  const WATER_TOP = 90;
  const R = 34;
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let pick = null;
  let start = 0;
  const target = (id) => (floats(id) ? WATER_TOP - R + depthOf(byId(id).density / WATER) * 2 * R : H - 12 - R); // the centre of the ball
  const draw = (now) => {
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#05070d";
    ctx.fillRect(0, 0, W, H);
    if (pick) {
      const t = still ? 1 : Math.min(1, (now - start) / 1400);
      const ease = 1 - Math.pow(1 - t, 3);
      const y = -R + (target(pick) + R) * ease + (floats(pick) && t >= 1 && !still ? Math.sin(now / 500) * 1.5 : 0);
      const g = ctx.createRadialGradient(W / 2 - 10, y - 10, 4, W / 2, y, R);
      g.addColorStop(0, "rgba(255, 255, 255, 0.9)");
      g.addColorStop(0.12, COLOUR[pick]);
      g.addColorStop(0.75, COLOUR[pick]);
      g.addColorStop(1, "#141414");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(W / 2, y, R, 0, Math.PI * 2);
      ctx.fill();
      if (pick === "saturn") {
        ctx.strokeStyle = "rgba(230, 211, 163, 0.8)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(W / 2, y, R * 1.9, R * 0.45, -0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.fillStyle = "rgba(60, 140, 230, 0.45)"; // the water, drawn over the ball
    ctx.fillRect(14, WATER_TOP, W - 28, H - WATER_TOP - 8);
    ctx.strokeStyle = "rgba(200, 220, 255, 0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 40);
    ctx.lineTo(14, H - 8);
    ctx.lineTo(W - 14, H - 8);
    ctx.lineTo(W - 14, 40);
    ctx.stroke();
    ctx.strokeStyle = "rgba(160, 210, 255, 0.9)";
    ctx.beginPath();
    ctx.moveTo(14, WATER_TOP);
    ctx.lineTo(W - 14, WATER_TOP);
    ctx.stroke();
  };
  let lostAt = null; // (a picture that was taken out of the page for good must end its loop: the loop keeps its drawing function, and with it what that holds, alive)
  const frame = (now) => {
    if (!canvas.isConnected) {
      lostAt ??= now;
      if (now - lostAt > 20000) return;
      return void setTimeout(() => requestAnimationFrame(frame), 400);
    }
    lostAt = null;
    draw(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  const buttons = ["jupiter", "saturn", "uranus", "neptune", "earth"].map((id) => {
    const b = button("sun-layer", tx.names[id], () => {
      pick = id;
      start = performance.now();
      for (const x of buttons) x.classList.toggle("on", x === b);
      const d = tx.value.density(byId(id).density);
      const card = el("div", "sun-card");
      card.append(el("strong", "", tx.names[id]), el("p", "", (floats(id) ? tx.floatYes : tx.floatNo)(tx.names[id], d)));
      info.replaceChildren(card);
    });
    b.style.borderColor = COLOUR[id];
    b.style.setProperty("--c", COLOUR[id]);
    chips.append(b);
    return b;
  });
  part.append(box, chips);
  return part;
}

export function outerWidget(lang, { show } = {}) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");

  // 1) the four giants
  const compare = el("div", "sun-part");
  compare.append(el("h4", "", tx.compareTitle), el("p", "hint", tx.compareHint));
  const chips = el("div", "sun-layers");
  const card = el("div", "sun-card");
  const pick = (id) => {
    const p = byId(id);
    for (const b of chips.children) b.classList.toggle("on", b.dataset.id === id);
    card.replaceChildren(el("strong", "", tx.names[id]), el("p", "", tx.facts[id]));
    const list = el("ul", "inner-facts");
    const values = { distance: p.distance, year: yearsOf(id), diameter: p.diameter, moons: p.moons, temp: p.temp };
    for (const key of ["distance", "year", "diameter", "moons", "temp"]) {
      const li = el("li");
      li.append(el("span", "", `${tx.labels[key]}: `), el("b", "", tx.value[key](values[key])));
      list.append(li);
    }
    card.append(list, el("p", "hint", tx.tempNote));
  };
  for (const p of OUTER) {
    const b = button("sun-layer", tx.names[p.id], () => pick(p.id));
    b.dataset.id = p.id;
    b.style.borderColor = COLOUR[p.id];
    b.style.setProperty("--c", COLOUR[p.id]);
    chips.append(b);
  }
  pick("jupiter");
  compare.append(chips, card);
  if (show) compare.append(button("uni-primary sun-3d", tx.in3d, () => show("view:outerworlds")), button("uni-primary sun-3d", tx.inside, () => show("view:outerinside")), button("uni-primary sun-3d", tx.flyby, () => show("view:outerflyby")));

  // 2) the sorting puzzle: two rounds
  const sort = el("div", "sun-part");
  sort.append(el("h4", "", tx.sortTitle), el("p", "hint", tx.sortHint));
  const sortStage = el("div", "sun-stage");
  sort.append(sortStage);
  const rounds = ["size", "density"];
  let round = 0;
  let placed = [];
  const showSort = () => {
    sortStage.replaceChildren();
    if (round >= rounds.length) {
      sortStage.append(el("p", "sun-score", tx.sortDone), button("uni-link", tx.sortAgain, () => ((round = 0), (placed = []), showSort())));
      return;
    }
    const key = rounds[round];
    sortStage.append(el("p", "sun-q", `${round + 1}/${rounds.length} · ${tx.sortAsk[key]}`));
    const slots = el("div", "sort-slots");
    for (let i = 0; i < 4; i++) slots.append(button(`sort-slot${placed[i] ? " full" : ""}`, placed[i] ? `${i + 1}. ${tx.names[placed[i]]}` : String(i + 1), () => placed[i] && ((placed = placed.slice(0, i)), showSort())));
    const pool = el("div", "sun-layers");
    const order = key === "size" ? ["saturn", "neptune", "jupiter", "uranus"] : ["jupiter", "neptune", "saturn", "uranus"]; // a fixed mix
    for (const id of order) if (!placed.includes(id)) pool.append(button("sun-layer", tx.names[id], () => (placed.push(id), showSort())));
    sortStage.append(slots, pool);
    if (placed.length === 4) {
      const right = placed.every((id, i) => id === ORDERS[key][i]);
      const answer = el("div", `sun-answer ${right ? "tight" : "far"}`);
      answer.setAttribute("role", "status");
      answer.append(el("strong", "", right ? tx.sortRight : tx.sortWrong));
      if (right) answer.append(` ${ORDERS[key].map((id) => `${tx.names[id]} ${key === "size" ? tx.value.diameter(byId(id).diameter) : tx.value.density(byId(id).density)}`).join(" · ")}`);
      sortStage.append(
        answer,
        button("uni-primary", right ? tx.sortNext : tx.sortAgain, () => {
          if (right) round++;
          placed = [];
          showSort();
        })
      );
    }
  };
  showSort();

  // 3) four guesses
  const g = tx.guess;
  const guess = guessGame({
    text: { title: g.title, ask: g.ask, next: g.next, again: g.again, verdict: g.verdict, score: g.score },
    items: [
      { id: "jupiterEarths", question: g.q.jupiterEarths, min: 10, max: 10000, log: true, real: 1000, tight: 0.15, near: 0.5, show: g.units.jupiterEarths, realText: g.real.jupiterEarths },
      { id: "neptuneYear", question: g.q.neptuneYear, min: 1, max: 1000, log: true, real: 164, tight: 0.1, near: 0.4, show: g.units.neptuneYear, realText: g.real.neptuneYear },
      { id: "saturnMoons", question: g.q.saturnMoons, min: 1, max: 1000, log: true, real: 274, tight: 0.15, near: 0.5, show: g.units.saturnMoons, realText: g.real.saturnMoons },
      { id: "jupiterDay", question: g.q.jupiterDay, min: 1, max: 48, step: 0.5, real: 9.9, tight: 0.1, near: 0.4, show: g.units.jupiterDay, realText: g.real.jupiterDay },
    ],
  });

  root.append(compare, sort, guess, floatPart(lang, tx));
  return root;
}
