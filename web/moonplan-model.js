// The programmes: what is built and passed opens the next step. A rocket, a relay satellite, a rover, then the base, for the Moon and for Mars.
// Pure functions, tested in tests/moonplan.test.mjs.
import { DEFAULT_DESIGN, MODULE, PANEL_KG_M2, BATTERY_WH_KG, REACTOR, MINE, clean, analyse } from "./moonbase-model.js";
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
    open = open && done;
    return out;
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
  const steps = progress(sims, programme);
  const saved = programme === "mars" ? sims.moonbase?.lastMars : sims.moonbase?.last;
  const d = clean(saved ?? (programme === "mars" ? MARS_DEFAULT : DEFAULT_DESIGN));
  const rocket = sims.rocket?.built?.[programme] ?? null;
  const a = analyse(d);
  const items = [
    { id: "rocket", step: true, done: steps[0].done, qty: rocket ? Number(rocket.payloadT) : null, unit: "t" },
    { id: "relay", step: true, done: steps[1].done },
    { id: "rover", step: true, done: steps[2].done },
    { id: "modules", qty: d.modules, kg: d.modules * MODULE.kg, unit: "" },
    { id: "solar", qty: d.areaM2, kg: d.areaM2 * PANEL_KG_M2, unit: "m²" },
    { id: "battery", qty: d.batteryKwh, kg: (d.batteryKwh * 1000) / BATTERY_WH_KG, unit: "kWh" },
    { id: "reactor", optional: true, on: d.reactor, kg: d.reactor ? REACTOR.kg : 0 },
    { id: "mine", optional: true, on: d.mine, kg: d.mine ? MINE.kg : 0 },
  ];
  return { items, baseKg: a.massKg, designed: !!saved, launches: launches(a.massKg, rocket, PROGRAMMES[programme].cargo), rocketT: rocket ? Number(rocket.payloadT) : null };
}
// what a base at Titan will need; not built yet, the facts are from NASA (Dragonfly: launch July 2028, arrival 2034) and the distance of Saturn (9.5 AU: about 1 % of the sunlight)
export const TITAN_NEEDS = ["flight", "power", "cold", "air", "drone"];
