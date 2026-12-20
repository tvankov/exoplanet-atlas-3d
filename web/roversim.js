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
import { el, button } from "./alphaplay.js";
import { stage3d, numText, bundled } from "./sim3d.js";
import { builtFor, dropLost, nextMission, goalText, nextBar, activeSave, kitText, withEnglish, folds, headBar, card, guideCard, missionCard, resultCard, saveStars, solver, tools, quickSaveButton, fold, buildArea, nameSaved, pictSlider, readyLine, leadTo, takeMission, isSaved, savedText } from "./workshop-kit.js";
import { partsFigure } from "./guide-parts.js";
import { PICT, wheelPicture } from "./picts.js";
import { LANDING_KG, DEFAULT_DESIGN, CHALLENGES, ROVERS, clean, analyse, run, solveDesign, rating, MARGIN } from "./rover-model.js";
export * from "./rover-model.js";

const TEXT = {
  en: {
    title: "Rover Engineer",
    nasa: "NASA's rovers",
    own: "Choose a real rover and send it over the missions. Change a part below and it becomes your own design.",
    rov: {
      sojourner: ["Sojourner", "Landed 1997 with Mars Pathfinder. 10.6 kg, 65 cm long, wheels of 13 cm, a small solar panel. The first rover on Mars: it worked 83 sols and drove about 100 m."],
      mer: ["Spirit and Opportunity", "Landed 2004. 185 kg each, 1.6 m long, wheels of 25 cm, solar panels, a robot arm that grinds rock open. Spirit drove 7.7 km, Opportunity 45 km in almost 15 years."],
      curiosity: ["Curiosity", "Landed 2012. 899 kg, 3 m long, wheels of 50 cm, a nuclear battery, a robot arm and a drill. It studies whether Mars could once support life."],
      perseverance: ["Perseverance", "Landed 2021. 1,025 kg, 3 m long, wheels of 52.5 cm, a nuclear battery. It drills rock cores to be brought to Earth one day, and it carried the helicopter Ingenuity."],
    },
    rovNote: "Mass, size, wheels and power source are real; the energy use and the driving speed are model assumptions.",
    pict: ["Bigger wheels roll over bigger stones, but weigh more.", "One panel here stands for 0.5 m² of solar cells."],
    challenges: "Missions",
    ch: {
      mars: ["Ice on Mars", "1,000 m to a place where water ice lies just under the ground, and drill for it (camera, spectrometer and drill). 14 sols."],
      moon: ["Ice on the Moon", "1,200 m into a crater at the south pole and drill for water ice (camera, spectrometer and drill). On the Moon, 1.62 m/s². 14 days."],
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
    sols: "Sols for the mission", solUnit: "sols",
    go: "Send the rover",
    again: "Again",
    verdictOk: "Mission accomplished: the rover reaches the goal in time.",
    verdictNo: "Not yet: see the lines that are marked.",
    stuckAt: "The rover is stuck.",
    rows: { camera: "Camera on board", spectrometer: "Spectrometer on board", arm: "Robot arm on board", drill: "Drill on board", obstacle: "Wheels big enough for the rocks", slope: "Wheels grip on the slope", power: "Enough energy to drive", time: "In time", mass: "Light enough for the landing system (1,100 kg)" },
    notToScale: "The rover and the rocks are drawn bigger than the ground; the slope is true.",
    sub: "Wheels. Power. Mars.",
    earthDays: [[/\bSols\b/g, "Days"], [/\bsols\b/g, "days"], [/\bsol\b/g, "day"]],
    chShort: { mars: "Ice", moon: "Moon", crater: "Crater", plain: "Plain", hill: "Hill", drill: "Drill" },
    chGoal: { mars: "1,000 m to the ice on Mars, 14 sols.", moon: "1,200 m to the ice on the Moon, 14 days.", crater: "300 m, a camera, 6 sols.", plain: "900 m, camera and spectrometer, 12 sols.", hill: "500 m up 22°, camera and arm, 10 sols.", drill: "700 m, drill a sample, 12 sols." },
    steps: [
      ["Pick the wheels", "Bigger wheels roll over bigger rocks and climb steeper slopes, but they weigh more. Six wheels climb better than four."],
      ["Energy and instruments", "Solar panels or a nuclear battery give the energy. Tick the instruments the mission needs."],
      ["Send it", "Look at the list of the mission: every line must be green. Then press the button below."],
      ["Did it work?", "Then choose the next mission. If not, change what is red and send the rover again."],
    ],
    star2: "With a margin: wheels that roll over rocks 20 % higher, and done in four fifths of the time or less",
    star3: (kg) => `Built light: at most ${kg} kg`,
    resultNums: (kg, sols, max) => `Mass ${kg} kg · ${sols} of ${max} sols`,
    solveIntro: "This is one rover that does the mission. Look at its wheels, its energy and what it carries, then press Send the rover.",
    solveWheels: (n, cm, rock, need) => `${n} wheels of ${cm} cm roll over rocks of ${rock} cm; the mission has rocks up to ${need} cm.`,
    solveSolar: (a, gen, use) => `${a} m² of panels give ${gen} Wh a sol. The rover itself uses ${use} Wh, the rest is for driving.`,
    solveRtg: (gen, use) => `The nuclear battery gives ${gen} Wh a sol, day and night. The rover itself uses ${use} Wh, the rest is for driving.`,
    solveInst: (list) => `${list}. Only what the mission needs: every instrument costs mass and energy.`,
    solveSum: (kg, sols, max) => `Together ${kg} kg (the landing system carries up to 1,100 kg). It arrives in ${sols} of ${max} sols.`,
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
    title: "Rover-Werkstatt",
    nasa: "Die Rover der NASA",
    own: "Wähle einen echten Rover und schick ihn durch die Missionen. Änderst du unten ein Teil, wird daraus dein eigener Entwurf.",
    rov: {
      sojourner: ["Sojourner", "1997 mit Mars Pathfinder gelandet. 10,6 kg, 65 cm lang, Räder von 13 cm, ein kleines Solarpaneel. Der erste Rover auf dem Mars: Er arbeitete 83 Sol und fuhr etwa 100 m."],
      mer: ["Spirit und Opportunity", "2004 gelandet. Je 185 kg, 1,6 m lang, Räder von 25 cm, Solarpaneele, ein Roboterarm, der Gestein anschleift. Spirit fuhr 7,7 km, Opportunity 45 km in fast 15 Jahren."],
      curiosity: ["Curiosity", "2012 gelandet. 899 kg, 3 m lang, Räder von 50 cm, eine Atombatterie, Roboterarm und Bohrer. Er untersucht, ob auf dem Mars einmal Leben möglich war."],
      perseverance: ["Perseverance", "2021 gelandet. 1.025 kg, 3 m lang, Räder von 52,5 cm, eine Atombatterie. Er bohrt Gesteinskerne, die einmal zur Erde gebracht werden sollen, und hatte den Hubschrauber Ingenuity dabei."],
    },
    rovNote: "Masse, Größe, Räder und Stromquelle sind echt; Energieverbrauch und Fahrtempo sind Modellannahmen.",
    pict: ["Größere Räder rollen über größere Steine, wiegen aber mehr.", "Ein Feld hier steht für 0,5 m² Solarzellen."],
    challenges: "Missionen",
    ch: {
      mars: ["Eis auf dem Mars", "1.000 m zu einem Ort, wo Wassereis dicht unter dem Boden liegt, und danach bohren (Kamera, Spektrometer und Bohrer). 14 Sol."],
      moon: ["Eis auf dem Mond", "1.200 m in einen Krater am Südpol und nach Wassereis bohren (Kamera, Spektrometer und Bohrer). Auf dem Mond, 1,62 m/s². 14 Tage."],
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
    sols: "Sol für die Mission", solUnit: "Sol",
    go: "Rover losschicken",
    again: "Nochmal",
    verdictOk: "Mission geschafft: Der Rover erreicht das Ziel rechtzeitig.",
    verdictNo: "Noch nicht: Sieh dir die markierten Zeilen an.",
    stuckAt: "Der Rover steckt fest.",
    rows: { camera: "Kamera an Bord", spectrometer: "Spektrometer an Bord", arm: "Roboterarm an Bord", drill: "Bohrer an Bord", obstacle: "Räder groß genug für die Steine", slope: "Räder greifen am Hang", power: "Genug Energie zum Fahren", time: "Rechtzeitig", mass: "Leicht genug für das Landesystem (1.100 kg)" },
    notToScale: "Rover und Steine sind größer gezeichnet als der Boden; die Neigung stimmt.",
    sub: "Räder. Energie. Mars.",
    earthDays: [[/pro Sol\b/g, "pro Tag"], [/an einem Sol\b/g, "an einem Tag"], [/\bSol\b/g, "Tage"]],
    chShort: { mars: "Eis", moon: "Mond", crater: "Krater", plain: "Ebene", hill: "Hügel", drill: "Bohrer" },
    chGoal: { mars: "1.000 m zum Eis auf dem Mars, 14 Sol.", moon: "1.200 m zum Eis auf dem Mond, 14 Tage.", crater: "300 m, eine Kamera, 6 Sol.", plain: "900 m, Kamera und Spektrometer, 12 Sol.", hill: "500 m bergauf mit 22°, Kamera und Arm, 10 Sol.", drill: "700 m, eine Probe bohren, 12 Sol." },
    steps: [
      ["Räder wählen", "Größere Räder rollen über größere Steine und schaffen steilere Hänge, wiegen aber mehr. Sechs Räder klettern besser als vier."],
      ["Energie und Instrumente", "Solarzellen oder eine Atombatterie liefern die Energie. Hake die Instrumente an, die die Mission braucht."],
      ["Losschicken", "Sieh dir die Liste der Mission an: Jede Zeile muss grün sein. Dann drücke den Knopf unten."],
      ["Hat es geklappt?", "Dann wähle die nächste Mission. Wenn nicht, ändere, was rot ist, und schicke den Rover noch einmal los."],
    ],
    star2: "Mit Reserve: Räder, die über 20 % höhere Steine rollen, und in vier Fünfteln der Zeit oder schneller geschafft",
    star3: (kg) => `Leicht gebaut: höchstens ${kg} kg`,
    resultNums: (kg, sols, max) => `Masse ${kg} kg · ${sols} von ${max} Sol`,
    solveIntro: "Das ist ein Rover, der die Mission schafft. Sieh dir seine Räder, seine Energie und seine Last an, und drücke dann Rover losschicken.",
    solveWheels: (n, cm, rock, need) => `${n} Räder mit ${cm} cm rollen über Steine von ${rock} cm; die Mission hat Steine bis ${need} cm.`,
    solveSolar: (a, gen, use) => `${a} m² Solarzellen liefern ${gen} Wh pro Sol. Der Rover selbst braucht ${use} Wh, der Rest bleibt zum Fahren.`,
    solveRtg: (gen, use) => `Die Atombatterie liefert ${gen} Wh pro Sol, Tag und Nacht. Der Rover selbst braucht ${use} Wh, der Rest bleibt zum Fahren.`,
    solveInst: (list) => `${list}. Nur, was die Mission braucht: Jedes Instrument kostet Masse und Energie.`,
    solveSum: (kg, sols, max) => `Zusammen ${kg} kg (das Landesystem trägt bis zu 1.100 kg). Er kommt in ${sols} von ${max} Sol an.`,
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
    title: "探査車の工房",
    nasa: "NASAの探査車",
    own: "実際の探査車を選んでミッションに送り出そう。下の部品を変えると、あなた自身の設計になります。",
    rov: {
      sojourner: ["ソジャーナ", "1997年にマーズ・パスファインダーで着陸。10.6 kg、全長65 cm、車輪13 cm、小型の太陽電池。火星初の探査車で、83ソル活動し約100 m走りました。"],
      mer: ["スピリットとオポチュニティ", "2004年着陸。各185 kg、全長1.6 m、車輪25 cm、太陽電池、岩の表面を削るロボットアーム。スピリットは7.7 km、オポチュニティは約15年で45 km走りました。"],
      curiosity: ["キュリオシティ", "2012年着陸。899 kg、全長3 m、車輪50 cm、原子力電池、ロボットアームとドリル。火星がかつて生命を支えられたかを調べています。"],
      perseverance: ["パーサヴィアランス", "2021年着陸。1,025 kg、全長3 m、車輪52.5 cm、原子力電池。いつか地球へ持ち帰る岩石コアを採取し、ヘリコプター「インジェニュイティ」を運びました。"],
    },
    rovNote: "質量・大きさ・車輪・電源は実際の値です。消費電力と走行速度はモデル上の仮定です。",
    pict: ["大きい車輪は大きい石を越えられますが、重くなります。", "パネル1枚は太陽電池0.5m²を表します。"],
    challenges: "ミッション",
    ch: {
      mars: ["火星の氷", "水の氷が地面のすぐ下にある場所まで1,000 m進み、掘る（カメラ、分光計、ドリル）。14ソル。"],
      moon: ["月の氷", "南極のクレーターへ1,200 m進み、水の氷を掘る（カメラ、分光計、ドリル）。月面は1.62 m/s²。14日。"],
      crater: ["クレーターの底", "小さな岩のあるほぼ平らな地面を300 m。カメラだけで足ります。6ソル。"],
      plain: ["岩だらけの平原", "大きめの岩のある地面を900 m。カメラと、岩を調べる分光計。12ソル。"],
      hill: ["丘をのぼる", "傾斜22°の急な坂を500 m、カメラとロボットアーム付き。10ソル。"],
      drill: ["掘削地点", "険しい地面を700 m進み、試料を掘る場所へ（カメラ、アーム、ドリル）。12ソル。"],
    },
    design: "探査車",
    wheelCm: "車輪の直径",
    wheels: "車輪",
    power: "エネルギー",
    solar: "太陽電池",
    rtg: "原子力電池（RTG）",
    area: "パネルの面積",
    inst: "機器",
    camera: "カメラ",
    spectrometer: "分光計",
    arm: "ロボットアーム",
    drill: "ドリル",
    reads: "どういう意味か",
    mass: "質量",
    obstacle: "乗り越えられる最も高い岩",
    slope: "登れる最も急な坂",
    energy: "1ソルのエネルギー",
    forDriving: "走行に使える",
    speed: "速さ",
    perSol: "1ソルに進む距離",
    sols: "ミッションのソル数", solUnit: "ソル",
    go: "探査車を送り出す",
    again: "もう一度",
    verdictOk: "ミッション達成：探査車は時間内にゴールに着きます。",
    verdictNo: "まだです：印のついた行を見てください。",
    stuckAt: "探査車が動けなくなりました。",
    rows: { camera: "カメラを搭載", spectrometer: "分光計を搭載", arm: "ロボットアームを搭載", drill: "ドリルを搭載", obstacle: "岩に対して十分な大きさの車輪", slope: "坂で車輪がつかむ", power: "走るのに十分なエネルギー", time: "時間内", mass: "着陸システムで運べる軽さ（1,100 kg）" },
    notToScale: "探査車と岩は地面より大きく描いてあります。坂の角度は本物です。",
    saveTitle: "保存",
    saveName: "設計の名前",
    save: "保存",
    load: "読み込む",
    del: "削除",
    none: "まだ何も保存されていません。",
    saved: "設計と達成したミッションはこのブラウザに保存されます（アカウントがあればアカウントにも）。",
    why: "計算のしかた",
    whyText: [
      "大きな車輪は大きな岩を乗り越え、速く走れますが、重くなります。ロッカーボギーの6輪は4輪より登るのが得意です。キュリオシティの直径50 cmの車輪は、約65 cmの岩を越えます。",
      "探査車は自分で電力を作らなければなりません。太陽電池は埃っぽい日には少なく、夜はゼロです。原子力電池（RTG）は、キュリオシティやパーセヴェランスのように昼も夜も約110 Wを出しますが、重さは45 kgです。",
      "探査車が積んでいるものは、使っていなくても毎ソルエネルギーを使います。暖房、コンピューター、機器の分を引いた残りが走行に使え、走れるのは1ソルに最大1時間です。",
    ],
    left: "省いたもの：時間がたつとパネルに積もる埃、寒い夜と季節、砂での車輪の空転、地球との無線、着陸、指令の遅れ。基本装備、パネル、速さの数値はモデルの仮定です。",
    sources: "出典：NASA（火星のデータシート 3.71 m/s²、mars.nasa.govのキュリオシティ、パーセヴェランス、スピリット、オポチュニティの情報、RPS）。残りはモデルの仮定です。",
    sub: "車輪。エネルギー。火星。",
    earthDays: [[/ソル/g, "日"]],
    chShort: { mars: "氷", moon: "月", crater: "クレーター", plain: "平原", hill: "丘", drill: "掘削" },
    chGoal: { mars: "火星の氷まで1,000 m、14ソル。", moon: "月の氷まで1,200 m、14日。", crater: "300 m、カメラ、6ソル。", plain: "900 m、カメラと分光計、12ソル。", hill: "傾斜22°を500 m、カメラとアーム、10ソル。", drill: "700 m、試料を掘る、12ソル。" },
    steps: [
      ["車輪を選ぶ", "大きな車輪は大きな岩を乗り越え、急な坂も登れますが、重くなります。6輪は4輪より登れます。"],
      ["エネルギーと機器", "太陽電池か原子力電池がエネルギーを出します。ミッションに必要な機器にチェックを入れます。"],
      ["送り出す", "ミッションのリストを見ます：すべての行が緑になるはずです。そうしたら下のボタンを押します。"],
      ["うまくいった？", "それなら次のミッションを選びます。だめなら、赤いところを直してもう一度送り出します。"],
    ],
    star2: "余裕あり：20 %高い岩を乗り越える車輪で、時間の5分の4以内に達成",
    star3: (kg) => `軽量：${kg} kg 以下`,
    resultNums: (kg, sols, max) => `質量 ${kg} kg · ${max}ソル中${sols}ソル`,
    solveIntro: "ミッションを達成する探査車の一例です。車輪、エネルギー、積んでいるものを見てから、探査車を送り出すを押してください。",
    solveWheels: (n, cm, rock, need) => `直径${cm} cmの車輪${n}個は高さ${rock} cmの岩を越えられます。ミッションの岩は最大${need} cmです。`,
    solveSolar: (a, gen, use) => `${a} m²の太陽電池は1ソルに${gen} Wh出します。探査車自身が${use} Wh使い、残りが走行に回ります。`,
    solveRtg: (gen, use) => `原子力電池は昼も夜も1ソルに${gen} Wh出します。探査車自身が${use} Wh使い、残りが走行に回ります。`,
    solveInst: (list) => `${list}。ミッションに必要なものだけ：機器は質量もエネルギーも使います。`,
    solveSum: (kg, sols, max) => `合計 ${kg} kg（着陸システムは最大1,100 kg）。${max}ソル中${sols}ソルで着きます。`,
  },
  bg: {
    title: "Работилница за роувъри",
    nasa: "Марсоходите на НАСА",
    own: "Избери истински марсоход и го изпрати по мисиите. Смениш ли част отдолу, той става твой собствен проект.",
    rov: {
      sojourner: ["Sojourner", "Кацнал през 1997 г. с Mars Pathfinder. 10,6 кг, дълъг 65 см, колела 13 см, малък слънчев панел. Първият марсоход: работил 83 сола и изминал около 100 м."],
      mer: ["Spirit и Opportunity", "Кацнали през 2004 г. По 185 кг, дълги 1,6 м, колела 25 см, слънчеви панели, роботизирана ръка, която шлайфа скалите. Spirit изминал 7,7 км, Opportunity 45 км за близо 15 години."],
      curiosity: ["Curiosity", "Кацнал през 2012 г. 899 кг, дълъг 3 м, колела 50 см, ядрена батерия, роботизирана ръка и сонда. Проучва дали на Марс някога е могло да има живот."],
      perseverance: ["Perseverance", "Кацнал през 2021 г. 1025 кг, дълъг 3 м, колела 52,5 см, ядрена батерия. Пробива скални проби, които един ден да бъдат донесени на Земята, и носеше хеликоптера Ingenuity."],
    },
    rovNote: "Масата, размерът, колелата и източникът на енергия са истински; разходът на енергия и скоростта са допускания на модела.",
    pict: ["По-големите колела минават през по-големи камъни, но тежат повече.", "Един панел тук означава 0,5 м² слънчеви клетки."],
    challenges: "Мисии",
    ch: {
      mars: ["Лед на Марс", "1 000 m до място, където водният лед е плитко под повърхността, и сондиране (камера, спектрометър и сонда). 14 сола."],
      moon: ["Лед на Луната", "1 200 m в кратер на южния полюс и сондиране за воден лед (камера, спектрометър и сонда). На Луната, 1,62 m/s². 14 дни."],
      crater: ["Дъното на кратера", "300 м по доста равна земя с малки камъни. Камерата стига. 6 сола."],
      plain: ["Каменистата равнина", "900 м с по-големи камъни; камера и спектрометър за изследване на камъните. 12 сола."],
      hill: ["Нагоре по хълма", "500 м по стръмен склон от 22°, с камера и роботизирана ръка. 10 сола."],
      drill: ["Място за сондиране", "700 м по грапава земя до място, където роувърът взема проба (камера, ръка и сонда). 12 сола."],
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
    arm: "Роботизирана ръка",
    drill: "Сонда",
    reads: "Какво означава",
    mass: "Маса",
    obstacle: "Най-висок камък, през който минава",
    slope: "Най-стръмен склон, който изкачва",
    energy: "Енергия за сол",
    forDriving: "остават за каране",
    speed: "Скорост",
    perSol: "Път за сол",
    sols: "Сола за мисията", solUnit: "сола",
    go: "Изпрати ровъра",
    again: "Пак",
    verdictOk: "Мисията е изпълнена: роувърът стига целта навреме.",
    verdictNo: "Още не: виж отбелязаните редове.",
    stuckAt: "Роувърът заседна.",
    rows: { camera: "Камера на борда", spectrometer: "Спектрометър на борда", arm: "Роботизирана ръка на борда", drill: "Сонда на борда", obstacle: "Колелата са достатъчно големи за камъните", slope: "Колелата държат на склона", power: "Достатъчно енергия за каране", time: "Навреме", mass: "Достатъчно лек за системата за кацане (1100 кг)" },
    notToScale: "Роувърът и камъните са нарисувани по-големи от земята; наклонът е верен.",
    saveTitle: "Запази",
    saveName: "Име на проекта",
    save: "Запази",
    load: "Зареди",
    del: "Изтрий",
    none: "Още нищо не е запазено.",
    saved: "Проектите и изпълнените мисии се пазят в този браузър, а и в профила ти, ако имаш такъв.",
    why: "Как се изчислява",
    whyText: [
      "По-големите колела минават през по-големи камъни и карат по-бързо, но тежат повече. Шест колела на люлеещо се окачване (rocker-bogie) катерят по-добре от четири; колелата на Curiosity от 50 см минават през камъни от около 65 см.",
      "Роувърът трябва сам да си прави ток. Слънчевите панели дават по-малко в прашен ден и нищо нощем. Ядрената батерия (RTG) дава около 110 W денонощно, както при Curiosity и Perseverance, но тежи 45 кг.",
      "Всичко, което роувърът носи, харчи енергия всеки сол, дори когато не се ползва. Каквото остане след отоплението, компютъра и уредите, може да отиде за каране, а той кара най-много един час на сол.",
    ],
    left: "Пропуснато: прахът по панелите с времето, студените нощи и сезоните, пробуксуването на колелата в пясък, радиовръзката със Земята, кацането и закъснението на командите. Числата за базовото оборудване, панелите и скоростта са допускания на модела.",
    sources: "Източници: НАСА (таблица за Марс, 3,71 m/s²; факти за Curiosity, Perseverance, Spirit и Opportunity на mars.nasa.gov; RPS). Останалото са допускания на модела.",
    sub: "Колела. Енергия. Марс.",
    earthDays: [[/Сола(?![а-я])/g, "Дни"], [/сола(?![а-я])/g, "дни"], [/сол(?![а-я])/g, "ден"]],
    chShort: { mars: "Лед", moon: "Луна", crater: "Кратер", plain: "Равнина", hill: "Хълм", drill: "Сонда" },
    chGoal: { mars: "1 000 m до леда на Марс, 14 сола.", moon: "1 200 m до леда на Луната, 14 дни.", crater: "300 м, камера, 6 сола.", plain: "900 м, камера и спектрометър, 12 сола.", hill: "500 м нагоре с 22°, камера и ръка, 10 сола.", drill: "700 м, пробиване на проба, 12 сола." },
    steps: [
      ["Избери колелата", "По-големите колела минават през по-големи камъни и изкачват по-стръмни склонове, но тежат повече. Шест колела катерят по-добре от четири."],
      ["Енергия и уреди", "Слънчеви панели или ядрена батерия дават енергията. Отбележи уредите, които мисията изисква."],
      ["Изпрати го", "Погледни списъка на мисията: всеки ред трябва да е зелен. После натисни бутона отдолу."],
      ["Получи ли се?", "Тогава избери следващата мисия. Ако не, промени червеното и изпрати ровъра пак."],
    ],
    star2: "Със запас: колела, които минават през 20 % по-високи камъни, и готово за четири пети от времето или по-бързо",
    star3: (kg) => `Лек: най-много ${kg} кг`,
    resultNums: (kg, sols, max) => `Маса ${kg} кг · ${sols} от ${max} сола`,
    solveIntro: "Това е един ровър, който изпълнява мисията. Виж колелата му, енергията и товара, после натисни Изпрати ровъра.",
    solveWheels: (n, cm, rock, need) => `${n} колела от ${cm} см минават през камъни до ${rock} см; в мисията има камъни до ${need} см.`,
    solveSolar: (a, gen, use) => `${a} m² панели дават ${gen} Wh на сол. Самият ровър харчи ${use} Wh, остатъкът е за каране.`,
    solveRtg: (gen, use) => `Ядрената батерия дава ${gen} Wh на сол, денонощно. Самият ровър харчи ${use} Wh, остатъкът е за каране.`,
    solveInst: (list) => `${list}. Само каквото мисията изисква: всеки уред струва маса и енергия.`,
    solveSum: (kg, sols, max) => `Общо ${kg} кг (системата за кацане носи до 1100 кг). Стига за ${sols} от ${max} сола.`,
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
  mars: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 40q10-18 22-6t22-8v22H2z" fill="#b9603a"/><ellipse cx="24" cy="39" rx="11" ry="4" fill="#6e3320"/><path d="M20 38l3-7 3 7zM26 40l3-5 2 5z" fill="#bfe4ff"/><circle cx="37" cy="10" r="4" fill="#ffd9a0"/></svg>`,
  moon: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 40q10-18 22-6t22-8v22H2z" fill="#9aa1b0"/><ellipse cx="24" cy="39" rx="11" ry="4" fill="#3c4356"/><path d="M20 38l3-7 3 7zM26 40l3-5 2 5z" fill="#bfe4ff"/><circle cx="37" cy="10" r="6" fill="#2f7fd8"/><path d="M34 8q4-2 6 2t-3 4q-4-1-3-6z" fill="#4fb36a"/></svg>`,
  crater: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 36q22-10 44 0v8H2z" fill="#b8693f"/><ellipse cx="24" cy="36" rx="14" ry="4" fill="#8a4a2a"/><ellipse cx="24" cy="35" rx="11" ry="2.6" fill="#a2593a"/><circle cx="36" cy="14" r="5" fill="#ffd9a0"/><rect x="14" y="26" width="14" height="5" rx="1.5" fill="#d4d6da"/><circle cx="17" cy="33" r="2.4" fill="#2a2d33"/><circle cx="25" cy="33" r="2.4" fill="#2a2d33"/><path d="M24 26v-5h3" stroke="#d4d6da" stroke-width="1.5" fill="none"/></svg>`,
  plain: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 38q22-6 44 0v8H2z" fill="#b8693f"/><path d="M6 38l3-7 5 2 2 5zM30 39l3-9 6 1 3 8zM19 40l2-5 4 1 1 4z" fill="#6b4a38"/><rect x="14" y="21" width="13" height="5" rx="1.5" fill="#d4d6da"/><circle cx="17" cy="29" r="2.3" fill="#2a2d33"/><circle cx="24" cy="29" r="2.3" fill="#2a2d33"/><path d="M20 21v-4h3" stroke="#d4d6da" stroke-width="1.5" fill="none"/></svg>`,
  hill: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 44L40 14l6 2v28z" fill="#b8693f"/><path d="M2 44L40 14" stroke="#8a4a2a" stroke-width="2"/><g transform="rotate(-38 22 27)"><rect x="14" y="19" width="14" height="5" rx="1.5" fill="#d4d6da"/><circle cx="17" cy="27" r="2.4" fill="#2a2d33"/><circle cx="25" cy="27" r="2.4" fill="#2a2d33"/></g><path d="M38 8v7" stroke="#fff" stroke-width="1.5"/><path d="M38 8l6 2-6 2z" fill="#4fe38a"/></svg>`,
  drill: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 36q22-6 44 0v10H2z" fill="#b8693f"/><rect x="8" y="22" width="15" height="5" rx="1.5" fill="#d4d6da"/><circle cx="11" cy="30" r="2.4" fill="#2a2d33"/><circle cx="20" cy="30" r="2.4" fill="#2a2d33"/><path d="M23 24l9 4" stroke="#d4d6da" stroke-width="2" stroke-linecap="round"/><path d="M32 28l1 12" stroke="#e8c14a" stroke-width="3" stroke-linecap="round"/><path d="M30 41l6 0M31 43l4 0" stroke="#6b4a38" stroke-width="1.6" stroke-linecap="round"/></svg>`,
};
const ROVER_SVG = `<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true"><defs><radialGradient id="rvg" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#ff9a5a" stop-opacity=".5"/><stop offset="1" stop-color="#ff9a5a" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="34" r="30" fill="url(#rvg)"/><rect x="14" y="30" width="32" height="10" rx="2.5" fill="#d4d6da"/><rect x="22" y="22" width="14" height="8" rx="1.5" fill="#1c3a8a" stroke="#6cb2ff" stroke-width="1"/><path d="M46 34l10-6" stroke="#d4d6da" stroke-width="3" stroke-linecap="round"/><path d="M42 30v-12M39 15h7v5h-7z" stroke="#d4d6da" stroke-width="2" fill="#2a2d33"/><g fill="#2a2d33" stroke="#8795b3" stroke-width="1.5"><circle cx="17" cy="46" r="6"/><circle cx="31" cy="47" r="6"/><circle cx="45" cy="46" r="6"/></g></svg>`;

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

// the materials of the rover are made once (a new one at every slider move would be a new shader for the graphics card)
function makeMaterials() {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  return {
    steel: std({ color: 0xd4d6da, metalness: 0.5, roughness: 0.5 }),
    dark: std({ color: 0x2a2d33, roughness: 0.8 }),
    panel: std({ color: 0x1c3a8a, metalness: 0.3, roughness: 0.35, emissive: 0x0a1a44 }),
    rtg: std({ color: 0x555a63, metalness: 0.7, roughness: 0.4 }),
    spec: std({ color: 0xffb347 }),
    drill: std({ color: 0xe8c14a }),
  };
}
const freeShapes = (g) => g.traverse((o) => o.geometry?.dispose?.());
function roverModel(d, mat) {
  const g = new THREE.Group();
  const u = (m) => m * OBJ; // metres of the rover into units of the picture
  const { steel, dark } = mat;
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
    const panel = new THREE.Mesh(new THREE.BoxGeometry(u(side), u(0.04), u(side * 0.8)), mat.panel);
    panel.position.set(u(-0.3), top + u(0.35), 0);
    panel.rotation.z = 0.12;
    g.add(panel);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(u(0.04), u(0.04), u(0.35), 6), steel);
    post.position.set(u(-0.3), top + u(0.17), 0);
    g.add(post);
  } else {
    const rtg = new THREE.Mesh(new THREE.CylinderGeometry(u(0.18), u(0.18), u(0.9), 10), mat.rtg);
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
    const sp = new THREE.Mesh(new THREE.BoxGeometry(u(0.25), u(0.2), u(0.2)), mat.spec);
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
    const dr = new THREE.Mesh(new THREE.CylinderGeometry(u(0.03), u(0.07), u(0.6), 8), mat.drill);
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
  const wish = takeMission(); // the Moon programme asks for its mission
  let challenge = CHALLENGES.find((c) => c.id === wish) ?? CHALLENGES.find((c) => !store.get().done?.[c.id]) ?? CHALLENGES[0];
  const root = el("div", "sun-play rocket-sim rov-sim");
  // on the Moon a "sol" is an Earth day
  const inDays = (s) => (challenge.body === "moon" ? tx.earthDays.reduce((t, [a, b]) => t.replace(a, b), s) : s);
  // what a row asks for, in the language of the page and in days on the Moon (the model gives the unit "sols": "≤ 14 sols" stood on the Moon)
  const goalOf = (c) => (c?.goal?.unit === "sols" ? inDays(goalText(c, nf).replace(/sols$/, tx.solUnit)) : goalText(c, nf));

  // the picture
  const view = stage3d({ height: 300, label: tx.title, clear: 0x1b1210 });
  const scene = view.scene;
  scene.fog = new THREE.Fog(0xc9976a, 70, 160);
  scene.background = new THREE.Color(0xd9a77a);
  const sun = new THREE.DirectionalLight(0xffeedd, 3.2);
  sun.position.set(-30, 40, 25);
  scene.add(sun, new THREE.HemisphereLight(0xffd9b0, 0x6b3a22, 0.9));
  const mat = makeMaterials();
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
    if (ground) {
      scene.remove(ground);
      ground.traverse((o) => (o.geometry?.dispose?.(), o.material?.dispose?.())); // the old ground goes back to the graphics memory
    }
    ground = buildGround(challenge);
    scene.add(ground);
    rebuildRover();
    view.camera.position.set(5, groundHeight(5, 0, challenge) + 3.2, 6.5);
    view.controls.target.set(2, groundHeight(2, 0, challenge) + 1, 0);
  };
  const rebuildRover = () => {
    if (rover) {
      scene.remove(rover);
      freeShapes(rover);
    }
    rover = roverModel(design, mat);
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

  // ---- the cards: head, result, quick guide, missions, the rover (wheels), energy, instruments, the numbers, the send button at the foot
  const kit = kitText(lang);
  const act = activeSave(store, clean, lang);
  dropLost(store, clean);
  const foldable = folds("rover-folds"); // the cards keep their state in this browser
  const hasPlayed = !!store.get().last && Object.keys(store.get().done ?? {}).length > 0;
  const head = headBar(ROVER_SVG, tx.title, tx.sub);
  const result = resultCard();
  const wheelCard = card(tx.design, foldable, "wheels");
  const energyCard = card(tx.power, foldable, "energy");
  const instCard = card(tx.inst, foldable, "inst");
  let go = null;
  const guide = guideCard({
    kit,
    parts: partsFigure("rover", lang),
    steps: tx.steps,
    foldable,
    shutAtFirst: hasPlayed,
    onStep: (n) => {
      wheelCard.card.classList.toggle("hot", n === 1);
      energyCard.card.classList.toggle("hot", n === 2);
      instCard.card.classList.toggle("hot", n === 2);
      go?.classList.toggle("hot", n === 3);
    },
  });
  const verdictOut = el("strong", "rk-verdict");
  const selectChallenge = (id) => {
    solving.hide();
    challenge = CHALLENGES.find((c) => c.id === id);
    const built = store.get().built?.[id]; // what was built for this mission before comes back, and its saved design is chosen
    if (built) {
      design = clean(built);
      syncControls();
      act.match(design);
      queueMicrotask(drawList);
    }
    progress = 0;
    run_ = null;
    verdictOut.textContent = "";
    result.hide();
    go.textContent = tx.go;
    drawAll();
    rebuild();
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
  const wheelIn = slider(15, 70, 1, design.wheelCm, tx.wheelCm);
  const wheelOut = el("p", "rk-line");
  const wheelsRow = el("div", "sat-inst");
  const powerRow = el("div", "sat-inst");
  const areaIn = slider(0.5, 10, 0.5, design.areaM2, tx.area);
  const areaOut = el("p", "rk-line");
  const instRow = el("div", "sat-inst");
  const readsOut = el("div", "rocket-numbers");
  const ready = readyLine(lang);
  const next = nextBar(lang);
  next.mission = nextMission(store, CHALLENGES.map((c) => c.id), () => challenge.id, (id) => tx.ch[id][0], selectChallenge);
  const draw0 = missions.draw;
  missions.draw = (id) => {
    draw0(id);
    next.refresh();
  };
  const touched = (n) => {
    delete design.type; // a part was changed: from now on it is the visitor's own design
    guide.to(n);
    result.hide();
  };
  const radio = (name, items, current, set, step) => {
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
        touched(step);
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
      touched(3);
      changed(true);
    });
    label.append(c, " ", tx[key]);
    return label;
  };
  const uid = `r${Math.random().toString(36).slice(2, 6)}`;
  wheelsRow.append(...radio(`${uid}w`, [[4, `4 ${tx.wheels}`], [6, `6 ${tx.wheels}`]], () => design.wheels, (v) => (design.wheels = +v), 2));
  powerRow.append(...radio(`${uid}p`, [["solar", tx.solar], ["rtg", tx.rtg]], () => design.power, (v) => (design.power = v), 2));
  instRow.append(box("camera"), box("spectrometer"), box("arm"), box("drill"));
  const syncVisibility = () => {
    areaBox.style.display = design.power === "solar" ? "" : "none";
  };
  // the model in the hall is told of a change at most every 150 ms (it builds its parts anew each time)
  const notify = bundled(() => hooks.change?.(structuredClone(design), run(design, challenge), challenge));
  const wheelBox = pictSlider(wheelOut, wheelIn, "15 cm", "70 cm", tx.pict[0]);
  const areaBox = pictSlider(areaOut, areaIn, `${nf(0.5, 1)} m²`, "10 m²", tx.pict[1]);
  const readout = () => {
    wheelBox.show(wheelPicture(design.wheelCm));
    areaBox.show(PICT.panel, design.areaM2 * 2);
    markType();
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
    for (const line of readsOut.children) line.textContent = inDays(line.textContent);
    // what the mission asks for, ticked off as the rover changes
    drawMarks(r);
    notify();
  };
  // the picture follows the sliders at most every 150 ms (a new shape at every pixel of a drag would fill the graphics memory)
  const redraw = bundled(rebuildRover);
  const changed = (rebuildModel) => {
    design.wheelCm = +wheelIn.value;
    design.areaM2 = +areaIn.value;
    if (rebuildModel) redraw();
    readout();
  };
  wheelIn.addEventListener("input", () => {
    touched(2);
    changed(true);
  });
  areaIn.addEventListener("input", () => {
    touched(3);
    changed(true);
  });

  // NASA's real rovers: one press puts it on the stand
  const nasaCard = card(tx.nasa, foldable, "nasa");
  const typeRow = el("div", "rov-grid");
  const typeText = el("p", "rk-line");
  const typeButtons = Object.keys(ROVERS).map((id) => {
    const b = button("rov-type", "", () => {
      solving.hide();
      result.hide();
      verdictOut.textContent = "";
      go.textContent = tx.go;
      apply({ type: id });
    });
    b.dataset.id = id;
    // the picture is filled in by the workshop on the island, which has the model of the rover
    const picture = el("img");
    picture.alt = "";
    b.append(picture, el("strong", "", tx.rov[id][0]), el("span", "", `${ROVERS[id].year} · ${nf(ROVERS[id].lengthM, 2)} m`));
    return b;
  });
  typeRow.append(...typeButtons);
  nasaCard.card.append(el("p", "hint", tx.own), typeRow, typeText, el("p", "hint", tx.rovNote));
  const markType = () => {
    for (const b of typeButtons) b.setAttribute("aria-pressed", String(b.dataset.id === design.type));
    typeText.textContent = design.type ? tx.rov[design.type][1] : "";
  };

  // the solution of the open mission, explained part by part; the visitor's own design can be taken back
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
  const apply = (d) => {
    design = clean(d);
    progress = 0;
    run_ = null;
    syncControls();
    rebuildRover();
    readout();
  };
  const solving = solver({
    kit,
    onChange: () => {
      result.hide();
      verdictOut.textContent = "";
      go.textContent = tx.go;
    },
    solve: () => {
      const found = solveDesign(challenge);
      if (!found) return null;
      const mine = structuredClone(design);
      const r = run(found, challenge);
      const a = r.a;
      const names = challenge.needs.map((k) => tx[k]);
      return {
        intro: tx.solveIntro,
        lines: [
          [tx.wheels, tx.solveWheels(found.wheels, found.wheelCm, nf(a.obstacleM * 100), nf(challenge.obstacleM * 100))],
          [tx.power, found.power === "solar" ? inDays(tx.solveSolar(nf(found.areaM2, 1), nf(a.powerWh), nf(a.useWh))) : inDays(tx.solveRtg(nf(a.powerWh), nf(a.useWh)))],
          [tx.inst, tx.solveInst(names.join(", "))],
        ],
        sum: inDays(tx.solveSum(nf(a.massKg), nf(r.sols), nf(challenge.maxSols))),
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
  function drawMarks(r = run(design, challenge)) {
    if (act.follow(design)) drawList();
    const marks = r.checks.map((c) => [c.ok, tx.rows[c.id]]);
    marks.push([saved(), savedText(lang).row]);
    missions.tick(marks.map((m, i) => [...m, () => goTo(r.checks[i]?.id ?? "saved"), goalOf(r.checks[i])]));
    ready.say(marks, tx.go);
    next.say(marks.map((m, i) => [...m, () => goTo(r.checks[i]?.id ?? "saved"), goalOf(r.checks[i])]), () => leadTo(go, hooks.showTest));
  }
  const saveNow = () => {
    if (!act.id) {
      const id = `m${Date.now().toString(36)}`;
      store.set((s) => {
        s.projects = [{ id, name: `${tx.title} ${(s.projects?.length ?? 0) + 1} · ${tx.chShort[challenge.id]}`, mission: challenge.id, t: Date.now(), design: structuredClone(design) }, ...(s.projects ?? [])].slice(0, MAX_PROJECTS);
      });
      act.pick(id);
    }
    drawList();
    drawMarks();
  };
  wheelCard.head.insertBefore(tools(solving.button, quickSaveButton(kit, saveNow)), wheelCard.head.querySelector(".rk-chev"));
  wheelCard.card.append(solving.note, view.canvas, el("p", "hint", tx.notToScale), wheelBox, wheelsRow);
  energyCard.card.append(powerRow, areaBox);
  instCard.card.append(instRow);
  const reads = card(tx.reads, foldable, "reads");
  reads.card.append(ready, readsOut);

  const places = {
    camera: () => instRow,
    spectrometer: () => instRow,
    arm: () => instRow,
    drill: () => instRow,
    obstacle: () => wheelBox,
    slope: () => wheelBox,
    power: () => powerRow,
    time: () => (design.power === "solar" ? areaBox : powerRow),
    mass: () => readsOut.firstElementChild,
  };
  const goTo = (id) => {
    if (id === "saved") savePart.open = true;
    leadTo(id === "saved" ? saveRow : places[id](), hooks.showBuild);
  };

  // the report under the button: stars for the test, and what each star asks for, or what is missing
  const showResult = (r) => {
    const rt = rating(design, challenge);
    const ok = r.ok && saved();
    result.show({
      kit,
      stars: ok ? rt.stars : 0,
      numbers: inDays(tx.resultNums(nf(r.a.massKg), Number.isFinite(r.sols) ? nf(r.sols) : "∞", nf(challenge.maxSols))),
      rows: ok
        ? [
            [rt.stars > 0, kit.star1],
            [rt.reserve, tx.star2, () => goTo(r.a.obstacleM < challenge.obstacleM * MARGIN.obstacle ? "obstacle" : "time")],
            [rt.light, tx.star3(nf(Math.round(rt.limitKg))), () => goTo("mass")],
          ]
        : [...r.checks.map((c) => [c.ok, tx.rows[c.id], () => goTo(c.id), goalOf(c)]), [saved(), savedText(lang).row, () => goTo("saved")]],
    });
    if (ok) saveStars(store, challenge.id, rt.stars);
    result.card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  go = button("uni-primary rk-go", tx.go, () => {
    const r = run(design, challenge);
    progress = 0;
    place(0);
    run_ = { result: r };
    go.textContent = tx.again;
    guide.set(4);
    verdictOut.textContent = r.ok && !saved() ? savedText(lang).unsaved : r.ok ? tx.verdictOk : r.stuck != null ? `${tx.stuckAt} ${tx.verdictNo}` : tx.verdictNo;
    hooks.run?.(r, verdictOut.textContent);
    store.set((s) => (s.last = structuredClone(design)));
    const pid = builtFor(store, design, clean);
    if (r.ok && saved())
      store.set((s) => {
        s.done ??= {};
        s.done[challenge.id] ??= Date.now();
        s.built ??= {};
        s.built[challenge.id] = structuredClone(design);
        s.builtOf ??= {};
        s.builtOf[challenge.id] = pid;
      });
    showResult(r);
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
              el("span", "", `${p.name} · ${nf(analyse(clean(p.design)).massKg)} kg`),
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
      const id = `m${Date.now().toString(36)}`;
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
  if (hooks.flat === false) view.canvas.style.display = "none";
  syncVisibility();
  rebuild();
  drawAll();
  drawList();
  const launch = el("div", "rk-launch");
  launch.append(verdictOut, go);
  const build = buildArea(kit, savePart, nasaCard.card, wheelCard.card, energyCard.card, instCard.card, reads.card);
  root.append(head, next, guide.card, more, missions.card, ...build, launch, result.card);
  root.parts = [[guide.card, more], [missions.card], build, [launch, result.card]]; // by chapter: understand, mission, build, test
  return root;
}
