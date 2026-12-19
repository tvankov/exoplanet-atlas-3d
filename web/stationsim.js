// Simulation "Space Station": the controls (height of the orbit, crew, living and laboratory modules, solar wings, radiators, battery, docking ports,
// robot arm, length of the stay), what they mean, the check against a mission, and saving. The picture is the station over the Earth in 3D
// (station3d.js), which calls this widget and hears of every change through hooks. The numbers and their sources are in station-model.js.
import { el, button } from "./alphaplay.js";
import { numText, toLog, fromLog, bundled } from "./sim3d.js";
import { builtFor, dropLost, nextMission, goalText, nextBar, activeSave, kitText, withEnglish, folds, headBar, card, guideCard, missionCard, resultCard, saveStars, solver, tools, quickSaveButton, fold, buildArea, nameSaved, pictSlider, readyLine, leadTo } from "./workshop-kit.js";
import { partsFigure } from "./guide-parts.js";
import { PICT, stationPicture } from "./picts.js";
import { DEFAULT_DESIGN, CHALLENGES, clean, analyse, checks, meets, solveDesign, rating, MARGIN } from "./station-model.js";
export * from "./station-model.js";

const TEXT = {
  en: {
    title: "Space Station",
    pict: ["Height drawn enlarged. Higher up there is less air to brake the station.", "Each figure is one astronaut.", "Each tube is one living module: sleeping and eating.", "Each tube is one laboratory for experiments.", "One pair is two solar wings. They make the power.", "Each white panel gives off heat into space.", "One cell here stands for 20 kWh. It carries the station through the shadow of the Earth.", "Each ring is a docking port for a spacecraft.", "One sheet here stands for one month."],
    challenges: "Missions",
    ch: {
      first: ["The first outpost", "Three people stay 90 days. One docking port is enough."],
      iss: ["Like the ISS", "Seven people for half a year, with a laboratory, two docking ports and a robot arm."],
      science: ["Science station", "Four people and three laboratories, with the robot arm."],
      traffic: ["Space port", "Six people and four docking ports for the ships that come and go."],
    },
    orbit: "The orbit",
    alt: "Height above the ground",
    crew: "People",
    hab: "Living modules",
    lab: "Laboratories",
    pairs: "Solar wings (pairs)",
    radiators: "Radiators",
    battery: "Battery",
    ports: "Docking ports",
    arm: "Robot arm",
    days: "Stay",
    reads: "What it means",
    period: "One orbit takes",
    speed: "Speed",
    eclipse: "Longest time in the Earth's shadow per orbit",
    power: "The wings give",
    needPower: "needed (the station and the battery for the shadow)",
    load: "The station needs",
    batteryNeed: "Battery needed for the shadow",
    heat: "Radiators take away",
    heatNeed: "of heat (all the power ends as heat)",
    room: "Living room",
    roomNeed: "needed (25 m³ per person)",
    dose: "Radiation",
    doseNote: "limit",
    fuel: "Fuel to keep the height, one year",
    fuelNote: "most that can be brought",
    mass: "Mass",
    limit: "the budget allows up to",
    check: "Test the mission",
    skip: "Show the result now",
    filmLived: (n) => `The station lived through all ${n} orbits of the film.`,
    filmDark: (o) => `In the film the battery was empty in orbit ${o}: the station went dark.`,
    filmLow: (p) => `Lowest battery level in the film: ${p} %.`,
    verdictOk: "Mission accomplished: the people live and work in space.",
    verdictNo: "Not yet: see the lines that are marked.",
    rows: {
      crew: "Enough people",
      days: "Long enough stay",
      lab: "Enough laboratories",
      ports: "Enough docking ports",
      arm: "Robot arm on board",
      power: "The wings make enough power",
      battery: "The battery carries the station through the shadow",
      heat: "The radiators take away all the heat",
      room: "Enough living room",
      dose: "Radiation under the limit",
      fuel: "The fuel to hold the height can be brought",
      mass: "All of it is within the budget",
    },
    saveTitle: "Save",
    saveName: "Name of the station",
    save: "Save",
    load: "Load",
    del: "Delete",
    none: "Nothing saved yet.",
    saved: "Stations and finished missions are kept in this browser, and with your account if you have one.",
    why: "How it is worked out",
    whyText: [
      "The International Space Station flies about 408 km up and goes round the Earth in 93 minutes, 16 times a day. In every orbit it spends up to 36 minutes in the shadow of the Earth, so the batteries must carry it through, and the solar wings must make enough power for the station and for charging.",
      "Every watt of power ends as heat, and in space heat can only leave as radiation: the radiators. The ISS has eight solar wings that make about 90 kW together, and its radiators are white so that they do not take up the Sun's heat.",
      "The higher the orbit, the less the thin air slows the station down, and the less fuel it needs to hold its height. But the radiation belts get closer, and a crew takes more of the radiation. So most stations fly between about 350 and 460 km.",
    ],
    left: "Left out: the way up and the launches, the cargo, the air and water systems, the wear, space debris and the pointing of the station. Wings, radiators, modules, fuel and the budget are model assumptions.",
    sources: "Sources: NASA (ISS facts: orbit, power, radiation, modules), NASA SORCE (1,361 W/m²). Numbers of the parts are model assumptions, after the ISS.",
    sub: "People. Power. Orbit.",
    people: "The people",
    modules: "Modules",
    energyCard: "Power and heat",
    chShort: { first: "Outpost", iss: "ISS", science: "Science", traffic: "Port" },
    chGoal: { first: "3 people, 90 days.", iss: "7 people, half a year, lab and arm.", science: "4 people, 3 laboratories.", traffic: "6 people, 4 docking ports." },
    guideGoal: "Build a station where the crew can live and work: enough room, power, cooling and docking ports.",
    steps: [
      ["Crew and orbit", "Set the number of people, the days they stay and the height. The mission says how many."],
      ["Modules and power", "Living modules and laboratories give room. The wings give power, the radiators take the heat away, and the battery carries the station through the shadow."],
      ["Check", "Look at the list of the mission: every line must be green. Then press the button below."],
      ["Did it work?", "Then choose the next mission. If not, change what is red and check again."],
    ],
    star2: "With a margin: wings 10 %, radiators 15 % and battery 20 % above what is needed",
    star3: (t) => `Built light: at most ${t} t`,
    resultNums: (t, kw, d) => `Mass ${t} t · wings ${kw} kW · stay ${d} days`,
    solveIntro: "This is one station that does the mission. Look at its orbit, its modules and its power, then press Test the mission.",
    solveOrbit: (alt, dose, fuel) => `${alt} km. The radiation is ${dose} mSv a day (the limit is 0.85), and holding the height takes ${fuel} kg of fuel a year.`,
    solveRoom: (hab, lab, m3, need) => `Living modules: ${hab}, laboratories: ${lab}. With the node that is ${m3} m³ of room, and the crew needs ${need} m³.`,
    solvePower: (pairs, gen, need) => `${pairs} pairs of wings give ${gen} kW. The station needs ${need} kW, also for charging the battery.`,
    solveHeat: (n, kw, load) => `Radiators: ${n}. They take away ${kw} kW, and all of the ${load} kW the station uses ends as heat.`,
    solveBattery: (kwh, need) => `${kwh} kWh, a little more than the ${need} kWh for the shadow.`,
    solveSum: (t, limit) => `Together ${t} t. The budget allows up to ${limit} t.`,
  },
  de: {
    title: "Raumstation",
    pict: ["Höhe vergrößert gezeichnet. Weiter oben bremst weniger Luft die Station.", "Jede Figur ist eine Person an Bord.", "Jede Röhre ist ein Wohnmodul: Schlafen und Essen.", "Jede Röhre ist ein Labor für Versuche.", "Ein Paar sind zwei Solarflügel. Sie liefern den Strom.", "Jede weiße Fläche gibt Wärme ins All ab.", "Eine Zelle hier steht für 20 kWh. Sie trägt die Station durch den Erdschatten.", "Jeder Ring ist ein Andockplatz für ein Raumschiff.", "Ein Blatt hier steht für einen Monat."],
    challenges: "Missionen",
    ch: {
      first: ["Der erste Außenposten", "Drei Menschen bleiben 90 Tage. Ein Andockstutzen genügt."],
      iss: ["Wie die ISS", "Sieben Menschen für ein halbes Jahr, mit einem Labor, zwei Andockstutzen und einem Roboterarm."],
      science: ["Forschungsstation", "Vier Menschen und drei Labore, mit dem Roboterarm."],
      traffic: ["Raumhafen", "Sechs Menschen und vier Andockstutzen für die Schiffe, die kommen und gehen."],
    },
    orbit: "Die Bahn",
    alt: "Höhe über dem Boden",
    crew: "Menschen",
    hab: "Wohnmodule",
    lab: "Labore",
    pairs: "Solarflügel (Paare)",
    radiators: "Radiatoren",
    battery: "Batterie",
    ports: "Andockstutzen",
    arm: "Roboterarm",
    days: "Aufenthalt",
    reads: "Was das bedeutet",
    period: "Ein Umlauf dauert",
    speed: "Geschwindigkeit",
    eclipse: "Längste Zeit im Erdschatten pro Umlauf",
    power: "Die Flügel geben",
    needPower: "nötig (die Station und die Batterie für den Schatten)",
    load: "Die Station braucht",
    batteryNeed: "Batterie nötig für den Schatten",
    heat: "Die Radiatoren führen ab",
    heatNeed: "Wärme (aller Strom wird zu Wärme)",
    room: "Wohnraum",
    roomNeed: "nötig (25 m³ pro Person)",
    dose: "Strahlung",
    doseNote: "Grenze",
    fuel: "Treibstoff, um die Höhe zu halten, ein Jahr",
    fuelNote: "höchstens hinaufzubringen",
    mass: "Masse",
    limit: "das Budget erlaubt bis zu",
    check: "Mission testen",
    skip: "Ergebnis sofort zeigen",
    filmLived: (n) => `Die Station hat im Film alle ${n} Umläufe überstanden.`,
    filmDark: (o) => `Im Film war die Batterie im Umlauf ${o} leer: Die Station wurde dunkel.`,
    filmLow: (p) => `Niedrigster Batteriestand im Film: ${p} %.`,
    verdictOk: "Mission geschafft: Die Menschen leben und arbeiten im Weltraum.",
    verdictNo: "Noch nicht: Sieh dir die markierten Zeilen an.",
    rows: {
      crew: "Genug Menschen",
      days: "Aufenthalt lang genug",
      lab: "Genug Labore",
      ports: "Genug Andockstutzen",
      arm: "Roboterarm an Bord",
      power: "Die Flügel machen genug Strom",
      battery: "Die Batterie trägt die Station durch den Schatten",
      heat: "Die Radiatoren führen alle Wärme ab",
      room: "Genug Wohnraum",
      dose: "Strahlung unter der Grenze",
      fuel: "Der Treibstoff, um die Höhe zu halten, lässt sich hinaufbringen",
      mass: "Alles liegt im Budget",
    },
    saveTitle: "Speichern",
    saveName: "Name der Station",
    save: "Speichern",
    load: "Laden",
    del: "Löschen",
    none: "Noch nichts gespeichert.",
    saved: "Stationen und geschaffte Missionen bleiben in diesem Browser gespeichert, und mit deinem Konto, wenn du eines hast.",
    why: "So wird gerechnet",
    whyText: [
      "Die Internationale Raumstation fliegt etwa 408 km hoch und umrundet die Erde in 93 Minuten, 16-mal am Tag. In jedem Umlauf ist sie bis zu 36 Minuten im Schatten der Erde, die Batterien müssen sie also hindurchtragen, und die Solarflügel müssen genug Strom für die Station und zum Laden machen.",
      "Jedes Watt Strom endet als Wärme, und im Weltraum kann Wärme nur als Strahlung abgegeben werden: über die Radiatoren. Die ISS hat acht Solarflügel, die zusammen etwa 90 kW machen, und ihre Radiatoren sind weiß, damit sie die Wärme der Sonne nicht aufnehmen.",
      "Je höher die Bahn, desto weniger bremst die dünne Luft die Station und desto weniger Treibstoff braucht sie, um ihre Höhe zu halten. Aber die Strahlungsgürtel kommen näher, und die Besatzung bekommt mehr Strahlung ab. Darum fliegen die meisten Stationen zwischen etwa 350 und 460 km.",
    ],
    left: "Nicht enthalten: der Weg nach oben und die Starts, die Fracht, die Luft- und Wassersysteme, der Verschleiß, Weltraumschrott und die Ausrichtung der Station. Flügel, Radiatoren, Module, Treibstoff und das Budget sind Modellannahmen.",
    sources: "Quellen: NASA (ISS-Daten: Bahn, Strom, Strahlung, Module), NASA SORCE (1.361 W/m²). Die Zahlen der Teile sind Modellannahmen nach der ISS.",
    sub: "Menschen. Strom. Bahn.",
    people: "Die Menschen",
    modules: "Module",
    energyCard: "Strom und Wärme",
    chShort: { first: "Posten", iss: "ISS", science: "Forschung", traffic: "Hafen" },
    chGoal: { first: "3 Menschen, 90 Tage.", iss: "7 Menschen, ein halbes Jahr, Labor und Arm.", science: "4 Menschen, 3 Labore.", traffic: "6 Menschen, 4 Andockstutzen." },
    guideGoal: "Baue eine Station, in der die Besatzung leben und arbeiten kann: genug Platz, Strom, Kühlung und Andockstutzen.",
    steps: [
      ["Besatzung und Bahn", "Stelle ein, wie viele Menschen wie viele Tage bleiben und wie hoch die Station fliegt. Die Mission sagt dir, wie viele."],
      ["Module und Strom", "Wohnmodule und Labore geben Platz. Die Flügel liefern Strom, die Radiatoren führen die Wärme ab, und die Batterie trägt die Station durch den Schatten."],
      ["Prüfen", "Sieh dir die Liste der Mission an: Jede Zeile muss grün sein. Dann drücke den Knopf unten."],
      ["Hat es geklappt?", "Dann wähle die nächste Mission. Wenn nicht, ändere, was rot ist, und prüfe noch einmal."],
    ],
    star2: "Mit Reserve: Flügel 10 %, Radiatoren 15 % und Batterie 20 % über dem Bedarf",
    star3: (t) => `Leicht gebaut: höchstens ${t} t`,
    resultNums: (t, kw, d) => `Masse ${t} t · Flügel ${kw} kW · Aufenthalt ${d} Tage`,
    solveIntro: "Das ist eine Station, die die Mission schafft. Sieh dir ihre Bahn, ihre Module und ihren Strom an, und drücke dann Mission testen.",
    solveOrbit: (alt, dose, fuel) => `${alt} km. Die Strahlung beträgt ${dose} mSv pro Tag (die Grenze ist 0,85), und die Höhe zu halten kostet ${fuel} kg Treibstoff im Jahr.`,
    solveRoom: (hab, lab, m3, need) => `Wohnmodule: ${hab}, Labore: ${lab}. Mit dem Knoten sind das ${m3} m³ Platz, und die Besatzung braucht ${need} m³.`,
    solvePower: (pairs, gen, need) => `${pairs} Paar Flügel liefern ${gen} kW. Die Station braucht ${need} kW, auch zum Laden der Batterie.`,
    solveHeat: (n, kw, load) => `Radiatoren: ${n}. Sie führen ${kw} kW ab, und alle ${load} kW, die die Station verbraucht, enden als Wärme.`,
    solveBattery: (kwh, need) => `${kwh} kWh, etwas mehr als die ${need} kWh für den Schatten.`,
    solveSum: (t, limit) => `Zusammen ${t} t. Das Budget erlaubt bis zu ${limit} t.`,
  },
  ja: {
    title: "宇宙ステーション",
    pict: ["高さは大きく描いています。高いほど空気が少なく、ステーションは減速しにくくなります。", "人の形1つが宇宙飛行士1人です。", "筒1つが居住モジュール1つです。寝たり食べたりします。", "筒1つが実験室1つです。", "1組は太陽電池の翼2枚で、電力を作ります。", "白いパネルは熱を宇宙へ逃がします。", "電池1個は20kWhを表します。地球の影の中のステーションを支えます。", "輪1つは宇宙船のドッキング口1つです。", "紙1枚は1か月を表します。"],
    challenges: "ミッション",
    ch: {
      first: ["最初の前哨基地", "3人が90日間滞在します。ドッキングポートは1つで足ります。"],
      iss: ["ISSのように", "7人が半年間、実験室1つ、ドッキングポート2つ、ロボットアーム付き。"],
      science: ["研究ステーション", "4人と実験室3つ、ロボットアーム付き。"],
      traffic: ["宇宙港", "6人と、出入りする船のためのドッキングポート4つ。"],
    },
    orbit: "軌道",
    alt: "地上からの高さ",
    crew: "人数",
    hab: "居住モジュール",
    lab: "実験室",
    pairs: "太陽電池パネル（組）",
    radiators: "ラジエーター",
    battery: "バッテリー",
    ports: "ドッキングポート",
    arm: "ロボットアーム",
    days: "滞在日数",
    reads: "どういう意味か",
    period: "1周にかかる時間",
    speed: "速さ",
    eclipse: "1周のうち地球の影にいる最長時間",
    power: "パネルの電力",
    needPower: "必要（ステーションと、影の間のためのバッテリー）",
    load: "ステーションの消費",
    batteryNeed: "影の間に必要なバッテリー",
    heat: "ラジエーターが逃がす熱",
    heatNeed: "（すべての電力は熱になる）",
    room: "居住空間",
    roomNeed: "必要（1人あたり25 m³）",
    dose: "放射線",
    doseNote: "上限",
    fuel: "高度を保つための燃料（1年）",
    fuelNote: "運べる最大",
    mass: "質量",
    limit: "予算で許される最大",
    check: "ミッションをテスト",
    skip: "結果をすぐ表示",
    filmLived: (n) => `映像でステーションは${n}周すべてを乗り切りました。`,
    filmDark: (o) => `映像では${o}周目にバッテリーが空になり、ステーションは暗くなりました。`,
    filmLow: (p) => `映像でのバッテリー最低残量: ${p} %。`,
    verdictOk: "ミッション達成：人々が宇宙で暮らし、働きます。",
    verdictNo: "まだです：印のついた行を見てください。",
    rows: {
      crew: "十分な人数",
      days: "十分な滞在日数",
      lab: "十分な実験室",
      ports: "十分なドッキングポート",
      arm: "ロボットアームを搭載",
      power: "パネルが十分な電力を作る",
      battery: "バッテリーが影の間ステーションを支える",
      heat: "ラジエーターがすべての熱を逃がす",
      room: "十分な居住空間",
      dose: "放射線が上限以下",
      fuel: "高度を保つ燃料を運べる",
      mass: "すべてが予算内",
    },
    saveTitle: "保存",
    saveName: "ステーションの名前",
    save: "保存",
    load: "読み込む",
    del: "削除",
    none: "まだ何も保存されていません。",
    saved: "ステーションと達成したミッションはこのブラウザに保存されます（アカウントがあればアカウントにも）。",
    why: "計算のしかた",
    whyText: [
      "国際宇宙ステーションは高度約408 kmを飛び、93分で地球を1周します。1日に16回です。1周のうち最大36分は地球の影の中なので、バッテリーで乗り切る必要があり、太陽電池パネルはステーションと充電の分の電力を作らなければなりません。",
      "電力はすべて最後に熱になり、宇宙では熱は放射でしか逃げません：それがラジエーターです。ISSには8枚の太陽電池パネルがあり、合わせて約90 kWを作ります。ラジエーターは太陽の熱を受けないよう白くなっています。",
      "軌道が高いほど薄い空気の抵抗が小さく、高度を保つ燃料も少なくて済みます。しかし放射線帯が近づき、乗員の被ばくが増えます。そのため多くのステーションは約350〜460 kmを飛びます。",
    ],
    left: "省いたもの：上昇と打ち上げ、貨物、空気と水の設備、劣化、宇宙ごみ、ステーションの向きの制御。パネル、ラジエーター、モジュール、燃料、予算はモデルの仮定です。",
    sources: "出典：NASA（ISSのデータ：軌道、電力、放射線、モジュール）、NASA SORCE（1,361 W/m²）。部品の数値はISSをもとにしたモデルの仮定です。",
    sub: "人。電力。軌道。",
    people: "乗員",
    modules: "モジュール",
    energyCard: "電力と熱",
    chShort: { first: "前哨", iss: "ISS", science: "研究", traffic: "宇宙港" },
    chGoal: { first: "3人、90日。", iss: "7人、半年、実験室とアーム。", science: "4人、実験室3つ。", traffic: "6人、ドッキングポート4つ。" },
    guideGoal: "乗員が暮らして働ける宇宙ステーションを作ろう：十分な広さ、電力、冷却、ドッキングポート。",
    steps: [
      ["乗員と軌道", "人数、滞在日数、高度を決めます。何人必要かはミッションに書いてあります。"],
      ["モジュールと電力", "居住モジュールと実験室が広さになります。パネルが電力を出し、ラジエーターが熱を逃がし、バッテリーが影の間ステーションを支えます。"],
      ["確認", "ミッションのリストを見ます：すべての行が緑になるはずです。そうしたら下のボタンを押します。"],
      ["うまくいった？", "それなら次のミッションを選びます。だめなら、赤いところを直してもう一度確認します。"],
    ],
    star2: "余裕あり：パネル10 %、ラジエーター15 %、バッテリー20 %が必要量より多い",
    star3: (t) => `軽量：${t} t 以下`,
    resultNums: (t, kw, d) => `質量 ${t} t · パネル ${kw} kW · 滞在 ${d} 日`,
    solveIntro: "ミッションを達成するステーションの一例です。軌道、モジュール、電力を見てから、ミッションをテストを押してください。",
    solveOrbit: (alt, dose, fuel) => `${alt} km。放射線は1日${dose} mSv（上限は0.85）、高度の維持には年に${fuel} kgの燃料が必要です。`,
    solveRoom: (hab, lab, m3, need) => `居住モジュール${hab}つと実験室${lab}つ、ノードを入れて${m3} m³の広さ。乗員には${need} m³が必要です。`,
    solvePower: (pairs, gen, need) => `パネル${pairs}組で${gen} kW。ステーションは、バッテリーの充電も含めて${need} kW必要です。`,
    solveHeat: (n, kw, load) => `ラジエーター${n}基が${kw} kWの熱を逃がします。ステーションが使う${load} kWはすべて熱になります。`,
    solveBattery: (kwh, need) => `${kwh} kWh。影の間に必要な${need} kWhより少し多めです。`,
    solveSum: (t, limit) => `合計 ${t} t。予算は最大${limit} tまでです。`,
  },
  bg: {
    title: "Космическа станция",
    pict: ["Височината е начертана увеличена. По-високо въздухът спира станцията по-малко.", "Всяка фигура е един астронавт.", "Всяка тръба е един жилищен модул: за сън и хранене.", "Всяка тръба е една лаборатория за опити.", "Един чифт са две слънчеви крила. Те дават тока.", "Всяка бяла плоскост отдава топлина в космоса.", "Една клетка тук означава 20 кВтч. Тя държи станцията в сянката на Земята.", "Всеки пръстен е място за скачване на кораб.", "Един лист тук означава един месец."],
    challenges: "Мисии",
    ch: {
      first: ["Първият пост", "Трима души остават 90 дни. Един докинг порт стига."],
      iss: ["Като МКС", "Седем души за половин година, с лаборатория, два докинг порта и роботизирана ръка."],
      science: ["Научна станция", "Четирима души и три лаборатории, с роботизираната ръка."],
      traffic: ["Космическо пристанище", "Шестима души и четири докинг порта за корабите, които идват и си отиват."],
    },
    orbit: "Орбитата",
    alt: "Височина над земята",
    crew: "Хора",
    hab: "Жилищни модули",
    lab: "Лаборатории",
    pairs: "Слънчеви крила (двойки)",
    radiators: "Радиатори",
    battery: "Батерия",
    ports: "Докинг портове",
    arm: "Роботизирана ръка",
    days: "Престой",
    reads: "Какво означава",
    period: "Един оборот трае",
    speed: "Скорост",
    eclipse: "Най-дълго време в сянката на Земята за оборот",
    power: "Крилата дават",
    needPower: "нужни (станцията и батерията за сянката)",
    load: "Станцията изисква",
    batteryNeed: "Батерия, нужна за сянката",
    heat: "Радиаторите отвеждат",
    heatNeed: "топлина (целият ток става топлина)",
    room: "Жилищно място",
    roomNeed: "нужно (25 m³ на човек)",
    dose: "Радиация",
    doseNote: "граница",
    fuel: "Гориво за поддържане на височината, една година",
    fuelNote: "най-много може да се достави",
    mass: "Маса",
    limit: "бюджетът позволява до",
    check: "Тествай мисията",
    skip: "Покажи резултата веднага",
    filmLived: (n) => `Станцията издържа всичките ${n} обиколки във филма.`,
    filmDark: (o) => `Във филма батерията се изтощи в обиколка ${o}: станцията потъна в тъмнина.`,
    filmLow: (p) => `Най-ниско ниво на батерията във филма: ${p} %.`,
    verdictOk: "Мисията е изпълнена: хората живеят и работят в космоса.",
    verdictNo: "Още не: виж отбелязаните редове.",
    rows: {
      crew: "Достатъчно хора",
      days: "Достатъчно дълъг престой",
      lab: "Достатъчно лаборатории",
      ports: "Достатъчно докинг портове",
      arm: "Роботизирана ръка на борда",
      power: "Крилата дават достатъчно ток",
      battery: "Батерията изкарва станцията през сянката",
      heat: "Радиаторите отвеждат цялата топлина",
      room: "Достатъчно жилищно място",
      dose: "Радиацията е под границата",
      fuel: "Горивото за поддържане на височината може да се достави",
      mass: "Всичко е в рамките на бюджета",
    },
    saveTitle: "Запази",
    saveName: "Име на станцията",
    save: "Запази",
    load: "Зареди",
    del: "Изтрий",
    none: "Още нищо не е запазено.",
    saved: "Станциите и изпълнените мисии се пазят в този браузър, а и в профила ти, ако имаш такъв.",
    why: "Как се изчислява",
    whyText: [
      "Международната космическа станция лети на около 408 км и обикаля Земята за 93 минути, 16 пъти на ден. При всеки оборот до 36 минути е в сянката на Земята, затова батериите трябва да я изкарат през нея, а слънчевите крила да дават достатъчно ток за станцията и за зареждането.",
      "Всеки ват ток свършва като топлина, а в космоса топлината може да излезе само като излъчване: през радиаторите. МКС има осем слънчеви крила, които заедно дават около 90 kW, а радиаторите ѝ са бели, за да не поемат топлината на Слънцето.",
      "Колкото по-висока е орбитата, толкова по-малко тънкият въздух бави станцията и толкова по-малко гориво трябва, за да държи височината си. Но радиационните пояси се приближават и екипажът получава повече радиация. Затова повечето станции летят между около 350 и 460 км.",
    ],
    left: "Пропуснато: пътят нагоре и изстрелванията, товарът, системите за въздух и вода, износването, космическите отпадъци и насочването на станцията. Крилата, радиаторите, модулите, горивото и бюджетът са допускания на модела.",
    sources: "Източници: НАСА (факти за МКС: орбита, ток, радиация, модули), NASA SORCE (1361 W/m²). Числата за частите са допускания на модела по МКС.",
    sub: "Хора. Ток. Орбита.",
    people: "Хората",
    modules: "Модули",
    energyCard: "Ток и топлина",
    chShort: { first: "Пост", iss: "МКС", science: "Наука", traffic: "Пристанище" },
    chGoal: { first: "3 души, 90 дни.", iss: "7 души, половин година, лаборатория и ръка.", science: "4 души, 3 лаборатории.", traffic: "6 души, 4 докинг порта." },
    guideGoal: "Построй станция, в която екипажът може да живее и работи: достатъчно място, ток, охлаждане и докинг портове.",
    steps: [
      ["Екипаж и орбита", "Задай колко души остават колко дни и на каква височина лети станцията. Мисията казва колко."],
      ["Модули и ток", "Жилищните модули и лабораториите дават място. Крилата дават ток, радиаторите отвеждат топлината, а батерията изкарва станцията през сянката."],
      ["Провери", "Погледни списъка на мисията: всеки ред трябва да е зелен. После натисни бутона отдолу."],
      ["Получи ли се?", "Тогава избери следващата мисия. Ако не, промени червеното и провери пак."],
    ],
    star2: "Със запас: крила с 10 %, радиатори с 15 % и батерия с 20 % над нуждата",
    star3: (t) => `Лека: най-много ${t} т`,
    resultNums: (t, kw, d) => `Маса ${t} т · крила ${kw} kW · престой ${d} дни`,
    solveIntro: "Това е една станция, която изпълнява мисията. Виж орбитата, модулите и тока ѝ, после натисни Тествай мисията.",
    solveOrbit: (alt, dose, fuel) => `${alt} км. Радиацията е ${dose} mSv на ден (границата е 0,85), а за поддържане на височината са нужни ${fuel} кг гориво годишно.`,
    solveRoom: (hab, lab, m3, need) => `Жилищни модули: ${hab}, лаборатории: ${lab}. Заедно с възела това са ${m3} m³ място, а екипажът изисква ${need} m³.`,
    solvePower: (pairs, gen, need) => `${pairs} двойки крила дават ${gen} kW. Станцията изисква ${need} kW, включително за зареждане на батерията.`,
    solveHeat: (n, kw, load) => `Радиатори: ${n}. Те отвеждат ${kw} kW, а всички ${load} kW, които станцията използва, свършват като топлина.`,
    solveBattery: (kwh, need) => `${kwh} kWh, малко повече от ${need} kWh за сянката.`,
    solveSum: (t, limit) => `Общо ${t} т. Бюджетът позволява до ${limit} т.`,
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
  first: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="26" r="20" fill="#0f1c33"/><rect x="14" y="19" width="20" height="11" rx="5" fill="#dfe6f5" stroke="#8795b3" stroke-width="1.5"/><circle cx="24" cy="24.5" r="3" fill="#4aa3ff"/><rect x="3" y="21" width="9" height="7" fill="#1c3a8a" stroke="#6cb2ff"/><rect x="36" y="21" width="9" height="7" fill="#1c3a8a" stroke="#6cb2ff"/></svg>`,
  iss: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M3 24h42" stroke="#8795b3" stroke-width="2.5"/><rect x="5" y="9" width="7" height="12" fill="#1c3a8a" stroke="#6cb2ff"/><rect x="5" y="27" width="7" height="12" fill="#1c3a8a" stroke="#6cb2ff"/><rect x="36" y="9" width="7" height="12" fill="#1c3a8a" stroke="#6cb2ff"/><rect x="36" y="27" width="7" height="12" fill="#1c3a8a" stroke="#6cb2ff"/><rect x="16" y="20" width="16" height="8" rx="4" fill="#dfe6f5" stroke="#8795b3"/><path d="M24 20l5-9 3 2" stroke="#ffb347" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  science: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="13" y="22" width="22" height="12" rx="3" fill="#dfe6f5" stroke="#8795b3" stroke-width="1.5"/><path d="M20 22v-6l-4-6h16l-4 6v6" fill="#6cb2ff" opacity=".7" stroke="#cfe6ff" stroke-width="1.4"/><circle cx="19" cy="28" r="2" fill="#4aa3ff"/><circle cx="29" cy="28" r="2" fill="#7cffb2"/><rect x="2" y="24" width="8" height="8" fill="#1c3a8a" stroke="#6cb2ff"/><rect x="38" y="24" width="8" height="8" fill="#1c3a8a" stroke="#6cb2ff"/></svg>`,
  traffic: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="16" y="16" width="16" height="16" rx="3" fill="#dfe6f5" stroke="#8795b3" stroke-width="1.5"/><g fill="#ffb347"><rect x="21" y="8" width="6" height="8"/><rect x="21" y="32" width="6" height="8"/><rect x="8" y="21" width="8" height="6"/><rect x="32" y="21" width="8" height="6"/></g><path d="M24 2v4M24 46v-4M2 24h4M46 24h-4" stroke="#7cffb2" stroke-width="2" stroke-linecap="round"/></svg>`,
};
const STATION_SVG = `<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true"><defs><radialGradient id="stg" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#4aa3ff" stop-opacity=".5"/><stop offset="1" stop-color="#4aa3ff" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="32" r="30" fill="url(#stg)"/><path d="M4 32h56" stroke="#8795b3" stroke-width="3"/><g fill="#1c3a8a" stroke="#6cb2ff" stroke-width="1"><rect x="6" y="14" width="10" height="14"/><rect x="6" y="36" width="10" height="14"/><rect x="48" y="14" width="10" height="14"/><rect x="48" y="36" width="10" height="14"/></g><rect x="22" y="26" width="20" height="12" rx="6" fill="#dfe6f5" stroke="#8795b3" stroke-width="1.5"/><circle cx="32" cy="32" r="3" fill="#4aa3ff"/></svg>`;

// store: { get() -> { last, projects, done, stars }, set(mutate) }
// hooks (the station over the Earth, station3d.js): change(design, analysis, challenge) after every change, check(ok, text) after the mission check
export function stationWidget(lang, store, hooks = {}) {
  const tx = textOf(lang);
  const kit = kitText(lang);
  const act = activeSave(store, clean, lang);
  const nf = (v, d = 0) => numText(lang, v, d);
  let design = clean(store.get().last ?? DEFAULT_DESIGN);
  let challenge = CHALLENGES.find((c) => !store.get().done?.[c.id]) ?? CHALLENGES[0];
  const root = el("div", "sun-play rocket-sim sat-sim");
  const foldable = folds("station-folds"); // the cards keep their state in this browser
  const hasPlayed = !!store.get().last && Object.keys(store.get().done ?? {}).length > 0;

  // ---- the cards: head, result, quick guide, missions, the people and the orbit, the modules, power and heat, the numbers, the check at the foot
  const head = headBar(STATION_SVG, tx.title, tx.sub);
  const result = resultCard();
  const peopleCard = card(tx.people, foldable, "people");
  const modCard = card(tx.modules, foldable, "modules");
  const energyCard = card(tx.energyCard, foldable, "energy");
  let checkBtn = null;
  const guide = guideCard({
    kit,
    parts: partsFigure("station", lang),
    goal: tx.guideGoal,
    steps: tx.steps,
    foldable,
    shutAtFirst: hasPlayed,
    onStep: (n) => {
      peopleCard.card.classList.toggle("hot", n === 1);
      modCard.card.classList.toggle("hot", n === 2);
      energyCard.card.classList.toggle("hot", n === 2);
      checkBtn?.classList.toggle("hot", n === 3);
    },
  });
  const verdictOut = el("strong", "rk-verdict");
  const selectChallenge = (id) => {
    solving.hide();
    challenge = CHALLENGES.find((c) => c.id === id);
    verdictOut.textContent = "";
    result.hide();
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
  });

  const altIn = slider(0, 1000, 1, toLog(design.altKm, 300, 600), tx.alt);
  altIn.dataset.sbLo = "300"; altIn.dataset.sbHi = "600"; // (a log slider: the box beside it takes the real value)
  const crewIn = slider(1, 12, 1, design.crew, tx.crew);
  const habIn = slider(0, 6, 1, design.hab, tx.hab);
  const labIn = slider(0, 4, 1, design.lab, tx.lab);
  const pairsIn = slider(1, 4, 1, design.pairs, tx.pairs);
  const radIn = slider(0, 8, 1, design.radiators, tx.radiators);
  const batIn = slider(0, 1000, 1, toLog(design.batteryKwh, 5, 400), tx.battery);
  batIn.dataset.sbLo = "5"; batIn.dataset.sbHi = "400"; // (a log slider: the box beside it takes the real value)
  const portIn = slider(1, 6, 1, design.ports, tx.ports);
  const daysIn = slider(0, 1000, 1, toLog(design.days, 30, 730), tx.days);
  daysIn.dataset.sbLo = "30"; daysIn.dataset.sbHi = "730"; // (a log slider: the box beside it takes the real value)
  const keys = ["alt", "crew", "hab", "lab", "pairs", "radiators", "battery", "ports", "days"];
  const outs = Object.fromEntries(keys.map((k) => [k, el("p", "rk-line")]));
  const armLabel = el("label", "sat-box");
  const armBox = el("input");
  armBox.type = "checkbox";
  armBox.checked = design.arm;
  armBox.addEventListener("change", () => {
    design.arm = armBox.checked;
    touched(2);
    changed();
  });
  armLabel.append(armBox, " ", tx.arm);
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
    design.altKm = Math.round(fromLog(+altIn.value, 300, 600) / 5) * 5;
    design.crew = +crewIn.value;
    design.hab = +habIn.value;
    design.lab = +labIn.value;
    design.pairs = +pairsIn.value;
    design.radiators = +radIn.value;
    design.batteryKwh = Math.round(fromLog(+batIn.value, 5, 400));
    design.ports = +portIn.value;
    design.days = Math.round(fromLog(+daysIn.value, 30, 730));
  };
  // the picture over the Earth is told of a change at most every 150 ms (it builds the parts anew each time)
  const notify = bundled(() => hooks.change?.(structuredClone(design), analyse(design), challenge));
  const inputs = { alt: altIn, crew: crewIn, hab: habIn, lab: labIn, pairs: pairsIn, radiators: radIn, battery: batIn, ports: portIn, days: daysIn };
  const ends = { alt: ["300 km", "600 km"], crew: ["1", "12"], hab: ["0", "6"], lab: ["0", "4"], pairs: ["1", "4"], radiators: ["0", "8"], battery: ["5 kWh", "400 kWh"], ports: ["1", "6"], days: ["30 d", "730 d"] };
  const order = ["alt", "crew", "hab", "lab", "pairs", "radiators", "battery", "ports", "days"];
  const boxes = Object.fromEntries(order.map((k, i) => [k, pictSlider(outs[k], inputs[k], ends[k][0], ends[k][1], tx.pict[i])]));
  const drawPicts = () => {
    boxes.alt.show(stationPicture(design.altKm));
    boxes.crew.show(PICT.person, design.crew);
    boxes.hab.show(PICT.module, design.hab);
    boxes.lab.show(PICT.lab, design.lab);
    boxes.pairs.show(PICT.wings, design.pairs);
    boxes.radiators.show(PICT.radiator, design.radiators);
    boxes.battery.show(PICT.battery, Math.max(1, design.batteryKwh / 20));
    boxes.ports.show(PICT.port, design.ports);
    boxes.days.show(PICT.month, Math.ceil(design.days / 30.4));
  };
  const readout = () => {
    if (act.follow(design)) drawList();
    drawPicts();
    const r = analyse(design);
    outs.alt.textContent = `${tx.alt}: ${nf(design.altKm)} km`;
    outs.crew.textContent = `${tx.crew}: ${design.crew}`;
    outs.hab.textContent = `${tx.hab}: ${design.hab}`;
    outs.lab.textContent = `${tx.lab}: ${design.lab}`;
    outs.pairs.textContent = `${tx.pairs}: ${design.pairs} (${design.pairs * 2})`;
    outs.radiators.textContent = `${tx.radiators}: ${design.radiators}`;
    outs.battery.textContent = `${tx.battery}: ${nf(design.batteryKwh)} kWh`;
    outs.ports.textContent = `${tx.ports}: ${design.ports}`;
    outs.days.textContent = `${tx.days}: ${nf(design.days)} d`;
    const hrs = r.period / 60;
    readsOut.replaceChildren(
      el("p", "", `${tx.period}: ${nf(hrs, 1)} min · ${tx.speed}: ${nf(r.speed / 1000, 2)} km/s`),
      el("p", "", `${tx.eclipse}: ${nf(r.eclipseS / 60)} min (${nf(r.share * 100)} %)`),
      el("p", r.powerOk ? "" : "rocket-warn", `${tx.power} ${nf(r.genKw, 1)} kW · ${nf(r.neededKw, 1)} kW ${tx.needPower} (${tx.load} ${nf(r.loadKw, 1)} kW)`),
      el("p", r.batteryOk ? "" : "rocket-warn", `${tx.battery}: ${nf(design.batteryKwh)} kWh · ${nf(r.batteryNeedKwh, 1)} kWh ${tx.batteryNeed.toLowerCase()}`),
      el("p", r.heatOk ? "" : "rocket-warn", `${tx.heat} ${nf(r.heatRejectKw)} kW · ${nf(r.loadKw, 1)} kW ${tx.heatNeed}`),
      el("p", r.roomOk ? "" : "rocket-warn", `${tx.room}: ${nf(r.roomM3)} m³ · ${nf(r.roomNeedM3)} m³ ${tx.roomNeed}`),
      el("p", r.doseOk ? "" : "rocket-warn", `${tx.dose}: ${nf(r.dosePerDay, 2)} mSv/d · ${tx.doseNote} 0,85 mSv/d`),
      el("p", r.fuelOk ? "" : "rocket-warn", `${tx.fuel}: ${nf(r.fuelKg)} kg · ${tx.fuelNote} ${nf(8000)} kg`),
      el("p", r.massOk ? "" : "rocket-warn", `${tx.mass}: ${nf(r.massKg / 1000)} t · ${tx.limit} ${nf(r.limitKg / 1000)} t`)
    );
    // what the mission asks for, ticked off as the station changes
    const marks = checks(design, challenge).map((c) => [c.ok, tx.rows[c.id]]);
    missions.tick(checks(design, challenge).map((c) => [c.ok, tx.rows[c.id], () => goTo(c.id), goalText(c, nf)]));
    ready.say(marks, tx.check);
    next.say(checks(design, challenge).map((c) => [c.ok, tx.rows[c.id], () => goTo(c.id), goalText(c, nf)]), () => leadTo(checkBtn, hooks.showTest));
    notify();
  };
  const touched = (n) => {
    guide.to(n);
    result.hide();
  };
  const changed = () => {
    shape();
    readout();
  };
  for (const i of [altIn, crewIn, daysIn]) i.addEventListener("input", () => (touched(2), changed()));
  for (const i of [habIn, labIn, pairsIn, radIn, batIn, portIn]) i.addEventListener("input", () => (touched(3), changed()));

  // the solution of the open mission, explained part by part; the visitor's own design can be taken back
  const syncControls = () => {
    altIn.value = String(toLog(design.altKm, 300, 600));
    crewIn.value = String(design.crew);
    habIn.value = String(design.hab);
    labIn.value = String(design.lab);
    pairsIn.value = String(design.pairs);
    radIn.value = String(design.radiators);
    batIn.value = String(toLog(design.batteryKwh, 5, 400));
    portIn.value = String(design.ports);
    daysIn.value = String(toLog(design.days, 30, 730));
    armBox.checked = design.arm;
  };
  const apply = (d) => {
    design = clean(d);
    syncControls();
    readout();
  };
  const solving = solver({
    kit,
    onChange: () => (result.hide(), (verdictOut.textContent = "")),
    solve: () => {
      const found = solveDesign(challenge);
      if (!found) return null;
      const mine = structuredClone(design);
      const a = analyse(found);
      return {
        intro: tx.solveIntro,
        lines: [
          [tx.orbit, tx.solveOrbit(nf(found.altKm), nf(a.dosePerDay, 2), nf(a.fuelKg))],
          [tx.modules, tx.solveRoom(found.hab, found.lab, nf(a.roomM3), nf(a.roomNeedM3))],
          [tx.pairs, tx.solvePower(found.pairs, nf(a.genKw, 1), nf(a.neededKw, 1))],
          [tx.radiators, tx.solveHeat(found.radiators, nf(a.heatRejectKw), nf(a.loadKw, 1))],
          [tx.battery, tx.solveBattery(nf(found.batteryKwh), nf(a.batteryNeedKwh, 1))],
        ],
        sum: tx.solveSum(nf(a.massKg / 1000), nf(a.limitKg / 1000)),
        apply: () => {
          apply(found);
          guide.set(3);
        },
        undo: () => apply(mine),
      };
    },
  });

  const saveNow = () => {
    if (!act.id) {
      const id = `r${Date.now().toString(36)}`;
      store.set((s) => {
        s.projects = [{ id, name: `${tx.title} ${(s.projects?.length ?? 0) + 1} · ${tx.chShort[challenge.id]}`, mission: challenge.id, t: Date.now(), design: structuredClone(design) }, ...(s.projects ?? [])].slice(0, MAX_PROJECTS);
      });
      act.pick(id);
    }
    drawList();
  };
  peopleCard.head.insertBefore(tools(solving.button, quickSaveButton(kit, saveNow)), peopleCard.head.querySelector(".rk-chev"));
  peopleCard.card.append(solving.note, boxes.crew, boxes.days, boxes.alt);
  modCard.card.append(boxes.hab, boxes.lab, boxes.ports, armLabel);
  energyCard.card.append(boxes.pairs, boxes.radiators, boxes.battery);
  const reads = card(tx.reads, foldable, "reads");
  reads.card.append(ready, readsOut);

  // from a missing line to where it is set: open the building chapter and its card, and light the place up
  const places = {
    crew: () => boxes.crew,
    days: () => boxes.days,
    lab: () => boxes.lab,
    ports: () => boxes.ports,
    arm: () => armLabel,
    power: () => boxes.pairs,
    battery: () => boxes.battery,
    heat: () => boxes.radiators,
    room: () => boxes.hab,
    dose: () => boxes.alt,
    fuel: () => boxes.alt,
    mass: () => readsOut.lastElementChild,
  };
  const goTo = (id) => leadTo(places[id](), hooks.showBuild);
  // the margin star is missed by the first of the three that is too tight: wings, radiators, battery
  const tight = (a) => (a.genKw < a.neededKw * MARGIN.power ? "power" : a.heatRejectKw < a.loadKw * MARGIN.heat ? "heat" : "battery");

  // the report under the button: stars for the test, and what each star asks for, or what is missing
  const showResult = (ok, film) => {
    const rt = rating(design, challenge);
    const a = analyse(design);
    const told = film ? (film.dark ? [tx.filmDark(film.orbits)] : [tx.filmLived(film.orbits), tx.filmLow(film.minPct)]) : [];
    result.show({
      kit,
      stars: ok ? rt.stars : 0,
      numbers: told.length ? `${tx.resultNums(nf(a.massKg / 1000), nf(a.genKw, 1), nf(design.days))}. ${told.join(" ")}` : tx.resultNums(nf(a.massKg / 1000), nf(a.genKw, 1), nf(design.days)),
      rows: ok
        ? [
            [rt.stars > 0, kit.star1],
            [rt.reserve, tx.star2, () => goTo(tight(a))],
            [rt.light, tx.star3(nf(Math.round(rt.limitKg / 1000))), () => goTo("mass")],
          ]
        : checks(design, challenge).map((c) => [c.ok, tx.rows[c.id], () => goTo(c.id), goalText(c, nf)]),
    });
    if (ok) saveStars(store, challenge.id, rt.stars);
    result.card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  let running = false;
  checkBtn = button("uni-primary rk-go", tx.check, () => {
    if (running) return void hooks.skip?.();
    if (!hooks.run) return judge();
    running = true;
    checkBtn.textContent = tx.skip;
    verdictOut.textContent = "";
    result.hide();
    hooks.run((finished, film) => {
      running = false;
      checkBtn.textContent = tx.check;
      if (finished) judge(film); // not when the design was changed in the middle of the film
    });
  });
  function judge(film) {
    const ok = meets(design, challenge);
    verdictOut.textContent = ok ? tx.verdictOk : tx.verdictNo;
    guide.set(4);
    store.set((s) => (s.last = structuredClone(design)));
    if (ok)
      store.set((s) => {
        s.done ??= {};
        s.done[challenge.id] ??= Date.now();
      });
    showResult(ok, film);
    hooks.check?.(ok, verdictOut.textContent);
    missions.draw(challenge.id);
  }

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
              el("span", "", `${p.name} · ${clean(p.design).crew} · ${nf(clean(p.design).altKm)} km`),
              button("uni-link", tx.load, () => {
                result.hide();
                act.pick(p.id);
                apply(p.design);
                drawList();
              }),
              button("uni-link", tx.del, () => {
                store.set((s) => (s.projects = (s.projects ?? []).filter((x) => x.id !== p.id)));
                drawList();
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
      const id = `r${Date.now().toString(36)}`;
      act.pick(id);
      store.set((s) => {
        s.projects = [{ id, name: label, mission: challenge.id, t: Date.now(), design: structuredClone(design) }, ...(s.projects ?? [])].slice(0, MAX_PROJECTS);
      });
      name.value = "";
      drawList();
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
  drawAll();
  drawList();
  const launch = el("div", "rk-launch");
  launch.append(verdictOut, checkBtn);
  const build = buildArea(kit, savePart, peopleCard.card, modCard.card, energyCard.card, reads.card);
  root.append(head, next, guide.card, more, missions.card, ...build, launch, result.card);
  return { root, parts: [[guide.card, more], [missions.card], build, [launch, result.card]] }; // by chapter: understand, mission, build, test
}
