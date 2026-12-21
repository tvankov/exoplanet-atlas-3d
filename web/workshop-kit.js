// The parts the workshops of the island share, taken from the rocket workshop (rocketsim.js): cards that fold up at a tap on their head (the state
// is kept in this browser), a quick guide with a goal line and short steps, the missions as pictures with a name, stars and a live checklist,
// the card with the stars after a test, and the "Solve" note with a button that takes the visitor's own design back. The satellite, rover, station
// and moon base workshops (satellitesim.js, roversim.js, stationsim.js, moonbasesim.js) build their pages from it; what is particular to each
// (the pictures, the steps, the explanation of a solution) stays in its own file. The styles are the rk- ones of style.css.

import { el, button } from "./alphaplay.js";

const KIT = {
  en: {
    guideTitle: "Quick guide",
    chooseMission: "Missions",
    buildTitle: "Build and test",
    myDesigns: "My designs",
    missionOf: (i, n) => `Mission ${i} of ${n}`,
    done: "done",
    solveBtn: "Solve",
    solveTitle: "Solve the open mission for me",
    undoSolve: "Take back my design",
    solveNone: "No answer was found for this mission.",
    resultTitle: ["Not yet", "Mission done!", "Mission done, with a margin!", "Perfect: done, with a margin, and light!"],
    star1: "Mission done",
    stars: (n) => `${n} of 3 stars`,
    quickSave: "Save this design",
    more: "More",
  },
  de: {
    guideTitle: "Kurzanleitung",
    chooseMission: "Missionen",
    buildTitle: "Bauen und testen",
    myDesigns: "Meine Entwürfe",
    missionOf: (i, n) => `Mission ${i} von ${n}`,
    done: "geschafft",
    solveBtn: "Lösen",
    solveTitle: "Die offene Mission automatisch lösen",
    undoSolve: "Meinen Entwurf zurückholen",
    solveNone: "Für diese Mission wurde keine Lösung gefunden.",
    resultTitle: ["Noch nicht", "Mission geschafft!", "Mission geschafft, mit Reserve!", "Perfekt: geschafft, mit Reserve, und leicht gebaut!"],
    star1: "Mission geschafft",
    stars: (n) => `${n} von 3 Sternen`,
    quickSave: "Diesen Entwurf speichern",
    more: "Mehr",
  },
  ja: {
    guideTitle: "かんたんガイド",
    chooseMission: "ミッション",
    buildTitle: "作ってテスト",
    myDesigns: "保存した設計",
    missionOf: (i, n) => `ミッション ${i} / ${n}`,
    done: "達成",
    solveBtn: "解く",
    solveTitle: "開いているミッションを自動で解く",
    undoSolve: "自分の設計を戻す",
    solveNone: "このミッションの答えは見つかりませんでした。",
    resultTitle: ["まだです", "ミッション達成！", "ミッション達成、余裕あり！", "完璧: 達成、余裕あり、しかも軽い！"],
    star1: "ミッション達成",
    stars: (n) => `星 ${n} / 3`,
    quickSave: "この設計を保存",
    more: "もっと見る",
  },
  bg: {
    guideTitle: "Кратко ръководство",
    chooseMission: "Мисии",
    buildTitle: "Построй и изпробвай",
    myDesigns: "Моите проекти",
    missionOf: (i, n) => `Мисия ${i} от ${n}`,
    done: "готово",
    solveBtn: "Реши",
    solveTitle: "Реши отворената мисия вместо мен",
    undoSolve: "Върни моя проект",
    solveNone: "Не е намерен отговор за тази мисия.",
    resultTitle: ["Още не", "Мисията е изпълнена!", "Мисията е изпълнена, със запас!", "Перфектно: изпълнена, със запас и лека!"],
    star1: "Мисията е изпълнена",
    stars: (n) => `${n} от 3 звезди`,
    quickSave: "Запази този проект",
    more: "Още",
  },
};
export const kitText = (lang) => ({ ...KIT.en, ...(KIT[lang] ?? {}), lang });

// a language without a new text uses the English one
export const withEnglish = (all, lang) => ({ ...all.en, ...(all[lang] ?? {}) });

// The folding of the cards: one store key for each workshop, the state of every card in it. Returns foldable(card, head, key, shutAtFirst).
export function folds(storageKey) {
  const saved = (() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) ?? "{}") ?? {};
    } catch {
      return {};
    }
  })();
  return (card, head, key, shutAtFirst = false) => {
    const arrow = el("i", "rk-chev");
    arrow.textContent = "⌄";
    head.append(arrow);
    head.classList.add("rk-foldhead");
    head.tabIndex = 0;
    head.setAttribute("role", "button");
    const shutNow = key in saved ? !!saved[key] : shutAtFirst;
    card.classList.toggle("shut", shutNow);
    head.setAttribute("aria-expanded", String(!shutNow));
    const toggle = () => {
      const shut = card.classList.toggle("shut");
      head.setAttribute("aria-expanded", String(!shut));
      saved[key] = shut;
      try {
        localStorage.setItem(storageKey, JSON.stringify(saved));
      } catch {
        // storage blocked: it just is not kept
      }
    };
    head.addEventListener("click", (ev) => {
      if (ev.target.closest("button:not(.rk-foldhead)")) return; // the buttons in a head keep their own work
      toggle();
    });
    head.addEventListener("keydown", (ev) => {
      if (ev.target !== head || (ev.key !== "Enter" && ev.key !== " ")) return;
      ev.preventDefault();
      toggle();
    });
  };
}

// the head of the workshop: a picture, the name and a short line
export function headBar(icon, title, sub) {
  const head = el("div", "rk-head");
  const text = el("div");
  text.append(el("strong", "", title), el("span", "", sub));
  const pic = el("span", "rk-head-icon");
  pic.innerHTML = icon; // (fixed markup)
  head.append(pic, text);
  return head;
}

// a card with a head that folds: { card, head }
export function card(title, foldable, key, extra = "", shutAtFirst = false) {
  const c = el("section", `rk-card${extra ? ` ${extra}` : ""}`);
  const head = el("div", "rk-card-head");
  head.append(el("h4", "", title));
  c.append(head);
  foldable(c, head, key, shutAtFirst);
  return { card: c, head };
}

// The quick guide: a goal line and numbered steps (the open one is lit); steps = [[head, text], ...]. onStep(n) tells the workshop which part to light.
export function guideCard({ kit, goal, parts = null, steps, foldable, shutAtFirst = false, onStep = () => {} }) {
  const c = el("section", "rk-card rk-guide area-quick");
  const head = el("div", "rk-card-head");
  head.append(el("h4", "", kit.guideTitle));
  const row = el("div", "rk-steps");
  const text = el("p", "rk-guide-text");
  c.append(head, ...(goal ? [el("p", "rk-goal-line", goal)] : []), ...(parts ? [parts] : []), row, text);
  foldable(c, head, "guide", shutAtFirst);
  let step = 1;
  const draw = () => {
    row.replaceChildren(
      ...steps.slice(0, 3).map((s, i) => {
        const n = i + 1;
        const b = button(`rk-step${n === step ? " on" : ""}${n < step ? " past" : ""}`, n < step ? "✓" : String(n), () => set(n));
        b.setAttribute("aria-label", s[0]);
        return b;
      })
    );
    const [h, t] = steps[Math.min(step, steps.length) - 1];
    text.replaceChildren(el("strong", "", `${h}. `), t);
    onStep(step);
  };
  const set = (n) => {
    step = n;
    draw();
  };
  return { card: c, draw, set, to: (n) => step < n && set(n), get step() { return step; } };
}

// the head of the fold with the saved designs, with how many there are
export function nameSaved(details, kit, n) {
  details.querySelector("summary").textContent = `💾 ${kit.myDesigns} (${n})`;
}

// The four parts of a workshop page have their own colour (style.css, area-*): the step guide, the quick guide, the missions, and this last one,
// where the visitor builds and tests. It gets a title of its own over its cards.
export function buildArea(kit, ...cards) {
  for (const c of cards) c.classList.add("area-build");
  return [el("h3", "rk-area-title", kit.buildTitle), ...cards];
}

// A slider with its value, a small picture of the amount, its smallest and largest value and a line that says what it does.
// box.show(drawing, n) puts the drawing there n times (fixed markup from picts.js).
export function pictSlider(out, input, min, max, hint) {
  const pict = el("div", "rk-pict");
  const range = el("div", "rk-range");
  range.append(el("span", "", min), el("span", "", max));
  const box = el("div", "rk-slide");
  box.append(out, pict, input, range, el("p", "rk-slide-hint", hint));
  box.show = (drawing, n = 1) => {
    pict.innerHTML = drawing.repeat(Math.max(0, Math.min(30, Math.round(n))));
  };
  return box;
}

// One sentence that says whether the design does the mission: green when it does, orange when one thing is missing, red when more are.
// line.say(marks, button) takes the lines the mission card ticks off, [ok, text], and the name of the button to press next.
const READY = {
  en: { go: "This is enough for this mission. Press “%s”!", not: "Not ready yet: %s", more: "and %s more" },
  de: { go: "Das reicht für diese Mission. Drücke „%s“!", not: "Noch nicht bereit: %s", more: "und %s weitere" },
  ja: { go: "このミッションに必要なものはそろいました。「%s」を押してください。", not: "まだ準備できていません: %s", more: "ほか%s件" },
  bg: { go: "Това стига за мисията. Натисни „%s“!", not: "Все още не е готово: %s", more: "и още %s" },
};
export function readyLine(lang) {
  const t = READY[lang] ?? READY.en;
  const line = el("p", "rk-ready");
  line.setAttribute("role", "status");
  line.say = (marks, buttonName) => {
    const missing = marks.filter(([ok]) => !ok).map(([, text]) => text);
    line.className = `rk-ready ${missing.length === 0 ? "go" : missing.length === 1 ? "almost" : "stop"}`;
    const rest = missing.length > 2 ? ` ${t.more.replace("%s", missing.length - 2)}` : "";
    line.textContent = missing.length === 0 ? t.go.replace("%s", buttonName) : t.not.replace("%s", missing.slice(0, 2).join(" · ") + rest);
  };
  return line;
}

// The chapters of a workshop: four tabs on top of the panel, one area at a time. groups holds the parts of each chapter; every chapter
// but the last ends with a button to the next one. Returns the row of tabs and show(n).
const CHAPTERS = {
  en: { names: ["Understand", "Mission", "Build", "Test"], next: "Next: %s" },
  de: { names: ["Verstehen", "Mission", "Bauen", "Testen"], next: "Weiter: %s" },
  ja: { names: ["理解", "ミッション", "組み立て", "テスト"], next: "次へ: %s" },
  bg: { names: ["Разбери", "Мисия", "Строй", "Тествай"], next: "Напред: %s" },
};
// What a first visit may open: 0 = only "Understand" is bright, 1 = also "Mission" (the tour is through), 2 = all four (a mission is chosen).
// The tabs are only dimmed, never locked. The level is kept for every workshop; somebody who has built something starts at 2.
const levelKey = (key) => `ws-level-${key}`;
const readLevel = (key) => {
  try {
    return Math.min(2, Math.max(0, +localStorage.getItem(levelKey(key)) || 0));
  } catch {
    return 0;
  }
};
// where a workshop starts: a visitor who has built something before is past the first chapter; so is one who comes from a mission of the programme
// (the mission is chosen then: before, the line "what next" still asked to pick one and two chapters stayed dimmed)
export function startLevel(store) {
  const asked = !!wanted || Date.now() - taken < 60000; // (the Moon base workshop is built before it takes the wish, the others after)
  taken = 0;
  return asked || store.get().last || Object.keys(store.get().done ?? {}).length ? 2 : 0;
}
export function chapters(lang, panel, groups, key = "ws", start = 0) {
  const t = CHAPTERS[lang] ?? CHAPTERS.en;
  const bar = el("div", "ch-tabs");
  bar.setAttribute("role", "tablist");
  const tabs = t.names.map((name, i) => {
    const b = button(`ch-tab ch-${i + 1}`, "", () => show(i));
    b.setAttribute("role", "tab");
    b.append(el("span", "ch-nr", String(i + 1)), el("span", "", name));
    return b;
  });
  bar.append(...tabs);
  // (no "Next: …" button at the end of a chapter any more: the tabs and the line "what next" lead on, and every pixel counts)
  let level = Math.max(readLevel(key), start);
  gate.chosen = level >= 2;
  gate.show = (n) => show(n);
  const dim = () => tabs.forEach((b, i) => b.classList.toggle("soon", i > (level >= 2 ? 3 : level >= 1 ? 1 : 0)));
  const unlock = (n) => {
    if (n >= 2) choose();
    if (n <= level) return;
    level = n;
    try {
      localStorage.setItem(levelKey(key), String(level));
    } catch {}
    dim();
    tabs[level >= 2 ? 2 : 1].classList.add("nudge");
    setTimeout(() => tabs.forEach((b) => b.classList.remove("nudge")), 2400);
  };
  panel.addEventListener("click", (ev) => {
    if (ev.target.closest?.(".rk-tile")) unlock(2); // a mission is chosen: building and testing open up
  });
  dim();
  let now = 0;
  const show = (n) => {
    const moved = n !== now;
    now = n;
    tabs.forEach((b, i) => b.setAttribute("aria-selected", String(i === n)));
    groups.forEach((group, i) => group.forEach((node) => node.classList.toggle("ch-off", i !== n)));
    if (moved) panel.scrollTop = 0;
  };
  show(0);
  return { bar, show, unlock };
}

// the stars of a mission as text: the ones earned, and the empty ones when it is done
export const starsText = (got, done) => "★".repeat(got) + "☆".repeat(done ? 3 - got : 0);

// The missions as pictures with a name and stars, the open one with its text, and a checklist. art(id) is fixed markup, names(id) the short name.
export function missionCard({ kit, ids, art, shortName, fullName, goalText, store, foldable, select, columns = ids.length }) {
  const c = el("section", "rk-card area-mission");
  const head = el("div", "rk-card-head");
  const count = el("span", "rk-count");
  head.append(el("h4", "", kit.chooseMission), count);
  const tiles = el("div", "rk-tiles");
  tiles.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
  const mission = el("div", "rk-mission");
  const checklist = el("ul", "rk-check");
  c.append(head, tiles, mission, checklist);
  foldable(c, head, "missions");
  const draw = (current) => {
    count.textContent = kit.missionOf(ids.indexOf(current) + 1, ids.length);
    tiles.replaceChildren(
      ...ids.map((id) => {
        const done = store.get().done?.[id];
        const b = button(`rk-tile${id === current ? " on" : ""}${done ? " done" : ""}`, "", () => select(id));
        const pic = el("span", "rk-tile-pic");
        pic.innerHTML = art(id) ?? ""; // (fixed markup)
        const got = store.get().stars?.[id] ?? (done ? 1 : 0);
        b.append(pic, el("span", "rk-tile-name", shortName(id)), el("span", "rk-tile-stars", starsText(got, done)));
        b.setAttribute("aria-label", `${fullName(id)}${done ? ` (${kit.done})` : ""}`);
        b.setAttribute("aria-pressed", String(id === current));
        return b;
      })
    );
    const text = el("div", "rk-mission-text");
    text.append(el("strong", "", fullName(current)), el("span", "", goalText(current)));
    const icon = el("span", "rk-mission-icon");
    icon.innerHTML = art(current) ?? ""; // (fixed markup)
    mission.replaceChildren(icon, text);
  };
  // items: [[ok, text, fix], ...]; a missing one with fix() can be pressed and leads to where it is set
  const tick = (items) =>
    checklist.replaceChildren(
      ...items.map(([ok, text, fix, goal]) => {
        const li = el("li", ok ? "ok" : "no");
        const label = withGoal(text, goal);
        li.append(el("i", "", ok ? "✓" : "✕"), !ok && fix ? fixButton(label, fix) : label);
        return li;
      })
    );
  return { card: c, draw, tick };
}

// the card after a test: big stars, a title, a line of numbers and what each star asks for; rows = [[ok, text], ...]. Hidden until shown.
// From a missing line to where it is set: show the building chapter, open the card and light the place up.
export function leadTo(at, showBuild) {
  showBuild?.();
  const box = at.closest(".rk-card");
  if (box?.classList.contains("shut")) box.querySelector(".rk-foldhead")?.click();
  at.classList.add("rk-look");
  setTimeout(() => at.classList.remove("rk-look"), 4000);
  requestAnimationFrame(() => at.scrollIntoView({ behavior: "smooth", block: "center" }));
}

// The Moon programme opens a workshop with its mission chosen, and the Moon base looks at what the other workshops saved (sims.js sets both).
let wanted = null;
export const wantMission = (id) => (wanted = id);
export const peekMission = () => wanted;
let taken = 0; // when a workshop took the mission that the programme asked for
export function takeMission() {
  const id = wanted;
  wanted = null;
  if (id) taken = Date.now();
  return id;
}
let saves = () => ({});
export const setSaves = (read) => (saves = read);
export const otherSaves = () => saves() ?? {};

// In the rocket, satellite and rover workshops a mission counts only when the design that does it is saved.
const SAVED = {
  en: { row: "Design saved", unsaved: "Almost: save your design first (“Save”), then try again." },
  de: { row: "Entwurf gespeichert", unsaved: "Fast geschafft: Speichere zuerst deinen Entwurf („Speichern“) und versuch es dann noch einmal." },
  ja: { row: "設計を保存した", unsaved: "あと少し：まず設計を保存してから、もう一度試そう。" },
  bg: { row: "Проектът е запазен", unsaved: "Почти: първо запази проекта си („Запази“) и опитай пак." },
};
export const savedText = (lang) => SAVED[lang] ?? SAVED.en;
// is exactly this design among the saved ones?
export function isSaved(store, design, clean) {
  const now = JSON.stringify(clean(design));
  return (store.get().projects ?? []).some((p) => JSON.stringify(clean(p.design)) === now);
}

// ---- a saved design can be chosen: from then on every change goes into it, so no new one has to be made
const ACTIVE = {
  en: { on: "✓ selected", off: "Release", note: (n) => `“${n}” is selected: every change is saved to it automatically.` },
  de: { on: "✓ ausgewählt", off: "Lösen", note: (n) => `„${n}“ ist ausgewählt: jede Änderung wird dort automatisch gespeichert.` },
  ja: { on: "✓ 選択中", off: "解除", note: (n) => `「${n}」を選択中です。変更はすべて自動で保存されます。` },
  bg: { on: "✓ избран", off: "Откажи", note: (n) => `„${n}“ е избран: всяка промяна се записва в него автоматично.` },
};
export function activeSave(store, clean, lang) {
  const T = ACTIVE[lang] ?? ACTIVE.en;
  let id = null;
  const mine = () => (store.get().projects ?? []).find((p) => p.id === id);
  return {
    get id() {
      return id;
    },
    pick(v) {
      id = v;
    },
    // a design that was built for a mission comes back: the saved one that is the same is chosen (none, when it was deleted)
    match(design) {
      const now = JSON.stringify(clean(design));
      id = (store.get().projects ?? []).find((p) => JSON.stringify(clean(p.design)) === now)?.id ?? null;
    },
    // the design has changed: the chosen one follows it; true when something was written
    follow(design) {
      const p = mine();
      if (!p) {
        id = null;
        return false;
      }
      if (JSON.stringify(clean(p.design)) === JSON.stringify(clean(design))) return false;
      store.set((s) => {
        const q = (s.projects ?? []).find((x) => x.id === id);
        if (q) {
          q.design = structuredClone(design);
          q.t = Date.now();
        }
      });
      return true;
    },
    // the row of a saved design in the list: the chosen one is marked and can be released
    mark(row, p, redraw) {
      if (p.id !== id) return;
      row.classList.add("on");
      row.append(el("b", "rk-on", T.on), button("uni-link", T.off, () => {
        id = null;
        redraw();
      }));
    },
    note() {
      const p = mine();
      return p ? el("p", "hint rk-on-note", T.note(p.name)) : null;
    },
  };
}

// ---- "what next": a line that stays on top of the panel and always names the one thing to do now
const NEXT = {
  en: { pick: "Pick a mission", now: "Next", left: (n) => `${n} open`, ready: "Ready", press: "Go to the test", nextM: "Mission done", todo: "What to do now", fix: "Go there" },
  de: { pick: "Wähle eine Mission", now: "Als Nächstes", left: (n) => `${n} offen`, ready: "Bereit", press: "Zum Test", nextM: "Mission geschafft", todo: "So geht es weiter", fix: "Dorthin" },
  ja: { pick: "ミッションを選ぶ", now: "次にやること", left: (n) => `残り${n}`, ready: "準備完了", press: "テストへ", nextM: "ミッション達成", todo: "次にすること", fix: "そこへ" },
  bg: { pick: "Избери мисия", now: "Следва", left: (n) => `${n} остава`, ready: "Готово", press: "Към теста", nextM: "Мисията е изпълнена", todo: "Какво да направиш", fix: "Натам" },
};
export const nextText = (lang) => NEXT[lang] ?? NEXT.en;
// What a row asks for, as text: "500–600 km", "≥ 420 W", "≤ 1,200 kg". c.goal comes from the checks of the model; nothing when it has none.
export function goalText(c, nf) {
  const g = c?.goal;
  if (!g || g.min === 0) return ""; // "at least 0" says nothing
  const n = (v) => nf(v, g.digits ?? 0);
  const body = g.lo != null ? `${n(g.lo)}–${n(g.hi)}` : g.min != null ? `≥ ${n(g.min)}` : `≤ ${n(g.max)}`;
  return g.unit ? `${body} ${g.unit}` : body;
}
// the text of a row with what it asks for at the right (inside a button or beside the text)
const fixButton = (label, go) => {
  const b = button("rk-fix", "", go);
  b.append(label);
  return b;
};
export const withGoal = (text, goal) => {
  const f = document.createDocumentFragment();
  f.append(el("span", "", text));
  if (goal) f.append(el("b", "rk-goalv", goal));
  return f;
};

// items: [[ok, text, fix, goal], ...] as the mission list has them; press() takes the visitor to the test
// whether a mission has been chosen in this workshop yet (the chapters set it; the line "what next" asks first for a mission while none is)
// (the boxes are held weakly: a closed scene must not be kept alive by this list; before, every opening left its whole scene in memory)
const gate = { chosen: true, show: null, listeners: new Set() };
const notifyBoxes = () => {
  for (const ref of [...gate.listeners]) {
    const box = ref.deref();
    if (box) box.refresh();
    else gate.listeners.delete(ref);
  }
};
const choose = () => {
  if (gate.chosen) return;
  gate.chosen = true;
  notifyBoxes();
};
export function nextBar(lang) {
  const t = nextText(lang);
  const box = el("div", "rk-next");
  box.hidden = true;
  let last = null;
  box.mission = null; // () => null | "all" | { name, go }: where the mission list stands (set by the workshop)
  box.refresh = () => last && box.say(...last);
  for (const ref of [...gate.listeners]) if (!ref.deref()) gate.listeners.delete(ref);
  gate.listeners.add(new WeakRef(box));
  box.say = (items, press) => {
    last = [items, press];
    const open = items.filter(([ok]) => !ok);
    if (!gate.chosen && gate.show) open.unshift([false, t.pick, () => gate.show(1)]); // no mission chosen yet: that comes first
    const m = box.mission?.();
    if (m === "all" && gate.chosen && !fromControl) {
      box.hidden = true; // every mission is done: nothing left to point at
      return;
    }
    box.hidden = false;
    if (m && fromControl) {
      // opened from Mission Control: the way on is back there (to send what was built), not the next exercise of this workshop
      box.className = "rk-next go";
      box.replaceChildren(el("small", "", t.nextM), button("rk-next-go", BACK[lang] ?? BACK.en, backToControl));
      return;
    }
    if (m && m !== "all") {
      box.className = "rk-next go";
      box.replaceChildren(el("small", "", t.nextM), button("rk-next-go", `${m.name} →`, m.go));
      return;
    }
    box.className = `rk-next ${open.length === 0 ? "go" : open.length === 1 ? "almost" : "stop"}`;
    if (open.length === 0) {
      box.replaceChildren(el("small", "", t.ready), button("rk-next-go", `${t.press} →`, press));
      return;
    }
    const [, text, fix, goal] = open[0];
    const label = goal ? `${text}: ${goal}` : text;
    box.replaceChildren(el("small", "", `${t.now} · ${t.left(open.length)}`), fix ? button("rk-next-go", `${label} →`, fix) : el("strong", "", label));
  };
  return box;
}

// the mission that is next: the first one after this one that is not done (null while this one is open, "all" when none is left)
export function nextMission(store, ids, current, nameOf, select) {
  return () => {
    const now = current();
    if (!store.get().done?.[now]) return null;
    const i = ids.indexOf(now);
    const nxt = [...ids.slice(i + 1), ...ids.slice(0, Math.max(0, i))].find((id) => !store.get().done?.[id]);
    return nxt ? { name: nameOf(nxt), go: () => select(nxt) } : "all";
  };
}

// A mission counts only while the design that did it still exists: a deleted one takes its mission back (its stars with it).
export const builtFor = (store, design, clean) => {
  const now = JSON.stringify(clean(design));
  return (store.get().projects ?? []).find((p) => JSON.stringify(clean(p.design)) === now)?.id ?? null;
};
export function dropLost(store, clean) {
  const s0 = store.get();
  const ids = (s0.projects ?? []).map((p) => p.id);
  const lost = [];
  const link = {};
  for (const id of Object.keys(s0.built ?? {})) {
    const known = s0.builtOf?.[id];
    if (known) {
      if (!ids.includes(known)) lost.push(id);
    } else if (clean) {
      // a mission passed before the saved design was written down: find it by what it looks like (none left: lost)
      const found = builtFor(store, s0.built[id], clean);
      if (found) link[id] = found;
      else lost.push(id);
    }
  }
  if (!lost.length && !Object.keys(link).length) return false;
  store.set((s) => {
    for (const id of lost) {
      delete s.done?.[id];
      delete s.stars?.[id];
      delete s.built?.[id];
      delete s.builtOf?.[id];
    }
    for (const [id, pid] of Object.entries(link)) (s.builtOf ??= {})[id] = pid;
  });
  return lost.length > 0;
}

// Opened from a mission of mission control (sims.js says so): after a test that worked, a button leads back to the mission, to go on there
// (send what was built).
let fromControl = false;
export const setFromControl = (v) => (fromControl = !!v);
export const isFromControl = () => fromControl;
// (the button of the bar closes the workshop and opens Mission Control; the plain close ends at the map)
const backToControl = () => (document.querySelector(".island-mission") ?? document.querySelector(".island-close"))?.click();
const BACK = {
  en: "← Back to the mission",
  de: "← Zurück zur Mission",
  ja: "← ミッションに戻る",
  bg: "← Обратно към мисията",
};
export function resultCard() {
  const c = el("section", "rk-card rk-result");
  c.hidden = true;
  const show = ({ kit, stars, numbers, rows }) => {
    const list = el("ul", "rk-check");
    for (const [ok, text, fix, goal] of rows) {
      const li = el("li", ok ? "ok" : "no");
      // what is missing can be pressed: fix() takes the visitor to where it is set
      const label = withGoal(text, goal);
      li.append(el("i", "", ok ? "★" : "☆"), !ok && fix ? fixButton(label, fix) : label);
      list.append(li);
    }
    const big = el("div", "rk-bigstars");
    big.setAttribute("aria-label", kit.stars(stars));
    big.textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
    c.replaceChildren(big, el("h4", "", kit.resultTitle[stars]), el("p", "hint", numbers), list);
    // what to change first: one sentence and one button, so that nobody has to work it out from the list
    const miss = rows.find(([ok, , fix]) => !ok && fix);
    if (miss) {
      const t = nextText(kit.lang);
      const todo = el("div", "rk-todo");
      todo.append(el("strong", "", `${t.todo}: `), el("span", "", miss[3] ? `${miss[1]}: ${miss[3]}` : miss[1]), button("rk-next-go", `${t.fix} →`, miss[2]));
      c.append(todo);
    }
    if (fromControl && stars >= 1) {
      const back = button("rk-next-go rk-back", BACK[kit.lang] ?? BACK.en, backToControl);
      c.append(el("div", "rk-todo rk-backrow", ""));
      c.lastChild.append(back);
    }
    c.hidden = false;
  };
  return { card: c, show, hide: () => (c.hidden = true) };
}

// Saves the stars of a mission (the best of all tests); the merge with the account takes the better of both sides (state-merge.js, mergeSims).
export function saveStars(store, id, stars) {
  if (stars > 0)
    store.set((s) => {
      s.stars ??= {};
      s.stars[id] = Math.max(s.stars[id] ?? 0, stars);
    });
}

// the "Solve" button and the note under it: solve() returns { lines: [text], sum: text, apply, undo } or null when nothing was found
export function solver({ kit, solve, onChange }) {
  const note = el("div", "hint rk-solve-note");
  note.hidden = true;
  const btn = button("rk-solve", `✨ ${kit.solveBtn}`, () => {
    const found = solve();
    note.hidden = false;
    if (!found) return note.replaceChildren(el("p", "", kit.solveNone));
    const back = button("uni-link", kit.undoSolve, () => {
      found.undo();
      note.hidden = true;
      onChange();
    });
    const list = el("ul", "rk-why-list");
    list.append(
      ...found.lines.map(([name, text]) => {
        const li = el("li");
        li.append(el("strong", "", `${name}: `), text);
        return li;
      })
    );
    note.replaceChildren(el("p", "", found.intro), list, ...(found.sum ? [el("p", "", found.sum)] : []), back);
    found.apply();
    onChange();
  });
  btn.title = kit.solveTitle;
  btn.setAttribute("aria-label", kit.solveTitle);
  return { button: btn, note, hide: () => (note.hidden = true) };
}

// the buttons in a head: solve and save, together
export function tools(...buttons) {
  const span = el("span", "rk-tools");
  span.append(...buttons);
  return span;
}

// the 💾 button of a head
export function quickSaveButton(kit, save) {
  const b = button("rk-icon", "💾", () => {
    save();
    b.textContent = "✓";
    setTimeout(() => (b.textContent = "💾"), 1400);
  });
  b.setAttribute("aria-label", kit.quickSave);
  b.title = kit.quickSave;
  return b;
}

// a fold (a details element) for the lesser parts
export function fold(summaryText) {
  const d = el("details", "rk-fold");
  d.append(el("summary", "", summaryText));
  return d;
}
