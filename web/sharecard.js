// Pictures to share ("Your star", "Your age on the planets", "The sky at your birth"): drawn in the browser on a canvas of 1080 x 1350 pixels
// (the size that phones and most apps show whole), with the name and the address of the site at the bottom, so that a shared picture leads back
// here. The background is a part of the real Milky Way (ESO/S. Brunier, CC BY 4.0, credited on the picture), the planets are lit spheres made
// from the NASA maps of the page (Venus, Saturn, Uranus and Neptune have no usable map and are painted in their colours, as in the 3D view).
// The page sends nothing: the picture goes only where the visitor shares it (the share sheet of the phone or of the system), or is saved as a
// file. The link in the message carries ?ref=share-<kind>, so that the visits it brings can be counted (stats.js, trackShareArrival).

import { track } from "./stats.js";

export const SITE = "space.todorvankov.com";
export const W = 1080;
export const H = 1350;
const FAMILY = "system-ui, 'Segoe UI', sans-serif";
export const font = (weight, size, family = FAMILY) => `${weight} ${size}px ${family}`;
// the credit of the Milky Way, as its licence asks (with what was changed); each picture adds its own sources
const CREDIT = "Milky Way: ESO/S. Brunier, CC BY 4.0, cropped and darkened";

// ---------------------------------------------------------------- pictures of the page, loaded once
const images = new Map();
export function loadImage(src) {
  if (!images.has(src))
    images.set(
      src,
      new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = src;
      }).catch((e) => {
        images.delete(src); // tried again the next time
        throw e;
      })
    );
  return images.get(src);
}
// The pixels of a map, made smaller (1024 x 512 is enough for a sphere on the picture). Only these small pixels are kept, not the big picture
// (a map of 4096 x 2048 takes 32 MB once decoded); where the browser can, it decodes and shrinks the picture outside the main thread
// (createImageBitmap), so that the page does not stop for it. A map that fails is tried again the next time.
const maps = new Map();
// on a phone the view loads half-size maps of these two (main.js, PHONE_PICTURES): take the same files, not the large ones again
const PHONE_MAPS = { "textures/mercury.jpg": "textures/mercury_2k.webp", "textures/mars.jpg": "textures/mars_2k.jpg", "textures/pluto.jpg": "textures/pluto_2k.webp" };
async function decodeSmall(file, width, height) {
  const src = (globalThis.matchMedia?.("(max-width: 640px)").matches && PHONE_MAPS[file]) || file;
  if (typeof createImageBitmap === "function") {
    try {
      const blob = await (await fetch(src)).blob(); // from the cache: the 3D view has loaded the same file
      return await createImageBitmap(blob, { resizeWidth: width, resizeHeight: height, resizeQuality: "medium" });
    } catch {
      // not possible here: an image element below
    }
  }
  return new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = src;
  });
}
function mapPixels(src) {
  if (!maps.has(src))
    maps.set(
      src,
      decodeSmall(src, 1024, 512)
        .then((img) => {
          const c = document.createElement("canvas");
          c.width = 1024;
          c.height = 512;
          // read once, never shown: a canvas kept in memory (willReadFrequently) gives its pixels back at once, one on the graphics card
          // has to copy them back first (1.6 s for the maps of the dock, measured in Chrome on Windows)
          const g = c.getContext("2d", { willReadFrequently: true });
          g.drawImage(img, 0, 0, c.width, c.height);
          img.close?.(); // an ImageBitmap gives its memory back at once
          return g.getImageData(0, 0, c.width, c.height);
        })
        .catch((e) => {
          maps.delete(src);
          throw e;
        })
    );
  return maps.get(src);
}
const BACKDROP = "textures/milkyway.webp";
// The maps of the planets (the textures of the 3D view) and what is painted: [r, g, b] by latitude and longitude (radians).
export const PLANET_LOOK = {
  Mercury: { map: "textures/mercury.jpg", lon: 0.6 },
  Venus: { paint: (lat, lon) => shadeOf([236, 206, 146], 0.93 + 0.07 * Math.sin(lat * 7 + Math.sin(lon * 2) * 0.8)) },
  Earth: { map: "textures/earth_day.jpg", clouds: "textures/earth_clouds.webp", lon: 0.35, glow: "120,170,255" },
  Mars: { map: "textures/mars.jpg", lon: -1.2 },
  Jupiter: { map: "textures/jupiter.jpg", lon: 0.4 },
  Saturn: { paint: (lat) => mix([232, 214, 168], [198, 168, 112], 0.5 + 0.5 * Math.sin(lat * 16)), ring: "222,204,160" },
  Uranus: { paint: (lat) => shadeOf([164, 228, 234], 0.95 + 0.08 * Math.abs(Math.sin(lat))) },
  Neptune: { paint: (lat) => shadeOf([78, 116, 222], 0.9 + 0.1 * Math.cos(lat * 9)) },
  Moon: { map: "textures/moon.webp", lon: 0 },
  Pluto: { map: "textures/pluto.jpg", lon: 3.14 },
};
// An exoplanet has no picture: a smooth sphere in a colour by its temperature (cold blue to hot red, the same scale as in My Universe), with
// soft bands, as a sign and not as a surface.
export function exoLook(kelvin) {
  const k = kelvin ?? 300;
  const c = k < 200 ? [207, 227, 255] : k < 330 ? [77, 143, 224] : k < 600 ? [217, 160, 102] : k < 1200 ? [200, 100, 58] : [255, 122, 61];
  return { paint: (lat) => shadeOf(c, 0.9 + 0.1 * Math.sin(lat * 5)) };
}
const shadeOf = (c, k) => c.map((x) => x * k);
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
// Load the backdrop and the maps before the visitor clicks "Share", so that the share sheet opens at once (some browsers allow it only right
// after the click).
export function preload(planets = []) {
  const list = [loadImage(BACKDROP)];
  for (const name of planets) {
    const look = PLANET_LOOK[name];
    if (look?.map) list.push(mapPixels(look.map));
    if (look?.clouds) list.push(mapPixels(look.clouds));
  }
  return Promise.all(list).catch(() => null);
}

// ---------------------------------------------------------------- drawing helpers
// The lines of a text that fit into maxWidth with the current font.
export function wrap(g, text, maxWidth) {
  const lines = [];
  let line = "";
  // words, or single characters for languages without spaces (Japanese)
  const parts = text.includes(" ") ? text.split(" ") : [...text];
  const joiner = text.includes(" ") ? " " : "";
  for (const w of parts) {
    const next = line ? `${line}${joiner}${w}` : w;
    if (g.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
// One line, made smaller until it fits into maxWidth.
export function fitText(g, text, x, y, maxWidth, weight, size) {
  let s = size;
  do g.font = font(weight, s);
  while (g.measureText(text).width > maxWidth && (s -= 2) > 16);
  g.fillText(text, x, y);
}
export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
// A dark glass panel over the backdrop.
export function panel(g, x, y, w, h, r = 32, stroke = "rgba(255,255,255,0.14)", fill = "rgba(8,11,20,0.55)") {
  roundRect(g, x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = stroke;
  g.lineWidth = 2;
  g.stroke();
}
// The colour of a star from its temperature (a fit to the colour of a black body, Tanner Helland), as "r,g,b".
export function starColor(kelvin = 5772) {
  const k = Math.min(40000, Math.max(1000, kelvin)) / 100;
  const r = k <= 66 ? 255 : 329.7 * Math.pow(k - 60, -0.1332);
  const gr = k <= 66 ? 99.47 * Math.log(k) - 161.12 : 288.12 * Math.pow(k - 60, -0.0755);
  const b = k >= 66 ? 255 : k <= 19 ? 0 : 138.52 * Math.log(k - 10) - 305.04;
  return [r, gr, b].map((x) => Math.round(Math.min(255, Math.max(0, x)))).join(",");
}
// A star: a white core, a halo in its colour and four thin rays.
export function drawStar(g, x, y, radius, rgb = "255,236,210") {
  const halo = g.createRadialGradient(x, y, 0, x, y, radius);
  halo.addColorStop(0, "rgba(255,255,255,1)");
  halo.addColorStop(0.06, "rgba(255,255,255,0.95)");
  halo.addColorStop(0.18, `rgba(${rgb},0.6)`);
  halo.addColorStop(0.45, `rgba(${rgb},0.16)`);
  halo.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = halo;
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  g.save();
  g.translate(x, y);
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    const ray = g.createLinearGradient(0, 0, radius * 1.15, 0);
    ray.addColorStop(0, `rgba(${rgb},0.75)`);
    ray.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = ray;
    g.beginPath();
    g.moveTo(0, -radius * 0.012);
    g.lineTo(radius * 1.15, 0);
    g.lineTo(0, radius * 0.012);
    g.fill();
  }
  g.restore();
}
// The part of the real Milky Way behind a picture: at (0 to 1) chooses the part of the panorama, darkened so that the text can be read.
function drawBackdrop(g, img, at) {
  if (img) {
    const sh = img.height * 0.5;
    const sw = (sh * W) / H;
    const sx = Math.min(img.width - sw, Math.max(0, img.width * at - sw / 2));
    g.drawImage(img, sx, (img.height - sh) / 2, sw, sh, 0, 0, W, H);
  } else {
    g.fillStyle = "#05060a";
    g.fillRect(0, 0, W, H);
  }
  const dark = g.createLinearGradient(0, 0, 0, H);
  dark.addColorStop(0, "rgba(4,6,12,0.8)");
  dark.addColorStop(0.3, "rgba(4,6,12,0.32)");
  dark.addColorStop(0.7, "rgba(4,6,12,0.42)");
  dark.addColorStop(1, "rgba(4,6,12,0.9)");
  g.fillStyle = dark;
  g.fillRect(0, 0, W, H);
}

// One sphere per task: the first opening of My Universe draws about 40 small pictures, and drawn in one go they stopped the page for seconds
// (2.7 s on a desktop computer). Each sphere waits for its turn, and between two of them the page can react (a click, a frame of the map).
let queue = Promise.resolve();
const turn = () => (queue = queue.then(() => new Promise((resolve) => setTimeout(resolve, 0))));

// A planet as a lit sphere, from its map or painted; the light comes from the upper left. Saturn gets its rings, the Earth its clouds and a
// thin blue air. name: a planet of the Solar System (or "Moon"), or a look of its own ({ map } or { paint }, see exoLook).
export async function drawPlanet(g, name, cx, cy, r) {
  const look = typeof name === "string" ? PLANET_LOOK[name] : name;
  if (!look) return;
  const map = look.map ? await mapPixels(look.map) : null;
  const clouds = look.clouds ? await mapPixels(look.clouds) : null;
  await turn();
  const ringBack = () => ring(g, cx, cy, r, look.ring, Math.PI, Math.PI * 2);
  if (look.ring) ringBack();
  const size = Math.ceil(r * 2);
  const off = document.createElement("canvas");
  off.width = off.height = size;
  const og = off.getContext("2d");
  const out = og.createImageData(size, size);
  const L = [-0.55, -0.45, 0.7];
  const len = Math.hypot(...L);
  const sample = (data, lon, lat) => {
    const u = (((lon / (Math.PI * 2) + 0.5) % 1) + 1) % 1;
    const v = Math.min(0.9999, Math.max(0, 0.5 - lat / Math.PI));
    const i = (Math.floor(v * data.height) * data.width + Math.floor(u * data.width)) * 4;
    return [data.data[i], data.data[i + 1], data.data[i + 2]];
  };
  for (let py = 0; py < size; py++)
    for (let px = 0; px < size; px++) {
      const x = (px + 0.5 - r) / r;
      const y = (py + 0.5 - r) / r;
      const d2 = x * x + y * y;
      if (d2 > 1) continue;
      const z = Math.sqrt(1 - d2);
      const lat = Math.asin(-y);
      const lon = (look.lon ?? 0) + Math.atan2(x, z);
      let c = map ? sample(map, lon, lat) : look.paint(lat, lon);
      if (clouds) {
        const k = sample(clouds, lon, lat)[0] / 255;
        c = mix(c, [255, 255, 255], k * 0.85);
      }
      const light = Math.max(0, (x * L[0] + y * L[1] + z * L[2]) / len);
      const k = (0.06 + 0.94 * light) * (0.8 + 0.2 * z);
      const edge = Math.min(1, (1 - Math.sqrt(d2)) * r);
      const i = (py * size + px) * 4;
      out.data[i] = Math.min(255, c[0] * k);
      out.data[i + 1] = Math.min(255, c[1] * k);
      out.data[i + 2] = Math.min(255, c[2] * k);
      out.data[i + 3] = 255 * edge;
    }
  og.putImageData(out, 0, 0);
  g.drawImage(off, cx - r, cy - r);
  if (look.glow) {
    const air = g.createRadialGradient(cx, cy, r * 0.92, cx, cy, r * 1.12);
    air.addColorStop(0, `rgba(${look.glow},0)`);
    air.addColorStop(0.45, `rgba(${look.glow},0.45)`);
    air.addColorStop(1, `rgba(${look.glow},0)`);
    g.fillStyle = air;
    g.beginPath();
    g.arc(cx, cy, r * 1.12, 0, Math.PI * 2);
    g.fill();
  }
  if (look.ring) ring(g, cx, cy, r, look.ring, 0, Math.PI);
}
// Saturn's rings as a few bands, the half behind the planet first and the front half after it.
function ring(g, cx, cy, r, rgb, from, to) {
  g.save();
  g.translate(cx, cy);
  g.rotate(-0.38);
  for (const [k, a, w] of [[1.35, 0.35, 0.1], [1.55, 0.7, 0.16], [1.78, 0.55, 0.14], [2.0, 0.3, 0.08]]) {
    g.strokeStyle = `rgba(${rgb},${a})`;
    g.lineWidth = r * w;
    g.beginPath();
    g.ellipse(0, 0, r * k, r * k * 0.3, 0, from, to);
    g.stroke();
  }
  g.restore();
}

// ---------------------------------------------------------------- small pictures for the page (My Universe)
// A planet or a star as a canvas of the size the stylesheet gives it, drawn at up to twice the pixels, so that it is sharp on a phone. Each one
// is drawn once per look and size and then copied, because the panel is drawn again after every change. Until it is drawn, the canvas shows
// the plain colour of its class (uni-orb, star-glow, age-dot); then it gets the class "drawn".
const drawnSpheres = new Map();
function sphereCanvas(key, cls, size, draw) {
  const px = Math.round(size * Math.min(2, window.devicePixelRatio || 1));
  const c = document.createElement("canvas");
  c.width = c.height = px;
  c.className = cls;
  c.setAttribute("aria-hidden", "true");
  const id = `${key}:${px}`;
  if (!drawnSpheres.has(id))
    drawnSpheres.set(
      id,
      (async () => {
        const off = document.createElement("canvas");
        off.width = off.height = px;
        await draw(off.getContext("2d"), px);
        return off;
      })().catch(() => (drawnSpheres.delete(id), null))
    );
  drawnSpheres.get(id).then((off) => {
    if (!off) return;
    c.getContext("2d").drawImage(off, 0, 0);
    c.classList.add("drawn");
  });
  return c;
}
// name: a planet of the Solar System, or null with temp for an exoplanet; size: the size on the screen in CSS pixels.
export function planetCanvas({ name, temp }, cls, size) {
  const look = name ? name : exoLook(temp);
  const key = name ?? `exo-${Math.round((temp ?? 300) / 50)}`;
  const share = name === "Saturn" ? 0.45 : name === "Earth" ? 0.86 : 0.94; // room for the rings and the air
  return sphereCanvas(key, cls, size, (g, px) => drawPlanet(g, look, px / 2, px / 2, (px / 2) * share));
}
export function starCanvas(kelvin, cls, size) {
  const rgb = starColor(kelvin ?? 5772);
  return sphereCanvas(`star-${rgb}`, cls, size, (g, px) => {
    // a fuller light than on the big pictures, so that the star reads at this small size
    const r = px / 2;
    const light = g.createRadialGradient(r, r, 0, r, r, r);
    light.addColorStop(0, `rgba(${rgb},0.9)`);
    light.addColorStop(0.3, `rgba(${rgb},0.45)`);
    light.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = light;
    g.fillRect(0, 0, px, px);
    drawStar(g, r, r, r, rgb);
  });
}

// A badge as a medal: a golden rim, a night-blue face and a picture of what it is for, with the planets and stars of the pictures above. A badge
// not earned yet uses the same medal, made grey by the stylesheet (badge-medal.locked).
const TAU = Math.PI * 2;
const EMBLEM = {
  "first-look": (g, r) => drawPlanet(g, "Mars", r, r, r * 0.42),
  "planets-25": async (g, r) => {
    await drawPlanet(g, "Earth", r * 0.62, r * 0.66, r * 0.17);
    await drawPlanet(g, "Mars", r * 1.38, r * 0.72, r * 0.19);
    await drawPlanet(g, "Jupiter", r * 0.98, r * 1.18, r * 0.36);
  },
  "candidates-10": async (g, r) => {
    g.strokeStyle = "rgba(124,255,178,0.75)";
    g.lineWidth = r * 0.08;
    g.beginPath();
    g.ellipse(r, r, r * 0.62, r * 0.24, -0.35, 0, TAU);
    g.stroke();
    await drawPlanet(g, exoLook(280), r, r, r * 0.32);
  },
  "first-trip": async (g, r) => {
    g.strokeStyle = "rgba(127,227,255,0.85)";
    g.lineWidth = r * 0.06;
    g.setLineDash([r * 0.06, r * 0.12]);
    g.beginPath();
    g.moveTo(r * 0.62, r * 1.36);
    g.quadraticCurveTo(r * 0.9, r * 0.45, r * 1.4, r * 0.7);
    g.stroke();
    g.setLineDash([]);
    await drawPlanet(g, "Earth", r * 0.6, r * 1.34, r * 0.2);
    await drawPlanet(g, "Mars", r * 1.42, r * 0.68, r * 0.13);
  },
  "star-trip": (g, r) => drawStar(g, r, r, r * 0.78, starColor(4800)),
  "zone-expert": (g, r) => {
    g.save();
    g.shadowColor = "rgba(124,255,178,0.9)";
    g.shadowBlur = r * 0.2;
    g.strokeStyle = "#7cffb2";
    g.lineWidth = r * 0.11;
    g.beginPath();
    g.arc(r, r, r * 0.46, 0, TAU);
    g.stroke();
    g.restore();
    g.strokeStyle = "#ffffff";
    g.lineWidth = r * 0.11;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(r * 0.8, r * 1.02);
    g.lineTo(r * 0.95, r * 1.17);
    g.lineTo(r * 1.24, r * 0.84);
    g.stroke();
  },
  // the Big Dipper, the seven bright stars of the Great Bear, as most people know them
  "sky-reader": (g, r) => {
    const dipper = [[-0.6, -0.2], [-0.32, -0.26], [-0.08, -0.14], [0.14, 0.02], [0.2, 0.34], [0.56, 0.4], [0.6, 0.06], [0.14, 0.02]];
    const at = ([x, y]) => [r + x * r * 0.95, r + y * r * 0.95];
    g.save();
    g.shadowColor = "rgba(124,255,178,0.8)";
    g.shadowBlur = r * 0.12;
    g.strokeStyle = "rgba(184,230,193,0.85)";
    g.lineWidth = r * 0.05;
    g.beginPath();
    dipper.forEach((p, i) => (i ? g.lineTo(...at(p)) : g.moveTo(...at(p))));
    g.stroke();
    g.restore();
    for (const p of dipper.slice(0, 7)) drawStar(g, ...at(p), r * 0.22, "210,230,255");
  },
  collector: (g, r) => {
    const gold = g.createLinearGradient(r, r * 0.45, r, r * 1.5);
    gold.addColorStop(0, "#fff3c8");
    gold.addColorStop(1, "#e0a83c");
    g.save();
    g.shadowColor = "rgba(255,200,110,0.8)";
    g.shadowBlur = r * 0.25;
    g.fillStyle = gold;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const k = i % 2 ? r * 0.22 : r * 0.52;
      g.lineTo(r + Math.cos(a) * k, r * 1.04 + Math.sin(a) * k);
    }
    g.closePath();
    g.fill();
    g.restore();
  },
  // the Solar System: the Sun with an orbit and a small Earth on it
  "solar-scholar": async (g, r) => {
    drawStar(g, r, r, r * 0.6, starColor(5772));
    g.strokeStyle = "rgba(180,200,255,0.6)";
    g.lineWidth = r * 0.04;
    g.beginPath();
    g.ellipse(r, r, r * 0.62, r * 0.24, -0.3, 0, TAU);
    g.stroke();
    await drawPlanet(g, "Earth", r * 1.55, r * 0.78, r * 0.13);
  },
  // Alpha Centauri: the pair A and B (a star like the Sun and a smaller, more orange one) and the small red Proxima
  "alpha-scholar": (g, r) => {
    drawStar(g, r * 0.78, r * 1.02, r * 0.44, starColor(5790));
    drawStar(g, r * 1.24, r * 1.08, r * 0.32, starColor(5300));
    drawStar(g, r * 1.42, r * 0.56, r * 0.14, starColor(3000));
  },
  // Exoplanets: a star with a planet passing in front of it (a transit)
  "exo-scholar": async (g, r) => {
    drawStar(g, r, r, r * 0.62, starColor(5500));
    await drawPlanet(g, exoLook(1300), r * 1.18, r * 1.06, r * 0.2);
  },
  // the search for habitable worlds: the Earth in the green ring of a habitable zone
  "hab-scholar": async (g, r) => {
    g.strokeStyle = "rgba(124,255,178,0.55)";
    g.lineWidth = r * 0.16;
    g.beginPath();
    g.arc(r, r, r * 0.62, 0, TAU);
    g.stroke();
    await drawPlanet(g, "Earth", r, r, r * 0.36);
  },
  // constellations and zodiac signs: a small figure, five stars joined by lines
  "zod-scholar": (g, r) => {
    const stars = [[0.5, 1.3], [0.85, 0.85], [1.2, 1.0], [1.45, 0.6], [1.15, 1.45]];
    g.strokeStyle = "rgba(124,255,178,0.6)";
    g.lineWidth = r * 0.04;
    g.beginPath();
    for (const [i, [x, y]] of stars.slice(0, 4).entries()) (i ? g.lineTo : g.moveTo).call(g, r * x, r * y);
    g.moveTo(r * 1.2, r * 1.0);
    g.lineTo(r * 1.15, r * 1.45);
    g.stroke();
    for (const [i, [x, y]] of stars.entries()) drawStar(g, r * x, r * y, r * (i === 2 ? 0.16 : 0.1), starColor(i === 2 ? 4000 : 9600));
  },
  // galaxies: a spiral galaxy at a slant, with a small elliptical one beside it
  "galaxies-scholar": (g, r) => {
    const blob = (x, y, rx, ry, tilt, inner, outer) => {
      g.save();
      g.translate(x, y);
      g.rotate(tilt);
      g.scale(1, ry / rx);
      const c = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      c.addColorStop(0, inner);
      c.addColorStop(1, outer);
      g.fillStyle = c;
      g.beginPath();
      g.arc(0, 0, rx, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    blob(r * 0.9, r * 0.95, r * 0.6, r * 0.24, -0.4, "rgba(255,245,220,0.95)", "rgba(110,150,255,0)");
    blob(r * 1.5, r * 1.4, r * 0.18, r * 0.13, 0.3, "rgba(255,220,170,0.9)", "rgba(255,180,120,0)");
  },
  // galaxy clusters: many small galaxies tied by faint threads
  "clusters-scholar": (g, r) => {
    const pts = [[0.6, 0.7], [0.95, 0.55], [1.35, 0.8], [1.2, 1.25], [0.75, 1.3], [1.0, 0.95], [1.5, 1.35]];
    g.strokeStyle = "rgba(124,255,178,0.35)";
    g.lineWidth = r * 0.025;
    g.beginPath();
    for (const [i, [x, y]] of pts.entries()) (i ? g.lineTo : g.moveTo).call(g, r * x, r * y);
    g.stroke();
    for (const [x, y] of pts) drawStar(g, r * x, r * y, r * 0.08, starColor(6000));
  },
  // the observable universe: rings of light going out from the middle, older the farther
  "observable-scholar": (g, r) => {
    for (const [i, color] of ["rgba(255,120,80,0.5)", "rgba(255,190,120,0.55)", "rgba(200,220,255,0.6)"].entries()) {
      g.strokeStyle = color;
      g.lineWidth = r * 0.05;
      g.beginPath();
      g.arc(r, r, r * (0.62 - i * 0.18), 0, Math.PI * 2);
      g.stroke();
    }
    drawStar(g, r, r, r * 0.1, starColor(5772));
  },
  // big bang and future: a bright point bursting outwards
  "bigbang-scholar": (g, r) => {
    const c = g.createRadialGradient(r, r, 0, r, r, r * 0.7);
    c.addColorStop(0, "rgba(255,255,255,1)");
    c.addColorStop(0.25, "rgba(255,220,150,0.8)");
    c.addColorStop(1, "rgba(255,80,60,0)");
    g.fillStyle = c;
    g.beginPath();
    g.arc(r, r, r * 0.7, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(255,230,180,0.7)";
    g.lineWidth = r * 0.03;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(r + Math.cos(a) * r * 0.3, r + Math.sin(a) * r * 0.3);
      g.lineTo(r + Math.cos(a) * r * 0.62, r + Math.sin(a) * r * 0.62);
      g.stroke();
    }
  },
  // nebulae: a glowing cloud of gas in red and blue with a young star in it
  "nebula-scholar": (g, r) => {
    for (const [x, y, rad, color] of [[0.8, 0.85, 0.5, "rgba(255,90,140,0.55)"], [1.2, 1.15, 0.5, "rgba(90,160,255,0.5)"], [1.0, 1.0, 0.35, "rgba(255,200,120,0.4)"]]) {
      const c = g.createRadialGradient(r * x, r * y, 0, r * x, r * y, r * rad);
      c.addColorStop(0, color);
      c.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = c;
      g.beginPath();
      g.arc(r * x, r * y, r * rad, 0, Math.PI * 2);
      g.fill();
    }
    drawStar(g, r * 1.05, r * 0.95, r * 0.09, starColor(20000));
  },
  // the Milky Way: a spiral of small stars round a bright middle
  "milky-scholar": (g, r) => {
    for (let arm = 0; arm < 2; arm++) {
      for (let i = 0; i < 22; i++) {
        const a = arm * Math.PI + i * 0.32;
        const d = r * (0.12 + i * 0.024);
        g.fillStyle = `rgba(200,220,255,${0.9 - i * 0.03})`;
        g.beginPath();
        g.arc(r + Math.cos(a) * d, r + Math.sin(a) * d * 0.7, r * 0.03, 0, Math.PI * 2);
        g.fill();
      }
    }
    drawStar(g, r, r, r * 0.14, starColor(4500));
  },
  // the galactic neighbourhood: two galaxies, a big one and a small one, seen at a slant
  "local-scholar": (g, r) => {
    const galaxy = (x, y, rx, ry, tilt) => {
      g.save();
      g.translate(x, y);
      g.rotate(tilt);
      g.scale(1, ry / rx);
      const c = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      c.addColorStop(0, "rgba(255,240,210,0.95)");
      c.addColorStop(0.35, "rgba(190,200,255,0.5)");
      c.addColorStop(1, "rgba(120,140,255,0)");
      g.fillStyle = c;
      g.beginPath();
      g.arc(0, 0, rx, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    galaxy(r * 0.8, r * 0.85, r * 0.55, r * 0.2, -0.5);
    galaxy(r * 1.4, r * 1.35, r * 0.3, r * 0.14, 0.4);
  },
  // neutron stars and black holes: a glowing ring round a dark middle, as in the first images of a black hole
  "compact-scholar": (g, r) => {
    const ring = g.createRadialGradient(r, r, r * 0.22, r, r, r * 0.62);
    ring.addColorStop(0, "rgba(255,170,80,0)");
    ring.addColorStop(0.45, "rgba(255,190,100,0.95)");
    ring.addColorStop(1, "rgba(255,120,40,0)");
    g.fillStyle = ring;
    g.beginPath();
    g.arc(r, r, r * 0.62, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#05060a";
    g.beginPath();
    g.arc(r, r, r * 0.24, 0, Math.PI * 2);
    g.fill();
  },
  // life and death of stars: a big red giant and the small white dwarf it will leave
  "life-scholar": (g, r) => {
    drawStar(g, r * 0.85, r * 1.0, r * 0.48, starColor(3300));
    drawStar(g, r * 1.55, r * 0.7, r * 0.1, starColor(12000));
  },
  // the birth of stars: a young star in its disk of gas and dust, with a small planet growing in it
  "birth-scholar": async (g, r) => {
    g.save();
    g.translate(r, r);
    g.scale(1, 0.32);
    const disk = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 0.8);
    disk.addColorStop(0, "rgba(255,190,120,0.75)");
    disk.addColorStop(1, "rgba(255,150,90,0)");
    g.fillStyle = disk;
    g.beginPath();
    g.arc(0, 0, r * 0.8, 0, Math.PI * 2);
    g.fill();
    g.restore();
    drawStar(g, r, r, r * 0.28, starColor(4100));
    await drawPlanet(g, "Mars", r * 1.55, r * 1.05, r * 0.08);
  },
  // understanding stars: the seven classes in a row, from a hot blue O star to a cool red M star
  "stars-scholar": (g, r) => {
    const temps = [30000, 15000, 9000, 6800, 5700, 4400, 3000];
    for (const [i, t] of temps.entries()) {
      const a = Math.PI * (0.85 + (i / 6) * 1.3); // along an arc over the medal
      drawStar(g, r + Math.cos(a) * r * 0.5, r * 1.1 + Math.sin(a) * r * 0.5, r * (0.17 - i * 0.012), starColor(t));
    }
  },
  // names in space: a star with its capital A and a planet with its small b
  "names-scholar": async (g, r) => {
    drawStar(g, r * 0.72, r * 0.95, r * 0.36, starColor(5772));
    await drawPlanet(g, "Neptune", r * 1.42, r * 1.18, r * 0.2);
    g.fillStyle = "#7cffb2";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `700 ${Math.round(r * 0.34)}px system-ui, 'Segoe UI', sans-serif`;
    g.fillText("A", r * 0.72, r * 1.52);
    g.fillText("b", r * 1.42, r * 0.78);
  },
  // the foundations: the Sun with the four worlds of the four paths round it (Earth, Proxima b, a hot Jupiter, a temperate world)
  foundations: async (g, r) => {
    drawStar(g, r, r, r * 0.42, starColor(5772));
    g.strokeStyle = "rgba(255,231,176,0.55)";
    g.lineWidth = r * 0.03;
    g.beginPath();
    g.arc(r, r, r * 0.66, 0, TAU);
    g.stroke();
    const worlds = ["Earth", exoLook(218), exoLook(1300), exoLook(270)];
    for (const [i, w] of worlds.entries()) {
      const a = -Math.PI / 2 + (i * TAU) / 4;
      await drawPlanet(g, w, r + Math.cos(a) * r * 0.66, r + Math.sin(a) * r * 0.66, r * 0.14);
    }
  },
  // ten missions: ten lights round the number
  regular: (g, r) => {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * TAU) / 10;
      g.fillStyle = "#7cffb2";
      g.beginPath();
      g.arc(r + Math.cos(a) * r * 0.56, r + Math.sin(a) * r * 0.56, r * 0.06, 0, TAU);
      g.fill();
    }
    g.fillStyle = "#ffe7b0";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `700 ${Math.round(r * 0.62)}px system-ui, 'Segoe UI', sans-serif`;
    g.fillText("10", r, r * 1.04);
  },
};
export const MEDALS = Object.keys(EMBLEM); // the badges that have a picture (tests/badges.test.mjs checks that each has one)
export function medalCanvas(id, cls, size) {
  return sphereCanvas(`medal-${id}`, cls, size, async (g, px) => {
    const r = px / 2;
    const rim = g.createLinearGradient(0, 0, px, px);
    rim.addColorStop(0, "#fff0c2");
    rim.addColorStop(0.45, "#d9a441");
    rim.addColorStop(1, "#7a4e16");
    g.fillStyle = rim;
    g.beginPath();
    g.arc(r, r, r * 0.98, 0, TAU);
    g.fill();
    const face = g.createRadialGradient(r * 0.8, r * 0.7, r * 0.1, r, r, r * 0.86);
    face.addColorStop(0, "#26355f");
    face.addColorStop(1, "#060912");
    g.fillStyle = face;
    g.beginPath();
    g.arc(r, r, r * 0.86, 0, TAU);
    g.fill();
    g.save();
    g.beginPath();
    g.arc(r, r, r * 0.86, 0, TAU);
    g.clip();
    await EMBLEM[id]?.(g, r);
    g.restore();
    // a soft shine on the upper left of the rim
    const shine = g.createLinearGradient(0, 0, r, r);
    shine.addColorStop(0, "rgba(255,255,255,0.35)");
    shine.addColorStop(1, "rgba(255,255,255,0)");
    g.strokeStyle = shine;
    g.lineWidth = r * 0.06;
    g.beginPath();
    g.arc(r, r, r * 0.92, Math.PI * 0.95, Math.PI * 1.55);
    g.stroke();
  });
}

// ---------------------------------------------------------------- the certificate of a learning path
// A sheet of paper, 920 x 960 in its own units, drawn at x, y with the width w (the height follows). d: { name, title, goal, score, date,
// passed, labels: { heading, confirms, completed, scoreLine (score, date), privateLine } }. A path not passed yet is drawn pale, without
// name and result: the preview of what there is to earn.
export function drawCertificate(g, x, y, w, d) {
  const k = w / 920;
  const ink = "#1d2440", soft = "#4a5170", gold = "#c09a3e";
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  if (!d.passed) g.globalAlpha = 0.45;
  roundRect(g, 0, 0, 920, 960, 24);
  g.fillStyle = "#f5f1e6";
  g.fill();
  g.strokeStyle = gold;
  g.lineWidth = 6;
  roundRect(g, 20, 20, 880, 920, 16);
  g.stroke();
  g.lineWidth = 1.5;
  roundRect(g, 34, 34, 852, 892, 12);
  g.stroke();
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.fillStyle = gold;
  g.font = font(700, 26);
  g.fillText("S P A C E   E X P L O R E R", 460, 108);
  g.fillStyle = ink;
  fitText(g, d.labels.heading, 460, 182, 780, 700, 60);
  g.fillStyle = soft;
  g.font = font(400, 30);
  g.fillText(d.labels.confirms, 460, 262);
  g.fillStyle = ink;
  fitText(g, d.passed ? d.name : "· · ·", 460, 342, 780, 700, 58);
  g.strokeStyle = "rgba(29,36,64,0.25)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(170, 368);
  g.lineTo(750, 368);
  g.stroke();
  g.fillStyle = soft;
  g.font = font(400, 30);
  g.fillText(d.labels.completed, 460, 428);
  g.fillStyle = ink;
  g.font = font(700, 44);
  let yy = 500;
  for (const line of wrap(g, d.title, 760).slice(0, 2)) {
    g.fillText(line, 460, yy);
    yy += 54;
  }
  g.fillStyle = soft;
  g.font = font(400, 26);
  yy += 6;
  for (const line of wrap(g, d.goal, 720).slice(0, 3)) {
    g.fillText(line, 460, yy);
    yy += 36;
  }
  if (d.passed) {
    g.fillStyle = ink;
    fitText(g, d.labels.scoreLine(d.score, d.date), 460, Math.max(yy + 40, 750), 780, 600, 30);
  }
  // the seal, with a star in it
  const seal = g.createRadialGradient(770, 838, 8, 776, 846, 70);
  seal.addColorStop(0, "#fff0c2");
  seal.addColorStop(1, gold);
  g.fillStyle = seal;
  g.beginPath();
  g.arc(776, 846, 64, 0, Math.PI * 2);
  g.fill();
  drawStar(g, 776, 846, 46, "255,250,235");
  g.textAlign = "left";
  g.fillStyle = "#6b6f80";
  g.font = font(400, 20);
  let py = 828;
  for (const line of wrap(g, d.labels.privateLine, 560).slice(0, 3)) {
    g.fillText(line, 80, py);
    py += 28;
  }
  g.fillText(SITE, 80, py + 8);
  g.restore();
}

// ---------------------------------------------------------------- the picture and the share
// kind: a short name for the counting ("star", "ages", "sky"); title: the line at the top; text: the message that goes with the picture;
// backdrop: where in the Milky Way (0 to 1); sources: the credit of what the picture shows besides the Milky Way; draw(g): draws the middle
// (between about y 210 and y 1190), may be async (the planets).
// link: the address that goes with it (default: the page with ?ref=share-<kind>); save: straight into a file, without the share sheet.
export async function sharePicture({ kind, title, text, backdrop = 0.5, sources = "", draw, link: own, save = false }) {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  drawBackdrop(g, await loadImage(BACKDROP).catch(() => null), backdrop);
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.fillStyle = "#b8e6c1";
  fitText(g, title.toLocaleUpperCase(), W / 2, 140, W - 160, 600, 36);
  g.save();
  await draw(g);
  g.restore();
  g.textAlign = "center";
  g.fillStyle = "rgba(255,255,255,0.6)";
  g.font = font(600, 26);
  g.fillText("SPACE EXPLORER", W / 2, H - 118);
  g.fillStyle = "#7cffb2";
  g.font = font(600, 38);
  g.fillText(SITE, W / 2, H - 72);
  g.fillStyle = "rgba(255,255,255,0.4)";
  g.font = font(400, 17);
  g.fillText(sources ? `${CREDIT} · ${sources}` : CREDIT, W / 2, H - 26);

  const blob = await new Promise((resolve) => c.toBlob(resolve, "image/jpeg", 0.92));
  const file = new File([blob], `space-explorer-${kind}.jpg`, { type: "image/jpeg" });
  track(`share-${kind}`);
  const link = own ?? `https://${SITE}/?ref=share-${kind}`;
  if (!save && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title, text: `${text} ${link}` });
      return;
    } catch (e) {
      if (e?.name === "AbortError") return; // the visitor closed the share sheet
      // not allowed (too long after the click, in some browsers): saved as a file below
    }
  }
  // no share sheet (most desktop browsers): the picture is saved as a file
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
