import test from "node:test";
import assert from "node:assert/strict";
import { CHALLENGES as ROCKET, analyse as rocket, solveDesign as solveRocket, meets as rocketMeets, verdict, rating as rocketRating, MOON_MS } from "../web/rocketsim.js";
import { CHALLENGES as SAT, analyse as sat, solveDesign as solveSat, meets as satMeets, rating as satRating, periodS, BODIES } from "../web/satellite-model.js";
import { CHALLENGES as ROVER, run, solveDesign as solveRover, rating as roverRating } from "../web/rover-model.js";
import { STEPS, progress, launches, manifest, TITAN_NEEDS, cargoPlan, clampLoad, loadKg, shipment, delivered, room, roverChoices } from "../web/moonplan-model.js";
import { mergeSims } from "../web/state-merge.js";

const moon = (list) => list.find((c) => c.id === "moon");

test("the Moon rocket: 27 t at the speed for the way to the Moon can be built, an orbit rocket is too slow", () => {
  const ch = moon(ROCKET);
  const d = solveRocket(ch);
  assert.ok(d, "a rocket is found");
  assert.ok(rocketMeets(d, ch));
  assert.ok(rocket(d, { gravityLoss: false }).dv >= MOON_MS);
  assert.ok(rocketRating(d, ch).stars >= 2);
  const orbit = solveRocket(ROCKET.find((c) => c.id === "orbit"));
  assert.equal(verdict({ ...orbit, payloadT: 27 }, ch) === "ok", false);
});

test("the Moon relay: orbits the Moon, so it is slower and the mission can be done", () => {
  const ch = moon(SAT);
  // Kepler: 2 pi sqrt(r^3 / GM) with the Moon's values, at 4,000 km about 10.8 hours
  assert.ok(Math.abs(periodS(4000, BODIES.moon) / 3600 - 10.83) < 0.2);
  const d = solveSat(ch);
  assert.ok(d, "a relay is found");
  assert.ok(satMeets(d, ch));
  assert.ok(sat(d, ch).massKg <= 1200);
  assert.ok(satRating(d, ch).stars >= 2);
});

test("the Moon rover: a design is found that reaches the ice, and it must have a drill", () => {
  const ch = moon(ROVER);
  const d = solveRover(ch);
  assert.ok(d, "a rover is found");
  assert.ok(run(d, ch).ok);
  assert.equal(run({ ...d, drill: false }, ch).ok, false);
  assert.ok(roverRating(d, ch).stars >= 2);
});

test("a step opens only when the one before is done", () => {
  assert.deepEqual(STEPS.map((s) => s.id), ["rocket", "relay", "rover", "base"]);
  assert.deepEqual(progress({}).map((s) => s.open), [true, true, false, false]); // the rocket is built in the mission preparation and holds nothing back
  const some = { rocket: { done: { moon: 1 } }, rover: { done: { moon: 1 } } };
  assert.deepEqual(progress(some).map((s) => [s.done, s.open]), [[true, true], [false, true], [true, true], [false, false]]);
});

test("the launches the base needs come from the saved Moon rocket", () => {
  assert.equal(launches(40000, null), null);
  assert.equal(launches(40000, { payloadT: 27 }), 5); // 8.1 t of cargo arrive with each launch
  assert.equal(launches(100, { payloadT: 27 }), 1);
});

test("the saved designs that passed are kept when two devices meet", () => {
  const a = { rocket: { done: { moon: 5 }, built: { moon: { payloadT: 27 } }, t: 10 } };
  const b = { rocket: { done: {}, built: { moon: { payloadT: 30 }, orbit: { payloadT: 1 } }, t: 20 } };
  assert.deepEqual(mergeSims(a, b).rocket.built, { moon: { payloadT: 30 }, orbit: { payloadT: 1 } });
});

test("the Mars programme: every mission can be done, and its steps open one after the other", async () => {
  const base = await import("../web/moonbase-model.js");
  const mars = (list) => list.find((c) => c.id === "mars");
  for (const [list, solve, stars] of [
    [ROCKET, solveRocket, rocketRating],
    [SAT, solveSat, satRating],
    [ROVER, solveRover, roverRating],
    [base.CHALLENGES, base.solveDesign, base.rating],
  ]) {
    const d = solve(mars(list));
    assert.ok(d, "a design is found");
    assert.ok(stars(d, mars(list)).stars >= 2);
  }
  // Kepler: at 17,032 km one orbit takes a sol, 24.6 hours
  assert.ok(Math.abs(periodS(17032, BODIES.mars) / 3600 - 24.62) < 0.05);
  assert.deepEqual(base.missionsOf("mars").map((c) => c.id), ["mars"]);
  assert.equal(base.missionsOf("moon").length, 4);
  // on Mars the radiation is weaker than on the Moon, and the night is short
  const d = base.solveDesign(mars(base.CHALLENGES));
  assert.equal(d.site, "mars");
  assert.equal(base.analyse(d).nightH, base.SOL_H / 2);
  assert.deepEqual(progress({ moonbase: { done: { mars: 1 } } }, "moon").map((s) => s.done), [false, false, false, false]);
  assert.deepEqual(progress({ rocket: { done: { mars: 1 } } }, "mars").map((s) => s.open), [true, true, false, false]);
});
test("the cargo list: steps, base parts with their mass, and the launches of the saved rocket", () => {
  const none = manifest({}, "moon");
  assert.deepEqual(none.items.map((x) => x.id), ["rocket", "relay", "rover", "crew", "modules", "solar", "battery", "reactor", "mine"]);
  assert.equal(none.launches, null); // without a rocket nobody can say
  assert.equal(none.designed, false);
  const sims = { rocket: { done: { moon: 3 }, built: { moon: { payloadT: 27 } } }, moonbase: { last: { site: "pole", crew: 4, modules: 3, coverM: 1, areaM2: 200, batteryKwh: 300, reactor: true, mine: false, days: 30 } } };
  const m = manifest(sims, "moon");
  assert.equal(m.items.find((x) => x.id === "modules").kg, 12000); // three modules of 4,000 kg
  assert.equal(m.items.find((x) => x.id === "solar").kg, 600); // 200 m² at 3 kg
  assert.equal(m.items.find((x) => x.id === "reactor").on, true);
  assert.equal(m.items[0].done, true);
  assert.ok(m.launches >= 1);
  assert.ok(m.baseKg > 12000 + 600);
  assert.equal(m.designed, true);
});
test("Titan needs a flight, power, cold, air and a drone, and a Mars cargo list is its own", () => {
  assert.equal(TITAN_NEEDS.length, 5);
  assert.notEqual(manifest({}, "mars").baseKg, manifest({}, "moon").baseKg);
});
test("loading: the amounts are held to what the base still needs, and the flights come from the rocket's cargo", () => {
  const design = { site: "pole", crew: 4, modules: 3, coverM: 1, areaM2: 200, batteryKwh: 300, reactor: false, mine: true, days: 30 };
  const plan = cargoPlan(design, "moon");
  assert.equal(plan.modules.need, 3);
  assert.equal(plan.reactor.need, 0);
  assert.equal(plan.mine.need, 1); // the south pole has ice
  const have = { modules: 1 };
  const loading = clampLoad(plan, have, { modules: 9, solar: 150, reactor: 1, supply: -4 });
  assert.equal(loading.modules, 2); // 3 needed, 1 there
  assert.equal(loading.solar, 150);
  assert.equal(loading.reactor, 0); // none needed
  assert.equal(loading.supply, 0);
  const kg = loadKg(plan, loading);
  assert.equal(kg, 2 * 4000 + 150 * 3);
  const rocket = { payloadT: 27 };
  const s = shipment(plan, loading, rocket, 0.3);
  assert.equal(s.perLaunchKg, 8100);
  assert.equal(s.launches, Math.ceil(kg / 8100));
  assert.equal(shipment(plan, loading, null).ok, false); // without a rocket
  assert.equal(shipment(plan, {}, rocket).ok, false); // nothing loaded
  const after = delivered(have, loading);
  assert.equal(after.modules, 3);
  assert.equal(room(plan, after, "modules"), 0);
});
test("the rover to send is one that was built and saved; without one none can be loaded", () => {
  const design = { site: "pole", crew: 2, modules: 1, coverM: 1, areaM2: 50, batteryKwh: 100, reactor: false, mine: false, days: 14 };
  assert.deepEqual(roverChoices({}), []);
  const none = cargoPlan(design, "moon", null);
  assert.equal(room(none, {}, "rover"), 0);
  const sims = { rover: { projects: [{ id: "a", name: "Mein Rover", design: { wheelCm: 30, wheels: 6, power: "solar", areaM2: 4, camera: true, spectrometer: false, arm: false, drill: false } }] } };
  const [r] = roverChoices(sims);
  assert.equal(r.id, "a");
  assert.ok(r.kg > 80);
  const plan = cargoPlan(design, "moon", r);
  assert.equal(room(plan, {}, "rover"), 1);
  assert.equal(plan.rover.kg1, r.kg);
  assert.equal(room(plan, { rover: 1 }, "rover"), 0); // already there
});
test("spare parts for an incident can be loaded on top of what the base needs", () => {
  const design = { site: "pole", crew: 2, modules: 1, coverM: 1, areaM2: 50, batteryKwh: 100, reactor: false, mine: false, days: 14 };
  const plan = cargoPlan(design, "moon", null, { solar: 20, reactor: 1 });
  assert.equal(room(plan, { solar: 50 }, "solar"), 20); // everything delivered, 20 m² more for the repair
  assert.equal(room(plan, {}, "reactor"), 1); // the base has none, the incident asks for one
});
test("the rockets to choose from are the saved ones, with their payload and whether they have the speed for the way", async () => {
  const { rocketChoices, pickRocket } = await import("../web/moonplan-model.js");
  const { solveDesign, CHALLENGES } = await import("../web/rocketsim.js");
  assert.deepEqual(rocketChoices({}, "moon"), []);
  const small = { payloadT: 1, stages: [{ engine: "RL10", count: 1, propT: 2 }] };
  const sims = { rocket: { projects: [{ id: "a", name: "Klein", design: small }], built: {} } };
  const [c] = rocketChoices(sims, "moon");
  assert.equal(c.id, "a");
  assert.equal(c.payloadT, 1);
  assert.equal(c.reach, false); // far too slow for the Moon
  assert.equal(pickRocket([c], "zzz").id, "a"); // an unknown pick falls back
  assert.equal(pickRocket([], null), null);
  const strong = solveDesign(CHALLENGES.find((x) => x.id === "saturn"));
  if (strong) {
    const list = rocketChoices({ rocket: { projects: [{ id: "a", name: "Klein", design: small }, { id: "b", name: "Saturn", design: strong }], built: {} } }, "moon");
    assert.equal(pickRocket(list, null).id, list.find((x) => x.reach)?.id ?? "b"); // the one that can fly the way comes first
  }
});
test("a rocket that passed the Moon mission has the speed for the way to the Moon, one for orbit only does not", async () => {
  const { rocketChoices } = await import("../web/moonplan-model.js");
  const { solveDesign, CHALLENGES } = await import("../web/rocketsim.js");
  const sims = (id) => ({ rocket: { projects: [{ id: "x", name: "t", design: solveDesign(CHALLENGES.find((c) => c.id === id)) }] } });
  assert.equal(rocketChoices(sims("moon"), "moon")[0].reach, true);
  assert.equal(rocketChoices(sims("saturn"), "moon")[0].reach, false); // 118 t into orbit, but not on the way
});
test("an own mission is made for the load, an open one is changed and not doubled, and it can be deleted", async () => {
  const { upsertRocketMission, removeMission } = await import("../web/moonplan-model.js");
  let c = {};
  const a = upsertRocketMission(c, "moon", 24.2, 22473, 3, {}, 1000);
  assert.equal(a.mission.payloadT, 25);
  assert.equal(a.mission.programme, "moon");
  c = { custom: a.custom };
  const b = upsertRocketMission(c, "moon", 40, 30000, 3, {}, 2000); // the open one is changed
  assert.equal(b.custom.length, 1);
  assert.equal(b.mission.payloadT, 40);
  const d = upsertRocketMission({ custom: b.custom }, "moon", 40, 30000, 3, { [b.mission.id]: 5 }, 3000); // that one is done: a new one
  assert.equal(d.custom.length, 2);
  const mars = upsertRocketMission({ custom: d.custom }, "mars", 20, 9000, 3, {}, 4000);
  assert.equal(mars.custom.length, 3);
  const r = removeMission({ custom: mars.custom }, b.mission.id);
  assert.equal(r.custom.length, 2);
  assert.ok(r.removed.includes(b.mission.id));
});
test("the depot lists what was built and what stands on the Moon and on Mars", async () => {
  const { inventory } = await import("../web/moonplan-model.js");
  assert.deepEqual(inventory({}).rockets, []);
  assert.equal(inventory({}).delivered.moon, null);
  const design = { site: "pole", crew: 3, modules: 2, coverM: 1, areaM2: 60, batteryKwh: 100, reactor: false, mine: false, days: 14 };
  const inv = inventory({
    moonbase: { last: design },
    satellite: { projects: [{ id: "s1", name: "Relay A" }] },
    control: { delivered: { moon: { crew: 3, modules: 2 }, mars: { crew: 0 } }, base: { moon: { day: 4, energy: 90, air: 100, health: 80 } } },
  });
  assert.equal(inv.satellites[0].name, "Relay A");
  assert.equal(inv.bases.moon.modules, 2);
  assert.equal(inv.bases.mars, null);
  assert.equal(inv.delivered.moon.crew, 3);
  assert.equal(inv.delivered.mars, null); // nothing but zeros
  assert.equal(inv.reports.moon.day, 4);
});

test("missions: the chain of ten, a mission is done only when it is on the Moon, the next opens then", async () => {
  const { missions, SURVEY_SITES } = await import("../web/moonplan-model.js");
  const ids = missions({}).map((m) => m.id);
  assert.deepEqual(ids, ["relay", "survey", "rover", "base", "power", "ice", "ltv", "farm", "scope", "fuel"]);
  const built = { satellite: { done: { moon: 1 } } };
  assert.deepEqual(missions({}).map((m) => m.stage), ["build", "locked", "locked", "locked", "locked", "locked", "locked", "locked", "locked", "locked"]);
  assert.equal(missions(built)[0].stage, "send");
  const sent = { ...built, control: { delivered: { moon: { relay: 1 } } } };
  assert.deepEqual(missions(sent).slice(0, 3).map((m) => m.stage), ["arrived", "send", "locked"]); // the survey has no workshop: it can start at once
  const surveyed = { ...sent, control: { delivered: { moon: { relay: 1 } }, survey: { moon: SURVEY_SITES[0] } } };
  assert.equal(missions(surveyed)[1].stage, "arrived");
  assert.equal(missions(surveyed)[2].stage, "build");
  const late = { satellite: { done: { moon: 1 } }, rover: { done: { moon: 1 } }, moonbase: { done: { moon: 1 } }, control: { survey: { moon: "mare" }, delivered: { moon: { relay: 1, rover: 1, crew: 4, modules: 2, reactor: 1, mine: 1 } } } };
  assert.deepEqual(missions(late).map((m) => m.stage).slice(4), ["arrived", "send", "locked", "locked"]); // (on the plain without ice the ice mine and the propellant plant are left out)
  const pole = { ...late, control: { ...late.control, survey: { moon: "malapert" } } };
  assert.deepEqual(missions(pole).map((m) => m.stage).slice(4), ["arrived", "arrived", "send", "locked", "locked", "locked"]);
});

test("cargo: the items of the later missions can go only when their mission is open", async () => {
  const { cargoPlan, room } = await import("../web/moonplan-model.js");
  const closed = cargoPlan(null, "moon", null, {}, {});
  assert.equal(room(closed, {}, "ltv"), 0);
  const open = cargoPlan(null, "moon", null, {}, { ltv: true, reactor: true });
  assert.equal(room(open, {}, "ltv"), 1);
  assert.equal(room(open, { ltv: 1 }, "ltv"), 0);
  assert.equal(room(open, {}, "reactor"), 1); // the power plant mission asks for a reactor whatever the design says
});

test("the springboard: a depot of 1 t of propellant on the Moon opens the Mars programme, and it stays open", async () => {
  const { marsOpen, moonDepotKg, MARS_FUEL_KG } = await import("../web/moonplan-model.js");
  assert.equal(MARS_FUEL_KG, 1000);
  assert.equal(marsOpen({}), false);
  assert.equal(moonDepotKg({ control: { base: { moon: { fuelKg: 310 } } } }), 310);
  assert.equal(marsOpen({ control: { base: { moon: { fuelKg: 999 } } } }), false);
  assert.equal(marsOpen({ control: { base: { moon: { fuelKg: 1000 } } } }), true);
  assert.equal(marsOpen({ control: { marsOpen: true, base: { moon: { fuelKg: 0 } } } }), true);
});

test("the Mars programme: relay, landing site, rover, base, then power, oxygen, ice, rover, greenhouse and the way home; only the three real places count", async () => {
  const { missions, MARS_SURVEY_SITES } = await import("../web/moonplan-model.js");
  assert.deepEqual(missions({}, "mars").map((m) => m.id), ["relay", "survey", "rover", "base", "power", "oxygen", "ice", "ltv", "farm", "fuel"]);
  assert.deepEqual(missions({}, "mars").map((m) => m.open).slice(0, 4), [true, false, false, false]);
  const relay = { control: { delivered: { mars: { relay: 1 } } } };
  assert.equal(missions(relay, "mars")[1].stage, "send"); // the survey has no workshop: it can start at once
  const moonSite = { control: { delivered: { mars: { relay: 1 } }, survey: { mars: "shackleton" } } };
  assert.equal(missions(moonSite, "mars")[1].arrived, false); // a place of the Moon is no place on Mars
  for (const s of MARS_SURVEY_SITES) assert.equal(missions({ control: { delivered: { mars: { relay: 1 } }, survey: { mars: s } } }, "mars")[1].arrived, true);
  const all = { control: { delivered: { mars: { relay: 1, rover: 1, crew: 2, modules: 1, reactor: 1, oxygen: 1, mine: 1, ltv: 1, greenhouse: 1, plant: 1 } }, survey: { mars: "arcadia" } } };
  assert.ok(missions(all, "mars").every((m) => m.arrived));
  // Jezero has no ice near the ground: no ice mine, and so no propellant of its own
  assert.deepEqual(missions({ control: { survey: { mars: "jezero" } } }, "mars").map((m) => m.id), ["relay", "survey", "rover", "base", "power", "oxygen", "ltv", "farm"]);
});

test("to Mars over the Moon: a rocket for the Moon will do, and every launch takes propellant from the depot of the Moon base", async () => {
  const { rocketChoices, refuelNeedKg, canRefuel, takeFuel, MARS_REFUEL_KG } = await import("../web/moonplan-model.js");
  const sims = { rocket: { projects: [{ id: "r1", name: "R", design: { payloadT: 3, stages: [{ engine: "RS25", count: 1, propT: 80 }, { engine: "RL10", count: 1, propT: 10 }] } }] } };
  assert.equal(rocketChoices(sims, "mars")[0].reach, rocketChoices(sims, "moon")[0].reach);
  assert.equal(refuelNeedKg(3), 3 * MARS_REFUEL_KG);
  assert.equal(canRefuel({ control: { base: { moon: { fuelKg: 2 * MARS_REFUEL_KG } } } }, 2), true);
  assert.equal(canRefuel({ control: { base: { moon: { fuelKg: 2 * MARS_REFUEL_KG - 1 } } } }, 2), false);
  const c = { base: { moon: { fuelKg: 3 * MARS_REFUEL_KG } } };
  takeFuel(c, 2);
  assert.equal(c.base.moon.fuelKg, MARS_REFUEL_KG);
  assert.equal(takeFuel({ base: { moon: { fuelKg: 10 } } }, 3).base.moon.fuelKg, 0);
});

test("a base on Mars is a Mars base: its power and its day are those of Mars", async () => {
  const { siteOf } = await import("../web/basewatch-model.js");
  assert.equal(siteOf({ control: { survey: { mars: "arcadia" } } }, "mars"), "mars");
  assert.equal(siteOf({ control: { survey: { mars: "jezero" } } }, "mars"), "marsDry"); // (the same light, no ice)
  assert.equal(siteOf({}, "mars"), "mars");
});

test("the oxygen plant of a Mars base: it takes power and gives back a part of the stock every sol", async () => {
  const { step, power } = await import("../web/basewatch-model.js");
  const { OXYGEN } = await import("../web/moonbase-model.js");
  const have = { crew: 2, modules: 1, solar: 0, battery: 5000, reactor: 3 };
  const st = { day: 0, supplyLeft: 50, energy: 100, air: 100, health: 100, site: "mars", log: [] };
  assert.equal(power({ ...have, oxygen: 1 }, "mars").loadW - power(have, "mars").loadW, OXYGEN.w);
  const no = step(st, have, () => 0.99);
  const yes = step(st, { ...have, oxygen: 1 }, () => 0.99);
  assert.ok(Math.abs(yes.supplyLeft - no.supplyLeft - OXYGEN.days) < 1e-9);
  // without the power for it the plant stands still
  const weak = { crew: 2, modules: 1, solar: 10, battery: 0, oxygen: 1 };
  assert.equal(step(st, weak, () => 0.99).supplyLeft, 49);
});

test("the way home from Mars: the depot of the Mars base, and the oxygen plant goes on the cargo list only when its mission is open", async () => {
  const { marsDepotKg, MARS_HOME_KG, cargoPlan, room } = await import("../web/moonplan-model.js");
  assert.equal(marsDepotKg({ control: { base: { mars: { fuelKg: 120 } } } }), 120);
  assert.equal(marsDepotKg({}), 0);
  assert.ok(MARS_HOME_KG > 0);
  assert.equal(room(cargoPlan(null, "mars"), {}, "oxygen"), 0);
  assert.equal(room(cargoPlan(null, "mars", null, {}, { oxygen: true }), {}, "oxygen"), 1);
});

test("a restart of the missions is not undone by the account: older progress stays away, newer progress counts again", () => {
  const old = { control: { delivered: { moon: { relay: 1, rover: 1, crew: 2 } }, base: { moon: { day: 40 } }, survey: { moon: "shackleton" }, custom: [{ id: "c1", t: 5 }], t: 100 } };
  const reset = { control: { resetAt: 200, t: 200 } };
  const m = mergeSims(old, reset).control;
  assert.deepEqual(m.delivered, {});
  assert.deepEqual(m.base, {});
  assert.deepEqual(m.survey, {});
  assert.equal(m.resetAt, 200);
  assert.equal(m.custom.length, 1); // (the own missions are not part of the progress)
  assert.deepEqual(mergeSims(reset, old).control.delivered, {}); // either order
  // played on after the reset: a later delivery merges as always
  const later = { control: { delivered: { moon: { relay: 1 } }, t: 300 } };
  assert.equal(mergeSims(reset, later).control.delivered.moon.relay, 1);
});

test("a Moon base without ice (mare): no propellant plant, Mars opens when every mission of the Moon is there, and its flights need no stop", async () => {
  const { marsOpen, canRefuel, moonDry, takeFuel, missions } = await import("../web/moonplan-model.js");
  const done = { satellite: { done: { moon: 1 } }, rover: { done: { moon: 1 } }, moonbase: { done: { moon: 1 } } };
  const all = { relay: 1, rover: 1, crew: 4, modules: 2, reactor: 1, ltv: 1, greenhouse: 1, telescope: 1 };
  const mare = { ...done, control: { survey: { moon: "mare" }, delivered: { moon: all } } };
  assert.equal(moonDry(mare), true);
  assert.equal(missions(mare).some((m) => m.id === "fuel"), false);
  assert.equal(marsOpen(mare), true);
  assert.equal(marsOpen({ ...mare, control: { ...mare.control, delivered: { moon: { ...all, telescope: 0 } } } }), false);
  assert.equal(canRefuel(mare, 5), true);
  const c = { survey: { moon: "mare" }, base: { moon: { fuelKg: 0 } } };
  assert.equal(takeFuel(c, 3).base.moon.fuelKg, 0);
  // at the pole the depot still decides
  const pole = { ...mare, control: { ...mare.control, survey: { moon: "malapert" } } };
  assert.equal(marsOpen(pole), false);
});
