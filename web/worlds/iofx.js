// What comes out of the ground on Io besides the fire: gas full of ash, white vapour where lava meets the frost, bombs that burst,
// little stones that hop when the ground shakes, and the lander that shows how large all this is.
import * as THREE from "three";
import { V, noise } from "./kit.js";
import { yard } from "./iss.js";
import { filmNoise, FILM } from "./sunfire.js";

// ---- one picture of cloud, reckoned once at the start and closed at its rims: r heaped billows, g wide soft drifts, b torn wisps
export function cloudTile(renderer, phone) {
  const n = phone ? 512 : 1024, to = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false }), before = renderer.getRenderTarget(), room = new THREE.Scene();
  Object.assign(to.texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 vS; void main() { vS = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `varying vec2 vS;
      vec2 h2(vec2 i, float per) { i = mod(i, per); return fract(sin(vec2(dot(i, vec2(127.1, 311.7)), dot(i, vec2(269.5, 183.3))) + per * 1.37) * 43758.5453); }
      float value(vec2 p, float per) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(h2(i, per).x, h2(i + vec2(1.0, 0.0), per).x, f.x), mix(h2(i + vec2(0.0, 1.0), per).x, h2(i + 1.0, per).x, f.x), f.y); }
      float many(vec2 uv, float per) { float v = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { v += a * value(uv * per, per); per *= 2.0; a *= 0.5; } return v / 0.984; }
      float heap(vec2 p, float per) { vec2 i = floor(p), f = fract(p); float m = 4.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), r = g + 0.1 + 0.8 * h2(i + g, per) - f; m = min(m, dot(r, r)); } return max(0.0, 1.0 - sqrt(m)); }
      void main() { vec2 uv = vS, w = vec2(many(uv, 5.0), many(uv + 0.37, 5.0)) - 0.5, q = uv + w * 0.045;
        float r = heap(q * 4.0, 4.0) * 0.44 + heap(q * 9.0 + 0.3, 9.0) * 0.27 + heap(q * 19.0 + 0.6, 19.0) * 0.16 + heap(q * 41.0, 41.0) * 0.09 + many(q, 60.0) * 0.06;
        gl_FragColor = vec4(smoothstep(0.12, 0.88, r), smoothstep(0.2, 0.8, many(uv + w * 0.1, 4.0)), smoothstep(0.2, 0.8, many(uv + w * 0.32, 9.0)), 1.0); }` }));
  plane.frustumCulled = false, room.add(plane), renderer.setRenderTarget(to), renderer.render(room, new THREE.Camera()), renderer.setRenderTarget(before), plane.geometry.dispose(), plane.material.dispose();
  return to;
}

// ---- the banks of gas and ash behind the fire and, thin and dark, before it. The fire lights every heap from below
export function gasBank({ scene, cloud, time, power, rise, z, low, wide = 2600, high = 1000, front = false, seed = 0 }) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high).translate(0, high / 2 + low, 0), new THREE.ShaderMaterial({
    uniforms: { uCloud: { value: cloud }, uTime: time, uPower: power, uRise: rise, uFin: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: "varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D uCloud; uniform float uTime, uPower, uRise, uFin; varying vec2 vP;
      float thick(vec2 q, vec2 w) { vec3 a = texture2D(uCloud, q + w * 0.05).rgb, b = texture2D(uCloud, q * 2.7 + w * 0.08 + vec2(0.31, -uTime * 0.021)).rgb; return a.r * 0.52 + b.r * 0.26 + a.g * 0.22; }
      void main() {
        float y = vP.y - (${low.toFixed(1)}), x = vP.x; if (uRise <= 0.0) discard;
        // it grows with the fire: highest over the strongest vent, flattening out to the sides
        float top = (${front ? "95.0 + 85.0" : "235.0 + 330.0"} * exp(-pow((x + 120.0) / 330.0, 2.0)) + ${front ? "0.0" : "190.0"} * uFin * exp(-pow((x - 110.0) / 230.0, 2.0))) * uRise, k = y / max(top, 1.0); if (k > 1.6) discard;
        vec2 q = vec2(x * (1.0 - 0.16 * min(k, 1.0)), y * 0.86) / ${front ? "330.0" : "560.0"} + vec2(${seed.toFixed(2)}, -uTime * ${front ? "0.020" : "0.026"}), w = texture2D(uCloud, q * 0.43 + vec2(uTime * 0.0021, 0.17)).gb - 0.5;
        float d = thick(q, w), under = thick(q - vec2(0.0, 0.030), w), aside = thick(q + vec2(0.024, 0.0) * sign(x + 120.0), w);
        float body = d + 0.72 - k * 0.95 - smoothstep(620.0, 1240.0, abs(x)) * 0.9, a = smoothstep(${front ? "0.62, 1.20" : "0.34, 0.92"}, body) * smoothstep(0.0, ${front ? "26.0" : "10.0"}, y);
        if (a < 0.004) discard;
        // the side of each heap that looks down to the fire glows, the rest is dark ash
        float facing = clamp(0.46 + (d - under) * 1.9 + (d - aside) * 0.7, 0.0, 1.0), near = exp(-y / ${front ? "60.0" : "190.0"}) * exp(-pow((x + 60.0) / 720.0, 2.0)), hollow = smoothstep(0.20, 0.80, d);
        vec3 fire = mix(vec3(0.95, 0.17, 0.022), vec3(1.45, 0.52, 0.12), near * facing) * uPower * near * (0.22 + 0.95 * facing) * (0.45 + 0.55 * hollow);
        vec3 col = fire * ${front ? "0.30" : "0.62"} + vec3(0.034, 0.026, 0.023) * (0.45 + hollow) + vec3(0.050, 0.045, 0.043) * hollow * smoothstep(0.2, 1.0, k); // (brown and grey like ash, never blue)
        gl_FragColor = vec4(col, min(a, 1.0) * ${front ? "0.62" : "0.93"});
      }`,
  }));
  mesh.position.z = z, mesh.frustumCulled = false, mesh.renderOrder = front ? 2 : -0.5, scene.add(mesh);
  return mesh;
}

// ---- single puffs near the visitor: vapour from the frost, dust of a blow, the trail behind a bomb. A ring of places used over and over
export function puffs({ scene, cloud, time, power, n = 160 }) {
  const quad = new THREE.InstancedBufferGeometry(), from = new Float32Array(n * 4).fill(-999), go = new Float32Array(n * 4).fill(1), look = new Float32Array(n * 4);
  quad.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)), quad.setIndex([0, 1, 2, 0, 2, 3]), quad.instanceCount = n;
  const set = Object.entries({ aFrom: from, aGo: go, aLook: look }).map(([name, list]) => { const a = new THREE.InstancedBufferAttribute(list, 4).setUsage(THREE.DynamicDrawUsage); quad.setAttribute(name, a); return a; });
  const mesh = new THREE.Mesh(quad, new THREE.ShaderMaterial({
    uniforms: { uCloud: { value: cloud }, uTime: time, uPower: power }, transparent: true, depthWrite: false,
    // aFrom: place and moment, aGo: way and length of life, aLook: size, own number, kind (0 white vapour .. 1 dark ash), thickness
    vertexShader: `attribute vec4 aFrom, aGo, aLook; uniform float uTime; varying vec2 vQ, vUv; varying vec4 vKind; varying float vFade, vUp;
      void main() {
        float age = (uTime - aFrom.w) / aGo.w; if (age <= 0.0 || age >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vec3 c = aFrom.xyz + aGo.xyz * aGo.w * (1.0 - exp(-2.4 * age)) / 2.4; float size = aLook.x * (0.30 + 1.25 * sqrt(age)), turn = aLook.y * 6.28 + (aLook.y - 0.5) * age * 1.4;
        vec4 v = viewMatrix * vec4(c, 1.0); v.xy += position.xy * size; vec4 w = inverse(viewMatrix) * v; vUp = (w.y - aFrom.y) / size; vQ = position.xy;
        vUv = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * position.xy * (0.17 + 0.05 * aLook.y) + vec2(aLook.y * 7.3, aLook.y * 3.1); vKind = vec4(aLook.zw, age, aLook.y);
        vFade = smoothstep(0.0, 0.10, age) * pow(1.0 - age, 1.5) * smoothstep(0.7, 2.6, -v.z); gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `uniform sampler2D uCloud; uniform float uPower; varying vec2 vQ, vUv; varying vec4 vKind; varying float vFade, vUp;
      void main() {
        float r = length(vQ); if (r > 1.0) discard; vec3 t = texture2D(uCloud, vUv + vec2(0.0, vKind.z * 0.05)).rgb, u = texture2D(uCloud, vUv * 2.3 + 0.4).rgb; float d = t.r * 0.6 + u.r * 0.25 + t.b * 0.15;
        float a = smoothstep(0.30, 0.95, d + 0.62 - r * 1.05 - vKind.z * 0.10) * vFade * vKind.y * smoothstep(-0.02, 0.30, vUp); if (a < 0.003) discard;
        // lit from the fire's side: low down and from behind, so that the rims shine
        float lit = clamp(0.35 + (d - 0.45) * 1.3 - vQ.y * 0.22 + r * 0.25, 0.0, 1.3); vec3 own = mix(vec3(0.86, 0.80, 0.72), vec3(0.12, 0.10, 0.10), vKind.x);
        gl_FragColor = vec4(own * (vec3(1.0, 0.50, 0.24) * uPower * lit * 0.62 + vec3(0.085, 0.090, 0.110)), a);
      }`,
  }));
  mesh.frustumCulled = false, mesh.renderOrder = 3, scene.add(mesh);
  let next = 0;
  return { mesh, puff(x, y, z, { up = 0.5, away = [0, 0], life = 5, size = 1.4, ash = 0, thick = 0.5, own = 0.5 } = {}) { const i = next++ % n; from.set([x, y, z, time.value], i * 4), go.set([away[0], up, away[1], life], i * 4), look.set([size, own, ash, thick], i * 4); for (const a of set) a.needsUpdate = true; } };
}

// ---- glowing pieces of a burst bomb: they fly their arcs, stay where they fall, half in the ground, and go dark
export function shards({ scene, shape, height, n = 56, cool = 11 }) {
  const heat = new Float32Array(n), geometry = shape.clone(), skin = new THREE.MeshStandardMaterial({ color: 0x1b1a1c, roughness: 0.85 }), hot = new THREE.InstancedBufferAttribute(heat, 1).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("aHeat", hot);
  skin.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: filmNoise() };
    s.vertexShader = s.vertexShader.replace("void main() {", "attribute float aHeat; varying float vHeat; varying vec3 vO; void main() { vHeat = aHeat; vO = position + float(gl_InstanceID) * 3.7;");
    s.fragmentShader = s.fragmentShader.replace("void main() {", `varying float vHeat; varying vec3 vO; ${FILM} void main() {`).replace("#include <emissivemap_fragment>", "float cr = pow(ridge(vO * 2.4), 2.0), h = vHeat * (0.55 + 0.85 * cr); totalEmissiveRadiance += mix(vec3(0.75, 0.045, 0.0), vec3(4.6, 1.9, 0.42), smoothstep(0.35, 1.15, h)) * smoothstep(0.05, 0.55, h);");
  };
  const mesh = new THREE.InstancedMesh(geometry, skin, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), k = V(0, 0, 0);
  mesh.frustumCulled = false, mesh.castShadow = true, scene.add(mesh);
  const all = Array.from({ length: n }, () => ({ p: V(0, -60, 0), v: V(0, 0, 0), s: 0, spin: 0, turn: 0, rest: true }));
  let next = 0;
  return {
    mesh,
    burst(at, size, random, count = 9) {
      for (let i = 0; i < count; i++) { const a = random() * 6.2832, r = 0.5 + random() * 1.9, s = all[next % n]; s.p.copy(at).y += size * 0.5, s.v.set(Math.cos(a) * r, 0.9 + random() * 2.3, Math.sin(a) * r), Object.assign(s, { s: size * (0.14 + 0.36 * random() ** 2), spin: 2 + random() * 5, turn: random() * 6, rest: false }), (heat[next++ % n] = 1.15); }
    },
    step(dt) {
      all.forEach((s, i) => {
        if (heat[i] > 0) heat[i] = Math.max(0, heat[i] - (dt / cool) * (0.35 + heat[i]));
        if (!s.rest) {
          s.v.y -= 1.8 * dt, s.p.addScaledVector(s.v, dt), (s.turn += s.spin * dt);
          const y = height(s.p.x, s.p.z) + 0.05 + s.s * 0.12; // (bedded in: most of the piece's lower half is below the ground)
          if (s.p.y < y && s.v.y < 0) (s.p.y = y), s.v.y < -0.9 ? (s.v.multiplyScalar(0.35), (s.v.y = Math.abs(s.v.y) * 0.6), (s.spin *= 0.4)) : (s.rest = true);
        }
        mesh.setMatrixAt(i, m.compose(s.p, q.setFromEuler(e.set(s.turn, s.turn * 0.7, i)), k.setScalar(s.s)));
      });
      mesh.instanceMatrix.needsUpdate = hot.needsUpdate = true;
    },
  };
}

// ---- little stones that lie loose: when the ground shakes they hop, high and slowly as things fall here
export function hoppers({ scene, shape, height, material, random, n = 110, clear = () => true }) {
  const mesh = new THREE.InstancedMesh(shape, material, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), k = V(0, 0, 0);
  const all = Array.from({ length: n }, () => { let x = 0, z = 0; for (let i = 0; i < 20; i++) { (x = (random() - 0.5) * 24), (z = -10 + random() * 27); if (clear(x, z)) break; } const s = 0.022 + 0.055 * random() ** 2; return { x, z, s, low: height(x, z) + 0.055 + s * 0.15, y: 0, v: 0, a: random() * 6, b: random() * 6, spin: 0 }; });
  mesh.frustumCulled = false, mesh.castShadow = mesh.receiveShadow = true, scene.add(mesh);
  let first = true;
  return { mesh, step(dt, quake) {
    let moved = first; first = false;
    all.forEach((s, i) => {
      if (s.y <= 0 && s.v <= 0 && quake > 0.2 && random() < quake * dt * 4.5) (s.v = 0.35 + random() * 0.85 * quake), (s.spin = (random() - 0.5) * 9);
      if (s.y > 0 || s.v > 0) { moved = true, s.v -= 1.8 * dt, (s.y += s.v * dt), (s.a += s.spin * dt); if (s.y <= 0) (s.y = 0), (s.v = 0); }
      if (moved) mesh.setMatrixAt(i, m.compose(k.set(s.x, s.low + s.y, s.z), q.setFromEuler(e.set(s.a, s.b, s.a * 0.6)), V(s.s, s.s, s.s)));
    });
    if (moved) mesh.instanceMatrix.needsUpdate = true;
  } };
}

// ---- what its metal mirrors: the wall of fire along the horizon, brown smoke above it, black sky, the yellow ground, the small far Sun
function fireRoom(renderer, sun) {
  const room = new THREE.Scene(), ball = new THREE.Mesh(new THREE.SphereGeometry(10, 96, 64), new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uNoise: { value: filmNoise() }, uSun: { value: sun.clone().normalize() } },
    vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 uSun; varying vec3 vD; ${FILM}
      void main() { vec3 d = normalize(vD); float a = atan(d.x, -d.z), h = d.y, there = smoothstep(1.35, 0.55, abs(a));
        float jets = smoothstep(0.42, 0.78, film4(vec3(a * 7.0, 1.0, 3.0)) * 0.7 + film4(vec3(a * 23.0, h * 3.0, 9.0)) * 0.3), top = 0.10 + 0.52 * jets;
        vec3 col = vec3(0.010, 0.008, 0.010) + vec3(0.20, 0.062, 0.022) * film4(d * 3.0) * exp(-max(h, 0.0) * 2.6) * (0.25 + there);
        col += (vec3(9.0, 3.1, 0.62) * jets + vec3(1.7, 0.36, 0.05)) * there * smoothstep(top, top * 0.35, h) * smoothstep(-0.03, 0.01, h);
        col += vec3(0.13, 0.085, 0.050) * smoothstep(-0.2, 0.9, d.z) * exp(-max(h, 0.0) * 1.2); vec3 land = vec3(0.24, 0.150, 0.060) * (0.4 + 0.9 * film4(d * 6.0)) * (0.35 + 0.9 * there); col = mix(land, col, smoothstep(-0.03, 0.0, h));
        col += vec3(1.6, 1.6, 1.7) * smoothstep(0.992, 0.997, dot(d, uSun)) + vec3(0.07, 0.075, 0.09) * pow(max(dot(d, uSun), 0.0), 5.0); gl_FragColor = vec4(col, 1.0); }`,
  }));
  room.add(ball); const maker = new THREE.PMREMGenerator(renderer), map = maker.fromScene(room, 0.004).texture;
  maker.dispose(), ball.geometry.dispose(), ball.material.dispose(); return map;
}

// ---- the lander, built the way the Moon landers were: a box of eight sides in crumpled foil on four sprung legs, above it the small angular cabin
// with two slanted windows, thrusters on booms, tanks, dishes. Local +z is its front with porch and ladder. 4.6 m high at size 1
export function lander(scene, renderer, sun, height, x, z, turn, size = 1, phone = false) {
  height = height.surface ?? height; // (the ground as it is drawn, not as it is reckoned: on a slope they differ by a hand)
  const g = new THREE.Group(), y = yard(), { box, cyl, ring, rod, hose, grip, ball, frame, lay } = y, base = height(x, z), S = Math.sin, C = Math.cos, pi = Math.PI, cell = phone ? 0.075 : 0.04;
  // foil is never flat: folds and buckles are in the shape itself
  const buckle = (a, b) => { const n = noise(a * 3.1, b * 3.1), m = noise(a * 7.3 + 9, b * 7.3 + 4), k = noise(a * 15 + 3, b * 15 + 8); return (1 - Math.abs(2 * n - 1)) * 0.034 + (1 - Math.abs(2 * m - 1)) * 0.020 + (1 - Math.abs(2 * k - 1)) * 0.008 - 0.03; };
  let piece = 0;
  // a sheet between four corners (from outside: below left, below right, above right, above left), held at its rim
  const sheet = (name, a, b, c, d, deep = 1) => {
    const [A, B, D, E] = [a, b, c, d].map((q) => V(...q)), w = A.distanceTo(B), h = A.distanceTo(E), shape = new THREE.PlaneGeometry(1, 1, Math.max(2, Math.round(w / cell)), Math.max(2, Math.round(h / cell))), at = shape.attributes.position, uv = shape.attributes.uv, out = B.clone().sub(A).cross(E.clone().sub(A)).normalize(), own = ++piece * 5.7, p = V(), q = V();
    for (let i = 0; i < at.count; i++) { const u = uv.getX(i), v = uv.getY(i), rim = Math.min(1, Math.min(u * w, (1 - u) * w, v * h, (1 - v) * h) / 0.09); p.lerpVectors(A, B, u), q.lerpVectors(E, D, u), p.lerp(q, v).addScaledVector(out, (0.012 + buckle(u * w + own, v * h)) * rim * deep), at.setXYZ(i, p.x, p.y, p.z); }
    shape.computeVertexNormals(), lay(name, shape, [0, 0, 0], null, [w, h]);
  };
  const crumpled = (name, shape, at, turn_, metres, deep = 1) => { const p = shape.attributes.position, n = shape.attributes.normal, own = ++piece * 3.3; for (let i = 0; i < p.count; i++) { const k = buckle(p.getX(i) + p.getZ(i) * 0.7 + own, p.getY(i) - p.getZ(i) * 0.6) * deep; p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k); } shape.computeVertexNormals(), lay(name, shape, at, turn_, metres); };
  const lathe = (name, line, at, turn_ = null, sides = 48) => { const r = Math.max(...line.map((q) => q[0])); lay(name, new THREE.LatheGeometry(line.map(([a, b]) => new THREE.Vector2(a, b)), sides), at, turn_, [6.283 * r, 0.6]); };

  // the lower body: four broad sides and four narrow ones that carry the legs
  const LOW = 1.02, HIGH = 2.12, corner = []; for (let i = 0; i < 4; i++) for (const s of [-0.30, 0.30]) { const a = i * pi / 2 + s; corner.push([S(a) * 1.78, C(a) * 1.78]); }
  const at = (i, h, k = 1) => [corner[(i + 8) % 8][0] * k, h, corner[(i + 8) % 8][1] * k], WALL = ["blackwrap", "goldwrap", "goldwrap", "goldwrap", "goldwrap", "silverwrap", "goldwrap", "goldwrap"];
  for (let i = 0; i < 8; i++) {
    sheet(WALL[i], at(i, LOW), at(i + 1, LOW), at(i + 1, HIGH), at(i, HIGH)), sheet("goldwrap", at(i, HIGH, 0.45), at(i, HIGH), at(i + 1, HIGH), at(i + 1, HIGH, 0.45), 0.5), sheet("blackwrap", at(i, LOW, 0.3), at(i + 1, LOW, 0.3), at(i + 1, LOW), at(i, LOW), 0.5);
    // edges: folded strips over the corners, held by small clamps
    rod("strut", at(i, LOW, 1.004), at(i, HIGH, 1.004), 0.014, 8), rod("strut", at(i, HIGH, 1.004), at(i + 1, HIGH, 1.004), 0.020, 8), rod("dark", at(i, LOW, 1.004), at(i + 1, LOW, 1.004), 0.020, 8);
    for (const h of [0.22, 0.5, 0.78]) box("strut", 0.05, 0.035, 0.05, at(i, LOW + (HIGH - LOW) * h, 1.006), [0, Math.atan2(corner[i][0], corner[i][1]), 0], 0.004);
  }
  // on the broad sides: bays with doors, a cooler of quartz mirrors, tool boxes, pipes with clamps
  for (let i = 0; i < 4; i++) {
    const a = (i + 0.5) * pi / 2, r = 1.78 * C(pi / 4 - 0.30);
    frame([S(a) * r, 0, C(a) * r], [0, a, 0], () => {
      if (i === 0) { box("hull", 0.74, 0.62, 0.20, [-0.12, 1.55, 0.10], null, 0.02), box("dark", 0.60, 0.012, 0.02, [-0.12, 1.55, 0.205], null, 0), grip([-0.30, 1.72, 0.20], [0.06, 1.72, 0.20], [0, 0, 1], 0.010); for (const [dx, dy] of [[-0.44, 0.27], [0.20, 0.27], [-0.44, -0.27], [0.20, -0.27]]) cyl("strut", 0.018, 0.018, 0.03, [dx, 1.55 + dy, 0.205], [pi / 2, 0, 0], 12); }
      if (i === 1) box("silverwrap", 0.66, 0.5, 0.24, [0.1, 1.5, 0.12], null, 0.03), box("strut", 0.70, 0.03, 0.26, [0.1, 1.77, 0.12], null, 0.006), box("dark", 0.16, 0.14, 0.12, [-0.44, 1.74, 0.07], null, 0.01);
      if (i === 2) cyl("silverwrap", 0.20, 0.20, 0.62, [0, 1.52, 0.20], [0, 0, pi / 2], 28), ring("strut", 0.205, 0.010, [-0.2, 1.52, 0.20], [0, pi / 2, 0], 28), ring("strut", 0.205, 0.010, [0.2, 1.52, 0.20], [0, pi / 2, 0], 28);
      if (i === 3) { box("strut", 0.86, 0.66, 0.05, [0.02, 1.56, 0.045], null, 0.012), lay("mirrors", new THREE.PlaneGeometry(0.78, 0.58), [0.02, 1.56, 0.0725], null, [0.78, 0.58]); }
      hose("dark", [[-0.62, 1.16, 0.03], [-0.3, 1.13, 0.055], [0.1, 1.15, 0.05], [0.46, 1.12, 0.055], [0.62, 1.18, 0.03]], 0.013, 22), hose("strut", [[0.60, 1.2, 0.04], [0.58, 1.5, 0.05], [0.60, 1.9, 0.045], [0.5, 2.08, 0.04]], 0.010, 18);
      for (const dx of [-0.4, 0, 0.4]) box("strut", 0.03, 0.05, 0.05, [dx, 1.14, 0.045], null, 0.004);
    });
  }
  // the engine: a bell with cooling hoops, soot inside, and tank bottoms beside it
  lathe("dark", [[0.415, 0.42], [0.400, 0.50], [0.345, 0.66], [0.265, 0.82], [0.175, 0.96], [0.125, 1.05]], [0, 0, 0]), lathe("dark", [[0.110, 1.05], [0.160, 0.96], [0.250, 0.82], [0.330, 0.66], [0.385, 0.50], [0.405, 0.42], [0.415, 0.42]], [0, 0, 0]);
  for (const [r, h] of [[0.418, 0.425], [0.378, 0.57], [0.308, 0.74], [0.214, 0.90]]) ring("strut", r, 0.009, [0, h, 0], [pi / 2, 0, 0]);
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * pi / 2; crumpled(i % 2 ? "silverwrap" : "blackwrap", new THREE.SphereGeometry(0.36, 36, 24), [S(a) * 0.92, 1.06, C(a) * 0.92], null, [2.26, 1.13], 0.4); }

  // four legs, each down to the ground that is under it: outrigger, sprung main strut, two side struts, a dish of a foot
  for (let i = 0; i < 4; i++) {
    const a = i * pi / 2, s = S(a), c = C(a), r = 2.86, P = (q, h, side = 0) => [s * q + c * side, h, c * q - s * side];
    const wx = x + (C(turn) * s * r + S(turn) * c * r) * size, wz = z + (C(turn) * c * r - S(turn) * s * r) * size, low = (height(wx, wz) - base + 0.060) / size; // (the little stones of the ground stand a few centimetres above its smooth height)
    const top = P(1.98, 2.02), knee = P(2.42, 2.02 + (low + 0.16 - 2.02) * 0.5), foot = P(r, low + 0.16);
    rod("goldwrap", top, knee, 0.092, 24), rod("strut", knee, foot, 0.058, 24), rod("strut", P(2.405, 2.02 + (low + 0.16 - 2.02) * 0.485), P(2.45, 2.02 + (low + 0.16 - 2.02) * 0.535), 0.108, 28), ball("strut", 0.10, top), ball("strut", 0.082, foot);
    for (const e of [-1, 1]) {
      rod("strut", P(1.70, 2.09, e * 0.50), top, 0.030, 12), rod("strut", P(1.70, 1.52, e * 0.50), top, 0.024, 12), rod("blackwrap", P(1.70, 1.06, e * 0.50), P(2.46, 2.02 + (low + 0.16 - 2.02) * 0.56, e * 0.03), 0.046, 16), rod("strut", P(1.70, 1.06, e * 0.50), P(1.95, 1.055, e * 0.35), 0.053, 16);
      ball("strut", 0.055, P(1.70, 1.06, e * 0.50)), ball("strut", 0.050, P(1.70, 2.09, e * 0.50));
    }
    hose("dark", [P(1.80, 1.98, 0.10), P(2.12, 1.80, 0.12), P(2.40, 1.30, 0.13), P(2.58, 0.80, 0.08)], 0.011, 22);
    // the foot: a dish of honeycomb in foil, its rim turned up, sunk a little into the crust
    // (a ball joint lets it lie flat on sloping ground)
    const e = 0.36 * size, gx = (height(wx + e, wz) - height(wx - e, wz)) / (2 * e), gz = (height(wx, wz + e) - height(wx, wz - e)) / (2 * e), lean = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(-gx, 1, -gz).applyAxisAngle(V(0, 1, 0), -turn).normalize()));
    frame(P(r, low), [lean.x, lean.y, lean.z], () => { lathe("goldwrap", [[0.0, -0.19], [0.20, -0.18], [0.31, -0.10], [0.41, 0.01], [0.465, 0.085], [0.470, 0.105]], [0, 0, 0], null, 56), lathe("strut", [[0.470, 0.105], [0.452, 0.105], [0.39, 0.068], [0.25, 0.050], [0.10, 0.052], [0.085, 0.10], [0.0, 0.12]], [0, 0, 0], null, 56), ring("strut", 0.462, 0.010, [0, 0.103, 0], [pi / 2, 0, 0], 56); });
    // the ladder down the front leg
    if (i === 0) { const on = (h, e) => { const t = (2.02 - h) / (2.02 - low - 0.16); return P(1.98 + (r - 1.98) * t + 0.12, h, e); }; for (const e of [-0.21, 0.21]) rod("strut", on(2.12, e), on(low + 0.72, e), 0.017, 10), rod("strut", on(1.7, e), P(2.08, 1.7, 0), 0.010, 8), rod("strut", on(1.05, e), P(2.40, 1.05, 0), 0.010, 8); for (let h = low + 0.80; h < 2.06; h += 0.225) rod("rail", on(h, -0.21), on(h, 0.21), 0.013, 10); }
  }
  // the porch before the hatch
  box("strut", 0.78, 0.03, 0.68, [0, 2.22, 1.72], null, 0.006); for (let k = 0; k < 7; k++) box("strut", 0.74, 0.016, 0.020, [0, 2.243, 1.44 + k * 0.095], null, 0);
  for (const e of [-0.37, 0.37]) grip([e, 2.24, 1.46], [e, 2.24, 2.0], [0, 5.2, 0], 0.013), rod("strut", [e, 2.21, 1.95], [e * 0.8, 1.95, 1.70], 0.014, 10);

  // the cabin: an angular body of plates, no two sides alike, its face drawn back beside a flat brow
  const prism = (name, line, deep, z0, r = 0.022) => { const s = new THREE.Shape(line.map(([a, b]) => new THREE.Vector2(a, b))), shape = new THREE.ExtrudeGeometry(s, { depth: deep - r * 2, bevelEnabled: true, bevelSize: r, bevelOffset: -r, bevelThickness: r, bevelSegments: 2 }); lay(name, shape, [0, 0, z0 + r]); };
  cyl("strut", 1.02, 1.12, 0.12, [0, 2.21, -0.10], null, 48), ring("dark", 1.09, 0.022, [0, 2.17, -0.10], [pi / 2, 0, 0], 64);
  prism("hull", [[-0.60, 2.27], [0.60, 2.27], [1.00, 2.66], [1.04, 3.28], [0.70, 3.82], [-0.70, 3.82], [-1.04, 3.28], [-1.00, 2.66]], 1.28, -0.38);
  prism("hull", [[-0.50, 2.33], [0.50, 2.33], [0.80, 2.70], [0.30, 3.02], [0.30, 3.70], [-0.30, 3.70], [-0.30, 3.02], [-0.80, 2.70]], 0.20, 0.86, 0.018);
  for (const h of [-0.36, 0.12, 0.88]) { const L = [[-0.60, 2.27], [0.60, 2.27], [1.00, 2.66], [1.04, 3.28], [0.70, 3.82], [-0.70, 3.82], [-1.04, 3.28], [-1.00, 2.66]]; L.forEach((q, k) => { const n = L[(k + 1) % 8]; rod("strut", [q[0] * 1.002, q[1], h], [n[0] * 1.002, n[1], h], 0.013, 8); }); }
  // the slanted windows: thick frame, set-back glass, light inside, a shade above
  for (const e of [-1, 1]) {
    const T = [[0.36, 3.60], [0.86, 3.40], [0.44, 3.00]].map(([a, b]) => [a * e, b]), mid = [(T[0][0] + T[1][0] + T[2][0]) / 3, (T[0][1] + T[1][1] + T[2][1]) / 3], grow = (k) => { const l = T.map(([a, b]) => new THREE.Vector2(mid[0] + (a - mid[0]) * k, mid[1] + (b - mid[1]) * k)); return e < 0 ? l.reverse() : l; };
    const rim = new THREE.Shape(grow(1.18)); rim.holes.push(new THREE.Path(grow(0.90).reverse())); lay("dark", new THREE.ExtrudeGeometry(rim, { depth: 0.045, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), [0, 0, 0.905]);
    lay("pane", new THREE.ShapeGeometry(new THREE.Shape(grow(0.92))), [0, 0, 0.912]); T.forEach((q, k) => { const n = T[(k + 1) % 3]; for (let j = 0; j < 4; j++) { const f = (j + 0.5) / 4, X = (q[0] + (n[0] - q[0]) * f - mid[0]) * 1.07 + mid[0], Y = (q[1] + (n[1] - q[1]) * f - mid[1]) * 1.07 + mid[1]; cyl("strut", 0.009, 0.009, 0.012, [X, Y, 0.962], [pi / 2, 0, 0], 8); } });
  }
  // the hatch with its hinge and handle, rails beside it, two small lamps over the porch
  box("strut", 0.66, 0.60, 0.05, [0, 2.66, 1.07], null, 0.016), box("hull", 0.58, 0.52, 0.05, [0, 2.66, 1.09], null, 0.016), grip([-0.16, 2.62, 1.115], [0.16, 2.62, 1.115], [0, 0, 0.8], 0.011); for (const h of [2.50, 2.82]) cyl("strut", 0.018, 0.018, 0.09, [-0.31, h, 1.105], null, 12);
  for (const e of [-0.40, 0.40]) grip([e, 2.42, 1.06], [e, 2.90, 1.06], [0, 0, 1], 0.011);
  // two lamps, one on an arm at the brow, one low beside the hatch; blankets over the chin, each side its own
  rod("strut", [0.34, 3.74, 0.90], [0.40, 3.86, 1.26], 0.012, 10), cyl("dark", 0.055, 0.040, 0.09, [0.40, 3.84, 1.28], [pi / 2 + 1.0, 0, 0], 18), lay("lamp", new THREE.CircleGeometry(0.044, 20), [0.40, 3.815, 1.319], [1.0, 0, 0]), cyl("dark", 0.045, 0.035, 0.07, [-0.52, 2.60, 1.09], [pi / 2 + 0.3, 0, 0], 16), lay("lamp", new THREE.CircleGeometry(0.036, 20), [-0.52, 2.589, 1.126], [0.3, 0, 0]);
  sheet("goldwrap", [0.36, 2.35, 1.066], [0.49, 2.35, 1.066], [0.78, 2.69, 1.066], [0.36, 2.97, 1.066], 0.6), sheet("blackwrap", [-0.49, 2.35, 1.066], [-0.36, 2.35, 1.066], [-0.36, 2.97, 1.066], [-0.78, 2.69, 1.066], 0.6);
  // behind and beside it: the tanks, one large in gold foil, one small in silver, and the box of electronics with its cooler
  crumpled("goldwrap", new THREE.SphereGeometry(0.60, 48, 32), [1.10, 2.86, -0.42], null, [3.77, 1.88], 0.7), crumpled("silverwrap", new THREE.SphereGeometry(0.47, 44, 30), [-1.12, 2.78, -0.36], null, [2.95, 1.48], 0.7), ring("strut", 0.60, 0.014, [1.10, 2.86, -0.42], [0, 0, pi / 2.4], 48), ring("strut", 0.47, 0.012, [-1.12, 2.78, -0.36], [0, 0, -pi / 2.4], 44);
  for (const [e, r] of [[1, 0.60], [-1, 0.47]]) for (const q of [-0.28, 0.28]) rod("strut", [e * 0.95, 2.18, -0.4 + q], [e * (1.1 + r * 0.45), 2.84 - r * 0.72, -0.4 + q * 1.1], 0.017, 10);
  box("blackwrap", 1.46, 1.10, 0.44, [0, 2.92, -0.66], null, 0.05), box("strut", 1.30, 0.90, 0.04, [0, 2.94, -0.90], null, 0.01), lay("mirrors", new THREE.PlaneGeometry(1.20, 0.80), [0, 2.94, -0.922], [0, pi, 0], [1.2, 0.8]);
  // thrusters: four clusters on booms, each with four little bells, a shield under it
  const bell = (p, turn_) => lathe("dark", [[0.022, 0.0], [0.030, 0.03], [0.048, 0.08], [0.062, 0.14], [0.054, 0.14], [0.040, 0.08], [0.020, 0.03]].reverse(), p, turn_, 20);
  for (const [e, f] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const X = e * 1.40, Z = f > 0 ? 0.62 : -0.98, H = 3.22; box("hull", 0.17, 0.20, 0.17, [X, H, Z], [0, pi / 4, 0], 0.018);
    for (const h of [3.42, 3.02]) rod("strut", [e * 0.98, h - 0.04, f > 0 ? 0.42 : -0.62], [X - e * 0.05, H + (h - H) * 0.4, Z], 0.018, 10); rod("strut", [e * 0.94, 3.2, f > 0 ? 0.72 : -0.80], [X - e * 0.05, H, Z], 0.016, 10);
    bell([X, H + 0.09, Z], null), bell([X, H - 0.09, Z], [pi, 0, 0]), bell([X + e * 0.08, H, Z], [0, 0, -e * pi / 2]), bell([X, H, Z + f * 0.08], [f * pi / 2, 0, 0]);
    box("hull", 0.30, 0.012, 0.30, [X + e * 0.07, H - 0.50, Z + f * 0.05], [f * 0.35, 0, -e * 0.45], 0), rod("strut", [X + e * 0.05, H - 0.52, Z], [e * 1.0, 2.74, f > 0 ? 0.45 : -0.55], 0.010, 8), rod("strut", [X + e * 0.05, H - 0.52, Z], [X - e * 0.05, H - 0.1, Z], 0.008, 8);
  }
  // on the roof: tunnel with its ring and latches, radar, dish, whips
  cyl("hull", 0.43, 0.46, 0.24, [0, 3.93, -0.02], null, 48), ring("strut", 0.43, 0.026, [0, 4.05, -0.02], [pi / 2, 0, 0], 56), cyl("dark", 0.39, 0.39, 0.02, [0, 4.045, -0.02], null, 40); for (let k = 0; k < 12; k++) { const a = k * pi / 6; box("strut", 0.05, 0.05, 0.03, [S(a) * 0.45, 4.02, C(a) * 0.45 - 0.02], [0, a, 0], 0.004); }
  const dish = (r, p, turn_) => frame(p, turn_, () => { const n = 9, inner = [], outer = []; for (let k = 0; k <= n; k++) { const q = (k / n) * r; inner.push([q, (q * q) / (r * 2.6)]), outer.push([q, (q * q) / (r * 2.6) - 0.012]); } lathe("cloth", outer, [0, 0, 0], null, 48), lathe("hull", inner.reverse(), [0, 0, 0], null, 48), ring("strut", r, 0.008, [0, r / 2.6 - 0.006, 0], [pi / 2, 0, 0], 48); for (let k = 0; k < 3; k++) { const a = k * 2.094; rod("strut", [S(a) * r * 0.9, r * 0.31, C(a) * r * 0.9], [0, r * 0.82, 0], 0.006, 6); } cyl("dark", 0.030, 0.040, 0.07, [0, r * 0.82, 0], null, 14), cyl("dark", 0.05, 0.07, 0.09, [0, -0.05, 0], null, 16); });
  rod("strut", [0, 3.80, 0.72], [0, 4.06, 0.86], 0.030, 12), box("hull", 0.20, 0.14, 0.14, [0, 4.08, 0.84], null, 0.015), dish(0.27, [0, 4.14, 0.98], [1.15, 0, 0]);
  rod("strut", [0.62, 3.80, -0.18], [1.02, 4.20, -0.24], 0.024, 12), rod("strut", [0.86, 3.55, -0.10], [1.02, 4.20, -0.24], 0.014, 10), dish(0.40, [1.08, 4.30, -0.22], [0.5, 0, -0.75]);
  for (const [a, b] of [[[-0.55, 3.82, -0.25], [-0.74, 4.95, -0.34]], [[0.42, 3.82, -0.34], [0.48, 4.7, -0.52]]]) rod("strut", a, b, 0.008, 8), cyl("dark", 0.024, 0.030, 0.07, [a[0], a[1] + 0.02, a[2]], null, 12);
  hose("dark", [[0.72, 3.80, 0.2], [0.98, 3.44, 0.26], [1.07, 3.1, 0.22], [1.04, 2.66, 0.28], [0.66, 2.28, 0.34]], 0.012, 30), hose("dark", [[-0.72, 3.80, 0.34], [-1.0, 3.42, 0.4], [-1.07, 3.05, 0.36], [-1.02, 2.66, 0.44], [-0.7, 2.28, 0.5]], 0.012, 30); for (const e of [-0.62, 0.62]) grip([e, 3.83, 0.1], [e, 3.83, 0.66], [0, 1, 0], 0.011);
  y.done(g);

  // yellow frost and ash that the landing has blown over its legs and into every upward fold
  const room = fireRoom(renderer, sun), skins = [];
  g.traverse((o) => { if (!o.isMesh) return; const m = o.material, dress = m.onBeforeCompile, key = m.customProgramCacheKey(), name = key.slice(4); skins.push(m), (m.envMap = room);
    m.onBeforeCompile = (s, r) => { dress(s, r), (s.uniforms.uDeck = { value: V(x, base, z).multiplyScalar(1.7) }), (s.fragmentShader = s.fragmentShader.replace("varying vec2 vM;", "uniform vec3 uDeck; varying vec2 vM;").replace("diffuseColor.rgb = max(col, 0.0); }", `float upward = max(dot(normalize(vNormal), viewMatrix[1].xyz), 0.0), h_ = vL.y - uDeck.y, dust = smoothstep(0.34, 0.72, film4(vL * 4.0) * 0.6 + film4(vL * 17.0) * 0.4 + 0.42 * exp(-max(h_, 0.0) * 1.7) + 0.20 * upward - 0.16) * (0.30 + 0.5 * exp(-max(h_, 0.0) * 1.1));
          col = mix(col, vec3(0.50, 0.34, 0.13), dust); metal_ *= 1.0 - 0.8 * dust; rough_ = mix(rough_, 0.9, dust);
          vec3 own_ = vL - uDeck; ${name === "pane" ? `// behind the glass lies a small cabin: a lit back wall with lockers, the board of instruments below, a lamp at the ceiling; it shifts as one walks by
            vec3 way = normalize((vec4(normalize(-vViewPosition), 0.0) * viewMatrix).xyz); way = vec3(way.x * ${C(turn).toFixed(4)} - way.z * ${S(turn).toFixed(4)}, way.y, way.x * ${S(turn).toFixed(4)} + way.z * ${C(turn).toFixed(4)}); vec2 in_ = own_.xy + way.xy / max(-way.z, 0.25) * 0.42; vec2 lk = in_ / vec2(0.21, 0.17); float edge = smoothstep(0.03, 0.09, min(min(fract(lk.x), 1.0 - fract(lk.x)), min(fract(lk.y), 1.0 - fract(lk.y)))), lid = h21(floor(lk) + 40.0);
            vec3 wall = vec3(0.62, 0.40, 0.20) * (0.30 + 0.55 * lid) * (0.35 + 0.65 * edge) * exp(-2.6 * length(in_ - vec2(sign(own_.x) * 0.42, 3.62))) * 1.5; vec2 bt = (own_.xy + way.xy / max(-way.z, 0.25) * 0.14) / 0.026; float board = smoothstep(3.27, 3.25, bt.y * 0.026), lit = step(0.80, h21(floor(bt))) * smoothstep(0.42, 0.25, length(fract(bt) - 0.5)); vec3 hue = mix(vec3(0.25, 1.0, 0.55), vec3(1.0, 0.55, 0.15), step(0.5, h21(floor(bt) + 9.0)));
            glow_ = mix(wall, vec3(0.012, 0.010, 0.010) + hue * lit * 0.9, board) + vec3(1.6, 1.25, 0.85) * smoothstep(0.05, 0.035, abs(in_.y - 3.66)) * smoothstep(0.16, 0.13, abs(abs(in_.x) - 0.40)); col = vec3(0.012); metal_ = 0.0; rough_ = 0.06; dust = 0.0;` : `// the two lamps over the porch light the hatch, the porch and the ladder
            for (int i = 0; i < 2; i++) { vec3 to = own_ - (i == 0 ? vec3(0.42, 3.72, 1.48) : vec3(-0.56, 2.52, 1.40)); float far_ = length(to); vec3 ray = -to / max(far_, 0.01); ray = vec3(ray.x * ${C(turn).toFixed(4)} + ray.z * ${S(turn).toFixed(4)}, ray.y, -ray.x * ${S(turn).toFixed(4)} + ray.z * ${C(turn).toFixed(4)}); glow_ += col * vec3(1.0, 0.82, 0.58) * 0.10 / (0.22 + far_ * far_) * max(dot(normalize(vNormal), mat3(viewMatrix) * ray), 0.0) * smoothstep(0.75, 1.02, own_.z); }`}
          diffuseColor.rgb = max(col, 0.0); }`)); };
    m.customProgramCacheKey = () => `${key}-io`; });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); lamp.position.set(-0.30, 3.90, 0.66), g.add(lamp);
  g.position.set(x, base, z), g.rotation.y = turn, g.scale.setScalar(size), scene.add(g);
  return { g, lamp, polish: (k) => skins.forEach((m) => (m.envMapIntensity = k)), dispose: () => room.dispose() };
}
