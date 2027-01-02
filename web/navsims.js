// DRAFT (?leiste, navdraft.js): Simulationen as a swipe view, in the look of Discover (navfeed.js, whose styles it uses: the class nav-swipe).
// It lies over the list of My Universe (sims.js), which stays the game: every card is read from that list, and its button presses the real
// button there, so the missions, the workshops, the stars and the saved state work as before.

const TEXT = {
  en: { moon: "Moon missions", mars: "Mars missions", of: "of", locked: "Locked", lockedGo: "Locked for now", done: "Arrived", open: "Open", shops: "Workshops", base: "Your base", baseHook: "See your base on the Moon live: what stands, what runs, what is missing.", baseGo: "Watch live", port: "Spaceport", portHook: "Load the cargo, build rockets and start the flights of your missions.", portGo: "To the spaceport", soon: "Coming", soonTitle: "Still to come", swipe: "Swipe for more" },
  de: { moon: "Mond-Missionen", mars: "Mars-Missionen", of: "von", locked: "Gesperrt", lockedGo: "Noch gesperrt", done: "Angekommen", open: "Öffnen", shops: "Werkstätten", base: "Deine Basis", baseHook: "Sieh deine Basis auf dem Mond live: was steht, was läuft, was fehlt.", baseGo: "Live ansehen", port: "Raumhafen", portHook: "Fracht laden, Raketen bauen und die Flüge deiner Missionen starten.", portGo: "Zum Raumhafen", soon: "Bald", soonTitle: "Was noch kommt", swipe: "Wischen für mehr" },
};
// the order of the steps of a programme, as sims.js draws them (CHAPTERS_OF there), and the picture of each step: the workshop it is built in
const STEPS = { moon: ["rocket", "relay", "survey", "rover", "base", "power", "ice", "ltv", "farm", "scope", "fuel"], mars: ["rocket", "relay", "survey", "rover", "base", "power", "oxygen", "ice", "ltv", "farm", "fuel"] };
const SHOPS = ["rocket", "satellite", "rover", "station", "moonbase"]; // the order of the ready workshop cards
const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>';
const NEAR = 2;
const COVER = ".island, .survey-scene, .st-scene, .bb-film, .kl-view"; // a scene over everything: while it is there the view waits

export function initNavSims({ getLang, area }) {
  const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const view = el("div", { id: "nav-sims", className: "nav-swipe", hidden: true });
  document.body.append(view);
  const lang = () => (getLang() === "de" ? "de" : "en");
  const t = () => TEXT[lang()];
  const body = () => document.getElementById("universe-body");
  let items = [];
  let slides = null;
  let chips = null;
  let fill = null;
  let at = 0;
  const shut = () => ((view.hidden = true), dispatchEvent(new Event("nav-feed-closed")));

  // the cards, read from the list of sims.js as it is drawn now
  function read() {
    const tx = t();
    const list = [];
    const b = body();
    if (!b) return list;
    // the roads of the programmes (the Moon; Mars once it is open), each step a card
    [...b.querySelectorAll(".sims-road")].forEach((road, r) => {
      const id = r ? "mars" : "moon";
      road.querySelectorAll(".sims-step").forEach((row, k) => {
        const step = STEPS[id][k] ?? "";
        const state = row.classList.contains("done") ? "done" : row.classList.contains("open") ? "open" : "locked";
        list.push({
          key: `plan-${id}`,
          group: tx[id],
          sub: row.closest(".sims-chap")?.querySelector(".sims-chap-head b")?.textContent.trim() ?? "",
          title: row.querySelector(".sims-step-text b")?.textContent.trim() ?? "",
          hook: row.querySelector(".sims-step-text > small")?.textContent.trim() ?? "",
          stars: row.querySelector(".sims-stars")?.textContent ?? "",
          state,
          go: state === "locked" ? `🔒 ${tx.lockedGo}` : state === "done" ? `${tx.open} ›` : row.querySelector(".sims-chip")?.textContent.trim() ?? tx.open,
          pic: `m-${step}`,
          press: () => body()?.querySelectorAll(".sims-road")[r]?.querySelectorAll(".sims-step")[k],
        });
      });
    });
    // the ready workshops (the tab Werkstatt)
    const free = [...b.querySelectorAll(".sims-menu")].find((m) => !m.querySelector(".sims-plan") && m.querySelector(".sims-card:not(.soon)"));
    [...(free?.querySelectorAll(".sims-card:not(.soon)") ?? [])].forEach((card, k) => {
      const text = (q) => card.querySelector(q)?.textContent.trim() ?? "";
      list.push({ key: "shops", group: tx.shops, title: text("strong"), hook: text("small:not(.sims-card-count)"), stars: text(".sims-card-count").replace(/^0 (von|of) (\d+)/, "$2"), state: "open", go: `${tx.open} ›`, pic: `w-${SHOPS[k] ?? k}`, press: () => [...(body()?.querySelectorAll(".sims-menu .sims-card:not(.soon)") ?? [])].filter((c) => !c.closest(".sims-menu").querySelector(".sims-plan"))[k] });
    });
    // the base and the spaceport: one card each (the spaceport opens its list, which has too many parts for a card)
    if (b.querySelector(".sims-see")) list.push({ key: "base", group: tx.base, title: tx.base, hook: tx.baseHook, state: "open", go: `${tx.baseGo} ›`, pic: "basis", press: () => body()?.querySelector(".sims-see") });
    list.push({ key: "port", group: tx.port, title: tx.port, hook: tx.portHook, state: "open", go: `${tx.portGo} ›`, pic: "raumhafen", tab: 2 });
    // what is planned: one card with the names
    const soon = [...b.querySelectorAll(".sims-card.soon")].map((c) => c.querySelector("b, strong")?.textContent.trim() ?? "").filter(Boolean);
    if (soon.length) list.push({ key: "soon", group: tx.soon, title: tx.soonTitle, hook: soon.join(" · "), state: "soon", pic: "bald" });
    return list;
  }

  function loadNear() {
    [...slides.children].forEach((slide, i) => {
      const img = slide.querySelector("img");
      const near = Math.abs(i - at) <= NEAR;
      if (near && !img.getAttribute("src")) {
        img.onload = () => img.classList.add("in");
        img.src = `images/sims/${items[i].pic}.webp`;
      } else if (!near && img.getAttribute("src")) {
        img.removeAttribute("src");
        img.classList.remove("in");
      }
      slide.classList.toggle("on", i === at);
    });
  }
  function located() {
    const i = Math.max(0, Math.min(items.length - 1, Math.round(slides.scrollTop / slides.clientHeight)));
    if (i === at && slides.children[i]?.classList.contains("on")) return;
    at = i;
    loadNear();
    fill.style.width = `${((at + 1) / items.length) * 100}%`;
    for (const c of chips.children) {
      const on = c.dataset.key === items[at].key;
      if (on && !c.classList.contains("on")) c.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
      c.classList.toggle("on", on);
    }
  }
  const goTo = (i) => {
    slides.scrollTo({ top: i * slides.clientHeight, behavior: "instant" });
    located();
  };

  // the button of a card: the real button in the list is pressed; a scene that opens is waited for, and afterwards the view is here again
  function press(i) {
    const item = items[i];
    if (item.tab != null) {
      // a part of the list itself (the spaceport): the view steps aside and the list shows that tab
      shut();
      body()?.querySelectorAll(".ch-tab")[item.tab]?.click();
      return;
    }
    const node = item.press?.();
    if (!node || node.disabled) return;
    view.hidden = true;
    node.click();
    let seen = false;
    const started = Date.now();
    const watch = setInterval(() => {
      const cover = document.querySelector(COVER);
      if (cover) seen = true;
      else if (seen) {
        // the scene is closed: back in the view, on the same card, read anew (a mission may have moved on)
        clearInterval(watch);
        open(i);
      } else if (Date.now() - started > 4000) {
        // no scene came (a mission to send: the list shows the spaceport with its cargo): the list stays in front
        clearInterval(watch);
        dispatchEvent(new Event("nav-feed-closed"));
      }
    }, 400);
  }

  function draw() {
    const tx = t();
    const top = el("div", { className: "top" });
    const row = el("div", { className: "row" });
    chips = el("div", { className: "chips" });
    const seen = new Set();
    items.forEach((item, i) => {
      if (seen.has(item.key)) return;
      seen.add(item.key);
      const chip = el("button", { type: "button", textContent: item.group });
      chip.dataset.key = item.key;
      chip.addEventListener("click", () => goTo(i));
      chips.append(chip);
    });
    row.append(chips);
    const bar = el("div", { className: "bar" });
    fill = el("i");
    bar.append(fill);
    top.append(row, bar);

    slides = el("div", { className: "slides" });
    const size = {};
    const pos = items.map((item) => (size[item.key] = (size[item.key] ?? 0) + 1));
    items.forEach((item, i) => {
      const slide = el("article");
      const shade = el("div", { className: "shade" });
      const kicker = el("div", { className: "kicker", textContent: `${item.sub || item.group}\u00a0·\u00a0${pos[i]}\u00a0${tx.of}\u00a0${size[item.key]}` });
      if (item.state === "done") kicker.append(el("span", { className: "seen", textContent: `✓ ${tx.done}${item.stars ? `  ${item.stars}` : ""}` }));
      else if (item.stars) kicker.append(el("span", { className: "seen", textContent: item.stars }));
      shade.append(kicker, el("h2", { textContent: item.title }), el("p", { className: "hook", textContent: item.hook }));
      if (item.go) {
        const go = el("button", { type: "button", className: "enter", innerHTML: item.state === "locked" ? "" : PLAY });
        go.append(item.go);
        go.disabled = item.state === "locked";
        go.addEventListener("click", () => press(i));
        shade.append(go);
      }
      const foot = el("div", { className: "foot" });
      foot.append(el("span", { textContent: i < items.length - 1 ? `${tx.swipe} ⌄` : "" }), el("span", { textContent: `${i + 1} ${tx.of} ${items.length}` }));
      shade.append(foot);
      slide.append(el("img", { alt: "", decoding: "async" }), shade);
      slides.append(slide);
    });
    slides.addEventListener("scroll", located, { passive: true });
    view.replaceChildren(slides, top);
  }

  // open: the list is drawn (under the view, as the game), then read; without a card asked for, the first mission still open is shown
  function open(i) {
    area("sims");
    requestAnimationFrame(() => {
      items = read();
      if (!items.length) return;
      draw();
      view.hidden = false;
      const first = items.findIndex((x) => x.state === "open" && x.key.startsWith("plan-"));
      at = -1;
      goTo(i ?? Math.max(0, first));
    });
  }
  addEventListener("resize", () => !view.hidden && goTo(at));
  addEventListener("keydown", (e) => !view.hidden && e.key === "Escape" && !document.querySelector(COVER) && shut());
  return { open: () => open(), close: () => !view.hidden && shut(), isOpen: () => !view.hidden };
}
