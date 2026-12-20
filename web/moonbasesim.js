// Simulation "Moon Base": the controls of the base (site, crew, habitat modules, dust cover, solar panels, battery, reactor, ice mine, length of the
// stay), what they mean, the check against a mission, and saving. There is no picture of its own: the base is built in 3D on the Moon
// (moonbase3d.js), which calls this widget and hears of every change through hooks. The numbers and their sources are in moonbase-model.js.
import { el, button } from "./alphaplay.js";
import { numText, toLog, fromLog, bundled } from "./sim3d.js";
import { siteOf } from "./basewatch-model.js";
import { isFromControl, builtFor, dropLost, nextMission, goalText, nextBar, activeSave, kitText, withEnglish, folds, headBar, card, guideCard, missionCard, resultCard, saveStars, solver, tools, quickSaveButton, fold, buildArea, nameSaved, pictSlider, readyLine, leadTo, otherSaves, takeMission } from "./workshop-kit.js";
import { partsFigure } from "./guide-parts.js";
import { isOpen, starTotal, unlockOf, unlockText } from "./unlocks.js";
import { launches, PROGRAMMES, rocketChoices, pickRocket } from "./moonplan-model.js";
import { PICT, shieldPicture } from "./picts.js";
import { DEFAULT_DESIGN, SITES, missionsOf, clean, analyse, checks, meets, doseMsv, solveDesign, rating, MARGIN } from "./moonbase-model.js";
export * from "./moonbase-model.js";

const TEXT = {
  en: {
    title: "Moon Base",
    pict: ["Each figure is one person.", "Each tube is one living module of 9 m.", "The thicker the layer of dust, the less radiation gets through.", "One panel here stands for 50 m² of solar cells.", "One cell here stands for 250 kWh. It carries the base through the dark.", "One moon here stands for one lunar day and night of 29.5 days."],
    challenges: "Missions",
    ch: {
      camp: ["First camp", "Two people stay 14 days at the south pole."],
      base: ["Half a year", "Four people stay 180 days at the south pole. Use the ice there."],
      night: ["The long night", "Four people stay 60 days on the equator, where the night lasts 14 days."],
      safe: ["A year, safely", "Six people stay a year at the south pole, with a dose under 100 mSv."],
    },
    site: "Where",
    pole: "South pole, crater rim",
    equator: "Equator",
    crew: "People",
    modules: "Habitat modules",
    cover: "Moon dust over the habitat",
    area: "Solar panels",
    battery: "Battery",
    reactor: "Small nuclear reactor (10 kW)",
    inflatable: "Inflatable modules (like BEAM, 12 % lighter)",
    mine: "Ice mine",
    days: "Stay",
    reads: "What it means",
    load: "The base needs, all the time",
    solar: "The panels give in sunlight",
    night: "Dark spell to cross",
    nightNeed: "Battery needed for it",
    room: "Living room",
    roomNeed: "needed (25 m³ per person)",
    water: "Water and air",
    waterMine: "The ice mine delivers",
    waterNeed: "needed per day (drinking, washing, oxygen)",
    dose: "Radiation for the whole stay",
    doseNote: "without cover it would be",
    mass: "Mass to land",
    limit: "A big lander puts up to",
    check: "Test the mission",
    skip: "Show the result now",
    filmLived: (d) => `The base lived through all ${d} days of the stay.`,
    filmDark: (d) => `In the film the battery was empty on day ${d}: the base went dark.`,
    filmLow: (p) => `Lowest battery level in the film: ${p} %.`,
    verdictOk: "Mission accomplished: the people live and work on the Moon.",
    verdictNo: "Not yet: see the lines that are marked.",
    rows: {
      site: "The right place",
      crew: "Enough people",
      days: "Long enough stay",
      power: "Power in sunlight is enough",
      night: "The battery carries the base through the dark",
      room: "Enough living room",
      dose: "Radiation under the limit of the mission",
      mass: "All of it fits on the lander",
    },
    saveTitle: "Save",
    saveName: "Name of the base",
    save: "Save",
    load: "Load",
    del: "Delete",
    none: "Nothing saved yet.",
    saved: "Bases and finished missions are kept in this browser, and with your account if you have one.",
    why: "How it is worked out",
    whyText: [
      "The Moon turns once in 29.5 days against the Sun. On the equator that makes about 14.8 days of light and then 14.8 days (354 hours) of night at about −170 °C. At the rim of some craters near the south pole the Sun stays low on the horizon and shines for most of the year, and in the craters that never see the Sun there is water ice.",
      "There is no air and no magnetic field to hold off cosmic radiation. On the surface a person takes about 1.37 mSv a day (Chang'e-4), twice as much as on the space station. A layer of moon dust over the habitat takes much of it away: here every 1.5 m of dust cuts it by a factor of 2.7.",
      "A person needs about 0.84 kg of oxygen a day and several kilograms of water. Water can be split into oxygen and hydrogen: 9 kg of water give 8 kg of oxygen. That is why the ice at the pole is worth so much: every kilogram that does not have to come from the Earth saves a rocket's load.",
    ],
    left: "Left out: the dust that sticks to everything, the heat of the day and the cold of the night in the machines, meteorites, moonquakes, the repairs, the life support's own losses and the way there. The numbers of panels, battery, reactor, mine, modules and lander are model assumptions.",
    sources: "Sources: NASA (Moon fact sheet; SORCE, 1,361 W/m²; LCROSS and LRO for the ice and the light at the pole; Baseline Values and Assumptions Document for oxygen and water; Kilopower and Fission Surface Power), Chang'e-4 (Zhang et al. 2020, radiation on the surface). Mass and power of the parts are model assumptions.",
    sub: "Site. Power. Shelter.",
    cardPlace: "Place and people",
    cardBase: "The base",
    cardPower: "Power and water",
    chShort: { camp: "Camp", base: "Base", night: "Night", safe: "Safe" },
    chGoal: { camp: "2 people, 14 days, south pole.", base: "4 people, 180 days, south pole.", night: "4 people, 60 days, equator, with 14 days of night.", safe: "6 people, one year, under 100 mSv." },
    guideGoal: "Build a base where the crew can live on the Moon: power in the light and in the dark, room, shelter from radiation, and a lander that can bring it.",
    steps: [
      ["Place and people", "Choose where the base stands, how many people stay and for how many days. The mission says what it asks for."],
      ["Shelter and power", "Modules give room, a layer of dust keeps the radiation out. Panels give power in the light; a battery or a reactor carries the base through the dark."],
      ["Check", "Look at the list of the mission: every line must be green. Then press the button below."],
      ["Did it work?", "Then choose the next mission. If not, change what is red and check again."],
    ],
    star2: "With a margin: panels 10 % and battery 20 % above the need, and a dose of at most four fifths of the limit",
    star3: (t) => `Built light: at most ${t} kg to land`,
    resultNums: (kg, dose, d) => `Mass ${kg} kg · dose ${dose} mSv · stay ${d} days`,
    solveIntro: "This is one base that does the mission. Look at its modules, its dust cover and its power, then press Test the mission.",
    solveRoom: (n, m3, need) => `Number: ${n}. Together ${m3} m³ of room, and the crew needs ${need} m³.`,
    solveCover: (m, dose, limit) => `Layer: ${m} m. The dose for the whole stay is ${dose} mSv, and the limit of the mission is ${limit} mSv.`,
    solvePower: (a, kw, need, reactor) => `${a} m² of panels give ${kw} kW in sunlight, and the base needs ${need} kW.${reactor ? " The reactor adds 10 kW day and night." : ""}`,
    solveBattery: (kwh, h, need) => `${kwh} kWh for a dark spell of ${h} hours (${need} kWh are needed).`,
    solveMine: (on) => (on ? "Switched on: it makes the water for drinking and for oxygen, so that less has to come from the Earth." : "Left out: all the water for the stay comes from the Earth."),
    solveSum: (kg, limit) => `Together ${kg} kg. A big lander puts up to ${limit} kg on the Moon.`,
  },
  de: {
    title: "Mondbasis",
    pict: ["Jede Figur ist ein Mensch.", "Jede Röhre ist ein Wohnmodul von 9 m.", "Je dicker die Staubschicht, desto weniger Strahlung kommt durch.", "Ein Feld hier steht für 50 m² Solarzellen.", "Eine Zelle hier steht für 250 kWh. Sie trägt die Basis durch die Dunkelheit.", "Ein Mond hier steht für einen Mondtag mit Nacht, 29,5 Tage."],
    challenges: "Missionen",
    ch: {
      camp: ["Das erste Lager", "Zwei Menschen bleiben 14 Tage am Südpol."],
      base: ["Ein halbes Jahr", "Vier Menschen bleiben 180 Tage am Südpol. Nutze das Eis dort."],
      night: ["Die lange Nacht", "Vier Menschen bleiben 60 Tage am Äquator, wo die Nacht 14 Tage dauert."],
      safe: ["Ein Jahr, sicher", "Sechs Menschen bleiben ein Jahr am Südpol, mit einer Dosis unter 100 mSv."],
    },
    site: "Wo",
    pole: "Südpol, Kraterrand",
    equator: "Äquator",
    crew: "Menschen",
    modules: "Wohnmodule",
    cover: "Mondstaub über dem Wohnbereich",
    area: "Solarzellen",
    battery: "Batterie",
    reactor: "Kleiner Kernreaktor (10 kW)",
    inflatable: "Aufblasbare Module (wie BEAM, 12 % leichter)",
    mine: "Eismine",
    days: "Aufenthalt",
    reads: "Was das bedeutet",
    load: "Die Basis braucht ständig",
    solar: "Die Solarzellen geben im Sonnenlicht",
    night: "Dunkle Zeit, die zu überbrücken ist",
    nightNeed: "Batterie dafür nötig",
    room: "Wohnraum",
    roomNeed: "nötig (25 m³ pro Person)",
    water: "Wasser und Luft",
    waterMine: "Die Eismine liefert",
    waterNeed: "nötig pro Tag (Trinken, Waschen, Sauerstoff)",
    dose: "Strahlung für den ganzen Aufenthalt",
    doseNote: "ohne Abdeckung wären es",
    mass: "Masse, die landen muss",
    limit: "Ein großer Lander setzt bis zu",
    check: "Mission testen",
    skip: "Ergebnis sofort zeigen",
    filmLived: (d) => `Die Basis hat alle ${d} Tage des Aufenthalts überstanden.`,
    filmDark: (d) => `Im Film war die Batterie an Tag ${d} leer: Die Basis wurde dunkel.`,
    filmLow: (p) => `Niedrigster Batteriestand im Film: ${p} %.`,
    verdictOk: "Mission geschafft: Die Menschen leben und arbeiten auf dem Mond.",
    verdictNo: "Noch nicht: Sieh dir die markierten Zeilen an.",
    rows: {
      site: "Der richtige Ort",
      crew: "Genug Menschen",
      days: "Aufenthalt lang genug",
      power: "Strom im Sonnenlicht reicht",
      night: "Die Batterie trägt die Basis durch die Dunkelheit",
      room: "Genug Wohnraum",
      dose: "Strahlung unter dem Limit der Mission",
      mass: "Alles passt auf den Lander",
    },
    saveTitle: "Speichern",
    saveName: "Name der Basis",
    save: "Speichern",
    load: "Laden",
    del: "Löschen",
    none: "Noch nichts gespeichert.",
    saved: "Basen und geschaffte Missionen bleiben in diesem Browser gespeichert, und mit deinem Konto, wenn du eines hast.",
    why: "So wird gerechnet",
    whyText: [
      "Der Mond dreht sich in 29,5 Tagen einmal gegen die Sonne. Am Äquator sind das etwa 14,8 Tage Licht und dann 14,8 Tage (354 Stunden) Nacht bei etwa −170 °C. Am Rand mancher Krater nahe dem Südpol steht die Sonne tief am Horizont und scheint die meiste Zeit des Jahres, und in den Kratern, die nie Sonne sehen, liegt Wassereis.",
      "Es gibt keine Luft und kein Magnetfeld, die die kosmische Strahlung abhalten. An der Oberfläche bekommt ein Mensch etwa 1,37 mSv am Tag (Chang'e-4), doppelt so viel wie auf der Raumstation. Eine Schicht Mondstaub über dem Wohnbereich nimmt viel davon weg: Hier senkt jeder Meter und ein halber Staub sie auf etwa ein Drittel.",
      "Ein Mensch braucht am Tag etwa 0,84 kg Sauerstoff und mehrere Kilogramm Wasser. Wasser lässt sich in Sauerstoff und Wasserstoff spalten: 9 kg Wasser geben 8 kg Sauerstoff. Darum ist das Eis am Pol so wertvoll: Jedes Kilogramm, das nicht von der Erde kommen muss, spart Raketenladung.",
    ],
    left: "Nicht enthalten: der Staub, der an allem klebt, die Hitze des Tages und die Kälte der Nacht in den Maschinen, Meteoriten, Mondbeben, die Reparaturen, die Verluste der Lebenserhaltung und der Weg dorthin. Die Zahlen für Solarzellen, Batterie, Reaktor, Mine, Module und Lander sind Modellannahmen.",
    sources: "Quellen: NASA (Mond-Datenblatt; SORCE, 1.361 W/m²; LCROSS und LRO für Eis und Licht am Pol; Baseline Values and Assumptions Document für Sauerstoff und Wasser; Kilopower und Fission Surface Power), Chang'e-4 (Zhang u. a. 2020, Strahlung an der Oberfläche). Masse und Leistung der Teile sind Modellannahmen.",
    sub: "Ort. Strom. Schutz.",
    cardPlace: "Ort und Menschen",
    cardBase: "Die Basis",
    cardPower: "Strom und Wasser",
    chShort: { camp: "Lager", base: "Basis", night: "Nacht", safe: "Sicher" },
    chGoal: { camp: "2 Menschen, 14 Tage, Südpol.", base: "4 Menschen, 180 Tage, Südpol.", night: "4 Menschen, 60 Tage, Äquator, mit 14 Tagen Nacht.", safe: "6 Menschen, ein Jahr, unter 100 mSv." },
    guideGoal: "Baue eine Basis, in der die Besatzung auf dem Mond leben kann: Strom im Licht und im Dunkeln, Platz, Schutz vor Strahlung und ein Lander, der alles bringen kann.",
    steps: [
      ["Ort und Menschen", "Wähle, wo die Basis steht, wie viele Menschen bleiben und wie viele Tage. Die Mission sagt dir, was sie verlangt."],
      ["Schutz und Strom", "Module geben Platz, eine Schicht Staub hält die Strahlung ab. Solarzellen geben Strom im Licht; eine Batterie oder ein Reaktor trägt die Basis durch die Dunkelheit."],
      ["Prüfen", "Sieh dir die Liste der Mission an: Jede Zeile muss grün sein. Dann drücke den Knopf unten."],
      ["Hat es geklappt?", "Dann wähle die nächste Mission. Wenn nicht, ändere, was rot ist, und prüfe noch einmal."],
    ],
    star2: "Mit Reserve: Solarzellen 10 % und Batterie 20 % über dem Bedarf, und eine Dosis von höchstens vier Fünfteln der Grenze",
    star3: (t) => `Leicht gebaut: höchstens ${t} kg zu landen`,
    resultNums: (kg, dose, d) => `Masse ${kg} kg · Dosis ${dose} mSv · Aufenthalt ${d} Tage`,
    solveIntro: "Das ist eine Basis, die die Mission schafft. Sieh dir ihre Module, ihre Staubschicht und ihren Strom an, und drücke dann Mission testen.",
    solveRoom: (n, m3, need) => `Anzahl: ${n}. Zusammen ${m3} m³ Platz, und die Besatzung braucht ${need} m³.`,
    solveCover: (m, dose, limit) => `Schicht: ${m} m. Die Dosis für den ganzen Aufenthalt beträgt ${dose} mSv, und die Grenze der Mission ist ${limit} mSv.`,
    solvePower: (a, kw, need, reactor) => `${a} m² Solarzellen geben ${kw} kW im Sonnenlicht, und die Basis braucht ${need} kW.${reactor ? " Der Reaktor liefert Tag und Nacht 10 kW dazu." : ""}`,
    solveBattery: (kwh, h, need) => `${kwh} kWh für eine dunkle Zeit von ${h} Stunden (nötig sind ${need} kWh).`,
    solveMine: (on) => (on ? "Eingeschaltet: Sie macht das Wasser zum Trinken und für den Sauerstoff, sodass weniger von der Erde kommen muss." : "Weggelassen: Das ganze Wasser für den Aufenthalt kommt von der Erde."),
    solveSum: (kg, limit) => `Zusammen ${kg} kg. Ein großer Lander setzt bis zu ${limit} kg auf den Mond.`,
  },
  ja: {
    title: "月面基地",
    pict: ["人の形1つが1人です。", "筒1つが長さ9mの居住モジュール1つです。", "砂の層が厚いほど、通り抜ける放射線は減ります。", "パネル1枚は太陽電池50m²を表します。", "電池1個は250kWhを表します。暗い間の基地を支えます。", "月1つは、昼と夜を合わせた月の1日（29.5日）を表します。"],
    challenges: "ミッション",
    ch: {
      camp: ["最初のキャンプ", "2人が南極に14日間滞在します。"],
      base: ["半年", "4人が南極に180日間滞在します。そこの氷を使いましょう。"],
      night: ["長い夜", "4人が赤道に60日間滞在します。夜は14日間続きます。"],
      safe: ["1年間、安全に", "6人が南極に1年間滞在し、線量は100 mSv未満。"],
    },
    site: "場所",
    pole: "南極、クレーターの縁",
    equator: "赤道",
    crew: "人数",
    modules: "居住モジュール",
    cover: "居住区をおおう月の砂",
    area: "太陽電池",
    battery: "バッテリー",
    reactor: "小型原子炉（10 kW）",
    inflatable: "膨張式モジュール（BEAMのように12 %軽い）",
    mine: "氷の採掘場",
    days: "滞在日数",
    reads: "どういう意味か",
    load: "基地がいつも必要とする電力",
    solar: "日光でのパネルの電力",
    night: "乗り切る暗い期間",
    nightNeed: "そのために必要なバッテリー",
    room: "居住空間",
    roomNeed: "必要（1人あたり25 m³）",
    water: "水と空気",
    waterMine: "氷の採掘場が出す量",
    waterNeed: "1日に必要（飲み水、洗い物、酸素）",
    dose: "滞在全体の放射線",
    doseNote: "覆いなしでは",
    mass: "着陸させる質量",
    limit: "大型着陸機が降ろせるのは最大",
    check: "ミッションをテスト",
    skip: "結果をすぐ表示",
    filmLived: (d) => `基地は滞在の${d}日間をすべて乗り切りました。`,
    filmDark: (d) => `映像では${d}日目にバッテリーが空になり、基地は暗くなりました。`,
    filmLow: (p) => `映像でのバッテリー最低残量: ${p} %。`,
    verdictOk: "ミッション達成：人々が月で暮らし、働きます。",
    verdictNo: "まだです：印のついた行を見てください。",
    rows: {
      site: "正しい場所",
      crew: "十分な人数",
      days: "十分な滞在日数",
      power: "日光での電力が足りる",
      night: "バッテリーが暗い間を乗り切る",
      room: "十分な居住空間",
      dose: "放射線がミッションの上限以下",
      mass: "すべて着陸機に載る",
    },
    saveTitle: "保存",
    saveName: "基地の名前",
    save: "保存",
    load: "読み込む",
    del: "削除",
    none: "まだ何も保存されていません。",
    saved: "基地と達成したミッションはこのブラウザに保存されます（アカウントがあればアカウントにも）。",
    why: "計算のしかた",
    whyText: [
      "月は29.5日で太陽に対して1回転します。赤道では約14.8日の昼のあとに14.8日（354時間）の夜が来て、気温は約−170 °Cになります。南極近くのクレーターの縁では、太陽が低いまま一年のほとんどを照らし、太陽の当たらないクレーターには水の氷があります。",
      "宇宙線を防ぐ空気も磁場もありません。表面では1日に約1.37 mSv（嫦娥4号）、宇宙ステーションの2倍です。居住区の上に月の砂をかぶせると大部分を防げます：ここでは砂1.5 mごとに放射線が約2.7分の1になります。",
      "人は1日に約0.84 kgの酸素と数kgの水が必要です。水は酸素と水素に分けられます：水9 kgで酸素8 kg。だから極の氷には大きな価値があります。地球から運ばずに済む1 kgごとに、ロケットの積み荷が減ります。",
    ],
    left: "省いたもの：何にでもくっつく砂、機械にとっての昼の暑さと夜の寒さ、隕石、月震、修理、生命維持装置自身の損失、月への道のり。パネル、バッテリー、原子炉、採掘場、モジュール、着陸機の数値はモデルの仮定です。",
    sources: "出典：NASA（月のデータシート、SORCE 1,361 W/m²、極の氷と光についてLCROSSとLRO、酸素と水についてBaseline Values and Assumptions Document、KilopowerとFission Surface Power）、嫦娥4号（Zhang他 2020、表面の放射線）。部品の質量と電力はモデルの仮定です。",
    sub: "場所。電力。防護。",
    cardPlace: "場所と人",
    cardBase: "基地",
    cardPower: "電力と水",
    chShort: { camp: "キャンプ", base: "基地", night: "夜", safe: "安全" },
    chGoal: { camp: "2人、14日、南極。", base: "4人、180日、南極。", night: "4人、60日、赤道、14日間の夜あり。", safe: "6人、1年、100 mSv未満。" },
    guideGoal: "乗員が月で暮らせる基地を作ろう：明るい間も暗い間も電力があり、広さがあり、放射線から守られ、着陸機で運べること。",
    steps: [
      ["場所と人", "基地の場所、滞在する人数、日数を決めます。必要なことはミッションに書いてあります。"],
      ["防護と電力", "モジュールが広さになり、月の砂の層が放射線を防ぎます。パネルは明るい間の電力、バッテリーか原子炉が暗い間を支えます。"],
      ["確認", "ミッションのリストを見ます：すべての行が緑になるはずです。そうしたら下のボタンを押します。"],
      ["うまくいった？", "それなら次のミッションを選びます。だめなら、赤いところを直してもう一度確認します。"],
    ],
    star2: "余裕あり：パネル10 %、バッテリー20 %が必要量より多く、線量が上限の5分の4以下",
    star3: (t) => `軽量：着陸質量 ${t} kg 以下`,
    resultNums: (kg, dose, d) => `質量 ${kg} kg · 線量 ${dose} mSv · 滞在 ${d} 日`,
    solveIntro: "ミッションを達成する基地の一例です。モジュール、砂の層、電力を見てから、ミッションをテストを押してください。",
    solveRoom: (n, m3, need) => `数：${n}つ。合計${m3} m³の広さで、乗員には${need} m³が必要です。`,
    solveCover: (m, dose, limit) => `層：${m} m。滞在全体の線量は${dose} mSvで、ミッションの上限は${limit} mSvです。`,
    solvePower: (a, kw, need, reactor) => `${a} m²のパネルが日光で${kw} kW出し、基地には${need} kW必要です。${reactor ? "原子炉が昼も夜も10 kWを足します。" : ""}`,
    solveBattery: (kwh, h, need) => `${kwh} kWh、暗い時間${h}時間のため（必要なのは${need} kWh）。`,
    solveMine: (on) => (on ? "稼働中：飲み水と酸素のための水を作るので、地球から運ぶ量が減ります。" : "なし：滞在中の水はすべて地球から運びます。"),
    solveSum: (kg, limit) => `合計 ${kg} kg。大型着陸機は月に最大${limit} kg降ろせます。`,
  },
  bg: {
    title: "Лунна база",
    pict: ["Всяка фигура е един човек.", "Всяка тръба е един жилищен модул от 9 м.", "Колкото по-дебел е слоят прах, толкова по-малко радиация минава.", "Един панел тук означава 50 м² слънчеви клетки.", "Една клетка тук означава 250 кВтч. Тя държи базата през тъмнината.", "Една луна тук означава едно лунно денонощие от 29,5 дни."],
    challenges: "Мисии",
    ch: {
      camp: ["Първият лагер", "Двама души остават 14 дни на южния полюс."],
      base: ["Половин година", "Четирима души остават 180 дни на южния полюс. Използвай леда там."],
      night: ["Дългата нощ", "Четирима души остават 60 дни на екватора, където нощта трае 14 дни."],
      safe: ["Година, безопасно", "Шестима души остават една година на южния полюс, с доза под 100 mSv."],
    },
    site: "Къде",
    pole: "Южен полюс, ръб на кратер",
    equator: "Екватор",
    crew: "Хора",
    modules: "Жилищни модули",
    cover: "Лунен прах над жилището",
    area: "Слънчеви панели",
    battery: "Батерия",
    reactor: "Малък ядрен реактор (10 kW)",
    inflatable: "Надуваеми модули (като BEAM, 12 % по-леки)",
    mine: "Ледена мина",
    days: "Престой",
    reads: "Какво означава",
    load: "Базата изисква постоянно",
    solar: "Панелите дават на слънце",
    night: "Тъмен период за преминаване",
    nightNeed: "Нужна батерия за него",
    room: "Жилищно място",
    roomNeed: "нужно (25 m³ на човек)",
    water: "Вода и въздух",
    waterMine: "Ледената мина доставя",
    waterNeed: "нужни на ден (пиене, миене, кислород)",
    dose: "Радиация за целия престой",
    doseNote: "без прах би била",
    mass: "Маса за кацане",
    limit: "Голям спускаем апарат оставя до",
    check: "Тествай мисията",
    skip: "Покажи резултата веднага",
    filmLived: (d) => `Базата издържа всичките ${d} дни от престоя.`,
    filmDark: (d) => `Във филма батерията се изтощи на ден ${d}: базата потъна в тъмнина.`,
    filmLow: (p) => `Най-ниско ниво на батерията във филма: ${p} %.`,
    verdictOk: "Мисията е изпълнена: хората живеят и работят на Луната.",
    verdictNo: "Още не: виж отбелязаните редове.",
    rows: {
      site: "Правилното място",
      crew: "Достатъчно хора",
      days: "Достатъчно дълъг престой",
      power: "Токът на светло стига",
      night: "Батерията изкарва базата през тъмното",
      room: "Достатъчно жилищно място",
      dose: "Радиацията е под границата на мисията",
      mass: "Всичко се събира в спускаемия апарат",
    },
    saveTitle: "Запази",
    saveName: "Име на базата",
    save: "Запази",
    load: "Зареди",
    del: "Изтрий",
    none: "Още нищо не е запазено.",
    saved: "Базите и изпълнените мисии се пазят в този браузър, а и в профила ти, ако имаш такъв.",
    why: "Как се изчислява",
    whyText: [
      "Луната се завърта веднъж за 29,5 дни спрямо Слънцето. На екватора това са около 14,8 дни светлина и после 14,8 дни (354 часа) нощ при около −170 °C. На ръба на някои кратери близо до южния полюс Слънцето стои ниско и грее през по-голямата част от годината, а в кратерите, които никога не виждат Слънцето, има воден лед.",
      "Няма въздух и магнитно поле, които да спират космическата радиация. На повърхността човек получава около 1,37 mSv на ден (Chang'e-4), два пъти повече, отколкото на космическата станция. Пласт лунен прах над жилището отнема голяма част от нея: тук всеки 1,5 м прах я намалява около 2,7 пъти.",
      "Човек има нужда от около 0,84 кг кислород на ден и няколко килограма вода. Водата може да се раздели на кислород и водород: 9 кг вода дават 8 кг кислород. Затова ледът на полюса струва толкова: всеки килограм, който не трябва да идва от Земята, спестява товар на ракета.",
    ],
    left: "Пропуснато: прахът, който се лепи по всичко, жегата на деня и студът на нощта в машините, метеоритите, лунотресенията, ремонтите, загубите на самата система за живот и пътят дотам. Числата за панелите, батерията, реактора, мината, модулите и спускаемия апарат са допускания на модела.",
    sources: "Източници: НАСА (таблица за Луната; SORCE, 1361 W/m²; LCROSS и LRO за леда и светлината на полюса; Baseline Values and Assumptions Document за кислорода и водата; Kilopower и Fission Surface Power), Chang'e-4 (Zhang и др. 2020, радиация на повърхността). Масата и мощността на частите са допускания на модела.",
    sub: "Място. Ток. Защита.",
    cardPlace: "Място и хора",
    cardBase: "Базата",
    cardPower: "Ток и вода",
    chShort: { camp: "Лагер", base: "База", night: "Нощ", safe: "Безопасно" },
    chGoal: { camp: "2 души, 14 дни, южния полюс.", base: "4 души, 180 дни, южния полюс.", night: "4 души, 60 дни, екватора, с 14 дни нощ.", safe: "6 души, една година, под 100 mSv." },
    guideGoal: "Построй база, в която екипажът може да живее на Луната: ток на светло и на тъмно, място, защита от радиация и спускаем апарат, който може да я донесе.",
    steps: [
      ["Място и хора", "Избери къде стои базата, колко души остават и колко дни. Мисията казва какво изисква."],
      ["Защита и ток", "Модулите дават място, пласт прах задържа радиацията. Панелите дават ток на светло, а батерия или реактор изкарват базата през тъмното."],
      ["Провери", "Погледни списъка на мисията: всеки ред трябва да е зелен. После натисни бутона отдолу."],
      ["Получи ли се?", "Тогава избери следващата мисия. Ако не, промени червеното и провери пак."],
    ],
    star2: "Със запас: панели с 10 % и батерия с 20 % над нуждата, и доза най-много четири пети от границата",
    star3: (t) => `Лека: най-много ${t} кг за кацане`,
    resultNums: (kg, dose, d) => `Маса ${kg} кг · доза ${dose} mSv · престой ${d} дни`,
    solveIntro: "Това е една база, която изпълнява мисията. Виж модулите, праха отгоре и тока ѝ, после натисни Тествай мисията.",
    solveRoom: (n, m3, need) => `Брой: ${n}. Заедно ${m3} m³ място, а екипажът изисква ${need} m³.`,
    solveCover: (m, dose, limit) => `Пласт: ${m} м. Дозата за целия престой е ${dose} mSv, а границата на мисията е ${limit} mSv.`,
    solvePower: (a, kw, need, reactor) => `${a} m² панели дават ${kw} kW на слънце, а базата изисква ${need} kW.${reactor ? " Реакторът добавя 10 kW денонощно." : ""}`,
    solveBattery: (kwh, h, need) => `${kwh} kWh за тъмен период от ${h} часа (нужни са ${need} kWh).`,
    solveMine: (on) => (on ? "Включена: прави водата за пиене и за кислород, така че по-малко трябва да идва от Земята." : "Пропусната: цялата вода за престоя идва от Земята."),
    solveSum: (kg, limit) => `Общо ${kg} кг. Голям спускаем апарат оставя до ${limit} кг на Луната.`,
  },
};
export // how the base gets there: with the rocket to the Moon that was built and passed
const LAUNCH = {
  en: { some: (n, t) => `With your Moon rocket (${t} t towards the Moon): ${n} launches.`, none: "Build the rocket to the Moon first (Rocket Engineer, mission Moon): then the number of launches shows here." },
  de: { some: (n, t) => `Mit deiner Mondrakete (${t} t zum Mond): ${n} Starts.`, none: "Baue zuerst die Mondrakete (Raketen-Werkstatt, Mission Mond): Dann steht hier die Zahl der Starts." },
  ja: { some: (n, t) => `あなたの月ロケット（月へ${t} t）なら打ち上げ${n}回。`, none: "まず月へのロケットを作ろう（ロケット工房、ミッション「月」）。打ち上げ回数がここに出ます。" },
  bg: { some: (n, t) => `С твоята лунна ракета (${t} t към Луната): ${n} старта.`, none: "Първо построй ракетата към Луната (Ракетна работилница, мисия Луна): тогава тук ще се появи броят стартове." },
};
// on Mars the same workshop, with its own words where the Moon does not fit
const MARS = {
  en: {
    title: "Mars Base",
    sub: "Ice. Power. Shelter.",
    pictCover: "The thicker the layer of soil, the less radiation gets through.",
    pictDays: "One moon here stands for one month.",
    ch: { mars: ["Until the way home", "Four people stay 500 days on Mars, until the planets stand right for the flight home, with a dose under 250 mSv."] },
    chShort: { mars: "Mars" },
    chGoal: { mars: "4 people, 500 days, under 250 mSv." },
    mars: "Plain with ice under the ground",
    cover: "Mars soil over the habitat",
    verdictOk: "Mission accomplished: the people live and work on Mars.",
    guideGoal: "Build a base where the crew can live on Mars: power by day and night, room, shelter from radiation, and a lander that can bring it.",
    solveSum: (kg, limit) => `Together ${kg} kg. A big lander puts up to ${limit} kg on Mars.`,
    whyText: [
      "A day on Mars, a sol, lasts 24 hours and 40 minutes. Mars is about one and a half times as far from the Sun as the Earth, so less light arrives, and dust in the air takes more of it away. Under the ground in many places there is water ice.",
      "Mars has only a thin air of carbon dioxide and no magnetic field. The Curiosity rover measured about 0.67 mSv a day on the surface, half as much as on the Moon. A layer of soil over the habitat takes much of it away: here every 1.5 m cuts it by a factor of 2.7.",
      "A way home opens only about every 26 months, so a crew stays about 500 days. A person needs about 0.84 kg of oxygen a day and several kilograms of water: every kilogram from the ice saves a rocket's load.",
    ],
    left: "Left out: big dust storms that can last for weeks, the cold, the weak gravity on the body, the repairs, making fuel and oxygen from the air and the way there. The numbers of panels, battery, reactor, mine, modules and lander are model assumptions.",
    sources: "Sources: NASA (Mars fact sheet), Curiosity's radiation detector (Hassler et al., Science 2014), Baseline Values and Assumptions Document for oxygen and water; Kilopower and Fission Surface Power. Mass and power of the parts are model assumptions.",
  },
  de: {
    title: "Marsbasis",
    sub: "Eis. Strom. Schutz.",
    pictCover: "Je dicker die Schicht aus Marsboden, desto weniger Strahlung kommt durch.",
    pictDays: "Ein Mond hier steht für einen Monat.",
    ch: { mars: ["Bis zur Heimreise", "Vier Menschen bleiben 500 Tage auf dem Mars, bis die Planeten für den Rückflug richtig stehen, mit einer Dosis unter 250 mSv."] },
    chShort: { mars: "Mars" },
    chGoal: { mars: "4 Menschen, 500 Tage, unter 250 mSv." },
    mars: "Ebene mit Eis im Boden",
    cover: "Marsboden über dem Wohnbereich",
    verdictOk: "Mission geschafft: Die Menschen leben und arbeiten auf dem Mars.",
    guideGoal: "Baue eine Basis, in der die Besatzung auf dem Mars leben kann: Strom bei Tag und Nacht, Platz, Schutz vor Strahlung und ein Lander, der alles bringen kann.",
    solveSum: (kg, limit) => `Zusammen ${kg} kg. Ein großer Lander setzt bis zu ${limit} kg auf den Mars.`,
    whyText: [
      "Ein Tag auf dem Mars, ein Sol, dauert 24 Stunden und 40 Minuten. Der Mars ist etwa anderthalbmal so weit von der Sonne wie die Erde, darum kommt weniger Licht an, und Staub in der Luft nimmt noch mehr davon weg. An vielen Orten liegt Wassereis im Boden.",
      "Der Mars hat nur eine dünne Luft aus Kohlendioxid und kein Magnetfeld. Der Rover Curiosity hat an der Oberfläche etwa 0,67 mSv am Tag gemessen, halb so viel wie auf dem Mond. Eine Schicht Boden über dem Wohnbereich nimmt viel davon weg: Hier senkt jeder Meter und ein halber sie auf etwa ein Drittel.",
      "Ein Weg nach Hause öffnet sich nur etwa alle 26 Monate, darum bleibt eine Besatzung etwa 500 Tage. Ein Mensch braucht am Tag etwa 0,84 kg Sauerstoff und mehrere Kilogramm Wasser: Jedes Kilogramm aus dem Eis spart Raketenladung.",
    ],
    left: "Nicht enthalten: große Staubstürme, die Wochen dauern können, die Kälte, die schwache Schwerkraft für den Körper, die Reparaturen, Treibstoff und Sauerstoff aus der Luft und der Weg dorthin. Die Zahlen für Solarzellen, Batterie, Reaktor, Mine, Module und Lander sind Modellannahmen.",
    sources: "Quellen: NASA (Mars-Datenblatt), Strahlungsmesser von Curiosity (Hassler u. a., Science 2014), Baseline Values and Assumptions Document für Sauerstoff und Wasser; Kilopower und Fission Surface Power. Masse und Leistung der Teile sind Modellannahmen.",
  },
  ja: {
    title: "火星基地",
    sub: "氷。電力。防護。",
    pictCover: "土の層が厚いほど、通り抜ける放射線は減ります。",
    pictDays: "月1つは1か月を表します。",
    ch: { mars: ["帰れる日まで", "4人が帰りの好機まで火星に500日滞在。被ばくは250 mSv未満。"] },
    chShort: { mars: "火星" },
    chGoal: { mars: "4人、500日、250 mSv未満。" },
    mars: "地下に氷がある平原",
    cover: "居住区を覆う火星の土",
    verdictOk: "ミッション成功：人々は火星で暮らし、働いています。",
    guideGoal: "乗組員が火星で暮らせる基地を作ろう：昼夜の電力、広さ、放射線からの防護、そして全部を運べる着陸船。",
    solveSum: (kg, limit) => `合計 ${kg} kg。大型着陸船は火星に最大 ${limit} kg を降ろせます。`,
    whyText: [
      "火星の1日（ソル）は24時間40分です。太陽からの距離は地球の約1.5倍で光は弱く、大気の塵がさらに光を減らします。多くの場所の地下に水の氷があります。",
      "火星の大気は薄い二酸化炭素で、磁場もありません。探査車キュリオシティは地表で1日約0.67 mSvを測定しました（月の約半分）。土の層で覆うと大きく減ります。ここでは1.5 mごとに約3分の1になります。",
      "帰れる好機は約26か月ごとなので、乗組員は約500日滞在します。氷から水を得れば、その分ロケットの荷物が減ります。",
    ],
    left: "含まないもの：数週間続く大砂嵐、寒さ、弱い重力の体への影響、修理、大気からの燃料や酸素の製造、そして行き帰り。太陽電池、電池、原子炉、採掘機、モジュール、着陸船の数値はモデルの仮定です。",
    sources: "出典：NASA（火星データ、Baseline Values and Assumptions Document、Kilopower / Fission Surface Power）、キュリオシティの放射線測定器（Hassler ら、Science 2014）。部品の質量と出力はモデルの仮定です。",
  },
  bg: {
    title: "Марсианска база",
    sub: "Лед. Ток. Защита.",
    pictCover: "Колкото по-дебел е слоят почва, толкова по-малко радиация минава.",
    pictDays: "Една луна тук е един месец.",
    ch: { mars: ["До пътя към дома", "Четирима остават 500 дни на Марс, докато планетите се подредят за обратния полет, с доза под 250 mSv."] },
    chShort: { mars: "Марс" },
    chGoal: { mars: "4 души, 500 дни, под 250 mSv." },
    mars: "Равнина с лед под повърхността",
    cover: "Марсианска почва над жилищата",
    verdictOk: "Мисията е изпълнена: хората живеят и работят на Марс.",
    guideGoal: "Построй база, в която екипажът може да живее на Марс: ток денем и нощем, място, защита от радиация и апарат за кацане, който носи всичко.",
    solveSum: (kg, limit) => `Общо ${kg} кг. Голям апарат за кацане сваля до ${limit} кг на Марс.`,
    whyText: [
      "Денонощието на Марс (сол) трае 24 часа и 40 минути. Марс е около един път и половина по-далеч от Слънцето от Земята, затова пристига по-малко светлина, а прахът във въздуха отнема още. На много места под повърхността има воден лед.",
      "Марс има само тънка атмосфера от въглероден диоксид и няма магнитно поле. Роувърът Curiosity измери около 0,67 mSv на ден на повърхността, наполовина колкото на Луната. Слой почва над жилищата спира голяма част: тук всеки метър и половина я намалява около три пъти.",
      "Път към дома се отваря на около 26 месеца, затова екипажът остава около 500 дни. Всеки килограм вода от леда спестява товар за ракетата.",
    ],
    left: "Не е включено: големите прашни бури, студът, слабата гравитация за тялото, ремонтите, производството на гориво и кислород от въздуха и пътят дотам. Числата за панелите, батерията, реактора, мината, модулите и апарата за кацане са допускания на модела.",
    sources: "Източници: NASA (данни за Марс, Baseline Values and Assumptions Document, Kilopower / Fission Surface Power), уредът за радиация на Curiosity (Hassler и др., Science 2014). Масата и мощността на частите са допускания на модела.",
  },
};
const MARS_LAUNCH = {
  en: { some: (n, t) => `With your Mars rocket (${t} t towards Mars): ${n} launches.`, none: "Build the rocket to Mars first (Rocket Engineer, mission Mars): then the number of launches shows here." },
  de: { some: (n, t) => `Mit deiner Marsrakete (${t} t zum Mars): ${n} Starts.`, none: "Baue zuerst die Marsrakete (Raketen-Werkstatt, Mission Mars): Dann steht hier die Zahl der Starts." },
  ja: { some: (n, t) => `あなたの火星ロケット（火星へ${t} t）なら打ち上げ${n}回。`, none: "まず火星へのロケットを作ろう（ロケット工房、ミッション「火星」）。打ち上げ回数がここに出ます。" },
  bg: { some: (n, t) => `С твоята марсианска ракета (${t} t към Марс): ${n} старта.`, none: "Първо построй ракетата към Марс (Ракетна работилница, мисия Марс): тогава тук ще се появи броят стартове." },
};
const textOf = (lang, world = "moon") => {
  const tx = withEnglish(TEXT, lang); // a language without a new text uses the English one
  if (world !== "mars") return tx;
  const m = MARS[lang] ?? MARS.en;
  const pict = tx.pict.slice();
  pict[2] = m.pictCover;
  pict[5] = m.pictDays;
  return { ...tx, ...m, pict, ch: { ...tx.ch, ...m.ch }, chShort: { ...tx.chShort, ...m.chShort }, chGoal: { ...tx.chGoal, ...m.chGoal } };
};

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
  mars: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 40q22-6 44 0v8H2z" fill="#b9603a"/><path d="M8 38q0-16 14-16t14 16z" fill="#dfe6f5" stroke="#8795b3" stroke-width="1.5"/><rect x="18" y="30" width="8" height="8" rx="1" fill="#4aa3ff" opacity=".8"/><circle cx="39" cy="10" r="5" fill="#ffd9a0"/></svg>`,
  camp: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 40q22-6 44 0v8H2z" fill="#8c8f98"/><path d="M12 38l10-18 10 18z" fill="#dfe6f5" stroke="#8795b3" stroke-width="1.5"/><path d="M22 38v-8h4v8" fill="#2a3552"/><circle cx="38" cy="10" r="5" fill="#cfd4de"/><circle cx="36" cy="9" r="1.2" fill="#aab1c2"/></svg>`,
  base: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 40q22-6 44 0v8H2z" fill="#8c8f98"/><path d="M8 38q0-16 14-16t14 16z" fill="#dfe6f5" stroke="#8795b3" stroke-width="1.5"/><rect x="18" y="30" width="8" height="8" rx="1" fill="#4aa3ff" opacity=".8"/><rect x="38" y="30" width="8" height="5" fill="#1c3a8a" stroke="#6cb2ff"/><path d="M42 35v5" stroke="#8795b3" stroke-width="1.5"/></svg>`,
  night: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="18" fill="#5a606e"/><path d="M24 6a18 18 0 0 1 0 36a14 18 0 0 0 0-36z" fill="#14181f"/><circle cx="17" cy="19" r="3" fill="#464b57"/><circle cx="14" cy="31" r="2" fill="#464b57"/><path d="M36 6l1.4 3 3-1.4-1.4 3 3 1.4-3.2.8" stroke="#ffd25a" stroke-width="1.2" fill="none"/><circle cx="40" cy="8" r="2" fill="#ffd25a"/></svg>`,
  safe: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M2 44q22-8 44 0v4H2z" fill="#8c8f98"/><path d="M4 42q6-22 20-22t20 22z" fill="#a39888"/><path d="M12 42q4-12 12-12t12 12z" fill="#dfe6f5" stroke="#8795b3" stroke-width="1.4"/><path d="M24 4l9 3v8q0 8-9 12q-9-4-9-12V7z" fill="#2f8cff" opacity=".85" stroke="#cfe6ff" stroke-width="1.4"/><path d="M20 15l3 3 6-6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
};
const MARS_DEFAULT = { ...DEFAULT_DESIGN, site: "mars", days: 500, coverM: 0.5 };
const MOON_SVG = `<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true"><defs><radialGradient id="mbg" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#cfd4de" stop-opacity=".45"/><stop offset="1" stop-color="#cfd4de" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="32" r="30" fill="url(#mbg)"/><path d="M4 50q28-14 56 0v10H4z" fill="#8c8f98"/><path d="M14 48q0-20 18-20t18 20z" fill="#dfe6f5" stroke="#8795b3" stroke-width="2"/><rect x="28" y="38" width="8" height="10" rx="1" fill="#4aa3ff" opacity=".8"/><circle cx="50" cy="12" r="6" fill="#cfd4de"/><circle cx="48" cy="11" r="1.5" fill="#aab1c2"/></svg>`;

// store: { get() -> { last, projects, done, stars }, set(mutate) }
// hooks (the base on the Moon, moonbase3d.js): change(design, analysis) after every change, check(ok, text) after the mission check
export function moonbaseWidget(lang, store, hooks = {}) {
  const world = hooks.world ?? "moon";
  const missionsHere = missionsOf(world);
  const way = (massKg) => {
    const t = (world === "mars" ? MARS_LAUNCH : LAUNCH)[lang] ?? (world === "mars" ? MARS_LAUNCH : LAUNCH).en;
    // the rocket of the flights: the one picked in mission control, else the best of those that exist (before, only the rocket of the mission "Moon"
    // was looked for, and a rocket built in mission control for this load was not found: "build the rocket first", though it stood there)
    const sims = otherSaves();
    const rocket = pickRocket(rocketChoices(sims, world), sims.control?.rocketPick?.[world])?.design ?? sims.rocket?.built?.[world];
    const n = launches(massKg, rocket, PROGRAMMES[world].cargo);
    return n ? t.some(n.toLocaleString(lang), Number(rocket.payloadT).toLocaleString(lang)) : t.none;
  };
  const tx = textOf(lang, world);
  const kit = kitText(lang);
  const act = activeSave(store, clean, lang);
  const nf = (v, d = 0) => numText(lang, v, d);
  // the two worlds keep their own last design
  const lastKey = world === "mars" ? "lastMars" : "last";
  const ofWorld = (d) => (SITES[clean(d).site].body ?? "moon") === world;
  const saved = store.get()[lastKey];
  let design = clean(saved && ofWorld(saved) ? saved : world === "mars" ? MARS_DEFAULT : DEFAULT_DESIGN);
  takeMission(); // the programme asked for this world; the mission is one of its own
  // opened from Mission Control after the landing site was explored: the base stands there, the site is not chosen a second time here (and the
  // mission asks for that place; before, a design "at the equator" was built for a base that landed at the pole, or the other way round)
  const sv0 = world === "moon" && isFromControl() ? otherSaves() : null;
  const fixedSite = sv0?.control?.survey?.moon ? siteOf(sv0, "moon") : null;
  if (fixedSite) design.site = fixedSite;
  const atSite = (c) => (fixedSite && c ? { ...c, site: fixedSite } : c);
  let challenge = atSite(missionsHere.find((c) => !store.get().done?.[c.id]) ?? missionsHere[0]);
  const root = el("div", "sun-play rocket-sim sat-sim");
  const foldable = folds("moonbase-folds"); // the cards keep their state in this browser
  const hasPlayed = !!saved && Object.keys(store.get().done ?? {}).length > 0;

  // ---- the cards: head, result, quick guide, missions, place and people, the base, power and water, the numbers, the check at the foot
  const head = headBar(world === "mars" ? MISSION_ART.mars : MOON_SVG, tx.title, tx.sub);
  const result = resultCard();
  const placeCard = card(tx.cardPlace, foldable, "place");
  const baseCard = card(tx.cardBase, foldable, "base");
  const powerCard = card(tx.cardPower, foldable, "power");
  let checkBtn = null;
  const guide = guideCard({
    kit,
    parts: partsFigure("moonbase", lang),
    goal: tx.guideGoal,
    steps: tx.steps,
    foldable,
    shutAtFirst: hasPlayed,
    onStep: (n) => {
      placeCard.card.classList.toggle("hot", n === 1);
      baseCard.card.classList.toggle("hot", n === 2);
      powerCard.card.classList.toggle("hot", n === 2);
      checkBtn?.classList.toggle("hot", n === 3);
    },
  });
  const verdictOut = el("strong", "rk-verdict");
  const selectChallenge = (id) => {
    solving.hide();
    challenge = atSite(missionsHere.find((c) => c.id === id));
    verdictOut.textContent = "";
    result.hide();
    drawAll();
  };
  const missions = missionCard({
    kit,
    ids: missionsHere.map((c) => c.id),
    art: (id) => MISSION_ART[id],
    shortName: (id) => tx.chShort[id],
    fullName: (id) => tx.ch[id][0],
    goalText: (id) => tx.chGoal[id],
    store,
    foldable,
    select: selectChallenge,
  });
  const touched = (n) => {
    guide.to(n);
    result.hide();
  };

  const siteRow = el("div", "rocket-challenges");
  const FIXED = { en: "chosen when the landing site was explored", de: "gewählt bei der Erkundung des Landeplatzes", ja: "着陸地点の調査で選んだ場所", bg: "избрано при проучването на мястото за кацане" };
  const drawSite = () =>
    fixedSite ? siteRow.replaceChildren(el("p", "hint", `📍 ${tx[fixedSite]} · ${FIXED[lang] ?? FIXED.en}`)) : siteRow.replaceChildren(
      ...(world === "mars" ? ["mars"] : ["pole", "equator"]).map((k) =>
        button(`sun-layer${design.site === k ? " on" : ""}`, tx[k], () => {
          design.site = k;
          touched(2);
          drawSite();
          changed();
        })
      )
    );
  const crewIn = slider(1, 12, 1, design.crew, tx.crew);
  const modIn = slider(1, 8, 1, design.modules, tx.modules);
  const coverIn = slider(0, 40, 1, Math.round(design.coverM * 10), tx.cover);
  const areaIn = slider(0, 1000, 1, toLog(design.areaM2, 10, 1200), tx.area);
  areaIn.dataset.sbLo = "10"; areaIn.dataset.sbHi = "1200"; // (a log slider: the box beside it takes the real value)
  const batIn = slider(0, 100, 1, Math.round(design.batteryKwh / 50), tx.battery);
  batIn.dataset.sbScale = "50";
  const daysIn = slider(0, 1000, 1, toLog(design.days, 7, 730), tx.days);
  daysIn.dataset.sbLo = "7"; daysIn.dataset.sbHi = "730"; // (a log slider: the box beside it takes the real value)
  const outs = Object.fromEntries(["crew", "modules", "cover", "area", "battery", "days"].map((k) => [k, el("p", "rk-line")]));
  const box = (key) => {
    const label = el("label", "sat-box");
    const c = el("input");
    c.type = "checkbox";
    c.checked = !!design[key];
    c.addEventListener("change", () => {
      design[key] = c.checked;
      touched(3);
      changed();
    });
    label.append(c, " ", tx[key]);
    return label;
  };
  const toggles = el("div", "sat-inst");
  toggles.append(box("reactor"), box("mine"));
  // inflatable modules: a part the stars unlock (unlocks.js); locked, it is seen with what it needs
  const inflBox = box("inflatable");
  toggles.append(inflBox);
  if (!isOpen(otherSaves(), "inflatable") && !design.inflatable) {
    inflBox.querySelector("input").disabled = true;
    inflBox.classList.add("locked");
    toggles.append(el("small", "hint rk-lock", unlockText(lang).lock(unlockOf("inflatable").stars, starTotal(otherSaves()))));
  }
  const readsOut = el("div", "rocket-numbers");
  const ready = readyLine(lang);
  const next = nextBar(lang);
  next.mission = nextMission(store, missionsHere.map((c) => c.id), () => challenge.id, (id) => tx.ch[id][0], selectChallenge);
  const draw0 = missions.draw;
  missions.draw = (id) => {
    draw0(id);
    next.refresh();
  };
  const drawPicts = () => {
    boxes.crew.show(PICT.person, design.crew);
    boxes.modules.show(PICT.module, design.modules);
    boxes.area.show(PICT.panel, design.areaM2 / 50);
    boxes.battery.show(PICT.battery, design.batteryKwh / 250);
    boxes.days.show(PICT.moon, Math.ceil(design.days / 29.53));
    boxes.cover.show(shieldPicture(design.coverM, `${nf(design.coverM, 1)} m`));
  };
  const inputs = { crew: crewIn, modules: modIn, cover: coverIn, area: areaIn, battery: batIn, days: daysIn };
  const ends = { crew: ["1", "12"], modules: ["1", "8"], cover: ["0 m", "4 m"], area: ["10 m²", "1200 m²"], battery: ["0 kWh", "5000 kWh"], days: ["7 d", "730 d"] };
  const hint = { crew: 0, modules: 1, cover: 2, area: 3, battery: 4, days: 5 };
  const boxes = Object.fromEntries(Object.keys(inputs).map((k) => [k, pictSlider(outs[k], inputs[k], ends[k][0], ends[k][1], tx.pict[hint[k]])]));
  const shape = () => {
    design.crew = +crewIn.value;
    design.modules = +modIn.value;
    design.coverM = +coverIn.value / 10;
    design.areaM2 = Math.round(fromLog(+areaIn.value, 10, 1200));
    design.batteryKwh = +batIn.value * 50;
    design.days = Math.round(fromLog(+daysIn.value, 7, 730));
  };
  // the picture on the Moon is told of a change at most every 150 ms (it builds the parts anew each time)
  const notify = bundled(() => hooks.change?.(structuredClone(design), analyse(design), challenge));
  const readout = () => {
    if (act.follow(design)) drawList();
    drawPicts();
    const r = analyse(design);
    outs.crew.textContent = `${tx.crew}: ${design.crew}`;
    outs.modules.textContent = `${tx.modules}: ${design.modules}`;
    outs.cover.textContent = `${tx.cover}: ${nf(design.coverM, 1)} m`;
    outs.area.textContent = `${tx.area}: ${nf(design.areaM2)} m²`;
    outs.battery.textContent = `${tx.battery}: ${nf(design.batteryKwh)} kWh`;
    outs.days.textContent = `${tx.days}: ${nf(design.days)} d`;
    const kw = (w) => `${nf(w / 1000, 1)} kW`;
    readsOut.replaceChildren(
      el("p", r.dayOk ? "" : "rocket-warn", `${tx.solar}: ${kw(r.supplyDayW)} · ${tx.load}: ${kw(r.loadW)}`),
      el("p", r.nightOk ? "" : "rocket-warn", `${tx.night}: ${nf(r.nightH)} h · ${tx.nightNeed}: ${nf(r.batteryNeedKwh)} kWh · ${tx.battery}: ${nf(design.batteryKwh)} kWh`),
      el("p", r.roomOk ? "" : "rocket-warn", `${tx.room}: ${nf(r.roomM3)} m³ · ${nf(r.roomNeedM3)} m³ ${tx.roomNeed}`),
      el("p", "", `${tx.water}: ${tx.waterMine} ${nf(r.mineKgDay)} kg · ${nf(r.waterNeedKgDay, 1)} kg ${tx.waterNeed}`),
      el("p", r.dose <= challenge.doseMsv ? "" : "rocket-warn", `${tx.dose}: ${nf(r.dose)} mSv · ${tx.doseNote} ${nf(doseMsv(design.days, 0, SITES[design.site].msvDay))} mSv`),
      el("p", r.massOk ? "" : "rocket-warn", `${tx.mass}: ${nf(r.massKg)} kg · ${tx.limit} ${nf(r.limitKg)} kg`)
    );
    // what the mission asks for, ticked off as the base changes
    const marks = checks(design, challenge).map((c) => [c.ok, tx.rows[c.id]]);
    missions.tick(checks(design, challenge).map((c) => [c.ok, tx.rows[c.id], () => goTo(c.id), goalText(c, nf)]));
    ready.say(marks, tx.check);
    next.say(checks(design, challenge).map((c) => [c.ok, tx.rows[c.id], () => goTo(c.id), goalText(c, nf)]), () => leadTo(checkBtn, hooks.showTest));
    notify();
  };
  const changed = () => {
    shape();
    readout();
  };
  for (const i of [crewIn, daysIn]) i.addEventListener("input", () => (touched(2), changed()));
  for (const i of [modIn, coverIn, areaIn, batIn]) i.addEventListener("input", () => (touched(3), changed()));

  // the solution of the open mission, explained part by part; the visitor's own design can be taken back
  const syncControls = () => {
    crewIn.value = String(design.crew);
    modIn.value = String(design.modules);
    coverIn.value = String(Math.round(design.coverM * 10));
    areaIn.value = String(toLog(design.areaM2, 10, 1200));
    batIn.value = String(Math.round(design.batteryKwh / 50));
    daysIn.value = String(toLog(design.days, 7, 730));
    const boxes = toggles.querySelectorAll("input");
    ["reactor", "mine", "inflatable"].forEach((k, i) => (boxes[i].checked = !!design[k]));
    drawSite();
  };
  const apply = (d) => {
    design = clean(d);
    if (fixedSite) design.site = fixedSite; // (a loaded or solved design stands at the explored site too)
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
          [tx.modules, tx.solveRoom(found.modules, nf(a.roomM3), nf(a.roomNeedM3))],
          [tx.cover, tx.solveCover(nf(found.coverM, 1), nf(a.dose), nf(challenge.doseMsv))],
          [tx.area, tx.solvePower(nf(found.areaM2), nf(a.supplyDayW / 1000, 1), nf((a.loadW + a.rechargeW) / 1000, 1), found.reactor)],
          [tx.battery, tx.solveBattery(nf(found.batteryKwh), nf(a.nightH), nf(a.batteryNeedKwh))],
          [tx.mine, tx.solveMine(found.mine && SITES[found.site].ice)],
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

  const saveNow = () => {
    if (!act.id) {
      const id = `m${Date.now().toString(36)}`;
      store.set((s) => {
        s.projects = [{ id, name: `${tx.title} ${(s.projects?.length ?? 0) + 1} · ${tx.chShort[challenge.id]}`, mission: challenge.id, t: Date.now(), design: structuredClone(design) }, ...(s.projects ?? [])].slice(0, MAX_PROJECTS);
      });
      act.pick(id);
    }
    drawList();
  };
  placeCard.head.insertBefore(tools(solving.button, quickSaveButton(kit, saveNow)), placeCard.head.querySelector(".rk-chev"));
  placeCard.card.append(solving.note, el("h4", "", tx.site), siteRow, boxes.crew, boxes.days);
  baseCard.card.append(boxes.modules, boxes.cover);
  powerCard.card.append(boxes.area, boxes.battery, toggles);
  const reads = card(tx.reads, foldable, "reads");
  reads.card.append(ready, readsOut);

  // the check: stars for the test, and what each star asks for
  // from a missing line of the report to where it is set: open the building chapter and its card, and light the place up
  const places = {
    site: () => siteRow,
    crew: () => boxes.crew,
    days: () => boxes.days,
    power: () => boxes.area,
    night: () => boxes.battery,
    room: () => boxes.modules,
    dose: () => boxes.cover,
    mass: () => readsOut.lastElementChild,
  };
  const goTo = (id) => leadTo(places[id](), hooks.showBuild);
  // the margin star is missed by the first of the three that is too tight: panels, battery, cover
  const tight = (a) => (a.supplyDayW < (a.loadW + a.rechargeW) * MARGIN.power ? "power" : design.batteryKwh < a.batteryNeedKwh * MARGIN.battery ? "night" : "dose");
  const showResult = (ok, film) => {
    const rt = rating(design, challenge);
    const a = analyse(design);
    const told = film ? (film.dark ? [tx.filmDark(film.days)] : [tx.filmLived(film.days), tx.filmLow(film.minPct)]) : [];
    result.show({
      kit,
      stars: ok ? rt.stars : 0,
      numbers: [`${tx.resultNums(nf(a.massKg), nf(a.dose), nf(design.days))}.`, ...told, way(a.massKg)].join(" "),
      rows: ok
        ? [
            [rt.stars > 0, kit.star1],
            [rt.reserve, tx.star2, () => goTo(tight(a))],
            [rt.light, tx.star3(nf(Math.round(rt.limitKg))), () => goTo("mass")],
          ]
        : checks(design, challenge).map((c) => [c.ok, tx.rows[c.id], () => goTo(c.id), goalText(c, nf)]), // what the mission asks for, and what is missing
    });
    if (ok) saveStars(store, challenge.id, rt.stars);
    result.card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  // one button: the stay runs as a film in the 3D view, and when it is over the mission is judged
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
    store.set((s) => (s[lastKey] = structuredClone(design)));
    if (ok)
      store.set((s) => {
        s.done ??= {};
        s.done[challenge.id] ??= Date.now();
      });
    showResult(ok, film); // the report under the button, passed or not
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
    const projects = (store.get().projects ?? []).filter((p) => ofWorld(p.design));
    nameSaved(savePart, kit, projects.length);
    list.replaceChildren(
      ...(projects.length
        ? projects.map((p) => {
            const row = el("div", "rocket-row");
            row.append(
              el("span", "", `${p.name} · ${clean(p.design).crew} · ${nf(clean(p.design).days)} d`),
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
      const id = `m${Date.now().toString(36)}`;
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
  drawSite();
  drawAll();
  drawList();
  const launch = el("div", "rk-launch");
  launch.append(verdictOut, checkBtn);
  const build = buildArea(kit, savePart, placeCard.card, baseCard.card, powerCard.card, reads.card);
  root.append(head, next, guide.card, more, missions.card, ...build, launch, result.card);
  return {
    root,
    // the parts of the panel by chapter: understand, mission, build, test
    parts: [[guide.card, more], [missions.card], build, [launch, result.card]],
    get design() {
      return structuredClone(design);
    },
    get title() {
      return tx.title;
    },
    get challenge() {
      return challenge;
    },
  };
}
