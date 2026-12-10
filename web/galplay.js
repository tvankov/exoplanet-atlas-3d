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
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en; // Japanese and Bulgarian show the English text for now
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
};
export function galWhatWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    farPart(tx),
    truthGame(WHAT[de ? "de" : "en"], tx.truth),
    guesses(tx, [
      { id: "m104", question: de ? "Wie viele Millionen Lichtjahre ist die Sombrerogalaxie entfernt?" : "How many million light years away is the Sombrero Galaxy?", min: 0.1, max: 10000, log: true, step: 0.1, real: 28, tight: 0.08, near: 0.3, show: (v) => mly(tx, v), realText: de ? "28 Millionen Lichtjahre (NASA)." : "28 million light years (NASA)." },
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
};
export function galTypesWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  root.append(sortPart(tx), truthGame(TYPES[isDe(lang) ? "de" : "en"], tx.truth));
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
  const root = el("div", "sun-play");
  root.append(
    whirlPart(tx),
    guesses(tx, [
      { id: "m51", question: de ? "Wie viele Millionen Lichtjahre ist die Whirlpool-Galaxie entfernt?" : "How many million light years away is the Whirlpool Galaxy?", min: 0.1, max: 10000, log: true, step: 0.1, real: 31, tight: 0.08, near: 0.3, show: (v) => mly(tx, v), realText: de ? "31 Millionen Lichtjahre, im Sternbild Jagdhunde (NASA)." : "31 million light years, in Canes Venatici (NASA)." },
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
  const root = el("div", "sun-play");
  root.append(
    deepPart(tx),
    guesses(tx, [
      { id: "hdf", question: de ? "Wie viele Galaxien fing das Hubble Deep Field ein?" : "How many galaxies did the Hubble Deep Field capture?", min: 1, max: 1000000, log: true, real: HDF_GALAXIES, tight: 0.08, near: 0.3, show: (v) => num(tx, v), realText: de ? "Rund 3.000 (NASA)." : "About 3,000 (NASA)." },
      { id: "hdfYear", question: de ? "In welchem Jahr entstand das Hubble Deep Field?" : "In which year was the Hubble Deep Field taken?", min: 1950, max: 2025, real: 1995, tight: 0.0003, near: 0.002, show: (v) => String(v), realText: de ? "1995." : "1995." },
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
  const root = el("div", "sun-play");
  root.append(
    webbPart(tx),
    patchPart(tx),
    guesses(tx, [
      { id: "smacs", question: de ? "Vor wie vielen Milliarden Jahren flog das Licht von SMACS 0723 los?" : "How many billion years ago did the light of SMACS 0723 set off?", min: 0.01, max: 100, log: true, step: 0.01, real: SMACS_GYR, tight: 0.05, near: 0.25, show: (v) => (de ? `vor ${num(tx, v, 2)} Milliarden Jahren` : `${num(tx, v, 2)} billion years ago`), realText: de ? "Vor 4,6 Milliarden Jahren, etwa als die Sonne entstand." : "4.6 billion years ago, about when the Sun formed." },
    ])
  );
  return root;
}
