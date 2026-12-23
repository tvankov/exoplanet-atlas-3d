// The last picture of the Big Bang film (bigbangfilm.js), laid out again for the start of the scene "Galaxien": the same blue gas, star clusters and
// stars with rays in the knots of the web, made with the same recipe and seen as the film's camera sees them at its end. From there gravity draws
// every knot into one of the two galaxies. The places of the knots and threads were read off the film as it runs on a phone.
import * as THREE from "three";
import { NEB_FRAG, GLINT_FRAG, cloudTexture } from "./bigbangfilm.js";

const HUBS = [[9.01,8.74,-10.11],[-10.5,5.3,-0.72],[-4.62,-20.04,-4.67],[4.35,1.37,-20.64],[-3.36,6.4,-7.42],[14.54,-6.17,-4.93],[-2.22,-6.74,13.84],[8.59,-7.41,0.88],[1.9,14.21,16.18],[-1.84,10.49,7.79],[-2.04,0.69,4.61],[11.17,-19.02,-6.74],[-1.48,4.86,-1.68],[0.92,-17.35,-5.58],[-3.3,-3.9,4.2]];
// the threads of the web between them (their knots by number, and the bend in between)
const THREADS = [
  [2, [-5.07,-6.31,2.41], 14], [5, [12.62,0.48,-2.47], 12], [10, [-1.52,-7.74,11.49], 6], [10, [3.65,4.68,0.94], 4], [14, [-0.65,2.51,-3.87], 12], [7, [6.66,-16.26,-6.73], 13],
  [9, [-7.13,3.04,6.32], 1], [7, [3.11,-6.92,-4.41], 14], [5, [8.98,-14.83,-6.51], 13], [4, [-3.37,0.35,-0.34], 10], [12, [0.13,1.9,-10.33], 0], [1, [-3.81,-2.05,-12.98], 3],
  [1, [-5.68,-8.26,-0.92], 13], [12, [2.78,-0.65,6.9], 14], [1, [4.08,1.65,-1.2], 5], [12, [1.79,9.83,11.67], 8], [10, [2.22,-9.61,1.87], 11], [11, [-3.88,-8.56,-5.95], 1],
  [5, [9.44,-8.11,-2.84], 7], [10, [3.58,4.41,10.44], 9], [8, [0.33,11.21,8.76], 0], [4, [-0.33,8.53,-1.36], 9], [14, [-3.09,1,-1.02], 1], [8, [4.67,-2.98,6.76], 7],
];

function mulberry32(a) {
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// every point falls towards its galaxy, the whole knot turning on the way and drawing together
const FALL = `
  attribute vec3 aCol, aLump; attribute float aSize, aSeed, aGal, aDelay;
  uniform float uT, uH, uMax, uIn;
  uniform vec3 uB, uAxis;
  varying vec3 vC; varying float vA, vSeed;
  vec3 around(vec3 v, float a) { return v * cos(a) + cross(uAxis, v) * sin(a) + uAxis * dot(uAxis, v) * (1.0 - cos(a)); }
  float m;
  float chance(float k) { return fract(sin(aSeed * 91.7 + k * 12.9898) * 43758.5453); } // (one number apart from the other)
  float place() {
    float g = smoothstep(2.6 + aDelay * 0.6, 10.0, uT);
    vec3 to = aGal > 0.5 ? uB : vec3(0.0);
    vec3 p = to + around(aLump - to, g * g * 2.6) * (1.0 - g) + around(position - aLump, g * 2.0) * mix(1.0, 0.45, g);
    // then every knot is drawn out into the arms of its galaxy (the same arms as those of the scene's stars)
    m = smoothstep(6.4 + chance(31.0) * 1.2, 10.0 + chance(31.0) * 0.6, uT);
    float r = 0.04 + mix(0.8, 0.42, aGal) * pow(chance(7.0), 0.9);
    float a = floor(chance(5.0) * 2.0) * 3.14159 - 2.6 * log(r + 0.03) + uT * 0.3 + (chance(11.0) - 0.5) * 1.1;
    vec3 arm = to + vec3(cos(a) * r, (chance(23.0) - 0.5) * 0.07 + cos(a) * r * mix(0.15, 0.7, aGal), sin(a) * r);
    p = mix(p, arm, m);
    vC = aCol; vSeed = aSeed;
    vA = uIn * (1.0 - smoothstep(9.0, 10.5, uT));
    gl_Position = vA > 0.004 ? projectionMatrix * modelViewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
    return aSize * uH * 0.5 * 1.732 / 38.33 * mix(1.0, 0.55, g); // (as large on the screen as in the film)
  }`;
const GAS_VERT = FALL + `void main() { float s = place(); vA *= mix(1.0, 0.3, m); gl_PointSize = min(uMax, s * mix(1.0, 0.6, m)); }`;
const GLINT_VERT = FALL + `void main() { float s = place(); gl_PointSize = clamp(s, 2.0, uMax); }`;

// home: the film's last view laid onto the scene's first view (right, up, forward, and how far off the scene's camera stands)
export function buildClouds({ phone, T, H, B, small, right, up, fwd, far }) {
  const rr = mulberry32(777001);
  const gauss = () => (rr() + rr() + rr() - 1.5) / 1.1;
  // the film's camera at its end
  const eye = new THREE.Vector3(Math.sin(1.155) * 37.87, 5.93, Math.cos(1.155) * 37.87);
  const away = eye.length();
  const cf = eye.clone().negate().normalize();
  const cr = new THREE.Vector3().crossVectors(cf, new THREE.Vector3(0, 1, 0)).normalize();
  const cu = new THREE.Vector3().crossVectors(cr, cf);
  const half = Math.tan(THREE.MathUtils.degToRad(20));
  const k = (far * half) / (away * Math.tan(THREE.MathUtils.degToRad(30)));
  const d = new THREE.Vector3();
  const home = (p) => {
    d.copy(p).sub(eye);
    return new THREE.Vector3()
      .addScaledVector(right, d.dot(cr) * k)
      .addScaledVector(up, d.dot(cu) * k - 0.14 * far * half) // (the scene looks a little above its middle)
      .addScaledVector(fwd, (d.dot(cf) - away) * k);
  };
  const bag = () => ({ position: [], aCol: [], aSize: [], aSeed: [], aLump: [], aGal: [], aDelay: [] });
  const puffs = bag(), dust = bag(), glints = bag();
  let knot = { at: new THREE.Vector3(), gal: 0, delay: 0 };
  const newKnot = (centre) => {
    const at = home(centre);
    knot = { at, gal: at.distanceTo(small) < at.length() ? 1 : 0, // (the knots near where the small galaxy gathers are its own)
       delay: Math.min(2.2, at.length() * 0.35) };
  };
  const put = (b, v, col, size) => {
    const p = home(v);
    b.position.push(p.x, p.y, p.z);
    b.aCol.push(...col);
    b.aSize.push(size);
    b.aSeed.push(rr());
    b.aLump.push(knot.at.x, knot.at.y, knot.at.z);
    b.aGal.push(knot.gal);
    b.aDelay.push(knot.delay);
  };
  const BLUE = [[0.05, 0.2, 0.62], [0.04, 0.36, 0.72], [0.12, 0.14, 0.5], [0.1, 0.5, 0.75]];
  const P = new THREE.Vector3();
  const count = phone ? 0.42 : 1;
  const n = (x) => Math.max(1, Math.round(x * count));
  // the same recipe as in the film, draw for draw (also the draws for when each thing is born, which is not needed here)
  const lump = (centre, radius, warm, nPuff, nStar, nGlint, bright = 1) => {
    newKnot(centre);
    for (let i = 0; i < nPuff; i++) {
      P.set(gauss(), gauss() * 0.8, gauss()).multiplyScalar(radius * 1.38).add(centre);
      const col = warm && rr() < 0.7 ? [0.42, 0.17, 0.16] : BLUE[Math.floor(rr() * BLUE.length)];
      const size = radius * (0.9 + rr() * 1.5);
      rr();
      put(puffs, P, col.map((x) => x * bright), size);
    }
    put(puffs, centre, (warm ? [0.4, 0.2, 0.18] : [0.14, 0.4, 0.66]).map((x) => x * bright), radius * 1.3);
    for (let i = 0; i < nStar; i++) {
      const tight = rr() < 0.55 ? 0.42 : 1;
      P.set(gauss(), gauss() * 0.8, gauss()).multiplyScalar(radius * tight).add(centre);
      const c = rr();
      const col = c < 0.1 ? [1, 0.82, 0.45] : warm && c < 0.45 ? [1, 0.62, 0.5] : c < 0.55 ? [0.55, 0.75, 1] : [0.92, 0.96, 1];
      const size = 0.035 + rr() * rr() * 0.14;
      rr();
      put(dust, P, col, size);
    }
    for (let i = 0; i < nGlint; i++) {
      P.set(gauss(), gauss() * 0.8, gauss()).multiplyScalar(radius * 0.5).add(centre);
      const col = rr() < 0.25 ? [1, 0.8, 0.45] : [0.65, 0.82, 1];
      const size = 0.45 + rr() * 0.75;
      rr();
      put(glints, P, col, size);
    }
  };
  const turned = (x, y, z) => new THREE.Vector3(x, y, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.82);
  lump(turned(0.2, -1.2, 0), 1.9, false, n(34), n(2200), n(18), 0.72);
  lump(turned(-0.9, 2.9, -0.5), 1.25, true, n(14), n(800), n(6), 0.85);
  lump(turned(2.6, 1.4, 0.4), 1.05, false, n(12), n(650), n(6), 0.8);
  for (let i = 0; i < n(34); i++) {
    const a = rr() * 6.2831;
    P.copy(turned(Math.cos(a) * (2.4 + rr() * 2.9) + 0.3, Math.sin(a) * (2.4 + rr() * 2.6) + 0.4, gauss() * 1.8));
    newKnot(P);
    const col = BLUE[Math.floor(rr() * BLUE.length)].map((x) => x * 0.5);
    const size = 1.8 + rr() * 2.6;
    rr();
    put(puffs, P, col, size);
  }
  const hubs = HUBS.map((h) => new THREE.Vector3(...h));
  hubs.forEach((h, i) => lump(h, 1.0 + rr() * 0.9, (rr(), i % 6 === 2), n(13), n(260), n(3), 1.2));
  const threads = THREADS.map(([a, mid, b]) => {
    const m = new THREE.Vector3(...mid);
    return new THREE.CatmullRomCurve3([hubs[a], hubs[a].clone().lerp(m, 0.5), m, m.clone().lerp(hubs[b], 0.5), hubs[b]]);
  });
  const Q = new THREE.Vector3();
  for (let i = 0; i < n(420); i++) {
    threads[Math.floor(rr() * threads.length)].getPoint(rr(), Q);
    P.set(gauss(), gauss(), gauss()).multiplyScalar(0.72).add(Q);
    newKnot(P);
    const col = BLUE[Math.floor(rr() * BLUE.length)].map((x) => x * 0.34);
    const size = 1.3 + rr() * 2.2;
    rr();
    put(puffs, P, col, size);
  }
  // the faint dots of the web itself
  for (let i = 0; i < (phone ? 1600 : 4000); i++) {
    threads[Math.floor(rr() * threads.length)].getPoint(rr(), Q);
    P.set(gauss(), gauss(), gauss()).multiplyScalar(0.45).add(Q);
    newKnot(P);
    put(dust, P, [0.16, 0.3, 0.6], 0.07);
  }

  const map = cloudTexture();
  const uAxis = { value: fwd.clone() };
  const group = new THREE.Group();
  const parts = [];
  const make = (b, vertexShader, fragmentShader, uMax) => {
    const geo = new THREE.BufferGeometry();
    for (const [name, data] of Object.entries(b)) geo.setAttribute(name, new THREE.Float32BufferAttribute(data, name === "position" || name === "aCol" || name === "aLump" ? 3 : 1));
    const mat = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { uT: T, uH: H, uIn: { value: 1 }, uMax: { value: uMax }, uB: B, uAxis, uMap: { value: map } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    group.add(points);
    parts.push(geo, mat);
  };
  make(puffs, GAS_VERT, NEB_FRAG, phone ? 250 : 500);
  make(dust, GLINT_VERT, GLINT_FRAG, phone ? 15 : 26);
  make(glints, GLINT_VERT, GLINT_FRAG, phone ? 66 : 120);
  // how far they have come out of the dark, and how much closer they are seen
  const show = (light, zoom) => {
    for (const points of group.children) {
      points.material.uniforms.uIn.value = light;
    }
    H.value *= zoom;
  };
  return { group, show, dispose: () => [...parts, map].forEach((x) => x.dispose()) };
}
