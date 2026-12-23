// the dive into our arm of the Milky Way, seen from inside: single stars in their own colours, dark clouds of dust that hide what is
// behind them, a few glowing gas clouds, and far off the soft light of all the stars that cannot be told apart. The eye flies straight on.
import * as THREE from "three";

export const DIVE_LENGTH = 62; // how far the eye flies

const STAR_VERT = `
  attribute vec3 aCol; attribute float aSize;
  uniform float uH, uShow, uCool;
  varying vec3 vCol; varying float vSoft;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float d = -mv.z;
    float px = aSize * uH / max(d, 0.1) * 0.03;
    vSoft = smoothstep(3.0, 9.0, px); // (only the near and bright ones get a soft glow)
    gl_PointSize = clamp(px, 1.0, uH * 0.022);
    vCol = aCol * clamp(px, 0.0, 1.0) * clamp(9.0 / d + 0.45, 0.0, 1.5) * smoothstep(0.15, 1.6, d) * (1.0 - smoothstep(45.0, 75.0, d)) * uShow;
    vCol = mix(vCol, dot(vCol, vec3(0.34, 0.5, 0.16)) * vec3(0.68, 0.8, 1.35) * 1.7, uCool);
    gl_PointSize *= 1.0 + 0.5 * uCool; // (first as blue as the arm seen from outside)
    gl_Position = projectionMatrix * mv;
  }`;
const STAR_FRAG = `
  precision highp float;
  varying vec3 vCol; varying float vSoft;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float core = 1.0 - smoothstep(0.35 - 0.15 * vSoft, 1.0 - 0.6 * vSoft, r);
    float halo = vSoft * 0.35 * pow(max(0.0, 1.0 - r), 2.0);
    gl_FragColor = vec4(vCol * (core + halo), 1.0);
  }`;

const CLOUD_VERT = `
  varying vec2 vUv; varying float vD;
  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vD = -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;
// kind 0: dust (covers what is behind it), 1: glowing gas, 2: the far light of the many
const CLOUD_FRAG = `
  precision highp float;
  varying vec2 vUv; varying float vD;
  uniform sampler2D uNoise;
  uniform float uShow, uSeed, uKind, uStrength, uCool;
  uniform vec3 uCol;
  float noise(vec2 p) { return texture2D(uNoise, p / 256.0).r; }
  float fbm(vec2 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.13 + 17.3; a *= 0.52; }
    return s;
  }
  void main() {
    vec2 q = vUv * 2.0 - 1.0;
    vec2 p = q * 3.0 + uSeed;
    vec2 bent = p + (vec2(fbm(p + 5.0), fbm(p + 31.0)) - 0.5) * 2.6; // (torn and drawn out, not round)
    float n = fbm(bent * 1.7);
    float fall = 1.0 - smoothstep(0.15, 1.0, length(q));
    float a = smoothstep(0.34, 0.72, n * (0.35 + 0.85 * fall)) * smoothstep(0.0, 0.35, fall);
    float near = uKind > 0.5 && uKind < 1.5 ? smoothstep(4.0, 16.0, vD) : smoothstep(0.6, 6.0, vD); // (gas goes early, before it gets soft and large)
    if (uKind < 0.5) {
      float rim = smoothstep(0.0, 0.3, a) * (1.0 - smoothstep(0.3, 0.8, a)); // (thin edges catch some light)
      vec3 col = uCol * (0.25 + 2.2 * rim * fbm(bent * 4.0));
      float cover = min(0.96, a * uStrength) * near * uShow;
      gl_FragColor = vec4(col * cover, cover);
    } else {
      float fine = uKind < 1.5 ? 0.45 + 1.1 * fbm(bent * 4.5) : 0.75 + 0.5 * n;
      float l = (uKind < 1.5 ? a : fall * fall * (0.55 + 0.6 * n)) * uStrength * near * uShow;
      vec3 c = uCol * l * fine;
      gl_FragColor = vec4(mix(c, dot(c, vec3(0.34, 0.5, 0.16)) * vec3(0.7, 0.75, 1.4) * 1.6, uCool), 0.0);
    }
  }`;

export function makeDive(rnd, noiseTex, phone) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 200);
  const trash = [];
  const keep = (x) => (trash.push(x), x);
  const H = { value: 800 }, show = { value: 0 }, haze = { value: 0 }, cool = { value: 0 }; // (the stars come first, dust and gas after)
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  // the band of the Milky Way runs slantwise along the long side of the screen
  const tilt = 1.15, cos = Math.cos(tilt), sin = Math.sin(tilt);
  const band = (along, across) => [along * cos - across * sin, along * sin + across * cos];

  // stars, in slices one behind the other, so that the dust can lie between them
  const starMat = keep(new THREE.ShaderMaterial({ vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, uniforms: { uH: H, uShow: show, uCool: cool }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  const SLICES = 34, DEEP = DIVE_LENGTH + 60, per = Math.round((phone ? 26000 : 48000) / SLICES);
  // (most are small orange and red ones, then yellow and white ones, few blue ones)
  const COLOURS = [[1.0, 0.62, 0.4], [1.0, 0.77, 0.52], [1.0, 0.9, 0.72], [0.96, 0.96, 1.0], [0.66, 0.78, 1.0]];
  const SHARE = [0.26, 0.55, 0.77, 0.93, 1];
  for (let s = 0; s < SLICES; s++) {
    const pos = [], col = [], size = [];
    const step = DEEP / SLICES;
    for (let i = 0; i < per; i++) {
      const inBand = rnd() < 0.55;
      const [x, y] = inBand ? band(gauss() * 30, gauss() * 6) : [gauss() * 24, gauss() * 30];
      pos.push(x, y, (rnd() - 0.5) * step);
      const c = COLOURS[SHARE.findIndex((p) => rnd() <= p)] ?? COLOURS[2];
      const bright = rnd() ** 9;
      const l = 0.35 + rnd() * 0.4 + bright * 0.6;
      col.push(c[0] * l, c[1] * l, c[2] * l);
      size.push(0.7 + rnd() * 0.8 + bright * 5.5);
    }
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("aCol", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("aSize", new THREE.Float32BufferAttribute(size, 1));
    const p = new THREE.Points(g, starMat);
    p.position.z = -(s + 0.5) * step;
    p.frustumCulled = false;
    scene.add(p);
  }

  const plane = keep(new THREE.PlaneGeometry(1, 1));
  const cloud = (kind, colour, strength, x, y, z, w, h, turn) => {
    const mat = keep(new THREE.ShaderMaterial({ vertexShader: CLOUD_VERT, fragmentShader: CLOUD_FRAG, uniforms: { uNoise: { value: noiseTex }, uShow: haze, uCool: cool, uSeed: { value: rnd() * 200 }, uKind: { value: kind }, uStrength: { value: strength }, uCol: { value: new THREE.Vector3(...colour) } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    const m = new THREE.Mesh(plane, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, 1);
    m.rotation.z = turn;
    scene.add(m);
    return m;
  };
  // the far light: it stays far, however far we fly
  const far = [];
  for (let i = 0; i < 7; i++) {
    const along = (i - 3) * 15 + gauss() * 6, [x, y] = band(along, gauss() * 4);
    far.push(cloud(2, [1.0, 0.82, 0.62], 0.27 - Math.abs(i - 3) * 0.025, x, y, -90 - i * 0.1, 46, 30, tilt));
  }
  // lanes of dust along the band; they keep clear of the middle, where we fly and where our own cloud waits
  for (let i = 0; i < (phone ? 22 : 30); i++) {
    const side = i % 2 ? 1 : -1;
    const [x, y] = band(gauss() * 24, side * (2.2 + rnd() * 6));
    cloud(0, [0.06, 0.036, 0.026], 1.8, x, y, -8 - rnd() * (DIVE_LENGTH + 18), 9 + rnd() * 13, 5 + rnd() * 8, tilt + gauss() * 0.5);
  }
  // a few gas clouds, red where hydrogen glows, blue where young stars light their dust
  for (let i = 0; i < 7; i++) {
    const [x, y] = band((rnd() < 0.5 ? -1 : 1) * (3 + rnd() * 12), gauss() * 7);
    const red = i % 3 !== 2;
    cloud(1, red ? [1.0, 0.3, 0.36] : [0.36, 0.55, 1.0], red ? 0.5 : 0.36, x, y, -16 - rnd() * DIVE_LENGTH, 6 + rnd() * 7, 5 + rnd() * 6, rnd() * 6.3);
  }

  return {
    scene,
    camera,
    // travel: how far we are; stars, clouds: how much of them is seen; angle: how the band lies on the screen; yaw, pitch: a finger
    update({ travel, stars, clouds, blue, angle, yaw, pitch, height }) {
      show.value = stars;
      haze.value = clouds;
      cool.value = blue;
      scene.rotation.z = angle - tilt;
      H.value = height;
      camera.position.set(0, 0, -travel);
      camera.rotation.set(Math.max(-0.5, Math.min(0.5, pitch * 0.5)), Math.max(-0.6, Math.min(0.6, yaw * 0.5)), travel * 0.0022);
      far.forEach((m, i) => (m.position.z = -travel - 90 - i * 0.1));
    },
    resize(w, h) {
      camera.aspect = w / h;
      camera.setViewOffset(w, h, 0, h * 0.07, w, h); // (the middle where the volume has it)
      camera.updateProjectionMatrix();
    },
    dispose: () => trash.forEach((x) => x.dispose()),
  };
}
