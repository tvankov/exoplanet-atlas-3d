// Gives back the memory of a 3D picture that is closed. Taking it out of the scene alone keeps its shapes and pictures on the graphics card,
// and after many discoveries a phone closes the page. Something that is used again elsewhere is simply loaded again.
// Textures that several places use again and again are kept here: freeShared() lets them go when a place is closed, otherwise each of them
// keeps every closed place in memory. The picture itself stays and is sent to the graphics card again by the next place.
const kept = new Set();
export const shared = (thing) => (kept.add(thing), thing);
export const freeShared = () => kept.forEach((thing) => thing.dispose());

export function freeModels(models) {
  const done = new Set();
  const free = (thing) => {
    if (!thing?.dispose || done.has(thing)) return;
    done.add(thing);
    thing.dispose();
  };
  const texture = (value) => (Array.isArray(value) ? value.forEach(texture) : value?.isTexture && free(value));
  for (const model of models) {
    model.traverse((o) => {
      free(o.geometry);
      for (const material of [o.material].flat()) {
        if (!material) continue;
        Object.values(material).forEach(texture);
        for (const uniform of Object.values(material.uniforms ?? {})) texture(uniform?.value);
        free(material);
      }
      if (o.isInstancedMesh) free(o);
    });
  }
}
