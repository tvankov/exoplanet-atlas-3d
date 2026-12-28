// Where the discoveries are: the list in My Universe (discoveries.js) is sorted by these places. A new discovery needs a line here
// (tests/disc-places.test.mjs checks that every one has exactly one place).

export const PLACE_GROUPS = [
  {
    id: "moon", title: { en: "Moon", de: "Mond", ja: "月", bg: "Луна" },
    ids: ["apollo-11", "shackleton-crater", "moon-far-side", "solar-eclipse-from-moon", "moon-lava-tube", "moon-birth-theia", "apollo-8-earthrise"],
  },
  {
    id: "mars", title: { en: "Mars", de: "Mars", ja: "火星", bg: "Марс" },
    ids: ["jezero-crater", "olympus-mons", "valles-marineris", "mars-blue-sunset", "mars-co2-jets", "phobos", "perseverance-landing", "mars-megaflood", "mars-dust-devil"],
  },
  {
    id: "inner", title: { en: "Sun, Mercury, Venus and Earth", de: "Sonne, Merkur, Venus und Erde", ja: "太陽・水星・金星・地球", bg: "Слънце, Меркурий, Венера и Земя" },
    ids: ["venera-13", "venus-clouds", "mercury-long-day", "parker-solar-probe", "polar-lights", "chelyabinsk-meteor", "sun-red-giant", "carrington-storm", "total-solar-eclipse", "leonid-storm-1833"],
  },
  {
    id: "small", title: { en: "Asteroids and comets", de: "Asteroiden und Kometen", ja: "小惑星と彗星", bg: "Астероиди и комети" },
    ids: ["bennu", "apophis-2029", "asteroid-belt", "vesta-rheasilvia", "ceres-bright-spots", "ceres-ahuna-mons", "comet-67p-philae", "arrokoth", "comet-3i-atlas", "dart-impact", "halley", "oumuamua"],
  },
  {
    id: "giants", title: { en: "Jupiter and Saturn", de: "Jupiter und Saturn", ja: "木星と土星", bg: "Юпитер и Сатурн" },
    ids: ["cassini-grand-finale", "galileo-jupiter-probe", "jupiter-polar-cyclones", "iapetus-ridge", "mimas-herschel", "great-red-spot", "jupiter-aurora", "shoemaker-levy-9", "io-volcanoes", "europa-ocean", "saturn-rings", "saturn-hexagon", "titan-huygens", "enceladus-plumes", "io-wall-of-fire", "daphnis-ring-waves", "enceladus-between-geysers", "europa-night-glow"],
  },
  {
    id: "far", title: { en: "Uranus, Neptune and Pluto", de: "Uranus, Neptun und Pluto", ja: "天王星・海王星・冥王星", bg: "Уран, Нептун и Плутон" },
    ids: ["uranus-tilted", "miranda-verona-rupes", "neptune-diamond-rain", "triton-geysers", "pluto-heart"],
  },
  {
    id: "craft", title: { en: "Spaceflight", de: "Raumfahrt", ja: "宇宙飛行", bg: "Космически полети" },
    ids: ["voyager-1-light-day", "pale-blue-dot", "golden-record", "webb-telescope", "saturn-v-launch", "spacewalk-night", "capsule-reentry"],
  },
  {
    id: "exo", title: { en: "Alien worlds", de: "Fremde Welten", ja: "系外惑星", bg: "Чужди светове" },
    ids: ["proxima-cen-b", "51-peg-b", "kepler-16b", "trappist-1", "lava-world-55-cancri-e", "glass-rain", "wasp-12b", "pds-70-b", "hd-80606-b"],
  },
  {
    id: "deep", title: { en: "Stars, galaxies, universe", de: "Sterne, Galaxien, Universum", ja: "恒星・銀河・宇宙", bg: "Звезди, галактики, вселена" },
    ids: ["pillars-of-creation", "crab-nebula", "ring-nebula", "supernova-1987a", "eta-carinae", "betelgeuse-dimming", "magnetar-flare", "kilonova-gold", "star-torn-apart", "sagittarius-a-star", "m87-black-hole", "fermi-bubbles", "andromeda-collision", "cartwheel-galaxy", "bullet-cluster", "einstein-cross", "gravitational-waves", "cosmic-web", "oldest-light", "orion-nebula", "omega-centauri-night", "t-coronae-borealis", "v838-light-echo", "grb-221009a", "star-s2", "brightest-quasar", "black-hole-plunge", "first-stars"],
  },
];

// The groups of these discoveries (entries of the index), in the order of the places; a place without one is left out.
export function byPlace(entries) {
  const byId = new Map(entries.map((e) => [e.id, e]));
  return PLACE_GROUPS.map((g) => ({ id: g.id, title: g.title, entries: g.ids.map((id) => byId.get(id)).filter(Boolean) })).filter((g) => g.entries.length);
}
