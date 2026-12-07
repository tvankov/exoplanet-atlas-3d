// The travel planner: ten recommended trips as templates, and the trips the visitor saves (in this browser only).
// A template only fills the fields; distance and travel time are worked out by the planner as for any other trip.

import { planetCanvas, starCanvas, medalCanvas } from "./sharecard.js";

const KEY = "space-explorer-trips";
const MAX_SAVED = 20;

export const RECOMMENDED = [
  { from: "Earth", to: "Mars", speed: "parker", en: "The classic: to Mars", de: "Der Klassiker: zum Mars", ja: "定番：火星へ", bg: "Класиката: до Марс" },
  { from: "Earth", to: "Venus", speed: "parker", en: "To our hot neighbour", de: "Zur heißen Nachbarin", ja: "灼熱の隣の星へ", bg: "До горещата съседка" },
  { from: "Earth", to: "Jupiter", speed: "voyager", en: "To the giant, as fast as Voyager 1", de: "Zum Riesen, so schnell wie Voyager 1", ja: "ボイジャー1号の速さで巨大惑星へ", bg: "До гиганта със скоростта на Вояджър 1" },
  { from: "Earth", to: "Saturn", speed: "parker", en: "To the rings of Saturn", de: "Zu den Ringen des Saturn", ja: "土星の環へ", bg: "До пръстените на Сатурн" },
  { from: "Earth", to: "Pluto", speed: "c1", en: "A ray of light to Pluto", de: "Ein Lichtstrahl zum Pluto", ja: "光の速さで冥王星へ", bg: "Светлинен лъч до Плутон" },
  { from: "Sun", to: "Neptune", speed: "c1", en: "Sunlight on its way to Neptune", de: "Sonnenlicht auf dem Weg zum Neptun", ja: "海王星へ向かう太陽の光", bg: "Слънчевата светлина към Нептун" },
  { from: "Earth", to: "Proxima Cen b", speed: "c09", en: "To the nearest exoplanet", de: "Zum nächsten Exoplaneten", ja: "最も近い系外惑星へ", bg: "До най-близката екзопланета" },
  { from: "Earth", to: "TRAPPIST-1", speed: "c1000", en: "Seven Earth-sized worlds", de: "Sieben erdgroße Welten", ja: "地球サイズの7つの世界", bg: "Седем свята с размера на Земята" },
  { from: "Earth", to: "51 Peg", speed: "c1000", en: "The first planet round a sun-like star", de: "Der erste Planet bei einem sonnenähnlichen Stern", ja: "太陽に似た星で最初の惑星へ", bg: "Първата планета при звезда като Слънцето" },
  { from: "Earth", to: "Sagittarius A*", speed: "c100000", en: "To the heart of the Milky Way", de: "Ins Herz der Milchstraße", ja: "天の川の中心へ", bg: "Към сърцето на Млечния път" },
];

const WORDS = {
  en: { recommended: "Recommended trips", mine: "My trips", save: "Save this trip", none: "Nothing saved yet. Saved trips stay in this browser.", remove: "Delete", full: "20 trips are saved, delete one first." },
  de: { recommended: "Empfohlene Reisen", mine: "Meine Reisen", save: "Diese Reise speichern", none: "Noch nichts gespeichert. Gespeicherte Reisen bleiben in diesem Browser.", remove: "Löschen", full: "20 Reisen sind gespeichert, lösche zuerst eine." },
  ja: { recommended: "おすすめの旅", mine: "保存した旅", save: "この旅を保存", none: "まだありません。保存した旅はこのブラウザーに残ります。", remove: "削除", full: "20件保存されています。先に1件削除してください。" },
  bg: { recommended: "Препоръчани пътувания", mine: "Моите пътувания", save: "Запази това пътуване", none: "Още няма. Запазените пътувания остават в този браузър.", remove: "Изтрий", full: "Запазени са 20 пътувания, първо изтрий едно." },
};

function load() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list.filter((t) => typeof t?.from === "string" && typeof t.to === "string" && typeof t.speed === "string").slice(0, MAX_SAVED) : [];
  } catch {
    return [];
  }
}

// current() reads the fields of the planner, apply(trip) fills them; label(place) writes a place in the language of the page
export function initTrips({ box, getLang, current, apply, label, speedLabel }) {
  let saved = load();
  let message = "";
  const store = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
      // not kept, still there for this visit
    }
  };
  const button = (text, press, cls = "") => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.className = cls;
    b.addEventListener("click", press);
    return b;
  };
  // a small picture of where it goes: the planet, the colour of a star, the black hole
  const picture = (to) => {
    if (["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"].includes(to)) return planetCanvas({ name: to }, "trip-pic", 34);
    if (to === "Sagittarius A*") return medalCanvas("compact-scholar", "trip-pic", 34);
    if (/ [b-h]$/.test(to)) return planetCanvas({ temp: 250 }, "trip-pic", 34);
    return starCanvas({ "TRAPPIST-1": 2566, "51 Peg": 5760, Sun: 5772 }[to] ?? 5000, "trip-pic", 34);
  };
  const row = (title, trip) => {
    const b = button("", () => apply(trip), "trip-pick");
    const small = document.createElement("small");
    small.textContent = `${label(trip.from)} → ${label(trip.to)} · ${speedLabel(trip.speed)}`;
    const words = document.createElement("span");
    words.append(title, small);
    b.append(picture(trip.to), words);
    return b;
  };
  const fold = (title, open, children) => {
    const d = document.createElement("details");
    d.className = "menu trip-list";
    d.open = open;
    const s = document.createElement("summary");
    s.textContent = title;
    d.append(s, ...children);
    return d;
  };
  function render() {
    const lang = getLang();
    const tx = WORDS[lang] ?? WORDS.en;
    const wasOpen = [...box.querySelectorAll("details")].map((d) => d.open);
    const mine = saved.map((trip, i) => {
      const line = document.createElement("div");
      line.className = "trip-saved";
      const remove = button("×", () => {
        saved.splice(i, 1);
        message = "";
        store();
        render();
      });
      remove.setAttribute("aria-label", tx.remove);
      line.append(row(`${i + 1}.`, trip), remove);
      return line;
    });
    const note = document.createElement("p");
    note.className = "hint";
    note.textContent = message || (saved.length ? "" : tx.none);
    const save = button(tx.save, () => {
      const trip = current();
      if (!trip) return;
      message = "";
      if (!saved.some((t) => t.from === trip.from && t.to === trip.to && t.speed === trip.speed)) {
        if (saved.length >= MAX_SAVED) message = tx.full;
        else saved.push(trip);
        store();
      }
      render();
      box.querySelectorAll("details")[1].open = true;
    });
    // "save" stands beside "Fly" and "Show the route"
    save.id = "plan-save";
    document.getElementById("plan-save")?.remove();
    document.getElementById("plan-actions").append(save);
    box.replaceChildren(
      fold(`${tx.recommended} (${RECOMMENDED.length})`, wasOpen[0] ?? false, RECOMMENDED.map((t) => row(t[lang] ?? t.en, t))),
      fold(`${tx.mine} (${saved.length})`, wasOpen[1] ?? false, [...mine, note])
    );
  }
  return { render };
}
