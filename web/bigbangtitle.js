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
  ["#ffffff", "#7fbcff"],
];

const IN = 0.8; // seconds to gather
const OUT = 1.7; // seconds to crumble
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
          late: Math.random() * 0.2,
          size: spark ? 2 + Math.random() * 1.6 : 0.6 + Math.random() * Math.random() * 1.9,
          spark,
          colour: spark ? "#ffffff" : `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`,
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
    // the burning edge: a soft light where the letters are just coming apart
    if (leave > 0 && leave < 0.7) {
      const x = w.left - 12 + (w.total + 24) * (leave / 0.7);
      const glow = g.createRadialGradient(0, 0, 0, 0, 0, w.size * 0.7);
      glow.addColorStop(0, "rgba(255,255,255,0.55)");
      glow.addColorStop(0.3, "rgba(150,195,255,0.22)");
      glow.addColorStop(1, "rgba(150,195,255,0)");
      g.save();
      g.translate(x, WORD_Y - w.size * 0.36);
      g.scale(0.35, 1);
      g.fillStyle = glow;
      g.globalAlpha = Math.sin((Math.PI * leave) / 0.7);
      g.fillRect(-w.size, -w.size, w.size * 2, w.size * 2);
      g.restore();
    }
    // where a grain is after it has let go (q: 0 to 1): carried by the wind, in eddies that grow as it goes
    const blown = (d, q) => {
      const e = q ** 1.6;
      const eddy = 16 * q;
      return [
        d.x + d.driftX * e + Math.sin(d.phase + d.y * 0.05 + q * 6) * eddy,
        d.y + d.driftY * e + Math.cos(d.phase + d.x * 0.031 + q * 7) * eddy,
      ];
    };
    for (const d of w.dust) {
      let x = d.x;
      let y = d.y;
      let a = 0;
      let size = d.size;
      let trail = null;
      if (gather < 1) {
        // the grains swirl in: far out they circle, near the letter they settle
        const q = ease(clamp(gather * 1.2 - d.late));
        const turn = d.angle + (1 - q) * 2.6;
        x += Math.cos(turn) * d.far * (1 - q);
        y += Math.sin(turn) * d.far * 0.55 * (1 - q);
        a = Math.min(1, q * 1.3) * (1 - solid);
      }
      if (leave > 0) {
        // each grain lets go when the edge passes it
        const at = ((d.x - w.left) / Math.max(1, w.total)) * 0.42 + d.late * 0.5;
        const q = clamp((leave - at) / (1 - at));
        if (q > 0) {
          [x, y] = blown(d, q);
          a = (1 - q) ** 1.1;
          size = d.size * (1 - 0.55 * q);
          if (d.spark) trail = blown(d, Math.max(0, q - 0.1));
        }
      }
      if (a <= 0.01) continue;
      g.globalAlpha = a;
      if (trail) {
        g.strokeStyle = "rgba(170,205,255,0.7)";
        g.lineWidth = size * 0.6;
        g.beginPath();
        g.moveTo(trail[0], trail[1]);
        g.lineTo(x, y);
        g.stroke();
      }
      g.fillStyle = d.colour;
      g.fillRect(x, y, size, size);
      if (d.spark) {
        g.globalAlpha = a * 0.25;
        g.fillRect(x - size, y - size, size * 3, size * 3);
      }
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
