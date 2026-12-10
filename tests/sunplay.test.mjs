import test from "node:test";
import assert from "node:assert/strict";
import { GUESSES, valueOf, sliderOf, verdict, offBy, clock, lightAt, LIGHT_SECONDS } from "../web/sunplay.js";

const g = (id) => GUESSES.find((x) => x.id === id);

test("the slider covers the range of each guess", () => {
  for (const x of GUESSES) {
    assert.equal(valueOf(x, 0), x.min);
    assert.equal(valueOf(x, 1000), x.max);
    assert.ok(Math.abs(valueOf(x, sliderOf(x, x.real)) - x.real) <= Math.max(1, x.real * 0.03));
  }
});
test("verdicts", () => {
  assert.equal(verdict(g("earths"), 109), "tight");
  assert.equal(verdict(g("earths"), 100), "tight");
  assert.equal(verdict(g("earths"), 75), "near");
  assert.equal(verdict(g("earths"), 20), "far");
  assert.equal(verdict(g("light"), 8), "tight");
  assert.equal(verdict(g("light"), 30), "far");
  assert.equal(verdict(g("mass"), 99), "tight");
  assert.equal(verdict(g("mass"), 50), "far");
  assert.ok(offBy(g("mass"), 99.8) === 0);
});
test("the clock and the light", () => {
  assert.equal(clock(500), "8:20");
  assert.equal(clock(65), "1:05");
  assert.equal(lightAt(1), LIGHT_SECONDS);
  assert.equal(lightAt(2), LIGHT_SECONDS);
  assert.equal(lightAt(-1), 0);
});
