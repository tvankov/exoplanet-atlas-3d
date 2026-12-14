// A press on a thing in a 3D view (a short tap, not a drag): picked(thing) with the whole part that was hit, or null for empty space.
// objects() gives the parts that can be pressed; whole(object) says where a part ends on the way up from the mesh that was hit.
import * as THREE from "three";

export function onPress({ dom, camera, controls, objects, whole, picked }) {
  const ray = new THREE.Raycaster();
  let held = null; // where the pointer went down
  const shown = (o) => !o || (o.visible && shown(o.parent));
  dom.addEventListener("pointerdown", (ev) => (held = ev.isPrimary ? { x: ev.clientX, y: ev.clientY, at: ev.timeStamp } : null));
  dom.addEventListener("pointerup", (ev) => {
    const press = held;
    held = null;
    if (!press || !controls.enabled || ev.button > 0 || ev.timeStamp - press.at > 600 || Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 8) return;
    const box = dom.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((ev.clientX - box.left) / box.width) * 2 - 1, 1 - ((ev.clientY - box.top) / box.height) * 2), camera);
    const hit = ray.intersectObjects(objects(), true).find((h) => shown(h.object));
    let o = hit?.object ?? null;
    while (o?.parent && !whole(o)) o = o.parent;
    picked(o);
  });
}
