// A flood in a canyon: a sheet of muddy water that knows the walls it runs between, and rocks that knock against
// each other, against the walls and out of the water. The heights are reckoned twice, once on the graphics card for
// the sheet and once here for the rocks, from the same table of noise: so every rock lies in the water that is drawn.
import * as THREE from "three";
import { V, rand, noise as lump, smooth } from "./kit.js";
import { billows, ease } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";

const WIDE = 96, Z0 = -1000, Z1 = 1080, FACE = 0.17, RUN = 13, FOOT = 24;
// How fast it runs. The front can only move on as fast as water comes after it: behind it the river is about 42 m deep and
// makes 13 m/s, that is 546 m² each second for every metre of its width; the front, 30 m deep behind its crest, needs just as
// much for 18 m/s (65 km/h). Dry ground lets a flood of 50 m run at most 2 √(g h) = 27 m/s on Mars, so this is well below.
export const SPEED = 18, SET_OUT = 6, SOURCE = -560;
export const frontOf = (t) => SOURCE + Math.max(0, t - SET_OUT) * SPEED;

// The waves behind the front. Each runs over the water at the speed its length gives it under the pull of Mars, some with
// the stream and some against it, while the stream carries them all along. Where two meet they heave up, break, and sink.
const PULL = 3.71, SWELL = [[52, 0.35, 1, 0.19], [41, -0.3, -1, 0.2], [30, -0.75, 1, 0.19], [24, 0.6, -1, 0.21], [17, 0.15, -1, 0.21], [13.5, -0.95, 1, 0.17], [10, 0.9, -1, 0.17], [7.3, -0.4, -1, 0.15]].map(([long, turn, way, steep], i) => {
  const k = (2 * Math.PI) / long, dl = Math.sin(turn), dz = Math.cos(turn) * way;
  return { k, dl, dz, a: steep / k, s: Math.sqrt(PULL * k), at: i * 2.4 + 0.7, band: i < 4 ? 0 : 1, near: i < 4 ? 0 : 1 };
});
const SHARP = 0.74;

export function torrent({ scene, phone, height, open, mid, bed, sun, rock, stacks, onKnock }) {
  const random = rand(41), NL = 128, NZ = phone ? 700 : 1100, dl = (2 * WIDE) / (NL - 1), dz = (Z1 - Z0) / (NZ - 1);
  // ---- what the water runs into: height of the ground, where it is hit, what it drags on behind, the middle of the course
  const H = new Float32Array(NL * NZ), hit = new Float32Array(NL * NZ), trail = new Float32Array(NL * NZ), course = new Float32Array(NZ), left = new Float32Array(NZ), right = new Float32Array(NZ);
  for (let j = 0; j < NZ; j++) {
    const z = Z0 + j * dz, m = (course[j] = mid(z));
    for (let i = 0; i < NL; i++) H[j * NL + i] = height(m - WIDE + i * dl, z);
    // the walls at the height of the water, found from the outside
    let a = -84, b = 84;
    while (a < -16 && open(m + a, z) > bed + 27) a += 1.5;
    while (b > 16 && open(m + b, z) > bed + 27) b -= 1.5;
    left[j] = a, right[j] = b;
  }
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NL; i++) {
    const h = H[j * NL + i], up = H[(j + 1) * NL + i] - h, band = smooth(H[(j + 1) * NL + i], bed + 8, bed + 20) * (1 - smooth(h, -10, -4));
    hit[j * NL + i] = Math.min(1, Math.max(0, (up / dz) * 0.75 - 0.06)) * band;
  }
  for (let pass = 0; pass < 3; pass++) {
    const old = hit.slice();
    for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NL - 1; i++) { const k = j * NL + i; hit[k] = old[k] * 0.4 + (old[k - 1] + old[k + 1] + old[k - NL] + old[k + NL]) * 0.15; }
  }
  const lose = Math.exp(-dz / 34);
  for (let j = 1; j < NZ; j++) for (let i = 1; i < NL - 1; i++) {
    const k = j * NL + i, p = k - NL;
    trail[k] = Math.max(hit[k] * 1.5, (trail[p] * 0.62 + (trail[p - 1] + trail[p + 1]) * 0.19) * lose);
  }
  // ---- how the stream runs: it has to get past every rock, so it parts before it, races by on both sides and closes behind
  const psi = new Float32Array(NL * NZ), shut = new Uint8Array(NL * NZ), stream = new Float32Array(NL * NZ * 4);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NL; i++) {
    const k = j * NL + i, l = -WIDE + i * dl, z = Z0 + j * dz, share = (v) => Math.min(1, Math.max(0, (v - left[j]) / (right[j] - left[j])));
    psi[k] = share(l);
    if (j && j < NZ - 1 && i && i < NL - 1 && H[k] < bed + 30 && l > left[j] && l < right[j]) continue;
    shut[k] = 1;
    const own = stacks.find((s) => Math.hypot(l - s.l, z - s.z) < s.r * 1.9);
    if (own) psi[k] = (own.share ??= share(own.l));
  }
  const wl = 1 / dl ** 2, wz = 1 / dz ** 2, all = 0.5 / (wl + wz);
  for (let pass = 0; pass < 110; pass++) for (let j = 1; j < NZ - 1; j++) for (let i = 1, k = j * NL + 1; i < NL - 1; i++, k++)
    if (!shut[k]) psi[k] += 1.86 * (((psi[k - 1] + psi[k + 1]) * wl + (psi[k - NL] + psi[k + NL]) * wz) * all - psi[k]);
  for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NL - 1; i++) {
    const k = j * NL + i, l = -WIDE + i * dl, z = Z0 + j * dz, drag = 1 - 0.65 * Math.min(1, trail[k]), flux = 82 * RUN;
    const vz = shut[k] ? 0 : Math.min(RUN * 1.9, Math.max(-3, (flux * (psi[k + 1] - psi[k - 1])) / (2 * dl))) * drag, vl = shut[k] ? 0 : Math.min(RUN, Math.max(-RUN, (-flux * (psi[k + NL] - psi[k - NL])) / (2 * dz))) * drag;
    // where it is held up it stands higher, where it races it lies lower
    let burst = 0, pile = Math.max(-3.4, Math.min(0, (0.16 * (RUN * RUN - vz * vz - vl * vl)) / (2 * PULL)));
    for (const s of stacks) {
      const d = Math.hypot(l - s.l, (z - s.z) * 0.9) / s.r, lee = smooth(z - s.z, -s.r * 0.5, s.r);
      burst = Math.max(burst, 1 - smooth(d, 1.1, 2.6));
      pile += 2.6 * Math.exp(-(((d - 1) / 0.75) ** 2)) * (1 - lee) * smooth(s.r - Math.abs(l - s.l) * 0.8, 0, s.r) - 3 * lee * Math.exp(-(((l - s.l) / (s.r * 0.9)) ** 2)) * Math.exp(-Math.max(0, z - s.z) / (s.r * 2.2));
    }
    stream.set([vl, vz, pile, burst], k * 4);
  }
  for (let pass = 0; pass < 2; pass++) {
    const old = stream.slice();
    for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NL - 1; i++) for (let c = 0; c < 4; c++) { const k = (j * NL + i) * 4 + c; stream[k] = old[k] * 0.4 + (old[k - 4] + old[k + 4] + old[k - NL * 4] + old[k + NL * 4]) * 0.15; }
  }
  const runs = new THREE.DataTexture(Uint16Array.from(stream, THREE.DataUtils.toHalfFloat), NL, NZ, THREE.RGBAFormat, THREE.HalfFloatType);
  runs.minFilter = runs.magFilter = THREE.LinearFilter, runs.needsUpdate = true;
  const flows = [0, 1, 2, 3].map((c) => Float32Array.from({ length: NL * NZ }, (_, k) => stream[k * 4 + c]));
  const half = new Uint16Array(NL * NZ * 4), to = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NL; i++) { const k = j * NL + i; half.set([to(H[k]), to(hit[k]), to(Math.min(1, trail[k])), to(course[j])], k * 4); }
  const chart = new THREE.DataTexture(half, NL, NZ, THREE.RGBAFormat, THREE.HalfFloatType);
  chart.minFilter = chart.magFilter = THREE.LinearFilter, chart.needsUpdate = true;
  const look = (field, l, z) => {
    const x = Math.min(NL - 1.001, Math.max(0, (l + WIDE) / dl)), y = Math.min(NZ - 1.001, Math.max(0, (z - Z0) / dz)), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, k = j * NL + i;
    return (field[k] * (1 - a) + field[k + 1] * a) * (1 - b) + (field[k + NL] * (1 - a) + field[k + NL + 1] * a) * b;
  };
  const along = (row, z) => { const y = Math.min(NZ - 1.001, Math.max(0, (z - Z0) / dz)), j = Math.floor(y); return row[j] + (row[j + 1] - row[j]) * (y - j); };

  // ---- the same noise as on the graphics card
  const table = filmNoise().image.data;
  const dots = (x, y, c) => table[((y & 255) * 256 + (x & 255)) * 4 + c] / 255;
  const noise = (x, y, z) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), e = (f) => f * f * (3 - 2 * f), a = e(x - ix), b = e(y - iy), c = e(z - iz), X = ix + 37 * iz, Y = iy + 17 * iz;
    const read = (ch) => (dots(X, Y, ch) * (1 - a) + dots(X + 1, Y, ch) * a) * (1 - b) + (dots(X, Y + 1, ch) * (1 - a) + dots(X + 1, Y + 1, ch) * a) * b;
    return read(1) * (1 - c) + read(0) * c;
  };

  const COUNT = phone ? 14 : 22, uniforms = {
    uTime: { value: 0 }, uFront: { value: -900 }, uLevel: { value: 0 }, uDim: { value: 0 }, uSun: { value: sun }, uFog: { value: new THREE.Color(0xd2ae8c) }, uThick: { value: 0.00000064 },
    uNoise: { value: filmNoise() }, uChart: { value: chart }, uStream: { value: runs }, uRocks: { value: Array.from({ length: COUNT }, () => new THREE.Vector4(0, -9999, 1, 0)) },
  };
  const LIQUID = `${FILM}
    uniform float uTime, uFront, uLevel; uniform sampler2D uChart, uStream;
    vec2 spot(float l, float z) { return vec2((l + ${WIDE.toFixed(1)}) / ${(dl * NL).toFixed(4)} + ${(0.5 / NL).toFixed(6)}, (z - ${Z0.toFixed(1)}) / ${(dz * NZ).toFixed(4)} + ${(0.5 / NZ).toFixed(6)}); }
    vec4 stream(float l, float z) { return textureLod(uStream, spot(l, z), 0.0); }
    // d: how far a bit of water is carried from its place by the waves; back: how strongly it breaks, now or a moment ago
    void swell(float l, float z, float t, out vec3 d, out float back) {
      vec2 g = vec2(l, z - t * ${RUN.toFixed(1)}); d = vec3(0.0); vec3 j = vec3(0.0); float p, c, far = 1.0 - 0.75 * smoothstep(130.0, 380.0, abs(z));
      vec2 e = vec2(0.42 + 0.84 * noise(vec3(g * 0.017, t * 0.12)), (0.4 + 0.95 * noise(vec3(g * 0.031 + 7.0, t * 0.16))) * far);
      ${SWELL.map((w) => `p = dot(g, vec2(${(w.k * w.dl).toFixed(5)}, ${(w.k * w.dz).toFixed(5)})) - t * ${w.s.toFixed(5)} + ${w.at.toFixed(2)}; c = ${w.a.toFixed(4)} * e.${w.band ? "y" : "x"}; d += vec3(-sin(p) * ${(SHARP * w.dl).toFixed(4)}, cos(p), -sin(p) * ${(SHARP * w.dz).toFixed(4)}) * c; j += c * ${w.k.toFixed(4)} * cos(p + vec3(0.0, ${(w.s * 0.8).toFixed(4)}, ${(w.s * 1.7).toFixed(4)}));`).join("\n      ")}
      // over the boulders in the bed the water stands up in humps that stay where they are while it rushes through them
      float hump = noise(vec3(l * 0.075, z * 0.06, t * 0.1 + 4.0)); hump = smoothstep(0.62, 0.95, hump); d.y += hump * 2.6; d.y = d.y > 2.6 ? 2.6 + (d.y - 2.6) / (1.0 + (d.y - 2.6) * 0.45) : d.y;
      back = max(max(j.x, j.y - 0.07), j.z - 0.16) + hump * 0.35;
    }
    float depth(float u) { return ((1.0 - exp(-u * 0.55)) * 24.0 + 21.0 * exp(-pow((u - 22.0) / 15.0, 2.0)) + min(u * 0.022, 12.0) + uLevel) * 1.15; }
    vec4 chart(float l, float z) { return textureLod(uChart, spot(l, z), 0.0); }
    float puff(vec3 p) { float a = noise(p) * 2.0 - 1.0; return sqrt(a * a + 0.02) - 0.1; }`;
  const cols = phone ? 96 : 150, rows = phone ? 420 : 640, spots = [], index = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    spots.push((i / cols) * 2 - 1, j / rows, 0);
    if (i < cols && j < rows) { const k = j * (cols + 1) + i; index.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1); }
  }
  const sheet = new THREE.BufferGeometry();
  sheet.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3)), sheet.setIndex(index);
  const water = new THREE.Mesh(sheet, new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide,
    vertexShader: `uniform vec4 uRocks[${COUNT}]; varying vec3 vW, vN; varying vec4 vM, vF; varying vec2 vG; varying float vDry; float dry_; vec2 base_; ${LIQUID}
      // s runs from wall to wall, v from the foot of the front up over its crest and back along the river
      void surf(float s, float v, bool all, out vec3 p, out vec4 m, out vec4 f) {
        float l = s * ${WIDE.toFixed(1)}, front = uFront - l * l * 0.003 + (noise(vec3(l * 0.028, 1.5, uTime * 0.5)) - 0.5) * 10.0;
        float face = 1.0, q = min(v / ${FACE}, 1.0), w = max(v - ${FACE}, 0.0) / ${(1 - FACE).toFixed(3)};
        // the points lie closest together at the front and, once it has passed, below the one who looks
          float head = front - ${FOOT.toFixed(1)}, here = min(0.0, head), ahead = head - here, part = 0.4 * ahead / (ahead + 250.0), z = front - ${FOOT.toFixed(1)} * pow(q, 1.3);
        if (w > 0.0) { float t = w < part ? (part - w) / part : (w - part) / (1.0 - part); t = t * (0.06 + 0.94 * t); z = here + (w < part ? ahead * t : -(here + 1000.0) * t); }
        float u = front - z;
        vec4 b = chart(l, z); float x = b.a + l;
        float deep = depth(u);
        if (face > 0.5 && q < 1.0) deep = mix(-7.0, 51.9 + uLevel * 1.15, 1.0 - pow(1.0 - q, 1.7));
        vec3 d; float back; swell(l, z, uTime, d, back);
        // where a wall or a rock stands in the way the water climbs it
        float flat_ = ${(bed - 2).toFixed(1)} + deep, over = flat_ - b.r, calm = smoothstep(10.0, 44.0, u) * mix(smoothstep(-1.0, 15.0, over), 1.0, 1.0 - smoothstep(30.0, 60.0, u));
        vec4 run = stream(l, z); calm *= 1.0 - 0.62 * run.w; d *= calm; float wave = d.y;
        // a breaking back is not smooth: it tumbles
        wave += smoothstep(0.43, 0.86, back) * calm * (noise(vec3(l * 0.8, (z - uTime * ${(RUN * 1.15).toFixed(1)}) * 0.8, uTime * 1.7)) - 0.35) * 1.5;
        float climb = b.g * (5.0 * exp(-pow((u - 24.0) / 22.0, 2.0)) + 1.7 + 0.9 * sin(uTime * 1.4 + z * 0.3)) * smoothstep(0.0, 8.0, u);
        float y = flat_ + wave * (1.0 + b.b * 0.45) + climb + run.z * smoothstep(20.0, 60.0, u), ring = 0.0;
        if (all) for (int i = 0; i < ${COUNT}; i++) {
          vec4 r = uRocks[i]; vec2 o = vec2(x, z) - r.xy; o.y *= o.y < 0.0 ? 0.55 : 1.0; float k = length(o) / r.z;
          float e = exp(-pow((k - 1.0) / 0.42, 2.0)) * r.w * mix(1.0, smoothstep(24.0, 48.0, u), face); ring += e; y += e * r.z * 0.2;
        }
        // the front rolls: heaps of mud and foam that swell out of it and turn over downwards
        float roll = smoothstep(0.0, 0.12, q) * (1.0 - smoothstep(20.0, 48.0, u)) * face, arc = q * 60.0 + max(u - ${FOOT.toFixed(1)}, 0.0);
        float c1 = puff(vec3(l * 0.07, arc * 0.055 + uTime * 0.26, uTime * 0.15)), c2 = puff(vec3(l * 0.17 + c1, arc * 0.13 + uTime * 0.5, uTime * 0.26)), c3 = puff(vec3(l * 0.41, arc * 0.32 + c2 + uTime * 1.0, uTime * 0.4));
        float heap = (c1 * 6.0 + c2 * 4.0 + c3 * 1.9) * roll;
        z += heap * 0.85 + 5.0 * smoothstep(0.3, 0.8, q) * (1.0 - smoothstep(24.0, 44.0, u)) * face; y += heap * 0.4;
        // the top runs faster than the foot: a lip hangs out over the face and falls, now here, now there
        float lip = smoothstep(0.7, 0.98, q) * (1.0 - smoothstep(25.0, 40.0, u)) * face * smoothstep(0.3, 0.75, noise(vec3(l * 0.055 + 3.0, uTime * 0.55, 1.0))); z += lip * 9.0; y -= lip * lip * 3.0;
        // ragged: torn into tongues and clots
        float rag = (noise(vec3(l * 0.33, q * 14.0 - uTime * 1.6, uTime * 0.9)) - 0.5) + 0.5 * (noise(vec3(l * 0.95, q * 40.0 - uTime * 3.0, uTime * 2.0)) - 0.5); z += rag * 4.5 * roll; y += rag * 3.2 * lip;
        // where the ground stands higher than the water there is none
        float dry = smoothstep(0.0, 4.0, chart(l, z).r - max(flat_, y - 3.0)); y -= dry * 3.0; dry_ = dry;
        base_ = vec2(l, z); p = vec3(x + d.x, y, z + d.z); m = vec4(l + d.x, u, wave, ring); f = vec4(roll, arc, mix(smoothstep(0.29, 0.81, back + run.w * 0.16) * smoothstep(10.0, 44.0, u), c1 * 0.5 + c2 * 0.35 + c3 * 0.15, smoothstep(0.0, 0.12, roll)), b.b);
      }
      void main() {
        float s = position.x, v = position.y; vec3 p, pa, pb; vec4 m, f, m_, f_;
        surf(s, v, true, p, m, f); vDry = dry_; vG = base_; surf(s + ${(1.5 / WIDE).toFixed(5)}, v, false, pa, m_, f_); surf(s, v + ${(1.4 / rows).toFixed(6)}, false, pb, m_, f_);
        vN = cross(pa - p, pb - p); vN = dot(vN, vN) > 1e-9 ? normalize(vN) : vec3(0.0, 1.0, 0.0);
        vW = p; vM = m; vF = f; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform vec3 uSun, uFog; uniform float uThick, uDim; varying vec3 vW, vN; varying vec4 vM, vF; varying vec2 vG; varying float vDry; ${LIQUID}
      // the skin of the water between the points of the net: short steep waves with sharp backs, and wrinkles on them
      float skin(vec2 p, float t) { float f = 2.0 * film4(vec3(p * vec2(0.2, 0.15), t * 0.4)) - 1.0, a = 1.0 - sqrt(f * f + 0.03); return a * a * 1.25 + film4(vec3(p * vec2(0.75, 0.55) + a * 0.7, t * 1.1)) * 0.62 + film4(vec3(p * vec2(1.9, 2.9) + vec2(t * 0.7, -t * 1.6), t * 1.5)) * 0.2; }
      // foam: broad patches, torn into a net, drawn out along the stream
      float lace(vec2 p, float t) { float a = film4(vec3(p * vec2(0.095, 0.06), t * 0.1)), b = film4(vec3(p * vec2(0.42, 0.27) + a * 3.0, t * 0.2)), c = 1.0 - abs(2.0 * b - 1.0); return a * 0.55 + c * c * c * 0.34 + film4(vec3(p * vec2(1.5, 1.0) + b * 2.0, t * 0.6)) * 0.24; }
      vec4 pattern(vec2 p, float t, float e) { float h = skin(p, t); return vec4((skin(p + vec2(e, 0.0), t) - h) / e, (skin(p + vec2(0.0, e), t) - h) / e, lace(p, t), h); }
      void main() {
        float land = chart(vM.x, vW.z).r; if ((vDry > 0.05 && land > vW.y + 1.2) || (land > ${(bed + 47).toFixed(1)} && abs(vM.x) > 30.0)) discard;
        vec3 to = cameraPosition - vW; float far = length(to), px = length(fwidth(vW)), e = clamp(px * 1.3, 0.1, 6.0); vec3 eye = to / far, n = normalize(vN);
        float roll = smoothstep(0.1, 0.6, vF.x) * smoothstep(0.95, 0.7, n.y);
        vec4 d = vec4(0.0);
        if (roll < 0.98) {
          vec2 at = vec2(vG.x, vG.y - uTime * ${RUN.toFixed(1)} - vW.y * 0.15), v = stream(vG.x, vG.y).xy - vec2(0.0, ${RUN.toFixed(1)}); v *= smoothstep(0.4, 1.4, length(v)) * (1.0 - smoothstep(130.0, 240.0, far));
          vec4 w;
          if (dot(v, v) < 0.0001) w = pattern(at, uTime * 0.6, e);
          else {
            float a = fract(uTime / 2.6), b = fract(a + 0.5), s = 1.0 - abs(2.0 * a - 1.0);
            vec4 A = pattern(at - v * (a - 0.5) * 2.6, uTime * 0.6, e), B = pattern(at - v * (b - 0.5) * 2.6 + 31.0, uTime * 0.6, e);
            w = mix(B, A, s); w.xy /= sqrt(s * s + (1.0 - s) * (1.0 - s)); w.z = 0.42 + (w.z - 0.42) / sqrt(s * s + (1.0 - s) * (1.0 - s));
          }
          d += w * (1.0 - roll);
        }
        vec3 side = normalize(vec3(1.0, 0.0, 0.0) - n * n.x), on = cross(side, n);
        if (roll > 0.02) { vec4 r = pattern(vec2(vM.x, vF.y + uTime * 4.0) * 1.15, uTime, e); d += vec4(r.x * 1.7, -r.y * 1.7, r.zw) * roll; }
        n = normalize(n - (side * d.x + on * d.y) * (0.86 - 0.44 * smoothstep(60.0, 500.0, far)));
        float shore = 1.0 - smoothstep(0.0, 9.0, vW.y - chart(vM.x, vW.z).r), top = smoothstep(0.8, 5.0, vM.z + d.w - 0.8);
        float want = 0.235 + 0.3 * top + 0.32 * vF.w + 0.62 * exp(-max(vM.y - 40.0, 0.0) / 75.0) * smoothstep(26.0, 48.0, vM.y) + 0.8 * exp(-pow((vM.y - 23.0) / 8.0, 2.0)) + 0.55 * (1.0 - smoothstep(1.0, 7.0, vM.y)) + 0.42 * min(vM.w, 1.0) + 0.42 * shore + 0.62 * (1.0 - roll) * vF.z + roll * (0.62 * vF.z - 0.12);
        float fizz = 0.5, close = (1.0 - smoothstep(35.0, 110.0, far)) * (1.0 - roll);
        if (close > 0.01 && want > 0.35) {
          vec2 b = vec2(vG.x, vG.y - uTime * ${RUN.toFixed(1)} - vW.y * 0.15) + vec2(d.y, d.x) * 0.5; float f1 = film4(vec3(b * vec2(1.3, 0.85), uTime * 0.7)), f2 = film4(vec3(b * vec2(5.2, 3.9) + f1 * 2.0, uTime * 1.6));
          f1 = 1.0 - abs(2.0 * f1 - 1.0); fizz = mix(0.5, f1 * f1 * 0.55 + f2 * 0.6, close); want += (fizz - 0.62) * 0.75 * close;
        }
        float foam = smoothstep(0.02, 0.2, want + d.z - 1.0), thick = smoothstep(0.2, 0.75, want + d.z - 1.0);
        // thick brown water: most of what it shows is its own mud, only the grazing parts show the sky
        float day = 1.0 - 0.38 * uDim, sunny = max(dot(n, uSun), 0.0), lit = (sunny * 1.25 + 0.34 + 0.22 * n.y) * day;
        float silt = film4(vec3(vM.x * 0.03, (vW.z - uTime * ${RUN.toFixed(1)}) * 0.009, uTime * 0.03)), soft = (0.6 + 0.42 * sunny + 0.16 * n.y) * day;
        vec3 mud = mix(vec3(0.062, 0.031, 0.017), mix(vec3(0.17, 0.088, 0.046), vec3(0.3, 0.165, 0.082), roll), smoothstep(-3.0, 4.5, vM.z + d.w)) * (0.62 + 0.76 * silt);
        float graze = 1.0 - clamp(dot(n, eye), 0.06 + 0.1 * smoothstep(100.0, 600.0, far), 1.0), rim = 0.03 + 0.92 * graze * graze * graze * graze;
        vec3 back = reflect(-eye, n), sky = mix(mud, mix(uFog * 1.3, vec3(0.25, 0.19, 0.175), smoothstep(0.02, 0.6, back.y)), smoothstep(-0.45, 0.2, back.y)) * day;
        float gloss = mix(48.0, 12.0, smoothstep(20.0, 300.0, far)), shine = pow(max(dot(n, normalize(eye + uSun)), 0.0), gloss) * (0.3 + gloss * 0.02);
        vec3 col = mix(mud * soft * 1.45, sky, rim * (1.0 - roll * 0.6));
        // the sun comes through the thin backs of the waves
        col += vec3(0.34, 0.15, 0.055) * top * pow(max(dot(-eye, uSun), 0.0), 3.0) * 0.6 * day * (1.0 - roll);
        col += vec3(1.3, 1.0, 0.72) * min(shine, 1.1) * (1.0 - foam) * 0.36 * day * (1.0 - 0.8 * uDim);
                float white = max(exp(-pow((vM.y - 23.0) / 10.0, 2.0)), max(exp(-max(vM.y - 30.0, 0.0) / 90.0) * smoothstep(14.0, 34.0, vM.y), roll * 0.12)); vec3 froth = mix(vec3(0.33, 0.2, 0.115), vec3(0.74, 0.55, 0.4), thick) * (0.4 + 0.75 * lit) * (0.8 + 0.25 * d.w);
        froth = mix(froth, mix(vec3(0.4, 0.3, 0.22), vec3(0.93, 0.87, 0.79), thick) * (0.34 + 0.75 * lit) * (0.4 + 0.72 * d.w), white);
        froth *= 0.72 + 0.56 * fizz;
        // the wall itself is churned: clots of foam, brown water between them, running down
        float wall = 1.0 - smoothstep(26.0, 40.0, vM.y);
        if (wall > 0.01) {
          float churn = film4(vec3(vM.x * 0.42 + vW.z * 0.1, (vW.y + vF.y) * 0.3 + uTime * 2.2, uTime * 0.8)), grain = film4(vec3(vM.x * 1.6 + churn * 2.0, (vW.y + vF.y) * 1.0 + uTime * 5.0, uTime * 1.7));
          foam = mix(foam, foam * smoothstep(0.3, 0.62, churn * 0.65 + grain * 0.45), wall * 0.9);
          froth *= mix(vec3(1.0), (0.4 + 1.1 * grain) * vec3(0.96, 0.9, 0.82), wall);
          col *= mix(1.0, 0.72 + 0.6 * churn, wall);
        }
        float away = smoothstep(0.15, 0.6, -eye.z) * (1.0 - smoothstep(34.0, 80.0, vM.y));
        foam *= 1.0 - 0.6 * away; froth *= mix(vec3(1.0), vec3(0.8, 0.68, 0.55), away);
        col = mix(col, froth, foam * 0.95);
        // deep between the heaps of the front it is dark
        col *= mix(1.0, 0.52 + 0.78 * smoothstep(0.03, 0.42, vF.z), roll);
        col = mix(col, uFog, 1.0 - exp(-far * far * uThick));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  water.frustumCulled = false, water.renderOrder = -2, scene.add(water);

  // ---- the same water for the rocks
  let time = 0, front = -900, level = 0;
  const frontAt = (l) => front - l * l * 0.003 + (noise(l * 0.028, 1.5, time * 0.5) - 0.5) * 10;
  const sway = (l, z) => {
    const g = z - time * RUN, e = [0.42 + 0.84 * noise(l * 0.017, g * 0.017, time * 0.12), (0.4 + 0.95 * noise(l * 0.031 + 7, g * 0.031 + 7, time * 0.16)) * (1 - 0.75 * smooth(Math.abs(z), 130, 380))];
    let x = 0, y = smooth(noise(l * 0.075, z * 0.06, time * 0.1 + 4), 0.62, 0.95) * 2.6, w = 0;
    for (const s of SWELL) { const p = s.k * (s.dl * l + s.dz * g) - time * s.s + s.at, a = s.a * e[s.band], q = Math.sin(p) * a * SHARP; x -= q * s.dl, w -= q * s.dz, y += Math.cos(p) * a; }
    return [x, y > 2.6 ? 2.6 + (y - 2.6) / (1 + (y - 2.6) * 0.45) : y, w];
  };
  const surface = (l, z) => {
    const u = frontAt(l) - z;
    if (u <= 0) return bed - 9;
    const q = Math.min(1, (u / FOOT) ** (1 / 1.3));
    const deep = q < 1 ? -7 + (58.9 + level * 1.15) * (1 - (1 - q) ** 1.7) : ((1 - Math.exp(-u * 0.55)) * 24 + 21 * Math.exp(-(((u - 22) / 15) ** 2)) + Math.min(u * 0.022, 12) + level) * 1.15;
    const flat = bed - 2 + deep, over = flat - look(H, l, z), late = smooth(u, 30, 60), calm = smooth(u, 10, 44) * (1 - late + late * smooth(over, -1, 15)) * (1 - 0.62 * look(flows[3], l, z));
    const climb = look(hit, l, z) * (5 * Math.exp(-(((u - 24) / 22) ** 2)) + 1.7 + 0.9 * Math.sin(time * 1.4 + z * 0.3)) * smooth(u, 0, 8);
    // the water that is here now has its own place a little beside: look for it there
    const [x, , w] = sway(l, z), [, y] = sway(l - x * calm, z - w * calm);
    return flat + y * calm + climb + look(flows[2], l, z) * smooth(u, 20, 60) - smooth(-over, 1, 5) * 26;
  };

  // ---- the rocks: each has a place, a speed and a weight
  const skin = new THREE.MeshStandardMaterial({ map: rock.map, normalMap: rock.normalMap, color: 0x9a9c98, roughness: 0.82, flatShading: true });
  const rocks = Array.from({ length: phone ? 30 : 52 }, (_, n) => {
    const shape = new THREE.IcosahedronGeometry(1, 3), p = shape.attributes.position, k = random() * 90;
    for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), s = 0.6 + lump(v.x * 1.4 + k, v.y * 1.4 + v.z * 1.1) * 0.62 + lump(v.x * 4.2 + k, v.z * 4.2 - v.y * 3.1) * 0.26; p.setXYZ(i, v.x * s, v.y * s * 0.85, v.z * s); }
    shape.computeVertexNormals();
    const mesh = new THREE.Mesh(shape, skin), r = 1.3 + random() ** 2 * 5.6;
    mesh.scale.setScalar(r), mesh.visible = false, scene.add(mesh);
    return { mesh, r, m: r ** 3, l: 0, z: 0, vl: 0, vz: 0, turn: V(0, 0, 0), seed: random() * 40, home: n % 5 < 3 ? 14 + random() * 34 : 40 + random() * 260, side: random() * 1.7 - 0.85, calm: 0 };
  });
  const knocks = Array.from({ length: 12 }, () => ({ t: -99, x: 0, y: 0, z: 0, power: 0 }));
  let next = 0;
  function splash(x, y, z, power) {
    Object.assign(knocks[next++ % knocks.length], { t: time, x, y, z, power: Math.min(1.6, power) });
    onKnock?.(power, x, y, z);
  }
  const strike = (b, power) => {
    b.turn.set(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(Math.min(9, 2 + power * 0.7));
    if (power < 3.5 || b.calm > 0 || b.z > 420) return;
    b.calm = 0.7;
    splash(along(course, b.z) + b.l, surface(b.l, b.z), b.z, (power / 11) * (0.4 + b.r / 5));
  };
  function settle() {
    for (const b of rocks) {
      b.z = front - b.home, b.vz = SPEED, b.vl = 0, b.calm = 0.3;
      if (b.z > 440) b.z = -520 + ((b.home * 37.7) % 940), b.vz = RUN;
      b.l = b.side * 0.5 * (along(right, b.z) - along(left, b.z)) + 0.5 * (along(right, b.z) + along(left, b.z)), b.turn.set(1.5, 0.2, 0.4);
    }
  }
  function step(dt) {
    for (const b of rocks) {
      const u = frontAt(b.l) - b.z, near = u < 70;
      b.calm -= dt;
      b.vz += ((near ? SPEED + Math.min(3, (u - b.home) * 0.12) : look(flows[1], b.l, b.z)) - b.vz) * Math.min(1, dt * 1.1);
      b.vl += (noise(b.seed, time * 0.7, 3.5) - 0.5) * 24 * dt + (look(flows[0], b.l, b.z) - b.vl) * dt * (near ? 0.35 : 1.1);
      b.z += b.vz * dt, b.l += b.vl * dt;
      if (u < 11) b.vz = Math.min(b.vz, SPEED - 3);
      // the walls: they come nearer and draw back as the rock rushes along them
      for (const [row, way] of [[right, 1], [left, -1]]) {
        const stop = along(row, b.z) - way * b.r * 0.7;
        if ((b.l - stop) * way <= 0) continue;
        const wall = Math.max(-16, Math.min(16, (along(row, b.z + 3) - along(row, b.z - 3)) / 6 * b.vz)), hard = (b.vl - wall) * way;
        b.l = stop;
        if (hard > 0) b.vl = wall - way * hard * 0.45, b.vz *= 1 - Math.min(0.35, hard * 0.02), strike(b, hard);
      }
      for (const s of stacks) {
        const x = b.l - s.l, z = b.z - s.z, d = Math.hypot(x, z) || 1, reach = s.r * 1.05 + b.r * 0.7;
        if (d > reach) continue;
        const nx = x / d, nz = z / d, hard = -(b.vl * nx + b.vz * nz);
        b.l += nx * (reach - d), b.z += nz * (reach - d);
        if (hard > 0) b.vl += nx * hard * 1.35 + (x >= 0 ? 5 : -5), b.vz += nz * hard * 1.35, strike(b, Math.min(16, hard));
      }
      if (b.z > 460 && front > 520) b.z = -430 - random() * 160, b.vz = RUN, b.vl = 0, b.l = b.side * 18;
    }
    // and one another; gone through three times, for a push can drive one into the next
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < rocks.length; i++) for (let j = i + 1; j < rocks.length; j++) {
      const a = rocks[i], b = rocks[j], x = b.l - a.l, z = b.z - a.z, reach = (a.r + b.r) * 0.9, dd = x * x + z * z;
      if (dd > reach * reach) continue;
      const d = Math.sqrt(dd) || 1, nx = d === 1 && !x ? 1 : x / d, nz = z / d, all = a.m + b.m, over = reach - d, hard = (a.vl - b.vl) * nx + (a.vz - b.vz) * nz;
      a.l -= nx * over * (b.m / all), a.z -= nz * over * (b.m / all), b.l += nx * over * (a.m / all), b.z += nz * over * (a.m / all);
      if (hard <= 0) continue;
      const push = 1.4 * hard;
      a.vl -= nx * push * (b.m / all), a.vz -= nz * push * (b.m / all), b.vl += nx * push * (a.m / all), b.vz += nz * push * (a.m / all);
      strike(a.r < b.r ? a : b, hard * 1.3);
    }
    // none runs ahead of the water, none is pushed into a wall by its neighbour
    for (const b of rocks) {
      b.l = Math.max(along(left, b.z) + b.r * 0.7, Math.min(along(right, b.z) - b.r * 0.7, b.l));
      b.z = Math.min(b.z, frontAt(b.l) - 11);
    }
  }

  // ---- where the water strikes a wall it is thrown up
  const marks = [];
  for (const way of [-1, 1]) for (let j0 = Math.floor((-640 - Z0) / dz); j0 < (420 - Z0) / dz; j0 += Math.round(22 / dz)) {
    let best = { power: 0.16 };
    for (let j = j0; j < Math.min(NZ, j0 + Math.round(22 / dz)); j++) for (let i = 0; i < NL; i++) {
      const l = -WIDE + i * dl, p = hit[j * NL + i];
      if (l * way > 14 && p > best.power) best = { power: p, l, z: Z0 + j * dz, way };
    }
    if (best.z !== undefined) marks.push(best);
  }
  marks.sort((a, b) => b.power - a.power), (marks.length = Math.min(marks.length, phone ? 22 : 40));
  for (const s of stacks) for (const l of [-0.5, 0.1, 0.6]) marks.push({ power: 1, l: s.l + l * s.r, z: s.z - s.r * 0.9, way: 0, beat: 0 });
  const most = marks.reduce((a, b) => Math.max(a, b.power), 0.2);
  const jets = billows(scene, phone ? 220 : 360, { sun, sunColour: 0xfff0e0, sky: 0xcdbcae, below: 0x8a7263, fog: 0.0008, fogColour: 0xd2ae8c, soft: 1.7, grain: 1.25 });
  jets.all.forEach((o, i) => Object.assign(o, { mark: i % 4 === 3 ? null : marks[(i - Math.floor(i / 4)) % marks.length], knock: knocks[Math.floor(i / 4) % knocks.length], q: random(), c: random() * 2 - 1, e: random(), h: random(), r: 0.95, g: 0.89, b: 0.82 }));
  // where water and rock meet there is no clean line: mist clings to the tower, to the stumps and to the walls, and before all
  // to both ends and the foot of the front
  const skirt = billows(scene, phone ? 220 : 460, { sun, sunColour: 0xfff0e0, sky: 0xd2c2b4, below: 0x96806f, fog: 0.0008, fogColour: 0xd2ae8c, soft: 2.5, grain: 1.9, flat: 0.55 });
  skirt.all.forEach((o, i) => Object.assign(o, { part: i % 10, way: i % 20 < 10 ? 1 : -1, q: random(), c: random() * 2 - 1, e: random(), h: random(), r: 0.96, g: 0.9, b: 0.83 }));
  function cling(cam) {
    for (const o of skirt.all) {
      const spin = time * (0.13 + o.e * 0.12) + o.q, k = spin % 1, turn = Math.floor(spin), own = (((o.e * 97.3 + turn * 0.618) % 1) + 1) % 1, puff = Math.sin(k * Math.PI);
      let l, z, y, strong = 1;
      o.alpha = 0;
      if (o.part < 3) {
        // round the tower (and now and then a stump), most where the water runs against it
        const s = stacks[o.part < 2 ? 0 : 1 + (turn & 1)], a = (own * 2 - 1) * 2.7, reach = s.r * (1.02 + o.h * 0.3);
        l = s.l + Math.sin(a) * reach, z = s.z - Math.cos(a) * reach * 1.05 + k * 5;
        if (front - z < 14) continue;
        y = surface(l, z) + 0.4 + k * (1.5 + o.h * 4), o.size = 1.2 + k * (2 + o.h * 2.6), strong = 0.34 + 0.3 * Math.max(0, Math.cos(a));
      } else if (o.part < 8) {
        // along both walls, thick and high, before us and behind
        z = -270 + own * 480 + k * 10;
        if (front - z < 14) continue;
        l = along(o.way > 0 ? right : left, z) - o.way * (0.5 + o.h * 5), y = surface(l - o.way * 3, z) + 0.2 + k * (1 + o.h * o.h * 7), o.size = 1.4 + k * (2.2 + o.h * 3.2), strong = 0.34 + 0.2 * o.e;
      } else {
        // the front: its two ends on the walls, and its foot
        if (front < SOURCE + 20 || front > 700) continue;
        const foot = o.part === 9;
        z = front - (foot ? -4 + o.h * 9 : 3 + o.h * 24) + k * 5, l = foot ? o.c * 46 : along(o.way > 0 ? right : left, z) - o.way * (o.h * 5 - 1);
        y = foot ? Math.max(bed + 1, look(H, l, z)) + k * 7 : bed + 4 + own * 50 + k * 5, o.size = 2 + k * (3 + o.e * 4), strong = 0.45;
      }
      o.x = along(course, z) + l, o.y = y, o.z = z, o.size *= 1.18;
      const tan = o.part >= 8 ? 1 : o.part >= 3 ? 0.75 : 0;
      o.r = 0.96 - 0.1 * tan, o.g = 0.9 - 0.17 * tan, o.b = 0.83 - 0.25 * tan;
      const d = Math.hypot(o.x - cam.position.x, o.y - cam.position.y, o.z - cam.position.z);
      o.alpha = puff * strong * ease(d, o.size * 1.1, o.size * 2.6 + 2);
    }
    skirt.done(cam);
  }
  // blocks of rock that the wall carries in its face: they come out, are rolled upward and sink back into it
  const blocks = Array.from({ length: phone ? 10 : 20 }, (_, n) => {
    const mesh = new THREE.Mesh(rocks[n % rocks.length].mesh.geometry, skin);
    mesh.scale.setScalar(1.6 + random() ** 2 * 3.6), mesh.visible = false, scene.add(mesh);
    return { mesh, l: (n + random()) / (phone ? 10 : 20) * 76 - 38, q: random(), pace: 0.16 + random() * 0.16 };
  });
  function tumble(cam) {
    for (const b of blocks) {
      const k = (b.q + time * b.pace) % 1, u = 3 + 19 * k, z = frontAt(b.l) - u, r = b.mesh.scale.x;
      b.mesh.visible = water.visible && front < 4 && front > SOURCE + 30;
      b.mesh.position.set(along(course, z) + b.l, surface(b.l, z) - r * 0.25, z + 4.5 + Math.sin(k * Math.PI) * 3.5 - (k < 0.12 || k > 0.88 ? 6 : 0));
      b.mesh.rotation.set(time * b.pace * 9 + b.q * 6, b.q * 9, time * b.pace * 4);
    }
  }
  function throwUp(cam) {
    // every wave that runs into a rock is thrown up at it anew
    for (const w of marks) if (!w.way) w.beat += (smooth(sway(w.l, w.z - 5)[1], 0.4, 3.6) - w.beat) * 0.12;
    for (const o of jets.all) {
      o.alpha = 0;
      if (o.mark) {
        const w = o.mark, age = time - SET_OUT - (w.z - SOURCE + w.l * w.l * 0.003) / SPEED;
        if (age < 0.05) continue;
        const force = (Math.exp(-age / 2.8) + 0.2 + (w.beat ?? 0) * 0.32) * (0.35 + 0.65 * w.power / most), k = (o.q + time * (0.15 + o.e * 0.07)) % 1, out = o.c * 7 * k;
        o.x = along(course, w.z) + w.l - w.way * k * (4 + o.h * 12) * force + (w.way ? 0 : out), o.z = w.z + k * 13 + out;
        o.y = surface(w.l, w.z) - 1 + (k * (1 - k * 0.72)) * 74 * force * (0.35 + o.h * 0.75), o.size = (1.1 + k * 7 * (0.4 + o.e)) * (0.45 + force * 0.75);
        o.alpha = Math.min(1, k * 9) * (1 - k) * (0.03 + 0.8 * force * force);
      } else {
        const w = o.knock, age = time - w.t, k = age / (2.6 + o.e * 2);
        if (age < 0 || k > 1) continue;
        o.x = w.x + o.c * k * 9 * w.power, o.z = w.z + (k * 24 + (o.h - 0.5) * k * 12) * Math.min(1, w.power), o.y = w.y + k * (1 - k * 0.8) * 34 * w.power * (0.3 + o.q), o.size = (0.6 + k * 4.2) * (0.5 + w.power * 0.6), o.alpha = (1 - k) * 0.7;
      }
      const d = Math.hypot(o.x - cam.position.x, o.y - cam.position.y, o.z - cam.position.z);
      o.alpha *= ease(d, o.size * 1.6 + 4, o.size * 4 + 34);
    }
    jets.done(cam);
  }

  // ---- white spray: drops thrown out of the front, singly and in fingers, each on its own throw. The pull of Mars is
  // weak, so they rise high and hang long. All of it is reckoned on the graphics card.
  const DROPS = phone ? 9000 : 20000, drop = new THREE.InstancedBufferGeometry(), dice = (n) => Float32Array.from({ length: n * 4 }, () => random());
  drop.setAttribute("position", new THREE.Float32BufferAttribute([-1.732, -1, 0, 1.732, -1, 0, 0, 2, 0], 3)), drop.setIndex([0, 1, 2]);
  drop.setAttribute("aA", new THREE.InstancedBufferAttribute(dice(DROPS), 4)), drop.setAttribute("aB", new THREE.InstancedBufferAttribute(dice(DROPS), 4));
  drop.instanceCount = DROPS;
  const TOSS = `vec4 toss(float a, float b) { vec4 p = fract(vec4(a, b, a, b) * vec4(0.1031, 0.1030, 0.0973, 0.1099) + vec4(0.0, 0.37, 0.71, 0.19)); p += dot(p, p.wzxy + 33.33); return fract((p.xxyz + p.yzzw) * p.zywx); }`;
  const DROP = `uniform vec3 uFog; uniform float uThick, uDim; varying vec2 vC; varying vec3 vK; varying float vFar, vLit; ${FILM}
      void main() {
        float r = dot(vC, vC); if (r > 1.0) discard;
        float a = smoothstep(1.0, 0.35, r), tone = 1.0;
        // the shreds are torn: thin threads and holes, no round edge
        if (vK.y > 0.5) { vec2 q = vC + (vec2(noise(vec3(vC * 1.9, vK.z)), noise(vec3(vC * 1.9, vK.z + 5.0))) - 0.5) * 0.55; float f = film4(vec3(q * 2.1, vK.z + 9.0)), g = noise(vec3(q * 9.0, vK.z)) * 0.6 + noise(vec3(q * 21.0, vK.z)) * 0.4; a = smoothstep(0.42, 0.8, f * 0.75 + g * 0.35) * smoothstep(1.0, 0.1, r); tone = 0.62 + 0.5 * g; }
        vec3 col = mix(vec3(0.93, 0.8, 0.63) * vLit * tone * (0.95 - 0.12 * uDim), uFog, 1.0 - exp(-vFar * vFar * uThick));
        gl_FragColor = vec4(col, a * vK.x);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`;
  const view = { value: new THREE.Vector2(800, 1) }, spume = new THREE.Mesh(drop, new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uView: view }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aA, aB; uniform vec2 uView; varying vec2 vC; varying vec3 vK; varying float vFar, vLit; ${LIQUID}
      ${TOSS}
      void main() {
        // two in three belong to a finger of water: thrown from one spot in one direction, the fast ones far ahead of the slow
        float finger = step(aA.x, 0.68), id = finger > 0.5 ? floor(aA.y * ${phone ? "170.0" : "380.0"}) + 7.0 : aA.y * 9000.0 + 900.0, own = toss(id, 3.0).x;
        float life = mix(1.5, 3.4, toss(id, 5.0).y), turn = uTime / life + own + finger * aB.x * 0.1 + (1.0 - finger) * aB.x, k = fract(turn), age = k * life;
        vec4 r = toss(id, floor(turn)), r2 = toss(id + 0.5, floor(turn) + 40.0);
        float born = uFront - ${SPEED.toFixed(1)} * age, then = uTime - age, l = (r.x * 2.0 - 1.0) * 60.0, q = r.y < 0.5 ? 0.86 + 0.14 * r.z : r.y < 0.8 ? 0.25 + 0.6 * r.z : 0.06 + 0.12 * r.z;
        float start = born - l * l * 0.003 + (noise(vec3(l * 0.028, 1.5, then * 0.5)) - 0.5) * 10.0 - ${FOOT.toFixed(1)} * pow(q, 1.3) + 7.0 * smoothstep(0.0, 0.5, q);
        float force = finger > 0.5 ? mix(0.2, 1.0, aB.y) : mix(0.1, 0.8, aB.y * aB.y);
        vec3 fly = vec3((r2.x - 0.5) * 13.0, mix(4.0, 14.0, r2.y * r2.y) * (q < 0.3 ? 0.75 : 1.0), mix(2.0, 12.0, r2.z)) * force + (aB.zwx - 0.5) * vec3(2.6, 2.2, 2.6) * (2.0 - finger);
        vec3 p = vec3(l, ${(bed - 6).toFixed(1)} + 55.0 * (1.0 - pow(1.0 - q, 1.7)) + (aB.z - 0.5) * 1.5, start) + vec3(fly.xy, fly.z + ${SPEED.toFixed(1)}) * age; p.y -= 1.855 * age * age;
        p.x += chart(l, p.z).a;
        // most are drops, one in nine is a shred of fine mist
        float mist = step(0.89, aA.z), size = mist > 0.5 ? mix(1.0, 3.4, aA.w) * (0.45 + k) : mix(0.035, 0.34, pow(aA.w, 5.0));
        vec4 e = viewMatrix * vec4(p, 1.0); float far = -e.z, px = uView.x * projectionMatrix[1][1] * 0.5 / max(far, 0.1); if (mist < 0.5) size = min(size, 0.008 + 0.0026 * max(far, 0.0)); float least = max(size, 0.75 / px);
        vec3 streak = mat3(viewMatrix) * vec3(fly.x, fly.y - 3.71 * age, fly.z); float pace = length(streak.xy);
        vec2 way = pace > 0.01 ? streak.xy / pace : vec2(0.0, 1.0); pace = mist > 0.5 ? size * 0.7 : min(pace * 0.011, size * 1.6);
        e.xy += way * position.y * (least + pace) + vec2(way.y, -way.x) * position.x * least;
        float a = smoothstep(0.0, 0.05, k) * (1.0 - smoothstep(0.6, 1.0, k)) * clamp(size / least, 0.22, 1.0) * smoothstep(2.0 + size * 2.0, 9.0 + size * 9.0, far) * step(${(SOURCE + 10).toFixed(1)}, born) * step(born, 1000.0);
        vC = position.xy; vK = vec3(a * (mist > 0.5 ? 0.5 * (1.0 - smoothstep(0.3, 0.75, k)) : 0.9), mist, id + aA.w * 9.0); vLit = (0.5 + 0.5 * smoothstep(${(bed + 6).toFixed(1)}, ${(bed + 58).toFixed(1)}, p.y)) * mix(0.68, 1.0, aB.w); vFar = far;
        gl_Position = a < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * e;
      }`,
    fragmentShader: DROP,
  }));
  spume.frustumCulled = false, spume.renderOrder = 3, scene.add(spume);
  // and off the backs of the waves that break near us
  const FLECKS = phone ? 6000 : 16000, fleck = new THREE.InstancedBufferGeometry();
  fleck.setAttribute("position", drop.attributes.position), fleck.setIndex(drop.index), fleck.instanceCount = FLECKS;
  fleck.setAttribute("aA", new THREE.InstancedBufferAttribute(dice(FLECKS), 4)), fleck.setAttribute("aB", new THREE.InstancedBufferAttribute(dice(FLECKS), 4));
  const flecks = new THREE.Mesh(fleck, new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uView: view }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aA, aB; uniform vec2 uView; varying vec2 vC; varying vec3 vK; varying float vFar, vLit; ${LIQUID} ${TOSS}
      void main() {
        float id = floor(aA.y * ${phone ? "200.0" : "520.0"}) + 11.0, life = mix(1.0, 2.3, toss(id, 5.0).y), turn = uTime / life + toss(id, 3.0).x + aB.x * 0.16, k = fract(turn), age = k * life, then = uTime - age;
        vec4 r = toss(id, floor(turn)), r2 = toss(id + 0.5, floor(turn) + 40.0);
        float l = (r.x * 2.0 - 1.0) * 58.0 + (aB.y - 0.5) * 7.0, z = mix(-150.0, 120.0, r.y) + (aB.z - 0.5) * 2.4, u = uFront - ${SPEED.toFixed(1)} * age - z, flat_ = ${(bed - 2).toFixed(1)} + depth(u);
        float thrown = step(fract(id * 0.25), 0.1), round_ = (r.x * 2.0 - 1.0) * 2.1 + (aB.y - 0.5) * 0.5; if (thrown > 0.5) l = sin(round_) * (12.5 + aB.z * 2.0), z = -cos(round_) * (13.0 + aB.z * 2.0), u = uFront - ${SPEED.toFixed(1)} * age - z, flat_ = ${(bed - 2).toFixed(1)} + depth(u);
        vec3 d; float back; swell(l, z, then, d, back); vec4 way = stream(l, z);
        if (thrown > 0.5) way.y *= 0.35, back = 0.4 + 0.2 * d.y;
        float on = smoothstep(0.53, 0.73, back) * smoothstep(50.0, 70.0, u) * step(chart(l, z).r, flat_ - 6.0);
        vec3 fly = vec3(way.x + (r2.x - 0.5) * 4.0, mix(1.2, 5.5, r2.y * aA.x), way.y + mix(-1.0, 5.0, r2.z)) + thrown * vec3(l * 0.25, mix(1.5, 7.5, aA.x * aA.x), -1.5) + (vec3(aA.z, aA.w, aB.w) - 0.5) * vec3(2.4, 1.6, 2.4) * (1.0 + thrown * 1.2);
        vec3 p = vec3(l + d.x, flat_ + d.y + way.z + 0.2, z + d.z) + fly * age; p.y -= 1.855 * age * age; p.x += chart(l, p.z).a;
        float mist = step(0.86, aA.z), size = mist > 0.5 ? mix(0.5, 2.0, aA.w) * (0.5 + k) : mix(0.03, 0.24, pow(aA.w, 5.0));
        vec4 e = viewMatrix * vec4(p, 1.0); float far = -e.z, px = uView.x * projectionMatrix[1][1] * 0.5 / max(far, 0.1); if (mist < 0.5) size = min(size, 0.006 + 0.0022 * max(far, 0.0)); float least = max(size, 0.7 / px);
        vec3 streak = mat3(viewMatrix) * vec3(fly.x, fly.y - 3.71 * age, fly.z); float pace = length(streak.xy); vec2 along = pace > 0.01 ? streak.xy / pace : vec2(0.0, 1.0); pace = mist > 0.5 ? size * 0.6 : min(pace * 0.01, size * 1.5);
        e.xy += along * position.y * (least + pace) + vec2(along.y, -along.x) * position.x * least;
        float a = on * smoothstep(0.0, 0.08, k) * (1.0 - smoothstep(0.55, 1.0, k)) * clamp(size / least, 0.2, 1.0) * smoothstep(1.5 + size * 2.0, 6.0 + size * 8.0, far);
        vC = position.xy; vK = vec3(a * (mist > 0.5 ? 0.3 : 0.85), mist, id + aA.w * 9.0); vLit = 0.86 * mix(0.7, 1.0, aB.w); vFar = far;
        gl_Position = a < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * e;
      }`,
    fragmentShader: DROP,
  }));
  flecks.frustumCulled = false, flecks.renderOrder = 3, scene.add(flecks);

  const SPOTS = phone ? 110 : 200, SURF = phone ? 5000 : 13000, surf = new THREE.InstancedBufferGeometry();
  const surfSpots = Array.from({ length: SPOTS }, (_, n) => {
    const way = n & 1 ? 1 : -1, z = -270 + ((n >> 1) + random()) / (SPOTS / 2) * 500;
    return [along(way > 0 ? right : left, z) - way * 1.2, z, way, random()];
  });
  surf.setAttribute("position", drop.attributes.position), surf.setIndex(drop.index), surf.instanceCount = SURF;
  surf.setAttribute("aC", new THREE.InstancedBufferAttribute(Float32Array.from({ length: SURF * 4 }, (_, i) => surfSpots[(i >> 2) % SPOTS][i % 4]), 4));
  surf.setAttribute("aA", new THREE.InstancedBufferAttribute(dice(SURF), 4)), surf.setAttribute("aB", new THREE.InstancedBufferAttribute(dice(SURF), 4));
  const breakers = new THREE.Mesh(surf, new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uView: view }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aA, aB, aC; uniform vec2 uView; varying vec2 vC; varying vec3 vK; varying float vFar, vLit; ${LIQUID} ${TOSS}
      void main() {
        float id = aC.w * 900.0 + 13.0, life = mix(1.3, 2.9, toss(id, 5.0).y), turn = uTime / life + toss(id, 3.0).x + aB.x * 0.14, k = fract(turn), age = k * life, then = uTime - age;
        vec4 r = toss(id, floor(turn)), r2 = toss(id + 0.5, floor(turn) + 40.0);
        float l = aC.x + (aB.y - 0.5) * 1.6, z = aC.y + (r.x - 0.5) * 7.0 + (aB.z - 0.5) * 3.0, u = uFront - ${SPEED.toFixed(1)} * age - z, flat_ = ${(bed - 2).toFixed(1)} + depth(u);
        vec3 d; float back; swell(l, z, then, d, back);
        float on = smoothstep(6.0, 16.0, u) * step(chart(l, z).r, flat_ + 3.0), force = (0.35 + 0.65 * r.y * r.y) * mix(0.45, 1.0, aA.x);
        vec3 fly = vec3(-aC.z * mix(0.4, 6.5, r2.x * aA.y), mix(2.0, 12.0, force), mix(1.0, 9.0, r2.z)) * vec3(1.0, force + 0.25, force + 0.4) + (vec3(aA.z, aA.w, aB.w) - 0.5) * vec3(2.2, 2.0, 2.6);
        vec3 p = vec3(l, flat_ + d.y + 0.2, z) + fly * age; p.y -= 1.855 * age * age; p.x += chart(l, p.z).a;
        float mist = step(0.9, aB.w), size = mist > 0.5 ? mix(0.7, 2.2, aA.w) * (0.4 + k) : mix(0.05, 0.36, pow(aA.w, 4.0));
        vec4 e = viewMatrix * vec4(p, 1.0); float far = -e.z, px = uView.x * projectionMatrix[1][1] * 0.5 / max(far, 0.1); if (mist < 0.5) size = min(size, 0.012 + 0.0032 * max(far, 0.0)); float least = max(size, 0.75 / px);
        vec3 streak = mat3(viewMatrix) * vec3(fly.x, fly.y - 3.71 * age, fly.z); float pace = length(streak.xy); vec2 along = pace > 0.01 ? streak.xy / pace : vec2(0.0, 1.0); pace = mist > 0.5 ? size * 0.6 : min(pace * 0.012, size * 1.8);
        e.xy += along * position.y * (least + pace) + vec2(along.y, -along.x) * position.x * least;
        float a = on * smoothstep(0.0, 0.07, k) * (1.0 - smoothstep(0.55, 1.0, k)) * clamp(size / least, 0.22, 1.0) * smoothstep(1.5 + size * 2.0, 6.0 + size * 8.0, far);
        vC = position.xy; vK = vec3(a * (mist > 0.5 ? 0.34 : 0.9), mist, id + aA.w * 9.0); vLit = 0.92 * mix(0.72, 1.0, aB.w); vFar = far;
        gl_Position = a < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * e;
      }`,
    fragmentShader: DROP,
  }));
  breakers.frustumCulled = false, breakers.renderOrder = 3, scene.add(breakers);

  let last = null;
  const near = rocks.slice();
  return {
    uniforms, splash, height: (x, z) => surface(x - mid(z), z),
    flow(now, front_, level_, dim, cam) {
      const gap = last === null ? 9 : now - last;
      last = now, time = now, front = front_, level = level_;
      uniforms.uTime.value = now, uniforms.uFront.value = front, uniforms.uLevel.value = level, uniforms.uDim.value = dim;
      water.visible = front > SOURCE + 8, spume.visible = water.visible && front < 1040, flecks.visible = front > -90, breakers.visible = water.visible, (view.value.x = innerHeight * Math.min(2, devicePixelRatio));
      if (gap < 0 || gap > 0.5) { settle(); for (const k of knocks) k.t = -99; for (let i = 0; i < 12; i++) step(0.001); }
      else for (let rest = gap; rest > 0; rest -= 1 / 60) step(Math.min(rest, 1 / 60));
      for (const b of rocks) {
        // now deep, now shallow: a flood carries such rocks by rolling them, they do not swim
        b.sink = -b.r * (0.66 + 0.3 * Math.sin(now * 0.9 + b.seed));
        b.mesh.visible = water.visible && b.z < 470;
        b.mesh.position.set(along(course, b.z) + b.l, surface(b.l, b.z) + b.sink, b.z);
        b.mesh.rotation.x += b.turn.x * Math.min(gap, 0.05), b.mesh.rotation.y += b.turn.y * Math.min(gap, 0.05), b.mesh.rotation.z += b.turn.z * Math.min(gap, 0.05);
        b.turn.x += (1.6 - b.turn.x) * 0.012, b.turn.y *= 0.99, b.turn.z *= 0.99;
        b.far = b.mesh.visible ? b.mesh.position.distanceTo(cam.position) - b.r * 14 : 1e6;
      }
      near.sort((a, b) => a.far - b.far);
      uniforms.uRocks.value.forEach((v, i) => { const b = near[i]; v.set(b.mesh.position.x, b.mesh.position.z, b.r * 1.05, b.mesh.visible ? Math.max(0, 1 + b.sink / b.r) : 0); });
      throwUp(cam), cling(cam), tumble(cam);
    },
  };
}
