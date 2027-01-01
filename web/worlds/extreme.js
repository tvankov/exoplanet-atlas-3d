// The far ends of the possible: a star that collapses into a flash of gamma rays, a star on its dive round the black hole of the Milky Way,
// the brightest quasar, the last look back at the edge of a black hole, and the first stars of all.
import * as THREE from "three";
import { V, rand, noise, stars } from "./kit.js";
import { yard, orbitRoom } from "./iss.js";
import { load, livingEarth } from "./extras.js";
import { rays, sounds, flare, billows, ease, track, lens, tremble } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";

// Light near a black hole, reckoned step by step (Schwarzschild; the horizon lies at r = 1). The eye stands still at its place: near the
// horizon its view is squeezed together towards the outside, and that comes out of the reckoning by itself.
const HOLE = (steps) => `
  uniform sampler2D uSky; uniform float uPuff, uBare, uDisc, uCool, uIn, uOut, uSwirl, uSkyPower;
  float h31(vec3 p) { p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  // bend: how far the light was turned. Where it is bent hard, the photograph of the sky would be drawn out into stripes: there it
  // turns soft, and only single points stay
  vec3 heaven(vec3 d, float bend) {
    float wide = max(length(dFdx(d)), length(dFdy(d))), hard = smoothstep(0.06, 0.6, bend);
    float level = clamp(max(log2(max(wide * float(textureSize(uSky, 0).x) / 6.28318, 1.0)), hard * 6.5), 0.0, 7.0);
    vec3 col = pow(textureLod(uSky, vec2(atan(d.z, d.x) / 6.28318 + 0.5, 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.14159), level).rgb, vec3(2.2)) * 0.9 * mix(1.0, 0.6, hard);
    for (int k = 0; k < 2; k++) {
      float n = k == 0 ? 34.0 : 78.0; vec3 q = d * n, i = floor(q); float own = h31(i + float(k) * 41.0);
      if (own > 0.92) { vec3 at = normalize((i + 0.3 + 0.4 * vec3(h31(i + 3.0), h31(i + 7.0), h31(i + 13.0)))); float off = length(d - at) * n, tiny = 1.0 + pow(wide * n * 9.0, 2.0); col += mix(vec3(1.0, 0.8, 0.6), vec3(0.7, 0.83, 1.0), h31(i + 21.0)) * exp(-off * off * (k == 0 ? 160.0 : 60.0) / tiny) / tiny * (0.16 + 5.0 * pow(h31(i + 29.0), 7.0)); }
    }
    return col * uSkyPower;
  }
  vec2 gaze = vec2(0.0); // where the eye looks, seen from the hole
  float warped = 0.0; // how hard the light now looked along has already been bent
  // the disc of hot gas in the plane y = 0
  // glowing clouds that stream round the hole: they are laid anew before the faster inner lanes could draw them out into threads
  float puffs(float r, float a, float l, float close) {
    float sum = 0.0;
    for (int i = 0; i < 2; i++) {
      float f = fract(uTime * 0.05 + float(i) * 0.5), turn = a - uTime * 0.1 - (f - 0.5) * 5.0 * pow(uIn / r, 1.5) + (uOut > 100.0 ? l * 2.0 : 0.0);
      vec3 q = vec3(cos(turn) * 3.6, sin(turn) * 3.6, l * 4.6 + float(i) * 17.0); q += (vec3(noise(q * 1.3), noise(q * 1.3 + 7.0), noise(q * 1.3 + 19.0)) - 0.5) * 1.5;
      float big = film5(q), small = film5(q * 3.1 + big * 2.0), tiny = close > 0.0 ? mix(0.48, film5(q * 9.0 + small * 2.0), close) : 0.48;
      sum += (1.0 - abs(f * 2.0 - 1.0)) * (big * 0.55 + small * 0.3 + tiny * 0.15);
    }
    return 0.52 + (sum - 0.48) * 1.9;
  }
  vec4 plate(vec3 p, vec3 way) {
    float r = length(p.xz); if (r < uIn || r > uOut) return vec4(0.0);
    float a = atan(p.z, p.x), sum = 0.0, l = log(r);
    if (uPuff > 0.5) sum = puffs(r, a, l, 1.0 - smoothstep(1.5, 8.0, distance(p, uEye) * (uOut > 100.0 ? 9.0 / r : 1.0))); else for (int i = 0; i < 2; i++) { float f = fract(uTime * 0.045 + float(i) * 0.5), turn = a - (f - 0.5 + float(i) * 7.0) * uSwirl * pow(uIn / r, 1.1) + l * 2.2; sum += (1.0 - abs(f * 2.0 - 1.0)) * (film5(vec3(cos(turn) * 3.4, sin(turn) * 3.4, l * 9.0 + float(i) * 5.0)) * 0.6 + 0.4 * mix(0.48, film5(vec3(cos(turn) * 9.0, sin(turn) * 9.0, l * 32.0)), (uOut > 100.0 ? 1.0 : 1.0 - smoothstep(2.0, 9.0, distance(p, uEye))))); }
    float near = 1.0 - smoothstep(1.0, 7.0, distance(p, uEye)); if (near > 0.0 && uOut < 100.0 && uPuff < 0.5) { float tight = a + l * 2.2 - uTime * 0.5 * pow(uIn / r, 1.1); sum += near * ((film5(vec3(cos(tight) * 26.0, sin(tight) * 26.0, l * 34.0)) - 0.48) * 0.55 + (pow(ridge(vec3(cos(tight) * 11.0, sin(tight) * 11.0, l * 24.0)), 5.0) - 0.25) * 0.1); }
    float calm = 0.55; if (warped > 0.0 && uOut > 100.0) { vec3 q = vec3(gaze * vec2(6.0, 9.0) + vec2(uTime * 0.05, 0.0), uTime * 0.07); float big = film5(q); calm = 0.56 + (mix(big, film5(q * 2.6 + big * 2.5), 0.4) - 0.48) * 0.7; }
    sum = mix(sum, calm, warped); // (in the bent pictures of the disc its fine pattern is squeezed into grain: there it is smooth gas)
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
    vec3 v = out_ * up + (way - out_ * up) / slow, p = eye, h = cross(p, v), ahead = normalize(v); float h2 = dot(h, h); vec3 beside = normalize(vec3(out_.z, 0.0, -out_.x)); gaze = vec2(dot(way, beside), dot(way, cross(out_, beside)));
    vec3 col = vec3(0.0); float clear = 1.0; bool lost = false;
    for (int i = 0; i < ${steps}; i++) {
      float q = length(p); if (q < 1.0) { lost = true; break; }
      if (q > max(60.0, r * 1.02) && dot(p, v) > 0.0 && q > uOut) break;
      float dt = q * mix(0.05, 0.14, smoothstep(1.2, 6.0, q)) / max(length(v), 0.3); if (i == 0) dt *= 0.4 + 0.6 * dither;
      vec3 a = -1.5 * h2 * p / pow(q, 5.0); vec3 half_ = v + a * dt * 0.5, next = p + half_ * dt; float s = length(next); v = half_ - 0.75 * h2 * next / pow(s, 5.0) * dt;
      if (uDisc > 0.0 && p.y * next.y < 0.0) { float turned = 1.0 - dot(normalize(v), ahead); warped = (uOut > 100.0 ? smoothstep(0.004, 0.07, turned) : smoothstep(0.08, 0.55, turned)) * 0.92; if (uOut < 100.0) warped = max(warped, (1.0 - smoothstep(0.05, 0.32, abs(normalize(v).y))) * 0.95); else warped = max(warped, (1.0 - smoothstep(mix(0.3, 0.08, smoothstep(60.0, 350.0, r)), mix(0.62, 0.28, smoothstep(60.0, 350.0, r)), abs(normalize(v).y))) * smoothstep(0.1, -0.35, dot(normalize(next), out_)) * 0.95); /* (the far side of a wide disc, seen flat: its clouds would be squeezed into lines) */ vec4 d = plate(mix(p, next, p.y / (p.y - next.y)), normalize(v)); col += d.rgb * clear; clear *= 1.0 - d.a; if (clear < 0.02) break; }
      p = next;
    }
    if (uBare < 0.5 && !lost && clear > 0.02) col += heaven(normalize(v), 1.0 - dot(normalize(v), ahead)) * clear * min(1.0 / slow, 5.0) * mix(vec3(1.0), vec3(0.8, 0.95, 1.3), smoothstep(1.3, 3.0, 1.0 / slow));
    // (bare: the sky is not reckoned here but stands behind as real stars; only the hole and its disc cover them)
    return vec4(col, uBare > 0.5 && !lost ? clear : 0.0);
  }`;
const holeSet = (o = {}) => ({ uSky: { value: load("milkyway.jpg", false) }, uDisc: { value: o.disc ?? 1 }, uCool: { value: o.cool ?? 0.8 }, uIn: { value: o.inner ?? 3 }, uOut: { value: o.outer ?? 11 }, uSwirl: { value: o.swirl ?? 9 }, uSkyPower: { value: o.sky ?? 1 }, uBare: { value: o.bare ? 1 : 0 }, uPuff: { value: o.puff ? 1 : 0 } });
const veil = (colour = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: colour, transparent: true, depthTest: false })); m.renderOrder = 99; return m; };
const hang = (m, cam, alpha) => { m.visible = alpha > 0.004, m.material.opacity = Math.min(1, alpha), m.quaternion.copy(cam.quaternion), m.position.set(0, 0, -0.4).applyQuaternion(cam.quaternion).add(cam.position); };

// a small name tag that stands over a thing, always the same size in the picture
function tag(scene, words) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), font = "600 44px system-ui, sans-serif";
  g.font = font, c.width = Math.ceil(g.measureText(words).width) + 44, c.height = 76;
  g.fillStyle = "rgba(8,10,18,0.72)", g.beginPath(), g.roundRect(0, 0, c.width, c.height, 18), g.fill();
  g.font = font, g.fillStyle = "#eaf2ff", g.textAlign = "center", g.textBaseline = "middle", g.fillText(words, c.width / 2, c.height / 2 + 2);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const it = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false, fog: false }));
  it.scale.set((c.width / c.height) * 0.036, 0.036, 1), it.center.set(0.5, -1.3), it.renderOrder = 5, scene.add(it);
  return it;
}

// Stars that stay sharp points even next to a black hole: not a picture of the sky is bent, but every star is moved to where its
// light would reach the eye from (worked out with the same steps as the hole itself, for an eye that stands still)
function bentStars(scene, renderer, count, steps) {
  const random = rand(56), dir = [], tone = [], second = [], wide = [], pole = V(0.35, 0.9, 0.25).normalize(), one = V(1, 0, 0).cross(pole).normalize(), two = pole.clone().cross(one);
  for (let i = 0; i < count; i++) {
    const v = V(0, 0, 0), band = random() < 0.42;
    if (band) { const a = random() * 6.2832, off = (random() - 0.5) * (random() - 0.5) * 0.9; v.copy(one).multiplyScalar(Math.cos(a)).addScaledVector(two, Math.sin(a)).addScaledVector(pole, off).normalize(); }
    else v.set(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize();
    const b = (band ? 0.2 : 0.3) + random() ** 7 * 1.4, kind = random(), c = kind < 0.2 ? [1.2, 0.84, 0.46] : kind < 0.33 ? [1.25, 0.58, 0.34] : kind < 0.6 ? [0.56, 0.78, 1.35] : [1, 0.97, 0.94];
    for (const twin of [0, 1]) dir.push(v.x, v.y, v.z), tone.push(b * c[0], b * c[1], b * c[2]), second.push(twin), wide.push(0);
  }
  // the shimmer of the Milky Way: large faint tufts along the same band
  for (let i = 0; i < count / 24; i++) {
    const a = random() * 6.2832, off = (random() - 0.5) * (random() - 0.5) * 0.7, v = one.clone().multiplyScalar(Math.cos(a)).addScaledVector(two, Math.sin(a)).addScaledVector(pole, off).normalize(), heart = 0.35 + 0.65 * Math.max(0, Math.cos(a - 1)) ** 2, b = heart * (0.012 + random() * 0.02), warm = random();
    dir.push(v.x, v.y, v.z), tone.push(b * (0.75 + warm * 0.55), b * (0.68 + warm * 0.14), b * (1.25 - warm * 0.65)), second.push(0), wide.push(50 + random() * 90);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(dir, 3)), g.setAttribute("tone", new THREE.Float32BufferAttribute(tone, 3)), g.setAttribute("twin", new THREE.Float32BufferAttribute(second, 1)), g.setAttribute("wide", new THREE.Float32BufferAttribute(wide, 1));
  const u = { uPsi: { value: new Float32Array(64) }, uDot: { value: 1 }, uBoost: { value: 1 }, uThin: { value: 1 }, uEdge: { value: 1 }, uTwin: { value: 1 } };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 tone; attribute float twin, wide; uniform float uPsi[64], uDot, uBoost, uThin, uEdge, uTwin; varying vec3 vTone; varying float vWide;
      void main() {
        vec3 e = normalize(cameraPosition); float c = clamp(dot(position, e), -0.99999, 0.99999); vec3 side = normalize(position - e * c);
        float turn = acos(c); if (twin > 0.5) turn = 6.2831853 - turn, side = -side;
        float f = turn / 6.2831853 * 63.0; int i = int(min(f, 62.0)); float psi = mix(uPsi[i], uPsi[i + 1], clamp(f - float(i), 0.0, 1.0));
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (e * cos(psi) + side * sin(psi)) * 400.0, 1.0);
        float b = max(tone.r, tone.b); gl_PointSize = uDot * (1.6 + min(b, 1.6) * 2.2) * (twin > 0.5 ? 0.8 : 1.0);
        vTone = tone * mix(vec3(1.0), vec3(0.75, 0.95, 1.4), clamp((uBoost - 1.0) * 0.5, 0.0, 1.0)) * min(uBoost, 2.2) * uThin * (twin > 0.5 ? 0.45 * uTwin : 1.0);
        vWide = wide; if (wide > 0.0) { gl_PointSize = uDot * max(2.0, wide * uEdge); vTone *= 1.0 - smoothstep(2.0, 2.9, turn); }
      }`,
    fragmentShader: "varying vec3 vTone; varying float vWide; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vTone * (vWide > 0.0 ? pow(max(0.0, 1.0 - d * d), 2.0) : 1.0 - smoothstep(0.35, 1.0, d)), 1.0);\n#include <colorspace_fragment>\n}",
  }));
  points.frustumCulled = false, points.renderOrder = -7, scene.add(points);
  // for an eye at r: by how much the light of a ray seen at the angle psi (from straight out) has turned before it left
  const turnOf = (r, slow, psi) => {
    let px = r, py = 0, vx = Math.cos(psi), vy = Math.sin(psi) / slow, turn = Math.atan2(vy, vx);
    const h2 = (px * vy - py * vx) ** 2;
    for (let i = 0; i < steps; i++) {
      const q = Math.hypot(px, py); if (q < 1) return 99;
      if (q > Math.max(60, r * 1.02) && px * vx + py * vy > 0) break;
      const dt = (q * (0.05 + 0.09 * smooth(q))) / Math.max(Math.hypot(vx, vy), 0.3), a = (-1.5 * h2) / q ** 5, hx = vx + a * px * dt * 0.5, hy = vy + a * py * dt * 0.5, nx = px + hx * dt, ny = py + hy * dt, s = Math.hypot(nx, ny), b = (-0.75 * h2 * dt) / s ** 5, ux = hx + b * nx, uy = hy + b * ny;
      turn += Math.atan2(vx * uy - vy * ux, vx * ux + vy * uy), px = nx, py = ny, vx = ux, vy = uy;
    }
    return turn;
  };
  const smooth = (q) => { const k = Math.min(1, Math.max(0, (q - 1.2) / 4.8)); return k * k * (3 - 2 * k); };
  let at = 0;
  return {
    u,
    draw(cam) {
      const r = Math.max(1.000012, cam.position.length());
      u.uDot.value = renderer.getPixelRatio();
      if (Math.abs(r - at) < (r - 1) * 0.004) return;
      at = r;
      const slow = Math.sqrt(1 - 1 / r), lean = Math.asin(Math.min(1, (2.598 * slow) / r)), edge = r < 1.5 ? lean : Math.PI - lean, psi = [], turn = [];
      for (let i = 0; i < 72; i++) {
        const p = edge * (1 - (1 - i / 72) ** 3), t = turnOf(r, slow, p);
        if (t === 99) break;
        psi.push(p), turn.push(Math.max(t, turn[i - 1] ?? 0));
      }
      for (let j = 0, i = 1; j < 64; j++) {
        const want = (j / 63) * 6.2832;
        while (i < turn.length - 1 && turn[i] < want) i++;
        const k = Math.min(1, Math.max(0, (want - turn[i - 1]) / Math.max(1e-6, turn[i] - turn[i - 1])));
        u.uPsi.value[j] = psi[i - 1] + (psi[i] - psi[i - 1]) * k;
      }
      u.uBoost.value = Math.min(3, 1 / slow), u.uEdge.value = Math.min(1, edge / 2.2), u.uTwin.value = Math.min(1, Math.max(0, (130 - r) / 70));
      u.uThin.value = Math.min(1, 0.16 + (edge / Math.PI) ** 2 * 1.3) * Math.min(1, edge / 0.26) ** 1.9; // (the whole sky crowded into a small circle would be one white blot)
    },
  };
}

// glowing sparks in the gas, soft round points one flies through; big: how much larger the place is
function sparksIn(scene, renderer, count, big = 1) {
  const dice = rand(57), own = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) own.set([dice() * 6.2832, 2.6 + dice() * 9.5, (dice() - 0.5) * (0.4 + dice() * 5), dice()], i * 4);
  const drift = new THREE.BufferGeometry();
  drift.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3)), drift.setAttribute("own", new THREE.BufferAttribute(own, 4));
  const embers = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPower: { value: 0 }, uDot: { value: renderer.getPixelRatio() }, uBig: { value: big } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 own; uniform float uTime, uPower, uDot, uBig; varying vec3 vTone;
      void main() {
        float r = own.y, a = own.x - uTime * 1.5 / pow(r, 1.5), h = own.z + sin(uTime * 0.7 + own.w * 40.0) * 0.15; vec3 p = vec3(cos(a) * r, h, sin(a) * r); p *= uBig; float far = distance(p, cameraPosition) / uBig;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); gl_PointSize = uDot * clamp((6.0 + own.w * 14.0) / far, 1.5, 26.0);
        vTone = mix(vec3(1.3, 0.42, 0.1), vec3(1.4, 0.95, 0.55), own.w) * uPower * (0.55 + 0.45 * sin(uTime * (2.0 + own.w * 5.0) + own.w * 60.0)) * smoothstep(0.25, 1.1, far) * (1.0 - smoothstep(4.0, 9.0, far));
      }`,
    fragmentShader: "varying vec3 vTone; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vTone * pow(max(0.0, 1.0 - d), 1.6), 1.0);\n#include <colorspace_fragment>\n}",
  }), sparks = new THREE.Points(drift, embers);
  sparks.frustumCulled = false, sparks.renderOrder = 2, scene.add(sparks);
  return sparks;
}

// the wind a bright disc blows out, above and below: nested soft shells of glowing gas that opens like a flower
function windOf(scene, phone) {
  const u = { uNoise: { value: filmNoise() }, uTime: { value: 0 }, uPower: { value: 0 } }, all = new THREE.Group();
  for (const side of [1, -1]) for (let k = 0; k < (phone ? 3 : 5); k++) {
    const line = Array.from({ length: 25 }, (_, i) => { const s = i / 24; return new THREE.Vector2(26 + k * 24 + s ** 1.35 * (150 + k * 75), side * s ** 0.9 * (430 - k * 45)); });
    const mesh = new THREE.Mesh(new THREE.LatheGeometry(line, 72), new THREE.ShaderMaterial({
      uniforms: { ...u, uOwn: { value: k * 7.3 + side } }, side: THREE.DoubleSide, transparent: side > 0, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec3 vP, vN; varying float vS; void main() { vP = position; vN = normal; vS = uv.y; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float uTime, uPower, uOwn; varying vec3 vP, vN; varying float vS; ${FILM}
        void main() {
          vec3 way = vP - cameraPosition; float far = length(way), facing = abs(dot(normalize(vN), way / far)), sum = 0.0; vec3 go = normalize(vec3(vP.x, vP.y * 1.6, vP.z));
          for (int i = 0; i < 2; i++) { float f = fract(uTime * 0.11 + float(i) * 0.5); vec3 q = vP / 95.0 - go * (f - 0.5) * 2.2 + uOwn + float(i) * 11.0; float big = film5(q); sum += (1.0 - abs(f * 2.0 - 1.0)) * (big * 0.65 + film5(q * 2.7 + big * 1.6) * 0.35); }
          float gas = smoothstep(0.46, 0.8, sum) * smoothstep(0.0, 0.1, vS) * pow(clamp(1.0 - vS, 0.0001, 1.0), 1.4) * smoothstep(0.04, 0.55, facing) * smoothstep(25.0, 170.0, far);
          gl_FragColor = vec4(mix(vec3(1.1, 0.62, 0.34), vec3(1.0, 0.3, 0.1), smoothstep(0.0, 0.5, vS)) * gas * uPower, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    mesh.frustumCulled = false, mesh.renderOrder = side > 0 ? 1 : -6, all.add(mesh);
  }
  all.uniforms = u, all.visible = false, scene.add(all);
  return all;
}

// Real galaxies, cut out of pictures by the Hubble telescope (src/build_galaxy_textures.py): 0 to 6 spirals, 7 and 8 from the side,
// 9 to 11 in collision, 12 old and round
const someKind = (random) => { const k = random(), n = random(); return k < 0.76 ? 1 + Math.floor(n * 6) : k < 0.83 ? 12 : k < 0.94 ? 7 + Math.floor(n * 2) : 9 + Math.floor(n * 3); }; // (never 0: that one we fly over ourselves)
const photo = (name, done) => { const map = new THREE.TextureLoader().load(new URL(`../textures/${name}.jpg`, import.meta.url).href, done); map.colorSpace = THREE.SRGBColorSpace, map.anisotropy = 4; return map; };

// Many of them, always turned to the eye (so none ever shows as a flat card). Either in space: [x, y, z, size, seed, kind],
// or, given the stars of bentStars, on the sky at infinity, each moved to where its light would come from past the hole
function deepField(scene, list, map, { order = 5, heavens = null } = {}) {
  const u = { uMap: { value: map }, uPower: { value: 1 }, uPsi: heavens?.u.uPsi ?? { value: new Float32Array(64) } }, plate = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry();
  g.index = plate.index, g.setAttribute("position", plate.attributes.position), g.instanceCount = list.length;
  g.setAttribute("aAt", new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((o) => o.slice(0, 4))), 4)), g.setAttribute("aOwn", new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((o) => o.slice(4, 6))), 2));
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, defines: heavens ? { SKY: 1 } : {}, transparent: !heavens, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aAt; attribute vec2 aOwn; uniform float uPsi[64]; varying vec2 vC; varying float vCell; varying vec3 vTint;
      void main() {
        float w = aOwn.x * 91.7; mat2 roll = mat2(cos(w), sin(w), -sin(w), cos(w)); vec4 v; float old, seen = 1.0;
        #ifdef SKY
          vec3 e = normalize(cameraPosition), d = normalize(aAt.xyz); float c = clamp(dot(d, e), -0.99999, 0.99999), turn = acos(c), f = turn / 6.2831853 * 63.0; vec3 side = normalize(d - e * c); int i = int(min(f, 62.0));
          float psi = mix(uPsi[i], uPsi[i + 1], clamp(f - float(i), 0.0, 1.0)); v = viewMatrix * vec4((e * cos(psi) + side * sin(psi)) * 400.0, 0.0); v.w = 1.0;
          seen = 1.0 - smoothstep(0.3, 0.8, turn - psi); v.xy += roll * position.xy * aAt.w * 400.0; old = smoothstep(0.05, 0.008, aAt.w);
        #else
          v = modelViewMatrix * vec4(aAt.xyz, 1.0); float far = -v.z; seen = smoothstep(0.15, 1.6, far / aAt.w); v.xy += roll * position.xy * aAt.w; old = smoothstep(900.0, 6000.0, far);
        #endif
        // the further away, the redder and fainter: its light has travelled longer
        vC = position.xy * vec2(fract(aOwn.x * 71.3) < 0.5 ? -1.0 : 1.0, 1.0), vCell = aOwn.y, vTint = mix(vec3(1.0), vec3(0.85, 0.44, 0.28), old * 0.85) * seen * (0.8 + 0.7 * fract(aOwn.x * 43.1)); gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uPower; varying vec2 vC; varying float vCell; varying vec3 vTint;
      void main() {
        vec2 at = (vec2(mod(vCell, 4.0), floor(vCell / 4.0)) + 0.5 + vec2(vC.x, -vC.y) * 0.488) / 4.0; vec3 c = texture2D(uMap, vec2(at.x, 1.0 - at.y)).rgb; gl_FragColor = vec4(c * (0.35 + 0.65 * smoothstep(0.0, 0.5, c.g)) * vTint * uPower * (vCell > 11.5 ? vec3(0.62, 0.38, 0.2) : vCell > 6.5 && vCell < 8.5 ? vec3(0.6, 0.45, 0.3) : vec3(0.72)), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false, mesh.renderOrder = order, scene.add(mesh);
  return { mesh, u };
}

// One galaxy in real depth, built up out of its photograph: the picture itself, over and under it glowing gas, thousands of single
// stars where the picture is bright, and clouds of dark dust where it is dark. It is one unit in half-width: scale the group.
function deepGalaxy(name, count, { heart = 0.16, power = 0.62 } = {}) {
  const all = new THREE.Group(), u = { uMap: { value: null }, uPower: { value: 1 }, uHigh: { value: 1 }, uDot: { value: 1 } }, size = new THREE.Vector2(), dice = rand(count + name.length), bell = () => (dice() + dice() + dice() + dice() - 2) * 0.9;
  const look = { uniforms: u, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending };
  const add = (mesh, order) => (mesh.frustumCulled = false, mesh.renderOrder = order, all.add(mesh), mesh);
  add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...look,
    vertexShader: "varying vec2 vC; varying float vFar; void main() { vC = uv; vec4 v = modelViewMatrix * vec4(position, 1.0); vFar = length(v.xyz) / length(modelMatrix[0].xyz); gl_Position = projectionMatrix * v; }",
    fragmentShader: `uniform sampler2D uMap; uniform float uPower; varying vec2 vC; varying float vFar; void main() { gl_FragColor = vec4(texture2D(uMap, vC).rgb * ${power.toFixed(2)} * mix(0.4, 1.0, smoothstep(0.0, 0.45, length(vC * 2.0 - 1.0))) * uPower * smoothstep(0.05, 0.5, vFar), 1.0);\n#include <colorspace_fragment>\n}` })), 5).onBeforeRender = (renderer) => { u.uHigh.value = renderer.getDrawingBufferSize(size).y, u.uDot.value = renderer.getPixelRatio(); };
  // kind of points: soft clouds of a true size, or stars that stay small points
  const cloud = (at, tone, order, dark, star) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)), g.setAttribute("tone", new THREE.Float32BufferAttribute(tone, 4));
    add(new THREE.Points(g, new THREE.ShaderMaterial({ ...look, blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending,
      vertexShader: `attribute vec4 tone; uniform float uPower, uHigh, uDot; varying vec4 vT;
        void main() { vec4 v = modelViewMatrix * vec4(position, 1.0); float far = length(v.xyz) / length(modelMatrix[0].xyz), wide = tone.w * projectionMatrix[1][1] * uHigh / far; gl_Position = projectionMatrix * v;
          ${star ? "gl_PointSize = uDot * clamp(tone.w / far, 1.0, 4.5); vT = vec4(tone.rgb * uPower * min(1.0, 2.6 / far) * smoothstep(0.04, 0.3, far), 1.0);" : `gl_PointSize = clamp(wide, 1.0, 220.0); float seen = min(uPower, 1.0) * smoothstep(0.1, 0.6, far); vT = ${dark ? "vec4(tone.rgb, 0.34 * seen)" : "vec4(tone.rgb * seen, 1.0)"};`} }`,
      fragmentShader: `varying vec4 vT; void main() { float d = length(gl_PointCoord - 0.5) * 2.0, a = ${star ? "1.0 - smoothstep(0.3, 1.0, d)" : "pow(max(0.0, 1.0 - d * d), 2.0)"}; gl_FragColor = ${dark ? "vec4(vT.rgb, vT.a * a)" : "vec4(vT.rgb * a, 1.0)"};\n#include <colorspace_fragment>\n}` })), order);
  };
  u.uMap.value = photo(name, ({ image }) => {
    const n = 384, read = (k) => { const c = document.createElement("canvas"); c.width = c.height = k; const p = c.getContext("2d", { willReadFrequently: true }); p.imageSmoothingQuality = "high", p.drawImage(image, 0, 0, k, k); return p.getImageData(0, 0, k, k).data; };
    const fine = read(n), soft = read(24), line = (v) => (v / 255) ** 2.2, sum = new Float32Array(n * n + 1), dust = [];
    const blur = (x, y, c) => { const fx = Math.min(22.99, Math.max(0, (x / n) * 24 - 0.5)), fy = Math.min(22.99, Math.max(0, (y / n) * 24 - 0.5)), i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j, q = (k, l) => soft[(l * 24 + k) * 4 + c]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
    for (let i = 0; i < n * n; i++) { const o = i * 4, b = (fine[o] + fine[o + 1] + fine[o + 2]) / 765, around = blur(i % n, Math.floor(i / n), 1) / 255; sum[i + 1] = sum[i] + (b > 0.05 ? b ** 1.5 : 0); if (around > 0.16 && fine[o + 1] / 255 < around * 0.8) dust.push(i); }
    const pick = () => { const want = dice() * sum[n * n]; let a = 0, b = n * n; while (a < b) { const m = (a + b) >> 1; sum[m + 1] < want ? (a = m + 1) : (b = m); } return Math.min(a, n * n - 1); };
    const spot = (i) => [(((i % n) + dice()) / n) * 2 - 1, 1 - ((Math.floor(i / n) + dice()) / n) * 2], thick = (x, y) => 0.014 + heart * 0.62 * Math.exp(-(x * x + y * y) / (heart * heart));
    const gasAt = [], gas = [], starAt = [], star = [], darkAt = [], dark = [];
    for (let k = 0; k < count / 30; k++) {
      const i = pick(), [x, y] = spot(i), px = i % n, py = Math.floor(i / n), o = i * 4, pink = fine[o] > fine[o + 1] * 1.35 && fine[o] > 120, b = pink ? 0.1 : 0.02;
      gasAt.push(x, y, bell() * thick(x, y) * 1.4), gas.push(...(pink ? [0, 1, 2].map((c) => line(fine[o + c]) * b) : [0, 1, 2].map((c) => line(blur(px, py, c)) * b)), pink ? 0.012 + dice() * 0.014 : 0.03 + dice() * 0.05);
    }
    for (let k = 0; k < count; k++) {
      const i = pick(), [x, y] = spot(i), o = i * 4, b = 0.1 + dice() ** 9 * 1.9, near = Math.exp(-(x * x + y * y) / (heart * heart));
      starAt.push(x, y, bell() * thick(x, y)), star.push(...[0, 1, 2].map((c) => (line(fine[o + c]) * 0.8 + 0.1) * b * (1 - 0.75 * near)), 1 + b * 2.2);
    }
    for (let k = 0; k < count / 24 && dust.length; k++) { const i = dust[Math.floor(dice() * dust.length)], [x, y] = spot(i); darkAt.push(x, y, (dice() - 0.35) * 0.035), dark.push(0.03, 0.016, 0.01, 0.008 + dice() ** 2 * 0.022); }
    cloud(gasAt, gas, 5.1), cloud(darkAt, dark, 5.2, true), cloud(starAt, star, 5.3, false, true);
  });
  return { all, u };
}

// a smooth way through several marks that never halts at one of them
function glide(t, marks) {
  const n = marks.length - 1; if (t <= marks[0][0]) return marks[0][1]; if (t >= marks[n][0]) return marks[n][1];
  const i = marks.findIndex((m) => m[0] > t) - 1, slope = (k) => (k <= 0 || k >= n ? 0 : (marks[k + 1][1] - marks[k - 1][1]) / (marks[k + 1][0] - marks[k - 1][0]));
  const [t0, a] = marks[i], [t1, b] = marks[i + 1], h = t1 - t0, u = (t - t0) / h, v = u * u * (3 - 2 * u);
  return a + (b - a) * v + slope(i) * h * u * (1 - u) ** 2 - slope(i + 1) * h * u * u * (1 - u);
}

// ---- to the edge of a black hole
export const plunge = {
  id: "plunge", watch: true, brisk: 2.2, runsOn: true, period: 62, exposure: 1,
  shots: [{ t: 2, len: 9 }, { t: 14, len: 9 }, { t: 26, len: 8 }, { t: 40, len: 11 }],
  text: {
    de: { title: "Der letzte Blick zurück", story: [[0, "Ein Loch im Himmel", "Vor dir liegt ein Schwarzes Loch, Millionen Mal so schwer wie die Sonne. So nah war noch nie ein Mensch."], [13, "Der Feuerring", "Das Loch biegt das Licht. Darum siehst du den Gasring dahinter oben und unten zugleich."], [25, "Wir fallen", "Jetzt fallen wir hinein. Dreh dich um: Von allen Seiten steigt die Schwärze herauf."], [38, "Die Welt schrumpft", "Alle Sterne rücken in einem Kreis über dir zusammen. Er wird immer kleiner."], [49, "Im Loch", "Wir sind über die Grenze gefallen. Von hier kommt nichts mehr zurück, nicht einmal Licht. Was jetzt kommt, weiß niemand."]] },
    en: { title: "The last look back", story: [[0, "A hole in the sky", "Ahead of you lies a black hole, millions of times as heavy as the Sun. No human has ever been this close."], [13, "The ring of fire", "The hole bends light. So you see the ring of gas behind it above and below at once."], [25, "We fall", "Now we fall in. Turn around: the blackness rises from all sides."], [38, "The world shrinks", "All the stars crowd into one circle above you. It gets smaller and smaller."], [49, "Inside the hole", "We have fallen across the edge. Nothing comes back from here, not even light. What comes now, nobody knows."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx, noiseOf = sounds(quiet), hole = rays(renderer, scene, HOLE(phone ? 120 : 170), holeSet({ disc: 0.75, outer: 12, bare: true, puff: true }), { scale: phone ? 0.6 : 0.75 });
    const heavens = bentStars(scene, renderer, phone ? 13000 : 24000, phone ? 120 : 170);
    const de = ctx.lang !== "en", nameHole = tag(scene, de ? "Schwarzes Loch" : "Black hole"), nameSky = tag(scene, de ? "Alle Sterne" : "All the stars");
    const spark = flare(1, 0xdce8ff, 5), dark = veil();
    spark.renderOrder = 100, spark.material.depthTest = false, spark.visible = false, dark.visible = false, scene.add(spark, dark);
    const sparks = sparksIn(scene, renderer, phone ? 500 : 1000), embers = sparks.material;
    return {
      bloom: [0.4, 0.55, 0.85],
      watch(now, cam) {
        // the picture goes dark at the end; while the last words are said we see the hole once more, calm and from afar
        const back_ = now > 63, t = back_ ? (now - 63) * 0.05 : now, tall = cam.aspect < 1, r = t < 40 ? track(t, [[0, 46], [12, 24], [22, 9], [28, 3.2], [33, 1.55], [40, 1.12]]) : 1 + Math.max(0.000012, 0.12 * Math.exp(-(t - 40) * 0.42 - Math.max(0, t - 51) ** 2 * 0.05)); // (down to the edge itself: there the circle of the sky closes to a point)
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
        embers.uniforms.uTime.value = now, embers.uniforms.uPower.value = ease(t, 13, 19) * (1 - ease(t, 31, 35)), sparks.visible = embers.uniforms.uPower.value > 0.01;
        noiseOf.rumble(0.06 + ease(t, 8, 30) * 0.34 * (1 - ease(t, 46, 53)) * (back_ ? 0.4 : 1), 62 - ease(t, 30, 50) * 24);
        [49.5, 49.85, 51.6, 51.95, 54, 54.35, 56.7, 57.05, 59.4, 59.75].forEach((when, i) => noiseOf.hit("heart" + i, now, when, { volume: (i % 2 ? 0.3 : 0.5) * (1 - i * 0.04), pitch: 46, long: 0.35, sharp: 180 }));
      },
      draw(now, cam) {
        const last_ = now, t = now > 63 ? (now - 63) * 0.05 : now;
        if (cam.position.length() < 1.000012) cam.position.setLength(1.000012);
        // the last light: a point that flares up once more and goes out
        const glow = ease(t, 53.5, 56.4) * (1 - ease(t, 57.2, 58.1));
        spark.position.copy(cam.position).addScaledVector(cam.position.clone().normalize(), 10), spark.scale.setScalar(0.6 + 2.6 * ease(t, 53.5, 56.8) * (1 - 0.8 * ease(t, 57, 58.1))), spark.material.opacity = Math.min(1, glow), spark.visible = glow > 0.01;
        const first = now > 63 ? 0 : ease(t, 1, 2.5) * (1 - ease(t, 10.5, 12)), last = ease(t, 39, 41) * (1 - ease(t, 49, 51));
        nameHole.material.opacity = first, nameHole.visible = first > 0.01;
        // (what is left of the sky stands straight over our heads)
        nameSky.position.copy(cam.position).addScaledVector(cam.position.clone().normalize(), 10), nameSky.material.opacity = last, nameSky.visible = last > 0.01;
        heavens.draw(cam), hole.draw(t, cam), hang(dark, cam, t > 50 ? ease(t, 55.8, 57.2) : t < 10 && last_ > 63 ? 1 - ease(last_, 64, 69) : 0);
      },
      dispose: () => (noiseOf.stop(), hole.dispose()),
    };
  },
};

// ---- the brightest quasar
export const quasar = {
  id: "quasar", watch: true, brisk: 2.2, runsOn: true, period: 68, exposure: 1,
  shots: [{ t: 2, len: 14 }, { t: 21, len: 8 }, { t: 32, len: 9 }, { t: 46, len: 12 }],
  text: {
    de: { title: "Der hellste Quasar: J0529-4351", story: [[0, "Nur ein Punkt", "Jahrzehntelang hielt man diesen hellen Punkt für einen gewöhnlichen Stern. Wir fliegen hin, vorbei an fernen Galaxien."], [19, "Das Herz einer Galaxie", "Der Punkt sitzt mitten in einer Galaxie und überstrahlt sie ganz. Aus ihm wird eine Scheibe aus glühendem Gas."], [31, "Ein Sturm aus Feuer", "Die Scheibe ist sieben Lichtjahre breit. Unser ganzes Sonnensystem wäre darin nur ein Punkt. Sie strahlt so stark, dass sie Gas wie einen Sturm ins All bläst."], [44, "Der Schlund", "In der Mitte sitzt ein Schwarzes Loch. Jeden Tag verschlingt es etwa eine ganze Sonne. Es wiegt so viel wie 800 Millionen Sonnen, vielleicht sogar 17 Milliarden."], [56, "Der Rekord", "Aus der Ferne ist er wieder nur ein Punkt. Doch nichts, was so lange leuchtet, ist heller. Erkannt wurde er erst 2024."]] },
    en: { title: "The brightest quasar: J0529-4351", story: [[0, "Just a point", "For decades this bright point was taken for an ordinary star. We fly there, past far galaxies."], [19, "The heart of a galaxy", "The point sits in the middle of a galaxy and outshines all of it. It turns into a disc of glowing gas."], [31, "A storm of fire", "The disc is seven light-years wide. Our whole solar system would be just a point in it. It shines so fiercely that it blows gas into space like a storm."], [44, "The maw", "In the middle sits a black hole. Every day it swallows about one whole Sun. It weighs as much as 800 million suns, perhaps even 17 billion."], [56, "The record", "From afar it is only a point again. But nothing that shines for so long is brighter. It was only recognised in 2024."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx, noiseOf = sounds(quiet), random = rand(529);
    // the disc reaches out to 650 radii of the hole, as measured
    const hole = rays(renderer, scene, HOLE(phone ? 130 : 180), holeSet({ disc: 1.1, inner: 3, outer: 650, swirl: 7, cool: 0.42, bare: true, puff: true }), { scale: phone ? 0.6 : 0.75 });
    const heavens = bentStars(scene, renderer, phone ? 9000 : 16000, phone ? 130 : 180), sparks = sparksIn(scene, renderer, phone ? 500 : 1000, 3.5), embers = sparks.material;
    const de = ctx.lang !== "en", nameIt = tag(scene, de ? "Der Quasar" : "The quasar"), nameHole = tag(scene, de ? "Schwarzes Loch" : "Black hole");
    // our solar system at its true size here would be less than a fifth of a unit wide: a point, even when we fly past it
    const wind = windOf(scene, phone), ours = flare(1, 0xa8ccff, 7), nameOurs = tag(scene, de ? "Unser Sonnensystem" : "Our solar system");
    ours.position.set(Math.sin(0.2) * 230, 14, Math.cos(0.2) * 230), nameOurs.position.copy(ours.position), ours.material.depthTest = false, ours.renderOrder = 7, nameOurs.renderOrder = 8, scene.add(ours);
    nameIt.renderOrder = nameHole.renderOrder = 8;
    const point = flare(1, 0xfff0dc, 7), core = flare(1, 0xfff4e8, 5);
    scene.add(point, core);
    for (const s of [point, core]) s.material.depthTest = false, s.renderOrder = 6;
    // the way there: past the galaxies in between, then through the one in whose heart it sits
    // (as in the real sky they stand in groups with empty space between; the way to the quasar itself stays free)
    const road = 6500, spots = Array.from({ length: 12 }, () => [random() * 6.2832, 420 + random() * 1100, -500 - random() * (road - 900), 210 + random() * 260]);
    const crowd = Array.from({ length: phone ? 170 : 270 }, () => {
      const old = random() < 0.62, [a, far, z, wide] = old ? spots[Math.floor(random() ** 1.4 * 12)] : [random() * 6.2832, 340 + random() ** 0.7 * 1500, -200 - random() * road, 0], off = () => (random() + random() + random() - 1.5) * wide * 1.3;
      let x = Math.cos(a) * far + off(), y = Math.sin(a) * far + off(); const free = Math.max(1, 310 / Math.max(1, Math.hypot(x, y))), kind = old && random() < 0.12 ? 12 : someKind(random);
      return [x * free, y * free, Math.min(-150, z + off()), 26 + random() ** 5 * 190, random(), kind];
    });
    // two pairs that are just colliding, one after the other on our way
    // the big ones: each only once, and none in the way of the one we fly over
    const line = [4, 3, 8, 6, 2, 11, 7]; let next = 0;
    for (const o of crowd) if (o[3] > 75) o[5] = next < line.length ? line[next++] : (o[3] = 34 + o[4] * 30, o[5]);
    for (let i = crowd.length - 1; i >= 0; i--) { const [x, y, z] = crowd[i]; if (z < -2300 && z > -4900 && Math.abs(x - 120) < 900 && y < 120) crowd.splice(i, 1); }
    crowd.push([400, 250, -1250, 200, 0.274, 9], [-400, 420, -5000, 260, 0.548, 10]);
    const sheet = photo(phone ? "galaxies-s" : "galaxies"), passing = deepField(scene, crowd, sheet), many = phone ? 24000 : 60000;
    // the ones we fly past closely, and the one in whose heart the quasar sits, stand there in real depth
    const great = deepGalaxy("galaxy-m51", many), barred = deepGalaxy("galaxy-ngc1300", many, { heart: 0.2, power: 0.42 }), home = deepGalaxy("galaxy-m74", many / 2);
    great.all.position.set(130, -300, -3500), great.all.rotation.set(-1.02, 0.1, 0.5), great.all.scale.setScalar(950); // (we glide low over its arms)
    barred.all.position.set(-450, 190, -1750), barred.all.rotation.set(-0.5, -0.35, 0.5), barred.all.scale.setScalar(360);
    passing.mesh.add(great.all, barred.all), scene.add(home.all);
    // and behind everything, also behind the hole, the far ones: small, faint and reddened
    const nests = Array.from({ length: 16 }, () => V(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize());
    [[0.95, 0.3], [1.12, 0.23], [0.78, 0.34]].forEach(([a, up], i) => nests[i].set(-Math.sin(a) * Math.cos(up), Math.sin(up), -Math.cos(a) * Math.cos(up))); // (three groups right behind the hole when we are close; it bends their light upwards)
    const sky = Array.from({ length: phone ? 420 : 700 }, () => { const v = V(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1); if (random() < 0.45) v.multiplyScalar(0.16).add(nests[Math.floor(random() ** 1.5 * 16)]); v.normalize(); return [v.x, v.y, v.z, 0.009 + random() ** 4 * 0.06, random(), someKind(random)]; });
    const beyond = deepField(scene, sky, sheet, { order: -7, heavens });
    return {
      bloom: [0.55, 0.6, 0.8],
      watch(real, cam) {
        const now = real < 18 ? (real * 2) / 3 : real - 6; // (the flight past the galaxies takes its time)
        // at the end the whole way back, much faster: out of the fire, out of its galaxy, until it is a point among the others again
        const t = now < 50 ? now : 50 - 41 * ease(now, 50, 62), tall = cam.aspect < 1;
        const r = Math.exp(track(t, [[0, 14.2], [11, 12.2], [20, 8.1], [27, 6.75], [36, 5.3], [43, 3.45], [50, 2.4], [54, 2.4]])) + 0, seen = Math.min(r, 5200);
        const a = track(t, [[0, 0], [26, 0.25], [54, 1.25]]) + Math.max(0, now - 62) * 0.004, up = track(t, [[0, 0.62], [20, 0.55], [27, 0.36], [36, 0.14], [43, 0.17], [50, 0.2], [54, 0.2]]);
        cam.position.set(Math.sin(a) * Math.cos(up) * seen, Math.sin(up) * seen, Math.cos(a) * Math.cos(up) * seen);
        cam.far = 20000, cam.updateProjectionMatrix();
        lens(cam, tall ? track(t, [[0, 58], [27, 70], [54, 66]]) : track(t, [[0, 46], [27, 60], [54, 54]]));
        const shake = ease(t, 22, 32) * 0.004 * seen * (1 - 0.6 * ease(t, 40, 50));
        cam.lookAt(tremble(now * 0.5) * shake * 0.4, tremble(now * 0.5 + 3) * shake * 0.4 + seen * 0.02 * ease(t, 30, 40), 0);
        cam.rotation.z += track(t, [[0, 0.1], [27, 0.24], [54, -0.12]]);
        // while it is still further away than the reckoning goes, only the point is drawn, always the same small size at first
        const wide = ease(t, 12, 17);
        hole.uniforms.uDisc.value = wide * track(t, [[0, 1.3], [28, 1.05], [36, 0.55], [43, 0.2], [50, 0.11]]);
        point.scale.setScalar(seen * (0.3 + ease(t, 14.5, 20) * 1.0)), point.material.color.setScalar(0.8 + 0.2 * ease(t, 14, 19)), point.material.opacity = 1 - ease(t, 17.5, 24), point.visible = t < 24;
        core.scale.setScalar(seen * 0.0 + 46 * ease(t, 18, 26)), core.material.opacity = 0.85 * ease(t, 18, 26) * (1 - ease(t, 34, 46));
        // the road of galaxies lies in front of the eye, whichever way it looks
        const gone = glide(t, [[0, 0], [2, 500], [4.5, 1500], [9, 3250], [12, 4700], [15, 6600]]);
        passing.mesh.visible = t < 16, passing.mesh.quaternion.copy(cam.quaternion), passing.mesh.position.set(0, 0, gone).applyQuaternion(cam.quaternion).add(cam.position), passing.u.uPower.value = great.u.uPower.value = barred.u.uPower.value = 1.15 * (1 - ease(t, 12.5, 15.5)), beyond.u.uPower.value = 1.15;
        const wide_ = Math.exp(track(t, [[7, 5], [12, 6.9], [16, 7.9], [21, 9.9]]));
        home.all.visible = t > 7 && t < 21, home.all.scale.setScalar(wide_), home.all.rotation.set(-Math.PI / 2, 0, now * 0.02), home.u.uPower.value = track(t, [[7, 0], [11, 1.5], [15.5, 1.1], [17.5, 0.25], [19.5, 0]]);
        embers.uniforms.uTime.value = now * 0.5, embers.uniforms.uPower.value = ease(t, 40, 45), sparks.visible = embers.uniforms.uPower.value > 0.01;
        const first = ease(now, 1, 2.5) * (1 - ease(now, 10, 12)) + ease(now, 61.5, 63.5), last = ease(now, 43, 45) * (1 - ease(now, 49, 50.5));
        nameIt.material.opacity = first, nameIt.visible = first > 0.01, nameHole.material.opacity = last, nameHole.visible = last > 0.01;
        wind.uniforms.uTime.value = now, wind.uniforms.uPower.value = ease(t, 21, 27) * track(t, [[27, 0.75], [31, 0.42], [37, 0.32], [45, 0.2]]), wind.visible = wind.uniforms.uPower.value > 0.01;
        const small = ease(now, 25.5, 26.5) * (1 - ease(now, 30, 31)), off = ours.position.distanceTo(cam.position);
        ours.scale.setScalar(off * 0.09), ours.material.opacity = small, ours.visible = small > 0.01, nameOurs.material.opacity = small, nameOurs.visible = ours.visible;
        noiseOf.rumble(0.03 + ease(t, 10, 30) * 0.42, 58), noiseOf.hiss(ease(t, 24, 40) * 0.12, 300);
      },
      draw: (t, cam) => (heavens.draw(cam), hole.draw(t, cam)),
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

// a hot giant seen close: thousands of small boiling cells, larger darker regions, dimmer towards the rim
const giant = () => new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uNoise: { value: filmNoise() }, uPower: { value: 1 }, uDim: { value: 0 }, uRim: { value: 1 }, uFine: { value: 0 } },
  vertexShader: "varying vec3 vP, vN, vW; void main() { vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `uniform float uTime, uPower, uDim, uRim, uFine; varying vec3 vP, vN, vW; ${FILM}
    // bright cells with dark seams between them, each one rising and sinking
    float cells(vec3 x, float t) {
      vec3 i = floor(x), f = fract(x); float a = 8.0, b = 8.0;
      for (int k = 0; k < 27; k++) {
        vec3 g = vec3(float(k % 3), float((k / 3) % 3), float(k / 9)) - 1.0, c = i + g;
        vec3 o = fract(sin(vec3(dot(c, vec3(127.1, 311.7, 74.7)), dot(c, vec3(269.5, 183.3, 246.1)), dot(c, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
        o = 0.5 + 0.4 * sin(t + 6.2831 * o); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      return smoothstep(0.0, 0.32, b - a) * (1.0 - 0.35 * a);
    }
    void main() {
      vec3 w = vec3(noise(vP * 4.0 + uTime * 0.1), noise(vP * 4.0 + 9.0), noise(vP * 4.0 + 17.0)) - 0.5, p = vP + w * 0.14 + (vec3(noise(vP * 22.0 + uTime * 0.4), noise(vP * 22.0 + 5.0), noise(vP * 22.0 + 11.0)) - 0.5) * 0.02;
      float face = max(dot(normalize(vN), normalize(cameraPosition - vW)), 0.0), fade = smoothstep(0.05, 0.4, face);
      float small = mix(0.55, cells(p * 21.0, uTime * 1.1), fade), big = film4(p * 9.0 + w * 3.0 + uTime * 0.05), mass = film5(p * 2.6 + w * 2.0 + uTime * 0.03), dirt = film5(p * 16.0 + uTime * 0.06);
      float vein = pow(ridge(p * 5.0 + w * 3.0 + uTime * 0.04), 6.0) + pow(ridge(p * 13.0 + w * 5.0 - uTime * 0.05), 6.0) * 0.6, tone = 0.42 + (small - 0.6) * 0.20 + (big - 0.5) * 0.75 + (dirt - 0.5) * 0.45 + (mass - 0.5) * 0.45 + vein * 0.34; if (uFine > 0.5) { // seen from close by: gas that boils in slow large swells, fine and soft
        vec3 u = vec3(noise(p * 9.0 + uTime * 0.12), noise(p * 9.0 + 5.0 - uTime * 0.10), noise(p * 9.0 + 11.0)) - 0.5; float grain = film5(p * 23.0 + u * 2.2 + uTime * 0.10), swell = film5(p * 6.5 + u * 1.3 - uTime * 0.05);
        tone = 0.47 + (mass - 0.5) * 0.85 + (swell - 0.5) * 0.75 + (grain - 0.5) * 0.85 * (0.4 + 0.6 * fade) + 0.16 * smoothstep(0.58, 0.75, swell); }
      tone = mix(tone, 0.40 + (dirt - 0.5) * 0.25, uDim * 0.7);
      // white-hot all over; only the seams between the boiling cells and the rim show its blue
      vec3 col = mix(vec3(0.035, 0.12, 0.58), vec3(0.20, 0.42, 1.12), smoothstep(0.16, 0.46, tone)); col = mix(col, vec3(1.05, 1.25, 1.7), smoothstep(0.46, 1.0, tone));
      col *= 0.34 + 0.78 * pow(face, 0.6); col += vec3(0.30, 0.55, 1.45) * pow(1.0 - face, 3.0) * uRim * (0.6 + 1.3 * film4(p * 18.0 + uTime * 0.3));
      gl_FragColor = vec4(col * uPower * (1.0 - uDim * (0.55 + 0.6 * mass)), 1.0);
      #include <colorspace_fragment>
    }`,
});
// the glowing gas just above its surface: soft ragged tongues that rise and curl
const crown = () => new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uNoise: { value: filmNoise() }, uPower: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: "varying vec2 vQ; void main() { vQ = position.xy; vec4 v = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); v.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * v; }",
  fragmentShader: `uniform float uTime, uPower; varying vec2 vQ; ${FILM}
    void main() {
      float r = length(vQ), h = r - 1.0; if (h < -0.03 || h > 0.75) discard; vec2 d = vQ / r;
      vec3 q = vec3(d * 3.0, h * 4.0 - uTime * 0.18); float a = film5(q + film4(q * 2.0) * 1.6), b = film5(q * 3.2 + a * 2.0);
      float gas = exp(-h * 14.0) * (0.75 + 1.1 * b) + exp(-h * 4.2) * smoothstep(0.42, 0.85, a * 0.6 + b * 0.4) * 2.1;
      gl_FragColor = vec4(vec3(0.34, 0.55, 1.35) * gas * 0.62 * smoothstep(-0.03, 0.0, h) * smoothstep(0.75, 0.4, h) * uPower, 1.0);
      #include <colorspace_fragment>
    }`,
});

export const stars2 = {
  id: "stars2", watch: true, brisk: 2.2, runsOn: true, period: 60, exposure: 1,
  shots: [{ t: 2, len: 9 }, { t: 14, len: 9 }, { t: 25.5, len: 8 }, { t: 39, len: 12 }],
  text: {
    de: { title: "Achterbahn um das Schwarze Loch: S2", story: [[0, "Die Mitte unserer Galaxis", "Im Ring aus heißem Gas sitzt ein Schwarzes Loch, so schwer wie vier Millionen Sonnen. Der blaue Stern heißt S2. Wir fliegen mit ihm."], [12, "Er fällt", "Das Loch zieht ihn an. Alle 16 Jahre stürzt er darauf zu und wird immer schneller."], [24, "Ganz knapp vorbei", "7.700 Kilometer in der Sekunde: In fünf Sekunden wäre er einmal um die Erde. Das Loch biegt sogar das Licht, darum siehst du die Rückseite des Rings obendrüber."], [37, "Einstein hatte recht", "So nah am Loch verliert das Licht Kraft, und der Stern wirkt rötlicher. Genau das hatte Einstein berechnet. 2018 wurde es gemessen."], [47, "Entkommen", "Er ist zu schnell, um hineinzufallen, und schwingt wieder hinaus. In Wahrheit leuchtet der Ring viel schwächer, und das Loch ist viel kleiner."]] },
    en: { title: "Roller coaster round the black hole: S2", story: [[0, "The middle of our galaxy", "Inside the ring of hot gas sits a black hole as heavy as four million suns. The blue star is called S2. We fly with it."], [12, "It falls", "The hole pulls it in. Every 16 years it plunges towards it and gets faster and faster."], [24, "A close shave", "7,700 kilometres a second: in five seconds it would be once round the Earth. The hole even bends light, so you see the back of the ring above it."], [37, "Einstein was right", "So close to the hole the light loses strength, and the star looks redder. That is just what Einstein had reckoned. In 2018 it was measured."], [47, "Escaped", "It is too fast to fall in, and swings out again. In truth the ring glows much more faintly, and the hole is much smaller."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx, noiseOf = sounds(quiet), random = rand(2), E = 0.885, LOW = 26.6;
    const hole = rays(renderer, scene, HOLE(phone ? 110 : 160), holeSet({ disc: 0.62, outer: 8.5, swirl: 9, bare: true }), { scale: phone ? 0.62 : 0.75 });
    // real stars in space: nothing draws them out into stripes. Drawn before the hole, which covers what stands behind it
    const heavens = stars(phone ? 3500 : 6000, 700), [points, way_] = [heavens.children.find((c) => c.isPoints), heavens.children.find((c) => c.isMesh)];
    points.material.transparent = false, points.material.alphaTest = 0.35, points.renderOrder = -7, way_.renderOrder = -8, scene.add(heavens);
    const orbit = (s, e) => { const m = Math.abs(s); let x = Math.cbrt(6 * m); for (let i = 0; i < 12; i++) x -= (x - e * Math.sin(x) - m) / (1 - e * Math.cos(x)); return { r: 1 - e * Math.cos(x), a: Math.sign(s) * 2 * Math.atan(Math.sqrt((1 + e) / (1 - e)) * Math.tan(x / 2)) }; };
    const A = 8.6 / (1 - E), tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0.3, 0.3));
    const where = (m) => { const { r, a } = orbit(m, E); return V(Math.sin(a) * r * A, 0, -Math.cos(a) * r * A).applyQuaternion(tilt); };
    // S2 with its glare and a wake of its own wind
    const star = new THREE.Mesh(new THREE.SphereGeometry(0.62, 96, 64), blueStar()), halo = flare(7, 0x9cc4ff, 1.4);
    scene.add(star, halo);
    // two name tags, at the start and at the end: which of the two is the star, and where is the hole
    const de = ctx.lang !== "en", nameStar = tag(scene, de ? "Stern S2" : "Star S2"), nameHole = tag(scene, de ? "Schwarzes Loch" : "Black hole");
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
        float a = (smoothstep(0.3, 0.85, n) * 0.75 + thread * 0.18) * exp(-k * 3.4) * smoothstep(0.0, 0.06, k) * pow(face, 1.4) * smoothstep(0.8, 3.0, length(cameraPosition - vW)); gl_FragColor = vec4(mix(vec3(0.5, 0.72, 1.3), vec3(0.35, 0.3, 1.0), k) * a * (0.35 + 1.1 * uFast), 1.0);\n#include <colorspace_fragment>\n}`,
    }));
    scarf.frustumCulled = false, scene.add(scarf);
    // its sisters, each on its own ring
    const sisters = Array.from({ length: 34 }, () => {
      const e = 0.25 + random() * 0.6, size = 22 + random() ** 0.8 * 120, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(random() * 6.28, random() * 6.28, random() * 6.28)), s = flare(0.8 + random() * 1.4, [0xb8d4ff, 0xa8c8ff, 0xffe0c0][Math.floor(random() * 3)], 4);
      scene.add(s);
      const pts = Array.from({ length: 129 }, (_, i) => { const a = (i / 128) * 6.2832, r = size * (1 - e * e) / (1 + e * Math.cos(a)); return V(Math.sin(a) * r, 0, -Math.cos(a) * r).applyQuaternion(q); });
      const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x3a5a88, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false }));
      return { s, pts, at: random(), speed: 1.2 / size ** 0.9 };
    });
    // grains of dust that show how fast it goes
    const grains = new Float32Array(1400 * 6), seeds = Array.from({ length: 1400 }, () => V((random() - 0.5) * 60, (random() - 0.5) * 60, (random() - 0.5) * 60)), dust = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x8aa8d8, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
    dust.geometry.setAttribute("position", new THREE.BufferAttribute(grains, 3)), dust.frustumCulled = false;
    const wrap = (v) => ((((v + 30) % 60) + 60) % 60) - 30;
    const time = (t) => { const k = (t - LOW) / 26; return Math.sign(k) * (Math.abs(k) * 0.05 + Math.abs(k) ** 2.4 * 0.42); };
    return {
      bloom: [0.45, 0.55, 0.82],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1, m = time(Math.min(t, 60)), p = where(m), q = where(m + 0.0012), way = q.clone().sub(p).normalize(), speed = q.distanceTo(p) / 0.0012;
        const named = ease(t, 1, 2.5) * (1 - ease(t, 10.5, 12)) + ease(t, 47, 49);
        nameStar.position.copy(p), nameStar.material.opacity = nameHole.material.opacity = Math.min(1, named), nameStar.visible = nameHole.visible = named > 0.01;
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
// A gamma-ray observatory after NASA's Swift, in metres, 5.4 m long and as wide: the wide coded mask of the burst telescope, two slimmer
// telescopes beside it, the body in gold foil, stiff solar wings. Built with the tools and surfaces of the space station (iss.js).
// where parts stand close together, less of the sky reaches them: the body is cut into little cubes once, and every spot asks how full its
// neighbourhood is, close by and further out
function crevices(body, cell) {
  const lists = body.children.map((m) => m.geometry.attributes.position.array), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const a of lists) for (let i = 0; i < a.length; i++) { const k = i % 3; if (a[i] < lo[k]) lo[k] = a[i]; if (a[i] > hi[k]) hi[k] = a[i]; }
  for (let k = 0; k < 3; k++) (lo[k] -= 0.5), (hi[k] += 0.5);
  const [nx, ny, nz] = lo.map((v, k) => Math.ceil((hi[k] - v) / cell)), full = new Float32Array(nx * ny * nz);
  for (const a of lists) for (let i = 0; i < a.length; i += 9) {
    const ux = a[i + 3] - a[i], uy = a[i + 4] - a[i + 1], uz = a[i + 5] - a[i + 2], vx = a[i + 6] - a[i], vy = a[i + 7] - a[i + 1], vz = a[i + 8] - a[i + 2], n = Math.ceil((Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz)) / cell) * 1.3);
    for (let p = 0; p <= n; p++) for (let q = 0; q <= n - p; q++) { const s = p / n, t = q / n; full[Math.floor((a[i + 2] + uz * s + vz * t - lo[2]) / cell) * nx * ny + Math.floor((a[i + 1] + uy * s + vy * t - lo[1]) / cell) * nx + Math.floor((a[i] + ux * s + vx * t - lo[0]) / cell)] = 1; }
  }
  const blur = (from, r) => {
    let src = from;
    for (const [n, step, m, sm, l, sl] of [[nx, 1, ny, nx, nz, nx * ny], [ny, nx, nx, 1, nz, nx * ny], [nz, nx * ny, nx, 1, ny, nx]]) {
      const out = new Float32Array(src.length);
      for (let i = 0; i < m; i++) for (let j = 0; j < l; j++) { const o = i * sm + j * sl; let sum = 0; for (let k = 0; k < r; k++) sum += src[o + k * step]; for (let k = 0; k < n; k++) { if (k + r < n) sum += src[o + (k + r) * step]; if (k - r - 1 >= 0) sum -= src[o + (k - r - 1) * step]; out[o + k * step] = sum / (2 * r + 1); } }
      src = out;
    }
    return src;
  };
  const near = blur(full, 1), wide = blur(blur(full, 2), 2), data = new Uint8Array(full.length * 2);
  for (let i = 0; i < full.length; i++) (data[i * 2] = Math.min(255, near[i] * 400)), (data[i * 2 + 1] = Math.min(255, wide[i] * 900));
  const map = new THREE.Data3DTexture(data, nx, ny, nz);
  map.format = THREE.RGFormat, map.minFilter = map.magFilter = THREE.LinearFilter, map.unpackAlignment = 1, map.needsUpdate = true;
  const uniforms = { uFull: { value: map }, uLow: { value: V(...lo) }, uSpan: { value: V(nx * cell, ny * cell, nz * cell) } };
  for (const { material: m } of body.children) {
    const before = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (sh) => {
      before(sh), Object.assign(sh.uniforms, uniforms);
      sh.vertexShader = "varying vec3 vSpot, vOut;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vSpot = position; vOut = normal;");
      sh.fragmentShader = "uniform highp sampler3D uFull; uniform vec3 uLow, uSpan; varying vec3 vSpot, vOut;\n" + sh.fragmentShader.replace("#include <aomap_fragment>", `{
        vec3 o = normalize(vOut); float a = texture(uFull, (vSpot + o * ${(cell * 1.9).toFixed(3)} - uLow) / uSpan).r, b = texture(uFull, (vSpot + o * ${(cell * 4.6).toFixed(3)} - uLow) / uSpan).g;
        float open_ = (1.0 - 0.62 * smoothstep(0.04, 0.75, a)) * (1.0 - 0.66 * smoothstep(0.05, 0.65, b));
        reflectedLight.indirectDiffuse *= open_; reflectedLight.indirectSpecular *= open_ * open_; reflectedLight.directSpecular *= mix(0.55, 1.0, open_); { float g = max(reflectedLight.directSpecular.r, max(reflectedLight.directSpecular.g, reflectedLight.directSpecular.b)); reflectedLight.directSpecular *= 1.0 / (1.0 + g * 0.75); } // (glints, but no glare)
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.030, 0.024, 0.016) * (1.0 - open_); }`);
    };
    m.customProgramCacheKey = () => key + "-full" + cell;
  }
}

function observatory(renderer, sun, phone) {
  const y = yard(), { box, cyl, rod, ring, hose, frame, lay, ball } = y, H = Math.PI / 2, N = phone ? 0.6 : 1, wob = (p, k) => noise(p.x * k + p.z * k * 0.73 + 40, p.y * k - p.z * k * 0.61 + 40) - 0.5;
  // foil never lies flat: a closed wall round the long axis, buckled and puffed between its seams. shape(u, v) -> [place, outward]
  const skin = (name, shape, nu, nv, wide, long, rough = 0.03) => {
    nu = Math.round(nu * N), nv = Math.round(nv * N);
    const at = [], uv = [], index = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const [p, out] = shape((i % nu) / nu, j / nv), a = ((i / nu) * wide) / 0.71, b = ((j / nv) * long) / 0.53, hold = Math.sin(Math.PI * Math.min(1, Math.min(j, nv - j) / (nv * 0.06)) * 0.5);
      p.addScaledVector(out, hold * rough * (0.7 * Math.pow(Math.abs(Math.sin(Math.PI * a) * Math.sin(Math.PI * b)), 0.5) + 1.5 * wob(p, 3.1) + 0.8 * wob(p, 7.7) + 0.4 * wob(p, 17)));
      at.push(p.x, p.y, p.z), uv.push((i / nu) * wide, (j / nv) * long);
      if (i < nu && j < nv) { const k = j * (nu + 1) + i; index.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)), g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)), g.setIndex(index), g.computeVertexNormals();
    const n = g.attributes.normal, a = V(0, 0, 0), b = V(0, 0, 0); // close the seam
    for (let j = 0; j <= nv; j++) { const k = j * (nu + 1); a.fromBufferAttribute(n, k).add(b.fromBufferAttribute(n, k + nu)).normalize(), n.setXYZ(k, a.x, a.y, a.z), n.setXYZ(k + nu, a.x, a.y, a.z); }
    lay(name, g);
  };
  const tube = (name, x, y0, r, z0, z1, rough, r2 = r) => skin(name, (u, v) => { const a = u * 6.2832, d = V(Math.cos(a), Math.sin(a), 0), q = r + (r2 - r) * v; return [V(x + d.x * q, y0 + d.y * q, z0 + (z1 - z0) * v), d]; }, 72, 80, 6.2832 * r, z1 - z0, rough);
  const inner = (g) => { const i = g.index.array, n = g.attributes.normal; for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; for (let k = 0; k < n.array.length; k++) n.array[k] *= -1; return g; }; // seen from within
  // an outline walked at even steps, for walls and plates that follow it
  const walk = (shape, n = 240) => { const pts = shape.getSpacedPoints(n); if (THREE.ShapeUtils.area(pts) < 0) pts.reverse(); return (u) => { const k = Math.floor(u * n) % n, p = pts[k], q = pts[(k + 1) % n], o = pts[(k + n - 1) % n]; return [p.x, p.y, V(q.y - o.y, o.x - q.x, 0).normalize()]; }; };
  const bend = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b), s.lineTo(a - r, -b), s.quadraticCurveTo(a, -b, a, -b + r), s.lineTo(a, b - r), s.quadraticCurveTo(a, b, a - r, b), s.lineTo(-a + r, b), s.quadraticCurveTo(-a, b, -a, b - r), s.lineTo(-a, -b + r), s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
  const plate = (name, shape, depth, at, r = 0.01) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: r, bevelOffset: -r, bevelThickness: r, bevelSegments: 2, curveSegments: phone ? 20 : 40 }); lay(name, g, at); };
  const bolts = (r, z, n, x = 0, y0 = 0, big = 0.016) => { for (let k = 0; k < n; k++) { const a = (k / n) * 6.2832; cyl("strut", big, big, 0.022, [x + Math.cos(a) * r, y0 + Math.sin(a) * r, z], [H, 0, a], 6), cyl("strut", big * 1.6, big * 1.6, 0.006, [x + Math.cos(a) * r, y0 + Math.sin(a) * r, z], [H, 0, 0], 14); } };
  frame([0, -0.1, -0.55], null, () => {
    // the body: a box in gold foil between two machined decks
    const hull = bend(1.5, 1.36, 0.16), round = walk(hull);
    skin("goldwrap", (u, v) => { const [a, b, o] = round(u); return [V(a, b, -1.78 + v * 1.72), o]; }, 210, 96, 5.3, 1.72, 0.045);
    plate("hull", bend(1.56, 1.42, 0.17), 0.07, [0, 0, -0.08]), plate("hull", bend(1.52, 1.38, 0.17), 0.06, [0, 0, -1.84]);
    for (const s of [-1, 1]) for (let k = 0; k < 8; k++) cyl("strut", 0.013, 0.013, 0.016, [s * 0.787, -0.56 + k * 0.16, -0.045], [0, 0, H], 6), cyl("strut", 0.013, 0.013, 0.016, [-0.6 + k * 0.17, s * 0.717, -0.045], null, 6);
    // cooling faces of small mirrors, let into the foil in a frame
    for (const [w, h, at, turn] of [[0.86, 0.72, [0, -0.735, -0.95], [H, 0, 0]], [0.62, 0.5, [-0.795, -0.12, -1.3], [0, -H, 0]], [0.62, 0.5, [0.795, -0.12, -1.3], [0, H, 0]]]) frame(at, turn, () => {
      box("strut", w + 0.07, h + 0.07, 0.03, [0, 0, -0.01]), lay("mirrors", new THREE.PlaneGeometry(w, h), [0, 0, 0.0065], null, [w, h]);
      for (const a of [-1, 0, 1]) for (const b of [-1, 1]) cyl("strut", 0.010, 0.010, 0.012, [a * (w / 2 + 0.017), b * (h / 2 + 0.017), 0.009], [H, 0, 0], 6);
    });
    // boxes of electronics with their plugs and cables
    for (const [x, y0, z, w, h, d, n] of [[-0.42, 0.76, -1.35, 0.42, 0.16, 0.5, "hull"], [0.16, 0.74, -1.5, 0.34, 0.12, 0.3, "blackwrap"], [0.5, 0.77, -1.1, 0.26, 0.2, 0.4, "hull"], [-0.55, -0.76, -1.5, 0.3, 0.15, 0.32, "hull"], [0.82, 0.42, -0.62, 0.14, 0.32, 0.44, "hull"], [-0.82, 0.42, -0.62, 0.14, 0.32, 0.44, "blackwrap"]]) {
      box(n, w, h, d, [x, y0, z], null, 0.014);
      for (const a of [-1, 1]) for (const b of [-1, 1]) box("strut", 0.05, 0.02, 0.05, [x + a * (w / 2 + 0.012), y0 - Math.sign(y0) * h * 0.42, z + b * (d / 2 - 0.05)]);
      if (Math.abs(x) < 0.7) for (let k = 0; k < 3; k++) { const q = x - w * 0.28 + k * w * 0.28, s = Math.sign(y0); cyl("strut", 0.022, 0.026, 0.05, [q, y0 + s * 0.01, z + d / 2 + 0.02], [H, 0, 0], 16), hose(k % 2 ? "dark" : "cloth", [[q, y0 + s * 0.01, z + d / 2 + 0.03], [q + 0.02, y0 + s * 0.03, z + d / 2 + 0.12], [q * 0.8 + 0.05, s * 0.75, z + d / 2 + 0.24], [q * 0.6 + 0.1, s * 0.74, -0.1]], 0.012, 30, 8); }
    }
    // the ring that held it on the rocket
    cyl("strut", 0.60, 0.56, 0.16, [0, 0, -1.93], [H, 0, 0], 72, true), cyl("dark", 0.555, 0.54, 0.16, [0, 0, -1.93], [H, 0, 0], 72, true), ring("strut", 0.60, 0.022, [0, 0, -2.0], null, 72), ring("strut", 0.565, 0.016, [0, 0, -1.85], null, 72), bolts(0.655, -1.865, 24);
    cyl("blackwrap", 0.53, 0.53, 0.02, [0, 0, -1.87], [H, 0, 0], 48), cyl("strut", 0.15, 0.2, 0.14, [0, 0, -1.93], [H, 0, 0], 32), cyl("dark", 0.13, 0.05, 0.10, [0, 0, -1.985], [H, 0, 0], 32);
    for (let k = 0; k < 6; k++) { const a = k * 1.047 + 0.3; rod("strut", [Math.cos(a) * 0.19, Math.sin(a) * 0.19, -1.92], [Math.cos(a) * 0.54, Math.sin(a) * 0.54, -1.9], 0.012); }
    for (const [a, b] of [[-0.6, 0.55], [0.6, 0.55], [-0.6, -0.55], [0.6, -0.55]]) box("strut", 0.14, 0.12, 0.05, [a, b, -1.875], null, 0.01), cyl("dark", 0.026, 0.026, 0.03, [a, b, -1.905], [H, 0, 0], 16);
    hose("cloth", [[-0.6, 0.5, -1.9], [-0.35, 0.56, -1.95], [0.1, 0.6, -1.92], [0.58, 0.52, -1.9]], 0.014, 40, 8), hose("dark", [[0.6, -0.5, -1.9], [0.66, -0.1, -1.94], [0.62, 0.3, -1.93], [0.6, 0.5, -1.9]], 0.014, 40, 8);
    // the bench that keeps all three telescopes in line
    cyl("hull", 0.74, 0.74, 0.07, [0, 0.02, 0.08], [H, 0, 0], 72), bolts(0.69, 0.122, 28, 0, 0.02, 0.012);
    for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.39; rod("strut", [Math.cos(a) * 0.66, Math.sin(a) * 0.6, -0.02], [Math.cos(a + 0.3) * 0.68, 0.02 + Math.sin(a + 0.3) * 0.68, 0.06], 0.016); }
    // the burst telescope: silver shield widening to the mask, 2.4 m across
    const dee = new THREE.Shape(); dee.moveTo(-1.08, 0), dee.lineTo(1.08, 0), dee.quadraticCurveTo(1.2, 0, 1.2, 0.12), dee.absarc(0, 0.12, 1.2, 0, Math.PI, false), dee.quadraticCurveTo(-1.2, 0, -1.08, 0);
    const path = walk(dee, 300);
    skin("silverwrap", (u, v) => { const [a, b, o] = path(u), k = 0.56 + 0.41 * v; return [V(a * k, 0.2 + b * k * 0.86, 0.12 + v * 1.42), o]; }, 260, 84, 6.2, 1.42, 0.04);
    frame([0, 0.2, 1.54], null, () => {
      const flat = (n, sx, z, t) => { const s = new THREE.Shape(dee.getSpacedPoints(phone ? 90 : 160).map((p) => new THREE.Vector2(p.x * sx, p.y * sx * 0.86 + (1 - sx) * 0.45))); plate(n, s, t, [0, 0, z], 0.008); return s; };
      flat("strut", 1, 0, 0.05), lay("tiles", new THREE.ShapeGeometry(flat("dark", 0.965, 0.045, 0.012)), [0, 0, 0.0665]);
      for (let k = 0; k < 40; k++) { const [a, b] = path(k / 40); cyl("strut", 0.011, 0.011, 0.014, [a * 0.982, b * 0.982 * 0.86 + 0.008, 0.062], [H, 0, 0], 6); }
    });
    for (const s of [-1, 1]) rod("strut", [s * 0.66, 0.3, 0.1], [s * 1.12, 0.26, 1.54], 0.022, 12), rod("strut", [s * 0.7, -0.1, 0.1], [s * 1.12, 0.26, 1.52], 0.018, 12), ball("strut", 0.036, [s * 1.12, 0.26, 1.52]), ball("strut", 0.034, [s * 0.68, 0.1, 0.12]);
    // the X-ray telescope (gold shells one inside the other) and the one for ultraviolet light; their lids stand open
    for (const [x, r, end, wrap] of [[0.33, 0.28, 2.75, "silverwrap"], [-0.36, 0.21, 2.35, "silverwrap"]]) {
      const y0 = -0.22;
      tube(wrap, x, y0, r, 0.12, end - 0.42, 0.016), cyl("strut", r + 0.05, r + 0.07, 0.10, [x, y0, 0.16], [H, 0, 0], 48), bolts(r + 0.045, 0.216, 14, x, y0, 0.009);
      for (const z of [0.75, 1.35, end - 0.43]) cyl("strut", r + 0.021, r + 0.021, 0.045, [x, y0, z], [H, 0, 0], 64), box("strut", 0.05, 0.04, 0.07, [x, y0 - r - 0.03, z], null, 0.006);
      cyl("blackwrap", r + 0.012, r + 0.012, 0.42, [x, y0, end - 0.2], [H, 0, 0], 64, true), cyl("strut", r + 0.03, r + 0.03, 0.03, [x, y0, end], [H, 0, 0], 64, true), ring("strut", r + 0.012, 0.018, [x, y0, end + 0.005], null, 72);
      // looking in: black baffles, then the optics
      lay("dark", inner(new THREE.CylinderGeometry(r - 0.004, r - 0.004, 0.44, 56, 1, true)), [x, y0, end - 0.21], [H, 0, 0]);
      for (let k = 0; k < 4; k++) lay("dark", new THREE.RingGeometry(r * (0.86 - 0.02 * k), r, 56), [x, y0, end - 0.06 - k * 0.09]);
      cyl("dark", r, r, 0.01, [x, y0, end - 0.42], [H, 0, 0], 48);
      if (r > 0.25) { for (let k = 0; k < 9; k++) ring(k % 2 ? "rail" : "foil", r * (0.30 + k * 0.066), 0.0045, [x, y0, end - 0.38], null, 56); for (let k = 0; k < 8; k++) rod("strut", [x + Math.cos(k * 0.785) * r * 0.26, y0 + Math.sin(k * 0.785) * r * 0.26, end - 0.37], [x + Math.cos(k * 0.785) * r * 0.9, y0 + Math.sin(k * 0.785) * r * 0.9, end - 0.37], 0.006); cyl("strut", r * 0.26, r * 0.26, 0.03, [x, y0, end - 0.37], [H, 0, 0], 32); }
      else { cyl("mirrors", r * 0.82, r * 0.82, 0.01, [x, y0, end - 0.405], [H, 0, 0], 48), cyl("dark", r * 0.3, r * 0.3, 0.1, [x, y0, end - 0.24], [H, 0, 0], 32); for (let k = 0; k < 4; k++) rod("strut", [x + Math.cos(k * H + 0.6) * r * 0.28, y0 + Math.sin(k * H + 0.6) * r * 0.28, end - 0.22], [x + Math.cos(k * H + 0.6) * r, y0 + Math.sin(k * H + 0.6) * r, end - 0.22], 0.005); }
      frame([x, y0 - r - 0.045, end + 0.01], [2.75, 0, 0], () => { cyl("hull", r + 0.03, r + 0.03, 0.022, [0, r + 0.05, 0], [H, 0, 0], 56), ring("strut", r + 0.028, 0.012, [0, r + 0.05, 0.004], null, 56), ring("strut", r * 0.55, 0.008, [0, r + 0.05, 0.014], null, 40), cyl("strut", 0.02, 0.02, 0.2, [0, 0, 0], [0, 0, H], 16); });
      hose("cloth", [[x + r * 0.7, y0 - r * 0.75, 0.2], [x + r * 0.74, y0 - r * 0.8, 0.9], [x + r * 0.73, y0 - r * 0.78, 1.5], [x + r * 0.72, y0 - r * 0.78, end - 0.4]], 0.011, 40, 8);
    }
    // two eyes that steer by the stars, with their black hoods
    for (const s of [-1, 1]) frame([s * 0.6, 0.78, -0.42], [0.75, s * 0.5, 0], () => { box("strut", 0.17, 0.17, 0.1, [0, 0, 0], null, 0.012), cyl("hull", 0.06, 0.07, 0.16, [0, 0, 0.12], [H, 0, 0], 32), cyl("dark", 0.115, 0.06, 0.2, [0, 0, 0.29], [H, 0, 0], 40, true), lay("dark", inner(new THREE.CylinderGeometry(0.112, 0.057, 0.2, 40, 1, true)), [0, 0, 0.29], [H, 0, 0]), ring("strut", 0.115, 0.004, [0, 0, 0.39], null, 40), cyl("mirrors", 0.05, 0.05, 0.01, [0, 0, 0.2], [H, 0, 0], 24); });
    // aerials: a small dish on its joint, two stubs
    frame([0.42, -0.9, -0.62], [H + 0.5, 0, 0.35], () => {
      const bowl = new THREE.LatheGeometry(Array.from({ length: 18 }, (_, i) => new THREE.Vector2(0.004 + (i / 17) * 0.3, ((i / 17) * 0.3) ** 2 * 1.15)), 64);
      lay("cloth", bowl, [0, 0, 0.12], [H, 0, 0], [1.9, 0.32]), lay("hull", inner(bowl.clone()), [0, 0, 0.112], [H, 0, 0], [1.9, 0.32]), ring("strut", 0.3, 0.007, [0, 0, 0.222], null, 64);
      cyl("strut", 0.03, 0.04, 0.2, [0, 0, 0.02], [H, 0, 0], 20), box("strut", 0.1, 0.1, 0.09, [0, 0, -0.06], null, 0.01); for (let k = 0; k < 3; k++) rod("strut", [Math.cos(k * 2.094) * 0.27, Math.sin(k * 2.094) * 0.27, 0.205], [0, 0, 0.4], 0.004); cyl("strut", 0.018, 0.03, 0.05, [0, 0, 0.39], [H, 0, 0], 20);
    });
    for (const s of [-1, 1]) rod("strut", [s * 0.7, -0.68, -1.6], [s * 1.02, -1.02, -1.75], 0.011, 12), cyl("cloth", 0.028, 0.028, 0.15, [s * 1.05, -1.06, -1.765], [0.2, 0, s * 0.75], 20);
    // where the wings turn
    for (const s of [-1, 1]) cyl("strut", 0.12, 0.13, 0.07, [s * 0.79, 0.1, -0.75], [0, 0, H], 40), cyl("dark", 0.085, 0.085, 0.1, [s * 0.86, 0.1, -0.75], [0, 0, H], 32);
  });
  const body = y.done(new THREE.Group()), craft = new THREE.Group(), wings = [], envMap = orbitRoom(renderer, sun, V(0, 0, 1)), alarm = new THREE.MeshBasicMaterial({ color: 0x30ff70 });
  craft.add(body), crevices(body, phone ? 0.075 : 0.05);
  for (const s of [-1, 1]) {
    const w = yard();
    w.cyl("strut", 0.06, 0.06, 0.16, [s * 0.06, 0, 0], [0, 0, H], 28), w.box("strut", 0.09, 0.2, 0.09, [s * 0.16, 0, 0], null, 0.01);
    for (const e of [-1, 1]) w.rod("strut", [s * 0.17, e * 0.06, 0], [s * 0.6, e * 0.44, 0], 0.02, 14), w.cyl("strut", 0.032, 0.032, 0.09, [s * 0.6, e * 0.44, 0], null, 18);
    w.rod("strut", [s * 0.4, 0.26, 0], [s * 0.4, -0.26, 0], 0.013, 12), w.hose("cloth", [[s * 0.1, 0.03, 0.06], [s * 0.3, 0.12, 0.05], [s * 0.5, 0.2, 0.02], [s * 0.64, 0.25, -0.03]], 0.011, 24, 8);
    for (let k = 0; k < 2; k++) {
      const x = s * (1.17 + k * 1.15), W = 1.1, L = 1.2;
      w.box("carbon", W, L, 0.024, [x, 0, 0], null, 0.004), w.lay("cells", new THREE.PlaneGeometry(W - 0.07, L - 0.07), [x, 0, 0.0135], null, [W - 0.07, L - 0.07]);
      for (const e of [-1, 1]) w.box("strut", W + 0.012, 0.016, 0.034, [x, e * (L / 2), 0]), w.box("strut", 0.016, L + 0.012, 0.034, [x + e * (W / 2), 0, 0]);
      for (const a of [-1, 1]) for (const b of [-1, 1]) w.cyl("strut", 0.03, 0.03, 0.05, [x + a * 0.34, b * 0.4, 0], [H, 0, 0], 20), w.cyl("dark", 0.012, 0.012, 0.054, [x + a * 0.34, b * 0.4, 0], [H, 0, 0], 12);
      if (k) for (const e of [-0.42, 0, 0.42]) w.cyl("strut", 0.02, 0.02, 0.13, [s * 1.745, e, -0.012], null, 18), w.box("strut", 0.09, 0.05, 0.02, [s * 1.745, e, -0.02], null, 0.004);
      w.hose("dark", [[x - 0.5, 0.2, -0.022], [x - 0.2, 0.22, -0.024], [x + 0.2, 0.19, -0.024], [x + 0.55, 0.2, -0.022]], 0.008, 20, 7);
    }
    const arm = w.done(new THREE.Group());
    arm.position.set(s * 0.9, 0, -1.3), craft.add(arm), wings.push(arm);
  }
  craft.traverse((o) => { if (o.isMesh) (o.material.envMap = envMap), (o.material.envMapIntensity = 1.3); });
  for (const p of [[0.42, 0.78, -1.9], [-0.42, 0.78, -1.9], [0, -0.86, -0.66]]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 10), alarm); eye.position.set(...p), craft.add(eye); }
  return { craft, wings, alarm };
}

function arrival(scene, phone, renderer) {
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
  // a satellite with its telescopes turned to the sky; lit by the Sun and by the glow of the Earth, as out there
  const { craft, wings, alarm } = observatory(renderer, sun, phone);
  const lampGlow = flare(0.9, 0xffffff, 3); lampGlow.position.set(0, -0.92, -0.66), craft.add(lampGlow);
  craft.position.set(1.55, 3.0, 318), craft.rotation.set(0.08, -0.5, 1.2), craft.scale.setScalar(0.82);
  lamp.intensity = 2.2, lamp.position.copy(craft.position).addScaledVector(sun, 12), lamp.target.position.copy(craft.position), all.add(lamp.target);
  lamp.castShadow = true, lamp.shadow.mapSize.setScalar(phone ? 1024 : 4096), lamp.shadow.bias = -0.0006, lamp.shadow.normalBias = 0.012, lamp.shadow.radius = 2;
  Object.assign(lamp.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 5, far: 19 }), lamp.shadow.camera.updateProjectionMatrix();
  fill.position.set(0, 0, 1), fill.color.set(0x10141e), fill.groundColor.set(0x6d92d0), (fill.intensity = 2.6);
  const soft = new THREE.DirectionalLight(0xc9d8f2, 0.95); all.add(soft, soft.target); // a faint light from over the shoulder, so that the night side keeps its shapes
  const toSun = V(0, 0, 0), back_ = new THREE.Quaternion();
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
    fragmentShader: `uniform float uPower, uTime, uT; varying vec3 vP; ${FILM.replace(/uniform float uTime[^;]*;/, "")}
      void main() { float in_ = max(vP.z, 0.0), rim = smoothstep(0.75, 0.1, vP.z) * smoothstep(0.0, 0.16, vP.z), out_ = acos(clamp(vP.z, -1.0, 1.0)) / 1.571, front = exp(-pow((out_ - uT * 0.32) / 0.16, 2.0)), veil_ = film4(vP * 5.0 + vec3(0.0, uTime * 0.05, 0.0));
        gl_FragColor = vec4((vec3(0.16, 0.34, 1.15) * (0.06 * in_ + 0.85 * rim + 0.42 * front * smoothstep(0.0, 0.1, vP.z)) * (0.55 + 0.9 * veil_) + vec3(0.35, 0.65, 1.2) * front * 0.22 * veil_ * smoothstep(0.0, 0.1, vP.z)) * uPower, 1.0); }`,
  }));
  all.add(rain, air);
  let facing = 0;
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
          float body = exp(-off * off * 0.55) * 0.8 + 0.22 * exp(-abs(off) * 0.3); body *= smoothstep(0.2, 0.05, abs(r - 1.0));
          gl_FragColor = vec4(uColour * body * (0.1 + 1.5 * smoothstep(0.34, 0.7, dust)) * (0.75 + 0.45 * fine + 0.25 * dots) * uGain, 1.0);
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
      rain.visible = false, air.visible = hit > 0.01 && go < 1;
      earth.userData.uniforms.uTurn.value = now * 0.0004;
      const red = t > 40.9, blink = red ? (Math.sin(now * 9) > -0.2 ? 1 : 0.1) : 0.7;
      alarm.color.setRGB(...(red ? [2.4 * blink, 0.12 * blink, 0.06 * blink] : [0.1, 1, 0.35])), lampGlow.material.color.setRGB(...(red ? [1, 0.12, 0.05] : [0.1, 0.8, 0.3])), lampGlow.material.opacity = blink;
      for (const { s, d, own } of others) { const on = t > 41.2 + (R * 1.4 - d.z) / 341 + own * 0.5; s.material.color.setRGB(...(on ? [1, 0.16, 0.08] : [0.75, 0.85, 1])), s.material.opacity = on ? (Math.sin(now * (6 + own * 5) + own * 9) > 0 ? 1 : 0.15) : 0.45, s.scale.setScalar(on ? 7 : 3.4), s.visible = go < 0.9; }
      craft.rotation.y = -0.5 + Math.sin(now * 0.11) * 0.22;
      toSun.copy(sun).applyQuaternion(back_.setFromEuler(craft.rotation).invert()), wings.forEach((w) => (w.rotation.x = Math.atan2(-toSun.y, toSun.z))); // turned to the Sun
      // the rings: days in seconds
      const days = Math.max(0, Math.min(t, 74) - 52.4) * 0.42 + 0.8 * ease(t, 73, 84);
      for (const { ring, far, depth } of halos) { const angle = 0.043 * Math.sqrt(days / far) * (tall ? 1 : 1.25), size = Math.max(1e-3, Math.tan(angle) * depth); ring.scale.set(size, size, 1), ring.material.uniforms.uSize.value = angle * 22, ring.material.uniforms.uGain.value = ease(days, 0.15, 1.2) * (0.95 - 0.03 * Math.min(12, days)), ring.visible = days > 0.02; }
      glowAt.scale.setScalar(26 + 120 * Math.exp(-Math.max(0, t - 52) * 0.5)), glowAt.material.opacity = ease(t, 50, 52);
      // the eye: it circles the satellite, which stays in the middle of the picture; it stops behind it, facing where the light came from,
      // and once the story is told it goes on circling
      const hub = craft.position, slim = cam.aspect < 0.6, after = Math.max(0, t - 76), on = after - 4 * (1 - Math.exp(-after / 4)), calm = ease(t, 76, 84);
      const turn = 3 * Math.PI * ease(t, 39.4, 55.4) + ease(t, 55, 60) * Math.sin((t - 55) * 0.17) * 0.07 * (1 - calm) + on * 0.17;
      const first = V(-1.55, -3, 12), last = V((hub.x - from.x) * (slim ? 0.68 : 1), from.y - hub.y, hub.z - from.z).multiplyScalar(1 - (slim ? 0.25 : 0.42) * calm);
      const off = first.lerp(last, go).multiplyScalar(1 - (slim ? 0.32 : 0.5) * ease(t, 37.6, 42) * (1 - go)).applyAxisAngle(V(0, 1, 0), turn);
      off.y += off.length() * (0.42 * Math.sin((t - 41) * 0.55) * ease(t, 41, 43) * (1 - go) + 0.3 * Math.sin(on * 0.13) * calm);
      cam.position.copy(hub).add(off), soft.target.position.copy(hub), soft.position.copy(cam.position).addScaledVector(V(0, 1, 0), 5).addScaledVector(V(off.z, 0, -off.x).normalize(), -6);
      lens(cam, (tall ? 62 : 44) - 10 * ease(t, 55, 74) * (1 - calm));
      const toHub = hub.clone().sub(cam.position).normalize();
      cam.lookAt(cam.position.clone().addScaledVector(toHub.lerp(V(0, 0, 1), ease(t, 51, 56) * (1 - calm) * 0.77).normalize(), 12));
      facing = go;
    },
    pivot: () => craft.position,
    // the rings stay round the line of sight to the source, however the eye moves (it is endlessly far away)
    draw(cam) {
      const ex = from.x + (cam.position.x - from.x) * facing, ey = from.y + (cam.position.y - from.y) * facing, ez = (cam.position.z - from.z) * facing;
      for (const { ring, depth } of halos) ring.position.set(ex, ey, from.z + ez + depth);
      glowAt.position.set(ex, ey, from.z + ez + 560);
    },
  };
}

// ---- the brightest gamma-ray burst
export const gammaburst = {
  id: "gammaburst", watch: true, brisk: 2.2, runsOn: true, period: 74, exposure: 1,
  shots: [{ t: 2, len: 9 }, { t: 14, len: 8 }, { t: 25, len: 8 }, { t: 40, len: 9 }],
  text: {
    de: { title: "GRB 221009A: Der hellste Blitz", story: [[0, "Der letzte Tag", "Ein Riesenstern steht vor seinem Ende. Millionen Jahre hat er gebrannt. Heute ist der Brennstoff leer."], [12, "Das Herz bricht", "In weniger als einer Sekunde stürzt der Kern in sich zusammen. Wo er war, sitzt jetzt ein Schwarzes Loch."], [24.2, "Die Lanzen", "Zwei Strahlen bohren sich durch den Stern, fast so schnell wie das Licht. Dann zerreißt es ihn."], [38, "9. Oktober 2022", "Nach rund zwei Milliarden Jahren Reise trifft der Strahl die Erde, über Indien, in der Abenddämmerung. Satelliten sind geblendet, sogar Blitzmelder schlagen an."], [51.4, "Ringe im Dunkeln", "Tage später wachsen Ringe um die Stelle. Staub in unserer Milchstraße lenkt einen Rest des Blitzes zu uns um."], [62.5, "Einmal in 10.000 Jahren", "So selten ist ein so heller Blitz. Die Szene ist nachgestellt, die Ringe aber wurden wirklich fotografiert."]] },
    en: { title: "GRB 221009A: the brightest flash", story: [[0, "The last day", "A giant star is facing its end. It has burned for millions of years. Today the fuel is gone."], [12, "The heart gives way", "In less than a second the core falls in on itself. Where it was, a black hole now sits."], [24.2, "The lances", "Two jets drill through the star, almost as fast as light. Then it is torn apart."], [38, "9 October 2022", "After some two billion years on its way the beam hits Earth, over India, at dusk. Satellites are blinded, even lightning detectors go off."], [51.4, "Rings in the dark", "Days later rings grow round the spot. Dust in our own Milky Way turns a remnant of the flash our way."], [62.5, "Once in 10,000 years", "That is how rare a flash this bright is. The scene is re-enacted, but the rings really were photographed."]] },
  },
  build(ctx) {
    const { scene, phone, quiet } = ctx, noiseOf = sounds(quiet), random = rand(221), OUT = 24.6, FALL = 17.2;
    const sky1 = stars(phone ? 3500 : 6000, 900);
    scene.add(sky1);
    const axis = V(0.34, 0.9, 0.26).normalize();
    const star = new THREE.Mesh(new THREE.SphereGeometry(1, 180, 120), giant()), ring_ = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), crown()), halo = flare(11, 0x7ab0ff, 5), flash = flare(1, 0xf4f8ff, 8);
    ring_.frustumCulled = false, scene.add(star, ring_, halo, flash);
    // one picture made of rays: the torn star with its gaps and clots, and the two jets, which shine because they plough through the gas the star
    // has shed before. Each jet is soft light without any skin; the one that comes towards us is brighter, as its speed demands
    const cloud = rays(ctx.renderer, scene, `uniform float uR, uAge, uOn, uBorn, uBody; uniform vec3 uAxis;
      vec3 beam(vec3 eye, vec3 way, vec3 along, float dither, out float where) {
        float c = dot(way, along), den = max(1.0 - c * c, 0.004), d = dot(way, eye), e = dot(along, eye), long_ = uAge * 17.0, s0 = clamp((e - c * d) / den, 0.0, long_ + 2.0);
        where = max(dot(along * s0 - eye, way), 0.0);
        float wide = 0.16 + 0.052 * s0, gone = length(eye + way * where - along * s0); if (gone > wide * 7.0 + 0.6) return vec3(0.0);
        float span = min(wide * 3.4 / sqrt(den), 26.0), from = max(where - span, 0.05), dt = (where + span - from) / ${phone ? 12 : 20}.0, t = from + dt * dither; vec3 sum = vec3(0.0);
        for (int i = 0; i < ${phone ? 12 : 20}; i++) {
          vec3 p = eye + way * t; float s = dot(p, along); vec3 off = p - along * s; float w = 0.16 + 0.052 * max(s, 0.0), r = length(off) / w;
          vec3 q = vec3(off.x, off.y, off.z) / w * 0.9 + along * (s * 0.42 - uTime * 7.0);
          float rag = noise(q * 1.3) - 0.5, n = film4(q * 1.9 + 7.0); r = max(r + rag * 0.75 * smoothstep(0.3, 1.4, r), 0.0);
          float knot = 0.55 + 0.9 * smoothstep(0.35, 0.8, noise(vec3(s * 0.55 - uTime * 5.0, 3.0, 9.0)));
          float core = exp(-r * r * 9.0), sheath = exp(-r * r * 1.5) * smoothstep(0.25, 0.85, n), haze = exp(-r * 1.9) * 0.10;
          float on = smoothstep(0.0, 0.8, s) * smoothstep(long_ + 1.0, long_ - 2.5, s) * exp(-s * 0.030);
          on *= 1.0 + 1.6 * exp(-pow((s - long_ + 2.0) / 2.2, 2.0));
          sum += (vec3(1.5, 1.65, 2.0) * core * knot * 2.6 + vec3(0.30, 0.48, 1.35) * sheath * 0.85 + vec3(0.30, 0.42, 1.0) * haze) * on * dt / w;
          t += dt;
        }
        return sum * clamp(pow(1.0 / (1.0 + 0.62 * c), 2.2), 0.28, 4.0) * (0.25 + 0.95 * exp(-uAge * 0.15));
      }
      vec4 look(vec3 eye, vec3 way, float dither) {
        if (uOn < 0.5) return vec4(0.0, 0.0, 0.0, 1.0);
        float t1, t2; vec3 j1 = beam(eye, way, uAxis, dither, t1), j2 = beam(eye, way, -uAxis, dither, t2);
        float b = dot(eye, way), hb = b * b - dot(eye, eye) + uBody * uBody, l1 = 1.0, l2 = 1.0; if (uBody > 0.0 && hb > 0.0) { float s = -b - sqrt(hb); if (t1 > s) l1 = 0.0; if (t2 > s) l2 = 0.0; }
        vec3 sum = vec3(0.0); float left = 1.0, out_ = uR * 1.7, h = b * b - dot(eye, eye) + out_ * out_;
        if (uBorn > 0.0 && h > 0.0) {
          h = sqrt(h); float t = max(-b - h, 0.0), far = -b + h, dt = (far - t) / ${phone ? 36 : 58}.0; t += dt * dither; float cool = exp(-uAge * 0.13);
          for (int i = 0; i < ${phone ? 36 : 58}; i++) {
            if (t > far || left < 0.02) break;
            vec3 p = eye + way * t; float r = length(p); vec3 d = p / max(r, 1e-4); float pole = pow(abs(dot(d, uAxis)), 5.0), x = r / uR;
            // how far it has come: some pieces were thrown much further than others
            vec3 w = vec3(noise(d * 2.1 + 3.0), noise(d * 2.1 + 11.0), noise(d * 2.1 + 23.0)) - 0.5; float big = film4(d * 1.7 + w * 1.5 + 5.0), finger = film4(d * 4.6 + w * 2.0);
            float reach = min(0.34 + 1.05 * smoothstep(0.25, 0.75, big) + 0.55 * smoothstep(0.45, 0.8, finger) + 0.45 * pole, 1.65), k = x / reach;
            if (k < 1.0) {
              vec3 g = p / uR * 2.7 + w * 1.8 - d * uAge * 0.12, turb = vec3(noise(g * 1.6), noise(g * 1.6 + 9.0), noise(g * 1.6 + 17.0)) - 0.5; g += turb * 0.7;
              float hole = smoothstep(0.36, 0.60, film4(g * 0.85 + 20.0)), body = film5(g * 1.7), rim = smoothstep(1.0, 0.62, k), vein = pow(ridge(g * 2.1 + turb * 1.2), 5.0) * smoothstep(1.0, 0.75, k), clot = smoothstep(0.50, 0.68, film4(g * 2.3 + 11.0));
              float dens = rim * smoothstep(0.05, 0.45, x) * (0.06 + hole) * max(body * 3.0 - 1.15 + vein * 0.9, 0.0) * (1.0 - 0.75 * pole) * (1.0 + clot * 1.6) * uBorn;
              float a = 1.0 - exp(-dens * dt * 7.5 / uR), hot = clamp(cool * 1.15 + vein * 0.35 + (body - 0.5) * 0.8 - k * 0.80 + 0.12, 0.0, 1.0);
              vec3 col = mix(vec3(0.20, 0.018, 0.014), vec3(1.05, 0.22, 0.05), smoothstep(0.0, 0.32, hot)); col = mix(col, vec3(1.7, 0.85, 0.32), smoothstep(0.28, 0.58, hot)); col = mix(col, vec3(1.7, 1.75, 2.0), smoothstep(0.60, 1.0, hot));
              sum += left * a * col * (0.42 + 1.5 * vein + 0.5 * hot) * (1.0 - clot * 0.86); left *= 1.0 - a * 0.92;
            }
            // the furnace within, seen through the gaps
            sum += left * vec3(0.75, 0.95, 1.6) * exp(-x * x * 26.0) * cool * 1.5 * dt / uR * uBorn;
            t += dt; if (t < t1) l1 = min(l1, left); if (t < t2) l2 = min(l2, left);
          }
        }
        return vec4(sum + j1 * l1 + j2 * l2, left);
      }`, { uR: { value: 3 }, uAge: { value: 0 }, uOn: { value: 0 }, uBorn: { value: 0 }, uBody: { value: 0 }, uAxis: { value: axis } }, { scale: phone ? 0.55 : 0.68, stars: 4, soft: true });
    const wind = billows(scene, phone ? 100 : 170, { sun: V(0, 0, 0.1), sunColour: 0x0a1020, sky: 0x101828, below: 0x0c1018, soft: 2 });
    wind.uniforms.uFire.value.set(0, 0, 0);
    wind.all.forEach((o) => { const a = random() * 6.2832, b = Math.acos(random() * 2 - 1); Object.assign(o, { d: V(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)), q: random(), e: random(), r: 0.35, g: 0.6, b: 1.1 }); });
    const white = veil(0xf6f9ff), black = veil(0);
    scene.add(white, black);
    const near = arrival(scene, phone, ctx.renderer);
    const HIT = 37.6;
    let glow = 0, dark = 0, arrived = false, warm = false; // warm: the big picture is made ready once at the start, so that nothing halts when the star bursts
    const clicks = Array.from({ length: 70 }, () => 40.9 + random() ** 2.2 * 9);
    return {
      bloom: [0.5, 0.6, 0.8],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1, age = Math.max(0, t - OUT), fall = ease(t, FALL, FALL + 0.7);
        star.material.uniforms.uTime.value = now;
        // breathing heavily; then the inside is gone, the light sinks and the skin sags
        const there = t > HIT + 0.05;
        arrived = there, near.show(there), sky1.visible = !there;
        dark = ease(t, FALL + 4.4, FALL + 5.4) * (t < OUT ? 1 : 0); // a last black, silent second before it breaks out
        if (there) {
          for (const o of [star, ring_, halo, flash, cloud.mesh, wind.mesh]) o.visible = false;
          cloud.uniforms.uOn.value = 0;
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
        ring_.scale.setScalar(size), ring_.visible = star.visible, ring_.material.uniforms.uTime.value = now, ring_.material.uniforms.uPower.value = 1 - fall * 0.8;
        star.material.uniforms.uDim.value = fall * 0.8, star.material.uniforms.uPower.value = 1 + (t > FALL && t < OUT ? 0.4 * ease(t, FALL + 3, OUT) * Math.sin(now * 23) : 0);
        halo.scale.setScalar(24), halo.material.opacity = (1 - fall * 0.75) * (1 - ease(age, 0, 1));
        cloud.mesh.visible = age > 0, cloud.uniforms.uOn.value = age > 0 ? 1 : 0, cloud.uniforms.uBorn.value = ease(age, 0.35, 0.9), cloud.uniforms.uBody.value = star.visible ? size : 0, cloud.uniforms.uAge.value = age, cloud.uniforms.uR.value = 2.4 + Math.max(0, age - 0.6) * 0.95;
        flash.visible = age > 0, flash.scale.setScalar(46 * Math.exp(-age * 1.1) + 12 * Math.exp(-age * 0.06));
        wind.uniforms.uFirePower.value = 0.5 * (1 - fall * 0.7) + 3 * Math.exp(-age * 0.4) * (age > 0 ? 1 : 0);
        for (const o of wind.all) {
          const k = (o.q + now * 0.02) % 1, r = 5 + k * 24; o.x = o.d.x * r, o.y = o.d.y * r, o.z = o.d.z * r, o.size = 1.4 + k * 7;
          const d = Math.hypot(o.x - cam.position.x, o.y - cam.position.y, o.z - cam.position.z); o.alpha = Math.sin(k * 3.14) * 0.2 * ease(d, o.size * 1.4, o.size * 4);
        }
        wind.done(cam);
        // round the star; at the end into the line of the jet, until it hits us
        const a = track(t, [[0, 1.2], [23, 0.55], [33, 0.05]]), d = track(t, [[0, tall ? 9.5 : 7], [14, tall ? 8 : 6], [22, tall ? 9 : 6.6], [28, tall ? 30 : 21], [34, tall ? 36 : 26], [37.6, 30], [54, 44]]);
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
      pivot: () => (arrived ? near.pivot() : null),
      draw: (t, cam) => (arrived && near.draw(cam), hang(white, cam, glow), hang(black, cam, dark), (cloud.mesh.visible || !warm) && ((warm = true), cloud.draw(t, cam))),
      dispose: () => (noiseOf.stop(), cloud.dispose()),
    };
  },
};

// ---- the first stars
// the birth of a star: a cloud of hydrogen and helium turns, falls together, flattens, and glows ever hotter at its heart
const BIRTH = (n) => `uniform float uFall, uGone, uAt;
  vec4 look(vec3 eye, vec3 way, float dither) {
    float b = dot(eye, way), h = b * b - dot(eye, eye) + 56.0; if (h < 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
    h = sqrt(h); float t = max(-b - h, 0.05), far = -b + h, dt = (far - t) / ${n}.0, left = 1.0, heat = pow(uFall, 2.4); t += dt * dither; vec3 sum = vec3(0.0);
    bool past = false; float tc = max(-b, 0.0), rc = length(eye + way * tc);
    for (int i = 0; i < ${n}; i++) {
      if (t > far || left < 0.02) break;
      if (!past && t > tc) { past = true; sum += left * heat * (vec3(1.0, 0.36, 0.10) * 0.55 * exp(-rc * 3.6) + vec3(1.6, 0.95, 0.45) * exp(-rc * rc * 26.0) * 1.6 + vec3(2.0, 1.9, 1.8) * exp(-rc * rc * 190.0) * 2.4) * (1.0 - smoothstep(0.0, 0.6, uGone)); }
      vec3 p = eye + way * t; float r = length(p), a = uAt * 0.62 / (0.42 + r * r * 0.22), ca = cos(a), sa = sin(a);
      vec3 q = vec3(ca * p.x - sa * p.z, p.y * mix(1.0, 2.4, uFall * exp(-r * 0.45)), sa * p.x + ca * p.z) * (1.0 + 0.9 * uFall);
      vec3 w = vec3(noise(q * 0.55), noise(q * 0.55 + 9.0), noise(q * 0.55 + 21.0)) - 0.5; vec3 g = q * 0.62 + w * 1.5;
      float body = film5(g), web = pow(ridge(g * 1.5 + w * 1.6), 4.0), lane = film4(g * 1.9 + 13.0), env = exp(-pow(r / mix(4.6, 2.5, uFall), 2.0));
      float disc = exp(-pow(p.y / (0.06 + 0.11 * r), 2.0)) * exp(-r * 1.15) * uFall * uFall * smoothstep(0.30, 0.72, lane) * 3.0;
      float dens = env * max(body * 3.4 - 1.62 + web * 0.9, 0.0) * (0.55 + 1.3 * uFall) + disc; dens *= smoothstep(uGone - 0.7, uGone + 0.7, r + 0.7 * step(uGone, 0.001));
      float hold = exp(-dens * dt * 1.5), glow = heat * 1.15 / (0.12 + r * r * 1.1) * max(1.5 - lane * 1.7, 0.1), lit = glow + 0.05 * uFall;
      vec3 col = mix(vec3(0.10, 0.012, 0.010), vec3(0.95, 0.22, 0.045), smoothstep(0.02, 0.45, lit)); col = mix(col, vec3(1.7, 0.95, 0.40), smoothstep(0.4, 1.5, lit)); col *= min(lit, 1.7) * 0.9;
      col += mix(vec3(0.004, 0.012, 0.045), vec3(0.030, 0.060, 0.15), web + 0.5 * body) * 0.85; // cold gas, only just to be seen
      sum += left * (1.0 - hold) * col; left *= hold; t += dt;
    }
    return vec4(sum, left);
  }`;
// the death of such a giant: no black hole, no rest; gold, copper and a thin skin of blue-green oxygen fly apart
const SCATTER = (n) => `uniform float uR, uAge, uFade;
  vec4 look(vec3 eye, vec3 way, float dither) {
    float out_ = uR * 1.6, b = dot(eye, way), h = b * b - dot(eye, eye) + out_ * out_; if (h < 0.0 || uFade <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
    h = sqrt(h); float t = max(-b - h, 0.05), far = -b + h, dt = (far - t) / ${n}.0, left = 1.0, cool = exp(-uAge * 0.17); t += dt * dither; vec3 sum = vec3(0.0);
    for (int i = 0; i < ${n}; i++) {
      if (t > far || left < 0.02) break;
      vec3 p = eye + way * t; float r = length(p), x = r / uR; vec3 d = p / max(r, 1e-4);
      vec3 w = vec3(noise(d * 2.3 + 31.0), noise(d * 2.3 + 43.0), noise(d * 2.3 + 57.0)) - 0.5; float reach = min(0.55 + 0.85 * smoothstep(0.25, 0.75, film4(d * 2.0 + w * 1.6 + 60.0)) + 0.35 * smoothstep(0.45, 0.8, film4(d * 5.2 + w * 2.0 + 3.0)), 1.55), k = x / reach;
      if (k < 1.0) {
        vec3 g = p / uR * 3.1 + w * 1.9 - d * uAge * 0.09, turb = vec3(noise(g * 1.7), noise(g * 1.7 + 9.0), noise(g * 1.7 + 17.0)) - 0.5; g += turb * 0.75;
        float hole = smoothstep(0.38, 0.62, film4(g * 0.9 + 20.0)), body = film5(g * 1.8), vein = pow(ridge(g * 2.0 + turb), 5.0), clot = smoothstep(0.52, 0.70, film4(g * 2.4 + 11.0));
        float dens = smoothstep(1.0, 0.7, k) * smoothstep(0.15, 0.75, x) * (0.05 + hole) * max(body * 3.0 - 1.2 + vein, 0.0) * (1.0 + clot) * uFade, a = 1.0 - exp(-dens * dt * 6.0 / uR);
        float hot = clamp(cool * 1.1 + vein * 0.3 + (body - 0.5) * 0.9 - k * 0.75, 0.0, 1.0);
        vec3 col = mix(vec3(0.16, 0.045, 0.018), vec3(0.95, 0.36, 0.07), smoothstep(0.0, 0.35, hot)); col = mix(col, vec3(1.65, 1.08, 0.36), smoothstep(0.3, 0.62, hot)); col = mix(col, vec3(1.9, 1.75, 1.45), smoothstep(0.65, 1.0, hot));
        col = mix(col, vec3(0.10, 0.62, 0.66) * (0.4 + 1.1 * vein), smoothstep(0.72, 0.98, k) * 0.75);
        sum += left * a * col * (0.16 + 1.0 * vein + 0.22 * hot) * (1.0 - clot * 0.85); left *= 1.0 - a * 0.85;
      }
      sum += left * vec3(1.5, 1.05, 0.55) * exp(-x * x * 30.0) * cool * cool * dt / uR * uFade;
      t += dt;
    }
    return vec4(sum, left);
  }`;
// grains of light in space. own: birth, size in the world, strength; way: where a grain flies (0: it stays)
function grains(scene, renderer, list, { fly = false, order = 8, soft = 0.0 } = {}) {
  const n = list.length, at = new Float32Array(n * 3), own = new Float32Array(n * 3), tint = new Float32Array(n * 3);
  list.forEach((g, i) => (at.set(g.at, i * 3), own.set([g.born ?? 0, g.size, g.power ?? 1], i * 3), tint.set(g.tint, i * 3)));
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.BufferAttribute(at, 3)), shape.setAttribute("own", new THREE.BufferAttribute(own, 3)), shape.setAttribute("tint", new THREE.BufferAttribute(tint, 3));
  const m = new THREE.ShaderMaterial({
    uniforms: { uAt: { value: 0 }, uTall: { value: 900 }, uPower: { value: 1 }, uNoise: { value: filmNoise() } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 own, tint; uniform float uAt, uTall, uPower; varying vec3 vTone; ${FILM.replace(/uniform float uTime[^;]*;/, "")}
      void main() {
        vec3 p = position; float on = smoothstep(own.x, own.x + 0.9, uAt);
        ${fly ? "float go = 1.0 - exp(-uAt * 0.20), l = length(p); vec3 d = p / l; p = d * (l * go + uAt * 0.03) + (vec3(noise(d * 6.0 + uAt * 0.05), noise(d * 6.0 + 9.0 + uAt * 0.05), noise(d * 6.0 + 17.0 + uAt * 0.05)) - 0.5) * l * go * 0.5; on = smoothstep(0.0, 0.25, uAt);" : ""}
        vec4 v = modelViewMatrix * vec4(p, 1.0); float far = max(-v.z, 0.01), px = own.y * projectionMatrix[1][1] * uTall * 0.5 / far, big = clamp(px, 1.6, uTall * 0.55);
        vTone = tint * own.z * uPower * on * min(px * px / (big * big) * 2.2, 1.0) * smoothstep(0.12, 0.9, far) * (1.0 - smoothstep(uTall * 0.2, uTall * 0.5, px));
        gl_PointSize = big; gl_Position = projectionMatrix * v; if (max(vTone.r, vTone.b) < 0.0015) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // (not born yet, or too faint: not drawn at all)
      }`,
    fragmentShader: `varying vec3 vTone; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; gl_FragColor = vec4(vTone * ${soft ? "pow(1.0 - r, 2.5)" : "(exp(-r * 9.0) * 1.5 + 0.25 * pow(1.0 - r, 3.0))"}, 1.0); }`,
  });
  const mesh = new THREE.Points(shape, m);
  mesh.frustumCulled = false, mesh.renderOrder = order, scene.add(mesh);
  return { mesh, u: m.uniforms };
}
// The fog of the young universe stands still, so it is reckoned once into a block of little cubes. After that every step of a ray asks the block
// instead of thirty layers of noise. r: how thick, g: fine tatters (used again, smaller), b: how ragged the edge of a cave is
const BLOCK = 15;
function fogBlock(renderer, n) {
  const box = new THREE.WebGL3DRenderTarget(n, n, n, { depthBuffer: false }), t = box.texture;
  t.format = THREE.RGBAFormat, t.minFilter = t.magFilter = THREE.LinearFilter, t.wrapS = t.wrapT = t.wrapR = THREE.MirroredRepeatWrapping, t.generateMipmaps = false;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uNoise: { value: filmNoise() }, uZ: { value: 0 } }, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 vS; void main() { vS = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `uniform float uZ; varying vec2 vS; ${FILM}
      float gas(vec3 p) { vec3 w = vec3(noise(p * 0.3), noise(p * 0.3 + 9.0), noise(p * 0.3 + 21.0)) - 0.5; vec3 q = p * 0.42 + w * 2.2; float web = pow(ridge(q * 0.9 + w * 2.0), 3.0) * 0.34 + pow(ridge(q * 2.3 + w * 3.0 + 5.0), 5.0) * 0.26; return smoothstep(0.4, 0.84, film5(q) * 0.66 + web); }
      void main() { vec3 p = (vec3(vS, uZ) * 2.0 - 1.0) * ${BLOCK}.0 + vec3(0.0, 0.0, -3.0); gl_FragColor = vec4(gas(p), film4(p * 0.95 + 7.0), 0.5 + ((noise(p * 0.75) - 0.5) * 1.6 + (noise(p * 1.9 + 4.0) - 0.5) * 0.7) / 2.4, 1.0); }`,
  }));
  sheet.frustumCulled = false;
  const room = new THREE.Scene(), eye = new THREE.Camera(), before = renderer.getRenderTarget(); room.add(sheet);
  for (let z = 0; z < n; z++) (sheet.material.uniforms.uZ.value = (z + 0.5) / n), renderer.setRenderTarget(box, z), renderer.render(room, eye);
  renderer.setRenderTarget(before), sheet.geometry.dispose(), sheet.material.dispose();
  return box;
}
// a young galaxy from close by: a thick, ragged, turning disc of gas. It shines by what is in it: the golden heart and ten nurseries (uKnot: place in the
// disc and strength), each a cave of blue-white light with a rose skin where its stars make the hydrogen glow; dust stands dark before it
const YOUNG = (n) => `uniform mat3 uTilt; uniform vec3 uCore; uniform float uOn; uniform vec4 uKnot[10];
  vec4 look(vec3 eye0, vec3 way0, float dither) {
    vec3 eye = uTilt * (eye0 - uCore), way = uTilt * way0; float b = dot(eye, way), h = b * b - dot(eye, eye) + 196.0; if (h < 0.0 || uOn <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
    h = sqrt(h); float t = max(-b - h, 0.1), far = -b + h; if (far < 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
    if (abs(way.y) > 1e-3) { float a = (-2.8 - eye.y) / way.y, c = (2.8 - eye.y) / way.y; t = max(t, min(a, c)); far = min(far, max(a, c)); } if (far <= t) return vec4(0.0, 0.0, 0.0, 1.0);
    float dt = (far - t) / ${n}.0, left = 1.0; t += dt * dither; vec3 sum = vec3(0.0);
    for (int i = 0; i < ${n}; i++) {
      if (left < 0.03) break;
      vec3 p = eye + way * t; float r = length(p.xz), a = 1.6 * log(1.0 + r * 0.55), ca = cos(a), sa = sin(a); vec3 q = vec3(ca * p.x - sa * p.z, p.y * 1.5, sa * p.x + ca * p.z);
      float disc = exp(-r / 6.0) * exp(-pow(p.y / (0.42 + 0.085 * r), 2.0)) * smoothstep(13.5, 8.0, r), heart = 1.0 / (0.06 + dot(p, p) * 0.9);
      if (disc > 0.004) {
        vec3 w = vec3(noise(q * 0.34), noise(q * 0.34 + 9.0), noise(q * 0.34 + 21.0)) - 0.5, g = q * 0.55 + w * 1.9; float body = film5(g), web = pow(ridge(g * 1.4 + w), 4.0), fine = film4(g * 5.2 + w * 2.0), lane = smoothstep(0.44, 0.62, film4(g * 1.7 + 31.0) * 0.72 + fine * 0.30);
        float d = disc * max(body * 4.4 - 2.35 + web * 1.0 + fine * 1.5, 0.0) * (0.25 + 1.7 * smoothstep(0.32, 0.62, noise(q * 0.21 + 40.0)));
        vec3 light = mix(vec3(0.10, 0.22, 0.66), vec3(0.55, 0.62, 0.95), 0.55 * web + 0.25 * body) * (0.45 + 1.5 * web) * (0.35 + 0.9 * exp(-r * 0.22)) + vec3(1.7, 0.86, 0.30) * (heart * 0.14 + 0.34 * exp(-r * 0.62));
        float rag = (body - 0.5) * 3.4 + (web - 0.3) * 1.2;
        for (int k = 0; k < 10; k++) {
          vec3 to = p - uKnot[k].xyz; float R = 0.42 * uKnot[k].w, l = length(to), e = l - R - rag * R; if (l > 3.2) continue;
          float skin = exp(-pow(e / (0.22 + 0.25 * R), 2.0)); d *= 1.0 - 0.6 * smoothstep(0.2, -0.3, e); d += disc * skin * 0.9 * web;
          light += uKnot[k].w * (vec3(1.45, 0.24, 0.30) * skin * (0.25 + 1.5 * web) * exp(-l * l * 0.9) * 1.7 + vec3(0.36, 0.66, 1.6) * 0.30 / (0.16 + l * l * 1.3) * smoothstep(3.2, 1.2, l));
        }
        float hold = exp(-d * dt * (1.0 + 5.5 * lane)); sum += left * (1.0 - hold) * light * (1.0 - 0.95 * lane) * 1.18; left *= hold;
      }
      sum += left * vec3(1.6, 0.90, 0.36) * pow(heart, 1.5) * dt * 0.012; // the glow of the crowded heart itself
      t += dt;
    }
    sum *= 0.30 + 1.05 * min(sum, vec3(0.80)); // deep shadows, bright lights
    return vec4(sum * uOn, mix(1.0, left, uOn));
  }`;
// the flight: seconds, then where the eye stands (EYE) and what it looks at (AIM). Round the falling cloud, close to the star, back,
// then in between the others while they light up, and round again to the first one, before it dies
const EYE = [[0, -9.1, 3.6, -1.2], [5.5, -6.6, 2.8, 1.6], [10.8, -3.6, 1.9, 2.6], [12.4, -2.7, 1.4, 2.5], [15.8, -1.0, 0.16, 1.45], [19, -0.55, 0.1, 1.5], [23, 0.2, 0.8, 6.0], [26.5, 2.2, 0.5, 2.2], [29.5, 1.6, -0.3, -2.8], [32.5, -1.7, -0.1, -5.4], [35, -3.8, 0.5, -4.7], [37.4, -4.0, 0.6, -3.1], [40, -4.5, 0.7, -3.5], [46, -6, 0.9, -4.7]];
const AIM = [[0, 0, 0, 0], [20.6, 0, 0, 0], [21, 0, 0, 0], [24.5, 0.5, 0, -3], [28, -2, 0, -9], [30.5, -5.5, 0.4, -8], [32.8, -6.5, 0.4, -2.5], [34.6, -2.2, 0.1, -0.4], [36, 0, 0, 0], [36.4, 0, 0, 0], [60, 0, 0, 0]];
const FIRST = [[0, 0, 0, 11.5, 1.25], [4.6, 1.5, -3.4, 18.5, 1], [-4.4, -1.7, -2.6, 21, 1.1], [1.9, -3.8, -5.2, 23.4, 0.85], [-2.7, 3.7, -6, 25.4, 1], [6.3, -2.5, -9, 27.4, 1.15], [-7, 1.7, -9.4, 29, 1]];
export const firststars = {
  id: "firststars", watch: true, brisk: 2.2, runsOn: true, period: 62, exposure: 1,
  shots: [{ t: 3, len: 8 }, { t: 14.5, len: 5 }, { t: 26, len: 9 }, { t: 39, len: 10 }],
  text: {
    de: { title: "Die ersten Sterne", story: [[0, "Vor dem ersten Licht", "Über hundert Millionen Jahre nach dem Urknall. Kein Stern. Kein Licht. Nur kaltes Gas. Doch hier zieht sich etwas zusammen."], [11.5, "Er erwacht", "Der erste Stern! Ein blauer Riese, vielleicht hundertmal so schwer wie die Sonne."], [22.3, "Die Nacht zerbricht", "Überall gehen jetzt Sterne an. Ihr Licht frisst sich durch den Nebel. Die lange Nacht geht zu Ende."], [37, "Sein letzter Augenblick", "Wer so hell brennt, lebt nicht lange. Er zerreißt und schleudert Sternenstaub ins All. Aus solchem Staub sind auch wir."], [49, "Der Anfang von allem", "Immer mehr Sterne finden zusammen: die ersten Galaxien. Das Webb-Teleskop hat starke Hinweise auf die ersten Sterne gefunden. Dieses Bild ist berechnet, nicht fotografiert."]] },
    en: { title: "The first stars", story: [[0, "Before the first light", "More than a hundred million years after the Big Bang. No star. No light. Only cold gas. But here something is drawing together."], [11.5, "It awakes", "The first star! A blue giant, perhaps a hundred times as heavy as the Sun."], [22.3, "The night breaks", "Now stars light up everywhere. Their light eats its way through the fog. The long night is ending."], [37, "Its last moment", "Whoever burns this bright does not live long. It tears apart and flings stardust into space. We too are made of such dust."], [49, "The beginning of everything", "More and more stars come together: the first galaxies. The Webb telescope has found strong hints of the first stars. This picture is calculated, not photographed."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx, noiseOf = sounds(quiet), random = rand(1), n = phone ? 36 : 42;
    const places = FIRST.map(([x, y, z]) => new THREE.Vector4(x, y, z, 0)), power = FIRST.map(() => 0);
    const block = fogBlock(renderer, phone ? 96 : 144);
    const fog = rays(renderer, scene, `uniform vec4 uStar[7]; uniform float uPower[7]; uniform float uFar, uThin; uniform highp sampler3D uBlock;
      vec4 look(vec3 eye, vec3 way, float dither) {
        float end = 23.0, ds = end / float(${n}), s = ds * dither + 0.3, clear = 1.0; vec3 col = vec3(0.0);
        for (int i = 0; i < ${n}; i++) {
          float u = (float(i) + dither) / float(${n}); s = 0.2 + end * pow(u, 1.5); ds = end * 1.5 * sqrt(u) / float(${n}); vec3 p = eye + way * s; vec3 cube = (p - vec3(0.0, 0.0, -3.0)) / ${2 * BLOCK}.0 + 0.5; vec3 fill = texture(uBlock, cube).rgb; float d = fill.r * (0.45 + 1.1 * texture(uBlock, cube * 2.3 + 0.21).g) * (0.78 + 0.44 * texture(uBlock, cube * 4.1 + 0.43).g); float open = 1.0; vec3 light = vec3(0.0);
          float rag = (fill.b - 0.5) * 2.4;
          for (int k = 0; k < 7; k++) {
            if (uStar[k].w <= 0.0) continue; vec3 to = p - uStar[k].xyz; float r2 = dot(to, to), lim = uStar[k].w + 4.5; if (r2 > lim * lim) continue; float r = sqrt(r2), edge = r - uStar[k].w * (1.0 + (d - 0.5) * -0.35) - rag * min(1.0, uStar[k].w * 0.5);
            float inside = smoothstep(0.55, -0.55, edge); open *= 1.0 - inside * 0.94;
            // the skin of the bubble, where the gas is just being lit
            float skin = exp(-pow(edge / 0.36, 2.0)) * 1.15 + exp(-abs(edge) * 2.6) * 0.3;
            light += uPower[k] * (mix(vec3(0.10, 0.50, 1.35), vec3(1.05, 0.34, 0.07), smoothstep(-0.30, 0.30, edge)) * skin * (0.5 + 2.4 * d) * 3.2 / (1.0 + r * r * 0.12) + vec3(0.20, 0.50, 1.0) * (0.04 + d * 0.4) * inside / (0.5 + r * r * 0.55) + vec3(0.13, 0.066, 0.034) * d * smoothstep(0.0, 1.0, edge) * exp(-max(edge, 0.0) * 0.5) * 2.2);
          }
          light *= smoothstep(0.4, 5.0, s); float mass = d * open * 0.62 * uThin * smoothstep(0.4, 3.0, s); /* what hangs right before the eye would only be grain */ col += (light + mix(vec3(0.020, 0.060, 0.20), vec3(0.07, 0.14, 0.30), smoothstep(0.35, 0.9, d)) * d * d * d * uFar * 1.5) * clear * ds * 0.55; clear *= exp(-mass * ds);
          if (clear < 0.01) break;
          s += ds;
        }
        col *= 0.19 * (0.16 + 0.84 * uThin * uThin); float grey = dot(col, vec3(0.33)); col = max(mix(vec3(grey), col, 1.3), 0.0); return vec4(col * (0.22 + 1.45 * min(col, vec3(0.9))), clear);
      }`, { uStar: { value: places }, uPower: { value: power }, uFar: { value: 1 }, uThin: { value: 1 }, uBlock: { value: block.texture } }, { scale: phone ? 0.50 : 0.48, stars: 4, soft: "fine" });
    let glow = 0, warm = false;
    const lights = FIRST.map(([x, y, z, , size]) => { const g = flare(3.6 * size, 0xb4d0ff, 5); g.position.set(x, y, z), g.renderOrder = 6, g.material.depthTest = false; scene.add(g); return g; });
    const birth = rays(renderer, scene, BIRTH(phone ? 40 : 56), { uFall: { value: 0 }, uGone: { value: 0 }, uAt: { value: 0 } }, { scale: phone ? 0.60 : 0.72, stars: 5, soft: "fine" });
    const end = rays(renderer, scene, SCATTER(phone ? 30 : 44), { uR: { value: 1 }, uAge: { value: 0 }, uFade: { value: 0 } }, { scale: phone ? 0.48 : 0.55, stars: 7, soft: true });
    // the first of them, seen close: it stands before the fog
    const sun = new THREE.Mesh(new THREE.SphereGeometry(1, 180, 120), giant()), ring = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), crown());
    sun.material.uniforms.uRim.value = 0.06, sun.material.uniforms.uFine.value = 1, sun.material.transparent = true, sun.material.depthTest = sun.material.depthWrite = ring.material.depthTest = false, sun.renderOrder = 6, ring.renderOrder = 6.5, lights[0].renderOrder = 6.8, ring.frustumCulled = false, scene.add(sun, ring);
    const white = veil(0xf4f7ff); scene.add(white);
    const ball = () => { const a = random() * 6.2832, z = random() * 2 - 1, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), z, r * Math.sin(a)]; }, bell = () => (random() + random() + random() + random() - 2) * 0.86;
    // what the star made and gives away: gold and copper dust, bunched as it tore
    const gold = [[1.5, 0.95, 0.32], [1.3, 0.62, 0.16], [1.6, 1.3, 0.75], [0.9, 0.32, 0.09], [0.35, 1.0, 1.0]], tufts = Array.from({ length: 46 }, ball);
    const dust = grains(scene, renderer, Array.from({ length: phone ? 9000 : 24000 }, () => {
      const t = tufts[Math.floor(random() * 46)], d = V(t[0] + bell() * 0.34, t[1] + bell() * 0.34, t[2] + bell() * 0.34).normalize().multiplyScalar(2.2 + 7.5 * random() ** 0.8);
      return { at: d.toArray(), size: 0.010 + random() ** 4 * 0.045, power: 0.35 + random() * 0.9, tint: gold[random() < 0.08 ? 4 : Math.floor(random() * 4)] };
    }), { fly: true, order: 9 });
    // the way out, and along it the first galaxies: no spirals yet, only bunches of young stars that fall together
    const out = V(0.788, 0, 0.616).normalize(), core = out.clone().multiplyScalar(60).setY(0.4), side = V(-out.z, 0, out.x), stars_ = [], mist = [];
    for (let i = 0; i < (phone ? 260 : 520); i++) { const d = ball(), r = 12 + random() * 70; stars_.push({ at: d.map((v) => v * r), size: 0.10 + random() ** 3 * 0.35, power: 1.1, born: 27 + random() ** 0.7 * 17, tint: [[0.62, 0.78, 1.3], [0.8, 0.95, 1.3], [1.1, 1.1, 1.15]][Math.floor(random() * 3)] }); }
    const nest = (s, x, y, wide, count) => {
      const c = out.clone().multiplyScalar(s).addScaledVector(side, x), knots = Array.from({ length: 5 + Math.floor(random() * 6) }, () => ({ at: [bell() * 1.1, bell() * 0.5, bell() * 0.9], r: 0.10 + random() ** 2 * 0.34, w: 0.3 + random() })), all = knots.reduce((v, k) => v + k.w, 0), born = 37 + random() * 7, warm = random() * 0.25, tip = new THREE.Euler(random() * 6, random() * 6, random() * 6);
      const put = (v) => V(...v).multiplyScalar(wide).applyEuler(tip).add(V(c.x, y, c.z)).toArray();
      for (let i = 0; i < count; i++) {
        let w = random() * all, k = 0; while (k < knots.length - 1 && (w -= knots[k].w) > 0) k++;
        const o = knots[k], n = knots[(k + 1) % knots.length], loose = random() < 0.42, u = random(), v = [0, 1, 2].map((j) => loose ? o.at[j] + (n.at[j] - o.at[j]) * u + bell() * 0.30 : o.at[j] + bell() * o.r), hue = random();
        stars_.push({ at: put(v), size: wide * (0.0042 + random() ** 9 * 0.030), power: loose ? 0.42 : 0.62 * Math.min(1, o.r * 3.4), born, tint: hue < 0.70 - warm ? [0.50, 0.72, 1.45] : hue < 0.93 - warm * 0.4 ? [1.0, 1.05, 1.2] : [1.35, 0.72, 0.36] });
      }
      for (const o of knots) { if (count > 900) for (let i = 0; i < 8; i++) mist.push({ at: put(o.at.map((q) => q + bell() * 0.45)), size: wide * (0.7 + 1.3 * random()), power: 0.0065, born, tint: [0.42, 0.58, 1.15] }); }
    };
    const K = phone ? 0.38 : 1;
    const NESTS = [[13, 5.5, -1.8, 2.4, 8000], [21, -6, 2.4, 3.0, 9000], [31, 7, 3.6, 3.2, 9000], [40, -8, -3.6, 3.2, 8000], [68, -21, 8, 6, 7000], [74, 23, -9, 6.5, 7000], [64, -7.5, 7.2, 2.0, 9000]];
    for (const [s, x, y, wide, count] of NESTS) nest(s, x, y, wide, Math.round(count * K));
    // the great young galaxy at the end: half its stars in bright bunches, the rest strewn over the disc, wound up a little by its turning
    const tilt = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), out.clone().multiplyScalar(-0.56).addScaledVector(side, 0.34).add(V(0, 0.74, 0)).normalize())), put_ = (x, y, z) => V(x, y, z).applyMatrix4(tilt).add(core).toArray(), pick = (list) => list[Math.floor(random() * list.length)];
    const bunches = Array.from({ length: 46 }, (_, i) => { const r = i < 10 ? 2.6 + i * 0.68 : 1.4 + random() * 8.6, a = i < 10 ? i * 2.4 + 0.5 : random() * 6.2832; return { at: [Math.cos(a) * r, bell() * 0.22, Math.sin(a) * r], w: i < 10 ? 0.34 + random() * 0.2 : 0.12 + random() * 0.3, big: i < 10 ? 0.8 + random() * 0.75 : 0 }; });
    for (let i = 0; i < 110000 * K; i++) {
      const inKnot = random() < 0.30, o = random() < 0.6 ? bunches[Math.floor(random() * 10)] : pick(bunches), hue = random();
      let at; if (inKnot) at = o.at.map((v, j) => v + bell() * o.w * (j === 1 ? 0.7 : 1.25) * (0.5 + 3.2 * random() ** 3)); else { const r = Math.min(12.5, Math.sqrt(random()) * 3 - Math.log(1 - random()) * 2.7), a = random() * 6.2832; at = [Math.cos(a) * r, bell() * (0.26 + 0.05 * r + 0.5 * Math.exp(-r)), Math.sin(a) * r]; }
      const warm = Math.exp(-Math.hypot(at[0], at[2]) * 0.6);
      stars_.push({ at: put_(...at), size: 0.011 + random() ** 14 * 0.10, power: inKnot ? 0.34 : 0.42, born: 40, tint: random() < warm ? [1.45, 0.98, 0.55] : hue < 0.68 ? [0.50, 0.74, 1.5] : hue < 0.93 ? [1.0, 1.06, 1.2] : [1.4, 0.66, 0.32] });
    }
    for (const o of bunches.slice(10)) mist.push({ at: put_(...o.at), size: o.w * 4.5, power: 0.035, born: 41, tint: random() < 0.45 ? [1.3, 0.26, 0.42] : [0.36, 0.62, 1.5] });
    // giants at the end of their life: every few seconds one of them outshines its nursery
    const novae = Array.from({ length: 5 }, (_, i) => { const f = flare(2.6, 0xcfe0ff, 5); f.material.depthTest = false, f.position.fromArray(put_(...bunches[[3, 6, 1, 8, 5][i]].at.map((v) => v + bell() * 0.3))), f.renderOrder = 7, scene.add(f); return f; });
    // threads of gas and faint stars from one to the next: along them the galaxies grow
    const spots = NESTS.map(([s, x, y]) => out.clone().multiplyScalar(s).addScaledVector(side, x).setY(y)), hang_ = [[0, 1], [1, 2], [2, 3], [1, 3], [3, -1], [2, -1], [4, -1], [5, -1], [4, 3], [6, -1], [6, 4]];
    for (const [a, b] of hang_) {
      const A = spots[a], B = b < 0 ? core : spots[b], line = new THREE.CatmullRomCurve3([A, A.clone().lerp(B, 0.33).add(V(bell() * 2.2, bell() * 1.8, bell() * 2.2)), A.clone().lerp(B, 0.68).add(V(bell() * 2.2, bell() * 1.8, bell() * 2.2)), B]), long = A.distanceTo(B);
      for (let i = 0; i < 2600 * K; i++) { const u = random(), p = line.getPoint(u), w = 0.30 + 0.5 * Math.abs(Math.sin(u * 9 + a)); stars_.push({ at: [p.x + bell() * w, p.y + bell() * w, p.z + bell() * w], size: 0.012 + random() ** 6 * 0.06, power: 0.42, born: 41, tint: random() < 0.8 ? [0.45, 0.65, 1.35] : [1.1, 1.0, 1.0] }); }
      for (let i = 0; i < long * 3.2; i++) { const p = line.getPoint(random()); mist.push({ at: [p.x + bell() * 0.5, p.y + bell() * 0.5, p.z + bell() * 0.5], size: 1.0 + random() * 1.8, power: 0.010, born: 41, tint: random() < 0.2 ? [0.95, 0.30, 0.42] : [0.24, 0.42, 1.15] }); }
    }
    const city = rays(renderer, scene, YOUNG(phone ? 30 : 46), { uTilt: { value: new THREE.Matrix3().setFromMatrix4(tilt.clone().invert()) }, uCore: { value: core }, uOn: { value: 0 }, uKnot: { value: bunches.slice(0, 10).map((o) => new THREE.Vector4(...o.at, o.big)) } }, { scale: phone ? 0.62 : 0.66, stars: 1, soft: "fine" });
    for (let i = 0; i < 46; i++) nest(95 + random() * 150, bell() * 130, bell() * 90, 3 + random() * 5, Math.round(260 * (K + 0.2)));
    for (let i = 0; i < (phone ? 900 : 2200); i++) { const d = ball(), r = 230 + random() * 200; stars_.push({ at: d.map((v) => v * r), size: 0.5 + random() ** 5 * 2.4, power: 0.35 + random() * 0.5, born: 40 + random() * 8, tint: random() < 0.75 ? [0.65, 0.8, 1.3] : [1.2, 0.85, 0.6] }); } // the many far away
    const swarm = grains(scene, renderer, stars_, { order: 3 }), haze = grains(scene, renderer, mist, { order: 2, soft: 1 }), buffer = new THREE.Vector2(), DIE = 38.4;
    return {
      bloom: [0.5, 0.6, 0.8],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1;
        FIRST.forEach(([, , , at, size], i) => {
          const age = t - at, on = age > 0 ? Math.min(1, age * 2.2) * (1 + (i ? 2.6 : 0.4) * Math.exp(-age * 1.4)) * (i ? 1 : 0.35 + 0.65 * ease(t, 18, 23)) : 0;
          places[i].w = age > 0 ? size * (0.25 + 1.7 * (1 - Math.exp(-age * 0.3)) + age * 0.075) : 0, power[i] = on * 0.62 * size;
          const near = i === 0 ? 1 - 0.93 * ease(t, 12, 14) * (1 - ease(t, 20, 25)) - 0.6 * ease(t, 33, 37.5) : 1, dead = i === 0 ? Math.max(0, t - DIE) : 0;
          if (dead > 0) power[i] *= 1 + 2 * Math.exp(-dead * 1.2), power[i] *= Math.exp(-dead * 0.35);
          lights[i].visible = age > 0 && dead < 9, lights[i].scale.setScalar(size * (2.4 + 15 * Math.exp(-age * 1.7)) * Math.min(1, age * 6) + (dead > 0 ? 24 * Math.exp(-dead * 0.9) : 0)), lights[i].material.opacity = Math.max(0, dead > 0 ? Math.exp(-dead * 0.7) : near) * (i ? 1 - ease(t, 48, 52) : 1);
        });
        const age = t - 11.5, dead = t - DIE, breath = 1 + 0.012 * Math.sin(t * 1.3) + (dead < 0 ? 0.10 * ease(t, 35.5, DIE) : 0);
        sun.visible = ring.visible = age > 0 && dead < 0.08, sun.scale.setScalar(0.42 * breath * Math.min(1, 0.3 + age)), ring.scale.copy(sun.scale), sun.material.uniforms.uTime.value = ring.material.uniforms.uTime.value = now;
        ring.material.uniforms.uPower.value = 0.8, sun.material.uniforms.uPower.value = 0.82 + 1.5 * ease(t, 19, 23) * (1 - 0.8 * ease(t, 33, 37)) + 0.35 * ease(t, 36.4, DIE) * (0.6 + 0.4 * Math.sin(now * 21));
        // the cloud, until the light of the star has blown it away
        birth.mesh.visible = t < 14.2, birth.uniforms.uFall.value = Math.min(1, t / 11.4), birth.uniforms.uAt.value = t, birth.uniforms.uGone.value = Math.max(0, age) * 2.6;
        end.mesh.visible = dead > 0 && t < 53, end.uniforms.uAge.value = Math.max(0, dead), end.uniforms.uR.value = 0.4 + 3.5 * (1 - Math.exp(-Math.max(0, dead) * 0.26)), end.uniforms.uFade.value = 1 - ease(t, 47, 53);
        dust.mesh.visible = dead > 0 && t < 66, dust.u.uAt.value = Math.max(0, dead);
        swarm.mesh.visible = t > 26, haze.mesh.visible = t > 36, swarm.u.uAt.value = haze.u.uAt.value = t;
        for (const o of [dust, swarm, haze]) o.u.uTall.value = renderer.getDrawingBufferSize(buffer).y;
        // the eye: round the falling cloud, close to the star, back out into its cave, near again when it dies, then through the dust and away
        const on = Math.max(0, t - 64), path = (k) => glide(t, EYE.map((m) => [m[0], m[k]])), aim = (k) => glide(t, AIM.map((m) => [m[0], m[k]])), away = ease(t, 45, 50);
        const gone = glide(t, [[46, -7.6], [50.5, 4], [54.5, 24], [58, 41], [61, 47.5], [66, 49.4], [74, 50]]), past = V(0, 0.7, 0).addScaledVector(out, gone).addScaledVector(side, 1.6 * ease(t, 44, 50) * (1 - ease(t, 55, 62)));
        cam.position.set(path(1), path(2), path(3)).lerp(past, ease(t, 41, 46));
        if (on > 0) { const swing = 0.022 * (on - 6 * (1 - Math.exp(-on / 6))); cam.position.sub(core).applyAxisAngle(V(0, 1, 0), swing).add(core); } // round the young galaxy, on and on
        lens(cam, (tall ? 72 : 58) - 8 * ease(t, 13, 16) * (1 - ease(t, 19, 23)));
        const look = V(aim(1), aim(2), aim(3)), way = look.clone().sub(cam.position).normalize().lerp(out, away).normalize().lerp(core.clone().sub(cam.position).normalize(), ease(t, 53, 60)).normalize();
        cam.lookAt(cam.position.clone().addScaledVector(way, t < 22 || (t > 36 && t < 45) ? cam.position.length() : t > 58 ? cam.position.distanceTo(core) : 6));
        city.mesh.visible = t > 47, city.uniforms.uOn.value = ease(t, 47, 53);
        novae.forEach((f, i) => { const u = (((now - 57.5 - i * 3.1) % 15.5) + 15.5) % 15.5, on = now > 57.3 + i * 3.1; f.visible = on && u < 9; if (f.visible) f.scale.setScalar(2.6 * Math.min(1, u * 5) * (0.25 + 0.75 * Math.exp(-u * 0.5))), (f.material.opacity = Math.min(1, u * 5) * Math.exp(-u * 0.42)); });
        const flash = Math.max(age > -0.12 ? 0.9 * Math.min(1, (age + 0.12) * 8) * Math.exp(-Math.max(0, age) * 1.9) : 0, dead > -0.1 ? 0.95 * Math.min(1, (dead + 0.1) * 10) * Math.exp(-Math.max(0, dead) * 1.7) : 0);
        glow = flash;
        fog.mesh.visible = t > 11.35 && dead < 0.1, fog.uniforms.uThin.value = 1 - 0.6 * ease(t, 28, 38); // in the end space is clear
        fog.uniforms.uFar.value = 1;
        noiseOf.hit("end", t, DIE, { volume: 1, pitch: 46, long: 4, sharp: 1300 });
        noiseOf.rumble(0.05 + ease(t, 11, 30) * 0.12, 52);
        FIRST.forEach(([, , , at, size], i) => noiseOf.hit("star" + i, t, at, { volume: i ? 0.32 : 0.75, pitch: 74 + i * 9, long: 2.6, sharp: i ? 500 : 900 }));
      },
      draw(t, cam) {
        hang(white, cam, glow);
        for (const o of [fog, birth, end, city]) if (o.mesh.visible || !warm) o.draw(t, cam); // (all of them once at the start, so that nothing halts later)
        warm = true;
      },
      dispose: () => (noiseOf.stop(), fog.dispose(), birth.dispose(), end.dispose(), city.dispose(), block.dispose()),
    };
  },
};
