// The ground right before the feet, good enough to kneel down on with VR glasses: two pictures of a broken surface are reckoned once at the start
// (four metres wide, 2 mm to a point), laid without any repeat one could see, and the net of the ground itself is raised by them round about the visitor.
import * as THREE from "three";
import { GROUND } from "./wild.js";
import { filmNoise } from "./sunfire.js";

export const TILE = 4; // metres
const FULL = "varying vec2 vS; void main() { vS = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
// everything here closes at the rim of the picture: `per` is how many cells there are until it begins again
const BAKE = `varying vec2 vS;
  vec3 h3(vec2 i, float per) { i = mod(i, per); return fract(sin(vec3(dot(i, vec2(127.1, 311.7)), dot(i, vec2(269.5, 183.3)), dot(i, vec2(113.5, 271.9))) + per * 1.37) * 43758.5453); }
  float value(vec2 p, float per) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(h3(i, per).x, h3(i + vec2(1.0, 0.0), per).x, f.x), mix(h3(i + vec2(0.0, 1.0), per).x, h3(i + 1.0, per).x, f.x), f.y); }
  float many(vec2 uv, float per) { float v = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { v += a * value(uv * per, per); per *= 2.0; a *= 0.5; } return v / 0.984; }
  // plates: x the way to the next joint, y the plate's own number, zw from its middle
  vec4 plates(vec2 p, float per) { vec2 i = floor(p), f = fract(p), mr = vec2(0.0); float md = 9.0, id = 0.0; vec2 mg = vec2(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec3 h = h3(i + g, per); vec2 r = g + 0.12 + 0.76 * h.xy - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; id = h.z; } }
    float e = 9.0; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = mg + vec2(float(x), float(y)); vec2 r = g + 0.12 + 0.76 * h3(i + g, per).xy - f; if (dot(mr - r, mr - r) > 1e-5) e = min(e, dot(0.5 * (mr + r), normalize(r - mr))); }
    return vec4(e, id, -mr); }
  // broken pieces that lie about: each a small block with a tilted top. want: how many of the places stay empty
  vec2 pieces(vec2 p, float per, float want) { vec2 i = floor(p), f = fract(p), best = vec2(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec3 h = h3(i + g, per), k = h3(i + g + 71.0, per); if (h.z < want) continue;
      vec2 v = f - g - 0.18 - 0.64 * h.xy; float r = 0.20 + 0.30 * k.x * k.x, d = 0.0; for (int j = 0; j < 6; j++) { float a = k.y * 6.2832 + float(j) * 1.0472 + (fract(k.z * 17.0 * float(j + 1)) - 0.5) * 0.7; d = max(d, dot(v, vec2(cos(a), sin(a))) / (r * (0.72 + 0.5 * fract(k.x * 31.0 * float(j + 1))))); }
      if (d < 1.0) { vec2 t = vec2(cos(k.z * 40.0), sin(k.z * 40.0)); float top = r * min((1.0 - d) * 2.3, (0.52 + 0.45 * k.y) + dot(v, t) * (0.5 + 0.9 * k.z)); if (top > best.x) best = vec2(top, 0.2 + 0.8 * k.y); } }
    return best; }`;
const HEIGHTS = [
  // the crust of sulphur and frost: lumpy, burst into plates, with grains and a few pieces on it
  `void main() { vec2 uv = vS, w = vec2(many(uv, 9.0), many(uv + 0.37, 9.0)) - 0.5; float soft = many(uv + w * 0.03, 5.0), fine = many(uv, 170.0), where = smoothstep(0.44, 0.60, many(uv + 0.71, 4.0));
    vec4 a = plates((uv + w * 0.045) * 8.0, 8.0), b = plates((uv + w * 0.02) * 27.0, 27.0); vec2 lean = vec2(cos(a.y * 40.0), sin(a.y * 40.0));
    float h = (soft - 0.5) * 0.075 + where * (dot(a.zw, lean) * 0.022 + (a.y - 0.5) * 0.010) - where * 0.030 * smoothstep(0.075, 0.0, a.x + (fine - 0.5) * 0.05) - 0.007 * smoothstep(0.10, 0.0, b.x + (fine - 0.5) * 0.08) * smoothstep(0.40, 0.62, many(uv + 0.13, 6.0));
    h += (many(uv + w * 0.01, 30.0) - 0.5) * 0.014 + (fine - 0.5) * 0.0045;
    vec2 p = pieces(uv * 34.0, 34.0, 0.80), q = pieces(uv * 90.0 + 0.3, 90.0, 0.62), r = pieces(uv * 230.0 + 0.6, 230.0, 0.50);
    float s = max(max(p.x * 0.105, q.x * 0.040), r.x * 0.0150), tone = p.x * 0.105 >= s ? p.y : q.x * 0.040 >= s ? q.y : r.y;
    gl_FragColor = vec4(h + s, s > 0.0005 ? 0.42 + 0.5 * tone : 0.94 + 0.12 * (fine - 0.5), s, 1.0); }`,
  // cinders: a heap of broken pieces of lava, one size on the other, full of little holes
  `void main() { vec2 uv = vS; float soft = many(uv, 6.0), fine = many(uv, 150.0);
    vec2 rag = (vec2(value(uv * 70.0, 70.0), value(uv * 70.0 + 0.5, 70.0)) - 0.5) * 0.010 + (vec2(value(uv * 210.0, 210.0), value(uv * 210.0 + 0.5, 210.0)) - 0.5) * 0.0042; // (no edge is straight)
    vec2 a = pieces((uv + rag) * 19.0, 19.0, 0.66), b = pieces((uv + rag * 0.7) * 43.0 + 0.3, 43.0, 0.36), c = pieces((uv + rag * 0.4) * 97.0 + 0.6, 97.0, 0.14), d = pieces(uv * 223.0 + 0.1, 223.0, 0.05);
    float A = a.x * 0.150, B = b.x * 0.085, C = c.x * 0.042 + 0.002, D = d.x * 0.018, s = max(max(A, B), max(C, D)), tone = A >= s ? a.y : B >= s ? b.y : C >= s ? c.y : d.y;
    vec4 hole = plates((uv + rag * 0.5) * 230.0, 230.0); float pit = smoothstep(0.42, 0.10, length(hole.zw) + 0.25 * hole.y) * step(0.25, hole.y) * smoothstep(0.010, 0.024, s);
    gl_FragColor = vec4((soft - 0.5) * 0.06 + s - pit * 0.0035 + (many(uv, 60.0) - 0.5) * 0.014 + (fine - 0.5) * 0.009, (0.55 + 0.6 * tone) * (1.0 - 0.35 * pit), s, 1.0); }`,
  // the skin of a block of lava, one metre of it: rough breaks, and the bubbles of gas that froze in it, large and small, many of them grown together
  `float holes(vec2 p, float per, float want, float wide) { vec2 i = floor(p), f = fract(p); float deep = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec3 h = h3(i + g, per), k = h3(i + g + 37.0, per); if (h.z < want) continue; vec2 v = f - g - 0.1 - 0.8 * h.xy; float a = k.x * 6.28; v = vec2(v.x * cos(a) - v.y * sin(a), (v.x * sin(a) + v.y * cos(a)) * (1.0 + 0.9 * k.z)); float r = wide * (0.35 + 0.65 * k.y * k.y), d = length(v) / r; deep = max(deep, r * sqrt(max(0.0, 1.0 - d * d))); } return deep; }
  void main() { vec2 uv = vS, w = vec2(many(uv, 7.0), many(uv + 0.37, 7.0)) - 0.5; vec2 q = uv + w * 0.05; float rough = many(q, 9.0), fine = many(uv, 90.0), where = smoothstep(0.36, 0.60, many(uv + 0.21, 4.0)); vec4 a = plates(q * 6.0, 6.0), b = plates((q + w * 0.03) * 17.0, 17.0);
    float h = (rough - 0.5) * 0.050 + dot(a.zw, vec2(cos(a.y * 40.0), sin(a.y * 40.0))) * 0.010 + dot(b.zw, vec2(cos(b.y * 50.0), sin(b.y * 50.0))) * 0.003 + (many(uv, 34.0) - 0.5) * 0.014 + (fine - 0.5) * 0.006;
    float A = holes(q * 11.0, 11.0, 0.40, 0.44) / 11.0, B = holes(q * 31.0 + 0.4, 31.0, 0.30, 0.46) / 31.0, C = holes(uv * 74.0 + 0.7, 74.0, 0.25, 0.46) / 74.0, D = holes(uv * 170.0, 170.0, 0.2, 0.46) / 170.0, pit = max(max(A, B), max(C, D)) * (0.35 + 0.65 * where);
    gl_FragColor = vec4(h - pit * 0.95, (0.72 + 0.55 * (rough - 0.5) + 0.5 * (fine - 0.5)) * (1.0 - 0.82 * smoothstep(0.0, 0.014, pit)), pit, 1.0); }`,
];
// out of the heights: the slope both ways, how much sky each point sees (times its own tone), and the height itself, lowest place 0
const FINISH = `varying vec2 vS; uniform sampler2D uRaw; uniform float uLow, uWide;
  void main() { vec2 e = 1.0 / vec2(textureSize(uRaw, 0)); vec4 c = texture2D(uRaw, vS); float m = uWide * e.x;
    float gx = (texture2D(uRaw, vS + vec2(e.x, 0.0)).r - texture2D(uRaw, vS - vec2(e.x, 0.0)).r) / (2.0 * m), gy = (texture2D(uRaw, vS + vec2(0.0, e.y)).r - texture2D(uRaw, vS - vec2(0.0, e.y)).r) / (2.0 * m), shut = 0.0;
    for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236 + 0.2, top = 0.0; vec2 d = vec2(cos(a), sin(a)); for (int j = 1; j <= 5; j++) { float s = 0.0035 * pow(1.9, float(j)) * (uWide < 2.0 ? 0.45 : 1.0); top = max(top, (texture2D(uRaw, vS + d * s / uWide).r - c.r) / s); } shut += top / sqrt(1.0 + top * top); }
    gl_FragColor = vec4(gx, gy, c.g * pow(1.0 - shut / 12.0, 1.6), max(c.r - uLow, 0.0)); }`;

export function nearTiles(renderer, phone, recipe = { heights: HEIGHTS, low: [-0.062, -0.022, -0.09], wide: [TILE, TILE, 1] }) {
  const n = phone ? 1024 : 2048, plane = new THREE.PlaneGeometry(2, 2), room = new THREE.Scene(), eye = new THREE.Camera(), before = renderer.getRenderTarget();
  const make = (mip) => { const t = new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, depthBuffer: false }); Object.assign(t.texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: mip, anisotropy: mip ? 4 : 1 }); return t; };
  const run = (fragmentShader, uniforms, to) => { const m = new THREE.ShaderMaterial({ uniforms, vertexShader: FULL, fragmentShader, depthTest: false, depthWrite: false }), q = new THREE.Mesh(plane, m); q.frustumCulled = false, room.add(q), renderer.setRenderTarget(to), renderer.render(room, eye), room.remove(q), m.dispose(); };
  const raw = make(false), tiles = recipe.heights.map((body, i) => { const t = make(true); run(BAKE + body, {}, raw), run(FINISH, { uRaw: { value: raw.texture }, uLow: { value: recipe.low[i] }, uWide: { value: recipe.wide[i] } }, t); return t; });
  renderer.setRenderTarget(before), raw.dispose(), plane.dispose();
  return { crust: tiles[0].texture, cinder: tiles[1].texture, lava: tiles[2].texture, dispose: () => tiles.forEach((t) => t.dispose()) };
}

// the soft noise of the ground (many2 in GROUND), four sizes of it reckoned once and read in one go instead of four times for every point; it begins again after 32 units
export function softTile(renderer) {
  const to = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: false }), before = renderer.getRenderTarget(), room = new THREE.Scene();
  Object.assign(to.texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader: BAKE + "void main() { float v = 0.0, a = 0.5, per = 32.0; for (int i = 0; i < 4; i++) { v += a * value(vS * per + float(i) * 5.3, per); per *= 2.0; a *= 0.5; } gl_FragColor = vec4(v / 0.9375, 0.0, 0.0, 1.0); }", depthTest: false, depthWrite: false }));
  q.frustumCulled = false, room.add(q), renderer.setRenderTarget(to), renderer.render(room, new THREE.Camera()), renderer.setRenderTarget(before), q.geometry.dispose(), q.material.dispose();
  const swap = (shader) => { shader.uniforms.uSoft = { value: to.texture }; for (const part of ["vertexShader", "fragmentShader"]) if (!shader[part].includes("uSoft")) shader[part] = shader[part].replace(/float many2\(vec2 p\) \{[^\n]*\}/, "uniform sampler2D uSoft; float many2(vec2 p) { return textureLod(uSoft, p / 32.0, 0.0).r; }"); };
  return { swap, dispose: () => to.dispose() };
}

// the pictures laid over the ground: in a net of triangles every corner reads another part of them, and the higher point wins where they meet
export const LAID = `uniform sampler2D uCrust, uCinder;
  void net(vec2 uv, out vec3 w, out vec2 a, out vec2 b, out vec2 c) { vec2 s = mat2(1.0, 0.0, -0.57735, 1.1547) * uv * 1.9, i = floor(s), f = fract(s); float z = 1.0 - f.x - f.y; vec2 A, B, C;
    if (z > 0.0) { w = vec3(z, f.y, f.x); A = i; B = i + vec2(0.0, 1.0); C = i + vec2(1.0, 0.0); } else { w = vec3(-z, 1.0 - f.y, 1.0 - f.x); A = i + 1.0; B = i + vec2(1.0, 0.0); C = i + vec2(0.0, 1.0); }
    a = fract(sin(vec2(dot(A, vec2(12.71, 31.17)), dot(A, vec2(26.95, 18.33)))) * 4375.85); b = fract(sin(vec2(dot(B, vec2(12.71, 31.17)), dot(B, vec2(26.95, 18.33)))) * 4375.85); c = fract(sin(vec2(dot(C, vec2(12.71, 31.17)), dot(C, vec2(26.95, 18.33)))) * 4375.85); }
  vec4 laidOut(sampler2D t, vec2 uv, vec2 dx, vec2 dy) { vec3 w; vec2 a, b, c; net(uv, w, a, b, c); vec4 x = textureGrad(t, uv + a, dx, dy), y = textureGrad(t, uv + b, dx, dy), z = textureGrad(t, uv + c, dx, dy);
    w = pow(w, vec3(5.0)) * exp(vec3(x.a, y.a, z.a) * 45.0); w /= w.x + w.y + w.z; return x * w.x + y * w.y + z * w.z; }
  // only the strongest corner, only the height: for the steps of a shadow
  float high1(sampler2D t, vec2 uv, vec2 dx, vec2 dy) { vec3 w; vec2 a, b, c; net(uv, w, a, b, c); return textureGrad(t, uv + (w.x > w.y && w.x > w.z ? a : w.y > w.z ? b : c), dx, dy).a; }
  // where cinders lie and where crust
  float cinders(vec2 p) { return smoothstep(0.53, 0.63, many2(p * 0.13 + 77.0) * 0.72 + many2(p * 0.7 + 5.0) * 0.28); }
  vec4 near4(vec2 p, vec2 dx, vec2 dy, float want, out float k) { k = want < 0.01 ? 0.0 : 1.0; if (want < 0.01) return laidOut(uCrust, p / ${TILE.toFixed(1)}, dx, dy); if (want > 0.99) return laidOut(uCinder, p / ${TILE.toFixed(1)} + 0.37, dx, dy); // (only where both meet are both read)
    vec4 a = laidOut(uCrust, p / ${TILE.toFixed(1)}, dx, dy), b = laidOut(uCinder, p / ${TILE.toFixed(1)} + 0.37, dx, dy); k = smoothstep(-0.012, 0.012, b.a - a.a + (want * 2.0 - 1.0) * 0.14); return mix(a, b, k); }`;

// the rift: where its middle runs and how wide it gapes, s from 0 (its beginning) to 1 (its tip); uRift: how far it has torn open. from: where on its way real depth begins
export const RIFT = (from) => `uniform float uRift; const vec2 RA = vec2(-17.2, -22.0), RB = vec2(-9.0, 2.9);
  float riftBend(float s) { return 2.6 * sin(3.1416 * s) + (many2(vec2(s * 9.0, 3.0)) - 0.5) * 2.4 * (1.0 - s) + (many2(vec2(s * 60.0, 8.0)) - 0.5) * 0.42; }
  float riftWide(float s) { return mix(0.40, 0.15, s) * smoothstep(0.0, 0.05, uRift - s) * smoothstep(1.0, 0.93, s) * (0.55 + 0.9 * many2(vec2(s * 24.0, 21.0))); }
  float riftDeep(float s) { return smoothstep(${from.toFixed(3)}, ${(from + 0.05).toFixed(3)}, s); }
  // x: how far beside its middle, y: s, z: half its width here
  vec3 riftAt(vec2 p) { vec2 ab = RB - RA; float s = dot(p - RA, ab) / dot(ab, ab); if (uRift <= 0.0 || s <= 0.0 || s >= 1.0) return vec3(99.0, s, 0.0); float side = dot(p - RA, vec2(ab.y, -ab.x)) / length(ab); return abs(side) > 6.5 ? vec3(99.0, s, 0.0) : vec3(side + riftBend(s), s, riftWide(s)); }`;

// a fine net round the visitor, raised by the same pictures. It lies on the drawn ground (`height.surface`) and only ever above it, so that no stone floats
export function nearNet({ scene, land, height, phone, tiles, wide = 7, wantGLSL, reach = 52, swap = () => {}, rift = null, name = "" }) {
  const parts = phone ? 160 : 270, cell = (2 * wide) / parts, geometry = new THREE.PlaneGeometry(2 * wide, 2 * wide, parts, parts).rotateX(-Math.PI / 2);
  const N = 416, low = height.surface ?? height, data = new Uint16Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) data[j * N + i] = THREE.DataUtils.toHalfFloat(low(((i + 0.5) / N * 2 - 1) * reach, ((j + 0.5) / N * 2 - 1) * reach));
  const base = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.HalfFloatType);
  base.minFilter = base.magFilter = THREE.LinearFilter, base.needsUpdate = true;
  const here = { value: new THREE.Vector2(0, 0) }, laid = { uCrust: { value: tiles.crust }, uCinder: { value: tiles.cinder } }, dress = land.material.onBeforeCompile;
  geometry.setAttribute("color", new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3).fill(1), 3));
  const material = land.material.clone();
  material.onBeforeCompile = (shader, gl) => {
    dress(shader, gl), Object.assign(shader.uniforms, laid, { uGrain: { value: filmNoise() }, uBase: { value: base }, uHere: here });
    shader.vertexShader = shader.vertexShader.replace("void main() {", `${GROUND}\n${LAID}\nuniform sampler2D uBase; uniform vec2 uHere; float lowest(vec2 p) { return texture2D(uBase, p / ${(2 * reach).toFixed(1)} + 0.5).r; }\nvoid main() {`)
      .replace("#include <beginnormal_vertex>", "vec2 spot = position.xz + uHere; float e0 = 0.35; vec3 objectNormal = normalize(vec3(lowest(spot - vec2(e0, 0.0)) - lowest(spot + vec2(e0, 0.0)), 2.0 * e0, lowest(spot - vec2(0.0, e0)) - lowest(spot + vec2(0.0, e0))));")
      .replace("#include <begin_vertex>", `float k0; vec2 rim = abs(position.xz) / ${wide.toFixed(1)}; float up = smoothstep(1.0, 0.72, max(rim.x, rim.y)); vec2 lod = vec2(${(cell / TILE).toFixed(5)}, 0.0);
        vec3 transformed = vec3(spot.x, 0.0, spot.y); transformed.y = lowest(spot) + 0.004 + near4(spot, lod, lod.yx, ${wantGLSL("spot", "lowest(spot)")}, k0).a * up; vLand = transformed;`).replace("vLand = position;", "");
    swap(shader);
  };
  material.customProgramCacheKey = () => "nearnet" + name;
  const net = new THREE.Mesh(geometry, material);
  net.frustumCulled = false, net.receiveShadow = true, scene.add(net);
  // the rift itself is a mesh of its own, a strip along its way: the ground sinks there into a trench with broken walls and a stream of lava at the bottom.
  // At its rims it lies on the ground like the net and looks like it, so no joint is to be seen
  if (rift) {
    const along = phone ? 480 : 1000, across = phone ? 26 : 44, strip = new THREE.PlaneGeometry(2, 1, across, along), skin = land.material.clone();
    strip.setAttribute("color", new THREE.BufferAttribute(new Float32Array(strip.attributes.position.count * 3).fill(1), 3));
    skin.defines = { ...skin.defines, TRENCH: 1 };
    skin.onBeforeCompile = (shader, gl) => {
      dress(shader, gl), Object.assign(shader.uniforms, laid, { uGrain: { value: filmNoise() }, uBase: { value: base }, uHere: here }, rift.uniforms);
      shader.vertexShader = shader.vertexShader.replace("void main() {", `${GROUND}\n${LAID}\n${rift.glsl}\nvarying vec3 vTrench; uniform sampler2D uBase; uniform vec2 uHere; float lowest(vec2 p) { return texture2D(uBase, p / ${(2 * reach).toFixed(1)} + 0.5).r; }\nvoid main() {`)
        .replace("#include <beginnormal_vertex>", `float s = clamp(position.y + 0.5, 0.0005, 0.9995), u = -position.x, wide = riftWide(s), a = abs(u); vec2 ab = RB - RA, nrm = vec2(ab.y, -ab.x) / length(ab);
          // two thirds of the points stand in the opening, the rest on the rims; no edge of the walls is straight
          float side = sign(u) * (a < 0.66 ? a / 0.66 * wide * 1.12 : wide * 1.12 + (a - 0.66) / 0.34 * 0.46); vec2 spot = RA + ab * s + nrm * (side - riftBend(s));
          float ragged = (many2(spot * 4.0) - 0.5) * 1.0 + (many2(spot * 8.0 + 4.0) - 0.5) * 0.22, t = abs(side) / max(wide, 0.001) + ragged * 0.55 * smoothstep(1.5, 0.7, abs(side) / max(wide, 0.001)), deep = min(1.05, 0.22 + wide * 2.3) * riftDeep(s) * smoothstep(0.0, 0.10, wide);
          // steep walls with ledges, and a flat stream below
          float wall = 1.0 - smoothstep(0.46, 1.04, t), ledge = wall + 0.13 * sin(wall * 19.0 + many2(spot * 2.0) * 9.0) * wall * (1.0 - wall) * 4.0, sunk = min(ledge, 0.82) * deep, heave = (0.10 + 0.08 * ragged) * exp(-max(t - 1.0, 0.0) * 2.6) * smoothstep(0.9, 1.05, t) * riftDeep(s) * smoothstep(0.0, 0.10, wide) * smoothstep(1.0, 0.72, a);
          float e0 = 0.35; vec3 objectNormal = normalize(vec3(lowest(spot - vec2(e0, 0.0)) - lowest(spot + vec2(e0, 0.0)), 2.0 * e0, lowest(spot - vec2(0.0, e0)) - lowest(spot + vec2(0.0, e0))));`)
        .replace("#include <begin_vertex>", `float k0; vec2 rim = abs(spot - uHere) / ${wide.toFixed(1)}; float up = smoothstep(1.0, 0.72, max(rim.x, rim.y)); vec2 lod = vec2(${(cell / TILE).toFixed(5)}, 0.0);
          vec3 transformed = vec3(spot.x, 0.0, spot.y); transformed.y = lowest(spot) + 0.004 + near4(spot, lod, lod.yx, ${wantGLSL("spot", "lowest(spot)")}, k0).a * up; vLand = transformed; transformed.y += heave - sunk - 0.012 * smoothstep(0.86, 1.0, a); vTrench = vec3(sunk, deep, wide);`).replace("vLand = position;", "");
      swap(shader);
    };
    skin.customProgramCacheKey = () => "neartrench";
    const trench = new THREE.Mesh(strip, skin);
    trench.frustumCulled = false, trench.receiveShadow = true, trench.visible = false, scene.add(trench), (rift.mesh = trench);
  }
  // the wide ground leaves the place to it
  land.material.onBeforeCompile = (shader, gl) => { dress(shader, gl), Object.assign(shader.uniforms, laid, { uHere: here }); shader.fragmentShader = shader.fragmentShader.replace("void main() {", `uniform vec2 uHere; void main() { { vec2 q = abs(vLand.xz - uHere); if (max(q.x, q.y) < ${(wide - 0.35).toFixed(2)}) discard; }`); };
  land.material.customProgramCacheKey = () => "nearwide" + name;
  return { net, follow(x, z) { here.value.set(Math.round(x / cell) * cell, Math.round(z / cell) * cell); }, dispose() { base.dispose(); } };
}
