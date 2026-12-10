// The learning path "The Milky Way", made to play with (the phase "play", see widgetOf in learn.js): five steps with small 2D pictures
// and games. Numbers from the step texts: a barred spiral more than 100,000 light years across (NASA) with more than a hundred billion
// stars (ESA); the Sun near the Orion arm, about 26,000 light years from the centre (NASA, 8 kpc), the black hole there about 27,000 (ESO);
// the Sun moves at 720,000 km/h on average (NASA), one lap takes about 230 million years (NASA Sun page) or 240 million (NASA galaxies
// page, ESA); Gaia DR3 of 13 June 2022 with 1,811,709,771 sources, observations ended 15 January 2025. The stars of the map's Gaia
// layers: data/gaia_stars.bin and data/gaia_deep.bin, 16 bytes a star. The pictures of the galaxy are sketches: the real shape of the arms
// is not drawn to measure; the texts say so. Tests: tests/milkyplay.test.mjs.

import { guessGame } from "./guess.js";
import { el, button, still, stage, disc, label, part, chips, truthGame } from "./alphaplay.js";
import { LIGHT_YEAR_KM } from "./scaleplay.js";

export const SUN_FROM_CENTRE_LY = 26000;
export const SPEED_KM_H = 720000;
export const LAPS_MYR = [230, 240];
export const STARS_MIN = 100e9;
export const GAIA_DR3 = 1811709771;
export const MAP_GAIA = { near: 246020, bright: 992065 }; // the two Gaia files of the map, 16 bytes a star
// the time of one lap round the centre at the Sun's distance and speed, in million years
export const lapMyr = (ly = SUN_FROM_CENTRE_LY, kmh = SPEED_KM_H) => (2 * Math.PI * ly * LIGHT_YEAR_KM) / kmh / (365.25 * 24) / 1e6;
export const countYears = (n) => n / (365.25 * 86400); // counting one a second

const TEXT = {
  en: {
    nf: "en",
    truth: { title: "True or false?", yes: "True", no: "False", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
    sketch: "A sketch: the shape of the arms is not drawn to measure.",
    galaxyTitle: "The Milky Way from above",
    galaxyHint: "A barred spiral: a disk with spiral arms and a bar of stars in the middle. The line below is 100,000 light years.",
    sun: "Sun",
    centre: "centre",
    countTitle: "Count the stars",
    countHint: "If you counted one star every second, day and night, without a break:",
    countCard: (y) => `you would need more than ${y} years for 100 billion stars.`,
    armsTitle: "Where is the Sun?",
    armsHint: "Tap an arm. The Sun lies near the small Orion arm, between the Sagittarius and the Perseus arm, about halfway from the centre to the edge (NASA).",
    arms: { sgr: "Sagittarius arm", ori: "Orion arm", per: "Perseus arm" },
    armsCard: (n) => `The Sun is about ${n} light years from the centre (NASA; ESO: about 27,000 to the black hole there).`,
    orbitTitle: "Once round the centre",
    orbitHint: "The Sun with all its planets travels round the centre of the Milky Way. Here one second is 10 million years.",
    orbitNow: (m) => `${m} million years`,
    orbitCard: (calc) => `NASA: 720,000 km/h; one lap about 230 (NASA) or 240 million years (NASA, ESA). Worked out from 26,000 light years and 720,000 km/h: about ${calc} million years.`,
    lapsTitle: "How often has the Sun gone round?",
    laps: (a, b) => `In its 4.6 billion years about ${a} to ${b} times.`,
    bandTitle: "Why a band?",
    bandHint: "We sit inside a flat disk of stars. Turn your gaze: along the disk you look through many stars, out of it through few.",
    gaze: (deg) => `Gaze ${deg}° out of the disk`,
    seen: (n) => `${n} stars in this direction`,
    bandSketch: "A play model, not to scale.",
    gaiaTitle: "Gaia's numbers",
    gaiaRows: { dr3: "Gaia DR3 (13 June 2022)", near: "map: near stars up to 326 light years", bright: "map: bright stars" },
    gaiaShare: (p) => `The map shows ${p} % of the sources of Gaia DR3.`,
    gaiaOfAll: (p) => `And Gaia DR3 itself: at most about ${p} % of the more than 100 billion stars of the Milky Way.`,
    gaiaTime: "Gaia's observations ended on 15 January 2025.",
  },
  de: {
    nf: "de",
    truth: { title: "Stimmt das?", yes: "Stimmt", no: "Stimmt nicht", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
    sketch: "Eine Skizze: Die Form der Arme ist nicht maßgenau gezeichnet.",
    galaxyTitle: "Die Milchstraße von oben",
    galaxyHint: "Eine Balkenspirale: eine Scheibe mit Spiralarmen und einem Balken aus Sternen in der Mitte. Die Linie unten sind 100.000 Lichtjahre.",
    sun: "Sonne",
    centre: "Mitte",
    countTitle: "Zähl die Sterne",
    countHint: "Würdest du jede Sekunde einen Stern zählen, Tag und Nacht, ohne Pause:",
    countCard: (y) => `Für 100 Milliarden Sterne bräuchtest du mehr als ${y} Jahre.`,
    armsTitle: "Wo ist die Sonne?",
    armsHint: "Tipp auf einen Arm. Die Sonne liegt nahe dem kleinen Orionarm, zwischen Schütze- und Perseusarm, etwa auf halbem Weg von der Mitte zum Rand (NASA).",
    arms: { sgr: "Schützearm", ori: "Orionarm", per: "Perseusarm" },
    armsCard: (n) => `Die Sonne ist etwa ${n} Lichtjahre von der Mitte entfernt (NASA; ESO: etwa 27.000 bis zum Schwarzen Loch dort).`,
    orbitTitle: "Einmal um die Mitte",
    orbitHint: "Die Sonne reist mit allen Planeten um das Zentrum der Milchstraße. Hier ist eine Sekunde 10 Millionen Jahre.",
    orbitNow: (m) => `${m} Millionen Jahre`,
    orbitCard: (calc) => `NASA: 720.000 km/h; eine Runde etwa 230 (NASA) oder 240 Millionen Jahre (NASA, ESA). Berechnet aus 26.000 Lichtjahren und 720.000 km/h: etwa ${calc} Millionen Jahre.`,
    lapsTitle: "Wie oft ist die Sonne schon herum?",
    laps: (a, b) => `In ihren 4,6 Milliarden Jahren etwa ${a}- bis ${b}-mal.`,
    bandTitle: "Warum ein Band?",
    bandHint: "Wir sitzen in einer flachen Scheibe aus Sternen. Dreh deinen Blick: Entlang der Scheibe schaust du durch viele Sterne, aus ihr heraus durch wenige.",
    gaze: (deg) => `Blick ${deg}° aus der Scheibe`,
    seen: (n) => `${n} Sterne in dieser Richtung`,
    bandSketch: "Ein Spielmodell, nicht maßstäblich.",
    gaiaTitle: "Gaias Zahlen",
    gaiaRows: { dr3: "Gaia DR3 (13. Juni 2022)", near: "Karte: nahe Sterne bis 326 Lichtjahre", bright: "Karte: helle Sterne" },
    gaiaShare: (p) => `Die Karte zeigt ${p} % der Quellen von Gaia DR3.`,
    gaiaOfAll: (p) => `Und Gaia DR3 selbst: höchstens etwa ${p} % der mehr als 100 Milliarden Sterne der Milchstraße.`,
    gaiaTime: "Gaia beendete seine Beobachtungen am 15. Januar 2025.",
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en; // Japanese and Bulgarian show the English text for now
const isDe = (lang) => lang === "de";
const num = (tx, v, d = 0) => v.toLocaleString(tx.nf, { maximumFractionDigits: d });
const W = 320;
const guesses = (tx, items) => guessGame({ text: tx.guess, items });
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

// a sketch of the Milky Way from above: a bar and four arms as log spirals; r in pixels for 50,000 light years
function drawGalaxy(ctx, cx, cy, R, turn, highlight) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
  g.addColorStop(0, "rgba(255, 230, 170, 0.5)");
  g.addColorStop(0.3, "rgba(200, 190, 170, 0.15)");
  g.addColorStop(1, "rgba(120, 140, 200, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(turn);
  ctx.fillStyle = "rgba(255, 220, 160, 0.6)";
  ctx.beginPath();
  ctx.ellipse(0, 0, R * 0.22, R * 0.07, 0.4, 0, Math.PI * 2);
  ctx.fill();
  const arms = [
    ["a1", 0.4, "#9fd0ff"],
    ["per", 0.4 + Math.PI / 2, "#9fd0ff"],
    ["sgr", 0.4 + Math.PI, "#9fd0ff"],
    ["a4", 0.4 + (3 * Math.PI) / 2, "#9fd0ff"],
  ];
  for (const [id, a0, c] of arms) {
    ctx.strokeStyle = highlight === id ? "#ffd25a" : c;
    ctx.globalAlpha = highlight === id ? 0.95 : 0.35;
    ctx.lineWidth = highlight === id ? 4 : 6;
    ctx.beginPath();
    for (let t = 0; t <= 1; t += 0.02) {
      const r = R * (0.22 + 0.75 * t);
      const a = a0 + t * 3.2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1;
}
// where the Sun sits in the sketch: at 26,000 of 50,000 light years, between the Sagittarius and the Perseus arm
const sunAt = (cx, cy, R, turn) => {
  const r = R * (SUN_FROM_CENTRE_LY / 50000);
  // at this angle the Sagittarius arm lies at 0.40 R (inside the Sun) and the Perseus arm at 0.77 R (outside)
  const a = turn + 0.4 + Math.PI + 0.768;
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
};

// ---- 1. our galaxy
function galaxyPart(tx) {
  const p = part(tx.galaxyTitle, tx.galaxyHint);
  const H = 240;
  p.append(
    stage(W, H, tx.galaxyTitle, (ctx, t) => {
      const R = 100;
      const cx = W / 2;
      const cy = 110;
      const turn = still() ? 0 : t * 0.03;
      drawGalaxy(ctx, cx, cy, R, turn, null);
      const [sx, sy] = sunAt(cx, cy, R, turn);
      disc(ctx, sx, sy, 3, "#ffd25a", 6);
      label(ctx, tx.sun, sx + 6, sy - 4, "left", "#ffd25a");
      ctx.strokeStyle = "#8aa2c8";
      ctx.beginPath();
      ctx.moveTo(cx - R, H - 14);
      ctx.lineTo(cx + R, H - 14);
      ctx.stroke();
      label(ctx, num(tx, 100000), cx, H - 2, "center", "#8aa2c8");
    }),
    el("p", "hint", tx.sketch)
  );
  return p;
}
function countPart(tx) {
  const p = part(tx.countTitle, tx.countHint);
  p.append(el("strong", "", tx.countCard(num(tx, Math.floor(countYears(STARS_MIN) / 100) * 100))));
  return p;
}
export function mwWhatWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    galaxyPart(tx),
    countPart(tx),
    guesses(tx, [
      { id: "mwSize", question: de ? "Wie viele Lichtjahre ist die Milchstraße groß?" : "How many light years across is the Milky Way?", min: 100, max: 10000000, log: true, real: 100000, tight: 0.1, near: 0.4, show: (v) => (de ? `${num(tx, v)} Lichtjahre` : `${num(tx, v)} light years`), realText: de ? "Mehr als 100.000 Lichtjahre (NASA)." : "More than 100,000 light years (NASA)." },
      { id: "mwStars", question: de ? "Wie viele Milliarden Sterne hat die Milchstraße mindestens?" : "At least how many billion stars does the Milky Way have?", min: 1, max: 10000, log: true, real: 100, tight: 0.1, near: 0.4, show: (v) => (de ? `${num(tx, v)} Milliarden` : `${num(tx, v)} billion`), realText: de ? "Mehr als hundert Milliarden (ESA)." : "More than a hundred billion (ESA)." },
    ])
  );
  return root;
}

// ---- 2. the Orion arm
function armsPart(tx) {
  const p = part(tx.armsTitle, tx.armsHint);
  let arm = "ori";
  const H = 230;
  const canvas = stage(W, H, tx.armsTitle, (ctx) => {
    const R = 105;
    const cx = W / 2;
    const cy = H / 2;
    drawGalaxy(ctx, cx, cy, R, 0, arm);
    const [sx, sy] = sunAt(cx, cy, R, 0);
    // the Orion arm: a short spur at the Sun
    ctx.strokeStyle = arm === "ori" ? "#ffd25a" : "rgba(159, 208, 255, 0.35)";
    ctx.lineWidth = arm === "ori" ? 4 : 3;
    ctx.beginPath();
    const a = Math.atan2(sy - cy, sx - cx);
    for (let k = -0.25; k <= 0.25; k += 0.05) {
      const r = R * (SUN_FROM_CENTRE_LY / 50000) + k * 30;
      const x = cx + Math.cos(a + k * 0.9) * r;
      const y = cy + Math.sin(a + k * 0.9) * r;
      if (k === -0.25) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255, 210, 90, 0.5)";
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(sx, sy);
    ctx.stroke();
    ctx.setLineDash([]);
    disc(ctx, sx, sy, 3.5, "#ffd25a", 6);
    label(ctx, tx.sun, sx + 6, sy - 4, "left", "#ffd25a");
    disc(ctx, cx, cy, 3, "#ffffff", 4);
  });
  const { row, set } = chips(["sgr", "ori", "per"], tx.arms, { sgr: "#9fd0ff", ori: "#ffd25a", per: "#9fd0ff" }, (id) => (arm = id));
  set("ori");
  p.append(row, canvas, el("p", "", tx.armsCard(num(tx, SUN_FROM_CENTRE_LY))), el("p", "hint", tx.sketch));
  return p;
}
export function mwArmWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    armsPart(tx),
    guesses(tx, [
      { id: "sunCentre", question: de ? "Wie viele Lichtjahre ist die Sonne von der Mitte der Milchstraße entfernt?" : "How many light years is the Sun from the centre of the Milky Way?", min: 100, max: 1000000, log: true, real: 26000, tight: 0.08, near: 0.3, show: (v) => (de ? `${num(tx, v)} Lichtjahre` : `${num(tx, v)} light years`), realText: de ? "Etwa 26.000 Lichtjahre (NASA: 8 Kiloparsec)." : "About 26,000 light years (NASA: 8 kiloparsecs)." },
    ])
  );
  return root;
}

// ---- 3. the journey round the centre
function orbitPart(tx) {
  const p = part(tx.orbitTitle, tx.orbitHint);
  const now = el("p", "sun-count");
  let shown = -1;
  const H = 230;
  const canvas = stage(W, H, tx.orbitTitle, (ctx, t) => {
    const R = 105;
    const cx = W / 2;
    const cy = H / 2;
    const myr = still() ? 0 : (t * 10) % 240;
    drawGalaxy(ctx, cx, cy, R, 0, null);
    const r = R * (SUN_FROM_CENTRE_LY / 50000);
    ctx.strokeStyle = "rgba(255, 210, 90, 0.35)";
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    const a = -(myr / 235) * Math.PI * 2; // between 230 and 240 million years
    disc(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3.5, "#ffd25a", 6);
    const m = Math.floor(myr / 10) * 10;
    if (m !== shown) {
      shown = m;
      now.textContent = tx.orbitNow(num(tx, m));
    }
  });
  p.append(canvas, now, el("p", "", tx.orbitCard(num(tx, lapMyr()))), el("p", "hint", tx.sketch));
  return p;
}
function lapsPart(tx) {
  const p = part(tx.lapsTitle);
  p.append(el("strong", "", tx.laps(num(tx, 4600 / LAPS_MYR[1]), num(tx, 4600 / LAPS_MYR[0]))));
  return p;
}
export function mwOrbitWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    orbitPart(tx),
    lapsPart(tx),
    guesses(tx, [
      { id: "mwSpeed", question: de ? "Wie viele Kilometer pro Stunde reist die Sonne um die Mitte der Milchstraße?" : "How many kilometres per hour does the Sun travel round the centre of the Milky Way?", min: 100, max: 100000000, log: true, real: 720000, tight: 0.08, near: 0.3, show: (v) => `${num(tx, v)} km/h`, realText: de ? "Im Mittel 720.000 km/h (NASA)." : "720,000 km/h on average (NASA)." },
      { id: "mwLap", question: de ? "Wie viele Millionen Jahre dauert eine Runde?" : "How many million years does one lap take?", min: 1, max: 100000, log: true, real: 235, tight: 0.03, near: 0.25, show: (v) => (de ? `${num(tx, v)} Millionen Jahre` : `${num(tx, v)} million years`), realText: de ? "Etwa 230 (NASA) oder 240 Millionen Jahre (NASA, ESA)." : "About 230 (NASA) or 240 million years (NASA, ESA)." },
    ])
  );
  return root;
}

// ---- 4. the band in the sky
// a play model: stars spread evenly in a flat slab; how many lie within a narrow cone in a direction tilted by b out of the disk
export function starsInCone(stars, deg, cone = 6) {
  const b = (deg * Math.PI) / 180;
  const d = [Math.cos(b), 0, Math.sin(b)];
  const cosCone = Math.cos((cone * Math.PI) / 180);
  let n = 0;
  for (const s of stars) {
    const l = Math.hypot(s[0], s[1], s[2]);
    if ((s[0] * d[0] + s[1] * d[1] + s[2] * d[2]) / l > cosCone) n++;
  }
  return n;
}
export function makeSlab(n, seed = 5) {
  let r = seed;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: n }, () => [(rnd() - 0.5) * 2, (rnd() - 0.5) * 2, (rnd() - 0.5) * 0.12]);
}
function bandPart(tx) {
  const p = part(tx.bandTitle, tx.bandHint);
  const slab = makeSlab(4000);
  const s = slider(0, 90, 1, 0, tx.bandTitle);
  const at = el("p", "sun-count");
  const seen = el("strong", "");
  const H = 170;
  const canvas = stage(W, H, tx.bandTitle, (ctx) => {
    const cx = W / 2;
    const cy = H / 2;
    const k = 140;
    // the slab from the side (x and z), and the gaze
    for (let i = 0; i < slab.length; i += 4) disc(ctx, cx + slab[i][0] * k, cy - slab[i][2] * k * 3, 0.9, "#c8d4ea");
    const b = (Number(s.value) * Math.PI) / 180;
    ctx.fillStyle = "rgba(255, 210, 90, 0.25)";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(b - 0.1) * 160, cy - Math.sin(b - 0.1) * 160);
    ctx.lineTo(cx + Math.cos(b + 0.1) * 160, cy - Math.sin(b + 0.1) * 160);
    ctx.fill();
    disc(ctx, cx, cy, 3, "#ffd25a", 6);
  });
  const update = () => {
    at.textContent = tx.gaze(s.value);
    seen.textContent = tx.seen(starsInCone(slab, Number(s.value)));
  };
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, at, seen, el("p", "hint", tx.bandSketch));
  return p;
}
const BAND = {
  en: [
    ["The pale band in the night sky is the disk of our own galaxy, seen edge-on.", true, "Yes (NASA)."],
    ["We see the Milky Way from outside, like a photo of a distant galaxy.", false, "No: the Sun lies in the disk itself, we see it from inside."],
    ["Towards Sagittarius we look to the centre.", true, "Yes: there the band points to the middle."],
  ],
  de: [
    ["Das blasse Band am Nachthimmel ist die Scheibe unserer eigenen Galaxie, von der Kante gesehen.", true, "Ja (NASA)."],
    ["Wir sehen die Milchstraße von außen, wie ein Foto einer fernen Galaxie.", false, "Nein: Die Sonne liegt selbst in der Scheibe, wir sehen sie von innen."],
    ["In Richtung Schütze blicken wir zur Mitte.", true, "Ja: Dort zeigt das Band zur Mitte."],
  ],
};
export function mwBandWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  root.append(bandPart(tx), truthGame(BAND[isDe(lang) ? "de" : "en"], tx.truth));
  return root;
}

// ---- 5. Gaia's map
function gaiaPart(tx) {
  const p = part(tx.gaiaTitle);
  const rows = [
    ["dr3", GAIA_DR3, "#9fd0ff"],
    ["bright", MAP_GAIA.bright, "#ffd25a"],
    ["near", MAP_GAIA.near, "#ffb35c"],
  ];
  const list = el("div", "exo-bars");
  for (const [id, n, c] of rows) {
    const row = el("div", "exo-bar");
    const bar = el("span", "exo-bar-fill");
    bar.style.width = `${Math.max(1.5, (Math.log10(n) / Math.log10(GAIA_DR3)) * 100)}%`;
    bar.style.background = c;
    row.append(el("span", "exo-bar-name", tx.gaiaRows[id]), bar, el("span", "exo-bar-n", num(tx, n)));
    list.append(row);
  }
  const share = ((MAP_GAIA.near + MAP_GAIA.bright) / GAIA_DR3) * 100;
  p.append(list, el("p", "", tx.gaiaShare(num(tx, share, 3))), el("p", "", tx.gaiaOfAll(num(tx, (GAIA_DR3 / STARS_MIN) * 100, 1))), el("p", "", tx.gaiaTime));
  return p;
}
export function mwGaiaWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    gaiaPart(tx),
    guesses(tx, [
      { id: "dr3", question: de ? "Wie viele Milliarden Quellen enthält Gaia DR3?" : "How many billion sources does Gaia DR3 hold?", min: 0.01, max: 1000, log: true, step: 0.01, real: 1.81, tight: 0.05, near: 0.25, show: (v) => (de ? `${num(tx, v, 2)} Milliarden` : `${num(tx, v, 2)} billion`), realText: de ? "1.811.709.771, etwa 1,8 Milliarden." : "1,811,709,771, about 1.8 billion." },
      { id: "gaiaEnd", question: de ? "In welchem Jahr beendete Gaia seine Beobachtungen?" : "In which year did Gaia end its observations?", min: 2000, max: 2026, real: 2025, tight: 0.0003, near: 0.001, show: (v) => String(v), realText: de ? "Am 15. Januar 2025." : "On 15 January 2025." },
    ])
  );
  return root;
}
