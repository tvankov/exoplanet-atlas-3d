// The learning path "Stars", made to play with (the phase "play", see widgetOf in learn.js): five steps with small 2D pictures and games.
// The numbers come from the NASA table of the map (data/stars.json, the Exoplanet Archive of 29 October 2026): temperature (st_teff, in
// kelvin), radius (st_rad, in Sun radii), spectral type (st_spectype) and the colour the map gives each star. Computed from them by physics:
// - the wavelength at which a star shines most (Wien's law: 2,897,772 nm·K divided by the temperature);
// - the luminosity compared with the Sun (Stefan–Boltzmann: radius squared times (temperature / 5,772 K) to the fourth power);
// - the habitable zone by the rule of habplay.js.
// Facts from the step texts (NASA): the Sun is about 4.6 billion years old; red dwarfs make up about 73 % (one NASA page) or 75 % (another)
// of the stars of the Milky Way, stars like the Sun about 6 %; red dwarfs live more than 100 billion years. Tests: tests/starplay.test.mjs.

import { guessGame } from "./guess.js";
import { el, button, still, stage, disc, label, part, chips, truthGame } from "./alphaplay.js";
import { loadTable } from "./exoplay.js";
import { zoneOf, SUN } from "./habplay.js";

export const WIEN_NM_K = 2897772;
export const SUN_TEFF = 5772;
export const CLASSES = ["O", "B", "A", "F", "G", "K", "M"];
export const peakNm = (kelvin) => WIEN_NM_K / kelvin;
export const luminosity = (radius, kelvin) => radius ** 2 * (kelvin / SUN_TEFF) ** 4;
export const classOf = (star) => {
  const c = (star.st_spectype ?? "").trim()[0];
  return CLASSES.includes(c) ? c : null;
};
// normal stars with a known type and temperature: the colour of the one nearest in temperature stands for that temperature
export function colourAt(stars, kelvin) {
  let best = null;
  for (const s of stars) if (s.st_teff && classOf(s) && (!best || Math.abs(s.st_teff - kelvin) < Math.abs(best.st_teff - kelvin))) best = s;
  return best;
}
export function countClasses(stars) {
  const out = Object.fromEntries(CLASSES.map((c) => [c, { stars: 0, planets: 0 }]));
  for (const s of stars) {
    const c = classOf(s);
    if (!c) continue;
    out[c].stars++;
    out[c].planets += s.planets.length;
  }
  return out;
}

const TEXT = {
  en: {
    nf: "en",
    loading: "Loading …",
    truth: { title: "True or false?", yes: "True", no: "False", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
    source: "Numbers: the NASA Exoplanet Archive, the table of this map (October 2026).",
    balanceTitle: "A star in balance",
    balanceHint: "Gravity pulls all the gas inwards (blue arrows). The hot gas presses outwards (orange arrows). As long as both are equal, the star keeps its size.",
    fusionTitle: "The fire in the core",
    fusionHint: "In the core four hydrogen nuclei become one helium nucleus. A little mass is lost and turns into energy: the light of the star.",
    fusionCount: (n) => `${n} helium nuclei made`,
    colourTitle: "Colour and temperature",
    colourHint: "Move the slider. The colour is that of the star of the table whose temperature is nearest; the bar shows at which wavelength it shines most.",
    colourAt: (k, c) => `${k} K, about ${c} °C`,
    colourStar: (name, k) => `Nearest star of the table: ${name} (${k} K)`,
    peak: (nm) => `Shines most at ${nm} nm`,
    uv: "ultraviolet",
    ir: "infrared",
    visible: "visible light",
    classTitle: "Stars of each class",
    classHint: "How many stars of the table have each class (only the 1,681 with a known type).",
    sortTitle: "Which class?",
    sortHint: "A real star of the table, with its temperature and its colour. Choose its class.",
    sortRight: (t) => `Right! The table gives ${t}.`,
    sortWrong: (c, t) => `Not quite: class ${c} (the table: ${t}).`,
    sortDone: (n, all) => `${n} of ${all} right.`,
    sizeTitle: "Next to the Sun",
    sizeHint: "The Sun (left) and a star of the table at the same scale.",
    sizeCard: (name, r, l) => [`${name}: ${r} times the radius of the Sun.`, `Shines ${l} times as bright as the Sun (worked out from size and temperature).`],
    shareTitle: "Which stars are most common?",
    shareHint: "100 stars of the Milky Way. Red: red dwarfs, about 73 or 75 of 100 (two NASA pages differ). Yellow: stars like the Sun, about 6.",
    zoneTitle: "Where water could be liquid",
    zoneHint: "The green band is the habitable zone (the rule of the path “Habitable worlds”), the dots are the planets of the star. Each step of the scale is ten times as far.",
    zoneCard: (a, b) => `Zone from ${a} to ${b} AU.`,
    hostsTitle: "Planets per class",
    hostsHint: "How many planets of the table go round stars of each class.",
    next: "Next",
    again: "Start again",
  },
  de: {
    nf: "de",
    loading: "Wird geladen …",
    truth: { title: "Stimmt das?", yes: "Stimmt", no: "Stimmt nicht", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
    source: "Zahlen: das Exoplanet Archive der NASA, die Tabelle dieser Karte (Oktober 2026).",
    balanceTitle: "Ein Stern im Gleichgewicht",
    balanceHint: "Die Schwerkraft zieht alles Gas nach innen (blaue Pfeile). Das heiße Gas drückt nach außen (orange Pfeile). Solange beide gleich stark sind, behält der Stern seine Größe.",
    fusionTitle: "Das Feuer im Kern",
    fusionHint: "Im Kern werden vier Wasserstoffkerne zu einem Heliumkern. Dabei geht ein wenig Masse verloren und wird zu Energie: dem Licht des Sterns.",
    fusionCount: (n) => `${n} Heliumkerne entstanden`,
    colourTitle: "Farbe und Temperatur",
    colourHint: "Bewege den Regler. Die Farbe ist die des Sterns der Tabelle, dessen Temperatur am nächsten liegt; der Balken zeigt, bei welcher Wellenlänge er am stärksten leuchtet.",
    colourAt: (k, c) => `${k} K, etwa ${c} °C`,
    colourStar: (name, k) => `Nächster Stern der Tabelle: ${name} (${k} K)`,
    peak: (nm) => `Leuchtet am stärksten bei ${nm} nm`,
    uv: "Ultraviolett",
    ir: "Infrarot",
    visible: "sichtbares Licht",
    classTitle: "Sterne jeder Klasse",
    classHint: "Wie viele Sterne der Tabelle jede Klasse haben (nur die 1.681 mit bekanntem Typ).",
    sortTitle: "Welche Klasse?",
    sortHint: "Ein echter Stern der Tabelle, mit Temperatur und Farbe. Wähle seine Klasse.",
    sortRight: (t) => `Richtig! Die Tabelle nennt ${t}.`,
    sortWrong: (c, t) => `Nicht ganz: Klasse ${c} (die Tabelle: ${t}).`,
    sortDone: (n, all) => `${n} von ${all} richtig.`,
    sizeTitle: "Neben der Sonne",
    sizeHint: "Die Sonne (links) und ein Stern der Tabelle im selben Maßstab.",
    sizeCard: (name, r, l) => [`${name}: ${r}-mal der Radius der Sonne.`, `Leuchtet ${l}-mal so hell wie die Sonne (berechnet aus Größe und Temperatur).`],
    shareTitle: "Welche Sterne sind am häufigsten?",
    shareHint: "100 Sterne der Milchstraße. Rot: rote Zwerge, etwa 73 oder 75 von 100 (zwei NASA-Seiten nennen verschiedene Zahlen). Gelb: Sterne wie die Sonne, etwa 6.",
    zoneTitle: "Wo Wasser flüssig sein könnte",
    zoneHint: "Das grüne Band ist die bewohnbare Zone (die Regel aus dem Pfad „Bewohnbare Welten“), die Punkte sind die Planeten des Sterns. Jeder Schritt der Skala ist zehnmal so weit.",
    zoneCard: (a, b) => `Zone von ${a} bis ${b} AE.`,
    hostsTitle: "Planeten je Klasse",
    hostsHint: "Wie viele Planeten der Tabelle um Sterne jeder Klasse kreisen.",
    next: "Weiter",
    again: "Von vorn",
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en; // Japanese and Bulgarian show the English text for now
const isDe = (lang) => lang === "de";
const num = (tx, v, d = 0) => v.toLocaleString(tx.nf, { maximumFractionDigits: d });
const sig = (tx, v) => v.toLocaleString(tx.nf, { maximumSignificantDigits: 2 });
const W = 320;
const guesses = (tx, items) => guessGame({ text: tx.guess, items });
const SUN_NAME = (lang) => (isDe(lang) ? "Sonne" : "Sun");
function loaded(tx, title, hint, fill) {
  const p = part(title, hint);
  const wait = el("p", "hint", tx.loading);
  p.append(wait);
  loadTable()
    .then((stars) => {
      wait.remove();
      fill(p, stars);
    })
    .catch(() => (wait.textContent = "—"));
  return p;
}
function bars(tx, rows) {
  const max = Math.max(...rows.map((r) => r[1]));
  const list = el("div", "exo-bars");
  for (const [name, n, colour] of rows) {
    const row = el("div", "exo-bar");
    const bar = el("span", "exo-bar-fill");
    bar.style.width = `${Math.max(1.5, (n / max) * 100)}%`;
    bar.style.background = colour;
    row.append(el("span", "exo-bar-name", name), bar, el("span", "exo-bar-n", num(tx, n)));
    list.append(row);
  }
  return list;
}
const arrow = (ctx, x0, y0, x1, y1, colour) => {
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - 6 * Math.cos(a - 0.5), y1 - 6 * Math.sin(a - 0.5));
  ctx.lineTo(x1 - 6 * Math.cos(a + 0.5), y1 - 6 * Math.sin(a + 0.5));
  ctx.fill();
  ctx.lineWidth = 1;
};

// ---- 1. what is a star?
function balancePart(tx) {
  const p = part(tx.balanceTitle, tx.balanceHint);
  const H = 200;
  p.append(
    stage(W, H, tx.balanceTitle, (ctx, t) => {
      const cx = W / 2;
      const cy = H / 2;
      const R = 70 + (still() ? 0 : Math.sin(t * 2) * 1.5);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      g.addColorStop(0, "#fff6d0");
      g.addColorStop(0.35, "#ffd25a");
      g.addColorStop(1, "#e07a2a");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const c = Math.cos(a);
        const s = Math.sin(a);
        arrow(ctx, cx + c * (R + 26), cy + s * (R + 26), cx + c * (R + 4), cy + s * (R + 4), "#5b9bff");
        const b = (i / 8) * Math.PI * 2;
        arrow(ctx, cx + Math.cos(b) * 24, cy + Math.sin(b) * 24, cx + Math.cos(b) * (R - 10), cy + Math.sin(b) * (R - 10), "rgba(140, 40, 0, 0.75)");
      }
    })
  );
  return p;
}
function fusionPart(tx) {
  const p = part(tx.fusionTitle, tx.fusionHint);
  const count = el("p", "sun-count");
  let shown = -1;
  const H = 150;
  p.append(
    stage(W, H, tx.fusionTitle, (ctx, t) => {
      const cycle = 3;
      const k = still() ? 0.999 : (t % cycle) / cycle;
      const n = still() ? 1 : Math.floor(t / cycle);
      const cx = W / 2;
      const cy = H / 2;
      if (k < 0.6) {
        const f = k / 0.6;
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          const d = 110 * (1 - f) + 8;
          disc(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.55, 6, "#9fd0ff");
          if (f < 0.2) label(ctx, "H", cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.55 - 10, "center", "#9fd0ff");
        }
      } else {
        const f = (k - 0.6) / 0.4;
        disc(ctx, cx, cy, 10, "#ffd25a", 8);
        label(ctx, "He", cx, cy + 26, "center", "#ffd25a");
        ctx.strokeStyle = `rgba(255, 230, 160, ${1 - f})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 14 + f * 70, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      if (n !== shown) {
        shown = n;
        count.textContent = tx.fusionCount(num(tx, n + (k >= 0.6 ? 1 : 0)));
      }
    }),
    count
  );
  return p;
}
const WHAT_TRUTH = {
  en: [
    ["The Sun is a star.", true, "Yes: the star nearest to us (NASA)."],
    ["A star burns like a fire, with oxygen.", false, "No: it shines by nuclear fusion, hydrogen nuclei become helium."],
    ["Gravity holds a star together.", true, "Yes: a star is a huge ball of hot gas, held together by its own gravity (NASA)."],
    ["The Sun is about 4.6 million years old.", false, "No: about 4.6 billion years (NASA)."],
  ],
  de: [
    ["Die Sonne ist ein Stern.", true, "Ja: der Stern, der uns am nächsten ist (NASA)."],
    ["Ein Stern brennt wie ein Feuer, mit Sauerstoff.", false, "Nein: Er leuchtet durch Kernfusion, Wasserstoffkerne werden zu Helium."],
    ["Die Schwerkraft hält einen Stern zusammen.", true, "Ja: Ein Stern ist eine riesige Kugel aus heißem Gas, von seiner eigenen Schwerkraft zusammengehalten (NASA)."],
    ["Die Sonne ist etwa 4,6 Millionen Jahre alt.", false, "Nein: etwa 4,6 Milliarden Jahre (NASA)."],
  ],
};
export function starWhatWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    balancePart(tx),
    fusionPart(tx),
    truthGame(WHAT_TRUTH[de ? "de" : "en"], tx.truth),
    guesses(tx, [
      { id: "sunAge", question: de ? "Wie viele Milliarden Jahre leuchtet die Sonne schon?" : "For how many billion years has the Sun been shining?", min: 0.1, max: 100, log: true, step: 0.1, real: 4.6, tight: 0.05, near: 0.25, show: (v) => (de ? `${num(tx, v, 1)} Milliarden Jahre` : `${num(tx, v, 1)} billion years`), realText: de ? "Etwa 4,6 Milliarden Jahre (NASA)." : "About 4.6 billion years (NASA)." },
    ])
  );
  return root;
}

// ---- 2. colour and temperature
function colourPart(tx) {
  return loaded(tx, tx.colourTitle, tx.colourHint, (p, stars) => {
    const s = el("input");
    s.type = "range";
    s.min = "2400";
    s.max = "12000";
    s.step = "1";
    s.value = "5772";
    s.className = "sun-slider";
    s.setAttribute("aria-label", tx.colourTitle);
    const card = el("div", "sun-card");
    let star = null;
    const H = 150;
    const canvas = stage(W, H, tx.colourTitle, (ctx) => {
      const k = Number(s.value);
      disc(ctx, 60, 62, 34, star?.color ?? "#ffffff", 14);
      // the spectrum from 200 to 1,400 nm; visible from 380 to 750 nm
      const x0 = 120;
      const x1 = W - 12;
      const xOf = (nm) => x0 + ((Math.min(1400, Math.max(200, nm)) - 200) / 1200) * (x1 - x0);
      const g = ctx.createLinearGradient(xOf(380), 0, xOf(750), 0);
      ["#7a00c8", "#2a3cff", "#00c8ff", "#3cdc50", "#ffe600", "#ff8c00", "#e60000"].forEach((c, i) => g.addColorStop(i / 6, c));
      ctx.fillStyle = "rgba(120, 140, 180, 0.25)";
      ctx.fillRect(x0, 50, x1 - x0, 24);
      ctx.fillStyle = g;
      ctx.fillRect(xOf(380), 50, xOf(750) - xOf(380), 24);
      label(ctx, tx.uv, x0, 92, "left", "#8aa2c8");
      label(ctx, tx.ir, x1, 92, "right", "#8aa2c8");
      const x = xOf(peakNm(k));
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x, 84);
      ctx.stroke();
      ctx.lineWidth = 1;
      label(ctx, `${num(tx, peakNm(k))} nm`, x, 34, x > x1 - 30 ? "right" : x < x0 + 30 ? "left" : "center", "#ffffff");
    });
    const update = () => {
      const k = Number(s.value);
      star = colourAt(stars, k);
      card.replaceChildren(
        el("strong", "", tx.colourAt(num(tx, k), num(tx, Math.round((k - 273.15) / 50) * 50))),
        el("p", "", tx.colourStar(star.hostname, num(tx, star.st_teff))),
        el("p", "", tx.peak(num(tx, peakNm(k)))),
        el("p", "hint", tx.source)
      );
    };
    s.addEventListener("input", update);
    update();
    p.append(canvas, s, card);
  });
}
export function starColorWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    colourPart(tx),
    guesses(tx, [
      { id: "trappistK", question: de ? "Wie heiß ist TRAPPIST-1 an der Oberfläche, in Kelvin?" : "How hot is the surface of TRAPPIST-1, in kelvin?", min: 500, max: 20000, log: true, step: 10, real: 2566, tight: 0.05, near: 0.25, show: (v) => `${num(tx, v)} K`, realText: de ? "2.566 K, etwa 2.300 °C: Darum leuchtet er rot." : "2,566 K, about 2,300 °C: that is why it glows red." },
      { id: "sunPeak", question: de ? "Bei welcher Wellenlänge leuchtet die Sonne am stärksten, in Nanometern?" : "At which wavelength does the Sun shine most, in nanometres?", min: 100, max: 2000, log: true, real: 502, tight: 0.05, near: 0.2, show: (v) => `${num(tx, v)} nm`, realText: de ? "Etwa 500 nm, mitten im sichtbaren Licht (berechnet mit 5.772 K)." : "About 500 nm, in the middle of visible light (worked out with 5,772 K)." },
    ])
  );
  return root;
}

// ---- 3. the classes
// the colour of each class: that of the star of the class with the middle temperature (grey if the table has none)
export function classColours(stars) {
  const out = {};
  for (const k of CLASSES) {
    const list = stars.filter((s) => classOf(s) === k && s.st_teff).sort((a, b) => a.st_teff - b.st_teff);
    out[k] = list.length ? list[Math.floor(list.length / 2)].color : "#56607a";
  }
  return out;
}
function classPart(tx) {
  return loaded(tx, tx.classTitle, tx.classHint, (p, stars) => {
    const c = countClasses(stars);
    const col = classColours(stars);
    p.append(bars(tx, CLASSES.map((k) => [k, c[k].stars, col[k]])), el("p", "hint", tx.source));
  });
}
const SORT_STARS = ["kap And", "KELT-9", "tau Boo", "51 Peg", "eps Eri", "TRAPPIST-1"];
function sortPart(tx) {
  return loaded(tx, tx.sortTitle, tx.sortHint, (p, stars) => {
    const list = SORT_STARS.map((h) => stars.find((s) => s.hostname === h)).filter(Boolean);
    const box = el("div", "sun-stage");
    p.append(box);
    let i = 0;
    let score = 0;
    const show = () => {
      box.replaceChildren();
      if (i >= list.length) {
        box.append(el("p", "sun-score", tx.sortDone(score, list.length)), button("uni-link", tx.again, () => ((i = 0), (score = 0), show())));
        return;
      }
      const s = list[i];
      const real = classOf(s);
      const swatch = el("span", "");
      swatch.style.cssText = `display:inline-block;width:18px;height:18px;border-radius:50%;vertical-align:middle;margin-right:8px;background:${s.color};box-shadow:0 0 10px ${s.color}`;
      const q = el("p", "sun-q", `${i + 1}/${list.length} · ${s.hostname}: ${num(tx, s.st_teff)} K`);
      q.prepend(swatch);
      const row = el("div", "sun-layers seven");
      for (const k of CLASSES)
        row.append(
          button("sun-layer", k, () => {
            const ok = k === real;
            if (ok) score++;
            row.replaceChildren();
            const a = el("div", `sun-answer ${ok ? "tight" : "far"}`);
            a.setAttribute("role", "status");
            a.append(el("strong", "", ok ? tx.sortRight(s.st_spectype) : tx.sortWrong(real, s.st_spectype)));
            box.append(a, button("uni-primary", tx.next, () => (i++, show())));
          })
        );
      box.append(q, row);
    };
    show();
  });
}
export function starClassWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    classPart(tx),
    sortPart(tx),
    guesses(tx, [
      { id: "gStars", question: de ? "Wie viele Sterne der Tabelle gehören zur Klasse G, wie die Sonne?" : "How many stars of the table belong to class G, like the Sun?", min: 1, max: 1681, log: true, real: 585, tight: 0.08, near: 0.3, show: (v) => num(tx, v), realText: de ? "585 von 1.681 mit bekanntem Typ: Viele Suchen zielen auf sonnenähnliche Sterne." : "585 of 1,681 with a known type: many searches aim at stars like the Sun." },
    ])
  );
  return root;
}

// ---- 4. big and small
const SIZE_STARS = ["TRAPPIST-1", "Proxima Cen", "51 Peg", "HD 18438"];
function sizePart(tx, lang) {
  return loaded(tx, tx.sizeTitle, tx.sizeHint, (p, stars) => {
    const byName = Object.fromEntries(SIZE_STARS.map((h) => [h, stars.find((s) => s.hostname === h)]));
    const sunColour = colourAt(stars, SUN_TEFF).color;
    let chosen = "Proxima Cen";
    const card = el("div", "sun-card");
    const H = 200;
    const canvas = stage(W, H, tx.sizeTitle, (ctx) => {
      const s = byName[chosen];
      const big = Math.max(1, s.st_rad);
      const unit = Math.min(60, 150 / big); // pixels per Sun radius
      const sunX = 70;
      if (big > 3) {
        // the giant is too big for the box: an arc of its edge, and the Sun as a dot beside it
        const r = s.st_rad * unit;
        disc(ctx, sunX - 40 + 24 + r, H / 2, r, s.color);
        disc(ctx, sunX - 40, H / 2, Math.max(1.2, unit), sunColour, 4);
        label(ctx, SUN_NAME(lang), sunX - 40, H / 2 + 18, "center", "#8aa2c8");
      } else {
        disc(ctx, sunX, H / 2, unit, sunColour, 8);
        label(ctx, SUN_NAME(lang), sunX, H / 2 + unit + 16, "center", "#8aa2c8");
        disc(ctx, 220, H / 2, Math.max(1.5, s.st_rad * unit), s.color, 6);
        label(ctx, s.hostname, 220, H / 2 + Math.max(1.5, s.st_rad * unit) + 16, "center", "#8aa2c8");
      }
    });
    const show = () => {
      const s = byName[chosen];
      card.replaceChildren(...tx.sizeCard(s.hostname, sig(tx, s.st_rad), sig(tx, luminosity(s.st_rad, s.st_teff))).map((l) => el("p", "", l)), el("p", "hint", tx.source));
    };
    const { row, set } = chips(SIZE_STARS, Object.fromEntries(SIZE_STARS.map((h) => [h, h])), Object.fromEntries(SIZE_STARS.map((h) => [h, byName[h].color])), (id) => ((chosen = id), show()));
    set(chosen);
    p.append(row, canvas, card);
  });
}
function sharePart(tx) {
  const p = part(tx.shareTitle, tx.shareHint);
  // 100 dots: 73 red dwarfs (the lower NASA number), 2 more in a paler red (the difference to 75), 6 like the Sun, the rest grey
  p.append(
    stage(W, 130, tx.shareTitle, (ctx) => {
      for (let i = 0; i < 100; i++) disc(ctx, 22 + (i % 20) * 14.5, 18 + Math.floor(i / 20) * 22, 5, i < 73 ? "#ff7a4a" : i < 75 ? "#a8604a" : i >= 94 ? "#ffd25a" : "#56607a");
    })
  );
  return p;
}
export function starSizeWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    sizePart(tx, lang),
    sharePart(tx),
    guesses(tx, [
      { id: "giant", question: de ? "Wie viel Mal so groß wie die Sonne ist HD 18438, der größte Stern der Karte mit einem Planeten?" : "How many times as big as the Sun is HD 18438, the biggest star of the map with a planet?", min: 1, max: 1000, log: true, real: 88.5, tight: 0.08, near: 0.3, show: (v) => (de ? `${num(tx, v)}-mal` : `${num(tx, v)} times`), realText: de ? "Etwa 88-mal (NASA-Tabelle)." : "About 88 times (NASA table)." },
      { id: "proximaSize", question: de ? "Welcher Bruchteil des Sonnenradius ist Proxima Centauri? (in Prozent)" : "What part of the Sun's radius is Proxima Centauri? (in per cent)", min: 1, max: 100, real: 14.1, step: 0.1, tight: 0.08, near: 0.3, show: (v) => `${num(tx, v, 1)} %`, realText: de ? "14,1 %, etwa ein Siebtel." : "14.1 %, about a seventh." },
    ])
  );
  return root;
}

// ---- 5. stars as homes
const HOSTS = ["Sun", "eps Eri", "TOI-700", "TRAPPIST-1"];
function zonePart(tx, lang) {
  return loaded(tx, tx.zoneTitle, tx.zoneHint, (p, stars) => {
    const byName = Object.fromEntries(HOSTS.map((h) => [h, h === "Sun" ? { ...SUN, hostname: SUN_NAME(lang), planets: [{ pl_name: "Earth", pl_orbsmax: 1 }], color: colourAt(stars, SUN_TEFF).color } : stars.find((s) => s.hostname === h)]));
    let chosen = "Sun";
    const card = el("div", "sun-card");
    const H = 110;
    const lo = Math.log(0.005);
    const hi = Math.log(10);
    const xOf = (au) => 30 + ((Math.log(Math.min(10, Math.max(0.005, au))) - lo) / (hi - lo)) * (W - 50);
    const canvas = stage(W, H, tx.zoneTitle, (ctx) => {
      const s = byName[chosen];
      const z = zoneOf(s);
      ctx.fillStyle = "rgba(91, 227, 160, 0.3)";
      ctx.fillRect(xOf(z.inner), 30, xOf(z.outer) - xOf(z.inner), 36);
      disc(ctx, 14, 48, 8, s.color, 6);
      for (const q of s.planets) if (q.pl_orbsmax) disc(ctx, xOf(q.pl_orbsmax), 48, 3.5, "#e8eef8");
      for (const au of [0.01, 0.1, 1, 10]) label(ctx, `${num(tx, au, 2)}`, xOf(au), 88, "center", "#8aa2c8");
    });
    const show = () => {
      const s = byName[chosen];
      const z = zoneOf(s);
      card.replaceChildren(el("p", "", tx.zoneCard(num(tx, z.inner, 3), num(tx, z.outer, 3))));
    };
    const names = Object.fromEntries(HOSTS.map((h) => [h, h === "Sun" ? SUN_NAME(lang) : h]));
    const { row, set } = chips(HOSTS, names, Object.fromEntries(HOSTS.map((h) => [h, byName[h].color])), (id) => ((chosen = id), show()));
    set(chosen);
    p.append(row, canvas, card);
  });
}
function hostsPart(tx) {
  return loaded(tx, tx.hostsTitle, tx.hostsHint, (p, stars) => {
    const c = countClasses(stars);
    const col = classColours(stars);
    p.append(bars(tx, CLASSES.map((k) => [k, c[k].planets, col[k]])), el("p", "hint", tx.source));
  });
}
export function starHostsWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    zonePart(tx, lang),
    hostsPart(tx),
    guesses(tx, [
      { id: "redLife", question: de ? "Wie viele Milliarden Jahre leben rote Zwerge mindestens?" : "For at least how many billion years do red dwarfs live?", min: 1, max: 10000, log: true, real: 100, tight: 0.08, near: 0.3, show: (v) => (de ? `${num(tx, v)} Milliarden Jahre` : `${num(tx, v)} billion years`), realText: de ? "Mehr als 100 Milliarden Jahre (NASA)." : "More than 100 billion years (NASA)." },
    ])
  );
  return root;
}
