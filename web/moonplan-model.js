// The Moon programme: what is built and passed opens the next step. Rocket to the Moon, a relay satellite, a rover, then the base.
// Pure functions, tested in tests/moonplan.test.mjs.
export const STEPS = [
  { id: "rocket", sim: "rocket", mission: "moon" },
  { id: "relay", sim: "satellite", mission: "moon" },
  { id: "rover", sim: "rover", mission: "moon" },
  { id: "base", sim: "moonbase", mission: null }, // any mission of the Moon base
];
export const CARGO_SHARE = 0.3; // of what is sent towards the Moon, this much arrives on the ground as cargo (model assumption; the rest is the lander and its propellant)

// sims: the part of the log { rocket: { done, built }, ... } → [{ ...step, done, open }]
export function progress(sims = {}) {
  let open = true;
  return STEPS.map((step) => {
    const done = step.mission ? !!sims[step.sim]?.done?.[step.mission] : Object.keys(sims[step.sim]?.done ?? {}).length > 0;
    const out = { ...step, done, open: open || done };
    open = open && done;
    return out;
  });
}

// how many launches of the saved Moon rocket bring a base of massKg to the Moon; null without such a rocket
export function launches(massKg, rocket) {
  const t = Number(rocket?.payloadT);
  return t > 0 ? Math.max(1, Math.ceil(massKg / (t * 1000 * CARGO_SHARE))) : null;
}
