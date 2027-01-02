// DRAFT, part of navdraft.js: "Discover" as one experience at a time over the whole screen, swipe up for the next one. First the six chapters
// of the journey (Big Bang to future), then all discoveries, sorted by place. The pictures are stills of the scenes (images/feed/); the 3D of
// a scene is built only after "Enter", and only the pictures near the one shown are loaded, so that a phone holds little.
import { byPlace } from "./disc-places.js";

const JOURNEY = {
  title: { en: "The journey", de: "Die Reise" },
  items: [
    { id: "bang", load: () => import("./bigbangfilm.js").then((m) => m.playBigBang), film: true, en: ["Big Bang", "How it all began"], de: ["Urknall", "Wie alles begann"] },
    { id: "stars", load: () => import("./starscene.js").then((m) => m.playStarScene), en: ["Stars", "How stars are born"], de: ["Sterne", "Wie Sterne entstehen"] },
    { id: "galaxies", load: () => import("./galaxyscene.js").then((m) => m.playGalaxyScene), en: ["Galaxies", "Islands of billions of stars"], de: ["Galaxien", "Inseln aus Milliarden Sternen"] },
    { id: "sun", load: () => import("./sunscene.js").then((m) => m.playSunScene), en: ["Sun", "Our star"], de: ["Sonne", "Unser Stern"] },
    { id: "earth", load: () => import("./earthscene.js").then((m) => m.playEarthScene), en: ["Earth", "Our home"], de: ["Erde", "Unser Zuhause"] },
    { id: "future", load: () => import("./futurescene.js").then((m) => m.playFutureScene), en: ["Future", "What is still to come"], de: ["Zukunft", "Was noch kommt"] },
  ],
};
const TEXT = {
  en: { enter: "Enter", next: "Next experience", swipe: "Swipe for more", all: "All", close: "Close", of: "of", seen: "Seen" },
  de: { enter: "Hinein", next: "Nächstes Erlebnis", swipe: "Wischen für mehr", all: "Alle", close: "Schließen", of: "von", seen: "Gesehen" },
};
const NEAR = 2; // pictures kept loaded on each side of the one shown
// what was entered from here, so that "Next" on the start screen goes on (the chapters of the journey share the list of draftb.js)
const SEEN_KEY = "feed-seen";
export function seenSet() {
  const seen = new Set();
  try {
    for (const id of JSON.parse(localStorage.getItem(SEEN_KEY)) ?? []) seen.add(id);
    for (const id of JSON.parse(localStorage.getItem("journey-b")) ?? []) seen.add(`intro-${id}`);
    if (localStorage.getItem("bbfilm")) seen.add("intro-bang");
  } catch {}
  return seen;
}
function markSeen(item) {
  try {
    const key = item.journey ? "journey-b" : SEEN_KEY;
    const list = new Set(JSON.parse(localStorage.getItem(key)) ?? []);
    list.add(item.journey ? item.journey.id : item.id);
    localStorage.setItem(key, JSON.stringify([...list]));
  } catch {}
}

const CSS = `
.nav-swipe { position: fixed; inset: 0; z-index: 40; background: #02040a; color: #f4f7fb; font: inherit; }
.nav-swipe[hidden] { display: none; }
.nav-swipe .slides { height: 100%; overflow-y: auto; scroll-snap-type: y mandatory; overscroll-behavior: contain; scrollbar-width: none; }
.nav-swipe .slides::-webkit-scrollbar { display: none; }
.nav-swipe article { position: relative; height: 100%; overflow: hidden; scroll-snap-align: start; scroll-snap-stop: always; background: radial-gradient(ellipse at 75% 80%, #0b1a33 0%, #050913 45%, #02040a 80%); }
.nav-swipe article img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity 0.6s; }
.nav-swipe article img.in { opacity: 1; }
.nav-swipe article.on img { animation: nav-drift 16s ease-in-out infinite alternate; }
.nav-swipe img.small { object-fit: contain; }
.nav-swipe .shade { position: absolute; left: 0; right: 0; bottom: 0; max-width: 560px; margin: 0 auto; padding: 150px 16px calc(70px + env(safe-area-inset-bottom)); }
/* the bar of five stays over the feed (navdraft.js): the text ends above it */
@media (min-width: 641px) { .nav-swipe .shade { padding-bottom: 92px; } }
.nav-swipe article::after { content: ""; position: absolute; inset: auto 0 0; height: 62%; background: linear-gradient(transparent, rgba(2, 4, 10, 0.6) 40%, rgba(2, 4, 10, 0.94)); pointer-events: none; }
.nav-swipe .shade { z-index: 1; }
.nav-swipe .kicker { display: flex; align-items: center; gap: 10px; font-size: 0.78rem; font-weight: 600; letter-spacing: 0.22em; text-transform: uppercase; color: rgba(225, 236, 250, 0.85); }
.nav-swipe .kicker .seen { letter-spacing: 0.04em; text-transform: none; color: #9cc8ff; font-weight: 500; }
.nav-swipe h2 { margin: 12px 0 8px; font-size: clamp(2rem, 8.4vw, 2.6rem); line-height: 1.06; font-weight: 650; letter-spacing: -0.015em; text-shadow: 0 2px 30px rgba(0, 0, 0, 0.6); text-wrap: balance; }
.nav-swipe .hook { margin: 0 0 22px; font-size: 1rem; line-height: 1.45; color: #c9d8ee; text-wrap: balance; }
.nav-swipe .enter { display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%; min-height: 52px; border: 0; border-radius: 999px; background: #e6f0ff; color: #06101f; font: inherit; font-weight: 700; cursor: pointer; }
.nav-swipe .enter:hover, .nav-swipe .enter:focus-visible { background: #fff; box-shadow: 0 0 34px rgba(150, 200, 255, 0.45); }
.nav-swipe .enter svg { width: 15px; height: 15px; }
.nav-swipe .foot { display: flex; justify-content: space-between; min-height: 40px; align-items: center; margin-top: 2px; font-size: 0.85rem; color: #c9d8ee; }
.nav-swipe .foot .next { color: #9cc8ff; font-weight: 600; }
.nav-swipe .top { position: absolute; z-index: 2; top: 0; left: 0; right: 0; padding: calc(10px + env(safe-area-inset-top)) 0 14px; background: linear-gradient(rgba(2, 4, 10, 0.75), transparent); }
.nav-swipe .row { display: flex; align-items: center; gap: 6px; padding: 0 12px 0 4px; }
.nav-swipe .round { flex: none; display: grid; place-items: center; width: 40px; height: 40px; border: 1px solid rgba(220, 232, 250, 0.22); border-radius: 50%; background: rgba(6, 12, 26, 0.55); color: #e6f0ff; cursor: pointer; }
.nav-swipe .round svg { width: 18px; height: 18px; }
.nav-swipe .chips { flex: 1; display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; mask-image: linear-gradient(90deg, transparent, #000 14px, #000 calc(100% - 14px), transparent); padding: 0 10px; }
.nav-swipe .chips::-webkit-scrollbar { display: none; }
.nav-swipe .chips button { flex: none; min-height: 40px; padding: 0 10px; border: 0; border-radius: 0; background: none; color: #c4d0e2; font: inherit; font-size: 0.88rem; white-space: nowrap; cursor: pointer; }
.nav-swipe .chips button.on { color: #e6f0ff; font-weight: 700; }
.nav-swipe .bar { height: 3px; margin: 8px 16px 0; background: rgba(220, 232, 250, 0.28); overflow: hidden; }
.nav-swipe .bar i { display: block; height: 100%; width: 0; background: #9cc8ff; transition: width 0.3s; }
.nav-swipe button:focus-visible { outline: 2px solid #9cc8ff; outline-offset: 2px; }
@keyframes nav-drift { from { transform: scale(1.02); } to { transform: scale(1.12) translateY(-2%); } }
@media (prefers-reduced-motion: reduce) { .nav-swipe article.on img { animation: none; } }
`;
const ICON = {
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>',
};

// The list of the swipe view: the chapters of the journey, then the discoveries by place. Each item: { id, group, key, title, hook, image,
// small (a picture of the library, if no still was made), entry (a discovery) or journey (a chapter) }.
export function feedItems(entries, lang) {
  const l = lang === "de" ? "de" : "en";
  const items = JOURNEY.items.map((j) => ({ id: `intro-${j.id}`, group: JOURNEY.title[l], key: "journey", title: j[l][0], hook: j[l][1], journey: j }));
  for (const place of byPlace(entries))
    for (const e of place.entries)
      items.push({ id: e.id, group: place.title[lang] ?? place.title.en, key: place.id, title: e.title[lang] ?? e.title.en, hook: e.hook?.[lang] ?? e.hook?.en ?? "", small: e.picture?.image, entry: e });
  return items;
}

export function initNavFeed({ getLang, list, openEntry, isDone }) {
  const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const button = (props, fn) => {
    const b = el("button", { type: "button", ...props });
    b.addEventListener("click", fn);
    return b;
  };
  document.head.append(el("style", { textContent: CSS }));
  const feed = el("div", { id: "nav-feed", className: "nav-swipe", hidden: true }); // (the class carries the look, shared with navsims.js)
  document.body.append(feed);
  const shut = () => ((feed.hidden = true), dispatchEvent(new Event("nav-feed-closed")));
  let items = [];
  let slides = null;
  let chips = null;
  let fill = null;
  let at = 0; // the item shown
  let cameBack = -1; // the item that follows the one just left: it says "Next experience"

  const lang = () => (getLang() === "de" ? "de" : "en");
  const t = () => TEXT[lang()];

  // only the pictures near the one shown are loaded (a hundred full-screen pictures are more than a phone holds)
  function loadNear() {
    [...slides.children].forEach((slide, i) => {
      const img = slide.querySelector("img");
      const near = Math.abs(i - at) <= NEAR;
      if (near && !img.getAttribute("src")) {
        const item = items[i];
        img.onload = () => img.classList.add("in");
        img.onerror = () => item.small && img.getAttribute("src") !== item.small && (img.classList.add("small"), (img.src = item.small));
        img.src = `images/feed/${item.id}.webp`;
      } else if (!near && img.getAttribute("src")) {
        img.removeAttribute("src");
        img.classList.remove("in", "small");
      }
      slide.classList.toggle("on", i === at);
    });
  }
  function located() {
    const i = Math.max(0, Math.min(items.length - 1, Math.round(slides.scrollTop / slides.clientHeight)));
    if (i === at && slides.children[i].classList.contains("on")) return;
    at = i;
    loadNear();
    fill.style.width = `${((at + 1) / items.length) * 100}%`;
    const key = items[at].key;
    for (const c of chips.children) {
      const on = c.dataset.key === key;
      if (on && !c.classList.contains("on")) c.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
      c.classList.toggle("on", on);
    }
  }
  const goTo = (i, smooth = false) => {
    slides.scrollTo({ top: i * slides.clientHeight, behavior: smooth ? "smooth" : "instant" });
    located();
  };

  // after a scene: the feed again, on the next experience (or where it was started, the card "Next" of Start)
  let backHome = null;
  function back(i, next = true) {
    cameBack = next ? Math.min(i + 1, items.length - 1) : -1;
    at = next ? cameBack : i;
    if (backHome) {
      const home = backHome;
      backHome = null;
      home();
      return;
    }
    draw();
    feed.hidden = false;
    goTo(at);
  }
  async function enter(i) {
    const item = items[i];
    markSeen(item);
    if (item.journey) {
      // the chapters lie over the feed and close by themselves; "Next" and the end of the film come back here
      const play = await item.journey.load();
      const done = () => setTimeout(() => back(i), 900);
      if (item.journey.film) play({ lang: lang(), onEnd: done });
      else play({ lang: lang(), onNext: done, onMore: done });
      return;
    }
    let first = null;
    try {
      first = (await (await fetch(`data/discoveries/entries/${item.id}.json`)).json()).stages[0].view;
    } catch {}
    if (first?.kind === "world") {
      // a place to walk in: straight in, without the story panel
      const { openPlace } = await import("./worlds/index.js");
      feed.hidden = true;
      window.__klView = await openPlace(first.id, getLang(), { onClose: () => ((window.__klView = null), back(i, false)) });
      if (!window.__klView && !backHome) feed.hidden = false;
      return;
    }
    // a picture on the map with its story: the feed opens on the next one when it is opened again
    backHome = null;
    cameBack = Math.min(i + 1, items.length - 1);
    at = cameBack;
    feed.hidden = true;
    openEntry(item.id);
  }

  function draw() {
    const tx = t();
    const top = el("div", { className: "top" });
    const row = el("div", { className: "row" });
    chips = el("div", { className: "chips" });
    const seenGroup = new Set();
    items.forEach((item, i) => {
      if (seenGroup.has(item.key)) return;
      seenGroup.add(item.key);
      const chip = button({ textContent: item.group }, () => goTo(i));
      chip.dataset.key = item.key;
      chips.append(chip);
    });
    const all = button({ className: "round", innerHTML: ICON.grid, title: tx.all }, () => openGrid());
    all.setAttribute("aria-label", tx.all);
    row.append(chips, all); // (no close button: the bar below leads out)
    const bar = el("div", { className: "bar" });
    fill = el("i");
    bar.append(fill);
    top.append(row, bar);

    slides = el("div", { className: "slides" });
    const groupSize = {};
    const groupPos = [];
    for (const item of items) groupPos.push((groupSize[item.key] = (groupSize[item.key] ?? 0) + 1));
    items.forEach((item, i) => {
      const slide = el("article");
      const shade = el("div", { className: "shade" });
      const kicker = el("div", { className: "kicker", textContent: `${item.group}\u00a0·\u00a0${groupPos[i]}\u00a0${tx.of}\u00a0${groupSize[item.key]}` });
      if (item.entry && isDone(item.id)) kicker.append(el("span", { className: "seen", textContent: `✓ ${tx.seen}` }));
      const go = button({ className: "enter", innerHTML: ICON.play }, () => enter(i));
      go.append(tx.enter);
      const foot = el("div", { className: "foot" });
      foot.append(
        el("span", { className: i === cameBack ? "next" : "", textContent: i === cameBack ? tx.next : i < items.length - 1 ? `${tx.swipe} ⌄` : "" }),
        el("span", { textContent: `${i + 1} ${tx.of} ${items.length}` }),
      );
      shade.append(kicker, el("h2", { textContent: item.title }), el("p", { className: "hook", textContent: item.hook }), go, foot);
      slide.append(el("img", { alt: "", decoding: "async" }), shade);
      slides.append(slide);
    });
    slides.addEventListener("scroll", located, { passive: true });
    feed.replaceChildren(slides, top);
  }

  let openGrid = () => {};
  // (Escape in a scene over the feed closes only that scene)
  addEventListener("keydown", (e) => !feed.hidden && e.key === "Escape" && !document.querySelector(".st-scene, .bb-film, .kl-view") && shut());
  addEventListener("resize", () => !feed.hidden && goTo(at));
  return {
    // open the feed (at an item, if given)
    async open(id) {
      items = feedItems(await list(), getLang());
      draw();
      feed.hidden = false;
      const i = id ? items.findIndex((x) => x.id === id) : at;
      at = -1;
      goTo(Math.max(0, i));
    },
    items: async () => feedItems(await list(), getLang()),
    // straight into an experience (the card "Next" of the start screen); afterwards the feed stands on the one that follows
    async play(id, onBack) {
      items = feedItems(await list(), getLang());
      backHome = onBack ?? null;
      const i = items.findIndex((x) => x.id === id);
      if (i >= 0) enter(i);
    },
    onGrid: (fn) => (openGrid = fn),
    close: () => !feed.hidden && shut(),
  };
}
