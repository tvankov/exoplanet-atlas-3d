import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// the module draws with three.js in the browser; its pure parts are read out of the source and run here
const source = readFileSync(new URL("../web/kepler-land.js", import.meta.url), "utf8");
const piece = (from, till) => source.slice(source.indexOf(from), source.indexOf(till)).replaceAll("export ", "");
const { GRAVITY, DECK, keepOnDeck, looksWide } = new Function(`${piece("export const GRAVITY", "const TEXT = {")}; return { GRAVITY, DECK, keepOnDeck, looksWide };`)();

test("Kepler-16 b: the gravity follows from mass and radius", () => {
  assert.ok(Math.abs(GRAVITY / 9.81 - 1.48) < 0.03, String(GRAVITY));
});

test("Kepler-16 b: the orange sun looks as wide as ours, the red dwarf a third of that", () => {
  assert.ok(Math.abs(looksWide(0.65) - 0.49) < 0.02);
  assert.ok(Math.abs(looksWide(0.23) - 0.17) < 0.02);
});

test("Kepler-16 b: nobody walks off the deck or through the cabin", () => {
  for (let a = 0; a < 6.3; a += 0.3) {
    const [x, z] = keepOnDeck(Math.cos(a) * 40, Math.sin(a) * 40);
    assert.ok(Math.hypot(x, z) <= DECK);
  }
  const [x, z] = keepOnDeck(-5.5, 5);
  assert.ok(Math.hypot(x + 6, z - 5) >= 3.29);
});

const titan = readFileSync(new URL("../web/titan-land.js", import.meta.url), "utf8");
const bits = titan.slice(titan.indexOf("export const TITAN_GRAVITY"), titan.indexOf("const TEXT = {")) + titan.slice(titan.indexOf("const hash = "), titan.indexOf("function canvasMap"));
const world = new Function(`${bits.replaceAll("export ", "")}; return { TITAN_GRAVITY, REACH, titanGround, keepNear };`)();

test("Titan: a seventh of the Earth's gravity, so the same push carries over 3 m high", () => {
  assert.ok(Math.abs(world.TITAN_GRAVITY / 9.81 - 0.14) < 0.005);
  assert.ok(Math.abs(9 / (2 * world.TITAN_GRAVITY) - 3.3) < 0.1);
});

test("Titan: flat where the probe lies, and nobody walks through it or out of the world", () => {
  assert.ok(Math.abs(world.titanGround(0, 0)) < 0.01);
  const [x, z] = world.keepNear(1.5, -3.6);
  assert.ok(Math.hypot(x - 1.4, z + 3.6) >= 1.09);
  assert.ok(Math.hypot(...world.keepNear(900, 300)) <= world.REACH + 1e-9);
});
