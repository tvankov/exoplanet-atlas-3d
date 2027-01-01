// The Sun through its old age: a boiling surface, its crown and loops, rocky planets that start to glow, and the nebula it leaves.
import { shared } from "../freemodel.js";
import * as THREE from "three";
import { V, rand } from "./kit.js";
import { glow } from "./kit.js";
import { noiseTexture } from "../futurescene.js";
import { corona } from "./kit.js";

// the materials of the future film (futurescene.js): the same value noise from a picture, the same colours
export const FILM = `
  uniform sampler2D uNoise;
  float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    vec2 v = textureLod(uNoise, (i.xy + vec2(37.0, 17.0) * i.z + f.xy + 0.5) / 256.0, 0.0).rg; return mix(v.g, v.r, f.z); }
  float film4(vec3 p) { float v = 0.0, a = 0.54; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.13 + 3.1; a *= 0.5; } return v; }
  float film5(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.07 + 3.1; a *= 0.5; } return v; }
  float ridge(vec3 p) { return max(0.0, 1.0 - abs(noise(p) * 2.0 - 1.0)); }
`;
let grainMap = null;
export const filmNoise = () => (grainMap ??= shared(noiseTexture()));

export const NOISE = `
  float h13(vec3 p) { p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  vec3 h33(vec3 p) { return vec3(h13(p), h13(p + 19.19), h13(p + 47.53)); }
  float vn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h13(i), h13(i + vec3(1,0,0)), f.x), mix(h13(i + vec3(0,1,0)), h13(i + vec3(1,1,0)), f.x), f.y), mix(mix(h13(i + vec3(0,0,1)), h13(i + vec3(1,0,1)), f.x), mix(h13(i + vec3(0,1,1)), h13(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.13 + 7.1; a *= 0.5; } return s / 0.9375; }
  // distance to the nearest cell centre and to the next one: their difference draws the dark lanes between cells
  vec2 cells(vec3 x, float t) { vec3 i = floor(x - 0.5), f = x - i; vec2 d = vec2(9.0);
    for (int a = 0; a < 2; a++) for (int b = 0; b < 2; b++) for (int c = 0; c < 2; c++) {
      vec3 g = vec3(float(a), float(b), float(c)), o = h33(i + g);
      o = 0.5 + 0.38 * sin(t + 6.2831 * o);
      float r = length(g + o - f);
      if (r < d.x) { d.y = d.x; d.x = r; } else if (r < d.y) d.y = r;
    }
    return d; }
`;

const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

export function makeSun(phone) {
  const group = new THREE.Group(), body = new THREE.Group();
  const uniforms = { uTime: { value: 0 }, uGrow: { value: 0 }, uFade: { value: 1 }, uNoise: { value: filmNoise() } };
  const surface = new THREE.Mesh(new THREE.SphereGeometry(1, phone ? 180 : 256, phone ? 128 : 180), new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `uniform float uTime, uGrow; varying vec3 vP, vN, vW; ${NOISE}
      void main() {
        vP = normalize(position);
        float swell = (fbm(vP * 2.2 + uTime * 0.07) - 0.5) * 0.11 * uGrow;
        vec3 p = position * (1.0 + swell);
        vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform float uTime, uGrow, uFade; varying vec3 vP, vN, vW; ${FILM}
      void main() {
        float T = uTime, red = smoothstep(0.0, 0.85, uGrow);
        vec3 n = vP;
        float size = mix(13.0, 3.4, red);
        vec3 warp = vec3(noise(n * size * 0.7 + T * 0.07), noise(n * size * 0.7 + 9.0), noise(n * size * 0.7 + 17.0 - T * 0.05)) - 0.5;
        vec3 m = n * size + warp * 1.5;
        float tone = ridge(m + T * 0.12) * 0.45 + ridge(m * 2.3 - T * 0.2) * 0.3 + noise(m * 6.0 + T * 0.3) * 0.25;
        tone += (noise(n * size * 0.35 + 30.0) - 0.5) * mix(0.3, 0.9, red);
        vec3 fm = n * mix(46.0, 34.0, red) + warp * 3.0;
        float grain = noise(fm + T * 0.5) * 0.65 + noise(fm * 2.3 - T * 0.8) * 0.35;
        tone += (grain - 0.5) * mix(0.28, 0.42, red);
        tone -= pow(ridge(m * 3.1 + warp * 2.0 + 5.0), 10.0) * 0.22 * red;
        // a giant: a few huge soft cells of gas welling up, not cracks and seams
        if (red > 0.0) {
          vec3 g = n * 2.3 + warp * 1.2;
          vec3 roll = vec3(film5(g + T * 0.05), film5(g + 11.0 - T * 0.04), film5(g + 23.0)) - 0.5;
          float soft = film5(g * 1.3 + roll * 2.6 + T * 0.06);
          soft = 0.5 + (soft - 0.48) * 2.1 + (noise(n * 30.0 + roll * 5.0 + T * 0.4) - 0.5) * 0.3 + (noise(n * 68.0 - T * 0.6) - 0.5) * 0.2;
          tone = mix(tone, soft, red);
        }
        vec3 hot = mix(vec3(1.0, 0.93, 0.66), vec3(1.0, 0.6, 0.2), red);
        vec3 mid = mix(vec3(1.0, 0.6, 0.1), vec3(0.85, 0.2, 0.03), red);
        vec3 deep = mix(vec3(0.75, 0.25, 0.01), vec3(0.3, 0.03, 0.005), red);
        vec3 col = mix(deep, mid, smoothstep(0.3, 0.6, tone));
        col = mix(col, hot, smoothstep(0.58, 0.92, tone));
        // sunspots while the star is young: a dark core in a streaked, lighter ring
        if (red < 0.99) {
          vec4 spots[5] = vec4[5](vec4(0.35, 0.22, 0.91, 0.085), vec4(0.55, 0.19, 0.81, 0.045), vec4(-0.62, -0.25, 0.74, 0.06), vec4(-0.8, 0.3, -0.52, 0.07), vec4(0.7, -0.2, -0.68, 0.05));
          for (int i = 0; i < 5; i++) {
            float q = distance(vP, normalize(spots[i].xyz)) + (noise(vP * 55.0) - 0.5) * 0.022;
            float halfShade = (1.0 - smoothstep(spots[i].w * 0.85, spots[i].w * 1.05, q)) * (1.0 - red);
            float core = (1.0 - smoothstep(spots[i].w * 0.4, spots[i].w * 0.55, q)) * (1.0 - red);
            col = mix(col, vec3(0.55, 0.2, 0.02) * (0.75 + noise(vP * 160.0) * 0.5), halfShade);
            col = mix(col, vec3(0.1, 0.025, 0.0), core);
          }
        }
        float facing = max(dot(normalize(vN), normalize(cameraPosition - vW)), 0.0);
        col *= mix(0.45, 1.15, pow(facing, mix(0.45, 0.7, red)));
        col = pow(col * mix(0.9, 1.08, red), vec3(mix(2.2, 1.75, red))); // (the film's colours are screen colours)
        gl_FragColor = vec4(col * uFade, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  body.add(surface);

  // loops of glowing gas along the magnetic field
  const loopUniforms = { uTime: uniforms.uTime, uColour: { value: new THREE.Color(0xff7a20) }, uOpacity: { value: 1 } };
  const loopMaterial = new THREE.ShaderMaterial({
    uniforms: loopUniforms, ...additive,
    vertexShader: "varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uTime, uOpacity; uniform vec3 uColour; varying vec2 vUv; varying vec3 vP; ${NOISE}
      void main() {
        float flow = fbm(vP * 14.0 + vec3(0.0, uTime * 0.7, 0.0));
        float a = smoothstep(0.35, 0.75, flow) * sin(3.14159 * vUv.x);
        gl_FragColor = vec4(uColour * 1.6, a * uOpacity);
        #include <colorspace_fragment>
      }`,
  });
  const random = rand(77);
  for (let i = 0; i < 9; i++) {
    const axis = V(random() - 0.5, random() - 0.5, random() - 0.5).normalize();
    const side = V(0, 1, 0).cross(axis).normalize(), span = 0.16 + random() * 0.3, rise = 0.1 + random() ** 2 * 0.32;
    for (let k = 0; k < 4; k++) {
      const wide = span * (1 - k * 0.09), tall = rise * (1 - k * 0.16), off = V(0, 1, 0).cross(side).multiplyScalar((random() - 0.5) * 0.09);
      const points = Array.from({ length: 25 }, (_, j) => {
        const s = j / 24 - 0.5;
        return axis.clone().addScaledVector(side, s * wide).normalize().multiplyScalar(0.99 + Math.cos(s * Math.PI) * tall).add(off.clone().multiplyScalar(Math.cos(s * Math.PI)));
      });
      body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 48, 0.006 + random() * 0.008, 6), loopMaterial));
    }
  }

  // the crown: a sheet that always faces the camera, with streamers flowing outwards
  const crownUniforms = { uTime: uniforms.uTime, uColour: { value: new THREE.Color(0xffc060) }, uOpacity: { value: 1 }, uNoise: uniforms.uNoise };
  const crown = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.ShaderMaterial({
    uniforms: crownUniforms, ...additive,
    vertexShader: "varying vec2 vUv; void main() { vUv = (uv - 0.5) * 5.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uTime, uOpacity; uniform vec3 uColour; varying vec2 vUv; ${FILM}
      void main() {
        float r = length(vUv);
        if (r < 0.96 || r > 2.5) discard;
        float out_ = max(r - 0.985, 0.0), a = atan(vUv.y, vUv.x);
        float tongue = noise(vec3(cos(a) * 7.0, sin(a) * 7.0, out_ * 5.0 - uTime * 0.35)) * 0.65 + noise(vec3(cos(a) * 19.0, sin(a) * 19.0, out_ * 13.0 - uTime * 0.7)) * 0.35;
        float glowing = exp(-out_ / 0.045) * 0.65 + exp(-out_ / (0.1 + 0.28 * tongue * tongue)) * tongue * tongue * 0.9 + exp(-out_ / 0.6) * 0.16;
        glowing *= smoothstep(0.97, 1.0, r) * (1.0 - smoothstep(1.7, 2.5, r));
        gl_FragColor = vec4(uColour, glowing * uOpacity);
        #include <colorspace_fragment>
      }`,
  }));
  // fine rays reaching far out, as in a total eclipse
  const rays = corona(79, 6.4);
  group.add(body, crown, rays);
  const calm = new THREE.Color(0xffb850), old = new THREE.Color(0xff3808), loopCalm = new THREE.Color(0xff7a20), loopOld = new THREE.Color(0xff2a08);
  return {
    group,
    update(now, cam, radius, grow, gone) {
      uniforms.uTime.value = now;
      uniforms.uGrow.value = grow;
      group.visible = gone < 0.99;
      group.scale.setScalar(Math.max(0.05, radius * (1 - gone)));
      body.rotation.y = now * 0.035;
      crown.quaternion.copy(cam.quaternion);
      crownUniforms.uColour.value.copy(calm).lerp(old, grow);
      crownUniforms.uOpacity.value = (1 - gone) * (0.55 + 0.45 * grow); // calm today, wild as a giant
      rays.material.opacity = (1 - grow) * (1 - gone);
      rays.material.rotation = now * 0.008;
      loopUniforms.uColour.value.copy(loopCalm).lerp(loopOld, grow);
      loopUniforms.uOpacity.value = (1 - grow * 0.55) * (1 - gone);
    },
  };
}

// Mercury (with its real map) and Venus (cloud deck): lit by the star in the middle, glowing as it comes close
export function rockPlanet(size, map) {
  const uniforms = { uMap: { value: map }, uHas: { value: map ? 1 : 0 }, uHeat: { value: 0 }, uTime: { value: 0 }, uNoise: { value: filmNoise() } };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 96, 64), new THREE.ShaderMaterial({
    uniforms,
    vertexShader: "varying vec2 vUv; varying vec3 vP, vN, vW; void main() { vUv = uv; vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform sampler2D uMap; uniform float uHas, uHeat, uTime; varying vec2 vUv; varying vec3 vP, vN, vW; ${NOISE} ${FILM}
      void main() {
        vec3 n = normalize(vN), eye = normalize(cameraPosition - vW), sun = normalize(-vW);
        vec3 land;
        if (uHas > 0.5) land = texture2D(uMap, vUv).rgb;
        else {
          float a = uTime * 0.12 * (1.0 - vP.y * vP.y), cs = cos(a), sn = sin(a);
          vec3 v = vec3(cs * vP.x + sn * vP.z, vP.y, cs * vP.z - sn * vP.x);
          vec3 w = vec3(film5(v * 3.0), film5(v * 3.0 + 7.0), film5(v * 3.0 + 13.0)) - 0.5;
          float bands = film5(vec3(v.x * 2.2, v.y * 9.0 + abs(v.x) * 2.0, v.z * 2.2) + w * 3.4);
          float wisps = film5(v * 11.0 + w * 6.0);
          vec3 s = mix(vec3(0.55, 0.33, 0.13), vec3(0.93, 0.72, 0.42), smoothstep(0.3, 0.62, bands));
          s = mix(s, vec3(1.08, 0.96, 0.74), smoothstep(0.55, 0.75, bands * 0.6 + wisps * 0.45));
          land = pow(s * (0.82 + 0.36 * wisps), vec3(2.2));
        }
        float lit = max(dot(n, sun), 0.0);
        vec3 col = land * (lit * 1.3 + 0.035);
        vec2 c = cells(vP * 5.0 + fbm(vP * 4.0), uTime * 0.15);
        float crack = 1.0 - smoothstep(0.0, 0.12, c.y - c.x);
        col = mix(col, col * 0.3, uHeat * 0.7);
        col += vec3(1.6, 0.42, 0.05) * crack * uHeat * (0.5 + 0.7 * lit) + vec3(0.5, 0.07, 0.0) * uHeat * lit;
        col += vec3(1.0, 0.35, 0.08) * pow(1.0 - max(dot(n, eye), 0.0), 3.0) * uHeat;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  return { mesh, uniforms };
}

// what the star leaves behind: the shed shell of the film, a true volume. Thrown off mostly round the waist, so from the front it is a ring.
export function makeNebula(phone, axis) {
  const uniforms = { uNoise: { value: filmNoise() }, uEye: { value: V(0, 0, 9) }, uOut: { value: 0 }, uT: { value: 0 }, uFade: { value: 0 }, uAxis: { value: axis.clone().normalize() } };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(2.42, 48, 32), new THREE.ShaderMaterial({
    uniforms, defines: { STEPS: phone ? 40 : 76 }, side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor,
    vertexShader: "varying vec3 vL; void main() { vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uOut, uT, uFade; uniform vec3 uEye, uAxis; varying vec3 vL; ${FILM}
      void main() {
        vec3 ro = uEye, rd = normalize(vL - uEye);
        float b = dot(ro, rd), h = b * b - (dot(ro, ro) - 5.86);
        if (h <= 0.0) discard;
        h = sqrt(h);
        float from = max(-b - h, 0.0), dt = (-b + h - from) / float(STEPS);
        float at = from + dt * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        float Rs = mix(0.2, 0.86, 1.0 - exp(-uOut * 0.85)) + uOut * 0.014;
        float calm = smoothstep(0.8, 3.2, uOut);
        vec3 col = vec3(0.0);
        float through = 1.0;
        for (int i = 0; i < STEPS; i++) {
          vec3 x = ro + rd * (at + float(i) * dt);
          float r = length(x);
          if (r > 2.42) continue;
          vec3 u = x * vec3(1.0, 1.18, 1.0) / Rs;
          float ru = length(u);
          if (ru >= 1.9) continue;
          vec3 w = vec3(noise(u * 2.1), noise(u * 2.1 + 11.0), noise(u * 2.1 + 23.0)) - 0.5;
          float r1 = length(u + w * mix(0.62, 0.28, calm));
          float n = film4(u * 3.4 + w * 1.6 + vec3(0.0, 0.0, uT * 0.04));
          float fil = 1.0 - abs(noise(u * 8.0 + w * 5.0) * 2.0 - 1.0);
          fil *= fil; fil *= fil;
          float e = (r1 - 1.0) / mix(0.15, 0.12, calm);
          float ring = exp(-e * e) * smoothstep(0.36, 0.68, n);
          float e2 = r1 / 0.7;
          float inner = exp(-e2 * e2 * e2 * e2) * n * n;
          float e3 = (r1 - 1.36) / 0.2;
          float outer = exp(-e3 * e3) * smoothstep(0.42, 0.7, n);
          float axis = dot(u / (ru + 1e-4), uAxis) / 0.5;
          float waist = mix(1.0, 0.04 + 1.7 * exp(-axis * axis), calm);
          ring *= waist;
          inner *= 1.0 - 0.88 * calm;
          outer *= (1.0 - 0.5 * calm) * waist;
          vec3 em = mix(vec3(1.0, 0.5, 0.12), vec3(1.0, 0.86, 0.45), fil) * ring * (0.5 + 3.2 * fil);
          em += vec3(0.25, 0.85, 0.65) * ring * smoothstep(1.02, 0.86, r1) * (0.6 + 2.6 * fil);
          em += vec3(0.04, 0.4, 0.75) * inner * 1.1;
          em += mix(vec3(0.75, 0.06, 0.1), vec3(1.0, 0.25, 0.2), fil) * outer * (0.5 + 2.4 * fil);
          em *= mix(0.55, 1.0, exp(-uOut * 0.6)) * (1.0 + 1.4 * exp(-uOut * 1.3));
          float fade = uFade * (1.0 - smoothstep(1.85, 2.42, r));
          col += through * em * 1.35 * fade * dt;
          through *= exp(-(ring + outer * 0.6 + inner * 0.12) * 1.9 * fade * 0.9 * dt);
          if (through < 0.03) break;
        }
        col *= 1.6;
        float m = max(max(col.r, col.g), col.b), over = max(m - 0.75, 0.0);
        col *= (min(m, 0.75) + over / (1.0 + over * 2.2)) / max(m, 1e-4);
        gl_FragColor = vec4(pow(col, vec3(1.45)), through);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  return {
    group: mesh,
    update(now, cam, size, out, fade) {
      mesh.visible = fade > 0.001;
      mesh.scale.setScalar(size);
      uniforms.uT.value = now;
      uniforms.uOut.value = out;
      uniforms.uFade.value = fade;
      uniforms.uEye.value.copy(cam.position).divideScalar(size);
    },
  };
}

// the white dwarf: a tiny, fierce point with a glare
export function makeDwarf() {
  const group = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 24), new THREE.MeshBasicMaterial({ color: 0xeaf4ff }));
  const halo = glow(7, [[0, "rgba(255,255,255,1)"], [0.14, "rgba(200,225,255,0.55)"], [1, "rgba(90,140,255,0)"]]);
  const ray = glow(1, [[0, "rgba(255,255,255,0.9)"], [1, "rgba(160,200,255,0)"]]).material.map;
  const spikes = [0, Math.PI / 2].map((turn) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ray, ...additive, rotation: turn + 0.2 }));
    s.scale.set(18, 0.35, 1);
    return s;
  });
  group.add(core, halo, ...spikes);
  return group;
}
