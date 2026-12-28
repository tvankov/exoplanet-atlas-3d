// The places of the discoveries (web/disc-places.js): the list in My Universe is sorted by them. Every discovery has one place.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLACE_GROUPS, byPlace } from "../web/disc-places.js";

const index = JSON.parse(readFileSync(new URL("../web/data/discoveries/index.json", import.meta.url), "utf8")).entries;

test("every discovery is in one place, none in two", () => {
  const listed = PLACE_GROUPS.flatMap((g) => g.ids);
  assert.deepEqual([...listed].sort(), index.map((e) => e.id).sort());
});

test("the places are named in four languages", () => {
  for (const g of PLACE_GROUPS) for (const lang of ["en", "de", "ja", "bg"]) assert.ok(g.title[lang], `${g.id}: ${lang}`);
});

test("a list is split by place, in the order of the places; a place without a discovery is left out", () => {
  const some = index.filter((e) => ["miranda-verona-rupes", "apollo-11", "uranus-tilted"].includes(e.id));
  assert.deepEqual(byPlace(some).map((g) => [g.id, g.entries.map((e) => e.id)]), [["moon", ["apollo-11"]], ["far", ["uranus-tilted", "miranda-verona-rupes"]]]);
  assert.deepEqual(byPlace([]), []);
});
