// Rocket Engineer in 3D: from space down to an island in the ocean, where the rocket of the workshop (rocketsim.js) stands on its pad and is
// launched. The island is made up (a play model); the numbers are those of the workshop, with the engine values from NASA. The Earth seen from
// space is NASA's Blue Marble (textures/earth_day.jpg and earth_clouds.jpg, see the README). Sizes and heights in the picture are not to scale:
// a real rocket would leave the picture in seconds, so the flight is shortened and its height only stands for the speed reached.
// Loaded only when it is opened (sims.js). The panel of the workshop is the same as in My Universe, only without its flat picture.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { rocketWidget, ENGINES, ORBIT_MS } from "./rocketsim.js";

const TEXT = {
  en: {
    title: "Rocket Engineer on the island",
    close: "Close",
    model: "Play model: the island is made up, and sizes and heights in the picture are not to scale. The numbers use real NASA values. The Earth from space: NASA Blue Marble.",
    skip: "Skip",
    buildings: { assembly: "Assembly hall", engines: "Engine works", tanks: "Tank factory", payload: "Payload hall", control: "Launch control" },
    drag: "Drag to turn, pinch or scroll to zoom.",
  },
  de: {
    title: "Raketen-Werkstatt auf der Insel",
    close: "Schließen",
    model: "Spielmodell: Die Insel ist erfunden, Größen und Höhen im Bild sind nicht maßstäblich. Die Zahlen rechnen mit echten NASA-Werten. Die Erde aus dem All: NASA Blue Marble.",
    skip: "Überspringen",
    buildings: { assembly: "Montagehalle", engines: "Triebwerkswerk", tanks: "Tankfabrik", payload: "Nutzlasthalle", control: "Startkontrolle" },
    drag: "Ziehen zum Drehen, zwei Finger oder Mausrad zum Zoomen.",
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en;

// ---------------------------------------------------------------- the island (pure functions, also used by the tests)
const hash = (x, z) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z) => noise(x, z) * 0.5 + noise(x * 2.1, z * 2.1) * 0.25 + noise(x * 4.3, z * 4.3) * 0.125;
export const ISLAND_R = 300;
export const PAD_R = 45;
export const PAD_H = 6;
// the buildings around the pad (x, z, radius of the flat ground); the camera looks from the south east, so they stand behind and beside the pad
export const SITES = [
  { id: "assembly", x: -95, z: -45, r: 30 },
  { id: "engines", x: -70, z: 75, r: 26 },
  { id: "tanks", x: -15, z: -115, r: 26 },
  { id: "payload", x: -140, z: 30, r: 18 },
  { id: "control", x: 100, z: 15, r: 18 },
];
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// the height of the ground in metres of the picture; below 0 is the sea
export function heightAt(x, z) {
  const ang = Math.atan2(z, x);
  const r = Math.hypot(x, z) / (ISLAND_R * (0.8 + 0.35 * noise(Math.cos(ang) * 2 + 5, Math.sin(ang) * 2 + 5)));
  const land = 1 - smooth(0.45, 1, r);
  const hills = fbm(x / 70 + 3, z / 70 + 3);
  // a hill to the north east, the pad on flat ground in the middle
  const peak = Math.exp(-((x - 120) ** 2 + (z + 110) ** 2) / 9000) * 45;
  let h = land * (14 + hills * 22) + peak * land - 6;
  // a wide plain in the middle, for the pad and the buildings, with gentle waves of ground
  const plain = smooth(230, 150, Math.hypot(x, z));
  h = h * (1 - plain) + (PAD_H + 1.5 + (hills - 0.4) * 4) * plain;
  let flat = smooth(PAD_R * 1.6, PAD_R, Math.hypot(x, z));
  for (const s of SITES) flat = Math.max(flat, smooth(s.r * 1.7, s.r, Math.hypot(x - s.x, z - s.z)));
  return h * (1 - flat) + PAD_H * flat;
}

// how high the rocket is shown, from the share of the flight (0 to 1) and the speed reached: up to 2,500 m of the picture at orbital speed
export function shownHeight(share, dv) {
  const top = 2500 * Math.min(1.2, Math.max(0, dv) / ORBIT_MS);
  return top * share * share;
}

// the size of a stage in the picture: the height grows with the volume of its propellant, the width with its engines (a picture, not to scale)
const ENGINE_SIZE = { F1: 1, RS25: 0.62, RL10: 0.34 };
export function stageSize(st) {
  const height = 3.3 * Math.cbrt(st.propT);
  const radius = Math.max(1.1, 2.3 * ENGINE_SIZE[st.engine] * Math.sqrt(st.count));
  return { height, radius };
}

// ---------------------------------------------------------------- the scene
function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uDark: { value: 0 }, uSun: { value: new THREE.Vector3(0.5, 0.6, -0.6).normalize() } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform float uDark; uniform vec3 uSun; varying vec3 vDir;
      void main(){
        float y = max(vDir.y, 0.0);
        vec3 day = mix(vec3(0.74,0.86,0.96), vec3(0.20,0.45,0.85), pow(y, 0.55));
        vec3 space = mix(vec3(0.05,0.09,0.2), vec3(0.0,0.0,0.02), pow(y, 0.4));
        vec3 c = mix(day, space, uDark);
        float s = max(dot(vDir, uSun), 0.0);
        c += vec3(1.0,0.9,0.7) * (pow(s, 400.0) * 3.0 + pow(s, 12.0) * 0.25 * (1.0 - uDark));
        if (vDir.y < 0.0) c = mix(c, vec3(0.1,0.3,0.45), min(1.0, -vDir.y * 6.0) * (1.0 - uDark));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}
// the height of the island as a texture, so that the sea knows how deep it is (shallow turquoise, foam at the beach)
const LAND_SPAN = 900;
function landTexture() {
  const N = 256;
  const data = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1) - 0.5) * LAND_SPAN;
      const z = (j / (N - 1) - 0.5) * LAND_SPAN;
      const h = heightAt(x, z);
      const v = Math.round(Math.min(1, Math.max(0, (h + 20) / 40)) * 255); // -20 m to +20 m
      data.set([v, v, v, 255], (j * N + i) * 4);
    }
  const t = new THREE.DataTexture(data, N, N);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
function oceanMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDark: { value: 0 },
      uCam: { value: new THREE.Vector3() },
      uLand: { value: landTexture() },
      uSun: { value: new THREE.Vector3(500, 600, -600).normalize() },
    },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uTime; uniform float uDark; uniform vec3 uCam; uniform sampler2D uLand; uniform vec3 uSun; varying vec3 vW;
      // the slope of a sum of waves of different directions and lengths: the sea's normal
      vec2 wave(vec2 p, vec2 dir, float len, float amp, float speed) {
        float k = 6.2832 / len;
        float ph = dot(p, dir) * k + uTime * speed;
        return dir * cos(ph) * amp * k;
      }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
      void main(){
        vec2 p = vW.xz;
        float d = length(vW.xz - uCam.xz);
        float fine = 1.0 - smoothstep(80.0, 600.0, d); // small ripples only near the camera
        // far away the waves are smaller than a pixel: they fade, so that the sea does not flicker in stripes
        float far = 1.0 - smoothstep(150.0, 2000.0, d);
        vec2 g = (wave(p, normalize(vec2(1.0, 0.3)), 60.0, 0.6, 1.1) + wave(p, normalize(vec2(-0.4, 1.0)), 37.0, 0.35, 1.5)) * mix(0.06, 1.0, far)
               + wave(p, normalize(vec2(0.7, -0.8)), 23.0, 0.2, 1.9) * far
               + (wave(p, normalize(vec2(-1.0, -0.2)), 9.0, 0.06, 2.7) + wave(p, normalize(vec2(0.2, 1.0)), 5.5, 0.035, 3.4)) * fine;
        vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
        vec3 v = normalize(uCam - vW);
        // how deep: from the height of the island under this point
        vec2 uv = p / ${LAND_SPAN.toFixed(1)} + 0.5;
        float ground = (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) ? texture2D(uLand, uv).r * 40.0 - 20.0 : -20.0;
        float depth = max(0.0, -ground);
        vec3 deep = vec3(0.015, 0.16, 0.32);
        vec3 mid = vec3(0.03, 0.42, 0.55);
        vec3 shallow = vec3(0.25, 0.78, 0.74);
        vec3 water = mix(shallow, mid, smoothstep(0.5, 6.0, depth));
        water = mix(water, deep, smoothstep(6.0, 18.0, depth));
        // the sand shines through where it is very shallow
        water = mix(vec3(0.85, 0.78, 0.55), water, smoothstep(0.0, 1.6, depth));
        // the sky in the waves: more at a flat angle (Fresnel), and the glitter of the Sun
        vec3 r = reflect(-v, n);
        vec3 skyCol = mix(vec3(0.74, 0.86, 0.96), vec3(0.25, 0.5, 0.88), pow(max(r.y, 0.0), 0.5));
        skyCol = mix(skyCol, vec3(0.03, 0.06, 0.14), uDark);
        float fres = 0.02 + 0.98 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
        vec3 c = mix(water * (0.55 + 0.45 * max(dot(n, uSun), 0.0)), skyCol, fres * 0.85);
        c += vec3(1.0, 0.95, 0.85) * pow(max(dot(r, uSun), 0.0), 260.0) * 2.5 * (1.0 - uDark);
        // foam where the waves break on the beach, moving in and out
        float edge = 1.0 - smoothstep(0.0, 2.2, depth);
        float lines = 0.5 + 0.5 * sin(depth * 5.0 - uTime * 1.6 + vnoise(p * 0.08) * 6.0);
        float foam = edge * smoothstep(0.35, 0.9, lines * (0.6 + 0.6 * vnoise(p * 0.5 + uTime * 0.3))) * step(-19.0, ground);
        c = mix(c, vec3(0.97), foam * 0.85);
        // haze towards the horizon, in the colour of the sky there; high up, the sea seen from above stays a deep blue
        vec3 fog = mix(vec3(0.74, 0.86, 0.96), vec3(0.05, 0.09, 0.2), uDark);
        c = mix(c, fog, smoothstep(1500.0, 20000.0, d));
        c = mix(c, vec3(0.03, 0.12, 0.25), uDark * 0.6);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}
// roads from the pad to the buildings, as a distance to the nearest piece of road
function roadDistance(x, z) {
  let best = Infinity;
  for (const s of SITES) {
    const len2 = s.x * s.x + s.z * s.z;
    const t = Math.max(0, Math.min(1, (x * s.x + z * s.z) / len2));
    best = Math.min(best, Math.hypot(x - s.x * t, z - s.z * t));
  }
  return best;
}
function islandMesh() {
  const g = new THREE.PlaneGeometry(ISLAND_R * 3, ISLAND_R * 3, 220, 220);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  const colours = [];
  const sand = new THREE.Color("#e8d6a2");
  const wet = new THREE.Color("#b9a776");
  const grass = new THREE.Color("#5c9a3e");
  const dark = new THREE.Color("#2f5d2a");
  const rock = new THREE.Color("#857d70");
  const road = new THREE.Color("#5d5d58");
  const concrete = new THREE.Color("#9c9c95");
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = heightAt(x, z);
    pos.setY(i, h);
    if (h < 0.6) c.copy(wet);
    else if (h < 3) c.copy(sand).lerp(grass, smooth(2.2, 3, h));
    else if (h > 34) c.copy(rock);
    else c.copy(grass).lerp(dark, fbm(x / 25, z / 25));
    if (h > 2 && roadDistance(x, z) < 3.5) c.copy(road);
    if (Math.hypot(x, z) < PAD_R * 1.05) c.copy(concrete);
    for (const s of SITES) if (Math.hypot(x - s.x, z - s.z) < s.r * 0.95) c.copy(concrete);
    colours.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
}
function palms() {
  const group = new THREE.Group();
  const trunk = new THREE.MeshLambertMaterial({ color: "#7a5a3a" });
  const leaf = new THREE.MeshLambertMaterial({ color: "#3f8f3a", side: THREE.DoubleSide });
  let placed = 0;
  for (let i = 0; i < 600 && placed < 90; i++) {
    const a = hash(i, 1) * Math.PI * 2;
    const r = PAD_R * 1.8 + hash(i, 2) * ISLAND_R;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const h = heightAt(x, z);
    if (h < 1.5 || h > 30) continue;
    if (roadDistance(x, z) < 8 || SITES.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + 6)) continue;
    placed++;
    const tall = 8 + hash(i, 3) * 6;
    const palm = new THREE.Group();
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, tall, 6), trunk);
    t.position.y = tall / 2;
    palm.add(t);
    for (let k = 0; k < 6; k++) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 6), leaf);
      l.position.y = tall;
      l.rotation.set(-1.1, (k / 6) * Math.PI * 2, 0, "YXZ");
      l.translateY(2.6);
      palm.add(l);
    }
    palm.rotation.z = (hash(i, 4) - 0.5) * 0.3;
    palm.position.set(x, h - 0.3, z);
    group.add(palm);
  }
  return group;
}
// a sign over a building: its name on a small board that always faces the camera
function sign(text) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 112;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(10,14,24,0.82)";
  g.beginPath();
  g.roundRect(4, 4, 504, 104, 30);
  g.fill();
  g.strokeStyle = "rgba(124,255,178,0.9)";
  g.lineWidth = 5;
  g.stroke();
  g.fillStyle = "#ffffff";
  g.font = "600 52px system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 256, 58);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  // the same size on the screen near and far
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false }));
  s.scale.set(0.2, 0.044, 1);
  s.renderOrder = 10;
  return s;
}
const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
// the buildings, one for each part of the rocket; each one shows what is built in it, and lights up when that part changes
function buildings(tx) {
  const group = new THREE.Group();
  const wall = new THREE.MeshLambertMaterial({ color: "#ecebe5" });
  const blue = new THREE.MeshLambertMaterial({ color: "#3a5f8a" });
  const grey = new THREE.MeshLambertMaterial({ color: "#7e8590" });
  const glass = new THREE.MeshLambertMaterial({ color: "#9fd0ff", emissive: "#1d3a55" });
  const metal = new THREE.MeshStandardMaterial({ color: "#c9ccd2", roughness: 0.35, metalness: 0.6 });
  const byId = {};
  for (const s of SITES) {
    const b = new THREE.Group();
    b.position.set(s.x, PAD_H, s.z);
    b.rotation.y = Math.atan2(-s.x, -s.z); // the front faces the pad
    group.add(b);
    const show = new THREE.Group(); // what is built here, standing in front of the building; filled when the rocket changes
    show.position.z = s.r * 0.55;
    b.add(show);
    const label = sign(tx.buildings[s.id]);
    b.add(label);
    byId[s.id] = { b, show, label, glow: 0, h: 0 };
  }
  // the assembly hall: tall, with a high door towards the pad (where the stages are put together)
  {
    const { b } = byId.assembly;
    const hall = box(40, 56, 34, wall);
    hall.position.y = 28;
    const door = box(14, 46, 0.5, blue);
    door.position.set(0, 23, 17.1);
    const stripe = box(40.2, 3, 34.2, blue);
    stripe.position.y = 50;
    b.add(hall, door, stripe);
    byId.assembly.h = 56;
  }
  // the engine works: a long hall with a sawtooth roof
  {
    const { b } = byId.engines;
    const hall = box(36, 12, 24, wall);
    hall.position.y = 6;
    b.add(hall);
    for (let i = 0; i < 4; i++) {
      const tooth = box(9, 4, 24.4, glass);
      tooth.position.set(-13.5 + i * 9, 13.5, 0);
      tooth.rotation.z = 0.35;
      b.add(tooth);
    }
    byId.engines.h = 16;
  }
  // the tank factory: a hall, and round tanks beside it (more of them for more propellant)
  {
    const { b } = byId.tanks;
    const hall = box(26, 14, 20, wall);
    hall.position.set(-8, 7, -4);
    b.add(hall);
    byId.tanks.h = 18;
    byId.tanks.metal = metal;
  }
  // the payload hall: a clean room with a dome
  {
    const { b } = byId.payload;
    const hall = box(22, 10, 18, wall);
    hall.position.y = 5;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(8, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass);
    dome.position.y = 10;
    b.add(hall, dome);
    byId.payload.h = 19;
  }
  // the launch control: a low building with a dish
  {
    const { b } = byId.control;
    const hall = box(24, 8, 16, wall);
    hall.position.y = 4;
    const windows = box(24.2, 2.4, 16.2, glass);
    windows.position.y = 5.5;
    const mast = box(0.8, 8, 0.8, grey);
    mast.position.set(6, 12, -3);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 3), metal);
    dish.position.set(6, 16, -3);
    dish.rotation.x = -0.9;
    b.add(hall, windows, mast, dish);
    byId.control.h = 20;
  }
  for (const k of Object.keys(byId)) byId[k].label.position.y = byId[k].h + 6;
  return { group, byId, metal };
}
// what each building shows from the design: the engines in use, the tanks, the payload, and in the assembly hall the number of stages
function fillBuildings(byId, design, metal) {
  for (const k of Object.keys(byId)) byId[k].show.clear();
  const bellMat = new THREE.MeshStandardMaterial({ color: "#555", roughness: 0.4, metalness: 0.7 });
  // engines: one of each kind in use, its size as on the rocket, with the number built written by the count of copies (up to 9)
  const kinds = design.stages.map((s) => s.engine);
  kinds.forEach((e, i) => {
    const n = design.stages[i].count;
    for (let k = 0; k < Math.min(9, n); k++) {
      const size = ENGINE_SIZE[e] * 1.6;
      const bell = new THREE.Mesh(new THREE.ConeGeometry(size, size * 2.2, 16, 1, true), bellMat);
      bell.position.set(-12 + k * 3, size * 1.1, -i * 5);
      byId.engines.show.add(bell);
    }
  });
  // tanks: one tank per 250 t of propellant of all stages, at least one, at most 12
  const prop = design.stages.reduce((s, x) => s + x.propT, 0);
  const tanks = Math.max(1, Math.min(12, Math.round(prop / 250)));
  for (let i = 0; i < tanks; i++) {
    const t = new THREE.Mesh(new THREE.SphereGeometry(3.2, 20, 14), metal);
    t.position.set(10 + (i % 3) * 7, 4.2, -14 + Math.floor(i / 3) * 7);
    const leg = box(0.6, 1.5, 0.6, metal);
    leg.position.set(t.position.x, 0.75, t.position.z);
    byId.tanks.show.add(t, leg);
  }
  byId.tanks.show.position.z = 0;
  // payload: the fairing, its size as on the rocket
  const fh = 3 + Math.cbrt(design.payloadT) * 2.2;
  const fr = 1 + Math.cbrt(design.payloadT) * 0.9;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(fr, fh, 24), new THREE.MeshStandardMaterial({ color: "#ffd25a", roughness: 0.5 }));
  cone.position.y = fh / 2;
  byId.payload.show.add(cone);
  // assembly: a short drum for each stage, stacked
  let y = 0;
  for (const s of design.stages) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 3, 20), new THREE.MeshStandardMaterial({ color: "#f2f2ee", roughness: 0.5 }));
    d.position.y = y + 1.5;
    y += 3.3;
    byId.assembly.show.add(d);
  }
}
// which building a change belongs to
export function changedParts(before, after) {
  if (!before) return [];
  const out = new Set();
  if (before.payloadT !== after.payloadT) out.add("payload");
  if (before.stages.length !== after.stages.length) out.add("assembly");
  after.stages.forEach((s, i) => {
    const o = before.stages[i];
    if (!o) return;
    if (o.engine !== s.engine || o.count !== s.count) out.add("engines");
    if (o.propT !== s.propT) out.add("tanks");
  });
  return [...out];
}
function padAndTower() {
  const group = new THREE.Group();
  const concrete = new THREE.MeshLambertMaterial({ color: "#a9a9a2" });
  const steel = new THREE.MeshLambertMaterial({ color: "#c2463a" });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(22, 24, 3, 32), concrete);
  pad.position.y = PAD_H + 1.5;
  group.add(pad);
  // the trench under the rocket, where the flames go
  const trench = box(10, 0.4, 30, new THREE.MeshLambertMaterial({ color: "#3a3a38" }));
  trench.position.set(0, PAD_H + 3.05, 8);
  group.add(trench);
  // the tower stands a little beside the rocket; its height is set when the rocket changes
  const tower = new THREE.Group();
  tower.position.set(-17, PAD_H + 3, 0);
  group.add(tower);
  return { group, tower, steel };
}
function buildTower(tower, steel, height) {
  tower.clear();
  const legs = 4;
  for (let i = 0; i < legs; i++) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.6, height, 0.6), steel);
    leg.position.set(i % 2 ? 2 : -2, height / 2, i < 2 ? 2 : -2);
    tower.add(leg);
  }
  for (let y = 4; y < height; y += 6) {
    const ring = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.4, 4.6), steel);
    ring.position.y = y;
    tower.add(ring);
  }
}

// the rocket from the design: stages from the bottom, each with its engines, the payload in a fairing on top
function rocketModel(design) {
  const group = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: "#f2f2ee", roughness: 0.5, metalness: 0.1 });
  const band = new THREE.MeshStandardMaterial({ color: "#1d1d22", roughness: 0.6 });
  const bell = new THREE.MeshStandardMaterial({ color: "#555", roughness: 0.4, metalness: 0.7 });
  const stages = [];
  let y = 0;
  let lastR = 2;
  for (const st of design.stages) {
    const { height, radius } = stageSize(st);
    const s = new THREE.Group();
    const bellH = Math.max(1.2, radius * 0.45);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 32), white);
    body.position.y = bellH + height / 2;
    s.add(body);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.01, radius * 1.01, height * 0.08, 32), band);
    stripe.position.y = bellH + height * 0.85;
    s.add(stripe);
    // the engines in a ring (one in the middle when there are five or more, as on the Saturn V)
    const n = st.count;
    const e = ENGINE_SIZE[st.engine] * 1.6;
    const centre = n >= 5 ? 1 : 0;
    for (let k = 0; k < n; k++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(e, bellH, 16, 1, true), bell);
      const ring = n - centre;
      const a = (k / ring) * Math.PI * 2;
      const rr = k < ring && n > 1 ? radius * 0.62 : 0;
      cone.position.set(Math.cos(a) * rr, bellH / 2, Math.sin(a) * rr);
      s.add(cone);
    }
    // the flame, hidden until it burns
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 0.9, radius * 5, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: ENGINES[st.engine].colour, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    flame.rotation.x = Math.PI;
    flame.position.y = -radius * 2.5 + 0.2;
    flame.visible = false;
    s.add(flame);
    s.position.y = y;
    s.userData = { flame, height: height + bellH, radius };
    group.add(s);
    stages.push(s);
    y += height + bellH;
    lastR = radius;
  }
  // the fairing with the payload
  const fh = 3 + Math.cbrt(design.payloadT) * 2.2;
  const fr = Math.min(lastR, 1 + Math.cbrt(design.payloadT) * 0.9);
  const fairing = new THREE.Mesh(new THREE.ConeGeometry(fr, fh, 32), white);
  fairing.position.y = y + fh / 2;
  group.add(fairing);
  group.userData = { stages, height: y + fh, fairing };
  return group;
}

// smoke: a fixed pool of puffs, reused
function smokePool(scene) {
  const puffs = [];
  const geo = new THREE.SphereGeometry(1, 10, 8);
  for (let i = 0; i < 160; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: "#e9e7e2", transparent: true, opacity: 0, depthWrite: false }));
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
        p.m.scale.setScalar(p.size * (1 + p.age * 1.5));
        p.m.material.opacity = Math.max(0, 0.55 * (1 - p.age / 6));
      }
    },
    clear() {
      for (const p of puffs) p.age = 99;
    },
  };
}

// ---------------------------------------------------------------- open the island
export function openIsland(lang, store, onClose = null) {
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
  note.textContent = `${tx.drag} ${tx.model}`;
  view.append(fade, bar);
  root.append(view, panel);
  document.body.append(root);

  // the renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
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
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1000, 64, 48), new THREE.MeshLambertMaterial({ map: load("textures/earth_day.jpg") }));
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(1006, 64, 48), new THREE.MeshLambertMaterial({ alphaMap: new THREE.TextureLoader().load("textures/earth_clouds.jpg"), color: "#ffffff", transparent: true, depthWrite: false }));
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(1040, 64, 48),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0); gl_FragColor = vec4(0.35,0.6,1.0,1.0) * f * 1.4; }`,
    })
  );
  space.add(earth, clouds, glow);
  earth.rotation.y = clouds.rotation.y = -Math.PI * 0.05; // an ocean faces the camera on its way down
  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  for (let i = 0; i < 2500; i++) {
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(30000);
    starPos.push(v.x, v.y, v.z);
  }
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: "#ffffff", size: 1.5, sizeAttenuation: false }));
  space.add(stars);

  // the island world
  const world = new THREE.Group();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(40000, 32, 16), skyMaterial());
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000, 1, 1), oceanMaterial());
  ocean.rotation.x = -Math.PI / 2;
  const island = islandMesh();
  const { group: site, tower, steel } = padAndTower();
  const town = buildings(tx);
  world.add(sky, ocean, island, palms(), site, town.group);
  const sun = new THREE.DirectionalLight("#fff4e0", 2.2);
  sun.position.set(500, 600, -600);
  const ambient = new THREE.HemisphereLight("#cfe6ff", "#3a5a3a", 1.1);
  scene.add(sun, ambient);
  const smoke = smokePool(world);

  let rocket = null;
  const placeRocket = (design) => {
    if (rocket) world.remove(rocket);
    rocket = rocketModel(design);
    rocket.position.y = PAD_H + 3;
    world.add(rocket);
    buildTower(tower, steel, rocket.userData.height * 0.85);
  };

  // the flight
  let flight = null; // { t, analysis, lifts, dropped: [], fallers: [] }
  const reset = () => {
    flight = null;
    smoke.clear();
    sky.material.uniforms.uDark.value = ocean.material.uniforms.uDark.value = 0;
    if (lastDesign) placeRocket(lastDesign);
    controls.target.set(0, 25, 0);
  };
  let lastDesign = null;

  // the camera: first the way down from space, then turning around the pad
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 30;
  controls.maxDistance = 1800;
  controls.target.set(0, 25, 0);
  controls.enabled = false;
  const intro = { t: 0, done: false };
  const finishIntro = () => {
    intro.done = true;
    scene.remove(space);
    scene.add(world);
    scene.background = null;
    camera.position.set(120, 80, 150);
    controls.target.set(0, 25, 0);
    controls.enabled = true;
    fade.style.opacity = "0";
    skip.hidden = true;
  };
  scene.add(space);
  scene.background = new THREE.Color("#000");
  skip.addEventListener("click", finishIntro);
  // someone who asked the system for less motion skips the way down
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) finishIntro();

  const camFrom = new THREE.Vector3(0, 300, 4200);
  const onEarth = new THREE.Vector3(0, 0.25, 1).normalize().multiplyScalar(1000);
  const clock = new THREE.Clock();
  let running = true;
  const frame = () => {
    if (!running) return;
    const dt = Math.min(0.05, clock.getDelta());
    const now = clock.elapsedTime;
    if (!intro.done) {
      intro.t += dt;
      const k = Math.min(1, intro.t / 5);
      const e = k * k * (3 - 2 * k);
      // towards the point on the Earth, ever closer
      camera.position.lerpVectors(camFrom, onEarth.clone().multiplyScalar(1.02), e);
      camera.lookAt(onEarth);
      clouds.rotation.y += dt * 0.01;
      fade.style.opacity = String(Math.max(0, (intro.t - 4.2) / 0.8));
      if (intro.t >= 5) {
        finishIntro();
        // and down from high above to the island
        intro.down = 0;
      }
    } else if (intro.down !== undefined && intro.down < 1) {
      intro.down = Math.min(1, intro.down + dt / 3.5);
      const e = 1 - (1 - intro.down) ** 3;
      camera.position.set(120 + (1 - e) * 200, 80 + (1 - e) * 2400, 150 + (1 - e) * 300);
      controls.target.set(0, 25, 0);
      fade.style.opacity = String(Math.max(0, 1 - intro.down * 3));
      controls.enabled = intro.down >= 1;
    }
    ocean.material.uniforms.uTime.value = now;
    for (const b of Object.values(town.byId)) {
      b.glow = Math.max(0, b.glow - dt / 2.5);
      const s = 1 + b.glow * 0.35 * (0.6 + 0.4 * Math.sin(now * 10));
      b.label.scale.set(0.2 * s, 0.044 * s, 1);
      b.label.material.color.setRGB(1 - b.glow * 0.5, 1, 1 - b.glow * 0.3);
    }
    ocean.material.uniforms.uCam.value.copy(camera.position);

    if (flight && rocket) {
      flight.t += dt;
      const a = flight.analysis;
      const stagesData = rocket.userData.stages;
      if (!flight.lifts) {
        // the engines burn, the rocket shakes on the pad
        rocket.position.x = (Math.random() - 0.5) * 0.4;
        stagesData[0].userData.flame.visible = flight.t < 5;
        stagesData[0].userData.flame.scale.setScalar(0.7 + Math.random() * 0.3);
        if (flight.t < 5 && Math.random() < 0.8) smoke.emit(new THREE.Vector3((Math.random() - 0.5) * 20, PAD_H + 2, (Math.random() - 0.5) * 20), 3, 14);
      } else {
        const FLY = 14; // seconds of the shortened flight
        const share = Math.min(1, flight.t / FLY);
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
        sky.material.uniforms.uDark.value = ocean.material.uniforms.uDark.value = Math.min(1, share * share * Math.min(1, a.dv / ORBIT_MS));
        // the camera follows the rocket
        const target = new THREE.Vector3(0, y + rocket.userData.height * 0.5, 0);
        const shift = target.clone().sub(controls.target);
        controls.target.add(shift);
        camera.position.add(shift);
      }
    }
    smoke.step(dt);
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  };

  // the panel: the workshop, without its flat picture
  const hooks = {
    flat: false,
    change(design) {
      // the building of the part that changed lights up
      for (const id of changedParts(lastDesign, design)) town.byId[id].glow = 1;
      fillBuildings(town.byId, design, town.metal);
      lastDesign = structuredClone(design);
      if (!flight) placeRocket(lastDesign);
    },
    launch(analysis) {
      if (!intro.done) finishIntro();
      if (lastDesign) placeRocket(lastDesign);
      flight = { t: 0, analysis, lifts: analysis.lifts, fallers: [] };
    },
    reset,
  };
  panel.append(rocketWidget(lang, store, hooks), note);

  const shut = () => {
    running = false;
    ro.disconnect();
    controls.dispose();
    renderer.dispose();
    for (const g of [space, world]) g.traverse((o) => {
      o.geometry?.dispose?.();
      const m = o.material;
      if (m) for (const x of Array.isArray(m) ? m : [m]) (x.map?.dispose?.(), x.alphaMap?.dispose?.(), x.dispose?.());
    });
    root.remove();
    document.removeEventListener("keydown", onKey);
    onClose?.();
  };
  const onKey = (e) => {
    if (e.key === "Escape") shut();
  };
  document.addEventListener("keydown", onKey);
  close.addEventListener("click", shut);
  resize();
  requestAnimationFrame(frame);
  close.focus();
  return { close: shut };
}
