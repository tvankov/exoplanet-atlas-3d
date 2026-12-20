// The base reports to mission control: while the base runs (crew and a module have been delivered), game days pass, and now and then something
// goes wrong that has to be taken care of: from the crew with a price, or by a flight with parts (they are loaded in the mission preparation).
// Nothing is ever destroyed: if the crew gets too weak, the base falls back to emergency operation and the incident is closed with a mark.
// Time only passes while the app is open (the caller decides). Pure functions, tested in tests/basewatch.test.mjs. All numbers are model
// assumptions for the game, not measurements.

import { MODULE, CREW_W, REACTOR, MINE, PLANT, OXYGEN, SOLAR_W_M2, MONTH_H, SITES } from "./moonbase-model.js";

export const DAY_MS = 30000; // one day on the base lasts 30 seconds of play
export const START = { energy: 100, air: 100, health: 100 };
export const CHANCE_PER_DAY = 0.09; // about one incident every 11 days of play (every 5 or 6 minutes)
export const LOG_MAX = 8;
export const CALM_DAYS = 3; // the first days of a new base pass without a chance incident: the crew settles in, the player looks around first

// per incident: what suffers every day it stays open (dmg), what a flight must bring (needs), and the price of the crew's own repair
// (crew: needs this many people, costs health). `when` says whether it can happen to this base.
export const INCIDENTS = {
  dust: { dmg: { energy: 7 }, needs: { solar: 20 }, crew: { people: 2, health: 10 }, when: (b) => b.solar > 0 },
  leak: { dmg: { air: 9 }, needs: { modules: 1 }, crew: { people: 2, health: 12 }, when: (b) => b.modules > 0 },
  reactor: { dmg: { energy: 10 }, needs: { reactor: 1 }, crew: { people: 2, health: 15 }, when: (b) => b.reactor > 0 },
  drill: { dmg: { health: 2 }, needs: { mine: 1 }, crew: { people: 1, health: 6 }, when: (b) => b.mine > 0 },
  rover: { dmg: { health: 2 }, needs: { rover: 1 }, crew: { people: 1, health: 8 }, when: (b) => b.rover > 0 },
  experiment: { dmg: { energy: 4, air: 3 }, needs: { battery: 100 }, crew: { people: 2, health: 8 }, when: (b) => b.crew >= 2 },
  stock: { dmg: { health: 3 }, needs: { supply: 20 }, crew: null, when: () => false }, // only comes by itself, when the stock runs low
};

const clamp = (x) => Math.max(0, Math.min(100, x));
const num = (x) => (typeof x === "number" && Number.isFinite(x) ? x : 0);

// what the base is made of, from what has been delivered
export const MINE_DAYS = 0.4; // days of stock one working ice mine gives back every day
export const STOCK_MAX = 99;
export const ICE_TRIP_DAYS = 2; // days of stock one trip of the rover brings home (a sample of ice from the crater, melted and cleaned)
// the greenhouse: water the plants (it costs water, as part of the stock), after FARM_GROW_DAYS days of the base there is a harvest that
// feeds the crew for FARM_YIELD days. The state is base.farm = { watered: day of the base }.
export const FARM_GROW_DAYS = 3;
export const FARM_WATER_DAYS = 0.5;
export const FARM_YIELD_DAYS = 4;
// 0 (nothing planted or not watered) to 1 (ready to harvest)
export const farmGrowth = (state) => (state?.farm && Number.isFinite(state.farm.watered) ? Math.min(1, Math.max(0, (num(state.day) - state.farm.watered) / FARM_GROW_DAYS)) : 0);
export const farmReady = (state) => farmGrowth(state) >= 1;
// water the plants: only with a stock that can pay for it, and not while a crop is growing
export function waterFarm(state) {
  if (!state || state.farm || num(state.supplyLeft) < FARM_WATER_DAYS) return state;
  return { ...state, supplyLeft: num(state.supplyLeft) - FARM_WATER_DAYS, farm: { watered: num(state.day) } };
}
export function harvestFarm(state) {
  if (!farmReady(state)) return state;
  const { farm: _f, ...rest } = state;
  return { ...rest, supplyLeft: Math.min(STOCK_MAX, num(state.supplyLeft) + FARM_YIELD_DAYS) };
}
// the stock after a trip with the rover to the ice
export const addIce = (state) => ({ ...state, supplyLeft: Math.min(STOCK_MAX, num(state.supplyLeft) + ICE_TRIP_DAYS) });
export const basis = (have = {}) => ({
  crew: num(have.crew),
  modules: num(have.modules),
  solar: num(have.solar),
  battery: num(have.battery),
  reactor: num(have.reactor),
  mine: num(have.mine),
  rover: num(have.rover),
  supply: num(have.supply),
  plant: num(have.plant),
  oxygen: num(have.oxygen),
});

// The power of the base (the same numbers as the Moon base workshop): the panels (in sunlight, at the pole of the Moon the Sun is low), the
// reactor and the battery against what the crew, the modules and the ice mine use. Over a month the panels only work while the Sun is up, and
// the battery (and the reactor) carry the base through the dark spell. ratio: power made against needed, over the month; batteryRatio: how much
// of the dark spell the battery can carry. Both 1 or more is a base that runs without a shortage.
// dust settles on the panels day by day (static charge holds it, there is no wind): DUST_PER_DAY of the way to DUST_LOSS less power; wiping
// them clean brings it back. The saving mode of the base switches off what can wait: SAVER_FACTOR of the load.
export const DUST_PER_DAY = 0.03;
export const DUST_LOSS = 0.3;
export const SAVER_FACTOR = 0.8;
// a day of rest for the crew: health comes back faster, but not every day (REST_COOLDOWN days of the base between two rests)
export const REST_GAIN = 20;
export const REST_COOLDOWN = 2;
export const restLeft = (state) => Math.max(0, REST_COOLDOWN - (num(state?.day) - (Number.isFinite(state?.rested) ? state.rested : -999)));
export const canRest = (state) => !!state && num(state.health) < 100 && restLeft(state) <= 0;
export const restCrew = (state) => (canRest(state) ? { ...state, health: clamp(num(state.health) + REST_GAIN), rested: num(state.day) } : state);
// the reactor: boost makes REACTOR_BOOST times the power but wears it out faster; the wear takes away up to half of the power until it is serviced
export const REACTOR_BOOST = 1.3;
export const WEAR_PER_DAY = 0.01;
export const WEAR_BOOST_PER_DAY = 0.04;
export const toggleBoost = (state) => ({ ...state, boost: !state.boost });
export const serviceReactor = (state) => ({ ...state, wear: 0 });
// the radio telescope listens only in the dark of the lunar night (14.77 days of the 29.53); an observation is a point of research, one a day
export const LUNAR_DAY = 29.53;
export const isNight = (day) => num(day) % LUNAR_DAY >= LUNAR_DAY / 2;
export const nightIn = (day) => (isNight(day) ? 0 : Math.ceil(LUNAR_DAY / 2 - (num(day) % LUNAR_DAY)));
export const canObserve = (state) => !!state && isNight(state.day) && num(state.observedDay ?? -1) !== num(state.day) && num(state.energy) >= 30;
export const observe = (state) => (canObserve(state) ? { ...state, science: num(state.science) + 1, observedDay: num(state.day) } : state);
export const cleanPanels = (state) => ({ ...state, dust: 0 });
export const toggleSaver = (state) => ({ ...state, saver: !state.saver });
export function power(have, site = "pole", opts = {}) {
  const b = basis(have);
  if (!(b.crew > 0 && b.modules > 0)) return { loadW: 0, avgW: 0, ratio: 1, batteryRatio: 1, short: 0, addBatteryKwh: 0, addSolarM2: 0, addReactors: 0, spareW: 0, perM2: 0 };
  const s = SITES[site] ?? SITES.pole;
  const loadW = (b.crew * CREW_W + b.modules * MODULE.w + (b.mine > 0 && s.ice ? MINE.w * Math.min(b.mine, 5) : 0) + (b.oxygen > 0 ? OXYGEN.w : 0)) * (opts.saver ? SAVER_FACTOR : 1);
  const reactorW = REACTOR.w * Math.min(b.reactor, 5) * (opts.boost ? REACTOR_BOOST : 1) * (1 - 0.5 * Math.min(1, Math.max(0, num(opts.wear))));
  const lit = Math.max(0, MONTH_H - s.nightH) / MONTH_H;
  const dustK = 1 - DUST_LOSS * Math.min(1, Math.max(0, num(opts.dust)));
  const avgW = b.solar * SOLAR_W_M2 * s.factor * lit * dustK + reactorW;
  const nightKwh = (Math.max(0, loadW - reactorW) * s.nightH) / 1000 / 0.8;
  const ratio = loadW > 0 ? avgW / loadW : 1;
  const batteryRatio = nightKwh > 0 ? b.battery / nightKwh : 1;
  // what would close the gap: more battery, or more panels, or reactors (the user is told this next to the warning)
  const gapW = Math.max(0, loadW - avgW);
  const perM2 = SOLAR_W_M2 * s.factor * lit;
  return {
    loadW,
    avgW,
    ratio,
    batteryRatio,
    short: Math.max(0, 1 - Math.min(ratio, batteryRatio, 1)),
    addBatteryKwh: Math.max(0, Math.ceil(nightKwh - b.battery)),
    addSolarM2: gapW > 0 && perM2 > 0 ? Math.ceil(gapW / perM2) : 0,
    addReactors: gapW > 0 ? Math.ceil(gapW / REACTOR.w) : 0,
    spareW: Math.max(0, avgW - loadW), // what is left over the month: the propellant plant runs on it
    perM2,
  };
}

// The propellant plant (PLANT in moonbase-model.js): it takes the water of one ice mine and turns it into propellant for the depot
// (state.fuelKg). It runs only on power that the base does not need, and only while the stock is above PLANT_MIN_STOCK days: below that the
// crew needs the water. The crew can switch it off (state.plantOff). why says what stops it.
export const PLANT_MIN_STOCK = 10;
export function plantState(state, have, site = state?.site ?? "pole") {
  const b = basis(have);
  const pw = power(have, site, { dust: state?.dust, saver: state?.saver, boost: state?.boost, wear: state?.wear });
  const needW = Math.max(0, PLANT.w - pw.spareW);
  let why = null;
  if (b.plant <= 0) why = "none";
  else if (b.mine <= 0 || !(SITES[site] ?? SITES.pole).ice) why = "mine";
  else if (b.crew <= 0 || b.modules <= 0) why = "crew";
  else if (state?.incident?.id === "drill") why = "drill";
  else if (state?.plantOff) why = "off";
  else if (num(state?.supplyLeft) <= PLANT_MIN_STOCK) why = "stock";
  else if (needW > 0) why = "power";
  return {
    has: b.plant > 0,
    on: !why,
    why,
    kgDay: why ? 0 : PLANT.kgFuelDay,
    depotKg: num(state?.fuelKg),
    needW,
    addSolarM2: needW > 0 && pw.perM2 > 0 ? Math.ceil(needW / pw.perM2) : 0,
  };
}
export const togglePlant = (state) => ({ ...state, plantOff: !state.plantOff });

// the base runs when someone lives in a module there
// the site of a base: the landing site that was chosen in mission 3 of the Moon programme ("mare" is the plain with no ice and a night of 14 days);
// the others are at the south pole. A base on Mars is a Mars base wherever it stands (the light there is less than half of that at the Earth, and a
// day is a sol)
export const siteOf = (sims, programme) => (programme === "mars" ? (sims?.control?.survey?.mars === "jezero" ? "marsDry" : "mars") : programme === "moon" && sims?.control?.survey?.[programme] === "mare" ? "equator" : "pole");

export const running = (have) => basis(have).crew > 0 && basis(have).modules > 0;

export function fresh(have, day = 0) {
  return { ...START, day, supplyLeft: basis(have).supply, incident: null, log: [] };
}

// one day on the base. rng returns a number in [0, 1).
export function step(state, have, rng = Math.random) {
  const b = basis(have);
  const s = { ...state, log: [...(state.log ?? [])] };
  s.day = num(s.day) + 1;
  // the stock: one day of it is eaten every day. An ice mine that works (someone is there, the rig is not broken, there is ice: at the pole of
  // the Moon) makes water, and water is about two fifths of what a crew uses up in a day (assumption): so every mine gives back 0.4 of a day.
  // (the landing site of the Moon programme: the plain of Mare Tranquillitatis has no ice, so a mine there brings nothing and cannot break)
  const site = state.site ?? "pole";
  const ice = !!(SITES[site] ?? SITES.pole).ice;
  // (a propellant plant that runs takes the water of one mine: that mine gives nothing to the stock, the depot grows instead)
  const plant = plantState(state, have, site);
  if (plant.on) s.fuelKg = num(s.fuelKg) + plant.kgDay;
  const gain = b.crew > 0 && ice && s.incident?.id !== "drill" ? MINE_DAYS * Math.max(0, Math.min(b.mine, 5) - (plant.on ? 1 : 0)) : 0;
  // the oxygen plant of a Mars base makes the air of the crew from the air of Mars, while there is power for it
  const pw0 = power(have, site, { dust: s.dust, saver: s.saver, boost: s.boost, wear: s.wear });
  const air = b.crew > 0 && b.oxygen > 0 && pw0.short <= 0 ? OXYGEN.days : 0;
  s.supplyLeft = Math.min(STOCK_MAX, Math.max(0, num(s.supplyLeft) + gain + air - 1));
  if (s.supplyLeft <= 0) s.health = clamp(num(s.health) - 3); // nothing left to eat
  if (s.incident) {
    for (const [k, v] of Object.entries(INCIDENTS[s.incident.id].dmg)) s[k] = clamp(num(s[k]) - v);
  } else if (s.supplyLeft > 0 && s.supplyLeft <= 5 && b.crew > 0 && gain + air < 1) {
    s.incident = { id: "stock", since: s.day };
  } else if (s.day > CALM_DAYS && rng() < CHANCE_PER_DAY) {
    const ids = Object.keys(INCIDENTS).filter((id) => INCIDENTS[id].when(ice ? b : { ...b, mine: 0 }));
    if (ids.length) s.incident = { id: ids[Math.floor(rng() * ids.length) % ids.length], since: s.day };
  }
  // the energy and the air come back slowly when nothing is wrong; with too little power (panels, reactor, battery) the energy falls instead,
  // and when it is gone the air plant stops
  const pw = power(have, site, { dust: s.dust, saver: s.saver, boost: s.boost, wear: s.wear });
  s.dust = Math.min(1, num(s.dust) + DUST_PER_DAY);
  if (b.reactor > 0) s.wear = Math.min(1, num(s.wear) + (s.boost ? WEAR_BOOST_PER_DAY : WEAR_PER_DAY));
  if (!s.incident) {
    s.health = clamp(num(s.health) + 3);
    s.energy = clamp(num(s.energy) + (pw.short > 0 ? -Math.ceil(pw.short * 3) : 3));
    s.air = clamp(num(s.air) + (s.energy <= 0 ? -3 : 3));
  } else if (s.energy <= 0) s.air = clamp(num(s.air) - 3);
  // too weak: emergency operation, the crew is brought back to a safe level, the incident is closed with a mark
  if (s.health <= 0 || s.air <= 0) {
    s.log.unshift({ day: s.day, id: s.incident?.id ?? "emergency", how: "emergency" });
    s.incident = null;
    s.health = 40;
    s.air = Math.max(40, s.air);
    s.energy = Math.max(40, s.energy);
  }
  s.log = s.log.slice(0, LOG_MAX);
  return s;
}

// the days that passed while the app was open: a day at a time, at most `max` in one go
export function advance(state, have, ms, rng = Math.random, max = 5) {
  const rest = num(state.rest) + Math.max(0, ms);
  let days = Math.min(max, Math.floor(rest / DAY_MS));
  let s = { ...state, rest: days >= max ? 0 : rest % DAY_MS };
  const before = s.incident?.id ?? null;
  for (; days > 0; days--) s = step(s, have, rng);
  return { state: s, opened: !before && s.incident ? s.incident.id : null };
}

// can the crew repair it themselves, and what does a flight have to bring
export function crewCan(state, have) {
  const c = state.incident ? INCIDENTS[state.incident.id].crew : null;
  return !!c && basis(have).crew >= c.people;
}
export function repairByCrew(state, have) {
  if (!state.incident || !crewCan(state, have)) return state;
  const c = INCIDENTS[state.incident.id].crew;
  return { ...state, health: clamp(num(state.health) - c.health), incident: null, log: [{ day: state.day, id: state.incident.id, how: "crew" }, ...state.log].slice(0, LOG_MAX) };
}
// a delivery (what was loaded) closes the incident when it brings what the incident needs
export function deliverTo(state, loading = {}) {
  if (!state.incident) return state;
  const needs = INCIDENTS[state.incident.id].needs;
  if (!Object.entries(needs).every(([k, v]) => num(loading[k]) >= v)) return state;
  return { ...state, incident: null, log: [{ day: state.day, id: state.incident.id, how: "flight" }, ...state.log].slice(0, LOG_MAX) };
}
// a delivery of supplies fills up the stock (days), whatever the incident was
export const addSupply = (state, loading = {}) => ({ ...state, supplyLeft: num(state.supplyLeft) + num(loading.supply) });
