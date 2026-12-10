import test from "node:test";
import assert from "node:assert/strict";
import { MOONS, ROUNDS, sortedBySize, markAngle } from "../web/moonplay.js";

test("the sorting puzzle follows the NASA sizes", () => {
  assert.deepEqual(sortedBySize(ROUNDS.big), ["moon", "mercury", "titan", "ganymede"]); // Ganymede and Titan are bigger than Mercury
  assert.deepEqual(sortedBySize(ROUNDS.small), ["triton", "europa", "moon", "titan"]);
});
test("Ganymede is the largest moon", () => {
  const sized = MOONS.filter((m) => m.diameter);
  assert.equal(sized.sort((a, b) => b.diameter - a.diameter)[0].id, "ganymede");
});
test("a locked Moon always points its mark at the Earth", () => {
  for (const a of [0, 1, 2.5, 4]) {
    const m = markAngle(a, true);
    // the mark points from the Moon (at angle a) back to the centre
    assert.ok(Math.abs(Math.cos(m) + Math.cos(a)) < 1e-9 && Math.abs(Math.sin(m) + Math.sin(a)) < 1e-9);
  }
  assert.equal(markAngle(2, false), 0);
});
