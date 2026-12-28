import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

// the worlds import "three" the way the page does; point node at the copy the page uses
const vendor = new URL("../web/vendor/three/three.module.js", import.meta.url).href;
register(`data:text/javascript,export async function resolve(s, c, next) { if (s.startsWith("three/addons/")) return { url: new URL("./addons/" + s.slice(13), ${JSON.stringify(vendor)}).href, shortCircuit: true, format: "module" }; return s === "three" ? { url: ${JSON.stringify(vendor)}, shortCircuit: true, format: "module" } : next(s, c); }`);
const { PLACES, loadPlace } = await import("../web/worlds/index.js");
const all = await Promise.all(PLACES.map(([, id]) => loadPlace(id)));

test("sixty-one places, each with German and English words that fit its marks or its story", () => {
  assert.equal(PLACES.length, 61);
  for (const [i, w] of all.entries()) {
    assert.equal(w.id, PLACES[i][1]);
    for (const lang of ["de", "en"]) {
      const t = w.text[lang];
      assert.ok(t.title, w.id);
      if (w.watch) assert.ok(t.story.every(([at, title, text]) => at < w.period && title && text), w.id);
      else assert.equal(t.spots.length, w.spots.length, w.id);
    }
  }
});

test("gravity is the real one of each body", () => {
  const real = { apollo11: 1.62, shackleton: 1.62, farside: 1.62, bennu: 0.00006, venera: 8.87, mercury: 3.7, jezero: 3.72, olympus: 3.72, valles: 3.72, marsevening: 3.72, phobos: 0.0057, vesta: 0.25, occator: 0.28, ahuna: 0.28, miranda: 0.079, triton: 0.779, iapetus: 0.223, mimas: 0.064, arrokoth: 0.001, rosetta: 0.0002, lavatube: 1.62, co2jets: 3.72, aurora: 9.81, iofire: 1.796, daphnis: 0.00036, enceladusjets: 0.113, europaglow: 1.314, dustdevil: 3.72 };
  for (const w of all) if (!w.watch) assert.ok(Math.abs(w.gravity - real[w.id]) / real[w.id] < 0.03, w.id);
});

test("every ground is finite, flat enough where one lands, and nobody walks over the cliffs", () => {
  for (const w of all.filter((p) => p.height)) {
    for (let x = -300; x <= 300; x += 25) for (let z = -300; z <= 300; z += 25) assert.ok(Number.isFinite(w.height(x, z)), w.id);
    if (!w.watch) assert.ok(Math.abs(w.height(0, 4)) < 1.5, `${w.id} ${w.height(0, 4)}`);
  }
  for (const id of ["olympus", "valles"]) {
    const w = all.find((p) => p.id === id);
    assert.ok(w.edge >= -12 && w.height(0, w.edge) > -8 && w.height(0, -70) < -40, id);
  }
});

// Todor's rule: a stone never hovers. Every stone has to reach well into the ground that is actually drawn (the triangles, not the formula)
test("every loose stone is bedded in the drawn ground", async () => {
  const THREE = await import(vendor);
  const { ground, stones } = await import("../web/worlds/kit.js");
  const m = new THREE.Matrix4(), v = new THREE.Vector3();
  for (const w of all.filter((p) => p.height && !p.watch)) {
    for (const phone of [true, false]) {
      ground(w.height, {}, null, phone, w.id === "valles" ? 900 : 420);
      const surface = w.height.surface;
      const layers = [{ count: 1800, near: 1.3, far: 30, small: 0.02, big: 0.2, seed: 4 }, { count: 300, near: 6, far: 90, small: 0.12, big: 2, seed: 9 }, { count: 600, near: 40, far: 210, spread: 0.9, small: 0.35, big: 2.8, seed: 15 }];
      for (const o of layers) {
        for (const mesh of stones(w.height, { ...o, color: 0x888888, sharp: true, jagged: w.id === "bennu" }).children) {
          const at = mesh.geometry.attributes.position;
          for (let i = 0; i < mesh.count; i++) {
            mesh.getMatrixAt(i, m);
            let under = 0;
            for (let k = 0; k < at.count; k++) {
              v.fromBufferAttribute(at, k).applyMatrix4(m);
              if (v.y < surface(v.x, v.z)) under++;
            }
            assert.ok(under / at.count > 0.15, `${w.id} phone=${phone} seed ${o.seed} stone ${i}: only ${((100 * under) / at.count).toFixed(0)} % below ground`);
          }
        }
      }
    }
  }
});

