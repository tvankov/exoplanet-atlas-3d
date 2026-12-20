// Simulation "Moon Base": choose a site, the crew, habitat modules, a cover of moon dust, solar panels, a battery or a reactor and an ice mine,
// and check the base against a mission. A simple budget for power, air, water, radiation, room and mass, with the real facts of the Moon:
//
// - The Moon turns once in 29.53 days against the Sun (the synodic month, NASA Moon fact sheet): a place on the equator has about 14.8 days of
//   sunlight and then about 14.8 days of night, 354 hours, at about −170 °C. Near the south pole the Sun stays low on the horizon, and on some
//   crater rims it shines for most of the year (NASA LRO measurements: more than 80 % of the time); we count a longest dark spell of 100 hours
//   there (assumption). Water ice lies in craters near the
//   pole that never see the Sun (NASA LCROSS 2009, LRO).
// - The Sun gives 1,361 W per square metre also here (NASA SORCE). Solar cells turn about 22 % into power; after the losses of the wiring, the
//   angle to the Sun and the dust we count 250 W per square metre (a model assumption). At the pole rim the Sun is low, so we count a quarter less.
// - Radiation: the Moon has no air and no magnetic field. The Chang'e-4 lander measured 1.37 mSv a day on the surface (Zhang et al., Science
//   Advances 2020), about twice the dose on the space station. Moon dust above the habitat takes part of it away: we count that every 1.5 m of
//   dust cuts it by a factor e (a model assumption, in line with the shielding studies that put a few metres of dust as safe).
// - A person needs about 0.84 kg of oxygen a day and drinks and prepares food with about 3.5 kg of water (NASA Baseline Values and Assumptions
//   Document). Washing and more need extra water; we count 3 kg more, if there is no water recycling (assumption).
// - Water is made into oxygen: 2 H₂O → 2 H₂ + O₂, so 9 kg of water give 8 kg of oxygen, and 6 kWh of power per kg of oxygen (an assumption).
// - Room: a crew needs about 25 cubic metres of living room per person for stays of months (a model assumption after NASA's habitability studies).
// - Mass: a module has 4,000 kg and holds 40 cubic metres (assumption). Panels 3 kg per square metre, a battery 130 Wh per kilogram, a small
//   fission reactor 10 kW for 3,500 kg (the target of NASA's Kilopower and Fission Surface Power work), an ice mine 800 kg and 3 kW. Stock of
//   air, water and food has to come from the Earth in the first part of a mission. A big lander puts about 40,000 kg on the Moon (assumption).
// - Mars: a sol lasts 24.66 hours, about half of it dark. The Sun is about 1.5 times as far as from the Earth, and dust in the air takes more of
//   the light away: we count a quarter less than half of the Moon's panel power, 62 W per square metre by day (a model assumption). The Curiosity
//   rover measured about 0.67 mSv a day on the surface (Hassler et al., Science 2014). Big dust storms are left out.
// What the model leaves out is said on the page. Pure functions are exported and tested in tests/moonbasesim.test.mjs. Saving: sims.js.

export const SOLAR_W_M2 = 250;
export const NIGHT_H = 354;
export const MONTH_H = 708.7; // 29.53 days
export const SHIELD_E_M = 1.5;
export const SURFACE_MSV_DAY = 1.37;
export const O2_KG_DAY = 0.84;
export const H2O_KG_DAY = 6.5;
export const FOOD_KG_DAY = 0.62;
export const ROOM_M3 = 25;
export const LANDER_KG = 40000;
export const MARS_MSV_DAY = 0.67;
export const SOL_H = 24.66;
export const MODULE = { kg: 4000, m3: 40, w: 1500 };
// an inflatable module (unlocked with stars): the same room at the mass per m³ of BEAM, 1,413 kg for 16 m³ (NASA, see unlocks.js): about 3.5 t
export const INFLATABLE = { kg: Math.round((MODULE.m3 * 1413) / 16) };
export const moduleKg = (d) => (d?.inflatable ? INFLATABLE.kg : MODULE.kg);
export const CREW_W = 1200; // power for each person: lights, computers, kitchen, heat, pumps (assumption)
export const PANEL_KG_M2 = 3;
export const BATTERY_WH_KG = 130;
export const REACTOR = { kg: 3500, w: 10000 };
export const MINE = { kg: 800, w: 3000, kgWaterDay: 40 }; // makes water from ice, a day's work in a day of power
// The propellant plant (ISRU): it splits the water of one ice mine into hydrogen and oxygen and cools both until they are liquid, the propellant
// of the RL10 and the RS-25. Water is 11.2 % hydrogen by mass (2.016 of 18.015). Splitting it takes about 53 kWh per kg of hydrogen (commercial
// electrolysis, 2022) and liquefying 10 to 13 kWh per kg, 12 here (Wikipedia: Electrolysis of water, Liquid hydrogen; the oxygen, which is
// much easier to cool, is left out). For 40 kg of water a day that is about 12 kW. The engines burn about 6 kg of oxygen for 1 kg of hydrogen
// (RS-25 6.03 : 1, RL10B-2 5.88 : 1, Wikipedia): a kg of water gives 0.78 kg of propellant, the oxygen left over goes to the air of the crew.
// The mass of the plant (electrolyser, cooler, tanks) is a model assumption.
export const H2_SHARE = 2.016 / 18.015;
export const OX_PER_FUEL = 6;
export const PLANT_KWH_PER_KG_H2 = 53 + 12;
export const PLANT = {
  kg: 2000,
  w: Math.round((MINE.kgWaterDay * H2_SHARE * PLANT_KWH_PER_KG_H2 * 1000) / 24 / 100) * 100,
  kgFuelDay: Math.round(MINE.kgWaterDay * H2_SHARE * (1 + OX_PER_FUEL)),
};
export const KWH_PER_KG_O2 = 6;
export const SITES = {
  pole: { ice: true, nightH: 100, factor: 0.75 }, // the rim of a crater at the south pole: low Sun, mostly light, the longest dark spell a few days (assumption: 100 hours)
  equator: { ice: false, nightH: NIGHT_H, factor: 1 },
  mars: { body: "mars", ice: true, nightH: SOL_H / 2, periodH: SOL_H, factor: 0.25, msvDay: MARS_MSV_DAY }, // a place with ice just under the ground
};
// a place on Mars without ice near the ground (Jezero crater): the same light and day, but an ice mine finds nothing there
SITES.marsDry = { ...SITES.mars, ice: false };
// The oxygen plant of a Mars base, after MOXIE (on Perseverance, 2021 to 2023): it splits the carbon dioxide of the Mars air into oxygen and carbon
// monoxide. MOXIE made about 10 g of oxygen an hour with some 300 W; a crew of four breathes about 3.4 kg a day (0.84 kg each, NASA), some 140 g an
// hour. A plant for that, a little better than MOXIE: about 4 kW (model assumption), 1 t. The oxygen is about a fifth of what the stock of a day
// holds (assumption), so the plant gives back OXYGEN.days of a day of stock every day.
export const OXYGEN = { kg: 1000, w: 4000, days: 0.2 };
export const DEFAULT_DESIGN = { site: "pole", crew: 4, modules: 2, coverM: 1, areaM2: 120, batteryKwh: 200, reactor: false, mine: true, days: 30 };

export function clean(d = {}) {
  const num = (v, lo, hi, dflt) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : dflt);
  return {
    site: Object.hasOwn(SITES, d.site) ? d.site : "pole",
    crew: Math.round(num(d.crew, 1, 12, DEFAULT_DESIGN.crew)),
    modules: Math.round(num(d.modules, 1, 8, DEFAULT_DESIGN.modules)),
    coverM: num(d.coverM, 0, 4, DEFAULT_DESIGN.coverM),
    areaM2: num(d.areaM2, 10, 1200, DEFAULT_DESIGN.areaM2),
    batteryKwh: num(d.batteryKwh, 0, 5000, DEFAULT_DESIGN.batteryKwh),
    reactor: !!d.reactor,
    mine: !!d.mine,
    inflatable: !!d.inflatable,
    days: Math.round(num(d.days, 7, 730, DEFAULT_DESIGN.days)),
  };
}

// the dose in mSv for the stay, with the dust cover over the habitat
export const doseMsv = (days, coverM, msvDay = SURFACE_MSV_DAY) => msvDay * Math.exp(-coverM / SHIELD_E_M) * days;

export function analyse(design) {
  const d = clean(design);
  const site = SITES[d.site];
  const reactorW = d.reactor ? REACTOR.w : 0;
  const mineW = d.mine && site.ice ? MINE.w : 0;
  const baseW = d.crew * CREW_W + d.modules * MODULE.w + mineW;
  const o2Day = d.crew * O2_KG_DAY;
  const waterDay = d.crew * H2O_KG_DAY;
  const waterNeedKgDay = waterDay + (o2Day * 9) / 8;
  // with an ice mine at a place with ice the water for drinking and for oxygen comes from the mine; the rest has to come from the Earth
  const mineKgDay = mineW ? MINE.kgWaterDay : 0;
  const electrolysisW = mineW ? ((Math.min(mineKgDay, (o2Day * 9) / 8) * 8) / 9 / 24) * KWH_PER_KG_O2 * 1000 : 0; // the oxygen plant
  const loadW = baseW + electrolysisW; // what the base needs all the time
  const solarW = d.areaM2 * SOLAR_W_M2 * site.factor; // in sunlight
  // in sunlight the panels and the reactor feed the base; the battery (and the reactor) carry it through the dark spell
  const supplyDayW = solarW + reactorW;
  const nightNeedKwh = Math.max(0, (loadW - reactorW) * site.nightH) / 1000;
  const batteryNeedKwh = nightNeedKwh / 0.8;
  // by day the surplus also fills the battery again for the next dark spell (it gives back 85 % of what it takes)
  const litH = (site.periodH ?? MONTH_H) - site.nightH;
  const rechargeW = (nightNeedKwh * 1000) / 0.85 / litH;
  const roomM3 = d.modules * MODULE.m3;
  const roomNeedM3 = d.crew * ROOM_M3;
  const fromEarthKgDay = Math.max(0, waterNeedKgDay - mineKgDay) + d.crew * FOOD_KG_DAY;
  const mineCoversShare = Math.min(1, mineKgDay / waterNeedKgDay);
  const stockKg = fromEarthKgDay * d.days;
  const massKg =
    d.modules * moduleKg(d) +
    d.areaM2 * PANEL_KG_M2 +
    (d.batteryKwh * 1000) / BATTERY_WH_KG +
    (d.reactor ? REACTOR.kg : 0) +
    (mineW ? MINE.kg : 0) +
    stockKg;
  const dose = doseMsv(d.days, d.coverM, site.msvDay);
  return {
    loadW,
    solarW,
    supplyDayW,
    nightH: site.nightH,
    nightNeedKwh,
    batteryNeedKwh,
    roomM3,
    roomNeedM3,
    o2Day,
    waterDay,
    waterNeedKgDay,
    mineKgDay,
    mineCoversShare,
    fromEarthKgDay,
    stockKg,
    massKg,
    limitKg: LANDER_KG,
    dose,
    dosePerDay: dose / d.days,
    litH,
    rechargeW,
    dayOk: supplyDayW >= loadW + rechargeW,
    nightOk: d.batteryKwh >= batteryNeedKwh,
    roomOk: roomM3 >= roomNeedM3,
    massOk: massKg <= LANDER_KG,
  };
}

// the missions: who stays how long and where
export const CHALLENGES = [
  { id: "camp", site: "pole", crew: 2, days: 14, doseMsv: 40 },
  { id: "base", site: "pole", crew: 4, days: 180, doseMsv: 100 },
  { id: "night", site: "equator", crew: 4, days: 60, doseMsv: 100 },
  { id: "safe", site: "pole", crew: 6, days: 365, doseMsv: 100 },
  // the last step of the Mars programme: the long stay until the way home opens again
  { id: "mars", site: "mars", crew: 4, days: 500, doseMsv: 250 },
];

export function checks(design, ch) {
  const d = clean(design);
  const a = analyse(d);
  return [
    { id: "site", ok: d.site === ch.site },
    { id: "crew", ok: d.crew >= ch.crew, goal: { min: ch.crew } },
    { id: "days", ok: d.days >= ch.days, goal: { min: ch.days, unit: "d" } },
    { id: "power", ok: a.dayOk, goal: { min: Math.ceil(a.loadW + a.rechargeW), unit: "W" } },
    { id: "night", ok: a.nightOk, goal: { min: Math.ceil(a.batteryNeedKwh), unit: "kWh" } },
    { id: "room", ok: a.roomOk, goal: { min: Math.ceil(a.roomNeedM3), unit: "m³" } },
    { id: "dose", ok: a.dose <= ch.doseMsv, goal: { max: ch.doseMsv, unit: "mSv" } },
    { id: "mass", ok: a.massOk, goal: { max: Math.floor(a.limitKg), unit: "kg" } },
  ];
}
export const meets = (design, ch) => checks(design, ch).every((c) => c.ok);
// the missions of one world: "moon" or "mars"
export const missionsOf = (world) => CHALLENGES.filter((c) => (SITES[c.site].body ?? "moon") === world);

// A base for a mission when somebody cannot find one: the place, the people and the stay as the mission asks; the modules, the cover of dust, the
// reactor and the ice mine searched; the panels and the battery as small as the budget allows with a margin (the panels 10 % and the battery
// 20 % above the need, the dose at most four fifths of the limit). The lightest one that does the mission wins. null when nothing does.
export const MARGIN = { power: 1.1, battery: 1.2, dose: 0.8 };
const reserveOf = (d, a, ch) => a.supplyDayW >= (a.loadW + a.rechargeW) * MARGIN.power && d.batteryKwh >= a.batteryNeedKwh * MARGIN.battery && a.dose <= ch.doseMsv * MARGIN.dose;
export function solveDesign(ch) {
  let best = null;
  const factor = SITES[ch.site].factor;
  for (let modules = 1; modules <= 8; modules++)
    for (let coverM = 0; coverM <= 4; coverM += 0.5)
      for (const reactor of [false, true])
        for (const mine of [false, true]) {
          const base = { site: ch.site, crew: ch.crew, modules, coverM, areaM2: 10, batteryKwh: 0, reactor, mine, days: ch.days };
          const a0 = analyse(base);
          const needW = (a0.loadW + a0.rechargeW) * MARGIN.power - (reactor ? REACTOR.w : 0);
          const areaM2 = Math.max(10, Math.ceil(needW / (SOLAR_W_M2 * factor)));
          const batteryKwh = Math.ceil((a0.batteryNeedKwh * MARGIN.battery) / 50) * 50;
          if (areaM2 > 1200 || batteryKwh > 5000) continue;
          const d = clean({ ...base, areaM2, batteryKwh });
          const a = analyse(d);
          if (!meets(d, ch) || !reserveOf(d, a, ch)) continue;
          if (!best || a.massKg < best.kg) best = { kg: a.massKg, design: d };
        }
  return best?.design ?? null;
}

// The stars for a design that does a mission: one for doing it, a second for doing it with a margin (see MARGIN), a third for a light base
// (at most 1.25 times the mass of the one solveDesign finds). Returns { stars, reserve, light, limitKg, kg }; 0 stars when the mission is not done.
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
  const reserve = reserveOf(d, a, ch);
  const light = a.massKg <= limitKg;
  return { stars: 1 + (reserve ? 1 : 0) + (light ? 1 : 0), reserve, light, limitKg, kg: a.massKg };
}
