// The learning path "Constellations and zodiac signs", made to play with (the phase "play", see widgetOf in learn.js): five steps with small
// 2D pictures and games (the steps zodSide and zodCards have their own pieces in the 3D view, main.js).
// The data are those of the map: data/constellations.json (the figures, with the Hipparcos stars: right ascension, declination, distance in
// light years) and birthsky.js (the Sun's longitude by the short formula of the Astronomical Almanac, the twelve signs of astrology of 30
// degrees each, and the days on which the Sun enters each constellation by the boundaries of the International Astronomical Union of 1930).
// Very large Hipparcos distances are uncertain (a tiny parallax); the texts say so. The date that can be chosen in step 3 is not stored and
// not sent anywhere. Tests: tests/zodplay.test.mjs.

import { guessGame } from "./guess.js";
import { el, button, still, stage, disc, label, part, chips, truthGame } from "./alphaplay.js";
import { sunLongitude, tropicalSign, sunConstellation } from "./birthsky.js";

export const PATH13 = ["Sgr", "Cap", "Aqr", "Psc", "Ari", "Tau", "Gem", "Cnc", "Leo", "Vir", "Lib", "Sco", "Oph"];
export const WOBBLE_YEARS = 25800;
const RAD = Math.PI / 180;

let sky = null;
export function loadSky() {
  sky ??= fetch("data/constellations.json").then((r) => r.json());
  return sky;
}
// the stars of a figure: [{ id, ra, dec, ly, mag, v: [x, y, z] in light years }]
export function figureStars(data, id) {
  const c = data.constellations.find((x) => x.id === id);
  if (!c) return [];
  const ids = [...new Set(c.lines.flat())];
  return ids
    .map((hip) => {
      const s = data.stars[hip];
      if (!s || !s[2]) return null;
      const [ra, dec, ly, mag] = s;
      const v = [ly * Math.cos(dec * RAD) * Math.cos(ra * RAD), ly * Math.cos(dec * RAD) * Math.sin(ra * RAD), ly * Math.sin(dec * RAD)];
      return { id: hip, ra, dec, ly, mag, v };
    })
    .filter(Boolean);
}
// the days of a year on which the Sun stands in each constellation (IAU boundaries)
export function daysIn(year = 2026) {
  const out = {};
  for (let t = Date.UTC(year, 0, 1); t < Date.UTC(year + 1, 0, 1); t += 86400000) {
    const d = new Date(t);
    const id = sunConstellation(d.getUTCMonth() + 1, d.getUTCDate());
    out[id] = (out[id] ?? 0) + 1;
  }
  return out;
}
// on how many days of the year the sign of astrology and the constellation behind the Sun have the same name
export function sameDays(year = 2026) {
  let n = 0;
  for (let t = Date.UTC(year, 0, 1, 12); t < Date.UTC(year + 1, 0, 1); t += 86400000) {
    const d = new Date(t);
    if (tropicalSign(sunLongitude(d)).id === sunConstellation(d.getUTCMonth() + 1, d.getUTCDate())) n++;
  }
  return n;
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => {
  const l = Math.hypot(...a);
  return a.map((x) => x / l);
};
// the figure seen from a camera that starts at the Earth and swings round the middle of the figure by the angle a (0: as in our sky)
export function viewFigure(stars, a) {
  const mean = stars.reduce((s, x) => s + x.ly, 0) / stars.length;
  const f = norm(stars.reduce((s, x) => s.map((c, i) => c + x.v[i] / x.ly), [0, 0, 0]));
  const r = norm(cross(f, [0, 0, 1]));
  const u = cross(r, f);
  const P = f.map((c) => c * mean);
  const cam = P.map((c, i) => c - mean * Math.cos(a) * f[i] + mean * Math.sin(a) * r[i]);
  const F = norm(P.map((c, i) => c - cam[i]));
  const R = cross(F, u);
  return stars.map((s) => {
    const v = s.v.map((c, i) => c - cam[i]);
    const z = dot(v, F);
    return { id: s.id, x: dot(v, R) / z, y: dot(v, u) / z, z, ly: s.ly, mag: s.mag };
  });
}

const TEXT = {
  en: {
    nf: "en",
    loading: "Loading the stars …",
    truth: { title: "True or false?", yes: "True", no: "False", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    sortTruth: { title: "Astronomy or astrology?", yes: "Astronomy", no: "Astrology", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
    source: "Stars: Hipparcos, as in the map. Very large distances are uncertain.",
    turnTitle: "Turn the constellation",
    turnHint: "At 0° you see the figure as in our sky. Turn it: the stars are at very different distances, and the figure falls apart. The scale adapts.",
    turnAt: (deg) => `Turned by ${deg}°`,
    range: (a, b) => `The stars of the figure are ${a} to ${b} light years away.`,
    pathTitle: "The Sun's path through the year",
    pathHint: "The Earth goes round the Sun. Seen from the Earth, the Sun stands in front of one constellation after another. One second is 15 days.",
    pathNow: (date, name) => `${date}: the Sun stands in front of ${name}.`,
    daysTitle: "How long the Sun stays",
    daysHint: "Days per year in front of each constellation (IAU boundaries, 2026). The constellations differ in size; the signs of astrology are all 30 days long, about.",
    days: (n) => `${n} days`,
    dateTitle: "Sign or constellation?",
    dateHint: "Choose any day. The date stays in this page; it is not stored or sent.",
    sign: (n) => `Sign of astrology: ${n}`,
    constellation: (n) => `The Sun really stands in front of: ${n}`,
    same: "Here both have the same name.",
    differ: "They differ: the Earth's axis has moved since the signs were fixed.",
    sameShare: (n) => `Over the year 2026, both have the same name on only ${n} of 365 days.`,
    topTitle: "The wobbling axis",
    topHint: "The Earth's axis turns slowly like the axis of a spinning top. One wobble takes about 25,800 years (NASA). Here one second is 1,000 years.",
    topYears: (y) => `${y} years`,
    lightTitle: "Light from different times",
    lightHint: "Choose a constellation of the Sun's path. Each dot is a star of its figure, placed at the year in which the light we see today set off.",
    lightCard: (near, nearYear, far, farYear) => [`Nearest star of the figure: ${near} light years: its light left in ${nearYear}.`, `Farthest: ${far} light years: its light left in ${farYear}.`],
    bc: (y) => `${y} BC`,
  },
  de: {
    nf: "de",
    loading: "Die Sterne werden geladen …",
    truth: { title: "Stimmt das?", yes: "Stimmt", no: "Stimmt nicht", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    sortTruth: { title: "Astronomie oder Astrologie?", yes: "Astronomie", no: "Astrologie", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
    source: "Sterne: Hipparcos, wie in der Karte. Sehr große Entfernungen sind unsicher.",
    turnTitle: "Dreh das Sternbild",
    turnHint: "Bei 0° siehst du die Figur wie an unserem Himmel. Dreh sie: Die Sterne sind sehr verschieden weit weg, und die Figur fällt auseinander. Der Maßstab passt sich an.",
    turnAt: (deg) => `Um ${deg}° gedreht`,
    range: (a, b) => `Die Sterne der Figur sind ${a} bis ${b} Lichtjahre entfernt.`,
    pathTitle: "Der Weg der Sonne durchs Jahr",
    pathHint: "Die Erde läuft um die Sonne. Von der Erde aus steht die Sonne vor einem Sternbild nach dem anderen. Eine Sekunde sind 15 Tage.",
    pathNow: (date, name) => `${date}: Die Sonne steht vor dem Sternbild ${name}.`,
    daysTitle: "Wie lange die Sonne bleibt",
    daysHint: "Tage im Jahr vor jedem Sternbild (IAU-Grenzen, 2026). Die Sternbilder sind verschieden groß; die Sternzeichen der Astrologie sind alle etwa 30 Tage lang.",
    days: (n) => `${n} Tage`,
    dateTitle: "Sternzeichen oder Sternbild?",
    dateHint: "Wähle einen beliebigen Tag. Das Datum bleibt in dieser Seite; es wird weder gespeichert noch gesendet.",
    sign: (n) => `Sternzeichen der Astrologie: ${n}`,
    constellation: (n) => `Die Sonne steht wirklich vor: ${n}`,
    same: "Hier heißen beide gleich.",
    differ: "Sie sind verschieden: Die Erdachse hat sich verschoben, seit die Zeichen festgelegt wurden.",
    sameShare: (n) => `Übers Jahr 2026 heißen beide nur an ${n} von 365 Tagen gleich.`,
    topTitle: "Die taumelnde Achse",
    topHint: "Die Erdachse dreht sich langsam wie die Achse eines Kreisels. Ein Taumeln dauert etwa 25.800 Jahre (NASA). Hier ist eine Sekunde 1.000 Jahre.",
    topYears: (y) => `${y} Jahre`,
    lightTitle: "Licht aus verschiedenen Zeiten",
    lightHint: "Wähle ein Sternbild auf dem Weg der Sonne. Jeder Punkt ist ein Stern seiner Figur, eingetragen im Jahr, in dem das Licht losflog, das wir heute sehen.",
    lightCard: (near, nearYear, far, farYear) => [`Nächster Stern der Figur: ${near} Lichtjahre: Sein Licht flog ${nearYear} los.`, `Fernster: ${far} Lichtjahre: Sein Licht flog ${farYear} los.`],
    bc: (y) => `${y} v. Chr.`,
  },
  ja: {
    nf: "ja",
    loading: "恒星を読み込んでいます …",
    truth: { title: "正しい？まちがい？", yes: "正しい", no: "まちがい", right: "正解！", wrong: "不正解。", next: "次へ", done: (n, all) => `${all}問中${n}問正解。`, again: "最初から" },
    sortTruth: { title: "天文学？それとも占星術？", yes: "天文学", no: "占星術", right: "正解！", wrong: "不正解。", next: "次へ", done: (n, all) => `${all}問中${n}問正解。`, again: "最初から" },
    guess: { title: "まず予想して、それから確かめよう", ask: "予想する", next: "次の質問", again: "もう一度予想する", verdict: { tight: "ほぼぴったり！", near: "おしい。", far: "大きく外れ。" }, score: (n, all) => `${all}問中${n}問で近い答えでした。` },
    source: "恒星：ヒッパルコス、地図と同じ値です。とても遠い距離は不確かです。",
    turnTitle: "星座を回してみよう",
    turnHint: "0°では、私たちの空と同じ形が見えます。回してみよう。恒星はそれぞれとても違う距離にあり、形はばらばらになります。縮尺は自動で合わせます。",
    turnAt: (deg) => `${deg}°回転`,
    range: (a, b) => `この星座の恒星は${a}から${b}光年先にあります。`,
    pathTitle: "1年の太陽の通り道",
    pathHint: "地球は太陽のまわりを回ります。地球から見ると、太陽は星座の前を次々に通っていきます。1秒が15日です。",
    pathNow: (date, name) => `${date}：太陽は${name}の前にあります。`,
    daysTitle: "太陽がとどまる日数",
    daysHint: "1年のうち太陽がそれぞれの星座の前にいる日数（IAUの境界、2026年）。星座の大きさはまちまちです。占星術の星座宮はどれもほぼ30日です。",
    days: (n) => `${n}日`,
    dateTitle: "星占いの星座？本当の星座？",
    dateHint: "好きな日を選ぼう。日付はこのページの中だけにあり、保存も送信もされません。",
    sign: (n) => `占星術の星座宮：${n}`,
    constellation: (n) => `太陽が本当にある星座：${n}`,
    same: "ここでは両方が同じ名前です。",
    differ: "違っています。星座宮が決められてから、地球の自転軸が動いたからです。",
    sameShare: (n) => `2026年の1年間で、両方が同じ名前なのは365日中${n}日だけです。`,
    topTitle: "ゆれる自転軸",
    topHint: "地球の自転軸は、こまの軸のようにゆっくり回ります。1回のゆれには約25,800年かかります（NASA）。ここでは1秒が1,000年です。",
    topYears: (y) => `${y}年`,
    lightTitle: "違う時代からの光",
    lightHint: "太陽の通り道の星座を選ぼう。点の1つ1つはその星座の恒星で、今日見える光が出発した年に置かれています。",
    lightCard: (near, nearYear, far, farYear) => [`星座で最も近い恒星：${near}光年。その光は${nearYear}年に出発しました。`, `最も遠い恒星：${far}光年。その光は${farYear}年に出発しました。`],
    bc: (y) => `紀元前${y}`,
  },
  bg: {
    nf: "bg",
    loading: "Звездите се зареждат …",
    truth: { title: "Вярно или невярно?", yes: "Вярно", no: "Невярно", right: "Правилно!", wrong: "Не е правилно.", next: "Напред", done: (n, all) => `${n} от ${all} правилни.`, again: "Отначало" },
    sortTruth: { title: "Астрономия или астрология?", yes: "Астрономия", no: "Астрология", right: "Правилно!", wrong: "Не е правилно.", next: "Напред", done: (n, all) => `${n} от ${all} правилни.`, again: "Отначало" },
    guess: { title: "Първо познай, после разбери", ask: "Познай", next: "Следващ въпрос", again: "Познай отново", verdict: { tight: "Почти точно!", near: "Близо.", far: "Далеч." }, score: (n, all) => `Беше близо при ${n} от ${all}.` },
    source: "Звезди: Хипаркос, както в картата. Много големите разстояния са несигурни.",
    turnTitle: "Завърти съзвездието",
    turnHint: "При 0° виждаш фигурата както на нашето небе. Завърти я: звездите са на много различни разстояния и фигурата се разпада. Мащабът се нагажда.",
    turnAt: (deg) => `Завъртяно с ${deg}°`,
    range: (a, b) => `Звездите на фигурата са на ${a} до ${b} светлинни години.`,
    pathTitle: "Пътят на Слънцето през годината",
    pathHint: "Земята обикаля около Слънцето. Видяно от Земята, Слънцето застава пред едно съзвездие след друго. Една секунда е 15 дни.",
    pathNow: (date, name) => `${date}: Слънцето е пред ${name}.`,
    daysTitle: "Колко дълго остава Слънцето",
    daysHint: "Дни в годината пред всяко съзвездие (граници на МАС, 2026 г.). Съзвездията са различни по размер; знаците на астрологията са всички горе-долу по 30 дни.",
    days: (n) => `${n} дни`,
    dateTitle: "Зодия или съзвездие?",
    dateHint: "Избери който и да е ден. Датата остава в тази страница; не се запазва и не се изпраща.",
    sign: (n) => `Зодия в астрологията: ${n}`,
    constellation: (n) => `Слънцето наистина е пред: ${n}`,
    same: "Тук и двете имат едно и също име.",
    differ: "Различават се: оста на Земята се е преместила, откакто са определени знаците.",
    sameShare: (n) => `През 2026 г. двете имат едно и също име само в ${n} от 365 дни.`,
    topTitle: "Клатещата се ос",
    topHint: "Оста на Земята се върти бавно като оста на пумпал. Едно клатене трае около 25 800 години (НАСА). Тук една секунда е 1000 години.",
    topYears: (y) => `${y} години`,
    lightTitle: "Светлина от различни времена",
    lightHint: "Избери съзвездие от пътя на Слънцето. Всяка точка е звезда от фигурата му, поставена в годината, в която е тръгнала светлината, която виждаме днес.",
    lightCard: (near, nearYear, far, farYear) => [`Най-близка звезда на фигурата: ${near} светлинни години: светлината ѝ е тръгнала през ${nearYear}.`, `Най-далечна: ${far} светлинни години: светлината ѝ е тръгнала през ${farYear}.`],
    bc: (y) => `${y} г. пр.н.е.`,
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en;
const isDe = (lang) => lang === "de";
const num = (tx, v, d = 0) => v.toLocaleString(tx.nf, { maximumFractionDigits: d });
const W = 320;
const guesses = (tx, items) => guessGame({ text: tx.guess, items });
const BG_NAMES = { Ari: "Овен", Tau: "Телец", Gem: "Близнаци", Cnc: "Рак", Leo: "Лъв", Vir: "Дева", Lib: "Везни", Sco: "Скорпион", Oph: "Змиеносец", Sgr: "Стрелец", Cap: "Козирог", Aqr: "Водолей", Psc: "Риби", Ori: "Орион" };
const nameOf = (data, id, lang) => {
  const c = data.constellations.find((x) => x.id === id);
  return (lang === "bg" ? BG_NAMES[id] : c?.[lang]) ?? c?.en ?? id;
};
function slider(min, max, value, text) {
  const s = el("input");
  s.type = "range";
  s.min = String(min);
  s.max = String(max);
  s.value = String(value);
  s.className = "sun-slider";
  s.setAttribute("aria-label", text);
  return s;
}
// a part that fills itself once the stars are there
function skyPart(tx, title, hint, fill) {
  const p = part(title, hint);
  const wait = el("p", "hint", tx.loading);
  p.append(wait);
  loadSky()
    .then((data) => {
      wait.remove();
      fill(p, data);
    })
    .catch(() => (wait.textContent = "—"));
  return p;
}
const yearText = (tx, y) => (y > 0 ? String(y) : tx.bc(1 - y));

// ---- 1. what is a constellation?
function turnPart(tx, lang) {
  return skyPart(tx, tx.turnTitle, tx.turnHint, (p, data) => {
    const ids = ["Tau", "Leo", "Ori", "Sco"];
    let stars = [];
    let lines = [];
    const s = slider(0, 90, 0, tx.turnTitle);
    const at = el("p", "sun-count");
    const card = el("p", "");
    const H = 220;
    const canvas = stage(W, H, tx.turnTitle, (ctx) => {
      if (!stars.length) return;
      const a = Number(s.value) * RAD;
      const pts = viewFigure(stars, a);
      const byId = Object.fromEntries(pts.map((q) => [q.id, q]));
      const xs = pts.map((q) => q.x);
      const ys = pts.map((q) => q.y);
      const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) || 1;
      const k = Math.min((W - 40) / span, (H - 40) / span);
      const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
      const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
      const X = (q) => W / 2 + (q.x - cx) * k; // r points west: west to the right, east to the left, as in the sky
      const Y = (q) => H / 2 - (q.y - cy) * k;
      ctx.strokeStyle = "rgba(138, 162, 200, 0.55)";
      for (const line of lines)
        for (let i = 1; i < line.length; i++) {
          const q0 = byId[line[i - 1]];
          const q1 = byId[line[i]];
          if (!q0 || !q1) continue;
          ctx.beginPath();
          ctx.moveTo(X(q0), Y(q0));
          ctx.lineTo(X(q1), Y(q1));
          ctx.stroke();
        }
      for (const q of pts) disc(ctx, X(q), Y(q), Math.max(1.5, 4.2 - q.mag * 0.6), "#e8eef8");
    });
    const pick = (id) => {
      stars = figureStars(data, id);
      lines = data.constellations.find((c) => c.id === id).lines;
      const ly = stars.map((x) => x.ly);
      card.textContent = tx.range(num(tx, Math.min(...ly)), num(tx, Math.max(...ly)));
    };
    const update = () => (at.textContent = tx.turnAt(s.value));
    s.addEventListener("input", update);
    update();
    const { row, set } = chips(ids, Object.fromEntries(ids.map((id) => [id, nameOf(data, id, lang)])), { Tau: "#ffb35c", Leo: "#ffd25a", Ori: "#9fd0ff", Sco: "#ff7a4a" }, pick);
    set("Tau");
    p.append(row, canvas, s, at, card, el("p", "hint", tx.source));
  });
}
export function zodWhatWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    turnPart(tx, lang),
    guesses(tx, [
      { id: "count88", question: L4({ de: "Wie viele Sternbilder sind heute offiziell anerkannt?", en: "How many constellations are officially recognised today?", ja: "今、公式に認められている星座はいくつ？", bg: "Колко съзвездия са официално признати днес?" }), min: 1, max: 300, real: 88, tight: 0.03, near: 0.15, show: (v) => String(v), realText: L4({ de: "88 (NASA).", en: "88 (NASA).", ja: "88（NASA）。", bg: "88 (НАСА)." }) },
      { id: "tauFar", question: L4({ de: "Wie viele Lichtjahre ist der fernste Stern der Stier-Figur entfernt?", en: "How many light years away is the farthest star of the figure of Taurus?", ja: "おうし座の形の中で最も遠い恒星は何光年先？", bg: "На колко светлинни години е най-далечната звезда от фигурата на Телец?" }), min: 10, max: 5000, log: true, real: 484, tight: 0.1, near: 0.4, show: (v) => (L4({ de: `${num(tx, v)} Lichtjahre`, en: `${num(tx, v)} light years`, ja: `${num(tx, v)}光年`, bg: `${num(tx, v)} светлинни години` })), realText: L4({ de: "Etwa 484 Lichtjahre; der nächste nur 46 (Hipparcos).", en: "About 484 light years; the nearest only 46 (Hipparcos).", ja: "約484光年。最も近い恒星はわずか46光年です（ヒッパルコス）。", bg: "Около 484 светлинни години; най-близката само 46 (Хипаркос)." }) },
    ])
  );
  return root;
}

// ---- 2. the Sun's path
function pathPart(tx, lang) {
  return skyPart(tx, tx.pathTitle, tx.pathHint, (p, data) => {
    const now = el("p", "sun-count");
    // the boundaries on the ring: the Sun's longitude on the first day of each constellation (2026)
    const starts = [];
    let last = null;
    for (let t = Date.UTC(2026, 0, 1, 12); t < Date.UTC(2027, 0, 1); t += 86400000) {
      const d = new Date(t);
      const id = sunConstellation(d.getUTCMonth() + 1, d.getUTCDate());
      if (id !== last) starts.push([id, sunLongitude(d)]);
      last = id;
    }
    if (starts.length > 1 && starts[0][0] === starts[starts.length - 1][0]) starts.shift(); // the year begins inside Sagittarius: one piece, not two
    const H = 260;
    let shown = "";
    const fmt = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", timeZone: "UTC" });
    const canvas = stage(W, H, tx.pathTitle, (ctx, t) => {
      const day = still() ? 340 : (t * 15) % 365;
      const date = new Date(Date.UTC(2026, 0, 1, 12) + Math.floor(day) * 86400000);
      const lambda = sunLongitude(date);
      const cx = W / 2;
      const cy = H / 2;
      const ring = 112;
      // angles: longitude counted anticlockwise from the right
      const ang = (l) => -l * RAD;
      starts.forEach(([id, l], i) => {
        const next = starts[(i + 1) % starts.length][1];
        const mid = l + ((((next - l) % 360) + 360) % 360) / 2;
        const a = ang(l);
        ctx.strokeStyle = "rgba(138, 162, 200, 0.35)";
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (ring - 14), cy + Math.sin(a) * (ring - 14));
        ctx.lineTo(cx + Math.cos(a) * (ring + 8), cy + Math.sin(a) * (ring + 8));
        ctx.stroke();
        const here = id === sunConstellation(date.getUTCMonth() + 1, date.getUTCDate());
        label(ctx, id, cx + Math.cos(ang(mid)) * (ring - 2), cy + Math.sin(ang(mid)) * (ring - 2) + 3, "center", here ? "#ffd25a" : id === "Oph" ? "#5be3a0" : "#8aa2c8");
      });
      ctx.strokeStyle = "rgba(150, 190, 255, 0.25)";
      ctx.beginPath();
      ctx.arc(cx, cy, 48, 0, Math.PI * 2);
      ctx.stroke();
      // the Earth is opposite the Sun's direction
      const ea = ang(lambda + 180);
      const ex = cx + Math.cos(ea) * 48;
      const ey = cy + Math.sin(ea) * 48;
      ctx.strokeStyle = "rgba(255, 210, 90, 0.5)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(cx + Math.cos(ang(lambda)) * (ring - 16), cy + Math.sin(ang(lambda)) * (ring - 16));
      ctx.stroke();
      ctx.setLineDash([]);
      disc(ctx, cx, cy, 10, "#ffd25a", 6);
      disc(ctx, ex, ey, 5, "#5b9bff");
      const id = sunConstellation(date.getUTCMonth() + 1, date.getUTCDate());
      const text = tx.pathNow(fmt.format(date), nameOf(data, id, lang));
      if (text !== shown) now.textContent = shown = text;
    });
    p.append(canvas, now);
  });
}
function daysPart(tx, lang) {
  return skyPart(tx, tx.daysTitle, tx.daysHint, (p, data) => {
    const days = daysIn(2026);
    const max = Math.max(...Object.values(days));
    const list = el("div", "exo-bars");
    for (const id of ["Cap", "Aqr", "Psc", "Ari", "Tau", "Gem", "Cnc", "Leo", "Vir", "Lib", "Sco", "Oph", "Sgr"]) {
      const row = el("div", "exo-bar");
      const bar = el("span", "exo-bar-fill");
      bar.style.width = `${(days[id] / max) * 100}%`;
      bar.style.background = id === "Oph" ? "#5be3a0" : "#9fd0ff";
      row.append(el("span", "exo-bar-name", nameOf(data, id, lang)), bar, el("span", "exo-bar-n", tx.days(days[id])));
      list.append(row);
    }
    p.append(list);
  });
}
export function zodPathWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    pathPart(tx, lang),
    daysPart(tx, lang),
    guesses(tx, [
      { id: "path13", question: L4({ de: "Vor wie vielen Sternbildern zieht die Sonne im Jahr entlang?", en: "In front of how many constellations does the Sun pass in a year?", ja: "太陽は1年にいくつの星座の前を通る？", bg: "Пред колко съзвездия минава Слънцето за една година?" }), min: 1, max: 30, real: 13, tight: 0.01, near: 0.1, show: (v) => String(v), realText: L4({ de: "13: die zwölf des Tierkreises und der Schlangenträger.", en: "13: the twelve of the zodiac and Ophiuchus.", ja: "13個：黄道十二星座とへびつかい座です。", bg: "13: дванадесетте на зодиака и Змиеносец." }) },
      { id: "scoDays", question: L4({ de: "Wie viele Tage steht die Sonne vor dem Skorpion?", en: "For how many days does the Sun stand in front of Scorpius?", ja: "太陽がさそり座の前にいるのは何日？", bg: "Колко дни Слънцето е пред Скорпион?" }), min: 1, max: 60, real: 7, tight: 0.01, near: 0.3, show: (v) => (L4({ de: `${v} Tage`, en: `${v} days`, ja: `${v}日`, bg: `${v} дни` })), realText: L4({ de: "Nur etwa 7 Tage, vom 23. bis 29. November. Der Schlangenträger hat 18.", en: "Only about 7 days, from 23 to 29 November. Ophiuchus has 18.", ja: "わずか約7日、11月23日から29日までです。へびつかい座は18日です。", bg: "Само около 7 дни, от 23 до 29 ноември. Змиеносец има 18." }) },
    ])
  );
  return root;
}

// ---- 3. sign and constellation
function datePart(tx, lang) {
  return skyPart(tx, tx.dateTitle, tx.dateHint, (p, data) => {
    const input = el("input");
    input.type = "date";
    input.className = "zod-date";
    const today = new Date();
    input.value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    input.setAttribute("aria-label", tx.dateTitle);
    const card = el("div", "sun-card");
    const update = () => {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.value);
      if (!m) return;
      const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
      const sign = tropicalSign(sunLongitude(d)).id;
      const real = sunConstellation(+m[2], +m[3]);
      card.replaceChildren(el("p", "", tx.sign(nameOf(data, sign, lang))), el("strong", "", tx.constellation(nameOf(data, real, lang))), el("p", "", sign === real ? tx.same : tx.differ));
    };
    input.addEventListener("input", update);
    update();
    p.append(input, card, el("p", "hint", tx.sameShare(sameDays(2026))));
  });
}
function topPart(tx) {
  const p = part(tx.topTitle, tx.topHint);
  const years = el("p", "sun-count");
  let shown = -1;
  const H = 180;
  const canvas = stage(W, H, tx.topTitle, (ctx, t) => {
    const y = still() ? 0 : (t * 1000) % WOBBLE_YEARS;
    const a = (y / WOBBLE_YEARS) * Math.PI * 2;
    const cx = W / 2;
    const cy = 110;
    // the cone the axis traces: tilted by 23.4 degrees
    const tilt = 23.4 * RAD;
    const len = 80;
    ctx.strokeStyle = "rgba(150, 190, 255, 0.35)";
    ctx.beginPath();
    ctx.ellipse(cx, cy - len * Math.cos(tilt), len * Math.sin(tilt), len * Math.sin(tilt) * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    disc(ctx, cx, cy, 30, "#3f7fd6");
    const tx0 = cx + Math.cos(a) * len * Math.sin(tilt);
    const ty0 = cy - len * Math.cos(tilt) + Math.sin(a) * len * Math.sin(tilt) * 0.3;
    ctx.strokeStyle = "#e8eef8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - (tx0 - cx) * 0.6, cy + (cy - ty0) * 0.6);
    ctx.lineTo(tx0, ty0);
    ctx.stroke();
    ctx.lineWidth = 1;
    const k = Math.floor(y / 1000) * 1000;
    if (k !== shown) {
      shown = k;
      years.textContent = tx.topYears(num(tx, k));
    }
  });
  p.append(canvas, years);
  return p;
}
export function zodShiftWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    datePart(tx, lang),
    topPart(tx),
    guesses(tx, [
      { id: "wobble", question: L4({ de: "Wie viele Jahre dauert ein Taumeln der Erdachse?", en: "How many years does one wobble of the Earth's axis take?", ja: "地球の自転軸の1回のゆれは何年かかる？", bg: "Колко години трае едно клатене на оста на Земята?" }), min: 10, max: 1000000, log: true, step: 100, real: 25800, tight: 0.1, near: 0.4, show: (v) => (L4({ de: `${num(tx, v)} Jahre`, en: `${num(tx, v)} years`, ja: `${num(tx, v)}年`, bg: `${num(tx, v)} години` })), realText: L4({ de: "Etwa 25.800 Jahre (NASA).", en: "About 25,800 years (NASA).", ja: "約25,800年（NASA）。", bg: "Около 25 800 години (НАСА)." }) },
      { id: "signDeg", question: L4({ de: "Wie viel Grad des Sonnenwegs umfasst jedes Sternzeichen?", en: "How many degrees of the Sun's path does each sign cover?", ja: "それぞれの星座宮は太陽の通り道の何度をしめる？", bg: "Колко градуса от пътя на Слънцето обхваща всеки знак?" }), min: 1, max: 90, real: 30, tight: 0.01, near: 0.15, show: (v) => `${v}°`, realText: L4({ de: "Genau 30 Grad: 360 geteilt durch 12.", en: "Exactly 30 degrees: 360 divided by 12.", ja: "ちょうど30度：360を12で割った値です。", bg: "Точно 30 градуса: 360, разделено на 12." }) },
    ])
  );
  return root;
}

// ---- 4. astronomy and astrology
const SORT = {
  en: [
    ["On 1 December the Sun stands in front of Ophiuchus.", true, "Astronomy: it can be checked with the IAU boundaries."],
    ["People born under Leo are brave.", false, "Astrology: a claim that, after NASA, rests on no scientific evidence."],
    ["The Earth's axis wobbles once in about 25,800 years.", true, "Astronomy: measured and checkable."],
    ["The planets decide how your day goes.", false, "Astrology: nothing shows that the planets act on your day."],
    ["The stars of Taurus are 46 to 484 light years away.", true, "Astronomy: measured by the satellite Hipparcos."],
    ["A horoscope can foretell the future.", false, "Astrology: no evidence for it (NASA)."],
  ],
  de: [
    ["Am 1. Dezember steht die Sonne vor dem Schlangenträger.", true, "Astronomie: Das lässt sich mit den IAU-Grenzen prüfen."],
    ["Menschen im Zeichen Löwe sind mutig.", false, "Astrologie: eine Behauptung, die laut NASA auf keinen wissenschaftlichen Belegen beruht."],
    ["Die Erdachse taumelt in etwa 25.800 Jahren einmal.", true, "Astronomie: gemessen und prüfbar."],
    ["Die Planeten bestimmen, wie dein Tag wird.", false, "Astrologie: Nichts zeigt, dass die Planeten auf deinen Tag wirken."],
    ["Die Sterne des Stiers sind 46 bis 484 Lichtjahre entfernt.", true, "Astronomie: gemessen vom Satelliten Hipparcos."],
    ["Ein Horoskop kann die Zukunft vorhersagen.", false, "Astrologie: Dafür gibt es keine Belege (NASA)."],
  ],
  ja: [
    ["12月1日、太陽はへびつかい座の前にある。", true, "天文学：IAUの境界で確かめられます。"],
    ["しし座生まれの人は勇敢だ。", false, "占星術：NASAによれば、科学的な証拠にもとづかない主張です。"],
    ["地球の自転軸は約25,800年で1回ゆれる。", true, "天文学：測定されていて、確かめられます。"],
    ["惑星があなたの1日を決める。", false, "占星術：惑星があなたの1日に影響するという証拠は何もありません。"],
    ["おうし座の恒星は46から484光年先にある。", true, "天文学：ヒッパルコス衛星で測定されました。"],
    ["星占いは未来を予言できる。", false, "占星術：その証拠はありません（NASA）。"],
  ],
  bg: [
    ["На 1 декември Слънцето е пред Змиеносец.", true, "Астрономия: може да се провери с границите на МАС."],
    ["Хората, родени под знака Лъв, са смели.", false, "Астрология: твърдение, което според НАСА не почива на научни доказателства."],
    ["Оста на Земята се клати веднъж за около 25 800 години.", true, "Астрономия: измерено и проверимо."],
    ["Планетите решават как ще мине денят ти.", false, "Астрология: нищо не показва, че планетите влияят на деня ти."],
    ["Звездите на Телец са на 46 до 484 светлинни години.", true, "Астрономия: измерено от спътника Хипаркос."],
    ["Хороскопът може да предскаже бъдещето.", false, "Астрология: няма доказателства за това (НАСА)."],
  ],
};
export function zodScienceWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    truthGame((SORT[lang] ?? SORT.en), tx.sortTruth),
    guesses(tx, [
      { id: "iau1930", question: L4({ de: "Seit welchem Jahr gelten die heutigen Grenzen der Sternbilder (IAU)?", en: "Since which year have today's boundaries of the constellations (IAU) been in use?", ja: "今の星座の境界（IAU）が使われているのは何年から？", bg: "От коя година се използват днешните граници на съзвездията (МАС)?" }), min: 1500, max: 2026, real: 1930, tight: 0.003, near: 0.015, show: (v) => String(v), realText: L4({ de: "Seit 1930.", en: "Since 1930.", ja: "1930年から。", bg: "От 1930 г." }) },
    ])
  );
  return root;
}

// ---- 5. the light of a constellation
function lightPart(tx, lang) {
  return skyPart(tx, tx.lightTitle, tx.lightHint, (p, data) => {
    const year = new Date().getFullYear();
    let stars = [];
    const card = el("div", "sun-card");
    const H = 120;
    const canvas = stage(W, H, tx.lightTitle, (ctx) => {
      if (!stars.length) return;
      const far = Math.max(...stars.map((s) => s.ly));
      const span = Math.max(100, Math.ceil(far / 100) * 100);
      const xOf = (ly) => W - 20 - (ly / span) * (W - 40);
      ctx.strokeStyle = "rgba(138, 162, 200, 0.45)";
      ctx.beginPath();
      ctx.moveTo(20, 60);
      ctx.lineTo(W - 20, 60);
      ctx.stroke();
      for (const s of stars) disc(ctx, xOf(s.ly), 60, Math.max(1.8, 4.2 - s.mag * 0.6), "#ffe6a0");
      label(ctx, String(year), W - 20, 92, "right", "#8aa2c8");
      label(ctx, yearText(tx, Math.round(year - span)), 20, 92, "left", "#8aa2c8");
    });
    const pick = (id) => {
      stars = figureStars(data, id);
      const sorted = [...stars].sort((a, b) => a.ly - b.ly);
      const near = sorted[0].ly;
      const far = sorted[sorted.length - 1].ly;
      card.replaceChildren(...tx.lightCard(num(tx, near), yearText(tx, Math.round(year - near)), num(tx, far), yearText(tx, Math.round(year - far))).map((l) => el("p", "", l)), el("p", "hint", tx.source));
    };
    const names = Object.fromEntries(PATH13.map((id) => [id, nameOf(data, id, lang)]));
    const colours = Object.fromEntries(PATH13.map((id) => [id, id === "Oph" ? "#5be3a0" : "#9fd0ff"]));
    const { row, set } = chips(PATH13, names, colours, pick);
    row.classList.add("seven");
    set("Tau");
    p.append(row, canvas, card);
  });
}
export function zodLightWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    lightPart(tx, lang),
    guesses(tx, [
      { id: "tauNear", question: L4({ de: "Vor wie vielen Jahren flog das Licht des nächsten Sterns im Stier los, das wir heute sehen?", en: "How many years ago did the light of the nearest star of Taurus that we see today set off?", ja: "今日見えている、おうし座で最も近い恒星の光は何年前に出発した？", bg: "Преди колко години е тръгнала светлината на най-близката звезда от Телец, която виждаме днес?" }), min: 1, max: 1000, log: true, real: 46, tight: 0.08, near: 0.35, show: (v) => (L4({ de: `${num(tx, v)} Jahre`, en: `${num(tx, v)} years`, ja: `${num(tx, v)}年`, bg: `${num(tx, v)} години` })), realText: L4({ de: "Vor etwa 46 Jahren: Er ist 46 Lichtjahre entfernt.", en: "About 46 years ago: it is 46 light years away.", ja: "約46年前：46光年先にあるからです。", bg: "Преди около 46 години: тя е на 46 светлинни години." }) },
    ])
  );
  return root;
}
