// A test scene for finding out whether the crash on phones comes from the Moon base scene itself or from the way to it: nothing in it but one blue
// square. It stands in for the Moon base after the flight of a mission when the address has ?mond2 (see sims.js). If the page lives through this
// one, the weight of the real scene is the problem; if it does not, the weight lies before it (the rocket scene, the map).
import { memWatch } from "./memlog.js";
import * as THREE from "three";

export function openMoonbase2Island(lang, store, onClose = null, opts = {}) {
  const root = document.createElement("div");
  root.className = "island";
  root.setAttribute("role", "dialog");
  const view = document.createElement("div");
  view.className = "island-view";
  const bar = document.createElement("div");
  bar.className = "island-bar";
  const title = document.createElement("strong");
  title.textContent = "Mond 2 (Test)";
  const close = document.createElement("button");
  close.className = "island-close";
  close.type = "button";
  close.textContent = "×";
  bar.append(title, close);
  view.append(bar);
  root.append(view);
  document.body.append(root);

  const renderer = new THREE.WebGLRenderer({ antialias: false });
  const stopMem = memWatch("moonbase2", renderer);
  renderer.setPixelRatio(1);
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0, 4);
  const square = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ color: 0x2a6df4 }));
  scene.add(square);
  const resize = () => {
    const w = view.clientWidth || window.innerWidth;
    const h = view.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(view);
  resize();

  let running = true;
  let seen = false;
  const frame = () => {
    if (!running) return;
    requestAnimationFrame(frame);
    square.rotation.z += 0.01;
    renderer.render(scene, camera);
    if (!seen) {
      seen = true;
      window.dispatchEvent(new CustomEvent("moonbase-ready")); // (the film of a mission start waits for this)
    }
  };
  // from the map, the layer melts in at the height where the dive hands over (the same as the real scenes)
  if (opts.go) {
    root.style.opacity = "0";
    root.style.transition = "opacity 1.1s ease-in-out";
    opts.onReady?.();
    opts.go.then(() => (root.style.opacity = "1"));
  }
  frame();
  const shut = () => {
    running = false;
    ro.disconnect();
    stopMem();
    renderer.dispose();
    renderer.forceContextLoss();
    square.geometry.dispose();
    square.material.dispose();
    root.remove();
    document.removeEventListener("keydown", onKey);
    onClose?.();
  };
  const onKey = (ev) => ev.key === "Escape" && shut();
  document.addEventListener("keydown", onKey);
  close.addEventListener("click", shut);
  return { close: shut };
}
