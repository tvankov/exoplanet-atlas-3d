// Ice as one finds it on the small moons of Saturn: powder finer than flour, broken pieces half sunk into it, blocks one can look a little way into.
import * as THREE from "three";
import { V, noise, rand, smooth, crease } from "./kit.js";
import { GROUND } from "./wild.js";
import { LAID, nearTiles, nearNet, softTile } from "./nearground.js";
import { filmNoise, FILM } from "./sunfire.js";

// ---- three pictures in heights (see nearground.js): powder, rubble, and the skin of a block
export const ICE = { low: [-0.075, -0.04, -0.06], wide: [4, 4, 1], heights: [
  // powder: soft swells, tiny craters of all ages, crumbs that cling together, here and there a splinter
  `void main() { vec2 uv = vS, w = vec2(many(uv, 9.0), many(uv + 0.37, 9.0)) - 0.5; float soft = many(uv + w * 0.03, 4.0), mid = many(uv + w * 0.02, 17.0), fine = many(uv, 190.0), h = (soft - 0.5) * 0.105 + (mid - 0.5) * 0.026, dent = 0.0;
    for (int k = 0; k < 3; k++) { float per = k == 0 ? 6.0 : k == 1 ? 15.0 : 37.0; vec4 a = plates((uv + w * 0.012) * per + float(k) * 0.37, per); float r = (0.13 + 0.17 * fract(a.y * 17.0)), d = length(a.zw) / r, age = fract(a.y * 53.0); if (a.y > 0.55) h += 4.0 / per * r * (0.20 + 0.5 * age) * (0.36 * (d * d - 1.0) * step(d, 1.0) + 0.15 * exp(-pow((d - 1.0) * 3.0, 2.0))); }
    float crumbs = many(uv + 0.6, 74.0); h += smoothstep(0.48, 0.80, crumbs) * 0.013 + (fine - 0.5) * 0.0042;
    vec2 p = pieces(uv * 29.0, 29.0, 0.90), q = pieces(uv * 83.0 + 0.3, 83.0, 0.80), r = pieces(uv * 210.0 + 0.6, 210.0, 0.68); float s = max(max(p.x * 0.105, q.x * 0.040), r.x * 0.014), tone = p.x * 0.105 >= s ? p.y : q.x * 0.040 >= s ? q.y : r.y;
    gl_FragColor = vec4(h + s, s > 0.0005 ? 0.80 + 0.22 * tone : 0.98 + 0.06 * (fine - 0.5), s, 1.0); }`,
  // rubble: pieces of ice in many sizes, the powder has run in between them
  `void main() { vec2 uv = vS; float soft = many(uv, 6.0), fine = many(uv, 170.0); vec2 rag = (vec2(value(uv * 70.0, 70.0), value(uv * 70.0 + 0.5, 70.0)) - 0.5) * 0.007;
    vec2 a = pieces((uv + rag) * 13.0, 13.0, 0.62), b = pieces((uv + rag * 0.7) * 31.0 + 0.3, 31.0, 0.45), c = pieces((uv + rag * 0.4) * 79.0 + 0.6, 79.0, 0.35), d = pieces(uv * 190.0 + 0.1, 190.0, 0.3);
    float A = a.x * 0.215, B = b.x * 0.105, C = c.x * 0.045, D = d.x * 0.017, s = max(max(A, B), max(C, D)), tone = A >= s ? a.y : B >= s ? b.y : C >= s ? c.y : d.y, fill = 0.014 + 0.030 * many(uv + 0.2, 21.0) + (fine - 0.5) * 0.004, bare = smoothstep(-0.002, 0.006, s - fill);
    gl_FragColor = vec4((soft - 0.5) * 0.07 + max(s + (many(uv, 60.0) - 0.5) * 0.006, fill), mix(0.98, 0.66 + 0.36 * tone, bare), bare, 1.0); }`,
  // the skin of a block, one metre: smooth hollow breaks like glass, their edges chipped, frost and grains on it
  `void main() { vec2 uv = vS, w = vec2(many(uv, 6.0), many(uv + 0.37, 6.0)) - 0.5, q = uv + w * 0.07; float rough = many(q, 7.0), fine = many(uv, 110.0); vec4 a = plates(q * 4.0, 4.0), b = plates((q + w * 0.05) * 13.0, 13.0);
    float ribs = sin(length(a.zw) * 46.0 + a.y * 9.0 + rough * 5.0) * 0.0016, h = (rough - 0.5) * 0.045 + dot(a.zw, a.zw) * 0.050 + dot(a.zw, vec2(cos(a.y * 40.0), sin(a.y * 40.0))) * 0.022 + dot(b.zw, vec2(cos(b.y * 50.0), sin(b.y * 50.0))) * 0.0055 + ribs, crack = smoothstep(0.022, 0.0, a.x + (fine - 0.5) * 0.02) * step(0.45, fract(a.y * 7.0)), frost = smoothstep(0.42, 0.62, many(uv + 0.17, 9.0));
    gl_FragColor = vec4(h - crack * 0.013 + frost * ((many(uv, 48.0) - 0.5) * 0.010 + (fine - 0.5) * 0.007), (0.86 + 0.3 * (rough - 0.5)) * (1.0 - 0.45 * crack), frost, 1.0); }`,
] };

// ---- stone-hard ice: what lies on the ground, what flies past, and the great block. Old ice, no glass: frosted white, with bands of dust in it; only where it has
// broken is it clear and blue, and one looks a little way in. light: { sun, day } uniforms shared by the scene. fresh: the shape tells (attribute `fresh`) where it has just torn
export function iceStuff(tiles, light, { bed = false, glass = 0.5, fresh = false, wall = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0 });
  if (fresh) m.defines = { ...m.defines, FRESH: 1 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uSkin: { value: tiles.lava }, uFrost: { value: tiles.crust }, uNoise: { value: filmNoise() }, uSunW: light.sun, uDay: light.day, uTint: light.tint });
    s.vertexShader = `varying vec3 vOb, vNo, vUnit; varying mat3 vTurn; varying float vFoot, vSeed, vSize, vFresh;
      #ifdef FRESH
        attribute float fresh;
      #endif
      ` + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      vFresh = 0.0;
      #ifdef FRESH
        vFresh = fresh;
      #endif
      #ifdef USE_INSTANCING
        float size_ = length(instanceMatrix[0].xyz); vSeed = fract(float(gl_InstanceID) * 0.6180339); vTurn = normalMatrix * mat3(instanceMatrix) / max(size_, 1e-5); vFoot = (instanceMatrix * vec4(position, 0.0)).y / max(size_, 1e-5) - (size_ > 0.2 ? 0.0 : 0.16); vOb = position * size_ + vSeed * vec3(17.0, 9.0, 23.0);
      #else
        vec3 wide_ = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)); float size_ = wide_.z; vSeed = 0.37; vTurn = mat3(normalize(modelViewMatrix[0].xyz), normalize(modelViewMatrix[1].xyz), normalize(modelViewMatrix[2].xyz)); vFoot = 9.0; vOb = position * wide_ + 6.3;
      #endif
      vNo = normal; vUnit = ${wall ? "vec3(0.0)" : "position"}; vSize = size_;`);
    s.fragmentShader = `varying vec3 vOb, vNo, vUnit; varying mat3 vTurn; varying float vFoot, vSeed, vSize, vFresh; uniform sampler2D uSkin, uFrost; uniform vec3 uSunW, uTint; uniform float uDay; ${FILM} float two(vec3 p) { return noise(p) * 0.62 + noise(p * 2.31 + 3.1) * 0.38; }
      vec4 skin(sampler2D map_, vec3 p, vec3 by, vec3 face) { vec4 X = texture2D(map_, p.zy), Y = texture2D(map_, p.xz), Z = texture2D(map_, p.xy); vec3 g = vec3(0.0, X.y, X.x) * by.x + vec3(Y.x, 0.0, Y.y) * by.y + vec3(Z.x, Z.y, 0.0) * by.z; return vec4(g - face * dot(g, face), X.z * by.x + Y.z * by.y + Z.z * by.z); }\n` + s.fragmentShader
      .replace("#include <map_fragment>", `vec3 face = normalize(vNo), by = pow(abs(face), vec3(4.0)); by /= by.x + by.y + by.z; float away = length(vViewPosition), close = smoothstep(12.0, 2.5, away);
        vec4 bark = skin(uSkin, vOb * 0.37, by, face), rime = skin(uFrost, vOb * 0.31, by, face), grain = skin(uFrost, vOb * 1.37 + 0.4, by, face); vec3 up_ = normalize(vTurn * face); float sky = dot((vec4(up_, 0.0) * viewMatrix).xyz, vec3(0.0, 1.0, 0.0));
        float large_ = film4(vOb * 0.62 + 3.0 + vSeed * 9.0), mid_ = film4(vOb * 2.3 + 9.0), fine_ = two(vOb * 10.0 + 5.0);
        // where it has broken: whole faces of clear ice, their borders eaten by frost
        float open_ = smoothstep(0.560, 0.610, large_ * 0.72 + mid_ * 0.28 + (bark.w - 0.85) * 0.16 + (fine_ - 0.5) * 0.10); open_ = max(open_, smoothstep(0.35, 0.75, vFresh + (mid_ - 0.5) * 0.9 + (fine_ - 0.5) * 0.4));
        float powder = ${bed ? "max(smoothstep(0.25, 0.75, sky + (mid_ - 0.5) * 0.9) * 0.85, smoothstep(0.16, 0.0, vFoot + (mid_ - 0.5) * 0.2))" : "0.0"}, clear_ = open_ * (1.0 - powder) * ${glass.toFixed(2)};
        // dust the block has gathered, in beds, and in every hollow
        float beds = smoothstep(0.50, 0.70, two(vOb * vec3(0.9, 4.2, 0.9) + large_ * 2.0 + 21.0)), dirt = clamp(beds * 0.65 + smoothstep(0.92, 0.70, rime.w) * 0.5, 0.0, 1.0) * (1.0 - 0.6 * vFresh);
        vec3 rough_ = mix(vec3(0.90, 0.905, 0.91), vec3(0.62, 0.59, 0.55), dirt * 0.62) * mix(1.0, rime.w, 0.9) * mix(1.0, grain.w, 0.8 * close) * (0.86 + 0.28 * fine_);
        // looking in: veils of tiny bubbles and old healed cracks at two depths, shifted against the surface as the eye moves
        vec3 inwards = normalize(transpose(vTurn) * (-normalize(vViewPosition) * 0.75 - up_ * 0.66)), p1 = vOb + inwards * 0.09, p2 = vOb + inwards * 0.30; float veil = two(p1 * 3.4 + 4.0) * 0.55 + two(p2 * 1.9 + 14.0) * 0.45;
        float crack1 = smoothstep(0.030, 0.0, abs(noise(p1 * vec3(1.5, 2.1, 1.7) + mid_ * 0.8) - 0.5)) * smoothstep(0.42, 0.62, noise(p1 * 1.1 + 30.0)), crack2 = smoothstep(0.045, 0.0, abs(noise(p2 * vec3(1.1, 0.8, 1.3) + 7.0) - 0.5)) * 0.5;
        vec3 deep_ = mix(vec3(0.27, 0.335, 0.37), vec3(0.70, 0.755, 0.775), smoothstep(0.30, 0.62, veil)); deep_ = mix(deep_, vec3(0.84, 0.88, 0.90), clamp(crack1 * 0.55 + crack2 * 0.35, 0.0, 0.7)) * mix(1.0, bark.w, 0.5);
        vec3 ice = mix(rough_, deep_, clear_); ice = mix(ice, vec3(0.80, 0.80, 0.795) * mix(1.0, grain.w, 0.7), powder);
        diffuseColor.rgb = ice;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.93, 0.20 + 0.30 * fine_, clear_ * (1.0 - 0.6 * crack1));")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = normalize(normal - vTurn * (bark.xyz * mix(0.45, 0.80, clear_) + (rime.xyz * 0.95 + grain.xyz * 0.70 * close) * (1.0 - 0.90 * clear_)) * (1.0 - 0.35 * powder));")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        { // the Sun shines through where little ice lies in its way (reckoned as through a ball): soft, bluer the longer the way
          vec3 l = normalize((viewMatrix * vec4(uSunW, 0.0)).xyz), v = normalize(vViewPosition), lo = normalize(transpose(vTurn) * l), at_ = vUnit * 0.95; float b = dot(at_, lo), chord = max(0.0, sqrt(max(b * b + 1.0 - dot(at_, at_), 0.0)) - b) * vSize * (0.65 + 0.7 * large_), dark = 1.0 - max(dot(normal, l), 0.0), ahead = 0.45 + 0.9 * pow(max(dot(-v, l), 0.0), 3.0);
          totalEmissiveRadiance += uTint * uDay * exp(-chord * vec3(1.75, 1.32, 1.16)) * dark * ahead * mix(0.30, 0.52, clear_) * smoothstep(-0.2, 1.6, vSize) * mix(1.0, rime.w, 0.8) * (1.0 - 0.6 * dirt) * (0.55 + 0.9 * mid_) * smoothstep(0.05, 0.4, vSize + 0.1); }`);
  };
  m.customProgramCacheKey = () => `ice2-${bed}-${glass}-${fresh}-${wall}`;
  return m;
}

// ---- a block that breaks in two along a rough face. Gives both shapes, the second round its own middle; `fresh` marks the torn faces
// (`up`, `down`: how far from the crack lie the points each half is shaped from; too near, and its faces are drawn out into ribs)
export function cleft(seed, detail, way, deep, { up = 0.13, down = 0 } = {}) {
  const random = rand(seed), some = (n, f) => Array.from({ length: n }, f), any = () => V(random() - 0.5, random() - 0.5, random() - 0.5).normalize();
  const planes = some(15, () => ({ n: any(), d: 0.56 + random() * 0.36 })), dents = some(9, () => ({ n: any(), d: 0.24 + random() * 0.3 })), u = V(0, 0, 0), n3 = (x, y, z) => noise(x + z * 0.61, y - z * 0.73);
  // how far the block reaches in the direction u: flat breaks, hollows, ledges, then rougher and rougher grit
  const reach = (p) => {
    u.copy(p).normalize(); const chip = 0.010 + 0.05 * n3(u.x * 2.3 + seed, u.y * 2.3, u.z * 1.9); let sum = 0;
    for (const { n, d } of planes) { const k = n.dot(u); if (k > 0.05) sum += Math.exp(-(d / k - 0.5) / chip); }
    let r = sum > 0 ? Math.min(1.05, 0.5 - chip * Math.log(sum)) : 1.05;
    for (const { n, d } of dents) { const k = n.distanceTo(u) / d; if (k < 1) r -= 0.34 * d * Math.sqrt(1 - k * k) * (1 - k * 0.3); }
    const h = u.y * 7.5 + n3(u.x * 3, u.z * 3, seed) * 2.2, step = h - Math.floor(h); r -= 0.045 * smooth(step, 0.55, 0.95) * n3(u.x * 2 + 5, u.z * 2, 3); // (it splits along its beds)
    return Math.max(0.3, r + (n3(u.x * 5 + seed, u.y * 5, u.z * 4) - 0.5) * 0.10 + (n3(u.z * 13, u.x * 13 + u.y * 9, seed) - 0.5) * 0.055 + (n3(u.x * 31 + seed, u.y * 31, u.z * 29) - 0.5) * 0.032 + (n3(u.x * 67, u.y * 67, u.z * 61) - 0.5) * 0.016);
  };
  const beyond = (p) => p.dot(way) - deep - (n3(p.x * 2.6, p.y * 2.6, p.z * 2.6 + seed) - 0.5) * 0.24 - (n3(p.x * 9, p.y * 9, p.z * 9) - 0.5) * 0.07;
  const make = (middle, side) => {
    const shape = new THREE.IcosahedronGeometry(1, side > 0 ? detail : Math.ceil(detail * 0.75)), at = shape.attributes.position, torn = new Float32Array(at.count), known = new Map(), dir = V(0, 0, 0), p = V(0, 0, 0);
    for (let i = 0; i < at.count; i++) {
      dir.fromBufferAttribute(at, i).normalize(); const key = `${Math.round(dir.x * 4e4)},${Math.round(dir.y * 4e4)},${Math.round(dir.z * 4e4)}`; let hit = known.get(key);
      if (!hit) {
        const upTo = (inside) => { let lo = 0, hi = 2; for (let k = 0; k < 12; k++) { const t = (lo + hi) / 2; p.copy(middle).addScaledVector(dir, t); if (inside()) lo = t; else hi = t; } return lo; };
        // (both borders for themselves, and where they meet the edge is a little rounded)
        const skin_ = side > 0 && !down ? reach(dir) : upTo(() => p.length() < reach(p)), torn_ = upTo(() => beyond(p) * side < 0), k = Math.max(0, 1 - Math.abs(skin_ - torn_) / 0.24);
        hit = [Math.min(skin_, torn_) - k * k * 0.06, smooth(skin_ - torn_, -0.03, 0.05)], known.set(key, hit);
      }
      if (side > 0) at.setXYZ(i, middle.x + dir.x * hit[0], middle.y + dir.y * hit[0], middle.z + dir.z * hit[0]); else at.setXYZ(i, dir.x * hit[0], dir.y * hit[0], dir.z * hit[0]); (torn[i] = hit[1]);
    }
    shape.setAttribute("fresh", new THREE.BufferAttribute(torn, 1));
    return crease(shape, 0.85);
  };
  const other = way.clone().multiplyScalar(deep + up);
  return { body: make(way.clone().multiplyScalar(-down), 1), part: make(other, -1), other };
}

// ---- the ground. `relief` options for barren(): powder with patches of rubble; every grain throws its shadow away from the Sun
// young: snow that falls for ever, so no craters. hole: GLSL statements that discard where the ground gapes (p is known), with: what they need. rubble: GLSL, added to where pieces lie
export function iceGround({ renderer, phone, light, young = false, hole = "", given = "", rubble = null, tinge = "", shade = "", shine = "", uniforms = {} }) {
  const tiles = nearTiles(renderer, phone, young ? { ...ICE, heights: ICE.heights.map((h, i) => (i ? h : h.replace("a.y > 0.55", "a.y > 9.0"))) } : ICE), soft = softTile(renderer), to = { value: new THREE.Vector3(0, 1, 1) }; // xy: the way towards the Sun over the ground, z: how steeply it stands
  const WANT = (p) => `smoothstep(0.50, 0.66, many2(${p} * 0.10 + 77.0) * 0.70 + many2(${p} * 0.6 + 5.0) * 0.30${rubble ? ` + ${rubble(p)}` : ""})`;
  const options = {
    uniforms: { uCrust: { value: tiles.crust }, uCinder: { value: tiles.cinder }, uTo: to, uSunW: light.sun, uDay: light.day, uTint: light.tint, ...uniforms }, strength: 1.0, start: 2.2,
    land: `${LAID} vec4 gNear; float gRub = 0.0; uniform vec3 uTo, uSunW, uTint; uniform float uDay; ${given}
      float land(vec2 p) { return many2(p * 0.3) * 0.42 + many2(p * 1.3) * 0.10 ${young ? "+ abs(soft2(p * 0.21 + 9.0) - 0.5) * 0.35 + many2(vec2(p.x * 0.55 + p.y * 0.2, p.y * 0.17)) * 0.34" : "+ bowls(p, 7.0, 0.34) * 0.8 + bowls(p + 40.0, 23.0, 0.36) * 0.8 + bowls(p + 13.0, 2.6, 0.30) * 0.7"}; }`,
    tone: `${hole} vec2 gx = dFdx(p) / 4.0, gy = dFdy(p) / 4.0; 
#ifdef HEAP
 gNear = near4(p, gx, gy, 0.0, gRub);
#else
 gNear = near4(p, gx, gy, ${WANT("p")}, gRub);
#endif
 float hue = many2(p * 0.045 + 9.0), old = many2(p * 0.17 + 31.0);
      // fresh powder is nearly white, older ground a little redder and darker from the dust of the rings
      vec3 snow = mix(vec3(0.86, 0.885, 0.915), vec3(0.75, 0.745, 0.735), smoothstep(0.40, 0.70, hue * 0.6 + old * 0.4)); 
#ifdef HEAP
 snow = mix(vec3(0.84, 0.845, 0.85), snow, 0.25);
#endif
 vec3 lumps = mix(vec3(0.60, 0.70, 0.765), vec3(0.90, 0.925, 0.945), many2(p * 1.9)); c = mix(snow, lumps, gRub * 0.55) * (0.10 + 0.93 * gNear.z) * (0.93 + 0.14 * many2(p * 7.0)); ${tinge}`,
    ember: `{ float hold = smoothstep(110.0, 30.0, far); normal = normalize(normal - (viewMatrix * vec4(gNear.x, 0.0, gNear.y, 0.0)).xyz * hold); roughnessFactor = mix(0.90, 0.62, gRub * 0.6);
      // single crystals flash up when they lie just right between the Sun and the eye
      vec3 l = normalize((viewMatrix * vec4(uSunW, 0.0)).xyz), v = normalize(vViewPosition); for (int k = 0; k < 2; k++) { float fine = k == 0 ? 130.0 : 37.0, seen = 1.0 - smoothstep(0.25, 0.9, length(fwidth(p)) * fine); if (seen <= 0.0) continue; vec2 id = floor(p * fine), at_ = fract(p * fine) - 0.5; vec3 h = own3(id + floor(id / 256.0) * 7.0); vec3 n = normalize(normal + (h - 0.5) * 1.7); e += uTint * uDay * pow(max(dot(n, normalize(l + v)), 0.0), 900.0) * 46.0 * seen * smoothstep(0.42, 0.10, length(at_)) * step(0.72, fract(h.x * 19.0 + h.y * 7.0)) * max(dot(normal, l), 0.0); }
      // powder is no wall: light seeps through its crests
      e += diffuseColor.rgb * uTint * uDay * vec3(0.050, 0.062, 0.074) * (0.4 + pow(max(dot(-v, l), 0.0), 3.0) * 1.6) * smoothstep(0.02, 0.10, gNear.a) * smoothstep(20.0, 5.0, far); ${shine} }`,
  };
  const dress = (land) => {
    const before = land.material.onBeforeCompile;
    land.material.onBeforeCompile = (shader, gl) => {
      before(shader, gl), soft.swap(shader);
      shader.fragmentShader = shader.fragmentShader.replace(/diffuseColor \*= mix\(untiled\(map, vMapUv\)[\s\S]*?0\.45 \* close \* \(1\.0 - steep\)\);/, "").replace(/vec3 mapN = untiled[\s\S]*?broad \* 0\.4, 0\.0\) \* \(1\.0 - steep\)\);/, "").replace("#include <aomap_fragment>", `{ float far = length(vViewPosition), lit = 1.0; vec2 p = vLand.xz; if (far < 15.0) { vec2 gx = dFdx(p) / 4.0, gy = dFdy(p) / 4.0;
          for (int i = 1; i <= ${phone ? 3 : 4}; i++) { float s = 0.022 * pow(2.5, float(i) - 0.7); vec2 q = (p + uTo.xy * s) / 4.0; float h = gRub > 0.5 ? high1(uCinder, q + 0.37, gx, gy) : high1(uCrust, q, gx, gy); lit = min(lit, 1.0 - smoothstep(0.0, 0.010 + s * 0.08, h - gNear.a - s * uTo.z)); }
          reflectedLight.directDiffuse *= mix(1.0, lit, 0.88 * smoothstep(15.0, 9.0, far)); } reflectedLight.indirectDiffuse *= mix(1.0, clamp(gNear.z, 0.0, 1.0), 0.9); ${shade} }
        #include <aomap_fragment>`);
    };
  };
  let feet = null, skin = null, wide = null;
  return {
    tiles, options,
    // after barren() has laid the wide ground
    lay({ scene, land, height }) { dress(land), (wide = land), (skin = land.material.onBeforeCompile), (feet = nearNet({ scene, land, height, phone, tiles, wantGLSL: (p) => WANT(p), swap: (shader) => { soft.swap(shader); if (given) shader.vertexShader = shader.vertexShader.replace("void main() {", `${given}\nvoid main() {`); }, name: young ? "young" : "ice" })); },
    // a piece of ground of its own that heaves up (attribute `rise`, metres) as `grow` goes from 0 to 1
    patch(geometry) {
      const m = wide.material.clone(), grow = { value: 0 }, wear = skin;
      m.onBeforeCompile = (shader, gl) => { wear(shader, gl), (shader.uniforms.uGrow = grow), (shader.uniforms.uGrain = { value: filmNoise() }), (shader.vertexShader = shader.vertexShader.replace("void main() {", `${GROUND}\n${LAID}\nattribute float rise; uniform float uGrow;\nvoid main() {`).replace("#include <begin_vertex>", `#include <begin_vertex>\n float k0; vec2 lod = vec2(${phone ? "0.024" : "0.013"}, 0.0); transformed.y += rise * uGrow + near4(position.xz, lod, lod.yx, 0.0, k0).a * smoothstep(0.02, 0.10, rise) * 1.6 * uGrow;`)); };
      m.defines = { ...m.defines, HEAP: 1 };
      m.customProgramCacheKey = () => (young ? "youngheap" : "iceheap"), (m.side = THREE.DoubleSide);
      const mesh = new THREE.Mesh(geometry, m); mesh.receiveShadow = true, mesh.frustumCulled = false; return { mesh, grow };
    },
    update(x, z, sun) { feet?.follow(x, z); const flat = Math.hypot(sun.x, sun.z) || 1; to.value.set(sun.x / flat, sun.z / flat, Math.max(0.05, sun.y / flat)); },
    get net() { return feet?.net; },
    dispose() { tiles.dispose(), soft.dispose(), feet?.dispose(); },
  };
}

// ---- powder thrown up by a blow where hardly anything pulls it down again and no air holds it: a thin cone of grains, torn into rays, each flying on straight.
// Fast ones are gone at once, slow ones hang over the ground for an hour. A few large pale points between them are the finest dust
export function plume({ scene, light, at, n = 5000, size = 0.02, ring = 1.8 }) {
  const shape = new THREE.BufferGeometry(), go = new Float32Array(n * 3), own = new Float32Array(n * 3), random = rand(77);
  for (let i = 0; i < n; i++) {
    const haze = i % 90 === 0, a = random() * 6.2832, ray = 0.35 + 1.5 * noise(Math.cos(a) * 4 + 9, Math.sin(a) * 4 + 3) ** 2 + 0.7 * noise(a * 9, 4) ** 3, v = (haze ? 0.10 + 0.5 * random() : 0.05 + 3.2 * random() ** 2.6) * ray, up = 0.62 + 0.30 * noise(a * 5, 11) + (random() - 0.5) * (haze ? 0.7 : 0.22);
    go.set([Math.cos(a) * v, up * v, Math.sin(a) * v], i * 3), own.set([random(), random() ** 2 * 1.1, haze ? 1 : 0], i * 3);
  }
  shape.setAttribute("position", new THREE.BufferAttribute(go, 3)), shape.setAttribute("own", new THREE.BufferAttribute(own, 3));
  const since = { value: -1 }, m = new THREE.ShaderMaterial({ uniforms: { uSince: since, uSunW: light.sun, uDay: light.day, uTint: light.tint, uAt: { value: at }, uSize: { value: size }, uRing: { value: ring } }, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 own; uniform float uSince, uSize, uRing; uniform vec3 uAt; varying float vLit, vHaze; uniform vec3 uSunW;
      void main() { float t = max(0.0, uSince - own.y); vec3 dir = normalize(position + vec3(0.0, 1e-4, 0.0)); vec3 w = uAt + vec3(dir.x, 0.0, dir.z) * (uRing + own.x * 0.35) + position * t; vec4 q = viewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * q; float d = max(-q.z, 0.1); vHaze = own.z;
        float px = mix(uSize * (0.35 + 2.2 * own.x * own.x * own.x), 0.5 + 0.22 * t, own.z) * projectionMatrix[1][1] * 480.0 / d, seen = min(1.0, px * px / 2.0);
        vLit = mix(seen * exp(-t / 40.0), 0.045 * exp(-t / 8.0), own.z) * step(0.001, t) * smoothstep(0.0, 0.25, t) * smoothstep(1.5, 6.5, d) * (0.75 + 4.0 * pow(max(dot(normalize(w - cameraPosition), uSunW), 0.0), 6.0)); gl_PointSize = clamp(px, 1.3, mix(3.6, 120.0, own.z)); if (uSince < 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: "varying float vLit, vHaze; uniform vec3 uTint; uniform float uDay; void main() { float r = length(gl_PointCoord - 0.5) * 2.0, soft = max(0.0, 1.0 - r); gl_FragColor = vec4(uTint * (0.05 + 0.92 * uDay), mix(exp(-r * r * 2.5) * soft, soft * soft, vHaze) * min(vLit, 1.6));\n#include <colorspace_fragment>\n}" });
  const points = new THREE.Points(shape, m); points.frustumCulled = false, scene.add(points);
  return { points, set: (t) => (since.value = t) };
}
