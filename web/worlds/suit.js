// The space suit seen from close by, laid over the simple figure of people.js: woven cloth with seams, the bellows at the joints,
// a hard glossy helmet, rings and bearings of metal, ribbed hoses, the control box on the chest. 1 unit = 1 m, the man faces +z.
import * as THREE from "three";
import { V } from "./kit.js";
import { FILM, filmNoise } from "./sunfire.js";
import { yard, surface } from "./iss.js";

function fabric(joints, legs) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: filmNoise() };
    s.uniforms.uHip = { value: legs.map((l) => V(...l.hip)) }, (s.uniforms.uKnee = { value: legs.map((l) => V(...l.knee)) });
    s.uniforms.uJoint = { value: joints.map((j) => V(...j.at)) }, (s.uniforms.uAxis = { value: joints.map((j) => V(...j.axis).normalize()) });
    s.vertexShader = "varying vec3 vAt; varying mat3 vTurn;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vAt = position; vTurn = normalMatrix;");
    s.fragmentShader = `uniform vec3 uJoint[8], uAxis[8], uHip[2], uKnee[2]; varying vec3 vAt; varying mat3 vTurn; float seam_; float bellow_; ${FILM}
      // the helmet is a hard shell: no cloth on it
      float shell(vec3 p) { return 1.0 - smoothstep(0.172, 0.19, length(p - vec3(0.0, 1.772, -0.03))); }
      float high(vec3 p) {
        vec3 w = vec3(noise(p * 6.0), noise(p * 6.0 + 9.0), noise(p * 6.0 + 17.0)) - 0.5;
        float a = ridge(p * vec3(13.0, 8.0, 13.0) + w * 2.4), h = a * a * a * 0.0075 * smoothstep(0.3, 0.7, noise(p * 4.0 + 31.0)) + (noise(p * 9.0) - 0.5) * 0.006;
        for (int i = 0; i < 8; i++) {
          vec3 d = p - uJoint[i]; float along = dot(d, uAxis[i]), off = length(d - uAxis[i] * along);
          // (only elbows and knees have bellows; elsewhere the joint just creases)
          float here = exp(-pow(along / 0.055, 2.0)) * (1.0 - smoothstep(0.13, 0.17, off)) * (i == 0 || i == 1 || i == 4 || i == 5 ? 1.0 : 0.25);
          h += here * (pow(abs(sin(along * 105.0 + w.x * 3.4)), 0.7) - 0.5) * 0.0085;
        }
        return h * (1.0 - shell(p));
      }
      // stitched seams: rings across the limbs on both sides of every joint, and two long ones down the body
      float stitched(vec3 p, float px) {
        float s = 0.0;
        for (int i = 0; i < 8; i++) {
          vec3 d = p - uJoint[i]; float along = dot(d, uAxis[i]), off = length(d - uAxis[i] * along);
          s = max(s, (1.0 - smoothstep(0.0022, 0.0022 + px, abs(abs(along) - 0.105))) * step(off, 0.15));
        }
        s = max(s, (1.0 - smoothstep(0.0022, 0.0022 + px, abs(abs(p.x) - 0.085))) * step(0.86, p.y) * step(p.y, 1.5));
        return s * (1.0 - shell(p));
      }
      ` + s.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        {
          float px = length(fwidth(vAt)), fine = 1.0 - smoothstep(0.0008, 0.003, px), hard = shell(vAt);
          // the red bands round the thighs, with a clean edge
          for (int i = 0; i < 2; i++) {
            vec3 leg = uKnee[i] - uHip[i], d = vAt - uHip[i]; float t = dot(d, leg) / dot(leg, leg), off = length(d - leg * t);
            if (off < 0.17 && t > 0.4 && t < 0.7) diffuseColor.rgb = mix(vec3(0.74, 0.73, 0.69), vec3(0.40, 0.014, 0.009), 1.0 - smoothstep(0.014, 0.014 + px / length(leg), abs(t - 0.55) * 1.0 - 0.036));
          }
          // ripstop: a fine weave with a stronger thread every few millimetres
          vec3 g = abs(fract(vAt / 0.0065) - 0.5); float grid = (smoothstep(0.40, 0.46, g.x) + smoothstep(0.40, 0.46, g.y) + smoothstep(0.40, 0.46, g.z)) * 0.5 * fine;
          float thread = (noise(vAt * 520.0) - 0.5) * fine;
          seam_ = stitched(vAt, px);
          float dirt = smoothstep(0.52, 0.8, film4(vAt * 5.0 + 3.0));
          diffuseColor.rgb *= mix(1.0, (0.96 + 0.16 * thread - 0.07 * grid) * (0.90 + 0.18 * film4(vAt * 2.6)), 1.0 - hard);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.66, 0.58), dirt * 0.45 * (1.0 - hard));
          float stitch = step(0.45, fract((vAt.x + vAt.y + vAt.z) / 0.009));
          diffuseColor.rgb *= 1.0 - seam_ * (0.22 + 0.2 * stitch);
          diffuseColor.rgb *= mix(0.82, 0.9, hard); // (white cloth that still keeps its drawing in the glare)
          // the creases hold the shade
          diffuseColor.rgb *= 1.0 + clamp(high(vAt) * 16.0, -0.14, 0.07);
        }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.74 + 0.2 * noise(vAt * 40.0), 0.16 + 0.1 * film4(vAt * 9.0), shell(vAt));")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          float e = 0.0025, h = high(vAt); vec3 g = (vec3(high(vAt + vec3(e, 0.0, 0.0)), high(vAt + vec3(0.0, e, 0.0)), high(vAt + vec3(0.0, 0.0, e))) - h) / e;
          float px = length(fwidth(vAt));
          vec3 weave = (vec3(noise(vAt * 330.0), noise(vAt * 330.0 + 7.0), noise(vAt * 330.0 + 13.0)) - 0.5) * 0.28 * (1.0 - smoothstep(0.0008, 0.003, px)) * (1.0 - shell(vAt));
          normal = normalize(normal - vTurn * (g * 0.9 + weave));
        }`);
  };
  m.customProgramCacheKey = () => "orbit-suit";
  return m;
}

// labels of the switches on the chest: mirrored, as the crew read them in the little mirror on their wrist
function panel() {
  const c = document.createElement("canvas");
  c.width = 512, c.height = 320;
  const g = c.getContext("2d");
  g.fillStyle = "#b9bab6", g.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 2600; i++) (g.fillStyle = `rgba(40,36,30,${Math.random() * 0.09})`), g.fillRect(Math.random() * 512, Math.random() * 320, 1 + Math.random() * 3, 1);
  g.translate(512, 0), g.scale(-1, 1);
  g.fillStyle = "#1d1f22", g.font = "bold 26px system-ui, sans-serif", g.textAlign = "center";
  [["O2 ACT", 88, 44], ["PRESS", 256, 44], ["TEMP", 424, 44], ["PWR", 88, 290], ["COMM  A  B", 256, 290], ["VOL", 424, 290]].forEach(([w, x, y]) => g.fillText(w, x, y));
  g.fillStyle = "#0b1410", g.fillRect(150, 66, 212, 58);
  g.fillStyle = "#7dffa0", g.font = "bold 30px monospace", g.fillText("O2 4.30  98%", 256, 106);
  g.strokeStyle = "rgba(30,30,32,0.7)", g.lineWidth = 3, g.strokeRect(10, 10, 492, 300);
  const map = new THREE.CanvasTexture(c);
  return (map.colorSpace = THREE.SRGBColorSpace), (map.anisotropy = 8), map;
}

// pose: the same elbows, hands, knees and feet the figure was built with
export function dress(man, { elbows, hands, knees, feet }) {
  const lerp = (a, b, t) => V(...a).lerp(V(...b), t).toArray(), sub = (a, b) => V(...b).sub(V(...a)).toArray();
  const joints = [], legs = [0, 1].map((k) => ({ hip: [(k ? 1 : -1) * 0.12, 0.92, 0], knee: knees[k] }));
  for (const k of [0, 1]) {
    const s = k ? 1 : -1, top = [s * 0.235, 1.45, 0], hip = [s * 0.12, 0.92, 0], E = elbows[k], H = hands[k], K = knees[k], F = feet[k];
    joints.push({ at: E, axis: sub(top, H) }, { at: K, axis: sub(hip, F) }, { at: lerp(top, E, 0.14), axis: sub(top, E) }, { at: lerp(hip, K, 0.12), axis: sub(hip, K) });
  }
  const metal = { strut: surface("strut"), dark: surface("dark"), suit: surface("suit") };
  const measured = (o, material) => {
    const uv = o.geometry.attributes.uv, m = new Float32Array(uv.count * 2);
    for (let i = 0; i < m.length; i++) m[i] = uv.array[i] * 0.2;
    o.geometry.setAttribute("aM", new THREE.BufferAttribute(m, 2)), (o.material = material);
  };
  for (const o of [...man.children]) {
    if (!o.isMesh) continue;
    if (o.material.vertexColors) { o.material = fabric(joints, legs); continue; }
    const colour = o.material.color?.getHex(), type = o.geometry.type;
    // the toy switches, the smooth hoses and the plain ring go: better ones are built below
    if (type === "TubeGeometry" || (o.position.z > 0.235 && o.position.z < 0.26) || (type === "TorusGeometry")) { man.remove(o), o.geometry.dispose(); continue; }
    if (colour === 0x8b9097) measured(o, metal.strut);
    else if (colour === 0x1a1b1e) measured(o, metal.dark);
    else if (colour === 0xdcdad4 || colour === 0xcfcdc6 || colour === 0xd4d2cb) measured(o, metal.suit);
  }
  const y = yard(), turnTo = (axis) => new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...axis).normalize());
  // a ring joint: two polished flanges, a knurled lock between them
  const coupling = (at, axis, r, anodised = false) => {
    const q = turnTo(axis), place = (h) => V(0, h, 0).applyQuaternion(q).add(V(...at)).toArray(), band = (name, rr, h, long) => y.lay(name, new THREE.CylinderGeometry(rr, rr, long, 48, 1, true), place(h), q, [6.283 * rr, long]);
    band("strut", r, 0, 0.036), band(anodised ? "rail" : "dark", r + 0.003, 0, 0.011);
    for (const h of [-0.019, 0.019]) y.lay("strut", new THREE.TorusGeometry(r, 0.0055, 10, 56).rotateX(Math.PI / 2), place(h), q, [6.283 * r, 0.035]);
    for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; y.lay("strut", new THREE.BoxGeometry(0.006, 0.016, 0.006), V(Math.cos(a) * (r + 0.004), 0, Math.sin(a) * (r + 0.004)).applyQuaternion(q).add(V(...at)).toArray(), q, [0.01, 0.02]); }
  };
  // a ribbed hose with a connector at each end
  const bellows = (points, r) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p))), n = Math.ceil(curve.getLength() / 0.011);
    y.hose("cloth", points, r * 0.82, 40, 12);
    for (let i = 1; i < n; i++) y.lay("cloth", new THREE.TorusGeometry(r * 0.82, r * 0.26, 6, 20), curve.getPointAt(i / n).toArray(), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), curve.getTangentAt(i / n)), [0.1, 0.04]);
    for (const [u, name] of [[0, "strut"], [1, "rail"]]) { const at = curve.getPointAt(u).toArray(), q = turnTo(curve.getTangentAt(u).toArray()); y.lay(name, new THREE.CylinderGeometry(r * 1.35, r * 1.35, 0.034, 24), at, q, [0.1, 0.034]), y.lay("strut", new THREE.TorusGeometry(r * 1.35, 0.003, 8, 24).rotateX(Math.PI / 2), at, q, [0.1, 0.02]); }
  };
  for (const k of [0, 1]) {
    const s = k ? 1 : -1, top = [s * 0.235, 1.45, 0], E = elbows[k], H = hands[k], K = knees[k], F = feet[k];
    coupling(lerp(E, H, 0.93), sub(E, H), 0.073, true); // the glove locks on here
    coupling(lerp(top, E, 0.42), sub(top, E), 0.108); // the bearing that lets the arm turn
    coupling(lerp(K, F, 0.84), sub(K, F), 0.09);
    bellows([[s * 0.24, 1.1, -0.26], [s * 0.3, 1.14, -0.04], [s * 0.25, 1.21, 0.16], [s * 0.13, 1.25, 0.215]], 0.018);
  }
  coupling([0, 1.015, 0.004], [0, 1, 0], 0.172); // waist
  coupling([0, 1.598, 0], [0, 1, 0], 0.158, true); // neck
  // the control box: a metal face, knurled knobs, toggles between guards, a purge valve
  y.box("strut", 0.288, 0.19, 0.012, [0, 1.3, 0.238], null, 0.004);
  for (const x of [-0.098, 0.098]) for (const h of [1.352, 1.262]) {
    y.cyl("dark", 0.019, 0.022, 0.028, [x, h, 0.258], [Math.PI / 2, 0, 0], 32), y.cyl("strut", 0.012, 0.012, 0.006, [x, h, 0.274], [Math.PI / 2, 0, 0], 24);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; y.box("dark", 0.003, 0.003, 0.022, [x + Math.cos(a) * 0.021, h + Math.sin(a) * 0.021, 0.258], null, 0); }
  }
  for (const x of [-0.042, 0, 0.042]) {
    y.cyl("strut", 0.006, 0.006, 0.008, [x, 1.262, 0.248], [Math.PI / 2, 0, 0], 12), y.rod("strut", [x, 1.262, 0.25], [x, 1.274, 0.272], 0.0035, 8), y.ball("strut", 0.0048, [x, 1.274, 0.272]);
    for (const e of [-0.014, 0.014]) y.hose("dark", [[x + e, 1.246, 0.244], [x + e, 1.252, 0.273], [x + e, 1.276, 0.273], [x + e, 1.284, 0.244]], 0.0025, 14, 6);
  }
  y.cyl("rail", 0.017, 0.017, 0.022, [-0.13, 1.215, 0.245], [Math.PI / 2, 0, 0], 24);
  for (const x of [-0.136, 0.136]) for (const h of [1.214, 1.386]) y.cyl("strut", 0.005, 0.005, 0.004, [x, h, 0.246], [Math.PI / 2, 0, 0], 8);
  // hinges and latches on the helmet lamps, screws round the neck
  for (const s of [-1, 1]) y.box("strut", 0.058, 0.014, 0.108, [s * 0.185, 1.797, 0.01], null, 0.003), y.ring("strut", 0.021, 0.004, [s * 0.185, 1.845, 0.076], null, 24), y.rod("dark", [s * 0.16, 1.82, 0], [s * 0.185, 1.8, 0.01], 0.01, 8);
  y.done(man);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.232, 0.145), new THREE.MeshStandardMaterial({ map: panel(), roughness: 0.42, metalness: 0.35 }));
  face.position.set(0, 1.317, 0.2455);
  // (the toggles stand on the lower strip of the face)
  face.position.z = 0.2448;
  man.add(face);
}

// the tether: braided of white threads with a coloured one through it
export function braid() {
  const m = new THREE.MeshStandardMaterial({ color: 0xd8d6cc, roughness: 0.7 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = "varying vec2 vB;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vB = uv;");
    s.fragmentShader = "varying vec2 vB;\n" + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      { float along = vB.x * 190.0, a = abs(fract(along + vB.y * 4.0) - 0.5), b = abs(fract(along - vB.y * 4.0) - 0.5);
        float over = step(0.5, fract((along + vB.y * 4.0) * 0.5) + 0.0), strand = over > 0.5 ? a : b;
        diffuseColor.rgb *= 1.0 - 0.5 * smoothstep(0.22, 0.5, strand);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.08, 0.05), step(fract(vB.y * 2.0 + along * 0.12), 0.09)); }`);
  };
  m.customProgramCacheKey = () => "braid";
  return m;
}
