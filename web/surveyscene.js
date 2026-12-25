// Mission "choose the landing site": an orbiter flies over the south pole of the Moon and maps it; then three places are found and the player picks
// where the base will stand. (The places are real: Shackleton crater rim and Malapert massif at the south pole, Mare Tranquillitatis where Apollo 11
// landed. The descriptions are short facts; the choice is saved and shown in the base.)
import { memWatch } from "./memlog.js";
import * as THREE from "three";

const SITES = {
  shackleton: { lat: -89.5, lon: 0 },
  malapert: { lat: -85.9, lon: 0.1 },
  mare: { lat: 8.5, lon: 31.4 },
};
// Mars (world "mars"): three real places in the north. The latitudes are real (Jezero 18.4° N, Utopia Planitia about 45° N, Arcadia Planitia about
// 40° N); the longitudes are spread over the side that faces the camera, so that all three can be seen (the globe is a picture, not a map)
const MARS_SITES = {
  jezero: { lat: 18.4, lon: -60 },
  utopia: { lat: 45, lon: -95 },
  arcadia: { lat: 40, lon: -130 },
};
const MARS_TEXT = {
  en: {
    kicker: "MARS · MISSION 3",
    title: "Choose the landing site",
    cap: ["The orbiter swings into its orbit round Mars", "Its camera photographs the ground, details the size of a table", "Checking landing sites …", "Three places are possible. Where should the Mars base stand?"],
    go: "Build the Mars base here",
    sites: {
      jezero: { name: "Jezero crater", facts: "A crater 45 km wide with an old river delta. Perseverance has searched for traces of life here since 2021. There is no ice near the ground.", tags: ["🔬 old river delta", "🏜 no ice near the ground"] },
      utopia: { name: "Utopia Planitia", facts: "A huge plain. Viking 2 landed here in 1976 and Zhurong in 2021. Radar found a thick layer of ice under the ground.", tags: ["❄ ice in the ground", "🛬 flat"] },
      arcadia: { name: "Arcadia Planitia", facts: "A flat plain in the north. The ice often lies less than a metre deep: a favourite for the first bases.", tags: ["❄ ice just under the ground", "🛬 flat"] },
    },
  },
  de: {
    kicker: "MARS · MISSION 3",
    title: "Landeplatz wählen",
    cap: ["Der Orbiter schwenkt in eine Bahn um den Mars ein", "Seine Kamera fotografiert den Boden, Dinge so groß wie ein Tisch", "Landeplätze werden geprüft …", "Drei Orte kommen in Frage. Wo soll die Marsbasis stehen?"],
    go: "Marsbasis hier bauen",
    sites: {
      jezero: { name: "Jezero-Krater", facts: "Ein Krater, 45 km breit, mit einem alten Flussdelta. Hier sucht Perseverance seit 2021 nach Spuren von Leben. Eis liegt hier nicht nah am Boden.", tags: ["🔬 altes Flussdelta", "🏜 kein Eis nah am Boden"] },
      utopia: { name: "Utopia Planitia", facts: "Eine riesige Ebene. Viking 2 landete hier 1976, Zhurong 2021. Radar fand eine dicke Schicht Eis unter dem Boden.", tags: ["❄ Eis im Boden", "🛬 flach"] },
      arcadia: { name: "Arcadia Planitia", facts: "Eine flache Ebene im Norden. Das Eis liegt oft weniger als einen Meter tief: ein Favorit für die ersten Basen.", tags: ["❄ Eis knapp unter dem Boden", "🛬 flach"] },
    },
  },
  ja: {
    kicker: "火星 · ミッション3",
    title: "着陸地点をえらぶ",
    cap: ["周回機が火星の軌道に入ります", "カメラが地面を撮影します。机ほどの大きさまで見えます", "着陸地点を調べています …", "候補は3か所。火星基地はどこに建てますか？"],
    go: "ここに火星基地を建てる",
    sites: {
      jezero: { name: "ジェゼロ・クレーター", facts: "幅45kmのクレーターで、古い川の三角州があります。2021年からパーサヴィアランスが生命の痕跡を探しています。地面の近くに氷はありません。", tags: ["🔬 古い三角州", "🏜 浅い氷なし"] },
      utopia: { name: "ユートピア平原", facts: "広大な平原。1976年にバイキング2号、2021年に祝融号が着陸しました。レーダーが地下に厚い氷の層を見つけました。", tags: ["❄ 地下に氷", "🛬 平ら"] },
      arcadia: { name: "アルカディア平原", facts: "北の平らな平原。氷が1mより浅いところにあることが多く、最初の基地の有力候補です。", tags: ["❄ すぐ下に氷", "🛬 平ら"] },
    },
  },
  bg: {
    kicker: "МАРС · МИСИЯ 3",
    title: "Избор на място за кацане",
    cap: ["Орбитърът влиза в орбита около Марс", "Камерата му снима терена, неща колкото маса", "Проверяват се места за кацане …", "Възможни са три места. Къде да е марсианската база?"],
    go: "Строй марсианската база тук",
    sites: {
      jezero: { name: "Кратерът Йезеро", facts: "Кратер, широк 45 км, със старо речно устие. Тук Perseverance търси следи от живот от 2021. Близо до повърхността няма лед.", tags: ["🔬 старо речно устие", "🏜 няма плитък лед"] },
      utopia: { name: "Утопийска равнина", facts: "Огромна равнина. Тук кацат Viking 2 през 1976 и Zhurong през 2021. Радар намери дебел слой лед под земята.", tags: ["❄ лед в почвата", "🛬 равно"] },
      arcadia: { name: "Аркадийска равнина", facts: "Равна равнина на север. Ледът често е на по-малко от метър дълбочина: любимец за първите бази.", tags: ["❄ лед точно под повърхността", "🛬 равно"] },
    },
  },
};

const TEXT = {
  en: {
    kicker: "MISSION 3",
    title: "Choose the landing site",
    skip: "Skip",
    cap: ["The orbiter reaches the Moon", "It flies over the poles and measures the ground with a laser", "Mapping the south pole …", "Three places are possible. Where should the base stand?"],
    pick: "Tap a place",
    go: "Build the base here",
    chosen: (n) => `Landing site chosen: ${n}`,
    sites: {
      shackleton: { name: "Shackleton crater rim", facts: "A crater 21 km wide and 4 km deep. Its floor never sees the Sun and holds ice. The rim is lit most of the year: good for solar power.", tags: ["❄ ice nearby", "☀ long daylight"] },
      malapert: { name: "Malapert massif", facts: "A mountain about 5 km high near the south pole. From its top Earth is almost always in view: the radio link is easy.", tags: ["📡 Earth in view", "☀ long daylight"] },
      mare: { name: "Mare Tranquillitatis", facts: "A flat plain of lava where Apollo 11 landed in 1969. Easy to land, but no ice and a night that lasts 14 days.", tags: ["🛬 flat", "🌑 14-day night"] },
    },
  },
  de: {
    kicker: "MISSION 3",
    title: "Landeplatz erkunden",
    skip: "Überspringen",
    cap: ["Der Orbiter erreicht den Mond", "Er fliegt über die Pole und misst den Boden mit einem Laser", "Der Südpol wird kartiert …", "Drei Orte kommen in Frage. Wo soll die Basis stehen?"],
    pick: "Tippe einen Ort an",
    go: "Basis hier bauen",
    chosen: (n) => `Landeplatz gewählt: ${n}`,
    sites: {
      shackleton: { name: "Rand des Shackleton-Kraters", facts: "Ein Krater, 21 km breit und 4 km tief. Sein Boden sieht nie die Sonne und enthält Eis. Der Rand liegt fast das ganze Jahr im Licht: gut für Solarstrom.", tags: ["❄ Eis in der Nähe", "☀ lange Tage"] },
      malapert: { name: "Malapert-Berg", facts: "Ein etwa 5 km hoher Berg nahe dem Südpol. Von oben sieht man die Erde fast immer: Der Funkkontakt ist einfach.", tags: ["📡 Erde in Sicht", "☀ lange Tage"] },
      mare: { name: "Mare Tranquillitatis", facts: "Eine flache Lavaebene, auf der 1969 Apollo 11 landete. Leicht zu landen, aber ohne Eis und mit einer Nacht von 14 Tagen.", tags: ["🛬 flach", "🌑 14 Tage Nacht"] },
    },
  },
  ja: {
    kicker: "ミッション3",
    title: "着陸地点をえらぶ",
    skip: "スキップ",
    cap: ["周回機が月に到着", "極の上を飛び、レーザーで地面を測ります", "南極を地図にしています …", "候補は3か所。基地はどこに建てますか？"],
    pick: "場所をタップ",
    go: "ここに基地を建てる",
    chosen: (n) => `着陸地点: ${n}`,
    sites: {
      shackleton: { name: "シャクルトン・クレーターの縁", facts: "幅21km、深さ4kmのクレーター。底は太陽が当たらず氷があります。縁は一年のほとんどが日なた。太陽電池に向いています。", tags: ["❄ 近くに氷", "☀ 日照が長い"] },
      malapert: { name: "マラパート山", facts: "南極近くの高さ約5kmの山。頂上からはほぼいつも地球が見え、通信が簡単です。", tags: ["📡 地球が見える", "☀ 日照が長い"] },
      mare: { name: "静かの海", facts: "1969年にアポロ11号が着陸した平らな溶岩の平原。着陸は簡単ですが、氷はなく、夜が14日続きます。", tags: ["🛬 平ら", "🌑 夜が14日"] },
    },
  },
  bg: {
    kicker: "МИСИЯ 3",
    title: "Избор на място за кацане",
    skip: "Пропусни",
    cap: ["Орбитърът достига Луната", "Прелита над полюсите и мери терена с лазер", "Картографира се южният полюс …", "Възможни са три места. Къде да е базата?"],
    pick: "Докосни място",
    go: "Строй базата тук",
    chosen: (n) => `Избрано място: ${n}`,
    sites: {
      shackleton: { name: "Ръбът на кратер Шакълтън", facts: "Кратер, широк 21 км и дълбок 4 км. Дъното му никога не вижда Слънцето и има лед. Ръбът е огрян почти цялата година: добър за соларен ток.", tags: ["❄ лед наблизо", "☀ дълги дни"] },
      malapert: { name: "Връх Малапърт", facts: "Планина, висока около 5 км, близо до южния полюс. От върха Земята се вижда почти винаги: радиовръзката е лесна.", tags: ["📡 Земята се вижда", "☀ дълги дни"] },
      mare: { name: "Море на спокойствието", facts: "Равна лавова равнина, където през 1969 каца Аполо 11. Лесна за кацане, но без лед и с нощ от 14 дни.", tags: ["🛬 равно", "🌑 14 дни нощ"] },
    },
  },
};

const onSphere = (lat, lon, r) => {
  const phi = (((lon + 180) / 360) * 2 * Math.PI);
  const th = Math.PI / 2 - (lat * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.cos(phi) * Math.sin(th), r * Math.cos(th), r * Math.sin(phi) * Math.sin(th));
};

export function playSurvey({ lang = "en", onChoose, world = "moon" }) {
  const mars = world === "mars";
  const base = TEXT[lang] ?? TEXT.en;
  const tx = mars ? { ...base, ...(MARS_TEXT[lang] ?? MARS_TEXT.en) } : base;
  const PLACES = mars ? MARS_SITES : SITES;
  // the Moon sites are at the south pole, those of Mars in the north: Mars is turned upside down, so that the camera (from below, as at the Moon)
  // sees its north under it and the cards do not cover it
  const up = 1;
  const flip = mars ? -1 : 1;
  const root = document.createElement("div");
  root.className = "survey-scene";
  root.innerHTML = '<canvas></canvas><div class="survey-head"><small></small><b></b></div><button type="button" class="survey-skip"></button><div class="survey-cap"></div><div class="survey-bar"><i></i></div><div class="survey-cards" hidden></div>';
  document.body.append(root);
  const canvas = root.querySelector("canvas");
  root.querySelector(".survey-head small").textContent = tx.kicker;
  root.querySelector(".survey-head b").textContent = tx.title;
  const skip = root.querySelector(".survey-skip");
  skip.textContent = tx.skip;
  const capEl = root.querySelector(".survey-cap");
  const bar = root.querySelector(".survey-bar i");
  const cards = root.querySelector(".survey-cards");

  const phone = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !phone });
  renderer.setPixelRatio(Math.min(phone ? 1.35 : 2, devicePixelRatio));
  const stopMem = memWatch("survey", renderer);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#000");
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 6000);
  const R = 100;
  const tex = new THREE.TextureLoader().load(mars ? "textures/mars.jpg" : "textures/moon.webp");
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const moon = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 }));
  if (mars) moon.rotation.z = Math.PI;
  scene.add(moon);
  const sun = new THREE.DirectionalLight("#ffffff", 3.2);
  sun.position.set(200, -180, 400);
  scene.add(sun, new THREE.AmbientLight("#223", 0.7));
  // stars
  const sp = [];
  for (let i = 0; i < 1800; i++) sp.push(...new THREE.Vector3().randomDirection().multiplyScalar(3000));
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: "#fff", size: 5, sizeAttenuation: false })));
  // the orbiter: a body, two solar wings and a dish
  const orb = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: "#d9a441", metalness: 0.8, roughness: 0.35 });
  const blue = new THREE.MeshStandardMaterial({ color: "#23408a", metalness: 0.6, roughness: 0.4 });
  orb.add(new THREE.Mesh(new THREE.BoxGeometry(3, 3, 4), gold));
  for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(7, 0.12, 2.6), blue);
    w.position.set(sx * 5.5, 0, 0);
    orb.add(w);
  }
  const dish = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1, 20, 1, true), new THREE.MeshStandardMaterial({ color: "#eee", side: THREE.DoubleSide }));
  dish.position.set(0, 2.2, 0);
  orb.add(dish);
  orb.scale.setScalar(1.6);
  scene.add(orb);
  // the scan: a beam from the orbiter down and a ring on the ground
  const beam = new THREE.Mesh(new THREE.ConeGeometry(9, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: "#5affb0", transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  scene.add(beam);
  const markers = {};
  for (const [id, p] of Object.entries(PLACES)) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), new THREE.MeshBasicMaterial({ color: "#ffd27d" }));
    m.position.copy(onSphere(p.lat * flip, p.lon, R + 1.2));
    m.visible = false;
    const ring = new THREE.Mesh(new THREE.RingGeometry(3, 3.6, 32), new THREE.MeshBasicMaterial({ color: "#ffd27d", side: THREE.DoubleSide, transparent: true }));
    ring.position.copy(m.position);
    ring.lookAt(0, 0, 0);
    ring.visible = false;
    scene.add(m, ring);
    markers[id] = { m, ring };
  }

  const ease = (u) => u * u * (3 - 2 * u);
  const clock = new THREE.Clock();
  let t = 0;
  let phase = 0; // 0 arrive, 1 scan, 2 choose, 3 done
  let selected = null;
  let focus = null; // camera target while a place is selected
  let closed = false;
  const lookAt = new THREE.Vector3();
  const resize = () => {
    const w = root.clientWidth, h = root.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  addEventListener("resize", resize);
  resize();
  const caption = (text) => {
    capEl.textContent = text;
    capEl.classList.remove("pop");
    void capEl.offsetWidth;
    capEl.classList.add("pop");
  };
  caption(tx.cap[0]);

  function showCards() {
    cards.hidden = false;
    const hint = document.createElement("p");
    hint.textContent = tx.pick;
    cards.append(hint);
    const row = document.createElement("div");
    row.className = "survey-row";
    cards.append(row);
    const confirm = document.createElement("button");
    confirm.type = "button";
    confirm.className = "survey-go";
    confirm.textContent = tx.go;
    confirm.disabled = true;
    for (const id of Object.keys(PLACES)) {
      const s = tx.sites[id];
      const c = document.createElement("button");
      c.type = "button";
      c.className = "survey-card";
      c.innerHTML = "<b></b><small></small><span></span>";
      c.querySelector("b").textContent = s.name;
      c.querySelector("small").textContent = s.facts;
      c.querySelector("span").textContent = s.tags.join(" · ");
      c.addEventListener("click", () => {
        selected = id;
        for (const x of row.children) x.classList.toggle("on", x === c);
        confirm.disabled = false;
        focus = { id, from: camera.position.clone(), t: 0 };
        for (const k of Object.keys(markers)) markers[k].ring.material.opacity = k === id ? 1 : 0.35;
      });
      row.append(c);
    }
    cards.append(confirm);
    confirm.addEventListener("click", () => {
      if (!selected) return;
      cards.hidden = true;
      phase = 3;
      t = 0;
      caption(tx.chosen(tx.sites[selected].name));
      setTimeout(() => finish(selected), 2600);
    });
  }

  function finish(choice) {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    removeEventListener("resize", resize);
    removeEventListener("keydown", onKey);
    stopMem();
    renderer.dispose();
    renderer.forceContextLoss(); // (a phone allows only a few contexts)
    moon.geometry.dispose();
    tex.dispose();
    root.remove();
    if (choice) onChoose?.(choice);
  }
  const onKey = (e) => e.key === "Escape" && finish(null);
  addEventListener("keydown", onKey);
  skip.addEventListener("click", () => finish(null));

  let raf = 0;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    t += dt;
    moon.rotation.y += dt * (phase === 1 ? 0.5 : 0.05);
    // the orbiter circles over the poles
    const a = performance.now() * 0.0004 + 1;
    const orbitR = R + 22;
    orb.position.set(Math.cos(a) * orbitR, Math.sin(a) * orbitR, 0);
    orb.lookAt(0, 0, 0);
    beam.position.copy(orb.position).multiplyScalar(0.5);
    beam.lookAt(0, 0, 0);
    beam.rotateX(Math.PI / 2);
    beam.scale.set(1, orbitR - R + 1, 1);
    beam.scale.y = orbitR - R;
    if (phase === 0) {
      // arrive: the camera swings in from far away
      const u = Math.min(1, t / 5);
      camera.position.set(0, 60 - 40 * ease(u), 900 - 480 * ease(u));
      lookAt.set(0, 0, 0);
      if (t > 5) (phase = 1), (t = 0), caption(tx.cap[1]);
    } else if (phase === 1) {
      const u = Math.min(1, t / 9);
      beam.material.opacity = 0.35 + Math.sin(t * 9) * 0.1;
      bar.style.width = `${Math.round(u * 100)}%`;
      // the camera goes down to the south pole
      const k = ease(Math.min(1, t / 6));
      camera.position.set(0, up * (20 - 240 * k), 420 - 170 * k);
      lookAt.set(0, up * -150 * k, 0);
      if (t > 4 && capEl.textContent === tx.cap[1]) caption(tx.cap[2]);
      if (t > 9) {
        phase = 2;
        t = 0;
        beam.material.opacity = 0;
        for (const k2 of Object.keys(markers)) markers[k2].m.visible = markers[k2].ring.visible = true;
        caption(tx.cap[3]);
        capEl.classList.add("high");
        showCards();
      }
    } else if (phase >= 2) {
      for (const k of Object.keys(markers)) {
        const mk = markers[k];
        const s = 1 + 0.25 * Math.sin(performance.now() * 0.006 + (k === selected ? 0 : 2));
        mk.ring.scale.setScalar(s * (k === selected ? 1.4 : 1));
      }
      if (focus) {
        focus.t = Math.min(1, focus.t + dt / 1.6);
        const p = PLACES[focus.id];
        const surf = onSphere(p.lat * flip, p.lon, R);
        const to = surf.clone().normalize().multiplyScalar(R + 120);
        camera.position.lerpVectors(focus.from, to, ease(focus.t));
        lookAt.copy(surf);
      } else {
        const wob = Math.sin(t * 0.3) * 20;
        camera.position.set(wob, up * -220, 250);
        lookAt.set(0, up * -150, 0);
      }
    }
    camera.lookAt(lookAt);
    renderer.render(scene, camera);
  };
  frame();
  return { finish };
}

// Mission "radio bridge": the relay satellite does not land. The rocket of the mission start leaves it on its way, it brakes and swings into its
// orbit behind the Moon (as Queqiao, 2018, round the point L2 beyond the far side), turns its dish to the Earth and links the far side to it.
// (Before, the film of every mission start ended with a landing at the base, also for this one: a rocket that came down for a satellite.)
// story: { k, t, l: [three lines] } (the texts of the mission in the language of the page); next: the name of the next goal or null;
// onNext: to Mission Control; onDone: when the film is closed (in any way).
const RELAY_UI = {
  en: { close: "Close", next: "Next" },
  de: { close: "Schließen", next: "Weiter" },
  ja: { close: "閉じる", next: "次へ" },
  bg: { close: "Затвори", next: "Напред" },
};
export async function playRelay({ lang = "en", world = "moon", story, next = null, onNext, onDone }) {
  // the textures of the workshops (crumpled foil, solar cells) and the Earth of the space station
  const [shop, station, { sunBall }] = await Promise.all([import("./workshop3d.js"), import("./station3d.js"), import("./sunball.js")]);
  const mars = world === "mars";
  const ui = RELAY_UI[lang] ?? RELAY_UI.en;
  const lines = story?.l ?? [];
  const root = document.createElement("div");
  root.className = "survey-scene relay-scene";
  root.innerHTML = '<canvas></canvas><div class="survey-head"><small></small><b></b></div><button type="button" class="survey-skip"></button><div class="survey-cap"></div>';
  document.body.append(root);
  const canvas = root.querySelector("canvas");
  root.querySelector(".survey-head small").textContent = story?.k ?? "";
  root.querySelector(".survey-head b").textContent = story?.t ?? "";
  const skip = root.querySelector(".survey-skip");
  skip.textContent = ui.close;
  const capEl = root.querySelector(".survey-cap");

  const phone = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !phone });
  renderer.setPixelRatio(Math.min(phone ? 1.35 : 2, devicePixelRatio));
  const stopMem = memWatch("relay", renderer);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#000");
  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 20000);
  const R = 100;
  const loader = new THREE.TextureLoader();
  // the light of the Sun comes from the side: the Earth and the Moon are half lit, the night side of the Earth shows its cities
  const sunDir = new THREE.Vector3(0.35, 0.28, 0.9).normalize();
  const tex = loader.load(mars ? "textures/mars.jpg" : "textures/moon.webp");
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  // the photo is also the relief (bump): the rims of the craters catch the light at the edge of the shadow
  const globe = new THREE.Mesh(new THREE.SphereGeometry(R, 160, 120), new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 1.6, roughness: 1, metalness: 0 }));
  globe.rotation.y = Math.PI; // (the near side, the middle of the picture, looks to the Earth on -x; behind the Moon the far side shows, with few dark seas)
  scene.add(globe);
  const sun = new THREE.DirectionalLight("#fff6ea", 3.4);
  sun.position.copy(sunDir).multiplyScalar(2000);
  scene.add(sun, new THREE.AmbientLight("#223", 0.35));
  // the sky: the Milky Way (a photo of the whole sky) and stars of many brightnesses and a little colour
  const milky = new THREE.Mesh(new THREE.SphereGeometry(9000, 48, 24), new THREE.MeshBasicMaterial({ color: 0x5c5c5c, side: THREE.BackSide, depthWrite: false }));
  scene.add(milky);
  loader.load("textures/milkyway.webp", (m) => {
    m.colorSpace = THREE.SRGBColorSpace;
    milky.material.map = m;
    milky.material.needsUpdate = true;
  });
  const N = 3500;
  const sp = new Float32Array(N * 3);
  const sc = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(8000);
    sp.set([v.x, v.y, v.z], i * 3);
    const b = 0.25 + Math.pow(Math.random(), 2.4) * 1.1;
    const warm = Math.random();
    sc.set([b * (0.85 + warm * 0.15), b * 0.92, b * (1 - warm * 0.2)], i * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  sg.setAttribute("color", new THREE.BufferAttribute(sc, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ size: 1.9, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false })));
  const sunDisc = sunBall(46);
  sunDisc.position.copy(sunDir).multiplyScalar(6000);
  scene.add(sunDisc);
  // the Earth: the one of the space station (photos of NASA, clouds, the lights of the cities at night, the thin blue air at its edge),
  // made small. Not to scale: at its true distance, 110 Moon radii, it would be a dot in this picture. (At Mars it is only a bright dot.)
  const EARTH_AT = new THREE.Vector3(-1400, 0, 0); // (the Earth on -x: the far side of the Moon looks to +x)
  const sunUniform = { value: sunDir.clone() };
  let earth = null;
  if (mars) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), new THREE.MeshBasicMaterial({ color: "#9cc8ff" }));
    dot.position.copy(EARTH_AT);
    scene.add(dot);
  } else {
    earth = station.makeEarth(loader, sunUniform, false);
    earth.root.scale.setScalar(44 / station.R_EARTH);
    earth.root.position.copy(EARTH_AT);
    earth.root.rotation.z = 0.41; // (its axis is tilted)
    earth.surfaceHolder.rotation.y = 2.2; // (Europe and Africa on the day side)
    scene.add(earth.root);
  }
  const earthPos = EARTH_AT;
  // the relay, after Queqiao (2018): a box in gold foil, two wings of solar cells, a big umbrella dish of gold mesh on a short mast
  // (4.2 m wide, wider than the box), its feed held by three struts, and the engine for the braking at the back
  const env = station.spaceEnv(renderer, sunDir);
  const goldT = shop.foilTexture(224, 168, 64, 11);
  const blackT = shop.foilTexture(46, 47, 53, 37);
  const goldR = shop.foilTexture(0, 0, 0, 12, true);
  const foil = (map, rough) => new THREE.MeshStandardMaterial({ color: 0xffffff, map, bumpMap: map, bumpScale: 1.6, roughnessMap: goldR, metalness: 1, roughness: rough, envMap: env, envMapIntensity: 1.3 });
  const M = {
    gold: foil(goldT, 0.32),
    black: foil(blackT, 0.6),
    steel: new THREE.MeshStandardMaterial({ color: 0xa4a8ae, metalness: 0.9, roughness: 0.32, envMap: env }),
    white: new THREE.MeshStandardMaterial({ color: 0xe9e9e4, metalness: 0.15, roughness: 0.45, envMap: env }),
    solar: new THREE.MeshStandardMaterial({ map: shop.solarTexture(), metalness: 0.75, roughness: 0.18, emissive: 0x030a1c, envMap: env, envMapIntensity: 1.5 }),
    back: new THREE.MeshStandardMaterial({ color: 0xb98a3e, metalness: 0.4, roughness: 0.5 }),
    mesh: new THREE.MeshStandardMaterial({ color: 0xe2c27a, metalness: 0.85, roughness: 0.35, envMap: env, side: THREE.DoubleSide, envMapIntensity: 1.2 }),
  };
  M.solar.map.repeat.set(2, 2);
  const sat = new THREE.Group();
  const box = (w, h, d, m, x, y, z) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    sat.add(b);
    return b;
  };
  const rod = (a, b, r, m) => {
    const v = new THREE.Vector3().subVectors(b, a);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, v.length(), 8), m);
    c.position.copy(a).addScaledVector(v, 0.5);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
    sat.add(c);
    return c;
  };
  box(2.2, 2, 2.2, M.gold, 0, 0, 0);
  box(2.24, 0.16, 2.24, M.black, 0, 1.06, 0);
  box(2.24, 0.16, 2.24, M.black, 0, -1.06, 0);
  box(0.7, 0.5, 0.5, M.white, 0.6, 1.3, -0.6); // a star tracker
  box(0.5, 0.4, 0.6, M.gold, -0.7, 1.28, 0.6);
  // the wings: two panels each, on a yoke that turns them to the Sun (as on a real satellite: the cells always face the light)
  const wings = [];
  for (const sx of [-1, 1]) {
    rod(new THREE.Vector3(sx * 1.1, 0, 0), new THREE.Vector3(sx * 1.9, 0, 0), 0.07, M.steel);
    const wing = new THREE.Group();
    for (let k = 0; k < 2; k++) {
      const x = sx * (2.95 + k * 2.05);
      for (const [h, y, m] of [[0.06, 0.03, M.solar], [0.04, -0.03, M.back]]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(1.95 + (m === M.back ? 0.02 : 0), h, 1.7), m);
        b.position.set(x, y, 0);
        wing.add(b);
      }
    }
    sat.add(wing);
    wings.push(wing);
  }
  const sunLocal = new THREE.Vector3();
  const turnWings = () => {
    // the Sun in the frame of the relay; the wings turn round x, so only its part in the y-z plane counts
    sunLocal.copy(sunDir).applyQuaternion(sat.quaternion.clone().invert());
    const a = Math.atan2(sunLocal.z, sunLocal.y); // (the cells face +y)
    for (const w of wings) w.rotation.x = a;
  };
  // the dish: a shallow bowl (a paraboloid), its ribs, the feed in front of it
  const F = 1.3; // focal length
  const DR = 2.6;
  const prof = [];
  for (let i = 0; i <= 16; i++) {
    const r = (DR * i) / 16;
    prof.push(new THREE.Vector2(r, (r * r) / (4 * F)));
  }
  const dishY = 1.7;
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), M.mesh);
  bowl.position.y = dishY;
  sat.add(bowl);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pts = prof.map((q) => new THREE.Vector3(Math.cos(a) * q.x, dishY + q.y + 0.02, Math.sin(a) * q.x));
    const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.035, 5), M.white);
    sat.add(rib);
  }
  rod(new THREE.Vector3(0, 1.1, 0), new THREE.Vector3(0, dishY, 0), 0.16, M.steel);
  const feed = new THREE.Vector3(0, dishY + F, 0);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    rod(new THREE.Vector3(Math.cos(a) * DR * 0.62, dishY + (DR * 0.62) ** 2 / (4 * F), Math.sin(a) * DR * 0.62), feed, 0.03, M.white);
  }
  const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.42, 16), M.white);
  horn.position.copy(feed);
  sat.add(horn);
  // the engine (on the side that points ahead while it brakes: +z of the relay) and its flame
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 0.6, 16, 1, true), M.steel);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.set(0, 0, 1.4);
  sat.add(nozzle);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.42, 3.2, 16, 1, true), new THREE.MeshBasicMaterial({ color: "#ffc38a", transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  flame.position.set(0, 0, 3.3);
  flame.rotation.x = -Math.PI / 2;
  sat.add(flame);
  sat.scale.setScalar(3.4);
  scene.add(sat);
  // the signal: a faint beam, and bright pulses of data that run along it (from the far side up to the relay, from the relay on to the Earth);
  // rings spread from the dish as it sends, a station on the far side pulses, and the Earth lights up a little where the pulses arrive
  const glowTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.22, "rgba(255,255,255,0.65)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const ADD = { transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false };
  const glow = (color) => new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, ...ADD }));
  const makeLink = (color, n) => {
    const beam = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]), new THREE.LineBasicMaterial({ color, ...ADD }));
    scene.add(beam);
    const pulses = [];
    for (let i = 0; i < n; i++) {
      const sp = glow(color);
      scene.add(sp);
      pulses.push(sp);
    }
    return { beam, pulses };
  };
  const toEarth = makeLink("#7fd0ff", 9);
  const toFar = makeLink("#7dffb0", 5);
  const moveLink = (L, a, b, on, speed, size) => {
    L.beam.geometry.setFromPoints([a, b]);
    L.beam.material.opacity = on * 0.28;
    L.pulses.forEach((sp, i) => {
      const u = (t * speed + i / L.pulses.length) % 1;
      sp.position.lerpVectors(a, b, u);
      const edge = Math.min(1, u * 8, (1 - u) * 8); // (they grow out of the sender and fade into the receiver)
      sp.material.opacity = on * edge;
      sp.scale.setScalar(size * (0.6 + 0.4 * edge));
    });
  };
  const ring = (color) => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 64), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, ...ADD }));
    scene.add(m);
    return m;
  };
  const dishRings = [ring("#9fdcff"), ring("#9fdcff"), ring("#9fdcff")];
  const farRings = [ring("#7dffb0"), ring("#7dffb0")];
  const farSpot = glow("#7dffb0");
  scene.add(farSpot);
  const earthGlow = glow("#8fd4ff");
  earthGlow.position.copy(EARTH_AT);
  scene.add(earthGlow);

  // the far side looks away from the Earth (+x): the relay circles beyond it, on a wide loop (the halo orbit) that keeps the Earth in sight past
  // the rim of the Moon (the loop of Queqiao is even wider, several Moon radii)
  const haloAt = (a) => new THREE.Vector3(R + 160, Math.sin(a) * 135, Math.cos(a) * 170);
  // where it comes from: at the Moon from close to the Earth (the opening shot looks past the Earth to the Moon), at Mars from far off
  const start = mars ? new THREE.Vector3(-700, 260, 620) : EARTH_AT.clone().add(new THREE.Vector3(90, 18, 30));
  const farPoint = new THREE.Vector3(0.82, -0.3, 0.48).normalize().multiplyScalar(R + 0.8); // a place on the far side
  farSpot.position.copy(farPoint);
  // the relay turns smoothly: every frame a little towards where it should look (damped, the same speed at any frame rate)
  const aim = new THREE.Object3D();
  let aimed = false;

  const ease = (u) => u * u * (3 - 2 * u);
  const clock = new THREE.Clock();
  let t = 0;
  let closed = false;
  let beat = -1;
  const lookAt = new THREE.Vector3();
  const resize = () => {
    const w = root.clientWidth, h = root.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  addEventListener("resize", resize);
  resize();
  const caption = (text) => {
    capEl.textContent = text;
    capEl.classList.remove("pop");
    void capEl.offsetWidth;
    capEl.classList.add("pop");
  };
  let nextBtn = null;
  function showEnd() {
    if (nextBtn || !next) return;
    nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "survey-go relay-next";
    nextBtn.textContent = `${ui.next}: ${next} ›`;
    nextBtn.addEventListener("click", () => (onNext?.(), finish()));
    root.append(nextBtn);
  }
  function finish() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    removeEventListener("resize", resize);
    removeEventListener("keydown", onKey);
    stopMem();
    renderer.dispose();
    renderer.forceContextLoss();
    globe.geometry.dispose();
    tex.dispose();
    env.dispose();
    for (const m of Object.values(M)) (m.map?.dispose(), m.dispose());
    milky.material.map?.dispose();
    glowTex.dispose();
    scene.traverse((o) => o.geometry?.dispose());
    root.remove();
    onDone?.();
  }
  const onKey = (e) => e.key === "Escape" && finish();
  addEventListener("keydown", onKey);
  skip.addEventListener("click", finish);

  const ARRIVE = mars ? 6 : 8; // seconds: from the way to the halo orbit, braking (at the Moon from the Earth: a little longer)
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  let raf = 0;
  const pos = new THREE.Vector3();
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    t += dt;
    if (earth) earth.surfaceHolder.rotation.y += dt * 0.02;
    const a0 = Math.PI * 0.85;
    if (t < ARRIVE) {
      // it comes in on a curve and brakes (the flame points forward, along its way)
      const u = ease(t / ARRIVE);
      pos.lerpVectors(start, haloAt(a0), u);
      // (a curve, not a straight line: from the Earth it arcs over the Moon, it must not cut through it)
      if (mars) pos.z += Math.sin(u * Math.PI) * 120;
      else pos.add(new THREE.Vector3(0, 240, 140).multiplyScalar(Math.sin(u * Math.PI)));
      sat.position.copy(pos);
      flame.visible = t > 1.2 && t < ARRIVE - 1.4;
      flame.scale.set(1, 0.8 + Math.sin(t * 50) * 0.2, 1);
    } else {
      flame.visible = false;
      // on along the loop: the speed grows from nothing (the braking ended at rest), no jolt
      const tau = t - ARRIVE;
      sat.position.copy(haloAt(a0 + 0.18 * (tau < 1.5 ? (tau * tau) / 3 : tau - 0.75)));
    }
    // where it looks: ahead while it brakes (the engine, at the front, pushes against the way); then the dish turns to the Earth
    aim.position.copy(sat.position);
    if (t < ARRIVE - 1.4) aim.lookAt(haloAt(a0 + 0.3));
    else {
      aim.lookAt(earthPos);
      aim.rotateX(Math.PI / 2); // (the dish is on +y of the relay)
    }
    if (!aimed) ((aimed = true), sat.quaternion.copy(aim.quaternion));
    else sat.quaternion.slerp(aim.quaternion, 1 - Math.exp(-dt * 1.3));
    turnWings();
    // the signal: up from the far side, on to the Earth (with the second and the third line)
    const l2 = Math.min(1, Math.max(0, (t - ARRIVE - 2) / 1.2));
    const l3 = Math.min(1, Math.max(0, (t - ARRIVE - 5.4) / 1.2));
    const dishAt = new THREE.Vector3(0, 1.7 + 1.3, 0).applyQuaternion(sat.quaternion).multiplyScalar(sat.scale.x).add(sat.position);
    moveLink(toEarth, dishAt, earthPos, l2, 0.32, 7);
    moveLink(toFar, farPoint, sat.position, l3, 0.75, 5);
    const toE = earthPos.clone().sub(dishAt).normalize();
    dishRings.forEach((r, i) => {
      const u = (t * 0.7 + i / dishRings.length) % 1;
      r.position.copy(dishAt).addScaledVector(toE, 4 + u * 40);
      r.lookAt(earthPos);
      r.scale.setScalar(5 + u * 24);
      r.material.opacity = l2 * (1 - u) * 0.8;
    });
    const out = farPoint.clone().normalize();
    farRings.forEach((r, i) => {
      const u = (t * 0.55 + i / farRings.length) % 1;
      r.position.copy(farPoint).addScaledVector(out, 0.6);
      r.lookAt(farPoint.clone().multiplyScalar(2));
      r.scale.setScalar(2 + u * 16);
      r.material.opacity = l3 * (1 - u) * 0.9;
    });
    farSpot.material.opacity = l3 * (0.7 + 0.3 * Math.sin(t * 5));
    farSpot.scale.setScalar(9);
    earthGlow.material.opacity = l2 * (0.35 + 0.2 * Math.sin(t * 4));
    earthGlow.scale.setScalar(mars ? 40 : 150);
    // the captions: one line with every beat
    const idx = t < ARRIVE + 2 ? 0 : t < ARRIVE + 5.4 ? 1 : 2;
    if (idx !== beat && lines[idx]) ((beat = idx), caption(lines[idx]));
    if (t > ARRIVE + 8.5) showEnd();
    // the camera. At the Moon it rides with the relay from the start: behind it, past the Earth, towards the Moon; at Mars it is wide at first.
    // At the end it is behind the relay, with the Moon behind it.
    const cu = ease(Math.min(1, t / (ARRIVE + 2)));
    const follow = sat.position.clone().normalize().multiplyScalar(0.75).add(new THREE.Vector3(0.25, 0.3, 0.55)).normalize();
    const camNear = sat.position.clone().addScaledVector(follow, mars ? 420 : 240);
    const camFar = mars ? new THREE.Vector3(-150, 260, 1150) : sat.position.clone().add(new THREE.Vector3(-350, 42, 60));
    camera.position.lerpVectors(camFar, camNear, cu);
    const lookFar = mars ? new THREE.Vector3(-60, 0, 0) : sat.position.clone().lerp(new THREE.Vector3(0, 0, 0), 0.35);
    lookAt.lerpVectors(lookFar, sat.position.clone().multiplyScalar(mars ? 0.65 : 0.75), cu);
    camera.lookAt(lookAt);
    camera.updateMatrixWorld();
    if (earth) earth.uSunView.value.copy(sunDir).transformDirection(camera.matrixWorldInverse); // (the night lights: where the Sun is not)
    renderer.render(scene, camera);
  };
  frame();
  return { finish };
}
