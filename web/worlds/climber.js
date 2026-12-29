// One of the crew on a rope: the soft suit of people.js, a climbing harness with its straps, the descender the rope runs through,
// a braided rope with its tail down to the floor, and at the top the arm that holds it out over the mouth of the shaft.
// The group stands on the rope: x = z = 0 is the rope, y = 0 the soles. The climber faces +z. 1 unit = 1 m.
import * as THREE from "three";
import { V } from "./kit.js";
import { astronaut } from "./people.js";

const BACK = 0.36; // the body hangs this far behind the rope

// the weave of the rope: two colours laid in slanting strands
function braid() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d");
  g.fillStyle = "#d8d4c8";
  g.fillRect(0, 0, 64, 64);
  for (let i = -64; i < 128; i += 16) {
    for (const [colour, width, slant] of [["#c8601c", 6, 64], ["rgba(60,50,40,0.45)", 2, -64]]) {
      g.strokeStyle = colour;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + slant, 64);
      g.stroke();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

// a piece of rope between points; its weave keeps its size whatever the length
function ropeThrough(points, material) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p)), false, "centripetal");
  return new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 16, 0.014, 8), material);
}
function ropeSpan(map) {
  const own = map.clone();
  own.needsUpdate = true;
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 8, 1, true).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ map: own, roughness: 0.85, emissive: 0x3a1c08 }));
  return { mesh, span: (from, to) => ((mesh.position.y = from), (mesh.scale.y = Math.max(0.01, to - from)), own.repeat.set(1, (to - from) / 0.09)) };
}

export function climber(phone) {
  const group = new THREE.Group(), body = new THREE.Group(), map = braid();
  // one hand on the rope above, the other holds the tail at the hip; the knees are drawn up, the feet apart
  const suit = astronaut({ hands: [[-0.03, 1.55, BACK - 0.03], [0.27, 0.92, 0.2]], elbows: [[-0.4, 1.3, 0.2], [0.45, 1.12, -0.02]], knees: [[-0.19, 0.7, 0.34], [0.2, 0.62, 0.38]], feet: [[-0.23, 0.22, 0.2], [0.25, 0.14, 0.27]], step: phone ? 0.026 : 0.018 });
  body.add(suit);
  body.position.z = -BACK;
  group.add(body);

  const webbing = new THREE.MeshStandardMaterial({ color: 0x1d2128, roughness: 0.9 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xb8bec8, roughness: 0.32, metalness: 0.9 });
  const orange = new THREE.MeshStandardMaterial({ color: 0xc8581a, roughness: 0.6 });
  const strap = (points, wide = 0.022) => {
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => V(...p))), 32, wide, 6), webbing);
    body.add(mesh);
  };
  // the belt round the hips, a loop round each thigh, two straps over the shoulders: all meet at the ring in front
  const ring = [0, 1.04, 0.22];
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.028, 8, 48), webbing);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1, 0.88, 1);
  belt.position.set(0, 1.0, 0);
  body.add(belt);
  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.022, 8, 32), webbing);
    loop.position.set(s * 0.15, 0.82, 0.14);
    loop.rotation.x = Math.PI / 2 - 0.75; // (square to the raised thigh)
    body.add(loop);
    strap([[s * 0.13, 0.9, 0.2], [s * 0.07, 0.98, 0.22], ring]);
    strap([ring, [s * 0.11, 1.2, 0.26], [s * 0.19, 1.42, 0.2], [s * 0.2, 1.58, 0], [s * 0.17, 1.5, -0.2]], 0.019);
  }
  // the locking hook and the descender
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.009, 10, 28), metal);
  hook.position.set(0, 1.07, 0.27);
  hook.rotation.y = Math.PI / 2;
  const device = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.15, 0.05), metal);
  device.position.set(0, 1.14, BACK);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.11, 0.03), orange);
  lever.position.set(0.055, 1.15, BACK);
  lever.rotation.z = -0.5;
  const link = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.09, 8), metal);
  link.position.set(0, 1.08, 0.31);
  link.rotation.x = Math.PI / 2;
  for (const m of [hook, device, lever, link]) body.add(m);

  // the rope: taut above, out of the descender through the lower hand, and hanging free below
  const above = ropeSpan(map), below = ropeSpan(map);
  const lead = ropeThrough([[0, 1.07, 0], [0.04, 0.96, -0.02], [0.2, 0.9, -0.14], [0.27, 0.92, 0.2 - BACK], [0.2, 0.75, -0.1], [0.04, 0.45, -0.02], [0, 0.2, 0]], new THREE.MeshStandardMaterial({ map, roughness: 0.85, emissive: 0x3a1c08 }));
  map.repeat.set(1, 14);
  group.add(above.mesh, lead, below.mesh);
  group.traverse((o) => o.isMesh && (o.castShadow = true));

  // a little light of his own lamps on the suit, so that he is more than a dot up there
  const glow = new THREE.PointLight(0xdfe9ff, 0.9, 3.4, 1.6);
  glow.position.set(0.5, 1.75, 0.5);
  group.add(glow);

  // y: where the soles are now; top: where the rope is fastened; floor: what lies under the rope
  const hang = (y, top, floor) => {
    group.position.y = y;
    above.span(1.14, top - y);
    below.span(floor - y, 0.2);
  };
  return { group, hang };
}

// the arm that holds the rope: a small lattice beam from the ground at the edge out over the shaft, with its feet in the dust
export function boom(from, to) {
  const group = new THREE.Group(), steel = new THREE.MeshBasicMaterial({ color: 0x8d929a }), dark = new THREE.MeshBasicMaterial({ color: 0x4a4e55 });
  const rod = (a, b, r, mat) => {
    const way = V(...b).sub(V(...a)), mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, way.length(), 7), mat);
    mesh.position.set(...a).addScaledVector(way, 0.5);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), way.normalize());
    group.add(mesh);
  };
  const a = V(...from), b = V(...to), side = V(0, 1, 0).cross(b.clone().sub(a)).normalize().multiplyScalar(0.45), up = V(0, 0.55, 0);
  const at = (t, s) => a.clone().lerp(b, t).addScaledVector(side, s).add(Math.abs(s) ? V(0, 0, 0) : up).toArray();
  for (const s of [-1, 1, 0]) rod(at(0, s), at(1, s), 0.07, s ? steel : dark);
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    rod(at(t, -1), at(t, 1), 0.035, steel);
    for (const s of [-1, 1]) rod(at(t, s), at(Math.min(1, t + 0.05), 0), 0.03, steel);
  }
  for (const s of [-1, 1]) rod([from[0] + side.x * s * 2.4, from[1] - 1.2, from[2] + side.z * s * 2.4], at(0.12, s), 0.09, dark);
  rod(at(1, 0), to, 0.09, dark); // (the roller the rope runs over)
  return group;
}
