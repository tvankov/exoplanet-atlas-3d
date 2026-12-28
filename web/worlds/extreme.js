// The far ends of the possible: a star that collapses into a flash of gamma rays, a star on its dive round the black hole of the Milky Way,
// the brightest quasar, the last look back at the edge of a black hole, and the first stars of all.
import * as THREE from "three";
import { V, rand, stars, parts } from "./kit.js";
import { load, livingEarth } from "./extras.js";
import { rays, sounds, flare, billows, ease, track, lens, tremble } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";

// Light near a black hole, reckoned step by step (Schwarzschild; the horizon lies at r = 1). The eye stands still at its place: near the
// horizon its view is squeezed together towards the outside, and that comes out of the reckoning by itself.
const HOLE = (steps) => `
  uniform sampler2D uSky; uniform float uDisc, uCool, uIn, uOut, uSwirl, uSkyPower;
  float h31(vec3 p) { p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  vec3 heaven(vec3 d) {
    vec3 col = pow(textureLod(uSky, vec2(atan(d.z, d.x) / 6.28318 + 0.5, 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.14159), 0.0).rgb, vec3(2.2)) * 0.9;
    for (int k = 0; k < 2; k++) {
      float n = k == 0 ? 34.0 : 78.0; vec3 q = d * n, i = floor(q); float own = h31(i + float(k) * 41.0);
      if (own > 0.92) { vec3 at = normalize((i + 0.3 + 0.4 * vec3(h31(i + 3.0), h31(i + 7.0), h31(i + 13.0)))); float off = length(d - at) * n; col += mix(vec3(1.0, 0.8, 0.6), vec3(0.7, 0.83, 1.0), h31(i + 21.0)) * exp(-off * off * (k == 0 ? 160.0 : 60.0)) * (0.16 + 5.0 * pow(h31(i + 29.0), 7.0)); }
    }
    return col * uSkyPower;
  }
  // the disc of hot gas in the plane y = 0
  vec4 plate(vec3 p, vec3 way) {
    float r = length(p.xz); if (r < uIn || r > uOut) return vec4(0.0);
    float a = atan(p.z, p.x), sum = 0.0, l = log(r);
    for (int i = 0; i < 2; i++) { float f = fract(uTime * 0.045 + float(i) * 0.5), turn = a - (f - 0.5 + float(i) * 7.0) * uSwirl * pow(uIn / r, 1.1) + l * 2.2; sum += (1.0 - abs(f * 2.0 - 1.0)) * (film5(vec3(cos(turn) * 3.4, sin(turn) * 3.4, l * 9.0 + float(i) * 5.0)) * 0.6 + 0.4 * film5(vec3(cos(turn) * 9.0, sin(turn) * 9.0, l * 32.0))); }
    float near = 1.0 - smoothstep(2.0, 16.0, distance(p, uEye)); if (near > 0.0 && uOut < 100.0) { float tight = a + l * 2.2 - uTime * 0.5 * pow(uIn / r, 1.1); sum += near * ((film5(vec3(cos(tight) * 26.0, sin(tight) * 26.0, l * 90.0)) - 0.48) * 0.75 + (pow(ridge(vec3(cos(tight) * 11.0, sin(tight) * 11.0, l * 70.0)), 5.0) - 0.25) * 0.2); }
    float heat = pow(uIn / r, uCool), body = smoothstep(uIn, uIn * 1.12, r) * smoothstep(uOut, uOut * 0.45, r * (0.8 + 0.4 * sum));
    vec3 col = mix(vec3(0.9, 0.16, 0.03), vec3(1.0, 0.56, 0.24), smoothstep(0.08, 0.42, heat)); col = mix(col, vec3(1.0, 0.94, 0.88), smoothstep(0.4, 0.95, heat));
    // the side that comes towards us is brighter and bluer
    float v = min(0.62, sqrt(0.5 / max(r - 1.0, 0.4))); vec3 along = normalize(vec3(-p.z, 0.0, p.x)); float g = sqrt(1.0 - v * v) / (1.0 + v * dot(along, way));
    col *= pow(g, 3.0) * mix(vec3(1.1, 0.95, 0.82), vec3(0.85, 1.0, 1.25), clamp(g - 0.5, 0.0, 1.0));
    float lane = smoothstep(0.3, 0.75, sum);
    return vec4(col * (0.12 + 1.7 * lane * lane) * (0.25 + 2.6 * heat) * body * uDisc, body * (uOut > 100.0 ? 0.88 + 0.12 * lane : 0.35 + 0.6 * lane));
  }
  vec4 look(vec3 eye, vec3 way, float dither) {
    float r = length(eye); vec3 out_ = eye / r; float up = dot(way, out_), slow = sqrt(max(1.0 - 1.0 / r, 1e-5));
    vec3 v = out_ * up + (way - out_ * up) / slow, p = eye, h = cross(p, v); float h2 = dot(h, h);
    vec3 col = vec3(0.0); float clear = 1.0; bool lost = false;
    for (int i = 0; i < ${steps}; i++) {
      float q = length(p); if (q < 1.0) { lost = true; break; }
      if (q > max(60.0, r * 1.02) && dot(p, v) > 0.0 && q > uOut) break;
      float dt = q * mix(0.05, 0.14, smoothstep(1.2, 6.0, q)) / max(length(v), 0.3); if (i == 0) dt *= 0.4 + 0.6 * dither;
      vec3 a = -1.5 * h2 * p / pow(q, 5.0); vec3 half_ = v + a * dt * 0.5, next = p + half_ * dt; float s = length(next); v = half_ - 0.75 * h2 * next / pow(s, 5.0) * dt;
      if (uDisc > 0.0 && p.y * next.y < 0.0) { vec4 d = plate(mix(p, next, p.y / (p.y - next.y)), normalize(v)); col += d.rgb * clear; clear *= 1.0 - d.a; if (clear < 0.02) break; }
      p = next;
    }
    if (!lost && clear > 0.02) col += heaven(normalize(v)) * clear * min(1.0 / slow, 5.0) * mix(vec3(1.0), vec3(0.8, 0.95, 1.3), smoothstep(1.3, 3.0, 1.0 / slow));
    return vec4(col, 0.0);
  }`;
const holeSet = (o = {}) => ({ uSky: { value: load("milkyway.jpg", false) }, uDisc: { value: o.disc ?? 1 }, uCool: { value: o.cool ?? 0.8 }, uIn: { value: o.inner ?? 3 }, uOut: { value: o.outer ?? 11 }, uSwirl: { value: o.swirl ?? 9 }, uSkyPower: { value: o.sky ?? 1 } });
const veil = (colour = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: colour, transparent: true, depthTest: false })); m.renderOrder = 99; return m; };
const hang = (m, cam, alpha) => { m.visible = alpha > 0.004, m.material.opacity = Math.min(1, alpha), m.quaternion.copy(cam.quaternion), m.position.set(0, 0, -0.4).applyQuaternion(cam.quaternion).add(cam.position); };

// galaxies, each a disc in space with its own arms: [x, y, z, size, seed, kind (0 spiral, 1 round and old, 2 young and ragged)]
function galaxies(scene, list, { order = 3, power = 1 } = {}) {
  const u = { uNoise: { value: filmNoise() }, uTime: { value: 0 }, uPower: { value: power } }, dice = rand(list.length);
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: "attribute vec3 aOwn; varying vec2 vC; varying vec3 vOwn; varying float vFar; void main() { vC = position.xy; vOwn = aOwn; vec4 v = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vFar = -v.z / max(length(instanceMatrix[0].xyz), 0.001); gl_Position = projectionMatrix * v; }",
    fragmentShader: `uniform float uTime, uPower; varying vec2 vC; varying vec3 vOwn; varying float vFar; ${FILM}
      void main() {
        float r = length(vC); if (r > 1.0) discard; float a = atan(vC.y, vC.x), own = vOwn.x * 37.0, kind = vOwn.y;
        vec3 q = vec3(vC * 5.0, own); float rough = film4(q), fine = film4(vec3(vC * 17.0, own + 5.0)), lane = pow(ridge(vec3(vC * 7.0, own + 9.0) + rough * 2.0), 3.0);
        float turn = a * 2.0 + log(r + 0.03) * (4.2 + vOwn.x * 2.4) + (rough - 0.5) * 1.9 - uTime * 0.02, arms = pow(0.5 + 0.5 * cos(turn), 2.2) * smoothstep(0.05, 0.25, r);
        float disc = exp(-r * 3.6) * smoothstep(1.0, 0.55, r), core = exp(-r * r * 190.0) * 1.6 + exp(-r * 13.0) * 0.8;
        vec3 spiral = mix(vec3(1.0, 0.72, 0.46), vec3(0.5, 0.68, 1.15), smoothstep(0.06, 0.4, r)) * disc * (0.16 + 1.9 * arms * (0.35 + fine)) * (1.0 - 0.6 * lane * arms) + vec3(1.0, 0.32, 0.42) * smoothstep(0.62, 0.8, fine) * arms * disc * 1.6 + vec3(1.0, 0.82, 0.6) * core;
        vec3 round_ = vec3(1.0, 0.78, 0.54) * (core + exp(-r * 5.5) * 0.5 * smoothstep(1.0, 0.5, r));
        vec3 young = vec3(0.5, 0.7, 1.25) * disc * (0.2 + 2.6 * smoothstep(0.42, 0.72, fine * 0.6 + rough * 0.45)) + vec3(0.8, 0.88, 1.2) * core * 0.6;
        vec3 col = kind < 0.5 ? spiral : kind < 1.5 ? round_ : young;
        gl_FragColor = vec4(col * vOwn.z * uPower * smoothstep(0.15, 1.6, vFar), 1.0);
        #include <colorspace_fragment>
      }`,
  }), list.length);
  const own = new Float32Array(list.length * 3), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  list.forEach(([x, y, z, size, seed, kind], i) => { own.set([seed, kind, 0.5 + seed * 0.7], i * 3), mesh.setMatrixAt(i, m.compose(V(x, y, z), q.setFromEuler(e.set((dice() - 0.5) * 2.4, (dice() - 0.5) * 2.4, dice() * 6.28)), V(size, size, size))); });
  mesh.geometry.setAttribute("aOwn", new THREE.InstancedBufferAttribute(own, 3)), mesh.frustumCulled = false, mesh.renderOrder = order;
  scene.add(mesh);
  return { mesh, u };
}

// ---- to the edge of a black hole
export const plunge = {
  id: "plunge", watch: true, brisk: 2.2, runsOn: true, period: 62, exposure: 1,
  shots: [{ t: 2, len: 9 }, { t: 14, len: 9 }, { t: 26, len: 8 }, { t: 40, len: 11 }],
  text: {
    de: { title: "Der letzte Blick zurück", story: [[0, "Ein Loch im Himmel", "Millionen Mal so schwer wie die Sonne. So nah war noch niemand. Die Wege des Lichts haben wir nach Einstein berechnet."], [13, "Der Ring", "Die Schwerkraft biegt das Licht. Wir sehen Sterne, die dahinter stehen, und die Scheibe von oben und unten zugleich."], [25, "Umdrehen", "Dicht über dem Rand halten wir an und blicken zurück. Die Schwärze steigt von allen Seiten auf."], [38, "Ein heller Fleck", "Das ganze Universum schrumpft zu einem Kreis über uns, dann zu einem Punkt."], [49, "Bis hierher und nicht weiter", "Einen Schritt tiefer führt kein Weg mehr hinaus. Was in der Mitte liegt, weiß niemand."]] },
    en: { title: "The last look back", story: [[0, "A hole in the sky", "Millions of times as heavy as the Sun. No one has ever been this close. We have reckoned the paths of light by Einstein’s rules."], [13, "The ring", "Gravity bends the light. We see stars that stand behind it, and the disc from above and below at once."], [25, "Turning round", "Close above the edge we stop and look back. The blackness rises from all sides."], [38, "A bright spot", "The whole universe shrinks to a circle above us, then to a point."], [49, "This far and no further", "One step deeper, no way leads out any more. What lies in the middle, nobody knows."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx, noiseOf = sounds(quiet), hole = rays(renderer, scene, HOLE(phone ? 120 : 170), holeSet({ disc: 0.75, outer: 12 }), { scale: phone ? 0.6 : 0.75 });
    return {
      bloom: [0.4, 0.55, 0.85],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1, r = t < 40 ? track(t, [[0, 46], [12, 24], [22, 9], [28, 3.2], [33, 1.55], [40, 1.12]]) : 1.004 + 0.116 * Math.exp(-(t - 40) * 0.42); // (a small bright spot stays as long as one looks)
        hole.uniforms.uDisc.value = track(t, [[0, 0.75], [16, 0.6], [24, 0.24], [30, 0.2], [40, 0.5]]); // close to it, the lens stops down
        const a = track(t, [[0, 0.2], [24, 1.1], [32, 1.45], [54, 1.5]]), up = track(t, [[0, 0.2], [14, 0.13], [24, 0.24], [33, 0.6], [54, 0.62]]);
        const out = V(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up));
        cam.position.copy(out).multiplyScalar(r);
        lens(cam, track(t, tall ? [[0, 58], [24, 66], [33, 74], [54, 66]] : [[0, 46], [24, 54], [33, 64], [54, 56]]));
        // first towards the hole, then round: over the shoulder up to what remains of the sky
        const turn = ease(t, 24.5, 32) * Math.PI, side = V(0, 1, 0).cross(out).normalize(), aim = out.clone().multiplyScalar(-Math.cos(turn)).addScaledVector(side, Math.sin(turn));
        cam.up.set(0, 1, 0);
        const shake = ease(t, 20, 30) * (1 - ease(t, 34, 40)) * 0.006;
        // on the way in the hand turns us round the hole; at the edge we hang still and only look about
        const look = cam.position.clone().addScaledVector(aim, r).add(V(tremble(now) * shake, tremble(now + 3) * shake, 0));
        t < 24.5 ? cam.lookAt(look) : THREE.Object3D.prototype.lookAt.call(cam, look);
        cam.rotation.z += Math.sin(t * 0.1) * 0.12;
        noiseOf.rumble(0.06 + ease(t, 8, 30) * 0.34 * (1 - ease(t, 46, 53)), 62 - ease(t, 30, 50) * 24);
      },
      draw(t, cam) { if (cam.position.length() < 1.0035) cam.position.setLength(1.0035); hole.draw(t, cam); },
      dispose: () => (noiseOf.stop(), hole.dispose()),
    };
  },
};

// ---- the brightest quasar
export const quasar = {
  id: "quasar", watch: true, brisk: 2.2, runsOn: true, period: 62, exposure: 1,
  shots: [{ t: 2, len: 9 }, { t: 15, len: 8 }, { t: 26, len: 9 }, { t: 40, len: 12 }],
  text: {
    de: { title: "Der hellste Quasar: J0529-4351", story: [[0, "Eine Reise zu einem Punkt", "Jahrzehntelang hielt man ihn für einen gewöhnlichen Stern. Wir fliegen hin, vorbei an vielen Galaxien."], [13, "Er hört nicht auf zu wachsen", "Der Punkt sitzt im Herzen einer Galaxie. Daraus wird eine Scheibe, und sie wird größer und größer."], [25, "Ein Sturm aus Feuer", "Sieben Lichtjahre breit. Vom Rand bis zur Mitte braucht selbst das Licht Jahre. Er leuchtet wie 500 Billionen Sonnen."], [38, "Der Hunger in der Mitte", "Dort sitzt ein Schwarzes Loch, schwer wie 17 Milliarden Sonnen. Es verschlingt jeden Tag eine weitere."], [49, "Der Rekord", "Etwas dauerhaft Helleres kennen wir nicht. Erkannt wurde es erst 2024. Das Bild folgt den Messdaten."]] },
    en: { title: "The brightest quasar: J0529-4351", story: [[0, "A journey to a point", "For decades it was taken for an ordinary star. We fly there, past many galaxies."], [13, "It will not stop growing", "The point sits in the heart of a galaxy. It becomes a disc, and the disc grows larger and larger."], [25, "A storm of fire", "Seven light-years wide. From the rim to the middle even light takes years. It shines like 500 trillion suns."], [38, "The hunger in the middle", "There sits a black hole as heavy as 17 billion suns. It swallows another one every day."], [49, "The record", "We know of nothing that shines more brightly for long. It was only recognised in 2024. The picture follows the measured data."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx, noiseOf = sounds(quiet), random = rand(529);
    // the disc reaches out to 650 radii of the hole, as measured
    const hole = rays(renderer, scene, HOLE(phone ? 130 : 180), holeSet({ disc: 1.1, inner: 3, outer: 650, swirl: 7, sky: 0.8, cool: 0.42 }), { scale: phone ? 0.6 : 0.75 });
    const point = flare(1, 0xfff0dc, 7), core = flare(1, 0xfff4e8, 5);
    scene.add(point, core);
    for (const s of [point, core]) s.material.depthTest = false, s.renderOrder = 6;
    // the way there: past the galaxies in between, then through the one in whose heart it sits
    const road = 5200, crowd = Array.from({ length: phone ? 190 : 320 }, () => { const a = random() * 6.2832, k = random(), far = 90 + random() ** 0.7 * 1500; return [Math.cos(a) * far, Math.sin(a) * far, -k * road * 1.25 - 200, 40 + random() ** 3 * 210, random(), random() < 0.62 ? 0 : 1]; });
    const passing = galaxies(scene, crowd, { order: 5 }), home = galaxies(scene, [[0, 0, 0, 1, 0.37, 0]], { order: 5 });
    home.mesh.setMatrixAt(0, new THREE.Matrix4());
    // clouds that race round it far out, lit from the middle
    const clouds = billows(scene, phone ? 90 : 160, { sun: V(0, 0.3, 1), sunColour: 0x201008, sky: 0x140a08, below: 0x2a1208, soft: 1.7 });
    clouds.uniforms.uFirePower.value = 3.4;
    clouds.all.forEach((o) => Object.assign(o, { a: random() * 6.2832, q: 150 + random() ** 0.7 * 620, c: (random() - 0.5) * 2, e: random() }));
    return {
      bloom: [0.55, 0.6, 0.8],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1;
        const r = Math.exp(track(t, [[0, 14.2], [11, 12.2], [20, 8.1], [27, 6.75], [36, 5.3], [46, 3.6], [54, 3.05]])) + 0, seen = Math.min(r, 5200);
        const a = track(t, [[0, 0], [26, 0.25], [54, 1.25]]) + Math.max(0, t - 54) * 0.006, up = track(t, [[0, 0.62], [20, 0.55], [27, 0.36], [36, 0.13], [46, 0.12], [54, 0.17]]);
        cam.position.set(Math.sin(a) * Math.cos(up) * seen, Math.sin(up) * seen, Math.cos(a) * Math.cos(up) * seen);
        cam.far = 20000, cam.updateProjectionMatrix();
        lens(cam, tall ? track(t, [[0, 58], [27, 70], [54, 66]]) : track(t, [[0, 46], [27, 60], [54, 54]]));
        const shake = ease(t, 22, 32) * 0.004 * seen * (1 - 0.6 * ease(t, 40, 50));
        cam.lookAt(tremble(now * 0.5) * shake * 0.4, tremble(now * 0.5 + 3) * shake * 0.4 + seen * 0.02 * ease(t, 30, 40), 0);
        cam.rotation.z += track(t, [[0, 0.1], [27, 0.24], [54, -0.12]]);
        // while it is still further away than the reckoning goes, only the point is drawn, always the same small size at first
        const wide = ease(t, 12, 17);
        hole.uniforms.uDisc.value = wide * track(t, [[0, 1.3], [34, 1.2], [46, 0.75], [54, 0.6]]);
        point.scale.setScalar(seen * (0.1 + ease(t, 3, 14) * 0.32 + ease(t, 14, 20) * 0.7)), point.material.opacity = 1 - ease(t, 17.5, 24), point.visible = t < 24;
        core.scale.setScalar(seen * 0.0 + 90 * ease(t, 18, 26)), core.material.opacity = 0.85 * ease(t, 18, 26) * (1 - ease(t, 34, 46));
        const on = ease(t, 21, 28);
        for (const o of clouds.all) {
          const b = o.a + now * 1.1 * (150 / o.q) ** 1.5; o.x = Math.cos(b) * o.q, o.z = Math.sin(b) * o.q, o.y = o.c * o.q * 0.17 + (o.c > 0 ? 9 : -9), o.size = 9 + o.e * 30, o.r = 0.8, o.g = 0.5, o.b = 0.36;
          const d = Math.hypot(o.x - cam.position.x, o.y - cam.position.y, o.z - cam.position.z); o.alpha = on * 0.5 * ease(d, o.size * 1.3, o.size * 4);
        }
        clouds.done(cam);
        // the road of galaxies lies in front of the eye, whichever way it looks
        const gone = track(t, [[0, 0], [3, 260], [10, 3600], [15, 6400]]);
        passing.mesh.visible = t < 16, passing.mesh.quaternion.copy(cam.quaternion), passing.mesh.position.set(0, 0, gone).applyQuaternion(cam.quaternion).add(cam.position), passing.u.uPower.value = 1.15 * (1 - ease(t, 12.5, 15.5));
        const wide_ = Math.exp(track(t, [[7, 5], [12, 7.4], [16, 9.2], [21, 11.4]]));
        home.mesh.visible = t > 7 && t < 21, home.mesh.scale.setScalar(wide_), home.mesh.rotation.set(-Math.PI / 2, 0, t * 0.02), home.u.uTime.value = now, home.u.uPower.value = track(t, [[7, 0], [11, 1.2], [14, 0.75], [17, 0.3], [20.5, 0]]);
        noiseOf.rumble(0.03 + ease(t, 10, 30) * 0.42, 58), noiseOf.hiss(ease(t, 24, 40) * 0.12, 300);
      },
      draw: (t, cam) => hole.draw(t, cam),
      dispose: () => (noiseOf.stop(), hole.dispose()),
    };
  },
};

// ---- the star S2
const blueStar = (extra = "") => new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uNoise: { value: filmNoise() }, uPower: { value: 1 }, uDim: { value: 0 } },
  vertexShader: "varying vec3 vP, vN, vW; void main() { vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `uniform float uTime, uPower, uDim; varying vec3 vP, vN, vW; ${FILM}
    void main() {
      vec3 w = vec3(noise(vP * 3.0 + uTime * 0.12), noise(vP * 3.0 + 9.0), noise(vP * 3.0 + 17.0)) - 0.5;
      float n = film5(vP * 9.0 + w * 3.4 + uTime * 0.1), fine = film5(vP * 34.0 + w * 7.0 - uTime * 0.2), web = pow(ridge(vP * 6.0 + w * 3.0), 4.0), face = max(dot(normalize(vN), normalize(cameraPosition - vW)), 0.0);
      float tone = n * 0.8 + (fine - 0.5) * 0.5 + web * 0.06 ${extra};
      vec3 col = mix(vec3(0.02, 0.07, 0.5), vec3(0.17, 0.42, 1.3), smoothstep(0.24, 0.62, tone)); col = mix(col, vec3(1.3, 1.6, 2.2), smoothstep(0.52, 0.82, tone));
      col *= 0.35 + 1.05 * pow(face, 0.7); col += vec3(0.4, 0.65, 1.2) * pow(max(1.0 - face, 0.0), 3.0) * 0.6;
      gl_FragColor = vec4(col * uPower * (1.0 - uDim * (0.55 + 0.6 * n)), 1.0);
      #include <colorspace_fragment>
    }`,
});

export const stars2 = {
  id: "stars2", watch: true, brisk: 2.2, runsOn: true, period: 60, exposure: 1,
  shots: [{ t: 2, len: 9 }, { t: 14, len: 9 }, { t: 25.5, len: 8 }, { t: 39, len: 12 }],
  text: {
    de: { title: "Achterbahn um das Schwarze Loch: S2", story: [[0, "Im Herzen der Milchstraße", "Der blaue Stern S2 kreist um etwas, das man nicht sieht. Halt dich fest, gleich geht es abwärts."], [12, "Bergab", "Alle 16 Jahre stürzt er auf das Schwarze Loch zu und wird immer schneller."], [24, "Der tiefste Punkt", "7.700 Kilometer in der Sekunde. In fünf Sekunden wäre er einmal um die Erde. Das Licht der Sterne dahinter wird verbogen."], [37, "Einstein hatte recht", "2018 sahen Forscher zu. Das Licht des Sterns wurde gedehnt, genau wie berechnet."], [47, "Entkommen", "Der Stern steigt wieder auf und wird langsamer. Das Loch ist hier stark vergrößert, die Form der Bahn stimmt."]] },
    en: { title: "Roller coaster round the black hole: S2", story: [[0, "In the heart of the Milky Way", "The blue star S2 circles something that cannot be seen. Hold tight, it is about to go downhill."], [12, "Downhill", "Every 16 years it plunges towards the black hole, faster and faster."], [24, "The lowest point", "7,700 kilometres a second. In five seconds it would be once round the Earth. The light of the stars behind is bent."], [37, "Einstein was right", "In 2018 researchers watched. The light of the star was stretched, just as reckoned."], [47, "Escaped", "The star climbs again and slows down. The hole is shown much enlarged here, the shape of the orbit is true."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx, noiseOf = sounds(quiet), random = rand(2), E = 0.885, LOW = 26.6;
    const hole = rays(renderer, scene, HOLE(phone ? 110 : 160), holeSet({ disc: 0.62, outer: 8.5, swirl: 9, sky: 1.35 }), { scale: phone ? 0.62 : 0.75 });
    const orbit = (s, e) => { const m = Math.abs(s); let x = Math.cbrt(6 * m); for (let i = 0; i < 12; i++) x -= (x - e * Math.sin(x) - m) / (1 - e * Math.cos(x)); return { r: 1 - e * Math.cos(x), a: Math.sign(s) * 2 * Math.atan(Math.sqrt((1 + e) / (1 - e)) * Math.tan(x / 2)) }; };
    const A = 8.6 / (1 - E), tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0.3, 0.3));
    const where = (m) => { const { r, a } = orbit(m, E); return V(Math.sin(a) * r * A, 0, -Math.cos(a) * r * A).applyQuaternion(tilt); };
    // S2 with its glare and a wake of its own wind
    const star = new THREE.Mesh(new THREE.SphereGeometry(0.62, 96, 64), blueStar()), halo = flare(7, 0x9cc4ff, 1.4);
    scene.add(star, halo);
    // hot and smooth, with a shining edge; at the lowest point its light loses strength on the way out and reddens a little, as measured
    star.material.uniforms.uShift = { value: 0 };
    star.material.fragmentShader = star.material.fragmentShader.replace("uniform float uTime,", "uniform float uShift, uTime,").replace("gl_FragColor = vec4(col", `float cell = film4(vP * 15.0 + w * 3.0 + uTime * 0.15) - 0.5, spot = film5(vP * 2.2 + w * 1.4 + uTime * 0.03) - 0.5;
      col = mix(vec3(0.03, 0.09, 0.42), vec3(0.42, 0.66, 1.2), pow(face, 0.9)) * (0.8 + 1.5 * cell + 1.5 * spot) + vec3(0.4, 0.65, 1.3) * pow(max(1.0 - face, 0.0), 3.0) * 0.6; col = mix(col, vec3(1.15, 0.86, 0.62) * dot(col, vec3(0.36)), uShift);
      gl_FragColor = vec4(col`);
    // the wind that streams off it, dragged behind like a scarf
    const scarf = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 90, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
      uniforms: { uTime: star.material.uniforms.uTime, uNoise: star.material.uniforms.uNoise, uFast: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uTime; varying vec3 vP, vN, vW; ${FILM} void main() { float k = position.y, r = 0.66 + k * 1.1 + (noise(vec3(position.x * 1.7, k * 7.0 - uTime * 3.0, position.z * 1.7)) - 0.5) * 1.6 * k; vP = vec3(position.x, k, position.z); vN = normalize(mat3(modelMatrix) * vec3(position.x, 0.0, position.z)); vec4 w = modelMatrix * vec4(position.x * r, k * 15.0, position.z * r, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uTime, uFast; varying vec3 vP, vN, vW; ${FILM} void main() { float k = vP.y, face = abs(dot(normalize(vN), normalize(cameraPosition - vW))), n = film5(vec3(vP.x * 2.0, k * 6.0 - uTime * 2.4, vP.z * 2.0)), thread = pow(ridge(vec3(vP.x * 4.0, k * 2.6 - uTime * 1.7, vP.z * 4.0) + n * 1.2), 6.0);
        float a = (smoothstep(0.38, 0.8, n) * 0.6 + thread * 0.9) * exp(-k * 3.4) * smoothstep(0.0, 0.06, k) * pow(face, 1.4) * smoothstep(0.8, 3.0, length(cameraPosition - vW)); gl_FragColor = vec4(mix(vec3(0.5, 0.72, 1.3), vec3(0.35, 0.3, 1.0), k) * a * (0.35 + 1.1 * uFast), 1.0);\n#include <colorspace_fragment>\n}`,
    }));
    scarf.frustumCulled = false, scene.add(scarf);
    // its sisters, each on its own ring
    const sisters = Array.from({ length: 34 }, () => {
      const e = 0.25 + random() * 0.6, size = 22 + random() ** 0.8 * 120, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * 6.28, random() * 6.28, random() * 6.28)), s = flare(0.8 + random() * 1.4, [0xb8d4ff, 0xa8c8ff, 0xffe0c0][Math.floor(random() * 3)], 4);
      scene.add(s);
      const pts = Array.from({ length: 129 }, (_, i) => { const a = (i / 128) * 6.2832, r = size * (1 - e * e) / (1 + e * Math.cos(a)); return V(Math.sin(a) * r, 0, -Math.cos(a) * r).applyQuaternion(q); });
      const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x3a5a88, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false }));
      scene.add(ring);
      return { s, pts, at: random(), speed: 1.2 / size ** 0.9 };
    });
    // grains of dust that show how fast it goes
    const grains = new Float32Array(1400 * 6), seeds = Array.from({ length: 1400 }, () => V((random() - 0.5) * 60, (random() - 0.5) * 60, (random() - 0.5) * 60)), dust = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x8aa8d8, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
    dust.geometry.setAttribute("position", new THREE.BufferAttribute(grains, 3)), dust.frustumCulled = false, scene.add(dust);
    const wrap = (v) => ((((v + 30) % 60) + 60) % 60) - 30;
    const trail = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 401 }, (_, i) => where(((i / 200 - 1) ** 3) * 3.13))), new THREE.LineBasicMaterial({ color: 0x5f8fe0, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    scene.add(trail);
    const time = (t) => { const k = (t - LOW) / 26; return Math.sign(k) * (Math.abs(k) * 0.05 + Math.abs(k) ** 2.4 * 0.42); };
    return {
      bloom: [0.45, 0.55, 0.82],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1, m = time(Math.min(t, 60)), p = where(m), q = where(m + 0.0012), way = q.clone().sub(p).normalize(), speed = q.distanceTo(p) / 0.0012;
        star.position.copy(p), halo.position.copy(p), star.material.uniforms.uTime.value = now;
        const out = p.clone().normalize(), up = V(0, 1, 0).applyQuaternion(tilt), fast = ease(t, 17, 26) * (1 - ease(t, 29, 38));
        // in its slipstream; at the lowest point the lens drops back and leans into the curve
        const back = track(t, [[0, tall ? 7.5 : 6], [15, tall ? 4.6 : 3.8], [26, tall ? 5.4 : 4.4], [38, tall ? 9 : 7], [54, tall ? 11 : 8.5]]);
        // (on the way out the lens has overtaken it: star and hole in one picture again)
        const round = ease(t, 28.5, 38) * 2.5, eye = p.clone().addScaledVector(way, -back * 0.86 * Math.cos(round)).addScaledVector(out, back * 0.46).addScaledVector(up, back * (0.24 + 0.7 * Math.sin(round)));
        cam.position.copy(eye);
        cam.up.copy(up).addScaledVector(out, -0.55 * fast).normalize();
        const mix = track(t, [[0, 0.62], [15, 0.56], [26, 0.48], [34, 0.45], [54, 0.5]]), home = eye.clone().negate().normalize(), toStar = p.clone().sub(eye).normalize(), aim = toStar.lerp(home, mix).normalize();
        const shake = fast * 0.012;
        lens(cam, (tall ? 68 : 54) + fast * 18);
        const reach = p.distanceTo(eye); // (turned by hand, we go round the star)
        cam.lookAt(eye.clone().addScaledVector(aim, reach).add(V(tremble(now) * shake, tremble(now + 3) * shake, tremble(now + 6) * shake).multiplyScalar(reach)));
        star.material.uniforms.uShift.value = fast * 0.55, scarf.position.copy(p), scarf.quaternion.setFromUnitVectors(V(0, 1, 0), way.clone().negate()), scarf.material.uniforms.uFast.value = fast;
        cam.up.set(0, 1, 0);
        const long = Math.min(5, speed * 0.0045);
        seeds.forEach((s, i) => {
          const x = wrap(s.x - eye.x) + eye.x, y = wrap(s.y - eye.y) + eye.y, z = wrap(s.z - eye.z) + eye.z;
          grains.set([x, y, z, x - way.x * long, y - way.y * long, z - way.z * long], i * 6);
        });
        dust.geometry.attributes.position.needsUpdate = true, dust.material.opacity = 0.1 + fast * 0.3;
        for (const s of sisters) { const i = ((s.at + now * s.speed) % 1) * 128, k = Math.floor(i); s.s.position.copy(s.pts[k]).lerp(s.pts[Math.min(128, k + 1)], i - k); }
        noiseOf.rumble(0.05 + fast * 0.45, 60 + fast * 40), noiseOf.hiss(0.02 + fast * 0.3, 400 + fast * 900);
      },
      draw: (t, cam) => hole.draw(t, cam),
      dispose: () => (noiseOf.stop(), hole.dispose()),
    };
  },
};

// ---- the arrival: the beam comes in over India at dusk (13:17 universal time on 9 October 2022: the burst stood overhead at 20 N, 71 E, the
// Sun at 6 S, 22 W), sweeps over the satellites and ends in the high air. Then the look back to where it came from: rings of X-ray light,
// thrown towards us by twenty sheets of dust in the Milky Way. Each ring lies at its own depth and grows as light demands: angle ~ root(time / distance)
const RINGS = [0.3, 0.41, 0.44, 0.52, 0.7, 0.73, 1.03, 1.16, 1.31, 1.83, 1.97, 2.13, 2.6, 3.08, 3.44, 4.3, 5.1, 7.2, 9.6, 14, 18.6]; // thousand parsecs
function arrival(scene, phone) {
  const all = new THREE.Group(), R = 100, Z = 330;
  scene.add(all);
  const place = (lat, lon) => { const f = THREE.MathUtils.degToRad(lat), l = THREE.MathUtils.degToRad(lon); return V(Math.cos(f) * Math.cos(l), Math.sin(f), -Math.cos(f) * Math.sin(l)); };
  const b = place(19.8, 70.6), right = V(0, 1, 0).cross(b).normalize(), up = b.clone().cross(right);
  const turn = new THREE.Matrix4().makeBasis(right, up, b).transpose(), sun = place(-6.4, -22).applyMatrix4(turn);
  const earth = livingEarth(R, sun, phone);
  earth.quaternion.setFromRotationMatrix(turn), earth.userData.uniforms.uDusk.value = 0.28;
  const sky = stars(phone ? 3500 : 6000, 900), way = sky.children[0];
  // the Milky Way stands behind the burst (it shone through its dust)
  way.quaternion.setFromAxisAngle(V(0, 0, 1), 0.95).multiply(new THREE.Quaternion().setFromUnitVectors(V(Math.cos(0.92), 0.07, -Math.sin(0.92)).normalize(), V(0, 0, 1)));
  const lamp = new THREE.DirectionalLight(0xfff2e0, 3.4), fill = new THREE.HemisphereLight(0x5a78b0, 0x16203a, 0.7);
  lamp.position.copy(sun).multiplyScalar(50);
  all.add(earth, sky, lamp, fill);
  // a satellite with its telescope turned to the sky
  const craft = new THREE.Group(), q = parts(craft);
  const foil = new THREE.MeshStandardMaterial({ color: 0xc89a48, metalness: 0.9, roughness: 0.34 }), silver = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, metalness: 0.7, roughness: 0.4 }), dull = new THREE.MeshStandardMaterial({ color: 0x24272c, roughness: 0.6 });
  const cells = document.createElement("canvas"); cells.width = 256, cells.height = 128;
  const g = cells.getContext("2d"); g.fillStyle = "#0d1a3c", g.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 16; x++) for (let y = 0; y < 8; y++) (g.fillStyle = `rgb(${18 + ((x * 7 + y * 5) % 9)},${34 + ((x * 5 + y * 3) % 12)},${84 + ((x * 3 + y * 7) % 22)})`), g.fillRect(x * 16 + 1, y * 16 + 1, 14, 14);
  const map = new THREE.CanvasTexture(cells); map.colorSpace = THREE.SRGBColorSpace, map.anisotropy = 8;
  const wings = [], wing = new THREE.MeshStandardMaterial({ map, metalness: 0.2, roughness: 0.3, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.12 }), alarm = new THREE.MeshBasicMaterial({ color: 0x30ff70 });
  // crumpled foil: the light breaks on it
  foil.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("void main() {", "varying vec3 vO; void main() { vO = position;"); sh.uniforms.uNoise = { value: filmNoise() }; sh.fragmentShader = sh.fragmentShader.replace("void main() {", `varying vec3 vO; ${FILM.replace(/uniform float uTime[^;]*;/, "")} void main() {`).replace("#include <normal_fragment_maps>", "vec3 cr = vO * 9.0; normal = normalize(normal + 0.55 * (vec3(noise(cr), noise(cr + 19.0), noise(cr + 41.0)) - 0.5) + 0.3 * (vec3(noise(cr * 3.1), noise(cr * 3.1 + 9.0), noise(cr * 3.1 + 5.0)) - 0.5));"); };
  q.box(0.9, 0.9, 1.3, foil, [0, 0, 0]), q.cyl(0.36, 0.4, 1.5, silver, [0, 0.05, 1.15], [1.57, 0, 0], 48), q.cyl(0.41, 0.41, 0.09, dull, [0, 0.05, 1.86], [1.57, 0, 0], 48), q.cyl(0.33, 0.33, 0.02, dull, [0, 0.05, 1.9], [1.57, 0, 0], 48);
  q.cyl(0.13, 0.13, 1.1, dull, [0.42, 0.42, 0.75], [1.57, 0, 0], 24), q.cyl(0.13, 0.13, 1.1, dull, [-0.42, 0.42, 0.75], [1.57, 0, 0], 24), q.box(0.5, 0.3, 0.4, silver, [0, -0.55, 0.2]);
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(), w = parts(arm);
    w.rod([s * 0.45, 0, 0], [s * 0.95, 0, 0], 0.035, silver);
    for (let k = 0; k < 2; k++) w.add(new THREE.BoxGeometry(1.02, 0.86, 0.025), [silver, silver, silver, silver, wing, wing], [s * (1.46 + k * 1.06), 0, 0]);
    w.rod([s * 1.99, -0.42, -0.03], [s * 1.99, 0.42, -0.03], 0.02, silver);
    arm.position.z = -0.1, craft.add(arm), wings.push(arm);
  }
  const dish = q.add(new THREE.SphereGeometry(0.42, 32, 12, 0, 6.2832, 0, 0.9), new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.5, side: THREE.DoubleSide }), [0, -0.1, -1.15], [1.57, 0, 0]);
  dish.scale.y = 0.7, q.rod([0, 0, -0.6], [0, -0.1, -0.85], 0.04, silver);
  const eyes = [[0.3, 0.47, -0.4], [-0.3, 0.47, -0.4], [0, -0.1, -0.67]].map((p) => q.add(new THREE.SphereGeometry(0.035, 12, 8), alarm, p));
  const lampGlow = flare(0.9, 0xffffff, 3); lampGlow.position.set(0, -0.1, -0.72), craft.add(lampGlow);
  craft.position.set(1.55, 3.0, 318), craft.rotation.set(0, 0, 1.36);
  all.add(craft);
  // others, too far away for more than a point; each one trips when the light gets there
  const r = rand(77), others = Array.from({ length: 16 }, () => { const s = flare(3.2, 0xffffff, 3), d = V(r() * 2 - 1, r() * 2 - 1, r() * 0.9 + 0.1).normalize().multiplyScalar(R * (1.09 + r() * 0.35)); s.position.copy(d), all.add(s); return { s, d, own: r() }; });
  // the light on its way: threads that rush past the eye and end in the air
  const n = phone ? 700 : 1100, at = new Float32Array(n * 6), own = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const rho = 135 * Math.sqrt(r()), a = r() * 6.2832, o = r(); for (let k = 0; k < 2; k++) at.set([Math.cos(a) * rho, Math.sin(a) * rho, k], i * 6 + k * 3), own.set([o, 0.4 + r() * 0.6], i * 4 + k * 2); }
  const u = { uT: { value: 0 }, uPower: { value: 0 }, uTime: { value: 0 }, uNoise: { value: filmNoise() } };
  const lines = new THREE.BufferGeometry(); lines.setAttribute("position", new THREE.BufferAttribute(at, 3)), lines.setAttribute("own", new THREE.BufferAttribute(own, 2));
  const rain = new THREE.LineSegments(lines, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "attribute vec2 own; uniform float uT; varying float vA; void main() { float z = 520.0 - fract(own.x + uT * 0.55) * 620.0 + position.z * 34.0; vA = (1.0 - position.z) * own.y * step(520.0 - uT * 341.0, z); gl_Position = projectionMatrix * viewMatrix * vec4(position.xy, z, 1.0); }",
    fragmentShader: "uniform float uPower; varying float vA; void main() { gl_FragColor = vec4(vec3(0.62, 0.72, 1.3) * vA * uPower, 1.0); }",
  }));
  rain.frustumCulled = false;
  // where it ends: high up, the air drinks it
  const air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.012, 96, 64), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uPower, uTime; varying vec3 vP; ${FILM.replace(/uniform float uTime[^;]*;/, "")}
      void main() { float in_ = max(vP.z, 0.0), rim = smoothstep(0.75, 0.1, vP.z) * smoothstep(0.0, 0.16, vP.z), spark = pow(noise(vP * 190.0 + uTime * 9.0), 9.0) * 2.6; gl_FragColor = vec4((vec3(0.3, 0.42, 1.2) * (0.05 * in_ + 0.42 * rim) + vec3(0.7, 0.8, 1.3) * spark * in_) * uPower, 1.0); }`,
  }));
  all.add(rain, air);
  const from = V(-0.9, 3.9, 306), glowAt = flare(1, 0xdce8ff, 5);
  const halos = RINGS.map((far, k) => {
    const depth = 90 + 420 * Math.log(far / 0.3) / Math.log(62), ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.2, 256, 1), new THREE.ShaderMaterial({
      uniforms: { uNoise: u.uNoise, uOwn: { value: k }, uSize: { value: 1 }, uGain: { value: 0 }, uThin: { value: 0.013 + 0.014 * ((k * 7) % 5) / 5 }, uColour: { value: new THREE.Color(1.15, 0.52, 0.16).lerp(new THREE.Color(0.34, 0.5, 1.3), (k / 20) ** 0.8) } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec2 vQ; void main() { vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float uOwn, uSize, uGain, uThin; uniform vec3 uColour; varying vec2 vQ; ${FILM.replace(/uniform float uTime[^;]*;/, "")}
        void main() {
          float r = length(vQ), off = (r - 1.0) / uThin; vec2 a = vQ * uSize; // the dust stands still; the ring of light wanders over it
          float dust = film5(vec3(a * 9.0, uOwn * 7.3)), fine = noise(vec3(a * 70.0, uOwn * 3.1)), dots = pow(noise(vec3(a * 260.0, uOwn)), 4.0);
          float body = exp(-off * off) + 0.1 * exp(-abs(off) * 0.35); body *= smoothstep(0.2, 0.05, abs(r - 1.0));
          gl_FragColor = vec4(uColour * body * (0.1 + 1.5 * smoothstep(0.34, 0.7, dust)) * (0.45 + 0.7 * fine + 1.4 * dots) * uGain, 1.0);
        }`,
    }));
    ring.position.set(from.x, from.y, from.z + depth), ring.frustumCulled = false, all.add(ring);
    return { ring, far, depth };
  });
  glowAt.position.set(from.x, from.y, from.z + 560), all.add(glowAt);
  return {
    show: (on) => (all.visible = on),
    watch(t, now, cam, tall) {
      const go = ease(t, 49.6, 54.6), hit = ease(t, 40.2, 41) * Math.exp(-Math.max(0, t - 41.5) * 0.3);
      u.uT.value = Math.max(0, t - 39.7), u.uTime.value = now, u.uPower.value = hit * (1 - go);
      rain.visible = air.visible = hit > 0.01 && go < 1;
      earth.userData.uniforms.uTurn.value = now * 0.0004;
      const red = t > 40.9, blink = red ? (Math.sin(now * 9) > -0.2 ? 1 : 0.1) : 0.7;
      alarm.color.setRGB(...(red ? [2.4 * blink, 0.12 * blink, 0.06 * blink] : [0.1, 1, 0.35])), lampGlow.material.color.setRGB(...(red ? [1, 0.12, 0.05] : [0.1, 0.8, 0.3])), lampGlow.material.opacity = blink;
      for (const { s, d, own } of others) { const on = t > 41.2 + (R * 1.4 - d.z) / 341 + own * 0.5; s.material.color.setRGB(...(on ? [1, 0.16, 0.08] : [0.75, 0.85, 1])), s.material.opacity = on ? (Math.sin(now * (6 + own * 5) + own * 9) > 0 ? 1 : 0.15) : 0.45, s.scale.setScalar(on ? 7 : 3.4), s.visible = go < 0.9; }
      craft.rotation.y = Math.sin(now * 0.2) * 0.03;
      wings.forEach((w) => (w.rotation.x = 0.75 + go * 1.5)); // turned to the Sun
      // the rings: days in seconds
      const days = Math.max(0, t - 52.4) * 0.42;
      for (const { ring, far, depth } of halos) { const angle = 0.043 * Math.sqrt(days / far) * (tall ? 1 : 1.25), size = Math.max(1e-3, Math.tan(angle) * depth); ring.scale.set(size, size, 1), ring.material.uniforms.uSize.value = angle * 22, ring.material.uniforms.uGain.value = ease(days, 0.15, 1.2) * (0.95 - 0.03 * Math.min(12, days)), ring.visible = days > 0.02; }
      glowAt.scale.setScalar(26 + 120 * Math.exp(-Math.max(0, t - 52) * 0.5)), glowAt.material.opacity = ease(t, 50, 52);
      // the eye: beside the satellite, the Earth before it; then past the satellite, and round to face where the light came from
      const side = Math.sin(Math.PI * go) * -2.6 + Math.sin((t - 38) * 0.16) * 0.5 * (1 - go) + go * (from.x + Math.sin((t - 54) * 0.13) * 1.6), a = Math.PI * go;
      cam.position.set(side, from.y * go, Z + (from.z - Z) * go - (1 - go) * (t - 38) * 0.12);
      lens(cam, (tall ? 62 : 44) - 10 * ease(t, 55, 74));
      const far = 330 - 60 * go;
      cam.lookAt(cam.position.x * (1 - go) + Math.sin(a) * far, cam.position.y, cam.position.z - Math.cos(a) * far);
    },
  };
}

// ---- the brightest gamma-ray burst
export const gammaburst = {
  id: "gammaburst", watch: true, brisk: 2.2, runsOn: true, period: 74, exposure: 1,
  shots: [{ t: 2, len: 9 }, { t: 14, len: 8 }, { t: 25, len: 8 }, { t: 40, len: 9 }],
  text: {
    de: { title: "GRB 221009A: Der hellste Blitz", story: [[0, "Ein Riese am Ende", "Dieser Stern ist viel schwerer als die Sonne. Millionen Jahre hat er geleuchtet. Jetzt ist sein Brennstoff verbraucht."], [12, "Der Zusammenbruch", "In weniger als einer Sekunde stürzt der Kern in sich zusammen. Mitten im Stern entsteht ein Schwarzes Loch."], [24.2, "Der Durchbruch", "Zwei Strahlen bohren sich nach außen, fast so schnell wie das Licht. Dann reißt es den ganzen Stern auseinander."], [38, "9. Oktober 2022", "Der Strahl kommt über Indien an, in der Abenddämmerung. Satelliten sind überlastet, sogar Blitzmelder schlagen an."], [51.4, "Ringe aus Röntgenlicht", "Tage später wachsen Ringe um die Stelle. Staub in unserer Milchstraße lenkt einen Rest des Blitzes zu uns um."], [62.5, "Einmal in 10.000 Jahren", "So selten ist ein so heller Blitz. Das Bild ist eine Darstellung, die Ringe aber wurden wirklich fotografiert."]] },
    en: { title: "GRB 221009A: the brightest flash", story: [[0, "A giant at its end", "This star is much heavier than the Sun. It has shone for millions of years. Now its fuel is used up."], [12, "The collapse", "In less than a second the core falls in on itself. In the middle of the star a black hole forms."], [24.2, "The breakthrough", "Two jets drill their way out, almost as fast as light. Then the whole star is torn apart."], [38, "9 October 2022", "The beam arrives over India, at dusk. Satellites are swamped, even lightning detectors go off."], [51.4, "Rings of X-ray light", "Days later rings grow round the spot. Dust in our own Milky Way turns a remnant of the flash our way."], [62.5, "Once in 10,000 years", "That is how rare a flash this bright is. The picture is a depiction, but the rings really were photographed."]] },
  },
  build(ctx) {
    const { scene, phone, quiet } = ctx, noiseOf = sounds(quiet), random = rand(221), OUT = 24.6, FALL = 17.2;
    const sky1 = stars(phone ? 3500 : 6000, 900);
    scene.add(sky1);
    const axis = V(0.34, 0.9, 0.26).normalize(), spin = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), axis);
    const star = new THREE.Mesh(new THREE.SphereGeometry(1, 180, 120), blueStar("")), halo = flare(11, 0x7ab0ff, 5), flash = flare(1, 0xf4f8ff, 8);
    scene.add(star, halo, flash);
    const u = { uTime: { value: 0 }, uAge: { value: 0 }, uNoise: { value: filmNoise() } };
    // the jets shine because they plough through the gas the star has shed before
    const jets = [1, -1].map((s) => {
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 72, 160, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
        uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        vertexShader: `uniform float uTime, uAge; varying float vK, vLong; varying vec3 vP, vN, vW; ${FILM}
          void main() {
            float k = position.y, reach = uAge * 17.0, y = k * 90.0; vK = y; vLong = reach; vP = position;
            float wide = 0.13 + y * 0.052 + 0.16 * sin(y * 0.9 - uTime * 2.0) * smoothstep(2.0, 9.0, y) + (noise(vec3(position.x * 2.0, y * 0.5 - uTime * 6.0, position.z * 2.0)) - 0.5) * (0.1 + y * 0.035);
            wide += exp(-pow((y - reach + 1.2) / 1.4, 2.0)) * (0.6 + reach * 0.05); wide *= smoothstep(reach + 0.4, reach - 1.4, y);
            vN = normalize(mat3(modelMatrix) * vec3(position.x, 0.0, position.z)); vec4 w = modelMatrix * vec4(position.x * wide, y + 0.6, position.z * wide, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: `uniform float uTime, uAge; varying float vK, vLong; varying vec3 vP, vN, vW; ${FILM}
          void main() {
            float face = abs(dot(normalize(vN), normalize(cameraPosition - vW))), n = film4(vec3(vP.x * 2.4, vK * 0.55 - uTime * 9.0, vP.z * 2.4)), knots = pow(0.5 + 0.5 * sin(vK * 1.15 - uTime * 11.0), 6.0), thread = pow(ridge(vec3(vP.x * 4.0, vK * 0.3 - uTime * 6.0, vP.z * 4.0)), 5.0);
            float a = (pow(face, 2.4) * 1.5 + thread * 0.5 + smoothstep(0.45, 0.8, n) * 0.45) * (0.7 + 1.2 * knots) * exp(-vK * 0.03) * smoothstep(vLong + 0.4, vLong - 2.0, vK) + exp(-pow((vK - vLong + 1.0) / 1.5, 2.0)) * 0.9;
            vec3 col = mix(vec3(0.42, 0.55, 1.25), vec3(1.2, 1.25, 1.35), pow(face, 3.0)) + vec3(0.55, 0.12, 0.5) * thread * 0.5;
            gl_FragColor = vec4(col * a * (0.35 + 1.5 * exp(-uAge * 0.16)), 1.0);
            #include <colorspace_fragment>
          }`,
      }));
      jet.quaternion.copy(spin), jet.frustumCulled = false;
      if (s < 0) jet.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI));
      scene.add(jet);
      return jet;
    });
    // the star itself follows: torn open, first at the poles
    const wreck = new THREE.Mesh(new THREE.SphereGeometry(1, 180, 120), new THREE.ShaderMaterial({
      uniforms: { ...u, uAxis: { value: axis } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `uniform vec3 uAxis; uniform float uAge; varying vec3 vP, vN, vW; ${FILM} void main() { vP = normalize(position); float pole = pow(abs(dot(vP, uAxis)), 6.0), lump = (film4(vP * 2.4 + 5.0) - 0.5) * 0.7 + (film4(vP * 8.0) - 0.5) * 0.24; vec4 w = modelMatrix * vec4(position * (1.0 + lump + pole * 0.7), 1.0); vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uAge, uTime; varying vec3 vP, vN, vW; ${FILM}
        void main() {
          vec3 w = vec3(noise(vP * 3.0), noise(vP * 3.0 + 7.0), noise(vP * 3.0 + 13.0)) - 0.5; float n = film5(vP * 4.0 + w * 3.0), fine = film5(vP * 13.0 + w * 8.0), web = pow(ridge(vP * 7.0 + w * 5.0 + fine), 5.0), rim = pow(max(1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW))), 0.0), 1.5), far = length(cameraPosition - vW);
          float hot = exp(-uAge * 0.3), a = (web * 0.75 + smoothstep(0.4, 0.8, n) * (0.3 + fine) + rim * 0.55 * (0.3 + n)) * (0.12 + 2.0 * hot) * smoothstep(0.6, 4.0, far);
          vec3 col = mix(vec3(1.0, 0.34, 0.16), vec3(0.75, 0.86, 1.2), smoothstep(0.1, 0.8, hot)); gl_FragColor = vec4(col * a * 0.75, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    wreck.frustumCulled = false, scene.add(wreck);
    const wind = billows(scene, phone ? 100 : 170, { sun: V(0, 0, 0.1), sunColour: 0x0a1020, sky: 0x101828, below: 0x0c1018, soft: 2 });
    wind.uniforms.uFire.value.set(0, 0, 0);
    wind.all.forEach((o) => { const a = random() * 6.2832, b = Math.acos(random() * 2 - 1); Object.assign(o, { d: V(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)), q: random(), e: random(), r: 0.35, g: 0.6, b: 1.1 }); });
    const white = veil(0xf6f9ff), black = veil(0);
    scene.add(white, black);
    const near = arrival(scene, phone);
    const HIT = 37.6;
    let glow = 0, dark = 0;
    const clicks = Array.from({ length: 70 }, () => 40.9 + random() ** 2.2 * 9);
    return {
      bloom: [0.5, 0.6, 0.8],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1, age = Math.max(0, t - OUT), fall = ease(t, FALL, FALL + 0.7);
        u.uTime.value = star.material.uniforms.uTime.value = now, u.uAge.value = age;
        // breathing heavily; then the inside is gone, the light sinks and the skin sags
        const there = t > HIT + 0.05;
        near.show(there), sky1.visible = !there;
        dark = ease(t, FALL + 4.4, FALL + 5.4) * (t < OUT ? 1 : 0); // a last black, silent second before it breaks out
        if (there) {
          for (const o of [star, halo, flash, wreck, wind.mesh, ...jets]) o.visible = false;
          near.watch(t, now, cam, tall);
          glow = Math.exp(-(t - HIT) * 2);
          noiseOf.rumble(0.3 * Math.exp(-(t - HIT) * 0.4) + 0.05, 58), noiseOf.hiss(0.16 * ease(t, 40.2, 41.2) * (1 - ease(t, 44, 50)), 2600);
          // the counters of the satellites
          clicks.forEach((c, k) => noiseOf.hit("count" + k, t, c, { volume: 0.22, pitch: 2600, long: 0.05, sharp: 7000 }));
          noiseOf.hit("hit", t, HIT - 0.3, { volume: 0.95, pitch: 90, long: 3, sharp: 3000 });
          return;
        }
        wind.mesh.visible = true;
        const breath = 1 + 0.02 * Math.sin(now * 1.3) * ease(t, 0, 10), size = 2.6 * breath * (1 - fall * 0.09 + ease(t, FALL + 1, OUT) * 0.05);
        star.scale.setScalar(size), star.visible = age < 0.4;
        star.material.uniforms.uDim.value = fall * 0.8, star.material.uniforms.uPower.value = 1 + (t > FALL && t < OUT ? 0.4 * ease(t, FALL + 3, OUT) * Math.sin(now * 23) : 0);
        halo.scale.setScalar(24), halo.material.opacity = (1 - fall * 0.75) * (1 - ease(age, 0, 1));
        jets.forEach((j) => (j.visible = age > 0 && t < HIT + 0.3));
        wreck.visible = age > 1, wreck.scale.setScalar(2.4 + Math.max(0, age - 1) * 1.35);
        flash.visible = age > 0, flash.scale.setScalar(46 * Math.exp(-age * 1.1) + 12 * Math.exp(-age * 0.06));
        wind.uniforms.uFirePower.value = 0.5 * (1 - fall * 0.7) + 3 * Math.exp(-age * 0.4) * (age > 0 ? 1 : 0);
        for (const o of wind.all) {
          const k = (o.q + now * 0.02) % 1, r = 5 + k * 24; o.x = o.d.x * r, o.y = o.d.y * r, o.z = o.d.z * r, o.size = 1.4 + k * 7;
          const d = Math.hypot(o.x - cam.position.x, o.y - cam.position.y, o.z - cam.position.z); o.alpha = Math.sin(k * 3.14) * 0.2 * ease(d, o.size * 1.4, o.size * 4);
        }
        wind.done(cam);
        // round the star; at the end into the line of the jet, until it hits us
        const a = track(t, [[0, 1.2], [23, 0.55], [33, 0.05]]), d = track(t, [[0, tall ? 13 : 9], [14, tall ? 9.5 : 7], [22, tall ? 9 : 6.6], [28, tall ? 30 : 21], [34, tall ? 36 : 26], [37.6, 30], [54, 44]]);
        const eye = V(Math.sin(a), 0.14, Math.cos(a)).normalize().lerp(axis, ease(t, 32.5, HIT) * 0.995).normalize().multiplyScalar(d);
        cam.position.copy(eye);
        lens(cam, tall ? 64 : 52);
        const shake = fall * (t < FALL + 1.5 ? 0.05 : 0.012) + (age > 0 ? 0.5 * Math.exp(-age * 0.5) : 0) + ease(t, 35, HIT) * (1 - ease(t, HIT, HIT + 2)) * 0.5;
        cam.lookAt(tremble(now) * shake, tremble(now + 3) * shake, 0);
        const hit = t > HIT - 0.5 ? (t < HIT ? (t - HIT + 0.5) * 2 : Math.exp(-(t - HIT) * 0.62)) : 0, first = age > 0 ? 0.85 * Math.min(1, age * 20) * Math.exp(-age * 2.4) : 0;
        glow = Math.max(hit, first);
        noiseOf.rumble(dark > 0.4 ? 0 : 0.05 + fall * 0.08 + ease(t, FALL + 3, OUT) * 0.14 * (age ? 0 : 1) + (age > 0 ? 0.55 * Math.exp(-age * 0.12) : 0), 58 + (age > 0 ? 30 : 0)), noiseOf.hiss(age > 0 && t < HIT + 3 ? 0.25 : 0, 1100);
        noiseOf.hit("fall", t, FALL, { volume: 0.7, pitch: 48, long: 2.4, sharp: 300 });
        noiseOf.hit("out", t, OUT, { volume: 1, pitch: 66, long: 3.6, sharp: 1500 });
        noiseOf.hit("hit", t, HIT - 0.3, { volume: 0.95, pitch: 90, long: 3, sharp: 3000 });
      },
      draw: (t, cam) => (hang(white, cam, glow), hang(black, cam, dark)),
      dispose: () => noiseOf.stop(),
    };
  },
};

// ---- the first stars
const FIRST = [[0, 0, 0, 11.5, 1.25], [4.6, 1.5, -3.4, 18.5, 1], [-4.4, -1.7, -2.6, 21, 1.1], [1.9, -3.8, -5.2, 23.4, 0.85], [-2.7, 3.7, -6, 25.4, 1], [6.3, -2.5, -9, 27.4, 1.15], [-7, 1.7, -9.4, 29, 1]];
export const firststars = {
  id: "firststars", watch: true, brisk: 2.2, runsOn: true, period: 62, exposure: 1,
  shots: [{ t: 11.8, len: 7 }, { t: 20, len: 8 }, { t: 29, len: 9 }, { t: 41, len: 11 }],
  text: {
    de: { title: "Die ersten Sterne", story: [[0, "Das dunkle Zeitalter", "Hundert bis zweihundert Millionen Jahre nach dem Urknall. Noch leuchtet kein einziger Stern."], [11.5, "Das erste Licht", "Irgendwo stürzt eine Wolke in sich zusammen und zündet. Ein blauer Riese, vielleicht hundertmal so schwer wie die Sonne."], [22.3, "Einer nach dem anderen", "Ihr Licht brennt Höhlen in den Nebel. Die Blasen wachsen, stoßen zusammen, und das All wird durchsichtig."], [37, "Unsere Vorfahren", "Sie lebten nur wenige Millionen Jahre. In ihnen entstanden die ersten schweren Elemente, aus denen auch wir bestehen."], [49, "Die Suche geht weiter", "Das Webb-Teleskop hat starke Hinweise auf sie gefunden. Das Bild folgt Rechnungen, nicht Fotos."]] },
    en: { title: "The first stars", story: [[0, "The dark ages", "A hundred to two hundred million years after the Big Bang. Not a single star is shining yet."], [11.5, "The first light", "Somewhere a cloud falls in on itself and ignites. A blue giant, perhaps a hundred times as heavy as the Sun."], [22.3, "One after another", "Their light burns caves into the fog. The bubbles grow, run into each other, and space becomes clear."], [37, "Our ancestors", "They lived only a few million years. In them the first heavy elements arose, of which we too are made."], [49, "The search goes on", "The Webb telescope has found strong signs of them. The picture follows calculations, not photographs."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx, noiseOf = sounds(quiet), random = rand(1), n = phone ? 48 : 72;
    const places = FIRST.map(([x, y, z]) => new THREE.Vector4(x, y, z, 0)), power = FIRST.map(() => 0);
    const fog = rays(renderer, scene, `uniform vec4 uStar[7]; uniform float uPower[7]; uniform float uFar, uThin;
      float gas(vec3 p) { vec3 w = vec3(noise(p * 0.3), noise(p * 0.3 + 9.0), noise(p * 0.3 + 21.0)) - 0.5; vec3 q = p * 0.42 + w * 2.2; float web = pow(ridge(q * 0.9 + w * 2.0), 3.0) * 0.34 + pow(ridge(q * 2.3 + w * 3.0 + 5.0), 5.0) * 0.26; return smoothstep(0.4, 0.84, film5(q) * 0.66 + web); }
      vec4 look(vec3 eye, vec3 way, float dither) {
        float end = 26.0, ds = end / float(${n}), s = ds * dither + 0.3, clear = 1.0; vec3 col = vec3(0.0);
        for (int i = 0; i < ${n}; i++) {
          vec3 p = eye + way * s; float d = gas(p); d *= 0.35 + 1.3 * film4(p * 2.9 + 7.0); float open = 1.0; vec3 light = vec3(0.0);
          float rag = (noise(p * 0.75) - 0.5) * 1.6 + (noise(p * 1.9 + 4.0) - 0.5) * 0.7;
          for (int k = 0; k < 7; k++) {
            if (uStar[k].w <= 0.0) continue;
            float r = distance(p, uStar[k].xyz), edge = r - uStar[k].w * (1.0 + (d - 0.5) * -0.35) - rag * min(1.0, uStar[k].w * 0.5);
            float inside = smoothstep(0.55, -0.55, edge); open *= 1.0 - inside * 0.94;
            // the skin of the bubble, where the gas is just being lit
            float skin = exp(-pow(edge / 0.24, 2.0)) * 1.5 + exp(-abs(edge) * 2.6) * 0.3;
            light += uPower[k] * (mix(vec3(0.16, 0.56, 1.3), vec3(1.15, 0.42, 0.5), smoothstep(-0.32, 0.3, edge)) * skin * (0.5 + 2.4 * d) * 3.2 / (1.0 + r * r * 0.12) + vec3(0.35, 0.55, 1.1) * (0.05 + d * 0.5) * inside / (0.5 + r * r * 0.55) + vec3(0.13, 0.066, 0.034) * d * smoothstep(0.0, 1.0, edge) * exp(-max(edge, 0.0) * 0.5) * 2.2);
          }
          float mass = d * open * 0.62 * uThin; col += (light + vec3(0.3, 0.21, 0.15) * d * d * uFar) * clear * ds * 0.55; clear *= exp(-mass * ds);
          if (clear < 0.01) break;
          s += ds;
        }
        col *= 0.2 * (0.16 + 0.84 * uThin * uThin); float grey = dot(col, vec3(0.33)); col = max(mix(vec3(grey), col, 1.3), 0.0); return vec4(col * (0.22 + 1.45 * min(col, vec3(0.9))), clear);
      }`, { uStar: { value: places }, uPower: { value: power }, uFar: { value: 1 }, uThin: { value: 1 } }, { scale: phone ? 0.46 : 0.55, stars: 4, soft: true });
    const lights = FIRST.map(([x, y, z, , size]) => { const g = flare(3.6 * size, 0xb4d0ff, 5); g.position.set(x, y, z), g.renderOrder = 6, g.material.depthTest = false; scene.add(g); return g; });
    // later the many, further and further out
    const crowd = Array.from({ length: phone ? 220 : 420 }, () => { const a = random() * 6.2832, b = Math.acos(random() * 2 - 1), r = 12 + random() * 60, s = flare(0.5 + random() ** 3 * 2.4, [0xb0ccff, 0xc4d8ff, 0xffffff][Math.floor(random() * 3)], 3); s.position.set(Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r); s.renderOrder = 3, scene.add(s); return { s, at: 27 + random() ** 0.7 * 17 }; });
    // the stars gather: the first small galaxies, ragged and blue
    const born = galaxies(scene, Array.from({ length: phone ? 46 : 80 }, () => { const a = random() * 6.2832, b = Math.acos(random() * 2 - 1), r = 24 + random() * 46; return [Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r, 1.6 + random() ** 2 * 5, random(), 2]; }), { order: 3 });
    return {
      bloom: [0.5, 0.6, 0.8],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1;
        born.mesh.visible = t > 34, born.u.uTime.value = now, born.u.uPower.value = 2 * ease(t, 34, 46);
        FIRST.forEach(([, , , at, size], i) => {
          const age = t - at, on = age > 0 ? Math.min(1, age * 2.2) * (1 + 2.6 * Math.exp(-age * 1.4)) : 0;
          places[i].w = age > 0 ? size * (0.25 + 1.7 * (1 - Math.exp(-age * 0.3)) + age * 0.075) : 0, power[i] = on * 0.62 * size;
          lights[i].visible = age > 0, lights[i].scale.setScalar(size * (2.4 + 15 * Math.exp(-age * 1.7)) * Math.min(1, age * 6)), lights[i].material.opacity = 1;
        });
        for (const { s, at } of crowd) (s.visible = t > at), (s.material.opacity = ease(t, at, at + 0.6));
        const d = track(t, [[0, 10.5], [11, 6.6], [18, 6], [30, 9.5], [54, 15]]), a = track(t, [[0, -0.5], [14, 0], [54, 0.95]]) + Math.max(0, t - 54) * 0.005, aim = track(t, [[0, 0], [16, 0], [30, -3], [54, -4]]);
        cam.position.set(Math.sin(a) * d, 0.5 + Math.sin(t * 0.08) * 0.8, aim * 0.6 + Math.cos(a) * d);
        lens(cam, tall ? 72 : 58);
        cam.lookAt(0, 0, aim);
        fog.uniforms.uThin.value = 1 - 0.8 * ease(t, 26, 42); // in the end space is clear
        fog.uniforms.uFar.value = 1 + 2.6 * (1 - ease(t, 9, 13)); // while no star shines, just enough to see that there is something
        noiseOf.rumble(0.05 + ease(t, 11, 30) * 0.12, 52);
        FIRST.forEach(([, , , at, size], i) => noiseOf.hit("star" + i, t, at, { volume: i ? 0.32 : 0.75, pitch: 74 + i * 9, long: 2.6, sharp: i ? 500 : 900 }));
      },
      draw: (t, cam) => fog.draw(t, cam),
      dispose: () => (noiseOf.stop(), fog.dispose()),
    };
  },
};
