// Simulation "Space Station": choose the height of the orbit, the crew, living and laboratory modules, solar wings, radiators, a battery,
// docking ports and a robot arm, and check the station against a mission. The orbit is the real one (as in satellite-model.js); the rest is a
// simple budget for power, heat, room, radiation, fuel and mass, after the International Space Station (ISS):
//
// - The ISS flies at about 408 km, tilted 51.6° to the equator, in 92.9 minutes (NASA). In every orbit it spends up to 36 minutes in the Earth's
//   shadow (the same formula as for a satellite) and sees 16 sunrises a day.
// - Its eight solar array wings give about 90 kW (NASA: 75 to 90 kW; ~2,250 m² of cells), so we count 11.2 kW and 1,100 kg for a wing (assumption
//   from these numbers). They turn to follow the Sun: the "alpha" joint turns all the wings round the truss, the "beta" joints turn each wing.
// - All the electric power ends as heat that must leave as radiation into space: radiators of about 12 kW and 800 kg each (assumption).
// - A person needs about 25 cubic metres of living room for a stay of months (model assumption); a living module holds 50 m³, a laboratory 40 m³,
//   the node with the cupola 30 m³. Modules weigh about 15 tonnes (Destiny 14.5 t, Columbus 12.8 t, Zvezda 20 t).
// - Radiation in low orbit: about 0.55 mSv a day at 400 km (NASA: 0.3 to 0.8 mSv a day on the ISS), more the higher the orbit as the radiation
//   belts get closer: we let it grow by a factor e per 200 km (assumption). The limit of the mission is 0.85 mSv a day.
// - The thin air at the height drags the station down; it needs a push from time to time: about 50 m/s a year at 400 km and e times more for
//   every 45 km lower (assumption), with a rocket engine of 316 s specific impulse. The fuel for one year goes into the mass, and no more than
//   8 tonnes a year can be brought up (one cargo ship).
// - All together must stay below 160 tonnes (a model assumption for the launches that are paid for; the ISS is 420 t).
// What the model leaves out is said on the page. Pure functions are exported and tested in tests/stationsim.test.mjs. Saving: sims.js.
import { periodS, speedMs, eclipseShare } from "./satellite-model.js";
export { periodS, speedMs, eclipseShare };

export const WING = { kw: 11.2, kg: 1100, m2: 280 };
export const RADIATOR = { kw: 12, kg: 800 };
export const HAB = { kg: 15000, m3: 50, kw: 2 };
export const LAB = { kg: 15000, m3: 40, kw: 10 };
export const NODE = { kg: 12000, m3: 30, kw: 2 };
export const BASE_KW = 8;
export const PERSON_KW = 1.2;
export const ARM = { kg: 1800, kw: 1.5 };
export const PORT = { kg: 500, kw: 0.2 };
export const BATTERY_WH_KG = 130;
export const ROOM_M3 = 25;
export const LIMIT_KG = 160000;
export const DOSE_LIMIT_DAY = 0.85;
export const FUEL_LIMIT_KG = 8000;
export const DEFAULT_DESIGN = { altKm: 408, crew: 4, hab: 2, lab: 1, pairs: 2, radiators: 3, batteryKwh: 60, ports: 2, arm: true, days: 180 };

export function clean(d = {}) {
  const num = (v, lo, hi, dflt) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : dflt);
  const int = (v, lo, hi, dflt) => Math.round(num(v, lo, hi, dflt));
  return {
    altKm: num(d.altKm, 300, 600, DEFAULT_DESIGN.altKm),
    crew: int(d.crew, 1, 12, DEFAULT_DESIGN.crew),
    hab: int(d.hab, 0, 6, DEFAULT_DESIGN.hab),
    lab: int(d.lab, 0, 4, DEFAULT_DESIGN.lab),
    pairs: int(d.pairs, 1, 4, DEFAULT_DESIGN.pairs),
    radiators: int(d.radiators, 0, 8, DEFAULT_DESIGN.radiators),
    batteryKwh: num(d.batteryKwh, 5, 400, DEFAULT_DESIGN.batteryKwh),
    ports: int(d.ports, 1, 6, DEFAULT_DESIGN.ports),
    arm: !!d.arm,
    days: int(d.days, 30, 730, DEFAULT_DESIGN.days),
  };
}
export const dosePerDay = (altKm) => 0.55 * Math.exp((altKm - 400) / 200);
export const reboostDvYear = (altKm) => 50 * Math.exp((400 - altKm) / 45);

export function analyse(design) {
  const d = clean(design);
  const wings = d.pairs * 2;
  const loadKw = BASE_KW + d.crew * PERSON_KW + d.hab * HAB.kw + d.lab * LAB.kw + NODE.kw + (d.arm ? ARM.kw : 0) + d.ports * PORT.kw;
  const share = eclipseShare(d.altKm);
  const period = periodS(d.altKm);
  const eclipseS = period * share;
  const genKw = wings * WING.kw;
  // in sunlight the wings feed the station and charge the battery for the shadow (it gives back 85 % of what it takes)
  const neededKw = (loadKw * (1 - share + share / 0.85)) / (1 - share);
  const batteryNeedKwh = (loadKw * eclipseS) / 3600 / 0.8;
  const heatRejectKw = d.radiators * RADIATOR.kw;
  const roomM3 = NODE.m3 + d.hab * HAB.m3 + d.lab * LAB.m3;
  const roomNeedM3 = d.crew * ROOM_M3;
  const dryKg =
    8000 + 1500 * d.pairs + NODE.kg + d.hab * HAB.kg + d.lab * LAB.kg + wings * WING.kg + d.radiators * RADIATOR.kg + (d.batteryKwh * 1000) / BATTERY_WH_KG + d.ports * PORT.kg + (d.arm ? ARM.kg : 0);
  const dv = reboostDvYear(d.altKm);
  const fuelKg = dryKg * (1 - Math.exp(-dv / (316 * 9.81)));
  const massKg = dryKg + fuelKg;
  return {
    period,
    speed: speedMs(d.altKm),
    share,
    eclipseS,
    loadKw,
    genKw,
    neededKw,
    batteryNeedKwh,
    heatRejectKw,
    roomM3,
    roomNeedM3,
    dosePerDay: dosePerDay(d.altKm),
    dose: dosePerDay(d.altKm) * d.days,
    dv,
    fuelKg,
    massKg,
    limitKg: LIMIT_KG,
    powerOk: genKw >= neededKw,
    batteryOk: d.batteryKwh >= batteryNeedKwh,
    heatOk: heatRejectKw >= loadKw,
    roomOk: roomM3 >= roomNeedM3,
    doseOk: dosePerDay(d.altKm) <= DOSE_LIMIT_DAY,
    fuelOk: fuelKg <= FUEL_LIMIT_KG,
    massOk: massKg <= LIMIT_KG,
  };
}

export const CHALLENGES = [
  { id: "first", crew: 3, days: 90, lab: 0, ports: 1, arm: false },
  { id: "iss", crew: 7, days: 180, lab: 1, ports: 2, arm: true },
  { id: "science", crew: 4, days: 180, lab: 3, ports: 1, arm: true },
  { id: "traffic", crew: 6, days: 180, lab: 0, ports: 4, arm: false },
];

export function checks(design, ch) {
  const d = clean(design);
  const a = analyse(d);
  return [
    { id: "crew", ok: d.crew >= ch.crew, goal: { min: ch.crew } },
    { id: "days", ok: d.days >= ch.days, goal: { min: ch.days, unit: "d" } },
    { id: "lab", ok: d.lab >= ch.lab, goal: { min: ch.lab } },
    { id: "ports", ok: d.ports >= ch.ports, goal: { min: ch.ports } },
    { id: "arm", ok: !ch.arm || d.arm },
    { id: "power", ok: a.powerOk, goal: { min: Math.ceil(a.neededKw * 10) / 10, unit: "kW", digits: 1 } },
    { id: "battery", ok: a.batteryOk, goal: { min: Math.ceil(a.batteryNeedKwh), unit: "kWh" } },
    { id: "heat", ok: a.heatOk, goal: { min: Math.ceil(a.loadKw * 10) / 10, unit: "kW", digits: 1 } },
    { id: "room", ok: a.roomOk, goal: { min: Math.ceil(a.roomNeedM3), unit: "m³" } },
    { id: "dose", ok: a.doseOk, goal: { max: DOSE_LIMIT_DAY, unit: "mSv/d", digits: 2 } },
    { id: "fuel", ok: a.fuelOk },
    { id: "mass", ok: a.massOk, goal: { max: Math.floor(a.limitKg), unit: "kg" } },
  ];
}
export const meets = (design, ch) => checks(design, ch).every((c) => c.ok);

// A station for a mission when somebody cannot find one: the people, the stay, the laboratories, the docking ports and the arm as the mission asks;
// the height (in steps of 10 km), the living modules, the pairs of wings and the radiators searched, the battery as small as the shadow allows
// with a margin. The lightest one that has a margin everywhere wins. null when nothing does.
export const MARGIN = { power: 1.1, heat: 1.15, battery: 1.2 }; // the wings 10 % over the need (four pairs hardly give more for the biggest mission), the radiators 15 %, the battery 20 %
const reserveOf = (d, a) => a.genKw >= a.neededKw * MARGIN.power && a.heatRejectKw >= a.loadKw * MARGIN.heat && d.batteryKwh >= a.batteryNeedKwh * MARGIN.battery;
export function solveDesign(ch) {
  let best = null;
  for (let altKm = 300; altKm <= 600; altKm += 10)
    for (let hab = 0; hab <= 6; hab++)
      for (let pairs = 1; pairs <= 4; pairs++)
        for (let radiators = 0; radiators <= 8; radiators++) {
          const base = { altKm, crew: ch.crew, hab, lab: ch.lab, pairs, radiators, batteryKwh: 5, ports: Math.max(1, ch.ports), arm: !!ch.arm, days: ch.days };
          const need = analyse(base).batteryNeedKwh * MARGIN.battery;
          if (need > 400) continue;
          const d = clean({ ...base, batteryKwh: Math.max(5, Math.ceil(need)) });
          const a = analyse(d);
          if (!meets(d, ch) || !reserveOf(d, a)) continue;
          if (!best || a.massKg < best.kg) best = { kg: a.massKg, design: d };
        }
  return best?.design ?? null;
}

// The stars for a design that does a mission: one for doing it, a second for doing it with a margin (the wings 10 % and the radiators 15 % above the
// need, the battery 20 %), a third for a light station (at most 1.25 times the mass of the one solveDesign finds).
// Returns { stars, reserve, light, limitKg, kg }; 0 stars when the mission is not done.
const lightestKg = {};
export function rating(design, ch) {
  const d = clean(design);
  const a = analyse(d);
  if (!meets(d, ch)) return { stars: 0, reserve: false, light: false, limitKg: 0, kg: a.massKg };
  if (lightestKg[ch.id] === undefined) {
    const found = solveDesign(ch);
    lightestKg[ch.id] = found ? analyse(found).massKg : Infinity;
  }
  const limitKg = lightestKg[ch.id] * 1.25;
  const reserve = reserveOf(d, a);
  const light = a.massKg <= limitKg;
  return { stars: 1 + (reserve ? 1 : 0) + (light ? 1 : 0), reserve, light, limitKg, kg: a.massKg };
}
