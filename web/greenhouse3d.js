// The inside of the greenhouse of the Moon base: a long hall with beds under pink grow lights. The plants stand as the base says (nothing planted, growing,
// ripe); the crew waters them and harvests them here. The numbers come from the base (opts.farm: state / water / harvest, see sims.js and basewatch-model.js).
// The scene opens above the live base and closes back to it.
import { memWatch } from "./memlog.js";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { closableMessage } from "./msgclose.js";

const TEXT = {
  en: {
    title: "Greenhouse, inside",
    back: "← Back to the base",
    close: "Close",
    water: "💧 Water the plants",
    harvest: "🧺 Harvest",
    empty: "The beds are dry. Water them to start a crop.",
    growing: (p, d) => `The plants are growing: ${p} %. Ripe in about ${d} day(s) of the base.`,
    ripe: "The crop is ripe. Harvest it!",
    stock: (n) => `Stock of the base: ${n} days`,
    cost: (c) => `Watering costs ${c} days of the stock.`,
    harvested: (y) => `Harvest done: +${y} days of food for the crew.`,
    watered: "Watered. The plants start to grow.",
    low: "Not enough water in the stock.",
    noBase: "The base has not started yet.",
    hint: "Drag to look around. The crop needs about three days of the base.",
  },
  de: {
    title: "Gewächshaus von innen",
    back: "← Zurück zur Basis",
    close: "Schließen",
    water: "💧 Pflanzen gießen",
    harvest: "🧺 Ernten",
    empty: "Die Beete sind trocken. Gieße sie, damit eine Ernte wächst.",
    growing: (p, d) => `Die Pflanzen wachsen: ${p} %. Reif in etwa ${d} Tag(en) der Basis.`,
    ripe: "Die Ernte ist reif. Ernte sie!",
    stock: (n) => `Vorrat der Basis: ${n} Tage`,
    cost: (c) => `Gießen kostet ${c} Tage vom Vorrat.`,
    harvested: (y) => `Geerntet: +${y} Tage Essen für die Crew.`,
    watered: "Gegossen. Die Pflanzen fangen an zu wachsen.",
    low: "Zu wenig Wasser im Vorrat.",
    noBase: "Die Basis hat noch nicht begonnen.",
    hint: "Ziehen, um dich umzusehen. Die Ernte braucht etwa drei Tage der Basis.",
  },
  ja: {
    title: "温室の中",
    back: "← 基地にもどる",
    close: "閉じる",
    water: "💧 水をやる",
    harvest: "🧺 収穫する",
    empty: "畑は乾いています。水をやると育ち始めます。",
    growing: (p, d) => `育っています:${p} %。あと約${d}日で実ります。`,
    ripe: "実りました。収穫しましょう!",
    stock: (n) => `基地の備蓄:${n}日分`,
    cost: (c) => `水やりは備蓄${c}日分。`,
    harvested: (y) => `収穫しました:乗員の食事${y}日分。`,
    watered: "水をやりました。育ち始めます。",
    low: "備蓄の水が足りません。",
    noBase: "基地はまだ始まっていません。",
    hint: "ドラッグして見回せます。収穫まで基地の約3日。",
  },
  bg: {
    title: "Оранжерията отвътре",
    back: "← Обратно към базата",
    close: "Затвори",
    water: "💧 Полей растенията",
    harvest: "🧺 Бране",
    empty: "Лехите са сухи. Полей ги, за да расте реколта.",
    growing: (p, d) => `Растенията растат: ${p} %. Зрели след около ${d} дни.`,
    ripe: "Реколтата е зряла. Откъсни я!",
    stock: (n) => `Запас на базата: ${n} дни`,
    cost: (c) => `Поливането струва ${c} дни от запаса.`,
    harvested: (y) => `Набрано: +${y} дни храна за екипажа.`,
    watered: "Полято. Растенията започват да растат.",
    low: "Няма достатъчно вода в запаса.",
    noBase: "Базата още не е започнала.",
    hint: "Влачи, за да се огледаш. Реколтата иска около три дни.",
  },
};

export function openGreenhouseIsland(lang, opts = {}) {
  const tx = TEXT[lang] ?? TEXT.en;
  const farm = opts.farm;
  const reducedMotion = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const phone = window.matchMedia?.("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;

  const root = document.createElement("div");
  root.className = "island";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", tx.title);
  root.style.opacity = "0";
  root.style.transition = "opacity 0.5s ease-in-out";
  const view = document.createElement("div");
  view.className = "island-view";
  const bar = document.createElement("div");
  bar.className = "island-bar";
  const title = document.createElement("strong");
  title.textContent = tx.title;
  const back = document.createElement("button");
  back.type = "button";
  back.className = "island-skip";
  back.textContent = tx.back;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "island-close";
  close.textContent = "×";
  close.setAttribute("aria-label", tx.close);
  bar.append(title, back, close);
  const message = document.createElement("div");
  message.className = "island-msg";
  closableMessage(message, lang);
  message.hidden = true;
  message.setAttribute("role", "status");
  view.append(bar, message);
  const panel = document.createElement("div");
  panel.className = "island-panel gh-panel";
  root.append(view, panel);
  document.body.append(root);
  requestAnimationFrame(() => requestAnimationFrame(() => (root.style.opacity = "1")));

  // ---- the panel: how the crop is, and what can be done
  const info = document.createElement("div");
  info.className = "gh-info";
  const stateLine = document.createElement("p");
  stateLine.className = "gh-state";
  const meter = document.createElement("div");
  meter.className = "gh-meter";
  const fill = document.createElement("i");
  meter.append(fill);
  const stockLine = document.createElement("p");
  stockLine.className = "gh-stock";
  const buttons = document.createElement("div");
  buttons.className = "gh-buttons";
  const waterBtn = document.createElement("button");
  waterBtn.type = "button";
  waterBtn.className = "mb-act-go";
  waterBtn.textContent = tx.water;
  const harvestBtn = document.createElement("button");
  harvestBtn.type = "button";
  harvestBtn.className = "mb-act-go";
  harvestBtn.textContent = tx.harvest;
  buttons.append(waterBtn, harvestBtn);
  const hint = document.createElement("p");
  hint.className = "hint";
  hint.textContent = tx.hint;
  info.append(stateLine, meter, stockLine, buttons, hint);
  panel.append(info);

  // ---- the scene
  const renderer = new THREE.WebGLRenderer({ antialias: !phone });
  const stopMem = memWatch("greenhouse", renderer);
  renderer.setPixelRatio(Math.min(phone ? 1.5 : 2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = !phone;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x121823);
  scene.fog = new THREE.Fog(0x121823, 26, 56);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 120);
  camera.position.set(-9, 4.2, 7.5);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.2, 0);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 3;
  controls.maxDistance = 17;
  const resize = () => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(view);

  const mat = (o) => new THREE.MeshStandardMaterial(o);
  const M = {
    hull: mat({ color: 0xd8dce4, roughness: 0.55, metalness: 0.3, side: THREE.BackSide }),
    rib: mat({ color: 0x8e96a6, roughness: 0.4, metalness: 0.7 }),
    floor: mat({ color: 0x4a5160, roughness: 0.8, metalness: 0.2 }),
    grate: mat({ color: 0x2a2f3a, roughness: 0.6, metalness: 0.6 }),
    soilDry: mat({ color: 0x7a5a3c, roughness: 1 }),
    soilWet: mat({ color: 0x2f2118, roughness: 1 }),
    box: mat({ color: 0xe9edf4, roughness: 0.5, metalness: 0.2 }),
    stem: mat({ color: 0x3f8a3a, roughness: 0.8 }),
    leaf: mat({ color: 0x5fae52, roughness: 0.75 }),
    fruit: mat({ color: 0xe84a3a, roughness: 0.45, emissive: 0x300800 }),
    lamp: new THREE.MeshBasicMaterial({ color: 0xfff0d8 }),
    tank: mat({ color: 0x9fd0ff, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.7 }),
  };
  scene.add(new THREE.HemisphereLight(0xe6eeff, 0x3a3a44, 0.85));
  const key = new THREE.DirectionalLight(0xffffff, 0.55);
  key.position.set(4, 9, 6);
  scene.add(key);

  const R = 6; // radius of the hall
  const LEN = 24;
  // the hull: a half tube over the floor, ribs along it
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(R, R, LEN, 40, 1, true, -Math.PI / 2 - Math.PI * 0.62, Math.PI * 1.24), M.hull);
  tube.rotation.z = Math.PI / 2;
  tube.position.y = 0;
  scene.add(tube);
  for (let i = -5; i <= 5; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(R - 0.05, 0.1, 8, 40, Math.PI * 1.24), M.rib);
    rib.rotation.y = Math.PI / 2;
    rib.rotation.z = -Math.PI * 0.12;
    rib.position.x = i * 2.2;
    scene.add(rib);
  }
  const floor = new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.2, R * 1.9), M.floor);
  floor.position.y = -0.1;
  floor.receiveShadow = true;
  scene.add(floor);
  const aisle = new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.04, 1.4), M.grate);
  aisle.position.y = 0.02;
  scene.add(aisle);

  // beds in two rows with a lane between; each has soil, plants and a grow lamp above
  const beds = [];
  const plantsAll = [];
  const rnd = (() => {
    let s = 7;
    return () => ((s = (s * 16807) % 2147483647) / 2147483647);
  })();
  for (const row of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      g.position.set(-8.4 + i * 5.6, 0, row * 2.7);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.7, 1.9), M.box);
      frame.position.y = 0.35;
      frame.castShadow = frame.receiveShadow = true;
      const soil = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.1, 1.6), M.soilDry);
      soil.position.y = 0.72;
      g.add(frame, soil);
      const plants = [];
      for (let k = 0; k < 8; k++) {
        const p = new THREE.Group();
        // a tidy rosette: a short stem and two rings of leaves, evenly spaced (every plant the same, only a little turned)
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.5, 8), M.stem);
        stem.position.y = 0.25;
        p.add(stem);
        const turn = rnd() * 0.6;
        for (let ring = 0; ring < 2; ring++) {
          for (let j = 0; j < 6; j++) {
            const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), M.leaf);
            leaf.scale.set(1.2, 0.3, 0.7);
            const a = (j / 6) * Math.PI * 2 + turn + ring * 0.5;
            const r = ring ? 0.12 : 0.24;
            leaf.position.set(Math.cos(a) * r, 0.2 + ring * 0.17, Math.sin(a) * r);
            leaf.rotation.y = -a;
            leaf.rotation.z = ring ? 0.1 : 0.25;
            p.add(leaf);
          }
        }
        const fruits = new THREE.Group();
        for (let j = 0; j < 3; j++) {
          const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), M.fruit);
          const a = (j / 3) * 6.28 + 0.5;
          f.position.set(Math.cos(a) * 0.17, 0.42 + (j % 2) * 0.06, Math.sin(a) * 0.17);
          fruits.add(f);
        }
        p.add(fruits);
        p.userData.fruits = fruits;
        p.position.set(-1.65 + (k % 4) * 1.1, 0.74, k < 4 ? -0.38 : 0.38);
        p.userData.phase = rnd() * 6.28;
        g.add(p);
        plants.push(p);
        plantsAll.push(p);
      }
      // the lamp: a bar of pink light on two posts
      const bar2 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.25), M.lamp);
      bar2.position.y = 3.2;
      g.add(bar2);
      for (const sx of [-2.0, 2.0]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 6), M.rib);
        post.position.set(sx, 1.95, row * -0.85);
        g.add(post);
      }
      scene.add(g);
      beds.push({ g, soil, plants });
    }
  }
  for (const row of [-1, 1]) {
    const pl = new THREE.PointLight(0xffe6c4, phone ? 14 : 20, 16, 1.6);
    pl.position.set(0, 3.4, row * 2.7);
    scene.add(pl);
  }
  // a water tank at the end of the hall and a crate for the harvest
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 3, 24), M.tank);
  tank.position.set(10.5, 1.5, 0);
  scene.add(tank);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 1), M.box);
  crate.position.set(-10.4, 0.25, 0);
  scene.add(crate);
  const crateFruit = new THREE.Group();
  crateFruit.position.set(-10.4, 0.55, 0);
  scene.add(crateFruit);

  // droplets while watering
  const DROPS = 260;
  const dropGeo = new THREE.BufferGeometry();
  const dropPos = new Float32Array(DROPS * 3).fill(-100);
  dropGeo.setAttribute("position", new THREE.BufferAttribute(dropPos, 3));
  const drops = new THREE.Points(dropGeo, new THREE.PointsMaterial({ color: 0x9fd8ff, size: 0.12, transparent: true, opacity: 0.9, depthWrite: false }));
  drops.frustumCulled = false;
  scene.add(drops);
  const dropVel = new Float32Array(DROPS);
  let rain = 0; // seconds of watering left
  const startRain = () => {
    rain = reducedMotion ? 0.1 : 2.2;
  };

  // ---- the state of the crop drives the picture
  let st = { has: false, watered: false, growth: 0, stock: 0 };
  let shown = 0; // the growth that is drawn (it comes smoothly)
  let ripeShown = 0;
  const sync = () => {
    st = farm?.state() ?? st;
    const days = Math.max(1, Math.ceil((1 - st.growth) * (farm?.growDays ?? 3)));
    const ripe = st.watered && st.growth >= 1;
    if (!st.has) stateLine.textContent = tx.noBase;
    else if (ripe) stateLine.textContent = tx.ripe;
    else if (st.watered) stateLine.textContent = tx.growing(Math.round(st.growth * 100), days);
    else stateLine.textContent = tx.empty;
    stockLine.textContent = `${tx.stock(Math.round(st.stock))} · ${tx.cost((farm?.costDays ?? 0).toLocaleString(lang))}`;
    fill.style.width = `${Math.round((st.watered ? st.growth : 0) * 100)}%`;
    meter.classList.toggle("ripe", ripe);
    waterBtn.hidden = st.watered;
    harvestBtn.hidden = !ripe;
    waterBtn.disabled = !st.has || st.stock < (farm?.costDays ?? 0);
    for (const b of beds) b.soil.material = st.watered ? M.soilWet : M.soilDry;
  };
  const say = (txt) => {
    message.textContent = txt;
    message.hidden = false;
    clearTimeout(say.t);
    say.t = setTimeout(() => (message.hidden = true), 4200);
  };
  waterBtn.addEventListener("click", () => {
    if (waterBtn.disabled) return say(tx.low);
    farm.water();
    startRain();
    sync();
    say(tx.watered);
  });
  harvestBtn.addEventListener("click", () => {
    farm.harvest();
    // the fruits go into the crate
    for (let i = 0; i < 14; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), M.fruit);
      f.position.set((Math.random() - 0.5) * 1, 0.05 + Math.random() * 0.12, (Math.random() - 0.5) * 0.6);
      crateFruit.add(f);
    }
    sync();
    say(tx.harvested(farm.yieldDays));
  });
  const onDay = () => sync();
  window.addEventListener("basewatch", onDay);
  const poll = setInterval(sync, 2000);
  sync();
  shown = st.watered ? st.growth : 0;

  // ---- the loop
  let running = true;
  let last = performance.now();
  const clock = { t: 0 };
  const frame = (now) => {
    if (!running) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock.t += dt;
    const want = st.watered ? st.growth : 0;
    shown += (want - shown) * Math.min(1, dt * 2.5);
    ripeShown += ((st.watered && st.growth >= 1 ? 1 : 0) - ripeShown) * Math.min(1, dt * 3);
    for (const p of plantsAll) {
      const s = shown < 0.01 ? 0.001 : 0.12 + 0.88 * shown;
      p.scale.setScalar(s);
      p.rotation.z = Math.sin(clock.t * 0.5 + p.userData.phase) * 0.012 * s;
      p.userData.fruits.scale.setScalar(ripeShown);
      p.userData.fruits.visible = ripeShown > 0.02;
    }
    if (rain > 0) {
      rain -= dt;
      for (let i = 0; i < DROPS; i++) {
        if (dropPos[i * 3 + 1] < 0) {
          if (rain > 0.1 && Math.random() < 0.35) {
            const b = beds[(Math.random() * beds.length) | 0];
            dropPos[i * 3] = b.g.position.x + (Math.random() - 0.5) * 4;
            dropPos[i * 3 + 1] = 3 + Math.random();
            dropPos[i * 3 + 2] = b.g.position.z + (Math.random() - 0.5) * 1.5;
            dropVel[i] = 0;
          }
        } else {
          dropVel[i] += dt * 9;
          dropPos[i * 3 + 1] -= dropVel[i] * dt;
          if (dropPos[i * 3 + 1] < 0.75) dropPos[i * 3 + 1] = -100;
        }
      }
      dropGeo.attributes.position.needsUpdate = true;
    }
    controls.update();
    renderer.render(scene, camera);
  };
  requestAnimationFrame(frame);

  const shut = () => {
    if (!running) return;
    running = false;
    clearInterval(poll);
    window.removeEventListener("basewatch", onDay);
    window.removeEventListener("keydown", onKey, true);
    ro.disconnect();
    controls.dispose();
    stopMem();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.width = renderer.domElement.height = 1; // (the drawing buffer of the picture goes at once: a phone keeps it until it cleans up)
    scene.traverse((o) => {
      o.geometry?.dispose?.();
    });
    for (const m of Object.values(M)) m.dispose();
    root.remove();
    opts.onClose?.();
  };
  close.addEventListener("click", shut);
  back.addEventListener("click", shut);
  const onKey = (ev) => {
    if (ev.key !== "Escape") return;
    ev.stopImmediatePropagation(); // only this scene closes, the base below stays
    shut();
  };
  window.addEventListener("keydown", onKey, true);
  return { close: shut };
}
