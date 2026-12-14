// The programmes: what is built and passed opens the next step. A rocket, a relay satellite, a rover, then the base, for the Moon and for Mars.
// Pure functions, tested in tests/moonplan.test.mjs.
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
