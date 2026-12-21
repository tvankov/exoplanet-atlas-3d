// A small 3D stage for the simulations: a canvas with a three.js scene, a camera that can be turned with the mouse or a finger, and a loop that
// stops by itself when the canvas leaves the page (and frees the graphics card's context), so that opening a simulation again and again does not
// pile up scenes. Used by satellitesim.js and roversim.js.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export function stage3d({ height = 300, label = "", fov = 45, clear = 0x05070d } = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "sim3d-canvas";
  canvas.style.height = `${height}px`;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", label);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(clear);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.001, 1e6);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  const frames = new Set();
  let last = performance.now();
  let disposed = false;
  let seen = false;
  let lostAt = 0;
  const size = () => {
    const w = canvas.clientWidth || 320;
    if (canvas.dataset.w !== String(w)) {
      canvas.dataset.w = String(w);
      renderer.setSize(w, height, false);
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
    }
  };
  const loop = (now) => {
    if (disposed) return;
    if (!canvas.isConnected) {
      if (seen && !lostAt) lostAt = now;
      if (seen && now - lostAt > 4000) return api.dispose(); // it has been taken off the page for good
      return void setTimeout(() => requestAnimationFrame(loop), 300);
    }
    seen = true;
    lostAt = 0;
    size();
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    for (const f of frames) f(dt, now / 1000);
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  const api = {
    canvas,
    scene,
    camera,
    controls,
    renderer,
    onFrame: (f) => frames.add(f),
    dispose() {
      if (disposed) return;
      disposed = true;
      frames.clear(); // (the functions in it hold the workshop that opened this picture)
      controls.dispose();
      // everything of the scene goes back to the graphics card's memory: the shapes, the pictures on them, the materials
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        const mm = o.material;
        if (mm) for (const x of Array.isArray(mm) ? mm : [mm]) (x.map?.dispose?.(), x.dispose?.());
      });
      renderer.dispose();
      renderer.forceContextLoss?.();
    },
  };
  return api;
}

// number as text in the language of the page
export const numText = (lang, v, digits = 0) =>
  v.toLocaleString({ de: "de-DE", ja: "ja-JP", bg: "bg-BG", en: "en-US" }[lang] ?? "en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits });

// a slider on a log scale: 0..1000 on the slider is lo..hi
export const toLog = (v, lo, hi) => Math.round((Math.log(v / lo) / Math.log(hi / lo)) * 1000);
export const fromLog = (x, lo, hi) => lo * (hi / lo) ** (x / 1000);

// Changes of a slider come in dozens a second: this runs fn at most once every `ms` milliseconds, with the last change (the first one at once)
export function bundled(fn, ms = 150) {
  let wait = null;
  let again = false;
  const run = () => {
    wait = setTimeout(() => {
      wait = null;
      if (again) {
        again = false;
        fn();
        run();
      }
    }, ms);
  };
  return () => {
    if (wait) return void (again = true);
    fn();
    run();
  };
}
