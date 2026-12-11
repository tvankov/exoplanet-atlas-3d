// Rocket Engineer in 3D: from space down to an island in the ocean, where the rocket of the workshop (rocketsim.js) stands on its pad and is
// launched. The island is made up (a play model); the numbers are those of the workshop, with the engine values from NASA. The Earth seen from
// space is NASA's Blue Marble (textures/earth_day.jpg and earth_clouds.jpg, see the README). Sizes and heights in the picture are not to scale:
// a real rocket would leave the picture in seconds, so the flight is shortened and its height only stands for the speed reached.
// Loaded only when it is opened (sims.js). The panel of the workshop is the same as in My Universe, only without its flat picture.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { rocketWidget, ENGINES, ORBIT_MS } from "./rocketsim.js";
import { islandWorld, buildTower, fillBuildings, changedParts, shownHeight, stageSize, ENGINE_SIZE, PAD_H } from "./islandworld.js";

const TEXT = {
  en: {
    title: "Rocket Engineer on the island",
    close: "Close",
    model: "Play model: the island is made up, and sizes and heights in the picture are not to scale. The numbers use real NASA values. The Earth from space: NASA Blue Marble.",
    skip: "Skip",
    buildings: { assembly: "Assembly hall", engines: "Engine works", tanks: "Tank factory", payload: "Payload hall", control: "Launch control" },
    drag: "Drag to turn, pinch or scroll to zoom.",
  },
  de: {
    title: "Raketen-Werkstatt auf der Insel",
    close: "Schließen",
    model: "Spielmodell: Die Insel ist erfunden, Größen und Höhen im Bild sind nicht maßstäblich. Die Zahlen rechnen mit echten NASA-Werten. Die Erde aus dem All: NASA Blue Marble.",
    skip: "Überspringen",
    buildings: { assembly: "Montagehalle", engines: "Triebwerkswerk", tanks: "Tankfabrik", payload: "Nutzlasthalle", control: "Startkontrolle" },
    drag: "Ziehen zum Drehen, zwei Finger oder Mausrad zum Zoomen.",
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en;

// the rocket from the design: stages from the bottom, each with its engines, the payload in a fairing on top
function rocketModel(design) {
  const group = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: "#f2f2ee", roughness: 0.5, metalness: 0.1 });
  const band = new THREE.MeshStandardMaterial({ color: "#1d1d22", roughness: 0.6 });
  const bell = new THREE.MeshStandardMaterial({ color: "#555", roughness: 0.4, metalness: 0.7 });
  const stages = [];
  let y = 0;
  let lastR = 2;
  for (const st of design.stages) {
    const { height, radius } = stageSize(st);
    const s = new THREE.Group();
    const bellH = Math.max(1.2, radius * 0.45);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 32), white);
    body.position.y = bellH + height / 2;
    s.add(body);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.01, radius * 1.01, height * 0.08, 32), band);
    stripe.position.y = bellH + height * 0.85;
    s.add(stripe);
    // the engines in a ring (one in the middle when there are five or more, as on the Saturn V)
    const n = st.count;
    const e = ENGINE_SIZE[st.engine] * 1.6;
    const centre = n >= 5 ? 1 : 0;
    for (let k = 0; k < n; k++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(e, bellH, 16, 1, true), bell);
      const ring = n - centre;
      const a = (k / ring) * Math.PI * 2;
      const rr = k < ring && n > 1 ? radius * 0.62 : 0;
      cone.position.set(Math.cos(a) * rr, bellH / 2, Math.sin(a) * rr);
      s.add(cone);
    }
    // the flame, hidden until it burns
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 0.9, radius * 5, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: ENGINES[st.engine].colour, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    flame.rotation.x = Math.PI;
    flame.position.y = -radius * 2.5 + 0.2;
    flame.visible = false;
    s.add(flame);
    s.position.y = y;
    s.userData = { flame, height: height + bellH, radius };
    group.add(s);
    stages.push(s);
    y += height + bellH;
    lastR = radius;
  }
  // the fairing with the payload
  const fh = 3 + Math.cbrt(design.payloadT) * 2.2;
  const fr = Math.min(lastR, 1 + Math.cbrt(design.payloadT) * 0.9);
  const fairing = new THREE.Mesh(new THREE.ConeGeometry(fr, fh, 32), white);
  fairing.position.y = y + fh / 2;
  group.add(fairing);
  group.userData = { stages, height: y + fh, fairing };
  return group;
}

// smoke: a fixed pool of puffs, reused
function smokePool(scene) {
  const puffs = [];
  const geo = new THREE.SphereGeometry(1, 10, 8);
  for (let i = 0; i < 160; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: "#e9e7e2", transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false;
    scene.add(m);
    puffs.push({ m, age: 99, v: new THREE.Vector3() });
  }
  let next = 0;
  return {
    emit(pos, size, spread) {
      const p = puffs[next];
      next = (next + 1) % puffs.length;
      p.age = 0;
      p.size = size;
      p.m.position.copy(pos);
      p.v.set((Math.random() - 0.5) * spread, Math.random() * 2, (Math.random() - 0.5) * spread);
      p.m.visible = true;
    },
    step(dt) {
      for (const p of puffs) {
        if (p.age > 6) {
          p.m.visible = false;
          continue;
        }
        p.age += dt;
        p.m.position.addScaledVector(p.v, dt);
        p.m.scale.setScalar(p.size * (1 + p.age * 1.5));
        p.m.material.opacity = Math.max(0, 0.55 * (1 - p.age / 6));
      }
    },
    clear() {
      for (const p of puffs) p.age = 99;
    },
  };
}

// ---------------------------------------------------------------- open the island
export function openIsland(lang, store, onClose = null) {
  const tx = textOf(lang);
  const root = document.createElement("div");
  root.className = "island";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", tx.title);
  const view = document.createElement("div");
  view.className = "island-view";
  const fade = document.createElement("div");
  fade.className = "island-fade";
  const bar = document.createElement("div");
  bar.className = "island-bar";
  const title = document.createElement("strong");
  title.textContent = tx.title;
  const skip = document.createElement("button");
  skip.type = "button";
  skip.className = "island-skip";
  skip.textContent = tx.skip;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "island-close";
  close.textContent = "×";
  close.setAttribute("aria-label", tx.close);
  bar.append(title, skip, close);
  const panel = document.createElement("div");
  panel.className = "island-panel";
  const note = document.createElement("p");
  note.className = "hint";
  note.textContent = `${tx.drag} ${tx.model}`;
  view.append(fade, bar);
  root.append(view, panel);
  document.body.append(root);

  // the renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // soft, film-like light
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 60000);
  const resize = () => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(view);

  // space: the Earth, with its clouds
  const space = new THREE.Group();
  const load = (url) => {
    const t = new THREE.TextureLoader().load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1000, 64, 48), new THREE.MeshLambertMaterial({ map: load("textures/earth_day.jpg") }));
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(1006, 64, 48), new THREE.MeshLambertMaterial({ alphaMap: new THREE.TextureLoader().load("textures/earth_clouds.jpg"), color: "#ffffff", transparent: true, depthWrite: false }));
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(1040, 64, 48),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), 3.0); gl_FragColor = vec4(0.35,0.6,1.0,1.0) * f * 1.4; }`,
    })
  );
  space.add(earth, clouds, glow);
  earth.rotation.y = clouds.rotation.y = -Math.PI * 0.05; // an ocean faces the camera on its way down
  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  for (let i = 0; i < 2500; i++) {
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(30000);
    starPos.push(v.x, v.y, v.z);
  }
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: "#ffffff", size: 1.5, sizeAttenuation: false }));
  space.add(stars);

  // the island world
  const isle = islandWorld(tx);
  const { world, town } = isle;
  const { tower, steel } = isle.pad;
  // the Earth from space has a light of its own
  const spaceSun = new THREE.DirectionalLight("#ffffff", 2.4);
  spaceSun.position.set(2000, 1500, 3000);
  space.add(spaceSun, new THREE.AmbientLight("#ffffff", 0.25));
  const smoke = smokePool(world);

  let rocket = null;
  const placeRocket = (design) => {
    if (rocket) world.remove(rocket);
    rocket = rocketModel(design);
    rocket.position.y = PAD_H + 3;
    rocket.traverse((m) => m.isMesh && m.material.type !== "MeshBasicMaterial" && (m.castShadow = m.receiveShadow = true));
    world.add(rocket);
    buildTower(tower, steel, rocket.userData.height * 0.85);
  };

  // the flight
  let flight = null; // { t, analysis, lifts, dropped: [], fallers: [] }
  const reset = () => {
    flight = null;
    smoke.clear();
    isle.setDark(0);
    if (lastDesign) placeRocket(lastDesign);
    controls.target.set(0, 25, 0);
  };
  let lastDesign = null;

  // the camera: first the way down from space, then turning around the pad
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 30;
  controls.maxDistance = 1800;
  controls.target.set(0, 25, 0);
  controls.enabled = false;
  const intro = { t: 0, done: false };
  const finishIntro = () => {
    intro.done = true;
    scene.remove(space);
    scene.add(world);
    scene.background = null;
    camera.position.set(120, 80, 150);
    controls.target.set(0, 25, 0);
    controls.enabled = true;
    fade.style.opacity = "0";
    skip.hidden = true;
  };
  scene.add(space);
  scene.background = new THREE.Color("#000");
  skip.addEventListener("click", finishIntro);
  // someone who asked the system for less motion skips the way down
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) finishIntro();

  const camFrom = new THREE.Vector3(0, 300, 4200);
  const onEarth = new THREE.Vector3(0, 0.25, 1).normalize().multiplyScalar(1000);
  const clock = new THREE.Clock();
  let running = true;
  const frame = () => {
    if (!running) return;
    const dt = Math.min(0.05, clock.getDelta());
    const now = clock.elapsedTime;
    if (!intro.done) {
      intro.t += dt;
      const k = Math.min(1, intro.t / 5);
      const e = k * k * (3 - 2 * k);
      // towards the point on the Earth, ever closer
      camera.position.lerpVectors(camFrom, onEarth.clone().multiplyScalar(1.02), e);
      camera.lookAt(onEarth);
      clouds.rotation.y += dt * 0.01;
      fade.style.opacity = String(Math.max(0, (intro.t - 4.2) / 0.8));
      if (intro.t >= 5) {
        finishIntro();
        // and down from high above to the island
        intro.down = 0;
      }
    } else if (intro.down !== undefined && intro.down < 1) {
      intro.down = Math.min(1, intro.down + dt / 3.5);
      const e = 1 - (1 - intro.down) ** 3;
      camera.position.set(120 + (1 - e) * 200, 80 + (1 - e) * 2400, 150 + (1 - e) * 300);
      controls.target.set(0, 25, 0);
      fade.style.opacity = String(Math.max(0, 1 - intro.down * 3));
      controls.enabled = intro.down >= 1;
    }
    isle.update(now, camera);
    for (const b of Object.values(town.byId)) {
      b.glow = Math.max(0, b.glow - dt / 2.5);
      const s = 1 + b.glow * 0.35 * (0.6 + 0.4 * Math.sin(now * 10));
      b.label.scale.set(0.2 * s, 0.044 * s, 1);
      b.label.material.color.setRGB(1 - b.glow * 0.5, 1, 1 - b.glow * 0.3);
    }

    if (flight && rocket) {
      flight.t += dt;
      const a = flight.analysis;
      const stagesData = rocket.userData.stages;
      if (!flight.lifts) {
        // the engines burn, the rocket shakes on the pad
        rocket.position.x = (Math.random() - 0.5) * 0.4;
        stagesData[0].userData.flame.visible = flight.t < 5;
        stagesData[0].userData.flame.scale.setScalar(0.7 + Math.random() * 0.3);
        if (flight.t < 5 && Math.random() < 0.8) smoke.emit(new THREE.Vector3((Math.random() - 0.5) * 20, PAD_H + 2, (Math.random() - 0.5) * 20), 3, 14);
      } else {
        const FLY = 14; // seconds of the shortened flight
        const share = Math.min(1, flight.t / FLY);
        // the stage that burns: by the share of the speed each one adds
        let acc = 0;
        let burning = stagesData.length - 1;
        for (let i = 0; i < a.stages.length; i++) {
          acc += Math.max(0, a.stages[i].dv);
          if (share <= acc / Math.max(1, a.dv)) {
            burning = i;
            break;
          }
        }
        const y = PAD_H + 3 + shownHeight(share, a.dv);
        rocket.position.y = y;
        // stages below the burning one are dropped and fall away
        for (let i = 0; i < burning; i++) {
          const s = stagesData[i];
          if (s.parent === rocket) {
            const wp = new THREE.Vector3();
            s.getWorldPosition(wp);
            rocket.remove(s);
            s.position.copy(wp);
            s.userData.flame.visible = false;
            world.add(s);
            flight.fallers.push({ s, v: new THREE.Vector3(3 + i * 2, 15, 2), spin: (Math.random() - 0.5) * 0.6 });
          }
        }
        stagesData.forEach((s, i) => {
          s.userData.flame.visible = i === burning && share < 1;
          if (i === burning) s.userData.flame.scale.set(1, 0.8 + Math.random() * 0.4, 1);
        });
        if (share < 1 && rocket.position.y < 900) {
          const base = new THREE.Vector3();
          stagesData[burning].getWorldPosition(base);
          smoke.emit(base.add(new THREE.Vector3(0, -6, 0)), stagesData[burning].userData.radius * 1.2, flight.t < 2 ? 18 : 3);
        }
        for (const f of flight.fallers) {
          f.v.y -= 9.8 * dt * 3;
          f.s.position.addScaledVector(f.v, dt);
          f.s.rotation.z += f.spin * dt;
          if (f.s.position.y < -50) f.s.visible = false;
        }
        // the sky darkens with the speed reached (a picture, not a height)
        isle.setDark(Math.min(1, share * share * Math.min(1, a.dv / ORBIT_MS)));
        // the camera follows the rocket
        const target = new THREE.Vector3(0, y + rocket.userData.height * 0.5, 0);
        const shift = target.clone().sub(controls.target);
        controls.target.add(shift);
        camera.position.add(shift);
      }
    }
    smoke.step(dt);
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  };

  // the panel: the workshop, without its flat picture
  const hooks = {
    flat: false,
    change(design) {
      // the building of the part that changed lights up
      for (const id of changedParts(lastDesign, design)) town.byId[id].glow = 1;
      fillBuildings(town.byId, design, town.metal);
      lastDesign = structuredClone(design);
      if (!flight) placeRocket(lastDesign);
    },
    launch(analysis) {
      if (!intro.done) finishIntro();
      if (lastDesign) placeRocket(lastDesign);
      flight = { t: 0, analysis, lifts: analysis.lifts, fallers: [] };
    },
    reset,
  };
  panel.append(rocketWidget(lang, store, hooks), note);

  const shut = () => {
    running = false;
    ro.disconnect();
    controls.dispose();
    renderer.dispose();
    for (const g of [space, world]) g.traverse((o) => {
      o.geometry?.dispose?.();
      const m = o.material;
      if (m) for (const x of Array.isArray(m) ? m : [m]) (x.map?.dispose?.(), x.alphaMap?.dispose?.(), x.dispose?.());
    });
    root.remove();
    document.removeEventListener("keydown", onKey);
    onClose?.();
  };
  const onKey = (e) => {
    if (e.key === "Escape") shut();
  };
  document.addEventListener("keydown", onKey);
  close.addEventListener("click", shut);
  resize();
  requestAnimationFrame(frame);
  close.focus();
  return { close: shut };
}
