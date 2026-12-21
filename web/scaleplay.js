// "Small bodies, scale and distances" step of the learning path Our Solar System, made to play with (the phase "play", see widgetOf in
// learn.js): 1) a journey with the light: a flash leaves the Sun and passes the planets, the distances true to each other; 2) the Solar
// System as a model: the Sun as a ball of a size the visitor picks, and how big and far the rest would be; 3) a sorting puzzle by distance;
// 4) four guesses with a slider (guess.js).
// Sources, read in December 2026. NASA Planetary Fact Sheet (13 November 2026): mean distances from the Sun in million km (Mercury 57.9,
// Venus 108.2, Earth 149.6, Mars 228.0, Jupiter 778.5, Saturn 1,432, Uranus 2,867, Neptune 4,515), Earth 12,756 km across. NASA Pluto
// Fact Sheet: semimajor axis 5,869.7 million km. NASA Sun Fact Sheet: mean radius 695,700 km. NASA Moon Fact Sheet: 384,400 km. NASA Science:
// Ceres 413 million km from the Sun (2.8 au); 1.1 to 1.9 million asteroids larger than 1 km in the belt between Mars and Jupiter. The speed
// of light is 299,792.458 km/s (exact, by the definition of the metre); a light year is the distance light goes in a Julian year (365.25
// days). Proxima Centauri: 4.2 light years (as in the text of the next step). Nothing is stored or sent anywhere. The pure parts are tested
// in tests/scaleplay.test.mjs.

import { guessGame } from "./guess.js";

export const C_KM_S = 299792.458;
export const LIGHT_YEAR_KM = C_KM_S * 365.25 * 86400;
export const SUN_KM = 2 * 695700;
export const EARTH_KM = 12756;
export const BODIES = [
  { id: "mercury", distance: 57.9 },
  { id: "venus", distance: 108.2 },
  { id: "earth", distance: 149.6 },
  { id: "mars", distance: 228.0 },
  { id: "ceres", distance: 413 },
  { id: "jupiter", distance: 778.5, diameter: 142984 },
  { id: "saturn", distance: 1432 },
  { id: "uranus", distance: 2867 },
  { id: "neptune", distance: 4515 },
  { id: "pluto", distance: 5869.7 },
];
const byId = (id) => BODIES.find((b) => b.id === id);
export const lightSeconds = (millionKm) => (millionKm * 1e6) / C_KM_S;
// the model: the Sun as a ball of sunCm centimetres; a size or distance in km becomes metres in the model
export const modelMetres = (km, sunCm) => (km / SUN_KM) * (sunCm / 100);
export const PROXIMA_KM = 4.2 * LIGHT_YEAR_KM;
export const ROUNDS = { near: ["ceres", "mars", "jupiter", "earth"], far: ["pluto", "neptune", "saturn", "uranus"] };
export const byDistance = (ids) => [...ids].sort((a, b) => byId(a).distance - byId(b).distance);

// 1 h 3 min, 8 min 19 s
export function lightTime(seconds, lang) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  const u = { de: { h: "Std.", m: "Min.", s: "Sek." }, ja: { h: "時間", m: "分", s: "秒" }, bg: { h: "ч", m: "мин", s: "с" } }[lang] ?? { h: "h", m: "min", s: "s" };
  if (h) return `${h} ${u.h} ${m} ${u.m}`;
  if (m) return `${m} ${u.m} ${s} ${u.s}`;
  return `${s} ${u.s}`;
}

const TEXT = {
  en: {
    names: { mercury: "Mercury", venus: "Venus", earth: "Earth", mars: "Mars", ceres: "Ceres", jupiter: "Jupiter", saturn: "Saturn", uranus: "Uranus", neptune: "Neptune", pluto: "Pluto" },
    lightTitle: "A journey with the light",
    lightHint: "A flash leaves the Sun. The distances are true to each other: the four inner planets crowd close to the Sun. Here 1 second is 20 minutes.",
    lightGo: "Send the light again",
    lightClock: (t) => `The light has been on its way for ${t}`,
    arrived: (name, t) => `${name}: ${t}`,
    modelTitle: "The Solar System as a model",
    modelHint: "Pick the size of the Sun. The rest follows in the same scale.",
    modelSun: (cm) => `The Sun: a ball ${cm} cm across`,
    model: {
      earth: (size, far) => `The Earth: ${size}, ${far} away`,
      jupiter: (size, far) => `Jupiter: ${size}, ${far} away`,
      neptune: (far) => `Neptune: ${far} away`,
      proxima: (far) => `The next star, Proxima Centauri: ${far} away`,
    },
    sortTitle: "Near or far?",
    sortHint: "Tap them one after the other, from the closest to the Sun to the farthest.",
    sortAsk: { near: "Between the Earth and Jupiter", far: "Far out" },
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
        sunLight: "How many minutes does sunlight take to reach the Earth?",
        neptuneLight: "How many hours does sunlight take to reach Neptune?",
        earthsToMoon: "How many Earths would fit in a row between the Earth and the Moon?",
        asteroids: "How many asteroids larger than 1 km are in the belt between Mars and Jupiter?",
      },
      real: {
        sunLight: "A good 8 minutes (8 min 19 s on average).",
        neptuneLight: "About 4 hours (4 h 11 min on average).",
        earthsToMoon: "About 30 (384,400 km against 12,756 km).",
        asteroids: "NASA estimates 1.1 to 1.9 million, plus millions of smaller ones.",
      },
      units: { sunLight: (v) => `${v} min`, neptuneLight: (v) => `${v} h`, earthsToMoon: (v) => `${v}`, asteroids: (v) => v.toLocaleString("en") },
    },
  },
  de: {
    names: { mercury: "Merkur", venus: "Venus", earth: "Erde", mars: "Mars", ceres: "Ceres", jupiter: "Jupiter", saturn: "Saturn", uranus: "Uranus", neptune: "Neptun", pluto: "Pluto" },
    lightTitle: "Eine Reise mit dem Licht",
    lightHint: "Ein Lichtblitz verlässt die Sonne. Die Abstände stimmen zueinander: Die vier inneren Planeten drängen sich nah an der Sonne. Hier ist 1 Sekunde 20 Minuten.",
    lightGo: "Licht nochmal losschicken",
    lightClock: (t) => `Das Licht ist seit ${t} unterwegs`,
    arrived: (name, t) => `${name}: ${t}`,
    modelTitle: "Das Sonnensystem als Modell",
    modelHint: "Wähle die Größe der Sonne. Alles andere folgt im selben Maßstab.",
    modelSun: (cm) => `Die Sonne: eine Kugel von ${cm} cm`,
    model: {
      earth: (size, far) => `Die Erde: ${size}, ${far} entfernt`,
      jupiter: (size, far) => `Jupiter: ${size}, ${far} entfernt`,
      neptune: (far) => `Neptun: ${far} entfernt`,
      proxima: (far) => `Der nächste Stern, Proxima Centauri: ${far} entfernt`,
    },
    sortTitle: "Nah oder fern?",
    sortHint: "Tippe sie nacheinander an, vom nächsten an der Sonne zum fernsten.",
    sortAsk: { near: "Zwischen Erde und Jupiter", far: "Weit draußen" },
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
        sunLight: "Wie viele Minuten braucht das Sonnenlicht bis zur Erde?",
        neptuneLight: "Wie viele Stunden braucht das Sonnenlicht bis zum Neptun?",
        earthsToMoon: "Wie viele Erden passen in einer Reihe zwischen Erde und Mond?",
        asteroids: "Wie viele Asteroiden größer als 1 km gibt es im Gürtel zwischen Mars und Jupiter?",
      },
      real: {
        sunLight: "Gut 8 Minuten (im Mittel 8 Min. 19 Sek.).",
        neptuneLight: "Etwa 4 Stunden (im Mittel 4 Std. 11 Min.).",
        earthsToMoon: "Etwa 30 (384.400 km gegen 12.756 km).",
        asteroids: "Die NASA schätzt 1,1 bis 1,9 Millionen, dazu Millionen kleinere.",
      },
      units: { sunLight: (v) => `${String(v).replace(".", ",")} Min.`, neptuneLight: (v) => `${String(v).replace(".", ",")} Std.`, earthsToMoon: (v) => `${v}`, asteroids: (v) => v.toLocaleString("de") },
    },
  },
  ja: {
    names: { mercury: "水星", venus: "金星", earth: "地球", mars: "火星", ceres: "ケレス", jupiter: "木星", saturn: "土星", uranus: "天王星", neptune: "海王星", pluto: "冥王星" },
    lightTitle: "光と一緒に旅をする",
    lightHint: "光の閃きが太陽を出発します。距離どうしの比率は正確です。内側の4つの惑星は太陽のすぐ近くに集まっています。ここでは1秒が20分です。",
    lightGo: "もう一度光を送る",
    lightClock: (t) => `光が進んでいる時間：${t}`,
    arrived: (name, t) => `${name}：${t}`,
    modelTitle: "太陽系の模型",
    modelHint: "太陽の大きさを選ぼう。ほかは同じ縮尺で決まります。",
    modelSun: (cm) => `太陽：直径${cm} cmの球`,
    model: {
      earth: (size, far) => `地球：${size}、${far}先`,
      jupiter: (size, far) => `木星：${size}、${far}先`,
      neptune: (far) => `海王星：${far}先`,
      proxima: (far) => `次の恒星、プロキシマ・ケンタウリ：${far}先`,
    },
    sortTitle: "近い？遠い？",
    sortHint: "太陽に近いものから遠いものへ、順番にタップしよう。",
    sortAsk: { near: "地球と木星の間", far: "ずっと外側" },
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
        sunLight: "太陽の光が地球に届くまで何分かかる？",
        neptuneLight: "太陽の光が海王星に届くまで何時間かかる？",
        earthsToMoon: "地球と月の間に地球はいくつ並ぶ？",
        asteroids: "火星と木星の間の小惑星帯に、1 kmより大きい小惑星はいくつある？",
      },
      real: {
        sunLight: "8分ちょっと（平均8分19秒）。",
        neptuneLight: "約4時間（平均4時間11分）。",
        earthsToMoon: "約30個（384,400 kmに対して12,756 km）。",
        asteroids: "NASAの推定では110万から190万個、さらに小さなものが何百万個もあります。",
      },
      units: { sunLight: (v) => `${v}分`, neptuneLight: (v) => `${v}時間`, earthsToMoon: (v) => `${v}`, asteroids: (v) => v.toLocaleString("ja") },
    },
  },
  bg: {
    names: { mercury: "Меркурий", venus: "Венера", earth: "Земя", mars: "Марс", ceres: "Церера", jupiter: "Юпитер", saturn: "Сатурн", uranus: "Уран", neptune: "Нептун", pluto: "Плутон" },
    lightTitle: "Пътуване със светлината",
    lightHint: "Светкавица напуска Слънцето. Разстоянията са верни едно спрямо друго: четирите вътрешни планети се тълпят близо до Слънцето. Тук 1 секунда е 20 минути.",
    lightGo: "Изпрати светлината отново",
    lightClock: (t) => `Светлината е на път от ${t}`,
    arrived: (name, t) => `${name}: ${t}`,
    modelTitle: "Слънчевата система като модел",
    modelHint: "Избери размера на Слънцето. Останалото следва в същия мащаб.",
    modelSun: (cm) => `Слънцето: топка с диаметър ${cm} cm`,
    model: {
      earth: (size, far) => `Земята: ${size}, на ${far}`,
      jupiter: (size, far) => `Юпитер: ${size}, на ${far}`,
      neptune: (far) => `Нептун: на ${far}`,
      proxima: (far) => `Следващата звезда, Проксима Кентавър: на ${far}`,
    },
    sortTitle: "Близо или далеч?",
    sortHint: "Докосни ги едно след друго, от най-близкото до Слънцето до най-далечното.",
    sortAsk: { near: "Между Земята и Юпитер", far: "Далеч навън" },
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
        sunLight: "За колко минути слънчевата светлина стига до Земята?",
        neptuneLight: "За колко часа слънчевата светлина стига до Нептун?",
        earthsToMoon: "Колко Земи биха се наредили между Земята и Луната?",
        asteroids: "Колко астероида, по-големи от 1 km, има в пояса между Марс и Юпитер?",
      },
      real: {
        sunLight: "Малко над 8 минути (средно 8 мин 19 с).",
        neptuneLight: "Около 4 часа (средно 4 ч 11 мин).",
        earthsToMoon: "Около 30 (384 400 km срещу 12 756 km).",
        asteroids: "НАСА изчислява от 1,1 до 1,9 милиона, плюс милиони по-малки.",
      },
      units: { sunLight: (v) => `${String(v).replace(".", ",")} мин`, neptuneLight: (v) => `${String(v).replace(".", ",")} ч`, earthsToMoon: (v) => `${v}`, asteroids: (v) => v.toLocaleString("bg") },
    },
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
const COLOUR = { mercury: "#b5a8a0", venus: "#e8c878", earth: "#4a8fd0", mars: "#d1603d", ceres: "#9a9a9a", jupiter: "#d9b38c", saturn: "#e6d3a3", uranus: "#9fe3e8", neptune: "#4b70dd", pluto: "#c8a888" };
const SECONDS_PER_SECOND = 20 * 60; // light seconds shown in one second

// a length in metres, in the most readable unit
export function niceLength(m, lang) {
  const n = (v, d) => v.toLocaleString(lang, { maximumFractionDigits: d });
  if (m < 0.01) return `${n(m * 1000, 1)} mm`;
  if (m < 1) return `${n(m * 100, 1)} cm`;
  if (m < 1000) return `${n(m, m < 10 ? 1 : 0)} m`;
  return `${n(m / 1000, m < 10000 ? 1 : 0)} km`;
}

function lightPart(lang, tx) {
  const part = el("div", "sun-part");
  part.append(el("h4", "", tx.lightTitle), el("p", "hint", tx.lightHint));
  const W = 320;
  const H = 150;
  const SCALE = Math.min(2, window.devicePixelRatio || 1);
  const canvas = el("canvas", "sun-canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  canvas.style.aspectRatio = `${W} / ${H}`;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", tx.lightTitle);
  const ctx = canvas.getContext("2d");
  const clock = el("p", "sun-count");
  const log = el("ul", "inner-facts light-log");
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const X0 = 14;
  const X1 = W - 14;
  const far = BODIES[BODIES.length - 1].distance;
  const xOf = (d) => X0 + ((X1 - X0) * d) / far;
  const planets = BODIES.filter((b) => b.id !== "ceres");
  let t0 = performance.now();
  let reached = 0;
  const end = lightSeconds(far);
  const draw = (now) => {
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.fillStyle = "#05070d";
    ctx.fillRect(0, 0, W, H);
    const light = still ? end : Math.min(end, ((now - t0) / 1000) * SECONDS_PER_SECOND);
    const y = H / 2;
    ctx.strokeStyle = "rgba(138, 162, 200, 0.3)";
    ctx.beginPath();
    ctx.moveTo(X0, y);
    ctx.lineTo(X1, y);
    ctx.stroke();
    const front = X0 + ((X1 - X0) * (light * C_KM_S)) / (far * 1e6);
    const glow = ctx.createLinearGradient(X0, 0, front, 0);
    glow.addColorStop(0, "rgba(255, 220, 120, 0.05)");
    glow.addColorStop(1, "rgba(255, 230, 150, 0.6)");
    ctx.fillStyle = glow;
    ctx.fillRect(X0, y - 2, Math.max(0, front - X0), 4);
    ctx.fillStyle = "#ffd25a";
    ctx.beginPath();
    ctx.arc(X0, y, 7, 0, Math.PI * 2);
    ctx.fill();
    planets.forEach((b, i) => {
      const x = xOf(b.distance);
      const lit = light >= lightSeconds(b.distance);
      ctx.fillStyle = lit ? COLOUR[b.id] : "rgba(150, 150, 150, 0.45)";
      ctx.beginPath();
      ctx.arc(x, y, lit ? 3.5 : 2.5, 0, Math.PI * 2);
      ctx.fill();
      if (b.distance > 300 || b.id === "earth") {
        ctx.fillStyle = lit ? "#e8eef8" : "rgba(232, 238, 248, 0.45)";
        ctx.font = "10px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(tx.names[b.id], x, i % 2 ? y - 12 : y + 20);
      }
    });
    clock.textContent = tx.lightClock(lightTime(light, lang));
    const now_reached = planets.filter((b) => light >= lightSeconds(b.distance)).length;
    if (now_reached !== reached) {
      reached = now_reached;
      log.replaceChildren(...planets.slice(0, reached).map((b) => el("li", "", tx.arrived(tx.names[b.id], lightTime(lightSeconds(b.distance), lang)))));
    }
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
  part.append(canvas, clock, button("uni-primary", tx.lightGo, () => ((t0 = performance.now()), (reached = -1))), log);
  return part;
}

function modelPart(lang, tx) {
  const part = el("div", "sun-part");
  part.append(el("h4", "", tx.modelTitle), el("p", "hint", tx.modelHint));
  const slider = el("input", "sun-slider");
  slider.type = "range";
  slider.min = "5";
  slider.max = "100";
  slider.value = "30";
  slider.setAttribute("aria-label", tx.modelTitle);
  const label = el("strong", "sun-value");
  const list = el("ul", "inner-facts");
  const update = () => {
    const cm = Number(slider.value);
    label.textContent = tx.modelSun(cm);
    const L = (m) => niceLength(m, lang);
    const km = (id) => byId(id).distance * 1e6;
    list.replaceChildren(
      el("li", "", tx.model.earth(L(modelMetres(EARTH_KM, cm)), L(modelMetres(km("earth"), cm)))),
      el("li", "", tx.model.jupiter(L(modelMetres(byId("jupiter").diameter, cm)), L(modelMetres(km("jupiter"), cm)))),
      el("li", "", tx.model.neptune(L(modelMetres(km("neptune"), cm)))),
      el("li", "", tx.model.proxima(L(modelMetres(PROXIMA_KM, cm))))
    );
  };
  slider.addEventListener("input", update);
  update();
  part.append(slider, label, list);
  return part;
}

export function scaleWidget(lang, { show } = {}) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");

  // 3) the sorting puzzle
  const sort = el("div", "sun-part");
  sort.append(el("h4", "", tx.sortTitle), el("p", "hint", tx.sortHint));
  const sortStage = el("div", "sun-stage");
  sort.append(sortStage);
  const rounds = ["near", "far"];
  let round = 0;
  let placed = [];
  const showSort = () => {
    sortStage.replaceChildren();
    if (round >= rounds.length) {
      sortStage.append(el("p", "sun-score", tx.sortDone), button("uni-link", tx.sortAgain, () => ((round = 0), (placed = []), showSort())));
      return;
    }
    const key = rounds[round];
    const right = byDistance(ROUNDS[key]);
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
      const MIO = { de: "Mio. km", ja: "百万km", bg: "млн. km" };
      const mio = (v) => `${v.toLocaleString(lang, { maximumFractionDigits: 1 })} ${MIO[lang] ?? "million km"}`;
      if (ok) answer.append(` ${right.map((id) => `${tx.names[id]} ${mio(byId(id).distance)}`).join(" · ")}`);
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

  // 4) four guesses
  const g = tx.guess;
  const guess = guessGame({
    text: { title: g.title, ask: g.ask, next: g.next, again: g.again, verdict: g.verdict, score: g.score },
    items: [
      { id: "sunLight", question: g.q.sunLight, min: 0.1, max: 1000, log: true, step: 0.1, real: 8.3, tight: 0.1, near: 0.4, show: g.units.sunLight, realText: g.real.sunLight },
      { id: "neptuneLight", question: g.q.neptuneLight, min: 0.1, max: 1000, log: true, step: 0.1, real: 4.2, tight: 0.1, near: 0.4, show: g.units.neptuneLight, realText: g.real.neptuneLight },
      { id: "earthsToMoon", question: g.q.earthsToMoon, min: 1, max: 1000, log: true, real: 30, tight: 0.1, near: 0.4, show: g.units.earthsToMoon, realText: g.real.earthsToMoon },
      { id: "asteroids", question: g.q.asteroids, min: 100, max: 100000000, log: true, step: 100, real: 1500000, tight: 0.3, near: 0.7, show: g.units.asteroids, realText: g.real.asteroids },
    ],
  });

  root.append(lightPart(lang, tx), modelPart(lang, tx), sort, guess);
  return root;
}
