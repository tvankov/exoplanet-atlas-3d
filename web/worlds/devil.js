// Mars, the plain Amazonis Planitia: a dust devil comes, passes over the visitor and goes on. First one sees it as a giant against the Sun, then the wall of dust closes,
// then one stands in its eye and looks up a turning shaft, then sparks crackle in the dark of the other wall, and at last one rises and sees the scribbles it has left behind.
import * as THREE from "three";
import { V, rand, noise, smooth, heightOf, mirror, airSky } from "./kit.js";
import { sounds, flare } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";
import { barren } from "./wild.js";
import { ownBody } from "./enceladus.js";
import { astronaut } from "./people.js";

const FLASH = 6, HALF = 1100, LAND = 1900, HERE = [0, 3], SUN = V(0.62, 0.5, -0.42).normalize();
// the way the great one takes: out of the Sun, over the visitor, and then in loops over the plain behind
const WAY = new THREE.CatmullRomCurve3([[-90, -640], [-40, -470], [40, -330], [112, -215], [118, -110], [62, -38], [0, 3], [-34, 42], [-10, 104], [48, 128], [66, 74], [10, 58], [-62, 104], [-96, 190], [-30, 262], [60, 250], [72, 180], [4, 168], [-74, 250], [-112, 372], [-40, 452], [40, 430], [30, 372], [-56, 392], [-170, 520], [-250, 690]].map(([x, z]) => V(x, 0, z)), false, "centripetal");
WAY.arcLengthDivisions = 900;
const LONG = WAY.getLength(), OVER = (() => { let best = 0, near = 1e9; for (let i = 0; i <= 3000; i++) { const p = WAY.getPointAt(i / 3000), d = Math.hypot(p.x - HERE[0], p.z - HERE[1]); if (d < near) (near = d), (best = (i / 3000) * LONG); } return best; })(); // (OVER: how far along it stands over the visitor)

// the last flight: how long one is in the air before it goes down again, how long that takes, and where one looks when the boots touch: at the great one, close by
const ALOFT = 16, DOWN = 9, FACE = (() => { const p = WAY.getPointAt((OVER + 265) / LONG); return Math.atan2(-(p.x - HERE[0]), -(p.z - HERE[1])); })();

// where a devil goes the bright dust is swept away. Drawn once, seen from above: one picture of all the old tracks, and a finer one of the great one's own way
const FIELD = [-330, -680, 560, 1420]; // (where its own way lies: x, z, wide, long)
function tracks() {
  const N = 2048, k = N / (2 * HALF), random = rand(271), pen = (w, h) => { const g = Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d"); (g.fillStyle = "#000"), g.fillRect(0, 0, w, h), (g.lineCap = g.lineJoin = "round"); return g; }, grey_ = (v) => `rgb(${v},${v},${v})`, at = (v) => (v + HALF) * k;
  const soften = (g) => { const { width: w, height: h } = g.canvas, s = pen(w / 2, h / 2); s.drawImage(g.canvas, 0, 0, w / 2, h / 2), (g.globalCompositeOperation = "copy"), (g.imageSmoothingQuality = "high"), g.drawImage(s.canvas, 0, 0, w, h); }; // (soft edges: dust has no cut ones)
  const picture = (list, w, h, format) => { const n = list.length, out = new Uint8Array(w * h * n); list.forEach((g, c) => { const d = g.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) out[i * n + c] = d[i * 4]; }); const map = new THREE.DataTexture(out, w, h, format); map.unpackAlignment = 1, map.magFilter = THREE.LinearFilter, map.minFilter = THREE.LinearMipmapLinearFilter, map.generateMipmaps = true, map.anisotropy = 8, map.needsUpdate = true; return map; };
  const old = pen(N, N); old.globalCompositeOperation = "lighten";
  for (let i = 0; i < 92; i++) { // each wanders with the wind and winds itself into loops now and then. Most are thin, a few are broad
    let x = (random() * 2 - 1) * HALF, z = (random() * 2 - 1) * HALF, a = 0.9 + (random() - 0.5) * 1.5, curl = 0; const wide = 1.8 + random() ** 3 * 14, grey = Math.round(70 + random() * 160), own_ = random() * 90; if (Math.hypot(x, z) < 90) x += 260; old.strokeStyle = grey_(grey);
    for (let s = 0, left = 260 + random() * 900; s < left; s += 3) { if (Math.abs(curl) < 0.02 && random() < 0.009) curl = (random() < 0.5 ? -1 : 1) * (0.05 + random() * 0.10); else if (Math.abs(curl) > 0.02 && random() < 0.017) curl = 0; a += curl + (noise(s / 42, own_) - 0.5) * 0.21; if (!curl) a += (0.9 - a) * 0.006; const x1 = x + Math.cos(a) * 3, z1 = z + Math.sin(a) * 3; old.lineWidth = Math.max(1, wide * k * (0.5 + 1.0 * noise(s / 60, own_ + 9))), old.beginPath(), old.moveTo(at(x), at(z)), old.lineTo(at(x1), at(z1)), old.stroke(), (x = x1), (z = z1); }
  }
  // (the strongest whirls run round inside the column while it moves on: each sweeps its own wavy line, and together they fray the track)
  const w = 1024, h = 2560, kx = w / FIELD[2], kz = h / FIELD[3], X = (v) => (v - FIELD[0]) * kx, Z = (v) => (v - FIELD[1]) * kz, sheets = [0, 1].map(() => ({ own: pen(w, h), when: pen(w, h) })), line = (g, a, b) => { g.beginPath(), g.moveTo(X(a[0]), Z(a[1])), g.lineTo(X(b[0]), Z(b[1])), g.stroke(); }, M = Math.round(LONG / 1.5), spine = Array.from({ length: M + 1 }, (_, i) => { const p = WAY.getPointAt(i / M); return [p.x, p.z]; });
  // (where it crosses its own way the later part lies on another sheet: else a piece of it would be seen before it has been there)
  const sheet = (s) => sheets[[200, 700, 1170].filter((e) => s > OVER + e).length % 2];
  for (const { own } of sheets) own.globalCompositeOperation = "lighten"; for (let i = M - 1; i >= 0; i--) { const { own, when } = sheet(i * 1.5), v = Math.round((i / M) * 255); (when.strokeStyle = grey_(v)), (when.lineWidth = 46 * kx), line(when, spine[i], spine[i + 1]); (own.strokeStyle = grey_(Math.round(120 + 75 * noise(i / 22, 3)))), (own.lineWidth = 17 * kx * (0.7 + 0.6 * noise(i / 30, 8))), line(own, spine[i], spine[i + 1]); }
  for (let j = 0; j < 9; j++) { let before = null; for (let i = 0; i <= M * 2; i++) { const s = i * 0.75, [x0, z0] = spine[i >> 1], r = (4 + 1.15 * j) * (0.75 + 0.5 * noise(s / 37, j * 7)), a = s / (13 + 3.1 * j) + j * 1.9 + 5 * noise(s / 47, j * 3 + 1), p = [x0 + Math.cos(a) * r, z0 + Math.sin(a) * r], hard = noise(s / 19, j * 11 + 5); const { own } = sheet(s); if (before && hard > 0.34) (own.strokeStyle = grey_(Math.round(110 + 125 * Math.min(1, (hard - 0.34) * 2.2)))), (own.lineWidth = (0.8 + 3.4 * noise(s / 26, j * 5 + 2)) * kx), line(own, before, p); before = p; } }
  for (const g of [old, sheets[0].own, sheets[1].own]) soften(g); return [picture([old], N, N, THREE.RedFormat), picture(sheets.flatMap((s) => [s.own, s.when]), w, h, THREE.RGBAFormat)];
}

// the shape of a column: how far its axis leans out at each height, and how wide it is there
const SHAPE = `vec2 way_(float y, float foot, vec2 lean, float now, float own) { float h = y / foot; return lean * y * (0.15 + 0.012 * h) + vec2(sin(y / foot * 0.17 - now * 0.36 + own), cos(y / foot * 0.13 - now * 0.28 + own * 1.7)) * foot * (0.16 + 0.016 * h) * smoothstep(1.0, 16.0, h); }
  float girth_(float y, float foot) { float h = y / foot; return foot * (0.78 + 0.62 * exp(-h * 1.15) + 0.040 * h + 0.07 * sin(h * 0.9)); }`;

// ---- the dust itself: no painted shell. Every line of sight really walks through it, and the Sun has to find its way in. Drawn small, smoothed and laid over the picture
function storm({ renderer, scene, phone, haze, count }) {
  const STEPS = phone ? 26 : 38, FINE = phone ? 42 : 60, size = new THREE.Vector2(), target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), room = new THREE.Scene(), flash = { value: Array.from({ length: FLASH }, () => new THREE.Vector4(0, -99, 0, 0)) };
  const shared = { uNoise: { value: filmNoise() }, uTime: { value: 0 }, uEye: { value: V(0, 0, 0) }, uInv: { value: new THREE.Matrix4() }, uTurn: { value: new THREE.Matrix3() }, uSize: { value: new THREE.Vector2(1, 1) }, uSun: { value: SUN }, uHaze: { value: haze }, uFog: { value: 0.00085 }, uFlash: flash, uFine: { value: 1 } };
  const all = Array.from({ length: count }, (_, i) => {
    const own = { uAt: { value: V(0, 0, 0) }, uFoot: { value: 10 }, uTall: { value: 600 }, uLean: { value: new THREE.Vector2(0.06, 0.02) }, uSpin: { value: 1 }, uOwn: { value: i * 3.7 }, uThin: { value: 1 }, uDens: { value: 1 }, uGloom: { value: 0 }, uMid: { value: 0 } };
    const mesh = new THREE.Mesh(i ? new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0) : new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...shared, ...own }, depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: i ? THREE.BackSide : THREE.DoubleSide,
      vertexShader: i ? "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }" : "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `uniform vec3 uEye, uAt, uSun, uHaze; uniform mat4 uInv; uniform mat3 uTurn; uniform vec2 uSize, uLean; uniform vec4 uFlash[${FLASH}]; uniform float uTime, uFoot, uTall, uSpin, uOwn, uMid, uThin, uDens, uFog, uGloom, uFine; ${FILM} ${SHAPE}
        #define STEPS ${i ? 36 : FINE}
        float puff(float n) { return min(1.0, abs(n * 2.0 - 1.0) * 1.9); } // (round billows with sharp creases between them, as a cloud of dust has)
        void main() {
          vec4 f = uInv * vec4(gl_FragCoord.xy / uSize * 2.0 - 1.0, 1.0, 1.0); vec3 d = normalize(uTurn * (f.xyz / f.w)), o = uEye - uAt; vec2 dh = d.xz; float m = max(dot(dh, dh), 1e-4), flat_ = sqrt(m), tc = 0.0, y = clamp(o.y, 0.0, uTall);
          for (int i = 0; i < 4; i++) { tc = max(0.0, dot(way_(y, uFoot, uLean, uTime, uOwn) - o.xz, dh) / m); y = clamp(o.y + d.y * tc, 0.0, uTall); }
          float g = girth_(y, uFoot), skirt = exp(-y / (uFoot * 0.55)), wide = g * (1.72 + 1.5 * skirt), miss = length(o.xz + dh * tc - way_(y, uFoot, uLean, uTime, uOwn)); gl_FragColor = vec4(0.0); if (miss > wide && flat_ > 0.12) return;
          float half_ = wide / flat_ * 1.15 + 2.0, t0 = max(0.0, tc - half_), t1 = min(tc + half_, 2200.0); t1 = min(t1, d.y < 0.0 ? (o.y + 0.4) / -d.y : (uTall - o.y) / max(d.y, 1e-4)); if (t1 <= t0) return;
          float start = 0.125 + 0.5 * mod(gl_FragCoord.x - 0.5, 2.0) * 1.0 + 0.25 * mod(gl_FragCoord.y - 0.5 + mod(gl_FragCoord.x - 0.5, 2.0), 2.0), bend = t0 < 1.0 ? 1.75 : 1.0, thru = 1.0, before = t0, sigma = uDens * 1.9 / uFoot; vec3 sum = vec3(0.0); vec2 sh = normalize(uSun.xz); float glare = max(dot(d, uSun), 0.0), ahead = pow(glare, 5.0), steps = ${i ? "36.0" : `mix(${STEPS}.0, ${FINE}.0, uFine)`}, crisp = ${i ? "1.0" : "(1.0 - uMid) * (1.0 - smoothstep(0.0, 0.5, uGloom))"};
          for (int i = 0; i < STEPS; i++) {
            if (float(i) >= steps) break; float k = (float(i) + start) / steps, t = mix(t0, t1, pow(k, bend)), dt = (t1 - t0) / steps * (bend > 1.0 ? bend * pow(k, bend - 1.0) : 1.0); vec3 q = o + d * t; if (q.y > uTall || thru < 0.02) break;
            vec2 v = q.xz - way_(max(q.y, 0.0), uFoot, uLean, uTime, uOwn); float yy = max(q.y, 0.0), G = girth_(yy, uFoot), r = length(v), s = r / G, h = yy / uFoot, low = exp(-h / 0.45); if (s > 1.15 + 0.6 * crisp + 1.5 * low) continue;
            float fade = exp(-h * 0.020 * uThin) * smoothstep(1.0, 0.2, yy / uTall);
            // it all turns as one, from x towards z. The dust farther out and higher up lags behind, so the bands trail outward and seem to climb as they go round
            float a = uTime * uSpin - sign(uSpin) * (1.25 * log(s + 0.25) + h * 0.42), c = cos(a), n = sin(a); vec2 w = mat2(c, -n, n, c) * v / G; vec3 P = vec3(w * 2.3, h * 1.15 - uTime * 0.34 + uOwn); P += (noise(P * 0.8 + 7.0) - 0.5) * 0.9; if (crisp > 0.01) P += (vec3(noise(P * 2.1 + 2.0), noise(P * 2.1 + 12.0), noise(P * 2.1 + 22.0)) - 0.5) * 0.46 * crisp;
            float n1 = noise(P), torn = (n1 - 0.5) * crisp, s1 = s - torn * 0.62, rise = mix(1.0, smoothstep(0.02, 0.9, exp(-h / (0.10 + 0.95 * n1 * n1)) * 1.5), crisp);
            float wall = smoothstep(0.40, 0.66, s1) * smoothstep(1.14, 0.78, s1), hem = low * rise * smoothstep(0.55, 0.95, s1) * smoothstep(2.5, 1.15, s - torn * 1.6), body = max(wall * mix(0.80, 1.0, low), hem * 0.95) + 0.05 * (1.0 - crisp);
            float n2 = noise(P * 2.35 + 3.0), n3 = noise(P * vec3(5.2, 5.2, 7.5) + 9.0), n4 = ${i ? "0.5" : "t < 420.0 ? noise(P * vec3(12.5, 12.5, 16.0) + 1.0) : 0.5"}, cloud = n1 * 0.36 + n2 * 0.27 + n3 * 0.22 + n4 * 0.15; float n5 = 0.5; if (crisp > 0.01) { n5 = t < 150.0 ? noise(P * 27.0 + 4.0) : 0.5; cloud = mix(cloud, n1 * 0.40 + mix(n2, puff(n2), 0.75) * 0.28 + mix(n3, puff(n3), 0.5) * 0.18 + n4 * 0.09 + n5 * 0.05, crisp); float near = crisp * smoothstep(150.0, 45.0, t) * (1.0 - 0.9 * smoothstep(0.15, 0.6, low)); if (near > 0.01) cloud += near * ((n4 - 0.5) * 0.20 + (n5 - 0.5) * 0.26 + (noise(P * 58.0 + 6.0) - 0.5) * 0.20); } float rho = smoothstep(0.0, mix(0.62, 0.48, crisp), body * 0.98 - (1.0 - cloud) * 1.06 + 0.13) * fade; rho += crisp * 0.05 * smoothstep(1.75, 0.85, s - low * 0.9) * smoothstep(0.30, 0.62, n1 * 0.6 + n2 * 0.4) * fade; ${i ? "" : "float thick = 1.0; if (uGloom > 0.02 && t < 16.0) { vec3 Q = vec3(mat2(c, -n, n, c) * v, yy * 1.5 - uTime * 0.8) * 0.42; float b = noise(Q + noise(Q * 0.6 + 5.0) * 1.6) * 0.62 + noise(Q * 2.7 + 2.0) * 0.38, k2 = uGloom * smoothstep(16.0, 7.0, t); rho *= mix(1.0, 0.10 + 1.25 * smoothstep(0.40, 0.66, b), k2); thick = mix(1.0, 0.25 + 3.4 * smoothstep(0.36, 0.72, b), k2); }"} if (rho < 0.004) continue;
            // how much dust lies between here and the Sun: the way out through the column, and the next billow on that side
            vec2 dir = v / max(r, 0.01); float co = dot(dir, sh), out_ = G * (sqrt(max(0.0, 1.05 - s * s * (1.0 - co * co))) - s * co), lump = cloud - (noise(P + vec3(mat2(c, -n, n, c) * sh * 0.42, 0.16)) * 0.62 + 0.19), light = exp(-sigma * max(0.0, out_) * 0.95 * fade) * 0.90 + 0.10; light = clamp(light * (0.72 + mix(3.6, 2.4, crisp) * lump) + 0.03, 0.02, 1.2) * (1.0 - uGloom * 0.86); ${i ? "" : "light *= thick;"} if (crisp > 0.01) { vec3 L = P + vec3(mat2(c, -n, n, c) * sh, 0.40) * 0.11; float f = puff(n2) * 0.7 + n3 * 0.5 - puff(noise(L * 2.35 + 3.0)) * 0.7 - noise(L * vec3(5.2, 5.2, 7.5) + 9.0) * 0.5; light *= mix(1.0, clamp(1.0 + f * 1.15 + (n4 + n5 - 1.0) * 0.9 * (1.0 - 0.8 * low), 0.35, 1.7) * mix(0.50, 1.10, smoothstep(0.25, 0.62, cloud)) * (0.62 + 0.38 * smoothstep(-0.9, 0.9, co * s)), crisp); } light = min(1.3, light * (1.0 - 0.45 * uMid + uMid * h * 0.06));
            vec3 col = mix(vec3(0.060, 0.021, 0.009) * (1.0 - 0.6 * uGloom), vec3(0.52, 0.168, 0.054), light) + vec3(1.0, 0.42, 0.15) * ahead * light * 0.70; 
            col = mix(col, uHaze, 1.0 - exp(-uFog * 0.7 * t)); float al = 1.0 - exp(-rho * sigma * dt * 2.4 * (1.0 + 1.0 * crisp)); sum += thru * al * col, thru *= 1.0 - al;
          }
          ${i ? "" : "{ float in0 = length(o.xz - way_(max(o.y, 0.0), uFoot, uLean, uTime, uOwn)) / girth_(max(o.y, 0.0), uFoot), k = max(uGloom * smoothstep(-0.40, -0.08, d.y), uMid * 0.9 * smoothstep(0.965, 0.90, d.y) * smoothstep(-0.02, 0.10, d.y)) * smoothstep(1.15, 0.80, in0); sum += thru * k * (mix(vec3(0.060, 0.025, 0.012), vec3(0.20, 0.095, 0.045), uMid) + vec3(0.30, 0.135, 0.055) * ahead); thru *= 1.0 - k; }"}
          // (a spark lights the dust round it: what of its light comes along this line of sight, in the billows that are really there)
          ${i ? "" : `if (uGloom > 0.02) for (int j = 0; j < ${FLASH}; j++) if (uFlash[j].w > 0.01) { vec3 e = uFlash[j].xyz - uEye; float a = max(dot(e, d), 0.0), h2 = dot(e, e) - a * a; vec3 q = uEye + d * a; float b = noise(q * 1.5) * 0.6 + noise(q * 4.3 + 3.0) * 0.4; sum += vec3(0.46, 0.40, 0.72) * uFlash[j].w * (0.036 / (0.03 + h2 * 4.5) + 0.007 / (0.3 + h2 * 0.4)) * smoothstep(0.26, 0.72, b) * exp(-a * 0.09); }`}
          gl_FragColor = vec4(sum, 1.0 - thru);
        }` }));
    mesh.frustumCulled = false, (mesh.renderOrder = i ? i : 20), room.add(mesh); return { own, mesh };
  });
  const show = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...shared, ...all[0].own, uMap: { value: target.texture }, uFore: { value: V(0, 0, -1) }, uProj: { value: new THREE.Vector2(-1, -0.1) } }, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: "varying vec2 vS; void main() { vS = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    // (what stands before the wall stays before it: the depth at which a line of sight is well into the dust)
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uEye, uAt, uFore; uniform mat4 uInv; uniform mat3 uTurn; uniform vec2 uProj, uLean; uniform float uFoot, uTime, uOwn; varying vec2 vS; ${SHAPE}
      void main() { vec2 e = 1.0 / vec2(textureSize(uMap, 0)), uv = vS * 0.5 + 0.5; vec4 c = vec4(0.0); for (int i = 0; i < 9; i++) { vec2 k = vec2(float(i % 3), float(i / 3)) - 1.0; c += texture2D(uMap, uv + k * e) * (2.0 - abs(k.x)) * (2.0 - abs(k.y)); } c /= 16.0; if (c.a < 0.002) discard;
        vec4 f = uInv * vec4(vS, 1.0, 1.0); vec3 d = normalize(uTurn * (f.xyz / f.w)), o = uEye - uAt; vec2 dh = d.xz; float m = max(dot(dh, dh), 1e-4), tc = dot(way_(max(o.y, 0.0), uFoot, uLean, uTime, uOwn) - o.xz, dh) / m, y = max(o.y + d.y * max(tc, 0.0), 0.0), g = girth_(y, uFoot), low = exp(-y / uFoot / 0.45); vec2 off = o.xz - way_(y, uFoot, uLean, uTime, uOwn); float R = g * (0.95 + 0.9 * low), b = dot(off, dh) / m, in_ = length(off) / g, q2 = b * b - (dot(off, off) - R * R) / m, core = 0.52 * g, q3 = b * b - (dot(off, off) - core * core) / m;
        float t = in_ > 0.95 + 0.9 * low ? -b - sqrt(max(q2, 0.0)) : in_ < 0.52 ? -b + sqrt(max(q3, 0.0)) : 0.0; t = (t < 0.0 ? 700.0 : t) + 4.5; if (d.y < 0.0) t = min(t, (o.y + 0.2) / -d.y * 0.90); float z = max(0.1, t * dot(d, uFore)); gl_FragDepth = clamp((-uProj.x * z + uProj.y) / z * 0.5 + 0.5, 0.0, 0.99999);
        gl_FragColor = c;
        #include <colorspace_fragment>
      }` }));
  show.frustumCulled = false, (show.renderOrder = 8), scene.add(show);
  let fine = true;
  return { all, flash, show, draw(now, cam) {
    { const k = all[0].own.uMid.value + all[0].own.uGloom.value; fine = k < (fine ? 0.12 : 0.05); shared.uFine.value = fine ? 1 : 0; } // (in the thick of it all is soft anyway: there it is drawn coarser)
    renderer.getDrawingBufferSize(size).multiplyScalar(fine ? (phone ? 0.62 : 0.72) : phone ? 0.42 : 0.5).floor(); if (size.x !== target.width || size.y !== target.height) target.setSize(Math.max(4, size.x), Math.max(4, size.y)); cam.updateWorldMatrix(true, false), cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    shared.uTime.value = now, shared.uEye.value.setFromMatrixPosition(cam.matrixWorld), shared.uInv.value.copy(cam.projectionMatrixInverse), shared.uTurn.value.setFromMatrix4(cam.matrixWorld), shared.uSize.value.set(target.width, target.height); const e = cam.projectionMatrix.elements; show.material.uniforms.uProj.value.set(e[10], e[14]), cam.getWorldDirection(show.material.uniforms.uFore.value);
    for (const o of all.slice(1)) { const f = o.own.uFoot.value, t = o.own.uTall.value; o.mesh.position.copy(o.own.uAt.value), o.mesh.scale.set(f * 9 + t * 0.34, t, f * 9 + t * 0.34), o.mesh.updateMatrixWorld(), (o.mesh.visible = all[0].own.uGloom.value < 0.3); }
    const was = renderer.getRenderTarget(), tint = new THREE.Color(), al = renderer.getClearAlpha(); renderer.getClearColor(tint), renderer.setRenderTarget(target), renderer.setClearColor(0, 0), renderer.clear(), renderer.render(room, cam), renderer.setRenderTarget(was), renderer.setClearColor(tint, al);
  }, dispose: () => target.dispose() };
}

// sand that runs along just over the ground: a box of grains about the eye, blown along, each in its own low hops
function saltation({ scene, phone }) {
  const n = phone ? 6000 : 15000, random = rand(77), at = new Float32Array(n * 3), own = new Float32Array(n * 2); for (let i = 0; i < n; i++) at.set([random(), random() ** 2.6, random()], i * 3), own.set([random(), random()], i * 2);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(at, 3)), g.setAttribute("own", new THREE.BufferAttribute(own, 2)); const u = { uRun: { value: new THREE.Vector2(0, 0) }, uEye: { value: V(0, 0, 0) }, uFloor: { value: V(0, 0, 0) }, uTime: { value: 0 }, uHigh: { value: 900 }, uShow: { value: 0 }, uLight: { value: 1 } };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute vec2 own; uniform vec2 uRun; uniform vec3 uEye, uFloor; uniform float uTime, uHigh, uShow; varying float vA, vS;
      void main() { float box = 15.0; vec2 p = position.xz * box + uRun * (0.55 + 0.75 * own.x); p = mod(p - uEye.xz + box * 0.5, box) - box * 0.5 + uEye.xz; float hop = abs(sin(uTime * (2.0 + 3.0 * own.y) + own.x * 40.0)), y = uFloor.y + dot(p - uEye.xz, uFloor.xz) + 0.02 + (0.05 + 1.9 * position.y) * (0.35 + 0.65 * hop); vec4 v = viewMatrix * vec4(p.x, y, p.y, 1.0); float d = -v.z;
        gl_Position = projectionMatrix * v; float px = (0.006 + 0.016 * own.y * own.y) * projectionMatrix[1][1] * uHigh * 0.5 / max(d, 0.1); gl_PointSize = clamp(px, 1.3, 6.0); vS = own.x; vA = uShow * smoothstep(7.4, 4.5, length(p - uEye.xz)) * smoothstep(0.25, 0.8, d) * min(1.0, px) * 0.85; if (vA < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `uniform float uLight; varying float vA, vS; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(mix(vec3(0.20, 0.08, 0.035), vec3(0.58, 0.29, 0.14), vS) * uLight, vA * smoothstep(1.0, 0.4, r));
      #include <colorspace_fragment>
    }` })); points.frustumCulled = false, (points.renderOrder = 7), scene.add(points); return { u, points };
}

// a spark between grains of dust: a hair-thin thread, crooked at every scale, that frays into finer and finer ends. It strikes in a blink and its glow dies away violet.
function spark(scene, random) {
  const M = 32, B = 4, K = 8, N = M + B * K, corners = [[0, -1], [0, 1], [1, 1], [1, -1]], from = new Float32Array(N * 12), to = new Float32Array(N * 12), own = new Float32Array(N * 12), index = [], g = new THREE.BufferGeometry();
  for (let i = 0; i < N; i++) { corners.forEach(([e, s], k) => own.set([e, s, 1], (i * 4 + k) * 3)); index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  g.setAttribute("position", new THREE.BufferAttribute(from, 3)), g.setAttribute("to", new THREE.BufferAttribute(to, 3)), g.setAttribute("own", new THREE.BufferAttribute(own, 3)), g.setIndex(index);
  const on = { value: 0 }, line = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uOn: on }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: `attribute vec3 to, own; varying vec3 vQ; varying float vW, vK; void main() { vec3 a = (modelViewMatrix * vec4(position, 1.0)).xyz, b = (modelViewMatrix * vec4(to, 1.0)).xyz; vec2 way = b.xy / max(-b.z, 0.05) - a.xy / max(-a.z, 0.05); way = length(way) < 1e-5 ? vec2(1.0, 0.0) : normalize(way);
      float w = max(0.0024, -a.z * 0.0021) * (0.45 + 0.55 * own.z), L = dot(b.xy - a.xy, way); vec3 p = mix(a, b, own.x); p.xy += way * (own.x * 2.0 - 1.0) * w + vec2(-way.y, way.x) * own.y * w; vQ = vec3(mix(-w, L + w, own.x), own.y * w, L), vW = w, vK = own.z; gl_Position = projectionMatrix * vec4(p, 1.0); if (a.z > -0.25 || b.z > -0.25) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `uniform float uOn; varying vec3 vQ; varying float vW, vK; void main() { float d = length(vec2(max(0.0, max(-vQ.x, vQ.x - vQ.z)), vQ.y)) / vW; if (d > 1.0) discard; float hot = uOn * vK, core = smoothstep(0.46, 0.08, d) * hot * hot, edge = pow(1.0 - d, 1.8) * sqrt(hot); gl_FragColor = vec4(vec3(2.5, 2.6, 3.3) * core + vec3(0.50, 0.44, 1.10) * edge * 0.8, 0.0); }` })), halo = flare(1, 0x9a8cff, 2.0);
  line.frustumCulled = false, (line.renderOrder = halo.renderOrder = 12), (line.visible = halo.visible = false), (halo.material.opacity = 0), scene.add(line, halo); const pts = Array.from({ length: M + 1 }, () => V(0, 0, 0)), dir = V(0, 0, 0), d2 = V(0, 0, 0), end = V(0, 0, 0);
  // (halve it again and again and push each middle aside, each time by less: that is the shape of a real discharge)
  const crook = (n, rough) => { for (let h = n; h > 1; h >>= 1) { const push = pts[0].distanceTo(pts[h]) * rough; for (let i = 0; i < n; i += h) pts[i + h / 2].copy(pts[i]).add(pts[i + h]).multiplyScalar(0.5), (pts[i + h / 2].x += (random() - 0.5) * push), (pts[i + h / 2].y += (random() - 0.5) * push), (pts[i + h / 2].z += (random() - 0.5) * push); } };
  return { t: -1, wait: random() * 0.8, life: 0.2, show(k, h) { (on.value = k), (halo.material.opacity = h), (line.visible = halo.visible = k > 0.03); }, strike(x, y, z, long) { let n = 0; const put = (u, v, k0, k1) => { for (let k = 0; k < 4; k++) u.toArray(from, (n * 4 + k) * 3), v.toArray(to, (n * 4 + k) * 3), (own[(n * 4 + k) * 3 + 2] = k < 2 ? k0 : k1); n++; };
      dir.set(random() - 0.5, (random() - 0.5) * 0.9, random() - 0.5).normalize(), pts[0].set(x, y, z), pts[M].copy(pts[0]).addScaledVector(dir, long), crook(M, 0.44); for (let i = 0; i < M; i++) put(pts[i], pts[i + 1], 1 - (0.55 * i) / M, 1 - (0.55 * (i + 1)) / M); halo.position.copy(pts[M / 2]);
      const roots = Array.from({ length: B }, (_, b) => pts[4 + Math.floor(((b + random()) * (M - 8)) / B)].clone()); roots.forEach((r, b) => { d2.set(random() - 0.5, random() - 0.5, random() - 0.5).normalize().addScaledVector(dir, 0.75).normalize(), end.copy(r).addScaledVector(d2, long * (0.14 + 0.24 * random())), pts[0].copy(r), pts[K].copy(end), crook(K, 0.5); const k0 = 0.62 - 0.07 * b; for (let i = 0; i < K; i++) put(pts[i], pts[i + 1], k0 * (1 - (0.85 * i) / K), k0 * (1 - (0.85 * (i + 1)) / K)); });
      for (const k of ["position", "to", "own"]) g.attributes[k].needsUpdate = true; halo.scale.setScalar(long * 1.3), (this.t = 0), (this.life = 0.13 + 0.14 * random()); } };
}

// and between them the smallest ones: grain to grain, no more than a point that lights up for a blink, hundreds of them, in a box of dust that goes with the visitor
function glints({ scene, phone }, random) {
  const n = phone ? 1500 : 2200, at = new Float32Array(n * 3), own = new Float32Array(n * 2); for (let i = 0; i < n; i++) at.set([random(), random(), random()], i * 3), own.set([random(), 2.2 + random() * 3.5], i * 2);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(at, 3)), g.setAttribute("own", new THREE.BufferAttribute(own, 2)); const u = { uEye: { value: V(0, 0, 0) }, uTime: { value: 0 }, uLive: { value: 0 }, uHigh: { value: 800 } };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 own; uniform vec3 uEye; uniform float uTime, uLive, uHigh; varying float vOn; void main() { float beat = uTime * own.y * 0.16 + own.x * 9.0, turn = floor(beat), k = fract(beat) / (own.y * 0.16); vec3 h = fract(position + fract(sin(turn * vec3(12.99, 78.23, 37.72) + own.x * 91.0) * 437.58)), box = vec3(9.0, 5.0, 9.0), p = uEye + (h - 0.5) * box;
      vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; float far = length(m.xyz); vOn = uLive * (k < 0.10 ? exp(-k * 26.0) : 0.0) * smoothstep(0.7, 1.4, far) * exp(-far * 0.16); float s = uHigh * 0.011 / max(far, 0.5); gl_PointSize = clamp(s, 3.0, uHigh * 0.007); if (vOn < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying float vOn; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4((vec3(2.4, 2.4, 3.0) * smoothstep(0.42, 0.0, d) + vec3(0.34, 0.28, 0.85) * pow(1.0 - d, 2.0)) * vOn, 1.0); }` })); points.frustumCulled = false, (points.renderOrder = 12), (points.visible = false), scene.add(points); return { u, points };
}

// the prints of one's own boots. The picture of one sole is reckoned once (slope, depth, edge); laid on the ground it only makes what is there darker or brighter
function prints({ scene, height, phone }) {
  // (the ground that is drawn: the flat triangles between the points of its net, see `ground` in kit.js)
  const parts = phone ? 260 : 400, line = Array.from({ length: parts + 1 }, (_, i) => { const u = (i / parts) * 2 - 1; return Math.sign(u) * (Math.abs(u) * 0.12 + Math.abs(u) ** 2.6 * 0.88) * LAND; }), cell = (v) => { let a = 0, b = parts; while (b - a > 1) { const c = (a + b) >> 1; if (line[c] <= v) a = c; else b = c; } return a; };
  const drawn = (x, z) => { const i = cell(x), j = cell(z), fx = (x - line[i]) / (line[i + 1] - line[i]), fz = (z - line[j]) / (line[j + 1] - line[j]), h = (a, b) => height(line[i + a], line[j + b]), b = h(0, 1), d = h(1, 0); if (fx + fz <= 1) { const a = h(0, 0); return a + fx * (d - a) + fz * (b - a); } const c = h(1, 1); return c + (1 - fx) * (b - c) + (1 - fz) * (d - c); };
  const W = 128, H = 256, wide = 0.26, long = 0.52, deep = new Float32Array(W * H), out = new Uint8Array(W * H * 4), at = (i, j) => deep[Math.max(0, Math.min(H - 1, j)) * W + Math.max(0, Math.min(W - 1, i))];
  const edge = (x, y) => { const k = Math.max(0, Math.min(1, (y + 0.10) / 0.19)), r = 0.050 + 0.012 * k - 0.012 * Math.sin(k * Math.PI); return Math.hypot(x, y - (-0.10 + 0.19 * k)) - r; }; // (how far outside the sole, in metres)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = (i / (W - 1) - 0.5) * wide, y = (j / (H - 1) - 0.5) * long, d = edge(x, y) + (noise(x * 70 + 9, y * 70) - 0.5) * 0.008, arch = smooth(Math.abs(y + 0.018), 0.012, 0.022), bar = smooth(Math.abs(((((y + 1) / 0.027) % 1) + 1) % 1 - 0.5), 0.20, 0.30) * smooth(d, -0.004, -0.010);
    deep[j * W + i] = -0.020 * smooth(d, 0.004, -0.007) * (1 - 0.42 * bar * arch) + 0.007 * Math.exp(-(((d - 0.013) / 0.010) ** 2)) * (0.5 + noise(x * 45, y * 45 + 5)) + (noise(x * 190, y * 190) - 0.5) * 0.0022 * smooth(d, 0.05, 0.01); }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = (j * W + i) * 4, sx = (at(i + 1, j) - at(i - 1, j)) / ((2 * wide) / W), sy = (at(i, j + 1) - at(i, j - 1)) / ((2 * long) / H), x = (i / (W - 1) - 0.5) * wide, y = (j / (H - 1) - 0.5) * long; out[o] = 127.5 + Math.max(-1, Math.min(1, sx / 1.6)) * 127, (out[o + 1] = 127.5 + Math.max(-1, Math.min(1, sy / 1.6)) * 127), (out[o + 2] = Math.max(0, Math.min(255, ((at(i, j) + 0.022) / 0.036) * 255))), (out[o + 3] = 255 * smooth(edge(x, y), 0.060, 0.030)); }
  const map = new THREE.DataTexture(out, W, H); map.magFilter = THREE.LinearFilter, map.minFilter = THREE.LinearMipmapLinearFilter, map.generateMipmaps = true, map.anisotropy = 8, map.needsUpdate = true;
  const N = 90, keep = { value: 1 }, sunny = { value: 1 }, mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(wide, long, 2, 4).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { uMap: { value: map }, uSun: { value: SUN }, uKeep: keep, uSunny: sunny }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
    vertexShader: "varying vec2 vUv; varying vec3 vSun; varying float vFar; uniform vec3 uSun; void main() { vUv = uv; mat3 m = mat3(instanceMatrix); vSun = transpose(m) * uSun; vec4 v = viewMatrix * instanceMatrix * vec4(position, 1.0); vFar = -v.z; gl_Position = projectionMatrix * v; }",
    // (the plane lies with its x to the right, its picture's height runs to -z)
    fragmentShader: `uniform sampler2D uMap; uniform float uKeep, uSunny; varying vec2 vUv; varying vec3 vSun; varying float vFar; void main() { vec4 c = texture2D(uMap, vUv); vec2 s = (c.rg - 0.498) * 3.2 * uKeep; vec3 n = normalize(vec3(-s.x, 1.0, s.y)), l = normalize(vSun); float h = c.b * 0.036, lit = 1.0; vec2 go = vec2(l.x / ${wide}, -l.z / ${long}) / max(l.y, 0.2);
      for (int i = 1; i <= 7; i++) { float up = float(i) * 0.0035; lit = min(lit, 1.0 - smoothstep(0.0, 0.003, (texture2D(uMap, vUv + go * up).b * 0.036 - h) * uKeep - up)); }
      float open = mix(1.0, 0.74, smoothstep(0.022, 0.004, h) * uKeep), k = mix(1.0, 0.66, smoothstep(0.021, 0.010, h) * uKeep) * (0.30 * open + 0.70 * uSunny * max(dot(n, l), 0.0) * lit / max(l.y, 0.2)) / (0.30 + 0.70 * uSunny); gl_FragColor = vec4(vec3(mix(1.0, clamp(k, 0.15, 1.7), c.a * smoothstep(26.0, 12.0, vFar))), 1.0); }` }), N);
  mesh.frustumCulled = false, (mesh.renderOrder = 1); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), t = new THREE.Quaternion(), up = V(0, 1, 0), n = V(0, 0, 0), one = V(1, 1, 1), none = new THREE.Matrix4().makeScale(0, 0, 0); let next = 0; for (let i = 0; i < N; i++) mesh.setMatrixAt(i, none); scene.add(mesh);
  return { keep, sunny, clear() { for (let i = 0; i < N; i++) mesh.setMatrixAt(i, none); mesh.instanceMatrix.needsUpdate = true; },
    // a step: where the foot stands and which way its toes point (0: to -z, as the eye looks), foot: -1 left, 1 right
    step(x, z, yaw, foot) { const px = x + Math.cos(yaw) * 0.105 * foot, pz = z - Math.sin(yaw) * 0.105 * foot, e = 0.15, slope = (a, b) => (drawn(px + a, pz + b) - drawn(px - a, pz - b)) / (2 * e); n.set(-slope(e, 0), 1, -slope(0, e)).normalize(); mesh.setMatrixAt(next, m.compose(V(px, drawn(px, pz) + 0.006, pz), q.setFromUnitVectors(up, n).multiply(t.setFromAxisAngle(up, yaw - 0.09 * foot)), one)), (next = (next + 1) % N), (mesh.instanceMatrix.needsUpdate = true); } };
}

// fine dust that settles on the glass of one's own helmet, grain by grain, and is blown off again. It is far too near to be sharp
function glass({ scene }) {
  const random = rand(91), n = 520, quad = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4), b = new Float32Array(n * 3); quad.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)), quad.setIndex([0, 1, 2, 0, 2, 3]), (quad.instanceCount = n);
  for (let i = 0; i < n; i++) { let x = 0, y = 0; do (x = random() * 2.1 - 1.05), (y = random() * 2.1 - 1.05); while (random() > 0.10 + 0.9 * smooth(Math.hypot(x, y * 0.95), 0.35, 1.15)); a.set([x, y, 0.0020 + random() ** 4 * 0.013, random() * 6.28], i * 4), b.set([0.05 + random() * 0.95, random(), 0.55 + random() * 0.45], i * 3); }
  quad.setAttribute("aAt", new THREE.InstancedBufferAttribute(a, 4)), quad.setAttribute("aOwn", new THREE.InstancedBufferAttribute(b, 3)); const u = { uDust: { value: 0 }, uWide: { value: 1 }, uLight: { value: new THREE.Color(1, 1, 1) } };
  const mesh = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, vertexShader: "attribute vec4 aAt; attribute vec3 aOwn; uniform float uDust, uWide; varying vec2 vQ; varying float vA, vOwn; void main() { vQ = position.xy, vOwn = aOwn.y; vA = smoothstep(aOwn.x, aOwn.x + 0.06, uDust); float c = cos(aAt.w), s = sin(aAt.w); vec2 p = mat2(c, s, -s, c) * (position.xy * vec2(1.0, aOwn.z)) * aAt.z * 1.5; vA *= mix(1.0, 0.40, smoothstep(0.004, 0.014, aAt.z)); gl_Position = vec4(aAt.xy + vec2(p.x / uWide, p.y), 0.0, 1.0); if (vA <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }",
    fragmentShader: "uniform vec3 uLight; varying vec2 vQ; varying float vA, vOwn; void main() { float w = atan(vQ.y, vQ.x), r = length(vQ) * (1.0 + 0.07 * sin(w * 2.0 + vOwn * 40.0) + 0.05 * sin(w * 5.0 + vOwn * 90.0)), a = smoothstep(1.0, 0.05, r) * vA * (0.30 + 0.42 * vOwn); gl_FragColor = vec4(uLight * (0.6 + 0.5 * vOwn), a); }" }));
  mesh.frustumCulled = false, (mesh.renderOrder = 30), (mesh.visible = false), scene.add(mesh); return { u, mesh };
}

// where the boots come down the dust springs aside: a low ring of billows that rolls outward and thins, and grains that fly in clean arcs, for hardly any air holds them back
function touchdown({ scene, phone }) {
  const random = rand(417), soft = phone ? 80 : 120, n = soft + (phone ? 500 : 900), a = new Float32Array(n * 3), b = new Float32Array(n * 2); for (let i = 0; i < n; i++) a.set([random() * 6.283, random(), random()], i * 3), b.set([i < soft ? 1 : 0, random()], i * 2);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3)), g.setAttribute("own", new THREE.BufferAttribute(b, 2)); const u = { uNoise: { value: filmNoise() }, uAge: { value: -1 }, uFeet: { value: V(0, 0, 0) }, uSlope: { value: new THREE.Vector2(0, 0) }, uHigh: { value: 900 }, uLight: { value: 1 } };
  const points = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: `attribute vec2 own; uniform vec3 uFeet; uniform vec2 uSlope; uniform float uAge, uHigh; varying float vA, vSoft, vOwn; void main() { float t = max(uAge, 0.0), r, y, s; vSoft = own.x, vOwn = own.y; vA = step(0.0, uAge);
      if (own.x > 0.5) { r = 0.16 + (0.9 + 2.9 * position.y) * (1.0 - exp(-1.5 * t)) / 1.5, y = 0.04 + (0.10 + 0.55 * position.z * position.z) * (1.0 - exp(-1.3 * t)), s = 0.22 + (0.55 + 0.6 * own.y) * (1.0 - exp(-1.1 * t)); vA *= smoothstep(0.0, 0.12, t) * exp(-t * 0.85) * smoothstep(6.0, 4.0, t) * 0.50; }
      else { float up = 0.7 + 1.9 * position.y * position.y; r = 0.14 + (0.5 + 2.3 * position.z) * t, y = up * t - 1.86 * t * t, s = 0.005 + 0.013 * own.y * own.y; vA *= step(0.0, y) * 0.9; }
      vec2 q = vec2(cos(position.x), sin(position.x)) * r; vec4 m = viewMatrix * vec4(uFeet.x + q.x, uFeet.y + dot(q, uSlope) + y, uFeet.z + q.y, 1.0); float d = -m.z; gl_Position = projectionMatrix * m; if (own.x > 0.5) { vec4 f = projectionMatrix * vec4(m.xy, -max(0.15, d - s * 0.62), 1.0); gl_Position.z = f.z / f.w * gl_Position.w; } float px = s * projectionMatrix[1][1] * uHigh * 0.5 / max(d, 0.1); gl_PointSize = clamp(px, 1.4, 640.0); vA *= own.x > 0.5 ? smoothstep(0.25, 1.0, d) : min(1.0, px); if (vA < 0.004 || d < 0.1) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `uniform float uLight, uAge; varying float vA, vSoft, vOwn; ${FILM} void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q), al = smoothstep(1.0, 0.4, r), lit = 0.8 + 0.4 * vOwn; if (vSoft > 0.5) { vec3 p = vec3(q * 1.7 + vOwn * 40.0, vOwn * 9.0 + uAge * 0.35); float c = noise(p) * 0.5 + noise(p * 2.3 + 4.0) * 0.3 + noise(p * 5.1 + 8.0) * 0.2; al = smoothstep(0.16, 0.62, c * 1.15 - r * r * 0.62 + 0.12) * smoothstep(1.0, 0.72, r); lit = 0.55 + 0.9 * c - 0.18 * q.y; }
      gl_FragColor = vec4(vec3(0.45, 0.178, 0.075) * lit * uLight, al * vA);
      #include <colorspace_fragment>
    }` })); points.frustumCulled = false, (points.renderOrder = 7), (points.visible = false), scene.add(points); return { u, points };
}

// what stands on the horizon, ten kilometres off and more: low hills, the worn rims of two old craters, all pale behind the dust in the air. So far away that it goes along with the eye
function horizon({ scene }) {
  const u = { uNoise: { value: filmNoise() }, uHaze: { value: scene.fog.color }, uRise: { value: 2 }, uShow: { value: 1 } }, R = 1700;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(R, R, R * 0.26, 96, 1, true), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.BackSide, vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 uHaze; uniform float uRise, uShow; varying vec3 vP; ${FILM}
      float rim(vec2 d, float at, float wide) { float a = acos(clamp(dot(d, vec2(-sin(at), -cos(at))), -1.0, 1.0)) / wide; return smoothstep(1.0, 0.80, a) * (0.74 + 0.26 * smoothstep(0.15, 0.85, a)); } // (a rim seen from outside: steep at both ends, its middle a little lower)
      float top(int k, vec2 d) { vec3 q = vec3(d, float(k) * 3.7); float fine = (noise(q * vec3(34.0, 34.0, 1.0)) - 0.5) * 0.0042 + (noise(q * vec3(90.0, 90.0, 1.0)) - 0.5) * 0.0018;
        if (k == 0) return 0.010 + 0.050 * pow(noise(q * vec3(5.0, 5.0, 1.0)), 1.6) + 0.012 * noise(q * vec3(13.0, 13.0, 1.0)) + fine * 0.6;
        if (k == 1) return max(rim(d, ${(FACE + 0.62).toFixed(3)}, 0.50), 0.72 * rim(d, -0.55, 0.36)) * (0.060 + 0.020 * noise(q * vec3(9.0, 9.0, 1.0)) + fine * 1.6) - 0.002;
        return 0.004 + 0.040 * smoothstep(0.52, 0.78, noise(q * vec3(6.0, 6.0, 1.0))) + 0.006 * noise(q * vec3(17.0, 17.0, 1.0)) + fine; }
      void main() { vec2 d = normalize(vP.xz); float e = vP.y / ${R}.0; vec4 o = vec4(0.0); vec2 side = vec2(-d.y, d.x), sun = normalize(vec2(${SUN.x.toFixed(3)}, ${SUN.z.toFixed(3)}));
        for (int k = 0; k < 3; k++) { float far = k == 0 ? 30000.0 : k == 1 ? 16000.0 : 11000.0, base = -uRise / far, h = top(k, d), y = e - base, in_ = smoothstep(0.0007, -0.0007, y - h) * smoothstep(-0.030, 0.0, y); if (in_ <= 0.0) continue;
          float lean = (top(k, normalize(d + side * 0.012)) - h) / 0.012, gully = noise(vec3(d * 120.0, y * 90.0 + float(k) * 5.0)) * 0.6 + noise(vec3(d * 260.0, y * 240.0)) * 0.4, lit = clamp(0.55 - lean * dot(side, sun) * 0.9 - 0.25 * dot(d, sun) + (gully - 0.5) * 0.9, 0.05, 1.2);
          vec3 c = mix(mix(vec3(0.10, 0.040, 0.022), vec3(0.50, 0.215, 0.105), lit), uHaze, (k == 0 ? 0.74 : k == 1 ? 0.54 : 0.42) + 0.16 * smoothstep(0.03, 0.0, y)); o.rgb = o.a > 0.0 ? mix(o.rgb, c, in_ / max(in_, o.a)) : c, o.a = max(o.a, in_); }
        if (o.a < 0.004) discard; gl_FragColor = vec4(o.rgb, o.a * uShow);
        #include <colorspace_fragment>
      }` })); ring.frustumCulled = false, (ring.renderOrder = 0), scene.add(ring); return { u, ring };
}

export const dustdevil = {
  id: "dustdevil", gravity: 3.72, speed: 2.6, reach: 42, pitch: 0.22, look: V(-20, 70, -240), still: true, spare: true,
  turning: true, spots: [[0, -8, 4], [9, -3.5, 4], [7, 8, 3.5], [-3, 11, 3.5], [-10, 5, 3.5]],
  shots: [{ x: 0, z: 5, yaw: 0, pitch: 0.24 }, { x: 0, z: -1, yaw: 0, pitch: 0.36 }, { x: 4, z: 2, yaw: -0.5, pitch: 0.1 }, { x: -8, z: 1, yaw: 3.0, pitch: 0.02 }],
  // (on the tour the eye stays where it is, and the storm does the walking. Where it looks is told in `update`)
  tourShots: [0, 1, 2, 3, 4].map((i) => ({ x: HERE[0], z: HERE[1], yaw: i === 4 ? FACE : 0, pitch: 0, fov: 80 })),
  linger: [19, 22, 17, 14, 13], hush: [0, 11, 11, 9, 11],
  height: heightOf({ seed: 877, rough: 0.5, bumps: 60, hills: 14, radius: 3389500, shape: (x, z, h) => h + (0.5 + 0.5 * Math.sin((x * 0.5 + z * 0.8) * 0.28 + noise(x / 9, z / 9) * 3)) ** 2 * 0.4 * smooth(noise(x / 40 + 2, z / 40), 0.4, 0.65) * smooth(Math.hypot(x, z), 6, 20) }),
  text: {
    de: { title: "Mars: Im Staubteufel", landing: "Du landest in der Ebene Amazonis Planitia auf dem Mars. Und dann siehst du ihn: Ein Riese aus Staub kommt auf dich zu.", note: "Die Luft ist rund sechzigmal dünner als bei uns.", jumped: "Etwa 1,2 m hoch: Der Mars zieht nur gut ein Drittel so stark wie die Erde.",
      spots: [["Der Riese", "Die Sonne heizt den Boden auf. Warme Luft steigt hoch, dreht sich und reißt den Staub mit. Hier fotografierte eine Sonde 2012 einen Staubteufel, der rund zwanzig Kilometer hoch war."], ["Im Auge", "Die Wand schlägt über dir zusammen. Und dann wird es still. In der Mitte des Wirbels ist der Staub dünn. Schau nach oben."], ["Funken im Staub", "Staubkörner reiben aneinander und laden sich auf. Der Rover Perseverance hat das Knistern winziger Funken aufgenommen. Hier siehst du sie größer und heller, als sie sind."], ["Sturm ohne Kraft", "Er sieht wild aus, wirft dich aber nicht um. In der dünnen Luft fühlt sich selbst ein schneller Wind nur wie eine Brise an."], ["Dunkle Spuren", "Wo er entlangzieht, fegt er den hellen Staub weg. Von oben sehen diese Spuren aus wie Kritzeleien."]] },
    en: { title: "Mars: inside the dust devil", landing: "You touch down on the plain Amazonis Planitia on Mars. And then you see it: a giant of dust coming straight at you.", note: "The air is about sixty times thinner than ours.", jumped: "About 1.2 m high: Mars pulls only a little more than a third as hard as the Earth.",
      spots: [["The giant", "The Sun heats the ground. Warm air rises, starts to turn and carries the dust up. Here a probe photographed a dust devil in 2012 that stood about twenty kilometres high."], ["In the eye", "The wall closes over you. And then it grows quiet. In the middle of the whirl the dust is thin. Look up."], ["Sparks in the dust", "Grains of dust rub against each other and become charged. The Perseverance rover recorded the crackle of tiny sparks. Here you see them larger and brighter than they are."], ["A storm without force", "It looks wild but will not knock you over. In the thin air even a fast wind feels like no more than a breeze."], ["Dark tracks", "Where it passes, it sweeps the bright dust away. From above these tracks look like scribbles."]] },
  },
  build(ctx) {
    const { scene, height, phone, renderer, quiet, camera } = ctx, random = rand(63), loud = sounds(quiet), time = { value: 0 };
    const sky = airSky({ low: 0xd6a57c, mid: 0xbf8a66, top: 0x74513f, halo: 0x98a8c0, sun: SUN, tight: 14, disc: 0.0032, clouds: 0.2 }), haze = new THREE.Color(0xd6a57c), dim = new THREE.Color(0x3a1a0c), top0 = new THREE.Color(0x74513f), bright = new THREE.Color(1.25, 1.02, 0.80), air = new THREE.Color();
    scene.add(sky), (scene.fog = new THREE.FogExp2(haze.getHex(), 0.00125));
    const dust = storm({ renderer, scene, phone, haze, count: 4 }), big = dust.all[0].own, FOOT = 17; big.uFoot.value = FOOT, (big.uTall.value = 1150);
    const [olds, mine_] = tracks(), marks_ = { uTrack: { value: olds }, uWay: { value: mine_ }, uDone: { value: 1 }, uAt: big.uAt, uLean: big.uLean, uTime: time, uRun: { value: new THREE.Vector2(0, 0) }, uBlow: { value: 0 }, uWind: { value: new THREE.Vector2(1, 0) }, uFlash: dust.flash };
    const { lamp } = barren(ctx, {
      sun: SUN, stars: false, light: 2.9, lightColour: 0xffe6cc, fill: [0xf0c4a4, 0x7a4830, 1.0], half: LAND, maps: { base: [176, 116, 79], spread: 42, stones: 900, pits: 14, regolith: 260, seed: 879 }, rocks: 0x7c4a34, jagged: true, many: 0.5, big: 2.2,
      relief: {
        strength: 1.4, uniforms: marks_,
        ember: `for (int j = 0; j < ${FLASH}; j++) { vec3 q = uFlash[j].xyz - vLand; e += diffuseColor.rgb * vec3(0.60, 0.66, 1.0) * uFlash[j].w * 1.1 / (0.30 + dot(q, q) * 1.4); }`,
        land: `uniform sampler2D uTrack, uWay; uniform vec3 uAt; uniform vec2 uLean, uRun, uWind; uniform float uDone, uTime, uBlow; uniform vec4 uFlash[${FLASH}]; ${SHAPE}
          float land(vec2 p) { float w = p.x * 0.8 + p.y * 0.5 + (soft2(p * 0.05) - 0.5) * 26.0, sand = smoothstep(0.42, 0.62, soft2(p * 0.02 + 3.0));
            return pow(0.5 + 0.5 * sin(w * 0.7 + soft2(p * 0.21) * 2.2), 2.0) * 0.5 * sand + (0.5 + 0.5 * sin(w * 7.0 + soft2(p * 1.3) * 3.0)) * 0.018 * sand + bowls(p, 70.0, 0.4) + bowls(p + 31.0, 21.0, 0.4) + many2(p * 0.6) * 0.3; }`,
        tone: `float high = smoothstep(60.0, 260.0, far), lum = dot(c, vec3(0.33)); c = mix(c, vec3(0.37, 0.185, 0.105) * (0.72 + 0.56 * many2(p * 0.021)) * (0.88 + 0.24 * many2(p * 0.16 + 9.0)), high * 0.75); // (from afar the picture of the ground gives way to its great patches: no tile is seen)
          vec2 off2 = (vec2(many2(p * 0.22), many2(p * 0.22 + 40.0)) - 0.5) * 1.6 + (vec2(soft2(p * 1.3), soft2(p * 1.3 + 30.0)) - 0.5) * 0.5, wy = (p + off2 - vec2(${FIELD[0].toFixed(1)}, ${FIELD[1].toFixed(1)})) / vec2(${FIELD[2].toFixed(1)}, ${FIELD[3].toFixed(1)}); vec4 ow = step(max(abs(wy.x - 0.5), abs(wy.y - 0.5)), 0.498) * texture2D(uWay, wy); float mine = max(smoothstep(0.06, 0.95, ow.r) * smoothstep(0.0, 0.012, uDone - ow.g), smoothstep(0.06, 0.95, ow.b) * smoothstep(0.0, 0.012, uDone - ow.a)), olds = texture2D(uTrack, (p + off2) / ${(2 * HALF).toFixed(1)} + 0.5).r * step(max(abs(p.x), abs(p.y)), ${HALF - 12}.0); float road = max(smoothstep(0.08, 0.80, olds) * 0.85, mine * 1.1) * (0.78 + 0.4 * many2(p * 0.35));
          c *= mix(vec3(1.14, 1.06, 0.98), vec3(0.9, 0.86, 0.84), smoothstep(0.4, 0.65, many2(p * 0.045))); c *= mix(vec3(1.0), vec3(0.40, 0.33, 0.33), clamp(road, 0.0, 1.0));
          // sand that runs over the ground in ribbons
          if (uBlow > 0.01) { vec2 q = p - uRun * 0.8, x_ = vec2(dot(q, uWind), dot(q, vec2(-uWind.y, uWind.x))); float s = many2(x_ * vec2(0.22, 1.5)) * 0.7 + many2(x_ * vec2(0.9, 5.0) + 7.0) * 0.3; c = mix(c, vec3(0.52, 0.285, 0.165), smoothstep(0.50, 0.68, s) * 0.60 * uBlow * smoothstep(45.0, 8.0, length(p - uAt.xz) - 25.0)); }
          // and the shadow of the great column
          { vec2 to = normalize(vec2(${SUN.x.toFixed(4)}, ${SUN.z.toFixed(4)})), v = uAt.xz - p; float along = dot(v, to); for (int i = 0; i < 2; i++) { v = uAt.xz + way_(max(0.0, along) * 0.668, ${FOOT.toFixed(1)}, uLean, uTime, 0.0) - p; along = dot(v, to); } float y = max(0.0, along) * 0.668, g = girth_(y, ${FOOT.toFixed(1)}), off_ = abs(v.x * to.y - v.y * to.x) / g, in_ = length(uAt.xz - p) / (${(FOOT * 1.7).toFixed(1)});
            float s = smoothstep(1.15, 0.55, off_ + (soft2(p * 0.07 + uTime * 0.15) - 0.5) * 0.35) * smoothstep(-g, g * 0.3, along) * exp(-y / 420.0); s = max(s, smoothstep(1.1, 0.6, in_) * 0.9); c *= 1.0 - 0.62 * s; }`,
      },
    });
    // the other ones, far off over the plain
    [[9, 620, 1.25], [13, 900, -1.0], [7, 420, 1.6]].forEach(([f, t, s], i) => { const o = dust.all[i + 1].own; o.uFoot.value = f, (o.uTall.value = t), (o.uSpin.value = s), (o.uDens.value = 0.75), o.uLean.value.set(0.05 + 0.03 * i, 0.03 - 0.03 * i); });
    const sand = saltation({ scene, phone }), sparks = Array.from({ length: phone ? 36 : 46 }, () => spark(scene, random)), glint = glints({ scene, phone }, random), flashes = Array(FLASH).fill(0);
    const people = [astronaut({ hands: [[-0.2, 1.62, 0.42], [0.62, 1.12, 0.2]], elbows: [[-0.42, 1.42, 0.3], [0.5, 1.26, 0.05]], feet: [[-0.2, 0.1, 0.12], [0.2, 0.1, -0.12]] }), astronaut({ hands: [[-0.86, 1.50, 0.16], [0.86, 1.54, 0.14]], elbows: [[-0.52, 1.42, 0.02], [0.52, 1.44, 0.02]], feet: [[-0.26, 0.1, 0.05], [0.24, 0.1, 0.0]] })];
    for (const [i, [x, z, a]] of [[3.0, -11.5, -0.5], [-4.7, 14.7, Math.PI - 0.4]].entries()) { const who = people[i]; who.position.set(x, height(x, z) - 0.02, z), (who.rotation.y = a), who.traverse((o) => o.isMesh && (o.castShadow = true)), scene.add(who); }
    const self = ownBody(phone); scene.add(self); self.traverse((o) => o.isInstancedMesh && o.material.color.getHex() === 0xf2f6fa && o.material.color.set(0x7a5a46)); // (on Mars it is red dust that sticks to the toes)
    const puff_ = touchdown(ctx), far_ = horizon(ctx), trail = prints(ctx), pane = glass(ctx), heard = V(0, 0, 0), ear = (x, y, z) => heard.set(x, y, z).applyMatrix4(camera.matrixWorldInverse), lastStep = V(HERE[0], 0, HERE[1]); let next = 0, foot = 1, dusty = 0, laid = false;
    mirror(renderer, scene, 0xc08a66, 0x5a2a18, SUN, 0.5);

    const eye = V(0, 0, 0), to = V(0, 0, 0), run = marks_.uRun.value, light0 = lamp.intensity, clear = scene.fog.density, mine = new Set(scene.children), sharp = { ask: false }; let sink = null, touch = -99, dip = 0, posts = null, stage = -1, guided = false, begun = null, before = null, held = null, cy = null, cp = 0, gone = OVER - 370, toured = false, deep = 0, dark = 0, shade = 0;
    const wide_ = (k) => { const own = camera.aspect < 1 ? 76 : 62; camera.fov = 80 + (own - 80) * k; camera.updateProjectionMatrix(); }; // (the wide view of the tour closes to that of the walk on the way down, not at a stroke)
    const way = (s, out) => WAY.getPointAt(Math.max(0, Math.min(1, s / LONG)), out), mix_ = (a, b, k) => a + (b - a) * k;
    return {
      sharp, bloom: [0.32, 0.5, 0.95],
      update(dt, now, rig) {
        posts ??= scene.children.filter((o) => o.isMesh && !mine.has(o)); time.value = now, (sky.material.uniforms.uTime.value = now); if (before !== null && now < before - 1) (begun = null), (toured = false), (gone = OVER - 370); const step_ = before === null ? dt : Math.max(dt, now - before); before = now;
        // (after the last words one is set down again, at once if the visitor wants to walk; with both boots on the ground the walk is free)
        if (begun && (held || (guided && stage === 4))) { const t = now - begun.at; if (t < 0.5) sink = null; if (sink === null && (t > ALOFT || (held && Math.hypot(rig.position.x - HERE[0], rig.position.z - HERE[1]) > 0.4))) sink = t; if (held) wide_(sink === null ? 0 : smooth(t - sink, 1, DOWN)); if (held && sink !== null && t > sink + DOWN + 3.2) (held = null), (cy = null), (sink = null); }
        const led = guided || !!held, at_ = held ? 4 : stage, t = begun ? now - begun.at : 0; for (const o of posts) o.visible = !led;
        // ---- where it is
        let side = 0; if (!led) { gone += dt * (toured ? 3 + 7 * smooth(Math.abs(gone - OVER), 15, 110) : 1.5); if (gone > OVER + 620) gone = OVER - 420; marks_.uDone.value = Math.max(toured ? marks_.uDone.value : 0, Math.min(1, gone / LONG)); }
        else {
          const from = begun?.gone ?? gone; if (at_ < 0) gone = Math.min(OVER - 330, gone + dt * 9);
          else if (at_ === 0) gone = mix_(from, OVER - 74, smooth(t, -3, 19.5) * 1.03 - 0.03 * (1 - smooth(t, 0, 4)));
          else if (at_ === 1) gone = mix_(from, OVER, 1 - (1 - Math.min(1, t / 6.2)) ** 1.5) + 0.06 * Math.max(0, t - 6.2);
          else if (at_ === 2) gone = mix_(from, OVER + 16, smooth(t, 0, 5.5)) + 0.12 * Math.max(0, t - 5.5);
          else if (at_ === 3) gone = from + 5.5 * t * smooth(t, 0, 3) + 2.0 * t;
          else gone = from + 6 * t;
          marks_.uDone.value = Math.min(1, gone / LONG);
        }
        const at = big.uAt.value; way(gone, at); { const near = !led ? smooth(Math.abs(gone - OVER), 120, 20) : 1; at.x += (rig.position.x - HERE[0]) * near, (at.z += (rig.position.z - HERE[1]) * near); } at.y = height(at.x, at.z) - 0.6;
        dust.all.slice(1).forEach((o, i) => { const a = now * 0.012 * (i + 1) + i * 2.3, x = [-340, 300, 470][i] + Math.sin(a) * 70, z = [-620, -760, 420][i] + Math.cos(a * 1.3) * 60; o.own.uAt.value.set(x, height(x, z) - 2, z); });
        camera.getWorldPosition(eye); const dx = at.x - rig.position.x, dz = at.z - rig.position.z, d = Math.hypot(dx, dz);

        // ---- where one looks
        const floor = height(rig.position.x, rig.position.z); let lift = 0, sway = 0, back = 0;
        if (led) {
          if (cy === null) (cy = camera.rotation.y), (cp = camera.rotation.x); const face = Math.atan2(-dx, -dz), turn = (a, k) => { cy += Math.atan2(Math.sin(a - cy), Math.cos(a - cy)) * (1 - Math.exp(-step_ * k)); }, nod = (a, k) => { cp += (a - cp) * (1 - Math.exp(-step_ * k)); };
          if (at_ < 0) turn(face, 1.0), nod(0.13, 1.0); else if (at_ === 0) turn(face, 1.4), nod(0.13 + 0.26 * smooth(t, 7, 18), 0.9);
          else if (at_ === 1) { if (t < 4) turn(face, 1.2), nod(0.16, 1.2); else cy += dt * 0.10 * smooth(t, 4, 7), nod(t < 15.2 ? 1.22 : -1.16, t < 15.2 ? 0.75 : 1.1); }
          else if (at_ === 2) cy += dt * 0.13, nod(0.10, 1.0);
          else if (at_ === 3) turn(face, 1.3), nod(0.20, 1.0);
          else { const fall = sink === null ? 0 : t - sink, k = smooth(Math.min(t, sink ?? t), 1.0, 13); lift = Math.max(0, 235 * k * (1 - smooth(fall, 0, DOWN + 0.09)) - 0.07); loud.hit("down", fall, DOWN, { volume: 0.75, pitch: 62, long: 0.7, sharp: 420 }), loud.hit("grit", fall, DOWN + 0.05, { volume: 0.16, pitch: 1500, long: 1.1, sharp: 3200 }); { const a = fall - DOWN; if (a >= 0 && now - touch > 20) { touch = now - Math.min(a, 1); puff_.u.uFeet.value.set(rig.position.x, floor, rig.position.z), puff_.u.uSlope.value.set(sand.u.uFloor.value.x, sand.u.uFloor.value.z); for (const f of [-1, 1]) trail.step(rig.position.x, rig.position.z, FACE, f); } dip = a > 0 ? 0.15 * a * 6 * Math.exp(1 - a * 6) : 0; lift -= dip; } way(Math.min(LONG, OVER + 420), to); to.lerp(at, 0.5); const a = Math.atan2(-(to.x - HERE[0]), -(to.z - HERE[1])) + 0.16 * Math.sin((t - 14) * 0.045); if (fall > 0) turn(FACE, 0.3 + 1.5 * smooth(fall, 0, 5)), nod(fall < 5.4 ? mix_(-0.46, -0.10, smooth(fall, 2, 5)) : fall < DOWN + 0.7 ? -1.08 : 0, fall < 5.4 ? 0.6 + 1.8 * smooth(fall, 2, 5) : fall < DOWN + 0.7 ? 1.7 : 1.2 + 3 * smooth(fall, DOWN + 0.7, DOWN + 2.4)); else turn(a, 0.8), nod(mix_(0.10, -0.46, smooth(t, 1.5, 9)), 1.2); back = 130 * smooth(Math.min(t, sink ?? t), 2, 14) * (1 - smooth(fall, 0, DOWN - 2)); }
          const shake = deep * (at_ === 1 && t > 6 ? 0.25 : 1); sway = 0.007 * shake * (Math.sin(now * 7.3) + 0.6 * Math.sin(now * 12.1 + 1)); camera.rotation.set(Math.max(-1.5, Math.min(1.5, cp + camera.rotation.x + sway)), cy + (at_ === 4 ? Math.atan2(Math.sin(camera.rotation.y - FACE), Math.cos(camera.rotation.y - FACE)) * smooth(t, 3, 5) : camera.rotation.y) + sway * 0.7, sway * 0.8); camera.position.y += lift, (camera.position.x += Math.sin(cy) * back), (camera.position.z += Math.cos(cy) * back);
        }
        camera.updateWorldMatrix(true, false), camera.getWorldPosition(eye); const up = smooth(eye.y - floor, 3, 30);

        // ---- how deep in it one stands: in = the clear middle, wall = the thick of it
        const s = d / 24, wall = smooth(s, 1.9, 1.0) * smooth(s, 0.28, 0.55) * (1 - up), mid = smooth(s, 0.5, 0.2) * (1 - up); deep += (Math.max(wall, mid * 0.35) - deep) * Math.min(1, step_ * 2.2), (dark += (wall - dark) * Math.min(1, step_ * 2.0));
        const along = (dx * SUN.x + dz * SUN.z) / Math.hypot(SUN.x, SUN.z), off = Math.abs(dx * SUN.z - dz * SUN.x) / Math.hypot(SUN.x, SUN.z), hid = smooth(off / (17 + along * 0.02), 1.2, 0.5) * smooth(along, -10, 12) * Math.exp(-Math.max(0, along) / 600) * (1 - up); shade += (Math.max(hid * 0.85, wall, mid * 0.55) - shade) * Math.min(1, step_ * 2.5);
        big.uThin.value = 1 + 3.4 * mid, (big.uMid.value = mid), sky.material.uniforms.uTop.value.copy(top0).lerp(bright, mid), (big.uGloom.value = dark * (led && at_ === 2 ? 1 : 0.35)), (big.uDens.value = (1 + 0.5 * dark + 1.1 * mid) * (led ? 1 : smooth(gone, OVER - 420, OVER - 390) * smooth(gone, OVER + 620, OVER + 560))); scene.fog.density = (clear + 0.040 * dark + 0.004 * mid) , scene.fog.color.copy(air.copy(haze).lerp(dim, 0.72 * dark)), (lamp.intensity = light0 * (1 - 0.80 * shade));
        // wind: round the column the same way as its dust, faster the nearer
        { const k = smooth(d, 150, 25), v = 7.5 * k, wx = d > 0.5 ? dz / d : 1, wz = d > 0.5 ? -dx / d : 0, w = marks_.uWind.value, e = Math.min(1, dt * 1.5); w.set(w.x + (wx - w.x) * e, w.y + (wz - w.y) * e); if (w.lengthSq() > 1e-4) w.normalize(); run.addScaledVector(w, v * dt), (marks_.uBlow.value = k * (1 - 0.4 * mid));
          const u = sand.u; u.uRun.value.copy(run), u.uEye.value.copy(rig.position), u.uFloor.value.set((height(rig.position.x + 2, rig.position.z) - height(rig.position.x - 2, rig.position.z)) / 4, floor, (height(rig.position.x, rig.position.z + 2) - height(rig.position.x, rig.position.z - 2)) / 4), (u.uTime.value = now), (u.uHigh.value = renderer.domElement.height), (u.uShow.value = smooth(d, 110, 40) * (1 - up)), (u.uLight.value = 1 - 0.55 * shade), (sand.points.visible = u.uShow.value > 0.01); }
        // ---- the dust one throws up oneself, and what stands on the horizon
        { const u = puff_.u, age = now - touch; (puff_.points.visible = age >= 0 && age < 6.5), (u.uAge.value = age), (u.uHigh.value = renderer.domElement.height), (u.uLight.value = 1 - 0.55 * shade); }
        far_.ring.position.copy(eye), (far_.u.uRise.value = Math.max(0, eye.y)), (far_.u.uShow.value = 1 - smooth(Math.max(dark, mid), 0.3, 0.8)), (far_.ring.visible = far_.u.uShow.value > 0.01);
        // ---- sparks
        for (let i = 0; i < FLASH; i++) (flashes[i] *= Math.exp(-dt * 13)), (dust.flash.value[i].w = flashes[i]);
        const live = at_ === 2 && led ? smooth(t, 3.0, 5.5) * smooth(t, 16.8, 15) : led ? 0 : dark; for (const b of sparks) { b.wait -= dt;
          if (b.t < 0 && b.wait < 0 && live > 0.4) { const wide = camera.aspect < 0.7 ? 0.42 : 0.75, a = camera.rotation.y + (random() * 2 - 1) * wide, r = 1.5 + random() ** 1.4 * 5.5, x = eye.x - Math.sin(a) * r, z = eye.z - Math.cos(a) * r, y = Math.max(height(x, z) + 0.15, eye.y + (random() - 0.42) * r * 0.95); b.strike(x, y, z, (0.018 + 0.015 * r) * (0.55 + 1.3 * random() ** 2.2)); const j = (next = (next + 1) % FLASH); dust.flash.value[j].set(x, y, z, 0), (flashes[j] = Math.min(0.4, r / 9)); loud.snap(ear(x, y, z), Math.min(0.5, 0.85 / r) * (0.5 + 0.5 * random()), 2400 + 2200 * random()); }
          if (b.t >= 0) { b.t += dt; const again = b.life > 0.2 && b.t > 0.09 ? b.t - 0.09 : b.t, on = b.t < b.life ? Math.exp(-Math.max(0, again - 0.02) * 17) * (again < b.t ? 0.8 : 1) : 0; b.show(on, on * 0.22); if (b.t > b.life) (b.t = -1), (b.wait = 0.05 + random() * 0.9); } }
        { const u = glint.u; u.uEye.value.copy(eye), (u.uTime.value = now), (u.uLive.value = live), (u.uHigh.value = renderer.domElement.height), (glint.points.visible = live > 0.02); }
        people[0].visible = !led || at_ < 1 || (at_ === 1 && t < 5), (people[1].visible = !led || at_ >= 3);
        self.visible = led && ((at_ === 1 && t > 14) || (at_ === 4 && sink !== null && t - sink > 5)) && camera.rotation.x < -0.2; if (self.visible) { const a = camera.rotation.y; self.rotation.set(0, a + Math.PI, 0), self.position.set(eye.x + Math.sin(a) * 0.25, eye.y - 1.66 + (at_ === 4 ? dip : 0), eye.z + Math.cos(a) * 0.25); }
        // ---- one's own prints: on the walk step by step; on the tour those of the way here, and the wind blurs them
        if (led) { if (at_ === 1 && t > 11 && !laid) { laid = true, trail.clear(); const a = cy + 0.40; for (let i = 0; i < 9; i++) { const r = 0.95 + i * 0.60, w = a + Math.sin(i * 0.5) * 0.05; trail.step(rig.position.x - Math.sin(w) * r, rig.position.z - Math.cos(w) * r, a + Math.PI, i % 2 ? 1 : -1); } } if (at_ !== 1) laid = laid && at_ > 1; trail.keep.value = at_ === 1 ? 1 - 0.3 * smooth(t, 16, 23) : 0.45; }
        else { trail.keep.value = Math.min(1, trail.keep.value + dt * 0.2); const sx = rig.position.x - lastStep.x, sz = rig.position.z - lastStep.z, far = Math.hypot(sx, sz); if (far > 5) lastStep.set(rig.position.x, 0, rig.position.z); else if (far > 0.68 && eye.y - floor < 1.85) { foot = -foot, trail.step(rig.position.x, rig.position.z, Math.atan2(-sx, -sz), foot), lastStep.set(rig.position.x, 0, rig.position.z); } }
        trail.sunny.value = 1 - 0.80 * shade;
        // ---- dust on the glass: it settles in the thick of it and is blown off in the clear
        dusty = Math.max(0, Math.min(1, dusty + step_ * (wall > 0.3 ? 0.085 * wall : dusty > 0.22 ? -0.045 : 0) - step_ * 0.05 * up)); { const u = pane.u, glare = Math.max(0, camera.getWorldDirection(heard).dot(SUN)) ** 4 * (1 - shade); (pane.mesh.visible = dusty > 0.05), (u.uDust.value = dusty), (u.uWide.value = camera.aspect), u.uLight.value.setRGB(0.42, 0.215, 0.11).multiplyScalar((0.45 + 0.75 * (1 - shade)) * (1 + 1.6 * glare) + 0.25 * Math.max(...flashes)); }
        dust.draw(now, camera);
        // ---- four gusts run round in the wall: from afar they come from where it stands, in its middle they circle one's head
        for (let i = 0; i < 4; i++) { const a = now * (0.95 + 0.13 * i) + i * 1.7, r = 15 + 3 * Math.sin(now * 0.4 + i), x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r, far = Math.hypot(x - eye.x, z - eye.z, eye.y - floor - 1.7); loud.around("gust" + i, ear(x, eye.y + 2 * Math.sin(now * 0.7 + i * 2), z), (1.9 * smooth(far, 190, 4) ** 2 + 0.05) * (0.55 + 0.45 * Math.sin(now * (1.1 + 0.3 * i) + i * 2)) * (1 - 0.6 * up), 420 + 260 * i + 500 * smooth(far, 40, 5)); }
        const close = smooth(d, 240, 20) * (1 - 0.75 * up); loud.rumble(0.06 + 0.55 * close * (1 - 0.6 * mid), 55 + 50 * close), loud.hiss(0.06 + 0.45 * close * (1 - 0.72 * mid) * (0.8 + 0.2 * Math.sin(now * 3.1)), 650 + 900 * close);
      },
      telling: (dt, i, led) => { if (i !== stage || led !== guided) { if (guided && !led && stage === 4) (held = before ?? 0), wide_(0); else if (led && !guided) (held = null), (cy = null); if (led && i === 0 && !guided) gone = OVER - 335; if (led) toured = true; if (!held) begun = { at: before ?? 0, gone }; } (stage = i), (guided = led); },
      dispose: () => (loud.stop(), dust.dispose()),
    };
  },
};
