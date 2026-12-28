// A walkable place as the picture of a discovery: the scene stands behind the panel of the story, without stick and buttons, and the camera goes
// to the view of the stage that is read. A button opens the place itself (walk about, or watch in full), and closing it brings the story back.
import { loadPlace } from "./index.js";
import { openWorld } from "./kit.js";
import { stopReading } from "../speak.js";

const GO = {
  walk: { en: "Walk about", de: "Zu Fuß erkunden", ja: "歩いて探検", bg: "Разходка пеша" },
  watch: { en: "Watch in full", de: "Ganz ansehen", ja: "全画面で見る", bg: "Гледай на цял екран" },
};
let now = null; // the place shown: { id, shot, lang, world, view, button, timer, seen, full }

// Where the eye stands for stage n: 0 the whole place from the landing spot, k in front of the k-th mark. A place one only watches: the time of
// its k-th line. A place may give its own list (world.shots).
export function shotOf(world, n, lang = "en") {
  if (world.shots?.[n]) return world.shots[n];
  if (world.watch) {
    const story = (world.text[lang] ?? world.text.en).story;
    const i = Math.min(n, story.length - 1);
    const from = story[i][0], to = story[i + 1]?.[0] ?? world.period;
    return { t: from, len: Math.max(1, to - from) };
  }
  const spot = n > 0 ? world.spots?.[(n - 1) % world.spots.length] : null;
  if (!spot) return { x: 0, z: 6, yaw: 0, pitch: world.pitch ?? 0.02 };
  const [x, z] = spot, dx = x, dz = z - 4, d = Math.hypot(dx, dz) || 1;
  return { x: x - (dx / d) * 6.5, z: z - (dz / d) * 6.5, yaw: Math.atan2(-dx, -dz), pitch: world.pitch ?? 0 };
}

export const stageCovers = () => !!now?.view && !now.full;

export async function showStage(id, n, lang) {
  // (a stage that could not be drawn, because another scene was on the screen, is built anew)
  if (now?.id === id && now.lang === lang && (now.view || now.full || !now.world)) {
    now.shot = n;
    now.view?.setShot(shotOf(now.world, n, lang));
    return;
  }
  hideStage();
  const mine = (now = { id, shot: n, lang, seen: false, full: null });
  const world = await loadPlace(id);
  if (now !== mine) return;
  mine.world = world;
  open(mine);
}

function open(mine) {
  mine.view = openWorld(mine.world, mine.lang, { backdrop: true, shot: shotOf(mine.world, mine.shot, mine.lang) });
  if (!mine.view) return; // another scene is on the screen
  const words = GO[mine.world.watch ? "watch" : "walk"];
  const button = document.createElement("button");
  button.type = "button";
  button.className = "kl-stage-go";
  button.textContent = `▶ ${words[mine.lang] ?? words.en}`;
  button.addEventListener("click", () => {
    stopReading();
    mine.view.close();
    mine.view = null;
    clearInterval(mine.timer);
    mine.full = openWorld(mine.world, mine.lang, {
      onClose: () => {
        mine.full = null;
        window.__klView = null;
        if (now === mine) open(mine);
      },
    });
    window.__klView = mine.full;
  });
  mine.view.root.append(button);
  mine.button = button;
  const place = () => {
    const panel = document.getElementById("profile-panel");
    const told = panel && !panel.hidden && panel.querySelector(".disc-stage");
    if (told) mine.seen = true;
    else if (mine.seen) return hideStage(); // the story was closed: its picture goes with it
    let w = window.innerWidth, h = window.innerHeight;
    if (told) {
      const box = panel.getBoundingClientRect();
      if (w <= 640) h = Math.max(220, Math.min(h, box.top));
      else if (box.left > w * 0.35) w = box.left;
    }
    mine.view.root.style.width = `${w}px`;
    mine.view.root.style.height = `${h}px`;
    // on a phone the legend and the bar of the top stay clear: the button sits low in the picture
    let low = told ? 12 : 200;
    // above the cards and bars that lie at the bottom of the picture
    for (const id of ["dock", "dpath"]) {
      const bar = document.getElementById(id);
      const box = bar && !bar.hidden ? bar.getBoundingClientRect() : null;
      if (box?.height && box.top < h && box.left < w) low = Math.max(low, h - box.top + 12);
    }
    button.style.bottom = `${low}px`;
  };
  mine.timer = setInterval(place, 250);
  place();
}

export function hideStage() {
  if (!now) return;
  const was = now;
  now = null;
  clearInterval(was.timer);
  was.view?.close();
}
