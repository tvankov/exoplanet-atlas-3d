// "Moons and dwarf planets" step of the learning path Our Solar System, made to play with (the phase "play", see widgetOf in learn.js):
// 1) six famous moons, with a card each (and buttons for 3D: main.js EXHIBITS.moonsizes and moonlock); 2) a sorting puzzle by size;
// 3) four guesses with a slider (guess.js); 4) "why do we always see the same side?": the Moon going round the Earth, once turning once
// per orbit as it really does, once without turning.
// Sources, read in December 2026. NASA Moon Fact Sheet (nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html): mean radius 1,737.4 km
// (so about 3,475 km across), mean distance 384,400 km, one orbit and one turn 27.32 days. NASA Science (science.nasa.gov, facts of each
// moon and dwarf planet): Ganymede about 5,260 km, the largest moon, bigger than Mercury and Pluto; Titan a radius of about 2,575 km (about
// 5,150 km across), the only moon with a thick air (about 95 % nitrogen, 5 % methane); Europa about 3,100 km, strong evidence for a salt water
// ocean under the ice, still to be confirmed; Io a bit larger than our Moon, the most volcanic world of the Solar System with hundreds of
// volcanoes (NASA gives no diameter in km on its pages); Triton about 2,700 km, the only large moon that goes round against the turn of its
// planet; Pluto 2,377 km, five known moons, Charon about half its size, a dwarf planet since 2006 (IAU); Mercury 4,879 km (NASA Planetary Fact
// Sheet); Jupiter 95 known moons (the fact sheet, 13 November 2026). The same side: the Earth's pull raised bulges on the young Moon, the
// kneading slowed its turn until one turn took as long as one orbit (NASA, tidal locking). Nothing is stored or sent anywhere.
// The pure parts are tested in tests/moonplay.test.mjs.

import { guessGame } from "./guess.js";

export const MOONS = [
  { id: "moon", planet: "earth", diameter: 3475 },
  { id: "ganymede", planet: "jupiter", diameter: 5260 },
  { id: "titan", planet: "saturn", diameter: 5150 },
  { id: "europa", planet: "jupiter", diameter: 3100 },
  { id: "io", planet: "jupiter", diameter: null }, // NASA: "a bit larger than Earth's Moon", no number in km
  { id: "triton", planet: "neptune", diameter: 2700 },
];
const SIZE = { ...Object.fromEntries(MOONS.map((m) => [m.id, m.diameter])), mercury: 4879 };
// the sorting puzzle: two rounds, each four bodies by size
export const ROUNDS = {
  big: ["moon", "mercury", "titan", "ganymede"],
  small: ["triton", "europa", "moon", "titan"],
};
export const sortedBySize = (ids) => [...ids].sort((a, b) => SIZE[a] - SIZE[b]);
// where the marked side of the Moon points, as an angle, after it has gone round the Earth by the angle a (locked: it turns once per orbit)
export const markAngle = (a, locked) => (locked ? a + Math.PI : 0);

const TEXT = {
  en: {
    names: { moon: "Moon", ganymede: "Ganymede", titan: "Titan", europa: "Europa", io: "Io", triton: "Triton", mercury: "Mercury" },
    planets: { earth: "the Earth", jupiter: "Jupiter", saturn: "Saturn", neptune: "Neptune" },
    compareTitle: "Six famous moons",
    compareHint: "Tap a moon. The numbers are from NASA.",
    facts: {
      moon: "Our Moon. It takes 27.3 days to go round the Earth and turns once in the same time: so it always shows us the same side.",
      ganymede: "The largest moon of the Solar System, bigger than the planet Mercury and the dwarf planet Pluto.",
      titan: "The only moon with a thick air: about 95 % nitrogen and 5 % methane.",
      europa: "Under its ice there is very probably an ocean of salt water. The evidence is strong, but a future mission still has to confirm it.",
      io: "The most volcanic world of the Solar System, with hundreds of volcanoes. A bit larger than our Moon.",
      triton: "The only large moon that goes round its planet against the planet's turn.",
    },
    labels: { planet: "Goes round", diameter: "Diameter" },
    value: { diameter: (v) => (v ? `about ${v.toLocaleString("en")} km` : "a bit larger than our Moon") },
    sizes3d: "Moons and Mercury side by side in 3D",
    lock3d: "The same side in 3D",
    sortTitle: "Who is bigger?",
    sortHint: "Tap them one after the other, from the smallest to the biggest.",
    sortAsk: { big: "Moons and a planet", small: "Four moons" },
    sortRight: "Right!",
    sortWrong: "Not quite. Try again.",
    sortAgain: "Start again",
    sortNext: "Next puzzle",
    sortDone: "Both puzzles solved. Ganymede and Titan are bigger than the planet Mercury.",
    guess: {
      title: "First guess, then find out",
      ask: "Guess",
      next: "Next question",
      again: "Guess again",
      verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." },
      score: (n, all) => `You were close on ${n} of ${all}.`,
      q: {
        moonFar: "How far away is the Moon, in km?",
        moonMonth: "How many days does the Moon take to go once round the Earth?",
        jupiterMoons: "How many known moons does Jupiter have?",
        plutoYear: "In which year did Pluto become a dwarf planet?",
      },
      real: {
        moonFar: "About 384,400 km on average.",
        moonMonth: "27.3 days. In the same time it turns once.",
        jupiterMoons: "95 (NASA fact sheet, November 2026).",
        plutoYear: "2006, by a vote of the International Astronomical Union (IAU).",
      },
      units: { moonFar: (v) => `${v.toLocaleString("en")} km`, moonMonth: (v) => `${v} days`, jupiterMoons: (v) => `${v} moons`, plutoYear: (v) => `${v}` },
    },
    sideTitle: "Why do we always see the same side?",
    sideHint: "The orange mark is one place on the Moon. Watch where it points. A drawing, not to scale.",
    locked: "As it really is: one turn per orbit",
    free: "Without turning",
    lockedText: "The mark always points to the Earth: we always see the same side.",
    freeText: "Without turning, the mark would point away from us half the time: we would also see the far side.",
  },
  de: {
    names: { moon: "Mond", ganymede: "Ganymed", titan: "Titan", europa: "Europa", io: "Io", triton: "Triton", mercury: "Merkur" },
    planets: { earth: "die Erde", jupiter: "den Jupiter", saturn: "den Saturn", neptune: "den Neptun" },
    compareTitle: "Sechs berühmte Monde",
    compareHint: "Tippe einen Mond an. Die Zahlen sind von der NASA.",
    facts: {
      moon: "Unser Mond. Er braucht 27,3 Tage für einen Umlauf um die Erde und dreht sich in derselben Zeit einmal: Darum zeigt er uns immer dieselbe Seite.",
      ganymede: "Der größte Mond des Sonnensystems, größer als der Planet Merkur und der Zwergplanet Pluto.",
      titan: "Der einzige Mond mit einer dichten Lufthülle: etwa 95 % Stickstoff und 5 % Methan.",
      europa: "Unter seinem Eis liegt sehr wahrscheinlich ein Ozean aus Salzwasser. Die Hinweise sind stark, bestätigen muss es aber noch eine künftige Mission.",
      io: "Die vulkanisch aktivste Welt des Sonnensystems, mit Hunderten Vulkanen. Etwas größer als unser Mond.",
      triton: "Der einzige große Mond, der seinen Planeten gegen dessen Drehrichtung umkreist.",
    },
    labels: { planet: "Umkreist", diameter: "Durchmesser" },
    value: { diameter: (v) => (v ? `etwa ${v.toLocaleString("de")} km` : "etwas größer als unser Mond") },
    sizes3d: "Monde und Merkur nebeneinander in 3D",
    lock3d: "Immer dieselbe Seite in 3D",
    sortTitle: "Wer ist größer?",
    sortHint: "Tippe sie nacheinander an, vom kleinsten zum größten.",
    sortAsk: { big: "Monde und ein Planet", small: "Vier Monde" },
    sortRight: "Richtig!",
    sortWrong: "Nicht ganz. Versuch es nochmal.",
    sortAgain: "Von vorn",
    sortNext: "Nächstes Rätsel",
    sortDone: "Beide Rätsel gelöst. Ganymed und Titan sind größer als der Planet Merkur.",
    guess: {
      title: "Erst raten, dann erfahren",
      ask: "Raten",
      next: "Nächste Frage",
      again: "Nochmal raten",
      verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." },
      score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.`,
      q: {
        moonFar: "Wie weit ist der Mond entfernt, in km?",
        moonMonth: "Wie viele Tage braucht der Mond für einen Umlauf um die Erde?",
        jupiterMoons: "Wie viele bekannte Monde hat der Jupiter?",
        plutoYear: "In welchem Jahr wurde Pluto zum Zwergplaneten?",
      },
      real: {
        moonFar: "Im Mittel etwa 384.400 km.",
        moonMonth: "27,3 Tage. In derselben Zeit dreht er sich einmal.",
        jupiterMoons: "95 (NASA Faktenblatt, November 2026).",
        plutoYear: "2006, durch eine Abstimmung der Internationalen Astronomischen Union (IAU).",
      },
      units: { moonFar: (v) => `${v.toLocaleString("de")} km`, moonMonth: (v) => `${String(v).replace(".", ",")} Tage`, jupiterMoons: (v) => `${v} Monde`, plutoYear: (v) => `${v}` },
    },
    sideTitle: "Warum sehen wir immer dieselbe Seite?",
    sideHint: "Der orange Punkt ist eine Stelle auf dem Mond. Achte darauf, wohin er zeigt. Eine Zeichnung, nicht maßstabsgetreu.",
    locked: "Wie in echt: eine Drehung pro Umlauf",
    free: "Ohne Drehung",
    lockedText: "Der Punkt zeigt immer zur Erde: Wir sehen immer dieselbe Seite.",
    freeText: "Ohne Drehung zeigte der Punkt die Hälfte der Zeit von uns weg: Wir sähen auch die Rückseite.",
  },
  ja: {
    names: { moon: "月", ganymede: "ガニメデ", titan: "タイタン", europa: "エウロパ", io: "イオ", triton: "トリトン", mercury: "水星" },
    planets: { earth: "地球", jupiter: "木星", saturn: "土星", neptune: "海王星" },
    compareTitle: "6つの有名な衛星",
    compareHint: "衛星をタップしよう。数値はNASAによります。",
    facts: {
      moon: "私たちの月。地球を27.3日で1周し、同じ時間で1回自転します。だからいつも同じ面を私たちに向けています。",
      ganymede: "太陽系最大の衛星で、惑星の水星や準惑星の冥王星より大きいのです。",
      titan: "厚い大気を持つ唯一の衛星です。約95 %が窒素、5 %がメタンです。",
      europa: "氷の下には、おそらく塩水の海があります。証拠は強力ですが、将来の探査で確かめる必要があります。",
      io: "太陽系で最も火山活動の活発な世界で、何百もの火山があります。月より少し大きいです。",
      triton: "惑星の自転と逆向きに惑星を回る、唯一の大きな衛星です。",
    },
    labels: { planet: "回っている天体", diameter: "直径" },
    value: { diameter: (v) => (v ? `約${v.toLocaleString("ja")} km` : "月より少し大きい") },
    sizes3d: "衛星と水星を3Dで並べて",
    lock3d: "いつも同じ面：3Dで",
    sortTitle: "どちらが大きい？",
    sortHint: "小さいものから大きいものへ、順番にタップしよう。",
    sortAsk: { big: "衛星と惑星", small: "4つの衛星" },
    sortRight: "正解！",
    sortWrong: "少し違います。もう一度。",
    sortAgain: "やり直す",
    sortNext: "次のパズル",
    sortDone: "2つのパズルを解きました。ガニメデとタイタンは惑星の水星より大きいのです。",
    guess: {
      title: "まず予想して、それから確かめよう",
      ask: "予想する",
      next: "次の質問",
      again: "もう一度予想する",
      verdict: { tight: "ほぼぴったり！", near: "おしい。", far: "大きく外れ。" },
      score: (n, all) => `${all}問中${n}問で近い答えでした。`,
      q: {
        moonFar: "月までの距離は何km？",
        moonMonth: "月が地球を1周するのに何日かかる？",
        jupiterMoons: "木星の既知の衛星はいくつ？",
        plutoYear: "冥王星が準惑星になったのは何年？",
      },
      real: {
        moonFar: "平均約384,400 km。",
        moonMonth: "27.3日。同じ時間で1回自転します。",
        jupiterMoons: "95個（NASAファクトシート、2026年11月）。",
        plutoYear: "2006年、国際天文学連合（IAU）の投票によって。",
      },
      units: { moonFar: (v) => `${v.toLocaleString("ja")} km`, moonMonth: (v) => `${v}日`, jupiterMoons: (v) => `衛星${v}個`, plutoYear: (v) => `${v}年` },
    },
    sideTitle: "なぜいつも同じ面が見えるの？",
    sideHint: "オレンジの印は月の上の1つの場所です。どこを向くか見てみよう。絵なので縮尺どおりではありません。",
    locked: "実際のとおり：1周で1回自転",
    free: "自転しなかったら",
    lockedText: "印はいつも地球を向いています。だからいつも同じ面が見えます。",
    freeText: "自転しなければ、印は半分の時間は私たちと反対を向きます。裏側も見えることになります。",
  },
  bg: {
    names: { moon: "Луна", ganymede: "Ганимед", titan: "Титан", europa: "Европа", io: "Йо", triton: "Тритон", mercury: "Меркурий" },
    planets: { earth: "Земята", jupiter: "Юпитер", saturn: "Сатурн", neptune: "Нептун" },
    compareTitle: "Шест известни луни",
    compareHint: "Докосни луна. Числата са от НАСА.",
    facts: {
      moon: "Нашата Луна. Обикаля Земята за 27,3 дни и се завърта веднъж за същото време: затова винаги ни показва една и съща страна.",
      ganymede: "Най-голямата луна в Слънчевата система, по-голяма от планетата Меркурий и от планетата джудже Плутон.",
      titan: "Единствената луна с гъст въздух: около 95 % азот и 5 % метан.",
      europa: "Под леда ѝ много вероятно има океан от солена вода. Доказателствата са силни, но бъдеща мисия трябва да го потвърди.",
      io: "Най-вулканичният свят в Слънчевата система, със стотици вулкани. Малко по-голяма от нашата Луна.",
      triton: "Единствената голяма луна, която обикаля планетата си обратно на въртенето ѝ.",
    },
    labels: { planet: "Обикаля", diameter: "Диаметър" },
    value: { diameter: (v) => (v ? `около ${v.toLocaleString("bg")} km` : "малко по-голяма от нашата Луна") },
    sizes3d: "Луните и Меркурий един до друг в 3D",
    lock3d: "Една и съща страна в 3D",
    sortTitle: "Кой е по-голям?",
    sortHint: "Докосни ги едно след друго, от най-малкото до най-голямото.",
    sortAsk: { big: "Луни и една планета", small: "Четири луни" },
    sortRight: "Вярно!",
    sortWrong: "Не съвсем. Опитай пак.",
    sortAgain: "Започни отначало",
    sortNext: "Следващ пъзел",
    sortDone: "И двата пъзела са решени. Ганимед и Титан са по-големи от планетата Меркурий.",
    guess: {
      title: "Първо познай, после разбери",
      ask: "Познай",
      next: "Следващ въпрос",
      again: "Познай отново",
      verdict: { tight: "Почти точно!", near: "Близо.", far: "Далеч." },
      score: (n, all) => `Беше близо при ${n} от ${all}.`,
      q: {
        moonFar: "Колко далеч е Луната, в km?",
        moonMonth: "За колко дни Луната обикаля веднъж Земята?",
        jupiterMoons: "Колко известни луни има Юпитер?",
        plutoYear: "През коя година Плутон става планета джудже?",
      },
      real: {
        moonFar: "Средно около 384 400 km.",
        moonMonth: "27,3 дни. За същото време тя се завърта веднъж.",
        jupiterMoons: "95 (справочник на НАСА, ноември 2026 г.).",
        plutoYear: "През 2006 г., с гласуване на Международния астрономически съюз (МАС).",
      },
      units: { moonFar: (v) => `${v.toLocaleString("bg")} km`, moonMonth: (v) => `${String(v).replace(".", ",")} дни`, jupiterMoons: (v) => `${v} луни`, plutoYear: (v) => `${v}` },
    },
    sideTitle: "Защо винаги виждаме една и съща страна?",
    sideHint: "Оранжевият знак е едно място на Луната. Гледай накъде сочи. Рисунка, не в мащаб.",
    locked: "Както е в действителност: едно завъртане за една обиколка",
    free: "Без въртене",
    lockedText: "Знакът винаги сочи към Земята: винаги виждаме една и съща страна.",
    freeText: "Без въртене знакът би сочил встрани от нас половината време: щяхме да виждаме и обратната страна.",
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
const COLOUR = { moon: "#c8c8c8", ganymede: "#b8a890", titan: "#e0a850", europa: "#e8dcc8", io: "#e8d050", triton: "#d8c8c8", mercury: "#b5a8a0" };

// 4) the Moon round the Earth, locked or not
function sidePart(tx) {
  const part = el("div", "sun-part");
  part.append(el("h4", "", tx.sideTitle), el("p", "hint", tx.sideHint));
  const W = 320;
  const H = 220;
  const SCALE = Math.min(2, window.devicePixelRatio || 1);
  const canvas = el("canvas", "sun-canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  canvas.style.aspectRatio = `${W} / ${H}`;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", tx.sideTitle);
  const ctx = canvas.getContext("2d");
  const info = el("div", "sun-info");
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let locked = true;
  const t0 = performance.now();
  const draw = (now) => {
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.fillStyle = "#05070d";
    ctx.fillRect(0, 0, W, H);
    const cx = W / 2;
    const cy = H / 2;
    const R = 82;
    ctx.strokeStyle = "rgba(138, 162, 200, 0.35)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const earth = ctx.createRadialGradient(cx - 6, cy - 6, 2, cx, cy, 22);
    earth.addColorStop(0, "#8fc0ff");
    earth.addColorStop(1, "#1d4f9a");
    ctx.fillStyle = earth;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fill();
    const a = still ? 0.6 : ((now - t0) / 1000) * 0.6; // one orbit in about 10 seconds
    const mx = cx + Math.cos(a) * R;
    const my = cy + Math.sin(a) * R;
    ctx.fillStyle = "#c8c8c8";
    ctx.beginPath();
    ctx.arc(mx, my, 13, 0, Math.PI * 2);
    ctx.fill();
    const m = markAngle(a, locked);
    ctx.fillStyle = "#ff9a3c";
    ctx.beginPath();
    ctx.arc(mx + Math.cos(m) * 9, my + Math.sin(m) * 9, 4, 0, Math.PI * 2);
    ctx.fill();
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
  const row = el("div", "sun-layers two");
  const show = () => {
    for (const b of row.children) b.classList.toggle("on", (b.dataset.mode === "locked") === locked);
    const card = el("div", "sun-card");
    card.append(el("p", "", locked ? tx.lockedText : tx.freeText));
    info.replaceChildren(card);
  };
  const lockedButton = button("sun-layer", tx.locked, () => ((locked = true), show()));
  lockedButton.dataset.mode = "locked";
  const freeButton = button("sun-layer", tx.free, () => ((locked = false), show()));
  freeButton.dataset.mode = "free";
  row.append(lockedButton, freeButton);
  const box = el("div", "sun-stagebox");
  box.append(canvas, info);
  part.append(box, row);
  show();
  return part;
}

export function moonWidget(lang, { show } = {}) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");

  // 1) six famous moons
  const compare = el("div", "sun-part");
  compare.append(el("h4", "", tx.compareTitle), el("p", "hint", tx.compareHint));
  const chips = el("div", "sun-layers");
  const card = el("div", "sun-card");
  const pick = (id) => {
    const m = MOONS.find((x) => x.id === id);
    for (const b of chips.children) b.classList.toggle("on", b.dataset.id === id);
    card.replaceChildren(el("strong", "", tx.names[id]), el("p", "", tx.facts[id]));
    const list = el("ul", "inner-facts");
    for (const [label, value] of [[tx.labels.planet, tx.planets[m.planet]], [tx.labels.diameter, tx.value.diameter(m.diameter)]]) {
      const li = el("li");
      li.append(el("span", "", `${label}: `), el("b", "", value));
      list.append(li);
    }
    card.append(list);
  };
  for (const m of MOONS) {
    const b = button("sun-layer", tx.names[m.id], () => pick(m.id));
    b.dataset.id = m.id;
    b.style.borderColor = COLOUR[m.id];
    b.style.setProperty("--c", COLOUR[m.id]);
    chips.append(b);
  }
  pick("moon");
  compare.append(chips, card);
  if (show) compare.append(button("uni-primary sun-3d", tx.sizes3d, () => show("view:moonsizes")), button("uni-primary sun-3d", tx.lock3d, () => show("view:moonlock")));

  // 2) the sorting puzzle
  const sort = el("div", "sun-part");
  sort.append(el("h4", "", tx.sortTitle), el("p", "hint", tx.sortHint));
  const sortStage = el("div", "sun-stage");
  sort.append(sortStage);
  const rounds = ["big", "small"];
  let round = 0;
  let placed = [];
  const showSort = () => {
    sortStage.replaceChildren();
    if (round >= rounds.length) {
      sortStage.append(el("p", "sun-score", tx.sortDone), button("uni-link", tx.sortAgain, () => ((round = 0), (placed = []), showSort())));
      return;
    }
    const key = rounds[round];
    const right = sortedBySize(ROUNDS[key]);
    sortStage.append(el("p", "sun-q", `${round + 1}/${rounds.length} · ${tx.sortAsk[key]}`));
    const slots = el("div", "sort-slots");
    for (let i = 0; i < 4; i++) slots.append(button(`sort-slot${placed[i] ? " full" : ""}`, placed[i] ? `${i + 1}. ${tx.names[placed[i]]}` : String(i + 1), () => placed[i] && ((placed = placed.slice(0, i)), showSort())));
    const pool = el("div", "sun-layers");
    for (const id of ROUNDS[key]) if (!placed.includes(id)) pool.append(button("sun-layer", tx.names[id], () => (placed.push(id), showSort())));
    sortStage.append(slots, pool);
    if (placed.length === 4) {
      const ok = placed.every((id, i) => id === right[i]);
      const answer = el("div", `sun-answer ${ok ? "tight" : "far"}`);
      answer.setAttribute("role", "status");
      answer.append(el("strong", "", ok ? tx.sortRight : tx.sortWrong));
      if (ok) answer.append(` ${right.map((id) => `${tx.names[id]} ${tx.value.diameter(SIZE[id])}`).join(" · ")}`);
      sortStage.append(
        answer,
        button("uni-primary", ok ? tx.sortNext : tx.sortAgain, () => {
          if (ok) round++;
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
      { id: "moonFar", question: g.q.moonFar, min: 1000, max: 10000000, log: true, real: 384400, tight: 0.1, near: 0.4, show: g.units.moonFar, realText: g.real.moonFar },
      { id: "moonMonth", question: g.q.moonMonth, min: 1, max: 365, log: true, real: 27.3, tight: 0.1, near: 0.3, show: g.units.moonMonth, realText: g.real.moonMonth },
      { id: "jupiterMoons", question: g.q.jupiterMoons, min: 1, max: 1000, log: true, real: 95, tight: 0.15, near: 0.5, show: g.units.jupiterMoons, realText: g.real.jupiterMoons },
      { id: "plutoYear", question: g.q.plutoYear, min: 1930, max: 2025, step: 1, real: 2006, tight: 0.0015, near: 0.005, show: g.units.plutoYear, realText: g.real.plutoYear },
    ],
  });

  root.append(compare, sort, guess, sidePart(tx));
  return root;
}
