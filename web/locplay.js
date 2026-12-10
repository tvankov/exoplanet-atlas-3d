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
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en; // Japanese and Bulgarian show the English text for now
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
};
export function locGroupWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    platePart(tx),
    truthGame(GROUP[de ? "de" : "en"], tx.truth),
    guesses(tx, [
      { id: "group50", question: de ? "Aus wie vielen Galaxien besteht die Lokale Gruppe mindestens?" : "At least how many galaxies make up the Local Group?", min: 2, max: 1000, log: true, real: 50, tight: 0.08, near: 0.3, show: (v) => num(tx, v), realText: de ? "Über 50 (NASA)." : "Over 50 (NASA)." },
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
  const root = el("div", "sun-play");
  root.append(
    smcPart(tx),
    guesses(tx, [
      { id: "smc", question: de ? "Wie viele Lichtjahre ist die Kleine Magellansche Wolke entfernt?" : "How many light years away is the Small Magellanic Cloud?", min: 1000, max: 100000000, log: true, real: 200000, tight: 0.08, near: 0.3, show: (v) => lyText(tx, v), realText: de ? "200.000 Lichtjahre, im Sternbild Tukan." : "200,000 light years, in the constellation Tucana." },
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
  const root = el("div", "sun-play");
  root.append(
    lightPart(tx),
    guesses(tx, [
      { id: "m31", question: de ? "Wie viele Millionen Lichtjahre ist die Andromedagalaxie entfernt?" : "How many million light years away is the Andromeda Galaxy?", min: 0.01, max: 1000, log: true, step: 0.01, real: 2.5, tight: 0.05, near: 0.25, show: (v) => (de ? `${num(tx, v, 2)} Millionen` : `${num(tx, v, 2)} million`), realText: de ? "2,5 Millionen Lichtjahre (NASA), und doch mit bloßem Auge zu sehen." : "2.5 million light years (NASA), and still visible to the naked eye." },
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
  const root = el("div", "sun-play");
  root.append(
    approachPart(tx),
    guesses(tx, [
      { id: "m31speed", question: de ? "Mit wie vielen km/h kommt Andromeda näher?" : "At how many km/h is Andromeda coming nearer?", min: 100, max: 100000000, log: true, real: 400000, tight: 0.08, near: 0.3, show: (v) => `${num(tx, v)} km/h`, realText: de ? "Etwa 400.000 km/h, rund 250.000 Meilen pro Stunde (NASA)." : "About 400,000 km/h, about 250,000 miles per hour (NASA)." },
      { id: "m31hit", question: de ? "In wie vielen Milliarden Jahren sagte die NASA 2012 den Zusammenstoß voraus?" : "In how many billion years did NASA forecast the collision in 2012?", min: 0.1, max: 100, log: true, step: 0.1, real: 4, tight: 0.05, near: 0.25, show: (v) => (de ? `${num(tx, v, 1)} Milliarden` : `${num(tx, v, 1)} billion`), realText: de ? "In etwa vier Milliarden Jahren." : "In about four billion years." },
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
};
export function locFutureWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  root.append(coinPart(tx), truthGame(SCIENCE[isDe(lang) ? "de" : "en"], tx.truth));
  return root;
}
