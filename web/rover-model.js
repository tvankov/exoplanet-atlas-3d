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
export const SOL_H = 24.66;
export const LANDING_KG = 1100;
export const HOUSEKEEPING_WH = 600;
export const SOLAR_WH_M2 = 350;
export const RTG = { kg: 45, wh: 110 * SOL_H };
export const PARTS = { camera: { kg: 8, wh: 40 }, spectrometer: { kg: 25, wh: 120 }, arm: { kg: 20, wh: 60 }, drill: { kg: 30, wh: 150 } };
export const SCIENCE_SOLS = { camera: 0, spectrometer: 1, arm: 1, drill: 3 };
export const DEFAULT_DESIGN = { wheelCm: 30, wheels: 6, power: "solar", areaM2: 4, camera: true, spectrometer: false, arm: false, drill: false };

export function clean(d = {}) {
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
];

export function analyse(design, ground = { slopeDeg: 0, lengthM: 0 }) {
  const d = clean(design);
  let massKg = 80 + d.wheels * 0.2 * d.wheelCm;
  let useWh = HOUSEKEEPING_WH;
  for (const k of Object.keys(PARTS))
    if (d[k]) {
      massKg += PARTS[k].kg;
      useWh += PARTS[k].wh;
    }
  const powerWh = d.power === "rtg" ? RTG.wh : d.areaM2 * SOLAR_WH_M2;
  massKg += d.power === "rtg" ? RTG.kg : d.areaM2 * 4;
  const speed = 0.04 * (d.wheelCm / 50); // m/s
  const obstacleM = (d.wheels === 6 ? 1.3 : 0.8) * (d.wheelCm / 100);
  const maxSlopeDeg = 15 + 0.2 * d.wheelCm + (d.wheels === 6 ? 5 : 0);
  const sin = Math.sin((ground.slopeDeg * Math.PI) / 180);
  const driveW = 60 + (massKg * MARS_G * (0.25 + sin) * speed) / 0.3;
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
    { id: "obstacle", ok: a.obstacleM >= ch.obstacleM },
    { id: "slope", ok: a.maxSlopeDeg >= ch.slopeDeg },
    { id: "power", ok: a.driveWh > 0 && a.driveHours > 0 },
    { id: "time", ok: sols <= ch.maxSols },
    { id: "mass", ok: a.massKg <= LANDING_KG },
  ];
  // where it stops in the picture: at a rock too high (45 % of the way), at a slope too steep (65 %), without power at the start
  const stuck = a.obstacleM < ch.obstacleM ? 0.45 : a.maxSlopeDeg < ch.slopeDeg ? 0.65 : a.driveHours <= 0 ? 0 : null;
  return { a, checks, sols, driveSols, science, stuck, ok: checks.every((c) => c.ok) };
}
export const meets = (design, ch) => run(design, ch).ok;

