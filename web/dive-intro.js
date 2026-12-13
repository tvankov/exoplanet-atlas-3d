// The arrival of the workshops on the island (workshop3d.js, station3d.js, moonbase3d.js) from the map, like the one of the rocket island (rocket3d.js):
// the workshop is built first and waits hidden (mapGate), then tells the map it is ready (opts.onReady); the map flies down, and at the height where the
// picture melts in it hands over (opts.go, with the speed of its descent, `rate`: the height shrinks by that share of itself every second). The camera of
// the workshop then starts with the same speed and brakes gently (diveIntro), so that no stop shows at the hand-over.
import * as THREE from "three";

const POWER = 2.4;
// the progress of the way, 0..1, braking: the log of the distance falls at first by POWER times its whole fall per unit of time
export const diveEase = (u) => 1 - (1 - Math.min(1, Math.max(0, u))) ** POWER;

// A way from `from` to `to` round `aim`, the distance falling by the same ratio every moment (as the map's does), the direction turning on the way.
// With the speed of the map at the start the whole way takes (log of the ratio) × POWER / rate seconds (2.4 to 9 s); a start that would be
// farther than 9 s allow is moved nearer. Returns { dur, at(u) } where at(u) gives the position at the share u of the time (a shared vector).
export function diveIntro(from, to, aim, rate, { minDur = 2.4, maxDur = 9 } = {}) {
  const r0 = from.clone().sub(aim);
  const r1 = to.clone().sub(aim);
  const d1 = r1.length();
  const far = d1 * Math.exp((rate * maxDur) / POWER);
  if (r0.length() > far) r0.setLength(far);
  const d0 = r0.length();
  const dur = Math.min(maxDur, Math.max(minDur, (Math.log(d0 / d1) * POWER) / rate));
  const n0 = r0.clone().normalize();
  const n1 = r1.clone().normalize();
  const out = new THREE.Vector3();
  return {
    dur,
    at(u) {
      const e = diveEase(u);
      const d = Math.exp(Math.log(d0) + (Math.log(d1) - Math.log(d0)) * e);
      return out.copy(n0).lerp(n1, e).normalize().multiplyScalar(d).add(aim);
    },
  };
}

// From the map (opts.go is a promise the map settles at the hand-over): make everything ready (compile), say so (opts.onReady), wait for the hand-over
// and then begin(rate). Without opts.go it begins at once. If the map never gives the signal, it begins after 15 s, so that nothing hidden stays
// over the page.
export function mapGate(opts, { compile, warm, begin }) {
  if (!opts.go) return begin();
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  Promise.race([Promise.resolve(compile?.()).catch(() => {}), wait(2500)]).then(() => {
    try {
      warm?.(); // the first picture is drawn hidden: the shaders, the pictures and the shadow map are on the graphics card before the flight
    } catch {
      /* the first frame makes it ready instead */
    }
    opts.onReady?.();
    return Promise.race([opts.go, wait(15000)]).then((info) => begin(info?.rate ?? opts.rate));
  });
}
