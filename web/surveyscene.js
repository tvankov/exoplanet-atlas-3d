// Mission "choose the landing site": an orbiter flies over the south pole of the Moon and maps it; then three places are found and the player picks
// where the base will stand. (The places are real: Shackleton crater rim and Malapert massif at the south pole, Mare Tranquillitatis where Apollo 11
// landed. The descriptions are short facts; the choice is saved and shown in the base.)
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

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#000");
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 6000);
  const R = 100;
  const tex = new THREE.TextureLoader().load(mars ? "textures/mars.jpg" : "textures/moon.jpg");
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
    renderer.dispose();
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
export function playRelay({ lang = "en", world = "moon", story, next = null, onNext, onDone }) {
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

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#000");
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 8000);
  const R = 100;
  const tex = new THREE.TextureLoader().load(mars ? "textures/mars.jpg" : "textures/moon.jpg");
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const globe = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 }));
  globe.rotation.y = Math.PI; // (the near side, the middle of the picture, looks to the Earth on -x; behind the Moon the far side shows, with few dark seas)
  scene.add(globe);
  const sun = new THREE.DirectionalLight("#ffffff", 3);
  sun.position.set(500, 160, 300);
  scene.add(sun, new THREE.AmbientLight("#334", 0.6));
  const sp = [];
  for (let i = 0; i < 1800; i++) sp.push(...new THREE.Vector3().randomDirection().multiplyScalar(4000));
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: "#fff", size: 5, sizeAttenuation: false })));
  // the Earth: far off, small and blue (not to scale: at its true distance, 110 Moon radii, it would be a dot in this picture)
  const earthTex = new THREE.TextureLoader().load("textures/earth.jpg");
  earthTex.colorSpace = THREE.SRGBColorSpace;
  const earth = new THREE.Mesh(new THREE.SphereGeometry(mars ? 6 : 26, 48, 32), new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.8, emissive: "#0a1a40", emissiveIntensity: 0.5 }));
  earth.position.set(-1400, 0, 0); // (the Earth on -x: the far side of the Moon looks to +x)
  scene.add(earth);
  // the relay: a gold body, two solar wings and a big dish (the dish of Queqiao is 4.2 m wide, as wide as the body is long)
  const sat = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: "#d9a441", metalness: 0.8, roughness: 0.35 });
  const blue = new THREE.MeshStandardMaterial({ color: "#23408a", metalness: 0.6, roughness: 0.4 });
  sat.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 3), gold));
  for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(6, 0.12, 2.2), blue);
    w.position.set(sx * 4.4, 0, 0);
    sat.add(w);
  }
  const dish = new THREE.Mesh(new THREE.SphereGeometry(2.6, 24, 12, 0, Math.PI * 2, 0, 0.9), new THREE.MeshStandardMaterial({ color: "#eef", metalness: 0.4, roughness: 0.3, side: THREE.DoubleSide }));
  dish.rotation.x = Math.PI; // (the open side of the bowl points along -y of the group, then the group is turned to the Earth)
  dish.position.set(0, 2.6, 0);
  const dishArm = new THREE.Group();
  dishArm.add(dish);
  sat.add(dishArm);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.9, 5, 16, 1, true), new THREE.MeshBasicMaterial({ color: "#ffb36b", transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  flame.position.set(0, 0, 4);
  flame.rotation.x = -Math.PI / 2;
  sat.add(flame);
  sat.scale.setScalar(3);
  scene.add(sat);
  // the links: dashes that run from the relay to the Earth, and from the far side up to the relay
  const linkMat = (c) => new THREE.LineDashedMaterial({ color: c, dashSize: 14, gapSize: 10, transparent: true, opacity: 0 });
  const toEarth = new THREE.Line(new THREE.BufferGeometry(), linkMat("#7fd0ff"));
  const toFar = new THREE.Line(new THREE.BufferGeometry(), linkMat("#7dffb0"));
  scene.add(toEarth, toFar);
  const farSpot = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), new THREE.MeshBasicMaterial({ color: "#7dffb0", transparent: true, opacity: 0 }));
  scene.add(farSpot);
  const setLine = (line, a, b) => {
    line.geometry.setFromPoints([a, b]);
    line.computeLineDistances();
  };

  // the far side looks away from the Earth (+x): the relay circles beyond it, on a wide loop (the halo orbit) that keeps the Earth in sight past
  // the rim of the Moon (the loop of Queqiao is even wider, several Moon radii)
  const haloAt = (a) => new THREE.Vector3(R + 160, Math.sin(a) * 135, Math.cos(a) * 170);
  const start = new THREE.Vector3(-700, 260, 620); // where it comes from: the way from the Earth
  const farPoint = new THREE.Vector3(0.82, -0.3, 0.48).normalize().multiplyScalar(R + 0.8); // a place on the far side
  farSpot.position.copy(farPoint);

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
    renderer.dispose();
    globe.geometry.dispose();
    tex.dispose();
    earthTex.dispose();
    root.remove();
    onDone?.();
  }
  const onKey = (e) => e.key === "Escape" && finish();
  addEventListener("keydown", onKey);
  skip.addEventListener("click", finish);

  const ARRIVE = 6; // seconds: from the way to the halo orbit, braking
  let raf = 0;
  const pos = new THREE.Vector3();
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    t += dt;
    earth.rotation.y += dt * 0.05;
    const a0 = Math.PI * 0.85;
    if (t < ARRIVE) {
      // it comes in on a curve and brakes (the flame points forward, along its way)
      const u = ease(t / ARRIVE);
      pos.lerpVectors(start, haloAt(a0), u);
      pos.z += Math.sin(u * Math.PI) * 120; // (a curve round the Moon, not a straight line)
      sat.position.copy(pos);
      sat.lookAt(haloAt(a0 + 0.3));
      flame.visible = t > 1.2 && t < ARRIVE - 0.4;
      flame.scale.set(1, 0.8 + Math.sin(t * 50) * 0.2, 1);
    } else {
      flame.visible = false;
      sat.position.copy(haloAt(a0 + (t - ARRIVE) * 0.18));
      // the dish turns to the Earth
      const k = ease(Math.min(1, (t - ARRIVE) / 2));
      const q0 = sat.quaternion.clone();
      sat.lookAt(earth.position);
      sat.rotateX(Math.PI / 2); // (the dish is on +y of the relay: it turns to the Earth)
      const q1 = sat.quaternion.clone();
      sat.quaternion.copy(q0).slerp(q1, Math.max(0.06, k));
    }
    // the links appear with the second and the third line
    const l2 = Math.min(1, Math.max(0, (t - ARRIVE - 2) / 1.2));
    const l3 = Math.min(1, Math.max(0, (t - ARRIVE - 5.4) / 1.2));
    setLine(toEarth, sat.position, earth.position);
    setLine(toFar, farPoint, sat.position);
    toEarth.material.opacity = l2 * 0.9;
    toFar.material.opacity = l3 * 0.9;
    farSpot.material.opacity = l3 * (0.6 + 0.4 * Math.sin(t * 6));
    // the captions: one line with every beat
    const idx = t < ARRIVE + 2 ? 0 : t < ARRIVE + 5.4 ? 1 : 2;
    if (idx !== beat && lines[idx]) ((beat = idx), caption(lines[idx]));
    if (t > ARRIVE + 8.5) showEnd();
    // the camera: wide at first (the Moon, the relay coming in), then behind the relay, with the Moon behind it
    const cu = ease(Math.min(1, t / (ARRIVE + 2)));
    const camFar = new THREE.Vector3(-150, 260, 1150);
    const follow = sat.position.clone().normalize().multiplyScalar(0.75).add(new THREE.Vector3(0.25, 0.3, 0.55)).normalize();
    const camNear = sat.position.clone().addScaledVector(follow, 420);
    camera.position.lerpVectors(camFar, camNear, cu);
    lookAt.lerpVectors(new THREE.Vector3(-60, 0, 0), sat.position.clone().multiplyScalar(0.65), cu);
    camera.lookAt(lookAt);
    renderer.render(scene, camera);
  };
  frame();
  return { finish };
}
