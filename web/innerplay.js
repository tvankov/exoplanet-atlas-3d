// "The inner planets" step of the learning path Our Solar System, made to play with (it sits at the top of the step, see widgetOf in learn.js):
// 1) the four worlds side by side, with a card each (and a button for them in 3D, main.js EXHIBITS.innerworlds; a flight round the Sun with
//    the real lengths of the years, EXHIBITS.innerflyby); 2) a sorting puzzle (by distance from the Sun, by size); 3) four guesses with a slider
//    (guess.js); 4) "how heavy are you there": the weight on the four planets and the height of a jump.
// The numbers are from the NASA Planetary Fact Sheet (nssdc.gsfc.nasa.gov/planetary/factsheet, checked in December 2026): distance from the
// Sun in million km, orbital period in days, diameter in km, surface gravity in m/s2 and mean temperature in °C. For Venus NASA Science gives
// about 467 °C at the surface, the fact sheet 464: it says "about 465". The weight is worked out from the gravity (weight on a planet = weight
// on the Earth times its gravity over the Earth's); the jump from the same force: the height goes with one over the gravity (the same push
// off the ground). Nothing the visitor enters is stored or sent anywhere. The pure parts are tested in tests/innerplay.test.mjs.

import { guessGame } from "./guess.js";

export const INNER = [
  { id: "mercury", distance: 57.9, year: 88.0, diameter: 4879, gravity: 3.7, temp: 167, moons: 0 },
  { id: "venus", distance: 108.2, year: 224.7, diameter: 12104, gravity: 8.9, temp: 465, moons: 0 },
  { id: "earth", distance: 149.6, year: 365.2, diameter: 12756, gravity: 9.8, temp: 15, moons: 1 },
  { id: "mars", distance: 228.0, year: 687.0, diameter: 6792, gravity: 3.7, temp: -65, moons: 2 },
];
const byId = (id) => INNER.find((p) => p.id === id);
// the weight on a planet for a weight on the Earth, and the height of a jump for a jump on the Earth
export const weightOn = (kg, id) => (kg * byId(id).gravity) / byId("earth").gravity;
export const jumpOn = (cm, id) => (cm * byId("earth").gravity) / byId(id).gravity;
// the orders asked for in the sorting puzzle
export const ORDERS = {
  distance: [...INNER].sort((a, b) => a.distance - b.distance).map((p) => p.id),
  size: [...INNER].sort((a, b) => a.diameter - b.diameter).map((p) => p.id),
};

const TEXT = {
  en: {
    names: { mercury: "Mercury", venus: "Venus", earth: "Earth", mars: "Mars" },
    compareTitle: "Four rocky worlds",
    compareHint: "Tap a planet. The numbers are from the NASA fact sheet.",
    facts: {
      mercury: "The closest to the Sun, and one of the smallest planets. It has no moon. A year lasts only 88 Earth days.",
      venus: "The hottest planet, though Mercury is closer to the Sun: its thick air of carbon dioxide holds the heat. A day on Venus (243 Earth days) is longer than its year.",
      earth: "The only place where we know of life. One moon, and a day of 24 hours.",
      mars: "Cold and dusty, with two small moons. It has the largest volcano of the Solar System, Olympus Mons, several times as tall as Mount Everest.",
    },
    labels: { distance: "Distance from the Sun", year: "A year", diameter: "Diameter", gravity: "Gravity", temp: "Mean temperature" },
    value: {
      distance: (v) => `${v.toLocaleString("en", { maximumFractionDigits: 1 })} million km`,
      year: (v) => `${v.toLocaleString("en", { maximumFractionDigits: 1 })} Earth days`,
      diameter: (v) => `${v.toLocaleString("en")} km`,
      gravity: (v) => `${v.toLocaleString("en", { maximumFractionDigits: 1 })} m/s²`,
      temp: (v, id) => `${id === "venus" ? "about " : ""}${v} °C`,
    },
    in3d: "The four worlds in 3D",
    flyby: "A flight round the Sun in 3D",
    inside: "Cut open: the inside in 3D",
    sortTitle: "Put them in order",
    sortHint: "Tap the planets one after the other.",
    sortAsk: { distance: "From the closest to the Sun to the farthest", size: "From the smallest to the biggest" },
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
        venusDay: "How long does one turn of Venus on its axis take, in Earth days?",
        venusHot: "How hot is it on the surface of Venus, in °C?",
        mercuryYear: "How many Earth days does a year on Mercury last?",
        marsFar: "How many times as far from the Sun is Mars as the Earth?",
      },
      real: {
        venusDay: "243 Earth days: longer than its year of 225 days.",
        venusHot: "About 465 °C: hot enough to melt lead.",
        mercuryYear: "88 Earth days.",
        marsFar: "About 1.5 times as far (228 against 149.6 million km).",
      },
      units: { venusDay: (v) => `${v} days`, venusHot: (v) => `${v} °C`, mercuryYear: (v) => `${v} days`, marsFar: (v) => `${v} times` },
    },
    weightTitle: "How heavy would you be there?",
    weightHint: "Your weight stays in your browser. Move the slider.",
    weightLabel: (kg) => `On the Earth you weigh ${kg} kg`,
    weightRow: (name, kg) => `${name}: ${kg} kg`,
    jump: (low, venus) => `A jump of 50 cm on the Earth would reach ${low} cm on Mercury and Mars, and ${venus} cm on Venus.`,
    jumpNote: "Worked out from the gravity, for the same push off the ground.",
    jumpTitle: "The same jump on four planets",
    jumpHint: "The same push off the ground, in real time: on Mercury and Mars the figure flies higher and stays in the air longer. A drawing, the figure is not to scale.",
  },
  de: {
    names: { mercury: "Merkur", venus: "Venus", earth: "Erde", mars: "Mars" },
    compareTitle: "Vier Felsenwelten",
    compareHint: "Tippe einen Planeten an. Die Zahlen sind vom NASA Faktenblatt.",
    facts: {
      mercury: "Der Sonne am nächsten und einer der kleinsten Planeten. Er hat keinen Mond. Ein Jahr dauert nur 88 Erdentage.",
      venus: "Der heißeste Planet, obwohl der Merkur näher an der Sonne liegt: Ihre dicke Luft aus Kohlendioxid hält die Hitze fest. Ein Tag auf der Venus (243 Erdentage) ist länger als ihr Jahr.",
      earth: "Der einzige Ort, an dem wir Leben kennen. Ein Mond und ein Tag von 24 Stunden.",
      mars: "Kalt und staubig, mit zwei kleinen Monden. Hier steht der größte Vulkan des Sonnensystems, der Olympus Mons, mehrmals so hoch wie der Mount Everest.",
    },
    labels: { distance: "Abstand zur Sonne", year: "Ein Jahr", diameter: "Durchmesser", gravity: "Schwerkraft", temp: "Mittlere Temperatur" },
    value: {
      distance: (v) => `${v.toLocaleString("de", { maximumFractionDigits: 1 })} Mio. km`,
      year: (v) => `${v.toLocaleString("de", { maximumFractionDigits: 1 })} Erdentage`,
      diameter: (v) => `${v.toLocaleString("de")} km`,
      gravity: (v) => `${v.toLocaleString("de", { maximumFractionDigits: 1 })} m/s²`,
      temp: (v, id) => `${id === "venus" ? "etwa " : ""}${v} °C`,
    },
    in3d: "Die vier Welten in 3D",
    flyby: "Ein Flug um die Sonne in 3D",
    inside: "Aufgeschnitten: das Innere in 3D",
    sortTitle: "Bring sie in die richtige Reihenfolge",
    sortHint: "Tippe die Planeten nacheinander an.",
    sortAsk: { distance: "Vom nächsten zum fernsten von der Sonne", size: "Vom kleinsten zum größten" },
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
        venusDay: "Wie lange dauert eine Drehung der Venus um sich selbst, in Erdentagen?",
        venusHot: "Wie heiß ist es an der Oberfläche der Venus, in °C?",
        mercuryYear: "Wie viele Erdentage dauert ein Jahr auf dem Merkur?",
        marsFar: "Wie viel mal so weit von der Sonne wie die Erde ist der Mars?",
      },
      real: {
        venusDay: "243 Erdentage: länger als ihr Jahr mit 225 Tagen.",
        venusHot: "Etwa 465 °C: heiß genug, um Blei zu schmelzen.",
        mercuryYear: "88 Erdentage.",
        marsFar: "Etwa 1,5 mal so weit (228 gegen 149,6 Millionen km).",
      },
      units: { venusDay: (v) => `${v} Tage`, venusHot: (v) => `${v} °C`, mercuryYear: (v) => `${v} Tage`, marsFar: (v) => `${String(v).replace(".", ",")} mal` },
    },
    weightTitle: "Wie schwer wärst du dort?",
    weightHint: "Dein Gewicht bleibt in deinem Browser. Schieb den Regler.",
    weightLabel: (kg) => `Auf der Erde wiegst du ${kg} kg`,
    weightRow: (name, kg) => `${name}: ${kg} kg`,
    jump: (low, venus) => `Ein Sprung von 50 cm auf der Erde ginge auf Merkur und Mars bis ${low} cm und auf der Venus bis ${venus} cm.`,
    jumpNote: "Aus der Schwerkraft gerechnet, für den gleichen Schub vom Boden.",
    jumpTitle: "Derselbe Sprung auf vier Planeten",
    jumpHint: "Derselbe Schub vom Boden, in echter Zeit: Auf Merkur und Mars fliegt das Männchen höher und bleibt länger in der Luft. Eine Zeichnung, das Männchen ist nicht maßstabsgetreu.",
  },
  ja: {
    names: { mercury: "水星", venus: "金星", earth: "地球", mars: "火星" },
    compareTitle: "4つの岩石の世界",
    compareHint: "惑星をタップしよう。数値はNASAのファクトシートによります。",
    facts: {
      mercury: "太陽に最も近く、最も小さい惑星の1つ。衛星はありません。1年はわずか88地球日です。",
      venus: "最も熱い惑星です。水星のほうが太陽に近いのに、二酸化炭素の厚い大気が熱を閉じ込めます。金星の1日（243地球日）は1年より長いのです。",
      earth: "生命が知られている唯一の場所。衛星が1つあり、1日は24時間です。",
      mars: "寒くてほこりっぽく、小さな衛星が2つあります。太陽系最大の火山オリンポス山があり、エベレストの数倍の高さです。",
    },
    labels: { distance: "太陽からの距離", year: "1年", diameter: "直径", gravity: "重力", temp: "平均気温" },
    value: {
      distance: (v) => `${v.toLocaleString("ja", { maximumFractionDigits: 1 })}百万km`,
      year: (v) => `${v.toLocaleString("ja", { maximumFractionDigits: 1 })}地球日`,
      diameter: (v) => `${v.toLocaleString("ja")} km`,
      gravity: (v) => `${v.toLocaleString("ja", { maximumFractionDigits: 1 })} m/s²`,
      temp: (v, id) => `${id === "venus" ? "約" : ""}${v} °C`,
    },
    in3d: "4つの世界を3Dで",
    flyby: "太陽のまわりを3Dで飛ぶ",
    inside: "切ってみる：内部を3Dで",
    sortTitle: "順番に並べよう",
    sortHint: "惑星を順番にタップしよう。",
    sortAsk: { distance: "太陽に近いものから遠いものへ", size: "小さいものから大きいものへ" },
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
        venusDay: "金星が1回自転するのに何地球日かかる？",
        venusHot: "金星の地表は何℃？",
        mercuryYear: "水星の1年は何地球日？",
        marsFar: "火星は地球の何倍、太陽から遠い？",
      },
      real: {
        venusDay: "243地球日：225日の1年より長いのです。",
        venusHot: "約465 °C：鉛が溶けるほどの熱さです。",
        mercuryYear: "88地球日。",
        marsFar: "約1.5倍（2億2800万kmに対して1億4960万km）。",
      },
      units: { venusDay: (v) => `${v}日`, venusHot: (v) => `${v} °C`, mercuryYear: (v) => `${v}日`, marsFar: (v) => `${v}倍` },
    },
    weightTitle: "そこではどれくらいの重さ？",
    weightHint: "体重はブラウザの中だけに残ります。スライダーを動かそう。",
    weightLabel: (kg) => `地球でのあなたの体重：${kg} kg`,
    weightRow: (name, kg) => `${name}：${kg} kg`,
    jump: (low, venus) => `地球で50 cmのジャンプは、水星と火星では${low} cm、金星では${venus} cmに届きます。`,
    jumpNote: "同じ力で地面をけった場合を、重力から計算しました。",
    jumpTitle: "4つの惑星で同じジャンプ",
    jumpHint: "同じ力で地面をけり、本当の時間で動きます。水星と火星では人形がより高く飛び、長く空中にいます。絵なので、人形の大きさは縮尺どおりではありません。",
  },
  bg: {
    names: { mercury: "Меркурий", venus: "Венера", earth: "Земя", mars: "Марс" },
    compareTitle: "Четири скалисти свята",
    compareHint: "Докосни планета. Числата са от справочника на НАСА.",
    facts: {
      mercury: "Най-близката до Слънцето и една от най-малките планети. Няма луна. Годината трае само 88 земни дни.",
      venus: "Най-горещата планета, макар че Меркурий е по-близо до Слънцето: гъстият ѝ въздух от въглероден диоксид задържа топлината. Денят на Венера (243 земни дни) е по-дълъг от годината ѝ.",
      earth: "Единственото място, където знаем за живот. Една луна и денонощие от 24 часа.",
      mars: "Студен и прашен, с две малки луни. На него е най-големият вулкан в Слънчевата система, Олимп, няколко пъти по-висок от Еверест.",
    },
    labels: { distance: "Разстояние от Слънцето", year: "Една година", diameter: "Диаметър", gravity: "Гравитация", temp: "Средна температура" },
    value: {
      distance: (v) => `${v.toLocaleString("bg", { maximumFractionDigits: 1 })} млн. km`,
      year: (v) => `${v.toLocaleString("bg", { maximumFractionDigits: 1 })} земни дни`,
      diameter: (v) => `${v.toLocaleString("bg")} km`,
      gravity: (v) => `${v.toLocaleString("bg", { maximumFractionDigits: 1 })} m/s²`,
      temp: (v, id) => `${id === "venus" ? "около " : ""}${v} °C`,
    },
    in3d: "Четирите свята в 3D",
    flyby: "Полет около Слънцето в 3D",
    inside: "Разрязани: вътрешността в 3D",
    sortTitle: "Подреди ги",
    sortHint: "Докосни планетите една след друга.",
    sortAsk: { distance: "От най-близката до Слънцето до най-далечната", size: "От най-малката до най-голямата" },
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
        venusDay: "Колко земни дни трае едно завъртане на Венера около оста ѝ?",
        venusHot: "Колко е горещо на повърхността на Венера, в °C?",
        mercuryYear: "Колко земни дни трае една година на Меркурий?",
        marsFar: "Колко пъти по-далеч от Слънцето е Марс в сравнение със Земята?",
      },
      real: {
        venusDay: "243 земни дни: по-дълго от годината ѝ от 225 дни.",
        venusHot: "Около 465 °C: достатъчно горещо, за да се стопи олово.",
        mercuryYear: "88 земни дни.",
        marsFar: "Около 1,5 пъти по-далеч (228 срещу 149,6 милиона km).",
      },
      units: { venusDay: (v) => `${v} дни`, venusHot: (v) => `${v} °C`, mercuryYear: (v) => `${v} дни`, marsFar: (v) => `${String(v).replace(".", ",")} пъти` },
    },
    weightTitle: "Колко би тежал там?",
    weightHint: "Теглото ти остава в браузъра. Премести плъзгача.",
    weightLabel: (kg) => `На Земята тежиш ${kg} kg`,
    weightRow: (name, kg) => `${name}: ${kg} kg`,
    jump: (low, venus) => `Скок от 50 cm на Земята би стигнал ${low} cm на Меркурий и Марс и ${venus} cm на Венера.`,
    jumpNote: "Изчислено от гравитацията, при същия отскок от земята.",
    jumpTitle: "Един и същ скок на четири планети",
    jumpHint: "Същият отскок от земята, в истинско време: на Меркурий и Марс фигурката лети по-високо и остава по-дълго във въздуха. Рисунка, фигурката не е в мащаб.",
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en;

const el = (tag, cls, content) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (content != null) e.textContent = content;
  return e;
};
const round1 = (x) => Math.round(x * 10) / 10;

// the same jump on the four planets, side by side: the same push off the ground (the speed at take-off of a 50 cm jump on the Earth), the
// height and the time in the air follow from the gravity (height v²/2g, time in the air 2v/g). Real time; a drawing, the figure not to scale.
export function jumpOf(id, earthCm = 50) {
  const v = Math.sqrt(2 * byId("earth").gravity * (earthCm / 100)); // m/s at take-off
  const g = byId(id).gravity;
  return { height: (v * v) / (2 * g), air: (2 * v) / g, v, g };
}
function jumpPart(lang, tx) {
  const box = el("div", "jump-box");
  const W = 320;
  const H = 210;
  const SCALE = Math.min(2, window.devicePixelRatio || 1);
  const canvas = el("canvas", "sun-canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  canvas.style.aspectRatio = `${W} / ${H}`;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", tx.jumpTitle);
  const ctx = canvas.getContext("2d");
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const lanes = INNER.map((p) => ({ p, ...jumpOf(p.id) }));
  const top = Math.max(...lanes.map((l) => l.height));
  const GROUND = H - 28;
  const PX = (GROUND - 34) / top; // pixels per metre, so that the highest jump fits
  const COL = { mercury: "#b5a8a0", venus: "#e8c878", earth: "#4a8fd0", mars: "#d1603d" };
  const t0 = performance.now();
  const figure = (x, y) => {
    ctx.strokeStyle = "#e8eef8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - 22, 4, 0, Math.PI * 2);
    ctx.moveTo(x, y - 18);
    ctx.lineTo(x, y - 8);
    ctx.moveTo(x - 6, y - 15);
    ctx.lineTo(x + 6, y - 15);
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x - 4, y);
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x + 4, y);
    ctx.stroke();
  };
  const draw = (now) => {
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.fillStyle = "#05070d";
    ctx.fillRect(0, 0, W, H);
    const t = still ? 0 : (now - t0) / 1000;
    lanes.forEach((l, i) => {
      const x = (W / 4) * (i + 0.5);
      const cycle = l.air + 0.6; // a short rest on the ground between the jumps
      const s = t % cycle;
      const up = s < l.air ? l.v * s - (l.g * s * s) / 2 : 0; // metres above the ground
      ctx.fillStyle = COL[l.p.id];
      ctx.fillRect(x - 30, GROUND, 60, 4);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x - 22, GROUND - l.height * PX);
      ctx.lineTo(x + 22, GROUND - l.height * PX);
      ctx.stroke();
      ctx.setLineDash([]);
      figure(x, GROUND - up * PX);
      ctx.fillStyle = "#e8eef8";
      ctx.font = "11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(tx.names[l.p.id], x, H - 10);
      ctx.fillStyle = "rgba(232, 238, 248, 0.75)";
      ctx.fillText(`${Math.round(l.height * 100)} cm`, x, GROUND - l.height * PX - 30);
    });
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
  box.append(el("strong", "", tx.jumpTitle), canvas, el("p", "hint", tx.jumpHint));
  return box;
}

export function innerWidget(lang, { show } = {}) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");

  // 1) the four worlds
  const compare = el("div", "sun-part");
  compare.append(el("h4", "", tx.compareTitle), el("p", "hint", tx.compareHint));
  const chips = el("div", "sun-layers");
  const card = el("div", "sun-card");
  const pick = (id) => {
    const p = byId(id);
    for (const b of chips.children) b.classList.toggle("on", b.dataset.id === id);
    card.replaceChildren(el("strong", "", tx.names[id]), el("p", "", tx.facts[id]));
    const list = el("ul", "inner-facts");
    for (const key of ["distance", "year", "diameter", "gravity", "temp"]) {
      const li = el("li");
      li.append(el("span", "", `${tx.labels[key]}: `), el("b", "", tx.value[key](p[key === "temp" ? "temp" : key], id)));
      list.append(li);
    }
    card.append(list);
  };
  for (const p of INNER) {
    const b = el("button", "sun-layer", tx.names[p.id]);
    b.type = "button";
    b.dataset.id = p.id;
    b.addEventListener("click", () => pick(p.id));
    chips.append(b);
  }
  pick("mercury");
  compare.append(chips, card);
  if (show) {
    const worlds = el("button", "uni-primary sun-3d", tx.in3d);
    worlds.type = "button";
    worlds.addEventListener("click", () => show("view:innerworlds"));
    const flyby = el("button", "uni-primary sun-3d", tx.flyby);
    flyby.type = "button";
    flyby.addEventListener("click", () => show("view:innerflyby"));
    const inside = el("button", "uni-primary sun-3d", tx.inside);
    inside.type = "button";
    inside.addEventListener("click", () => show("view:innerinside"));
    compare.append(worlds, inside, flyby);
  }

  // 2) the sorting puzzle: two rounds
  const sort = el("div", "sun-part");
  sort.append(el("h4", "", tx.sortTitle), el("p", "hint", tx.sortHint));
  const sortStage = el("div", "sun-stage");
  sort.append(sortStage);
  const rounds = ["distance", "size"];
  let round = 0;
  let placed = [];
  const showSort = () => {
    sortStage.replaceChildren();
    if (round >= rounds.length) {
      sortStage.append(el("p", "sun-score", tx.sortDone));
      const again = el("button", "uni-link", tx.sortAgain);
      again.type = "button";
      again.addEventListener("click", () => ((round = 0), (placed = []), showSort()));
      sortStage.append(again);
      return;
    }
    const key = rounds[round];
    sortStage.append(el("p", "sun-q", `${round + 1}/${rounds.length} · ${tx.sortAsk[key]}`));
    const slots = el("div", "sort-slots");
    for (let i = 0; i < 4; i++) {
      const s = el("button", `sort-slot${placed[i] ? " full" : ""}`, placed[i] ? `${i + 1}. ${tx.names[placed[i]]}` : String(i + 1));
      s.type = "button";
      s.addEventListener("click", () => placed[i] && ((placed = placed.slice(0, i)), showSort()));
      slots.append(s);
    }
    const pool = el("div", "sun-layers");
    const order = key === "distance" ? ["earth", "mars", "mercury", "venus"] : ["venus", "mercury", "earth", "mars"]; // a fixed mix
    for (const id of order) {
      if (placed.includes(id)) continue;
      const b = el("button", "sun-layer", tx.names[id]);
      b.type = "button";
      b.addEventListener("click", () => (placed.push(id), showSort()));
      pool.append(b);
    }
    sortStage.append(slots, pool);
    if (placed.length === 4) {
      const right = placed.every((id, i) => id === ORDERS[key][i]);
      const unit = key === "distance" ? "distance" : "diameter";
      const answer = el("div", `sun-answer ${right ? "tight" : "far"}`);
      answer.setAttribute("role", "status");
      answer.append(el("strong", "", right ? tx.sortRight : tx.sortWrong));
      if (right) answer.append(` ${ORDERS[key].map((id) => `${tx.names[id]} ${tx.value[unit](byId(id)[unit])}`).join(" · ")}`);
      const next = el("button", "uni-primary", right ? tx.sortNext : tx.sortAgain);
      next.type = "button";
      next.addEventListener("click", () => {
        if (right) round++;
        placed = [];
        showSort();
      });
      sortStage.append(answer, next);
    }
  };
  showSort();

  // 3) four guesses
  const g = tx.guess;
  const guess = guessGame({
    text: { title: g.title, ask: g.ask, next: g.next, again: g.again, verdict: g.verdict, score: g.score },
    items: [
      { id: "venusDay", question: g.q.venusDay, min: 1, max: 1000, log: true, real: 243, tight: 0.1, near: 0.4, show: g.units.venusDay, realText: g.real.venusDay },
      { id: "venusHot", question: g.q.venusHot, min: 0, max: 1000, step: 10, real: 465, tight: 0.06, near: 0.25, show: g.units.venusHot, realText: g.real.venusHot },
      { id: "mercuryYear", question: g.q.mercuryYear, min: 10, max: 1000, log: true, real: 88, tight: 0.1, near: 0.4, show: g.units.mercuryYear, realText: g.real.mercuryYear },
      { id: "marsFar", question: g.q.marsFar, min: 1, max: 6, step: 0.1, real: 1.5, tight: 0.1, near: 0.4, show: g.units.marsFar, realText: g.real.marsFar },
    ],
  });

  // 4) the weight on the four planets
  const weight = el("div", "sun-part");
  weight.append(el("h4", "", tx.weightTitle), el("p", "hint", tx.weightHint));
  const slider = el("input", "sun-slider");
  slider.type = "range";
  slider.min = "30";
  slider.max = "150";
  slider.value = "70";
  slider.setAttribute("aria-label", tx.weightTitle);
  const label = el("strong", "sun-value");
  const bars = el("div", "weight-bars");
  const rows = INNER.map((p) => {
    const row = el("div", "weight-row");
    const name = el("span", "weight-name");
    const bar = el("span", "weight-bar");
    const fill = el("i");
    bar.append(fill);
    row.append(name, bar);
    bars.append(row);
    return { p, name, fill };
  });
  const jumps = el("p", "hint weight-jump");
  const update = () => {
    const kg = Number(slider.value);
    label.textContent = tx.weightLabel(kg);
    for (const { p, name, fill } of rows) {
      const w = weightOn(kg, p.id);
      name.textContent = tx.weightRow(tx.names[p.id], round1(w).toLocaleString(lang, { maximumFractionDigits: 1 }));
      fill.style.width = `${(w / (kg * 1.0)) * 100}%`;
    }
    jumps.textContent = `${tx.jump(Math.round(jumpOn(50, "mars")), Math.round(jumpOn(50, "venus")))} ${tx.jumpNote}`; // Mercury and Mars have the same gravity (3.7)
  };
  slider.addEventListener("input", update);
  update();
  weight.append(slider, label, bars, jumps, jumpPart(lang, tx));

  root.append(compare, sort, guess, weight);
  return root;
}
