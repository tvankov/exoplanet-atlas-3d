// The start of a rocket in the workshop on the island, after the start of the Saturn V (worlds/launch.js): fire under the engines, thick lit
// smoke out of the trench, sheets of water, ice that falls off the cold tanks, and the arms that hold the rocket until the thrust is up.
// Everything is a function of the time of the flight T (seconds, 0 = the arms let go). Metres of the picture.
import * as THREE from "three";
import { billows, ease } from "./worlds/film.js";
import { flame } from "./worlds/flame.js";
import { FUEL, ignitionAt } from "./launch-model.js";

// the colours of the fire: hot edge, middle, white core, the cool end, how thick, and the light it throws
const FIRE = {
  kerosene: { uEdge: [0.85, 0.14, 0.01], uMid: [1.9, 0.62, 0.07], uCore: [3.4, 2.1, 0.7], uEnd: [0.36, 0.07, 0.01], dense: 1, light: "#ffa050", halo: "#ffc078" },
  hydrogen: { uEdge: [0.3, 0.5, 1.1], uMid: [0.55, 0.85, 1.6], uCore: [1.3, 1.6, 2.4], uEnd: [0.35, 0.5, 0.9], dense: 0.2, light: "#9cc4ff", halo: "#7faaff" },
  methane: { uEdge: [0.5, 0.22, 1.1], uMid: [0.95, 0.6, 1.8], uCore: [2.2, 1.6, 2.6], uEnd: [0.4, 0.2, 0.8], dense: 0.5, light: "#b9a0ff", halo: "#9f86ff" },
};

function random(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// the fire and the billows are drawn straight to the screen here (no bloom between), so their hot colours go through the tone curve
const toScreen = (material) => {
  material.fragmentShader = material.fragmentShader.replace("#include <colorspace_fragment>", "#include <tonemapping_fragment>\n#include <colorspace_fragment>");
  return material;
};

// The layers of the flame lie over one another. With the bloom of the film of the Saturn V their light is added first and toned after; drawn
// straight to the screen the sum ran over into plain white. So here each layer is toned first and then laid over the others by its cover,
// and the sum can never be brighter than the fire itself.
const laidOver = (material) => {
  const add = "gl_FragColor = vec4(col * body, body * mix(0.62, 0.5, uLayer * 0.5)) * uPower * uDense;";
  const shader = material.fragmentShader;
  const from = shader.indexOf(add);
  const to = shader.indexOf("#include <colorspace_fragment>");
  if (from < 0 || to < 0) throw new Error("the flame has changed: see launchfx.js");
  material.fragmentShader = `${shader.slice(0, from)}gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          float cover = clamp(body * mix(0.62, 0.5, uLayer * 0.5) * uPower * uDense, 0.0, 1.0);
          gl_FragColor = vec4(gl_FragColor.rgb * cover, cover);${shader.slice(to + "#include <colorspace_fragment>".length)}`;
  return material;
};

// The clouds stand all round the fire. Three.js cannot sort puffs against a flame, so each cloud is drawn twice: the puffs behind the axis
// of the flame before it, the ones on the side of the camera after it, so that they cover it.
const wrapRound = (cloud, axis) => {
  const back = cloud.mesh.material;
  const add = "gl_Position = projectionMatrix * e;";
  if (!back.vertexShader.includes(add)) throw new Error("the clouds have changed: see launchfx.js");
  const shader = `uniform vec3 uAxis; uniform float uFront;\n${back.vertexShader.replace(add, `${add}
        if ((dot(vW.xz - uAxis.xz, cameraPosition.xz - uAxis.xz) > 0.0) != (uFront > 0.5)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`)}`;
  const side = (front) => new THREE.ShaderMaterial({ uniforms: { ...cloud.uniforms, uAxis: { value: axis }, uFront: { value: front } }, vertexShader: shader, fragmentShader: back.fragmentShader, transparent: true, depthWrite: false, blending: back.blending });
  const front = new THREE.Mesh(cloud.mesh.geometry, side(1));
  front.frustumCulled = false;
  front.renderOrder = 5; // after the three layers of the flame (2 to 4)
  cloud.mesh.material = side(0);
  cloud.mesh.renderOrder = 1;
  cloud.mesh.add(front);
  back.dispose();
};

function haloSprite() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,0.75)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.28)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  sprite.renderOrder = 4; // its glow lies on the flame, the near smoke covers both
  return sprite;
}

// one hold-down arm: a foot, two struts that lean towards the rocket and the red claw over its foot ring; local +x points away from the rocket
function holdArm(high, thick, grey, red) {
  const arm = new THREE.Group();
  const add = (parent, w, h, d, mat, x, y, z, tilt = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.z = tilt;
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  add(arm, 1.8 * thick, 0.6, 1.7 * thick, grey, 0.4 * thick, 0.3, 0);
  for (const s of [-0.55, 0.55]) {
    add(arm, 0.32 * thick, high, 0.24 * thick, grey, 0.15 * thick, high / 2, s * thick, 0.06);
    add(arm, 0.24 * thick, high * 0.86, 0.2 * thick, grey, 0.75 * thick, high * 0.4, s * thick, 0.34);
  }
  const claw = new THREE.Group();
  claw.position.set(0, high, 0);
  add(claw, 1.5 * thick, 0.5 * thick, 1.2 * thick, red, -0.55 * thick, 0.1, 0);
  add(claw, 0.55 * thick, 0.95 * thick, 1.4 * thick, grey, 0.15 * thick, 0, 0);
  arm.add(claw);
  arm.userData.claw = claw;
  arm.rotation.order = "YXZ";
  return arm;
}

export function launchFx(world, { phone, sun, top, nozzles }) {
  const group = new THREE.Group();
  world.add(group);
  const rnd = random(1969);
  const seat = new THREE.Object3D();
  const light = { sun, sunColour: 0xffe8c8, sky: 0xa8bcd8, below: 0x8a7c70 };

  // smoke out of the trench and round the pad
  const nSmoke = phone ? 200 : 400;
  const smoke = billows(group, nSmoke, { ...light, grain: 1.45, soft: 1.45 });
  smoke.all.forEach((o, i) => Object.assign(o, { k: (i / nSmoke) ** 1.4, a: rnd(), q: rnd(), c: rnd(), trench: i % 5 < 3 }));
  // the pillar the rocket leaves behind
  const nTrail = phone ? 70 : 130;
  const trail = billows(group, nTrail, { ...light, below: 0xb08860 });
  trail.all.forEach((o, i) => Object.assign(o, { k: i / nTrail, a: rnd(), q: rnd() }));
  // the breath of the liquid oxygen while the rocket waits
  const vapour = billows(group, 22, { ...light, sky: 0xc0d0e8, below: 0xa8b0b8, soft: 2.2 });
  vapour.all.forEach((o, i) => Object.assign(o, { k: i / 22, a: rnd(), q: rnd() }));
  // water that turns to steam
  const steam = billows(group, phone ? 34 : 64, { ...light, sunColour: 0xfff0dc, sky: 0xb4c4dc, below: 0xa09488, soft: 1.8 });
  steam.all.forEach((o) => Object.assign(o, { q: rnd(), a: rnd(), c: rnd() }));
  for (const b of [smoke, trail, vapour, steam]) toScreen(b.mesh.material);
  const axis = new THREE.Vector3(); // of the flame, in the world
  for (const b of [smoke, trail, steam]) wrapRound(b, axis);

  const water = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.16, 1.4), new THREE.MeshStandardMaterial({ color: 0xe8f2fa, roughness: 0.2, transparent: true, opacity: 0.6, depthWrite: false }), phone ? 460 : 960);
  const drops = Array.from({ length: water.count }, (_, i) => ({ n: i % nozzles.length, own: rnd(), a: rnd() - 0.5, b: rnd() }));
  const ice = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshStandardMaterial({ color: 0xdfe8f2, roughness: 0.35 }), phone ? 200 : 420);
  const flakes = Array.from({ length: ice.count }, () => ({ angle: rnd() * 6.2832, up: 0.05 + rnd() * 0.66, lag: rnd() * 2, size: 0.06 + rnd() ** 3 * 0.3, v: rnd() }));
  for (const m of [water, ice]) (m.frustumCulled = false, (m.visible = false), group.add(m));

  const fire = flame();
  for (const layer of fire.mesh.children) laidOver(layer.material);
  fire.mesh.visible = false;
  group.add(fire.mesh);
  const halo = haloSprite();
  group.add(halo);

  // the four arms
  const grey = new THREE.MeshStandardMaterial({ color: "#8c9196", roughness: 0.55, metalness: 0.55 });
  const red = new THREE.MeshStandardMaterial({ color: "#a8301c", roughness: 0.6, metalness: 0.3 });
  const holds = new THREE.Group();
  group.add(holds);
  function setRocket(radius) {
    holds.traverse((o) => o.geometry?.dispose());
    holds.clear();
    const bell = Math.max(1.4, radius * 0.5);
    const thick = Math.min(1.9, Math.max(0.7, radius / 2.8));
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const arm = holdArm(bell + 1.3, thick, grey, red);
      const out = radius + 1.05 * thick;
      arm.position.set(Math.cos(angle) * out, top, Math.sin(angle) * out);
      arm.rotation.y = -angle;
      holds.add(arm);
    }
  }
  function openArms(T) {
    for (const arm of holds.children) {
      arm.userData.claw.rotation.z = -1.15 * ease(T, -0.12, 0.5);
      arm.rotation.z = -0.4 * ease(T, 0, 0.9);
    }
  }

  const clouds = [smoke, trail, vapour, steam];
  // nothing burns: the rocket stands on the pad, held
  let idle = false;
  function rest(cam) {
    if (idle) return;
    idle = true;
    for (const b of clouds) {
      for (const o of b.all) o.alpha = 0;
      b.done(cam);
    }
    water.visible = ice.visible = fire.mesh.visible = false;
    halo.material.opacity = 0;
    openArms(-10);
  }

  // one picture of the flight.
  // T: time; now: clock for the flicker; base: the foot of the whole rocket now; climbed(s): that foot at the time s; height: of the rocket
  // at: where the burning engines are (world), radius and engine of that stage, power 0..1; lifts: does it fly; film: the film of a mission
  function update({ T, now, cam, base, climbed, height, at, radius, engine, power, lifts, film }) {
    idle = false;
    const ignition = ignitionAt(film);
    const fuel = FUEL[engine] ?? "kerosene";
    const look = FIRE[fuel];
    const size = Math.min(1.25, Math.max(0.45, radius / 4.5));

    // ---- the fire
    fire.mesh.visible = power > 0;
    group.localToWorld(axis.copy(at));
    const scale = Math.max(radius, 1.7) / 5.6;
    const up = at.y - top;
    if (power > 0) {
      fire.mesh.position.copy(at);
      const wide = scale * (1 + 0.9 * ease(up, 120, 900));
      fire.mesh.scale.set(wide, scale, wide);
      const u = fire.uniforms;
      for (const k of ["uEdge", "uMid", "uCore", "uEnd"]) u[k].value.fromArray(look[k]);
      u.uDense.value = look.dense;
      u.uTime.value = now;
      u.uPower.value = power * (0.93 + 0.07 * Math.sin(now * 53));
      u.uLong.value = 52 + 45 * ease(up, 15, 140) + 55 * ease(up, 140, 800);
      u.uFloor.value = Math.max(0, at.y - top) / scale + 0.6; // on the pad it spreads out sideways
    }
    halo.position.set(at.x, at.y - scale * 7, at.z);
    halo.material.color.set(look.halo);
    halo.material.opacity = power * (fuel === "kerosene" ? 0.2 : 0.1);
    halo.scale.setScalar(scale * (62 + Math.sin(now * 41) * 5));

    // ---- smoke: born while the fire stands on the pad
    const lastBorn = 3.6;
    for (const o of smoke.all) {
      const born = ignition + o.k * (lastBorn - ignition);
      const age = T - born;
      o.alpha = 0;
      if (age < 0 || age > 22) continue;
      if (o.trench) {
        // shot out of the trench, slowed by the air, then rising in towers
        const run = (30 + 120 * o.a) * size * (1 - Math.exp(-age * 0.6));
        o.x = (o.c - 0.5) * (4 + run * 0.55);
        o.z = 17 + run;
        o.y = top - 1 + age * (0.8 + o.q * 2.6) * size + Math.max(0, age - 2) ** 1.3 * o.q * 2 * size + o.c * 3 * size;
      } else {
        const angle = o.a * 6.2832;
        const run = (8 + 52 * o.q) * size * (1 - Math.exp(-age * 0.8));
        const rim = 30 * scale + run; // the fire on the pad spreads about that far
        o.x = Math.cos(angle) * rim;
        o.z = Math.sin(angle) * rim;
        o.y = top + 0.5 + o.c * 2.5 * size + age * (0.5 + o.c * 1.1) * size;
      }
      o.size = (6 + Math.min(age, 12) * (2.6 + o.a * 2.6)) * size;
      // (a cloud right in front of the camera would turn the picture white)
      const near = Math.hypot(o.x - cam.position.x, o.y - cam.position.y, o.z - cam.position.z);
      o.alpha = Math.min(1, age * 3) * 0.88 * (1 - ease(age, 12, 22)) * ease(near, o.size * 1.15, o.size * 2.4);
      // towards the camera the clouds open, else they would hide the fire they come from
      const facing = (o.x * cam.position.x + o.z * cam.position.z) / (Math.hypot(o.x, o.z) * Math.hypot(cam.position.x, cam.position.z) || 1);
      o.alpha *= 1 - 0.75 * ease(facing, 0.35, 0.9);
      o.heat = fuel === "kerosene" ? Math.max(0, 0.34 - age * (0.8 - o.c * 0.3)) * power : 0;
      o.r = 0.86;
      o.g = 0.84;
      o.b = 0.82;
      o.turn = o.c * 6 + age * (o.a - 0.5) * 0.25;
    }
    smoke.uniforms.uFire.value.set(0, Math.max(top + 2, at.y - 6), 0);
    smoke.uniforms.uFirePower.value = power * (fuel === "kerosene" ? 0.35 : 0.08) * (1 - ease(up, 40, 300));
    smoke.done(cam);

    // ---- the trail: a puff stays at every step of height the flame has passed, the newest one just under it
    const offset = at.y - base; // the burning engines sit this far above the foot (upper stages)
    const long = fire.uniforms.uLong.value * scale;
    const step = 6 * size;
    const end = at.y - long * 0.45;
    const girth = 11 * scale * (1 + 0.9 * ease(up, 120, 900)); // the flame at its widest
    const newest = Math.floor(end / step);
    const length = nTrail * step;
    for (let i = 0; i < nTrail; i++) {
      const j = newest - i;
      const o = trail.all[((j % nTrail) + nTrail) % nTrail]; // (the same cloud for the same height, so it does not boil)
      const y = j * step;
      const down = end - y;
      o.alpha = 0;
      if (!lifts || y < top + 6 || y - offset < climbed(1.1)) continue;
      o.x = (o.a - 0.5) * (2 + Math.sqrt(down) * 0.7) * size;
      o.y = y;
      o.z = (o.q - 0.5) * (2 + Math.sqrt(down) * 0.7) * size;
      o.size = girth * (1.1 + 0.85 * ease(down, -4, 40)) + Math.sqrt(down) * 1.7 * size;
      o.alpha = 0.72 * ease(down, -4, 18) * (1 - ease(down, length * 0.5, length * 0.97)) * (fuel === "hydrogen" ? 0.4 : 1);
      o.heat = fuel === "kerosene" ? Math.max(0, 0.36 - down * 0.008) : 0;
      o.r = fuel === "kerosene" ? 0.78 : 0.92;
      o.g = fuel === "kerosene" ? 0.73 : 0.93;
      o.b = fuel === "kerosene" ? 0.69 : 0.96;
      o.turn = o.a * 6 + down * 0.012;
    }
    trail.done(cam);

    // ---- the white breath beside the tanks during the countdown
    for (const o of vapour.all) {
      const k = (o.k + now * 0.14) % 1;
      o.x = radius + 0.2 + k * 6 * size;
      o.z = (o.a - 0.5) * 2 + k * 2.5;
      o.y = base + height * (0.22 + (Math.floor(o.q * 3) % 3) * 0.2) - k * 3;
      o.size = (0.6 + k * 2.6) * size;
      o.alpha = 0.3 * Math.sin(Math.PI * k) * (1 - ease(T, ignition, ignition + 0.8));
      o.turn = o.a * 6 + k;
    }
    vapour.done(cam);

    // ---- the deluge: sheets of water from the nozzles round the pad, and their steam
    const wet = ease(T, ignition - 1, ignition - 0.3) * (1 - ease(T, 2.5, 4.5));
    water.visible = wet > 0;
    if (water.visible) {
      drops.forEach((d, i) => {
        const nozzle = nozzles[d.n];
        const far = Math.hypot(nozzle.x, nozzle.z);
        const ix = -nozzle.x / far;
        const iz = -nozzle.z / far; // inwards, to the rocket
        const out = Math.max(0, radius + 3 - far); // a wide rocket pushes the nozzles out
        const s = ((d.own + now * 1.2) % 1) * 0.8;
        const v = 4.5 + d.b * 5;
        seat.position.set(nozzle.x - ix * out + (ix * v + iz * d.a * 3) * s, nozzle.y + 7 * s - 9.5 * s * s, nozzle.z - iz * out + (iz * v - ix * d.a * 3) * s);
        seat.rotation.set(-Math.atan2(7 - 19 * s, v), Math.atan2(ix, iz), 0, "YXZ");
        seat.scale.set(1, 1, (0.4 + d.b * 0.8) * wet);
        seat.updateMatrix();
        water.setMatrixAt(i, seat.matrix);
      });
      water.instanceMatrix.needsUpdate = true;
    }
    for (const o of steam.all) {
      const k = (o.q + now * (0.3 + o.c * 0.2)) % 1;
      const angle = o.a * 6.2832;
      const far = radius + 1 + k * 8 * size;
      o.x = Math.cos(angle) * far;
      o.z = Math.sin(angle) * far;
      o.y = top + 0.4 + k * (2 + o.c * 6) * size;
      o.size = (0.9 + k * 3.6) * size;
      o.turn = o.a * 9 + k * 1.4;
      o.r = o.g = 0.95;
      o.b = 1;
      o.alpha = wet * (0.2 + 0.3 * power) * Math.sin(Math.PI * k);
    }
    steam.uniforms.uFire.value.set(0, top + 2, 0);
    steam.uniforms.uFirePower.value = power * (fuel === "kerosene" ? 0.4 : 0.1);
    steam.done(cam);

    // ---- ice off the cold tanks, shaken loose by the engines
    const first = ignition + 0.5;
    ice.visible = T > first && T < 9;
    if (ice.visible) {
      flakes.forEach((f, i) => {
        const start = first + f.lag * 2.2;
        const s = T - start;
        const y = climbed(start) + f.up * height - Math.max(0, s) ** 2 * 4.9;
        const far = radius * 1.03 + Math.max(0, s) * (0.5 + f.v * 1.4);
        seat.position.set(Math.cos(f.angle) * far, y, Math.sin(f.angle) * far);
        seat.rotation.set(f.angle + s * 5, s * 7, 0, "XYZ");
        const shown = s > 0 && y > top + 0.2 ? f.size : 0;
        seat.scale.set(shown, shown * 0.3, shown * 0.65);
        seat.updateMatrix();
        ice.setMatrixAt(i, seat.matrix);
      });
      ice.instanceMatrix.needsUpdate = true;
    }
    openArms(lifts ? T : -10); // a rocket that cannot lift is not let go
    return { light: look.light, strength: fuel === "kerosene" ? 1 : 0.3 };
  }

  return { setRocket, update, rest };
}
