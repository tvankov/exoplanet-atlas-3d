// Kepler-16 b, to land on and to walk about. The planet is a gas giant: there is no ground. So one lands on a station that floats under a balloon of
// hot gas among the clouds. The station is made up and the scene says so; what comes from measurements is the gravity (0.33 Jupiter masses, 0.754
// Jupiter radii: 1.48 times the Earth's), the two suns (an orange star of 0.69 and a red dwarf of 0.2 solar masses) and how large they look from
// 0.70 AU, and the cold (about -85 °C, computed). Everything is in metres and the camera sits in a rig, so that glasses for VR can come later.
import * as THREE from "three";
import { walkWorld, sign } from "./walk.js";
import { CLOUD_GLSL } from "./kepler-clouds.js";

export const GRAVITY = (9.81 * (0.333 * 317.8)) / Math.pow(0.754 * 11.21, 2); // m/s², about 14.5
export const DECK = 12; // the radius of the deck in metres
const DEG = Math.PI / 180;

// what stands in the way: circles on the deck [x, z, radius]
const SOLID = [[4.5, -3.5, 0.45], [-6, 5, 3.3], [6.5, 4.5, 2]];

// one keeps on the deck, inside the rail, and walks round what stands there
export function keepOnDeck(x, z) {
  for (const [cx, cz, r] of SOLID) {
    const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
    if (d < r && d > 1e-6) (x = cx + (dx / d) * r), (z = cz + (dz / d) * r);
  }
  const d = Math.hypot(x, z), most = DECK - 0.6;
  if (d > most) (x *= most / d), (z *= most / d);
  return [x, z];
}

// how wide a star looks, in degrees, from the planet (radius of the star in Sun radii, distance in AU)
export const looksWide = (radius, au = 0.705) => (2 * Math.atan((radius * 695700) / (au * 1.496e8))) / DEG;

const TEXT = {
  en: {
    title: "Kepler-16 b", back: "← Back", close: "Close", skip: "Skip", jump: "Jump", time: "Time of day",
    landing: "Landing on the floating station …",
    note: "There is no solid ground here. The station is made up; the suns and the gravity follow the measurements.",
    move: "Walk: the circle on the left. Look around: drag the picture.",
    jumped: "You jump 31 cm. On Earth the same push takes you 46 cm high.",
    spots: [
      ["Two suns", "An orange star and a red dwarf circle each other every 41 days. The planet circles both in 229 days."],
      ["No ground", "Below you are clouds, and under them tens of thousands of kilometres of gas, ever denser. One could not stand anywhere."],
      ["Heavier than at home", "Gravity is about 1.5 times the Earth's. 60 kg feel like 89 kg. It is about −85 °C outside."],
    ],
  },
  de: {
    title: "Kepler-16 b", back: "← Zurück", close: "Schließen", skip: "Überspringen", jump: "Springen", time: "Tageszeit",
    landing: "Landung auf der schwebenden Station …",
    note: "Hier gibt es keinen festen Boden. Die Station ist erfunden; Sonnen und Schwerkraft folgen den Messungen.",
    move: "Gehen: der Kreis links. Umsehen: am Bild ziehen.",
    jumped: "Du springst 31 cm hoch. Auf der Erde wären es mit demselben Schwung 46 cm.",
    spots: [
      ["Zwei Sonnen", "Ein orangefarbener Stern und ein roter Zwerg umkreisen sich alle 41 Tage. Der Planet umrundet beide in 229 Tagen."],
      ["Kein Boden", "Unter dir sind Wolken und darunter Zehntausende Kilometer Gas, immer dichter. Stehen könnte man nirgends."],
      ["Schwerer als daheim", "Die Schwerkraft ist etwa 1,5-mal so stark wie auf der Erde. 60 kg fühlen sich wie 89 kg an. Draußen sind es etwa −85 °C."],
    ],
  },
  ja: {
    title: "ケプラー16b", back: "← 戻る", close: "閉じる", skip: "スキップ", jump: "ジャンプ", time: "時刻",
    landing: "浮かぶ基地に着陸中 …",
    note: "固い地面はありません。基地は架空のもので、太陽と重力は観測値に基づきます。",
    move: "歩く:左の丸。見回す:画面をドラッグ。",
    jumped: "跳べる高さは31 cm。地球なら同じ力で46 cmです。",
    spots: [
      ["2つの太陽", "橙色の星と赤色矮星が41日で回り合い、惑星はその両方を229日で公転します。"],
      ["地面がない", "下は雲、その下は何万キロもの濃いガスです。立てる場所はありません。"],
      ["体が重い", "重力は地球の約1.5倍。60 kgが89 kgに感じます。外は約−85 °Cです。"],
    ],
  },
  bg: {
    title: "Kepler-16 b", back: "← Назад", close: "Затвори", skip: "Пропусни", jump: "Скок", time: "Време от деня",
    landing: "Кацане на летящата станция …",
    note: "Тук няма твърда земя. Станцията е измислена; слънцата и гравитацията следват измерванията.",
    move: "Ходене: кръгът вляво. Оглеждане: плъзни картината.",
    jumped: "Скачаш 31 см. На Земята със същия отскок щяха да са 46 см.",
    spots: [
      ["Две слънца", "Оранжева звезда и червено джудже обикалят една около друга за 41 дни. Планетата обикаля и двете за 229 дни."],
      ["Няма земя", "Под теб са облаци, а под тях десетки хиляди километри все по-плътен газ. Никъде не може да се стъпи."],
      ["По-тежко от у дома", "Гравитацията е около 1,5 пъти земната. 60 кг се усещат като 89 кг. Навън е около −85 °C."],
    ],
  },
};

// ---------------------------------------------------------------- the sky and the sea of cloud, drawn on a great ball round the eye
const SKY_FRAG = `
  uniform vec3 uOne, uTwo; uniform float uTime; varying vec3 vDir;
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
               mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  ${CLOUD_GLSL}
  void main() {
    vec3 d = normalize(vDir);
    float low = 1.0 - smoothstep(0.0, 0.26, uOne.y);
    float night = smoothstep(0.02, -0.12, uTwo.y) * smoothstep(0.02, -0.12, uOne.y);
    float g1 = smoothstep(-0.14, 0.0, uOne.y), g2 = smoothstep(-0.14, 0.0, uTwo.y);
    vec3 c1 = mix(vec3(1.0, 0.86, 0.6), vec3(1.0, 0.45, 0.12), low), c2 = vec3(1.0, 0.32, 0.16);
    vec3 top = mix(vec3(0.06, 0.13, 0.34), vec3(0.025, 0.028, 0.11), low);
    vec3 mid_ = mix(vec3(0.4, 0.45, 0.66), vec3(0.4, 0.15, 0.3), low);
    vec3 band = mix(vec3(0.95, 0.74, 0.54), vec3(1.0, 0.36, 0.08), low);
    // the glow of the evening sits on the side of the suns
    float toward = max(dot(normalize(d.xz + 1e-5), normalize(uOne.xz)), 0.0);
    band = mix(mix(band, mid_, 0.55), band, mix(1.0, toward * toward, low));
    band = mix(band, vec3(0.025, 0.02, 0.06), night); mid_ = mix(mid_, vec3(0.012, 0.012, 0.035), night); top = mix(top, vec3(0.0, 0.002, 0.012), night);
    float y = max(d.y, 0.0);
    vec3 col = mix(band, mid_, smoothstep(0.0, 0.2, y));
    col = mix(col, top, smoothstep(0.12, 0.75, y));
    // the two suns at the size they really look: the orange one half a degree wide, like ours at home, the red dwarf much smaller
    float a1 = acos(clamp(dot(d, uOne), -1.0, 1.0)), a2 = acos(clamp(dot(d, uTwo), -1.0, 1.0));
    col += c1 * (exp(-a1 * 9.0) * 0.4 + exp(-a1 * 60.0) * 0.5 + exp(-a1 * 220.0)) * g1;
    col += c2 * (exp(-a2 * 18.0) * 0.25 + exp(-a2 * 140.0) * 0.5 + exp(-a2 * 500.0)) * g2;
    col = mix(col, vec3(1.0, 0.95, 0.8) * mix(vec3(1.0), c1, low), (1.0 - smoothstep(0.0040, 0.0047, a1)) * step(0.0, d.y));
    col = mix(col, vec3(1.0, 0.5, 0.3), (1.0 - smoothstep(0.0016, 0.0022, a2)) * step(0.0, d.y));
    // stars
    vec3 cell = d * 260.0;
    float star = step(0.994, hash(floor(cell))) * smoothstep(0.32, 0.05, length(fract(cell) - 0.5));
    col += vec3(star) * smoothstep(0.02, 0.3, y) * (0.12 + 0.88 * night);
    // thin streaks of cloud high up
    if (d.y > 0.0) {
      vec2 cp = d.xz / (d.y + 0.08);
      float streak = noise(vec3(cp.x * 1.4 + uTime * 0.01, cp.y * 5.0, 2.0)) * 0.65 + noise(vec3(cp.x * 4.0, cp.y * 14.0, 6.0)) * 0.35;
      float thin = smoothstep(0.56, 0.78, streak) * smoothstep(0.015, 0.1, d.y) * (1.0 - smoothstep(0.2, 0.5, d.y));
      col = mix(col, mix(vec3(0.3, 0.2, 0.3), c1, exp(-a1 * 2.0) * g1) * (1.0 - 0.8 * night), thin * 0.6);
    }
    if (d.y < 0.0) {
      // the sea of cloud below (one step of length here = 400 m)
      float eye = (cameraPosition.y + 370.0) / 400.0;
      float down = -d.y, flat_ = max(length(d.xz), 1e-4);
      vec2 dir = d.xz / flat_, from = cameraPosition.xz / 400.0 + vec2(uTime * 0.012, uTime * 0.004);
      float dim = 1.0 - 0.88 * night;
      vec3 shade = mix(vec3(0.2, 0.14, 0.3), vec3(0.14, 0.055, 0.15), low) * dim;
      vec3 body = mix(vec3(0.62, 0.42, 0.5), vec3(0.52, 0.19, 0.22), low) * dim;
      vec3 lit = mix(vec3(1.0, 0.86, 0.68), vec3(1.0, 0.54, 0.2), low) * mix(0.3, 1.0, g1) * dim;
      vec3 haze = band * (0.8 - 0.1 * low);
      vec3 sea = cloudSea(from, dir, down / flat_, eye, uOne, max(dot(d, uOne), 0.0), shade, body, lit, haze, hash(vec3(gl_FragCoord.xy, 1.0)));
      col = mix(band, sea, smoothstep(0.0, 0.03, down));
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

const mulberry = (seed) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

function canvasMap(w, h, draw, repeat = 1, colour = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const map = new THREE.CanvasTexture(c);
  if (colour) map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.anisotropy = 8;
  return map;
}

// a relief from a drawing of heights (light high, dark low): the normal map, so that the low sun catches every edge
function reliefMap(source, strength, repeat = 1) {
  const w = source.width, h = source.height;
  const from = source.getContext("2d").getImageData(0, 0, w, h).data;
  return canvasMap(w, h, (g) => {
    const out = g.createImageData(w, h);
    const at = (x, y) => from[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength, d = Math.hypot(dx, dy, 1);
        out.data.set([128 + (127 * dx) / d, 128 + (127 * dy) / d, 128 + 127 / d, 255], (y * w + x) * 4);
      }
    g.putImageData(out, 0, 0);
  }, repeat, false);
}

// the floor: chequer plate of 1.5 m with seams, screws, scratches and wear (one picture is 3 m wide)
function floorMaps() {
  const N = 1024, P = N / 2, random = mulberry(5);
  const colour = document.createElement("canvas"), height = document.createElement("canvas"), rough = document.createElement("canvas");
  for (const c of [colour, height, rough]) c.width = c.height = N;
  const a = colour.getContext("2d"), b = height.getContext("2d", { willReadFrequently: true }), r = rough.getContext("2d");
  b.fillStyle = "#606060";
  b.fillRect(0, 0, N, N);
  for (let py = 0; py < 2; py++)
    for (let px = 0; px < 2; px++) {
      const v = 82 + Math.floor(random() * 26);
      a.fillStyle = `rgb(${v}, ${v + 4}, ${v + 12})`;
      a.fillRect(px * P, py * P, P, P);
      r.fillStyle = `rgb(0, ${105 + Math.floor(random() * 40)}, 0)`;
      r.fillRect(px * P, py * P, P, P);
      // the raised teardrops of chequer plate, by turns leaning left and right
      for (let y = 0; y < 9; y++)
        for (let x = 0; x < 9; x++) {
          const cx = px * P + 44 + x * 53, cy = py * P + 44 + y * 53, lean = (x + y) % 2 ? 0.785 : -0.785;
          for (const [g, style, grow] of [[b, "#8a8a8a", 1.35], [b, "#c8c8c8", 1], [a, `rgb(${v + 34}, ${v + 37}, ${v + 44})`, 1], [r, "rgb(0, 70, 0)", 1]]) {
            g.fillStyle = style;
            g.beginPath();
            g.ellipse(cx, cy, 17 * grow, 5.5 * grow, lean, 0, Math.PI * 2);
            g.fill();
          }
        }
      // the seam round the plate and its screws
      for (const [g, style] of [[a, "#1c1f27"], [b, "#101010"], [r, "rgb(0, 230, 0)"]]) {
        g.strokeStyle = style;
        g.lineWidth = 7;
        g.strokeRect(px * P, py * P, P, P);
      }
      for (const [sx, sy] of [[18, 18], [P - 18, 18], [18, P - 18], [P - 18, P - 18], [P / 2, 18], [P / 2, P - 18]]) {
        for (const [g, style] of [[a, "#b9bec8"], [b, "#e8e8e8"], [r, "rgb(0, 60, 0)"]]) {
          g.fillStyle = style;
          g.beginPath();
          g.arc(px * P + sx, py * P + sy, 8, 0, Math.PI * 2);
          g.fill();
        }
        a.strokeStyle = "#3a3e48";
        a.lineWidth = 3;
        a.beginPath();
        a.moveTo(px * P + sx - 5, py * P + sy - 3);
        a.lineTo(px * P + sx + 5, py * P + sy + 3);
        a.stroke();
      }
    }
  // dirt in soft patches and fine scratches that shine
  for (let i = 0; i < 160; i++) {
    const x = random() * N, y = random() * N, size = 15 + random() * 80;
    for (const [g, tone] of [[a, "25, 18, 16"], [r, "0, 255, 0"]]) {
      const soft = g.createRadialGradient(x, y, 0, x, y, size);
      soft.addColorStop(0, `rgba(${tone}, ${0.06 + random() * 0.14})`);
      soft.addColorStop(1, `rgba(${tone}, 0)`);
      g.fillStyle = soft;
      g.fillRect(x - size, y - size, size * 2, size * 2);
    }
  }
  for (let i = 0; i < 900; i++) {
    const x = random() * N, y = random() * N, turn = random() * 6.3, len = 6 + random() * 50;
    for (const [g, style] of [[a, `rgba(220, 226, 236, ${0.08 + random() * 0.2})`], [r, "rgba(0, 40, 0, 0.6)"]]) {
      g.strokeStyle = style;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(turn) * len, y + Math.sin(turn) * len);
      g.stroke();
    }
  }
  const wrap = (canvas, srgb) => {
    const map = new THREE.CanvasTexture(canvas);
    if (srgb) map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(8, 8);
    map.anisotropy = 16;
    return map;
  };
  return { map: wrap(colour, true), normalMap: reliefMap(height, 3.2, 8), roughnessMap: wrap(rough, false) };
}

// the balloon: a drop of 24 bulging lengths of cloth, with seams, woven threads and the warm light of the burner from inside
function balloon(parent) {
  const GORES = 24;
  const outline = [[2.4, 19.8], [4.6, 23], [9, 27.5], [13.6, 32.5], [16.5, 39], [17.3, 45], [15.8, 52], [11.6, 58], [6, 61.6], [0.01, 62.8]];
  const curve = new THREE.SplineCurve(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const geometry = new THREE.LatheGeometry(curve.getPoints(72), GORES * 10);
  const at = geometry.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), turn = (Math.atan2(x, z) / (Math.PI * 2)) * GORES;
    const puff = 1 + 0.045 * Math.pow(Math.abs(Math.sin(turn * Math.PI)), 0.55);
    at.setXYZ(i, x * puff, at.getY(i), z * puff);
  }
  geometry.computeVertexNormals();
  const W = 2048, H = 1024, random = mulberry(9);
  const cloth = canvasMap(W, H, (g) => {
    for (let i = 0; i < GORES; i++) {
      g.fillStyle = i % 2 ? "#e8e0cc" : i % 4 ? "#c4532c" : "#1f6f86";
      g.fillRect((i * W) / GORES, 0, W / GORES + 1, H);
    }
    // two belts round the balloon
    g.fillStyle = "#f0b23c";
    g.fillRect(0, H * 0.5, W, 26);
    g.fillRect(0, H * 0.5 + 44, W, 10);
    for (let y = 0; y < H; y += 64) {
      g.fillStyle = "rgba(40, 24, 16, 0.28)";
      g.fillRect(0, y, W, 2);
    }
    for (let i = 0; i <= GORES; i++) {
      g.fillStyle = "rgba(30, 18, 12, 0.8)";
      g.fillRect((i * W) / GORES - 3, 0, 6, H);
      g.fillStyle = "rgba(255, 244, 220, 0.35)";
      g.fillRect((i * W) / GORES + 4, 0, 2, H);
    }
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = random() < 0.5 ? "rgba(0, 0, 0, 0.06)" : "rgba(255, 255, 255, 0.06)";
      g.fillRect(random() * W, random() * H, 2 + random() * 26, 2);
    }
  });
  const weave = document.createElement("canvas");
  weave.width = weave.height = 512;
  const w = weave.getContext("2d", { willReadFrequently: true });
  w.fillStyle = "#808080";
  w.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 512; i += 8) {
    w.fillStyle = "rgba(255, 255, 255, 0.18)";
    w.fillRect(i, 0, 3, 512);
    w.fillRect(0, i, 512, 3);
  }
  for (let i = 0; i < 260; i++) {
    // creases in the cloth
    const x = random() * 512, y = random() * 512;
    w.strokeStyle = random() < 0.5 ? "rgba(255, 255, 255, 0.3)" : "rgba(0, 0, 0, 0.3)";
    w.lineWidth = 2 + random() * 5;
    w.beginPath();
    w.moveTo(x, y);
    w.quadraticCurveTo(x + random() * 60 - 30, y + random() * 40, x + random() * 40 - 20, y + 50 + random() * 70);
    w.stroke();
  }
  // the burner lights the cloth from within, strongest near the mouth
  const inner = canvasMap(64, 512, (g, width, h) => {
    const fade = g.createLinearGradient(0, h, 0, 0);
    fade.addColorStop(0, "#ffb060");
    fade.addColorStop(0.35, "#70361c");
    fade.addColorStop(1, "#180a06");
    g.fillStyle = fade;
    g.fillRect(0, 0, width, h);
  });
  const skin = new THREE.MeshPhysicalMaterial({
    map: cloth, normalMap: reliefMap(weave, 1.6, 10), roughness: 0.52, metalness: 0, sheen: 1, sheenColor: new THREE.Color(0xffd0a0), sheenRoughness: 0.45,
    clearcoat: 0.25, clearcoatRoughness: 0.4, emissive: 0xffffff, emissiveMap: inner, emissiveIntensity: 0.35, side: THREE.DoubleSide,
  });
  parent.add(new THREE.Mesh(geometry, skin));
  return skin;
}

// the station: deck, rail, lamps, the balloon that carries it, a cabin, the lander one came with and three marks to walk up to
function station(tx) {
  const group = new THREE.Group();
  const mat = (o) => new THREE.MeshStandardMaterial(o);
  const steel = mat({ color: 0xb9c0cc, roughness: 0.35, metalness: 0.85 });
  const dark = mat({ color: 0x2c313c, roughness: 0.6, metalness: 0.6 });
  const white = mat({ color: 0xe8ebf2, roughness: 0.45, metalness: 0.25 });
  const add = (geometry, material, x = 0, y = 0, z = 0, parent = group) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const rod = (a, b, radius, material = steel) => {
    const mesh = add(new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 8), material);
    mesh.position.copy(a).lerp(b, 0.5);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    return mesh;
  };
  const floor = add(new THREE.CircleGeometry(DECK, 128).rotateX(-Math.PI / 2), mat({ ...floorMaps(), roughness: 1, metalness: 0.72, normalScale: new THREE.Vector2(0.9, 0.9) }));
  // painted on the plates: a warning ring along the rail, hatched, and a ring round the middle
  const paint = canvasMap(1024, 1024, (g, n) => {
    const ring = (radius, width, style, dash = []) => {
      g.strokeStyle = style;
      g.lineWidth = width;
      g.setLineDash(dash);
      g.beginPath();
      g.arc(n / 2, n / 2, radius, 0, Math.PI * 2);
      g.stroke();
    };
    ring(n * 0.458, 20, "rgba(30, 28, 26, 0.85)");
    ring(n * 0.458, 20, "rgba(232, 168, 40, 0.9)", [18, 18]);
    ring(n * 0.2, 5, "rgba(230, 236, 245, 0.55)");
    ring(n * 0.185, 2, "rgba(125, 216, 255, 0.7)");
  });
  const lines = add(new THREE.CircleGeometry(DECK, 128).rotateX(-Math.PI / 2), mat({ map: paint, transparent: true, depthWrite: false, roughness: 0.55, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2 }), 0, 0.004, 0);
  floor.receiveShadow = lines.receiveShadow = true;
  add(new THREE.CylinderGeometry(DECK, DECK * 0.72, 1.6, 96, 1, true), dark, 0, -0.8, 0);
  add(new THREE.TorusGeometry(DECK, 0.12, 12, 128).rotateX(Math.PI / 2), steel);
  for (const h of [0.55, 1.05]) add(new THREE.TorusGeometry(DECK - 0.15, 0.035, 8, 128).rotateX(Math.PI / 2), steel, 0, h, 0);
  const lamps = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2, x = Math.cos(a) * (DECK - 0.15), z = Math.sin(a) * (DECK - 0.15);
    add(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 8), steel, x, 0.52, z);
    if (i % 3 === 0) lamps.push(add(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), x, 1.14, z));
  }
  // the balloon of hot gas high above, on its ropes
  const skin = balloon(group);
  add(new THREE.CylinderGeometry(2.45, 1.9, 1.3, 48, 1, true), mat({ color: 0x3a3f4c, roughness: 0.4, metalness: 0.9, side: THREE.DoubleSide }), 0, 19.3, 0);
  // the burner: two flames, one inside the other, and the ring that holds them
  const flame = (radius, height, color, opacity) =>
    add(new THREE.ConeGeometry(radius, height, 24, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 0, 18.6 + height / 2, 0);
  flame(0.8, 2.8, 0xff6a20, 0.55);
  flame(0.4, 1.9, 0xfff0b0, 0.8);
  add(new THREE.TorusGeometry(0.85, 0.12, 8, 40).rotateX(Math.PI / 2), dark, 0, 18.6, 0);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    rod(V(Math.cos(a) * DECK, 0, Math.sin(a) * DECK), V(Math.cos(a) * 14.6, 34, Math.sin(a) * 14.6), 0.04, dark);
  }
  // the mast in the middle with the dish that talks to home
  add(new THREE.CylinderGeometry(0.09, 0.14, 4.2, 12), steel, 4.5, 2.1, -3.5);
  add(new THREE.SphereGeometry(0.75, 32, 12, 0, Math.PI * 2, 0, 0.8), mat({ color: 0xe8ebf2, side: THREE.DoubleSide, metalness: 0.3 }), 4.5, 4.9, -3.5).rotation.set(Math.PI - 0.5, 0, 0.4);
  const blink = add(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff4040 }), 4.5, 4.35, -3.5);
  // the cabin, with round windows that shine
  add(new THREE.SphereGeometry(3, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), white, -6, 0, 5);
  add(new THREE.TorusGeometry(3, 0.1, 8, 64).rotateX(Math.PI / 2), dark, -6, 0.08, 5);
  for (let k = 0; k < 5; k++) {
    const a = -0.2 - k * 0.5;
    const at = V(-6 + Math.cos(a) * 2.78, 1.1, 5 + Math.sin(a) * 2.78);
    add(new THREE.CircleGeometry(0.34, 32), new THREE.MeshBasicMaterial({ color: 0xffdca0 }), at.x, at.y, at.z).lookAt(-6 + Math.cos(a) * 9, 2.4, 5 + Math.sin(a) * 9);
    add(new THREE.TorusGeometry(0.36, 0.05, 8, 32), dark, at.x, at.y, at.z).lookAt(-6 + Math.cos(a) * 9, 2.4, 5 + Math.sin(a) * 9);
  }
  // the lander one came with, on its ring
  add(new THREE.RingGeometry(1.9, 2.3, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf0b030 }), 6.5, 0.012, 4.5);
  add(new THREE.CylinderGeometry(0.75, 1.25, 1.9, 24), white, 6.5, 1.55, 4.5);
  add(new THREE.SphereGeometry(0.75, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), white, 6.5, 2.5, 4.5);
  add(new THREE.CircleGeometry(0.28, 24), new THREE.MeshStandardMaterial({ color: 0x101828, roughness: 0.1, metalness: 0.9 }), 6.5, 1.9, 4.5 - 1.02).rotation.set(0.26, Math.PI, 0);
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.78;
    rod(V(6.5 + Math.cos(a) * 0.9, 1.1, 4.5 + Math.sin(a) * 0.9), V(6.5 + Math.cos(a) * 1.75, 0.04, 4.5 + Math.sin(a) * 1.75), 0.06);
  }
  // three marks by the rail: walk up to one and it tells
  const marks = [[0, -9.6], [9.4, -2.6], [-9.4, -2.6]].map(([x, z], i) => {
    add(new THREE.CylinderGeometry(0.05, 0.07, 1.1, 10), steel, x, 0.55, z);
    const board = add(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshBasicMaterial({ map: sign(tx.spots[i][0]), transparent: true }), x, 1.38, z);
    board.lookAt(0, 1.38, 0);
    const ring = add(new THREE.RingGeometry(0.55, 0.68, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7dd8ff, transparent: true, opacity: 0.7 }), x * 0.84, 0.014, z * 0.84);
    return { x, z, ring };
  });
  // everything solid on the deck throws its long evening shadow
  group.traverse((o) => {
    if (!o.isMesh || o === floor || o === lines || o.material === skin || o.material.isMeshBasicMaterial) return;
    o.castShadow = o.receiveShadow = true;
  });
  return { group, marks, lamps, blink };
}

export function openKeplerLand(lang, opts = {}) {
  const tx = TEXT[lang] ?? TEXT.en;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  return walkWorld(
    { id: "kepler-land", tx, gravity: GRAVITY, path: [V(70, 75, 130), V(0, 14, 34), V(0, 0, 6)], look: [V(0, 8, 0), V(0, 0.6, -20)], build: (ctx) => build(tx, ctx) },
    opts
  );
}

// the sky, the station and the two suns on their way down
function build(tx, { renderer, scene, phone, slider }) {
  renderer.toneMappingExposure = 1.1;
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1500, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: { uOne: { value: new THREE.Vector3() }, uTwo: { value: new THREE.Vector3() }, uTime: { value: 0 } },
      vertexShader: "varying vec3 vDir; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vDir = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
    })
  );
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  scene.add(sky);

  const { group, marks, blink, lamps } = station(tx);
  scene.add(group);
  const hemi = new THREE.HemisphereLight(0xbfc8ff, 0x8a5a60, 0.55);
  const lightOne = new THREE.DirectionalLight(0xffd8a0, 2.2), lightTwo = new THREE.DirectionalLight(0xff6040, 0.5);
  lightOne.castShadow = true;
  lightOne.shadow.mapSize.setScalar(phone ? 1024 : 2048);
  Object.assign(lightOne.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 120 });
  lightOne.shadow.bias = -0.0004;
  lightOne.shadow.normalBias = 0.03;
  // the sky as a mirror for the metal and the cloth, taken anew when the light has changed
  const mirror = new THREE.PMREMGenerator(renderer), around = new THREE.Scene();
  around.add(new THREE.Mesh(sky.geometry, sky.material));
  let shot = null, shotDay = -1;
  const porch = new THREE.PointLight(0xffc880, 0, 26, 1.6);
  porch.position.set(-2, 3.4, 2);
  scene.add(hemi, lightOne, lightTwo, porch);

  // the two suns: time runs from a high evening (0) over both sunsets into the night (1); the red one goes down after the orange one
  let day = 0.25, auto = true;
  slider.value = "250";
  const aim = (target, azimuth, height) => target.set(Math.sin(azimuth) * Math.cos(height), Math.sin(height), -Math.cos(azimuth) * Math.cos(height));
  const setSky = () => {
    const one = sky.material.uniforms.uOne.value, two = sky.material.uniforms.uTwo.value;
    aim(one, -0.16 + day * 0.12, (16 - 30 * day) * DEG);
    aim(two, 0.08 + day * 0.12, (23 - 30 * day) * DEG);
    lightOne.position.copy(one).multiplyScalar(50);
    lightTwo.position.copy(two).multiplyScalar(50);
    lightOne.intensity = 2.4 * THREE.MathUtils.smoothstep(one.y, -0.02, 0.18);
    lightTwo.intensity = 0.6 * THREE.MathUtils.smoothstep(two.y, -0.02, 0.1);
    const night = 1 - THREE.MathUtils.smoothstep(Math.max(one.y, two.y), -0.12, 0.06);
    hemi.intensity = 0.55 - 0.3 * night;
    porch.intensity = 38 * night;
    for (const lamp of lamps) lamp.material.color.setHex(night > 0.4 ? 0xffe2b0 : 0x9a8a70);
  };

  return {
    marks,
    keep: keepOnDeck,
    time: (v) => ((auto = false), (day = v)),
    update(dt, now) {
      if (auto) {
        day = Math.min(0.82, day + dt / 260);
        slider.value = String(Math.round(day * 1000));
      }
      setSky();
      sky.material.uniforms.uTime.value = now;
      blink.visible = now % 1.6 < 0.25;
      if (Math.abs(day - shotDay) >= 0.07) {
        shotDay = day;
        const next = mirror.fromScene(around, 0.02, 1, 2000);
        shot?.dispose();
        shot = next;
        scene.environment = next.texture;
      }
    },
    dispose() {
      shot?.dispose();
      mirror.dispose();
    },
  };
}
