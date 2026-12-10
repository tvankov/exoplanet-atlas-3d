import test from "node:test";
import assert from "node:assert/strict";
import { LIGHT_YEAR_KM, TRAVELLERS, yearsTo, ROUNDS, byLight } from "../web/neighborplay.js";

test("a light year is about 9.46 trillion km", () => {
  assert.equal(Math.round(LIGHT_YEAR_KM), 9460730472581);
});
test("the journey to Proxima: light 4.25 years, Voyager 1 about 75,000, the car about 46 million", () => {
  const [light, voyager, car] = TRAVELLERS.map((t) => yearsTo(t.kms));
  assert.ok(Math.abs(light - 4.25) < 1e-9);
  assert.equal(Math.round(voyager / 1000), 75);
  assert.equal(Math.round(car / 1e6), 46);
});
test("the light times sort as they should", () => {
  assert.deepEqual(byLight(ROUNDS.a), ["moon", "sun", "neptune", "proxima"]);
  assert.deepEqual(byLight(ROUNDS.b), ["sun", "neptune", "voyager", "proxima"]);
});
