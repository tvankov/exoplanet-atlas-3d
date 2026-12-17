import test from "node:test";
import assert from "node:assert/strict";
import { analyse, meets, verdict, clean, solveDesign, rating, CHALLENGES, ENGINES, G0, ORBIT_MS } from "../web/rocketsim.js";
import { mergeSims } from "../web/state-merge.js";

const one = (propT, count = 1, payloadT = 1) => ({ payloadT, stages: [{ engine: "F1", count, propT }] });
test("the ideal rocket equation, stage by stage", () => {
  const d = one(200);
  const r = analyse(d);
  const s = r.stages[0];
  assert.ok(Math.abs(s.dv - s.isp * G0 * Math.log(s.m0 / s.m1)) < 1e-6);
  assert.equal(s.m0 - s.m1, 200000);
});
test("engine values from NASA: F-1 1,522,000 lbf at sea level is about 6,770 kN", () => {
  assert.equal(Math.round(ENGINES.F1.thrustSl / 1000), 6770);
});
test("too heavy does not lift off, and says why", () => {
  const d = one(1000); // 1,000 t of propellant on one F-1
  assert.equal(analyse(d).lifts, false);
  assert.equal(verdict(d, CHALLENGES[0]), "heavy");
});
test("one stage is not enough for orbit, a second stage on top is", () => {
  assert.equal(meets(one(200), CHALLENGES[1]), false);
  const two = { payloadT: 1, stages: [{ engine: "F1", count: 1, propT: 300 }, { engine: "RL10", count: 1, propT: 20 }] };
  assert.equal(meets(two, CHALLENGES[1]), true);
  assert.ok(analyse(two).dv >= ORBIT_MS);
});
test("the loss to gravity makes it harder", () => {
  const d = { payloadT: 5, stages: [{ engine: "F1", count: 5, propT: 2000 }, { engine: "RS25", count: 4, propT: 400 }, { engine: "RL10", count: 1, propT: 25 }] };
  assert.ok(analyse(d, { gravityLoss: true }).dv < analyse(d).dv);
});
test("a design from storage is cleaned up", () => {
  const c = clean({ payloadT: -5, stages: [{ engine: "X", count: 99, propT: "a" }, {}, {}, {}] });
  assert.equal(c.payloadT, 0.1);
  assert.equal(c.stages.length, 3);
  assert.equal(c.stages[0].engine, "F1");
  assert.equal(c.stages[0].count, 9);
});
test("merging saved rockets of two devices keeps both and the earlier challenge", () => {
  const a = { rocket: { projects: [{ id: "r1", name: "A", t: 1 }], done: { orbit: 5 }, t: 10 } };
  const b = { rocket: { projects: [{ id: "r2", name: "B", t: 2 }, { id: "r1", name: "A2", t: 3 }], done: { orbit: 3, heavy: 4 }, t: 5 } };
  const m = mergeSims(a, b).rocket;
  assert.deepEqual(m.projects.map((p) => p.name), ["A2", "B"]);
  assert.deepEqual(m.done, { orbit: 3, heavy: 4 });
});

test("the automatic solution does every mission, with a margin", () => {
  for (const ch of CHALLENGES) {
    const d = solveDesign(ch);
    assert.ok(d, ch.id);
    assert.ok(meets(d, ch), ch.id);
    assert.deepEqual(clean(d), d); // inside the limits of the workshop
    if (ch.id !== "liftoff") assert.ok(analyse(d, { gravityLoss: !!ch.gravityLoss }).dv >= ORBIT_MS * 1.05, ch.id);
  }
});

test("the stars: none when the mission is not done, three for a light rocket with a margin", () => {
  const weak = { payloadT: 118, stages: [{ engine: "F1", count: 1, propT: 100 }] };
  assert.equal(rating(weak, CHALLENGES[4]).stars, 0);
  for (const ch of CHALLENGES) {
    const best = rating(solveDesign(ch), ch);
    assert.equal(best.stars, 3, ch.id); // the answer of the solver is the model for three stars
  }
  const heavy = { payloadT: 1, stages: [{ engine: "F1", count: 1, propT: 200 }] }; // lifts off, but far from light
  const r = rating(heavy, CHALLENGES[0]);
  assert.ok(r.stars >= 1 && r.stars < 3);
});
test("stars of a challenge: the best of both sides", () => {
  const m = mergeSims({ rocket: { stars: { orbit: 2, heavy: 1 }, t: 1 } }, { rocket: { stars: { orbit: 3 }, t: 2 } }).rocket;
  assert.deepEqual(m.stars, { orbit: 3, heavy: 1 });
});
test("the Falcon 9 rebuilt: nine Merlin engines give the 7.6 MN SpaceX names, and the real stages reach orbit with 12 t", () => {
  const fall = { payloadT: 12, stages: [{ engine: "MERLIN", count: 9, propT: 411 }, { engine: "MVAC", count: 1, propT: 107.5 }] };
  const r = analyse(fall, { gravityLoss: true });
  assert.ok(Math.abs(r.stages[0].thrust - 7.6e6) < 0.1e6);
  assert.ok(r.lifts);
  assert.ok(r.dv >= ORBIT_MS);
  const ch = CHALLENGES.find((c) => c.id === "falcon9");
  assert.ok(meets(fall, ch));
});
