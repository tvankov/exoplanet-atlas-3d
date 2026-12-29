// The family of 1833, jointed: they walk with bending knees and swinging arms, turn, look up, point and cower.
// Every figure looks towards -z. The feet always stand on the ground, because the hips follow the legs.
import * as THREE from "three";
import { V, rand } from "./kit.js";

const clamp = (x) => Math.min(1, Math.max(0, x)), smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix = (a, b, w) => a + (b - a) * w;
const turn = (a, b, w) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * w;

function woven() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d"), random = rand(77);
  g.fillStyle = "#808080", g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2600; i++) { const t = random() < 0.5 ? 60 : 196; g.fillStyle = `rgba(${t},${t},${t},0.35)`, g.fillRect(random() * 128, random() * 128, 1 + random() * 2, 1 + random() * 7); }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping, map.repeat.set(3, 3);
  return map;
}

function figure(weave, { coat, legs, hair, hat, skirt, child, tall, braid, shawl, breeches }) {
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, bumpMap: weave, bumpScale: 1.2, ...o });
  const cloth = mat(coat), under = mat(legs), skin = mat(0xb08060, { bumpMap: null, roughness: 0.7 }), locks = mat(hair), leather = mat(0x17110c, { roughness: 0.6 });
  const g = new THREE.Group(), hips = new THREE.Group(), spine = new THREE.Group(), head = new THREE.Group();
  const add = (to, shape, material, at = [0, 0, 0], size, rot) => {
    const m = new THREE.Mesh(shape, material);
    m.position.set(...at), size && m.scale.set(...size), rot && m.rotation.set(...rot), (m.castShadow = m.receiveShadow = true), to.add(m);
    return m;
  };
  const ball = (to, r, material, at, size) => add(to, new THREE.SphereGeometry(r, 18, 14), material, at, size);
  // a limb hangs from its joint
  const limb = (to, long, r1, r2, material) => (add(to, new THREE.CylinderGeometry(r1, r2, long, 14, 3, true).translate(0, -long / 2, 0), material), ball(to, r1, material), ball(to, r2, material, [0, -long, 0]));
  // a turned shape, with folds towards its lower edge
  const turned = (to, profile, material, depth = 0.68, folds = 0) => {
    const shape = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 40), p = shape.attributes.position;
    const top = Math.max(...profile.map((q) => q[1])), foot = Math.min(...profile.map((q) => q[1]));
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)), low = (top - p.getY(i)) / (top - foot), k = 1 + folds * low * low * (Math.sin(a * 11) * 0.6 + Math.sin(a * 17 + 2) * 0.4);
      p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
    }
    shape.computeVertexNormals();
    material.side = THREE.DoubleSide;
    return add(to, shape, material, [0, 0, 0], [1, 1, depth]);
  };
  g.add(hips), hips.add(spine), spine.add(head);
  turned(spine, [[0.001, -0.06], [0.12, -0.04], [0.14, 0.05], [0.125, 0.18], [0.16, 0.36], [0.17, 0.46], [0.13, 0.53], [0.05, 0.58], [0.001, 0.59]], cloth);
  const hem = skirt
    ? turned(hips, [[0.125, 0.07], [0.16, -0.08], [0.2, -0.36], [0.255, -0.66], [0.3, child ? -0.72 : -0.9]], mat(coat), 0.9, 0.14)
    : turned(hips, [[0.14, 0.07], [0.155, -0.08], [0.175, -0.24], [0.19, breeches ? -0.2 : -0.36]], mat(coat), 0.74, 0.07);
  if (shawl) turned(spine, [[0.06, 0.6], [0.16, 0.53], [0.235, 0.44], [0.24, 0.33]], mat(shawl), 0.78, 0.08);
  else add(spine, new THREE.TorusGeometry(0.06, 0.022, 8, 24), cloth, [0, 0.57, 0], undefined, [Math.PI / 2, 0, 0]);
  // neck and head
  head.position.set(0, 0.57, 0);
  add(head, new THREE.CylinderGeometry(0.043, 0.05, 0.1, 12), skin, [0, 0.04, 0]);
  const big = child ? 1.2 : 1, skull = new THREE.Group();
  skull.position.y = 0.16, skull.scale.setScalar(big), head.add(skull);
  ball(skull, 0.098, skin, [0, -0.004, -0.008], [0.94, 1.1, 0.98]), ball(skull, 0.107, locks, [0, 0.02, 0.012], [0.98, 1.02, 0.98]);
  for (const s of [-1, 1]) ball(skull, 0.022, skin, [s * 0.096, -0.005, -0.004], [0.5, 1, 0.8]);
  ball(skull, 0.016, skin, [0, -0.012, -0.103]); // (the nose)
  if (skirt && !braid) ball(skull, 0.052, locks, [0, -0.03, 0.115], [1.1, 0.95, 0.8]);
  const plait = new THREE.Group();
  if (braid) {
    plait.position.set(0, -0.05, 0.095), skull.add(plait);
    for (let i = 0; i < 8; i++) ball(plait, 0.034 - i * 0.0022, locks, [(i % 2 ? 1 : -1) * 0.008, -i * 0.04, 0.008 * i * (1 - i / 9)], [1, 1.2, 0.85]);
    ball(plait, 0.024, mat(0x8a2a22), [0, -0.31, 0.018], [1.3, 0.6, 1]);
  }
  if (hat) {
    const felt = mat(hat);
    add(skull, new THREE.CylinderGeometry(0.19, 0.2, 0.014, 32), felt, [0, 0.062, 0]);
    add(skull, new THREE.CylinderGeometry(0.092, 0.108, 0.115, 28), felt, [0, 0.125, 0]);
    add(skull, new THREE.CylinderGeometry(0.11, 0.11, 0.022, 28), leather, [0, 0.08, 0]);
  }
  const arms = [-1, 1].map((s) => {
    const shoulder = new THREE.Group(), elbow = new THREE.Group(), hand = new THREE.Group();
    shoulder.position.set(s * 0.19, 0.47, 0), elbow.position.y = -0.29, hand.position.y = -0.27;
    spine.add(shoulder), shoulder.add(elbow), elbow.add(hand);
    limb(shoulder, 0.29, 0.058, 0.044, cloth), limb(elbow, 0.25, 0.044, 0.031, cloth);
    ball(hand, 0.033, skin, [0, -0.02, 0], [0.8, 1.35, 0.55]), ball(hand, 0.013, skin, [-s * 0.026, -0.008, -0.008]);
    return { shoulder, elbow, hand, s };
  });
  const feet = [-1, 1].map((s) => {
    const hip = new THREE.Group(), knee = new THREE.Group(), ankle = new THREE.Group();
    hip.position.set(s * 0.09, 0, 0), knee.position.y = -0.45, ankle.position.y = -0.45;
    hips.add(hip), hip.add(knee), knee.add(ankle);
    limb(hip, 0.45, 0.082, 0.056, under), limb(knee, 0.45, 0.056, 0.04, under);
    ball(ankle, 0.055, leather, [0, -0.02, -0.045], [0.95, 0.75, 2]), add(ankle, new THREE.CylinderGeometry(0.047, 0.052, 0.11, 12), leather, [0, 0.03, 0]);
    return { hip, knee, ankle, s };
  });
  g.scale.setScalar(tall);

  return {
    g, head, hand: arms[0].hand,
    // w: how much of each thing is being done, all between 0 and 1
    pose({ walk = 0, phase = 0, look = 0, glance = 0, point = 0, cower = 0, fold = 0, carry = 0, breathe = 0 }) {
      for (const leg of feet) {
        const at = phase + (leg.s > 0 ? Math.PI : 0), swing = Math.sin(at) * 0.45 * walk;
        const thigh = mix(swing - 0.02, 1.25 + leg.s * 0.1, cower), bend = mix(-Math.max(0, Math.cos(at)) * 0.95 * walk - 0.04, -2.25, cower);
        leg.hip.rotation.set(thigh, 0, leg.s * 0.015 * (1 - walk)), (leg.knee.rotation.x = bend), (leg.ankle.rotation.x = -(thigh + bend) * (1 - walk * 0.25));
        leg.reach = 0.45 * Math.cos(thigh) + 0.45 * Math.cos(thigh + bend);
      }
      hips.position.y = Math.max(feet[0].reach, feet[1].reach) + 0.07;
      // (the skirt and the coat tails settle on the ground, not into it)
      const sunk = Math.min(1, hips.position.y / 0.96);
      hem.scale.set(1 + (1 - sunk) * 0.7, skirt ? sunk * 0.97 : 1 - (1 - sunk) * 0.4, (skirt ? 0.9 : 0.74) * (1 + (1 - sunk) * 1.2 + walk * 0.12));
      hem.rotation.x = Math.sin(phase * 2) * 0.03 * walk;
      spine.rotation.set(-0.07 * walk + 0.07 * look - 0.6 * cower, Math.sin(phase) * 0.09 * walk, 0);
      spine.scale.set(1, 1 + Math.sin(breathe) * 0.006, 1);
      hips.position.x = Math.sin(breathe * 0.31) * 0.012 * (1 - walk);
      head.rotation.set(0.5 * look - 0.25 * cower, glance, 0);
      plait.rotation.x = Math.sin(phase * 2) * 0.12 * walk - look * 0.35;
      for (const arm of arms) {
        let x = -Math.sin(phase + (arm.s > 0 ? Math.PI : 0)) * 0.42 * walk + 0.04, z = arm.s * 0.11, bend = 0.18 + 0.3 * walk, y = 0;
        x = mix(x, 0.32, fold), z = mix(z, -arm.s * 0.12, fold), bend = mix(bend, 1.15, fold), y = mix(y, -arm.s * 0.5, fold);
        if (arm.s < 0) (x = mix(x, 0.55, carry)), (bend = mix(bend, 0.75, carry)), (z = mix(z, -0.2, carry));
        else (x = mix(x, 2.2, point)), (bend = mix(bend, 0.06, point)), (z = mix(z, 0.16, point)), (y = mix(y, 0, point));
        x = mix(x, 2.35, cower), z = mix(z, arm.s * 0.28, cower), bend = mix(bend, 1.75, cower);
        arm.shoulder.rotation.set(x, 0, z), arm.elbow.rotation.set(bend, y, 0);
      }
    },
  };
}

export function family(scene, height) {
  const weave = woven();
  // father, mother, the boy, Clara: where each comes from, when, how long, where to, and which way they look then
  const folk = [
    { coat: 0x40322a, legs: 0x2a221c, hair: 0x2a1c14, hat: 0x211a14, tall: 1.03, path: [[-3.8, -4.6], [-0.2, -9], [1.55, -7.65]], at: 8.5, long: 5.2, face: 0.1 },
    { coat: 0x6a2e2c, legs: 0x3a2a26, hair: 0x3a261a, shawl: 0x8a7a5a, skirt: true, tall: 0.95, path: [[-4.6, -5.4], [0.3, -10], [2.55, -7.35]], at: 10.5, long: 7, face: -0.12 },
    { coat: 0x40537a, legs: 0x2a2624, hair: 0x4a3018, child: true, breeches: true, tall: 0.66, path: [[5.4, -5.2], [3.4, -6.2], [2.05, -6.75]], at: 10, long: 4.2, face: 0.05 },
    { coat: 0x8a7a4e, legs: 0x5a4c44, hair: 0x7a5028, skirt: true, braid: true, child: true, tall: 0.73, path: [[0.8, -7], [0.8, -7], [0.8, -7]], at: -9, long: 1, face: -0.2 },
  ].map((o) => {
    const f = figure(weave, o);
    scene.add(f.g);
    const curve = new THREE.QuadraticBezierCurve(...o.path.map((p) => new THREE.Vector2(...p)));
    return { ...o, ...f, curve, far: curve.getLength() };
  });
  const [father, mother, boy, clara] = folk;
  const here = new THREE.Vector2(), way = new THREE.Vector2();
  const lamp = V(0, 0, 0);

  return {
    // returns where Clara's lantern hangs
    move(t, now) {
      for (const f of folk) {
        const u = clamp((t - f.at) / f.long), e = u * 0.5 + u * u * (3 - 2 * u) * 0.5, speed = u > 0 && u < 1 ? (f.far / f.long) * (0.5 + 3 * u * (1 - u)) : 0;
        f.g.visible = t > f.at;
        f.curve.getPoint(e, here), f.curve.getTangent(Math.min(0.999, e), way);
        f.walk = clamp(speed / 0.9) * smooth(0, 0.06, u) * (1 - smooth(0.93, 1, u));
        f.phase = ((e * f.far) / (0.7 * f.tall)) * Math.PI;
        f.g.position.set(here.x, height(here.x, here.y) - 0.012, here.y);
        f.heading = f.far > 0.1 ? turn(Math.atan2(way.x, way.y) + Math.PI, f.face, smooth(0.78, 1, u)) : f.face;
      }
      const sway = (i) => Math.sin(now * 0.23 + i * 2.1) * 0.22 + Math.sin(now * 0.61 + i) * 0.06;
      // father: points at the storm, then turns to his wife, at last looks where the girl shows
      const comfort = smooth(21.5, 23.5, t) * (1 - smooth(34, 36, t));
      father.g.rotation.y = turn(father.heading, -1.15, comfort * 0.75);
      father.pose({ walk: father.walk, phase: father.phase, look: smooth(13.4, 15, t) * (1 - comfort * 0.8), glance: sway(0) - comfort * 0.35, point: smooth(14.4, 15.6, t) * (1 - smooth(19.6, 21, t)), breathe: now * 1.7 });
      const down = smooth(20, 21.6, t) * (1 - smooth(35.5, 38, t));
      mother.g.rotation.y = turn(mother.heading, 0.75, down * 0.6);
      mother.pose({ walk: mother.walk, phase: mother.phase, look: smooth(17.2, 18.5, t) * (1 - down), glance: sway(1), cower: down, fold: smooth(37.5, 39.5, t), breathe: now * 1.9 + down * now * 3 });
      boy.g.rotation.y = boy.heading;
      boy.pose({ walk: boy.walk, phase: boy.phase, look: smooth(14, 15.5, t) * (1 - 0.6 * smooth(44, 47, t)), glance: sway(2) * 2, point: smooth(25.6, 26.6, t) * (1 - smooth(29.5, 31, t)), breathe: now * 2.3 });
      // Clara sees it first, shows it, and looks round to her father
      const tell = smooth(37.6, 38.8, t) * (1 - smooth(41.6, 43, t));
      clara.g.rotation.y = turn(clara.face, -0.95, tell * 0.8);
      clara.pose({ look: smooth(5.6, 7, t) * (1 - tell * 0.8), glance: sway(3) * (1 - smooth(33, 34.5, t)) + tell * 0.3, point: smooth(34, 35.4, t) * (1 - smooth(41, 42.5, t)), carry: 1, breathe: now * 2.1 });
      clara.g.updateMatrixWorld(true);
      clara.hand.getWorldPosition(lamp);
      lamp.y -= 0.15 * clara.tall;
      return lamp;
    },
  };
}
