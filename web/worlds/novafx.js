// The night sky of the Earth with the new star of T Coronae Borealis in the Northern Crown.
import * as THREE from "three";
import { flare } from "./film.js";

const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const painted = (w, h, draw) => {
  const c = document.createElement("canvas");
  (c.width = w), (c.height = h), draw(c.getContext("2d"));
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
};

// The night sky of the Earth, looking at the Northern Crown: its stars stand as they do in truth (right ascension in
// hours, declination in degrees, brightness), and T CrB appears where it lies, about as bright as the brightest of them.
const CROWN = [
  [15.549, 31.36, 4.1], // theta
  [15.464, 29.11, 3.7], // beta
  [15.578, 26.71, 2.2], // alpha
  [15.712, 26.3, 3.8], // gamma
  [15.827, 26.07, 4.6], // delta
  [15.96, 26.88, 4.1], // epsilon
  [16.024, 29.85, 5.0], // iota
];
const NOVA = [15.992, 25.92];

export function nightSky(lang, phone) {
  const group = new THREE.Group(), D = 60, rad = THREE.MathUtils.degToRad;
  const HIGH = 21; // (degrees above the horizon at which the crown stands)
  // north up, east to the left
  const at = (ra, dec, out = new THREE.Vector3()) => {
    const az = rad(-(ra - 15.73) * 15 * Math.cos(rad(27.5))), el = rad(HIGH + dec - 28);
    return out.set(Math.sin(-az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(D);
  };
  const over = { transparent: true, depthTest: false, depthWrite: false, fog: false };
  const shade = { uShow: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(D * 1.05, 64, 48), new THREE.ShaderMaterial({
    ...over, uniforms: shade, side: THREE.BackSide,
    vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uShow; varying vec3 vP;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(float x) { float i = floor(x), f = fract(x); return mix(h(vec2(i, 1.0)), h(vec2(i + 1.0, 1.0)), f * f * (3.0 - 2.0 * f)); }
      void main() {
        vec3 d = normalize(vP); float el = degrees(asin(d.y)), az = degrees(atan(d.x, -d.z));
        vec3 sky = mix(vec3(0.05, 0.085, 0.16), vec3(0.004, 0.008, 0.026), smoothstep(0.0, 34.0, el)) + vec3(0.12, 0.075, 0.035) * exp(-max(el, 0.0) * 0.35);
        // hills, and on them the tips of firs
        float hill = 1.5 + 4.0 * n(az * 0.055 + 3.0) + 1.2 * n(az * 0.21);
        float firs = max(0.0, 1.0 - abs(fract(az * 0.9) - 0.5) * 2.3) * (0.6 + 2.6 * h(vec2(floor(az * 0.9), 5.0))) * smoothstep(0.3, 0.6, n(az * 0.12 + 11.0));
        // their boughs stand out in ragged tiers, and needles fray the edge
        firs *= 0.72 + 0.28 * abs(fract(el * 2.3 + h(vec2(floor(az * 0.9), 8.0))) - 0.5) * 2.0;
        firs += (n(az * 9.0) - 0.5) * 0.5 * step(0.01, firs) + (n(az * 2.3 + 40.0) - 0.3) * 0.8;
        vec3 col = mix(vec3(0.003, 0.004, 0.007), sky, smoothstep(-0.08, 0.08, el - hill - firs));
        gl_FragColor = vec4(col, uShow);
        #include <colorspace_fragment>
      }`,
  }));
  dome.renderOrder = 100;
  group.add(dome);
  const dot = painted(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,1)"), r.addColorStop(0.2, "rgba(225,235,255,0.95)"), r.addColorStop(0.45, "rgba(160,190,255,0.18)"), r.addColorStop(1, "rgba(160,190,255,0)");
    g.fillStyle = r, g.fillRect(0, 0, 64, 64);
  });
  const faded = [];
  const sprite = (map, where, w, h, opacity = 1) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, ...over, opacity, blending: THREE.AdditiveBlending }));
    s.position.copy(where), s.scale.set(w, h, 1), (s.renderOrder = 102), faded.push([s.material, opacity]);
    group.add(s);
    return s;
  };
  // faint stars all over the sky above the hills
  const random = dice(2026), many = phone ? 900 : 1800, spot = new Float32Array(many * 3), light = new Float32Array(many * 3);
  for (let i = 0; i < many; i++) {
    const az = (random() - 0.5) * 3.6, el = rad(5 + random() ** 0.8 * 55), v = 0.08 + random() ** 7 * 0.7;
    spot.set([Math.sin(az) * Math.cos(el) * D, Math.sin(el) * D, -Math.cos(az) * Math.cos(el) * D], i * 3), light.set([v * 0.85, v * 0.9, v], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(spot, 3)), g.setAttribute("color", new THREE.BufferAttribute(light, 3));
  const field = new THREE.Points(g, new THREE.PointsMaterial({ ...over, size: 2.2, sizeAttenuation: false, vertexColors: true, blending: THREE.AdditiveBlending }));
  field.renderOrder = 101, faded.push([field.material, 1]), group.add(field);
  const size = (mag) => 1.15 * Math.pow(10, -(mag - 2.2) * 0.11);
  for (const [ra, dec, mag] of CROWN) sprite(dot, at(ra, dec), size(mag), size(mag));
  // the line that makes the crown out of the dots
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(CROWN.map(([ra, dec]) => at(ra, dec))), new THREE.LineBasicMaterial({ ...over, color: 0x6f8fc8, opacity: 0.45 }));
  line.renderOrder = 101, faded.push([line.material, 0.45]), group.add(line);
  const nova = sprite(dot, at(...NOVA), 1, 1);
  const glow = flare(1, 0xdfe8ff, 3.5);
  Object.assign(glow.material, { depthTest: false }), glow.position.copy(at(...NOVA)), (glow.renderOrder = 103), group.add(glow);
  const word = (text, where, w) => sprite(painted(512, 96, (c) => {
    c.font = "600 50px system-ui, sans-serif", (c.textAlign = "center"), (c.fillStyle = "#cfe0ff"), c.fillText(text, 256, 64);
  }), where, w, w * 0.1875, 0);
  const crown = word(lang === "de" ? "Nördliche Krone" : "Northern Crown", at(15.73, 32.7), 7);
  const fresh = word(lang === "de" ? "neuer Stern" : "new star", at(15.97, 24.3), 6);
  group.visible = false;
  return {
    group,
    towards: at(15.76, 27.8).normalize(),
    // show: how far the sky has come; named: the crown's name; born: seconds since the new star appeared
    step(show, named, born) {
      group.visible = show > 0.001;
      shade.uShow.value = show;
      for (const [material, full] of faded) material.opacity = full * show;
      crown.material.opacity = show * named;
      const up = smooth(born, 0, 0.5);
      nova.material.opacity = show * up, nova.scale.setScalar(size(2.1) * (1 + 1.6 * Math.exp(-born * 1.5)));
      fresh.material.opacity = show * smooth(born, 0.8, 1.8);
      glow.material.opacity = show * up, glow.visible = born > 0, glow.scale.setScalar(born > 0 ? 3 + 14 * Math.exp(-born * 2.2) + 0.25 * Math.sin(born * 5) : 0.01);
    },
  };
}
