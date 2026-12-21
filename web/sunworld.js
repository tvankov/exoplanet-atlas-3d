// "The Sun" step, the part to explore (sunplay.js puts it into the step): three animated pictures, all drawn here on a canvas.
// 1) FIND FOUR THINGS on a living Sun: a sunspot, the spicules, a flare and the corona; a tap shows what it is.
// 2) A JOURNEY INTO THE SUN: the layers from the corona to the core, one after the other (a drawing, not to scale; it says so).
// 3) HOW THE SUN ENDS: a slider and a film from today to the red giant, the shed layers and the white dwarf, with the planets on the way.
// What the pictures and texts say is from NASA Science, Sun Facts and Sunspots (checked in December 2026): the core about 15 million °C and
// about 138,000 km thick; the photosphere about 5,500 °C; sunspots are slightly cooler than their surroundings, made where the magnetic field
// pokes out, last days to months and measure 1,600 to 160,900 km; up to 10 million spicules at a time, as fast as 100 km/s and up to 9,700 km
// long; flares are the most powerful explosions in the Solar System; the corona is much hotter than the layers below it, a puzzle not solved;
// in about 5 billion years the Sun becomes a red giant that engulfs Mercury and Venus and possibly the Earth, and later a white dwarf (the
// shed layers form a planetary nebula; a white dwarf is usually Earth-sized, see the path "Lives of stars"). The pictures are schematic. The
// pure parts (the stages of the end, the radius of the giant, which planet is engulfed) are tested in tests/sunworld.test.mjs.

const W = 320;
const SCALE = 2; // the canvas has twice the pixels of the logical size

// ---- the end of the Sun ----------------------------------------------------------------------------------------------------------------
// p runs from 0 (today) to 1 (the white dwarf). The planets lie at their real distances in au (the Earth is 1); the Sun is drawn larger than it
// is, so the picture is not to scale (the Sun today would be about one pixel wide).
export const END_PLANETS = [
  { id: "mercury", au: 0.387, r: 2.2 },
  { id: "venus", au: 0.723, r: 3.2 },
  { id: "earth", au: 1, r: 3.6 },
];
const AU_PX = 250;
const SUN_X = 28;
export const stageOf = (p) => (p < 0.1 ? "now" : p < 0.6 ? "giant" : p < 0.8 ? "shed" : "dwarf");
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
// the radius of the Sun on the picture, in pixels: small today, growing to about the Earth's orbit, then shrinking to a white dwarf
export function sunRadius(p) {
  if (p < 0.1) return 14;
  if (p < 0.6) return 14 + (246 - 14) * ease((p - 0.1) / 0.5);
  if (p < 0.8) return 246 - (246 - 4) * ease((p - 0.6) / 0.15);
  return 4;
}
// a planet is engulfed when the edge of the giant has passed its orbit (the Earth only perhaps: the picture shows it as open)
export const engulfed = (p, au) => sunRadius(p) >= au * AU_PX - 2 && stageOf(p) === "giant";

// ---- drawing helpers ---------------------------------------------------------------------------------------------------------------------
const mulberry = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// the loop of one picture: it runs as long as the canvas is in the page, and waits when it is not (the step is drawn again from time to time)
function animate(canvas, draw) {
  const ctx = canvas.getContext("2d");
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const t0 = performance.now();
  let lostAt = null; // (a picture that was taken out of the page for good must end its loop: the loop keeps its drawing function, and with it what that holds, alive)
  const frame = (now) => {
    if (!canvas.isConnected) {
      lostAt ??= now;
      if (now - lostAt > 20000) return;
      return void setTimeout(() => requestAnimationFrame(frame), 400);
    }
    lostAt = null;
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    draw(ctx, still ? 0 : (now - t0) / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
const pointOf = (canvas, e) => {
  const r = canvas.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * (canvas.height / SCALE) };
};
// the picture with its answer right below it, so that the eye stays near
// where the finger tapped
function stagebox(canvas, info) {
  const box = document.createElement("div");
  box.className = "sun-stagebox";
  box.append(canvas, info);
  return box;
}
function makeCanvas(h) {
  const c = document.createElement("canvas");
  c.width = W * SCALE;
  c.height = h * SCALE;
  c.className = "sun-canvas";
  c.style.aspectRatio = `${W} / ${h}`;
  return c;
}
function disc(ctx, x, y, r, stops) {
  const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.05, x, y, r);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// ---- 1) find four things on the Sun --------------------------------------------------------------------------------------------------------
const CX = 160;
const CY = 120;
const R = 74;
const SPOTS = [
  { lat: 0.28, lon: 0.2, size: 9 },
  { lat: -0.22, lon: -1.0, size: 7 },
  { lat: 0.34, lon: 2.3, size: 6 },
];
const spotAt = (s, t) => {
  const lon = s.lon + t * 0.13 * (1 - 0.2 * Math.sin(s.lat) ** 2);
  return { x: CX + R * Math.cos(s.lat) * Math.sin(lon), y: CY - R * Math.sin(s.lat), k: Math.cos(lon), size: s.size };
};
const SPICULES = { from: (110 * Math.PI) / 180, to: (230 * Math.PI) / 180 }; // the arc of the limb where they stand (angle from the right, to the top)
const FLARE = { angle: (38 * Math.PI) / 180, span: (26 * Math.PI) / 180 };
const limb = (angle, r = R) => ({ x: CX + Math.cos(angle) * r, y: CY - Math.sin(angle) * r });

function drawSun(ctx, t, found) {
  ctx.fillStyle = "#05070d";
  ctx.fillRect(0, 0, W, 240);
  // the corona: a soft glow and rays that flicker
  const glow = ctx.createRadialGradient(CX, CY, R * 0.9, CX, CY, R + 70);
  glow.addColorStop(0, "rgba(255,214,130,0.5)");
  glow.addColorStop(1, "rgba(255,214,130,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 240);
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const len = 26 + 22 * Math.abs(Math.sin(i * 2.3)) + 8 * Math.sin(t * 0.9 + i * 1.7);
    const p0 = limb(a, R - 2);
    const p1 = limb(a, R + len);
    ctx.strokeStyle = `rgba(255,235,190,${0.1 + 0.05 * Math.sin(t + i)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }
  ctx.restore();
  // the surface, a little restless
  disc(ctx, CX, CY, R, [[0, "#fff6c2"], [0.55, "#ffcf55"], [1, "#f08a1c"]]);
  ctx.save();
  ctx.beginPath();
  ctx.arc(CX, CY, R, 0, Math.PI * 2);
  ctx.clip();
  const rand = mulberry(7);
  for (let i = 0; i < 260; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * R;
    const x = CX + Math.cos(a) * d + Math.sin(t * 0.5 + i) * 0.8;
    const y = CY + Math.sin(a) * d + Math.cos(t * 0.4 + i * 1.3) * 0.8;
    ctx.fillStyle = i % 2 ? `rgba(255,255,230,${0.1 + 0.08 * Math.sin(t + i)})` : `rgba(190,90,0,${0.09 + 0.05 * Math.sin(t * 1.2 + i)})`;
    ctx.beginPath();
    ctx.arc(x, y, 2 + rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // the sunspots turn with the Sun (the equator faster than the poles)
  for (const s of SPOTS) {
    const sp = spotAt(s, t);
    if (sp.k <= 0.12) continue;
    ctx.fillStyle = `rgba(120,50,0,${0.55 * sp.k})`;
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, sp.size * sp.k + 1, sp.size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(35,12,0,${0.85 * sp.k})`;
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y, sp.size * 0.55 * sp.k + 0.5, sp.size * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // the spicules: thin jets at the edge
  ctx.strokeStyle = "rgba(255,170,70,0.85)";
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 70; i++) {
    const a = SPICULES.from + ((SPICULES.to - SPICULES.from) * i) / 69;
    const len = 5 + 9 * Math.abs(Math.sin(i * 3.1 + t * 2.2));
    const sway = Math.sin(t * 1.5 + i) * 0.04;
    const p0 = limb(a, R - 1);
    const p1 = limb(a + sway, R + len);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }
  // the flare: a loop of hot gas that swells and fades
  const pulse = 0.65 + 0.35 * Math.sin(t * 1.6);
  const a0 = limb(FLARE.angle - FLARE.span / 2, R - 2);
  const a1 = limb(FLARE.angle + FLARE.span / 2, R - 2);
  const top = limb(FLARE.angle, R + 20 + 16 * pulse);
  ctx.save();
  ctx.shadowColor = "rgba(255,120,60,0.9)";
  ctx.shadowBlur = 10 + 8 * pulse;
  ctx.strokeStyle = `rgba(255,${110 + 60 * pulse},70,0.95)`;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(a0.x, a0.y);
  ctx.quadraticCurveTo(top.x * 1.0 + (top.x - CX) * 0.35, top.y + (top.y - CY) * 0.35, a1.x, a1.y);
  ctx.stroke();
  ctx.restore();
  // the hints: a pulsing ring on what is not found yet, a green dot on what is
  for (const h of hotspots(t)) {
    if (!h.at) continue;
    if (found.has(h.id)) {
      ctx.fillStyle = "#5be3a0";
      ctx.beginPath();
      ctx.arc(h.at.x, h.at.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#06281a";
      ctx.font = "bold 8px system-ui";
      ctx.textAlign = "center";
      ctx.fillText("✓", h.at.x, h.at.y + 3);
    } else {
      ctx.strokeStyle = `rgba(255,255,255,${0.35 + 0.3 * Math.sin(t * 3 + h.at.x)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(h.at.x, h.at.y, 9 + 3 * Math.sin(t * 3 + h.at.y), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
// what can be found, with the place where its ring is drawn now
function hotspots(t) {
  const visible = SPOTS.map((s) => spotAt(s, t)).filter((s) => s.k > 0.25).sort((a, b) => b.k - a.k);
  return [
    { id: "spot", at: visible[0] ?? null },
    { id: "spicules", at: limb((SPICULES.from + SPICULES.to) / 2, R + 16) },
    { id: "flare", at: limb(FLARE.angle, R + 44) },
    { id: "corona", at: limb((-55 * Math.PI) / 180, R + 46) },
  ];
}
// what a tap hit (the nearest of the four, or null)
function hit(p, t) {
  const found = hotspots(t);
  const d = (a) => Math.hypot(p.x - a.x, p.y - a.y);
  for (const s of SPOTS) {
    const sp = spotAt(s, t);
    if (sp.k > 0.12 && d(sp) < sp.size + 8) return "spot";
  }
  const r = Math.hypot(p.x - CX, p.y - CY);
  const ang = (Math.atan2(CY - p.y, p.x - CX) + Math.PI * 2) % (Math.PI * 2);
  if (r > R - 6 && r < R + 26 && ang >= SPICULES.from - 0.12 && ang <= SPICULES.to + 0.12) return "spicules";
  if (found[2].at && d(found[2].at) < 26) return "flare";
  if (r > R + 24 && r < R + 80) return "corona";
  return null;
}

// ---- 2) the journey into the Sun ------------------------------------------------------------------------------------------------------------
// from the outside to the inside; "r" is the outer radius of the layer on the (schematic) picture
export const LAYERS = [
  { id: "corona", r: 112, colour: "#f4e2b0" },
  { id: "chromosphere", r: 92, colour: "#ff8f6b" },
  { id: "photosphere", r: 86, colour: "#ffd24d" },
  { id: "convection", r: 80, colour: "#ff9f2e" },
  { id: "radiation", r: 52, colour: "#e8622a" },
  { id: "core", r: 24, colour: "#fff3c4" },
];
function drawInside(ctx, t, at) {
  ctx.fillStyle = "#05070d";
  ctx.fillRect(0, 0, W, 240);
  const cx = 160;
  const cy = 120;
  LAYERS.forEach((layer, i) => {
    const on = i === at;
    ctx.globalAlpha = on ? 1 : 0.55;
    ctx.fillStyle = layer.colour;
    ctx.beginPath();
    ctx.arc(cx, cy, layer.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  });
  // the layer picked: its ring in white, the layer below is cut off by the next circle
  const layer = LAYERS[at];
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, layer.r, 0, Math.PI * 2);
  ctx.stroke();
  // the core: sparks of fusion
  const rand = mulberry(11);
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * 20;
    const s = 0.5 + 0.5 * Math.sin(t * 4 + i * 2.1);
    ctx.fillStyle = `rgba(255,255,255,${0.2 + 0.7 * s})`;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.8 + s * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // the probe, on its way in
  const rIn = LAYERS[at + 1]?.r ?? 0;
  const mid = (layer.r + rIn) / 2;
  const x = cx + mid * 0.7071;
  const y = cy - mid * 0.7071;
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(cx + 125 * 0.7071, cy - 125 * 0.7071);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#05070d";
  ctx.beginPath();
  ctx.arc(x, y, 2, 0, Math.PI * 2);
  ctx.fill();
}

// ---- 3) the end of the Sun ---------------------------------------------------------------------------------------------------------------------
function drawEnd(ctx, t, p) {
  ctx.fillStyle = "#05070d";
  ctx.fillRect(0, 0, W, 180);
  const cy = 90;
  const stage = stageOf(p);
  const R2 = sunRadius(p);
  // the orbits and the planets (the sun is clipped to the picture; it reaches out of it on the left)
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1;
  for (const pl of END_PLANETS) {
    ctx.beginPath();
    ctx.arc(SUN_X, cy, pl.au * AU_PX, -0.4, 0.4);
    ctx.stroke();
  }
  // the shed layers: a cloud that grows and fades
  if (p >= 0.6) {
    const q = Math.min(1, (p - 0.6) / 0.4);
    const rr = 40 + 260 * q;
    const g = ctx.createRadialGradient(SUN_X, cy, rr * 0.55, SUN_X, cy, rr);
    g.addColorStop(0, "rgba(120,200,255,0)");
    g.addColorStop(0.8, `rgba(130,210,255,${0.35 * (1 - q * 0.8)})`);
    g.addColorStop(1, "rgba(120,200,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 180);
  }
  // the Sun: yellow, then more and more red
  const red = stage === "now" ? 0 : stage === "giant" ? Math.min(1, (p - 0.1) / 0.3) : stage === "shed" ? 1 : 0;
  const rgb = (a, b) => Math.round(a + (b - a) * red);
  if (stage === "dwarf") {
    const g = ctx.createRadialGradient(SUN_X, cy, 0, SUN_X, cy, 26);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.2, "rgba(210,230,255,0.9)");
    g.addColorStop(1, "rgba(150,190,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(SUN_X, cy, 26, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.save();
    ctx.shadowColor = `rgba(255,${rgb(190, 80)},40,0.8)`;
    ctx.shadowBlur = 18;
    disc(ctx, SUN_X, cy, R2, [[0, `rgb(255,${rgb(240, 170)},${rgb(150, 90)})`], [0.7, `rgb(${rgb(255, 235)},${rgb(200, 90)},${rgb(70, 30)})`], [1, `rgb(${rgb(240, 160)},${rgb(130, 40)},20)`]]);
    ctx.restore();
  }
  // the planets: a planet inside the giant is gone; the Earth is shown as open ("perhaps")
  for (const pl of END_PLANETS) {
    const x = SUN_X + pl.au * AU_PX;
    const gone = engulfed(p, pl.au) || ((stage === "shed" || stage === "dwarf") && pl.au < 0.9);
    if (gone) continue;
    const maybe = pl.id === "earth" && (stage === "shed" || stage === "dwarf" || (stage === "giant" && R2 > 200)); // what became of the Earth is open
    ctx.globalAlpha = maybe ? 0.5 + 0.4 * Math.sin(t * 5) : 1;
    ctx.fillStyle = pl.id === "earth" ? "#4fa3ff" : pl.id === "venus" ? "#e8c878" : "#a8a49c";
    ctx.beginPath();
    ctx.arc(x, cy, pl.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (maybe) {
      ctx.fillStyle = "#fff";
      ctx.font = "bold 12px system-ui";
      ctx.textAlign = "center";
      ctx.fillText("?", x, cy - 9);
    }
  }
}

// ---- the texts ---------------------------------------------------------------------------------------------------------------------------------
const TEXT = {
  en: {
    findTitle: "Find four things on the Sun",
    findHint: "Tap what looks interesting. The rings show where something is.",
    found: (n) => `${n} of 4 found`,
    all: "All four found. The Sun is more than a bright ball: it is restless.",
    things: {
      spot: { name: "Sunspot", text: "Looks dark, but is only slightly cooler than its surroundings. Here the magnetic field pokes out. 1,600 to 160,900 km across: some larger than the Earth." },
      spicules: { name: "Spicules", text: "Up to 10 million jets of hot gas, like blades of grass. Up to 100 km per second fast and about 9,700 km high." },
      flare: { name: "Solar flare", text: "A burst of light and particles when magnetic energy is released. The most powerful explosions in the Solar System." },
      corona: { name: "The corona", text: "The thin outer atmosphere. Much hotter than the layers below it. Why is still unsolved." },
    },
    insideTitle: "A journey into the Sun",
    insideHint: "A drawing, not to scale. Tap a layer or dive in.",
    dive: "Dive in",
    layers: {
      corona: { name: "Corona", text: "The outer atmosphere. Much hotter than the surface: an unsolved puzzle." },
      chromosphere: { name: "Chromo­sphere", text: "A thin layer above the surface." },
      photosphere: { name: "Photo­sphere", text: "The visible surface, about 5,500 °C. Most of the light leaves from here." },
      convection: { name: "Convection zone", text: "Just below the surface. Hot gas rises here and sinks again." },
      radiation: { name: "Radiative zone", text: "Between the core and the convection zone." },
      core: { name: "Core", text: "About 15 million °C. Here hydrogen fuses into helium: the power of the Sun." },
    },
    flare3d: "See an eruption in 3D",
    end3d: "See the end of the Sun in 3D",
    endTitle: "How does the Sun end?",
    endHint: "Move the slider or play the film. Not to scale: the Sun is drawn larger than it is.",
    play: "Play",
    replay: "Play again",
    today: "Today",
    later: "In about 5 billion years and after",
    stages: {
      now: "Today the Sun fuses hydrogen into helium in its core, as it has for about 4.6 billion years.",
      giant: "When the hydrogen in its core is used up, the Sun swells into a red giant. It will engulf Mercury and Venus, and possibly the Earth: NASA does not say for sure. The picture shows the Earth as open.",
      shed: "The red giant sheds its outer layers. They drift away as an expanding cloud, a planetary nebula.",
      dwarf: "What remains is a white dwarf, usually about the size of the Earth. It slowly cools over billions of years.",
    },
    planets: { mercury: "Mercury", venus: "Venus", earth: "Earth" },
  },
  de: {
    findTitle: "Finde vier Dinge auf der Sonne",
    findHint: "Tippe auf das, was interessant aussieht. Die Ringe zeigen, wo etwas ist.",
    found: (n) => `${n} von 4 gefunden`,
    all: "Alle vier gefunden. Die Sonne ist mehr als eine helle Kugel: Sie ist unruhig.",
    things: {
      spot: { name: "Sonnenfleck", text: "Sieht dunkel aus, ist aber nur etwas kühler als die Umgebung. Hier drückt das Magnetfeld nach außen. 1.600 bis 160.900 km groß: manche größer als die Erde." },
      spicules: { name: "Spikulen", text: "Bis zu 10 Millionen Strahlen aus heißem Gas, wie Grashalme. Bis zu 100 km pro Sekunde schnell und etwa 9.700 km hoch." },
      flare: { name: "Sonneneruption (Flare)", text: "Ein Ausbruch von Licht und Teilchen, wenn magnetische Energie frei wird. Die stärksten Explosionen im Sonnensystem." },
      corona: { name: "Die Korona", text: "Die dünne äußere Atmosphäre. Viel heißer als die Schichten darunter. Warum, ist bis heute ungelöst." },
    },
    insideTitle: "Eine Reise ins Innere der Sonne",
    insideHint: "Eine Zeichnung, nicht maßstabsgetreu. Tippe eine Schicht an oder tauche ein.",
    dive: "Eintauchen",
    layers: {
      corona: { name: "Korona", text: "Die äußere Atmosphäre. Viel heißer als die Oberfläche: ein ungelöstes Rätsel." },
      chromosphere: { name: "Chromo­sphäre", text: "Eine dünne Schicht über der Oberfläche." },
      photosphere: { name: "Photo­sphäre", text: "Die sichtbare Oberfläche, etwa 5.500 °C. Von hier kommt das meiste Licht." },
      convection: { name: "Konvektions­zone", text: "Direkt unter der Oberfläche. Hier steigt heißes Gas auf und sinkt wieder ab." },
      radiation: { name: "Strahlungs­zone", text: "Zwischen dem Kern und der Konvektionszone." },
      core: { name: "Kern", text: "Etwa 15 Millionen °C. Hier verschmilzt Wasserstoff zu Helium: die Kraft der Sonne." },
    },
    flare3d: "Eine Eruption in 3D ansehen",
    end3d: "Das Ende der Sonne in 3D ansehen",
    endTitle: "Wie endet die Sonne?",
    endHint: "Zieh den Regler oder spiel den Film ab. Nicht maßstabsgetreu: Die Sonne ist größer gezeichnet, als sie ist.",
    play: "Abspielen",
    replay: "Nochmal abspielen",
    today: "Heute",
    later: "In etwa 5 Milliarden Jahren und danach",
    stages: {
      now: "Heute verschmilzt die Sonne in ihrem Kern Wasserstoff zu Helium, so wie seit etwa 4,6 Milliarden Jahren.",
      giant: "Ist der Wasserstoff im Kern verbraucht, bläht sich die Sonne zum Roten Riesen auf. Sie verschluckt Merkur und Venus, und möglicherweise die Erde: Das sagt die NASA nicht sicher. Das Bild zeigt die Erde als offen.",
      shed: "Der Rote Riese stößt seine äußeren Schichten ab. Sie treiben als wachsende Wolke davon, ein planetarischer Nebel.",
      dwarf: "Übrig bleibt ein Weißer Zwerg, meist etwa so groß wie die Erde. Er kühlt über Milliarden Jahre langsam ab.",
    },
    planets: { mercury: "Merkur", venus: "Venus", earth: "Erde" },
  },
  ja: {
    findTitle: "太陽の上で4つのものを探そう",
    findHint: "気になるところをタップしよう。輪が何かのある場所を示します。",
    found: (n) => `4つ中${n}つ発見`,
    all: "4つすべて見つけました。太陽はただの明るい球ではありません。いつも動き続けています。",
    things: {
      spot: { name: "黒点", text: "暗く見えますが、まわりより少し温度が低いだけです。ここでは磁場が突き出ています。直径1,600から160,900 km。地球より大きいものもあります。" },
      spicules: { name: "スピキュール", text: "草の葉のような熱いガスの噴出が最大1000万本。秒速最大100 kmで、高さは約9,700 kmです。" },
      flare: { name: "太陽フレア", text: "磁気のエネルギーが解き放たれるときの、光と粒子の爆発。太陽系で最も強力な爆発です。" },
      corona: { name: "コロナ", text: "薄い外側の大気。下の層よりずっと熱いのです。その理由はまだ解明されていません。" },
    },
    insideTitle: "太陽の中への旅",
    insideHint: "絵なので縮尺どおりではありません。層をタップするか、中にもぐろう。",
    dive: "もぐる",
    layers: {
      corona: { name: "コロナ", text: "外側の大気。表面よりずっと熱いのです。未解決のなぞです。" },
      chromosphere: { name: "彩層", text: "表面の上の薄い層。" },
      photosphere: { name: "光球", text: "見えている表面で、約5,500 °C。光のほとんどはここから出ていきます。" },
      convection: { name: "対流層", text: "表面のすぐ下。ここでは熱いガスが上がり、また沈みます。" },
      radiation: { name: "放射層", text: "中心核と対流層の間。" },
      core: { name: "中心核", text: "約1500万 °C。ここで水素が融合してヘリウムになります。これが太陽の力です。" },
    },
    flare3d: "噴出を3Dで見る",
    end3d: "太陽の最期を3Dで見る",
    endTitle: "太陽はどう終わる？",
    endHint: "スライダーを動かすか、映像を再生しよう。縮尺どおりではありません。太陽は実際より大きく描いています。",
    play: "再生",
    replay: "もう一度再生",
    today: "今",
    later: "約50億年後とその先",
    stages: {
      now: "今、太陽は中心核で水素を融合してヘリウムにしています。約46億年前からずっとそうしてきました。",
      giant: "中心核の水素を使い果たすと、太陽はふくらんで赤色巨星になります。水星と金星をのみこみ、地球ものみこむかもしれません。NASAははっきりとは言っていません。絵では地球をどちらとも決めずに描いています。",
      shed: "赤色巨星は外側の層を放出します。それは広がる雲、惑星状星雲となって流れ去ります。",
      dwarf: "残るのは白色矮星で、ふつうは地球くらいの大きさです。何十億年もかけてゆっくり冷えていきます。",
    },
    planets: { mercury: "水星", venus: "金星", earth: "地球" },
  },
  bg: {
    findTitle: "Намери четири неща на Слънцето",
    findHint: "Докосни това, което изглежда интересно. Кръговете показват къде има нещо.",
    found: (n) => `${n} от 4 намерени`,
    all: "И четирите са намерени. Слънцето е повече от светла топка: то е неспокойно.",
    things: {
      spot: { name: "Слънчево петно", text: "Изглежда тъмно, но е само малко по-хладно от околността си. Тук магнитното поле излиза навън. От 1600 до 160 900 km в диаметър: някои са по-големи от Земята." },
      spicules: { name: "Спикули", text: "До 10 милиона струи горещ газ, като стръкове трева. Бързи до 100 km в секунда и високи около 9700 km." },
      flare: { name: "Слънчево избухване", text: "Изблик на светлина и частици, когато се освободи магнитна енергия. Най-мощните експлозии в Слънчевата система." },
      corona: { name: "Короната", text: "Тънката външна атмосфера. Много по-гореща от слоевете под нея. Защо, още не е изяснено." },
    },
    insideTitle: "Пътуване в Слънцето",
    insideHint: "Рисунка, не в мащаб. Докосни слой или се гмурни.",
    dive: "Гмурни се",
    layers: {
      corona: { name: "Корона", text: "Външната атмосфера. Много по-гореща от повърхността: нерешена загадка." },
      chromosphere: { name: "Хромо­сфера", text: "Тънък слой над повърхността." },
      photosphere: { name: "Фото­сфера", text: "Видимата повърхност, около 5500 °C. Оттук излиза по-голямата част от светлината." },
      convection: { name: "Конвективна зона", text: "Точно под повърхността. Тук горещ газ се издига и пак потъва." },
      radiation: { name: "Зона на излъчване", text: "Между ядрото и конвективната зона." },
      core: { name: "Ядро", text: "Около 15 милиона °C. Тук водородът се слива в хелий: силата на Слънцето." },
    },
    flare3d: "Виж изригване в 3D",
    end3d: "Виж края на Слънцето в 3D",
    endTitle: "Как ще свърши Слънцето?",
    endHint: "Премести плъзгача или пусни филма. Не в мащаб: Слънцето е нарисувано по-голямо, отколкото е.",
    play: "Пусни",
    replay: "Пусни отново",
    today: "Днес",
    later: "След около 5 милиарда години и по-късно",
    stages: {
      now: "Днес Слънцето слива водород в хелий в ядрото си, както прави от около 4,6 милиарда години.",
      giant: "Когато водородът в ядрото му свърши, Слънцето ще се раздуе в червен гигант. Ще погълне Меркурий и Венера, а може би и Земята: НАСА не казва със сигурност. Картината оставя Земята под въпрос.",
      shed: "Червеният гигант изхвърля външните си слоеве. Те се отдалечават като разширяващ се облак, планетарна мъглявина.",
      dwarf: "Остава бяло джудже, обикновено с размера на Земята. То бавно изстива за милиарди години.",
    },
    planets: { mercury: "Меркурий", venus: "Венера", earth: "Земя" },
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en;

// ---- the parts as elements --------------------------------------------------------------------------------------------------------------------
const el = (tag, cls, content) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (content != null) e.textContent = content;
  return e;
};
const card = (name, text) => {
  const box = el("div", "sun-card");
  box.setAttribute("role", "status");
  box.append(el("strong", "", name), el("p", "", text));
  return box;
};

// a button that shows the same thing in the 3D view behind the panel (main.js, EXHIBITS.sunflare and EXHIBITS.sunend)
const threeD = (label, go) => {
  const b = el("button", "uni-primary sun-3d", label);
  b.type = "button";
  b.addEventListener("click", go);
  return b;
};

export function sunExplore(lang, show) {
  const tx = textOf(lang);
  const root = el("div", "sun-part");
  root.append(el("h4", "", tx.findTitle), el("p", "hint", tx.findHint));
  const canvas = makeCanvas(240);
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", tx.findTitle);
  const info = el("div", "sun-info");
  const count = el("p", "sun-count", tx.found(0));
  const found = new Set();
  let clock = 0;
  animate(canvas, (ctx, t) => ((clock = t), drawSun(ctx, t, found)));
  canvas.addEventListener("pointerdown", (e) => {
    const id = hit(pointOf(canvas, e), clock);
    if (!id) return;
    found.add(id);
    info.replaceChildren(card(tx.things[id].name, tx.things[id].text));
    count.textContent = found.size === 4 ? tx.all : tx.found(found.size);
    count.classList.toggle("done", found.size === 4);
  });
  root.append(stagebox(canvas, info), count);
  if (show) root.append(threeD(tx.flare3d, () => show("view:sunflare")));
  return root;
}

export function sunInside(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-part");
  root.append(el("h4", "", tx.insideTitle), el("p", "hint", tx.insideHint));
  const canvas = makeCanvas(240);
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", tx.insideTitle);
  let at = 0;
  const info = el("div", "sun-info");
  const row = el("div", "sun-layers");
  const buttons = LAYERS.map((layer, i) => {
    const b = el("button", "sun-layer", tx.layers[layer.id].name);
    b.type = "button";
    b.style.borderColor = layer.colour;
    b.style.setProperty("--c", layer.colour); // the colour of the layer fills the button that is on
    b.addEventListener("click", () => (stopDive(), pick(i)));
    row.append(b);
    return b;
  });
  const pick = (i) => {
    at = i;
    buttons.forEach((b, k) => b.classList.toggle("on", k === i));
    info.replaceChildren(card(tx.layers[LAYERS[i].id].name, tx.layers[LAYERS[i].id].text));
  };
  let timer = 0;
  const stopDive = () => {
    clearInterval(timer);
    dive.disabled = false;
  };
  const dive = el("button", "uni-primary", tx.dive);
  dive.type = "button";
  dive.addEventListener("click", () => {
    stopDive();
    dive.disabled = true;
    pick(0);
    timer = setInterval(() => {
      if (at >= LAYERS.length - 1) return stopDive();
      pick(at + 1);
    }, 2600);
  });
  pick(0);
  animate(canvas, (ctx, t) => drawInside(ctx, t, at));
  root.append(stagebox(canvas, info), row, dive);
  return root;
}

export function sunEnd(lang, show) {
  const tx = textOf(lang);
  const root = el("div", "sun-part");
  root.append(el("h4", "", tx.endTitle), el("p", "hint", tx.endHint));
  const canvas = makeCanvas(180);
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", tx.endTitle);
  const slider = el("input", "sun-slider");
  slider.type = "range";
  slider.min = "0";
  slider.max = "1000";
  slider.value = "0";
  slider.setAttribute("aria-label", tx.endTitle);
  const when = el("strong", "sun-when");
  const stage = el("p", "sun-stage-text");
  const play = el("button", "uni-primary", tx.play);
  play.type = "button";
  const label = () => {
    const p = Number(slider.value) / 1000;
    when.textContent = p < 0.1 ? tx.today : tx.later;
    stage.textContent = tx.stages[stageOf(p)];
  };
  slider.addEventListener("input", () => (cancelAnimationFrame(raf), (play.disabled = false), label()));
  let raf = 0;
  play.addEventListener("click", () => {
    cancelAnimationFrame(raf);
    slider.value = "0";
    play.disabled = true;
    const t0 = performance.now();
    const step = (now) => {
      const share = Math.min(1, (now - t0) / 16000);
      slider.value = String(Math.round(share * 1000));
      label();
      if (share < 1) raf = requestAnimationFrame(step);
      else (play.disabled = false), (play.textContent = tx.replay);
    };
    raf = requestAnimationFrame(step);
  });
  label();
  animate(canvas, (ctx, t) => drawEnd(ctx, t, Number(slider.value) / 1000));
  root.append(canvas, slider, when, stage, play);
  if (show) root.append(threeD(tx.end3d, () => show("view:sunend")));
  return root;
}
