// Entwurf B of the first screen (only with ?entwurf=b): one story with stations instead of many ways side by side. It is laid over the first
// screen that hero.js builds (the Earth stays), so that Entwurf A (the git tag "entwurf-a") is not touched.

const TEXT = {
  de: {
    title: "Vom Urknall bis zu dir.",
    free: "Frei erkunden",
    back: "‹ Zur Reise",
    menu: "Menü",
    close: "Schließen",
    stations: {
      bang: ["Urknall", "Noch einmal: der Urknall"],
      stars: ["Sterne", "Weiter: wie Sterne entstehen"],
      galaxies: ["Galaxien", "Weiter: die Galaxien"],
      sun: ["Sonne", "Weiter: die Sonne"],
      earth: ["Erde", "Weiter: die Erde"],
      future: ["Zukunft", "Weiter: die Zukunft"],
    },
    items: { explore: "Entdecken", learn: "Lernen", sims: "Simulationen", self: "Ich im Universum", film: "Intro nochmal ansehen", music: "Musik", credits: "Bildnachweise" },
  },
  en: {
    title: "From the Big Bang to you.",
    free: "Explore freely",
    back: "‹ To the journey",
    menu: "Menu",
    close: "Close",
    stations: {
      bang: ["Big Bang", "Once more: the Big Bang"],
      stars: ["Stars", "Next: how stars are born"],
      galaxies: ["Galaxies", "Next: the galaxies"],
      sun: ["Sun", "Next: the Sun"],
      earth: ["Earth", "Next: the Earth"],
      future: ["Future", "Next: the future"],
    },
    items: { explore: "Discover", learn: "Learn", sims: "Simulations", self: "Me in the universe", film: "Watch the intro again", music: "Music", credits: "Image credits" },
  },
};

// in the order in which they happened, and at the end what is still to come
const STATIONS = [
  ["bang", "film"],
  ["stars", "scene:stars"],
  ["galaxies", "scene:galaxies"],
  ["sun", "scene:sun"],
  ["earth", "scene:earth"],
  ["future", "scene:future"],
];

// how each chapter's scene is loaded, and where its "more" leads
const SCENES = {
  "scene:stars": [() => import("./starscene.js").then((m) => m.playStarScene), "path:birth"],
  "scene:galaxies": [() => import("./galaxyscene.js").then((m) => m.playGalaxyScene), "path:galaxies"],
  "scene:sun": [() => import("./sunscene.js").then((m) => m.playSunScene), "view:solar"],
  "scene:earth": [() => import("./earthscene.js").then((m) => m.playEarthScene), "explore"],
  "scene:future": [() => import("./futurescene.js").then((m) => m.playFutureScene), "path:life"],
};

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const button = (cls, text) => {
  const b = el("button", cls, text);
  b.type = "button";
  return b;
};

function visited() {
  try {
    return new Set(["bang", ...JSON.parse(localStorage.getItem("journey-b") ?? "[]")]);
  } catch {
    return new Set(["bang"]); // (the film has just been shown)
  }
}

// the way back from a station: the page again, at the first screen and without the film (a fresh start also gives a phone its memory back)
function addWayBack(text) {
  if (document.querySelector(".b-back")) return;
  const back = button("b-back", text);
  back.addEventListener("click", () => {
    try {
      localStorage.removeItem("memlog-open"); // leaving by hand is no crash (see memlog.js)
    } catch {}
    const q = new URLSearchParams(location.search);
    const keep = new URLSearchParams({ entwurf: "b", film: "0" });
    for (const k of ["lang", "dev"]) if (q.has(k)) keep.set(k, q.get(k));
    location.assign(`${location.pathname}?${keep}`);
  });
  document.body.append(back);
}

export function applyDraftB({ root, lang, parts, close: closeHero }) {
  const tx = TEXT[lang] ?? TEXT.en;
  const link = el("link");
  link.rel = "stylesheet";
  link.href = "draftb.css";
  document.head.append(link);
  root.classList.add("draft-b");
  const close = (where) => {
    addWayBack(tx.back);
    closeHero(where);
  };

  const seen = visited();
  let refresh = () => {};
  // "Weiter" at the end of a chapter leads straight into the next one; after the last one back to the first screen
  const onward = (id) => {
    refresh();
    const next = STATIONS[STATIONS.findIndex(([s]) => s === id) + 1];
    if (!next || !SCENES[next[1]]) return;
    // black in between, until the scene left behind has given its memory back (a phone cannot hold two)
    const dark = el("div");
    dark.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#000";
    document.body.append(dark);
    setTimeout(() => {
      const lift = () => requestAnimationFrame(() => requestAnimationFrame(() => dark.remove()));
      go(...next).then(lift, () => dark.remove());
    }, 1000);
  };
  const go = (id, where) => {
    seen.add(id);
    try {
      localStorage.setItem("journey-b", JSON.stringify([...seen]));
    } catch {}
    if (where === "film") return parts.replay.click();
    // a moving scene over the first screen; the lesson only for who asks for it
    const scene = SCENES[where];
    if (scene) {
      const [load, more] = scene;
      return load().then((play) => play({ lang, onNext: () => onward(id), onMore: () => close(more) }));
    }
    close(where);
  };

  parts.title.textContent = tx.title;

  const strip = el("nav", "b-strip");
  const marks = new Map();
  for (const [id, where] of STATIONS) {
    const s = button("b-station", tx.stations[id][0]);
    s.addEventListener("click", () => go(id, where));
    marks.set(id, s);
    strip.append(s);
  }
  let next = null;
  const main = button("b-next", "");
  main.addEventListener("click", () => (next ? go(...next) : close("explore")));
  const free = button("b-free", tx.free);
  free.addEventListener("click", () => close("explore"));
  const foot = el("div", "b-foot");
  foot.append(strip, main, free);
  // which stations have been seen, and where the big button leads
  refresh = () => {
    for (const [id, s] of marks) s.classList.toggle("b-done", seen.has(id));
    next = STATIONS.find(([id]) => !seen.has(id)) ?? null;
    main.textContent = next ? tx.stations[next[0]][1] : tx.free;
    free.hidden = !next;
  };
  refresh();

  const open = button("b-menu-open", "☰");
  open.setAttribute("aria-label", tx.menu);
  const menu = el("dialog", "b-menu");
  menu.setAttribute("aria-label", tx.menu);
  open.addEventListener("click", () => menu.showModal());
  const shut = button("b-menu-close", "×");
  shut.setAttribute("aria-label", tx.close);
  shut.addEventListener("click", () => menu.close());
  menu.append(shut);
  const actions = {
    explore: () => close("tab:explore"),
    learn: () => close("tab:learn"),
    sims: () => close("tab:sims"),
    self: () => close("tab:self"),
    film: () => parts.replay.click(),
    music: () => parts.tune.click(),
    credits: () => parts.credits.click(),
  };
  for (const [id, run] of Object.entries(actions)) {
    const item = button("b-item", tx.items[id]);
    item.addEventListener("click", () => {
      menu.close();
      run();
    });
    menu.append(item);
  }
  menu.addEventListener("click", (e) => e.target === menu && menu.close());
  const brand = parts.screen.querySelector(".hero-brand");
  open.className = "b-menu-open hero-brand";
  open.textContent = `${brand.textContent} ▾`;
  brand.remove();
  parts.screen.append(open, foot);
  root.append(menu);
}
