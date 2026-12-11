// The learning path "The search for habitable worlds", made to play with (the phase "play", see widgetOf in learn.js): seven steps with small
// 2D pictures and games.
// The temperatures without air use the same rule as the map (main.js, zoneAu): T = T_star * sqrt(R_star / (2 a)) * (1 - A)^(1/4) with an
// Earth-like albedo A of 0.3, and the same candidate rule that comes with the data (data/stars.json: 180 to 310 kelvin, at most 1.6 Earth
// radii). A calculation, not a measurement: it says nothing about air or water. The Sun: 5,772 K, the textbook value the map also uses.
// The stars and planets of other systems come from the NASA table of the map (the Exoplanet Archive, 29 October 2026).
// Measured values, NASA Planetary Fact Sheet (November 2026): mean temperature Venus 464 °C, Earth 15 °C, Mars -65 °C; surface pressure
// 92, 1 and 0.01 bar; distance from the Sun 108.2, 149.6 and 228.0 million km. NASA's Venus page says about 467 °C (both are given).
// From the texts of the steps (their sources there): water up to 60 % of an adult body; an amoeba that still divides at 63 °C (NASA 2026);
// water over 400 °C at hydrothermal vents (NOAA); organic molecules in rock three billion years old (Curiosity, 2018). Water freezes at
// 0 °C and boils at 100 °C at the pressure of the air at sea level. Nothing is stored or sent anywhere. Tests: tests/habplay.test.mjs.

import { guessGame } from "./guess.js";
import { el, button, still, stage, disc, label, part, chips, truthGame } from "./alphaplay.js";
import { loadTable, planetsOf } from "./exoplay.js";

export const RSUN_AU = 0.00465047;
export const ALBEDO = 0.3;
export const RULE = { min: 180, max: 310, radius: 1.6 };
export const SUN = { st_teff: 5772, st_rad: 1 };
// the temperature without air, in kelvin, of a planet a AU from a star
export const tempAt = (star, au) => star.st_teff * Math.sqrt((star.st_rad * RSUN_AU) / (2 * au)) * (1 - ALBEDO) ** 0.25;
// the distance at which that temperature is reached
export const auAt = (star, kelvin) => ((star.st_rad * RSUN_AU) / 2) * (star.st_teff / kelvin) ** 2 * Math.sqrt(1 - ALBEDO);
export const zoneOf = (star) => ({ inner: auAt(star, RULE.max), outer: auAt(star, RULE.min) });
export const verdictOf = (kelvin) => (kelvin > RULE.max ? "hot" : kelvin < RULE.min ? "cold" : "fit");
export const isCandidate = (p) => p.pl_eqt >= RULE.min && p.pl_eqt <= RULE.max && p.pl_rade && p.pl_rade <= RULE.radius;
export const C = (k) => Math.round(k - 273.15);
export const ROCKY3 = {
  venus: { au: 108.2 / 149.6, measured: 464, bar: 92 },
  earth: { au: 1, measured: 15, bar: 1 },
  mars: { au: 228.0 / 149.6, measured: -65, bar: 0.01 },
};
export const waterState = (c) => (c <= 0 ? "ice" : c < 100 ? "liquid" : "steam");

const TEXT = {
  en: {
    nf: "en",
    loading: "Loading the NASA table …",
    truth: { title: "True or false?", yes: "True", no: "False", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
    source: "Numbers: the NASA Exoplanet Archive, the table of this map (October 2026).",
    calc: "Calculated as in the map: without air, with an Earth-like reflection of 30 %.",
    au: (v) => `${v} AU`,
    goldTitle: "Too hot, too cold, just right",
    goldHint: "Move the planet away from a star like the Sun. Above it its temperature without air.",
    gold: { hot: "Too hot: water would boil away.", fit: "In the zone: liquid water could be possible.", cold: "Too cold: water would freeze." },
    goldAt: (au, c) => `${au} AU from the star: about ${c} °C without air.`,
    earthNote: "The Earth (1 AU) would be about -19 °C without air; its air keeps it warmer.",
    zoneTitle: "Every star has its own zone",
    zoneHint: "The green band is where a planet would be 37 to -93 °C without air (the rule of the map). Choose a star; the scale changes with it.",
    zoneCard: (name, t, r, inner, outer) => [`${name}: ${t} K, radius ${r} × the Sun.`, `Zone from ${inner} to ${outer} AU.`],
    sunName: "The Sun",
    waterTitle: "Ice, water, steam",
    waterHint: "Water at the pressure of the air at sea level. Move the temperature.",
    water: { ice: "Ice: solid.", liquid: "Liquid water: what life as we know it needs.", steam: "Steam: a gas." },
    atmosTitle: "What the air does",
    atmosHint: "Grey: calculated without air. Coloured: measured on average (NASA). The difference is what the air does.",
    without: "without air",
    measured: "measured",
    atmosCard: { venus: "Venus: 92 bar of mostly carbon dioxide trap the heat. NASA gives 464 °C on average (another NASA page: 467 °C).", earth: "Earth: 1 bar. The air warms it from about -19 to 15 °C: just right for water.", mars: "Mars: only 0.01 bar. Too thin to keep it warm or to keep water liquid for long." },
    names3: { venus: "Venus", earth: "Earth", mars: "Mars" },
    pickTitle: "What does life need?",
    pickHint: "Choose the three things life as we know it needs.",
    pickNames: { water: "Liquid water", blocks: "Chemical building blocks", energy: "A source of energy", gold: "Gold", moon: "A big moon", oxygen: "Oxygen in the air" },
    pickRight: "Right: liquid water, chemical building blocks and a source of energy (NASA).",
    pickWrong: (n) => `${n} of 3 right. Try again.`,
    pickOxygen: "Oxygen in the air is not on NASA's list: water, building blocks and energy.",
    pickAgain: "Again",
    lifeTitle: "How hot can life be?",
    lifeHint: "A thermometer from 0 to 450 °C. Tap a mark.",
    marks: { ice: "0 °C: water freezes", amoeba: "63 °C: an amoeba still divides (NASA 2026), a record for life with a cell nucleus", boil: "100 °C: water boils at sea level", vent: "over 400 °C: water at deep-sea vents (NOAA); it stays liquid under the great pressure", venus: "464 °C: the surface of Venus" },
    candTitle: "The nearest candidates",
    candHint: "Planets of the map that would be 180 to 310 K without air and are at most 1.6 times as big as the Earth. A first choice, no proof of anything.",
    ly: (v) => `${v} ly`,
    gasTitle: "Gas detective",
    gasHint: "A telescope finds gases in the air of a planet. Choose which ones.",
    gasNames: { o2: "Oxygen", co2: "Carbon dioxide", ch4: "Methane" },
    gas: { none: "Nothing found yet.", one: "One gas alone is a weak hint: it can also form without life.", all: "All three together would be a strong hint of possible life. Still no proof: the question is open." },
  },
  de: {
    nf: "de",
    loading: "Die NASA-Tabelle wird geladen …",
    truth: { title: "Stimmt das?", yes: "Stimmt", no: "Stimmt nicht", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
    source: "Zahlen: das Exoplanet Archive der NASA, die Tabelle dieser Karte (Oktober 2026).",
    calc: "Berechnet wie in der Karte: ohne Luft, mit einer erdähnlichen Rückstrahlung von 30 %.",
    au: (v) => `${v} AE`,
    goldTitle: "Zu heiß, zu kalt, genau richtig",
    goldHint: "Schieb den Planeten von einem Stern wie der Sonne weg. Darüber seine Temperatur ohne Luft.",
    gold: { hot: "Zu heiß: Wasser würde verdampfen.", fit: "In der Zone: Flüssiges Wasser könnte möglich sein.", cold: "Zu kalt: Wasser würde gefrieren." },
    goldAt: (au, c) => `${au} AE vom Stern: etwa ${c} °C ohne Luft.`,
    earthNote: "Die Erde (1 AE) hätte ohne Luft etwa -19 °C; ihre Luft hält sie wärmer.",
    zoneTitle: "Jeder Stern hat seine eigene Zone",
    zoneHint: "Das grüne Band ist dort, wo ein Planet ohne Luft 37 bis -93 °C hätte (die Regel der Karte). Wähle einen Stern; der Maßstab ändert sich mit.",
    zoneCard: (name, t, r, inner, outer) => [`${name}: ${t} K, Radius ${r} × die Sonne.`, `Zone von ${inner} bis ${outer} AE.`],
    sunName: "Die Sonne",
    waterTitle: "Eis, Wasser, Dampf",
    waterHint: "Wasser beim Luftdruck auf Meereshöhe. Verschieb die Temperatur.",
    water: { ice: "Eis: fest.", liquid: "Flüssiges Wasser: Das braucht Leben, wie wir es kennen.", steam: "Dampf: ein Gas." },
    atmosTitle: "Was die Luft ausmacht",
    atmosHint: "Grau: berechnet ohne Luft. Farbig: im Mittel gemessen (NASA). Der Unterschied ist das, was die Luft ausmacht.",
    without: "ohne Luft",
    measured: "gemessen",
    atmosCard: { venus: "Venus: 92 bar, vor allem Kohlendioxid, halten die Wärme fest. Die NASA nennt im Mittel 464 °C (eine andere NASA-Seite: 467 °C).", earth: "Erde: 1 bar. Die Luft wärmt sie von etwa -19 auf 15 °C: genau richtig für Wasser.", mars: "Mars: nur 0,01 bar. Zu dünn, um ihn zu wärmen oder Wasser lange flüssig zu halten." },
    names3: { venus: "Venus", earth: "Erde", mars: "Mars" },
    pickTitle: "Was braucht Leben?",
    pickHint: "Wähle die drei Dinge, die Leben, wie wir es kennen, braucht.",
    pickNames: { water: "Flüssiges Wasser", blocks: "Chemische Bausteine", energy: "Eine Energiequelle", gold: "Gold", moon: "Ein großer Mond", oxygen: "Sauerstoff in der Luft" },
    pickRight: "Richtig: flüssiges Wasser, chemische Bausteine und eine Energiequelle (NASA).",
    pickWrong: (n) => `${n} von 3 richtig. Versuch es nochmal.`,
    pickOxygen: "Sauerstoff in der Luft steht nicht auf der Liste der NASA: Wasser, Bausteine und Energie.",
    pickAgain: "Nochmal",
    lifeTitle: "Wie heiß kann Leben sein?",
    lifeHint: "Ein Thermometer von 0 bis 450 °C. Tippe eine Marke an.",
    marks: { ice: "0 °C: Wasser gefriert", amoeba: "63 °C: Eine Amöbe teilt sich noch (NASA 2026), ein Rekord für Lebewesen mit Zellkern", boil: "100 °C: Wasser kocht auf Meereshöhe", vent: "über 400 °C: Wasser an Tiefseequellen (NOAA); unter dem großen Druck bleibt es flüssig", venus: "464 °C: die Oberfläche der Venus" },
    candTitle: "Die nächsten Kandidaten",
    candHint: "Planeten der Karte, die ohne Luft 180 bis 310 K hätten und höchstens 1,6-mal so groß wie die Erde sind. Eine erste Auswahl, kein Beweis für irgendetwas.",
    ly: (v) => `${v} Lj`,
    gasTitle: "Gas-Detektiv",
    gasHint: "Ein Teleskop findet Gase in der Luft eines Planeten. Wähle, welche.",
    gasNames: { o2: "Sauerstoff", co2: "Kohlendioxid", ch4: "Methan" },
    gas: { none: "Noch nichts gefunden.", one: "Ein Gas allein ist ein schwacher Hinweis: Es kann auch ohne Leben entstehen.", all: "Alle drei zusammen wären ein starker Hinweis auf mögliches Leben. Trotzdem kein Beweis: Die Frage ist offen." },
  },
  ja: {
    nf: "ja",
    loading: "NASAの表を読み込んでいます …",
    truth: { title: "正しい？まちがい？", yes: "正しい", no: "まちがい", right: "正解！", wrong: "不正解。", next: "次へ", done: (n, all) => `${all}問中${n}問正解。`, again: "最初から" },
    guess: { title: "まず予想して、それから確かめよう", ask: "予想する", next: "次の質問", again: "もう一度予想する", verdict: { tight: "ほぼぴったり！", near: "おしい。", far: "大きく外れ。" }, score: (n, all) => `${all}問中${n}問で近い答えでした。` },
    source: "数値：NASA系外惑星アーカイブ、この地図の表（2026年10月）。",
    calc: "地図と同じ計算です。大気なし、地球と同じような反射率30 %。",
    au: (v) => `${v} au`,
    goldTitle: "熱すぎ、寒すぎ、ちょうどいい",
    goldHint: "太陽のような恒星から惑星を離してみよう。上に大気なしの温度が出ます。",
    gold: { hot: "熱すぎる：水は蒸発してしまいます。", fit: "ゾーンの中：液体の水がありうるかもしれません。", cold: "寒すぎる：水は凍ってしまいます。" },
    goldAt: (au, c) => `恒星から${au} au：大気なしで約${c} °C。`,
    earthNote: "地球（1 au）は大気がなければ約-19 °Cです。大気が地球を暖かく保っています。",
    zoneTitle: "どの恒星にも自分のゾーンがある",
    zoneHint: "緑の帯は、惑星が大気なしで37から-93 °Cになる場所です（この地図の決まり）。恒星を選ぼう。縮尺も一緒に変わります。",
    zoneCard: (name, t, r, inner, outer) => [`${name}：${t} K、半径は太陽の${r}倍。`, `ゾーンは${inner}から${outer} au。`],
    sunName: "太陽",
    waterTitle: "氷、水、水蒸気",
    waterHint: "海面の気圧での水です。温度を動かそう。",
    water: { ice: "氷：固体。", liquid: "液体の水：私たちの知る生命に必要なもの。", steam: "水蒸気：気体。" },
    atmosTitle: "大気のはたらき",
    atmosHint: "灰色：大気なしで計算した値。色つき：平均の測定値（NASA）。その差が大気のはたらきです。",
    without: "大気なし",
    measured: "測定値",
    atmosCard: { venus: "金星：主に二酸化炭素の92気圧の大気が熱を閉じ込めます。NASAは平均464 °Cとしています（NASAの別のページでは467 °C）。", earth: "地球：1気圧。大気が地球を約-19 °Cから15 °Cに暖めます。水にちょうどいい温度です。", mars: "火星：わずか0.01気圧。薄すぎて、暖めることも水を長く液体に保つこともできません。" },
    names3: { venus: "金星", earth: "地球", mars: "火星" },
    pickTitle: "生命には何が必要？",
    pickHint: "私たちの知る生命に必要な3つのものを選ぼう。",
    pickNames: { water: "液体の水", blocks: "化学的な材料", energy: "エネルギー源", gold: "金", moon: "大きな衛星", oxygen: "大気中の酸素" },
    pickRight: "正解：液体の水、化学的な材料、エネルギー源です（NASA）。",
    pickWrong: (n) => `3つ中${n}つ正解。もう一度。`,
    pickOxygen: "大気中の酸素はNASAのリストにはありません。水、材料、エネルギーです。",
    pickAgain: "もう一度",
    lifeTitle: "生命はどこまで熱さに耐えられる？",
    lifeHint: "0から450 °Cまでの温度計です。印をタップしよう。",
    marks: { ice: "0 °C：水が凍る", amoeba: "63 °C：アメーバがまだ分裂する（NASA 2026）。細胞核を持つ生物の記録", boil: "100 °C：海面で水が沸騰する", vent: "400 °C以上：深海の熱水噴出孔の水（NOAA）。大きな圧力で液体のまま", venus: "464 °C：金星の表面" },
    candTitle: "最も近い候補",
    candHint: "大気なしで180から310 Kになり、大きさが地球の1.6倍までの、この地図の惑星です。最初の選別であって、何かの証拠ではありません。",
    ly: (v) => `${v}光年`,
    gasTitle: "ガス探偵",
    gasHint: "望遠鏡が惑星の大気にあるガスを見つけます。どれか選ぼう。",
    gasNames: { o2: "酸素", co2: "二酸化炭素", ch4: "メタン" },
    gas: { none: "まだ何も見つかっていません。", one: "1つのガスだけでは弱い手がかりです。生命がなくてもできることがあります。", all: "3つそろえば、生命がいるかもしれない強い手がかりになります。それでも証拠ではありません。問いはまだ開かれています。" },
  },
  bg: {
    nf: "bg",
    loading: "Таблицата на НАСА се зарежда …",
    truth: { title: "Вярно или невярно?", yes: "Вярно", no: "Невярно", right: "Правилно!", wrong: "Не е правилно.", next: "Напред", done: (n, all) => `${n} от ${all} правилни.`, again: "Отначало" },
    guess: { title: "Първо познай, после разбери", ask: "Познай", next: "Следващ въпрос", again: "Познай отново", verdict: { tight: "Почти точно!", near: "Близо.", far: "Далеч." }, score: (n, all) => `Беше близо при ${n} от ${all}.` },
    source: "Числа: архивът за екзопланети на НАСА, таблицата на тази карта (октомври 2026 г.).",
    calc: "Изчислено както в картата: без въздух, с отражение като на Земята от 30 %.",
    au: (v) => `${v} AU`,
    goldTitle: "Твърде горещо, твърде студено, точно както трябва",
    goldHint: "Отдалечи планетата от звезда като Слънцето. Над нея е температурата ѝ без въздух.",
    gold: { hot: "Твърде горещо: водата би се изпарила.", fit: "В зоната: течна вода би могла да е възможна.", cold: "Твърде студено: водата би замръзнала." },
    goldAt: (au, c) => `${au} AU от звездата: около ${c} °C без въздух.`,
    earthNote: "Земята (1 AU) би имала около -19 °C без въздух; въздухът ѝ я държи по-топла.",
    zoneTitle: "Всяка звезда има своя зона",
    zoneHint: "Зелената ивица е там, където планета би имала от 37 до -93 °C без въздух (правилото на картата). Избери звезда; мащабът се променя с нея.",
    zoneCard: (name, t, r, inner, outer) => [`${name}: ${t} K, радиус ${r} × Слънцето.`, `Зона от ${inner} до ${outer} AU.`],
    sunName: "Слънцето",
    waterTitle: "Лед, вода, пара",
    waterHint: "Вода при налягането на въздуха на морското равнище. Промени температурата.",
    water: { ice: "Лед: твърд.", liquid: "Течна вода: това, от което се нуждае животът, какъвто го познаваме.", steam: "Пара: газ." },
    atmosTitle: "Какво прави въздухът",
    atmosHint: "Сиво: изчислено без въздух. Цветно: средно измерено (НАСА). Разликата е това, което прави въздухът.",
    without: "без въздух",
    measured: "измерено",
    atmosCard: { venus: "Венера: 92 bar, предимно въглероден диоксид, задържат топлината. НАСА дава средно 464 °C (друга страница на НАСА: 467 °C).", earth: "Земя: 1 bar. Въздухът я затопля от около -19 до 15 °C: точно както трябва за водата.", mars: "Марс: само 0,01 bar. Твърде рядък, за да го затопли или да държи водата течна дълго." },
    names3: { venus: "Венера", earth: "Земя", mars: "Марс" },
    pickTitle: "От какво се нуждае животът?",
    pickHint: "Избери трите неща, от които се нуждае животът, какъвто го познаваме.",
    pickNames: { water: "Течна вода", blocks: "Химични градивни елементи", energy: "Източник на енергия", gold: "Злато", moon: "Голяма луна", oxygen: "Кислород във въздуха" },
    pickRight: "Правилно: течна вода, химични градивни елементи и източник на енергия (НАСА).",
    pickWrong: (n) => `${n} от 3 правилни. Опитай пак.`,
    pickOxygen: "Кислородът във въздуха не е в списъка на НАСА: вода, градивни елементи и енергия.",
    pickAgain: "Отново",
    lifeTitle: "Колко горещо може да понесе животът?",
    lifeHint: "Термометър от 0 до 450 °C. Докосни знак.",
    marks: { ice: "0 °C: водата замръзва", amoeba: "63 °C: една амеба още се дели (НАСА 2026), рекорд за живот с клетъчно ядро", boil: "100 °C: водата кипи на морското равнище", vent: "над 400 °C: вода при дълбоководни извори (NOAA); остава течна под голямото налягане", venus: "464 °C: повърхността на Венера" },
    candTitle: "Най-близките кандидати",
    candHint: "Планети от картата, които без въздух биха имали 180 до 310 K и са най-много 1,6 пъти по-големи от Земята. Първи подбор, а не доказателство за нещо.",
    ly: (v) => `${v} св. г.`,
    gasTitle: "Газов детектив",
    gasHint: "Телескоп открива газове във въздуха на планета. Избери кои.",
    gasNames: { o2: "Кислород", co2: "Въглероден диоксид", ch4: "Метан" },
    gas: { none: "Още нищо не е открито.", one: "Само един газ е слаб намек: може да се образува и без живот.", all: "И трите заедно биха били силен намек за възможен живот. Пак не е доказателство: въпросът е отворен." },
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en;
const isDe = (lang) => lang === "de";
const num = (tx, v, d = 0) => v.toLocaleString(tx.nf, { maximumFractionDigits: d });
const W = 320;
const guesses = (tx, items) => guessGame({ text: tx.guess, items });
function slider(min, max, value, labelText) {
  const s = el("input");
  s.type = "range";
  s.min = String(min);
  s.max = String(max);
  s.value = String(value);
  s.className = "sun-slider";
  s.setAttribute("aria-label", labelText);
  return s;
}
const VERDICT_COLOUR = { hot: "#ff7a4a", fit: "#5be3a0", cold: "#9fd0ff" };

const TRUTHS = {
  habWhat: {
    en: [
      ["A planet in the habitable zone surely has life.", false, "No: the zone only says liquid water could be possible on its surface."],
      ["Liquid water is essential for life as we know it.", true, "Yes, after NASA."],
      ["Size, air and a quiet star matter too.", true, "Yes: the zone is only a first choice (NASA)."],
    ],
    de: [
      ["Ein Planet in der bewohnbaren Zone hat sicher Leben.", false, "Nein: Die Zone sagt nur, dass auf seiner Oberfläche flüssiges Wasser möglich sein könnte."],
      ["Flüssiges Wasser ist für Leben, wie wir es kennen, unverzichtbar.", true, "Ja, nach der NASA."],
      ["Auch Größe, Luft und ein ruhiger Stern zählen.", true, "Ja: Die Zone ist nur eine erste Auswahl (NASA)."],
    ],
    ja: [
      ["ハビタブルゾーンにある惑星には必ず生命がいる。", false, "いいえ：ゾーンが示すのは、表面に液体の水がありうるかもしれないということだけです。"],
      ["液体の水は、私たちの知る生命に欠かせない。", true, "はい、NASAによれば。"],
      ["大きさ、大気、穏やかな恒星も大切だ。", true, "はい：ゾーンは最初の選別にすぎません（NASA）。"],
    ],
    bg: [
      ["Планета в обитаемата зона със сигурност има живот.", false, "Не: зоната казва само, че на повърхността ѝ би могла да има течна вода."],
      ["Течната вода е необходима за живота, какъвто го познаваме.", true, "Да, според НАСА."],
      ["Размерът, въздухът и спокойната звезда също имат значение.", true, "Да: зоната е само първи подбор (НАСА)."],
    ],
  },
  habWater: {
    en: [
      ["Oceans can only exist on the surface.", false, "No: Europa and Enceladus probably hide oceans under ice."],
      ["Enceladus throws water vapour and ice grains into space.", true, "Yes: from fountains over its inner ocean."],
      ["Up to 60 % of an adult's body is water.", true, "Yes."],
    ],
    de: [
      ["Ozeane gibt es nur an der Oberfläche.", false, "Nein: Europa und Enceladus verbergen wahrscheinlich Ozeane unter Eis."],
      ["Enceladus schleudert Wasserdampf und Eisteilchen ins All.", true, "Ja: aus Fontänen über seinem inneren Ozean."],
      ["Bis zu 60 % des Körpers eines Erwachsenen sind Wasser.", true, "Ja."],
    ],
    ja: [
      ["海は表面にしか存在できない。", false, "いいえ：エウロパとエンケラドゥスはおそらく氷の下に海を隠しています。"],
      ["エンケラドゥスは水蒸気と氷の粒を宇宙に噴き出している。", true, "はい：内部の海の上にある噴出口からです。"],
      ["大人の体の最大60 %は水だ。", true, "はい。"],
    ],
    bg: [
      ["Океани може да има само на повърхността.", false, "Не: Европа и Енцелад вероятно крият океани под леда."],
      ["Енцелад изхвърля водна пара и ледени зрънца в космоса.", true, "Да: от фонтани над вътрешния си океан."],
      ["До 60 % от тялото на възрастен човек е вода.", true, "Да."],
    ],
  },
  habIngredients: {
    en: [
      ["Curiosity found life on Mars.", false, "No: it found organic molecules. They can also form without life."],
      ["The rock with the molecules is about three billion years old.", true, "Yes: the bed of a former lake in Gale Crater."],
    ],
    de: [
      ["Curiosity hat Leben auf dem Mars gefunden.", false, "Nein: Er fand organische Moleküle. Die können auch ohne Leben entstehen."],
      ["Das Gestein mit den Molekülen ist etwa drei Milliarden Jahre alt.", true, "Ja: der Boden eines früheren Sees im Gale-Krater."],
    ],
    ja: [
      ["キュリオシティは火星で生命を見つけた。", false, "いいえ：見つけたのは有機分子です。有機分子は生命がなくてもできることがあります。"],
      ["その分子が見つかった岩は約30億年前のものだ。", true, "はい：ゲール・クレーターにあったかつての湖の底です。"],
    ],
    bg: [
      ["Кюриосити откри живот на Марс.", false, "Не: откри органични молекули. Те могат да се образуват и без живот."],
      ["Скалата с молекулите е на около три милиарда години.", true, "Да: дъното на някогашно езеро в кратера Гейл."],
    ],
  },
  habExtreme: {
    en: [
      ["All life needs sunlight.", false, "No: at deep-sea vents bacteria get their energy from chemical reactions, mostly without sunlight (NOAA)."],
      ["Life that lives at the limits is called extremophile.", true, "Yes: at extreme heat, acid or radiation."],
      ["Giant tube worms at the vents grow very slowly.", false, "No: faster than any other invertebrate in the sea (NOAA)."],
    ],
    de: [
      ["Alles Leben braucht Sonnenlicht.", false, "Nein: An Tiefseequellen gewinnen Bakterien Energie aus chemischen Reaktionen, meist ohne Sonnenlicht (NOAA)."],
      ["Lebewesen an den Grenzen des Bewohnbaren heißen Extremophile.", true, "Ja: bei extremer Hitze, Säure oder Strahlung."],
      ["Riesenröhrenwürmer an den Quellen wachsen sehr langsam.", false, "Nein: schneller als alle anderen wirbellosen Meerestiere (NOAA)."],
    ],
    ja: [
      ["すべての生命には日光が必要だ。", false, "いいえ：深海の熱水噴出孔では、細菌がほとんど日光なしに化学反応からエネルギーを得ています（NOAA）。"],
      ["限界の環境で生きる生物は極限環境生物と呼ばれる。", true, "はい：極端な熱、酸、放射線の中で。"],
      ["噴出孔のジャイアントチューブワームはとてもゆっくり育つ。", false, "いいえ：海のほかのどの無脊椎動物よりも速く育ちます（NOAA）。"],
    ],
    bg: [
      ["Целият живот се нуждае от слънчева светлина.", false, "Не: при дълбоководните извори бактериите получават енергия от химични реакции, предимно без слънчева светлина (NOAA)."],
      ["Живот, който живее на границите, се нарича екстремофилен.", true, "Да: при силна топлина, киселина или радиация."],
      ["Гигантските тръбести червеи при изворите растат много бавно.", false, "Не: по-бързо от всички други безгръбначни в морето (NOAA)."],
    ],
  },
};
const truth = (step, lang, tx) => truthGame(TRUTHS[step][lang] ?? TRUTHS[step].en, tx.truth);

// ---- 1. what does habitable mean?
function goldPart(tx) {
  const p = part(tx.goldTitle, tx.goldHint);
  const s = slider(0, 1000, 500, tx.goldTitle);
  const out = el("p", "sun-count");
  const note = el("p", "");
  // 0.2 to 3 AU on a scale that doubles its steps
  const auOf = () => 0.2 * Math.pow(3 / 0.2, Number(s.value) / 1000);
  const zone = zoneOf(SUN);
  const xOf = (au) => 20 + (Math.log(au / 0.2) / Math.log(3 / 0.2)) * (W - 40);
  const canvas = stage(W, 118, tx.goldTitle, (ctx) => {
    ctx.fillStyle = "rgba(91, 227, 160, 0.18)";
    ctx.fillRect(xOf(zone.inner), 20, xOf(zone.outer) - xOf(zone.inner), 60);
    disc(ctx, 10, 50, 14, "#ffd25a", 10);
    const au = auOf();
    const k = tempAt(SUN, au);
    const v = verdictOf(k);
    disc(ctx, xOf(au), 50, 6, VERDICT_COLOUR[v]);
    label(ctx, `${num(tx, C(k))} °C`, xOf(au), 36);
    ["venus", "earth", "mars"].forEach((id, i) => {
      const x = xOf(ROCKY3[id].au);
      ctx.fillStyle = "#8aa2c8";
      ctx.fillRect(x - 0.5, 82, 1, 6);
      label(ctx, tx.names3[id], x, i === 1 ? 112 : 99, "center", "#8aa2c8");
    });
  });
  const update = () => {
    const au = auOf();
    const k = tempAt(SUN, au);
    out.textContent = tx.gold[verdictOf(k)];
    note.textContent = tx.goldAt(num(tx, au, 2), num(tx, C(k)));
  };
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, out, note, el("p", "hint", `${tx.earthNote} ${tx.calc}`));
  return p;
}
export function habWhatWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    goldPart(tx),
    truth("habWhat", lang, tx),
    guesses(tx, [
      { id: "earthBare", question: L4({ de: "Wie kalt wäre die Erde ohne ihre Luft, in °C (berechnet)?", en: "How cold would the Earth be without its air, in °C (calculated)?", ja: "大気がなければ地球はどれくらい寒い？（計算値、°C）", bg: "Колко студена би била Земята без въздуха си, в °C (изчислено)?" }), min: -100, max: 50, real: -19, tight: 0.2, near: 0.6, show: (v) => `${v} °C`, realText: L4({ de: "Etwa -19 °C. Gemessen sind es im Mittel 15 °C (NASA): Die Luft macht den Unterschied.", en: "About -19 °C. Measured on average: 15 °C (NASA). The air makes the difference.", ja: "約-19 °C。平均の測定値は15 °C（NASA）。その差は大気によるものです。", bg: "Около -19 °C. Средно измерено: 15 °C (НАСА). Въздухът прави разликата." }) },
      { id: "candidates", question: L4({ de: "Wie viele Planeten der Karte erfüllen die Regel für Kandidaten?", en: "How many planets of the map meet the rule for candidates?", ja: "この地図の惑星のうち、候補の条件を満たすのはいくつ？", bg: "Колко планети от картата отговарят на правилото за кандидати?" }), min: 1, max: 1000, log: true, real: 36, tight: 0.1, near: 0.4, show: (v) => num(tx, v), realText: L4({ de: "36 von 6.423: Kandidaten, keine bewohnten Welten.", en: "36 of 6,423: candidates, not inhabited worlds.", ja: "6,423個中36個：候補であって、生命のいる世界ではありません。", bg: "36 от 6423: кандидати, а не обитавани светове." }) },
    ])
  );
  return root;
}

// ---- 2. the habitable zone
const ZONE_STARS = ["sun", "Kepler-442", "TOI-700", "TRAPPIST-1"];
function zonePart(tx) {
  const p = part(tx.zoneTitle, tx.zoneHint);
  const wait = el("p", "hint", tx.loading);
  p.append(wait);
  loadTable().then((stars) => {
    wait.remove();
    const byName = Object.fromEntries(stars.map((s) => [s.hostname, s]));
    const pick = { sun: { ...SUN, hostname: tx.sunName, planets: [] } };
    for (const n of ZONE_STARS.slice(1)) pick[n] = byName[n];
    let chosen = "sun";
    const canvas = stage(W, 140, tx.zoneTitle, (ctx) => {
      const star = pick[chosen];
      const z = zoneOf(star);
      const far = z.outer * 1.25;
      const xOf = (au) => 24 + (au / far) * (W - 40);
      ctx.fillStyle = "rgba(91, 227, 160, 0.25)";
      ctx.fillRect(xOf(z.inner), 20, xOf(z.outer) - xOf(z.inner), 80);
      const colour = star.st_teff > 5200 ? "#ffe6a0" : star.st_teff > 3900 ? "#ffb35c" : "#ff5a3a";
      disc(ctx, 14, 60, 10, colour, 8);
      const planets = chosen === "sun" ? [["⊕", 1], ["♀", ROCKY3.venus.au], ["♂", ROCKY3.mars.au]] : star.planets.map((q) => [q.pl_name.split(" ").pop(), q.pl_orbsmax]);
      planets.forEach(([n, au], i) => {
        if (!au || au > far) return;
        disc(ctx, xOf(au), 60, 3.5, "#cdd6e8");
        label(ctx, n, xOf(au), i % 2 ? 80 : 48);
      });
      label(ctx, tx.au(num(tx, far, far < 0.5 ? 3 : 2)), W - 16, 128, "right", "#8aa2c8");
      label(ctx, "0", 24, 128, "left", "#8aa2c8");
    });
    const card = el("div", "sun-card");
    const names = Object.fromEntries(ZONE_STARS.map((n) => [n, pick[n].hostname]));
    const colours = { sun: "#ffe6a0", "Kepler-442": "#ffb35c", "TOI-700": "#ff7a4a", "TRAPPIST-1": "#ff5a3a" };
    const { row, set } = chips(ZONE_STARS, names, colours, (id) => {
      chosen = id;
      const s = pick[id];
      const z = zoneOf(s);
      const d = z.inner < 0.1 ? 3 : 2;
      card.replaceChildren(...tx.zoneCard(s.hostname, num(tx, s.st_teff), num(tx, s.st_rad, 3), num(tx, z.inner, d), num(tx, z.outer, d)).map((l) => el("p", "", l)), el("p", "hint", `${tx.calc} ${id === "sun" ? "" : tx.source}`));
    });
    set("sun");
    p.append(row, canvas, card);
  });
  return p;
}
export function habZoneWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    zonePart(tx),
    guesses(tx, [
      { id: "toi700d", question: L4({ de: "Wie viele Tage dauert ein Jahr auf TOI-700 d?", en: "How many days does a year on TOI-700 d last?", ja: "TOI-700 dの1年は何日？", bg: "Колко дни трае една година на TOI-700 d?" }), min: 1, max: 1000, log: true, step: 0.1, real: 37.4, tight: 0.08, near: 0.35, show: (v) => (L4({ de: `${num(tx, v, 1)} Tage`, en: `${num(tx, v, 1)} days`, ja: `${num(tx, v, 1)}日`, bg: `${num(tx, v, 1)} дни` })), realText: L4({ de: "37,4 Tage: Um einen kleinen Stern liegt die Zone nah.", en: "37.4 days: round a small star the zone lies close.", ja: "37.4日：小さな恒星のまわりでは、ゾーンは近くにあります。", bg: "37,4 дни: около малка звезда зоната е близо." }) },
      { id: "trappistZone", question: L4({ de: "Wie viel Prozent des Abstands Erde–Sonne ist der äußere Rand der Zone von TRAPPIST-1?", en: "What share of the Earth–Sun distance, in per cent, is the outer edge of TRAPPIST-1's zone?", ja: "TRAPPIST-1のゾーンの外側の端は、地球と太陽の距離の何パーセント？", bg: "Колко процента от разстоянието Земя–Слънце е външният край на зоната на TRAPPIST-1?" }), min: 1, max: 100, real: 5, tight: 0.15, near: 0.5, show: (v) => `${v} %`, realText: L4({ de: "Nur etwa 5 % (0,05 AE, berechnet wie in der Karte).", en: "Only about 5 % (0.05 AU, calculated as in the map).", ja: "わずか約5 %（0.05 au、地図と同じ計算）。", bg: "Само около 5 % (0,05 AU, изчислено както в картата)." }) },
    ])
  );
  return root;
}

// ---- 3. liquid water
function waterPart(tx) {
  const p = part(tx.waterTitle, tx.waterHint);
  const s = slider(-50, 150, 20, tx.waterTitle);
  const out = el("p", "sun-count");
  let t = 20;
  const canvas = stage(W, 120, tx.waterTitle, (ctx, time) => {
    const state = waterState(t);
    ctx.fillStyle = "rgba(138, 162, 200, 0.4)";
    ctx.fillRect(110, 20, 100, 85);
    if (state === "ice") {
      ctx.fillStyle = "#cfe8ff";
      ctx.fillRect(114, 45, 92, 56);
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.strokeRect(130, 55, 25, 20);
      ctx.strokeRect(165, 70, 25, 20);
    } else if (state === "liquid") {
      ctx.fillStyle = "#3f8cff";
      const wave = still() ? 0 : Math.sin(time * 3) * 2;
      ctx.fillRect(114, 50 + wave, 92, 51 - wave);
    } else {
      ctx.fillStyle = "rgba(220, 230, 255, 0.5)";
      for (let i = 0; i < 9; i++) {
        const y = 100 - (((still() ? 0.5 : time * 0.5) + i / 9) % 1) * 80;
        disc(ctx, 125 + ((i * 37) % 80), y, 6, "rgba(220, 230, 255, 0.45)");
      }
    }
    label(ctx, `${t} °C`, 255, 65, "left");
  });
  const update = () => {
    t = Number(s.value);
    out.textContent = tx.water[waterState(t)];
  };
  s.addEventListener("input", update);
  update();
  p.append(canvas, s, out);
  return p;
}
export function habWaterWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    waterPart(tx),
    truth("habWater", lang, tx),
    guesses(tx, [
      { id: "bodyWater", question: L4({ de: "Wie viel Prozent des Körpers eines Erwachsenen sind höchstens Wasser?", en: "Up to what share of an adult's body, in per cent, is water?", ja: "大人の体の最大何パーセントが水？", bg: "До колко процента от тялото на възрастен човек е вода?" }), min: 1, max: 100, real: 60, tight: 0.08, near: 0.25, show: (v) => `${v} %`, realText: L4({ de: "Bis zu 60 %.", en: "Up to 60 %.", ja: "最大60 %。", bg: "До 60 %." }) },
    ])
  );
  return root;
}

// ---- 4. atmospheres: calculated without air against measured
function atmosPart(tx) {
  const p = part(tx.atmosTitle, tx.atmosHint);
  const ids = ["venus", "earth", "mars"];
  const colours = { venus: "#e8c27a", earth: "#5b9bff", mars: "#d9774a" };
  let chosen = "venus";
  const canvas = stage(W, 200, tx.atmosTitle, (ctx) => {
    const y0 = 150; // 0 °C
    const k = 120 / 470; // pixels per °C
    ctx.strokeStyle = "rgba(138, 162, 200, 0.5)";
    ctx.beginPath();
    ctx.moveTo(10, y0);
    ctx.lineTo(W - 10, y0);
    ctx.stroke();
    label(ctx, "0 °C", 12, y0 - 4, "left", "#8aa2c8");
    ids.forEach((id, i) => {
      const x = 50 + i * 95;
      const bare = C(tempAt(SUN, ROCKY3[id].au));
      const real = ROCKY3[id].measured;
      ctx.fillStyle = "rgba(160, 170, 185, 0.55)";
      ctx.fillRect(x, Math.min(y0, y0 - bare * k), 22, Math.max(2, Math.abs(bare * k)));
      ctx.fillStyle = colours[id];
      ctx.fillRect(x + 26, Math.min(y0, y0 - real * k), 22, Math.max(2, Math.abs(real * k)));
      label(ctx, `${bare}°`, x + 11, bare >= 0 ? y0 - bare * k - 4 : y0 - bare * k + 12, "center", "#c3cad6");
      label(ctx, `${real}°`, x + 37, real >= 0 ? y0 - real * k - 4 : y0 - real * k + 12);
      label(ctx, tx.names3[id], x + 24, 194, "center", id === chosen ? "#ffffff" : "#8aa2c8");
    });
  });
  const card = el("div", "sun-card");
  const { row, set } = chips(ids, tx.names3, colours, (id) => {
    chosen = id;
    card.replaceChildren(el("p", "", tx.atmosCard[id]));
  });
  set("venus");
  p.append(canvas, row, card, el("p", "hint", tx.calc));
  return p;
}
export function habAtmosWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    atmosPart(tx),
    guesses(tx, [
      { id: "venusHot", question: L4({ de: "Wie heiß ist die Oberfläche der Venus im Mittel, in °C?", en: "How hot is the surface of Venus on average, in °C?", ja: "金星の表面は平均何°C？", bg: "Колко е гореща повърхността на Венера средно, в °C?" }), min: 0, max: 1000, step: 1, real: 464, tight: 0.06, near: 0.25, show: (v) => `${v} °C`, realText: L4({ de: "Etwa 464 °C (NASA-Faktenblatt; die Venus-Seite der NASA nennt 467 °C): heiß genug, um Blei zu schmelzen.", en: "About 464 °C (NASA fact sheet; NASA's Venus page says 467 °C): hot enough to melt lead.", ja: "約464 °C（NASAファクトシート。NASAの金星のページでは467 °C）：鉛が溶けるほどの熱さです。", bg: "Около 464 °C (справочник на НАСА; страницата на НАСА за Венера казва 467 °C): достатъчно горещо, за да се стопи олово." }) },
      { id: "venusBar", question: L4({ de: "Wie viel stärker als auf der Erde drückt die Luft auf der Venus?", en: "How many times as strongly as on Earth does the air press on Venus?", ja: "金星の大気は地球の何倍の強さで押している？", bg: "Колко пъти по-силно от Земята натиска въздухът на Венера?" }), min: 1, max: 1000, log: true, real: 92, tight: 0.1, near: 0.4, show: (v) => `${num(tx, v)} ×`, realText: L4({ de: "92-mal (NASA).", en: "92 times (NASA).", ja: "92倍（NASA）。", bg: "92 пъти (НАСА)." }) },
      { id: "marsBar", question: L4({ de: "Wie viel Prozent des Luftdrucks der Erde hat der Mars?", en: "What share of the Earth's air pressure, in per cent, does Mars have?", ja: "火星の気圧は地球の何パーセント？", bg: "Колко процента от налягането на въздуха на Земята има Марс?" }), min: 0.01, max: 100, log: true, step: 0.01, real: 1, tight: 0.15, near: 0.5, show: (v) => `${num(tx, v, 2)} %`, realText: L4({ de: "Etwa 1 % (0,01 bar, NASA).", en: "About 1 % (0.01 bar, NASA).", ja: "約1 %（0.01気圧、NASA）。", bg: "Около 1 % (0,01 bar, НАСА)." }) },
    ])
  );
  return root;
}

// ---- 5. the ingredients
function pickPart(tx) {
  const p = part(tx.pickTitle, tx.pickHint);
  const ids = ["water", "gold", "blocks", "oxygen", "energy", "moon"];
  const right = new Set(["water", "blocks", "energy"]);
  const box = el("div", "sun-stage");
  p.append(box);
  const show = () => {
    box.replaceChildren();
    const chosen = new Set();
    const grid = el("div", "sun-layers");
    const answer = el("div", "");
    for (const id of ids) {
      const b = button("sun-layer", tx.pickNames[id], () => {
        if (chosen.has(id)) chosen.delete(id);
        else if (chosen.size < 3) chosen.add(id);
        for (const c of grid.children) {
          const on = chosen.has(c.dataset.id);
          c.classList.toggle("on", on);
          c.setAttribute("aria-pressed", String(on));
        }
        answer.replaceChildren();
        if (chosen.size === 3) {
          const n = [...chosen].filter((c) => right.has(c)).length;
          const a = el("div", `sun-answer ${n === 3 ? "tight" : "far"}`);
          a.setAttribute("role", "status");
          a.append(el("strong", "", n === 3 ? tx.pickRight : tx.pickWrong(n)));
          if (chosen.has("oxygen")) a.append(` ${tx.pickOxygen}`);
          answer.append(a, button("uni-link", tx.pickAgain, show));
        }
      });
      b.dataset.id = id;
      b.style.setProperty("--c", "#5be3a0");
      grid.append(b);
    }
    box.append(grid, answer);
  };
  show();
  return p;
}
export function habIngredientsWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    pickPart(tx),
    truth("habIngredients", lang, tx),
    guesses(tx, [
      { id: "galeAge", question: L4({ de: "Wie viele Milliarden Jahre alt ist das Gestein, in dem Curiosity organische Moleküle fand?", en: "How many billion years old is the rock in which Curiosity found organic molecules?", ja: "キュリオシティが有機分子を見つけた岩は何十億年前のもの？", bg: "На колко милиарда години е скалата, в която Кюриосити откри органични молекули?" }), min: 0.1, max: 4.5, step: 0.1, real: 3, tight: 0.08, near: 0.3, show: (v) => (L4({ de: `${num(tx, v, 1)} Mrd. Jahre`, en: `${num(tx, v, 1)} billion years`, ja: `${num(tx, v * 10, 0)}億年`, bg: `${num(tx, v, 1)} млрд. години` })), realText: L4({ de: "Etwa drei Milliarden Jahre: der Boden eines früheren Sees.", en: "About three billion years: the bed of a former lake.", ja: "約30億年：かつての湖の底です。", bg: "Около три милиарда години: дъното на някогашно езеро." }) },
    ])
  );
  return root;
}

// ---- 6. extreme life
function lifePart(tx) {
  const p = part(tx.lifeTitle, tx.lifeHint);
  const marks = [
    ["ice", 0, "#cfe8ff"],
    ["amoeba", 63, "#5be3a0"],
    ["boil", 100, "#9fd0ff"],
    ["vent", 400, "#ff9a3c"],
    ["venus", 464, "#e8c27a"],
  ];
  let chosen = "amoeba";
  const canvas = stage(W, 110, tx.lifeTitle, (ctx) => {
    const x0 = 20;
    const k = (W - 40) / 480;
    const g = ctx.createLinearGradient(x0, 0, W - 20, 0);
    g.addColorStop(0, "#3f8cff");
    g.addColorStop(0.25, "#5be3a0");
    g.addColorStop(1, "#ff5a3a");
    ctx.fillStyle = g;
    ctx.fillRect(x0, 50, W - 40, 10);
    marks.forEach(([id, c, colour], i) => {
      const x = x0 + c * k;
      ctx.fillStyle = colour;
      ctx.fillRect(x - 1.5, id === chosen ? 30 : 40, 3, id === chosen ? 40 : 30);
      label(ctx, `${c}°`, x, i % 2 ? 88 : 24, "center", id === chosen ? "#ffffff" : "#8aa2c8");
    });
  });
  const card = el("div", "sun-card");
  const names = Object.fromEntries(marks.map(([id, c]) => [id, `${c} °C`]));
  const colours = Object.fromEntries(marks.map(([id, , colour]) => [id, colour]));
  const { row, set } = chips(
    marks.map((m) => m[0]),
    names,
    colours,
    (id) => {
      chosen = id;
      card.replaceChildren(el("p", "", tx.marks[id]));
    }
  );
  set("amoeba");
  p.append(canvas, row, card);
  return p;
}
export function habExtremeWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    lifePart(tx),
    truth("habExtreme", lang, tx),
    guesses(tx, [
      { id: "amoeba", question: L4({ de: "Bei wie viel °C teilt sich die Amöbe aus den heißen Quellen noch?", en: "At how many °C does the amoeba from the hot springs still divide?", ja: "温泉のアメーバは何°Cでもまだ分裂する？", bg: "При колко °C амебата от горещите извори още се дели?" }), min: 0, max: 150, real: 63, tight: 0.05, near: 0.2, show: (v) => `${v} °C`, realText: L4({ de: "Bei 63 °C (NASA 2026).", en: "At 63 °C (NASA 2026).", ja: "63 °Cで（NASA 2026）。", bg: "При 63 °C (НАСА 2026)." }) },
    ])
  );
  return root;
}

// ---- 7. is there life out there?
function candPart(tx) {
  const p = part(tx.candTitle, tx.candHint);
  const wait = el("p", "hint", tx.loading);
  p.append(wait);
  loadTable().then((stars) => {
    wait.remove();
    const list = planetsOf(stars)
      .filter(isCandidate)
      .sort((a, b) => a.star.dist_ly - b.star.dist_ly)
      .slice(0, 8);
    const max = list[list.length - 1].star.dist_ly;
    const bars = el("div", "exo-bars");
    for (const q of list) {
      const row = el("div", "exo-bar");
      const bar = el("span", "exo-bar-fill");
      bar.style.width = `${(q.star.dist_ly / max) * 100}%`;
      bar.style.background = "#5be3a0";
      row.append(el("span", "exo-bar-name", q.pl_name), bar, el("span", "exo-bar-n", tx.ly(num(tx, q.star.dist_ly, 1))));
      bars.append(row);
    }
    p.append(bars, el("p", "hint", tx.source));
  });
  return p;
}
function gasPart(tx) {
  const p = part(tx.gasTitle, tx.gasHint);
  const ids = ["o2", "co2", "ch4"];
  const on = new Set();
  const out = el("div", "sun-card");
  const grid = el("div", "sun-layers");
  const update = () => {
    for (const c of grid.children) {
      const yes = on.has(c.dataset.id);
      c.classList.toggle("on", yes);
      c.setAttribute("aria-pressed", String(yes));
    }
    out.replaceChildren(el("p", "", on.size === 0 ? tx.gas.none : on.size < 3 ? tx.gas.one : tx.gas.all));
  };
  for (const id of ids) {
    const b = button("sun-layer", tx.gasNames[id], () => (on.has(id) ? on.delete(id) : on.add(id), update()));
    b.dataset.id = id;
    b.style.setProperty("--c", "#9fd0ff");
    grid.append(b);
  }
  update();
  p.append(grid, out);
  return p;
}
export function habLifeWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const L4 = (o) => o[lang] ?? o.en;
  const root = el("div", "sun-play");
  root.append(
    candPart(tx),
    gasPart(tx),
    guesses(tx, [
      { id: "nearestCand", question: L4({ de: "Wie viele Lichtjahre ist der nächste Kandidat der Karte entfernt, Proxima b?", en: "How many light years away is the nearest candidate of the map, Proxima b?", ja: "この地図で最も近い候補、プロキシマbまでは何光年？", bg: "На колко светлинни години е най-близкият кандидат от картата, Проксима b?" }), min: 0.1, max: 1000, log: true, step: 0.01, real: 4.24, tight: 0.08, near: 0.3, show: (v) => (L4({ de: `${num(tx, v, 2)} Lichtjahre`, en: `${num(tx, v, 2)} light years`, ja: `${num(tx, v, 2)}光年`, bg: `${num(tx, v, 2)} светлинни години` })), realText: L4({ de: "4,24 Lichtjahre laut NASA-Tabelle.", en: "4.24 light years by the NASA table.", ja: "NASAの表によれば4.24光年。", bg: "4,24 светлинни години според таблицата на НАСА." }) },
      { id: "lifeKnown", question: L4({ de: "Auf wie vielen Planeten kennen wir bisher Leben?", en: "On how many planets do we know life so far?", ja: "生命が知られている惑星は今いくつ？", bg: "На колко планети познаваме живот досега?" }), min: 0, max: 20, real: 1, tight: 0.01, near: 0.01, show: (v) => String(v), realText: L4({ de: "Nur auf einem: der Erde.", en: "Only one: the Earth.", ja: "1つだけ：地球です。", bg: "Само на една: Земята." }) },
    ])
  );
  return root;
}
