// The start of a rocket in the workshop: when the fire lights, when the sound arrives, where the camera stands.
import test from "node:test";
import assert from "node:assert/strict";
import { ENGINES } from "../web/rocketsim.js";
import { FUEL, BEACH, SOUND_SPEED, ignitionAt, shotName, shotView, roarAt } from "../web/launch-model.js";

test("every engine has a fuel, and hydrogen engines are not drawn with the kerosene fire", () => {
  for (const id of Object.keys(ENGINES)) assert.ok(["kerosene", "hydrogen", "methane"].includes(FUEL[id]), id);
  assert.equal(FUEL.F1, "kerosene");
  assert.equal(FUEL.MERLIN, "kerosene");
  assert.equal(FUEL.RS25, "hydrogen");
  assert.equal(FUEL.RL10, "hydrogen");
  assert.equal(FUEL.RAPTOR, "methane");
});

test("the engines light seconds before the arms let go", () => {
  assert.equal(ignitionAt(false), -4);
  assert.ok(ignitionAt(true) > -3 && ignitionAt(true) < 0); // the film of a mission starts at -3
});

test("the views come one after the other; the film of a mission has no view from the beach", () => {
  const names = [-4.8, -3, -2, -0.2, 3, 9].map((t) => shotName(t, { lifts: true, film: false }));
  assert.deepEqual(names, ["pad", "pad", "beach", "pad", "rise", "follow"]);
  assert.ok(![-3, -2, -1, 0, 2].some((t) => shotName(t, { lifts: true, film: true }) === "beach"));
  assert.equal(shotName(9, { lifts: false, film: false }), "pad"); // a rocket that stays is watched on the pad
});

test("sound needs its time: seen from the beach the fire is silent at first", () => {
  const how = { ignition: -4, lifts: true, rate: 1 };
  assert.ok(Math.abs(BEACH / SOUND_SPEED - 2.65) < 0.05);
  assert.equal(roarAt(-2, BEACH, how), 0); // two seconds after the ignition nothing has arrived yet
  assert.ok(roarAt(-0.9, BEACH, how) > 0.3);
  assert.ok(roarAt(-3.2, 50, how) > 0.3); // beside the pad it is there at once
  assert.equal(roarAt(-4.5, 50, how), 0);
});

test("the camera stays above the ground, and the beach is far away", () => {
  for (const height of [25, 90]) {
    for (const t of [-5, -3, -2, -0.2, 1, 3, 5, 7, 14]) {
      const base = t > 0 ? 9 + t * t * 8 : 9;
      const v = shotView(t, { height, base, top: 9, lifts: true, film: false });
      assert.ok(v.eye[1] > 9, `below the pad at ${t}`);
      assert.ok(v.fov > 3 && v.fov < 75);
      assert.ok([...v.eye, ...v.aim, v.shake].every(Number.isFinite));
    }
  }
  const far = shotView(-2, { height: 90, base: 9, top: 9, lifts: true, film: false });
  assert.ok(Math.abs(Math.hypot(far.eye[0], far.eye[2]) - BEACH) < 5);
});

test("from the pad the camera looks at the fire, and after the launch it goes up with the rocket", () => {
  const at = (t, base) => shotView(t, { height: 90, base, top: 9, lifts: true, film: false });
  assert.ok(at(-3, 9).aim[1] < 9 + 45);
  assert.ok(at(9, 900).aim[1] > 900);
  assert.ok(Math.hypot(at(9, 900).eye[0], at(9, 900).eye[2]) < 400);
});

test("the camera never stands inside a building of the island", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../web/islandworld.js", import.meta.url), "utf8");
  const sites = [...source.matchAll(/\{ id: "(\w+)", x: (-?\d+), z: (-?\d+), r: (\d+) \}/g)].map(([, id, x, z, r]) => ({ id, x: +x, z: +z, r: +r }));
  assert.ok(sites.length >= 9);
  for (let height = 20; height <= 130; height += 5) {
    for (const t of [-4, -0.2, 1, 2, 3, 4.5, 5.5, 8, 14]) {
      const v = shotView(t, { height, base: 9 + Math.max(0, t) ** 2 * 8, top: 9, lifts: true, film: false });
      for (const s of sites) {
        // (from above 60 m one looks over every roof)
        if (v.eye[1] < 60) assert.ok(Math.hypot(v.eye[0] - s.x, v.eye[2] - s.z) > s.r, `${s.id}: rocket ${height} m, ${t} s`);
      }
    }
  }
});
