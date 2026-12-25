// The simulations (the area "Simulations" of My Universe): a list of them as data, and the one that is open. A simulation is a module of its
// own, loaded only when it is opened (like the games of the learning paths). What a visitor builds is kept in the explorer's log under
// "sims" (explorer.js, localStorage "explorer"), so it goes to the account with the rest and is merged by state-merge.js (mergeSims).
// The plan behind it: docs/simulationen-konzept.md and docs/simulationen-phase1-bestandsaufnahme.md. Only Rocket Engineer exists so far;
// the others are listed as planned, so that the way ahead is visible, and are not clickable. Since then Satellite Designer and Mars Rover Engineer
// (satellitesim.js, roversim.js, with a 3D picture of their own, sim3d.js) have been added.

import { registerHub } from "./hub.js";
import { wantMission, setSaves, setFromControl } from "./workshop-kit.js";
import { starTotal, nextUnlock, unlockText } from "./unlocks.js";
import { DAY_MS, MINE_DAYS, power, running, fresh, repairByCrew, crewCan, deliverTo, addSupply, INCIDENTS, siteOf, addIce, cleanPanels, toggleBoost, serviceReactor, canObserve, observe, isNight, nightIn, restCrew, canRest, restLeft, REST_GAIN, toggleSaver, DUST_LOSS, SAVER_FACTOR, ICE_TRIP_DAYS, waterFarm, harvestFarm, farmGrowth, FARM_GROW_DAYS, FARM_WATER_DAYS, FARM_YIELD_DAYS, plantState, togglePlant, PLANT_MIN_STOCK } from "./basewatch-model.js";
import { startWatch } from "./basewatch.js";
import { MOON_MS, MARS_MS } from "./rocketsim.js";
import { progress, missions, PROGRAMMES, manifest, TITAN_NEEDS, CARGO_ITEMS, cargoPlan, roverChoices, rocketChoices, pickRocket, upsertRocketMission, removeMission, inventory, clampLoad, room, shipment, delivered as addDelivered, marsOpen, moonDepotKg, MARS_FUEL_KG, refuelNeedKg, canRefuel, takeFuel, marsDepotKg, MARS_HOME_KG, moonDry } from "./moonplan-model.js";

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
      rover: ["Rover Engineer", "A rover for the Moon and for Mars."],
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
      rover: ["Rover-Werkstatt", "Ein Rover für den Mond und den Mars."],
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
      rover: ["探査車の工房", "月と火星のための探査車。"],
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
      rover: ["Работилница за роувъри", "Роувър за Луната и за Марс."],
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

// where the player has put the parts of a base (moonbase3d.js: edit mode); saved with the rest of the control state
const layoutOf = (explorer, id) => ({
  layout: () => ({ ...(explorer.getState().sims?.control?.layout?.[id] ?? {}) }),
  saveLayout: (l) => simStore(explorer, "control").set((c) => { (c.layout ??= {})[id] = l; }),
});
// the propellant plant on a base, for its card in the scene of the base: how it runs, the depot, and the switch
const plantHook = (explorer, id) => ({
  minStock: PLANT_MIN_STOCK,
  state: () => {
    const sm = explorer.getState().sims;
    const bs = sm?.control?.base?.[id];
    return { ...plantState(bs, sm?.control?.delivered?.[id] ?? {}, siteOf(sm, id)), base: !!bs };
  },
  toggle: () => explorer.update((s) => { const bs = s.sims?.control?.base?.[id]; if (bs) s.sims.control.base[id] = togglePlant(bs); }),
});
const CHALLENGE_COUNT = { rocket: 8, satellite: 6, rover: 6, moonbase: 4, station: 4 };

// The two groups of the list: the programmes, step by step, and everything to explore freely.
// A programme that is not built yet stands there as "soon".
const PROGRAMS = {
  en: {
    programmes: "Mission Control", free: "Explore freely", sub: "What you build and pass is saved and opens the next step.", stage: { startGo: "Start ›", build: "Build", send: "Send", arriveMars: "On Mars", arrive: "On the Moon", arrived: "arrived", buildGo: "Build ›", sendGo: "Send ›" }, go: "Continue ›", done: "done", locked: "locked",
    cargo: {
      head: "Cargo list", there: "delivered", need: "needed", opt: "optional", on: "in the base", off: "left out", done: "done", todo: "to do", kg: "kg",
      base: (kg) => `The base with its supplies weighs ${kg} kg.`,
      launches: (n, t) => `It takes ${n} launches of your rocket (${t} t each).`,
      noRocket: "Build a rocket for this programme first: then you see how many launches it takes.",
      example: "Example base, until you save your own.", mine: "From your last saved base.",
      items: { crew: "Crew (people)", rocket: "Rocket", relay: "Relay satellite", rover: "Rover", modules: "Habitat modules", solar: "Solar panels", battery: "Batteries", reactor: "Reactor", mine: "Ice mine", ltv: "Moon car", greenhouse: "Greenhouse", telescope: "Radio telescope", plant: "Propellant plant" },
    },
    depot: {"tab": "Depot", "build": "Build", "load": "Load cargo", "built": "Built", "rockets": "Rockets", "rovers": "Rovers", "sats": "Satellites", "bases": "Base designs", "there": "On the Moon and Mars", "orbitOnly": "orbit only", "world": {"moon": "Moon", "mars": "Mars"}, "day": "Day", "noneBuilt": "Nothing saved yet. Build rockets, rovers and satellites in the workshops.", "noneThere": "Nothing has landed yet. Load cargo in mission control and start the mission."},
    load: {
      head: "Cargo & launch", own: { log: "History", head: "Own missions", world: { moon: "the Moon", mars: "Mars" }, title: (t, w) => `Rocket for ${w}: ${t} t`, goal: (kg, n, v) => `Cargo ${kg} kg in ${n} launches · needs ${v} m/s`, open: "Open", del: "Delete", sure: "Really delete?", done: "done", todo: "open" }, rocket: "Rocket", reach: {"moon": "reaches the Moon", "mars": "reaches Mars"}, away: (t) => `on its way back, free again in ${t}`, awayNote: "From the Moon back to the Earth. Then it can fly again.", noReach: "too weak for the way", noReachMsg: "This rocket does not have the speed for the way there: choose another one or build a stronger one.", build: "Build a rocket", advice: (one, few) => `Recommendation: a rocket with ${one} t payload or more (one launch), or ${few} t (three launches). None that fits yet.`, small: (t, n, one, few) => `Your rocket (${t} t) needs ${n} launches. Better: ${few} t or more (3 launches), ${one} t (1).`, fine: (t) => `Your rocket (${t} t) is a good fit for this load.`, which: "Which rover", noRover: "Build and save a rover in the rover workshop first: then you can choose it here.", supply: "Supplies (food, water, air)", units: {"modules": "", "solar": "m²", "battery": "kWh", "reactor": "", "mine": "", "supply": "days"}, total: (kg, per, n) => `Load ${kg} kg · ${per} kg per launch · ${n} launch${n === "1" ? "" : "es"}`, go: "Start mission", needRocket: "Build a rocket for this programme first.", empty: "Choose something to load first.", sent: (n) => (n === "1" ? "Delivered! The launch flew." : `Delivered! ${n} launches flew.`), full: "all delivered",
    },
    watch: {"head": "Reports from the base", "live": "Look at the base live", "quiet": "The base reports here as soon as a crew and a module are there.", "day": "Day", "energy": "Power", "air": "Air", "health": "Crew", "stock": "Stock", "days": "days", "crew": "Crew repairs it", "cost": "health", "flight": "Or send a flight with:", "load": "Load it", "toastp": {"moon": "Moon base", "mars": "Mars base"}, "was": "was", "how": {"crew": "repaired by the crew", "flight": "fixed by a flight", "emergency": "emergency operation, the crew recovered"}, "inc": {"dust": ["Moon dust on the panels", "Fine, sharp moon dust sticks to the panels with static charge, the power falls. (There is no wind on the Moon, so no storms.)"], "dustMars": ["Dust storm", "A real Mars dust storm: dust darkens the sky and covers the solar panels, the power falls."], "leak": ["Leak in a module", "A micrometeorite hit a module, air escapes."], "reactor": ["Reactor fault", "The reactor shuts down parts of the base."], "drill": ["Ice drill stuck", "The drill is jammed in the ice, the crew has to work."], "rover": ["Rover stuck", "The rover is stuck in soft dust."], "experiment": ["Experiment out of control", "A sample reacted and the equipment draws too much power."], "stock": ["Stock running low", "Food, water and air for only a few more days."]}},
    titan: {
      title: "Titan programme", sub: "Not buildable yet. This is what a base there will need:",
      needs: { flight: "A flight of about 6 years (Dragonfly: launch 2028, arrival 2034).", power: "A reactor or RTG: Saturn is 9.5 times as far from the Sun, the light there is only about 1 %.", cold: "Cold: the ground is about −179 °C.", air: "Thick air of 1.5 bar, but no oxygen: it has to be made from water ice.", drone: "A flying drone in place of a rover: the thick air carries it (Dragonfly)." },
    },
    moon: { title: "Moon programme", steps: { rocket: "Rocket to the Moon", relay: "Radio bridge to the far side", rover: "Ice hunter at the south pole", base: "Base camp Artemis", survey: "Choose the landing site", power: "Power plant for the lunar night", ice: "Ice mine", ltv: "Moon car for the crew", farm: "Greenhouse", scope: "Radio telescope on the far side", fuel: "Propellant from the Moon" }, real: { relay: "Like Queqiao (China, 2018): a satellite behind the Moon keeps the radio link to Earth open.", rover: "Like VIPER: a rover looks for water ice in craters that never see the Sun (LCROSS found it in 2009).", base: "Like NASA's Artemis Base Camp: habitat modules, power and an ice mine at the south pole.", survey: "Like LRO (NASA, since 2009): an orbiter maps the south pole, and you choose where the base stands.", power: "Like NASA's Fission Surface Power: a reactor gives power when the Sun is gone for 14 days.", ice: "Like NASA's ISRU experiments: ice becomes water, air to breathe and fuel.", ltv: "Like the Lunar Terrain Vehicle of Artemis: two astronauts drive far beyond the base.", farm: "Like the plant experiments on the ISS: fresh food and oxygen from your own harvest.", scope: "Like LuSEE-Night: behind the Moon it is radio-silent, ideal to listen to the early universe.", fuel: "Like NASA's plans to use what the Moon has (ISRU): water from the ice is split into hydrogen and oxygen, the propellant of rockets." }, mission: "MISSION" },
    mars: { title: "Mars programme", steps: { rocket: "Rocket to Mars", relay: "Relay round Mars", rover: "Rover to the ice", base: "Mars base" } },
    soon: { europa: ["Europa programme", "An orbiter and a lander that drills into the ice."], asteroid: ["Asteroid programme", "Find, deflect and mine asteroids."] },
  },
  de: {
    programmes: "Mission Control", free: "Freies Erkunden", sub: "Was du baust und bestehst, wird gespeichert und öffnet die nächste Stufe.", stage: { startGo: "Starten ›", build: "Bauen", send: "Senden", arriveMars: "Auf dem Mars", arrive: "Auf dem Mond", arrived: "angekommen", buildGo: "Bauen ›", sendGo: "Senden ›" }, go: "Weiter ›", done: "geschafft", locked: "gesperrt",
    cargo: {
      head: "Frachtliste", there: "geliefert", need: "nötig", opt: "wahlweise", on: "in der Basis", off: "weggelassen", done: "geschafft", todo: "offen", kg: "kg",
      base: (kg) => `Die Basis mit Vorrat wiegt ${kg} kg.`,
      launches: (n, t) => `Es braucht ${n} Starts deiner Rakete (je ${t} t).`,
      noRocket: "Baue zuerst eine Rakete für dieses Programm: dann siehst du, wie viele Starts nötig sind.",
      example: "Beispiel-Basis, bis du deine eigene speicherst.", mine: "Aus deiner zuletzt gespeicherten Basis.",
      items: { crew: "Besatzung (Menschen)", rocket: "Rakete", relay: "Relais-Satellit", rover: "Rover", modules: "Wohnmodule", solar: "Solarpanele", battery: "Batterien", reactor: "Reaktor", mine: "Eis-Mine", ltv: "Mondauto", greenhouse: "Gewächshaus", telescope: "Radioteleskop", plant: "Treibstoff-Anlage" },
    },
    depot: {"tab": "Lager", "build": "Bauen", "load": "Fracht laden", "built": "Gebaut", "rockets": "Raketen", "rovers": "Rover", "sats": "Satelliten", "bases": "Basis-Entwürfe", "there": "Auf Mond und Mars", "orbitOnly": "nur Orbit", "world": {"moon": "Mond", "mars": "Mars"}, "day": "Tag", "noneBuilt": "Noch nichts gespeichert. Baue Raketen, Rover und Satelliten in den Werkstätten.", "noneThere": "Noch ist nichts gelandet. Lade in Mission Control Fracht und starte die Mission."},
    load: {
      head: "Fracht & Start", own: { log: "Chronik", head: "Eigene Missionen", world: { moon: "den Mond", mars: "den Mars" }, title: (t, w) => `Rakete für ${w}: ${t} t`, goal: (kg, n, v) => `Fracht ${kg} kg in ${n} Starts · braucht ${v} m/s`, open: "Öffnen", del: "Löschen", sure: "Wirklich löschen?", done: "geschafft", todo: "offen" }, rocket: "Rakete", reach: {"moon": "reicht zum Mond", "mars": "reicht zum Mars"}, away: (t) => `ist auf dem Rückweg, wieder frei in ${t}`, awayNote: "Vom Mond zurück zur Erde. Danach kann sie wieder fliegen.", noReach: "zu schwach für den Weg", noReachMsg: "Diese Rakete hat nicht die Geschwindigkeit für den Weg: Wähle eine andere oder baue eine stärkere.", build: "Rakete bauen", advice: (one, few) => `Empfehlung: Rakete mit ${one} t Nutzlast oder mehr (1 Start), oder ${few} t (3 Starts). Noch keine passende.`, small: (t, n, one, few) => `Deine Rakete (${t} t) braucht ${n} Starts. Besser: ${few} t oder mehr (3 Starts), ${one} t (1).`, fine: (t) => `Deine Rakete (${t} t) passt gut zu dieser Fracht.`, which: "Welcher Rover", noRover: "Baue und speichere zuerst einen Rover in der Rover-Werkstatt: dann kannst du ihn hier wählen.", supply: "Vorrat (Essen, Wasser, Luft)", units: {"modules": "", "solar": "m²", "battery": "kWh", "reactor": "", "mine": "", "supply": "Tage"}, total: (kg, per, n) => `Fracht ${kg} kg · ${per} kg je Start · ${n} Start${n === "1" ? "" : "s"}`, go: "Mission starten", needRocket: "Baue zuerst eine Rakete für dieses Programm.", empty: "Wähle zuerst etwas zum Beladen.", sent: (n) => (n === "1" ? "Geliefert! Der Start ist geflogen." : `Geliefert! ${n} Starts sind geflogen.`), full: "alles geliefert",
    },
    watch: {"head": "Meldungen der Basis", "live": "Basis live ansehen", "quiet": "Die Basis meldet sich hier, sobald Besatzung und ein Modul dort sind.", "day": "Tag", "energy": "Strom", "air": "Luft", "health": "Crew", "stock": "Vorrat", "days": "Tage", "crew": "Besatzung repariert selbst", "cost": "Gesundheit", "flight": "Oder schicke einen Flug mit:", "load": "Laden", "toastp": {"moon": "Mondbasis", "mars": "Marsbasis"}, "was": "war", "how": {"crew": "von der Besatzung repariert", "flight": "per Flug behoben", "emergency": "Notbetrieb, die Besatzung hat sich erholt"}, "inc": {"dust": ["Mondstaub auf den Panelen", "Feiner, scharfkantiger Mondstaub klebt durch statische Aufladung an den Panelen, der Strom sinkt. (Auf dem Mond gibt es keinen Wind, also keine Stürme.)"], "dustMars": ["Staubsturm", "Ein echter Mars-Staubsturm: Staub verdunkelt den Himmel und legt sich auf die Solarpanele, der Strom sinkt."], "leak": ["Leck in einem Modul", "Ein Mikrometeorit hat ein Modul getroffen, Luft entweicht."], "reactor": ["Reaktorstörung", "Der Reaktor schaltet Teile der Basis ab."], "drill": ["Eisbohrer festgefahren", "Der Bohrer klemmt im Eis, die Besatzung muss ran."], "rover": ["Rover steckt fest", "Der Rover steckt im weichen Staub."], "experiment": ["Experiment gerät außer Kontrolle", "Eine Probe hat reagiert, die Geräte ziehen zu viel Strom."], "stock": ["Vorrat wird knapp", "Essen, Wasser und Luft reichen nur noch wenige Tage."]}},
    titan: {
      title: "Titanprogramm", sub: "Noch nicht baubar. Das braucht eine Basis dort:",
      needs: { flight: "Einen Flug von etwa 6 Jahren (Dragonfly: Start 2028, Ankunft 2034).", power: "Einen Reaktor oder RTG: Der Saturn ist 9,5-mal so weit von der Sonne weg, das Licht dort beträgt nur etwa 1 %.", cold: "Kälte: Der Boden hat etwa −179 °C.", air: "Dichte Luft von 1,5 bar, aber ohne Sauerstoff: Er muss aus Wassereis gemacht werden.", drone: "Eine Flugdrohne statt eines Rovers: Die dichte Luft trägt sie (Dragonfly)." },
    },
    moon: { title: "Mondprogramm", steps: { rocket: "Rakete zum Mond", relay: "Funkbrücke zur Rückseite", rover: "Eisjäger am Südpol", base: "Basislager Artemis", survey: "Landeplatz erkunden", power: "Kraftwerk für die Mondnacht", ice: "Eis-Mine", ltv: "Mondauto für die Besatzung", farm: "Gewächshaus", scope: "Radioteleskop auf der Rückseite", fuel: "Treibstoff vom Mond" }, real: { relay: "Wie Queqiao (China, 2018): Ein Satellit hinter dem Mond hält den Funk zur Erde offen.", rover: "Wie VIPER: Ein Rover sucht Wassereis in Kratern, die nie Sonne sehen (LCROSS fand es 2009).", base: "Wie NASAs Artemis Base Camp: Wohnmodule, Strom und eine Eis-Mine am Südpol.", survey: "Wie LRO (NASA, seit 2009): Ein Orbiter kartiert den Südpol, und du wählst, wo die Basis steht.", power: "Wie NASAs Fission Surface Power: Ein Reaktor liefert Strom, wenn 14 Tage keine Sonne scheint.", ice: "Wie die ISRU-Versuche der NASA: Aus Eis werden Wasser, Atemluft und Treibstoff.", ltv: "Wie das Lunar Terrain Vehicle von Artemis: Zwei Astronauten fahren weit über die Basis hinaus.", farm: "Wie die Pflanzen-Versuche auf der ISS: Frisches Essen und Sauerstoff aus eigener Ernte.", scope: "Wie LuSEE-Night: Hinter dem Mond herrscht Funkstille, ideal zum Lauschen ins frühe Universum.", fuel: "Wie NASAs Pläne, Rohstoffe des Mondes zu nutzen (ISRU): Wasser aus dem Eis wird in Wasserstoff und Sauerstoff gespalten, den Treibstoff der Raketen." }, mission: "MISSION" },
    mars: { title: "Marsprogramm", steps: { rocket: "Rakete zum Mars", relay: "Funkrelais am Mars", rover: "Rover zum Eis", base: "Marsbasis" } },
    soon: { europa: ["Europaprogramm", "Eine Umlaufsonde und ein Lander, der ins Eis bohrt."], asteroid: ["Asteroidenprogramm", "Asteroiden finden, ablenken und abbauen."] },
  },
  ja: {
    programmes: "ミッションコントロール", free: "自由に探検", sub: "作って合格したものは保存され、次の段階が開きます。", stage: { startGo: "開始 ›", build: "製作", send: "打ち上げ", arriveMars: "火星に到着", arrive: "月面に到着", arrived: "到着済み", buildGo: "作る ›", sendGo: "送る ›" }, go: "進む ›", done: "達成", locked: "未開放",
    cargo: {
      head: "貨物リスト", there: "配達済み", need: "必須", opt: "任意", on: "基地に入れる", off: "入れない", done: "達成", todo: "未了", kg: "kg",
      base: (kg) => `備蓄を含めた基地の重さは${kg} kgです。`,
      launches: (n, t) => `あなたのロケット(1回${t} t)で${n}回の打ち上げが必要です。`,
      noRocket: "まずこの計画用のロケットを作りましょう。必要な打ち上げ回数が分かります。",
      example: "自分の基地を保存するまでは見本の基地です。", mine: "最後に保存した基地から。",
      items: { crew: "乗組員", rocket: "ロケット", relay: "中継衛星", rover: "探査車", modules: "居住モジュール", solar: "太陽電池パネル", battery: "バッテリー", reactor: "原子炉", mine: "氷の採掘機", ltv: "月面車", greenhouse: "温室", telescope: "電波望遠鏡", plant: "推進剤プラント" },
    },
    depot: {"tab": "倉庫", "build": "作る", "load": "貨物を積む", "built": "作ったもの", "rockets": "ロケット", "rovers": "探査車", "sats": "衛星", "bases": "基地の設計", "there": "月と火星", "orbitOnly": "軌道まで", "world": {"moon": "月", "mars": "火星"}, "day": "日目", "noneBuilt": "まだ保存されたものはありません。工房でロケット・探査車・衛星を作りましょう。", "noneThere": "まだ何も着陸していません。ミッションコントロールで貨物を積んで開始しましょう。"},
    load: {
      head: "貨物と打ち上げ", own: { log: "履歴", head: "自分のミッション", world: { moon: "月", mars: "火星" }, title: (t, w) => `${w}行きロケット: ${t} t`, goal: (kg, n, v) => `貨物${kg} kgを${n}回で · ${v} m/s が必要`, open: "開く", del: "削除", sure: "本当に削除?", done: "達成", todo: "未達成" }, rocket: "ロケット", reach: {"moon": "月に届く", "mars": "火星に届く"}, away: (t) => `帰還中、あと${t}で再び使えます`, awayNote: "月から地球へ戻っています。戻ればまた飛べます。", noReach: "速度が足りない", noReachMsg: "このロケットは目的地までの速度が足りません。別のものを選ぶか、強いものを作りましょう。", build: "ロケットを作る", advice: (one, few) => `おすすめ: 積載${one} t以上(1回)、または${few} t(3回)。まだ合うものがありません。`, small: (t, n, one, few) => `あなたのロケット(${t} t)では${n}回かかります。おすすめ: 3回なら${few} t以上、1回なら${one} t。ロケット工房でもっと大きいものを作りましょう。`, fine: (t) => `あなたのロケット(${t} t)はこの貨物に合っています。`, which: "どの探査車か", noRover: "まず探査車工房で探査車を作って保存すると、ここで選べます。", supply: "備蓄(食料・水・空気)", units: {"modules": "", "solar": "m²", "battery": "kWh", "reactor": "", "mine": "", "supply": "日"}, total: (kg, per, n) => `貨物${kg} kg · 1回${per} kg · ${n}回`, go: "ミッション開始", needRocket: "まずこの計画用のロケットを作りましょう。", empty: "積む物を選びましょう。", sent: (n) => `配達完了!${n}回飛びました。`, full: "すべて配達済み",
    },
    watch: {"head": "基地からの報告", "live": "基地をライブで見る", "quiet": "乗組員とモジュールが着くと、基地がここに報告します。", "day": "日目", "energy": "電力", "air": "空気", "health": "乗組員", "stock": "備蓄", "days": "日", "crew": "乗組員が自分で直す", "cost": "体力", "flight": "または次の貨物を送る:", "load": "積む", "toastp": {"moon": "月基地", "mars": "火星基地"}, "was": "", "how": {"crew": "乗組員が修理", "flight": "貨物便で解決", "emergency": "非常運転、乗組員は回復"}, "inc": {"dust": ["パネルの月の塵", "細かく鋭い月の塵が静電気でパネルに付着し、電力が下がります。(月には風がないので嵐はありません。)"], "dustMars": ["砂嵐", "本物の火星の砂嵐です。空が暗くなり、パネルに砂がつき、電力が下がります。"], "leak": ["モジュールの漏れ", "微小隕石が当たり、空気が漏れています。"], "reactor": ["原子炉の故障", "原子炉が基地の一部を止めました。"], "drill": ["氷掘削機が詰まる", "掘削機が氷に挟まり、乗組員の作業が必要です。"], "rover": ["探査車が動けない", "探査車が柔らかい砂に埋まりました。"], "experiment": ["実験の暴走", "試料が反応し、機器が電力を使いすぎています。"], "stock": ["備蓄が少ない", "食料・水・空気があと数日分です。"]}},
    titan: {
      title: "タイタン計画", sub: "まだ作れません。基地に必要なもの:",
      needs: { flight: "約6年の飛行(ドラゴンフライ:2028年打ち上げ、2034年到着)。", power: "原子炉またはRTG:土星は太陽から9.5倍遠く、光は約1%しかありません。", cold: "寒さ:地表は約−179 ℃。", air: "1.5気圧の濃い大気。ただし酸素はなく、水の氷から作ります。", drone: "探査車の代わりに飛ぶドローン:濃い大気が支えます(ドラゴンフライ)。" },
    },
    moon: { title: "月面計画", steps: { rocket: "月へのロケット", relay: "裏側への通信ブリッジ", rover: "南極の氷ハンター", base: "アルテミス・ベースキャンプ", survey: "着陸地点をえらぶ", power: "月の夜のための発電所", ice: "氷の採掘場", ltv: "乗組員のための月面車", farm: "温室", scope: "裏側の電波望遠鏡", fuel: "月の推進剤" }, real: { relay: "嫦娥の鵲橋（2018年）のように、月の裏側に置いた衛星が地球との通信をつなぎます。", rover: "VIPERのように、太陽の当たらないクレーターで水の氷を探します（2009年にLCROSSが確認）。", base: "NASAのアルテミス・ベースキャンプのように、居住モジュール、電力、氷の採掘を南極に置きます。", survey: "NASAのLRO（2009年から）のように、周回機が南極を地図にし、基地の場所をあなたが選びます。", power: "NASAの月面核分裂発電のように、14日間太陽がなくても電気をつくります。", ice: "NASAのISRU実験のように、氷から水、空気、燃料をつくります。", ltv: "アルテミスの月面車のように、2人の宇宙飛行士が基地の遠くまで走ります。", farm: "ISSの植物実験のように、自分たちの収穫で新鮮な食べ物と酸素を得ます。", scope: "LuSEE-Nightのように、月の裏側は電波が静かで、初期宇宙を聞くのに最適です。", fuel: "NASAの月の資源利用(ISRU)計画のように:氷の水を水素と酸素に分け、ロケットの推進剤にします。" }, mission: "ミッション" },
    mars: { title: "火星計画", steps: { rocket: "火星へのロケット", relay: "火星の中継衛星", rover: "氷へ向かう探査車", base: "火星基地" } },
    soon: { europa: ["エウロパ計画", "周回機と、氷を掘る着陸機。"], asteroid: ["小惑星計画", "小惑星を見つけ、軌道を変え、採掘する。"] },
  },
  bg: {
    programmes: "Мисиен контрол", free: "Свободно изследване", sub: "Каквото построиш и издържи теста, се запазва и отваря следващата стъпка.", stage: { startGo: "Старт ›", build: "Строене", send: "Изпращане", arriveMars: "На Марс", arrive: "На Луната", arrived: "пристигнал", buildGo: "Строй ›", sendGo: "Изпрати ›" }, go: "Напред ›", done: "готово", locked: "заключено",
    cargo: {
      head: "Списък на товара", there: "доставено", need: "нужно", opt: "по избор", on: "в базата", off: "пропуснато", done: "готово", todo: "предстои", kg: "kg",
      base: (kg) => `Базата със запасите тежи ${kg} kg.`,
      launches: (n, t) => `Трябват ${n} изстрелвания на твоята ракета (по ${t} t).`,
      noRocket: "Първо построй ракета за тази програма: тогава ще видиш колко изстрелвания трябват.",
      example: "Примерна база, докато запазиш своя.", mine: "От последната ти запазена база.",
      items: { crew: "Екипаж (хора)", rocket: "Ракета", relay: "Реле-спътник", rover: "Роувър", modules: "Жилищни модули", solar: "Слънчеви панели", battery: "Батерии", reactor: "Реактор", mine: "Мина за лед", ltv: "Лунна кола", greenhouse: "Оранжерия", telescope: "Радиотелескоп", plant: "Инсталация за гориво" },
    },
    depot: {"tab": "Склад", "build": "Построй", "load": "Натовари", "built": "Построено", "rockets": "Ракети", "rovers": "Роувъри", "sats": "Спътници", "bases": "Проекти на бази", "there": "На Луната и Марс", "orbitOnly": "само орбита", "world": {"moon": "Луната", "mars": "Марс"}, "day": "Ден", "noneBuilt": "Още няма запазено. Построй ракети, роувъри и спътници в работилниците.", "noneThere": "Още нищо не е кацнало. Натовари товар в мисиен контрол и стартирай мисията."},
    load: {
      head: "Товар и старт", own: { log: "Хроника", head: "Мои мисии", world: { moon: "Луната", mars: "Марс" }, title: (t, w) => `Ракета за ${w}: ${t} t`, goal: (kg, n, v) => `Товар ${kg} kg с ${n} изстрелвания · иска ${v} m/s`, open: "Отвори", del: "Изтрий", sure: "Наистина ли?", done: "изпълнена", todo: "отворена" }, rocket: "Ракета", reach: {"moon": "стига до Луната", "mars": "стига до Марс"}, away: (t) => `на връщане, свободна след ${t}`, awayNote: "От Луната обратно към Земята. После пак може да лети.", noReach: "твърде слаба за пътя", noReachMsg: "Тази ракета няма скорост за пътя дотам: избери друга или построй по-силна.", build: "Построй ракета", advice: (one, few) => `Препоръка: ракета с ${one} t или повече (1 старт), или ${few} t (3 старта). Още няма подходяща.`, small: (t, n, one, few) => `Твоята ракета (${t} t) иска ${n} старта. Препоръка: ${few} t или повече за три старта, ${one} t за един. Построй по-голяма в работилницата за ракети.`, fine: (t) => `Твоята ракета (${t} t) пасва добре на този товар.`, which: "Кой роувър", noRover: "Първо построй и запази роувър в работилницата за роувъри: тогава ще го избереш тук.", supply: "Запаси (храна, вода, въздух)", units: {"modules": "", "solar": "m²", "battery": "kWh", "reactor": "", "mine": "", "supply": "дни"}, total: (kg, per, n) => `Товар ${kg} kg · ${per} kg на изстрелване · ${n} ${n === "1" ? "изстрелване" : "изстрелвания"}`, go: "Старт на мисията", needRocket: "Първо построй ракета за тази програма.", empty: "Първо избери какво да натовариш.", sent: (n) => (n === "1" ? "Доставено! Изстрелването полетя." : `Доставено! Полетяха ${n} изстрелвания.`), full: "всичко е доставено",
    },
    watch: {"head": "Съобщения от базата", "live": "Виж базата на живо", "quiet": "Базата докладва тук, щом има екипаж и модул.", "day": "Ден", "energy": "Ток", "air": "Въздух", "health": "Екипаж", "stock": "Запас", "days": "дни", "crew": "Екипажът го поправя", "cost": "здраве", "flight": "Или изпрати полет с:", "load": "Натовари", "toastp": {"moon": "Лунна база", "mars": "Марсианска база"}, "was": "", "how": {"crew": "поправено от екипажа", "flight": "решено с полет", "emergency": "авариен режим, екипажът се възстанови"}, "inc": {"dust": ["Лунен прах върху панелите", "Ситен, остър лунен прах залепва статично по панелите, токът пада. (На Луната няма вятър, затова няма бури.)"], "dustMars": ["Прашна буря", "Истинска марсианска прашна буря: небето потъмнява, панелите се покриват, токът пада."], "leak": ["Теч в модул", "Микрометеорит удари модул, въздухът изтича."], "reactor": ["Авария на реактора", "Реакторът спира части от базата."], "drill": ["Заседнал леден бургия", "Бургията е заклещена в леда, екипажът трябва да действа."], "rover": ["Роувърът заседна", "Роувърът е затънал в мек прах."], "experiment": ["Експеримент извън контрол", "Проба реагира и уредите дърпат твърде много ток."], "stock": ["Запасът свършва", "Храна, вода и въздух за още няколко дни."]}},
    titan: {
      title: "Програма Титан", sub: "Още не може да се построи. Това трябва на една база там:",
      needs: { flight: "Полет от около 6 години (Dragonfly: старт 2028, пристигане 2034).", power: "Реактор или РИТЕГ: Сатурн е 9,5 пъти по-далеч от Слънцето, светлината там е само около 1 %.", cold: "Студ: повърхността е около −179 °C.", air: "Гъст въздух от 1,5 bar, но без кислород: прави се от воден лед.", drone: "Летящ дрон вместо роувър: гъстият въздух го носи (Dragonfly)." },
    },
    moon: { title: "Лунна програма", steps: { rocket: "Ракета към Луната", relay: "Радиомост към обратната страна", rover: "Ловец на лед на южния полюс", base: "Базов лагер Артемида", survey: "Избор на място за кацане", power: "Електроцентрала за лунната нощ", ice: "Ледена мина", ltv: "Лунна кола за екипажа", farm: "Оранжерия", scope: "Радиотелескоп на обратната страна", fuel: "Гориво от Луната" }, real: { relay: "Като Цюецяо (Китай, 2018): спътник зад Луната поддържа връзката със Земята.", rover: "Като VIPER: роувър търси воден лед в кратери, които никога не виждат Слънцето (LCROSS го откри през 2009).", base: "Като Artemis Base Camp на НАСА: жилищни модули, ток и ледена мина на южния полюс.", survey: "Като LRO (НАСА, от 2009): орбитър картографира южния полюс, а ти избираш къде да е базата.", power: "Като Fission Surface Power на НАСА: реактор дава ток, когато 14 дни няма Слънце.", ice: "Като ISRU опитите на НАСА: от леда стават вода, въздух и гориво.", ltv: "Като Lunar Terrain Vehicle на Артемида: двама астронавти пътуват далеч от базата.", farm: "Като опитите с растения на МКС: пресна храна и кислород от собствена реколта.", scope: "Като LuSEE-Night: зад Луната е радиотишина, идеално за слушане на ранната Вселена.", fuel: "Като плановете на НАСА да използва ресурсите на Луната (ISRU): водата от леда се разделя на водород и кислород, горивото на ракетите." }, mission: "МИСИЯ" },
    mars: { title: "Марсианска програма", steps: { rocket: "Ракета към Марс", relay: "Реле при Марс", rover: "Роувър към леда", base: "Марсианска база" } },
    soon: { europa: ["Програма Европа", "Орбитална сонда и спускаем апарат, който пробива леда."], asteroid: ["Програма Астероиди", "Откриване, отклоняване и добив от астероиди."] },
  },
};

const MENU_KEY = "sims-tab"; // which of the two sub-menus was open last
// the pictures of the two sub-menus: a rocket on its way to a moon, and a compass
const MENU_ART = [
  `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="35" cy="13" r="10" fill="#c9ced9"/><circle cx="32" cy="10" r="2.4" fill="#99a1b3"/><circle cx="39" cy="16" r="2" fill="#99a1b3"/><path d="M29 19Q14 23 12 37" stroke="#7fb8ff" stroke-width="2" stroke-dasharray="3 3" fill="none"/><g transform="rotate(42 17 29)"><path d="M17 16q6 6 6 15v7H11v-7q0-9 6-15z" fill="#f2f5fb"/><circle cx="17" cy="27" r="3" fill="#2f8cff"/><path d="M11 32l-5 8h5zM23 32l5 8h-5z" fill="#ff6b6b"/><path d="M13 39h8l-4 8z" fill="#ffb347"/></g></svg>`,
  `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M5 39h38" stroke="#8fd0ff" stroke-width="2.5" stroke-linecap="round"/><path d="M9 39a15 15 0 0 1 30 0z" fill="#2d4a7a" stroke="#8fd0ff" stroke-width="2"/><path d="M17 39v-6h6v6" fill="#16305c" stroke="#8fd0ff" stroke-width="1.6"/><circle cx="30" cy="31" r="2.5" fill="#ffd27a"/><path d="M33 17l5-8M38 9l3 2" stroke="#c9ced9" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="16" width="36" height="26" rx="3" fill="#2d4a7a" stroke="#8fd0ff" stroke-width="2.2"/><path d="M4 18L24 6l20 12" fill="#3d63a0" stroke="#8fd0ff" stroke-width="2.2" stroke-linejoin="round"/><rect x="16" y="26" width="16" height="16" fill="#16305c" stroke="#8fd0ff" stroke-width="1.8"/><path d="M16 34h16M24 26v16" stroke="#8fd0ff" stroke-width="1.6"/></svg>`,
  `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#16305c" stroke="#8fd0ff" stroke-width="2.5"/><path d="M33 15l-6 12-12 6 6-12z" fill="#f2f5fb"/><path d="M33 15l-6 12-6-6z" fill="#ff6b6b"/><circle cx="24" cy="24" r="2.4" fill="#16305c"/><path d="M24 6v4M24 38v4M6 24h4M38 24h4" stroke="#8fd0ff" stroke-width="2" stroke-linecap="round"/></svg>`,
];

// the area: the list of the simulations. el and button are the helpers of universe.js; rerender draws the area again.
// how fast the height shrinks in the dive, as a share of itself per second (the same on the map and on the island)
const DIVE_RATE = 1.3;

// ---- the depot: what has been built and what stands out there; only a view of what is saved (mission control and the workshops write it)
// Mission Control as a road in chapters: one card says what is next, the chapters hold the steps (only the one that is going on stands open)
const FLOW = {
  en: { depot: (a, b) => `Depot ${a} / ${b} kg of propellant`, marsGo: "To the Mars programme ›", marsHint: "When the propellant plant has filled the depot, Mars opens.", marsOpen: "The Mars programme is open", more: "Get the missing stars", next: "Next goal", chapter: "Chapter", done: "All goals reached", mars: "Leap to Mars", low: { power: "Not enough power", supply: "Supplies running low" }, chap: { contact: "First contact", foothold: "Gaining a foothold", survive: "Survive", life: "Life", research: "Research", leap: "Springboard" } },
  de: { depot: (a, b) => `Depot ${a} / ${b} kg Treibstoff`, marsGo: "Zum Marsprogramm ›", marsHint: "Hat die Treibstoff-Anlage das Depot gefüllt, öffnet sich der Mars.", marsOpen: "Das Marsprogramm ist offen", more: "Fehlende Sterne holen", next: "Nächstes Ziel", chapter: "Kapitel", done: "Alle Ziele erreicht", mars: "Sprung zum Mars", low: { power: "Zu wenig Strom", supply: "Vorräte werden knapp" }, chap: { contact: "Erster Kontakt", foothold: "Fuß fassen", survive: "Überleben", life: "Leben", research: "Forschung", leap: "Sprungbrett" } },
  ja: { depot: (a, b) => `貯蔵庫 ${a} / ${b} kg の推進剤`, marsGo: "火星計画へ ›", marsHint: "推進剤プラントが貯蔵庫を満たすと、火星が開きます。", marsOpen: "火星計画が開きました", more: "足りない星を集める", next: "次の目標", chapter: "章", done: "すべての目標を達成", mars: "火星へ", low: { power: "電力が足りません", supply: "備蓄が残りわずか" }, chap: { contact: "ファーストコンタクト", foothold: "足がかり", survive: "生き延びる", life: "暮らし", research: "研究", leap: "踏み台" } },
  bg: { depot: (a, b) => `Депо ${a} / ${b} kg гориво`, marsGo: "Към програмата за Марс ›", marsHint: "Когато инсталацията напълни депото, Марс се отваря.", marsOpen: "Програмата за Марс е отворена", more: "Събери липсващите звезди", next: "Следваща цел", chapter: "Глава", done: "Всички цели са постигнати", mars: "Скок към Марс", low: { power: "Не достига ток", supply: "Запасите свършват" }, chap: { contact: "Първи контакт", foothold: "Опора", survive: "Оцеляване", life: "Живот", research: "Наука", leap: "Трамплин" } },
};
// which base it is: the world and the landing site chosen by the orbiter (names as in surveyscene.js); later there will be more than one base
const BASE_AT = {
  en: { open: "open: build it in Mission Control", mars: "Mars", titan: "Titan", locked: "locked", bases: { mars: "Mars base", titan: "Titan base" }, moon: "Moon", none: "landing site not chosen yet", sites: { shackleton: "Shackleton crater rim", malapert: "Malapert massif", mare: "Mare Tranquillitatis" } },
  de: { open: "offen: im Mission Control aufbauen", mars: "Mars", titan: "Titan", locked: "gesperrt", bases: { mars: "Marsbasis", titan: "Titanbasis" }, moon: "Mond", none: "Landeplatz noch nicht gewählt", sites: { shackleton: "Rand des Shackleton-Kraters", malapert: "Malapert-Berg", mare: "Mare Tranquillitatis" } },
  ja: { open: "開放: ミッションコントロールで建設", mars: "火星", titan: "タイタン", locked: "ロック中", bases: { mars: "火星基地", titan: "タイタン基地" }, moon: "月", none: "着陸地点はまだ未定", sites: { shackleton: "シャクルトン・クレーターの縁", malapert: "マラパート山", mare: "静かの海" } },
  bg: { open: "отворено: строи в Mission Control", mars: "Марс", titan: "Титан", locked: "заключено", bases: { mars: "Марсианска база", titan: "База на Титан" }, moon: "Луната", none: "мястото за кацане още не е избрано", sites: { shackleton: "Ръбът на кратер Шакълтън", malapert: "Връх Малапърт", mare: "Море на спокойствието" } },
};
// the texts of the Mars programme (the steps that the Moon does not have, the facts, the stories over the live base, the stop at the Moon depot)
const MARS_TX = {
  en: {
    steps: { rocket: "Rocket with a stop at the Moon", survey: "Choose the landing site", power: "Power for the dust storms", oxygen: "Oxygen from the Mars air", ice: "Ice mine", ltv: "Pressurised rover", farm: "Greenhouse", fuel: "Methane for the way home" },
    real: { rocket: "It fills its tanks at the depot of the Moon base: propellant from the ice of the Moon, as the plans for filling stations in space foresee.", relay: "Like the Mars Reconnaissance Orbiter (NASA, since 2006): it passes most of what the rovers send on to the Earth.", survey: "Like the HiRISE camera of that orbiter: it sees details the size of a table, and you choose where the base will stand.", rover: "Like Perseverance (NASA, 2021): a rover checks rocks and ground before people come.", base: "Like the plans for a first base on Mars: modules, power, shelter from radiation. A radio call to the Earth takes 3 to 22 minutes.", power: "Like NASA's Fission Surface Power: a reactor runs on, when a dust storm darkens the sky for weeks (in 2018 one ended the rover Opportunity).", oxygen: "Like MOXIE on Perseverance (2021 to 2023): it made real oxygen on Mars from the carbon dioxide of the air.", ice: "Like the radar of the Mars Reconnaissance Orbiter: it found ice under the plains of the north. A mine digs it out: water to drink.", ltv: "Like the plans for a pressurised rover: the crew drives in shirtsleeves, many kilometres from the base.", farm: "Like the greenhouses planned for Mars: fresh food from its own harvest, under glass against the cold.", fuel: "Like SpaceX's plan for Starship: carbon dioxide from the air and water from the ice become methane and oxygen (Sabatier), the propellant of the Raptor." },
    sites: { jezero: "Jezero crater", utopia: "Utopia Planitia", arcadia: "Arcadia Planitia" },
    items: { oxygen: "Oxygen plant", ltv: "Pressurised rover", plant: "Methane plant" },
    home: (a, b) => `Way home: depot ${a} / ${b} kg of methane and oxygen`,
    homeHint: "The methane plant fills the depot of the Mars base. When it is full, the crew can fly home.",
    doneDry: "The Mars programme is done: the base lives in Jezero crater. (There is no ice here: the propellant for the way home has to come from the Earth.)",
    chap: "Way home",
    done: "The Mars programme is done: the base lives on Mars, and the propellant for the way home is there.",
    refuel: (need, have) => `⛽ Stop at the Moon depot: ${need} kg of propellant (the depot holds ${have} kg)`,
    short: "Too little propellant in the Moon depot. Let the propellant plant on the Moon run: it fills the depot every day.",
    caption: "On to Mars, with a stop at the Moon depot …",
    stories: {
      relay: { k: "MARS · MISSION 2", t: "The relay at Mars", l: ["The orbiter brakes and swings into its orbit round Mars.", "A radio call to the Earth takes 3 to 22 minutes from here.", "From now on the Earth hears every step on Mars."] },
      rover: { k: "MARS · MISSION 4", t: "The rover", l: ["The rover rolls into the red dust.", "It checks rocks and ground for the base.", "Its tracks are the first at this place."] },
      base: { k: "MARS · MISSION 5", t: "The Mars base", l: ["The first module sets down in the red dust.", "Seals, air, light: the crew moves in.", "For the first time people live on another planet."] },
      power: { k: "MARS · MISSION 6", t: "The power plant", l: ["The reactor core wakes up.", "A dust storm may darken the sky for weeks.", "The base keeps its light."] },
      oxygen: { k: "MARS · MISSION 7", t: "Air from Mars", l: ["The plant breathes in the thin Mars air.", "Carbon dioxide is split: oxygen comes out.", "The crew breathes air that Mars made."] },
      ice: { k: "MARS · MISSION 8", t: "The ice mine", l: ["The drill bites into the frozen ground.", "Under the red dust lies ice.", "Water: to drink, and later for the way home."] },
      ltv: { k: "MARS · MISSION 9", t: "The pressurised rover", l: ["The hatch closes, the air comes in.", "No suits needed in here.", "The crew drives far out into the plain."] },
      farm: { k: "MARS · MISSION 10", t: "The greenhouse", l: ["Under the glass the first seeds go into the soil.", "Light, water, warmth.", "Something green grows on Mars."] },
      fuel: { k: "MARS · MISSION 11", t: "The way home", l: ["Carbon dioxide from the air, water from the ice.", "The plant makes methane and oxygen.", "The tanks fill: the way home is open."] },
    },
  },
  de: {
    steps: { rocket: "Rakete mit Tankstopp am Mond", survey: "Landeplatz wählen", power: "Strom für die Staubstürme", oxygen: "Sauerstoff aus der Marsluft", ice: "Eis-Mine", ltv: "Druck-Rover", farm: "Gewächshaus", fuel: "Methan für den Heimweg" },
    real: { rocket: "Sie füllt ihre Tanks am Depot der Mondbasis: Treibstoff aus dem Eis des Mondes, wie es die Pläne für Tankstellen im All vorsehen.", relay: "Wie der Mars Reconnaissance Orbiter (NASA, seit 2006): Er leitet das meiste, was die Rover senden, zur Erde weiter.", survey: "Wie die Kamera HiRISE dieses Orbiters: Sie sieht Dinge so groß wie ein Tisch, und du wählst, wo die Basis steht.", rover: "Wie Perseverance (NASA, 2021): Ein Rover prüft Steine und Boden, bevor Menschen kommen.", base: "Wie die Pläne für eine erste Marsbasis: Wohnmodule, Strom, Schutz vor Strahlung. Ein Funkspruch zur Erde braucht 3 bis 22 Minuten.", power: "Wie NASAs Fission Surface Power: Ein Reaktor läuft weiter, wenn ein Staubsturm den Himmel wochenlang verdunkelt (2018 beendete einer den Rover Opportunity).", oxygen: "Wie MOXIE auf Perseverance (2021 bis 2023): Es machte auf dem Mars echten Sauerstoff aus dem Kohlendioxid der Luft.", ice: "Wie das Radar des Mars Reconnaissance Orbiters: Es fand Eis unter den Ebenen im Norden. Eine Mine holt es heraus: Wasser zum Trinken.", ltv: "Wie die Pläne für einen Druck-Rover: Die Crew fährt ohne Raumanzug, viele Kilometer von der Basis weg.", farm: "Wie die Gewächshäuser, die für den Mars geplant sind: frisches Essen aus eigener Ernte, unter Glas gegen die Kälte.", fuel: "Wie der Plan von SpaceX für Starship: Aus Kohlendioxid der Luft und Wasser aus dem Eis werden Methan und Sauerstoff (Sabatier), der Treibstoff des Raptor." },
    sites: { jezero: "Jezero-Krater", utopia: "Utopia Planitia", arcadia: "Arcadia Planitia" },
    items: { oxygen: "Sauerstoff-Anlage", ltv: "Druck-Rover", plant: "Methan-Anlage" },
    home: (a, b) => `Heimweg: Depot ${a} / ${b} kg Methan und Sauerstoff`,
    homeHint: "Die Methan-Anlage füllt das Depot der Marsbasis. Ist es voll, kann die Crew nach Hause fliegen.",
    doneDry: "Das Marsprogramm ist geschafft: Die Basis lebt im Jezero-Krater. (Hier gibt es kein Eis: Der Treibstoff für den Heimweg muss von der Erde kommen.)",
    chap: "Heimweg",
    done: "Das Marsprogramm ist geschafft: Die Basis lebt auf dem Mars, und der Treibstoff für den Heimweg ist da.",
    refuel: (need, have) => `⛽ Tankstopp am Monddepot: ${need} kg Treibstoff (im Depot ${have} kg)`,
    short: "Zu wenig Treibstoff im Monddepot. Lass die Treibstoff-Anlage auf dem Mond laufen: Sie füllt das Depot jeden Tag.",
    caption: "Weiter zum Mars, mit Tankstopp am Monddepot …",
    stories: {
      relay: { k: "MARS · MISSION 2", t: "Das Relais am Mars", l: ["Der Orbiter bremst und schwenkt in die Bahn um den Mars ein.", "Ein Funkspruch zur Erde braucht von hier 3 bis 22 Minuten.", "Ab jetzt hört die Erde jeden Schritt auf dem Mars."] },
      rover: { k: "MARS · MISSION 4", t: "Der Rover", l: ["Der Rover rollt in den roten Staub.", "Er prüft Steine und Boden für die Basis.", "Seine Spuren sind die ersten an diesem Ort."] },
      base: { k: "MARS · MISSION 5", t: "Die Marsbasis", l: ["Das erste Modul setzt im roten Staub auf.", "Dichtungen, Luft, Licht: Die Besatzung zieht ein.", "Zum ersten Mal wohnen Menschen auf einem anderen Planeten."] },
      power: { k: "MARS · MISSION 6", t: "Das Kraftwerk", l: ["Der Reaktorkern erwacht.", "Ein Staubsturm kann den Himmel wochenlang verdunkeln.", "Die Basis behält ihr Licht."] },
      oxygen: { k: "MARS · MISSION 7", t: "Luft vom Mars", l: ["Die Anlage atmet die dünne Marsluft ein.", "Kohlendioxid wird gespalten: Sauerstoff kommt heraus.", "Die Crew atmet Luft, die der Mars gemacht hat."] },
      ice: { k: "MARS · MISSION 8", t: "Die Eis-Mine", l: ["Der Bohrer beißt in den gefrorenen Boden.", "Unter dem roten Staub liegt Eis.", "Wasser: zum Trinken, und später für den Heimweg."] },
      ltv: { k: "MARS · MISSION 9", t: "Der Druck-Rover", l: ["Die Luke schließt, die Luft strömt ein.", "Hier drin braucht niemand einen Raumanzug.", "Die Crew fährt weit hinaus in die Ebene."] },
      farm: { k: "MARS · MISSION 10", t: "Das Gewächshaus", l: ["Unter dem Glas kommen die ersten Samen in die Erde.", "Licht, Wasser, Wärme.", "Auf dem Mars wächst etwas Grünes."] },
      fuel: { k: "MARS · MISSION 11", t: "Der Heimweg", l: ["Kohlendioxid aus der Luft, Wasser aus dem Eis.", "Die Anlage macht Methan und Sauerstoff.", "Die Tanks füllen sich: Der Heimweg ist offen."] },
    },
  },
  ja: {
    steps: { rocket: "月で給油するロケット", survey: "着陸地点をえらぶ", power: "砂嵐に負けない電力", oxygen: "火星の空気から酸素", ice: "氷の採掘機", ltv: "与圧ローバー", farm: "温室", fuel: "帰り道のメタン" },
    real: { rocket: "月面基地のデポでタンクを満たします。月の氷から作った推進剤で、宇宙の給油所の計画と同じ考えです。", relay: "マーズ・リコネッサンス・オービター(NASA、2006年から)のように、探査車のデータの多くを地球へ中継します。", survey: "その周回機のカメラHiRISEのように、机ほどの大きさまで見分けます。基地の場所はあなたが選びます。", rover: "パーサヴィアランス(NASA、2021年)のように、人が来る前に岩と地面を調べます。", base: "最初の火星基地の計画のように、居住モジュール、電力、放射線からの守り。地球への通信は3〜22分かかります。", power: "NASAの核分裂表面電源のように、砂嵐が何週間も空を暗くしても原子炉は動き続けます(2018年、砂嵐で探査車オポチュニティが止まりました)。", oxygen: "パーサヴィアランスのMOXIE(2021〜2023年)のように、空気中の二酸化炭素から火星で本物の酸素を作りました。", ice: "マーズ・リコネッサンス・オービターのレーダーのように、北の平原の下に氷を見つけました。採掘機が取り出します。飲み水です。", ltv: "与圧ローバーの計画のように、宇宙服なしで基地から何kmも先まで走れます。", farm: "火星向けに計画されている温室のように、寒さから守るガラスの下で、自分たちで収穫した新鮮な食べ物。", fuel: "スペースXのスターシップの計画のように、空気中の二酸化炭素と氷の水からメタンと酸素を作ります(サバティエ反応)。ラプターの推進剤です。" },
    sites: { jezero: "ジェゼロ・クレーター", utopia: "ユートピア平原", arcadia: "アルカディア平原" },
    items: { oxygen: "酸素プラント", ltv: "与圧ローバー", plant: "メタンプラント" },
    home: (a, b) => `帰り道: デポ ${a} / ${b} kg (メタンと酸素)`,
    homeHint: "メタンプラントが火星基地のデポを満たします。満タンになればクルーは地球へ帰れます。",
    doneDry: "火星計画クリア: 基地はジェゼロ・クレーターで暮らしています。(ここには氷がないので、帰り道の推進剤は地球から運ぶ必要があります。)",
    chap: "帰り道",
    done: "火星計画クリア: 基地は火星で暮らし、帰り道の推進剤もそろいました。",
    refuel: (need, have) => `⛽ 月のデポで給油: 推進剤 ${need} kg (デポに ${have} kg)`,
    short: "月のデポの推進剤が足りません。月の推進剤プラントを動かしてください。毎日デポが満ちていきます。",
    caption: "月のデポで給油して火星へ …",
    stories: {
      relay: { k: "火星 · ミッション2", t: "火星の中継衛星", l: ["周回機がブレーキをかけ、火星の軌道に入ります。", "ここから地球への通信は3〜22分かかります。", "これで地球は火星の一歩一歩を聞けます。"] },
      rover: { k: "火星 · ミッション4", t: "探査車", l: ["探査車が赤い砂の上へ走り出します。", "基地のために岩と地面を調べます。", "この場所で最初のわだちです。"] },
      base: { k: "火星 · ミッション5", t: "火星基地", l: ["最初のモジュールが赤い砂に降ります。", "密閉、空気、明かり。クルーが入ります。", "人がはじめて別の惑星に住みます。"] },
      power: { k: "火星 · ミッション6", t: "発電所", l: ["原子炉が目を覚まします。", "砂嵐は何週間も空を暗くすることがあります。", "基地の明かりは消えません。"] },
      oxygen: { k: "火星 · ミッション7", t: "火星の空気", l: ["プラントが薄い火星の空気を吸い込みます。", "二酸化炭素を分けると、酸素が出てきます。", "クルーは火星が作った空気を吸います。"] },
      ice: { k: "火星 · ミッション8", t: "氷の採掘機", l: ["ドリルが凍った地面に食い込みます。", "赤い砂の下に氷があります。", "水: 飲むために、そして帰り道のために。"] },
      ltv: { k: "火星 · ミッション9", t: "与圧ローバー", l: ["ハッチが閉まり、空気が入ります。", "ここでは宇宙服はいりません。", "クルーは平原の遠くまで走ります。"] },
      farm: { k: "火星 · ミッション10", t: "温室", l: ["ガラスの下で最初の種が土に入ります。", "光、水、ぬくもり。", "火星で緑が育ちます。"] },
      fuel: { k: "火星 · ミッション11", t: "帰り道", l: ["空気から二酸化炭素、氷から水。", "プラントがメタンと酸素を作ります。", "タンクが満ちていきます。帰り道が開きました。"] },
    },
  },
  bg: {
    steps: { rocket: "Ракета със спирка на Луната", survey: "Избор на място за кацане", power: "Ток за праховите бури", oxygen: "Кислород от марсианския въздух", ice: "Ледена мина", ltv: "Херметичен роувър", farm: "Оранжерия", fuel: "Метан за пътя към дома" },
    real: { rocket: "Пълни резервоарите си в депото на лунната база: гориво от леда на Луната, както предвиждат плановете за бензиностанции в космоса.", relay: "Като Mars Reconnaissance Orbiter (NASA, от 2006): препраща към Земята повечето данни на роувърите.", survey: "Като камерата HiRISE на този орбитър: вижда неща колкото маса, а ти избираш къде ще е базата.", rover: "Като Perseverance (NASA, 2021): роувър проверява скали и почва, преди да дойдат хора.", base: "Като плановете за първа база на Марс: модули, ток, защита от радиация. Радиосигнал до Земята пътува от 3 до 22 минути.", power: "Като Fission Surface Power на NASA: реактор работи и когато прахова буря затъмнява небето със седмици (през 2018 една спря роувъра Opportunity).", oxygen: "Като MOXIE на Perseverance (2021 до 2023): правеше истински кислород на Марс от въглеродния диоксид във въздуха.", ice: "Като радара на Mars Reconnaissance Orbiter: намери лед под равнините на север. Мината го изкопава: вода за пиене.", ltv: "Като плановете за херметичен роувър: екипажът кара без скафандри, на много километри от базата.", farm: "Като оранжериите, планирани за Марс: прясна храна от собствена реколта, под стъкло срещу студа.", fuel: "Като плана на SpaceX за Starship: от въглероден диоксид от въздуха и вода от леда се получават метан и кислород (Сабатие), горивото на Raptor." },
    sites: { jezero: "Кратерът Йезеро", utopia: "Утопийска равнина", arcadia: "Аркадийска равнина" },
    items: { oxygen: "Кислородна инсталация", ltv: "Херметичен роувър", plant: "Метанова инсталация" },
    home: (a, b) => `Път към дома: депо ${a} / ${b} kg метан и кислород`,
    homeHint: "Метановата инсталация пълни депото на марсианската база. Когато е пълно, екипажът може да полети към дома.",
    doneDry: "Марсианската програма е изпълнена: базата живее в кратера Йезеро. (Тук няма лед: горивото за пътя към дома трябва да дойде от Земята.)",
    chap: "Пътят към дома",
    done: "Марсианската програма е изпълнена: базата живее на Марс и горивото за пътя към дома е тук.",
    refuel: (need, have) => `⛽ Спирка в лунното депо: ${need} kg гориво (в депото ${have} kg)`,
    short: "Твърде малко гориво в лунното депо. Остави инсталацията за гориво на Луната да работи: тя пълни депото всеки ден.",
    caption: "Към Марс, със спирка в лунното депо …",
    stories: {
      relay: { k: "МАРС · МИСИЯ 2", t: "Релето при Марс", l: ["Орбитърът спира и влиза в орбита около Марс.", "Оттук радиосигнал до Земята пътува от 3 до 22 минути.", "Отсега Земята чува всяка стъпка на Марс."] },
      rover: { k: "МАРС · МИСИЯ 4", t: "Роувърът", l: ["Роувърът се спуска в червения прах.", "Проверява скали и почва за базата.", "Следите му са първите на това място."] },
      base: { k: "МАРС · МИСИЯ 5", t: "Марсианската база", l: ["Първият модул каца в червения прах.", "Уплътнения, въздух, светлина: екипажът се нанася.", "За първи път хора живеят на друга планета."] },
      power: { k: "МАРС · МИСИЯ 6", t: "Електроцентралата", l: ["Ядрото на реактора се събужда.", "Прахова буря може да затъмни небето със седмици.", "Базата запазва светлината си."] },
      oxygen: { k: "МАРС · МИСИЯ 7", t: "Въздух от Марс", l: ["Инсталацията вдишва редкия марсиански въздух.", "Въглеродният диоксид се разделя: излиза кислород.", "Екипажът диша въздух, направен от Марс."] },
      ice: { k: "МАРС · МИСИЯ 8", t: "Ледената мина", l: ["Свредлото захапва замръзналата почва.", "Под червения прах има лед.", "Вода: за пиене, а после и за пътя към дома."] },
      ltv: { k: "МАРС · МИСИЯ 9", t: "Херметичният роувър", l: ["Люкът се затваря, влиза въздух.", "Тук вътре не трябва скафандър.", "Екипажът кара далеч в равнината."] },
      farm: { k: "МАРС · МИСИЯ 10", t: "Оранжерията", l: ["Под стъклото първите семена влизат в почвата.", "Светлина, вода, топлина.", "На Марс расте нещо зелено."] },
      fuel: { k: "МАРС · МИСИЯ 11", t: "Пътят към дома", l: ["Въглероден диоксид от въздуха, вода от леда.", "Инсталацията прави метан и кислород.", "Резервоарите се пълнят: пътят към дома е отворен."] },
    },
  },
};
for (const [l, t] of Object.entries(MARS_TX)) Object.assign(BASE_AT[l].sites, t.sites);
// the texts of the programmes with those of Mars put in
const withMars = (p, mt) => ({ ...p, mars: { ...p.mars, steps: { ...p.mars.steps, ...mt.steps }, real: { ...(p.mars.real ?? {}), ...mt.real } } });
// the cargo items of a programme: on Mars the car is a pressurised rover, the plant makes methane, and there is the oxygen plant
const cargoOf = (p, id, mt) => (id === "mars" ? { ...p.cargo, items: { ...p.cargo.items, ...mt.items } } : { ...p.cargo, items: { ...p.cargo.items, oxygen: mt.items.oxygen } });
const baseOpen = {}; // which cards of bases the visitor closed (outlives the drawing)
// mission 10 at a base on Mare Tranquillitatis: there the Earth always stands high in the sky and the far side is more than 1,000 km away, so the
// telescope stays on board and the rocket flies on to the far side; the relay of mission 2 links it with the base
const SCOPE_MARE = {
  en: { k: "MISSION 10", t: "Listening to the dawn of time", l: ["Here the Earth always stands high in the sky: the telescope stays on board.", "The rocket flies on, more than 1,000 km, to the far side of the Moon.", "There the radio noise of the Earth cannot reach; the relay of mission 2 links it with the base.", "The telescope listens to the universe before the first stars."] },
  de: { k: "MISSION 10", t: "Lauschen am Anfang der Zeit", l: ["Hier steht die Erde immer hoch am Himmel: Das Teleskop bleibt an Bord.", "Die Rakete fliegt weiter, über 1.000 km, zur Rückseite des Mondes.", "Dort erreicht der Funklärm der Erde nichts; die Funkbrücke aus Mission 2 verbindet es mit der Basis.", "Das Teleskop hört das Universum vor den ersten Sternen."] },
  ja: { k: "ミッション10", t: "宇宙のはじまりに耳をすます", l: ["ここでは地球がいつも空高くにあります。望遠鏡は機内に残ります。", "ロケットは1,000 km以上飛んで月の裏側へ向かいます。", "そこには地球の電波雑音が届きません。ミッション2の中継衛星が基地とつなぎます。", "望遠鏡は最初の星より前の宇宙を聞きます。"] },
  bg: { k: "МИСИЯ 10", t: "Да слушаш зората на времето", l: ["Тук Земята винаги стои високо в небето: телескопът остава на борда.", "Ракетата лети нататък, над 1000 km, към обратната страна на Луната.", "Там радиошумът на Земята не стига; релето от мисия 2 го свързва с базата.", "Телескопът слуша Вселената преди първите звезди."] },
};
const TABS4 = { en: ["Base", "Spaceport", "Workshop"], de: ["Basis", "Raumhafen", "Werkstatt"], ja: ["基地", "宇宙港", "工房"], bg: ["База", "Космодрум", "Работилница"] };
const CHAPTERS = [["contact", ["rocket", "relay", "survey"]], ["foothold", ["rover", "base"]], ["survive", ["power", "ice"]], ["life", ["ltv", "farm"]], ["research", ["scope"]], ["leap", ["fuel"]]];
// the Mars programme: the chapters of the Moon, and at the end the way home (on Mars the propellant is for the flight back)
const CHAPTERS_OF = { moon: CHAPTERS, mars: [["contact", ["rocket", "relay", "survey"]], ["foothold", ["rover", "base"]], ["survive", ["power", "oxygen", "ice"]], ["life", ["ltv", "farm"]], ["home", ["fuel"]]] };
const STEP_ICON = { rocket: "rocket", relay: "relay", survey: "satellite", rover: "rover", base: "base", power: "reactor", ice: "mine", ltv: "ltv", farm: "greenhouse", scope: "telescope", fuel: "plant", oxygen: "oxygen" };
const chapShow = {}; // which chapters the visitor opened or closed by hand (outlives the drawing)
const ICON = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#8fd0ff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
// the stories of the missions: shown over the live base when the cargo of the mission has landed (the numbers are those of the road)
const STORY = {
  en: {
    relay: { k: "MISSION 2", t: "The radio bridge", l: ["The relay satellite swings in behind the Moon.", "Its antenna finds the Earth, 384,000 km away.", "From now on the far side is no longer silent."] },
    rover: { k: "MISSION 4", t: "The ice hunter", l: ["The rover rolls off the lander, wheel by wheel.", "Its drill reaches into craters that have not seen the Sun for billions of years.", "Water ice. The Moon is not dry."] },
    base: { k: "MISSION 5", t: "Base camp", l: ["The first module touches the ground.", "Seals, air, light: the crew moves in.", "For the first time people live on the Moon."] },
    power: { k: "MISSION 6", t: "The power plant", l: ["The reactor core wakes up.", "10 percent … 60 percent … 100 percent.", "The lunar night lasts 14 days. Now it can come."] },
    ice: { k: "MISSION 7", t: "The ice mine", l: ["The drill bites into the frozen ground.", "Ice melts. Water, air to breathe, fuel for the rockets.", "The base starts to live from the Moon itself."] },
    ltv: { k: "MISSION 8", t: "The moon car", l: ["Dust flies from four wheels.", "Two astronauts at the wheel head far beyond the base.", "The Moon is now a place to explore, not only to visit."] },
    farm: { k: "MISSION 9", t: "The greenhouse", l: ["Light floods the dome.", "The first seedlings reach for it.", "Fresh food and oxygen from your own harvest, 384,000 km from home."] },
    scope: { k: "MISSION 10", t: "Listening to the dawn of time", l: ["The moon car takes the telescope over the horizon, where the Earth can no longer be seen.", "There the foil unrolls, antenna after antenna.", "Behind the Moon the radio noise of the Earth cannot reach.", "The telescope listens to the universe before the first stars."] },
    fuel: { k: "MISSION 11", t: "Propellant from the Moon", l: ["Water from the mine flows into the plant.", "Current splits it: hydrogen here, oxygen there, both cooled until they are liquid.", "Rockets can now refuel at the Moon. Mars comes within reach."] },
  },
  de: {
    relay: { k: "MISSION 2", t: "Die Funkbrücke", l: ["Der Relais-Satellit schwenkt hinter dem Mond ein.", "Seine Antenne findet die Erde, 384.000 km entfernt.", "Ab jetzt ist die Rückseite nicht mehr stumm."] },
    rover: { k: "MISSION 4", t: "Der Eisjäger", l: ["Der Rover rollt vom Lander, Rad für Rad.", "Sein Bohrer greift in Krater, die seit Milliarden Jahren keine Sonne sahen.", "Wassereis. Der Mond ist nicht trocken."] },
    base: { k: "MISSION 5", t: "Basislager", l: ["Das erste Modul setzt auf.", "Dichtungen, Luft, Licht: Die Besatzung zieht ein.", "Zum ersten Mal wohnen Menschen auf dem Mond."] },
    power: { k: "MISSION 6", t: "Das Kraftwerk", l: ["Der Reaktorkern erwacht.", "10 Prozent … 60 Prozent … 100 Prozent.", "Die Mondnacht dauert 14 Tage. Jetzt darf sie kommen."] },
    ice: { k: "MISSION 7", t: "Die Eis-Mine", l: ["Der Bohrer beißt in den gefrorenen Boden.", "Eis schmilzt. Wasser, Atemluft, Treibstoff für die Raketen.", "Die Basis beginnt, vom Mond selbst zu leben."] },
    ltv: { k: "MISSION 8", t: "Das Mondauto", l: ["Staub fliegt von vier Rädern.", "Zwei Astronauten am Steuer fahren weit über die Basis hinaus.", "Der Mond ist jetzt ein Ort zum Erkunden, nicht nur zum Besuchen."] },
    farm: { k: "MISSION 9", t: "Das Gewächshaus", l: ["Licht flutet die Kuppel.", "Die ersten Keimlinge strecken sich ihm entgegen.", "Frisches Essen und Sauerstoff aus eigener Ernte, 384.000 km von zu Hause."] },
    scope: { k: "MISSION 10", t: "Lauschen am Anfang der Zeit", l: ["Das Mondauto bringt das Teleskop über den Horizont, wo die Erde nicht mehr zu sehen ist.", "Dort rollt sich die Folie aus, Antenne um Antenne.", "Hinter dem Mond erreicht der Funklärm der Erde nichts.", "Das Teleskop hört das Universum vor den ersten Sternen."] },
    fuel: { k: "MISSION 11", t: "Treibstoff vom Mond", l: ["Wasser aus der Mine fließt in die Anlage.", "Strom spaltet es: Wasserstoff hier, Sauerstoff dort, beide gekühlt, bis sie flüssig sind.", "Raketen können jetzt am Mond tanken. Der Mars rückt näher."] },
  },
  ja: {
    relay: { k: "ミッション2", t: "通信ブリッジ", l: ["中継衛星が月の裏側へ入ります。", "アンテナが38万4千km先の地球をとらえます。", "もう裏側は静かではありません。"] },
    rover: { k: "ミッション4", t: "氷ハンター", l: ["探査車がランダーから降ります。", "何十億年も太陽を見ていないクレーターに、ドリルが届きます。", "水の氷。月は乾いていません。"] },
    base: { k: "ミッション5", t: "ベースキャンプ", l: ["最初のモジュールが着地します。", "密閉、空気、光。乗組員が入ります。", "人が初めて月に住みます。"] },
    power: { k: "ミッション6", t: "発電所", l: ["原子炉の心臓が目を覚まします。", "10％ … 60％ … 100％。", "月の夜は14日続きます。もう怖くありません。"] },
    ice: { k: "ミッション7", t: "氷の採掘場", l: ["ドリルが凍った地面にかみつきます。", "氷がとけて、水、空気、ロケットの燃料に。", "基地は月そのものから暮らし始めます。"] },
    ltv: { k: "ミッション8", t: "月面車", l: ["4つの車輪から砂ぼこりが舞います。", "2人の宇宙飛行士が基地のずっと先へ走ります。", "月は訪れる場所から、探検する場所になりました。"] },
    farm: { k: "ミッション9", t: "温室", l: ["光がドームにあふれます。", "最初の芽が光へ伸びます。", "家から38万4千km離れた場所で、自分の収穫による食べ物と酸素。"] },
    scope: { k: "ミッション10", t: "宇宙のはじまりに耳をすます", l: ["月面車が望遠鏡を地平線の向こう、地球が見えない場所へ運びます。", "そこでフォイルが広がり、アンテナが次々と並びます。", "月の裏側には地球の電波雑音が届きません。", "望遠鏡は最初の星より前の宇宙を聞きます。"] },
    fuel: { k: "ミッション11", t: "月の推進剤", l: ["鉱山の水がプラントへ流れ込みます。", "電気で水素と酸素に分け、液体になるまで冷やします。", "ロケットは月で燃料を補給できます。火星が近づきました。"] },
  },
  bg: {
    relay: { k: "МИСИЯ 2", t: "Радиомостът", l: ["Спътникът-реле зави зад Луната.", "Антената му намира Земята на 384 000 км.", "Оттук нататък обратната страна не мълчи."] },
    rover: { k: "МИСИЯ 4", t: "Ловецът на лед", l: ["Роувърът слиза от кацалката колело по колело.", "Свредлото му стига в кратери, които не са виждали Слънце милиарди години.", "Воден лед. Луната не е суха."] },
    base: { k: "МИСИЯ 5", t: "Базов лагер", l: ["Първият модул докосва земята.", "Уплътнения, въздух, светлина: екипажът се нанася.", "За първи път хора живеят на Луната."] },
    power: { k: "МИСИЯ 6", t: "Електроцентралата", l: ["Ядрото на реактора се събужда.", "10 процента … 60 процента … 100 процента.", "Лунната нощ трае 14 дни. Вече може да дойде."] },
    ice: { k: "МИСИЯ 7", t: "Ледената мина", l: ["Свредлото захапва замръзналата земя.", "Ледът се топи: вода, въздух за дишане, гориво за ракетите.", "Базата започва да живее от самата Луна."] },
    ltv: { k: "МИСИЯ 8", t: "Лунната кола", l: ["Прах хвърчи от четири колела.", "Двама астронавти потеглят далеч отвъд базата.", "Луната вече е място за изследване, не само за посещение."] },
    farm: { k: "МИСИЯ 9", t: "Оранжерията", l: ["Светлина залива купола.", "Първите кълнове се протягат към нея.", "Пресна храна и кислород от собствена реколта, на 384 000 км от дома."] },
    scope: { k: "МИСИЯ 10", t: "Да слушаш зората на времето", l: ["Луноходът отнася телескопа отвъд хоризонта, където Земята вече не се вижда.", "Там фолиото се разгъва, антена след антена.", "Зад Луната радиошумът на Земята не стига.", "Телескопът слуша Вселената преди първите звезди."] },
    fuel: { k: "МИСИЯ 11", t: "Гориво от Луната", l: ["Водата от мината тече към инсталацията.", "Токът я разделя: водород тук, кислород там, охладени до течност.", "Ракетите вече могат да зареждат при Луната. Марс е по-близо."] },
  },
};

if (typeof location !== "undefined" && /[?&]dev\b/.test(location.search)) window.__story = STORY; // (to play the films one by one in tests)
const ICONS = {
  rocket: ICON('<path d="M12 2c3 3 4 7 4 11l-4 3-4-3c0-4 1-8 4-11z"/><circle cx="12" cy="9" r="1.6"/><path d="M8 14l-3 3 1 3 3-2M16 14l3 3-1 3-3-2M12 17v4"/>'),
  rover: ICON('<rect x="6" y="8" width="12" height="6" rx="1"/><circle cx="7" cy="17" r="2.2"/><circle cx="12" cy="17" r="2.2"/><circle cx="17" cy="17" r="2.2"/><path d="M12 8V4l3-1"/>'),
  satellite: ICON('<rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 12H3M15 12h6M5 9v6M19 9v6M12 9V5M10 5h4"/>'),
  base: ICON('<path d="M3 19v-3a9 7 0 0 1 18 0v3z"/><path d="M12 9v10M7 19v-4M17 19v-4"/>'),
  crew: ICON('<circle cx="12" cy="6" r="3"/><path d="M6 21v-5a6 6 0 0 1 12 0v5M9 21v-4M15 21v-4"/>'),
  modules: ICON('<rect x="3" y="8" width="18" height="9" rx="4.5"/><path d="M9 8v9M15 8v9"/>'),
  solar: ICON('<path d="M5 17l2-9h10l2 9z"/><path d="M6.4 12.5h11.2M10 8l-1 9M14 8l1 9M12 17v4"/>'),
  battery: ICON('<rect x="4" y="8" width="14" height="9" rx="1.5"/><path d="M21 11v3M8 10v5M11 10v5M14 10v5"/>'),
  reactor: ICON('<circle cx="12" cy="12" r="2"/><path d="M12 10V3a9 9 0 0 1 7.8 4.5L13.7 11M10.3 13l-6.1 3.5A9 9 0 0 1 12 21v-7"/>'),
  mine: ICON('<path d="M12 3v10M9 6h6M12 13l-3 8M12 13l3 8M7 21h10"/>'),
  supply: ICON('<path d="M4 9l8-4 8 4v10l-8 3-8-3z"/><path d="M4 9l8 4 8-4M12 13v9"/>'),
  day: ICON('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>'),
  power: ICON('<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>'),
  ltv: ICON('<path d="M3 15h18l-2-5h-5l-2-3H8L6 10H4z"/><circle cx="7" cy="18" r="2.2"/><circle cx="17" cy="18" r="2.2"/>'),
  plant: ICON('<path d="M5 21V9a3 3 0 0 1 6 0v12M13 21V6a3 3 0 0 1 6 0v15M3 21h18M11 13h2"/>'),
  greenhouse: ICON('<path d="M3 20V11l9-7 9 7v9z"/><path d="M12 20v-6M12 15c-3 0-4-2-4-4 3 0 4 2 4 4zM12 15c3 0 4-2 4-4-3 0-4 2-4 4z"/>'),
  oxygen: ICON('<circle cx="9" cy="14" r="5"/><circle cx="17" cy="8" r="3"/><circle cx="18" cy="17" r="2"/>'),
  telescope: ICON('<path d="M12 3v11M7 21l5-7 5 7M5 8a7 7 0 0 0 14 0"/><path d="M8 6l4 2 4-2"/>'),
  relay: ICON('<path d="M5 17a8 8 0 0 1 14-5l-6 4z"/><path d="M12 16v5M9 21h6M15 8l3-3"/>'),
};
// ---- the depot: what has been built and what stands out there; only a view of what is saved (mission control and the workshops write it).
// Every list has its pictures and amounts, and a short way to make more: the button of a list opens the workshop that makes it, the one of the
// delivered cargo goes to mission control.
function depotView(explorer, plan, lang, el, go = {}) {
  const d = plan.depot;
  const box = el("div", "sims-depot");
  const icon = (key) => {
    const s = el("span", "sims-ico");
    s.innerHTML = ICONS[key] ?? ""; // (fixed markup)
    return s;
  };
  const shortcut = (label, fn) => {
    const b = el("button", "sims-build sims-short");
    b.type = "button";
    b.textContent = `＋ ${label}`;
    b.addEventListener("click", () => fn(b));
    return b;
  };
  // a list: title with the amount, a shortcut to make more, and the rows with a picture
  const section = (key, title, count, rows, make) => {
    const s = el("div", "sims-cargo");
    const head = el("div", "sims-dhead");
    head.append(icon(key), el("strong", "", title));
    s.append(head);
    // the amount and the way to make more belong to the object itself, not to the group
    for (const [name, sub, ico, n] of rows) {
      const row = el("div", "sims-load-row");
      const t = el("div", "sims-load-name");
      t.append(el("span", "", name));
      if (sub) t.append(el("small", "", sub));
      row.append(icon(ico ?? key), t);
      if (n != null) row.append(el("b", "sims-count", `×${n}`));
      if (make) row.append(make());
      s.append(row);
    }
    return s;
  };
  const draw = () => {
    const inv = inventory(explorer.getState().sims ?? {});
    const it = plan.cargo.items;
    const nf = (n) => Math.round(n).toLocaleString(lang);
    box.replaceChildren();
    const built = [];
    if (inv.rockets.length)
      built.push(section("rocket", d.rockets, inv.rockets.length, inv.rockets.map((r) => [r.name, `${nf(r.payloadT)} t · ${r.moon || r.mars ? [r.moon ? `✓ ${d.world.moon}` : "", r.mars ? `✓ ${d.world.mars}` : ""].filter(Boolean).join(" · ") : d.orbitOnly}`, "rocket", 1]), () => shortcut(d.build, (b) => go.build?.("rocket", b))));
    if (inv.rovers.length) built.push(section("rover", d.rovers, inv.rovers.length, inv.rovers.map((r) => [r.name, `${nf(r.kg)} ${plan.cargo.kg}`, "rover", 1]), () => shortcut(d.build, (b) => go.build?.("rover", b))));
    if (inv.satellites.length) built.push(section("satellite", d.sats, inv.satellites.length, inv.satellites.map((r) => [r.name, "", "satellite", 1]), () => shortcut(d.build, (b) => go.build?.("satellite", b))));
    const designs = ["moon", "mars"].filter((w) => inv.bases[w]).map((w) => {
      const b = inv.bases[w];
      return [`${d.world[w]}`, `${nf(b.modules)} ${it.modules} · ${nf(b.areaM2)} m² · ${nf(b.batteryKwh)} kWh · ${nf(b.crew)} ${it.crew}${b.reactor ? ` · ${it.reactor}` : ""}${b.mine ? ` · ${it.mine}` : ""}`, "base", 1];
    });
    if (designs.length) built.push(section("base", d.bases, designs.length, designs, () => shortcut(d.build, (b) => go.build?.("moonbase", b))));
    box.append(el("h3", "sims-kind", d.built));
    if (built.length) box.append(...built);
    else {
      box.append(el("p", "hint", d.noneBuilt));
      for (const [key, label] of [["rocket", d.rockets], ["rover", d.rovers], ["satellite", d.sats]]) {
        const row = el("div", "sims-load-row");
        row.append(icon(key), el("span", "", label), shortcut(d.build, (b) => go.build?.(key, b)));
        box.append(row);
      }
    }
    // what stands on the Moon and on Mars: a card per world, every part with its picture and its amount
    const worlds = ["moon", "mars"].filter((w) => inv.delivered[w]);
    box.append(el("h3", "sims-kind", `📍 ${d.there}`));
    if (!worlds.length) box.append(el("p", "hint", d.noneThere));
    for (const w of worlds) {
      const h = inv.delivered[w];
      const s = el("div", "sims-cargo");
      const head = el("div", "sims-dhead");
      head.append(icon("base"), el("strong", "", d.world[w]), shortcut(d.load, () => go.load?.()));
      s.append(head);
      const chips = el("div", "sims-chips");
      for (const k of ["crew", "modules", "solar", "battery", "reactor", "mine", "rover", "relay"]) {
        if (!(h[k] > 0)) continue;
        const c = el("span", "sims-chip");
        c.append(icon(k), el("b", "", `×${nf(h[k])}${plan.load.units[k] ? " " + plan.load.units[k] : ""}`), el("small", "", it[k]));
        chips.append(c);
      }
      s.append(chips);
      const r = inv.reports[w];
      if (r) s.append(el("p", "hint", `${d.day} ${r.day} · ${plan.watch.energy} ${Math.round(r.energy)} % · ${plan.watch.air} ${Math.round(r.air)} % · ${plan.watch.health} ${Math.round(r.health)} %`));
      box.append(s);
    }
  };
  draw();
  box.refresh = draw;
  return box;
}

// per programme: is the loading card open. Module level on purpose: the area is built anew at every redraw (the log changes), a variable inside would start
// again each time and the card would shut again one or two seconds after "Senden" opened it
const cargoOpen = {};
// a flight that is under way in this page: its cargo is booked when the film ends. If the page dies in the middle (a phone closes a tab that holds too much
// memory), the flight stays noted in control.flight and the next visit books it, so that the base is not lost.
let flightLive = false;
function applyBooking(c, id, rocketId, loading, launches = 1) {
  if (id === "mars") takeFuel(c, launches); // the flights to Mars filled their tanks at the depot of the Moon base
  if (rocketId) c.away = { ...(c.away ?? {}), [rocketId]: Date.now() + RETURN_MS }; // the rocket flies home: free again in a few minutes
  c.delivered ??= {};
  c.delivered[id] = addDelivered(c.delivered[id], loading);
  (c.loading ??= {})[id] = {};
  // the base: a flight with what an incident needs closes it, supplies fill the stock; the first crew and module start the base
  let b = c.base?.[id];
  if (b) b = addSupply(deliverTo(b, loading), loading);
  else if (running(c.delivered[id])) b = fresh(c.delivered[id]);
  if (b) (c.base ??= {})[id] = b;
}
const RETURN_MS = 90 * 1000; // a rocket needs this long for the way home before it can fly the next mission (it was 4 minutes: with one rocket, too long a wait between two missions)
const FILL_TEXT = { en: "Fill all", de: "Alles füllen", ja: "すべて積む", bg: "Напълни всичко" };
const FILL_TIP = { en: "Loads everything that is still missing", de: "Lädt alles, was noch fehlt", ja: "足りないものをすべて積みます", bg: "Товари всичко, което още липсва" };
let watchPlan = null;
// the words of an incident: the dust is a storm only on Mars (there is no wind on the Moon)
const up = (n, s) => Math.ceil(n / s) * s; // rounded up to the step of a loading row
// the line under the depot that opens Mars: the plant runs (and how long it takes), or why it stands and what to do
// the box of the locked Mars programme: what opens it
const UNLOCK_TX = {
  en: { when: (kg) => `opens at ${kg} kg of propellant in the Moon depot`, whenDry: "opens when every mission of the Moon is done", all: (a, b) => `Every mission of the Moon: ${a} / ${b}`, plant: "A propellant plant on the Moon (last mission)", depot: (a, b) => `Depot on the Moon: ${a} / ${b} kg of propellant`, why: "The rockets to Mars fill their tanks at the Moon: the plant makes propellant from the ice, and once enough is stored the journey can begin.", whyDry: "Your base stands where there is no ice, so no propellant is made there: the flights to Mars fill up on the Earth." },
  de: { when: (kg) => `öffnet bei ${kg} kg Treibstoff im Mond-Depot`, whenDry: "öffnet, wenn alle Mondmissionen geschafft sind", all: (a, b) => `Alle Mondmissionen: ${a} / ${b}`, plant: "Eine Treibstoff-Anlage auf dem Mond (letzte Mission)", depot: (a, b) => `Depot auf dem Mond: ${a} / ${b} kg Treibstoff`, why: "Die Raketen zum Mars tanken am Mond: Die Anlage macht aus dem Eis Treibstoff, und wenn genug lagert, kann die Reise beginnen.", whyDry: "Deine Basis steht dort, wo es kein Eis gibt, also wird dort kein Treibstoff gemacht: Die Flüge zum Mars tanken auf der Erde." },
  ja: { when: (kg) => `月の貯蔵庫に推進剤 ${kg} kg で開放`, whenDry: "月のミッションをすべて終えると開放", all: (a, b) => `月のミッション：${a} / ${b}`, plant: "月の推進剤プラント（最後のミッション）", depot: (a, b) => `月の貯蔵庫：推進剤 ${a} / ${b} kg`, why: "火星へのロケットは月で給油します。プラントが氷から推進剤を作り、十分にたまると旅が始まります。", whyDry: "基地は氷のない場所にあるので推進剤は作られません。火星への便は地球で給油します。" },
  bg: { when: (kg) => `отваря се при ${kg} kg гориво в лунното депо`, whenDry: "отваря се, когато всички лунни мисии са изпълнени", all: (a, b) => `Всички лунни мисии: ${a} / ${b}`, plant: "Инсталация за гориво на Луната (последна мисия)", depot: (a, b) => `Депо на Луната: ${a} / ${b} kg гориво`, why: "Ракетите за Марс зареждат на Луната: инсталацията прави гориво от леда и когато има достатъчно, пътуването може да започне.", whyDry: "Базата ти е там, където няма лед, затова там не се прави гориво: полетите до Марс зареждат на Земята." },
};
const PLANT_TX = {
  en: { on: (kg, d, m) => `⛽ The plant runs: +${kg} kg a day, about ${d} days to go (${m} min while the app is open).`, power: (m2) => `⏸ The plant stands: not enough power. Load ${m2} m² of solar panels.`, stock: (n) => `⏸ The plant stands: the stock is below ${n} days, the crew needs the water. Load supplies.`, mine: "⏸ The plant needs an ice mine.", off: "⏸ The plant is switched off.", drill: "⏸ The drill of the ice mine is broken: mend it in the base.", other: "⏸ The plant stands.", load: "Load the cargo", turnOn: "Switch it on", toBase: "To the base" },
  de: { on: (kg, d, m) => `⛽ Die Anlage läuft: +${kg} kg am Tag, noch etwa ${d} Tage (${m} Min., solange die App offen ist).`, power: (m2) => `⏸ Die Anlage steht: zu wenig Strom. Lade ${m2} m² Solarpanele.`, stock: (n) => `⏸ Die Anlage steht: Der Vorrat ist unter ${n} Tagen, die Crew braucht das Wasser. Lade Vorrat.`, mine: "⏸ Die Anlage braucht eine Eis-Mine.", off: "⏸ Die Anlage ist ausgeschaltet.", drill: "⏸ Der Bohrer der Eis-Mine ist kaputt: repariere ihn in der Basis.", other: "⏸ Die Anlage steht.", load: "Fracht laden", turnOn: "Einschalten", toBase: "Zur Basis" },
  ja: { on: (kg, d, m) => `⛽ プラント稼働中：1日 +${kg} kg、あと約${d}日（アプリを開いている間で約${m}分）。`, power: (m2) => `⏸ プラント停止中：電力不足。太陽電池 ${m2} m² を積みましょう。`, stock: (n) => `⏸ プラント停止中：備蓄が${n}日分を下回り、乗員が水を必要としています。備蓄を積みましょう。`, mine: "⏸ プラントには氷の鉱山が必要です。", off: "⏸ プラントはオフです。", drill: "⏸ 氷の鉱山のドリルが故障：基地で修理しましょう。", other: "⏸ プラント停止中。", load: "貨物を積む", turnOn: "オンにする", toBase: "基地へ" },
  bg: { on: (kg, d, m) => `⛽ Инсталацията работи: +${kg} kg на ден, остават около ${d} дни (${m} мин., докато приложението е отворено).`, power: (m2) => `⏸ Инсталацията стои: няма достатъчно ток. Натовари ${m2} m² слънчеви панели.`, stock: (n) => `⏸ Инсталацията стои: запасите са под ${n} дни, екипажът има нужда от водата. Натовари запаси.`, mine: "⏸ Инсталацията има нужда от ледена мина.", off: "⏸ Инсталацията е изключена.", drill: "⏸ Свредлото на ледената мина е повредено: поправи го в базата.", other: "⏸ Инсталацията стои.", load: "Натовари", turnOn: "Включи", toBase: "Към базата" },
};
const incidentText = (wt, programme, id) => wt.inc[id === "dust" && programme === "mars" ? "dustMars" : id];
// with ?mond2 a small badge says that the test scene is switched on (so that one can see that the page is the new one and not an old copy)
if (typeof document !== "undefined" && /[?&]mond2(&|$)/.test(location.search) && !document.getElementById("mond2-badge")) {
  const badge = document.createElement("div");
  badge.id = "mond2-badge";
  badge.textContent = "TEST mond2 aktiv";
  badge.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:100000;padding:3px 8px;border-radius:8px;background:#2a6df4;color:#fff;font:12px sans-serif;pointer-events:none";
  document.body.append(badge);
}
export function simsArea({ lang, explorer, el, button, rerender, paths = [], openPath = null, diveTo = null, diveLeave = null }) {
  const tx = simsText(lang);
  const openSim = (id, quick, fromMap = false, rate = DIVE_RATE, link = {}) => {
    // moonbase2: the test scene with one blue square (?mond2 in the address), see moonbase2.js
    const sim = id === "moonbase2" ? { id: "moonbase", island: ["./moonbase2.js", "openMoonbase2Island"] } : SIMS.find((x) => x.id === id);
    // closing a scene ends at the map, never back in this list (the panel was closed for the flight)
    const back = fromMap ? () => (diveLeave?.(), rerender()) : rerender;
    return import(sim.island[0]).then((m) => m[sim.island[1]](lang, simStore(explorer, sim.id), back, { quick, fromMap, rate, ...link }));
  };
  // First the map flies in an arc round the Earth and down into it, without a stop; while it is still falling at its speed, the picture of the
  // island melts in over it, and the camera of the island starts with the same speed (rate) and brakes gently.
  const visit = (sim, extra = {}) => {
    // (with ?mond2 the live view of the base is the test scene too)
    const sid = sim.id === "moonbase" && extra.live && /[?&]mond2(&|$)/.test(location.search) ? "moonbase2" : sim.id;
    // a phone does not dive from the map: the dive keeps the whole map on the graphics card while the scene is built behind it (both at once were
    // too much); the scene opens at once over the map, which lets go of its pictures
    if (!diveTo || !sim.place || Math.min(window.innerWidth, window.innerHeight) < 700) return openSim(sid, false, false, DIVE_RATE, extra);
    // the island is built first and waits hidden (the building is the heavy part); when it is ready the map starts its flight, and at the
    // height where the picture melts in the flight hands over (go): every island does it (rocket3d.js, workshop3d.js, station3d.js, moonbase3d.js)
    let go;
    const link = { ...extra, go: new Promise((r) => (go = r)) };
    const built = new Promise((r) => (link.onReady = r));
    openSim(sid, false, true, DIVE_RATE, link);
    return Promise.race([built, new Promise((r) => setTimeout(r, 6000))]).then(() => diveTo(sim.place, DIVE_RATE).then(go));
  };
  registerHub(openSim); // the buttons inside the workshops switch from one to another through this
  setSaves(() => explorer.getState().sims ?? {});
  // while the island is built only the pressed thing stays, so it is seen that something happens
  const enter = (node, sim, extra = {}) => {
    setFromControl(!!extra.fromMission); // (a workshop opened from a mission shows "back to the mission" after a good test)
    const area = node.closest(".uni-area");
    area?.classList.add("sims-opening");
    node.classList.add("chosen");
    node.setAttribute("aria-busy", "true");
    Promise.resolve(visit(sim, extra)).finally(() => {
      area?.classList.remove("sims-opening");
      node.classList.remove("chosen");
      node.removeAttribute("aria-busy");
    });
  };
  const MT = MARS_TX[lang] ?? MARS_TX.en;
  const plan = withMars(PROGRAMS[lang] ?? PROGRAMS.en, MT);
  watchPlan = plan; // the message of an incident is worded in the language of the last visit
  startWatch(explorer, (p, incident) => `📡 ${plan.watch.toastp[p]}: ${incidentText(plan.watch, p, incident)[0]}`);
  // two sub-menus, as the chapters of a workshop: the programmes and everything to explore freely
  const programmes = el("div", "sims-menu");
  const free = el("div", "sims-menu");
  const base = el("div", "sims-menu sims-base"); // the base: live view, report, warnings
  const ramp = el("div", "sims-menu sims-ramp"); // the spaceport (once "launch pad"): cargo and start, the depot, the own missions
  // to the launch pad, with the card of the cargo in view (the tab is kept, so a drawing anew of the area stays there)
  const toRamp = () => {
    localStorage.setItem(MENU_KEY, "2");
    show(2);
    const f = ramp.querySelector(".sims-fold");
    if (f) ((f.open = true), f.scrollIntoView({ block: "start", behavior: "smooth" }));
  };
  // one box per programme; the first one that is not finished stands open
  let openOne = true;
  // the Mars programme opens with a full depot of propellant on the Moon (mission 11, see marsOpen); until then its card is only shown (below)
  {
    const sm = explorer.getState().sims;
    if (!sm?.control?.marsOpen && marsOpen(sm)) simStore(explorer, "control").set((c) => (c.marsOpen = true)); // (once open, it stays open)
  }
  const LOCKED = new Set(marsOpen(explorer.getState().sims) ? [] : ["mars"]);

const LATE = new Set(["ltv", "greenhouse", "telescope", "plant", "oxygen"]); // sent only when their mission is open
  for (const id of Object.keys(PROGRAMMES)) {
    if (LOCKED.has(id)) continue;
    const allSteps = progress(explorer.getState().sims, id);
    const first = missions(explorer.getState().sims, id); // the rocket belongs to the mission preparation (it is no mission of its own)
    const box = el("details", `sims-plan ${id}`);
    box.open = openOne && first.filter((x) => x.arrived).length < first.length;
    if (box.open) openOne = false;
    const head = el("summary", "");
    const counter = el("small", "", "");
    head.append(el("strong", "", plan[id].title), counter);
    box.append(head);
    // the road of the programme: a line with a station for every step (done, the one that is next, the ones that wait)
    const road = el("div", "sims-road");
    box.append(road);
    const ft = FLOW[lang] ?? FLOW.en;
    const baseSum = el("summary", "sims-base-name"); // the line of this base in the tab Basis: name, world, landing site, a warning
    const alarm = el("button", "sims-alarm"); // only there when the base has a problem; a tap leads to the report of the base
    alarm.type = "button";
    alarm.hidden = true;
    const unl = el("div", "sims-unlock"); // the next part the stars unlock (unlocks.js)
    const hero = el("div", "sims-hero"); // the next goal, with the one button that leads to it (moon programme)
    const drawRoad = () => {
    const raw = missions(explorer.getState().sims, id);
    // the rocket is the first step of the Moon road: built once in its workshop, it carries everything that follows
    const rk = CHAPTERS_OF[id] ? progress(explorer.getState().sims, id).find((x) => x.id === "rocket") : null;
    // (any rocket that passed a test counts, and so does anything that already arrived: it flew with a rocket)
    const rkDone = !!rk && (rk.done || Object.keys(explorer.getState().sims?.rocket?.done ?? {}).length > 0 || raw.some((x) => x.arrived));
    const steps = rk ? [{ ...rk, built: rkDone, arrived: rkDone, open: true, stage: rkDone ? "arrived" : "build" }, ...raw] : raw;
    counter.textContent = `${steps.filter((x) => x.arrived).length} / ${steps.length}`;
    // every mission that has arrived gives XP once (explorer.js, XP_SIM): the space programme counts for the level of My Universe too
    const xpSeen = explorer.getState().total?.simMissions ?? [];
    for (const x of steps) if (x.arrived && !xpSeen.includes(`${id}/${x.id}`)) explorer.emit("simMission", `${id}/${x.id}`);
    // the stars of the workshops (up to 3 for the best test, saved by saveStars in workshop-kit.js); steps without a workshop have none
    const sv = explorer.getState().sims ?? {};
    const starsOf = (step) => {
      if (!step.sim) return null;
      const all = sv[step.sim]?.stars ?? {};
      if (step.sim === "rocket") return Math.max(0, ...Object.values(all)); // (any rocket that passed counts, see rkDone)
      if (step.sim === "moonbase" && id === "moon") return Math.max(0, ...Object.entries(all).filter(([k]) => k !== "mars").map(([, v]) => v)); // (on Mars: the mission "mars" alone)
      return all[step.mission ?? id] ?? 0;
    };
    const starLine = (n) => "★".repeat(n) + "☆".repeat(3 - n);
    road.replaceChildren();
    steps.forEach((step, i) => {
      const row = el("button", `sims-step${step.arrived ? " done" : step.open ? " open" : " locked"}`);
      row.type = "button";
      row.disabled = !step.open;
      const text = el("span", "sims-step-text");
      // the three stages of a mission: built in the workshop, sent with the rocket, arrived on the Moon
      const pips = el("span", "sims-pips");
      for (const [k, label, ok] of [...(step.sim ? [["build", plan.stage.build, step.built]] : []), ...(step.id === "rocket" ? [] : [["send", id === "mars" ? plan.stage.arriveMars : plan.stage.arrive, step.arrived]])]) pips.append(el("u", ok ? "ok" : step.stage === k ? "now" : "", `${ok ? "✓" : "○"} ${label}`)); // (a sent mission is on the Moon at once: the stage "send" ends with the landing)
      const st = step.built || step.arrived ? starsOf(step) : null;
      text.append(el("b", "", plan[id].steps[step.id]), ...(st == null ? [] : [el("span", `sims-stars${st >= 3 ? " full" : ""}`, starLine(st))]), el("small", "", plan[id].real?.[step.id] ?? ""), pips);
      row.append(el("i", "", step.arrived ? "✓" : step.open ? String(i + 1) : "🔒"), text, el("small", "sims-chip", step.arrived ? (step.id === "rocket" ? plan.done : plan.stage.arrived) : step.stage === "send" ? (step.kind === "survey" ? plan.stage.startGo : plan.stage.sendGo) : step.open ? plan.stage.buildGo : plan.locked));
      row.addEventListener("click", () => {
        if (step.stage === "send" && step.kind === "survey") {
          // the orbiter: a flight over the south pole, then the choice of the landing site
          import("./surveyscene.js").then((m) => m.playSurvey({ lang, world: id, onChoose: (site) => (control.set((c) => ((c.survey ??= {})[id] = site)), drawRoad()) })).catch(() => {});
          return;
        }
        if (step.stage === "send") {
          // built, now it has to go: the loading list is filled with this mission and opened (the flight itself is started by hand)
          localStorage.setItem(MENU_KEY, "2"); // (the spaceport stays the open tab when the area is drawn anew)
          const big = 1e9; // (the list holds it to what is left to send)
          const want = step.item ? { [step.item]: 1 } : { crew: big, modules: big, solar: big, battery: big, supply: big }; // (with the stock: a crew that lands without food and water loses health from the first day)
          // (the area may be drawn again at once by the change of the log, before the lines below: so the card is marked as open first)
          cargoOpen[id] = "new";
          control.set((c) => ((c.loading ??= {})[id] = want)); // only this mission goes in the list
          if (!loadWrap.isConnected) return; // drawn again: the new card is open and scrolled to by itself
          cargoOpen[id] = true;
          drawLoad();
          toRamp();
          return;
        }
        // (the missions of the Moon road have no "mission" of their own: the workshop is opened on the challenge of the programme, "moon". Before,
        // the satellite workshop of the relay opened on the first challenge, "Karte", and the rover workshop on its first one)
        wantMission(step.mission ?? id);
        enter(row, SIMS.find((x) => x.id === step.sim), { fromMission: true });
      });
      if (CHAPTERS_OF[id] && STEP_ICON[step.id] && !step.arrived && step.open) row.firstChild.innerHTML = ICONS[STEP_ICON[step.id]]; // (fixed markup)
      road.append(row);
    });
    if (!CHAPTERS_OF[id]) return;
    const CH = CHAPTERS_OF[id];
    const rows = [...road.children];
    const nextI = steps.findIndex((x) => !x.arrived);
    const cur = CH.findIndex(([, ids]) => ids.some((k) => steps.some((x) => x.id === k && !x.arrived)));
    // the card of the next goal
    hero.replaceChildren();
    const nowStep = steps[nextI];
    const starSteps = steps.filter((x) => x.sim);
    const got = starSteps.reduce((n, x) => n + (starsOf(x) ?? 0), 0);
    const total = `★ ${got}/${starSteps.length * 3}`;
    if (!nowStep && id === "mars") {
      // all missions are there: the way home is the depot of the Mars base, filled by the methane plant (none at Jezero, which has no ice)
      const dry = !steps.some((x) => x.id === "fuel");
      const kg = marsDepotKg(sv);
      if (dry || kg >= MARS_HOME_KG) hero.append(el("b", "", `🏁 ${dry ? MT.doneDry : MT.done} · ${total}`));
      else {
        const pic = el("span", "sims-ico");
        pic.innerHTML = ICONS.plant; // (fixed markup)
        const bar = el("i", "sims-mini");
        const fill = el("b", "");
        fill.style.width = `${Math.round(Math.min(1, kg / MARS_HOME_KG) * 100)}%`;
        bar.append(fill);
        const text = el("div", "sims-hero-text");
        text.append(el("small", "", `🏠 ${MT.chap} · ${total}`), el("b", "", MT.home(Math.floor(kg).toLocaleString(lang), MARS_HOME_KG.toLocaleString(lang))), bar, el("small", "", MT.homeHint));
        hero.append(pic, text);
      }
    }
    else if (!nowStep && !marsOpen(sv)) {
      // all missions are there: the springboard to Mars is the depot of propellant (mission 11) that fills by itself while the plant runs
      const pic = el("span", "sims-ico");
      pic.innerHTML = ICONS.plant; // (fixed markup)
      const kg = moonDepotKg(sv);
      const bar = el("i", "sims-mini");
      const fill = el("b", "");
      fill.style.width = `${Math.round(Math.min(1, kg / MARS_FUEL_KG) * 100)}%`;
      bar.append(fill);
      const text = el("div", "sims-hero-text");
      text.append(el("small", "", `🔴 ${ft.mars} · ${total}`), el("b", "", ft.depot(Math.floor(kg).toLocaleString(lang), MARS_FUEL_KG.toLocaleString(lang))), bar, el("small", "", ft.marsHint));
      // how the depot fills, and why it does not: the plant needs spare power, an ice mine and more than ten days of stock. Before, only the
      // bar stood here, and a plant that stood still for lack of power left the player waiting for nothing
      const ps = plantState(sv.control?.base?.moon, sv.control?.delivered?.moon ?? {}, siteOf(sv, "moon"));
      const PT = PLANT_TX[lang] ?? PLANT_TX.en;
      const line = el("small", `sims-sub${ps.on ? "" : " low"}`);
      let fix = null;
      const load = (want) => () => {
        control.set((c) => ((c.loading ??= {})[id] = { ...(c.loading[id] ?? {}), ...want }));
        drawLoad();
        toRamp();
      };
      if (ps.on) {
        const days = Math.ceil(Math.max(0, MARS_FUEL_KG - kg) / ps.kgDay);
        line.textContent = PT.on(ps.kgDay, days, Math.max(1, Math.ceil((days * DAY_MS) / 60000)));
      } else if (ps.why === "power") ((line.textContent = PT.power(up(ps.addSolarM2, 50).toLocaleString(lang))), (fix = [PT.load, load({ solar: up(ps.addSolarM2, 50) })]));
      else if (ps.why === "stock") ((line.textContent = PT.stock(PLANT_MIN_STOCK)), (fix = [PT.load, load({ supply: 30 })]));
      else if (ps.why === "mine") ((line.textContent = PT.mine), (fix = [PT.load, load({ mine: 1 })]));
      else if (ps.why === "off") ((line.textContent = PT.off), (fix = [PT.turnOn, () => (explorer.update((s) => { const b = s.sims?.control?.base?.moon; if (b) s.sims.control.base.moon = togglePlant(b); }), drawRoad())]));
      else if (ps.why === "drill") ((line.textContent = PT.drill), (fix = [PT.toBase, () => (localStorage.setItem(MENU_KEY, "1"), show(1))]));
      else line.textContent = PT.other;
      text.append(line);
      if (fix) {
        const b = el("button", "sims-go sims-more", `${fix[0]} ›`);
        b.type = "button";
        b.addEventListener("click", fix[1]);
        text.append(b);
      }
      hero.append(pic, text);
    } else if (!nowStep) {
      hero.append(el("b", "", `🏁 ${ft.done} · ${total}`));
      // (the box of Mars is built after this one: it is looked up when the button is pressed)
      const go = el("button", "sims-go sims-more", `🔴 ${ft.marsGo}`);
      go.type = "button";
      go.addEventListener("click", () => {
        const mb = programmes.querySelector(".sims-plan.mars");
        if (mb) ((mb.open = true), mb.scrollIntoView({ block: "start", behavior: "smooth" }));
      });
      hero.append(go);
      // everything is there: the stars still missing are the next goal (the first workshop with less than three)
      const j = steps.findIndex((x) => x.sim && (starsOf(x) ?? 3) < 3);
      if (j >= 0) {
        const go = el("button", "sims-go sims-more", `★ ${ft.more} ›`);
        go.type = "button";
        go.addEventListener("click", () => rows[j].click());
        hero.append(go);
      }
    }
    else {
      const pic = el("span", "sims-ico");
      pic.innerHTML = ICONS[STEP_ICON[nowStep.id]] ?? ICONS.rocket; // (fixed markup)
      const go = el("button", "sims-go");
      go.type = "button";
      go.textContent = nowStep.stage === "send" ? (nowStep.kind === "survey" ? plan.stage.startGo : plan.stage.sendGo) : plan.stage.buildGo;
      go.addEventListener("click", () => rows[nextI].click());
      const bar = el("i", "sims-mini");
      const fill = el("b", "");
      fill.style.width = `${Math.round((steps.filter((x) => x.arrived).length / steps.length) * 100)}%`;
      bar.append(fill);
      const text = el("div", "sims-hero-text");
      text.append(el("small", "", `${ft.next} · ${total}`), el("b", "", plan[id].steps[nowStep.id]), bar);
      hero.append(pic, text, go);
    }
    {
      const ut = unlockText(lang);
      const have = starTotal(sv);
      const nx = nextUnlock(sv);
      unl.replaceChildren();
      if (!nx) unl.append(el("small", "", `🔓 ${ut.all}`));
      else {
        const bar = el("i", "sims-mini");
        const fill = el("b", "");
        fill.style.width = `${Math.round(Math.min(1, have / nx.stars) * 100)}%`;
        bar.append(fill);
        unl.append(el("small", "", `🔓 ${ut.next} · ★ ${have}/${nx.stars}`), el("b", "", ut.names[nx.id]), el("small", "", ut.where[nx.sim]), bar);
      }
    }
    // the chapters: a head with the count; the rows of a chapter show only when it is open (the one going on is)
    road.replaceChildren();
    CH.forEach(([key, ids], ci) => {
      const mine = ids.map((k) => steps.findIndex((x) => x.id === k)).filter((j) => j >= 0); // (a step may be left out: no ice mine on a plain without ice)
      if (!mine.length) return; // (a chapter with all its steps left out: the way home of Mars at Jezero)
      const nDone = mine.filter((j) => steps[j].arrived).length;
      const g = el("div", `sims-chap ${nDone === mine.length ? "done" : ci === cur ? "now" : "later"}`);
      if (chapShow[id]?.[key] ?? ci === cur) g.classList.add("show");
      const h = el("button", "sims-chap-head");
      h.type = "button";
      h.append(el("i", "", nDone === mine.length ? "✓" : String(ci + 1)), el("b", "", ft.chap[key] ?? MT.chap), el("small", "", `${nDone}/${mine.length}`));
      h.addEventListener("click", () => (g.classList.toggle("show"), ((chapShow[id] ??= {})[key] = g.classList.contains("show"))));
      g.append(h, ...mine.map((j) => rows[j]));
      road.append(g);
    });
    };
    drawRoad();
    // the cargo list: what goes there, and how many launches carry it
    const cg = cargoOf(plan, id, MT);
    // (the list of the cargo and the loading are one card: see below)
    // loading and sending: the amounts of every item go into the flights; the mission starts them, and what was loaded is delivered
    const ld = plan.load;
    const store = simStore(explorer, "control");
    const control = store;
    const loadBox = el("div", "sims-load");
    // one card that can be folded: the title stays, the rest goes
    const loadWrap = el("details", "sims-cargo sims-fold");
    // closed at first: it opens with "Fracht laden", with a suggestion, or by a tap on the title. The area is drawn again whenever the log
    // changes (a delivery, a save): what the visitor opened must stay open then (cargoOpen outlives the drawing)
    const justSent = cargoOpen[id] === "new"; // a mission was just sent to the list and the area is drawn again: scroll to the card again
    loadWrap.open = true; // (on the launch pad the card is always open)
    if (justSent) {
      cargoOpen[id] = true;
      setTimeout(() => loadWrap.isConnected && loadWrap.scrollIntoView({ block: "start", behavior: "smooth" }), 80);
    }
    loadWrap.addEventListener("toggle", () => (cargoOpen[id] = loadWrap.open ? cargoOpen[id] || true : false));
    const loadHead = el("summary", "");
    loadWrap.append(loadHead, loadBox);
    const watchBox = el("div", "sims-cargo sims-watch");
    const ownBox = el("details", "sims-cargo sims-own"); // at the very bottom, folded: the history of the own missions
    const ow = plan.load.own;
    // the own missions of this programme: open them in the workshop, or delete them (the standard missions cannot be deleted)
    const drawOwn = () => {
      const sims = explorer.getState().sims ?? {};
      const mine = (sims.control?.custom ?? []).filter((m) => m.programme === id && m.kind === "rocket");
      ownBox.hidden = !mine.length;
      ownBox.replaceChildren(el("summary", "", `📜 ${ow.log} · ${ow.head} (${mine.length})`));
      for (const m of mine) {
        const done = !!sims.rocket?.done?.[m.id];
        const row = el("div", `sims-own-row${done ? " done" : ""}`);
        const text = el("div", "sims-load-name");
        const ticket = el("span", "sims-ico");
        ticket.innerHTML = ICONS.rocket; // (fixed markup)
        row.append(ticket);
        text.append(el("span", "", ow.title(m.payloadT.toLocaleString(lang), ow.world[id])), el("small", "", ow.goal(Math.round(m.cargoKg).toLocaleString(lang), m.launches, (id === "mars" ? MARS_MS : MOON_MS).toLocaleString(lang))), el("small", "", done ? `✓ ${ow.done}` : ow.todo));
        const open = el("button", "sims-build");
        open.type = "button";
        open.textContent = ow.open;
        open.addEventListener("click", () => {
          wantMission(m.id);
          enter(open, SIMS.find((x) => x.id === "rocket"));
        });
        const del = el("button", "sims-del");
        del.type = "button";
        del.textContent = ow.del;
        let sure = 0;
        del.addEventListener("click", () => {
          if (!sure) {
            sure = 1;
            del.textContent = ow.sure;
            setTimeout(() => ((sure = 0), (del.textContent = ow.del)), 4000);
            return;
          }
          control.set((c) => Object.assign(c, removeMission(c, m.id)));
          simStore(explorer, "rocket").set((s) => {
            for (const k of ["done", "built", "builtOf", "stars"]) delete s[k]?.[m.id];
          });
          drawOwn();
          drawLoad();
        });
        const btns = el("div", "sims-stepper");
        btns.append(open, del);
        row.append(text, btns);
        ownBox.append(row);
      }
    };
    const wt = plan.watch;
    const drawWatch = () => {
      const sims = explorer.getState().sims ?? {};
      const have = sims.control?.delivered?.[id];
      const st = sims.control?.base?.[id];
      const at = BASE_AT[lang] ?? BASE_AT.en;
      const siteId = sims.control?.survey?.[id];
      const pic = el("span", "sims-ico");
      pic.innerHTML = ICONS.base; // (fixed markup)
      const nm = el("div", "");
      nm.append(el("b", "", plan[id].steps.base), el("small", "", `${at[id] ?? id} · ${at.sites[siteId] ?? at.none}`));
      baseSum.replaceChildren(pic, nm);
      watchBox.replaceChildren(el("strong", "", `📡 ${wt.head}`));
      alarm.hidden = true;
      // the base as it is: only what has landed stands there (the 3D scene of the moon base, in its live view)
      // a problem on the base can be solved from the live view too (the same two ways as in this tab: the crew mends it, or a flight brings
      // the parts). trouble.info() gives the words and what is possible, or null when there is none.
      const trouble = {
        info: () => {
          const s0 = explorer.getState().sims?.control;
          const b = s0?.base?.[id];
          if (!b?.incident) return null;
          const inc = INCIDENTS[b.incident.id];
          const [title, body] = incidentText(wt, id, b.incident.id);
          const list = Object.entries(inc.needs).map(([k, v]) => `${v.toLocaleString(lang)}${plan.load.units[k] ? " " + plan.load.units[k] : ""} ${k === "supply" ? plan.load.supply : cg.items[k]}`).join(", ");
          return { title, body, crew: crewCan(b, s0.delivered?.[id] ?? {}) ? `${wt.crew} (−${inc.crew.health} % ${wt.cost})` : null, flight: `${wt.flight} ${list}`, load: wt.load };
        },
        crew: () => (control.set((c) => ((c.base ??= {})[id] = repairByCrew(c.base[id], c.delivered[id]))), drawWatch(), drawLoad()),
        // (the scene closes itself after this: the loading list is in the tab of the launch)
        load: () => {
          const b = explorer.getState().sims?.control?.base?.[id];
          if (!b?.incident) return;
          control.set((c) => ((c.loading ??= {})[id] = { ...INCIDENTS[b.incident.id].needs }));
          drawLoad();
          toRamp();
        },
      };
      const seeBtn = el("button", "sims-build");
      seeBtn.type = "button";
      seeBtn.textContent = `🌙 ${wt.live}`;
      seeBtn.className = "sims-see"; // the first thing in the tab of the base
      seeBtn.addEventListener("click", () => {
        wantMission(id);
        enter(seeBtn, SIMS.find((x) => x.id === "moonbase"), { live: { programme: id, trouble, ...layoutOf(explorer, id), site: () => siteOf(explorer.getState().sims, id), siteId: () => explorer.getState().sims?.control?.survey?.[id], iceTripDays: ICE_TRIP_DAYS, reactor: { state: () => { const bs = explorer.getState().sims?.control?.base?.[id]; return bs ? { has: true, boost: !!bs.boost, wear: bs.wear ?? 0 } : { has: false }; }, boost: () => explorer.update((s) => { const bs = s.sims?.control?.base?.[id]; if (bs) s.sims.control.base[id] = toggleBoost(bs); }), service: () => explorer.update((s) => { const bs = s.sims?.control?.base?.[id]; if (bs) s.sims.control.base[id] = serviceReactor(bs); }) }, scope: { state: () => { const bs = explorer.getState().sims?.control?.base?.[id]; return bs ? { has: true, night: isNight(bs.day), nightIn: nightIn(bs.day), can: canObserve(bs), done: bs.observedDay === bs.day, science: bs.science ?? 0 } : { has: false }; }, observe: () => explorer.update((s) => { const bs = s.sims?.control?.base?.[id]; if (bs) s.sims.control.base[id] = observe(bs); }) }, care: { gain: REST_GAIN, state: () => { const bs = explorer.getState().sims?.control?.base?.[id]; return bs ? { has: true, health: bs.health ?? 0, air: bs.air ?? 0, energy: bs.energy ?? 0, stock: bs.supplyLeft ?? 0, can: canRest(bs), left: restLeft(bs), incident: bs.incident?.id ?? null } : { has: false }; }, rest: () => explorer.update((s) => { const bs = s.sims?.control?.base?.[id]; if (bs) s.sims.control.base[id] = restCrew(bs); }) }, panels: { loss: DUST_LOSS, saver: SAVER_FACTOR, state: () => { const sm = explorer.getState().sims; const bs = sm?.control?.base?.[id]; const hv = sm?.control?.delivered?.[id] ?? {}; const pw = power(hv, siteOf(sm, id), { dust: bs?.dust, saver: bs?.saver, boost: bs?.boost, wear: bs?.wear }); return { has: !!bs, dust: bs?.dust ?? 0, saver: !!bs?.saver, ratio: pw.ratio, nightRatio: pw.batteryRatio, loadW: pw.loadW, avgW: pw.avgW }; }, clean: () => explorer.update((s) => { const bs = s.sims?.control?.base?.[id]; if (bs) s.sims.control.base[id] = cleanPanels(bs); }), saver: () => explorer.update((s) => { const bs = s.sims?.control?.base?.[id]; if (bs) s.sims.control.base[id] = toggleSaver(bs); }) }, fleet: () => { const sm = explorer.getState().sims ?? {}; const now = Date.now(); const rs = rocketChoices(sm, id).filter((r) => r.reach); const back = rs.map((r) => Math.max(0, ((sm.control?.away?.[r.id] ?? 0) - now) / 1000)); return { total: rs.length, away: back.filter((x) => x > 0), load: Object.values(sm.control?.loading?.[id] ?? {}).reduce((n, x) => n + (x > 0 ? 1 : 0), 0) }; }, status: () => { const b = explorer.getState().sims?.control?.base?.[id]; return b ? { day: b.day ?? 0, energy: b.energy ?? 0, air: b.air ?? 0, health: b.health ?? 0, stock: b.supplyLeft ?? 0, incident: b.incident?.id ?? null } : null; }, farm: { growDays: FARM_GROW_DAYS, costDays: FARM_WATER_DAYS, yieldDays: FARM_YIELD_DAYS, state: () => { const b = explorer.getState().sims?.control?.base?.[id]; return { has: !!b, watered: !!b?.farm, growth: farmGrowth(b), stock: b?.supplyLeft ?? 0 }; }, water: () => explorer.update((s) => { const b = s.sims?.control?.base?.[id]; if (b) s.sims.control.base[id] = waterFarm(b); }), harvest: () => explorer.update((s) => { const b = s.sims?.control?.base?.[id]; if (b) s.sims.control.base[id] = harvestFarm(b); }) }, plant: plantHook(explorer, id), collectIce: () => explorer.update((s) => { const b = s.sims?.control?.base?.[id]; if (b) s.sims.control.base[id] = addIce(b); }), have: () => explorer.getState().sims?.control?.delivered?.[id] ?? {}, incident: () => explorer.getState().sims?.control?.base?.[id]?.incident?.id ?? null } });
      });
      watchBox.append(seeBtn);
      if (!st || !running(have)) return void watchBox.append(el("p", "hint", wt.quiet));
      {
        const pwA = power(have, siteOf(explorer.getState().sims, id));
        const lowT = (FLOW[lang] ?? FLOW.en).low;
        const msg = st.incident ? incidentText(wt, id, st.incident.id)[0] : pwA.short > 0 ? lowT.power : Math.floor(st.supplyLeft) <= 5 ? lowT.supply : "";
        alarm.hidden = !msg;
        alarm.textContent = msg ? `⚠ ${msg} ›` : "";
        if (msg) baseSum.append(el("small", "sims-base-warn", `⚠ ${msg}`));
      }
      const meters = el("div", "sims-meters");
      for (const [k, label] of [["energy", wt.energy], ["air", wt.air], ["health", wt.health]]) {
        const m = el("div", `sims-meter${st[k] < 35 ? " low" : ""}`);
        const bar = el("i", "");
        const fill = el("b", "");
        fill.style.width = `${Math.round(st[k])}%`;
        bar.append(fill);
        m.append(el("span", "", `${label} ${Math.round(st[k])} %`), bar);
        meters.append(m);
      }
      // the facts of the base as four tiles: day, stock (with the mine), power (with the night battery); red when something is short
      {
        const pw = power(have, siteOf(explorer.getState().sims, id));
        const TP = { en: ["Power", "made", "needed", "night battery", "too little power: the energy falls"], de: ["Strom", "erzeugt", "Bedarf", "Nacht-Speicher", "zu wenig Strom: die Energie sinkt"], ja: ["電力", "発電", "需要", "夜間バッテリー", "電力不足：エネルギーが減っています"], bg: ["Ток", "произвеждан", "нужен", "батерия за нощта", "малко ток: енергията пада"] }[lang] ?? ["Power", "made", "needed", "night battery", "too little power"];
        const TM = { en: ["Ice mine", "days of stock a day", "stopped: the rig is broken"], de: ["Eis-Mine", "Tage Vorrat am Tag", "steht: der Bohrer ist kaputt"], ja: ["氷の鉱山", "日分の備蓄 / 日", "停止中：掘削機の故障"], bg: ["Ледена мина", "дни запас на ден", "спряна: сондата е повредена"] }[lang] ?? ["Ice mine", "days of stock a day", "stopped"];
        const kw = (w) => (w / 1000).toLocaleString(lang, { maximumFractionDigits: 1 });
        const stock = Math.floor(st.supplyLeft);
        const tile = (cls, key, big, unit, sub) => {
          const t = el("div", `sims-tile ${cls}`);
          const pic = el("span", "sims-ico");
          pic.innerHTML = ICONS[key] ?? ""; // (fixed markup)
          const num = el("div", "sims-tile-num");
          num.append(el("b", "", big), el("small", "", unit));
          t.append(pic, num);
          for (const s of sub) t.append(s);
          return t;
        };
        const facts = el("div", "sims-facts");
        facts.append(tile("", "day", String(st.day), wt.day, []));
        // (a propellant plant that runs takes the water of one mine: that mine feeds the depot, not the stock)
        const minesToStock = Math.min(have.mine, 5) - (plantState(st, have, siteOf(explorer.getState().sims, id)).on ? 1 : 0);
        const mineLine = have.mine > 0 ? [el("small", `sims-sub${st.incident?.id === "drill" ? " low" : ""}`, st.incident?.id === "drill" ? `⛏ ✗` : minesToStock > 0 ? `⛏ +${(MINE_DAYS * minesToStock).toLocaleString(lang)}/${wt.day}` : `⛏ → ⛽`)] : [];
        facts.append(tile(stock <= 5 ? "low" : "", "supply", String(stock), wt.days, mineLine));
        const bar = el("i", "sims-mini");
        const fill = el("b", "");
        fill.style.width = `${Math.round(Math.min(1, pw.batteryRatio) * 100)}%`;
        bar.append(fill);
        const pt = tile(pw.short > 0 ? "low" : "", "power", `${kw(pw.avgW)}/${kw(pw.loadW)}`, "kW", [el("small", "sims-sub", `${TP[3]} ${Math.round(Math.min(1, pw.batteryRatio) * 100)} %`), bar]);
        pt.title = `${TP[1]} / ${TP[2]}`;
        facts.append(pt);
        if (have.plant > 0) {
          const pl = plantState(st, have, siteOf(explorer.getState().sims, id));
          const TF = { en: ["Propellant", "kg a day", "stopped"], de: ["Treibstoff", "kg am Tag", "steht"], ja: ["推進剤", "kg / 日", "停止中"], bg: ["Гориво", "kg на ден", "спряна"] }[lang] ?? ["Propellant", "kg a day", "stopped"];
          if (id === "mars") TF[0] = { en: "Methane", de: "Methan", ja: "メタン", bg: "Метан" }[lang] ?? "Methane"; // (the plant of Mars makes methane and oxygen from ice and air)
          const ft = tile(pl.on ? "" : "low", "plant", Math.round(pl.depotKg).toLocaleString(lang), `kg ${TF[0]}`, [el("small", `sims-sub${pl.on ? "" : " low"}`, pl.on ? `+${pl.kgDay} ${TF[1]}` : `⏸ ${TF[2]}`)]);
          ft.title = TF[0];
          facts.append(ft);
        }
        watchBox.append(meters, facts);
        // a warning always comes with what to do about it, and a button to the loading list
        const tips = [];
        const prefill = {}; // what the button puts into the loading list
        const TIP = {
          en: { bat: (n) => `load ${n.toLocaleString(lang)} kWh of batteries`, gen: (m, r) => `load ${m.toLocaleString(lang)} m² of panels or ${r} reactor${r > 1 ? "s" : ""}`, food: "load supplies (or an ice mine)", head: "Suggestion", go: "Use suggestion" },
          de: { bat: (n) => `${n.toLocaleString(lang)} kWh Batterien laden`, gen: (m, r) => `${m.toLocaleString(lang)} m² Solarpanele oder ${r} Reaktor${r > 1 ? "en" : ""} laden`, food: "Vorräte laden (oder eine Eis-Mine)", head: "Vorschlag", go: "Vorschlag übernehmen" },
          ja: { bat: (n) => `バッテリー ${n.toLocaleString(lang)} kWh を積む`, gen: (m, r) => `太陽電池 ${m.toLocaleString(lang)} m² か原子炉 ${r} 基を積む`, food: "備蓄を積む（または氷の鉱山）", head: "提案", go: "提案を使う" },
          bg: { bat: (n) => `натовари ${n.toLocaleString(lang)} kWh батерии`, gen: (m, r) => `натовари ${m.toLocaleString(lang)} m² панели или ${r} реактор${r > 1 ? "а" : ""}`, food: "натовари запаси (или ледена мина)", head: "Предложение", go: "Приеми" },
        }[lang] ?? null;
        const T2 = TIP ?? { bat: (n) => `load ${n} kWh of batteries`, gen: (m, r) => `load ${m} m² of panels or ${r} reactor`, food: "load supplies", head: "Suggestion", go: "Use suggestion" };
        if (pw.short > 0) {
          watchBox.append(el("small", "sims-sub low", `⚠ ${TP[4]}`));
          if (pw.batteryRatio < 1 && pw.addBatteryKwh > 0) (tips.push(T2.bat(pw.addBatteryKwh)), (prefill.battery = up(pw.addBatteryKwh, 100)));
          if (pw.ratio < 1) (tips.push(T2.gen(pw.addSolarM2, pw.addReactors)), (prefill.solar = up(pw.addSolarM2, 50)));
        }
        if (stock <= 5) (tips.push(T2.food), (prefill.supply = 30));
        if (tips.length) {
          const row = el("div", "sims-tip");
          row.append(el("span", "", `💡 ${T2.head}: ${tips.join(" · ")}`));
          const go = el("button", "sims-build sims-short");
          go.type = "button";
          go.textContent = T2.go;
          go.addEventListener("click", () => {
            control.set((c) => ((c.loading ??= {})[id] = { ...(c.loading[id] ?? {}), ...prefill })); // the suggestion is filled in; the flight itself is still started by hand
            drawLoad();
            toRamp();
          });
          row.append(go);
          watchBox.append(row);
        }
      }
      if (st.incident) {
        const inc = INCIDENTS[st.incident.id];
        const box2 = el("div", "sims-incident");
        box2.append(el("strong", "", `⚠ ${incidentText(wt, id, st.incident.id)[0]}`), el("span", "", incidentText(wt, id, st.incident.id)[1]));
        if (crewCan(st, have)) {
          const fix = el("button", "sims-go");
          fix.type = "button";
          fix.textContent = `${wt.crew} (−${inc.crew.health} % ${wt.cost})`;
          fix.addEventListener("click", () => (control.set((c) => ((c.base ??= {})[id] = repairByCrew(c.base[id], c.delivered[id]))), drawWatch(), drawLoad()));
          box2.append(fix);
        }
        const needs = Object.entries(inc.needs);
        const list = needs.map(([k, v]) => `${v.toLocaleString(lang)}${plan.load.units[k] ? " " + plan.load.units[k] : ""} ${k === "supply" ? plan.load.supply : cg.items[k]}`).join(", ");
        box2.append(el("span", "hint", `${wt.flight} ${list}`));
        const set = el("button", "sims-build");
        set.type = "button";
        set.textContent = wt.load;
        set.addEventListener("click", () => {
          control.set((c) => ((c.loading ??= {})[id] = Object.fromEntries(needs)));
          drawLoad();
          toRamp();
        });
        box2.append(set);
        watchBox.append(box2);
      }
      // the earlier reports in a closed list: they take no room until they are wanted
      const past = (st.log ?? []).slice(0, 8);
      if (past.length) {
        const hist = el("details", "sims-history");
        hist.append(el("summary", "", `${{ en: "Earlier reports", de: "Frühere Meldungen", ja: "過去の報告", bg: "По-ранни съобщения" }[lang] ?? "Earlier reports"} (${past.length})`));
        for (const l of past) hist.append(el("p", "hint", `${wt.day} ${l.day}: ${incidentText(wt, id, l.id)?.[0] ?? l.id} · ${wt.how[l.how]}`));
        watchBox.append(hist);
      }
    };
    window.addEventListener("basewatch", (e) => {
      if (!watchBox.isConnected) return;
      if (e.detail.programme === id) drawWatch();
      if (e.detail.programme === "moon" && id === "moon" && !marsOpen(explorer.getState().sims)) drawRoad(); // (the depot that opens Mars grows: its bar and its line follow)
    });
    let msg = "";
    const AWAY_MSG = "\u0000away"; // (the note of a rocket on its way back: its time is written anew each time the card is drawn)
    // what can be loaded beyond the design: the parts an open incident needs, batteries and panels for a power gap, and more stock (it is eaten every day)
    const spareFor = (have, open) => {
      const extra = { ...(open ? INCIDENTS[open.id].needs : {}) };
      if (running(have)) {
        const pw = power(have, siteOf(explorer.getState().sims, id));
        extra.battery = (extra.battery ?? 0) + up(pw.addBatteryKwh, 100);
        if (pw.ratio < 1) extra.solar = (extra.solar ?? 0) + up(pw.addSolarM2, 50);
        // the propellant plant runs on spare power only: what it lacks can go as panels
        const pl = plantState(explorer.getState().sims?.control?.base?.[id], have, siteOf(explorer.getState().sims, id));
        if (pl.why === "power") extra.solar = (extra.solar ?? 0) + up(pl.addSolarM2, 50);
        extra.supply = (extra.supply ?? 0) + 60;
      }
      return extra;
    };
    let awayTimer = 0;
    const drawLoad = () => {
      drawOwn();
      const sims = explorer.getState().sims ?? {};
      const have = sims.control?.delivered?.[id] ?? {};
      const designed = sims.moonbase?.[id === "mars" ? "lastMars" : "last"];
      const choices = roverChoices(sims);
      const chosen = choices.find((c) => c.id === sims.control?.roverPick?.[id]) ?? choices[0] ?? null;
      const open = sims.control?.base?.[id]?.incident;
      // on top of the design: spare parts for an incident, and what the base is short of (power) or eats every day (stock)
      const openItems = {};
      for (const ms of missions(sims, id)) if (ms.item && ms.open && !ms.arrived && ms.stage !== "locked") openItems[ms.item] = true; // the items whose mission is open can go
      // on the Moon the base stands where the orbiter chose, whatever site the last design of the workshop had: a design "at the equator" left
      // the ice mine with nothing to load (0 of 0), and the mission of the ice stayed open for good
      const pl = cargoPlan(designed ? { ...designed, site: siteOf(sims, id) } : designed, id, chosen, spareFor(have, open), openItems);
      // a base that is not there yet goes with the panels and batteries it needs to last at its site: the camp of the workshop passes with a
      // stay of two weeks, the base on the Moon stays (it landed with a third of the power it needed and nothing for the night)
      if (!running(have)) {
        const fut = { ...have };
        for (const k of ["crew", "modules", "solar", "battery"]) fut[k] = Math.max(have[k] ?? 0, pl[k].need);
        const pw = power(fut, siteOf(sims, id));
        if (pw.addBatteryKwh > 0) pl.battery.need += up(pw.addBatteryKwh, 100); // (as part of the base: the row says "0 / 700 kWh", not "0 / 0")
        if (pw.ratio < 1) pl.solar.need += up(pw.addSolarM2, 50);
      }
      const loading = clampLoad(pl, have, sims.control?.loading?.[id]);
      // the list shows only what the open missions need (and what is loaded or already there): the rest comes with its mission, so the order of the
      // road is kept (before, the base could be loaded on the first flight)
      const roadMs = CHAPTERS_OF[id] ? missions(sims, id) : null;
      const BASE_ROWS = ["crew", "modules", "solar", "battery", "supply"];
      const showRow = (k) => !roadMs || (have[k] ?? 0) > 0 || (loading[k] ?? 0) > 0 || (pl[k].extra ?? 0) > 0 || roadMs.some((m) => m.stage !== "locked" && (m.item === k || (m.id === "base" && BASE_ROWS.includes(k))));
      const rockets = rocketChoices(sims, id).filter((r) => r.reach); // only the rockets that are allowed for this mission (they have the speed for the way)
      // a rocket that has just flown a mission is on its way back for a few minutes
      const nowMs = Date.now();
      const left = (r) => Math.max(0, (sims.control?.away?.[r.id] ?? 0) - nowMs);
      const mmss = (ms) => `${Math.floor(ms / 60000)}:${String(Math.ceil((ms % 60000) / 1000) % 60).padStart(2, "0")}`;
      const free = rockets.filter((r) => !left(r));
      const rocket = pickRocket(free, sims.control?.rocketPick?.[id]); // one of the rockets that exist: the choice of the menu
      const allAway = rockets.length > 0 && !free.length;
      clearTimeout(awayTimer);
      if (rockets.some(left)) awayTimer = setTimeout(() => loadBox.isConnected && drawLoad(), 1000);
      const shp = shipment(pl, loading, rocket, PROGRAMMES[id].cargo);
      loadBox.replaceChildren();
      // a button beside the title: loads everything that is still missing, for every item that is listed below (it must not fold the card)
      const fillBtn = el("button", "sims-fill", FILL_TEXT[lang] ?? FILL_TEXT.en);
      fillBtn.type = "button";
      fillBtn.title = FILL_TIP[lang] ?? FILL_TIP.en;
      fillBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        msg = "";
        cargoOpen[id] = true;
        loadWrap.open = true;
        store.set((c) => {
          const all = { ...(c.loading ??= {})[id] };
          for (const item of CARGO_ITEMS) if (showRow(item) && ((pl[item].need > 0 && !(LATE.has(item) && !openItems[item])) || pl[item].extra || item === "supply")) all[item] = room(pl, have, item);
          c.loading[id] = all;
        });
        drawLoad();
      });
      // (with Mars open there are two cargo cards in the spaceport: the title says which programme)
      loadHead.replaceChildren(el("strong", "", LOCKED.has("mars") ? ld.head : `${ld.head} · ${plan[id].title}`), fillBtn);
      if (rockets.length) {
        // which rocket: one of the saved ones, with its payload and whether it has the speed for the way
        const rr = el("div", "sims-load-row");
        const nm = el("div", "sims-load-name");
        const sel = el("select", "sims-pick");
        for (const r of rockets) {
          const o = el("option", "", left(r) ? `🚀 ${r.name} · ${ld.away(mmss(left(r)))}` : `${r.name} · ${r.payloadT.toLocaleString(lang)} t · ${r.reach ? "✓" : "✗"} ${r.reach ? ld.reach[id] : ld.noReach}`);
          o.value = r.id;
          o.disabled = left(r) > 0;
          o.selected = rocket?.id === r.id || (allAway && r === rockets[0]);
          sel.append(o);
        }
        sel.setAttribute("aria-label", ld.rocket);
        sel.addEventListener("change", () => (store.set((c) => ((c.rocketPick ??= {})[id] = sel.value)), drawLoad()));
        nm.append(el("span", "", ld.rocket), sel);
        const rpic = el("span", "sims-ico");
        rpic.innerHTML = ICONS.rocket; // (fixed markup)
        rr.append(rpic, nm);
        loadBox.append(rr);
        // the rockets that are on their way home: a flight from the Moon to the Earth (the picture moves by itself, set to the time that has passed) and the time left
        for (const r of rockets.filter(left)) {
          const box = el("div", "sims-away");
          const head = el("div", "sims-away-head");
          head.append(el("span", "", `🚀 ${r.name}`), el("b", "sims-away-time", mmss(left(r))));
          const track = el("div", "sims-away-track");
          const fly = el("span", "sims-away-rocket", "🚀");
          const gone = (RETURN_MS - left(r)) / 1000;
          fly.style.animation = `sims-away-fly ${RETURN_MS / 1000}s linear ${-Math.max(0, gone)}s forwards`;
          track.append(el("i", "sims-away-moon"), fly, el("i", "sims-away-earth"));
          box.append(head, track, el("small", "", ld.awayNote));
          loadBox.append(box);
        }
      }
      const setLoad = (item, v) => ((msg = ""), store.set((c) => ((c.loading ??= {})[id] = { ...(c.loading[id] ?? {}), [item]: v })));
      for (const item of CARGO_ITEMS) {
        if (!showRow(item)) continue;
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
        const label = el("span", "", item === "supply" ? ld.supply : cg.items[item]);
        let pickEl = null;
        if (item === "rover") {
          // which rover: one of those that were built and saved in the rover workshop, chosen in the row itself
          if (choices.length) {
            pickEl = el("select", "sims-pick");
            for (const c of choices) {
              const o = el("option", "", `${c.name} · ${c.kg.toLocaleString(lang)} ${cg.kg}`);
              o.value = c.id;
              o.selected = chosen?.id === c.id;
              pickEl.append(o);
            }
            pickEl.setAttribute("aria-label", ld.which);
            pickEl.addEventListener("change", () => (store.set((c) => ((c.roverPick ??= {})[id] = pickEl.value)), drawLoad()));
          } else label.textContent = `${cg.items.rover} · ${ld.noRover}`;
        }
        const there = have[item] ?? 0;
        const kg = Math.round(pl[item].need * pl[item].kg1);
        const sub = `${cg.there} ${there.toLocaleString(lang)} / ${Math.max(pl[item].need, there).toLocaleString(lang)}${unit} · ${kg.toLocaleString(lang)} ${cg.kg}${item === "reactor" || item === "mine" ? " · " + cg.opt : ""}`;
        const name = el("div", "sims-load-name");
        name.append(label);
        if (pickEl) name.append(pickEl);
        name.append(el("small", "", sub));
        const stepper = el("div", "sims-stepper");
        // the amount can also be typed (exact value): the box takes it within what is possible
        const typed = el("input", "sb-box sims-qty-box");
        typed.type = "number";
        typed.min = "0";
        typed.max = String(max);
        typed.step = String(pl[item].step || 1);
        typed.value = String(loading[item]);
        typed.setAttribute("aria-label", label.textContent);
        typed.addEventListener("keydown", (ev) => (ev.stopPropagation(), ev.key === "Enter" && typed.blur()));
        typed.addEventListener("change", () => {
          const v = parseFloat(typed.value);
          if (Number.isFinite(v)) setLoad(item, Math.max(0, Math.min(max, Math.round(v))));
          drawLoad();
        });
        stepper.append(less, typed, unit ? el("small", "", unit.trim()) : "", more);
        const pic = el("span", "sims-ico");
        pic.innerHTML = ICONS[item] ?? ""; // (fixed markup)
        row.append(pic, name, stepper);
        if ((pl[item].need > 0 && !(LATE.has(item) && !openItems[item])) || pl[item].extra || item === "supply" || there > 0) loadBox.append(row); // (what is there is always listed: "60 / 60 m²", not "60 / 10")
      }
      // (the weight of the whole base only while the base itself is still to be sent: later missions bring one part, and the line was noise)
      const dl0 = sims.control?.delivered?.[id] ?? {};
      if (!((dl0.crew ?? 0) > 0 && (dl0.modules ?? 0) > 0)) loadBox.append(el("p", "hint sims-baseline", cg.base(Math.round(manifest(sims, id).baseKg).toLocaleString(lang)) + " " + (designed ? cg.mine : cg.example)));
      if (shp.perLaunchKg) loadBox.append(el("p", "hint", ld.total(Math.round(shp.kg).toLocaleString(lang), Math.round(shp.perLaunchKg).toLocaleString(lang), shp.launches.toLocaleString(lang))));
      else if (shp.kg <= 0) loadBox.append(el("p", "hint", ld.needRocket)); // with a load but no rocket the advice below says it
      // the rocket: what size would do, and the way to the rocket workshop when there is none or when it is small for this load
      const share = PROGRAMMES[id].cargo;
      const oneT = Math.ceil(shp.kg / share / 1000); // payload (t) of a rocket that carries it all in one launch
      const fewT = Math.ceil(shp.kg / share / 3000); // and in three
      const small = rocket && shp.launches > 3;
      if (shp.kg > 0 && !allAway && (!rocket || small)) {
        const adv = el("div", "sims-advice");
        adv.append(el("span", "", rocket ? ld.small(rocket.payloadT.toLocaleString(lang), shp.launches.toLocaleString(lang), oneT.toLocaleString(lang), fewT.toLocaleString(lang)) : ld.advice(oneT.toLocaleString(lang), fewT.toLocaleString(lang))));
        const rstep = allSteps.find((s) => s.sim === "rocket");
        if (rstep) {
          const build = el("button", "sims-build");
          build.type = "button";
          build.textContent = ld.build;
          build.addEventListener("click", () => {
            // the rocket for this load becomes a mission of its own (with the help of the workshop); the same open one is changed, not doubled
            let mission = null;
            store.set((c) => {
              const r = upsertRocketMission(c, id, Math.max(fewT, 1), shp.kg, 3, explorer.getState().sims?.rocket?.done ?? {});
              c.custom = r.custom;
              mission = r.mission;
            });
            wantMission(mission.id);
            enter(build, SIMS.find((x) => x.id === rstep.sim));
          });
          adv.append(build);
        }
        loadBox.append(adv);
      }
      if (id === "mars" && shp.launches > 0 && !moonDry(sims)) {
        // the stop at the Moon: what these flights take from the depot of the Moon base
        const need = refuelNeedKg(shp.launches);
        const haveKg = Math.floor(moonDepotKg(sims));
        loadBox.append(el("p", `hint sims-refuel${haveKg < need ? " low" : ""}`, MT.refuel(need.toLocaleString(lang), haveKg.toLocaleString(lang))));
      }
      const go = el("button", "sims-go");
      go.type = "button";
      go.textContent = ld.go;
      // without a rocket the button looked ready and did nothing: it now leads to the workshop (or waits, when the advice above has that button)
      const workshop = !rocket && !allAway && allSteps.find((s) => s.sim === "rocket");
      if (workshop && shp.kg <= 0) go.textContent = ld.build;
      else if (workshop) go.disabled = true;
      go.addEventListener("click", () => {
        if (workshop && shp.kg <= 0) return void enter(go, SIMS.find((x) => x.id === workshop.sim));
        if (!rocket && allAway) return void ((msg = AWAY_MSG), drawLoad());
        if (!rocket) return void ((msg = ld.needRocket), drawLoad());
        if (!rocket.reach) return void ((msg = ld.noReachMsg), drawLoad());
        if (shp.kg <= 0) return void ((msg = ld.empty), drawLoad());
        if (id === "mars" && !canRefuel(explorer.getState().sims, shp.launches)) return void ((msg = MT.short), drawLoad());
        // the start is shown with the scenes of the island: the rocket on its pad, the launch into orbit (rocket island), then the base on the
        // Moon, where the cargo lands. The load is booked when it lands (or at once when the film is closed early).
        let booked = false;
        const bookOnce = () => {
          if (booked) return;
          booked = true;
          flightLive = false;
          store.set((c) => {
            applyBooking(c, id, rocket?.id, loading, shp.launches);
            delete c.flight;
          });
        };
        flightLive = true;
        store.set((c) => (c.flight = { id, rocket: rocket?.id ?? null, loading: { ...loading }, launches: shp.launches, at: Date.now() }));
        const refresh = () => {
          msg = ld.sent(shp.launches.toLocaleString(lang));
          drawRoad();
          drawLoad();
          drawWatch();
        };
        const live = { next: () => { const m = missions(explorer.getState().sims, id).find((x) => !x.arrived); return m ? plan[id].steps[m.id] : (id === "moon" ? { en: "Leap to Mars", de: "Sprung zum Mars", ja: "火星へ", bg: "Скок към Марс" } : { en: "Mission control", de: "Missionskontrolle", ja: "ミッション管理", bg: "Мисионен контрол" })[lang] ?? null; }, toControl: () => (localStorage.setItem(MENU_KEY, "0"), show(0)), launches: shp.launches, before: { ...(explorer.getState().sims?.control?.delivered?.[id] ?? {}) }, programme: id, ...layoutOf(explorer, id), site: () => siteOf(explorer.getState().sims, id), siteId: () => explorer.getState().sims?.control?.survey?.[id], iceTripDays: ICE_TRIP_DAYS, reactor: { state: () => { const bs = explorer.getState().sims?.control?.base?.[id]; return bs ? { has: true, boost: !!bs.boost, wear: bs.wear ?? 0 } : { has: false }; }, boost: () => explorer.update((s) => { const bs = s.sims?.control?.base?.[id]; if (bs) s.sims.control.base[id] = toggleBoost(bs); }), service: () => explorer.update((s) => { const bs = s.sims?.control?.base?.[id]; if (bs) s.sims.control.base[id] = serviceReactor(bs); }) }, scope: { state: () => { const bs = explorer.getState().sims?.control?.base?.[id]; return bs ? { has: true, night: isNight(bs.day), nightIn: nightIn(bs.day), can: canObserve(bs), done: bs.observedDay === bs.day, science: bs.science ?? 0 } : { has: false }; }, observe: () => explorer.update((s) => { const bs = s.sims?.control?.base?.[id]; if (bs) s.sims.control.base[id] = observe(bs); }) }, care: { gain: REST_GAIN, state: () => { const bs = explorer.getState().sims?.control?.base?.[id]; return bs ? { has: true, health: bs.health ?? 0, air: bs.air ?? 0, energy: bs.energy ?? 0, stock: bs.supplyLeft ?? 0, can: canRest(bs), left: restLeft(bs), incident: bs.incident?.id ?? null } : { has: false }; }, rest: () => explorer.update((s) => { const bs = s.sims?.control?.base?.[id]; if (bs) s.sims.control.base[id] = restCrew(bs); }) }, panels: { loss: DUST_LOSS, saver: SAVER_FACTOR, state: () => { const sm = explorer.getState().sims; const bs = sm?.control?.base?.[id]; const hv = sm?.control?.delivered?.[id] ?? {}; const pw = power(hv, siteOf(sm, id), { dust: bs?.dust, saver: bs?.saver, boost: bs?.boost, wear: bs?.wear }); return { has: !!bs, dust: bs?.dust ?? 0, saver: !!bs?.saver, ratio: pw.ratio, nightRatio: pw.batteryRatio, loadW: pw.loadW, avgW: pw.avgW }; }, clean: () => explorer.update((s) => { const bs = s.sims?.control?.base?.[id]; if (bs) s.sims.control.base[id] = cleanPanels(bs); }), saver: () => explorer.update((s) => { const bs = s.sims?.control?.base?.[id]; if (bs) s.sims.control.base[id] = toggleSaver(bs); }) }, fleet: () => { const sm = explorer.getState().sims ?? {}; const now = Date.now(); const rs = rocketChoices(sm, id).filter((r) => r.reach); const back = rs.map((r) => Math.max(0, ((sm.control?.away?.[r.id] ?? 0) - now) / 1000)); return { total: rs.length, away: back.filter((x) => x > 0), load: Object.values(sm.control?.loading?.[id] ?? {}).reduce((n, x) => n + (x > 0 ? 1 : 0), 0) }; }, status: () => { const b = explorer.getState().sims?.control?.base?.[id]; return b ? { day: b.day ?? 0, energy: b.energy ?? 0, air: b.air ?? 0, health: b.health ?? 0, stock: b.supplyLeft ?? 0, incident: b.incident?.id ?? null } : null; }, farm: { growDays: FARM_GROW_DAYS, costDays: FARM_WATER_DAYS, yieldDays: FARM_YIELD_DAYS, state: () => { const b = explorer.getState().sims?.control?.base?.[id]; return { has: !!b, watered: !!b?.farm, growth: farmGrowth(b), stock: b?.supplyLeft ?? 0 }; }, water: () => explorer.update((s) => { const b = s.sims?.control?.base?.[id]; if (b) s.sims.control.base[id] = waterFarm(b); }), harvest: () => explorer.update((s) => { const b = s.sims?.control?.base?.[id]; if (b) s.sims.control.base[id] = harvestFarm(b); }) }, plant: plantHook(explorer, id), collectIce: () => explorer.update((s) => { const b = s.sims?.control?.base?.[id]; if (b) s.sims.control.base[id] = addIce(b); }), stories: id === "mars" ? MT.stories : explorer.getState().sims?.control?.survey?.moon === "mare" ? { ...(STORY[lang] ?? STORY.en), scope: (SCOPE_MARE[lang] ?? SCOPE_MARE.en) } : STORY[lang] ?? STORY.en, have: () => explorer.getState().sims?.control?.delivered?.[id] ?? {}, incident: () => explorer.getState().sims?.control?.base?.[id]?.incident?.id ?? null };
        const caption = id === "mars" ? MT.caption : { en: "On to the Moon …", de: "Weiter zum Mond …", ja: "月へ向かいます …", bg: "Към Луната …" }[lang] ?? "On to the Moon …";
        const mission = {
          design: rocket.design,
          caption,
          onDone: (why) => {
            // the cargo counts as soon as the rocket is on its way to the Moon: if the scene of the Moon is too much for a phone and the page
            // dies while it is built, the mission is not lost (before, it was booked only when the base had been built)
            bookOnce();
            if (why !== "orbit") return refresh();
            // only the relay on board: a satellite does not land. It swings into its orbit behind the Moon (or round Mars), and the rocket does
            // not come down at the base (before, every mission start ended with a landing, also this one)
            if (Object.entries(loading).filter(([, v]) => v > 0).every(([k]) => k === "relay")) {
              const st = (id === "mars" ? MT.stories : STORY[lang] ?? STORY.en).relay;
              return void import("./surveyscene.js")
                .then((m) => new Promise((r) => setTimeout(r, 600)).then(() => m.playRelay({ lang, world: id, story: st, next: live.next(), onNext: live.toControl, onDone: refresh })))
                .catch(refresh);
            }
            const ready = new Promise((r) => (window.addEventListener("moonbase-ready", r, { once: true }), setTimeout(r, 14000)));
            // The scene of the rocket has closed itself; the scene of the Moon still has to be loaded and built (seconds, longer on a phone). Until it
            // is there the page showed the map: the flight seemed to fall out of the film. A black layer with the caption bridges the gap.
            const bridge = el("div", "island-bridge", caption);
            document.body.append(bridge);
            const dropBridge = () => bridge.remove();
            setTimeout(dropBridge, 30000);
            // the rocket of the film lands itself: its last stage with the nose, on four legs
            Promise.all([import("./rocket3d.js"), import("three")])
              .then(([rk, THREE]) => {
                live.makeShip = () => {
                  const m = rk.rocketModel(rocket.design);
                  m.userData.light.visible = false;
                  m.userData.stages.forEach((st, i) => {
                    st.userData.flame.visible = false;
                    if (i < m.userData.stages.length - 1) st.visible = false;
                  });
                  m.updateMatrixWorld(true);
                  const box = new THREE.Box3();
                  m.traverseVisible((o) => o.isMesh && box.expandByObject(o));
                  const k = 9 / Math.max(1, box.max.y - box.min.y);
                  const g = new THREE.Group();
                  m.scale.setScalar(k);
                  m.position.y = 1.4 - box.min.y * k;
                  g.add(m);
                  const steel = new THREE.MeshStandardMaterial({ color: "#aeb4bd", roughness: 0.5, metalness: 0.7 });
                  const r = ((box.max.x - box.min.x) / 2) * k;
                  for (let i = 0; i < 4; i++) {
                    const a = (i * Math.PI) / 2 + Math.PI / 4;
                    // a landing leg: the top at the hull, the foot out to the side (the tilt was the other way round: the four legs crossed below the rocket)
                    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.4, 8), steel);
                    leg.position.set(Math.cos(a) * (r + 0.9), 1.5, Math.sin(a) * (r + 0.9));
                    leg.rotation.set(-Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45);
                    g.add(leg);
                  }
                  // a big ship: all the cargo of the base comes out of it (at 9 m it was smaller than one living module). Built at 9 m, then scaled.
                  // (in a group of its own: the scene sets the scale of every part back to 1 when it is placed)
                  const big = 2.6;
                  g.scale.setScalar(big);
                  const ship = new THREE.Group();
                  ship.add(g);
                  ship.userData.nozzleY = 1.4 * big; // where the engines end above the ground (the flame starts there), and how wide the rocket is
                  ship.userData.radius = r * big;
                  ship.userData.rocket = m; // (the name on its side turns to the camera: moonbase3d.js)
                  return ship;
                };
              })
              .catch(() => {})
              // the scene of the rocket is taken down at this very moment: the graphics card gets a moment to let go of it before the next scene is built
              // (a phone that holds both for an instant is closed by the system)
              .then(() => new Promise((r) => setTimeout(r, Math.min(innerWidth, innerHeight) < 700 ? 2500 : 900))) // (a phone gets the time to let the graphics card free the rocket scene)
              .finally(() => {
                openSim(/[?&]mond2(&|$)/.test(location.search) ? "moonbase2" : "moonbase", true, false, DIVE_RATE, { live })
                  .catch(() => {})
                  .finally(() => requestAnimationFrame(() => requestAnimationFrame(dropBridge)));
                ready.then(refresh);
              });
          },
        };
        openSim("rocket", true, false, DIVE_RATE, { mission }).catch(() => (bookOnce(), refresh()));
      });
      const note = el("p", "hint sims-sent", msg === AWAY_MSG ? (allAway ? ld.away(mmss(Math.min(...rockets.map(left)))) : "") : msg); // (drawn again every second while a rocket is away)
      loadBox.append(go, note);
    };
    // a flight of an earlier visit that never ended (the page was closed by the phone): book it now
    const pend = explorer.getState().sims?.control?.flight;
    if (pend && pend.id === id && !flightLive && Date.now() - (pend.at ?? 0) > 20000) store.set((c) => (applyBooking(c, id, pend.rocket, pend.loading ?? {}, pend.launches ?? 1), delete c.flight));
    drawLoad();
    road.after(watchBox, loadWrap); // (the road with its chapters first, then the report of the base and the cargo)
    box.append(ownBox);
    drawOwn();
    drawWatch(); // the preparation is step 1, the steps of the programme follow as 2, 3, ...
    if (id === "moon") {
      // the live view of the base is the button people press just to look: it stands at the very top
      // one place for each thing: the road in Mission Control, the base in its own tab, the cargo with the depot on the launch pad
      alarm.addEventListener("click", () => (localStorage.setItem(MENU_KEY, "1"), show(1)));
      loadHead.addEventListener("click", (e) => e.preventDefault()); // (the card stays open)
      programmes.append(alarm, hero, unl, road);
      const card = el("details", "sims-basecard");
      card.open = baseOpen[id] ?? true;
      card.addEventListener("toggle", () => (baseOpen[id] = card.open));
      card.append(baseSum, watchBox);
      base.append(card);
      ramp.append(loadWrap, ownBox);
      continue;
    }
    if (id === "mars") {
      // Mars as the Moon: the goal and the chapters in Mission Control (in a box of its own that can be folded), the base in the tab Basis, the
      // cargo on the launch pad
      alarm.addEventListener("click", () => (localStorage.setItem(MENU_KEY, "1"), show(1)));
      loadHead.addEventListener("click", (e) => e.preventDefault());
      head.after(alarm, hero);
      box.open = baseOpen["plan-mars"] ?? box.open;
      box.addEventListener("toggle", () => (baseOpen["plan-mars"] = box.open));
      programmes.append(box);
      const card = el("details", "sims-basecard");
      card.open = baseOpen[id] ?? true;
      card.addEventListener("toggle", () => (baseOpen[id] = card.open));
      card.append(baseSum, watchBox);
      base.append(card);
      ramp.append(loadWrap, ownBox);
      continue;
    }
    programmes.append(box);
  }
  // Titan: not buildable yet, but the plan says what it will need
  for (const id of LOCKED) {
    const lock = el("details", "sims-plan");
    const lh = el("summary", "");
    // what opens it, as a list with ticks (before: "locked for now", and nobody knew what to do for Mars)
    const sm = explorer.getState().sims ?? {};
    const U = UNLOCK_TX[lang] ?? UNLOCK_TX.en;
    const dry = moonDry(sm);
    const mm = missions(sm, "moon");
    const got = mm.filter((m) => m.arrived).length;
    const kg = Math.floor(moonDepotKg(sm));
    lh.append(el("strong", "", plan[id].title), el("small", "", `🔒 ${plan.locked}`)); // (short: a long text floats into the title on a phone; the list says what opens it)
    const ul = el("ul", "sims-unlock-list");
    const tick = (ok, t) => ul.append(el("li", ok ? "ok" : "", `${ok ? "✓" : "○"} ${t}`));
    tick(got === mm.length, U.all(got, mm.length));
    if (!dry) {
      tick((sm.control?.delivered?.moon?.plant ?? 0) > 0, U.plant);
      tick(kg >= MARS_FUEL_KG, U.depot(kg.toLocaleString(lang), MARS_FUEL_KG.toLocaleString(lang)));
    }
    lock.append(lh, el("p", "sims-unlock-head", dry ? U.whenDry : U.when(MARS_FUEL_KG.toLocaleString(lang))), ul, el("p", "hint", dry ? U.whyDry : U.why));
    lock.open = got === mm.length; // (open once the Moon is done: then this is the next thing to look at)
    programmes.append(lock);
  }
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
  const depot = depotView(explorer, plan, lang, el, {
    build: (key, node) => enter(node, SIMS.find((x) => x.id === key)),
    load: () => {
      toRamp();
      return;
      // the card "Fracht & Start" is closed by itself: the shortcut opens it
      const fold = document.querySelector(".sims-fold");
      if (fold) {
        fold.open = true;
        fold.scrollIntoView({ block: "start", behavior: "smooth" });
      }
    },
  });
  // the bases still to come: one line each, so it is seen that more will be built
  {
    const at = BASE_AT[lang] ?? BASE_AT.en;
    for (const w of ["mars", "titan"]) {
      const row = el("div", `sims-basecard locked ${w}`);
      const head = el("div", "sims-base-name");
      const pic = el("span", "sims-ico");
      pic.innerHTML = ICONS.base; // (fixed markup)
      const nm = el("div", "");
      const isOpen = w === "mars" && marsOpen(explorer.getState().sims);
      if (isOpen) continue; // (an open Mars has its own card above, as the Moon)
      nm.append(el("b", "", at.bases[w]), el("small", "", isOpen ? `${at[w]} · 🔓 ${at.open}` : `${at[w]} · 🔒 ${at.locked}`));
      head.append(pic, nm);
      row.append(head);
      base.append(row);
    }
  }
  // a button at the foot of Mission Control that sets the missions back to the start (the programme of the Moon and of Mars begins again). What
  // was built in the workshops (rockets, rovers, satellites, designs, stars) stays, and so do the XP; the deliveries, the bases, the landing
  // sites, the loading list and the flights go. (It was there for tests only, with ?test in the address.)
  {
    const T = {
      en: ["↺ Restart the missions", "The Moon and Mars programmes start again from the beginning: the flights, the bases and the landing sites are deleted. Your rockets, rovers, designs and stars stay."],
      de: ["↺ Missionen neu starten", "Mond- und Marsprogramm beginnen von vorn: Flüge, Basen und Landeplätze werden gelöscht. Deine Raketen, Rover, Entwürfe und Sterne bleiben."],
      ja: ["↺ ミッションを最初から", "月と火星の計画を最初からやり直します。飛行、基地、着陸地点は消えます。ロケット、探査車、設計、星は残ります。"],
      bg: ["↺ Започни мисиите отначало", "Лунната и марсианската програма започват отначало: полетите, базите и местата за кацане се изтриват. Ракетите, роувърите, проектите и звездите остават."],
    }[lang];
    const t = T ?? ["↺ Restart the missions", "Start the missions again from the beginning?"];
    const rb = el("button", "sims-go sims-reset", t[0]);
    rb.type = "button";
    rb.addEventListener("click", () => {
      if (!confirm(t[1])) return;
      explorer.update((st) => {
        const c = st.sims?.control;
        if (!c) return;
        for (const k of ["delivered", "base", "survey", "loading", "flight", "away", "marsOpen", "roverPick", "layout"]) delete c[k];
        c.t = c.resetAt = Date.now(); // (the account keeps the older progress: resetAt tells the merge that it must not come back, state-merge.js)
      });
      localStorage.setItem(MENU_KEY, "0");
      location.reload(); // (the base clock and every open card start from the clean state)
    });
    programmes.append(rb);
  }
  // the version of this page (the publishing stamps it into the address of the script): small, at the end, to see whether a phone runs an old copy
  programmes.append(el("small", "sims-ver", `v ${(/[?&]v=(\w+)/.exec(import.meta.url) ?? [])[1] ?? "dev"}`));
  const lw = ramp.querySelector(".sims-fold");
  if (lw) lw.after(depot);
  else ramp.append(depot);
  const t4 = TABS4[lang] ?? TABS4.en;
  const menus = [programmes, base, ramp, free];
  const tabs = [plan.programmes, t4[0], t4[1], t4[2]].map((name, i) => {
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
    if (n === 2) depot.refresh();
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
  show(Math.min(3, Number(localStorage.getItem(MENU_KEY)) || 0));
  return [el("p", "hint sims-intro", tx.intro), bar, ...menus];
}
