// The programmes: what is built and passed opens the next step. A rocket, a relay satellite, a rover, then the base, for the Moon and for Mars.
// Pure functions, tested in tests/moonplan.test.mjs.
import { analyse as analyseRover } from "./rover-model.js";
import { analyse as analyseRocket, MOON_MS } from "./rocketsim.js";
import { DEFAULT_DESIGN, MODULE, moduleKg, PANEL_KG_M2, BATTERY_WH_KG, REACTOR, MINE, PLANT, OXYGEN, SITES, clean, analyse } from "./moonbase-model.js";
export const CARGO_SHARE = 0.3; // of what is sent towards the Moon, this much arrives on the ground as cargo (model assumption; the rest is the lander and its propellant)

const steps = (mission) => [
  { id: "rocket", sim: "rocket", mission },
  { id: "relay", sim: "satellite", mission },
  { id: "rover", sim: "rover", mission },
  { id: "base", sim: "moonbase", mission },
];
export const PROGRAMMES = {
  moon: { steps: steps("moon"), cargo: CARGO_SHARE },
  // landing on Mars needs a heat shield, a parachute and engines, so less of what is sent arrives (model assumption)
  mars: { steps: steps("mars"), cargo: 0.25 },
};
export const STEPS = PROGRAMMES.moon.steps;

// the Moon base has several missions on the Moon and any of them counts; every other step has one mission of its own
const passed = (sims, step) => {
  const done = sims[step.sim]?.done ?? {};
  if (step.sim === "moonbase" && step.mission === "moon") return Object.keys(done).some((k) => k !== "mars");
  return !!done[step.mission];
};

// sims: the part of the log { rocket: { done, built }, ... } → [{ ...step, done, open }]
export function progress(sims = {}, programme = "moon") {
  let open = true;
  return PROGRAMMES[programme].steps.map((step) => {
    const done = passed(sims, step);
    const out = { ...step, done, open: open || done };
    // the rocket is built in the mission preparation, it does not hold back the steps that follow
    if (step.id !== "rocket") open = open && done;
    return out;
  });
}

// The missions of a programme as the player lives them: build it in its workshop, send it (load it into the rocket of Fracht & Start), and then it
// has arrived. A mission counts as done only when it stands on the Moon; the next one opens then. (rocket: not a mission of its own, see progress)
export const MOON_MISSIONS = [
  { id: "relay", sim: "satellite", item: "relay" },
  { id: "survey", kind: "survey" }, // the orbiter maps the south pole, and the landing site is chosen
  { id: "rover", sim: "rover", item: "rover" },
  { id: "base", sim: "moonbase" },
  { id: "power", item: "reactor" },
  { id: "ice", item: "mine" },
  { id: "ltv", item: "ltv" },
  { id: "farm", item: "greenhouse" },
  { id: "scope", item: "telescope" },
  { id: "fuel", item: "plant" }, // the propellant plant: water from the ice becomes propellant, the springboard to Mars
];
export const SURVEY_SITES = ["shackleton", "malapert", "mare"]; // the three places the orbiter finds
// The Mars programme, the same way: a relay round Mars, an orbiter that finds the landing site, a rover, then the base (part 1 of the programme).
// The places are real: Jezero crater (Perseverance, a river delta, no ice near the ground), Utopia Planitia (Viking 2 in 1976; radar of the
// Mars Reconnaissance Orbiter found a layer of ice under it) and Arcadia Planitia (ice a metre or less under the ground, a flat plain).
export const MARS_MISSIONS = [
  { id: "relay", sim: "satellite", item: "relay" },
  { id: "survey", kind: "survey" },
  { id: "rover", sim: "rover", item: "rover" },
  { id: "base", sim: "moonbase" },
  // part 2: surviving (a reactor for the dust storms, oxygen from the air, water from the ice), living (a pressurised rover, a greenhouse), and the
  // way home (the plant makes methane and oxygen from the carbon dioxide of the air and the water of the ice: the propellant of the Raptor)
  { id: "power", item: "reactor" },
  { id: "oxygen", item: "oxygen" },
  { id: "ice", item: "mine" },
  { id: "ltv", item: "ltv" },
  { id: "farm", item: "greenhouse" },
  { id: "fuel", item: "plant" },
];
// The way home: when the depot of the Mars base holds MARS_HOME_KG of propellant, the crew can fly home and the programme is done (model choice:
// a real Starship needs about 1,200 t for the way back; 500 kg keeps the plant, 31 kg a sol, in the game)
export const MARS_HOME_KG = 500;
export const marsDepotKg = (sims) => Math.max(0, Number(sims?.control?.base?.mars?.fuelKg) || 0);
export const MARS_SURVEY_SITES = ["jezero", "utopia", "arcadia"];
export const MARS_ICE_SITES = ["utopia", "arcadia"];
const LISTS = { moon: [MOON_MISSIONS, SURVEY_SITES], mars: [MARS_MISSIONS, MARS_SURVEY_SITES] };
// The way to Mars goes over the Moon: a flight fills its tanks at the depot of the Moon base (propellant made from the ice there, mission 11). So a
// rocket that reaches the Moon reaches Mars (the speed for the rest comes from the second tank), and every launch takes MARS_REFUEL_KG from the depot.
// (Model choice: a real flight to Mars would need hundreds of tonnes; 100 kg a launch keeps it in the game: the 1 t that opens Mars carries ten
// launches, and the plant makes 31 kg a day.)
export const MARS_REFUEL_KG = 100;
export const refuelNeedKg = (launches) => Math.max(0, Math.round(launches) || 0) * MARS_REFUEL_KG;
// (a Moon base on the plain of Apollo 11, "mare", has no ice: it makes no propellant, so its flights to Mars go without the stop at the Moon, with
// propellant from the Earth, and Mars opens when every mission of the Moon is done; before, Mars could never open there)
export const moonDry = (sims) => sims?.control?.survey?.moon === "mare";
export const canRefuel = (sims, launches) => moonDry(sims) || moonDepotKg(sims) >= refuelNeedKg(launches);
// the depot after the flights: what the launches took
export function takeFuel(control = {}, launches) {
  const b = control.survey?.moon === "mare" ? null : control.base?.moon; // (no stop at a base without ice: see moonDry)
  if (b) b.fuelKg = Math.max(0, (Number(b.fuelKg) || 0) - refuelNeedKg(launches));
  return control;
}
// The springboard: when the depot of the Moon base holds MARS_FUEL_KG of propellant (from the plant of mission 11), the Mars programme opens.
// Once it was open it stays open (control.marsOpen). 1 t is a first tank, a fraction of what a real flight to Mars would take (a model choice).
export const MARS_FUEL_KG = 1000;
export const moonDepotKg = (sims) => Math.max(0, Number(sims?.control?.base?.moon?.fuelKg) || 0);
export const marsOpen = (sims) => !!sims?.control?.marsOpen || moonDepotKg(sims) >= MARS_FUEL_KG || (moonDry(sims) && missions(sims, "moon").every((m) => m.arrived));
export function missions(sims = {}, programme = "moon") {
  const have = sims.control?.delivered?.[programme] ?? {};
  if (!LISTS[programme]) return legacyMissions(sims, programme);
  const [LIST, SITES_OF] = LISTS[programme];
  const prog = progress(sims, programme);
  const built = (id) => prog.find((s) => s.id === id)?.done ?? true; // a mission without a workshop counts as built
  const got = (s) => (s.id === "base" ? (have.crew ?? 0) > 0 && (have.modules ?? 0) > 0 : s.kind === "survey" ? SITES_OF.includes(sims.control?.survey?.[programme]) : (have[s.item] ?? 0) > 0);
  let before = true;
  // a base on the plain of Apollo 11 (the site "mare" of the orbiter) has no ice under it: there the mission of the ice mine is left out, it could
  // never be done
  // (on Mars Jezero has no ice near the ground: no mine, and so no propellant made there; the crew lives there without the way home of its own)
  const noIce = ["mare", "jezero"].includes(sims.control?.survey?.[programme]);
  return LIST.filter((s) => !(noIce && (s.id === "ice" || s.id === "fuel"))).map((s) => { // (no ice: no mine, and no propellant made from it)
    const arrived = !!got(s);
    const open = before || arrived;
    before = before && arrived;
    const b = s.sim ? built(s.id === "base" ? "base" : s.id) : true;
    const stage = arrived ? "arrived" : !open ? "locked" : b ? "send" : "build";
    return { ...s, built: b, arrived, open, stage };
  });
}
function legacyMissions(sims, programme) {
  const have = sims.control?.delivered?.[programme] ?? {};
  const got = { relay: (have.relay ?? 0) > 0, rover: (have.rover ?? 0) > 0, base: (have.crew ?? 0) > 0 && (have.modules ?? 0) > 0 };
  let before = true;
  return progress(sims, programme)
    .filter((s) => s.id !== "rocket")
    .map((s) => {
      const arrived = !!got[s.id];
      const open = before || arrived;
      before = before && arrived;
      const stage = arrived ? "arrived" : !open ? "locked" : s.done ? "send" : "build";
      return { ...s, built: s.done, arrived, open, stage };
    });
}

// how many launches of the saved rocket bring a base of massKg there; null without such a rocket
export function launches(massKg, rocket, share = CARGO_SHARE) {
  const t = Number(rocket?.payloadT);
  return t > 0 ? Math.max(1, Math.ceil(massKg / (t * 1000 * share))) : null;
}

// The cargo list of a programme (mission control): what has to go there, from the last saved base of that world, and how many launches of the saved
// rocket carry all of it. Rocket, relay and rover are steps (done or not); the rest comes from the base design with its mass.
const MARS_DEFAULT = { ...DEFAULT_DESIGN, site: "mars", days: 500, coverM: 0.5 };
export function manifest(sims = {}, programme = "moon") {
  const have = sims.control?.delivered?.[programme] ?? {};
  const steps = progress(sims, programme);
  const saved = programme === "mars" ? sims.moonbase?.lastMars : sims.moonbase?.last;
  const d = clean(saved ?? (programme === "mars" ? MARS_DEFAULT : DEFAULT_DESIGN));
  const rocket = sims.rocket?.built?.[programme] ?? null;
  const a = analyse(d);
  const items = [
    { id: "rocket", step: true, done: steps[0].done, qty: rocket ? Number(rocket.payloadT) : null, unit: "t" },
    { id: "relay", step: true, done: steps[1].done, have: have.relay ?? 0 },
    { id: "rover", step: true, done: steps[2].done, have: have.rover ?? 0 },
    { id: "crew", qty: d.crew, have: have.crew ?? 0, kg: d.crew * PERSON_KG, unit: "" },
    { id: "modules", qty: d.modules, have: have.modules ?? 0, kg: d.modules * moduleKg(d), unit: "" },
    { id: "solar", qty: d.areaM2, have: have.solar ?? 0, kg: d.areaM2 * PANEL_KG_M2, unit: "m²" },
    { id: "battery", qty: d.batteryKwh, have: have.battery ?? 0, kg: (d.batteryKwh * 1000) / BATTERY_WH_KG, unit: "kWh" },
    { id: "reactor", optional: true, on: d.reactor, have: have.reactor ?? 0, kg: d.reactor ? REACTOR.kg : 0 },
    { id: "mine", optional: true, on: d.mine, have: have.mine ?? 0, kg: d.mine ? MINE.kg : 0 },
  ];
  return { items, baseKg: a.massKg, designed: !!saved, launches: launches(a.massKg, rocket, PROGRAMMES[programme].cargo), rocketT: rocket ? Number(rocket.payloadT) : null };
}
// what a base at Titan will need; not built yet, the facts are from NASA (Dragonfly: launch July 2028, arrival 2034) and the distance of Saturn (9.5 AU: about 1 % of the sunlight)
export const TITAN_NEEDS = ["flight", "power", "cold", "air", "drone"];

// ---- loading and sending: what goes on the next flights, from the base that was designed
// the rover and the relay satellite go too: one of each (the masses are model assumptions: the Perseverance rover has 1,025 kg (NASA), a relay
// satellite of the size of the Mars orbiters about 2,000 kg)
export const ROVER_KG = 1025;
export const RELAY_KG = 2000;
export const PERSON_KG = 100; // a person with the suit and the seat (assumption)
export const CARGO_ITEMS = ["crew", "rover", "relay", "modules", "solar", "battery", "reactor", "mine", "supply", "ltv", "greenhouse", "telescope", "plant", "oxygen"];
// the items of the later missions: each is sent once (masses are model assumptions: a lunar terrain vehicle for two suited astronauts about 1.7 t,
// a greenhouse module about 2.5 t, a radio telescope with its array of antennas about 0.8 t)
export const LTV_KG = 1700;
export const GREENHOUSE_KG = 2500;
export const TELESCOPE_KG = 800;
// per item: how much the base needs, the mass of one unit, and the size of one click
// the rovers that were built and saved in the rover workshop, with their mass: the choice for the cargo
export function roverChoices(sims = {}) {
  return (sims.rover?.projects ?? []).filter((p) => p?.design && typeof p.id === "string").map((p) => ({ id: p.id, name: String(p.name ?? "Rover").slice(0, 60), kg: Math.round(analyseRover(p.design).massKg) }));
}
// extra: what an incident on the base asks for, on top of the base itself (spare parts)
export function cargoPlan(design, programme = "moon", rover = null, extra = {}, open = {}) {
  const d = clean(design ?? (programme === "mars" ? MARS_DEFAULT : DEFAULT_DESIGN));
  const a = analyse(d);
  const mineOn = d.mine && !!SITES[d.site]?.ice;
  const plan = {
    crew: { need: d.crew, kg1: PERSON_KG, step: 1 },
    rover: { need: 1, kg1: rover?.kg ?? ROVER_KG, step: 1, cap: rover ? 1 : 0 }, // only a rover that was built can go
    relay: { need: 1, kg1: RELAY_KG, step: 1 },
    modules: { need: d.modules, kg1: moduleKg(d), step: 1 },
    solar: { need: d.areaM2, kg1: PANEL_KG_M2, step: 50 },
    battery: { need: d.batteryKwh, kg1: 1000 / BATTERY_WH_KG, step: 100 },
    reactor: { need: d.reactor || open.reactor ? 1 : 0, kg1: REACTOR.kg, step: 1 }, // (the mission "power plant" asks for it whatever the design says)
    mine: { need: mineOn || (open.mine && SITES[d.site]?.ice) ? 1 : 0, kg1: MINE.kg, step: 1 },
    supply: { need: d.days, kg1: a.fromEarthKgDay, step: 10 }, // the stock of food, water and air: days of stay
    ltv: { need: 1, kg1: LTV_KG, step: 1, cap: open.ltv ? 1 : 0 }, // these three can only go when their mission is open
    greenhouse: { need: 1, kg1: GREENHOUSE_KG, step: 1, cap: open.greenhouse ? 1 : 0 },
    telescope: { need: 1, kg1: TELESCOPE_KG, step: 1, cap: open.telescope ? 1 : 0 },
    plant: { need: 1, kg1: PLANT.kg, step: 1, cap: open.plant ? 1 : 0 },
    oxygen: { need: 1, kg1: OXYGEN.kg, step: 1, cap: open.oxygen ? 1 : 0 }, // (Mars only: its mission opens it)
  };
  for (const [k, v] of Object.entries(extra)) if (plan[k]) plan[k].extra = v;
  return plan;
}
// the most that can still be loaded of an item: what the base needs, less what has been delivered
export const room = (plan, have = {}, id) => Math.max(0, Math.min(plan[id].cap ?? Infinity, plan[id].need - (have[id] ?? 0))) + (plan[id].extra ?? 0);
export function clampLoad(plan, have, loading = {}) {
  const out = {};
  for (const id of CARGO_ITEMS) out[id] = Math.max(0, Math.min(room(plan, have, id), Math.round(Number(loading[id]) || 0)));
  return out;
}
export const loadKg = (plan, loading = {}) => CARGO_ITEMS.reduce((s, id) => s + (loading[id] ?? 0) * plan[id].kg1, 0);
// what the flights look like: the cargo of one launch is a share of the payload of the saved rocket; null without a rocket
export function shipment(plan, loading, rocket, share = CARGO_SHARE) {
  const kg = loadKg(plan, loading);
  const t = Number(rocket?.payloadT);
  const perLaunchKg = t > 0 ? t * 1000 * share : 0;
  return { kg, perLaunchKg, launches: perLaunchKg > 0 && kg > 0 ? Math.ceil(kg / perLaunchKg) : 0, ok: perLaunchKg > 0 && kg > 0 };
}
// after the flights: the delivered amounts grow by what was loaded
export function delivered(have = {}, loading = {}) {
  const out = { ...have };
  for (const id of CARGO_ITEMS) out[id] = (have[id] ?? 0) + (loading[id] ?? 0);
  return out;
}

// ---- the rockets that exist: every saved design of the rocket workshop (and the ones that passed a mission), with their payload and whether they
// have the speed for the way to the Moon or to Mars. The choice for the flights is one of these.
export function rocketChoices(sims = {}, programme = "moon") {
  const need = MOON_MS; // (to Mars too: the flight fills its tanks at the Moon, see MARS_REFUEL_KG)
  const out = [];
  const seen = new Set();
  const add = (id, name, design) => {
    if (!design || !Array.isArray(design.stages) || !(design.payloadT > 0)) return;
    const key = JSON.stringify(design);
    if (seen.has(key)) return;
    seen.add(key);
    let r = null;
    try {
      r = analyseRocket(design, { gravityLoss: false });
    } catch {
      return;
    }
    out.push({ id, name: String(name ?? "Rocket").slice(0, 60), payloadT: design.payloadT, reach: r.lifts && r.dv >= need, dvMs: Math.round(r.dv), design });
  };
  for (const p of sims.rocket?.projects ?? []) if (p && typeof p.id === "string") add(p.id, p.name, p.design);
  for (const [m, d] of Object.entries(sims.rocket?.built ?? {})) {
    const own = (sims.control?.custom ?? []).find((x) => x.id === m);
    add(`built:${m}`, own ? `${own.payloadT} t · ${own.programme}` : m.charAt(0).toUpperCase() + m.slice(1), d);
  }
  return out;
}
// the rocket for the flights: the one that was picked, else the biggest of those that can fly the way, else the biggest
export function pickRocket(choices, pickedId) {
  return choices.find((c) => c.id === pickedId) ?? [...choices].sort((a, b) => Number(b.reach) - Number(a.reach) || b.payloadT - a.payloadT)[0] ?? null;
}

// ---- the own missions of mission control: a rocket that has to be built for the load that was chosen. They can be deleted (the standard missions
// cannot). A deleted one is remembered (removed) so that another device does not bring it back.
export const MISSION_MAX = 12;
// the mission for a rocket of payloadT for this load: an open one of the programme is changed, else a new one is made
export function upsertRocketMission(c = {}, programme, payloadT, cargoKg, launches, doneIds = {}, now = Date.now()) {
  const list = [...(c.custom ?? [])];
  const open = list.find((m) => m.kind === "rocket" && m.programme === programme && !doneIds[m.id]);
  const data = { payloadT: Math.max(1, Math.ceil(payloadT)), cargoKg: Math.round(cargoKg), launches };
  if (open) {
    Object.assign(open, data);
    return { custom: list, mission: open };
  }
  const mission = { id: `custom-${now.toString(36)}-${list.length}`, kind: "rocket", programme, t: now, ...data };
  return { custom: [mission, ...list].slice(0, MISSION_MAX), mission };
}
export function removeMission(c = {}, id) {
  return { custom: (c.custom ?? []).filter((m) => m.id !== id), removed: [...new Set([...(c.removed ?? []), id])].slice(-50) };
}

// ---- the depot: what has been built (saved in the workshops) and what stands on the Moon and on Mars (delivered). Only a view of what is saved.
export function inventory(sims = {}) {
  const rockets = new Map();
  for (const world of ["moon", "mars"]) {
    for (const r of rocketChoices(sims, world)) {
      const old = rockets.get(r.id) ?? { id: r.id, name: r.name, payloadT: r.payloadT, moon: false, mars: false };
      old[world] = r.reach;
      rockets.set(r.id, old);
    }
  }
  const base = (d) => {
    if (!d || typeof d !== "object") return null;
    const c = clean(d);
    return { modules: c.modules, areaM2: c.areaM2, batteryKwh: c.batteryKwh, crew: c.crew, reactor: !!c.reactor, mine: !!c.mine };
  };
  const have = (w) => {
    const h = sims.control?.delivered?.[w];
    return h && Object.values(h).some((v) => v > 0) ? h : null;
  };
  return {
    rockets: [...rockets.values()],
    rovers: roverChoices(sims),
    satellites: (sims.satellite?.projects ?? []).filter((p) => p && typeof p.id === "string").map((p) => ({ id: p.id, name: String(p.name ?? "Satellite").slice(0, 60) })),
    bases: { moon: base(sims.moonbase?.last), mars: base(sims.moonbase?.lastMars) },
    delivered: { moon: have("moon"), mars: have("mars") },
    reports: { moon: sims.control?.base?.moon ?? null, mars: sims.control?.base?.mars ?? null },
  };
}
