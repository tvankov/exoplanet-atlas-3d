// The pit that leads into the cave on the Moon, as fine rock: the shaft with its beds of basalt and its broken blocks, the funnel of
// rubble at its mouth and the cratered ground round it. Plain arrays, no drawing here. All of it grows out of the rim of the hole in
// the roof of the cave, so there is no gap anywhere.

const smooth = (t, a, b) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const chance = (i, j) => {
  const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

// the edges of the rim, one after the other round the hole: the numbers of its points
export function rimLoop(edges) {
  const next = new Map(edges.map(([a, b]) => [a, b]));
  const loop = [edges[0][0]];
  for (let i = next.get(loop[0]); i !== loop[0] && loop.length <= edges.length; i = next.get(i)) loop.push(i);
  return loop;
}

// fine columns along the rim: every edge cut into `parts` pieces. Each column starts on the edge itself.
export function rimColumns(positions, loop, parts) {
  const columns = [];
  loop.forEach((a, n) => {
    const b = loop[(n + 1) % loop.length];
    for (let k = 0; k < parts; k++) {
      const t = k / parts;
      columns.push([0, 1, 2].map((c) => positions[a * 3 + c] * (1 - t) + positions[b * 3 + c] * t));
    }
  });
  return columns;
}

// how far the rock stands out (-) or back (+) at the angle a and the height y: beds one upon the other, each broken into blocks
function relief(a, y, noise) {
  const x = Math.cos(a) * 10, z = Math.sin(a) * 10;
  const f = y / 1.25 + noise(x / 4, z / 4) * 1.3, bed = Math.floor(f), in_ = f - bed;
  const layer = (b) => (chance(b, 7) - 0.5) * 1.5;
  const joints = (b) => {
    const count = 26 + Math.floor(chance(b, 3) * 18), u = ((a / (Math.PI * 2) + 1.5) % 1) * count + noise(x + b, z - b) * 0.7;
    const i = Math.floor(u), s = u - i, wrap = (v) => ((v % count) + count) % count;
    const from = chance(wrap(i), b) - 0.5, to = chance(wrap(i + 1), b) - 0.5;
    return { out: (from + (to - from) * smooth(s, 0.82, 1)) * 0.9, crack: smooth(s, 0.9, 0.97) * (1 - smooth(s, 0.97, 1)) };
  };
  const low = joints(bed), high = joints(bed + 1), k = smooth(in_, 0.86, 1);
  const rough = (noise(x * 1.7 + y * 1.3, z * 1.7 - y * 1.9) - 0.5) * 0.42 + (noise(x * 4.3 - y * 3.7, z * 4.3 + y * 4.1) - 0.5) * 0.16;
  const seam = smooth(in_, 0.8, 0.9) * (1 - smooth(in_, 0.95, 1));
  return {
    out: layer(bed) * (1 - k) + layer(bed + 1) * k + low.out * (1 - k) + high.out * k + rough + seam * 0.35 + low.crack * 0.3,
    dark: Math.max(seam, low.crack),
    bed,
  };
}

// the directions the surface of such a grid faces: smooth over the neighbours, but sharp where the rock breaks (reckoned from the
// grid itself, far quicker than searching out the shared corners afterwards)
function normalsOf(grid, corners, sharpTo) {
  const columns = grid.length, rows = grid[0].length - 1, faces = new Float32Array(columns * rows * 6), sums = new Float32Array(columns * (rows + 1) * 3);
  for (let f = 0; f < corners.length; f++) {
    const [p, q, r] = corners[f].map(([i, j]) => grid[i][j]);
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    faces.set(n, f * 3);
    for (const [i, j] of corners[f]) for (let c = 0; c < 3; c++) sums[(i * (rows + 1) + j) * 3 + c] += n[c];
  }
  const normals = new Float32Array(corners.length * 9);
  for (let f = 0; f < corners.length; f++) {
    const fx = faces[f * 3], fy = faces[f * 3 + 1], fz = faces[f * 3 + 2], fl = Math.hypot(fx, fy, fz) || 1;
    corners[f].forEach(([i, j], k) => {
      const at = (i * (rows + 1) + j) * 3, x = sums[at], y = sums[at + 1], z = sums[at + 2], l = Math.hypot(x, y, z) || 1;
      // (a face without any size has no direction of its own; and far out the ground has no sharp breaks)
      const flat = fl > 1e-4 && (sharpTo === undefined || j <= sharpTo) && (x * fx + y * fy + z * fz) / (l * fl) < 0.55;
      normals.set(flat ? [fx / fl, fy / fl, fz / fl] : [x / l, y / l, z / l], (f * 3 + k) * 3);
    });
  }
  return normals;
}

// a grid of points (columns round the hole, rows from `0` outwards) as triangles, three corners each, turned like the roof
function triangles(grid, shade, sharp = true, sharpTo) {
  const columns = grid.length, rows = grid[0].length - 1;
  const positions = new Float32Array(columns * rows * 18), colours = new Float32Array(columns * rows * 18);
  let n = 0;
  const corners = [];
  let face = [];
  const put = (i, j) => {
    face.push([i, j]);
    if (face.length === 3) corners.push(face), (face = []);
    positions.set(grid[i][j], n);
    colours.set(shade[i][j], n);
    n += 3;
  };
  for (let i = 0; i < columns; i++) {
    const o = (i + 1) % columns;
    for (let j = 0; j < rows; j++) put(o, j), put(i, j), put(i, j + 1), put(o, j), put(i, j + 1), put(o, j + 1);
  }
  return { positions, colours, normals: sharp ? normalsOf(grid, corners, sharpTo) : null };
}

// The rim is ragged and runs back on itself here and there; carried on like that, the columns would cross each other. So on the way up
// each column turns to its even place round the hole.
function evenAngles(columns, cx, cz) {
  const turn = (v) => Math.atan2(Math.sin(v), Math.cos(v));
  const own = columns.map(([x, , z]) => Math.atan2(z - cz, x - cx));
  const way = Math.sign(own.reduce((sum, a, i) => sum + turn(own[(i + 1) % own.length] - a), 0)) || 1;
  const step = (way * Math.PI * 2) / own.length;
  const shift = Math.atan2(own.reduce((s, a, i) => s + Math.sin(a - step * i), 0), own.reduce((s, a, i) => s + Math.cos(a - step * i), 0));
  return own.map((a, i) => ({ own: a, turn: turn(shift + step * i - a) }));
}

// the wall of the shaft from the rim of the roof up to the lower edge of the funnel
export function shaftRock(columns, { cx, cz, top, rows, noise }) {
  const grid = [], shade = [], sun = [], mouth = [];
  const angles = evenAngles(columns, cx, cz);
  for (const [n, [px, py, pz]] of columns.entries()) {
    const r0 = Math.hypot(px - cx, pz - cz);
    let a = angles[n].own;
    const points = [], colours = [], lights = [];
    for (let j = 0; j <= rows; j++) {
      const t = j / rows, y = py + (top - py) * t;
      a = angles[n].own + angles[n].turn * smooth(t, 0, 0.6);
      const rock = relief(a, y, noise), take = smooth(t, 0, 0.16);
      const r = r0 + (11.2 - r0) * smooth(t, 0, 0.6) + rock.out * take;
      points.push(j === 0 ? [px, py, pz] : [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]);
      const tone = (0.34 + chance(rock.bed, 11) * 0.5 + noise(a * 40, y * 2.3) * 0.28) * (1 - rock.dark * 0.7 * take), warm = chance(rock.bed, 19);
      colours.push([tone * (0.94 + warm * 0.12), tone * 0.9, tone * (0.9 - warm * 0.14)]);
      // the Sun falls on one side of the shaft, the higher the brighter; what stands out catches it
      lights.push(Math.max(0, -Math.cos(a - 0.5)) ** 2 * smooth(y, top - 9, top) * (2.4 - rock.out * 0.9) * (1 - rock.dark) + smooth(y, top - 5, top) * 0.16);
    }
    grid.push(points), shade.push(colours), sun.push(lights.map((v) => [Math.max(0, v), 0, 0]));
    mouth.push({ a, r: Math.hypot(points[rows][0] - cx, points[rows][2] - cz), point: points[rows] });
  }
  const wall = triangles(grid, shade), lit = triangles(grid, sun, false).colours;
  return { positions: wall.positions, colours: wall.colours, normals: wall.normals, sun: lit.filter((_, i) => i % 3 === 0), mouth };
}

// the ground: from the lower edge of the funnel (the mouth of the shaft) up over its broken slope and out to the horizon.
// height(a, d): how high it lies at the angle a, d metres outside the mouth
export function groundAbove(mouth, { cx, cz, top, depth, wide, reach, rows, noise, craters }) {
  const plain = (x, z) => {
    let h = (noise(x / 23, z / 23) - 0.5) * 3 + (noise(x / 6, z / 6) - 0.5) * 0.9 + (noise(x / 1.4, z / 1.4) - 0.5) * 0.22;
    for (const c of craters) {
      const d = Math.hypot(x - c.x, z - c.z) / c.r;
      if (d < 1.7) h += c.r * 0.17 * (d < 1 ? d * d * 1.45 - 1 : 0.45 * ((1.7 - d) / 0.7) ** 2);
    }
    return h;
  };
  const place = (column, d) => {
    const { a, r, point } = column, k = Math.min(1, d / wide), x = cx + Math.cos(a) * (r + d), z = cz + Math.sin(a) * (r + d);
    if (d === 0) return { at: point, dark: 0 };
    // the slope of the funnel: rock beds peek out of the rubble
    const rock = relief(a, top - depth + k * depth * 2.2, noise), edge = smooth(k, 0, 0.06) * (1 - smooth(k, 0.6, 1));
    const rise = point[1] + (top - point[1]) * (1 - (1 - k) ** 1.7), out = rock.out * 0.8 * edge;
    const y = rise + plain(x, z) * smooth(d, wide * 0.5, wide * 1.8) + (noise(x * 1.3, z * 1.3) - 0.5) * 0.45 * edge - out * 0.35;
    return { at: [x + Math.cos(a) * out, y, z + Math.sin(a) * out], dark: rock.dark * edge };
  };
  const grid = [], shade = [];
  for (const column of mouth) {
    const points = [], colours = [];
    for (let j = 0; j <= rows; j++) {
      // (close rows on the funnel, wide ones far out)
      const half = rows * 0.5, d = j <= half ? (j / half) * wide : wide + ((j - half) / half) ** 2.3 * reach;
      const p = place(column, d);
      points.push(p.at);
      const tone = (1 - p.dark * 0.6) * (d < wide * 0.55 ? 0.62 + noise(column.a * 30, d * 1.7) * 0.3 : 1);
      colours.push([tone, tone, tone]);
    }
    grid.push(points), shade.push(colours);
  }
  return { ...triangles(grid, shade, true, rows / 2), plain };
}
