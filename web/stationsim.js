// Simulation "Space Station": the controls (height of the orbit, crew, living and laboratory modules, solar wings, radiators, battery, docking ports,
// robot arm, length of the stay), what they mean, the check against a mission, and saving. The picture is the station over the Earth in 3D
// (station3d.js), which calls this widget and hears of every change through hooks. The numbers and their sources are in station-model.js.
import { el, button, part } from "./alphaplay.js";
import { numText, toLog, fromLog } from "./sim3d.js";
import { DEFAULT_DESIGN, CHALLENGES, clean, analyse, checks } from "./station-model.js";
export * from "./station-model.js";

const TEXT = {
  en: {
    title: "Space Station",
    challenges: "Missions",
    ch: {
      first: ["The first outpost", "Three people stay 90 days. One docking port is enough."],
      iss: ["Like the ISS", "Seven people for half a year, with a laboratory, two docking ports and a robot arm."],
      science: ["Science station", "Four people and three laboratories, with the robot arm."],
      traffic: ["Space port", "Six people and four docking ports for the ships that come and go."],
    },
    orbit: "The orbit",
    alt: "Height above the ground",
    crew: "People",
    hab: "Living modules",
    lab: "Laboratories",
    pairs: "Solar wings (pairs)",
    radiators: "Radiators",
    battery: "Battery",
    ports: "Docking ports",
    arm: "Robot arm",
    days: "Stay",
    reads: "What it means",
    period: "One orbit takes",
    speed: "Speed",
    eclipse: "Longest time in the Earth's shadow per orbit",
    power: "The wings give",
    needPower: "needed (the station and the battery for the shadow)",
    load: "The station needs",
    batteryNeed: "Battery needed for the shadow",
    heat: "Radiators take away",
    heatNeed: "of heat (all the power ends as heat)",
    room: "Living room",
    roomNeed: "needed (25 m³ per person)",
    dose: "Radiation",
    doseNote: "limit",
    fuel: "Fuel to keep the height, one year",
    fuelNote: "most that can be brought",
    mass: "Mass",
    limit: "the budget allows up to",
    check: "Check the mission",
    verdictOk: "Mission accomplished: the people live and work in space.",
    verdictNo: "Not yet: see the lines that are marked.",
    rows: {
      crew: "Enough people",
      days: "Long enough stay",
      lab: "Enough laboratories",
      ports: "Enough docking ports",
      arm: "Robot arm on board",
      power: "The wings make enough power",
      battery: "The battery carries the station through the shadow",
      heat: "The radiators take away all the heat",
      room: "Enough living room",
      dose: "Radiation under the limit",
      fuel: "The fuel to hold the height can be brought",
      mass: "All of it is within the budget",
    },
    saveTitle: "Save",
    saveName: "Name of the station",
    save: "Save",
    load: "Load",
    del: "Delete",
    none: "Nothing saved yet.",
    saved: "Stations and finished missions are kept in this browser, and with your account if you have one.",
    why: "How it is worked out",
    whyText: [
      "The International Space Station flies about 408 km up and goes round the Earth in 93 minutes, 16 times a day. In every orbit it spends up to 36 minutes in the shadow of the Earth, so the batteries must carry it through, and the solar wings must make enough power for the station and for charging.",
      "Every watt of power ends as heat, and in space heat can only leave as radiation: the radiators. The ISS has eight solar wings that make about 90 kW together, and its radiators are white so that they do not take up the Sun's heat.",
      "The higher the orbit, the less the thin air slows the station down, and the less fuel it needs to hold its height. But the radiation belts get closer, and a crew takes more of the radiation. So most stations fly between about 350 and 460 km.",
    ],
    left: "Left out: the way up and the launches, the cargo, the air and water systems, the wear, space debris and the pointing of the station. Wings, radiators, modules, fuel and the budget are model assumptions.",
    sources: "Sources: NASA (ISS facts: orbit, power, radiation, modules), NASA SORCE (1,361 W/m²). Numbers of the parts are model assumptions, after the ISS.",
  },
  de: {
    title: "Raumstation",
    challenges: "Missionen",
    ch: {
      first: ["Der erste Außenposten", "Drei Menschen bleiben 90 Tage. Ein Andockstutzen genügt."],
      iss: ["Wie die ISS", "Sieben Menschen für ein halbes Jahr, mit einem Labor, zwei Andockstutzen und einem Roboterarm."],
      science: ["Forschungsstation", "Vier Menschen und drei Labore, mit dem Roboterarm."],
      traffic: ["Raumhafen", "Sechs Menschen und vier Andockstutzen für die Schiffe, die kommen und gehen."],
    },
    orbit: "Die Bahn",
    alt: "Höhe über dem Boden",
    crew: "Menschen",
    hab: "Wohnmodule",
    lab: "Labore",
    pairs: "Solarflügel (Paare)",
    radiators: "Radiatoren",
    battery: "Batterie",
    ports: "Andockstutzen",
    arm: "Roboterarm",
    days: "Aufenthalt",
    reads: "Was das bedeutet",
    period: "Ein Umlauf dauert",
    speed: "Geschwindigkeit",
    eclipse: "Längste Zeit im Erdschatten pro Umlauf",
    power: "Die Flügel geben",
    needPower: "nötig (die Station und die Batterie für den Schatten)",
    load: "Die Station braucht",
    batteryNeed: "Batterie nötig für den Schatten",
    heat: "Die Radiatoren führen ab",
    heatNeed: "Wärme (aller Strom wird zu Wärme)",
    room: "Wohnraum",
    roomNeed: "nötig (25 m³ pro Person)",
    dose: "Strahlung",
    doseNote: "Grenze",
    fuel: "Treibstoff, um die Höhe zu halten, ein Jahr",
    fuelNote: "höchstens hinaufzubringen",
    mass: "Masse",
    limit: "das Budget erlaubt bis zu",
    check: "Mission prüfen",
    verdictOk: "Mission geschafft: Die Menschen leben und arbeiten im Weltraum.",
    verdictNo: "Noch nicht: Sieh dir die markierten Zeilen an.",
    rows: {
      crew: "Genug Menschen",
      days: "Aufenthalt lang genug",
      lab: "Genug Labore",
      ports: "Genug Andockstutzen",
      arm: "Roboterarm an Bord",
      power: "Die Flügel machen genug Strom",
      battery: "Die Batterie trägt die Station durch den Schatten",
      heat: "Die Radiatoren führen alle Wärme ab",
      room: "Genug Wohnraum",
      dose: "Strahlung unter der Grenze",
      fuel: "Der Treibstoff, um die Höhe zu halten, lässt sich hinaufbringen",
      mass: "Alles liegt im Budget",
    },
    saveTitle: "Speichern",
    saveName: "Name der Station",
    save: "Speichern",
    load: "Laden",
    del: "Löschen",
    none: "Noch nichts gespeichert.",
    saved: "Stationen und geschaffte Missionen bleiben in diesem Browser gespeichert, und mit deinem Konto, wenn du eines hast.",
    why: "So wird gerechnet",
    whyText: [
      "Die Internationale Raumstation fliegt etwa 408 km hoch und umrundet die Erde in 93 Minuten, 16-mal am Tag. In jedem Umlauf ist sie bis zu 36 Minuten im Schatten der Erde, die Batterien müssen sie also hindurchtragen, und die Solarflügel müssen genug Strom für die Station und zum Laden machen.",
      "Jedes Watt Strom endet als Wärme, und im Weltraum kann Wärme nur als Strahlung abgegeben werden: über die Radiatoren. Die ISS hat acht Solarflügel, die zusammen etwa 90 kW machen, und ihre Radiatoren sind weiß, damit sie die Wärme der Sonne nicht aufnehmen.",
      "Je höher die Bahn, desto weniger bremst die dünne Luft die Station und desto weniger Treibstoff braucht sie, um ihre Höhe zu halten. Aber die Strahlungsgürtel kommen näher, und die Besatzung bekommt mehr Strahlung ab. Darum fliegen die meisten Stationen zwischen etwa 350 und 460 km.",
    ],
    left: "Nicht enthalten: der Weg nach oben und die Starts, die Fracht, die Luft- und Wassersysteme, der Verschleiß, Weltraumschrott und die Ausrichtung der Station. Flügel, Radiatoren, Module, Treibstoff und das Budget sind Modellannahmen.",
    sources: "Quellen: NASA (ISS-Daten: Bahn, Strom, Strahlung, Module), NASA SORCE (1.361 W/m²). Die Zahlen der Teile sind Modellannahmen nach der ISS.",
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
// hooks (the station over the Earth, station3d.js): change(design, analysis, challenge) after every change, check(ok, text) after the mission check
export function stationWidget(lang, store, hooks = {}) {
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
  const altIn = slider(0, 1000, 1, toLog(design.altKm, 300, 600), tx.alt);
  const crewIn = slider(1, 12, 1, design.crew, tx.crew);
  const habIn = slider(0, 6, 1, design.hab, tx.hab);
  const labIn = slider(0, 4, 1, design.lab, tx.lab);
  const pairsIn = slider(1, 4, 1, design.pairs, tx.pairs);
  const radIn = slider(0, 8, 1, design.radiators, tx.radiators);
  const batIn = slider(0, 1000, 1, toLog(design.batteryKwh, 5, 400), tx.battery);
  const portIn = slider(1, 6, 1, design.ports, tx.ports);
  const daysIn = slider(0, 1000, 1, toLog(design.days, 30, 730), tx.days);
  const keys = ["alt", "crew", "hab", "lab", "pairs", "radiators", "battery", "ports", "days"];
  const outs = Object.fromEntries(keys.map((k) => [k, el("p", "hint")]));
  const armLabel = el("label", "sat-box");
  const armBox = el("input");
  armBox.type = "checkbox";
  armBox.checked = design.arm;
  armBox.addEventListener("change", () => {
    design.arm = armBox.checked;
    changed();
  });
  armLabel.append(armBox, " ", tx.arm);
  const readsOut = el("div", "rocket-numbers");
  const shape = () => {
    design.altKm = Math.round(fromLog(+altIn.value, 300, 600) / 5) * 5;
    design.crew = +crewIn.value;
    design.hab = +habIn.value;
    design.lab = +labIn.value;
    design.pairs = +pairsIn.value;
    design.radiators = +radIn.value;
    design.batteryKwh = Math.round(fromLog(+batIn.value, 5, 400));
    design.ports = +portIn.value;
    design.days = Math.round(fromLog(+daysIn.value, 30, 730));
  };
  const readout = () => {
    const r = analyse(design);
    outs.alt.textContent = `${tx.alt}: ${nf(design.altKm)} km`;
    outs.crew.textContent = `${tx.crew}: ${design.crew}`;
    outs.hab.textContent = `${tx.hab}: ${design.hab}`;
    outs.lab.textContent = `${tx.lab}: ${design.lab}`;
    outs.pairs.textContent = `${tx.pairs}: ${design.pairs} (${design.pairs * 2})`;
    outs.radiators.textContent = `${tx.radiators}: ${design.radiators}`;
    outs.battery.textContent = `${tx.battery}: ${nf(design.batteryKwh)} kWh`;
    outs.ports.textContent = `${tx.ports}: ${design.ports}`;
    outs.days.textContent = `${tx.days}: ${nf(design.days)} d`;
    const hrs = r.period / 60;
    readsOut.replaceChildren(
      el("p", "", `${tx.period}: ${nf(hrs, 1)} min · ${tx.speed}: ${nf(r.speed / 1000, 2)} km/s`),
      el("p", "", `${tx.eclipse}: ${nf(r.eclipseS / 60)} min (${nf(r.share * 100)} %)`),
      el("p", r.powerOk ? "" : "rocket-warn", `${tx.power} ${nf(r.genKw, 1)} kW · ${nf(r.neededKw, 1)} kW ${tx.needPower} (${tx.load} ${nf(r.loadKw, 1)} kW)`),
      el("p", r.batteryOk ? "" : "rocket-warn", `${tx.battery}: ${nf(design.batteryKwh)} kWh · ${nf(r.batteryNeedKwh, 1)} kWh ${tx.batteryNeed.toLowerCase()}`),
      el("p", r.heatOk ? "" : "rocket-warn", `${tx.heat} ${nf(r.heatRejectKw)} kW · ${nf(r.loadKw, 1)} kW ${tx.heatNeed}`),
      el("p", r.roomOk ? "" : "rocket-warn", `${tx.room}: ${nf(r.roomM3)} m³ · ${nf(r.roomNeedM3)} m³ ${tx.roomNeed}`),
      el("p", r.doseOk ? "" : "rocket-warn", `${tx.dose}: ${nf(r.dosePerDay, 2)} mSv/d · ${tx.doseNote} 0,85 mSv/d`),
      el("p", r.fuelOk ? "" : "rocket-warn", `${tx.fuel}: ${nf(r.fuelKg)} kg · ${tx.fuelNote} ${nf(8000)} kg`),
      el("p", r.massOk ? "" : "rocket-warn", `${tx.mass}: ${nf(r.massKg / 1000)} t · ${tx.limit} ${nf(r.limitKg / 1000)} t`)
    );
    hooks.change?.(structuredClone(design), r, challenge);
  };
  const changed = () => {
    shape();
    readout();
  };
  for (const i of [altIn, crewIn, habIn, labIn, pairsIn, radIn, batIn, portIn, daysIn]) i.addEventListener("input", changed);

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
  buildPart.append(
    altIn, outs.alt, crewIn, outs.crew, habIn, outs.hab, labIn, outs.lab, pairsIn, outs.pairs, radIn, outs.radiators, batIn, outs.battery, portIn, outs.ports, armLabel, daysIn, outs.days,
    el("h4", "", tx.reads), readsOut, checkBtn, verdictOut, checkList, why, el("p", "hint", tx.left)
  );

  const savePart = part(tx.saveTitle);
  const list = el("div", "rocket-list");
  const name = el("input");
  name.type = "text";
  name.maxLength = 40;
  name.placeholder = tx.saveName;
  name.setAttribute("aria-label", tx.saveName);
  const syncControls = () => {
    altIn.value = String(toLog(design.altKm, 300, 600));
    crewIn.value = String(design.crew);
    habIn.value = String(design.hab);
    labIn.value = String(design.lab);
    pairsIn.value = String(design.pairs);
    radIn.value = String(design.radiators);
    batIn.value = String(toLog(design.batteryKwh, 5, 400));
    portIn.value = String(design.ports);
    daysIn.value = String(toLog(design.days, 30, 730));
    armBox.checked = design.arm;
  };
  const drawList = () => {
    const projects = store.get().projects ?? [];
    list.replaceChildren(
      ...(projects.length
        ? projects.map((p) => {
            const row = el("div", "rocket-row");
            row.append(
              el("span", "", `${p.name} · ${clean(p.design).crew} · ${nf(clean(p.design).altKm)} km`),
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
        s.projects = [{ id: `r${Date.now().toString(36)}`, name: label, t: Date.now(), design: structuredClone(design) }, ...(s.projects ?? [])].slice(0, MAX_PROJECTS);
      });
      name.value = "";
      drawList();
    })
  );
  savePart.append(saveRow, list, el("p", "hint", tx.saved));

  drawChallenges();
  readout();
  drawList();
  root.append(chPart, buildPart, savePart, el("p", "hint", tx.sources));
  return { root };
}
