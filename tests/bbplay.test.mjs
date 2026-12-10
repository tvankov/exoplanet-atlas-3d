import test from "node:test";
import assert from "node:assert/strict";
import { momentAt, timeWords, ORIGIN, spread } from "../web/bbplay.js";

const Y = 365.25 * 86400;
const units = { s: "s", min: "min", y: "y", my: "My", gy: "Gy" };
test("the moments come in the right order", () => {
  assert.equal(momentAt(0.5), null);
  assert.equal(momentAt(2), "soup");
  assert.equal(momentAt(600), "helium");
  assert.equal(momentAt(1e6 * Y), "light");
  assert.equal(momentAt(13.8e9 * Y), "now");
});
test("times in words", () => {
  assert.equal(timeWords(300, units), "5 min");
  assert.equal(timeWords(380000 * Y, units), "380,000 y");
  assert.equal(timeWords(13.8e9 * Y, units), "13.8 Gy");
});
test("only hydrogen, helium, lithium and beryllium from the Big Bang", () => {
  assert.deepEqual(Object.keys(ORIGIN).filter((k) => ORIGIN[k] === "bang"), ["H", "He", "Li", "Be"]);
});
test("the play model: a growing speed gets ahead of a steady one", () => {
  assert.ok(spread(2, true) > spread(2, false));
});
