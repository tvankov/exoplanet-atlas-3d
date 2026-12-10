import test from "node:test";
import assert from "node:assert/strict";
import { modelMetres, straightGyr, PLACES } from "../web/locplay.js";

test("Milky Way as a 30 cm plate: Andromeda 7.5 m, Triangulum 9 m, Small Magellanic Cloud 0.6 m", () => {
  assert.equal(modelMetres(PLACES.m31), 7.5);
  assert.equal(modelMetres(PLACES.m33), 9);
  assert.ok(Math.abs(modelMetres(PLACES.smc) - 0.6) < 1e-9);
});
test("2.5 million light years at 400,000 km/h in a straight line: about 6.7 billion years", () => {
  assert.equal(Math.round(straightGyr() * 10) / 10, 6.7);
});
