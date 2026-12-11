import test from "node:test";
import assert from "node:assert/strict";
import { periodS, speedMs, eclipseShare, sunSyncDeg, launchLimitKg, analyse, checks, meets, clean, CHALLENGES, DEFAULT_DESIGN } from "../web/satellite-model.js";

test("orbits: the period of the geostationary orbit is one sidereal day, GPS about 12 hours", () => {
  assert.ok(Math.abs(periodS(35786) - 86164) < 100);
  assert.ok(Math.abs(periodS(20200) / 3600 - 11.97) < 0.05);
  assert.ok(Math.abs(periodS(400) / 60 - 92.6) < 0.5); // the space station's 92 minutes
  assert.ok(Math.abs(speedMs(400) - 7670) < 20);
});

test("the shadow: a third of a low orbit, much less far out", () => {
  assert.ok(Math.abs(eclipseShare(400) - 0.37) < 0.03);
  assert.ok(eclipseShare(35786) < 0.07);
  assert.ok(eclipseShare(35786) * periodS(35786) / 60 < 75); // at most about 70 minutes a day
});

test("sun-synchronous tilt: about 98.2 degrees at 700 km", () => {
  assert.ok(Math.abs(sunSyncDeg(700) - 98.2) < 0.2);
  assert.ok(sunSyncDeg(400) < sunSyncDeg(800)); // higher orbits are tilted more
});

test("the launcher carries less the higher it goes", () => {
  assert.equal(launchLimitKg(500), 1000);
  assert.ok(Math.abs(launchLimitKg(35786) - 250) < 1);
  assert.ok(launchLimitKg(20000) < launchLimitKg(2000));
});

test("the power budget: more panels and battery turn a failing design into a working one", () => {
  const small = { ...DEFAULT_DESIGN, areaM2: 0.3, batteryWh: 30 };
  const a = analyse(small);
  assert.equal(a.powerOk, false);
  assert.equal(a.batteryOk, false);
  const big = analyse({ ...DEFAULT_DESIGN, areaM2: 6, batteryWh: 1500 });
  assert.ok(big.powerOk && big.batteryOk);
});

test("every mission can be met by some design, and not by the default one at once", () => {
  const solutions = {
    leo: { altKm: 600, incDeg: 50, areaM2: 3, batteryWh: 400, camera: true, comms: false, science: false },
    polar: { altKm: 700, incDeg: sunSyncDeg(700), areaM2: 4, batteryWh: 500, camera: true, comms: false, science: true },
    geo: { altKm: 35786, incDeg: 0, areaM2: 3, batteryWh: 400, camera: true, comms: true, science: false },
    nav: { altKm: 20200, incDeg: 55, areaM2: 3, batteryWh: 400, camera: false, comms: true, science: false },
  };
  for (const ch of CHALLENGES) {
    assert.ok(meets(solutions[ch.id], ch), `mission ${ch.id}: ${JSON.stringify(checks(solutions[ch.id], ch).filter((c) => !c.ok))}`);
  }
  assert.equal(meets(DEFAULT_DESIGN, CHALLENGES.find((c) => c.id === "geo")), false);
});

test("a saved design from outside is cleaned to sensible values", () => {
  const d = clean({ altKm: -5, incDeg: 400, areaM2: "x", batteryWh: 1e9, camera: 1 });
  assert.equal(d.altKm, 300);
  assert.equal(d.incDeg, 110);
  assert.equal(d.areaM2, DEFAULT_DESIGN.areaM2);
  assert.equal(d.batteryWh, 8000);
  assert.equal(d.camera, true);
  assert.equal(d.science, false);
});
