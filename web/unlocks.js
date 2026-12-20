// Parts that the stars of the workshops unlock: new parts on top of the ones there are (nothing that the Moon road needs is ever locked).
// Each part has a real model:
// - Raptor 2 (SpaceX, Starship): 2,256 kN at sea level, 2,530 kN in vacuum, Isp 327 s at sea level, 1,630 kg (Wikipedia, SpaceX Raptor);
//   the Isp in vacuum of the sea-level engine, about 347 s, is an estimate (the 380 s often quoted is the vacuum engine with its big bell).
// - ROSA, the Roll-Out Solar Array (NASA, on the ISS since 2017): "20 percent lighter and four times smaller in volume than rigid panel arrays"
//   (nasa.gov, Rolling Out a Path to Future Space Travel).
// - BEAM, the Bigelow Expandable Activity Module (NASA, on the ISS since 2016): 1,413 kg for 16 m³ inside (NASA fact sheet; Wikipedia).
export const UNLOCKS = [
  { id: "raptor", stars: 10, sim: "rocket" },
  { id: "rosa", stars: 20, sim: "satellite" },
  { id: "inflatable", stars: 30, sim: "moonbase" },
];
// all stars of all workshops (the best test of every mission, see saveStars in workshop-kit.js)
export const starTotal = (sims = {}) =>
  Object.values(sims ?? {}).reduce((n, s) => n + Object.values(s?.stars ?? {}).reduce((a, b) => a + (Number(b) || 0), 0), 0);
export const unlockOf = (id) => UNLOCKS.find((u) => u.id === id);
export const isOpen = (sims, id) => starTotal(sims) >= (unlockOf(id)?.stars ?? 0);
// the next part still locked, or null when all are open
export const nextUnlock = (sims) => UNLOCKS.find((u) => starTotal(sims) < u.stars) ?? null;

const TEXT = {
  en: { names: { raptor: "Raptor 2 engine", rosa: "Roll-out solar wings (ROSA)", inflatable: "Inflatable habitat (like BEAM)" }, lock: (n, have) => `🔒 from ★ ${n} (you have ★ ${have})`, next: "Next unlock", all: "All parts unlocked", where: { rocket: "rocket workshop", satellite: "satellite workshop", moonbase: "Moon base workshop" } },
  de: { names: { raptor: "Raptor-2-Triebwerk", rosa: "Rollbare Solarflügel (ROSA)", inflatable: "Aufblasbares Wohnmodul (wie BEAM)" }, lock: (n, have) => `🔒 ab ★ ${n} (du hast ★ ${have})`, next: "Nächste Freischaltung", all: "Alle Teile freigeschaltet", where: { rocket: "Raketen-Werkstatt", satellite: "Satelliten-Werkstatt", moonbase: "Mondbasis-Werkstatt" } },
  ja: { names: { raptor: "ラプター2エンジン", rosa: "巻き取り式太陽電池翼（ROSA）", inflatable: "膨張式居住モジュール（BEAMのような）" }, lock: (n, have) => `🔒 ★ ${n} から（今は ★ ${have}）`, next: "次の解放", all: "すべての部品を解放", where: { rocket: "ロケット工房", satellite: "衛星工房", moonbase: "月面基地工房" } },
  bg: { names: { raptor: "Двигател Raptor 2", rosa: "Навиващи се слънчеви крила (ROSA)", inflatable: "Надуваем жилищен модул (като BEAM)" }, lock: (n, have) => `🔒 от ★ ${n} (имаш ★ ${have})`, next: "Следващо отключване", all: "Всички части са отключени", where: { rocket: "ракетната работилница", satellite: "работилницата за спътници", moonbase: "работилницата за лунна база" } },
};
export const unlockText = (lang) => TEXT[lang] ?? TEXT.en;
