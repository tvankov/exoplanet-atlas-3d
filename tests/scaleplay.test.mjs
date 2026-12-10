import test from "node:test";
import assert from "node:assert/strict";
import { lightSeconds, lightTime, modelMetres, PROXIMA_KM, EARTH_KM, ROUNDS, byDistance, niceLength } from "../web/scaleplay.js";

test("the light takes 8 min 19 s to the Earth and about 4 h 11 min to Neptune", () => {
  assert.equal(lightTime(lightSeconds(149.6), "de"), "8 Min. 19 Sek.");
  assert.equal(lightTime(lightSeconds(4515), "en"), "4 h 11 min");
});
test("the model: a Sun of 30 cm puts the Earth about 32 m away, 2.8 mm big", () => {
  assert.equal(Math.round(modelMetres(149.6e6, 30)), 32);
  assert.equal(niceLength(modelMetres(EARTH_KM, 30), "en"), "2.8 mm");
  assert.ok(modelMetres(PROXIMA_KM, 30) / 1000 > 8000 && modelMetres(PROXIMA_KM, 30) / 1000 < 9000); // thousands of km
});
test("the sorting puzzle follows the NASA distances", () => {
  assert.deepEqual(byDistance(ROUNDS.near), ["earth", "mars", "ceres", "jupiter"]);
  assert.deepEqual(byDistance(ROUNDS.far), ["saturn", "uranus", "neptune", "pluto"]);
});
