import test from "node:test";
import assert from "node:assert/strict";
import { readNumber, writeNumber, numberPieces } from "../web/lernfluss.js";

test("German and English numbers are read by their own rules", () => {
  assert.deepEqual(readNumber("4.879", "de"), { value: 4879, decimals: 0, grouped: true });
  assert.deepEqual(readNumber("57,9", "de"), { value: 57.9, decimals: 1, grouped: false });
  assert.deepEqual(readNumber("4,879", "en"), { value: 4879, decimals: 0, grouped: true });
  assert.deepEqual(readNumber("57.9", "en"), { value: 57.9, decimals: 1, grouped: false });
  assert.equal(readNumber("1.5", "de"), null); // not a German number
  assert.equal(readNumber("12", "bg"), null); // a language that is left as it is
});
test("a number is written again as it was read", () => {
  for (const [token, lang] of [["4.879", "de"], ["57,9", "de"], ["12.756", "de"], ["4,879", "en"], ["4.24", "en"], ["8", "de"]]) {
    const spec = readNumber(token, lang);
    assert.equal(writeNumber(spec.value, spec, lang), token);
  }
  assert.equal(writeNumber(0, readNumber("57,9", "de"), "de"), "0,0");
});
test("only numbers with a unit become counters", () => {
  const pieces = numberPieces("Ein Jahr dauert 88 Erdentage, und 1995 war es anders. Der Merkur ist 57,9 Mio. km weit weg.", "de");
  assert.deepEqual(pieces.filter((p) => typeof p !== "string").map((p) => p.token), ["88", "57,9"]);
  assert.equal(pieces.map((p) => (typeof p === "string" ? p : p.token)).join(""), "Ein Jahr dauert 88 Erdentage, und 1995 war es anders. Der Merkur ist 57,9 Mio. km weit weg.");
  assert.deepEqual(numberPieces("It takes 8 minutes and 20 seconds, at 465 °C.", "en").filter((p) => typeof p !== "string").map((p) => p.token), ["8", "20", "465"]);
});
