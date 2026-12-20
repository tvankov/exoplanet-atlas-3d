// Simulation "Satellite Designer": choose an orbit, solar panels, a battery and instruments for a satellite, see it fly round the Earth in 3D,
// and check it against a mission. The physics is the real one for a circular orbit around the Earth, and a simple budget for power and mass:
//
// - The orbit: speed v = √(GM / r), period T = 2π √(r³ / GM), with GM = 3.986004418 × 10¹⁴ m³/s² (the standard value of the Earth, IERS/NASA) and
//   r the Earth's mean radius, 6,371 km (NASA Earth fact sheet), plus the height above it.
// - A geostationary orbit has a period of one sidereal day, 86,164 s (23 h 56 min 4 s), which puts it at 35,786 km above the equator (NASA).
// - The shadow: seen from the Sun the Earth is a disc, and a satellite in the plane of the orbit of the Sun and the Earth is in its shadow for a
//   share asin(R / r) / π of each orbit (the longest eclipse; it is shorter in some seasons and for tilted orbits).
// - A sun-synchronous orbit keeps the same time of day on the ground below (the plane of the orbit turns once a year, because the Earth's
//   bulge pulls on it): cos i = −(a / 12,352 km)^(7/2) (the formula follows from the J2 term of the Earth's field, constant 12,352 km for
//   the Earth), about 98.2° at 700 km.
// - Navigation satellites: GPS flies at about 20,200 km, tilted by 55°, with a period of 11 h 58 min (gps.gov, "Space Segment").
// - The Sun gives 1,361 W per square metre above the air (NASA SORCE). Solar cells turn about 22 % of it into power; after the losses of the
//   wiring, the angle to the Sun and the ageing of the cells we count 300 W per square metre (a model assumption).
// - Batteries: 130 Wh per kilogram for the whole battery pack, and no more than 80 % of it drawn down in an eclipse (model assumptions, typical
//   of lithium ion). The panels' mass 4 kg per square metre, a bus (frame, computer, radios of the bus) of 60 kg and 40 W (assumptions).
// - The launcher: a rocket of the middle class carries 1,000 kg to a low orbit and less the higher it has to go, 250 kg to the geostationary
//   orbit (a model assumption, roughly the way real launch tables fall).
// What the model leaves out is said on the page. Pure functions are exported and tested in tests/satellitesim.test.mjs. Saving: sims.js.

export const GM = 3.986004418e14;
export const EARTH_KM = 6371;
export const SIDEREAL_DAY_S = 86164.1;
export const SOLAR_W_M2 = 300;
export const BUS = { kg: 60, w: 40, kgPerM2: 4, whPerKg: 130, depth: 0.8, charge: 0.85 };
// the roll-out solar wings (ROSA, unlocked with stars): 20 % lighter than rigid panels (NASA, see unlocks.js)
export const ROSA_SHARE = 0.8;
export const PARTS = { camera: { kg: 15, w: 40 }, comms: { kg: 10, w: 30 }, science: { kg: 25, w: 50 } };
export const DEFAULT_DESIGN = { altKm: 700, incDeg: 98, areaM2: 3, batteryWh: 400, camera: true, comms: true, science: false };

// the two bodies a satellite can go round (NASA fact sheets)
export const BODIES = { earth: { gm: GM, km: EARTH_KM }, moon: { gm: 4.9028e12, km: 1737.4 }, mars: { gm: 4.2828e13, km: 3389.5, sun: 0.43 } }; // sun: the share of the sunlight at the Earth
export const radiusM = (altKm, body = BODIES.earth) => (body.km + altKm) * 1000;
export const periodS = (altKm, body = BODIES.earth) => 2 * Math.PI * Math.sqrt(radiusM(altKm, body) ** 3 / body.gm);
export const speedMs = (altKm, body = BODIES.earth) => Math.sqrt(body.gm / radiusM(altKm, body));
export const eclipseShare = (altKm, body = BODIES.earth) => Math.asin(body.km / (body.km + altKm)) / Math.PI;
export const MARS_RELAY_KG = 900; // the same for Mars (model assumption)
export const MOON_RELAY_KG = 1200; // what goes to the Moon as one relay (model assumption, about the size of China's Queqiao-2)
// the inclination (degrees) at which the orbit keeps the same time of day below it
export function sunSyncDeg(altKm) {
  const c = -(((EARTH_KM + altKm) / 12352) ** 3.5);
  return c < -1 ? null : (Math.acos(c) * 180) / Math.PI;
}
export function launchLimitKg(altKm) {
  if (altKm <= 800) return 1000;
  const x = Math.min(1, Math.log(altKm / 800) / Math.log(35786 / 800));
  return 1000 - 750 * x;
}

// a design: { altKm, incDeg, areaM2, batteryWh, camera, comms, science }
export function clean(d = {}) {
  const num = (v, lo, hi, dflt) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : dflt);
  return {
    altKm: num(d.altKm, 300, 40000, DEFAULT_DESIGN.altKm),
    incDeg: num(d.incDeg, 0, 110, DEFAULT_DESIGN.incDeg),
    areaM2: num(d.areaM2, 0.2, 40, DEFAULT_DESIGN.areaM2),
    batteryWh: num(d.batteryWh, 20, 8000, DEFAULT_DESIGN.batteryWh),
    camera: !!d.camera,
    comms: !!d.comms,
    science: !!d.science,
    rosa: !!d.rosa,
  };
}

// ch: the mission, which may say that the orbit goes round the Moon (body: "moon")
export function analyse(design, ch) {
  const d = clean(design);
  const body = BODIES[ch?.body] ?? BODIES.earth;
  const period = periodS(d.altKm, body);
  const share = eclipseShare(d.altKm, body);
  let consumptionW = BUS.w;
  let massKg = BUS.kg + d.areaM2 * BUS.kgPerM2 * (d.rosa ? ROSA_SHARE : 1) + d.batteryWh / BUS.whPerKg;
  for (const k of ["camera", "comms", "science"])
    if (d[k]) {
      consumptionW += PARTS[k].w;
      massKg += PARTS[k].kg;
    }
  const generationW = d.areaM2 * SOLAR_W_M2 * (body.sun ?? 1);
  // in the sunlight the panels must feed the satellite and charge the battery for the eclipse (it gives back 85 % of what it takes)
  const neededGenW = (consumptionW * (1 - share + share / BUS.charge)) / (1 - share);
  const eclipseS = period * share;
  const batteryNeedWh = (consumptionW * eclipseS) / 3600 / BUS.depth;
  const limitKg = ch?.body === "moon" ? MOON_RELAY_KG : ch?.body === "mars" ? MARS_RELAY_KG : launchLimitKg(d.altKm);
  return {
    period,
    speed: speedMs(d.altKm, body),
    share,
    eclipseS,
    consumptionW,
    generationW,
    neededGenW,
    batteryNeedWh,
    massKg,
    limitKg,
    powerOk: generationW >= neededGenW,
    batteryOk: d.batteryWh >= batteryNeedWh,
    massOk: massKg <= limitKg,
  };
}

// the missions: where the satellite must be, and what it must carry
export const CHALLENGES = [
  { id: "leo", altKm: [400, 900], needs: ["camera"] },
  { id: "polar", altKm: [600, 800], sunSync: 1, needs: ["camera", "science"] },
  { id: "geo", altKm: [35486, 36086], incDeg: [0, 5], needs: ["camera", "comms"] },
  { id: "nav", altKm: [19600, 20800], incDeg: [52, 58], needs: ["comms"] },
  // the second step of the Moon programme: a relay over the poles, high enough to be seen from the south pole for hours
  // (real relays use stretched "frozen" orbits; this model knows circles only)
  { id: "moon", body: "moon", altKm: [2000, 8000], incDeg: [80, 100], needs: ["comms"] },
  // the Mars programme: at 17,032 km over the equator of Mars a satellite stays over the same place
  { id: "mars", body: "mars", altKm: [16900, 17200], incDeg: [0, 5], needs: ["comms"] },
];

// each demand of a mission with its answer: [{ id, ok }]
export function checks(design, ch) {
  const d = clean(design);
  const a = analyse(d, ch);
  const out = [];
  // goal: what the row asks for (the range, the least or the most), with its unit; the page writes it at the right of the row
  out.push({ id: "alt", ok: d.altKm >= ch.altKm[0] && d.altKm <= ch.altKm[1], goal: { lo: ch.altKm[0], hi: ch.altKm[1], unit: "km" } });
  if (ch.incDeg) out.push({ id: "inc", ok: d.incDeg >= ch.incDeg[0] && d.incDeg <= ch.incDeg[1], goal: { lo: ch.incDeg[0], hi: ch.incDeg[1], unit: "°" } });
  if (ch.sunSync) {
    const s = sunSyncDeg(d.altKm);
    out.push({ id: "sun", ok: s != null && Math.abs(d.incDeg - s) <= 1 });
  }
  for (const k of ch.needs) out.push({ id: k, ok: d[k] });
  out.push(
    { id: "power", ok: a.powerOk, goal: { min: Math.ceil(a.neededGenW), unit: "W" } },
    { id: "battery", ok: a.batteryOk, goal: { min: Math.ceil(a.batteryNeedWh), unit: "Wh" } },
    { id: "mass", ok: a.massOk, goal: { max: Math.floor(a.limitKg), unit: "kg" } }
  );
  return out;
}
export const meets = (design, ch) => checks(design, ch).every((c) => c.ok);


// A design that does a mission when somebody cannot find one: every height of the range of the mission in steps of 10 km, the tilt in the middle of
// its range (or the sun-synchronous one), the instruments the mission needs, and panels and battery 25 % above what the budget asks for, rounded up.
// The lightest of them that the launcher can lift wins. null when none does.
export const SOLVE_MARGIN = 1.25;
export function solveDesign(ch) {
  let best = null;
  for (let alt = Math.ceil(ch.altKm[0] / 10) * 10; alt <= ch.altKm[1]; alt += 10) {
    const sync = ch.sunSync ? sunSyncDeg(alt) : null;
    if (ch.sunSync && sync == null) continue;
    const incDeg = ch.sunSync ? Math.round(sync) : ch.incDeg ? Math.round((ch.incDeg[0] + ch.incDeg[1]) / 2) : DEFAULT_DESIGN.incDeg;
    const base = { altKm: alt, incDeg, areaM2: 1, batteryWh: 100, camera: false, comms: false, science: false };
    for (const k of ch.needs) base[k] = true;
    const a = analyse(base, ch);
    const d = clean({ ...base, areaM2: Math.ceil(((a.neededGenW * SOLVE_MARGIN) / (SOLAR_W_M2 * (BODIES[ch.body]?.sun ?? 1))) * 10) / 10, batteryWh: Math.ceil((a.batteryNeedWh * SOLVE_MARGIN) / 10) * 10 });
    if (!meets(d, ch)) continue;
    const kg = analyse(d, ch).massKg;
    if (!best || kg < best.kg) best = { kg, design: d };
  }
  return best?.design ?? null;
}

// The stars for a design that does a mission: one for doing it, a second for doing it with a margin (the panels and the battery 20 % above what
// the budget asks for), a third for a light satellite (at most 1.2 times the mass of the one solveDesign finds).
// Returns { stars, reserve, light, limitKg, kg }; 0 stars when the mission is not done.
const lightestKg = {};
export function rating(design, ch) {
  const d = clean(design);
  const a = analyse(d, ch);
  if (!meets(d, ch)) return { stars: 0, reserve: false, light: false, limitKg: 0, kg: a.massKg };
  if (lightestKg[ch.id] === undefined) {
    const found = solveDesign(ch);
    lightestKg[ch.id] = found ? analyse(found, ch).massKg : Infinity;
  }
  const limitKg = lightestKg[ch.id] * 1.2;
  const reserve = a.generationW >= a.neededGenW * 1.2 && d.batteryWh >= a.batteryNeedWh * 1.2;
  const light = a.massKg <= limitKg;
  return { stars: 1 + (reserve ? 1 : 0) + (light ? 1 : 0), reserve, light, limitKg, kg: a.massKg };
}
