// The three workshops (rocket, satellite, rover) are places of one island. This is the thread between them: a row of buttons in every
// workshop that closes this one and flies on to another, without a trip back to the list. sims.js registers how a workshop is opened.
let opener = null;
export const registerHub = (fn) => {
  opener = fn;
};
export const openHub = (id, quick = true) => opener?.(id, quick);
// the way back to mission control: universe.js registers how the panel is opened on it
let mission = null;
export const registerMission = (fn) => {
  mission = fn;
};
export const openMission = () => mission?.();
const MISSION = { en: "Mission Control", de: "Mission Control", ja: "ミッションコントロール", bg: "Мисиен контрол" };
// the button in the bar of a workshop: it closes the scene (shut) and opens My Universe on mission control
export function missionButton(lang, shut) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "island-skip island-mission";
  b.textContent = `📡 ${MISSION[lang] ?? MISSION.en}`;
  b.addEventListener("click", () => {
    shut();
    openMission();
  });
  return b;
}

const NAMES = {
  en: { rocket: "Rocket", satellite: "Satellite", rover: "Rover" },
  de: { rocket: "Rakete", satellite: "Satellit", rover: "Rover" },
  ja: { rocket: "ロケット", satellite: "衛星", rover: "ローバー" },
  bg: { rocket: "Ракета", satellite: "Сателит", rover: "Ровър" },
};
// the row of buttons; go(id) is called for another place than the current one
export function hubBar(lang, current, go) {
  const names = NAMES[lang] ?? NAMES.en;
  const row = document.createElement("div");
  row.className = "island-hub";
  for (const id of ["rocket", "satellite", "rover"]) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `island-hub-btn${id === current ? " on" : ""}`;
    b.textContent = names[id];
    b.disabled = id === current;
    b.addEventListener("click", () => go(id));
    row.append(b);
  }
  return row;
}
