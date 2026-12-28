// Far away in space and time: the comet from another star, Voyager at the edge of the Sun's bubble, and the Sun as a red giant.
import * as THREE from "three";
import { V, rand, noise, smooth, stars, sunDisc, materials, parts, mirror } from "./kit.js";
import { tag, livingEarth, load } from "./extras.js";
import { makeSun, rockPlanet, makeNebula, makeDwarf } from "./sunfire.js";
import { swarm, light, lump } from "./space.js";

const ring = (radius, colour, opacity = 0.5) => {
  const points = Array.from({ length: 241 }, (_, i) => V(Math.cos((i / 240) * 6.2832) * radius, 0, Math.sin((i / 240) * 6.2832) * radius));
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: colour, transparent: true, opacity }));
};

export const atlas3i = {
  id: "atlas3i", watch: true, brisk: true, period: 56,
  text: {
    de: { title: "3I/ATLAS: Besuch von einem anderen Stern", story: [[0, "Ein Fremder", "Am 1. Juli 2025 entdeckt ein Teleskop in Chile einen Kometen, der viel zu schnell ist."], [13, "Nur auf der Durchreise", "Er ist erst das dritte bekannte Objekt aus einem anderen Sternsystem."], [27, "An der Sonne vorbei", "Ende Oktober 2025, zwischen Erde und Mars, mit rund 246.000 km/h. Die Sonne kann ihn nicht halten."], [42, "Fremdes Eis", "In seiner Hülle ist viel mehr Kohlendioxid als Wasser. Er trägt Stoff von weit her."]] },
    en: { title: "3I/ATLAS: a visit from another star", story: [[0, "A stranger", "On 1 July 2025 a telescope in Chile finds a comet that is far too fast."], [13, "Just passing", "It is only the third known object from another star system."], [27, "Past the Sun", "Late October 2025, between Earth and Mars, at about 246,000 km/h. The Sun cannot hold it."], [42, "Foreign ice", "Its cloud holds much more carbon dioxide than water. It carries stuff from far away."]] },
  },
  build(ctx) {
    const { scene, phone, lang } = ctx;
    const de = lang === "de";
    scene.add(stars(phone ? 3000 : 5000), new THREE.HemisphereLight(0x506080, 0x181008, 0.35));
    const sunlight = new THREE.PointLight(0xfff0d8, 3, 0, 0);
    scene.add(sunlight);
    // the Sun with its boiling face, its spots, its loops of gas and a crown of fine rays
    const sun = makeSun(phone);
    scene.add(sun.group);
    // distances to scale: 30 units are one AU; the bodies themselves are far too large
    const AU = 30;
    const picture = (file) => new THREE.MeshStandardMaterial({ map: load(file), roughness: 0.85, emissive: 0xffffff, emissiveMap: load(file), emissiveIntensity: 0.22 });
    const worlds = [["Erde", "Earth", 1, 0x4a90ff, 1.7, 2.4, "earth_day.jpg"], ["Mars", "Mars", 1.52, 0xd0603c, 1.4, 4.4, "mars_2k.jpg"], ["Jupiter", "Jupiter", 5.2, 0xd8b080, 3.5, 1.1, "jupiter.jpg"]].map(([d, e, au, colour, size, angle, file]) => {
      scene.add(ring(au * AU, colour, 0.75));
      const body = new THREE.Mesh(new THREE.SphereGeometry(size, 48, 32), picture(file));
      scene.add(body);
      return { body, au, angle, size, name: tag(scene, de ? d : e, V(0, 0, 0), 1) };
    });
    const sunName = tag(scene, de ? "Sonne" : "Sun", V(0, 0, 0), 1);
    const nearest = tag(scene, de ? "Sonnennächster Punkt" : "Closest to the Sun", V(0, 0, 0), 1);
    const honest = tag(scene, de ? "Planeten vergrößert" : "Planets enlarged", V(0, 0, 0), 1);
    // a sign keeps the same size on the screen, however far the camera is
    const fit = (sign, cam, size) => {
      const high = cam.position.distanceTo(sign.position) * size;
      sign.scale.set(high * 4, high, 1);
    };
    // the path: a hyperbola that comes in almost straight, turns a little at the Sun and leaves for ever
    const E = 6.14, Q = 1.36, P = Q * (1 + E), LIMIT = Math.acos(-1 / E) - 0.14;
    const path = (u, out) => {
      const nu = -LIMIT + u * 2 * LIMIT, r = (P / (1 + E * Math.cos(nu))) * AU;
      return out.set(Math.cos(nu + 2.3) * r, Math.sin(nu + 0.6) * r * 0.08, Math.sin(nu + 2.3) * r);
    };
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 400 }, (_, i) => path(i / 399, V(0, 0, 0)))), new THREE.LineBasicMaterial({ color: 0x8affd0, transparent: true, opacity: 0.55 }));
    scene.add(line);
    const comet = new THREE.Group();
    const core = lump(0.55, 41, 0x8a6a5a, { rough: 0.6, detail: 24, flat: [1.3, 0.85, 1], craters: 10 });
    const coma = light(5, "rgba(230,255,240,0.95)", "rgba(80,255,170,0)", "rgba(130,255,200,0.35)");
    const halo = light(16, "rgba(90,220,170,0.25)");
    comet.add(core, coma, halo);
    scene.add(comet);
    const random = rand(401), n = phone ? 900 : 2200;
    const dust = swarm(scene, n, 0.5, 0xffd8a8, { glowing: true, opacity: 0.45 });
    const gas = swarm(scene, Math.floor(n / 2), 0.4, 0x80d8ff, { glowing: true, opacity: 0.5 });
    const seeds = Array.from({ length: n + Math.floor(n / 2) }, () => [random(), random() - 0.5, random() - 0.5, random() - 0.5]);
    const name = tag(scene, "3I/ATLAS", V(0, 0, 0), 1);
    // jets of gas that break out of the sunlit side of the nucleus and turn with it
    const spurts = swarm(comet, phone ? 500 : 1200, 0.09, 0xd8fff0, { glowing: true, opacity: 0.8 });
    const from_ = Array.from({ length: spurts.at.length / 3 }, (_, i) => [i % 4, random(), V(random() - 0.5, random() - 0.5, random() - 0.5)]);
    const perihelion = path(0.5, V(0, 0, 0));
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), new THREE.MeshBasicMaterial({ color: 0x8affd0 }));
    pin.position.copy(perihelion);
    scene.add(pin);
    const at = V(0, 0, 0), away = V(0, 0, 0), eye = V(0, 0, 0), aim = V(0, 0, 0);
    return {
      bloom: [0.8, 0.6, 0.88],
      watch(now, cam) {
        const t = now % 56;
        // quick far out, slow where there is something to see
        const u = t < 27 ? 0.04 + 0.4 * Math.sin((t / 27) * 1.5708) : t < 42 ? 0.44 + ((t - 27) / 15) * 0.16 : 0.6 + ((t - 42) / 14) ** 2 * 0.34;
        path(u, at);
        comet.position.copy(at);
        core.rotation.set(now * 0.5, now * 0.8, 0);
        sun.update(now, cam, 4.2, 0, 0);
        const sunward = at.clone().normalize().negate(), aside = V(-sunward.z, 0, sunward.x), jet = V(0, 0, 0);
        from_.forEach(([k, s, wide], i) => {
          const q = (s + now * 0.45) % 1;
          jet.copy(sunward).addScaledVector(aside, Math.sin(k * 2.1 + now * 0.4) * 0.9).setY(Math.cos(k * 1.7) * 0.7).normalize();
          spurts.set(i, jet.x * (0.5 + q * 3.4) + wide.x * q * 0.9, jet.y * (0.5 + q * 3.4) + wide.y * q * 0.9, jet.z * (0.5 + q * 3.4) + wide.z * q * 0.9);
        });
        spurts.done();
        const near = Math.max(0.1, 1 - (at.length() / AU - Q) / 4);
        coma.scale.setScalar(3 + near * 5);
        halo.scale.setScalar(8 + near * 14);
        away.copy(at).normalize();
        const long = 4 + near * 22;
        seeds.forEach(([s, x, y, z], i) => {
          const k = (s + now * 0.12) % 1, g = i >= n, wide = (g ? 0.5 : 2.4) * (0.2 + k);
          const set = g ? gas : dust, j = g ? i - n : i, reach = k * long * (g ? 1.35 : 1);
          // the dust tail lags behind along the path, the gas points straight away from the Sun
          set.set(j, at.x + away.x * reach + x * wide + (g ? 0 : k * k * long * 0.35 * away.z), at.y + away.y * reach + y * wide, at.z + away.z * reach + z * wide - (g ? 0 : k * k * long * 0.35 * away.x));
        });
        dust.done();
        gas.done();
        for (const w of worlds) {
          const a = w.angle + now * 0.03 / w.au ** 1.5;
          w.body.position.set(Math.cos(a) * w.au * AU, 0, Math.sin(a) * w.au * AU);
          w.body.rotation.y = now * 0.4;
          w.name.position.copy(w.body.position).y += w.size;
          w.name.center.set(0.5, -0.3);
        }
        name.position.copy(at);
        name.center.set(0.5, 2.1);
        name.visible = t < 42;
        // start high above the planets, then fly with the comet
        const wide = cam.aspect < 1 ? 1.45 : 1;
        const ride = smooth(t, 10, 26) * (1 - smooth(t, 50, 55));
        const close = smooth(t, 40, 47) * (1 - smooth(t, 50, 55));
        eye.set(14, 92 * wide, 112 * wide).lerp(V(at.x * 1.25 + 16, 22 * wide, at.z * 1.25 + 30 * wide), ride).lerp(V(at.x + 7, at.y + 4, at.z + 10 * wide), close);
        cam.position.copy(eye);
        aim.copy(at).multiplyScalar(0.35 + 0.45 * ride + 0.2 * close);
        cam.lookAt(aim);
        cam.updateMatrixWorld();
        for (const w of worlds) (w.name.visible = close < 0.4), fit(w.name, cam, 0.055);
        sunName.position.set(0, 6, 0);
        sunName.center.set(0.5, -0.5);
        sunName.visible = close < 0.4;
        nearest.position.copy(perihelion);
        nearest.center.set(0.5, -0.8);
        nearest.visible = t > 27 && t < 40;
        honest.position.copy(aim).y -= cam.position.distanceTo(aim) * 0.42;
        honest.visible = t < 27;
        fit(sunName, cam, 0.055);
        fit(name, cam, 0.06);
        fit(nearest, cam, 0.055);
        fit(honest, cam, 0.042);
      },
    };
  },
};

// Voyager: the great white dish, the gold record, the three long booms
function voyagerProbe() {
  const g = new THREE.Group(), m = materials(), p = parts(g);
  const dish = new THREE.MeshStandardMaterial({ color: 0xe8e8ec, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide });
  p.add(new THREE.SphereGeometry(3.2, 64, 16, 0, 6.2832, 0, 0.62), dish, [0, 3.6, 0], [Math.PI, 0, 0]);
  p.cyl(0.34, 0.18, 0.5, m.white, [0, 2.1, 0]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 6.2832;
    p.rod([Math.cos(a) * 1.8, 1.0, Math.sin(a) * 1.8], [0, 2.3, 0], 0.025, m.metal);
  }
  p.cyl(0.95, 0.95, 0.55, m.dark, [0, 0, 0], [0, 0, 0], 10);
  p.cyl(0.98, 0.98, 0.08, m.foil, [0, 0.3, 0], [0, 0, 0], 10);
  p.cyl(0.42, 0.42, 0.05, m.gold, [0, -0.02, 0.98], [Math.PI / 2, 0, 0], 48);
  // the power source on one boom, the cameras on the other, the very long magnetometer
  p.rod([0.8, -0.1, 0], [3.6, -0.7, 0], 0.06, m.metal);
  for (let k = 0; k < 3; k++) p.cyl(0.24, 0.24, 0.62, m.dark, [2.2 + k * 0.72, -0.42 - k * 0.15, 0], [0, 0, Math.PI / 2 - 0.21], 12);
  p.rod([-0.8, 0.1, 0], [-3.4, 0.5, 0.3], 0.06, m.metal);
  p.box(0.6, 0.45, 0.45, m.white, [-3.5, 0.55, 0.3]);
  p.cyl(0.13, 0.13, 0.5, m.dark, [-3.5, 0.55, 0.75], [Math.PI / 2, 0, 0]);
  for (let k = 0; k < 16; k++) p.rod([-0.3 - k * 0.6, -0.2 - k * 0.14, -0.5 - k * 0.45], [-0.9 - k * 0.6, -0.34 - k * 0.14, -0.95 - k * 0.45], 0.018, m.metal);
  p.rod([0.2, -0.2, -0.8], [1.6, -5.2, -2.4], 0.014, m.metal);
  p.rod([-0.2, -0.2, -0.8], [-2.4, -4.8, -2.6], 0.014, m.metal);
  // ribs and rim of the dish, the small mirror on three struts, the faces of the body, the cooling fins of the batteries
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.2832, points = Array.from({ length: 10 }, (_, k) => {
      const t = (k / 9) * 0.62;
      return V(Math.sin(t) * Math.cos(a) * 3.17, 3.6 - Math.cos(t) * 3.17, Math.sin(t) * Math.sin(a) * 3.17);
    });
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.022, 6), m.metal));
  }
  p.add(new THREE.TorusGeometry(3.2 * Math.sin(0.62), 0.06, 12, 128), m.metal, [0, 3.6 - 3.2 * Math.cos(0.62), 0], [Math.PI / 2, 0, 0]);
  p.cyl(0.4, 0.4, 0.06, m.white, [0, 2.36, 0], [0, 0, 0], 48);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.2832;
    p.box(0.46, 0.4, 0.06, i % 3 ? m.foil : m.metal, [Math.sin(a) * 0.93, 0, Math.cos(a) * 0.93], [0, a, 0]);
    p.box(0.12, 0.1, 0.05, m.dark, [Math.sin(a) * 0.98, 0.08, Math.cos(a) * 0.98], [0, a, 0]);
  }
  for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.2832;
    p.box(0.55, 0.03, 0.16, m.metal, [2.2 + k * 0.72, -0.42 - k * 0.15 + Math.cos(a) * 0.3, Math.sin(a) * 0.3], [a, 0, -0.21]);
  }
  for (const r of [0.1, 0.17, 0.24, 0.31]) p.add(new THREE.TorusGeometry(r, 0.006, 6, 64), m.metal, [0, -0.02, 1.01]);
  p.cyl(0.07, 0.07, 0.09, m.metal, [0, -0.02, 1.03], [Math.PI / 2, 0, 0], 24);
  for (const [x, z] of [[-0.7, -0.6], [0.7, -0.6], [-0.7, 0.6], [0.7, 0.6]]) p.cyl(0.04, 0.09, 0.18, m.metal, [x, -0.38, z]);
  return g;
}

// the bubble the Sun blows into the space between the stars, seen from outside. One unit is one astronomical unit
function bubble(scene, phone, lang) {
  const de = lang === "de", group = new THREE.Group(), random = rand(413);
  const nose = V(1, 0.32, 0.25).normalize(), clock = { value: 0 };
  // round at the front, drawn out into a tail behind
  const shell = (front, tail, colour, strength) => {
    const geometry = new THREE.SphereGeometry(1, 128, 96), p = geometry.attributes.position, v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const back = Math.acos(Math.max(-1, Math.min(1, v.dot(nose)))) / Math.PI;
      v.multiplyScalar(front * (1 + tail * back ** 2.4) * (1 + Math.sin(v.x * 9 + v.y * 7) * 0.012));
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geometry.computeVertexNormals();
    // cut open towards us: the upper front quarter is left out, so that one looks into it; lines round and along show its shape
    const skin = new THREE.ShaderMaterial({
      uniforms: { uColour: { value: new THREE.Color(colour) }, uStrength: { value: strength }, uNose: { value: nose }, uTime: clock }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec3 vN, vE, vP; void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vE = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform vec3 uColour, uNose; uniform float uStrength, uTime; varying vec3 vN, vE, vP;
        void main() {
          if (vP.z > 0.0 && vP.y > 0.0) discard;
          vec3 d = normalize(vP), side = normalize(cross(uNose, vec3(0.0, 0.0, 1.0))), up = cross(uNose, side);
          float from = acos(clamp(dot(d, uNose), -1.0, 1.0)), about = atan(dot(d, up), dot(d, side));
          float rings_ = 1.0 - smoothstep(0.0, 1.6, abs(fract(from * 3.82 - uTime * 0.12) - 0.5) / fwidth(from * 3.82));
          float ribs = (1.0 - smoothstep(0.0, 1.6, abs(fract(about * 2.55) - 0.5) / fwidth(about * 2.55))) * smoothstep(0.05, 0.3, from) * smoothstep(0.05, 0.3, 3.1416 - from);
          float edge = clamp(1.0 - abs(dot(normalize(vN), normalize(vE))), 0.0001, 1.0);
          // the cut edge itself drawn bright, so that the outline of the drop can be read
          float cut = max(1.0 - smoothstep(0.0, 2.5, abs(vP.z) / fwidth(vP.z)) , 0.0) * step(0.0, vP.y) + (1.0 - smoothstep(0.0, 2.5, abs(vP.y) / fwidth(vP.y))) * step(0.0, vP.z);
          float a = 0.035 + pow(edge, 2.2) * 0.85 + max(rings_, ribs) * 0.3 + cut * 1.2;
          gl_FragColor = vec4(uColour * a * uStrength, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    group.add(new THREE.Mesh(geometry, skin));
  };
  shell(94, 0.5, 0xffb060, 0.5);
  shell(121, 1.1, 0x70a8ff, 0.95);
  group.add(light(16, "rgba(255,250,220,1)", "rgba(255,160,40,0)", "rgba(255,200,90,0.7)"));
  for (const au of [5.2, 9.6, 19, 30]) group.add(ring(au, au === 30 ? 0x88c8ff : 0x6c7c98, 0.8));
  // the wind from the Sun running outwards, and the gas between the stars parting round the bubble
  const wind = swarm(group, phone ? 600 : 1500, 1.5, 0xffd890, { glowing: true, opacity: 0.7 });
  const out = Array.from({ length: wind.at.length / 3 }, () => [V(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), random()]);
  const flow = swarm(group, phone ? 500 : 1100, 2, 0x90a8d8, { glowing: true, opacity: 0.55 });
  const lanes = Array.from({ length: flow.at.length / 3 }, () => [random() * 6.2832, 10 + Math.sqrt(random()) * 250, random()]);
  const across = V(0, 1, 0).addScaledVector(nose, -nose.y).normalize(), third = V(0, 0, 0).crossVectors(nose, across);
  const way = V(1, 0.62, 0.45).normalize(), here = way.clone().multiplyScalar(170);
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), here]), new THREE.LineBasicMaterial({ color: 0x70ffd0 })));
  const marker = light(20, "rgba(255,255,255,1)", "rgba(80,255,200,0)", "rgba(110,255,210,0.8)");
  marker.position.copy(here);
  group.add(marker);
  const tip = way.clone().multiplyScalar(255), green = new THREE.MeshBasicMaterial({ color: 0x70ffd0 });
  group.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(here, tip), 2, 1.3, 8), green));
  const head_ = new THREE.Mesh(new THREE.ConeGeometry(8, 24, 24), green);
  head_.position.copy(tip);
  head_.quaternion.setFromUnitVectors(V(0, 1, 0), way);
  group.add(head_);
  const beads = Array.from({ length: 5 }, () => light(9, "rgba(230,255,245,1)", "rgba(80,255,200,0)", "rgba(110,255,210,0.7)"));
  group.add(...beads);
  const signs = [
    [de ? "Flugrichtung: Schlangenträger, 17 km/s" : "Heading: Ophiuchus, 17 km/s", tip.clone().add(V(-55, 34, 0))],
    [de ? "Sonne und Planeten" : "Sun and planets", V(0, -44, 0)],
    [de ? "Stoßfront: 94 AE" : "Termination shock: 94 AU", V(-30, -92, 0)],
    [de ? "Rand der Blase: 121 AE" : "Edge of the bubble: 121 AU", V(20, -136, 0)],
    [de ? "Voyager 1 heute: etwa 170 AE" : "Voyager 1 today: about 170 AU", here.clone().add(V(-10, 20, 0))],
    [de ? "Raum zwischen den Sternen" : "Space between the stars", V(20, 178, 0)],
  ].map(([text, at]) => tag(group, text, at, 33));
  group.visible = false;
  scene.add(group);
  const v = V(0, 0, 0);
  return {
    group,
    move(since, now, cam) {
      out.forEach(([d, s], i) => {
        const r = ((s + now * 0.07) % 1) * 94;
        wind.set(i, d.x * r, d.y * r, d.z * r);
      });
      wind.done();
      lanes.forEach(([a, b, s], i) => {
        const x = 330 - ((s + now * 0.035) % 1) * 660, edge = x < 121 ? Math.sqrt(Math.max(0, (135 + Math.max(0, -x) * 0.5) ** 2 - Math.max(0, x) ** 2)) : 0;
        const r = Math.hypot(b, edge);
        v.copy(nose).multiplyScalar(x).addScaledVector(across, Math.cos(a) * r).addScaledVector(third, Math.sin(a) * r);
        flow.set(i, v.x, v.y, v.z);
      });
      flow.done();
      marker.scale.setScalar(18 + Math.sin(now * 4) * 5);
      clock.value = now;
      beads.forEach((b, i) => b.position.lerpVectors(here, tip, (now * 0.18 + i / 5) % 1));
      // from inside, by the planets, out until the whole bubble is in view
      const k = smooth(since, 0, 5), tall = cam.aspect < 1;
      const far = 90 + k * (tall ? 490 : 360), a = 0.15 + since * 0.012;
      cam.position.set(Math.sin(a) * far, 30 + k * 90, Math.cos(a) * far);
      cam.lookAt(0, k * 14, 0);
      signs.forEach((s) => (s.visible = k > 0.7));
    },
  };
}

export const voyager = {
  id: "voyager", watch: true, period: 56,
  text: {
    de: { title: "Voyager 1: am weitesten fort", story: [[0, "Seit 1977 unterwegs", "Kein Ding von Menschen ist weiter weg. Ihre Botschaft an Fremde ist eine goldene Schallplatte."], [14, "Ein blasser Punkt", "1990 blickte sie zurück. Die Erde war kleiner als ein Bildpunkt in einem Sonnenstrahl."], [28, "Hinaus aus der Blase", "Am 25. August 2012 verließ sie den Sonnenwind und trat in den Raum zwischen den Sternen."], [42, "Ein Lichttag", "Ende 2026 ist sie so weit, dass ein Funkspruch einen ganzen Tag braucht."]] },
    en: { title: "Voyager 1: the farthest away", story: [[0, "Travelling since 1977", "No human object is farther away. It carries a golden record as a message to strangers."], [14, "A pale dot", "In 1990 it looked back. The Earth was smaller than a pixel in a ray of sunlight."], [28, "Out of the bubble", "On 25 August 2012 it left the solar wind and entered the space between the stars."], [42, "One light-day", "By late 2026 it is so far that a radio call takes a whole day."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, lang } = ctx;
    const de = lang === "de";
    scene.add(stars(phone ? 4000 : 6500), new THREE.HemisphereLight(0x8090c0, 0x201828, 0.55));
    const home = V(-0.42, 0.16, -0.89).normalize();
    const key = new THREE.DirectionalLight(0xfff0e0, 2.6);
    key.position.copy(home).multiplyScalar(60).add(V(30, 30, 80));
    const rim = new THREE.DirectionalLight(0x5070ff, 1.6);
    rim.position.set(60, -20, -40);
    scene.add(key, rim);
    const probe = voyagerProbe();
    scene.add(probe);
    const sphere = bubble(scene, phone, lang);
    // home: the Sun is only the brightest star now; the Earth a dot next to it
    const sol = light(34, "rgba(255,255,245,1)", "rgba(255,210,140,0)", "rgba(255,235,190,0.28)");
    sol.position.copy(home).multiplyScalar(700);
    const dot = light(5, "rgba(120,180,255,1)");
    dot.position.copy(home).multiplyScalar(690).add(V(17, -9, 0));
    scene.add(sol, dot);
    const beams = [[-26, "rgba(255,190,120,0.16)"], [4, "rgba(190,210,255,0.11)"], [30, "rgba(255,230,180,0.09)"]].map(([shift, colour]) => {
      const ray = light(1, colour);
      ray.scale.set(26, 900, 1);
      ray.material.rotation = -0.5;
      ray.position.copy(dot.position).add(V(shift, shift * 0.2, 1));
      scene.add(ray);
      return ray;
    });
    // the radio link and the edge of the bubble
    const random = rand(411);
    const link = swarm(scene, 60, 1.1, 0x70e8ff, { glowing: true, opacity: 0.9 });
    const wind = swarm(scene, phone ? 1200 : 2800, 1.4, 0xb080ff, { glowing: true, opacity: 0.6 });
    const seeds = Array.from({ length: wind.at.length / 3 }, () => [random() * 6.2832, Math.acos(random() * 2 - 1), 150 + (random() - 0.5) * 14]);
    const names = [
      tag(scene, de ? "Die goldene Schallplatte" : "The golden record", V(0, -2.2, 3), 0.7),
      tag(scene, de ? "Die Erde" : "The Earth", V(0, 0, 0), 13),
      tag(scene, de ? "Rand der Sonnenblase" : "Edge of the Sun's bubble", V(0, 0, 0), 9),
      tag(scene, de ? "Funkspruch: 1 Tag" : "Radio call: 1 day", V(0, 0, 0), 0.9),
    ];
    // what is what on the probe, told at the start
    const parts_ = [
      [de ? "Antenne: 3,7 m" : "Dish: 3.7 m", V(0, 4.6, 0)],
      [de ? "Atombatterien" : "Nuclear batteries", V(3.3, -1.6, 0)],
      [de ? "Kameras: seit 1990 aus" : "Cameras: off since 1990", V(-3.9, 1.7, 0.3)],
      [de ? "Magnetfeldmesser an 13-m-Arm" : "Magnetometers on a 13 m boom", V(-7.6, -3.2, -5)],
    ].map(([text, at]) => tag(scene, text, at, 0.62));
    // a ring round the pale dot, so that one knows which speck is home
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    g.strokeStyle = "#8fdcff";
    g.lineWidth = 6;
    g.beginPath();
    g.arc(64, 64, 58, 0, 6.2832);
    g.stroke();
    const hoop = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }));
    hoop.position.copy(dot.position);
    scene.add(hoop);
    names[1].position.copy(dot.position);
    names[1].center.set(0.5, -0.75);
    mirror(renderer, scene, 0x182040, 0x0a0810, home);
    const eye = V(0, 0, 0), aim = V(0, 0, 0), end = home.clone().multiplyScalar(300);
    return {
      bloom: [0.85, 0.65, 0.7],
      watch(now, cam) {
        parts_.forEach((label) => (label.visible = now % 56 > 1 && now % 56 < 13));
        const t = now % 56;
        probe.rotation.set(0.95 + Math.sin(now * 0.05) * 0.04, -0.35, 0.25);
        probe.rotateY(Math.sin(now * 0.03) * 0.15);
        const pale = smooth(t, 12, 18) * (1 - smooth(t, 27, 31));
        const out = smooth(t, 27, 36) * (1 - smooth(t, 51, 55));
        const around = 0.55 - t * 0.012, far = (cam.aspect < 1 ? 17.5 : 13) - smooth(t, 0, 8) * 3 + out * 26;
        eye.set(Math.sin(around) * far, 2.5 + out * 8, Math.cos(around) * far);
        cam.position.copy(eye);
        aim.set(0, 0.8, 0).lerp(dot.position, pale);
        cam.lookAt(aim);
        cam.zoom = 1 + pale * 2.2;
        cam.updateProjectionMatrix();
        beams.forEach((b) => (b.material.opacity = pale));
        seeds.forEach(([a, b, r], i) => {
          const s = r * (1 + Math.sin(now * 0.7 + a * 5) * 0.015);
          // a shell round the Sun; we have just passed through it
          wind.set(i, home.x * 190 + Math.sin(b) * Math.cos(a) * s, home.y * 190 + Math.cos(b) * s, home.z * 190 + Math.sin(b) * Math.sin(a) * s);
        });
        wind.done();
        wind.points.material.opacity = 0.6 * smooth(t, 26, 30);
        for (let i = 0; i < 60; i++) {
          const k = ((i / 60 + now * 0.02) % 1);
          link.set(i, t > 40 ? end.x * k : 0, t > 40 ? end.y * k + 3.2 * (1 - k) : -900, t > 40 ? end.z * k : 0);
        }
        link.done();
        // for a while we step far back and see the whole bubble, and where the probe is today
        const outside = t > 29 && t < 43;
        sphere.group.visible = outside;
        probe.visible = sol.visible = dot.visible = wind.points.visible = link.points.visible = !outside;
        if (outside) {
          beams.forEach((b) => (b.material.opacity = 0));
          names.forEach((n_) => (n_.visible = false));
          parts_.forEach((n_) => (n_.visible = false));
          hoop.visible = false;
          cam.zoom = 1;
          cam.updateProjectionMatrix();
          sphere.move(t - 29, now, cam);
          return;
        }
        names[0].visible = t > 3 && t < 12;
        names[1].visible = hoop.visible = t > 15.5 && t < 28;
        hoop.scale.setScalar(11 + 9 * (1 - smooth(t, 15.5, 17.5)) + Math.sin(now * 3) * 0.5);
        names[2].visible = false;
        names[3].visible = t > 44;
        names[3].position.set(0, 6.4, 0);
      },
    };
  },
};

export const redgiant = {
  id: "redgiant", watch: true, period: 56, exposure: 1,
  text: {
    de: { title: "Das Ende der Sonne", story: [[0, "Heute", "Die Sonne ist ein ruhiger gelber Stern, etwa in der Mitte ihres Lebens."], [13, "In 5 Milliarden Jahren", "Ihr Wasserstoff im Kern geht aus. Sie bläht sich zu einem roten Riesen auf."], [27, "Die inneren Planeten", "Merkur und Venus werden verschluckt. Ob die Erde entkommt, ist offen."], [41, "Was bleibt", "Die Hülle weht als bunter Nebel fort. Übrig bleibt ein weißer Zwerg, so groß wie die Erde."]] },
    en: { title: "The end of the Sun", story: [[0, "Today", "The Sun is a calm yellow star, about half way through its life."], [13, "In 5 billion years", "The hydrogen in its core runs out. It swells into a red giant."], [27, "The inner planets", "Mercury and Venus are swallowed. Whether the Earth escapes is open."], [41, "What remains", "The outer layers drift off as a coloured nebula. A white dwarf stays, as big as the Earth."]] },
  },
  build(ctx) {
    const { scene, phone, lang } = ctx;
    const de = lang === "de";
    scene.add(stars(phone ? 3000 : 5000), new THREE.HemisphereLight(0x304060, 0x100804, 0.2));
    const sun = makeSun(phone);
    scene.add(sun.group);
    const AU = 30;
    const mercury = rockPlanet(0.42, load("mercury_2k.webp")), venus = rockPlanet(0.78, null);
    const earth = livingEarth(0.9, V(0, 0, 1), phone);
    scene.add(mercury.mesh, venus.mesh, earth);
    const planets = [
      { body: mercury.mesh, heat: mercury.uniforms, au: 0.39, angle: 0.4, name: tag(scene, de ? "Merkur" : "Mercury", V(0, 0, 0), 1) },
      { body: venus.mesh, heat: venus.uniforms, au: 0.72, angle: 2.1, name: tag(scene, "Venus", V(0, 0, 0), 1) },
      { body: earth, heat: earth.userData.uniforms, au: 1, angle: 1.15, name: tag(scene, de ? "Erde" : "Earth", V(0, 0, 0), 1) },
    ];
    for (const p of planets) p.line = ring(p.au * AU, 0x8898b8, 0.3), scene.add(p.line);
    // a swallowed planet ends in a flash and a spray of embers
    const random = rand(421), sparks = phone ? 220 : 500;
    for (const p of planets.slice(0, 2)) {
      p.embers = swarm(scene, sparks, 0.55, 0xffc060, { glowing: true, opacity: 0 });
      p.seeds = Array.from({ length: sparks }, () => [V(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), 0.3 + random() ** 2 * 1.7]);
      p.flash = light(12, "rgba(255,250,220,1)", "rgba(255,90,20,0)", "rgba(255,170,60,0.5)");
      scene.add(p.flash);
      p.gone = -1;
    }
    // the ring faces where the camera stands when the last picture comes
    const nebula = makeNebula(phone, V(Math.sin(0.82), 0.22, Math.cos(0.82))), dwarf = makeDwarf();
    scene.add(nebula.group, dwarf);
    const name = tag(scene, de ? "Weißer Zwerg" : "White dwarf", V(0, -4.5, 0), 1.8);
    const eye = V(0, 0, 0), aim = V(0, 0, 0), near = V(0, 0, 0), nearAim = V(0, 0, 0), out = V(0, 0, 0), side = V(0, 0, 0);
    let last = 0;
    // the visitor's own turning: the whole view of the story swings round the Sun, never into it
    const turn = new THREE.Quaternion(), tip = new THREE.Quaternion(), up = V(0, 1, 0), right = V(0, 0, 0);
    const round = (cam, hand, radius) => {
      const at = cam.position, height = Math.asin(at.y / at.length());
      right.set(1, 0, 0).applyQuaternion(cam.quaternion);
      tip.setFromAxisAngle(right, -THREE.MathUtils.clamp(hand.pitch, -1.45 - height, 1.45 - height));
      turn.setFromAxisAngle(up, -hand.yaw).multiply(tip);
      at.applyQuaternion(turn).setLength(Math.max(radius * 1.35, at.length() * hand.zoom));
      cam.quaternion.premultiply(turn);
    };
    // flying to a planet: a tap on it, or zooming in on it; then dragging goes round that planet. Zooming far out or a tap beside it leads back
    let held = null, shown = null, blend = 0, before = 0, kept = null;
    const from = V(0, 0, 0), there = V(0, 0, 0), dot = V(0, 0, 0), over = new THREE.Quaternion(), facing = new THREE.Matrix4(), towards = new THREE.Quaternion();
    // the planet under the finger: the one already visited if it is there, else the nearest to the point
    const picked = (cam, hand) => {
      cam.updateMatrixWorld();
      let best = null, least = 45;
      for (const p of planets) {
        if (!p.body.visible) continue;
        dot.copy(p.body.position).project(cam);
        if (dot.z >= 1) continue;
        const wide = ((p.body.geometry?.parameters?.radius ?? 0.9) / cam.position.distanceTo(p.body.position)) * (hand.h / 2) / Math.tan((cam.fov * Math.PI) / 360);
        const off = Math.hypot(((dot.x + 1) / 2) * hand.w - hand.point.x, ((1 - dot.y) / 2) * hand.h - hand.point.y) - wide;
        if (p === held && off < 45) return p;
        if (off < least) (best = p), (least = off);
      }
      return best;
    };
    const release = (hand) => {
      held = null;
      Object.assign(hand, kept);
    };
    const visit = (cam, hand, radius, now) => {
      const dt = Math.min(0.05, Math.max(0, now - before));
      before = now;
      if (held && !held.body.visible) release(hand);
      if (hand.point) {
        const hit = picked(cam, hand);
        if (hit && hit !== held && (hand.tap || (!held && hand.zoom < 1))) {
          if (!held) kept = { yaw: hand.yaw, pitch: hand.pitch, zoom: 1 };
          held = shown = hit;
          // seen from the side, half lit, the Sun off to one side
          dot.copy(held.body.position).normalize();
          from.set(-dot.z, 0, dot.x).addScaledVector(dot, -0.7);
          from.y = 0.4;
          from.normalize();
          hand.yaw = hand.pitch = 0;
          hand.zoom = 1;
        } else if (held && hand.tap && !hit) release(hand);
      }
      if (held && hand.zoom > 2.2) release(hand);
      blend += ((held ? 1 : 0) - blend) * (1 - Math.exp(-dt * 3.5));
      if (!held) round(cam, hand, radius);
      if (blend < 0.001 || !shown) return;
      if (held) {
        const size = shown.body.geometry?.parameters?.radius ?? 0.9, height = Math.asin(from.y);
        right.set(from.z, 0, -from.x).normalize();
        tip.setFromAxisAngle(right, -THREE.MathUtils.clamp(hand.pitch, -1.45 - height, 1.45 - height));
        turn.setFromAxisAngle(up, -hand.yaw).multiply(tip);
        there.copy(from).applyQuaternion(turn).multiplyScalar(Math.max(size * 2.1, size * 6.5 * hand.zoom ** 1.6)).add(shown.body.position);
        if (there.length() < radius * 1.12) there.setLength(radius * 1.12);
        facing.lookAt(there, shown.body.position, up);
        towards.setFromRotationMatrix(facing);
      } else there.add(dot.copy(shown.body.position).sub(shown.last)); // on the way back the last close view goes along with its planet
      shown.last.copy(shown.body.position);
      over.copy(cam.quaternion);
      cam.position.lerp(there, blend);
      cam.quaternion.copy(over).slerp(towards, blend);
    };
    for (const p of planets) p.last = V(0, 0, 0);
    return {
      bloom: [0.6, 0.5, 0.85],
      orbit: true,
      hint: {
        de: "Ziehen: drehen · Planet antippen: hinfliegen",
        en: "Drag: turn · Tap a planet: fly there",
        ja: "ドラッグ：回転 · 惑星をタップ：接近",
        bg: "Плъзни: въртене · Докосни планета: отлети до нея",
      }[lang] ?? "Drag: turn · Tap a planet: fly there",
      watch(now, cam, rig, hand) {
        const t = now % 56;
        if (t < last) planets.forEach((p) => (p.gone = -1));
        last = t;
        const grow = smooth(t, 14, 36), gone = smooth(t, 40, 45), narrow = cam.aspect < 1;
        // Mercury (11.7) and Venus (21.6) go inside, the Earth's path (30) just stays outside
        const radius = 3 + grow * 23.5;
        sun.update(now, cam, radius, grow, gone);
        planets.forEach((p, i) => {
          const a = p.angle + now * 0.05 / p.au ** 1.5;
          const r = p.au * AU * (1 + (i === 2 ? grow * 0.28 : 0));
          p.body.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
          p.body.rotation.y = now * 0.12;
          const eaten = i < 2 && radius > p.au * AU - 0.6;
          p.body.visible = !eaten && t > 11; // (the camera is inside their orbits at first: none may pass in front of it)
          p.heat.uHeat.value = smooth(radius, p.au * AU - (i === 2 ? 32 : 9), p.au * AU - (i === 2 ? 10 : 1));
          if (p.heat.uTime) p.heat.uTime.value = now;
          p.name.visible = !eaten && t > 13 && t < 27;
          p.name.position.copy(p.body.position).y += (i === 0 ? -1 : 1) * (p.body.geometry?.parameters?.radius ?? 0.9);
          p.name.center.set(0.5, i === 0 ? 1.25 : -0.3);
          if (i === 2) p.line.scale.setScalar(r / (p.au * AU));
          else p.line.visible = !eaten;
          if (!p.embers) return;
          if (eaten && p.gone < 0) p.gone = t;
          const since = eaten ? t - p.gone : -1;
          p.flash.visible = p.embers.points.visible = since >= 0 && since < 3.5;
          if (!p.flash.visible) return;
          p.flash.position.copy(p.body.position).multiplyScalar(1.02);
          p.flash.material.opacity = Math.max(0, 1 - since / 1.6);
          p.embers.points.material.opacity = 0.9 * (1 - since / 3.5);
          const spread = 1 - Math.exp(-since * 1.4);
          p.seeds.forEach(([d, v], k) => p.embers.set(k, p.body.position.x * (1 + spread * 0.12 * v) + d.x * spread * 3.4 * v, d.y * spread * 3.4 * v, p.body.position.z * (1 + spread * 0.12 * v) + d.z * spread * 3.4 * v));
          p.embers.done();
        });
        // a day side for the Earth; its seas boil away as the giant nears
        earth.userData.uniforms.uSun.value.copy(earth.position).negate().normalize();
        const blow = smooth(t, 40, 55);
                dwarf.visible = gone > 0.3;
        name.visible = t > 47;

        // close on the calm Sun, then out to the planets, then beside the Earth, then far out for the nebula
        const far = (narrow ? 122 : 86), around = 0.2 + t * 0.012, pull = smooth(t, 9, 16);
        const close = narrow ? 14 : 10.5;
        const distance = close + (far * 0.68 - close) * pull + grow * far * 0.4 + blow * (narrow ? 8 : 6);
        eye.set(Math.sin(around) * distance, distance * (0.1 + 0.3 * pull - blow * 0.2), Math.cos(around) * distance);
        aim.set(0, 0, 0);
        const beside = smooth(t, 27, 31.5) * (1 - smooth(t, 39.5, 43));
        if (beside > 0) {
          out.copy(earth.position).normalize();
          side.set(-out.z, 0, out.x);
          const back = narrow ? 1.35 : 1;
          near.copy(earth.position).addScaledVector(out, 3.6 * back).addScaledVector(side, (3.4 - (t - 27) * 0.07) * back);
          near.y += 1.5 * back;
          nearAim.copy(earth.position).addScaledVector(out, -4).addScaledVector(side, -0.6);
          nearAim.y += narrow ? 1.6 : 0.5;
          eye.lerp(near, beside);
          aim.lerp(nearAim, beside);
        }
        cam.position.copy(eye);
        cam.lookAt(aim);
        if (hand) visit(cam, hand, radius, now);
        if (held) for (const p of planets) p.name.visible = false;
        // the signs keep a readable size on the screen, however far off the camera is
        for (const [sign, size] of [...planets.map((p) => [p.name, 0.05]), [name, 0.055]]) {
          const high = cam.position.distanceTo(sign.position) * size;
          sign.scale.set(high * 4, high, 1);
        }
        nebula.update(now, cam, 37, Math.max(0, t - 40.2) * 0.55, smooth(t, 40.2, 41));
      },
    };
  },
};
