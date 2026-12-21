// The steps two to five of the learning path Alpha Centauri, made to play with (the phase "play", see widgetOf in learn.js): the pair A and B,
// Proxima Centauri, the planet Proxima b and the journey there. Small 2D animations, a true-or-false game and guesses with a slider (guess.js).
// Sources, read in December 2026:
// ESO eso0307 (2003): A and B go round each other in almost exactly 80 years, about 3,600 million km apart ("somewhat more than the distance
//   of Uranus from the Sun"); masses 1.100 and 0.907 of the Sun, radii 1.227 and 0.865 of the Sun, temperatures 5,790 K and 5,260 K
//   (about 5,500 and 5,000 °C), brightness 1.519 and 0.500 times the Sun.
// ESO eso1629 (2016): Proxima Centauri is a red dwarf, too faint to be seen with the unaided eye; Proxima b goes round it in 11.2 days at about
//   7 million km (5 % of the distance from the Earth to the Sun) and is at least about 1.3 times as heavy as the Earth; it was found because
//   the star moves to and fro at about 5 km/h, a walking pace (the Doppler shifts of its light, HARPS at La Silla); the planet gets flares of
//   ultraviolet light and X-rays far stronger than the Earth gets from the Sun.
// NASA: the Sun's radius 695,700 km and its surface about 5,500 °C (as in sunworld.js); Mercury 57.9 and the Earth 149.6 million km from the Sun,
//   Uranus 2,867 (Planetary Fact Sheet); Voyager 1 at 17.0 km/s (2024); Parker Solar Probe about 700,000 km/h at its closest to the Sun.
// The distance to Proxima, 4.25 light years, is the one of SIMBAD that the map uses (neighborplay.js). Orbits are drawn as circles; the
// real ones are stretched, that of A and B a good deal. Nothing is stored or sent anywhere. The pure parts are tested in tests/alphaplay.test.mjs.

import { guessGame } from "./guess.js";
import { C_KM_S, YEAR_S, PROXIMA_KM, PROXIMA_LY } from "./neighborplay.js";

export const PAIR = { years: 80, sepKm: 3600e6, massA: 1.1, massB: 0.907 };
// how far each star is from the common centre of gravity: the heavier one goes round the smaller circle
export const centreShare = (mass, other) => other / (mass + other);
export const STARS = {
  sun: { radius: 1, mass: 1, temp: 5500, light: 1, type: "G2" },
  a: { radius: 1.227, mass: 1.1, temp: 5500, light: 1.519, type: "G2" },
  b: { radius: 0.865, mass: 0.907, temp: 5000, light: 0.5, type: "K1" },
};
export const SUN_KM = 695700;
export const PROXIMA_B = { days: 11.2, km: 7e6, earths: 1.3, wobbleKmh: 5 };
// the speed with which the star comes towards us (plus) or goes away (minus), in km/h, for the planet at the angle a (a circle, seen edge-on)
export const wobble = (a) => -PROXIMA_B.wobbleKmh * Math.cos(a);
export const SHIPS = [
  { id: "car", kms: 100 / 3600 },
  { id: "voyager", kms: 17.0 },
  { id: "parker", kms: 700000 / 3600 },
  { id: "light", kms: C_KM_S },
];
export const yearsToProxima = (kms) => PROXIMA_KM / kms / YEAR_S;
// share of the speed of light (0 to 1) -> years, as measured on the Earth, without speeding up and slowing down
export const yearsAtShare = (share) => PROXIMA_LY / share;

const TEXT = {
  en: {
    years: (y) => `${y} years`,
    pair: {
      danceTitle: "The dance of A and B",
      danceHint: "A and B go round a common centre of gravity (+). Here one second is five years. The dashed circle is the orbit of Uranus round the Sun, at the same scale. The stars are drawn far too large, and the orbit as a circle: the real one is stretched.",
      clock: (y) => `${y} of 80 years`,
      sizeTitle: "A, B and the Sun",
      sizeHint: "The three stars to scale with each other. Tap one.",
      names: { sun: "The Sun", a: "Alpha Centauri A", b: "Alpha Centauri B" },
      card: (s) => [
        `Type ${s.type}, radius ${s.km} km (${s.radius} × the Sun).`,
        `Mass ${s.mass} × the Sun; surface about ${s.temp} °C.`,
        `Brightness ${s.light} × the Sun.`,
      ],
      source: "Numbers: ESO (2003) and NASA.",
    },
    proxima: {
      flareTitle: "A flare on Proxima",
      flareHint: "A sketch, not to scale. ESO: Proxima b gets flares of ultraviolet light and X-rays, far stronger than the Earth gets from the Sun.",
      flareGo: "Set off a flare",
      planet: "Proxima b",
      hit: "The flash reaches Proxima b. Whether its air survives such flares nobody knows.",
    },
    proximaB: {
      wobbleTitle: "How Proxima b was found",
      wobbleHint: "Nobody has seen the planet. It pulls at its star, and the star moves to and fro. In the star's light the dark lines then shift: towards blue when it comes to us, towards red when it goes away. One second is one day; the to-and-fro is much enlarged.",
      toUs: (v) => `The star comes towards us at ${v} km/h`,
      away: (v) => `The star goes away from us at ${v} km/h`,
      walk: "At most about 5 km/h: a walking pace (ESO).",
      day: (d) => `Day ${d} of 11.2`,
      earth: "to the Earth",
      nearTitle: "How close to its star?",
      nearHint: "The distances to scale. Proxima b goes round its star much closer than Mercury goes round the Sun.",
      bodies: { b: "Proxima b: 7 million km", mercury: "Mercury: 57.9 million km", earth: "Earth: 149.6 million km" },
    },
    travel: {
      shipTitle: "Choose your craft",
      shipHint: "How long would the journey to Proxima take, 4.25 light years? Without a stop, and without the time to speed up and slow down.",
      names: { car: "Car, 100 km/h", voyager: "Voyager 1", parker: "Parker Solar Probe", light: "Light" },
      card: {
        car: "A thought experiment: 100 km/h without a stop.",
        voyager: "The farthest probe flies at about 17 km/s, more than 61,000 km/h (NASA).",
        parker: "The fastest probe: about 700,000 km/h, but only close to the Sun, where the Sun's pull speeds it up (NASA). Far from the Sun it would be much slower.",
        light: "Nothing is faster: 299,792 km in every second.",
      },
      time: (y) => `Journey: ${y}`,
      ownTitle: "As fast as you like",
      ownHint: "Choose a share of the speed of light. The time is as measured on the Earth.",
      share: (p) => `${p} % of the speed of light`,
      need: (y) => `The journey would take ${y}.`,
    },
    truth: {
      title: "True or false?",
      yes: "True",
      no: "False",
      right: "Right!",
      wrong: "Not right.",
      next: "Next",
      done: (n, all) => `${n} of ${all} right.`,
      again: "Start again",
    },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
  },
  de: {
    years: (y) => `${y} Jahre`,
    pair: {
      danceTitle: "Der Tanz von A und B",
      danceHint: "A und B kreisen um einen gemeinsamen Schwerpunkt (+). Hier sind eine Sekunde fünf Jahre. Der gestrichelte Kreis ist die Bahn des Uranus um die Sonne, im selben Maßstab. Die Sterne sind viel zu groß gezeichnet und die Bahn als Kreis: In echt ist sie gestreckt.",
      clock: (y) => `${y} von 80 Jahren`,
      sizeTitle: "A, B und die Sonne",
      sizeHint: "Die drei Sterne im selben Maßstab. Tippe einen an.",
      names: { sun: "Die Sonne", a: "Alpha Centauri A", b: "Alpha Centauri B" },
      card: (s) => [
        `Typ ${s.type}, Radius ${s.km} km (${s.radius} × die Sonne).`,
        `Masse ${s.mass} × die Sonne; Oberfläche etwa ${s.temp} °C.`,
        `Leuchtkraft ${s.light} × die Sonne.`,
      ],
      source: "Zahlen: ESO (2003) und NASA.",
    },
    proxima: {
      flareTitle: "Ein Ausbruch auf Proxima",
      flareHint: "Eine Skizze, nicht maßstäblich. Die ESO: Proxima b bekommt Ausbrüche von ultraviolettem Licht und Röntgenstrahlen ab, viel stärker als die Erde von der Sonne.",
      flareGo: "Ausbruch auslösen",
      planet: "Proxima b",
      hit: "Der Blitz erreicht Proxima b. Ob seine Luft solche Ausbrüche übersteht, weiß niemand.",
    },
    proximaB: {
      wobbleTitle: "Wie Proxima b gefunden wurde",
      wobbleHint: "Gesehen hat den Planeten niemand. Er zieht an seinem Stern, und der Stern wackelt hin und her. Im Licht des Sterns wandern dann die dunklen Linien: ins Blaue, wenn er auf uns zukommt, ins Rote, wenn er sich entfernt. Eine Sekunde ist ein Tag; das Wackeln ist stark vergrößert.",
      toUs: (v) => `Der Stern kommt mit ${v} km/h auf uns zu`,
      away: (v) => `Der Stern entfernt sich mit ${v} km/h`,
      walk: "Höchstens etwa 5 km/h: Schritttempo (ESO).",
      day: (d) => `Tag ${d} von 11,2`,
      earth: "zur Erde",
      nearTitle: "Wie nah an seinem Stern?",
      nearHint: "Die Abstände im selben Maßstab. Proxima b kreist viel näher um seinen Stern als Merkur um die Sonne.",
      bodies: { b: "Proxima b: 7 Mio. km", mercury: "Merkur: 57,9 Mio. km", earth: "Erde: 149,6 Mio. km" },
    },
    travel: {
      shipTitle: "Wähle dein Fahrzeug",
      shipHint: "Wie lange dauert die Reise zu Proxima, 4,25 Lichtjahre? Ohne Pause und ohne die Zeit zum Beschleunigen und Bremsen.",
      names: { car: "Auto, 100 km/h", voyager: "Voyager 1", parker: "Parker Solar Probe", light: "Licht" },
      card: {
        car: "Ein Gedankenexperiment: 100 km/h ohne Pause.",
        voyager: "Die fernste Sonde fliegt mit etwa 17 km/s, mehr als 61.000 km/h (NASA).",
        parker: "Die schnellste Sonde: etwa 700.000 km/h, aber nur nah an der Sonne, deren Anziehung sie beschleunigt (NASA). Weit weg von der Sonne wäre sie viel langsamer.",
        light: "Nichts ist schneller: 299.792 km in jeder Sekunde.",
      },
      time: (y) => `Reise: ${y}`,
      ownTitle: "So schnell du willst",
      ownHint: "Wähle einen Anteil der Lichtgeschwindigkeit. Die Zeit ist so, wie man sie auf der Erde misst.",
      share: (p) => `${p} % der Lichtgeschwindigkeit`,
      need: (y) => `Die Reise würde ${y} dauern.`,
    },
    truth: {
      title: "Stimmt das?",
      yes: "Stimmt",
      no: "Stimmt nicht",
      right: "Richtig!",
      wrong: "Nicht richtig.",
      next: "Weiter",
      done: (n, all) => `${n} von ${all} richtig.`,
      again: "Von vorn",
    },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
  },
  ja: {
    years: (y) => `${y}年`,
    pair: {
      danceTitle: "AとBのダンス",
      danceHint: "AとBは共通の重心（+）のまわりを回ります。ここでは1秒が5年です。破線の円は、同じ縮尺で描いた、太陽を回る天王星の軌道です。恒星はとても大きく描いていて、軌道も円にしています。本当の軌道は引き伸ばされた形です。",
      clock: (y) => `80年中${y}年`,
      sizeTitle: "A、B、そして太陽",
      sizeHint: "3つの恒星を互いに正しい縮尺で。1つをタップしよう。",
      names: { sun: "太陽", a: "ケンタウルス座α星A", b: "ケンタウルス座α星B" },
      card: (s) => [
        `スペクトル型${s.type}、半径${s.km} km（太陽の${s.radius}倍）。`,
        `質量は太陽の${s.mass}倍。表面は約${s.temp} °C。`,
        `明るさは太陽の${s.light}倍。`,
      ],
      source: "数値：ESO（2003年）とNASA。",
    },
    proxima: {
      flareTitle: "プロキシマのフレア",
      flareHint: "スケッチで、縮尺どおりではありません。ESO：プロキシマbには紫外線とX線のフレアが届きます。地球が太陽から受けるものよりずっと強いのです。",
      flareGo: "フレアを起こす",
      planet: "プロキシマb",
      hit: "閃光がプロキシマbに届きます。その大気がこのようなフレアに耐えられるかは、だれにもわかりません。",
    },
    proximaB: {
      wobbleTitle: "プロキシマbはどうやって見つかった？",
      wobbleHint: "惑星を見た人はいません。惑星は恒星を引っぱり、恒星は行ったり来たりします。すると恒星の光の暗い線がずれます。こちらへ来るときは青い方へ、遠ざかるときは赤い方へ。1秒が1日で、行ったり来たりの動きはとても大きくしています。",
      toUs: (v) => `恒星は時速${v} kmでこちらへ近づいています`,
      away: (v) => `恒星は時速${v} kmで遠ざかっています`,
      walk: "最大でも時速約5 km：歩く速さです（ESO）。",
      day: (d) => `11.2日中${d}日目`,
      earth: "地球へ",
      nearTitle: "恒星にどれくらい近い？",
      nearHint: "距離は縮尺どおりです。プロキシマbは、水星が太陽を回るよりずっと恒星の近くを回っています。",
      bodies: { b: "プロキシマb：700万km", mercury: "水星：5790万km", earth: "地球：1億4960万km" },
    },
    travel: {
      shipTitle: "乗りものを選ぼう",
      shipHint: "4.25光年先のプロキシマまでの旅は、どれくらいかかる？止まらずに、加速と減速の時間も入れずに。",
      names: { car: "自動車、時速100 km", voyager: "ボイジャー1号", parker: "パーカー・ソーラー・プローブ", light: "光" },
      card: {
        car: "思考実験です。時速100 kmで一度も止まらずに。",
        voyager: "最も遠い探査機で、秒速約17 km、時速61,000 km以上で飛んでいます（NASA）。",
        parker: "最も速い探査機：時速約70万kmですが、それは太陽の近くだけで、太陽の引力で速くなるのです（NASA）。太陽から遠く離れると、ずっと遅くなります。",
        light: "これより速いものはありません：1秒に299,792 km。",
      },
      time: (y) => `旅：${y}`,
      ownTitle: "好きな速さで",
      ownHint: "光の速さの何パーセントかを選ぼう。時間は地球で測ったものです。",
      share: (p) => `光の速さの${p} %`,
      need: (y) => `旅には${y}かかります。`,
    },
    truth: {
      title: "正しい？まちがい？",
      yes: "正しい",
      no: "まちがい",
      right: "正解！",
      wrong: "不正解。",
      next: "次へ",
      done: (n, all) => `${all}問中${n}問正解。`,
      again: "最初から",
    },
    guess: { title: "まず予想して、それから確かめよう", ask: "予想する", next: "次の質問", again: "もう一度予想する", verdict: { tight: "ほぼぴったり！", near: "おしい。", far: "大きく外れ。" }, score: (n, all) => `${all}問中${n}問で近い答えでした。` },
  },
  bg: {
    years: (y) => `${y} години`,
    pair: {
      danceTitle: "Танцът на A и B",
      danceHint: "A и B обикалят около общ център на тежестта (+). Тук една секунда е пет години. Пунктирният кръг е орбитата на Уран около Слънцето, в същия мащаб. Звездите са нарисувани много по-големи, а орбитата като кръг: истинската е разтеглена.",
      clock: (y) => `${y} от 80 години`,
      sizeTitle: "A, B и Слънцето",
      sizeHint: "Трите звезди в мащаб една спрямо друга. Докосни една.",
      names: { sun: "Слънцето", a: "Алфа Кентавър A", b: "Алфа Кентавър B" },
      card: (s) => [
        `Тип ${s.type}, радиус ${s.km} km (${s.radius} × Слънцето).`,
        `Маса ${s.mass} × Слънцето; повърхност около ${s.temp} °C.`,
        `Яркост ${s.light} × Слънцето.`,
      ],
      source: "Числа: ESO (2003) и НАСА.",
    },
    proxima: {
      flareTitle: "Избухване на Проксима",
      flareHint: "Скица, не в мащаб. ESO: Проксима b получава избухвания от ултравиолетова светлина и рентгенови лъчи, много по-силни от тези, които Земята получава от Слънцето.",
      flareGo: "Предизвикай избухване",
      planet: "Проксима b",
      hit: "Проблясъкът стига до Проксима b. Дали въздухът ѝ оцелява при такива избухвания, никой не знае.",
    },
    proximaB: {
      wobbleTitle: "Как е открита Проксима b",
      wobbleHint: "Никой не е виждал планетата. Тя дърпа звездата си и звездата се движи насам-натам. Тогава тъмните линии в светлината на звездата се отместват: към синьото, когато идва към нас, към червеното, когато се отдалечава. Една секунда е един ден; движението насам-натам е силно увеличено.",
      toUs: (v) => `Звездата идва към нас с ${v} km/h`,
      away: (v) => `Звездата се отдалечава от нас с ${v} km/h`,
      walk: "Най-много около 5 km/h: скоростта на ходене (ESO).",
      day: (d) => `Ден ${d} от 11,2`,
      earth: "към Земята",
      nearTitle: "Колко близо до звездата си?",
      nearHint: "Разстоянията са в мащаб. Проксима b обикаля звездата си много по-близо, отколкото Меркурий обикаля Слънцето.",
      bodies: { b: "Проксима b: 7 милиона km", mercury: "Меркурий: 57,9 милиона km", earth: "Земя: 149,6 милиона km" },
    },
    travel: {
      shipTitle: "Избери превозното си средство",
      shipHint: "Колко би траело пътуването до Проксима, 4,25 светлинни години? Без спиране и без времето за ускоряване и забавяне.",
      names: { car: "Кола, 100 km/h", voyager: "Вояджър 1", parker: "Паркър Соларна Сонда", light: "Светлина" },
      card: {
        car: "Мисловен експеримент: 100 km/h без спиране.",
        voyager: "Най-далечната сонда лети с около 17 km/s, над 61 000 km/h (НАСА).",
        parker: "Най-бързата сонда: около 700 000 km/h, но само близо до Слънцето, където притеглянето на Слънцето я ускорява (НАСА). Далеч от Слънцето би била много по-бавна.",
        light: "Нищо не е по-бързо: 299 792 km всяка секунда.",
      },
      time: (y) => `Пътуване: ${y}`,
      ownTitle: "Толкова бързо, колкото искаш",
      ownHint: "Избери част от скоростта на светлината. Времето е измерено на Земята.",
      share: (p) => `${p} % от скоростта на светлината`,
      need: (y) => `Пътуването би траело ${y}.`,
    },
    truth: {
      title: "Вярно или невярно?",
      yes: "Вярно",
      no: "Невярно",
      right: "Правилно!",
      wrong: "Не е правилно.",
      next: "Напред",
      done: (n, all) => `${n} от ${all} правилни.`,
      again: "Отначало",
    },
    guess: { title: "Първо познай, после разбери", ask: "Познай", next: "Следващ въпрос", again: "Познай отново", verdict: { tight: "Почти точно!", near: "Близо.", far: "Далеч." }, score: (n, all) => `Беше близо при ${n} от ${all}.` },
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en;
const de = (lang) => lang === "de";
const nf = (lang, v, d = 0) => v.toLocaleString(lang, { maximumFractionDigits: d });

// the facts for the true-or-false games: [statement, true?, explanation]
const TRUTHS = {
  proxima: {
    en: [
      ["After the Sun, Proxima Centauri is the nearest star.", true, "Yes: about 4.25 light years away."],
      ["You can see Proxima with the naked eye.", false, "No: it is too faint (ESO), although it is so near."],
      ["Proxima is bigger and hotter than the Sun.", false, "No: a red dwarf is small and cool."],
      ["Proxima belongs to the system Alpha Centauri.", true, "Yes: it is its third and faintest star."],
      ["Proxima's flares are weaker than the Sun's.", false, "No: its planet gets flares far stronger than the Earth gets (ESO)."],
    ],
    de: [
      ["Nach der Sonne ist Proxima Centauri der nächste Stern.", true, "Ja: etwa 4,25 Lichtjahre entfernt."],
      ["Man kann Proxima mit bloßem Auge sehen.", false, "Nein: Er ist zu lichtschwach (ESO), obwohl er so nah ist."],
      ["Proxima ist größer und heißer als die Sonne.", false, "Nein: Ein Roter Zwerg ist klein und kühl."],
      ["Proxima gehört zum System Alpha Centauri.", true, "Ja: Er ist sein dritter und schwächster Stern."],
      ["Die Ausbrüche von Proxima sind schwächer als die der Sonne.", false, "Nein: Sein Planet bekommt viel stärkere Ausbrüche ab als die Erde (ESO)."],
    ],
    ja: [
      ["太陽の次に近い恒星はプロキシマ・ケンタウリだ。", true, "はい：約4.25光年先です。"],
      ["プロキシマは肉眼で見える。", false, "いいえ：とても近いのに、暗すぎるのです（ESO）。"],
      ["プロキシマは太陽より大きくて熱い。", false, "いいえ：赤色矮星は小さくて温度が低いのです。"],
      ["プロキシマはケンタウルス座α星系に属している。", true, "はい：3番目の、最も暗い恒星です。"],
      ["プロキシマのフレアは太陽のフレアより弱い。", false, "いいえ：その惑星には、地球が受けるよりずっと強いフレアが届きます（ESO）。"],
    ],
    bg: [
      ["След Слънцето Проксима Кентавър е най-близката звезда.", true, "Да: на около 4,25 светлинни години."],
      ["Можеш да видиш Проксима с просто око.", false, "Не: твърде бледа е (ESO), макар да е толкова близо."],
      ["Проксима е по-голяма и по-гореща от Слънцето.", false, "Не: червеното джудже е малко и хладно."],
      ["Проксима принадлежи към системата Алфа Кентавър.", true, "Да: тя е третата и най-бледата ѝ звезда."],
      ["Избухванията на Проксима са по-слаби от тези на Слънцето.", false, "Не: планетата ѝ получава избухвания, много по-силни от тези, които получава Земята (ESO)."],
    ],
  },
  proximaB: {
    en: [
      ["Proxima b was found on a photo.", false, "No: it was found from the to-and-fro of its star."],
      ["A year on Proxima b lasts 11.2 days.", true, "Yes, after ESO."],
      ["Proxima b lies in the habitable zone, so there is life on it.", false, "No: the habitable zone only says liquid water could be possible. Nobody knows whether it has air or water."],
      ["Proxima b is at least about as heavy as the Earth.", true, "Yes: at least about 1.3 Earths (ESO)."],
    ],
    de: [
      ["Proxima b wurde auf einem Foto entdeckt.", false, "Nein: Man fand ihn am Wackeln seines Sterns."],
      ["Ein Jahr auf Proxima b dauert 11,2 Tage.", true, "Ja, nach der ESO."],
      ["Proxima b liegt in der bewohnbaren Zone, also gibt es dort Leben.", false, "Nein: Die bewohnbare Zone sagt nur, dass flüssiges Wasser möglich sein könnte. Ob er Luft oder Wasser hat, weiß niemand."],
      ["Proxima b ist mindestens etwa so schwer wie die Erde.", true, "Ja: mindestens etwa 1,3 Erden (ESO)."],
    ],
    ja: [
      ["プロキシマbは写真で見つかった。", false, "いいえ：恒星の行ったり来たりの動きから見つかりました。"],
      ["プロキシマbの1年は11.2日だ。", true, "はい、ESOによれば。"],
      ["プロキシマbはハビタブルゾーンにあるので、生命がいる。", false, "いいえ：ハビタブルゾーンが示すのは、液体の水がありうるかもしれないということだけです。大気や水があるかはだれにもわかりません。"],
      ["プロキシマbは少なくとも地球と同じくらいの重さがある。", true, "はい：少なくとも地球の約1.3倍です（ESO）。"],
    ],
    bg: [
      ["Проксима b е открита на снимка.", false, "Не: открита е от движението насам-натам на звездата си."],
      ["Една година на Проксима b трае 11,2 дни.", true, "Да, според ESO."],
      ["Проксима b е в обитаемата зона, значи на нея има живот.", false, "Не: обитаемата зона казва само, че течна вода би могла да е възможна. Никой не знае дали има въздух или вода."],
      ["Проксима b е поне горе-долу толкова тежка, колкото Земята.", true, "Да: поне около 1,3 Земи (ESO)."],
    ],
  },
};

// ---- helpers
export const el = (tag, cls, content) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (content != null) e.textContent = content;
  return e;
};
export const button = (cls, text, go) => {
  const b = el("button", cls, text);
  b.type = "button";
  b.addEventListener("click", go);
  return b;
};
export const still = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
// a canvas that draws itself every frame while it is on the page; draw(ctx, seconds since start)
export function stage(W, H, label, draw) {
  const SCALE = Math.min(2, window.devicePixelRatio || 1);
  const canvas = el("canvas", "sun-canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  canvas.style.aspectRatio = `${W} / ${H}`;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", label);
  const ctx = canvas.getContext("2d");
  const t0 = performance.now();
  let lostAt = null; // (a picture that was taken out of the page for good must end its loop: the loop keeps its drawing function, and with it what that holds, alive)
  const frame = (now) => {
    if (!canvas.isConnected) {
      lostAt ??= now;
      if (now - lostAt > 20000) return;
      return void setTimeout(() => requestAnimationFrame(frame), 400);
    }
    lostAt = null;
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.fillStyle = "#05070d";
    ctx.fillRect(0, 0, W, H);
    draw(ctx, (now - t0) / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return canvas;
}
export const disc = (ctx, x, y, r, colour, glow = 0) => {
  if (glow) {
    const g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r + glow);
    g.addColorStop(0, colour);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r + glow, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};
export const label = (ctx, text, x, y, align = "center", colour = "#e8eef8") => {
  ctx.fillStyle = colour;
  ctx.font = "10px system-ui, sans-serif";
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
};
export function part(title, hint) {
  const p = el("div", "sun-part");
  p.append(el("h4", "", title));
  if (hint) p.append(el("p", "hint", hint));
  return p;
}
export function chips(ids, names, colours, pick) {
  const row = el("div", `sun-layers${ids.length === 2 ? " two" : ""}`);
  const set = (id) => {
    for (const b of row.children) {
      const on = b.dataset.id === id;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    }
    pick(id);
  };
  for (const id of ids) {
    const b = button("sun-layer", names[id], () => set(id));
    b.dataset.id = id;
    b.style.setProperty("--c", colours[id]);
    b.style.borderColor = colours[id];
    row.append(b);
  }
  return { row, set };
}
export function truthGame(items, tx) {
  const p = part(tx.title);
  const box = el("div", "sun-stage");
  p.append(box);
  let i = 0;
  let score = 0;
  const show = () => {
    box.replaceChildren();
    if (i >= items.length) {
      box.append(el("p", "sun-score", tx.done(score, items.length)), button("uni-link", tx.again, () => ((i = 0), (score = 0), show())));
      return;
    }
    const [claim, truth, why] = items[i];
    box.append(el("p", "sun-q", `${i + 1}/${items.length} · ${claim}`));
    const row = el("div", "sun-layers two");
    const answer = (said) => {
      const ok = said === truth;
      if (ok) score++;
      row.replaceChildren();
      const a = el("div", `sun-answer ${ok ? "tight" : "far"}`);
      a.setAttribute("role", "status");
      a.append(el("strong", "", ok ? tx.right : tx.wrong), ` ${why}`);
      box.append(a, button("uni-primary", tx.next, () => (i++, show())));
    };
    row.append(button("sun-layer", tx.yes, () => answer(true)), button("sun-layer", tx.no, () => answer(false)));
    box.append(row);
  };
  show();
  return p;
}
const guesses = (tx, items) => guessGame({ text: tx.guess, items });

// ---- step 2: Alpha Centauri A and B
function danceCanvas(lang, tx) {
  const clock = el("p", "sun-count");
  const W = 320;
  const H = 210;
  const sep = 92; // 3,600 million km
  const rA = sep * centreShare(PAIR.massA, PAIR.massB);
  const rB = sep * centreShare(PAIR.massB, PAIR.massA);
  const uranus = (sep * 2867e6) / PAIR.sepKm;
  let shown = -1;
  const canvas = stage(W, H, tx.pair.danceTitle, (ctx, t) => {
    const cx = W / 2;
    const cy = H / 2;
    const years = still() ? 20 : (t * 5) % PAIR.years;
    const a = (years / PAIR.years) * Math.PI * 2;
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = "rgba(140, 200, 230, 0.45)";
    ctx.beginPath();
    ctx.arc(cx, cy, uranus, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(255, 220, 140, 0.25)";
    for (const r of [rA, rB]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = "#e8eef8";
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy);
    ctx.lineTo(cx + 4, cy);
    ctx.moveTo(cx, cy - 4);
    ctx.lineTo(cx, cy + 4);
    ctx.stroke();
    const ax = cx - Math.cos(a) * rA;
    const ay = cy - Math.sin(a) * rA;
    const bx = cx + Math.cos(a) * rB;
    const by = cy + Math.sin(a) * rB;
    disc(ctx, ax, ay, 7, "#fff1b8", 6);
    disc(ctx, bx, by, 5, "#ffb35c", 5);
    label(ctx, "A", ax, ay - 12);
    label(ctx, "B", bx, by - 10);
    label(ctx, "Uranus", cx, cy - uranus - 4, "center", "rgba(140, 200, 230, 0.8)");
    const y = Math.floor(years);
    if (y !== shown) {
      shown = y;
      clock.textContent = tx.pair.clock(y);
    }
  });
  return [canvas, clock];
}
function sizePart(lang, tx) {
  const p = part(tx.pair.sizeTitle, tx.pair.sizeHint);
  const colours = { sun: "#ffd25a", a: "#fff1b8", b: "#ffb35c" };
  let chosen = "a";
  const W = 320;
  const H = 130;
  const canvas = stage(W, H, tx.pair.sizeTitle, (ctx) => {
    const unit = 34;
    let x = 14;
    for (const id of ["sun", "a", "b"]) {
      const r = STARS[id].radius * unit;
      x += r;
      disc(ctx, x, 60, r, colours[id], id === chosen ? 8 : 0);
      if (id === chosen) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, 60, r + 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
      }
      label(ctx, id === "sun" ? tx.pair.names.sun : id.toUpperCase(), x, 120);
      x += r + 14;
    }
  });
  const card = el("div", "sun-card");
  const facts = (id) => {
    const s = STARS[id];
    const lines = tx.pair.card({
      type: s.type,
      km: nf(lang, Math.round((s.radius * SUN_KM) / 1000) * 1000),
      radius: nf(lang, s.radius, 3),
      mass: nf(lang, s.mass, 3),
      temp: nf(lang, s.temp),
      light: nf(lang, s.light, 2),
    });
    card.replaceChildren(el("strong", "", tx.pair.names[id]), ...lines.map((l) => el("p", "", l)), el("p", "hint", tx.pair.source));
  };
  const { row, set } = chips(["sun", "a", "b"], tx.pair.names, colours, (id) => ((chosen = id), facts(id)));
  set("a");
  p.append(canvas, row, card);
  return p;
}
export function pairWidget(lang) {
  const tx = textOf(lang);
  const root = el("div", "sun-play");
  const dance = part(tx.pair.danceTitle, tx.pair.danceHint);
  dance.append(...danceCanvas(lang, tx));
  const d = de(lang);
  const L4 = (o) => o[lang] ?? o.en;
  root.append(
    dance,
    sizePart(lang, tx),
    guesses(tx, [
      { id: "pairYears", question: L4({ de: "Wie viele Jahre brauchen A und B für eine Runde umeinander?", en: "How many years do A and B take to go round each other once?", ja: "AとBが互いのまわりを1周するのに何年かかる？", bg: "За колко години A и B се обикалят веднъж една друга?" }), min: 1, max: 1000, log: true, real: 80, tight: 0.1, near: 0.4, show: (v) => tx.years(nf(lang, v)), realText: L4({ de: "Fast genau 80 Jahre (ESO).", en: "Almost exactly 80 years (ESO).", ja: "ほぼちょうど80年（ESO）。", bg: "Почти точно 80 години (ESO)." }) },
      { id: "pairKm", question: L4({ de: "Wie viele Millionen km liegen A und B auseinander?", en: "How many million km apart are A and B?", ja: "AとBは何百万km離れている？", bg: "На колко милиона km са A и B една от друга?" }), min: 10, max: 100000, log: true, step: 10, real: 3600, tight: 0.15, near: 0.5, show: (v) => (L4({ de: `${nf(lang, v)} Mio. km`, en: `${nf(lang, v)} million km`, ja: `${nf(lang, v)}百万km`, bg: `${nf(lang, v)} милиона km` })), realText: L4({ de: "Etwa 3.600 Millionen km, etwas mehr als von der Sonne zum Uranus (ESO).", en: "About 3,600 million km, somewhat more than from the Sun to Uranus (ESO).", ja: "約36億km、太陽から天王星までより少し遠いのです（ESO）。", bg: "Около 3600 милиона km, малко повече, отколкото от Слънцето до Уран (ESO)." }) },
      { id: "pairLight", question: L4({ de: "Wie viel heller als die Sonne leuchtet A?", en: "How many times as bright as the Sun does A shine?", ja: "Aは太陽の何倍明るく輝いている？", bg: "Колко пъти по-ярко от Слънцето свети A?" }), min: 0.1, max: 10, log: true, step: 0.1, real: 1.5, tight: 0.1, near: 0.35, show: (v) => `${nf(lang, v, 1)} ×`, realText: L4({ de: "Etwa 1,5-mal so hell (ESO: 1,519).", en: "About 1.5 times as bright (ESO: 1.519).", ja: "約1.5倍（ESO：1.519）。", bg: "Около 1,5 пъти (ESO: 1,519)." }) },
    ])
  );
  return root;
}

// ---- step 3: Proxima Centauri
function flarePart(lang, tx) {
  const p = part(tx.proxima.flareTitle, tx.proxima.flareHint);
  const W = 320;
  const H = 170;
  const status = el("p", "sun-count");
  let flareAt = -10;
  let lastAuto = 0;
  let told = false;
  let clock = 0;
  const canvas = stage(W, H, tx.proxima.flareTitle, (ctx, t) => {
    clock = t;
    if (!still() && t - lastAuto > 7 && t - flareAt > 4) (flareAt = t), (lastAuto = t);
    const sx = 60;
    const sy = H / 2;
    const px = 262;
    const since = t - flareAt;
    const flash = since >= 0 && since < 0.8 ? 1 - since / 0.8 : 0;
    disc(ctx, sx, sy, 34, "#ff5a3a", 14 + flash * 30);
    ctx.fillStyle = "rgba(120, 20, 10, 0.35)";
    ctx.beginPath();
    ctx.arc(sx - 9, sy + 8, 7, 0, Math.PI * 2);
    ctx.arc(sx + 12, sy - 10, 5, 0, Math.PI * 2);
    ctx.fill();
    if (since >= 0 && since < 3) {
      const reach = Math.min(1, since / 1.6);
      ctx.strokeStyle = `rgba(200, 180, 255, ${0.9 * (1 - since / 3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, 34 + reach * (px - sx), -0.35, 0.35);
      ctx.stroke();
      ctx.lineWidth = 1;
      if (flash) {
        ctx.strokeStyle = `rgba(255, 240, 200, ${flash})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx + 22, sy - 26, 10, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1;
      }
    }
    const hit = since > 1.6 && since < 3;
    disc(ctx, px, sy, 7, hit ? "#d8c8ff" : "#9a7f6a", hit ? 8 : 0);
    ctx.strokeStyle = hit ? "rgba(210, 190, 255, 0.9)" : "rgba(150, 190, 255, 0.35)";
    ctx.beginPath();
    ctx.arc(px, sy, 10, 0, Math.PI * 2);
    ctx.stroke();
    label(ctx, "Proxima Centauri", sx, sy + 52);
    label(ctx, tx.proxima.planet, px, sy + 26);
    if (hit !== told) {
      told = hit;
      status.textContent = hit ? tx.proxima.hit : "";
    }
  });
  p.append(canvas, status, button("uni-primary", tx.proxima.flareGo, () => (flareAt = clock)));
  return p;
}
export function proximaWidget(lang) {
  const tx = textOf(lang);
  const d = de(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    flarePart(lang, tx),
    truthGame((TRUTHS.proxima[lang] ?? TRUTHS.proxima.en), tx.truth),
    guesses(tx, [
      { id: "proximaLy", question: L4({ de: "Wie viele Lichtjahre ist Proxima Centauri entfernt?", en: "How many light years away is Proxima Centauri?", ja: "プロキシマ・ケンタウリまでは何光年？", bg: "На колко светлинни години е Проксима Кентавър?" }), min: 0.1, max: 100, log: true, step: 0.05, real: 4.25, tight: 0.08, near: 0.3, show: (v) => (L4({ de: `${nf(lang, v, 2)} Lichtjahre`, en: `${nf(lang, v, 2)} light years`, ja: `${nf(lang, v, 2)}光年`, bg: `${nf(lang, v, 2)} светлинни години` })), realText: L4({ de: "Etwa 4,25 Lichtjahre (SIMBAD; die NASA-Tabelle sagt 4,24).", en: "About 4.25 light years (SIMBAD; the NASA table says 4.24).", ja: "約4.25光年（SIMBAD。NASAの表では4.24）。", bg: "Около 4,25 светлинни години (SIMBAD; таблицата на НАСА казва 4,24)." }) },
      { id: "proximaKm", question: L4({ de: "Wie viele Billionen km sind das?", en: "How many trillion km is that?", ja: "それは何兆km？", bg: "Колко трилиона km е това?" }), min: 1, max: 1000, log: true, real: 40, tight: 0.1, near: 0.4, show: (v) => (L4({ de: `${nf(lang, v)} Billionen km`, en: `${nf(lang, v)} trillion km`, ja: `${nf(lang, v)}兆km`, bg: `${nf(lang, v)} трилиона km` })), realText: L4({ de: "Etwa 40 Billionen km: 4,25 mal fast 9,5 Billionen.", en: "About 40 trillion km: 4.25 times almost 9.5 trillion.", ja: "約40兆km：4.25かける約9.5兆です。", bg: "Около 40 трилиона km: 4,25 по почти 9,5 трилиона." }) },
      { id: "alphaStars", question: L4({ de: "Wie viele Sterne hat das System Alpha Centauri?", en: "How many stars does the system Alpha Centauri have?", ja: "ケンタウルス座α星系にはいくつの恒星がある？", bg: "Колко звезди има системата Алфа Кентавър?" }), min: 1, max: 10, real: 3, tight: 0.01, near: 0.34, show: (v) => String(v), realText: L4({ de: "Drei: A, B und Proxima.", en: "Three: A, B and Proxima.", ja: "3つ：A、B、プロキシマです。", bg: "Три: A, B и Проксима." }) },
    ])
  );
  return root;
}

// ---- step 4: Proxima b
function wobblePart(lang, tx) {
  const p = part(tx.proximaB.wobbleTitle, tx.proximaB.wobbleHint);
  const W = 320;
  const H = 220;
  const speed = el("p", "sun-count");
  let shown = "";
  const canvas = stage(W, H, tx.proximaB.wobbleTitle, (ctx, t) => {
    const days = still() ? 0 : t % PROXIMA_B.days;
    const a = (days / PROXIMA_B.days) * Math.PI * 2;
    const cx = W / 2;
    const cy = 78;
    const rp = 62;
    const rs = 7; // much enlarged
    ctx.strokeStyle = "rgba(150, 190, 255, 0.3)";
    ctx.beginPath();
    ctx.ellipse(cx, cy, rp, rp, 0, 0, Math.PI * 2);
    ctx.stroke();
    disc(ctx, cx - Math.cos(a) * rs, cy - Math.sin(a) * rs, 16, "#ff5a3a", 8);
    disc(ctx, cx + Math.cos(a) * rp, cy + Math.sin(a) * rp, 5, "#9a7f6a");
    ctx.fillStyle = "#8aa2c8";
    ctx.beginPath();
    ctx.moveTo(cx, 158);
    ctx.lineTo(cx - 5, 150);
    ctx.lineTo(cx + 5, 150);
    ctx.fill();
    label(ctx, `↓ ${tx.proximaB.earth}`, cx + 10, 156, "left", "#8aa2c8");
    // the spectrum with its dark lines, shifted to blue (left) or red (right)
    const v = wobble(a);
    const y0 = 172;
    const g = ctx.createLinearGradient(20, 0, W - 20, 0);
    ["#5b3cff", "#2f7bff", "#25c9d6", "#4fd46a", "#e6e040", "#ff9a3c", "#ff3b3b"].forEach((c, i, all) => g.addColorStop(i / (all.length - 1), c));
    ctx.fillStyle = g;
    ctx.fillRect(20, y0, W - 40, 26);
    ctx.fillStyle = "#05070d";
    for (const x of [62, 101, 150, 196, 233, 270]) ctx.fillRect(x - v * 2.4, y0, 2.5, 26);
    label(ctx, tx.proximaB.day(nf(lang, days, 1)), 8, 14, "left");
    const key = `${v > 0.05 ? "to" : v < -0.05 ? "away" : "still"}${nf(lang, Math.abs(v), 1)}`;
    if (key !== shown) {
      shown = key;
      speed.textContent = `${v >= 0 ? tx.proximaB.toUs(nf(lang, Math.abs(v), 1)) : tx.proximaB.away(nf(lang, Math.abs(v), 1))}. ${tx.proximaB.walk}`;
    }
  });
  p.append(canvas, speed);
  return p;
}
function nearPart(lang, tx) {
  const p = part(tx.proximaB.nearTitle, tx.proximaB.nearHint);
  const W = 320;
  const H = 120;
  const rows = [
    ["b", 7, "#ff5a3a", "#9a7f6a"],
    ["mercury", 57.9, "#ffd25a", "#b8a99a"],
    ["earth", 149.6, "#ffd25a", "#5b9bff"],
  ];
  const canvas = stage(W, H, tx.proximaB.nearTitle, (ctx) => {
    const x0 = 22;
    const k = (W - 44) / 149.6;
    rows.forEach(([id, mkm, star, planet], i) => {
      const y = 26 + i * 36;
      disc(ctx, x0, y, 6, star);
      ctx.strokeStyle = "rgba(138, 162, 200, 0.35)";
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + mkm * k, y);
      ctx.stroke();
      disc(ctx, x0 + mkm * k, y, 3, planet);
      label(ctx, tx.proximaB.bodies[id], id === "earth" ? W - 20 : x0 + mkm * k + 8, y - 8, id === "earth" ? "right" : "left");
    });
  });
  p.append(canvas);
  return p;
}
export function proximaBWidget(lang) {
  const tx = textOf(lang);
  const d = de(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    wobblePart(lang, tx),
    nearPart(lang, tx),
    truthGame((TRUTHS.proximaB[lang] ?? TRUTHS.proximaB.en), tx.truth),
    guesses(tx, [
      { id: "bDays", question: L4({ de: "Wie viele Tage dauert ein Jahr auf Proxima b?", en: "How many days does a year on Proxima b last?", ja: "プロキシマbの1年は何日？", bg: "Колко дни трае една година на Проксима b?" }), min: 1, max: 1000, log: true, step: 0.1, real: 11.2, tight: 0.08, near: 0.35, show: (v) => (L4({ de: `${nf(lang, v, 1)} Tage`, en: `${nf(lang, v, 1)} days`, ja: `${nf(lang, v, 1)}日`, bg: `${nf(lang, v, 1)} дни` })), realText: L4({ de: "11,2 Tage (ESO).", en: "11.2 days (ESO).", ja: "11.2日（ESO）。", bg: "11,2 дни (ESO)." }) },
      { id: "bKm", question: L4({ de: "Wie viele Millionen km ist Proxima b von seinem Stern entfernt?", en: "How many million km is Proxima b from its star?", ja: "プロキシマbは恒星から何百万km？", bg: "На колко милиона km е Проксима b от звездата си?" }), min: 0.5, max: 500, log: true, step: 0.5, real: 7, tight: 0.1, near: 0.4, show: (v) => (L4({ de: `${nf(lang, v, 1)} Mio. km`, en: `${nf(lang, v, 1)} million km`, ja: `${nf(lang, v, 1)}百万km`, bg: `${nf(lang, v, 1)} милиона km` })), realText: L4({ de: "Etwa 7 Millionen km, nur 5 % des Abstands Erde–Sonne (ESO).", en: "About 7 million km, only 5 % of the distance from the Earth to the Sun (ESO).", ja: "約700万km、地球から太陽までの距離のわずか5 %です（ESO）。", bg: "Около 7 милиона km, само 5 % от разстоянието от Земята до Слънцето (ESO)." }) },
      { id: "bWobble", question: L4({ de: "Wie schnell wackelt Proxima hin und her, in km/h?", en: "How fast does Proxima move to and fro, in km/h?", ja: "プロキシマは時速何kmで行ったり来たりしている？", bg: "Колко бързо се движи Проксима насам-натам, в km/h?" }), min: 0.1, max: 10000, log: true, step: 0.1, real: 5, tight: 0.15, near: 0.5, show: (v) => `${nf(lang, v, 1)} km/h`, realText: L4({ de: "Etwa 5 km/h, Schritttempo (ESO). Und doch ließ es sich messen.", en: "About 5 km/h, a walking pace (ESO). And yet it could be measured.", ja: "時速約5 km、歩く速さです（ESO）。それでも測定できたのです。", bg: "Около 5 km/h, скоростта на ходене (ESO). И все пак това можа да се измери." }) },
    ])
  );
  return root;
}

// ---- step 5: could we ever go there?
const timeText = (lang, tx, y) => (y < 100 ? tx.years(nf(lang, y, y < 10 ? 2 : 1)) : y < 1e6 ? tx.years(nf(lang, Number(y.toPrecision(2)))) : ({ de: `${nf(lang, Math.round(y / 1e6))} Millionen Jahre`, ja: `${nf(lang, Math.round(y / 1e4))}万年`, bg: `${nf(lang, Math.round(y / 1e6))} милиона години` }[lang] ?? `${nf(lang, Math.round(y / 1e6))} million years`));
function shipPart(lang, tx) {
  const p = part(tx.travel.shipTitle, tx.travel.shipHint);
  const colours = { car: "#ff9a3c", voyager: "#9fd0ff", parker: "#ff6ad5", light: "#ffe27a" };
  const card = el("div", "sun-card");
  const { row, set } = chips(SHIPS.map((s) => s.id), tx.travel.names, colours, (id) => {
    const s = SHIPS.find((x) => x.id === id);
    card.replaceChildren(el("strong", "", tx.travel.time(timeText(lang, tx, yearsToProxima(s.kms)))), el("p", "", tx.travel.card[id]));
  });
  set("voyager");
  p.append(row, card);
  return p;
}
function ownPart(lang, tx) {
  const p = part(tx.travel.ownTitle, tx.travel.ownHint);
  const slider = el("input");
  slider.type = "range";
  slider.min = "0";
  slider.max = "1000";
  slider.value = "600";
  slider.className = "sun-slider";
  slider.setAttribute("aria-label", tx.travel.ownTitle);
  const out = el("p", "sun-count");
  const need = el("p", "");
  const lo = 1e-5; // 0.001 % of the speed of light
  const hi = 0.99;
  const update = () => {
    const share = lo * Math.pow(hi / lo, Number(slider.value) / 1000);
    const pct = share * 100;
    out.textContent = tx.travel.share(nf(lang, pct, pct < 0.01 ? 4 : pct < 1 ? 3 : 1));
    need.textContent = tx.travel.need(timeText(lang, tx, yearsAtShare(share)));
  };
  slider.addEventListener("input", update);
  update();
  p.append(slider, out, need);
  return p;
}
export function travelWidget(lang) {
  const tx = textOf(lang);
  const d = de(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    shipPart(lang, tx),
    ownPart(lang, tx),
    guesses(tx, [
      { id: "voyagerYears", question: L4({ de: "Wie viele Jahre bräuchte Voyager 1 bis Proxima?", en: "How many years would Voyager 1 need to reach Proxima?", ja: "ボイジャー1号がプロキシマに着くまで何年かかる？", bg: "Колко години би имал нужда Вояджър 1, за да стигне до Проксима?" }), min: 10, max: 10000000, log: true, step: 10, real: 75000, tight: 0.15, near: 0.5, show: (v) => tx.years(nf(lang, v)), realText: L4({ de: "Etwa 75.000 Jahre, mit 17 km/s.", en: "About 75,000 years, at 17 km/s.", ja: "約75,000年、秒速17 kmで。", bg: "Около 75 000 години, при 17 km/s." }) },
      { id: "parkerYears", question: L4({ de: "Und die Parker Solar Probe, wenn sie immer 700.000 km/h schnell bliebe?", en: "And Parker Solar Probe, if it kept 700,000 km/h all the way?", ja: "では、パーカー・ソーラー・プローブがずっと時速70万kmを保ったら？", bg: "А Паркър Соларна Сонда, ако запази 700 000 km/h през целия път?" }), min: 10, max: 1000000, log: true, step: 10, real: 6600, tight: 0.15, near: 0.5, show: (v) => tx.years(nf(lang, v)), realText: L4({ de: "Etwa 6.600 Jahre. Doch so schnell ist sie nur nah an der Sonne.", en: "About 6,600 years. But it is that fast only close to the Sun.", ja: "約6,600年。でもその速さが出るのは太陽の近くだけです。", bg: "Около 6600 години. Но толкова бърза е само близо до Слънцето." }) },
      { id: "shareFor20", question: L4({ de: "Wie viel Prozent der Lichtgeschwindigkeit bräuchte man für 20 Jahre Reise?", en: "What share of the speed of light, in per cent, would make it a 20-year journey?", ja: "20年の旅にするには、光の速さの何パーセントが必要？", bg: "Каква част от скоростта на светлината, в проценти, би направила пътуването 20 години?" }), min: 1, max: 100, real: 21, tight: 0.1, near: 0.35, show: (v) => `${v} %`, realText: L4({ de: "Etwa 21 %: 4,25 Lichtjahre in 20 Jahren. Kein Raumschiff kommt dem heute auch nur nahe.", en: "About 21 %: 4.25 light years in 20 years. No craft today comes anywhere close.", ja: "約21 %：4.25光年を20年で。今の乗りものではとても届きません。", bg: "Около 21 %: 4,25 светлинни години за 20 години. Никое превозно средство днес не се доближава до това." }) },
    ])
  );
  return root;
}
