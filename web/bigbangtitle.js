// The words of the Big Bang film: one big word for each step, with a short line under it. The word gathers out of dust, stands for a moment,
// and crumbles into dust again, from left to right. Drawn on its own small canvas over the film; everything follows the film time.

export const WORDS = {
  de: [
    ["EIN PUNKT", "vor 13,8 Milliarden Jahren"],
    ["URKNALL", "der Raum dehnt sich aus"],
    ["GLUT", "heißer als jede Sonne"],
    ["LICHT", "wir sehen es noch heute"],
    ["STILLE", "noch keine Sterne"],
    ["STERNE", "die ersten zünden"],
    ["ALLES", "was du siehst"],
  ],
  en: [
    ["ONE POINT", "13.8 billion years ago"],
    ["BIG BANG", "space itself expands"],
    ["HEAT", "hotter than any sun"],
    ["LIGHT", "we still see it today"],
    ["SILENCE", "no stars yet"],
    ["STARS", "the first ones ignite"],
    ["EVERYTHING", "that you see"],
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
  ["#fff8e6", "#ffc766"],
];

const IN = 0.8; // seconds to gather
const OUT = 1.2; // seconds to crumble
const HEIGHT = 260;
const WORD_Y = 176;
const SUB_Y = 232;

const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => 1 - (1 - x) ** 3;

export function createTitle(lang) {
  const words = WORDS[lang] ?? WORDS.en;
  const canvas = document.createElement("canvas");
  canvas.className = "bb-title";
  canvas.setAttribute("aria-hidden", "true");
  const g = canvas.getContext("2d");
  let width = 0;
  let ratio = 1;
  let built = new Map();
  let clean = true;

  function resize() {
    width = window.innerWidth;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(HEIGHT * ratio);
    built = new Map();
    clean = true;
  }

  // the word as a picture of its own, and points taken from its letters: the dust
  function build(k) {
    const [word] = words[k];
    const picture = document.createElement("canvas");
    picture.width = canvas.width;
    picture.height = canvas.height;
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
    fill.addColorStop(0, COLOURS[k][0]);
    fill.addColorStop(1, COLOURS[k][1]);
    p.fillStyle = fill;
    let x = (width - total) / 2;
    const left = x;
    for (const c of word) {
      p.fillText(c, x, WORD_Y);
      x += p.measureText(c).width + gapOf();
    }
    const data = p.getImageData(0, 0, picture.width, picture.height).data;
    const step = Math.max(2, Math.round((size / 22) * ratio));
    const dust = [];
    for (let py = 0; py < picture.height; py += step) {
      for (let px = 0; px < picture.width; px += step) {
        const i = (py * picture.width + px) * 4;
        if (data[i + 3] < 128) continue;
        const angle = Math.random() * Math.PI * 2;
        const far = 20 + Math.random() * 90;
        dust.push({
          x: px / ratio,
          y: py / ratio,
          fromX: Math.cos(angle) * far,
          fromY: Math.sin(angle) * far * 0.6,
          driftX: 30 + Math.random() * 130,
          driftY: -(8 + Math.random() * 80) + Math.random() * 30,
          phase: Math.random() * 6.28,
          late: Math.random() * 0.14,
          size: 0.8 + Math.random() * Math.random() * 2.4,
          colour: `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`,
        });
      }
    }
    return { picture, dust, left, total, size };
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

    const gather = clamp((t - from) / IN);
    const leave = clamp((t - (to - OUT)) / OUT);
    // the solid letters: they come in as the dust arrives, and are eaten away from left to right
    const solid = clamp((gather - 0.55) / 0.45);
    const eaten = w.left - 12 + (w.total + 24) * clamp(leave / 0.7);
    if (solid > 0 && leave < 0.7) {
      g.save();
      if (leave > 0) {
        g.beginPath();
        g.rect(eaten * ratio, 0, canvas.width, canvas.height);
        g.clip();
      }
      g.globalAlpha = solid;
      g.shadowColor = COLOURS[k][1];
      g.shadowBlur = 22 * ratio;
      g.drawImage(w.picture, 0, 0);
      g.shadowBlur = 0;
      g.drawImage(w.picture, 0, 0);
      g.restore();
    }
    // the dust
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.globalCompositeOperation = "lighter";
    for (const d of w.dust) {
      let x = d.x;
      let y = d.y;
      let a = 0;
      if (gather < 1) {
        const q = ease(clamp(gather * 1.14 - d.late));
        x += d.fromX * (1 - q);
        y += d.fromY * (1 - q);
        a = q * (1 - solid);
      }
      if (leave > 0) {
        // each grain lets go when the edge passes it, then drifts and fades
        const at = ((d.x - w.left) / Math.max(1, w.total)) * 0.45 + d.late;
        const q = clamp((leave - at) / (1 - at));
        if (q > 0) {
          x = d.x + d.driftX * q * q + Math.sin(d.phase + q * 7) * 9 * q;
          y = d.y + d.driftY * q * q + Math.cos(d.phase + q * 6) * 7 * q;
          a = (1 - q) ** 1.3;
        }
      }
      if (a <= 0.01) continue;
      g.globalAlpha = a;
      g.fillStyle = d.colour;
      g.fillRect(x, y, d.size, d.size);
    }
    // the short line under the word
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = clamp((t - from - 0.45) / 0.6) * (1 - clamp(leave / 0.6));
    g.fillStyle = "#e6ecfa";
    g.font = `500 ${Math.min(19, Math.max(14, width * 0.036))}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    g.textAlign = "center";
    g.shadowColor = "#000";
    g.shadowBlur = 8 * ratio;
    g.fillText(words[k][1], width / 2, SUB_Y);
    g.shadowBlur = 0;
    g.textAlign = "start";
  }

  resize();
  return { canvas, draw, resize };
}
