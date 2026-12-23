// the young Sun close up: a boiling surface with spots, a ragged corona, arches of gas and outbursts. An artist's picture.
import * as THREE from "three";

const NOISE = `
  uniform sampler2D uNoise;
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    vec2 uv = i.xy + vec2(37.0, 17.0) * i.z + f.xy;
    vec2 v = texture2D(uNoise, (uv + 0.5) / 256.0).rg;
    return mix(v.g, v.r, f.z);
  }`;
const BALL_VERT = `
  varying vec3 vO, vN, vW;
  void main() {
    vO = position;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const BALL_FRAG = `
  precision highp float;
  varying vec3 vO, vN, vW;
  uniform float uT, uForm;
  ${NOISE}
  void main() {
    vec3 n = normalize(vO), V = normalize(cameraPosition - vW);
    float facing = max(dot(normalize(vN), V), 0.0);
    vec3 warp = vec3(noise(n * 4.0 + uT * 0.07), noise(n * 4.0 + 7.0), noise(n * 4.0 + 13.0 - uT * 0.07)) - 0.5;
    vec3 q = n + warp * 0.35;
    float flow = noise(q * 6.0 + uT * 0.08) * 0.6 + noise(q * 13.0 - uT * 0.12) * 0.4;
    float grain = noise(n * 38.0 + warp * 6.0 + uT * 0.3) * 0.65 + noise(n * 85.0 - uT * 0.45) * 0.35;
    float heat = flow * 0.6 + grain * 0.4;
    vec3 col = mix(vec3(0.62, 0.12, 0.0), vec3(1.0, 0.48, 0.03), smoothstep(0.28, 0.5, heat));
    col = mix(col, vec3(1.0, 0.86, 0.38), smoothstep(0.5, 0.68, heat));
    // dark spots and bright patches round them
    float field = noise(q * 2.7 + 21.0);
    col *= 1.0 - 0.82 * smoothstep(0.7, 0.8, field);
    col += vec3(1.0, 0.8, 0.45) * smoothstep(0.62, 0.7, field) * (1.0 - smoothstep(0.7, 0.73, field)) * grain;
    col *= 0.55 + 0.55 * pow(facing, 0.45); // (darker towards the edge)
    col += vec3(1.0, 0.34, 0.03) * pow(1.0 - facing, 3.0) * 1.3;
    // before it lights: a dim red knot
    vec3 young = mix(vec3(0.14, 0.015, 0.004), vec3(0.75, 0.18, 0.025), smoothstep(0.3, 0.7, flow)) + vec3(0.45, 0.1, 0.02) * pow(1.0 - facing, 2.0);
    gl_FragColor = vec4(mix(young, col, uForm), 1.0);
  }`;
// the corona: a sheet turned to the camera, with rays of uneven length that stir
const CORONA_VERT = `
  uniform float uR;
  varying vec2 vP;
  void main() {
    vP = position.xy;
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    mv.xy += position.xy * uR;
    gl_Position = projectionMatrix * mv;
  }`;
const CORONA_FRAG = `
  precision highp float;
  varying vec2 vP;
  uniform float uT, uForm;
  ${NOISE}
  void main() {
    float r = length(vP);
    if (r > 3.2 || r < 0.9) discard;
    vec2 d = vP / r;
    float rays = noise(vec3(d * 4.0, r * 1.3 - uT * 0.35)) * 0.6 + noise(vec3(d * 11.0 + 9.0, r * 2.6 - uT * 0.55)) * 0.4;
    float near = exp(-max(r - 1.0, 0.0) * 6.0);
    float far = exp(-max(r - 1.0, 0.0) * 1.7) * smoothstep(0.38, 0.75, rays);
    vec3 col = vec3(1.0, 0.55, 0.12) * near * 0.9 + vec3(1.0, 0.36, 0.05) * far * 1.1;
    gl_FragColor = vec4(col * uForm * smoothstep(0.9, 1.0, r) * (1.0 - smoothstep(2.4, 3.2, r)), 1.0);
  }`;
// arches of glowing gas that rise from the surface and sink again, the gas streaming along them
const ARCH_VERT = `
  uniform float uT, uH, uR, uForm;
  attribute vec3 aA, aB;
  attribute vec4 aSeed; // place along the arch, its beat, height, size
  varying vec3 vC;
  void main() {
    float s = fract(aSeed.x + uT * 0.07);
    float swell = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uT * 0.5 + aSeed.y * 6.2832), 1.5);
    vec3 up = normalize(mix(aA, aB, s));
    float lift = sin(s * 3.14159) * aSeed.z * swell;
    vec3 thread = vec3(sin(aSeed.x * 91.0), sin(aSeed.x * 57.0), sin(aSeed.x * 73.0)) * (0.015 + 0.05 * lift);
    vec4 mv = modelViewMatrix * vec4((up * (0.99 + lift) + thread) * uR, 1.0);
    vC = mix(vec3(1.0, 0.72, 0.25), vec3(0.95, 0.24, 0.02), sin(s * 3.14159)) * uForm * 0.95;
    gl_PointSize = uForm > 0.004 ? clamp(aSeed.w * uR * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.2), 1.0, 24.0) : 0.0;
    gl_Position = projectionMatrix * mv;
  }`;
// outbursts: a cloud thrown far out, slowing and fading; then the next from another place
const BURST_VERT = `
  uniform float uT, uH, uR, uForm;
  attribute vec3 aSite, aDir;
  attribute vec4 aSeed; // phase of its burst, speed, size, lag
  varying vec3 vC;
  void main() {
    float age = fract(uT / 7.0 + aSeed.x) * 7.0 - aSeed.w;
    vec3 way = normalize(aSite + aDir * (0.18 + 0.1 * age));
    float out_ = 1.0 + aSeed.y * 2.8 * (1.0 - exp(-max(age, 0.0) * 0.42));
    vec4 mv = modelViewMatrix * vec4(way * out_ * uR, 1.0);
    float fade = smoothstep(0.0, 0.5, age) * (1.0 - smoothstep(2.6, 5.6, age));
    vC = mix(vec3(1.0, 0.86, 0.45), vec3(0.9, 0.18, 0.02), smoothstep(0.3, 3.2, age)) * fade * uForm * 0.9;
    gl_PointSize = fade * uForm > 0.004 ? clamp(aSeed.z * uR * (1.0 + age * 0.35) * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.2), 1.0, 40.0) : 0.0;
    gl_Position = projectionMatrix * mv;
  }`;
const DOT_FRAG = `precision highp float; varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * pow(max(0.0, 1.0 - d), 1.7), 1.0); }`;

export function makeSun(rnd, noise, phone, R, T, form) {
  const group = new THREE.Group();
  const trash = [];
  const keep = (x) => (trash.push(x), x);
  const H = { value: 800 }, uR = { value: R };
  const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const uniforms = { uT: T, uH: H, uR, uForm: form, uNoise: noise };
  const add = (Kind, geo, vert, frag, extra = glow) => {
    const o = new Kind(keep(geo), keep(new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, ...extra })));
    o.frustumCulled = false;
    group.add(o);
    return o;
  };
  const any = () => {
    const h = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - h * h);
    return new THREE.Vector3(Math.cos(a) * q, h, Math.sin(a) * q);
  };
  const attr = (geo, name, arr, n) => geo.setAttribute(name, new THREE.Float32BufferAttribute(arr, n));

  add(THREE.Mesh, new THREE.SphereGeometry(R, 96, 64), BALL_VERT, BALL_FRAG, {});
  add(THREE.Mesh, new THREE.PlaneGeometry(6.4, 6.4), CORONA_VERT, CORONA_FRAG);
  {
    const pos = [], a = [], b = [], seed = [];
    for (let i = 0; i < 14; i++) {
      const from = any(), to = from.clone().addScaledVector(any(), 0.45 + rnd() * 0.4).normalize();
      const beat = rnd(), high = 0.35 + rnd() ** 2 * 1.0;
      for (let k = 0; k < (phone ? 220 : 360); k++) {
        pos.push(0, 0, 0);
        a.push(from.x, from.y, from.z);
        b.push(to.x, to.y, to.z);
        seed.push(rnd(), beat, high, 0.07 + rnd() ** 3 * 0.17);
      }
    }
    const g = new THREE.BufferGeometry();
    attr(g, "position", pos, 3);
    attr(g, "aA", a, 3);
    attr(g, "aB", b, 3);
    attr(g, "aSeed", seed, 4);
    add(THREE.Points, g, ARCH_VERT, DOT_FRAG);
  }
  {
    const pos = [], site = [], dir = [], seed = [];
    for (let i = 0; i < 7; i++) {
      const at = any();
      for (let k = 0; k < (phone ? 240 : 420); k++) {
        const d = any();
        pos.push(0, 0, 0);
        site.push(at.x, at.y, at.z);
        dir.push(d.x, d.y, d.z);
        seed.push(i / 7, 0.35 + rnd() * 0.65, 0.07 + rnd() ** 3 * 0.24, rnd() * 0.7);
      }
    }
    const g = new THREE.BufferGeometry();
    attr(g, "position", pos, 3);
    attr(g, "aSite", site, 3);
    attr(g, "aDir", dir, 3);
    attr(g, "aSeed", seed, 4);
    add(THREE.Points, g, BURST_VERT, DOT_FRAG);
  }
  return {
    group,
    // height: of the drawing surface; size: how large it has grown (1 = fully)
    update(height, size) {
      H.value = height;
      uR.value = R * size;
      group.children[0].scale.setScalar(size);
    },
    dispose: () => trash.forEach((x) => x.dispose()),
  };
}
