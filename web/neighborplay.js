// "Our nearest stars" step of the learning path Alpha Centauri, made to play with (the phase "play", see widgetOf in learn.js):
// 1) a journey to Proxima Centauri: light, the probe Voyager 1 and a car set off at the same time, one second is one year; 2) a sorting
// puzzle by how long the light takes; 3) four guesses with a slider (guess.js).
// Sources, read in December 2026. Proxima Centauri: 4.25 light years by SIMBAD, 4.24 in the NASA table (as in main.js, proximaNote); the
// text of the step says about 4.2. ESO (eso1629): a red dwarf, too faint to be seen with the unaided eye. NASA (Voyager 1 page, 24 November
// 2026): Voyager 1 flies at 17.0 km/s relative to the Sun (as of 21 August 2024) and reached a distance of one light day from the Earth on
// 18 November 2026. The Moon: 384,400 km (NASA Moon Fact Sheet); the Earth to the Sun 149.6 and to Neptune 4,515 million km (NASA Planetary
// Fact Sheet; Neptune from the Sun, as the light starts there). The speed of light is 299,792.458 km/s (exact); a light year is the distance
// light goes in a Julian year (365.25 days). The car is a thought experiment: 100 km/h without a stop. Nothing is stored or sent anywhere.
// The pure parts are tested in tests/neighborplay.test.mjs.

import { guessGame } from "./guess.js";

export const C_KM_S = 299792.458;
export const YEAR_S = 365.25 * 86400;
export const LIGHT_YEAR_KM = C_KM_S * YEAR_S;
export const PROXIMA_LY = 4.25;
export const PROXIMA_KM = PROXIMA_LY * LIGHT_YEAR_KM;
export const TRAVELLERS = [
  { id: "light", kms: C_KM_S },
  { id: "voyager", kms: 17.0 },
  { id: "car", kms: 100 / 3600 },
];
export const yearsTo = (kms, km = PROXIMA_KM) => km / kms / YEAR_S;
// how long the light takes from each place, in seconds (from the Sun, or for the Moon from the Earth)
export const LIGHT_FROM = {
  moon: 384400 / C_KM_S,
  sun: 149.6e6 / C_KM_S,
  neptune: 4515e6 / C_KM_S,
  voyager: 86400, // one light day (NASA, 18 November 2026)
  proxima: PROXIMA_LY * YEAR_S,
};
export const ROUNDS = { a: ["proxima", "moon", "neptune", "sun"], b: ["voyager", "proxima", "sun", "neptune"] };
export const byLight = (ids) => [...ids].sort((a, b) => LIGHT_FROM[a] - LIGHT_FROM[b]);

const TEXT = {
  en: {
    names: { light: "Light", voyager: "Voyager 1", car: "A car (100 km/h)", moon: "The Moon", sun: "The Sun", neptune: "Neptune", proxima: "Proxima Centauri" },
    tripTitle: "A journey to Proxima Centauri",
    tripHint: "All three set off at the same time. Here one second is one year. The car is a thought experiment: 100 km/h, never a stop.",
    tripGo: "Start again",
    tripClock: (y) => `${y} years have passed`,
    arrived: (name, y) => `${name} arrives after ${y} years.`,
    onWay: (name, share) => `${name} has gone ${share} of the way.`,
    total: (name, y) => `${name} would need about ${y} years.`,
    millions: (n) => `${n} million`,
    sortTitle: "How long does the light take?",
    sortHint: "Tap them one after the other, from the shortest light time to the longest. For the Moon: from the Moon to us; for the rest: from the Sun.",
    sortAsk: { a: "Near and far", b: "With Voyager 1" },
    sortRight: "Right!",
    sortWrong: "Not quite. Try again.",
    sortAgain: "Start again",
    sortNext: "Next puzzle",
    sortDone: "Both puzzles solved. Voyager 1, the farthest probe, is only one light day away; Proxima more than four light years.",
    time: (s) => (s < 60 ? `${s.toFixed(1)} s` : s < 3600 ? `${Math.round(s / 60)} min` : s < 2 * 86400 ? `${(s / 3600).toFixed(1)} h` : `${(s / YEAR_S).toFixed(2)} years`),
    guess: {
      title: "First guess, then find out",
      ask: "Guess",
      next: "Next question",
      again: "Guess again",
      verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." },
      score: (n, all) => `You were close on ${n} of ${all}.`,
      q: {
        lightYear: "How many kilometres is one light year?",
        voyagerSpeed: "How many kilometres per second does Voyager 1 fly?",
        voyagerSignal: "How many hours does a radio signal from Voyager 1 take to reach the Earth today?",
        voyagerProxima: "How many years would Voyager 1 need to reach Proxima Centauri?",
      },
      real: {
        lightYear: "About 9.5 trillion km (9,460,730,472,581 km).",
        voyagerSpeed: "About 17 km/s (NASA, 2024): more than 61,000 km/h.",
        voyagerSignal: "About 24 hours: in November 2026 it reached one light day (NASA).",
        voyagerProxima: "About 75,000 years, if it flew straight there. It does not: it flies in another direction.",
      },
      units: { lightYear: (v) => `${v.toLocaleString("en")} km`, voyagerSpeed: (v) => `${v} km/s`, voyagerSignal: (v) => `${v} h`, voyagerProxima: (v) => `${v.toLocaleString("en")} years` },
    },
  },
  de: {
    names: { light: "Licht", voyager: "Voyager 1", car: "Ein Auto (100 km/h)", moon: "Der Mond", sun: "Die Sonne", neptune: "Neptun", proxima: "Proxima Centauri" },
    tripTitle: "Eine Reise zu Proxima Centauri",
    tripHint: "Alle drei starten gleichzeitig. Hier ist eine Sekunde ein Jahr. Das Auto ist ein Gedankenexperiment: 100 km/h, nie eine Pause.",
    tripGo: "Nochmal starten",
    tripClock: (y) => `${y} Jahre sind vergangen`,
    arrived: (name, y) => `${name} kommt nach ${y} Jahren an.`,
    onWay: (name, share) => `${name} hat ${share} des Weges geschafft.`,
    total: (name, y) => `${name} bräuchte etwa ${y} Jahre.`,
    millions: (n) => `${n} Millionen`,
    sortTitle: "Wie lange braucht das Licht?",
    sortHint: "Tippe sie nacheinander an, von der kürzesten Lichtzeit zur längsten. Beim Mond: vom Mond zu uns; sonst: von der Sonne.",
    sortAsk: { a: "Nah und fern", b: "Mit Voyager 1" },
    sortRight: "Richtig!",
    sortWrong: "Nicht ganz. Versuch es nochmal.",
    sortAgain: "Von vorn",
    sortNext: "Nächstes Rätsel",
    sortDone: "Beide Rätsel gelöst. Voyager 1, die fernste Sonde, ist erst einen Lichttag entfernt; Proxima mehr als vier Lichtjahre.",
    time: (s) => (s < 60 ? `${s.toFixed(1).replace(".", ",")} Sek.` : s < 3600 ? `${Math.round(s / 60)} Min.` : s < 2 * 86400 ? `${(s / 3600).toFixed(1).replace(".", ",")} Std.` : `${(s / YEAR_S).toFixed(2).replace(".", ",")} Jahre`),
    guess: {
      title: "Erst raten, dann erfahren",
      ask: "Raten",
      next: "Nächste Frage",
      again: "Nochmal raten",
      verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." },
      score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.`,
      q: {
        lightYear: "Wie viele Kilometer ist ein Lichtjahr?",
        voyagerSpeed: "Wie viele Kilometer pro Sekunde fliegt Voyager 1?",
        voyagerSignal: "Wie viele Stunden braucht ein Funksignal von Voyager 1 heute bis zur Erde?",
        voyagerProxima: "Wie viele Jahre bräuchte Voyager 1 bis Proxima Centauri?",
      },
      real: {
        lightYear: "Fast 9,5 Billionen km (9.460.730.472.581 km).",
        voyagerSpeed: "Etwa 17 km/s (NASA, 2024): mehr als 61.000 km/h.",
        voyagerSignal: "Etwa 24 Stunden: Im November 2026 erreichte sie einen Lichttag (NASA).",
        voyagerProxima: "Etwa 75.000 Jahre, wenn sie direkt dorthin flöge. Das tut sie nicht: Sie fliegt in eine andere Richtung.",
      },
      units: { lightYear: (v) => `${v.toLocaleString("de")} km`, voyagerSpeed: (v) => `${String(v).replace(".", ",")} km/s`, voyagerSignal: (v) => `${v} Std.`, voyagerProxima: (v) => `${v.toLocaleString("de")} Jahre` },
    },
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en; // Japanese and Bulgarian show the English text for now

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
const COLOUR = { light: "#ffe27a", voyager: "#9fd0ff", car: "#ff9a3c" };

function tripPart(lang, tx) {
  const part = el("div", "sun-part");
  part.append(el("h4", "", tx.tripTitle), el("p", "hint", tx.tripHint));
  const W = 320;
  const H = 150;
  const SCALE = Math.min(2, window.devicePixelRatio || 1);
  const canvas = el("canvas", "sun-canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  canvas.style.aspectRatio = `${W} / ${H}`;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", tx.tripTitle);
  const ctx = canvas.getContext("2d");
  const clock = el("p", "sun-count");
  const log = el("ul", "inner-facts");
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const nf = (v, d = 0) => v.toLocaleString(lang === "de" ? "de" : "en", { maximumFractionDigits: d });
  const pct = (share) => `${(share * 100).toLocaleString(lang === "de" ? "de" : "en", share < 0.001 ? { maximumSignificantDigits: 2 } : { maximumFractionDigits: 1 })} %`;
  let t0 = performance.now();
  let shown = "";
  const END = 8; // the clock stops after 8 years
  const X0 = 26;
  const X1 = W - 26;
  const draw = (now) => {
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.fillStyle = "#05070d";
    ctx.fillRect(0, 0, W, H);
    const years = still ? END : Math.min(END, (now - t0) / 1000);
    ctx.fillStyle = "#ffd25a";
    ctx.beginPath();
    ctx.arc(X0 - 12, H / 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff6a4a";
    ctx.beginPath();
    ctx.arc(X1 + 12, H / 2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e8eef8";
    ctx.font = "10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(lang === "de" ? "Sonne" : "Sun", X0 - 12, H / 2 + 18);
    ctx.fillText("Proxima", X1 + 6, H / 2 + 18);
    TRAVELLERS.forEach((tr, i) => {
      const y = 30 + i * 40;
      const share = Math.min(1, years / yearsTo(tr.kms));
      ctx.strokeStyle = "rgba(138, 162, 200, 0.3)";
      ctx.beginPath();
      ctx.moveTo(X0, y);
      ctx.lineTo(X1, y);
      ctx.stroke();
      ctx.fillStyle = COLOUR[tr.id];
      ctx.beginPath();
      ctx.arc(X0 + (X1 - X0) * share, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = "left";
      ctx.fillText(tx.names[tr.id], X0, y - 8);
    });
    clock.textContent = tx.tripClock(nf(years, 1));
    const lines = TRAVELLERS.map((tr) => {
      const need = yearsTo(tr.kms);
      if (years >= need) return tx.arrived(tx.names[tr.id], nf(need, 2));
      if (years < END) return tx.onWay(tx.names[tr.id], pct(years / need));
      return `${tx.onWay(tx.names[tr.id], pct(years / need))} ${tx.total(tx.names[tr.id], need > 1e6 ? tx.millions(nf(Math.round(need / 1e6))) : nf(Math.round(need / 1000) * 1000))}`;
    });
    const key = lines.join("|");
    if (key !== shown && (years >= END || Math.floor(years * 4) !== Math.floor((years - 0.02) * 4))) {
      shown = key;
      log.replaceChildren(...lines.map((l) => el("li", "", l)));
    }
  };
  const frame = (now) => {
    if (!canvas.isConnected) return void setTimeout(() => requestAnimationFrame(frame), 400);
    draw(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  part.append(canvas, clock, log, button("uni-primary", tx.tripGo, () => ((t0 = performance.now()), (shown = ""))));
  return part;
}

export function neighborWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");

  // 2) the sorting puzzle
  const sort = el("div", "sun-part");
  sort.append(el("h4", "", tx.sortTitle), el("p", "hint", tx.sortHint));
  const sortStage = el("div", "sun-stage");
  sort.append(sortStage);
  const rounds = ["a", "b"];
  let round = 0;
  let placed = [];
  const showSort = () => {
    sortStage.replaceChildren();
    if (round >= rounds.length) {
      sortStage.append(el("p", "sun-score", tx.sortDone), button("uni-link", tx.sortAgain, () => ((round = 0), (placed = []), showSort())));
      return;
    }
    const key = rounds[round];
    const right = byLight(ROUNDS[key]);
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
      if (ok) answer.append(` ${right.map((id) => `${tx.names[id]} ${tx.time(LIGHT_FROM[id])}`).join(" · ")}`);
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
      { id: "lightYear", question: g.q.lightYear, min: 1e6, max: 1e16, log: true, step: 1e6, real: 9.46e12, tight: 0.15, near: 0.5, show: g.units.lightYear, realText: g.real.lightYear },
      { id: "voyagerSpeed", question: g.q.voyagerSpeed, min: 0.1, max: 1000, log: true, step: 0.1, real: 17, tight: 0.1, near: 0.4, show: g.units.voyagerSpeed, realText: g.real.voyagerSpeed },
      { id: "voyagerSignal", question: g.q.voyagerSignal, min: 1, max: 1000, log: true, real: 24, tight: 0.1, near: 0.4, show: g.units.voyagerSignal, realText: g.real.voyagerSignal },
      { id: "voyagerProxima", question: g.q.voyagerProxima, min: 10, max: 10000000, log: true, step: 10, real: 75000, tight: 0.15, near: 0.5, show: g.units.voyagerProxima, realText: g.real.voyagerProxima },
    ],
  });

  root.append(tripPart(lang, tx), sort, guess);
  return root;
}
