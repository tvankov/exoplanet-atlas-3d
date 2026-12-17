// The base reports to mission control: while the base runs (crew and a module have been delivered), game days pass, and now and then something
// goes wrong that has to be taken care of: from the crew with a price, or by a flight with parts (they are loaded in the mission preparation).
// Nothing is ever destroyed: if the crew gets too weak, the base falls back to emergency operation and the incident is closed with a mark.
// Time only passes while the app is open (the caller decides). Pure functions, tested in tests/basewatch.test.mjs. All numbers are model
// assumptions for the game, not measurements.

export const DAY_MS = 30000; // one day on the base lasts 30 seconds of play
export const START = { energy: 100, air: 100, health: 100 };
export const CHANCE_PER_DAY = 0.09; // about one incident every 11 days of play (every 5 or 6 minutes)
export const LOG_MAX = 8;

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
export const basis = (have = {}) => ({
  crew: num(have.crew),
  modules: num(have.modules),
  solar: num(have.solar),
  battery: num(have.battery),
  reactor: num(have.reactor),
  mine: num(have.mine),
  rover: num(have.rover),
  supply: num(have.supply),
});

// the base runs when someone lives in a module there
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
  const gain = b.crew > 0 && s.incident?.id !== "drill" ? MINE_DAYS * Math.min(b.mine, 5) : 0;
  s.supplyLeft = Math.min(STOCK_MAX, Math.max(0, num(s.supplyLeft) + gain - 1));
  if (s.supplyLeft <= 0) s.health = clamp(num(s.health) - 3); // nothing left to eat
  if (s.incident) {
    for (const [k, v] of Object.entries(INCIDENTS[s.incident.id].dmg)) s[k] = clamp(num(s[k]) - v);
  } else if (s.supplyLeft > 0 && s.supplyLeft <= 5 && b.crew > 0 && gain < 1) {
    s.incident = { id: "stock", since: s.day };
  } else if (rng() < CHANCE_PER_DAY) {
    const ids = Object.keys(INCIDENTS).filter((id) => INCIDENTS[id].when(b));
    if (ids.length) s.incident = { id: ids[Math.floor(rng() * ids.length) % ids.length], since: s.day };
  }
  // the energy and the air come back slowly when nothing is wrong
  if (!s.incident) for (const k of ["energy", "air", "health"]) s[k] = clamp(num(s[k]) + 3);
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
