// The player (walk.js) reads its settings from what openWorld (worlds/kit.js) hands to it. A setting that is read there but not
// handed on does nothing at all, without any error.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../web/${path}`, import.meta.url), "utf8");

test("every setting the player reads is handed on to it", () => {
  const wanted = new Set([...read("walk.js").matchAll(/\bspec\.(\w+)/g)].map((m) => m[1]));
  const kit = read("worlds/kit.js");
  const from = kit.indexOf("return walkWorld(", kit.indexOf("export function openWorld"));
  const handed = kit.slice(from, kit.indexOf("build({", from));
  const missing = [...wanted].filter((key) => key !== "build" && !new RegExp(`[\\s{,]${key}\\s*[:,]`).test(handed));
  assert.deepEqual(missing, []);
});
