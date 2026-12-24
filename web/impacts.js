// the young inner system, where rocks meet all the time: a swarm of rubble, many small collisions with their sparks, and at the young Earth
// a few great ones - a body comes in, a fireball, rocks thrown out. Sizes and numbers are drawn freely, not to scale.
import * as THREE from "three";
import { rockLight } from "./rocklight.js";

// every small collision happens again after this many seconds, at its place further round
const AGAIN = 9;
const SPARK_VERT = `
  uniform float uT, uH;
  attribute vec3 aDir;
  attribute float aR, aA, aWhen, aY, aKind, aSize;
  varying vec3 vC;
  void main() {
    float on = step(aWhen, uT), since = mod(uT - aWhen, ${AGAIN.toFixed(1)});
    float a = aA + uT * 0.05 / pow(aR, 1.5);
    vec3 p = vec3(cos(a) * aR, aY, sin(a) * aR) + aDir * since * 0.035;
    float fade = aKind < 0.5 ? exp(-since * 2.0) * smoothstep(0.0, 0.18, since) : exp(-since * 1.0) * smoothstep(0.0, 0.1, since);
    float size = aKind < 0.5 ? aSize * (0.5 + since * 0.9) : aSize * 0.18;
    vec3 col = aKind < 0.5 ? mix(vec3(1.0, 0.95, 0.8), vec3(1.0, 0.45, 0.12), clamp(since * 1.4, 0.0, 1.0)) : vec3(1.0, 0.55, 0.2);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vC = col * fade * on * smoothstep(0.3, 1.2, -mv.z);
    gl_PointSize = fade * on > 0.01 ? clamp(size * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.2), 1.0, 22.0) : 0.0;
    gl_Position = projectionMatrix * mv;
  }`;
const THROWN_VERT = `
  uniform float uT, uH, uWhen, uR;
  uniform vec3 uAt, uOut;
  attribute vec3 aDir;
  attribute float aSpeed, aSize;
  varying vec3 vC;
  void main() {
    float age = uT - uWhen;
    vec3 way = normalize(uOut * 1.8 + aDir); // (a fountain out of the wound, not a ball)
    vec3 p = uAt + way * aSpeed * uR * (1.0 - exp(-age * 0.55)) * 2.4 - uOut * uR * 0.05 * age * age;
    float fade = step(0.0, age) * (1.0 - smoothstep(2.2, 4.5, age));
    vec3 col = mix(vec3(1.0, 0.9, 0.6), vec3(0.85, 0.22, 0.04), clamp(age * 0.8, 0.0, 1.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vC = col * fade * 1.3;
    gl_PointSize = fade > 0.0 ? clamp(aSize * uR * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.2), 1.0, 14.0) : 0.0;
    gl_Position = projectionMatrix * mv;
  }`;
// a planet grows as in the scene of PDS 70: glowing grains and puffs spiral in to it in two streams, faster the nearer they come
const GATHER_VERT = `
  uniform float uT, uH, uR, uCore, uOn;
  uniform vec3 uAt;
  attribute vec4 aSeed; // start, stream and angle, height, size
  varying vec3 vC;
  void main() {
    float p = fract(aSeed.x + uT * 0.035 * (0.7 + 0.6 * fract(aSeed.y * 7.31)));
    float r = mix(uR * (5.0 + 3.0 * fract(aSeed.x * 13.7)), uCore, pow(p, 1.5));
    float a = floor(aSeed.y * 2.0) * 3.14159265 + (fract(aSeed.y * 2.0) - 0.5) * 2.6 + 3.5 * p * p + uT * 0.04;
    float h = (aSeed.z - 0.5) * uR * 2.6 * (1.0 - p) * (1.0 - p);
    vec4 mv = modelViewMatrix * vec4(uAt + vec3(cos(a) * r, h, -sin(a) * r), 1.0);
    vec3 col = mix(vec3(0.75, 0.3, 0.12), vec3(1.0, 0.62, 0.26), smoothstep(0.1, 0.7, p));
    col = mix(col, vec3(1.0, 0.92, 0.72), smoothstep(0.75, 1.0, p));
    float soft = aSeed.w > 0.3 ? 0.06 : 0.75; // the big ones are puffs, the small ones grains
    vC = col * soft * uOn * smoothstep(0.0, 0.12, p) * (1.0 - smoothstep(0.94, 1.0, p)) * smoothstep(0.03, 0.2, -mv.z);
    gl_PointSize = uOn > 0.004 ? clamp(aSeed.w * uR * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.2), 1.0, 44.0) : 0.0;
    gl_Position = projectionMatrix * mv;
  }`;
// small eruptions of lava: at many spots in turn drops are flung up and fall back
const ERUPT_VERT = `
  uniform float uT, uH, uR, uRot, uOn;
  uniform vec3 uAt;
  attribute vec3 aSite, aDir;
  attribute float aPhase, aSize;
  varying vec3 vC;
  void main() {
    float c = cos(uRot), s = sin(uRot);
    vec3 n = vec3(c * aSite.x + s * aSite.z, aSite.y, c * aSite.z - s * aSite.x); // (turning with the globe)
    float beat = uT * 0.25 + aPhase;
    float age = fract(beat) * 1.8 - aDir.z * 0.12;
    vec3 side = normalize(cross(n, vec3(0.3, 1.0, 0.2))), over = cross(n, side);
    float rise = age * (0.34 + 0.2 * aDir.y) - age * age * 0.21;
    vec3 p = uAt + uR * (n * (1.0 + max(rise, -0.01)) + (side * aDir.x + over * aDir.y) * age * 0.11);
    float fade = step(0.0, age) * (1.0 - smoothstep(0.8, 1.45, age)) * step(-0.005, rise);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vC = mix(vec3(1.0, 0.86, 0.45), vec3(0.95, 0.22, 0.03), clamp(age * 0.9, 0.0, 1.0)) * fade * uOn * 1.2;
    gl_PointSize = fade * uOn > 0.004 ? clamp(aSize * uR * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.2), 1.0, 12.0) : 0.0;
    gl_Position = projectionMatrix * mv;
  }`;
const DOT_FRAG = `precision highp float; varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * pow(max(0.0, 1.0 - d), 1.6), 1.0); }`;

export function makeImpacts(rnd, rockGeo, phone, big, worlds, main) {
  const group = new THREE.Group();
  const trash = [];
  const keep = (x) => (trash.push(x), x);
  const T = { value: 0 }, H = { value: 800 };
  const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const points = (geo, mat) => {
    const p = new THREE.Points(keep(geo), keep(mat));
    p.frustumCulled = false;
    group.add(p);
    return p;
  };
  const attr = (geo, name, arr, n) => geo.setAttribute(name, new THREE.Float32BufferAttribute(arr, n));
  const any = () => {
    const h = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - h * h);
    return [Math.cos(a) * q, h, Math.sin(a) * q];
  };

  // the small collisions: a flash and a few sparks from the same place
  {
    const pos = [], dir = [], r = [], a = [], when = [], y = [], kind = [], size = [];
    const events = phone ? 230 : 340;
    for (let i = 0; i < events; i++) {
      const R = 0.45 + rnd() ** 1.3 * 3.4, A = rnd() * 6.2832, W = 7 + rnd() * AGAIN, Y = (rnd() - 0.5) * 0.12;
      const S = 0.03 + rnd() ** 3 * 0.14;
      for (let k = 0; k < 9; k++) {
        const d = any();
        pos.push(0, 0, 0);
        dir.push(k ? d[0] : 0, k ? d[1] * 0.6 : 0, k ? d[2] : 0);
        r.push(R);
        a.push(A);
        when.push(W);
        y.push(Y);
        kind.push(k ? 1 : 0);
        size.push(S);
      }
    }
    const g = new THREE.BufferGeometry();
    attr(g, "position", pos, 3);
    attr(g, "aDir", dir, 3);
    attr(g, "aR", r, 1);
    attr(g, "aA", a, 1);
    attr(g, "aWhen", when, 1);
    attr(g, "aY", y, 1);
    attr(g, "aKind", kind, 1);
    attr(g, "aSize", size, 1);
    points(g, new THREE.ShaderMaterial({ vertexShader: SPARK_VERT, fragmentShader: DOT_FRAG, uniforms: { uT: T, uH: H }, ...glow }));
  }

  // the rubble that circles with them
  const count = phone ? 900 : 1500;
  const rubbleMat = keep(new THREE.MeshLambertMaterial({ color: 0x8c7566, emissive: 0x0c0603, vertexColors: true }));
  rockLight(rubbleMat, "rubble");
  const rubble = new THREE.InstancedMesh(rockGeo, rubbleMat, count);
  rubble.frustumCulled = false;
  group.add(rubble);
  const bits = Array.from({ length: count }, () => ({ r: 0.4 + rnd() ** 1.2 * 3.6, a: rnd() * 6.2832, y: (rnd() + rnd() - 1) * 0.07, size: 0.003 + rnd() ** 5 * 0.014, spin: rnd() * 6 }));

  // the great ones at the Earth
  const bodyMat = keep(new THREE.MeshLambertMaterial({ color: 0x9a7d68, emissive: 0x3a1404, vertexColors: true }));
  rockLight(bodyMat, "body");
  const thrown = (() => {
    const dir = [], speed = [], size = [], pos = [];
    for (let i = 0; i < (phone ? 260 : 420); i++) {
      pos.push(0, 0, 0);
      dir.push(...any());
      speed.push(0.25 + rnd() ** 2 * 1.1);
      size.push(0.018 + rnd() ** 3 * 0.06);
    }
    const g = new THREE.BufferGeometry();
    attr(g, "position", pos, 3);
    attr(g, "aDir", dir, 3);
    attr(g, "aSpeed", speed, 1);
    attr(g, "aSize", size, 1);
    return g;
  })();
  const great = big.map((when) => {
    const uniforms = { uT: T, uH: H, uWhen: { value: when }, uR: { value: 0.1 }, uAt: { value: new THREE.Vector3() }, uOut: { value: new THREE.Vector3(0, 1, 0) } };
    points(thrown, new THREE.ShaderMaterial({ vertexShader: THROWN_VERT, fragmentShader: DOT_FRAG, uniforms, ...glow }));
    const body = new THREE.Mesh(rockGeo, bodyMat);
    body.visible = false;
    group.add(body);
    return { when, uniforms, body, side: new THREE.Vector3(...any()) };
  });

  // the streams of grains, one for every planet (the most for the Earth)
  const gathers = worlds.map((w, i) => {
    const n = i === main ? (phone ? 3200 : 5500) : w.sun ? (phone ? 1600 : 2800) : w.rocky ? (phone ? 450 : 800) : phone ? 1000 : 1800;
    const seed = [], pos = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      const puff = k % 14 === 0;
      seed.push(rnd(), rnd(), rnd(), puff ? 0.7 + rnd() * 1.1 : 0.04 + rnd() ** 4 * 0.2);
    }
    const g = new THREE.BufferGeometry();
    attr(g, "position", pos, 3);
    attr(g, "aSeed", seed, 4);
    const uniforms = { uT: T, uH: H, uR: { value: w.size }, uCore: { value: w.size }, uOn: { value: 0 }, uAt: { value: new THREE.Vector3() } };
    points(g, new THREE.ShaderMaterial({ vertexShader: GATHER_VERT, fragmentShader: DOT_FRAG, uniforms, ...glow }));
    return uniforms;
  });

  const erupt = { uT: T, uH: H, uR: { value: 0.1 }, uRot: { value: 0 }, uOn: { value: 0 }, uAt: { value: new THREE.Vector3() } };
  {
    const site = [], dir = [], phase = [], size = [], pos = [];
    for (let i = 0; i < (phone ? 5 : 7); i++) {
      const s = any(), at = rnd();
      for (let k = 0; k < 36; k++) {
        const d = any();
        pos.push(0, 0, 0);
        site.push(...s);
        dir.push(d[0], d[1], rnd());
        phase.push(at);
        size.push(0.014 + rnd() ** 3 * 0.05);
      }
    }
    const g = new THREE.BufferGeometry();
    attr(g, "position", pos, 3);
    attr(g, "aSite", site, 3);
    attr(g, "aDir", dir, 3);
    attr(g, "aPhase", phase, 1);
    attr(g, "aSize", size, 1);
    points(g, new THREE.ShaderMaterial({ vertexShader: ERUPT_VERT, fragmentShader: DOT_FRAG, uniforms: erupt, ...glow }));
  }

  // far stars behind it all
  {
    const pos = [], col = [];
    for (let i = 0; i < (phone ? 2200 : 3500); i++) {
      const d = any(), l = 0.15 + rnd() ** 4 * 0.85;
      pos.push(d[0] * 90, d[1] * 90, d[2] * 90);
      col.push(l, l * (0.88 + rnd() * 0.12), l * (0.75 + rnd() * 0.3));
    }
    const g = new THREE.BufferGeometry();
    attr(g, "position", pos, 3);
    attr(g, "color", col, 3);
    points(g, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, ...glow }));
    group.userData.stars = group.children.at(-1);
  }

  const dummy = new THREE.Object3D(), way = new THREE.Vector3();
  return {
    group,
    great,
    // height: of the drawing surface; swarm: how much of the rubble is there; clear: none of it lies right round this place
    update(t, height, swarm, clear, R, eye) {
      T.value = t;
      H.value = height;
      bits.forEach((b, i) => {
        const a = b.a + (t * 0.05) / Math.pow(b.r, 1.5);
        dummy.position.set(Math.cos(a) * b.r, b.y, Math.sin(a) * b.r);
        dummy.rotation.set(t * 0.3 + b.spin, t * 0.2 + b.spin, 0);
        const s = b.size * swarm * THREE.MathUtils.smoothstep(dummy.position.distanceTo(clear), R * 1.8, R * 3.2) * THREE.MathUtils.smoothstep(dummy.position.distanceTo(eye), 0.3, 1.1); // (none looms up before the camera)
        dummy.scale.set(s * 1.5, s * 0.75, s);
        dummy.updateMatrix();
        rubble.setMatrixAt(i, dummy.matrix);
      });
      rubble.instanceMatrix.needsUpdate = true;
    },
    // the grains that planet i draws in: where it is (at), how large now (core), how strong the stream (on)
    gather(i, at, core, on) {
      const u = gathers[i];
      u.uAt.value.copy(at);
      u.uCore.value = core;
      u.uOn.value = on;
    },
    erupt(at, R, turn, on) {
      erupt.uAt.value.copy(at);
      erupt.uR.value = R;
      erupt.uRot.value = turn;
      erupt.uOn.value = on;
    },
    // a great blow: where it strikes (at), which way is out there, and how large the planet is
    place(g, t, at, out, R) {
      g.uniforms.uAt.value.copy(at);
      g.uniforms.uOut.value.copy(out);
      g.uniforms.uR.value = R;
      const left = g.when - t;
      g.body.visible = left > 0 && left < 3.0;
      if (!g.body.visible) return;
      way.copy(g.side).multiplyScalar(0.7).add(out).normalize();
      g.body.position.copy(at).addScaledVector(way, left * R * 1.5);
      g.body.scale.setScalar(R * 0.085);
      g.body.rotation.set(t * 0.6, t * 0.4, 0);
    },
    dispose: () => {
      rubble.dispose();
      trash.forEach((x) => x.dispose());
    },
  };
}
