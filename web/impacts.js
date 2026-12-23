// the young inner system, where rocks meet all the time: a swarm of rubble, many small collisions with their sparks, and at the young Earth
// a few great ones - a body comes in, a fireball, rocks thrown out. Sizes and numbers are drawn freely, not to scale.
import * as THREE from "three";

// every small collision happens again after this many seconds, at its place further round
const AGAIN = 9;
const SPARK_VERT = `
  uniform float uT, uH;
  attribute vec3 aDir;
  attribute float aR, aA, aWhen, aY, aKind, aSize;
  varying vec3 vC;
  void main() {
    float on = step(aWhen, uT), since = mod(uT - aWhen, ${AGAIN.toFixed(1)});
    float a = aA + (uT - since) * 0.16 / pow(aR, 1.5) + since * 0.16 / pow(aR, 1.5);
    vec3 p = vec3(cos(a) * aR, aY, sin(a) * aR) + aDir * since * 0.09;
    float fade = aKind < 0.5 ? exp(-since * 6.0) * smoothstep(0.0, 0.05, since) : exp(-since * 2.6);
    float size = aKind < 0.5 ? aSize * (0.5 + since * 2.2) : aSize * 0.22;
    vec3 col = aKind < 0.5 ? mix(vec3(1.0, 0.95, 0.8), vec3(1.0, 0.45, 0.12), clamp(since * 4.0, 0.0, 1.0)) : vec3(1.0, 0.55, 0.2);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vC = col * fade * on * smoothstep(0.04, 0.25, -mv.z);
    gl_PointSize = fade * on > 0.01 ? clamp(size * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.2), 1.0, 90.0) : 0.0;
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
    vec3 p = uAt + way * aSpeed * uR * (1.0 - exp(-age * 1.3)) * 2.4 - uOut * uR * 0.18 * age * age;
    float fade = step(0.0, age) * (1.0 - smoothstep(1.2, 2.6, age));
    vec3 col = mix(vec3(1.0, 0.9, 0.6), vec3(0.85, 0.22, 0.04), clamp(age * 0.8, 0.0, 1.0));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vC = col * fade * 1.3;
    gl_PointSize = fade > 0.0 ? clamp(aSize * uR * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.2), 1.0, 14.0) : 0.0;
    gl_Position = projectionMatrix * mv;
  }`;
const DOT_FRAG = `precision highp float; varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * pow(max(0.0, 1.0 - d), 1.6), 1.0); }`;

export function makeImpacts(rnd, rockGeo, phone, big) {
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
    const events = phone ? 150 : 220;
    for (let i = 0; i < events; i++) {
      const R = 0.45 + rnd() * 1.35, A = rnd() * 6.2832, W = 11 + rnd() * AGAIN, Y = (rnd() - 0.5) * 0.09;
      const S = 0.025 + rnd() ** 3 * 0.09;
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
  const count = phone ? 520 : 800;
  const rubbleMat = keep(new THREE.MeshLambertMaterial({ color: 0x8c7566, emissive: 0x0c0603, vertexColors: true }));
  const rubble = new THREE.InstancedMesh(rockGeo, rubbleMat, count);
  rubble.frustumCulled = false;
  group.add(rubble);
  const bits = Array.from({ length: count }, () => ({ r: 0.4 + rnd() * 1.4, a: rnd() * 6.2832, y: (rnd() + rnd() - 1) * 0.07, size: 0.0025 + rnd() ** 5 * 0.012, spin: rnd() * 6 }));

  // the great ones at the Earth
  const bodyMat = keep(new THREE.MeshLambertMaterial({ color: 0x9a7d68, emissive: 0x3a1404, vertexColors: true }));
  const thrown = (() => {
    const dir = [], speed = [], size = [], pos = [];
    for (let i = 0; i < (phone ? 260 : 420); i++) {
      pos.push(0, 0, 0);
      dir.push(...any());
      speed.push(0.25 + rnd() ** 2 * 1.1);
      size.push(0.03 + rnd() ** 3 * 0.12);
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

  const dummy = new THREE.Object3D(), way = new THREE.Vector3();
  return {
    group,
    great,
    // height: of the drawing surface; swarm: how much of the rubble is there; clear: none of it lies right round this place
    update(t, height, swarm, clear, R) {
      T.value = t;
      H.value = height;
      bits.forEach((b, i) => {
        const a = b.a + (t * 0.16) / Math.pow(b.r, 1.5);
        dummy.position.set(Math.cos(a) * b.r, b.y, Math.sin(a) * b.r);
        dummy.rotation.set(t * 1.7 + b.spin, t * 1.1 + b.spin, 0);
        const s = b.size * swarm * THREE.MathUtils.smoothstep(dummy.position.distanceTo(clear), R * 1.8, R * 3.2);
        dummy.scale.set(s * 1.5, s * 0.75, s);
        dummy.updateMatrix();
        rubble.setMatrixAt(i, dummy.matrix);
      });
      rubble.instanceMatrix.needsUpdate = true;
    },
    // a great blow: where it strikes (at), which way is out there, and how large the planet is
    place(g, t, at, out, R) {
      g.uniforms.uAt.value.copy(at);
      g.uniforms.uOut.value.copy(out);
      g.uniforms.uR.value = R;
      const left = g.when - t;
      g.body.visible = left > 0 && left < 1.3;
      if (!g.body.visible) return;
      way.copy(g.side).multiplyScalar(0.7).add(out).normalize();
      g.body.position.copy(at).addScaledVector(way, left * R * 3.2);
      g.body.scale.setScalar(R * 0.24);
      g.body.rotation.set(t * 3, t * 2, 0);
    },
    dispose: () => {
      rubble.dispose();
      trash.forEach((x) => x.dispose());
    },
  };
}
