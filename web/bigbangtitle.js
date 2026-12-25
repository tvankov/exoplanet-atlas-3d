// The words of the Big Bang film: one big word for each step, calm: it comes into focus, stands, and leaves with only a small hint of its
// step (see calm). The other scenes use the same words art with the livelier ways below. The first and the last scene have no word. Drawn on its own canvas over the whole film; everything follows the film time.

export const WORDS = {
  de: [
    null, // the point needs no word: it is seen, and the time runs at the bottom
    ["URKNALL", "der Raum dehnt sich aus"],
    ["GLUT", "heißer als jede Sonne"],
    ["LICHT", "wir sehen es noch heute"],
    ["STILLE", "noch keine Sterne"],
    ["STERNE", "die ersten zünden"],
  ],
  en: [
    null,
    ["BIG BANG", "space itself expands"],
    ["HEAT", "hotter than any sun"],
    ["LIGHT", "we still see it today"],
    ["SILENCE", "no stars yet"],
    ["STARS", "the first ones ignite"],
  ],
};

// the colours of each word, top and bottom of the letters
const COLOURS = [
  ["#ffffff", "#c9d6ff"],
  ["#fff6d0", "#ff9d2e"],
  ["#ffd9a0", "#ff4a12"],
  ["#ffffff", "#8fc4ff"],
  ["#dfe6f5", "#6f7fa8"],
  ["#ffffff", "#6fb0ff"],
];

const IN = 0.8; // seconds to gather
const OUT = 1.7; // seconds to crumble
const HEIGHT = 230;
const WORD_Y = 176;

const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => 1 - (1 - x) ** 3;

// custom (another scene with the same word art): { words: [[word]], styles: [which look and way of leaving each word takes] }
export function createTitle(lang, custom = null) {
  const words = custom?.words ?? WORDS[lang] ?? WORDS.en;
  const style = (k) => custom?.styles?.[k] ?? k;
  const canvas = document.createElement("canvas");
  canvas.className = "bb-title";
  canvas.setAttribute("aria-hidden", "true");
  const g = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let bandTop = 0; // where the band of the word begins on the picture
  let ratio = 1;
  let built = new Map();
  let clean = true;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const time = canvas.parentElement?.querySelector(".bb-time"); // the word stands above the time line, wherever the phone puts it
    bandTop = (time ? time.getBoundingClientRect().top : height - 80) - 8 - HEIGHT;
    ratio = Math.min(window.devicePixelRatio || 1, 1.6);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    built = new Map();
    clean = true;
  }

  // the word as a picture of its own, and points taken from its letters: the dust
  function build(k) {
    const [word] = words[k];
    const picture = document.createElement("canvas");
    picture.width = canvas.width;
    picture.height = Math.round(HEIGHT * ratio);
    const p = picture.getContext("2d", { willReadFrequently: true });
    p.scale(ratio, ratio);
    let size = Math.min(92, Math.max(40, width * 0.15));
    const gapOf = () => size * 0.14;
    const measure = () => {
      p.font = `800 ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      return [...word].reduce((w, c) => w + p.measureText(c).width + gapOf(), -gapOf());
    };
    let total = measure();
    if (total > width * 0.9) {
      size *= (width * 0.9) / total;
      total = measure();
    }
    const fill = p.createLinearGradient(0, WORD_Y - size * 0.75, 0, WORD_Y);
    fill.addColorStop(0, COLOURS[style(k)][0]);
    fill.addColorStop(1, COLOURS[style(k)][1]);
    p.fillStyle = fill;
    let x = (width - total) / 2;
    const left = x;
    for (const c of word) {
      p.fillText(c, x, WORD_Y);
      x += p.measureText(c).width + gapOf();
    }
    const data = p.getImageData(0, 0, picture.width, picture.height).data;
    const step = Math.max(2, Math.round((size / 34) * ratio)); // (fine grains, many of them)
    const dust = [];
    for (let py = 0; py < picture.height; py += step) {
      for (let px = 0; px < picture.width; px += step) {
        const i = (py * picture.width + px) * 4;
        if (data[i + 3] < 128) continue;
        const angle = Math.random() * Math.PI * 2;
        const far = 20 + Math.random() * 90;
        const spark = Math.random() < 0.07; // a few grains glow and leave a trail
        dust.push({
          x: (px + (Math.random() - 0.5) * step) / ratio,
          y: (py + (Math.random() - 0.5) * step) / ratio,
          angle,
          far: far * 1.5,
          driftX: 20 + Math.random() * Math.random() * 230,
          driftY: -(10 + Math.random() * 110) + Math.random() * 36,
          phase: Math.random() * 6.28,
          rnd: Math.random(),
          late: Math.random() * 0.2,
          size: spark ? 2 + Math.random() * 1.6 : 0.6 + Math.random() * Math.random() * 1.9,
          spark,
          colour: spark ? "#ffffff" : `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`,
        });
      }
    }
    return { picture, dust, left, total, size };
  }

  function grain(x, y, size, alpha, colour) {
    g.globalAlpha = alpha;
    g.fillStyle = colour;
    g.fillRect(x, y, size, size);
  }

  // a soft round light (in the band's coordinates), sx and sy stretch it
  function shine(x, y, r, alpha, inner, sx = 1, sy = 1) {
    if (alpha <= 0.005) return;
    const glow = g.createRadialGradient(0, 0, 0, 0, 0, r);
    glow.addColorStop(0, `rgba(${inner},0.85)`);
    glow.addColorStop(0.35, `rgba(${inner},0.28)`);
    glow.addColorStop(1, `rgba(${inner},0)`);
    g.save();
    g.translate(x, y);
    g.scale(sx, sy);
    g.globalAlpha = Math.min(1, alpha);
    g.fillStyle = glow;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  }

  // the solid letters: they come in as the dust arrives; how they go depends on the step
  function drawLetters(k, w, solid, leave, cx, cy) {
    let alpha = solid;
    let scale = 1;
    let clip = null; // the part that is still there
    if (leave > 0) {
      if (k === 0) {
        scale = Math.max(0.001, 1 - ease(clamp(leave / 0.5)));
        alpha *= 1 - clamp((leave - 0.3) / 0.25);
      } else if (k === 1) {
        scale = 1 + leave * 2.2;
        alpha *= 1 - clamp(leave / 0.16);
      } else if (k === 2) {
        clip = [0, 0, width, cy + w.size * 0.5 - w.size * 1.2 * clamp(leave / 0.6)]; // burnt from below
        alpha *= 1 - clamp((leave - 0.55) / 0.1);
      } else if (k === 4) {
        alpha *= 1 - leave * leave * (3 - 2 * leave);
      } else if (k === 5) alpha *= 1 - clamp(leave / 0.3);
      else {
        const eaten = w.left - 12 + (w.total + 24) * clamp(leave / 0.6); // (LICHT: the beam eats the letters)
        clip = [eaten, 0, width, HEIGHT];
        alpha *= 1 - clamp((leave - 0.6) / 0.05);
      }
    }
    if (alpha <= 0.005) return;
    g.save();
    g.setTransform(ratio, 0, 0, ratio, 0, bandTop * ratio);
    if (clip) {
      g.beginPath();
      g.rect(clip[0], clip[1], clip[2], Math.max(0, clip[3] - clip[1]));
      g.clip();
    }
    g.translate(cx, cy);
    g.scale(scale, scale);
    g.translate(-cx, -cy);
    g.globalAlpha = alpha;
    g.shadowColor = COLOURS[style(k)][1];
    g.shadowBlur = 22 * ratio;
    g.drawImage(w.picture, 0, 0, width, HEIGHT);
    g.shadowBlur = 0;
    g.drawImage(w.picture, 0, 0, width, HEIGHT);
    g.restore();
  }

  const LEAVE = [
    // EIN PUNKT: everything is pulled into one point, which flashes and is gone
    (w, leave, cx, cy) => {
      for (const d of w.dust) {
        const q = clamp((leave / 0.75 - d.late * 1.2) / (1 - 0.24));
        if (q <= 0) continue;
        const e = q * q * q;
        const dx = d.x - cx;
        const dy = d.y - cy;
        const turn = e * 3.4;
        const x = cx + (dx * Math.cos(turn) - dy * Math.sin(turn)) * (1 - e);
        const y = cy + (dx * Math.sin(turn) + dy * Math.cos(turn)) * (1 - e);
        if (q < 0.995) grain(x, y, d.size, 1, d.colour);
      }
      const flash = Math.sin(Math.PI * clamp((leave - 0.5) / 0.5));
      shine(cx, cy, 26 + 60 * flash, flash, "230,238,255");
    },
    // URKNALL: the word bursts, the pieces fly past the viewer
    (w, leave, cx, cy) => {
      shine(cx, cy, w.total * 0.7, (1 - clamp(leave / 0.35)) * clamp(leave / 0.04), "255,215,150", 1, 0.55);
      g.lineCap = "round";
      for (const d of w.dust) {
        const q = clamp(leave * 1.15 - d.late * 0.3);
        if (q <= 0) continue;
        const e = 1 - (1 - q) ** 2.4;
        const near = d.rnd ** 3; // a few come very close
        const out = 1 + e * (1.2 + near * 7);
        const x = cx + (d.x - cx) * out + Math.cos(d.angle) * e * 130;
        const y = cy + (d.y - cy) * out + Math.sin(d.angle) * e * 150;
        // each piece is a streak along its way, longer and thicker the closer it comes
        const long = 0.04 + 0.16 * (1 - q);
        g.globalAlpha = (1 - q) ** 1.2;
        g.strokeStyle = d.colour;
        g.lineWidth = d.size * (0.8 + e * near * 2.4);
        g.beginPath();
        g.moveTo(x - (x - cx) * long, y - (y - cy) * long);
        g.lineTo(x, y);
        g.stroke();
      }
    },
    // GLUT: it burns from below, embers rise and flicker
    (w, leave, cx, cy, t) => {
      const edge = cy + w.size * 0.5 - w.size * 1.2 * clamp(leave / 0.6);
      if (leave < 0.65) shine(cx, edge, w.total * 0.55, Math.sin((Math.PI * leave) / 0.65) * 0.8, "255,120,20", 1, 0.09);
      for (const d of w.dust) {
        const at = clamp((cy + w.size * 0.5 - d.y) / (w.size * 1.2)) * 0.6 + d.late * 0.4;
        const q = clamp((leave - at) / Math.max(0.2, 1 - at));
        if (q <= 0) {
          continue;
        }
        const x = d.x + Math.sin(d.phase + q * 9) * 14 * q + (d.rnd - 0.5) * 40 * q;
        const y = d.y - q * q * (60 + d.rnd * 190) - q * 14;
        const flicker = 0.65 + 0.35 * Math.sin(t * 24 + d.phase * 5);
        const colour = q < 0.18 ? "#fff0b0" : q < 0.45 ? "#ffa53a" : q < 0.75 ? "#ff5a14" : "#b01e05";
        grain(x, y, d.size * (1.2 - 0.6 * q), (1 - q) * flicker, colour);
        if (d.spark) grain(x - 2, y - 2, 5, (1 - q) * 0.3, "#ff7a1a");
      }
    },
    // LICHT: a beam runs through it and the letters turn into light
    (w, leave, cx, cy) => {
      const front = w.left - 12 + (w.total + 24) * clamp(leave / 0.6);
      if (leave < 0.75) {
        const on = Math.sin((Math.PI * leave) / 0.75);
        shine(front, cy, w.size * 1.3, on, "240,248,255", 0.3, 1);
        shine(front, cy, w.total, on * 0.7, "170,205,255", 1, 0.025);
      }
      for (const d of w.dust) {
        const at = ((d.x - w.left) / Math.max(1, w.total)) * 0.6 + d.late * 0.15;
        const q = clamp((leave - at) / Math.max(0.2, 1 - at));
        if (q <= 0) continue;
        const long = 2 + q * q * (40 + d.rnd * 150); // a grain stretches into a ray of light
        g.globalAlpha = (1 - q) ** 1.6 * 0.8;
        g.fillStyle = q < 0.3 ? "#ffffff" : "#a9ccff";
        g.fillRect(d.x + q * q * 60, d.y + (d.y - cy) * q * 0.5, long, Math.max(0.5, d.size * (1 - q)));
      }
    },
    // STILLE: it only grows faint and sinks a little
    (w, leave) => {
      for (const d of w.dust) {
        if (d.rnd > 0.45) continue;
        const q = clamp((leave - d.late) / (1 - d.late));
        if (q <= 0) continue;
        grain(d.x + Math.sin(d.phase + q * 2) * 3 * q, d.y + q * q * (8 + d.rnd * 40), d.size * 0.8, Math.sin(Math.PI * q) * 0.45, "#8d99bd");
      }
    },
    // STERNE: every grain becomes a twinkling star, and they spread out
    (w, leave, cx, cy, t) => {
      for (const d of w.dust) {
        const q = clamp((leave - d.late * 0.6) / (1 - d.late * 0.6));
        if (q <= 0) continue;
        const e = ease(q);
        const x = d.x + (d.x - cx) * e * (0.3 + d.rnd * 0.9) + Math.cos(d.angle) * e * 50;
        const y = d.y + Math.sin(d.angle) * e * 90 - e * 60 * d.rnd;
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * (4 + d.rnd * 6) + d.phase * 3));
        const a = (q < 0.6 ? 1 : (1 - q) / 0.4) * (q < 0.15 ? 1 : twinkle);
        grain(x, y, d.size * (1 - 0.3 * q), a, d.rnd < 0.12 ? "#ffe2a8" : d.rnd < 0.6 ? "#ffffff" : "#9cc6ff");
        if (d.spark) {
          g.globalAlpha = a * 0.8;
          g.fillStyle = "#cfe2ff";
          g.fillRect(x - 5, y + d.size / 2 - 0.5, 10 + d.size, 1);
          g.fillRect(x + d.size / 2 - 0.5, y - 5, 1, 10 + d.size);
        }
      }
    },
  ];

  // The film's own words: quiet. The word comes into focus while it rises a little, and fades while it drifts on; a few fine grains go with it.
  // Each step has one small trait: the Big Bang widens a touch, the heat's grains rise, the light glows up once, the silence sinks.
  function calm(k, w, t, from, to, cx, cy) {
    const soft = (x) => x * x * (3 - 2 * x);
    const come = soft(clamp((t - from) / 1.4));
    const go = soft(clamp((t - (to - OUT)) / OUT));
    const alpha = come * (1 - go);
    const lift = (1 - come) * 10 + go * (k === 4 ? 8 : -8);
    const wide = k === 1 ? 1 + go * 0.06 : 1;
    const blur = ((1 - come) * 6 + go * 4) * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, bandTop * ratio);
    if (alpha > 0.005) {
      g.save();
      g.translate(cx, cy + lift);
      g.scale(wide, wide);
      g.translate(-cx, -cy);
      if (blur > 0.3) g.filter = `blur(${blur.toFixed(1)}px)`; // (a browser without it simply fades)
      g.globalAlpha = alpha;
      g.shadowColor = COLOURS[k][1];
      g.shadowBlur = (14 + (k === 3 ? Math.sin(Math.PI * go) * 22 : 0)) * ratio;
      g.drawImage(w.picture, 0, 0, width, HEIGHT);
      g.restore();
    }
    if (go <= 0) return;
    g.globalCompositeOperation = "lighter";
    for (const d of w.dust) {
      if (d.rnd > 0.12) continue;
      const q = clamp((go - d.late) / (1 - d.late));
      if (q <= 0 || q >= 1) continue;
      const rise = k === 4 ? 14 : k === 2 ? -44 : -22;
      const twinkle = k === 5 ? 0.6 + 0.4 * Math.sin(t * 5 + d.phase * 3) : 1;
      grain(d.x + Math.sin(d.phase + q * 2) * 4 * q, d.y + q * rise * (0.4 + d.rnd * 5), d.size * 0.8, Math.sin(Math.PI * q) * 0.6 * twinkle, d.colour);
    }
    g.globalAlpha = 1;
  }

  // t: film time; k: the step (-1: none); from, to: when its word is there
  function draw(t, k, from, to) {
    if (k < 0 || !words[k]) {
      if (!clean) g.clearRect(0, 0, canvas.width, canvas.height);
      clean = true;
      return;
    }
    if (!built.has(k)) built.set(k, build(k));
    const w = built.get(k);
    clean = false;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (!custom) return void calm(k, w, t, from, to, width / 2, WORD_Y - w.size * 0.36);

    const gather = clamp((t - from) / IN);
    const leave = clamp((t - (to - OUT)) / OUT);
    const solid = clamp((gather - 0.55) / 0.45);
    const cx = width / 2;
    const cy = WORD_Y - w.size * 0.36; // the middle of the letters
    drawLetters(style(k), w, solid, leave, cx, cy);
    // the dust
    g.setTransform(ratio, 0, 0, ratio, 0, bandTop * ratio);
    g.globalCompositeOperation = "lighter";
    if (gather < 1) {
      for (const d of w.dust) {
        // the grains swirl in: far out they circle, near the letter they settle
        const q = ease(clamp(gather * 1.2 - d.late));
        const turn = d.angle + (1 - q) * 2.6;
        const a = Math.min(1, q * 1.3) * (1 - solid);
        if (a > 0.01) grain(d.x + Math.cos(turn) * d.far * (1 - q), d.y + Math.sin(turn) * d.far * 0.55 * (1 - q), d.size, a, d.colour);
      }
    }
    if (leave > 0) LEAVE[style(k)](w, leave, cx, cy, t);
    g.setTransform(ratio, 0, 0, ratio, 0, bandTop * ratio);
    g.globalAlpha = 1;
  }

  resize();
  return { canvas, draw, resize };
}
