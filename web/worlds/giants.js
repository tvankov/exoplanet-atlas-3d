// The giant planets, to watch: Cassini's last dives at Saturn, the fall into Jupiter, the storms round Jupiter's pole, the tipped world
// Uranus and pale blue Neptune with its rain of diamonds.
import * as THREE from "three";
import { V, rand, noise, smooth, stars, sunDisc, airSky, materials, parts, mirror, crease, glow } from "./kit.js";
import { tag } from "./extras.js";
import { giant, rings, swarm, light, lump, SATURN_RINGS } from "./space.js";

const SATURN = ["#8a8474", "#b0a488", "#d8c498", "#c0a070", "#ecdcb4", "#cfae7c", "#e8d4a8", "#b89868", "#d4c098", "#8c8470"];

// Cassini: the big dish, the long body in gold foil, the boom of the magnetometer
function cassiniProbe() {
  const g = new THREE.Group(), m = materials(), p = parts(g);
  p.add(new THREE.SphereGeometry(1.5, 48, 16, 0, 6.3, 0, 0.75), m.white, [0, 2.1, 0], [Math.PI, 0, 0]);
  p.cyl(0.62, 0.62, 2.2, m.foil, [0, 0, 0], [0, 0, 0], 12);
  p.cyl(0.66, 0.5, 0.5, m.gold, [0, -1.3, 0], [0, 0, 0], 12);
  p.cyl(0.18, 0.34, 0.5, m.dark, [-0.25, -1.8, 0]);
  p.cyl(0.18, 0.34, 0.5, m.dark, [0.25, -1.8, 0]);
  p.rod([0.6, 0, 0], [5.4, 0.3, 0], 0.035, m.metal);
  p.box(0.2, 0.2, 0.2, m.gold, [5.4, 0.3, 0]);
  for (const a of [2.3, 4, 5.5]) p.rod([Math.cos(a) * 0.6, -0.4, Math.sin(a) * 0.6], [Math.cos(a) * 3.4, -1.4, Math.sin(a) * 3.4], 0.016, m.metal);
  p.box(0.55, 0.8, 0.55, m.dark, [-0.8, 0.3, 0.2]);
  // the rim and the feed of the dish, the bands of the body, the three nuclear batteries, the thrusters, the gold disc of Huygens
  p.add(new THREE.TorusGeometry(1.02, 0.05, 10, 64), m.metal, [0, 1.0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094;
    p.rod([Math.cos(a) * 0.95, 1.0, Math.sin(a) * 0.95], [0, 1.95, 0], 0.025, m.metal);
    p.cyl(0.17, 0.17, 0.9, m.dark, [Math.cos(a + 0.5) * 0.95, -1.05, Math.sin(a + 0.5) * 0.95], [0.5 * Math.sin(a + 0.5), 0, -0.5 * Math.cos(a + 0.5)], 16);
    for (let k = -3; k <= 3; k++) p.add(new THREE.TorusGeometry(0.19, 0.015, 6, 20), m.metal, [Math.cos(a + 0.5) * 0.95, -1.05 + k * 0.11, Math.sin(a + 0.5) * 0.95], [Math.PI / 2, 0, 0]);
  }
  p.cyl(0.12, 0.12, 0.22, m.white, [0, 1.98, 0]);
  for (const y of [-0.9, -0.2, 0.5, 1.0]) p.add(new THREE.TorusGeometry(0.64, 0.04, 8, 48), m.gold, [0, y, 0], [Math.PI / 2, 0, 0]);
  p.cyl(0.78, 0.6, 0.22, m.gold, [0.62, 0.25, 0.55], [1.2, 0, -0.85], 40);
  for (const a of [0.4, 1.97, 3.54, 5.11]) p.rod([Math.cos(a) * 0.5, -1.4, Math.sin(a) * 0.5], [Math.cos(a) * 1.15, -1.7, Math.sin(a) * 1.15], 0.04, m.metal);
  // (a little of its own glow, so that the side away from the Sun can still be made out)
  for (const material of Object.values(m)) material.emissive?.setHex(0x2a2218);
  return g;
}

// the Sun as a body: a boiling, grained face with spots, darker at the edge, and a thin halo
function grainedSun(radius) {
  const c = document.createElement("canvas");
  c.width = 1024, c.height = 512;
  const d = c.getContext("2d"), random = rand(881);
  d.fillStyle = "#ffb438";
  d.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 9000; i++) {
    d.fillStyle = ["rgba(255,236,170,0.5)", "rgba(255,150,30,0.4)", "rgba(214,86,6,0.3)"][i % 3];
    d.beginPath(), d.arc(random() * 1024, random() * 512, 2 + random() * 6, 0, 6.3), d.fill();
  }
  for (let i = 0; i < 16; i++) {
    const x = random() * 1024, y = 150 + random() * 210, r = 5 + random() ** 2 * 18;
    d.fillStyle = "rgba(160,60,4,0.75)", d.beginPath(), d.arc(x, y, r, 0, 6.3), d.fill();
    d.fillStyle = "rgba(52,14,0,0.95)", d.beginPath(), d.arc(x, y, r * 0.5, 0, 6.3), d.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const body = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 48), new THREE.MeshBasicMaterial({ map, fog: false }));
  body.material.onBeforeCompile = (shader) => {
    shader.vertexShader = "varying float vFace;\n" + shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n vFace = abs(dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz)));");
    shader.fragmentShader = "varying float vFace;\n" + shader.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.rgb *= mix(vec3(0.55, 0.28, 0.1), vec3(1.12), pow(clamp(vFace, 0.0, 1.0), 0.55));");
  };
  body.add(light(radius * 5, "rgba(255,190,90,0)", "rgba(255,150,60,0)", "rgba(255,185,90,0.42)"));
  return body;
}

// what Cassini found on its 22 dives, shown where it was found: the icy boulders of the rings, the rain that falls from them,
function findings(scene, R, phone, lang) {
  const de = lang === "de", random = rand(343);
  const lumpy = new THREE.IcosahedronGeometry(1, 3), p = lumpy.attributes.position, v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(0.65 + noise(v.x * 2.2 + v.z, v.y * 2.2) * 0.7);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  crease(lumpy, 0.7);
  const boulders = new THREE.InstancedMesh(lumpy, new THREE.MeshStandardMaterial({ color: 0xe6ddcc, roughness: 0.55, emissive: 0x24201a }), phone ? 1300 : 3200), o = new THREE.Object3D();
  for (let i = 0; i < boulders.count; i++) {
    const r = R * (1.232 + random() ** 1.6 * 0.12), a = -0.9 + random() * 2.3;
    o.position.set(Math.cos(a) * r, (random() - 0.5) * 1.6, Math.sin(a) * r);
    o.scale.setScalar(0.07 + random() ** 5 * 1.1);
    o.rotation.set(random() * 6, random() * 6, random() * 6);
    o.updateMatrix();
    boulders.setMatrixAt(i, o.matrix);
  }
  scene.add(boulders);
  // ring rain: fine ice falling along arches from the inner edge down onto the planet, north and south
  const n = phone ? 900 : 2200, rain = swarm(scene, n, 0.22, 0xbfe4ff, { glowing: true, opacity: 0.7 });
  const drops = Array.from({ length: n }, (_, i) => [-0.7 + Math.floor(random() * 9) * 0.22 + (random() - 0.5) * 0.04, i % 2 ? 1 : -1, random(), random() - 0.5]);
  const rainName = tag(scene, de ? "Ringregen: Eis fällt auf Saturn" : "Ring rain: ice falls onto Saturn", V(0, 0, 0), 2);
  rainName.material.depthTest = false;
  rainName.renderOrder = 10;
  return (t, now, cam) => {
    const raining = t > 20 && t < 30;
    rain.points.visible = rainName.visible = raining;
    if (raining) {
      drops.forEach(([a, up, s, wide], i) => {
        const k = (s + now * 0.14) % 1, lat = up * k * 0.62, r = R * (1.23 - 0.22 * k);
        rain.set(i, Math.cos(a) * r * Math.cos(lat) + wide, R * Math.sin(lat) * (1 + 0.1 * Math.sin(Math.PI * k)) + wide, Math.sin(a) * r * Math.cos(lat) + wide);
      });
      rain.done();
      rainName.position.set(Math.cos(0.25) * R * 1.12, R * 0.17, Math.sin(0.25) * R * 1.12);
    }
  };
}

// The lines of a story follow one another after a short breath, at the pace of the voice. What happens in the picture was laid out
// on a slower clock: this turns the one into the other, [clock, picture] by [clock, picture] (the last stretch runs on as it is).
const retime = (now, knots) => {
  let i = 1;
  while (i < knots.length - 1 && now > knots[i][0]) i++;
  const [a, b] = knots[i - 1], [c, d] = knots[i];
  return b + ((now - a) * (d - b)) / (c - a);
};

export const cassini = {
  id: "cassini", watch: true, period: 56,
  text: {
    de: { title: "Cassini: der letzte Sturz", story: [[0, "Das große Finale", "2017 hatte die Sonde Cassini kaum noch Treibstoff. Ihr letzter Weg führt dicht an den Ringen vorbei."], [11, "Durch die Lücke", "22-mal taucht sie zwischen Saturn und seine Ringe, wo noch nie jemand war."], [20, "Was sie fand: die Ringe", "Sie wiegen weniger als ein halber Mimas und sind vielleicht jung. Aus ihnen regnet Eis auf den Planeten."], [30, "Was sie fand: das Innere", "Die Winde reichen rund 9.000 km tief, und das Magnetfeld steht fast genau auf der Drehachse."], [40, "Hinein in den Riesen", "Am 15. September 2017 stürzt sie mit Absicht in die Wolken, damit sie keinen Mond verschmutzt."], [44, "Stille", "Bis zuletzt funkt sie Messwerte. Dann verglüht sie und wird ein Teil des Saturn."]] },
    en: { title: "Cassini: the last plunge", story: [[0, "The grand finale", "In 2017 the probe Cassini had almost no fuel left. Its last path leads close past the rings."], [11, "Through the gap", "22 times it dives between Saturn and its rings, where no one had been."], [20, "What it found: the rings", "They weigh less than half of Mimas and may be young. Ice rains from them onto the planet."], [30, "What it found: inside", "The winds reach about 9,000 km deep, and the magnetic field stands almost exactly on the spin axis."], [40, "Into the giant", "On 15 September 2017 it plunges into the clouds on purpose, so as not to foul a moon."], [44, "Silence", "To the end it radios its readings. Then it burns up and becomes part of Saturn."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, lang } = ctx;
    const sun = V(0.75, 0.32, 0.58).normalize(), R = 100;
    scene.add(stars(phone ? 3000 : 5000), new THREE.HemisphereLight(0x8090b0, 0x403020, 0.45));
    const key = new THREE.DirectionalLight(0xfff0d8, 1.8);
    key.position.copy(sun).multiplyScalar(100);
    scene.add(key);
    const belts = ["#6e7486", "#8f8c80", "#b4a078", "#d9c292", "#a8885c", "#e6d0a0", "#c49a66", "#f0e0b8", "#d4ac74", "#f4e6c4", "#e2c890", "#f6e8c8", "#cfa468", "#ecd6a6", "#b08a58", "#e8cf9c", "#c8a470", "#dcc596", "#a48a64", "#c0ac86", "#8c8474", "#767a80"];
    const saturn = giant(R, { colours: belts, turb: 0.07, flow: 0.012, sun: sun.clone().multiplyScalar(1), shade: 0.78, ring: [1.22, 2.27], rim: 0xa89060 });
    const hoop = rings(R * 1.22, R * 2.27, SATURN_RINGS);
    scene.add(saturn, hoop);
    // the ice lumps of the rings, seen from close by
    const random = rand(341), n = phone ? 3000 : 7000;
    const ice = swarm(scene, n, 0.42, 0xe8ddc4, { opacity: 0.9 });
    for (let i = 0; i < n; i++) {
      const r = R * (1.26 + random() * 0.3), a = random() * 6.2832;
      ice.set(i, Math.cos(a) * r, (random() - 0.5) * 1.2, Math.sin(a) * r);
    }
    ice.done();
    const probe = cassiniProbe();
    probe.scale.setScalar(1.05);
    const puffs = [-1.15, 1.15].map((x) => {
      const jet_ = glow(1, [[0, "rgba(220,235,255,0.9)"], [1, "rgba(150,190,255,0)"]]);
      jet_.position.set(x, -1.95, 0);
      probe.add(jet_);
      return jet_;
    });
    scene.add(probe);
    const found = findings(scene, R, phone, lang);
    const plasma = light(16, "rgba(255,255,255,1)", "rgba(255,90,20,0)", "rgba(255,170,70,0.7)");
    scene.add(plasma);
    const embers = swarm(scene, phone ? 220 : 500, 0.55, 0xffa040, { glowing: true, opacity: 0.95 });
    const seeds = Array.from({ length: embers.at.length / 3 }, () => [random(), random() - 0.5, random() - 0.5]);
    const name = tag(scene, "Cassini", V(0, 0, 0), 0.7), lost = tag(scene, lang === "de" ? "Signal verloren" : "Signal lost", V(0, 0, 0), 0.55);
    // nothing may cover it: Saturn is all round the camera at the end
    lost.material.depthTest = false;
    lost.renderOrder = 20;
    mirror(renderer, scene, 0x05070d, 0x806840, sun);
    const puff = glow(1, [[0, "rgba(255,238,205,0.75)"], [0.55, "rgba(226,196,150,0.35)"], [1, "rgba(200,170,130,0)"]]).material.map;
    const clouds = Array.from({ length: phone ? 26 : 48 }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, depthWrite: false }));
      scene.add(s);
      return { s, lag: random(), x: random() - 0.5, y: random() - 0.5, size: 4 + random() * 12 };
    });
    // the fire of the fall: ragged tongues of glowing gas, white at the head, orange and then dark smoke behind
    const tongue = (kind) => {
      const size = 192, c = document.createElement("canvas");
      c.width = c.height = size;
      const g = c.getContext("2d"), image = g.createImageData(size, size);
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const u = x / size - 0.5, v = y / size - 0.5;
          let f = 0, a = 0.5, p = u * 6 + kind * 17, q = v * 6 + kind * 5;
          for (let k = 0; k < 5; k++) f += a * noise(p, q), [p, q] = [p * 1.7 - q * 1.1 + 2, p * 1.1 + q * 1.7 + 5], (a *= 0.55);
          const d = Math.hypot(u, v) * 2 + (f - 0.5) * 1.4;
          image.data.set([255, 255, 255, Math.max(0, Math.min(1, (1 - d) * Math.max(0, f - 0.32) * 5)) * 255], (y * size + x) * 4);
        }
      g.putImageData(image, 0, 0);
      return new THREE.CanvasTexture(c);
    };
    const tongues = [1, 2, 3, 4].map(tongue);
    const flames = Array.from({ length: phone ? 46 : 90 }, (_, i) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tongues[i % 4], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      scene.add(s);
      return { s, lag: random(), x: random() - 0.5, y: random() - 0.5, z: random() - 0.5, spin: (random() - 0.5) * 6 };
    });
    const hot_ = new THREE.Color(1.15, 0.9, 0.6), warm = new THREE.Color(1.1, 0.34, 0.04), dim = new THREE.Color(0.35, 0.08, 0.03);
    const skin_ = materials();
    const wreck = Array.from({ length: 16 }, (_, i) => {
      const bit = new THREE.Mesh(i % 3 === 0 ? new THREE.BoxGeometry(0.5, 0.06, 0.4) : i % 3 === 1 ? new THREE.CylinderGeometry(0.05, 0.05, 1.1, 8) : new THREE.TetrahedronGeometry(0.28), [skin_.gold, skin_.white, skin_.metal][i % 3]);
      scene.add(bit);
      bit.material = bit.material.clone();
      bit.material.emissive = new THREE.Color(0xff5a10);
      const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: tongues[i % 4], color: 0xff8a30, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      scene.add(spark);
      return { bit, spark, way: V(random() - 0.5, random() - 0.3, random() - 0.5).normalize(), when: 43 + random() * 3.2, drag: 3 + random() * 9 };
    });
        const pos = V(0, 0, 0), ahead = V(0, 0, 0), side = V(0, 0, 0), eye = V(0, 0, 0);
    // the dive: down between the rings and the cloud tops, then into the clouds
    const path = (t, out) => {
      const a = 0.9 - t * 0.022;
      const r = R * (1.55 - smooth(t, 0, 16) * 0.41 - smooth(t, 30, 46) * 0.14);
      const y = R * (0.5 * (1 - smooth(t, 6, 24)) - 0.02 * smooth(t, 30, 44));
      return out.set(Math.cos(a) * r, y, Math.sin(a) * r);
    };
    return {
      bloom: [0.4, 0.45, 0.92],
      watch(now, cam) {
        const t = now % 56;
        saturn.material.uniforms.uTime.value = now;
        hoop.rotation.y = now * 0.02;
        ice.points.rotation.y = now * 0.035;
        path(t, pos);
        path(t + 0.4, ahead).sub(pos).normalize();
        side.copy(pos).normalize();
        const burn = smooth(t, 40, 46), gone = smooth(t, 46, 48);
        probe.position.copy(pos);
        probe.lookAt(pos.clone().add(ahead));
        probe.rotateX(Math.PI / 2 + burn * Math.sin(now * 9) * 0.3);
        probe.rotateY(now * 0.22 + burn * burn * Math.sin(now * 4) * 1.2);
        puffs.forEach((j, i) => {
          const beat = (now * 0.55 + i * 0.5) % 1;
          j.visible = burn <= 0 && beat < 0.14;
          j.scale.setScalar(0.25 + beat * 5);
        });
        probe.visible = gone < 0.5;
        plasma.position.copy(pos);
        plasma.scale.setScalar(1.2 + burn * 3.6 * (1 - gone * 0.7));
        plasma.visible = t > 39 && t < 51;
        plasma.material.opacity = 1 - smooth(t, 47, 51);
        seeds.forEach(([s, x, y], i) => {
          const k = (s + now * 0.9) % 1, wide = k * 4;
          if (burn <= 0 || t > 50) return embers.set(i, 0, -900, 0);
          embers.set(i, pos.x - ahead.x * k * 26 * burn + x * wide, pos.y + y * wide, pos.z - ahead.z * k * 26 * burn + x * y * wide);
        });
        embers.done();
        // cloud tops sweep up to meet it, thicker and thicker
        const haze = smooth(t, 36, 43) * (1 - smooth(t, 50, 54));
        clouds.forEach((c) => {
          const k = (c.lag + now * 0.45) % 1, along = 55 - k * 90;
          c.s.visible = haze > 0.01;
          c.s.position.copy(pos).addScaledVector(ahead, along).addScaledVector(side, c.y * 16 - 7).add(V(c.x * 34, c.y * 6, 0));
          c.s.scale.setScalar(c.size * (0.5 + haze * 0.7));
          c.s.material.opacity = haze * 0.28 * Math.sin(Math.PI * k);
        });
        const fiery = burn * (1 - smooth(t, 47, 49.5));
        flames.forEach((f, i) => {
          const k = (f.lag + now * 1.3) % 1, spread = 0.3 + k * k * 4.5;
          f.s.visible = fiery > 0.01;
          f.s.position.copy(pos).addScaledVector(ahead, 1.2 - k * 24 * fiery).add(V(f.x * spread, f.y * spread, f.z * spread));
          f.s.scale.setScalar((0.8 + k * 4) * (0.5 + fiery * 0.5));
          f.s.material.rotation = f.spin * (now * 0.4 + k);
          f.s.material.color.copy(k < 0.25 ? hot_ : warm).lerp(k < 0.25 ? warm : dim, k < 0.25 ? k * 4 : (k - 0.25) / 0.75);
          f.s.material.opacity = fiery * (1 - smooth(k, 0.45, 1)) * 0.34;
        });
        wreck.forEach((w) => {
          const since = t - w.when;
          w.bit.visible = w.spark.visible = since > 0 && since < 4.5;
          if (!w.bit.visible) return;
          w.bit.position.copy(pos).addScaledVector(ahead, -since * since * w.drag * 0.5).addScaledVector(w.way, since * 2.6);
          w.bit.rotation.set(since * w.drag, since * 4, since * 2);
          w.bit.scale.setScalar(1 - smooth(since, 2.8, 4.5));
          w.bit.material.emissiveIntensity = 0.5 + 0.9 * Math.abs(Math.sin(now * 11 + w.drag));
          w.spark.position.copy(w.bit.position).addScaledVector(ahead, -0.5);
          w.spark.scale.setScalar((1.6 + since * 0.5) * (1 - smooth(since, 2.8, 4.5)));
          w.spark.material.rotation = now * 3 + w.drag;
        });
        name.position.copy(pos).y += 3;
        name.visible = t < 11;
        eye.copy(pos).addScaledVector(ahead, -9.5).addScaledVector(side, 4.8).add(V(0, 2.6 - smooth(t, 30, 44) * 1.2, 0));
        cam.position.copy(eye);
        cam.lookAt(pos.clone().addScaledVector(ahead, 8).addScaledVector(side, -3.5));
        found(t, now, cam);
        lost.visible = t > 48.5;
        lost.position.copy(cam.position).add(V(0, -0.05, -1).applyQuaternion(cam.quaternion).multiplyScalar(5));
      },
    };
  },
};

// a canvas picture for a surface
function painted(n, draw, colour = false) {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  draw(c.getContext("2d"), rand(357), n);
  const map = new THREE.CanvasTexture(c);
  if (colour) map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
const charMap = () => painted(512, (g, random, n) => {
  g.fillStyle = "#4a3a2e";
  g.fillRect(0, 0, n, n);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = ["rgba(12,8,6,0.55)", "rgba(120,88,60,0.35)", "rgba(30,20,16,0.5)", "rgba(180,120,70,0.18)"][i % 4];
    g.beginPath(), g.ellipse(random() * n, random() * n, 1 + random() * 7, 1 + random() * 16, 0, 0, 6.3), g.fill();
  }
}, true);
const foilMap = () => painted(512, (g, random, n) => {
  g.fillStyle = "#808080";
  g.fillRect(0, 0, n, n);
  for (let i = 0; i < 700; i++) {
    const x = random() * n, y = random() * n, shade = Math.round(60 + random() * 150);
    g.fillStyle = `rgba(${shade},${shade},${shade},0.55)`;
    g.beginPath(), g.moveTo(x, y);
    for (let k = 0; k < 3; k++) g.lineTo(x + (random() - 0.5) * 90, y + (random() - 0.5) * 90);
    g.fill();
  }
});
const seamMap = () => painted(512, (g, random, n) => {
  g.fillStyle = "#f4f2ee";
  g.fillRect(0, 0, n, n);
  g.strokeStyle = "rgba(90,90,100,0.55)";
  g.lineWidth = 2;
  for (let k = 0; k <= 8; k++) g.strokeRect((k * n) / 8, 0, n / 8, n), g.strokeRect(0, (k * n) / 4, n, n / 4);
  for (let i = 0; i < 1500; i++) g.fillStyle = `rgba(90,70,50,${random() * 0.14})`, g.fillRect(random() * n, random() * n, 2 + random() * 5, 2 + random() * 5);
}, true);

// the Galileo orbiter high over Jupiter, with its great mesh dish that only partly opened
function orbiterView(scene, phone, lang) {
  const group = new THREE.Group(), ship = new THREE.Group(), m = materials(), p = parts(ship);
  // its own daylight: the Sun stands over our shoulder, a soft blue comes back from the clouds below
  const sun = V(-0.55, 0.5, 0.67).normalize(), day = new THREE.DirectionalLight(0xfff4e4, 3.2), back = new THREE.DirectionalLight(0x8aa8e0, 1.2);
  day.position.copy(sun).multiplyScalar(60);
  back.position.set(40, -30, -20);
  group.add(day, back);
  group.add(stars(phone ? 2500 : 4500));
  const world = giant(120, { colours: ["#8c6a50", "#c8b090", "#8c5c3c", "#d8c8ac", "#a06c48", "#dcd0b8", "#8c5838", "#c4b094"], turb: 0.05, flow: 0.006, sun, rim: 0x4870a0 });
  world.position.set(70, -150, -250);
  const crumple = foilMap();
  m.foil = new THREE.MeshStandardMaterial({ color: 0xd8a84c, roughness: 0.3, metalness: 1, bumpMap: crumple, bumpScale: 6 });
  m.dark = new THREE.MeshStandardMaterial({ color: 0x33343a, roughness: 0.36, metalness: 0.75, bumpMap: crumple, bumpScale: 5 });
  // louvres that let heat out, thruster clusters on two short arms, the camera platform
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * 6.2832 + 0.39;
    for (let j = 0; j < 5; j++) p.box(0.5, 0.05, 0.04, m.metal, [Math.cos(a) * 0.86, -0.3 + j * 0.13, Math.sin(a) * 0.86], [0, 1.5708 - a, 0]);
  }
  for (const side of [-1, 1]) {
    p.rod([side * 0.8, 0.3, 0], [side * 1.9, 0.3, 0], 0.05, m.metal);
    p.box(0.3, 0.3, 0.3, m.foil, [side * 1.95, 0.3, 0]);
    for (const [dx, dy, dz] of [[0.25, 0, 0], [0, 0.25, 0], [0, -0.25, 0], [0, 0, 0.25]]) p.cyl(0.03, 0.09, 0.16, m.metal, [side * (1.95 + dx), 0.3 + dy, dz], [dz * 6.2832, 0, -side * dx * 6.2832], 12);
  }
  p.box(0.8, 0.45, 0.6, m.dark, [0.2, -1.55, 0.9]);
  for (const x of [-0.05, 0.35]) p.cyl(0.14, 0.14, 0.5, m.metal, [x, -1.55, 1.4], [1.5708, 0, 0], 20), p.cyl(0.1, 0.1, 0.02, m.dark, [x, -1.55, 1.66], [1.5708, 0, 0], 20);
  p.cyl(0.9, 0.9, 1.3, m.foil, [0, 0, 0], [0, 0, 0], 8);
  p.cyl(0.7, 0.9, 0.5, m.gold, [0, -0.9, 0], [0, 0, 0], 8);
  p.cyl(0.55, 0.75, 0.7, m.foil, [0, -1.5, 0], [0, 0, 0], 32);
  // the dish: ribs like an umbrella's, the mesh between them, three of the ribs stuck
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * 6.2832, stuck = i < 3, reach = stuck ? 0.9 : 2.6, rise = stuck ? 2.2 : 0.75;
    p.rod([0, 1.0, 0], [Math.cos(a) * reach, 1.0 + rise, Math.sin(a) * reach], 0.022, m.gold);
    if (i >= 3 && i < 17) {
      const b = ((i + 1) / 18) * 6.2832, mesh = new THREE.BufferGeometry().setFromPoints([V(0, 1, 0), V(Math.cos(a) * 2.6, 1.75, Math.sin(a) * 2.6), V(Math.cos(b) * 2.6, 1.75, Math.sin(b) * 2.6)]);
      mesh.computeVertexNormals();
      ship.add(new THREE.Mesh(mesh, new THREE.MeshStandardMaterial({ color: 0xd8b868, metalness: 0.8, roughness: 0.4, transparent: true, opacity: 0.55, side: THREE.DoubleSide })));
    }
  }
  p.rod([0, 1.0, 0], [0, 2.6, 0], 0.06, m.metal);
  p.rod([0.8, 0, 0], [7.5, 0.2, 0], 0.045, m.metal);
  for (const x of [5, 7.5]) p.box(0.3, 0.3, 0.3, m.dark, [x, 0.2, 0]);
  for (const a of [2.3, 4]) {
    const end = [Math.cos(a) * 3.2, -0.5, Math.sin(a) * 3.2];
    p.rod([Math.cos(a) * 0.8, -0.2, Math.sin(a) * 0.8], end, 0.05, m.metal);
    p.cyl(0.22, 0.22, 1.1, m.dark, end, [1.2, -a, 0], 16);
    for (let k = 0; k < 6; k++) p.add(new THREE.TorusGeometry(0.28, 0.02, 6, 20), m.metal, end, [1.2 + k * 0.52, -a, 0]);
  }
  for (const material of Object.values(m)) material.emissive?.setHex(0x2a2218);
  ship.position.set(0, 0, 0);
  group.add(world, ship);
  group.visible = false;
  scene.add(group);
  const name = tag(group, lang === "de" ? "Galileo: um Jupiter bis 2003" : "Galileo: round Jupiter until 2003", V(0, 4.2, 0), 0.8);
  return {
    group,
    move(since, now, cam) {
      ship.rotation.y = now * 0.25;
      ship.rotation.z = 0.25;
      world.material.uniforms.uTime.value = now;
      const a = 0.4 + since * 0.05, far = (cam.aspect < 1 ? 15.5 : 11) - Math.min(since, 17) * 0.2;
      cam.position.set(Math.sin(a) * far, 4.5, Math.cos(a) * far);
      cam.lookAt(0, -0.6, 0);
    },
  };
}

export const galileo = {
  id: "galileo", watch: true, runsOn: true, period: 60, exposure: 1.05,
  text: {
    de: { title: "Sturz in den Jupiter", story: [[0, "7. Dezember 1995", "Galileos kleine Kapsel soll messen, woraus der Riese besteht. Mit 170.000 km/h trifft sie auf."], [15.5, "Am Fallschirm", "Vorbei an Wolken aus Ammoniak. Einen festen Boden gibt es nicht."], [24.5, "Es wird dunkel", "Stürme mit über 600 km/h, Blitze tief unten. Druck und Hitze steigen."], [35.5, "Das letzte Signal", "Nach 58 Minuten, bei 23-fachem Luftdruck und 150 °C, verstummt sie."], [48, "Hoch darüber: Galileo", "Die Muttersonde fing die Messwerte auf und funkte sie zur Erde. Ihre große Antenne ging nie ganz auf."]] },
    en: { title: "Falling into Jupiter", story: [[0, "7 December 1995", "Galileo’s small capsule is to measure what the giant is made of. It hits at 170,000 km/h."], [15.5, "On the parachute", "Past clouds of ammonia. There is no solid ground."], [24.5, "It grows dark", "Winds of over 600 km/h, lightning far below. Pressure and heat rise."], [35.5, "The last signal", "After 58 minutes, at 23 times our air pressure and 150 °C, it falls silent."], [48, "High above: Galileo", "The mother ship caught the readings and sent them to Earth. Its big antenna never fully opened."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, lang } = ctx;
    const sun = V(0.4, 0.45, -0.8).normalize();
    const sky = airSky({ low: 0xd8b890, mid: 0x6888c0, top: 0x0c1434, halo: 0xffe8c0, sun, tight: 24, disc: 0.0016, clouds: 0.7 });
    scene.add(sky);
    scene.fog = new THREE.FogExp2(0xc8a888, 0.0035);
    const fill = new THREE.HemisphereLight(0xe0e8ff, 0x806048, 1.1);
    scene.add(fill);
    const key = new THREE.DirectionalLight(0xfff0dc, 2.2);
    key.position.copy(sun).multiplyScalar(100);
    scene.add(key);
    const storm = new THREE.PointLight(0xbfd0ff, 0, 0, 0);
    scene.add(storm);
    const random = rand(351);
    // forks of lightning between the clouds
    const forks = Array.from({ length: 4 }, () => {
      const points = [V(0, 0, 0)];
      for (let i = 1; i < 16; i++) points.push(V(points[i - 1].x + (random() - 0.5) * 11, -i * 6, (random() - 0.5) * 5));
      const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.02), white = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3.4, 4.5), fog: false });
      const fork = new THREE.Mesh(new THREE.TubeGeometry(curve, 90, 0.28, 5), white);
      for (const at of [4, 8, 11]) {
        const from = points[at], side = [from, from.clone().add(V((random() - 0.5) * 22, -8, 0)), from.clone().add(V((random() - 0.5) * 34, -19, 0))];
        fork.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(side, false, "catmullrom", 0.02), 24, 0.14, 4), white));
      }
      fork.visible = false;
      scene.add(fork);
      return fork;
    });
    // towers and sheets of cloud that rush up past us
    const puff = (seed, tone) => {
      const c = document.createElement("canvas");
      c.width = c.height = 256;
      const g = c.getContext("2d"), image = g.createImageData(256, 256);
      for (let y = 0; y < 256; y++)
        for (let x = 0; x < 256; x++) {
          const u = x / 256, v = y / 256;
          const f = noise(u * 5 + seed, v * 6) * 0.5 + noise(u * 12, v * 13 + seed) * 0.28 + noise(u * 29 + seed, v * 31) * 0.15 + noise(u * 63, v * 67) * 0.07;
          const d = Math.hypot((u - 0.5) * 2, (v - 0.5) * 2);
          const alpha = smooth(f * 1.5 - d * 0.9, 0.02, 0.5) * (1 - smooth(d, 0.75, 1));
          const lit = smooth(f + (0.5 - v) * 0.8, 0.3, 0.85);
          image.data.set([tone[0] * (0.55 + 0.45 * lit), tone[1] * (0.55 + 0.45 * lit), tone[2] * (0.55 + 0.45 * lit), alpha * 240], (y * 256 + x) * 4);
        }
      g.putImageData(image, 0, 0);
      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      return new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false });
    };
    const kinds = [puff(2, [255, 248, 240]), puff(9, [236, 196, 140]), puff(17, [190, 130, 90]), puff(23, [255, 232, 204])];
    const clouds = Array.from({ length: phone ? 130 : 240 }, (_, i) => {
      const s = new THREE.Sprite(kinds[i % 4]);
      const a = random() * 6.2832, d = 26 + random() ** 0.7 * 320;
      s.position.set(Math.cos(a) * d, random() * 500 - 250, Math.sin(a) * d);
      s.scale.set(50 + random() * 130, 22 + random() * 55, 1);
      scene.add(s);
      return s;
    });
    // the probe: a blunt cone with its heat shield below, then the round capsule under a striped parachute
    const probe = new THREE.Group(), m = materials(), p = parts(probe);
    // materials with a surface of their own: charred heat shield, crinkled gold foil, painted panels with seams
    const [charred, creases, seams] = [charMap(), foilMap(), seamMap()];
    const shield = new THREE.MeshStandardMaterial({ map: charred, bumpMap: charred, bumpScale: 2.5, roughness: 0.82, metalness: 0.15 });
    m.foil = new THREE.MeshStandardMaterial({ color: 0xe8b860, roughness: 0.32, metalness: 0.95, bumpMap: creases, bumpScale: 3, emissive: 0x241804 });
    m.white = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.45, metalness: 0.2, map: seams });
    p.cyl(1.25, 0.15, 0.7, shield, [0, -0.45, 0], [0, 0, 0], 48);
    p.cyl(0.62, 1.25, 0.6, m.foil, [0, 0.2, 0], [0, 0, 0], 48);
    p.cyl(0.4, 0.62, 0.45, m.white, [0, 0.72, 0], [0, 0, 0], 32);
    for (let i = 0; i < 4; i++) p.box(0.16, 0.22, 0.16, m.dark, [Math.cos(i * 1.571) * 0.66, 0.55, Math.sin(i * 1.571) * 0.66]);
    p.rod([0.3, 0.9, 0], [0.55, 1.5, 0], 0.02, m.metal);
    p.add(new THREE.TorusGeometry(1.25, 0.05, 12, 72), m.metal, [0, -0.1, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 24; i++) p.add(new THREE.SphereGeometry(0.035, 8, 6), m.metal, [Math.cos(i * 0.2618) * 0.93, 0.22, Math.sin(i * 0.2618) * 0.93]);
    scene.add(probe);
    const chute = new THREE.Group();
    // a ribbon parachute: woven bands with slots between them, stitched tapes down every seam, each gore bellied out on its own
    const weave = (base, seed) => painted(512, (g, random, n) => {
      g.fillStyle = base;
      g.fillRect(0, 0, n, n);
      for (let x = 0; x < n; x += 3) g.fillStyle = `rgba(0,0,0,${0.03 + random() * 0.07})`, g.fillRect(x, 0, 1, n);
      for (let y = 0; y < n; y += 3) g.fillStyle = `rgba(255,255,255,${0.02 + random() * 0.08})`, g.fillRect(0, y, n, 1);
      for (let i = 0; i < 90; i++) {
        g.strokeStyle = random() < 0.5 ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.14)";
        g.lineWidth = 2 + random() * 7;
        const x = random() * n, y = random() * n;
        g.beginPath(), g.moveTo(x, y), g.quadraticCurveTo(x + (random() - 0.5) * 90, y + 50, x + (random() - 0.5) * 60, y + 90 + random() * 90), g.stroke();
      }
      // tapes along the seams and a hem at the bottom, sewn with two rows of stitches
      g.fillStyle = "rgba(90,80,70,0.75)";
      for (const x of [0, n - 20]) g.fillRect(x, 0, 20, n);
      g.fillRect(0, n - 26, n, 26);
      g.fillStyle = "rgba(255,250,235,0.8)";
      for (let y = 0; y < n; y += 14) for (const x of [5, 13, n - 15, n - 7]) g.fillRect(x, y, 2, 8);
      // the slots between the ribbons
      for (let k = 1; k < 7; k++) g.clearRect(24, k * 68 - 6, n - 48, k < 3 ? 16 : 10);
    }, true);
    const cloth = [weave("#ece6da", 1), weave("#d2622a", 2)].map((map) => new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.92, emissive: 0x161310 }));
    for (let i = 0; i < 16; i++) {
      const gore = new THREE.SphereGeometry(3, 14, 40, (i / 16) * 6.2832, 6.2832 / 16, 0.12, 1.03), at = gore.attributes.position, uv = gore.attributes.uv, v = V(0, 0, 0);
      for (let k = 0; k < at.count; k++) {
        v.fromBufferAttribute(at, k);
        const across = (k % 15) / 14, down = Math.floor(k / 15) / 40;
        v.multiplyScalar(1 + Math.sin(Math.PI * across) * 0.075 * down + Math.sin(down * 37) * 0.008);
        at.setXYZ(k, v.x, v.y, v.z);
        uv.setXY(k, across, 1 - down);
      }
      gore.computeVertexNormals();
      const piece = new THREE.Mesh(gore, cloth[i % 2]);
      piece.position.y = 3.4;
      chute.add(piece);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.2832;
      parts(chute).rod([Math.cos(a) * 2.74, 4.62, Math.sin(a) * 2.74], [Math.cos(a) * 0.3, 0.9, Math.sin(a) * 0.3], 0.012, m.metal);
    }
    scene.add(chute);
    const fire = light(1, "rgba(255,255,230,1)", "rgba(255,80,20,0)", "rgba(255,170,60,0.8)");
    scene.add(fire);
    const streaks = swarm(scene, phone ? 250 : 500, 0.4, 0xffb060, { glowing: true, opacity: 0.95 });
    const seeds = Array.from({ length: streaks.at.length / 3 }, () => [random(), random() - 0.5, random() - 0.5]);
    const gauge = [0, 1, 2, 3].map((i) => tag(scene, [lang === "de" ? "1 bar, −108 °C" : "1 bar, −108 °C", "4 bar, −30 °C", "10 bar, 40 °C", "23 bar, 150 °C"][i], V(0, 0, 0), 0.62));
    const above = orbiterView(scene, phone, lang);
    mirror(renderer, scene, 0x8090c0, 0x906848, sun);
    const top = [0xd8b890, 0x6888c0, 0x0c1434].map((c) => new THREE.Color(c)), mid = [0xc08858, 0x805840, 0x241c30].map((c) => new THREE.Color(c)), deep = [0x2a140c, 0x180c0a, 0x060306].map((c) => new THREE.Color(c));
    let last = 0;
    return {
      bloom: [0.7, 0.6, 0.78],
      watch(now, cam) {
        const t = retime(now, [[0, 0], [15.5, 12], [24.5, 28], [35.5, 43], [45.5, 50], [48, 52], [60, 62]]), dt = Math.min(0.1, Math.max(0, now - last));
        last = now;
        const entry = 1 - smooth(t, 7, 10.6), down = smooth(t, 16, 30), dark = smooth(t, 30, 48), dead = smooth(t, 50, 52);
        const u = sky.material.uniforms;
        ["uLow", "uMid", "uTop"].forEach((key_, i) => u[key_].value.copy(top[i]).lerp(mid[i], down).lerp(deep[i], dark));
        u.uTime.value = now * 6;
        u.uDisc.value = down > 0.3 ? 0 : 0.0016;
        scene.fog.color.set(0xc8a888).lerp(new THREE.Color(0x6a3c24), down).lerp(new THREE.Color(0x0a0508), dark);
        fill.intensity = 1.1 - down * 0.45 - dark * 0.5;
        key.intensity = 2.2 * (1 - down * 0.7 - dark * 0.28);
        kinds.forEach((k) => k.color.setScalar(1 - down * 0.35 - dark * 0.55));
        for (const c of clouds) {
          c.position.y += dt * (entry > 0.5 ? 90 : 16);
          if (c.position.y > 250) c.position.y -= 500;
        }
        const sway = Math.sin(now * 0.9) * 0.12;
        probe.position.set(Math.sin(now * 0.45) * 0.6, Math.sin(now * 0.7) * 0.25, 0);
        probe.rotation.z = sway * (1 - entry);
        probe.visible = dead < 0.99;
        chute.position.copy(probe.position);
        chute.rotation.z = sway;
        chute.scale.setScalar(Math.max(0.01, smooth(t, 8.5, 10.5)));
        chute.visible = t > 8.5 && dead < 0.4;
        fire.position.copy(probe.position).y -= 1.2;
        fire.scale.setScalar(1 + entry * 14 * (0.9 + 0.1 * Math.sin(now * 30)));
        fire.visible = entry > 0.02;
        seeds.forEach(([s, x, z], i) => {
          const k = (s + now * 1.4) % 1;
          if (entry < 0.05) return streaks.set(i, 0, -900, 0);
          streaks.set(i, x * (2.6 + k * 4), -0.6 + k * 24 * entry, z * (2.6 + k * 4));
        });
        streaks.done();
        const bolt = down > 0.5 && Math.sin(now * 5.3) * Math.sin(now * 13.7) * Math.sin(now * 2.9) > 0.66;
        storm.intensity = bolt ? 2.6 : 0;
        storm.position.set(Math.sin(now * 3) * 80, -60, Math.cos(now * 2) * 80);
        const which = Math.floor(now * 1.7) % 4, away = now * 0.03 + 3.64 + (which - 1.5) * 0.28;
        forks.forEach((fork, i) => (fork.visible = bolt && i === which));
        forks[which].position.set(Math.sin(away) * 120, 55, Math.cos(away) * 120);
        gauge.forEach((g, i) => {
          const from = [14, 24, 34, 43][i];
          g.visible = t > from && t < from + (i === 3 ? 9 : 8);
          g.position.copy(probe.position).add(V(0, -2.6, 0));
        });
        const far = (cam.aspect < 1 ? 16 : 11) - smooth(t, 12, 24) * 1.5, around = 0.5 + now * 0.03;
        const shake = entry * 0.16 + (bolt ? 0.04 : 0); // the fall through the thin air rattles everything
        cam.position.set(Math.sin(around) * far + Math.sin(now * 43) * shake, 2.5 + entry * 2.5 + Math.sin(now * 57) * shake, Math.cos(around) * far);
        cam.lookAt(0, 1.2 + smooth(t, 11, 14) * 0.6, 0);
        renderer.toneMappingExposure = 1.05 * (1 - dead * 0.85);
        // then far up, to the mother ship that listened
        const high = t > 52;
        above.group.visible = high;
        sky.visible = !high;
        for (const c of clouds) c.visible = !high;
        if (high) {
          renderer.toneMappingExposure = 1.05 * (0.2 + 0.8 * smooth(t, 52, 52.8));
          scene.fog.color.set(0x000000);
          scene.fog.density = 0;
          forks.forEach((fork) => (fork.visible = false));
          storm.intensity = 0;
          probe.visible = chute.visible = fire.visible = false;
          gauge.forEach((g_) => (g_.visible = false));
          above.move(t - 52, now, cam);
        } else scene.fog.density = 0.0035;
      },
    };
  },
};

// Jupiter's polar lights (ovals of standing curtains round each pole) and lightning flickering among the cyclones
function aurora(scene, R, phone, lang) {
  const time = { value: 0 }, random = rand(347);
  const ovals = [1, -1].map((side) => {
    const curtain = new THREE.CylinderGeometry(1, 1, 1, phone ? 180 : 360, 1, true), p = curtain.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i)), top = p.getY(i) > 0;
      const lat = 0.32 + 0.045 * Math.sin(a * 3 + side) + 0.02 * Math.sin(a * 7) + 0.008 * Math.sin(a * 19);
      const r = R * (top ? 1.075 : 1.006);
      p.setXYZ(i, Math.sin(a) * Math.sin(lat) * r, side * Math.cos(lat) * r, Math.cos(a) * Math.sin(lat) * r);
    }
    const sheet = new THREE.Mesh(curtain, new THREE.ShaderMaterial({
      uniforms: { uTime: time }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float uTime; varying vec2 vUv;
        float h(float x) { return fract(sin(x * 127.1) * 43758.5453); }
        float n(float x) { float i = floor(x), f = fract(x); return mix(h(i), h(i + 1.0), f * f * (3.0 - 2.0 * f)); }
        void main() {
          float x = vUv.x * 240.0;
          float ray = 0.25 + n(x + uTime * 0.8) * n(x * 0.23 - uTime * 0.35) * 2.2 + 0.3 * n(x * 3.1 + uTime * 2.0);
          float fade = smoothstep(0.0, 0.1, vUv.y) * pow(clamp(1.0 - vUv.y, 0.0001, 1.0), 1.6);
          gl_FragColor = vec4(mix(vec3(0.3, 0.55, 1.0), vec3(0.75, 0.35, 1.0), vUv.y) * ray * fade * 0.85, 1.0);
        }`,
    }));
    sheet.frustumCulled = false;
    scene.add(sheet);
    return sheet;
  });
  const bolts = Array.from({ length: 10 }, (_, i) => {
    const flash = light(5, "rgba(235,245,255,1)", "rgba(120,160,255,0)");
    const a = random() * 6.2832, lat = 0.06 + random() * 0.2, side = i % 2 ? -1 : 1;
    flash.position.set(Math.sin(a) * Math.sin(lat), side * Math.cos(lat), Math.cos(a) * Math.sin(lat)).multiplyScalar(R * 1.008);
    scene.add(flash);
    return { flash, k: random() * 20, rate: 0.5 + random() * 0.6 };
  });
  const names = [1, -1].map((side) => tag(scene, lang === "de" ? "Polarlicht: größer als die Erde" : "Aurora: wider than the Earth", V(R * 0.34, side * R * 1.09, 0), 6));
  return (t, now) => {
    time.value = now;
    bolts.forEach((b) => {
      const beat = (now * b.rate + b.k) % 3.1;
      b.flash.visible = t > 16 && (beat < 0.09 || (beat > 0.17 && beat < 0.23));
    });
    names[0].visible = t > 17 && t < 27;
    names[1].visible = t > 45 && t < 53;
  };
}

export const juno = {
  id: "juno", watch: true, period: 56,
  text: {
    de: { title: "Jupiter: die Stürme am Pol", story: [[0, "Ein neuer Blick", "Von der Erde aus sieht man Jupiters Pole nicht. Erst die Sonde Juno flog 2016 darüber."], [14, "Neun Wirbel", "Um einen Sturm in der Mitte sitzen acht weitere, jeder etwa 4.000 km groß."], [30, "Sie bleiben", "Seit Juno hinsieht, ist keiner verschwunden oder dazugekommen. Warum, ist noch offen."], [43, "Am Südpol", "Dort sind es fünf um einen. Juno fliegt in weitem Bogen und kommt immer wieder ganz nah."]] },
    en: { title: "Jupiter: the storms at the pole", story: [[0, "A new view", "Jupiter's poles cannot be seen from the Earth. The probe Juno first flew over them in 2016."], [14, "Nine whirls", "Round one storm in the middle sit eight more, each about 4,000 km across."], [30, "They stay", "Since Juno has been watching, none has vanished or joined. Why is still open."], [43, "The south pole", "There it is five round one. Juno swings far out and comes back close again and again."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, lang } = ctx;
    const sun = V(0.55, 0.62, 0.55).normalize(), R = 100;
    scene.add(stars(phone ? 3000 : 5000), new THREE.HemisphereLight(0x8090b0, 0x302418, 0.4));
    const key = new THREE.DirectionalLight(0xfff0dc, 3);
    key.position.copy(sun).multiplyScalar(100);
    scene.add(key);
    const jupiter = giant(R, { colours: ["#2c3a58", "#465270", "#8a6a50", "#c8b090", "#8c5c3c", "#d8c8ac", "#a06c48", "#dcd0b8", "#8c5838", "#c4b094", "#6c645c", "#3c485c"], turb: 0.06, flow: 0.006, sun, poles: true, rim: 0x4870a0 });
    scene.add(jupiter);
    const lights = aurora(scene, R, phone, lang);
    // Juno: three very long solar wings round a small six-sided body, the dish on top, the magnetometer at the tip of one wing
    const probe = new THREE.Group(), m = materials(), p = parts(probe);
    p.cyl(1.15, 1.15, 1.3, m.foil, [0, 0, 0], [0, 0, 0], 6);
    p.cyl(1.2, 1.2, 0.08, m.metal, [0, 0.69, 0], [0, 0, 0], 6);
    p.box(0.8, 0.6, 0.8, m.gold, [0, -0.9, 0]);
    p.add(new THREE.SphereGeometry(1.7, 48, 14, 0, 6.3, 0, 0.62), m.white, [0, 2.55, 0], [Math.PI, 0, 0]);
    p.rod([0, 0.7, 0], [0, 1.75, 0], 0.05, m.metal);
    for (const a of [0.5, 2.6, 4.7]) {
      p.rod([Math.cos(a) * 1.1, 0.3, Math.sin(a) * 1.1], [Math.cos(a) * 1.75, 0.45, Math.sin(a) * 1.75], 0.035, m.metal);
      p.box(0.22, 0.22, 0.22, m.dark, [Math.cos(a) * 1.75, 0.45, Math.sin(a) * 1.75]);
      p.cyl(0.09, 0.17, 0.3, m.dark, [Math.cos(a) * 0.75, -0.8, Math.sin(a) * 0.75]);
    }
    for (let w = 0; w < 3; w++) {
      const wing = new THREE.Group(), q = parts(wing), panels = w === 0 ? 3 : 4;
      q.rod([1, 0, 0], [1.6, 0, 0], 0.09, m.metal);
      for (let k = 0; k < panels; k++) {
        const x = 2.45 + k * 1.76;
        q.box(1.68, 0.07, 1.75, m.panel, [x, 0, 0]);
        for (const z of [-0.875, -0.29, 0.29, 0.875]) q.box(1.7, 0.09, 0.025, m.metal, [x, 0, z]);
        for (const dx of [-0.84, -0.28, 0.28, 0.84]) q.box(0.02, 0.09, 1.75, m.metal, [x + dx, 0, 0]);
      }
      if (w === 0) {
        q.rod([7.6, 0, 0], [9.6, 0, 0], 0.05, m.metal);
        for (const x of [8.5, 9.6]) q.box(0.3, 0.3, 0.3, m.gold, [x, 0, 0]);
      }
      wing.rotation.y = (w / 3) * 6.2832;
      probe.add(wing);
    }
    probe.scale.setScalar(0.62);
    scene.add(probe);
    const name = tag(scene, "Juno", V(0, 0, 0), 1.6);
    mirror(renderer, scene, 0x05070d, 0x806850, sun);
    const eye = V(0, 0, 0), aim = V(0, 0, 0);
    // what Juno also found at the poles: lightning among the whirls, and rings of aurora round the north
    const random = rand(367);
    const flashes = Array.from({ length: phone ? 10 : 18 }, () => {
      const a = random() * 6.2832, d = 0.06 + random() * 0.42;
      const bolt = light(3 + random() * 4, "rgba(255,255,255,1)", "rgba(120,170,255,0)", "rgba(190,215,255,0.8)");
      bolt.position.set(Math.sin(d) * Math.cos(a), Math.cos(d), Math.sin(d) * Math.sin(a)).multiplyScalar(R * 1.008);
      bolt.visible = false;
      scene.add(bolt);
      return [bolt, random() * 40, 0.6 + random() * 1.6];
    });
    const veil = document.createElement("canvas");
    veil.width = 1024, veil.height = 64;
    const paint = veil.getContext("2d");
    for (let x = 0; x < 1024; x += 3) {
      const mid = 32 + Math.sin(x * 0.031) * 8 + Math.sin(x * 0.012) * 6, wide = 8 + random() * 16, fade = paint.createLinearGradient(0, mid - wide, 0, mid + wide);
      fade.addColorStop(0, "rgba(150,110,255,0)");
      fade.addColorStop(0.5, `rgba(90,235,255,${0.4 + random() * 0.6})`);
      fade.addColorStop(1, "rgba(150,110,255,0)");
      paint.fillStyle = fade;
      paint.fillRect(x, mid - wide, 4, wide * 2);
    }
    const veilMap = new THREE.CanvasTexture(veil);
    // a glowing band lying on the air, a little off the axis, as the magnetic pole is
    const curtains = [[0.4, 1], [0.455, 0.55]].map(([angle, strength]) => {
      const curtain = new THREE.Mesh(
        new THREE.SphereGeometry(R * 1.012, 160, 4, 0, 6.2832, angle, 0.055),
        new THREE.MeshBasicMaterial({ map: veilMap, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
      );
      const tilted = new THREE.Group();
      tilted.rotation.z = -0.07;
      tilted.add(curtain);
      curtain.userData.strength = strength;
      scene.add(tilted);
      return curtain;
    });
    const word = ctx.lang === "de";
    const signs = [
      tag(scene, word ? "Polarlicht (fürs Auge sichtbar gemacht)" : "Aurora (made visible to the eye)", V(R * 0.4, R * 0.95, 0), 7),
      tag(scene, word ? "Blitze in den Stürmen" : "Lightning in the storms", V(-R * 0.14, R * 1.08, R * 0.1), 7),
    ];
    return {
      bloom: [0.55, 0.5, 0.8],
      watch(now, cam) {
        const t = now % 56;
        jupiter.material.uniforms.uTime.value = now;
        const north = smooth(t, 9, 17) * (1 - smooth(t, 39, 43));
        flashes.forEach(([bolt, phase, every]) => (bolt.visible = north > 0.6 && (now + phase) % (every * 2) < 0.09));
        curtains.forEach((c, i) => {
          c.material.opacity = north * c.userData.strength * (0.75 + 0.25 * Math.sin(now * 1.7 + i * 2));
          c.visible = north > 0.01;
          c.rotation.y = now * (i ? -0.02 : 0.03);
        });
        signs[0].visible = t > 19 && t < 27;
        signs[1].visible = t > 29 && t < 37;
        // from the familiar side view up and over the north pole, close, out in a wide swing and close again over the south
        const over = smooth(t, 3, 17), south = smooth(t, 40, 50);
        const close = smooth(t, 14, 28) * (1 - 0.7 * Math.sin(Math.PI * south)) * (1 - smooth(t, 54, 56));
        const lat = 0.12 + over * 1.4 - south * 2.98, turn = t * 0.012, far = (cam.aspect < 1 ? 330 : 280) - close * (cam.aspect < 1 ? 168 : 130);
        // the poles of Jupiter get only grazing sunlight; the light follows the view so that both can be seen
        sun.set(0.55, 0.62 - 1.24 * south, 0.55).normalize();
        key.position.copy(sun).multiplyScalar(100);
        eye.set(Math.cos(lat) * Math.sin(turn), Math.sin(lat), Math.cos(lat) * Math.cos(turn)).multiplyScalar(far);
        cam.position.copy(eye);
        cam.up.set(0, 1, 0).lerp(V(0, 0, -1), smooth(over * (1 - south), 0.7, 1)).lerp(V(0, 0, 1), smooth(south, 0.7, 1)).normalize();
        aim.set(0, over * 30 * (1 - south) * (1 - close * 0.3), 0);
        cam.lookAt(aim);
        cam.up.set(0, 1, 0);
        lights(t, now);
        probe.position.copy(eye).add(V(Math.sin(t * 0.07) * 9 - 3, -6.5 - smooth(t, 0, 8) * 1.5, -30).applyQuaternion(cam.quaternion));
        probe.rotation.set(0.9, now * 0.6, 0.3);
        name.position.copy(probe.position).add(V(0, 3.4, 0).applyQuaternion(cam.quaternion));
        name.visible = t < 14;
      },
    };
  },
};

export const uranus = {
  id: "uranus", watch: true, runsOn: true, period: 45,
  text: {
    de: { title: "Uranus: der umgekippte Planet", story: [[0, "Er liegt auf der Seite", "Die Achse des Uranus ist um 98 Grad geneigt. Er rollt wie eine Kugel um die Sonne."], [11, "Stehende Ringe", "Darum stehen seine schmalen, dunklen Ringe fast aufrecht. 13 sind bekannt."], [21.5, "42 Jahre Tag", "Ein Umlauf dauert 84 Jahre. Am Pol ist es etwa 42 Jahre hell und dann 42 Jahre dunkel."], [35, "Was ihn kippte", "Wohl ein gewaltiger Zusammenstoß in der Jugend. Sicher weiß man es nicht."]] },
    en: { title: "Uranus: the tipped planet", story: [[0, "It lies on its side", "The axis of Uranus is tilted by 98 degrees. It rolls round the Sun like a ball."], [11, "Upright rings", "So its narrow dark rings stand almost upright. 13 are known."], [21.5, "A day of 42 years", "One orbit takes 84 years. At a pole it is light for about 42 years and then dark for 42."], [35, "What tipped it", "Probably a huge collision in its youth. No one knows for sure."]] },
  },
  build(ctx) {
    const { scene, phone, lang } = ctx;
    const sun = V(-0.6, 0.15, 0.78).normalize(), R = 20;
    scene.add(stars(phone ? 3000 : 5000));
    const local = sun.clone();
    const planet = giant(R, { colours: ["#cfeaea", "#bbe2e4", "#9ed4da", "#90ccd6", "#98d0d8", "#84c2ce", "#92cad2", "#7ebac8"], turb: 0.012, flow: 0.004, sun: local, rim: 0x60c0d8 });
    const hoop = rings(R * 1.55, R * 2.05, [[0, 0.04, "#8a929c", 0.5], [0.16, 0.18, "#9aa2ac", 0.55], [0.34, 0.36, "#8a929c", 0.5], [0.55, 0.565, "#a0a8b4", 0.6], [0.72, 0.74, "#9aa2ac", 0.6], [0.93, 1, "#d0d8e0", 0.95]]);
    const tilted = new THREE.Group();
    tilted.add(planet, hoop);
    const dice = rand(355), glints = swarm(tilted, phone ? 900 : 2200, 0.22, 0xe8f6ff, { glowing: true, opacity: 0.85 });
    for (let i = 0; i < glints.at.length / 3; i++) {
      const a = dice() * 6.2832, r = R * (i % 3 ? 2.0 + dice() * 0.045 : 1.56 + dice() * 0.42);
      glints.set(i, Math.cos(a) * r, (dice() - 0.5) * 0.25, Math.sin(a) * r);
    }
    glints.done();
    tilted.rotation.z = (98 * Math.PI) / 180;
    scene.add(tilted);
    // the Sun is far away and small; the axis as a line of light
    const disc = sunDisc(sun, 0.25);
    const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, R * 3.5, 8), new THREE.MeshBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.8 }));
    tilted.add(axis);
    scene.add(disc);
    // the five large moons circle above the equator, so their paths stand upright too; distances shortened to fit the view
    const random = rand(353);
    const moons = [["Miranda", 2.5, 0.3], ["Ariel", 2.9, 0.62], ["Umbriel", 3.35, 0.6], ["Titania", 3.95, 0.85], ["Oberon", 4.6, 0.82]].map(([label, far, size], i) => {
      const moon = lump(size * 2.2, 500 + i, [0x8a8680, 0xb8b4ac, 0x5c5a58, 0xa8988c, 0x968478][i], { detail: 5 });
      const points = Array.from({ length: 161 }, (_, k) => V(Math.cos((k / 160) * 6.2832) * R * far, 0, Math.sin((k / 160) * 6.2832) * R * far));
      const way = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0x6c8cb0, transparent: true, opacity: 0.28 }));
      const name = tag(scene, label, V(0, 0, 0), 4.6);
      tilted.add(moon, way);
      return { moon, way, name, far: R * far, from: random() * 6.28, speed: 0.5 / far ** 1.5 };
    });
    const moonLight = new THREE.DirectionalLight(0xffffff, 2.4);
    scene.add(moonLight, new THREE.HemisphereLight(0x405878, 0x101418, 0.5));
    // the way round the Sun: the axis keeps pointing at the same stars while the planet goes round in 84 years
    const year = new THREE.Group(), ORBIT = 26;
    const centre = grainedSun(4.6);
    const circle = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 201 }, (_, k) => V(Math.cos((k / 200) * 6.2832) * ORBIT, 0, Math.sin((k / 200) * 6.2832) * ORBIT))), new THREE.LineBasicMaterial({ color: 0x7ca0d0, transparent: true, opacity: 0.6 }));
    const toSun = V(1, 0, 0), ball = new THREE.Group();
    const small = giant(4.2, { colours: ["#cfeaea", "#bbe2e4", "#9ed4da", "#90ccd6", "#98d0d8", "#84c2ce", "#92cad2", "#7ebac8"], turb: 0.012, flow: 0.004, sun: toSun, rim: 0x60c0d8 });
    const band = rings(4.2 * 1.55, 4.2 * 2.05, [[0, 0.1, "#8a929c", 0.55], [0.4, 0.5, "#a0a8b4", 0.6], [0.88, 1, "#d0d8e0", 0.95]]);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 20, 8), new THREE.MeshBasicMaterial({ color: 0x9fdcff }));
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffc860 }));
    cap.position.y = 10;
    ball.add(small, band, rod, cap);
    ball.rotation.z = (98 * Math.PI) / 180;
    year.add(centre, circle, ball);
    const de = lang === "de";
    const say = (text, size = 5) => tag(year, text, V(0, 0, 0), size * 1.35);
    const where = [say(de ? "Nordpol: 42 Jahre Tag" : "North pole: 42 years of day", 4.6), say(de ? "Nordpol: 42 Jahre Nacht" : "North pole: 42 years of night", 4.6), say(de ? "Seite zur Sonne" : "Side to the Sun", 4.6)];
    const count = Array.from({ length: 5 }, (_, i) => say(de ? `Jahr ${i * 21}` : `Year ${i * 21}`, 4));
    const honest = say(de ? "nicht maßstabsgetreu" : "not to scale", 3);
    scene.add(year);
    const names = [tag(scene, de ? "Achse: 98° geneigt" : "Axis: tilted 98°", V(0, -R * 1.9, 0), 6), tag(scene, de ? "Ringe fast senkrecht" : "Rings almost upright", V(0, R * 2.5, 0), 8), tag(scene, de ? "Monde nicht maßstabsgetreu" : "Moons not to scale", V(0, -R * 3.3, 0), 5.5)];
    const inverse = new THREE.Quaternion(), where3 = V(0, 0, 0);
    return {
      bloom: [0.35, 0.45, 0.92],
      watch(now, cam) {
        const t = retime(now, [[0, 0], [11, 14], [21.5, 28], [35, 42], [45, 52]]);
        planet.material.uniforms.uTime.value = now;
        planet.rotation.y = now * 0.05;
        glints.points.rotation.y = now * 0.09;
        const orbiting = t >= 28 && t < 42;
        year.visible = orbiting;
        tilted.visible = disc.visible = !orbiting;
        // the shader turns the normals itself, so the Sun stays where it is
        local.set(-0.6, 0.15, 0.78).normalize();
        disc.position.copy(local).multiplyScalar(900);
        disc.children[0].lookAt(0, 0, 0);
        moonLight.position.copy(local).multiplyScalar(100);
        inverse.copy(tilted.quaternion).invert();
        names[0].visible = !orbiting && (t < 14 || t > 52.5);
        names[1].visible = t >= 14 && t < 28;
        names[2].visible = t >= 14 && t < 28;
        moons.forEach((m) => {
          const a = m.from + now * m.speed;
          m.moon.position.set(Math.cos(a) * m.far, 0, Math.sin(a) * m.far);
          m.moon.rotation.y = -a;
          m.moon.getWorldPosition(where3);
          m.name.position.copy(where3).add(V(0, 2.6, 0));
          m.name.visible = !orbiting && t >= 14 && t < 28;
        });
        const tall = cam.aspect < 1;
        if (orbiting) {
          // one whole orbit, 84 years, in the fourteen seconds of this chapter
          const u = Math.min(1, (t - 29) / 12), a = Math.PI + Math.max(0, u) * 6.2832;
          ball.position.set(Math.cos(a) * ORBIT, 0, Math.sin(a) * ORBIT);
          toSun.copy(ball.position).negate().normalize();
          small.rotation.y = now * 0.6;
          // the orange bead marks the north pole, which here points to +x side or away
          const facing = V(0, 1, 0).applyQuaternion(ball.quaternion).dot(toSun);
          where.forEach((w, i) => (w.visible = i === (facing > 0.55 ? 0 : facing < -0.55 ? 1 : 2)));
          where.forEach((w) => w.position.copy(ball.position).add(V(0, 13, 0)));
          const step = Math.round(Math.max(0, u) * 4);
          count.forEach((c, i) => ((c.visible = i === step), c.position.set(0, -12, 0)));
          honest.position.set(0, -18, 0);
          cam.position.set(0, tall ? 55 : 42, tall ? 68 : 52);
          cam.lookAt(0, 0, 0);
          return;
        }
        // (no zooming back and forth: out once for the moons, and after the orbit one calm, steady flight round)
        const around = t >= 42 ? -0.2 + (t - 42) * 0.055 : -0.5 + t * 0.022, far = (tall ? 90 : 72) + (t < 28 ? smooth(t, 12, 18) * (tall ? 48 : 30) : 0);
        cam.position.set(Math.sin(around) * far, 8 + Math.sin((t >= 42 ? 42 : t) * 0.09) * 6, Math.cos(around) * far);
        cam.lookAt(0, 0, 0);
      },
    };
  },
};

export const neptune = {
  id: "neptune", watch: true, runsOn: true, period: 44,
  text: {
    de: { title: "Neptun: blauer Sturm und Diamanten", story: [[0, "Der fernste Planet", "Das Sonnenlicht braucht vier Stunden hierher. Ein Jahr dauert 165 Erdenjahre."], [11, "Die schnellsten Winde", "Weiße Wolken jagen mit über 1.000 km/h. 1989 sah Voyager 2 einen dunklen Sturm, so groß wie die Erde."], [25, "Tief hinein", "Unter dem Blau presst gewaltiger Druck Kohlenstoff aus Methan zusammen."], [33, "Diamantregen", "Es könnten Diamanten in die Tiefe sinken. Labore stützen das, gesehen hat es niemand."]] },
    en: { title: "Neptune: blue storm and diamonds", story: [[0, "The farthest planet", "Sunlight takes four hours to get here. One year lasts 165 of ours."], [11, "The fastest winds", "White clouds race at over 1,000 km/h. In 1989 Voyager 2 saw a dark storm as big as the Earth."], [25, "Deep inside", "Beneath the blue enormous pressure squeezes carbon out of methane."], [33, "Diamond rain", "Diamonds may be sinking into the depth. Laboratories support it; no one has seen it."]] },
  },
  build(ctx) {
    const { scene, phone, lang } = ctx;
    const sun = V(-0.55, 0.25, 0.8).normalize(), R = 20;
    const space = new THREE.Group();
    space.add(stars(phone ? 3000 : 5000), sunDisc(sun, 0.2));
    const planet = giant(R, { colours: ["#6a9cb4", "#7cb0c4", "#8cc0d0", "#78aec4", "#94c4d2", "#74aac0", "#82b6c8", "#62929c"], turb: 0.05, flow: 0.012, sun, rim: 0x68b0d4, spot: [0.15, -0.34, 1, 0.3], spotColour: 0x4a7a98, cirrus: true });
    space.add(planet);
    const random = rand(361);
    scene.add(space);
    // the inside: a deep blue haze full of falling diamonds
    const inside = new THREE.Group();
    const sky = airSky({ low: 0x0a2050, mid: 0x1c4c90, top: 0x58a0d8, halo: 0x90d0ff, sun: V(0, 1, 0), tight: 3, clouds: 0.9 });
    inside.add(sky);
    // something for the facets to mirror: dark blue with hard white and coloured strips of light
    const room = document.createElement("canvas");
    room.width = 512, room.height = 256;
    const rd = room.getContext("2d");
    rd.fillStyle = "#0c2450";
    rd.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 60; i++) {
      rd.fillStyle = ["#ffffff", "#ffffff", "#8fe0ff", "#cbb8ff", "#ffe9c0"][i % 5];
      rd.fillRect((i * 97) % 512, (i * 53) % 256, 5 + ((i * 7) % 22), 4 + ((i * 11) % 40));
    }
    const mirrored = new THREE.CanvasTexture(room);
    mirrored.mapping = THREE.EquirectangularReflectionMapping;
    mirrored.colorSpace = THREE.SRGBColorSpace;
    const stone = (color, roughness, emissive, flat = true) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0.92, envMap: mirrored, envMapIntensity: 1.8, emissive, flatShading: flat, clearcoat: 1, iridescence: 0.6, iridescenceIOR: 2.1 });
    const n = phone ? 200 : 420;
    // diamonds as they grow, uncut: eight-faced crystals with worn edges, twelve-sided ones, flat twins, broken lumps
    // a crystal form roughened: every corner pushed in or out by its own amount, the faces a little uneven
    const raw = (base, wear, lumpy, squash = 1) => {
      const at = base.attributes.position, v = V(0, 0, 0);
      for (let i = 0; i < at.count; i++) {
        v.fromBufferAttribute(at, i);
        v.lerp(v.clone().normalize().multiplyScalar(0.82), wear);
        v.multiplyScalar(1 + (noise(v.x * 2.6 + v.z * 1.7, v.y * 2.6) - 0.5) * lumpy + (noise(v.x * 7 + v.y * 4, v.z * 7) - 0.5) * lumpy * 0.35);
        at.setXYZ(i, v.x, v.y * squash, v.z);
      }
      base.computeVertexNormals();
      return base;
    };
    const kinds = [
      [raw(new THREE.OctahedronGeometry(1.15, 2), 0.22, 0.3), stone(0xeef8ff, 0.12, 0x0a1a30)],
      [raw(new THREE.DodecahedronGeometry(1, 1), 0.3, 0.42), stone(0xcfe6ff, 0.18, 0x0c2040)],
      [raw(new THREE.OctahedronGeometry(1.25, 2), 0.1, 0.35, 0.5), stone(0xe8e4ff, 0.14, 0x141034)],
      [raw(new THREE.IcosahedronGeometry(1, 1), 0.05, 0.85), stone(0xfff2da, 0.3, 0x1c1810)],
    ];
    const gems = kinds.map(([shape, material]) => {
      const mesh = new THREE.InstancedMesh(shape, material, Math.ceil(n / kinds.length));
      mesh.frustumCulled = false;
      return mesh;
    });
    const seeds = Array.from({ length: n }, () => [random() * 44 - 22, random() * 60, random() * -34 + 4, 0.045 + random() ** 3 * 0.12, random() * 6, 0.5 + random()]);
    inside.add(...gems);
    const sparks = swarm(inside, phone ? 220 : 500, 0.17, 0xd0f0ff, { glowing: true, opacity: 0.8 });
    const dust = Array.from({ length: sparks.at.length / 3 }, () => [random() * 50 - 25, random() * 50, random() * -40 + 6, 1 + random() * 2]);
    const key = new THREE.DirectionalLight(0xc0e8ff, 3);
    key.position.set(1, 3, 2);
    inside.add(key, new THREE.HemisphereLight(0x90c8ff, 0x102040, 1.2));
    scene.add(inside);
    const de = lang === "de";
    const names = [tag(space, de ? "Dunkler Sturm (1989)" : "Dark storm (1989)", V(0, 0, 0), 2.4), tag(inside, de ? "Diamanten, vermutet" : "Diamonds, predicted", V(0, 4.4, -9), 1.1)];
    const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = V(0, 0, 0), s = V(0, 0, 0);
    return {
      bloom: [0.4, 0.45, 0.93],
      watch(now, cam) {
        const t = retime(now, [[0, 0], [11, 14], [25, 30], [33, 42], [44, 52]]), deep = t >= 30;
        space.visible = !deep;
        inside.visible = deep;
        planet.material.uniforms.uTime.value = now;
        if (!deep) {
          const around = -0.35 + t * 0.018, far = (cam.aspect < 1 ? 68 : 52) - smooth(t, 14, 30) * (cam.aspect < 1 ? 18 : 16);
          cam.position.set(Math.sin(around) * far, 6 - smooth(t, 14, 30) * 12, Math.cos(around) * far);
          cam.lookAt(0, -smooth(t, 14, 30) * 5, 0);
          const spotTurn = now * 0.012;
          names[0].position.set(Math.sin(0.15 - spotTurn) * R * 1.1, -R * 0.45, Math.cos(0.15 - spotTurn) * R * 1.1);
          names[0].visible = t > 14;
          return;
        }
        cam.position.set(Math.sin(now * 0.2) * 1.5, 0, 6);
        cam.rotation.set(0.14, Math.sin(now * 0.08) * 0.12, 0);
        sky.material.uniforms.uTime.value = now * 8;
        const fall = smooth(t, 34, 44);
        seeds.forEach(([x, y, z, size, turn, speed], i) => {
          v.set(x * 0.6, ((y - now * speed * 3.2) % 60 + 60) % 60 - 30, z * 0.7);
          q.setFromEuler(e.set(turn + now * speed, turn * 2 + now * 0.7, turn));
          mat.compose(v, q, s.setScalar(size * fall));
          gems[i % 4].setMatrixAt((i / 4) | 0, mat);
        });
        gems.forEach((g) => (g.instanceMatrix.needsUpdate = true));
        dust.forEach(([x, y, z, speed], i) => sparks.set(i, x, ((y - now * speed * 4) % 50 + 50) % 50 - 25, z));
        sparks.done();
        names[1].visible = t > 42;
      },
    };
  },
};
