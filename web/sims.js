// The simulations (the area "Simulations" of My Universe): a list of them as data, and the one that is open. A simulation is a module of its
// own, loaded only when it is opened (like the games of the learning paths). What a visitor builds is kept in the explorer's log under
// "sims" (explorer.js, localStorage "explorer"), so it goes to the account with the rest and is merged by state-merge.js (mergeSims).
// The plan behind it: docs/simulationen-konzept.md and docs/simulationen-phase1-bestandsaufnahme.md. Only Rocket Engineer exists so far;
// the others are listed as planned, so that the way ahead is visible, and are not clickable. Since then Satellite Designer and Mars Rover Engineer
// (satellitesim.js, roversim.js, with a 3D picture of their own, sim3d.js) have been added.

import { registerHub } from "./hub.js";
import { wantMission, setSaves } from "./workshop-kit.js";
import { progress, PROGRAMMES, manifest, TITAN_NEEDS, CARGO_ITEMS, cargoPlan, roverChoices, clampLoad, room, shipment, delivered as addDelivered } from "./moonplan-model.js";

export const SIMS = [
  { id: "rocket", kind: "build", ready: true, place: "Earth", module: ["./rocketsim.js", "rocketWidget"], island: ["./rocket3d.js", "openIsland"], paths: ["solar"] },
  { id: "satellite", kind: "build", ready: true, place: "Earth", module: ["./satellitesim.js", "satelliteWidget"], island: ["./workshop3d.js", "openSatelliteIsland"], paths: ["solar"] },
  { id: "rover", kind: "build", ready: true, place: "Earth", module: ["./roversim.js", "roverWidget"], island: ["./workshop3d.js", "openRoverIsland"], paths: ["solar"] },
  { id: "station", kind: "build", ready: true, place: "Earth", island: ["./station3d.js", "openStationIsland"], paths: ["solar"] },
  { id: "moonbase", kind: "build", ready: true, place: "Moon", island: ["./moonbase3d.js", "openMoonbaseIsland"], paths: ["solar"] },
  { id: "exohunter", kind: "research" },
  { id: "starlab", kind: "research" },
  { id: "blackhole", kind: "research" },
  { id: "system", kind: "universe" },
  { id: "defense", kind: "universe" },
  { id: "interstellar", kind: "universe" },
];

const TEXT = {
  en: {
    intro: "Build, test and improve: what you build is kept, and you can go on later.",
    kinds: { build: "Spaceflight and building", research: "Research", universe: "The universe" },
    soon: "planned",
    back: "‹ All simulations",
    island: "Open in 3D on the island",
    paths: "Fits the learning paths:",
    names: {
      rocket: ["Rocket Engineer", "Build a rocket from real engines and reach orbit."],
      satellite: ["Satellite Designer", "A satellite for a mission of your own."],
      rover: ["Mars Rover Engineer", "A rover for the terrain of Mars."],
      station: ["Space Station Builder", "A station in orbit around the Earth."],
      moonbase: ["Lunar Base Builder", "A research station on the Moon."],
      exohunter: ["Exoplanet Hunter", "Find planets in the light of stars."],
      starlab: ["Star Laboratory", "How stars live and end."],
      blackhole: ["Black Hole Research", "Gravity, light and the event horizon."],
      system: ["Planetary System Creator", "A star with planets of your own."],
      defense: ["Planetary Defense", "Track asteroids and protect the Earth."],
      interstellar: ["Interstellar Mission", "A journey to another star."],
    },
    done: (n, all) => `${n} of ${all} challenges`,
  },
  de: {
    intro: "Bauen, testen, verbessern: Was du baust, bleibt gespeichert, und du kannst später weitermachen.",
    kinds: { build: "Raumfahrt und Bauen", research: "Forschung", universe: "Das Universum" },
    soon: "geplant",
    back: "‹ Alle Simulationen",
    island: "In 3D auf der Insel öffnen",
    paths: "Passt zu den Lernpfaden:",
    names: {
      rocket: ["Raketen-Werkstatt", "Bau eine Rakete aus echten Triebwerken und erreiche die Erdbahn."],
      satellite: ["Satelliten-Werkstatt", "Ein Satellit für eine eigene Mission."],
      rover: ["Mars-Rover", "Ein Rover für das Gelände des Mars."],
      station: ["Raumstation", "Eine Station in der Erdbahn."],
      moonbase: ["Mondbasis", "Eine Forschungsstation auf dem Mond."],
      exohunter: ["Planetenjäger", "Finde Planeten im Licht von Sternen."],
      starlab: ["Sternlabor", "Wie Sterne leben und enden."],
      blackhole: ["Schwarze Löcher", "Schwerkraft, Licht und der Ereignishorizont."],
      system: ["Planetensystem", "Ein Stern mit eigenen Planeten."],
      defense: ["Erdschutz", "Asteroiden verfolgen und die Erde schützen."],
      interstellar: ["Reise zu den Sternen", "Eine Reise zu einem anderen Stern."],
    },
    done: (n, all) => `${n} von ${all} Aufgaben`,
  },
  ja: {
    intro: "作って、試して、改良しよう：作ったものは保存され、あとで続けられます。",
    kinds: { build: "宇宙飛行と建設", research: "研究", universe: "宇宙" },
    soon: "予定",
    back: "‹ すべてのシミュレーション",
    island: "島で3Dで開く",
    paths: "合う学習コース：",
    names: {
      rocket: ["ロケット工房", "本物のエンジンでロケットを作り、地球の軌道を目指そう。"],
      satellite: ["人工衛星工房", "自分のミッションのための人工衛星。"],
      rover: ["火星探査車", "火星の地形のための探査車。"],
      station: ["宇宙ステーション", "地球の軌道上のステーション。"],
      moonbase: ["月面基地", "月の研究基地。"],
      exohunter: ["惑星ハンター", "星の光の中から惑星を見つけよう。"],
      starlab: ["星の研究室", "星はどのように生き、終わるのか。"],
      blackhole: ["ブラックホール", "重力、光、事象の地平面。"],
      system: ["惑星系", "自分だけの惑星をもつ星。"],
      defense: ["地球防衛", "小惑星を追跡して地球を守ろう。"],
      interstellar: ["星への旅", "別の星への旅。"],
    },
    done: (n, all) => `課題${all}個中${n}個`,
  },
  bg: {
    intro: "Строй, изпробвай, подобрявай: каквото построиш, се запазва и можеш да продължиш по-късно.",
    kinds: { build: "Космически полети и строене", research: "Изследване", universe: "Вселената" },
    soon: "планирано",
    back: "‹ Всички симулации",
    island: "Отвори в 3D на острова",
    paths: "Подхожда за учебните пътеки:",
    names: {
      rocket: ["Ракетна работилница", "Построй ракета от истински двигатели и достигни орбита."],
      satellite: ["Работилница за спътници", "Спътник за твоя собствена мисия."],
      rover: ["Марсоход", "Роувър за терена на Марс."],
      station: ["Космическа станция", "Станция в орбита около Земята."],
      moonbase: ["Лунна база", "Изследователска станция на Луната."],
      exohunter: ["Ловец на планети", "Открий планети в светлината на звездите."],
      starlab: ["Звездна лаборатория", "Как звездите живеят и умират."],
      blackhole: ["Черни дупки", "Гравитация, светлина и хоризонтът на събитията."],
      system: ["Планетна система", "Звезда със свои планети."],
      defense: ["Защита на Земята", "Следи астероиди и пази Земята."],
      interstellar: ["Пътуване до звездите", "Пътуване до друга звезда."],
    },
    done: (n, all) => `${n} от ${all} задачи`,
  },
};
export const simsText = (lang) => TEXT[lang] ?? TEXT.en;

// the part of the explorer's log for one simulation, read and changed through the log (so that it is saved and goes to the account)
export function simStore(explorer, id) {
  return {
    get: () => explorer.getState().sims?.[id] ?? {},
    set: (mutate) =>
      explorer.update((state) => {
        state.sims ??= {};
        state.sims[id] ??= {};
        mutate(state.sims[id]);
        state.sims[id].t = Date.now();
      }),
  };
}

const CHALLENGE_COUNT = { rocket: 8, satellite: 6, rover: 6, moonbase: 4, station: 4 };

// The two groups of the list: the programmes, step by step, and everything to explore freely.
// A programme that is not built yet stands there as "soon".
const PROGRAMS = {
  en: {
    programmes: "Mission Control", free: "Explore freely", sub: "What you build and pass is saved and opens the next step.", done: "done", locked: "locked",
    cargo: {
      head: "Cargo list", there: "delivered", need: "needed", opt: "optional", on: "in the base", off: "left out", done: "done", todo: "to do", kg: "kg",
      base: (kg) => `The base with its supplies weighs ${kg} kg.`,
      launches: (n, t) => `It takes ${n} launches of your rocket (${t} t each).`,
      noRocket: "Build a rocket for this programme first: then you see how many launches it takes.",
      example: "Example base, until you save your own.", mine: "From your last saved base.",
      items: { crew: "Crew (people)", rocket: "Rocket", relay: "Relay satellite", rover: "Rover", modules: "Habitat modules", solar: "Solar panels", battery: "Batteries", reactor: "Reactor", mine: "Ice mine" },
    },
    load: {
      head: "Load the next flights", build: "Build a rocket", advice: (one, few) => `Recommendation: a rocket with at least ${one} t payload carries this in one launch, one with ${few} t in three. You have not built one yet: build it in the rocket workshop.`, small: (t, n, one, few) => `Your rocket (${t} t) needs ${n} launches. Recommendation: ${few} t or more for three launches, ${one} t for one. Build a bigger one in the rocket workshop.`, fine: (t) => `Your rocket (${t} t) is a good fit for this load.`, which: "Which rover", noRover: "Build and save a rover in the rover workshop first: then you can choose it here.", supply: "Supplies (food, water, air)", units: {"modules": "", "solar": "m²", "battery": "kWh", "reactor": "", "mine": "", "supply": "days"}, total: (kg, per, n) => `Load ${kg} kg · ${per} kg per launch · ${n} launches`, go: "Start mission", needRocket: "Build a rocket for this programme first.", empty: "Choose something to load first.", sent: (n) => `Delivered! ${n} launches flew.`, full: "all delivered",
    },
    titan: {
      title: "Titan programme", sub: "Not buildable yet. This is what a base there will need:",
      needs: { flight: "A flight of about 6 years (Dragonfly: launch 2028, arrival 2034).", power: "A reactor or RTG: Saturn is 9.5 times as far from the Sun, the light there is only about 1 %.", cold: "Cold: the ground is about −179 °C.", air: "Thick air of 1.5 bar, but no oxygen: it has to be made from water ice.", drone: "A flying drone in place of a rover: the thick air carries it (Dragonfly)." },
    },
    moon: { title: "Moon programme", steps: { rocket: "Rocket to the Moon", relay: "Relay round the Moon", rover: "Rover to the ice", base: "Moon base" } },
    mars: { title: "Mars programme", steps: { rocket: "Rocket to Mars", relay: "Relay round Mars", rover: "Rover to the ice", base: "Mars base" } },
    soon: { europa: ["Europa programme", "An orbiter and a lander that drills into the ice."], asteroid: ["Asteroid programme", "Find, deflect and mine asteroids."] },
  },
  de: {
    programmes: "Mission Control", free: "Freies Erkunden", sub: "Was du baust und bestehst, wird gespeichert und öffnet die nächste Stufe.", done: "geschafft", locked: "gesperrt",
    cargo: {
      head: "Frachtliste", there: "geliefert", need: "nötig", opt: "wahlweise", on: "in der Basis", off: "weggelassen", done: "geschafft", todo: "offen", kg: "kg",
      base: (kg) => `Die Basis mit Vorrat wiegt ${kg} kg.`,
      launches: (n, t) => `Es braucht ${n} Starts deiner Rakete (je ${t} t).`,
      noRocket: "Baue zuerst eine Rakete für dieses Programm: dann siehst du, wie viele Starts nötig sind.",
      example: "Beispiel-Basis, bis du deine eigene speicherst.", mine: "Aus deiner zuletzt gespeicherten Basis.",
      items: { crew: "Besatzung (Menschen)", rocket: "Rakete", relay: "Relais-Satellit", rover: "Rover", modules: "Wohnmodule", solar: "Solarpanele", battery: "Batterien", reactor: "Reaktor", mine: "Eis-Mine" },
    },
    load: {
      head: "Die nächsten Flüge beladen", build: "Rakete bauen", advice: (one, few) => `Empfehlung: Eine Rakete mit mindestens ${one} t Nutzlast schafft das in einem Start, mit ${few} t in drei Starts. Du hast noch keine gebaut: Baue sie in der Raketen-Werkstatt.`, small: (t, n, one, few) => `Deine Rakete (${t} t) braucht ${n} Starts. Empfehlung: ${few} t oder mehr für drei Starts, ${one} t für einen. Baue in der Raketen-Werkstatt eine größere.`, fine: (t) => `Deine Rakete (${t} t) passt gut zu dieser Fracht.`, which: "Welcher Rover", noRover: "Baue und speichere zuerst einen Rover in der Rover-Werkstatt: dann kannst du ihn hier wählen.", supply: "Vorrat (Essen, Wasser, Luft)", units: {"modules": "", "solar": "m²", "battery": "kWh", "reactor": "", "mine": "", "supply": "Tage"}, total: (kg, per, n) => `Fracht ${kg} kg · ${per} kg je Start · ${n} Starts`, go: "Mission starten", needRocket: "Baue zuerst eine Rakete für dieses Programm.", empty: "Wähle zuerst etwas zum Beladen.", sent: (n) => `Geliefert! ${n} Starts sind geflogen.`, full: "alles geliefert",
    },
    titan: {
      title: "Titanprogramm", sub: "Noch nicht baubar. Das braucht eine Basis dort:",
      needs: { flight: "Einen Flug von etwa 6 Jahren (Dragonfly: Start 2028, Ankunft 2034).", power: "Einen Reaktor oder RTG: Der Saturn ist 9,5-mal so weit von der Sonne weg, das Licht dort beträgt nur etwa 1 %.", cold: "Kälte: Der Boden hat etwa −179 °C.", air: "Dichte Luft von 1,5 bar, aber ohne Sauerstoff: Er muss aus Wassereis gemacht werden.", drone: "Eine Flugdrohne statt eines Rovers: Die dichte Luft trägt sie (Dragonfly)." },
    },
    moon: { title: "Mondprogramm", steps: { rocket: "Rakete zum Mond", relay: "Funkrelais am Mond", rover: "Rover zum Eis", base: "Mondbasis" } },
    mars: { title: "Marsprogramm", steps: { rocket: "Rakete zum Mars", relay: "Funkrelais am Mars", rover: "Rover zum Eis", base: "Marsbasis" } },
    soon: { europa: ["Europaprogramm", "Eine Umlaufsonde und ein Lander, der ins Eis bohrt."], asteroid: ["Asteroidenprogramm", "Asteroiden finden, ablenken und abbauen."] },
  },
  ja: {
    programmes: "ミッションコントロール", free: "自由に探検", sub: "作って合格したものは保存され、次の段階が開きます。", done: "達成", locked: "未開放",
    cargo: {
      head: "貨物リスト", there: "配達済み", need: "必須", opt: "任意", on: "基地に入れる", off: "入れない", done: "達成", todo: "未了", kg: "kg",
      base: (kg) => `備蓄を含めた基地の重さは${kg} kgです。`,
      launches: (n, t) => `あなたのロケット(1回${t} t)で${n}回の打ち上げが必要です。`,
      noRocket: "まずこの計画用のロケットを作りましょう。必要な打ち上げ回数が分かります。",
      example: "自分の基地を保存するまでは見本の基地です。", mine: "最後に保存した基地から。",
      items: { crew: "乗組員", rocket: "ロケット", relay: "中継衛星", rover: "探査車", modules: "居住モジュール", solar: "太陽電池パネル", battery: "バッテリー", reactor: "原子炉", mine: "氷の採掘機" },
    },
    load: {
      head: "次の飛行に積む", build: "ロケットを作る", advice: (one, few) => `おすすめ: 積載${one} t以上のロケットなら1回、${few} tなら3回で運べます。まだ作っていません。ロケット工房で作りましょう。`, small: (t, n, one, few) => `あなたのロケット(${t} t)では${n}回かかります。おすすめ: 3回なら${few} t以上、1回なら${one} t。ロケット工房でもっと大きいものを作りましょう。`, fine: (t) => `あなたのロケット(${t} t)はこの貨物に合っています。`, which: "どの探査車か", noRover: "まず探査車工房で探査車を作って保存すると、ここで選べます。", supply: "備蓄(食料・水・空気)", units: {"modules": "", "solar": "m²", "battery": "kWh", "reactor": "", "mine": "", "supply": "日"}, total: (kg, per, n) => `貨物${kg} kg · 1回${per} kg · ${n}回`, go: "ミッション開始", needRocket: "まずこの計画用のロケットを作りましょう。", empty: "積む物を選びましょう。", sent: (n) => `配達完了!${n}回飛びました。`, full: "すべて配達済み",
    },
    titan: {
      title: "タイタン計画", sub: "まだ作れません。基地に必要なもの:",
      needs: { flight: "約6年の飛行(ドラゴンフライ:2028年打ち上げ、2034年到着)。", power: "原子炉またはRTG:土星は太陽から9.5倍遠く、光は約1%しかありません。", cold: "寒さ:地表は約−179 ℃。", air: "1.5気圧の濃い大気。ただし酸素はなく、水の氷から作ります。", drone: "探査車の代わりに飛ぶドローン:濃い大気が支えます(ドラゴンフライ)。" },
    },
    moon: { title: "月面計画", steps: { rocket: "月へのロケット", relay: "月の中継衛星", rover: "氷へ向かう探査車", base: "月面基地" } },
    mars: { title: "火星計画", steps: { rocket: "火星へのロケット", relay: "火星の中継衛星", rover: "氷へ向かう探査車", base: "火星基地" } },
    soon: { europa: ["エウロパ計画", "周回機と、氷を掘る着陸機。"], asteroid: ["小惑星計画", "小惑星を見つけ、軌道を変え、採掘する。"] },
  },
  bg: {
    programmes: "Мисиен контрол", free: "Свободно изследване", sub: "Каквото построиш и издържи теста, се запазва и отваря следващата стъпка.", done: "готово", locked: "заключено",
    cargo: {
      head: "Списък на товара", there: "доставено", need: "нужно", opt: "по избор", on: "в базата", off: "пропуснато", done: "готово", todo: "предстои", kg: "kg",
      base: (kg) => `Базата със запасите тежи ${kg} kg.`,
      launches: (n, t) => `Трябват ${n} изстрелвания на твоята ракета (по ${t} t).`,
      noRocket: "Първо построй ракета за тази програма: тогава ще видиш колко изстрелвания трябват.",
      example: "Примерна база, докато запазиш своя.", mine: "От последната ти запазена база.",
      items: { crew: "Екипаж (хора)", rocket: "Ракета", relay: "Реле-спътник", rover: "Роувър", modules: "Жилищни модули", solar: "Слънчеви панели", battery: "Батерии", reactor: "Реактор", mine: "Мина за лед" },
    },
    load: {
      head: "Натовари следващите полети", build: "Построй ракета", advice: (one, few) => `Препоръка: ракета с поне ${one} t полезен товар го вдига с един старт, с ${few} t - с три. Още нямаш такава: построй я в работилницата за ракети.`, small: (t, n, one, few) => `Твоята ракета (${t} t) иска ${n} старта. Препоръка: ${few} t или повече за три старта, ${one} t за един. Построй по-голяма в работилницата за ракети.`, fine: (t) => `Твоята ракета (${t} t) пасва добре на този товар.`, which: "Кой роувър", noRover: "Първо построй и запази роувър в работилницата за роувъри: тогава ще го избереш тук.", supply: "Запаси (храна, вода, въздух)", units: {"modules": "", "solar": "m²", "battery": "kWh", "reactor": "", "mine": "", "supply": "дни"}, total: (kg, per, n) => `Товар ${kg} kg · ${per} kg на изстрелване · ${n} изстрелвания`, go: "Старт на мисията", needRocket: "Първо построй ракета за тази програма.", empty: "Първо избери какво да натовариш.", sent: (n) => `Доставено! Полетяха ${n} изстрелвания.`, full: "всичко е доставено",
    },
    titan: {
      title: "Програма Титан", sub: "Още не може да се построи. Това трябва на една база там:",
      needs: { flight: "Полет от около 6 години (Dragonfly: старт 2028, пристигане 2034).", power: "Реактор или РИТЕГ: Сатурн е 9,5 пъти по-далеч от Слънцето, светлината там е само около 1 %.", cold: "Студ: повърхността е около −179 °C.", air: "Гъст въздух от 1,5 bar, но без кислород: прави се от воден лед.", drone: "Летящ дрон вместо роувър: гъстият въздух го носи (Dragonfly)." },
    },
    moon: { title: "Лунна програма", steps: { rocket: "Ракета към Луната", relay: "Реле при Луната", rover: "Роувър към леда", base: "Лунна база" } },
    mars: { title: "Марсианска програма", steps: { rocket: "Ракета към Марс", relay: "Реле при Марс", rover: "Роувър към леда", base: "Марсианска база" } },
    soon: { europa: ["Програма Европа", "Орбитална сонда и спускаем апарат, който пробива леда."], asteroid: ["Програма Астероиди", "Откриване, отклоняване и добив от астероиди."] },
  },
};

const MENU_KEY = "sims-menu"; // which of the two sub-menus was open last
// the pictures of the two sub-menus: a rocket on its way to a moon, and a compass
const MENU_ART = [
  `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="35" cy="13" r="10" fill="#c9ced9"/><circle cx="32" cy="10" r="2.4" fill="#99a1b3"/><circle cx="39" cy="16" r="2" fill="#99a1b3"/><path d="M29 19Q14 23 12 37" stroke="#7fb8ff" stroke-width="2" stroke-dasharray="3 3" fill="none"/><g transform="rotate(42 17 29)"><path d="M17 16q6 6 6 15v7H11v-7q0-9 6-15z" fill="#f2f5fb"/><circle cx="17" cy="27" r="3" fill="#2f8cff"/><path d="M11 32l-5 8h5zM23 32l5 8h-5z" fill="#ff6b6b"/><path d="M13 39h8l-4 8z" fill="#ffb347"/></g></svg>`,
  `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#16305c" stroke="#8fd0ff" stroke-width="2.5"/><path d="M33 15l-6 12-12 6 6-12z" fill="#f2f5fb"/><path d="M33 15l-6 12-6-6z" fill="#ff6b6b"/><circle cx="24" cy="24" r="2.4" fill="#16305c"/><path d="M24 6v4M24 38v4M6 24h4M38 24h4" stroke="#8fd0ff" stroke-width="2" stroke-linecap="round"/></svg>`,
];

// the area: the list of the simulations. el and button are the helpers of universe.js; rerender draws the area again.
// how fast the height shrinks in the dive, as a share of itself per second (the same on the map and on the island)
const DIVE_RATE = 1.3;

export function simsArea({ lang, explorer, el, button, rerender, paths = [], openPath = null, diveTo = null, diveLeave = null }) {
  const tx = simsText(lang);
  const openSim = (id, quick, fromMap = false, rate = DIVE_RATE, link = {}) => {
    const sim = SIMS.find((x) => x.id === id);
    // closing a scene ends at the map, never back in this list (the panel was closed for the flight)
    const back = fromMap ? () => (diveLeave?.(), rerender()) : rerender;
    return import(sim.island[0]).then((m) => m[sim.island[1]](lang, simStore(explorer, sim.id), back, { quick, fromMap, rate, ...link }));
  };
  // First the map flies in an arc round the Earth and down into it, without a stop; while it is still falling at its speed, the picture of the
  // island melts in over it, and the camera of the island starts with the same speed (rate) and brakes gently.
  const visit = (sim) => {
    if (!diveTo || !sim.place) return openSim(sim.id, false);
    // the island is built first and waits hidden (the building is the heavy part); when it is ready the map starts its flight, and at the
    // height where the picture melts in the flight hands over (go): every island does it (rocket3d.js, workshop3d.js, station3d.js, moonbase3d.js)
    let go;
    const link = { go: new Promise((r) => (go = r)) };
    const built = new Promise((r) => (link.onReady = r));
    openSim(sim.id, false, true, DIVE_RATE, link);
    return Promise.race([built, new Promise((r) => setTimeout(r, 6000))]).then(() => diveTo(sim.place, DIVE_RATE).then(go));
  };
  registerHub(openSim); // the buttons inside the workshops switch from one to another through this
  setSaves(() => explorer.getState().sims ?? {});
  // while the island is built only the pressed thing stays, so it is seen that something happens
  const enter = (node, sim) => {
    const area = node.closest(".uni-area");
    area?.classList.add("sims-opening");
    node.classList.add("chosen");
    node.setAttribute("aria-busy", "true");
    Promise.resolve(visit(sim)).finally(() => {
      area?.classList.remove("sims-opening");
      node.classList.remove("chosen");
      node.removeAttribute("aria-busy");
    });
  };
  const plan = PROGRAMS[lang] ?? PROGRAMS.en;
  // two sub-menus, as the chapters of a workshop: the programmes and everything to explore freely
  const programmes = el("div", "sims-menu");
  const free = el("div", "sims-menu");
  programmes.append(el("p", "hint sims-intro", plan.sub));
  // one box per programme; the first one that is not finished stands open
  let openOne = true;
  for (const id of Object.keys(PROGRAMMES)) {
    const steps = progress(explorer.getState().sims, id);
    const count = steps.filter((x) => x.done).length;
    const box = el("details", "sims-plan");
    box.open = openOne && count < steps.length;
    if (box.open) openOne = false;
    const head = el("summary", "");
    head.append(el("strong", "", plan[id].title), el("small", "", `${count} / ${steps.length}`));
    box.append(head);
    steps.forEach((step, i) => {
      const row = el("button", `sims-step${step.done ? " done" : step.open ? " open" : " locked"}`);
      row.type = "button";
      row.disabled = !step.open;
      row.append(el("i", "", step.done ? "✓" : String(i + 1)), el("span", "", plan[id].steps[step.id]), el("small", "", step.done ? plan.done : step.open ? "›" : `🔒 ${plan.locked}`));
      row.addEventListener("click", () => {
        wantMission(step.mission);
        enter(row, SIMS.find((x) => x.id === step.sim));
      });
      box.append(row);
    });
    // the cargo list: what goes there, and how many launches carry it
    const cg = plan.cargo;
    const cargo = el("div", "sims-cargo");
    const drawCargo = () => {
      const m = manifest(explorer.getState().sims, id);
      cargo.replaceChildren();
      cargo.append(el("strong", "", cg.head));
      for (const it of m.items) {
        const row = el("p", `sims-cargo-row${it.step ? (it.done ? " done" : "") : it.optional && !it.on ? " off" : ""}`);
        const name = cg.items[it.id];
        const detail = it.step ? (it.id === "rocket" && it.qty ? `${it.qty.toLocaleString(lang)} t · ` : "") + (it.done ? `✓ ${cg.done}` : cg.todo) + (it.have && it.id !== "rocket" ? ` · 🚀 ${cg.there}` : "") : it.optional ? (it.on ? `${it.have ? "✓ " : ""}${cg.on} · ${Math.round(it.kg).toLocaleString(lang)} ${cg.kg}` : cg.off) : `${(it.have ?? 0).toLocaleString(lang)} / ${it.qty.toLocaleString(lang)}${it.unit ? " " + it.unit : ""} · ${Math.round(it.kg).toLocaleString(lang)} ${cg.kg}`;
        row.append(el("span", "", name), el("small", "", detail), el("em", "", it.optional ? cg.opt : cg.need));
        cargo.append(row);
      }
      cargo.append(el("p", "hint", cg.base(Math.round(m.baseKg).toLocaleString(lang))));
      cargo.append(el("p", "hint", m.launches ? cg.launches(m.launches.toLocaleString(lang), m.rocketT.toLocaleString(lang)) : cg.noRocket));
      cargo.append(el("p", "hint", m.designed ? cg.mine : cg.example));
    };
    drawCargo();
    box.append(cargo);
    // loading and sending: the amounts of every item go into the flights; the mission starts them, and what was loaded is delivered
    const ld = plan.load;
    const store = simStore(explorer, "control");
    const loadBox = el("div", "sims-cargo sims-load");
    let msg = "";
    const drawLoad = () => {
      drawCargo();
      const sims = explorer.getState().sims ?? {};
      const mf = manifest(sims, id);
      const have = sims.control?.delivered?.[id] ?? {};
      const designed = sims.moonbase?.[id === "mars" ? "lastMars" : "last"];
      const choices = roverChoices(sims);
      const chosen = choices.find((c) => c.id === sims.control?.roverPick?.[id]) ?? choices[0] ?? null;
      const pl = cargoPlan(designed, id, chosen);
      const loading = clampLoad(pl, have, sims.control?.loading?.[id]);
      const rocket = sims.rocket?.built?.[id];
      const shp = shipment(pl, loading, rocket, PROGRAMMES[id].cargo);
      loadBox.replaceChildren(el("strong", "", ld.head));
      const setLoad = (item, v) => ((msg = ""), store.set((c) => ((c.loading ??= {})[id] = { ...(c.loading[id] ?? {}), [item]: v })));
      for (const item of CARGO_ITEMS) {
        const max = room(pl, have, item);
        const row = el("div", "sims-load-row");
        const less = el("button", "sims-qty");
        less.type = "button";
        less.textContent = "−";
        const more = el("button", "sims-qty");
        more.type = "button";
        more.textContent = "+";
        less.disabled = loading[item] <= 0;
        more.disabled = loading[item] >= max;
        less.addEventListener("click", () => (setLoad(item, Math.max(0, loading[item] - pl[item].step)), drawLoad()));
        more.addEventListener("click", () => (setLoad(item, Math.min(max, loading[item] + pl[item].step)), drawLoad()));
        const unit = ld.units[item] ? ` ${ld.units[item]}` : "";
        let label = el("span", "", item === "supply" ? ld.supply : cg.items[item]);
        if (item === "rover") {
          // which rover: one of those that were built and saved in the rover workshop, chosen in the row itself
          if (choices.length) {
            label = el("select", "sims-pick");
            for (const c of choices) {
              const o = el("option", "", `${c.name} · ${c.kg.toLocaleString(lang)} ${cg.kg}`);
              o.value = c.id;
              o.selected = chosen?.id === c.id;
              label.append(o);
            }
            label.setAttribute("aria-label", ld.which);
            label.addEventListener("change", () => (store.set((c) => ((c.roverPick ??= {})[id] = label.value)), drawLoad()));
          } else label.textContent = `${cg.items.rover} · ${ld.noRover}`;
        }
        row.append(label, less, el("b", "", `${loading[item].toLocaleString(lang)}${unit}`), more, el("small", "", max === 0 && pl[item].need > 0 ? ld.full : `/ ${max.toLocaleString(lang)}${unit}`));
        if (pl[item].need > 0 || item === "supply") loadBox.append(row);
      }
      if (shp.perLaunchKg) loadBox.append(el("p", "hint", ld.total(Math.round(shp.kg).toLocaleString(lang), Math.round(shp.perLaunchKg).toLocaleString(lang), shp.launches.toLocaleString(lang))));
      else if (shp.kg <= 0) loadBox.append(el("p", "hint", ld.needRocket)); // with a load but no rocket the advice below says it
      // the rocket: what size would do, and the way to the rocket workshop when there is none or when it is small for this load
      const share = PROGRAMMES[id].cargo;
      const oneT = Math.ceil(shp.kg / share / 1000); // payload (t) of a rocket that carries it all in one launch
      const fewT = Math.ceil(shp.kg / share / 3000); // and in three
      const small = rocket && shp.launches > 3;
      if (shp.kg > 0 && (!rocket || small)) {
        loadBox.append(el("p", "hint sims-advice", rocket ? ld.small(rocket.payloadT.toLocaleString(lang), shp.launches.toLocaleString(lang), oneT.toLocaleString(lang), fewT.toLocaleString(lang)) : ld.advice(oneT.toLocaleString(lang), fewT.toLocaleString(lang))));
        const rstep = steps.find((s) => s.sim === "rocket");
        if (rstep) {
          const build = el("button", "sims-go sims-build");
          build.type = "button";
          build.textContent = ld.build;
          build.addEventListener("click", () => {
            wantMission(rstep.mission);
            enter(build, SIMS.find((x) => x.id === rstep.sim));
          });
          loadBox.append(build);
        }
      } else if (rocket && shp.kg > 0) loadBox.append(el("p", "hint sims-advice", ld.fine(rocket.payloadT.toLocaleString(lang))));
      const go = el("button", "sims-go");
      go.type = "button";
      go.textContent = ld.go;
      go.addEventListener("click", () => {
        if (!rocket) return void ((msg = ld.needRocket), drawLoad());
        if (shp.kg <= 0) return void ((msg = ld.empty), drawLoad());
        store.set((c) => {
          c.delivered ??= {};
          c.delivered[id] = addDelivered(c.delivered[id], loading);
          (c.loading ??= {})[id] = {};
        });
        msg = ld.sent(shp.launches.toLocaleString(lang));
        drawLoad();
      });
      const note = el("p", "hint sims-sent", msg);
      loadBox.append(go, note);
    };
    drawLoad();
    box.append(loadBox);
    programmes.append(box);
  }
  // Titan: not buildable yet, but the plan says what it will need
  const titan = el("details", "sims-plan");
  const th = el("summary", "");
  th.append(el("strong", "", plan.titan.title), el("small", "", `🔒 ${plan.locked}`));
  titan.append(th, el("p", "hint", plan.titan.sub));
  const tl = el("ul", "sims-titan");
  for (const k of TITAN_NEEDS) tl.append(el("li", "", plan.titan.needs[k]));
  titan.append(tl);
  programmes.append(titan);
  const later = el("div", "sims-list sims-later");
  for (const [name, sub] of Object.values(plan.soon)) {
    const card = el("button", "sims-card soon");
    card.type = "button";
    card.disabled = true;
    const text = el("span", "sims-card-text");
    text.append(el("strong", "", name), el("small", "", sub));
    card.append(text, el("span", "sims-card-tag", tx.soon));
    later.append(card);
  }
  programmes.append(later);
  for (const kind of Object.keys(tx.kinds)) {
    const list = el("div", "sims-list");
    for (const sim of SIMS.filter((s) => s.kind === kind)) {
      const [name, sub] = tx.names[sim.id];
      const card = el("button", `sims-card${sim.ready ? "" : " soon"}`);
      card.type = "button";
      card.disabled = !sim.ready;
      const text = el("span", "sims-card-text");
      text.append(el("strong", "", name), el("small", "", sub));
      const done = Object.keys(explorer.getState().sims?.[sim.id]?.done ?? {}).filter((k) => sim.id !== "moonbase" || k !== "mars").length;
      if (sim.ready && CHALLENGE_COUNT[sim.id]) text.append(el("small", "sims-card-count", tx.done(done, CHALLENGE_COUNT[sim.id])));
      card.append(text, el("span", "sims-card-tag", sim.ready ? "›" : tx.soon));
      if (sim.ready)
        // no page of its own: the card flies straight to the island, and closing it ends at the map
        card.addEventListener("click", () => enter(card, sim));
      list.append(card);
    }
    free.append(el("h3", "sims-kind", tx.kinds[kind]), list);
  }
  const bar = el("div", "ch-tabs sims-tabs");
  bar.setAttribute("role", "tablist");
  const menus = [programmes, free];
  const tabs = [plan.programmes, plan.free].map((name, i) => {
    const b = el("button", `ch-tab ch-${i + 1}`);
    b.type = "button";
    b.setAttribute("role", "tab");
    const art = el("span", "sims-tab-art");
    art.innerHTML = MENU_ART[i];
    b.append(art, el("span", "", name));
    b.addEventListener("click", () => {
      localStorage.setItem(MENU_KEY, String(i));
      show(i);
    });
    return b;
  });
  const show = (n) => {
    tabs.forEach((b, i) => b.setAttribute("aria-selected", String(i === n)));
    menus.forEach((menu, i) => menu.classList.toggle("ch-off", i !== n));
  };
  bar.append(...tabs);
  // down the list the small menu goes out of the way, with the first move up it is back
  let lastTop = 0;
  let seen = false;
  const onScroll = (ev) => {
    if (!bar.isConnected) {
      if (seen) document.removeEventListener("scroll", onScroll, true); // the list was drawn anew: this menu is gone
      return;
    }
    seen = true;
    const box = ev.target;
    if (!(box instanceof Element) || !box.contains(bar)) return;
    const top = box.scrollTop;
    bar.classList.toggle("away", top > lastTop && top > 60);
    lastTop = top;
  };
  document.addEventListener("scroll", onScroll, true);
  show(localStorage.getItem(MENU_KEY) === "1" ? 1 : 0);
  return [el("p", "hint sims-intro", tx.intro), bar, ...menus];
}
