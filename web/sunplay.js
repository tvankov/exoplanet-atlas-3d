// "The Sun" step of the learning path Our Solar System, made to play with (the piece sits at the top of the step, see widgetOf in learn.js):
// 1) three guesses with a slider (how many Earths fit across the Sun, how long its light needs, how much of the mass of the Solar System it
//    holds): the guess is made first, then the real number comes, so that it is remembered better; 2) a run of the light from the Sun to the
//    Earth in fast motion, with the clock of the real time and the planets on the way at their real distances.
// The numbers are the ones of the step (learn.js, SOURCES.sun: NASA Science, Sun Facts): about 109 Earths across, light about 8 minutes and
// 20 seconds to the Earth, 99.8 % of the mass. The distances of Mercury and Venus are in astronomical units (the Earth is 1), the times
// follow from them (500 seconds for 1 au). Nothing is sent anywhere. The pure parts are tested in tests/sunplay.test.mjs.

import { sunExplore, sunInside, sunEnd } from "./sunworld.js";

export const LIGHT_SECONDS = 500; // 8 minutes and 20 seconds from the Sun to the Earth (NASA Science, Sun Facts)
export const PLANETS = [
  { id: "mercury", au: 0.387 },
  { id: "venus", au: 0.723 },
  { id: "earth", au: 1 },
];

// the three guesses: the range of the slider, the real value, and how close counts as "nearly exact" (tight) and "close" (near), as the share the guess is off
export const GUESSES = [
  { id: "earths", min: 10, max: 1000, log: true, real: 109, tight: 0.1, near: 0.35, unit: "" },
  { id: "light", min: 1, max: 60, log: false, real: LIGHT_SECONDS / 60, tight: 0.1, near: 0.4, unit: "min" },
  { id: "mass", min: 1, max: 100, log: false, real: 99.8, tight: 0.02, near: 0.1, unit: "%" },
];

// the slider (0 to 1000) to a value, and back
export function valueOf(g, slider) {
  const p = slider / 1000;
  const v = g.log ? g.min * Math.pow(g.max / g.min, p) : g.min + (g.max - g.min) * p;
  return g.id === "light" ? Math.round(v * 2) / 2 : Math.round(v);
}
export function sliderOf(g, value) {
  const p = g.log ? Math.log(value / g.min) / Math.log(g.max / g.min) : (value - g.min) / (g.max - g.min);
  return Math.round(Math.min(1, Math.max(0, p)) * 1000);
}
// how far off a guess is, as a share of the real value
export const offBy = (g, guess) => Math.abs(guess - g.real) / g.real;
export function verdict(g, guess) {
  const off = offBy(g, guess);
  return off <= g.tight ? "tight" : off <= g.near ? "near" : "far";
}
// seconds as "8 min 20 s"
export function clock(seconds) {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
// the light after a share (0 to 1) of its way
export const lightAt = (share) => Math.min(1, Math.max(0, share)) * LIGHT_SECONDS;

const TEXT = {
  en: {
    guessTitle: "First guess, then find out",
    q: {
      earths: "How many Earths would fit side by side across the Sun?",
      light: "How long does the light of the Sun need to reach the Earth?",
      mass: "How much of all the mass of the Solar System is in the Sun?",
    },
    units: { earths: (v) => `${v} Earths`, light: (v) => `${v} minutes`, mass: (v) => `${v} %` },
    real: {
      earths: "About 109 Earths.",
      light: "About 8 minutes and 20 seconds.",
      mass: "99.8 %: everything else together is only 0.2 %.",
    },
    ask: "Guess",
    next: "Next question",
    again: "Guess again",
    verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." },
    score: (n) => `You were close on ${n} of 3.`,
    runTitle: "The light runs from the Sun to the Earth",
    runHint: "In fast motion. The clock shows the real time.",
    start: "Send the light",
    restart: "Send it again",
    planets: { mercury: "Mercury", venus: "Venus", earth: "Earth" },
    sun: "Sun",
    arrived: "Arrived after about 8 minutes and 20 seconds. Voyager 1 (17 km/s) would need about 100 days for the same way, worked out from 149.6 million km.",
    clockLabel: "real time",
  },
  de: {
    guessTitle: "Erst raten, dann erfahren",
    q: {
      earths: "Wie viele Erden passen nebeneinander quer durch die Sonne?",
      light: "Wie lange braucht das Licht der Sonne bis zur Erde?",
      mass: "Wie viel der ganzen Masse des Sonnensystems steckt in der Sonne?",
    },
    units: { earths: (v) => `${v} Erden`, light: (v) => `${v} Minuten`, mass: (v) => `${v} %` },
    real: {
      earths: "Etwa 109 Erden.",
      light: "Etwa 8 Minuten und 20 Sekunden.",
      mass: "99,8 %: alles andere zusammen sind nur 0,2 %.",
    },
    ask: "Raten",
    next: "Nächste Frage",
    again: "Nochmal raten",
    verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." },
    score: (n) => `Du lagst bei ${n} von 3 nah dran.`,
    runTitle: "Das Licht läuft von der Sonne zur Erde",
    runHint: "Im Zeitraffer. Die Uhr zeigt die echte Zeit.",
    start: "Licht losschicken",
    restart: "Nochmal schicken",
    planets: { mercury: "Merkur", venus: "Venus", earth: "Erde" },
    sun: "Sonne",
    arrived: "Angekommen nach etwa 8 Minuten und 20 Sekunden. Voyager 1 (17 km/s) bräuchte für denselben Weg rund 100 Tage, gerechnet aus 149,6 Millionen km.",
    clockLabel: "echte Zeit",
  },
  ja: {
    guessTitle: "まず予想して、それから確かめよう",
    q: {
      earths: "太陽の直径には地球がいくつ横に並ぶ？",
      light: "太陽の光が地球に届くまでどれくらいかかる？",
      mass: "太陽系の全質量のうち、どれだけが太陽にある？",
    },
    units: { earths: (v) => `地球${v}個`, light: (v) => `${v}分`, mass: (v) => `${v} %` },
    real: {
      earths: "地球約109個分。",
      light: "約8分20秒。",
      mass: "99.8 %：ほかのすべてを合わせても0.2 %だけです。",
    },
    ask: "予想する",
    next: "次の質問",
    again: "もう一度予想する",
    verdict: { tight: "ほぼぴったり！", near: "おしい。", far: "大きく外れ。" },
    score: (n) => `3問中${n}問で近い答えでした。`,
    runTitle: "光が太陽から地球へ進む",
    runHint: "早送りです。時計は本当の時間を示します。",
    start: "光を送る",
    restart: "もう一度送る",
    planets: { mercury: "水星", venus: "金星", earth: "地球" },
    sun: "太陽",
    arrived: "約8分20秒で到着。ボイジャー1号（秒速17 km）なら同じ道のりに約100日かかります。1億4960万kmから計算しました。",
    clockLabel: "本当の時間",
  },
  bg: {
    guessTitle: "Първо познай, после разбери",
    q: {
      earths: "Колко Земи биха се наредили една до друга през Слънцето?",
      light: "Колко време е нужно на светлината на Слънцето, за да стигне до Земята?",
      mass: "Каква част от цялата маса на Слънчевата система е в Слънцето?",
    },
    units: { earths: (v) => `${v} Земи`, light: (v) => `${v} минути`, mass: (v) => `${v} %` },
    real: {
      earths: "Около 109 Земи.",
      light: "Около 8 минути и 20 секунди.",
      mass: "99,8 %: всичко останало заедно е само 0,2 %.",
    },
    ask: "Познай",
    next: "Следващ въпрос",
    again: "Познай отново",
    verdict: { tight: "Почти точно!", near: "Близо.", far: "Далеч." },
    score: (n) => `Беше близо при ${n} от 3.`,
    runTitle: "Светлината тече от Слънцето до Земята",
    runHint: "На бързи обороти. Часовникът показва истинското време.",
    start: "Изпрати светлината",
    restart: "Изпрати я отново",
    planets: { mercury: "Меркурий", venus: "Венера", earth: "Земя" },
    sun: "Слънце",
    arrived: "Пристигна след около 8 минути и 20 секунди. Вояджър 1 (17 km/s) би имал нужда от около 100 дни за същия път, изчислено от 149,6 милиона km.",
    clockLabel: "истинско време",
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en;

export function sunWidget(lang, { show } = {}) {
  const tx = textOf(lang);
  const el = (tag, cls, content) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (content != null) e.textContent = content;
    return e;
  };
  const root = el("div", "sun-play");

  // 1) the guesses, one after the other
  const guessBox = el("div", "sun-guess");
  guessBox.append(el("h4", "", tx.guessTitle));
  const stage = el("div", "sun-stage");
  guessBox.append(stage);
  let index = 0;
  const hits = [];
  const showGuess = () => {
    stage.replaceChildren();
    if (index >= GUESSES.length) {
      const near = hits.filter((h) => h !== "far").length;
      stage.append(el("p", "sun-score", tx.score(near)));
      const again = el("button", "uni-link", tx.again);
      again.type = "button";
      again.addEventListener("click", () => ((index = 0), (hits.length = 0), showGuess()));
      stage.append(again);
      return;
    }
    const g = GUESSES[index];
    const text = (v) => (lang === "de" || lang === "bg" ? tx.units[g.id](v).replace(".", ",") : tx.units[g.id](v));
    stage.append(el("p", "sun-q", `${index + 1}/${GUESSES.length} · ${tx.q[g.id]}`));
    const slider = el("input", "sun-slider");
    slider.type = "range";
    slider.min = "0";
    slider.max = "1000";
    slider.value = String(sliderOf(g, g.min));
    slider.setAttribute("aria-label", tx.q[g.id]);
    const value = el("strong", "sun-value", text(valueOf(g, Number(slider.value))));
    slider.addEventListener("input", () => (value.textContent = text(valueOf(g, Number(slider.value)))));
    const ask = el("button", "uni-primary", tx.ask);
    ask.type = "button";
    ask.addEventListener("click", () => {
      const guess = valueOf(g, Number(slider.value));
      const v = verdict(g, guess);
      hits.push(v);
      slider.disabled = true;
      ask.remove();
      const answer = el("div", `sun-answer ${v}`);
      answer.setAttribute("role", "status");
      answer.append(el("strong", "", tx.verdict[v]), ` ${text(guess)} · ${tx.real[g.id]}`);
      const next = el("button", "uni-primary", tx.next);
      next.type = "button";
      next.addEventListener("click", () => (index++, showGuess()));
      stage.append(answer, next);
    });
    stage.append(slider, value, ask);
  };
  showGuess();

  // 2) the light run
  const run = el("div", "sun-run");
  run.append(el("h4", "", tx.runTitle), el("p", "hint", tx.runHint));
  const track = el("div", "sun-track");
  const light = el("i", "sun-light");
  track.append(el("span", "sun-body sun", tx.sun));
  for (const p of PLANETS) {
    const mark = el("span", `sun-body ${p.id}`, tx.planets[p.id]);
    mark.style.left = `${p.au * 100}%`;
    mark.dataset.seconds = String(Math.round(p.au * LIGHT_SECONDS));
    track.append(mark);
  }
  track.append(light);
  const time = el("p", "sun-clock");
  const setTime = (seconds) => (time.textContent = `${tx.clockLabel}: ${clock(seconds)}`);
  setTime(0);
  const note = el("p", "hint sun-arrived");
  note.hidden = true;
  const go = el("button", "uni-primary", tx.start);
  go.type = "button";
  let frame = 0;
  go.addEventListener("click", () => {
    cancelAnimationFrame(frame);
    note.hidden = true;
    go.disabled = true;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const long = 9000; // the run takes nine seconds on the screen
    const t0 = performance.now();
    const step = (now) => {
      const share = still ? 1 : (now - t0) / long;
      const ease = Math.min(1, share);
      light.style.left = `${ease * 100}%`;
      setTime(lightAt(ease));
      for (const mark of track.querySelectorAll(".sun-body[data-seconds]")) mark.classList.toggle("passed", lightAt(ease) >= Number(mark.dataset.seconds));
      if (share < 1) frame = requestAnimationFrame(step);
      else {
        note.textContent = tx.arrived;
        note.hidden = false;
        go.textContent = tx.restart;
        go.disabled = false;
      }
    };
    frame = requestAnimationFrame(step);
  });
  run.append(track, time, go, note);

  root.append(sunExplore(lang, show), sunInside(lang), sunEnd(lang, show), guessBox, run);
  return root;
}
