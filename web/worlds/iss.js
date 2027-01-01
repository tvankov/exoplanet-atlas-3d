// The space station from outside, after the real one: a lattice truss of 92 m with eight wings of solar cells, white radiators,
// the string of modules beneath it, ships at its ports, the long arm. 1 unit = 1 m; x to starboard, y away from the Earth, z aft; 0 = middle of the truss.
// All parts of one material are melted into one mesh, so that the whole station costs the graphics chip a dozen calls.
import * as THREE from "three";
import { V, rand } from "./kit.js";
import { FILM, filmNoise } from "./sunfire.js";

// ---- surfaces, reckoned in metres on every part: plates with seams and rivets, quilted cloth, foil, cells
const HEAD = `varying vec2 vM; varying vec3 vL; float relief; float metal_; float rough_; vec3 glow_; vec3 bend; uniform float uSunny; ${FILM}
  float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float seam(vec2 f, vec2 size, float w, float aa) { vec2 e = min(f, 1.0 - f) * size; float d = min(e.x, e.y); return 1.0 - smoothstep(w, w + aa + 0.004, d); }
  vec3 h33(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
  // the flat facets of crumpled or rolled stuff: which piece a place belongs to, and how near its edge it lies
  vec4 facet(vec3 p) { vec3 i = floor(p), f = fract(p), id = vec3(0.0); float a = 8.0, b = 8.0;
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 g = vec3(x, y, z), o = g + h33(i + g) - f; float d = dot(o, o); if (d < a) { b = a; a = d; id = i + g; } else if (d < b) b = d; }
    return vec4(h33(id + 7.0) - 0.5, sqrt(b) - sqrt(a)); }
`;
// blankets of many thin foils round a satellite: big buckles, small creases, taped seams, little round fasteners
const blanket = (one, two, tape, dull = 0) => `vec2 size = vec2(0.71, 0.53), c = floor(vM / size), f = vM / size - c; float own = h21(c), aa = px * 1.2;
    vec2 e = min(f, 1.0 - f) * size; float edge = min(e.x, e.y), band = 1.0 - smoothstep(0.021, 0.021 + aa, edge), lip = (1.0 - smoothstep(0.001, 0.001 + aa, abs(edge - 0.021))) * mid;
    vec3 w = vec3(noise(vL * 3.0), noise(vL * 3.0 + 9.0), noise(vL * 3.0 + 17.0)) - 0.5; float a = ridge(vL * 2.7 + w * 2.6), b = ridge(vL * 7.0 + w * 4.0), k = ridge(vL * 19.0 + w * 6.0);
    vec4 big = facet(vL * 5.5 + w * 2.2), small = facet(vL * 17.0 + w * 4.0);
    vec2 g = (fract(vM / vec2(0.355, 0.265) + 0.5) - 0.5) * vec2(0.355, 0.265); float gr = length(g), knob = (1.0 - smoothstep(0.011, 0.011 + aa, gr)) * near * (1.0 - band), hole = (1.0 - smoothstep(0.004, 0.004 + aa, gr)) * near;
    float stain = film4(vL * 1.6 + 4.0), fine = noise(vL * 130.0) - 0.5;
    col = mix(${one}, ${two}, noise(vL * 1.4 + own * 3.0)) * (0.78 + 0.34 * stain); col = mix(col, ${tape} * (0.9 + 0.2 * noise(vM.xyx * 9.0)), band * 0.75); col *= 1.0 - 0.55 * lip; col = mix(col, vec3(0.62, 0.60, 0.56), knob); col *= 1.0 - 0.8 * hole;
    bend = (big.xyz * 0.30 + small.xyz * 0.15 * mid) * (1.0 - 0.75 * band) * (1.0 - knob); relief = (a * a * 0.022 + b * b * 0.008 * mid + k * k * 0.0016 * near) * (1.0 - 0.6 * band) + band * 0.0012 + knob * 0.003 + fine * 0.0002 * near;
    metal_ = mix(1.0, 0.8, band); rough_ = clamp(0.17 + ${dull.toFixed(2)} + 0.16 * noise(vL * 6.0) + 0.14 * (1.0 - smoothstep(0.0, 0.18, big.w)) + 0.10 * band + 0.16 * (1.0 - mid), 0.14, 0.6); glow_ = col * 0.012;`;
const LOOKS = {
  goldwrap: blanket("vec3(0.88, 0.47, 0.11)", "vec3(1.0, 0.67, 0.26)", "vec3(0.72, 0.50, 0.25)"),
  silverwrap: blanket("vec3(0.50, 0.505, 0.52)", "vec3(0.66, 0.65, 0.62)", "vec3(0.46, 0.46, 0.45)", 0.14),
  blackwrap: blanket("vec3(0.05, 0.05, 0.055)", "vec3(0.085, 0.08, 0.08)", "vec3(0.10, 0.10, 0.10)"),
  // stiff wings: glass-covered cells of 8 by 4 cm with two cut corners on a dark board, silver strips between them
  cells: `vec2 pitch = vec2(0.0825, 0.0425), id = floor(vM / pitch), q = (fract(vM / pitch) - 0.5) * pitch, half_ = pitch * 0.5 - 0.0011; float own = h21(id), aa = px * 0.9, sharp = 1.0 - smoothstep(0.006, 0.03, px);
    vec2 e = abs(q) - half_; float cut = q.y > 0.0 ? (e.x + e.y + 0.010) * 0.707 : -1.0, d = max(max(e.x, e.y), cut), cell = mix(0.90, 1.0 - smoothstep(-aa, aa, d), sharp), string_ = h21(vec2(floor(vM.x / 0.0825), floor(vM.y / 0.51)));
    float fingers = (1.0 - smoothstep(0.12, 0.42, abs(fract(q.x / 0.0021) - 0.5))) * (1.0 - smoothstep(0.0004, 0.0014, px)), bar = (1.0 - smoothstep(0.0009, 0.0009 + px, abs(q.y + half_.y - 0.0016))) * cell * sharp, tab = (1.0 - smoothstep(0.003, 0.003 + px, abs(abs(q.x) - 0.022))) * (1.0 - cell) * sharp;
    float slant = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
    vec3 blue = mix(vec3(0.006, 0.012, 0.040), vec3(0.018, 0.016, 0.062), own) * (0.8 + 0.5 * string_) + mix(vec3(0.02, 0.05, 0.15), vec3(0.09, 0.03, 0.15), own) * slant * slant;
    col = mix(vec3(0.045, 0.040, 0.036), blue, cell); col = mix(col, vec3(0.60, 0.61, 0.63), max(bar * 0.9, tab) + fingers * cell * 0.10); float smear = film4(vL * 3.0); col += vec3(0.010) * smear;
    metal_ = mix(0.1, 0.62, cell); rough_ = mix(0.55, 0.07 + 0.06 * own + 0.10 * smear, cell); bend = ((h33(vec3(id, 5.0)) - 0.5) * 0.035 + (h33(vec3(floor(vM / vec2(0.33, 0.51)), 2.0)) - 0.5) * 0.02) * cell; relief = cell * 0.0009 * sharp + tab * 0.0004;`,
  // the backs of the wings: black carbon cloth, the honeycomb showing through, taped wires
  carbon: `vec2 v = vM / 0.012; float chk = mod(floor(v.x) + floor(v.y), 2.0), close = 1.0 - smoothstep(0.003, 0.012, px), sheen = noise(vec3(vM * 3.0, 2.0));
    vec2 hx = vec2(vM.x / 0.033, vM.y / 0.038); hx.x += 0.5 * mod(floor(hx.y), 2.0); vec2 hq = fract(hx) - 0.5; float comb = smoothstep(0.34, 0.5, max(abs(hq.x), abs(hq.y))) * mid;
    float strip = (1.0 - smoothstep(0.018, 0.018 + px, abs(fract(vM.y / 0.42) - 0.5) * 0.42)), wire = (0.5 + 0.5 * cos(fract(vM.y / 0.42 - 0.5) * 0.42 / 0.006 * 6.283)) * strip, patch_ = step(0.90, h21(floor(vM / vec2(0.21, 0.14))));
    col = vec3(0.040, 0.041, 0.045) * (0.75 + 0.5 * sheen) * (1.0 + 0.35 * (chk - 0.5) * close); col = mix(col, vec3(0.52, 0.47, 0.38) * (0.5 + 0.6 * wire), strip * 0.85); col = mix(col, vec3(0.66, 0.40, 0.13), patch_ * 0.7 * (1.0 - strip));
    bend = vec3((chk - 0.5) * 0.05 * close); relief = comb * 0.0006 + strip * (0.002 + wire * 0.0015) + patch_ * 0.0005; metal_ = 0.25; rough_ = 0.34 + 0.2 * sheen + 0.1 * (chk - 0.5) * close;`,
  // the coded mask: little tiles of lead strewn by chance on a pale board
  tiles: `vec2 id = floor(vM / 0.024), q = (fract(vM / 0.024) - 0.5) * 0.024; float own = h21(id + 3.0), on = step(0.5, own), aa = px, sharp = 1.0 - smoothstep(0.008, 0.024, px), t = on * (1.0 - smoothstep(0.0105, 0.0105 + aa, max(abs(q.x), abs(q.y))));
    t = mix(0.44, t, sharp); vec2 ribs = abs(fract(vM / 0.48) - 0.5) * 0.48; float rib = 1.0 - smoothstep(0.008, 0.008 + aa, 0.24 - max(ribs.x, ribs.y));
    col = mix(vec3(0.50, 0.485, 0.45), vec3(0.17, 0.175, 0.19) * (0.7 + 0.7 * h21(id + 8.0)), t); col = mix(col, vec3(0.42, 0.42, 0.43), rib); col *= 0.82 + 0.3 * film4(vL * 3.0);
    bend = (h33(vec3(id, 9.0)) - 0.5) * 0.10 * t * sharp; relief = t * 0.0022 * sharp + rib * 0.006; metal_ = mix(0.05, 0.85, max(t, rib)); rough_ = mix(0.7, 0.34 + 0.2 * h21(id + 5.0), t);`,
  // cooling faces: hundreds of small quartz mirrors, no two quite level
  mirrors: `vec2 id = floor(vM / 0.04), q = (fract(vM / 0.04) - 0.5) * 0.04; float aa = px, gap = smoothstep(0.0188 - aa, 0.0188, max(abs(q.x), abs(q.y))) * mid, own = h21(id);
    col = mix(vec3(0.80, 0.82, 0.86) * (0.94 + 0.08 * own), vec3(0.16, 0.16, 0.17), gap); if (own > 0.985) col *= 0.45; bend = (h33(vec3(id, 1.0)) - 0.5) * 0.045 * mid * (1.0 - gap); relief = -gap * 0.0008; metal_ = 0.95; rough_ = mix(0.08 + 0.05 * own, 0.6, gap);`,
  // shields of aluminium: plates, rivets, streaks of old thruster soot, tiny craters
  hull: `vec2 size = vec2(1.13, 1.48), c = floor(vM / size), f = vM / size - c; float own = h21(c), aa = px * 1.2;
    float s = seam(f, size, 0.008, aa), inner = seam(clamp((f - 0.09) / 0.82, 0.0, 1.0), size * 0.82, 0.003, aa) * near;
    vec2 e = min(f, 1.0 - f) * size; float row = min(e.x, e.y); vec2 rv = fract(vM / 0.105) - 0.5; float rivet = (1.0 - smoothstep(0.10, 0.17, length(rv))) * step(0.02, row) * step(row, 0.085) * near;
    float grime = film4(vL * vec3(0.7) + 3.0), streak = noise(vec3(vM.x * 7.0, vM.y * 0.5, own * 9.0));
    col = mix(vec3(0.66, 0.655, 0.63), vec3(0.74, 0.73, 0.69), own) * (0.80 + 0.32 * grime) * (0.92 + 0.16 * streak);
    if (own > 0.86) col *= vec3(0.86, 0.83, 0.76); if (own < 0.07) col = mix(col, vec3(0.34, 0.35, 0.37), 0.7);
    vec2 wd = (f - vec2(0.18, 0.80)) * size; float word = step(0.72, h21(c + 5.0)) * step(0.0, wd.x) * step(wd.x, 0.26 + 0.2 * own) * step(0.0, wd.y) * step(wd.y, 0.075) * step(fract(wd.y / 0.025), 0.55) * step(0.42, h21(vec2(floor(wd.x / 0.007), floor(wd.y / 0.025) + own * 50.0))) * (1.0 - smoothstep(0.003, 0.008, px)); col = mix(col, vec3(0.06, 0.07, 0.10), word * 0.85);
    float pit = smoothstep(0.91, 0.96, noise(vL * 90.0)) * (1.0 - smoothstep(0.003, 0.01, px)); col *= 1.0 - 0.35 * pit;
    float brush = (noise(vec3(vM.x * 180.0, vM.y * 6.0, own * 7.0)) - 0.5) * (1.0 - smoothstep(0.001, 0.005, px)), scratch = smoothstep(0.80, 0.90, noise(vec3((vM.x + vM.y * 0.7) * 120.0, (vM.y - vM.x * 0.7) * 3.0, 4.0))) * near;
    float worn = (1.0 - smoothstep(0.0, 0.03, row)) * (1.0 - s) * mid * smoothstep(0.35, 0.7, noise(vL * 23.0));
    float belly = sin(3.14159 * f.x) * sin(3.14159 * f.y) * (h21(c + 2.0) - 0.45);
    col *= 1.0 + 0.10 * brush + 0.16 * scratch + 0.14 * worn; col *= 1.0 - 0.72 * s - 0.2 * inner - 0.18 * rivet;
    relief = -s * 0.012 - inner * 0.003 + rivet * 0.004 - pit * 0.0015 + (noise(vL * 1.7) - 0.5) * 0.010 + belly * 0.022 * mid;
    bend = (h33(vec3(c, 3.0)) - 0.5) * 0.07; metal_ = mix(0.72, 0.2, step(own, 0.07)); rough_ = clamp(0.27 + 0.30 * grime + 0.06 * brush - 0.12 * scratch - 0.08 * worn + 0.14 * (h21(c + 9.0) - 0.5), 0.14, 0.75);`,
  // blankets of white cloth over everything that must not grow too hot or too cold
  cloth: `vec2 size = vec2(0.42, 0.42), c = floor(vM / size), f = vM / size - c; float own = h21(c), aa = px * 1.2;
    float s = seam(f, size, 0.002, aa) * mid, puff = pow(max(16.0 * f.x * (1.0 - f.x) * f.y * (1.0 - f.y), 0.0), 0.35);
    vec3 w = vec3(noise(vL * 3.0), noise(vL * 3.0 + 9.0), noise(vL * 3.0 + 17.0)) - 0.5; float fold = ridge(vL * 6.0 + w * 3.0) * 0.6 + ridge(vL * 14.0 + w * 5.0) * 0.4; fold *= fold;
    vec2 g = abs(f - 0.5) * size; float knob = (1.0 - smoothstep(0.012, 0.016, length(g - (size * 0.5 - 0.035)))) * near;
    col = vec3(0.74, 0.725, 0.68) * (0.80 + 0.26 * film4(vL * 1.1)) * (0.94 + 0.12 * own); col = mix(col, vec3(0.66, 0.58, 0.44), smoothstep(0.55, 0.8, film4(vL * 0.6 + 20.0)) * 0.5);
    col *= (0.82 + 0.2 * fold) * (1.0 - 0.45 * s); col = mix(col, vec3(0.3), knob); relief = puff * 0.016 * mid + fold * 0.012 * mid + (noise(vL * 60.0) - 0.5) * 0.0012 * near; metal_ = 0.0; rough_ = 0.86;`,
  // the covers of a space suit's boxes: cloth sewn over hard edges, seams, a trace of dust from handling
  suit: `vec2 size = vec2(0.19, 0.24), c = floor(vM / size), f = vM / size - c; float aa = px * 1.2, close = 1.0 - smoothstep(0.0012, 0.005, px), s = seam(f, size, 0.0012, aa) * 0.5;
    vec3 w = vec3(noise(vL * 9.0), noise(vL * 9.0 + 9.0), noise(vL * 9.0 + 17.0)) - 0.5; float fold = ridge(vL * 15.0 + w * 2.6); fold *= fold; vec2 wv = fract(vM / 0.0024) - 0.5; float weave = (abs(wv.x) + abs(wv.y)) * close;
    col = vec3(0.70, 0.69, 0.66) * (0.86 + 0.2 * film4(vL * 6.0)) * (0.88 + 0.13 * fold) * (1.0 - 0.4 * s) * (1.0 - 0.10 * weave); relief = fold * 0.0016 + (noise(vL * 34.0) - 0.5) * 0.0007 - s * 0.002; metal_ = 0.0; rough_ = 0.84;`,
  // foil: every crease has its own gleam
  foil: `vec3 w = vec3(noise(vL * 4.0), noise(vL * 4.0 + 9.0), noise(vL * 4.0 + 17.0)) - 0.5; float a = ridge(vL * 6.0 + w * 3.2), b = ridge(vL * 17.0 + w * 5.0); vec4 cell = facet(vL * 14.0 + w * 2.0);
    col = mix(vec3(0.95, 0.56, 0.14), vec3(1.0, 0.72, 0.28), noise(vL * 2.0)) * (0.94 + 0.12 * a); glow_ = col * 0.02;
    bend = cell.xyz * 0.11 * mid; relief = (a * a * 0.011 + b * b * 0.004) * mid; metal_ = 1.0; rough_ = 0.22 + 0.12 * noise(vL * 9.0) + 0.25 * (1.0 - mid);`,
  // struts: bare aluminium, brushed and handled
  strut: `float n = film4(vL * 2.3), fine = (noise(vec3(vM.x * 210.0, vM.y * 4.0, 1.0)) - 0.5) * (1.0 - smoothstep(0.0008, 0.004, px)), groove = (1.0 - smoothstep(0.04, 0.10, abs(fract(vM.x / 0.043) - 0.5))) * near;
    vec2 bf = (fract(vM / vec2(0.11, 0.37)) - 0.5) * vec2(0.11, 0.37); float br = length(bf), bolt = (1.0 - smoothstep(0.010, 0.012, br)) * near * step(0.45, h21(floor(vM / vec2(0.11, 0.37)))), hex = (1.0 - smoothstep(0.004, 0.0055, br)) * bolt;
    float dull = smoothstep(0.52, 0.74, film4(vL * 7.0 + 11.0));
    col = mix(vec3(0.62, 0.625, 0.635), vec3(0.40, 0.39, 0.38), dull) * (0.82 + 0.3 * n) * (1.0 + 0.14 * fine) * (1.0 - 0.25 * groove); col = mix(col, vec3(0.74, 0.73, 0.70), bolt); col *= 1.0 - 0.6 * hex;
    relief = fine * 0.0004 - groove * 0.0012 + bolt * 0.0035 - hex * 0.003; bend = (h33(floor(vL * 3.0)) - 0.5) * 0.03 * mid; metal_ = 0.93; rough_ = clamp(0.24 + 0.16 * n + 0.24 * dull + 0.08 * fine - 0.06 * bolt + 0.12 * (1.0 - near), 0.22, 0.7);`,
  // handrails: anodised gold, rubbed bright where gloves take hold
  rail: `float n = film4(vL * 5.0), rub = smoothstep(0.56, 0.76, noise(vL * 14.0)), fine = noise(vec3(vM.x * 300.0, vM.y * 11.0, 2.0)) - 0.5; col = mix(vec3(0.83, 0.52, 0.11) * (0.82 + 0.34 * n), vec3(0.76, 0.72, 0.64), rub * 0.6) * (1.0 + 0.14 * fine * near); relief = fine * 0.0005 * near; metal_ = 0.92; rough_ = 0.30 + 0.16 * n - 0.14 * rub;`,

  dark: `float n = film4(vL * 4.0); col = vec3(0.035, 0.036, 0.04) * (0.7 + 0.7 * n); metal_ = 0.15; rough_ = 0.5 + 0.3 * n;`,
  // eight-metre blankets of cells: dark blue in front, copper behind; the Sun shines through them a little
  solar: `vec2 pitch = vec2(0.0955, 0.08), id = floor(vM / pitch), q = (fract(vM / pitch) - 0.5) * pitch, half_ = pitch * 0.5 - 0.0028;
    float own = h21(id), aa = px * 0.9, sharp = 1.0 - smoothstep(0.008, 0.045, px);
    // a cell: a square with its corners cut off
    vec2 e = abs(q) - half_; float d = max(max(e.x, e.y), (e.x + e.y + 0.011) * 0.707), cell = mix(0.86, 1.0 - smoothstep(-aa, aa, d), sharp);
    // strings of cells, folded panels of 0.8 m, whole stretches that aged differently
    float pan = floor(vM.y / 0.8), age = h21(vec2(pan, floor((vL.x + 60.0) / 4.7))), fy = fract(vM.y / 0.8) * 0.8;
    float hinge = 1.0 - smoothstep(0.009, 0.009 + px, min(fy, 0.8 - fy)), split = (1.0 - smoothstep(0.004, 0.004 + px, abs(fract(vM.x / 0.382 + 0.5) - 0.5) * 0.382));
    float bus = (1.0 - smoothstep(0.0008, 0.0008 + px, abs(abs(q.x) - 0.021))) * cell * sharp, fingers = (1.0 - smoothstep(0.1, 0.45, abs(fract(q.y / 0.0042) - 0.5))) * (1.0 - smoothstep(0.0006, 0.002, px));
    float slant = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
    if (gl_FrontFacing) {
      vec3 blue = mix(vec3(0.010, 0.022, 0.085), vec3(0.045, 0.028, 0.115), own) * (0.75 + 0.5 * age);
      // the coating that swallows light shimmers violet when seen at a slant
      blue += mix(vec3(0.02, 0.05, 0.16), vec3(0.14, 0.04, 0.18), age) * slant * slant;
      col = mix(vec3(0.34, 0.20, 0.07), blue, cell); col = mix(col, vec3(0.50, 0.52, 0.56), bus * 0.85 + fingers * cell * 0.22); col = mix(col, vec3(0.62, 0.60, 0.55), max(split * 0.7, hinge));
      metal_ = mix(0.45, 0.72, cell); rough_ = mix(0.42, 0.09 + 0.07 * own, cell); rough_ = max(rough_, bus * 0.3);
    } else {
      // from behind: amber film, the cells as shadows in it, copper traces, white tapes along the folds
      vec3 film = mix(vec3(0.62, 0.30, 0.055), vec3(0.80, 0.46, 0.11), age) * (0.82 + 0.3 * film4(vL * 2.2));
      float trace = (1.0 - smoothstep(0.0016, 0.0016 + px, abs(abs(q.x) - 0.030))) * sharp, link = (1.0 - smoothstep(0.0016, 0.0016 + px, abs(q.y - 0.026))) * step(abs(q.x), 0.030) * sharp, pad = (1.0 - smoothstep(0.005, 0.005 + px, length(vec2(abs(q.x) - 0.030, q.y - 0.026)))) * sharp;
      col = film * (1.0 - 0.34 * cell); col = mix(col, vec3(0.86, 0.50, 0.22), max(trace, link) * 0.8); col = mix(col, vec3(0.78, 0.76, 0.70), max(pad, max(hinge, split * 0.55)));
      metal_ = 0.62; rough_ = 0.26 + 0.12 * own + 0.1 * cell;
    }
    // the blanket is never quite flat
    bend = (vec3(noise(vL * 1.3), noise(vL * 1.3 + 9.0), noise(vL * 1.3 + 17.0)) - 0.5) * 0.12 + (h33(vec3(id, 5.0)) - 0.5) * 0.07 * sharp;
    relief = -hinge * 0.010 - split * 0.002 + cell * 0.0007 * sharp;
    glow_ = vec3(1.0, 0.40, 0.07) * uSunny * (gl_FrontFacing ? (1.0 - cell) * 0.10 : (0.07 + 0.04 * age) * (1.0 - 0.55 * cell)) * (1.0 - hinge);`,
  // one panel of a radiator, 3.3 by 2.72 m: white paint over aluminium, the coolant pipes showing through as ribs, a riveted rim
  radiator: `vec2 size = vec2(3.3, 2.72), e = min(vM, size - vM); float edge = min(e.x, e.y), aa = px * 1.2;
    float rim = 1.0 - smoothstep(0.065, 0.065 + aa, edge), lip = (1.0 - smoothstep(0.003, 0.003 + aa, abs(edge - 0.068)));
    float t = abs(fract(vM.x / 0.206) - 0.5) * 0.206, pipe = (1.0 - smoothstep(0.010, 0.026 + aa, t)) * (1.0 - rim), crease = (1.0 - smoothstep(0.002, 0.002 + aa, abs(t - 0.029))) * (1.0 - rim);
    float cross_ = (1.0 - smoothstep(0.028, 0.04 + aa, abs(e.y - 0.17))) * (1.0 - rim);
    float rivet = (1.0 - smoothstep(0.006, 0.006 + aa, length(vec2(fract((e.x < e.y ? vM.y : vM.x) / 0.085) - 0.5, (edge - 0.033) / 0.085) * 0.085))) * near;
    float age = film4(vL * 0.7 + 5.0), blotch = smoothstep(0.50, 0.78, film4(vL * 2.1)), streak = noise(vec3(vM.x * 34.0, vM.y * 1.6, 3.0)) - 0.5, grain = (noise(vL * 260.0) - 0.5) * (1.0 - smoothstep(0.001, 0.005, px));
    float ding = smoothstep(0.90, 0.95, noise(vL * 55.0)) * (1.0 - smoothstep(0.004, 0.014, px));
    col = mix(vec3(0.83, 0.835, 0.83), vec3(0.80, 0.765, 0.68), blotch * 0.6) * (0.72 + 0.46 * age) * (0.93 + 0.14 * noise(vL * 0.42 + 17.0)) * (1.0 + 0.11 * streak + 0.05 * grain);
    col = mix(col, vec3(0.52, 0.535, 0.55) * (0.85 + 0.3 * noise(vL * 18.0)), rim);
    col *= (1.0 + 0.07 * max(pipe, cross_) * mid) * (1.0 - 0.16 * crease * mid - 0.3 * lip - 0.3 * ding); col = mix(col, vec3(0.28, 0.29, 0.30), rivet * 0.7);
    // a printed number in one corner of some panels
    vec2 wd = vM - vec2(0.16, 0.30); float word = step(0.5, h21(floor(vL.xz * 0.31))) * step(0.0, wd.x) * step(wd.x, 0.34) * step(0.0, wd.y) * step(wd.y, 0.07) * step(0.45, h21(floor(wd / vec2(0.022, 0.07)) + 2.0)) * step(0.15, fract(wd.x / 0.022)) * (1.0 - smoothstep(0.004, 0.012, px)); col = mix(col, vec3(0.05), word * 0.8);
    // the panel is never quite flat
    float belly = sin(3.14159 * vM.x / size.x) * sin(3.14159 * vM.y / size.y);
    relief = (pipe * 0.007 + cross_ * 0.009) * mid + rim * 0.008 - lip * 0.003 + rivet * 0.003 - ding * 0.002 + (noise(vL * 2.2) - 0.5) * 0.016 * mid + belly * (noise(vL * 0.5) - 0.5) * 0.03 * mid;
    metal_ = mix(0.08, 0.85, rim); rough_ = mix(0.34 + 0.2 * age + 0.1 * blotch, 0.36, rim);
    // the bright Earth below lights their undersides, and the white paint throws it back
    float down = max(-dot(normalize(vNormal), viewMatrix[1].xyz), 0.0); glow_ = col * vec3(0.55, 0.70, 1.0) * (0.035 + 0.07 * uSunny) * (0.3 + down);`,
  // lit windows
  pane: `col = vec3(0.02); vec2 f = fract(vM); glow_ = mix(vec3(1.0, 0.72, 0.42), vec3(0.85, 0.92, 1.0), step(0.6, h21(floor(vL.xz * 0.21)))) * (0.35 + 0.9 * film4(vL * 5.0)) * 1.5; metal_ = 0.0; rough_ = 0.1;`,
  lamp: `col = vec3(0.1); glow_ = vec3(1.0, 0.95, 0.86) * 5.0; metal_ = 0.0; rough_ = 0.3;`,
};
const SUNNY = { value: 0 };
export function surface(name) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, side: name === "solar" ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: filmNoise() }, s.uniforms.uSunny = SUNNY;
    s.vertexShader = "attribute vec2 aM; varying vec2 vM; varying vec3 vL;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vM = aM; vL = position + modelMatrix[3].xyz * 1.7;");
    s.fragmentShader = HEAD + s.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        { relief = 0.0; bend = vec3(0.0); metal_ = 0.0; rough_ = 0.6; glow_ = vec3(0.0); vec3 col = vec3(0.5); float px = length(fwidth(vL)), near = 1.0 - smoothstep(0.006, 0.03, px), mid = 1.0 - smoothstep(0.03, 0.14, px);
          ${LOOKS[name]}
          diffuseColor.rgb = max(col, 0.0); }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = rough_;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metal_;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += glow_;
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, normal), b = cross(normal, sx); float det = dot(sx, a);
          vec3 slope = sign(det) * (dFdx(relief) * a + dFdy(relief) * b);
          normal = normalize(abs(det) * normal - slope * min(1.0, 1.4 * abs(det) / (length(slope) + 1e-9)));
          normal = normalize(normal + mat3(viewMatrix) * bend); }`);
  };
  m.customProgramCacheKey = () => `iss-${name}`;
  return m;
}

// ---- what the metals mirror out here: black above, the whole Earth below with its bright rim, the Moon or Sun, a few lamps of the station
export function orbitRoom(renderer, dir, up = null) {
  const room = new THREE.Scene(), ball = new THREE.Mesh(new THREE.SphereGeometry(10, 96, 64), new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { uNoise: { value: filmNoise() }, uSun: { value: dir.clone().normalize() } },
    vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 uSun; varying vec3 vD; ${FILM}
      void main() {
        vec3 d = normalize(vD); float h = d.y + 0.34;
        float cloud = smoothstep(0.42, 0.72, film4(d * 3.1 + 4.0) * 0.65 + film4(d * 9.0) * 0.35);
        vec3 ground = mix(vec3(0.035, 0.07, 0.15), vec3(0.34, 0.38, 0.46), cloud) + vec3(1.6, 0.8, 0.25) * smoothstep(0.82, 0.93, noise(d * 34.0)) * (1.0 - cloud);
        vec3 sky = vec3(0.004, 0.005, 0.009) + vec3(0.03, 0.028, 0.035) * smoothstep(0.55, 0.85, film4(d * 2.0)) + vec3(2.0) * smoothstep(0.93, 0.97, noise(d * 55.0));
        vec3 col = mix(ground, sky, smoothstep(-0.015, 0.015, h)) + vec3(0.35, 0.75, 1.5) * exp(-h * h / 0.0016) + vec3(0.9, 0.55, 0.3) * exp(-h * h / 0.012) * pow(max(dot(d, uSun), 0.0), 2.0);
        col += vec3(14.0, 13.0, 11.5) * smoothstep(0.990, 0.996, dot(d, uSun)) + vec3(0.7, 0.66, 0.6) * pow(max(dot(d, uSun), 0.0), 24.0);
        // long soft lamps: they draw the edges of every round thing
        col += vec3(2.6, 2.3, 1.9) * smoothstep(0.05, 0.02, abs(d.y - 0.42)) * smoothstep(0.55, 0.9, d.x) + vec3(1.1, 1.4, 2.0) * smoothstep(0.035, 0.012, abs(d.x + 0.62 - d.y * 0.2)) * smoothstep(0.0, 0.5, d.z);
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  if (up) ball.quaternion.setFromUnitVectors(V(0, 1, 0), up), ball.material.uniforms.uSun.value.applyQuaternion(ball.quaternion.clone().invert()); // the Earth need not lie below
  room.add(ball);
  const maker = new THREE.PMREMGenerator(renderer), map = maker.fromScene(room, 0.004).texture;
  maker.dispose(), ball.geometry.dispose(), ball.material.dispose();
  return map;
}

// ---- a yard: parts are laid down in turned and moved frames and at the end melted together
export function yard() {
  const heaps = {}, stack = [new THREE.Matrix4()], random = rand(77), t = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const lay = (name, shape, at = [0, 0, 0], turn = null, metres = [1, 1]) => {
    q.identity();
    if (turn) turn.isQuaternion ? q.copy(turn) : q.setFromEuler(e.set(...turn));
    t.compose(V(...at), q, V(1, 1, 1)).premultiply(stack.at(-1));
    const flat = shape.index ? shape.toNonIndexed() : shape;
    flat.applyMatrix4(t);
    // surfaces are measured in metres; every part starts somewhere else in its pattern
    const uv = flat.attributes.uv, shift = ["solar", "radiator", "cells", "tiles", "mirrors"].includes(name) ? [0, 0] : [Math.floor(random() * 40) * 11.3, Math.floor(random() * 40) * 14.8];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * metres[0] + shift[0], uv.getY(i) * metres[1] + shift[1]);
    (heaps[name] ??= []).push(flat);
  };
  const y = {
    lay,
    frame(at, turn, fn) {
      const m = new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(turn ?? [0, 0, 0]))), V(1, 1, 1));
      stack.push(m.premultiply(stack.at(-1))), fn(), stack.pop();
    },
    // a box with bevelled edges that catch the light
    box(name, w, h, d, at, turn, r = Math.min(w, h, d) * 0.08) {
      if (r < 0.006) return lay(name, metric(new THREE.BoxGeometry(w, h, d), w, h, d), at, turn);
      const s = new THREE.Shape(), a = w / 2, b = h / 2, k = Math.min(r * 1.6, a * 0.5, b * 0.5);
      s.moveTo(-a + k, -b), s.lineTo(a - k, -b), s.quadraticCurveTo(a, -b, a, -b + k), s.lineTo(a, b - k), s.quadraticCurveTo(a, b, a - k, b), s.lineTo(-a + k, b), s.quadraticCurveTo(-a, b, -a, b - k), s.lineTo(-a, -b + k), s.quadraticCurveTo(-a, -b, -a + k, -b);
      const shape = new THREE.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelSize: r, bevelOffset: -r, bevelThickness: r, bevelSegments: 2, curveSegments: 3 });
      shape.translate(0, 0, -d / 2 + r), lay(name, shape, at, turn); // (its measures are metres already)
    },
    cyl: (name, r1, r2, h, at, turn, sides = 32, open = false) => lay(name, new THREE.CylinderGeometry(r1, r2, h, sides, 1, open), at, turn, [6.283 * Math.max(r1, r2), h]),
    ball: (name, r, at, scale = [1, 1, 1]) => lay(name, new THREE.SphereGeometry(r, 32, 20).scale(...scale), at, null, [6.283 * r, 3.14 * r]),
    ring: (name, r, thick, at, turn, sides = 40) => lay(name, new THREE.TorusGeometry(r, thick, 10, sides), at, turn, [6.283 * r, 6.283 * thick]),
    rod(name, a, b, r, sides = 8) {
      const way = V(...b).sub(V(...a)), long = way.length();
      lay(name, new THREE.CylinderGeometry(r, r, long, sides, 1, true), V(...a).addScaledVector(way, 0.5).toArray(), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.normalize()), [6.283 * r, long]);
    },
    hose: (name, points, r, n = 24, sides = 7) => lay(name, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => V(...p))), n, r, sides), [0, 0, 0], null, [n * 0.1, 6.283 * r]),
    // a handrail as the crew know it: a flat bar on two feet
    grip(a, b, out, r = 0.016) {
      const A = V(...a), B = V(...b), o = V(...out).multiplyScalar(0.075), a2 = A.clone().add(o), b2 = B.clone().add(o);
      y.rod("rail", a2.toArray(), b2.toArray(), r), y.rod("strut", a, a2.toArray(), r * 0.9, 6), y.rod("strut", b, b2.toArray(), r * 0.9, 6);
    },
    done(group) {
      for (const [name, list] of Object.entries(heaps)) {
        const n = list.reduce((s, g) => s + g.attributes.position.count, 0), at = new Float32Array(n * 3), normal = new Float32Array(n * 3), m = new Float32Array(n * 2);
        let k = 0;
        for (const g of list) at.set(g.attributes.position.array, k * 3), normal.set(g.attributes.normal.array, k * 3), m.set(g.attributes.uv.array, k * 2), (k += g.attributes.position.count);
        const shape = new THREE.BufferGeometry();
        shape.setAttribute("position", new THREE.BufferAttribute(at, 3)), shape.setAttribute("normal", new THREE.BufferAttribute(normal, 3)), shape.setAttribute("aM", new THREE.BufferAttribute(m, 2));
        const mesh = new THREE.Mesh(shape, surface(name));
        mesh.castShadow = name !== "pane" && name !== "lamp", mesh.receiveShadow = true;
        group.add(mesh);
      }
      return group;
    },
  };
  return y;
}
function metric(shape, w, h, d) {
  const uv = shape.attributes.uv, size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) { const [a, b] = size[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); }
  return shape;
}

// ---- the station. near: x of the place on the truss where the eye is; there everything is built down to the cable clip
export function iss(phone, near = -9) {
  const y = yard(), random = rand(1998), { box, cyl, rod, ring, hose, grip, frame, ball } = y, pi = Math.PI;
  const SIDE = phone ? 28 : 48;

  // the truss: a six-sided cage, bay by bay
  const hex = [[2.1, -1.2], [2.1, 1.2], [0, 2.5], [-2.1, 1.2], [-2.1, -1.2], [0, -2.5]];
  const BAY = 2.3;
  for (let k = -16; k < 16; k++) {
    const x = k * BAY, mid = x + BAY / 2, far = Math.abs(mid - near), close = far < (phone ? 9 : 14), thick = 0.085;
    hex.forEach(([a, b], i) => {
      const [c, d] = hex[(i + 1) % 6];
      box("strut", BAY, 0.17, 0.17, [mid, a, b], [i % 3 ? 0.5 : 0, 0, 0], 0.012);
      rod("strut", [x, a, b], [x, c, d], thick, close ? 12 : 6);
      // slanting struts on the faces, not on the walkway on top
      if (i !== 0) rod("strut", (k + i) % 2 ? [x, a, b] : [x + BAY, a, b], (k + i) % 2 ? [x + BAY, c, d] : [x, c, d], 0.05, close ? 10 : 5);
      if (close) box("strut", 0.3, 0.26, 0.26, [x, a, b], [i % 3 ? 0.5 : 0, 0, 0], 0.03), cyl("strut", 0.03, 0.03, 0.3, [x + 0.09, a, b], null, 8);
    });
    // what the cage holds: boxes of electronics in white cloth, tanks, pumps
    const kind = (k + 40) % 5;
    if (kind === 0) box("cloth", 1.6, 1.5, 1.9, [mid, 0.35, 0.2]), box("strut", 1.7, 0.08, 2.0, [mid, -0.48, 0.2]);
    if (kind === 1) for (const z of [-0.75, 0.55]) cyl("cloth", 0.5, 0.5, 1.5, [mid, -0.1, z], [0, 0, pi / 2], 28), ball("cloth", 0.5, [mid + 0.75, -0.1, z], [0.45, 1, 1]), ball("cloth", 0.5, [mid - 0.75, -0.1, z], [0.45, 1, 1]), ring("strut", 0.52, 0.03, [mid, -0.1, z], [0, pi / 2, 0]);
    if (kind === 2) box("foil", 1.3, 1.0, 1.5, [mid, -0.2, 0.1]), box("cloth", 0.9, 0.7, 0.7, [mid + 0.2, 0.75, -0.5]);
    if (kind === 3) box("cloth", 1.2, 0.9, 0.9, [mid, 0.7, 0.75]), box("dark", 1.0, 0.8, 0.8, [mid, -0.5, -0.5]), cyl("strut", 0.28, 0.28, 0.8, [mid, 0.4, -0.8], [pi / 2, 0, 0], 20);
    if (kind === 4) box("hull", 1.7, 0.7, 2.2, [mid, 0.9, 0]), box("cloth", 0.8, 1.0, 1.4, [mid, -0.5, 0.2]);
    // rails of the little railway at the front, where the arm's car rolls
    for (const [a, b] of [[1.45, -2.05], [-0.95, -2.12]]) box("hull", BAY, 0.12, 0.2, [mid, a, b], null, 0.01);
    if (far > 30) continue;
    // cables along the top and the side, sagging from clip to clip
    for (const [a, b, r, m] of [[2.2, -0.75, 0.028, "dark"], [2.21, -0.67, 0.022, "cloth"], [2.2, -0.6, 0.03, "dark"], [1.35, 1.75, 0.03, "cloth"], [1.24, 1.86, 0.024, "dark"], [-1.1, 1.9, 0.035, "foil"]]) {
      const s = () => (random() - 0.5) * 0.09;
      hose(m, [[x, a, b], [x + 0.6, a + s() * 0.5, b + s()], [x + 1.3, a + s() * 0.5, b + s()], [x + BAY, a, b]], r, close ? 16 : 4, close ? 8 : 4);
      if (close) box("strut", 0.05, 0.05, 0.12, [x + 0.02, a + 0.02, b]);
    }
    if (!close) { rod("rail", [x + 0.4, 2.26, 1.1], [x + 1.9, 2.26, 1.1], 0.018, 5); continue; }
    grip([x + 0.35, 2.19, 1.13], [x + 1.95, 2.19, 1.13], [0, 1, 0.2]), grip([x + 0.35, 2.19, -1.13], [x + 1.95, 2.19, -1.13], [0, 1, -0.2]);
    grip([mid, 1.9, 1.42], [mid, 0.4, 2.36], [0, 0.4, 1]);
    // grating to stand on, sockets for the foot plates, plugs, lamps
    if (k % 2) { for (let i = 0; i < 7; i++) box("strut", 0.03, 0.05, 1.3, [x + 0.5 + i * 0.2, 2.12, 0.15], null, 0); box("strut", 1.35, 0.06, 0.05, [mid - 0.05, 2.12, 0.8], null, 0); }
    cyl("strut", 0.075, 0.09, 0.14, [x + 0.2, 2.26, 0.9], null, 8), cyl("dark", 0.045, 0.045, 0.15, [x + 0.2, 2.27, 0.9], null, 8);
    for (let i = 0; i < 4; i++) cyl(i % 2 ? "strut" : "rail", 0.035, 0.035, 0.1, [x + 0.5 + i * 0.13, 1.72, 1.72], [0.9, 0, 0], 12), hose("dark", [[x + 0.5 + i * 0.13, 1.75, 1.76], [x + 0.56 + i * 0.12, 1.66, 1.95], [x + 0.9 + i * 0.05, 1.3, 1.86]], 0.014, 10, 6);
  }
  // the cage of the outermost parts is square and slimmer
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const x = s * (37.4 + k * 2.3), w = s * 2.3;
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) rod("strut", [x, a, b], [x + w, a, b], 0.08, 6), rod("strut", [x, a, b], [x + w, -a, b], 0.045, 5), rod("strut", [x, a, b], [x + w, a, -b], 0.045, 5);
    box("cloth", 1.6, 1.3, 1.4, [x + w / 2, 0, 0]);
  }

  // wings: a folding mast, two blankets of cells, boxes at their feet. They are built apart from the rest, because they
  // turn after the Sun: the joint at their foot about the truss, and each blanket about its own mast. Foot and sail are built once.
  const foot = yard(), sail = yard();
  foot.box("cloth", 3.4, 1.6, 1.9, [0, 1.6, 0]), foot.cyl("strut", 0.55, 0.55, 1.2, [0, 2.7, 0], null, 24);
  sail.box("strut", 11.6, 0.35, 0.55, [0, 0.2, 0], null, 0.03), sail.box("strut", 11.6, 0.22, 0.4, [0, 34, 0], null, 0.02);
  for (const s of [-1, 1]) {
    sail.lay("solar", pleats(4.584, 33.6, 42), [s * 3.15, 17.1, 0]);
    // taut wires at both edges, battens across
    for (const e of [-2.33, 2.33]) sail.rod("strut", [s * 3.15 + e, 0.3, 0], [s * 3.15 + e, 34, 0], 0.014, 5);
    for (const h of [0.3, 17.1, 33.9]) sail.box("strut", 4.75, 0.09, 0.11, [s * 3.15, h, 0], null, 0.01);
  }
  // the mast: three long rods with rings
  const n = phone ? 16 : 32, step = 33.8 / n;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 6.283, b = ((i + 1) / 3) * 6.283, p = [Math.cos(a) * 0.4, Math.sin(a) * 0.4], r = [Math.cos(b) * 0.4, Math.sin(b) * 0.4];
    sail.rod("strut", [p[0], 0.3, p[1]], [p[0], 34, p[1]], 0.03, 5);
    for (let j = 0; j < n; j++) sail.rod("strut", [p[0], 0.3 + j * step, p[1]], [r[0], 0.3 + j * step, r[1]], 0.018, 4), sail.rod("strut", [p[0], 0.3 + j * step, p[1]], [r[0], 0.3 + (j + 1) * step, r[1]], 0.01, 3);
  }
  const footMade = foot.done(new THREE.Group()), sailMade = sail.done(new THREE.Group()), wings = [];
  for (const x of [-43.5, -30.5, 30.5, 43.5]) for (const way of [0, 1]) {
    const pivot = new THREE.Group(), blade = sailMade.clone();
    pivot.position.x = x, (blade.position.y = 3.3);
    pivot.add(footMade.clone(), blade);
    wings.push({ pivot, blade, way });
  }
  // turn every wing towards the Sun (or anything else): the cells look along dir
  const aim = (alpha, beta) => {
    for (const { pivot, blade, way } of wings) (pivot.rotation.x = alpha + way * pi), (blade.rotation.y = way ? pi - beta : beta);
  };
  aim(-pi / 2, 0);
  for (const s of [-1, 1]) {
    cyl("hull", 1.6, 1.6, 0.9, [s * 23.6, 0, 0], [0, 0, pi / 2], SIDE), ring("strut", 1.65, 0.1, [s * 23.6, 0, 0], [0, pi / 2, 0], 60);
    // radiators: three wings side by side, folded out aft and a little downwards, each of eight panels on hinges
    for (let i = -1; i <= 1; i++) frame([s * 17.5 + i * 3.7, -0.4, 2.5], [0.22, 0, 0], () => {
      const P = 2.72, GAP = 0.11, first = 0.75;
      for (let j = 0; j < 8; j++) {
        const z = first + j * (P + GAP) + P / 2;
        frame([0, 0, z], [j % 2 ? 0.014 : -0.014, 0, 0], () => box("radiator", 3.3, 0.055, P, [0, 0, 0], null, 0));
        if (j === 7) continue;
        const h = z + P / 2 + GAP / 2;
        // the hinge: knuckles on a pin, and the loops of the coolant hoses that bend with it
        rod("strut", [-1.66, 0, h], [1.66, 0, h], 0.016, 8);
        for (const x of [-1.45, -0.75, 0, 0.75, 1.45]) cyl("strut", 0.04, 0.04, 0.14, [x, 0, h], [0, 0, pi / 2], 14);
        for (const x of [-1.15, 1.15]) for (const up of [-1, 1]) hose("dark", [[x - 0.13, up * 0.04, h - 0.16], [x - 0.08, up * 0.19, h - 0.04], [x + 0.08, up * 0.19, h + 0.04], [x + 0.13, up * 0.04, h + 0.16]], 0.019, 18, 7);
      }
      // the lazy tongs that pushed them out, along both edges, and the beam at the far end
      for (const x of [-1.72, 1.72]) for (let j = 0; j < 8; j++) {
        const z0 = first + j * (P + GAP), z1 = z0 + P;
        rod("strut", [x, -0.11, z0], [x, 0.11, z1], 0.022, 6), rod("strut", [x * 1.012, 0.11, z0], [x * 1.012, -0.11, z1], 0.022, 6);
        cyl("strut", 0.05, 0.05, 0.07, [x, 0, (z0 + z1) / 2], [0, 0, pi / 2], 12);
      }
      const far_ = first + 8 * (P + GAP);
      box("strut", 3.6, 0.16, 0.14, [0, 0, far_], null, 0.02), box("hull", 3.4, 0.3, 0.55, [0, 0, 0.4], null, 0.03);
      for (const x of [-0.5, 0.5]) hose("foil", [[x, 0, 0.1], [x * 1.1, -0.35, -0.6], [x * 0.6, -0.1, -1.4]], 0.05, 20, 8);
    });
    frame([s * 17.5, -0.4, 2.4], null, () => box("cloth", 9, 0.9, 0.8, [0, 0, 0]));
  }

  // ---- modules. Laid along their own y: 0 = middle
  const module = (at, turn, r, long, { skin = "hull", rails = 6, cones = [0.62, 0.62], windows = [], bands = 3 } = {}) => frame(at, turn, () => {
    cyl(skin, r, r, long, [0, 0, 0], null, SIDE, true);
    for (const s of [-1, 1]) {
      const c = cones[s > 0 ? 1 : 0];
      frame([0, (s * long) / 2, 0], [s > 0 ? 0 : pi, 0, 0], () => { cyl(skin, r * c, r, 0.62, [0, 0.31, 0], null, SIDE, true), cyl("strut", r * c, r * c, 0.3, [0, 0.76, 0], null, 36), ring("strut", r * 0.995, 0.055, [0, 0, 0], [pi / 2, 0, 0], SIDE); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; box("strut", 0.1, 0.18, 0.12, [Math.cos(a) * (r * c + 0.03), 0.8, Math.sin(a) * (r * c + 0.03)], [0, -a, 0], 0); } });
    }
    for (let i = 1; i <= bands; i++) cyl("strut", r + 0.03, r + 0.03, 0.09, [0, (i / (bands + 1) - 0.5) * long, 0], null, SIDE, true);
    for (let i = 0; i < rails; i++) {
      const a = (i / rails) * 6.283 + 0.26, c = Math.cos(a), s = Math.sin(a), n = Math.max(2, Math.floor(long / 1.6));
      for (let k = 0; k < n; k++) { const m = ((k + 0.5) / n - 0.5) * (long - 0.4); if (random() < 0.85) grip([c * r, m - 0.5, s * r], [c * r, m + 0.5, s * r], [c, 0, s]); }
      // small things: boxes, pins, plugs with their cables
      if (random() < 0.8) { const m = (random() - 0.5) * (long - 1.6), b = a + 0.35; box(random() < 0.6 ? "cloth" : "strut", 0.5, 0.5 + random() * 0.5, 0.24, [Math.cos(b) * (r + 0.1), m, Math.sin(b) * (r + 0.1)], [0, pi / 2 - b, 0]); hose("dark", [[Math.cos(b) * (r + 0.16), m + 0.3, Math.sin(b) * (r + 0.16)], [Math.cos(b + 0.1) * (r + 0.07), m + 0.9, Math.sin(b + 0.1) * (r + 0.07)], [Math.cos(b - 0.05) * (r + 0.05), m + 1.7, Math.sin(b - 0.05) * (r + 0.05)]], 0.022, 14, 6); }
    }
    for (const [a, m, size = 0.26] of windows) frame([Math.cos(a) * r, m, Math.sin(a) * r], [0, pi / 2 - a, 0], () => { cyl("pane", size, size, 0.02, [0, 0, 0.03], [pi / 2, 0, 0], 32), ring("strut", size + 0.05, 0.05, [0, 0, 0.03], null, 32), cyl("cloth", size + 0.08, size + 0.08, 0.05, [size * 1.9, 0, 0.32], [pi / 2, 0, 1.0], 28); });
  });
  const deck = -4.75, aft = [pi / 2, 0, 0], across = [0, 0, pi / 2];
  // struts that hold the truss on the laboratory
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rod("strut", [a * 1.3, -2.1, b * 1.2], [a * 1.5, deck + 1.6, b * 2.6], 0.09, 10), rod("strut", [a * 1.3, -2.1, b * 1.2], [a * 1.5, deck + 1.6, b * 0.6], 0.07, 10);
  module([0, deck, 0], aft, 2.15, 8.0, { windows: [[pi / 2, 0.4, 0.3]] }); // Destiny
  module([0, deck, -8.3], aft, 2.2, 5.9, { bands: 2 }); // Harmony
  module([6.6, deck, -9.2], across, 2.24, 6.2, { bands: 2 }); // Columbus
  frame([10.6, deck, -9.2], null, () => { for (const [a, b] of [[1.5, 0], [-1.3, 0.6]]) box("cloth", 1.1, 1.1, 1.3, [0.4, a, b]), box("foil", 0.6, 0.5, 0.7, [0.7, a + 0.7, b - 0.3]); });
  module([-8.0, deck, -9.2], across, 2.2, 10.4, { skin: "hull", bands: 4, rails: 8, windows: [[-0.9, 3.6, 0.24]] }); // Kibo
  module([-5.4, deck + 3.55, -9.2], [0, 0, 0], 2.18, 2.9, { bands: 1, rails: 5, cones: [0.6, 0.72] }); // its store room
  // the open porch of Kibo with the experiments that stand out in space, its two round windows and its arm
  frame([-13.9, deck, -9.2], null, () => {
    for (const z of [-0.95, 0.95]) cyl("pane", 0.3, 0.3, 0.04, [0.02, 0.35, z], across, 32), ring("strut", 0.36, 0.06, [0.0, 0.35, z], [0, pi / 2, 0], 32);
    box("hull", 5.2, 2.2, 4.6, [-3.6, -0.6, 0]);
    for (const [a, b, m] of [[-2.0, 1.7, "cloth"], [-3.9, 1.7, "foil"], [-5.5, 1.6, "cloth"], [-2.4, -1.7, "foil"], [-4.4, -1.7, "cloth"]]) box(m, 1.4, 1.2 + random() * 0.6, 1.1, [a, 1.1, b]), box("dark", 0.6, 0.5, 0.5, [a, 2.0, b]);
    const P = [[-0.1, 1.5, 0], [-1.2, 3.9, 0.2], [-4.9, 4.4, 1.0], [-6.6, 2.7, 1.8]];
    for (let i = 0; i < 3; i++) rod("cloth", P[i], P[i + 1], 0.13, 16), cyl("strut", 0.2, 0.2, 0.42, P[i], [pi / 2, 0, 0], 20);
    box("strut", 0.4, 0.4, 0.4, P[3]);
  });
  // the front door: a docking tunnel and a capsule that has come up
  frame([0, deck, -12.2], [-pi / 2, 0, 0], () => {
    cyl("dark", 0.75, 1.05, 1.5, [0, 0.9, 0], null, 40), ring("strut", 0.85, 0.09, [0, 1.75, 0], aft, 40);
    cyl("hull", 1.98, 0.86, 3.3, [0, 3.5, 0], null, SIDE), cyl("radiator", 1.98, 1.98, 0.3, [0, 5.3, 0], null, SIDE), cyl("dark", 1.94, 1.94, 2.8, [0, 6.85, 0], null, SIDE);
    for (let i = 0; i < 4; i++) { const a = i * pi / 2 + 0.6; frame([Math.cos(a) * 1.75, 4.1, Math.sin(a) * 1.75], [0, -a, 0.32], () => box("hull", 0.4, 1.7, 0.95, [0, 0, 0])); frame([Math.cos(a + 0.78) * 1.98, 6.85, Math.sin(a + 0.78) * 1.98], [0, -a - 0.78, 0], () => box("dark", 0.5, 2.7, 0.06, [0.2, 0, 0], null, 0)); }
    for (const a of [2.0, 2.7]) frame([Math.cos(a) * 1.46, 3.6, Math.sin(a) * 1.46], [0, -a + pi / 2, 0], () => cyl("pane", 0.2, 0.2, 0.05, [0, 0, 0.08], [pi / 2 - 0.3, 0, 0], 28));
  });
  // aft: Unity with the air lock and the room of the cupola, then the Russian part
  module([0, deck, 7.4], aft, 2.2, 4.4, { bands: 2 });
  module([5.2, deck, 7.6], across, 1.95, 3.4, { skin: "cloth", bands: 1 }), cyl("hull", 1.05, 1.05, 2.4, [8.6, deck, 7.6], across, 40), ring("strut", 0.75, 0.1, [8.8, deck - 1.0, 7.6], aft, 36);
  for (const [a, b] of [[1.7, 1.2], [1.7, -1.2], [-1.7, 1.2], [-1.7, -1.2]]) ball("cloth", 0.55, [5.4, deck + a, 7.6 + b * 1.4]);
  module([-6.2, deck, 7.6], across, 2.2, 5.4, { bands: 2 });
  frame([-6.4, deck - 2.2, 7.6], null, () => { cyl("strut", 1.35, 1.35, 0.5, [0, -0.2, 0], null, 40), cyl("strut", 1.3, 0.62, 0.95, [0, -0.9, 0], null, 6), cyl("pane", 0.42, 0.42, 0.05, [0, -1.4, 0], null, 36); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.52; frame([Math.cos(a) * 0.86, -0.9, Math.sin(a) * 0.86], [0, pi / 2 - a, 0], () => (box("pane", 0.66, 0.6, 0.04, [0, 0, 0.0], [0.6, 0, 0], 0), box("cloth", 0.9, 0.08, 0.75, [0, 0.42, 0.55], [0.3, 0, 0]))); } });
  cyl("dark", 0.8, 1.2, 2.0, [0, deck, 11.4], aft, 40);
  module([0, deck, 17.6], aft, 2.05, 9.6, { skin: "cloth", bands: 5, cones: [0.55, 0.55] }), module([0, deck, 27.0], aft, 1.5, 4.0, { skin: "cloth", bands: 2, rails: 4 }), module([0, deck, 33.2], aft, 2.05, 6.4, { skin: "cloth", bands: 3 });
  for (const s of [-1, 1]) y.lay("solar", metric2(new THREE.PlaneGeometry(3.4, 11.5), 3.4, 11.5), [s * 8.2, deck, 33], [pi / 2, 0, pi / 2]), rod("strut", [s * 2, deck, 33], [s * 14, deck, 33], 0.06, 8);
  module([0, deck - 5.2, 27.5], [0, 0, 0], 2.05, 6.0, { skin: "cloth", bands: 3 }); // Nauka
  // a Soyuz at its port: ball, bell and drum in grey-green cloth, two small wings
  frame([0, deck - 3.0, 14.5], null, () => { cyl("dark", 0.6, 0.9, 1.4, [0, 0.2, 0], null, 28), ball("cloth", 1.12, [0, -1.5, 0], [1, 1.12, 1]), cyl("cloth", 0.75, 1.1, 2.1, [0, -3.4, 0], null, 40), cyl("cloth", 1.1, 1.3, 2.4, [0, -5.6, 0], null, 40); for (const s of [-1, 1]) y.lay("solar", metric2(new THREE.PlaneGeometry(1.4, 3.8), 1.4, 3.8), [s * 3.3, -5.6, 0], [0, 0, pi / 2]); });

  // ---- the long arm on its car: 17 m of white tubes with seven joints
  const shoulder = [-3.4, 1.6, -3.4], elbow = [-4.6, 7.7, -5.2], wrist = [-10.4, 6.9, -9.2];
  frame([-3.4, 0.35, -3.1], null, () => { box("cloth", 3.6, 2.4, 1.2, [0, 0, 0]), box("foil", 1.2, 1.4, 0.9, [-1.2, 0.2, -0.9]), box("strut", 4.4, 0.3, 1.5, [0, -1.2, 0]), cyl("strut", 0.4, 0.45, 0.7, [0, 1.2, -0.3], null, 28); });
  const limb = (a, b, r) => {
    const A = V(...a), way = V(...b).sub(A), long = way.length(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.clone().normalize()), at = (t) => A.clone().addScaledVector(way, t).toArray();
    y.lay("cloth", new THREE.CylinderGeometry(r, r, long - 0.5, 28, 1, true), at(0.5), q, [6.283 * r, long]);
    for (const t of [0.05, 0.33, 0.66, 0.95]) y.lay("strut", new THREE.CylinderGeometry(r + 0.025, r + 0.025, 0.12, 28), at(t), q, [1, 0.1]);
    const o = V(0, 1, 0).cross(way).normalize().multiplyScalar(r); if (o.lengthSq() < 0.01) o.set(r, 0, 0);
    for (const t of [0.2, 0.5, 0.8]) grip(V(...at(t - 0.06)).add(o).toArray(), V(...at(t + 0.06)).add(o).toArray(), o.clone().normalize().toArray());
    hose("dark", [at(0.04), V(...at(0.25)).addScaledVector(o, -1.15).toArray(), V(...at(0.75)).addScaledVector(o, -1.15).toArray(), at(0.96)], 0.03, 30, 6);
  };
  const joint = (at, turn) => { cyl("cloth", 0.27, 0.27, 0.78, at, turn, 32), cyl("strut", 0.285, 0.285, 0.09, at, turn, 32), cyl("strut", 0.2, 0.2, 0.92, at, turn, 24); };
  joint(shoulder, [0, 0, pi / 2]), joint([shoulder[0], shoulder[1] + 0.6, shoulder[2]], null), limb([shoulder[0], shoulder[1] + 0.8, shoulder[2]], elbow, 0.19), joint(elbow, [pi / 2, 0, 0.3]), limb([elbow[0] - 0.3, elbow[1], elbow[2]], wrist, 0.19);
  joint(wrist, [0.3, 0, 0]), joint([wrist[0] - 0.5, wrist[1] - 0.35, wrist[2]], [0, 0, pi / 2]);
  frame([wrist[0] - 0.95, wrist[1] - 0.8, wrist[2] - 0.1], [0, 0, 0.5], () => { cyl("cloth", 0.3, 0.3, 0.9, [0, 0, 0], null, 32), cyl("strut", 0.34, 0.34, 0.35, [0, -0.55, 0], null, 32), cyl("dark", 0.26, 0.26, 0.05, [0, -0.73, 0], null, 32), box("cloth", 0.2, 0.22, 0.3, [0.34, 0.1, 0]), cyl("lamp", 0.05, 0.05, 0.03, [0.34, -0.06, 0.12], null, 16); });
  for (const [x, z] of [[0.45, 0.1], [-0.45, -0.1]]) box("dark", 0.2, 0.2, 0.34, [elbow[0] + x, elbow[1] + 0.42, elbow[2] + z]), rod("strut", [elbow[0] + x, elbow[1] + 0.1, elbow[2] + z], [elbow[0] + x, elbow[1] + 0.35, elbow[2] + z], 0.03);

  // aerials and floodlights on their stalks
  for (const [x, z, h] of [[4.2, 0.4, 3.2], [-16.6, 0.6, 2.4], [12.4, -0.6, 2.8]]) rod("strut", [x, 2.1, z], [x, 2.1 + h, z], 0.045, 10), cyl("strut", 0.7, 0.05, 0.28, [x, 2.4 + h, z], [0.5, 0, 0.3], 40), rod("strut", [x, 2.3 + h, z], [x + 0.1, 3.0 + h, z + 0.2], 0.015);
  const lampsAt = [[-13.7, 3.3, 1.5], [-3.6, 3.2, 1.2], [5.5, 3.1, -1.0]];
  for (const [x, a, b] of lampsAt) rod("strut", [x, 2.1, b], [x, a, b], 0.035, 8), box("dark", 0.3, 0.2, 0.2, [x, a + 0.06, b]), cyl("lamp", 0.075, 0.075, 0.02, [x, a + 0.04, b - 0.11], [pi / 2, 0, 0], 20);
  const group = y.done(new THREE.Group());
  for (const w of wings) group.add(w.pivot);
  return { group, lampsAt, aim, sunny: SUNNY };
}
// a blanket that was folded up for the journey: it still zigzags a little, every fold catches the light on its own
function pleats(w, h, n) {
  const shape = new THREE.PlaneGeometry(w, h, 1, n), at = shape.attributes.position;
  for (let i = 0; i < at.count; i++) at.setZ(i, Math.round((at.getY(i) / h + 0.5) * n) % 2 ? 0.022 : -0.022);
  const flat = metric2(shape, w, h).toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}
function metric2(shape, w, h) {
  const uv = shape.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
  return shape;
}
