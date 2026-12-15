// Simulation "Mars Rover Engineer": design a rover (wheels, power, instruments) and send it over a stretch of Martian ground in 3D. It either
// reaches the goal in time or gets stuck, and the page says why. The numbers are real where NASA gives them and simple model assumptions where
// it does not; a rover is a lot more than this, and the page says what is left out.
//
// Real values (NASA, checked 11 December 2026):
// - Gravity at the surface of Mars: 3.71 m/s² (NASA Mars fact sheet).
// - Curiosity: 899 kg, six wheels of 50 cm across, able to roll over obstacles of about 65 cm, a top speed on flat ground of about 4 cm/s, an
//   MMRTG that gives about 110 W of power (mars.nasa.gov, Curiosity rover facts; MMRTG mass about 45 kg, NASA RPS).
// - Perseverance: 1,025 kg (the heaviest the sky crane has landed; mars.nasa.gov).
// - Spirit and Opportunity: solar panels of about 1.3 m², with up to 140 W for about four hours a sol (mars.nasa.gov, MER).
// - A sol, a day on Mars, lasts 24 h 39 min 35 s (24.66 hours).
// Model assumptions, to make a design problem of it: a bus (frame, computer, radio, heating) of 80 kg using 600 Wh a sol; solar panels 4 kg per
// m² and 350 Wh per m² and sol (less than the best days, for the dust); wheels 0.2 kg per cm of diameter each; a rover with six wheels (rocker
// bogie) climbs obstacles of 1.3 times the wheel diameter, one with four 0.8 times (Curiosity: 65 cm for a 50 cm wheel); the steepest slope
// it can climb is 15° + 0.2° per cm of wheel + 5° for six wheels; the speed is 4 cm/s for a 50 cm wheel and in proportion to the wheel; the
// driving power 60 W + mass · g · (0.25 + sin of the slope) · speed / 0.3; at most one hour of driving a sol (the rover must stop to look
// and to send). The landing system takes up to 1,100 kg.
// Pure functions are exported and tested in tests/roversim.test.mjs. Saving: sims.js.

export const MARS_G = 3.71;
export const MOON_G = 1.62; // NASA Moon fact sheet
export const MOON_SOLAR_WH_M2 = 1200; // a day near the south pole: the Sun low but long above the horizon, with shadows on the way (model assumption)
export const SOL_H = 24.66;
export const LANDING_KG = 1100;
export const HOUSEKEEPING_WH = 600;
export const SOLAR_WH_M2 = 350;
export const RTG = { kg: 45, wh: 110 * SOL_H };
export const PARTS = { camera: { kg: 8, wh: 40 }, spectrometer: { kg: 25, wh: 120 }, arm: { kg: 20, wh: 60 }, drill: { kg: 30, wh: 150 } };
export const SCIENCE_SOLS = { camera: 0, spectrometer: 1, arm: 1, drill: 3 };
export const DEFAULT_DESIGN = { wheelCm: 30, wheels: 6, power: "solar", areaM2: 4, camera: true, spectrometer: false, arm: false, drill: false };

// The rovers NASA has driven on Mars (nasa.gov and science.nasa.gov rover facts; checked 14 December 2026). Real: the year of the landing, mass,
// length, wheel diameter, the source of power and the instruments in broad groups. Model assumptions: the energy per sol of the two small ones,
// what each uses before it drives (useWh) and the fixed power of driving (baseW). `size` draws each at its true size beside the others
// (length / 2 m).
export const ROVERS = {
  sojourner: { year: 1997, kg: 10.6, lengthM: 0.65, size: 0.325, wh: 100, useWh: 60, baseW: 4, design: { wheelCm: 13, wheels: 6, power: "solar", areaM2: 0.22, camera: true, spectrometer: true, arm: false, drill: false } },
  mer: { year: 2004, kg: 185, lengthM: 1.6, size: 0.8, wh: 900, useWh: 500, baseW: 40, design: { wheelCm: 25, wheels: 6, power: "solar", areaM2: 1.3, camera: true, spectrometer: true, arm: true, drill: false } },
  curiosity: { year: 2012, kg: 899, lengthM: 3, size: 1.5, wh: RTG.wh, useWh: 970, baseW: 60, design: { wheelCm: 50, wheels: 6, power: "rtg", areaM2: 4, camera: true, spectrometer: true, arm: true, drill: true } },
  perseverance: { year: 2021, kg: 1025, lengthM: 3, size: 1.5, wh: RTG.wh, useWh: 970, baseW: 60, design: { wheelCm: 52.5, wheels: 6, power: "rtg", areaM2: 4, camera: true, spectrometer: true, arm: true, drill: true } },
};

export function clean(d = {}) {
  if (Object.hasOwn(ROVERS, d.type)) return { type: d.type, ...ROVERS[d.type].design }; // a real rover is what it is
  const num = (v, lo, hi, dflt) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : dflt);
  return {
    wheelCm: num(d.wheelCm, 15, 70, DEFAULT_DESIGN.wheelCm),
    wheels: d.wheels === 4 ? 4 : 6,
    power: d.power === "rtg" ? "rtg" : "solar",
    areaM2: num(d.areaM2, 0.5, 10, DEFAULT_DESIGN.areaM2),
    camera: !!d.camera,
    spectrometer: !!d.spectrometer,
    arm: !!d.arm,
    drill: !!d.drill,
  };
}

// the ground of each mission: the length of the way (m), the mean slope (degrees), the highest obstacle (m), what must be on board, the time (sols)
export const CHALLENGES = [
  { id: "crater", lengthM: 300, slopeDeg: 4, obstacleM: 0.2, needs: ["camera"], maxSols: 6 },
  { id: "plain", lengthM: 900, slopeDeg: 8, obstacleM: 0.4, needs: ["camera", "spectrometer"], maxSols: 12 },
  { id: "hill", lengthM: 500, slopeDeg: 22, obstacleM: 0.35, needs: ["camera", "arm"], maxSols: 10 },
  { id: "drill", lengthM: 700, slopeDeg: 12, obstacleM: 0.5, needs: ["camera", "arm", "drill"], maxSols: 12 },
  // the third step of the Moon programme: to the ice in the shadow of a polar crater (a "sol" is here an Earth day)
  // the third step of the Mars programme: to a place where ice lies just under the ground, and drill for it
  { id: "mars", lengthM: 1000, slopeDeg: 18, obstacleM: 0.45, needs: ["camera", "spectrometer", "drill"], maxSols: 14 },
  { id: "moon", body: "moon", lengthM: 1200, slopeDeg: 20, obstacleM: 0.45, needs: ["camera", "spectrometer", "drill"], maxSols: 14 },
];

export function analyse(design, ground = { slopeDeg: 0, lengthM: 0 }) {
  const d = clean(design);
  const moon = ground.body === "moon";
  let massKg = 80 + d.wheels * 0.2 * d.wheelCm;
  let useWh = HOUSEKEEPING_WH;
  for (const k of Object.keys(PARTS))
    if (d[k]) {
      massKg += PARTS[k].kg;
      useWh += PARTS[k].wh;
    }
  let powerWh = d.power === "rtg" ? RTG.wh : d.areaM2 * (moon ? MOON_SOLAR_WH_M2 : SOLAR_WH_M2);
  massKg += d.power === "rtg" ? RTG.kg : d.areaM2 * 4;
  const real = ROVERS[d.type];
  if (real) ({ kg: massKg, wh: powerWh, useWh } = real); // (their energy is the one they have on Mars)
  const speed = 0.04 * (d.wheelCm / 50); // m/s
  const obstacleM = (d.wheels === 6 ? 1.3 : 0.8) * (d.wheelCm / 100);
  const maxSlopeDeg = 15 + 0.2 * d.wheelCm + (d.wheels === 6 ? 5 : 0);
  const sin = Math.sin((ground.slopeDeg * Math.PI) / 180);
  const driveW = (real?.baseW ?? 60) + (massKg * (moon ? MOON_G : MARS_G) * (0.25 + sin) * speed) / 0.3;
  const driveWh = powerWh - useWh;
  const driveHours = Math.max(0, Math.min(1, driveWh / driveW));
  const metresPerSol = speed * driveHours * 3600;
  return { massKg, powerWh, useWh, driveWh, speed, obstacleM, maxSlopeDeg, driveW, driveHours, metresPerSol };
}

// the answers to each demand of a mission: [{ id, ok }]; also how far the rover gets and the sols it needs
export function run(design, ch) {
  const d = clean(design);
  const a = analyse(d, ch);
  const science = ch.needs.reduce((n, k) => n + (SCIENCE_SOLS[k] ?? 0), 0);
  const driveSols = a.metresPerSol > 0 ? Math.ceil(ch.lengthM / a.metresPerSol) : Infinity;
  const sols = driveSols + science;
  const checks = [
    ...ch.needs.map((k) => ({ id: k, ok: d[k] })),
    { id: "obstacle", ok: a.obstacleM >= ch.obstacleM, goal: { min: Math.round(ch.obstacleM * 100), unit: "cm" } },
    { id: "slope", ok: a.maxSlopeDeg >= ch.slopeDeg, goal: { min: ch.slopeDeg, unit: "°" } },
    { id: "power", ok: a.driveWh > 0 && a.driveHours > 0 },
    { id: "time", ok: sols <= ch.maxSols, goal: { max: ch.maxSols, unit: "sols" } },
    { id: "mass", ok: a.massKg <= LANDING_KG },
  ];
  // where it stops in the picture: at a rock too high (45 % of the way), at a slope too steep (65 %), without power at the start
  const stuck = a.obstacleM < ch.obstacleM ? 0.45 : a.maxSlopeDeg < ch.slopeDeg ? 0.65 : a.driveHours <= 0 ? 0 : null;
  return { a, checks, sols, driveSols, science, stuck, ok: checks.every((c) => c.ok) };
}
export const meets = (design, ch) => run(design, ch).ok;


// A rover for a mission when somebody cannot find one: the lightest one of a grid (wheels of 15 to 70 cm in steps of 5, four or six of them, solar
// panels of 0.5 to 10 m² in steps of 0.5 or the nuclear battery, only the instruments the mission needs) that does the mission with a margin.
// null when nothing of the grid does it.
export const MARGIN = { obstacle: 1.2, time: 0.8 }; // rocks 20 % lower than the wheels roll over, and a fifth of the time left
const reserveOf = (r, ch) => r.a.obstacleM >= ch.obstacleM * MARGIN.obstacle && r.sols <= ch.maxSols * MARGIN.time;
export function solveDesign(ch) {
  let best = null;
  const base = { camera: false, spectrometer: false, arm: false, drill: false };
  for (const k of ch.needs) base[k] = true;
  for (let wheelCm = 15; wheelCm <= 70; wheelCm += 5)
    for (const wheels of [4, 6])
      for (const power of ["solar", "rtg"])
        for (let areaM2 = power === "rtg" ? 4 : 0.5; areaM2 <= (power === "rtg" ? 4 : 10); areaM2 += 0.5) {
          const d = clean({ ...base, wheelCm, wheels, power, areaM2 });
          const r = run(d, ch);
          if (!r.ok || !reserveOf(r, ch)) continue;
          if (!best || r.a.massKg < best.kg) best = { kg: r.a.massKg, design: d };
        }
  return best?.design ?? null;
}

// The stars for a design that does a mission: one for doing it, a second for doing it with a margin (the wheels roll over rocks 20 % higher
// than the mission has, and it is done in four fifths of the time or less), a third for a light rover (at most 1.25 times the mass of the one
// solveDesign finds). Returns { stars, reserve, light, limitKg, kg }; 0 stars when the mission is not done.
const lightestKg = {};
export function rating(design, ch) {
  const r = run(design, ch);
  if (!r.ok) return { stars: 0, reserve: false, light: false, limitKg: 0, kg: r.a.massKg };
  if (lightestKg[ch.id] === undefined) {
    const found = solveDesign(ch);
    lightestKg[ch.id] = found ? analyse(found, ch).massKg : Infinity;
  }
  const limitKg = lightestKg[ch.id] * 1.25;
  const reserve = reserveOf(r, ch);
  const light = r.a.massKg <= limitKg;
  return { stars: 1 + (reserve ? 1 : 0) + (light ? 1 : 0), reserve, light, limitKg, kg: r.a.massKg };
}
