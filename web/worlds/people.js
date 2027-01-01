// People made of flowing shapes: every body is a set of soft volumes (muscles under cloth) that melt into each other, turned into one skin.
// 1 unit = 1 m, feet at 0, facing -z unless said otherwise. Folds, weave and seams of the cloth are reckoned on the graphics chip.
import * as THREE from "three";
import { V, materials, parts } from "./kit.js";
import { FILM, filmNoise } from "./sunfire.js";

// ---- a skin over soft volumes. groups: [{ colour, fold, k, parts: [[ax, ay, az, bx, by, bz, ra, rb, flat], ...] }]: tapered rods from a to b; `flat`
// squeezes one along z. Between the volumes of one group the edge is rounded over k metres; groups only touch.
export function skinOf(groups, step = 0.016) {
  const low = [9, 9, 9], high = [-9, -9, -9];
  for (const g of groups) for (const p of g.parts) for (let i = 0; i < 3; i++) {
    const r = Math.max(p[6], p[7]) + 0.05;
    low[i] = Math.min(low[i], p[i] - r, p[i + 3] - r), high[i] = Math.max(high[i], p[i] + r, p[i + 3] + r);
  }
  const n = low.map((v, i) => Math.ceil((high[i] - v) / step) + 2), [nx, ny, nz] = n;
  let who = 0;
  const rod = (p, x, y, z) => {
    const f = p[8] ?? 1, vx = p[3] - p[0], vy = p[4] - p[1], vz = (p[5] - p[2]) / f, wx = x - p[0], wy = y - p[1], wz = (z - p[2]) / f;
    const long = vx * vx + vy * vy + vz * vz, t = long > 1e-9 ? Math.min(1, Math.max(0, (wx * vx + wy * vy + wz * vz) / long)) : 0;
    const dx = wx - vx * t, dy = wy - vy * t, dz = wz - vz * t;
    let r = p[6] + (p[7] - p[6]) * t;
    if (p[9]) r *= 1 + 0.045 * Math.sin(t * p[9]); // (rings of folds round a stuffed sleeve)
    return (Math.sqrt(dx * dx + dy * dy + dz * dz) - r) * Math.min(1, f);
  };
  // (each rod with the ball that holds it: what is far away need not be reckoned)
  const balls = groups.map((g) => g.parts.map((p) => [(p[0] + p[3]) / 2, (p[1] + p[4]) / 2, (p[2] + p[5]) / 2, Math.hypot(p[0] - p[3], p[1] - p[4], p[2] - p[5]) / 2 + Math.max(p[6], p[7]) * 1.05, Math.min(1, p[8] ?? 1)]));
  const at = (x, y, z) => {
    let best = 9;
    for (let g = 0; g < groups.length; g++) {
      const { parts: list, k = 0.03, hem = null } = groups[g];
      let d = 9;
      for (let i = 0; i < list.length; i++) {
        const p = list[i], b = balls[g][i], bx = x - b[0], by = y - b[1], bz = z - b[2], least = (Math.sqrt(bx * bx + by * by + bz * bz) - b[3]) * b[4];
        if (least > d + k || (least > best + k && least > 0.0)) continue;
        const e = rod(p, x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k;
        d = Math.min(d, e) - h * h * k * 0.25;
      }
      if (hem !== null) d = Math.max(d, hem + Math.sin(Math.atan2(z, x) * 7) * 0.006 - y); // (cloth ends in a hem, not in a ball)
      if (d < best) (best = d), (who = g);
    }
    return best;
  };
  // far from the skin a rough look is enough
  const field = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => i + nx * (j + ny * k), B = 4;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const d = at(low[0] + (i + 1.5) * step, low[1] + (j + 1.5) * step, low[2] + (k + 1.5) * step), near = Math.abs(d) < step * B * 1.9;
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++)
      field[id(a, b, c)] = near ? at(low[0] + a * step, low[1] + b * step, low[2] + c * step) : d;
  }
  // one point in every cell the skin runs through
  const cell = new Int32Array(nx * ny * nz).fill(-1), pos = [], tint = [], fold = [], nor = [], index = [], c = new THREE.Color();
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, m = 0, inside = 0;
    const v = [];
    for (let q = 0; q < 8; q++) (v[q] = field[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]), (inside += v[q] < 0 ? 1 : 0);
    if (inside === 0 || inside === 8) continue;
    for (let q = 0; q < 8; q++) for (const w of [1, 2, 4]) if (!(q & w)) {
      const a = v[q], b = v[q | w];
      if (a < 0 === b < 0) continue;
      const t = a / (a - b);
      sx += (q & 1) + (w === 1 ? t : 0), sy += ((q >> 1) & 1) + (w === 2 ? t : 0), sz += (q >> 2) + (w === 4 ? t : 0), m++;
    }
    let x = low[0] + (i + sx / m) * step, y = low[1] + (j + sy / m) * step, z = low[2] + (k + sz / m) * step;
    const e = 0.004, d = at(x, y, z), g = groups[who], gx = at(x + e, y, z) - at(x - e, y, z), gy = at(x, y + e, z) - at(x, y - e, z), gz = at(x, y, z + e) - at(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1;
    x -= (gx / l) * d, y -= (gy / l) * d, z -= (gz / l) * d;
    cell[id(i, j, k)] = pos.length / 3;
    pos.push(x, y, z), nor.push(gx / l, gy / l, gz / l), fold.push(g.fold ?? 0);
    c.set(typeof g.colour === "function" ? g.colour(x, y, z) : g.colour).toArray(tint, tint.length);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = field[id(i, j, k)] < 0;
    const quad = (b, p, q, r, s) => {
      if (a === b || p < 0 || q < 0 || r < 0 || s < 0) return;
      a ? index.push(p, q, r, p, r, s) : index.push(p, r, q, p, s, r);
    };
    quad(field[id(i + 1, j, k)] < 0, cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)]);
    quad(field[id(i, j + 1, k)] < 0, cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)]);
    quad(field[id(i, j, k + 1)] < 0, cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)]);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  shape.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  shape.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
  shape.setAttribute("aFold", new THREE.Float32BufferAttribute(fold, 1));
  shape.setIndex(index);
  return shape;
}

// cloth: folds that hang and pull, a fine weave; skin and shoes stay smooth (aFold 0)
export function clothSkin({ roughness = 0.88, deep = 1, weave = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: filmNoise() };
    s.vertexShader = "attribute float aFold; varying float vFold; varying vec3 vAt; varying mat3 vTurn;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vAt = position; vFold = aFold; vTurn = normalMatrix;");
    s.fragmentShader = `varying float vFold; varying vec3 vAt; varying mat3 vTurn; ${FILM}
      float folds(vec3 p) { vec3 w = vec3(noise(p * 5.0), noise(p * 5.0 + 9.0), noise(p * 5.0 + 17.0)) - 0.5; vec3 q = p * vec3(12.0, 4.6, 12.0) + w * 3.2; float a = ridge(q), b = ridge(q * 2.3 + 5.0); return a * a * 0.6 * (0.3 + 1.1 * noise(p * 4.0 + 31.0)) + b * b * 0.16; }
      ` + s.fragmentShader
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        if (vFold > 0.01) {
          float e = 0.006, f = folds(vAt); vec3 g = vec3(folds(vAt + vec3(e, 0.0, 0.0)), folds(vAt + vec3(0.0, e, 0.0)), folds(vAt + vec3(0.0, 0.0, e))) - f;
          normal = normalize(normal - (vTurn * g) * ${(3.4 * deep).toFixed(2)} * vFold);
        }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        diffuseColor.rgb *= mix(1.0, 0.76 + 0.5 * folds(vAt) + 0.22 * noise(vAt * 330.0) * ${weave.toFixed(1)}, min(vFold, 1.0));`);
  };
  return m;
}
const clothed = (shape, material) => {
  const mesh = new THREE.Mesh(shape, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};

let cloth_ = null; // (one material for all of them)
// ---- a person seen from behind. pose: stand | shade (a hand over the eyes) | camera | point (at the sky) | hold (hands folded) | up (head laid back)
export function person({ coat = 0x3a4458, legs = 0x2a2420, skin = 0xa87858, hair = 0x2a1c14, hat = null, skirt = false, shirt = false, tall = 1, pose = "stand", back = 0, step = 0.016, seed = 1, long = false, child = false, winter = null, cloth = null } = {}) {
  const r = (k) => { const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x) - 0.5; };
  const shift = r(1) * 0.05, w = child ? 0.86 : 1, H = child ? 1.12 : 1; // the weight rests on one leg; a child has a big head and narrow shoulders
  const foot = [-0.105 - Math.abs(r(2)) * 0.05, 0.115 + Math.abs(r(3)) * 0.05], hip = [-0.085 + shift, 0.085 + shift], kneeZ = [r(4) * 0.05 - 0.015, r(5) * 0.05 - 0.015];
  const thigh = [], shoes = [];
  for (const s of [0, 1]) {
    thigh.push([hip[s], 0.9, 0, (hip[s] + foot[s]) / 2, 0.5, kneeZ[s], 0.092, 0.066], [(hip[s] + foot[s]) / 2, 0.5, kneeZ[s], foot[s], 0.12, 0.02, 0.066, 0.058]);
    shoes.push([foot[s], 0.05, 0.04, foot[s] * 1.18, 0.034, -0.105, 0.045, 0.036]);
  }
  const lower = { colour: legs, fold: 0.9, k: 0.05, hem: skirt ? (long ? 0.05 : 0.34) : 0.055, parts: skirt ? [[shift, 0.98, 0, shift, 0.9, 0, 0.12, 0.15, 0.8], [shift, 0.86, 0, 0, 0.24, 0.02, 0.165, long ? 0.3 : 0.24, 0.9], ...(long ? [[0, 0.24, 0.02, 0, 0.0, 0.02, 0.3, 0.33, 0.9]] : [])] : [[-0.05 + shift, 0.95, 0.01, 0.05 + shift, 0.95, 0.01, 0.118, 0.118, 0.95], ...thigh] };
  const calves = skirt && !long ? [{ colour: skin, k: 0.02, parts: [0, 1].map((s) => [foot[s] * 0.8, 0.45, 0, foot[s] * 0.8, 0.09, 0.02, 0.05, 0.036]) }] : [];
  const lean = shift * -0.6;
  const upper = [
    [lean - 0.05, 1.3, 0.005, lean + 0.05, 1.3, 0.005, 0.135 * w, 0.135 * w, 0.82], [lean - 0.052, 1.3, 0, shift - 0.05, 1.0, 0, 0.128 * w, skirt ? 0.106 : 0.118, 0.86], [lean + 0.052, 1.3, 0, shift + 0.05, 1.0, 0, 0.128 * w, skirt ? 0.106 : 0.118, 0.86],
    [lean - 0.145 * w, 1.42, 0, lean + 0.145 * w, 1.42, 0, 0.062, 0.062], [lean, 1.42, 0.02, lean, 1.49, 0.01, 0.085, 0.06],
    ...(shirt || skirt ? [] : [[shift - 0.055, 1.0, 0, shift - 0.075, 0.72, 0.005, 0.12, 0.138, 0.95], [shift + 0.055, 1.0, 0, shift + 0.075, 0.72, 0.005, 0.12, 0.138, 0.95]]),
  ];
  const arms = [], bare = [], palms = [];
  for (const s of [-1, 1]) {
    const top = [lean + s * 0.185 * w, 1.41, 0];
    let elbow = [s * (0.235 * w + Math.abs(r(6 + s)) * 0.03), 1.13, 0.05], hand = [s * 0.225, 0.88, -0.03 + r(8 + s) * 0.05];
    if (pose === "camera" || (pose === "shade" && s === 1)) (elbow = [s * 0.27, 1.24, -0.16]), (hand = pose === "camera" ? [s * 0.075, 1.56, -0.19] : [0.1, 1.7, -0.13]);
    if (pose === "point" && s === 1) (elbow = [0.33, 1.56, -0.12]), (hand = [0.42, 1.8, -0.25]);
    if (pose === "hold") (elbow = [s * 0.25, 1.14, -0.05]), (hand = [s * 0.05, 1.06, -0.2]);
    if (pose === "cheer") (elbow = [s * 0.31, 1.6, -0.05]), (hand = [s * 0.37, 1.87, -0.1]); // (both arms up)
    if (pose === "duck") (elbow = [s * 0.29, 1.46, -0.2]), (hand = [s * 0.09, 1.73, -0.07]); // (the arms over the head)
    const wrist = V(...elbow).lerp(V(...hand), 0.93).toArray(), tip = V(...hand).sub(V(...elbow)).normalize().multiplyScalar(0.09).add(V(...hand)).toArray();
    arms.push([...top, ...elbow, 0.056, 0.045]);
    (shirt ? bare : arms).push([...elbow, ...wrist, shirt ? 0.036 : 0.045, shirt ? 0.026 : 0.037]);
    palms.push([...wrist, ...hand, 0.025, 0.032], [...hand, ...tip, 0.03, 0.018]);
  }
  const hy = 1.62, tilt = back * 0.05, head = [[lean, 1.46, 0.01, lean, 1.56, 0, 0.05, 0.05], [lean, hy - 0.045, -0.035 + tilt * 0.5, lean, hy + 0.035, -0.005 + tilt, 0.068 * H, 0.083 * H], [lean - 0.08 * H, hy - 0.01, tilt * 0.6, lean + 0.08 * H, hy - 0.01, tilt * 0.6, 0.012, 0.012]];
  const mane = [[lean, hy + 0.005, 0.03 + tilt, lean, hy + 0.05, 0.0 + tilt, 0.079 * H, 0.081 * H], [lean, hy - 0.06, 0.045, lean, hy, 0.035 + tilt, 0.05, 0.075]];
  if (skirt) mane.push([lean, hy - 0.02, 0.05, lean, long ? hy : hy - 0.13, long ? 0.09 : 0.055, 0.07, long ? 0.05 : 0.062]);
  const groups = [lower, ...calves, { colour: coat, fold: 1, k: 0.055, hem: shirt || skirt ? 0.93 : 0.76, parts: upper }, { colour: coat, fold: 1, k: 0.03, parts: arms }, { colour: skin, k: 0.025, parts: [...head, ...bare, ...palms] }, { colour: hair, fold: 0.5, k: 0.03, parts: mane }, { colour: 0x1c1612, k: 0.02, parts: shoes }];
  if (hat !== null) groups.push({ colour: hat, fold: 0.15, k: 0.012, parts: [[lean, hy + 0.075, 0.005 + tilt, lean, hy + 0.15, 0.01 + tilt, 0.098, 0.082]] });
  if (pose === "camera") groups.push({ colour: 0x15161a, k: 0.006, parts: [[-0.055, 1.6, -0.17, 0.055, 1.6, -0.17, 0.034, 0.034], [0, 1.6, -0.19, 0, 1.6, -0.29, 0.03, 0.034]] });
  // winter things: everything is padded, a long coat, a cap of fur with ear flaps or a knitted one, a scarf, thick mittens and boots
  if (winter) {
    const padded = (list, by) => { for (const p of list) (p[6] *= by), (p[7] *= by); };
    padded(upper, 1.16), padded(arms, 1.3), padded(palms, 1.25), padded(thigh, 1.12);
    for (const s2 of [-1, 1]) upper.push([lean + s2 * 0.06, 0.98, 0, shift + s2 * 0.085, winter.hem ?? 0.6, 0.005, 0.135 * w, 0.15 * w, 0.9]);
    groups.find((q) => q.parts === upper).hem = (winter.hem ?? 0.6) - 0.02;
    const top = winter.fur
      ? [[lean, hy + 0.065, 0.008, lean, hy + 0.14, 0.005, 0.108 * H, 0.09 * H], [lean - 0.092, hy + 0.05, 0.02, lean - 0.098, hy - 0.05, 0.008, 0.042, 0.032], [lean + 0.092, hy + 0.05, 0.02, lean + 0.098, hy - 0.05, 0.008, 0.042, 0.032]]
      : [[lean, hy + 0.055, 0.012, lean, hy + 0.11, 0.012, 0.092 * H, 0.072 * H], [lean, hy + 0.2, 0.015, lean, hy + 0.205, 0.015, 0.034, 0.034]];
    groups.push({ colour: winter.cap, fold: winter.fur ? 0.5 : 0.25, k: 0.012, parts: top });
    groups.push({ colour: winter.scarf, fold: 0.6, k: 0.015, parts: [[lean - 0.028, 1.485, -0.008, lean + 0.028, 1.485, -0.008, 0.083, 0.083], [lean - 0.04, 1.45, -0.11, lean - 0.055, 1.22, -0.165, 0.033, 0.027, 0.5]] });
    groups.push({ colour: 0x17120f, fold: 0.2, k: 0.012, parts: [0, 1].flatMap((i) => [[foot[i], 0.3, 0.015, foot[i], 0.08, 0.02, 0.07, 0.066], [foot[i], 0.06, 0.04, foot[i] * 1.18, 0.045, -0.115, 0.06, 0.05]]) });
    groups.push({ colour: winter.mitten, fold: 0.3, k: 0.02, parts: palms.map((p) => p.map((v, i) => (i > 5 ? v * 1.12 : v))) });
  }
  // ducking: the knees give, the back goes down and forward
  if (pose === "duck") {
    const bend = (y, z) => (y >= 0.86 ? [y - 0.3, z + 0.11 - (y - 0.86) * 0.52] : y > 0.14 ? [y - 0.3 * ((y - 0.14) / 0.72) ** 2, z - 0.24 * Math.sin((Math.PI * (y - 0.14)) / 0.9)] : [y, z]);
    for (const q of groups) {
      q.parts = q.parts.map((p) => {
        const n = p.slice();
        [n[1], n[2]] = bend(p[1], p[2]), ([n[4], n[5]] = bend(p[4], p[5]));
        return n;
      });
      if (q.hem > 0.3) q.hem -= 0.12;
    }
  }
  // sitting: the hips come down to the seat, the thighs lie forward, the shins stand before it
  if (pose === "sit") {
    const bend = (y, z) => (y >= 0.86 ? [y - 0.42, z] : [Math.min(y, 0.5), z - 0.44]);
    for (const q of groups) {
      q.parts = q.parts.map((p) => {
        const n = p.slice();
        [n[1], n[2]] = bend(p[1], p[2]), ([n[4], n[5]] = bend(p[4], p[5]));
        return n;
      });
      if (q.hem > 0.3) q.hem = Math.min(q.hem - 0.42, 0.44);
    }
  }
  const g = new THREE.Group();
  g.add(clothed(skinOf(groups, step), cloth ?? (cloth_ ??= clothSkin())));
  if (hat !== null) {
    const brim = new THREE.Mesh(new THREE.LatheGeometry([[0.085, 0.012], [0.12, 0.004], [0.165, -0.002], [0.19, 0.008], [0.192, 0.014], [0.165, 0.005], [0.12, 0.012], [0.085, 0.022]].map(([x, y]) => new THREE.Vector2(x, y)), 48), new THREE.MeshStandardMaterial({ color: hat, roughness: 0.9, side: THREE.DoubleSide }));
    brim.position.set(lean, hy + 0.066 - (pose === "sit" ? 0.42 : 0), tilt), brim.scale.set(0.92, 1, 1.05), brim.castShadow = true, g.add(brim);
  }
  g.scale.setScalar(tall);
  return g;
}

// ---- a person in a space suit, facing +z like the old one: where elbows, hands, knees and feet are (left first)
export function astronaut({ elbows = [[-0.42, 1.25, 0.1], [0.42, 1.25, 0.1]], hands = [[-0.3, 1.05, 0.36], [0.3, 1.05, 0.36]], knees = [[-0.16, 0.55, 0.14], [0.16, 0.55, 0.14]], feet = [[-0.17, 0.1, 0], [0.17, 0.1, 0]], stripe = 0xa81e16, colour = 0xe2e0da, pack = true, step = 0.017, boot = 0xc9c8c4, crease: creased = 1 } = {}) {
  const g = new THREE.Group(), m = materials(), p = parts(g), dir = (a, b, l) => V(...b).sub(V(...a)).normalize().multiplyScalar(l).add(V(...b)).toArray();
  const cloth = [[-0.09, 1.36, 0, 0.09, 1.36, 0, 0.175, 0.175, 0.95], [-0.06, 1.1, 0.01, 0.06, 1.1, 0.01, 0.16, 0.16, 0.95], [-0.07, 0.95, 0, 0.07, 0.95, 0, 0.15, 0.15]], gloves = [], boots = [], bands = [], cuffs = [];
  for (const k of [0, 1]) {
    const s = k ? 1 : -1, top = [s * 0.235, 1.45, 0], hip = [s * 0.12, 0.92, 0], E = elbows[k], H = hands[k], K = knees[k], F = feet[k];
    cloth.push([s * 0.17, 1.44, 0, ...top, 0.12, 0.115], [...top, ...E, 0.108, 0.088, 1, 26], [...E, ...H, 0.088, 0.066, 1, 24]);
    cloth.push([...hip, ...K, 0.135, 0.103, 1, 26], [...K, ...F, 0.104, 0.084, 1, 26]);
    // the red band on the legs, metal rings at the wrists
    const t0 = V(...hip).lerp(V(...K), 0.5), t1 = V(...hip).lerp(V(...K), 0.6);
    bands.push([...t0.toArray(), ...t1.toArray(), 0.126, 0.124]);
    const c0 = V(...E).lerp(V(...H), 0.9), c1 = V(...E).lerp(V(...H), 0.98);
    cuffs.push([...c0.toArray(), ...c1.toArray(), 0.072, 0.072]);
    // the glove: palm, thumb and four half closed fingers
    const palm = dir(E, H, 0.07), way = V(...palm).sub(V(...H)).normalize(), side = V(0, 1, 0).cross(way).normalize(), down = way.clone().cross(side).normalize();
    gloves.push([...H, ...palm, 0.05, 0.047]);
    for (let i = 0; i < 4; i++) {
      const a = V(...palm).addScaledVector(side, (i - 1.5) * 0.027).addScaledVector(way, 0.015), b = a.clone().addScaledVector(way, 0.05).addScaledVector(down, 0.012), c = b.clone().addScaledVector(way, 0.016).addScaledVector(down, 0.045);
      gloves.push([...a.toArray(), ...b.toArray(), 0.0175, 0.016], [...b.toArray(), ...c.toArray(), 0.016, 0.0145]);
    }
    const t = V(...H).lerp(V(...palm), 0.5).addScaledVector(side, -s * 0.045), u = t.clone().addScaledVector(way, 0.06).addScaledVector(down, 0.03).addScaledVector(side, -s * 0.012);
    gloves.push([...t.toArray(), ...u.toArray(), 0.02, 0.016]);
    boots.push([F[0], F[1] + 0.06, F[2], F[0], F[1], F[2], 0.088, 0.085], [F[0], F[1] - 0.02, F[2] - 0.03, F[0], F[1] - 0.03, F[2] + 0.15, 0.062, 0.058]);
  }
  const dusty = (c) => (x, y, z) => new THREE.Color(c).multiplyScalar(0.93 + 0.07 * Math.sin(x * 31 + y * 17) * Math.sin(z * 23 + y * 11));
  const body = skinOf([
    { colour: dusty(colour), fold: 1.15 * creased, k: 0.05, parts: cloth }, { colour: stripe, fold: 0.8, k: 0.02, parts: bands }, { colour: 0x8e939b, k: 0.01, parts: cuffs },
    { colour: dusty(0xb9bcc2), fold: 0.45, k: 0.014, parts: gloves }, { colour: dusty(boot), fold: 0.6 * creased, k: 0.03, parts: boots },
    // the shell of the helmet round the glass
    { colour: colour, k: 0.03, parts: [[0, 1.75, -0.035, 0, 1.78, -0.03, 0.163, 0.158]] }, { colour: 0x9aa0a8, k: 0.01, parts: Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * 6.2832, b = ((i + 1) / 20) * 6.2832, r = 0.142; return [Math.cos(a) * r, 1.595, Math.sin(a) * r, Math.cos(b) * r, 1.595, Math.sin(b) * r, 0.02, 0.02]; }) },
  ], step);
  g.add(clothed(body, clothSkin({ roughness: 0.82, deep: 1.25, weave: 0.6 })));
  const visor = new THREE.MeshStandardMaterial({ color: 0xc9922c, roughness: 0.06, metalness: 1, envMapIntensity: 1.6 });
  const glass = p.add(new THREE.SphereGeometry(0.166, 40, 30, 0, Math.PI, 0.62, 1.55), visor, [0, 1.755, 0.0]);
  glass.scale.set(1, 1.04, 1.06);
  p.add(new THREE.TorusGeometry(0.158, 0.012, 10, 48), m.white, [0, 1.76, 0.012]);
  if (!pack) return g;
  // the box on the back: rounded, with covers, straps and hoses; the box in front with its switches
  const white = new THREE.MeshStandardMaterial({ color: 0xdcdad4, roughness: 0.75 }), grey = new THREE.MeshStandardMaterial({ color: 0x8b9097, roughness: 0.6, metalness: 0.3 }), red = new THREE.MeshStandardMaterial({ color: stripe, roughness: 0.75 }), black = new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: 0.5 });
  const round = (w, h, d, r, mat, at, turn) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2), s.absarc(-a, b, r, Math.PI / 2, Math.PI), s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5), s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); return p.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: r * 0.35, bevelThickness: r * 0.35, bevelSegments: 4, curveSegments: 8 }).translate(0, 0, -d / 2), mat, at, turn); };
  round(0.54, 0.76, 0.2, 0.07, white, [0, 1.3, -0.3]);
  round(0.44, 0.13, 0.17, 0.05, white, [0, 1.75, -0.29]);
  round(0.4, 0.3, 0.02, 0.03, new THREE.MeshStandardMaterial({ color: 0xcfcdc6, roughness: 0.8 }), [0, 1.42, -0.425]);
  round(0.17, 0.2, 0.02, 0.02, grey, [-0.12, 1.1, -0.425]), round(0.19, 0.2, 0.02, 0.02, new THREE.MeshStandardMaterial({ color: 0xd4d2cb, roughness: 0.8 }), [0.11, 1.1, -0.425]);
  p.box(0.36, 0.028, 0.012, red, [0, 1.6, -0.437]);
  for (const x of [-0.17, 0.17]) for (const y of [1.3, 1.54]) p.cyl(0.008, 0.008, 0.012, grey, [x, y, -0.445], [Math.PI / 2, 0, 0], 10);
  for (const s of [-1, 1]) p.box(0.035, 0.74, 0.012, grey, [s * 0.235, 1.3, -0.41]);
  round(0.3, 0.2, 0.07, 0.025, white, [0, 1.3, 0.2]);
  for (const x of [-0.09, -0.03, 0.03, 0.09]) p.cyl(0.013, 0.013, 0.03, x > 0 ? red : grey, [x, 1.36, 0.255], [Math.PI / 2, 0, 0], 14);
  p.box(0.12, 0.045, 0.012, black, [-0.05, 1.28, 0.245]);
  const hose = (a, b, c) => p.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(...a), V(...b), V(...c)]), 24, 0.015, 8), grey, [0, 0, 0]);
  for (const s of [-1, 1]) hose([s * 0.24, 1.1, -0.26], [s * 0.29, 1.16, 0.0], [s * 0.13, 1.25, 0.2]);
  // lamps and a camera beside the helmet
  for (const s of [-1, 1]) round(0.05, 0.075, 0.1, 0.012, white, [s * 0.185, 1.84, 0.01]), p.cyl(0.018, 0.018, 0.012, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe8f0ff, emissiveIntensity: 1.5 }), [s * 0.185, 1.845, 0.075], [Math.PI / 2, 0, 0], 16);
  // tools at the belt
  p.box(0.05, 0.16, 0.05, grey, [0.24, 0.95, 0.06], [0.2, 0, 0.1]), p.cyl(0.012, 0.012, 0.2, black, [-0.25, 0.92, 0.05], [0.3, 0, 0.1], 10);
  return g;
}
