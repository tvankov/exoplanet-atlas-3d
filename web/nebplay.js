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
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en; // Japanese and Bulgarian show the English text for now
const isDe = (lang) => lang === "de";
const num = (tx, v, d = 0) => v.toLocaleString(tx.nf, { maximumFractionDigits: d });
const W = 320;
const guesses = (tx, items) => guessGame({ text: tx.guess, items });
const lyText = (tx, n) => tx.ly(n.ly.map((v) => num(tx, v)).join(tx.nf === "de" ? " oder " : " or "));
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
};
export function nebWhatWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    truthGame(KIND[de ? "de" : "en"], tx.kindTruth),
    distPart(tx),
    guesses(tx, [
      { id: "orion1500", question: de ? "Wie viele Lichtjahre ist der Orionnebel entfernt?" : "How many light years away is the Orion Nebula?", min: 10, max: 100000, log: true, real: 1500, tight: 0.08, near: 0.3, show: (v) => tx.ly(num(tx, v)), realText: de ? "Etwa 1.500 Lichtjahre (NASA)." : "About 1,500 light years (NASA)." },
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
};
export function nebPillarsWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    timePart(tx),
    truthGame(PILLARS[de ? "de" : "en"], tx.truth),
    guesses(tx, [
      { id: "webb2022", question: de ? "In welchem Jahr zeigte Webb die Säulen der Schöpfung?" : "In which year did Webb show the Pillars of Creation?", min: 1990, max: 2026, real: 2022, tight: 0.0005, near: 0.002, show: (v) => String(v), realText: de ? "Am 19. Oktober 2022." : "On 19 October 2022." },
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
  const root = el("div", "sun-play");
  root.append(
    darkPart(tx),
    guesses(tx, [
      { id: "horse1300", question: de ? "Wie viele Lichtjahre ist der Pferdekopfnebel entfernt?" : "How many light years away is the Horsehead Nebula?", min: 10, max: 100000, log: true, real: 1300, tight: 0.08, near: 0.3, show: (v) => tx.ly(num(tx, v)), realText: de ? "Etwa 1.300 Lichtjahre (ESA/Hubble): etwas näher als der Orionnebel." : "About 1,300 light years (ESA/Hubble): a little nearer than the Orion Nebula." },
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
};
export function nebRingWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    shellPart(tx),
    truthGame(RING[de ? "de" : "en"], tx.truth),
    guesses(tx, [
      { id: "ring2000", question: de ? "Wie viele Lichtjahre ist der Ringnebel entfernt?" : "How many light years away is the Ring Nebula?", min: 10, max: 100000, log: true, real: 2000, tight: 0.08, near: 0.3, show: (v) => tx.ly(num(tx, v)), realText: de ? "Etwa 2.000 Lichtjahre (NASA)." : "About 2,000 light years (NASA)." },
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
};
export function nebCrabWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    crabPart(tx),
    truthGame(CRAB[de ? "de" : "en"], tx.truth),
    guesses(tx, [
      { id: "crab1054", question: de ? "In welchem Jahr sahen chinesische Astronomen den „Gaststern“?" : "In which year did Chinese astronomers see the “guest star”?", min: 0, max: 2026, real: 1054, tight: 0.005, near: 0.03, show: (v) => String(v), realText: de ? "1054." : "1054." },
    ])
  );
  return root;
}
