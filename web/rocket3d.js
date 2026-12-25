// Rocket Engineer in 3D: from space down to an island in the ocean, where the rocket of the workshop (rocketsim.js) stands on its pad and is
// launched. The island is made up (a play model); the numbers are those of the workshop, with the engine values from NASA. The Earth seen from
// space is NASA's Blue Marble (textures/earth_day.jpg and earth_clouds.jpg, see the README). Sizes and heights in the picture are not to scale:
// a real rocket would leave the picture in seconds, so the flight is shortened and its height only stands for the speed reached.
// Loaded only when it is opened (sims.js). The panel of the workshop is the same as in My Universe, only without its flat picture.
import { closableMessage } from "./msgclose.js";
import { memWatch } from "./memlog.js";
import { openHub, missionButton } from "./hub.js";
import { readAloud, readToggle, stopReading } from "./speak.js";
import { islandSound } from "./islandsound.js";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { chapters, startLevel } from "./workshop-kit.js";
import { peeks } from "./peeks.js";
import { peekText } from "./peektext.js";
import { onPress } from "./presspick.js";
import { rocketWidget, ENGINES, ORBIT_MS, analyse } from "./rocketsim.js";
import { islandWorld, releaseIslandPictures, lazySlots, ISLAND_LEAN, buildTower, fillBuildings, changedParts, shownHeight, stageSize, ENGINE_SIZE, PAD_H } from "./islandworld.js";

const TEXT = {
  en: {
    welcome: "Welcome to the rocket factory! 😊",
    title: "Rocket Engineer on the island",
    close: "Close",
    model: "Play model: the island is made up, and sizes and heights in the picture are not to scale. The numbers use real NASA values. The Earth from space: NASA Blue Marble.",
    skip: "Skip",
    buildings: { assembly: "Assembly hall", engines: "Engine works", tanks: "Tank factory", payload: "Payload hall", control: "Launch control", store: "Warehouse", weather: "Weather station", airport: "Airport", harbour: "Harbour", satlab: "Satellite workshop", rovfield: "Rover test field" },
    liftoff: "Liftoff!",
    orbit: "In orbit around the Earth! What is left of the rocket now circles the planet. Drag to look around. The picture is not to scale: the rocket is shown much larger.",
  },
  de: {
    welcome: "Willkommen in der Raketenfabrik! 😊",
    title: "Raketen-Werkstatt auf der Insel",
    close: "Schließen",
    model: "Spielmodell: Die Insel ist erfunden, Größen und Höhen im Bild sind nicht maßstäblich. Die Zahlen rechnen mit echten NASA-Werten. Die Erde aus dem All: NASA Blue Marble.",
    skip: "Überspringen",
    buildings: { assembly: "Montagehalle", engines: "Triebwerkswerk", tanks: "Tankfabrik", payload: "Nutzlasthalle", control: "Startkontrolle", store: "Lagerhaus", weather: "Wetterstation", airport: "Flughafen", harbour: "Hafen", satlab: "Satelliten-Werkstatt", rovfield: "Rover-Testfeld" },
    liftoff: "Abheben!",
    orbit: "In der Erdbahn! Was von der Rakete übrig ist, kreist jetzt um die Erde. Ziehen zum Umschauen. Das Bild ist nicht maßstäblich: Die Rakete ist viel größer gezeigt.",
  },
  ja: {
    welcome: "ロケット工場へようこそ! 😊",
    title: "島のロケット工房",
    close: "閉じる",
    model: "遊びのモデル：島は架空のもので、画像の大きさと高さは実際の比率ではありません。数値はNASAの実際の値で計算しています。宇宙から見た地球：NASA Blue Marble。",
    skip: "スキップ",
    buildings: { assembly: "組立工場", engines: "エンジン工場", tanks: "タンク工場", payload: "ペイロード棟", control: "発射管制", store: "倉庫", weather: "気象観測所", airport: "空港", harbour: "港", satlab: "衛星工房", rovfield: "ローバー試験場" },
    liftoff: "リフトオフ！",
    orbit: "地球の軌道に乗りました！ロケットの残った部分が地球を回っています。ドラッグして見回しましょう。画像は実際の比率ではありません：ロケットはずっと大きく描かれています。",
  },
  bg: {
    welcome: "Добре дошли в ракетната фабрика! 😊",
    title: "Ракетна работилница на острова",
    close: "Затвори",
    model: "Игрален модел: островът е измислен, а размерите и височините на картината не са в мащаб. Числата използват истински стойности на NASA. Земята от космоса: NASA Blue Marble.",
    skip: "Пропусни",
    buildings: { assembly: "Монтажна зала", engines: "Завод за двигатели", tanks: "Завод за резервоари", payload: "Зала за полезния товар", control: "Стартов контрол", store: "Склад", weather: "Метеорологична станция", airport: "Летище", harbour: "Пристанище", satlab: "Сателитна работилница", rovfield: "Поле за ровъра" },
    liftoff: "Излитане!",
    orbit: "В орбита около Земята! Каквото е останало от ракетата, сега обикаля планетата. Влачи, за да се огледаш. Картината не е в мащаб: ракетата е показана много по-голяма.",
  },
};
export const textOf = (lang) => TEXT[lang] ?? TEXT.en;

// the skin of a stage: white panels with fine seams, a black and white roll pattern near the top and bottom (it shows the turning of a rocket
// in films), drawn once into a picture
// The pictures on the rocket's parts are painted here: each has a colour picture and a grey relief picture (light where it stands out),
// so that seams, rivets and ribs catch the light. They are made once and kept.
const pictures = {};
function painted(name, w, h, paint) {
  if (pictures[name]) return pictures[name];
  const make = () => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  };
  const colour = make();
  const relief = make();
  const rg = relief.getContext("2d");
  rg.fillStyle = "#808080";
  rg.fillRect(0, 0, w, h);
  paint(colour.getContext("2d"), rg);
  const tex = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = THREE.RepeatWrapping;
    return t;
  };
  return (pictures[name] = { map: tex(colour, true), bump: tex(relief, false) });
}
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// a seam: a groove in the relief with a fine dark line and a light edge in the colour
function seam(g, r, x0, y0, x1, y1) {
  g.strokeStyle = "rgba(90,90,90,0.45)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.stroke();
  g.strokeStyle = "rgba(255,255,255,0.5)";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(x0 + (y0 === y1 ? 0 : 2), y0 + (y0 === y1 ? 2 : 0));
  g.lineTo(x1 + (y0 === y1 ? 0 : 2), y1 + (y0 === y1 ? 2 : 0));
  g.stroke();
  r.strokeStyle = "#3a3a3a";
  r.lineWidth = 3;
  r.beginPath();
  r.moveTo(x0, y0);
  r.lineTo(x1, y1);
  r.stroke();
}
function rivets(g, r, x0, y0, x1, y1, step) {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
    g.fillStyle = "rgba(110,110,110,0.55)";
    g.fillRect(x - 1, y - 1, 2.5, 2.5);
    r.fillStyle = "#d8d8d8";
    r.fillRect(x - 1.2, y - 1.2, 3, 3);
  }
}
// the tank section: white panels welded in rings, rows of rivets, the black and white roll pattern, a cable run down one side with its
// brackets, small hatches, and soot from the engines near the bottom
function skinPicture() {
  return painted("skin", 1024, 2048, (g, r) => {
    seed = 7;
    g.fillStyle = "#f2f1ec";
    g.fillRect(0, 0, 1024, 2048);
    // a soft unevenness of the paint
    for (let i = 0; i < 2500; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? "255,255,255" : "120,115,105"},${0.02 + rnd() * 0.03})`;
      const sz = 6 + rnd() * 40;
      g.fillRect(rnd() * 1024, rnd() * 2048, sz, sz * (0.3 + rnd()));
    }
    // a modern livery: a satin white tank with a slim dark band and a thin accent line (cyan into orange, the same at both edges so the seam
    // of the picture does not show) near the top and a broad one at the foot, like the stage of a new launcher
    const accent = g.createLinearGradient(0, 0, 1024, 0);
    accent.addColorStop(0, "#27c7ff");
    accent.addColorStop(0.5, "#ff8a3d");
    accent.addColorStop(1, "#27c7ff");
    for (const [y0, h] of [[170, 90], [1720, 190]]) {
      g.fillStyle = "#15171c";
      g.fillRect(0, y0, 1024, h);
      g.fillStyle = accent;
      g.fillRect(0, y0 + h, 1024, 9);
      g.fillStyle = "rgba(255,255,255,0.1)"; // a soft sheen along the band
      g.fillRect(0, y0 + 6, 1024, 5);
    }
    // the rings of welded panels, with rivets on both sides of each ring
    for (let y = 128; y < 2048; y += 192) {
      seam(g, r, 0, y, 1024, y);
    }
    for (let x = 0; x < 1024; x += 256) for (let y = 128; y < 2048; y += 192) seam(g, r, x + ((y / 192) % 2) * 128, y, x + ((y / 192) % 2) * 128, y + 192);
    // the cable run: a raised strip with brackets
    g.fillStyle = "#d9d8d2";
    g.fillRect(704, 0, 22, 2048);
    g.fillStyle = "rgba(0,0,0,0.25)";
    g.fillRect(726, 0, 3, 2048);
    r.fillStyle = "#c8c8c8";
    r.fillRect(704, 0, 22, 2048);
    for (let y = 40; y < 2048; y += 96) {
      g.fillStyle = "#8d8f94";
      g.fillRect(698, y, 34, 8);
      r.fillStyle = "#f0f0f0";
      r.fillRect(698, y, 34, 8);
    }
    // hatches: small rounded panels with screws
    for (const [x, y] of [[300, 560], [820, 1240], [130, 1420]]) {
      g.strokeStyle = "rgba(80,80,80,0.6)";
      g.lineWidth = 2;
      g.strokeRect(x, y, 70, 90);
      r.strokeStyle = "#404040";
      r.lineWidth = 3;
      r.strokeRect(x, y, 70, 90);
      for (const [dx, dy] of [[6, 6], [64, 6], [6, 84], [64, 84]]) {
        g.fillStyle = "#7a7a7a";
        g.fillRect(x + dx - 1, y + dy - 1, 3, 3);
      }
      g.fillStyle = "#27c7ff"; // a small accent label beside it
      g.fillRect(x + 80, y + 10, 30, 8);
    }
    // soot and heat streaks from the bottom up
    const soot = g.createLinearGradient(0, 2048, 0, 1650);
    soot.addColorStop(0, "rgba(40,35,30,0.32)");
    soot.addColorStop(1, "rgba(40,35,30,0)");
    g.fillStyle = soot;
    g.fillRect(0, 1650, 1024, 398);
    for (let i = 0; i < 70; i++) {
      const x = rnd() * 1024, len = 80 + rnd() * 320;
      const st = g.createLinearGradient(0, 2048, 0, 2048 - len);
      st.addColorStop(0, "rgba(30,26,22,0.35)");
      st.addColorStop(1, "rgba(30,26,22,0)");
      g.fillStyle = st;
      g.fillRect(x, 2048 - len, 3 + rnd() * 10, len);
    }
  });
}
// the interstage and the dark parts: ribs (stringers) all round, with a ring of rivets at both ends
function ribbedPicture() {
  return painted("ribs", 1024, 256, (g, r) => {
    seed = 3;
    g.fillStyle = "#3b3d43";
    g.fillRect(0, 0, 1024, 256);
    for (let x = 0; x < 1024; x += 32) {
      g.fillStyle = "rgba(255,255,255,0.12)";
      g.fillRect(x, 0, 6, 256);
      g.fillStyle = "rgba(0,0,0,0.3)";
      g.fillRect(x + 6, 0, 4, 256);
      r.fillStyle = "#e0e0e0";
      r.fillRect(x, 0, 8, 256);
    }
    for (const y of [10, 246]) {
      g.fillStyle = "#2a2b30";
      g.fillRect(0, y - 8, 1024, 16);
      rivets(g, r, 0, y, 1024, y, 16);
    }
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? "255,255,255" : "0,0,0"},0.05)`;
      g.fillRect(rnd() * 1024, rnd() * 256, 10 + rnd() * 30, 2 + rnd() * 6);
    }
  });
}
// the skirt round the engines: dark panels, screwed on, with heat marks
function skirtPicture() {
  return painted("skirt", 1024, 256, (g, r) => {
    seed = 5;
    g.fillStyle = "#2a2b30";
    g.fillRect(0, 0, 1024, 256);
    for (let x = 0; x < 1024; x += 128) {
      seam(g, r, x, 0, x, 256);
      rivets(g, r, x + 8, 8, x + 8, 248, 20);
    }
    seam(g, r, 0, 128, 1024, 128);
    const heat = g.createLinearGradient(0, 256, 0, 120);
    heat.addColorStop(0, "rgba(120,80,50,0.35)");
    heat.addColorStop(1, "rgba(120,80,50,0)");
    g.fillStyle = heat;
    g.fillRect(0, 120, 1024, 136);
  });
}
// the engine bell: tubes for cooling side by side, copper at the throat, tinted blue and gold by the heat further down
function nozzlePicture() {
  return painted("nozzle", 1024, 256, (g, r) => {
    const tint = g.createLinearGradient(0, 0, 0, 256); // v = 0 at the throat, 1 at the exit
    tint.addColorStop(0, "#9a5a32");
    tint.addColorStop(0.3, "#7d5a4a");
    tint.addColorStop(0.55, "#4f5170");
    tint.addColorStop(0.8, "#8a7a55");
    tint.addColorStop(1, "#a7a39a");
    g.fillStyle = tint;
    g.fillRect(0, 0, 1024, 256);
    for (let x = 0; x < 1024; x += 8) {
      g.fillStyle = "rgba(0,0,0,0.28)";
      g.fillRect(x, 0, 2, 256);
      g.fillStyle = "rgba(255,255,255,0.1)";
      g.fillRect(x + 3, 0, 2, 256);
      r.fillStyle = "#505050";
      r.fillRect(x, 0, 2, 256);
    }
    for (const y of [6, 250]) {
      g.fillStyle = "#3a3632";
      g.fillRect(0, y - 6, 1024, 12);
    }
  });
}
// the fairing: white, with the seam where its two halves part, rings of rivets and a few small marks
function fairingPicture() {
  return painted("fairing", 1024, 1024, (g, r) => {
    seed = 11;
    g.fillStyle = "#f6f5f1";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 1200; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? "255,255,255" : "130,125,115"},0.025)`;
      const sz = 8 + rnd() * 40;
      g.fillRect(rnd() * 1024, rnd() * 1024, sz, sz);
    }
    for (const x of [0, 512]) {
      seam(g, r, x + 2, 0, x + 2, 1024);
    }
    for (const y of [380, 700, 1000]) {
      seam(g, r, 0, y, 1024, y);
    }
    // a dark band with an accent line round the foot of the nose
    const acc2 = g.createLinearGradient(0, 0, 1024, 0);
    acc2.addColorStop(0, "#27c7ff");
    acc2.addColorStop(0.5, "#ff8a3d");
    acc2.addColorStop(1, "#27c7ff");
    g.fillStyle = "#15171c";
    g.fillRect(0, 820, 1024, 90);
    g.fillStyle = acc2;
    g.fillRect(0, 910, 1024, 8);
  });
}
// an engine bell: narrow at the throat, opening wide to the exit, as a turned profile
function bellGeometry(r, h) {
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    pts.push(new THREE.Vector2(r * (0.32 + 0.68 * Math.pow(t, 0.6)), h * (1 - t)));
  }
  return new THREE.LatheGeometry(pts, 28);
}
// the fairing: a tangent ogive (a true rocket nose: it meets the body smoothly and ends in a point), turned and closed underneath.
// The points run from the foot upwards and are spaced evenly in height, so the painted seam and rivets are not squeezed together near the tip.
function fairingGeometry(r, h) {
  const rho = (r * r + h * h) / (2 * r);
  const pts = [new THREE.Vector2(0.0001, 0), new THREE.Vector2(r, 0)];
  for (let i = 1; i <= 36; i++) {
    const z = (h * i) / 36;
    pts.push(new THREE.Vector2(Math.max(0.0001, Math.sqrt(Math.max(0, rho * rho - z * z)) + r - rho), z));
  }
  return new THREE.LatheGeometry(pts, 40);
}
// the flame: brighter and whiter inside, fading along its length, flickering
export function flameMaterial(colour) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uColour: { value: new THREE.Color(colour) } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uTime; uniform vec3 uColour; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        float along = vUv.y; // 1 at the nozzle, 0 at the tip
        float edge = pow(abs(dot(vN, vV)), 1.5); // thicker in the middle of the flame
        float flicker = 0.85 + 0.15 * sin(uTime * 40.0 + along * 18.0);
        vec3 c = mix(uColour, vec3(1.0, 0.97, 0.85), smoothstep(0.55, 1.0, along) * edge);
        float a = pow(along, 1.6) * edge * flicker;
        gl_FragColor = vec4(c * a * 4.0, a);
      }`,
  });
}
// the rocket from the design: stages from the bottom, each with its engines, the payload in a fairing on top
const ROCKET_MATS = {};
// the pictures of the rocket let go (see releaseIslandPictures): canvases set to size 0, the caches emptied, so that the next scene has the room
export function releaseRocketPictures() {
  for (const k of Object.keys(pictures)) {
    for (const t of [pictures[k].map, pictures[k].bump]) {
      const im = t.image;
      t.dispose();
      if (im instanceof HTMLCanvasElement) im.width = im.height = 0;
    }
    delete pictures[k];
  }
  for (const k of Object.keys(ROCKET_MATS)) (ROCKET_MATS[k].dispose(), delete ROCKET_MATS[k]);
  for (const m of NAME_MATS.values()) {
    const im = m.map?.image;
    m.map?.dispose();
    m.dispose();
    if (im instanceof HTMLCanvasElement) im.width = im.height = 0;
  }
  NAME_MATS.clear();
}
// the name of a rocket as it is painted on its side: the name of the design if it has one, else a type name made from the first engine and the load
export function rocketName(design) {
  return String(design.name ?? `EXPLORER ${design.stages[0]?.engine ?? "X"}-${Math.round(design.payloadT)}`).toUpperCase().slice(0, 22);
}
// the name as a decal: white letters on a clear ground that read from the foot upwards, drawn once for each name (a slider makes a new rocket
// at every move, so the material is kept)
const NAME_MATS = new Map();
function nameMaterial(text) {
  let m = NAME_MATS.get(text);
  if (m) return m;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 1024;
  const g = c.getContext("2d");
  g.translate(128, 512);
  g.rotate(-Math.PI / 2);
  let size = 150;
  g.font = `800 ${size}px system-ui, "Segoe UI", Arial, sans-serif`;
  const wide = g.measureText(text).width + text.length * 10;
  if (wide > 960) {
    size = Math.floor((size * 960) / wide);
    g.font = `800 ${size}px system-ui, "Segoe UI", Arial, sans-serif`;
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  if ("letterSpacing" in g) g.letterSpacing = "8px";
  g.fillStyle = "#15171c";
  g.fillText(text, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.45, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  NAME_MATS.set(text, m);
  return m;
}
// a patch of the cylinder of a stage, with the name on it (twice: at the front and at the back)
function addName(s, radius, y0, height, text) {
  const Hd = Math.min(height * 0.6, 26);
  const arc = Math.min(1.2, Hd / 4 / radius);
  const mat = nameMaterial(text);
  // one patch on a pivot that turns the name towards the camera (faceNames, every frame)
  const pivot = new THREE.Group();
  const d = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.004, radius * 1.004, Hd, 16, 1, true, -arc / 2, arc), mat);
  d.position.y = y0 + height * 0.55;
  pivot.add(d);
  s.add(pivot);
  (s.userData.namePivots ??= []).push(pivot);
}
// turn the names of a rocket to the camera
export function faceNames(rocket, camera) {
  if (!rocket) return;
  const c = rocket.worldToLocal(camera.position.clone());
  const a = Math.atan2(c.x, c.z);
  for (const st of rocket.userData.stages) for (const p of st.userData.namePivots ?? []) p.rotation.y = a;
}
export function rocketModel(design) {
  const group = new THREE.Group();
  const skinP = skinPicture(), ribP = ribbedPicture(), skirtP = skirtPicture(), nozP = nozzlePicture(), fairP = fairingPicture();
  // the materials are made once and used by every rocket after: a new rocket at each move of a slider then needs no new shaders
  if (!ROCKET_MATS.skin || ROCKET_MATS.skin.map !== skinP.map) {
    ROCKET_MATS.skin = new THREE.MeshStandardMaterial({ map: skinP.map, bumpMap: skinP.bump, bumpScale: 1.2, roughness: 0.45, metalness: 0.05 });
    ROCKET_MATS.dark = new THREE.MeshStandardMaterial({ map: skirtP.map, bumpMap: skirtP.bump, bumpScale: 1.2, roughness: 0.7, metalness: 0.3 });
    ROCKET_MATS.ribbed = new THREE.MeshStandardMaterial({ map: ribP.map, bumpMap: ribP.bump, bumpScale: 2, roughness: 0.6, metalness: 0.4 });
    ROCKET_MATS.nozzle = new THREE.MeshStandardMaterial({ map: nozP.map, bumpMap: nozP.bump, bumpScale: 1.5, roughness: 0.35, metalness: 0.8, side: THREE.DoubleSide });
    ROCKET_MATS.white = new THREE.MeshStandardMaterial({ map: fairP.map, bumpMap: fairP.bump, bumpScale: 1, roughness: 0.35, metalness: 0.05 });
    ROCKET_MATS.fin = new THREE.MeshStandardMaterial({ color: "#26272c", roughness: 0.7, metalness: 0.3 });
  }
  const { skin, dark, ribbed, nozzle, white, fin: finMat } = ROCKET_MATS;
  const sizes = design.stages.map(stageSize);
  const stages = [];
  let y = 0;
  design.stages.forEach((st, i) => {
    const { height, radius } = sizes[i];
    const s = new THREE.Group();
    const bellH = Math.max(1.4, radius * 0.5);
    const skirtH = bellH * 0.45;
    // the engines in a ring (one in the middle when there are five or more, as on the Saturn V)
    const n = st.count;
    const e = (ENGINE_SIZE[st.engine] ?? 0.5) * 1.6;
    const centre = n >= 5 ? 1 : 0;
    const ring = n - centre;
    for (let k = 0; k < n; k++) {
      const a = (k / ring) * Math.PI * 2 + Math.PI / 4;
      const rr = k < ring && n > 1 ? radius * 0.6 : 0;
      const b = new THREE.Mesh(bellGeometry(e, bellH), nozzle);
      b.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr);
      s.add(b);
    }
    // the skirt around the engines, flaring a little
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.06, skirtH, 48, 1, true), dark);
    skirt.position.y = bellH + skirtH / 2 - 0.2;
    s.add(skirt);
    // the tank section
    const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 48), skin);
    body.position.y = bellH + skirtH + height / 2 - 0.2;
    s.add(body);
    // the name of the rocket on the first stage and on the last one (that is the one which lands on the Moon)
    if (i === 0 || i === design.stages.length - 1) addName(s, radius, bellH + skirtH - 0.2, height, rocketName(design));
    // fins on the first stage
    if (i === 0) {
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(radius * 0.9, -radius * 0.2);
      shape.lineTo(radius * 0.9, radius * 0.5);
      shape.lineTo(0, radius * 1.6);
      shape.closePath();
      const fg = new THREE.ExtrudeGeometry(shape, { depth: 0.35, bevelEnabled: false });
      fg.translate(0, 0, -0.175);
      for (let k = 0; k < 4; k++) {
        const fin = new THREE.Mesh(fg, finMat);
        fin.position.y = bellH * 0.4;
        fin.rotation.y = (k / 4) * Math.PI * 2;
        fin.translateX(radius * 0.98);
        s.add(fin);
      }
    }
    let top = bellH + skirtH + height - 0.2;
    // the interstage up to the next stage (or the fairing), ribbed and dark; it falls away with this stage
    const nextR = i + 1 < sizes.length ? sizes[i + 1].radius : Math.min(radius, 1 + Math.cbrt(design.payloadT) * 0.9);
    const isH = Math.max(1, Math.abs(radius - nextR) * 1.2 + radius * 0.25);
    const inter = new THREE.Mesh(new THREE.CylinderGeometry(nextR, radius, isH, 48, 1, true), ribbed);
    inter.position.y = top + isH / 2;
    s.add(inter);
    top += isH;
    // the flame, hidden until it burns: an outer glow and a bright core, from the bells down
    const flames = new THREE.Group();
    const mat = flameMaterial(ENGINES[st.engine].colour);
    const fr = Math.max(radius, 2.2); // a small stage still has a flame one can see
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(fr * 0.95, fr * 0.3, fr * 7, 24, 1, true), mat);
    outer.position.y = -fr * 3.5;
    const core = new THREE.Mesh(new THREE.CylinderGeometry(fr * 0.6, fr * 0.1, fr * 3.5, 20, 1, true), mat);
    core.position.y = -fr * 1.75;
    flames.add(outer, core);
    flames.visible = false;
    s.add(flames);
    s.position.y = y;
    Object.assign(s.userData, { flame: flames, flameMat: mat, height: top, radius });
    group.add(s);
    stages.push(s);
    y += top;
  });
  // the fairing with the payload
  const fh = 3 + Math.cbrt(design.payloadT) * 2.2;
  const fr = Math.min(sizes[sizes.length - 1]?.radius ?? 2, 1 + Math.cbrt(design.payloadT) * 0.9);
  const fairing = new THREE.Mesh(fairingGeometry(fr, fh * 1.3), white);
  fairing.position.y = y;
  group.add(fairing);
  // the glow of the engines on the pad and the smoke
  const light = new THREE.PointLight("#ffb46a", 0, 260, 1.6);
  light.visible = false;
  group.add(light);
  group.userData = { stages, height: y + fh * 1.3, fairing, light };
  return group;
}

// smoke: a fixed pool of puffs, reused
function smokePool(scene) {
  const puffs = [];
  // a soft round cloud, lighter on the side of the Sun, drawn once
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  for (let k = 0; k < 7; k++) {
    const x = 64 + Math.cos(k * 2.4) * 18 * (k ? 1 : 0);
    const y = 64 + Math.sin(k * 2.4) * 18 * (k ? 1 : 0);
    const grad = g.createRadialGradient(x - 6, y - 8, 2, x, y, 44);
    grad.addColorStop(0, "rgba(255,255,255,0.9)");
    grad.addColorStop(0.5, "rgba(225,222,215,0.55)");
    grad.addColorStop(1, "rgba(200,198,192,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, 44, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  for (let i = 0; i < 360; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: "#f1eee8", transparent: true, opacity: 0, depthWrite: false, rotation: Math.random() * 6.28 }));
    m.visible = false;
    scene.add(m);
    puffs.push({ m, age: 99, v: new THREE.Vector3() });
  }
  let next = 0;
  return {
    emit(pos, size, spread) {
      const p = puffs[next];
      next = (next + 1) % puffs.length;
      p.age = 0;
      p.size = size;
      p.m.position.copy(pos);
      p.v.set((Math.random() - 0.5) * spread, Math.random() * 2, (Math.random() - 0.5) * spread);
      p.m.visible = true;
    },
    step(dt) {
      for (const p of puffs) {
        if (p.age > 6) {
          p.m.visible = false;
          continue;
        }
        p.age += dt;
        p.m.position.addScaledVector(p.v, dt);
        p.m.scale.setScalar(p.size * 2.2 * (1 + p.age * 1.5));
        p.m.material.opacity = Math.max(0, 0.75 * (1 - p.age / 6));
        // warm near the flame when young, then grey white
        p.m.material.color.setRGB(1, 0.9 + Math.min(1, p.age) * 0.1, 0.75 + Math.min(1, p.age) * 0.2);
      }
    },
    clear() {
      for (const p of puffs) p.age = 99;
    },
  };
}

// ---------------------------------------------------------------- open the island
export function openIsland(lang, store, onClose = null, opts = {}) {
  const tx = textOf(lang);
  const root = document.createElement("div");
  root.className = "island";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", tx.title);
  const view = document.createElement("div");
  view.className = "island-view";
  const fade = document.createElement("div");
  fade.className = "island-fade";
  const bar = document.createElement("div");
  bar.className = "island-bar";
  const title = document.createElement("strong");
  title.textContent = tx.title;
  const skip = document.createElement("button");
  skip.type = "button";
  skip.className = "island-skip";
  skip.textContent = tx.skip;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "island-close";
  close.textContent = "×";
  close.setAttribute("aria-label", tx.close);
  bar.append(title, skip, close);
  const panel = document.createElement("div");
  panel.className = "island-panel";
  const note = document.createElement("p");
  note.className = "hint";
  note.textContent = tx.model;
  // what the launch came to, over the picture (the same words as in the panel, which may be scrolled away)
  const message = document.createElement("div");
  message.className = "island-msg";
  closableMessage(message, lang);
  message.hidden = true;
  message.setAttribute("role", "status");
  // the countdown, large in the middle of the picture
  const count = document.createElement("div");
  count.className = "island-count";
  count.hidden = true;
  count.setAttribute("aria-live", "polite");
  view.append(fade, bar, message, count);
  root.append(view, panel);
  // the picture melts in over the page, with no cut
  root.style.opacity = opts.quick ? "1" : "0"; // from the map: invisible until the island is ready, then it melts in
  root.style.transition = "opacity 1.1s ease-in-out";
  document.body.append(root);

  // the renderer
  const phone = Math.min(window.innerWidth, window.innerHeight) < 700; // a phone: less memory, so smaller pictures and a lower resolution
  const renderer = new THREE.WebGLRenderer({ antialias: !phone }); // (a phone does without the smoothing: a quarter less memory for the picture)
  renderer.setPixelRatio(Math.min(phone ? 1.25 : 2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // soft, film-like light
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = ISLAND_LEAN.shadow;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 60000);
  const resize = () => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(view);

  // space: the Earth, with its clouds
  const space = new THREE.Group();
  const load = (url) => {
    const t = new THREE.TextureLoader().load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  // the Sun of the space picture: from the side of the island's place, so that the day side, the evening edge and the night with its lights all show
  const toIsland0 = new THREE.Vector3(0, 0.25, 1).normalize();
  const sunDirSpace = toIsland0.clone().multiplyScalar(0.62).add(new THREE.Vector3(0.78, 0.2, 0)).normalize();
  const bigScreen = Math.min(window.innerWidth, window.innerHeight) >= 700 && renderer.capabilities.maxTextureSize >= 8192; // the 8k pictures need much memory on the graphics card
  const NOISE = `
    float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float n31(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float fbm3(vec3 p){ float s = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { s += a * n31(p); p *= 2.03; a *= 0.5; } return s; }`;
  const sunU = { value: sunDirSpace };
  // the Earth: the photo map of the day side, the lights of the night side, a glint of the Sun on the sea, fine grain so that it does not blur close up
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(1000, phone ? 64 : 96, phone ? 44 : 64),
    new THREE.ShaderMaterial({
      uniforms: { uDay: { value: null }, uNight: { value: null }, uSun: sunU }, // the pictures come with the first orbit (loadSpacePictures)
      vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vL; void main(){ vUv = uv; vL = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform sampler2D uDay; uniform sampler2D uNight; uniform vec3 uSun; varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vL;
      ${NOISE}
      void main(){
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vP);
        float d = dot(N, uSun);
        vec3 day = texture2D(uDay, vUv).rgb;
        float ocean = smoothstep(0.0, 0.02, day.b - day.r) * (1.0 - smoothstep(0.12, 0.35, day.g + day.r));
        float fine = fbm3(vL * 700.0) * 0.65 + fbm3(vL * 2600.0) * 0.35;
        day *= mix(0.72 + 0.56 * fine, 1.0, ocean) * 1.25;
        day = mix(day, vec3(0.03, 0.1, 0.27) * (0.75 + 0.5 * fine), ocean * 0.72); // the sea: the deep blue of the real thing (the map's is too dark)
        float dif = max(d, 0.0);
        float wrap = smoothstep(-0.08, 0.3, d);
        vec3 H = normalize(uSun + V);
        float spec = pow(max(dot(N, H), 0.0), 80.0) * ocean * 1.1 * wrap;
        vec3 col = day * (pow(dif, 0.8) * 1.25 + 0.015) + spec * vec3(1.0, 0.95, 0.85);
        float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        col += ocean * wrap * (vec3(0.03, 0.08, 0.2) + vec3(0.2, 0.4, 0.85) * fres * 0.9); // the sky in the water
        float edge = exp(-pow(d / 0.1, 2.0)); // the red of the evening on the edge of the night
        col += vec3(0.9, 0.35, 0.12) * edge * 0.12 * dot(day, vec3(0.33));
        float nightF = 1.0 - smoothstep(-0.14, 0.08, d);
        vec3 lights = texture2D(uNight, vUv).rgb * nightF * (0.55 + 0.9 * fbm3(vL * 1300.0)) * vec3(1.0, 0.74, 0.42) * 5.0;
        col += lights + vec3(0.004, 0.008, 0.02) * nightF;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  // clouds: the photo map decides where they are, noise draws their edges and grain, the Sun lights them from the side
  const clouds = new THREE.Mesh(
    new THREE.SphereGeometry(1007, phone ? 64 : 96, phone ? 44 : 64),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8, // never fights with the ground under it (flicker far away)
      uniforms: { uMap: { value: null }, uSun: sunU },
      vertexShader: "varying vec3 vN; varying vec2 vUv; varying vec3 vL; void main(){ vN = normalize(mat3(modelMatrix) * normal); vUv = uv; vL = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform sampler2D uMap; uniform vec3 uSun; varying vec3 vN; varying vec2 vUv; varying vec3 vL;
      ${NOISE}
      void main(){
        float c = texture2D(uMap, vUv).r;
        float dn = fbm3(vL * 120.0);
        float cov = c * 1.2 + (dn - 0.5) * 0.9 - 0.05;
        float m = smoothstep(0.3, 0.7, cov);
        float dif = max(dot(normalize(vN), uSun), 0.0);
        vec3 col = vec3(1.0, 0.99, 0.97) * (0.02 + pow(dif, 0.75) * 0.95) * mix(0.8, 1.0, dn);
        gl_FragColor = vec4(col, m * 0.9);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
  );
  clouds.renderOrder = 2;
  // the thin blue band of air at the edge: brighter on the side of the Sun, orange at sunrise and sunset
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(1024, phone ? 64 : 96, phone ? 44 : 64),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uSun: sunU },
      vertexShader: "varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform vec3 uSun; varying vec3 vW; varying vec3 vN;
      void main(){
        vec3 N = normalize(vN);
        vec3 V = normalize(cameraPosition - vW);
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float rim = pow(1.0 - ndv, 2.6);
        float s = dot(N, uSun);
        float sunF = clamp(s * 0.8 + 0.4, 0.0, 1.0);
        vec3 col = mix(vec3(0.08, 0.3, 0.95), vec3(0.55, 0.78, 1.0), pow(1.0 - ndv, 8.0));
        float band = smoothstep(-0.12, 0.2, s) * (1.0 - smoothstep(0.2, 0.55, s));
        col += vec3(1.0, 0.42, 0.12) * band * pow(1.0 - ndv, 4.0) * 1.6;
        float a = rim * sunF;
        gl_FragColor = vec4(col * a * 2.2, a);
      }`,
    })
  );
  glow.renderOrder = 3;
  // the pictures of the Earth are only needed when a rocket reaches orbit: they load then (about 4 MB on a big screen), not with every visit
  let spacePictures = false;
  function loadSpacePictures() {
    if (spacePictures) return;
    spacePictures = true;
    // (a phone gets the pictures of 2048 x 1024: the 4096 ones are 44 MB each on the card, with the sky and the clouds more than a phone holds)
    const day = load(bigScreen ? "textures/earth_day_8k.jpg" : phone ? "textures/earth_day.jpg" : "textures/earth_day_4k.jpg");
    day.anisotropy = renderer.capabilities.getMaxAnisotropy();
    earth.material.uniforms.uDay.value = day;
    earth.material.uniforms.uNight.value = load(bigScreen ? "textures/earth_lights_8k.jpg" : phone ? "textures/earth_lights.jpg" : "textures/earth_lights_4k.jpg");
    const cloudMap = new THREE.TextureLoader().load("textures/earth_clouds.webp");
    cloudMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
    clouds.material.uniforms.uMap.value = cloudMap;
    new THREE.TextureLoader().load(phone ? "textures/milkyway_2k.jpg" : "textures/milkyway.webp", (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      milky.material.map = t;
      milky.material.needsUpdate = true;
    });
  }
  space.add(earth, clouds, glow);
  earth.rotation.y = clouds.rotation.y = Math.PI / 3; // the Pacific (150° west) faces the camera: the way down leads over the ocean to the island
  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  for (let i = 0; i < 2500; i++) {
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(30000);
    starPos.push(v.x, v.y, v.z);
  }
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: "#ffffff", size: 1.5, sizeAttenuation: false }));
  space.add(stars);
  // the Milky Way behind everything: the same ESO panorama (S. Brunier, CC BY 4.0) as on the map; it loads with the Earth pictures
  const milky = new THREE.Mesh(
    new THREE.SphereGeometry(40000, 48, 24),
    new THREE.MeshBasicMaterial({ color: 0xbfbfbf, side: THREE.BackSide, depthWrite: false, fog: false })
  );
  milky.renderOrder = -10;
  space.add(milky);

  // the island world
  const isle = islandWorld(tx);
  const { world, town } = isle;
  const { tower, steel, clamps, nozzles, trenchMouth } = isle.pad;
  // the Earth from space has a light of its own
  const spaceSun = new THREE.DirectionalLight("#ffffff", 2.4);
  spaceSun.position.copy(sunDirSpace).multiplyScalar(4000);
  space.add(spaceSun, new THREE.AmbientLight("#ffffff", 0.25));
  const smoke = smokePool(world);

  let rocket = null;
  const placeRocket = (design) => {
    if (rocket) {
      rocket.removeFromParent();
      rocket.traverse((m) => m.geometry?.dispose()); // (the materials are shared and stay)
    }
    rocket = rocketModel(design);
    rocket.position.y = PAD_H + 3;
    rocket.traverse((m) => m.isMesh && m.material.type !== "MeshBasicMaterial" && (m.castShadow = m.receiveShadow = true));
    world.add(rocket);
    const radius = Math.max(...rocket.userData.stages.map((st) => st.userData.radius || 0));
    buildTower(tower, steel, rocket.userData.height * 0.85, Math.max(4, 17 - 2.2 - radius)); // the arms reach from the tower to the side of the rocket
  };

  // the flight
  let flight = null; // { t, analysis, lifts, dropped: [], fallers: [] }
  // opts.mission = { design, caption, onDone(why) }: the film of a mission start; onDone is called once, "orbit" at the end, "closed" when it is shut early
  const film = opts.mission ? (() => { let done = false; return { finish(why) { if (done) return; done = true; opts.mission.onDone?.(why); } }; })() : null;
  let glide = null; // the camera on its way to a pressed thing
  let apart = null; // the stages pulled apart
  let peek = null; // the two "show me" buttons
  const HOME = new THREE.Vector3(120, 80, 150); // where the camera stands over the pad
  const reset = () => {
    message.hidden = true;
    if (orbit) leaveOrbit();
    for (const f of flight?.fallers ?? []) world.remove(f.s); // the dropped stages are cleared away
    flight = null;
    isle.hurry(false);
    count.hidden = true;
    for (const c of clamps) c.rotation.z = 0;
    smoke.clear();
    isle.setDark(0);
    if (lastDesign) placeRocket(lastDesign);
    // back to the pad: the camera too, not only the point it looks at (it followed the rocket up)
    controls.target.set(0, 25, 0);
    camera.position.copy(HOME);
    controls.update();
  };
  let lastDesign = null;

  // the camera: first the way down from space, then turning around the pad
  const controls = new OrbitControls(camera, renderer.domElement);
  if (/[?&]dev(&|$)/.test(location.search)) window.__island = { camera, controls, scene, renderer, space, enterOrbit: () => enterOrbit() }; // only for checking the view while developing
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 30;
  controls.maxDistance = 1800;
  controls.target.set(0, 25, 0);
  controls.enabled = false;
  const intro = { done: false };
  const finishIntro = () => {
    intro.done = true;
    scene.remove(space);
    scene.add(world);
    scene.background = null;
    camera.position.copy(HOME);
    controls.target.set(0, 25, 0);
    controls.enabled = true;
    fade.style.opacity = "0";
    skip.hidden = true;
  };
  scene.add(space);
  scene.background = new THREE.Color("#000");
  skip.addEventListener("click", () => {
    if (dive) dive.t = 1;
    else finishIntro();
  });

  // ---- after a flight fast enough for an orbit: the rocket goes on into space and circles the Earth (the Earth of the way down)
  let orbit = null; // { theta, fade }
  const ORBIT_R = 1060; // the Earth has a radius of 1,000 here; the path is shown close above it
  const TILT = 0.5;
  const orbitPoint = (theta) => new THREE.Vector3(ORBIT_R * Math.cos(theta), ORBIT_R * Math.sin(theta) * Math.sin(TILT), ORBIT_R * Math.sin(theta) * Math.cos(TILT));
  const orbitTangent = (theta) => new THREE.Vector3(-Math.sin(theta), Math.cos(theta) * Math.sin(TILT), Math.cos(theta) * Math.cos(TILT)).normalize();
  const UP = new THREE.Vector3(0, 1, 0);
  function placeInOrbit(theta) {
    const p = orbitPoint(theta);
    rocket.position.copy(p);
    rocket.quaternion.setFromUnitVectors(UP, orbitTangent(theta)); // the nose points the way it flies
    return p;
  }
  // the launch site is not seen again in the film of a mission: what it holds on the graphics card (pictures, shapes, the shadow maps) goes now,
  // while the Earth and the Moon are loaded (the rocket itself stays)
  function letGoOfLaunchPad() {
    world.traverse((o) => {
      if (o.isLight && o.shadow?.map) (o.shadow.map.dispose(), (o.castShadow = false));
      if (o === rocket || rocket.getObjectById?.(o.id)) return;
      o.geometry?.dispose?.();
      for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
        for (const k in m) if (m[k]?.isTexture) m[k].dispose();
        m.dispose?.();
      }
    });
  }
  function enterOrbit() {
    loadSpacePictures();
    orbit = { theta: Math.PI / 2, fade: 1 };
    scene.remove(world);
    scene.add(space);
    scene.background = new THREE.Color("#000");
    for (const s of rocket.userData.stages) s.userData.flame.visible = false;
    rocket.userData.light.visible = false;
    rocket.removeFromParent();
    space.add(rocket);
    if (film) letGoOfLaunchPad(); // the film never goes back: the pad, its shadows and pictures are taken off the graphics card
    // what is left of the rocket, about 2.5 units long next to an Earth of 1,000 (much larger than it would be)
    rocket.scale.setScalar(1);
    rocket.updateMatrixWorld(true);
    const box = new THREE.Box3();
    rocket.traverseVisible((m) => m.isMesh && box.expandByObject(m)); // the hidden flames do not count
    const size = box.getSize(new THREE.Vector3()).length();
    rocket.scale.setScalar(2.5 / Math.max(1, size));
    const p = placeInOrbit(orbit.theta);
    // the camera a little behind, beside and above the rocket, with the Earth below
    const out = p.clone().normalize();
    const back = orbitTangent(orbit.theta).multiplyScalar(-6);
    camera.position.copy(p).add(back).addScaledVector(out, 2.5).add(new THREE.Vector3(1.5, 0, 0));
    controls.target.copy(p);
    controls.minDistance = 1;
    controls.maxDistance = 400;
    controls.maxPolarAngle = Math.PI;
    message.textContent = opts.mission?.caption || tx.orbit;
    message.classList.remove("bad");
    message.hidden = false;
    // the start of a mission (mission control): after a moment in orbit the film goes on to the base (opts.mission.onDone)
    // film: a moment in orbit, then the way to the Moon (the Earth shrinks behind, the Moon grows ahead), then the base
    // (at once: the half second in orbit showed the rocket lying on its side above the Earth, which looked like a sideways flight)
    if (film) startTransfer(p);
  }
  // the way to the Moon. Not to scale (the real distance is 30 Earth diameters): the Moon is 27 Earth radii away and 0.27 of the Earth's size
  let trans = null; // { t, from, to, moon }
  function startTransfer(from) {
    if (!orbit || trans) return;
    const dir = orbitTangent(orbit.theta).add(new THREE.Vector3(0, 0.04, 0.08)).normalize();
    const moonR = 270;
    const moonAt = from.clone().addScaledVector(dir, 26000);
    const tex = new THREE.TextureLoader().load("textures/moon.webp");
    tex.colorSpace = THREE.SRGBColorSpace;
    const moon = new THREE.Mesh(new THREE.SphereGeometry(moonR, phone ? 40 : 64, phone ? 30 : 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 }));
    moon.position.copy(moonAt);
    space.add(moon);
    trans = { t: 0, dur: 5.5, from: from.clone(), to: moonAt.clone().addScaledVector(dir, -(moonR + 900)), dir, moon };
    message.textContent = opts.mission?.caption || tx.orbit;
    fade.style.background = "#000";
  }
  function stepTransfer(dt) {
    trans.t += dt;
    const u = Math.min(1, trans.t / trans.dur);
    const k = u * u * (3 - 2 * u) * 0.6 + u * u * 0.4; // slow start, fast middle, a little braking is left to the cut
    const p = trans.from.clone().lerp(trans.to, k);
    const before = rocket.position.clone();
    rocket.position.copy(p);
    rocket.quaternion.setFromUnitVectors(UP, trans.dir);
    rocket.rotateY(trans.t * 0.4); // slow roll
    const side = new THREE.Vector3().crossVectors(trans.dir, UP).normalize();
    const back = 7 + 25 * u; // the camera drops back a little as the speed grows
    // right behind the rocket from the first picture on: it flies away from us, towards the Moon (with the camera 3.5 to the side, the rocket
    // crossed the picture sideways in the first seconds)
    camera.position.copy(p).addScaledVector(trans.dir, -back).addScaledVector(side, 0.5).addScaledVector(UP, 1.7);
    controls.target.copy(p).addScaledVector(trans.dir, 6);
    camera.lookAt(controls.target);
    earth.rotation.y += dt * 0.0015;
    clouds.rotation.y += dt * 0.0019;
    fade.style.opacity = String(Math.max(0, (u - 0.9) / 0.1, 1 - trans.t / 0.7)); // (out of the black of the cut, and into it at the end)
    if (u >= 1 && film) {
      film.finish("orbit");
      shut();
    }
  }
  function leaveOrbit() {
    orbit = null;
    scene.remove(space);
    scene.add(world);
    scene.background = null;
    rocket?.scale.setScalar(1);
    rocket?.quaternion.identity();
    controls.minDistance = 30;
    controls.maxDistance = 1800;
    controls.maxPolarAngle = Math.PI * 0.49;
    fade.style.opacity = "0";
  }
  // someone who asked the system for less motion skips the way down
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) finishIntro();
  // from another workshop: no trip down from space, only the glide in over the sea

  // ---- one flight from the picture of the page to the island: straight down on the island's place on the Earth (the Pacific), then, when the
  // ocean fills the screen, the picture of the last frame in space melts into the island's world, and the way down goes on to the pad
  let dive = null; // { t, dur, from, fromLook } the way down in the island's world
  const DIVE_FROM = 5200; // metres above the pad where the island melts in
  // arrived at the pad: a greeting, in words on the picture and, with the automatic reading on, in the voice of the device (German or English)
  const sound = islandSound(); // the sea and the engines
  let greeted = false;
  function greet() {
    if (greeted || opts.quick) return;
    greeted = true;
    sound.start();
    const words = TEXT[lang]?.welcome ?? TEXT.en.welcome;
    if (!flight && !orbit && message.hidden) {
      message.textContent = words;
      message.classList.remove("bad");
      message.hidden = false;
      setTimeout(() => message.textContent === words && (message.hidden = true), 4500);
    }
    readAloud(TEXT[lang]?.welcome ? lang : "en", [words.replace(" 😊", "")], null, false);
  }
  const startDive = (dur, height) => {
    dive = { t: 0, dur, from: new THREE.Vector3(0, height, height * 0.065), fromLook: new THREE.Vector3(0, 0, 0) };
    controls.enabled = false;
  };
  // the island's world is made ready while space is still on the screen (its shaders, pictures and shadow map), so that nothing stalls at the hand-over
  function warmUp() {
    try {
      scene.remove(space);
      scene.add(world);
      const rt = new THREE.WebGLRenderTarget(4, 4);
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      rt.dispose();
    } finally {
      scene.remove(world);
    }
  }
  renderer.compileAsync?.(world, camera)?.catch?.(() => {});
  // no flight through space of its own: the map has flown deep into the Earth, and the island melts in over it, high above, and settles down
  let began = false;
  const begin = (rate = opts.rate ?? 1.3) => {
    if (began) return;
    began = true;
    if (!intro.done) finishIntro();
    // from the map: the dive starts with the speed the map's camera has (its height shrinks by `rate` of itself per second, and brakes from there)
    const dur = Math.min(9, Math.max(4, (Math.log(DIVE_FROM / HOME.y) * 2.4) / rate));
    startDive(opts.quick ? 2.4 : dur, opts.quick ? 500 : DIVE_FROM);
    root.style.opacity = "1";
  };
  const made = renderer.compileAsync ? renderer.compileAsync(world, camera).catch(() => {}) : Promise.resolve();
  // From the map the island is built first, hidden, with everything made ready on the graphics card; only then (opts.onReady) the map starts its
  // flight, and the island waits (opts.go) until the map has dived to the height where the picture melts in. Nothing heavy is left for the flight.
  Promise.race([made, new Promise((res) => setTimeout(res, 2500))]).then(() => {
    if (!opts.go) return begin();
    try {
      warmUp();
    } catch {
      /* the first frame makes it ready instead */
    }
    opts.onReady?.();
    // (if the map never gives the signal, the island comes anyway after 15 s, so that nothing hidden stays over the page)
    return Promise.race([opts.go, new Promise((res) => setTimeout(res, 15000))]).then((info) => begin(info?.rate));
  });
  const clock = new THREE.Clock();
  let running = true;
  // One faulty frame must not stop the picture for good (an error in a frame ended the loop, and the scene stood still or went black):
  // the frame is tried again; only when it fails again and again the scene is closed in order, see bail().
  let faults = 0;
  // one frame loop only, and its next frame is cancelled when the scene closes (a waiting frame keeps the whole closed scene alive)
  let raf = 0;
  const nextFrame = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  };
  const frame = () => {
    try {
      frameInner();
      faults = 0;
    } catch (err) {
      console.error(err);
      if (++faults > 12) return bail();
      nextFrame();
    }
  };
  // The scene cannot go on (the graphics card took the drawing context away, or frames fail again and again): a film of a mission is ended as if
  // it had run on, so that the cargo is booked and the flight goes on with the next scene; a workshop is closed.
  function bail() {
    if (!running) return;
    if (film) film.finish(orbit ? "orbit" : "closed");
    shut();
  }
  renderer.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    bail();
  });
  const frameInner = () => {
    if (!running) return;
    if (!began) return nextFrame(); // the world is being made ready
    const dt = Math.min(/[?&]dev(&|$)/.test(location.search) ? 0.4 : 0.05, clock.getDelta()); // while developing in a slow software renderer the steps may be long
    const now = clock.elapsedTime;
    // the roar of the engines follows the flight: it swells at the ignition, thins with the height and ends at the burnout
    {
      let roar = 0;
      if (flight && !orbit) {
        const t = flight.t;
        if (t < -1) roar = 0;
        else if (t < 0) roar = t + 1;
        else if (!flight.lifts) roar = t < 5 ? 0.9 : Math.max(0, 0.9 - (t - 5));
        else {
          const share = Math.min(1, t / 14);
          roar = share < 0.9 ? 1 - 0.5 * share : (Math.max(0, 1 - share) / 0.1) * 0.55;
        }
      }
      sound.engine(roar);
    }
    if (dive) {
      dive.t = Math.min(1, dive.t + dt / dive.dur);
      const e = 1 - (1 - dive.t) ** 2.4; // fast high up, braking gently towards the island
      // down by the same ratio every moment, and a little aside, to the place where the camera stands over the pad
      const y = Math.exp(Math.log(dive.from.y) + (Math.log(HOME.y) - Math.log(dive.from.y)) * e);
      camera.position.set(dive.from.x + (HOME.x - dive.from.x) * e, y, dive.from.z + (HOME.z - dive.from.z) * e);
      camera.lookAt(dive.fromLook.x * (1 - e), dive.fromLook.y * (1 - e) + 25 * e, dive.fromLook.z * (1 - e));
      if (dive.t >= 1) {
        dive = null;
        greet();
        controls.enabled = true;
        controls.target.set(0, 25, 0);
        camera.position.copy(HOME);
      }
    }
    if (apart) {
      apart.k = Math.min(1, apart.k + dt / 1.2);
      for (const a of apart.list) a.part.position.y = a.y + a.up * apart.k * apart.k * (3 - 2 * apart.k);
    }
    if (glide && (orbit || flight || leaving)) glide = null;
    if (glide) {
      glide.t = Math.min(1, glide.t + dt / 1.4);
      const e = glide.t * glide.t * (3 - 2 * glide.t);
      camera.position.lerpVectors(glide.from, glide.to, e);
      controls.target.lerpVectors(glide.fromLook, glide.look, e);
      if (glide.t >= 1) glide = null;
    }
    if (leaving) {
      leaving.t += dt / 1.5;
      const k = Math.min(1, leaving.t);
      const e = k * k * (3 - 2 * k);
      camera.position.lerpVectors(leaving.from, leaving.to, e);
      controls.target.lerpVectors(leaving.fromLook, leaving.look, e);
      fade.style.opacity = String(Math.max(0, (k - 0.6) / 0.4));
      if (k >= 1) {
        const id = leaving.id;
        leaving = null;
        shut();
        openHub(id, true);
        return;
      }
    }
    isle.update(now, camera);
    for (const b of Object.values(town.byId)) {
      b.glow = Math.max(0, b.glow - dt / 2.5);
      const s = 1 + b.glow * 0.35 * (0.6 + 0.4 * Math.sin(now * 10));
      b.label.scale.set(0.2 * s, 0.044 * s, 1);
      b.label.material.color.setRGB(1 - b.glow * 0.5, 1, 1 - b.glow * 0.3);
    }

    if (orbit && trans) {
      stepTransfer(dt);
    } else if (orbit) {
      // around the Earth: the rocket moves on, the camera goes along, the Earth turns slowly below
      const before = rocket.position.clone();
      orbit.theta += dt * 0.009; // a calm pass: one lap in about twelve minutes
      const p = placeInOrbit(orbit.theta);
      camera.position.add(p.clone().sub(before));
      controls.target.copy(p);
      earth.rotation.y += dt * 0.0015;
      clouds.rotation.y += dt * 0.0019;
      orbit.fade = Math.max(0, orbit.fade - dt / 1.2);
      fade.style.opacity = String(orbit.fade);
    } else if (flight && rocket) {
      flight.t += film ? dt * 1.7 : dt; // the film of a mission runs faster: the way up is shortened
      const a = flight.analysis;
      const stagesData = rocket.userData.stages;
      // the countdown: the numbers, then "liftoff" for a moment
      const shown = flight.t < 0 ? String(Math.ceil(-flight.t)) : flight.t < 1.2 && flight.lifts ? tx.liftoff : "";
      if (count.textContent !== shown) count.textContent = shown;
      count.hidden = !shown;
      // the swing arms turn away from the rocket, in the last seconds before the launch
      const swing = Math.min(1, Math.max(0, (flight.t + 4) / 2));
      const arms = tower.userData.arms ?? [];
      arms.forEach((arm, i) => (arm.rotation.y = (Math.PI / 2) * 0.5 * (1 - Math.cos(Math.min(1, swing * (1 + i * 0.15)) * Math.PI)))); // eased
      // the deluge: water pours onto the pad from a second before the engines start, and turns to steam in their heat
      if (flight.t > -1.5 && flight.t < 8) {
        const hot = flight.t > -1;
        for (let k = 0; k < (hot ? 2 : 1); k++) {
          const n = nozzles[(Math.random() * nozzles.length) | 0];
          smoke.emit(n.clone().add(new THREE.Vector3(0, 0.5, 0)), hot ? 9 : 1.8, hot ? 34 : 4);
        }
        // the big cloud of steam that rolls out of the trench and over the pad
        if (hot && Math.random() < 0.8) smoke.emit(trenchMouth.clone().add(new THREE.Vector3((Math.random() - 0.5) * 10, 3, Math.random() * 8)), 14, 30);
        if (hot && flight.t > 0 && Math.random() < 0.6) smoke.emit(new THREE.Vector3((Math.random() - 0.5) * 40, PAD_H + 6, (Math.random() - 0.5) * 40), 12, 26);
      }
      if (flight.t < 0) {
        // the engines start one second before the release (a real launch waits for full thrust before the clamps let go)
        const lit = flight.t > -1;
        stagesData[0].userData.flame.visible = lit;
        if (lit) stagesData[0].userData.flame.scale.set(1, (flight.t + 1) * (0.8 + Math.random() * 0.3), 1);
        rocket.position.x = lit ? (Math.random() - 0.5) * 0.15 : 0;
      } else if (!flight.lifts) {
        // the engines burn, the rocket shakes on the pad
        rocket.position.x = (Math.random() - 0.5) * 0.4;
        stagesData[0].userData.flame.visible = flight.t < 5;
        stagesData[0].userData.flame.scale.setScalar(0.7 + Math.random() * 0.3);
        if (flight.t < 5 && Math.random() < 0.8) smoke.emit(new THREE.Vector3((Math.random() - 0.5) * 20, PAD_H + 2, (Math.random() - 0.5) * 20), 3, 14);
      } else {
        rocket.position.x = 0;
        for (const c of clamps) c.rotation.z = -Math.min(1, flight.t * 3) * 1.1; // the clamps fold outwards
        const FLY = 14; // seconds of the shortened flight
        const share = Math.min(1, flight.t / FLY);
        if (share >= 1 && message.textContent) message.hidden = false;
        // the stage that burns: by the share of the speed each one adds
        let acc = 0;
        let burning = stagesData.length - 1;
        for (let i = 0; i < a.stages.length; i++) {
          acc += Math.max(0, a.stages[i].dv);
          if (share <= acc / Math.max(1, a.dv)) {
            burning = i;
            break;
          }
        }
        const y = PAD_H + 3 + shownHeight(share, a.dv);
        rocket.position.y = y;
        // stages below the burning one are dropped and fall away
        for (let i = 0; i < burning; i++) {
          const s = stagesData[i];
          if (s.parent === rocket) {
            const wp = new THREE.Vector3();
            s.getWorldPosition(wp);
            rocket.remove(s);
            s.position.copy(wp);
            s.userData.flame.visible = false;
            world.add(s);
            flight.fallers.push({ s, v: new THREE.Vector3(3 + i * 2, 15, 2), spin: (Math.random() - 0.5) * 0.6 });
          }
        }
        stagesData.forEach((s, i) => {
          s.userData.flame.visible = i === burning && share < 1;
          if (i === burning) s.userData.flame.scale.set(1, 0.8 + Math.random() * 0.4, 1);
        });
        if (share < 1 && rocket.position.y < 900) {
          const base = new THREE.Vector3();
          stagesData[burning].getWorldPosition(base);
          smoke.emit(base.add(new THREE.Vector3(0, -6, 0)), stagesData[burning].userData.radius * 1.2, flight.t < 2 ? 18 : 3);
        }
        for (const f of flight.fallers) {
          f.v.y -= 9.8 * dt * 3;
          f.s.position.addScaledVector(f.v, dt);
          f.s.rotation.z += f.spin * dt;
          if (f.s.position.y < -50) f.s.visible = false;
        }
        // the sky darkens with the speed reached (a picture, not a height)
        isle.setDark(Math.min(1, share * share * Math.min(1, a.dv / ORBIT_MS)));
        // the camera follows the rocket
        const target = new THREE.Vector3(0, y + rocket.userData.height * 0.5, 0);
        const shift = target.clone().sub(controls.target);
        controls.target.add(shift);
        camera.position.add(shift);
        // fast enough for an orbit: a moment after the flight, on into space
        if (share >= 1 && a.dv >= ORBIT_MS) {
          flight.after = (flight.after ?? 0) + dt;
          const end = film ? 0.5 : 2.3; // (the film leaves for the Moon sooner)
          fade.style.opacity = String(Math.min(1, Math.max(0, (flight.after - (end - 0.8)) / 0.8)));
          if (flight.after >= end) enterOrbit();
        }
      }
    }
    // the flames flicker, and while one burns, its light falls on the pad and the smoke
    if (rocket) {
      let lit = null;
      for (const s of rocket.userData.stages) {
        s.userData.flameMat.uniforms.uTime.value = now;
        if (s.userData.flame.visible && s.parent === rocket) lit = s;
      }
      const light = rocket.userData.light;
      light.visible = !!lit;
      if (lit) {
        light.position.set(0, lit.position.y - lit.userData.radius * 2, 0);
        light.intensity = 5000 * (0.85 + Math.random() * 0.3);
      }
    }
    smoke.step(dt);
    if (!dive && intro.done) controls.update();
    faceNames(rocket, camera);
    renderer.render(scene, camera);
    nextFrame();
  };

  // the panel: the workshop, without its flat picture
  let pendingDesign = null;
  let changeTimer = 0;
  const applyChange = () => {
    changeTimer = 0;
    if (!running || !pendingDesign) return;
    const design = pendingDesign;
    pendingDesign = null;
    // the building of the part that changed lights up
    for (const id of changedParts(lastDesign, design)) {
      town.byId[id].glow = 1;
      isle.send(id); // a truck carries the new part where it is needed
    }
    fillBuildings(town.byId, design, town.metal);
    lastDesign = design;
    if (!flight) placeRocket(lastDesign);
  };
  const hooks = {
    flat: false,
    change(design) {
      peek?.off();
      // a slider sends many changes a second: the island is built anew at most every 150 ms, with the last state
      pendingDesign = structuredClone(design);
      if (!lastDesign) return applyChange(); // the first one (the rocket on the pad when the island opens) at once
      if (changeTimer) return;
      changeTimer = setTimeout(applyChange, 150);
    },
    launch(analysis, verdict, words) {
      peek?.off();
      if (changeTimer) (clearTimeout(changeTimer), applyChange()); // the last move of a slider is on the pad before the countdown
      message.textContent = words ?? "";
      message.hidden = !words || analysis.lifts; // a rocket that flies shows its result at the end of the flight
      message.classList.toggle("bad", verdict !== "ok" && verdict !== "lifted");
      if (!intro.done) finishIntro();
      if (lastDesign) placeRocket(lastDesign);
      for (const c of clamps) c.rotation.z = 0;
      isle.hurry(true); // the trucks drive quickly into their buildings
      flight = { t: film ? -3 : -5, analysis, lifts: analysis.lifts, fallers: [] }; // five seconds of countdown before the engines take over
    },
    reset,
  };
  let book = null; // the chapters of the panel
  hooks.showBuild = () => book?.show(2);
  hooks.showTest = () => book?.show(3);
  hooks.guideEnd = () => book?.unlock(1);
  const widget = rocketWidget(lang, store, hooks);
  const guideLine = widget.querySelector(".rk-guide-text");
  guideLine?.after(readToggle(lang, () => [guideLine.textContent])); // start and stop the reading of the quick guide
  panel.append(widget, note, ...[lazySlots(lang, isle, renderer)].filter(Boolean)); // (the three buttons Rocket / Satellite / Rover are gone from the top: the other workshops are reached over their buildings on the island)
  // two things to look at in the chapter "Verstehen": the stages pulled apart, and the way it looks up in orbit
  const pk = peekText(lang, "rocket");
  const free = () => intro.done && rocket && !orbit && !flight && !leaving;
  peek = peeks([
    {
      icon: "🧩",
      label: pk.apart,
      note() {
        const d = lastDesign;
        const lines = d.stages.map((st, i) => pk.stage(i + 1, st.count, st.engine, st.propT.toLocaleString(lang))).join(" ");
        const r = analyse(d);
        return pk.apartNote(lines, Math.round((d.stages.reduce((sum, st) => sum + st.propT, 0) * 1000 * 100) / r.liftoffKg));
      },
      start() {
        if (!free()) return false;
        const { stages, fairing, height } = rocket.userData;
        const gap = height * (stages.length > 1 ? 0.14 : 0.3); // with one stage only the nose with the payload comes off
        apart = { k: 0, list: [...stages, fairing].map((part, i) => ({ part, y: part.position.y, up: i * gap })) };
        const top = height + stages.length * gap;
        const look = new THREE.Vector3(0, rocket.position.y + top / 2, 0);
        const away = camera.position.clone().sub(look).setY(0).normalize();
        glide = { t: 0, from: camera.position.clone(), fromLook: controls.target.clone(), to: look.clone().addScaledVector(away, Math.max(50, top * 1.45)).setY(look.y + top * 0.15), look };
      },
      stop() {
        for (const a of apart?.list ?? []) a.part.position.y = a.y;
        apart = null;
        glide = { t: 0, from: camera.position.clone(), fromLook: controls.target.clone(), to: HOME.clone(), look: new THREE.Vector3(0, 25, 0) };
      },
    },
    {
      icon: "🛰",
      label: pk.orbit,
      note: () => pk.orbitNote,
      start() {
        if (!free()) return false;
        glide = null;
        rocket.userData.stages.slice(0, -1).forEach((st) => (st.visible = false)); // only the last stage gets up there
        enterOrbit();
        message.hidden = true;
      },
      stop: () => reset(),
    },
  ]);
  // the panel in four chapters: understand, mission, build, test
  {
    const titleCard = widget.querySelector(":scope > .rk-head");
    if (titleCard) panel.prepend(titleCard);
    const [understand, mission, build, check] = widget.parts;
    book = chapters(lang, panel, [[...peek.nodes, ...understand, note], [...mission], [...build], [...check]], "rocket", startLevel(store));
    (titleCard ?? widget).after(...peek.nodes);
    panel.prepend(book.bar); // the tabs at the very top: every pixel below counts
  }

  // ---- the other workshops are places of this island: the camera flies to the hall or the field, and the workshop opens there
  const SITE_OF = { satellite: "satlab", rover: "rovfield" };
  let leaving = null;
  function goTo(id) {
    if (leaving || id === "rocket") return;
    const site = town.byId[SITE_OF[id]];
    if (!site || !intro.done || orbit || dive) {
      shut();
      openHub(id, true);
      return;
    }
    const look = site.b.position.clone().add(new THREE.Vector3(0, 5, 0));
    const front = new THREE.Vector3(0, 0, 1).applyAxisAngle(UP, site.b.rotation.y);
    leaving = { id, t: 0, from: camera.position.clone(), fromLook: controls.target.clone(), to: look.clone().addScaledVector(front, 48).add(new THREE.Vector3(0, 16, 0)), look };
    controls.enabled = false;
  }
  // A press on one of the two places does the same. A press on the rocket or on another building: the camera goes to it,
  // and a drag turns round it. A press on the open ground goes back to the view over the pad.
  let round = false;
  onPress({
    dom: renderer.domElement,
    camera,
    controls,
    objects: () => [...(rocket ? [rocket] : []), ...Object.values(town.byId).map((b) => b.b)],
    whole: (o) => o === rocket || Object.values(town.byId).some((b) => b.b === o),
    picked(o) {
      if (!intro.done || orbit || flight || leaving) return;
      const place = Object.entries(SITE_OF).find(([, key]) => town.byId[key].b === o);
      if (place) return goTo(place[0]);
      if (!o) {
        if (round) glide = { t: 0, from: camera.position.clone(), fromLook: controls.target.clone(), to: HOME.clone(), look: new THREE.Vector3(0, 25, 0) };
        round = false;
        return;
      }
      round = true;
      const bounds = new THREE.Box3().setFromObject(o);
      const look = bounds.getCenter(new THREE.Vector3());
      const dist = Math.min(260, Math.max(controls.minDistance + 4, bounds.getSize(new THREE.Vector3()).length() * 1.4));
      const away = camera.position.clone().sub(look).setY(0).normalize(); // from the same side as now, a little from above
      glide = { t: 0, from: camera.position.clone(), fromLook: controls.target.clone(), to: look.clone().addScaledVector(away, dist * 0.9).setY(look.y + dist * 0.45), look };
    },
  });
  controls.addEventListener("start", () => (glide = null)); // the visitor takes the camera

  const stopMem = memWatch(film ? "rocket-film" : "rocket", renderer);
  const shut = () => {
    document.removeEventListener("keydown", onKey); // (also when the scene was closed with the button: the listener holds the whole scene)
    if (film) film.finish("closed"); // closed before the orbit: the mission is booked all the same
    running = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    controls.dispose();
    clearTimeout(changeTimer);
    sound.stop();
    stopReading();
    renderer.dispose();
    renderer.forceContextLoss(); // gives the drawing context back at once: a phone allows only a few, and takes the oldest (the map) otherwise
    renderer.domElement.width = renderer.domElement.height = 1; // (the drawing buffer of the picture goes at once: a phone keeps it until it cleans up)
    for (const g of [space, world]) g.traverse((o) => {
      o.geometry?.dispose?.();
      const m = o.material;
      if (m)
        for (const x of Array.isArray(m) ? m : [m]) {
          // every picture of the material, also those in the uniforms of a shader (the Earth): they would stay on the graphics card otherwise
          for (const k in x) if (x[k]?.isTexture) x[k].dispose();
          for (const u of Object.values(x.uniforms ?? {})) if (u?.value?.isTexture) u.value.dispose();
          x.dispose?.();
        }
    });
    root.remove();
    document.removeEventListener("keydown", onKey);
    stopMem();
    releaseRocketPictures();
    releaseIslandPictures();
    onClose?.();
  };
  const onKey = (e) => {
    if (e.key === "Escape") shut();
  };
  document.addEventListener("keydown", onKey);
  close.addEventListener("click", shut);
  // the start of a mission shown on the island: the panel stays away, the picked rocket stands on the pad, the countdown begins
  if (film) {
    root.classList.add("island-film");
    setTimeout(() => {
      if (!running) return;
      hooks.change(opts.mission.design);
      hooks.launch(analyse(opts.mission.design), "ok", "");
    }, 900);
  }
  bar.insertBefore(missionButton(lang, shut), close);
  resize();
  nextFrame();
  close.focus();
  return { close: shut };
}
