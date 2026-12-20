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
import { el, button } from "./alphaplay.js";
import { stage3d, numText, toLog, fromLog, bundled } from "./sim3d.js";
import { builtFor, dropLost, nextMission, goalText, nextBar, activeSave, kitText, withEnglish, folds, headBar, card, guideCard, missionCard, resultCard, saveStars, solver, tools, quickSaveButton, fold, buildArea, nameSaved, pictSlider, readyLine, leadTo, takeMission, isSaved, savedText } from "./workshop-kit.js";
import { partsFigure } from "./guide-parts.js";
import { isOpen, starTotal, unlockOf, unlockText } from "./unlocks.js";
import { otherSaves as allSaves } from "./workshop-kit.js";
import { PICT, orbitPicture, tiltPicture } from "./picts.js";
import { EARTH_KM, SIDEREAL_DAY_S, DEFAULT_DESIGN, CHALLENGES, periodS, sunSyncDeg, clean, analyse, checks, meets, solveDesign, rating, BODIES } from "./satellite-model.js";
export * from "./satellite-model.js";

const TEXT = {
  en: {
    title: "Satellite Designer",
    pict: ["The Earth and the orbit, drawn to scale.", "The dashed line is the equator. More tilt: the satellite sees more of the Earth.", "One panel here stands for 2 m² of solar cells.", "One cell here stands for 300 Wh. It powers the satellite in the shadow of the Earth."],
    challenges: "Missions",
    ch: {
      mars: ["Relay for Mars", "Rover and base cannot always see the Earth: a relay that stays over the same place of Mars passes their radio on."],
      moon: ["Relay for the Moon", "A base at the south pole often cannot see the Earth: a relay round the Moon passes its radio on."],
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
    rosa: "Roll-out solar wings (ROSA, 20 % lighter)",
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
    check: "Test the mission",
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
    sub: "Orbit. Power. Mission.",
    moonLimit: "As one relay to the Moon at most",
    moonEclipse: "Longest time in the Moon's shadow per orbit",
    marsEclipse: "Longest time in the shadow of Mars per orbit",
    marsLimit: "As one relay to Mars at most",
    marsShadow: "in the shadow of Mars",
    moonShadow: "in the Moon's shadow",
    chShort: { mars: "Mars", moon: "Moon", leo: "Map", polar: "Poles", geo: "Weather", nav: "Navigation" },
    chGoal: { mars: "Stay over one place of Mars: about 17,000 km, over the equator.", moon: "Round the Moon over its poles, 2,000 to 8,000 km.", leo: "A camera, 400 to 900 km up.", polar: "Sun-synchronous, 600 to 800 km.", geo: "35,786 km up, over the equator.", nav: "About 20,200 km, tilted by 55°." },
    steps: [
      ["Pick the orbit", "Move the two sliders for the height and the tilt. The mission tells you which ones fit."],
      ["Power and instruments", "The panels and the battery must carry the satellite through the shadow of the Earth. Tick the instruments the mission needs."],
      ["Check", "Look at the list of the mission: every line must be green. Then press the button below."],
      ["Did it work?", "Then choose the next mission. If not, change what is red and check again."],
    ],
    star2: "With a margin: panels and battery at least 20 % above what is needed",
    star3: (kg) => `Built light: at most ${kg} kg`,
    resultNums: (kg, w, wh) => `Mass ${kg} kg · panels ${w} W · battery ${wh} Wh`,
    solveIntro: "This is one satellite that does the mission. Look at the orbit and at what it carries, then press Test the mission.",
    solveOrbit: {
      mars: () => "17,032 km over the equator of Mars one orbit takes as long as a day there, 24.6 hours. Real relays fly much lower; this height is a plan.",
      moon: () => "Round the Moon over the poles. Real relays use stretched orbits; this model knows circles only.",
      leo: () => "Low orbits see the ground in detail, and the rocket lifts the most there.",
      polar: (inc) => `At this height a tilt of ${inc}° makes the orbit turn with the Sun, so that the light below stays the same.`,
      geo: () => "At this height one orbit takes one day, so the satellite stays above the same spot.",
      nav: () => "This is the height and the tilt of the GPS satellites.",
    },
    solvePanels: (a, gen, need) => `${a} m² give ${gen} W, a little more than the ${need} W the satellite needs.`,
    solveBattery: (wh, min) => `${wh} Wh, a little more than the ${min} Wh for the longest shadow.`,
    solveInst: (list) => `${list}. Only what the mission needs: every instrument costs mass and power.`,
    solveSum: (kg, limit) => `Together ${kg} kg. The launcher carries up to ${limit} kg to this height.`,
    checklist: "The mission asks for",
  },
  de: {
    title: "Satelliten-Werkstatt",
    pict: ["Erde und Bahn, maßstäblich gezeichnet.", "Die gestrichelte Linie ist der Äquator. Mehr Neigung: Der Satellit sieht mehr von der Erde.", "Ein Feld hier steht für 2 m² Solarzellen.", "Eine Zelle hier steht für 300 Wh. Sie versorgt den Satelliten im Schatten der Erde."],
    challenges: "Missionen",
    ch: {
      mars: ["Relais am Mars", "Rover und Basis sehen die Erde nicht immer: Ein Relais, das über demselben Ort des Mars steht, leitet ihren Funk weiter."],
      moon: ["Relais am Mond", "Eine Basis am Südpol sieht die Erde oft nicht: Ein Relais um den Mond leitet ihren Funk weiter."],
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
    rosa: "Rollbare Solarflügel (ROSA, 20 % leichter)",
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
    check: "Mission testen",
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
    sub: "Bahn. Strom. Mission.",
    moonLimit: "Als ein Relais zum Mond höchstens",
    moonEclipse: "Längste Zeit im Mondschatten pro Umlauf",
    marsEclipse: "Längste Zeit im Marsschatten pro Umlauf",
    marsLimit: "Als ein Relais zum Mars höchstens",
    marsShadow: "im Schatten des Mars",
    moonShadow: "im Schatten des Mondes",
    chShort: { mars: "Mars", moon: "Mond", leo: "Karte", polar: "Pole", geo: "Wetter", nav: "Navigation" },
    chGoal: { mars: "Über einem Ort des Mars stehen: etwa 17.000 km, über dem Äquator.", moon: "Um den Mond über die Pole, 2.000 bis 8.000 km.", leo: "Eine Kamera, 400 bis 900 km hoch.", polar: "Sonnensynchron, 600 bis 800 km.", geo: "35.786 km hoch, über dem Äquator.", nav: "Etwa 20.200 km, 55° geneigt." },
    steps: [
      ["Bahn wählen", "Stelle die beiden Regler für Höhe und Neigung ein. Die Mission sagt dir, welche Werte passen."],
      ["Strom und Instrumente", "Die Solarzellen und die Batterie müssen den Satelliten durch den Erdschatten tragen. Hake die Instrumente an, die die Mission braucht."],
      ["Prüfen", "Sieh dir die Liste der Mission an: Jede Zeile muss grün sein. Dann drücke den Knopf unten."],
      ["Hat es geklappt?", "Dann wähle die nächste Mission. Wenn nicht, ändere, was rot ist, und prüfe noch einmal."],
    ],
    star2: "Mit Reserve: Solarzellen und Batterie mindestens 20 % über dem Bedarf",
    star3: (kg) => `Leicht gebaut: höchstens ${kg} kg`,
    resultNums: (kg, w, wh) => `Masse ${kg} kg · Solarzellen ${w} W · Batterie ${wh} Wh`,
    solveIntro: "Das ist ein Satellit, der die Mission schafft. Sieh dir die Bahn an und was er trägt, und drücke dann Mission testen.",
    solveOrbit: {
      mars: () => "17.032 km über dem Äquator des Mars dauert ein Umlauf so lange wie ein Tag dort, 24,6 Stunden. Heutige Relais fliegen viel tiefer; diese Höhe ist ein Plan.",
      moon: () => "Um den Mond über die Pole. Echte Relais nutzen gestreckte Bahnen; das Modell kennt nur Kreise.",
      leo: () => "Niedrige Bahnen zeigen den Boden genau, und die Rakete trägt dort am meisten.",
      polar: (inc) => `In dieser Höhe lässt eine Neigung von ${inc}° die Bahn mit der Sonne mitdrehen, sodass das Licht unten gleich bleibt.`,
      geo: () => "In dieser Höhe dauert ein Umlauf einen Tag, der Satellit bleibt also über demselben Punkt.",
      nav: () => "Das sind Höhe und Neigung der GPS-Satelliten.",
    },
    solvePanels: (a, gen, need) => `${a} m² liefern ${gen} W, etwas mehr als die ${need} W, die der Satellit braucht.`,
    solveBattery: (wh, min) => `${wh} Wh, etwas mehr als die ${min} Wh für den längsten Schatten.`,
    solveInst: (list) => `${list}. Nur, was die Mission braucht: Jedes Instrument kostet Masse und Strom.`,
    solveSum: (kg, limit) => `Zusammen ${kg} kg. Die Rakete trägt bis zu ${limit} kg in diese Höhe.`,
    checklist: "Die Mission verlangt",
  },
  ja: {
    title: "人工衛星工房",
    pict: ["地球と軌道を実際の比率で描いています。", "点線は赤道です。傾きが大きいほど、地球の広い範囲が見えます。", "パネル1枚は太陽電池2m²を表します。", "電池1個は300Whを表します。地球の影の中で衛星に電力を送ります。"],
    challenges: "ミッション",
    ch: {
      mars: ["火星の中継衛星", "探査車や基地からは地球がいつも見えるわけではない。火星の同じ地点の上にとどまる中継衛星が電波を届けます。"],
      moon: ["月の中継衛星", "南極の基地からは地球が見えないことが多い。月を回る中継衛星が電波を届けます。"],
      leo: ["地球の地図を作る", "低い軌道（高度400〜900 km）のカメラ衛星。"],
      polar: ["極から極へ", "高度600〜800 kmの太陽同期軌道にカメラと観測機器：通過するたびに真下の時刻が同じになります。"],
      geo: ["気象の見張り", "赤道上の一点にとどまる：高度35,786 kmの静止軌道で、カメラと無線。"],
      nav: ["測位", "GPS衛星のように高度約20,200 km、傾き55°の無線衛星。"],
    },
    orbit: "軌道",
    alt: "地上からの高さ",
    inc: "軌道の傾き（軌道傾斜角）",
    craft: "人工衛星",
    area: "太陽電池",
    battery: "バッテリー",
    inst: "機器",
    camera: "カメラ",
    comms: "無線",
    science: "科学観測機器",
    rosa: "巻き取り式太陽電池翼（ROSA、20 %軽い）",
    reads: "どういう意味か",
    period: "1周にかかる時間",
    speed: "速さ",
    eclipse: "1周のうち地球の影にいる最長時間",
    power: "太陽電池の電力",
    needPower: "必要（バッテリーの充電も含む）",
    needBattery: "影の間に必要なバッテリー",
    mass: "質量",
    limit: "中型ロケットが運べるのは最大",
    sun: "日なた",
    shadow: "地球の影の中",
    check: "ミッションをテスト",
    verdictOk: "ミッション達成：衛星は目的どおりに働きます。",
    verdictNo: "まだです：印のついた行を見てください。",
    rows: { alt: "軌道の高さ", inc: "軌道の傾き", sun: "太陽同期の傾き（±1°以内、ここでは%s°）", camera: "カメラを搭載", comms: "無線を搭載", science: "科学観測機器を搭載", power: "太陽電池の電力が足りる", battery: "バッテリーが影を乗り切れる", mass: "ロケットで運べる軽さ" },
    saveTitle: "保存",
    saveName: "設計の名前",
    save: "保存",
    load: "読み込む",
    del: "削除",
    none: "まだ何も保存されていません。",
    saved: "設計と達成したミッションはこのブラウザに保存されます（アカウントがあればアカウントにも）。",
    why: "計算のしかた",
    whyText: [
      "円軌道の速さは √(GM / r)、1周の時間は 2π √(r³ / GM) です。衛星が高いほどゆっくり進み、1周に時間がかかります：高度400 kmで90分、35,786 kmで24時間。",
      "地球の影の中では太陽電池は発電しないので、バッテリーで乗り切ります。低い軌道では1周の3分の1が影です。静止軌道では、春分と秋分の前後の数週間に、1日あたり最大約70分です。",
      "太陽同期軌道は90°より少し大きく傾いています。地球のふくらみが軌道を年に1回転させ、地球が太陽の周りを回る速さと同じになります。",
    ],
    left: "省いたもの：低い軌道の薄い空気の抵抗、位置を保つエンジン、熱、放射線、地上局、打ち上げ。太陽電池、バッテリー、ロケットの数値は小型衛星のための仮定です。",
    sources: "出典：NASA（地球のデータシート、SORCE 1,361 W/m²、静止軌道）、IERS（地球のGM）、gps.gov（GPS軌道）。太陽電池、バッテリー、ロケットの数値はモデルの仮定です。",
    sub: "軌道。電力。ミッション。",
    moonLimit: "月へ送る中継衛星は最大",
    moonEclipse: "1周のうち月の影にいる最長時間",
    marsEclipse: "1周のうち火星の影にいる最長時間",
    marsLimit: "火星へ送る中継衛星は最大",
    marsShadow: "火星の影の中",
    moonShadow: "月の影の中",
    chShort: { mars: "火星", moon: "月", leo: "地図", polar: "極", geo: "気象", nav: "測位" },
    chGoal: { mars: "火星の一地点の上にとどまる：約17,000 km、赤道上。", moon: "月の極を通る軌道、2,000〜8,000 km。", leo: "カメラ、高度400〜900 km。", polar: "太陽同期、600〜800 km。", geo: "高度35,786 km、赤道の上。", nav: "約20,200 km、傾き55°。" },
    steps: [
      ["軌道を選ぶ", "高度と傾きの2つのスライダーを動かします。合う値はミッションに書いてあります。"],
      ["電力と機器", "太陽電池とバッテリーで、地球の影の中を乗り切らなければなりません。ミッションに必要な機器にチェックを入れます。"],
      ["確認", "ミッションのリストを見ます：すべての行が緑になるはずです。そうしたら下のボタンを押します。"],
      ["うまくいった？", "それなら次のミッションを選びます。だめなら、赤いところを直してもう一度確認します。"],
    ],
    star2: "余裕あり：太陽電池とバッテリーが必要量より20 %以上多い",
    star3: (kg) => `軽量：${kg} kg 以下`,
    resultNums: (kg, w, wh) => `質量 ${kg} kg · 太陽電池 ${w} W · バッテリー ${wh} Wh`,
    solveIntro: "ミッションを達成する人工衛星の一例です。軌道と積んでいるものを見てから、ミッションをテストを押してください。",
    solveOrbit: {
      mars: () => "火星の赤道上17,032 kmでは、1周が火星の1日（24.6時間）と同じです。今の中継衛星はもっと低く飛んでおり、この高度は構想です。",
      moon: () => "月の極を通る軌道。実際の中継衛星は細長い軌道を使いますが、このモデルは円だけです。",
      leo: () => "低い軌道は地上が細かく見え、ロケットも最も多く運べます。",
      polar: (inc) => `この高度では傾き${inc}°にすると軌道が太陽と一緒に回り、下の光の当たり方が変わりません。`,
      geo: () => "この高度では1周が1日なので、衛星は同じ場所の上にとどまります。",
      nav: () => "GPS衛星と同じ高度と傾きです。",
    },
    solvePanels: (a, gen, need) => `${a} m² で ${gen} W。衛星に必要な ${need} W より少し多めです。`,
    solveBattery: (wh, min) => `${wh} Wh。いちばん長い影に必要な ${min} Wh より少し多めです。`,
    solveInst: (list) => `${list}。ミッションに必要なものだけ：機器は質量も電力も使います。`,
    solveSum: (kg, limit) => `合計 ${kg} kg。この高度までロケットは ${limit} kg まで運べます。`,
    checklist: "ミッションの条件",
  },
  bg: {
    title: "Работилница за спътници",
    pict: ["Земята и орбитата, начертани в мащаб.", "Пунктирът е екваторът. По-голям наклон: спътникът вижда повече от Земята.", "Един панел тук означава 2 м² слънчеви клетки.", "Една клетка тук означава 300 Втч. Тя захранва спътника в сянката на Земята."],
    challenges: "Мисии",
    ch: {
      mars: ["Реле при Марс", "Роувърът и базата не винаги виждат Земята: реле над едно и също място на Марс препредава радиото им."],
      moon: ["Реле при Луната", "База на южния полюс често не вижда Земята: реле около Луната препредава радиото ѝ."],
      leo: ["Картата на Земята", "Спътник с камера в ниска орбита, на 400 до 900 км."],
      polar: ["От полюс до полюс", "Камера и уред в слънчево-синхронна орбита между 600 и 800 км: под него е едно и също часът при всяко преминаване."],
      geo: ["Следене на времето", "Остава над една точка на екватора: геостационарната орбита, на 35 786 км, с камера и радио."],
      nav: ["Навигация", "Радиоспътник на около 20 200 км и 55°, като GPS спътниците."],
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
    rosa: "Навиващи се слънчеви крила (ROSA, 20 % по-леки)",
    reads: "Какво означава",
    period: "Един оборот трае",
    speed: "Скорост",
    eclipse: "Най-дълго време в сянката на Земята за оборот",
    power: "Ток от панелите",
    needPower: "нужен (и за зареждане на батерията)",
    needBattery: "Батерия, нужна за сянката",
    mass: "Маса",
    limit: "Ракета от средния клас вдига до",
    sun: "на слънце",
    shadow: "в сянката на Земята",
    check: "Тествай мисията",
    verdictOk: "Мисията е изпълнена: спътникът прави това, за което е построен.",
    verdictNo: "Още не: виж отбелязаните редове.",
    rows: { alt: "Височина на орбитата", inc: "Наклон на орбитата", sun: "Слънчево-синхронен наклон (вярно до ±1°, тук %s°)", camera: "Камера на борда", comms: "Радио на борда", science: "Научен уред на борда", power: "Панелите дават достатъчно ток", battery: "Батерията издържа сянката", mass: "Достатъчно лек за ракетата" },
    saveTitle: "Запази",
    saveName: "Име на проекта",
    save: "Запази",
    load: "Зареди",
    del: "Изтрий",
    none: "Още нищо не е запазено.",
    saved: "Проектите и изпълнените мисии се пазят в този браузър, а и в профила ти, ако имаш такъв.",
    why: "Как се изчислява",
    whyText: [
      "Скоростта в кръгова орбита е √(GM / r), времето за един оборот 2π √(r³ / GM). Колкото по-високо е спътникът, толкова по-бавно се движи и толкова по-дълго трае оборотът: 90 минути на 400 км, 24 часа на 35 786 км.",
      "В сянката на Земята панелите не дават нищо, затова батерията трябва да изкара спътника през нея. В ниска орбита това е една трета от всеки оборот; в геостационарната орбита най-много около 70 минути на ден, няколко седмици около равноденствията.",
      "Слънчево-синхронната орбита е наклонена малко повече от 90°, за да я върти изпъкналостта на Земята веднъж годишно, толкова бързо, колкото Земята обикаля около Слънцето.",
    ],
    left: "Пропуснато: съпротивлението на тънкия въздух в ниска орбита, двигателят за задържане на позицията, топлината, радиацията, наземните станции и полетът нагоре. Числата за панелите, батерията и ракетата са допускания за малък спътник.",
    sources: "Източници: НАСА (таблица за Земята; SORCE, 1361 W/m²; геостационарна орбита), IERS (GM на Земята), gps.gov (орбитата на GPS). Числата за панелите, батерията и ракетата са допускания на модела.",
    sub: "Орбита. Ток. Мисия.",
    moonLimit: "Като реле към Луната най-много",
    moonEclipse: "Най-дълго време в сянката на Луната за оборот",
    marsEclipse: "Най-дълго време в сянката на Марс за оборот",
    marsLimit: "Като реле към Марс най-много",
    marsShadow: "в сянката на Марс",
    moonShadow: "в сянката на Луната",
    chShort: { mars: "Марс", moon: "Луна", leo: "Карта", polar: "Полюси", geo: "Времето", nav: "Навигация" },
    chGoal: { mars: "Над едно място на Марс: около 17 000 km, над екватора.", moon: "Около Луната над полюсите, 2 000 до 8 000 km.", leo: "Камера, на 400 до 900 км.", polar: "Слънчево-синхронна, 600 до 800 км.", geo: "На 35 786 км, над екватора.", nav: "Около 20 200 км, наклон 55°." },
    steps: [
      ["Избери орбитата", "Мести двата плъзгача за височината и наклона. Мисията казва кои стойности пасват."],
      ["Ток и уреди", "Слънчевите панели и батерията трябва да изкарат спътника през сянката на Земята. Отбележи уредите, които мисията изисква."],
      ["Провери", "Погледни списъка на мисията: всеки ред трябва да е зелен. После натисни бутона отдолу."],
      ["Получи ли се?", "Тогава избери следващата мисия. Ако не, промени червеното и провери пак."],
    ],
    star2: "Със запас: панелите и батерията поне с 20 % над нуждата",
    star3: (kg) => `Лек: най-много ${kg} кг`,
    resultNums: (kg, w, wh) => `Маса ${kg} кг · панели ${w} W · батерия ${wh} Wh`,
    solveIntro: "Това е един спътник, който изпълнява мисията. Виж орбитата и какво носи, после натисни Тествай мисията.",
    solveOrbit: {
      mars: () => "На 17 032 km над екватора на Марс една обиколка трае колкото денонощието там, 24,6 часа. Днешните релета летят много по-ниско; тази височина е план.",
      moon: () => "Около Луната над полюсите. Истинските релета ползват издължени орбити; моделът знае само кръгови.",
      leo: () => "Ниските орбити виждат земята в детайли и ракетата вдига най-много там.",
      polar: (inc) => `На тази височина наклон от ${inc}° кара орбитата да се върти със Слънцето и светлината отдолу остава една и съща.`,
      geo: () => "На тази височина един оборот трае един ден и спътникът остава над една и съща точка.",
      nav: () => "Това са височината и наклонът на GPS спътниците.",
    },
    solvePanels: (a, gen, need) => `${a} m² дават ${gen} W, малко повече от ${need} W, които спътникът изисква.`,
    solveBattery: (wh, min) => `${wh} Wh, малко повече от ${min} Wh за най-дългата сянка.`,
    solveInst: (list) => `${list}. Само каквото мисията изисква: всеки уред струва маса и ток.`,
    solveSum: (kg, limit) => `Общо ${kg} кг. Ракетата вдига до ${limit} кг на тази височина.`,
    checklist: "Мисията изисква",
  },
};
export const textOf = (lang) => withEnglish(TEXT, lang); // a language without a new text uses the English one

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

// the pictures of the missions and of the head
const MISSION_ART = {
  mars: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="25" r="11" fill="#d9774a"/><path d="M15 22q8-3 18 2M16 30q8 2 14-1" stroke="#a54f2c" stroke-width="2.2" fill="none"/><ellipse cx="24" cy="25" rx="21" ry="8" fill="none" stroke="#cfe0ff" stroke-width="1.6" stroke-dasharray="3 3"/><rect x="38" y="20" width="8" height="5" rx="1" fill="#ffd25a"/></svg>`,
  moon: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="25" r="11" fill="#c9ced9"/><circle cx="20" cy="21" r="2.6" fill="#99a1b3"/><circle cx="28" cy="29" r="2.2" fill="#99a1b3"/><ellipse cx="24" cy="25" rx="9" ry="21" fill="none" stroke="#cfe0ff" stroke-width="1.6" stroke-dasharray="3 3"/><rect x="28" y="4" width="8" height="5" rx="1" fill="#ffd25a"/></svg>`,
  leo: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="30" r="14" fill="#2f7fd8"/><path d="M15 25q6-4 9 1t-3 8q-6 3-9-2z" fill="#4fb36a"/><ellipse cx="24" cy="30" rx="21" ry="7" transform="rotate(-20 24 30)" fill="none" stroke="#cfe0ff" stroke-width="1.6" stroke-dasharray="3 3"/><rect x="35" y="9" width="9" height="4" rx="1" transform="rotate(-20 40 11)" fill="#ffd25a"/></svg>`,
  polar: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="25" r="11" fill="#2f7fd8"/><path d="M18 20q6-4 8 1t-3 8q-5 3-8-2z" fill="#4fb36a"/><ellipse cx="24" cy="25" rx="9" ry="21" fill="none" stroke="#cfe0ff" stroke-width="1.6" stroke-dasharray="3 3"/><rect x="21" y="1" width="7" height="4" rx="1" fill="#ffd25a"/><circle cx="6" cy="9" r="4" fill="#ffd25a"/><path d="M6 15v4M2 12l-2 1M12 11l3-1" stroke="#ffd25a" stroke-width="1.4" stroke-linecap="round"/></svg>`,
  geo: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="8" fill="#2f7fd8"/><path d="M19 21q4-3 6 1t-2 6q-4 2-6-2z" fill="#4fb36a"/><circle cx="24" cy="24" r="20" fill="none" stroke="#cfe0ff" stroke-width="1.6" stroke-dasharray="3 3"/><rect x="40" y="21" width="7" height="5" rx="1" fill="#ffd25a"/><path d="M24 33q-3 6 0 8M20 31q-5 4-3 9" stroke="#8fd3ff" stroke-width="1.2" fill="none" stroke-linecap="round" opacity="0"/><text x="24" y="46" text-anchor="middle" font-size="8" font-weight="800" fill="#cfe0ff">24 h</text></svg>`,
  nav: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="7" fill="#2f7fd8"/><circle cx="24" cy="24" r="19" fill="none" stroke="#cfe0ff" stroke-width="1.4" stroke-dasharray="3 3"/><g fill="#ffd25a"><rect x="21" y="2" width="6" height="4" rx="1"/><rect x="36" y="31" width="6" height="4" rx="1" transform="rotate(60 39 33)"/><rect x="6" y="31" width="6" height="4" rx="1" transform="rotate(-60 9 33)"/></g><path d="M24 7l-6 13M24 7l6 13M40 31l-14-5M8 31l14-5" stroke="#8fd3ff" stroke-width="1" fill="none" opacity=".7"/></svg>`,
};
const SAT_SVG = `<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true"><defs><radialGradient id="sh" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#4aa3ff" stop-opacity=".5"/><stop offset="1" stop-color="#4aa3ff" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="32" r="30" fill="url(#sh)"/><rect x="25" y="23" width="14" height="18" rx="2" fill="#c9ced6"/><rect x="3" y="26" width="19" height="12" rx="1" fill="#1c3a8a" stroke="#6cb2ff" stroke-width="1"/><rect x="42" y="26" width="19" height="12" rx="1" fill="#1c3a8a" stroke="#6cb2ff" stroke-width="1"/><path d="M22 32h3M39 32h3M9 26v12M15 26v12M48 26v12M54 26v12" stroke="#6cb2ff" stroke-width="1"/><path d="M32 23v-6M28 14q4-5 8 0" stroke="#f2f2f2" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="32" cy="46" r="3.5" fill="#20242c" stroke="#8795b3" stroke-width="1.5"/></svg>`;

// the model of the satellite in the picture: a body with two wings of solar panels, as big as the area says. The materials are made once
// (a new one at every slider move would be a new shader for the graphics card); the shapes are new at every change and are given back.
function makeMaterials() {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  return {
    body: std({ color: 0xc9ced6, metalness: 0.6, roughness: 0.4 }),
    panel: std({ color: 0x1c3a8a, metalness: 0.3, roughness: 0.35, emissive: 0x0a1a44 }),
    arm: std({ color: 0x888888 }),
    lens: std({ color: 0x20242c }),
    dish: std({ color: 0xf2f2f2, side: THREE.DoubleSide }),
    mast: std({ color: 0xffb347 }),
    marker: new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.35, depthWrite: false }),
  };
}
function satelliteModel(design, mat) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1.4), mat.body));
  const wing = Math.sqrt(design.areaM2 / 2); // one wing is a square-ish panel of half the area
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(wing * 1.4, 0.05, wing * 0.9), mat.panel);
    p.position.x = side * (0.5 + wing * 0.7 + 0.15);
    g.add(p);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3), mat.arm);
    arm.rotation.z = Math.PI / 2;
    arm.position.x = side * 0.65;
    g.add(arm);
  }
  if (design.camera) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.5, 16), mat.lens);
    lens.position.set(0, -0.7, 0);
    g.add(lens);
  }
  if (design.comms) {
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), mat.dish);
    dish.position.set(0, 0.7, 0.2);
    g.add(dish);
  }
  if (design.science) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1), mat.mast);
    mast.position.set(0.3, 0, 1.2);
    mast.rotation.x = Math.PI / 2;
    g.add(mast);
  }
  // a soft marker round it, so that it can be found also in the shadow and from far away
  g.add(new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8), mat.marker));
  return g;
}
const freeShapes = (g) => g.traverse((o) => o.geometry?.dispose?.());

// store: { get() -> { last, projects, done, stars }, set(mutate) }
// hooks (the workshop on the island, workshop3d.js): change(design, analysis) after every change, check(ok) after the mission check
export function satelliteWidget(lang, store, hooks = {}) {
  const tx = textOf(lang);
  const kit = kitText(lang);
  const act = activeSave(store, clean, lang);
  dropLost(store, clean);
  const nf = (v, d = 0) => numText(lang, v, d);
  let design = clean(store.get().last ?? DEFAULT_DESIGN);
  const wish = takeMission(); // the Moon programme asks for its mission
  let challenge = CHALLENGES.find((c) => c.id === wish) ?? CHALLENGES.find((c) => !store.get().done?.[c.id]) ?? CHALLENGES[0];
  const root = el("div", "sun-play rocket-sim sat-sim");
  const foldable = folds("satellite-folds"); // the cards keep their state in this browser
  const hasPlayed = !!store.get().last && Object.keys(store.get().done ?? {}).length > 0;

  // the picture
  const view = stage3d({ height: 300, label: tx.title });
  const scene = view.scene;
  const SUN = new THREE.Vector3(0.8, 0.25, 0.55).normalize();
  const light = new THREE.DirectionalLight(0xffffff, 3.2);
  light.position.copy(SUN).multiplyScalar(50);
  scene.add(light, new THREE.AmbientLight(0x223355, 0.5));
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 }));
  const skins = {}; // the Earth, and the Moon for the mission round it
  const wear = () => {
    const file = challenge.body ? `textures/${challenge.body}.jpg` : "textures/earth_day.jpg";
    skins[file] ??= new THREE.TextureLoader().load(file, () => (earth.material.needsUpdate = true));
    skins[file].colorSpace = THREE.SRGBColorSpace;
    earth.material.map = skins[file];
    earth.material.needsUpdate = true;
  };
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
  const mat = makeMaterials();
  let sat = new THREE.Group();
  scene.add(sat);
  let simT = 0;
  let shadowNow = false;
  const stateOut = el("p", "sat-state");

  const bodyKm = () => (BODIES[challenge.body] ?? BODIES.earth).km;
  const orbitPos = (a, theta, inc) => new THREE.Vector3(a * Math.cos(theta), a * Math.sin(theta) * Math.sin(inc), a * Math.sin(theta) * Math.cos(inc));
  const rebuildSat = () => {
    scene.remove(sat);
    freeShapes(sat);
    sat = satelliteModel(design, mat);
    const a = 1 + design.altKm / bodyKm();
    sat.scale.setScalar(Math.max(0.03, a * 0.05));
    scene.add(sat);
  };
  const rebuildOrbit = () => {
    const a = 1 + design.altKm / bodyKm();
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
    const a = 1 + design.altKm / bodyKm();
    const inc = (design.incDeg * Math.PI) / 180;
    const T = periodS(design.altKm, BODIES[challenge.body]);
    simT += dt * (T / 12); // one orbit in 12 seconds, the Earth turns with the real ratio
    earth.rotation.y = (simT * 2 * Math.PI) / ({ moon: 27.32 * 86400, mars: 88643 }[challenge.body] ?? SIDEREAL_DAY_S);
    const p = orbitPos(a, (simT * 2 * Math.PI) / T, inc);
    sat.position.copy(p);
    sat.lookAt(0, 0, 0);
    const along = p.dot(SUN);
    const inShadow = along < 0 && p.clone().addScaledVector(SUN, -along).length() < 1;
    if (inShadow !== shadowNow) {
      shadowNow = inShadow;
      stateOut.textContent = shadowNow ? `🌑 ${challenge.body ? tx[`${challenge.body}Shadow`] : tx.shadow}` : `☀ ${tx.sun}`;
    }
  });
  stateOut.textContent = `☀ ${tx.sun}`;

  // ---- the cards: head, result, quick guide, missions, the orbit, the satellite, the numbers, the check at the foot
  const head = headBar(SAT_SVG, tx.title, tx.sub);
  const result = resultCard();
  const orbitCard = card(tx.orbit, foldable, "orbit");
  const craftCard = card(tx.craft, foldable, "craft");
  const guide = guideCard({
    kit,
    parts: partsFigure("satellite", lang),
    steps: tx.steps,
    foldable,
    shutAtFirst: hasPlayed,
    onStep: (n) => {
      orbitCard.card.classList.toggle("hot", n === 1);
      craftCard.card.classList.toggle("hot", n === 2);
      checkBtn?.classList.toggle("hot", n === 3);
    },
  });
  let checkBtn = null;
  const selectChallenge = (id) => {
    solving.hide();
    challenge = CHALLENGES.find((c) => c.id === id);
    result.hide();
    const built = store.get().built?.[id]; // what was built for this mission before comes back, and its saved design is chosen
    if (built) {
      design = clean(built);
      syncControls();
      act.match(design);
      queueMicrotask(drawList);
    }
    wear();
    rebuildOrbit();
    rebuildSat();
    drawAll();
  };
  const missions = missionCard({
    kit,
    ids: CHALLENGES.map((c) => c.id),
    art: (id) => MISSION_ART[id],
    shortName: (id) => tx.chShort[id],
    fullName: (id) => tx.ch[id][0],
    goalText: (id) => tx.chGoal[id],
    store,
    foldable,
    select: selectChallenge,
    columns: 3,
  });

  // the controls
  const altIn = slider(0, 1000, 1, toLog(design.altKm, 300, 40000), tx.alt);
  altIn.dataset.sbLo = "300"; altIn.dataset.sbHi = "40000"; // (a log slider: the box beside it takes the real value)
  const incIn = slider(0, 110, 1, design.incDeg, tx.inc);
  const areaIn = slider(0, 1000, 1, toLog(design.areaM2, 0.2, 40), tx.area);
  areaIn.dataset.sbLo = "0.2"; areaIn.dataset.sbHi = "40"; // (a log slider: the box beside it takes the real value)
  const batIn = slider(0, 1000, 1, toLog(design.batteryWh, 20, 8000), tx.battery);
  batIn.dataset.sbLo = "20"; batIn.dataset.sbHi = "8000"; // (a log slider: the box beside it takes the real value)
  const altOut = el("p", "rk-line");
  const incOut = el("p", "rk-line");
  const areaOut = el("p", "rk-line");
  const batOut = el("p", "rk-line");
  const instRow = el("div", "sat-inst");
  const box = (key) => {
    const label = el("label", "sat-box");
    const c = el("input");
    c.type = "checkbox";
    c.checked = !!design[key];
    c.addEventListener("change", () => {
      design[key] = c.checked;
      guide.to(3);
      result.hide();
      changed(true);
    });
    label.append(c, " ", tx[key]);
    return label;
  };
  instRow.append(box("camera"), box("comms"), box("science"));
  // the roll-out wings: a part the stars unlock (unlocks.js); locked, it is seen with what it needs
  const rosaRow = el("div", "sat-inst");
  const rosaBox = box("rosa");
  rosaRow.append(rosaBox);
  if (!isOpen(allSaves(), "rosa") && !design.rosa) {
    rosaBox.querySelector("input").disabled = true;
    rosaBox.classList.add("locked");
    rosaRow.append(el("small", "hint rk-lock", unlockText(lang).lock(unlockOf("rosa").stars, starTotal(allSaves()))));
  }
  const readsOut = el("div", "rocket-numbers");
  const ready = readyLine(lang);
  const next = nextBar(lang);
  next.mission = nextMission(store, CHALLENGES.map((c) => c.id), () => challenge.id, (id) => tx.ch[id][0], selectChallenge);
  const draw0 = missions.draw;
  missions.draw = (id) => {
    draw0(id);
    next.refresh();
  };
  const shape = () => {
    design.altKm = Math.round(fromLog(+altIn.value, 300, 40000) / 10) * 10;
    design.incDeg = +incIn.value;
    design.areaM2 = Math.round(fromLog(+areaIn.value, 0.2, 40) * 10) / 10;
    design.batteryWh = Math.round(fromLog(+batIn.value, 20, 8000) / 10) * 10;
  };
  // the model in the hall is told of a change at most every 150 ms (it builds its parts anew each time)
  const notify = bundled(() => hooks.change?.(structuredClone(design), analyse(design, challenge)));
  const altBox = pictSlider(altOut, altIn, "300 km", `${nf(40000)} km`, tx.pict[0]);
  const incBox = pictSlider(incOut, incIn, "0°", "110°", tx.pict[1]);
  const areaBox = pictSlider(areaOut, areaIn, `${nf(0.2, 1)} m²`, "40 m²", tx.pict[2]);
  const batBox = pictSlider(batOut, batIn, "20 Wh", `${nf(8000)} Wh`, tx.pict[3]);
  const readout = () => {
    altBox.show(orbitPicture(design.altKm));
    incBox.show(tiltPicture(design.incDeg));
    areaBox.show(PICT.panel, Math.max(1, design.areaM2 / 2));
    batBox.show(PICT.battery, Math.max(1, design.batteryWh / 300));
    const r = analyse(design, challenge);
    altOut.textContent = `${tx.alt}: ${nf(design.altKm)} km`;
    incOut.textContent = `${tx.inc}: ${design.incDeg}°`;
    areaOut.textContent = `${tx.area}: ${nf(design.areaM2, 1)} m²`;
    batOut.textContent = `${tx.battery}: ${nf(design.batteryWh)} Wh`;
    const hrs = r.period / 3600;
    readsOut.replaceChildren(
      el("p", "", `${tx.period}: ${hrs >= 2 ? `${nf(hrs, 1)} h` : `${nf(r.period / 60)} min`} · ${tx.speed}: ${nf(r.speed / 1000, 2)} km/s`),
      el("p", "", `${challenge.body ? tx[`${challenge.body}Eclipse`] : tx.eclipse}: ${nf(r.eclipseS / 60)} min (${nf(r.share * 100)} %)`),
      el("p", r.powerOk ? "" : "rocket-warn", `${tx.power}: ${nf(r.generationW)} W · ${nf(r.neededGenW)} W ${tx.needPower}`),
      el("p", r.batteryOk ? "" : "rocket-warn", `${tx.battery}: ${nf(design.batteryWh)} Wh · ${nf(r.batteryNeedWh)} Wh ${tx.needBattery.toLowerCase()}`),
      el("p", r.massOk ? "" : "rocket-warn", `${tx.mass}: ${nf(r.massKg)} kg · ${challenge.body ? tx[`${challenge.body}Limit`] : tx.limit} ${nf(r.limitKg)} kg`)
    );
    // what the mission asks for, ticked off as the satellite changes
    const sync = sunSyncDeg(design.altKm);
    drawMarks();
    notify();
  };
  // the picture follows the sliders at most every 150 ms (a new shape at every pixel of a drag would fill the graphics memory)
  const redraw = bundled(() => {
    rebuildOrbit();
    rebuildSat();
  });
  const redrawSat = bundled(rebuildSat);
  const changed = (rebuild) => {
    shape();
    if (rebuild) redrawSat();
    readout();
  };
  altIn.addEventListener("input", () => {
    shape();
    guide.to(2);
    result.hide();
    redraw();
    readout();
  });
  incIn.addEventListener("input", () => {
    shape();
    guide.to(2);
    result.hide();
    redraw();
    readout();
  });
  areaIn.addEventListener("input", () => {
    guide.to(3);
    result.hide();
    changed(true);
  });
  batIn.addEventListener("input", () => {
    guide.to(3);
    result.hide();
    changed(false);
  });

  // the solution of the open mission, explained part by part; the visitor's own design can be taken back
  const syncControls = () => {
    altIn.value = String(toLog(design.altKm, 300, 40000));
    incIn.value = String(design.incDeg);
    areaIn.value = String(toLog(design.areaM2, 0.2, 40));
    batIn.value = String(toLog(design.batteryWh, 20, 8000));
    const boxes = instRow.querySelectorAll("input");
    ["camera", "comms", "science"].forEach((k, i) => (boxes[i].checked = design[k]));
    rosaBox.querySelector("input").checked = !!design.rosa;
  };
  const apply = (d) => {
    design = clean(d);
    syncControls();
    rebuildOrbit();
    rebuildSat();
    readout();
  };
  const solving = solver({
    kit,
    onChange: () => result.hide(),
    solve: () => {
      const found = solveDesign(challenge);
      if (!found) return null;
      const mine = structuredClone(design);
      const a = analyse(found, challenge);
      const names = ["camera", "comms", "science"].filter((k) => found[k]).map((k) => tx[k]);
      return {
        intro: tx.solveIntro,
        lines: [
          [tx.orbit, `${nf(found.altKm)} km, ${found.incDeg}°. ${tx.solveOrbit[challenge.id](found.incDeg)}`],
          [tx.area, tx.solvePanels(nf(found.areaM2, 1), nf(a.generationW), nf(a.neededGenW))],
          [tx.battery, tx.solveBattery(nf(found.batteryWh), nf(a.batteryNeedWh))],
          [tx.inst, tx.solveInst(names.join(", "))],
        ],
        sum: tx.solveSum(nf(a.massKg), nf(a.limitKg)),
        apply: () => {
          apply(found);
          guide.set(3);
        },
        undo: () => apply(mine),
      };
    },
  });

  const saved = () => isSaved(store, design, clean);
  // what the mission asks for, ticked off; also after saving or deleting
  function drawMarks() {
    if (act.follow(design)) drawList();
    const cs = checks(design, challenge);
    const sync = sunSyncDeg(design.altKm);
    const marks = checks(design, challenge).map((c) => [c.ok, c.id === "sun" ? tx.rows.sun.replace("%s", sync == null ? "-" : nf(sync, 1)) : tx.rows[c.id]]);
    marks.push([saved(), savedText(lang).row]);
    missions.tick(marks.map((m, i) => [...m, () => goTo(cs[i]?.id ?? "saved"), goalText(cs[i], nf)]));
    ready.say(marks, tx.check);
    next.say(marks.map((m, i) => [...m, () => goTo(cs[i]?.id ?? "saved"), goalText(cs[i], nf)]), () => leadTo(checkBtn, hooks.showTest));
  }
  const saveNow = () => {
    if (!act.id) {
      const id = `s${Date.now().toString(36)}`;
      store.set((s) => {
        s.projects = [{ id, name: `${tx.title} ${(s.projects?.length ?? 0) + 1} · ${tx.chShort[challenge.id]}`, mission: challenge.id, t: Date.now(), design: structuredClone(design) }, ...(s.projects ?? [])].slice(0, MAX_PROJECTS);
      });
      act.pick(id);
    }
    drawList();
    drawMarks();
  };
  orbitCard.head.insertBefore(tools(solving.button, quickSaveButton(kit, saveNow)), orbitCard.head.querySelector(".rk-chev"));
  orbitCard.card.append(solving.note, view.canvas, stateOut, altBox, incBox);
  craftCard.card.append(areaBox, rosaRow, batBox, el("h4", "", tx.inst), instRow);
  const reads = card(tx.reads, foldable, "reads");
  reads.card.append(ready, readsOut);

  const places = {
    alt: () => altBox,
    inc: () => incBox,
    sun: () => incBox,
    camera: () => instRow,
    comms: () => instRow,
    science: () => instRow,
    power: () => areaBox,
    battery: () => batBox,
    mass: () => readsOut.lastElementChild,
  };
  const goTo = (id) => {
    if (id === "saved") savePart.open = true;
    leadTo(id === "saved" ? saveRow : places[id](), hooks.showBuild);
  };

  // the report under the button: stars for the test, and what each star asks for, or what is missing
  const showResult = (ok) => {
    const rt = rating(design, challenge);
    const a = analyse(design, challenge);
    const sync = sunSyncDeg(design.altKm);
    result.show({
      kit,
      stars: ok ? rt.stars : 0,
      numbers: tx.resultNums(nf(a.massKg), nf(a.generationW), nf(design.batteryWh)),
      rows: ok
        ? [
            [rt.stars > 0, kit.star1],
            [rt.reserve, tx.star2, () => goTo(a.generationW < a.neededGenW * 1.2 ? "power" : "battery")],
            [rt.light, tx.star3(nf(Math.round(rt.limitKg))), () => goTo("mass")],
          ]
        : [...checks(design, challenge).map((c) => [c.ok, c.id === "sun" ? tx.rows.sun.replace("%s", sync == null ? "-" : nf(sync, 1)) : tx.rows[c.id], () => goTo(c.id), goalText(c, nf)]), [saved(), savedText(lang).row, () => goTo("saved")]],
    });
    if (ok) saveStars(store, challenge.id, rt.stars);
    result.card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  const verdictOut = el("strong", "rk-verdict");
  checkBtn = button("uni-primary rk-go", tx.check, () => {
    const passed = meets(design, challenge);
    const ok = passed && saved();
    verdictOut.textContent = ok ? tx.verdictOk : passed ? savedText(lang).unsaved : tx.verdictNo;
    guide.set(4);
    store.set((s) => (s.last = structuredClone(design)));
    const pid = builtFor(store, design, clean);
    if (ok)
      store.set((s) => {
        s.done ??= {};
        s.done[challenge.id] ??= Date.now();
        s.built ??= {};
        s.built[challenge.id] = structuredClone(design);
        s.builtOf ??= {};
        s.builtOf[challenge.id] = pid;
      });
    showResult(ok);
    hooks.check?.(ok, verdictOut.textContent);
    missions.draw(challenge.id);
  });

  // saving
  const savePart = fold(tx.saveTitle);
  savePart.classList.add("rk-card");
  const list = el("div", "rocket-list");
  const name = el("input");
  name.type = "text";
  name.maxLength = 40;
  name.placeholder = tx.saveName;
  name.setAttribute("aria-label", tx.saveName);
  const drawList = () => {
    const projects = store.get().projects ?? [];
    nameSaved(savePart, kit, projects.length);
    list.replaceChildren(
      ...(projects.length
        ? projects.map((p) => {
            const row = el("div", "rocket-row");
            row.append(
              el("span", "", `${p.name} · ${nf(clean(p.design).altKm)} km`),
              button("uni-link", tx.load, () => {
                result.hide();
                act.pick(p.id);
                apply(p.design);
                drawList();
              }),
              button("uni-link", tx.del, () => {
                store.set((s) => (s.projects = (s.projects ?? []).filter((x) => x.id !== p.id)));
                if (dropLost(store, clean)) missions.draw(challenge.id);
                drawList();
                drawMarks();
              })
            );
            act.mark(row, p, drawList);
            return row;
          })
        : [el("p", "hint", tx.none)])
    );
    const on = act.note();
    if (on) list.append(on);
  };
  const saveRow = el("div", "uni-actions");
  saveRow.append(
    name,
    button("uni-primary", tx.save, () => {
      const label = `${name.value.trim().slice(0, 40) || `${tx.title} ${(store.get().projects?.length ?? 0) + 1}`} · ${tx.chShort[challenge.id]}`;
      const id = `s${Date.now().toString(36)}`;
      act.pick(id);
      store.set((s) => {
        s.projects = [{ id, name: label, mission: challenge.id, t: Date.now(), design: structuredClone(design) }, ...(s.projects ?? [])].slice(0, MAX_PROJECTS);
      });
      name.value = "";
      drawList();
      drawMarks();
    })
  );
  savePart.append(saveRow, list, el("p", "hint", tx.saved));

  // the rest of the text, in one fold
  const why = el("details", "rocket-why");
  why.append(el("summary", "", tx.why), ...tx.whyText.map((l) => el("p", "", l)));
  const more = fold(kit.more);
  more.classList.add("rk-card");
  more.append(why, el("p", "hint", tx.left), el("p", "hint", tx.sources));

  function drawAll() {
    guide.draw();
    missions.draw(challenge.id);
    readout();
  }
  wear();
  rebuildOrbit();
  rebuildSat();
  drawAll();
  drawList();
  const launch = el("div", "rk-launch");
  launch.append(verdictOut, checkBtn);
  const build = buildArea(kit, savePart, orbitCard.card, craftCard.card, reads.card);
  root.append(head, next, guide.card, more, missions.card, ...build, launch, result.card);
  root.parts = [[guide.card, more], [missions.card], build, [launch, result.card]]; // by chapter: understand, mission, build, test
  return root;
}
