// Five places to walk about in while something huge goes on: the wall of fire on Io, the waves in Saturn's rings seen from little Daphnis,
// the geysers of Enceladus. (The glowing ice of Europa and the dust devil of Mars are in wonder.js.)
import * as THREE from "three";
import { V, rand, noise, smooth, heightOf, surfaceMaps, ground, stones, stars, sunDisc, sunLight, mirror, glow } from "./kit.js";
import { giant, rings, swarm, SATURN_RINGS } from "./space.js";
import { astronaut } from "./people.js";
import { sounds, flare } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";

// ---- shared
// value noise on the ground, reckoned for every pixel: no picture is laid, so nothing can repeat
let cellMap = null;
export const cellTexture = () => {
  if (cellMap) return cellMap;
  const N = 1024, C = 28, random = rand(4711), at = Float32Array.from({ length: C * C * 3 }, random), out = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i / N) * C, y = (j / N) * C, cx = Math.floor(x), cy = Math.floor(y);
    let one = 9, two = 9, id = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const k = (((cy + b + C) % C) * C + ((cx + a + C) % C)) * 3, d = (cx + a + 0.1 + 0.8 * at[k] - x) ** 2 + (cy + b + 0.1 + 0.8 * at[k + 1] - y) ** 2;
      if (d < one) (two = one), (one = d), (id = at[k + 2]); else if (d < two) two = d;
    }
    one = Math.sqrt(one), out.set([Math.min(255, one * 255), Math.min(255, ((Math.sqrt(two) - one) / 0.6) * 255), id * 255, 255], (j * N + i) * 4);
  }
  cellMap = new THREE.DataTexture(out, N, N);
  cellMap.wrapS = cellMap.wrapT = THREE.RepeatWrapping, cellMap.magFilter = THREE.LinearFilter, cellMap.minFilter = THREE.LinearMipmapLinearFilter;
  cellMap.generateMipmaps = true, cellMap.anisotropy = 8, cellMap.needsUpdate = true;
  return cellMap;
};
export const GROUND = `uniform sampler2D uGrain, uCells;
  float soft2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return textureLod(uGrain, (i + f + 0.5) / 256.0, 0.0).r; }
  float many2(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * soft2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 5.3; a *= 0.5; } return v / 0.9375; }
  vec3 own3(vec2 i) { vec2 h = texelFetch(uGrain, ivec2(i) & 255, 0).rg; return vec3(h, fract(h.x * 7.0 + h.y * 13.0)); }
  // cells: x the way to the nearest centre, y how far the joint to the next cell is, z the cell's own number (28 x 28 cells, always bent by noise before they are laid)
  vec3 cells2(vec2 p) { return texture2D(uCells, p / 28.0).xyz * vec3(1.0, 0.6, 1.0); }
  float bowls(vec2 p, float cell, float want) { p = mat2(0.86, -0.51, 0.51, 0.86) * p / cell; vec3 h = own3(floor(p)); if (h.z > want) return 0.0;
    float r = 0.1 + 0.17 * h.x * h.y, d = length(fract(p) - 0.32 - 0.36 * h.xy) / r, age = 0.35 + 0.65 * fract(h.z * 57.0);
    return cell * r * age * (0.42 * (d * d - 1.0) * step(d, 1.0) + 0.16 * exp(-pow((d - 1.0) * 3.2, 2.0))); }`;

// what lies between the points of the net. land: GLSL float land(vec2 p), in metres; tone: statements that change `c` (p, far, flatland are known);
// ember: statements that add to `e`, light the ground gives off by itself
export function relief(mesh, { land = "float land(vec2 p) { return 0.0; }", tone = "", ember = "", uniforms = {}, strength = 1.4, start = 1.5 }) {
  const before = mesh.material.onBeforeCompile;
  mesh.material.onBeforeCompile = (shader, gl) => {
    before?.(shader, gl);
    Object.assign(shader.uniforms, { uGrain: { value: filmNoise() }, uCells: { value: cellTexture() } }, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `${GROUND}\n${land}\nvoid main() {`)
      .replace("#include <roughnessmap_fragment>", `float far = length(vViewPosition), flatland = smoothstep(0.5, 0.85, abs(lie.y)); vec2 p = vLand.xz;
        { vec3 c = diffuseColor.rgb; ${tone} diffuseColor.rgb = c; }
        #include <roughnessmap_fragment>`)
      .replace("#include <emissivemap_fragment>", `if (far < ${(start * 110).toFixed(1)}) { float beyond = smoothstep(${start.toFixed(2)}, ${(start * 5).toFixed(2)}, far) * smoothstep(${(start * 110).toFixed(1)}, ${(start * 50).toFixed(1)}, far), e = 0.03 + far * 0.0022, l0 = land(p); vec2 dl = vec2(land(p + vec2(e, 0.0)) - l0, land(p + vec2(0.0, e)) - l0) / e;
          normal = normalize(normal - (viewMatrix * vec4(dl.x, 0.0, dl.y, 0.0)).xyz * ${strength.toFixed(2)} * beyond * flatland); }
        #include <emissivemap_fragment>
        { vec3 e = vec3(0.0); ${ember} totalEmissiveRadiance += e; }`);
  };
  return mesh;
}

// the plain things of a place under a black sky: stars, Sun, light, ground, stones
export function barren(ctx, o) {
  const { scene, phone, height } = ctx, sun = o.sun.clone().normalize();
  if (o.stars !== false) scene.add(stars(phone ? 2500 : 4500));
  if (o.sunSize) {
    const blaze = glow(o.blaze ?? 150, [[0, "rgba(255,250,235,0.85)"], [0.1, "rgba(220,232,255,0.3)"], [0.45, "rgba(150,180,255,0.05)"], [1, "rgba(0,0,0,0)"]]);
    blaze.position.copy(sun).multiplyScalar(880);
    scene.add(sunDisc(sun, o.sunSize), blaze);
  }
  scene.add(new THREE.HemisphereLight(...(o.fill ?? [0x8a93a8, 0x46423c, 0.7])));
  const lamp = o.light === 0 ? null : sunLight(scene, sun, o.lightColour ?? 0xfff6ea, o.light ?? 3, phone, o.shadow ?? 26);
  const maps = surfaceMaps(o.maps, (o.half ?? 420) / 1.5, phone ? 512 : 1024), land = ground(height, maps, o.tint, phone, o.half ?? 420);
  if (o.relief) relief(land, o.relief);
  scene.add(land);
  const rock = surfaceMaps({ ...o.maps, base: o.rockBase ?? o.maps.base, stones: 250, pits: 40 }, 1, 512), common = { color: o.rocks, maps: rock, sharp: true, jagged: o.jagged }, many = o.many ?? 1;
  const lie = (group) => {
    if (!o.keepStones) return group;
    const m = new THREE.Matrix4(), at = V(0, 0, 0), q = new THREE.Quaternion(), s = V(1, 1, 1);
    for (const mesh of group.children) for (let i = 0; i < mesh.count; i++) mesh.getMatrixAt(i, m), m.decompose(at, q, s), o.keepStones(at.x, at.z, s.x) || mesh.setMatrixAt(i, m.compose(at, q, s.setScalar(0)));
    return group;
  };
  scene.add(lie(stones(height, { ...common, count: Math.round((phone ? 800 : 1600) * many), fine: !phone, near: 1.4, far: 30, small: 0.02, big: 0.14, seed: 4 })));
  scene.add(lie(stones(height, { ...common, count: Math.round((phone ? 150 : 300) * many), near: 7, far: 90, small: 0.12, big: 0.9, seed: 9 })));
  scene.add(lie(stones(height, { ...common, count: Math.round((phone ? 700 : 1500) * many), near: 40, far: 210, spread: 0.9, small: 0.35, big: o.big ?? 2.8, seed: 15 })));
  return { sun, lamp, land };
}

// a body in the sky, `degrees` across
export const hung = (dir, degrees, far = 1400) => ({ at: dir.clone().normalize().multiplyScalar(far), radius: far * Math.sin((degrees * Math.PI) / 360) });

// ---- Io: the wall of fire
// The volcano Surt, February 2001. The fissure is thought 2.6 km away and its fountains 1.5 km high; it is drawn at a third of both, so it
// stands in the picture exactly as large. A stone thrown that high needs more than a minute for its way here (1.8 m/s2); shown a little faster.
const LAKE = -1.5, shoreOf = (x) => -21 - (noise(x / 17, 4) - 0.5) * 13 - (noise(x / 5, 9) - 0.5) * 4 - smooth(Math.abs(x), 26, 90) * 22;
export const iofire = {
  id: "iofire", gravity: 1.8, speed: 2.4, reach: 44, edge: -12.5, pitch: 0.2, look: V(0, 20, -90),
  turning: true, spots: [[0.5, -9.5, 4], [9.5, -4, 4], [-9.5, -1.5, 4], [1, 8, 3.5]],
  tourShots: [{ x: 0, z: -3, yaw: 0, pitch: 0.2, fov: 78 }, { x: 8, z: 3, yaw: -0.3, pitch: 0.42, fov: 74 }, { x: -8, z: 5, yaw: 0.42, pitch: -0.1, fov: 74 }, { x: 0, z: 15, yaw: 0.06, pitch: 0.12, fov: 74 }],
  shots: [{ x: 0, z: 5, yaw: 0, pitch: 0.2 }, { x: 0, z: -3, yaw: 0, pitch: 0.2 }, { x: 8, z: 3, yaw: -0.3, pitch: 0.42 }, { x: -8, z: 5, yaw: 0.42, pitch: -0.1 }],
  height: heightOf({ seed: 311, rough: 0.55, bumps: 0, radius: 1821600, shape: (x, z, h) => {
    const s = shoreOf(x) - z, bank = h + noise(x / 9 + 3, z / 9) * 0.5 * smooth(-s, 0, 5) + smooth(z, 60, 260) * noise(x / 60, z / 60) * 26;
    return s <= -2.2 ? bank : bank + (LAKE - bank) * smooth(s, -2.2, 1.6); // down over a broken bank onto the crust of the lake
  } }),
  text: {
    de: { title: "Io: Der Feuervorhang", landing: "Landung auf dem Jupitermond Io, der Welt mit den meisten Vulkanen. Vor dir bricht gerade einer aus.", note: "Nachts etwa −180 °C. Die Lava dort vorn: über 1.200 °C.", jumped: "Etwa 2,5 m hoch: Io zieht kaum stärker als unser Mond.",
      spots: [["Der Feuervorhang", "Im Februar 2001 brach hier der Vulkan Surt aus, einer der stärksten Ausbrüche, die Menschen je beobachtet haben. An einem anderen Vulkan auf Io maß die Sonde Galileo Fontänen von mehr als anderthalb Kilometern Höhe."], ["Jupiter", "Er hängt immer an derselben Stelle am Himmel, fast vierzigmal so breit wie unser Vollmond."], ["Gelber Boden", "Schwefel färbt ihn gelb, orange und rot. Die weißen Flecken sind Schnee, aber aus gefrorenem Schwefeldioxid. Er fällt aus den Wolken der Vulkane."], ["Der Motor", "Jupiter und die Nachbarmonde kneten Io ständig durch. Das heizt sein Inneres auf. Darum gibt es hier rund vierhundert tätige Vulkane."]] },
    en: { title: "Io: the wall of fire", landing: "Landing on Jupiter's moon Io, the world with the most volcanoes. One of them is erupting right in front of you.", note: "About −180 °C at night. The lava over there: more than 1,200 °C.", jumped: "About 2.5 m high: Io pulls hardly harder than our Moon.",
      spots: [["The wall of fire", "In February 2001 the volcano Surt erupted here, one of the strongest eruptions people have ever observed. At another volcano on Io the Galileo probe measured fountains more than one and a half kilometres high."], ["Jupiter", "It always hangs at the same place in the sky, almost forty times as wide as our full Moon."], ["Yellow ground", "Sulphur colours it yellow, orange and red. The white patches are snow, but made of frozen sulphur dioxide. It falls from the clouds of the volcanoes."], ["The engine", "Jupiter and the neighbouring moons knead Io all the time. That heats its inside. This is why there are about four hundred active volcanoes here."]] },
  },
  build(ctx) {
    const { scene, height, phone, renderer, quiet } = ctx, random = rand(77), loud = sounds(quiet), time = { value: 0 }, power = { value: 1 };
    const sun = V(-0.62, 0.44, 0.62).normalize();
    barren(ctx, {
      sun, sunSize: 0.1, blaze: 90, light: 3.3, fill: [0x6a6470, 0x5a4020, 0.7], half: 1000, maps: { base: [188, 160, 104], spread: 46, stones: 700, pits: 90, cracks: 0, seed: 313 }, rockBase: [120, 104, 84], rocks: 0x8a7458, jagged: true, many: 0.8,
      keepStones: (x, z, s) => z > shoreOf(x) + 1.2 + s,
      relief: {
        uniforms: { uTime: time, uPower: power }, strength: 1.2,
        land: `uniform float uTime, uPower;
          float crust(vec2 p) { return smoothstep(${(LAKE + 0.3).toFixed(2)}, ${(LAKE + 0.04).toFixed(2)}, vLand.y); }
          vec2 adrift(vec2 p) { return p + vec2(uTime * 0.09, uTime * 0.05) + (vec2(many2(p * 0.11), many2(p * 0.11 + 31.0)) - 0.5) * 7.0; }
          float land(vec2 p) {
            if (crust(p) > 0.5) { vec2 q = adrift(p); vec3 c = cells2(q * 0.21); return smoothstep(0.0, 0.12, c.y) * 0.22 + sin(q.x * 3.1 + soft2(q * 0.9) * 7.0) * 0.022 + soft2(q * 2.6) * 0.05 + (c.z - 0.5) * 0.3; }
            return many2(p * 0.35) * 0.5 + many2(p * 1.7) * 0.12 + bowls(p, 40.0, 0.35) * 0.6 + abs(many2(p * 0.9 + 20.0) - 0.5) * 0.22;
          }`,
        tone: `float lake = crust(p), a = many2(p * 0.03 + 3.0), b = many2(p * 0.11 + 17.0), d = many2(p * 0.6);
          vec3 lum = vec3(dot(c, vec3(0.333))) * 2.3;
          vec3 soil = mix(vec3(1.0, 0.66, 0.15), vec3(1.0, 0.82, 0.36), smoothstep(0.35, 0.62, b)); soil = mix(soil, vec3(0.8, 0.36, 0.1), smoothstep(0.56, 0.74, a) * 0.8); soil = mix(soil, vec3(0.5, 0.52, 0.28), smoothstep(0.62, 0.75, many2(p * 0.07 + 40.0)) * 0.6);
          float snow = smoothstep(0.55, 0.68, many2(p * 0.16 + 60.0) + (d - 0.5) * 0.25) * flatland; soil = mix(soil, vec3(1.25, 1.24, 1.16), snow);
          float shoreline = smoothstep(9.0, 0.0, vLand.y - ${LAKE.toFixed(2)} + (b - 0.5) * 3.0) * smoothstep(3.0, -16.0, p.y); soil = mix(soil, vec3(0.16, 0.13, 0.12), shoreline * 0.93);
          c = mix(lum * soil, vec3(0.022, 0.02, 0.021) * (0.7 + d), lake);`,
        ember: `float lake = crust(p); if (lake > 0.0) { vec2 q = adrift(p); vec3 c = cells2(q * 0.21), d = cells2(q * 0.83 + 7.0);
            float wide = 0.016 + 0.045 * smoothstep(0.5, 0.78, many2(p * 0.035 + uTime * 0.012)) + far * 0.00035, seam = smoothstep(wide * 2.2, 0.0, c.y), hair = smoothstep(0.07, 0.0, d.y) * smoothstep(0.42, 0.7, many2(q * 0.3 + 11.0)) * smoothstep(90.0, 20.0, far);
            float open = smoothstep(0.69, 0.76, many2(q * 0.055 + 50.0) + 0.05 * sin(uTime * 0.21 + c.z * 6.0)), warm = exp(-c.y * 9.0) * 0.1;
            float heat = max(max(seam, hair * 0.55), open * (0.45 + 0.55 * many2(q * 0.9 - uTime * 0.12)));
            e = (mix(vec3(0.7, 0.05, 0.0), vec3(2.6, 0.62, 0.07), smoothstep(0.1, 0.6, heat)) + vec3(2.2, 1.9, 0.9) * smoothstep(0.72, 1.0, heat)) * heat * 1.25 + vec3(0.5, 0.05, 0.0) * warm;
            // the lake mirrors the wall of fire on its glassy skin
            e += vec3(0.75, 0.2, 0.035) * uPower * smoothstep(40.0, 420.0, -p.y) * smoothstep(900.0, 300.0, abs(p.x)) * 0.16; e *= lake; }`,
      },
    });
    // the light of the fire, from in front and low
    const blaze = new THREE.DirectionalLight(0xff6a22, 0.9);
    blaze.position.set(0, 30, -90), scene.add(blaze);

    // the fissure: vents along a bent line, each with its own strength that rises and sinks
    const VENTS = 11, FAR = -860, TALL = 500, vents = Array.from({ length: VENTS }, (_, i) => ({ x: (i / (VENTS - 1) - 0.5) * 1250 + (random() - 0.5) * 40, z: FAR + Math.sin(i * 1.1) * 46 + (random() - 0.5) * 20, p: 0.42 + 0.58 * Math.exp(-(((i - 4.6) / 3.1) ** 2)) * (0.75 + random() * 0.25) }));
    const GLOW = `vec3 hot(float h) { return h > 0.62 ? mix(vec3(3.4, 1.15, 0.16), vec3(5.2, 3.7, 1.9), (h - 0.62) / 0.38) : h > 0.28 ? mix(vec3(1.5, 0.2, 0.015), vec3(3.4, 1.15, 0.16), (h - 0.28) / 0.34) : vec3(1.5, 0.2, 0.015) * h / 0.28; }`;
    const uv_ = vents.map((v) => new THREE.Vector4(v.x, v.z, v.p, random() * 6.28)), share = { uTime: time, uVents: { value: uv_ }, uNoise: { value: filmNoise() } };
    const STRONG = `uniform float uTime; uniform vec4 uVents[${VENTS}]; float strong(int i) { vec4 v = uVents[i]; return v.z * (0.84 + 0.1 * sin(uTime * 0.23 + v.w) + 0.06 * sin(uTime * 0.61 + v.w * 3.0)); }`;
    // stones and shreds of lava on their way up and down
    const n = phone ? 5000 : 9000, quad = new THREE.InstancedBufferGeometry(), own = new Float32Array(n * 4), way = new Float32Array(n * 3);
    quad.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)), quad.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < n; i++) own.set([Math.floor(random() * VENTS), random(), 1 - random() ** 1.7 * 0.92, random()], i * 4), way.set([(random() + random() + random() - 1.5) * 1.1, (random() - 0.5) * 0.9, 0.5 + random() ** 4 * 2.6], i * 3);
    quad.setAttribute("aOwn", new THREE.InstancedBufferAttribute(own, 4)), quad.setAttribute("aWay", new THREE.InstancedBufferAttribute(way, 3)), quad.instanceCount = n;
    const shreds = new THREE.Mesh(quad, new THREE.ShaderMaterial({
      uniforms: share, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `${STRONG} attribute vec4 aOwn; attribute vec3 aWay; varying float vHeat, vSide;
        vec3 at(float k, vec4 v, float top) { return vec3(v.x + aWay.x * top * 0.42 * k + (aOwn.w - 0.5) * 62.0, ${LAKE.toFixed(2)} + top * 4.0 * k * (1.0 - k), v.y + aWay.y * top * 0.3 * k); }
        void main() {
          int i = int(aOwn.x); vec4 v = uVents[i]; float top = ${TALL.toFixed(1)} * strong(i) * aOwn.z, k = fract(aOwn.y + uTime / (30.0 * sqrt(aOwn.z)));
          vec4 a = viewMatrix * vec4(at(k, v, top), 1.0), b = viewMatrix * vec4(at(min(1.0, k + 0.006 + 0.004 * aWay.z), v, top), 1.0);
          vec2 dir = normalize(b.xy - a.xy + 1e-4); vec3 p = mix(a.xyz, b.xyz, position.y); p.xy += vec2(-dir.y, dir.x) * position.x * (0.6 + aWay.z * 0.8) + dir * (position.y - 0.5) * 2.0;
          vHeat = clamp(1.05 - k * (0.72 + 0.35 * aOwn.w) + 0.1 / (0.3 + aWay.z), 0.0, 1.0); vSide = position.x; gl_Position = projectionMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `varying float vHeat, vSide; ${GLOW} void main() { gl_FragColor = vec4(hot(vHeat) * (1.0 - vSide * vSide) * 0.34, 1.0); }`,
    }));
    shreds.frustumCulled = false, scene.add(shreds);
    // the body of the wall: sheets of glowing threads, one behind the other
    for (const [k, off] of [[0, 14], [1, -40]]) {
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1560, TALL * 1.06, 1, 1).translate(0, TALL * 0.53 + LAKE, 0), new THREE.ShaderMaterial({
        uniforms: { ...share, uOwn: { value: k * 13.7 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: "varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `${STRONG.replace("uniform float uTime;", "uniform float uTime, uOwn;")} varying vec2 vP; ${FILM} ${GLOW}
          void main() {
            float x = vP.x + uOwn * 1.6, y = vP.y - (${LAKE.toFixed(2)}), best = 0.0, jet = 0.0, fall = 0.0, high = 1.0; vec2 c = vec2(0.0);
            for (int i = 0; i < ${VENTS}; i++) { vec4 v = uVents[i]; float top = ${TALL.toFixed(1)} * strong(i) * (0.92 + 0.006 * uOwn), h = y / top; if (h > 1.0) continue;
              // a jet that widens as it slows, and the curtain that sinks back beside it
              float slow = sqrt(1.0 - h), dx = (x - v.x - sin(h * 3.0 + v.w + uOwn) * 9.0 * h) / (7.0 + 20.0 * h + 40.0 * h * h), g = exp(-dx * dx * 1.7) * smoothstep(1.0, 0.7, h);
              fall += exp(-pow((x - v.x) / (34.0 + 105.0 * slow), 2.0)) * smoothstep(1.0, 0.45, h) * 0.6; jet += g; if (g > best) best = g, high = h, c = vec2(dx * 1.7 + v.w * 9.0, 9.0 - slow * 9.0); }
            if (jet + fall < 0.004) discard;
            float up = film4(vec3(c.x, c.y - uTime * 0.36, uOwn + c.x * 0.1)), down = film4(vec3(x * 0.055, y * 0.013 + uTime * 0.13, uOwn + 5.0));
            float a = min(1.0, jet) * smoothstep(0.3, 0.66, up + 0.12 * (1.0 - high)), b = min(1.0, fall) * smoothstep(0.42, 0.74, down);
            vec3 col = hot(clamp(a * (1.0 - 0.5 * high) * (0.55 + 0.6 * up), 0.0, 1.0)) * a * 0.3 + hot(0.26 + 0.34 * down) * b * 0.34 + vec3(0.2, 0.035, 0.004) * min(1.0, fall) * (0.4 + down);
            col += hot(0.7) * exp(-y / 11.0) * (0.3 + 0.7 * down) * smoothstep(720.0, 480.0, abs(vP.x)) * 0.35;
            gl_FragColor = vec4(col, 1.0);
          }`,
      }));
      sheet.position.z = FAR + off, sheet.frustumCulled = false, scene.add(sheet);
    }
    // the gas shoots on, hundreds of kilometres up, spreads like an umbrella and freezes on its way down; in the light of the Sun it is bluish, the fire lights it from below
    const veil = new THREE.Mesh(new THREE.SphereGeometry(1900, 64, 40, 0, 6.2832, 0, 1.75), new THREE.ShaderMaterial({
      uniforms: { uTime: time, uPower: power, uNoise: share.uNoise }, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec3 vD; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform float uTime, uPower; varying vec3 vD; ${FILM}
        void main() {
          vec3 d = normalize(vD); float up = asin(clamp(d.y, -1.0, 1.0)), side = atan(d.x, -d.z), r = length(vec2(side * 0.8 * cos(up), up + 0.12)), a = atan(side * 0.8, up + 0.12);
          float thread = noise(vec3(a * 6.0, r * 1.1 - uTime * 0.05, 3.0)) * 0.6 + noise(vec3(a * 13.0, r * 2.1 - uTime * 0.08, 5.0)) * 0.4, fine = noise(vec3(a * 27.0, r * 2.6 - uTime * 0.12, 9.0)), stem = exp(-pow(side / (0.5 + up * 0.75), 2.0));
          float gas = stem * (0.25 + 1.1 * smoothstep(0.35, 0.75, thread)) * (0.5 + fine) * exp(-r * 1.15), brim = exp(-pow((r - 1.22 + 0.05 * sin(a * 5.0)) / 0.17, 2.0)) * (0.35 + thread) * smoothstep(1.7, 0.6, abs(a)) * 0.35;
          vec3 col = vec3(0.17, 0.21, 0.32) * (gas * 0.42 + brim * 0.3) + vec3(1.15, 0.27, 0.045) * uPower * gas * exp(-max(up, 0.0) * 5.2) * 0.34;
          gl_FragColor = vec4(col, 1.0);
        }`,
    }));
    veil.frustumCulled = false, veil.renderOrder = -1, scene.add(veil);

    const spot = hung(V(0.3, 0.7, -0.78), 19.3), jupiter = giant(spot.radius, { colours: ["#4c4a50", "#6a5c54", "#8c7460", "#a88a6c", "#8a5c3e", "#b89c7c", "#9c6844", "#c8b496", "#d4c4a8", "#7c4a30", "#8e5636", "#c4ae90", "#d2c2a6", "#a07a5a", "#7e5238", "#b49a7c", "#94765c", "#74645a", "#565058"], turb: 0.045, sun, rim: 0x9a8670, spot: [-0.42, -0.36, 0.83, 0.13], spotColour: 0xb0603e, shade: 0.92 });
    jupiter.position.copy(spot.at), jupiter.rotation.set(0.1, 0, 0.32), jupiter.renderOrder = -2, scene.add(jupiter);

    // snow of sulphur dioxide, and bombs of lava that come down round about
    const flakes = swarm(scene, phone ? 420 : 800, 0.045, 0xfff6e4, { opacity: 0.75 }), fly = Array.from({ length: flakes.at.length / 3 }, () => ({ x: random() * 40 - 20, y: random() * 12, z: random() * 40 - 20, v: 0.12 + random() * 0.2, s: random() * 6.28 }));
    const lump_ = new THREE.IcosahedronGeometry(1, 3), sh = lump_.attributes.position, tip = V(0, 0, 0);
    for (let i = 0; i < sh.count; i++) tip.fromBufferAttribute(sh, i), tip.multiplyScalar(0.7 + noise(tip.x * 2 + 5, tip.y * 2 + tip.z * 1.7) * 0.6), sh.setXYZ(i, tip.x, tip.y * 0.8, tip.z);
    lump_.computeVertexNormals();
    const bombs = Array.from({ length: 7 }, (_, i) => {
      const heat = { value: 1 }, skin = new THREE.MeshStandardMaterial({ color: 0x191412, roughness: 0.9 });
      skin.onBeforeCompile = (s) => { s.uniforms.uHeat = heat, s.uniforms.uNoise = share.uNoise; s.vertexShader = s.vertexShader.replace("void main() {", "varying vec3 vO; void main() { vO = position;"); s.fragmentShader = s.fragmentShader.replace("void main() {", `varying vec3 vO; uniform float uHeat; ${FILM} void main() {`).replace("#include <emissivemap_fragment>", "float cr = pow(ridge(vO * 2.6 + 4.0), 3.0), h = uHeat * (0.45 + 0.9 * cr); totalEmissiveRadiance += mix(vec3(0.9, 0.06, 0.0), vec3(4.2, 1.7, 0.4), smoothstep(0.35, 1.1, h)) * smoothstep(0.08, 0.6, h);"); };
      const ball = new THREE.Mesh(lump_, skin), halo = flare(1, 0xff7a2c, 2.4);
      ball.castShadow = true, scene.add(ball, halo);
      return { ball, halo, heat, wait: 3 + i * 4.5, t: -1, size: 0.16 + random() * 0.34, from: V(0, 0, 0), to: V(0, 0, 0) };
    });
    const sparks = swarm(scene, 160, 0.09, 0xffa040, { glowing: true, opacity: 1 }), spray = Array.from({ length: 160 }, () => ({ p: V(0, -50, 0), v: V(0, 0, 0), life: 0 }));
    const lamp = new THREE.PointLight(0xff7020, 0, 26, 1.6);
    scene.add(lamp);
    mirror(renderer, scene, 0x140c0c, 0x4a3018, sun, 0.35);
    let flash = 0;
    return {
      bloom: [0.2, 0.55, 0.95],
      update(dt, now, rig) {
        time.value = now;
        power.value = 0.86 + 0.09 * Math.sin(now * 1.7) + 0.05 * Math.sin(now * 4.3 + 1);
        blaze.intensity = 0.9 * power.value;
        jupiter.material.uniforms.uTime.value = now * 0.3;
        const { x: ex, z: ez } = rig.position;
        fly.forEach((f, i) => { f.y -= f.v * dt; if (f.y < 0) f.y += 12; const w = (v, e) => e + ((((v - e + 20) % 40) + 40) % 40) - 20; flakes.set(i, w(f.x + Math.sin(now * 0.3 + f.s) * 0.4, ex), f.y + height(ex, ez), w(f.z, ez)); });
        flakes.done();
        for (const b of bombs) {
          b.wait -= dt;
          if (b.t < 0 && b.wait < 0) {
            const a = random() * 6.2832, d = 9 + random() * 24;
            b.to.set(ex + Math.cos(a) * d, 0, ez + Math.sin(a) * d), b.to.y = height(b.to.x, b.to.z), b.from.set(b.to.x * 0.4 + (random() - 0.5) * 60, 0, -260), b.t = 0, b.heat.value = 1.15;
          }
          if (b.t < 0) { b.ball.visible = b.halo.visible = b.heat.value > 0 && b.wait > -1 && b.heat.value < 1; if (b.ball.visible) (b.heat.value = Math.max(0.001, b.heat.value - dt * 0.05)), (b.halo.material.opacity = b.heat.value * 0.5); continue; }
          b.t += dt / 6.5;
          const k = Math.min(1, b.t);
          b.ball.position.lerpVectors(b.from, b.to, k), b.ball.position.y = b.to.y + 4 * 70 * k * (1 - k) + (k < 1 ? 0 : -b.size * 0.3);
          b.ball.rotation.set(k * 14, k * 9, 0), b.ball.scale.setScalar(b.size), b.ball.visible = b.halo.visible = true;
          b.halo.position.copy(b.ball.position), b.halo.scale.setScalar(b.size * 15), b.halo.material.opacity = 1;
          if (k < 1) continue;
          b.t = -1, b.wait = 14 + random() * 16, b.heat.value = 0.99, flash = 1, lamp.position.copy(b.to).y += 0.8;
          loud.hit("bomb" + Math.round(now), now, now, { volume: 0.35, pitch: 60, long: 1.2, sharp: 260 });
          let k2 = 0;
          for (const s of spray) if (s.life <= 0 && k2++ < 46) { const a = random() * 6.2832, r = random() * 2.4; s.p.copy(b.to).y += 0.15; s.v.set(Math.cos(a) * r, 1.2 + random() * 3.2, Math.sin(a) * r), (s.life = 1.6 + random() * 2.2); }
        }
        spray.forEach((s, i) => { if (s.life > 0) { s.life -= dt, s.v.y -= 1.8 * dt, s.p.addScaledVector(s.v, dt); const y = height(s.p.x, s.p.z); if (s.p.y < y) (s.p.y = y + 0.02), s.v.multiplyScalar(0.2); if (s.life <= 0) s.p.y = -90; } sparks.set(i, s.p.x, s.p.y, s.p.z); });
        sparks.done();
        flash *= Math.exp(-dt * 1.1), lamp.intensity = flash * 60;
        loud.rumble(0.34 + 0.08 * Math.sin(now * 0.7), 62);
      },
      dispose: () => loud.stop(),
    };
  },
};

// ---- Daphnis: in the gap of Saturn's rings
// The visitor stands at 55 degrees north on the side of the moon that always faces Saturn. In the frame of the rings (x: the way Daphnis flies,
// S: towards Saturn, N: north, out of the ring plane) the edge of the rings is 18.8 km off and 3.1 km lower; 1 km is drawn as 20 units.
const RING_S = V(0, 0.574, -0.819), RING_N = V(0, 0.819, 0.574), ringSun = [-0.975, 0.14, 0.15], KM = 20;
const RINGWAVE = `
  float swell(float x) { return smoothstep(1.0, 17.0, x) * exp(-max(x, 0.0) / 190.0); }
  // the wake of the moon: crests that fan out, highest at the edge. In truth one wave is about 200 km long; here they stand five times closer together, as high as they are
  float beat(float x, float v) { return 6.2832 * x / (1.5 * (21.0 + v)) + 2.4; }
  float rise(float x, float v) { float w = swell(x), c = 0.5 + 0.5 * cos(beat(x, v)); return w * exp(-v / 8.5) * (5.4 * c * c - 1.6) + 0.35 * exp(-v / 3.0) * cos(beat(x, v) * 2.0) * w; }`;
export const daphnis = {
  id: "daphnis", gravity: 0.00036, simGravity: 0.05, push: 0.7, speed: 1.6, reach: 42, pitch: 0.4, look: V(0, 40, -90),
  turning: true, spots: [[7.5, -5.25, 4], [-7.75, -4, 4], [1.5, -14.25, 4], [-0.25, 7, 3.5]],
  shots: [{ x: 0, z: 5, yaw: -0.25, pitch: 0.42 }, { x: 3, z: 0, yaw: -0.85, pitch: 0.4 }, { x: -3, z: 0, yaw: 0.75, pitch: 0.3 }, { x: 0, z: -6, yaw: 0, pitch: 0.56 }],
  tourShots: [{ x: 3, z: 0, yaw: -0.85, pitch: 0.4, fov: 74 }, { x: -3, z: 0, yaw: 0.75, pitch: 0.3, fov: 78 }, { x: 0, z: -6, yaw: 0, pitch: 0.56, fov: 80 }, { x: -1, z: 14, yaw: -0.2, pitch: 0.16, fov: 74 }],
  height: heightOf({ seed: 521, rough: 0.5, bumps: 60, hills: 5, radius: 3800, shape: (x, z, h) => h + (1 - Math.abs(noise(x / 26 + 7, z / 26) * 2 - 1)) ** 2 * 1.6 - 0.8 + noise(x / 70, z / 70 + 3) * 5 * smooth(Math.hypot(x, z), 30, 120) }),
  text: {
    de: { title: "Daphnis: Mitten in Saturns Ringen", landing: "Landung auf Daphnis, einem Mini-Mond, der mitten in den Ringen des Saturn fliegt.", note: "Der Mond ist nur etwa acht Kilometer groß.", jumped: "Vorsicht: Mit einem kräftigen Sprung kämst du hier nie wieder herunter.",
      spots: [["Die Wellen", "Wo der Mond vorbeizieht, zerrt seine Schwerkraft am Rand der Ringe. Eisbrocken türmen sich zu Wellen auf, bis fast vier Kilometer hoch. Hier stehen sie enger beisammen als in Wirklichkeit und fließen im Zeitraffer."], ["Die Lücke", "Daphnis hat sich eine eigene Gasse freigeräumt. Sie ist 42 Kilometer breit und zieht sich einmal ganz um den Saturn."], ["Saturn", "Er ist hier hundertmal so breit wie unser Vollmond. Die dunklen Streifen auf ihm sind die Schatten seiner Ringe."], ["Fast nichts wiegt etwas", "Ein ganzes Auto wöge hier nur so viel wie bei uns ein Hühnerei. Der Boden ist vermutlich feiner Eisstaub, den der Mond aus den Ringen aufgesammelt hat."]] },
    en: { title: "Daphnis: inside Saturn's rings", landing: "Landing on Daphnis, a mini moon that flies in the middle of Saturn's rings.", note: "The moon is only about eight kilometres across.", jumped: "Careful: with a strong jump you would never come down again here.",
      spots: [["The waves", "Where the moon passes, its gravity tugs at the edge of the rings. Chunks of ice pile up into waves almost four kilometres high. Here they stand closer together than they really do, and flow in time-lapse."], ["The gap", "Daphnis has cleared a lane of its own. It is 42 kilometres wide and runs once all the way round Saturn."], ["Saturn", "Here it is a hundred times as wide as our full Moon. The dark stripes on it are the shadows of its rings."], ["Almost nothing weighs anything", "A whole car would weigh no more here than a hen's egg does at home. The ground is probably fine ice dust that the moon has gathered from the rings."]] },
  },
  build(ctx) {
    const { scene, height, phone, renderer, quiet, camera } = ctx, random = rand(91), loud = sounds(quiet), time = { value: 0 };
    const sun = V(1, 0, 0).multiplyScalar(ringSun[0]).addScaledVector(RING_S, ringSun[1]).addScaledVector(RING_N, ringSun[2]).normalize();
    barren(ctx, {
      sun, sunSize: 0.09, blaze: 120, light: 3.8, fill: [0xb8a888, 0x6a645c, 0.8], maps: { base: [206, 200, 190], spread: 26, stones: 380, pits: 120, regolith: 700, seed: 523 }, rocks: 0xa8a49c, big: 2, many: 0.7,
      relief: { land: "float land(vec2 p) { return many2(p * 0.4) * 0.34 + many2(p * 2.1) * 0.07 + bowls(p, 9.0, 0.3) * 0.8 + bowls(p + 40.0, 31.0, 0.35) * 0.7; }", tone: "c *= 1.45 + 0.4 * many2(p * 0.3); c = mix(c, c * vec3(0.9, 0.96, 1.06), smoothstep(0.45, 0.7, many2(p * 0.05 + 9.0)));", strength: 1.1 },
    });
    // Saturn, 52 degrees wide, its pole along the axis of the rings
    const spot = hung(RING_S, 52), saturn = giant(spot.radius, { colours: ["#8a8068", "#c9b68c", "#b09468", "#e4d2a4", "#c4a878", "#ecdcb4", "#d2b688", "#e6d2a4", "#bfa274", "#dcc89a", "#a08c6c", "#8c8270"], turb: 0.025, sun, ring: [1.24, 2.27], rim: 0x907858 });
    saturn.position.copy(spot.at), saturn.quaternion.setFromUnitVectors(V(0, 1, 0), RING_N);
    const far = new THREE.Group();
    far.add(saturn), scene.add(far);
    // the sheet of the rings from its edge on, finest where it is nearest
    const nx = phone ? 260 : 380, nv = phone ? 80 : 120, sheet = new THREE.PlaneGeometry(2, 1, nx, nv).translate(0, 0.5, 0);
    const ring = new THREE.Mesh(sheet, new THREE.ShaderMaterial({
      uniforms: { uTime: time, uNoise: { value: filmNoise() }, uSun: { value: V(...ringSun).normalize() }, uS: { value: RING_S }, uN: { value: RING_N } }, transparent: true, side: THREE.DoubleSide,
      vertexShader: `uniform vec3 uS, uN; varying vec2 vRing; varying float vDeep, vFar; ${RINGWAVE}
        void main() {
          float x = 26.0 * sinh(4.4 * position.x), v = 6.0 * (exp(5.2 * position.y) - 1.0), h = rise(x, v);
          float s = 18.8 + v + 3.4 * swell(x) * exp(-v / 14.0) * sin(beat(x, 0.0)) + x * x / 273.0 * 0.001;
          vec3 p = ${KM.toFixed(1)} * (vec3(x, 0.0, 0.0) + uS * s + uN * (h - 3.1));
          vRing = vec2(x, v); vDeep = h; vFar = length(p) / ${KM.toFixed(1)};
          p *= min(1.0, 760.0 / length(p)); /* nearer than the face of Saturn behind it */ gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform float uTime; uniform vec3 uSun; varying vec2 vRing; varying float vDeep, vFar; ${FILM} ${RINGWAVE}
        // chunks and clumps, drawn out along the way they fly; they stream past and are laid anew before the shear smears them
        float clumps(vec2 p, float soft) { return noise(vec3(p.x * 0.9, p.y * 2.6, 1.0)) * 0.45 + noise(vec3(p.x * 2.7, p.y * 6.5, 5.0)) * 0.3 + (noise(vec3(p.x * 8.0, p.y * 17.0, 9.0)) - 0.5) * 0.36 * soft + (noise(vec3(p.x * 23.0, p.y * 37.0, 13.0)) - 0.5) * 0.3 * soft * soft + 0.125; }
        void main() {
          float x = vRing.x, v = vRing.y, near = smoothstep(120.0, 22.0, vFar), rate = 0.55 * (21.0 + v) / 21.0, a = fract(uTime / 16.0), b = fract(uTime / 16.0 + 0.5);
          float grain = mix(clumps(vec2(x - rate * 16.0 * (a - 0.5), v), near), clumps(vec2(x - rate * 16.0 * (b - 0.5) + 31.0, v + 11.0), near), abs(a * 2.0 - 1.0));
          float e = 0.05 + vFar * 0.002, w = swell(x) * exp(-v / 8.5), bump = 0.5 * near + 0.1, h = rise(x, v);
          float rx = (rise(x + e, v) - h) / e, rv = (rise(x, v + e) - h) / e;
          vec3 n = normalize(vec3(-rx, -rv, 1.0)); n = normalize(n + vec3((grain - 0.45) * -1.1 * bump, (noise(vec3(x * 3.0, v * 7.0, 21.0)) - 0.5) * 1.2 * bump, 0.0));
          // the shadow of the crests: a walk from here towards the Sun
          float shade = 1.0, d = 0.35; for (int i = 0; i < 11; i++) { float up = h + 0.12 + d * uSun.z / 0.97, top = rise(x + uSun.x * d, max(0.0, v + uSun.y * d)); shade = min(shade, 1.0 - smoothstep(-0.05, 0.3 + d * 0.03, top - up)); d *= 1.42; }
          float day = max(0.0, dot(n, uSun)), through = max(0.0, -dot(n, uSun)) * 0.16;
          // fine ringlets: a tone that only depends on the way to the edge
          float lines = 0.72 + 0.3 * noise(vec3(v * 0.33, 0.5, 3.0)) + 0.24 * (noise(vec3(v * 1.7, 0.5, 7.0)) - 0.5) + 0.2 * (noise(vec3(v * 6.0, 0.5, 11.0)) - 0.5) * near;
          vec3 tone = mix(vec3(0.84, 0.66, 0.47), vec3(0.98, 0.88, 0.74), smoothstep(0.3, 0.7, grain)) * lines;
          vec3 col = tone * ((day * 2.9 + through) * shade * (0.55 + 0.9 * grain) + vec3(0.05, 0.043, 0.032));
          // here and there a flat face of ice flashes up
          col += vec3(1.0, 0.97, 0.9) * smoothstep(0.86, 0.95, noise(vec3(x * 31.0 - uTime * 4.0, v * 43.0, uTime * 0.6))) * near * shade * (0.3 + 2.0 * w);
          float edge = smoothstep(0.0, 0.5 + 0.6 * w, v - 0.7 * (1.0 - grain) * (0.3 + w)), hole = smoothstep(0.2, 0.42, grain + 0.32 - 0.2 * w);
          gl_FragColor = vec4(col, edge * mix(0.62, 0.97, hole) * smoothstep(1050.0, 500.0, max(abs(x), v)));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    ring.frustumCulled = false, ring.renderOrder = -1, far.add(ring);
    // glitter thrown up over the crests, and chunks of ice that drift through the gap past the moon
    const n = phone ? 1500 : 3000, dust = swarm(scene, n, 3.4, 0xfff4e2, { opacity: 0.8 }), bits = Array.from({ length: n }, () => ({ x: 6 + random() ** 1.5 * 150, v: random() ** 2 * 7, h: random() ** 2.4 * 2.2, s: random() }));
    scene.remove(dust.points), far.add(dust.points);
    const swell = (x) => smooth(x, 1, 17) * Math.exp(-Math.max(x, 0) / 190), beat = (x, v) => (6.2832 * x) / (1.5 * (21 + v)) + 2.4, rise = (x, v) => { const c = 0.5 + 0.5 * Math.cos(beat(x, v)); return swell(x) * Math.exp(-v / 8.5) * (5.4 * c * c - 1.6); };
    const block = new THREE.IcosahedronGeometry(1, 3), bp = block.attributes.position, tip = V(0, 0, 0);
    for (let i = 0; i < bp.count; i++) tip.fromBufferAttribute(bp, i), tip.multiplyScalar(0.62 + noise(tip.x * 1.7 + 5, tip.y * 1.7 + tip.z * 1.3) * 0.75), bp.setXYZ(i, tip.x, tip.y * 0.8, tip.z);
    block.computeVertexNormals();
    const drift = phone ? 70 : 120, chunks = new THREE.InstancedMesh(block, new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.75 }), drift), m = new THREE.Matrix4(), q = new THREE.Quaternion(), turn = new THREE.Euler(), size = V(1, 1, 1), at = V(0, 0, 0);
    const fly = Array.from({ length: drift }, () => ({ x: random() * 320 - 160, y: 9 + random() ** 1.4 * 70, z: -20 - random() * 170, s: 0.12 + random() ** 4 * 2.6, w: random() - 0.5, v: 1.6 + random() * 1.4 }));
    chunks.frustumCulled = false, scene.add(chunks);
    const shine = new THREE.DirectionalLight(0xffdca0, 0.35);
    shine.position.copy(RING_S).multiplyScalar(100), scene.add(shine);
    mirror(renderer, scene, 0x2a2620, 0x6a6458, sun, 0.4);
    const eye = V(0, 0, 0);
    return {
      bloom: [0.3, 0.5, 0.9],
      update(dt, now) {
        time.value = now, saturn.material.uniforms.uTime.value = now * 0.3;
        camera.getWorldPosition(eye), far.position.copy(eye);
        for (let i = 0; i < n; i++) {
          const b = bits[i], x = 6 + ((b.x + now * 0.55) % 156), s = 18.8 + b.v + 3.4 * swell(x) * Math.exp(-b.v / 14) * Math.sin(beat(x, 0)), h = rise(x, b.v) + b.h * swell(x) * Math.exp(-b.v / 5) - 3.1;
          dust.set(i, x * KM, (RING_S.y * s + RING_N.y * h) * KM, (RING_S.z * s + RING_N.z * h) * KM);
        }
        dust.done();
        fly.forEach((f, i) => { f.x -= f.v * dt; if (f.x < -160) f.x += 320; chunks.setMatrixAt(i, m.compose(at.set(f.x, f.y + Math.sin(f.x * 0.02 + f.w * 9) * 3, f.z), q.setFromEuler(turn.set(now * f.w * 0.5, now * f.w * 0.7, i)), size.setScalar(f.s))); });
        chunks.instanceMatrix.needsUpdate = true;
        loud.rumble(0.09 + 0.03 * Math.sin(now * 0.4), 48);
      },
      dispose: () => loud.stop(),
    };
  },
};

// ---- Enceladus: between the geysers
// A crack of the tiger stripes near the south pole, against the light: ice dust shines brightest when the Sun stands behind it.
const crackA = (x) => -27 + 3.4 * Math.sin(x * 0.055 + 0.6) + 1.3 * Math.sin(x * 0.17 + 2), crackB = (x) => 62 + 5 * Math.sin(x * 0.04 + 2) + 1.6 * Math.sin(x * 0.15);
const CRACKS = `float crackA(float x) { return -27.0 + 3.4 * sin(x * 0.055 + 0.6) + 1.3 * sin(x * 0.17 + 2.0); } float crackB(float x) { return 62.0 + 5.0 * sin(x * 0.04 + 2.0) + 1.6 * sin(x * 0.15); }`;
export const enceladusjets = {
  id: "enceladusjets", gravity: 0.113, push: 1.3, speed: 2.2, reach: 40, edge: -19.5, pitch: 0.24, look: V(0, 50, -90),
  turning: true, spots: [[-0.5, -12.25, 4], [-12.75, -10.25, 4], [8.5, -4, 4], [-1, 14.25, 3.5]],
  shots: [{ x: 0, z: 6, yaw: 0.05, pitch: 0.3 }, { x: 1, z: -7, yaw: 0.12, pitch: 0.42 }, { x: -7, z: -2, yaw: 0.5, pitch: 0.02 }, { x: 5, z: 1, yaw: -0.5, pitch: 0.24 }],
  tourShots: [{ x: 1, z: -7, yaw: 0.12, pitch: 0.42, fov: 80 }, { x: -3, z: -18.8, yaw: 0.3, pitch: -0.34, fov: 78 }, { x: 5, z: 1, yaw: -0.5, pitch: 0.24, fov: 70 }, { x: 0, z: 20, yaw: 0.1, pitch: 0.34, fov: 82 }],
  height: heightOf({ seed: 733, rough: 0.7, bumps: 0, hills: 12, radius: 252000, shape: (x, z, h) => {
    const a = Math.abs(z - crackA(x)), b = Math.abs(z - crackB(x)), d = Math.min(a, b), rag = (noise(x / 2.3, z / 2.3) - 0.5) * 1.6;
    // two banks of broken ice, and between them the crack
    return h + 1.1 * Math.exp(-(((d - 6) / 3.4) ** 2)) * (0.6 + noise(x / 5, z / 5) * 0.8) - 15 * (1 - smooth(d + rag, 1.2, 3.4)) + 2.2 * smooth(noise(x / 34 + 9, z / 34), 0.5, 0.9) * smooth(Math.hypot(x, z), 10, 40) * 3;
  } }),
  text: {
    de: { title: "Enceladus: Zwischen den Geysiren", landing: "Landung am Südpol des Saturnmonds Enceladus. Hier sprüht ein verborgenes Meer ins All.", note: "Rund −200 °C. In den Rissen ist es viel wärmer.", jumped: "Fast schwerelos: Mit voller Kraft kämst du hier vierzig Meter hoch.",
      spots: [["Die Geysire", "Aus Rissen im Eis schießen Wasserdampf und Eiskörnchen, mit rund 400 Metern pro Sekunde. Das ist schneller als der Schall bei uns."], ["Das Meer darunter", "Unter dem Eis liegt ein Ozean aus salzigem Wasser. Eine Sonde flog mitten durch die Fontänen und fand Stoffe darin, die auch das Leben auf der Erde braucht."], ["Saturn", "Am Südpol steht er immer am Horizont und geht nie auf oder unter. Seine Ringe siehst du genau von der Kante, als dünnen Strich."], ["Ewiger Schneefall", "Ein Teil der Körnchen sinkt als feinster Schnee zurück. Der Rest entkommt und bildet einen eigenen Ring um den Saturn."]] },
    en: { title: "Enceladus: between the geysers", landing: "Landing at the south pole of Saturn's moon Enceladus. Here a hidden sea sprays into space.", note: "About −200 °C. Inside the cracks it is much warmer.", jumped: "Almost weightless: with all your strength you would get forty metres high here.",
      spots: [["The geysers", "Water vapour and grains of ice shoot out of cracks in the ice at about 400 metres a second. That is faster than sound travels at home."], ["The sea below", "Under the ice lies an ocean of salty water. A probe flew right through the fountains and found substances in them that life on Earth needs too."], ["Saturn", "At the south pole it always stands on the horizon and never rises or sets. You see its rings exactly from the edge, as a thin line."], ["Endless snowfall", "Some of the grains sink back as the finest snow. The rest escape and form a ring of their own round Saturn."]] },
  },
  build(ctx) {
    const { scene, height, phone, renderer, quiet, camera } = ctx, random = rand(57), loud = sounds(quiet), time = { value: 0 };
    const sun = V(-0.3, 0.27, -0.92).normalize();
    barren(ctx, {
      sun, sunSize: 0.1, blaze: 210, light: 3.0, fill: [0x8fa6d0, 0x566884, 0.62], maps: { base: [206, 216, 228], spread: 22, stones: 160, pits: 40, regolith: 520, seed: 735 }, rocks: 0xdfe8f2, jagged: true, big: 4.2, many: 0.9,
      keepStones: (x, z, s) => Math.min(Math.abs(z - crackA(x)), Math.abs(z - crackB(x))) > 4 + s,
      relief: {
        strength: 1.2, uniforms: { uTime: time },
        land: `uniform float uTime; ${CRACKS}
          float fissure(vec2 p) { return cells2(vec2(p.x * 0.035 + p.y * 0.012, p.y * 0.13) + (vec2(soft2(p * 0.4), soft2(p * 0.4 + 30.0)) - 0.5) * 0.16).y; }
          float land(vec2 p) { float drift = many2(vec2(p.x * 0.5 + p.y * 0.14, p.y * 0.17)); return drift * 0.42 + many2(p * 2.3) * 0.05 + abs(soft2(p * 0.21 + 9.0) - 0.5) * 0.5 + smoothstep(0.0, 0.05, fissure(p)) * 0.12; }`,
        tone: `float d = min(abs(p.y - crackA(p.x)), abs(p.y - crackB(p.x))), blue = exp(-d / 5.5) * 0.85, seam = smoothstep(0.05, 0.0, fissure(p));
          c *= 1.12 + 0.24 * many2(p * 0.4); c *= mix(vec3(1.0), vec3(0.42, 0.72, 0.94), clamp(blue + seam * 0.75 + 0.6 * smoothstep(0.55, 0.75, many2(p * 0.04 + 70.0)), 0.0, 1.0));
          float bands = 0.8 + 0.4 * soft2(vec2(vLand.y * 2.6, p.x * 0.05)); c = mix(c, c * vec3(0.5, 0.82, 1.05) * bands, 1.0 - flatland);`,
        ember: `float d = min(abs(p.y - crackA(p.x)), abs(p.y - crackB(p.x))); e = vec3(0.03, 0.2, 0.33) * exp(-d * d / 7.0) * (0.7 + 0.3 * soft2(p * 0.4 + uTime * 0.3));
          // the grains of the snow flash against the light
          vec2 g = p * 26.0; vec3 o = own3(floor(g)); float s = smoothstep(0.42, 0.1, length(fract(g) - 0.3 - 0.4 * o.xy)) * step(0.965, o.z); e += vec3(0.9, 0.97, 1.0) * s * (0.5 + 0.5 * sin(o.x * 90.0 + dot(vViewPosition, vec3(3.0, 2.0, 1.0)))) * smoothstep(16.0, 3.0, far) * flatland;`,
      },
    });
    // Saturn at the horizon, 29 degrees wide, almost against the light; its rings are a line
    const spot = hung(V(0.52, 0.17, -0.84), 29), pole = V(0, 1, 0).addScaledVector(spot.at.clone().normalize(), -0.17).normalize(), saturn = new THREE.Group();
    saturn.add(giant(spot.radius, { colours: ["#8a8068", "#c9b68c", "#b09468", "#e4d2a4", "#c4a878", "#ecdcb4", "#d2b688", "#e6d2a4", "#bfa274", "#dcc89a", "#a08c6c", "#8c8270"], turb: 0.025, sun, ring: [1.24, 2.27], rim: 0xb09868 }));
    const hoop = rings(spot.radius * 1.24, spot.radius * 2.27, SATURN_RINGS);
    saturn.add(hoop);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(spot.radius * 4.54, 1.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 1.05, 0.84), transparent: true, opacity: 0.6, fog: false, side: THREE.DoubleSide }));
    line.position.copy(spot.at).multiplyScalar(-0.27).add(V(0, 0, 0)), line.rotation.x = 0;
    saturn.position.copy(spot.at), saturn.quaternion.setFromUnitVectors(V(0, 1, 0), pole);
    scene.add(saturn);
    const face = new THREE.Group();
    face.add(line), line.position.set(0, 0, 0), face.position.copy(spot.at).multiplyScalar(0.72), face.scale.setScalar(0.72), face.lookAt(0, 0, 0), scene.add(face);

    // the jets: each a tall sheet that always turns to the eye, threads of ice dust racing up in it
    const JETS = phone ? 22 : 30, quad = new THREE.InstancedBufferGeometry(), own = new Float32Array(JETS * 4), two = new Float32Array(JETS * 4), vents = [];
    quad.setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 25 }, (_, i) => [-1, i / 24, 0, 1, i / 24, 0]).flat(), 3));
    quad.setIndex(Array.from({ length: 24 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2]).flat());
    for (let i = 0; i < JETS; i++) {
      const row = i < JETS * 0.4 ? 0 : i < JETS * 0.65 ? 1 : 2, k = row === 0 ? i / (JETS * 0.4 - 1) : row === 1 ? (i - JETS * 0.4) / (JETS * 0.25) : (i - JETS * 0.65) / (JETS * 0.35);
      const x = row === 0 ? (k - 0.5) * 118 + (random() - 0.5) * 7 : row === 1 ? (k - 0.5) * 190 + random() * 9 : (k - 0.45) * 760 + random() * 40, z = row === 0 ? crackA(x) : row === 1 ? crackB(x) : -330 + Math.sin(x * 0.006) * 60, big = 0.55 + random() * 0.75;
      own.set([x, z, (row === 2 ? 520 : 330) * (0.6 + big * 0.6), random()], i * 4), two.set([(random() - 0.5) * 0.24, (random() - 0.5) * 0.14, (row === 2 ? 1.3 : 1) * big, big], i * 4), row < 2 && vents.push([x, z, big]);
    }
    quad.setAttribute("aOwn", new THREE.InstancedBufferAttribute(own, 4)), quad.setAttribute("aTwo", new THREE.InstancedBufferAttribute(two, 4)), quad.instanceCount = JETS;
    const jets = new THREE.Mesh(quad, new THREE.ShaderMaterial({
      uniforms: { uTime: time, uNoise: { value: filmNoise() }, uSun: { value: sun } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 aOwn, aTwo; uniform vec3 uSun; varying vec3 vP; varying vec3 vOwn; varying float vNear, vShine;
        void main() {
          float y = position.y * position.y; vec3 base = vec3(aOwn.x, -9.0, aOwn.y), axis = normalize(vec3(aTwo.x, 1.0, aTwo.y)), p = base + axis * y * aOwn.z, look = p - cameraPosition;
          vec3 side = normalize(cross(axis, look)); float wide = aTwo.z * (1.1 + 0.085 * y * aOwn.z);
          p += side * position.x * wide * 1.5; vP = vec3(position.x * 1.5 * wide, y, wide); vOwn = vec3(aOwn.w, aOwn.z, aTwo.w); vNear = length(p - cameraPosition);
          vShine = 0.34 + 1.15 * pow(max(0.0, dot(normalize(look), uSun)), 5.0); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform float uTime; varying vec3 vP; varying vec3 vOwn; varying float vNear, vShine; ${FILM}
        void main() {
          float y = vP.y, m = y * vOwn.y, seed = vOwn.x * 57.0, side = vP.x / vP.z, x = side + (noise(vec3(m * 0.05 - uTime * 1.5, seed, 2.0)) - 0.5) * 0.7 * smoothstep(0.02, 0.4, y);
          float pulse = 0.72 + 0.28 * sin(uTime * (0.35 + vOwn.x * 0.5) + seed), body = exp(-x * x * 3.4), core = exp(-x * x * 30.0) * exp(-y * 6.0);
          float threads = noise(vec3(x * 5.0 + seed, m * 0.035 - uTime * 3.1, seed)) * 0.5 + noise(vec3(x * 13.0 + seed, m * 0.06 - uTime * 4.6, seed + 4.0)) * 0.3 + noise(vec3(x * 31.0, m * 0.11 - uTime * 6.8, seed + 9.0)) * 0.2;
          float puffs = noise(vec3(x * 2.2 + seed, m * 0.07 - uTime * 2.2, uTime * 0.25 + seed));
          float a = (body * smoothstep(0.3, 0.8, threads * 0.8 + puffs * 0.3) * 0.5 + core * 1.1) * pulse * (exp(-y * 9.0) + 0.42 * exp(-y * 2.4)) * smoothstep(1.0, 0.5, y) * smoothstep(1.5, 1.0, abs(side)) * smoothstep(1.0, 9.0, vNear);
          vec3 col = mix(vec3(0.34, 0.58, 1.0), vec3(0.96, 0.97, 1.0), clamp(vShine * 0.3 + core + a * 0.5, 0.0, 1.0));
          gl_FragColor = vec4(col * a * vShine, 1.0);
        }`,
    }));
    jets.frustumCulled = false, scene.add(jets);
    // the low curtain of vapour along the crack
    const strip = new THREE.PlaneGeometry(1, 1, 120, 1), sp = strip.attributes.position, curtain = [];
    for (const [line_, long] of [[crackA, 150], [crackB, 200]]) {
      const g = strip.clone(), at = g.attributes.position, along = new Float32Array(at.count * 2);
      for (let i = 0; i < at.count; i++) { const x = sp.getX(i) * long, y = sp.getY(i) + 0.5; at.setXYZ(i, x, -7 + y * 36, line_(x)); along.set([x, y], i * 2); }
      g.setAttribute("aAlong", new THREE.BufferAttribute(along, 2)), curtain.push(g);
    }
    for (const g of curtain) {
      const mist = new THREE.Mesh(g, new THREE.ShaderMaterial({
        uniforms: { uTime: time, uNoise: { value: filmNoise() }, uSun: { value: sun } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: "attribute vec2 aAlong; varying vec2 vP; varying vec3 vD; void main() { vP = aAlong; vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }",
        fragmentShader: `uniform float uTime; uniform vec3 uSun; varying vec2 vP; varying vec3 vD; ${FILM}
          void main() { float y = vP.y, s = film4(vec3(vP.x * 0.16, y * 2.6 - uTime * 0.75, 3.0)), f = noise(vec3(vP.x * 1.1, y * 5.0 - uTime * 1.9, 7.0)), hot = 0.3 + 1.5 * pow(max(0.0, dot(normalize(vD), uSun)), 5.0);
            float a = smoothstep(0.25, 0.8, s * 0.8 + f * 0.25) * exp(-y * 3.4) * smoothstep(0.0, 0.12, y) * smoothstep(1.0, 0.7, y); gl_FragColor = vec4(vec3(0.55, 0.76, 1.0) * a * hot * 0.42, 1.0); }`,
      }));
      mist.frustumCulled = false, scene.add(mist);
    }
    // grains shot up out of the vents, and the finest snow sinking everywhere
    const n = phone ? 900 : 1800, up = swarm(scene, n, 0.16, 0xffffff, { glowing: true, opacity: 0.9 }), grains = Array.from({ length: n }, () => { const v = vents[Math.floor(random() * vents.length)]; return { v, x: (random() - 0.5) * 2, z: (random() - 0.5) * 2, k: random(), s: 0.12 + random() * 0.2 }; });
    const flakes = swarm(scene, phone ? 700 : 1300, 0.02, 0xffffff, { opacity: 0.8 }), fly = Array.from({ length: flakes.at.length / 3 }, () => ({ x: random() * 30, y: random() * 11, z: random() * 30, v: 0.1 + random() * 0.16, s: random() * 6.28 }));
    // someone who stands before it, for the size of it all
    const who = astronaut({ hands: [[-0.62, 1.62, 0.2], [0.6, 1.66, 0.16]], elbows: [[-0.5, 1.4, 0.05], [0.5, 1.42, 0.05]] });
    who.position.set(5.2, height(5.2, -18.6) - 0.02, -18.6), who.rotation.y = Math.PI + 0.25, scene.add(who);
    who.traverse((o) => o.isMesh && (o.castShadow = true));
    mirror(renderer, scene, 0x1c2430, 0x8098b8, sun, 0.5);
    const eye = V(0, 0, 0);
    return {
      bloom: [0.4, 0.6, 0.85],
      update(dt, now, rig) {
        time.value = now;
        saturn.children[0].material.uniforms.uTime.value = now * 0.3;
        camera.getWorldPosition(eye);
        grains.forEach((g, i) => { const k = (g.k + now * g.s) % 1, y = 60 * k * (1.7 - 0.7 * k), w = 0.7 + y * 0.075 * g.v[2]; up.set(i, g.v[0] + g.x * w, -6 + y, g.v[1] + g.z * w); });
        up.done();
        const base = height(rig.position.x, rig.position.z), wrap = (v, e, l) => e + ((((v - e + l / 2) % l) + l) % l) - l / 2;
        fly.forEach((f, i) => { f.y -= f.v * dt; if (f.y < 0) f.y += 11; flakes.set(i, wrap(f.x + Math.sin(now * 0.3 + f.s) * 0.5, eye.x, 30), base + f.y, wrap(f.z, eye.z, 30)); });
        flakes.done();
        loud.hiss?.(0.16 + 0.05 * Math.sin(now * 0.6), 1500), loud.rumble(0.16 + 0.05 * Math.sin(now * 0.9), 44);
      },
      dispose: () => loud.stop(),
    };
  },
};
