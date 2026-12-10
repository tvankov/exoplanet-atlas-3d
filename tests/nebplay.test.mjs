import test from "node:test";
import assert from "node:assert/strict";
import { lightLeft, yearText, NEBULAE, CRAB_SEEN } from "../web/nebplay.js";

test("the Crab star exploded around 5447 BC", () => {
  assert.equal(yearText(lightLeft(CRAB_SEEN, 6500), (y) => `${y} BC`), "5447 BC");
});
test("the Eagle Nebula keeps both distances, NASA and ESA", () => {
  assert.deepEqual(NEBULAE.find((n) => n.id === "eagle").ly, [6500, 7000]);
  assert.ok(NEBULAE.find((n) => n.id === "horse").ly[0] < NEBULAE.find((n) => n.id === "orion").ly[0]);
});
