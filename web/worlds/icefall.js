// How towers of ice come down. Worked out once, step by step, before the scene begins, and then only played back:
// every tower is made of pieces that fit together. It gives way at its foot and leans over. A tall thing that topples cannot
// turn as fast at its top as at its foot, so it snaps in the middle while it is still falling, as chimneys do. Each part falls for
// itself, strikes, bursts along its clefts, and the pieces slide and roll on until friction holds them, or until the ground opens.
const STEP = 1 / 120, EVERY = 4; // (every fourth step is kept: thirty pictures a second)
const rot = (q, x, y, z, o) => { const [a, b, c, w] = q, u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), t = 2 * (a * y - b * x); (o[0] = x + w * u + b * t - c * v), (o[1] = y + w * v + c * u - a * t), (o[2] = z + w * t + a * v - b * u); return o; };
const spin = (q, w, dt) => { const [a, b, c, d] = q, [x, y, z] = w, h = dt * 0.5, n = [a + h * (x * d + y * c - z * b), b + h * (y * d + z * a - x * c), c + h * (z * d + x * b - y * a), d + h * (-x * a - y * b - z * c)], l = 1 / Math.hypot(...n); for (let i = 0; i < 4; i++) q[i] = n[i] * l; };

// cells: [{ tower, slice, sector, arm, c: middle, pts: outermost points, rad, mass }], all where they stand at first
// towers: [{ when, dir: [x, z], hinge: [x, y, z], tall, snap: the slice at which it breaks in the air }]
// ground(x, z); rift(z): middle of the crack; wide(x, z, time): half its width at that time; posts: [[x, z, radius, until]]
export function topple({ cells, towers, ground, rift, wide, posts = [], g, long, random }) {
  const n = cells.length, count = Math.round(long / STEP / EVERY) + 1, kept = new Float32Array(count * n * 7), events = [], tmp = [0, 0, 0], bodies = [], hurt = new Array(n).fill(1e9), shock = (b, t) => { for (const i of b.ids) if (hurt[i] > 1e8) hurt[i] = t + random() * 0.14; }; // (hurt: when a piece first takes a hard blow, and its icicles go)
  const make = (ids, from) => { // some cells that still hold together
    let mass = 0; const x = [0, 0, 0]; for (const i of ids) { const c = cells[i]; mass += c.mass; for (let k = 0; k < 3; k++) x[k] += c.mass * c.c[k]; } for (let k = 0; k < 3; k++) x[k] /= mass;
    let size = 0; for (const i of ids) { const c = cells[i]; size += c.mass * (0.4 * c.rad ** 2 + 0.66 * ((c.c[0] - x[0]) ** 2 + (c.c[1] - x[1]) ** 2 + (c.c[2] - x[2]) ** 2)); }
    const b = { ids, rest: x, mass, I: size, pts: [], x: x.slice(), v: [0, 0, 0], q: [0, 0, 0, 1], w: [0, 0, 0], age: 0, calm: 0, still: false, fixed: false, lost: false }; for (const i of ids) for (const p of cells[i].pts) b.pts.push([p[0] - x[0], p[1] - x[1], p[2] - x[2], i]);
    if (from) { const r = rot(from.q, x[0] - from.rest[0], x[1] - from.rest[1], x[2] - from.rest[2], [0, 0, 0]), w = from.w; (b.q = from.q.slice()), (b.w = w.slice()); for (let k = 0; k < 3; k++) b.x[k] = from.x[k] + r[k]; (b.v[0] = from.v[0] + w[1] * r[2] - w[2] * r[1]), (b.v[1] = from.v[1] + w[2] * r[0] - w[0] * r[2]), (b.v[2] = from.v[2] + w[0] * r[1] - w[1] * r[0]); }
    bodies.push(b); return b;
  };
  const split = (b, groups, push) => { bodies.splice(bodies.indexOf(b), 1); return groups.filter((l) => l.length).map((l) => { const o = make(l, b), d = [o.x[0] - b.x[0], o.x[1] - b.x[1], o.x[2] - b.x[2]], k = push * (0.3 + random()) / (Math.hypot(...d) + 0.3); for (let i = 0; i < 3; i++) (o.v[i] += d[i] * k + (random() - 0.5) * push * 0.5), (o.w[i] += (random() - 0.5) * push * 1.6); return o; }); };
  const apart = (b) => { // what it falls into next: first arms and storeys, then the wedges of a storey
    const arms = b.ids.filter((i) => cells[i].arm), rest = b.ids.filter((i) => !cells[i].arm), slices = [...new Set(rest.map((i) => cells[i].slice))]; if (arms.length && rest.length && slices.length < 2) return [rest, ...arms.map((i) => [i])]; if (slices.length > 1) return [...slices.map((s) => rest.filter((i) => cells[i].slice === s)), ...arms.map((i) => [i])];
    return random() < 0.30 && rest.length > 2 ? [rest.slice(0, 2), rest.slice(2)] : rest.map((i) => [i]); };
  // at first: the root stays in the ground, everything above it leans as one
  const lean = towers.map((t, k) => { const mine = cells.map((c, i) => i).filter((i) => cells[i].tower === k), root = make(mine.filter((i) => cells[i].slice === 0 && !cells[i].arm)); root.fixed = true; const all = make(mine.filter((i) => cells[i].slice > 0 || cells[i].arm)); all.held = true; return { ...t, k, body: all, a: 0, w: 0, snapped: false }; });
  const place = (l) => { const { body: b, hinge: h, dir, a } = l, s = Math.sin(a / 2), q = [dir[1] * s, 0, -dir[0] * s, Math.cos(a / 2)], r = rot(q, b.rest[0] - h[0], b.rest[1] - h[1], b.rest[2] - h[2], [0, 0, 0]), w = [dir[1] * l.w, 0, -dir[0] * l.w]; (b.q = q), (b.w = w), (b.x = [h[0] + r[0], h[1] + r[1], h[2] + r[2]]), (b.v = [w[1] * r[2] - w[2] * r[1], w[2] * r[0] - w[0] * r[2], w[0] * r[1] - w[1] * r[0]]); };
  const far = cells.map((a) => cells.map((b) => Math.min(0.80 * (a.rad + b.rad), 0.90 * Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1], a.c[2] - b.c[2]))));
  const where = cells.map(() => [0, 0, 0]), owner = new Array(n), open = (x, z, t) => { const w = wide(x, z, t); return w > 0.05 && Math.abs(x - rift(z)) < w; };
  const tell = (kind, t, x, power) => events.push({ kind, t, x: x.slice(), power });

  for (let step = 0, f = 0; f < count; step++) {
    const t = step * STEP;
    for (const l of lean) {
      if (!l.body || t < l.when) continue; const b = l.body;
      if (!l.w) (l.a = 0.0), (l.w = 0.055), tell("crack", t, l.hinge, 1);
      // (the pole law; at the very start the crack still eats its way through)
      const eaten = Math.min(1, (t - l.when) / 1.1); l.w += ((1.5 * g) / l.tall) * Math.sin(l.a + 0.075 * eaten) * STEP, (l.a += l.w * STEP * (0.25 + 0.75 * eaten)), place(l);
      if (!l.snapped && l.a > l.bend) { l.snapped = true; const up = b.ids.filter((i) => cells[i].slice >= l.snap), down = b.ids.filter((i) => cells[i].slice < l.snap), [lower, upper] = split(b, [down, up], 0); (lower.held = true), (l.body = lower), (upper.w = upper.w.map((v) => v * 0.42)), (upper.v = upper.v.map((v) => v * 0.97)); const joint = [(lower.x[0] + upper.x[0]) / 2, (lower.x[1] + upper.x[1]) / 2, (lower.x[2] + upper.x[2]) / 2]; tell("snap", t, joint, 1); place(l); }
      // the lower half lets go of its foot when it has leaned far over, or when it strikes
      else if (l.a > 1.02 || b.pts.some((p) => { rot(b.q, p[0], p[1], p[2], tmp); return b.x[1] + tmp[1] < ground(b.x[0] + tmp[0], b.x[2] + tmp[2]); }) && l.a > 0.5) (b.held = false), (l.body = null);
    }
    for (const b of bodies.slice()) {
      if (b.held || b.lost) continue; b.age += STEP; const over = b.pts.length && open(b.x[0], b.x[2], t);
      if (b.fixed) { if (over || open(b.x[0] + 0.5, b.x[2], t) && open(b.x[0] - 0.5, b.x[2], t)) (b.fixed = false), (b.age = 0), (b.w[2] = (rift(b.x[2]) < b.x[0] ? 0.25 : -0.25)); continue; }
      if (b.still) { if (wide(b.x[0], b.x[2], t) > 0.05 && Math.abs(b.x[0] - rift(b.x[2])) < wide(b.x[0], b.x[2], t) + 1.2 && wide(b.x[0], b.x[2], t) !== wide(b.x[0], b.x[2], t - 0.1)) (b.still = false), (b.calm = 0); else continue; }
      b.v[1] -= g * STEP; let hard = 0, touch = 0, at = null;
      for (const p of b.pts) {
        rot(b.q, p[0], p[1], p[2], tmp); const rx = tmp[0], ry = tmp[1], rz = tmp[2], x = b.x[0] + rx, y = b.x[1] + ry, z = b.x[2] + rz; if (open(x, z, t)) continue; const h = ground(x, z); if (y > h || y < h - 1.6) continue;
        const e = 0.15, slope = [(ground(x - 0.3, z) - ground(x + 0.3, z)) / 0.6, 1, (ground(x, z - 0.3) - ground(x, z + 0.3)) / 0.6], sl = 1 / Math.hypot(...slope), nx = slope[0] * sl, ny = sl, nz = slope[2] * sl;
        const vx = b.v[0] + b.w[1] * rz - b.w[2] * ry, vy = b.v[1] + b.w[2] * rx - b.w[0] * rz, vz = b.v[2] + b.w[0] * ry - b.w[1] * rx, vn = vx * nx + vy * ny + vz * nz; touch++; b.x[1] += (h - y) * 0.10; if (vn >= 0) continue; if (-vn > hard) (hard = -vn), (at = [x, h, z]);
        const cx = ry * nz - rz * ny, cy = rz * nx - rx * nz, cz = rx * ny - ry * nx, j = (-(1 + (vn < -0.5 ? e : 0)) * vn) / (1 / b.mass + (cx * cx + cy * cy + cz * cz) / b.I); let tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz; const tl = Math.hypot(tx, ty, tz) + 1e-6; (tx /= tl), (ty /= tl), (tz /= tl);
        const ax = ry * tz - rz * ty, ay = rz * tx - rx * tz, az = rx * ty - ry * tx, k = Math.min(0.62 * j, tl / (1 / b.mass + (ax * ax + ay * ay + az * az) / b.I)), fx = j * nx - k * tx, fy = j * ny - k * ty, fz = j * nz - k * tz; (b.v[0] += fx / b.mass), (b.v[1] += fy / b.mass), (b.v[2] += fz / b.mass), (b.w[0] += (ry * fz - rz * fy) / b.I), (b.w[1] += (rz * fx - rx * fz) / b.I), (b.w[2] += (rx * fy - ry * fx) / b.I);
      }
      if (hard > 0.55) shock(b, t); if (at && hard > 0.7 && b.age > 0.05) tell("hit", t, at, hard * Math.sqrt(b.mass));
      if (b.ids.length > 1 && b.age > 0.10 && hard > (new Set(b.ids.map((i) => cells[i].slice)).size > 1 ? 1.0 : 1.9)) { for (const o of split(b, apart(b), 0.25 + 0.16 * hard)) for (let i = 0; i < 3; i++) o.x[i] += o.v[i] * STEP; continue; }
      if (touch) { const k = Math.exp(-STEP * 1.5); for (let i = 0; i < 3; i++) b.w[i] *= k; }
      // in the crack: its walls lead what falls
      if (b.x[1] < ground(b.x[0], b.x[2]) - 0.6) { const mid = rift(b.x[2]), w = Math.max(0.1, wide(b.x[0], b.x[2], t) * 0.95 - 0.5 * cells[b.ids[0]].rad), off = b.x[0] - mid; if (Math.abs(off) > w) { b.x[0] += (Math.sign(off) * w - off) * 0.12; if (b.v[0] * off > 0) (b.v[0] *= -0.35), (b.w[2] += (random() - 0.5) * 0.8), (b.v[1] *= 0.9); } if (b.x[1] < -48) b.lost = true; }
      const fast = Math.hypot(...b.v) + 0.5 * Math.hypot(...b.w); b.calm = touch && fast < 0.16 ? b.calm + STEP : 0; if (b.calm > 0.35 && !over) { (b.still = true), (b.v = [0, 0, 0]), (b.w = [0, 0, 0]); continue; }
      // (a light arm caught between two heavy blocks is not shot up into the sky)
      if (b.ids.length < 4) { if (b.v[1] > 0.7) b.v[1] += (0.7 - b.v[1]) * 0.5; const out = Math.hypot(b.v[0], b.v[2]); if (out > 1.9) (b.v[0] *= 1.9 / out), (b.v[2] *= 1.9 / out); const turn = Math.hypot(...b.w); if (turn > 2.2) for (let i = 0; i < 3; i++) b.w[i] *= 2.2 / turn; }
      for (let i = 0; i < 3; i++) b.x[i] += b.v[i] * STEP; spin(b.q, b.w, STEP);
      for (const [x, z, r, until] of posts) { if (t > until) continue; const dx = b.x[0] - x, dz = b.x[2] - z, d = Math.hypot(dx, dz), m = r + 0.45 * cells[b.ids[0]].rad; if (d < m && b.x[1] < ground(x, z) + 9 * r) { const vn = (b.v[0] * dx + b.v[2] * dz) / d; (b.x[0] += (dx / d) * (m - d) * 0.2), (b.x[2] += (dz / d) * (m - d) * 0.2); if (vn < 0) (b.v[0] -= (1.25 * vn * dx) / d), (b.v[2] -= (1.25 * vn * dz) / d); } }
    }
    for (const b of bodies) for (const i of b.ids) { const c = cells[i].c; rot(b.q, c[0] - b.rest[0], c[1] - b.rest[1], c[2] - b.rest[2], tmp); (where[i][0] = b.x[0] + tmp[0]), (where[i][1] = b.x[1] + tmp[1]), (where[i][2] = b.x[2] + tmp[2]), (owner[i] = b); }
    // pieces push each other away
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = owner[i], b = owner[j]; if (a === b || a.held && b.held || (a.still || a.fixed || a.held) && (b.still || b.fixed || b.held) || a.lost || b.lost) continue; const dx = where[j][0] - where[i][0], min = far[i][j]; if (Math.abs(dx) > min) continue; const dy = where[j][1] - where[i][1], dz = where[j][2] - where[i][2], d = Math.hypot(dx, dy, dz); if (d >= min || d < 1e-4) continue;
      const nx = dx / d, ny = dy / d, nz = dz / d, ma = a.held || a.fixed ? 0 : 1 / a.mass, mb = b.held || b.fixed ? 0 : 1 / b.mass, sum = ma + mb, push = ((min - d) * 0.10) / sum, vn = (b.v[0] - a.v[0]) * nx + (b.v[1] - a.v[1]) * ny + (b.v[2] - a.v[2]) * nz; if (!sum) continue; const k = vn < 0 ? (-1.1 * vn) / sum : 0;
      for (const [o, s, im] of [[a, -1, ma], [b, 1, mb]]) { if (!im) continue; if (k * im > 0.5) shock(o, t); if (o.still) { if (k * im < 0.10) continue; (o.still = false), (o.calm = 0); } (o.x[0] += s * push * im * nx), (o.x[1] += s * push * im * ny), (o.x[2] += s * push * im * nz), (o.v[0] += s * k * im * nx), (o.v[1] += s * k * im * ny), (o.v[2] += s * k * im * nz); } }
    if (step % EVERY === 0) { for (let i = 0; i < n; i++) kept.set([where[i][0], owner[i].lost ? -200 : where[i][1], where[i][2], ...owner[i].q], (f * n + i) * 7); f++; }
  }
  return { kept, count, rate: 1 / STEP / EVERY, n, events, hurt };
}

// where piece i is at a time: into `at` (a Vector3) and `q` (a Quaternion); `q2` is lent
export function pose({ kept, count, rate, n }, i, time, at, q, q2) { const f = Math.max(0, Math.min(count - 1.001, time * rate)), k = f | 0, s = f - k, a = (k * n + i) * 7, b = a + n * 7; at.set(kept[a] + (kept[b] - kept[a]) * s, kept[a + 1] + (kept[b + 1] - kept[a + 1]) * s, kept[a + 2] + (kept[b + 2] - kept[a + 2]) * s), q.fromArray(kept, a + 3).slerp(q2.fromArray(kept, b + 3), s); return at; }

// The fine ice that a blow throws up. There is no air: nothing hangs or billows. Every grain flies its own arc and comes down again; together they stand for a moment as thin curtains,
// and against the light they glitter, for they tumble. grains: [{ at, go, born, big }], all in one draw
export function spray({ THREE, scene, sun, grains, g }) {
  const n = grains.length, at = new Float32Array(n * 3), go = new Float32Array(n * 3), own = new Float32Array(n * 3), shape = new THREE.BufferGeometry(); grains.forEach((o, i) => { at.set(o.at, i * 3), go.set(o.go, i * 3), own.set([o.born, (i * 0.61803) % 1, o.big ? 1 : 0], i * 3); });
  shape.setAttribute("position", new THREE.BufferAttribute(at, 3)), shape.setAttribute("go", new THREE.BufferAttribute(go, 3)), shape.setAttribute("own", new THREE.BufferAttribute(own, 3));
  const run = { value: -9 }, high = { value: 900 }, points = new THREE.Points(shape, new THREE.ShaderMaterial({ uniforms: { uRun: run, uHigh: high, uSunW: { value: sun } }, transparent: true, depthWrite: false, premultipliedAlpha: true,
    vertexShader: `attribute vec3 go, own; uniform float uRun, uHigh; uniform vec3 uSunW; varying float vLit, vBig, vSeed;
      void main() { float t = uRun - own.x; vec3 w = position + go * t - vec3(0.0, ${(g / 2).toFixed(4)} * t * t, 0.0), to = w - cameraPosition; float d = length(to), c = max(dot(to / d, uSunW), 0.0), wide = mix(0.007 + 0.016 * own.y * own.y, 0.30 + 0.42 * max(t, 0.0), own.z), px = wide * projectionMatrix[1][1] * uHigh * 0.5 / d;
        float turn = pow(0.5 + 0.5 * sin(t * (5.0 + 17.0 * fract(own.y * 7.3)) + own.y * 90.0), 14.0), small = (0.55 + 1.1 * pow(c, 4.0)) * (0.7 + 3.6 * turn) * mix(0.55, 1.0, min(1.0, px * 0.5)) * smoothstep(0.4, 1.4, d), veil = (0.22 + 0.90 * pow(c, 4.0)) * exp(-max(t, 0.0) * 1.7) * smoothstep(1.2, 5.0, d);
        vBig = own.z, vSeed = own.y * 37.0, vLit = smoothstep(0.0, 0.08, t) * mix(small, veil, own.z); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); gl_PointSize = clamp(px, 1.5, mix(3.4, uHigh * 0.22, own.z)); if (t <= 0.0 || t > 12.0 || w.y < position.y - 0.22 || vLit < 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: `varying float vLit, vBig, vSeed; void main() { vec2 q = (gl_PointCoord - 0.5) * 2.0; float r = length(q), a = vBig > 0.5 ? pow(max(0.0, 1.0 - r), 1.6) * (0.75 + 0.25 * sin(q.x * 5.0 + vSeed) * sin(q.y * 4.0 - vSeed)) : 1.0 - smoothstep(0.55, 1.0, r); gl_FragColor = vec4(vec3(0.84, 0.93, 1.0) * min(a * vLit, 0.95), a * min(vLit, 1.0) * 0.5);
      #include <colorspace_fragment>
    }` }));
  points.frustumCulled = false, points.renderOrder = 6, (points.visible = false), scene.add(points); return { points, set: (t, on, pixels) => ((run.value = t), (high.value = pixels), (points.visible = on)) };
}

// A block that comes sliding over bare ice: thrown off with a low hop, then only friction slows it, and it turns as it goes, ever slower
export function slider({ from, to, when, hop = 1.1, drag, g, turns }) {
  const dx = to[0] - from[0], dz = to[1] - from[1], far = Math.hypot(dx, dz), a = drag * g, v = a * (-hop + Math.sqrt(hop * hop + (2 * far) / a)), rest = v / a, all = hop + rest;
  return { from, to, when, hop, all, v, along: (run) => { const t = Math.max(0, Math.min(all, run - when)), s = Math.max(0, t - hop); return (v * Math.min(t, hop) + v * s - 0.5 * a * s * s) / far; },
    lift: (run) => { const t = run - when, two = hop * 0.45; return t <= 0 ? 0 : t < hop ? 0.5 * g * t * (hop - t) : t < hop + two ? 0.5 * g * (t - hop) * (hop + two - t) : 0; }, tilt: (run) => { const t = Math.max(0, run - when); return 0.34 * Math.exp(-t * 0.9) * Math.sin(t * 2.6); }, angle(run) { return turns * this.along(run); }, pace: (run) => { const s = run - when - hop; return run < when || s > rest ? 0 : s < 0 ? v : v - a * s; } };
}
