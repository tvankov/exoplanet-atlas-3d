// A picture that is closed must give back its memory, see web/freemodel.js.
import test from "node:test";
import assert from "node:assert/strict";
import { freeModels } from "../web/freemodel.js";

const thing = (log, name, extra = {}) => ({ ...extra, dispose: () => log.push(name) });

test("geometries, materials and every kind of texture are freed, each once", () => {
  const log = [];
  const map = thing(log, "map", { isTexture: true });
  const uniformMap = thing(log, "uniformMap", { isTexture: true });
  const listed = thing(log, "listed", { isTexture: true });
  const geometry = thing(log, "geometry");
  const plain = thing(log, "plain", { map });
  const shader = thing(log, "shader", { uniforms: { uMap: { value: uniformMap }, uList: { value: [listed, map] }, uTime: { value: 1 } } });
  const nodes = [{ geometry, material: plain }, { geometry, material: [plain, shader] }, thing(log, "instanced", { isInstancedMesh: true })];
  const model = { traverse: (visit) => nodes.forEach(visit) };
  freeModels([model]);
  assert.deepEqual(log.sort(), ["geometry", "instanced", "listed", "map", "plain", "shader", "uniformMap"]);
});
