// The workshops on the island: the Satellite Designer and the Mars Rover Engineer in 3D. Each has a big open hall on the island of the rocket
// workshop (islandworld.js), with a crane, a turntable or platform, benches with crates and a robot arm. A guide leads through the building in
// steps; at each step the crane fetches the part from its crate and sets it on the stand, so that the model grows as the guide goes on. The
// sliders and boxes of the panel (satellitesim.js, roversim.js) change the model at once. At the end the satellite is checked (a lamp shows the
// result), and the rover rolls out of the hall onto a test field with rocks and a slope like the mission's.
// Loaded only when it is opened (sims.js). The island is made up (a play model); sizes in the picture are not to scale, and the numbers are those
// of the simulations (NASA values and model assumptions, see there).
import { memWatch } from "./memlog.js";
import { closableMessage } from "./msgclose.js";
import { missionButton } from "./hub.js";
import * as THREE from "three";
import { withoutRepeat } from "./worlds/kit.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { islandWorld, releaseIslandPictures, lazySlots, ISLAND_LEAN, heightAt } from "./islandworld.js";
import { textOf as islandText } from "./rocket3d.js";
import { satelliteWidget } from "./satellitesim.js";
import { chapters, startLevel } from "./workshop-kit.js";
import { peeks } from "./peeks.js";
import { peekText } from "./peektext.js";
import { onPress } from "./presspick.js";
import { roverWidget, ROVERS } from "./roversim.js";
import { readAloud, stopReading, readToggle } from "./speak.js";
import { diveIntro, mapGate } from "./dive-intro.js";

const TEXT = {
  en: {
    sat: { title: "Satellite workshop on the island", sign: "SATELLITE WORKSHOP" },
    rov: { title: "Rover workshop on the island", sign: "ROVER WORKSHOP" },
    close: "Close",
    skip: "Skip",
    model: "Play model: the island and the hall are made up, and sizes in the picture are not to scale. The numbers use real NASA values and model assumptions (see the simulation).",
    guide: "Building guide",
    step: "Step",
    prev: "Back",
    next: "Next step",
    last: "All steps done",
    satSteps: [
      ["Plan the mission", "Pick a mission below. It says what the satellite must do: which orbit and which instruments. The hall is empty, and you build the satellite step by step."],
      ["The frame (bus)", "The crane lifts the bus onto the turntable: the box with the computer, the radio and the heating. In this model it weighs 60 kg and uses 40 W. Everything else is bolted to it."],
      ["The solar wings", "Two wings fold out at the sides. Use the slider for the panel area: more area gives more power (about 300 W per m² in sunlight) but also more mass, and the rocket carries less the higher it goes."],
      ["The battery", "The battery feeds the satellite in the shadow of the Earth. Set it so that it covers the shadow time shown below. A low orbit spends about a third of every lap in shadow."],
      ["The instruments", "Tick the camera, the radio and the science instrument. Each adds mass and uses power, and the mission says which ones it needs."],
      ["Orbit and test", "Set the height and the tilt of the orbit, then press Test the mission. If the satellite passes, the lamp turns green and the crane lifts it for the launch. If not, the lamp is red: fix the marked lines."],
    ],
    rovSteps: [
      ["Plan the mission", "Pick a mission below. It says how far the rover must go, over what ground, and what it must carry. The hall is empty, and you build the rover step by step."],
      ["The body and the frame", "The crane sets the body on the platform. The rocker-bogie frame lets the wheels follow the ground. The body with computer, radio and heating weighs about 80 kg and uses 600 Wh per sol."],
      ["The wheels", "Choose four or six wheels and their diameter. Bigger wheels roll over bigger rocks (six wheels about 1.3 times the wheel, four about 0.8 times), and drive faster, but they weigh more."],
      ["The power", "Solar panels or a nuclear battery (RTG: 45 kg, about 110 W day and night). Panels need area, and area weighs. The energy left after the housekeeping is what the rover can spend on driving."],
      ["The instruments", "Camera, spectrometer, robot arm and drill: the mission says what it needs. Each one costs mass, and energy in every sol."],
      ["The test drive", "Press 'Send the rover'. It rolls out of the hall onto the test field, with rocks and a slope like the mission's. If it gets stuck, the panel tells you what to change."],
    ],
    lamp: { ok: "The satellite passed: ready for the launch.", bad: "Not ready yet: see the marked lines." },
  },
  de: {
    sat: { title: "Satelliten-Werkstatt auf der Insel", sign: "SATELLITEN-WERKSTATT" },
    rov: { title: "Rover-Werkstatt auf der Insel", sign: "ROVER-WERKSTATT" },
    close: "Schließen",
    skip: "Überspringen",
    model: "Spielmodell: Die Insel und die Halle sind erfunden, Größen im Bild sind nicht maßstäblich. Die Zahlen nutzen echte NASA-Werte und Modellannahmen (siehe Simulation).",
    guide: "Bauanleitung",
    step: "Schritt",
    prev: "Zurück",
    next: "Nächster Schritt",
    last: "Alle Schritte geschafft",
    satSteps: [
      ["Mission planen", "Wähle unten eine Mission. Sie sagt, was der Satellit können muss: welche Bahn und welche Instrumente. Die Halle ist leer, und du baust den Satelliten Schritt für Schritt."],
      ["Der Rahmen (Bus)", "Der Kran hebt den Bus auf den Drehteller: der Kasten mit Computer, Funk und Heizung. Im Modell wiegt er 60 kg und braucht 40 W. Alles andere wird daran geschraubt."],
      ["Die Solarflügel", "Zwei Flügel klappen an den Seiten aus. Mit dem Regler stellst du die Fläche ein: mehr Fläche gibt mehr Strom (etwa 300 W pro m² im Sonnenlicht), aber auch mehr Masse, und die Rakete trägt weniger, je höher es geht."],
      ["Die Batterie", "Die Batterie versorgt den Satelliten im Erdschatten. Stelle sie so ein, dass sie die unten gezeigte Schattenzeit abdeckt. Eine niedrige Bahn liegt etwa ein Drittel jeder Runde im Schatten."],
      ["Die Instrumente", "Hake Kamera, Funk und Forschungsgerät an. Jedes bringt Masse und braucht Strom, und die Mission sagt, welche sie braucht."],
      ["Bahn und Test", "Stelle Höhe und Neigung der Bahn ein und drücke dann den Knopf „Mission testen“. Besteht der Satellit, wird die Lampe grün und der Kran hebt ihn für den Start an. Sonst ist sie rot: bessere die markierten Zeilen nach."],
    ],
    rovSteps: [
      ["Mission planen", "Wähle unten eine Mission. Sie sagt, wie weit der Rover muss, über welchen Boden und was er mitbringen soll. Die Halle ist leer, und du baust den Rover Schritt für Schritt."],
      ["Der Körper und das Fahrwerk", "Der Kran setzt den Körper auf die Plattform. Das Wipp-Fahrwerk (Rocker-Bogie) lässt die Räder dem Boden folgen. Der Körper mit Computer, Funk und Heizung wiegt etwa 80 kg und braucht 600 Wh pro Sol."],
      ["Die Räder", "Wähle vier oder sechs Räder und ihren Durchmesser. Größere Räder rollen über größere Steine (sechs Räder etwa das 1,3-fache des Rads, vier etwa das 0,8-fache) und fahren schneller, wiegen aber mehr."],
      ["Die Energie", "Solarzellen oder eine Atombatterie (RTG: 45 kg, etwa 110 W Tag und Nacht). Zellen brauchen Fläche, und Fläche wiegt. Was nach der Grundversorgung übrig bleibt, kann der Rover zum Fahren ausgeben."],
      ["Die Instrumente", "Kamera, Spektrometer, Roboterarm und Bohrer: Die Mission sagt, was sie braucht. Jedes kostet Masse und in jedem Sol Energie."],
      ["Die Testfahrt", "Drücke „Rover losschicken“. Er rollt aus der Halle auf das Testfeld, mit Steinen und einem Hang wie bei der Mission. Bleibt er stecken, sagt dir das Panel, was du ändern musst."],
    ],
    lamp: { ok: "Der Satellit hat bestanden: bereit für den Start.", bad: "Noch nicht bereit: sieh dir die markierten Zeilen an." },
  },
  ja: {
    sat: { title: "島の人工衛星ワークショップ", sign: "人工衛星ワークショップ" },
    rov: { title: "島のローバーワークショップ", sign: "ローバーワークショップ" },
    close: "閉じる",
    skip: "スキップ",
    model: "遊びのモデル:島とホールは作りものです。絵の大きさは縮尺どおりではありません。数字はNASAの実際の値とモデルの仮定を使っています(シミュレーションを参照)。",
    guide: "組み立てガイド",
    step: "ステップ",
    prev: "戻る",
    next: "次のステップ",
    last: "すべて完了",
    satSteps: [
      ["ミッションを決める", "下からミッションを選びます。人工衛星に必要なこと(どの軌道で、どの観測機器か)が書いてあります。ホールは空で、衛星を1歩ずつ組み立てます。"],
      ["フレーム(バス)", "クレーンがバスをターンテーブルに載せます。コンピューター、無線、ヒーターの入った箱です。このモデルでは重さ60 kg、消費電力40 Wです。ほかのものはすべてこれに取り付けます。"],
      ["太陽電池パドル", "2枚のパドルが両側に開きます。スライダーで面積を決めます。面積が大きいほど電力が増え(日なたで1 m²あたり約300 W)、重さも増えます。軌道が高いほど、ロケットが運べる量は減ります。"],
      ["バッテリー", "バッテリーは地球の影の中で衛星に電気を送ります。下に表示された影の時間をまかなえるように設定します。低い軌道では、1周の約3分の1が影の中です。"],
      ["観測機器", "カメラ、無線、科学機器にチェックを入れます。どれも重さがふえ、電力を使います。何が必要かはミッションが教えてくれます。"],
      ["軌道とテスト", "軌道の高さと傾きを決めて、「ミッションをテスト」を押します。合格するとランプが緑になり、クレーンが打ち上げのために持ち上げます。だめならランプは赤です。印のついた行を直しましょう。"],
    ],
    rovSteps: [
      ["ミッションを決める", "下からミッションを選びます。ローバーがどれだけ走り、どんな地面を越え、何を運ぶかが書いてあります。ホールは空で、ローバーを1歩ずつ組み立てます。"],
      ["車体とフレーム", "クレーンが車体を台に載せます。ロッカー・ボギーのフレームで、車輪が地面に沿って動きます。コンピューター、無線、ヒーターの入った車体は約80 kgで、1ソルあたり600 Whを使います。"],
      ["車輪", "車輪は4つか6つ、直径も選びます。大きな車輪ほど大きな岩を越え(6輪は車輪の約1.3倍、4輪は約0.8倍)、速く走れますが、重くなります。"],
      ["電源", "太陽電池パネルか原子力電池(RTG:45 kg、昼も夜も約110 W)です。パネルは面積が必要で、面積は重くなります。基本の運転で使った残りが、走るために使えるエネルギーです。"],
      ["観測機器", "カメラ、分光計、ロボットアーム、ドリルです。何が必要かはミッションが教えてくれます。どれも重さがかかり、1ソルごとにエネルギーを使います。"],
      ["テスト走行", "「ローバーを送り出す」を押します。ローバーはホールから、ミッションと同じような岩や坂のあるテスト場へ出ていきます。動けなくなったら、何を変えればよいかパネルが教えてくれます。"],
    ],
    lamp: { ok: "人工衛星は合格しました。打ち上げの準備ができました。", bad: "まだ準備できていません。印のついた行を見てください。" },
  },
  bg: {
    sat: { title: "Работилница за сателити на острова", sign: "РАБОТИЛНИЦА ЗА САТЕЛИТИ" },
    rov: { title: "Работилница за роувъри на острова", sign: "РАБОТИЛНИЦА ЗА РОУВЪРИ" },
    close: "Затвори",
    skip: "Пропусни",
    model: "Игрален модел: островът и залата са измислени, а размерите на картината не са в мащаб. Числата използват реални стойности на НАСА и допускания на модела (виж симулацията).",
    guide: "Ръководство за изграждане",
    step: "Стъпка",
    prev: "Назад",
    next: "Следваща стъпка",
    last: "Всички стъпки са готови",
    satSteps: [
      ["Планирай мисията", "Избери мисия долу. Тя казва какво трябва да умее сателитът: каква орбита и какви уреди. Залата е празна и ти изграждаш сателита стъпка по стъпка."],
      ["Рамката (шасито)", "Кранът вдига шасито върху въртящата се платформа: кутията с компютъра, радиото и отоплението. В модела тя тежи 60 kg и използва 40 W. Всичко друго се монтира към нея."],
      ["Слънчевите крила", "Две крила се разгъват отстрани. С плъзгача задаваш площта: повече площ дава повече ток (около 300 W на m² на слънце), но и повече маса, а ракетата носи по-малко, колкото по-високо отива."],
      ["Батерията", "Батерията захранва сателита в сянката на Земята. Нагласи я така, че да покрие времето в сянка, показано долу. Ниска орбита прекарва около една трета от всяка обиколка в сянка."],
      ["Уредите", "Отбележи камерата, радиото и научния уред. Всеки добавя маса и използва ток, а мисията казва кои са ѝ нужни."],
      ["Орбита и тест", "Задай височината и наклона на орбитата и натисни „Тествай мисията“. Ако сателитът издържи, лампата става зелена и кранът го вдига за изстрелването. Ако не, лампата е червена: поправи отбелязаните редове."],
    ],
    rovSteps: [
      ["Планирай мисията", "Избери мисия долу. Тя казва докъде трябва да стигне роувърът, по какъв терен и какво да носи. Залата е празна и ти изграждаш роувъра стъпка по стъпка."],
      ["Тялото и рамата", "Кранът слага тялото върху платформата. Рамата „рокер-богии“ позволява на колелата да следват терена. Тялото с компютър, радио и отопление тежи около 80 kg и използва 600 Wh на сол."],
      ["Колелата", "Избери четири или шест колела и диаметъра им. По-големите колела минават през по-големи камъни (шест колела около 1,3 пъти колелото, четири около 0,8 пъти) и карат по-бързо, но тежат повече."],
      ["Захранването", "Слънчеви панели или ядрена батерия (RTG: 45 kg, около 110 W денонощно). Панелите искат площ, а площта тежи. Енергията, която остава след основните нужди, е това, което роувърът може да изхарчи за каране."],
      ["Уредите", "Камера, спектрометър, роботизирана ръка и бургия: мисията казва какво ѝ трябва. Всеки струва маса и енергия на всеки сол."],
      ["Пробното каране", "Натисни „Прати роувъра“. Той излиза от залата към тестовото поле с камъни и наклон като на мисията. Ако заседне, панелът ти казва какво да промениш."],
    ],
    lamp: { ok: "Сателитът издържа: готов за изстрелване.", bad: "Още не е готов: виж отбелязаните редове." },
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en;

// ---- the hall: a dark test chamber in the style of a real space-hardware vacuum chamber, with a crane, a robot arm and the hardware on a stand
const ease = (t) => t * t * (3 - 2 * t);
let mat = null; // the materials of this opening (they carry the reflections of the room)
// crumpled foil: facets of two sizes, fine creases and a few bright tears, used as colour and bump; and a roughness map that goes with it
export function foilTexture(r, g, b, seed, rough = false) {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d");
  let q = seed;
  const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const col = (k) => (rough ? `rgb(${clamp(95 * k)},${clamp(95 * k)},${clamp(95 * k)})` : `rgb(${clamp(r * k)},${clamp(g * k)},${clamp(b * k)})`);
  x.fillStyle = col(1);
  x.fillRect(0, 0, S, S);
  const facet = (size, k0, k1, n) => {
    for (let i = 0; i < n; i++) {
      const px = rnd() * S;
      const py = rnd() * S;
      const k = k0 + rnd() * (k1 - k0);
      x.fillStyle = col(rough ? 2 - k : k);
      for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
        x.beginPath();
        x.moveTo(px + ox, py + oy);
        x.lineTo(px + ox + (rnd() - 0.5) * size, py + oy + (rnd() - 0.5) * size);
        x.lineTo(px + ox + (rnd() - 0.5) * size, py + oy + (rnd() - 0.5) * size);
        x.fill();
      }
    }
  };
  facet(150, 0.45, 1.25, 500);
  facet(60, 0.5, 1.3, 1800);
  facet(22, 0.6, 1.2, 2600);
  // creases: thin dark and bright lines
  x.lineWidth = 1;
  for (let i = 0; i < 700; i++) {
    const px = rnd() * S;
    const py = rnd() * S;
    const a = rnd() * Math.PI * 2;
    const l = 10 + rnd() * 60;
    x.strokeStyle = rnd() < 0.5 ? `rgba(0,0,0,${0.15 + rnd() * 0.3})` : `rgba(255,255,255,${0.1 + rnd() * 0.25})`;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  if (!rough) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
export function plainTexture(draw, S = 256, repeat = 1) {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  draw(c.getContext("2d"), S);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}
export function solarTexture() {
  return plainTexture((g, S) => {
    g.fillStyle = "#10285e";
    g.fillRect(0, 0, S, S);
    const grad = g.createLinearGradient(0, 0, S, S);
    grad.addColorStop(0, "rgba(90,130,220,0.35)");
    grad.addColorStop(1, "rgba(0,0,0,0.1)");
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
    g.strokeStyle = "#9db4e6";
    g.lineWidth = 2;
    for (let i = 0; i <= S; i += S / 4) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(S, i); g.stroke();
    }
    g.strokeStyle = "#d0d6e6";
    g.lineWidth = 1;
    for (let i = 0; i <= S; i += S / 16) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.stroke();
    }
  }, 256, 1);
}
function signTexture(text, colour) {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = colour;
  g.fillRect(0, 0, 1024, 128);
  g.fillStyle = "#ffffff";
  g.font = "700 64px system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 512, 68, 980);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// stickers and tags: text on a plain ground
export function labelTexture(text, ground, ink, w = 256, h = 96) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  g.fillStyle = ground;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = ink;
  g.lineWidth = 4;
  g.strokeRect(4, 4, w - 8, h - 8);
  g.fillStyle = ink;
  g.font = `700 ${Math.round(h * 0.4)}px system-ui, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, h / 2 + 2, w - 24);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const sticker = (text, ground, ink, w, h, x, y, z, parent, ry = 0) => {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: labelTexture(text, ground, ink), roughness: 0.7, side: THREE.DoubleSide }));
  p.position.set(x, y, z);
  p.rotation.y = ry;
  parent.add(p);
  return p;
};
// the room that is reflected in the metal: dark, with bright strips overhead and soft boxes at the sides, like the chamber's lamps
function reflectionRoom(renderer) {
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.BoxGeometry(80, 60, 80), new THREE.MeshBasicMaterial({ color: 0x1d2024, side: THREE.BackSide })));
  const lamp = (w, h, x, y, z, rx, ry, k) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * 0.95), side: THREE.DoubleSide }));
    p.position.set(x, y, z);
    p.rotation.set(rx, ry, 0);
    room.add(p);
  };
  lamp(60, 4, 0, 29, -10, Math.PI / 2, 0, 9);
  lamp(60, 4, 0, 29, 12, Math.PI / 2, 0, 9);
  lamp(30, 14, -38, 14, 0, 0, Math.PI / 2, 4);
  lamp(30, 14, 38, 14, 0, 0, Math.PI / 2, 4);
  lamp(40, 12, 0, 12, 38, 0, 0, 2.5);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(room, 0.03).texture;
  pm.dispose();
  return env;
}
// a grey map of fine streaks (brushed metal): used as the roughness of steel
export function brushedTexture() {
  const t = plainTexture((g, S) => {
    g.fillStyle = "#6a6a6a";
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 1800; i++) {
      const v = 70 + Math.random() * 90;
      g.fillStyle = `rgba(${v},${v},${v},0.5)`;
      g.fillRect(0, Math.random() * S, S, 1);
    }
  }, 256, 2);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
function makeMats(env) {
  const e = (o) => new THREE.MeshStandardMaterial({ envMap: env, ...o });
  const goldT = foilTexture(224, 168, 64, 11);
  const silverT = foilTexture(226, 229, 233, 23);
  const blackT = foilTexture(46, 47, 53, 37);
  const goldR = foilTexture(0, 0, 0, 12, true);
  const silverR = foilTexture(0, 0, 0, 24, true);
  const blackR = foilTexture(0, 0, 0, 38, true);
  const foil = (map, rmap, rough, scale = 1.8) => e({ color: 0xffffff, map, bumpMap: map, bumpScale: scale, roughnessMap: rmap, metalness: 1, roughness: rough, envMapIntensity: 0.95 });
  const plates = plainTexture((g, S) => {
    g.fillStyle = "#34373b";
    g.fillRect(0, 0, S, S);
    // oil and dust stains, scuffs of boots and wheels, scratches, the seams between the plates
    for (let i = 0; i < 9; i++) {
      const x = Math.random() * S;
      const y = Math.random() * S;
      const gr = g.createRadialGradient(x, y, 2, x, y, 30 + Math.random() * 50);
      gr.addColorStop(0, "rgba(10,10,12,0.45)");
      gr.addColorStop(1, "rgba(10,10,12,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, S, S);
    }
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = `rgba(${Math.random() < 0.5 ? "255,255,255" : "0,0,0"},${Math.random() * 0.12})`;
      g.beginPath();
      const x = Math.random() * S;
      const y = Math.random() * S;
      g.moveTo(x, y);
      g.lineTo(x + (Math.random() - 0.5) * 90, y + (Math.random() - 0.5) * 30);
      g.stroke();
    }
    g.strokeStyle = "#141518";
    g.lineWidth = 5;
    g.strokeRect(0, 0, S, S);
    g.fillStyle = "#505459";
    for (const [x, y] of [[14, 14], [S - 14, 14], [14, S - 14], [S - 14, S - 14]]) {
      g.beginPath();
      g.arc(x, y, 5, 0, 7);
      g.fill();
    }
  }, 256, 6);
  const wallT = plainTexture((g, S) => {
    g.fillStyle = "#2b2e32";
    g.fillRect(0, 0, S, S);
    // soot and condensation streaks that run down from the ribs
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * S;
      const gr = g.createLinearGradient(0, 0, 0, S);
      gr.addColorStop(0, `rgba(0,0,0,${Math.random() * 0.25})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr;
      g.fillRect(x, 0, 2 + Math.random() * 5, S);
    }
    // plates with seams and rows of bolts
    g.strokeStyle = "#16181b";
    g.lineWidth = 3;
    for (let i = 0; i <= S; i += 64) {
      g.beginPath(); g.moveTo(0, i); g.lineTo(S, i); g.stroke();
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.stroke();
    }
    g.fillStyle = "#4b5056";
    for (let i = 8; i < S; i += 64) for (let j = 8; j < S; j += 16) {
      g.beginPath(); g.arc(j, i, 2, 0, 7); g.fill();
      g.beginPath(); g.arc(i, j, 2, 0, 7); g.fill();
    }
    for (let i = 0; i < 160; i++) {
      g.strokeStyle = `rgba(255,255,255,${Math.random() * 0.07})`;
      g.beginPath();
      const x = Math.random() * S;
      const y = Math.random() * S;
      g.moveTo(x, y);
      g.lineTo(x + (Math.random() - 0.5) * 50, y + (Math.random() - 0.5) * 50);
      g.stroke();
    }
  }, 256, 1);
  wallT.repeat.set(8, 3);
  return {
    concrete: e({ color: 0x6d6f72, roughness: 0.95, envMapIntensity: 0.2 }),
    white: e({ color: 0xe6e8ea, roughness: 0.42, metalness: 0.1, envMapIntensity: 0.7 }),
    steel: e({ color: 0xb9c0c7, roughnessMap: brushedTexture(), roughness: 0.55, metalness: 0.9, envMapIntensity: 1.1 }),
    dark: e({ color: 0x1b1d21, roughness: 0.55, metalness: 0.5, envMapIntensity: 0.6 }),
    rubber: e({ color: 0x15161a, roughness: 0.92, metalness: 0, envMapIntensity: 0.2 }),
    wall: e({ color: 0xffffff, map: wallT, bumpMap: wallT, bumpScale: 1.2, roughness: 0.6, metalness: 0.55, envMapIntensity: 0.5, side: THREE.DoubleSide }),
    floor: e({ color: 0xffffff, map: plates, bumpMap: plates, bumpScale: 1.5, roughness: 0.5, metalness: 0.4, envMapIntensity: 0.8 }),
    glass: e({ color: 0x0d1822, roughness: 0.05, metalness: 0.6, envMapIntensity: 1.5 }),
    yellow: e({ color: 0xf2c230, roughness: 0.55 }),
    led: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 5) }),
    gold: foil(goldT, goldR, 0.9),
    silver: foil(silverT, silverR, 0.9, 2.6),
    black: e({ color: 0xffffff, map: blackT, bumpMap: blackT, bumpScale: 1.6, roughnessMap: blackR, metalness: 0.55, roughness: 0.9, envMapIntensity: 0.9 }),
    tape: e({ color: 0xe0a93a, metalness: 1, roughness: 0.28, envMapIntensity: 1.4 }),
    cells: e({ color: 0xffffff, map: solarTexture(), bumpMap: solarTexture(), bumpScale: 0.4, metalness: 0.55, roughness: 0.2, envMapIntensity: 1.3 }),
    lens: e({ color: 0x0a1c2c, roughness: 0.04, metalness: 0.7, envMapIntensity: 1.8 }),
  };
}
const bx = (w, h, d, material, x = 0, y = 0, z = 0, parent = null) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent?.add(mesh);
  return mesh;
};
const cyl = (r, h, material, x = 0, y = 0, z = 0, parent = null, seg = 24) => {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent?.add(mesh);
  return mesh;
};
const ball = (r, material, x = 0, y = 0, z = 0, parent = null) => {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  parent?.add(mesh);
  return mesh;
};

// the chamber in its own frame: the mouth is at +z (z = 18), the floor at y = 0, the axis of the vault at y = 8; returns the crane and the parts that move
// the names written at the parts of the exploded drawing
const PART_NAMES = {
  en: { "sat.bus": "Bus (frame)", "sat.panels": "Solar wings", "sat.battery": "Battery", "sat.camera": "Camera", "sat.comms": "Antenna", "sat.science": "Instruments", "rov.chassis": "Body and frame", "rov.wheels": "Wheels", "rov.power": "Power supply", "rov.camera": "Mast camera", "rov.spectrometer": "Spectrometer", "rov.arm": "Robot arm", "rov.drill": "Drill" },
  de: { "sat.bus": "Bus (Rahmen)", "sat.panels": "Solarflügel", "sat.battery": "Batterie", "sat.camera": "Kamera", "sat.comms": "Antenne", "sat.science": "Messgeräte", "rov.chassis": "Körper und Gestell", "rov.wheels": "Räder", "rov.power": "Energie", "rov.camera": "Mastkamera", "rov.spectrometer": "Spektrometer", "rov.arm": "Roboterarm", "rov.drill": "Bohrer" },
  ja: { "sat.bus": "バス(本体)", "sat.panels": "太陽電池パネル", "sat.battery": "バッテリー", "sat.camera": "カメラ", "sat.comms": "アンテナ", "sat.science": "観測機器", "rov.chassis": "車体", "rov.wheels": "車輪", "rov.power": "電源", "rov.camera": "マストカメラ", "rov.spectrometer": "分光計", "rov.arm": "ロボットアーム", "rov.drill": "ドリル" },
  bg: { "sat.bus": "Корпус", "sat.panels": "Слънчеви панели", "sat.battery": "Батерия", "sat.camera": "Камера", "sat.comms": "Антена", "sat.science": "Уреди", "rov.chassis": "Корпус и рама", "rov.wheels": "Колела", "rov.power": "Захранване", "rov.camera": "Камера на мачтата", "rov.spectrometer": "Спектрометър", "rov.arm": "Роботизирана ръка", "rov.drill": "Бургия" },
};
function tagTexture(text) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(12,20,38,0.9)";
  g.strokeStyle = "#7db8ff";
  g.lineWidth = 6;
  g.beginPath();
  g.roundRect(6, 6, 500, 116, 26);
  g.fill();
  g.stroke();
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  let px = 62;
  g.font = `700 ${px}px system-ui, sans-serif`;
  while (g.measureText(text).width > 460 && px > 22) g.font = `700 ${(px -= 3)}px system-ui, sans-serif`;
  g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// the robot arm: the height of its shoulder above the floor and the lengths of its two links
const ARM = { shoulderY: 2.8, L1: 8, L2: 7, grip: 2.4 };
const CH = { R: 21.6, AXIS: 8, Z0: -18, Z1: 18 }; // a little wider than first (about 3 m more floor), for more room round the stand
function buildHall(kind, tx) {
  const g = new THREE.Group();
  const acc = new THREE.MeshStandardMaterial({ color: kind === "sat" ? 0x2f6fd6 : 0xd9622b, roughness: 0.5, metalness: 0.3, envMap: mat.steel.envMap });
  const z0 = kind === "sat" ? -32 : CH.Z0; // the satellite's chamber reaches further back
  const len = CH.Z1 - z0;
  const zm = (z0 + CH.Z1) / 2; // the middle of the chamber
  // foundation and floor plates
  bx(44.2, 12, len + 2, m0(0x55524c), 0, -6.5, zm, g);
  bx(40.2, 0.8, len + 2, mat.floor, 0, -0.4, zm, g);
  // the vault: a ribbed shell round the axis, cut at the floor, with a back wall
  const cut = Math.acos(-CH.AXIS / CH.R) ;
  const shellGeo = new THREE.CylinderGeometry(CH.R, CH.R, len, 72, 1, true, Math.PI - cut, cut * 2);
  shellGeo.rotateX(Math.PI / 2);
  const shell = new THREE.Mesh(shellGeo, mat.wall);
  shell.position.set(0, CH.AXIS, zm);
  shell.castShadow = shell.receiveShadow = true;
  g.add(shell);
  for (let z = z0 + 3; z <= CH.Z1 - 1; z += 6) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(CH.R - 0.2, 0.42, 8, 72, cut * 2), mat.dark);
    rib.rotation.z = Math.PI / 2 - cut;
    rib.position.set(0, CH.AXIS, z);
    rib.castShadow = true;
    g.add(rib);
  }
  const back = new THREE.Mesh(new THREE.CircleGeometry(CH.R, 72), mat.wall);
  back.position.set(0, CH.AXIS, z0);
  back.receiveShadow = true;
  g.add(back);
  for (const x of [-9, 0, 9]) bx(0.5, 24, 0.3, mat.dark, x, 12, z0 + 0.2, g); // seams of the back wall
  // the mouth: a heavy steel ring with the sign
  const ring = new THREE.Mesh(new THREE.TorusGeometry(CH.R + 0.8, 1.2, 12, 72, cut * 2), mat.steel);
  ring.rotation.z = Math.PI / 2 - cut;
  ring.position.set(0, CH.AXIS, CH.Z1);
  ring.castShadow = true;
  g.add(ring);
  // (no sign board on the roof)
  // the lamps on the vault: rows of small bright diodes, as in the real chamber
  const perRow = Math.floor((len - 5) / 2.3) + 1;
  const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.2, 0.9), mat.led, 4 * perRow);
  const dummy = new THREE.Object3D();
  let n = 0;
  for (const deg of [-62, -34, 34, 62]) {
    const a = (deg * Math.PI) / 180;
    for (let i = 0; i < perRow; i++) {
      dummy.position.set(Math.sin(a) * (CH.R - 0.3), CH.AXIS + Math.cos(a) * (CH.R - 0.3), z0 + 3 + i * 2.3);
      dummy.rotation.set(0, 0, -a);
      dummy.updateMatrix();
      leds.setMatrixAt(n++, dummy.matrix);
    }
  }
  g.add(leds);
  // real light: a warm key lamp over the stand and two fills
  const key = new THREE.SpotLight(0xfff1dd, 3500, 90, 0.75, 0.7, 2);
  key.position.set(4, 24, 14);
  key.target.position.set(0, 4, 3);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  g.add(key, key.target);
  const fillA = new THREE.PointLight(0xcfe0ff, 500, 60, 2);
  fillA.position.set(-14, 14, 8);
  const fillB = new THREE.PointLight(0xffe6c8, 450, 60, 2);
  fillB.position.set(15, 12, -2);
  g.add(fillA, fillB);
  // cables on the floor, from the stand to the wall
  const cable = (pts, colour, r = 0.28) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const t = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, r, 8), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.6, metalness: 0.2 }));
    t.castShadow = true;
    g.add(t);
  };
  cable([[4, 0.3, 4], [9, 0.3, 8], [14, 0.3, 11], [18, 0.3, 9]], 0x9aa3ab, 0.42);
  cable([[3, 0.25, 5], [8, 0.25, 10], [11, 0.25, 15], [12, 0.25, 18]], 0x6a2d8a);
  cable([[-3, 0.25, 5], [-9, 0.25, 9], [-15, 0.25, 11], [-18, 0.25, 8]], 0x2f72c8);
  cable([[-4, 0.25, 3], [-10, 0.25, 0], [-16, 0.25, -4]], 0x121316, 0.35);
  // a cable tray along the top of the vault and conduits along the walls
  bx(1.8, 0.2, len - 2, mat.steel, 0, CH.AXIS + CH.R - 1.1, zm, g);
  for (const x of [-0.5, 0, 0.5]) cyl(0.14, len - 2, mat.black, x, CH.AXIS + CH.R - 0.85, zm, g, 8).rotation.x = Math.PI / 2;
  for (const y of [2.5, 6, 11]) for (const s of [-1, 1]) {
    const half = Math.sqrt(CH.R * CH.R - (y - CH.AXIS) ** 2) - 0.5;
    const pipe = cyl(0.3, len - 2, y === 6 ? mat.gold : mat.steel, s * half, y, zm, g, 12);
    pipe.rotation.x = Math.PI / 2;
    for (let z = z0 + 4; z < CH.Z1 - 2; z += 6) bx(0.7, 0.7, 0.25, mat.dark, s * (half + 0.15), y, z, g); // brackets
  }
  // benches with flight cases (the parts the crane fetches)
  const crate = (x, z, colour, w = 5, h = 2.4, d = 3.4) => {
    bx(w + 2, 1.8, d + 2, mat.steel, x, 0.9, z, g);
    const c = bx(w, h, d, new THREE.MeshStandardMaterial({ color: colour, roughness: 0.55, metalness: 0.25, envMap: mat.steel.envMap }), x, 1.8 + h / 2, z, g);
    bx(w + 0.1, 0.2, d + 0.1, mat.steel, x, 1.8 + h + 0.1, z, g);
    for (const s of [-1, 1]) bx(0.3, 0.5, 0.6, mat.steel, x + s * (w / 2 - 0.4), 1.8 + h * 0.6, d / 2 + 0.05, g);
    sticker(`FC-${String(Math.abs(Math.round(x * 7 + z * 3)) % 90 + 10)}`, "#e9e9e2", "#1a1a1a", Math.min(2.4, w * 0.5), 0.9, x, 1.8 + h * 0.45, z + d / 2 + 0.03, g);
    for (const s of [-1, 1]) cyl(0.15, 0.12, mat.dark, x + s * (w / 2 - 0.2), 1.8 + h - 0.05, z + d / 2 - 0.2, g, 8); // latches
    return c;
  };
  const racks = {};
  if (kind === "sat") {
    crate(0, -12.5, 0x22262b);
    crate(-12, -12.5, 0x22262b);
    crate(12, -12.5, 0x22262b);
    crate(-15, 4, 0x2c3036, 3.6, 2, 3);
    crate(-15, 9, 0x2c3036, 3.6, 2, 3);
    racks.bus = [0, 5.6, -12.5];
    racks.panels = [-12, 5.6, -12.5];
    racks.battery = [12, 5.6, -12.5];
    racks.camera = [-15, 5.2, 4];
    racks.comms = [-15, 5.2, 9];
    racks.science = [-15, 5.2, -2];
    crate(-15, -2, 0x2c3036, 3.6, 2, 3);
  } else {
    crate(0, -12.5, 0x22262b);
    crate(-12, -12.5, 0x22262b);
    crate(12, -12.5, 0x22262b);
    crate(-15, 4, 0x2c3036, 3.6, 2, 3);
    crate(-15, 9, 0x2c3036, 3.6, 2, 3);
    racks.chassis = [0, 5.6, -12.5];
    racks.wheels = [-12, 5.6, -12.5];
    racks.power = [12, 5.6, -12.5];
    racks.camera = [-15, 5.2, 4];
    racks.spectrometer = [-15, 5.2, 9];
    racks.arm = [-15, 5.2, -2];
    racks.drill = [-15, 5.2, -2];
    crate(-15, -2, 0x2c3036, 3.6, 2, 3);
  }
  // the stand in the middle
  const stand = new THREE.Group();
  stand.position.set(0, 0, 3);
  g.add(stand);
  if (kind === "sat") {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.8, 1.2, 8), mat.steel);
    base.position.y = 0.6;
    base.castShadow = base.receiveShadow = true;
    stand.add(base);
    cyl(6.2, 0.3, mat.dark, 0, 1.3, 0, stand, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      bx(1.4, 0.15, 0.6, mat.yellow, Math.sin(a) * 7.2, 1.22, Math.cos(a) * 7.2, stand).rotation.y = a;
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      cyl(0.22, 0.16, mat.dark, Math.sin(a) * 6.9, 1.28, Math.cos(a) * 6.9, stand, 6); // bolts
    }
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const seg = bx(1.7, 0.1, 1.0, i % 2 ? mat.yellow : mat.dark, Math.sin(a) * 9, 0.06, Math.cos(a) * 9, g); // hazard stripe round the stand
      seg.rotation.y = a;
      seg.position.z += 3;
    }
    stand.userData.top = 1.45;
  } else {
    bx(19, 1, 11, mat.steel, 0, 0.5, 0, stand);
    bx(17, 0.3, 9, mat.dark, 0, 1.1, 0, stand);
    for (const x of [-8.6, 8.6]) bx(0.6, 0.16, 11.2, mat.yellow, x, 1.05, 0, stand);
    stand.userData.top = 1.25;
  }
  // the lamp for the result
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: 0x555a63, emissive: 0x000000 }));
  lamp.position.set(12.5, 9.5, 11);
  cyl(0.25, 9, mat.dark, 12.5, 4.5, 11, g, 8);
  g.add(lamp);
  // the robot arm beside the stand, wrapped in gold foil: a pedestal, a turret, a shoulder, an elbow, a wrist and a two-finger gripper.
  // It is moved by inverse kinematics (see ARM below), so its gripper really goes to the part the crane brings.
  const arm = new THREE.Group();
  arm.position.set(14, 0, 4);
  g.add(arm);
  cyl(2.5, 0.8, mat.dark, 0, 0.4, 0, arm, 8);
  cyl(2.1, 0.5, mat.steel, 0, 1.05, 0, arm, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cyl(0.14, 0.2, mat.dark, Math.sin(a) * 2.3, 0.9, Math.cos(a) * 2.3, arm, 6); // bolts of the foot plate
  }
  const turret = new THREE.Group();
  turret.position.y = 1.3;
  arm.add(turret);
  cyl(1.5, 0.5, mat.dark, 0, 0.25, 0, turret, 24);
  cyl(1.25, 1.3, mat.gold, 0, 1.15, 0, turret, 24);
  bx(1.1, 1.1, 1.6, mat.dark, -1.0, 1.0, 0, turret); // the motor housing at the back
  bx(0.25, 0.25, 0.25, mat.yellow, -1.58, 1.15, 0.45, turret); // its lamp
  const lower = new THREE.Group();
  lower.position.y = ARM.shoulderY - 1.3;
  turret.add(lower);
  for (const s2 of [-1, 1]) bx(1.6, 1.9, 0.35, mat.gold, 0, 0.2, s2 * 0.95, lower); // the two cheeks of the shoulder
  cyl(0.8, 2.6, mat.steel, 0, 0.2, 0, lower, 20).rotation.x = Math.PI / 2; // the shoulder joint
  cyl(0.35, 2.9, mat.dark, 0, 0.2, 0, lower, 12).rotation.x = Math.PI / 2;
  for (const s2 of [-1, 1]) bx(0.8, ARM.L1, 0.35, mat.gold, 0, 0.2 + ARM.L1 / 2, s2 * 0.62, lower); // the lower link: two struts with cross braces
  for (let k = 1; k < 5; k++) bx(0.5, 0.3, 1.2, mat.steel, 0, 0.2 + (ARM.L1 * k) / 5, 0, lower);
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.65, 0.8, 0), new THREE.Vector3(0.95, ARM.L1 * 0.45, 0.2), new THREE.Vector3(0.65, ARM.L1 - 0.6, 0)]), 16, 0.1, 6), mat.black);
  lower.add(hose); // a cable along the link
  const upper = new THREE.Group();
  upper.position.y = 0.2 + ARM.L1;
  lower.add(upper);
  cyl(0.75, 1.9, mat.steel, 0, 0, 0, upper, 20).rotation.x = Math.PI / 2; // the elbow joint
  cyl(0.3, 2.2, mat.dark, 0, 0, 0, upper, 12).rotation.x = Math.PI / 2;
  bx(1.0, ARM.L2, 1.0, mat.gold, 0, ARM.L2 / 2, 0, upper); // the upper link in gold foil with dark rings
  for (const k of [0.2, 0.5, 0.8]) bx(1.15, 0.25, 1.15, mat.dark, 0, ARM.L2 * k, 0, upper);
  sticker("ARM-2", "#e9e9e2", "#1a1a1a", 0.9, 0.35, 0, ARM.L2 * 0.65, 0.53, upper);
  const wrist = new THREE.Group();
  wrist.position.y = ARM.L2;
  upper.add(wrist);
  cyl(0.5, 1.3, mat.steel, 0, 0, 0, wrist, 16).rotation.x = Math.PI / 2; // the wrist joint
  cyl(0.45, 0.7, mat.dark, 0, 0.55, 0, wrist, 16); // the roll ring
  bx(1.5, 0.5, 1.2, mat.dark, 0, 1.05, 0, wrist); // the palm of the gripper
  const fingers = [];
  for (const s2 of [-1, 1]) {
    const f = new THREE.Group();
    bx(0.22, 1.1, 0.45, mat.steel, 0, 0.55, 0, f);
    bx(0.5, 0.25, 0.45, mat.yellow, s2 * -0.14, 1.05, 0, f).rotation.z = 0; // the grip pad
    f.userData.dir = s2;
    wrist.add(f);
    f.position.set(0, 1.3, 0);
    fingers.push(f);
  }
  // the crane: a bridge across on rails along the walls, a trolley on the bridge, a hook on a rope
  const topY = 19;
  for (const s of [-1, 1]) bx(0.9, 0.9, len - 2, mat.steel, s * 15.9, topY - 0.5, zm, g);
  const bridge = new THREE.Group();
  bridge.position.set(0, topY, 0);
  g.add(bridge);
  bx(32, 1, 1.4, acc, 0, 0.9, 0, bridge);
  const trolley = new THREE.Group();
  bridge.add(trolley);
  bx(3.2, 1, 2.6, mat.dark, 0, 0.2, 0, trolley);
  const rope = cyl(0.08, 1, mat.dark, 0, 0, 0, trolley, 6);
  const hook = new THREE.Group();
  g.add(hook);
  bx(0.9, 0.9, 0.9, mat.yellow, 0, 0, 0, hook);
  const crane = { bridge, trolley, rope, hook, topY, x: 0, z: 3, y: 14, tx: 0, tz: 3, ty: 14 };
  return { group: g, stand, racks, lamp, arm: { turret, lower, upper, wrist, fingers, base: arm, q: { yaw: 0, a1: -0.4, a2: 0.9, a3: 0, open: 0.55 } }, crane, key };
}
const m0 = (color) => new THREE.MeshStandardMaterial({ color, roughness: 1 });
// a material the models need at every change of the design is made once (a new one each time would be a new shader for the graphics card)
const once = {};
const cached = (key, make) => (once[key] ??= make());

// ---- the models, built in parts: every part has the step of the guide at which the crane sets it up
function partOf(group, id, step, fin, on = true) {
  group.userData = { id, step, on, fin: fin.clone() };
  group.position.copy(fin);
  return group;
}
// gold tape along the edges of a box
function edges(group, w, h, d, t = 0.1) {
  for (const y of [-h / 2, h / 2]) for (const z of [-d / 2, d / 2]) bx(w + t, t, t, mat.tape, 0, y, z, group);
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) bx(t, h + t, t, mat.tape, x, 0, z, group);
  for (const x of [-w / 2, w / 2]) for (const y of [-h / 2, h / 2]) bx(t, t, d + t, mat.tape, x, y, 0, group);
}
function satModel(d) {
  const root = new THREE.Group();
  const cradle = new THREE.Group();
  cyl(2.7, 0.6, mat.dark, 0, 0.3, 0, cradle, 8);
  for (const x of [-1.5, 1.5]) for (const z of [-2, 2]) cyl(0.28, 1.6, mat.steel, x, 1.1, z, cradle, 8);
  root.add(partOf(cradle, "cradle", 0, new THREE.Vector3(0, 0, 0)));
  // the bus: silver blankets with gold tape at the edges, black foil on top and at the foot, boxes and a camera on top
  const bus = new THREE.Group();
  bx(4, 4, 5.5, mat.silver, 0, 0, 0, bus);
  edges(bus, 4, 4, 5.5);
  bx(4.06, 0.9, 5.56, mat.black, 0, -1.55, 0, bus);
  bx(4.1, 0.35, 5.6, mat.black, 0, 2.05, 0, bus);
  bx(1.1, 0.9, 1.4, mat.gold, -1.2, 2.55, 1.4, bus);
  bx(1.3, 0.6, 1.0, mat.black, 1.2, 2.45, 1.7, bus);
  bx(0.8, 0.5, 0.8, mat.gold, 1.3, 2.4, -0.6, bus);
  for (const [x, z] of [[-1.6, -2.3], [1.6, -2.3], [-1.6, 2.3], [1.6, 2.3]]) cyl(0.12, 0.6, mat.steel, x, -2.3, z, bus, 8);
  sticker("REMOVE BEFORE FLIGHT", "#c8201a", "#ffffff", 2.6, 0.7, 1.0, -0.5, 2.8, bus);
  sticker("SAT-01", "#e9e9e2", "#1a1a1a", 1.4, 0.5, -1.0, 0.8, 2.78, bus);
  for (const [pts, col] of [
    [[[1.9, -0.5, 2.8], [2.6, -2.2, 3.6], [2.4, -3.8, 4.8], [3.5, -3.9, 7]], 0x2f72c8],
    [[[1.9, 0.3, 2.8], [3, -1.6, 3.2], [3.4, -3.8, 3.9], [5, -3.9, 5.5]], 0x9aa3ab],
  ]) {
    const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.14, 8), cached(`tube${col}`, () => new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, metalness: 0.2 })));
    tube.castShadow = true;
    bus.add(tube);
  }
  for (let i = 0; i < 6; i++) cyl(0.16, 0.3, mat.steel, -1.6 + i * 0.4, 2.35, -2.0, bus, 8).rotation.x = Math.PI / 2; // connectors on the top plate
  root.add(partOf(bus, "bus", 1, new THREE.Vector3(0, 4, 0)));
  // the wings
  const wings = new THREE.Group();
  const w = 3.6;
  const len = Math.min(14, 2.5 + Math.pow(d.areaM2 / 2, 0.62) * 2.4); // longer with more area (a picture, not to scale)
  const cellMat = mat.cells.clone();
  cellMat.map = mat.cells.map.clone();
  cellMat.map.needsUpdate = true;
  cellMat.map.repeat.set(Math.max(1, Math.round(len / 3.6)), 1);
  for (const s of [-1, 1]) {
    cyl(0.14, len + 2, mat.steel, s * (2 + (len + 2) / 2), 0, 0, wings, 8).rotation.z = Math.PI / 2;
    bx(len + 0.2, 0.12, w + 0.2, mat.steel, s * (2.6 + len / 2), -0.07, 0, wings);
    bx(len, 0.1, w, cellMat, s * (2.6 + len / 2), 0.03, 0, wings);
    bx(0.5, 0.5, w * 0.5, mat.gold, s * 2.2, 0, 0, wings);
  }
  wings.rotation.x = 1.1; // the wings stand up like sails, facing the front
  root.add(partOf(wings, "panels", 2, new THREE.Vector3(0, 4, 0)));
  // the battery under the bus
  const bat = new THREE.Group();
  bx(2.8, 1.2, 2.2, mat.gold, 0, 0, 0, bat);
  bx(1.4, 0.05, 0.8, mat.white, 0, 0.63, 0.4, bat);
  root.add(partOf(bat, "battery", 3, new THREE.Vector3(0, 1.1, -1.2)));
  // the instruments: a camera looking down, a dish on top, a robot arm in gold foil
  const cam = new THREE.Group();
  cyl(0.8, 1.6, mat.gold, 0, 0, 0, cam);
  cyl(0.92, 0.25, mat.black, 0, -0.8, 0, cam);
  cyl(0.62, 0.15, mat.lens, 0, -0.95, 0, cam);
  root.add(partOf(cam, "camera", 4, new THREE.Vector3(0, 1.2, 1.6), d.camera));
  const dish = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(2, 28, 10, 0, Math.PI * 2, 0, Math.PI * 0.35), cached("bowl", () => new THREE.MeshStandardMaterial({ color: 0xf2f3f4, roughness: 0.38, metalness: 0.3, side: THREE.DoubleSide, envMap: mat.steel.envMap })));
  bowl.rotation.x = Math.PI;
  bowl.position.y = 1.9;
  bowl.castShadow = true;
  dish.add(bowl);
  cyl(0.1, 2, mat.steel, 0, 0.9, 0, dish, 6);
  cyl(0.18, 1.2, mat.gold, 0, 2.6, 0, dish, 8);
  root.add(partOf(dish, "comms", 4, new THREE.Vector3(0, 6.1, 1.4), d.comms));
  const sci = new THREE.Group();
  cyl(0.8, 0.8, mat.gold, 0, 0.4, 0, sci);
  const seg1 = new THREE.Group();
  seg1.position.y = 0.8;
  seg1.rotation.z = 0.5;
  cyl(0.45, 3.4, mat.gold, 0, 1.7, 0, seg1);
  ball(0.6, mat.gold, 0, 3.5, 0, seg1);
  const seg2 = new THREE.Group();
  seg2.position.y = 3.5;
  seg2.rotation.z = -1.1;
  cyl(0.38, 3.2, mat.gold, 0, 1.6, 0, seg2);
  const head = new THREE.Group();
  head.position.y = 3.3;
  bx(1.5, 0.5, 1.5, mat.white, 0, 0.1, 0, head);
  for (const x of [-0.5, 0.5]) bx(0.4, 0.5, 0.4, mat.lens, x, 0.5, 0, head);
  seg2.add(head);
  seg1.add(seg2);
  sci.add(seg1);
  root.add(partOf(sci, "science", 4, new THREE.Vector3(0, 6.1, -1.6), d.science));
  return root;
}
const RU = 5; // units per metre of the rover
function roverModel(d) {
  const root = new THREE.Group();
  const dia = (d.wheelCm / 100) * RU;
  const clear = Math.max(dia * 0.7, 0.9);
  const L = 9, W = 5.2, H = 1.9;
  const bodyY = dia / 2 + clear + H / 2;
  const name = d.type ? d.type.toUpperCase().replace("MER", "SPIRIT") : "MARS-01";
  // the body: white painted aluminium, the deck under gold foil, the frame of the suspension
  const body = new THREE.Group();
  bx(L, H, W, mat.white, 0, 0, 0, body);
  bx(L * 0.7, 0.3, W * 0.8, mat.gold, 0, H / 2 + 0.16, 0, body);
  bx(L * 0.9, 0.2, W * 0.3, mat.black, -L * 0.02, H / 2 + 0.36, -W * 0.22, body);
  for (const s of [-1, 1]) {
    bx(L * 0.9, 0.4, 0.4, mat.steel, 0, -H / 2 - 0.2, s * (W / 2 + 0.4), body);
    for (const x of [-L * 0.4, L * 0.4]) bx(0.4, clear + H * 0.2, 0.4, mat.steel, x, -(clear + H * 0.2) / 2 - H / 2 + 0.3, s * (W / 2 + 0.4), body);
  }
  sticker(name, "#e9e9e2", "#1a1a1a", 2.4, 0.7, -2.2, 0.1, W / 2 + 0.03, body);
  for (let k = 0; k < 10; k++) cyl(0.09, 0.08, mat.dark, -L / 2 + 0.5 + k * 1.0, H / 2 + 0.02, W / 2 - 0.3, body, 6); // fasteners along the edge
  root.add(partOf(body, "chassis", 1, new THREE.Vector3(0, bodyY, 0)));
  // the wheels: aluminium with ridges (grousers) across the tread
  const wheels = new THREE.Group();
  const rows = d.wheels / 2;
  const span = L * 0.82;
  const width = Math.max(0.9, dia * 0.55);
  for (let i = 0; i < rows; i++) {
    const x = rows === 1 ? 0 : -span / 2 + (span * i) / (rows - 1);
    for (const s of [-1, 1]) {
      const wheel = new THREE.Group();
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(dia / 2, dia / 2, width, 32), mat.steel);
      drum.rotation.x = Math.PI / 2;
      drum.castShadow = true;
      wheel.add(drum);
      const n = 18;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const rib = bx(Math.max(0.12, dia * 0.07), Math.max(0.12, dia * 0.07), width * 1.02, mat.steel, Math.cos(a) * dia / 2, Math.sin(a) * dia / 2, 0, wheel);
        rib.rotation.z = a;
      }
      cyl(dia * 0.22, width * 1.1, mat.dark, 0, 0, 0, wheel, 14).rotation.x = Math.PI / 2;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        cyl(Math.max(0.05, dia * 0.025), 0.1, mat.steel, Math.cos(a) * dia * 0.15, Math.sin(a) * dia * 0.15, width * 0.58, wheel, 6).rotation.x = Math.PI / 2;
      }
      wheel.position.set(x, dia / 2, s * (W / 2 + 0.9));
      wheels.add(wheel);
    }
  }
  const wheelPart = partOf(wheels, "wheels", 2, new THREE.Vector3(0, 0, 0));
  wheelPart.userData.rad = dia / 2; // for the turning of the wheels on the test drive
  root.add(wheelPart);
  // the power: solar panel on top, or the RTG at the back
  const power = new THREE.Group();
  if (d.power === "solar") {
    const side = Math.sqrt(d.areaM2) * RU;
    const cellMat = mat.cells.clone();
    cellMat.map = mat.cells.map.clone();
    cellMat.map.needsUpdate = true;
    cellMat.map.repeat.set(Math.max(1, Math.round(side / 3)), Math.max(1, Math.round((side * 0.8) / 3)));
    bx(side + 0.2, 0.14, side * 0.8 + 0.2, mat.steel, 0, -0.1, 0, power).rotation.z = 0.1;
    bx(side, 0.12, side * 0.8, cellMat, 0, 0, 0, power).rotation.z = 0.1;
    cyl(0.18, 1.4, mat.steel, -0.6, -0.8, 0, power, 8);
  } else {
    const rtg = cyl(0.9, 4.2, cached("rtg", () => new THREE.MeshStandardMaterial({ color: 0x3b3e44, roughness: 0.4, metalness: 0.8, envMap: mat.steel.envMap })), 0, 0, 0, power);
    rtg.rotation.z = Math.PI / 2;
    for (let i = -4; i <= 4; i++) cyl(1.15, 0.1, mat.steel, i * 0.45, 0, 0, power).rotation.z = Math.PI / 2;
  }
  root.add(partOf(power, "power", 3, d.power === "solar" ? new THREE.Vector3(-0.8, bodyY + H / 2 + 1.7, 0) : new THREE.Vector3(-L / 2 - 2.3, bodyY, 0)));
  // the instruments: mast with camera and spectrometer, arm, drill
  const mast = new THREE.Group();
  cyl(0.14, 5, mat.steel, 0, 2.5, 0, mast, 8);
  bx(1.1, 0.8, 1.5, mat.black, 0, 5.2, 0, mast);
  for (const z of [-0.45, 0.45]) cyl(0.16, 0.12, mat.lens, 0.58, 5.2, z, mast, 12).rotation.z = Math.PI / 2;
  root.add(partOf(mast, "camera", 4, new THREE.Vector3(L * 0.32, bodyY + H / 2 + 0.2, 0), true));
  const spec = new THREE.Group();
  bx(1.4, 0.9, 1, mat.gold, 0, 0, 0, spec);
  cyl(0.25, 0.4, mat.lens, 0.8, 0, 0, spec, 12).rotation.z = Math.PI / 2;
  root.add(partOf(spec, "spectrometer", 4, new THREE.Vector3(L * 0.1, bodyY + H / 2 + 0.7, W * 0.25), d.spectrometer));
  const arm = new THREE.Group();
  const a1 = cyl(0.2, 4, mat.steel, 0, 0, 0, arm, 8);
  a1.rotation.z = Math.PI / 2.6;
  a1.position.set(1.7, -0.4, 0);
  const a2 = cyl(0.17, 3, mat.white, 0, 0, 0, arm, 8);
  a2.rotation.z = -Math.PI / 4;
  a2.position.set(3.4, -1.9, 0);
  root.add(partOf(arm, "arm", 4, new THREE.Vector3(L / 2, bodyY - 0.2, W * 0.28), d.arm));
  const drill = new THREE.Group();
  cyl(0.45, 1.6, mat.dark, 0, 0, 0, drill, 10);
  cyl(0.12, 2.2, mat.yellow, 0, -1.6, 0, drill, 8);
  root.add(partOf(drill, "drill", 4, new THREE.Vector3(L / 2 + 0.6, bodyY - 0.6, -W * 0.28), d.drill));
  return root;
}

// sand and gravel of Mars: a seamless texture of several sizes of noise (patches, drifts, ripples, grit and pebbles), for the colour and,
// as grey values, for the bump. One of each is made and shared.
let sandMaps = null;
function sandTexture(asBump = false) {
  if (!sandMaps) sandMaps = { map: makeSand(false), bump: makeSand(true) };
  return asBump ? sandMaps.bump : sandMaps.map;
}
// the ground of the rover's test field: one picture for the whole field, so that nothing repeats. Red sand in drifts with wind ripples,
// patches of dark basalt gravel with small stones, pale dust, and fine grain, with a height map that goes with it.
let fieldMaps = null;
function fieldTexture(asBump = false) {
  if (!fieldMaps) fieldMaps = makeFieldGround();
  if (asBump === "moon") return fieldMaps.moon; // grey grain without the wind ripples (there is no wind on the Moon)
  return asBump ? fieldMaps.bump : fieldMaps.map;
}
// (the pictures that are kept for the next opening must not keep this opening's graphics context: three.js ties the uploaded picture to it, and
// through it the whole closed scene stays in memory. Disposing only lets go of the upload; the next opening uploads it again.)
function letGoOfSharedPictures() {
  for (const set of [sandMaps, fieldMaps]) for (const t of Object.values(set ?? {})) t?.dispose?.();
}
function makeFieldGround() {
  const W = 1024;
  const H = 2560;
  const hash = (x, y) => {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const vn = (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    return hash(xi, yi) * (1 - u) * (1 - v) + hash(xi + 1, yi) * u * (1 - v) + hash(xi, yi + 1) * (1 - u) * v + hash(xi + 1, yi + 1) * u * v;
  };
  const sm = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");
    return { c, g, img: g.createImageData(W, H) };
  };
  const A = mk();
  const B = mk();
  const Cm = mk();
  const dark = [104, 68, 54];
  const lo = [122, 60, 36];
  const mid = [190, 110, 68];
  const hi = [228, 172, 124];
  const dust = [222, 182, 146];
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const x = (px / W) * 18;
      const y = (py / H) * 46;
      const drift = vn(x * 0.32, y * 0.32) * 0.55 + vn(x * 0.85, y * 0.85) * 0.3 + vn(x * 2.4, y * 2.4) * 0.15;
      const ripMask = sm(0.42, 0.62, vn(x * 0.22 + 4, y * 0.2 + 9));
      const rip = 0.5 + 0.5 * Math.sin(y * 9.5 + vn(x * 0.55, y * 0.35) * 11 + vn(x * 2, y * 2) * 1.6);
      const grain = vn(x * 38, y * 38) * 0.6 + vn(x * 110, y * 110) * 0.4;
      const gravel = sm(0.58, 0.72, vn(x * 0.42 + 11, y * 0.36 + 3) * 0.7 + vn(x * 1.4, y * 1.4) * 0.3);
      const dusty = sm(0.6, 0.78, vn(x * 0.3 + 30, y * 0.3 + 21));
      const stone = sm(0.8, 0.9, vn(x * 26, y * 26)) * gravel;
      let col = mixc(lo, mid, Math.min(1, drift * 1.25));
      col = mixc(col, hi, sm(0.55, 0.9, drift * 0.6 + rip * 0.4 * ripMask + grain * 0.15));
      col = mixc(col, dust, dusty * 0.55);
      col = mixc(col, dark, gravel * 0.42);
      col = mixc(col, [150, 142, 136], stone * 0.7);
      const shade = 0.88 + grain * 0.22 - rip * ripMask * 0.1;
      const i = (py * W + px) * 4;
      A.img.data[i] = Math.min(255, col[0] * shade);
      A.img.data[i + 1] = Math.min(255, col[1] * shade);
      A.img.data[i + 2] = Math.min(255, col[2] * shade);
      A.img.data[i + 3] = 255;
      const hgt = Math.min(1, drift * 0.45 + rip * ripMask * 0.3 + grain * 0.15 + stone * 0.5 + gravel * 0.05);
      B.img.data[i] = B.img.data[i + 1] = B.img.data[i + 2] = hgt * 255;
      B.img.data[i + 3] = 255;
      const hm = Math.min(1, drift * 0.45 + grain * 0.15 + stone * 0.5 + gravel * 0.05) * 1.25; // the same without the ripples
      Cm.img.data[i] = Cm.img.data[i + 1] = Cm.img.data[i + 2] = Math.min(255, hm * 255);
      Cm.img.data[i + 3] = 255;
    }
  }
  A.g.putImageData(A.img, 0, 0);
  B.g.putImageData(B.img, 0, 0);
  Cm.g.putImageData(Cm.img, 0, 0);
  const tex = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  return { map: tex(A.c, true), bump: tex(B.c, false), moon: tex(Cm.c, true) };
}
function makeSand(bump) {
  const S = 1024;
  // value noise on a grid that wraps round, so that the tiles meet without a seam
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const grids = {};
  const grid = (n) => (grids[n] ??= Float32Array.from({ length: n * n }, rnd));
  const noise = (x, y, n) => {
    const g = grid(n);
    const xi = Math.floor(x * n);
    const yi = Math.floor(y * n);
    const fx = x * n - xi;
    const fy = y * n - yi;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const at = (a, b) => g[(((b % n) + n) % n) * n + (((a % n) + n) % n)];
    return at(xi, yi) * (1 - u) * (1 - v) + at(xi + 1, yi) * u * (1 - v) + at(xi, yi + 1) * (1 - u) * v + at(xi + 1, yi + 1) * u * v;
  };
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const img = g.createImageData(S, S);
  const lo = [104, 52, 30];
  const mid = [184, 104, 63];
  const hi = [222, 160, 112];
  for (let py = 0; py < S; py++) {
    for (let px = 0; px < S; px++) {
      const x = px / S;
      const y = py / S;
      const patch = noise(x, y, 4) * 0.5 + noise(x, y, 8) * 0.3 + noise(x, y, 16) * 0.2; // big patches of darker and lighter ground
      const ripple = Math.sin((x * 6 + noise(x, y, 6) * 1.6) * Math.PI * 2) * 0.5 + 0.5; // low drifts all one way
      const grit = noise(x, y, 64) * 0.5 + noise(x, y, 128) * 0.3 + noise(x, y, 256) * 0.2;
      const stone = Math.max(0, noise(x, y, 96) - 0.74) * 4; // a few small stones
      const h = patch * 0.45 + ripple * 0.15 + grit * 0.3 + stone * 0.35;
      const o = (py * S + px) * 4;
      if (bump) {
        const k = Math.max(0, Math.min(1, h)) * 255;
        img.data[o] = img.data[o + 1] = img.data[o + 2] = k;
      } else {
        const t = Math.max(0, Math.min(1, (patch - 0.25) * 1.6 + (grit - 0.5) * 0.5 + stone * 0.4));
        const a = t < 0.5 ? lo : mid;
        const b = t < 0.5 ? mid : hi;
        const f = t < 0.5 ? t * 2 : (t - 0.5) * 2;
        const shade = 0.82 + grit * 0.36 - stone * 0.25;
        for (let k = 0; k < 3; k++) img.data[o + k] = Math.max(0, Math.min(255, (a[k] + (b[k] - a[k]) * f) * shade));
      }
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = bump ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
// the way a part travels: from its crate over the stand to its place
const REST = { x: 0, z: 3, y: 14 };
const SCALE_OF = { sat: 2, rov: 1.4 }; // the models are drawn larger than the hall's scale, to be seen

// ---- the island with the hall
export function openWorkshop(kind, lang, store, onClose = null, opts = {}) {
  const SCALE = SCALE_OF[kind];
  const txAll = textOf(lang);
  const tx = { ...txAll, ...txAll[kind] };
  const steps = kind === "sat" ? tx.satSteps : tx.rovSteps;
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
  const message = document.createElement("div");
  message.className = "island-msg";
  closableMessage(message, lang);
  message.hidden = true;
  message.setAttribute("role", "status");
  view.append(fade, bar, message);
  root.append(view, panel);
  if (opts.go) {
    // from the map: invisible until the hall is ready and the map has dived to the height where the picture melts in (mapGate)
    root.style.opacity = "0";
    root.style.transition = "opacity 1.1s ease-in-out";
  } else if (!opts.quick) {
    // the picture melts in over the map, with no cut
    root.style.opacity = "0";
    root.style.transition = "opacity 0.9s ease-in-out";
    requestAnimationFrame(() => requestAnimationFrame(() => (root.style.opacity = "1")));
  }
  document.body.append(root);

  const renderer = new THREE.WebGLRenderer({ antialias: Math.min(window.innerWidth, window.innerHeight) >= 700 });
  const stopMem = memWatch("workshop", renderer);
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = ISLAND_LEAN.shadow;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 1, 0.5, 60000); // wide: the camera can stand near and still see all of the model
  // a soft glow round the bright lamps (and the glints on the foil)
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(2, 2), 0.45, 0.45, 3.0));
  composer.addPass(new OutputPass());
  const resize = () => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(view);

  // the island, and the hall on its flat southern shore
  const isle = islandWorld(islandText(lang));
  const world = isle.world;
  for (const b of Object.values(isle.town.byId)) b.label.visible = false; // the names of the rocket workshop's buildings are not needed here
  isle.town.byId.satlab.b.visible = isle.town.byId.rovfield.b.visible = false; // the hall of this workshop stands at its own place
  mat = makeMats(reflectionRoom(renderer));
  for (const k of Object.keys(once)) delete once[k]; // the cached materials belong to one opening (they carry its reflections)
  scene.add(world);
  const HALL = { x: -10, z: 105, yaw: Math.atan2(0.8, 0.6) };
  const hall = buildHall(kind, tx);
  const floorY = heightAt(HALL.x, HALL.z) + 0.5;
  hall.group.position.set(HALL.x, floorY, HALL.z);
  hall.group.rotation.y = HALL.yaw;
  world.add(hall.group);
  // the trees and bushes that stand where the hall and its test field are cleared away
  world.updateMatrixWorld(true);
  {
    const inv = hall.group.matrixWorld.clone().invert();
    const v = new THREE.Vector3();
    for (const g of world.children) {
      if (g === hall.group || !g.isGroup || g.children.length < 15) continue;
      for (const c of g.children) {
        v.copy(c.position).applyMatrix4(g.matrixWorld).applyMatrix4(inv);
        if (v.x > -34 && v.x < 34 && v.z > (kind === "sat" ? -38 : -24) && v.z < (kind === "rov" ? 80 : 80)) c.visible = false;
      }
    }
  }
  const prodHolder = new THREE.Group(); // on the stand
  prodHolder.position.set(0, hall.stand.userData.top, 0);
  hall.stand.add(prodHolder);
  const lampMat = hall.lamp.material;

  // the test field of the rover, in front of the hall
  const FIELD = { z0: 19, len: 46 };
  let field = null;
  let fieldFor = null;
  const slopeY = (zp, ch) => (zp > FIELD.len * 0.5 ? (zp - FIELD.len * 0.5) * Math.tan(((ch?.slopeDeg ?? 0) * Math.PI) / 180) : 0);
  function buildField(ch) {
    field?.removeFromParent();
    field = new THREE.Group();
    const sand = new THREE.MeshStandardMaterial({ color: 0xffffff, map: fieldTexture(), bumpMap: fieldTexture(true), bumpScale: 3, roughness: 1, side: THREE.DoubleSide });
    const N = 46;
    const pos = [];
    const uv = [];
    const idx = [];
    for (let i = 0; i <= N; i++) {
      const zp = (FIELD.len * i) / N;
      for (const x of [-9, 9]) {
        pos.push(x, slopeY(zp, ch), FIELD.z0 + zp);
        uv.push(x > 0 ? 1 : 0, 1 - zp / FIELD.len);
      }
      if (i > 0) {
        const a = (i - 1) * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const top = new THREE.Mesh(geo, sand);
    top.receiveShadow = true;
    field.add(top);
    const base = bx(18, 9, FIELD.len, m0(0x6e6a63), 0, -4.6, FIELD.z0 + FIELD.len / 2, field);
    base.castShadow = false;
    // the rocks: a row of the highest of the mission across the way at 45 %, small ones elsewhere
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x86604a, map: sandTexture(), bumpMap: sandTexture(true), bumpScale: 6, roughness: 1, flatShading: true });
    const hRock = (ch?.obstacleM ?? 0.3) * RU * SCALE_OF.rov;
    const rock = (x, zp, h) => {
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(Math.max(0.3, h * 0.75), 0), rockMat);
      r.scale.set(1.15, 1, 1);
      r.position.set(x, slopeY(zp, ch) + h * 0.35, FIELD.z0 + zp);
      r.rotation.set(zp, x, 0);
      r.castShadow = r.receiveShadow = true;
      field.add(r);
    };
    for (const x of [-6, -3, 0, 3, 6]) rock(x + (x % 2) * 0.3, FIELD.len * 0.45, hRock * (x === 0 ? 1 : 0.95));
    for (let i = 0; i < 14; i++) rock(((i * 37) % 17) - 8.5, FIELD.len * (0.05 + ((i * 53) % 100) / 100 * 0.9), hRock * 0.3 * (0.4 + ((i * 29) % 10) / 10));
    // the flag at the end
    const flag = new THREE.Group();
    cyl(0.12, 6, mat.white, 0, 3, 0, flag, 6);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshStandardMaterial({ color: 0x4fe38a, side: THREE.DoubleSide }));
    cloth.position.set(1.3, 5.2, 0);
    flag.add(cloth);
    flag.position.set(0, slopeY(FIELD.len - 1.5, ch), FIELD.z0 + FIELD.len - 1.5);
    field.add(flag);
    hall.group.add(field);
    // the Moon: the same ground and rocks, grey in place of red
    if (ch.body === "moon") {
      const grey = new THREE.MeshStandardMaterial({ color: 0xb4b6bb, map: fieldTexture("moon"), bumpMap: fieldTexture("moon"), bumpScale: 4, roughness: 1, side: THREE.DoubleSide });
      // (the Moon keeps the fine ground of before in grey)
      field.traverse((o) => o.isMesh && (o.material = grey));
    }
  }

  // ---- state: the design, the step reached, the product, the crane
  let design = null;
  let step = 0;
  let prod = null;
  let carrying = null; // { part, t, phase, from }
  const queue = [];
  let lampUntil = 0;
  let lampColour = 0;
  let drive = null;
  let challenge = null;
  const reducedMotion = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const isIncluded = (p) => p.userData.on !== false;
  // placed: the part stands in its place on the stand; the others wait in their crate (or are on the hook)
  function placeAll(upTo) {
    for (const p of prod.children) {
      p.userData.placed = p.userData.step <= upTo;
      if (p.userData.placed) p.position.copy(p.userData.fin);
    }
  }
  function applyVisibility() {
    if (!prod) return;
    for (const p of prod.children) p.visible = isIncluded(p) && (p.userData.placed || p === carrying?.part);
  }
  function rebuildProduct() {
    peek?.off();
    const keep = prod ? { pos: prod.position.clone(), rot: prod.rotation.clone() } : null;
    prod?.traverse((o) => o.geometry?.dispose?.()); // the shapes of the old model go back to the graphics memory (the materials are shared)
    prod?.removeFromParent();
    // a real rover is drawn at its true size: its wheels and panel are worked out so that they come out right after the scaling
    const size = kind === "rov" ? ROVERS[design.type]?.size ?? 1 : 1;
    prod = kind === "sat" ? satModel(design) : roverModel(size === 1 ? design : { ...design, wheelCm: design.wheelCm / size, areaM2: design.areaM2 / (size * size) });
    prod.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = true));
    prod.scale.setScalar(SCALE * size);
    prodHolder.add(prod);
    if (keep && drive) {
      prod.position.copy(keep.pos);
      prod.rotation.copy(keep.rot);
    }
    queue.length = 0;
    carrying = null;
    placeAll(step);
    applyVisibility();
  }
  function goStep(n) {
    n = Math.max(0, Math.min(steps.length - 1, n));
    if (n === step) return;
    peek?.off();
    const forward = n > step;
    step = n;
    if (step === steps.length - 1) book?.unlock(1); // the tour is through: the missions open up
    if (design) {
      if (forward && !reducedMotion) {
        // the crane brings the parts of the steps passed, one after the other
        for (const p of prod.children) {
          if (p.userData.step <= step && isIncluded(p) && !p.userData.placed && p !== carrying?.part && !queue.includes(p)) queue.push(p);
          if (!isIncluded(p)) p.userData.placed = p.userData.step <= step;
        }
        queue.sort((x, y) => x.userData.step - y.userData.step);
      } else {
        queue.length = 0;
        carrying = null;
        placeAll(step);
      }
      // the model of the rover goes back to the stand when the test is left
      if (drive && step < steps.length - 1) {
        drive = null;
        resetRover();
      }
      applyVisibility();
    }
    drawGuide();
  }
  // to a step without the crane (the test of the rover needs the whole rover at once)
  function jumpTo(n) {
    queue.length = 0;
    carrying = null;
    step = n;
    placeAll(step);
    applyVisibility();
    drawGuide();
  }
  function resetRover() {
    if (!prod || kind !== "rov") return;
    prod.position.set(0, 0, 0);
    prod.rotation.set(0, 0, 0, "YXZ");
    message.hidden = true;
  }

  world.updateMatrixWorld(true);
  // the camera: first a quick way down to the hall, then turning around it
  const HOME = hall.group.localToWorld(kind === "sat" ? new THREE.Vector3(14, 20, 40) : new THREE.Vector3(22, 36, 56)); // the satellite is looked at from close by
  const AIM = hall.group.localToWorld(new THREE.Vector3(0, kind === "rov" ? 5 : 7, kind === "rov" ? 14 : 3));
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = kind === "rov" ? 5 : 14; // the smallest rover, Sojourner, is looked at from near
  controls.maxDistance = 700;
  controls.target.copy(AIM);
  controls.enabled = false;
  const INTRO_S = opts.quick ? 1.8 : 3.2; // coming from another workshop the way is short
  const INTRO_UP = opts.quick ? new THREE.Vector3(40, 220, 80) : new THREE.Vector3(60, 700, 120);
  camera.position.copy(HOME).add(INTRO_UP);
  const intro = { t: reducedMotion ? 99 : 0, dur: INTRO_S, began: !opts.go, done: false };
  const introStart = HOME.clone().add(INTRO_UP);
  let introAt = (u) => camera.position.lerpVectors(introStart, HOME, ease(u));
  const finishIntro = () => {
    intro.done = true;
    speakStep(); // the guide reads by itself on arrival (only while the voice switch of the page is on)
    camera.position.copy(HOME);
    controls.target.copy(AIM);
    controls.enabled = true;
    fade.style.opacity = "0";
    skip.hidden = true;
  };
  skip.addEventListener("click", finishIntro);
  // A press on the satellite or the rover, or on a machine of the hall: the camera goes to it, and a drag turns round it.
  // A press on empty floor goes back.
  let glide = null;
  let round = false;
  const flyTo = (pos, aim) => (glide = { t: 0, pos0: camera.position.clone(), aim0: controls.target.clone(), pos, aim });
  controls.addEventListener("start", () => (glide = null)); // the visitor takes the camera
  onPress({
    dom: renderer.domElement,
    camera,
    controls,
    objects: () => (prod ? [prod] : []),
    whole: (o) => o === prod || o.parent === prod,
    picked(o) {
      if (!o) {
        if (round) flyTo(HOME.clone(), AIM.clone());
        round = false;
        return;
      }
      round = true;
      const bounds = new THREE.Box3().setFromObject(o);
      const aim = bounds.getCenter(new THREE.Vector3());
      const dist = Math.min(90, Math.max(controls.minDistance + 1, bounds.getSize(new THREE.Vector3()).length() * 1.5));
      flyTo(aim.clone().addScaledVector(camera.position.clone().sub(aim).normalize(), dist), aim); // from the same side as now
    },
  });
  if (reducedMotion) finishIntro();

  // ---- the hooks of the panel
  let book = null; // the chapters of the panel
  let peek = null; // the two "show me" buttons
  const hooks = {
    showBuild() {
      book?.show(2);
    },
    showTest() {
      book?.show(3);
    },
    flat: kind === "sat" ? undefined : false,
    change(d, _r, ch) {
      const first = !design;
      design = d;
      if (kind === "rov" && ch) {
        challenge = ch;
        if (fieldFor !== ch.id) {
          fieldFor = ch.id;
          buildField(ch);
        }
      }
      const wasDriving = !!drive;
      rebuildProduct();
      if (wasDriving) applyVisibility();
      // another rover, another size: the camera comes to it again
      if (kind === "rov" && !first && (design.type ?? "") !== framedType) {
        frameProduct();
        camera.position.copy(HOME);
      }
      if (first) {
        // a saved design is not built before the eyes: the parts stand ready for step 1
        applyVisibility();
      }
    },
    check(ok, words) {
      lampColour = ok ? 0x3cff7a : 0xff4a3a;
      lampUntil = clock.elapsedTime + 9;
      message.textContent = ok ? tx.lamp.ok : tx.lamp.bad;
      message.classList.toggle("bad", !ok);
      message.hidden = false;
      if (ok) goStep(steps.length - 1);
    },
    run(r, words) {
      peek?.off();
      if (kind !== "rov" || !prod) return;
      jumpTo(steps.length - 1);
      resetRover();
      drive = { t: 0, end: r.stuck ?? 1, stuck: r.stuck, ok: r.ok, words, done: false };
      message.hidden = true;
      applyVisibility();
    },
  };

  // ---- the guide, over the panel of the simulation
  const guide = document.createElement("div");
  guide.className = "island-guide area-guide";
  const gHead = document.createElement("div");
  gHead.className = "island-guide-head";
  const gTitle = document.createElement("h3");
  const gText = document.createElement("p");
  const gRow = document.createElement("div");
  gRow.className = "island-guide-row";
  const prev = document.createElement("button");
  prev.type = "button";
  prev.className = "uni-link";
  prev.textContent = tx.prev;
  const next = document.createElement("button");
  next.type = "button";
  next.className = "uni-primary";
  const dots = document.createElement("span");
  dots.className = "island-guide-dots";
  // every step the visitor opens is read aloud (only with a voice on the device, and only while the voice switch of the page is on)
  const speakStep = () => readAloud(lang, [steps[step].join(". ").replace(/([?!.])\. /g, "$1 ")], null);
  const stepBy = (n) => {
    const before = step;
    goStep(n);
    if (step !== before) speakStep();
  };
  prev.addEventListener("click", () => stepBy(step - 1));
  next.addEventListener("click", () => stepBy(step + 1));
  gRow.append(prev, dots, next);
  gHead.append(gTitle, readToggle(lang, () => [steps[step].join(". ").replace(/([?!.])\. /g, "$1 ")])); // start and stop the reading
  guide.append(gHead, gText, gRow);
  function drawGuide() {
    const [name, text] = steps[step];
    gTitle.textContent = `${tx.step} ${step + 1}/${steps.length}: ${name}`;
    gText.textContent = text;
    prev.disabled = step === 0;
    next.disabled = step === steps.length - 1;
    next.textContent = step === steps.length - 1 ? tx.last : tx.next;
    dots.replaceChildren(
      ...steps.map((_, i) => {
        const d = document.createElement("button");
        d.type = "button";
        d.className = `island-guide-dot${i === step ? " on" : i < step ? " done" : ""}`;
        d.setAttribute("aria-label", `${tx.step} ${i + 1}`);
        d.addEventListener("click", () => stepBy(i));
        return d;
      })
    );
  }
  const note = document.createElement("p");
  note.className = "hint";
  note.textContent = tx.model;
  panel.append(guide); // (no buttons Rocket / Satellite / Rover at the top, as in the rocket workshop)
  drawGuide();
  const widget = kind === "sat" ? satelliteWidget(lang, store, hooks) : roverWidget(lang, store, hooks);
  panel.append(widget, note, ...[lazySlots(lang, isle, renderer)].filter(Boolean));
  // a picture of each of NASA's rovers, taken from the same model that stands in the hall
  if (kind === "rov") {
    const studio = new THREE.Scene();
    studio.background = new THREE.Color(0x1b2236);
    const lamp = new THREE.DirectionalLight(0xfff1dc, 2.6);
    lamp.position.set(8, 14, 10);
    studio.add(new THREE.HemisphereLight(0xcfe0ff, 0x4a3b30, 1.6), lamp);
    const eye = new THREE.PerspectiveCamera(30, 320 / 220, 0.1, 2000);
    const ratio = renderer.getPixelRatio();
    renderer.setPixelRatio(1);
    renderer.setSize(320, 220, false);
    for (const [id, real] of Object.entries(ROVERS)) {
      const img = widget.querySelector(`.rov-type[data-id="${id}"] img`);
      if (!img) continue;
      const d = { ...real.design, type: id };
      const model = roverModel({ ...d, wheelCm: d.wheelCm / real.size, areaM2: d.areaM2 / (real.size * real.size) });
      for (const part of model.children) {
        part.position.copy(part.userData.fin);
        part.visible = isIncluded(part);
      }
      studio.add(model);
      const box = new THREE.Box3();
      model.updateMatrixWorld(true);
      for (const part of model.children) if (part.visible) box.expandByObject(part);
      const middle = box.getCenter(new THREE.Vector3());
      const radius = box.getSize(new THREE.Vector3()).length() / 2;
      eye.position.set(0.62, 0.42, 0.66).normalize().multiplyScalar(radius * 2.95).add(middle);
      eye.lookAt(middle);
      renderer.render(studio, eye);
      img.src = renderer.domElement.toDataURL("image/jpeg", 0.88); // read at once, before the next picture of the hall is drawn
      studio.remove(model);
      model.traverse((o) => o.geometry?.dispose?.());
    }
    renderer.setPixelRatio(ratio);
    resize();
  }
  const titleCard = widget.querySelector(":scope > .rk-head");
  if (titleCard) panel.prepend(titleCard); // the name of the workshop stands at the top, as with the rocket
  // two things to look at in the chapter "Verstehen"
  const pk = peekText(lang, kind);
  let apart = null; // the parts pulled away from the middle
  let folded = 1; // where the solar wings of the satellite go: 1 open, 0.18 folded
  let person = null;
  const whole = () => {
    if (!intro.done || !prod || drive) return false;
    jumpTo(steps.length - 1);
    return true;
  };
  // "Take apart": the finished product is carried out in front of the hall onto a round pad and drawn as an exploded view, with the name of
  // every part written at it on a tag with a line.
  const SHOW = kind === "sat" ? { x: 0, z: 54, r: 22 } : { x: -26, z: 44, r: 16 };
  let outside = null; // { pad, tags, lifted, home }
  const names = PART_NAMES[lang] ?? PART_NAMES.en;
  const clearOutside = () => {
    if (!outside) return;
    for (const t of outside.tags) {
      t.sprite.material.map?.dispose();
      t.sprite.material.dispose();
      t.line.geometry.dispose();
      t.line.material.dispose();
    }
    outside.tagGroup.removeFromParent();
    outside.pad.removeFromParent();
    hall.stand.add(prodHolder);
    prodHolder.position.set(0, hall.stand.userData.top, 0);
    prodHolder.rotation.y = 0;
    outside = null;
  };
  function groundOutside() {
    // the height of the ground where the pad stands, in the frame of the hall
    world.updateMatrixWorld(true);
    const wp = hall.group.localToWorld(new THREE.Vector3(SHOW.x, 0, SHOW.z));
    return heightAt(wp.x, wp.z) - floorY;
  }
  const pullApart = {
    icon: "🧩",
    label: pk.apart,
    note: () => pk.apartNote,
    start() {
      if (!whole()) return false;
      // the pad in front of the hall
      const ground = groundOutside();
      const pad = new THREE.Group();
      pad.position.set(SHOW.x, ground, SHOW.z);
      const disc = cyl(SHOW.r, 6, m0(0x6e6c68), 0, -2.8, 0, pad, 64);
      const ring = new THREE.Mesh(new THREE.RingGeometry(SHOW.r - 1.6, SHOW.r - 0.9, 64), new THREE.MeshBasicMaterial({ color: 0xf2f0e8, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.22;
      pad.add(disc, ring);
      hall.group.add(pad);
      // the product moves from the stand to the pad
      pad.add(prodHolder);
      prodHolder.rotation.y = 0;
      prodHolder.position.set(0, 0.2, 0);
      outside = { pad, tags: [], tagGroup: new THREE.Group(), pieces: [] };
      scene.add(outside.tagGroup);
      pad.updateMatrixWorld(true);
      prodHolder.updateMatrixWorld(true);
      const s = prod.scale.x;
      const pieces = prod.children.filter((p) => isIncluded(p) && p.userData.id !== "cradle");
      const mid = new THREE.Box3();
      for (const p of pieces) mid.expandByObject(p);
      const centre = prod.worldToLocal(mid.getCenter(new THREE.Vector3()));
      const boxOf = (p) => new THREE.Box3().setFromObject(p);
      const spread = kind === "sat" ? 2.1 : 1.7;
      const extra = kind === "sat" ? { panels: [0, 1, -9], comms: [-5, 2, 3], science: [5, 2, -3], camera: [0, 0, 3] } : { chassis: [0, 7, 0], camera: [0, 3, 0], spectrometer: [0, 3, 2], arm: [4, 0, 3], drill: [4, 0, -3], power: [0, 3, 0] };
      const list = [];
      const all = new THREE.Box3();
      for (const p of pieces) {
        const bb = boxOf(p);
        const c = prod.worldToLocal(bb.getCenter(new THREE.Vector3()));
        const way = c.clone().sub(centre).multiplyScalar(spread);
        const ex = extra[p.userData.id];
        if (ex) way.add(new THREE.Vector3(...ex));
        if (way.y < -0.6) {
          way.z += (-0.6 - way.y) * 1.3; // what lies low goes forward instead of down into the pad
          way.y = -0.6;
        }
        if (p.userData.id === "wheels") {
          // each wheel goes sideways on its own; the others stay where the wheels are
          for (const w of p.children) {
            w.userData.fin = w.position.clone();
            list.push([w, new THREE.Vector3(0, 0, Math.sign(w.position.z || 1) * 5.5)]);
          }
          way.set(0, 0, 0);
        } else {
          list.push([p, way]);
        }
        const moved = bb.clone().translate(way.clone().multiplyScalar(s));
        all.union(moved);
        outside.pieces.push({ p, way, c, bb, local: p.worldToLocal(bb.getCenter(new THREE.Vector3())) });
      }
      // everything stays above the pad: lift the whole product if a part would go into it
      const padTop = pad.getWorldPosition(new THREE.Vector3()).y + 0.2;
      const deficit = padTop + 1.2 - all.min.y;
      if (deficit > 0) prodHolder.position.y += deficit;
      outside.lifted = Math.max(0, deficit);
      apart = { k: 0, to: 1, list, tagged: false, bounds: all };
      // the camera: far enough to show the whole drawing, from the front and a little from above
      const size = all.getSize(new THREE.Vector3());
      const radius = Math.max(size.length() * 0.5, 14);
      const aimL = new THREE.Vector3(SHOW.x, ground + outside.lifted + radius * 0.45, SHOW.z);
      const dist = kind === "sat" ? Math.max(radius * 1.55, 30) : Math.max(radius * 2.3, 34);
      const posL = aimL.clone().add(new THREE.Vector3(0.42, 0.34, 1).normalize().multiplyScalar(dist));
      flyTo(hall.group.localToWorld(posL), hall.group.localToWorld(aimL));
    },
    stop() {
      for (const [p] of apart?.list ?? []) p.position.copy(p.userData.fin);
      apart = null;
      clearOutside();
      flyTo(HOME.clone(), AIM.clone());
    },
  };
  // the tags are made once the parts have reached their places
  function addTags() {
    for (const { p, c, local } of outside.pieces) {
      const text = names[`${kind}.${p.userData.id}`] ?? p.userData.id;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTexture(text), depthTest: false, transparent: true, sizeAttenuation: false, toneMapped: false }));
      sprite.scale.set(0.26, 0.065, 1);
      sprite.renderOrder = 20;
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.9, toneMapped: false }));
      line.renderOrder = 19;
      line.frustumCulled = false;
      outside.tagGroup.add(line, sprite);
      outside.tags.push({ part: p, sprite, line, local, c });
    }
    // where each tag stands: away from the middle of the drawing, sideways first, so the tags do not cover each other
    outside.tags.forEach((t) => (t.base = new THREE.Vector3()));
    const mid = new THREE.Vector3();
    outside.tags.forEach((t) => mid.add(t.part.getWorldPosition(new THREE.Vector3())));
    mid.divideScalar(Math.max(1, outside.tags.length));
    const order = [...outside.tags].sort((a, b) => b.part.getWorldPosition(new THREE.Vector3()).y - a.part.getWorldPosition(new THREE.Vector3()).y);
    const half = Math.max(apart.bounds.getSize(new THREE.Vector3()).x * 0.5, 10);
    order.forEach((t, i) => {
      const side = i % 2 ? 1 : -1;
      t.off = new THREE.Vector3(side * (half * 0.55 + 5), (order.length / 2 - i) * (half * 0.18) + 2, 4);
    });
  }
  const second =
    kind === "sat"
      ? {
          icon: "🚀",
          label: pk.fold,
          note: () => pk.foldNote,
          start() {
            if (!whole()) return false;
            folded = 0.18;
          },
          stop: () => (folded = 1),
        }
      : {
          icon: "🧍",
          label: pk.man,
          note() {
            const b = new THREE.Box3().setFromObject(prod);
            const s = b.getSize(new THREE.Vector3());
            return pk.manNote((Math.max(s.x, s.z) / (RU * SCALE)).toLocaleString(lang, { maximumFractionDigits: 1 }));
          },
          start() {
            if (!whole()) return false;
            const tall = 1.75 * RU * SCALE; // 1.75 m in the measure of the drawn rover
            person = new THREE.Group();
            const skin = new THREE.MeshStandardMaterial({ color: 0x3f7fd0, roughness: 0.7 });
            const add = (geo, x, y) => {
              const m = new THREE.Mesh(geo, skin);
              m.position.set(x * tall, y * tall, 0);
              m.castShadow = true;
              person.add(m);
            };
            add(new THREE.SphereGeometry(0.065 * tall, 20, 14), 0, 0.935);
            add(new THREE.CapsuleGeometry(0.095 * tall, 0.24 * tall, 6, 14), 0, 0.66);
            for (const side of [-1, 1]) {
              add(new THREE.CapsuleGeometry(0.047 * tall, 0.38 * tall, 4, 10), side * 0.055, 0.24);
              add(new THREE.CapsuleGeometry(0.03 * tall, 0.3 * tall, 4, 10), side * 0.14, 0.62);
            }
            prodHolder.updateMatrixWorld(true);
            const b = new THREE.Box3().setFromObject(prod);
            const at = prodHolder.worldToLocal(new THREE.Vector3(b.max.x + 0.22 * tall, b.min.y, (b.min.z + b.max.z) / 2));
            person.position.copy(at);
            prodHolder.add(person);
            flyTo(AIM.clone().add(HOME.clone().sub(AIM).multiplyScalar(1.35)), AIM.clone()); // both in the picture
          },
          stop() {
            person?.traverse((o) => o.geometry?.dispose?.());
            person?.removeFromParent();
            person = null;
            flyTo(HOME.clone(), AIM.clone());
          },
        };
  // ---- free driving on the Moon (rover only): the island is hidden, the rover stands on a field of craters under a black sky, and the
  // visitor drives it with W A S D or the arrow keys, or with the stick on the screen of a phone.
  const MOON_TEXT = {
    en: ["Drive on the Moon", "Drive with W A S D; the arrow keys turn the view round the rover. On a phone use the stick on the screen. Craters tilt the rover, and the wheels turn with the way. Press the button again to leave."],
    de: ["Auf dem Mond fahren", "Mit W A S D fahren, mit den Pfeiltasten drehst du die Ansicht um den Rover. Am Handy mit dem Steuerkreis auf dem Bildschirm. Krater neigen den Rover, die Räder drehen sich mit. Den Knopf nochmal drücken zum Beenden."],
    ja: ["月面を走る", "W A S D で走行、矢印キーでローバーの周りの視点を回します。スマホでは画面のスティックを使います。クレーターで車体が傾き、車輪が回ります。もう一度押すと終了。"],
    bg: ["Карай по Луната", "Карай с W A S D; стрелките въртят гледната точка около ровъра. На телефон — с кръга на екрана. Кратерите накланят ровъра, колелата се въртят. Натисни пак бутона, за да излезеш."],
  };
  // the ice mission on the Moon: drive to the crater with the blue marker, drill there (stand still), and bring the ice back to the landing place
  const ICE_TEXT = {
    en: { go: "Drive to the ice crater (blue marker)", drill: "Drilling: hold still", back: "Ice on board. Back to the landing place", done: "Mission done: ice brought home!", nodrill: "This rover has no drill. Pick one in the build step, then come back.", m: "m" },
    de: { go: "Fahre zum Eis-Krater (blaue Markierung)", drill: "Bohren: stehen bleiben", back: "Eis an Bord. Zurück zur Landestelle", done: "Mission geschafft: Eis geholt!", nodrill: "Dieser Rover hat keinen Bohrer. Wähle einen im Bau und komm wieder.", m: "m" },
    ja: { go: "氷のクレーターへ(青い目印)", drill: "掘削中:止まったまま", back: "氷を積んだ。着陸地点へ戻ろう", done: "ミッション達成:氷を持ち帰った!", nodrill: "このローバーにはドリルがありません。製作で選んでから来てください。", m: "m" },
    bg: { go: "Карай до ледения кратер (синия знак)", drill: "Пробиване: стой на място", back: "Ледът е на борда. Обратно при кацането", done: "Мисията е изпълнена: ледът е донесен!", nodrill: "Този ровър няма бургия. Избери я при изграждането и се върни.", m: "м" },
  };
  const ICE = { x: 150, z: -170, r: 70 };
  let moon = null;
  const moonBowls = (() => {
    let seed = 12345;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const bowls = Array.from({ length: 46 }, () => ({ x: (rnd() - 0.5) * 760, z: (rnd() - 0.5) * 760, r: 22 + rnd() * rnd() * 110 })).filter((c) => Math.hypot(c.x, c.z) > c.r + 30 && Math.hypot(c.x - ICE.x, c.z - ICE.z) > c.r + ICE.r); // the start is free
    return [...bowls, { ...ICE }]; // and the ice crater is a deep one of its own
  })();
  const moonHeight = (x, z) => {
    let h = Math.sin(x * 0.045) * Math.cos(z * 0.038) * 1.6 + Math.sin(x * 0.19 + z * 0.13) * 0.28;
    for (const c of moonBowls) {
      const d = Math.hypot(x - c.x, z - c.z) / c.r;
      if (d < 1.4) h += -c.r * 0.16 * Math.max(0, 1 - d * d) + c.r * 0.045 * Math.exp(-(((d - 1.04) / 0.16) ** 2));
    }
    return h;
  };
  function startMoon() {
    if (!whole() || drive) return false;
    const group = new THREE.Group();
    // the ground: a big grid lifted by the craters, grey, with the fine grain of the test field repeated over it
    const geo = new THREE.PlaneGeometry(800, 800, 220, 220);
    geo.rotateX(-Math.PI / 2);
    const pa = geo.attributes.position;
    for (let i = 0; i < pa.count; i++) pa.setY(i, moonHeight(pa.getX(i), pa.getZ(i)));
    geo.computeVertexNormals();
    const rep = (t) => {
      const c = t.clone();
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(15, 6); // one tile 53 m by 133 m, the same grain size in both directions
      c.needsUpdate = true;
      return c;
    };
    const ground = new THREE.Mesh(geo, withoutRepeat(new THREE.MeshStandardMaterial({ color: 0xc4c5ca, map: rep(fieldTexture("moon")), bumpMap: rep(fieldTexture("moon")), bumpScale: 1.5, roughness: 1 })));
    ground.receiveShadow = true;
    group.add(ground);
    // stones
    const stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x8f9096, roughness: 1, flatShading: true }), 420);
    const dm = new THREE.Object3D();
    let seed = 777;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 420; i++) {
      const x = (rnd() - 0.5) * 780;
      const z = (rnd() - 0.5) * 780;
      const r = 0.5 + rnd() * rnd() * 5;
      dm.position.set(x, moonHeight(x, z) - r * 0.1, z); // bedded in: no stone hovers
      dm.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
      dm.scale.set(r * 1.2, r * 0.8, r);
      dm.updateMatrix();
      stones.setMatrixAt(i, dm.matrix);
    }
    stones.castShadow = stones.receiveShadow = true;
    group.add(stones);
    // the ice crater: a blue glow and a tall beam to find it from afar, and the landing place with a flag
    const iceY = moonHeight(ICE.x, ICE.z);
    const marker = new THREE.Group();
    marker.position.set(ICE.x, iceY, ICE.z);
    const iceMat = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, emissive: 0x2a7cff, emissiveIntensity: 1.2, roughness: 0.2, metalness: 0.1 });
    for (let i = 0; i < 9; i++) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), iceMat);
      const a = (i / 9) * Math.PI * 2;
      const rr = 3 + (i % 3) * 3;
      crystal.position.set(Math.cos(a) * rr, 1.2 + (i % 4) * 0.4, Math.sin(a) * rr);
      crystal.scale.set(0.9, 1.8 + (i % 3) * 0.9, 0.9);
      crystal.rotation.set(0.2 * i, i, 0.15 * i);
      marker.add(crystal);
    }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 90, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    beam.position.y = 45;
    const glow = new THREE.PointLight(0x4aa8ff, 900, 70, 1.6);
    glow.position.y = 6;
    marker.add(beam, glow);
    group.add(marker);
    const pole = new THREE.Group();
    pole.position.set(0, moonHeight(0, 0), 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9, 6), new THREE.MeshStandardMaterial({ color: 0xdddddd }));
    mast.position.y = 4.5;
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.6), new THREE.MeshStandardMaterial({ color: 0x4fe38a, side: THREE.DoubleSide, emissive: 0x0f4a26 }));
    cloth.position.set(2.1, 7.7, 0);
    const padL = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 0.3, 32), new THREE.MeshStandardMaterial({ color: 0xe9e6dc, roughness: 0.9 }));
    padL.position.y = 0.15;
    pole.add(mast, cloth, padL);
    group.add(pole);
    // black sky with stars, the Earth, and a low hard sun
    const starPts = new Float32Array(1800 * 3);
    for (let i = 0; i < 1800; i++) {
      const u = rnd() * 2 - 1;
      const a = rnd() * Math.PI * 2;
      const q = Math.sqrt(1 - u * u);
      starPts.set([Math.cos(a) * q * 1800, Math.abs(u) * 1800 * 0.9 + 40, Math.sin(a) * q * 1800], i * 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(starPts, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false, fog: false }));
    group.add(stars);
    const earth = new THREE.Mesh(new THREE.SphereGeometry(70, 40, 24), new THREE.MeshStandardMaterial({ color: 0x3b78c8, emissive: 0x1a3a6e, emissiveIntensity: 0.8, roughness: 0.8 }));
    earth.position.set(-700, 520, -1100);
    group.add(earth);
    const sun = new THREE.DirectionalLight(0xfffaf0, 3.4);
    sun.position.set(180, 90, 120);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = sc.bottom = -70;
    sc.right = sc.top = 70;
    sc.near = 1;
    sc.far = 600;
    sun.shadow.bias = -0.0005;
    group.add(sun, sun.target, new THREE.HemisphereLight(0x8d94a8, 0x2a2a30, 0.22));
    scene.add(group);
    // the rover leaves the stand and stands at the start
    const home = { parent: prod.parent, pos: prod.position.clone(), rot: prod.rotation.clone() };
    const size = new THREE.Box3().setFromObject(prod).getSize(new THREE.Vector3());
    group.add(prod);
    const wheelsOf = prod.children.find((p) => p.userData.id === "wheels");
    moon = { group, sun, home, keys: new Set(), stick: { x: 0, y: 0 }, orbit: { az: 0, el: 0.3 }, x: 0, z: 0, yaw: 0, v: 0, turn: 0, dist: 0, len: Math.max(size.x, size.z), wheelsOf, bg: scene.background, fog: scene.fog, hud: null, onKey: null, onUp: null };
    scene.background = new THREE.Color(0x000000);
    scene.fog = null;
    world.visible = false;
    controls.enabled = false;
    controls.minDistance = 1;
    // the screen: a stick for the thumb (shown on touch screens) and a line with the keys
    const hud = document.createElement("div");
    hud.className = "moon-hud";
    hud.innerHTML = '<div class="moon-goal"><b class="moon-arrow">▲</b><span></span><i></i></div><div class="moon-keys"></div><div class="moon-stick" hidden><i></i></div>';
    hud.querySelector(".moon-keys").textContent = "W A S D · ← → ↑ ↓";
    view.append(hud);
    moon.hud = hud;
    moon.ice = { phase: !design?.drill ? "nodrill" : "go", drill: 0, told: 0 };
    moon.goalEl = hud.querySelector(".moon-goal");
    const stickEl = hud.querySelector(".moon-stick");
    const knob = stickEl.querySelector("i");
    if (window.matchMedia?.("(pointer: coarse)").matches || navigator.maxTouchPoints > 0) stickEl.hidden = false;
    const setStick = (ev) => {
      const r = stickEl.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      let dx = (ev.clientX - cx) / (r.width / 2);
      let dy = (ev.clientY - cy) / (r.height / 2);
      const m = Math.hypot(dx, dy);
      if (m > 1) (dx /= m), (dy /= m);
      moon.stick.x = dx;
      moon.stick.y = -dy;
      knob.style.transform = `translate(${dx * 38}px, ${dy * 38}px)`;
    };
    let held = false;
    stickEl.addEventListener("pointerdown", (ev) => {
      held = true;
      stickEl.setPointerCapture(ev.pointerId);
      setStick(ev);
    });
    stickEl.addEventListener("pointermove", (ev) => held && setStick(ev));
    const release = () => {
      held = false;
      moon.stick.x = moon.stick.y = 0;
      knob.style.transform = "";
    };
    stickEl.addEventListener("pointerup", release);
    stickEl.addEventListener("pointercancel", release);
    moon.onKey = (ev) => {
      if (!root.isConnected) return stopMoon();
      if (/INPUT|TEXTAREA|SELECT/.test(ev.target?.tagName ?? "")) return;
      const k = ev.key.toLowerCase();
      if (!["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      if (ev.type === "keydown") moon.keys.add(k);
      else moon.keys.delete(k);
    };
    window.addEventListener("keydown", moon.onKey, true); // (capture: the keys are ours while driving, the page behind must not move)
    window.addEventListener("keyup", moon.onKey, true);
    if (DEV) window.__moon = moon; // only for checking while developing
    stepMoon(0);
  }
  function stopMoon() {
    if (!moon) return;
    window.removeEventListener("keydown", moon.onKey, true);
    window.removeEventListener("keyup", moon.onKey, true);
    moon.hud?.remove();
    scene.background = moon.bg;
    scene.fog = moon.fog;
    world.visible = true;
    moon.group.traverse((o) => {
      if (o !== prod && !prod.getObjectById?.(o.id)) {
        o.geometry?.dispose?.();
        if (o.material && !Array.isArray(o.material)) o.material.dispose?.();
      }
    });
    scene.remove(moon.group);
    moon.home.parent.add(prod);
    prod.position.copy(moon.home.pos);
    prod.rotation.copy(moon.home.rot);
    for (const w of moon.wheelsOf?.children ?? []) w.rotation.z = 0;
    controls.enabled = true;
    controls.minDistance = 5;
    const keep = moon;
    moon = null;
    flyTo(HOME.clone(), AIM.clone());
    return keep;
  }
  // one step of the drive: the keys or the stick set speed and turn, the rover follows the ground, the camera follows the rover
  function stepMoon(dt) {
    const m = moon;
    const up = m.keys.has("w");
    const down = m.keys.has("s");
    const left = m.keys.has("a");
    const right = m.keys.has("d");
    // the arrow keys turn the view round the rover (left and right) and raise or lower it (up and down); W A S D drive
    m.orbit.az += ((m.keys.has("arrowleft") ? 1 : 0) - (m.keys.has("arrowright") ? 1 : 0)) * 1.7 * dt;
    m.orbit.el = Math.max(-0.2, Math.min(1, m.orbit.el + ((m.keys.has("arrowup") ? 1 : 0) - (m.keys.has("arrowdown") ? 1 : 0)) * 0.8 * dt));
    const thr = Math.max(-1, Math.min(1, (up ? 1 : 0) - (down ? 1 : 0) + m.stick.y));
    const str = Math.max(-1, Math.min(1, (left ? 1 : 0) - (right ? 1 : 0) - m.stick.x));
    const top = m.len * 0.55; // body lengths per second
    m.v += ((thr > 0 ? thr * top : thr * top * 0.4) - m.v) * (1 - Math.exp(-dt * 1.6));
    m.turn += (str * 0.9 - m.turn) * (1 - Math.exp(-dt * 4));
    m.yaw += m.turn * dt * Math.min(1, 0.35 + Math.abs(m.v) / (top * 0.5)) * (m.v < -0.01 ? -1 : 1);
    const fx = Math.cos(m.yaw);
    const fz = -Math.sin(m.yaw);
    m.x = Math.max(-380, Math.min(380, m.x + fx * m.v * dt));
    m.z = Math.max(-380, Math.min(380, m.z + fz * m.v * dt));
    m.dist += m.v * dt;
    // the four points under the wheels give height, pitch and roll
    const hl = m.len * 0.4;
    const hw = m.len * 0.22;
    const rx = -fz; // the right side of the rover
    const rz = fx;
    const H = (a, b) => moonHeight(m.x + fx * a + rx * b, m.z + fz * a + rz * b);
    const hf = H(hl, 0);
    const hb = H(-hl, 0);
    const hr = H(0, hw);
    const hlft = H(0, -hw);
    const y = (hf + hb + hr + hlft) / 4;
    const pitch = Math.atan2(hf - hb, hl * 2);
    const roll = Math.atan2(hlft - hr, hw * 2);
    prod.position.set(m.x, y + 0.05, m.z);
    prod.rotation.set(roll, m.yaw, pitch, "YZX");
    if (m.wheelsOf?.userData.rad) for (const w of m.wheelsOf.children) w.rotation.z = -(m.dist / prod.scale.x) / m.wheelsOf.userData.rad;
    // the camera behind and above, looking at the rover
    const back = m.len * 2.1;
    const ca = Math.cos(m.orbit.az);
    const sa = Math.sin(m.orbit.az);
    const want = new THREE.Vector3(m.x + (-fx * ca + fz * sa) * back, y + m.len * (0.4 + m.orbit.el * 1.2) + Math.max(0, hf, hb) * 0.2, m.z + (-fx * sa - fz * ca) * back);
    const gh = moonHeight(want.x, want.z) + 2;
    if (want.y < gh) want.y = gh;
    if (dt === 0) camera.position.copy(want);
    else camera.position.lerp(want, 1 - Math.exp(-dt * 3.2));
    controls.target.set(m.x + fx * m.len * 0.3, y + m.len * 0.12, m.z + fz * m.len * 0.3);
    // the ice mission
    {
      const T = ICE_TEXT[lang] ?? ICE_TEXT.en;
      const q = m.ice;
      const target = q.phase === "back" ? { x: 0, z: 0 } : ICE;
      const dx = target.x - m.x;
      const dz = target.z - m.z;
      const dist = Math.hypot(dx, dz);
      if (q.phase === "go" && dist < ICE.r * 0.28) {
        q.phase = "drill";
        q.drill = 0;
      }
      if (q.phase === "drill") {
        if (Math.abs(m.v) < m.len * 0.06 && dist < ICE.r * 0.34) q.drill = Math.min(1, q.drill + dt / 3.5);
        else q.drill = Math.max(0, q.drill - dt * 0.5);
        if (q.drill >= 1) q.phase = "back";
        else if (dist > ICE.r * 0.45) q.phase = "go";
      }
      if (q.phase === "back" && dist < 14) {
        q.phase = "done";
        q.told = 6;
      }
      if (q.phase === "done") {
        q.told -= dt;
        if (q.told <= 0) q.phase = "go";
      }
      const metres = Math.round(dist / (RU * SCALE));
      const label = q.phase === "go" || q.phase === "back" ? `${T[q.phase]} · ${metres} ${T.m}` : q.phase === "drill" ? `${T.drill} ${Math.round(q.drill * 100)} %` : T[q.phase];
      const span = m.goalEl.querySelector("span");
      if (span.textContent !== label) span.textContent = label;
      const arrow = m.goalEl.querySelector(".moon-arrow");
      arrow.style.visibility = q.phase === "go" || q.phase === "back" ? "visible" : "hidden";
      const dotF = dx * fx + dz * fz;
      const dotR = dx * rx + dz * rz;
      arrow.style.transform = `rotate(${Math.atan2(dotR, dotF)}rad)`;
      m.goalEl.classList.toggle("done", q.phase === "done");
    }
    m.sun.position.set(m.x + 180, 90, m.z + 120);
    m.sun.target.position.set(m.x, y, m.z);
    m.sun.target.updateMatrixWorld();
  }
  const moonDrive = {
    icon: "🌑",
    label: (MOON_TEXT[lang] ?? MOON_TEXT.en)[0],
    note: () => (MOON_TEXT[lang] ?? MOON_TEXT.en)[1],
    start: startMoon,
    stop: stopMoon,
  };
  peek = peeks(kind === "rov" ? [pullApart, second, moonDrive] : [pullApart, second]);
  // the panel in four chapters: understand, mission, build, test
  {
    const [understand, mission, build, check] = widget.parts;
    book = chapters(lang, panel, [[guide, ...peek.nodes, ...understand, note], [...mission], [...build], [...check]], kind, startLevel(store));
    panel.prepend(book.bar); // the tabs at the very top: every pixel below counts
    guide.after(...peek.nodes);
  }
  if (!design) return { close: () => root.remove() };
  // a saved design that is already complete is still built in the guide: step 0 shows an empty hall
  applyVisibility();

  // The camera arrives as near as it can and still shows all of the satellite or the rover, the unfolded solar wings too. How near that is depends on
  // the size of the design and on the shape of the picture (a tall phone needs more way than a wide screen), so it is worked out here.
  let framedType = "";
  function frameProduct() {
    if (!prod) return;
    framedType = design?.type ?? "";
    world.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(prod); // the whole design, the parts not yet built too
    const centre = box.getCenter(new THREE.Vector3());
    const toCam = hall.group.localToWorld(new THREE.Vector3(7, 12, 38)).sub(hall.group.localToWorld(new THREE.Vector3())).normalize();
    const right = new THREE.Vector3().crossVectors(camera.up, toCam).normalize();
    const up = new THREE.Vector3().crossVectors(toCam, right);
    const tanV = Math.tan((camera.fov * Math.PI) / 360);
    const tanH = tanV * (view.clientWidth / Math.max(1, view.clientHeight));
    let dist = controls.minDistance;
    const p = new THREE.Vector3();
    // every single part by the corners of its own box (one box round everything has corners far out where nothing is)
    prod.traverse((o) => {
      if (!o.isMesh) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox;
      for (let i = 0; i < 8; i++) {
        p.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld).sub(centre);
        dist = Math.max(dist, p.dot(toCam) + Math.max(Math.abs(p.dot(right)) / tanH, Math.abs(p.dot(up)) / tanV));
      }
    });
    AIM.copy(centre);
    HOME.copy(centre).addScaledVector(toCam, dist * (kind === "rov" ? 1.22 : 1)); // the rover is looked at from a little further back
    controls.target.copy(AIM);
    introStart.copy(HOME).add(INTRO_UP);
  }
  frameProduct();
  if (prod) camera.position.copy(introStart);

  const DEV = /[?&]dev(&|$)/.test(location.search);
  if (DEV) window.__ws = { camera, controls, hall, get prod() { return prod; }, get queue() { return queue; }, get carrying() { return carrying; }, get step() { return step; }, goStep }; // only for checking the view while developing
  // ---- the frame
  const clock = new THREE.Clock();
  let running = true;
  const tmp = new THREE.Vector3();
  const frame = () => {
    if (!running) return;
    if (!intro.began) return void requestAnimationFrame(frame); // from the map: the hall waits hidden
    const dt = Math.min(DEV ? 1 : 0.05, clock.getDelta()); // while developing in a slow software renderer the time steps may be long
    const now = clock.elapsedTime;
    if (!intro.done) {
      intro.t += dt;
      introAt(Math.min(1, intro.t / intro.dur));
      camera.lookAt(AIM);
      fade.style.opacity = String(Math.max(0, 1 - intro.t * 2));
      if (intro.t >= intro.dur) finishIntro();
    }
    isle.update(now, camera);

    const c = hall.crane;
    // the crane works through the queue of parts
    if (!carrying && queue.length) {
      const part = queue.shift();
      world.updateMatrixWorld(true);
      const rack = new THREE.Vector3(...(hall.racks[part.userData.id] ?? [0, 5, -12]));
      const rackWorld = hall.group.localToWorld(rack.clone());
      const from = prod.worldToLocal(rackWorld);
      carrying = { part, t: 0, from };
      prodHolder.rotation.y = 0;
      part.visible = true;
      part.position.copy(from);
      c.tx = rack.x;
      c.tz = rack.z;
      c.ty = 11;
    }
    if (carrying) {
      carrying.t += dt;
      const t = carrying.t;
      const part = carrying.part;
      const fin = part.userData.fin;
      const rackH = hall.group.worldToLocal(prod.localToWorld(carrying.from.clone()));
      if (t < 1.4) {
        // the crane comes to the crate and lowers the hook onto the part
        c.tx = rackH.x;
        c.tz = rackH.z;
        c.ty = t < 0.7 ? 11 : rackH.y + 3.5;
      } else if (t < 4.2) {
        // up, over, and down onto the stand
        const k = ease((t - 1.4) / 2.8);
        const lift = 10 / SCALE;
        const a = carrying.from.clone();
        const b = carrying.from.clone().setY(carrying.from.y + lift);
        const cc = fin.clone().setY(fin.y + lift);
        const p = k < 0.3 ? a.lerp(b, ease(k / 0.3)) : k < 0.75 ? b.lerp(cc, ease((k - 0.3) / 0.45)) : cc.lerp(fin, ease((k - 0.75) / 0.25));
        part.position.copy(p);
        const wp = hall.group.worldToLocal(prod.localToWorld(p.clone()));
        c.tx = wp.x;
        c.tz = wp.z;
        c.ty = wp.y + 3.5;
      } else {
        part.position.copy(fin);
        part.userData.placed = true;
        carrying = null;
        c.tx = REST.x;
        c.tz = REST.z;
        c.ty = REST.y;
        applyVisibility();
      }
    } else if (!queue.length) {
      c.tx = REST.x;
      c.tz = REST.z;
      c.ty = REST.y;
    }
    const k = 1 - Math.exp(-dt * 4);
    c.x += (c.tx - c.x) * k;
    c.z += (c.tz - c.z) * k;
    c.y += (c.ty - c.y) * k;
    c.bridge.position.z = c.z;
    c.trolley.position.x = c.x;
    const topY = c.topY;
    c.hook.position.set(c.x, c.y, c.z);
    c.rope.position.set(0, (c.y - topY) / 2, 0); // the rope hangs from the trolley, which sits on the bridge
    c.rope.scale.set(1, Math.max(0.1, topY - c.y), 1);

    // the robot arm: inverse kinematics. Its gripper goes to the part the crane carries (as far as its reach goes), points straight down, opens
    // while it comes and closes round the part; at rest it hovers above the stand with a slow breath. Every joint is smoothed.
    const a = hall.arm;
    const busy = !!carrying || queue.length > 0;
    {
      const bx0 = 14, bz0 = 4;
      const want = busy ? { x: c.x, y: c.y - 3.5 + ARM.grip + 0.5, z: c.z } : { x: 0 + Math.sin(now * 0.35) * 1.2, y: 9 + Math.sin(now * 0.5) * 0.4, z: 3 };
      const dx = want.x - bx0, dz = want.z - bz0;
      const horiz = Math.hypot(dx, dz);
      const yaw = Math.atan2(-dz, dx);
      // the wrist point is above the gripper tip by the length of the gripper (the gripper always points down)
      const ty = want.y - ARM.grip;
      const sy = ARM.shoulderY + 0.2;
      let d = horiz, h = ty - sy;
      const r0 = Math.hypot(d, h);
      const reach = ARM.L1 + ARM.L2 - 0.15;
      const r = Math.min(Math.max(r0, 3.2), reach);
      if (r0 > 1e-4 && r !== r0) {
        d *= r / r0;
        h *= r / r0;
      }
      const alpha = Math.atan2(d, h); // from straight up, towards the target
      const cosB = Math.min(1, Math.max(-1, (ARM.L1 * ARM.L1 + r * r - ARM.L2 * ARM.L2) / (2 * ARM.L1 * r)));
      const beta = Math.acos(cosB);
      const cosE = Math.min(1, Math.max(-1, (ARM.L1 * ARM.L1 + ARM.L2 * ARM.L2 - r * r) / (2 * ARM.L1 * ARM.L2)));
      const th1 = alpha - beta; // the lower link, from straight up
      const bend = Math.PI - Math.acos(cosE); // how far the elbow is bent
      const th2 = th1 + bend; // the upper link, from straight up
      const q = a.q;
      const kq = 1 - Math.exp(-dt * (busy ? 4.5 : 2.5));
      let dyaw = yaw - q.yaw;
      dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
      q.yaw += dyaw * kq;
      q.a1 += (-th1 - q.a1) * kq;
      q.a2 += (-bend - q.a2) * kq;
      q.a3 += (-(Math.PI - th2) - q.a3) * kq; // the wrist keeps the gripper pointing down whatever the links do
      const closing = carrying && carrying.t > 1.3 && carrying.t < 4.3;
      q.open += ((closing ? 0.12 : 0.55) - q.open) * (1 - Math.exp(-dt * 6));
      a.turret.rotation.y = q.yaw;
      a.lower.rotation.z = q.a1;
      a.upper.rotation.z = q.a2;
      a.wrist.rotation.z = q.a3;
      for (const f of a.fingers) f.position.z = f.userData.dir * q.open;
    }

    // the lamp
    if (now < lampUntil) {
      const on = lampColour === 0xff4a3a ? Math.sin(now * 8) > 0 : true;
      lampMat.emissive.setHex(on ? lampColour : 0x000000);
      lampMat.color.setHex(on ? lampColour : 0x555a63);
    } else {
      lampMat.emissive.setHex(0x000000);
      lampMat.color.setHex(0x555a63);
      if (lampUntil && kind === "sat") {
        message.hidden = true;
        lampUntil = 0;
      }
    }
    // the satellite turns on its plate once it is finished and passed
    if (kind === "sat" && prod && step === steps.length - 1 && !busy && !outside) prodHolder.rotation.y += dt * (now < lampUntil && lampColour === 0x3cff7a ? 0.5 : 0.08);
    // a passed satellite is lifted a little by the crane (like for the launch)
    if (kind === "sat" && prod && !outside) prodHolder.position.y += ((hall.stand.userData.top + (now < lampUntil && lampColour === 0x3cff7a ? 1.6 : 0)) - prodHolder.position.y) * Math.min(1, dt * 2);

    if (apart) {
      apart.k = Math.min(1, apart.k + dt / 1.2);
      for (const [p, way] of apart.list) p.position.copy(p.userData.fin).addScaledVector(way, ease(apart.k));
      if (apart.k >= 1 && outside && !apart.tagged) {
        apart.tagged = true;
        outside.pad.updateMatrixWorld(true);
        prod.updateMatrixWorld(true);
        addTags();
      }
    }
    if (outside?.tags.length) {
      const pos = new THREE.Vector3();
      for (const t of outside.tags) {
        t.part.updateWorldMatrix(true, false);
        const cw = t.part.localToWorld(t.local.clone());
        pos.copy(cw).add(t.off);
        t.sprite.position.copy(pos);
        const arr = t.line.geometry.attributes.position;
        arr.setXYZ(0, cw.x, cw.y, cw.z);
        arr.setXYZ(1, pos.x, pos.y, pos.z);
        arr.needsUpdate = true;
      }
    }
    if (kind === "sat" && prod) {
      const wings = prod.children.find((p) => p.userData.id === "panels");
      if (wings) wings.scale.x += (folded - wings.scale.x) * Math.min(1, dt * 2.5);
    }
    if (glide && !drive) {
      glide.t = Math.min(1, glide.t + dt / 1.4);
      const e = ease(glide.t);
      camera.position.lerpVectors(glide.pos0, glide.pos, e);
      controls.target.lerpVectors(glide.aim0, glide.aim, e);
      if (glide.t >= 1) glide = null;
    }
    // the rover on its test drive
    if (drive && prod) {
      drive.t += dt;
      const turn = 0.9;
      const roll = 1.8;
      const SPEED = 9;
      let pitch = 0;
      if (drive.t < turn) {
        prod.rotation.set(0, -Math.PI / 2 * ease(drive.t / turn), 0, "YXZ");
      } else if (drive.t < turn + roll) {
        const k2 = ease((drive.t - turn) / roll);
        prod.rotation.set(0, -Math.PI / 2, 0, "YXZ");
        prod.position.set(0, -hall.stand.userData.top * k2, k2 * (FIELD.z0 - 3));
      } else {
        const q = Math.min(drive.end, (drive.t - turn - roll) / SPEED);
        const zp = q * FIELD.len;
        const y = slopeY(zp, challenge);
        const ahead = slopeY(zp + 1, challenge) - slopeY(zp - 1, challenge);
        pitch = Math.atan2(ahead, 2);
        prod.rotation.set(0, -Math.PI / 2, pitch, "YXZ");
        prod.position.set(0, y - hall.stand.userData.top + 0.05 + (drive.t % 0.3 < 0.15 ? 0.05 : 0), FIELD.z0 - 3 + zp);
        // it shakes a little when it is stuck at a rock
        if (q >= drive.end && drive.stuck) {
          prod.position.z -= Math.min(0.9, (drive.t - turn - roll - drive.end * SPEED) * 0.6);
          prod.rotation.z = pitch + Math.sin(now * 25) * 0.02;
        }
        if (q >= drive.end && !drive.done) {
          drive.done = true;
          message.textContent = drive.words || (drive.ok ? tx.lamp.ok : tx.lamp.bad);
          message.classList.toggle("bad", !drive.ok);
          message.hidden = false;
        }
      }
      // the wheels turn with the way it rolls
      const wheelsOf = prod.children.find((p) => p.userData.id === "wheels");
      if (wheelsOf?.userData.rad) {
        const turned = -(prod.position.z / prod.scale.x) / wheelsOf.userData.rad;
        for (const w of wheelsOf.children) w.rotation.z = turned;
      }
      // the camera follows the rover down the field: behind it and a little to the side, low, looking ahead at the rocks
      const rp = hall.group.worldToLocal(prod.getWorldPosition(tmp).clone());
      const wantPos = hall.group.localToWorld(new THREE.Vector3(rp.x + 18, rp.y + 10, rp.z - 24));
      const wantAim = hall.group.localToWorld(new THREE.Vector3(rp.x, rp.y + 1.5, rp.z + 6));
      const kf = Math.min(1, dt * 1.6);
      camera.position.lerp(wantPos, kf);
      controls.target.lerp(wantAim, kf);
    }
    if (moon) stepMoon(dt);
    controls.update();
    composer.render(dt);
    requestAnimationFrame(frame);
  };

  const shut = () => {
    document.removeEventListener("keydown", onKey); // (also when the scene was closed with the button: the listener holds the whole scene)
    stopReading();
    running = false;
    ro.disconnect();
    controls.dispose();
    composer.dispose();
    stopMem();
    renderer.dispose();
    renderer.forceContextLoss(); // gives the drawing context back at once (a phone allows only a few)
    renderer.domElement.width = renderer.domElement.height = 1; // (the drawing buffer of the picture goes at once: a phone keeps it until it cleans up)
    world.traverse((o) => {
      o.geometry?.dispose?.();
      const mm = o.material;
      if (mm) for (const x of Array.isArray(mm) ? mm : [mm]) (x.map?.dispose?.(), x.dispose?.());
    });
    root.remove();
    document.removeEventListener("keydown", onKey);
    letGoOfSharedPictures();
    releaseIslandPictures(); // (the island pictures kept in the module point to this scene's graphics context, and through it to the whole closed scene)
    onClose?.();
  };
  const onKey = (e) => {
    if (e.key === "Escape") shut();
  };
  document.addEventListener("keydown", onKey);
  close.addEventListener("click", shut);
  bar.insertBefore(missionButton(lang, shut), close);
  resize();
  requestAnimationFrame(frame);
  // from the map the world is made ready first, and the flight of the map hands over to the camera with its own speed
  mapGate(opts, {
    compile: () => renderer.compileAsync?.(scene, camera),
    warm: () => composer.render(0),
    begin: (rate) => {
      if (rate && !intro.done) {
        const path = diveIntro(introStart, HOME, AIM, rate);
        intro.dur = path.dur;
        introAt = (u) => camera.position.copy(path.at(u));
      }
      intro.began = true;
      root.style.opacity = "1";
    },
  });
  close.focus();
  return { close: shut };
}

export const openSatelliteIsland = (lang, store, onClose, opts) => openWorkshop("sat", lang, store, onClose, opts);
export const openRoverIsland = (lang, store, onClose, opts) => openWorkshop("rov", lang, store, onClose, opts);
