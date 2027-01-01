// Enceladus, a moon of 504 kilometres, white as fresh snow. At its south pole the ice is torn, and out of the cracks a hidden sea shoots into space. One looks down
// into such a crack, floats across it between two fountains, feels the ground quake until a new one breaks out, and rises with its grains of ice into Saturn's ring.
// Two measures: the ground is in metres. Once one has left it, everything lies round the eye, KM units to a kilometre, reckoned from the pole (y up, that is south).
import * as THREE from "three";
import { V, rand, noise, smooth, heightOf, mirror } from "./kit.js";
import { barren, broken, hung } from "./wild.js";
import { sounds, flare, tremble } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";
import { iceGround, iceStuff, plume } from "./ice.js";
import { saturnBall, airRim, diamondDust } from "./daphnis.js";
import { astronaut } from "./people.js";
import { tag } from "./extras.js";

const EYE = 1.6, KM = 0.55, MOON = 252, UP = V(0, 1, 0);
// the Sun stands low, as it does here at best; Saturn always stands on the horizon and never rises or sets
const SUN = V(0.80, 0.176, -0.60).normalize(), SAT = V(0.36, 0, -0.933).normalize();

// ---- the crack: where its middle runs and how far each of its rims stands away. The same in the shader, for there the ground is cut open
const mid = (x) => -14 + 1.6 * Math.sin(x * 0.055 + 0.6) + 0.9 * Math.sin(x * 0.17 + 2);
const half = (x, s) => 3.2 + 0.55 * Math.sin(x * 0.9 + s * 2) + 0.35 * Math.sin(x * 2.3 + s * 5.1 + 1) + 0.16 * Math.sin(x * 5.7 + s * 3);
// ---- the new one: it runs from afar towards the visitor, s from 0 to 1; at VENT the fountain breaks out
const FROM = V(19.6, 0, -41.5), TO = V(-0.2, 0, -24.3), VENT = 0.80, ALONG = TO.clone().sub(FROM), LONG = ALONG.length(), BESIDE = V(ALONG.z, 0, -ALONG.x).divideScalar(LONG);
const bend = (s) => 1.1 * Math.sin(s * 9) * (1 - s) + 0.28 * Math.sin(s * 47) + 0.12 * Math.sin(s * 113), gape = (s) => (0.30 + 0.13 * Math.sin(s * 61) + 0.08 * Math.sin(s * 137) + 0.55 * Math.exp(-(((s - VENT) / 0.022) ** 2))) * smooth(s, 0, 0.05) * smooth(s, 1, 0.94);
const onRift = (s, side) => V(FROM.x + ALONG.x * s + BESIDE.x * (side + bend(s)), 0, FROM.z + ALONG.z * s + BESIDE.z * (side + bend(s)));
const f1 = (v) => v.toFixed(4), GIVEN = `uniform float uOpen;
  float mid_(float x) { return -14.0 + 1.6 * sin(x * 0.055 + 0.6) + 0.9 * sin(x * 0.17 + 2.0); }
  float half_(float x, float s) { return 3.2 + 0.55 * sin(x * 0.9 + s * 2.0) + 0.35 * sin(x * 2.3 + s * 5.1 + 1.0) + 0.16 * sin(x * 5.7 + s * 3.0); }
  float gape_(float s) { return (0.30 + 0.13 * sin(s * 61.0) + 0.08 * sin(s * 137.0) + 0.55 * exp(-pow((s - ${f1(VENT)}) / 0.022, 2.0))) * smoothstep(0.0, 0.05, s) * smoothstep(1.0, 0.94, s) * smoothstep(0.0, 0.07, uOpen - s); }
  vec2 rift_(vec2 p) { vec2 q = p - vec2(${f1(FROM.x)}, ${f1(FROM.z)}); float s = dot(q, vec2(${f1(ALONG.x)}, ${f1(ALONG.z)})) / ${f1(LONG * LONG)}; return vec2(dot(q, vec2(${f1(BESIDE.x)}, ${f1(BESIDE.z)})) - (1.1 * sin(s * 9.0) * (1.0 - s) + 0.28 * sin(s * 47.0) + 0.12 * sin(s * 113.0)), s); }`;
// ---- what stands in the Sun's way: the shadow of every fountain on the snow, and the pale light that the lit vapour gives back. uJets: x, z, width at the ground, density
const JETS = 14, FLAT = V(SUN.x, 0, SUN.z).normalize(), SHADE = `uniform vec4 uJets[${JETS}]; uniform float uFlow, uBurst;
  float shade_(vec3 w) { float tau = 0.0; vec2 to = vec2(${f1(FLAT.x)}, ${f1(FLAT.z)}); for (int i = 0; i < ${JETS}; i++) { vec4 j = uJets[i]; vec2 q = j.xy - w.xz; float t = dot(q, to); if (t < 0.0 || j.w < 0.01) continue; float s = dot(q, vec2(-to.y, to.x)), h = max(0.0, w.y + t * ${f1(SUN.y / Math.hypot(SUN.x, SUN.z))}), wide = j.z + 0.07 * h, x = s / wide; if (abs(x) > 2.0) continue;
      float own = float(i) * 2.4; tau += j.w * exp(-x * x * 2.3) * pow(j.z / wide, 0.8) * (0.85 + 0.30 * sin(h * 0.9 - uFlow * 2.6 + own) * sin(h * 0.37 - uFlow * 1.1 + own * 1.7)) * (0.82 + 0.25 * sin(x * 8.0 + own) * sin(x * 19.0 + own * 3.0 + uFlow * 0.4)); } return exp(-tau); }
  vec3 glow_(vec3 w) { float by = max(0.0, abs(w.z - mid_(w.x)) - 3.0), d = length(w.xz - vec2(${f1(onRift(VENT, 0).x)}, ${f1(onRift(VENT, 0).z)})); return vec3(0.62, 0.78, 1.0) * (0.10 * exp(-by / 6.0) + 0.26 * uBurst / (1.0 + d * d * 0.07)); }`;
const SHADED = "{ vec3 at_w = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz; float sh = shade_(at_w); reflectedLight.directDiffuse *= sh; reflectedLight.directSpecular *= sh; totalEmissiveRadiance *= sh; reflectedLight.indirectDiffuse += diffuseColor.rgb * glow_(at_w); }";
// any stuff that stands in this light
function stood(m, uniforms, name) { const before = m.onBeforeCompile; m.onBeforeCompile = (s, gl) => (before(s, gl), Object.assign(s.uniforms, uniforms), (s.fragmentShader = `${GIVEN}\n${SHADE}\n${s.fragmentShader.replace("#include <aomap_fragment>", `#include <aomap_fragment>\n ${SHADED}`)}`)); const key = m.customProgramCacheKey(); m.customProgramCacheKey = () => `${key}-${name}`; return m; }
const HOLE = `{ float side = p.y - mid_(p.x), chip = (soft2(p * 3.0) - 0.5) * 0.5 + (soft2(p * 9.0) - 0.5) * 0.2; if (abs(side) < half_(p.x, sign(side)) + chip) discard;
  if (uOpen > 0.0) { vec2 r = rift_(p); if (r.y > 0.0 && r.y < 1.0 && abs(r.x) < gape_(r.y) * (1.0 + chip * 0.5)) discard; } }`;

// ---- a fountain. One sheet that always turns to the eye, along the way the ice flies: a cone that widens evenly, so it thins out as one over its width.
// What one sees in it is carried along and grows as it widens; its billows are lit on the side of the Sun, and it shines when the Sun stands behind it.
// each: { at, way, long, wide (at its mouth), open (tangent), thick, fresh (1: the new one), slow }
function fountains(each, { sun, time, fresh, flank = { value: 0 }, scale = 1, near = [1, 7], ball = null }) { // (ball: the moon they stand on, seen from afar; there they fade out softly instead of cutting into it)
  const n = each.length, quad = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4), b = new Float32Array(n * 4), c = new Float32Array(n * 4), ROWS = 28;
  quad.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: ROWS + 1 }, (_, i) => [-1, i / ROWS, 0, 1, i / ROWS, 0]).flat(), 3));
  quad.setIndex(Array.from({ length: ROWS }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2]).flat());
  each.forEach((e, i) => (a.set([e.at.x, e.at.y, e.at.z, e.long], i * 4), b.set([e.way.x, e.way.y, e.way.z, e.wide], i * 4), c.set([e.open, e.thick, (e.side ? 4 : 0) + (e.slow ? 2 : 0) + (e.fresh ? 1 : 0), (i * 0.618) % 1], i * 4)));
  quad.setAttribute("aAt", new THREE.InstancedBufferAttribute(a, 4)), quad.setAttribute("aWay", new THREE.InstancedBufferAttribute(b, 4)), quad.setAttribute("aOwn", new THREE.InstancedBufferAttribute(c, 4)), (quad.instanceCount = n);
  const mesh = new THREE.Mesh(quad, new THREE.ShaderMaterial({
    uniforms: { uTime: time, uFresh: fresh, uFlank: flank, uNoise: { value: filmNoise() }, uSunW: { value: sun }, uScale: { value: scale }, uNear: { value: new THREE.Vector2(...near) }, uAll: { value: 1 }, uBall: { value: ball ?? V(0, 0, 0) } }, defines: ball ? { FAR_: "" } : {}, transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true,
    vertexShader: `attribute vec4 aAt, aWay, aOwn; uniform vec3 uSunW; uniform float uScale, uFresh, uFlank; uniform vec2 uNear; varying vec4 vP, vOwn; varying float vFar, vShine, vSide; varying vec3 vW;
      void main() { float is_ = mod(aOwn.z, 2.0), on_ = step(3.5, aOwn.z), y = position.y * position.y, m = y * aWay.w * 0.0 + y * aAt.w * (is_ > 0.5 ? clamp(uFresh * 1.2, 0.0, 1.0) : on_ > 0.5 ? clamp(0.1 + uFlank * 1.2, 0.0, 1.0) : 1.0), w = aWay.w + aOwn.x * m; vec3 axis = normalize(aWay.xyz), base = (modelMatrix * vec4(aAt.xyz, 1.0)).xyz, p = base + axis * m * uScale, look = p - cameraPosition; vec3 side = normalize(cross(axis, look));
        p += side * position.x * 1.9 * w * uScale; vP = vec4(position.x * 1.9 * w, m, w, y); /* (across times width: only so do straight rays stay straight in a sheet that widens) */ vOwn = vec4(aOwn.y, mod(aOwn.z, 4.0), aOwn.w, aWay.w); vW = p; look = p - cameraPosition; vFar = length(look); float c = dot(look / vFar, uSunW); vSide = sign(dot(side, uSunW));
        // fine ice throws the light onwards, hardly back
        vShine = 0.30 + 0.10 * c + 0.75 * pow(max(c, 0.0), 6.0) + 1.5 * pow(max(c, 0.0), 40.0); vOwn.x *= (is_ > 0.5 ? uFresh : on_ > 0.5 ? uFlank : 1.0) * smoothstep(uNear.x, on_ > 0.5 ? 3.2 : uNear.y, vFar); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uTime, uAll, uScale; uniform vec3 uBall; varying vec4 vP, vOwn; varying float vFar, vShine, vSide; varying vec3 vW; ${FILM}
      float three(vec3 p) { return noise(p) * 0.52 + noise(p * 2.17 + 3.1) * 0.29 + noise(p * 4.6 + 7.3) * 0.19; }
      void main() { if (vOwn.x < 0.003) discard; float soft = 1.0;
        #ifdef FAR_
        soft = smoothstep(0.0, 26.0, length(vW - uBall) / uScale - 252.0 + 3.0); if (soft < 0.01) discard;
        #endif
        float w = vP.z, w0 = vOwn.w, seed = vOwn.z * 61.0, across = vP.x / vP.z, slow = step(1.5, vOwn.y), t = uTime * mix(1.0, 0.16, slow), l = log(w / w0) * 3.4 + vP.y / w0 * 0.02, x = across;
        // no air bends it, so every grain flies straight on: rays that spread evenly, and puffs that race up in them
        float loose = mix(smoothstep(0.0, 5.0, l), 1.0, slow); x += (noise(vec3(l * 0.9 - t * 2.1, seed, t * 0.35)) - 0.5) * mix(0.02, 0.5, slow) * loose;
        vec3 q = vec3(x * 2.1 + seed, l * (uScale < 1.0 ? 1.5 : 1.7) - t * 3.6, seed + t * 0.25); q.xy += (vec2(noise(q * 1.3 + 4.0), noise(q * 1.3 + 19.0)) - 0.5) * vec2(0.22, 0.9) * loose; float cloud = three(q), lee = three(q + vec3(0.30 * vSide, 0.12, 0.0));
        float thread = (noise(vec3(x * 6.0 + seed, t * 0.30, 2.0)) * 0.5 + noise(vec3(x * 17.0 - seed, t * 0.45, 5.0)) * 0.3 + noise(vec3(x * 41.0 + seed, t * 0.6, 8.0)) * 0.2) * (0.62 + 0.76 * noise(vec3(x * 2.4 - seed, l * 0.9 - t * 3.0, 11.0))); thread = mix(thread, 0.5, slow);
        float body = exp(-x * x * 2.3) * (uScale < 1.0 ? smoothstep(0.30, 0.74, cloud * 0.72 + thread * 0.36) : 0.10 + 0.90 * smoothstep(0.24, 0.92, cloud * 0.42 + thread * 0.72)), core = exp(-x * x * 15.0) * exp(-l * 0.55) * (0.55 + 0.6 * thread) * (1.0 - slow), pulse = 0.82 + 0.18 * sin(t * (0.5 + vOwn.z) + seed);
        float tau = (body * 1.25 + core * 1.5) * vOwn.x * pulse * pow(w0 / w, 0.80) * smoothstep(1.0, 0.45, vP.w) * smoothstep(1.9, 1.2, abs(across)) * uAll * soft, a = 1.0 - exp(-tau);
        float lit = clamp(0.80 + (cloud - lee) * 2.6, 0.28, 1.7); if (uScale > 0.9) lit *= mix(1.0, mix(0.16, 1.0, smoothstep(-9.0, 0.8, vW.y)), slow); /* down in the crack the vapour lies in the dark */
        vec3 col = mix(vec3(0.60, 0.74, 0.92), vec3(1.0, 0.985, 0.96), clamp(vShine * 0.75 * lit, 0.0, 1.0)) * vShine * lit * 1.35;
        gl_FragColor = vec4(col * a, a * 0.62);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  return mesh;
}

// ---- the grains one can still tell apart: quick ones race up in the fountains, slow ones go up in a wide arc and sink back as snow, for half a minute and more
function grains(each, { sun, time, fresh, flank, phone }) {
  const jets = each.filter((e) => !e.slow), n = phone ? 13000 : 44000, random = rand(77), at = new Float32Array(n * 3), go = new Float32Array(n * 4), own = new Float32Array(n * 3), shape = new THREE.BufferGeometry(), v = V(0, 0, 0), kin = jets.flatMap((e, i) => Array(e.fresh || e.side ? 7 : e.at.z > -40 ? 3 : 0).fill(i));
  for (let i = 0; i < n; i++) {
    const e = jets[kin[Math.floor(random() * kin.length)]], slow = i % 5 === 0, a = random() * 6.2832, r = Math.sqrt(random()) * (slow ? 0.5 : e.open * 1.25); v.copy(e.way).normalize(), (v.x += Math.cos(a) * r), (v.z += Math.sin(a) * r);
    at.set([e.at.x + Math.cos(a) * random() * e.wide * 0.7, e.at.y, e.at.z + Math.sin(a) * random() * e.wide * 0.7], i * 3), go.set([v.x, v.y, v.z, slow ? 1.4 + random() * 2.0 : 9 + random() ** 2 * 34], i * 4), own.set([random(), slow ? 1 : 0, e.fresh ? 1 : e.side ? 2 : 0], i * 3);
  }
  shape.setAttribute("position", new THREE.BufferAttribute(at, 3)), shape.setAttribute("go", new THREE.BufferAttribute(go, 4)), shape.setAttribute("own", new THREE.BufferAttribute(own, 3));
  const points = new THREE.Points(shape, new THREE.ShaderMaterial({ uniforms: { uTime: time, uFresh: fresh, uFlank: flank, uSunW: { value: sun }, uHigh: { value: 900 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 go; attribute vec3 own; uniform vec3 uSunW; uniform float uTime, uHigh, uFresh, uFlank; varying float vLit;
      void main() { float slow = own.y, life = mix(5.0, 2.0 * go.w / 0.113 * 1.05, slow), k = fract(uTime / life + own.x), t = k * life; vec3 w = position + go.xyz * go.w * t; w.y -= 0.0565 * t * t * slow; vec3 to = w - cameraPosition; float d = length(to), px = mix(0.030, 0.017, slow) * (0.4 + 1.6 * fract(own.x * 37.0)) * projectionMatrix[1][1] * uHigh * 0.5 / d, c = max(dot(to / d, uSunW), 0.0);
        vLit = min(1.0, px * px) * (0.10 + 1.5 * pow(c, 6.0) + 3.0 * pow(c, 50.0)) * smoothstep(0.0, 0.03, k) * smoothstep(1.0, 0.7, k) * smoothstep(0.6, 2.5, d) * (own.z > 1.5 ? uFlank : own.z > 0.5 ? step(0.05, uFresh) : 1.0) * mix(1.0, 0.55 + 0.9 * pow(0.5 + 0.5 * sin(uTime * (1.0 + own.x * 3.0) + own.x * 90.0), 6.0), slow);
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); gl_PointSize = clamp(px * 1.5, 1.4, 6.0); if (vLit < 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: "varying float vLit; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.95, 0.975, 1.0) * vLit * exp(-r * r * 2.6) * max(0.0, 1.0 - r), 1.0);\n#include <colorspace_fragment>\n}" }));
  points.frustumCulled = false;
  return points;
}

// ---- the walls of a crack: beds and ledges, great broken faces, narrower and narrower downwards. The ice lets the light seep in from above: white, then blue, then dark
export function walls({ from, to, step, rows, depth, place, stuff }) {
  const cols = Math.round((to - from) / step), pos = [], deep = [], fresh = [], index = [];
  for (const side of [-1, 1]) {
    const first = pos.length / 3;
    for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) { const u = from + (i / cols) * (to - from), d = (j / rows) ** 1.6 * depth, p = place(u, side, d); pos.push(p.x, p.y, p.z), deep.push(d), fresh.push(0.25 + 0.6 * smooth(noise(u / 3.1 + side * 9, d / 2.4), 0.45, 0.7) * smooth(d, 0.3, 1.5)); }
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const a = first + i * (rows + 1) + j, b = a + rows + 1; side > 0 ? index.push(a, a + 1, b, b, a + 1, b + 1) : index.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setIndex(index), g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("deep", new THREE.Float32BufferAttribute(deep, 1)), g.setAttribute("fresh", new THREE.Float32BufferAttribute(fresh, 1)), g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, stuff); mesh.frustumCulled = false, mesh.receiveShadow = true;
  return mesh;
}
export function wallStuff(tiles, light, sink) {
  const m = iceStuff(tiles, light, { bed: true, glass: 0.85, fresh: true, wall: true }), before = m.onBeforeCompile; m.side = THREE.DoubleSide;
  m.onBeforeCompile = (s, gl) => {
    before(s, gl), (s.vertexShader = "attribute float deep; varying float vDeep;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vDeep = deep;"));
    s.fragmentShader = "varying float vDeep;\n" + s.fragmentShader.replace("diffuseColor.rgb = ice;", `// laid down year after year: clear beds and beds white with bubbles, warped a little; through them run healed cracks, steep and bright. Rime grows where the warm vapour meets the cold rim
        float lie = vOb.y * 1.25 + (noise(vOb * 0.16) - 0.5) * 3.4 + (noise(vOb * 0.9 + 4.0) - 0.5) * 0.45, bed1 = noise(vec3(lie, 3.0, 7.0)), bed2 = noise(vec3(lie * 5.3, 9.0, 1.0)), white_ = smoothstep(0.50, 0.58, bed1 * 0.72 + bed2 * 0.28);
        float cut1 = abs(fract(dot(p1, vec3(0.34, 0.075, 0.21)) + (noise(p1 * 0.45 + 11.0) - 0.5) * 0.42 + (noise(p1 * 2.1) - 0.5) * 0.05) - 0.5), cut2 = abs(fract(dot(p2, vec3(0.47, -0.16, 0.30)) + (noise(p2 * 0.6 + 27.0) - 0.5) * 0.36) - 0.5), seam = smoothstep(0.014, 0.002, cut1) * smoothstep(0.42, 0.60, noise(p1 * 0.5 + 5.0)) + 0.22 * smoothstep(0.10, 0.0, cut1) * smoothstep(0.45, 0.7, noise(p1 * 1.3)) + 0.45 * smoothstep(0.020, 0.0, cut2) * smoothstep(0.46, 0.62, noise(p2 * 0.7 + 15.0)); /* whole planes of breakage, steep, now and then healed so well that they vanish */ float hoar = smoothstep(1.5, 0.1, vDeep + (mid_ - 0.5) * 2.2 + (fine_ - 0.5) * 1.1);
        ice = mix(mix(vec3(0.20, 0.33, 0.41), vec3(0.72, 0.80, 0.84), white_ * (0.75 + 0.25 * bed2)), ice, 0.30 + 0.25 * open_); ice = mix(ice, vec3(0.90, 0.95, 0.97), clamp(seam * 0.75, 0.0, 0.85)); ice = mix(ice, vec3(0.93, 0.945, 0.96) * mix(1.0, grain.w, 0.5), hoar * 0.85); clear_ = (1.0 - white_ * 0.75) * (1.0 - hoar) * 0.9;
        diffuseColor.rgb = ice;`).replace("#include <aomap_fragment>", `{ float k = vDeep / ${sink.toFixed(1)}; reflectedLight.directDiffuse *= mix(0.25, 1.0, exp(-k * 2.5)); reflectedLight.indirectDiffuse *= exp(-k * 1.6);
      totalEmissiveRadiance += uDay * exp(-k * vec3(4.6, 1.75, 1.05)) * vec3(0.050, 0.092, 0.120) * smoothstep(0.0, 0.16, k) * (0.55 + 0.75 * white_ * bed2 + 1.5 * seam + 0.25 * mid_) * (1.0 - 0.6 * hoar) * mix(0.75, 1.25, open_); }
      #include <aomap_fragment>`);
  };
  m.customProgramCacheKey = () => `icewall-${sink}`;
  return m;
}

// ---- the moon as one sees it after leaving it: a net that is finest at the pole; the tiger stripes, ridges beyond number, hardly a crater
const STRIPES = [[-54, 62, 0.4], [-18, 74, 1.9], [17, 70, 3.1], [50, 56, 4.6]], stripeAt = ([off, long, own], k) => { const u = k * long; return [u * 0.80 + (off + 7 * Math.sin(k * 2.6 + own)) * 0.60, -u * 0.60 + (off + 7 * Math.sin(k * 2.6 + own)) * 0.80]; };
const dome = (x, z) => Math.sqrt(MOON * MOON - x * x - z * z) - MOON;
function moonBall(sun, phone) {
  const rings = phone ? 110 : 170, turns = phone ? 160 : 260, pos = [], index = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= turns; i++) { const t = Math.PI * (j / rings) ** 2.4, a = (i / turns) * 6.2832; pos.push(Math.sin(t) * Math.cos(a) * MOON, (Math.cos(t) - 1) * MOON, Math.sin(t) * Math.sin(a) * MOON); }
  for (let j = 0; j < rings; j++) for (let i = 0; i < turns; i++) { const a = j * (turns + 1) + i, b = a + turns + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setIndex(index), g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uSunW: { value: sun }, uNoise: { value: filmNoise() }, uTo: { value: SAT } }, vertexShader: "varying vec3 vO; void main() { vO = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 uSunW, uTo; varying vec3 vO; ${FILM}
      // x: how far from the nearest stripe (km), y: whether it still runs here
      vec2 stripe(vec3 p) { vec2 q = vec2(dot(p.xz, vec2(0.80, -0.60)), dot(p.xz, vec2(0.60, 0.80))); vec2 best = vec2(99.0, 0.0); vec4 off = vec4(-54.0, -18.0, 17.0, 50.0), far = vec4(62.0, 74.0, 70.0, 56.0), own = vec4(0.4, 1.9, 3.1, 4.6);
        for (int i = 0; i < 4; i++) { float k = q.x / far[i], d = abs(q.y - off[i] - 7.0 * sin(k * 2.6 + own[i]) - (noise(vec3(q.x * 0.11, float(i) * 9.0, 1.0)) - 0.5) * 3.4), on = p.y > -60.0 ? smoothstep(1.05, 0.85, abs(k)) : 0.0; if (d < best.x) best = vec2(d, on); } return best; }
      float height_(vec3 p, float foot) { float h = 0.0, f = 0.085, a = 0.52; mat3 way = mat3(0.36, 0.80, -0.48, -0.80, 0.48, 0.36, 0.48, 0.36, 0.80), spin = way; for (int i = 0; i < 9; i++) { if (f * foot > 0.7) break; vec3 q = spin * p * f + float(i) * 3.7; spin = spin * way; q += (noise(q * 0.7 + 5.0) - 0.5) * 0.8; float r = 1.0 - abs(noise(vec3(q.x * 1.6 + q.z * 0.5, q.y, q.z * 0.8 - q.x * 0.3)) * 2.0 - 1.0); h += a * (i % 2 == 0 ? r * r : noise(q)) * (1.0 - smoothstep(0.25, 0.7, f * foot)); f *= 2.03; a *= 0.56; }
        vec2 s = stripe(p); return h + s.y * (0.9 * exp(-pow((s.x - 1.9) / 1.0, 2.0)) - 1.2 * exp(-pow(s.x / 0.9, 2.0))); }
      void main() { vec3 n = normalize(vO + vec3(0.0, ${MOON.toFixed(1)}, 0.0)), n0 = n; float foot = length(fwidth(vO)) * 0.7, e = max(0.02, foot * 0.8), sun_ = dot(n0, uSunW); if (foot < 6.0) { float h = height_(vO, foot); vec3 g = vec3(height_(vO + vec3(e, 0.0, 0.0), foot), height_(vO + vec3(0.0, e, 0.0), foot), height_(vO + vec3(0.0, 0.0, e), foot)) - h; g /= e; n = normalize(n - (g - n * dot(g, n)) * 0.62); }
        float d = dot(n, uSunW), day = smoothstep(-0.05, 0.10, dot(n0, uSunW)), lit = max(d, 0.0) * day; vec2 s = stripe(vO); float blue = s.y * exp(-s.x / 3.2);
        vec3 c = mix(vec3(0.90, 0.92, 0.94), vec3(0.55, 0.76, 0.82), clamp(blue * 0.9 + 0.35 * smoothstep(0.55, 0.75, noise(vO * 0.045)), 0.0, 1.0)) * (0.90 + 0.10 * noise(vO * 0.3));
        // by night a little light from Saturn; round the stripes the glow of the fountains that stand over them
        vec3 col = c * (lit * 2.5 + 0.016 + vec3(0.110, 0.090, 0.066) * pow(max(dot(n, uTo) * 0.6 + 0.4, 0.0), 1.5)) + vec3(0.42, 0.55, 0.68) * blue * 0.10 + c * vec3(0.55, 0.70, 0.90) * s.y * exp(-s.x / 9.0) * 0.045; gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  mesh.frustumCulled = false;
  return mesh;
}

// ---- the E ring, made of nothing but this ice: a wide soft band along the horizon of the whole sky, bright only towards the Sun
function iceRing(sun) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(950, 950, 620, 96, 40, true), new THREE.ShaderMaterial({ uniforms: { uSunW: { value: sun }, uShow: { value: 0 }, uNoise: { value: filmNoise() } }, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 uSunW; uniform float uShow; varying vec3 vD; ${FILM} void main() { vec3 d = normalize(vD); float up = d.y, c = max(dot(d, uSunW), 0.0), band = exp(-abs(up) / 0.050) * 0.6 + exp(-pow(up / 0.13, 2.0)) * 0.4; band *= 0.85 + 0.3 * film4(d * vec3(3.0, 16.0, 3.0));
      gl_FragColor = vec4(mix(vec3(0.42, 0.62, 1.0), vec3(0.85, 0.92, 1.0), pow(c, 8.0)) * band * (0.014 + 0.07 * pow(c, 4.0) + 0.20 * pow(c, 22.0)) * uShow, 1.0); }` }));
  mesh.frustumCulled = false;
  return mesh;
}

// ---- a splinter of clear ice: flat faces that meet in sharp edges, longer than wide and wider than thick
export function shard(seed) {
  const random = rand(seed), long = [1, 0.17 + random() * 0.14, 0.36 + random() * 0.3], planes = Array.from({ length: 17 }, (_, i) => { const n = i < 6 ? V(i === 0 ? 1 : i === 1 ? -1 : 0, i === 2 ? 1 : i === 3 ? -1 : 0, i === 4 ? 1 : i === 5 ? -1 : 0).add(V(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(0.5)).normalize() : V((random() - 0.5) * 1.2, (random() - 0.5) * 2, random() - 0.5).normalize(); return { n, d: Math.hypot(n.x * long[0], n.y * long[1], n.z * long[2]) * (0.66 + random() * 0.3), on: [] }; }), pos = [], nor = [], a = V(0, 0, 0), b = V(0, 0, 0);
  for (let i = 0; i < 17; i++) for (let j = i + 1; j < 17; j++) for (let k = j + 1; k < 17; k++) { const [p, q, r] = [planes[i], planes[j], planes[k]], det = p.n.dot(a.crossVectors(q.n, r.n)); if (Math.abs(det) < 1e-4) continue; const v = a.clone().multiplyScalar(p.d).addScaledVector(b.crossVectors(r.n, p.n), q.d).addScaledVector(b.crossVectors(p.n, q.n), r.d).divideScalar(det); if (planes.every((o) => o.n.dot(v) < o.d + 1e-5)) p.on.push(v), q.on.push(v), r.on.push(v); }
  for (const { n, on } of planes) { if (on.length < 3) continue; const mid = on.reduce((m, v) => m.add(v), V(0, 0, 0)).divideScalar(on.length), u = on[0].clone().sub(mid).normalize(), w = n.clone().cross(u), turn = (v) => Math.atan2(b.copy(v).sub(mid).dot(w), b.dot(u)); on.sort((p, q) => turn(p) - turn(q)); for (let i = 1; i < on.length - 1; i++) for (const v of [on[0], on[i], on[i + 1]]) pos.push(v.x, v.y, v.z), nor.push(n.x, n.y, n.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); return g;
}
// One sees through it: bent, a little split into colours, the dark sky, the lit snow and, when a face stands right, the Sun itself. Torn places are white
export const glassIce = (sun, power = 1) => new THREE.ShaderMaterial({ uniforms: { uSunW: { value: sun }, uNoise: { value: filmNoise() } }, transparent: true, premultipliedAlpha: true,
  vertexShader: "varying vec3 vN, vW, vO; varying float vMilk; void main() { mat3 m = mat3(instanceMatrix); float size = length(m[0]); vN = m * normal / size; vO = position * size * 1.4 + float(gl_InstanceID) * 3.7; vMilk = fract(float(gl_InstanceID) * 0.618); vec4 w = instanceMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `uniform vec3 uSunW; varying vec3 vN, vW, vO; varying float vMilk; ${FILM}
    vec3 round_(vec3 d) { float c = max(dot(d, uSunW), 0.0); return vec3(1.0, 0.97, 0.92) * (pow(c, 420.0) * 42.0 + pow(c, 36.0) * 2.6 + pow(c, 5.0) * 0.34) + vec3(0.42, 0.50, 0.60) * smoothstep(0.02, -0.25, d.y) * (0.45 + 0.55 * c) + vec3(0.05, 0.075, 0.11); }
    void main() { vec3 v = normalize(vW - cameraPosition), n = normalize(vN); n = normalize(n + (vec3(noise(vO * 9.0), noise(vO * 9.0 + 7.0), noise(vO * 9.0 + 15.0)) - 0.5) * 0.16); float face = max(0.02, -dot(v, n)), rim = 0.035 + 0.965 * pow(1.0 - face, 5.0);
      vec3 through = vec3(round_(refract(v, n, 0.772)).r, round_(refract(v, n, 0.763)).g, round_(refract(v, n, 0.752)).b), in_ = vO + v * 0.10;
      float flaw = smoothstep(0.035, 0.0, abs(noise(in_ * vec3(5.0, 3.0, 6.0)) - 0.5)) * smoothstep(0.45, 0.6, noise(in_ * 2.0 + 9.0)), bubbles = smoothstep(0.52, 0.75, noise(in_ * 4.0 + 3.0) * 0.6 + noise(in_ * 13.0) * 0.4), milk = clamp(smoothstep(0.55, 0.95, vMilk) * 0.7 + bubbles * 0.5, 0.0, 0.9), l = dot(n, uSunW);
      vec3 white = vec3(0.80, 0.88, 0.95) * (max(l, 0.0) * 2.0 + 0.55 * pow(max(dot(v, uSunW), 0.0), 2.0) + 0.16), c = mix(through * vec3(0.80, 0.93, 1.0), white, milk) + white * flaw * 0.8; c = mix(c, round_(reflect(v, n)), rim);
      float a = clamp(0.42 + milk * 0.5 + rim * 0.5 + flaw * 0.4, 0.0, 1.0) * smoothstep(0.25, 0.9, length(vW - cameraPosition)); gl_FragColor = vec4(c * a * ${f1(power)}, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });

// ---- the wave of snow: what the outburst throws out flat. Nothing slows it down and hardly anything pulls it back, so it comes as one wall, low over the ground
export function surge({ scene, sun, at, phone, power = 1 }) {
  const n = phone ? 5000 : 15000, puffs = phone ? 90 : 150, random = rand(91), go = new Float32Array((n + puffs) * 3), own = new Float32Array((n + puffs) * 3), shape = new THREE.BufferGeometry();
  for (let i = 0; i < n + puffs; i++) { const a = random() * 6.2832, big = i < puffs, v = (big ? 2.2 + random() * 1.6 : 1.5 + 3.4 * random() ** 1.6) * (0.72 + 0.56 * noise(Math.cos(a) * 3 + 7, Math.sin(a) * 3 + 2)); go.set([Math.cos(a) * v, (big ? 0.05 : 0.10) + random() * 0.24, Math.sin(a) * v], i * 3), own.set([random(), random() * 0.7, big ? 1 : 0], i * 3); }
  shape.setAttribute("position", new THREE.BufferAttribute(go, 3)), shape.setAttribute("own", new THREE.BufferAttribute(own, 3));
  const since = { value: -1 }, high = { value: 900 }, points = new THREE.Points(shape, new THREE.ShaderMaterial({ uniforms: { uSince: since, uHigh: high, uSunW: { value: sun }, uAt: { value: at }, uNoise: { value: filmNoise() } }, transparent: true, depthWrite: false, premultipliedAlpha: true,
    vertexShader: `attribute vec3 own; uniform float uSince, uHigh; uniform vec3 uAt, uSunW; varying float vLit, vBig, vSeed;
      void main() { float t = max(0.0, uSince - own.y); vec3 w = uAt + vec3(position.x * t, 0.10 + position.y * t - 0.0565 * t * t, position.z * t); w.y = max(w.y, uAt.y - 0.25); vec3 to = w - cameraPosition; float d = length(to), px = mix(0.016 + 0.03 * own.x * own.x, 0.5 + 0.42 * t, own.z) * projectionMatrix[1][1] * uHigh * 0.5 / d, c = max(dot(to / d, uSunW), 0.0);
        vBig = own.z, vSeed = own.x * 37.0, vLit = smoothstep(0.0, 0.3, t) * (0.30 + 0.9 * pow(c, 3.0) + 1.5 * pow(c, 24.0)) * mix(min(1.0, px * px) * exp(-t / 9.0) * smoothstep(0.3, 1.2, d), 0.55 * exp(-t / 3.6) * smoothstep(0.8, 3.5, d), own.z); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); gl_PointSize = clamp(px, 1.4, mix(7.0, uHigh * 0.42, own.z)); if (uSince < 0.0 || vLit < 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying float vLit, vBig, vSeed; uniform float uSince; ${FILM} void main() { vec2 q = (gl_PointCoord - 0.5) * 2.0; float r = length(q), a = vBig > 0.5 ? pow(max(0.0, 1.0 - r), 1.4) * smoothstep(0.25, 0.75, noise(vec3(q * 1.7 + vSeed, uSince * 0.25)) * 0.65 + noise(vec3(q * 5.0 - vSeed, uSince * 0.4)) * 0.35) : exp(-r * r * 2.5) * max(0.0, 1.0 - r); gl_FragColor = vec4(vec3(0.86, 0.93, 1.0) * a * vLit * ${f1(power)}, a * min(vLit, 1.0) * mix(0.3, 0.75, vBig));
      #include <colorspace_fragment>
    }` }));
  points.frustumCulled = false, points.renderOrder = 6, scene.add(points); return { points, high, set: (t) => ((since.value = t), (points.visible = t >= 0)) };
}

// ---- what the wave leaves on the helmet: small six-armed crystals along the rim of the glass. They grow, and go again, for the glass is warm and there is no air
function rime({ scene, sun }) {
  const random = rand(63), n = 190, quad = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4), b = new Float32Array(n * 2); quad.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)), quad.setIndex([0, 1, 2, 0, 2, 3]), (quad.instanceCount = n);
  for (let i = 0; i < n; i++) { const w = (i / n) * 6.2832 + random() * 0.3, k = 1.07 - random() ** 1.7 * 0.34, c = Math.cos(w), s = Math.sin(w), r = k / Math.pow(Math.abs(c) ** 4 + Math.abs(s) ** 4, 0.25); a.set([c * r, s * r, 0.005 + random() ** 4 * 0.034, random() * 1.05], i * 4), b.set([random() * 1.6, random()], i * 2); }
  quad.setAttribute("aAt", new THREE.InstancedBufferAttribute(a, 4)), quad.setAttribute("aOwn", new THREE.InstancedBufferAttribute(b, 2));
  const since = { value: -1 }, glare = { value: 0 }, mesh = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: { uSince: since, uGlare: glare, uWide: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: "attribute vec4 aAt; attribute vec2 aOwn; uniform float uSince, uWide; varying vec2 vQ; varying float vGrow, vOwn; void main() { float t = uSince - aOwn.x, size = aAt.z * 1.15, c = cos(aAt.w), s = sin(aAt.w); vGrow = smoothstep(0.0, 1.6, t) * smoothstep(13.0 - aOwn.y * 5.0, 5.0, t); vQ = position.xy, vOwn = aOwn.y; vec2 p = mat2(c, s, -s, c) * position.xy * size; gl_Position = vec4(aAt.xy + vec2(p.x / max(uWide, 0.001), p.y) / max(1.0, 1.0 / uWide), 0.0, 1.0); if (vGrow <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }",
    fragmentShader: `uniform float uGlare; varying vec2 vQ; varying float vGrow, vOwn; void main() { float r = length(vQ), w = atan(vQ.y, vQ.x), sector = 1.0471976, which = floor(w / sector + 0.5), far_ = 0.45 + 0.55 * fract(sin(which * 12.9 + vOwn * 78.2) * 437.5); r /= far_; w = abs(mod(w + sector * 0.5, sector) - sector * 0.5); vec2 p = vec2(cos(w), sin(w)) * r; float soft = 0.16, arm = smoothstep(0.035 + soft, 0.010, p.y) , gap = 0.15 + 0.05 * vOwn, k = clamp(floor((p.x - p.y * 0.577) / gap + 0.5), 1.0, 5.0), root = k * gap, reach = 0.36 * (1.0 - root) * (0.6 + 0.5 * fract(vOwn * 7.0 + k * 0.37));
      vec2 q = p - vec2(root, 0.0), way = vec2(0.5, 0.866); float along = clamp(dot(q, way), 0.0, reach), twig = smoothstep(0.022 + soft, 0.006, length(q - way * along)), plate = smoothstep(0.20, 0.10, r * cos(w)); float a = max(max(arm, twig), plate * 0.5) * smoothstep(vGrow, vGrow - 0.12, r) * (0.65 + 0.35 * sin(r * 40.0 + vOwn * 9.0)); gl_FragColor = vec4(mix(vec3(0.55, 0.72, 0.95), vec3(1.0, 0.97, 0.92), uGlare) * a * (0.10 + 0.22 * uGlare) * (0.35 + 0.65 * vOwn), 1.0); }` }));
  mesh.frustumCulled = false, mesh.renderOrder = 10, scene.add(mesh); return { mesh, set: (t, shine, wide) => ((since.value = t), (glare.value = shine), (mesh.material.uniforms.uWide.value = wide), (mesh.visible = t >= 0 && t < 15)) };
}

// ---- grains that race past as one is carried up: short strokes, just as long as they move while one picture lasts
function rush(sun, phone) {
  const n = phone ? 700 : 1700, random = rand(19), quad = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4); quad.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)), quad.setIndex([0, 1, 2, 0, 2, 3]), (quad.instanceCount = n);
  for (let i = 0; i < n; i++) a.set([random() * 6.2832, 0.9 + 9 * random() ** 1.3, random() * 30, random()], i * 4);
  quad.setAttribute("aOwn", new THREE.InstancedBufferAttribute(a, 4)); const run = { value: 0 }, fast = { value: 0 }, show = { value: 0 };
  const mesh = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: { uRun: run, uFast: fast, uShow: show, uSunW: { value: sun } }, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: "attribute vec4 aOwn; uniform float uRun, uFast, uShow; uniform vec3 uSunW; varying vec2 vQ; varying float vLit; void main() { float y = mod(aOwn.z - uRun * (0.75 + 0.5 * aOwn.w), 30.0) - 15.0; vec3 p = vec3(cos(aOwn.x) * aOwn.y, y, sin(aOwn.x) * aOwn.y); float d = length(p), size = max(0.0035 + 0.010 * aOwn.w * aOwn.w, d * 0.0011); vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), p)), up = vec3(0.0, 1.0, 0.0); if (uFast < 1.0) up = normalize(cross(p, side)); float c = max(dot(p / d, uSunW), 0.0); vLit = uShow * (0.30 + 2.2 * pow(c, 4.0)) * smoothstep(0.7, 1.8, d) * smoothstep(15.0, 11.0, abs(y)) * (0.4 + 0.6 * aOwn.w); vQ = position.xy; p += side * position.x * size + up * position.y * (size + uFast * 0.0075); gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.0); if (uShow < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }",
    fragmentShader: "varying vec2 vQ; varying float vLit; void main() { float a = exp(-vQ.x * vQ.x * 2.5) * (1.0 - vQ.x * vQ.x) * smoothstep(1.0, 0.3, abs(vQ.y)); gl_FragColor = vec4(vec3(0.90, 0.96, 1.0) * a * vLit, 1.0); }" }));
  mesh.frustumCulled = false, (mesh.renderOrder = 11); return { mesh, set: (r, v, k) => ((run.value = r), (fast.value = v), (show.value = k), (mesh.visible = k > 0.01)) };
}

// ---- Saturn's rings from their dark side, with the Sun behind them (in thousands of kilometres). Where the ice lies thick no light comes through; where it is as fine as smoke, it shines.
// Far outside lies the widest ring of all: bluish, soft, and brightest where Enceladus feeds it
function allRings(sun) {
  const me = SAT.clone().multiplyScalar(-238), mesh = new THREE.Mesh(new THREE.PlaneGeometry(1040, 1040).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uSunW: { value: sun }, uShow: { value: 0 }, uNoise: { value: filmNoise() }, uMe: { value: me } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true,
    vertexShader: "varying vec3 vO, vW; void main() { vO = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform vec3 uSunW, uMe; uniform float uShow; varying vec3 vO, vW; ${FILM}
      float fine(float r, float f, float foot) { return (noise(vec3(r * f, f * 0.31, 2.0)) - 0.5) * (1.0 - smoothstep(0.25, 0.8, foot * f)); }
      float band(float r, float a, float b, float s) { return smoothstep(a - s, a + s, r) * smoothstep(b + s, b - s, r); }
      void main() { float r = length(vO.xz), foot = fwidth(r), s = max(0.12, foot * 0.7); vec3 v = normalize(vW - cameraPosition); float c = max(dot(v, uSunW), 0.0);
        float grain_ = 1.0 + fine(r, 0.55, foot) * 0.9 + fine(r, 1.7, foot) * 1.0 + fine(r, 4.3, foot) * 0.9;
        float C = band(r, 74.6, 92.0, s) * (0.30 + 0.25 * smoothstep(74.0, 92.0, r)), B = band(r, 92.0, 117.5, s) * (0.05 + 0.10 * smoothstep(0.52, 0.66, noise(vec3(r * 0.42, 4.0, 4.0)))), gap = band(r, 117.5, 122.2, s) * 0.62, A = band(r, 122.2, 136.8, s) * 0.30 * (1.0 - 0.8 * band(r, 133.4, 133.75, s));
        float solid = (C + B + gap + A) * grain_, cover = band(r, 74.6, 92.0, s) * 0.25 + band(r, 92.0, 117.5, s) * 0.96 + gap * 0.3 + band(r, 122.2, 136.8, s) * 0.65;
        float F = exp(-pow((r - 140.2) / max(0.35, foot), 2.0)) * 1.5, G = smoothstep(165.5, 167.6, r) * exp(-max(0.0, r - 167.6) / 3.2) * 0.13, E = (r < 238.0 ? exp(-(238.0 - r) / 30.0) : exp(-(r - 238.0) / 42.0)) * smoothstep(390.0, 290.0, r) * smoothstep(150.0, 185.0, r); E *= min(1.25, 0.24 / max(abs(v.y), 0.02)); /* a thin sheet: the steeper one looks through it, the fainter */
        // near the moon the young ice still lies in clouds and drawn-out veils
        vec3 to = vO - uMe; float turn = atan(vO.z * uMe.x - vO.x * uMe.z, dot(vO.xz, uMe.xz)), near_ = exp(-dot(to.xz, to.xz) / 900.0), tail = exp(-abs(turn) * 2.2) * exp(-pow((r - 238.0 - turn * 9.0) / 11.0, 2.0)) * (0.55 + 0.9 * film4(vec3(turn * 5.0, r * 0.11, 3.0)));
        float ahead = 0.30 + 0.70 * pow(c, 5.0), dark = dot(vO, uSunW) < 0.0 ? smoothstep(58.5, 61.5, length(vO - uSunW * dot(vO, uSunW))) : 1.0;
        vec3 col = vec3(1.0, 0.82, 0.60) * solid * (0.34 + 0.42 * ahead) + vec3(1.0, 0.93, 0.82) * (F + G) * ahead * 1.3 + vec3(0.46, 0.66, 1.0) * (E * 0.34 + near_ * 0.42 + tail * 0.26) * ahead; col *= mix(0.03, 1.0, dark);
        gl_FragColor = vec4(col * uShow, cover * uShow);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); mesh.frustumCulled = false; return mesh;
}

const CROSSING = { x: -3.6, z: -20.4, yaw: -0.32, pitch: 0.10, fov: 80 }, NEAR = V(-7, 0, -8.6), OVER = V(-3.6, 0, -20.4), RISE = { x: -3.6, z: -20.4, yaw: -0.86, pitch: 0.20, fov: 76 }, CROSS = [3.4, 13]; // (the hop: when it starts and how long it lasts. 13 seconds, 2.4 metres high: just what so small a pull allows)
// the visitor's own body, as one sees it on looking down: arms, knees, boots
export function ownBody(phone) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), turn = new THREE.Euler(), at = V(0, 0, 0), size = V(1, 1, 1);
  const self = astronaut({ hands: [[-0.50, 1.16, 0.44], [0.50, 1.12, 0.46]], elbows: [[-0.47, 1.22, 0.10], [0.47, 1.22, 0.10]], knees: [[-0.16, 0.55, 0.15], [0.15, 0.53, 0.12]], feet: [[-0.20, 0.14, 0.46], [0.18, 0.09, 0.36]], pack: false, boot: 0x8b919a, crease: 1.7, step: phone ? 0.017 : 0.014 });
  for (const [x, y, z] of [[-0.20, 0.14, 0.46], [0.18, 0.09, 0.36]]) { // soles of dark rubber, straps over the instep, a ring at the ankle, and snow that still sticks to the toes
    const dark = new THREE.MeshStandardMaterial({ color: 0x33373d, roughness: 0.8 }), web_ = new THREE.MeshStandardMaterial({ color: 0x4c525b, roughness: 0.7 }), ring = new THREE.MeshStandardMaterial({ color: 0xa3a9b1, roughness: 0.35, metalness: 0.9 }), powder = new THREE.MeshStandardMaterial({ color: 0xf2f6fa, roughness: 0.95 }), foot = new THREE.Shape(); foot.absarc(0, 0.155, 0.080, 0, Math.PI), foot.absarc(0, -0.045, 0.070, Math.PI, Math.PI * 2);
    const sole = new THREE.Mesh(new THREE.ExtrudeGeometry(foot, { depth: 0.026, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, curveSegments: 20 }), dark); sole.rotation.x = Math.PI / 2, sole.position.set(x, y - 0.068, z), self.add(sole);
    for (const [dz, r] of [[0.035, 0.068], [0.095, 0.064]]) { const strap = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0085, 8, 40), web_); strap.scale.z = 1.9, strap.position.set(x, y - 0.026, z + dz), self.add(strap); }
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.094, 0.011, 10, 44), ring); cuff.rotation.x = Math.PI / 2, cuff.position.set(x, y + 0.075, z), self.add(cuff);
    const dust_ = new THREE.InstancedMesh(broken(77, 2), powder, 70), own = rand(Math.round(x * 100) + 50); for (let i = 0; i < 70; i++) { const a = (own() - 0.5) * 2.2, l = 0.05 + own() ** 0.6 * 0.15, s = 0.004 + own() ** 3 * 0.014, r = l > 0.15 ? 0.060 * Math.sqrt(Math.max(0, 1 - ((l - 0.15) / 0.062) ** 2)) : 0.060; dust_.setMatrixAt(i, m.compose(at.set(x + Math.sin(a) * r, y - 0.028 + Math.cos(a) * r, z + l), q.setFromEuler(turn.set(own() * 6, own() * 6, 0)), size.set(s, s * 0.6, s))); } self.add(dust_); }
  self.scale.setScalar(0.95), (self.visible = false), self.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = true)); return self;
}

export const enceladusjets = {
  id: "enceladusjets", gravity: 0.113, push: 1.3, speed: 2.2, reach: 40, pitch: 0.24, look: V(30, 40, -80),
  turning: true, still: true, spare: true, linger: [17, 15, 20, 25, 58], hush: [0, 0, 9, 8.5, 17], blocks: [], spots: [[-5, -8.6, 3.5], [-13, -8, 3.5], [1.5, -7.6, 3], [2.5, -21.5, 3], [-9, -23, 3]],
  shots: [{ x: 0, z: 4, yaw: -0.62, pitch: 0.26 }, { x: -2, z: -6.5, yaw: -0.80, pitch: 0.32 }, { x: -10, z: -8.9, yaw: -0.95, pitch: -0.42 }, { x: OVER.x, z: OVER.z, yaw: -0.86, pitch: 0.12 }, { x: OVER.x, z: OVER.z, yaw: -0.80, pitch: 0.0 }, RISE],
  tourShots: [{ x: -2, z: -6.5, yaw: -0.80, pitch: 0.36, fov: 80 }, { x: -10, z: -8.9, yaw: -0.95, pitch: -0.42, fov: 78 }, CROSSING, { x: OVER.x, z: OVER.z, yaw: -0.80, pitch: 0.0, fov: 74 }, RISE],
  height: heightOf({ seed: 733, rough: 0.42, bumps: 0, hills: 16, radius: 252000, shape: (x, z, h) => {
    const d = Math.abs(z - mid(x)), calm = smooth(d, 3, 9); // two banks of broken ice stand along the crack; far off lie the ridges of the other stripes
    return h * (0.35 + 0.65 * calm) + 0.75 * Math.exp(-(((d - 6.8) / 2.6) ** 2)) * (0.35 + noise(x / 5, z / 5) * 0.9) + 2.4 * smooth(noise(x / 34 + 9, z / 34), 0.5, 0.9) * smooth(Math.hypot(x, z + 14), 34, 80) + 26 * Math.exp(-(((d - 230) / 60) ** 2)) * (0.4 + noise(x / 60, z / 60));
  } }),
  text: {
    de: { title: "Enceladus: Zwischen den Geysiren", landing: "Du landest am Südpol von Enceladus. Unter deinen Füßen liegt ein verborgenes Meer, und es schießt ins All.", note: "Rund −200 °C. In den Rissen ist es viel wärmer.", jumped: "Fast schwerelos: Mit voller Kraft kämst du hier vierzig Meter hoch.",
      spots: [["Die Geysire", "Aus Rissen im Eis schießen Wasserdampf und Eiskörnchen, mit rund 400 Metern pro Sekunde. Das ist schneller als der Schall bei uns."], ["Der Abgrund", "Schau hinunter. Der Riss reicht wohl kilometertief, bis zum salzigen Wasser. Dort unten könnte es alles geben, was einfaches Leben braucht."], ["Der Sprung", "Und jetzt spring hinüber. Du wiegst hier nur etwa ein Kilo. Ein kleiner Hüpfer genügt, und du schwebst."], ["Das Beben", "Spürst du das? Saturn knetet diesen Mond bei jeder Runde durch. Gleich reißt das Eis auf."], ["Der Ring", "Stell dir vor, du fliegst mit den Eiskörnern hinauf. Die meisten fallen als Schnee zurück. Der Rest bildet einen eigenen Ring um Saturn."]] },
    en: { title: "Enceladus: between the geysers", landing: "You touch down at the south pole of Enceladus. Beneath your feet lies a hidden sea, and it shoots into space.", note: "About −200 °C. Inside the cracks it is much warmer.", jumped: "Almost weightless: with all your strength you would get forty metres high here.",
      spots: [["The geysers", "Water vapour and grains of ice shoot out of cracks in the ice at about 400 metres a second. That is faster than sound travels at home."], ["The abyss", "Look down. The crack probably reaches kilometres deep, to the salty water. Down there could be everything that simple life needs."], ["The leap", "And now leap across. Here you weigh only about a kilogram. A little hop is enough, and you float."], ["The quake", "Do you feel that? Saturn kneads this moon on every round. Any moment the ice will tear open."], ["The ring", "Imagine flying up with the grains of ice. Most of them fall back as snow. The rest form a ring of their own round Saturn."]] },
  },
  build(ctx) {
    const { scene, height, phone, renderer, quiet, camera } = ctx, random = rand(57), loud = sounds(quiet), time = { value: 0 }, open = { value: 0 }, fresh = { value: 0 }, one = { value: 1 }, sun = SUN.clone();
    const jetsAt = Array.from({ length: JETS }, () => new THREE.Vector4(0, 0, 1, 0)), flank = { value: 0 }, lit = { uJets: { value: jetsAt }, uFlow: time, uBurst: { value: 0 } };
    const light = { sun: { value: sun }, day: one, tint: { value: new THREE.Color(1, 1, 1) } }; RISE.fov = phone ? 90 : 76, CROSSING.fov = phone ? 92 : 80;
    const near = (x, z) => Math.abs(z - mid(x)), byRift = (x, z) => { const s = ((x - FROM.x) * ALONG.x + (z - FROM.z) * ALONG.z) / (LONG * LONG); return s < -0.05 || s > 1.05 ? 99 : Math.abs((x - FROM.x) * BESIDE.x + (z - FROM.z) * BESIDE.z - bend(s)); };
    const floor = iceGround({ renderer, phone, light, young: true, given: `${GIVEN}\n${SHADE}`, hole: HOLE, shade: SHADED, uniforms: { uOpen: open, ...lit }, rubble: (p) => `0.34 * exp(-pow((abs(${p}.y - mid_(${p}.x)) - 5.2) / 1.9, 2.0))`,
      tinge: "{ float by = abs(p.y - mid_(p.x)) - 3.2; c = mix(c, c * vec3(0.66, 0.88, 0.98), clamp(exp(-by / 1.7) * 0.8 + 0.45 * smoothstep(0.56, 0.74, many2(p * 0.05 + 70.0)), 0.0, 1.0)); }" });
    const place = barren(ctx, { sun, light: 0, fill: [0xb9cbe6, 0x8296b4, 0.34], maps: { base: [214, 220, 228], spread: 16, stones: 0, pits: 0, seed: 735 }, rocks: 0xffffff, jagged: true, big: 3.4, many: 0.7, half: phone ? 700 : 1000, relief: floor.options, keepStones: (x, z, s) => near(x, z) > 4.6 + s && byRift(x, z) > 1.3 + s });
    floor.lay({ scene, land: place.land, height });
    const low = height.surface ?? height, sky = scene.children.find((o) => o.children.some((c) => c.renderOrder === -2)), tiles = floor.tiles, m = new THREE.Matrix4(), q = new THREE.Quaternion(), turn = new THREE.Euler(), size = V(1, 1, 1), at = V(0, 0, 0);
    const lamp = new THREE.DirectionalLight(0xfffaf2, 4.4); lamp.castShadow = true, lamp.shadow.mapSize.setScalar(phone ? 1024 : 2048), Object.assign(lamp.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 220 }), (lamp.shadow.bias = -0.0004), (lamp.shadow.normalBias = 0.04), scene.add(lamp, lamp.target);
    const wet = { uOpen: open, ...lit }, lying = stood(iceStuff(tiles, light, { bed: true }), wet, "lit"); let kind = 0;
    scene.traverse((o) => { if (!o.isInstancedMesh) return; o.geometry.dispose(), (o.geometry = broken(2500 + kind++ * 13, kind <= 3 ? 3 : kind <= 6 ? (phone ? 6 : 9) : 2)), (o.material = lying), (o.castShadow = kind <= 6), (o.receiveShadow = true); });
    // blocks along both rims, broken off and half snowed in
    const lay = (list, detail, seed, stuff = lying) => [0, 1, 2].map((k) => { const mine = list.filter((_, i) => i % 3 === k), mesh = new THREE.InstancedMesh(broken(seed + k * 19, detail), stuff, mine.length); mine.forEach((o, i) => mesh.setMatrixAt(i, m.compose(o.at, q.setFromEuler(turn.set(o.a, o.b, o.c)), o.size))); mesh.castShadow = mesh.receiveShadow = true, mesh.frustumCulled = false, scene.add(mesh); return mesh; });
    lay(Array.from({ length: phone ? 170 : 380 }, () => { const x = random() * 130 - 50, side = random() < 0.5 ? -1 : 1, s = 0.10 + random() ** 4 * 1.05, z = mid(x) + side * (half(x, side) + 0.35 + s * 0.8 + random() ** 1.6 * 4.2); return { at: V(x, low(x, z) + s * 0.16, z), size: V(s, s * (0.55 + random() * 0.4), s * 0.9), a: random() * 0.7 - 0.35, b: random() * 6.3, c: random() * 0.7 - 0.35 }; }), phone ? 5 : 8, 2700);

    // ---- the crack and the new one
    scene.add(walls({ from: -52, to: phone ? 80 : 105, step: phone ? 0.42 : 0.21, rows: phone ? 26 : 44, depth: 30, stuff: stood(wallStuff(tiles, light, 11), wet, "lit"), place: (x, side, d) => {
      const h = half(x, side), k = smooth(d, 0, 0.9), rough = (noise(x / 5 + side * 7, d / 7) - 0.5) * 2.6 + (noise(x / 1.7 + side * 3, d / 1.1) - 0.5) * 1.15 + (noise(x / 0.55, d / 0.4 + side) - 0.5) * 0.42 + (noise(x / 0.21, d / 0.17 + side) - 0.5) * 0.15, ledge = 0.38 * smooth((d * 0.62 + noise(x / 4, side) * 1.5) % 1, 0.55, 0.95);
      const w = Math.max(0.12, (h + 0.55 - 0.5 * k) * (1 - 0.72 * (d / 30) ** 0.75) + (rough - ledge) * k * (1 - 0.5 * (d / 30))); return V(x, low(x, mid(x) + side * (h + 0.55)) - 0.06 - d, mid(x) + side * w); } }));
    const vent = onRift(VENT, 0); vent.y = low(vent.x, vent.z);
    const slit = walls({ from: 0, to: 1, step: phone ? 1 / 170 : 1 / 340, rows: phone ? 10 : 18, depth: 3.4, stuff: wallStuff(tiles, light, 1.7), place: (s, side, d) => { const g = gape(s), w = Math.max(0.01, (g + 0.10) * (1 - 0.8 * d / 3.4) + (noise(s * 60 + side, d * 2) - 0.5) * 0.22 * smooth(d, 0.05, 0.5) * smooth(g, 0, 0.2)), p = onRift(s, side * w), top = onRift(s, side * (g + 0.1)); p.y = low(top.x, top.z) - 0.05 - d; return p; } }); slit.visible = false, scene.add(slit);
    // the ground beside it heaves up, piece after piece as it runs
    const ridges = Array.from({ length: 6 }, (_, k) => {
      const cols = phone ? 40 : 76, rows = phone ? 30 : 50, pos = [], rise = [], uv = [], index = [];
      for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) { const s = (k + i / cols) / 6, t = (j / rows) * 2 - 1, side = Math.sign(t) * Math.abs(t) ** 1.4 * 2.6, d = Math.abs(side) - gape(s) * 0.7, p = onRift(s, side), lump = noise(p.x * 2.1, p.z * 2.1) * 0.5 + noise(p.x * 5.7, p.z * 5.7) * 0.32 + noise(p.x * 14, p.z * 14) * 0.18; pos.push(p.x, low(p.x, p.z) - 0.03, p.z), rise.push((0.16 + 0.75 * lump) * 0.62 * Math.exp(-((Math.max(0, d - 0.12) / 0.62) ** 1.3)) * smooth(s, 0, 0.06) * smooth(s, 1, 0.92) - 0.05 * smooth(Math.abs(side), 1.7, 2.5)), uv.push(p.x / 3, p.z / 3); }
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const a = i * (rows + 1) + j, b = a + rows + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
      const g = new THREE.BufferGeometry(), full = pos.slice(); for (let i = 0; i < rise.length; i++) full[i * 3 + 1] += rise[i]; g.setIndex(index), g.setAttribute("position", new THREE.Float32BufferAttribute(full, 3)), g.computeVertexNormals(); { const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) if (nn.getY(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i)); }
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("rise", new THREE.Float32BufferAttribute(rise, 1)), g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)), g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(rise.length * 3).fill(1), 3));
      const it = floor.patch(g); it.mesh.visible = false, scene.add(it.mesh); return it;
    });
    const slabs = Array.from({ length: phone ? 45 : 96 }, () => { const s = 0.03 + random() * 0.93, side = (random() < 0.5 ? -1 : 1) * (gape(s) + 0.10 + random() ** 1.5 * 0.7), p = onRift(s, side), k = 0.10 + random() ** 3 * 0.42; p.y = low(p.x, p.z) + 0.10 + k * 0.1; return { s, at: p, a: (random() - 0.5) * 1.5, b: random() * 6.3, c: (random() - 0.5) * 1.5, size: V(k, k * 0.42, k * 0.8) }; }), plates = lay(slabs, phone ? 4 : 6, 2900), lift = (run) => { slabs.forEach((o, i) => { const k = smooth(run - o.s, 0.0, 0.10); plates[i % 3].setMatrixAt((i / 3) | 0, m.compose(at.copy(o.at).addScaledVector(UP, (k - 1) * 0.9), q.setFromEuler(turn.set(o.a * k, o.b, o.c * k)), o.size)); }); for (const p of plates) p.instanceMatrix.needsUpdate = true; };
    lift(0);
    // what the outburst throws up falls for a long time
    for (let i = 0; i < (phone ? 42 : 90) * 8; i++) random();
    const toss = rand(311), flung = Array.from({ length: phone ? 76 : 170 }, (_, i) => { const by = i < (phone ? 10 : 18), a = toss() * 6.2832, v = 0.35 + toss() * 1.9, go = V(Math.cos(a) * v, 1.1 + toss() ** 2 * 5.5, Math.sin(a) * v); if (by) go.set(OVER.x - vent.x, 0, OVER.z - vent.z).normalize().applyAxisAngle(UP, (i % 2 ? 1 : -1) * (0.13 + toss() * 0.34)).multiplyScalar(2.0 + toss() * 1.9), (go.y = 0.35 + toss() * 0.75); // (some fly close past the visitor)
      const from = vent.clone().add(V(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4)), T = go.y / 0.0565, x = from.x + go.x * T, z = from.z + go.z * T, s = by ? 0.10 + toss() * 0.24 : 0.05 + toss() ** 3 * 0.55; return { at: from, go, T, rest: near(x, z) < 4.4 ? -60 : low(x, z) + s * 0.08, s, w: (toss() - 0.5) * 2.6, turn: V(toss() - 0.5, toss() - 0.5, toss() - 0.5).normalize() }; });
    const clear = glassIce(sun), bits = Array.from({ length: 5 }, (_, k) => { const mesh = new THREE.InstancedMesh(shard(500 + k * 7), clear, Math.ceil((flung.length - k) / 5)); mesh.frustumCulled = false, (mesh.castShadow = true), (mesh.renderOrder = 3), (mesh.visible = false), scene.add(mesh); return mesh; }), wave = surge({ scene, sun, at: vent, phone }), frost = rime({ scene, sun }), dust = plume({ scene, light, at: vent, n: phone ? 6000 : 18000, ring: 0.5 });

    // ---- the fountains
    const each = [], lean = (k) => V((random() - 0.5) * k, 1, (random() - 0.5) * k);
    for (const x of [-46, -31, -15.5, 4.5, 13, 23.5, 35, 50, 68, 90]) each.push({ at: V(x, -9, mid(x)), way: lean(0.16), long: 190 + random() * 90, wide: 0.75 + random() * 0.45, open: 0.055 + random() * 0.035, thick: 1.15 + random() * 0.8 });
    for (const x of [-7.7, -2.9]) each.push({ at: V(x, -9, mid(x) - 1.5), way: V(x < -5 ? -0.03 : 0.03, 1, 0), long: 200, wide: 0.62, open: 0.058, thick: 2.0, side: true });
    each.push({ at: vent.clone().add(V(0, -0.6, 0)), way: V(0.05, 1, -0.05), long: 210, wide: 0.42, open: 0.10, thick: 2.1, fresh: true });
    for (let i = 0; i < (phone ? 12 : 20); i++) { const x = -44 + i * (phone ? 11 : 6.6) + random() * 3; each.push({ at: V(x, -11, mid(x)), way: lean(0.3), long: 22 + random() * 8, wide: 1.9, open: 0.15, thick: 0.34, slow: true }); }
    for (let i = 0; i < (phone ? 12 : 20); i++) { const k = i / 20, x = -240 + k * 900 + random() * 30, z = -230 - 0.2 * x + (random() - 0.5) * 24; each.push({ at: V(x, -6, z), way: lean(0.18), long: 330 + random() * 160, wide: 3.0, open: 0.065, thick: 0.7 }); }
    const here = V(-3, 0, -12); each.sort((a, b) => b.at.distanceTo(here) - a.at.distanceTo(here)); // (the farthest first)
    const shady = each.filter((e) => !e.slow && e.at.z > -60 && e.at.x < 60).slice(0, JETS); shady.forEach((e, i) => jetsAt[i].set(e.at.x, e.at.z, e.wide - e.at.y * e.open, 0));
    const jets = fountains(each, { sun, time, fresh, flank }), motes = grains(each, { sun, time, fresh, flank, phone }), snow = diamondDust(scene, light, phone); scene.add(jets, motes); jets.renderOrder = 4, motes.renderOrder = 5;

    // ---- the sky: Saturn, its rings from the edge, the Sun
    const far = new THREE.Group(), across = UP.clone().cross(SAT.clone().negate()), vec = (v) => `vec3(${f1(v.x)}, ${f1(v.y)}, ${f1(v.z)})`, spot = hung(V(SAT.x, 0.02, SAT.z), 29), saturn = saturnBall(spot.radius, sun, one, UP, vec(SAT), vec(across)); saturn.position.copy(spot.at), saturn.material.uniforms.uAt.value.copy(spot.at), saturn.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, UP, SAT.clone().negate()));
    const line = new THREE.Mesh(new THREE.PlaneGeometry(spot.radius * 4.54, spot.radius * 0.012), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uFade: { value: 1 } }, vertexShader: "varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 vU; uniform float uFade; void main() { float r = abs(vU.x) * 2.27, k = 0.22 * smoothstep(1.24, 1.3, r) + 0.75 * smoothstep(1.52, 1.56, r) * (1.0 - 0.8 * smoothstep(1.94, 1.96, r) * smoothstep(2.04, 2.02, r)); k = max(k, step(r, 1.24) * 0.5) * smoothstep(2.27, 2.24, r); gl_FragColor = vec4(vec3(0.93, 0.80, 0.62) * 0.75, uFade * k * smoothstep(1.0, 0.2, abs(vU.y)));\n#include <colorspace_fragment>\n}" }));
    line.position.copy(spot.at).multiplyScalar(0.72), line.scale.setScalar(0.72), line.quaternion.copy(saturn.quaternion), (line.renderOrder = 1);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(30, 28, 25), fog: false })), halo = flare(560, 0xfff2e0, 1.5), haze = flare(1500, 0xcfe0ff, 0.45); const air = airRim(spot.radius, spot.at, sun, UP), ring = allRings(sun), glint = flare(46, 0xdcecff, 1.6), rushing = rush(sun, phone); const names = [tag(far, "Enceladus", V(0, 0, 0), phone ? 42 : 32), tag(far, ctx.lang === "de" ? "Ring aus seinem Eis" : "Ring made of its ice", V(0, 0, 0), phone ? 42 : 32)]; for (const o of names) (o.visible = false), (o.renderOrder = 8); ring.visible = glint.visible = false, (ring.renderOrder = 2), (glint.renderOrder = 3), scene.add(far, rushing.mesh), far.add(ring, glint, saturn, air, line, disc, halo, haze); halo.renderOrder = haze.renderOrder = 2;
    disc.position.copy(sun).multiplyScalar(1470), disc.lookAt(0, 0, 0), halo.position.copy(sun).multiplyScalar(700), haze.position.copy(halo.position);
    // what one sees from out there
    const out = new THREE.Group(), moon = moonBall(sun, phone), high = [], heart = V(0, 0, 0); out.add(moon), (out.visible = false), out.scale.setScalar(KM), scene.add(out);
    for (const [k, s] of STRIPES.entries()) for (let i = 0, n = phone ? 7 : 10; i < n; i++) { const [x, z] = stripeAt(s, ((i + 0.5 + (random() - 0.5) * 0.7) / n) * 2 - 1), y = dome(x, z); high.push({ at: V(x, y, z), way: V(x / MOON + (random() - 0.5) * 0.42, 1 + y / MOON, z / MOON + (random() - 0.5) * 0.42), long: 260 + random() * 330, wide: 1.5 + random() * 1.3, open: 0.10 + random() * 0.08, thick: 0.34 + random() * 0.6, k }); }
    for (let i = 0; i < 4; i++) high.push({ at: V((random() - 0.5) * 70, -6, (random() - 0.5) * 70), way: V((random() - 0.5) * 0.5, 1, (random() - 0.5) * 0.5), long: 760, wide: 34, open: 0.34, thick: 0.30, slow: true });
    const crown = fountains(high, { sun, time, fresh, scale: KM, near: [0.5, 12], ball: heart }); crown.renderOrder = 4, out.add(crown); const eRing = iceRing(sun); eRing.renderOrder = 1, far.add(eRing);
    // inside the fountain everything is white and rushes past
    const veil = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ uniforms: { uTime: time, uNoise: { value: filmNoise() }, uThick: { value: 0 }, uSunW: { value: sun } }, transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide, vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float uTime, uThick; uniform vec3 uSunW; varying vec3 vD; ${FILM} void main() { vec3 d = normalize(vD); vec2 r = normalize(d.xz + 1e-4); float l = d.y / max(length(d.xz), 0.12), fast = uTime * 5.5, s = noise(vec3(r * 11.0, l * 1.3 + fast)) * 0.5 + noise(vec3(r * 27.0, l * 2.2 + fast * 1.5)) * 0.3 + noise(vec3(r * 3.0, l * 0.8 + fast * 0.7)) * 0.4, c = max(dot(d, uSunW), 0.0);
        float a = clamp(uThick * (0.55 + 0.9 * s) + (uThick - 0.55) * 1.2, 0.0, 1.0) * step(0.001, uThick); gl_FragColor = vec4(vec3(0.66, 0.78, 0.94) * (0.07 + 0.42 * s * s + 1.15 * pow(c, 7.0)), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); veil.frustumCulled = false, veil.renderOrder = 9, veil.visible = false, scene.add(veil);
    // someone on the far side, for the size of it all
    const who = astronaut({ hands: [[-0.62, 1.62, 0.2], [0.6, 1.66, 0.16]], elbows: [[-0.5, 1.4, 0.05], [0.5, 1.42, 0.05]] }); who.rotation.order = "YXZ", scene.add(who); const post = V(9.4, 0, -27.6), away = V(post.x - vent.x, 0, post.z - vent.z).normalize(), hail = Math.atan2(NEAR.x + 3 - post.x, NEAR.z + 4 - post.z), startle = Math.atan2(vent.x - post.x, vent.z - post.z);
    // the visitor's own body, seen on looking down while nothing but the abyss is under the boots
    const self = ownBody(phone);
    scene.add(self), who.traverse((o) => o.isMesh && (o.castShadow = true));
    mirror(renderer, scene, 0x1c2430, 0xa8b8cc, sun, 0.22);

    const leave = V(0, 0, 0), veer3 = V(0, 0, 0), satR = V(0, 0, 0), ORIGIN = V(0, 0, 0); let raced = 0, wide = 0, far_scale = KM; let stage = -1, guided = false, begun = null, quakeAt = null, soared = 0, before = null, turned = 0, nod = 0, crisp = false; const from = V(0, 0, 0), eye = V(0, 0, 0), sharp = { ask: false }, spotE = V(0, 0, 0), aim = new THREE.Matrix4(), goal = new THREE.Quaternion(), own = new THREE.Quaternion(), hide = [], look = V(0, 0, 0);
    // the way out: from the pole up and back, away from the Sun, until the whole crown of fountains stands against the light
    const view = V(Math.sin(0.70), 0, -Math.cos(0.70)), START = UP.clone().addScaledVector(view, -0.35).normalize(), END = UP.clone().multiplyScalar(0.40).addScaledVector(view, -0.92).normalize(), rim = V(OVER.x, 0, OVER.z), fence = Array.from({ length: 34 }, (_, i) => { const x = -41 + i * 2.5; return [x, mid(x), 4.6]; });
    return {
      sharp, bloom: [0.32, 0.6, 0.9],
      update(dt, now, rig) {
        time.value = now, saturn.material.uniforms.uTime.value = now; if (before !== null && now < before - 1) (quakeAt = null), (soared = 0), (begun = null); const jump = before === null ? 0 : Math.min(120, Math.max(0, now - before)); before = now;
        const ground = height(rig.position.x, rig.position.z), y0 = camera.position.y, hop = y0 - EYE - ground;
        // ---- the crack bars the way on foot, but not in a leap
        enceladusjets.blocks.length = 0; if (!guided && hop < 0.35) enceladusjets.blocks.push(...fence); if (!guided && quakeAt !== null && now > quakeAt + 9.5) enceladusjets.blocks.push([vent.x, vent.z, 2]);
        // ---- the hop across, between two fountains
        let dip = 0, veer = 0;
        if (guided && stage === 2 && begun) {
          const t = now - begun.at, k = Math.min(1, Math.max(0, (t - CROSS[0]) / CROSS[1])), g = smooth(t, 0, CROSS[0] - 0.4); at.copy(begun.eye).lerp(look.set(NEAR.x, height(NEAR.x, NEAR.z) + EYE - 0.16 * smooth(t, CROSS[0] - 0.9, CROSS[0] - 0.2), NEAR.z), g);
          if (k > 0) at.set(NEAR.x + (rim.x - NEAR.x) * k, (height(NEAR.x, NEAR.z) - 0.16 * (1 - Math.min(1, k * 14))) * (1 - k) + height(rim.x, rim.z) * k + EYE + 4 * 2.4 * k * (1 - k) - (k >= 1 ? 0.22 * Math.exp(-(t - CROSS[0] - CROSS[1]) * 2.2) * Math.sin(Math.min(1, (t - CROSS[0] - CROSS[1]) * 3) * Math.PI / 2) : 0), NEAR.z + (rim.z - NEAR.z) * k);
          camera.position.set(at.x - rig.position.x, at.y, at.z - rig.position.z); dip = -0.98 * smooth(k, 0.10, 0.36) * smooth(k, 0.80, 0.52) - 0.10 * g * (1 - smooth(k, 0, 0.1)), veer = -0.16 * smooth(k, 0.05, 0.35) * smooth(k, 0.95, 0.65);
        }
        // ---- the quake: the crack comes running in jerks, then the ice bursts
        if (quakeAt === null && (stage >= 3 || (!guided && now > 95))) quakeAt = now + (guided ? 1.5 : 4); if (guided && stage >= 0 && stage < 3) quakeAt = null;
        const run = quakeAt === null ? -9 : now - quakeAt, tear = run <= 3 ? 0 : 0.30 * smooth(run, 3, 3.7) + 0.24 * smooth(run, 4.4, 5.0) + 0.22 * smooth(run, 5.7, 6.2) + 0.32 * smooth(run, 7.0, 7.8), burst = run - 10.2; if (tear !== open.value || (tear > 0 && !slit.visible)) lift(tear); open.value = tear, (slit.visible = tear > 0); for (const p of plates) p.visible = tear > 0;
        ridges.forEach((r, i) => { r.grow.value = smooth(tear, i / 6, (i + 1.1) / 6), (r.mesh.visible = r.grow.value > 0); });
        lit.uBurst.value = Math.min(1.5, fresh.value), shady.forEach((e, i) => (jetsAt[i].w = e.thick * 0.55 * (e.fresh ? fresh.value : e.side ? flank.value : 1))); flank.value += ((guided ? (stage === 2 ? smooth(now - (begun?.at ?? now), 0.4, 3.2) : stage > 2 ? 0.4 : 0) : 0.8) - flank.value) * Math.min(1, dt * 1.6);
        { const jolt = smooth(run, 2.5, 3.5) * smooth(run, 10.5, 9.5), k = Math.min(6.5, Math.max(0, burst - 0.5)), fly = k > 0 && k < 6.5 ? 0.18 * k * (1 - k / 6.5) * 2 : 0, x = post.x + away.x * k * 0.36, z = post.z + away.z * k * 0.36; // (the quake makes him reel; then he turns round, and the blast carries him off a little)
          who.position.set(x, low(x, z) - 0.02 + fly, z), who.rotation.set(-0.16 * smooth(k, 0, 1) * smooth(k, 6.5, 5) + jolt * 0.10 * Math.sin(now * 2.3), hail + Math.atan2(Math.sin(startle - hail), Math.cos(startle - hail)) * smooth(run, 4.2, 7), jolt * 0.13 * Math.sin(now * 1.7 + 1)); }
        fresh.value = burst <= 0 ? 0 : smooth(burst, 0, 0.5) * (1 + 0.9 * Math.exp(-burst / 1.8)); dust.set(burst > 0 && burst < 60 ? burst : -1), wave.set(burst > 0 && burst < 14 ? burst : -1);
        const falling = burst > 0 && burst < 200; for (const b of bits) b.visible = falling; if (falling) { flung.forEach((f, i) => { const t = Math.min(burst, f.T); at.copy(f.at).addScaledVector(f.go, t), (at.y -= 0.0565 * t * t); if (t < burst) at.y = f.rest; else if (at.y < f.rest) at.y = f.rest; bits[i % 5].setMatrixAt((i / 5) | 0, m.compose(at, q.setFromAxisAngle(f.turn, i + t * f.w), size.setScalar(f.s))); }); for (const b of bits) b.instanceMatrix.needsUpdate = true; }
        const shake = run < 0 ? 0 : (0.010 * smooth(run, 0, 2) + 0.020 * Math.exp(-Math.min(...[3, 4.4, 5.7, 7.0].map((s) => (run > s ? run - s : 9))) * 2.5)) * smooth(run, 11, 8.5) + (burst > 0 ? 0.05 * Math.exp(-burst * 1.3) + 0.004 : 0);
        // ---- up and away
        const up = guided && stage === 4; soared = up ? Math.min(80, soared + Math.min(jump, 30)) : 0; const t = Math.max(0, soared - 2.6), gone = t > 9.2; wide = 0; const high_ = gone ? 0 : 0.27 * t ** 3 * smooth(t, 0, 1.5); camera.position.y += high_, (camera.position.x += tremble(now) * shake), (camera.position.y += tremble(now + 7) * shake);
        if (!gone && t > 0) { const k = 0.72 * smooth(t, 0.5, 6.5); camera.position.x += (vent.x - rig.position.x) * k, camera.position.z += (vent.z - rig.position.z) * k; }
        const thick = up ? Math.max(0.60 * smooth(t, 5.0, 7.4) * smooth(t, 14.0, 10.6), smooth(t, 8.2, 8.95) * smooth(t, 10.3, 9.45)) : 0, speed = up ? 10 * smooth(t, 2.6, 5) + 34 * smooth(t, 5, 8) * smooth(t, 14, 11) : 0; (raced += Math.min(dt, 0.1) * speed), rushing.set(raced, speed, smooth(t, 2.6, 5) * smooth(t, 13.5, 11)); veil.visible = thick > 0, (veil.material.uniforms.uThick.value = thick);
        // on the tour the eye goes along: down into the crack, then up with the outburst
        const ease = Math.min(1, dt * 2.2); turned += (veer - turned) * ease, (nod += (dip + (stage === 3 && guided ? 0.36 * smooth(burst, 0.2, 3.5) - 0.10 * smooth(run, 3, 5) * smooth(burst, 0.5, 0) : 0) + (up && !gone ? -1.05 * smooth(t, 0.2, 1.8) * smooth(t, 5.4, 3.7) + 0.40 * smooth(t, 3.9, 6.4) : 0) - nod) * ease); camera.rotation.y += turned, (camera.rotation.x = Math.max(-1.35, Math.min(1.35, camera.rotation.x + nod)));
        if (gone) {
          const u = Math.min(1, (t - 9.2) / 17), e = u * u * (3 - 2 * u) * 0.65 + u * 0.35, dist = 16 * Math.pow(760 / 16, e), late = 0; spotE.copy(START).lerp(END, smooth(e, 0.05, 0.9)).normalize().multiplyScalar(dist), spotE.addScaledVector(across, 0.9 * late);
          look.copy(view).multiplyScalar(60 * (1 - e)).addScaledVector(UP, 96 * smooth(e, 0.3, 1)); aim.lookAt(spotE, look, UP), goal.setFromRotationMatrix(aim);
          // ---- and on, a thousand times as fast, away from the Sun until Saturn hides it: only then does the ring show that all this ice has made
          if (t > 24.5) { const go = Math.min(1, (t - 24.5) / 19.5), g = go * go * go * (go * (go * 6 - 15) + 10), back = (camera.aspect < 0.6 ? 510 : 430) + 0.9 * Math.max(0, t - 40); leave.copy(SAT).multiplyScalar(238).addScaledVector(sun, -back).addScaledVector(UP, -0.074 * back).addScaledVector(across, 9 * smooth(t, 62, 38)); const long = leave.length() * 1000, d0 = spotE.length(); spotE.normalize(); leave.normalize(); const arc = spotE.angleTo(leave), w1 = smooth(g, 0.25, 1); veer3.copy(spotE).multiplyScalar(Math.sin((1 - w1) * arc)).addScaledVector(leave, Math.sin(w1 * arc)).divideScalar(Math.sin(arc)); spotE.copy(veer3).multiplyScalar(d0 * Math.pow(long / d0, g));
            satR.copy(SAT).multiplyScalar(238).addScaledVector(spotE, -0.001).normalize(); veer3.copy(spotE).normalize().negate(); satR.addScaledVector(veer3.sub(satR), (camera.aspect < 0.6 ? 0.34 : 0.26) * smooth(g, 0.7, 1)).addScaledVector(UP, 0.05 * smooth(g, 0.7, 1)); aim.lookAt(ORIGIN, satR, UP), goal.slerp(own.setFromRotationMatrix(aim), smooth(g, 0.12, 0.85)); wide = g; } const w = camera.rotation; own.setFromEuler(turn.set(w.x - RISE.pitch - nod, Math.atan2(Math.sin(w.y - RISE.yaw), Math.cos(w.y - RISE.yaw)), 0, "YXZ")), camera.quaternion.copy(goal.multiply(own)), (turn.order = "XYZ");
        }
        satR.copy(SAT).multiplyScalar(238); if (gone) satR.addScaledVector(spotE, -0.001);
        { const d = satR.length(), k = 1400 / d, f = Math.min(1, 1500 / Math.max(1, spotE.length())), away_ = sun.angleTo(satR), half_ = Math.asin(Math.min(1, 60.27 / d)), free = gone ? smooth(away_, half_ - 0.006, half_ + 0.012) : 1, edge = gone && wide > 0.3 ? Math.exp(-(((away_ - half_ - 0.004) / 0.018) ** 2)) : 0; far_scale = KM * f;
          spot.at.copy(satR).multiplyScalar(k); saturn.position.copy(spot.at), saturn.material.uniforms.uAt.value.copy(spot.at), saturn.scale.setScalar((k * 60.27) / spot.radius), air.position.copy(spot.at), air.scale.copy(saturn.scale), (air.material.uniforms.uR.value = k * 60.27), line.position.copy(spot.at).multiplyScalar(0.72), line.scale.setScalar(0.72 * saturn.scale.x), (line.material.uniforms.uFade.value = 1 - smooth(wide, 0.35, 0.6)), (line.visible = wide < 0.6);
          ring.position.copy(spot.at), ring.scale.setScalar(k), (ring.visible = wide > 0.45), (ring.material.uniforms.uShow.value = smooth(wide, 0.45, 0.9)); disc.visible = free > 0.02, (halo.material.opacity = free), halo.scale.setScalar(560 * (1 + 0.9 * edge)), (haze.material.opacity = free);
          glint.visible = gone && spotE.length() > 9000, (glint.material.opacity = gone ? 0.9 * smooth(spotE.length(), 9000, 90000) : 0), glint.position.copy(spotE).normalize().multiplyScalar(-800);
          const named_ = gone ? smooth(t, 41.5, 43.5) : 0; for (const o of names) (o.visible = named_ > 0), (o.material.opacity = 0.9 * named_); if (named_ > 0) names[0].position.copy(glint.position).addScaledVector(UP, 40), names[1].position.copy(satR).addScaledVector(FLAT, 168).add(veer3.set(-FLAT.z, 0, FLAT.x).multiplyScalar(168)).normalize().multiplyScalar(800).addScaledVector(UP, -42); }
        if (gone || hide.length) { for (const o of hide.splice(0)) o.visible = true; if (gone) for (const o of scene.children) if (o !== far && o !== sky && o !== rig && o !== out && o !== veil && o !== rushing.mesh && !o.isLight && o.visible) (o.visible = false), hide.push(o); }
        out.visible = gone, (eRing.material.uniforms.uShow.value = gone ? smooth(t, 12, 21) * (1 - smooth(wide, 0.4, 0.8)) : 0); if (!gone) crisp = false; else if (!crisp) crisp = sharp.ask = true;
        camera.updateMatrixWorld(), camera.getWorldPosition(eye), far.position.copy(eye), veil.position.copy(eye), out.scale.setScalar(far_scale), (crown.material.uniforms.uScale.value = far_scale), out.position.copy(eye).addScaledVector(spotE, -far_scale), heart.copy(out.position).addScaledVector(UP, -MOON * far_scale), rushing.mesh.position.copy(eye), sky && sky.position.copy(eye).multiplyScalar(gone ? 1 : 0);
        lamp.target.position.set(rig.position.x, 0, rig.position.z), lamp.position.copy(sun).multiplyScalar(90).add(lamp.target.position), floor.update(gone ? rig.position.x : eye.x, gone ? rig.position.z : eye.z, sun);
        { const t2 = stage === 2 && guided && begun ? now - begun.at : -1, rising = up && !gone && soared > 2.2 && t < 7.6, seen = rising || (t2 > 0.8 && t2 < CROSS[0] + CROSS[1] + 2.5); self.visible = seen; if (seen) { const a = rising ? -RISE.yaw : Math.atan2(OVER.x - NEAR.x, -(OVER.z - NEAR.z)); self.rotation.set(0, Math.PI - a, 0), self.position.set(eye.x - Math.sin(a) * 0.20, eye.y - 1.66, eye.z + Math.cos(a) * 0.20); }
          const reach = Math.hypot(eye.x - vent.x, eye.z - vent.z) / 3.2; frost.set(!gone && burst > reach && reach < 12 ? burst - reach : -1, 0.35 + 0.65 * Math.max(0, camera.getWorldDirection(look).dot(sun)) ** 3, camera.aspect); }
        wave.high.value = motes.material.uniforms.uHigh.value = snow.material.uniforms.uHigh.value = renderer.domElement.height, (snow.material.uniforms.uTime.value = now);
        const din = gone ? 0.5 * smooth(t, 20, 9) : 1; loud.rumble((0.12 + 0.03 * Math.sin(now * 0.9) + 9 * shake + 0.20 * smooth(t, 2, 8)) * din + 0.03, 44 + 300 * shake), loud.hiss((0.10 + 0.03 * Math.sin(now * 0.6) + 0.10 * Math.min(1, fresh.value) + 0.28 * thick) * din, 1500 + 700 * thick);
        if (quakeAt !== null) { for (const [i, s] of [3, 4.4, 5.7, 7.0].entries()) loud.hit("tear" + i, run, s, { volume: 0.55, pitch: 60 + i * 8, sharp: 1200, long: 1.6 }); loud.hit("burst", run, 10.2, { volume: 0.85, pitch: 46, sharp: 900, long: 4 }); }
      },
      telling: (dt, i, led) => { if (i !== stage || led !== guided) (begun = { at: before ?? 0, eye: camera.getWorldPosition(V(0, 0, 0)) }), (stage = i), (guided = led); },
      dispose: () => (loud.stop(), floor.dispose()),
    };
  },
};
