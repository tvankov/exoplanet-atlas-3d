// Simulation "Rocket Engineer": build a rocket of up to three stages from real engines, choose the propellant and the payload, and see whether
// it lifts off and how much speed it can gain. The physics is the ideal rocket equation as NASA Glenn gives it,
// Δv = Isp · g0 · ln(m_full / m_empty), stage by stage, and the thrust against the weight at liftoff. What the model leaves out is said on the
// page: the drag of the air, the lower thrust and Isp in the air, and the turn of the flight. An estimate of the loss to gravity follows the
// same NASA Glenn page (Δu = Veq · ln(MR) − g0 · tb, if the stage climbed straight up for its whole burn), used in the hardest challenge.
//
// Engines, from NASA (checked 11 December 2026):
// - F-1 (Saturn V, first stage): 1,522,000 lbf at sea level, 1,748,200 lbf in vacuum, Isp 265.4 s at sea level and 304.1 s in vacuum (NASA
//   Marshall, ntrs.nasa.gov/api/citations/20140011656); "over nine tons" (NASA J-2X blog), taken as 9 short tons = 18,000 lb.
// - RS-25 (SLS core stage): about 491,000 lbf at 104.5 % (nasa.gov, SLS RS-25 core stage engine); vacuum Isp 450.2 to 451.3 s (NASA,
//   ntrs.nasa.gov 20170008946 and 20180006349), taken as 450 s; 7,775 lb (NASA RS-25 fact sheet).
// - RL10 (ICPS): 24,750 lbf (nasa.gov, SLS); Isp about 465.5 s for the RL10B-2 (NASA Glenn, ntrs.nasa.gov 20200000446); 664 lb (NASA SLS RL10
//   fact sheet, ICPS version).
// - Merlin 1D (Falcon 9 first stage): 845 kN at sea level and 914 kN in vacuum, Isp 282 s and 311 s, about 470 kg (SpaceX Falcon 9 page: more than
//   1.7 million lbf at sea level from nine engines; NASA Commercial Crew blog: over 1.8 million lbf in vacuum; engine data as listed in the
//   public SpaceX Merlin summary). Merlin Vacuum (second stage): 981 kN, Isp 348 s (SpaceX Falcon 9 page), taken with the same mass.
//   The Falcon 9 puts up to 22.8 t into low Earth orbit when the first stage is not recovered (SpaceX); this model, with tanks at 10 % of the
//   propellant instead of the real 6 %, is more pessimistic and gives about 14 t.
// The tanks and the structure are a model assumption: 10 % of the propellant. For comparison, the third stage of the Saturn V weighed 26,500 lb
// empty with 230,000 lb of propellant (NASA press kit 1967, ntrs.nasa.gov 19670031260), about 11.5 % with its engine.
// The orbit: the ISS moves at "five miles per second" (nasa.gov, space station facts), about 8 km/s; NASA Glenn gives about 17,000 mph for a
// 200 mile high orbit, about 7.6 km/s. The target here is 7.6 km/s.
// The Saturn V for comparison: about 6.2 million pounds at liftoff (NASA), about 260,000 pounds to low Earth orbit (NASA, "130 tons").
// Pure functions are exported and tested in tests/rocketsim.test.mjs. Saving: sims.js.

import { builtFor, dropLost, nextMission, nextBar, activeSave, kitText, buildArea, nameSaved, pictSlider, leadTo, takeMission, isSaved, savedText, otherSaves } from "./workshop-kit.js";
import { partsFigure } from "./guide-parts.js";
import { PICT } from "./picts.js";
import { el, button, still, stage, disc, label } from "./alphaplay.js";
import { isOpen, starTotal, unlockOf, unlockText } from "./unlocks.js";

export const G0 = 9.80665; // standard gravity, m/s² (NASA Glenn rounds it to 9.8)
export const LBF_N = 4.4482216152605; // one pound force in newtons (exact by definition)
export const LB_KG = 0.45359237; // one pound in kilograms (exact by definition)
export const TANK_SHARE = 0.1;
export const ORBIT_MS = 7600;
export const MOON_MS = ORBIT_MS + 3150;
export const MARS_MS = ORBIT_MS + 3600; // from a low orbit onto the way to Mars, in a good launch window // and from there about 3.15 km/s more on the way to the Moon (trans-lunar injection)
export const needMs = (ch) => ch?.dvMs ?? ORBIT_MS;
export const ENGINES = {
  F1: { thrustSl: 1522000 * LBF_N, thrustVac: 1748200 * LBF_N, ispSl: 265.4, ispVac: 304.1, kg: 18000 * LB_KG, colour: "#ff9a4a" },
  RS25: { thrustSl: 491000 * LBF_N, thrustVac: 491000 * LBF_N, ispSl: 450, ispVac: 450, kg: 7775 * LB_KG, colour: "#9fd0ff" },
  RL10: { thrustSl: 24750 * LBF_N, thrustVac: 24750 * LBF_N, ispSl: 465.5, ispVac: 465.5, kg: 664 * LB_KG, colour: "#c8a6ff" },
  MERLIN: { thrustSl: 845e3, thrustVac: 914e3, ispSl: 282, ispVac: 311, kg: 470, colour: "#ffb066" },
  MVAC: { thrustSl: 981e3, thrustVac: 981e3, ispSl: 348, ispVac: 348, kg: 470, colour: "#ffd9a0" },
  // unlocked with stars (unlocks.js, with the sources of the numbers)
  RAPTOR: { thrustSl: 2256e3, thrustVac: 2530e3, ispSl: 327, ispVac: 347, kg: 1630, colour: "#7fe0ff", unlock: "raptor" },
};
export const SATURN_V = { liftoffKg: 6.2e6 * LB_KG, leoKg: 260000 * LB_KG };

// a design: { payloadT, stages: [{ engine, count, propT }] } (the first stage at the bottom); tonnes in the design, kg in the results
export const DEFAULT_DESIGN = { payloadT: 1, stages: [{ engine: "F1", count: 1, propT: 200 }] };
const MOON_START = { payloadT: 27, stages: [{ engine: "F1", count: 3, propT: 900 }, { engine: "RL10", count: 1, propT: 50 }] };

export function stageDry(stage) {
  const e = ENGINES[stage.engine];
  return stage.propT * 1000 * TANK_SHARE + e.kg * stage.count;
}
// the whole flight, stage by stage: mass at ignition and at burnout, Δv, burn time, and the thrust to weight at ignition
export function analyse(design, { gravityLoss = false } = {}) {
  const stages = design.stages;
  const above = (i) => design.payloadT * 1000 + stages.slice(i + 1).reduce((s, st) => s + stageDry(st) + st.propT * 1000, 0);
  const out = stages.map((st, i) => {
    const e = ENGINES[st.engine];
    const m0 = above(i) + stageDry(st) + st.propT * 1000;
    const m1 = m0 - st.propT * 1000;
    const isp = i === 0 ? (e.ispSl + e.ispVac) / 2 : e.ispVac; // the first stage starts in the air and ends nearly in vacuum
    const thrust = (i === 0 ? e.thrustSl : e.thrustVac) * st.count;
    const mdot = thrust / (isp * G0);
    const burn = (st.propT * 1000) / mdot;
    let dv = isp * G0 * Math.log(m0 / m1);
    const loss = i === 0 && gravityLoss ? G0 * burn : 0;
    dv -= loss;
    return { m0, m1, isp, thrust, burn, dv, loss, twr: thrust / (m0 * G0) };
  });
  const total = out.reduce((s, x) => s + x.dv, 0);
  return { stages: out, liftoffKg: out[0]?.m0 ?? 0, twr: out[0]?.twr ?? 0, dv: total, lifts: (out[0]?.twr ?? 0) > 1 };
}

export const CHALLENGES = [
  { id: "liftoff", payloadT: 1, need: (r) => r.lifts },
  { id: "orbit", payloadT: 1, need: (r) => r.lifts && r.dv >= ORBIT_MS },
  { id: "heavy", payloadT: 50, need: (r) => r.lifts && r.dv >= ORBIT_MS },
  { id: "gravity", payloadT: 5, gravityLoss: true, need: (r) => r.lifts && r.dv >= ORBIT_MS },
  { id: "saturn", payloadT: 118, gravityLoss: true, need: (r) => r.lifts && r.dv >= ORBIT_MS },
  // the first step of the Moon programme: about what SLS Block 1 sends towards the Moon (27 t, NASA)
  // the Falcon 9 rebuilt: nine Merlin engines under one Merlin Vacuum, about 12 t into orbit in this model (the real rocket: up to 22.8 t, SpaceX)
  { id: "falcon9", payloadT: 12, gravityLoss: true, need: (r) => r.lifts && r.dv >= ORBIT_MS },
  { id: "mars", payloadT: 20, dvMs: MARS_MS, need: (r) => r.lifts && r.dv >= MARS_MS },
  { id: "moon", payloadT: 27, dvMs: MOON_MS, need: (r) => r.lifts && r.dv >= MOON_MS },
];
// the challenge counts only with at least its payload
export function meets(design, ch) {
  if (design.payloadT < ch.payloadT) return false;
  return ch.need(analyse(design, { gravityLoss: !!ch.gravityLoss }));
}
// why a design fails, as a key of the explanations
export function verdict(design, ch) {
  const r = analyse(design, { gravityLoss: !!ch?.gravityLoss });
  if (ch && design.payloadT < ch.payloadT) return "payload";
  if (!r.lifts) return "heavy";
  if (ch?.id === "liftoff") return "lifted";
  if (r.dv < needMs(ch)) return "slow";
  return "ok";
}
// The workshop finds a rocket for a mission when somebody cannot: the lightest one of a coarse grid that still does the mission (one stage,
// then two, then three; the first number of stages that has an answer wins). null when nothing of the grid does it.
export function solveDesign(ch) {
  const names = Object.keys(ENGINES).filter((n) => !ENGINES[n].unlock); // (the helper and the stars stay with the parts everybody has)
  const counts = [1, 2, 3, 4, 5, 7, 9];
  const props = [10, 20, 40, 80, 150, 300, 600, 1000, 1600, 2400, 3000];
  const options = [];
  for (const engine of names) for (const count of counts) for (const propT of props) options.push({ engine, count, propT });
  const payloadT = ch.payloadT;
  let best = null;
  const consider = (stages) => {
    const d = { payloadT, stages };
    if (!meets(d, ch)) return;
    const r = analyse(d, { gravityLoss: !!ch.gravityLoss });
    // with a margin, and with thrust enough in every stage (a stage that could hardly move its load would be no answer)
    if (r.twr < 1.2 || r.stages.some((x) => x.twr < 0.25)) return;
    if (ch.id !== "liftoff" && r.dv < needMs(ch) * 1.05) return;
    if (!best || r.liftoffKg < best.kg) best = { kg: r.liftoffKg, design: d };
  };
  for (const a of options) consider([a]);
  if (best) return best.design;
  for (const a of options) for (const b of options) consider([a, b]);
  if (best) return best.design;
  // three stages: the upper two with a smaller grid, the engines of the upper stages are the sparing ones
  const upper = options.filter((o) => o.engine !== "F1" && o.count <= 5 && o.propT <= 1600);
  for (const a of options) for (const b of upper) for (const c of upper) consider([a, b, c]);
  return best?.design ?? null;
}
// The stars for a design that does a mission: one for doing it, a second for doing it with a margin (5 % more speed than an orbit needs, or
// a thrust of 1.5 times the weight for the liftoff), a third for a light rocket (at most 2.5 times the weight of the lightest one that
// solveDesign finds). Returns { stars, reserve, light, limitKg, kg }; 0 stars when the mission is not done.
const lightestKg = {};
export function rating(design, ch) {
  const r = analyse(design, { gravityLoss: !!ch.gravityLoss });
  if (!meets(design, ch)) return { stars: 0, reserve: false, light: false, limitKg: 0, kg: r.liftoffKg };
  if (lightestKg[ch.id] === undefined) {
    const found = solveDesign(ch);
    lightestKg[ch.id] = found ? analyse(found, { gravityLoss: !!ch.gravityLoss }).liftoffKg : Infinity;
  }
  const limitKg = lightestKg[ch.id] * 2.5;
  const reserve = ch.id === "liftoff" ? r.twr >= 1.5 : r.dv >= needMs(ch) * 1.05;
  const light = r.liftoffKg <= limitKg;
  return { stars: 1 + (reserve ? 1 : 0) + (light ? 1 : 0), reserve, light, limitKg, kg: r.liftoffKg };
}
export function clean(design) {
  const n = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
  const stages = (Array.isArray(design?.stages) ? design.stages : []).slice(0, 3).map((s) => ({
    engine: ENGINES[s?.engine] ? s.engine : "F1",
    count: Math.round(n(s?.count, 1, 9, 1)),
    propT: n(s?.propT, 1, 3000, 100),
  }));
  return { payloadT: n(design?.payloadT, 0.1, 150, 1), stages: stages.length ? stages : structuredClone(DEFAULT_DESIGN.stages) };
}

// ---------------------------------------------------------------- the workshop (the page)

const TEXT = {
  en: {
    marsLine: "To Mars: 7,600 m/s into orbit and about 3,600 m/s more, 11,200 m/s together.",
    marsOk: "Done! The rocket is fast enough for the way to Mars.",
    marsSlow: "It flies, but is too slow for Mars. It needs 11,200 m/s: try another stage with a thrifty engine.",
    marsReserve: "With a margin: at least 5 % more speed than the way to Mars needs",
    moonLine: "To the Moon: 7,600 m/s into orbit and about 3,150 m/s more, 10,750 m/s together.",
    moonOk: "Done! The rocket is fast enough for the way to the Moon.",
    moonSlow: "It flies, but is too slow for the Moon. It needs 10,750 m/s: try another stage with a thrifty engine.",
    moonReserve: "With a margin: at least 5 % more speed than the way to the Moon needs",
    chShort: { mars: "Mars", moon: "Moon", liftoff: "Liftoff", orbit: "Orbit", heavy: "Heavy", gravity: "Gravity", saturn: "Saturn V", falcon9: "Falcon 9" },
    chGoal: {
      mars: "Send 20 t towards Mars.",
      moon: "Send 27 t towards the Moon.",
      liftoff: "Lift off with 1 t of payload.",
      orbit: "Bring 1 t into orbit.",
      heavy: "Bring 50 t into orbit.",
      gravity: "Bring 5 t into orbit, with the loss to gravity.",
      saturn: "Bring 118 t into orbit, like the Saturn V.",
      falcon9: "Bring 12 t into orbit with Merlin engines, like the Falcon 9.",
    },
    missionOf: (i, n) => `Mission ${i} of ${n}`,
    chkLift: "The rocket lifts off",
    chkSpeed: (v) => `Speed at least ${v} m/s`,
    chkPayload: (t) => `Payload at least ${t} t`,
    readyHead: "Ready to launch",
    readySub: (m) => `Mission “${m}”: this rocket can do it.`,
    slowHead: "Not fast enough yet",
    slowSub: (v) => `${v} m/s are missing. Add propellant or another stage.`,
    weakHead: "Too weak to lift off",
    orbitLine: "Orbit speed: 7,600 m/s. At this speed a rocket stays in orbit.",
    guideTitle: "Quick guide",
    statsTitle: "Flight readiness",
    countHint: "More engines: more thrust, but also more weight.",
    propHint: "More propellant: more speed, but a heavier rocket.",
    payloadHint: "The payload is what has to go up. Every tonne makes it harder.",
    resultTitle: ["Not yet", "Mission done!", "Mission done, with a margin!", "Perfect: done, with a margin, and light!"],
    star1: "Mission done",
    star2: (ch) => (ch === "liftoff" ? "With a margin: thrust at least 1.5 times the weight" : "With a margin: at least 5 % more speed than an orbit needs"),
    star3: (t) => `Built light: at most ${t} t at liftoff`,
    resultNums: (dv, pay, t) => `Speed ${dv} m/s · payload ${pay} t · liftoff weight ${t} t`,
    stars: (n) => `${n} of 3 stars`,
    whyBottom: (x) => `It has to lift everything: thrust ÷ weight is ${x}.`,
    whyUpper: "Here the economy of the engine counts: the stage below is already gone.",
    whySum: (dv, goal) => `Together ${dv} m/s. An orbit needs ${goal} m/s.`,
    undoSolve: "Take back my rocket",
    solveBtn: "Solve",
    solveTitle: "Solve the open mission for me",
    solveNote: "This is one rocket that does the mission. Look at which engines and how much propellant it has, then press Launch.",
    solveNone: "No answer was found for this mission.",
    guideGoal: "Build a rocket that is fast enough to circle the Earth.",
    steps: [
      ["Pick an engine", "The engine pushes the rocket up. Use the arrows to take another one. The first one is fine."],
      ["Set the propellant", "More propellant makes it faster, but also heavier. Move the slider and watch the bar."],
      ["Launch", "When the bar reaches 100 %, the rocket stays in orbit. Then press Launch."],
      ["Did it work?", "Then choose the next mission. If not, change something and launch again."],
    ],
    stageExplain: "A stage is a part of the rocket with its own engines and tanks. When it is empty, it is dropped.",
    goalLine: "Goal: 7,600 m/s. With that speed a rocket stays in orbit around the Earth.",
    statusWeak: "Too weak: the thrust is smaller than the weight, so the rocket stays on the pad. Use more engines or less propellant.",
    statusSlow: "It lifts off, but it is not fast enough yet. Add propellant or a second stage.",
    statusOk: "That is enough for this mission. Press Launch!",
    engineDesc: { RAPTOR: "Engine of SpaceX Starship, burns methane: much thrust for little weight. Unlocked with stars.", MERLIN: "Engine of the Falcon 9 first stage: nine of them lift about 550 t. Reusable.", MVAC: "The Falcon 9 upper stage engine, with a big bell for vacuum.", F1: "Very strong. Made for the first stage.", RS25: "Strong and economical. For big rockets.", RL10: "Weak but very economical. For upper stages." },
    twrLine: (x) => `Thrust ÷ weight: ${x} (must be above 1 to lift off)`,
    sub: "Build. Test. Launch.",
    chooseMission: "Missions",
    nextMission: "Next mission",
    yourRocket: "Rocket type",
    config: "Configuration",
    startMass: "Weight at start",
    dvTotal: "Speed (Δv)",
    isp: (a) => `Efficiency (Isp ≈): ${a} s`,
    thrust: (k) => `Force: ${k} kN`,
    quickSave: "Save this rocket",
    quickSaved: "Saved",
    detailsTitle: "Numbers per stage",
    more: "More",
    nf: "en",
    title: "Rocket Engineer",
    intro: "Build a rocket from real engines. Will it lift off, and is it fast enough for an orbit around the Earth?",
    challenges: "Challenges",
    ch: {
      mars: ["To Mars", "20 t towards Mars: 3.6 km/s more than an orbit. A launch window opens about every 26 months."],
      moon: ["To the Moon", "27 t towards the Moon: 3.15 km/s more than an orbit, about what SLS Block 1 carries."],
      liftoff: ["Lift off", "1 t payload: the thrust must be larger than the weight."],
      orbit: ["Into orbit", "1 t payload to 7.6 km/s (ideal, without losses)."],
      heavy: ["Heavy load", "50 t payload to 7.6 km/s (ideal)."],
      gravity: ["Against gravity", "5 t to 7.6 km/s, with the loss to gravity of the first stage."],
      falcon9: ["Like the Falcon 9", "12 t to 7.6 km/s with Merlin engines and the loss to gravity. The real rocket carries up to 22.8 t (SpaceX); the model is more careful with the tanks."],
      saturn: ["Like the Saturn V", "118 t, about what the Saturn V took to low Earth orbit, with the loss to gravity."],
    },
    done: "done",
    payload: (t) => `Payload: ${t} t`,
    stageN: (i, n = 1) => `Stage ${i}${n > 1 ? (i === 1 ? " (bottom)" : i === n ? " (top)" : " (middle)") : ""}`,
    engines: { F1: "F-1", RS25: "RS-25", RL10: "RL10", MERLIN: "Merlin 1D", MVAC: "Merlin Vacuum", RAPTOR: "Raptor 2" },
    count: (n) => `Engines: ${n}`,
    prop: (t) => `Propellant: ${t} t`,
    addStage: "+ Stage",
    remove: "Remove",
    launch: "Launch",
    again: "Back to the pad",
    mass: (t) => `Mass at liftoff: ${t} t`,
    twr: (x) => `Thrust ÷ weight at liftoff: ${x}`,
    dvStage: (i, v, s) => `Stage ${i}: ${v} m/s in ${s} s`,
    dv: (v) => `Speed gained: ${v} m/s of 7,600 m/s`,
    loss: (v) => `of it lost to gravity in stage 1: ${v} m/s`,
    verdicts: {
      ok: "Made it! The rocket reaches the speed for an orbit.",
      lifted: "It lifts off! The thrust is larger than the weight. Next challenge: into orbit.",
      heavy: "It does not lift off: the thrust is smaller than the weight. Use more or stronger engines, or less propellant and payload.",
      slow: "It flies, but too slowly for an orbit. More propellant helps less and less, because it has to be lifted too. Try another stage: it leaves the empty tanks behind.",
      payload: "This challenge needs more payload.",
    },
    why: "Why?",
    whyText: [
      "A rocket pushes gas backwards, and the gas pushes the rocket forwards (Newton's third law).",
      "How much speed it gains is given by the rocket equation (NASA Glenn): Δv = Isp · g0 · ln(full mass ÷ empty mass).",
      "Isp, the specific impulse, says how well an engine uses its propellant: the RL10 with hydrogen reaches about 465 s, the F-1 with kerosene about 265 to 304 s.",
      "The logarithm is the catch: twice the propellant does not give twice the speed. That is why rockets drop empty stages.",
    ],
    left: "What the model leaves out: the drag of the air, the turn of the flight, and the lower thrust of the RS-25 and RL10 at the ground (only the F-1 and the Raptor have both values). The first stage uses the mean of its Isp at the ground and in vacuum. Tanks and structure: assumed 10 % of the propellant. The speed is the ideal one; real rockets need more.",
    compare: (t, p) => `For comparison, the Saturn V: about ${t} t at liftoff, about ${p} t to low Earth orbit (NASA).`,
    saveTitle: "Your rockets",
    saveName: "Name",
    save: "Save",
    load: "Load",
    del: "Delete",
    none: "No rocket saved yet.",
    saved: "Saved in this browser (and in your account, if you have one).",
    sources: "Sources: NASA (engines, Saturn V, ISS), NASA Glenn (rocket equation, Isp). Details in the code, rocketsim.js.",
  },
  de: {
    marsLine: "Zum Mars: 7.600 m/s in die Umlaufbahn und noch etwa 3.600 m/s dazu, zusammen 11.200 m/s.",
    marsOk: "Geschafft! Die Rakete ist schnell genug für den Weg zum Mars.",
    marsSlow: "Sie fliegt, ist aber zu langsam für den Mars. Sie braucht 11.200 m/s: Versuch eine weitere Raketenstufe mit sparsamem Triebwerk.",
    marsReserve: "Mit Reserve: mindestens 5 % mehr Geschwindigkeit, als der Weg zum Mars braucht",
    moonLine: "Zum Mond: 7.600 m/s in die Umlaufbahn und noch etwa 3.150 m/s dazu, zusammen 10.750 m/s.",
    moonOk: "Geschafft! Die Rakete ist schnell genug für den Weg zum Mond.",
    moonSlow: "Sie fliegt, ist aber zu langsam für den Mond. Sie braucht 10.750 m/s: Versuch eine weitere Raketenstufe mit sparsamem Triebwerk.",
    moonReserve: "Mit Reserve: mindestens 5 % mehr Geschwindigkeit, als der Weg zum Mond braucht",
    chShort: { mars: "Mars", moon: "Mond", liftoff: "Abheben", orbit: "Orbit", heavy: "Last", gravity: "Schwerkraft", saturn: "Saturn V", falcon9: "Falcon 9" },
    chGoal: {
      mars: "Schicke 20 t auf den Weg zum Mars.",
      moon: "Schicke 27 t auf den Weg zum Mond.",
      liftoff: "Hebe mit 1 t Nutzlast ab.",
      orbit: "Bringe 1 t in die Umlaufbahn.",
      heavy: "Bringe 50 t in die Umlaufbahn.",
      gravity: "Bringe 5 t in die Umlaufbahn, mit dem Verlust an die Schwerkraft.",
      saturn: "Bringe 118 t in die Umlaufbahn, wie die Saturn V.",
      falcon9: "Bringe 12 t mit Merlin-Triebwerken in die Umlaufbahn, wie die Falcon 9.",
    },
    missionOf: (i, n) => `Mission ${i} von ${n}`,
    chkLift: "Die Rakete hebt ab",
    chkSpeed: (v) => `Geschwindigkeit mindestens ${v} m/s`,
    chkPayload: (t) => `Nutzlast mindestens ${t} t`,
    readyHead: "Bereit zum Start",
    readySub: (m) => `Mission „${m}“: Das schafft diese Rakete.`,
    slowHead: "Noch zu langsam",
    slowSub: (v) => `Es fehlen noch ${v} m/s. Gib Treibstoff dazu oder füge eine weitere Raketenstufe hinzu.`,
    weakHead: "Zu schwach zum Abheben",
    orbitLine: "Umlaufbahn-Geschwindigkeit: 7.600 m/s. Damit bleibt eine Rakete im Orbit.",
    guideTitle: "Kurzanleitung",
    statsTitle: "Flugbereitschaft",
    countHint: "Mehr Triebwerke: mehr Schub, aber auch mehr Gewicht.",
    propHint: "Mehr Treibstoff: mehr Geschwindigkeit, aber eine schwerere Rakete.",
    payloadHint: "Die Nutzlast ist das, was nach oben soll. Jede Tonne mehr macht es schwerer.",
    resultTitle: ["Noch nicht", "Mission geschafft!", "Mission geschafft, mit Reserve!", "Perfekt: geschafft, mit Reserve und leicht gebaut!"],
    star1: "Mission geschafft",
    star2: (ch) => (ch === "liftoff" ? "Mit Reserve: Schub mindestens das 1,5-Fache des Gewichts" : "Mit Reserve: mindestens 5 % mehr Geschwindigkeit, als eine Umlaufbahn braucht"),
    star3: (t) => `Leicht gebaut: höchstens ${t} t beim Start`,
    resultNums: (dv, pay, t) => `Geschwindigkeit ${dv} m/s · Nutzlast ${pay} t · Startgewicht ${t} t`,
    stars: (n) => `${n} von 3 Sternen`,
    whyBottom: (x) => `Sie muss alles anheben: Schub ÷ Gewicht ist ${x}.`,
    whyUpper: "Hier zählt, wie sparsam das Triebwerk ist: Die Raketenstufe darunter ist schon weg.",
    whySum: (dv, goal) => `Zusammen ${dv} m/s. Eine Umlaufbahn braucht ${goal} m/s.`,
    undoSolve: "Meine Rakete zurückholen",
    solveBtn: "Lösen",
    solveTitle: "Die offene Mission automatisch lösen",
    solveNote: "Das ist eine Rakete, die die Mission schafft. Schau dir an, welche Triebwerke und wie viel Treibstoff sie hat, und drücke dann Starten.",
    solveNone: "Für diese Mission wurde keine Lösung gefunden.",
    guideGoal: "Baue eine Rakete, die schnell genug ist, um die Erde zu umkreisen.",
    steps: [
      ["Triebwerk wählen", "Das Triebwerk schiebt die Rakete nach oben. Mit den Pfeilen wählst du ein anderes. Das erste passt schon."],
      ["Treibstoff einstellen", "Mehr Treibstoff macht schneller, aber auch schwerer. Schiebe den Regler und schau auf den Balken."],
      ["Starten", "Erreicht der Balken 100 %, bleibt die Rakete im Orbit. Dann drücke Starten."],
      ["Geklappt?", "Dann wähle die nächste Mission. Sonst ändere etwas und starte noch einmal."],
    ],
    stageExplain: "Eine Raketenstufe ist ein Teil der Rakete mit eigenen Triebwerken und Tanks. Ist sie leer, wird sie abgeworfen.",
    goalLine: "Ziel: 7.600 m/s. Mit dieser Geschwindigkeit bleibt eine Rakete in der Umlaufbahn um die Erde.",
    statusWeak: "Zu schwach: Der Schub ist kleiner als das Gewicht, die Rakete bleibt am Boden. Nimm mehr Triebwerke oder weniger Treibstoff.",
    statusSlow: "Sie hebt ab, ist aber noch nicht schnell genug. Gib Treibstoff dazu oder füge eine zweite Raketenstufe hinzu.",
    statusOk: "Das reicht für diese Mission. Drücke Starten!",
    engineDesc: { RAPTOR: "Triebwerk des SpaceX Starship, verbrennt Methan: viel Schub bei wenig Gewicht. Mit Sternen freigeschaltet.", MERLIN: "Triebwerk der ersten Stufe der Falcon 9: neun davon heben etwa 550 t. Wiederverwendbar.", MVAC: "Oberstufentriebwerk der Falcon 9, mit großer Düse für das Vakuum.", F1: "Sehr kräftig. Gebaut für die unterste Raketenstufe.", RS25: "Stark und sparsam. Für große Raketen.", RL10: "Schwach, aber sehr sparsam. Für obere Raketenstufen." },
    twrLine: (x) => `Schub ÷ Gewicht: ${x} (muss über 1 liegen, damit sie abhebt)`,
    sub: "Baue. Teste. Starte.",
    chooseMission: "Missionen",
    nextMission: "Nächste Mission",
    yourRocket: "Raketen-Typ",
    config: "Konfiguration",
    startMass: "Gewicht beim Start",
    dvTotal: "Geschwindigkeit (Δv)",
    isp: (a) => `Effizienz (Isp ≈): ${a} s`,
    thrust: (k) => `Kraft: ${k} kN`,
    quickSave: "Diese Rakete speichern",
    quickSaved: "Gespeichert",
    detailsTitle: "Zahlen je Raketenstufe",
    more: "Mehr",
    nf: "de",
    title: "Raketen-Werkstatt",
    intro: "Bau eine Rakete aus echten Triebwerken. Hebt sie ab, und ist sie schnell genug für eine Bahn um die Erde?",
    challenges: "Aufgaben",
    ch: {
      mars: ["Zum Mars", "20 t auf den Weg zum Mars: 3,6 km/s mehr als für eine Umlaufbahn. Ein Startfenster öffnet sich etwa alle 26 Monate."],
      moon: ["Zum Mond", "27 t auf den Weg zum Mond: 3,15 km/s mehr als für eine Umlaufbahn, etwa so viel wie SLS Block 1 schafft."],
      liftoff: ["Abheben", "1 t Nutzlast: Der Schub muss größer sein als das Gewicht."],
      orbit: ["In den Orbit", "1 t Nutzlast auf 7,6 km/s (ideal, ohne Verluste)."],
      heavy: ["Schwere Last", "50 t Nutzlast auf 7,6 km/s (ideal)."],
      gravity: ["Gegen die Schwerkraft", "5 t auf 7,6 km/s, mit dem Verlust an die Schwerkraft in der ersten Raketenstufe."],
      falcon9: ["Wie die Falcon 9", "12 t auf 7,6 km/s mit Merlin-Triebwerken und dem Verlust an die Schwerkraft. Die echte Rakete trägt bis 22,8 t (SpaceX); das Modell rechnet die Tanks vorsichtiger."],
      saturn: ["Wie die Saturn V", "118 t, etwa so viel, wie die Saturn V in eine niedrige Erdbahn brachte, mit dem Verlust an die Schwerkraft."],
    },
    done: "geschafft",
    payload: (t) => `Nutzlast: ${t} t`,
    stageN: (i, n = 1) => `Raketenstufe ${i}${n > 1 ? (i === 1 ? " (unten)" : i === n ? " (oben)" : " (Mitte)") : ""}`,
    engines: { F1: "F-1", RS25: "RS-25", RL10: "RL10", MERLIN: "Merlin 1D", MVAC: "Merlin Vacuum", RAPTOR: "Raptor 2" },
    count: (n) => `Triebwerke: ${n}`,
    prop: (t) => `Treibstoff: ${t} t`,
    addStage: "+ Raketenstufe",
    remove: "Entfernen",
    launch: "Starten",
    again: "Zurück zur Startrampe",
    mass: (t) => `Masse beim Start: ${t} t`,
    twr: (x) => `Schub ÷ Gewicht beim Start: ${x}`,
    dvStage: (i, v, s) => `Raketenstufe ${i}: ${v} m/s in ${s} s`,
    dv: (v) => `Gewonnene Geschwindigkeit: ${v} m/s von 7.600 m/s`,
    loss: (v) => `davon an die Schwerkraft verloren in Raketenstufe 1: ${v} m/s`,
    verdicts: {
      ok: "Geschafft! Die Rakete erreicht die Geschwindigkeit für eine Erdbahn.",
      lifted: "Sie hebt ab! Der Schub ist größer als das Gewicht. Nächste Aufgabe: in den Orbit.",
      heavy: "Sie hebt nicht ab: Der Schub ist kleiner als das Gewicht. Nimm mehr oder stärkere Triebwerke, oder weniger Treibstoff und Nutzlast.",
      slow: "Sie fliegt, aber zu langsam für eine Erdbahn. Mehr Treibstoff hilft immer weniger, weil er selbst mitgehoben werden muss. Versuch eine weitere Raketenstufe: Sie lässt die leeren Tanks zurück.",
      payload: "Für diese Aufgabe braucht es mehr Nutzlast.",
    },
    why: "Warum?",
    whyText: [
      "Eine Rakete stößt Gas nach hinten, und das Gas stößt die Rakete nach vorn (Newtons drittes Gesetz).",
      "Wie viel Geschwindigkeit sie gewinnt, sagt die Raketengleichung (NASA Glenn): Δv = Isp · g0 · ln(volle Masse ÷ leere Masse).",
      "Isp, der spezifische Impuls, sagt, wie gut ein Triebwerk seinen Treibstoff nutzt: Das RL10 mit Wasserstoff erreicht etwa 465 s, das F-1 mit Kerosin etwa 265 bis 304 s.",
      "Der Logarithmus ist der Haken: Doppelt so viel Treibstoff gibt nicht doppelt so viel Geschwindigkeit. Darum werfen Raketen leere Raketenstufen ab.",
    ],
    left: "Was das Modell weglässt: den Luftwiderstand, das Kippen der Flugbahn und den kleineren Schub von RS-25 und RL10 am Boden (nur bei F-1 und Raptor sind beide Werte bekannt). Die erste Stufe rechnet mit dem Mittel ihres Isp am Boden und im Vakuum. Tanks und Struktur: angenommen 10 % des Treibstoffs. Die Geschwindigkeit ist die ideale; echte Raketen brauchen mehr.",
    compare: (t, p) => `Zum Vergleich die Saturn V: etwa ${t} t beim Start, etwa ${p} t in eine niedrige Erdbahn (NASA).`,
    saveTitle: "Deine Raketen",
    saveName: "Name",
    save: "Speichern",
    load: "Laden",
    del: "Löschen",
    none: "Noch keine Rakete gespeichert.",
    saved: "Gespeichert in diesem Browser (und im Konto, falls du eins hast).",
    sources: "Quellen: NASA (Triebwerke, Saturn V, ISS), NASA Glenn (Raketengleichung, Isp). Einzelheiten im Code, rocketsim.js.",
  },
  ja: {
    readyHead: "打ち上げ準備完了",
    readySub: (m) => `ミッション「${m}」: このロケットならできます。`,
    slowHead: "まだ速さが足りません",
    slowSub: (v) => `あと${v} m/s足りません。推進剤を足すか、もう1段加えましょう。`,
    weakHead: "弱すぎて浮き上がれません",
    goalLine: "目標: 7,600 m/s。この速さなら、ロケットは地球のまわりの軌道にとどまります。",
    statusWeak: "弱すぎます: 推力が重さより小さいので、ロケットは発射台から動きません。エンジンを増やすか、推進剤を減らしましょう。",
    statusSlow: "浮き上がりますが、まだ速さが足りません。推進剤を足すか、2段目を加えましょう。",
    statusOk: "このミッションには十分です。発射を押しましょう!",
    nextMission: "次のミッション",
    config: "構成",
    quickSaved: "保存しました",
    marsLine: "火星へ：軌道まで7,600 m/s、さらに約3,600 m/s、合計11,200 m/s。",
    marsOk: "成功！火星へ向かうのに十分な速さです。",
    marsSlow: "飛びますが、火星には遅すぎます。11,200 m/sが必要です。燃費のよいエンジンの段を追加してみよう。",
    marsReserve: "余裕あり：火星へ必要な速さより5 %以上速い",
    moonLine: "月へ：軌道まで7,600 m/s、さらに約3,150 m/s、合計10,750 m/s。",
    moonOk: "成功！月へ向かうのに十分な速さです。",
    moonSlow: "飛びますが、月には遅すぎます。10,750 m/sが必要です。燃費のよいエンジンの段を追加してみよう。",
    moonReserve: "余裕あり：月へ必要な速さより5 %以上速い",
    chShort: { mars: "火星", moon: "月", liftoff: "離陸", orbit: "軌道", heavy: "重い荷", gravity: "重力", saturn: "サターンV", falcon9: "ファルコン9" },
    chGoal: {
      mars: "20 tを火星へ向けて送る。",
      moon: "27 tを月へ向けて送る。",
      liftoff: "ペイロード1 tで離陸しよう。",
      orbit: "1 tを軌道に乗せよう。",
      heavy: "50 tを軌道に乗せよう。",
      gravity: "5 tを軌道に乗せよう（重力による損失あり）。",
      saturn: "サターンVのように118 tを軌道に乗せよう。",
      falcon9: "ファルコン9のように、マーリンエンジンで12 tを軌道に乗せよう。",
    },
    chkLift: "ロケットが離陸する",
    chkPayload: (t) => `ペイロード ${t} t 以上`,
    chkSpeed: (v) => `速度 ${v} m/s 以上`,
    chooseMission: "ミッション",
    detailsTitle: "段ごとの数値",
    dvTotal: "速度 (Δv)",
    engineDesc: { RAPTOR: "SpaceXスターシップのエンジン。メタンを燃やし、軽いのに推力が大きい。星で解放。", MERLIN: "ファルコン9の第1段エンジン。9基で約550 tを持ち上げる。再使用できる。", MVAC: "ファルコン9の上段エンジン。真空用の大きなノズル。", F1: "とても強力。最下段用。", RS25: "強力で燃費が良い。大型ロケット用。", RL10: "非力だが非常に燃費が良い。上段用。" },
    guideGoal: "地球を周回できる速さのロケットを作ろう。",
    guideTitle: "かんたんガイド",
    isp: (a) => `効率 (Isp ≈): ${a} 秒`,
    missionOf: (i, n) => `ミッション ${i} / ${n}`,
    more: "もっと見る",
    orbitLine: "軌道速度: 7,600 m/s。この速さでロケットは軌道にとどまります。",
    quickSave: "このロケットを保存",
    resultNums: (dv, pay, t) => `速度 ${dv} m/s · ペイロード ${pay} t · 打ち上げ重量 ${t} t`,
    resultTitle: ["まだです", "ミッション達成！", "ミッション達成、余裕あり！", "完璧: 達成、余裕あり、しかも軽い！"],
    solveBtn: "解く",
    solveNone: "このミッションの答えは見つかりませんでした。",
    solveNote: "ミッションを達成するロケットの一例です。エンジンと推進剤の量を見てから、打ち上げを押してください。",
    solveTitle: "開いているミッションを自動で解く",
    stageExplain: "段とは、専用のエンジンとタンクを持つロケットの一部です。空になると切り離されます。",
    star1: "ミッション達成",
    star2: (ch) => (ch === "liftoff" ? "余裕あり: 推力が重量の1.5倍以上" : "余裕あり: 軌道に必要な速度より5 %以上速い"),
    star3: (t) => `軽量: 打ち上げ時 ${t} t 以下`,
    stars: (n) => `星 ${n} / 3`,
    startMass: "打ち上げ時の重量",
    statsTitle: "打ち上げ準備",
    countHint: "エンジンを増やすと推力が増えますが、重くもなります。",
    propHint: "燃料を増やすと速くなりますが、ロケットは重くなります。",
    payloadHint: "ペイロードは宇宙へ運ぶ荷物です。1トン増えるごとに難しくなります。",
    steps: [
      ["エンジンを選ぶ", "エンジンがロケットを押し上げます。矢印で別のエンジンに変えられます。最初のままでも大丈夫です。"],
      ["推進剤を決める", "推進剤が多いと速くなりますが、重くもなります。スライダーを動かして、バーを見てください。"],
      ["打ち上げ", "バーが100 %に届けば、ロケットは軌道にとどまります。そうしたら打ち上げを押します。"],
      ["うまくいった？", "それなら次のミッションを選びます。だめなら、何かを変えてもう一度打ち上げます。"],
    ],
    sub: "作る。試す。打ち上げる。",
    thrust: (k) => `推力: ${k} kN`,
    twrLine: (x) => `推力 ÷ 重量: ${x}（離陸には1より大きい必要があります）`,
    undoSolve: "自分のロケットを戻す",
    whyBottom: (x) => `全体を持ち上げる必要があります: 推力 ÷ 重量は ${x} です。`,
    whySum: (dv, goal) => `合計 ${dv} m/s。軌道には ${goal} m/s が必要です。`,
    whyUpper: "ここではエンジンの燃費が重要です: 下の段はもう切り離されています。",
    yourRocket: "ロケットの種類",
    nf: "ja",
    title: "ロケット工房",
    intro: "本物のエンジンでロケットを作りましょう。打ち上がるでしょうか。地球を回る軌道に乗れるほど速くなるでしょうか。",
    challenges: "課題",
    ch: {
      mars: ["火星へ", "20 tを火星へ。軌道より3.6 km/s多く必要。打ち上げの好機は約26か月ごとです。"],
      moon: ["月へ", "27 tを月へ。軌道より3.15 km/s多く必要で、SLS Block 1の能力とほぼ同じ。"],
      liftoff: ["打ち上げ", "ペイロード1 t：推力が重さより大きくなければなりません。"],
      orbit: ["軌道へ", "ペイロード1 tを秒速7.6 kmに（理想値、損失なし）。"],
      heavy: ["重い荷物", "ペイロード50 tを秒速7.6 kmに（理想値）。"],
      gravity: ["重力に逆らって", "5 tを秒速7.6 kmに。第1段の重力による損失を含みます。"],
      falcon9: ["ファルコン9のように", "マーリンエンジンで12 tを秒速7.6 kmへ(重力損失あり)。本物は最大22.8 t(SpaceX)。モデルはタンクを重めに見積もります。"],
      saturn: ["サターンVのように", "118 t。サターンVが地球低軌道に運んだ量とほぼ同じで、重力による損失を含みます。"],
    },
    done: "達成",
    payload: (t) => `ペイロード：${t} t`,
    stageN: (i) => `第${i}段`,
    engines: { F1: "F-1", RS25: "RS-25", RL10: "RL10", MERLIN: "Merlin 1D", MVAC: "Merlin Vacuum", RAPTOR: "Raptor 2" },
    count: (n) => `エンジン：${n}基`,
    prop: (t) => `推進剤：${t} t`,
    addStage: "上に段を追加",
    remove: "削除",
    launch: "打ち上げ",
    again: "発射台に戻る",
    mass: (t) => `打ち上げ時の質量：${t} t`,
    twr: (x) => `打ち上げ時の推力÷重さ：${x}`,
    dvStage: (i, v, s) => `第${i}段：${v} m/s（${s}秒）`,
    dv: (v) => `得た速度：7,600 m/sのうち${v} m/s`,
    loss: (v) => `そのうち第1段で重力により失った分：${v} m/s`,
    verdicts: {
      ok: "成功！ロケットは地球を回る軌道に必要な速度に達します。",
      lifted: "打ち上がりました！推力が重さより大きいからです。次の課題：軌道へ。",
      heavy: "打ち上がりません：推力が重さより小さいからです。エンジンを増やすか強いものにするか、推進剤とペイロードを減らしましょう。",
      slow: "飛びますが、軌道には遅すぎます。推進剤を増やしても効果はだんだん小さくなります。推進剤そのものも持ち上げなければならないからです。上に段を追加してみましょう：空のタンクを切り離せます。",
      payload: "この課題にはもっと多くのペイロードが必要です。",
    },
    why: "なぜ？",
    whyText: [
      "ロケットはガスを後ろへ押し出し、ガスはロケットを前へ押します（ニュートンの第三法則）。",
      "どれだけ速度を得るかはロケット方程式で決まります（NASA Glenn）：Δv = Isp · g0 · ln(満タンの質量 ÷ 空の質量)。",
      "Isp（比推力）は、エンジンが推進剤をどれだけうまく使うかを示します：水素を使うRL10は約465秒、ケロシンを使うF-1は約265〜304秒です。",
      "対数が落とし穴です：推進剤を2倍にしても速度は2倍になりません。だからロケットは空になった段を切り離します。",
    ],
    left: "このモデルが省いているもの：空気抵抗、飛行経路の傾き、地上でのRS-25とRL10の小さな推力（両方の値がわかっているのはF-1とラプターだけです）。第1段は地上と真空でのIspの平均で計算します。タンクと構造：推進剤の10 %と仮定。速度は理想値で、本物のロケットはもっと必要です。",
    compare: (t, p) => `比較のためにサターンV：打ち上げ時に約${t} t、地球低軌道へ約${p} t（NASA）。`,
    saveTitle: "あなたのロケット",
    saveName: "名前",
    save: "保存",
    load: "読み込む",
    del: "削除",
    none: "まだ保存されたロケットはありません。",
    saved: "このブラウザに保存しました（アカウントがあればアカウントにも）。",
    sources: "出典：NASA（エンジン、サターンV、ISS）、NASA Glenn（ロケット方程式、Isp）。詳しくはコードrocketsim.jsにあります。",
  },
  bg: {
    readyHead: "Готова за изстрелване",
    readySub: (m) => `Мисия „${m}“: тази ракета се справя.`,
    slowHead: "Още не е достатъчно бърза",
    slowSub: (v) => `Липсват още ${v} m/s. Добави гориво или още един ракетен етап.`,
    weakHead: "Твърде слаба, за да се вдигне",
    goalLine: "Цел: 7600 m/s. С тази скорост ракетата остава в орбита около Земята.",
    statusWeak: "Твърде слаба: тягата е по-малка от теглото, затова ракетата остава на площадката. Вземи повече двигатели или по-малко гориво.",
    statusSlow: "Тя се вдига, но още не е достатъчно бърза. Добави гориво или втори етап.",
    statusOk: "Това стига за тази мисия. Натисни Старт!",
    nextMission: "Следваща мисия",
    config: "Конфигурация",
    quickSaved: "Запазено",
    marsLine: "Към Марс: 7 600 m/s до орбита и още около 3 600 m/s, общо 11 200 m/s.",
    marsOk: "Успех! Ракетата е достатъчно бърза за пътя към Марс.",
    marsSlow: "Лети, но е твърде бавна за Марс. Трябват 11 200 m/s: добави степен с пестелив двигател.",
    marsReserve: "С резерв: поне 5 % по-висока скорост от нужната за Марс",
    moonLine: "Към Луната: 7 600 m/s до орбита и още около 3 150 m/s, общо 10 750 m/s.",
    moonOk: "Успех! Ракетата е достатъчно бърза за пътя към Луната.",
    moonSlow: "Лети, но е твърде бавна за Луната. Трябват 10 750 m/s: добави степен с пестелив двигател.",
    moonReserve: "С резерв: поне 5 % по-висока скорост от нужната за Луната",
    chShort: { mars: "Марс", moon: "Луна", liftoff: "Излитане", orbit: "Орбита", heavy: "Тежък", gravity: "Гравитация", saturn: "Сатурн V", falcon9: "Falcon 9" },
    chGoal: {
      mars: "Изпрати 20 t към Марс.",
      moon: "Изпрати 27 t към Луната.",
      liftoff: "Излети с 1 t полезен товар.",
      orbit: "Изведи 1 t в орбита.",
      heavy: "Изведи 50 t в орбита.",
      gravity: "Изведи 5 t в орбита, със загубата заради гравитацията.",
      saturn: "Изведи 118 t в орбита, като Сатурн V.",
      falcon9: "Изведи 12 t в орбита с двигатели Merlin, като Falcon 9.",
    },
    chkLift: "Ракетата излита",
    chkPayload: (t) => `Полезен товар поне ${t} t`,
    chkSpeed: (v) => `Скорост поне ${v} m/s`,
    chooseMission: "Мисии",
    detailsTitle: "Числа по степени",
    dvTotal: "Скорост (Δv)",
    engineDesc: { RAPTOR: "Двигател на SpaceX Starship, гори метан: голяма тяга при малко тегло. Отключва се със звезди.", MERLIN: "Двигател на първата степен на Falcon 9: девет вдигат около 550 t. Многократен.", MVAC: "Двигателят на горната степен на Falcon 9, с голяма дюза за вакуум.", F1: "Много мощен. Създаден за най-долната степен.", RS25: "Мощен и икономичен. За големи ракети.", RL10: "Слаб, но много икономичен. За горните степени." },
    guideGoal: "Построй ракета, достатъчно бърза, за да обиколи Земята.",
    guideTitle: "Кратко ръководство",
    isp: (a) => `Ефективност (Isp ≈): ${a} s`,
    missionOf: (i, n) => `Мисия ${i} от ${n}`,
    more: "Още",
    orbitLine: "Орбитална скорост: 7 600 m/s. С нея ракетата остава в орбита.",
    quickSave: "Запази тази ракета",
    resultNums: (dv, pay, t) => `Скорост ${dv} m/s · полезен товар ${pay} t · стартово тегло ${t} t`,
    resultTitle: ["Още не", "Мисията е изпълнена!", "Мисията е изпълнена, със запас!", "Перфектно: изпълнена, със запас и лека!"],
    solveBtn: "Реши",
    solveNone: "Не е намерен отговор за тази мисия.",
    solveNote: "Това е една ракета, която изпълнява мисията. Виж какви двигатели и колко гориво има, после натисни Старт.",
    solveTitle: "Реши отворената мисия вместо мен",
    stageExplain: "Степента е част от ракетата със свои двигатели и резервоари. Когато се изпразни, се изхвърля.",
    star1: "Мисията е изпълнена",
    star2: (ch) => (ch === "liftoff" ? "Със запас: тяга поне 1,5 пъти теглото" : "Със запас: поне 5 % повече скорост, отколкото иска орбитата"),
    star3: (t) => `Лека конструкция: най-много ${t} t при старта`,
    stars: (n) => `${n} от 3 звезди`,
    startMass: "Тегло при старта",
    statsTitle: "Готовност за полет",
    countHint: "Повече двигатели: повече тяга, но и повече тегло.",
    propHint: "Повече гориво: повече скорост, но по-тежка ракета.",
    payloadHint: "Полезният товар е това, което трябва да се качи. Всеки тон затруднява.",
    steps: [
      ["Избери двигател", "Двигателят тласка ракетата нагоре. Със стрелките избираш друг. Първият е добър."],
      ["Задай гориво", "Повече гориво дава по-голяма скорост, но и по-голямо тегло. Движи плъзгача и гледай лентата."],
      ["Старт", "Когато лентата стигне 100 %, ракетата остава в орбита. Тогава натисни Старт."],
      ["Получи ли се?", "Тогава избери следващата мисия. Ако не, промени нещо и стартирай отново."],
    ],
    sub: "Строй. Тествай. Стартирай.",
    thrust: (k) => `Сила: ${k} kN`,
    twrLine: (x) => `Тяга ÷ тегло: ${x} (трябва да е над 1, за да излети)`,
    undoSolve: "Върни моята ракета",
    whyBottom: (x) => `Трябва да вдигне всичко: тягата ÷ теглото е ${x}.`,
    whySum: (dv, goal) => `Общо ${dv} m/s. Орбитата иска ${goal} m/s.`,
    whyUpper: "Тук е важно двигателят да е икономичен: долната степен вече я няма.",
    yourRocket: "Вид ракета",
    nf: "bg",
    title: "Ракетна работилница",
    intro: "Построй ракета от истински двигатели. Ще излети ли и ще бъде ли достатъчно бърза за орбита около Земята?",
    challenges: "Задачи",
    ch: {
      mars: ["Към Марс", "20 t към Марс: с 3,6 km/s повече от орбита. Прозорец за старт се отваря на около 26 месеца."],
      moon: ["Към Луната", "27 t към Луната: с 3,15 km/s повече от орбита, колкото носи SLS Block 1."],
      liftoff: ["Излитане", "1 t полезен товар: тягата трябва да е по-голяма от теглото."],
      orbit: ["В орбита", "1 t полезен товар до 7,6 km/s (идеално, без загуби)."],
      heavy: ["Тежък товар", "50 t полезен товар до 7,6 km/s (идеално)."],
      gravity: ["Срещу гравитацията", "5 t до 7,6 km/s, със загубата от гравитацията в първата степен."],
      falcon9: ["Като Falcon 9", "12 t до 7,6 km/s с двигатели Merlin и загубата заради гравитацията. Истинската ракета носи до 22,8 t (SpaceX); моделът смята резервоарите по-предпазливо."],
      saturn: ["Като Сатурн V", "118 t, приблизително колкото Сатурн V изведе в ниска околоземна орбита, със загубата от гравитацията."],
    },
    done: "изпълнено",
    payload: (t) => `Полезен товар: ${t} t`,
    stageN: (i) => `Степен ${i}`,
    engines: { F1: "F-1", RS25: "RS-25", RL10: "RL10", MERLIN: "Merlin 1D", MVAC: "Merlin Vacuum", RAPTOR: "Raptor 2" },
    count: (n) => `Двигатели: ${n}`,
    prop: (t) => `Гориво: ${t} t`,
    addStage: "Степен отгоре",
    remove: "Премахни",
    launch: "Старт",
    again: "Обратно към стартовата площадка",
    mass: (t) => `Маса при старта: ${t} t`,
    twr: (x) => `Тяга ÷ тегло при старта: ${x}`,
    dvStage: (i, v, s) => `Степен ${i}: ${v} m/s за ${s} s`,
    dv: (v) => `Набрана скорост: ${v} m/s от 7 600 m/s`,
    loss: (v) => `от тях загубени от гравитацията в степен 1: ${v} m/s`,
    verdicts: {
      ok: "Успех! Ракетата достига скоростта за орбита около Земята.",
      lifted: "Излита! Тягата е по-голяма от теглото. Следваща задача: в орбита.",
      heavy: "Не излита: тягата е по-малка от теглото. Вземи повече или по-силни двигатели, или по-малко гориво и полезен товар.",
      slow: "Лети, но твърде бавно за орбита. Повече гориво помага все по-малко, защото и то трябва да бъде вдигнато. Опитай степен отгоре: тя оставя празните резервоари отзад.",
      payload: "За тази задача е нужен повече полезен товар.",
    },
    why: "Защо?",
    whyText: [
      "Ракетата изтласква газ назад, а газът тласка ракетата напред (третият закон на Нютон).",
      "Колко скорост печели, казва ракетното уравнение (NASA Glenn): Δv = Isp · g0 · ln(пълна маса ÷ празна маса).",
      "Isp, специфичният импулс, показва колко добре двигателят използва горивото си: RL10 с водород достига около 465 s, F-1 с керосин около 265 до 304 s.",
      "Логаритъмът е уловката: двойно повече гориво не дава двойно повече скорост. Затова ракетите изхвърлят празните степени.",
    ],
    left: "Какво моделът пропуска: съпротивлението на въздуха, накланянето на траекторията и по-малката тяга на RS-25 и RL10 на земята (само за F-1 и Raptor са известни и двете стойности). Първата степен смята със средната стойност на своя Isp на земята и във вакуум. Резервоари и конструкция: приети 10 % от горивото. Скоростта е идеалната; истинските ракети се нуждаят от повече.",
    compare: (t, p) => `За сравнение Сатурн V: около ${t} t при старта, около ${p} t в ниска околоземна орбита (NASA).`,
    saveTitle: "Твоите ракети",
    saveName: "Име",
    save: "Запази",
    load: "Зареди",
    del: "Изтрий",
    none: "Още няма запазена ракета.",
    saved: "Запазено в този браузър (и в профила ти, ако имаш такъв).",
    sources: "Източници: NASA (двигатели, Сатурн V, МКС), NASA Glenn (ракетно уравнение, Isp). Подробности в кода, rocketsim.js.",
  },
};
// the drawings: an engine (the bell, the chamber, the pipes of its pumps) and the rocket of the head, in the colour of the engine
let svgId = 0;
function engineArt(id, colour) {
  const n = `eg${svgId++}`;
  const bw = { F1: 27, RS25: 21, RL10: 15, MERLIN: 17, MVAC: 24, RAPTOR: 19 }[id] ?? 20; // half the width of the bell
  const top = 24;
  const bottom = 70;
  const half = (y) => 6 + (bw - 6) * ((y - top) / (bottom - top)) ** 1.5;
  const rings = [38, 48, 58].map((y) => `<line x1="${32 - half(y)}" y1="${y}" x2="${32 + half(y)}" y2="${y}" stroke="#000" stroke-opacity=".28" stroke-width="1.4"/>`).join("");
  const pipes =
    id === "F1"
      ? `<path d="M22 14 q-10 2 -9 14 q1 6 5 9" fill="none" stroke="#9aa7c4" stroke-width="3" stroke-linecap="round"/><path d="M42 14 q10 2 9 14 q-1 6 -5 9" fill="none" stroke="#9aa7c4" stroke-width="3" stroke-linecap="round"/>`
      : id === "RS25"
        ? `<rect x="14" y="10" width="9" height="16" rx="4" fill="#9aa7c4"/><rect x="41" y="10" width="9" height="16" rx="4" fill="#9aa7c4"/>`
        : `<circle cx="32" cy="12" r="7" fill="#9aa7c4"/>`;
  const svg = `<svg viewBox="0 0 64 80" width="100%" height="100%" aria-hidden="true">
    <defs><linearGradient id="${n}" x1="0" x2="1"><stop offset="0" stop-color="${colour}" stop-opacity=".55"/><stop offset=".45" stop-color="${colour}"/><stop offset="1" stop-color="${colour}" stop-opacity=".5"/></linearGradient></defs>
    ${pipes}
    <rect x="19" y="3" width="26" height="7" rx="2.5" fill="#6b7a99"/>
    <path d="M24 10h16l-2 14H26z" fill="#8795b3"/>
    <path d="M26 ${top}h12Q${32 + bw * 0.5} 50 ${32 + bw} ${bottom}H${32 - bw}Q${32 - bw * 0.5} 50 26 ${top}z" fill="url(#${n})"/>
    ${rings}
    <ellipse cx="32" cy="${bottom + 2}" rx="${bw * 0.85}" ry="4.5" fill="${colour}" opacity=".3"/>
  </svg>`;
  return svg;
}
const ROCKET_SVG = `<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true"><defs><radialGradient id="hd" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#4aa3ff" stop-opacity=".55"/><stop offset="1" stop-color="#4aa3ff" stop-opacity="0"/></radialGradient><linearGradient id="hb" x1="0" x2="1"><stop offset="0" stop-color="#c9d4ea"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#b3c0da"/></linearGradient></defs><circle cx="32" cy="34" r="30" fill="url(#hd)"/><path d="M32 5c9 7 13 19 12 34H20C19 24 23 12 32 5z" fill="url(#hb)"/><path d="M32 5c5 5 8 10 9 16H23c1-6 4-11 9-16z" fill="#ff5a4a"/><circle cx="32" cy="28" r="5" fill="#4aa3ff" stroke="#cfe6ff" stroke-width="2"/><path d="M20 32l-9 14 9-3zM44 32l9 14-9-3z" fill="#ff5a4a"/><rect x="25" y="39" width="14" height="6" rx="1.5" fill="#8795b3"/><path d="M26 46h12l-6 14z" fill="#ffb347"/><path d="M29 46h6l-3 8z" fill="#fff3b0"/></svg>`;
// a stage drawn: the tank filled as far as its propellant, the bells of its engines at the foot (up to five), a capsule on the top stage
function stageArt(st, isTop) {
  const box = el("span", "rk-stage-art");
  const update = () => {
    const e = ENGINES[st.engine];
    const frac = Math.max(0.04, Math.min(1, toLog(st.propT, 1, 3000) / 1000));
    const n = Math.min(5, st.count);
    const bells = Array.from({ length: n }, (_, k) => {
      const x = n === 1 ? 40 : 26 + (k * 28) / (n - 1);
      const w = n === 1 ? 9 : n <= 3 ? 7 : 5;
      return `<path d="M${x - w * 0.5} 84h${w}l${w * 0.45} 11h-${w * 1.9}z" fill="${e.colour}"/>`;
    }).join("");
    const fillH = 46 * frac;
    box.innerHTML = `<svg viewBox="0 0 80 112" width="100%" height="100%" aria-hidden="true">
      ${isTop ? '<path d="M25 32Q40 2 55 32z" fill="#eef3ff"/><path d="M33 17Q40 6 47 17z" fill="#ff5a4a"/>' : ""}
      <rect x="25" y="32" width="30" height="52" rx="3" fill="#dfe6f5"/>
      <rect x="27" y="${36 + (46 - fillH)}" width="26" height="${fillH}" rx="2" fill="${e.colour}" opacity=".85"/>
      <rect x="27" y="36" width="26" height="46" rx="2" fill="none" stroke="#7d8cab" stroke-width="1.2"/>
      <rect x="23" y="30" width="34" height="4" rx="1.5" fill="#8795b3"/>
      <rect x="23" y="82" width="34" height="4" rx="1.5" fill="#8795b3"/>
      ${bells}
      ${st.count > 5 ? `<text x="40" y="109" text-anchor="middle" font-size="9" fill="#cfe0ff">×${st.count}</text>` : ""}
    </svg>`;
  };
  update();
  return { el: box, update };
}
// the pictures of the missions
const MISSION_ART = {
  mars: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="31" cy="17" r="13" fill="#d9774a"/><path d="M22 14q8-3 17 2M24 23q8 2 14-1" stroke="#a54f2c" stroke-width="2.4" fill="none"/><ellipse cx="31" cy="6" rx="5" ry="2" fill="#f2ece4"/><path d="M5 45q2-14 15-22" stroke="#7fb8ff" stroke-width="2" stroke-dasharray="3 3" fill="none"/><path d="M22 20l-1 8-3-3-4 1z" fill="#ffb347"/></svg>`,
  moon: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="31" cy="17" r="13" fill="#c9ced9"/><circle cx="27" cy="13" r="3" fill="#99a1b3"/><circle cx="36" cy="21" r="2.4" fill="#99a1b3"/><circle cx="34" cy="10" r="1.6" fill="#99a1b3"/><path d="M5 45q2-14 15-22" stroke="#7fb8ff" stroke-width="2" stroke-dasharray="3 3" fill="none"/><path d="M22 20l-1 8-3-3-4 1z" fill="#ffb347"/></svg>`,
  liftoff: `<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="43" rx="15" ry="3.5" fill="#8795b3" opacity=".55"/><path d="M24 4c6 5 8 13 7 24H17C16 17 18 9 24 4z" fill="#eef3ff"/><path d="M24 4c3 3 5 6 5 10H19c0-4 2-7 5-10z" fill="#ff5a4a"/><circle cx="24" cy="19" r="3.2" fill="#4aa3ff"/><path d="M17 22l-5 8 5-2zM31 22l5 8-5-2z" fill="#ff5a4a"/><path d="M20 28h8l-4 11z" fill="#ffb347"/><path d="M12 40q4-3 7 0M29 40q4-3 7 0" stroke="#cfd8ea" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  orbit: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="25" r="11" fill="#2f7fd8"/><path d="M17 20q6-4 9 1t-3 8q-6 3-9-2z" fill="#4fb36a"/><ellipse cx="24" cy="25" rx="21" ry="8" transform="rotate(-24 24 25)" fill="none" stroke="#cfe0ff" stroke-width="1.6" stroke-dasharray="3 3"/><rect x="38" y="9" width="7" height="4" rx="1" transform="rotate(-24 41 11)" fill="#ffd25a"/></svg>`,
  heavy: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 18h28l4 24H6z" fill="#8a96b3"/><path d="M14 18c1-6 4-9 10-9s9 3 10 9" fill="none" stroke="#cfd8ea" stroke-width="3.5" stroke-linecap="round"/><text x="24" y="37" text-anchor="middle" font-size="12" font-weight="800" fill="#0e1424">50t</text></svg>`,
  gravity: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 44q22-14 44 0v4H2z" fill="#2f7fd8"/><path d="M9 38q3-4 8-3" stroke="#4fb36a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M24 4c4 3 6 8 5 15h-10c-1-7 1-12 5-15z" fill="#eef3ff"/><path d="M24 4c2 2 3 4 4 6h-8c1-2 2-4 4-6z" fill="#ff5a4a"/><path d="M12 14v14m-4-4l4 4 4-4M36 14v14m-4-4l4 4 4-4" stroke="#ffb347" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 19h6l-3 8z" fill="#ffb347"/></svg>`,
  falcon9: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="19" y="4" width="10" height="34" rx="4" fill="#e8ecf5"/><path d="M19 8q5-8 10 0z" fill="#cfd6e6"/><rect x="19" y="30" width="10" height="3" fill="#8795b3"/><path d="M17 40l4-3h6l4 3-3 6h-8z" fill="#ffb066"/><path d="M12 44l5-6 2 6z M36 44l-5-6-2 6z" fill="#8795b3"/></svg>`,
  saturn: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2c3 3 4 6 4 10H20c0-4 1-7 4-10z" fill="#eef3ff"/><rect x="20" y="12" width="8" height="8" fill="#fff"/><rect x="20" y="20" width="8" height="5" fill="#222b40"/><rect x="19" y="25" width="10" height="9" fill="#fff"/><rect x="19" y="34" width="10" height="4" fill="#222b40"/><path d="M19 38l-4 6h18l-4-6z" fill="#8795b3"/><path d="M17 44h14l-7 4z" fill="#ffb347"/><path d="M19 28v6M29 28v6" stroke="#222b40" stroke-width="1" /></svg>`,
};
// The missions of the player (made in mission control when a rocket has to be built for a load): like the Moon or Mars mission, but with the
// payload the load needs. They are the same kind of challenge, with their own words; the texts of the Moon or Mars line (speed, verdicts) are used.
const CUSTOM_WORDS = {
  en: { world: { moon: "the Moon", mars: "Mars" }, title: (w, t) => `Rocket for ${w}: ${t} t`, goal: (w, t, kg, n) => `Build a rocket that sends ${t} t towards ${w}, so that your cargo of ${kg} kg arrives in ${n} launches.`, tip: "Your own mission: it was made for the load you chose in mission control." },
  de: { world: { moon: "den Mond", mars: "den Mars" }, title: (w, t) => `Rakete für ${w}: ${t} t`, goal: (w, t, kg, n) => `Baue eine Rakete, die ${t} t auf den Weg ${w === "den Mond" ? "zum Mond" : "zum Mars"} bringt, damit deine Fracht von ${kg} kg in ${n} Starts ankommt.`, tip: "Deine eigene Mission: Sie wurde für die Fracht gemacht, die du in Mission Control gewählt hast." },
  ja: { world: { moon: "月", mars: "火星" }, title: (w, t) => `${w}行きロケット: ${t} t`, goal: (w, t, kg, n) => `${w}へ${t} tを送るロケットを作り、貨物${kg} kgを${n}回で届けましょう。`, tip: "あなた専用のミッション: ミッションコントロールで選んだ貨物のために作られました。" },
  bg: { world: { moon: "Луната", mars: "Марс" }, title: (w, t) => `Ракета за ${w}: ${t} t`, goal: (w, t, kg, n) => `Построй ракета, която изпраща ${t} t към ${w}, за да стигне товарът ти от ${kg} kg с ${n} изстрелвания.`, tip: "Твоя собствена мисия: направена е за товара, който избра в мисиен контрол." },
};
export function customChallenges() {
  return (otherSaves().control?.custom ?? [])
    .filter((m) => m && m.kind === "rocket" && typeof m.id === "string" && m.payloadT > 0)
    .map((m) => {
      const dvMs = m.programme === "mars" ? MARS_MS : MOON_MS;
      return { id: m.id, payloadT: m.payloadT, dvMs, custom: true, like: m.programme === "mars" ? "mars" : "moon", cargoKg: m.cargoKg, launches: m.launches, need: (r) => r.lifts && r.dv >= dvMs };
    });
}
const textOf = (lang) => ({ ...TEXT.en, ...(TEXT[lang] ?? {}) });
// the texts with the own missions added (copies: the shared texts stay as they are)
function textWith(lang, customs) {
  const t = textOf(lang);
  if (!customs.length) return t;
  const w = CUSTOM_WORDS[lang] ?? CUSTOM_WORDS.en;
  const out = { ...t, ch: { ...t.ch }, chGoal: { ...t.chGoal }, chShort: { ...t.chShort } };
  for (const c of customs) {
    const world = w.world[c.like];
    out.ch[c.id] = [w.title(world, c.payloadT), w.tip];
    out.chGoal[c.id] = w.goal(world, c.payloadT, Math.round(c.cargoKg ?? 0).toLocaleString(lang), c.launches ?? 3);
    out.chShort[c.id] = `${c.payloadT} t`;
    for (const k of ["Line", "Ok", "Slow", "Reserve"]) out[`${c.id}${k}`] = t[`${c.like}${k}`];
  }
  return out;
} // a language without a new text uses the English one
const num = (tx, v, d = 0) => v.toLocaleString(tx.nf, { maximumFractionDigits: d });
const W = 320;
const MAX_PROJECTS = 20;
function slider(min, max, step, value, text) {
  const s = el("input");
  s.type = "range";
  s.min = String(min);
  s.max = String(max);
  s.step = String(step);
  s.value = String(value);
  s.className = "sun-slider";
  s.setAttribute("aria-label", text);
  return s;
}
// a log slider: 0..1000 on the slider is lo..hi
const toLog = (v, lo, hi) => Math.round((Math.log(v / lo) / Math.log(hi / lo)) * 1000);
const fromLog = (x, lo, hi) => lo * (hi / lo) ** (x / 1000);
const nice = (v) => (v < 10 ? Math.round(v * 10) / 10 : v < 100 ? Math.round(v) : Math.round(v / 5) * 5);

// store: { get() -> { projects, done }, set(mutate) }
// hooks (the 3D island, rocket3d.js): change(design) after every change, launch(analysis, verdict) at a launch, reset() back on the pad;
// with hooks.flat === false the flat picture is left out, because the island shows the rocket.
export function rocketWidget(lang, store, hooks = {}) {
  const customs = customChallenges();
  const challenges = [...CHALLENGES, ...customs];
  const tx = textWith(lang, customs);
  const act = activeSave(store, clean, lang);
  dropLost(store, clean);
  let design = clean(store.get().last ?? DEFAULT_DESIGN);
  const wish = takeMission(); // the Moon programme asks for its mission
  let challenge = challenges.find((c) => c.id === wish) ?? challenges.find((c) => !store.get().done?.[c.id]) ?? challenges[0];
  // the very first rocket of somebody who comes for the Moon: a two-stage rocket that gets most of the way (about 9 of 10.75 km/s), so that the
  // first task is to add propellant, not to find out what a stage is (the single small stage of the default had 40 %)
  if (!store.get().last && challenge.id === "moon") design = clean(MOON_START);
  if (design.payloadT < challenge.payloadT) design.payloadT = challenge.payloadT; // the challenge that is open needs at least its payload
  let flight = null; // { start, result } while a launch is shown
  const root = el("div", "sun-play rocket-sim");

  // ---- the layout: a head, the mission, "your rocket" (engines, configuration, propellant), the numbers, the launch
  const head = el("div", "rk-head");
  const headText = el("div");
  headText.append(el("strong", "", tx.title), el("span", "", tx.sub));
  const headIcon = el("span", "rk-head-icon");
  headIcon.innerHTML = ROCKET_SVG;
  head.append(headIcon, headText);

  // a card folds up and opens again at a tap on its head (open at first)
  // the state of each card is kept in this browser; the guide starts shut for somebody who has been here before
  const FOLDS = "rocket-folds";
  const savedFolds = (() => {
    try {
      return JSON.parse(localStorage.getItem(FOLDS) ?? "{}") ?? {};
    } catch {
      return {};
    }
  })();
  const foldable = (card, head, key, shutAtFirst = false) => {
    const arrow = el("i", "rk-chev");
    arrow.textContent = "⌄";
    head.append(arrow);
    head.classList.add("rk-foldhead");
    head.tabIndex = 0;
    head.setAttribute("role", "button");
    const shutNow = key in savedFolds ? !!savedFolds[key] : shutAtFirst;
    card.classList.toggle("shut", shutNow);
    head.setAttribute("aria-expanded", String(!shutNow));
    const toggle = () => {
      const shut = card.classList.toggle("shut");
      head.setAttribute("aria-expanded", String(!shut));
      savedFolds[key] = shut;
      try {
        localStorage.setItem(FOLDS, JSON.stringify(savedFolds));
      } catch {
        // storage blocked: it just is not kept
      }
    };
    head.addEventListener("click", (ev) => {
      if (ev.target.closest("button:not(.rk-foldhead)")) return; // the buttons in a head keep their own work
      toggle();
    });
    head.addEventListener("keydown", (ev) => {
      if (ev.target !== head || (ev.key !== "Enter" && ev.key !== " ")) return;
      ev.preventDefault();
      toggle();
    });
  };
  // the guide: three steps, the open one is lit and the part of the workshop it is about is marked
  let step = store.get().last ? 3 : 1; // someone who has built before can launch at once
  const guide = el("section", "rk-card rk-guide area-quick");
  const guideSteps = el("div", "rk-steps");
  const guideText = el("p", "rk-guide-text");
  const guideHead = el("div", "rk-card-head");
  guideHead.append(el("h4", "", tx.guideTitle));
  // the goal line names the open mission ("Schicke 27 t auf den Weg zum Mond"), not always the first one (the orbit of the Earth)
  const goalLine = el("p", "rk-goal-line", tx.chGoal[challenge.id] ?? tx.guideGoal);
  guide.append(guideHead, goalLine, partsFigure("rocket", lang), guideSteps, guideText);
  foldable(guide, guideHead, "guide", !!store.get().last && Object.keys(store.get().done ?? {}).length > 0);
  const drawGuide = () => {
    guideSteps.replaceChildren(
      ...[1, 2, 3].map((n) => {
        const b = button(`rk-step${n === step ? " on" : ""}${n < step ? " past" : ""}`, n < step ? "✓" : String(n), () => {
          step = n;
          drawGuide();
        });
        b.setAttribute("aria-label", tx.steps[n - 1][0]);
        return b;
      })
    );
    const [stepHead, stepText] = tx.steps[Math.min(step, 4) - 1];
    if (step >= 3) hooks.guideEnd?.(); // the quick guide is through: the missions open up
    guideText.replaceChildren(el("strong", "", `${stepHead}. `), stepText);
    stagesBox.classList.toggle("hot", step <= 2);
    go?.classList.toggle("hot", step === 3);
  };
  const toStep = (n) => {
    if (step < n) {
      step = n;
      drawGuide();
    }
  };

  // the missions: five numbers, and the open one as a card
  const chPart = el("section", "rk-card area-mission");
  const chHead = el("div", "rk-card-head");
  const missionCount = el("span", "rk-count");
  chHead.append(el("h4", "", tx.chooseMission), missionCount);
  const nums = el("div", "rk-tiles");
  nums.style.gridTemplateColumns = "repeat(3, minmax(0, 1fr))";
  const mission = el("div", "rk-mission");
  const checklist = el("ul", "rk-check");
  const selectChallenge = (c) => {
    solveNote.hidden = true;
    challenge = c;
    goalLine.textContent = tx.chGoal[c.id] ?? tx.guideGoal;
    const built = store.get().built?.[c.id]; // what was built for this mission before comes back, and its saved design is chosen
    if (built) {
      design = clean(built);
      act.match(design);
      queueMicrotask(drawList);
    }
    if (design.payloadT < c.payloadT) design.payloadT = c.payloadT;
    flight = null;
    drawAll();
  };
  const next = nextBar(lang);
  next.mission = nextMission(store, challenges.map((c) => c.id), () => challenge.id, (id) => tx.ch[id][0], (id) => selectChallenge(challenges.find((c) => c.id === id)));
  const drawChallenges = () => {
    next.refresh();
    missionCount.textContent = tx.missionOf(challenges.indexOf(challenge) + 1, challenges.length);
    nums.replaceChildren(
      ...challenges.map((c) => {
        const done = store.get().done?.[c.id];
        const b = button(`rk-tile${c === challenge ? " on" : ""}${done ? " done" : ""}`, "", () => selectChallenge(c));
        const pic = el("span", "rk-tile-pic");
        pic.innerHTML = MISSION_ART[c.like ?? c.id] ?? ""; // (fixed markup)
        const got = store.get().stars?.[c.id] ?? (done ? 1 : 0);
        b.append(pic, el("span", "rk-tile-name", tx.chShort[c.id]), el("span", "rk-tile-stars", "★".repeat(got) + "☆".repeat(done ? 3 - got : 0)));
        b.setAttribute("aria-label", `${tx.ch[c.id][0]}${done ? ` (${tx.done})` : ""}`);
        b.setAttribute("aria-pressed", String(c === challenge));
        return b;
      })
    );
    const text = el("div", "rk-mission-text");
    text.append(el("strong", "", tx.ch[challenge.id][0]), el("span", "", tx.chGoal[challenge.id]));
    const icon = el("span", "rk-mission-icon");
    icon.innerHTML = MISSION_ART[challenge.like ?? challenge.id] ?? ""; // (fixed markup)
    mission.replaceChildren(icon, text);
  };
  // what the mission needs, ticked off as the rocket changes
  const saved = () => isSaved(store, design, clean);
  const drawChecklist = (r) => {
    const items = [[r.lifts, tx.chkLift, "lift"]];
    if (challenge.id !== "liftoff") items.push([r.dv >= needMs(challenge), tx.chkSpeed(num(tx, needMs(challenge))), "speed"]);
    items.push([design.payloadT >= challenge.payloadT, tx.chkPayload(num(tx, challenge.payloadT)), "payload"]);
    items.push([saved(), savedText(lang).row, "saved"]);
    next.say(items.map(([ok, text, id]) => [ok, text, () => goTo(id)]), () => leadTo(go, hooks.showTest));
    checklist.replaceChildren(
      ...items.map(([ok, text, id]) => {
        const li = el("li", ok ? "ok" : "no");
        li.append(el("i", "", ok ? "✓" : "✕"), ok ? text : button("rk-fix", text, () => goTo(id)));
        return li;
      })
    );
  };
  // for somebody who cannot find it: a rocket that does the mission, set for him (and a line that says to look at how it is made)
  const solveNote = el("div", "hint rk-solve-note");
  solveNote.hidden = true;
  const solveBtn = button("rk-solve", `✨ ${tx.solveBtn}`, () => {
    const found = solveDesign(challenge);
    solveNote.hidden = false;
    if (!found) return solveNote.replaceChildren(el("p", "", tx.solveNone));
    const mine = structuredClone(design); // what the visitor had: it can be taken back
    design = clean(found);
    // why it is made so: a line for every stage, and the sum
    const r = analyse(design, { gravityLoss: !!challenge.gravityLoss });
    const lines = design.stages.map((st, i) => {
      const li = el("li");
      li.append(el("strong", "", `${tx.stageN(i + 1, design.stages.length)}: `), `${st.count} × ${tx.engines[st.engine]}, ${num(tx, st.propT)} t. `, i === 0 ? tx.whyBottom(num(tx, r.twr, 2)) : tx.whyUpper);
      return li;
    });
    const back = button("uni-link", tx.undoSolve, () => {
      design = clean(mine);
      flight = null;
      solveNote.hidden = true;
      drawAll();
    });
    solveNote.replaceChildren(el("p", "", tx.solveNote), el("ul", "rk-why-list", ""), el("p", "", tx.whySum(num(tx, Math.max(0, r.dv)), num(tx, needMs(challenge)))), back);
    solveNote.querySelector("ul").replaceChildren(...lines);
    flight = null;
    step = 3;
    drawAll();
  });
  solveBtn.title = tx.solveTitle;
  solveBtn.setAttribute("aria-label", tx.solveTitle);
  chPart.append(chHead, nums, mission, checklist);
  foldable(chPart, chHead, "missions");

  // your rocket: the engine of each stage with arrows, then the folds for the configuration and the propellant
  const rocketCard = el("section", "rk-card");
  const rhead = el("div", "rk-card-head");
  const quickSave = button("rk-icon", "💾", () => {
    if (!act.id) saveDesign("");
    quickSave.textContent = "✓";
    setTimeout(() => (quickSave.textContent = "💾"), 1400);
  });
  quickSave.setAttribute("aria-label", tx.quickSave);
  quickSave.title = tx.quickSave;
  const rtools = el("span", "rk-tools"); // next to the title: solve it for me, and save
  rtools.append(solveBtn, quickSave);
  rhead.append(el("h4", "", tx.yourRocket), rtools);
  const stagesBox = el("div", "rk-stages");
  const fold = (summaryText) => {
    const d = el("details", "rk-fold");
    const sm = el("summary", "", summaryText);
    d.append(sm);
    return { d, sm };
  };
  const payloadOut = el("p", "rk-line");
  const payload = slider(0, 1000, 1, toLog(design.payloadT, 0.1, 150), tx.payload(""));
  payload.dataset.sbLo = "0.1"; payload.dataset.sbHi = "150"; // (a log slider: the box beside it takes the real value)
  payload.addEventListener("input", () => {
    design.payloadT = nice(fromLog(+payload.value, 0.1, 150));
    flight = null;
    readout();
  });
  // a slider with its smallest and largest value and a line that says what it does
  const payloadBlock = pictSlider(payloadOut, payload, `${num(tx, 0.1, 1)} t`, `${num(tx, 150)} t`, tx.payloadHint);
  const drawPayload = () => payloadBlock.show(PICT.cargo, Math.max(1, design.payloadT / 5));
  const shutStages = new WeakSet(); // the stages the visitor folded up
  const artUpdaters = [];
  const drawStages = () => {
    const rows = [];
    artUpdaters.length = 0;
    // an engine that the stars unlock is in the row only when it is open (or already in this stage)
    const raptorOpen = isOpen(otherSaves(), "raptor");
    design.stages.forEach((st, i) => {
      const ids = Object.keys(ENGINES).filter((k) => !ENGINES[k].unlock || isOpen(otherSaves(), ENGINES[k].unlock) || st.engine === k);
      const multi = design.stages.length > 1;
      const card = el("div", "rk-stage");
      // the head of the stage folds it up; folded, it still says what is in it
      const h = el("div", "rk-stage-head");
      const sum = el("span", "rk-stage-sum");
      const sumText = () => (sum.textContent = `${tx.engines[st.engine]} × ${st.count} · ${num(tx, st.propT, 1)} t`);
      const toggle = button("rk-stage-toggle", "", () => {
        const shut = card.classList.toggle("shut");
        shut ? shutStages.add(st) : shutStages.delete(st);
        toggle.setAttribute("aria-expanded", String(!shut));
      });
      toggle.append(el("i", "rk-stage-nr", String(i + 1)), el("strong", "", tx.stageN(i + 1, design.stages.length)), sum, el("i", "rk-stage-chev", "⌄"));
      toggle.setAttribute("aria-expanded", String(!shutStages.has(st)));
      card.classList.toggle("shut", shutStages.has(st));
      sumText();
      h.append(toggle);
      if (multi)
        h.append(
          button("uni-link", tx.remove, () => {
            design.stages.splice(i, 1);
            flight = null;
            drawAll();
          })
        );
      card.append(h);
      const art = el("span", "rk-eng-art");
      const info = el("div", "rk-eng-info");
      const show = () => {
        const e = ENGINES[st.engine];
        art.innerHTML = engineArt(st.engine, e.colour); // (fixed markup, nothing the visitor typed)
        const isp = Math.round(e.ispSl) === Math.round(e.ispVac) ? num(tx, e.ispVac) : `${num(tx, e.ispSl)}–${num(tx, e.ispVac)}`;
        info.replaceChildren(el("strong", "", tx.engines[st.engine]), el("span", "rk-desc", tx.engineDesc[st.engine]), el("span", "", tx.isp(isp)), el("span", "", tx.thrust(num(tx, e.thrustVac / 1000))));
      };
      const step = (d) => {
        st.engine = ids[(ids.indexOf(st.engine) + d + ids.length) % ids.length];
        toStep(2);
        flight = null;
        art2.update();
        show();
        sumText();
        readout();
      };
      const prev = button("rk-arrow", "‹", () => step(-1));
      const nextB = button("rk-arrow", "›", () => step(1));
      prev.setAttribute("aria-label", "‹");
      nextB.setAttribute("aria-label", "›");
      const row = el("div", "rk-engine");
      row.append(prev, art, info, nextB);
      show();
      card.append(row);
      if (!raptorOpen) {
        const ut = unlockText(lang);
        card.append(el("p", "hint rk-lock", `${ut.names.raptor}: ${ut.lock(unlockOf("raptor").stars, starTotal(otherSaves()))}`));
      }
      const countOut = el("p", "rk-line", tx.count(st.count));
      const count = slider(1, 9, 1, st.count, tx.count(""));
      count.addEventListener("input", () => {
        st.count = +count.value;
        countOut.textContent = tx.count(st.count);
        sumText();
        art2.update();
        flight = null;
        readout();
      });
      const propOut = el("p", "rk-line", tx.prop(num(tx, st.propT)));
      const prop = slider(0, 1000, 1, toLog(st.propT, 1, 3000), tx.prop(""));
      prop.dataset.sbLo = "1"; prop.dataset.sbHi = "3000"; // (a log slider: the box beside it takes the real value)
      prop.addEventListener("input", () => {
        st.propT = nice(fromLog(+prop.value, 1, 3000));
        toStep(3);
        propOut.textContent = tx.prop(num(tx, st.propT, 1));
        sumText();
        art2.update();
        flight = null;
        readout();
      });
      const isTop = i === design.stages.length - 1;
      const art2 = stageArt(st, isTop);
      artUpdaters.push(art2.update);
      const side = el("div", "rk-stage-side");
      const countBox = pictSlider(countOut, count, "1", "9", tx.countHint);
      const propBox = pictSlider(propOut, prop, `${num(tx, 1)} t`, `${num(tx, 3000)} t`, tx.propHint);
      const drawStagePicts = () => {
        countBox.show(PICT.engine, st.count);
        propBox.show(PICT.tank, Math.max(1, st.propT / 100));
      };
      drawStagePicts();
      count.addEventListener("input", drawStagePicts);
      prop.addEventListener("input", drawStagePicts);
      side.append(countBox, propBox);
      const body = el("div", "rk-stage-body");
      body.append(art2.el, side);
      card.append(body);
      rows.push(card);
    });
    // the top stage first, as on a rocket
    stagesBox.replaceChildren(...rows.reverse());
  };
  const add = button("uni-link", tx.addStage, () => {
    if (design.stages.length >= 3) return;
    design.stages.push({ engine: "RL10", count: 1, propT: 20 });
    flight = null;
    drawAll();
  });
  rocketCard.append(rhead, solveNote, payloadBlock, stagesBox, add, el("p", "hint rk-explain", tx.stageExplain));
  foldable(rocketCard, rhead, "rocket");

  // the numbers: the mass, the speed against the speed of an orbit as a bar, a line when the thrust is too small, the stages in a fold
  const stats = el("section", "rk-card rk-stats");
  const tile = (icon, label) => {
    const box = el("div", "rk-stat");
    const k = el("span", "rk-stat-k");
    k.append(el("i", "rk-stat-icon", icon), label);
    const v = el("strong", "rk-stat-v");
    box.append(k, v);
    return { box, v };
  };
  const massTile = tile("⚖", tx.startMass);
  const dvTile = tile("🚀", tx.dvTotal);
  const massV = massTile.v;
  const dvV = dvTile.v;
  const statRow = el("div", "rk-stat-row");
  statRow.append(massTile.box, dvTile.box);
  const bar = el("div", "rk-bar");
  const fill = el("i");
  bar.append(fill);
  const pct = el("span", "rk-pct");
  const barRow = el("div", "rk-bar-row");
  barRow.append(bar, pct);
  const goalOut = el("p", "rk-goal", tx.orbitLine);
  const twrOut = el("p", "rk-twr");
  const numbers = el("div", "rocket-numbers");
  const detail = fold(tx.detailsTitle);
  detail.d.append(numbers);
  const statsHead = el("div", "rk-card-head");
  statsHead.append(el("h4", "", tx.statsTitle));
  const ready = el("p", "rk-ready");
  ready.setAttribute("role", "status");
  stats.append(statsHead, ready, statRow, barRow, goalOut, twrOut, detail.d);
  foldable(stats, statsHead, "stats"); // (whether it lifts off and is fast enough is in the checklist of the mission above; the reason shows only when it does not lift off)
  // after a launch: how well the rocket did, in stars, and what the next star asks for
  const result = el("section", "rk-card rk-result");
  result.hidden = true;
  // from a missing line to where it is set: the engines and tanks of the stages, or the payload
  const places = { lift: () => stagesBox, speed: () => stagesBox, payload: () => payloadBlock, mass: () => stagesBox, saved: () => saveRow };
  const goTo = (id) => {
    if (id === "saved") savePart.d.open = true;
    leadTo(places[id](), hooks.showBuild);
  };
  const showResult = () => {
    const rt = rating(design, challenge);
    const r = analyse(design, { gravityLoss: !!challenge.gravityLoss });
    const ok = meets(design, challenge) && saved();
    const stars = ok ? rt.stars : 0;
    const row = (got, text, id) => {
      const li = el("li", got ? "ok" : "no");
      li.append(el("i", "", got ? "★" : "☆"), !got && id ? button("rk-fix", text, () => goTo(id)) : text);
      return li;
    };
    const list = el("ul", "rk-check");
    if (ok) {
      list.append(row(rt.stars > 0, tx.star1), row(rt.reserve, challenge.dvMs ? tx[`${challenge.id}Reserve`] : tx.star2(challenge.id), "speed"));
      list.append(row(rt.light, tx.star3(num(tx, Math.round(rt.limitKg / 1000))), "mass"));
    } else {
      list.append(row(r.lifts, tx.chkLift, "lift"));
      if (challenge.id !== "liftoff") list.append(row(r.dv >= needMs(challenge), tx.chkSpeed(num(tx, needMs(challenge))), "speed"));
      list.append(row(design.payloadT >= challenge.payloadT, tx.chkPayload(num(tx, challenge.payloadT)), "payload"));
      list.append(row(saved(), savedText(lang).row, "saved"));
    }
    const big = el("div", "rk-bigstars");
    big.setAttribute("aria-label", tx.stars(stars));
    big.textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
    result.replaceChildren(big, el("h4", "", tx.resultTitle[stars]), el("p", "hint", tx.resultNums(num(tx, Math.max(0, r.dv)), num(tx, design.payloadT, 1), num(tx, r.liftoffKg / 1000))), list);
    result.hidden = false;
    if (stars > 0)
      store.set((st) => {
        st.stars ??= {};
        st.stars[challenge.id] = Math.max(st.stars[challenge.id] ?? 0, rt.stars);
      }, challenge.id);
    result.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  const verdictOut = el("strong", "rk-verdict");
  const readout = () => {
    if (act.follow(design)) drawList();
    payloadOut.textContent = tx.payload(num(tx, design.payloadT, 1));
    drawPayload();
    const r = analyse(design, { gravityLoss: !!challenge.gravityLoss });
    massV.textContent = `${num(tx, r.liftoffKg / 1000)} t`;
    drawChecklist(r);
    const dv = Math.max(0, r.dv);
    dvV.textContent = `${num(tx, dv)} / ${num(tx, needMs(challenge))} m/s`;
    const share = Math.min(1, dv / needMs(challenge));
    goalOut.textContent = challenge.dvMs ? tx[`${challenge.id}Line`] : tx.orbitLine;
    fill.style.width = `${Math.round(share * 100)}%`;
    bar.classList.toggle("full", dv >= needMs(challenge));
    pct.textContent = `${Math.round((dv / needMs(challenge)) * 100)} %`;
    twrOut.textContent = `✕ ${tx.twrLine(num(tx, r.twr, 2))}`;
    twrOut.hidden = r.lifts;
    twrOut.classList.toggle("rocket-warn", !r.lifts);
    const why = verdict(design, challenge);
    ready.className = `rk-ready ${why === "ok" || why === "lifted" ? "go" : why === "heavy" ? "stop" : "almost"}`;
    ready.textContent =
      why === "payload" ? `${tx.verdicts.payload} (${tx.payload(num(tx, challenge.payloadT, 1))})`
      : why === "heavy" ? tx.statusWeak
      : why === "slow" ? tx.slowSub(num(tx, needMs(challenge) - dv))
      : saved() ? tx.statusOk
      : savedText(lang).unsaved; // thrust smaller than weight: in red, it is the reason the rocket stays on the pad
    const lines = [...r.stages.map((s, i) => tx.dvStage(i + 1, num(tx, s.dv), num(tx, s.burn)))];
    if (challenge.gravityLoss && r.lifts) lines.push(tx.loss(num(tx, r.stages[0].loss))); // a rocket that does not lift off has no flight to lose speed in
    numbers.replaceChildren(...lines.map((l) => el("p", "", l)));
    add.hidden = design.stages.length >= 3;
    if (!flight) verdictOut.textContent = "";
    hooks.change?.(design, r, challenge);
  };

  // the picture: the rocket on the pad, or in flight
  const H = 260;
  let lastT = 0; // the clock of the picture, so that a flight starts at the right moment of the animation
  const canvas = stage(W, H, tx.title, (ctx, t) => {
    lastT = t;
    const r = analyse(design, { gravityLoss: !!challenge.gravityLoss });
    const heights = design.stages.map((s) => 14 + Math.log10(1 + s.propT) * 16);
    let y0 = H - 30;
    let lift = 0;
    let dropped = 0;
    let speedShare = 0;
    if (flight) {
      const ft = still() ? 6 : t - flight.start;
      if (r.lifts) {
        lift = Math.min(1, ft / 6) ** 2 * 110; // the rocket rises a little, the ground falls away below it
        const share = Math.min(1, ft / 6);
        // stages drop one after the other, each when its share of the speed is reached
        let acc = 0;
        for (const s of r.stages) {
          acc += Math.max(0, s.dv);
          if (acc / Math.max(1, r.dv) <= share && share > 0) dropped++;
        }
        dropped = Math.min(dropped, design.stages.length - 1);
        speedShare = (Math.max(0, r.dv) / ORBIT_MS) * share;
      } else {
        y0 += Math.sin(t * 40) * 1.5; // it shakes on the pad
      }
    }
    // the ground
    ctx.fillStyle = "#1a2232";
    ctx.fillRect(0, H - 22 + lift * 2, W, 22);
    // the rocket, bottom stage first
    let y = y0 - lift;
    design.stages.forEach((s, i) => {
      const h = heights[i];
      const w = 10 + Math.min(14, s.count * 2.5);
      const fall = i < dropped ? (t - (flight?.start ?? t)) * 30 : 0;
      ctx.globalAlpha = i < dropped ? 0.35 : 1;
      ctx.fillStyle = "#e9edf7";
      ctx.fillRect(110 - w / 2, y - h + fall, w, h);
      ctx.fillStyle = ENGINES[s.engine].colour;
      ctx.fillRect(110 - w / 2, y - 3 + fall, w, 3);
      if (flight && r.lifts && i === dropped) {
        const flame = 10 + Math.random() * 8;
        disc(ctx, 110, y + 4, 3, "#ffd25a", flame);
      }
      ctx.globalAlpha = 1;
      y -= h + 1;
    });
    // the payload, a cone
    ctx.fillStyle = "#ffd25a";
    ctx.beginPath();
    ctx.moveTo(104, y);
    ctx.lineTo(116, y);
    ctx.lineTo(110, y - 12);
    ctx.fill();
    // the speed bar against the orbital speed
    const bx = 200;
    const bh = H - 60;
    ctx.strokeStyle = "#8aa2c8";
    ctx.strokeRect(bx, 20, 22, bh);
    const full = flight ? speedShare : Math.max(0, r.dv) / ORBIT_MS;
    ctx.fillStyle = full >= 1 ? "#6fe3a1" : "#ffb35c";
    const fh = Math.min(1.3, full) * bh;
    ctx.fillRect(bx + 2, 20 + bh - Math.min(bh, fh), 18, Math.min(bh, fh));
    ctx.strokeStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(bx - 6, 20);
    ctx.lineTo(bx + 28, 20);
    ctx.stroke();
    label(ctx, "7.6 km/s".replace(".", ["de", "bg"].includes(tx.nf) ? "," : "."), bx + 30, 24, "left", "#ffffff");
    label(ctx, `${num(tx, Math.max(0, r.dv) / 1000, 1)} km/s`, bx + 11, 20 + bh + 16, "center", full >= 1 ? "#6fe3a1" : "#ffb35c");
  });
  const go = button("uni-primary rk-go", tx.launch, () => {
    if (flight) {
      flight = null;
      go.textContent = tx.launch;
      verdictOut.textContent = "";
      result.hidden = true;
      hooks.reset?.();
      return;
    }
    flight = { start: lastT };
    step = 4;
    drawGuide();
    store.set((s) => (s.last = structuredClone(design))); // the last rocket comes back at the next visit
    go.textContent = tx.again;
    const v = verdict(design, challenge);
    const passed = meets(design, challenge);
    const words = passed && !saved() ? savedText(lang).unsaved : challenge.dvMs && v === "ok" ? tx[`${challenge.id}Ok`] : challenge.dvMs && v === "slow" ? tx[`${challenge.id}Slow`] : tx.verdicts[v];
    hooks.launch?.(analyse(design, { gravityLoss: !!challenge.gravityLoss }), v, words);
    verdictOut.textContent = words;
    const pid = builtFor(store, design, clean);
    if (passed && saved())
      store.set((s) => {
        s.done ??= {};
        s.done[challenge.id] ??= Date.now();
        s.built ??= {};
        s.built[challenge.id] = structuredClone(design);
        s.builtOf ??= {};
        s.builtOf[challenge.id] = pid;
      }, challenge.id);
    showResult();
    drawChallenges();
  });

  const why = el("details", "rocket-why");
  why.append(el("summary", "", tx.why), ...tx.whyText.map((l) => el("p", "", l)));
  if (hooks.flat === false) canvas.style.display = "none";

  // the saved rockets, in a fold
  const savePart = fold(tx.saveTitle);
  savePart.d.classList.add("rk-card");
  const list = el("div", "rocket-list");
  const name = el("input");
  name.type = "text";
  name.maxLength = 40;
  name.placeholder = tx.saveName;
  name.setAttribute("aria-label", tx.saveName);
  const saveDesign = (given) => {
    const label = `${given.trim().slice(0, 40) || `${tx.title} ${(store.get().projects?.length ?? 0) + 1}`} · ${tx.chShort[challenge.id]}`;
    const id = `r${Date.now().toString(36)}`;
    act.pick(id);
    store.set((s) => {
      s.projects = [{ id, name: label, mission: challenge.id, t: Date.now(), design: structuredClone(design) }, ...(s.projects ?? [])].slice(0, MAX_PROJECTS);
    });
    drawList();
    redrawSaved();
  };
  // after saving or deleting: the list of the mission is ticked anew (without building the rocket again in the middle of a flight)
  const redrawSaved = () => (flight ? drawChecklist(analyse(design, { gravityLoss: !!challenge.gravityLoss })) : readout());
  const drawList = () => {
    const projects = store.get().projects ?? [];
    nameSaved(savePart.d, kitText(lang), projects.length);
    list.replaceChildren(
      ...(projects.length
        ? projects.map((p) => {
            const row = el("div", "rocket-row");
            const r = analyse(clean(p.design));
            row.append(
              el("span", "", `${p.name} · ${num(tx, r.dv / 1000, 1)} km/s · ${num(tx, p.design.payloadT, 1)} t`),
              button("uni-link", tx.load, () => {
                act.pick(p.id);
                design = clean(p.design);
                flight = null;
                drawAll();
                drawList();
              }),
              button("uni-link", tx.del, () => {
                store.set((s) => (s.projects = (s.projects ?? []).filter((x) => x.id !== p.id)));
                if (dropLost(store, clean)) drawChallenges();
                drawList();
                redrawSaved();
              })
            );
            act.mark(row, p, drawList);
            return row;
          })
        : [el("p", "hint", tx.none)])
    );
    const on = act.note();
    if (on) list.append(on);
  };
  const saveRow = el("div", "uni-actions");
  saveRow.append(
    name,
    button("uni-primary", tx.save, () => {
      saveDesign(name.value);
      name.value = "";
    })
  );
  savePart.d.append(saveRow, list, el("p", "hint", tx.saved));

  // the rest of the text, in one fold
  const more = fold(tx.more);
  more.d.classList.add("rk-card");
  more.d.append(el("p", "hint", tx.intro), why, el("p", "hint", tx.left), el("p", "hint", tx.compare(num(tx, SATURN_V.liftoffKg / 1000), num(tx, SATURN_V.leoKg / 1000))), el("p", "hint", tx.sources));

  const drawAll = () => {
    drawGuide();
    drawChallenges();
    drawStages();
    payload.value = String(toLog(design.payloadT, 0.1, 150));
    go.textContent = tx.launch;
    readout();
  };
  drawAll();
  drawList();
  // the launch button stays at the foot of the workshop while the rest scrolls
  const launch = el("div", "rk-launch");
  launch.append(verdictOut, go);
  const flat = el("div", "rk-flat");
  flat.append(canvas);
  const build = buildArea(kitText(lang), savePart.d, rocketCard, stats);
  const flats = hooks.flat === false ? [] : [flat];
  root.append(head, next, guide, more.d, chPart, ...flats, ...build, launch, result);
  root.parts = [[guide, more.d], [chPart], [...flats, ...build], [launch, result]]; // by chapter: understand, mission, build, test
  return root;
}
