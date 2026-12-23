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
  uniform float uT, uForm, uNow;
  ${NOISE}
  // thin bright threads, where a noise crosses its middle
  float thread(vec3 x, float sharp) { return pow(1.0 - abs(noise(x) * 2.0 - 1.0), sharp); }
  void main() {
    vec3 n = normalize(vO), V = normalize(cameraPosition - vW);
    float facing = max(dot(normalize(vN), V), 0.0);
    vec3 warp = vec3(noise(n * 4.0 + uT * 0.07), noise(n * 4.0 + 7.0), noise(n * 4.0 + 13.0 - uT * 0.07)) - 0.5;
    // after a picture Todor gave: active regions, round which the surface is wound up and fans of bright loops stand
    vec3 q = n;
    float hot = 0.0, fans = 0.0, shade = 0.0;
    for (int i = 0; i < 8; i++) {
      float k = float(i);
      float h = 0.8 - 0.23 * k, a = k * 2.4 + 0.7;
      vec3 c = normalize(vec3(cos(a) * sqrt(1.0 - h * h), h, sin(a) * sqrt(1.0 - h * h)));
      vec3 off = q - c + warp * 0.06;
      float far = length(off);
      if (far > 0.62) continue;
      float wind = (mod(k, 2.0) < 1.0 ? 2.6 : -2.6) * exp(-far * far / 0.045);
      q = q * cos(wind) + cross(c, q) * sin(wind) + c * dot(c, q) * (1.0 - cos(wind));
      vec3 side = normalize(off - c * dot(off, c) + 1e-4);
      float ray = thread(vec3(side.xy * 5.0 + side.z * 3.0, far * 5.0 - uT * 0.35 + k * 7.0), 3.0);
      float beat = 0.75 + 0.25 * sin(uT * 0.9 + k * 2.1);
      fans += ray * exp(-far * far / 0.035) * beat;
      hot += exp(-far * far / 0.0022) * beat + exp(-far * far / 0.012) * 0.35;
      shade += exp(-pow((far - 0.2) / 0.07, 2.0)) * 0.5;
    }
    vec3 w = q + warp * 0.45;
    float flow = noise(w * 5.0 + uT * 0.08) * 0.6 + noise(w * 11.0 - uT * 0.12) * 0.4;
    float grain = noise(n * 46.0 + warp * 8.0 + uT * 0.3) * 0.65 + noise(n * 105.0 - uT * 0.45) * 0.35;
    float fibre = thread(w * 9.0 + vec3(uT * 0.1), 4.0) * 0.65 + thread(w * 21.0 - vec3(uT * 0.14), 4.0) * 0.35;
    float heat = flow * 0.5 + grain * 0.38 + fibre * 0.22 - min(shade, 1.0) * 0.1;
    vec3 col = mix(vec3(0.5, 0.065, 0.0), vec3(1.0, 0.36, 0.015), smoothstep(0.28, 0.52, heat));
    col = mix(col, vec3(1.0, 0.74, 0.2), smoothstep(0.52, 0.74, heat));
    col += vec3(1.0, 0.62, 0.18) * pow(fibre, 2.0) * 0.45;
    col += vec3(1.0, 0.8, 0.4) * fans * 0.95;
    col += vec3(1.0, 0.95, 0.75) * hot * 0.9;
    col *= 0.62 + 0.48 * pow(facing, 0.45); // (darker towards the edge)
    col += vec3(1.0, 0.45, 0.05) * pow(1.0 - facing, 2.5) * 1.6;
    // before it lights: a dim red knot
    vec3 young = mix(vec3(0.14, 0.015, 0.004), vec3(0.75, 0.18, 0.025), smoothstep(0.3, 0.7, flow)) + vec3(0.45, 0.1, 0.02) * pow(1.0 - facing, 2.0);
    // today's Sun, as the map shows it: golden, evenly grained, quiet
    vec3 today = mix(vec3(1.0, 0.72, 0.22), vec3(1.0, 0.9, 0.52), smoothstep(0.36, 0.66, flow * 0.45 + grain * 0.55));
    today = today * (0.78 + 0.24 * pow(facing, 0.5)) + vec3(1.0, 0.85, 0.4) * pow(1.0 - facing, 2.5) * 0.45;
    gl_FragColor = vec4(mix(mix(young, col, uForm), today, uNow), 1.0);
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
  uniform float uT, uForm, uCalm, uNow;
  ${NOISE}
  void main() {
    float r = length(vP);
    if (r > 3.2 || r < 0.9) discard;
    vec2 d = vP / r;
    float rays = noise(vec3(d * 4.0, r * 1.3 - uT * 0.35)) * 0.6 + noise(vec3(d * 11.0 + 9.0, r * 2.6 - uT * 0.55)) * 0.4;
    float out_ = max(r - 1.0, 0.0);
    float near = exp(-out_ * 9.0);
    float far = exp(-out_ * 2.1) * smoothstep(0.45, 0.8, rays);
    // thin veils of flame that curl away from the edge
    float bend = (noise(vec3(d * 3.0 + 5.0, r * 1.7 - uT * 0.12)) - 0.5) * 2.2 * out_;
    vec2 e = vec2(d.x * cos(bend) - d.y * sin(bend), d.x * sin(bend) + d.y * cos(bend));
    float veil = pow(1.0 - abs(noise(vec3(e * 9.0, r * 3.2 - uT * 0.3)) * 2.0 - 1.0), 5.0) * 0.7
               + pow(1.0 - abs(noise(vec3(e * 22.0 + 4.0, r * 6.0 - uT * 0.5)) * 2.0 - 1.0), 6.0) * 0.5;
    float where = smoothstep(0.42, 0.72, noise(vec3(d * 2.3 + 11.0, uT * 0.08)));
    float flame = veil * (0.25 + 1.6 * where) * exp(-out_ * (4.2 - 2.4 * where));
    float streak = exp(-vP.y * vP.y * 900.0) * exp(-abs(vP.x) * 1.1) * 0.35;
    far *= 1.0 - 0.85 * uCalm; // (a quiet Sun: a soft edge, hardly any flames)
    flame *= 1.0 - 0.85 * uCalm;
    vec3 col = vec3(1.0, 0.6, 0.14) * near * 1.15 + vec3(1.0, 0.3, 0.035) * far * 0.6 + mix(vec3(0.85, 0.12, 0.01), vec3(1.0, 0.55, 0.1), exp(-out_ * 5.0)) * flame * 1.5 + vec3(1.0, 0.6, 0.25) * streak;
    col = mix(col, vec3(1.0, 0.82, 0.4) * (near * 0.95 + exp(-out_ * 1.7) * (0.22 + 0.12 * rays)), uNow);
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
    vC = mix(vec3(1.0, 0.55, 0.12), vec3(0.5, 0.06, 0.005), smoothstep(0.2, 2.6, age)) * fade * uForm * 0.55;
    gl_PointSize = fade * uForm > 0.004 ? clamp(aSeed.z * 0.45 * uR * (1.0 + age * 0.35) * uH * 0.5 * projectionMatrix[1][1] / max(-mv.z, 0.2), 1.0, 16.0) : 0.0;
    gl_Position = projectionMatrix * mv;
  }`;
const DOT_FRAG = `precision highp float; varying vec3 vC; uniform float uCalm, uNow; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vC * pow(max(0.0, 1.0 - d), 1.7) * (1.0 - 0.8 * uCalm) * (1.0 - uNow), 1.0); }`;

export function makeSun(rnd, noise, phone, R, T, form) {
  const group = new THREE.Group();
  const trash = [];
  const keep = (x) => (trash.push(x), x);
  const H = { value: 800 }, uR = { value: R };
  const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const calm = { value: 0 }; // (how quiet the Sun has become, see earthscene.js)
  const now = { value: 0 }; // (how far it has become today's yellow Sun)
  const uniforms = { uT: T, uH: H, uR, uForm: form, uNoise: noise, uCalm: calm, uNow: now };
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
    for (let i = 0; i < 24; i++) {
      const from = any(), to = from.clone().addScaledVector(any(), 0.45 + rnd() * 0.4).normalize();
      const beat = rnd(), high = 0.18 + rnd() ** 2 * 0.85;
      for (let k = 0; k < (phone ? 170 : 300); k++) {
        pos.push(0, 0, 0);
        a.push(from.x, from.y, from.z);
        b.push(to.x, to.y, to.z);
        seed.push(rnd(), beat, high, 0.045 + rnd() ** 3 * 0.12);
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
    update(height, size, quiet = 0, today = 0) {
      calm.value = quiet;
      now.value = today;
      H.value = height;
      uR.value = R * size;
      group.children[0].scale.setScalar(size);
    },
    dispose: () => trash.forEach((x) => x.dispose()),
  };
}

// The Sun seen from far off, for the scenes on the Moon and in orbit (moonbase3d.js, station3d.js, surveyscene.js): a white disc with a
// soft glow, a warm wider halo and the fine rays a camera lens draws (as in the photos from the Moon).
const textures = {};
const picture = (name, draw) => {
  if (textures[name]) return textures[name];
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  draw(c.getContext("2d"));
  textures[name] = new THREE.CanvasTexture(c);
  textures[name].colorSpace = THREE.SRGBColorSpace;
  return textures[name];
};
const round = (g, rgb, stops) => {
  const fade = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  for (const [at, a] of stops) fade.addColorStop(at, `rgba(${rgb},${a})`);
  g.fillStyle = fade;
  g.fillRect(0, 0, 512, 512);
};
const glow = () => picture("glow", (g) => round(g, "255,244,222", [[0, 1], [0.08, 0.95], [0.13, 0.55], [0.22, 0.2], [0.4, 0.07], [0.65, 0.02], [1, 0]]));
const halo = () => picture("halo", (g) => round(g, "255,196,128", [[0, 0.3], [0.2, 0.12], [0.45, 0.04], [1, 0]]));
const rays = () =>
  picture("rays", (g) => {
    g.translate(256, 256);
    g.globalCompositeOperation = "lighter";
    // six long rays and six short ones between them, each fading out to its point
    for (let i = 0; i < 12; i++) {
      const long = i % 2 === 0;
      const reach = long ? 250 : 130;
      const half = long ? 3.2 : 1.8;
      const fade = g.createLinearGradient(0, 0, reach, 0);
      fade.addColorStop(0, `rgba(255,238,205,${long ? 0.75 : 0.45})`);
      fade.addColorStop(0.35, `rgba(255,226,180,${long ? 0.2 : 0.1})`);
      fade.addColorStop(1, "rgba(255,220,170,0)");
      g.save();
      g.rotate((i / 12) * Math.PI * 2 + 0.26);
      g.fillStyle = fade;
      g.beginPath();
      g.moveTo(0, -half);
      g.lineTo(reach, 0);
      g.lineTo(0, half);
      g.fill();
      g.restore();
    }
  });

// radius: of the disc, in the units of the scene (the Sun is half a degree wide)
export function sunBall(radius) {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.CircleGeometry(radius, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.9, 3.6), toneMapped: false, fog: false })));
  const layer = (map, size, strength) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: new THREE.Color(strength, strength, strength), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
    sprite.scale.setScalar(radius * size);
    group.add(sprite);
  };
  layer(halo(), 46, 1);
  layer(rays(), 34, 1.1);
  layer(glow(), 15, 1.6);
  return group;
}
