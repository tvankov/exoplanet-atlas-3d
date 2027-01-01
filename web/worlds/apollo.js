// The inside of Apollo's command module, after the original: a cone with the hatch tunnel at its tip, the great main
// display console hung over the three couches (laid out after NASA's drawing of it), the side hatch over the crew's
// heads, five windows, and the navigator's station at their feet.
//
// Two frames of axes are used. The cabin's own: x = R (to the crew's right), y = U (towards the tip of the cone),
// z = H (towards the crew's heads). And the eye's, in which one looks out of the right-hand window along -z.
// The window is square to the eye, so the cabin is tipped by the half angle of the cone.
import * as THREE from "three";
import { V, rand } from "./kit.js";
import { surface, yard } from "./iss.js";
import { worked, cabinRoom } from "./orion.js";

const HALF = (33 * Math.PI) / 180, TAN = Math.tan(HALF), Q = Math.PI / 2;
export const CONE = { floor: -0.82, roof: 1.45, at0: 1.09 / Math.cos(HALF), window: [0.71, 1.03] }; // at0: radius at eye height
export const radius = (u) => CONE.at0 - TAN * u;
// the cabin's axes as seen from the eye: a proper rotation
export const TIP = new THREE.Matrix4().makeBasis(V(0, -Math.sin(HALF), -Math.cos(HALF)), V(0, Math.cos(HALF), -Math.sin(HALF)), V(1, 0, 0));

// a painted canvas as a texture (colour), or as the height of a surface (bump)
const painted = (wide, high, draw, colour = true) => {
  const c = document.createElement("canvas");
  (c.width = wide), (c.height = high), draw(c.getContext("2d"));
  const map = new THREE.CanvasTexture(c);
  if (colour) map.colorSpace = THREE.SRGBColorSpace;
  return (map.anisotropy = 8), map;
};
const GREY = "#747b82", INK = "#eceae0";
const dot = (g, x, y, r, fill) => ((g.fillStyle = fill), g.beginPath(), g.arc(x, y, r, 0, 6.3), g.fill());
const crinkle = (g, wide, high, random, n) => {
  (g.fillStyle = GREY), g.fillRect(0, 0, wide, high);
  for (let i = 0; i < n; i++) dot(g, random() * wide, random() * high, 0.4 + random() * 1.2, `rgba(${random() < 0.5 ? "30,34,40" : "200,206,214"},${random() * 0.14})`);
};

// ---- the main display console. Everything on it is given in the dots of NASA's drawing (700 wide): it is painted and
// built from the one list
const OUTLINE = [[36, 655], [36, 505], [105, 418], [120, 418], [196, 358], [213, 358], [213, 412], [268, 412], [268, 345], [458, 357], [458, 412], [512, 412], [512, 357], [526, 357], [592, 425], [636, 425], [698, 520], [733, 655], [532, 655], [500, 604], [446, 604], [425, 665], [335, 665], [318, 596], [276, 596], [232, 655]];
const SCALE = 1.7 / 700, MX = 385, MY = 505; // metres to a dot, and the middle of the drawing
const mx = (x) => (x - MX) * SCALE, my = (y) => (MY - y) * SCALE;

// rows of switches: [from x, y, how many, step, lettering over the group]
const SWITCHES = [
  [45, 566, 5, 14, "ABORT SYSTEM"], [45, 590, 4, 14, "RCS"], [52, 632, 7, 14, "STABILIZATION & CONTROL"], [146, 632, 5, 13, "SCS"], [150, 578, 3, 13, "ATT"],
  [283, 430, 5, 14, "SPS"], [283, 468, 5, 14, "GIMBAL"], [285, 525, 6, 13, "CM RCS PRPLNT"], [285, 548, 8, 13, "SM RCS"], [362, 525, 7, 13, "RCS IND"], [362, 572, 6, 14, "SERVICE PROPULSION"],
  [384, 450, 4, 14, "CRYOGENIC"], [524, 478, 3, 14, "O2 FANS"], [524, 570, 9, 14, "FUEL CELL REACTANTS"], [524, 598, 10, 14, "DC INDICATORS"], [560, 632, 6, 14, "AC INVERTER"], [590, 510, 3, 14, "CABIN"], [592, 545, 3, 14, "SUIT CIRCUIT"], [662, 602, 3, 14, "COMM"], [662, 632, 3, 14, "POWER"], [53, 385, 5, 14, "EPS"], [590, 392, 4, 14, "UTILITY"],
];
const DIALS = [[186, 399, 13], [88, 500, 10], [115, 568, 10], [306, 612, 9], [471, 568, 7], [486, 568, 7], [505, 568, 7], [650, 513, 10], [655, 536, 10], [701, 601, 10]];
const KNOBS = [[375, 466, 11], [375, 497, 11], [132, 431, 12], [659, 555, 11], [692, 562, 11], [706, 627, 12], [500, 588, 10], [468, 588, 9], [306, 640, 10], [629, 505, 9]];
const FLAGS = [[403, 497], [427, 497], [452, 497], [427, 522], [452, 522]]; // the round talkback indicators
const TAPES = [[283, 444, 2], [446, 430, 2], [465, 430, 2], [486, 430, 2], [529, 430, 2], [551, 430, 2], [573, 430, 2], [476, 490, 1], [495, 490, 1], [148, 560, 3]];
const BALLS = [[248, 447, 29], [135, 521, 29]];
const LIGHTS = [[311, 383], [369, 383]]; // caution and warning: two blocks, five by four
const PLATES = [[36, 418, 210, 655], [213, 358, 278, 620], [280, 345, 458, 600], [460, 412, 512, 600], [515, 357, 640, 655], [642, 440, 735, 655], [335, 585, 425, 665]];

const console_ = () => {
  const random = rand(108), K = 3, wide = 700 * K, high = 320 * K, parts = [];
  const light = document.createElement("canvas");
  (light.width = wide), (light.height = high);
  const l = light.getContext("2d");
  (l.fillStyle = "#000"), l.fillRect(0, 0, wide, high);
  const ox = MX - 350, oy = MY - 160; // the drawing's corner that falls on the canvas's
  l.scale(K, K), l.translate(-ox, -oy), (l.textAlign = "center");
  const map = painted(wide, high, (g) => {
    crinkle(g, wide, high, random, 26000);
    g.scale(K, K), g.translate(-ox, -oy), (g.textAlign = "center");
    const word = (text, x, y, size = 4.6) => { for (const [ctx, fill] of [[g, INK], [l, "#5f7350"]]) (ctx.fillStyle = fill), (ctx.font = `700 ${size}px Arial Narrow, Arial, sans-serif`), ctx.fillText(text, x, y); };
    // the separate plates of the console, each framed and screwed down
    for (const [x0, y0, x1, y1] of PLATES) {
      (g.strokeStyle = "#474d54"), (g.lineWidth = 2.4), g.strokeRect(x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4);
      for (let x = x0 + 9; x < x1; x += 36) for (const y of [y0 + 7, y1 - 7]) dot(g, x, y, 2.2, "#3b4046"), parts.push({ type: "screw", x, y });
    }
    const frame = (x0, y0, x1, y1) => ((g.strokeStyle = INK), (g.lineWidth = 0.8), g.strokeRect(x0, y0, x1 - x0, y1 - y0));
    for (const [x, y, n, step, name] of SWITCHES) {
      frame(x - step / 2 - 1, y - 12, x + (n - 0.5) * step + 1, y + 13), (g.fillStyle = GREY), g.fillRect(x + ((n - 1) * step) / 2 - name.length * 1.35, y - 15, name.length * 2.7, 5), word(name, x + ((n - 1) * step) / 2, y - 10.5);
      for (let i = 0; i < n; i++) dot(g, x + i * step, y, 3.6, "#41464d"), parts.push({ type: "toggle", x: x + i * step, y, up: random() < 0.6 }), word(random() < 0.5 ? "ON" : "AUTO", x + i * step, y + 11, 3.2), parts.push({ type: "wicket", x: x + i * step - step / 2, y });
      parts.push({ type: "wicket", x: x + (n - 0.5) * step, y });
    }
    for (const [x, y, r] of DIALS) {
      dot(g, x, y, r + 2.4, "#3b4046"), dot(g, x, y, r, "#0b0c0e");
      for (const ctx of [g, l]) for (let i = 0; i < 21; i++) { const a = 2.4 + i * 0.232; (ctx.strokeStyle = ctx === g ? INK : "#47543c"), (ctx.lineWidth = i % 5 ? 0.35 : 0.9), ctx.beginPath(), ctx.moveTo(x + Math.cos(a) * r * 0.68, y + Math.sin(a) * r * 0.68), ctx.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9), ctx.stroke(); }
      parts.push({ type: "bezel", x, y, r: r + 1 }, { type: "needle", x, y, r, turn: 2.6 + random() * 4 });
    }
    for (const [x, y, r] of KNOBS) {
      dot(g, x, y, r + 2, "#3b4046");
      for (let i = 0; i < 9; i++) { const a = -3.6 + i * 0.52; (g.strokeStyle = INK), (g.lineWidth = 0.7), g.beginPath(), g.moveTo(x + Math.cos(a) * (r + 2.6), y + Math.sin(a) * (r + 2.6)), g.lineTo(x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5)), g.stroke(); }
      parts.push({ type: "knob", x, y, r, turn: random() * 3 - 1.5 });
    }
    for (const [x, y] of FLAGS) dot(g, x, y, 10, "#2e3238"), parts.push({ type: "flag", x, y });
    for (const [x, y, k] of TAPES) {
      (g.fillStyle = "#24272c"), g.fillRect(x - 8, y - 2, 16 * k - (k - 1) * 4, 31);
      for (let j = 0; j < k; j++) {
        const at = x - 6 + j * 12;
        (g.fillStyle = "#0b0c0e"), g.fillRect(at, y, 10, 27);
        for (const ctx of [g, l]) for (let i = 0; i < 9; i++) (ctx.fillStyle = ctx === g ? INK : "#47543c"), ctx.fillRect(at + 1.5, y + 2 + i * 2.9, i % 4 ? 3 : 5, 0.6);
        parts.push({ type: "pointer", x: at + 7, y: y + 5 + random() * 18 });
      }
    }
    for (const [x, y] of LIGHTS) {
      (g.fillStyle = "#1c1f23"), g.fillRect(x - 4, y - 3, 56, 30);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) parts.push({ type: (x === 311 && i === 1 && j === 1) || (x === 369 && i === 3 && j === 2) ? "lamp" : "tile", x: x + i * 10.6 + 4, y: y + j * 7 + 2 });
    }
    parts.push({ type: "alarm", x: 298, y: 391 }, { type: "alarm", x: 62, y: 528 }), word("MASTER ALARM", 298, 405, 3.6);
    // the computer's keyboard and lit figures
    frame(216, 484, 281, 560), word("DSKY", 248, 482);
    (g.fillStyle = "#0c0f10"), g.fillRect(250, 488, 27, 36), g.fillRect(222, 488, 24, 36);
    for (const ctx of [g, l]) {
      ctx.textAlign = "right", (ctx.fillStyle = "#58ff96"), (ctx.font = "700 5.4px monospace");
      ["11", "16 62", "+25820", "+00110", "+04912"].forEach((line, i) => ctx.fillText(line, 275, 494.5 + i * 6.4));
      (ctx.fillStyle = "#d9c56a"), (ctx.font = "700 3.6px Arial");
      ["UPLINK", "TEMP", "STBY", "KEY REL", "OPR ERR"].forEach((line, i) => ctx.fillText(line, 243, 494.5 + i * 6.4));
      ctx.textAlign = "center";
    }
    const keys = ["VERB", "+", "7", "8", "9", "CLR", "NOUN", "−", "4", "5", "6", "PRO", "", "0", "1", "2", "3", "ENTR", ""];
    (g.fillStyle = "#1a1d21"), g.fillRect(222, 529, 57, 28);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) parts.push({ type: "key", x: 227.5 + i * 9.2, y: 534 + j * 8.8 }), word(keys[(j * 6 + i) % keys.length], 227.5 + i * 9.2, 535.5 + j * 8.8, 2.8);
    // the clock of the mission
    (g.fillStyle = "#0c0f10"), g.fillRect(372, 418, 36, 12);
    for (const ctx of [g, l]) (ctx.fillStyle = "#e9f7c0"), (ctx.font = "700 7.4px monospace"), ctx.fillText("069:08:16", 390, 427);
    word("MISSION TIMER", 390, 415), word("ENTRY MONITOR SYSTEM", 165, 414), word("FDAI", 248, 414), word("FUEL CELLS", 488, 420), word("CRYO TANKS", 551, 424), word("ELECTRICAL POWER", 575, 660), word("FLIGHT CONTROL", 100, 660), word("CAUTION & WARNING", 364, 370, 6);
    // the scroll of the entry monitor
    (g.fillStyle = "#1d2023"), g.fillRect(147, 420, 36, 42), (g.fillStyle = "#c9c3a4"), g.fillRect(151, 424, 28, 34), (g.strokeStyle = "#3d3a2c"), (g.lineWidth = 0.5);
    for (let i = 0; i < 6; i++) g.beginPath(), g.moveTo(151, 428 + i * 5), g.quadraticCurveTo(165, 434 + i * 5, 179, 452 + i * 3), g.stroke();
  });
  const glow = new THREE.CanvasTexture(light);
  glow.colorSpace = THREE.SRGBColorSpace;
  // (the cap of an extruded shape is mapped in metres: bring the canvas onto it)
  for (const t of [map, glow]) t.repeat.set(1 / (700 * SCALE), 1 / (320 * SCALE)), t.offset.set(0.5, 0.5);
  const material = new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.5, roughness: 0.55, metalness: 0.3, emissive: 0xffffff, emissiveMap: glow, emissiveIntensity: 0.55 });
  return { material, parts };
};

// a smaller panel of the side walls and of the bay: the same paint, lettering and hardware
const sidePanel = (seed, title, breakers) => {
  const random = rand(seed), parts = [];
  const map = painted(512, 512, (g) => {
    crinkle(g, 512, 512, random, 5000), (g.textAlign = "center");
    const word = (text, x, y, size = 17) => ((g.fillStyle = INK), (g.font = `700 ${size}px Arial Narrow, Arial, sans-serif`), g.fillText(text, x, y));
    (g.strokeStyle = "#474d54"), (g.lineWidth = 8), g.strokeRect(8, 8, 496, 496);
    for (const x of [26, 486]) for (const y of [26, 486]) dot(g, x, y, 10, "#3b4046"), parts.push({ type: "screw", x, y });
    word(title, 256, 46, 26);
    for (let r = 0; r < 5; r++) {
      const y = 108 + r * 84, toggles = !breakers && r % 2 === 0, n = toggles ? 6 : 9, step = 420 / (n - 1);
      (g.strokeStyle = INK), (g.lineWidth = 2.5), g.strokeRect(24, y - 36, 464, 72), word(["MAIN A", "MAIN B", "BAT BUS", "ECS", "COMM", "PYRO", "SIG COND"][(seed + r) % 7], 256, y - 25, 15);
      for (let i = 0; i < n; i++) {
        const x = 46 + i * step;
        dot(g, x, y + 4, toggles ? 17 : 15, "#41464d");
        parts.push(toggles ? { type: "toggle", x, y: y + 4, up: random() < 0.5 } : { type: random() < 0.1 ? "popped" : "breaker", x, y: y + 4 });
        if (toggles && i < n - 1) parts.push({ type: "wicket", x: x + step / 2, y: y + 4 });
        word(String(r * 10 + i + 1), x, y + 34, 11);
      }
    }
  });
  return { material: new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.5, roughness: 0.55, metalness: 0.3 }), parts };
};

// Cloth with a true relief. Its height is worked out point by point (the threads going over and under, the slack of
// the cloth in folds, the quilted channels and their stitches) and from that the slant of every point, so that light
// catches it as it does cloth; the same height darkens the hollows in its colour.
const woven = (seed, W, H, o) => {
  const random = rand(seed), grid = Float32Array.from({ length: 64 * 64 }, random);
  const smooth = (t) => t * t * (3 - 2 * t), at = (i, j) => grid[((j & 63) << 6) | (i & 63)];
  const soft = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
  const high = new Float32Array(W * H), colour = new Uint8ClampedArray(W * H * 4), normal = new Uint8Array(W * H * 4), P = o.thread;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const cx = Math.floor(x / P), cy = Math.floor(y / P), fx = (x / P) % 1, fy = (y / P) % 1;
    // (a basket weave: warp on top in one field, weft in the next)
    const over = (cx + cy) & 1, thread = over ? Math.sin(Math.PI * fx) * (0.75 + 0.25 * Math.sin(Math.PI * fy)) : Math.sin(Math.PI * fy) * (0.75 + 0.25 * Math.sin(Math.PI * fx));
    const slub = at(over ? cx : cy, over ? 7 : 29);
    // folds: long ridges, drawn out across the cloth
    const ridge_ = soft(x / 74 + 3, y / 61), small_ = soft(x / 27 + 17, y / 31 + 5);
    let h = thread * (1.15 + slub * 0.5) + (ridge_ * ridge_ * 0.7 + small_ * 0.22) * o.fold, dark = 0, stitch = 0;
    if (o.channel) {
      const d = Math.min(y % o.channel, o.channel - (y % o.channel));
      h += 15 * (1 - Math.exp(-((d / 17) ** 2))), dark += 0.34 * Math.exp(-((d / 9) ** 2));
      if (d < 2.5 && x % 17 < 11) stitch = 1;
      if (d >= 2.5 && d < 7) h += Math.sin(((x % 17) / 17) * Math.PI * 2) * 0.9; // (the cloth puckers between the stitches)
    }
    for (const inset of o.seams) {
      const d = Math.min(Math.abs(x - inset), Math.abs(x - (W - inset)), o.channel ? 1e9 : Math.abs(y - inset), o.channel ? 1e9 : Math.abs(y - (H - inset)));
      if (d < 9) h -= 4 * Math.exp(-((d / 4) ** 2));
      if (d < 2.5 && (x + y) % 17 < 11) stitch = 1;
    }
    if (stitch) h += 2.4;
    high[y * W + x] = h;
    const stain = soft(x / 70 + 21, y / 70 + 5), soil = Math.max(0, stain - 0.56) * 1.3, tone = (0.82 + thread * 0.2 + slub * 0.08 + (random() - 0.5) * 0.07) * (1 - dark - soil * 0.45) * (0.97 + 0.06 * ridge_), k = (y * W + x) * 4;
    colour[k] = (stitch ? 112 : o.tint[0]) * tone, colour[k + 1] = (stitch ? 106 : o.tint[1]) * tone * (1 - soil * 0.06), colour[k + 2] = (stitch ? 90 : o.tint[2]) * tone * (1 - soil * 0.16), colour[k + 3] = 255;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (high[y * W + Math.min(W - 1, x + 1)] - high[y * W + Math.max(0, x - 1)]) * 0.5, dy = (high[Math.min(H - 1, y + 1) * W + x] - high[Math.max(0, y - 1) * W + x]) * 0.5;
    const n = 1 / Math.hypot(dx * 0.9, dy * 0.9, 1), k = (y * W + x) * 4;
    normal[k] = 128 - dx * 0.9 * n * 127, normal[k + 1] = 128 + dy * 0.9 * n * 127, normal[k + 2] = 128 + n * 127, normal[k + 3] = 255;
  }
  const map = painted(W, H, (g) => (g.putImageData(new ImageData(colour, W, H), 0, 0), o.over?.(g, random)));
  const slant = painted(W, H, (g) => g.putImageData(new ImageData(new Uint8ClampedArray(normal), W, H), 0, 0), false);
  return new THREE.MeshStandardMaterial({ color: o.color, map, normalMap: slant, normalScale: new THREE.Vector2(o.deep, o.deep), roughness: 0.82 });
};

// the glass-fibre cloth of the couches, quilted in channels
const couchCloth = (seed) => woven(seed, 512, 1024, { thread: 6, fold: 7, channel: 190, seams: [24, 42], tint: [190, 193, 192], color: 0xb4b8bc, deep: 1.0 });

// beta cloth of the sacks: every one its own, with its seam, patches of hook-and-loop and its tag
const sackCloth = (seed) => woven(100 + seed, 512, 512, {
  thread: 5, fold: 11, channel: 0, seams: [20, 34], tint: [190, 189, 180], color: 0x8b8c88, deep: 1.0,
  over: (g, random) => {
    for (let i = 0; i < 2; i++) {
      const x = 56 + random() * 320, y = i ? 380 : 60 + random() * 40;
      (g.fillStyle = "#77705e"), g.fillRect(x, y, 78, 44);
      for (let n = 0; n < 700; n++) (g.fillStyle = `rgba(${random() < 0.5 ? "30,28,22" : "210,200,170"},0.55)`), g.fillRect(x + random() * 76, y + random() * 42, 2, 2);
    }
    const x = 130 + random() * 140, y = 170 + random() * 140;
    (g.fillStyle = "#d9d5c6"), g.fillRect(x, y, 140, 58), (g.fillStyle = "#33302a"), (g.font = "700 22px monospace"), g.fillText(["FOOD B-3", "LiOH  A-7", "CAMERA R1", "HYGIENE L2"][seed % 4], x + 10, y + 26), (g.font = "700 14px monospace"), g.fillText(`P/N V36-${600100 + seed * 137}`, x + 10, y + 47);
  },
});

// the soft dark that gathers where a thing sits on the wall
const shadowMap = () => painted(128, 128, (g) => {
  g.clearRect(0, 0, 128, 128), (g.shadowColor = "rgba(0,0,0,0.9)"), (g.shadowBlur = 20), (g.shadowOffsetX = 200), (g.fillStyle = "#000");
  g.fillRect(22 - 200, 22, 84, 84), g.fillRect(22 - 200, 22, 84, 84);
});

// a small printed plate: what a locker holds, or a warning
const placard = (lines, warn = false) => {
  const map = painted(256, 96, (g) => {
    (g.fillStyle = warn ? "#c9a21e" : "#c6c3b6"), g.fillRect(0, 0, 256, 96);
    if (warn) { g.fillStyle = "#191713"; for (let x = -96; x < 256; x += 28) g.beginPath(), g.moveTo(x, 0), g.lineTo(x + 14, 0), g.lineTo(x + 30, 16), g.lineTo(x + 16, 16), g.fill(); }
    (g.strokeStyle = "#191713"), (g.lineWidth = 4), g.strokeRect(5, 5, 246, 86), (g.fillStyle = "#191713"), (g.textAlign = "center");
    lines.forEach((line, i) => ((g.font = `700 ${i ? 19 : 28}px Arial Narrow, Arial, sans-serif`), g.fillText(line, 128, (warn ? 48 : 40) + i * 27)));
    const random = rand(lines[0].length * 7);
    for (let i = 0; i < 240; i++) dot(g, random() * 256, random() * 96, 0.5 + random() * 1.5, `rgba(60,50,35,${random() * 0.3})`);
  });
  return new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0.1 });
};

// what tells worked metal from grey plastic: the grain of its finishing, fine scratches, and dull patches where hands
// have been. One canvas each for how rough it is, how deep it is cut and how its tone runs
const metalMaps = (seed, along) => {
  const random = rand(seed), S = 512;
  const sheet = (base, draw, colour) => painted(S, S, (g) => {
    (g.fillStyle = base), g.fillRect(0, 0, S, S);
    if (!along) g.translate(S, 0), g.rotate(Math.PI / 2);
    draw(g);
  }, colour);
  const grain = (g, n, dark, light, most) => { for (let i = 0; i < n; i++) (g.fillStyle = `rgba(${random() < 0.5 ? dark : light},${random() * most})`), g.fillRect(random() * S, random() * S - 80, random() < 0.8 ? 1 : 2, 40 + random() * 220); };
  const scratches = (g, n, ink) => { for (let i = 0; i < n; i++) { const x = random() * S, y = random() * S, a = random() * 6.3, l = 6 + random() * random() * 90; (g.strokeStyle = `rgba(${ink},${0.25 + random() * 0.55})`), (g.lineWidth = 0.6 + random() * 0.8), g.beginPath(), g.moveTo(x, y), g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l), g.stroke(); } };
  const patches = (g, n, ink, most) => { for (let i = 0; i < n; i++) { const x = random() * S, y = random() * S, r = 12 + random() * 70, shade = g.createRadialGradient(x, y, 0, x, y, r); shade.addColorStop(0, `rgba(${ink},${random() * most})`), shade.addColorStop(1, `rgba(${ink},0)`), (g.fillStyle = shade), g.fillRect(x - r, y - r, r * 2, r * 2); } };
  // (green of the rough map multiplies the roughness: dark is polished, light is dull)
  const rough = sheet("#9a9a9a", (g) => (grain(g, 2200, "60,60,60", "220,220,220", 0.2), patches(g, 46, "255,255,255", 0.5), patches(g, 30, "30,30,30", 0.35), scratches(g, 150, "20,20,20")), false);
  const bump = sheet("#808080", (g) => (grain(g, 1500, "0,0,0", "255,255,255", 0.16), scratches(g, 110, "0,0,0")), false);
  const map = sheet("#e2e2e2", (g) => (grain(g, 900, "110,114,120", "255,255,255", 0.1), patches(g, 34, "88,90,96", 0.2), scratches(g, 120, "255,255,255")), true);
  for (const t of [rough, bump, map]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { map, roughnessMap: rough, bumpMap: bump };
};

// A picture laid on a part at its true size. Left to itself every face takes the whole picture, however long and
// narrow it is, and brushed metal stretched like that looks like a plank
const TILE = 0.25; // metres of metal one picture of it covers
const lay = (geo) => {
  const { type, parameters: q } = geo, uv = geo.attributes.uv, at = geo.attributes.position, n = geo.attributes.normal;
  if (type === "BoxGeometry") {
    const size = [q.width, q.height, q.depth];
    for (let i = 0; i < uv.count; i++) {
      const out = Math.abs(n.getX(i)) > 0.5 ? 0 : Math.abs(n.getY(i)) > 0.5 ? 1 : 2;
      let [a, b] = [0, 1, 2].filter((k) => k !== out);
      if (size[a] > size[b]) [a, b] = [b, a]; // (the grain runs the long way)
      uv.setXY(i, at.getComponent(i, a) / TILE, at.getComponent(i, b) / TILE);
    }
  } else if (type === "CylinderGeometry") {
    const side = (q.radialSegments + 1) * ((q.heightSegments ?? 1) + 1);
    for (let i = 0; i < side; i++) uv.setXY(i, (uv.getX(i) * 6.2832 * Math.max(q.radiusTop, q.radiusBottom)) / TILE, (uv.getY(i) * q.height) / TILE);
  } else if (type === "TorusGeometry") {
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 6.2832 * q.radius) / TILE, (uv.getY(i) * 6.2832 * q.tube) / TILE);
  } else if (type === "ExtrudeGeometry") for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / TILE, uv.getY(i) / TILE);
};
// the same for padded cloth: the face one sees keeps the picture as it is, its edges take a strip of it at the same scale
const wrapCloth = (geo, main) => {
  const { width, height, depth } = geo.parameters, size = [width, height, depth], uv = geo.attributes.uv, at = geo.attributes.position, n = geo.attributes.normal;
  const [across, down] = [0, 1, 2].filter((k) => k !== main);
  for (let i = 0; i < uv.count; i++) {
    const out = Math.abs(n.getX(i)) > 0.5 ? 0 : Math.abs(n.getY(i)) > 0.5 ? 1 : 2;
    if (out === main) continue;
    const a = out === across ? main : across, b = out === down ? main : down;
    uv.setXY(i, at.getComponent(i, a) / size[across] + 0.5, at.getComponent(i, b) / size[down] + 0.5);
  }
};

// knurling: two sets of grooves crossing, cut round a plug or a knob
const knurling = () => {
  const map = painted(256, 64, (g) => {
    (g.fillStyle = "#fff"), g.fillRect(0, 0, 256, 64), (g.strokeStyle = "#000"), (g.lineWidth = 2.6);
    for (const turn of [1, -1]) for (let k = -10; k < 42; k++) g.beginPath(), g.moveTo(k * 8, 0), g.lineTo(k * 8 + turn * 64, 64), g.stroke();
  }, false);
  return (map.wrapS = map.wrapT = THREE.RepeatWrapping), map;
};

// a braided sleeve
const braid = (tone) => {
  const map = painted(64, 64, (g) => {
    (g.fillStyle = "#3c3c3c"), g.fillRect(0, 0, 64, 64), (g.lineWidth = 6);
    for (const [turn, shade] of [[1, "#e8e8e8"], [-1, "#a9a9a9"]]) for (let k = -4; k <= 8; k++) (g.strokeStyle = shade), g.beginPath(), g.moveTo(k * 16, 0), g.lineTo(k * 16 + turn * 64, 64), g.stroke();
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping, map.repeat.set(1, 2);
  return new THREE.MeshStandardMaterial({ color: tone, map, bumpMap: map, bumpScale: 1.4, roughness: 0.68, metalness: 0.15 });
};

// the ball of an attitude indicator: sky pale, ground black, ruled every thirty degrees
const ballMap = () => painted(512, 256, (g) => {
  (g.fillStyle = "#c9ccd0"), g.fillRect(0, 0, 512, 128), (g.fillStyle = "#14161a"), g.fillRect(0, 128, 512, 128), (g.textAlign = "center"), (g.font = "700 15px Arial");
  for (let i = 0; i < 12; i++) for (const [y, ink] of [[0, "#22252a"], [128, "#e6e6e0"]]) {
    (g.fillStyle = ink), g.fillRect(i * 42.67, y, 1.6, 128);
    for (let j = 1; j < 6; j++) g.fillRect(i * 42.67 - 7, y + j * 21.3, 15, 1.3);
    g.fillText(String(i * 3).padStart(2, "0"), i * 42.67 + 21, y + (y ? 24 : 112));
  }
  (g.fillStyle = "#d8812a"), g.fillRect(0, 126, 512, 4);
});

export function apolloCabin(renderer) {
  const group = new THREE.Group(), body = new THREE.Group(), lamps = new THREE.Group(), random = rand(68), black = surface("dark"), y_ = yard();
  body.quaternion.setFromRotationMatrix(TIP), group.add(body), body.updateMatrix();
  const mesh = (geometry, material, at = [0, 0, 0], turn = null, into = body) => { if (material.userData?.metal) lay(geometry); const m = new THREE.Mesh(geometry, material); m.position.set(...at); if (turn) m.rotation.set(...turn); into.add(m); return m; };
  const block = (w, h, d, material, at, turn, into) => mesh(new THREE.BoxGeometry(w, h, d), material, at, turn, into);
  const rod = (a, b, r, material, into = body) => {
    const d = V(...b).sub(V(...a)), long = d.length(), m = mesh(new THREE.CylinderGeometry(r, r, long, 28), material, V(...a).addScaledVector(d, 0.5).toArray(), null, into);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()), fittings.push([into, V(...a), d.clone(), long, r, material]);
    return m;
  };
  const fittings = []; // (set on at the end, when the shapes of the small hardware are known)
  const std = (o) => new THREE.MeshStandardMaterial(o);

  // ---- materials
  const paint = (r, g, b) => worked(`
    float n = film4(vAt * 9.0), grime = smoothstep(0.45, 0.8, film4(vAt * 3.3 + 7.0)), wear = smoothstep(0.62, 0.86, film4(vAt * 27.0));
    float chip = smoothstep(0.735, 0.76, film4(vAt * 61.0 + 3.0)) * smoothstep(0.42, 0.7, film4(vAt * 8.0 + 11.0)) * near;
    float scratch = smoothstep(0.965, 0.995, ridge(vec3(vAt.x * 190.0 + vAt.y * 40.0, vAt.y * 9.0, vAt.z * 190.0))) * smoothstep(0.55, 0.75, film4(vAt * 5.0)) * near;
    float peel = noise(vAt * 260.0) - 0.5;
    col = vec3(${r}, ${g}, ${b}) * (0.84 + 0.32 * n) * (1.0 - 0.3 * grime) * (1.0 + 0.1 * peel * near) + wear * 0.045 + scratch * 0.1;
    col = mix(col, vec3(0.34, 0.33, 0.3), chip);
    metal_ = mix(0.25, 0.85, chip); rough_ = mix(0.5 + 0.22 * n + 0.15 * grime, 0.34, chip) - scratch * 0.15;
    relief = (peel * 0.00055 + (noise(vAt * 90.0) - 0.5) * 0.0005) * near - chip * 0.0008 - scratch * 0.0003;`);
  const wallPaint = paint(0.17, 0.19, 0.2), trim = paint(0.11, 0.125, 0.14);
  wallPaint.side = THREE.DoubleSide;
  const beta = worked(`float fold = ridge(vAt * 9.0 + film4(vAt * 4.0) * 2.0), weave = noise(vAt * 420.0); col = vec3(0.19, 0.185, 0.168) * (0.84 + 0.3 * film4(vAt * 6.0)) * (0.92 + 0.16 * weave * near); relief = fold * fold * 0.008; rough_ = 0.9;`);
  const sacks = [0, 1, 2, 3].map(sackCloth), sleeves = [braid(0x2a2c30), braid(0x77746a), braid(0x4d4331)];
  const drawn = metalMaps(5, true), turned = metalMaps(9, false);
  const chrome = std({ color: 0xc4c8cf, metalness: 1, roughness: 0.3, bumpScale: 0.25, ...turned }), steel = std({ color: 0x80848b, metalness: 1, roughness: 0.55, bumpScale: 0.5, ...turned }), alu = std({ color: 0xaab0b9, metalness: 1, roughness: 0.55, bumpScale: 0.6, ...drawn });
  const knob = std({ color: 0x0e0f11, roughness: 0.38 }), ivory = std({ color: 0xcfccc0, roughness: 0.6 }), red = std({ color: 0x8d1f14, roughness: 0.4 }), velcro = std({ color: 0x3a3427, roughness: 1 });
  const amber = std({ color: 0x3a2503, emissive: 0xff9a14, emissiveIntensity: 0.8, roughness: 0.3 }), alarm = std({ color: 0x3a0704, emissive: 0xff2a14, emissiveIntensity: 0.35, roughness: 0.25 }), smoked = std({ color: 0x9a9c94, roughness: 0.25, metalness: 0.1 });
  const webbing = std({ color: 0x23252b, roughness: 0.85, bumpMap: painted(8, 64, (g) => { for (let y = 0; y < 64; y += 8) (g.fillStyle = "#fff"), g.fillRect(0, y, 8, 4); }, false), bumpScale: 1.5 });
  for (const m of [chrome, steel, alu]) m.userData.metal = true;
  const knurl = std({ color: 0xa4a7ad, metalness: 1, roughness: 0.36, bumpMap: knurling(), bumpScale: 2.5 });
  const glass = std({ color: 0x05070b, roughness: 0.04, metalness: 0.6 }), dome = std({ color: 0xffffff, transparent: true, opacity: 0.07, roughness: 0.02, metalness: 1 });
  const flagFace = std({ roughness: 0.5, map: painted(64, 64, (g) => { dot(g, 32, 32, 32, "#c9cbc6"), (g.fillStyle = "#14161a"); for (let i = -96; i < 64; i += 20) g.beginPath(), g.moveTo(i, 0), g.lineTo(i + 10, 0), g.lineTo(i + 74, 64), g.lineTo(i + 64, 64), g.fill(); }) });
  const ball = std({ map: ballMap(), roughness: 0.3 });
  glass.envMapIntensity = 0.3;

  // ---- the small hardware: a few shapes, each drawn all together
  const shapes = {
    hex: new THREE.CylinderGeometry(1, 1, 1, 6), disc: new THREE.CylinderGeometry(1, 1, 1, 24), stem: new THREE.CylinderGeometry(0.62, 0.42, 1, 12), ball: new THREE.SphereGeometry(1, 14, 10),
    ring: new THREE.TorusGeometry(1, 0.13, 8, 32), arch: new THREE.TorusGeometry(1, 0.16, 6, 14, Math.PI), box: new THREE.BoxGeometry(1, 1, 1),
  };
  const store = new Map(), dummy = new THREE.Object3D(), Z = V(0, 0, 1), Yup = V(0, 1, 0);
  const flat = (shape) => shape === "ring" || shape === "box" || shape === "arch";
  const small = (into, shape, material, at, scale, dir = null, spin = 0, quat = null) => {
    const key = shape + material.uuid;
    if (!store.has(key)) store.set(key, { shape, material, all: [] });
    dummy.position.set(...at), dummy.scale.set(...scale), dummy.quaternion.identity();
    if (quat) dummy.quaternion.copy(quat);
    else if (dir) dummy.quaternion.setFromUnitVectors(flat(shape) ? Z : Yup, dir);
    if (spin) dummy.rotateOnAxis(flat(shape) ? Z : Yup, spin);
    into.updateWorldMatrix(true, false), dummy.updateMatrix(), store.get(key).all.push(into.matrixWorld.clone().multiply(dummy.matrix));
  };
  const upright = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, Math.PI / 2)); // an arch standing on a panel, running up and down
  // everything the lists name, set on a face (local x across, y up, z out). `spot` gives where a painted dot lies
  const hardware = (into, parts, spot, unit) => {
    for (const it of parts) {
      const [px, py, z] = spot(it.x, it.y), out = Z, u = unit;
      if (it.type === "toggle") {
        const lean = V(0, it.up ? 0.55 : -0.55, 0.84).normalize(), len = 36 * u;
        small(into, "hex", steel, [px, py, z + 2 * u], [12 * u, 5 * u, 12 * u], out), small(into, "stem", chrome, [px, py + lean.y * len * 0.5, z + 4 * u + lean.z * len * 0.5], [7 * u, len, 7 * u], lean), small(into, "ball", chrome, [px, py + lean.y * len, z + 4 * u + lean.z * len], [5.2 * u, 5.2 * u, 5.2 * u]);
      } else if (it.type === "wicket") small(into, "arch", alu, [px, py, z + u], [22 * u, 24 * u, 14 * u], null, 0, upright);
      else if (it.type === "screw") small(into, "disc", steel, [px, py, z + 2 * u], [7 * u, 4 * u, 7 * u], out), small(into, "box", knob, [px, py, z + 4.4 * u], [11 * u, 2.2 * u, u], null, random() * 3);
      else if (it.type === "bezel") small(into, "ring", chrome, [px, py, z + 5 * u], [it.r * u * 3, it.r * u * 3, it.r * u * 2.4]);
      else if (it.type === "needle") {
        const c = Math.cos(it.turn), s = -Math.sin(it.turn), len = it.r * 3 * 0.72 * u;
        small(into, "box", amber, [px + c * len * 0.5, py + s * len * 0.5, z + 3 * u], [len, 3.4 * u, 2 * u], null, Math.atan2(s, c)), small(into, "disc", chrome, [px, py, z + 5 * u], [7 * u, 5 * u, 7 * u], out);
      } else if (it.type === "knob") {
        const r = it.r * 3 * u;
        small(into, "disc", knob, [px, py, z + 10 * u], [r, 20 * u, r], out), small(into, "disc", knurl, [px, py, z + 24 * u], [r * 0.72, 14 * u, r * 0.72], out), small(into, "box", ivory, [px - Math.sin(it.turn) * r * 0.36, py + Math.cos(it.turn) * r * 0.36, z + 32 * u], [3.5 * u, r * 0.66, 2 * u], null, it.turn);
      } else if (it.type === "flag") small(into, "ring", chrome, [px, py, z + 4 * u], [23 * u, 23 * u, 20 * u]), small(into, "disc", flagFace, [px, py, z + 2 * u], [22 * u, 3 * u, 22 * u], out);
      else if (it.type === "pointer") small(into, "box", amber, [px, py, z + 2.5 * u], [13 * u, 3 * u, 2 * u]);
      else if (it.type === "tile" || it.type === "lamp") small(into, "box", it.type === "lamp" ? amber : smoked, [px, py, z + 3 * u], [28 * u, 17 * u, 5 * u]);
      else if (it.type === "alarm") small(into, "box", knob, [px, py, z + 4 * u], [46 * u, 34 * u, 8 * u]), small(into, "box", alarm, [px, py, z + 10 * u], [36 * u, 25 * u, 7 * u]);
      else if (it.type === "key") small(into, "box", knob, [px, py, z + 5 * u], [24 * u, 22 * u, 10 * u]);
      else {
        const up = it.type === "popped" ? 12 : 3;
        small(into, "disc", chrome, [px, py, z + 2 * u], [11 * u, 4 * u, 11 * u], out);
        if (it.type === "popped") small(into, "disc", ivory, [px, py, z + 9 * u], [7 * u, 10 * u, 7 * u], out);
        small(into, "disc", knob, [px, py, z + (up + 8) * u], [9.5 * u, 12 * u, 9.5 * u], out), small(into, "disc", it.type === "popped" ? red : ivory, [px, py, z + (up + 14.5) * u], [6 * u, 1.5 * u, 6 * u], out);
      }
    }
  };
  const sub = (at, into = body) => { const g = new THREE.Group(); g.position.set(...at); into.add(g); return g; };
  const soft_ = new THREE.MeshBasicMaterial({ map: shadowMap(), transparent: true, opacity: 0.62, depthWrite: false });
  const shade = (at, w, h, z) => mesh(new THREE.PlaneGeometry(w * 1.5, h * 1.5), soft_, [0.012, -0.02, z], null, at);
  const tag = (at, lines, x, y, z, w = 0.1, warn = false) => mesh(new THREE.PlaneGeometry(w, w * 0.375), placard(lines, warn), [x, y, z], [0, 0, (random() - 0.5) * 0.06], at);

  // ---- the shell: the cone, open only where the window bay is; the bulkhead below, the tunnel and its hatch above
  {
    const around = 180, up = 72, at = [], index = [], p = V(0, 0, 0);
    for (let j = 0; j <= up; j++) {
      const u = CONE.floor + ((CONE.roof - CONE.floor) * j) / up, r = radius(u);
      for (let i = 0; i <= around; i++) { const a = (i / around) * 6.283185; at.push(Math.cos(a) * r, u, Math.sin(a) * r); }
    }
    const open = (k) => (p.fromArray(at, k * 3).applyMatrix4(TIP), Math.abs(p.x) < CONE.window[0] && Math.abs(p.y) < CONE.window[1] && p.z < -0.2);
    for (let j = 0; j < up; j++) for (let i = 0; i < around; i++) {
      const a = j * (around + 1) + i, b = a + 1, c = a + around + 1, d = c + 1;
      if (open(a) && open(b) && open(c) && open(d)) continue;
      index.push(a, b, c, b, d, c);
    }
    const shell = new THREE.BufferGeometry();
    shell.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)), shell.setIndex(index), shell.computeVertexNormals();
    mesh(shell, wallPaint);
  }
  mesh(new THREE.CircleGeometry(radius(CONE.floor) + 0.02, 96), trim, [0, CONE.floor, 0], [-Q, 0, 0]);
  const neck = radius(CONE.roof), tube = new THREE.CylinderGeometry(neck, neck, 0.3, 96, 1, true);
  const tunnelSkin = paint(0.15, 0.165, 0.18);
  tunnelSkin.side = THREE.BackSide, mesh(tube, tunnelSkin, [0, CONE.roof + 0.15, 0]);
  // the ribs and stringers of the pressure hull
  for (const u of [-0.72, -0.3, 0.98, 1.44]) mesh(new THREE.TorusGeometry(radius(u) - 0.008, 0.016, 8, 144), trim, [0, u, 0], [Q, 0, 0]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283185 + 0.26, r0 = radius(-0.72) - 0.012, r1 = radius(-0.3) - 0.012; rod([Math.cos(a) * r0, -0.72, Math.sin(a) * r0], [Math.cos(a) * r1, -0.3, Math.sin(a) * r1], 0.012, trim); }
  // rows of rivets along every rib and stringer
  for (const u of [-0.72, -0.3, 0.98, 1.44]) for (const du of [-0.034, 0.034]) {
    const r = radius(u + du) - 0.004, n = Math.floor((r * 6.283) / 0.055);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283185, at = V(Math.cos(a) * r, u + du, Math.sin(a) * r), seen = at.clone().applyMatrix4(TIP);
      if (u + du > CONE.roof || (Math.abs(seen.x) < 0.82 && Math.abs(seen.y) < 1.13 && seen.z < -0.2)) continue;
      small(body, "ball", steel, at.toArray(), [0.0065, 0.0065, 0.0065]);
    }
  }
  // the hatch at the far end of the tunnel
  y_.frame([0, CONE.roof + 0.28, 0], [Q, 0, 0], () => {
    y_.cyl("hull", neck, neck, 0.03, [0, 0, -0.02], [Q, 0, 0], 96), y_.ring("strut", neck - 0.04, 0.03, [0, 0, 0], null, 96), y_.ring("dark", neck * 0.6, 0.015, [0, 0, 0.02], null, 72), y_.ring("rail", 0.12, 0.014, [0, 0, 0.06], null, 40);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; y_.box("strut", 0.07, 0.05, 0.035, [Math.cos(a) * (neck - 0.05), Math.sin(a) * (neck - 0.05), 0.03], [0, 0, a], 0.008); }
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.2832; y_.rod("strut", [0, 0, 0.02], [Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.06], 0.012, 10); }
  });

  // a place on the cone: a frame whose z points into the cabin, y towards the tip. `az` is turned from R towards H
  const onWall = (az, u, inset = 0.02) => {
    const g = new THREE.Group(), r = radius(u) - inset / Math.cos(HALF), c = Math.cos(az), s = Math.sin(az);
    const inward = V(-c * Math.cos(HALF), -Math.sin(HALF), -s * Math.cos(HALF)), up = V(-c * Math.sin(HALF), Math.cos(HALF), -s * Math.sin(HALF));
    g.position.set(c * r, u, s * r), g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(up.clone().cross(inward), up, inward)), body.add(g);
    return g;
  };
  const AZ = (deg) => (deg * Math.PI) / 180; // 0: the crew's right (our window), 90: over their heads, -90: at their feet

  // ---- the main display console, over the couches, facing down, its far edge dipped a little towards the heads
  const mdc = sub([-0.1, 0.66, -0.1]);
  mdc.scale.setScalar(0.88);
  mdc.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1, 0, 0), V(0, 0, 1), V(0, -1, 0))).premultiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.14));
  {
    const face = console_(), shape = new THREE.Shape(OUTLINE.map(([x, y]) => new THREE.Vector2(mx(x), my(y))));
    mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: false }), [face.material, trim], [0, 0, -0.03], null, mdc);
    // its rim
    for (let i = 0; i < OUTLINE.length; i++) { const [x0, y0] = OUTLINE[i], [x1, y1] = OUTLINE[(i + 1) % OUTLINE.length]; rod([mx(x0), my(y0), 0], [mx(x1), my(y1), 0], 0.011, trim, mdc); }
    hardware(mdc, face.parts, (x, y) => [mx(x), my(y), 0], SCALE / 3);
    // the two attitude balls, deep in their sockets
    for (const [x, y, r] of BALLS) {
      const rr = r * SCALE;
      const sphere = mesh(new THREE.SphereGeometry(rr, 48, 32), ball, [mx(x), my(y), -rr * 0.55], [0.35 + random() * 0.3, random() * 6, 0.25], mdc);
      sphere.userData.ball = true;
      mesh(new THREE.SphereGeometry(rr * 1.04, 48, 24, 0, 6.2832, 0, 0.96), dome, [mx(x), my(y), -rr * 0.4], [Q, 0, 0], mdc);
      mesh(new THREE.TorusGeometry(rr * 0.93, rr * 0.14, 16, 64), knob, [mx(x), my(y), 0.004], null, mdc), mesh(new THREE.TorusGeometry(rr * 1.1, rr * 0.055, 10, 64), chrome, [mx(x), my(y), 0.008], null, mdc);
      for (const [w, h, dx, dy] of [[0.34, 0.05, -0.34, 0], [0.34, 0.05, 0.34, 0], [0.05, 0.12, 0, -0.05]]) block(w * rr, h * rr, 0.003, amber, [mx(x) + dx * rr, my(y) + dy * rr, rr * 0.56], null, mdc);
    }
    // the struts that hang it from the hull
    for (const s of [-1, 1]) rod([s * 0.62, 0.66, -0.05], [s * 0.66, 0.98, -0.1], 0.016, alu), rod([s * 0.3, 0.64, 0.18], [s * 0.34, 1.0, 0.36], 0.016, alu);
  }

  // ---- breaker and switch panels on the walls beside the couches
  const panel = (at, w, h, face) => {
    shade(at, w, h, -0.05);
    block(w + 0.04, h + 0.04, 0.05, trim, [0, 0, -0.028], null, at), mesh(new THREE.PlaneGeometry(w, h), face.material, [0, 0, 0], null, at);
    const unit = Math.min(w, h) / 512;
    hardware(at, face.parts, (x, y) => [(x / 512 - 0.5) * w, (0.5 - y / 512) * h, 0], unit);
  };
  const faces = [sidePanel(1, "CIRCUIT BREAKERS", true), sidePanel(2, "POWER DISTRIBUTION", false), sidePanel(3, "ENVIRONMENTAL", false), sidePanel(4, "SCS  BREAKERS", true)];
  for (const [az, u, w, h, k] of [[46, 0.22, 0.46, 0.4, 0], [-46, 0.22, 0.46, 0.4, 1], [134, 0.22, 0.46, 0.4, 3], [-134, 0.22, 0.46, 0.4, 2], [-58, -0.3, 0.42, 0.3, 3], [-122, -0.3, 0.42, 0.3, 0]]) panel(onWall(AZ(az), u, 0.085), w, h, faces[k]);

  // ---- lockers and soft sacks round the rest of the wall
  const sack = (at, w, h, k) => {
    shade(at, w, h, -0.07);
    const soft = new THREE.BoxGeometry(w, h, 0.11, 24, 24, 6), p = soft.attributes.position;
    for (let n = 0; n < p.count; n++) {
      const px = p.getX(n) / (w / 2), py = p.getY(n) / (h / 2), puff = Math.max(0, (1 - px ** 4) * (1 - py ** 4));
      p.setXYZ(n, p.getX(n) * (1 - 0.07 * py * py * Math.abs(px) ** 6), p.getY(n) * (1 - 0.07 * px * px * Math.abs(py) ** 6), p.getZ(n) * (0.35 + 0.65 * puff ** 0.5) * (1 - 0.25 * Math.exp(-((px * 2.6 - Math.sign(px) * 1.1) ** 2) * 6)));
    }
    wrapCloth(soft, 2), soft.computeVertexNormals(), mesh(soft, sacks[k], [0, 0, 0], null, at);
    for (const s of [-1, 1]) block(0.026, h * 0.92, 0.008, webbing, [s * w * 0.27, 0, 0.058], null, at), small(at, "box", steel, [s * w * 0.27, -h * 0.18, 0.066], [0.036, 0.028, 0.007]), small(at, "box", knob, [s * w * 0.27, -h * 0.18, 0.07], [0.022, 0.01, 0.004]);
  };
  const names = [["R3  FOOD", "6 DAY SUPPLY"], ["A8  CLOTHING", "CWG  -  SOCKS"], ["L2  MEDICAL", "KIT B"], ["B5  OPTICS", "SPARE EYEPIECE"]];
  let tagged = 0;
  const locker = (at, w, h) => {
    shade(at, w, h, -0.064), tag(at, names[tagged++ % 4], 0, h * 0.05, 0.0365, 0.14);
    block(w, h, 0.09, wallPaint, [0, 0, -0.02], null, at), block(w - 0.04, h - 0.04, 0.012, trim, [0, 0, 0.028], null, at), block(w * 0.3, 0.02, 0.022, knob, [0, h * 0.27, 0.045], null, at);
    for (const s of [-1, 1]) for (const t of [-1, 1]) small(at, "disc", steel, [s * w * 0.38, t * h * 0.34, 0.038], [0.014, 0.01, 0.014], Z), small(at, "box", knob, [s * w * 0.38, t * h * 0.34, 0.045], [0.018, 0.0035, 0.002], null, random() * 3);
    block(w * 0.34, 0.06, 0.002, velcro, [(random() - 0.5) * w * 0.3, -h * 0.2, 0.035], null, at);
  };
  [[36, -0.3], [-36, -0.3]].forEach(([az, u], i) => locker(onWall(AZ(az), u, 0.07), 0.36, 0.28));
  [[-150, -0.24, 3], [172, -0.36, 1], [46, 0.66, 2], [134, 0.66, 3], [-42, 0.66, 1], [-138, 0.66, 0]].forEach(([az, u, k]) => sack(onWall(AZ(az), u, 0.075), 0.34, 0.26, k));
  // hook-and-loop patches stuck all over the paint, as the crews had them
  for (let i = 0; i < 90; i++) {
    const az = random() * 6.283, u = -0.15 + random() * 1.3;
    if (Math.cos(az) > 0.75 && u < 0.8) continue;
    block(0.03 + random() * 0.05, 0.02 + random() * 0.03, 0.003, velcro, [0, 0, 0], [0, 0, random() * 0.5 - 0.25], onWall(az, u, 0.006));
  }

  // ---- the side hatch, over the heads, with its round window and the gear that drew the bolts
  {
    const at = onWall(AZ(90), 0.34, 0.015), oval = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w + r, -h), s.lineTo(w - r, -h), s.quadraticCurveTo(w, -h, w, -h + r), s.lineTo(w * 0.86, h - r), s.quadraticCurveTo(w * 0.86, h, w * 0.86 - r, h), s.lineTo(-w * 0.86 + r, h), s.quadraticCurveTo(-w * 0.86, h, -w * 0.86, h - r), s.lineTo(-w, -h + r), s.quadraticCurveTo(-w, -h, -w + r, -h); return s; };
    // (after the Smithsonian's drawing of the flown hatch: a milled door, the window in its bronze flange, latches all
    // round joined by push rods, two hinge blocks, the ratchet gear box and the long pump handle)
    // (the flown hatch was 86 cm wide and 74 high; places are reckoned on a square plan and drawn out to that)
    const KX = 1.075, KY = 0.822, door = (w, h, r) => oval(w * KX, h * KY, r);
    const bronze = std({ color: 0x9a7440, metalness: 1, roughness: 0.45, bumpScale: 0.3, ...turned });
    bronze.userData.metal = true;
    const ring = door(0.4, 0.45, 0.13);
    ring.holes.push(new THREE.Path(door(0.34, 0.39, 0.1).getPoints(32)));
    const plate = (shape, depth, bevel, material, z) => mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, curveSegments: 24 }), material, [0, 0, z], null, at);
    plate(ring, 0.06, 0.008, trim, 0), plate(door(0.34, 0.39, 0.1), 0.014, 0.01, knob, 0);
    // the door: a skin with pockets milled out of it, so that its ribs stand up
    const skin = door(0.315, 0.365, 0.09);
    for (const [x, y, w, h] of [[-0.222, 0.11, 0.055, 0.13], [0.2, 0.19, 0.065, 0.1], [-0.075, -0.135, 0.125, 0.12], [0.08, -0.135, 0.125, 0.12], [0.0, 0.32, 0.22, 0.032], [-0.02, -0.268, 0.21, 0.045]].map(([x, y, w, h]) => [x * KX, y * KY, w * KX, h * KY])) {
      const r = Math.min(w, h) * 0.3, hole = new THREE.Path();
      hole.moveTo(x - w / 2 + r, y - h / 2), hole.lineTo(x + w / 2 - r, y - h / 2), hole.quadraticCurveTo(x + w / 2, y - h / 2, x + w / 2, y - h / 2 + r), hole.lineTo(x + w / 2, y + h / 2 - r), hole.quadraticCurveTo(x + w / 2, y + h / 2, x + w / 2 - r, y + h / 2), hole.lineTo(x - w / 2 + r, y + h / 2), hole.quadraticCurveTo(x - w / 2, y + h / 2, x - w / 2, y + h / 2 - r), hole.lineTo(x - w / 2, y - h / 2 + r), hole.quadraticCurveTo(x - w / 2, y - h / 2, x - w / 2 + r, y - h / 2);
      skin.holes.push(hole);
    }
    plate(skin, 0.016, 0.004, wallPaint, 0.027);
    const bolt = (x, y, z, r = 0.006, into = at) => (small(into, "disc", chrome, [x, y, z], [r, r * 0.9, r], Z), small(into, "hex", knob, [x, y, z + r * 0.6], [r * 0.5, r * 0.5, r * 0.5], Z));

    // the window: its flange screwed down, the thick collar, and space behind the glass
    {
      const wx = -0.025 * KX, wy = 0.14 * KY, flange = new THREE.Shape([[-0.16, -0.155], [0.155, -0.155], [0.165, 0.09], [0.1, 0.162], [-0.11, 0.162], [-0.16, 0.1]].map(([x, y]) => new THREE.Vector2(wx + x, wy + y)));
      flange.holes.push(new THREE.Path().absarc(wx, wy, 0.1, 0, 6.2832, true));
      plate(flange, 0.012, 0.004, bronze, 0.048);
      for (const [r, tube, z] of [[0.128, 0.013, 0.068], [0.104, 0.008, 0.078]]) mesh(new THREE.TorusGeometry(r, tube, 20, 96), bronze, [wx, wy, z], null, at);
      mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.04, 64, 1, true), knob, [wx, wy, 0.06], [Q, 0, 0], at);
      const sky = painted(256, 256, (g) => {
        const star = rand(11);
        (g.fillStyle = "#010203"), g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 170; i++) { const r = 0.35 + star() ** 6 * 1.7; (g.fillStyle = `rgba(${star() < 0.2 ? "255,222,186" : "214,228,255"},${0.3 + star() * 0.7})`), g.beginPath(), g.arc(star() * 256, star() * 256, r, 0, 6.3), g.fill(); }
        // (the cabin lamp glancing off the pane)
        const sheen = g.createLinearGradient(30, 20, 200, 230);
        sheen.addColorStop(0, "rgba(180,196,220,0.16)"), sheen.addColorStop(0.35, "rgba(180,196,220,0.03)"), sheen.addColorStop(0.55, "rgba(180,196,220,0.07)"), sheen.addColorStop(0.62, "rgba(180,196,220,0)");
        (g.fillStyle = sheen), g.fillRect(0, 0, 256, 256);
      });
      mesh(new THREE.CircleGeometry(0.099, 64), new THREE.MeshBasicMaterial({ map: sky }), [wx, wy, 0.063], null, at);
      for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.2832; bolt(wx + Math.cos(a) * 0.146, wy + Math.sin(a) * 0.146, 0.066, 0.0055); }
    }

    // latches all round: cheeks on a foot, a pin, the hooked finger over the frame to its keeper
    const inner = [];
    {
      const edge = door(0.34, 0.39, 0.1).getSpacedPoints(14);
      for (let i = 0; i < 14; i++) {
        const q = edge[i], tang = edge[(i + 1) % 14].clone().sub(edge[(i + 13) % 14]).normalize();
        let nx = tang.y, ny = -tang.x;
        if (nx * q.x + ny * q.y < 0) (nx = -nx), (ny = -ny);
        const g = sub([q.x, q.y, 0.045], at);
        g.rotation.z = Math.atan2(ny, nx), g.updateMatrix();
        inner.push([q.x - nx * 0.052, q.y - ny * 0.052, 0.098]);
        // (local x points out over the frame)
        block(0.058, 0.052, 0.012, steel, [-0.042, 0, 0.004], null, g);
        for (const x of [-0.062, -0.022]) for (const y of [-0.019, 0.019]) bolt(x, y, 0.011, 0.0045, g);
        for (const y of [-0.017, 0.017]) block(0.03, 0.006, 0.038, alu, [-0.042, y, 0.028], null, g);
        small(g, "disc", chrome, [-0.042, 0, 0.042], [0.0065, 0.052, 0.0065], V(0, 1, 0));
        block(0.05, 0.018, 0.012, steel, [-0.018, 0, 0.047], [0, -0.12, 0], g);
        small(g, "disc", knob, [0.008, 0, 0.042], [0.0095, 0.026, 0.0095], V(0, 1, 0));
        block(0.046, 0.02, 0.011, alu, [0.026, 0, 0.043], null, g), block(0.012, 0.02, 0.03, alu, [0.047, 0, 0.032], null, g);
        block(0.024, 0.04, 0.012, steel, [0.047, 0, 0.012], null, g);
        for (const y of [-0.014, 0.014]) bolt(0.047, y, 0.019, 0.0038, g);
        rod([-0.052, 0, 0.038], [-0.052, 0, 0.055], 0.007, chrome, g);
      }
      // the push rods that draw them all together
      for (let i = 0; i < 14; i++) {
        const p = inner[i], n = inner[(i + 1) % 14], mid = [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2];
        if ((mid[0] > 0.18 && Math.abs(mid[1]) > 0.115) || (mid[1] < -0.23 && Math.abs(mid[0] - 0.02) < 0.15)) continue;
        rod(p, n, 0.0065, alu, at), rod([p[0] + (n[0] - p[0]) * 0.38, p[1] + (n[1] - p[1]) * 0.38, 0.098], [p[0] + (n[0] - p[0]) * 0.62, p[1] + (n[1] - p[1]) * 0.62, 0.098], 0.0095, chrome, at);
        for (const e of [p, n]) small(at, "ball", steel, e, [0.011, 0.011, 0.011]), bolt(e[0], e[1], 0.108, 0.005);
      }
    }

    // the two hinge blocks on the right
    for (const y of [0.215, -0.215]) {
      const g = sub([0.205 * KX, y * KY, 0.047], at);
      block(0.15, 0.095, 0.016, steel, [0, 0, 0.008], null, g), block(0.092, 0.08, 0.075, alu, [0.025, 0, 0.052], null, g);
      for (const s of [-1, 1]) block(0.085, 0.017, 0.05, alu, [-0.058, s * 0.029, 0.052], null, g);
      block(0.02, 0.038, 0.012, knob, [-0.022, 0, 0.03], null, g), small(g, "disc", chrome, [-0.082, 0, 0.056], [0.012, 0.085, 0.012], V(0, 1, 0));
      for (const x of [0, 0.052]) for (const s of [-0.024, 0.024]) bolt(x, s, 0.092, 0.0075, g);
      for (const x of [-0.062, 0.064]) for (const s of [-0.036, 0.036]) bolt(x, s, 0.019, 0.005, g);
      shade(g, 0.15, 0.1, 0.001);
    }

    // the gear box: the toothed ratchet wheel, its hub and the little crank
    {
      const g = sub([0.19 * KX, 0.035 * KY, 0.047], at);
      block(0.12, 0.15, 0.022, steel, [0, -0.005, 0.011], [0, 0, 0.25], g), shade(g, 0.14, 0.16, 0.001);
      small(g, "disc", steel, [0, 0, 0.038], [0.064, 0.035, 0.064], Z);
      for (let i = 0; i < 34; i++) { const a = (i / 34) * 6.2832; block(0.012, 0.0065, 0.014, alu, [Math.cos(a) * 0.068, Math.sin(a) * 0.068, 0.058], [0, 0, a], g); }
      mesh(new THREE.TorusGeometry(0.058, 0.0075, 12, 64), alu, [0, 0, 0.058], null, g);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.2832; small(g, "disc", knob, [Math.cos(a) * 0.033, Math.sin(a) * 0.033, 0.057], [0.011, 0.002, 0.011], Z); }
      small(g, "disc", chrome, [0, 0, 0.064], [0.019, 0.022, 0.019], Z), bolt(0, 0, 0.078, 0.009, g);
      rod([0, 0, 0.082], [0.02, -0.075, 0.088], 0.0075, chrome, g), rod([0.02, -0.075, 0.088], [0.022, -0.082, 0.125], 0.009, knob, g);
    }

    // the pump handle and the mechanism it drives, on the left
    {
      const g = sub([-0.205 * KX, -0.075 * KY, 0.047], at);
      block(0.12, 0.15, 0.03, steel, [0, -0.02, 0.015], null, g), shade(g, 0.13, 0.17, 0.001);
      block(0.065, 0.09, 0.055, alu, [-0.018, -0.035, 0.055], null, g), block(0.05, 0.055, 0.042, ivory, [0.038, -0.045, 0.05], [0, 0, -0.15], g);
      block(0.042, 0.075, 0.03, alu, [0.012, 0.045, 0.05], [0, 0, 0.3], g);
      for (const [x, y, r] of [[-0.02, 0.028, 0.026], [0.03, 0.005, 0.017], [-0.035, -0.06, 0.02]]) small(g, "disc", steel, [x, y, 0.085], [r, 0.016, r], Z), small(g, "disc", chrome, [x, y, 0.096], [r * 0.55, 0.012, r * 0.55], Z), bolt(x, y, 0.103, r * 0.36, g);
      // (the long ribbed grip, folded up along the door)
      rod([-0.008, 0.055, 0.09], [0.016, 0.215, 0.09], 0.017, ivory, g);
      for (let k = 0; k < 9; k++) mesh(new THREE.TorusGeometry(0.018, 0.0032, 8, 28), ivory, [-0.001 + k * 0.0021, 0.103 + k * 0.0137, 0.09], [Q, 0, -0.149], g);
      rod([0.016, 0.215, 0.09], [0.02, 0.243, 0.09], 0.012, chrome, g), rod([-0.012, 0.028, 0.09], [-0.008, 0.058, 0.09], 0.022, steel, g);
      // two black levers
      for (const [x, y, ex, ey] of [[-0.035, -0.02, -0.075, -0.035], [0.012, 0.03, 0.062, 0.052]]) rod([x, y, 0.11], [ex, ey, 0.115], 0.0085, knob, g), small(g, "ball", knob, [ex, ey, 0.115], [0.0135, 0.0135, 0.0135]), small(g, "disc", chrome, [x, y, 0.108], [0.014, 0.018, 0.014], Z);
      for (const [x, y] of [[-0.048, 0.042], [0.048, 0.042], [-0.048, -0.085], [0.048, -0.085]]) bolt(x, y, 0.032, 0.0065, g);
    }

    // the tray handle and the guide beam along the bottom
    for (const [w, h, x, y] of [[0.17, 0.012, -0.09, -0.212], [0.17, 0.012, -0.09, -0.262], [0.012, 0.062, -0.175, -0.237], [0.012, 0.062, -0.005, -0.237]]) block(w, h, 0.042, alu, [x, y + 0.044, 0.07], null, at);
    block(0.2, 0.052, 0.02, steel, [0.065, -0.26, 0.057], [0, 0, -0.04], at);
    for (const s of [-1, 1]) block(0.3, 0.01, 0.032, alu, [0.02 - s * 0.001, -0.26 + s * 0.022, 0.078], [0, 0, -0.04], at);
    for (const x of [-0.02, 0.04, 0.1, 0.15]) bolt(x, -0.258 - x * 0.04, 0.07, 0.0065);
    tag(at, ["CAUTION", "VERIFY CABIN PRESSURE BEFORE OPENING"], -0.07 * KX, -0.135 * KY, 0.034, 0.118, true), tag(at, ["GEAR BOX", "PULL - LATCH  /  PUSH - UNLATCH"], 0.085 * KX, -0.135 * KY, 0.034, 0.118), shade(at, 0.87, 0.75, -0.006);
  }

  // ---- the windows: the crew's left one opposite ours, and the two small wedges beside the console that looked ahead
  const port = (at, w, h, lean) => {
    const hole = new THREE.Shape(), pts = [[-w, -h], [w, -h], [w * lean, h], [-w * lean, h]].map(([x, y]) => new THREE.Vector2(x, y));
    hole.setFromPoints(pts);
    const edge = new THREE.Shape(pts.map((v) => v.clone().multiplyScalar(1.3)));
    edge.holes.push(new THREE.Path(pts));
    mesh(new THREE.ExtrudeGeometry(edge, { depth: 0.035, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3 }), trim, [0, 0, 0], null, at), mesh(new THREE.ShapeGeometry(hole), glass, [0, 0, 0.008], null, at);
    for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; for (let k = 0; k < 6; k++) { const t = (k + 0.5) / 6; small(at, "disc", chrome, [(a.x + (b.x - a.x) * t) * 1.15, (a.y + (b.y - a.y) * t) * 1.15, 0.047], [0.006, 0.006, 0.006], Z); } }
    for (let i = 0; i < 40; i++) small(at, "ball", ivory, [(random() - 0.5) * w * 1.5 * lean, (random() - 0.5) * h * 1.6, 0.009], [0.0009 + random() * 0.0009, 0.0009, 0.0006]);
  };
  port(onWall(AZ(180), 0.08, 0.02), 0.17, 0.2, 0.8);
  port(onWall(AZ(52), 0.78, 0.02), 0.09, 0.14, 0.35), port(onWall(AZ(128), 0.78, 0.02), 0.09, 0.14, 0.35);

  // ---- the navigator's station at the crew's feet: sextant and scanning telescope, the second computer keyboard
  {
    const at = onWall(AZ(-90), 0.24, 0.075);
    block(0.66, 0.56, 0.06, wallPaint, [0, 0, -0.035], null, at);
    for (const x of [-0.14, 0.14]) {
      mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.11, 40), trim, [x, 0.14, 0.045], [Q, 0, 0], at);
      mesh(new THREE.TorusGeometry(0.056, 0.019, 14, 40), knob, [x, 0.14, 0.11], null, at), mesh(new THREE.CircleGeometry(0.04, 40), glass, [x, 0.14, 0.108], null, at);
      mesh(new THREE.TorusGeometry(0.084, 0.008, 8, 40), chrome, [x, 0.14, 0.03], null, at);
    }
    const sheet = sub([0, -0.11, 0], at);
    panel(sheet, 0.6, 0.24, sidePanel(5, "OPTICS  -  IMU", false));
    for (const x of [-0.27, 0.27]) rod([x, 0.02, 0.02], [x, 0.24, 0.02], 0.012, alu, at);
    tag(at, ["SEXTANT", "28x  -  DO NOT SIGHT SUN"], 0.14, 0.245, 0.002, 0.15, true), tag(at, ["SCANNING TELESCOPE", "1x  WIDE FIELD"], -0.14, 0.245, 0.002, 0.15), shade(at, 0.7, 0.6, -0.066);
    for (let i = 0; i < 12; i++) small(at, "disc", steel, [-0.3 + (i % 6) * 0.12, i < 6 ? 0.262 : -0.262, -0.002], [0.009, 0.006, 0.009], Z);
    sack(onWall(AZ(-68), 0.2, 0.08), 0.22, 0.3, 2), sack(onWall(AZ(-112), 0.2, 0.08), 0.22, 0.3, 0);
  }

  // ---- the three couches: head, back, seat and shins, on frames of tube, the hand controllers on the arm rests
  const cloths = [couchCloth(11), couchCloth(12), couchCloth(13)];
  const pad = (a, b, w, thick, x) => {
    const d = V(0, b[0] - a[0], b[1] - a[1]), len = d.length(), soft = new THREE.BoxGeometry(w, thick, len - 0.02, 48, 6, 96), p = soft.attributes.position;
    wrapCloth(soft, 1);
    for (let n = 0; n < p.count; n++) {
      const px = p.getX(n) / (w / 2), pz = p.getZ(n) / ((len - 0.02) / 2), round = (1 - 0.6 * Math.abs(px) ** 8) * (1 - 0.6 * Math.abs(pz) ** 8);
      const slack = p.getY(n) > 0 ? -0.009 * (1 - px * px) * (1 - pz * pz) + 0.0035 * Math.sin(p.getZ(n) * 61 + Math.sin(p.getX(n) * 23) * 2.2) * Math.abs(px) ** 1.5 + 0.0022 * Math.sin(p.getX(n) * 47 + p.getZ(n) * 29) : 0;
      p.setY(n, p.getY(n) * round * (1 + 0.12 * Math.sin(pz * 11) ** 8) + slack);
    }
    soft.computeVertexNormals();
    const m = mesh(soft, cloths[Math.round(x / 0.53) + 1], [x, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    m.rotation.x = Math.atan2(-d.y, d.z);
    for (const t of [0.3, 0.7]) { const strap = block(w * 1.02, thick * 1.15, 0.035, webbing, [x, a[0] + d.y * t, a[1] + d.z * t]); strap.rotation.x = m.rotation.x; }
  };
  // [U, H] from the head to the feet
  const bend = [[-0.45, 0.5], [-0.48, 0.3], [-0.53, -0.28], [-0.28, -0.52], [-0.32, -0.86]];
  for (const x of [-0.53, 0, 0.53]) {
    pad(bend[0], bend[1], 0.26, 0.085, x), pad(bend[1], bend[2], 0.42, 0.06, x), pad(bend[2], bend[3], 0.38, 0.055, x), pad(bend[3], bend[4], 0.34, 0.05, x);
    for (const s of [-1, 1]) {
      const edge = x + s * 0.232;
      for (let i = 0; i < 4; i++) rod([edge, bend[i][0] - 0.035, bend[i][1]], [edge, bend[i + 1][0] - 0.035, bend[i + 1][1]], 0.015, alu);
      for (const [u, h] of bend) mesh(new THREE.SphereGeometry(0.022, 14, 10), steel, [edge, u - 0.035, h]);
      rod([edge, bend[1][0] - 0.035, bend[1][1]], [edge * 1.12, CONE.floor, 0.36], 0.017, steel), rod([edge, bend[2][0] - 0.035, bend[2][1]], [edge * 1.12, CONE.floor, -0.42], 0.017, steel);
    }
    // the harness lying loose: two shoulder straps, the lap belt, and the round buckle that joins them
    const lie = (u, h, z = 0.038) => [x + u, h < -0.28 ? -0.53 - (-0.28 - h) * -1.04 + z : -0.53 + (h + 0.28) * 0.086 + z, h];
    const strapOn = (a, b, w = 0.036) => {
      const d = V(...b).sub(V(...a)), m = block(w, 0.007, d.length(), webbing, V(...a).addScaledVector(d, 0.5).toArray());
      m.quaternion.setFromUnitVectors(V(0, 0, 1), d.normalize());
    };
    const buckle = lie(0.008, -0.16, 0.05);
    for (const s of [-1, 1]) {
      strapOn(lie(s * 0.13, 0.27, 0.036), buckle), strapOn(lie(s * 0.215, -0.24, 0.036), buckle);
      const mid = V(...lie(s * 0.13, 0.27, 0.036)).lerp(V(...buckle), 0.45);
      small(body, "box", steel, [mid.x, mid.y + 0.006, mid.z], [0.048, 0.008, 0.032]), small(body, "box", knob, [mid.x, mid.y + 0.011, mid.z], [0.032, 0.004, 0.009]);
    }
    small(body, "disc", steel, buckle, [0.038, 0.016, 0.038]), small(body, "disc", steel, [buckle[0], buckle[1] + 0.01, buckle[2]], [0.026, 0.01, 0.026]), small(body, "disc", red, [buckle[0], buckle[1] + 0.017, buckle[2]], [0.01, 0.008, 0.01]);
    // the foot plate
    block(0.3, 0.03, 0.1, alu, [x, bend[4][0], bend[4][1] - 0.05]);
  }
  // hand controllers: the grips that flew the ship
  for (const x of [-0.265, 0.265, 0.8]) {
    block(0.07, 0.035, 0.34, alu, [x, -0.48, -0.14]), mesh(new THREE.CylinderGeometry(0.03, 0.036, 0.03, 24), alu, [x, -0.45, -0.27]);
    const grip = mesh(new THREE.CapsuleGeometry(0.019, 0.07, 6, 16), knob, [x, -0.395, -0.275], [0.25, 0, 0]);
    mesh(new THREE.SphereGeometry(0.008, 12, 8), red, [0, 0.058, 0.01], null, grip), mesh(new THREE.TorusGeometry(0.02, 0.004, 8, 20), steel, [0, -0.02, 0], [Q, 0, 0], grip);
  }
  {
    const x = -0.795;
    block(0.07, 0.035, 0.34, alu, [x, -0.48, -0.14]), block(0.055, 0.03, 0.06, steel, [x, -0.448, -0.27]);
    mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.07, 16), chrome, [x, -0.405, -0.27]), mesh(new THREE.CapsuleGeometry(0.016, 0.075, 6, 16), knob, [x, -0.365, -0.27], [0, 0, Q]);
  }
  // hand holds on the hull
  for (const [az, u] of [[38, 0.5], [-38, 0.5], [142, 0.5], [-142, 0.5]]) {
    const at = onWall(AZ(az), u, 0.02);
    rod([-0.14, 0, 0.07], [0.14, 0, 0.07], 0.013, alu, at), rod([-0.14, 0, 0], [-0.14, 0, 0.07], 0.01, alu, at), rod([0.14, 0, 0], [0.14, 0, 0.07], 0.01, alu, at);
  }

  // ---- cables and oxygen hoses, run along the hull and down to the couches
  const cable = (points, thick, skin) => {
    const path = new THREE.CatmullRomCurve3(points.map((q) => V(...q))), tube_ = new THREE.TubeGeometry(path, 96, thick, 12), uv = tube_.attributes.uv, runs = path.getLength() / (thick * 3.2);
    for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * runs);
    mesh(tube_, skin);
    for (const u of [0.015, 0.985]) { const q = path.getPointAt(u), along = path.getTangentAt(u); small(body, "disc", knurl, q.toArray(), [thick * 1.55, 0.045, thick * 1.55], along); }
    for (let i = 1; i < 6; i++) { const u = i / 6 + (random() - 0.5) * 0.06; small(body, "disc", i % 2 ? ivory : steel, path.getPointAt(u).toArray(), [thick * 1.12, 0.014, thick * 1.12], path.getTangentAt(u)); }
  };
  const P = (az, u, off) => { const r = radius(u) - off; return [Math.cos(AZ(az)) * r, u, Math.sin(AZ(az)) * r]; };
  const sheath = woven(7, 256, 256, { thread: 5, fold: 2, channel: 0, seams: [], tint: [206, 203, 190], color: 0xd2cfc4, deep: 0.9 });
  sheath.map.wrapS = sheath.map.wrapT = sheath.normalMap.wrapS = sheath.normalMap.wrapT = THREE.RepeatWrapping;
  const rubber = sheath, blue = std({ color: 0x1f4fa8, metalness: 0.8, roughness: 0.3 }), crimson = std({ color: 0xa3241c, metalness: 0.8, roughness: 0.3 });
  // a socket on the hull: its plate with four screws, the threaded collar, the coloured ring
  const socket = (az, u, ring) => {
    const g = onWall(AZ(az), u, 0.012);
    block(0.082, 0.082, 0.014, trim, [0, 0, 0], null, g), shade(g, 0.085, 0.085, -0.007);
    small(g, "disc", steel, [0, 0, 0.016], [0.034, 0.02, 0.034], Z), small(g, "disc", ring, [0, 0, 0.029], [0.03, 0.007, 0.03], Z), small(g, "disc", chrome, [0, 0, 0.036], [0.025, 0.01, 0.025], Z);
    for (const x of [-0.029, 0.029]) for (const y of [-0.029, 0.029]) small(g, "disc", chrome, [x, y, 0.009], [0.0055, 0.006, 0.0055], Z), small(g, "box", knob, [x, y, 0.0125], [0.008, 0.0017, 0.001], null, random() * 3);
  };
  const hose = (points, thick, fitting) => {
    const path = new THREE.CatmullRomCurve3(points.map((q) => V(...q))), long = path.getLength(), rings = Math.round(long / (thick * 0.62));
    const geo = new THREE.TubeGeometry(path, rings * 6, thick, 18), at_ = geo.attributes.position, p = V(0, 0, 0);
    for (let i = 0; i <= rings * 6; i++) {
      const c = path.getPointAt(i / (rings * 6)), swell = 1 + 0.2 * Math.abs(Math.sin((i / 6) * Math.PI)) - 0.08;
      for (let k = 0; k <= 18; k++) { const n = i * 19 + k; p.fromBufferAttribute(at_, n).sub(c).multiplyScalar(swell).add(c), at_.setXYZ(n, p.x, p.y, p.z); }
    }
    const uv = geo.attributes.uv, runs = long / (thick * 6.283);
    for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * runs);
    geo.computeVertexNormals(), mesh(geo, rubber);
    for (const u of [0.012, 0.988]) {
      const q = path.getPointAt(u), along = path.getTangentAt(u), in_ = u < 0.5 ? 1 : -1;
      small(body, "disc", fitting, q.toArray(), [thick * 1.6, 0.05, thick * 1.6], along), small(body, "disc", knurl, q.clone().addScaledVector(along, in_ * 0.032).toArray(), [thick * 1.45, 0.02, thick * 1.45], along), small(body, "disc", chrome, q.clone().addScaledVector(along, in_ * 0.052).toArray(), [thick * 1.3, 0.012, thick * 1.3], along);
    }
  };
  // (a run along the hull, given as [azimuth, height] and followed closely so that it never dips into the skin)
  const along = (way, off, thick, skin) => {
    const pts = [];
    way.forEach(([az, u], i) => { const next = way[i + 1]; if (!next) return pts.push(P(az, u, off)); const n = Math.max(2, Math.ceil(Math.abs(next[0] - az) / 6)); for (let k = 0; k < n; k++) pts.push(P(az + ((next[0] - az) * k) / n, u + ((next[1] - u) * k) / n, off)); });
    cable(pts, thick, skin);
    // clips screwed to the hull
    for (let i = 3; i < pts.length - 2; i += 5) {
      const [x, u, z] = pts[i], g = onWall(Math.atan2(z, x), u, 0.006), next = V(...pts[i + 1]).sub(V(...pts[i - 1])), turn = g.worldToLocal(body.localToWorld(V(x, u, z).add(next))).sub(g.worldToLocal(body.localToWorld(V(x, u, z))));
      const lie = Math.atan2(turn.y, turn.x);
      block(0.018, thick * 3.6, 0.006, steel, [0, 0, 0], [0, 0, lie], g), block(0.018, thick * 2.5, off + thick, steel, [0, 0, (off - 0.006) / 2], [0, 0, lie], g);
      for (const s of [-1, 1]) small(g, "disc", chrome, [-Math.sin(lie) * s * thick * 1.55, Math.cos(lie) * s * thick * 1.55, 0.005], [0.0045, 0.005, 0.0045], Z);
    }
    for (const [az, u] of [way[0], way[way.length - 1]]) { const g = onWall(AZ(az), u, 0.028); block(0.085, 0.065, 0.05, trim, [0, 0, 0], null, g), shade(g, 0.09, 0.07, -0.023); for (const x of [-0.03, 0.03]) small(g, "disc", chrome, [x, 0.02, 0.028], [0.005, 0.006, 0.005], Z); }
  };
  along([[30, 0.56], [58, 0.88], [124, 0.92], [152, 0.6], [186, 0.4]], 0.026, 0.012, sleeves[0]);
  along([[-30, -0.14], [-70, -0.06], [-120, -0.1], [-170, 0.3], [-196, 0.55]], 0.026, 0.011, sleeves[2]);
  // (the suit hoses hang in loops along the hull behind the crew's heads, clear of the couches)
  for (const az of [58, 98, 138]) for (const [k, fitting] of [[0, blue], [1, crimson]]) {
    const at = az + k * 5, to = at + 24, deep = k * 0.035;
    hose([P(at, -0.13, 0.04), P(at, -0.14, 0.11), P(at + 4, -0.3, 0.13 + deep * 0.3), P(at + 12, -0.46 - deep, 0.13), P(at + 20, -0.33 - deep, 0.12), P(to, -0.17, 0.11), P(to, -0.16, 0.04)], 0.017, fitting);
    // the sockets they are screwed into
    for (const [end, u] of [[at, -0.13], [to, -0.16]]) socket(end, u, fitting);
  }
  cable([P(-92, 0.62, 0.04), P(-60, 0.54, 0.1), [0.62, 0.3, -0.62], [0.82, -0.3, -0.5], P(-28, -0.55, 0.05)], 0.009, sleeves[0]);
  // the flood lamps that lit the console, long and narrow
  for (const s of [-1, 1]) { const at = onWall(AZ(90 + s * 62), 0.72, 0.03); block(0.34, 0.06, 0.04, trim, [0, 0, 0], null, at), block(0.3, 0.032, 0.006, std({ color: 0x222018, emissive: 0xfff0d0, emissiveIntensity: 0.22 }), [0, 0, 0.022], null, at); }

  // the flight plan: a thick book on rings, lying open where it was strapped down
  const book = new THREE.Group();
  {
    const page = (seed) => new THREE.MeshStandardMaterial({ roughness: 0.85, color: 0x9a988e, map: painted(384, 512, (g) => {
      const r = rand(seed);
      (g.fillStyle = "#ded9c8"), g.fillRect(0, 0, 384, 512), (g.fillStyle = "#23211c"), (g.font = "700 22px monospace"), g.fillText(seed % 2 ? "APOLLO 8  FLIGHT PLAN" : "LUNAR ORBIT  REV 4", 30, 40);
      (g.strokeStyle = "#6b675a"), (g.lineWidth = 1.5);
      for (let i = 0; i < 18; i++) {
        const y = 66 + i * 24;
        g.beginPath(), g.moveTo(24, y + 7), g.lineTo(360, y + 7), g.stroke(), (g.font = "15px monospace"), g.fillText(`${68 + Math.floor(i / 6)}:${String((i * 10) % 60).padStart(2, "0")}`, 30, y);
        g.fillText(["P52 IMU REALIGN", "TV PASS", "PHOTO TARGETS", "WASTE WATER DUMP", "CSM ATTITUDE", "CREW EAT PERIOD", "LANDMARK SIGHTING", "O2 FUEL CELL PURGE"][Math.floor(r() * 8)], 100, y);
      }
      (g.strokeStyle = "#9c3b20"), (g.lineWidth = 3), g.beginPath(), g.ellipse(170, 66 + 24 * Math.floor(r() * 16), 110, 15, -0.02, 0, 6.3), g.stroke();
    }) });
    block(0.34, 0.235, 0.018, std({ color: 0x3b3326, roughness: 0.8 }), [0, 0, -0.012], null, book);
    for (const s of [-1, 1]) {
      mesh(new THREE.PlaneGeometry(0.155, 0.212), page(s < 0 ? 3 : 4), [s * 0.081, 0, 0.006], [0, s * -0.07, 0], book);
      mesh(new THREE.TorusGeometry(0.017, 0.0026, 8, 24), chrome, [0, s * 0.07, 0.006], [Q, 0, 0], book);
    }
    block(0.36, 0.022, 0.004, webbing, [0, -0.085, 0.014], null, book);
  }
  // a net to hold what would otherwise drift, over two bundles
  {
    const net = onWall(AZ(212), 0.34, 0.17), cord = std({ color: 0x55503f, roughness: 0.9 });
    for (let i = -5; i <= 5; i++) for (const turn of [-1, 1]) {
      const pts = [];
      for (let k = 0; k <= 12; k++) { const y = -0.16 + (k / 12) * 0.32, x = i * 0.07 + turn * y; if (Math.abs(x) <= 0.2) pts.push(V(x, y, 0.05 * (1 - (x / 0.22) ** 2) * (1 - (y / 0.19) ** 2))); }
      if (pts.length > 2) mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.0028, 5), cord, [0, 0, 0], null, net);
    }
    for (const y of [-0.165, 0.165]) rod([-0.21, y, 0], [0.21, y, 0], 0.006, alu, net);
    for (const [x, y, k] of [[-0.085, -0.02, 1], [0.09, 0.025, 3]]) sack(sub([x, y, -0.045], net), 0.15, 0.2, k);
  }
  y_.done(body);

  // ---- the recess of our window, square to the eye: walls from the pane out to the hull, and a flange that lies on it
  {
    // where the eye-frame line (x, y, any z) meets the cone
    const hull = (x, y) => { let far = -1.7, near = 0; for (let i = 0; i < 30; i++) { const z = (far + near) / 2, R = -Math.sin(HALF) * y - Math.cos(HALF) * z, U = Math.cos(HALF) * y - Math.sin(HALF) * z; if (Math.hypot(R, x) > radius(U)) far = z; else near = z; } return near; };
    const outline = (w, h, r, n = 24) => { const s = new THREE.Shape(); s.moveTo(-w + r, -h), s.lineTo(w - r, -h), s.quadraticCurveTo(w, -h, w, -h + r), s.lineTo(w, h - r), s.quadraticCurveTo(w, h, w - r, h), s.lineTo(-w + r, h), s.quadraticCurveTo(-w, h, -w, h - r), s.lineTo(-w, -h + r), s.quadraticCurveTo(-w, -h, -w + r, -h); return s.getSpacedPoints(n * 8); };
    const band = (a, za, c, zc) => {
      const at = [], index = [], n = a.length;
      for (let i = 0; i < n; i++) at.push(a[i].x, a[i].y, za(a[i]), c[i].x, c[i].y, zc(c[i]));
      for (let i = 0; i < n - 1; i++) index.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)), g.setIndex(index), g.computeVertexNormals();
      return mesh(g, sill, [0, 0, 0], null, group);
    };
    const sill = paint(0.1, 0.112, 0.128);
    sill.side = THREE.DoubleSide;
    const inner = outline(0.64, 0.95, 0.22), outer = outline(0.79, 1.11, 0.3);
    const on = (lift) => (v) => hull(v.x, v.y) + lift;
    band(inner, () => -1.12, inner, on(0.02)), band(inner, on(0.02), outer, on(0.012));
    for (const v of outline(0.715, 1.03, 0.26, 6)) small(group, "disc", chrome, [v.x, v.y, hull(v.x, v.y) + 0.022], [0.009, 0.008, 0.009], Z);
  }

  // the camera that took the picture, on its cord, and a pen that has got loose (these float, in the eye's own frame)
  const loose = [], camera_ = new THREE.Group(), pencil = new THREE.Group();
  block(0.11, 0.11, 0.1, alu, [0, 0, 0], null, camera_), block(0.112, 0.05, 0.102, knob, [0, 0, 0], null, camera_);
  mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.09, 32), knob, [0, 0, -0.09], [Q, 0, 0], camera_), mesh(new THREE.TorusGeometry(0.035, 0.008, 10, 28), chrome, [0, 0, -0.136], null, camera_);
  block(0.09, 0.09, 0.045, trim, [0, 0, 0.072], null, camera_);
  mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 12), alu, [0, 0, 0], null, pencil), mesh(new THREE.ConeGeometry(0.008, 0.022, 12), knob, [0, 0.081, 0], null, pencil);
  for (const [thing, at] of [[camera_, [0.5, -0.25, -0.55]], [pencil, [-0.45, 0.15, -0.35]], [book, [-0.82, -0.12, -0.34]]]) thing.position.set(...at), group.add(thing), loose.push([thing, at]);

  for (const [into, a, d, long, r, material] of fittings) {
    if (material !== alu && material !== steel) continue;
    const side = V(0, 1, 0).cross(d).lengthSq() > 0.01 ? V(0, 1, 0).cross(d).normalize() : V(1, 0, 0);
    for (const [u, way] of [[0, 1], [long, -1]]) {
      const at = (off) => a.clone().addScaledVector(d, u + way * off).toArray();
      small(into, "disc", steel, at(r * 0.35), [r * 1.75, r * 0.7, r * 1.75], d), small(into, "disc", chrome, at(r * 0.9), [r * 1.3, r * 0.45, r * 1.3], d);
      if (long < r * 14) continue;
      // the clamp: a split sleeve with its screw
      small(into, "disc", steel, at(r * 4.2), [r * 1.32, r * 1.7, r * 1.32], d), small(into, "disc", knob, at(r * 4.2), [r * 1.34, r * 0.16, r * 1.34], d);
      const head = a.clone().addScaledVector(d, u + way * r * 4.2).addScaledVector(side, r * 1.45);
      small(into, "disc", chrome, head.toArray(), [r * 0.45, r * 0.5, r * 0.45], side), small(into, "hex", knob, head.addScaledVector(side, r * 0.28).toArray(), [r * 0.2, r * 0.12, r * 0.2], side);
    }
  }
  for (const { shape, material, all } of store.values()) {
    const many = new THREE.InstancedMesh(shapes[shape], material, all.length);
    all.forEach((m, i) => many.setMatrixAt(i, m)), (many.frustumCulled = false), group.add(many);
  }
  // (bright metal needs something to mirror, or it goes black; cloth and paint hardly)
  const mirrored = cabinRoom(renderer);
  group.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [o.material].flat()) if (m.isMeshStandardMaterial) (m.envMap = mirrored), (m.envMapIntensity = m.metalness > 0.8 ? 0.62 : m.vertexColors ? 0.05 : 0.07);
  });
  // the light: the floods over the couches, and what comes off the console
  const warm = new THREE.PointLight(0xffdcb0, 0.2, 5, 1.5), cool = new THREE.PointLight(0xbccdf0, 0.2, 5, 1.5), low = new THREE.PointLight(0xffe6c8, 0.16, 4, 1.5);
  const place = (light, at) => (light.position.set(...at).applyMatrix4(TIP), lamps.add(light));
  place(warm, [-0.1, 0.12, 0.15]), place(cool, [-0.6, 0.18, -0.3]), place(low, [0.25, -0.12, -0.6]);
  // two floods that throw shadows: one up over the heads onto the hatch, one down onto the couches. Nothing in the
  // cabin that they light moves, so each shadow is drawn once and then only carried along with the ship
  const fine = globalThis.matchMedia?.("(pointer: coarse)").matches ? 1024 : 2048;
  const floods = [[[-0.52, 0.56, 0.68], [0.14, 0.24, 1.05], 0xfff0da, 0.66], [[0.56, 0.34, -0.5], [-0.22, -0.28, -0.82], 0xffe2bd, 0.62]].map(([from, to, tone, much]) => {
    const flood = new THREE.SpotLight(tone, much, 5, 1.25, 0.75, 1.5);
    place(flood, from), flood.target.position.set(...to).applyMatrix4(TIP), lamps.add(flood.target);
    flood.castShadow = true, flood.shadow.autoUpdate = false, flood.shadow.mapSize.set(fine, fine);
    flood.shadow.camera.near = 0.04, flood.shadow.camera.far = 4, flood.shadow.bias = -0.0004, flood.shadow.normalBias = 0.006;
    return flood;
  });
  group.traverse((o) => { if (o.isMesh && !o.material.transparent && !o.material.isMeshBasicMaterial) o.castShadow = o.receiveShadow = true; });
  for (const [thing] of loose) thing.traverse((o) => (o.castShadow = false));
  const drawnAt = new THREE.Matrix4(), back = new THREE.Matrix4(), kept = floods.map(() => new THREE.Matrix4());
  let stage = 0; // 0: not drawn yet, 1: asked for, 2: drawn and kept
  const carry = () => {
    if (!group.visible && stage === 0) return;
    group.updateMatrixWorld(), lamps.updateMatrixWorld();
    if (stage === 0) return drawnAt.copy(group.matrixWorld), floods.forEach((f) => (f.shadow.needsUpdate = true)), void (stage = 1);
    if (stage === 1) {
      if (floods.some((f) => f.shadow.needsUpdate)) return void drawnAt.copy(group.matrixWorld);
      floods.forEach((f, i) => kept[i].copy(f.shadow.matrix)), (stage = 2);
    }
    back.copy(group.matrixWorld).invert().premultiply(drawnAt);
    floods.forEach((f, i) => f.shadow.matrix.multiplyMatrices(kept[i], back));
  };
  const lit = [warm, cool, low, ...floods].map((l) => [l, l.intensity]);
  const shine = (on) => lit.forEach(([l, k]) => (l.intensity = on ? k : 0));
  const live = (t, now) => {
    loose.forEach(([thing, at], i) => (thing.position.set(at[0] + Math.sin(now * 0.23 + i) * 0.05, at[1] + Math.sin(now * 0.31 + i * 2) * 0.04, at[2]), i < 2 ? thing.rotation.set(now * 0.11 + i, now * 0.17, i ? 1.1 : 0.2) : thing.rotation.set(-0.25 + Math.sin(now * 0.19) * 0.12, 0.8 + Math.sin(now * 0.13) * 0.15, -0.12)));
    carry();
  };
  shine(false);
  return { group, lamps, shine, live };
}
