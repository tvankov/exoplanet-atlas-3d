// Simulation "Moon Base": the controls of the base (site, crew, habitat modules, dust cover, solar panels, battery, reactor, ice mine, length of the
// stay), what they mean, the check against a mission, and saving. There is no picture of its own: the base is built in 3D on the Moon
// (moonbase3d.js), which calls this widget and hears of every change through hooks. The numbers and their sources are in moonbase-model.js.
import { el, button, part } from "./alphaplay.js";
import { numText, toLog, fromLog } from "./sim3d.js";
import { DEFAULT_DESIGN, CHALLENGES, clean, analyse, checks, doseMsv } from "./moonbase-model.js";
export * from "./moonbase-model.js";

const TEXT = {
  en: {
    title: "Moon Base",
    challenges: "Missions",
    ch: {
      camp: ["First camp", "Two people stay 14 days at the south pole."],
      base: ["Half a year", "Four people stay 180 days at the south pole. Use the ice there."],
      night: ["The long night", "Four people stay 60 days on the equator, where the night lasts 14 days."],
      safe: ["A year, safely", "Six people stay a year at the south pole, with a dose under 100 mSv."],
    },
    site: "Where",
    pole: "South pole, crater rim",
    equator: "Equator",
    crew: "People",
    modules: "Habitat modules",
    cover: "Moon dust over the habitat",
    area: "Solar panels",
    battery: "Battery",
    reactor: "Small nuclear reactor (10 kW)",
    mine: "Ice mine",
    days: "Stay",
    reads: "What it means",
    load: "The base needs, all the time",
    solar: "The panels give in sunlight",
    night: "Dark spell to cross",
    nightNeed: "Battery needed for it",
    room: "Living room",
    roomNeed: "needed (25 m³ per person)",
    water: "Water and air",
    waterMine: "The ice mine delivers",
    waterNeed: "needed per day (drinking, washing, oxygen)",
    dose: "Radiation for the whole stay",
    doseNote: "without cover it would be",
    mass: "Mass to land",
    limit: "A big lander puts up to",
    check: "Check the mission",
    verdictOk: "Mission accomplished: the people live and work on the Moon.",
    verdictNo: "Not yet: see the lines that are marked.",
    rows: {
      site: "The right place",
      crew: "Enough people",
      days: "Long enough stay",
      power: "Power in sunlight is enough",
      night: "The battery carries the base through the dark",
      room: "Enough living room",
      dose: "Radiation under the limit of the mission",
      mass: "All of it fits on the lander",
    },
    saveTitle: "Save",
    saveName: "Name of the base",
    save: "Save",
    load: "Load",
    del: "Delete",
    none: "Nothing saved yet.",
    saved: "Bases and finished missions are kept in this browser, and with your account if you have one.",
    why: "How it is worked out",
    whyText: [
      "The Moon turns once in 29.5 days against the Sun. On the equator that makes about 14.8 days of light and then 14.8 days (354 hours) of night at about −170 °C. At the rim of some craters near the south pole the Sun stays low on the horizon and shines for most of the year, and in the craters that never see the Sun there is water ice.",
      "There is no air and no magnetic field to hold off cosmic radiation. On the surface a person takes about 1.37 mSv a day (Chang'e-4), twice as much as on the space station. A layer of moon dust over the habitat takes much of it away: here every 1.5 m of dust cuts it by a factor of 2.7.",
      "A person needs about 0.84 kg of oxygen a day and several kilograms of water. Water can be split into oxygen and hydrogen: 9 kg of water give 8 kg of oxygen. That is why the ice at the pole is worth so much: every kilogram that does not have to come from the Earth saves a rocket's load.",
    ],
    left: "Left out: the dust that sticks to everything, the heat of the day and the cold of the night in the machines, meteorites, moonquakes, the repairs, the life support's own losses and the way there. The numbers of panels, battery, reactor, mine, modules and lander are model assumptions.",
    sources: "Sources: NASA (Moon fact sheet; SORCE, 1,361 W/m²; LCROSS and LRO for the ice and the light at the pole; Baseline Values and Assumptions Document for oxygen and water; Kilopower and Fission Surface Power), Chang'e-4 (Zhang et al. 2020, radiation on the surface). Mass and power of the parts are model assumptions.",
  },
  de: {
    title: "Mondbasis",
    challenges: "Missionen",
    ch: {
      camp: ["Das erste Lager", "Zwei Menschen bleiben 14 Tage am Südpol."],
      base: ["Ein halbes Jahr", "Vier Menschen bleiben 180 Tage am Südpol. Nutze das Eis dort."],
      night: ["Die lange Nacht", "Vier Menschen bleiben 60 Tage am Äquator, wo die Nacht 14 Tage dauert."],
      safe: ["Ein Jahr, sicher", "Sechs Menschen bleiben ein Jahr am Südpol, mit einer Dosis unter 100 mSv."],
    },
    site: "Wo",
    pole: "Südpol, Kraterrand",
    equator: "Äquator",
    crew: "Menschen",
    modules: "Wohnmodule",
    cover: "Mondstaub über dem Wohnbereich",
    area: "Solarzellen",
    battery: "Batterie",
    reactor: "Kleiner Kernreaktor (10 kW)",
    mine: "Eismine",
    days: "Aufenthalt",
    reads: "Was das bedeutet",
    load: "Die Basis braucht ständig",
    solar: "Die Solarzellen geben im Sonnenlicht",
    night: "Dunkle Zeit, die zu überbrücken ist",
    nightNeed: "Batterie dafür nötig",
    room: "Wohnraum",
    roomNeed: "nötig (25 m³ pro Person)",
    water: "Wasser und Luft",
    waterMine: "Die Eismine liefert",
    waterNeed: "nötig pro Tag (Trinken, Waschen, Sauerstoff)",
    dose: "Strahlung für den ganzen Aufenthalt",
    doseNote: "ohne Abdeckung wären es",
    mass: "Masse, die landen muss",
    limit: "Ein großer Lander setzt bis zu",
    check: "Mission prüfen",
    verdictOk: "Mission geschafft: Die Menschen leben und arbeiten auf dem Mond.",
    verdictNo: "Noch nicht: Sieh dir die markierten Zeilen an.",
    rows: {
      site: "Der richtige Ort",
      crew: "Genug Menschen",
      days: "Aufenthalt lang genug",
      power: "Strom im Sonnenlicht reicht",
      night: "Die Batterie trägt die Basis durch die Dunkelheit",
      room: "Genug Wohnraum",
      dose: "Strahlung unter dem Limit der Mission",
      mass: "Alles passt auf den Lander",
    },
    saveTitle: "Speichern",
    saveName: "Name der Basis",
    save: "Speichern",
    load: "Laden",
    del: "Löschen",
    none: "Noch nichts gespeichert.",
    saved: "Basen und geschaffte Missionen bleiben in diesem Browser gespeichert, und mit deinem Konto, wenn du eines hast.",
    why: "So wird gerechnet",
    whyText: [
      "Der Mond dreht sich in 29,5 Tagen einmal gegen die Sonne. Am Äquator sind das etwa 14,8 Tage Licht und dann 14,8 Tage (354 Stunden) Nacht bei etwa −170 °C. Am Rand mancher Krater nahe dem Südpol steht die Sonne tief am Horizont und scheint die meiste Zeit des Jahres, und in den Kratern, die nie Sonne sehen, liegt Wassereis.",
      "Es gibt keine Luft und kein Magnetfeld, die die kosmische Strahlung abhalten. An der Oberfläche bekommt ein Mensch etwa 1,37 mSv am Tag (Chang'e-4), doppelt so viel wie auf der Raumstation. Eine Schicht Mondstaub über dem Wohnbereich nimmt viel davon weg: Hier senkt jeder Meter und ein halber Staub sie auf etwa ein Drittel.",
      "Ein Mensch braucht am Tag etwa 0,84 kg Sauerstoff und mehrere Kilogramm Wasser. Wasser lässt sich in Sauerstoff und Wasserstoff spalten: 9 kg Wasser geben 8 kg Sauerstoff. Darum ist das Eis am Pol so wertvoll: Jedes Kilogramm, das nicht von der Erde kommen muss, spart Raketenladung.",
    ],
    left: "Nicht enthalten: der Staub, der an allem klebt, die Hitze des Tages und die Kälte der Nacht in den Maschinen, Meteoriten, Mondbeben, die Reparaturen, die Verluste der Lebenserhaltung und der Weg dorthin. Die Zahlen für Solarzellen, Batterie, Reaktor, Mine, Module und Lander sind Modellannahmen.",
    sources: "Quellen: NASA (Mond-Datenblatt; SORCE, 1.361 W/m²; LCROSS und LRO für Eis und Licht am Pol; Baseline Values and Assumptions Document für Sauerstoff und Wasser; Kilopower und Fission Surface Power), Chang'e-4 (Zhang u. a. 2020, Strahlung an der Oberfläche). Masse und Leistung der Teile sind Modellannahmen.",
  },
};
export const textOf = (lang) => TEXT[lang] ?? TEXT.en;

const MAX_PROJECTS = 20;
const slider = (min, max, step, value, text) => {
  const s = el("input");
  s.type = "range";
  s.min = String(min);
  s.max = String(max);
  s.step = String(step);
  s.value = String(value);
  s.className = "sun-slider";
  s.setAttribute("aria-label", text);
  return s;
};

// store: { get() -> { last, projects, done }, set(mutate) }
// hooks (the base on the Moon, moonbase3d.js): change(design, analysis) after every change, check(ok, text) after the mission check
export function moonbaseWidget(lang, store, hooks = {}) {
  const tx = textOf(lang);
  const nf = (v, d = 0) => numText(lang, v, d);
  let design = clean(store.get().last ?? DEFAULT_DESIGN);
  let challenge = CHALLENGES.find((c) => !store.get().done?.[c.id]) ?? CHALLENGES[0];
  const root = el("div", "sun-play rocket-sim sat-sim");

  const chPart = part(tx.challenges);
  const chRow = el("div", "rocket-challenges");
  const goal = el("p", "hint");
  const checkList = el("ul", "sat-checks");
  const verdictOut = el("p", "rocket-verdict");
  const drawChallenges = () => {
    chRow.replaceChildren(
      ...CHALLENGES.map((c) =>
        button(`sun-layer${c === challenge ? " on" : ""}`, `${store.get().done?.[c.id] ? "✓ " : ""}${tx.ch[c.id][0]}`, () => {
          challenge = c;
          verdictOut.textContent = "";
          drawChallenges();
        })
      )
    );
    goal.textContent = tx.ch[challenge.id][1];
  };
  chPart.append(chRow, goal);

  const buildPart = part(tx.title);
  const siteRow = el("div", "rocket-challenges");
  const drawSite = () =>
    siteRow.replaceChildren(
      ...["pole", "equator"].map((k) =>
        button(`sun-layer${design.site === k ? " on" : ""}`, tx[k], () => {
          design.site = k;
          drawSite();
          changed();
        })
      )
    );
  const crewIn = slider(1, 12, 1, design.crew, tx.crew);
  const modIn = slider(1, 8, 1, design.modules, tx.modules);
  const coverIn = slider(0, 40, 1, Math.round(design.coverM * 10), tx.cover);
  const areaIn = slider(0, 1000, 1, toLog(design.areaM2, 10, 1200), tx.area);
  const batIn = slider(0, 100, 1, Math.round(design.batteryKwh / 50), tx.battery);
  const daysIn = slider(0, 1000, 1, toLog(design.days, 7, 730), tx.days);
  const outs = Object.fromEntries(["crew", "modules", "cover", "area", "battery", "days"].map((k) => [k, el("p", "hint")]));
  const box = (key) => {
    const label = el("label", "sat-box");
    const c = el("input");
    c.type = "checkbox";
    c.checked = !!design[key];
    c.addEventListener("change", () => {
      design[key] = c.checked;
      changed();
    });
    label.append(c, " ", tx[key]);
    return label;
  };
  const toggles = el("div", "sat-inst");
  toggles.append(box("reactor"), box("mine"));
  const readsOut = el("div", "rocket-numbers");
  const shape = () => {
    design.crew = +crewIn.value;
    design.modules = +modIn.value;
    design.coverM = +coverIn.value / 10;
    design.areaM2 = Math.round(fromLog(+areaIn.value, 10, 1200));
    design.batteryKwh = +batIn.value * 50;
    design.days = Math.round(fromLog(+daysIn.value, 7, 730));
  };
  const readout = () => {
    const r = analyse(design);
    outs.crew.textContent = `${tx.crew}: ${design.crew}`;
    outs.modules.textContent = `${tx.modules}: ${design.modules}`;
    outs.cover.textContent = `${tx.cover}: ${nf(design.coverM, 1)} m`;
    outs.area.textContent = `${tx.area}: ${nf(design.areaM2)} m²`;
    outs.battery.textContent = `${tx.battery}: ${nf(design.batteryKwh)} kWh`;
    outs.days.textContent = `${tx.days}: ${nf(design.days)} d`;
    const kw = (w) => `${nf(w / 1000, 1)} kW`;
    readsOut.replaceChildren(
      el("p", r.dayOk ? "" : "rocket-warn", `${tx.solar}: ${kw(r.supplyDayW)} · ${tx.load}: ${kw(r.loadW)}`),
      el("p", r.nightOk ? "" : "rocket-warn", `${tx.night}: ${nf(r.nightH)} h · ${tx.nightNeed}: ${nf(r.batteryNeedKwh)} kWh · ${tx.battery}: ${nf(design.batteryKwh)} kWh`),
      el("p", r.roomOk ? "" : "rocket-warn", `${tx.room}: ${nf(r.roomM3)} m³ · ${nf(r.roomNeedM3)} m³ ${tx.roomNeed}`),
      el("p", "", `${tx.water}: ${tx.waterMine} ${nf(r.mineKgDay)} kg · ${nf(r.waterNeedKgDay, 1)} kg ${tx.waterNeed}`),
      el("p", r.dose <= challenge.doseMsv ? "" : "rocket-warn", `${tx.dose}: ${nf(r.dose)} mSv · ${tx.doseNote} ${nf(doseMsv(design.days, 0))} mSv`),
      el("p", r.massOk ? "" : "rocket-warn", `${tx.mass}: ${nf(r.massKg)} kg · ${tx.limit} ${nf(r.limitKg)} kg`)
    );
    hooks.change?.(structuredClone(design), r, challenge);
  };
  const changed = () => {
    shape();
    readout();
  };
  for (const i of [crewIn, modIn, coverIn, areaIn, batIn, daysIn]) i.addEventListener("input", changed);

  const checkBtn = button("uni-primary", tx.check, () => {
    const list = checks(design, challenge);
    checkList.replaceChildren(...list.map((c) => el("li", c.ok ? "sat-ok" : "sat-no", `${c.ok ? "✓" : "✗"} ${tx.rows[c.id]}`)));
    const ok = list.every((c) => c.ok);
    verdictOut.textContent = ok ? tx.verdictOk : tx.verdictNo;
    hooks.check?.(ok, verdictOut.textContent);
    store.set((s) => (s.last = structuredClone(design)));
    if (ok)
      store.set((s) => {
        s.done ??= {};
        s.done[challenge.id] ??= Date.now();
      });
    drawChallenges();
  });
  const why = el("details", "rocket-why");
  why.append(el("summary", "", tx.why), ...tx.whyText.map((l) => el("p", "", l)));
  buildPart.append(el("h4", "", tx.site), siteRow, crewIn, outs.crew, modIn, outs.modules, coverIn, outs.cover, areaIn, outs.area, batIn, outs.battery, toggles, daysIn, outs.days, el("h4", "", tx.reads), readsOut, checkBtn, verdictOut, checkList, why, el("p", "hint", tx.left));

  // saving
  const savePart = part(tx.saveTitle);
  const list = el("div", "rocket-list");
  const name = el("input");
  name.type = "text";
  name.maxLength = 40;
  name.placeholder = tx.saveName;
  name.setAttribute("aria-label", tx.saveName);
  const syncControls = () => {
    crewIn.value = String(design.crew);
    modIn.value = String(design.modules);
    coverIn.value = String(Math.round(design.coverM * 10));
    areaIn.value = String(toLog(design.areaM2, 10, 1200));
    batIn.value = String(Math.round(design.batteryKwh / 50));
    daysIn.value = String(toLog(design.days, 7, 730));
    const boxes = toggles.querySelectorAll("input");
    ["reactor", "mine"].forEach((k, i) => (boxes[i].checked = design[k]));
    drawSite();
  };
  const drawList = () => {
    const projects = store.get().projects ?? [];
    list.replaceChildren(
      ...(projects.length
        ? projects.map((p) => {
            const row = el("div", "rocket-row");
            row.append(
              el("span", "", `${p.name} · ${clean(p.design).crew} · ${nf(clean(p.design).days)} d`),
              button("uni-link", tx.load, () => {
                design = clean(p.design);
                syncControls();
                readout();
              }),
              button("uni-link", tx.del, () => {
                store.set((s) => (s.projects = (s.projects ?? []).filter((x) => x.id !== p.id)));
                drawList();
              })
            );
            return row;
          })
        : [el("p", "hint", tx.none)])
    );
  };
  const saveRow = el("div", "uni-actions");
  saveRow.append(
    name,
    button("uni-primary", tx.save, () => {
      const label = name.value.trim().slice(0, 40) || `${tx.title} ${(store.get().projects?.length ?? 0) + 1}`;
      store.set((s) => {
        s.projects = [{ id: `m${Date.now().toString(36)}`, name: label, t: Date.now(), design: structuredClone(design) }, ...(s.projects ?? [])].slice(0, MAX_PROJECTS);
      });
      name.value = "";
      drawList();
    })
  );
  savePart.append(saveRow, list, el("p", "hint", tx.saved));

  drawSite();
  drawChallenges();
  readout();
  drawList();
  root.append(chPart, buildPart, savePart, el("p", "hint", tx.sources));
  return {
    root,
    get design() {
      return structuredClone(design);
    },
    get challenge() {
      return challenge;
    },
  };
}
