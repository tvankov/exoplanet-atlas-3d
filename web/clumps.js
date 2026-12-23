// worlds under construction: none is a finished globe. A rocky one gathers out of hundreds of stones round a glowing heart, a giant out of
// whirls of gas, Saturn with a raw ring of rubble, far out an icy Pluto - and fog lies everywhere. Colours hint at what each will be.
import * as THREE from "three";
import { rockLight } from "./rocklight.js";

const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);

// the gas of a giant: soft grains that come in and settle into turning bands
const GAS_VERT = `
  uniform float uT, uH, uR, uSeen;
  uniform vec3 uAt, uA, uB;
  attribute vec3 aDir;
  attribute vec4 aSeed; // when it arrives, how deep, how large, which part
  varying vec4 vC;
  void main() {
    float a = smoothstep(aSeed.x - 7.0, aSeed.x, uT), loose = step(0.82, aSeed.w);
    float turn = uT * (0.09 + 0.05 * sin(aDir.y * 9.0)) + (1.0 - a) * 2.4, c = cos(turn), s = sin(turn);
    vec3 d = vec3(c * aDir.x + s * aDir.z, aDir.y * 0.88, c * aDir.z - s * aDir.x);
    float far = uR * (aSeed.y + (1.0 - a) * (1.5 + 3.5 * fract(aSeed.w * 17.0)) + loose * (0.4 + 1.8 * fract(aSeed.w * 31.0)));
    vec3 p = uAt + d * far * vec3(1.0, mix(0.3, 1.0, a) * (1.0 - 0.7 * loose), 1.0);
    float band = sin(aDir.y * 13.0 + sin(aDir.x * 4.0 + aDir.z * 3.0) * 1.3) * 0.5 + 0.5;
    float day = 0.35 + 0.65 * smoothstep(-0.5, 0.8, dot(d, -normalize(uAt + 1e-4)));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vC = vec4(mix(uA, uB, band) * day, mix(0.42, 0.22, loose) * uSeen * smoothstep(0.03, 0.2, -mv.z));
    gl_PointSize = uSeen > 0.004 ? clamp(aSeed.z * uR * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.2), 1.0, 90.0) : 0.0;
    gl_Position = projectionMatrix * mv;
  }`;
// the young ring of Saturn, in the same tilt as its stones
const RING_VERT = `
  uniform float uT, uH, uR, uSeen;
  uniform vec3 uAt;
  attribute vec4 aSeed; // radius, angle, depth, size
  varying vec4 vC;
  void main() {
    float a = aSeed.y + uT * 0.2 / pow(aSeed.x, 1.5), x = cos(a) * aSeed.x * uR, z = sin(a) * aSeed.x * uR;
    vec4 mv = modelViewMatrix * vec4(uAt + vec3(x, z * 0.42 + aSeed.z * uR * 0.06, -z * 0.9), 1.0);
    float band = sin(aSeed.x * 23.0) * 0.5 + 0.5;
    vC = vec4(mix(vec3(0.55, 0.42, 0.26), vec3(1.0, 0.9, 0.68), band), 0.6 * uSeen * smoothstep(0.03, 0.2, -mv.z));
    gl_PointSize = uSeen > 0.004 ? clamp(aSeed.w * uR * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.2), 1.0, 30.0) : 0.0;
    gl_Position = projectionMatrix * mv;
  }`;
const GAS_FRAG = `precision highp float; varying vec4 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d * d), 1.5) * vC.a; gl_FragColor = vec4(vC.rgb * a, a); }`;
// fog: large torn veils that drift slowly round
const FOG_VERT = `
  uniform float uT, uH, uOn;
  attribute vec4 aSeed; // radius, angle, height, size
  attribute vec3 aCol;
  varying vec4 vC;
  varying vec2 vOff;
  void main() {
    float a = aSeed.y + uT * 0.035 / (aSeed.x + 0.4);
    vec4 mv = modelViewMatrix * vec4(cos(a) * aSeed.x, aSeed.z, sin(a) * aSeed.x, 1.0);
    vOff = vec2(fract(aSeed.y * 7.13), fract(aSeed.y * 3.71));
    float near = smoothstep(9.6, 11.2, uT) * (1.0 - smoothstep(0.9, 2.3, aSeed.x)); // (dark near the lit Sun)
    vC = vec4(aCol * (1.0 - 0.6 * near), uOn * smoothstep(0.15, 0.9, -mv.z));
    gl_PointSize = uOn > 0.004 ? clamp(aSeed.w * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.2), 1.0, 420.0) : 0.0;
    gl_Position = projectionMatrix * mv;
  }`;
const FOG_FRAG = `
  precision highp float;
  uniform sampler2D uNoise;
  varying vec4 vC;
  varying vec2 vOff;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    vec2 q = gl_PointCoord * 0.022 + vOff;
    float n = texture2D(uNoise, q).r * 0.65 + texture2D(uNoise, q * 2.7 + 0.3).g * 0.35;
    float a = pow(max(0.0, 1.0 - d), 1.3) * smoothstep(0.3, 0.75, n) * vC.a * 0.42;
    gl_FragColor = vec4(vC.rgb * a, a);
  }`;

export function makeClumps(rnd, rockGeo, noise, phone, worlds) {
  const group = new THREE.Group();
  const trash = [];
  const keep = (x) => (trash.push(x), x);
  const T = { value: 0 }, H = { value: 800 };
  const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const attr = (geo, name, arr, n) => geo.setAttribute(name, new THREE.Float32BufferAttribute(arr, n));
  const points = (geo, mat) => {
    const p = new THREE.Points(keep(geo), keep(mat));
    p.frustumCulled = false;
    group.add(p);
    return p;
  };
  const any = () => {
    const h = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - h * h);
    return [Math.cos(a) * q, h, Math.sin(a) * q];
  };
  const v3 = (c) => new THREE.Color(...c);

  const cold = keep(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }));
  // (a hot stone: dark, with glowing seams)
  const hot = keep(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }));
  hot.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSeam;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSeam = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vSeam;").replace(
      "#include <emissivemap_fragment>",
      "float seam = 1.0 - abs(sin(vSeam.x * 4.0 + sin(vSeam.y * 5.0) * 1.7) * sin(vSeam.z * 4.0 + sin(vSeam.x * 6.0))); totalEmissiveRadiance += vec3(1.0, 0.3, 0.03) * (pow(1.0 - seam, 6.0) * 1.1);"
    );
  };
  rockLight(cold, "cold");
  rockLight(hot, "hot");
  const paint = new THREE.Color();
  // a heap of stones that become a world: most settle on it, some stay circling round it
  const heap = (n, from, to, colours, glowing) => {
    const make = (mat, count, base) => {
      const mesh = new THREE.InstancedMesh(rockGeo, mat, count);
      mesh.frustumCulled = false;
      const bits = [];
      for (let i = 0; i < count; i++) {
        const loose = rnd() < 0.36, dir = any();
        bits.push({ dir, loose, when: from + rnd() ** 0.8 * (to - from), deep: loose ? 1.5 + rnd() ** 2 * 2.6 : 0.9 + rnd() * 0.16, far: 1.5 + rnd() * 4, size: loose ? 0.01 + rnd() ** 4 * 0.03 : 0.016 + rnd() ** 3 * 0.045, spin: rnd() * 6, lie: (rnd() - 0.5) * 0.7 });
        mesh.setColorAt(i, paint.setRGB(...base[Math.floor(rnd() * base.length)]).multiplyScalar(0.7 + rnd() * 0.6));
      }
      group.add(mesh);
      trash.push(mesh);
      return { mesh, bits };
    };
    const out = [make(cold, Math.round(n * (1 - glowing)), colours)];
    if (glowing) out.push(make(hot, Math.round(n * glowing), [[0.2, 0.09, 0.05], [0.3, 0.13, 0.07]]));
    return out;
  };
  const gas = (n, from, to, a, b) => {
    const dir = [], seed = [], pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      dir.push(...any());
      seed.push(from + rnd() * (to - from), 0.55 + rnd() ** 0.5 * 0.5, 0.14 + rnd() ** 3 * 0.55, rnd());
    }
    const g = new THREE.BufferGeometry();
    attr(g, "position", pos, 3);
    attr(g, "aDir", dir, 3);
    attr(g, "aSeed", seed, 4);
    const u = { uT: T, uH: H, uR: { value: 0.1 }, uSeen: { value: 0 }, uAt: { value: new THREE.Vector3() }, uA: { value: v3(a) }, uB: { value: v3(b) } };
    points(g, new THREE.ShaderMaterial({ vertexShader: GAS_VERT, fragmentShader: GAS_FRAG, uniforms: u, ...over }));
    return u;
  };

  const many = (k) => Math.round(k * (phone ? 0.6 : 1));
  // by the order of the worlds: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune
  const ROCKY = [[[0.3, 0.27, 0.25], [0.42, 0.38, 0.34]], [[0.55, 0.38, 0.2], [0.4, 0.27, 0.16]], [[0.2, 0.15, 0.13], [0.34, 0.24, 0.18], [0.14, 0.11, 0.1]], [[0.5, 0.19, 0.09], [0.36, 0.14, 0.08]]];
  const GASES = [[[0.86, 0.7, 0.5], [0.5, 0.27, 0.15]], [[0.9, 0.76, 0.48], [0.62, 0.48, 0.28]], [[0.52, 0.8, 0.84], [0.26, 0.5, 0.6]], [[0.34, 0.52, 0.92], [0.12, 0.2, 0.55]]];
  const made = worlds.map((w, i) => {
    if (w.rocky) return { w, rocks: heap(many(i === 2 ? 650 : 240), 7, i === 2 ? 30 : 24, ROCKY[i], 0.2) };
    const [a, b] = GASES[i - 4];
    return { w, gas: gas(many(i < 6 ? 2600 : 1500), 7, 19, a, b), rocks: heap(many(90), 8, 20, [[0.45, 0.38, 0.3], [0.55, 0.55, 0.58]], 0) };
  });
  const sunGas = gas(many(1800), 3.5, 9.5, [1.0, 0.55, 0.16], [0.7, 0.16, 0.03]);
  // Saturn's ring is still rubble
  const ring = heap(many(5200), 7, 8, [[0.75, 0.66, 0.5], [0.6, 0.52, 0.4], [0.85, 0.8, 0.7]], 0)[0];
  ring.bits.forEach((b, i) => Object.assign(b, { r: 1.45 + rnd() * 1.15, a: rnd() * 6.2832, size: (0.003 + rnd() ** 5 * 0.021) * (i % 2 ? 0.5 : 1) })); // (every other one half as large)
  const halo = (() => {
    const n = phone ? 3000 : 5000, seed = [], pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      let r = 1.3 + rnd() * 1.2;
      if (r > 1.9 && r < 2.02) r += 0.14; // (a gap)
      seed.push(r, rnd() * 6.2832, rnd() - 0.5, 0.04 + rnd() ** 3 * 0.12);
    }
    const g = new THREE.BufferGeometry();
    attr(g, "position", pos, 3);
    attr(g, "aSeed", seed, 4);
    const u = { uT: T, uH: H, uR: { value: 0.1 }, uSeen: { value: 0 }, uAt: { value: new THREE.Vector3() } };
    points(g, new THREE.ShaderMaterial({ vertexShader: RING_VERT, fragmentShader: GAS_FRAG, uniforms: u, ...over }));
    return u;
  })();
  // and Pluto, far out, a small heap of ice
  const pluto = heap(many(130), 8, 24, [[0.8, 0.82, 0.86], [0.62, 0.6, 0.6], [0.72, 0.62, 0.52]], 0);
  const plutoAt = new THREE.Vector3();

  const fogU = { uT: T, uH: H, uOn: { value: 0 }, uNoise: noise };
  {
    const seed = [], col = [], pos = [];
    const TONES = [[0.42, 0.16, 0.12], [0.55, 0.3, 0.14], [0.3, 0.14, 0.24], [0.62, 0.44, 0.24], [0.16, 0.17, 0.26]];
    for (let i = 0; i < (phone ? 110 : 200); i++) {
      const r = 0.45 + rnd() * 4.1;
      pos.push(0, 0, 0);
      seed.push(r, rnd() * 6.2832, (rnd() - 0.5) * 0.45, 0.35 + rnd() ** 2 * 0.95);
      col.push(...TONES[r > 2.9 && rnd() < 0.6 ? 4 : Math.floor(rnd() * 4)]);
    }
    const g = new THREE.BufferGeometry();
    attr(g, "position", pos, 3);
    attr(g, "aSeed", seed, 4);
    attr(g, "aCol", col, 3);
    points(g, new THREE.ShaderMaterial({ vertexShader: FOG_VERT, fragmentShader: FOG_FRAG, uniforms: fogU, ...over }));
  }

  const dummy = new THREE.Object3D();
  const set = (mesh, i, size) => {
    dummy.scale.set(size * 1.3, size * 0.85, size);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  };
  const lay = (heaps, at, R, t, seen, eye) => {
    for (const { mesh, bits } of heaps) {
      mesh.visible = seen > 0.004;
      if (!mesh.visible) continue;
      bits.forEach((b, i) => {
        const a = smooth(t, b.when - 7, b.when);
        const turn = t * (b.loose ? 0.12 / b.deep : 0.05) + (1 - a) * 2.2, c = Math.cos(turn), s = Math.sin(turn);
        const r = R * (b.deep + (1 - a) * b.far);
        const y = b.loose ? b.dir[1] * 0.25 : b.dir[1] * (0.35 + 0.65 * a);
        dummy.position.set(at.x + (c * b.dir[0] + s * b.dir[2]) * r, at.y + (y + b.lie * (1 - a)) * r, at.z + (c * b.dir[2] - s * b.dir[0]) * r);
        dummy.rotation.set(b.spin + t * 0.2 * (1 - a), b.spin * 2 + turn, b.spin * 3);
        set(mesh, i, b.size * R * seen * (b.loose ? smooth(dummy.position.distanceTo(eye), R * 2.0, R * 4.5) : 1));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  };

  // how large the heap at the middle of world i is at the second t
  const radius = (w) => w.size * (w.rocky ? 1 : 1.1); // (at their full size from the first moment: they do not swell up)
  return {
    group,
    radius,
    // places: where each world is now; sun: where the Sun is
    update(t, height, places, sun, eye, gone = 0, goneJ = 0, goneS = 0, left = 1, stones = true) { // (left: how much is still there; stones: the loose rocks too, see earthscene.js)
      T.value = t;
      H.value = height;
      const seen = smooth(t, 3.4, 4.4) * left;
      made.forEach((m, i) => {
        const R = radius(m.w, t);
        if (m.gas) {
          m.gas.uAt.value.copy(places[i]);
          m.gas.uR.value = R;
          m.gas.uSeen.value = i === 4 ? seen * (1 - 0.7 * goneJ) : i === 5 ? seen * (1 - 0.6 * goneS) : seen;
        }
        lay(m.rocks, places[i], R, t, !stones ? 0 : i === 2 ? seen * (1 - gone) : i === 4 ? seen * (1 - 0.65 * goneJ) : seen, eye); // (round the young Jupiter only small ones) // (the gathering Earth: gone once it is a globe, see collision.js; the stones round the giants stay)
      });
      sunGas.uAt.value.copy(sun);
      sunGas.uR.value = 0.3;
      sunGas.uSeen.value = smooth(t, 3.8, 5.0) * (1 - smooth(t, 8.4, 9.8)) * left;

      // (round the globe the ring takes the globe's radius: the gathering body it came from was of another size)
      const saturn = places[5], R = THREE.MathUtils.lerp(radius(worlds[5], t), worlds[5].size * 1.25, goneS);
      ring.mesh.visible = stones && seen > 0.004;
      ring.bits.forEach((b, i) => {
        const a = b.a + (t * 0.2) / Math.pow(b.r, 1.5), x = Math.cos(a) * b.r * R, z = Math.sin(a) * b.r * R;
        dummy.position.set(saturn.x + x, saturn.y + z * 0.42 + b.dir[1] * R * 0.1, saturn.z - z * 0.9);
        dummy.rotation.set(b.spin, b.spin * 2 + t * 0.2, 0);
        set(ring.mesh, i, b.size * R * seen);
      });
      ring.mesh.instanceMatrix.needsUpdate = true;

      halo.uAt.value.copy(saturn);
      halo.uR.value = R;
      halo.uSeen.value = seen * (1 - 0.65 * goneS);
      const pa = 2.6 + t * 0.006;
      plutoAt.set(Math.cos(pa) * 4.3, 0.12, Math.sin(pa) * 4.3);
      lay(pluto, plutoAt, 0.075, t, stones ? seen : 0, eye);
      fogU.uOn.value = smooth(t, 6.0, 10.0) * (1 - 0.45 * smooth(t, 21, 26)) * left;
    },
    dispose: () => trash.forEach((x) => x.dispose()),
  };
}
