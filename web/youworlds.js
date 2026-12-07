// "You on other worlds": what your weight, your jump and your walk would be elsewhere. Everything is worked out in this browser;
// height and weight are kept only here and are never sent.
// Surface gravity in m/s²: NASA planetary fact sheet (https://nssdc.gsfc.nasa.gov/planetary/factsheet/, 13 November 2026, read 7 December 2026);
// for the giant planets at the height where the air pressure is 1 bar.

export const GRAVITY = { Mercury: 3.7, Venus: 8.9, Earth: 9.8, Moon: 1.6, Mars: 3.7, Jupiter: 23.1, Saturn: 9.0, Uranus: 8.7, Neptune: 11.0, Pluto: 0.6 };
const GIANTS = ["Jupiter", "Saturn", "Uranus", "Neptune"];
const KEY = "space-explorer-body";

// the same push gives a jump that is higher by the ratio of the gravities
export const jumpOn = (cmOnEarth, g) => (cmOnEarth * GRAVITY.Earth) / g;
// walking turns into running at about v² = 0.5 · g · leg length (Froude number 0.5); the leg is taken as 0.53 of the height
export const walkLimit = (heightCm, g) => Math.sqrt(0.5 * g * 0.53 * (heightCm / 100)) * 3.6;
// the time to fall from your own height, without air
export const fallTime = (heightCm, g) => Math.sqrt((2 * (heightCm / 100)) / g);

const WORDS = {
  en: { life: "Your life in numbers", beats: (n) => `About ${n} heartbeats (at an assumed 70 a minute)`, sphere: (n) => `Light that left on the day you were born is now ${n} light years away: your sphere of light.`, inside: (n) => `Inside it are ${n} stars with known planets from the list of this page.`, title: "You on other worlds", height: "Height (cm)", weight: "Weight (kg)", jump: "Your jump on Earth (cm)", calc: "Calculate", privacy: "Stays in this browser, nothing is sent.", scale: "scale shows", hop: "jump", walk: "walk up to", fall: "fall from your height", giant: "no solid ground, at cloud level", fly: "Fly there", note: "Estimates: the same push for every jump, no spacesuit, no air. Gravity: NASA planetary fact sheet." },
  de: { life: "Dein Leben in Zahlen", beats: (n) => `Etwa ${n} Herzschläge (bei angenommenen 70 pro Minute)`, sphere: (n) => `Licht vom Tag deiner Geburt ist jetzt ${n} Lichtjahre weit: deine Lichtkugel.`, inside: (n) => `Darin liegen ${n} Sterne mit bekannten Planeten aus der Liste dieser Seite.`, title: "Du auf anderen Welten", height: "Größe (cm)", weight: "Gewicht (kg)", jump: "Dein Sprung auf der Erde (cm)", calc: "Ausrechnen", privacy: "Bleibt in diesem Browser, nichts wird gesendet.", scale: "Waage zeigt", hop: "Sprung", walk: "Gehen bis", fall: "Fall aus deiner Höhe", giant: "kein fester Boden, in Wolkenhöhe", fly: "Hinfliegen", note: "Schätzungen: bei jedem Sprung dieselbe Kraft, ohne Raumanzug, ohne Luft. Schwerkraft: NASA Planetary Fact Sheet." },
  ja: { life: "数字で見るあなたの人生", beats: (n) => `心拍は約${n}回（毎分70回と仮定）`, sphere: (n) => `誕生日に出た光は今${n}光年先：あなたの光の球です。`, inside: (n) => `その中に、このページの一覧で惑星を持つ星が${n}個あります。`, title: "ほかの世界のあなた", height: "身長 (cm)", weight: "体重 (kg)", jump: "地球でのジャンプ (cm)", calc: "計算する", privacy: "このブラウザーだけに残り、送信されません。", scale: "体重計の表示", hop: "ジャンプ", walk: "歩ける速さ", fall: "身長の高さから落ちる時間", giant: "固い地面はなく、雲の高さ", fly: "そこへ飛ぶ", note: "推定値：同じ力で跳び、宇宙服も空気もない場合。重力：NASA惑星ファクトシート。" },
  bg: { life: "Животът ти в числа", beats: (n) => `Около ${n} удара на сърцето (при приети 70 в минута)`, sphere: (n) => `Светлината от деня на раждането ти вече е на ${n} светлинни години: твоята светлинна сфера.`, inside: (n) => `В нея има ${n} звезди с известни планети от списъка на тази страница.`, title: "Ти на други светове", height: "Ръст (см)", weight: "Тегло (кг)", jump: "Твоят скок на Земята (см)", calc: "Изчисли", privacy: "Остава в този браузър, нищо не се изпраща.", scale: "кантарът показва", hop: "скок", walk: "ходене до", fall: "падане от твоя ръст", giant: "без твърда повърхност, на височината на облаците", fly: "Лети дотам", note: "Приблизително: същата сила при всеки скок, без скафандър, без въздух. Гравитация: NASA Planetary Fact Sheet." },
};

const read = () => {
  try {
    return { jump: 40, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { jump: 40 };
  }
};
const within = (value, low, high) => (Number.isFinite(value) && value >= low && value <= high ? value : null);

// nameOf(id): the name of a world; fly(id): to the planet on the map
export function worldsSection({ lang, nameOf, fly, onChange, starsWithin }) {
  const tx = WORDS[lang] ?? WORDS.en;
  const el = (tag, cls, content) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (content != null) e.textContent = content;
    return e;
  };
  const fmt = (x, digits = 0) => x.toLocaleString(lang, { maximumFractionDigits: digits, minimumFractionDigits: digits });
  const you = read();
  const section = el("section", "uni-section you-worlds");
  section.append(el("h3", "", tx.title));
  const form = el("form", "you-form");
  const inputs = [["height", tx.height, 50, 250], ["weight", tx.weight, 10, 300], ["jump", tx.jump, 5, 150]].map(([key, label, low, high]) => {
    const wrap = el("label", "account-field");
    const input = el("input");
    input.type = "number";
    input.min = low;
    input.max = high;
    input.value = you[key] ?? "";
    wrap.append(el("span", "", label), input);
    form.append(wrap);
    return [key, input, low, high];
  });
  const submit = el("button", "uni-primary", tx.calc);
  submit.type = "submit";
  form.append(submit);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const next = Object.fromEntries(inputs.map(([key, input, low, high]) => [key, within(Number(input.value || NaN), low, high)]));
    next.jump ??= 40;
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // storage blocked: nothing is remembered
    }
    onChange?.();
  });
  section.append(form, el("p", "hint", tx.privacy));
  const list = el("div", "you-list");
  for (const [id, g] of Object.entries(GRAVITY)) {
    const parts = [`${tx.hop} ${fmt(jumpOn(you.jump, g))} cm`];
    if (you.weight) parts.unshift(`${tx.scale} ${fmt((you.weight * g) / GRAVITY.Earth, 1)} kg`);
    if (you.height) parts.push(`${tx.walk} ${fmt(walkLimit(you.height, g), 1)} km/h`, `${tx.fall} ${fmt(fallTime(you.height, g), 1)} s`);
    const flies = id !== "Moon";
    const row = el(flies ? "button" : "div", "you-world");
    if (flies) {
      row.type = "button";
      row.title = tx.fly;
      row.addEventListener("click", () => fly(id));
    }
    row.append(el("strong", "", `${nameOf(id)} · ${fmt(g, 1)} m/s²${flies ? " ↗" : ""}`), el("span", "", parts.join(" · ")));
    if (GIANTS.includes(id)) row.append(el("small", "", tx.giant));
    list.append(row);
  }
  section.append(list, el("p", "hint", tx.note));
  // your life in numbers, once the date of birth is known: heartbeats (an assumed average) and the sphere your light has reached
  let born = NaN;
  try {
    born = Date.parse(localStorage.getItem("birth-date"));
  } catch {
    // not readable
  }
  if (born < Date.now()) {
    const minutes = (Date.now() - born) / 60000;
    const years = minutes / 525949;
    const beats = new Intl.NumberFormat(lang, { notation: "compact", maximumFractionDigits: 2 }).format(minutes * 70);
    section.append(el("h3", "", tx.life), el("p", "you-big", tx.beats(beats)), el("p", "", tx.sphere(fmt(years, 1))));
    const near = starsWithin?.(years);
    if (near != null) section.append(el("p", "", tx.inside(fmt(near))));
  }
  return section;
}
