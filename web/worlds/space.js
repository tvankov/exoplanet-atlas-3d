// Building blocks of the far places: banded giant planets (with polar cyclones and the shadow of the rings), rings, drifting particles,
// soft lights, rugged rocks.
import { shared } from "../freemodel.js";
import * as THREE from "three";
import { V, rand, noise, glow, crease } from "./kit.js";

const GLSL = `
float h3(vec3 p) { p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float f3(vec3 p) { return n3(p) * 0.5 + n3(p * 2.03) * 0.25 + n3(p * 4.11) * 0.14 + n3(p * 8.3) * 0.07 + n3(p * 17.0) * 0.04; }
`;

function bandPicture(colours) {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 512;
  const g = c.getContext("2d"), grad = g.createLinearGradient(0, 0, 0, 512);
  colours.forEach((colour, i) => grad.addColorStop(i / (colours.length - 1), colour));
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 512);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  return map;
}

// o: { colours: [north ... south], turb, flow, sun (Vector3, kept), poles: true for cyclones round the north pole, ring: [inner, outer] in
//      units of the radius for their shadow, spot: [x,y,z,size] a dark or red oval, spotColour, rim: colour of the air at the limb }
export function giant(radius, o) {
  const uniforms = {
    uBands: { value: bandPicture(o.colours) }, uSun: { value: o.sun }, uTime: { value: 0 }, uTurb: { value: o.turb ?? 0.06 }, uFlow: { value: o.flow ?? 0.01 },
    uPoles: { value: o.poles ? 1 : 0 }, uCirrus: { value: o.cirrus ? 1 : 0 }, uRingIn: { value: o.ring?.[0] ?? 0 }, uRingOut: { value: o.ring?.[1] ?? 0 },
    uSpot: { value: new THREE.Vector4(...(o.spot ?? [0, 0, 1, 0])) }, uSpotColour: { value: new THREE.Color(o.spotColour ?? 0x000000) }, uRim: { value: new THREE.Color(o.rim ?? 0x6080a0) }, uSize: { value: radius }, uShade: { value: o.shade ?? 1 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: "varying vec3 vP, vN, vW; void main() { vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `${GLSL}
      uniform sampler2D uBands; uniform vec3 uSun, uSpotColour, uRim; uniform vec4 uSpot; uniform float uTime, uTurb, uFlow, uPoles, uCirrus, uRingIn, uRingOut;
      varying vec3 vP, vN, vW;
      uniform float uSize, uShade;
      vec3 turn(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c); }
      void main() {
        // the belts slide against each other only a little: a shear that kept on growing would draw everything out into smears
        float spin = uTime * uFlow;
        vec3 p = normalize(vP), q = turn(p, spin + 0.09 * sin(p.y * 14.0) * sin(spin * 9.0));
        float swirl = f3(q * vec3(3.0, 11.0, 3.0) + f3(q * 6.0) * 1.6);
        float lat = 0.5 - asin(clamp(p.y, -1.0, 1.0)) / 3.14159 + (swirl - 0.5) * uTurb;
        vec3 col = texture2D(uBands, vec2(0.5, 1.0 - clamp(lat, 0.002, 0.998))).rgb;
        col *= 0.86 + 0.28 * f3(q * vec3(9.0, 34.0, 9.0) + swirl * 3.0);
        // close to it, the belts break up into finer and finer curls; from far that would only flicker
        float close = 1.0 - smoothstep(0.25, 1.6, length(cameraPosition - vW) / uSize);
        if (close > 0.0) col *= 1.0 + close * ((f3(q * vec3(34.0, 120.0, 34.0) + f3(q * 40.0) * 2.5) - 0.5) * 0.62 + (f3(q * vec3(110.0, 380.0, 110.0) + swirl * 20.0) - 0.5) * 0.24);
        if (uPoles > 0.5 && abs(p.y) > 0.55) {
          float up = sign(p.y), y = abs(p.y);
          float cap = smoothstep(0.62, 0.9, y);
          vec3 w = vec3(f3(p * 16.0), f3(p * 16.0 + 7.0), f3(p * 16.0 + 13.0)) - 0.5;
          float lace = f3(p * 34.0 + w * 7.0), grain = f3(p * 110.0 + w * 9.0);
          vec3 sea = mix(vec3(0.025, 0.05, 0.10), vec3(0.13, 0.20, 0.30), smoothstep(0.32, 0.7, lace));
          sea = mix(sea, vec3(0.30, 0.24, 0.20), smoothstep(0.55, 0.75, f3(p * 9.0 + w * 4.0)) * 0.7);
          sea *= 0.78 + 0.44 * grain;
          col = mix(col, sea, cap);
          int count = up > 0.0 ? 9 : 6;
          for (int i = 0; i < 9; i++) {
            if (i >= count) break;
            float seed = h3(vec3(float(i), 3.0, up + 2.0)), other = h3(vec3(float(i), 11.0, up + 5.0));
            float a = float(i - 1) * 6.28318 / float(count - 1) + (seed - 0.5) * 0.12;
            float off = i == 0 ? 0.0 : (up > 0.0 ? 0.138 : 0.15) * (0.95 + 0.1 * other);
            vec3 c = vec3(sin(a) * sin(off), up * cos(off), cos(a) * sin(off));
            float size = (up > 0.0 ? 0.056 : 0.078) * (0.88 + 0.24 * seed);
            vec3 d = p - c;
            if (length(d) > size * 1.7) continue;
            vec2 flat2 = d.xz + (w.xz * 0.55 + (vec2(lace, grain) - 0.5) * 0.3) * size;
            float r = length(flat2) / size;
            // the arms wind inwards and turn: one way in the north, the other in the south
            float ang = atan(flat2.y, flat2.x) + up * (log(r + 0.07) * (1.7 + other * 1.6) + uTime * (0.16 + seed * 0.12)) + seed * 6.0;
            vec2 round2 = vec2(cos(ang), sin(ang));
            float broad = f3(vec3(round2 * 1.7, r * 2.2 + seed * 9.0));
            float fine = f3(vec3(round2 * 5.0, r * 7.0 + other * 9.0));
            float arms = 0.5 + 0.5 * sin(ang * floor(2.0 + other * 3.0) + broad * 5.0);
            float cloud = clamp(arms * 0.45 + (broad - 0.5) * 1.5 + (fine - 0.5) * 1.3 + 0.28, 0.0, 1.0);
            vec3 warm = mix(vec3(0.95, 0.93, 0.88), vec3(0.93, 0.74, 0.52), smoothstep(0.35, 0.8, other));
            vec3 storm = mix(vec3(0.035, 0.07, 0.14), vec3(0.34, 0.45, 0.58), smoothstep(0.08, 0.55, cloud));
            storm = mix(storm, warm, smoothstep(0.5, 0.95, cloud));
            storm = mix(storm, mix(vec3(0.02, 0.035, 0.07), vec3(0.8, 0.82, 0.84), step(0.5, seed) * fine), smoothstep(0.24, 0.02, r));
            storm *= 0.86 + 0.28 * grain;
            col = mix(col, storm, smoothstep(1.55, 0.62, r + (fine - 0.5) * 0.7));
          }
        }
        if (uSpot.w > 0.0) {
          vec3 d = (turn(p, spin) - normalize(uSpot.xyz)) * vec3(1.0, 1.8, 1.0);
          col = mix(col, uSpotColour, smoothstep(uSpot.w, uSpot.w * 0.55, length(d) + (swirl - 0.5) * 0.08));
        }
        if (uCirrus > 0.5) {
          // bright high clouds drawn out along the winds, each belt at its own speed, and the companion south of the dark storm
          float white = 0.0;
          for (int i = 0; i < 5; i++) {
            float k = float(i);
            float lat = i == 0 ? 0.55 : i == 1 ? -0.12 : i == 2 ? -0.64 : i == 3 ? 0.3 : -0.52;
            vec3 c = turn(p, uTime * (0.018 + k * 0.009) + k * 1.7);
            float y = p.y - lat + (f3(c * 5.0 + k) - 0.5) * 0.09;
            float belt = exp(-y * y / (i == 1 || i == 2 ? 0.0022 : 0.0009));
            float patchy = smoothstep(0.46, 0.7, f3(c * vec3(2.4, 6.0, 2.4) + k * 3.0));
            float thread = f3(c * vec3(5.0, 75.0, 5.0) + f3(c * 13.0) * 2.5) * 0.65 + f3(c * vec3(15.0, 170.0, 15.0)) * 0.35;
            white += belt * patchy * smoothstep(0.36, 0.74, thread);
          }
          vec3 d = (q - normalize(vec3(0.17, -0.55, 1.0))) * vec3(1.1, 4.2, 1.1);
          float wisp = f3(q * vec3(14.0, 70.0, 14.0) + f3(q * 20.0) * 3.0);
          white += smoothstep(0.34, 0.04, length(d) + (wisp - 0.5) * 0.45) * smoothstep(0.3, 0.7, wisp);
          col = mix(col, vec3(0.97, 0.98, 1.0), clamp(white, 0.0, 0.95));
        }
        vec3 n = normalize(vN), sun = normalize(uSun), eye = normalize(cameraPosition - vW);
        float light = smoothstep(-0.12, 0.6, dot(n, sun));
        if (uRingOut > 0.0 && abs(sun.y) > 0.001) {
          float t = -p.y / sun.y;
          if (t > 0.0) { float r = length((p + sun * t).xz); if (r > uRingIn && r < uRingOut) light *= 0.32 + 0.3 * step(0.5, fract(r * 11.0)); }
        }
        float limb = 0.45 + 0.55 * pow(max(dot(n, eye), 0.0), 0.5);
        col = col * (light * limb * 1.3 * uShade + 0.018);
        col += uRim * pow(1.0 - max(dot(n, eye), 0.0), 3.0) * (light + 0.05);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 160, 120), material);
}

// flat rings of countless pieces, with their gaps; stripes: [[from 0..1, to 0..1, colour, opacity]]
export function rings(inner, outer, stripes, seed = 3) {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 4;
  const g = c.getContext("2d"), random = rand(seed);
  for (const [a, b, colour, alpha] of stripes)
    for (let x = Math.floor(a * 2048); x < b * 2048; x += 2) {
      g.globalAlpha = alpha * (0.45 + 0.35 * random() + 0.2 * noise(x / 23, seed));
      g.fillStyle = colour;
      g.fillRect(x, 0, 2, 4);
    }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  const shape = new THREE.RingGeometry(inner, outer, 256, 4), at = shape.attributes.position, uv = shape.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setXY(i, (Math.hypot(at.getX(i), at.getY(i)) - inner) / (outer - inner), 0.5);
  shape.rotateX(-Math.PI / 2);
  return new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false }));
}

export const SATURN_RINGS = [[0, 0.2, "#6a5c4c", 0.25], [0.2, 0.55, "#d8c4a0", 0.92], [0.55, 0.62, "#8a7860", 0.6], [0.62, 0.66, "#000000", 0.05], [0.66, 0.9, "#c8b494", 0.75], [0.9, 0.93, "#000000", 0.05], [0.93, 1, "#b0a080", 0.5]];

let dot = null;
const softDot = () => (dot ??= shared(glow(1, [[0, "rgba(255,255,255,1)"], [0.4, "rgba(255,255,255,0.65)"], [1, "rgba(255,255,255,0)"]]).material.map));

// a swarm of soft grains; set(i, x, y, z) and then done()
export function swarm(scene, n, size, colour, { glowing = false, opacity = 0.8, fog = false } = {}) {
  const at = new Float32Array(n * 3), geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(at, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({ color: colour, size, map: softDot(), transparent: true, opacity, depthWrite: false, fog, blending: glowing ? THREE.AdditiveBlending : THREE.NormalBlending }));
  points.frustumCulled = false;
  scene.add(points);
  return { at, points, set: (i, x, y, z) => (at[i * 3] = x, at[i * 3 + 1] = y, at[i * 3 + 2] = z), done: () => (geometry.attributes.position.needsUpdate = true) };
}

export function light(size, inner, outer = "rgba(0,0,0,0)", mid = null) {
  const sprite = glow(size, mid ? [[0, inner], [0.25, mid], [1, outer]] : [[0, inner], [1, outer]]);
  sprite.material.fog = false;
  return sprite;
}

// an uneven, cratered lump
export function lump(radius, seed, colour, { rough = 0.35, detail = 40, flat = [1, 1, 1], craters = 24 } = {}) {
  const random = rand(seed), shape = new THREE.IcosahedronGeometry(1, detail);
  const at = shape.attributes.position, v = V(0, 0, 0), colours = new Float32Array(at.count * 3), base = new THREE.Color(colour);
  const pits = Array.from({ length: craters }, () => [V(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), 0.06 + random() ** 2 * 0.4]);
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i).normalize();
    let r = 1 + (noise(v.x * 1.8 + seed, v.y * 1.8 + v.z) - 0.5) * rough + (noise(v.z * 6, v.x * 6 - v.y * 5 + seed) - 0.5) * rough * 0.3 + (noise(v.y * 19, v.z * 19 + v.x * 13) - 0.5) * rough * 0.08;
    let tone = 0.75 + noise(v.x * 9 + seed, v.y * 9 + v.z * 4) * 0.55;
    for (const [c, s] of pits) {
      const d = v.distanceTo(c) / s;
      if (d < 1.5) (r += (d < 1 ? (d * d - 1) * s * 0.14 : 0) + s * 0.045 * Math.exp(-(((d - 1) / 0.22) ** 2))), d < 1 && (tone -= (1 - d) * 0.14);
    }
    at.setXYZ(i, v.x * r * radius * flat[0], v.y * r * radius * flat[1], v.z * r * radius * flat[2]);
    colours.set([base.r * tone, base.g * tone, base.b * tone], i * 3);
  }
  crease(shape, 0.5);
  shape.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  return new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0.02 }));
}
