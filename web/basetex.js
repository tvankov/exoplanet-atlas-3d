// The surfaces of the base on the Moon, drawn here: panelled hulls with seams and rivets, crinkled foil, solar cells, a sintered
// landing pad, and the grey film of Moon dust that settles on everything near the ground. Each surface is a colour picture and, where it
// has a relief, a normal map made from the same heights, so that seams and creases catch the low Sun.
import * as THREE from "three";

const dice = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const canvas = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")];
};
const texture = (c, colorSpace = THREE.SRGBColorSpace) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = colorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};

// a normal map from a picture of heights (grey: the higher, the lighter), seamless at the edges
function normals(heights, strength) {
  const { width: w, height: h } = heights;
  const src = heights.getContext("2d").getImageData(0, 0, w, h).data;
  const [c, g] = canvas(w, h);
  const out = g.createImageData(w, h);
  const at = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      out.data[i] = (dx / l) * 127.5 + 127.5;
      out.data[i + 1] = (dy / l) * 127.5 + 127.5;
      out.data[i + 2] = (1 / l) * 127.5 + 127.5;
      out.data[i + 3] = 255;
    }
  g.putImageData(out, 0, 0);
  return texture(c, THREE.NoColorSpace);
}

// soft blots and fine grain over a picture, so that no surface is one even colour
function weather(g, w, h, rnd, rgb, count, alpha, size) {
  for (let i = 0; i < count; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = size * (0.3 + rnd());
    const fade = g.createRadialGradient(x, y, 0, x, y, r);
    fade.addColorStop(0, `rgba(${rgb},${alpha * rnd()})`);
    fade.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = fade;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
const grain = (g, w, h, rnd, amount) => {
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const d = (rnd() - 0.5) * amount;
    img.data[i] += d;
    img.data[i + 1] += d;
    img.data[i + 2] += d;
  }
  g.putImageData(img, 0, 0);
};

// A hull of bolted panels: cols by rows in one tile, each a little different, with seams, rivets, a few access hatches and stains.
export function hullTextures({ base = [212, 211, 205], cols = 4, rows = 4, seed = 5 } = {}) {
  const S = 512;
  const rnd = dice(seed);
  const [c, g] = canvas(S, S);
  const [hc, h] = canvas(S, S);
  h.fillStyle = "#808080";
  h.fillRect(0, 0, S, S);
  const pw = S / cols;
  const ph = S / rows;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const tone = (rnd() - 0.5) * 22;
      g.fillStyle = `rgb(${base[0] + tone},${base[1] + tone},${base[2] + tone})`;
      g.fillRect(i * pw, j * ph, pw, ph);
      // the seam round the panel, and its rivets
      for (const [ctx, colour, width] of [[g, "rgba(40,42,48,0.55)", 3], [h, "#404040", 5]]) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.strokeRect(i * pw, j * ph, pw, ph);
      }
      for (let k = 10; k < pw - 6; k += 16)
        for (const y of [j * ph + 8, j * ph + ph - 8]) {
          g.fillStyle = "rgba(70,72,78,0.5)";
          g.beginPath();
          g.arc(i * pw + k, y, 1.8, 0, Math.PI * 2);
          g.fill();
          h.fillStyle = "#b4b4b4";
          h.beginPath();
          h.arc(i * pw + k, y, 2.4, 0, Math.PI * 2);
          h.fill();
        }
      if (rnd() < 0.22) {
        const x = i * pw + pw * 0.22;
        const y = j * ph + ph * 0.25;
        for (const [ctx, colour] of [[g, "rgba(60,64,72,0.7)"], [h, "#303030"]]) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = 3;
          ctx.strokeRect(x, y, pw * 0.5, ph * 0.45);
        }
        g.fillStyle = "rgba(150,152,156,0.45)";
        g.fillRect(x, y, pw * 0.5, ph * 0.45);
      }
    }
  weather(g, S, S, rnd, "110,100,88", 110, 0.22, 46);
  weather(g, S, S, rnd, "255,255,255", 40, 0.16, 60);
  grain(g, S, S, rnd, 16);
  return { map: texture(c), normalMap: normals(hc, 3) };
}

// Crinkled foil of many thin layers: flat facets in all directions, creases between them.
export function foilTextures([r, gr, b], seed = 9) {
  const S = 512;
  const rnd = dice(seed);
  const [c, g] = canvas(S, S);
  const [hc, h] = canvas(S, S);
  g.fillStyle = `rgb(${r},${gr},${b})`;
  g.fillRect(0, 0, S, S);
  h.fillStyle = "#808080";
  h.fillRect(0, 0, S, S);
  for (let i = 0; i < 520; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const size = 14 + rnd() * 52;
    const corners = Array.from({ length: 3 }, (_, k) => {
      const a = (k / 3) * Math.PI * 2 + rnd() * 1.8;
      return [Math.cos(a) * size * (0.4 + rnd()), Math.sin(a) * size * (0.4 + rnd())];
    });
    const lit = (rnd() - 0.5) * 46;
    const tall = 40 + rnd() * 176;
    // drawn also across the edges, so that the tile has no seam
    for (const ox of [-S, 0, S])
      for (const oy of [-S, 0, S]) {
        for (const ctx of [g, h]) {
          ctx.beginPath();
          corners.forEach(([dx, dy], k) => ctx[k ? "lineTo" : "moveTo"](x + ox + dx, y + oy + dy));
          ctx.closePath();
        }
        g.fillStyle = `rgba(${r + lit},${gr + lit},${b + lit * 0.6},0.6)`;
        g.fill();
        const slope = h.createLinearGradient(x + ox + corners[0][0], y + oy + corners[0][1], x + ox + corners[1][0], y + oy + corners[1][1]);
        slope.addColorStop(0, `rgba(${tall},${tall},${tall},0.75)`);
        slope.addColorStop(1, `rgba(${255 - tall},${255 - tall},${255 - tall},0.75)`);
        h.fillStyle = slope;
        h.fill();
      }
  }
  grain(g, S, S, rnd, 10);
  return { map: texture(c), normalMap: normals(hc, 1.6) };
}

// Bags filled with Moon soil, laid in staggered rows over the modules: each bag a soft cushion with a woven skin and dark joints.
export function bagTextures(seed = 21) {
  const S = 512;
  const rnd = dice(seed);
  const [c, g] = canvas(S, S);
  const [hc, h] = canvas(S, S);
  g.fillStyle = "#3f3c38";
  g.fillRect(0, 0, S, S);
  h.fillStyle = "#101010";
  h.fillRect(0, 0, S, S);
  const cols = 6;
  const rows = 4;
  const w = S / cols;
  const l = S / rows;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const x = i * w + 3;
      const y = j * l + (i % 2) * (l / 2) + 3 + (rnd() - 0.5) * 6;
      const tone = 132 + rnd() * 36;
      for (const oy of [-S, 0, S]) {
        g.fillStyle = `rgb(${tone},${tone - 4},${tone - 11})`;
        g.beginPath();
        g.roundRect(x, y + oy, w - 6, l - 6, 22);
        g.fill();
        // the cushion: highest in the middle
        for (let k = 0; k < 9; k++) {
          const v = 70 + k * 20;
          h.fillStyle = `rgb(${v},${v},${v})`;
          h.beginPath();
          h.roundRect(x + k * 2.6, y + oy + k * 2.6, w - 6 - k * 5.2, l - 6 - k * 5.2, 22);
          h.fill();
        }
        g.strokeStyle = "rgba(60,54,46,0.45)";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x + 14, y + oy + 12);
        g.lineTo(x + w - 20, y + oy + 12);
        g.stroke();
      }
    }
  weather(g, S, S, rnd, "55,50,44", 130, 0.3, 40);
  weather(g, S, S, rnd, "200,194,182", 90, 0.2, 34);
  grain(g, S, S, rnd, 34);
  grain(h, S, S, rnd, 22);
  return { map: texture(c), normalMap: normals(hc, 2.4) };
}

// A solar panel: blue-black cells in a silver frame, thin silver fingers across each.
export function cellTexture(seed = 3) {
  const W = 512;
  const H = 256;
  const rnd = dice(seed);
  const [c, g] = canvas(W, H);
  g.fillStyle = "#b9bfc9";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#0a0f1e";
  g.fillRect(8, 8, W - 16, H - 16);
  const nx = 10;
  const ny = 5;
  const cw = (W - 24) / nx;
  const ch = (H - 24) / ny;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const x = 12 + i * cw;
      const y = 12 + j * ch;
      const blue = 62 + rnd() * 30;
      const fill = g.createLinearGradient(x, y, x + cw, y + ch);
      fill.addColorStop(0, `rgb(16,30,${blue})`);
      fill.addColorStop(1, `rgb(10,18,${blue - 24})`);
      g.fillStyle = fill;
      g.fillRect(x + 1.5, y + 1.5, cw - 3, ch - 3);
      g.strokeStyle = "rgba(190,200,215,0.22)";
      g.lineWidth = 1;
      for (let k = 6; k < ch - 3; k += 6) {
        g.beginPath();
        g.moveTo(x + 2, y + k);
        g.lineTo(x + cw - 2, y + k);
        g.stroke();
      }
      g.strokeStyle = "rgba(205,212,224,0.65)";
      g.lineWidth = 1.6;
      for (const f of [0.33, 0.67]) {
        g.beginPath();
        g.moveTo(x + cw * f, y + 2);
        g.lineTo(x + cw * f, y + ch - 2);
        g.stroke();
      }
    }
  return texture(c);
}

// The landing pad: Moon soil baked to a hard crust, in rings and sectors, scorched in the middle by the engine.
export function padTexture(seed = 17) {
  const S = 1024;
  const rnd = dice(seed);
  const [c, g] = canvas(S, S);
  const m = S / 2;
  g.fillStyle = "#77736c";
  g.fillRect(0, 0, S, S);
  weather(g, S, S, rnd, "40,36,32", 500, 0.35, 40);
  weather(g, S, S, rnd, "190,184,172", 420, 0.25, 34);
  g.strokeStyle = "rgba(35,32,30,0.55)";
  g.lineWidth = 4;
  for (const r of [0.34, 0.66, 0.97]) {
    g.beginPath();
    g.arc(m, m, m * r, 0, Math.PI * 2);
    g.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    g.beginPath();
    g.moveTo(m + Math.cos(a) * m * 0.34, m + Math.sin(a) * m * 0.34);
    g.lineTo(m + Math.cos(a) * m * 0.97, m + Math.sin(a) * m * 0.97);
    g.stroke();
  }
  g.strokeStyle = "rgba(232,228,214,0.55)";
  g.lineWidth = 14;
  g.beginPath();
  g.arc(m, m, m * 0.82, 0, Math.PI * 2);
  g.stroke();
  const burn = g.createRadialGradient(m, m, 0, m, m, m * 0.6);
  burn.addColorStop(0, "rgba(12,10,9,0.8)");
  burn.addColorStop(0.45, "rgba(20,17,15,0.45)");
  burn.addColorStop(1, "rgba(20,17,15,0)");
  g.fillStyle = burn;
  g.fillRect(0, 0, S, S);
  // streaks blown outwards
  for (let i = 0; i < 220; i++) {
    const a = rnd() * Math.PI * 2;
    const from = m * (0.08 + rnd() * 0.25);
    const to = from + m * (0.1 + rnd() * 0.5);
    g.strokeStyle = `rgba(${rnd() < 0.5 ? "20,17,14" : "180,172,160"},${0.08 + rnd() * 0.14})`;
    g.lineWidth = 1 + rnd() * 4;
    g.beginPath();
    g.moveTo(m + Math.cos(a) * from, m + Math.sin(a) * from);
    g.lineTo(m + Math.cos(a) * to, m + Math.sin(a) * to);
    g.stroke();
  }
  grain(g, S, S, rnd, 30);
  return texture(c);
}
