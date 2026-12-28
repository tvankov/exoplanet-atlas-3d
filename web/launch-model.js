// The start of a rocket in the workshop on the island, in numbers: when the engines light, what is heard where, and where the camera stands.
// T is the time of the flight in seconds, 0 = the hold-down arms let go. Distances in metres of the picture. No drawing here (launchfx.js).

export const SOUND_SPEED = 340;
export const BEACH = 900; // how far the view from the beach stands from the pad

// what each engine burns: it decides how its fire looks (kerosene orange, hydrogen all but unseen, methane blue and violet)
export const FUEL = { F1: "kerosene", MERLIN: "kerosene", MVAC: "kerosene", RS25: "hydrogen", RL10: "hydrogen", RAPTOR: "methane" };

// the engines light before the arms let go (a Saturn V burned nine seconds); the film of a mission begins later and lights later
export const ignitionAt = (film) => (film ? -2.4 : -4);

const ease = (t, a, b) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

// the roar as it is heard `far` metres from the pad; rate: how much faster than the clock the film runs
export function roarAt(T, far, { ignition, lifts, rate = 1 }) {
  const t = T - (far / SOUND_SPEED) * rate;
  if (t < ignition) return 0;
  if (t < 0) return ease(t, ignition, ignition + 1);
  if (!lifts) return t < 5 ? 0.9 : Math.max(0, 0.9 - (t - 5));
  const share = Math.min(1, t / 14);
  return share < 0.9 ? 1 - 0.5 * share : (Math.max(0, 1 - share) / 0.1) * 0.55;
}

// which view: beside the pad, from the beach (the fire is seen and not yet heard), low below the rocket as it climbs, then going with it
export function shotName(T, { lifts, film }) {
  if (!film && T >= -2.6 && T < -0.5) return "beach";
  if (!lifts || T < 1.8) return "pad";
  return T < 5 ? "rise" : "follow";
}

const SIDE = -0.27; // the direction of the camera beside the pad: a free lane, clear of the trench (its smoke goes south, +z) and of every building
const around = (angle, far, y) => [Math.cos(angle) * far, y, Math.sin(angle) * far];

// eye, aim, angle of the lens and the trembling (metres at the aim); base: the foot of the rocket now, top: the surface of the pad
export function shotView(T, { height, base, top, lifts, film }) {
  const name = shotName(T, { lifts, film });
  const lit = T >= ignitionAt(film);
  if (name === "beach") {
    const late = T - (ignitionAt(film) + BEACH / SOUND_SPEED); // since the thunder has arrived
    return {
      name,
      eye: around(0.95, BEACH, top + 61),
      aim: [0, top + height * 0.5, 0],
      fov: Math.max(6, (2 * Math.atan((height * 0.6) / BEACH) * 180) / Math.PI),
      shake: late >= 0 ? 1.6 * Math.exp(-late * 1.4) : 0,
    };
  }
  if (name === "pad") {
    const fading = lifts ? 1 : 1 - ease(T, 5, 6.5);
    return { name, eye: around(SIDE, height * 0.45 + 24, top + 6 + height * 0.05), aim: [0, base + height * 0.22, 0], fov: 50, shake: lit ? 0.55 * fading : 0 };
  }
  const rise = { eye: around(SIDE, height * 0.9 + 55, top + 5), aim: [0, base + height * 0.4, 0], fov: 50, shake: 0.5 };
  if (name === "rise") return { name, ...rise };
  const aim = [0, base + height * 0.08, 0];
  const eye = around(SIDE, height * 2.7 + 90, Math.max(top + 5, aim[1] + height * 0.1));
  const k = ease(T, 5, 7); // out of the view from below without a jump
  return { name, eye: eye.map((v, i) => rise.eye[i] + (v - rise.eye[i]) * k), aim, fov: 50 - 4 * k, shake: 0.5 - 0.35 * k };
}
