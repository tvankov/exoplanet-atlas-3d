// A farm of the 1830s: a log house and a log barn, a rail fence. Every log, shingle and stone is its own piece.
import * as THREE from "three";
import { V, rand, parts } from "./kit.js";
import { flare } from "./film.js";

// painted surfaces: the picture wraps round at its edges, so that no seam shows
function painted(w, h, seed, draw) {
  const c = document.createElement("canvas");
  c.width = w, c.height = h;
  draw(c.getContext("2d"), rand(seed), w, h);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace, map.wrapS = map.wrapT = THREE.RepeatWrapping, map.anisotropy = 8;
  return map;
}
// weathered wood: grain along the picture, cracks, knots
const weathered = (seed, [R, G, B]) => painted(512, 1024, seed, (g, r, w, h) => {
  const tone = (k, a) => `rgba(${R + k},${G + k * 0.85},${B + k * 0.7},${a})`;
  g.fillStyle = tone(0, 1), g.fillRect(0, 0, w, h);
  const over = (x, y, draw) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) draw(x + dx, y + dy); };
  for (let i = 0; i < 90; i++) { const k = (r() - 0.5) * 60, x = r() * w, y = r() * h, a = 14 + r() * 50, b = 60 + r() * 200; over(x, y, (px, py) => { g.fillStyle = tone(k, 0.22), g.beginPath(), g.ellipse(px, py, a, b, 0, 0, 7), g.fill(); }); }
  for (let i = 0; i < 5200; i++) { const k = (r() - 0.5) * 90, x = r() * w, y = r() * h, a = 1 + r() * 2.2, b = 8 + r() * 70; g.fillStyle = tone(k, 0.45); over(x, y, (px, py) => g.fillRect(px, py, a, b)); }
  for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, b = 30 + r() * 220, bend = (r() - 0.5) * 9, wide = 0.8 + r() * 2.4; over(x, y, (px, py) => { g.strokeStyle = "rgba(14,9,5,0.85)", g.lineWidth = wide, g.beginPath(), g.moveTo(px, py), g.quadraticCurveTo(px + bend, py + b / 2, px + bend * 0.3, py + b), g.stroke(); }); }
  for (let i = 0; i < 16; i++) { const x = r() * w, y = r() * h, a = 5 + r() * 12; over(x, y, (px, py) => { for (let k = 4; k > 0; k--) g.strokeStyle = tone(-20 - k * 6, 0.8), g.lineWidth = 2, g.beginPath(), g.ellipse(px, py, (a * k) / 4, (a * k) / 2, 0, 0, 7), g.stroke(); }); }
});
// the sawn end of a log: rings and the cracks of drying
const rings = () => painted(256, 256, 23, (g, r) => {
  g.fillStyle = "#8a6e4c", g.fillRect(0, 0, 256, 256);
  for (let k = 120; k > 4; k -= 5 + r() * 5) g.strokeStyle = `rgba(52,34,18,${0.3 + r() * 0.5})`, g.lineWidth = 1 + r() * 2.5, g.beginPath(), g.ellipse(128 + (r() - 0.5) * 5, 128 + (r() - 0.5) * 5, k, k * (0.93 + r() * 0.08), 0, 0, 7), g.stroke();
  for (let i = 0; i < 9; i++) { const a = r() * 6.3, len = 30 + r() * 95; g.strokeStyle = "rgba(20,12,6,0.85)", g.lineWidth = 1 + r() * 3, g.beginPath(), g.moveTo(128, 128), g.lineTo(128 + Math.cos(a) * len, 128 + Math.sin(a) * len), g.stroke(); }
  g.strokeStyle = "#35251a", g.lineWidth = 16, g.beginPath(), g.arc(128, 128, 122, 0, 7), g.stroke();
});
const speckled = (seed, base) => painted(256, 256, seed, (g, r, w, h) => {
  g.fillStyle = base, g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3400; i++) { const t = r() < 0.5 ? 0 : 255, a = 0.05 + r() * 0.16, x = r() * w, y = r() * h, s = 1 + r() ** 3 * 9; g.fillStyle = `rgba(${t},${t},${t},${a})`; for (const dx of [-w, 0]) for (const dy of [-h, 0]) g.fillRect(x + dx, y + dy, s, s); }
});
// a lit window seen from outside: the hearth below, a curtain at the sides
const hearth = () => painted(128, 160, 5, (g) => {
  const glow = g.createRadialGradient(72, 130, 8, 64, 90, 120);
  glow.addColorStop(0, "#ffd58a"), glow.addColorStop(0.45, "#d9822f"), glow.addColorStop(1, "#4a2008");
  g.fillStyle = glow, g.fillRect(0, 0, 128, 160);
  for (const [a, b] of [[0, 30], [128, 98]]) g.fillStyle = "rgba(60,22,12,0.75)", g.beginPath(), g.moveTo(a, 0), g.quadraticCurveTo(b, 40, a, 120), g.fill();
});

export function farm(scene, height, x, z) {
  const random = rand(1832), g = new THREE.Group(), p = parts(g);
  const made = (map, o = {}) => new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 3, roughness: 0.93, ...o });
  const bark = made(weathered(11, [96, 72, 50])), end = made(rings()), plank = made(weathered(12, [104, 84, 62])), oak = made(weathered(13, [78, 54, 36]));
  const rock = made(speckled(31, "#7d766c"), { color: 0xffffff }), clay = made(speckled(32, "#958873")), dark = new THREE.MeshStandardMaterial({ color: 0x14100d, roughness: 1 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x24242a, roughness: 0.55, metalness: 0.7 }), pane = new THREE.MeshBasicMaterial({ map: hearth() });
  const seat = new THREE.Object3D(), tint = new THREE.Color(), top = V(0, 0, 0);

  // a round log, never quite straight, its ends showing the rings
  const log = (a, b, r) => {
    const way = V(...b).sub(V(...a)), long = way.length(), shape = new THREE.CylinderGeometry(r * (0.93 + random() * 0.1), r, long, 14, Math.max(2, Math.round(long * 3)));
    const at = shape.attributes.position, uv = shape.attributes.uv, turn = random(), slide = random();
    for (let i = 0; i < at.count; i++) {
      const y = at.getY(i), bend = Math.sin((y / long) * 7 + turn * 9) * 0.012 + Math.sin(y * 5.3 + slide * 20) * 0.006;
      at.setX(i, at.getX(i) + bend), at.setZ(i, at.getZ(i) - bend * 0.7);
    }
    const sides = shape.groups[0].count; // (only the bark is stretched along the log, the ends keep their rings whole)
    const seen = new Set();
    for (let i = 0; i < sides; i++) { const n = shape.index.getX(i); if (!seen.has(n)) seen.add(n), uv.setXY(n, uv.getX(n) + turn, uv.getY(n) * (long / 2.6) + slide); }
    shape.computeVertexNormals();
    const mesh = p.add(shape, [bark, end, end], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), way.normalize());
    return mesh;
  };
  // a sawn board: its own piece of the picture, so that no two look alike
  const board = (w, h, d, material, at, turn) => {
    const shape = new THREE.BoxGeometry(w, h, d), uv = shape.attributes.uv, u = random(), v = random(), long = Math.max(w, h, d);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.3 + u, uv.getY(i) * Math.min(1, long / 2.4) + v);
    return p.add(shape, material, at, turn);
  };
  // field stones, no two the same
  const stones = [];
  const stone = (at, size) => stones.push([at, size, [random() * 0.3 - 0.15, random() * 6.3, random() * 0.3 - 0.15], 0.6 + random() * 0.6]);
  const shingles = [];

  const house = (dx, dz, w, d, h, home) => {
    const around = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((k) => height(x + dx + (i * w) / 2, z + dz + (k * d) / 2)));
    const low = Math.min(...around) - 0.25, sill = Math.max(...around) + 0.12, eave = sill + h, rise = d * 0.44;
    // the footing of stones, from under the ground up to the first log
    board(w - 0.15, sill - low, d - 0.15, dark, [dx, (sill + low) / 2, dz]);
    for (let y = low + 0.14; y < sill + 0.02; y += 0.2) {
      for (let u = -w / 2; u <= w / 2; u += 0.36) for (const s of [-1, 1]) stone([dx + u + random() * 0.08, y, dz + (s * d) / 2], [0.23, 0.13, 0.19]);
      for (let u = -d / 2; u <= d / 2; u += 0.36) for (const s of [-1, 1]) stone([dx + (s * w) / 2, y, dz + u + random() * 0.08], [0.19, 0.13, 0.23]);
    }
    // the openings in the front wall: [from, to, lower, upper]
    const gaps = home ? [[-0.58, 0.58, -1, 2.08], [-2.62, -1.62, 0.86, 1.98], [1.62, 2.62, 0.86, 1.98]] : [[-1.35, 1.35, -1, 2.45]];
    for (let k = 0; k * 0.29 < h - 0.1; k++) {
      const y = sill + 0.15 + k * 0.29, own = () => 0.148 + random() * 0.018;
      let from = -w / 2 - 0.28;
      for (const [a, b] of gaps.filter((o) => y - sill > o[2] - 0.08 && y - sill < o[3] + 0.08).sort((m, n) => m[0] - n[0])) log([dx + from, y, dz + d / 2], [dx + a, y, dz + d / 2], own()), (from = b);
      log([dx + from, y, dz + d / 2], [dx + w / 2 + 0.22 + random() * 0.14, y, dz + d / 2], own());
      log([dx - w / 2 - 0.22 - random() * 0.14, y, dz - d / 2], [dx + w / 2 + 0.22 + random() * 0.14, y, dz - d / 2], own());
      for (const s of [-1, 1]) log([dx + (s * w) / 2, y + 0.14, dz - d / 2 - 0.22 - random() * 0.14], [dx + (s * w) / 2, y + 0.14, dz + d / 2 + 0.22 + random() * 0.14], own());
    }
    // clay between the logs, dark within
    let from = -w / 2;
    for (const [a, b, lo, hi] of [...gaps].sort((m, n) => m[0] - n[0])) {
      board(a - from, h, 0.1, clay, [dx + (from + a) / 2, sill + h / 2, dz + d / 2 - 0.07]);
      board(b - a, h - hi, 0.1, clay, [dx + (a + b) / 2, sill + (h + hi) / 2, dz + d / 2 - 0.07]);
      if (lo > 0) board(b - a, lo, 0.1, clay, [dx + (a + b) / 2, sill + lo / 2, dz + d / 2 - 0.07]);
      from = b;
    }
    board(w / 2 - from, h, 0.1, clay, [dx + (from + w / 2) / 2, sill + h / 2, dz + d / 2 - 0.07]);
    board(w, h, 0.1, clay, [dx, sill + h / 2, dz - d / 2 + 0.07]);
    for (const s of [-1, 1]) board(0.1, h, d, clay, [dx + s * (w / 2 - 0.07), sill + h / 2, dz]);
    // gables of upright boards
    for (let u = -d / 2 + 0.1; u < d / 2; u += 0.21) for (const s of [-1, 1]) {
      const tall = rise * (1 - Math.abs(u) / (d / 2)) + 0.12;
      board(0.07, tall, 0.195, plank, [dx + s * (w / 2 + (Math.round(u * 40) % 2) * 0.012), eave - 0.1 + tall / 2, dz + u]);
    }
    // the roof: boards, rafter ends and shingles laid row over row
    const tilt = Math.atan2(rise, d / 2), over = 0.5, slope = Math.hypot(d / 2 + over, rise + over * Math.tan(tilt)), wide = w + 1;
    for (const s of [-1, 1]) {
      const foot = V(dx, eave - over * Math.tan(tilt), dz + s * (d / 2 + over)), up = V(0, Math.sin(tilt), -s * Math.cos(tilt)), out = V(0, Math.cos(tilt), s * Math.sin(tilt));
      const mid = foot.clone().addScaledVector(up, slope / 2);
      board(wide, 0.06, slope, dark, [mid.x, mid.y, mid.z], [s * tilt, 0, 0]);
      for (let row = 0; row * 0.19 < slope - 0.1; row++) for (let u = -wide / 2 + (row % 2) * 0.1; u < wide / 2 - 0.05; ) {
        const own = 0.15 + random() * 0.14, at = foot.clone().addScaledVector(up, row * 0.19 + 0.17 + random() * 0.03).addScaledVector(out, 0.052);
        at.x += u + own / 2;
        shingles.push([at, own - 0.012, s * (tilt - 0.085 - random() * 0.03), random()]);
        u += own;
      }
      for (let u = -w / 2; u <= w / 2; u += w / 9) board(0.09, 0.12, 0.55, oak, [dx + u, eave - 0.14, dz + s * (d / 2 + 0.28)], [s * tilt, 0, 0]);
      for (const e of [-1, 1]) board(0.06, 0.16, slope, oak, [mid.x + (e * wide) / 2, mid.y - 0.02, mid.z], [s * tilt, 0, 0]);
    }
    board(wide, 0.11, 0.2, oak, [dx, eave + rise + 0.07, dz]);
    const front = dz + d / 2;
    if (!home) {
      // the barn door of broad planks, braced
      for (let u = -1.23; u < 1.3; u += 0.246) board(0.235, 2.4, 0.07, plank, [dx + u, sill + 1.2, front]);
      for (const y of [0.45, 1.95]) board(2.6, 0.17, 0.06, oak, [dx, sill + y, front + 0.06]);
      board(2.9, 0.17, 0.06, oak, [dx, sill + 1.2, front + 0.06], [0, 0, 0.55]);
      return;
    }
    // windows: a deep frame, six small panes, shutters thrown back
    for (const u of [-2.12, 2.12]) {
      const wx = dx + u, wy = sill + 1.42;
      p.add(new THREE.PlaneGeometry(0.84, 0.98), pane, [wx, wy, front + 0.0]);
      for (const e of [-1, 1]) board(0.1, 1.2, 0.26, oak, [wx + e * 0.47, wy, front + 0.04]), board(1.06, 0.1, 0.26, oak, [wx, wy + e * 0.54, front + 0.04]);
      board(1.2, 0.07, 0.34, oak, [wx, wy - 0.61, front + 0.08]);
      board(0.035, 0.98, 0.04, oak, [wx, wy, front + 0.03]);
      for (const e of [-0.16, 0.16]) board(0.84, 0.035, 0.04, oak, [wx, wy + e, front + 0.03]);
      for (const e of [-1, 1]) {
        for (let k = 0; k < 3; k++) board(0.15, 1.04, 0.045, plank, [wx + e * (0.61 + k * 0.155), wy, front + 0.2]);
        for (const y of [-0.32, 0.32]) board(0.48, 0.09, 0.03, oak, [wx + e * 0.765, wy + y, front + 0.235]);
      }
    }
    // the door: upright planks on iron hinges, a sliver of light at its side
    for (let u = -0.4; u < 0.5; u += 0.2) board(0.19, 2.02, 0.07, plank, [dx + u - 0.01, sill + 1.03, front + 0.02]);
    for (const e of [-1, 1]) board(0.12, 2.14, 0.28, oak, [dx + e * 0.58, sill + 1.07, front + 0.04]);
    board(1.28, 0.14, 0.28, oak, [dx, sill + 2.13, front + 0.04]);
    for (const y of [0.45, 1.6]) board(0.66, 0.055, 0.02, iron, [dx - 0.15, sill + y, front + 0.065]);
    p.add(new THREE.TorusGeometry(0.05, 0.012, 8, 20), iron, [dx + 0.33, sill + 1.0, front + 0.085]);
    p.add(new THREE.PlaneGeometry(0.022, 1.98), pane, [dx + 0.5, sill + 1.0, front + 0.06]);
    // the porch: a floor of planks on stones, posts, its own roof of shingles
    const deep = 1.5, edge = front + deep;
    for (let u = -w / 2; u < w / 2; u += 0.24) board(0.228, 0.07, deep, plank, [dx + u + 0.12, sill - 0.035, front + deep / 2]);
    board(w, 0.14, 0.1, oak, [dx, sill - 0.11, edge - 0.02]);
    for (const u of [-w / 2 + 0.1, -1.25, 1.25, w / 2 - 0.1]) {
      for (let y = low + 0.14; y < sill - 0.1; y += 0.2) stone([dx + u, y, edge - 0.1], [0.19, 0.13, 0.17]);
      log([dx + u, sill - 0.02, edge - 0.1], [dx + u, sill + 2.14, edge - 0.1], 0.075);
    }
    log([dx - w / 2 - 0.3, sill + 2.2, edge - 0.1], [dx + w / 2 + 0.3, sill + 2.2, edge - 0.1], 0.085);
    const low_ = V(dx, sill + 2.22, edge + 0.22), high = V(dx, eave - 0.06, front + 0.12), run = high.clone().sub(low_), lean = Math.atan2(run.y, -run.z);
    const half = low_.clone().addScaledVector(run, 0.5);
    board(w + 0.8, 0.05, run.length(), dark, [half.x, half.y, half.z], [lean, 0, 0]);
    for (let row = 0; row * 0.19 < run.length() - 0.1; row++) for (let u = -w / 2 - 0.4 + (row % 2) * 0.1; u < w / 2 + 0.34; ) {
      const own = 0.15 + random() * 0.14, at = low_.clone().addScaledVector(run, (row * 0.19 + 0.15) / run.length());
      at.x += u + own / 2, at.y += 0.05;
      shingles.push([at, own - 0.012, lean - 0.09, random()]);
      u += own;
    }
    // two steps of flat stone down to the yard
    for (let k = 0; k < 2; k++) { const y = height(x + dx, z + edge + 0.25 + k * 0.4); board(1.5 - k * 0.2, Math.max(0.12, sill - 0.2 - k * 0.2 - y + 0.2), 0.4, rock, [dx, (sill - 0.2 - k * 0.2 + y - 0.2) / 2, edge + 0.22 + k * 0.4]); }
    // a lantern by the door
    const lx = dx + 0.92, ly = sill + 1.62, lz = front + 0.32;
    board(0.03, 0.03, 0.18, iron, [lx, ly + 0.2, lz - 0.09]);
    p.add(new THREE.CylinderGeometry(0.052, 0.062, 0.17, 6), new THREE.MeshBasicMaterial({ color: 0xffc068 }), [lx, ly, lz]);
    for (const e of [-0.1, 0.1]) p.add(new THREE.ConeGeometry(0.09, 0.05, 6), iron, [lx, ly + e, lz], e < 0 ? [Math.PI, 0, 0] : undefined);
    const glare = flare(0.75, 0xffa850, 1.1);
    glare.position.set(lx, ly, lz + 0.05), g.add(glare);
    for (const [at, power, far] of [[[lx, ly, lz + 0.35], 9, 14], [[dx - 1.4, sill + 1.4, edge + 1.3], 14, 22]]) {
      const warm = new THREE.PointLight(0xffa850, power, far, 1.7);
      warm.position.set(...at), g.add(warm);
    }
    // the chimney of field stones against the gable, broad at the hearth, narrow above the ridge
    const cx = dx + w / 2 + 0.5, crown = eave + rise + 0.75;
    for (let y = low + 0.15, row = 0; y < crown; y += 0.23, row++) {
      const t = Math.min(1, Math.max(0, (y - sill - 1.3) / 1.1)), bw = 1.5 - t * 0.8, bd = 0.8 - t * 0.18;
      board(bd - 0.1, 0.24, bw - 0.1, clay, [cx - (t * 0.1), y, dz]);
      for (let u = -bw / 2 + 0.13 + random() * 0.12; u < bw / 2 - 0.02; u += 0.27 + random() * 0.14) stone([cx - t * 0.1 + bd / 2 - 0.05, y + (random() - 0.5) * 0.07, dz + u], [0.09, 0.1 + random() * 0.05, 0.14 + random() * 0.08]);
      for (const s of [-1, 1]) for (let u = -bd / 2 + 0.14; u < bd / 2 - 0.05; u += 0.27 + random() * 0.14) stone([cx - t * 0.1 + u, y + (random() - 0.5) * 0.07, dz + s * (bw / 2 - 0.05)], [0.14 + random() * 0.08, 0.1 + random() * 0.05, 0.09]);
    }
    board(0.72, 0.09, 0.82, rock, [cx - 0.1, crown + 0.08, dz]);
    top.set(x + cx - 0.1, crown + 0.2, z + dz);
  };
  house(0, 0, 7.2, 5.2, 2.65, true), house(-13, -4, 8, 7.5, 3.4, false);

  // by the house: the woodpile, a water butt, the chopping block with the axe in it
  const ground = (u, v) => height(x + u, z + v);
  for (let k = 0; k < 4; k++) for (let i = 0; i < 9 - k; i++) { const u = -6.3 + i * 0.23 + k * 0.115, y = ground(-5.4, 1.6) + 0.09 + k * 0.195; log([u, y, 1.3 + random() * 0.08], [u, y, 1.95 + random() * 0.08], 0.108); }
  const by = ground(4.5, 2.2);
  log([4.5, by - 0.05, 2.2], [4.5, by + 0.85, 2.2], 0.34);
  for (const h of [0.18, 0.68]) p.add(new THREE.TorusGeometry(0.355, 0.018, 8, 32), iron, [4.5, by + h, 2.2], [Math.PI / 2, 0, 0]);
  const cy = ground(-3.6, 4.6);
  log([-3.6, cy - 0.05, 4.6], [-3.6, cy + 0.45, 4.6], 0.26);
  p.rod([-3.6, cy + 0.52, 4.6], [-3.12, cy + 0.95, 4.72], 0.025, oak);
  board(0.2, 0.13, 0.035, iron, [-3.63, cy + 0.5, 4.6], [0, 0, 0.73]);

  // all the stones and shingles at once
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 1), rock, stones.length);
  stones.forEach(([at, size, turn, shade], i) => {
    seat.position.set(...at), seat.rotation.set(...turn), seat.scale.set(...size), seat.updateMatrix();
    rocks.setMatrixAt(i, seat.matrix), rocks.setColorAt(i, tint.setRGB(shade, shade * (0.9 + (i % 5) * 0.025), shade * (0.82 + (i % 7) * 0.03)));
  });
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.026, 0.4), made(weathered(14, [92, 78, 66]), { color: 0xffffff }), shingles.length);
  shingles.forEach(([at, w, tilt, shade], i) => {
    seat.position.copy(at), seat.rotation.set(tilt, (shade - 0.5) * 0.05, 0), seat.scale.set(w, 1, 1), seat.updateMatrix();
    const k = 0.62 + shade * 0.55;
    tiles.setMatrixAt(i, seat.matrix), tiles.setColorAt(i, tint.setRGB(k, k * 0.98, k * (shade > 0.85 ? 1.15 : 0.95))); // (here and there hoar frost)
  });
  for (const mesh of [rocks, tiles]) mesh.castShadow = mesh.receiveShadow = true, mesh.frustumCulled = false, g.add(mesh);
  g.position.set(x, 0, z);
  scene.add(g);
  // the rail fence
  for (let i = 0; i < 26; i++) {
    const at = (k) => [x - 22 + k * 2.1, z + 7 + Math.sin(k * 0.4) * 0.6], [fx, fz] = at(i), [nx, nz] = at(i + 1), a = height(fx, fz), b = height(nx, nz);
    const q = parts(scene);
    q.cyl(0.065, 0.085, 1.45, oak, [fx, a + 0.45, fz], [(random() - 0.5) * 0.08, random() * 6, (random() - 0.5) * 0.08], 7);
    for (const h of [0.45, 0.85]) q.rod([fx, a + h + (random() - 0.5) * 0.05, fz], [nx, b + h + (random() - 0.5) * 0.05, nz], 0.05, oak);
  }
  return top;
}
