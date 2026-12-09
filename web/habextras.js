// Extras for the tour of the habitable worlds: four sentences that are worked out from the numbers of the catalogue (how wide the planet is next
// to the Earth, how big its star looks from there, how long its year is, where it lies against the green zone), and four small drawings that
// play while each sentence is read. Everything here is a calculation, not a photograph or a measurement of the place, and the sentences say so.
// A sentence is left out where the catalogue lacks the number it needs.

import { duration } from "./story.js";

const RSUN_AU = 0.00465047; // one solar radius in astronomical units
const SUN_ANGLE = 2 * Math.atan(RSUN_AU / 1) * (180 / Math.PI); // the Sun seen from the Earth, about 0.53 degrees

const TEXT = {
  en: {
    earth: "Earth",
    sun: "Our Sun, from the Earth",
    from: (host) => `${host}, from there`,
    day: (n, p) => `Day ${n} of ${p}`,
    yearHere: (p) => `1 year = ${p}`,
    yearEarth: "Earth: 365 days",
    hot: "too hot, like Venus",
    zone: "habitable zone",
    cold: "too cold, like Mars",
    zoneNote: "Temperature worked out with a reflectivity of 0.3",
    sizeNote: "Size to scale, colour not known",
    skyNote: "Worked out, no photograph exists",
    sentences: {
      size: (x, calc, same) => `${same ? "Next to the Earth the planet would be about as wide." : `Next to the Earth the planet would be about ${x} times as wide.`}${calc ? " Its radius is worked out from its mass." : ""}`,
      sky: (x) => `From there the star would look about ${x} times as wide as our Sun does for us. That is worked out, no photograph from there exists.`,
      year: (p) => `A year there lasts ${p}. On the Earth it lasts 365 days.`,
      zone: (where) =>
        `The green zone is where it could be warm enough for liquid water, if a planet has an air. Further in it would be hot like the Venus, further out cold like Mars. ${where} Whether there is water, nobody knows.`,
      inside: "This planet lies in the zone.",
      inner: "This planet lies a little closer to its star than the zone.",
      outer: "This planet lies a little further from its star than the zone.",
    },
  },
  de: {
    earth: "Erde",
    sun: "Unsere Sonne, von der Erde",
    from: (host) => `${host}, von dort`,
    day: (n, p) => `Tag ${n} von ${p}`,
    yearHere: (p) => `1 Jahr = ${p}`,
    yearEarth: "Erde: 365 Tage",
    hot: "zu heiß, wie die Venus",
    zone: "bewohnbare Zone",
    cold: "zu kalt, wie der Mars",
    zoneNote: "Temperatur gerechnet mit Rückstrahlvermögen 0,3",
    sizeNote: "Größe im Maßstab, Farbe nicht bekannt",
    skyNote: "Gerechnet, ein Foto gibt es nicht",
    sentences: {
      size: (x, calc, same) => `${same ? "Neben der Erde wäre der Planet etwa gleich breit." : `Neben der Erde wäre der Planet etwa ${x}-mal so breit.`}${calc ? " Sein Radius ist aus der Masse berechnet." : ""}`,
      sky: (x) => `Von dort sähe der Stern etwa ${x}-mal so breit aus wie unsere Sonne bei uns. Das ist gerechnet, ein Foto von dort gibt es nicht.`,
      year: (p) => `Ein Jahr dauert dort ${p}. Auf der Erde sind es 365 Tage.`,
      zone: (where) =>
        `Die grüne Zone ist der Bereich, in dem es mit einer Lufthülle so warm sein könnte, dass flüssiges Wasser möglich wäre. Weiter innen wäre es heiß wie auf der Venus, weiter außen kalt wie auf dem Mars. ${where} Ob dort Wasser ist, weiß niemand.`,
      inside: "Dieser Planet liegt in der Zone.",
      inner: "Dieser Planet liegt etwas näher an seinem Stern als die Zone.",
      outer: "Dieser Planet liegt etwas weiter von seinem Stern entfernt als die Zone.",
    },
  },
};
const text = (lang) => TEXT[lang] ?? TEXT.en;
const number = (lang, value, digits = 1) => new Intl.NumberFormat(lang === "de" ? "de-DE" : "en-US", { maximumFractionDigits: digits }).format(value);

// The sentences and the numbers each drawing needs. zone is { inner, outer } in AU, or null.
export function habExtras(star, planet, lang, zone) {
  const t = text(lang);
  const out = [];
  const r = planet.pl_rade;
  if (r != null && r > 0) out.push({ key: "size", text: t.sentences.size(number(lang, r, r < 1 ? 2 : 1), !!planet.radius_calculated, r > 0.95 && r < 1.05), r });
  const a = planet.pl_orbsmax;
  if (star.st_rad && a > 0) {
    const angle = 2 * Math.atan((star.st_rad * RSUN_AU) / a) * (180 / Math.PI);
    const ratio = angle / SUN_ANGLE;
    out.push({ key: "sky", text: t.sentences.sky(number(lang, ratio, ratio < 10 ? 1 : 0)), angle });
  }
  const days = planet.pl_orbper;
  if (days > 0) out.push({ key: "year", text: t.sentences.year(duration(days * 86400, lang === "de" ? "de" : "en")), days });
  if (zone && a > 0) {
    const where = a < zone.inner ? t.sentences.inner : a > zone.outer ? t.sentences.outer : t.sentences.inside;
    out.push({ key: "zone", text: t.sentences.zone(where), a, zone });
  }
  return out;
}

const W = 360;
const H = 176;
const ease = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

function disc(g, x, y, radius, color, glow = 0) {
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) color = "#ffdca8";
  if (glow) {
    const halo = g.createRadialGradient(x, y, radius * 0.6, x, y, radius * (1 + glow));
    halo.addColorStop(0, color + "aa");
    halo.addColorStop(1, color + "00");
    g.fillStyle = halo;
    g.beginPath();
    g.arc(x, y, radius * (1 + glow), 0, Math.PI * 2);
    g.fill();
  }
  const body = g.createRadialGradient(x - radius * 0.3, y - radius * 0.3, radius * 0.1, x, y, radius);
  body.addColorStop(0, "#ffffff");
  body.addColorStop(0.35, color);
  body.addColorStop(1, color);
  g.fillStyle = body;
  g.beginPath();
  g.arc(x, y, Math.max(0.5, radius), 0, Math.PI * 2);
  g.fill();
}

function label(g, str, x, y, size = 12, color = "rgba(235,240,250,0.92)", align = "center") {
  g.font = `${size}px system-ui, sans-serif`;
  g.fillStyle = color;
  g.textAlign = align;
  g.fillText(str, x, y);
}

const DRAW = {
  size(g, t, ctx) {
    const grow = ease(t / 1.4);
    const rp = 30 * Math.min(2.6, Math.max(0.25, ctx.extra.r));
    const y = 78;
    const earth = g.createRadialGradient(100, y - 10, 4, 100, y, 30);
    earth.addColorStop(0, "#9fd0ff");
    earth.addColorStop(1, "#2a5fa8");
    g.fillStyle = earth;
    g.beginPath();
    g.arc(100, y, 30 * grow, 0, Math.PI * 2);
    g.fill();
    const body = g.createRadialGradient(250 - rp * 0.3, y - rp * 0.3, 2, 250, y, rp);
    body.addColorStop(0, "#c4cbd2");
    body.addColorStop(1, "#4a525a");
    g.fillStyle = body;
    g.beginPath();
    g.arc(250, y, rp * grow, 0, Math.PI * 2);
    g.fill();
    label(g, ctx.t.earth, 100, 140);
    label(g, ctx.planet.pl_name, 250, 140);
    label(g, `× ${number(ctx.lang, ctx.extra.r, ctx.extra.r < 1 ? 2 : 1)}`, 250, y - rp * grow - 8, 13, "#7cffb2");
    label(g, ctx.t.sizeNote, W / 2, 168, 10.5, "rgba(235,240,250,0.6)");
  },
  sky(g, t, ctx) {
    const horizon = 132;
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#05070d");
    sky.addColorStop(1, "#1a1424");
    g.fillStyle = sky;
    g.fillRect(0, 0, W, horizon);
    g.fillStyle = "#0c0f16";
    g.fillRect(0, horizon, W, H - horizon);
    const k = Math.min(34 / SUN_ANGLE, 112 / ctx.extra.angle); // pixels per degree, the same for both discs
    const rise = ease(t / 2.2);
    const sun = (k * SUN_ANGLE) / 2;
    const star = (k * ctx.extra.angle) / 2;
    const place = (radius) => horizon - radius - 6 + (1 - rise) * (radius * 2 + 20);
    g.save();
    g.beginPath();
    g.rect(0, 0, W, horizon);
    g.clip();
    disc(g, 70, place(sun), sun, "#fff1c8", 0.5);
    disc(g, 245, place(star), star, ctx.star.color || "#ffdca8", 0.35);
    g.restore();
    label(g, ctx.t.sun, 70, 150, 11);
    label(g, ctx.t.from(ctx.star.hostname), 245, 150, 11);
    label(g, ctx.t.skyNote, W / 2, 170, 10.5, "rgba(235,240,250,0.6)");
  },
  year(g, t, ctx) {
    const cx = 130;
    const cy = 84;
    const loop = 6;
    const phase = (t % loop) / loop;
    g.strokeStyle = "rgba(255,255,255,0.2)";
    g.lineWidth = 1;
    g.beginPath();
    g.arc(cx, cy, 58, 0, Math.PI * 2);
    g.stroke();
    disc(g, cx, cy, 9, ctx.star.color || "#ffdca8", 0.9);
    const angle = -Math.PI / 2 + phase * Math.PI * 2;
    disc(g, cx + Math.cos(angle) * 58, cy + Math.sin(angle) * 58, 6, "#9fb4c8");
    const day = ctx.extra.days * phase;
    label(g, ctx.t.yearHere(duration(ctx.extra.days * 86400, ctx.lang === "de" ? "de" : "en")), 255, 70, 14, "#7cffb2");
    label(g, ctx.t.day(number(ctx.lang, day, day < 10 ? 1 : 0), number(ctx.lang, ctx.extra.days, ctx.extra.days < 10 ? 1 : 0)), 255, 94, 12);
    label(g, ctx.t.yearEarth, 255, 124, 11.5, "rgba(235,240,250,0.7)");
    // two bars: the year of the planet against the year of the Earth
    const share = Math.min(1, ctx.extra.days / 365);
    g.fillStyle = "rgba(255,255,255,0.18)";
    g.fillRect(195, 132, 120, 5);
    g.fillStyle = "#7cffb2";
    g.fillRect(195, 132, Math.max(2, 120 * share * ease(t / 1.2)), 5);
    label(g, ctx.planet.pl_name, W / 2, 168, 10.5, "rgba(235,240,250,0.6)");
  },
  zone(g, t, ctx) {
    const { a, zone } = ctx.extra;
    const lo = Math.min(a, zone.inner) / 1.7;
    const hi = Math.max(a, zone.outer) * 1.7;
    const x = (d) => 20 + ((Math.log(d) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))) * 320;
    const draw = ease(t / 1.6);
    const y = 70;
    const parts = [
      [20, x(zone.inner), "#c0503a", ctx.t.hot],
      [x(zone.inner), x(zone.outer), "#3fbf7f", ctx.t.zone],
      [x(zone.outer), 340, "#4a78c8", ctx.t.cold],
    ];
    for (const [from, to, color, name] of parts) {
      g.fillStyle = color;
      g.globalAlpha = 0.85;
      g.fillRect(from, y, (to - from) * draw, 22);
      g.globalAlpha = 1;
      if (draw > 0.95) label(g, name, (from + to) / 2, y + 42, 10.5, "rgba(235,240,250,0.85)");
    }
    const mx = x(a) * ease((t - 1) / 1.4) + 20 * (1 - ease((t - 1) / 1.4));
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.moveTo(mx, y - 4);
    g.lineTo(mx - 7, y - 16);
    g.lineTo(mx + 7, y - 16);
    g.closePath();
    g.fill();
    label(g, ctx.planet.pl_name, Math.min(W - 50, Math.max(50, mx)), y - 22, 12, "#ffffff");
    label(g, ctx.t.zoneNote, W / 2, 168, 10.5, "rgba(235,240,250,0.6)");
  },
};

// The small card above the bar of the tour: one drawing at a time, shown while its sentence is read.
export function createHabCards() {
  const box = document.createElement("div");
  box.id = "hab-card";
  box.hidden = true;
  box.setAttribute("aria-hidden", "true");
  const canvas = document.createElement("canvas");
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * ratio;
  canvas.height = H * ratio;
  box.append(canvas);
  document.body.append(box);
  const g = canvas.getContext("2d");
  let run = null; // { start, key, ctx }
  let frame = 0;
  function tick(now) {
    if (!run) return;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, W, H);
    DRAW[run.key](g, (now - run.start) / 1000, run.ctx);
    frame = requestAnimationFrame(tick);
  }
  return {
    show(extra, lang, star, planet) {
      cancelAnimationFrame(frame);
      run = { start: performance.now(), key: extra.key, ctx: { extra, lang, t: text(lang), star, planet } };
      box.hidden = false;
      frame = requestAnimationFrame(tick);
    },
    hide() {
      run = null;
      cancelAnimationFrame(frame);
      box.hidden = true;
    },
  };
}
