// Builds the short factual story for a planet from the NASA data, in English or German.
// Every number comes from the table, the only hand-written facts are the textbook
// explanations of the discovery methods. Anything unknown is left out instead of guessed.

import { UI_EXTRA, TEXT_EXTRA, DURATION_EXTRA, SOLAR_TITLES, LOCALES } from "./i18n-extra.js";
import { moonName, moonStory } from "./moons.js";

export const UI = {
  en: {
    speech: "en-US",
    hint: "Drag to rotate, scroll to zoom, right drag to pan. Keyboard: W A S D fly, Q and E down and up, arrow keys look around, Shift is faster",
    scaleCompressed: "Real scale: off",
    scaleLinear: "Real scale: on",
    loading: "Loading stars...",
    // Everything the atlas holds in one number: the host stars, the Gaia stars and the planets. It says what is
    // counted and claims nothing else, so there is nothing in the line to argue with.
    count: (objects) => `${objects} stars and planets`,
    candidates: (n) => `Habitable candidates (${n})`,
    earth: "Earth (reference)",
    solarTitle: "Solar System",
    starsTitle: "Named stars",
    facilityAll: "Discovered by: anyone",
    facilityNote: (planets, hosts) => `${planets} planets around ${hosts} stars. The other stars are dimmed.`,
    legalLink: "Imprint, privacy, licences",
    searchPlaceholder: "Search a star or planet",
    noResults: "Nothing found",
    flyTo: "Fly to",
    lightYears: "ly",
    visitorsTitle: "Spacecraft, comets, visitors",
    visitorKinds: { spacecraft: "Spacecraft", comet: "Comet", interstellar: "Interstellar object" },
    creditsTitle: "Credits",
    backgroundOn: "Background: on",
    backgroundOff: "Background: off",
    orbitsOn: "Planet orbits: on",
    orbitsOff: "Planet orbits: off",
    deepOff: "Deep stars: off",
    deepOn: "Deep stars: on",
    deepLoading: "Deep stars: loading ...",
    deepFailed: "Deep stars: could not be loaded",
    deepNote: (n) => `${n} bright stars from ESA Gaia, up to 16,000 light years away, at their real positions. Credit: ESA/Gaia/DPAC.`,
    gaiaOff: "Gaia stars: off",
    gaiaOn: "Gaia stars: on",
    gaiaLoading: "Gaia stars: loading...",
    gaiaFailed: "Gaia stars: could not be loaded",
    gaiaNote: (n) =>
      `${n} nearby stars (closer than 326 light years) from ESA Gaia, at their real positions, without the hosts of the planets already on the map. Colours are estimated. Credit: ESA/Gaia/DPAC.`,
    hintsTitle: "Hints",
    earthShort: "Earth",
    viewPlanet: "Planet",
    viewSun: "Sun",
    viewStar: "Star",
    viewSystem: "System",
    listen: "Listen",
    stop: "Stop",
    closeup: "Close-up",
    back: "System view",
    zone: (min, max) => `Candidate zone: equilibrium temperature ${min} to ${max} K (estimate)`,
    beltNote:
      "Asteroid belt: schematic. The points are placed at random. Real are its extent, the tilt of the orbits, the gaps Jupiter has cleared and the distances of five known asteroid families.",
    scaleNote:
      "Sizes: one rule for every body, stars and planets, the Sun included: the square root of the real radius. So in every system a planet is drawn against its star as Jupiter is against the Sun, and everything below Earth size is drawn at the same smallest size. Distances: the rule of the Solar System (square root). A system whose planets circle so close that they would lie inside the drawn star is spread out as a whole by one factor, and the story of a planet says by how much.",
    types: {
      rocky: "Rocky planet",
      miniNeptune: "Mini-Neptune",
      neptune: "Neptune-like planet",
      gasGiant: "Gas giant",
      unknown: "Type unknown",
    },
    typeLine: (name) => `Type: ${name}, derived from its radius.`,
    typeLineCalc: (name) => `Type: ${name}, derived from a radius that is only worked out from its mass.`,
    schematic:
      "Schematic picture: colour and surface follow radius and temperature. What the surface really looks like is unknown.",
    artistic:
      "Artistic picture: colours, patterns and clouds are invented, none of it is measured. Only the temperature decides which kind of world is drawn, molten, temperate or frozen.",
    look: { schematic: "Schematic", artistic: "Artistic" },
    lookLabel: "Exoplanet look",
    mercuryNote:
      "Enhanced colours: the map puts the 1000, 750 and 430 nanometre filters of MESSENGER on red, green and blue. The colours show differences in the rock, not what the eye would see.",
    dwarfTag: "Dwarf planet",
    ceresNote:
      "A grey map from the Dawn spacecraft (NASA/JPL-Caltech/UCLA/MPS/DLR/IDA, USGS). A thin strip at the south pole was not photographed; it is filled with an average grey, which is not a measurement.",
    plutoNote:
      "A grey map from the New Horizons flyby of 2015 (New Horizons Team, NASA/JHU APL/SwRI, USGS). The spacecraft saw only part of Pluto: below about 35 degrees south the map is filled with an average grey, which is not a measurement.",
    paintedNote:
      "Painted by the program, not a map. The colours and the bands follow what telescopes and probes show, the fine pattern is invented. The clouds of a planet like this keep changing.",
    speedTitle: "Time speed",
    realTime: "Real time",
    rate: (duration) => `1 second = ${duration}`,
    elapsed: (duration) => `Time passed: ${duration}`,
    hintLine: "Drag to rotate, scroll to zoom, click a planet",
    hintLineTouch: "Swipe to rotate, pinch to zoom, tap a planet",
    moonName: "Moon",
    beltName: "Asteroid belt",
    welcomeText: "Fly through real exoplanet data: real stars, real distances, real travel times.",
    welcomeMars: "Fly to Mars",
    welcomeHabitable: "See habitable worlds",
    welcomePlan: "Plan a trip",
    welcomeClose: "Close",
    welcomeHead: ["Explore.", "Discover.", "Travel."],
    welcomeMap: "Explore the map",
    statHosts: "Stars with planets",
    statPlanets: "Known planets",
    statCandidates: "Habitable candidates",
    welcomeNear: "Tour of habitable worlds",
    welcomePlanSub: "Pick any star or planet",
    welcomeDailyKicker: "Today's discovery",
    dockToggle: "Show or hide the shortcuts",
    zodiacOff: "Zodiac signs: off",
    zodiacOn: "Zodiac signs: on",
    othersOff: "Other constellations: off",
    othersOn: "Other constellations: on",
    zodiacNote: "The constellations between the real stars at their real distances (Hipparcos). Seen from the Sun a figure looks as we know it, from the side its stars are at very different distances. The map squeezes distances, so the lines are bent. Green rings mark stars that have known planets.",
    zodiacKicker: "Zodiac signs",
    zodiacCardTitle: "Learn and test",
    gamesKicker: "Games",
    gamesTitle: "Quizzes and the atlas",
    gamesCardTitle: "Quizzes and atlas",
    gamesZone: "Zone quiz",
    gamesZoneText: "Which planet orbits inside the green candidate zone?",
    gamesStars: "Star distance quiz",
    gamesStarsText: "Which star of a constellation is the nearest to us?",
    gamesAtlas: "Constellation atlas",
    gamesAtlasText: "The zodiac and the other figures, seen from the Earth and from the side.",
    constellationsOff: "Constellations: off",
    constellationsSphere: "Constellations: sky sphere",
    constellationsReal: "Constellations: real stars",
    constellationsNoteReal: "The figures between the real stars at their real distances (Hipparcos): a constellation is a chance picture, its stars are at very different distances. The map squeezes distances, so the lines are bent. Green rings mark stars that have known planets (name and number of planets).",
    constellationsOn: "Constellations: on",
    constellationsNote: "The constellations as seen from the Sun. Only the direction of a star counts: the stars of a figure are at very different distances, so the figure is right only from here. The 12 of the zodiac and the ecliptic (the plane of the Solar System) are green.",
    tourKicker: "Habitable worlds",
    tourPrev: "Previous",
    tourNext: "Next",
    tourClose: "End tour",
    explorerKicker: "Missions",
    explorerProgress: (done, total) => `${done} of ${total} done`,
    explorerTitle: "Explorer log",
    missionsDaily: "Today",
    missionsWeekly: "This week",
    missionDone: "Mission complete",
    favouritesTitle: "Favourites",
    favouritesEmpty: "Save a planet with the star in its info window.",
    recentTitle: "Looked at lately",
    recentEmpty: "Nothing yet. Click a planet.",
    favAdd: "Save as favourite",
    favRemove: "Remove from favourites",
    dailyButton: "Today's discovery",
    dailyLabel: "Today's discovery",
    dailyClose: "Close",
    dailyExplore: "Explore in 3D",
    dailyRight: "Correct.",
    dailyWrong: "Not quite.",
    dailySource: "Source",
    dailyEnglishOnly: "The text is in English for now.",
  },
  de: {
    speech: "de-DE",
    hint: "Ziehen zum Drehen, Scrollen zum Zoomen, rechts ziehen zum Verschieben. Tastatur: W A S D fliegen, Q und E runter und hoch, Pfeiltasten umschauen, Shift ist schneller",
    scaleCompressed: "Echter Maßstab: aus",
    scaleLinear: "Echter Maßstab: an",
    loading: "Sterne werden geladen...",
    count: (objects) => `${objects} Sterne und Planeten`,
    candidates: (n) => `Bewohnbare Kandidaten (${n})`,
    earth: "Erde (Referenz)",
    solarTitle: "Sonnensystem",
    starsTitle: "Benannte Sterne",
    facilityAll: "Entdeckt von: allen",
    facilityNote: (planets, hosts) => `${planets} Planeten bei ${hosts} Sternen. Die übrigen Sterne sind abgedunkelt.`,
    legalLink: "Impressum, Datenschutz, Lizenzen",
    searchPlaceholder: "Stern oder Planet suchen",
    noResults: "Nichts gefunden",
    flyTo: "Hinfliegen",
    lightYears: "Lj",
    visitorsTitle: "Raumsonden, Kometen, Besucher",
    visitorKinds: { spacecraft: "Raumsonde", comet: "Komet", interstellar: "Interstellares Objekt" },
    creditsTitle: "Quellen und Lizenzen",
    backgroundOn: "Hintergrund: an",
    backgroundOff: "Hintergrund: aus",
    orbitsOn: "Planetenbahnen: an",
    orbitsOff: "Planetenbahnen: aus",
    deepOff: "Tiefe Sterne: aus",
    deepOn: "Tiefe Sterne: an",
    deepLoading: "Tiefe Sterne: lädt ...",
    deepFailed: "Tiefe Sterne: konnten nicht geladen werden",
    deepNote: (n) => `${n} helle Sterne von ESA Gaia, bis zu 16.000 Lichtjahre entfernt, an ihren echten Positionen. Quelle: ESA/Gaia/DPAC.`,
    gaiaOff: "Gaia-Sterne: aus",
    gaiaOn: "Gaia-Sterne: an",
    gaiaLoading: "Gaia-Sterne: lädt ...",
    gaiaFailed: "Gaia-Sterne: konnten nicht geladen werden",
    gaiaNote: (n) =>
      `${n} nahe Sterne (näher als 326 Lichtjahre) von ESA Gaia an ihren echten Positionen, ohne die Wirtssterne der Planeten, die schon auf der Karte sind. Die Farben sind geschätzt. Quelle: ESA/Gaia/DPAC.`,
    hintsTitle: "Hinweise",
    earthShort: "Erde",
    viewPlanet: "Planet",
    viewSun: "Sonne",
    viewStar: "Stern",
    viewSystem: "System",
    listen: "Vorlesen",
    stop: "Stopp",
    closeup: "Nahansicht",
    back: "Systemansicht",
    zone: (min, max) => `Kandidatenzone: Gleichgewichtstemperatur ${min} bis ${max} K (Schätzung)`,
    beltNote:
      "Asteroidengürtel: schematisch. Die Punkte liegen zufällig. Echt sind seine Ausdehnung, die Neigung der Bahnen, die Lücken, die Jupiter freigeräumt hat, und die Abstände von fünf bekannten Asteroidenfamilien.",
    scaleNote:
      "Größen: eine Regel für jeden Körper, Sterne und Planeten, die Sonne eingeschlossen: die Wurzel des echten Radius. So ist in jedem System ein Planet gegenüber seinem Stern gezeichnet wie Jupiter gegenüber der Sonne, und alles unter Erdgröße wird gleich klein gezeichnet. Abstände: die Regel des Sonnensystems (Wurzel). Ein System, dessen Planeten so nah kreisen, dass sie im gezeichneten Stern lägen, wird als Ganzes um einen Faktor gestreckt, und die Beschreibung des Planeten sagt, um wie viel.",
    types: {
      rocky: "Gesteinsplanet",
      miniNeptune: "Mini-Neptun",
      neptune: "Neptunartiger Planet",
      gasGiant: "Gasriese",
      unknown: "Typ unbekannt",
    },
    typeLine: (name) => `Typ: ${name}, abgeleitet aus dem Radius.`,
    typeLineCalc: (name) => `Typ: ${name}, abgeleitet aus einem Radius, der nur aus der Masse berechnet ist.`,
    schematic:
      "Schematische Darstellung: Farbe und Oberfläche folgen Radius und Temperatur. Wie die Oberfläche wirklich aussieht, ist unbekannt.",
    artistic:
      "Künstlerische Darstellung: Farben, Muster und Wolken sind erfunden, nichts davon ist gemessen. Nur die Temperatur bestimmt, welche Art von Welt gezeichnet wird, glühend, gemäßigt oder vereist.",
    look: { schematic: "Schematisch", artistic: "Künstlerisch" },
    lookLabel: "Aussehen der Exoplaneten",
    mercuryNote:
      "Verstärkte Farben: Die Karte legt die Filter von MESSENGER bei 1000, 750 und 430 Nanometern auf Rot, Grün und Blau. Die Farben zeigen Unterschiede im Gestein, nicht was das Auge sähe.",
    dwarfTag: "Zwergplanet",
    ceresNote:
      "Eine graue Karte der Raumsonde Dawn (NASA/JPL-Caltech/UCLA/MPS/DLR/IDA, USGS). Ein schmaler Streifen am Südpol wurde nicht fotografiert; er ist mit einem mittleren Grau gefüllt, das keine Messung ist.",
    plutoNote:
      "Eine graue Karte vom Vorbeiflug von New Horizons 2015 (New Horizons Team, NASA/JHU APL/SwRI, USGS). Die Sonde sah nur einen Teil von Pluto: Südlich von etwa 35 Grad ist die Karte mit einem mittleren Grau gefüllt, das keine Messung ist.",
    paintedNote:
      "Vom Programm gemalt, keine Karte. Die Farben und die Bänder folgen dem, was Teleskope und Sonden zeigen, das feine Muster ist erfunden. Die Wolken eines solchen Planeten ändern sich ständig.",
    speedTitle: "Zeitgeschwindigkeit",
    realTime: "Echtzeit",
    rate: (duration) => `1 Sekunde = ${duration}`,
    elapsed: (duration) => `Vergangene Zeit: ${duration}`,
    hintLine: "Ziehen zum Drehen, Scrollen zum Zoomen, Planeten anklicken",
    hintLineTouch: "Wischen zum Drehen, zwei Finger zum Zoomen, Planeten antippen",
    moonName: "Mond",
    beltName: "Asteroidengürtel",
    welcomeText: "Fliege durch echte Exoplaneten-Daten: echte Sterne, echte Entfernungen, echte Reisezeiten.",
    welcomeMars: "Zum Mars fliegen",
    welcomeHabitable: "Bewohnbare Welten ansehen",
    welcomePlan: "Eine Reise planen",
    welcomeClose: "Schließen",
    welcomeHead: ["Erkunde.", "Entdecke.", "Reise."],
    welcomeMap: "Karte erkunden",
    statHosts: "Sterne mit Planeten",
    statPlanets: "Bekannte Planeten",
    statCandidates: "Bewohnbare Kandidaten",
    welcomeNear: "Rundgang durch bewohnbare Welten",
    welcomePlanSub: "Wähle einen Stern oder Planeten",
    welcomeDailyKicker: "Entdeckung des Tages",
    dockToggle: "Kurzbefehle zeigen oder verbergen",
    zodiacOff: "Sternzeichen: aus",
    zodiacOn: "Sternzeichen: an",
    othersOff: "Andere Sternbilder: aus",
    othersOn: "Andere Sternbilder: an",
    zodiacNote: "Die Sternbilder zwischen den echten Sternen in ihren echten Entfernungen (Hipparcos). Von der Sonne aus sieht eine Figur aus, wie wir sie kennen, von der Seite sind ihre Sterne sehr verschieden weit entfernt. Die Karte staucht Entfernungen, deshalb sind die Linien gebogen. Grüne Ringe markieren Sterne mit bekannten Planeten.",
    zodiacKicker: "Sternzeichen",
    zodiacCardTitle: "Lernen und prüfen",
    gamesKicker: "Spiele",
    gamesTitle: "Quiz und Atlas",
    gamesCardTitle: "Quiz und Atlas",
    gamesZone: "Zonen-Quiz",
    gamesZoneText: "Welcher Planet läuft innerhalb der grünen Kandidatenzone?",
    gamesStars: "Sternentfernungs-Quiz",
    gamesStarsText: "Welcher Stern eines Sternbilds ist uns am nächsten?",
    gamesAtlas: "Sternbild-Atlas",
    gamesAtlasText: "Der Tierkreis und die anderen Figuren, von der Erde und von der Seite gesehen.",
    constellationsOff: "Sternbilder: aus",
    constellationsSphere: "Sternbilder: Himmelskugel",
    constellationsReal: "Sternbilder: echte Sterne",
    constellationsNoteReal: "Die Figuren zwischen den echten Sternen in ihren echten Entfernungen (Hipparcos): Ein Sternbild ist ein Zufallsbild, seine Sterne sind sehr verschieden weit entfernt. Die Karte staucht Entfernungen, deshalb sind die Linien gebogen. Grüne Ringe markieren Sterne mit bekannten Planeten (Name und Zahl der Planeten).",
    constellationsOn: "Sternbilder: an",
    constellationsNote: "Die Sternbilder, wie man sie von der Sonne aus sieht. Nur die Richtung eines Sterns zählt: Die Sterne einer Figur sind verschieden weit entfernt, die Figur stimmt also nur von hier. Die 12 des Tierkreises und die Ekliptik (die Ebene des Sonnensystems) sind grün.",
    tourKicker: "Bewohnbare Welten",
    tourPrev: "Zurück",
    tourNext: "Weiter",
    tourClose: "Rundgang beenden",
    explorerKicker: "Missionen",
    explorerProgress: (done, total) => `${done} von ${total} erledigt`,
    explorerTitle: "Logbuch des Entdeckers",
    missionsDaily: "Heute",
    missionsWeekly: "Diese Woche",
    missionDone: "Mission erfüllt",
    favouritesTitle: "Favoriten",
    favouritesEmpty: "Speichere einen Planeten mit dem Stern in seinem Infofenster.",
    recentTitle: "Zuletzt angesehen",
    recentEmpty: "Noch nichts. Klicke einen Planeten an.",
    favAdd: "Als Favorit speichern",
    favRemove: "Aus den Favoriten entfernen",
    dailyButton: "Entdeckung des Tages",
    dailyLabel: "Entdeckung des Tages",
    dailyClose: "Schließen",
    dailyExplore: "In 3D ansehen",
    dailyRight: "Richtig.",
    dailyWrong: "Nicht ganz.",
    dailySource: "Quelle",
    dailyEnglishOnly: "",
  },
};
// Japanese and Bulgarian: what is not translated shows in English (see i18n-extra.js).
for (const l of Object.keys(UI_EXTRA)) UI[l] = { ...UI.en, ...UI_EXTRA[l] };

// Planet type from the radius alone, the usual rough classes in astronomy. The 1.6 limit is
// the same one the candidate rule uses, so every candidate comes out as rocky.
export const PLANET_TYPES = ["rocky", "miniNeptune", "neptune", "gasGiant"];
export function planetType(radiusEarth) {
  if (radiusEarth == null) return "unknown";
  if (radiusEarth <= 1.6) return "rocky";
  if (radiusEarth <= 4) return "miniNeptune";
  if (radiusEarth <= 10) return "neptune";
  return "gasGiant";
}

// The audio clip of a planet is named after it. The web app and the audio script share this rule.
export const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Numbers follow the language, so German gets a decimal comma. Grouping is off because
// "2900" reads better than "2.900" next to a Kelvin value.
function num(lang, value, digits) {
  const options =
    digits == null
      ? { maximumFractionDigits: 3, useGrouping: false }
      : { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false };
  return value.toLocaleString(LOCALES[lang] ?? "en-US", options);
}

// A length of time in words, for the speed display: "5 minutes", "3.2 days", "2 years".
const DURATION_UNITS = {
  en: [["second", "seconds"], ["minute", "minutes"], ["hour", "hours"], ["day", "days"], ["year", "years"]],
  de: [["Sekunde", "Sekunden"], ["Minute", "Minuten"], ["Stunde", "Stunden"], ["Tag", "Tage"], ["Jahr", "Jahre"]],
  ...DURATION_EXTRA,
};
export function duration(seconds, lang) {
  const sizes = [1, 60, 3600, 86400, 365.25 * 86400];
  let i = sizes.length - 1;
  while (i > 0 && seconds < sizes[i]) i--;
  const value = seconds / sizes[i];
  const shown = value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
  const [one, many] = DURATION_UNITS[lang][i];
  return `${num(lang, shown, shown % 1 ? 1 : 0)} ${shown === 1 ? one : many}`;
}

const TEXT = {
  en: {
    earth: [
      "Earth is our reference point on this map. It is the only planet where we know that life exists.",
      "It orbits the Sun at an average distance of one astronomical unit, about 150 million kilometres. Light from the Sun needs a little over eight minutes to reach it.",
      "One year on Earth lasts about 365 days. Without any atmosphere, sunlight alone would warm Earth to an equilibrium temperature of about 255 Kelvin, which is minus 18 degrees Celsius. Thanks to its atmosphere, the real average surface temperature is around 15 degrees Celsius.",
      "That difference is the reason the habitable candidates in this list should be read with care: their temperatures are calculated the same way, from starlight alone.",
    ],
    methods: {
      Transit:
        "with the transit method: a telescope watches a star and sees its light dip slightly and regularly when the planet passes in front of it.",
      "Radial Velocity":
        "with the radial velocity method: the pull of a planet makes its star wobble a little, which shows up as a tiny shift in the star's light.",
      Imaging: "by direct imaging: a telescope took a picture of the planet itself.",
      Microlensing: "by microlensing: the gravity of the planet briefly magnified the light of a more distant star.",
      "Transit Timing Variations":
        "from small changes in the timing of transits, caused by the pull of other planets in the system.",
    },
    otherMethod: (m) => `with the ${m} method.`,
    // A rough label from the surface temperature. Large stars are left out because
    // temperature alone does not describe a giant.
    starClass: ["a star", "a red dwarf", "an orange dwarf", "a yellow star similar to the Sun", "a hot, bright star"],
    year: (n, days) =>
      days > 730 ? `${n(days / 365.25, 1)} Earth years` : `${n(days, days < 100 ? 1 : 0)} Earth days`,
    intro: (name, host, dist) =>
      `${name} is a candidate for a habitable world, ${dist} light years from the Sun. The light that reaches us from ${host} today left the star about ${dist} years ago.`,
    // Planets that are not on the candidate list get a plain introduction and their own closing line.
    introPlain: (name, host, dist) =>
      `${name} is a planet ${dist} light years from the Sun. The light that reaches us from ${host} today left the star about ${dist} years ago.`,
    caveatPlain:
      "It is not on the candidate list: its size and temperature do not fit the simple rule for worlds that could hold liquid water, or one of the two values is unknown.",
    discovered: (year, how) => `It was discovered in ${year}, ${how}`,
    star: (host, cls, teff, rad) =>
      `Its star, ${host}, is ${cls}${teff ? ` with a surface temperature of about ${teff} Kelvin` : ""}${rad ? ` and ${rad} times the radius of the Sun` : ""}.`,
    radius: (r) => `a radius of ${r} times that of Earth`,
    radiusCalc: (r) => `a radius of about ${r} times that of Earth, but nobody has measured it, it is worked out from the mass`,
    // Radial velocity only gives a lower limit for the mass, because the tilt of the orbit is unknown.
    mass: (m, atLeast) => `a mass of ${atLeast ? "at least" : "about"} ${m} Earth masses`,
    yearFact: (y) => `a year that lasts ${y}`,
    has: (list) => `The planet has ${list}.`,
    and: " and ",
    temp: (k, c) =>
      `Its equilibrium temperature is ${k} Kelvin, or ${c} degrees Celsius. That value is calculated from starlight alone and ignores any atmosphere, so the real surface could be warmer or colder.`,
    others: (n, list) =>
      `There ${n === 1 ? "is" : "are"} ${n} other known planet${n === 1 ? "" : "s"} in this system: ${list}.`,
    alone: "It is the only planet known in this system so far.",
    caveat:
      "It is on this list because its size and temperature fit a simple rule for worlds that could hold liquid water. Whether it has water, an atmosphere or life is unknown.",
  },
  de: {
    earth: [
      "Die Erde ist der Bezugspunkt dieser Karte. Sie ist der einzige Planet, von dem wir wissen, dass es dort Leben gibt.",
      "Sie umkreist die Sonne im Mittel in einer astronomischen Einheit Abstand, das sind rund 150 Millionen Kilometer. Das Licht der Sonne braucht gut acht Minuten bis zur Erde.",
      "Ein Jahr auf der Erde dauert etwa 365 Tage. Ohne Atmosphäre würde allein das Sonnenlicht die Erde auf eine Gleichgewichtstemperatur von etwa 255 Kelvin erwärmen, das sind minus 18 Grad Celsius. Dank der Atmosphäre liegt die echte mittlere Oberflächentemperatur bei etwa 15 Grad Celsius.",
      "Dieser Unterschied ist der Grund, warum man die Kandidaten in dieser Liste mit Vorsicht lesen sollte: Ihre Temperaturen sind auf dieselbe Weise nur aus dem Sternlicht berechnet.",
    ],
    methods: {
      Transit:
        "mit der Transitmethode: Ein Teleskop beobachtet einen Stern und sieht, wie sein Licht regelmäßig leicht abnimmt, wenn der Planet vor ihm vorbeizieht.",
      "Radial Velocity":
        "mit der Radialgeschwindigkeitsmethode: Die Anziehung eines Planeten bringt seinen Stern leicht zum Wackeln, was sich als winzige Verschiebung im Licht des Sterns zeigt.",
      Imaging: "durch direkte Aufnahme: Ein Teleskop hat den Planeten selbst fotografiert.",
      Microlensing:
        "durch den Mikrolinseneffekt: Die Schwerkraft des Planeten hat das Licht eines weiter entfernten Sterns kurz verstärkt.",
      "Transit Timing Variations":
        "aus kleinen Abweichungen im Zeitpunkt der Transits, verursacht durch die Anziehung anderer Planeten im System.",
    },
    otherMethod: (m) => `mit der Methode ${m}.`,
    starClass: ["ein Stern", "ein roter Zwerg", "ein oranger Zwerg", "ein gelber Stern ähnlich der Sonne", "ein heißer, heller Stern"],
    year: (n, days) =>
      days > 730 ? `${n(days / 365.25, 1)} Erdjahre` : `${n(days, days < 100 ? 1 : 0)} Erdtage`,
    intro: (name, host, dist) =>
      `${name} ist ein Kandidat für eine bewohnbare Welt, ${dist} Lichtjahre von der Sonne entfernt. Das Licht, das heute von ${host} bei uns ankommt, hat den Stern vor etwa ${dist} Jahren verlassen.`,
    introPlain: (name, host, dist) =>
      `${name} ist ein Planet, ${dist} Lichtjahre von der Sonne entfernt. Das Licht, das heute von ${host} bei uns ankommt, hat den Stern vor etwa ${dist} Jahren verlassen.`,
    caveatPlain:
      "Er steht nicht auf der Kandidatenliste: Größe und Temperatur passen nicht zu der einfachen Regel für Welten, die flüssiges Wasser halten könnten, oder einer der beiden Werte ist unbekannt.",
    discovered: (year, how) => `Der Planet wurde ${year} entdeckt, ${how}`,
    star: (host, cls, teff, rad) =>
      `Sein Stern ${host} ist ${cls}${teff ? ` mit einer Oberflächentemperatur von etwa ${teff} Kelvin` : ""}${rad ? ` und dem ${rad}-fachen Radius der Sonne` : ""}.`,
    radius: (r) => `einen Radius vom ${r}-Fachen des Erdradius`,
    radiusCalc: (r) => `einen Radius vom etwa ${r}-Fachen des Erdradius, der aber nicht gemessen, sondern aus der Masse berechnet ist`,
    mass: (m, atLeast) => `eine Masse von ${atLeast ? "mindestens" : "etwa"} ${m} Erdmassen`,
    yearFact: (y) => `ein Jahr, das ${y} dauert`,
    has: (list) => `Der Planet hat ${list}.`,
    and: " und ",
    temp: (k, c) =>
      `Seine Gleichgewichtstemperatur beträgt ${k} Kelvin, das sind ${c} Grad Celsius. Dieser Wert ist nur aus dem Sternlicht berechnet und ignoriert jede Atmosphäre, die echte Oberfläche kann also wärmer oder kälter sein.`,
    others: (n, list) =>
      n === 1
        ? `Es gibt einen weiteren bekannten Planeten in diesem System: ${list}.`
        : `Es gibt ${n} weitere bekannte Planeten in diesem System: ${list}.`,
    alone: "Es ist bisher der einzige bekannte Planet in diesem System.",
    caveat:
      "Er steht auf dieser Liste, weil Größe und Temperatur zu einer einfachen Regel für Welten passen, die flüssiges Wasser halten könnten. Ob es dort Wasser, eine Atmosphäre oder Leben gibt, ist unbekannt.",
  },
};

for (const l of Object.keys(TEXT_EXTRA)) TEXT[l] = { ...TEXT.en, ...TEXT_EXTRA[l] };

function classIndex(star) {
  if (star.st_teff == null || (star.st_rad != null && star.st_rad > 3)) return 0;
  if (star.st_teff < 3900) return 1;
  if (star.st_teff < 5300) return 2;
  if (star.st_teff < 6000) return 3;
  return 4;
}

// Stories for the other seven planets of our own system. The numbers (width, distance, orbit, day,
// temperature) are from the NASA Planetary Fact Sheet, the light travel times are worked out from the
// distances. The rest is well established history and science. Anything that can change (the number of
// moons, which spacecraft is working today) is left out or put in the past tense.
const SOURCE_EN = "The figures come from the NASA Planetary Fact Sheet.";
const SOURCE_DE = "Die Zahlen stammen aus dem Planetary Fact Sheet der NASA.";
const SOURCE_JA = "数値はNASAの惑星ファクトシートによります。";
const SOURCE_BG = "Числата са от справката за планетите (Planetary Fact Sheet) на НАСА.";
const SOLAR_STORIES = {
  Mercury: {
    title: { en: "Mercury", de: "Merkur" },
    en: [
      "Mercury is the smallest planet in our Solar System and the closest to the Sun. It is only about 4,880 kilometres wide, a little more than a third of the width of Earth. Light from the Sun needs about three minutes to reach it.",
      "A year on Mercury lasts just 88 Earth days, but the planet turns slowly: one turn takes about 59 Earth days, and from one sunrise to the next 176 Earth days pass. A day on Mercury therefore lasts two Mercury years.",
      "Mercury has almost no atmosphere, so heat escapes quickly after sunset. The temperature climbs to about 430 degrees Celsius by day and drops to about minus 180 at night. Even so, ice has been found in craters at the poles that never see sunlight.",
      "It is very dense, second only to Earth, with a large core of iron. Long cliffs on its surface are a sign that it has shrunk as its inside cooled.",
      "Two spacecraft have studied it up close: Mariner 10 flew past three times in 1974 and 1975, and MESSENGER orbited the planet from 2011 to 2015 and mapped its whole surface.",
      SOURCE_EN,
    ],
    de: [
      "Merkur ist der kleinste Planet unseres Sonnensystems und der Sonne am nächsten. Er ist nur etwa 4.880 Kilometer breit, etwas mehr als ein Drittel so breit wie die Erde. Das Licht der Sonne braucht rund drei Minuten bis zu ihm.",
      "Ein Jahr auf Merkur dauert nur 88 Erdtage, aber der Planet dreht sich langsam: Eine Drehung dauert etwa 59 Erdtage, und von einem Sonnenaufgang bis zum nächsten vergehen 176 Erdtage. Ein Tag auf Merkur dauert also zwei Merkurjahre.",
      "Merkur hat fast keine Atmosphäre, die Wärme verschwindet deshalb nach Sonnenuntergang schnell. Am Tag steigt die Temperatur auf etwa 430 Grad Celsius, in der Nacht fällt sie auf etwa minus 180 Grad. Trotzdem hat man Eis in Kratern an den Polen gefunden, in die nie Sonnenlicht fällt.",
      "Er ist sehr dicht, nach der Erde der dichteste Planet, mit einem großen Kern aus Eisen. Lange Steilstufen auf seiner Oberfläche sind ein Zeichen dafür, dass er geschrumpft ist, als sein Inneres abkühlte.",
      "Zwei Raumsonden haben ihn aus der Nähe untersucht: Mariner 10 flog 1974 und 1975 dreimal vorbei, und MESSENGER umkreiste den Planeten von 2011 bis 2015 und kartierte seine gesamte Oberfläche.",
      SOURCE_DE,
    ],
    ja: [
      "水星は太陽系で最も小さく、太陽に最も近い惑星です。幅はわずか約4,880 kmで、地球の3分の1を少しこえるくらいです。太陽の光が届くまで約3分かかります。",
      "水星の1年はわずか88日（地球の日数）ですが、自転はゆっくりです。1回の自転に約59日かかり、日の出から次の日の出までは176日たちます。つまり水星の1日は、水星の2年分なのです。",
      "水星には大気がほとんどないので、日が沈むと熱はすぐに逃げていきます。昼は約430 °Cまで上がり、夜は約-180 °Cまで下がります。それでも、日光がまったく当たらない極のクレーターでは氷が見つかっています。",
      "密度はとても高く、地球に次いで2番目で、鉄の大きな核を持っています。表面の長いがけは、内部が冷えたときに水星が縮んだしるしです。",
      "2機の探査機が近くから調べました。マリナー10号は1974年と1975年に3回そばを通り、メッセンジャーは2011年から2015年まで周回して、表面全体の地図をつくりました。",
      SOURCE_JA,
    ],
    bg: [
      "Меркурий е най-малката планета в Слънчевата система и най-близката до Слънцето. Широк е само около 4880 километра, малко повече от една трета от ширината на Земята. Светлината от Слънцето има нужда от около три минути, за да стигне до него.",
      "Една година на Меркурий трае само 88 земни дни, но планетата се върти бавно: едно завъртане трае около 59 земни дни, а от един изгрев до следващия минават 176 земни дни. Затова един ден на Меркурий трае две меркурийски години.",
      "Меркурий почти няма атмосфера, затова топлината бързо изчезва след залез. Денем температурата се качва до около 430 градуса по Целзий, а нощем пада до около минус 180. Въпреки това е намерен лед в кратери на полюсите, където никога не стига слънчева светлина.",
      "Той е много плътен, вторият след Земята, с голямо ядро от желязо. Дълги скални стъпала по повърхността му са знак, че се е свил, когато вътрешността му е изстивала.",
      "Два апарата са го изследвали отблизо: Маринър 10 прелетя три пъти покрай него през 1974 и 1975 г., а МЕСИНДЖЪР обикаляше планетата от 2011 до 2015 г. и картографира цялата ѝ повърхност.",
      SOURCE_BG,
    ],
  },
  Venus: {
    title: { en: "Venus", de: "Venus" },
    en: [
      "Venus is almost as big as Earth, 12,100 kilometres wide, and the second planet from the Sun. Sunlight needs about six minutes to get there.",
      "It is the hottest planet. The average temperature at the surface is about 464 degrees Celsius, hot enough to melt lead, because a thick atmosphere of carbon dioxide traps the heat. The air pressure on the ground is about 92 times that on Earth.",
      "Clouds of sulfuric acid cover the whole planet, so the ground cannot be seen from space in ordinary light. From above, Venus looks like a pale yellow ball.",
      "Compared with most planets, Venus turns backwards, and very slowly: one turn takes 243 Earth days, longer than its year of 225 days. The Sun rises in the west there.",
      "Probes have looked at the ground anyway: the Soviet Venera landers sent data from the surface in the 1970s and 1980s and lasted at most a little over two hours, and the spacecraft Magellan mapped almost the whole surface with radar between 1990 and 1994.",
      SOURCE_EN,
    ],
    de: [
      "Venus ist fast so groß wie die Erde, 12.100 Kilometer breit, und der zweite Planet von der Sonne. Das Sonnenlicht braucht etwa sechs Minuten bis dorthin.",
      "Sie ist der heißeste Planet. Die mittlere Temperatur an der Oberfläche beträgt etwa 464 Grad Celsius, heiß genug, um Blei zu schmelzen, weil eine dichte Atmosphäre aus Kohlendioxid die Wärme festhält. Der Luftdruck am Boden ist etwa 92 Mal so hoch wie auf der Erde.",
      "Wolken aus Schwefelsäure bedecken den ganzen Planeten, deshalb sieht man den Boden aus dem All im normalen Licht nicht. Von oben wirkt Venus wie eine blassgelbe Kugel.",
      "Im Vergleich zu den meisten Planeten dreht sich Venus rückwärts, und sehr langsam: Eine Drehung dauert 243 Erdtage, länger als ihr Jahr mit 225 Tagen. Die Sonne geht dort im Westen auf.",
      "Sonden haben den Boden trotzdem gesehen: Die sowjetischen Venera-Lander funkten in den 1970er und 1980er Jahren von der Oberfläche und hielten höchstens gut zwei Stunden durch, und die Sonde Magellan kartierte zwischen 1990 und 1994 fast die gesamte Oberfläche mit Radar.",
      SOURCE_DE,
    ],
    ja: [
      "金星は地球とほぼ同じ大きさで幅12,100 km、太陽から2番目の惑星です。日光がそこまで届くのに約6分かかります。",
      "金星は最も熱い惑星です。表面の平均気温は約464 °Cで、鉛が溶けるほどです。二酸化炭素の厚い大気が熱を閉じこめているからです。地表の気圧は地球の約92倍です。",
      "硫酸の雲が惑星全体をおおっているので、ふつうの光では宇宙から地面が見えません。上から見ると、金星は淡い黄色の球のようです。",
      "ほとんどの惑星とくらべて、金星は逆向きに、とてもゆっくり自転しています。1回の自転に243日かかり、225日の1年より長いのです。そこでは太陽は西からのぼります。",
      "それでも探査機は地面を見ています。ソ連のベネラ着陸機は1970年代と1980年代に地表からデータを送り、長くても2時間ちょっとしかもちませんでした。探査機マゼランは1990年から1994年にかけて、レーダーで表面のほぼ全体の地図をつくりました。",
      SOURCE_JA,
    ],
    bg: [
      "Венера е почти колкото Земята, широка 12 100 километра, и е втората планета от Слънцето. Слънчевата светлина има нужда от около шест минути, за да стигне дотам.",
      "Тя е най-горещата планета. Средната температура на повърхността е около 464 градуса по Целзий, достатъчно, за да се разтопи олово, защото гъста атмосфера от въглероден диоксид задържа топлината. Налягането на повърхността е около 92 пъти това на Земята.",
      "Облаци от сярна киселина покриват цялата планета, затова в обикновена светлина повърхността не се вижда от космоса. Отгоре Венера изглежда като бледожълто кълбо.",
      "В сравнение с повечето планети Венера се върти обратно, и много бавно: едно завъртане трае 243 земни дни, по-дълго от годината ѝ от 225 дни. Там Слънцето изгрява на запад.",
      "Апарати все пак са видели повърхността: съветските спускаеми апарати Венера изпращаха данни от повърхността през 70-те и 80-те години и издържаха най-много малко над два часа, а апаратът Магелан картографира с радар почти цялата повърхност между 1990 и 1994 г.",
      SOURCE_BG,
    ],
  },
  Mars: {
    title: { en: "Mars", de: "Mars" },
    en: [
      "Mars is about half as wide as Earth, 6,800 kilometres, and the fourth planet from the Sun. Sunlight needs about 13 minutes to reach it.",
      "A day on Mars lasts about 24 hours and 37 minutes, almost like on Earth, and a year lasts 687 Earth days. Its axis is tilted by about 25 degrees, so it has seasons.",
      "The thin air is mostly carbon dioxide, and the pressure is about one hundredth of that on Earth. The average temperature is about minus 65 degrees Celsius. The red colour comes from iron oxide, which is rust, in the dust.",
      "Mars has the tallest known volcano in the Solar System, Olympus Mons, about 22 kilometres high, and a canyon system, Valles Marineris, about 4,000 kilometres long. Dry river valleys show that liquid water once flowed there.",
      "Two small moons, Phobos and Deimos, orbit Mars. Many spacecraft have studied the planet. Viking 1 and 2 landed in 1976, and since 1997 rovers have driven across the surface: Sojourner, Spirit, Opportunity, Curiosity and Perseverance. In 2021 the helicopter Ingenuity made the first powered flight on another planet.",
      SOURCE_EN,
    ],
    de: [
      "Mars ist etwa halb so breit wie die Erde, 6.800 Kilometer, und der vierte Planet von der Sonne. Das Sonnenlicht braucht etwa 13 Minuten bis dorthin.",
      "Ein Tag auf dem Mars dauert etwa 24 Stunden und 37 Minuten, fast wie auf der Erde, und ein Jahr dauert 687 Erdtage. Seine Achse ist um etwa 25 Grad geneigt, deshalb gibt es dort Jahreszeiten.",
      "Die dünne Luft besteht hauptsächlich aus Kohlendioxid, und der Druck ist etwa ein Hundertstel so hoch wie auf der Erde. Die mittlere Temperatur liegt bei etwa minus 65 Grad Celsius. Die rote Farbe kommt von Eisenoxid, also Rost, im Staub.",
      "Auf dem Mars steht der höchste bekannte Vulkan des Sonnensystems, der Olympus Mons mit etwa 22 Kilometern Höhe, und ein Canyonsystem, die Valles Marineris, etwa 4.000 Kilometer lang. Trockene Flusstäler zeigen, dass dort früher flüssiges Wasser floss.",
      "Zwei kleine Monde, Phobos und Deimos, umkreisen den Mars. Viele Raumsonden haben den Planeten untersucht. Viking 1 und 2 landeten 1976, und seit 1997 sind Rover über die Oberfläche gefahren: Sojourner, Spirit, Opportunity, Curiosity und Perseverance. 2021 gelang dem Hubschrauber Ingenuity der erste Motorflug auf einem anderen Planeten.",
      SOURCE_DE,
    ],
    ja: [
      "火星の幅は地球の約半分の6,800 kmで、太陽から4番目の惑星です。日光が届くまで約13分かかります。",
      "火星の1日は約24時間37分で地球とほぼ同じ、1年は687日（地球の日数）です。自転軸が約25度傾いているので、季節があります。",
      "薄い大気はほとんどが二酸化炭素で、気圧は地球の約100分の1です。平均気温は約-65 °Cです。赤い色は、ちりにふくまれる酸化鉄、つまりさびから来ています。",
      "火星には、太陽系で知られている最も高い火山、高さ約22 kmのオリンポス山と、長さ約4,000 kmのマリネリス峡谷があります。干上がった川の谷は、かつてそこに液体の水が流れていたことを示しています。",
      "フォボスとダイモスという2つの小さな衛星が火星を回っています。多くの探査機がこの惑星を調べてきました。バイキング1号と2号は1976年に着陸し、1997年からはローバーが地表を走っています。ソジャーナ、スピリット、オポチュニティ、キュリオシティ、パーサヴィアランスです。2021年にはヘリコプターのインジェニュイティが、ほかの惑星で初めての動力飛行をしました。",
      SOURCE_JA,
    ],
    bg: [
      "Марс е около половината от ширината на Земята, 6800 километра, и е четвъртата планета от Слънцето. Слънчевата светлина има нужда от около 13 минути, за да стигне до него.",
      "Един ден на Марс трае около 24 часа и 37 минути, почти като на Земята, а една година трае 687 земни дни. Оста му е наклонена на около 25 градуса, затова има сезони.",
      "Разреденият въздух е предимно въглероден диоксид, а налягането е около една стотна от това на Земята. Средната температура е около минус 65 градуса по Целзий. Червеният цвят идва от железен оксид, тоест ръжда, в праха.",
      "Марс има най-високия известен вулкан в Слънчевата система, Олимп, висок около 22 километра, и система от каньони, Долините Маринер, дълга около 4000 километра. Сухи речни долини показват, че някога там е текла течна вода.",
      "Две малки луни, Фобос и Деймос, обикалят Марс. Много апарати са изследвали планетата. Викинг 1 и 2 кацнаха през 1976 г., а от 1997 г. марсоходи се движат по повърхността: Соджърнър, Спирит, Опортюнити, Кюриосити и Пърсивиърънс. През 2021 г. хеликоптерът Инджинюити направи първия полет с двигател на друга планета.",
      SOURCE_BG,
    ],
  },
  Jupiter: {
    title: { en: "Jupiter", de: "Jupiter" },
    en: [
      "Jupiter is the biggest planet in the Solar System: about 143,000 kilometres wide, more than eleven times the width of Earth. It has more than 300 times the mass of Earth and about two and a half times the mass of all the other planets together.",
      "It is a gas giant without a solid surface, made mostly of hydrogen and helium. It orbits 5.2 times farther from the Sun than Earth does, sunlight needs about 43 minutes to get there, and one year lasts almost 12 Earth years.",
      "Despite its size, Jupiter turns faster than any other planet: a day lasts only about 10 hours. Fast winds pull its clouds apart into bright and dark bands.",
      "The Great Red Spot is a storm that has been watched for at least 150 years. It is about as wide as Earth, or a little wider, and it has been shrinking.",
      "Galileo Galilei discovered its four large moons in 1610: Io, Europa, Ganymede and Callisto. Ganymede is the largest moon in the Solar System, larger than the planet Mercury. The spacecraft Galileo studied Jupiter from orbit between 1995 and 2003, and the probe Juno began to orbit it in 2016.",
      SOURCE_EN,
    ],
    de: [
      "Jupiter ist der größte Planet des Sonnensystems: etwa 143.000 Kilometer breit, mehr als elfmal so breit wie die Erde. Er hat mehr als 300 Mal die Masse der Erde und etwa zweieinhalb Mal so viel Masse wie alle anderen Planeten zusammen.",
      "Er ist ein Gasriese ohne feste Oberfläche und besteht hauptsächlich aus Wasserstoff und Helium. Er umkreist die Sonne in 5,2 Mal so großem Abstand wie die Erde, das Sonnenlicht braucht etwa 43 Minuten bis dorthin, und ein Jahr dauert fast 12 Erdjahre.",
      "Trotz seiner Größe dreht sich Jupiter schneller als jeder andere Planet: Ein Tag dauert nur etwa 10 Stunden. Schnelle Winde ziehen seine Wolken zu hellen und dunklen Bändern auseinander.",
      "Der Große Rote Fleck ist ein Sturm, der seit mindestens 150 Jahren beobachtet wird. Er ist etwa so breit wie die Erde oder etwas breiter und wird kleiner.",
      "Galileo Galilei entdeckte 1610 die vier großen Monde: Io, Europa, Ganymed und Kallisto. Ganymed ist der größte Mond des Sonnensystems, größer als der Planet Merkur. Die Raumsonde Galileo erforschte Jupiter zwischen 1995 und 2003 aus der Umlaufbahn, und die Sonde Juno begann 2016, ihn zu umkreisen.",
      SOURCE_DE,
    ],
    ja: [
      "木星は太陽系で最も大きな惑星で、幅は約143,000 km、地球の11倍以上です。質量は地球の300倍以上で、ほかのすべての惑星を合わせた質量の約2.5倍です。",
      "固い表面のないガス惑星で、ほとんどが水素とヘリウムでできています。太陽からの距離は地球の5.2倍で、日光が届くまで約43分かかり、1年は地球のほぼ12年です。",
      "大きいのに、木星はほかのどの惑星より速く自転していて、1日はわずか約10時間です。速い風が雲を明るい帯と暗い帯に引きのばしています。",
      "大赤斑は、少なくとも150年前から観測されている嵐です。幅は地球と同じか少し大きいくらいで、小さくなってきています。",
      "ガリレオ・ガリレイは1610年に4つの大きな衛星、イオ、エウロパ、ガニメデ、カリストを発見しました。ガニメデは太陽系で最も大きな衛星で、惑星の水星より大きいのです。探査機ガリレオは1995年から2003年まで周回して木星を調べ、探査機ジュノーは2016年に周回を始めました。",
      SOURCE_JA,
    ],
    bg: [
      "Юпитер е най-голямата планета в Слънчевата система: широк е около 143 000 километра, над единадесет пъти ширината на Земята. Масата му е над 300 пъти тази на Земята и около два пъти и половина масата на всички останали планети заедно.",
      "Той е газов гигант без твърда повърхност, изграден предимно от водород и хелий. Обикаля 5,2 пъти по-далеч от Слънцето от Земята, слънчевата светлина има нужда от около 43 минути, за да стигне дотам, а една година трае почти 12 земни години.",
      "Въпреки размера си Юпитер се върти по-бързо от всяка друга планета: един ден трае само около 10 часа. Бързи ветрове разтягат облаците му в светли и тъмни ивици.",
      "Голямото червено петно е буря, наблюдавана от поне 150 години. Широко е колкото Земята или малко повече и се смалява.",
      "Галилео Галилей откри четирите му големи луни през 1610 г.: Йо, Европа, Ганимед и Калисто. Ганимед е най-голямата луна в Слънчевата система, по-голяма от планетата Меркурий. Апаратът Галилео изследваше Юпитер от орбита между 1995 и 2003 г., а сондата Джуно започна да го обикаля през 2016 г.",
      SOURCE_BG,
    ],
  },
  Saturn: {
    title: { en: "Saturn", de: "Saturn" },
    en: [
      "Saturn is the second largest planet, about 120,500 kilometres wide, nine times the width of Earth, and the sixth from the Sun, about 9.6 times as far away as Earth. Sunlight needs about an hour and twenty minutes to get there.",
      "It is the planet with the lowest density, lower than that of water. It is made mostly of hydrogen and helium.",
      "Its rings are the best known feature. They are mostly water ice, from tiny grains to pieces as big as houses. The main rings reach about 140,000 kilometres from the planet, yet in many places they are only about ten metres thick.",
      "A day on Saturn lasts about ten and a half hours. Its axis is tilted by 27 degrees, so it has seasons, and at its north pole a six sided stream of wind circles the pole.",
      "The spacecraft Cassini orbited Saturn from 2004 to 2017 and ended its mission on purpose by diving into the planet's atmosphere. The probe Huygens landed on the moon Titan in 2005. Cassini also found jets of water ice shooting out of the small moon Enceladus.",
      SOURCE_EN,
    ],
    de: [
      "Saturn ist der zweitgrößte Planet, etwa 120.500 Kilometer breit, neunmal so breit wie die Erde, und der sechste von der Sonne, etwa 9,6 Mal so weit entfernt wie die Erde. Das Sonnenlicht braucht rund eine Stunde und zwanzig Minuten bis dorthin.",
      "Er ist der Planet mit der geringsten Dichte, sie liegt unter der von Wasser. Er besteht hauptsächlich aus Wasserstoff und Helium.",
      "Am bekanntesten sind seine Ringe. Sie bestehen hauptsächlich aus Wassereis, von winzigen Körnern bis zu hausgroßen Brocken. Die Hauptringe reichen etwa 140.000 Kilometer weit vom Planeten weg, sind aber an vielen Stellen nur etwa zehn Meter dick.",
      "Ein Tag auf Saturn dauert etwa zehneinhalb Stunden. Seine Achse ist um 27 Grad geneigt, deshalb gibt es Jahreszeiten, und am Nordpol kreist ein sechseckiger Windstrom um den Pol.",
      "Die Raumsonde Cassini umkreiste Saturn von 2004 bis 2017 und beendete ihre Mission absichtlich mit einem Sturz in die Atmosphäre des Planeten. Die Sonde Huygens landete 2005 auf dem Mond Titan. Cassini fand außerdem Fontänen aus Wassereis am kleinen Mond Enceladus.",
      SOURCE_DE,
    ],
    ja: [
      "土星は2番目に大きな惑星で、幅は約120,500 km、地球の9倍です。太陽から6番目の惑星で、距離は地球の約9.6倍です。日光が届くまで約1時間20分かかります。",
      "密度が最も低い惑星で、水より低いのです。ほとんどが水素とヘリウムでできています。",
      "いちばん有名なのは環です。ほとんどが水の氷で、小さな粒から家ほどの大きさのかたまりまであります。主な環は惑星から約140,000 kmまで広がっていますが、多くの場所で厚さはわずか約10 mです。",
      "土星の1日は約10時間半です。自転軸が27度傾いているので季節があり、北極では六角形の風の流れが極のまわりを回っています。",
      "探査機カッシーニは2004年から2017年まで土星を周回し、最後はわざと土星の大気に飛びこんで任務を終えました。探査機ホイヘンスは2005年に衛星タイタンに着陸しました。カッシーニは、小さな衛星エンケラドゥスから水の氷が噴き出しているのも見つけました。",
      SOURCE_JA,
    ],
    bg: [
      "Сатурн е втората по големина планета, широк около 120 500 километра, девет пъти ширината на Земята, и шестата от Слънцето, около 9,6 пъти по-далеч от Земята. Слънчевата светлина има нужда от около час и двадесет минути, за да стигне дотам.",
      "Той е планетата с най-ниска плътност, по-ниска от тази на водата. Изграден е предимно от водород и хелий.",
      "Пръстените му са най-известната му черта. Те са предимно от воден лед, от мънички зрънца до парчета, големи колкото къщи. Главните пръстени стигат до около 140 000 километра от планетата, а на много места са дебели само около десет метра.",
      "Един ден на Сатурн трае около десет часа и половина. Оста му е наклонена на 27 градуса, затова има сезони, а на северния му полюс шестоъгълно течение от вятър обикаля полюса.",
      "Апаратът Касини обикаляше Сатурн от 2004 до 2017 г. и завърши мисията си нарочно, като се гмурна в атмосферата на планетата. Сондата Хюйгенс кацна на луната Титан през 2005 г. Касини откри и струи от воден лед, които изригват от малката луна Енцелад.",
      SOURCE_BG,
    ],
  },
  Uranus: {
    title: { en: "Uranus", de: "Uranus" },
    en: [
      "Uranus is the seventh planet, about 51,100 kilometres wide, four times the width of Earth. It is about 19 times as far from the Sun as Earth, sunlight needs about two hours and forty minutes to get there, and one year lasts 84 Earth years.",
      "It was the first planet found with a telescope: William Herschel discovered it in 1781.",
      "Uranus turns on its side. Its axis is tilted by 98 degrees, so during its long seasons one pole points almost straight at the Sun for decades.",
      "Its blue green colour comes from methane in the atmosphere, which swallows red light. It has the coldest atmosphere measured in the Solar System, down to about minus 224 degrees Celsius, and 13 known rings.",
      "The spacecraft Voyager 2 flew past in January 1986 and is so far the only one that has been there.",
      SOURCE_EN,
    ],
    de: [
      "Uranus ist der siebte Planet, etwa 51.100 Kilometer breit, viermal so breit wie die Erde. Er ist etwa 19 Mal so weit von der Sonne entfernt wie die Erde, das Sonnenlicht braucht etwa zwei Stunden und vierzig Minuten bis dorthin, und ein Jahr dauert 84 Erdjahre.",
      "Er war der erste Planet, der mit einem Teleskop entdeckt wurde: William Herschel fand ihn 1781.",
      "Uranus dreht sich auf der Seite. Seine Achse ist um 98 Grad geneigt, deshalb zeigt in seinen langen Jahreszeiten ein Pol jahrzehntelang fast direkt zur Sonne.",
      "Seine blaugrüne Farbe kommt vom Methan in der Atmosphäre, das rotes Licht verschluckt. Er hat die kälteste Atmosphäre, die im Sonnensystem gemessen wurde, bis zu etwa minus 224 Grad Celsius, und 13 bekannte Ringe.",
      "Die Raumsonde Voyager 2 flog im Januar 1986 vorbei und ist bisher die einzige Sonde, die dort war.",
      SOURCE_DE,
    ],
    ja: [
      "天王星は7番目の惑星で、幅は約51,100 km、地球の4倍です。太陽からの距離は地球の約19倍で、日光が届くまで約2時間40分かかり、1年は地球の84年です。",
      "望遠鏡で見つかった最初の惑星です。ウィリアム・ハーシェルが1781年に発見しました。",
      "天王星は横だおしで自転しています。自転軸が98度傾いているので、長い季節の間、一方の極が何十年もほぼまっすぐ太陽を向きます。",
      "青緑色は、大気中のメタンが赤い光を吸いこむからです。太陽系で測られた中で最も冷たい大気を持ち、約-224 °Cまで下がります。知られている環は13本です。",
      "探査機ボイジャー2号が1986年1月にそばを通りました。今のところ、そこへ行ったのはこの1機だけです。",
      SOURCE_JA,
    ],
    bg: [
      "Уран е седмата планета, широк около 51 100 километра, четири пъти ширината на Земята. Той е около 19 пъти по-далеч от Слънцето от Земята, слънчевата светлина има нужда от около два часа и четиридесет минути, за да стигне дотам, а една година трае 84 земни години.",
      "Той е първата планета, открита с телескоп: Уилям Хершел го откри през 1781 г.",
      "Уран се върти на една страна. Оста му е наклонена на 98 градуса, затова през дългите му сезони единият полюс сочи почти право към Слънцето с десетилетия.",
      "Синьо-зеленият му цвят идва от метана в атмосферата, който поглъща червената светлина. Той има най-студената измерена атмосфера в Слънчевата система, до около минус 224 градуса по Целзий, и 13 известни пръстена.",
      "Апаратът Вояджър 2 прелетя покрай него през януари 1986 г. и засега е единственият, който е бил там.",
      SOURCE_BG,
    ],
  },
  Neptune: {
    title: { en: "Neptune", de: "Neptun" },
    en: [
      "Neptune is the planet farthest from the Sun, about 49,500 kilometres wide and about 30 times as far from the Sun as Earth. Sunlight needs more than four hours to get there, and one year lasts almost 165 Earth years. In 2011 it finished its first full orbit since its discovery.",
      "Neptune was found by calculation before anyone saw it. Irregularities in the orbit of Uranus made astronomers predict where an unknown planet should be, and Johann Galle found it there in 1846.",
      "It is a deep blue ice giant, and methane gives it its colour. The winds are the fastest in the Solar System, up to about 2,000 kilometres per hour, and the mean temperature is about minus 200 degrees Celsius.",
      "Its largest moon Triton orbits the planet backwards, which points to it having been captured from the outer Solar System.",
      "Voyager 2 is the only spacecraft that has visited. It flew past in August 1989 and saw a huge dark storm, the Great Dark Spot. It had gone when the Hubble Space Telescope looked again in 1994.",
      SOURCE_EN,
    ],
    de: [
      "Neptun ist der von der Sonne am weitesten entfernte Planet, etwa 49.500 Kilometer breit und rund 30 Mal so weit von der Sonne entfernt wie die Erde. Das Sonnenlicht braucht mehr als vier Stunden bis dorthin, und ein Jahr dauert fast 165 Erdjahre. 2011 beendete er seinen ersten vollen Umlauf seit seiner Entdeckung.",
      "Neptun wurde durch Rechnung gefunden, bevor ihn jemand sah. Unregelmäßigkeiten in der Bahn von Uranus ließen Astronomen vorhersagen, wo ein unbekannter Planet stehen müsste, und Johann Galle fand ihn dort 1846.",
      "Er ist ein tiefblauer Eisriese, Methan gibt ihm die Farbe. Die Winde sind die schnellsten im Sonnensystem, bis zu etwa 2.000 Kilometer pro Stunde, und die mittlere Temperatur liegt bei etwa minus 200 Grad Celsius.",
      "Sein größter Mond Triton umkreist den Planeten rückwärts, das spricht dafür, dass er aus dem äußeren Sonnensystem eingefangen wurde.",
      "Voyager 2 ist die einzige Sonde, die ihn besucht hat. Sie flog im August 1989 vorbei und sah einen riesigen dunklen Sturm, den Großen Dunklen Fleck. Er war verschwunden, als das Weltraumteleskop Hubble 1994 wieder hinschaute.",
      SOURCE_DE,
    ],
    ja: [
      "海王星は太陽から最も遠い惑星で、幅は約49,500 km、太陽からの距離は地球の約30倍です。日光が届くまで4時間以上かかり、1年は地球のほぼ165年です。2011年、発見されてから初めて1周を終えました。",
      "海王星は、だれかが見る前に計算で見つかりました。天王星の軌道の乱れから、天文学者は未知の惑星がどこにあるはずかを予測し、1846年にヨハン・ガレがそこで見つけたのです。",
      "深い青色の巨大氷惑星で、メタンがその色をつくっています。風は太陽系で最も速く、時速約2,000 kmに達し、平均気温は約-200 °Cです。",
      "最大の衛星トリトンは惑星を逆向きに回っています。これは、太陽系の外側からとらえられたことを示しています。",
      "訪れた探査機はボイジャー2号だけです。1989年8月にそばを通り、巨大な暗い嵐、大暗斑を見ました。1994年にハッブル宇宙望遠鏡がふたたび見たときには、それは消えていました。",
      SOURCE_JA,
    ],
    bg: [
      "Нептун е най-отдалечената от Слънцето планета, широк около 49 500 километра и около 30 пъти по-далеч от Слънцето от Земята. Слънчевата светлина има нужда от над четири часа, за да стигне дотам, а една година трае почти 165 земни години. През 2011 г. той завърши първата си пълна обиколка от откриването си.",
      "Нептун беше открит с изчисления, преди някой да го види. Неправилности в орбитата на Уран накараха астрономите да предскажат къде трябва да е неизвестна планета и Йохан Гале го намери там през 1846 г.",
      "Той е тъмносин леден гигант и метанът му дава цвета. Ветровете са най-бързите в Слънчевата система, до около 2000 километра в час, а средната температура е около минус 200 градуса по Целзий.",
      "Най-голямата му луна Тритон обикаля планетата обратно, което подсказва, че е била уловена от външната Слънчева система.",
      "Вояджър 2 е единственият апарат, който го е посетил. Той прелетя покрай него през август 1989 г. и видя огромна тъмна буря, Голямото тъмно петно. То беше изчезнало, когато космическият телескоп Хъбъл погледна отново през 1994 г.",
      SOURCE_BG,
    ],
  },
  // The dwarf planets: the figures come from NASA's facts pages of Ceres and Pluto and the Pluto Fact Sheet.
  Ceres: {
    title: { en: "Ceres", de: "Ceres" },
    en: [
      "Ceres is a dwarf planet and the largest object in the asteroid belt between Mars and Jupiter. It is the only dwarf planet in the inner Solar System. Giuseppe Piazzi spotted it in 1801, the first member of the belt ever found.",
      "It is about 940 kilometres across, less than a tenth of the width of the Earth. Sunlight needs about 22 minutes to reach it, and one trip round the Sun takes 1,682 Earth days, about 4.6 years. A day on Ceres lasts only about 9 hours.",
      "Ceres probably has a mantle of water ice, and it may be as much as a quarter water. Its surface is covered with small, young craters, none larger than about 280 kilometres.",
      "In 2015 NASA's Dawn arrived, and Ceres became the first dwarf planet to be visited by a spacecraft.",
      "The figures come from NASA (Ceres facts) and JPL's Small-Body Database.",
    ],
    de: [
      "Ceres ist ein Zwergplanet und das größte Objekt im Asteroidengürtel zwischen Mars und Jupiter. Sie ist der einzige Zwergplanet im inneren Sonnensystem. Giuseppe Piazzi entdeckte sie 1801, als erstes Mitglied des Gürtels überhaupt.",
      "Sie ist etwa 940 Kilometer breit, weniger als ein Zehntel der Breite der Erde. Das Sonnenlicht braucht rund 22 Minuten bis zu ihr, und ein Umlauf um die Sonne dauert 1.682 Erdtage, etwa 4,6 Jahre. Ein Tag auf Ceres dauert nur etwa 9 Stunden.",
      "Ceres hat wahrscheinlich einen Mantel aus Wassereis und besteht vielleicht bis zu einem Viertel aus Wasser. Ihre Oberfläche ist mit kleinen, jungen Kratern übersät, keiner größer als etwa 280 Kilometer.",
      "2015 kam die NASA-Sonde Dawn an, und Ceres wurde der erste Zwergplanet, den eine Raumsonde besuchte.",
      "Die Zahlen stammen von der NASA (Ceres-Fakten) und aus der Small-Body Database des JPL.",
    ],
    ja: [
      "ケレスは準惑星で、火星と木星の間にある小惑星帯で最も大きな天体です。太陽系の内側にあるただ1つの準惑星です。1801年にジュゼッペ・ピアッツィが見つけ、小惑星帯で初めて見つかった天体になりました。",
      "直径は約940 kmで、地球の幅の10分の1にもなりません。日光が届くまで約22分かかり、太陽のまわりを1周するのに1,682日、約4.6年かかります。ケレスの1日はわずか約9時間です。",
      "ケレスにはおそらく水の氷のマントルがあり、4分の1ほどが水かもしれません。表面は小さくて新しいクレーターにおおわれていて、どれも約280 kmより大きくはありません。",
      "2015年にNASAのドーンが到着し、ケレスは探査機が訪れた最初の準惑星になりました。",
      "数値はNASA（ケレスの解説）とJPLの小天体データベースによります。",
    ],
    bg: [
      "Церера е планета джудже и най-големият обект в астероидния пояс между Марс и Юпитер. Тя е единствената планета джудже във вътрешната Слънчева система. Джузепе Пиаци я забеляза през 1801 г., първият открит член на пояса.",
      "Тя е около 940 километра в диаметър, по-малко от една десета от ширината на Земята. Слънчевата светлина има нужда от около 22 минути, за да стигне до нея, а една обиколка около Слънцето трае 1682 земни дни, около 4,6 години. Един ден на Церера трае само около 9 часа.",
      "Церера вероятно има мантия от воден лед и може да е до една четвърт вода. Повърхността ѝ е покрита с малки, млади кратери, нито един по-голям от около 280 километра.",
      "През 2015 г. пристигна Зора (Dawn) на НАСА и Церера стана първата планета джудже, посетена от космически апарат.",
      "Числата са от НАСА (факти за Церера) и от базата данни за малки тела на JPL.",
    ],
  },
  Pluto: {
    title: { en: "Pluto", de: "Pluto" },
    en: [
      "Pluto is a dwarf planet in the Kuiper Belt, beyond Neptune. Clyde Tombaugh discovered it in 1930, and for 76 years it counted as the ninth planet. In 2006 the International Astronomical Union made it a dwarf planet, because other objects might cross its orbit.",
      "It has a radius of 1,188 kilometres, less than a fifth of the Earth's. Its orbit is oval and tilted: one trip round the Sun takes about 248 years, and it comes as close as 30 AU and goes as far as 49.3 AU. Sunlight needs about 5.5 hours to get there.",
      "A day on Pluto lasts about 153 hours, and it turns the other way round, from east to west. Its thin air is mostly nitrogen, methane and carbon monoxide, and on average it is about minus 232 degrees Celsius.",
      "Pluto has five known moons; the largest, Charon, is about half its size. NASA's New Horizons flew past in July 2015 and found mountains, valleys, plains, craters and glaciers, and the bright \"heart\" seen in its pictures.",
      "The figures come from NASA (Pluto facts and the Pluto Fact Sheet).",
    ],
    de: [
      "Pluto ist ein Zwergplanet im Kuipergürtel, jenseits des Neptun. Clyde Tombaugh entdeckte ihn 1930, und 76 Jahre lang galt er als neunter Planet. 2006 machte ihn die Internationale Astronomische Union zum Zwergplaneten, weil andere Objekte seine Bahn kreuzen können.",
      "Sein Radius beträgt 1.188 Kilometer, weniger als ein Fünftel des Erdradius. Seine Bahn ist oval und geneigt: Ein Umlauf um die Sonne dauert etwa 248 Jahre, dabei kommt er bis auf 30 AE heran und entfernt sich bis auf 49,3 AE. Das Sonnenlicht braucht etwa 5,5 Stunden bis dorthin.",
      "Ein Tag auf Pluto dauert etwa 153 Stunden, und er dreht sich andersherum, von Osten nach Westen. Seine dünne Luft besteht vor allem aus Stickstoff, Methan und Kohlenmonoxid, im Mittel ist es dort etwa minus 232 Grad Celsius kalt.",
      "Pluto hat fünf bekannte Monde; der größte, Charon, ist etwa halb so groß wie er. Die NASA-Sonde New Horizons flog im Juli 2015 vorbei und fand Berge, Täler, Ebenen, Krater und Gletscher, und das helle „Herz“, das auf ihren Bildern zu sehen ist.",
      "Die Zahlen stammen von der NASA (Pluto-Fakten und Pluto Fact Sheet).",
    ],
    ja: [
      "冥王星は海王星の向こう、カイパーベルトにある準惑星です。1930年にクライド・トンボーが発見し、76年間9番目の惑星とされていました。2006年、国際天文学連合は、ほかの天体がその軌道を横切るかもしれないことから、冥王星を準惑星としました。",
      "半径は1,188 kmで、地球の5分の1にもなりません。軌道は楕円形で傾いていて、太陽のまわりを1周するのに約248年かかり、近いときは30 au、遠いときは49.3 auまで離れます。日光が届くまで約5.5時間かかります。",
      "冥王星の1日は約153時間で、逆向き、つまり東から西へ自転しています。薄い大気はほとんどが窒素、メタン、一酸化炭素で、平均気温は約-232 °Cです。",
      "冥王星には知られている衛星が5つあり、最大のカロンは冥王星の約半分の大きさです。NASAのニュー・ホライズンズは2015年7月にそばを通り、山、谷、平原、クレーター、氷河、そして写真に写った明るい「ハート」を見つけました。",
      "数値はNASA（冥王星の解説と冥王星ファクトシート）によります。",
    ],
    bg: [
      "Плутон е планета джудже в пояса на Кайпер, отвъд Нептун. Клайд Томбо го откри през 1930 г. и 76 години той се смяташе за деветата планета. През 2006 г. Международният астрономически съюз го направи планета джудже, защото други обекти може да пресичат орбитата му.",
      "Радиусът му е 1188 километра, по-малко от една пета от този на Земята. Орбитата му е овална и наклонена: една обиколка около Слънцето трае около 248 години, като той се приближава до 30 AU и се отдалечава до 49,3 AU. Слънчевата светлина има нужда от около 5,5 часа, за да стигне дотам.",
      "Един ден на Плутон трае около 153 часа и той се върти в обратна посока, от изток на запад. Разреденият му въздух е предимно азот, метан и въглероден оксид, а средната температура е около минус 232 градуса по Целзий.",
      "Плутон има пет известни луни; най-голямата, Харон, е около половината от размера му. Нови хоризонти на НАСА прелетя покрай него през юли 2015 г. и откри планини, долини, равнини, кратери и ледници, както и светлото „сърце“, видяно на снимките му.",
      "Числата са от НАСА (факти за Плутон и справката за Плутон).",
    ],
  },
};
export const SOLAR_PLANET_NAMES = Object.keys(SOLAR_STORIES);

// Stories of the visitors of the Solar System: comets, interstellar objects and spacecraft. The numbers come from
// the JPL data (see visitorFacts in main.js), the sentence about each object is a plain fact that is well known.
const VISITOR_BLURB = {
  halley: {
    en: "Halley is the best known comet. It comes back about every 76 years and has been recorded since antiquity.",
    de: "Halley ist der bekannteste Komet. Er kommt etwa alle 76 Jahre wieder und ist seit der Antike überliefert.",
    ja: "ハレー彗星は最も有名な彗星です。約76年ごとに戻ってきて、古代から記録されています。",
    bg: "Халеевата комета е най-известната комета. Тя се връща на около 76 години и е записвана още от древността.",
  },
  "hale-bopp": {
    en: "Hale-Bopp was one of the brightest comets of recent decades and could be seen with the naked eye for months in 1997.",
    de: "Hale-Bopp war einer der hellsten Kometen der letzten Jahrzehnte und war 1997 monatelang mit bloßem Auge zu sehen.",
    ja: "ヘール・ボップ彗星は、ここ数十年で最も明るい彗星の1つで、1997年には何か月も肉眼で見えました。",
    bg: "Хейл-Боп беше една от най-ярките комети през последните десетилетия и през 1997 г. се виждаше с просто око с месеци.",
  },
  "67p": {
    en: "67P was visited by the ESA spacecraft Rosetta, which orbited it from 2014 to 2016 and set the lander Philae down on it.",
    de: "Zu 67P flog die ESA-Raumsonde Rosetta, die ihn von 2014 bis 2016 umkreiste und den Lander Philae auf ihm absetzte.",
    ja: "67PにはESAの探査機ロゼッタが向かい、2014年から2016年まで周回して、着陸機フィラエを降ろしました。",
    bg: "До 67P полетя апаратът Розета на ЕКА, който я обикаляше от 2014 до 2016 г. и спусна върху нея спускаемия апарат Филе.",
  },
  "swift-tuttle": {
    en: "Swift-Tuttle is the parent comet of the Perseid meteor shower, the dust it leaves behind burns up in our air every August.",
    de: "Swift-Tuttle ist der Mutterkomet des Perseiden-Meteorstroms, der Staub, den er hinterlässt, verglüht jeden August in unserer Luft.",
    ja: "スイフト・タットル彗星はペルセウス座流星群の母彗星です。残していったちりが、毎年8月に私たちの大気で燃えつきます。",
    bg: "Суифт-Татъл е родителската комета на метеорния поток Персеиди: прахът, който оставя, изгаря всеки август в нашия въздух.",
  },
  encke: {
    en: "Encke has one of the shortest periods of the known comets, it comes round again in only a few years.",
    de: "Encke hat eine der kürzesten Umlaufzeiten der bekannten Kometen, er kommt schon nach wenigen Jahren wieder.",
    ja: "エンケ彗星は、知られている彗星の中で最も周期が短いものの1つで、わずか数年でまた戻ってきます。",
    bg: "Енке има един от най-кратките периоди сред известните комети: връща се само след няколко години.",
  },
  neowise: {
    en: "NEOWISE was found in March 2020 and could be seen with the naked eye in July 2020.",
    de: "NEOWISE wurde im März 2020 entdeckt und war im Juli 2020 mit bloßem Auge zu sehen.",
    ja: "ネオワイズ彗星は2020年3月に発見され、2020年7月には肉眼で見えました。",
    bg: "NEOWISE беше открита през март 2020 г. и се виждаше с просто око през юли 2020 г.",
  },
  oumuamua: {
    en: "ʻOumuamua was found in October 2017. It was the first known object from another star system that passed through ours.",
    de: "ʻOumuamua wurde im Oktober 2017 entdeckt. Es war das erste bekannte Objekt aus einem anderen Sternsystem, das durch unseres zog.",
    ja: "オウムアムアは2017年10月に発見されました。私たちの太陽系を通りぬけた、ほかの恒星系から来た最初の天体です。",
    bg: "Оумуамуа беше открит през октомври 2017 г. Това беше първият известен обект от друга звездна система, който премина през нашата.",
  },
  borisov: {
    en: "Borisov was found by the amateur astronomer Gennady Borisov in August 2019. It is the first interstellar comet.",
    de: "Borisov wurde im August 2019 vom Amateurastronomen Gennadi Borisow entdeckt. Er ist der erste interstellare Komet.",
    ja: "ボリソフ彗星は2019年8月、アマチュア天文家ゲンナジー・ボリソフが発見しました。最初の恒星間彗星です。",
    bg: "Борисов беше открита през август 2019 г. от любителя астроном Генадий Борисов. Тя е първата междузвездна комета.",
  },
  "3i-atlas": {
    en: "3I/ATLAS was found on 1 July 2025 by the ATLAS survey. It is the third known object from another star system.",
    de: "3I/ATLAS wurde am 1. Juli 2025 vom ATLAS-Suchprogramm entdeckt. Es ist das dritte bekannte Objekt aus einem anderen Sternsystem.",
    ja: "3I/ATLASは2025年7月1日、ATLAS観測計画が発見しました。ほかの恒星系から来た、知られている3番目の天体です。",
    bg: "3I/ATLAS беше открит на 1 юли 2025 г. от прегледа ATLAS. Това е третият известен обект от друга звездна система.",
  },
  "voyager-1": {
    launched: "1977-09-05",
    en: "Voyager 1 flew past Jupiter and Saturn. It is the most distant human-made object and has been in interstellar space since 2012. It carries a golden record with sounds and pictures of Earth.",
    de: "Voyager 1 flog an Jupiter und Saturn vorbei. Sie ist das am weitesten entfernte Objekt von Menschenhand und seit 2012 im interstellaren Raum. Sie trägt eine goldene Schallplatte mit Klängen und Bildern der Erde.",
    ja: "ボイジャー1号は木星と土星のそばを通りました。人類がつくった最も遠くにある物体で、2012年から恒星間空間にいます。地球の音と画像をおさめたゴールデンレコードを積んでいます。",
    bg: "Вояджър 1 прелетя покрай Юпитер и Сатурн. Той е най-отдалеченият предмет, създаден от човека, и е в междузвездното пространство от 2012 г. Носи златна плоча със звуци и картини от Земята.",
  },
  "voyager-2": {
    launched: "1977-08-20",
    en: "Voyager 2 is the only spacecraft that has visited Uranus (1986) and Neptune (1989). It has been in interstellar space since 2018.",
    de: "Voyager 2 ist die einzige Raumsonde, die Uranus (1986) und Neptun (1989) besucht hat. Sie ist seit 2018 im interstellaren Raum.",
    ja: "ボイジャー2号は、天王星（1986年）と海王星（1989年）を訪れたただ1つの探査機です。2018年から恒星間空間にいます。",
    bg: "Вояджър 2 е единственият апарат, посетил Уран (1986 г.) и Нептун (1989 г.). В междузвездното пространство е от 2018 г.",
  },
  "new-horizons": {
    launched: "2006-01-19",
    en: "New Horizons flew past Pluto on 14 July 2015 and past the small object Arrokoth on 1 January 2019, and has gone on into the outer Solar System.",
    de: "New Horizons flog am 14. Juli 2015 an Pluto und am 1. Januar 2019 am kleinen Objekt Arrokoth vorbei und fliegt weiter durch das äußere Sonnensystem.",
    ja: "ニュー・ホライズンズは2015年7月14日に冥王星のそばを、2019年1月1日に小天体アロコスのそばを通り、太陽系の外側へ進み続けています。",
    bg: "Нови хоризонти прелетя покрай Плутон на 14 юли 2015 г. и покрай малкия обект Арокот на 1 януари 2019 г. и продължава към външната Слънчева система.",
  },
  juno: {
    launched: "2011-08-05",
    en: "Juno has orbited Jupiter since 4 July 2016 and studies its atmosphere, its magnetic field and its inside.",
    de: "Juno umkreist Jupiter seit dem 4. Juli 2016 und erforscht seine Atmosphäre, sein Magnetfeld und sein Inneres.",
    ja: "ジュノーは2016年7月4日から木星を周回し、大気、磁場、内部を調べています。",
    bg: "Джуно обикаля Юпитер от 4 юли 2016 г. и изследва атмосферата, магнитното поле и вътрешността му.",
  },
  parker: {
    launched: "2018-08-12",
    en: "Parker Solar Probe flies closer to the Sun than any other spacecraft and dives through the Sun's outer atmosphere, the corona.",
    de: "Parker Solar Probe fliegt näher an die Sonne als jede andere Raumsonde und taucht durch ihre äußere Atmosphäre, die Korona.",
    ja: "パーカー・ソーラー・プローブは、ほかのどの探査機よりも太陽に近づき、太陽の外側の大気、コロナの中を飛びぬけます。",
    bg: "Слънчевата сонда Паркър лети по-близо до Слънцето от всеки друг апарат и се гмурка през външната му атмосфера, короната.",
  },
  jwst: {
    launched: "2021-12-25",
    en: "The James Webb Space Telescope looks at the sky in infrared light. It sits at the Lagrange point L2, about 1.5 million kilometres from Earth on the side away from the Sun.",
    de: "Das James-Webb-Weltraumteleskop betrachtet den Himmel im Infrarotlicht. Es steht im Lagrange-Punkt L2, etwa 1,5 Millionen Kilometer von der Erde entfernt auf der sonnenabgewandten Seite.",
    ja: "ジェームズ・ウェッブ宇宙望遠鏡は、赤外線で空を見ます。地球から約150万km、太陽と反対側のラグランジュ点L2にあります。",
    bg: "Космическият телескоп Джеймс Уеб гледа небето в инфрачервена светлина. Той се намира в точката на Лагранж L2, на около 1,5 милиона километра от Земята, от страната, обърната обратно на Слънцето.",
  },
};

const dateLocale = (lang) => (lang === "en" ? "en-GB" : LOCALES[lang] ?? "en-GB");
const fmtDate = (d, lang) => d.toLocaleDateString(dateLocale(lang), { year: "numeric", month: "long", day: "numeric" });
const fmtNum = (x, lang, digits = 1) => x.toLocaleString(dateLocale(lang), { maximumFractionDigits: digits });
const fmtLight = (au, lang) => {
  const minutes = au * 8.31675;
  const L = (o) => o[lang] ?? o.en;
  return minutes < 90
    ? `${fmtNum(minutes, lang, 1)}${L({ de: " Minuten", en: " minutes", ja: "分", bg: " минути" })}`
    : `${fmtNum(minutes / 60, lang, 1)}${L({ de: " Stunden", en: " hours", ja: "時間", bg: " часа" })}`;
};

export function objectStory(o, lang) {
  const L4 = (t) => t[lang] ?? t.en;
  const blurb = VISITOR_BLURB[o.key]?.[lang] ?? VISITOR_BLURB[o.key]?.en;
  const sun = fmtNum(o.sunAU, lang);
  const light = fmtLight(o.sunAU, lang);
  const source = L4({
    de: `Quelle: NASA/JPL (Small-Body-Datenbank und Horizons). Die Lage ist aus den Bahndaten berechnet, Stand ${o.retrieved}, und ungefähr.`,
    en: `Source: NASA/JPL (Small-Body Database and Horizons). The position is worked out from the orbit data, retrieved ${o.retrieved}, and is approximate.`,
    ja: `出典：NASA/JPL（小天体データベースとHorizons）。位置は軌道データから計算したもので（取得日 ${o.retrieved}）、おおよそです。`,
    bg: `Източник: НАСА/JPL (база данни за малки тела и Horizons). Положението е изчислено от орбиталните данни, към ${o.retrieved}, и е приблизително.`,
  });
  const now = L4({
    de: `Die Entfernung von der Sonne beträgt jetzt ${sun} Astronomische${sun === "1" ? " Einheit" : " Einheiten"} (eine Einheit sind 150 Millionen Kilometer). Das Licht braucht ${light} bis dorthin.`,
    en: `Its distance from the Sun is now ${sun} astronomical unit${sun === "1" ? "" : "s"} (one unit is 150 million kilometres). Light needs ${light} to get there.`,
    ja: `太陽からの距離は今 ${sun} 天文単位です（1天文単位は1億5000万km）。光がそこまで届くのに${light}かかります。`,
    bg: `Разстоянието от Слънцето сега е ${sun} астрономически ${sun === "1" ? "единица" : "единици"} (една единица е 150 милиона километра). Светлината има нужда от ${light}, за да стигне дотам.`,
  });

  if (o.kind === "spacecraft") {
    const launched = VISITOR_BLURB[o.key]?.launched;
    const day = launched ? fmtDate(new Date(launched), lang) : "";
    const startLine = launched ? L4({ de: `Gestartet: ${day}.`, en: `Launched: ${day}.`, ja: `打ち上げ：${day}。`, bg: `Изстрелян: ${day}.` }) : "";
    const earth = fmtNum(o.earthAU, lang, 2);
    const fromEarth = L4({
      de: `Die Entfernung von der Erde beträgt jetzt ${earth} Astronomische Einheiten.`,
      en: `Its distance from Earth is now ${earth} astronomical units.`,
      ja: `地球からの距離は今 ${earth} 天文単位です。`,
      bg: `Разстоянието от Земята сега е ${earth} астрономически единици.`,
    });
    const motionNote = ["voyager-1", "voyager-2", "new-horizons"].includes(o.key)
      ? L4({
          de: "Die Lage geht von der letzten Messung aus und läuft in gerader Linie weiter.",
          en: "The position goes on from the last measurement in a straight line.",
          ja: "位置は最後の測定から、まっすぐ進み続けるとして示しています。",
          bg: "Положението продължава от последното измерване по права линия.",
        })
      : o.key === "jwst"
        ? L4({
            de: "Die Karte setzt es an den Punkt L2 hinter der Erde und lässt es mit ihr um die Sonne laufen.",
            en: "The map puts it at the point L2 behind Earth and lets it go round the Sun with her.",
            ja: "地図では地球の向こうのL2点に置き、地球といっしょに太陽のまわりを回らせています。",
            bg: "Картата го поставя в точката L2 зад Земята и го оставя да обикаля Слънцето заедно с нея.",
          })
        : L4({
            de: "Diese Sonde kreist, die Karte zeigt sie nur grob an ihrer Stelle.",
            en: "This spacecraft goes round in an orbit, the map shows it only roughly at its place.",
            ja: "この探査機は軌道を回っていて、地図ではおおよその場所に示しているだけです。",
            bg: "Този апарат обикаля по орбита, картата го показва само приблизително на мястото му.",
          });
    return [blurb, startLine, now, fromEarth, motionNote, source].filter(Boolean);
  }
  if (o.kind === "interstellar") {
    const e = fmtNum(o.e, lang, 2);
    const v = fmtNum(o.vInf, lang, 0);
    const q = fmtNum(o.q, lang, 2);
    const peri = fmtDate(o.perihelion, lang);
    return [
      blurb,
      L4({
        de: `Seine Bahn ist keine Ellipse, sondern eine Hyperbel (Exzentrizität ${e}). Es kommt von außen, schwingt um die Sonne und verlässt unser System für immer. Fern von der Sonne ist es etwa ${v} Kilometer pro Sekunde schnell.`,
        en: `Its orbit is not an ellipse but a hyperbola (eccentricity ${e}). It came from outside, swung round the Sun and leaves our system for good. Far from the Sun it moves at about ${v} kilometres per second.`,
        ja: `軌道は楕円ではなく双曲線です（離心率 ${e}）。外からやってきて太陽のまわりを回り、私たちの太陽系を永遠に去っていきます。太陽から遠く離れると、秒速約${v} kmで進みます。`,
        bg: `Орбитата му не е елипса, а хипербола (ексцентрицитет ${e}). То идва отвън, завива около Слънцето и напуска нашата система завинаги. Далеч от Слънцето се движи с около ${v} километра в секунда.`,
      }),
      L4({
        de: `Der nächste Punkt zur Sonne lag bei ${q} Astronomischen Einheiten, am ${peri}.`,
        en: `Its closest point to the Sun was ${q} astronomical units, on ${peri}.`,
        ja: `太陽に最も近づいたのは ${q} 天文単位で、${peri}でした。`,
        bg: `На ${peri} най-близката му точка до Слънцето беше на ${q} астрономически единици.`,
      }),
      now,
      source,
    ];
  }
  const retro = o.incl > 90;
  const years = fmtNum(o.periodYears, lang, o.periodYears < 100 ? 1 : 0);
  const q = fmtNum(o.q, lang, 2);
  const Q = fmtNum(o.Q, lang, 0);
  const peri = fmtDate(o.perihelion, lang);
  const next = fmtDate(o.nextPerihelion, lang);
  const incl = fmtNum(o.incl, lang, 0);
  return [
    blurb,
    L4({
      de: `Er umkreist die Sonne in etwa ${years} Jahren auf einer lang gestreckten Bahn, von ${q} Astronomischen Einheiten im Sonnennächsten bis ${Q} im Sonnenfernsten.`,
      en: `It goes round the Sun in about ${years} years on a long stretched orbit, from ${q} astronomical units at its closest to ${Q} at its farthest.`,
      ja: `細長い軌道で、約${years}年かけて太陽のまわりを回ります。太陽に最も近いときは ${q} 天文単位、最も遠いときは ${Q} 天文単位です。`,
      bg: `Обикаля Слънцето за около ${years} години по дълга, разтеглена орбита, от ${q} астрономически единици в най-близката точка до ${Q} в най-далечната.`,
    }),
    L4({
      de: `Der letzte sonnennächste Punkt war am ${peri}. Der nächste kommt etwa am ${next} (aus den Bahnelementen gerechnet, die Planeten verschieben ihn um einige Monate).`,
      en: `The last closest approach to the Sun was on ${peri}. The next one comes at about ${next} (worked out from the orbital elements, the planets shift it by some months).`,
      ja: `前回太陽に最も近づいたのは${peri}でした。次は${next}ごろです（軌道要素からの計算で、惑星の影響で数か月ずれることがあります）。`,
      bg: `На ${peri} беше последното най-близко минаване покрай Слънцето. Следващото идва около ${next} (изчислено от орбиталните елементи, планетите го изместват с няколко месеца).`,
    }),
    L4({
      de: `Die Bahn ist um ${incl} Grad gegen die der Planeten geneigt${retro ? ", er läuft also gegen deren Richtung" : ""}.`,
      en: `The orbit is tilted by ${incl} degrees against that of the planets${retro ? ", so it runs against their direction" : ""}.`,
      ja: `軌道は惑星の軌道に対して${incl}度傾いています${retro ? "。つまり惑星とは逆向きに回っています" : ""}。`,
      bg: `Орбитата е наклонена на ${incl} градуса спрямо тази на планетите${retro ? ", значи се движи срещу тяхната посока" : ""}.`,
    }),
    now,
    source,
  ].filter(Boolean);
}

// Name of a Solar System planet in the menu. Earth has its own text in UI, the others reuse the story titles.
export const solarName = (name, lang) => SOLAR_STORIES[name]?.title[lang] ?? SOLAR_TITLES[lang]?.[name] ?? name;

export function buildStory(star, planet, lang) {
  const t = TEXT[lang];
  // The other planets of our own system. One that has no text of its own shows only its name.
  if (planet.solarObject) return { title: planet.pl_name, paragraphs: objectStory(planet.solarObject, lang) };
  // a moon of the Earth or of Jupiter (moons.js)
  if (planet.moon) return { title: moonName(planet.moon.id, lang), paragraphs: moonStory(planet.moon, planet.moonOf, lang) };
  if (planet.solarOther) {
    const story = SOLAR_STORIES[planet.pl_name];
    return story ? { title: story.title[lang] ?? SOLAR_TITLES[lang]?.[planet.pl_name] ?? story.title.en, paragraphs: story[lang] ?? story.en } : { title: planet.pl_name, paragraphs: [] };
  }
  if (star.solarSystem) return { title: UI[lang].earth.replace(/ \(.*\)/, ""), paragraphs: t.earth };

  const n = (value, digits) => num(lang, value, digits);
  const paragraphs = [];

  // The candidate texts are the ones that were recorded as audio, they must stay as they are.
  const intro = planet.habitable ? t.intro : t.introPlain;
  paragraphs.push(intro(planet.pl_name, star.hostname, n(star.dist_ly, 1)));

  const how = t.methods[planet.discoverymethod] ?? t.otherMethod(planet.discoverymethod);
  paragraphs.push(t.discovered(planet.disc_year, how));

  paragraphs.push(
    t.star(
      star.hostname,
      t.starClass[classIndex(star)],
      star.st_teff != null ? n(Math.round(star.st_teff)) : null,
      star.st_rad != null ? n(star.st_rad, 2) : null
    )
  );

  const facts = [];
  if (planet.pl_rade != null) facts.push((planet.radius_calculated ? t.radiusCalc : t.radius)(n(planet.pl_rade)));
  if (planet.pl_bmasse != null) facts.push(t.mass(n(planet.pl_bmasse, 2), planet.discoverymethod === "Radial Velocity"));
  if (planet.pl_orbper != null) facts.push(t.yearFact(t.year(n, planet.pl_orbper)));
  if (facts.length) {
    const list = facts.length > 1 ? `${facts.slice(0, -1).join(t.comma ?? ", ")}${t.and}${facts.at(-1)}` : facts[0];
    paragraphs.push(t.has(list));
  }

  if (planet.pl_eqt != null) {
    paragraphs.push(t.temp(n(Math.round(planet.pl_eqt)), n(Math.round(planet.pl_eqt - 273.15))));
  }

  const others = star.planets.filter((p) => p.pl_name !== planet.pl_name).map((p) => p.pl_name);
  paragraphs.push(others.length ? t.others(others.length, others.join(t.comma ?? ", ")) : t.alone);

  paragraphs.push(planet.habitable ? t.caveat : t.caveatPlain);

  return { title: planet.pl_name, paragraphs };
}
