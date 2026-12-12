// Simulation "Satellite Designer": choose an orbit, solar panels, a battery and instruments for a satellite, see it fly round the Earth in 3D,
// and check it against a mission. The physics is the real one for a circular orbit around the Earth, and a simple budget for power and mass:
//
// - The orbit: speed v = √(GM / r), period T = 2π √(r³ / GM), with GM = 3.986004418 × 10¹⁴ m³/s² (the standard value of the Earth, IERS/NASA) and
//   r the Earth's mean radius, 6,371 km (NASA Earth fact sheet), plus the height above it.
// - A geostationary orbit has a period of one sidereal day, 86,164 s (23 h 56 min 4 s), which puts it at 35,786 km above the equator (NASA).
// - The shadow: seen from the Sun the Earth is a disc, and a satellite in the plane of the orbit of the Sun and the Earth is in its shadow for a
//   share asin(R / r) / π of each orbit (the longest eclipse; it is shorter in some seasons and for tilted orbits).
// - A sun-synchronous orbit keeps the same time of day on the ground below (the plane of the orbit turns once a year, because the Earth's
//   bulge pulls on it): cos i = −(a / 12,352 km)^(7/2) (the formula follows from the J2 term of the Earth's field, constant 12,352 km for
//   the Earth), about 98.2° at 700 km.
// - Navigation satellites: GPS flies at about 20,200 km, tilted by 55°, with a period of 11 h 58 min (gps.gov, "Space Segment").
// - The Sun gives 1,361 W per square metre above the air (NASA SORCE). Solar cells turn about 22 % of it into power; after the losses of the
//   wiring, the angle to the Sun and the ageing of the cells we count 300 W per square metre (a model assumption).
// - Batteries: 130 Wh per kilogram for the whole battery pack, and no more than 80 % of it drawn down in an eclipse (model assumptions, typical
//   of lithium ion). The panels' mass 4 kg per square metre, a bus (frame, computer, radios of the bus) of 60 kg and 40 W (assumptions).
// - The launcher: a rocket of the middle class carries 1,000 kg to a low orbit and less the higher it has to go, 250 kg to the geostationary
//   orbit (a model assumption, roughly the way real launch tables fall).
// What the model leaves out is said on the page. Pure functions are exported and tested in tests/satellitesim.test.mjs. Saving: sims.js.

import * as THREE from "three";
import { el, button, part } from "./alphaplay.js";
import { stage3d, numText, toLog, fromLog } from "./sim3d.js";
import { EARTH_KM, SIDEREAL_DAY_S, DEFAULT_DESIGN, CHALLENGES, periodS, sunSyncDeg, clean, analyse, checks } from "./satellite-model.js";
export * from "./satellite-model.js";

const TEXT = {
  en: {
    title: "Satellite Designer",
    challenges: "Missions",
    ch: {
      leo: ["Map the Earth", "A camera satellite in a low orbit, 400 to 900 km up."],
      polar: ["Pole to pole", "Camera and instrument in a sun-synchronous orbit between 600 and 800 km: the same time of day below it on every pass."],
      geo: ["Weather watch", "Stay above one spot of the equator: the geostationary orbit, 35,786 km up, with camera and radio."],
      nav: ["Navigation", "A radio satellite at about 20,200 km and 55° like the GPS ones."],
    },
    orbit: "The orbit",
    alt: "Height above the ground",
    inc: "Tilt of the orbit (inclination)",
    craft: "The satellite",
    area: "Solar panels",
    battery: "Battery",
    inst: "Instruments",
    camera: "Camera",
    comms: "Radio",
    science: "Science instrument",
    reads: "What it means",
    period: "One orbit takes",
    speed: "Speed",
    eclipse: "Longest time in the Earth's shadow per orbit",
    power: "Power from the panels",
    needPower: "needed (also to charge the battery)",
    needBattery: "Battery needed for the shadow",
    mass: "Mass",
    limit: "A middle-class launcher carries up to",
    sun: "in sunlight",
    shadow: "in the Earth's shadow",
    check: "Check the mission",
    verdictOk: "Mission accomplished: the satellite does what it was built for.",
    verdictNo: "Not yet: see the lines that are marked.",
    rows: { alt: "Orbit height", inc: "Orbit tilt", sun: "Sun-synchronous tilt (right to ±1°, here %s°)", camera: "Camera on board", comms: "Radio on board", science: "Science instrument on board", power: "Panels give enough power", battery: "Battery lasts through the shadow", mass: "Light enough for the launcher" },
    saveTitle: "Save",
    saveName: "Name of the design",
    save: "Save",
    load: "Load",
    del: "Delete",
    none: "Nothing saved yet.",
    saved: "Designs and finished missions are kept in this browser, and with your account if you have one.",
    why: "How it is worked out",
    whyText: [
      "The speed in a circular orbit is √(GM / r), the time of one orbit 2π √(r³ / GM). The higher the satellite, the slower it moves and the longer it takes: 90 minutes at 400 km, 24 hours at 35,786 km.",
      "In the shadow of the Earth the panels give nothing, so the battery must carry the satellite through it. In a low orbit that is a third of every orbit; in the geostationary orbit it is at most about 70 minutes a day, for a few weeks around the equinoxes.",
      "A sun-synchronous orbit is tilted a little more than 90°, so that the bulge of the Earth turns the orbit once a year, as fast as the Earth goes round the Sun.",
    ],
    left: "Left out: the drag of the thin air in a low orbit, the engine to hold the position, the heat, the radiation, the ground stations, and the flight up. The numbers of the panels, the battery and the launcher are assumptions for a small satellite.",
    sources: "Sources: NASA (Earth fact sheet; SORCE, 1,361 W/m²; geostationary orbit), IERS (GM of the Earth), gps.gov (GPS orbit). The panel, battery and launcher numbers are model assumptions.",
    hint: "Drag to turn the view, scroll or pinch to zoom.",
  },
  de: {
    title: "Satelliten-Werkstatt",
    challenges: "Missionen",
    ch: {
      leo: ["Die Erde kartieren", "Ein Kamerasatellit in einer niedrigen Bahn, 400 bis 900 km hoch."],
      polar: ["Von Pol zu Pol", "Kamera und Instrument in einer sonnensynchronen Bahn zwischen 600 und 800 km: Unter ihm ist bei jedem Überflug dieselbe Uhrzeit."],
      geo: ["Wetterwache", "Über einem Punkt des Äquators bleiben: die geostationäre Bahn, 35.786 km hoch, mit Kamera und Funk."],
      nav: ["Navigation", "Ein Funksatellit in etwa 20.200 km Höhe und 55° wie die GPS-Satelliten."],
    },
    orbit: "Die Bahn",
    alt: "Höhe über dem Boden",
    inc: "Neigung der Bahn (Inklination)",
    craft: "Der Satellit",
    area: "Solarzellen",
    battery: "Batterie",
    inst: "Instrumente",
    camera: "Kamera",
    comms: "Funk",
    science: "Wissenschaftliches Instrument",
    reads: "Was das bedeutet",
    period: "Ein Umlauf dauert",
    speed: "Geschwindigkeit",
    eclipse: "Längste Zeit im Erdschatten pro Umlauf",
    power: "Leistung der Solarzellen",
    needPower: "nötig (auch zum Laden der Batterie)",
    needBattery: "Batterie nötig für den Schatten",
    mass: "Masse",
    limit: "Eine Rakete der mittleren Klasse trägt bis zu",
    sun: "im Sonnenlicht",
    shadow: "im Erdschatten",
    check: "Mission prüfen",
    verdictOk: "Mission geschafft: Der Satellit tut, wofür er gebaut ist.",
    verdictNo: "Noch nicht: Sieh dir die markierten Zeilen an.",
    rows: { alt: "Bahnhöhe", inc: "Bahnneigung", sun: "Sonnensynchrone Neigung (richtig auf ±1°, hier %s°)", camera: "Kamera an Bord", comms: "Funk an Bord", science: "Wissenschaftliches Instrument an Bord", power: "Solarzellen liefern genug Strom", battery: "Batterie hält durch den Schatten", mass: "Leicht genug für die Rakete" },
    saveTitle: "Speichern",
    saveName: "Name des Entwurfs",
    save: "Speichern",
    load: "Laden",
    del: "Löschen",
    none: "Noch nichts gespeichert.",
    saved: "Entwürfe und geschaffte Missionen bleiben in diesem Browser gespeichert, und mit deinem Konto, wenn du eines hast.",
    why: "So wird gerechnet",
    whyText: [
      "Die Geschwindigkeit in einer Kreisbahn ist √(GM / r), die Zeit eines Umlaufs 2π √(r³ / GM). Je höher der Satellit, desto langsamer fliegt er und desto länger dauert ein Umlauf: 90 Minuten bei 400 km, 24 Stunden bei 35.786 km.",
      "Im Schatten der Erde geben die Solarzellen nichts, die Batterie muss den Satelliten also hindurchtragen. In einer niedrigen Bahn ist das ein Drittel jedes Umlaufs; in der geostationären Bahn höchstens etwa 70 Minuten am Tag, einige Wochen rund um die Tagundnachtgleichen.",
      "Eine sonnensynchrone Bahn ist etwas mehr als 90° geneigt, damit die Abplattung der Erde die Bahn einmal im Jahr dreht, so schnell, wie die Erde um die Sonne läuft.",
    ],
    left: "Nicht enthalten: der Luftwiderstand in niedriger Bahn, das Triebwerk zum Halten der Position, die Wärme, die Strahlung, die Bodenstationen und der Flug nach oben. Die Zahlen für Solarzellen, Batterie und Rakete sind Annahmen für einen kleinen Satelliten.",
    sources: "Quellen: NASA (Erd-Datenblatt; SORCE, 1.361 W/m²; geostationäre Bahn), IERS (GM der Erde), gps.gov (GPS-Bahn). Die Zahlen für Solarzellen, Batterie und Rakete sind Modellannahmen.",
    hint: "Ziehen dreht die Ansicht, Scrollen oder Zwei-Finger-Zoom vergrößert.",
  },
  ja: {
    title: "人工衛星工房",
    challenges: "ミッション",
    ch: {
      leo: ["地球の地図を作る", "高度400〜900kmの低い軌道のカメラ衛星。"],
      polar: ["極から極へ", "高度600〜800kmの太陽同期軌道で、カメラと観測機器を積む。通過のたびに真下の現地時刻が同じになる。"],
      geo: ["天気の見張り", "赤道上の一点の上にとどまる：高度35,786kmの静止軌道で、カメラと無線を積む。"],
      nav: ["ナビゲーション", "GPS衛星のように、高度約20,200km、傾き55°の無線衛星。"],
    },
    orbit: "軌道",
    alt: "地表からの高さ",
    inc: "軌道の傾き（軌道傾斜角）",
    craft: "衛星",
    area: "太陽電池パネル",
    battery: "バッテリー",
    inst: "機器",
    camera: "カメラ",
    comms: "無線",
    science: "科学観測機器",
    reads: "何を意味するか",
    period: "1周にかかる時間",
    speed: "速さ",
    eclipse: "1周のうち地球の影に入る最長の時間",
    power: "パネルの発電量",
    needPower: "必要（バッテリーの充電も含む）",
    needBattery: "影の間に必要なバッテリー",
    mass: "質量",
    limit: "中型ロケットが運べるのは最大",
    sun: "日なた",
    shadow: "地球の影の中",
    check: "ミッションを確かめる",
    verdictOk: "ミッション成功：衛星は目的どおりに働きます。",
    verdictNo: "まだです：印のついた行を見てください。",
    rows: { alt: "軌道の高さ", inc: "軌道の傾き", sun: "太陽同期の傾き（±1°で正解、ここでは%s°）", camera: "カメラを搭載", comms: "無線を搭載", science: "科学観測機器を搭載", power: "パネルの電力が足りる", battery: "バッテリーが影の間もつ", mass: "ロケットに積めるほど軽い" },
    saveTitle: "保存",
    saveName: "設計の名前",
    save: "保存",
    load: "読み込む",
    del: "削除",
    none: "まだ何も保存されていません。",
    saved: "設計と達成したミッションはこのブラウザに保存され、アカウントがあればアカウントにも保存されます。",
    why: "計算のしかた",
    whyText: [
      "円軌道の速さは√(GM / r)、1周の時間は2π√(r³ / GM)です。衛星が高いほど遅く飛び、1周が長くなります：高度400kmで90分、35,786kmで24時間。",
      "地球の影の中では太陽電池は発電しないので、バッテリーが衛星を支えます。低い軌道では1周の3分の1、静止軌道では春分と秋分の前後の数週間、1日に最大約70分です。",
      "太陽同期軌道は90°より少し傾いています。地球のふくらみで軌道が年に1回転し、地球が太陽のまわりを回る速さと同じになります。",
    ],
    left: "含まれないもの：低い軌道の薄い空気の抵抗、位置を保つエンジン、熱、放射線、地上局、打ち上げの飛行。パネル、バッテリー、ロケットの数字は小さな衛星についての仮定です。",
    sources: "出典：NASA（地球のデータシート、SORCE 1,361 W/m²、静止軌道）、IERS（地球のGM）、gps.gov（GPS軌道）。パネル、バッテリー、ロケットの数字はモデルの仮定です。",
    hint: "ドラッグで向きを変え、スクロールやピンチで拡大します。",
  },
  bg: {
    title: "Работилница за спътници",
    challenges: "Мисии",
    ch: {
      leo: ["Карта на Земята", "Спътник с камера в ниска орбита, на 400 до 900 км височина."],
      polar: ["От полюс до полюс", "Камера и уред в слънчево-синхронна орбита между 600 и 800 км: при всяко прелитане под него е един и същ часът."],
      geo: ["Следене на времето", "Да остане над една точка от екватора: геостационарната орбита, на 35 786 км, с камера и радио."],
      nav: ["Навигация", "Радиоспътник на около 20 200 км и 55°, като спътниците на GPS."],
    },
    orbit: "Орбитата",
    alt: "Височина над земята",
    inc: "Наклон на орбитата (инклинация)",
    craft: "Спътникът",
    area: "Слънчеви панели",
    battery: "Батерия",
    inst: "Уреди",
    camera: "Камера",
    comms: "Радио",
    science: "Научен уред",
    reads: "Какво означава",
    period: "Един оборот трае",
    speed: "Скорост",
    eclipse: "Най-дълго време в сянката на Земята за оборот",
    power: "Мощност на панелите",
    needPower: "необходима (и за зареждане на батерията)",
    needBattery: "Нужна батерия за сянката",
    mass: "Маса",
    limit: "Ракета от среден клас носи до",
    sun: "на слънце",
    shadow: "в сянката на Земята",
    check: "Провери мисията",
    verdictOk: "Мисията е изпълнена: спътникът прави това, за което е построен.",
    verdictNo: "Още не: виж белязаните редове.",
    rows: { alt: "Височина на орбитата", inc: "Наклон на орбитата", sun: "Слънчево-синхронен наклон (вярно до ±1°, тук %s°)", camera: "Камера на борда", comms: "Радио на борда", science: "Научен уред на борда", power: "Панелите дават достатъчно ток", battery: "Батерията издържа през сянката", mass: "Достатъчно лек за ракетата" },
    saveTitle: "Запазване",
    saveName: "Име на проекта",
    save: "Запази",
    load: "Зареди",
    del: "Изтрий",
    none: "Още нищо не е запазено.",
    saved: "Проектите и изпълнените мисии се пазят в този браузър и в профила ти, ако имаш такъв.",
    why: "Как се пресмята",
    whyText: [
      "Скоростта в кръгова орбита е √(GM / r), времето за един оборот е 2π √(r³ / GM). Колкото по-високо е спътникът, толкова по-бавно се движи и толкова по-дълъг е оборотът: 90 минути на 400 км, 24 часа на 35 786 км.",
      "В сянката на Земята панелите не дават нищо и батерията трябва да поеме спътника. В ниска орбита това е една трета от всеки оборот; в геостационарната най-много около 70 минути на ден, няколко седмици около равноденствията.",
      "Слънчево-синхронната орбита е наклонена малко повече от 90°, за да я завърти изпъкналостта на Земята веднъж в годината, толкова бързо, колкото Земята обикаля Слънцето.",
    ],
    left: "Пропуснато: съпротивлението на тънкия въздух в ниска орбита, двигателят за задържане на мястото, топлината, радиацията, наземните станции и полетът нагоре. Числата за панелите, батерията и ракетата са допускания за малък спътник.",
    sources: "Източници: НАСА (таблица за Земята; SORCE, 1361 W/m²; геостационарна орбита), IERS (GM на Земята), gps.gov (орбита на GPS). Числата за панелите, батерията и ракетата са допускания на модела.",
    hint: "Влачи, за да завъртиш изгледа; скрол или щипване за мащаб.",
  },
};
export const textOf = (lang) => TEXT[lang] ?? TEXT.en;

const MAX_PROJECTS = 20;
const slider = (min, max, step, value, text) => {
  const s = el("input");
  s.type = "range";
  s.min = String(min);
  s.max = String(max);
  s.step = String(step);
  s.value = String(value);
  s.className = "sun-slider";
  s.setAttribute("aria-label", text);
  return s;
};

// the model of the satellite in the picture: a body with two wings of solar panels, as big as the area says
function satelliteModel(design) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1.4), new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.6, roughness: 0.4 }));
  g.add(body);
  const wing = Math.sqrt(design.areaM2 / 2); // one wing is a square-ish panel of half the area
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x1c3a8a, metalness: 0.3, roughness: 0.35, emissive: 0x0a1a44 });
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(wing * 1.4, 0.05, wing * 0.9), panelMat);
    p.position.x = side * (0.5 + wing * 0.7 + 0.15);
    g.add(p);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3), new THREE.MeshStandardMaterial({ color: 0x888888 }));
    arm.rotation.z = Math.PI / 2;
    arm.position.x = side * 0.65;
    g.add(arm);
  }
  if (design.camera) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.5, 16), new THREE.MeshStandardMaterial({ color: 0x20242c }));
    lens.position.set(0, -0.7, 0);
    g.add(lens);
  }
  if (design.comms) {
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, side: THREE.DoubleSide }));
    dish.position.set(0, 0.7, 0.2);
    g.add(dish);
  }
  if (design.science) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1), new THREE.MeshStandardMaterial({ color: 0xffb347 }));
    mast.position.set(0.3, 0, 1.2);
    mast.rotation.x = Math.PI / 2;
    g.add(mast);
  }
  return g;
}

// store: { get() -> { last, projects, done }, set(mutate) }
// hooks (the workshop on the island, workshop3d.js): change(design, analysis) after every change, check(ok) after the mission check
export function satelliteWidget(lang, store, hooks = {}) {
  const tx = textOf(lang);
  const nf = (v, d = 0) => numText(lang, v, d);
  let design = clean(store.get().last ?? DEFAULT_DESIGN);
  let challenge = CHALLENGES.find((c) => !store.get().done?.[c.id]) ?? CHALLENGES[0];
  const root = el("div", "sun-play rocket-sim sat-sim");

  // the picture
  const view = stage3d({ height: 300, label: tx.title });
  const scene = view.scene;
  const SUN = new THREE.Vector3(0.8, 0.25, 0.55).normalize();
  const light = new THREE.DirectionalLight(0xffffff, 3.2);
  light.position.copy(SUN).multiplyScalar(50);
  scene.add(light, new THREE.AmbientLight(0x223355, 0.5));
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 }));
  new THREE.TextureLoader().load("textures/earth_day.jpg", (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    earth.material.map = t;
    earth.material.needsUpdate = true;
  });
  scene.add(earth);
  const starPos = new Float32Array(900);
  for (let i = 0; i < 300; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(400);
    starPos.set([v.x, v.y, v.z], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.2, sizeAttenuation: false })));
  const orbitLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x9fe8ff }));
  scene.add(orbitLine);
  let sat = new THREE.Group();
  scene.add(sat);
  let simT = 0;
  let shadowNow = false;
  const stateOut = el("p", "sat-state");

  const orbitPos = (a, theta, inc) => new THREE.Vector3(a * Math.cos(theta), a * Math.sin(theta) * Math.sin(inc), a * Math.sin(theta) * Math.cos(inc));
  const rebuildSat = () => {
    scene.remove(sat);
    sat = satelliteModel(design);
    const a = 1 + design.altKm / EARTH_KM;
    // a soft marker round it, so that it can be found also in the shadow and from far away
    sat.add(new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.35, depthWrite: false })));
    sat.scale.setScalar(Math.max(0.03, a * 0.05));
    scene.add(sat);
  };
  const rebuildOrbit = () => {
    const a = 1 + design.altKm / EARTH_KM;
    const inc = (design.incDeg * Math.PI) / 180;
    const pts = [];
    for (let i = 0; i <= 180; i++) pts.push(orbitPos(a, (i / 180) * Math.PI * 2, inc));
    orbitLine.geometry.dispose();
    orbitLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    // look at the orbit from the side of its plane, a little tilted, so that it shows as an ellipse round the Earth
    const e1 = new THREE.Vector3(1, 0, 0);
    const e2 = new THREE.Vector3(0, Math.sin(inc), Math.cos(inc));
    const normal = new THREE.Vector3().crossVectors(e1, e2);
    const dir = normal.clone().multiplyScalar(1.0).addScaledVector(e1, 0.55).addScaledVector(e2, 0.25).normalize();
    view.camera.position.copy(dir.multiplyScalar(Math.max(2.8, a * 2.6)));
    view.controls.target.set(0, 0, 0);
    view.controls.maxDistance = 200;
    view.controls.minDistance = 1.3;
  };
  view.onFrame((dt) => {
    const a = 1 + design.altKm / EARTH_KM;
    const inc = (design.incDeg * Math.PI) / 180;
    const T = periodS(design.altKm);
    simT += dt * (T / 12); // one orbit in 12 seconds, the Earth turns with the real ratio
    earth.rotation.y = (simT * 2 * Math.PI) / SIDEREAL_DAY_S;
    const p = orbitPos(a, (simT * 2 * Math.PI) / T, inc);
    sat.position.copy(p);
    sat.lookAt(0, 0, 0);
    const along = p.dot(SUN);
    const inShadow = along < 0 && p.clone().addScaledVector(SUN, -along).length() < 1;
    if (inShadow !== shadowNow) {
      shadowNow = inShadow;
      stateOut.textContent = shadowNow ? `🌑 ${tx.shadow}` : `☀ ${tx.sun}`;
    }
  });
  stateOut.textContent = `☀ ${tx.sun}`;

  // the missions
  const chPart = part(tx.challenges);
  const chRow = el("div", "rocket-challenges");
  const goal = el("p", "hint");
  const checkList = el("ul", "sat-checks");
  const verdictOut = el("p", "rocket-verdict");
  const drawChallenges = () => {
    chRow.replaceChildren(
      ...CHALLENGES.map((c) => {
        const done = store.get().done?.[c.id];
        const b = button(`sun-layer${c === challenge ? " on" : ""}`, `${done ? "✓ " : ""}${tx.ch[c.id][0]}`, () => {
          challenge = c;
          verdictOut.textContent = "";
          drawChallenges();
          readout();
        });
        return b;
      })
    );
    goal.textContent = tx.ch[challenge.id][1];
  };
  chPart.append(chRow, goal);

  // the controls
  const buildPart = part(tx.orbit);
  const altIn = slider(0, 1000, 1, toLog(design.altKm, 300, 40000), tx.alt);
  const incIn = slider(0, 110, 1, design.incDeg, tx.inc);
  const areaIn = slider(0, 1000, 1, toLog(design.areaM2, 0.2, 40), tx.area);
  const batIn = slider(0, 1000, 1, toLog(design.batteryWh, 20, 8000), tx.battery);
  const altOut = el("p", "hint");
  const incOut = el("p", "hint");
  const areaOut = el("p", "hint");
  const batOut = el("p", "hint");
  const instRow = el("div", "sat-inst");
  const box = (key) => {
    const label = el("label", "sat-box");
    const c = el("input");
    c.type = "checkbox";
    c.checked = !!design[key];
    c.addEventListener("change", () => {
      design[key] = c.checked;
      changed(true);
    });
    label.append(c, " ", tx[key]);
    return label;
  };
  instRow.append(box("camera"), box("comms"), box("science"));
  const readsOut = el("div", "rocket-numbers");
  const shape = () => {
    design.altKm = Math.round(fromLog(+altIn.value, 300, 40000) / 10) * 10;
    design.incDeg = +incIn.value;
    design.areaM2 = Math.round(fromLog(+areaIn.value, 0.2, 40) * 10) / 10;
    design.batteryWh = Math.round(fromLog(+batIn.value, 20, 8000) / 10) * 10;
  };
  const readout = () => {
    const r = analyse(design);
    altOut.textContent = `${tx.alt}: ${nf(design.altKm)} km`;
    incOut.textContent = `${tx.inc}: ${design.incDeg}°`;
    areaOut.textContent = `${tx.area}: ${nf(design.areaM2, 1)} m²`;
    batOut.textContent = `${tx.battery}: ${nf(design.batteryWh)} Wh`;
    const hrs = r.period / 3600;
    readsOut.replaceChildren(
      el("p", "", `${tx.period}: ${hrs >= 2 ? `${nf(hrs, 1)} h` : `${nf(r.period / 60)} min`} · ${tx.speed}: ${nf(r.speed / 1000, 2)} km/s`),
      el("p", "", `${tx.eclipse}: ${nf(r.eclipseS / 60)} min (${nf(r.share * 100)} %)`),
      el("p", r.powerOk ? "" : "rocket-warn", `${tx.power}: ${nf(r.generationW)} W · ${nf(r.neededGenW)} W ${tx.needPower}`),
      el("p", r.batteryOk ? "" : "rocket-warn", `${tx.battery}: ${nf(design.batteryWh)} Wh · ${nf(r.batteryNeedWh)} Wh ${tx.needBattery.toLowerCase()}`),
      el("p", r.massOk ? "" : "rocket-warn", `${tx.mass}: ${nf(r.massKg)} kg · ${tx.limit} ${nf(r.limitKg)} kg`)
    );
    hooks.change?.(structuredClone(design), r);
  };
  const changed = (rebuild) => {
    shape();
    if (rebuild) rebuildSat();
    readout();
  };
  altIn.addEventListener("input", () => {
    shape();
    rebuildOrbit();
    rebuildSat();
    readout();
  });
  incIn.addEventListener("input", () => {
    shape();
    rebuildOrbit();
    readout();
  });
  areaIn.addEventListener("input", () => changed(true));
  batIn.addEventListener("input", () => changed(false));

  const checkBtn = button("uni-primary", tx.check, () => {
    const list = checks(design, challenge);
    const sync = sunSyncDeg(design.altKm);
    checkList.replaceChildren(
      ...list.map((c) => {
        const text = c.id === "sun" ? tx.rows.sun.replace("%s", sync == null ? "–" : nf(sync, 1)) : tx.rows[c.id];
        return el("li", c.ok ? "sat-ok" : "sat-no", `${c.ok ? "✓" : "✗"} ${text}`);
      })
    );
    const ok = list.every((c) => c.ok);
    verdictOut.textContent = ok ? tx.verdictOk : tx.verdictNo;
    hooks.check?.(ok, verdictOut.textContent);
    store.set((s) => (s.last = structuredClone(design)));
    if (ok)
      store.set((s) => {
        s.done ??= {};
        s.done[challenge.id] ??= Date.now();
      });
    drawChallenges();
  });

  const why = el("details", "rocket-why");
  why.append(el("summary", "", tx.why), ...tx.whyText.map((l) => el("p", "", l)));
  buildPart.append(view.canvas, stateOut, el("p", "hint", tx.hint), altIn, altOut, incIn, incOut, el("h4", "", tx.craft), areaIn, areaOut, batIn, batOut, el("h4", "", tx.inst), instRow, el("h4", "", tx.reads), readsOut, checkBtn, verdictOut, checkList, why, el("p", "hint", tx.left));

  // saving
  const savePart = part(tx.saveTitle);
  const list = el("div", "rocket-list");
  const name = el("input");
  name.type = "text";
  name.maxLength = 40;
  name.placeholder = tx.saveName;
  name.setAttribute("aria-label", tx.saveName);
  const syncControls = () => {
    altIn.value = String(toLog(design.altKm, 300, 40000));
    incIn.value = String(design.incDeg);
    areaIn.value = String(toLog(design.areaM2, 0.2, 40));
    batIn.value = String(toLog(design.batteryWh, 20, 8000));
    const boxes = instRow.querySelectorAll("input");
    ["camera", "comms", "science"].forEach((k, i) => (boxes[i].checked = design[k]));
  };
  const drawList = () => {
    const projects = store.get().projects ?? [];
    list.replaceChildren(
      ...(projects.length
        ? projects.map((p) => {
            const row = el("div", "rocket-row");
            row.append(
              el("span", "", `${p.name} · ${nf(clean(p.design).altKm)} km`),
              button("uni-link", tx.load, () => {
                design = clean(p.design);
                syncControls();
                rebuildOrbit();
                rebuildSat();
                readout();
              }),
              button("uni-link", tx.del, () => {
                store.set((s) => (s.projects = (s.projects ?? []).filter((x) => x.id !== p.id)));
                drawList();
              })
            );
            return row;
          })
        : [el("p", "hint", tx.none)])
    );
  };
  const saveRow = el("div", "uni-actions");
  saveRow.append(
    name,
    button("uni-primary", tx.save, () => {
      const label = name.value.trim().slice(0, 40) || `${tx.title} ${(store.get().projects?.length ?? 0) + 1}`;
      store.set((s) => {
        s.projects = [{ id: `s${Date.now().toString(36)}`, name: label, t: Date.now(), design: structuredClone(design) }, ...(s.projects ?? [])].slice(0, MAX_PROJECTS);
      });
      name.value = "";
      drawList();
    })
  );
  savePart.append(saveRow, list, el("p", "hint", tx.saved));

  rebuildOrbit();
  rebuildSat();
  drawChallenges();
  readout();
  drawList();
  root.append(chPart, buildPart, savePart, el("p", "hint", tx.sources));
  return root;
}
