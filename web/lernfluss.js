// Movement in the text of a learning step (used by stepView in learn.js): 1) the journey: a thin track at the top of the step with a small ship that
// goes along while the visitor scrolls, and a stop for each fact to remember; 2) numbers with a unit that count up from zero when they come
// into view (the text always ends on the exact number of the source); 3) a "why" question that builds its answer in steps. Nothing is stored or
// sent. The pure parts (reading a number, writing it again) are tested in tests/lernfluss.test.mjs.

const el = (tag, cls, content) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (content != null) e.textContent = content;
  return e;
};
const REDUCED = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- 2) numbers that count up
// the number formats: German writes 4.879 and 57,9, English 4,879 and 57.9; other languages are left as they are
const FORMATS = { de: { group: ".", decimal: "," }, en: { group: ",", decimal: "." }, ja: { group: ",", decimal: "." } };
const UNITS = {
  de: "km|Kilometer|Mio\\.|Mrd\\.|Millionen|Milliarden|Tage|Tagen|Erdentage|Erdentagen|Stunden|Minuten|Sekunden|Jahre|Jahren|Lichtjahre|Lichtjahren|°C|%",
  en: "km|kilometers|kilometres|million|billion|days|Earth days|hours|minutes|seconds|years|light years|light-years|°C|%",
};
const TOKEN = "\\d{1,3}(?:[.,]\\d{3})+(?:[.,]\\d+)?|\\d+(?:[.,]\\d+)?";
const patternOf = (lang) => {
  const units = UNITS[lang === "de" ? "de" : "en"];
  return new RegExp(`(${TOKEN})(?=\\s?(?:${units})(?![\\p{L}]))`, "gu");
};
// "4.879" -> { value: 4879, decimals: 0, grouped: true }; null if the writing is not clear for that language
export function readNumber(token, lang) {
  const f = FORMATS[lang];
  if (!f) return null;
  const other = f.group === "." ? "," : ".";
  let grouped = false;
  let decimals = 0;
  let body = token;
  const grp = new RegExp(`^\\d{1,3}(?:\\${f.group}\\d{3})+(?:\\${f.decimal}\\d+)?$`);
  if (grp.test(body)) {
    grouped = true;
    body = body.split(f.group).join("");
  } else if (body.includes(f.group)) return null; // e.g. "1.5" in German: not a number of this language
  if (body.includes(other) && !body.includes(f.decimal)) return null;
  const at = body.lastIndexOf(f.decimal);
  if (at >= 0) decimals = body.length - at - 1;
  const value = Number(body.replace(f.decimal, "."));
  return Number.isFinite(value) ? { value, decimals, grouped } : null;
}
export function writeNumber(value, spec, lang) {
  const f = FORMATS[lang] ?? FORMATS.en;
  const [whole, frac] = value.toFixed(spec.decimals).split(".");
  const withGroups = spec.grouped ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, f.group) : whole;
  return frac ? `${withGroups}${f.decimal}${frac}` : withGroups;
}
// a text cut into pieces: plain strings and { token, spec } for the numbers that count up
export function numberPieces(text, lang) {
  if (!FORMATS[lang]) return [text];
  const out = [];
  let last = 0;
  for (const m of text.matchAll(patternOf(lang))) {
    const spec = readNumber(m[1], lang);
    if (!spec || spec.value === 0) continue;
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push({ token: m[1], spec });
    last = m.index + m[1].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
let counter = null;
const startCount = (span) => {
  const { spec, lang, final } = span._count;
  const t0 = performance.now();
  const run = (now) => {
    if (!span.isConnected) return;
    const k = Math.min(1, (now - t0) / 1100);
    const eased = 1 - Math.pow(1 - k, 3);
    span.textContent = k >= 1 ? final : writeNumber(spec.value * eased, spec, lang);
    if (k < 1) requestAnimationFrame(run);
  };
  requestAnimationFrame(run);
};
// the pieces of a text as nodes: the numbers with a unit become spans that count up once, when they come into view
export function withCounters(text, lang) {
  const pieces = numberPieces(text, lang);
  if (REDUCED() || typeof IntersectionObserver !== "function") return [text];
  return pieces.map((piece) => {
    if (typeof piece === "string") return document.createTextNode(piece);
    const span = el("span", "learn-num", writeNumber(0, piece.spec, lang));
    span.setAttribute("aria-label", piece.token);
    span._count = { spec: piece.spec, lang, final: piece.token };
    counter ??= new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          counter.unobserve(e.target);
          startCount(e.target);
        }
      },
      { threshold: 0.9 }
    );
    counter.observe(span);
    return span;
  });
}

// ---- 1) the journey
// track: the element to fill; panel: the one that scrolls; from/to: the first paragraph and the end of the text; marks: the facts to remember
export function journeyTrack(labels) {
  const track = el("div", "learn-journey");
  track.setAttribute("role", "presentation");
  const line = el("div", "learn-journey-line");
  const fill = el("div", "learn-journey-fill");
  const ship = el("div", "learn-journey-ship");
  line.append(fill);
  track.append(line);
  const stops = labels.map(() => el("span", "learn-journey-stop"));
  track.append(...stops, ship);
  return { track, line, fill, ship, stops };
}
export function attachJourney(parts, { panel, from, to, marks }) {
  const { track, fill, ship, stops } = parts;
  const place = (node) => node.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop;
  let top = 0;
  let span = 1;
  let at = [];
  const measure = () => {
    if (!from.isConnected || !to.isConnected) return;
    const tabs = panel.querySelector(".uni-tabs"); // the tabs of My Universe stay on top while scrolling: the journey sticks right below them
    if (tabs) track.style.top = `${Math.max(0, tabs.offsetHeight - 16)}px`;
    top = place(from);
    span = Math.max(1, place(to) - top);
    at = marks.map((m) => Math.min(1, Math.max(0, (place(m) - top) / span)));
    stops.forEach((s, i) => (s.style.left = `${at[i] * 100}%`));
  };
  const update = () => {
    if (!from.isConnected) return panel.removeEventListener("scroll", update);
    const p = Math.min(1, Math.max(0, (panel.scrollTop + panel.clientHeight * 0.55 - top) / span));
    fill.style.width = `${p * 100}%`;
    ship.style.left = `${p * 100}%`;
    stops.forEach((s, i) => s.classList.toggle("passed", p >= at[i]));
  };
  panel.addEventListener("scroll", update, { passive: true });
  requestAnimationFrame(() => (measure(), update()));
  setTimeout(() => (measure(), update()), 400); // the pictures and fonts of the step change the heights a little
}

// ---- 3) the "why" question
const WHY = {
  sun: {
    en: {
      q: "Why does the Sun shine for so long?",
      steps: [
        "In the core of the Sun it is about 15 million °C hot, and the pressure is huge.",
        "There hydrogen fuses into helium: nuclear fusion.",
        "With every fusion a tiny part of the mass turns into energy.",
        "The energy travels outwards and leaves the Sun as light and heat.",
        "The Sun has so much hydrogen that it can shine for about 10 billion years in all. About 4.6 billion of them are over.",
      ],
    },
    de: {
      q: "Warum scheint die Sonne so lange?",
      steps: [
        "Im Kern der Sonne ist es etwa 15 Millionen °C heiß, und der Druck ist riesig.",
        "Dort verschmilzt Wasserstoff zu Helium: Kernfusion.",
        "Bei jeder Verschmelzung geht ein winziger Teil der Masse in Energie über.",
        "Die Energie wandert nach außen und verlässt die Sonne als Licht und Wärme.",
        "Die Sonne hat so viel Wasserstoff, dass sie insgesamt etwa 10 Milliarden Jahre scheinen kann. Etwa 4,6 Milliarden davon sind vorbei.",
      ],
    },
  },
  inner: {
    en: {
      q: "Why is Venus hotter than Mercury?",
      steps: [
        "Mercury is closer to the Sun, but it has almost no air to hold the heat. Its mean temperature is 167 °C.",
        "Venus has a very thick air of carbon dioxide. At the ground the pressure is about 92 times that of the Earth.",
        "The sunlight gets in, but the heat cannot get out again: a greenhouse effect.",
        "So it is about 465 °C on Venus, by day and by night, and hotter than on any other planet.",
      ],
    },
    de: {
      q: "Warum ist die Venus heißer als der Merkur?",
      steps: [
        "Der Merkur liegt näher an der Sonne, hat aber fast keine Luft, die die Wärme festhält. Seine mittlere Temperatur beträgt 167 °C.",
        "Die Venus hat eine sehr dicke Luft aus Kohlendioxid. Am Boden ist der Druck etwa 92 mal so hoch wie auf der Erde.",
        "Das Sonnenlicht kommt hinein, aber die Wärme kommt nicht wieder hinaus: ein Treibhauseffekt.",
        "So hat die Venus etwa 465 °C, bei Tag und bei Nacht, und ist heißer als jeder andere Planet.",
      ],
    },
  },
};
const WHY_UI = {
  en: { show: "Show me why", next: "Next", done: "Got it", again: "Again", label: "Why?" },
  de: { show: "Zeig mir, warum", next: "Weiter", done: "Verstanden", again: "Nochmal", label: "Warum?" },
};
const whyCache = new Map(); // keeps its state while the step is drawn again
export const hasWhy = (step) => step in WHY;
export function whyBox(step, lang) {
  const key = `${lang}:${step}`;
  if (whyCache.has(key)) return whyCache.get(key);
  const data = WHY[step]?.[lang] ?? WHY[step]?.en;
  if (!data) return null;
  const ui = WHY_UI[lang] ?? WHY_UI.en;
  const root = el("div", "learn-why");
  const head = el("div", "learn-why-head");
  head.append(el("strong", "learn-why-tag", ui.label), el("span", "", data.q));
  const list = el("ol", "learn-why-steps");
  const act = el("button", "uni-primary", ui.show);
  act.type = "button";
  let shown = 0;
  act.addEventListener("click", () => {
    if (shown >= data.steps.length) {
      shown = 0;
      list.replaceChildren();
      act.textContent = ui.show;
      return;
    }
    const li = el("li", "learn-why-step", data.steps[shown]);
    list.append(li);
    requestAnimationFrame(() => li.classList.add("in"));
    shown++;
    act.textContent = shown >= data.steps.length ? ui.again : ui.next;
  });
  root.append(head, list, act);
  whyCache.set(key, root);
  return root;
}
