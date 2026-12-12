// Simulation "Mars Rover Engineer": design a rover (wheels, power, instruments) and send it over a stretch of Martian ground in 3D. It either
// reaches the goal in time or gets stuck, and the page says why. The numbers are real where NASA gives them and simple model assumptions where
// it does not; a rover is a lot more than this, and the page says what is left out.
//
// Real values (NASA, checked 11 December 2026):
// - Gravity at the surface of Mars: 3.71 m/s² (NASA Mars fact sheet).
// - Curiosity: 899 kg, six wheels of 50 cm across, able to roll over obstacles of about 65 cm, a top speed on flat ground of about 4 cm/s, an
//   MMRTG that gives about 110 W of power (mars.nasa.gov, Curiosity rover facts; MMRTG mass about 45 kg, NASA RPS).
// - Perseverance: 1,025 kg (the heaviest the sky crane has landed; mars.nasa.gov).
// - Spirit and Opportunity: solar panels of about 1.3 m², with up to 140 W for about four hours a sol (mars.nasa.gov, MER).
// - A sol, a day on Mars, lasts 24 h 39 min 35 s (24.66 hours).
// Model assumptions, to make a design problem of it: a bus (frame, computer, radio, heating) of 80 kg using 600 Wh a sol; solar panels 4 kg per
// m² and 350 Wh per m² and sol (less than the best days, for the dust); wheels 0.2 kg per cm of diameter each; a rover with six wheels (rocker
// bogie) climbs obstacles of 1.3 times the wheel diameter, one with four 0.8 times (Curiosity: 65 cm for a 50 cm wheel); the steepest slope
// it can climb is 15° + 0.2° per cm of wheel + 5° for six wheels; the speed is 4 cm/s for a 50 cm wheel and in proportion to the wheel; the
// driving power 60 W + mass · g · (0.25 + sin of the slope) · speed / 0.3; at most one hour of driving a sol (the rover must stop to look
// and to send). The landing system takes up to 1,100 kg.
// Pure functions are exported and tested in tests/roversim.test.mjs. Saving: sims.js.

import * as THREE from "three";
import { el, button, part } from "./alphaplay.js";
import { stage3d, numText } from "./sim3d.js";
import { LANDING_KG, DEFAULT_DESIGN, CHALLENGES, clean, analyse, run } from "./rover-model.js";
export * from "./rover-model.js";

const TEXT = {
  en: {
    title: "Mars Rover Engineer",
    challenges: "Missions",
    ch: {
      crater: ["Crater floor", "300 m over fairly flat ground with small rocks. A camera is enough. 6 sols."],
      plain: ["The rocky plain", "900 m with bigger rocks; the camera and a spectrometer to read the rocks. 12 sols."],
      hill: ["Up the hill", "500 m up a steep slope of 22°, with a camera and a robot arm. 10 sols."],
      drill: ["Drill site", "700 m over rough ground to a place where the rover drills a sample (camera, arm and drill). 12 sols."],
    },
    design: "The rover",
    wheelCm: "Wheel diameter",
    wheels: "Wheels",
    power: "Power",
    solar: "Solar panels",
    rtg: "Nuclear battery (RTG)",
    area: "Panel area",
    inst: "Instruments",
    camera: "Camera",
    spectrometer: "Spectrometer",
    arm: "Robot arm",
    drill: "Drill",
    reads: "What it means",
    mass: "Mass",
    obstacle: "Highest rock it can roll over",
    slope: "Steepest slope it can climb",
    energy: "Energy per sol",
    forDriving: "left for driving",
    speed: "Speed",
    perSol: "Distance in a sol",
    sols: "Sols for the mission",
    go: "Send the rover",
    again: "Again",
    verdictOk: "Mission accomplished: the rover reaches the goal in time.",
    verdictNo: "Not yet: see the lines that are marked.",
    stuckAt: "The rover is stuck.",
    rows: { camera: "Camera on board", spectrometer: "Spectrometer on board", arm: "Robot arm on board", drill: "Drill on board", obstacle: "Wheels big enough for the rocks", slope: "Wheels grip on the slope", power: "Enough energy to drive", time: "In time", mass: "Light enough for the landing system (1,100 kg)" },
    notToScale: "The rover and the rocks are drawn bigger than the ground; the slope is true.",
    hint: "Drag to turn the view, scroll or pinch to zoom.",
    saveTitle: "Save",
    saveName: "Name of the design",
    save: "Save",
    load: "Load",
    del: "Delete",
    none: "Nothing saved yet.",
    saved: "Designs and finished missions are kept in this browser, and with your account if you have one.",
    why: "How it is worked out",
    whyText: [
      "Bigger wheels roll over bigger rocks and drive faster, but they weigh more. Six wheels on a rocker-bogie frame climb better than four; Curiosity's 50 cm wheels roll over rocks of about 65 cm.",
      "A rover has to make its own power. Solar panels give less on a dusty day and nothing at night. A nuclear battery (RTG) gives about 110 W day and night, as on Curiosity and Perseverance, but weighs 45 kg.",
      "Everything the rover carries uses energy every sol, even when it is not used. What is left after the heating, the computer and the instruments is what it can spend on driving, and it can drive for at most an hour a sol.",
    ],
    left: "Left out: the dust on the panels over time, the cold nights and seasons, the slipping of wheels in sand, the radio link to the Earth, the landing and the delay of the commands. The numbers of the bus, the panels and the speed are model assumptions.",
    sources: "Sources: NASA (Mars fact sheet, 3.71 m/s²; Curiosity, Perseverance, Spirit and Opportunity facts at mars.nasa.gov; RPS). The rest are model assumptions.",
  },
  de: {
    title: "Mars-Rover",
    challenges: "Missionen",
    ch: {
      crater: ["Kraterboden", "300 m über ziemlich ebenen Boden mit kleinen Steinen. Eine Kamera genügt. 6 Sol."],
      plain: ["Die steinige Ebene", "900 m mit größeren Steinen; Kamera und Spektrometer, um die Steine zu untersuchen. 12 Sol."],
      hill: ["Den Hügel hinauf", "500 m einen steilen Hang von 22° hinauf, mit Kamera und Roboterarm. 10 Sol."],
      drill: ["Bohrstelle", "700 m über rauen Boden zu einem Ort, an dem der Rover eine Probe bohrt (Kamera, Arm und Bohrer). 12 Sol."],
    },
    design: "Der Rover",
    wheelCm: "Raddurchmesser",
    wheels: "Räder",
    power: "Energie",
    solar: "Solarzellen",
    rtg: "Atombatterie (RTG)",
    area: "Fläche der Solarzellen",
    inst: "Instrumente",
    camera: "Kamera",
    spectrometer: "Spektrometer",
    arm: "Roboterarm",
    drill: "Bohrer",
    reads: "Was das bedeutet",
    mass: "Masse",
    obstacle: "Höchster Stein, über den er rollt",
    slope: "Steilster Hang, den er schafft",
    energy: "Energie pro Sol",
    forDriving: "bleiben zum Fahren",
    speed: "Geschwindigkeit",
    perSol: "Strecke an einem Sol",
    sols: "Sol für die Mission",
    go: "Rover losschicken",
    again: "Nochmal",
    verdictOk: "Mission geschafft: Der Rover erreicht das Ziel rechtzeitig.",
    verdictNo: "Noch nicht: Sieh dir die markierten Zeilen an.",
    stuckAt: "Der Rover steckt fest.",
    rows: { camera: "Kamera an Bord", spectrometer: "Spektrometer an Bord", arm: "Roboterarm an Bord", drill: "Bohrer an Bord", obstacle: "Räder groß genug für die Steine", slope: "Räder greifen am Hang", power: "Genug Energie zum Fahren", time: "Rechtzeitig", mass: "Leicht genug für das Landesystem (1.100 kg)" },
    notToScale: "Rover und Steine sind größer gezeichnet als der Boden; die Neigung stimmt.",
    hint: "Ziehen dreht die Ansicht, Scrollen oder Zwei-Finger-Zoom vergrößert.",
    saveTitle: "Speichern",
    saveName: "Name des Entwurfs",
    save: "Speichern",
    load: "Laden",
    del: "Löschen",
    none: "Noch nichts gespeichert.",
    saved: "Entwürfe und geschaffte Missionen bleiben in diesem Browser gespeichert, und mit deinem Konto, wenn du eines hast.",
    why: "So wird gerechnet",
    whyText: [
      "Größere Räder rollen über größere Steine und fahren schneller, wiegen aber mehr. Sechs Räder an einem Wipp-Fahrwerk (Rocker-Bogie) klettern besser als vier; Curiositys Räder von 50 cm rollen über Steine von etwa 65 cm.",
      "Ein Rover muss seinen Strom selbst machen. Solarzellen geben an einem staubigen Tag weniger und nachts nichts. Eine Atombatterie (RTG) gibt Tag und Nacht etwa 110 W, wie bei Curiosity und Perseverance, wiegt aber 45 kg.",
      "Alles, was der Rover mitführt, braucht in jedem Sol Energie, auch wenn es nicht benutzt wird. Was nach Heizung, Computer und Instrumenten übrig bleibt, kann er zum Fahren ausgeben, und er kann höchstens eine Stunde pro Sol fahren.",
    ],
    left: "Nicht enthalten: der Staub auf den Zellen im Lauf der Zeit, die kalten Nächte und Jahreszeiten, das Durchdrehen der Räder im Sand, die Funkverbindung zur Erde, die Landung und die Verzögerung der Befehle. Die Zahlen für Grundausstattung, Zellen und Geschwindigkeit sind Modellannahmen.",
    sources: "Quellen: NASA (Mars-Datenblatt, 3,71 m/s²; Fakten zu Curiosity, Perseverance, Spirit und Opportunity auf mars.nasa.gov; RPS). Der Rest sind Modellannahmen.",
  },
  ja: {
    title: "火星探査車",
    challenges: "ミッション",
    ch: {
      crater: ["クレーターの底", "小さな石のあるほぼ平らな地面を300m。カメラで十分。6ソル。"],
      plain: ["石の多い平原", "大きな石のある900m。カメラと、石を調べる分光計。12ソル。"],
      hill: ["丘を登る", "傾き22°の急な坂を500m。カメラとロボットアーム。10ソル。"],
      drill: ["掘削地点", "荒れた地面を700m進み、サンプルを掘る場所へ（カメラ、アーム、ドリル）。12ソル。"],
    },
    design: "探査車",
    wheelCm: "車輪の直径",
    wheels: "車輪",
    power: "電力",
    solar: "太陽電池",
    rtg: "原子力電池（RTG）",
    area: "パネルの面積",
    inst: "機器",
    camera: "カメラ",
    spectrometer: "分光計",
    arm: "ロボットアーム",
    drill: "ドリル",
    reads: "何を意味するか",
    mass: "質量",
    obstacle: "乗り越えられる最大の石",
    slope: "登れる最大の傾き",
    energy: "1ソルあたりのエネルギー",
    forDriving: "走行に使える分",
    speed: "速さ",
    perSol: "1ソルで進む距離",
    sols: "ミッションに必要なソル",
    go: "探査車を送り出す",
    again: "もう一度",
    verdictOk: "ミッション成功：探査車は時間内にゴールに着きます。",
    verdictNo: "まだです：印のついた行を見てください。",
    stuckAt: "探査車が動けなくなりました。",
    rows: { camera: "カメラを搭載", spectrometer: "分光計を搭載", arm: "ロボットアームを搭載", drill: "ドリルを搭載", obstacle: "石を越えられる大きさの車輪", slope: "坂で車輪がかかる", power: "走るのに十分なエネルギー", time: "時間内", mass: "着陸システムに載る軽さ（1,100kg）" },
    notToScale: "探査車と石は地面より大きく描いています。坂の角度は正確です。",
    hint: "ドラッグで向きを変え、スクロールやピンチで拡大します。",
    saveTitle: "保存",
    saveName: "設計の名前",
    save: "保存",
    load: "読み込む",
    del: "削除",
    none: "まだ何も保存されていません。",
    saved: "設計と達成したミッションはこのブラウザに保存され、アカウントがあればアカウントにも保存されます。",
    why: "計算のしかた",
    whyText: [
      "大きな車輪はより大きな石を越え、速く走れますが、重くなります。ロッカーボギー式の6輪は4輪より登れます。キュリオシティの直径50cmの車輪は約65cmの石を越えます。",
      "探査車は自分で電力を作らなければなりません。太陽電池はほこりの多い日には少なく、夜はゼロです。原子力電池（RTG）は昼も夜も約110Wを出しますが、45kgあります。キュリオシティとパーサヴィアランスがこれです。",
      "積んでいるものは使わなくても毎ソルエネルギーを使います。暖房、コンピューター、機器を引いた残りが走行に使え、走れるのは1ソルに最大1時間です。",
    ],
    left: "含まれないもの：パネルに積もるほこり、寒い夜や季節、砂での車輪の空回り、地球との無線、着陸、指令の遅れ。基本装備、パネル、速さの数字はモデルの仮定です。",
    sources: "出典：NASA（火星のデータシート3.71 m/s²、mars.nasa.govのキュリオシティ、パーサヴィアランス、スピリット、オポチュニティの情報、RPS）。残りはモデルの仮定です。",
  },
  bg: {
    title: "Марсоход",
    challenges: "Мисии",
    ch: {
      crater: ["Дъно на кратер", "300 м по доста равна земя с малки камъни. Камерата стига. 6 сола."],
      plain: ["Каменистата равнина", "900 м с по-големи камъни; камера и спектрометър за камъните. 12 сола."],
      hill: ["Нагоре по хълма", "500 м по стръмен наклон от 22°, с камера и роботска ръка. 10 сола."],
      drill: ["Място за пробиване", "700 м по неравна земя до място, където роувърът пробива проба (камера, ръка и бургия). 12 сола."],
    },
    design: "Роувърът",
    wheelCm: "Диаметър на колелата",
    wheels: "Колела",
    power: "Енергия",
    solar: "Слънчеви панели",
    rtg: "Ядрена батерия (RTG)",
    area: "Площ на панелите",
    inst: "Уреди",
    camera: "Камера",
    spectrometer: "Спектрометър",
    arm: "Роботска ръка",
    drill: "Бургия",
    reads: "Какво означава",
    mass: "Маса",
    obstacle: "Най-висок камък, през който минава",
    slope: "Най-стръмен наклон, който изкачва",
    energy: "Енергия за сол",
    forDriving: "остават за каране",
    speed: "Скорост",
    perSol: "Разстояние за сол",
    sols: "Сола за мисията",
    go: "Изпрати роувъра",
    again: "Пак",
    verdictOk: "Мисията е изпълнена: роувърът стига целта навреме.",
    verdictNo: "Още не: виж белязаните редове.",
    stuckAt: "Роувърът заседна.",
    rows: { camera: "Камера на борда", spectrometer: "Спектрометър на борда", arm: "Роботска ръка на борда", drill: "Бургия на борда", obstacle: "Колела, достатъчно големи за камъните", slope: "Колелата държат на наклона", power: "Достатъчно енергия за каране", time: "Навреме", mass: "Достатъчно лек за системата за кацане (1100 кг)" },
    notToScale: "Роувърът и камъните са нарисувани по-големи от терена; наклонът е верен.",
    hint: "Влачи, за да завъртиш изгледа; скрол или щипване за мащаб.",
    saveTitle: "Запазване",
    saveName: "Име на проекта",
    save: "Запази",
    load: "Зареди",
    del: "Изтрий",
    none: "Още нищо не е запазено.",
    saved: "Проектите и изпълнените мисии се пазят в този браузър и в профила ти, ако имаш такъв.",
    why: "Как се пресмята",
    whyText: [
      "По-големите колела минават през по-големи камъни и карат по-бързо, но тежат повече. Шест колела на рамка „рокер-богий“ се катерят по-добре от четири; колелата на Curiosity от 50 см минават през камъни от около 65 см.",
      "Роувърът сам прави тока си. Слънчевите панели дават по-малко в прашен ден и нищо нощем. Ядрена батерия (RTG) дава около 110 W денем и нощем, както при Curiosity и Perseverance, но тежи 45 кг.",
      "Всичко, което роувърът носи, използва енергия всеки сол, дори когато не се ползва. Каквото остане след отоплението, компютъра и уредите, може да се похарчи за каране, а карането е най-много един час на сол.",
    ],
    left: "Пропуснато: праха по панелите с времето, студените нощи и сезоните, буксуването в пясък, радиовръзката със Земята, кацането и закъснението на командите. Числата за основата, панелите и скоростта са допускания на модела.",
    sources: "Източници: НАСА (таблица за Марс, 3,71 m/s²; факти за Curiosity, Perseverance, Spirit и Opportunity на mars.nasa.gov; RPS). Останалото са допускания на модела.",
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

// ---- the ground: a strip 60 units long (the way of the mission) with the true mean slope, craters and rocks
const LEN = 60;
const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const vnoise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return hash(i, j) * (1 - u) * (1 - v) + hash(i + 1, j) * u * (1 - v) + hash(i, j + 1) * (1 - u) * v + hash(i + 1, j + 1) * u * v;
};
const OBJ = 0.53; // units in the picture per metre of the rover and the rocks (they are drawn bigger than the ground)
const groundHeight = (x, z, ch) => {
  const rough = ch.slopeDeg > 15 ? 1.4 : ch.slopeDeg > 10 ? 1.0 : 0.6;
  return x * Math.tan((ch.slopeDeg * Math.PI) / 180) + (vnoise(x * 0.18, z * 0.18) - 0.5) * 2.2 * rough + (vnoise(x * 0.7, z * 0.7) - 0.5) * 0.35 * rough;
};

function buildGround(ch) {
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(LEN + 24, 36, 160, 48);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + LEN / 2, z = pos.getZ(i);
    const h = groundHeight(x, z, ch);
    pos.setY(i, h);
    pos.setX(i, x);
    const t = vnoise(x * 0.5, z * 0.5);
    const c = new THREE.Color().setRGB(0.62 + 0.18 * t, 0.3 + 0.12 * t, 0.17 + 0.08 * t);
    col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  group.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: false })));
  // rocks along the way; a few of the highest one the mission names stand in the path
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b4a38, roughness: 1, flatShading: true });
  for (let i = 0; i < 90; i++) {
    const x = 3 + hash(i, 1) * (LEN - 6);
    const z = (hash(i, 2) - 0.5) * 14;
    const hm = ch.obstacleM * (0.25 + 0.75 * hash(i, 3)) * (i % 18 === 0 ? 1 : 0.55);
    const s = hm * OBJ;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(s * 0.7, 0), rockMat);
    rock.scale.set(1.2, 1, 1);
    rock.rotation.set(hash(i, 4) * 3, hash(i, 5) * 3, 0);
    rock.position.set(x, groundHeight(x, z, ch) + s * 0.3, z);
    group.add(rock);
  }
  // the goal: a flag
  const gx = LEN - 2;
  const flag = new THREE.Group();
  flag.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), new THREE.MeshStandardMaterial({ color: 0xffffff })));
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), new THREE.MeshStandardMaterial({ color: 0x4fe38a, side: THREE.DoubleSide }));
  cloth.position.set(0.45, 0.95, 0);
  flag.add(cloth);
  flag.position.set(gx, groundHeight(gx, 0, ch) + 1.2, 0);
  group.add(flag);
  return group;
}

function roverModel(d) {
  const g = new THREE.Group();
  const u = (m) => m * OBJ; // metres of the rover into units of the picture
  const steel = new THREE.MeshStandardMaterial({ color: 0xd4d6da, metalness: 0.5, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.8 });
  const dia = d.wheelCm / 100;
  const clearance = Math.max(dia * 0.9, 0.25);
  const L = 2.2, W = 1.3, H = 0.45;
  const bodyY = u(clearance + H / 2);
  const body = new THREE.Mesh(new THREE.BoxGeometry(u(L), u(H), u(W)), steel);
  body.position.y = bodyY;
  g.add(body);
  const rows = d.wheels / 2;
  const span = L * 0.8;
  for (let i = 0; i < rows; i++) {
    const x = rows === 1 ? 0 : -span / 2 + (span * i) / (rows - 1);
    for (const side of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(u(dia / 2), u(dia / 2), u(dia * 0.45), 20), dark);
      w.rotation.x = Math.PI / 2;
      w.position.set(u(x), u(dia / 2), side * u(W / 2 + dia * 0.25));
      g.add(w);
      // the arm of the frame from the wheel up to the body
      const strut = new THREE.Mesh(new THREE.BoxGeometry(u(0.08), u(clearance + 0.1), u(0.08)), steel);
      strut.position.set(u(x), u(dia / 2 + clearance / 2), side * u(W / 2 + 0.02));
      g.add(strut);
    }
  }
  const top = bodyY + u(H / 2);
  if (d.power === "solar") {
    const side = Math.sqrt(d.areaM2); // metres
    const panel = new THREE.Mesh(new THREE.BoxGeometry(u(side), u(0.04), u(side * 0.8)), new THREE.MeshStandardMaterial({ color: 0x1c3a8a, metalness: 0.3, roughness: 0.35, emissive: 0x0a1a44 }));
    panel.position.set(u(-0.3), top + u(0.35), 0);
    panel.rotation.z = 0.12;
    g.add(panel);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(u(0.04), u(0.04), u(0.35), 6), steel);
    post.position.set(u(-0.3), top + u(0.17), 0);
    g.add(post);
  } else {
    const rtg = new THREE.Mesh(new THREE.CylinderGeometry(u(0.18), u(0.18), u(0.9), 10), new THREE.MeshStandardMaterial({ color: 0x555a63, metalness: 0.7, roughness: 0.4 }));
    rtg.rotation.z = Math.PI / 2;
    rtg.position.set(u(-L / 2 - 0.35), bodyY, 0);
    g.add(rtg);
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(u(0.04), u(0.04), u(1.0), 6), steel);
  mast.position.set(u(0.8), top + u(0.5), 0);
  g.add(mast);
  if (d.camera) {
    const head = new THREE.Mesh(new THREE.BoxGeometry(u(0.3), u(0.2), u(0.4)), dark);
    head.position.set(u(0.8), top + u(1.05), 0);
    g.add(head);
  }
  if (d.spectrometer) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(u(0.25), u(0.2), u(0.2)), new THREE.MeshStandardMaterial({ color: 0xffb347 }));
    sp.position.set(u(0.8), top + u(0.8), u(0.3));
    g.add(sp);
  }
  if (d.arm) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(u(0.05), u(0.05), u(1.5), 6), steel);
    arm.rotation.z = Math.PI / 2.3;
    arm.position.set(u(L / 2 + 0.35), bodyY - u(0.1), u(W / 2 - 0.2));
    g.add(arm);
  }
  if (d.drill) {
    const dr = new THREE.Mesh(new THREE.CylinderGeometry(u(0.03), u(0.07), u(0.6), 8), new THREE.MeshStandardMaterial({ color: 0xe8c14a }));
    dr.position.set(u(L / 2 + 0.95), bodyY - u(0.45), u(W / 2 - 0.2));
    g.add(dr);
  }
  return g;
}

// store: { get() -> { last, projects, done }, set(mutate) }
// hooks (the workshop on the island, workshop3d.js): change(design, analysis, challenge) after every change, run(result, words) when the rover is sent;
// with hooks.flat === false the flat picture is left out, because the island shows the rover.
export function roverWidget(lang, store, hooks = {}) {
  const tx = textOf(lang);
  const nf = (v, d = 0) => numText(lang, v, d);
  let design = clean(store.get().last ?? DEFAULT_DESIGN);
  let challenge = CHALLENGES.find((c) => !store.get().done?.[c.id]) ?? CHALLENGES[0];
  const root = el("div", "sun-play rocket-sim rov-sim");

  // the picture
  const view = stage3d({ height: 300, label: tx.title, clear: 0x1b1210 });
  const scene = view.scene;
  scene.fog = new THREE.Fog(0xc9976a, 70, 160);
  scene.background = new THREE.Color(0xd9a77a);
  const sun = new THREE.DirectionalLight(0xffeedd, 3.2);
  sun.position.set(-30, 40, 25);
  scene.add(sun, new THREE.HemisphereLight(0xffd9b0, 0x6b3a22, 0.9));
  let ground = null;
  let rover = null;
  let run_ = null; // { start, result }
  let progress = 0;
  const camTarget = new THREE.Vector3();
  const place = (frac) => {
    if (!rover) return;
    const x = 2 + frac * (LEN - 6);
    const ahead = groundHeight(x + 0.6, 0, challenge) - groundHeight(x - 0.6, 0, challenge);
    rover.position.set(x, groundHeight(x, 0, challenge), 0);
    rover.rotation.z = Math.atan2(ahead, 1.2);
  };
  const rebuild = () => {
    if (ground) scene.remove(ground);
    ground = buildGround(challenge);
    scene.add(ground);
    rebuildRover();
    view.camera.position.set(5, groundHeight(5, 0, challenge) + 3.2, 6.5);
    view.controls.target.set(2, groundHeight(2, 0, challenge) + 1, 0);
  };
  const rebuildRover = () => {
    if (rover) scene.remove(rover);
    rover = roverModel(design);
    scene.add(rover);
    place(progress);
  };
  view.onFrame((dt) => {
    if (run_) {
      const end = run_.result.stuck ?? 1;
      progress = Math.min(end, progress + dt / 9);
      place(progress);
      camTarget.copy(rover.position).add(new THREE.Vector3(0, 1, 0));
      const before = view.controls.target.clone();
      view.controls.target.lerp(camTarget, 0.1);
      view.camera.position.add(view.controls.target.clone().sub(before)); // the camera travels with the rover
      if (progress >= end) run_ = null;
    }
  });

  // the missions
  const chPart = part(tx.challenges);
  const chRow = el("div", "rocket-challenges");
  const goal = el("p", "hint");
  const checkList = el("ul", "sat-checks");
  const verdictOut = el("p", "rocket-verdict");
  const drawChallenges = () => {
    chRow.replaceChildren(
      ...CHALLENGES.map((c) =>
        button(`sun-layer${c === challenge ? " on" : ""}`, `${store.get().done?.[c.id] ? "✓ " : ""}${tx.ch[c.id][0]}`, () => {
          challenge = c;
          progress = 0;
          run_ = null;
          verdictOut.textContent = "";
          checkList.replaceChildren();
          drawChallenges();
          rebuild();
          readout();
        })
      )
    );
    goal.textContent = tx.ch[challenge.id][1];
  };
  chPart.append(chRow, goal);

  // the controls
  const buildPart = part(tx.design);
  const wheelIn = slider(15, 70, 1, design.wheelCm, tx.wheelCm);
  const wheelOut = el("p", "hint");
  const wheelsRow = el("div", "sat-inst");
  const powerRow = el("div", "sat-inst");
  const areaIn = slider(0.5, 10, 0.5, design.areaM2, tx.area);
  const areaOut = el("p", "hint");
  const instRow = el("div", "sat-inst");
  const readsOut = el("div", "rocket-numbers");
  const radio = (name, items, current, set) => {
    const wrap = [];
    for (const [value, text] of items) {
      const label = el("label", "sat-box");
      const r = el("input");
      r.type = "radio";
      r.name = name;
      r.checked = String(current()) === String(value);
      r.addEventListener("change", () => {
        set(value);
        syncVisibility();
        changed(true);
      });
      label.append(r, " ", text);
      wrap.push(label);
    }
    return wrap;
  };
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
  const uid = `r${Math.random().toString(36).slice(2, 6)}`;
  wheelsRow.append(...radio(`${uid}w`, [[4, `4 ${tx.wheels}`], [6, `6 ${tx.wheels}`]], () => design.wheels, (v) => (design.wheels = +v)));
  powerRow.append(...radio(`${uid}p`, [["solar", tx.solar], ["rtg", tx.rtg]], () => design.power, (v) => (design.power = v)));
  instRow.append(box("camera"), box("spectrometer"), box("arm"), box("drill"));
  const syncVisibility = () => {
    areaIn.style.display = areaOut.style.display = design.power === "solar" ? "" : "none";
  };
  const readout = () => {
    const r = run(design, challenge);
    const a = r.a;
    wheelOut.textContent = `${tx.wheelCm}: ${design.wheelCm} cm`;
    areaOut.textContent = `${tx.area}: ${nf(design.areaM2, 1)} m²`;
    readsOut.replaceChildren(
      el("p", a.massKg <= LANDING_KG ? "" : "rocket-warn", `${tx.mass}: ${nf(a.massKg)} kg`),
      el("p", a.obstacleM >= challenge.obstacleM ? "" : "rocket-warn", `${tx.obstacle}: ${nf(a.obstacleM * 100)} cm (${nf(challenge.obstacleM * 100)} cm)`),
      el("p", a.maxSlopeDeg >= challenge.slopeDeg ? "" : "rocket-warn", `${tx.slope}: ${nf(a.maxSlopeDeg)}° (${nf(challenge.slopeDeg)}°)`),
      el("p", a.driveWh > 0 ? "" : "rocket-warn", `${tx.energy}: ${nf(a.powerWh)} Wh · ${nf(Math.max(0, a.driveWh))} Wh ${tx.forDriving}`),
      el("p", "", `${tx.speed}: ${nf(a.speed * 100, 1)} cm/s · ${tx.perSol}: ${nf(a.metresPerSol)} m`),
      el("p", r.sols <= challenge.maxSols ? "" : "rocket-warn", `${tx.sols}: ${Number.isFinite(r.sols) ? nf(r.sols) : "∞"} (${nf(challenge.maxSols)})`)
    );
    hooks.change?.(structuredClone(design), r, challenge);
  };
  const changed = (rebuildModel) => {
    design.wheelCm = +wheelIn.value;
    design.areaM2 = +areaIn.value;
    if (rebuildModel) rebuildRover();
    readout();
  };
  wheelIn.addEventListener("input", () => changed(true));
  areaIn.addEventListener("input", () => changed(true));

  const go = button("uni-primary", tx.go, () => {
    const r = run(design, challenge);
    progress = 0;
    place(0);
    run_ = { result: r };
    go.textContent = tx.again;
    checkList.replaceChildren(
      ...r.checks.map((c) => el("li", c.ok ? "sat-ok" : "sat-no", `${c.ok ? "✓" : "✗"} ${tx.rows[c.id]}`))
    );
    verdictOut.textContent = r.ok ? tx.verdictOk : r.stuck != null ? `${tx.stuckAt} ${tx.verdictNo}` : tx.verdictNo;
    hooks.run?.(r, verdictOut.textContent);
    store.set((s) => (s.last = structuredClone(design)));
    if (r.ok)
      store.set((s) => {
        s.done ??= {};
        s.done[challenge.id] ??= Date.now();
      });
    drawChallenges();
  });

  const why = el("details", "rocket-why");
  why.append(el("summary", "", tx.why), ...tx.whyText.map((l) => el("p", "", l)));
  buildPart.append(view.canvas, el("p", "hint", tx.hint), el("p", "hint", tx.notToScale), wheelIn, wheelOut, wheelsRow, el("h4", "", tx.power), powerRow, areaIn, areaOut, el("h4", "", tx.inst), instRow, el("h4", "", tx.reads), readsOut, go, verdictOut, checkList, why, el("p", "hint", tx.left));

  // saving
  const savePart = part(tx.saveTitle);
  const list = el("div", "rocket-list");
  const name = el("input");
  name.type = "text";
  name.maxLength = 40;
  name.placeholder = tx.saveName;
  name.setAttribute("aria-label", tx.saveName);
  const syncControls = () => {
    wheelIn.value = String(design.wheelCm);
    areaIn.value = String(design.areaM2);
    for (const r of wheelsRow.querySelectorAll("input")) r.checked = r.parentElement.textContent.trim().startsWith(String(design.wheels));
    const pr = powerRow.querySelectorAll("input");
    pr[0].checked = design.power === "solar";
    pr[1].checked = design.power === "rtg";
    const boxes = instRow.querySelectorAll("input");
    ["camera", "spectrometer", "arm", "drill"].forEach((k, i) => (boxes[i].checked = design[k]));
    syncVisibility();
  };
  const drawList = () => {
    const projects = store.get().projects ?? [];
    list.replaceChildren(
      ...(projects.length
        ? projects.map((p) => {
            const row = el("div", "rocket-row");
            row.append(
              el("span", "", `${p.name} · ${nf(analyse(clean(p.design)).massKg)} kg`),
              button("uni-link", tx.load, () => {
                design = clean(p.design);
                progress = 0;
                run_ = null;
                syncControls();
                rebuildRover();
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
        s.projects = [{ id: `m${Date.now().toString(36)}`, name: label, t: Date.now(), design: structuredClone(design) }, ...(s.projects ?? [])].slice(0, MAX_PROJECTS);
      });
      name.value = "";
      drawList();
    })
  );
  savePart.append(saveRow, list, el("p", "hint", tx.saved));

  if (hooks.flat === false) view.canvas.style.display = "none";
  syncVisibility();
  rebuild();
  drawChallenges();
  readout();
  drawList();
  root.append(chPart, buildPart, savePart, el("p", "hint", tx.sources));
  return root;
}
