// Tests of the reports from the base (web/basewatch-model.js). Run with: node --test tests/
import test from "node:test";
import assert from "node:assert/strict";
import { running, fresh, step, advance, repairByCrew, deliverTo, addSupply, crewCan, INCIDENTS, DAY_MS, CALM_DAYS } from "../web/basewatch-model.js";

const have = { crew: 4, modules: 3, solar: 100, battery: 200, supply: 30, rover: 1 };

test("the base runs only when someone lives in a module", () => {
  assert.equal(running({}), false);
  assert.equal(running({ crew: 2 }), false);
  assert.equal(running({ modules: 2 }), false);
  assert.equal(running(have), true);
});

test("a quiet day: the stock gets smaller by one day, nothing happens", () => {
  const s = step(fresh(have), have, () => 0.99);
  assert.equal(s.day, 1);
  assert.equal(s.supplyLeft, 29);
  assert.equal(s.incident, null);
});

test("an incident opens by chance, only one that can happen to this base, and hurts every day it stays", () => {
  let s = step(fresh(have, CALM_DAYS), have, () => 0.0); // chance hits, the first kind (after the quiet first days)
  assert.ok(s.incident);
  assert.ok(INCIDENTS[s.incident.id].when({ crew: 4, modules: 3, solar: 100, battery: 200, supply: 30, rover: 1, reactor: 0, mine: 0 }));
  const id = s.incident.id;
  const [k, v] = Object.entries(INCIDENTS[id].dmg)[0];
  const before = s[k];
  s = step(s, have, () => 0.99);
  assert.equal(s[k], before - v);
});

test("the first days of a new base are quiet: no chance incident, even when the chance hits", () => {
  let s = fresh(have);
  for (let d = 1; d <= CALM_DAYS; d++) {
    s = step(s, have, () => 0.0);
    assert.equal(s.incident, null);
  }
  assert.ok(step(s, have, () => 0.0).incident);
});

test("without a reactor there is no reactor fault", () => {
  for (let i = 0; i < 50; i++) {
    const s = step(fresh(have, CALM_DAYS), have, () => i / 50 === 0 ? 0 : (i % 7) / 100);
    assert.notEqual(s.incident?.id, "reactor");
    assert.notEqual(s.incident?.id, "drill");
  }
});

test("the crew can repair it themselves for a price in health, if there are enough people", () => {
  let s = { ...fresh(have), incident: { id: "leak", since: 1 } };
  assert.equal(crewCan(s, have), true);
  const r = repairByCrew(s, have);
  assert.equal(r.incident, null);
  assert.equal(r.health, 100 - INCIDENTS.leak.crew.health);
  assert.equal(r.log[0].how, "crew");
  assert.equal(crewCan(s, { ...have, crew: 1 }), false);
  assert.equal(repairByCrew(s, { ...have, crew: 1 }).incident?.id, "leak"); // one person cannot
});

test("a flight with what is needed closes the incident, one with less does not", () => {
  const s = { ...fresh(have), incident: { id: "dust", since: 2 } };
  assert.equal(deliverTo(s, { solar: 10 }).incident?.id, "dust");
  const done = deliverTo(s, { solar: 20 });
  assert.equal(done.incident, null);
  assert.equal(done.log[0].how, "flight");
  assert.equal(addSupply({ supplyLeft: 2 }, { supply: 20 }).supplyLeft, 22);
});

test("when the stock runs low the stock incident comes, and without any food the health falls", () => {
  let s = { ...fresh({ ...have, supply: 6 }), supplyLeft: 6 };
  s = step(s, have, () => 0.99);
  assert.equal(s.incident.id, "stock");
  let t = { ...fresh(have), supplyLeft: 0, incident: { id: "stock", since: 1 } };
  t = step(t, have, () => 0.99);
  assert.ok(t.health < 100);
});

test("nothing is destroyed: when the crew is too weak the base falls back to emergency operation", () => {
  let s = { ...fresh(have), health: 2, incident: { id: "drill", since: 1 } };
  s = step(s, have, () => 0.99);
  assert.equal(s.incident, null);
  assert.equal(s.health, 40);
  assert.equal(s.log[0].how, "emergency");
});

test("time: days come one at a time, at most a few in one go, and the rest of a day is kept", () => {
  const s0 = fresh(have);
  const a = advance(s0, have, DAY_MS * 2.5, () => 0.99);
  assert.equal(a.state.day, 2);
  assert.equal(Math.round(a.state.rest), DAY_MS / 2);
  const b = advance(s0, have, DAY_MS * 100, () => 0.99, 5);
  assert.equal(b.state.day, 5);
  const c = advance(fresh(have, CALM_DAYS), have, DAY_MS, () => 0);
  assert.ok(c.opened);
});

test("a working ice mine gives back part of the stock every day; a broken rig or an empty base gives nothing", async () => {
  const { MINE_DAYS } = await import("../web/basewatch-model.js");
  const h = { crew: 4, modules: 2, supply: 30, mine: 1 };
  const s = step(fresh(h), h, () => 0.99);
  assert.ok(Math.abs(s.supplyLeft - (30 + MINE_DAYS - 1)) < 1e-9);
  const broken = { ...fresh(h), incident: { id: "drill", since: 1 } };
  assert.equal(step(broken, h, () => 0.99).supplyLeft, 29);
  const none = { ...h, mine: 0 };
  assert.equal(step(fresh(none), none, () => 0.99).supplyLeft, 29);
  const three = { ...h, mine: 3, supply: 3 }; // 3 mines make more than is eaten: no shortage, no stock incident
  assert.equal(step(fresh(three), three, () => 0.99).incident, null);
});

test("power: panels, reactor and battery against what the base uses; a shortage drains the energy, and without energy the air falls", async () => {
  const { power } = await import("../web/basewatch-model.js");
  assert.equal(power({ crew: 0, modules: 0 }).short, 0); // an empty base needs nothing
  const rich = { crew: 2, modules: 1, solar: 200, battery: 600, reactor: 1, supply: 30 };
  assert.equal(power(rich).short, 0);
  const poor = { crew: 4, modules: 6, solar: 10, battery: 10, supply: 30 };
  assert.ok(power(poor).short > 0.8);
  const a = step({ ...fresh(poor), energy: 50 }, poor, () => 0.99);
  assert.ok(a.energy < 50);
  const b = step({ ...fresh(rich), energy: 50 }, rich, () => 0.99);
  assert.equal(b.energy, 53);
  const c = step({ ...fresh(poor), energy: 0, air: 80 }, poor, () => 0.99);
  assert.ok(c.air < 80);
});

import { waterFarm, harvestFarm, farmGrowth, addIce, siteOf, FARM_GROW_DAYS, FARM_WATER_DAYS, FARM_YIELD_DAYS, ICE_TRIP_DAYS } from "../web/basewatch-model.js";

test("greenhouse: water costs stock, the crop is ripe after the growing days, the harvest feeds the crew", () => {
  const b = { day: 10, supplyLeft: 5 };
  const w = waterFarm(b);
  assert.equal(w.supplyLeft, 5 - FARM_WATER_DAYS);
  assert.equal(farmGrowth(w), 0);
  assert.equal(waterFarm(w), w); // not twice while growing
  assert.equal(harvestFarm(w), w); // not ripe yet
  const ripe = { ...w, day: 10 + FARM_GROW_DAYS };
  const h = harvestFarm(ripe);
  assert.equal(h.supplyLeft, 5 - FARM_WATER_DAYS + FARM_YIELD_DAYS);
  assert.equal(h.farm, undefined);
  assert.equal(waterFarm({ day: 1, supplyLeft: 0.1 }).farm, undefined); // too little water
});

test("ice trip and landing site", () => {
  assert.equal(addIce({ supplyLeft: 1 }).supplyLeft, 1 + ICE_TRIP_DAYS);
  assert.equal(siteOf({ control: { survey: { moon: "mare" } } }, "moon"), "equator");
  assert.equal(siteOf({ control: { survey: { moon: "malapert" } } }, "moon"), "pole");
  const noIce = step({ day: 1, supplyLeft: 10, site: "equator" }, { crew: 2, modules: 1, mine: 1, solar: 100, battery: 200 }, () => 0.99);
  assert.equal(noIce.supplyLeft, 9); // the mine brings nothing on the plain
});

import { power, cleanPanels, toggleSaver, DUST_LOSS, SAVER_FACTOR } from "../web/basewatch-model.js";

test("dust makes less power, wiping brings it back, the saving mode cuts the load", () => {
  const clean = power(have, "pole", { dust: 0 });
  const dusty = power(have, "pole", { dust: 1 });
  assert.ok(Math.abs(dusty.avgW - (clean.avgW - clean.avgW * DUST_LOSS)) < 1e-6 || dusty.avgW < clean.avgW);
  assert.ok(dusty.avgW < clean.avgW);
  const saving = power(have, "pole", { saver: true });
  assert.ok(Math.abs(saving.loadW - clean.loadW * SAVER_FACTOR) < 1e-6);
  assert.equal(cleanPanels({ dust: 0.7 }).dust, 0);
  assert.equal(toggleSaver({ saver: false }).saver, true);
  const day = step({ day: 1, supplyLeft: 20, dust: 0 }, have, () => 0.99);
  assert.ok(day.dust > 0 && day.dust <= 1);
});

import { restCrew, canRest, restLeft, REST_GAIN, REST_COOLDOWN } from "../web/basewatch-model.js";

test("a day of rest brings health back, but not every day", () => {
  const b = { day: 10, health: 50 };
  assert.equal(canRest(b), true);
  const r = restCrew(b);
  assert.equal(r.health, 50 + REST_GAIN);
  assert.equal(canRest(r), false);
  assert.equal(restLeft(r), REST_COOLDOWN);
  assert.equal(canRest({ ...r, day: 10 + REST_COOLDOWN }), true);
  assert.equal(canRest({ day: 1, health: 100 }), false); // nothing to rest from
  assert.equal(restCrew({ day: 1, health: 100 }).health, 100);
});

import { toggleBoost, serviceReactor, isNight, nightIn, canObserve, observe, REACTOR_BOOST, WEAR_BOOST_PER_DAY } from "../web/basewatch-model.js";

test("reactor boost gives more power and wears out, service resets; telescope listens only at night, once a day", () => {
  const hr = { ...have, reactor: 1 };
  const normal = power(hr, "pole", {});
  const boost = power(hr, "pole", { boost: true });
  const worn = power(hr, "pole", { wear: 1 });
  assert.ok(boost.avgW > normal.avgW && worn.avgW < normal.avgW);
  const d = step({ day: 1, supplyLeft: 20, boost: true, wear: 0 }, hr, () => 0.99);
  assert.ok(Math.abs(d.wear - WEAR_BOOST_PER_DAY) < 1e-9);
  assert.equal(serviceReactor({ wear: 0.8 }).wear, 0);
  assert.equal(toggleBoost({}).boost, true);
  assert.equal(REACTOR_BOOST > 1, true);
  assert.equal(isNight(3), false);
  assert.equal(isNight(20), true);
  assert.ok(nightIn(3) > 0 && nightIn(20) === 0);
  const n = { day: 20, energy: 80 };
  assert.equal(canObserve(n), true);
  const o = observe(n);
  assert.equal(o.science, 1);
  assert.equal(canObserve(o), false); // once a day
  assert.equal(canObserve({ day: 3, energy: 80 }), false); // not by day
  assert.equal(canObserve({ day: 20, energy: 10 }), false); // too little power
});

import { plantState, togglePlant, PLANT_MIN_STOCK } from "../web/basewatch-model.js";
import { PLANT, MINE, H2_SHARE } from "../web/moonbase-model.js";
test("propellant plant: the numbers follow electrolysis (53 kWh per kg of hydrogen) and liquefying (12), and the mixture of the engines (6 : 1)", () => {
  assert.ok(Math.abs(H2_SHARE - 0.1119) < 0.0005); // water is 11.2 % hydrogen by mass
  assert.equal(PLANT.w, 12100); // 40 kg of water a day: 4.5 kg of hydrogen × 65 kWh = 291 kWh a day, about 12 kW
  assert.equal(PLANT.kgFuelDay, 31); // 4.5 kg of hydrogen with 6 times as much oxygen
  assert.ok(PLANT.kgFuelDay < MINE.kgWaterDay); // never more propellant than water
});
test("propellant plant: runs only on spare power, with a mine, with enough stock; then the depot grows and one mine gives no stock", () => {
  const base = { crew: 2, modules: 2, mine: 1, plant: 1, reactor: 1, solar: 30, battery: 400 };
  const rich = { ...base, reactor: 3 };
  const st = { day: 5, energy: 100, air: 100, health: 100, supplyLeft: 50, log: [], site: "pole" };
  assert.equal(plantState(st, { ...base, plant: 0 }).why, "none");
  const weak = plantState(st, base);
  assert.equal(weak.why, "power"); // one reactor carries the base, not the plant as well
  assert.ok(weak.needW > 0 && weak.addSolarM2 > 0);
  assert.equal(plantState(st, rich).on, true);
  assert.equal(plantState({ ...st, supplyLeft: PLANT_MIN_STOCK }, rich).why, "stock"); // the crew needs the water
  assert.equal(plantState(togglePlant(st), rich).why, "off");
  assert.equal(plantState({ ...st, incident: { id: "drill", since: 1 } }, rich).why, "drill");
  assert.equal(plantState(st, rich, "equator").why, "mine"); // no ice on the plain
  const next = step(st, rich, () => 0.99);
  assert.equal(next.fuelKg, PLANT.kgFuelDay);
  assert.equal(next.supplyLeft, 49); // the water of the mine went to the plant: one day eaten, nothing back
  const without = step(st, { ...rich, plant: 0 }, () => 0.99);
  assert.equal(without.fuelKg, undefined);
  assert.ok(Math.abs(without.supplyLeft - 49.4) < 1e-9);
});
