// Extras for the tour of the habitable worlds: four sentences that are worked out from the numbers of the catalogue (how wide the planet is next
// to the Earth, how big its star looks from there, how long its year is, where it lies against the green zone), and four small drawings that
// play while each sentence is read. Everything here is a calculation, not a photograph or a measurement of the place, and the sentences say so.
// A sentence is left out where the catalogue lacks the number it needs.

import { duration } from "./story.js";

const RSUN_AU = 0.00465047; // one solar radius in astronomical units
const SUN_ANGLE = 2 * Math.atan(RSUN_AU / 1) * (180 / Math.PI); // the Sun seen from the Earth, about 0.53 degrees

const TEXT = {
  en: {
    earth: "Earth",
    sun: "Our Sun, from the Earth",
    from: (host) => `${host}, from there`,
    day: (n, p) => `Day ${n} of ${p}`,
    yearHere: (p) => `1 year = ${p}`,
    yearEarth: "Earth: 365 days",
    hot: "too hot, like Venus",
    zone: "habitable zone",
    cold: "too cold, like Mars",
    zoneNote: "Temperature worked out with a reflectivity of 0.3",
    sizeNote: "Size to scale, colour not known",
    light: (y) => `Light: ${y}`,
    voyager: (y) => `Voyager 1: ${y}`,
    star: "Star",
    sunName: "Sun",
    kelvin: "Surface temperature, catalogue",
    distNote: "Worked out",
    gravNote: "Worked out from mass and radius",
    gravEarth: "Earth",
    gravWeight: (a, b) => `${a} kg here feel like ${b} kg there`,
    tempNote: "Without an air, the air is unknown",
    tempEarth: "Earth, no air",
    freeze: "water freezes",
    boil: "water boils",
    badgeReal: "True scale",
    badgeOurs: "Our drawing again",
    skyNote: "Worked out, no photograph exists",
    sentences: {
      size: (x, calc, same) => `${same ? "Next to the Earth the planet would be about as wide." : `Next to the Earth the planet would be about ${x} times as wide.`}${calc ? " Its radius is worked out from its mass." : ""}`,
      real: "Now the same system to true scale: the planet is a tiny dot and the distances are huge. The green ring marks it, otherwise it could not be seen at all. In our usual drawing the distances are squeezed and stars and planets are drawn bigger, so that you can see them.",
      grav: (g, min, same) => `You would feel ${same ? "about as heavy there as on the Earth" : `about ${g} times as heavy there as on the Earth`}${min ? ", if the mass is not much more than the lowest value measured" : ""}. That is worked out from the mass and the radius.`,
      temp: (c, e) => `Without an air, the surface would be at about ${c} degrees Celsius. The Earth would be at about ${e} without its air. What this planet has for an air, nobody knows.`,
      dist: (host, ly, voy) => `The light of ${host} needs about ${ly} years to reach us. A craft at the speed of Voyager 1, about 17 kilometres a second, would need about ${voy} years. Both are worked out.`,
      type: (host, k) => `${host} is about ${k} kelvin hot at its surface, our Sun about 5,772. Cooler stars shine redder, hotter ones whiter.`,
      sky: (x) => `From there the star would look about ${x} times as wide as our Sun does for us. That is worked out, no photograph from there exists.`,
      year: (p) => `A year there lasts ${p}. On the Earth it lasts 365 days.`,
      zone: (where) =>
        `The green zone is where it could be warm enough for liquid water, if a planet has an air. Further in it would be hot like the Venus, further out cold like Mars. ${where} Whether there is water, nobody knows.`,
      inside: "This planet lies in the zone.",
      inner: "This planet lies a little closer to its star than the zone.",
      outer: "This planet lies a little further from its star than the zone.",
    },
  },
  de: {
    earth: "Erde",
    sun: "Unsere Sonne, von der Erde",
    from: (host) => `${host}, von dort`,
    day: (n, p) => `Tag ${n} von ${p}`,
    yearHere: (p) => `1 Jahr = ${p}`,
    yearEarth: "Erde: 365 Tage",
    hot: "zu heiß, wie die Venus",
    zone: "bewohnbare Zone",
    cold: "zu kalt, wie der Mars",
    zoneNote: "Temperatur gerechnet mit Rückstrahlvermögen 0,3",
    sizeNote: "Größe im Maßstab, Farbe nicht bekannt",
    light: (y) => `Licht: ${y}`,
    voyager: (y) => `Voyager 1: ${y}`,
    star: "Stern",
    sunName: "Sonne",
    kelvin: "Oberflächentemperatur, Katalog",
    distNote: "Gerechnet",
    gravNote: "Gerechnet aus Masse und Radius",
    gravEarth: "Erde",
    gravWeight: (a, b) => `${a} kg hier fühlen sich dort an wie ${b} kg`,
    tempNote: "Ohne Lufthülle, die Lufthülle ist unbekannt",
    tempEarth: "Erde, ohne Luft",
    freeze: "Wasser gefriert",
    boil: "Wasser kocht",
    badgeReal: "Echter Maßstab",
    badgeOurs: "Wieder unsere Darstellung",
    skyNote: "Gerechnet, ein Foto gibt es nicht",
    sentences: {
      size: (x, calc, same) => `${same ? "Neben der Erde wäre der Planet etwa gleich breit." : `Neben der Erde wäre der Planet etwa ${x}-mal so breit.`}${calc ? " Sein Radius ist aus der Masse berechnet." : ""}`,
      real: "Jetzt dasselbe System im echten Maßstab: Der Planet ist nur ein winziger Punkt, und die Abstände sind riesig. Der grüne Ring markiert ihn, sonst wäre er gar nicht zu sehen. In unserer üblichen Darstellung sind die Abstände gestaucht, und Sterne und Planeten sind größer gezeichnet, damit man sie sieht.",
      grav: (g, min, same) => `Man würde sich dort ${same ? "etwa so schwer fühlen wie auf der Erde" : `etwa ${g}-mal so schwer fühlen wie auf der Erde`}${min ? ", wenn die Masse nicht viel größer ist als der gemessene Mindestwert" : ""}. Das ist aus Masse und Radius gerechnet.`,
      temp: (c, e) => `Ohne Lufthülle läge die Temperatur an der Oberfläche bei etwa ${c} Grad Celsius. Die Erde läge ohne ihre Lufthülle bei etwa ${e} Grad. Was dieser Planet für eine Lufthülle hat, weiß niemand.`,
      dist: (host, ly, voy) => `Das Licht von ${host} braucht etwa ${ly} Jahre bis zu uns. Eine Sonde mit dem Tempo von Voyager 1, etwa 17 Kilometer pro Sekunde, bräuchte etwa ${voy} Jahre. Beides ist gerechnet.`,
      type: (host, k) => `${host} ist an der Oberfläche etwa ${k} Kelvin heiß, unsere Sonne etwa 5.772. Kühlere Sterne leuchten roter, heißere weißer.`,
      sky: (x) => `Von dort sähe der Stern etwa ${x}-mal so breit aus wie unsere Sonne bei uns. Das ist gerechnet, ein Foto von dort gibt es nicht.`,
      year: (p) => `Ein Jahr dauert dort ${p}. Auf der Erde sind es 365 Tage.`,
      zone: (where) =>
        `Die grüne Zone ist der Bereich, in dem es mit einer Lufthülle so warm sein könnte, dass flüssiges Wasser möglich wäre. Weiter innen wäre es heiß wie auf der Venus, weiter außen kalt wie auf dem Mars. ${where} Ob dort Wasser ist, weiß niemand.`,
      inside: "Dieser Planet liegt in der Zone.",
      inner: "Dieser Planet liegt etwas näher an seinem Stern als die Zone.",
      outer: "Dieser Planet liegt etwas weiter von seinem Stern entfernt als die Zone.",
    },
  },
  ja: {
    earth: "地球",
    sun: "地球から見た私たちの太陽",
    from: (host) => `そこから見た${host}`,
    day: (n, p) => `${p}中${n}日目`,
    yearHere: (p) => `1年＝${p}`,
    yearEarth: "地球：365日",
    hot: "熱すぎる、金星のように",
    zone: "ハビタブルゾーン",
    cold: "寒すぎる、火星のように",
    zoneNote: "温度は反射率0.3で計算",
    sizeNote: "大きさは縮尺どおり、色は不明",
    light: (y) => `光：${y}`,
    voyager: (y) => `ボイジャー1号：${y}`,
    star: "恒星",
    sunName: "太陽",
    kelvin: "表面温度、カタログ値",
    distNote: "計算値",
    gravNote: "質量と半径から計算",
    gravEarth: "地球",
    gravWeight: (a, b) => `ここで${a} kgのものは、そこでは${b} kgに感じます`,
    tempNote: "大気なし。大気があるかは不明",
    tempEarth: "地球、大気なし",
    freeze: "水が凍る",
    boil: "水が沸騰する",
    badgeReal: "本当の縮尺",
    badgeOurs: "いつもの絵に戻る",
    skyNote: "計算値。写真は存在しません",
    sentences: {
      size: (x, calc, same) => `${same ? "地球と並べると、この惑星はほぼ同じ幅です。" : `地球と並べると、この惑星は約${x}倍の幅です。`}${calc ? "半径は質量から計算しています。" : ""}`,
      real: "今度は同じ惑星系を本当の縮尺で見てみよう。惑星は小さな点で、距離はとても大きいのです。緑の輪で印をつけていますが、そうしなければまったく見えません。いつもの絵では、見えるように距離を縮め、恒星と惑星を大きく描いています。",
      grav: (g, min, same) => `そこでは${same ? "地球とほぼ同じ重さに" : `地球の約${g}倍の重さに`}感じるでしょう${min ? "（質量が測定された最小値よりあまり大きくなければ）" : ""}。質量と半径から計算しています。`,
      temp: (c, e) => `大気がなければ、表面は約${c}度（摂氏）になります。地球は大気がなければ約${e}度です。この惑星にどんな大気があるかは、だれにもわかりません。`,
      dist: (host, ly, voy) => `${host}の光が私たちに届くまで約${ly}年かかります。ボイジャー1号の速さ、秒速約17キロメートルの乗りものなら、約${voy}年かかります。どちらも計算値です。`,
      type: (host, k) => `${host}の表面は約${k}ケルビン、私たちの太陽は約5,772ケルビンです。温度の低い恒星ほど赤く、高い恒星ほど白く輝きます。`,
      sky: (x) => `そこから見ると、恒星は私たちから見た太陽の約${x}倍の幅に見えます。計算値で、そこからの写真は存在しません。`,
      year: (p) => `そこでの1年は${p}です。地球では365日です。`,
      zone: (where) =>
        `緑のゾーンは、惑星に大気があれば、液体の水がありうるほど暖かくなるかもしれない場所です。もっと内側なら金星のように熱く、もっと外側なら火星のように寒いでしょう。${where}水があるかどうかは、だれにもわかりません。`,
      inside: "この惑星はゾーンの中にあります。",
      inner: "この惑星はゾーンより少し恒星に近いところにあります。",
      outer: "この惑星はゾーンより少し恒星から遠いところにあります。",
    },
  },
  bg: {
    earth: "Земя",
    sun: "Нашето Слънце, от Земята",
    from: (host) => `${host}, оттам`,
    day: (n, p) => `Ден ${n} от ${p}`,
    yearHere: (p) => `1 година = ${p}`,
    yearEarth: "Земя: 365 дни",
    hot: "твърде горещо, като Венера",
    zone: "обитаема зона",
    cold: "твърде студено, като Марс",
    zoneNote: "Температурата е изчислена с отражателна способност 0,3",
    sizeNote: "Размер в мащаб, цветът не е известен",
    light: (y) => `Светлина: ${y}`,
    voyager: (y) => `Вояджър 1: ${y}`,
    star: "Звезда",
    sunName: "Слънце",
    kelvin: "Температура на повърхността, каталог",
    distNote: "Изчислено",
    gravNote: "Изчислено от масата и радиуса",
    gravEarth: "Земя",
    gravWeight: (a, b) => `${a} kg тук се усещат като ${b} kg там`,
    tempNote: "Без въздух, въздухът е неизвестен",
    tempEarth: "Земя, без въздух",
    freeze: "водата замръзва",
    boil: "водата кипи",
    badgeReal: "Истински мащаб",
    badgeOurs: "Обратно към нашата рисунка",
    skyNote: "Изчислено, снимка не съществува",
    sentences: {
      size: (x, calc, same) => `${same ? "До Земята планетата би била горе-долу толкова широка." : `До Земята планетата би била около ${x} пъти по-широка.`}${calc ? " Радиусът ѝ е изчислен от масата ѝ." : ""}`,
      real: "Сега същата система в истински мащаб: планетата е мъничка точка, а разстоянията са огромни. Зеленият пръстен я отбелязва, иначе изобщо не би се виждала. В обичайната ни рисунка разстоянията са свити, а звездите и планетите са нарисувани по-големи, за да ги виждаш.",
      grav: (g, min, same) => `Там би се чувствал ${same ? "горе-долу толкова тежък, колкото на Земята" : `около ${g} пъти по-тежък, отколкото на Земята`}${min ? ", ако масата не е много повече от най-ниската измерена стойност" : ""}. Това е изчислено от масата и радиуса.`,
      temp: (c, e) => `Без въздух повърхността би била около ${c} градуса по Целзий. Земята би била около ${e} без въздуха си. Какъв въздух има тази планета, никой не знае.`,
      dist: (host, ly, voy) => `Светлината на ${host} пътува около ${ly} години, за да стигне до нас. Апарат със скоростта на Вояджър 1, около 17 километра в секунда, би имал нужда от около ${voy} години. И двете са изчислени.`,
      type: (host, k) => `${host} е около ${k} келвина на повърхността си, нашето Слънце около 5772. По-хладните звезди светят по-червено, по-горещите по-бяло.`,
      sky: (x) => `Оттам звездата би изглеждала около ${x} пъти по-широка, отколкото нашето Слънце изглежда за нас. Това е изчислено, снимка оттам не съществува.`,
      year: (p) => `Една година там трае ${p}. На Земята трае 365 дни.`,
      zone: (where) =>
        `Зелената зона е там, където би могло да е достатъчно топло за течна вода, ако планетата има въздух. По-навътре би било горещо като на Венера, по-навън студено като на Марс. ${where} Дали има вода, никой не знае.`,
      inside: "Тази планета е в зоната.",
      inner: "Тази планета е малко по-близо до звездата си от зоната.",
      outer: "Тази планета е малко по-далеч от звездата си от зоната.",
    },
  },
};
const LY_KM = 9.4607e12; // one light year in kilometres
const VOYAGER_KMS = 17; // Voyager 1, about 17 kilometres a second (NASA JPL)
const YEAR_S = 31557600;
const SUN_TEFF = 5772; // nominal solar effective temperature (IAU 2015)
const round2 = (v) => {
  const m = 10 ** (Math.floor(Math.log10(v)) - 1);
  return Math.round(v / m) * m;
};
const text = (lang) => TEXT[lang] ?? TEXT.en;
const number = (lang, value, digits = 1) => new Intl.NumberFormat({ de: "de-DE", ja: "ja-JP", bg: "bg-BG" }[lang] ?? "en-US", { maximumFractionDigits: digits }).format(value);

// The sentences and the numbers each drawing needs. zone is { inner, outer } in AU, or null.
export function habExtras(star, planet, lang, zone) {
  const t = text(lang);
  const out = [];
  const r = planet.pl_rade;
  if (r != null && r > 0) out.push({ key: "size", text: t.sentences.size(number(lang, r, r < 1 ? 2 : 1), !!planet.radius_calculated, r > 0.95 && r < 1.05), r });
  const a = planet.pl_orbsmax;
  if (a > 0 && star.st_rad) out.push({ key: "real", text: t.sentences.real, peek: true });
  if (star.st_rad && a > 0) {
    const angle = 2 * Math.atan((star.st_rad * RSUN_AU) / a) * (180 / Math.PI);
    const ratio = angle / SUN_ANGLE;
    out.push({ key: "sky", text: t.sentences.sky(number(lang, ratio, ratio < 10 ? 1 : 0)), angle });
  }
  if (star.dist_ly > 0) {
    const voy = (star.dist_ly * LY_KM) / VOYAGER_KMS / YEAR_S;
    out.push({ key: "dist", text: t.sentences.dist(star.hostname, number(lang, star.dist_ly, star.dist_ly < 10 ? 1 : 0), number(lang, round2(voy), 0)), ly: star.dist_ly, voy });
  }
  if (planet.pl_bmasse > 0 && r > 0) {
    const g = planet.pl_bmasse / (r * r); // surface gravity in Earth gravities: mass over radius squared
    out.push({ key: "grav", text: t.sentences.grav(number(lang, g, g < 10 ? 1 : 0), planet.discoverymethod === "Radial Velocity", g > 0.95 && g < 1.05), g });
  }
  const days = planet.pl_orbper;
  if (days > 0) out.push({ key: "year", text: t.sentences.year(duration(days * 86400, TEXT[lang] ? lang : "en")), days });
  if (star.st_teff > 0) out.push({ key: "type", text: t.sentences.type(star.hostname, number(lang, round2(star.st_teff), 0)), teff: star.st_teff });
  if (planet.pl_eqt > 0) out.push({ key: "temp", text: t.sentences.temp(number(lang, Math.round(planet.pl_eqt - 273.15), 0), number(lang, -18, 0)), c: planet.pl_eqt - 273.15 });
  if (zone && a > 0) {
    const where = a < zone.inner ? t.sentences.inner : a > zone.outer ? t.sentences.outer : t.sentences.inside;
    out.push({ key: "zone", text: t.sentences.zone(where), a, zone });
  }
  return out;
}

const W = 360;
const H = 176;
const ease = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

function disc(g, x, y, radius, color, glow = 0) {
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) color = "#ffdca8";
  if (glow) {
    const halo = g.createRadialGradient(x, y, radius * 0.6, x, y, radius * (1 + glow));
    halo.addColorStop(0, color + "aa");
    halo.addColorStop(1, color + "00");
    g.fillStyle = halo;
    g.beginPath();
    g.arc(x, y, radius * (1 + glow), 0, Math.PI * 2);
    g.fill();
  }
  const body = g.createRadialGradient(x - radius * 0.3, y - radius * 0.3, radius * 0.1, x, y, radius);
  body.addColorStop(0, "#ffffff");
  body.addColorStop(0.35, color);
  body.addColorStop(1, color);
  g.fillStyle = body;
  g.beginPath();
  g.arc(x, y, Math.max(0.5, radius), 0, Math.PI * 2);
  g.fill();
}

function label(g, str, x, y, size = 12, color = "rgba(235,240,250,0.92)", align = "center") {
  g.font = `${size}px system-ui, sans-serif`;
  g.fillStyle = color;
  g.textAlign = align;
  g.fillText(str, x, y);
}

const DRAW = {
  size(g, t, ctx) {
    const grow = ease(t / 1.4);
    const rp = 30 * Math.min(2.6, Math.max(0.25, ctx.extra.r));
    const y = 78;
    const earth = g.createRadialGradient(100, y - 10, 4, 100, y, 30);
    earth.addColorStop(0, "#9fd0ff");
    earth.addColorStop(1, "#2a5fa8");
    g.fillStyle = earth;
    g.beginPath();
    g.arc(100, y, 30 * grow, 0, Math.PI * 2);
    g.fill();
    const body = g.createRadialGradient(250 - rp * 0.3, y - rp * 0.3, 2, 250, y, rp);
    body.addColorStop(0, "#c4cbd2");
    body.addColorStop(1, "#4a525a");
    g.fillStyle = body;
    g.beginPath();
    g.arc(250, y, rp * grow, 0, Math.PI * 2);
    g.fill();
    label(g, ctx.t.earth, 100, 140);
    label(g, ctx.planet.pl_name, 250, 140);
    label(g, `× ${number(ctx.lang, ctx.extra.r, ctx.extra.r < 1 ? 2 : 1)}`, 250, y - rp * grow - 8, 13, "#7cffb2");
    label(g, ctx.t.sizeNote, W / 2, 168, 10.5, "rgba(235,240,250,0.6)");
  },
  sky(g, t, ctx) {
    const horizon = 132;
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#05070d");
    sky.addColorStop(1, "#1a1424");
    g.fillStyle = sky;
    g.fillRect(0, 0, W, horizon);
    g.fillStyle = "#0c0f16";
    g.fillRect(0, horizon, W, H - horizon);
    const k = Math.min(34 / SUN_ANGLE, 112 / ctx.extra.angle); // pixels per degree, the same for both discs
    const rise = ease(t / 2.2);
    const sun = (k * SUN_ANGLE) / 2;
    const star = (k * ctx.extra.angle) / 2;
    const place = (radius) => horizon - radius - 6 + (1 - rise) * (radius * 2 + 20);
    g.save();
    g.beginPath();
    g.rect(0, 0, W, horizon);
    g.clip();
    disc(g, 70, place(sun), sun, "#fff1c8", 0.5);
    disc(g, 245, place(star), star, ctx.star.color || "#ffdca8", 0.35);
    g.restore();
    label(g, ctx.t.sun, 70, 150, 11);
    label(g, ctx.t.from(ctx.star.hostname), 245, 150, 11);
    label(g, ctx.t.skyNote, W / 2, 170, 10.5, "rgba(235,240,250,0.6)");
  },
  dist(g, t, ctx) {
    const y = 80;
    const ex = 36;
    const sx = 324;
    g.strokeStyle = "rgba(255,255,255,0.22)";
    g.setLineDash([3, 4]);
    g.beginPath();
    g.moveTo(ex, y);
    g.lineTo(sx, y);
    g.stroke();
    g.setLineDash([]);
    const earth = g.createRadialGradient(ex - 3, y - 3, 1, ex, y, 10);
    earth.addColorStop(0, "#9fd0ff");
    earth.addColorStop(1, "#2a5fa8");
    g.fillStyle = earth;
    g.beginPath();
    g.arc(ex, y, 10, 0, Math.PI * 2);
    g.fill();
    disc(g, sx, y, 9, ctx.star.color || "#ffdca8", 0.9);
    const p = ease((t % 4.5) / 3.2);
    disc(g, sx - (sx - ex - 14) * p, y, 4, "#ffffff", 2.2);
    label(g, ctx.t.earth, ex, y + 28, 11);
    label(g, ctx.star.hostname, sx - 6, y + 28, 11);
    label(g, ctx.t.light(duration(ctx.extra.ly * YEAR_S, TEXT[ctx.lang] ? ctx.lang : "en")), W / 2, y - 26, 13, "#7cffb2");
    label(g, ctx.t.voyager(duration(ctx.extra.voy * YEAR_S, TEXT[ctx.lang] ? ctx.lang : "en")), W / 2, y + 52, 12, "rgba(235,240,250,0.8)");
    disc(g, sx - 2, y + 48, 2.5, "#9fb4c8");
    label(g, ctx.t.distNote, W / 2, 168, 10.5, "rgba(235,240,250,0.6)");
  },
  grav(g, t, ctx) {
    const base = 128;
    const gm = ctx.extra.g;
    const top = Math.min(gm, 3);
    const grow = ease(t / 1.4);
    const bar = (cx, value, color, name) => {
      const h = 70 * Math.min(value, 3) / 3 * grow + 3;
      g.fillStyle = color;
      g.fillRect(cx - 24, base - h, 48, h);
      label(g, name, cx, base + 16, 11);
      label(g, `${number(ctx.lang, value, value < 10 ? 1 : 0)} g`, cx, base - h - 6, 12, "#7cffb2");
    };
    bar(70, 1, "#2a5fa8", ctx.t.gravEarth);
    bar(160, top, "#6b747c", ctx.planet.pl_name);
    // a person of 70 kilograms on both
    label(g, ctx.t.gravWeight(70, number(ctx.lang, 70 * gm, 0)), 262, 70, 11, "rgba(235,240,250,0.9)", "center");
    label(g, ctx.t.gravNote, W / 2, 168, 10.5, "rgba(235,240,250,0.6)");
  },
  temp(g, t, ctx) {
    const lo = -120;
    const hi = 320;
    const y = (c) => 138 - ((Math.min(hi, Math.max(lo, c)) - lo) / (hi - lo)) * 108;
    const grow = ease(t / 1.4);
    g.strokeStyle = "rgba(255,255,255,0.35)";
    g.setLineDash([3, 4]);
    for (const [c, name] of [[0, ctx.t.freeze], [100, ctx.t.boil]]) {
      g.beginPath();
      g.moveTo(24, y(c));
      g.lineTo(336, y(c));
      g.stroke();
      label(g, name, 336, y(c) - 3, 10, "rgba(235,240,250,0.6)", "right");
    }
    g.setLineDash([]);
    const column = (cx, c, color, name) => {
      const top = 138 - (138 - y(c)) * grow;
      g.fillStyle = color;
      g.fillRect(cx - 18, top, 36, 138 - top);
      label(g, `${number(ctx.lang, c, 0)} °C`, cx, top - 6, 12, "#7cffb2");
      label(g, name, cx, 154, 10.5);
    };
    column(90, -18, "#2a5fa8", ctx.t.tempEarth);
    column(180, ctx.extra.c, "#c0603a", ctx.planet.pl_name);
    label(g, ctx.t.tempNote, W / 2, 171, 10, "rgba(235,240,250,0.6)");
  },
  type(g, t, ctx) {
    const lo = 2300;
    const hi = 10500;
    const x = (k) => 24 + ((Math.min(hi, Math.max(lo, k)) - lo) / (hi - lo)) * 312;
    const bar = g.createLinearGradient(24, 0, 336, 0);
    bar.addColorStop(0, "#ff7a3a");
    bar.addColorStop(0.25, "#ffae66");
    bar.addColorStop(0.45, "#fff1c8");
    bar.addColorStop(0.7, "#dce6ff");
    bar.addColorStop(1, "#b8cdff");
    const draw = ease(t / 1.2);
    g.fillStyle = bar;
    g.fillRect(24, 74, 312 * draw, 18);
    const mark = (k, name, up, color, delay) => {
      const m = ease((t - delay) / 1.2);
      const mx = x(k) * m + 24 * (1 - m);
      g.fillStyle = "#fff";
      g.beginPath();
      if (up) {
        g.moveTo(mx, 70);
        g.lineTo(mx - 6, 58);
        g.lineTo(mx + 6, 58);
      } else {
        g.moveTo(mx, 96);
        g.lineTo(mx - 6, 108);
        g.lineTo(mx + 6, 108);
      }
      g.closePath();
      g.fill();
      label(g, name, Math.min(W - 40, Math.max(40, mx)), up ? 52 : 124, 11.5, color);
    };
    mark(ctx.extra.teff, ctx.star.hostname, true, "#ffffff", 0.8);
    mark(SUN_TEFF, ctx.t.sunName, false, "rgba(235,240,250,0.85)", 1.6);
    label(g, ctx.t.kelvin, W / 2, 168, 10.5, "rgba(235,240,250,0.6)");
  },
  year(g, t, ctx) {
    const cx = 130;
    const cy = 84;
    const loop = 6;
    const phase = (t % loop) / loop;
    g.strokeStyle = "rgba(255,255,255,0.2)";
    g.lineWidth = 1;
    g.beginPath();
    g.arc(cx, cy, 58, 0, Math.PI * 2);
    g.stroke();
    disc(g, cx, cy, 9, ctx.star.color || "#ffdca8", 0.9);
    const angle = -Math.PI / 2 + phase * Math.PI * 2;
    disc(g, cx + Math.cos(angle) * 58, cy + Math.sin(angle) * 58, 6, "#9fb4c8");
    const day = ctx.extra.days * phase;
    label(g, ctx.t.yearHere(duration(ctx.extra.days * 86400, TEXT[ctx.lang] ? ctx.lang : "en")), 255, 70, 14, "#7cffb2");
    label(g, ctx.t.day(number(ctx.lang, day, day < 10 ? 1 : 0), number(ctx.lang, ctx.extra.days, ctx.extra.days < 10 ? 1 : 0)), 255, 94, 12);
    label(g, ctx.t.yearEarth, 255, 124, 11.5, "rgba(235,240,250,0.7)");
    // two bars: the year of the planet against the year of the Earth
    const share = Math.min(1, ctx.extra.days / 365);
    g.fillStyle = "rgba(255,255,255,0.18)";
    g.fillRect(195, 132, 120, 5);
    g.fillStyle = "#7cffb2";
    g.fillRect(195, 132, Math.max(2, 120 * share * ease(t / 1.2)), 5);
    label(g, ctx.planet.pl_name, W / 2, 168, 10.5, "rgba(235,240,250,0.6)");
  },
  zone(g, t, ctx) {
    const { a, zone } = ctx.extra;
    const lo = Math.min(a, zone.inner) / 1.7;
    const hi = Math.max(a, zone.outer) * 1.7;
    const x = (d) => 20 + ((Math.log(d) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))) * 320;
    const draw = ease(t / 1.6);
    const y = 70;
    const parts = [
      [20, x(zone.inner), "#c0503a", ctx.t.hot],
      [x(zone.inner), x(zone.outer), "#3fbf7f", ctx.t.zone],
      [x(zone.outer), 340, "#4a78c8", ctx.t.cold],
    ];
    for (const [from, to, color, name] of parts) {
      g.fillStyle = color;
      g.globalAlpha = 0.85;
      g.fillRect(from, y, (to - from) * draw, 22);
      g.globalAlpha = 1;
      if (draw > 0.95) label(g, name, (from + to) / 2, y + 42, 10.5, "rgba(235,240,250,0.85)");
    }
    const mx = x(a) * ease((t - 1) / 1.4) + 20 * (1 - ease((t - 1) / 1.4));
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.moveTo(mx, y - 4);
    g.lineTo(mx - 7, y - 16);
    g.lineTo(mx + 7, y - 16);
    g.closePath();
    g.fill();
    label(g, ctx.planet.pl_name, Math.min(W - 50, Math.max(50, mx)), y - 22, 12, "#ffffff");
    label(g, ctx.t.zoneNote, W / 2, 168, 10.5, "rgba(235,240,250,0.6)");
  },
};

// The small card above the bar of the tour: one drawing at a time, shown while its sentence is read.
export function createHabCards() {
  const box = document.createElement("div");
  box.id = "hab-card";
  box.hidden = true;
  box.setAttribute("aria-hidden", "true");
  const canvas = document.createElement("canvas");
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * ratio;
  canvas.height = H * ratio;
  box.append(canvas);
  document.body.append(box);
  const g = canvas.getContext("2d");
  let run = null; // { start, key, ctx }
  const pill = document.createElement("div"); // a small tag, for example while the scene shows the true scale
  pill.id = "hab-tag";
  pill.hidden = true;
  pill.setAttribute("aria-hidden", "true");
  document.body.append(pill);
  let frame = 0;
  function tick(now) {
    if (!run) return;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, W, H);
    DRAW[run.key](g, (now - run.start) / 1000, run.ctx);

    frame = requestAnimationFrame(tick);
  }
  return {
    show(extra, lang, star, planet) {
      cancelAnimationFrame(frame);
      run = { start: performance.now(), key: extra.key, ctx: { extra, lang, t: text(lang), star, planet } };
      box.hidden = false;
      frame = requestAnimationFrame(tick);
    },
    // the true-scale look needs no drawing of its own: the scene is the picture, so only this tag shows
    tag(text) {
      pill.textContent = text ?? "";
      pill.hidden = !text;
    },
    hide() {
      pill.hidden = true;
      run = null;
      cancelAnimationFrame(frame);
      box.hidden = true;
    },
  };
}
