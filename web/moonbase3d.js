// The Moon base in 3D: a flat build site on the grey dust of the Moon, black sky, the Earth over the horizon and a low Sun with hard shadows. The base
// is built step by step with a guide (landing site, power, habitat modules, a shield of moon dust, air and water, radio and rover); the parts come
// down from the sky on cargo landers. Over it lies the panel of the simulation (moonbasesim.js), and at the end a test: a stay on the Moon runs fast,
// with day and night, and the battery shows whether the power lasts. Sizes are real: a module is 9 m long, the Earth is 1.9° wide in the sky.
import { closableMessage } from "./msgclose.js";
import { memWatch, memLog } from "./memlog.js";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { sunBall } from "./sunball.js";
import { flameMaterial, faceNames } from "./rocket3d.js";
import { chapters, startLevel, peekMission } from "./workshop-kit.js";
import { missionButton, openMission } from "./hub.js";
import { onPress } from "./presspick.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { plainTexture, labelTexture } from "./workshop3d.js";
import { hullTextures, foilTextures, cellTexture, padTexture, bagTextures } from "./basetex.js";
import { moonbaseWidget, analyse, SITES, MONTH_H, REACTOR, SOL_H } from "./moonbasesim.js";
import { PLANT } from "./moonbase-model.js";
import { readAloud, stopReading, readToggle } from "./speak.js";
import { diveIntro, mapGate } from "./dive-intro.js";

const TEXT = {
  en: {
    title: "Moon base",
    skip: "Skip the flight",
    close: "Close",
    guide: "Building guide",
    step: "Step",
    prev: "Back",
    next: "Next",
    last: "Done",
    hideDust: "Hide the moon dust (look inside)",
    iceBtn: "Show the crater with water ice",
    sunBtn: "Show the Sun's path",
    sunStop: "Stop the Sun",
    sunNote: "At the south pole the Sun does not rise and set as on Earth: in about 29.5 days it goes once round, low over the horizon. Shadows are long, and it never reaches the floor of the big crater (in the picture much faster).",
    topBtn: "See the base from above",
    topBack: "Back to the landing place",
    iceLabel: "Shackleton crater: water ice in eternal shadow",
    iceNote: "The big crater on the horizon stands for Shackleton at the south pole: 21 km wide and 4 km deep (in the picture it is only 5 km wide). Its floor has not seen the Sun for billions of years, and water ice probably lies there. Water was shown directly in 2009 in the crater Cabeus, where a probe of NASA (LCROSS) flew into the shadow.",
    showDust: "Show the moon dust",
    testDay: (d, n, kw, pct) => `Day ${d} of ${n} · power ${kw} kW · battery ${pct} %`,
    blackout: (d) => `Blackout on day ${d}: the battery is empty and the base goes dark. See the lines in the panel.`,
    survived: (n, pct) => `The base lived through ${n} days. The battery was down to ${pct} % at its lowest.`,
    steps: [
      ["Landing site and lander", "The lander brought everything and stands on a flat landing pad. Where you build matters most. At the rim of a crater near the south pole the Sun stays low and shines almost all the time, and the craters that never see the Sun hold water ice. On the equator you get 14 days of light and then 14 days of night."],
      ["Power", "Solar panels turn sunlight into electricity, the white containers are batteries that keep it for the dark. The small nuclear reactor, the tower with the umbrella of plates, works day and night. The plates throw its waste heat into space, because on the Moon there is no air to carry it away."],
      ["Habitat modules", "Pressurised tubes where people live and work: a hub in the middle with a hatch on every side, and modules like rooms. Inside the air is as thick as on Earth, outside there is none, so the shell is strong and wrapped in silver and gold foil that reflects the heat of the Sun."],
      ["Dust shield", "Cosmic rays and storms of the Sun hit the Moon with no air and no magnetic field to stop them. Robots pile moon dust over the modules: the thicker the layer, the less radiation reaches the people. Press the button below to hide the dust and look inside."],
      ["Air and water", "The airlock lets people in and out without losing the air. The ice mine digs frozen water out of the dark crater, and the plant cleans it. Water is drunk and also split into oxygen and hydrogen: 9 kg of water give 8 kg of oxygen. The greenhouse is a garden under glass."],
      ["Radio, rover, test", "The dish points at the Earth, 384,000 km away: a radio signal needs 1.3 seconds for the way. The rover VIPER, a robot, drives far from the base to look for ice. Now press the test: a stay on the Moon runs fast, with day and night, and you see whether the power lasts."],
    ],
  },
  de: {
    title: "Mondbasis",
    skip: "Flug überspringen",
    close: "Schließen",
    guide: "Bauanleitung",
    step: "Schritt",
    prev: "Zurück",
    next: "Weiter",
    last: "Fertig",
    hideDust: "Mondstaub ausblenden (hineinschauen)",
    iceBtn: "Krater mit Wassereis zeigen",
    sunBtn: "Sonnenlauf zeigen",
    sunStop: "Sonne anhalten",
    sunNote: "Am Südpol geht die Sonne nicht auf und unter wie auf der Erde: In etwa 29,5 Tagen läuft sie einmal flach um den Horizont. Die Schatten sind lang, und den Boden des großen Kraters erreicht sie nie (im Bild viel schneller).",
    topBtn: "Basis von oben ansehen",
    topBack: "Zurück zum Landeplatz",
    iceLabel: "Shackleton-Krater: Wassereis im ewigen Schatten",
    iceNote: "Der große Krater am Horizont steht für Shackleton am Südpol: 21 km breit und 4 km tief (im Bild nur 5 km breit). Sein Boden hat seit Milliarden Jahren keine Sonne gesehen, und dort liegt wahrscheinlich Wassereis. Direkt nachgewiesen wurde Wasser 2009 im Krater Cabeus, in den eine Sonde der NASA (LCROSS) in den Schatten flog.",
    showDust: "Mondstaub einblenden",
    testDay: (d, n, kw, pct) => `Tag ${d} von ${n} · Strom ${kw} kW · Batterie ${pct} %`,
    blackout: (d) => `Stromausfall an Tag ${d}: Die Batterie ist leer und die Basis wird dunkel. Sieh dir die Zeilen im Feld an.`,
    survived: (n, pct) => `Die Basis hat ${n} Tage überstanden. Die Batterie war am tiefsten Punkt bei ${pct} %.`,
    steps: [
      ["Landeplatz und Lander", "Der Lander hat alles gebracht und steht auf einem ebenen Landeplatz. Der Ort ist die wichtigste Entscheidung. Am Rand eines Kraters nahe dem Südpol steht die Sonne tief und scheint fast immer, und die Krater, die nie Sonne sehen, enthalten Wassereis. Am Äquator gibt es 14 Tage Licht und dann 14 Tage Nacht."],
      ["Strom", "Solarzellen machen aus Sonnenlicht Strom, die weißen Container sind Batterien, die ihn für die Dunkelheit aufheben. Der kleine Kernreaktor, der Turm mit dem Schirm aus Platten, arbeitet Tag und Nacht. Die Platten geben seine Abwärme in den Weltraum ab, denn auf dem Mond gibt es keine Luft, die sie wegträgt."],
      ["Wohnmodule", "Röhren unter Druck, in denen Menschen leben und arbeiten: in der Mitte ein Knoten mit einer Luke auf jeder Seite, daran Module wie Zimmer. Innen ist die Luft so dicht wie auf der Erde, außen gibt es keine, darum ist die Hülle stark und in Silber- und Goldfolie gewickelt, die die Hitze der Sonne zurückwirft."],
      ["Schutz aus Mondstaub", "Kosmische Strahlung und Stürme der Sonne treffen den Mond, ohne dass Luft oder Magnetfeld sie aufhalten. Roboter schütten Mondstaub über die Module: Je dicker die Schicht, desto weniger Strahlung erreicht die Menschen. Mit dem Knopf unten blendest du den Staub aus und schaust hinein."],
      ["Luft und Wasser", "Die Schleuse lässt Menschen hinaus und hinein, ohne dass Luft verloren geht. Die Eismine holt gefrorenes Wasser aus dem dunklen Krater, die Anlage reinigt es. Wasser wird getrunken und auch in Sauerstoff und Wasserstoff gespalten: 9 kg Wasser geben 8 kg Sauerstoff. Das Gewächshaus ist ein Garten unter Glas."],
      ["Funk, Rover, Test", "Die Schüssel zeigt auf die Erde, 384.000 km entfernt: Ein Funksignal braucht 1,3 Sekunden für den Weg. Der Rover VIPER, ein Roboter, fährt weit von der Basis weg und sucht Eis. Starte jetzt den Test: Ein Aufenthalt auf dem Mond läuft im Zeitraffer, mit Tag und Nacht, und du siehst, ob der Strom reicht."],
    ],
  },
  ja: {
    title: "月面基地",
    skip: "飛行をスキップ",
    close: "閉じる",
    guide: "組み立てガイド",
    step: "ステップ",
    prev: "戻る",
    next: "次へ",
    last: "完了",
    hideDust: "月のちりを隠す(中をのぞく)",
    iceBtn: "水の氷があるクレーターを見る",
    sunBtn: "太陽の通り道を見る",
    sunStop: "太陽を止める",
    sunNote: "南極では、太陽は地球のように昇ったり沈んだりしません。約29.5日で地平線すれすれを1周します。影は長く、大きなクレーターの底には決して届きません(絵ではずっと速く動きます)。",
    topBtn: "基地を真上から見る",
    topBack: "着陸地点にもどる",
    iceLabel: "シャクルトン・クレーター:永遠の影にある水の氷",
    iceNote: "地平線の大きなクレーターは、南極のシャクルトンを表しています。幅21 km、深さ4 kmです(絵では幅5 kmだけにしてあります)。底には何十億年も太陽の光が届かず、水の氷がありそうです。水が直接確かめられたのは2009年、NASAの探査機(LCROSS)が影の中に飛びこんだカベウス・クレーターでした。",
    showDust: "月のちりを見せる",
    testDay: (d, n, kw, pct) => `${d}日目 / ${n}日 · 電力 ${kw} kW · バッテリー ${pct} %`,
    blackout: (d) => `${d}日目に停電:バッテリーが空になり、基地は真っ暗になります。パネルの行を見てください。`,
    survived: (n, pct) => `基地は${n}日間もちました。バッテリーは最も低いときで ${pct} % でした。`,
    steps: [
      ["着陸地点と着陸船", "着陸船がすべてを運び、平らな着陸パッドに立っています。どこに建てるかが一番大切です。南極に近いクレーターのふちでは、太陽が低い位置からほとんどずっと照らし、太陽の光が届かないクレーターには水の氷があります。赤道では、14日間の昼のあとに14日間の夜が来ます。"],
      ["電力", "太陽電池パネルは日光を電気に変え、白いコンテナは暗い間のために電気をためるバッテリーです。傘のように板が広がる塔は小さな原子炉で、昼も夜も働きます。月には熱を運ぶ空気がないので、板がむだな熱を宇宙へ捨てます。"],
      ["居住モジュール", "人が暮らして働く、圧力をかけた筒です。中心にあちこちへ出入口のあるハブがあり、部屋のようなモジュールがつながります。中の空気は地球と同じ濃さですが、外には空気がないので、外殻は丈夫で、太陽の熱を反射する銀色と金色のシートで包まれています。"],
      ["ちりの防護", "月には、宇宙線や太陽のあらしを止める空気も磁場もありません。ロボットがモジュールの上に月のちりを積みます。層が厚いほど、人に届く放射線は少なくなります。下のボタンでちりを隠すと、中が見えます。"],
      ["空気と水", "エアロックは、空気を失わずに人が出入りするための部屋です。氷の鉱山は暗いクレーターから凍った水を掘り出し、プラントがそれをきれいにします。水は飲むほか、酸素と水素に分けます。水9 kgから酸素8 kgが取れます。温室はガラスの下の庭です。"],
      ["通信・ローバー・テスト", "アンテナは38万4千km先の地球に向いています。電波は片道1.3秒かかります。ロボットのローバーVIPERは、基地から遠くまで走って氷を探します。さあテストを押してください。月での滞在が昼と夜つきで早送りで進み、電力がもつかどうか分かります。"],
    ],
  },
  bg: {
    title: "Лунна база",
    skip: "Пропусни полета",
    close: "Затвори",
    guide: "Ръководство за изграждане",
    step: "Стъпка",
    prev: "Назад",
    next: "Напред",
    last: "Готово",
    hideDust: "Скрий лунния прах (погледни вътре)",
    iceBtn: "Покажи кратера с воден лед",
    sunBtn: "Покажи пътя на Слънцето",
    sunStop: "Спри Слънцето",
    sunNote: "На южния полюс Слънцето не изгрява и не залязва като на Земята: за около 29,5 денонощия то обикаля веднъж ниско над хоризонта. Сенките са дълги, а дъното на големия кратер то никога не достига (на картината е много по-бързо).",
    topBtn: "Виж базата отгоре",
    topBack: "Обратно към мястото за кацане",
    iceLabel: "Кратерът Шакълтън: воден лед във вечната сянка",
    iceNote: "Големият кратер на хоризонта представлява Шакълтън на южния полюс: широк 21 km и дълбок 4 km (на картината е широк само 5 km). Дъното му не е виждало Слънцето милиарди години и там вероятно има воден лед. Вода е показана директно през 2009 г. в кратера Кабеус, където сонда на НАСА (LCROSS) се вряза в сянката.",
    showDust: "Покажи лунния прах",
    testDay: (d, n, kw, pct) => `Ден ${d} от ${n} · мощност ${kw} kW · батерия ${pct} %`,
    blackout: (d) => `Спиране на тока на ден ${d}: батерията е празна и базата потъва в мрак. Виж редовете в панела.`,
    survived: (n, pct) => `Базата издържа ${n} дни. Батерията падна най-ниско до ${pct} %.`,
    steps: [
      ["Място за кацане и модул за кацане", "Модулът за кацане е донесъл всичко и стои на равна площадка. Мястото, където строиш, е най-важно. На ръба на кратер близо до южния полюс Слънцето стои ниско и грее почти непрекъснато, а в кратерите, които никога не виждат Слънце, има воден лед. На екватора има 14 дни светлина и после 14 дни нощ."],
      ["Ток", "Слънчевите панели превръщат слънчевата светлина в ток, а белите контейнери са батерии, които го пазят за тъмнината. Малкият ядрен реактор, кулата с чадър от плочи, работи денонощно. Плочите изхвърлят отпадната му топлина в космоса, защото на Луната няма въздух, който да я отнесе."],
      ["Жилищни модули", "Тръби под налягане, в които хората живеят и работят: в средата има възел с люк от всяка страна, а към него са свързани модули като стаи. Вътре въздухът е гъст като на Земята, отвън няма въздух, затова корпусът е здрав и обвит в сребърно и златно фолио, което отразява топлината на Слънцето."],
      ["Защита от прах", "Космическите лъчи и бурите на Слънцето удрят Луната, без въздух или магнитно поле да ги спрат. Роботи трупат лунен прах върху модулите: колкото по-дебел е слоят, толкова по-малко радиация стига до хората. С бутона долу скриваш праха и поглеждаш вътре."],
      ["Въздух и вода", "Шлюзът пуска хората навън и навътре, без да губи въздух. Ледената мина изкопава замръзнала вода от тъмния кратер, а инсталацията чисти водата. Водата се пие, а също се разделя на кислород и водород: 9 kg вода дават 8 kg кислород. Оранжерията е градина под стъкло."],
      ["Радио, ровър, тест", "Чинията сочи към Земята, на 384 000 km: радиосигналът има нужда от 1,3 секунди за пътя. Роверът VIPER, робот, кара далеч от базата и търси лед. Сега натисни теста: престоят на Луната минава бързо, с ден и нощ, и ще видиш дали токът стига."],
    ],
  },
};
// the same place on Mars: its own words
const MARS_TEXT = {
  en: {
    title: "Mars base",
    iceBtn: "Show the crater with ice",
    iceLabel: "A crater with ice",
    iceNote: "On Mars water ice lies under the ground over wide areas, and in some craters near the poles it is open all year: Korolev crater is filled with it (seen by ESA's Mars Express). The crater on the horizon stands for such a place.",
    sunNote: "A day on Mars lasts 24 hours and 40 minutes, almost like on the Earth. The sky is butterscotch from the fine dust in the air (in the picture much faster).",
    steps: [
      ["Landing site and lander", "Coming down on Mars is hard: a heat shield, a parachute and at last engines brake the lander. The base stands on a plain where water ice lies just under the ground."],
      ["Power", "Solar panels get less than half the light they would get at the Earth, and dust settles on them. The white containers are batteries for the night; the small nuclear reactor works day and night, also in a dust storm."],
      ["Habitat modules", "Pressurised tubes where people live and work: a hub in the middle and modules like rooms. The air of Mars is thin and nearly all carbon dioxide, so the shell holds the pressure."],
      ["Soil shield", "Mars has thin air and no magnetic field, so cosmic rays reach the ground. Robots pile soil over the modules. Press the button below to hide it and look inside."],
      ["Air and water", "The airlock lets people in and out. The mine takes ice out of the ground, and the plant cleans it. Water is drunk and also split into oxygen and hydrogen. The greenhouse is a garden under glass."],
      ["Radio, rover, test", "The dish sends to the relay round Mars and on to the Earth, 55 to 400 million km away: a radio signal needs 3 to 22 minutes. Now press the test: the stay runs fast, and you see whether the power lasts."],
    ],
  },
  de: {
    title: "Marsbasis",
    iceBtn: "Krater mit Eis zeigen",
    iceLabel: "Ein Krater mit Eis",
    iceNote: "Auf dem Mars liegt in weiten Gebieten Wassereis unter dem Boden, und in manchen Kratern nahe den Polen liegt es das ganze Jahr offen: Der Krater Korolev ist damit gefüllt (gesehen von der ESA-Sonde Mars Express). Der Krater am Horizont steht für so einen Ort.",
    sunNote: "Ein Tag auf dem Mars dauert 24 Stunden und 40 Minuten, fast wie auf der Erde. Der Himmel ist wegen des feinen Staubs in der Luft ockerfarben (im Bild viel schneller).",
    steps: [
      ["Landeplatz und Lander", "Die Landung auf dem Mars ist schwer: Hitzeschild, Fallschirm und zuletzt Triebwerke bremsen den Lander. Die Basis steht auf einer Ebene, wo Wassereis dicht unter dem Boden liegt."],
      ["Strom", "Solarzellen bekommen weniger als halb so viel Licht wie bei der Erde, und Staub setzt sich auf sie. Die weißen Container sind Batterien für die Nacht; der kleine Kernreaktor arbeitet Tag und Nacht, auch im Staubsturm."],
      ["Wohnmodule", "Röhren unter Druck, in denen Menschen leben und arbeiten: in der Mitte ein Knoten, daran Module wie Zimmer. Die Luft des Mars ist dünn und fast nur Kohlendioxid, darum hält die Hülle den Druck."],
      ["Schutz aus Marsboden", "Der Mars hat dünne Luft und kein Magnetfeld, darum erreicht kosmische Strahlung den Boden. Roboter schütten Erde über die Module. Mit dem Knopf unten blendest du sie aus und schaust hinein."],
      ["Luft und Wasser", "Die Schleuse lässt Menschen hinaus und hinein. Die Mine holt Eis aus dem Boden, die Anlage reinigt das Wasser. Es wird getrunken und auch in Sauerstoff und Wasserstoff gespalten. Das Gewächshaus ist ein Garten unter Glas."],
      ["Funk, Rover, Test", "Die Schüssel sendet zum Relais am Mars und weiter zur Erde, 55 bis 400 Millionen km entfernt: Ein Funksignal braucht 3 bis 22 Minuten. Starte jetzt den Test: Der Aufenthalt läuft im Zeitraffer, und du siehst, ob der Strom reicht."],
    ],
  },
  ja: {
    title: "火星基地",
    iceBtn: "氷のあるクレーターを見る",
    iceLabel: "氷のあるクレーター",
    iceNote: "火星では、広い地域の地面の下に水の氷があり、極に近いいくつかのクレーターでは1年中むき出しです。コロリョフ・クレーターは氷でいっぱいです(ESAのマーズ・エクスプレスが撮影)。地平線のクレーターは、そのような場所を表しています。",
    sunNote: "火星の1日は24時間40分で、地球とほとんど同じです。空は、空気中の細かいちりのため、キャラメル色です(絵ではずっと速く動きます)。",
    steps: [
      ["着陸地点と着陸船", "火星への着陸はむずかしく、耐熱シールド、パラシュート、最後にエンジンで着陸船を減速させます。基地は、水の氷が地面のすぐ下にある平原に建てます。"],
      ["電力", "太陽電池パネルが受ける光は地球の半分以下で、ちりもつもります。白いコンテナは夜のためのバッテリーです。小さな原子炉は、ちりあらしの中でも昼も夜も働きます。"],
      ["居住モジュール", "人が暮らして働く、圧力をかけた筒です。中心にハブがあり、部屋のようなモジュールがつながります。火星の空気はうすく、ほとんどが二酸化炭素なので、外殻が圧力を保ちます。"],
      ["土の防護", "火星は空気がうすく磁場もないので、宇宙線が地面まで届きます。ロボットがモジュールの上に土を積みます。下のボタンで隠すと、中が見えます。"],
      ["空気と水", "エアロックは人の出入りのための部屋です。鉱山は地面から氷を掘り出し、プラントがそれをきれいにします。水は飲むほか、酸素と水素に分けます。温室はガラスの下の庭です。"],
      ["通信・ローバー・テスト", "アンテナは火星を回る中継機へ、そして5500万〜4億km先の地球へ電波を送ります。電波は3〜22分かかります。さあテストを押してください。滞在が早送りで進み、電力がもつかどうか分かります。"],
    ],
  },
  bg: {
    title: "База на Марс",
    iceBtn: "Покажи кратера с лед",
    iceLabel: "Кратер с лед",
    iceNote: "На Марс във високите ширини водният лед лежи под земята на големи площи, а в някои кратери близо до полюсите стои открит цяла година: кратерът Королев е пълен с него (заснет от Марс Експрес на ЕКА). Кратерът на хоризонта представлява такова място.",
    sunNote: "Денят на Марс трае 24 часа и 40 минути, почти като на Земята. Небето е с цвят на карамел заради ситния прах във въздуха (на картината е много по-бързо).",
    steps: [
      ["Място за кацане и модул за кацане", "Кацането на Марс е трудно: топлинен щит, парашут и накрая двигатели спират модула. Базата стои на равнина, където водният лед е точно под земята."],
      ["Ток", "Слънчевите панели получават по-малко от половината светлина, отколкото на Земята, и върху тях се трупа прах. Белите контейнери са батерии за нощта; малкият ядрен реактор работи денонощно, дори в прашна буря."],
      ["Жилищни модули", "Тръби под налягане, в които хората живеят и работят: в средата има възел, а към него модули като стаи. Въздухът на Марс е рядък и почти само въглероден диоксид, затова корпусът държи налягането."],
      ["Защита от почва", "Марс има рядък въздух и няма магнитно поле, затова космическите лъчи стигат до земята. Роботи трупат почва върху модулите. С бутона долу я скриваш и поглеждаш вътре."],
      ["Въздух и вода", "Шлюзът пуска хората навън и навътре. Мината вади лед от земята, а инсталацията чисти водата. Водата се пие, а също се разделя на кислород и водород. Оранжерията е градина под стъкло."],
      ["Радио, ровър, тест", "Чинията изпраща към релето около Марс и нататък към Земята, на 55 до 400 милиона km: радиосигналът има нужда от 3 до 22 минути. Сега натисни теста: престоят минава бързо и ще видиш дали токът стига."],
    ],
  },
};
const textOf = (lang, mars = false) => {
  const tx = TEXT[lang] ?? TEXT.en;
  return mars ? { ...tx, ...(MARS_TEXT[lang] ?? MARS_TEXT.en) } : tx;
};

// ---------------------------------------------------------------- small helpers
const ease = (t) => t * t * (3 - 2 * t);
const smooth = (a, b, x) => ease(Math.min(1, Math.max(0, (x - a) / (b - a))));
const mulberry32 = (a) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const hash = (x, y) => {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
const vnoise = (x, y) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x, y, n = 5) => {
  let s = 0;
  let a = 0.5;
  let f = 1;
  for (let i = 0; i < n; i++) {
    s += a * vnoise(x * f, y * f);
    f *= 2.03;
    a *= 0.5;
  }
  return s;
};
const bx = (w, h, d, material, x = 0, y = 0, z = 0, parent = null) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent?.add(m);
  return m;
};
const cyl = (r, h, material, x = 0, y = 0, z = 0, parent = null, seg = 24, r2 = r) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, seg), material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent?.add(m);
  return m;
};
const ball = (r, material, x = 0, y = 0, z = 0, parent = null, seg = 24) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent?.add(m);
  return m;
};

// ---------------------------------------------------------------- the ground of the Moon
// Three surfaces of lunar ground, drawn as heights in grey (dark low, light high), each seamless: 0 fine dust with tiny craters, 1 strewn with
// pebbles, 2 old craters with low rims. No baked shadows: the pictures are turned at random on the ground, the light comes from the bumps.
// a phone draws the ground pictures at half the size: a quarter of the memory while they are worked out, and on the graphics card
const GROUND_PX = Math.min(window.innerWidth, window.innerHeight) < 700 ? 512 : 1024;
function regolithCanvas(kind, S = GROUND_PX) {
  const u = S / 1024; // (sizes and numbers below are for 1024 pixels)
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  g.fillStyle = "#a09f9a";
  g.fillRect(0, 0, S, S);
  const wrapped = (x, y, r, draw) => {
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) if (x + ox > -r && x + ox < S + r && y + oy > -r && y + oy < S + r) draw(x + ox, y + oy);
  };
  const spot = (x, y, r, stops) =>
    wrapped(x, y, r, (px, py) => {
      const gr = g.createRadialGradient(px, py, 0, px, py, r);
      for (const [at, k, a] of stops) gr.addColorStop(at, `rgba(${k},${k},${k},${a})`);
      g.fillStyle = gr;
      g.fillRect(px - r, py - r, r * 2, r * 2);
    });
  for (let i = 0; i < [14000, 9000, 11000][kind] * u * u; i++) {
    const v = (65 + Math.random() * 165) | 0;
    g.fillStyle = `rgba(${v},${v},${v - 4},${0.12 + Math.random() * 0.25})`;
    const s = Math.max(1, (Math.random() < 0.6 ? 2 : 3) * u); // coarse grains that do not glitter
    g.fillRect(Math.random() * S, Math.random() * S, s, s);
  }
  const crater = (r, strength) =>
    spot(Math.random() * S, Math.random() * S, r * u, [[0, 20, 0.42 * strength], [0.55, 40, 0.3 * strength], [0.76, 255, 0.34 * strength], [1, 255, 0]]);
  if (kind === 0) for (let i = 0; i < 650 * u * u; i++) crater(3 + Math.pow(Math.random(), 3) * 20, 0.8);
  if (kind === 1) {
    for (let i = 0; i < 2600 * u * u; i++) spot(Math.random() * S, Math.random() * S, (2 + Math.pow(Math.random(), 4) * 17) * u, [[0, 235, 0.9], [0.6, 205, 0.75], [1, 40, 0]]);
    for (let i = 0; i < 120 * u * u; i++) crater(4 + Math.random() * 14, 0.7);
  }
  if (kind === 2) {
    for (let i = 0; i < 70 * u * u; i++) crater(18 + Math.pow(Math.random(), 2) * 85, 1);
    for (let i = 0; i < 380 * u * u; i++) crater(4 + Math.random() * 14, 0.9);
  }
  return c;
}
const asTexture = (c, colorSpace = THREE.SRGBColorSpace) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = colorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};
// the three surfaces in the red, green and blue of one picture (one look-up gives all three); mean: the middle grey of each, for the mixing
function packedRegolith() {
  const S = GROUND_PX;
  const layers = [0, 1, 2].map((k) => regolithCanvas(k, S).getContext("2d").getImageData(0, 0, S, S));
  const out = new ImageData(S, S);
  const mean = [0, 0, 0];
  const linear = Float32Array.from({ length: 256 }, (_, v) => Math.pow(v / 255, 2.2));
  for (let i = 0; i < out.data.length; i += 4) {
    for (let k = 0; k < 3; k++) {
      const v = layers[k].data[i];
      out.data[i + k] = v;
      mean[k] += linear[v];
    }
    out.data[i + 3] = 255;
  }
  const c = document.createElement("canvas");
  c.width = c.height = S;
  c.getContext("2d").putImageData(out, 0, 0);
  return { map: asTexture(c), mean: new THREE.Vector3(...mean.map((m) => m / (S * S))) };
}

const SIZE = 18000; // the ground reaches 9 km to every side; its edge lies behind the far mountains
const ICE = { x: -1686, z: -2134, r: 2500 }; // the big crater, 5 km across; the base stands near its rim
// how far a point is from the middle of the big crater, in radii (the rim is not a perfect circle)
const iceT = (x, z) => {
  const a = Math.atan2(z - ICE.z, x - ICE.x);
  const away = smooth(0.25, 0.7, Math.abs(a - Math.atan2(-ICE.z, -ICE.x))); // as seen from the base the edge stays as it is
  const r = ICE.r * (1 + 0.14 * (fbm(Math.cos(a) * 2.3 + 9, Math.sin(a) * 2.3 + 4, 4) - 0.5) + 0.13 * (fbm(Math.cos(a) * 7 + 2, Math.sin(a) * 7 + 6, 4) - 0.5) * away);
  return Math.hypot(x - ICE.x, z - ICE.z) / r;
};
// The open way from the base to the edge of the big crater: 1 in the middle, fading out over hundreds of metres to both sides. There the
// rim is worn down, so that the crater is seen from the base and a rover can drive out to it.
const clearWay = (x, z) => {
  const far = Math.hypot(ICE.x, ICE.z);
  const along = (x * ICE.x + z * ICE.z) / far;
  if (along < -40 || along > 1100) return 0;
  const across = Math.abs(x * ICE.z - z * ICE.x) / far;
  const half = 30 + Math.max(0, along) * 0.4 + (fbm(x * 0.009 + 21, z * 0.009 + 3, 4) - 0.5) * 140;
  if (across > half + 420) return 0;
  return (1 - smooth(half - 30, half + 420, across)) * smooth(-40, 60, along) * smooth(0.84, 0.94, iceT(x, z));
};
// the edge does not run in a smooth curve: it juts out and falls back by some tens of metres
const edgeT = (x, z) => iceT(x, z) + (fbm(x * 0.012 + 7, z * 0.012 + 13, 4) - 0.5) * 0.06;
// how far it is from the base to the edge of the big crater, on the open way
const RIM_AT = (() => {
  const far = Math.hypot(ICE.x, ICE.z);
  let d = 0;
  while (d < 900 && iceT((ICE.x / far) * d, (ICE.z / far) * d) > 1) d += 5;
  return d;
})();
// How much the edge is raised: by a fifth everywhere, and at four places seen from the base by a further 30 to 40 %
// (metres beside the way, width, how much more).
const HIGH_SPOTS = [[-270, 90, 0.35], [-110, 45, 0.3], [85, 40, 0.4], [280, 95, 0.38]];
const rimRaise = (x, z) => {
  const side = (x * ICE.z - z * ICE.x) / Math.hypot(ICE.x, ICE.z);
  let more = 0;
  for (const [at, wide, by] of HIGH_SPOTS) more += by * Math.exp(-(((side - at) / wide) ** 2));
  return 1.68 * (1 + Math.min(0.4, more)); // 1.2, and the whole edge 40 % higher again
};
// the lowest places of the edge are filled up: a dip goes only a quarter as deep
const lifted = (d) => (d < 0 ? d * 0.25 : d);
// Craters on the plain out to the distance, small and large. They have their own dice, so the rest of the ground stays as it is,
// and they keep clear of the landing place and of the rover's way.
const PLAIN_CRATERS = (() => {
  let seed = 7;
  const dice = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const far = Math.hypot(ICE.x, ICE.z);
  const list = [];
  // As on the Moon: many small ones and few large ones, lying over each other as chance has it. A few are young (deep, a sharp
  // crest, bright rubble around them), most are old (shallow and soft).
  const place = (dist, r) => {
    const a = dice() * Math.PI * 2;
    const x = Math.cos(a) * dist;
    const z = Math.sin(a) * dist;
    const young = dice() < 0.12;
    const deep = young ? 0.3 + dice() * 0.1 : 0.04 + Math.pow(dice(), 1.7) * 0.2;
    const onWay = x * ICE.x + z * ICE.z > 0 && Math.abs(x * ICE.z - z * ICE.x) / far < r * 1.5 + 6;
    const cut = Math.hypot(x - ICE.x, z - ICE.z) - ICE.r < r * 1.4 + 30;
    const crowded = list.some((c) => Math.hypot(c.x - x, c.z - z) < (c.r + r) * 0.45);
    if (!onWay && !cut && !crowded && dist - r * 1.5 > 65) list.push({ x, z, r, d: r * deep, young });
  };
  const size = (least) => least * Math.pow(1 - dice() * 0.985, -0.55);
  for (let tries = 0; tries < 2000 && list.length < 14; tries++) place(260 + dice() * 1900, 55 + dice() * 55);
  for (let tries = 0; tries < 9000 && list.length < 520; tries++) {
    const dist = 90 + Math.pow(dice(), 0.75) * 2500; // farther ones larger: the net is coarser there
    place(dist, Math.min(70, size(7)) + dist * 0.01);
  }
  for (let tries = 0; tries < 20000 && list.length < 1000; tries++) {
    const dist = 2400 + Math.pow(dice(), 0.8) * 4200;
    place(dist, Math.min(190, size(22 + dist * 0.012)));
  }
  return list;
})();
// which craters reach into which square of 500 m, so that each point of the ground looks at a few only
const CRATER_GRID = new Map();
const craterCell = (x, z) => Math.floor(x / 500) + "," + Math.floor(z / 500);
for (const c of PLAIN_CRATERS)
  for (let i = Math.floor((c.x - c.r * 2) / 500); i <= Math.floor((c.x + c.r * 2) / 500); i++)
    for (let j = Math.floor((c.z - c.r * 2) / 500); j <= Math.floor((c.z + c.r * 2) / 500); j++) {
      const key = i + "," + j;
      if (!CRATER_GRID.has(key)) CRATER_GRID.set(key, []);
      CRATER_GRID.get(key).push(c);
    }
// The ground of the landing site that was chosen in mission 3 (site): "shackleton" (the default) on the rim of the big crater at the south pole;
// "malapert" high on the Malapert massif: the land falls away on every side, so the Earth stands free over a low, far horizon; "mare" the plain
// of Mare Tranquillitatis near Apollo 11: flat dark basalt with small craters, no big crater and no ring of mountains.
function makeMoon(rnd, site = "shackleton") {
  const mare = site === "mare";
  const massif = site === "malapert";
  const craters = [
    { x: 360, z: -300, r: 95, d: 22 },
    { x: -420, z: 180, r: 80, d: 16 },
    { x: 250, z: 330, r: 70, d: 14 },
    { x: 120, z: -520, r: 60, d: 12 },
  ];
  for (let i = 0; i < 1100; i++) {
    const r = 2.5 + Math.pow(rnd(), 3.2) * 48;
    const a = rnd() * Math.PI * 2;
    const dist = 70 + r + (i < 220 ? Math.sqrt(rnd()) * 520 : 500 + rnd() * 6000);
    craters.push({ x: Math.cos(a) * dist, z: Math.sin(a) * dist, r, d: r * (0.14 + rnd() * 0.08) });
  }
  const groundY = (x, z) => {
    const dist = Math.hypot(x, z);
    let h = (fbm(x * 0.008 + 10, z * 0.008) - 0.5) * 14 + (fbm(x * 0.04, z * 0.04, 4) - 0.5) * 1.6 + (fbm(x * 0.25, z * 0.25, 3) - 0.5) * 0.14;
    h += (fbm(x * 0.0017 + 4, z * 0.0017 + 9, 4) - 0.5) * (mare ? 12 : 75) * smooth(450, 1600, dist) * (mare ? 1 : smooth(1.05, 1.25, iceT(x, z))); // the land rolls (the mare: hardly)
    for (const c of craters) {
      const dx = x - c.x;
      if (dx > c.r * 2 || dx < -c.r * 2) continue;
      const dz = z - c.z;
      const t = Math.hypot(dx, dz) / c.r;
      if (t > 2) continue;
      if (t < 1) h -= c.d * (1 - t * t);
      h += c.d * 0.22 * Math.exp(-(((t - 1) / 0.22) ** 2));
      if (t > 1) h += c.d * 0.06 * Math.exp(-(t - 1) / 0.8);
    }
    // the big crater (it stands for Shackleton): a deep bowl with a broken rim, slumped steps on the wall and rubble
    const t = mare ? 9 : iceT(x, z); // (the mare has no big crater: as far from it as can be)
    if (t < 1.8) {
      const rough = fbm(x * 0.022 + 31, z * 0.022 + 5, 5) - 0.5;
      const broadRough = fbm(x * 0.004 + 3, z * 0.004 + 19, 4) - 0.5; // gullies and spurs, hundreds of metres
      if (t < 1) {
        const wall = 1 - smooth(0.45, 1, t); // 1 on the floor
        h -= 950 * (wall * 0.8 + (1 - t * t) * 0.2); // 5 km across and 950 m deep, the shape of Shackleton (21 km, 4 km)
        const a = Math.atan2(z - ICE.z, x - ICE.x); // spurs and gullies running down the wall, rubble and small hills on the floor
        h += (fbm(Math.cos(a) * 17 + t * 3, Math.sin(a) * 17 + 5, 4) - 0.5) * 170 * smooth(0.45, 0.7, t) * (1 - smooth(0.9, 1, t));
        h += (fbm(x * 0.006 + 8, z * 0.006 + 2, 5) - 0.5) * 90 * (1 - smooth(0.45, 0.65, t));
        h += broadRough * 190 * smooth(0.45, 0.7, t) * (1 - smooth(0.85, 1, t));
        h += 24 * Math.sin((t + rough * 0.12 + broadRough * 0.2) * 48) * smooth(0.5, 0.7, t) * (1 - smooth(0.88, 1, t));
      }
      h += (55 * Math.exp(-(((t - 1) / 0.07) ** 2)) + lifted(rough * 16 + broadRough * 80) * Math.exp(-(((t - 1) / 0.2) ** 2))) * rimRaise(x, z) * (1 - smooth(1.02, 1.09, t)); // no hills far behind the edge
    }
    const way = mare ? 0 : clearWay(x, z);
    if (way > 0) {
      const far = Math.hypot(ICE.x, ICE.z);
      const along = (x * ICE.x + z * ICE.z) / far;
      const across = Math.abs(x * ICE.z - z * ICE.x) / far;
      const e = edgeT(x, z);
      const wall = 1 - smooth(0.45, 1, Math.min(e, 1));
      const track = smooth(8, 40, across); // smoother where the rover drives
      // the ground rounds over towards the edge: ever a little steeper, never a step, with gentle swells
      let worn = (fbm(x * 0.008 + 10, z * 0.008) - 0.5) * (4 + 7 * track) + (fbm(x * 0.04, z * 0.04, 4) - 0.5) * 1.6 + (fbm(x * 0.25, z * 0.25, 3) - 0.5) * 0.14;
      worn -= 9 * Math.pow(Math.min(1, Math.max(0, along - 40) / (RIM_AT - 40)), 1.5);
      if (e < 1) worn -= 950 * (wall * 0.8 + (1 - e * e) * 0.2);
      // a low broken lip, higher in some places than in others
      const lip = fbm(x * 0.022 + 3, z * 0.022 + 17, 4);
      worn += (3 + 11 * lip * lip * (0.4 + 0.6 * track)) * rimRaise(x, z) * Math.exp(-(((e - 1) / 0.018) ** 2));
      h += (worn - h) * way;
    }
    // at those four places a hump stands on the edge itself, high enough to be seen from the base (the rover's way stays clear)
    if (t < 1.6) {
      const side = (x * ICE.z - z * ICE.x) / Math.hypot(ICE.x, ICE.z);
      const onEdge = Math.exp(-(((edgeT(x, z) - 1) / 0.022) ** 2)) * (0.6 + 0.8 * fbm(x * 0.03 + 5, z * 0.03 + 9, 4));
      h += 20 * Math.exp(-(((side - 50) / 150) ** 4)) * onEdge; // the low stretch in the middle of the edge
      for (const [at, wide, by] of HIGH_SPOTS) h += 48 * by * Math.exp(-(((side - at) / (wide * 0.7)) ** 2)) * onEdge;
    }
    // towards the base the whole front of the crater is one smooth rise: from the flat ground up to the edge, lowest in the middle
    if (t < 1.4) {
      const far = Math.hypot(ICE.x, ICE.z);
      const along = (x * ICE.x + z * ICE.z) / far;
      const side = (x * ICE.z - z * ICE.x) / far;
      const e = t + (edgeT(x, z) - t) * 0.35; // the edge a little less broken than the wall below it
      const out = (e - 1) * ICE.r; // metres from the edge, towards the base
      const w = (1 - smooth(900, 1250, Math.abs(side))) * smooth(0, 60, along) * (1 - smooth(280, 420, out)) * smooth(0.9, 0.97, e);
      if (w > 0) {
        const crest = 7 + 22 * smooth(90, 320, Math.abs(side)) + (fbm(side * 0.006 + 41, 3.7, 3) - 0.5) * 7;
        let even = crest * (1 - smooth(0, 175, Math.max(0, out))) + (fbm(x * 0.04, z * 0.04, 4) - 0.5) * 0.7;
        // and at three places the edge stands a little higher, as soft rises
        for (const [at, wide, up] of [[-165, 50, 13], [25, 36, 10], [190, 55, 14]]) even += up * Math.exp(-(((side - at) / wide) ** 2)) * Math.exp(-((out / 45) ** 2));
        // the edge is broken and uneven, upwards only: knolls, blocks and notches, less where the rover's way meets it
        const lively = (0.45 + 0.55 * smooth(12, 60, Math.abs(side))) * Math.exp(-((out / 65) ** 2));
        even += lively * (Math.max(0, fbm(x * 0.017 + 3, z * 0.017 + 8, 4) - 0.38) * 75 + Math.max(0, fbm(x * 0.055 + 9, z * 0.055 + 2, 3) - 0.45) * 24);
        // and the slope below it has flat swells
        even += Math.max(0, fbm(x * 0.013 + 27, z * 0.013 + 5, 4) - 0.45) * 17 * smooth(175, 90, Math.max(0, out));
        if (e < 1) even -= 950 * ((1 - smooth(0.45, 1, e)) * 0.8 + (1 - e * e) * 0.2);
        h += (even - h) * w;
      }
    }
    if (dist < 7200) {
      const inside = mare ? 1 : smooth(20, 45, (t - 1) * ICE.r); // none on the edge itself or in the big crater
      if (inside > 0)
        for (const c of CRATER_GRID.get(craterCell(x, z)) ?? []) {
          const dx = x - c.x;
          const dz = z - c.z;
          if (Math.abs(dx) > c.r * 2 || Math.abs(dz) > c.r * 2) continue;
          const u = Math.hypot(dx, dz) / c.r;
          if (u > 2) continue;
          // a young one: a steep bowl, a sharp crest; an old one: a flat dish with a soft, low edge. The outline is never a circle.
          const v = u * (1 + (fbm(x * (1.4 / c.r) + c.x, z * (1.4 / c.r) + c.z, 3) - 0.5) * 0.45 + (fbm(x * 0.09, z * 0.09, 3) - 0.5) * 0.12);
          const crest = c.d * (c.young ? 0.3 : 0.16);
          const dent =
            v < 1 ? Math.max(-c.d * 0.82, -c.d + (c.d + crest) * Math.pow(v, c.young ? 3.4 : 2.2)) : crest * Math.exp(-(v - 1) / (c.young ? 0.22 : 0.42));
          h += dent * inside;
        }
    }
    h *= smooth(48, 110, dist);
    // two humps on the edge that stood out as a pair: each taken down, not by the same amount
    for (const [hx, hz, wide, by] of [[-545, 52, 75, 17], [-316, -68, 55, 25]]) {
      const q = ((x - hx) ** 2 + (z - hz) ** 2) / (wide * wide);
      if (q < 6) h -= by * Math.exp(-q);
    }
    // the Malapert massif: the base stands on its top, the land falls away by hundreds of metres all round (not into the big crater in front,
    // where the ice is and the rover drives)
    if (massif) h -= 700 * smooth(170, 1700, dist) * smooth(1.15, 1.55, t);
    // far mountains all round, as at the south pole (from the top of Malapert they lie low); on the mare only low hills far off, the edge of the
    // plain. Behind them the ground sinks away, so the edge of the model is never seen
    if (dist > 4500) {
      const a = Math.atan2(z, x);
      const peak = (mare ? 30 : massif ? 60 : 150) + (mare ? 110 : massif ? 380 : 700) * fbm(Math.cos(a) * 5 + 2, Math.sin(a) * 5 + 8, 5);
      h += peak * Math.exp(-(((dist - 7200) / 1000) ** 2)) * (0.8 + 0.4 * fbm(x * 0.006, z * 0.006, 4));
      h -= smooth(7800, 8700, dist) * 420;
    }
    return h;
  };
  // (a phone gets a coarser net: it is worked out on the phone while the page opens)
  const SEG = Math.min(window.innerWidth, window.innerHeight) < 700 ? 420 : 560;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  // the net is fine around the base (under 4 m) and wider far off
  const spread = (v) => {
    const u = v / (SIZE / 2);
    return (SIZE / 2) * (0.15 * u + 0.85 * u * u * u);
  };
  for (let i = 0; i < pos.count; i++) {
    const x = spread(pos.getX(i));
    const z = spread(pos.getZ(i));
    pos.setXYZ(i, x, groundY(x, z), z);
  }
  geo.computeVertexNormals();
  const col = new Float32Array(pos.count * 3);
  const nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const slope = 1 - nor.getY(i);
    let bright = 0.8 + 0.4 * fbm(pos.getX(i) * 0.0022 + 12, pos.getZ(i) * 0.0022 + 1, 4); // darker and lighter stretches of ground
    for (const c of CRATER_GRID.get(craterCell(pos.getX(i), pos.getZ(i))) ?? []) {
      if (!c.young) continue;
      const v = Math.hypot(pos.getX(i) - c.x, pos.getZ(i) - c.z) / c.r;
      if (v < 2) bright += 0.4 * Math.exp(-(((v - 1.05) / 0.45) ** 2)) * (0.4 + 1.2 * fbm(pos.getX(i) * 0.08, pos.getZ(i) * 0.08, 3));
    }
    const k = Math.min(1.45, (0.86 + 0.34 * fbm(pos.getX(i) * 0.03, pos.getZ(i) * 0.03 + 7, 3) + 1.4 * slope) * bright);
    // inside the big crater: dark, with a cold blue tint where the ice is
    const ti = mare ? 9 : iceT(pos.getX(i), pos.getZ(i));
    const inside = 1 - smooth(0.82, 1.0, ti);
    const ice = inside * (0.5 + 0.5 * fbm(pos.getX(i) * 0.05, pos.getZ(i) * 0.05 + 3, 3));
    const kk = k * (1 - 0.8 * inside);
    col[i * 3] = kk * (1 - 0.18 * ice);
    col[i * 3 + 1] = kk * (0.99 + 0.02 * ice);
    col[i * 3 + 2] = kk * (0.96 + 0.5 * ice);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 4, -pos.getZ(i) / 4); // a picture of 4 m
  return { geo, groundY };
}

// What the scene draws, by the weight of the device. A computer has everything; a phone starts lean (a phone closed the page while the base was built).
// What was left out can be switched on again through the address: ?mb=shadow,bloom,rocks (or ?mb=all), one by one, to see what a phone still carries.
const MB_PHONE = Math.min(window.innerWidth, window.innerHeight) < 700;
const MB_FLAGS = new Set(((/[?&]mb=([a-z,]*)/.exec(location.search) ?? [])[1] ?? "").split(","));
const MB_ON = (name) => !MB_PHONE || MB_FLAGS.has(name) || MB_FLAGS.has("all");
const MB = { shadow: MB_ON("shadow"), bloom: MB_ON("bloom"), rocks: MB_ON("rocks") };
// what was switched on by a tap is for that one visit: every opening starts lean again (before, shadows and rocks switched on once stayed on for
// the next landing in the same page, and a phone that had managed the first visit could not hold the second)
const MB_START = { ...MB };
function makeRocks(groundY, rnd, tex, N = 1700) {
  // N: the last 800 lie along the rim of the big crater
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const k = 0.72 + 0.55 * vnoise(x * 2.3 + 5, y * 2.3 + z * 1.7);
    p.setXYZ(i, x * k, y * k * 0.8, z * k);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0x8e8b86, map: tex, bumpMap: tex, bumpScale: 2, roughness: 1, flatShading: true });
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  let heap = null; // the heap of boulders at the edge that is being laid
  for (let i = 0; i < N; i++) {
    const r = 0.07 + Math.pow(rnd(), 3.6) * 1.7;
    const a = rnd() * Math.PI * 2;
    const dist = 4 + Math.pow(rnd(), 0.8) * 470;
    const near = dist < 34 && r > 0.22;
    let x = Math.cos(a) * (near ? dist + 40 : dist);
    let z = Math.sin(a) * (near ? dist + 40 : dist);
    let size = r;
    if (i >= 900) {
      const out = ICE.r * (0.8 + rnd() * 0.45);
      x = ICE.x + Math.cos(a) * out;
      z = ICE.z + Math.sin(a) * out;
      size = 0.5 + Math.pow(rnd(), 3) * 6;
      if (Math.hypot(x, z) < 90) size = 0.02; // the base stays clear
    }
    {
      const far = Math.hypot(ICE.x, ICE.z);
      const onTrack = Math.abs(x * ICE.z - z * ICE.x) / far < 12 && clearWay(x, z) > 0.3;
      if (onTrack) size = Math.min(size, 0.14);
      else if (clearWay(x, z) > 0.5) size = Math.min(size, 0.7);
    }
    if (i >= 760 && i < 900) {
      const far = Math.hypot(ICE.x, ICE.z);
      if (i % 9 === 4 || !heap) heap = { side: (rnd() - 0.5) * 560, back: Math.pow(rnd(), 2) * 55, wide: 5 + rnd() * 22 };
      const side = heap.side + (rnd() - 0.5) * heap.wide * 2;
      let along = 0;
      do {
        along += 3;
        x = (ICE.x * along - ICE.z * side) / far;
        z = (ICE.z * along + ICE.x * side) / far;
      } while (along < 900 && edgeT(x, z) > 1.004);
      const back = heap.back + (rnd() - 0.4) * heap.wide;
      x -= (ICE.x / far) * back;
      z -= (ICE.z / far) * back;
      size = Math.abs(side) < 12 ? 0.14 : 0.25 + Math.pow(rnd(), 5) * 4.2; // many small stones, few boulders
    }
    e.set(rnd() * 6, rnd() * 6, rnd() * 6);
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(x, groundY(x, z) - size * 0.25, z), q, new THREE.Vector3(size * (0.8 + rnd() * 0.5), size * (0.55 + rnd() * 0.4), size * (0.8 + rnd() * 0.5)));
    mesh.setMatrixAt(i, m);
  }
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// the reflections in the metal: black sky, grey ground, a very bright Sun and the blue-white Earth
function lunarEnv(renderer, sunDir, earthDir) {
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.SphereGeometry(100, 24, 12), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide })));
  const ground = new THREE.Mesh(new THREE.CircleGeometry(100, 32), new THREE.MeshBasicMaterial({ color: 0x6f6e6a }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -3;
  room.add(ground);
  const plate = (dir, w, c) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    p.position.copy(dir).multiplyScalar(80);
    p.lookAt(0, 0, 0);
    room.add(p);
  };
  plate(sunDir, 14, new THREE.Color(70, 64, 56));
  plate(earthDir, 9, new THREE.Color(1.4, 2.2, 3.4));
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(room, 0.02).texture;
  pm.dispose();
  return env;
}

// the skins of the rover VIPER, painted once: crinkled gold foil, a blue field of solar cells with silver lines and bus bars, a grey body panel with
// screws and seams, and rubber with a fine grain; all with a light coat of Moon dust
let suitGrey = null;
let suitRing = null;
let suitRed = null;
let suitBlue = null;
let suitGlass = null;
let roverSkin = null;
function roverMaterials() {
  if (roverSkin) return roverSkin;
  const hash = (x, y) => {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const vn = (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    return hash(xi, yi) * (1 - u) * (1 - v) + hash(xi + 1, yi) * u * (1 - v) + hash(xi, yi + 1) * (1 - u) * v + hash(xi + 1, yi + 1) * u * v;
  };
  const S = 512;
  const paint = (fn, srgb = true) => {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d");
    const img = g.createImageData(S, S);
    for (let py = 0; py < S; py++)
      for (let px = 0; px < S; px++) {
        const [r, gg, b] = fn(px / S, py / S, px, py);
        const i = (py * S + px) * 4;
        img.data[i] = Math.max(0, Math.min(255, r));
        img.data[i + 1] = Math.max(0, Math.min(255, gg));
        img.data[i + 2] = Math.max(0, Math.min(255, b));
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const dust = (u, v) => vn(u * 90, v * 90) * 0.6 + vn(u * 31, v * 31) * 0.4; // fine dust
  // the foil: creases are ridged noise
  const crease = (u, v) => {
    let a = 0;
    let amp = 0.55;
    for (let o = 0; o < 4; o++) {
      a += (1 - Math.abs(vn(u * 7 * 2 ** o, v * 7 * 2 ** o) * 2 - 1)) * amp;
      amp *= 0.5;
    }
    return a;
  };
  const foilMap = paint((u, v) => {
    const k = crease(u, v);
    const d = dust(u, v);
    const t = Math.min(1, Math.max(0, k * 1.15 - 0.2));
    return [150 + t * 105 - d * 18, 104 + t * 82 - d * 18, 28 + t * 50 - d * 14];
  });
  const foilBump = paint((u, v) => {
    const k = crease(u, v) * 255;
    return [k, k, k];
  }, false);
  // the solar cells: 10 x 10 cells with silver gaps and a bus bar down every cell
  const cellMap = paint((u, v, px, py) => {
    const N = 10;
    const cu = (u * N) % 1;
    const cv = (v * N) % 1;
    const id = Math.floor(u * N) + Math.floor(v * N) * N;
    const shade = 0.82 + hash(id, 7) * 0.3;
    const gap = cu < 0.04 || cu > 0.96 || cv < 0.04 || cv > 0.96;
    const bar = Math.abs(cu - 0.33) < 0.012 || Math.abs(cu - 0.66) < 0.012;
    const grid = Math.abs(((cv * 14) % 1) - 0.5) < 0.04 ? 0.88 : 1;
    const d = dust(u, v);
    if (gap) return [176 - d * 20, 184 - d * 20, 200 - d * 20];
    if (bar) return [150 - d * 20, 160 - d * 20, 182 - d * 20];
    const sh = shade * grid;
    return [(18 + 18 * cv) * sh + d * 16, (44 + 30 * cv) * sh + d * 16, (118 + 40 * cv) * sh + d * 14];
  });
  const cellBump = paint((u, v) => {
    const N = 10;
    const cu = (u * N) % 1;
    const cv = (v * N) % 1;
    const gap = cu < 0.04 || cu > 0.96 || cv < 0.04 || cv > 0.96;
    const k = gap ? 40 : 200;
    return [k, k, k];
  }, false);
  // a grey body panel with seams and screws
  const panelMap = paint((u, v) => {
    const seam = Math.abs(((u * 2) % 1) - 0.5) > 0.485 || Math.abs(((v * 2) % 1) - 0.5) > 0.485;
    const sx = (u * 8) % 1;
    const sy = (v * 8) % 1;
    const screw = Math.hypot(sx - 0.5, sy - 0.5) < 0.05 && (Math.floor(u * 8) + Math.floor(v * 8)) % 2 === 0;
    const d = dust(u, v);
    const base = 128 + vn(u * 12, v * 12) * 22 - d * 26;
    if (seam) return [58, 60, 66];
    if (screw) return [96, 98, 104];
    return [base, base + 2, base + 8];
  });
  const rubberMap = paint((u, v) => {
    const k = 40 + vn(u * 60, v * 60) * 30 + dust(u, v) * 30;
    return [k, k, k + 2];
  });
  const mk = (o) => new THREE.MeshStandardMaterial(o);
  const rep = (t, a, b) => {
    const c = t.clone();
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(a, b);
    c.needsUpdate = true;
    return c;
  };
  roverSkin = {
    foil: mk({ map: rep(foilMap, 2, 2), bumpMap: rep(foilBump, 2, 2), bumpScale: 2.2, roughness: 0.3, metalness: 0.75 }),
    cells: mk({ map: rep(cellMap, 4, 1), bumpMap: rep(cellBump, 4, 1), bumpScale: 1.2, roughness: 0.28, metalness: 0.5 }), // the hull has four sides: the picture is laid once on each, so that the lines run straight round the corners
    panel: mk({ map: rep(panelMap, 2, 1), roughness: 0.55, metalness: 0.5 }),
    rubber: mk({ map: rep(rubberMap, 2, 1), roughness: 0.95, metalness: 0.0 }),
  };
  return roverSkin;
}

// the rovers to choose from: name and one true line each
const ROVER_TEXT = {
  en: { viper: ["VIPER", "VIPER (NASA, planned): looks for water ice at the south pole, with a drill at the front."], ltv: ["LTV", "The Lunar Terrain Vehicle (NASA, planned for Artemis): an open rover for two astronauts, on a longer way than the Apollo rover."], pragyan: ["Pragyan", "Pragyan (India, 2023): a rover of 26 kg, the first near the south pole of the Moon."], lrv: ["Apollo rover", "The Apollo rover (1971 to 1972) carried two astronauts; on Apollo 17 it drove 36 km in all."], lunokhod: ["Lunokhod", "Lunokhod 2 (1973) drove 39 km on the Moon, steered from the Earth."], yutu: ["Yutu-2", "Yutu-2 (since 2019) drives on the far side of the Moon, the first rover there."] },
  de: { viper: ["VIPER", "VIPER (NASA, geplant): sucht Wassereis am Südpol, mit einem Bohrer vorn."], ltv: ["LTV", "Das Lunar Terrain Vehicle (NASA, für Artemis geplant): ein offener Rover für zwei Astronauten, für weitere Wege als der Apollo-Rover."], pragyan: ["Pragyan", "Pragyan (Indien, 2023): ein Rover von 26 kg, der erste nahe dem Südpol des Mondes."], lrv: ["Apollo-Rover", "Der Apollo-Rover (1971 bis 1972) trug zwei Astronauten; bei Apollo 17 fuhr er insgesamt 36 km."], lunokhod: ["Lunochod", "Lunochod 2 (1973) fuhr 39 km auf dem Mond, von der Erde aus gesteuert."], yutu: ["Yutu-2", "Yutu-2 (seit 2019) fährt auf der Rückseite des Mondes, als erster Rover dort."] },
  ja: { viper: ["VIPER", "VIPER(NASA、計画中):南極で水の氷を探す。前にドリルがあります。"], ltv: ["LTV", "月面地形車両LTV(NASA、アルテミス向けに計画中):宇宙飛行士2人用のオープンな車両。"], pragyan: ["プラギャン", "プラギャン(インド、2023年):重さ26 kgのローバーで、月の南極近くで初めて活動しました。"], lrv: ["アポロ月面車", "アポロ月面車(1971〜1972年)は宇宙飛行士2人を乗せ、アポロ17号では合計36 km走りました。"], lunokhod: ["ルノホート", "ルノホート2号(1973年)は月面を39 km走行し、地球から操縦されました。"], yutu: ["玉兎2号", "玉兎2号(2019年から)は月の裏側を走る、初めてのローバーです。"] },
  bg: { viper: ["VIPER", "VIPER (НАСА, планиран): търси воден лед при южния полюс, с бургия отпред."], ltv: ["LTV", "Лунният теренен автомобил (НАСА, планиран за Артемида): открит ровър за двама астронавти."], pragyan: ["Прагян", "Прагян (Индия, 2023): ровър от 26 кг, първият близо до южния полюс на Луната."], lrv: ["Аполо ровър", "Роверът на Аполо (1971 до 1972) возеше двама астронавти; при Аполо 17 изминава общо 36 км."], lunokhod: ["Луноход", "Луноход 2 (1973) измина 39 км по Луната, управляван от Земята."], yutu: ["Юту-2", "Юту-2 (от 2019) кара по обратната страна на Луната, първият ровър там."] },
};

// the texts of driving the rover
// the short words of the one-line read-out on a phone: "Ice · 240 m · Load 45 %"
const DRIVE_SHORT = {
  en: { ice: "Ice", survey: "Survey point", base: "Base", unload: "Unloading", drill: "Drilling", done: "Done", load: "Load" },
  de: { ice: "Eis", survey: "Messpunkt", base: "Basis", unload: "Abladen", drill: "Bohren", done: "Geschafft", load: "Ladung" },
  ja: { ice: "氷", survey: "測定地点", base: "基地", unload: "荷降ろし", drill: "掘削", done: "完了", load: "積荷" },
  bg: { ice: "Лед", survey: "Точка", base: "База", unload: "Разтоварване", drill: "Пробиване", done: "Готово", load: "Товар" },
};
const DRIVE_TEXT = {
  en: { btn: "Drive the rover", stop: "Stop driving", go: "Drive to the ice in the crater (blue marker)", goSurvey: "Drive to the survey point (blue marker)", drill: "Drilling: hold still", unload: "Unloading: stand still", load: "Load", empty: "empty", full: "full", again: "Drive to the ice again for the next load", back: "Load full: follow the blue marker to the unloading place", done: "Mission done: ice brought home!", doneSurvey: "Mission done: survey finished!", gain: (n) => `+${n} days of supply for the base`, mine: "The ice mine", mineInfo: (n) => `Works on its own: about +${n} days of supply every day, as long as there is a crew. The rover brings more by hand.`, fetch: "Fetch ice with the rover", noRover: "No rover on the base yet (mission 4).", noCrew: "Nobody on the base yet to run the mine.", farm: "The greenhouse", farmInfo: (c, y, g) => `Water costs ${c} days of the stock. After ${g} days on the base the plants are ripe and feed the crew for ${y} days.`, water: "Water the plants", harvest: "Harvest", growing: (p) => `The plants are growing: ${p} %`, noStock: "Not enough water in the stock.", noBase: "The base has not started yet.", ripe: "The plants are ripe!" },
  de: { btn: "Rover fahren", stop: "Fahren beenden", go: "Fahre zum Eis im Krater (blaue Markierung)", goSurvey: "Fahre zum Messpunkt (blaue Markierung)", drill: "Bohren: stehen bleiben", unload: "Abladen: stehen bleiben", load: "Ladung", empty: "leer", full: "voll", again: "Fahr wieder zum Eis für die nächste Ladung", back: "Ladung voll: folge der blauen Markierung zum Abladeplatz", done: "Mission geschafft: Eis geholt!", doneSurvey: "Mission geschafft: Messung fertig!", gain: (n) => `+${n} Tage Vorrat für die Basis`, mine: "Die Eis-Mine", mineInfo: (n) => `Arbeitet von selbst: etwa +${n} Tage Vorrat pro Tag, solange eine Crew da ist. Der Rover holt von Hand mehr.`, fetch: "Eis mit dem Rover holen", noRover: "Noch kein Rover auf der Basis (Mission 4).", noCrew: "Noch niemand auf der Basis, der die Mine bedient.", farm: "Das Gewächshaus", farmInfo: (c, y, g) => `Gießen kostet ${c} Tage vom Vorrat. Nach ${g} Tagen auf der Basis sind die Pflanzen reif und ernähren die Crew für ${y} Tage.`, water: "Pflanzen gießen", harvest: "Ernten", growing: (p) => `Die Pflanzen wachsen: ${p} %`, noStock: "Zu wenig Wasser im Vorrat.", noBase: "Die Basis hat noch nicht begonnen.", ripe: "Die Pflanzen sind reif!" },
  ja: { btn: "ローバーを運転", stop: "運転をやめる", go: "クレーターの氷へ(青い目印)", goSurvey: "測定地点へ(青い目印)", drill: "掘削中:止まったまま", unload: "荷降ろし中: 止まってください", load: "積荷", empty: "空", full: "満載", again: "次の積荷のためにもう一度氷へ", back: "満載: 青い目印に従って荷降ろし場所へ", done: "ミッション達成:氷を持ち帰った!", doneSurvey: "ミッション達成:測定完了!", gain: (n) => `基地の備蓄が${n}日分増えた`, mine: "氷の採掘機", mineInfo: (n) => `自動で動きます。乗員がいる間、毎日約${n}日分の備蓄。ローバーなら手で多く運べます。`, fetch: "ローバーで氷を取りに行く", noRover: "基地にまだローバーがありません(ミッション4)。", noCrew: "採掘機を動かす人がまだいません。", farm: "温室", farmInfo: (c, y, g) => `水やりは備蓄${c}日分。基地で${g}日たつと実り、乗員を${y}日養います。`, water: "水をやる", harvest: "収穫する", growing: (p) => `育っています:${p} %`, noStock: "備蓄の水が足りません。", noBase: "基地はまだ始まっていません。", ripe: "実りました!" },
  bg: { btn: "Карай ровъра", stop: "Спри", go: "Карай до леда в кратера (синия знак)", goSurvey: "Карай до точката за измерване (синия знак)", drill: "Пробиване: стой на място", unload: "Разтоварване: спри", load: "Товар", empty: "празно", full: "пълно", again: "Карай пак до леда за следващия товар", back: "Товарът е пълен: следвай синия маркер до мястото за разтоварване", done: "Мисията е изпълнена: ледът е донесен!", doneSurvey: "Мисията е изпълнена: измерването е готово!", gain: (n) => `+${n} дни запас за базата`, mine: "Ледената мина", mineInfo: (n) => `Работи сама: около +${n} дни запас всеки ден, докато има екипаж. Роверът носи повече на ръка.`, fetch: "Донеси лед с ровъра", noRover: "Още няма ровър на базата (мисия 4).", noCrew: "Още няма кой да обслужва мината.", farm: "Оранжерията", farmInfo: (c, y, g) => `Поливането струва ${c} дни от запаса. След ${g} дни на базата растенията зреят и хранят екипажа ${y} дни.`, water: "Полей растенията", harvest: "Бране", growing: (p) => `Растенията растат: ${p} %`, noStock: "Няма достатъчно вода в запаса.", noBase: "Базата още не е започнала.", ripe: "Растенията са зрели!" },
};

// ---------------------------------------------------------------- the open island: the Moon base
// the words of the live view (mission control)
const EDIT_TEXT = {
  en: { drive: { rover: "Drive the rover", ltv: "Drive the moon car", excavator: "Drive the excavator" }, stopDrive: "Stop driving", edit: "✎ Arrange the base", done: "✔ Done", reset: "Reset", hint: "Tap a part and drag it over the ground. The arrows turn it.", picked: (id) => `Selected: ${id}. Drag it, or turn it with the arrows.`, rotL: "Turn left", rotR: "Turn right" },
  de: { drive: { rover: "Rover fahren", ltv: "Mondauto fahren", excavator: "Bagger fahren" }, stopDrive: "Fahren beenden", edit: "✎ Basis gestalten", done: "✔ Fertig", reset: "Zurücksetzen", hint: "Tippe ein Teil an und ziehe es über den Boden. Mit den Pfeilen drehst du es.", picked: (id) => `Gewählt: ${id}. Ziehen oder mit den Pfeilen drehen.`, rotL: "Nach links drehen", rotR: "Nach rechts drehen" },
  ja: { drive: { rover: "ローバーを運転", ltv: "月面車を運転", excavator: "掘削機を運転" }, stopDrive: "運転をやめる", edit: "✎ 基地を配置する", done: "✔ 完了", reset: "元に戻す", hint: "パーツをタップして地面の上でドラッグします。矢印で回転します。", picked: (id) => `選択中: ${id}。ドラッグするか、矢印で回転します。`, rotL: "左へ回す", rotR: "右へ回す" },
  bg: { drive: { rover: "Карай ровъра", ltv: "Карай лунния автомобил", excavator: "Карай багера" }, stopDrive: "Спри", edit: "✎ Подреди базата", done: "✔ Готово", reset: "Начално място", hint: "Докосни част и я влачи по земята. Със стрелките я въртиш.", picked: (id) => `Избрано: ${id}. Влачи или върти със стрелките.`, rotL: "Завърти наляво", rotR: "Завърти надясно" },
};
// the overview of the live base: the numbers of the base and one card for every building (tap: the camera flies there and the card of the building opens)
const GFX_TEXT = {
  en: { head: "Extras for a strong device", icon: { shadow: "🌓", bloom: "✨", rocks: "🪨" }, name: { shadow: "Shadows", bloom: "Glow", rocks: "Many rocks" }, on: "on · tap to switch off", off: "tap to load", busy: "loading …" },
  de: { head: "Extras für ein starkes Gerät", icon: { shadow: "🌓", bloom: "✨", rocks: "🪨" }, name: { shadow: "Schatten", bloom: "Leuchten", rocks: "Viele Felsen" }, on: "an · tippen zum Ausschalten", off: "tippen zum Nachladen", busy: "lädt …" },
  ja: { head: "高性能な端末向けの追加機能", icon: { shadow: "🌓", bloom: "✨", rocks: "🪨" }, name: { shadow: "影", bloom: "輝き", rocks: "たくさんの岩" }, on: "オン · タップでオフ", off: "タップして読み込み", busy: "読み込み中 …" },
  bg: { head: "Допълнения за мощно устройство", icon: { shadow: "🌓", bloom: "✨", rocks: "🪨" }, name: { shadow: "Сенки", bloom: "Сияние", rocks: "Много скали" }, on: "включено · докосни за изключване", off: "докосни за зареждане", busy: "зарежда …" },
};
// the names of the live view on Mars: the plant makes methane (Sabatier), the car is a pressurised rover, and there is the oxygen plant (MOXIE)
const MARS_OV = {
  en: { name: { oxygen: "Oxygen plant", plant: "Methane plant", ltv: "Pressurised rover" }, desc: { oxygen: "Draws in the thin Mars air, which is almost all carbon dioxide, and splits it into oxygen and carbon monoxide, as MOXIE did on Perseverance. The crew breathes the oxygen; it needs power all the time.", plant: "Makes methane and oxygen from the carbon dioxide of the air and the water of the ice mine (Sabatier): the propellant for the way home, kept in the depot.", ltv: "A rover with a cabin under pressure: the crew drives without suits, far out from the base." } },
  de: { name: { oxygen: "Sauerstoff-Anlage", plant: "Methan-Anlage", ltv: "Druck-Rover" }, desc: { oxygen: "Saugt die dünne Marsluft an, die fast nur aus Kohlendioxid besteht, und spaltet sie in Sauerstoff und Kohlenmonoxid, wie MOXIE auf Perseverance. Die Crew atmet den Sauerstoff; die Anlage braucht immer Strom.", plant: "Macht aus dem Kohlendioxid der Luft und dem Wasser der Eis-Mine Methan und Sauerstoff (Sabatier): der Treibstoff für den Heimweg, gelagert im Depot.", ltv: "Ein Rover mit einer Kabine unter Druck: Die Crew fährt ohne Raumanzug, weit weg von der Basis." } },
  ja: { name: { oxygen: "酸素プラント", plant: "メタンプラント", ltv: "与圧ローバー" }, desc: { oxygen: "ほとんど二酸化炭素の薄い火星の空気を吸い込み、酸素と一酸化炭素に分けます。パーサヴィアランスのMOXIEと同じしくみです。クルーはこの酸素を吸います。いつも電力が必要です。", plant: "空気中の二酸化炭素と氷の鉱山の水からメタンと酸素を作ります(サバティエ反応)。帰り道の推進剤としてデポにためます。", ltv: "キャビンに空気が入ったローバー。宇宙服なしで基地から遠くまで走れます。" } },
  bg: { name: { oxygen: "Кислородна инсталация", plant: "Метанова инсталация", ltv: "Херметичен роувър" }, desc: { oxygen: "Всмуква редкия марсиански въздух, който е почти само въглероден диоксид, и го разделя на кислород и въглероден оксид, като MOXIE на Perseverance. Екипажът диша кислорода; инсталацията винаги иска ток.", plant: "Прави метан и кислород от въглеродния диоксид във въздуха и водата от ледената мина (Сабатие): горивото за пътя към дома, в депото.", ltv: "Роувър с кабина под налягане: екипажът кара без скафандри, далеч от базата." } },
};
const OV_TEXT = {
  en: {
    stats: { day: "Day", power: "Power", air: "Air", crew: "Crew", stock: "Stock" }, days: "days", none: "The base has not started yet.", buildings: "Buildings", tap: "Tap a building: it shows what it can do.",
    state: { ready: "ready", landed: "landed", growing: (p) => `growing ${p} %`, ripe: "ripe", empty: "not planted", crew: (c, m) => `${c} crew · ${m} modules` },
    name: { plant: "Propellant plant", hub: "Living modules", solar: "Solar panels", battery: "Batteries", reactor: "Reactor", mine: "Ice mine", farm: "Greenhouse", scope: "Radio telescope", rover: "Rover", ltv: "Moon car", lander: "Landing pad" },
    desc: { plant: "Splits the water of the ice mine into hydrogen and oxygen and cools both until they are liquid: the propellant of the rockets, kept in the depot.", hub: "Here the crew lives and sleeps. Every module holds air for four people and is the heart of the base.", solar: "Panels make power in the sunlight. In the long night of the Moon they stand still: then the batteries carry the base.", battery: "Stores the power of the day for the night, which lasts 14 days at the equator and almost as long at the pole.", reactor: "A small fission reactor makes power day and night, whatever the Sun does (NASA Fission Surface Power).", mine: "Heats ice from the crater and makes water and air. A working mine feeds the stock.", farm: "Plants make fresh food and oxygen. They need water and a few days of time.", scope: "A radio telescope on the far side listens to the early universe: no noise from Earth reaches it there.", rover: "A small rover for the way to the crater. It brings samples of ice to the base.", ltv: "An open car for two astronauts, for longer ways than the rover.", lander: "Here the rockets land and take off. Cargo is unloaded here." },
    pad: { fleet: (t, a, l) => `${t} rocket(s) · ${a} on the way home · ${l} item(s) loaded`, back: (m) => `back in ${m}`, call: "Request a transport rocket", none: "No rocket built yet: build one in the rocket workshop.", hint: "Mission control loads the cargo and starts the flight." },
    pw: { dust: (p, l) => `Dust on the panels: ${p} % · ${l} % less power`, wipe: "Wipe the panels", clean: "The panels are clean.", noCrew: "Nobody on the base to do it.", night: (r) => `Night reserve: ${r} % of what the base needs`, nightOk: "The batteries carry the base through the night.", nightLow: "Too little for the whole night: add batteries or panels.", saverOn: "Saving mode is on: the base uses 20 % less.", saverOff: "Saving mode switches off what can wait (-20 % load).", saver: "Switch saving mode on", saverStop: "Switch saving mode off", made: (a, l) => `Power made ${a} kW · needed ${l} kW (average)` },
    cr: { health: "Health", air: "Air", energy: "Power", stock: "Stock", rest: "Let the crew rest", wait: (d) => `Next rest in ${d} day(s).`, fit: "The crew is fit: no rest needed.", gain: (g) => `A day of rest: health +${g} %. It can be done every second day of the base.`, incident: "Something is wrong on the base: see the report in mission control.", noBase: "The base has not started yet." },
    rx: { boost: "Boost on: +30 % power, but it wears faster.", normal: "Normal operation: steady power, slow wear.", wear: (p) => `Wear: ${p} %`, wearBad: "The wear takes away power: service it.", on: "Switch boost on", off: "Switch boost off", service: "Service the reactor", noCrew: "Nobody on the base to service it.", ok: "Nothing to service yet." },
    pl: { rule: (kg, kw) => `It takes the water of one ice mine (40 kg a day) and makes ${kg} kg of propellant a day from it. It needs ${kw} kW of power the base does not use.`, depot: (kg) => `Depot: ${kg} kg of propellant`, on: "Running", why: { mine: "Stopped: no ice mine on ice", crew: "Stopped: nobody lives on the base", drill: "Stopped: the drill of the mine is broken", off: "Switched off", stock: (n) => `Paused: the stock is low, the crew needs the water (it runs above ${n} days)`, power: (kw, m2) => `Stopped: ${kw} kW of power are missing (about ${m2} m² of panels more, see the loading list)` }, onBtn: "Switch on", offBtn: "Switch off", hint: "While it runs, the water of one mine goes to the plant instead of the stock." },
    sc: { night: "It is night on the far side: the telescope can listen.", day: (d) => `It is day: the telescope listens again in ${d} day(s) (at night).`, points: (n) => `Research: ${n} observation(s)`, go: "Start an observation", done: "Observation done today. Next one tomorrow.", low: "Not enough power for the telescope.", hint: "One observation a day, only at night." },
    inside: "🚪 Go inside",
    drive: "Drive it",
  },
  de: {
    stats: { day: "Tag", power: "Strom", air: "Luft", crew: "Crew", stock: "Vorrat" }, days: "Tage", none: "Die Basis hat noch nicht begonnen.", buildings: "Gebäude", tap: "Tippe ein Gebäude an: es zeigt, was es kann.",
    state: { ready: "bereit", landed: "gelandet", growing: (p) => `wächst ${p} %`, ripe: "reif", empty: "nicht gepflanzt", crew: (c, m) => `${c} Crew · ${m} Module` },
    name: { plant: "Treibstoff-Anlage", hub: "Wohnmodule", solar: "Solarpanele", battery: "Batterien", reactor: "Reaktor", mine: "Eis-Mine", farm: "Gewächshaus", scope: "Radioteleskop", rover: "Rover", ltv: "Mondauto", lander: "Landeplatz" },
    desc: { plant: "Spaltet das Wasser der Eis-Mine in Wasserstoff und Sauerstoff und kühlt beides, bis es flüssig ist: der Treibstoff der Raketen, gelagert im Depot.", hub: "Hier wohnt und schläft die Crew. Jedes Modul hält Luft für vier Menschen und ist das Herz der Basis.", solar: "Die Panele machen Strom im Sonnenlicht. In der langen Mondnacht stehen sie still: dann tragen die Batterien die Basis.", battery: "Speichert den Strom des Tages für die Nacht, die am Äquator 14 Tage dauert und am Pol fast so lang.", reactor: "Ein kleiner Spaltreaktor macht Tag und Nacht Strom, egal was die Sonne tut (NASA Fission Surface Power).", mine: "Erhitzt Eis aus dem Krater und macht Wasser und Luft. Eine Mine, die läuft, füllt den Vorrat.", farm: "Pflanzen machen frisches Essen und Sauerstoff. Sie brauchen Wasser und ein paar Tage Zeit.", scope: "Ein Radioteleskop auf der Rückseite lauscht dem frühen Universum: dort erreicht es kein Lärm von der Erde.", rover: "Ein kleiner Rover für den Weg zum Krater. Er bringt Eisproben zur Basis.", ltv: "Ein offenes Auto für zwei Astronauten, für weitere Wege als der Rover.", lander: "Hier landen und starten die Raketen. Hier wird die Fracht ausgeladen." },
    pad: { fleet: (t, a, l) => `${t} Rakete(n) · ${a} auf dem Rückweg · ${l} Posten geladen`, back: (m) => `zurück in ${m}`, call: "Transportrakete anfordern", none: "Noch keine Rakete gebaut: baue eine in der Raketen-Werkstatt.", hint: "In Mission Control lädst du die Fracht und startest den Flug." },
    pw: { dust: (p, l) => `Staub auf den Panelen: ${p} % · ${l} % weniger Strom`, wipe: "Panele abwischen", clean: "Die Panele sind sauber.", noCrew: "Niemand auf der Basis, der das tun kann.", night: (r) => `Nachtreserve: ${r} % von dem, was die Basis braucht`, nightOk: "Die Batterien tragen die Basis durch die Nacht.", nightLow: "Zu wenig für die ganze Nacht: mehr Batterien oder Panele.", saverOn: "Sparmodus ist an: die Basis braucht 20 % weniger.", saverOff: "Der Sparmodus schaltet ab, was warten kann (-20 % Verbrauch).", saver: "Sparmodus einschalten", saverStop: "Sparmodus ausschalten", made: (a, l) => `Strom erzeugt ${a} kW · gebraucht ${l} kW (Durchschnitt)` },
    cr: { health: "Gesundheit", air: "Luft", energy: "Strom", stock: "Vorrat", rest: "Crew ausruhen lassen", wait: (d) => `Nächste Ruhe in ${d} Tag(en).`, fit: "Die Crew ist fit: keine Ruhe nötig.", gain: (g) => `Ein Ruhetag: Gesundheit +${g} %. Möglich jeden zweiten Tag der Basis.`, incident: "Auf der Basis ist etwas los: Meldung in Mission Control.", noBase: "Die Basis hat noch nicht begonnen." },
    rx: { boost: "Boost an: +30 % Leistung, aber er nutzt sich schneller ab.", normal: "Normalbetrieb: gleichmäßiger Strom, langsamer Verschleiß.", wear: (p) => `Verschleiß: ${p} %`, wearBad: "Der Verschleiß nimmt Leistung: warten lassen.", on: "Boost einschalten", off: "Boost ausschalten", service: "Reaktor warten", noCrew: "Niemand auf der Basis, der ihn warten kann.", ok: "Noch nichts zu warten." },
    pl: { rule: (kg, kw) => `Sie nimmt das Wasser einer Eis-Mine (40 kg am Tag) und macht daraus ${kg} kg Treibstoff am Tag. Dafür braucht sie ${kw} kW Strom, den die Basis nicht braucht.`, depot: (kg) => `Depot: ${kg} kg Treibstoff`, on: "Läuft", why: { mine: "Steht: keine Eis-Mine auf Eis", crew: "Steht: niemand wohnt auf der Basis", drill: "Steht: der Bohrer der Mine ist kaputt", off: "Ausgeschaltet", stock: (n) => `Pause: der Vorrat ist knapp, die Crew braucht das Wasser (sie läuft ab über ${n} Tagen)`, power: (kw, m2) => `Steht: es fehlen ${kw} kW Strom (etwa ${m2} m² Solarpanele mehr, siehe Ladeliste)` }, onBtn: "Einschalten", offBtn: "Ausschalten", hint: "Solange sie läuft, geht das Wasser einer Mine in die Anlage statt in den Vorrat." },
    sc: { night: "Es ist Nacht auf der Rückseite: das Teleskop kann lauschen.", day: (d) => `Es ist Tag: das Teleskop lauscht wieder in ${d} Tag(en) (nachts).`, points: (n) => `Forschung: ${n} Beobachtung(en)`, go: "Beobachtung starten", done: "Heute schon beobachtet. Die nächste morgen.", low: "Zu wenig Strom für das Teleskop.", hint: "Eine Beobachtung pro Tag, nur nachts." },
    inside: "🚪 Hineingehen",
    drive: "Fahren",
  },
  ja: {
    stats: { day: "日", power: "電力", air: "空気", crew: "乗員", stock: "備蓄" }, days: "日", none: "基地はまだ始まっていません。", buildings: "建物", tap: "建物をタップすると、できることが表示されます。",
    state: { ready: "準備完了", landed: "着陸済み", growing: (p) => `成長中 ${p} %`, ripe: "実った", empty: "未植え", crew: (c, m) => `乗員${c}人 · モジュール${m}` },
    name: { plant: "推進剤プラント", hub: "居住モジュール", solar: "太陽電池", battery: "バッテリー", reactor: "原子炉", mine: "氷の採掘機", farm: "温室", scope: "電波望遠鏡", rover: "ローバー", ltv: "月面車", lander: "着陸台" },
    desc: { plant: "氷の鉱山の水を水素と酸素に分け、液体になるまで冷やします。ロケットの推進剤として貯蔵庫にためます。", hub: "乗員が暮らし、眠る場所。基地の心臓部です。", solar: "日光で電力を作ります。長い夜は止まり、バッテリーが基地を支えます。", battery: "昼の電力を夜のために貯めます。", reactor: "小さな原子炉が昼も夜も電力を作ります。", mine: "クレーターの氷から水と空気を作り、備蓄を満たします。", farm: "植物が新鮮な食べ物と酸素を作ります。水と数日が必要です。", scope: "裏側の電波望遠鏡が初期宇宙を聴きます。", rover: "クレーターへ行く小さなローバー。氷のサンプルを運びます。", ltv: "宇宙飛行士2人用のオープンカー。", lander: "ロケットが着陸し離陸する場所。" },
    pad: { fleet: (t, a, l) => `ロケット${t}機 · 帰還中${a}機 · 積み荷${l}件`, back: (m) => `あと${m}`, call: "輸送ロケットを要請する", none: "ロケットがまだありません。ロケット工房で作ってください。", hint: "ミッションコントロールで積み荷を選んで打ち上げます。" },
    pw: { dust: (p, l) => `パネルのほこり:${p} % · 電力${l} %減`, wipe: "パネルを拭く", clean: "パネルはきれいです。", noCrew: "作業する人が基地にいません。", night: (r) => `夜の備え:必要量の${r} %`, nightOk: "バッテリーで夜を越せます。", nightLow: "夜には足りません。バッテリーかパネルを増やして。", saverOn: "節電モード中:消費が20 %減ります。", saverOff: "節電モードは後回しにできるものを止めます(消費-20 %)。", saver: "節電モードをオン", saverStop: "節電モードをオフ", made: (a, l) => `発電${a} kW · 必要${l} kW(平均)` },
    cr: { health: "健康", air: "空気", energy: "電力", stock: "備蓄", rest: "乗員を休ませる", wait: (d) => `次の休息まであと${d}日。`, fit: "乗員は元気です。休息は不要。", gain: (g) => `休息日:健康+${g} %。基地の2日ごとに可能。`, incident: "基地で問題が起きています。ミッションコントロールを見てください。", noBase: "基地はまだ始まっていません。" },
    rx: { boost: "ブースト中:電力+30 %、ただし消耗が早い。", normal: "通常運転:安定した電力、消耗はゆっくり。", wear: (p) => `消耗:${p} %`, wearBad: "消耗で出力が落ちています。整備を。", on: "ブーストをオン", off: "ブーストをオフ", service: "原子炉を整備する", noCrew: "整備する人が基地にいません。", ok: "まだ整備は不要です。" },
    pl: { rule: (kg, kw) => `氷の鉱山1基の水(1日40 kg)から、1日 ${kg} kg の推進剤を作ります。基地が使わない電力が ${kw} kW 必要です。`, depot: (kg) => `貯蔵庫: 推進剤 ${kg} kg`, on: "稼働中", why: { mine: "停止中: 氷の上に鉱山がありません", crew: "停止中: 基地に誰もいません", drill: "停止中: 鉱山のドリルが壊れています", off: "オフ", stock: (n) => `一時停止: 備蓄が少なく、乗組員が水を必要としています(${n}日分を超えると稼働)`, power: (kw, m2) => `停止中: 電力が ${kw} kW 足りません(太陽電池をあと約 ${m2} m²、積み込みリストを参照)` }, onBtn: "オンにする", offBtn: "オフにする", hint: "稼働中は、鉱山1基の水が備蓄ではなくプラントに送られます。" },
    sc: { night: "裏側は夜です。望遠鏡が聴けます。", day: (d) => `昼です。あと${d}日で夜になり観測できます。`, points: (n) => `研究:観測${n}回`, go: "観測を始める", done: "今日の観測は終わり。次は明日。", low: "望遠鏡の電力が足りません。", hint: "観測は1日1回、夜だけ。" },
    inside: "🚪 中に入る",
    drive: "運転する",
  },
  bg: {
    stats: { day: "Ден", power: "Ток", air: "Въздух", crew: "Екипаж", stock: "Запас" }, days: "дни", none: "Базата още не е започнала.", buildings: "Сгради", tap: "Докосни сграда: тя показва какво може.",
    state: { ready: "готов", landed: "кацнал", growing: (p) => `расте ${p} %`, ripe: "зряло", empty: "не е засято", crew: (c, m) => `${c} души · ${m} модула` },
    name: { plant: "Инсталация за гориво", hub: "Жилищни модули", solar: "Слънчеви панели", battery: "Батерии", reactor: "Реактор", mine: "Ледена мина", farm: "Оранжерия", scope: "Радиотелескоп", rover: "Ровър", ltv: "Лунен автомобил", lander: "Площадка" },
    desc: { plant: "Разделя водата от ледената мина на водород и кислород и ги охлажда до течност: горивото на ракетите, съхранявано в депото.", hub: "Тук живее и спи екипажът. Сърцето на базата.", solar: "Панелите дават ток на светло. В дългата нощ батериите носят базата.", battery: "Пазят тока на деня за нощта.", reactor: "Малък реактор дава ток денем и нощем.", mine: "Топи лед от кратера и прави вода и въздух. Пълни запаса.", farm: "Растенията дават храна и кислород. Трябват им вода и няколко дни.", scope: "Радиотелескоп на обратната страна слуша ранната Вселена.", rover: "Малък ровър до кратера. Носи проби лед.", ltv: "Открита кола за двама астронавти.", lander: "Тук кацат и излитат ракетите." },
    pad: { fleet: (t, a, l) => `${t} ракети · ${a} на връщане · ${l} товара`, back: (m) => `след ${m}`, call: "Поискай транспортна ракета", none: "Още няма ракета: направи я в работилницата.", hint: "В Контрола на мисията зареждаш товара и започваш полета." },
    pw: { dust: (p, l) => `Прах по панелите: ${p} % · ${l} % по-малко ток`, wipe: "Избърши панелите", clean: "Панелите са чисти.", noCrew: "Няма кой да го направи.", night: (r) => `Резерв за нощта: ${r} % от нужното`, nightOk: "Батериите издържат нощта.", nightLow: "Не стига за цялата нощ: още батерии или панели.", saverOn: "Икономичният режим е включен: с 20 % по-малко.", saverOff: "Икономичният режим спира каквото може да почака (-20 %).", saver: "Включи икономичния режим", saverStop: "Изключи икономичния режим", made: (a, l) => `Произведен ток ${a} kW · нужен ${l} kW (средно)` },
    cr: { health: "Здраве", air: "Въздух", energy: "Ток", stock: "Запас", rest: "Остави екипажа да почива", wait: (d) => `Следваща почивка след ${d} дни.`, fit: "Екипажът е във форма.", gain: (g) => `Ден почивка: здраве +${g} %. Може през ден.`, incident: "Нещо не е наред на базата: виж съобщението.", noBase: "Базата още не е започнала." },
    rx: { boost: "Бустът е включен: +30 % ток, но се износва по-бързо.", normal: "Нормална работа: равномерен ток.", wear: (p) => `Износване: ${p} %`, wearBad: "Износването взима мощност: поддръж го.", on: "Включи буста", off: "Изключи буста", service: "Поддръжка на реактора", noCrew: "Няма кой да го поддържа.", ok: "Още няма нужда от поддръжка." },
    pl: { rule: (kg, kw) => `Взема водата на една ледена мина (40 kg на ден) и прави от нея ${kg} kg гориво на ден. Нужни са ѝ ${kw} kW ток, който базата не използва.`, depot: (kg) => `Депо: ${kg} kg гориво`, on: "Работи", why: { mine: "Спряна: няма ледена мина върху лед", crew: "Спряна: никой не живее в базата", drill: "Спряна: бургията на мината е повредена", off: "Изключена", stock: (n) => `Пауза: запасите са малко, екипажът има нужда от водата (работи над ${n} дни)`, power: (kw, m2) => `Спряна: липсват ${kw} kW ток (около ${m2} m² панели повече, виж списъка за товарене)` }, onBtn: "Включи", offBtn: "Изключи", hint: "Докато работи, водата на една мина отива в инсталацията вместо в запасите." },
    sc: { night: "Нощ е на обратната страна: телескопът слуша.", day: (d) => `Ден е: телескопът слуша след ${d} дни (нощем).`, points: (n) => `Изследване: ${n} наблюдения`, go: "Започни наблюдение", done: "Днес вече е наблюдавано.", low: "Няма достатъчно ток за телескопа.", hint: "Едно наблюдение на ден, само нощем." },
    inside: "🚪 Влез вътре",
    drive: "Карай",
  },
};
const LIVE_TEXT = {
  en: { title: "Base live", note: "Only what has really landed stands here.", orbit: "The relay satellite already circles the Moon. On the ground only the lander stands so far.", empty: "Nothing has landed yet: only the lander stands here. Load cargo in mission control and start the mission.", items: { crew: "Crew", modules: "Habitat modules", solar: "Solar panels", battery: "Batteries", reactor: "Reactor", mine: "Ice mine", rover: "Rover", ltv: "Moon car", greenhouse: "Greenhouse", telescope: "Radio telescope" } },
  de: { title: "Basis live", note: "Hier steht nur, was wirklich gelandet ist.", orbit: "Der Relais-Satellit kreist schon um den Mond. Am Boden steht bisher nur der Lander.", empty: "Noch ist nichts gelandet: Es steht nur der Lander da. Lade in Mission Control Fracht und starte die Mission.", items: { crew: "Besatzung", modules: "Wohnmodule", solar: "Solarpanele", battery: "Batterien", reactor: "Reaktor", mine: "Eis-Mine", rover: "Rover", ltv: "Mondauto", greenhouse: "Gewächshaus", telescope: "Radioteleskop" } },
  ja: { title: "基地ライブ", note: "実際に着陸したものだけが立っています。", orbit: "中継衛星はすでに月を周回しています。地上にはまだ着陸機だけです。", empty: "まだ何も着陸していません。着陸機だけです。ミッションコントロールで貨物を積んで開始しましょう。", items: { crew: "乗組員", modules: "居住モジュール", solar: "ソーラーパネル", battery: "バッテリー", reactor: "原子炉", mine: "氷の採掘機", rover: "探査車", ltv: "月面車", greenhouse: "温室", telescope: "電波望遠鏡" } },
  bg: { title: "Базата на живо", note: "Тук стои само това, което наистина е кацнало.", orbit: "Релейният сателит вече обикаля Луната. На повърхността засега стои само спускаемият апарат.", empty: "Още нищо не е кацнало: стои само спускаемият апарат. Натовари товар в мисиен контрол и стартирай мисията.", items: { crew: "Екипаж", modules: "Жилищни модули", solar: "Соларни панели", battery: "Батерии", reactor: "Реактор", mine: "Ледена мина", rover: "Роувър", ltv: "Лунна кола", greenhouse: "Оранжерия", telescope: "Радиотелескоп" } },
};
export function openMoonbaseIsland(lang, store, onClose = null, opts = {}) {
  Object.assign(MB, MB_START);
  // the Mars programme opens the same workshop on Mars (the live base says its programme itself: the film after a flight sets no mission)
  const mars = opts.live?.programme ? opts.live.programme === "mars" : peekMission() === "mars";
  const tx = textOf(lang, mars);
  const steps = tx.steps;
  const reducedMotion = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const DEV = /[?&]dev(&|$)/.test(location.search);
  // live: opened from mission control, the base shows only what has really been delivered there (opts.live = { programme, have() })
  const live = opts.live ?? null;
  // what has to be taken away again when the scene closes (listeners on the window keep the whole scene alive: a phone ran out of memory after a few visits)
  const cleanups = [];
  let paused = false; // another scene (the inside of the greenhouse) stands on top: this one waits, without drawing
  const liveHave = () => live?.have?.() ?? {};
  const liveDesign = (d) => {
    const h = liveHave();
    return { ...d, site: live?.site?.() ?? d.site, modules: Math.max(0, Math.round(h.modules ?? 0)), areaM2: h.solar ?? 0, batteryKwh: h.battery ?? 0, reactor: (h.reactor ?? 0) > 0, mine: (h.mine ?? 0) > 0, crew: Math.max(0, Math.round(h.crew ?? 0)) };
  };

  const root = document.createElement("div");
  root.className = "island";
  // from a mission start the film goes on without a break: like the rocket scene before it, the landing fills the whole screen without the panel
  // (a black picture with the panel and its words about "nothing landed yet" was the cut between the flight and the landing). The panel comes
  // when the lander has unloaded and flies home, at the latest after two minutes.
  const filmMode = !!opts.live?.makeShip;
  let filmTimer = 0;
  const endFilm = () => (root.classList.remove("island-film"), showNext());
  // the film of a mission start is over: one button leads on to the next goal of the programme (in Mission Control), so that nobody is left in
  // the base without knowing what comes next (live.next is given only by a mission start, not by "Basis live ansehen")
  let nextBtn = null;
  function showNext() {
    const n = opts.live?.next?.();
    if (!n || nextBtn) return;
    nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "uni-primary mb-next-goal";
    nextBtn.textContent = `${{ en: "Next", de: "Weiter", ja: "次へ", bg: "Напред" }[lang] ?? "Next"}: ${n} ›`;
    nextBtn.addEventListener("click", () => {
      opts.live.toControl?.(); // (first: closing draws the area anew, with the tab that is kept)
      close.click();
    });
    view.append(nextBtn);
  }
  if (filmMode) {
    root.classList.add("island-film");
    filmTimer = setTimeout(endFilm, 120000); // (cleared when the scene closes: the timer would keep the whole scene alive for two minutes)
  }
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", tx.title);
  const view = document.createElement("div");
  view.className = "island-view";
  const fade = document.createElement("div");
  fade.className = "island-fade";
  fade.style.background = "#000";
  fade.style.opacity = "1";
  const bar = document.createElement("div");
  bar.className = "island-bar";
  const title = document.createElement("strong");
  title.textContent = tx.title;
  const skip = document.createElement("button");
  skip.type = "button";
  skip.className = "island-skip";
  skip.textContent = tx.skip;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "island-close";
  close.textContent = "×";
  close.setAttribute("aria-label", tx.close);
  bar.append(title, skip, close);
  const panel = document.createElement("div");
  panel.className = "island-panel";
  const message = document.createElement("div");
  message.className = "island-msg";
  closableMessage(message, lang);
  message.hidden = true;
  message.setAttribute("role", "status");
  view.append(fade, bar, message);
  root.append(view, panel);
  if (opts.go) {
    // from the map: invisible until the hall is ready and the map has dived to the height where the picture melts in (mapGate)
    root.style.opacity = "0";
    root.style.transition = "opacity 1.1s ease-in-out";
  } else if (!opts.quick) {
    // the picture melts in over the map, with no cut
    root.style.opacity = "0";
    root.style.transition = "opacity 0.9s ease-in-out";
    requestAnimationFrame(() => requestAnimationFrame(() => (root.style.opacity = "1")));
  }
  document.body.append(root);

  const phone = Math.min(window.innerWidth, window.innerHeight) < 700; // a phone: a lower resolution and less smoothing, it holds much less
  const renderer = new THREE.WebGLRenderer({ antialias: !phone }); // (the picture goes through the composer: the smoothing of the canvas itself is wasted)
  renderer.setPixelRatio(Math.min(phone ? 1 : 2, window.devicePixelRatio || 1)); // (an iPhone has 3: a lower value keeps the pictures small)
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = MB.shadow;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 32000);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: phone ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const firstBloom = MB.bloom ? new UnrealBloomPass(new THREE.Vector2(2, 2), 0.35, 0.5, 3.0) : null;
  if (firstBloom) composer.addPass(firstBloom);
  composer.addPass(new OutputPass());
  const resize = () => {
    const w = view.clientWidth;
    const h = view.clientHeight;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(view);

  // ---- sky, Sun, Earth
  // the landing site of the live base (mission 3): its own ground and its own sky
  const siteId = !mars && live?.siteId ? live.siteId() : null;
  const onMare = siteId === "mare";
  // At the south pole the Sun and the Earth stay low over the horizon. On Mare Tranquillitatis (0.7° N, 23° E) the Earth stands high in the
  // sky, about 67° up in the west, and stays there; the Sun climbs high over the day (here: the morning, low enough for long shadows).
  const SUN_AZ = onMare ? 80 : 15; // from behind the viewer, so the Earth in the sky shows its lit side
  const SUN_EL = onMare ? 22 : 12;
  const EARTH_AZ = onMare ? -95 : -125;
  const EARTH_EL = onMare ? 67 : 9;
  const dirOf = (azDeg, elDeg) => {
    const a = (azDeg * Math.PI) / 180;
    const e = (elDeg * Math.PI) / 180;
    return new THREE.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a));
  };
  const earthDir = dirOf(EARTH_AZ, EARTH_EL); // near the south pole the Earth never rises far above the horizon
  const SCOPE_FAR = 700; // how far out the radio telescope stands, away from the Earth (m)
  const sunDir = dirOf(SUN_AZ, SUN_EL);
  const sun = new THREE.DirectionalLight(0xfff3e2, 4.4);
  sun.castShadow = MB.shadow;
  const smallGpu = DEV || Math.min(window.innerWidth, window.innerHeight) < 700; // a phone gets a smaller shadow map
  sun.shadow.mapSize.set(smallGpu ? 2048 : 4096, smallGpu ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 95, bottom: -95, near: 1, far: 700 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.06;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0x1c2a44, 0x0e0d0c, 0.45); // earthshine from above, the grey of the ground from below
  scene.add(hemi);
  const sunDisc = sunBall(41);
  scene.add(sunDisc);
  const setSun = (azDeg, elDeg, k) => {
    sunDir.copy(dirOf(azDeg, elDeg));
    sun.position.copy(sunDir).multiplyScalar(320);
    sun.intensity = 4.4 * k;
    sunDisc.position.copy(sunDir).multiplyScalar(9000);
    sunDisc.lookAt(0, 0, 0);
    sunDisc.visible = k > 0.02 && elDeg > -0.5;
  };
  setSun(SUN_AZ, SUN_EL, 1);
  // The test changes the light over fast days and nights. What is seen follows the Sun of the test softly, and the night is never black:
  // the light of the Earth on the ground is drawn stronger than it really is, so that the base can still be seen.
  const DAY_LIGHT = { az: SUN_AZ, el: SUN_EL, k: 1 };
  const want = { ...DAY_LIGHT };
  const shown = { ...DAY_LIGHT };
  const daySky = new THREE.Color(0x1c2a44);
  const nightSky = new THREE.Color(0x7d99d6);
  const dayGround = new THREE.Color(0x0e0d0c);
  const nightGround = new THREE.Color(0x222a3a);
  const easeLight = (dt) => {
    const a = 1 - Math.exp(-dt * 2.5);
    shown.az = want.az; // round the sky at its own pace
    shown.el += (want.el - shown.el) * a;
    shown.k += (want.k - shown.k) * a;
    setSun(shown.az, shown.el, shown.k);
    const night = 1 - Math.min(1, Math.max(0, shown.k));
    hemi.intensity = mars ? 1.1 : 0.45 + 0.85 * night;
    if (mars) {
      scene.background.lerpColors(marsDay, marsNight, night);
      scene.fog.color.copy(scene.background);
      starDots.visible = night > 0.8;
    }
    hemi.color.lerpColors(daySky, nightSky, night);
    hemi.groundColor.lerpColors(dayGround, nightGround, night);
  };

  const starPos = new Float32Array(3000 * 3);
  const starCol = new Float32Array(3000 * 3);
  for (let i = 0; i < 3000; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(13000);
    if (v.y < -2000) v.y = -v.y;
    starPos.set([v.x, v.y, v.z], i * 3);
    const b = 0.35 + Math.random() * 0.65;
    starCol.set([b, b * (0.9 + Math.random() * 0.1), b * (0.85 + Math.random() * 0.15)], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
  const starDots = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false }));
  scene.add(starDots);
  const loader = new THREE.TextureLoader();
  const milky = new THREE.Mesh(new THREE.SphereGeometry(12500, 48, 32), new THREE.MeshBasicMaterial({ color: 0xc8c8c8, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false }));
  // The bright middle of the band (at +x in the photo's sphere) stands above the mountains where the first view looks, and the band
  // climbs across the sky at a slant. Pressed flat a little, so that it is a narrower, smaller band.
  {
    const to = dirOf(205, 9);
    const level = new THREE.Vector3().crossVectors(to, new THREE.Vector3(0, 1, 0)).normalize();
    const along = level.applyAxisAngle(to, 0.42);
    const pole = new THREE.Vector3().crossVectors(along, to).normalize();
    milky.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(to, pole, along));
    milky.scale.y = 0.62;
  }
  scene.add(milky);
  loader.load(phone ? "textures/milkyway_2k.jpg" : "textures/milkyway.webp", (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    milky.material.map = t;
    milky.material.needsUpdate = true;
  });
  // the Earth is 1.9° wide in the lunar sky: a sphere of 167 m radius at 10,000 m has the same size
  const earth = new THREE.Mesh(new THREE.SphereGeometry(167, 64, 48), new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, color: 0xffffff }));
  earth.position.copy(earthDir).multiplyScalar(10000);
  scene.add(earth);
  loader.load("textures/earth_day.jpg", (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    earth.material.map = t;
    earth.material.needsUpdate = true;
  });
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(177.8, 48, 32),
    new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: "varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "varying vec3 vN; void main(){ float i = pow(0.68 - dot(vN, vec3(0.0,0.0,1.0)), 3.0); gl_FragColor = vec4(0.28,0.5,1.0,1.0) * clamp(i,0.0,1.0) * 1.6; }",
    })
  );
  glow.position.copy(earth.position);
  scene.add(glow);

  // ---- Mars: a butterscotch sky with haze, no Earth and no stars by day, a smaller Sun
  if (mars) {
    scene.background = new THREE.Color(0xc4976f);
    scene.fog = new THREE.Fog(0xc4976f, 500, 11000);
    daySky.set(0xd8ab84);
    nightSky.set(0x6f7390);
    dayGround.set(0x6b3a22);
    nightGround.set(0x2a1c18);
    hemi.color.copy(daySky);
    hemi.groundColor.copy(dayGround);
    hemi.intensity = 1.1;
    for (const o of [milky, earth, glow]) o.visible = false;
    sunDisc.scale.setScalar(0.66);
  }
  const marsDay = new THREE.Color(0xc4976f);
  const marsNight = new THREE.Color(0x0b0a10);

  // ---- the ground
  const rnd = mulberry32(20261212);
  const regolith = asTexture(regolithCanvas(0));
  const packed = packedRegolith();
  // the large shapes come from the real Moon: a piece of the highlands out of NASA's LRO map (textures/moon.jpg), its grey around the mean
  const lro = { value: asTexture(document.createElement("canvas"), THREE.NoColorSpace) };
  const lroMean = { value: 0 };
  loader.load("textures/moon.webp", (t) => {
    const S = 512;
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d");
    g.drawImage(t.image, t.image.width * 0.03, t.image.height * 0.3, t.image.width * 0.22, t.image.height * 0.44, 0, 0, S, S);
    const d = g.getImageData(0, 0, S, S).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += d[i] / 255;
    lro.value.dispose();
    lro.value = asTexture(c, THREE.NoColorSpace);
    lroMean.value = sum / (S * S);
    t.dispose();
  });
  const moon = makeMoon(rnd, siteId ?? "shackleton");
  const groundMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: packed.map, roughness: 1, metalness: 0 });
  if (onMare) groundMat.color.setScalar(0.7); // the maria are dark basalt: they reflect about a third less light than the highlands of the pole
  // No repeating: the ground is cut into a net of triangles, at every corner the picture is turned and shifted by chance and the three are
  // blended (hex tiling after Heitz and Neyret). Wide noise masks choose which of the three surfaces shows where.
  groundMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uMean: { value: packed.mean }, uLro: lro, uLroMean: lroMean });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWp = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vWp;
        float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vn(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hh(i), hh(i + vec2(1,0)), f.x), mix(hh(i + vec2(0,1)), hh(i + vec2(1,1)), f.x), f.y); }
        float fb(vec2 p){ return vn(p) * 0.55 + vn(p * 2.07) * 0.3 + vn(p * 4.3) * 0.15; }
        uniform vec3 uMean; uniform sampler2D uLro; uniform float uLroMean;
        float surf; // the height of the ground out of the pictures (set with the colour, used again for the bumps)
        vec3 bumped(vec3 p, vec3 n, vec2 dh, float face){ // tilts the normal by the slope of a height (Mikkelsen)
          vec3 sx = dFdx(p), sy = dFdy(p); vec3 r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1) * face;
          return normalize(abs(det) * n - sign(det) * (dh.x * r1 + dh.y * r2));
        }
        vec3 hexTile(sampler2D tex, vec2 uv, vec3 mid){
          vec2 sk = mat2(1.0, 0.0, -0.57735027, 1.15470054) * uv * 1.7;
          vec2 id = floor(sk); vec2 f = fract(sk); float z = 1.0 - f.x - f.y;
          vec3 w; vec2 a, b, c;
          if (z > 0.0) { w = vec3(z, f.y, f.x); a = id; b = id + vec2(0, 1); c = id + vec2(1, 0); }
          else { w = vec3(-z, 1.0 - f.y, 1.0 - f.x); a = id + vec2(1, 1); b = id + vec2(1, 0); c = id + vec2(0, 1); }
          w = w * w * w; w /= w.x + w.y + w.z;
          vec2 dx = dFdx(uv), dy = dFdy(uv);
          vec3 sum = vec3(0.0);
          for (int i = 0; i < 3; i++) {
            vec2 v = i == 0 ? a : i == 1 ? b : c;
            float an = hh(v + 7.3) * 6.2831853;
            mat2 r = mat2(cos(an), sin(an), -sin(an), cos(an));
            sum += w[i] * (textureGrad(tex, r * uv + vec2(hh(v + 1.7), hh(v + 4.1)), r * dx, r * dy).rgb - mid);
          }
          return mid + sum / sqrt(dot(w, w)); // the contrast stays where the pictures overlap
        }`
      )
      .replace(
        "#include <map_fragment>",
        `vec2 wp = vWp.xz;
        float lo = fb(wp * 0.045);
        float broad = fb(wp * 0.011 + 5.0) * 0.6 + fb(wp * 0.16 + 2.0) * 0.4; // patches of 6 to 90 m
        // which surface lies where: three masks of noise, sharpened so that each has its own places
        vec3 mask = vec3(fb(wp * 0.07 + 3.0), fb(wp * 0.055 + 17.0), fb(wp * 0.045 + 41.0));
        mask = pow(mask, vec3(7.0)); mask /= mask.r + mask.g + mask.b + 1e-5;
        float fine = dot(hexTile(map, vMapUv, uMean), mask); // a picture of 4 m
        float coarse = hexTile(map, mat2(0.8, -0.6, 0.6, 0.8) * vMapUv * 0.13 + 0.31, uMean).b - uMean.b; // the old craters again, 30 m
        float real = hexTile(uLro, vWp.xz / 210.0, vec3(uLroMean)).r - uLroMean; // the highlands of the real Moon, 210 m
        // far away the small picture fades to its mean, so that nothing glitters; the large shapes stay
        fine = mix(fine, dot(uMean, mask), 0.75 * smoothstep(25.0, 130.0, length(vViewPosition)));
        surf = max(mix(dot(uMean, mask), fine, 0.8) + coarse * 0.6, 0.0);
        diffuseColor.rgb *= surf * clamp(1.0 + real * 1.2, 0.6, 1.4);
        float vd0 = length(vViewPosition);
        float near = 1.0 - smoothstep(8.0, 60.0, vd0);
        float grain = vn(wp * 2.2) * 0.7 * (1.0 - smoothstep(40.0, 160.0, vd0))+ 0.35 * (smoothstep(40.0, 160.0, vd0)) + vn(wp * 17.0) * 0.3 * (1.0 - smoothstep(4.0, 22.0, vd0));
        diffuseColor.rgb *= (0.9 + 0.2 * lo) * (0.78 + 0.44 * broad) * mix(1.0, 0.8 + 0.4 * grain, 0.15 + 0.5 * near);`
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        float vd = length(vViewPosition);
        float h0 = fb(wp * 0.12) * 5.0 * (1.0 - smoothstep(200.0, 700.0, vd)) + fb(wp * 0.45) * 2.2 * (1.0 - smoothstep(60.0, 260.0, vd)) + fb(wp * 1.7) * 0.6 * (1.0 - smoothstep(12.0, 60.0, vd)) + vn(wp * 8.0) * 0.1 * (1.0 - smoothstep(12.0, 70.0, vd)) + vn(wp * 31.0) * 0.06 * (1.0 - smoothstep(3.0, 18.0, vd)) + surf * 0.22 * (1.0 - smoothstep(15.0, 70.0, vd));
        normal = bumped(-vViewPosition, normal, vec2(dFdx(h0), dFdy(h0)) * mix(0.3, 0.12, smoothstep(15.0, 150.0, vd)), faceDirection); // gentle far off: the low Sun would draw dark stripes`
      );
  };
  const ground = new THREE.Mesh(moon.geo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);
  let rocks = makeRocks(moon.groundY, rnd, regolith, MB.rocks ? 1700 : 260);
  scene.add(rocks);
  if (mars) {
    // the same ground and rocks, in the rust colour of Mars
    groundMat.color.set(0xd4815a);
    rocks.traverse((o) => o.isMesh && o.material.color.set(0x9a5a3e));
  }
  const groundY = moon.groundY;
  // what a phone left out at first, loaded on demand (the placeholders of the panel call these; on a computer all of it is on from the start)
  let bloomPass = firstBloom;
  const gfx = {
    shadow: (on) => {
      MB.shadow = on;
      renderer.shadowMap.enabled = on;
      sun.castShadow = on;
      if (!on && sun.shadow.map) (sun.shadow.map.dispose(), (sun.shadow.map = null));
      scene.traverse((o) => {
        for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) m.needsUpdate = true; // (the shaders change with the shadows)
      });
    },
    bloom: (on) => {
      MB.bloom = on;
      if (on) (bloomPass ??= new UnrealBloomPass(new THREE.Vector2(2, 2), 0.35, 0.5, 3.0)), composer.insertPass(bloomPass, 1);
      else if (bloomPass) (composer.removePass(bloomPass), bloomPass.dispose?.(), (bloomPass = null));
    },
    rocks: (on) => {
      MB.rocks = on;
      const fresh = makeRocks(moon.groundY, mulberry32(20261213), regolith, on ? 1700 : 260);
      if (mars) fresh.traverse((o) => o.isMesh && o.material.color.set(0x9a5a3e));
      scene.remove(rocks);
      rocks.geometry.dispose();
      rocks.material.dispose();
      rocks = fresh;
      scene.add(rocks);
    },
  };
  // the name of the big crater, on a board that always faces the camera
  const iceSign = (() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 112;
    const g = c.getContext("2d");
    g.fillStyle = "rgba(14,22,40,0.82)";
    g.beginPath();
    g.roundRect(4, 4, 1016, 104, 52);
    g.fill();
    g.fillStyle = "#bfe6ff";
    g.font = "600 46px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    // the board names the landing site that was chosen in mission 3 (the picture of the ground is the same for all three: a crater on the horizon)
    const SIGN = {
      malapert: { en: "Malapert massif: Earth almost always in view", de: "Malapert-Berg: Erde fast immer in Sicht", ja: "マラパート山:地球がほぼ常に見える", bg: "Връх Малаперт: Земята почти винаги се вижда" },
      mare: { en: "Mare Tranquillitatis: flat plain, no ice", de: "Mare Tranquillitatis: flache Ebene, kein Eis", ja: "静かの海:平らな平原、氷なし", bg: "Море на спокойствието: равнина, без лед" },
    };
    g.fillText(SIGN[live?.siteId?.()]?.[lang] ?? tx.iceLabel, 512, 58);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, sizeAttenuation: false, toneMapped: false }));
    sp.scale.set(0.36, 0.039, 1);
    sp.renderOrder = 10;
    sp.position.set(ICE.x, 220, ICE.z);
    return sp;
  })();
  scene.add(iceSign);

  // ---- materials
  const env = lunarEnv(renderer, dirOf(SUN_AZ, SUN_EL), earthDir);
  scene.environment = null;
  const e = (o) => new THREE.MeshStandardMaterial({ envMap: env, ...o });
  const rep = (t, x, y) => {
    const c = t.clone();
    c.repeat.set(x, y);
    c.needsUpdate = true;
    return c;
  };
  // the surfaces (basetex.js): hulls of bolted panels, crinkled foil, painted tanks and containers with seams and a film of dust
  const hull = hullTextures();
  const paint = hullTextures({ base: [230, 229, 224], cols: 2, rows: 2, seed: 12 });
  const gilt = foilTextures([222, 166, 62], 11);
  const surface = (t, x, y) => ({ map: rep(t.map, x, y), normalMap: rep(t.normalMap, x, y) });
  const M = {
    silver: e({ ...surface(hull, 3, 2), metalness: 0.45, roughness: 0.52 }),
    gold: e({ ...surface(gilt, 3, 1), normalScale: new THREE.Vector2(1.8, 1.8), metalness: 1, roughness: 0.27 }),
    white: e({ ...surface(paint, 2, 1), color: 0xf2f1ee, metalness: 0.2, roughness: 0.48 }),
    dark: e({ ...surface(hull, 1, 1), color: 0x3a3d44, metalness: 0.75, roughness: 0.44 }),
    steel: e({ color: 0xb4b7bd, metalness: 0.95, roughness: 0.28 }),
    solar: e({ map: cellTexture(), metalness: 0.55, roughness: 0.16, emissive: 0x03070f }),
    glass: e({ color: 0xaed4e4, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false }),
    window: new THREE.MeshStandardMaterial({ color: 0x223040, emissive: 0xffd9a0, emissiveIntensity: 0.12, roughness: 0.2, metalness: 0.2 }),
    rubber: e({ color: 0x17181b, metalness: 0.1, roughness: 0.9 }),
    yellow: e({ color: 0xdfb21c, metalness: 0.3, roughness: 0.5 }),
    visor: e({ color: 0xd4a64a, metalness: 1, roughness: 0.08 }),
    green: new THREE.MeshStandardMaterial({ color: 0x3f8f3a, roughness: 0.8 }),
    dust: new THREE.MeshStandardMaterial({ color: mars ? 0xb5714c : 0xa8a69f, map: regolith, bumpMap: regolith, bumpScale: 1.6, roughness: 1, metalness: 0 }),
    pad: new THREE.MeshStandardMaterial({ map: padTexture(), bumpMap: regolith, bumpScale: 1.2, roughness: 0.95, metalness: 0 }),
    flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 3.2, 1.1), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  };
  // the heaps are the soil of the ground itself: the same surface (the shader of the ground, read at the world position), so that a bank
  // blends into the ground around it and has no seam of its own
  const soil = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xd6d3cb, roughness: 1, metalness: 0 });
  // fully procedural in three directions (no picture to stretch on a slope, no seams): grains, crumbs and clods as a bump, and patches of colour;
  // the fine part fades with the distance (it would only flicker)
  soil.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWq;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWq = (modelMatrix * vec4(position, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vWq;
        float h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
        float n3(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
        vec3 bumpedN(vec3 p, vec3 n, vec2 dh, float face){
          vec3 sx = dFdx(p), sy = dFdy(p); vec3 r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1) * face;
          return normalize(abs(det) * n - sign(det) * (dh.x * r1 + dh.y * r2));
        }`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float sd = length(vViewPosition);
        float fine = 1.0 - smoothstep(5.0, 28.0, sd);
        float mid = 1.0 - smoothstep(18.0, 80.0, sd);
        float sh0 = n3(vWq * 0.9) * 0.45 + n3(vWq * 2.6) * 0.3 + n3(vWq * 7.0) * 0.17 * mid + n3(vWq * 19.0) * 0.08 * fine;
        normal = bumpedN(-vViewPosition, normal, vec2(dFdx(sh0), dFdy(sh0)) * 0.45, faceDirection);
        float blotch = n3(vWq * 0.35 + 7.0);
        diffuseColor.rgb *= (0.7 + 0.5 * sh0) * (0.88 + 0.24 * blotch);`
      );
  };
  soil.customProgramCacheKey = () => "soil";
  if (mars) soil.color.copy(groundMat.color);
  M.dust = soil;
  // vertex colours of a heap: a little lighter or darker from place to place
  const soilColors = (geo, seed = 0) => {
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const k = 0.5 + 0.1 * Math.sin(pos.getX(i) * 2.3 + seed) * Math.cos(pos.getZ(i) * 1.9 + seed * 0.6) + 0.04 * Math.sin(pos.getY(i) * 7 + seed);
      col.set([k, k, k], i * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  };
  const sticker = (text, ground, ink, w, h, x, y, z, parent, ry = 0) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: labelTexture(text, ground, ink), roughness: 0.7, side: THREE.DoubleSide }));
    p.position.set(x, y, z);
    p.rotation.y = ry;
    parent.add(p);
    return p;
  };

  // ---- the parts of the base (in metres)
  const base = new THREE.Group();
  scene.add(base);
  const R = 2; // radius of a module
  const L = 9; // length of a module
  const ARMS = [0, Math.PI, Math.PI / 2, -Math.PI / 2]; // +x, −x, +z, −z, as angles in the ground plane
  const armDir = (k) => new THREE.Vector2(Math.cos(ARMS[k % 4]), Math.sin(ARMS[k % 4]));
  const place = (g, dist, k, y = 0) => {
    const d = armDir(k);
    g.position.set(d.x * dist, y, d.y * dist);
    g.rotation.y = Math.atan2(-d.y, d.x);
    return g;
  };

  function makeLander() {
    const g = new THREE.Group();
    const body = cyl(3.4, 2.6, M.gold, 0, 3.2, 0, g, 8);
    body.rotation.y = Math.PI / 8;
    cyl(3.5, 0.3, M.dark, 0, 4.6, 0, g, 8).rotation.y = Math.PI / 8;
    cyl(3.0, 0.25, M.steel, 0, 1.85, 0, g, 8);
    const bell = cyl(0.5, 1.6, M.dark, 0, 1.0, 0, g, 16, 1.2);
    bell.position.y = 1.0;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const leg = cyl(0.12, 4.2, M.steel, Math.cos(a) * 3.6, 1.7, Math.sin(a) * 3.6, g, 10);
      leg.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
      cyl(0.65, 0.12, M.dark, Math.cos(a) * 4.45, 0.06, Math.sin(a) * 4.45, g, 16);
    }
    for (let i = 0; i < 3; i++) ball(0.9, M.silver, Math.cos(i * 2.1) * 1.8, 5.6, Math.sin(i * 2.1) * 1.8, g, 20);
    cyl(0.04, 3, M.steel, 2.2, 6.4, 0, g, 8);
    sticker("MOON 1", "#f2f2f2", "#1b2a55", 1.8, 0.7, 0, 3.4, 3.45, g);
    return g;
  }
  function makePad() {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(9.5, 40), M.pad);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.04;
    disc.receiveShadow = true;
    g.add(disc);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      cyl(0.08, 2.4, M.steel, Math.cos(a) * 10.6, 1.2, Math.sin(a) * 10.6, g, 8);
      ball(0.22, new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.4, 0.3), toneMapped: false }), Math.cos(a) * 10.6, 2.5, Math.sin(a) * 10.6, g, 10);
    }
    return g;
  }
  function makeHub() {
    const g = new THREE.Group();
    ball(2.4, M.silver, 0, 2.4, 0, g, 36);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.1, 10, 48), M.gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.4;
    ring.castShadow = true;
    g.add(ring);
    for (let k = 0; k < 4; k++) {
      const d = armDir(k);
      const port = cyl(1.25, 1.1, M.white, d.x * 2.6, 2.4, d.y * 2.6, g, 24);
      port.rotation.set(0, Math.atan2(-d.y, d.x), Math.PI / 2);
    }
    cyl(0.5, 0.5, M.dark, 0, 4.95, 0, g, 16);
    cyl(0.03, 2.2, M.steel, 0.3, 6.0, 0, g, 6);
    return g;
  }
  function makeModule(i) {
    const g = new THREE.Group();
    const body = cyl(R, L, M.silver, 0, 0, 0, g, 40);
    body.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      const cap = cyl(R * 0.9, 0.5, M.white, s * (L / 2 + 0.2), 0, 0, g, 32);
      cap.rotation.z = Math.PI / 2;
      const hatch = new THREE.Mesh(new THREE.TorusGeometry(R * 0.5, 0.12, 10, 32), M.dark);
      hatch.rotation.y = Math.PI / 2;
      hatch.position.x = s * (L / 2 + 0.48);
      g.add(hatch);
      const band = cyl(R + 0.04, 1.1, M.gold, s * 2.6, 0, 0, g, 40);
      band.rotation.z = Math.PI / 2;
    }
    // stiffening rings, and handrails for the walks outside
    for (const x of [-4.35, -1.55, 1.55, 4.35]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(R + 0.03, 0.07, 8, 48), M.steel);
      rib.rotation.y = Math.PI / 2;
      rib.position.x = x;
      rib.castShadow = rib.receiveShadow = true;
      g.add(rib);
    }
    for (const s of [-1, 1]) {
      const y = R * 0.78;
      const z = s * R * 0.68;
      const rail = cyl(0.035, L - 1.4, M.yellow, 0, y, z, g, 8);
      rail.rotation.z = Math.PI / 2;
      for (let p = -3; p <= 3; p += 2) cyl(0.03, 0.2, M.steel, p, y - 0.07, z - s * 0.06, g, 6);
    }
    for (let w = 0; w < 4; w++) for (const s of [-1, 1]) bx(0.75, 0.46, 0.12, M.window, -2.6 + w * 1.75, 0.55, s * (R - 0.02), g);
    for (let r = 0; r < 3; r++) bx(1.1, 0.5, 0.35, M.dark, -2 + r * 2.4, R - 0.05, 0.7, g);
    bx(L - 2.4, 0.07, 3.2, M.white, 0, R + 1.0, 0, g);
    bx(0.14, 1.0, 0.14, M.steel, -3, R + 0.5, 0, g);
    bx(0.14, 1.0, 0.14, M.steel, 3, R + 0.5, 0, g);
    sticker(`HAB ${i + 1}`, "#f2f2f2", "#1b2a55", 1.5, 0.55, 0.4, -0.7, R + 0.01, g, 0).rotation.x = 0;
    for (const s of [-3, 3]) bx(1.0, 0.7, 2.2, M.dark, s, -R + 0.25, 0, g);
    g.position.y = R;
    return g;
  }
  // a bank of moon soil along a module (long) or round the hub (round): low, so that it stays well below the top of the module and the white radiators,
  // the hatches and the rails stay free; one seamless uneven shape of the same surface as the ground
  function makeMound(kind, cover) {
    const g = new THREE.Group();
    const hh = kind === "hub" ? 2.4 : R;
    const sv = hh + 0.35 + cover * 0.15; // the soil lies over the whole module (the shield against radiation), but only a thin cover: the top of it stays under the white radiators
    const sz = hh + 0.55 + cover * 0.3; // wide at the foot: a long, gentle slope down to the ground
    const geo = kind === "hub" ? new THREE.SphereGeometry(1, 56, 28) : new THREE.CapsuleGeometry(1, L - 3, 14, 56);
    const mesh = new THREE.Mesh(geo, M.dust);
    if (kind === "hub") mesh.scale.set(sz, sv, sz);
    else {
      mesh.rotation.z = Math.PI / 2;
      mesh.scale.set(sv, 1, sz);
    }
    mesh.position.y = hh;
    mesh.castShadow = mesh.receiveShadow = true;
    // the soil lies uneven: waves of two sizes along the surface (computed once, a little different on every bank)
    const seed = Math.random() * 100;
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = 1 + 0.1 * Math.sin(v.x * 2.1 + seed) * Math.cos(v.y * 1.7 + v.z * 2.3 + seed * 0.7) + 0.05 * Math.sin(v.y * 4.3 + v.z * 3.1 + seed * 1.3) + 0.035 * Math.sin(v.x * 9.7 + v.z * 8.3 + seed * 2.1) * Math.sin(v.y * 11.3 + v.x * 6.1 + seed) + 0.02 * Math.sin(v.x * 23 + v.y * 19 + v.z * 17 + seed);
      pos.setXYZ(i, v.x * (1 + (n - 1) * 0.5), v.y, v.z * n);
    }
    geo.computeVertexNormals();
    soilColors(geo, seed);
    g.add(mesh);
    // stones and clods lie on the bank (the same soil, in all sizes), more on the long banks
    const rr = lcg(Math.floor(seed * 1000));
    const stones = kind === "hub" ? 16 : 22;
    for (let i = 0; i < stones; i++) {
      const a = 0.15 + rr() * 1.2; // up the slope
      const side = rr() < 0.5 ? -1 : 1;
      const along = kind === "hub" ? 0 : (rr() - 0.5) * (L - 1);
      const ang = rr() * Math.PI * 2;
      const size = 0.1 + rr() * rr() * 0.42;
      const geoS = new THREE.IcosahedronGeometry(size, 1);
      const sp = geoS.attributes.position;
      for (let k = 0; k < sp.count; k++) sp.setXYZ(k, sp.getX(k) * (1 + (rr() - 0.5) * 0.4), sp.getY(k) * (0.55 + rr() * 0.3), sp.getZ(k) * (1 + (rr() - 0.5) * 0.4));
      geoS.computeVertexNormals();
      soilColors(geoS, i);
      const st = new THREE.Mesh(geoS, M.dust);
      if (kind === "hub") st.position.set(Math.cos(ang) * sz * Math.cos(a) * 0.96, hh + sv * Math.sin(a) * 0.96 - size * 0.2, Math.sin(ang) * sz * Math.cos(a) * 0.96);
      else st.position.set(along * 0.85, hh + sv * Math.sin(a) * 0.96 - size * 0.2, side * sz * Math.cos(a) * 0.96);
      st.rotation.set(rr() * 3, rr() * 3, rr() * 3);
      st.castShadow = st.receiveShadow = true;
      g.add(st);
    }
    return g;
  }
  function makeSolarField(areaM2) {
    const g = new THREE.Group();
    const N = Math.max(4, Math.round(areaM2 / 2.9));
    const cols = Math.ceil(Math.sqrt(N * 1.8));
    const rows = Math.ceil(N / cols);
    const pg = new THREE.BoxGeometry(2.4, 0.06, 1.2);
    const panels = new THREE.InstancedMesh(pg, M.solar, N);
    const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), M.steel, N);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.65, 0.35, 0));
    const one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < N; i++) {
      const c = i % cols;
      const r = Math.floor(i / cols);
      const x = -70 + (c - cols / 2) * 2.7;
      const z = 28 + (r - rows / 2) * 4.2;
      const y = groundY(x, z);
      m.compose(new THREE.Vector3(x, y + 1.1, z), q, one);
      panels.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, y + 0.5, z), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1));
      posts.setMatrixAt(i, m);
    }
    panels.castShadow = panels.receiveShadow = true;
    posts.castShadow = true;
    g.add(panels, posts);
    g.userData.deploy = (t) => {
      panels.count = posts.count = Math.max(1, Math.round(N * t));
    };
    return g;
  }
  function makeBatteries(kwh) {
    const g = new THREE.Group();
    const n = Math.max(1, Math.min(12, Math.ceil(kwh / 400)));
    for (let i = 0; i < n; i++) {
      const c = new THREE.Group();
      bx(6, 2.4, 2.4, M.white, 0, 1.2, 0, c);
      bx(6.05, 0.2, 2.45, M.steel, 0, 2.4, 0, c);
      for (let v = 0; v < 4; v++) bx(0.9, 1.4, 0.05, M.dark, -2.2 + v * 1.45, 1.1, 1.22, c);
      sticker("BATT", "#ffd34a", "#222", 1.3, 0.5, 2.0, 1.9, 1.23, c);
      c.position.set(-26 + (i % 6) * 6.6, 0, 30 + Math.floor(i / 6) * 3.4);
      g.add(c);
    }
    return g;
  }
  function makeReactor() {
    const g = new THREE.Group();
    const x = 62;
    const z = -52;
    g.position.set(x, groundY(x, z), z);
    // a ring of dust round it, to keep the radiation from the base
    const ring = new THREE.Mesh(new THREE.TorusGeometry(8, 2.6, 12, 40), M.dust);
    ring.rotation.x = Math.PI / 2;
    ring.scale.z = 0.8;
    soilColors(ring.geometry, 3);
    ring.position.y = 0.2;
    ring.castShadow = ring.receiveShadow = true;
    g.add(ring);
    bx(3.2, 0.5, 3.2, M.dark, 0, 0.35, 0, g);
    cyl(0.9, 2.6, M.gold, 0, 2, 0, g, 24);
    cyl(0.35, 2.2, M.steel, 0, 4.2, 0, g, 12);
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.5 + i * 0.95, 1.2 + i * 0.95, 0.35, 28, 1, true), M.steel);
      c.material.side = THREE.DoubleSide;
      c.position.y = 5.5 + i * 0.5;
      c.castShadow = c.receiveShadow = true;
      g.add(c);
    }
    sticker("☢ REACTOR", "#ffd34a", "#111", 2.4, 0.8, 0, 1.6, 0.93, g);
    return g;
  }
  function makeAirlock() {
    const g = new THREE.Group();
    const tunnel = cyl(1.0, 11, M.silver, 0, 1.4, 0, g, 20);
    tunnel.rotation.z = Math.PI / 2;
    tunnel.position.x = 7.5;
    const lock = cyl(1.7, 3.2, M.white, 13.5, 1.7, 0, g, 28);
    lock.rotation.z = Math.PI / 2;
    bx(0.12, 2.2, 1.5, M.dark, 15.15, 1.5, 0, g);
    ball(0.12, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 4, 0.8), toneMapped: false }), 15.25, 2.8, 0, g, 8);
    sticker("AIRLOCK", "#f2f2f2", "#b3261e", 1.6, 0.5, 13.5, 3.2, 0, g, 0).rotation.x = -Math.PI / 2;
    g.rotation.y = -Math.PI / 4;
    return g;
  }
  function makePlant() {
    const g = new THREE.Group();
    // the fuel plant stands in the free corner between the arms of the base (x < 0, z > 0 on the diagonal), clear of every module even in a second ring
    g.position.set(-25, groundY(-25, 20), 20);
    g.rotation.y = 0.15;
    for (let i = 0; i < 2; i++) {
      cyl(1.5, 4, M.white, i * 3.5, 2, 0, g, 28);
      cyl(1.52, 0.7, new THREE.MeshStandardMaterial({ color: 0x2a64c9, roughness: 0.5 }), i * 3.5, 1.4, 0, g, 28);
      ball(1.5, M.white, i * 3.5, 4, 0, g, 20);
    }
    sticker("H₂O", "#f2f2f2", "#1b4fa0", 1.1, 0.55, 0, 2.4, 1.52, g);
    ball(1.6, M.silver, 8.5, 1.6, 0, g, 26);
    sticker("O₂", "#f2f2f2", "#117a37", 1.0, 0.5, 8.5, 1.8, 1.6, g);
    bx(3.4, 2.2, 2.2, M.steel, 13.2, 1.1, 0, g); // (the machine stands apart from the sphere: a gap of a metre)
    // one tidy header pipe along the ground in front of the vessels, with a riser to each of them (nothing goes through a tank)
    const header = cyl(0.14, 13.8, M.steel, 6.6, 0.45, 2.3, g, 10);
    header.rotation.z = Math.PI / 2;
    for (const x of [0, 3.5, 8.5, 13.2]) {
      cyl(0.12, 1.0, M.steel, x, 0.95, 2.3, g, 8); // the riser
      const to = cyl(0.12, 0.9, M.steel, x, 1.4, 1.85, g, 8); // and a short feed into the vessel
      to.rotation.x = Math.PI / 2;
    }
    return g;
  }
  // ---- procedural surfaces for the mine and the telescope (canvas pictures: worn paint with seams and rivets, hazard stripes, frost, tracks, grating)
  const paintTex = (w, h, draw, rx = 1, ry = 1) => {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    draw(cv.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = 8;
    return t;
  };
  const lcg = (seed) => {
    let a = seed;
    return () => (a = (a * 1664525 + 1013904223) >>> 0) / 4294967296;
  };
  let mineSurfaces = null;
  const mineMats = () =>
    (mineSurfaces ??= (() => {
      const r = lcg(7);
      const speckle = (g, w, h, n, light = true) => {
        for (let i = 0; i < n; i++) {
          g.fillStyle = r() < 0.5 ? `rgba(0,0,0,${0.03 + r() * 0.06})` : `rgba(255,250,225,${0.03 + r() * 0.05})`;
          g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
        }
      };
      const paint = paintTex(512, 512, (g, w, h) => {
        g.fillStyle = "#d8a815";
        g.fillRect(0, 0, w, h);
        speckle(g, w, h, 12000);
        g.strokeStyle = "rgba(50,32,0,0.6)";
        g.lineWidth = 2;
        for (let x = 0; x <= w; x += 128) (g.beginPath(), g.moveTo(x, 0), g.lineTo(x, h), g.stroke());
        for (let y = 0; y <= h; y += 128) (g.beginPath(), g.moveTo(0, y), g.lineTo(w, y), g.stroke());
        for (let y = 12; y < h; y += 128) for (let x = 12; x < w; x += 16) (g.fillStyle = "rgba(60,40,5,0.7)", g.beginPath(), g.arc(x, y, 2.2, 0, 7), g.fill());
        for (let i = 0; i < 160; i++) {
          g.strokeStyle = r() < 0.6 ? "rgba(40,28,8,0.4)" : "rgba(255,238,170,0.35)";
          g.lineWidth = 0.5 + r();
          const x = r() * w, y = r() * h;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + (r() - 0.5) * 50, y + (r() - 0.5) * 50);
          g.stroke();
        }
        for (let i = 0; i < 14; i++) (g.fillStyle = `rgba(120,70,20,${0.08 + r() * 0.1})`, g.beginPath(), g.ellipse(r() * w, r() * h, 8 + r() * 30, 3 + r() * 10, r() * 3, 0, 7), g.fill());
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, "rgba(150,140,125,0)");
        gr.addColorStop(1, "rgba(150,140,125,0.4)");
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      });
      const hazard = paintTex(256, 256, (g, w, h) => {
        g.fillStyle = "#1b1b1b";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#e8b81a";
        for (let k = -h; k < w + h; k += 64) (g.beginPath(), g.moveTo(k, h), g.lineTo(k + 32, h), g.lineTo(k + 32 + h, 0), g.lineTo(k + h, 0), g.fill());
        speckle(g, w, h, 4000);
      });
      const frost = paintTex(512, 512, (g, w, h) => {
        g.fillStyle = "#cfe4f2";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 260; i++) (g.fillStyle = `rgba(${200 + r() * 55},${225 + r() * 30},255,${0.15 + r() * 0.3})`, g.beginPath(), g.ellipse(r() * w, r() * h, 3 + r() * 24, 2 + r() * 14, r() * 3, 0, 7), g.fill());
        for (let i = 0; i < 700; i++) {
          g.strokeStyle = `rgba(255,255,255,${0.25 + r() * 0.5})`;
          g.lineWidth = 0.6;
          const x = r() * w, y = r() * h, a = r() * 6.28, L = 3 + r() * 9;
          for (let k = 0; k < 3; k++) (g.beginPath(), g.moveTo(x, y), g.lineTo(x + Math.cos(a + k * 1.05) * L, y + Math.sin(a + k * 1.05) * L), g.stroke());
        }
        for (let x = 0; x < w; x += 64) (g.fillStyle = "rgba(70,100,140,0.28)", g.fillRect(x, 0, 3, h));
        speckle(g, w, h, 6000);
      });
      const tread = paintTex(256, 256, (g, w, h) => {
        g.fillStyle = "#191a1c";
        g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 32) (g.fillStyle = "#2a2b2f", g.fillRect(x + 2, 0, 24, h), g.fillStyle = "#0b0b0c", g.fillRect(x + 26, 0, 6, h));
        for (let y = 0; y < h; y += 64) (g.fillStyle = "rgba(60,60,64,0.7)", g.fillRect(0, y, w, 4));
        speckle(g, w, h, 7000);
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, "rgba(140,130,118,0.35)");
        gr.addColorStop(1, "rgba(140,130,118,0.05)");
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      });
      const grate = paintTex(256, 256, (g, w, h) => {
        g.fillStyle = "#26282c";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#08090a";
        for (let y = 8; y < h; y += 24) for (let x = 8; x < w; x += 24) (g.beginPath(), g.arc(x, y, 7, 0, 7), g.fill());
        speckle(g, w, h, 3000);
      });
      return {
        paint: e({ map: paint, bumpMap: paint, bumpScale: 0.6, metalness: 0.35, roughness: 0.55 }),
        hazard: e({ map: hazard, metalness: 0.2, roughness: 0.6 }),
        frost: e({ map: frost, bumpMap: frost, bumpScale: 1.2, metalness: 0.05, roughness: 0.32, color: 0xf2f8ff }),
        tread: e({ map: tread, bumpMap: tread, bumpScale: 1.5, roughness: 0.95, metalness: 0 }),
        grate: e({ map: grate, metalness: 0.85, roughness: 0.45 }),
      };
    })());
  // a thin wire or tube between two points
  const wire = (a, b, r, material, parent) => {
    const len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), material);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    parent.add(m);
    return m;
  };
  const hose = (pts, r, material, parent) => {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, r, 8), material);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  // the excavator of the ice mine: a tracked bucket-wheel excavator that digs the frozen ground. A machine of its own (it can be moved in the edit
  // mode and is made to be driven later); the depot of the mine, with the tanks, stands beside it
  function makeExcavator() {
    const g = new THREE.Group();
    const x0 = -45;
    const z0 = -62;
    g.position.set(x0, groundY(x0, z0), z0);
    const K = mineMats();
    const V = THREE.Vector3;
    // 1. the tracks: two long units, every with drive wheels, idlers and a belt of cleated plates
    for (const sz of [-1.7, 1.7]) {
      bx(5.4, 0.55, 1.15, K.tread, 0, 0.62, sz, g);
      for (const sx of [-2.5, 2.5]) {
        const w = cyl(0.62, 1.0, M.dark, sx, 0.62, sz, g, 22);
        w.rotation.x = Math.PI / 2;
        const hub = cyl(0.3, 1.08, M.steel, sx, 0.62, sz, g, 14);
        hub.rotation.x = Math.PI / 2;
      }
      for (let i = 0; i < 5; i++) {
        const w = cyl(0.26, 0.9, M.dark, -1.8 + i * 0.9, 0.5, sz, g, 14);
        w.rotation.x = Math.PI / 2;
      }
      bx(5.6, 0.14, 1.3, K.paint, 0, 1.0, sz, g); // the fender
    }
    // 2. the body: chassis, engine deck with grille and exhaust, the cab with its roll cage and glass
    bx(5.2, 0.9, 3.0, K.paint, 0, 1.45, 0, g);
    bx(2.4, 0.95, 2.7, K.paint, -1.4, 2.3, 0, g);
    bx(0.12, 0.8, 2.3, K.grate, -2.62, 2.3, 0, g);
    cyl(0.14, 1.2, M.dark, -0.8, 3.3, 0.9, g, 10);
    cyl(0.18, 0.1, M.dark, -0.8, 3.95, 0.9, g, 10);
    bx(1.8, 0.14, 0.4, K.hazard, 2.5, 1.0, 0, g).scale.set(1, 1, 7); // the front bumper in hazard stripes
    const cab = bx(1.7, 1.5, 1.9, K.paint, 0.6, 2.6, 0, g);
    cab.scale.set(1, 1, 1);
    const glass = bx(0.06, 1.0, 1.6, M.glass, 1.47, 2.75, 0, g);
    glass.castShadow = false;
    for (const [px, pz] of [[1.4, -0.9], [1.4, 0.9], [-0.2, -0.9], [-0.2, 0.9]]) cyl(0.05, 1.6, M.dark, px, 3.45, pz, g, 6);
    bx(1.8, 0.08, 2.0, M.dark, 0.6, 4.25, 0, g);
    for (const sz of [-0.6, 0, 0.6]) ball(0.12, new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3.6, 2.8), toneMapped: false }), 1.4, 4.3, sz, g, 8);
    ball(0.16, new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.2, 0.2), toneMapped: false }), 0.6, 4.45, 0.7, g, 10);
    for (const sz of [-1.2, 1.2]) ball(0.18, new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 4.2), toneMapped: false }), 2.62, 1.6, sz, g, 10);
    // 3. the boom with the bucket wheel: hydraulic cylinders, a lattice, the wheel with its buckets and teeth
    const boom = new THREE.Group();
    boom.position.set(2.4, 1.9, 0);
    boom.rotation.z = -0.38;
    bx(4.6, 0.38, 0.5, K.paint, 2.3, 0, 0.55, boom);
    bx(4.6, 0.38, 0.5, K.paint, 2.3, 0, -0.55, boom);
    for (let i = 0; i < 6; i++) {
      const d = bx(1.16, 0.1, 0.1, M.steel, 0.4 + i * 0.8, 0, 0, boom);
      d.rotation.y = i % 2 ? 0.5 : -0.5;
      d.scale.z = 11;
    }
    g.add(boom);
    const ram = new THREE.Group();
    wire(new V(1.2, 1.6, 0.7), new V(3.6, 2.5, 0.7), 0.1, M.steel, ram);
    wire(new V(1.2, 1.6, -0.7), new V(3.6, 2.5, -0.7), 0.1, M.steel, ram);
    wire(new V(2.4, 2.05, 0.7), new V(3.6, 2.5, 0.7), 0.17, M.silver, ram);
    wire(new V(2.4, 2.05, -0.7), new V(3.6, 2.5, -0.7), 0.17, M.silver, ram);
    g.add(ram);
    const wheelAt = new V(2.4 + Math.cos(-0.38) * 4.6, 1.9 + Math.sin(-0.38) * 4.6, 0);
    const wheel = new THREE.Group();
    wheel.position.copy(wheelAt);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.1, 10, 40), M.steel);
    wheel.add(rim);
    const hubW = cyl(0.34, 0.9, M.dark, 0, 0, 0, wheel, 14);
    hubW.rotation.x = Math.PI / 2;
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const bucket = bx(0.62, 0.55, 0.8, K.paint, Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0, wheel);
      bucket.rotation.z = a;
      for (const tz of [-0.28, 0, 0.28]) {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 6), M.steel);
        tooth.position.set(Math.cos(a) * 1.62, Math.sin(a) * 1.62, tz);
        tooth.rotation.z = a - Math.PI / 2;
        wheel.add(tooth);
      }
      const spoke = bx(0.07, 1.12, 0.12, M.dark, Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0, wheel);
      spoke.rotation.z = a - Math.PI / 2;
    }
    wheel.rotation.x = 0;
    g.add(wheel);
    // 4. the conveyor from the wheel back over the roof to the tank
    const belt = bx(4.4, 0.18, 0.7, K.grate, -0.2, 3.35, 1.5, g);
    belt.rotation.z = 0.2;
    bx(4.4, 0.22, 0.12, M.steel, -0.2, 3.5, 1.9, g).rotation.z = 0.2;
    bx(4.4, 0.22, 0.12, M.steel, -0.2, 3.5, 1.1, g).rotation.z = 0.2;
    sticker("ICE", "#e6f2ff", "#0b3d91", 0.9, 0.4, 0, 1.5, 1.52, g);
    g.scale.setScalar(1.15);
    Object.assign(g.userData, { hl: 2.5, hw: 1.7, vmax: 6, bucketWheel: wheel, camScale: 1.6, digger: true }); // (for the drive: half the track length and width, a slow top speed, the wheel that spins while it digs)
    return g;
  }
  // the depot of the ice mine: two frosted tanks on a frame, pipes and valves between them, a ladder, hazard bands, gauges, a small solar panel
  function makeMine() {
    const g = new THREE.Group();
    const x0 = -52.5;
    const z0 = -54.5;
    g.position.set(x0, groundY(x0, z0), z0);
    const V = THREE.Vector3;
    const K = mineMats();
    // 5. the ice depot next to it: two frosted tanks on a frame, pipes and valves between them, a ladder, hazard bands, gauges, a small solar panel
    const depot = g;
    bx(6.2, 0.3, 3.0, K.grate, 0, 0.35, 0, depot);
    for (const tx of [-1.5, 1.5]) {
      cyl(1.05, 3.4, K.frost, tx, 2.2, 0, depot, 36);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(1.05, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2), K.frost);
      cap.position.set(tx, 3.9, 0);
      depot.add(cap);
      cyl(1.1, 0.3, K.hazard, tx, 0.95, 0, depot, 36);
      cyl(1.1, 0.12, M.steel, tx, 2.3, 0, depot, 36);
      cyl(1.1, 0.12, M.steel, tx, 3.5, 0, depot, 36);
      for (const a of [0.9, 2.4, 4.2]) bx(0.12, 0.7, 0.25, M.dark, tx + Math.cos(a) * 1.0, 0.7, Math.sin(a) * 1.0, depot); // the legs
      ball(0.2, M.white, tx + 1.0, 2.8, 0.4, depot, 16); // gauge
      cyl(0.17, 0.08, M.dark, tx + 1.04, 2.8, 0.4, depot, 16).rotation.z = Math.PI / 2;
    }
    hose([new V(-1.5, 4.8, 0), new V(-0.8, 5.3, 0.3), new V(0.8, 5.3, 0.3), new V(1.5, 4.8, 0)], 0.11, M.steel, depot);
    hose([new V(-0.5, 0.9, 0.9), new V(0, 0.6, 1.5), new V(0.5, 0.9, 0.9)], 0.12, M.dark, depot);
    for (const [vx, vy] of [[-0.8, 5.3], [0.8, 5.3]]) {
      cyl(0.16, 0.3, M.steel, vx, vy + 0.25, 0.3, depot, 12);
      const wh = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 6, 16), new THREE.MeshStandardMaterial({ color: 0xc23b2a, roughness: 0.5 }));
      wh.position.set(vx, vy + 0.5, 0.3);
      wh.rotation.x = Math.PI / 2;
      depot.add(wh);
    }
    for (let i = 0; i < 9; i++) bx(0.7, 0.05, 0.05, M.steel, 0, 0.8 + i * 0.42, 1.25, depot).rotation.set(0, 0, 0); // ladder rungs
    for (const lx of [-0.35, 0.35]) bx(0.05, 3.8, 0.05, M.steel, lx, 2.6, 1.25, depot);
    sticker("H₂O  ICE", "#e6f2ff", "#0b3d91", 1.5, 0.6, -1.5, 2.3, 1.07, depot);
    const post = cyl(0.06, 2.2, M.steel, 3.6, 1.4, 0.8, depot, 8);
    const pan = bx(1.8, 0.06, 1.2, M.solar, 3.6, 2.7, 0.8, depot);
    pan.rotation.x = -0.6;
    // the hose stub where the excavator's hose is plugged in
    hose([new V(-3.2, 0.5, 1.6), new V(-4.2, 0.35, 2.4), new V(-5.0, 0.3, 3.2)], 0.14, M.rubber, g);
    g.scale.setScalar(1.15);
    return g;
  }
  function makeGreenhouse() {
    const g = new THREE.Group();
    const d = new THREE.Vector2(-0.7071, -0.7071);
    const tunnel = cyl(1.0, 9, M.silver, 0, 1.4, 0, g, 20);
    tunnel.rotation.z = Math.PI / 2;
    tunnel.position.x = 7;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.6, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), M.glass);
    dome.position.set(14.6, 0.2, 0);
    dome.castShadow = false;
    g.add(dome);
    cyl(3.7, 0.4, M.white, 14.6, 0.2, 0, g, 36);
    for (let i = 0; i < 8; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.04, 6, 24, Math.PI), M.steel);
      rib.position.set(14.6, 0.2, 0);
      rib.rotation.y = (i / 8) * Math.PI;
      g.add(rib);
    }
    for (let i = 0; i < 42; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 2.8;
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.22 + Math.random() * 0.15, 0.7 + Math.random() * 0.6, 7), M.green);
      c.position.set(14.6 + Math.cos(a) * r, 0.7, Math.sin(a) * r);
      c.castShadow = true;
      g.add(c);
    }
    g.rotation.y = Math.atan2(-d.y, d.x);
    return g;
  }
  // the radio telescope on the far side (in the spirit of LuSEE-Night): a sheet of crinkled gold foil with sandbags at the edges, white electronics with
  // a foil blanket, twelve dipole antennas of aluminium tubes on insulators, guyed with fine wires, cables to the electronics, a solar panel and a star tracker
  // the propellant plant: a white box with the electrolysers and the cooler, two upright tanks (the big one for the hydrogen, which is light and
  // needs room, the small one for the oxygen), the pipes between them, and a radiator wing that gives the heat of the cooler away into space
  function makeFuelPlant() {
    const g = new THREE.Group();
    bx(5.2, 0.35, 4.2, M.dark, 0, 0.18, 0, g); // the skid
    bx(3.0, 2.4, 3.4, M.white, -0.9, 1.55, 0, g); // electrolysers and cooler
    bx(3.02, 0.25, 3.42, M.silver, -0.9, 2.62, 0, g);
    for (const z of [-1, 0, 1]) bx(0.08, 1.6, 0.6, M.dark, 0.62, 1.5, z, g); // the vents
    cyl(0.95, 4.4, M.white, 1.5, 2.55, -0.9, g, 28); // hydrogen
    ball(0.95, M.white, 1.5, 4.75, -0.9, g, 24).scale.y = 0.55;
    ball(0.95, M.white, 1.5, 0.35, -0.9, g, 24).scale.y = 0.4;
    cyl(0.75, 2.6, M.steel, 1.6, 1.65, 1.2, g, 24); // oxygen
    ball(0.75, M.steel, 1.6, 2.95, 1.2, g, 20).scale.y = 0.55;
    for (const [y, c] of [[1.6, 0x58b4ff], [3.6, 0x58b4ff]]) cyl(0.97, 0.12, new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }), 1.5, y, -0.9, g, 28);
    cyl(0.77, 0.12, new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.5 }), 1.6, 2.2, 1.2, g, 24);
    // pipes from the box to the tanks
    for (const [z, y] of [[-0.9, 2.2], [1.2, 1.4]]) {
      const p = cyl(0.09, 1.6, M.steel, 0.4, y, z, g, 8);
      p.rotation.z = Math.PI / 2;
    }
    // the radiator: a thin wing on a mast, edge to the Sun
    cyl(0.08, 2.4, M.steel, -2.6, 3.9, 0, g, 8);
    const rad = bx(0.06, 1.8, 3.6, M.silver, -2.6, 4.6, 0, g);
    rad.castShadow = false;
    ball(0.12, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 2.4, 4), toneMapped: false }), -0.9, 2.9, 1.2, g, 10); // the running light
    return g;
  }
  // the oxygen plant of Mars (after MOXIE): a gold box with the electrolysis stack, a filter on top that draws in the dusty air, a compressor,
  // a row of small oxygen bottles and a radiator for the heat (the stack works at 800 °C)
  function makeOxygenPlant() {
    const g = new THREE.Group();
    const gold = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.75, roughness: 0.35, emissive: 0x3a2508 });
    bx(5.6, 0.35, 3.6, M.dark, 0, 0.18, 0, g); // the skid
    bx(2.6, 2.0, 2.6, gold, -1.2, 1.35, 0, g); // the stack in its box
    cyl(0.75, 0.9, M.silver, -1.2, 2.8, 0, g, 20); // the filter of the air intake
    cyl(0.8, 0.08, M.dark, -1.2, 3.28, 0, g, 20);
    cyl(0.5, 1.8, M.white, 1.0, 1.25, -1.0, g, 18).rotation.z = Math.PI / 2; // the compressor
    for (let i = 0; i < 4; i++) cyl(0.32, 1.7, M.white, 0.6 + i * 0.75, 1.2, 1.0, g, 14); // oxygen bottles
    for (let i = 0; i < 4; i++) cyl(0.33, 0.1, new THREE.MeshStandardMaterial({ color: 0x58b4ff, roughness: 0.5 }), 0.6 + i * 0.75, 1.7, 1.0, g, 14);
    cyl(0.07, 2.2, M.steel, -2.9, 1.5, 0, g, 8); // the radiator on its mast
    bx(0.06, 1.4, 2.8, M.silver, -2.9, 2.6, 0, g).castShadow = false;
    ball(0.12, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 2.4, 4), toneMapped: false }), -1.2, 2.45, 1.32, g, 10); // the running light
    return g;
  }
  function makeTelescope() {
    const g = new THREE.Group();
    const V = THREE.Vector3;
    const rr = lcg(41);
    const fil = foilTextures([222, 166, 62], 31);
    const gold = e({ ...surface(fil, 22, 22), normalScale: new THREE.Vector2(3.2, 3.2), metalness: 0.7, roughness: 0.38, emissive: 0x7a5516, side: THREE.DoubleSide }); // (lit gold: a metal alone turns almost black under the dim lunar sky)
    // the foil: a wide sheet that lies a little uneven, lower at the edges
    const S = 30;
    const sheetGeo = new THREE.PlaneGeometry(S, S, 70, 70);
    sheetGeo.rotateX(-Math.PI / 2);
    const pos = sheetGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const edge = Math.max(Math.abs(x), Math.abs(z)) / (S / 2);
      pos.setY(i, 0.09 + 0.05 * Math.sin(x * 0.9) * Math.cos(z * 0.7) + (rr() - 0.5) * 0.05 - Math.max(0, edge - 0.82) * 0.5);
    }
    sheetGeo.computeVertexNormals();
    const sheet = new THREE.Mesh(sheetGeo, gold);
    sheet.receiveShadow = true;
    g.add(sheet);
    const bagM = e({ color: 0x4b4944, roughness: 1, metalness: 0 });
    for (let i = 0; i < 44; i++) {
      const t = (i / 44) * 4;
      const side = Math.floor(t);
      const u = (t - side) * S - S / 2;
      const [bx2, bz2] = [[u, -S / 2], [S / 2, u], [-u, S / 2], [-S / 2, -u]][side];
      const bag = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), bagM);
      bag.scale.set(1, 0.45, 0.8);
      bag.position.set(bx2 * 0.985, 0.2, bz2 * 0.985);
      bag.rotation.y = rr() * 3;
      bag.castShadow = true;
      g.add(bag);
    }
    // the electronics: a white box with panel seams, a gold blanket on the top and the sides, a radiator and the star tracker
    bx(2.6, 1.5, 2.4, M.white, 0, 0.95, 0, g);
    bx(2.72, 0.5, 2.52, M.gold, 0, 1.6, 0, g);
    bx(0.14, 1.0, 2.2, M.gold, 1.36, 0.9, 0, g);
    bx(0.14, 1.0, 2.2, M.gold, -1.36, 0.9, 0, g);
    bx(1.6, 0.08, 1.1, M.silver, 0.1, 1.9, 0.2, g);
    const tracker = cyl(0.26, 0.7, M.dark, -0.8, 2.15, -0.7, g, 16);
    tracker.rotation.z = 0.35;
    cyl(0.3, 0.14, M.dark, -0.95, 2.45, -0.7, g, 16).rotation.z = 0.35;
    cyl(0.05, 1.4, M.steel, 0.9, 2.3, -0.7, g, 8);
    const pv = bx(3.2, 0.06, 2.0, M.solar, 0.9, 3.1, -0.7, g);
    pv.rotation.x = -0.5;
    bx(0.12, 0.06, 2.1, M.silver, 0.9, 3.1, -0.7, g).rotation.x = -0.5;
    // the antennas: tube mast on an insulator and a base plate, a crossbar with caps, a guy wire to three stakes, a cable to the box
    const alu = e({ color: 0xd2d6db, metalness: 1, roughness: 0.3 });
    const plastic = e({ color: 0xe9e6dc, roughness: 0.55, metalness: 0 });
    const cableM = e({ color: 0x1b1c1f, roughness: 0.8, metalness: 0 });
    const wireM = e({ color: 0xc8c8c8, roughness: 0.4, metalness: 0.9 });
    for (let arm = 0; arm < 3; arm++) {
      for (let k = 1; k <= 4; k++) {
        const a = (arm / 3) * Math.PI * 2 + k * 0.22;
        const r = 3.6 + k * 2.7;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        const grp = new THREE.Group();
        grp.position.set(x, 0.1, z);
        grp.rotation.y = -a;
        cyl(0.42, 0.07, M.dark, 0, 0.04, 0, grp, 20);
        for (let b = 0; b < 4; b++) ball(0.04, M.steel, Math.cos(b * 1.57) * 0.3, 0.09, Math.sin(b * 1.57) * 0.3, grp, 6);
        cyl(0.09, 0.55, plastic, 0, 0.35, 0, grp, 12);
        cyl(0.045, 3.2, alu, 0, 2.2, 0, grp, 10);
        cyl(0.06, 0.12, plastic, 0, 3.85, 0, grp, 8);
        const bar = cyl(0.035, 3.0, alu, 0, 3.1, 0, grp, 8);
        bar.rotation.x = Math.PI / 2;
        for (const s2 of [-1.5, 1.5]) ball(0.07, plastic, 0, 3.1, s2, grp, 8);
        for (let q = 0; q < 3; q++) {
          const sa = q * 2.09 + 0.5;
          const stake = new V(Math.cos(sa) * 2.0, 0.05, Math.sin(sa) * 2.0);
          wire(new V(0, 3.84, 0), stake, 0.008, wireM, grp);
          cyl(0.03, 0.3, M.steel, stake.x, 0.12, stake.z, grp, 6);
        }
        g.add(grp);
        const local = new V(x, 0.2, z);
        hose([local, local.clone().multiplyScalar(0.6).setY(0.08), new V(Math.cos(a) * 1.5, 0.12, Math.sin(a) * 1.5), new V(1.25, 0.6, Math.sin(a) * 0.5)], 0.025, cableM, g);
      }
    }
    return g;
  }
  function makeDish() {
    const g = new THREE.Group();
    g.position.set(9, 0, -11);
    cyl(0.14, 6.5, M.steel, 0, 3.25, 0, g, 10);
    const head = new THREE.Group();
    head.position.y = 6.6;
    const dish = new THREE.Mesh(new THREE.SphereGeometry(2.0, 40, 12, 0, Math.PI * 2, 0, Math.PI / 3.1), M.white);
    dish.material = M.white.clone();
    dish.material.side = THREE.DoubleSide;
    dish.scale.y = 0.55;
    dish.castShadow = dish.receiveShadow = true;
    head.add(dish);
    cyl(0.04, 1.6, M.steel, 0, -0.8, 0, head, 6);
    ball(0.12, M.dark, 0, -1.62, 0, head, 10);
    head.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), earthDir.clone().setY(earthDir.y * 0.6).normalize());
    g.add(head);
    return g;
  }
  // the rover of the base: VIPER, the robot that looks for water ice at the Moon's south pole (about 1.5 m wide, 430 kg, 20 cm/s on the Moon;
  // drawn here twice that size). A gold lower body on four wheels with their own arms, a blue tapered hull of solar cells, a mast with the
  // cameras, a radiator, a drill at the front and two lights. Forward is +z.
  function makeViper() {
    const g = new THREE.Group();
    const R = 0.62; // wheel radius
    g.userData.wheelR = R;
    Object.assign(g.userData, { hl: 1.8, hw: 1.75, vmax: 16 }); // half the wheelbase and track for the lie on the ground, and the top speed
    const K = roverMaterials();
    bx(2.7, 0.8, 3.3, K.foil, 0, 1.3, 0, g); // the lower body in gold foil
    bx(2.9, 0.12, 3.5, K.panel, 0, 0.95, 0, g);
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 2.15, 1.5, 4, 24, true), K.cells); // the tapered hull covered with solar cells (cut into 24 rows: a single long trapezoid bends the straight lines of the picture where its two triangles meet)
    hull.rotation.y = Math.PI / 4;
    hull.position.y = 2.45;
    hull.castShadow = hull.receiveShadow = true;
    g.add(hull);
    bx(1.7, 0.1, 1.7, K.panel, 0, 3.22, 0, g); // the flat top
    bx(0.55, 0.9, 0.5, K.panel, -0.95, 3.5, -0.9, g); // the radiator
    cyl(0.1, 2.3, M.steel, 0.35, 4.35, -0.5, g, 8); // the mast
    bx(0.95, 0.5, 0.5, K.panel, 0.35, 5.6, -0.5, g); // the camera head
    for (const dx of [-0.28, 0.28]) cyl(0.12, 0.12, M.glass, 0.35 + dx, 5.6, -0.2, g, 10).rotation.x = Math.PI / 2;
    cyl(0.05, 1.0, M.steel, -0.2, 4.0, -0.6, g, 6); // the small antenna
    // the drill at the front: a housing and the long bit
    bx(0.9, 0.55, 0.7, M.yellow, 0, 1.55, 1.85, g);
    cyl(0.13, 1.7, M.steel, 0, 1.2, 2.1, g, 8);
    cyl(0.2, 0.18, M.dark, 0, 0.42, 2.1, g, 8);
    const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4, 3.4), toneMapped: false });
    for (const sx of [-0.95, 0.95]) ball(0.14, lamp, sx, 1.75, 1.72, g, 10);
    g.userData.wheels = [];
    for (const sx of [-1.75, 1.75]) for (const sz of [-1.35, 1.35]) {
      bx(0.5, 0.16, 0.16, K.foil, sx * 0.78, 1.0, sz, g); // the arm from the body to the wheel
      const spin = new THREE.Group(); // the wheel turns round its own axis (along x) when the rover drives
      spin.position.set(sx, R, sz);
      g.add(spin);
      const w = cyl(R, 0.55, K.rubber, 0, 0, 0, spin, 20);
      w.rotation.z = Math.PI / 2;
      const hub = cyl(0.3, 0.6, M.steel, 0, 0, 0, spin, 12);
      hub.rotation.z = Math.PI / 2;
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        const lug = bx(0.58, 0.12, 0.2, M.steel, 0, Math.sin(a) * (R + 0.04), Math.cos(a) * (R + 0.04), spin); // the treads, so that the turning is seen
        lug.rotation.x = -a;
      }
      g.userData.wheels.push(spin);
    }
    sticker("VIPER", "#f2f2f2", "#1b2a55", 1.1, 0.4, 1.46, 1.3, 0.2, g, Math.PI / 2);
    return g;
  }
  // a wheel that turns round its own axis (x) when the rover drives: a tyre, a hub and treads
  function wheelOf(g, R, wd, x, z, tyre, lugs, hubR = 0.3) {
    const spin = new THREE.Group();
    spin.position.set(x, R, z);
    g.add(spin);
    cyl(R, wd, tyre, 0, 0, 0, spin, 24).rotation.z = Math.PI / 2;
    cyl(hubR * R / 0.62, wd * 1.08, M.steel, 0, 0, 0, spin, 12).rotation.z = Math.PI / 2;
    for (let k = 0; k < lugs; k++) {
      const a = (k / lugs) * Math.PI * 2;
      const lug = bx(wd * 1.05, R * 0.16, R * 0.3, M.dark, 0, Math.sin(a) * (R + 0.03), Math.cos(a) * (R + 0.03), spin);
      lug.rotation.x = -a;
    }
    (g.userData.wheels ??= []).push(spin);
    return spin;
  }
  // a wire-mesh wheel (as of the Apollo rover and the new moon cars): three hoops of wire on the rim, chevron cleats across them, and spokes to a hub
  function meshWheel(g, R, wd, x, z, metal) {
    const spin = new THREE.Group();
    spin.position.set(x, R, z);
    g.add(spin);
    const wireM = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.8, roughness: 0.4 });
    for (const dx of [-wd * 0.4, 0, wd * 0.4]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(R - 0.05, 0.05, 6, 34), wireM);
      hoop.rotation.y = Math.PI / 2;
      hoop.position.x = dx;
      spin.add(hoop);
    }
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2;
      const c = bx(wd * 0.95, 0.045, 0.1, wireM, 0, Math.sin(a) * (R - 0.02), Math.cos(a) * (R - 0.02), spin);
      c.rotation.x = -a;
      c.rotation.y = k % 2 ? 0.35 : -0.35;
      c.castShadow = false;
    }
    cyl(R * 0.26, wd * 0.55, M.white, 0, 0, 0, spin, 16).rotation.z = Math.PI / 2;
    cyl(R * 0.12, wd * 0.75, metal, 0, 0, 0, spin, 10).rotation.z = Math.PI / 2;
    for (const dx of [-wd * 0.32, wd * 0.32]) for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const sp = bx(0.02, R * 0.7, 0.02, metal, dx, Math.sin(a) * R * 0.5, Math.cos(a) * R * 0.5, spin);
      sp.rotation.x = -a;
      sp.castShadow = false;
    }
    (g.userData.wheels ??= []).push(spin);
    return spin;
  }
  // the Apollo Lunar Roving Vehicle (1971 to 1972): an open frame for two astronauts on four wire-mesh wheels, a dish on a mast, a TV camera
  function makeLrv() {
    const g = new THREE.Group();
    const K = roverMaterials();
    const R = 0.7;
    Object.assign(g.userData, { wheelR: R, hl: 2.1, hw: 1.9, vmax: 22 });
    bx(2.5, 0.16, 4.8, M.silver, 0, 1.2, 0, g); // the floor
    bx(2.9, 0.22, 1.4, K.foil, 0, 1.45, 2.3, g); // the front battery box in gold foil
    bx(2.9, 0.22, 1.4, K.foil, 0, 1.45, -2.3, g); // and the rear one
    for (const sx of [-0.55, 0.55]) {
      bx(0.7, 0.12, 0.8, M.white, sx, 1.62, 0.0, g); // the seats
      bx(0.7, 0.9, 0.1, M.white, sx, 2.0, -0.45, g);
      bx(0.5, 0.2, 0.5, M.white, sx, 1.45, 0.3, g);
    }
    cyl(0.05, 1.1, M.steel, 0, 2.0, 0.9, g, 6); // the control T-handle between and in front of the seats
    bx(0.6, 0.06, 0.06, M.dark, 0, 2.55, 0.9, g);
    for (const sx of [-1.15, 1.15]) for (const sz of [-1.9, 1.9]) {
      bx(0.12, 0.8, 0.12, M.steel, sx * 0.88, 1.05, sz, g); // the spring arms to the wheels
      wheelOf(g, R, 0.5, sx, sz, K.mesh ?? M.steel, 20, 0.28);
    }
    cyl(0.04, 2.4, M.steel, -0.9, 2.9, 2.0, g, 6); // the mast
    const dish = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.55, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xe8e0c0, metalness: 0.4, roughness: 0.5, side: THREE.DoubleSide })); // the umbrella dish
    dish.position.set(-0.9, 4.25, 2.0);
    dish.rotation.x = -2.2;
    g.add(dish);
    bx(0.6, 0.4, 0.5, M.dark, 0.9, 2.6, 2.1, g); // the TV camera
    sticker("USA", "#f2f2f2", "#1b2a55", 0.8, 0.3, 1.26, 1.45, 0.0, g, Math.PI / 2);
    for (const sx of [-0.55, 0.55]) {
      const a = makeAstronaut(sx > 0 ? 3 : 4, true);
      a.scale.setScalar(0.62);
      a.position.set(sx, 1.35, 0.0);
      a.rotation.y = 0;
      g.add(a);
    }
    return g;
  }
  // Lunokhod 1 and 2 (1970 and 1973): a bathtub body with a round lid that opens to the Sun, eight wheels, TV windows and a high-gain antenna
  function makeLunokhod() {
    const g = new THREE.Group();
    const K = roverMaterials();
    const R = 0.62;
    Object.assign(g.userData, { wheelR: R, hl: 2.6, hw: 1.95, vmax: 12 });
    const tub = cyl(2.0, 1.4, M.silver, 0, 1.9, 0, g, 28, 1.5); // the tub, wider at the top
    tub.scale.z = 1.35;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.09, 8, 36), M.steel);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 2.6;
    rim.scale.y = 1.35;
    g.add(rim);
    const lid = cyl(1.95, 0.1, K.cells, 0, 3.1, -1.9, g, 32); // the lid, tilted up and back with its solar cells
    lid.scale.z = 1.3;
    lid.rotation.x = -0.9;
    cyl(0.07, 1.2, M.steel, 0, 2.9, -2.4, g, 6).rotation.x = -0.5;
    bx(1.4, 0.5, 0.2, K.panel, 0, 2.0, 2.6, g); // the front with the TV windows
    for (const sx of [-0.4, 0.4]) cyl(0.12, 0.1, M.glass, sx, 2.0, 2.72, g, 10).rotation.x = Math.PI / 2;
    cyl(0.04, 1.8, M.steel, 0.9, 3.5, 0.6, g, 6);
    const hg = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.28, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xdadada, metalness: 0.4, roughness: 0.5, side: THREE.DoubleSide }));
    hg.position.set(0.9, 4.35, 0.6);
    hg.rotation.x = -1.3;
    g.add(hg);
    cyl(0.03, 1.4, M.steel, -0.8, 3.4, 0.9, g, 6);
    for (const sz of [-2.6, -0.87, 0.87, 2.6]) for (const sx of [-1.95, 1.95]) {
      bx(0.12, 0.9, 0.12, M.steel, sx * 0.9, 1.0, sz, g);
      wheelOf(g, R, 0.42, sx, sz, M.steel, 16, 0.26);
    }
    sticker("CCCP", "#d9d9d9", "#9a1b1b", 1.0, 0.36, 2.06, 2.0, 0.0, g, Math.PI / 2);
    return g;
  }
  // Yutu-2 (2019): the Chinese rover on the far side of the Moon, a gold box with two solar wings, a mast with cameras and six wheels on rocker arms
  function makeYutu() {
    const g = new THREE.Group();
    const K = roverMaterials();
    const R = 0.58;
    Object.assign(g.userData, { wheelR: R, hl: 2.1, hw: 1.9, vmax: 10 });
    bx(2.5, 1.2, 3.2, K.foil, 0, 1.75, 0, g); // the box in gold foil
    bx(2.6, 0.08, 3.3, K.panel, 0, 2.38, 0, g);
    for (const sx of [-1, 1]) {
      const wing = bx(1.7, 0.07, 3.0, K.cells, sx * 2.15, 2.9, 0, g); // the solar wings, tilted up
      wing.rotation.z = -sx * 0.45;
      wing.material = K.cells;
    }
    cyl(0.08, 2.0, M.steel, -0.5, 3.4, -0.9, g, 8); // the mast
    bx(1.0, 0.45, 0.45, K.panel, -0.5, 4.5, -0.9, g);
    for (const dx of [-0.28, 0.28]) cyl(0.12, 0.12, M.glass, -0.5 + dx, 4.5, -0.64, g, 10).rotation.x = Math.PI / 2;
    cyl(0.06, 1.2, M.steel, 0.7, 3.0, -1.0, g, 6);
    bx(0.5, 0.3, 0.8, M.yellow, 0.5, 1.5, 1.8, g); // the arm with the spectrometer at the front
    for (const sx of [-1.9, 1.9]) for (const sz of [-1.9, 0, 1.9]) {
      bx(0.5, 0.14, 0.14, M.steel, sx * 0.82, 1.0, sz, g);
      wheelOf(g, R, 0.5, sx, sz, K.rubber, 14, 0.26);
    }
    sticker("CNSA", "#f2f2f2", "#b3201f", 0.9, 0.34, 1.27, 1.8, 0.2, g, Math.PI / 2);
    return g;
  }
  // Pragyan (India, 2023, Chandrayaan-3): a small rover of 26 kg, the first near the south pole; six wheels, a solar panel on top
  function makePragyan() {
    const g = new THREE.Group();
    const K = roverMaterials();
    const R = 0.46;
    Object.assign(g.userData, { wheelR: R, hl: 1.4, hw: 1.5, vmax: 8 });
    bx(2.0, 0.7, 2.6, K.foil, 0, 1.3, 0, g);
    const top = bx(2.0, 0.07, 2.4, K.cells, 0, 1.72, 0, g); // the solar panel lid
    top.rotation.x = 0.1;
    bx(0.4, 0.3, 0.3, K.panel, 0.4, 2.0, 1.1, g); // the cameras at the front
    cyl(0.04, 1.0, M.steel, -0.6, 2.2, -0.9, g, 6);
    bx(0.3, 0.3, 0.5, M.yellow, 0, 1.15, 1.45, g); // the spectrometer arm
    for (const sx of [-1.5, 1.5]) for (const sz of [-1.45, 0, 1.45]) {
      bx(0.45, 0.12, 0.12, M.steel, sx * 0.7, 0.95, sz, g);
      wheelOf(g, R, 0.4, sx, sz, K.rubber, 12, 0.22);
    }
    sticker("ISRO", "#f2f2f2", "#d27a14", 0.8, 0.3, 1.01, 1.3, 0.2, g, Math.PI / 2);
    return g;
  }
  // the Lunar Terrain Vehicle (NASA, planned for Artemis, a generic design): an open rover for two astronauts on four large wheels with wire-mesh
  // tyres and a swing arm and spring at each wheel. A tube frame with a roll hoop, two bucket seats with harnesses and a hand controller between them,
  // a console with screens, a nose in white and gold foil with a light bar and headlamps, a rear bed with tool boxes and sample bags, a battery in
  // gold foil, a solar panel, a mast with a big dish, a camera and a whip antenna. Forward is +z.
  function makeLtv() {
    const g = new THREE.Group();
    const K = roverMaterials();
    const R = 0.85;
    Object.assign(g.userData, { wheelR: R, hl: 2.4, hw: 2.1, vmax: 24 });
    const V = THREE.Vector3;
    const tube = new THREE.MeshStandardMaterial({ color: 0xd9dce1, metalness: 0.7, roughness: 0.35 });
    const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4, 3.4), toneMapped: false });
    const screen = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 1.6, 2.6), toneMapped: false });
    const orange = new THREE.MeshStandardMaterial({ color: 0xe0701c, roughness: 0.55, metalness: 0.2 });
    // the frame: two side rails and cross members, the floor plate with a non-slip strip
    for (const sx of [-0.95, 0.95]) {
      cyl(0.07, 5.6, tube, sx, 1.42, 0, g, 10).rotation.x = Math.PI / 2;
      cyl(0.05, 5.0, tube, sx, 1.85, 0.1, g, 8).rotation.x = Math.PI / 2;
    }
    for (const z of [-2.4, -0.8, 0.8, 2.4]) cyl(0.06, 2.0, tube, 0, 1.42, z, g, 8).rotation.z = Math.PI / 2;
    bx(1.9, 0.1, 3.3, M.white, 0, 1.52, 0.3, g);
    bx(1.5, 0.02, 0.9, M.dark, 0, 1.585, 1.5, g);
    // the four wheels: a wire-mesh tyre on a hub, with a swing arm, a spring and a fender that keeps the dust down
    for (const sx of [-1.45, 1.45]) for (const sz of [-2.4, 2.4]) {
      const side = Math.sign(sx);
      wire(new V(side * 0.95, 1.4, sz * 0.82), new V(side * 1.42, 1.05, sz), 0.07, tube, g); // the lower arm
      wire(new V(side * 0.95, 1.85, sz * 0.82), new V(side * 1.42, 1.55, sz), 0.05, tube, g); // the upper arm
      wire(new V(side * 0.9, 1.95, sz * 0.72), new V(side * 1.35, 1.2, sz), 0.1, M.gold, g); // the spring
      wire(new V(side * 0.9, 1.95, sz * 0.72), new V(side * 1.35, 1.2, sz), 0.04, M.dark, g); // and its damper
      const w = meshWheel(g, R, 0.7, sx, sz, tube);
      const fender = bx(0.9, 0.05, 1.7, M.white, sx + side * 0.05, R * 2 + 0.28, sz, g);
      fender.rotation.z = 0;
    }
    // the nose: white panels with a gold foil band, the light bar and four headlamps
    bx(2.0, 0.55, 1.5, M.white, 0, 1.82, 2.3, g).rotation.x = -0.12;
    bx(2.04, 0.14, 1.52, K.foil, 0, 1.58, 2.3, g);
    bx(2.2, 0.12, 0.22, M.dark, 0, 2.2, 2.95, g);
    for (const sx of [-0.9, -0.45, 0, 0.45, 0.9]) ball(0.1, lamp, sx, 2.2, 3.07, g, 10);
    for (const sx of [-0.8, 0.8]) {
      ball(0.17, lamp, sx, 1.85, 3.05, g, 12);
      cyl(0.19, 0.12, M.dark, sx, 1.85, 3.0, g, 14).rotation.x = Math.PI / 2;
    }
    // the roll hoop over the seats and the handrails
    for (const sx of [-0.95, 0.95]) {
      cyl(0.045, 1.5, tube, sx, 2.2, -0.2, g, 8);
      cyl(0.04, 1.4, tube, sx * 0.99, 2.88, 0.45, g, 8).rotation.x = Math.PI / 2 + 0.06;
      cyl(0.04, 0.7, tube, sx, 2.55, 1.15, g, 8).rotation.x = 0.5;
    }
    cyl(0.045, 1.9, tube, 0, 2.95, -0.2, g, 8).rotation.z = Math.PI / 2;
    // the seats: a pan, a back with a headrest, side bolsters, a harness, and the hand controller between them
    for (const sx of [-0.55, 0.55]) {
      bx(0.7, 0.14, 0.8, M.dark, sx, 1.7, 0.55, g);
      bx(0.7, 1.0, 0.13, M.dark, sx, 2.25, 0.05, g).rotation.x = -0.1;
      ball(0.2, M.dark, sx, 2.85, 0.0, g, 12).scale.set(1.1, 0.8, 0.6);
      for (const bs of [-1, 1]) bx(0.08, 0.5, 0.5, M.dark, sx + bs * 0.38, 1.95, 0.4, g);
      for (const hs of [-0.18, 0.18]) bx(0.06, 0.9, 0.03, orange, sx + hs, 2.28, 0.13, g);
    }
    cyl(0.03, 0.4, M.steel, 0, 1.9, 0.95, g, 6);
    ball(0.07, M.dark, 0, 2.12, 0.95, g, 10);
    // the console: a panel with two screens on a post
    bx(1.5, 0.12, 0.5, M.dark, 0, 1.95, 1.55, g).rotation.x = -0.5;
    bx(0.5, 0.3, 0.03, screen, -0.35, 2.1, 1.7, g).rotation.x = -0.5;
    bx(0.5, 0.3, 0.03, screen, 0.35, 2.1, 1.7, g).rotation.x = -0.5;
    // the rear bed: tool boxes, sample bags and a coil of cable, and the battery in gold foil
    bx(2.0, 0.1, 1.6, M.white, 0, 1.85, -2.1, g);
    bx(1.1, 0.5, 0.7, orange, -0.5, 2.15, -2.2, g);
    bx(0.7, 0.4, 0.7, orange, 0.55, 2.1, -2.0, g);
    bx(0.5, 0.3, 0.6, M.dark, 0.55, 2.45, -2.0, g);
    for (let i = 0; i < 3; i++) cyl(0.14, 0.4, M.white, -0.75 + i * 0.35, 2.55, -2.2, g, 10).rotation.x = Math.PI / 2;
    bx(2.0, 0.4, 0.9, K.foil, 0, 1.6, -2.75, g);
    // the solar panel on two posts, tilted to the Sun
    for (const sx of [-0.8, 0.8]) cyl(0.03, 1.1, tube, sx, 2.7, -2.5, g, 6);
    const pan = bx(2.0, 0.05, 1.1, K.cells, 0, 3.2, -2.5, g);
    pan.rotation.x = 0.35;
    // the mast with a big dish, a camera and a whip antenna
    cyl(0.05, 2.6, tube, 0.95, 3.2, -1.7, g, 8);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 10, 0, Math.PI * 2, 0, Math.PI / 3), new THREE.MeshStandardMaterial({ color: 0xf0f0f0, metalness: 0.4, roughness: 0.4, side: THREE.DoubleSide }));
    dish.position.set(0.95, 4.65, -1.7);
    dish.rotation.x = -1.9;
    g.add(dish);
    cyl(0.02, 0.5, tube, 0.95, 4.65, -1.45, g, 6).rotation.x = Math.PI / 2 - 0.3;
    bx(0.3, 0.2, 0.2, M.dark, -0.95, 3.0, -1.7, g);
    ball(0.06, lamp, -0.95, 3.0, -1.58, g, 8);
    cyl(0.015, 1.8, tube, -0.95, 3.9, -1.7, g, 5);
    sticker("LTV", "#f2f2f2", "#1b2a55", 0.9, 0.34, 1.0, 1.85, 0.0, g, Math.PI / 2);
    sticker("LTV", "#f2f2f2", "#1b2a55", 0.9, 0.34, -1.0, 1.85, 0.0, g, -Math.PI / 2);
    for (const sx of [-0.55, 0.55]) {
      const a = makeAstronaut(sx > 0 ? 5 : 6, true);
      a.scale.setScalar(0.62);
      a.position.set(sx, 1.62, 0.5);
      g.add(a);
    }
    return g;
  }
  // the pressurized rover of a Mars base (after NASA's Small Pressurized Rover and the Lunar Cruiser of JAXA and Toyota, a generic design): a
  // closed cabin in which the crew drives without suits, windows at the front, two suit ports at the back, panels on the roof, six wheels
  function makePressRover() {
    const g = new THREE.Group();
    const K = roverMaterials();
    const R = 0.8;
    Object.assign(g.userData, { wheelR: R, hl: 3.3, hw: 2.1, vmax: 18 });
    bx(2.8, 0.25, 6.6, M.white, 0, 1.4, 0, g); // the chassis
    bx(2.7, 1.9, 5.2, M.white, 0, 2.5, -0.3, g); // the cabin
    bx(2.6, 1.0, 0.9, M.white, 0, 2.05, 2.75, g); // the nose, under the windows
    bx(2.72, 0.14, 5.3, M.dark, 0, 1.62, -0.3, g); // a dark band along the foot of the cabin
    bx(2.2, 0.62, 0.06, M.window, 0, 2.95, 2.31, g); // the front windows
    for (const sx of [-1, 1]) bx(0.06, 0.5, 1.3, M.window, sx * 1.36, 2.95, 1.35, g); // and one at each side
    for (const sx of [-0.62, 0.62]) {
      // the suit ports: a suit hangs outside on the back wall, the crew climbs in from the cabin
      bx(0.9, 1.3, 0.1, M.dark, sx, 2.45, -2.95, g);
      bx(0.62, 0.8, 0.3, M.white, sx, 2.55, -3.1, g);
    }
    bx(2.6, 0.08, 4.2, K.cells, 0, 3.5, -0.5, g); // panels on the roof
    cyl(0.05, 1.6, M.steel, 0.9, 4.2, -2.4, g, 6);
    const dish = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.35, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xeeeeee, metalness: 0.4, roughness: 0.5, side: THREE.DoubleSide }));
    dish.position.set(0.9, 5.0, -2.4);
    dish.rotation.x = -2.0;
    g.add(dish);
    for (const sx of [-0.8, 0.8]) ball(0.14, new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 4, 3.4), toneMapped: false }), sx, 2.1, 3.22, g, 10);
    for (const sx of [-1.45, 1.45]) for (const sz of [-2.5, 0, 2.5]) {
      bx(0.14, 0.6, 0.14, M.steel, sx * 0.9, 1.1, sz, g);
      wheelOf(g, R, 0.6, sx, sz, K.rubber, 20, 0.34);
    }
    sticker("SPR", "#f2f2f2", "#7a2f1b", 0.8, 0.3, 1.37, 2.2, -1.0, g, Math.PI / 2);
    return g;
  }
  const ROVER_KINDS = { viper: makeViper, lrv: makeLrv, ltv: makeLtv, lunokhod: makeLunokhod, yutu: makeYutu, pragyan: makePragyan };
  let roverKind = "viper";
  function makeRover(kind = roverKind) {
    const g = (ROVER_KINDS[kind] ?? makeViper)();
    g.userData.kind = kind;
    g.position.set(17, 0, -17);
    g.rotation.y = 0.6;
    return g;
  }
  function makeAstronaut(k, sit = false) {
    if (MB_PHONE) return new THREE.Group(); // a phone does without the astronauts: each one is about sixty parts, and the page was closed by the system
    // a suit made of rounded parts: a helmet with a gold sun visor over a clear bubble and lamps, a hard torso with a chest unit (buttons, hoses),
    // a life-support backpack with an antenna, jointed arms and legs with rings at every joint, gloves with fingers, boots with soles, a stripe for
    // the commander (even k) and a patch on the shoulder. sit: the thighs level, for the seat of a rover (then the soles are on y = 0)
    const g = new THREE.Group();
    const lift = sit ? 0.46 : 0; // the body is lower when sitting: the hips at the height of the knees
    const suit = M.white;
    const grey = suitGrey ?? (suitGrey = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, roughness: 0.85, metalness: 0.05 }));
    const ring = suitRing ?? (suitRing = new THREE.MeshStandardMaterial({ color: 0x3b4660, roughness: 0.4, metalness: 0.6 }));
    const stripeM = k % 2 === 0 ? suitRed ?? (suitRed = new THREE.MeshStandardMaterial({ color: 0xc23b2a, roughness: 0.6 })) : suitBlue ?? (suitBlue = new THREE.MeshStandardMaterial({ color: 0x2c5fb0, roughness: 0.6 }));
    const lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 4.2), toneMapped: false });
    const part = (geo, material, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0, parent = g) => {
      const m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      m.rotation.set(rx, 0, rz);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 14);
    const sph = (r) => new THREE.SphereGeometry(r, 18, 14);
    const tor = (r, t) => new THREE.TorusGeometry(r, t, 8, 20);
    const hipY = 1.06 - lift;
    // torso, a belt, the hard chest unit with its buttons and two hose sockets
    part(cap(0.33, 0.3), suit, 0, hipY + 0.45, 0, 1, 1, 0.8);
    part(new THREE.CylinderGeometry(0.35, 0.34, 0.1, 20), ring, 0, hipY + 0.06, 0, 1, 1, 0.8);
    part(new THREE.BoxGeometry(0.34, 0.24, 0.1), grey, 0, hipY + 0.58, 0.3);
    for (const [i, c] of [0xff5a3c, 0x58b4ff, 0xf2f2f2].entries()) part(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: c }), -0.09 + i * 0.09, hipY + 0.62, 0.36);
    for (const s of [-1, 1]) part(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 8), ring, s * 0.13, hipY + 0.5, 0.34, 1, 1, 1, Math.PI / 2);
    // the life-support backpack: a rounded box with a cap, a vent, an antenna and two hoses to the chest
    part(new THREE.CapsuleGeometry(0.3, 0.28, 6, 14), suit, 0, hipY + 0.58, -0.37, 1, 1, 0.72);
    part(sph(0.26), suit, 0, hipY + 1.02, -0.36, 1, 0.55, 0.85);
    part(new THREE.BoxGeometry(0.34, 0.2, 0.05), grey, 0, hipY + 0.5, -0.58);
    part(new THREE.CylinderGeometry(0.012, 0.012, 0.75, 5), ring, 0.2, hipY + 1.35, -0.36);
    part(sph(0.03), lampM, 0.2, hipY + 1.74, -0.36);
    for (const s of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.2, hipY + 0.78, -0.22), new THREE.Vector3(s * 0.34, hipY + 0.74, 0.02), new THREE.Vector3(s * 0.16, hipY + 0.52, 0.32)]), 12, 0.022, 6), ring);
      g.add(h);
    }
    // a neck ring, the helmet: a bubble, the gold sun visor on top, the visor frame, two lamps and a camera
    part(tor(0.22, 0.05), ring, 0, hipY + 0.9, 0, 1, 1, 1, Math.PI / 2);
    part(sph(0.34), suitGlass ?? (suitGlass = new THREE.MeshStandardMaterial({ color: 0xb8c4d2, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.55 })), 0, hipY + 1.17, 0.02);
    part(sph(0.3), suit, 0, hipY + 1.2, -0.06, 1, 1, 0.92);
    part(sph(0.285), M.visor, 0, hipY + 1.16, 0.1, 1.02, 0.9, 0.8);
    part(tor(0.27, 0.025), ring, 0, hipY + 1.16, 0.12, 1, 0.92, 1, 0.12);
    for (const s of [-1, 1]) part(sph(0.04), lampM, s * 0.26, hipY + 1.4, 0.14);
    part(new THREE.BoxGeometry(0.1, 0.07, 0.07), grey, 0, hipY + 1.52, 0.1);
    // the arms: a shoulder ring, the upper arm with a stripe, an elbow ring, the forearm, a wrist ring and a glove with a thumb and four fingers
    for (const s of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(s * 0.4, hipY + 0.68, 0);
      arm.rotation.set(sit ? -0.5 : 0.05, 0, s * (sit ? 0.12 : 0.28));
      g.add(arm);
      part(sph(0.16), suit, 0, 0, 0, 1, 1, 1, 0, 0, arm);
      part(tor(0.12, 0.03), ring, 0, -0.04, 0, 1, 1, 1, Math.PI / 2, 0, arm);
      part(cap(0.105, 0.26), suit, 0, -0.26, 0, 1, 1, 1, 0, 0, arm);
      part(new THREE.CylinderGeometry(0.112, 0.112, 0.04, 14), stripeM, 0, -0.2, 0, 1, 1, 1, 0, 0, arm);
      if (s > 0) part(new THREE.PlaneGeometry(0.12, 0.09), M.dark, 0.1, -0.1, 0.0, 1, 1, 1, 0, 0, arm).rotation.y = Math.PI / 2;
      const fore = new THREE.Group();
      fore.position.set(0, -0.5, 0);
      fore.rotation.x = sit ? -1.15 : -0.85;
      arm.add(fore);
      part(tor(0.1, 0.03), ring, 0, 0, 0, 1, 1, 1, Math.PI / 2, 0, fore);
      part(cap(0.095, 0.2), suit, 0, -0.2, 0, 1, 1, 1, 0, 0, fore);
      part(tor(0.09, 0.03), k % 2 ? ring : stripeM, 0, -0.38, 0, 1, 1, 1, Math.PI / 2, 0, fore);
      part(sph(0.115), M.dark, 0, -0.5, 0.0, 1, 1.1, 0.9, 0, 0, fore);
      for (let f = 0; f < 4; f++) part(cap(0.022, 0.07), M.dark, -0.06 + f * 0.04, -0.6, 0.03, 1, 1, 1, 0.2, 0, fore);
      part(cap(0.025, 0.06), M.dark, s * 0.09, -0.52, 0.05, 1, 1, 1, 0.3, -s * 0.8, fore);
    }
    // the legs: a hip ring, a thigh, a knee ring, a shin, an ankle ring and a big boot with a sole (for the seat the thigh lies level)
    for (const s of [-1, 1]) {
      const thigh = new THREE.Group();
      thigh.position.set(s * 0.17, hipY, 0);
      thigh.rotation.x = sit ? -1.5 : -0.06;
      g.add(thigh);
      part(tor(0.15, 0.035), ring, 0, 0, 0, 1, 1, 1, Math.PI / 2, 0, thigh);
      part(cap(0.155, 0.22), suit, 0, -0.27, 0, 1, 1, 1, 0, 0, thigh);
      part(new THREE.CylinderGeometry(0.16, 0.16, 0.035, 14), stripeM, 0, -0.1, 0, 1, 1, 1, 0, 0, thigh);
      const shin = new THREE.Group();
      shin.position.set(0, -0.56, 0);
      shin.rotation.x = sit ? 1.5 : 0.12;
      thigh.add(shin);
      part(sph(0.17), suit, 0, 0, 0.02, 1, 1, 1, 0, 0, shin);
      part(tor(0.15, 0.035), ring, 0, 0, 0, 1, 1, 1, Math.PI / 2, 0, shin);
      part(cap(0.135, 0.18), suit, 0, -0.26, 0, 1, 1, 1, 0, 0, shin);
      part(tor(0.13, 0.03), ring, 0, -0.44, 0, 1, 1, 1, Math.PI / 2, 0, shin);
      part(sph(0.19), M.dark, 0, -0.52, 0.06, 1, 0.62, 1.5, 0, 0, shin);
      part(new THREE.BoxGeometry(0.34, 0.05, 0.58), M.rubber, 0, -0.58, 0.07, 1, 1, 1, 0, 0, shin);
    }
    g.userData.sway = k;
    return g;
  }

  // ---- the parts as a list; each belongs to a step of the guide
  let parts = [];
  let anchors = {}; // where the incidents of the live view happen: solar, reactor, hub, mine, modules, lander
  let moundGroup = null;
  let dustOn = true;
  let rover = null; // the rover of the base, which can be driven
  let drive = null; // the drive: see startDrive
  function disposeGroup(o) {
    o.traverse((c) => {
      c.geometry?.dispose?.();
    });
    o.removeFromParent();
  }
  const hideBank = (p) => {
    const m = /^mod(\d+)$/.exec(p.id ?? "");
    const bank = m && moundGroup?.children[+m[1] + 1]; // (child 0 is the bank of the hub)
    if (bank) bank.visible = false;
  };
  // The parts are made one section after the other (a generator: buildParts below runs it at once, or one section per frame during the flight
  // down, so that the scene opens with the ground and the sky and the base grows into it; a phone, which held the rocket scene and this one
  // at the same time and built everything in one go, ran out of memory and closed the page)
  function* buildPartsGen(design) {
    stopDrive();
    for (const p of parts) disposeGroup(p.g);
    parts = [];
    anchors = {};
    moundGroup?.removeFromParent();
    const hideKeys = live?.before && !seen && JSON.stringify(live.before) !== JSON.stringify(liveHave()) ? newKeys(live.before, liveHave()) : null;
    const add = (g, step, kind, extra = {}) => {
      if (hideKeys && extra.key && hideKeys.has(extra.key)) g.visible = false; // (what this flight brings stays out of the first pictures)
      base.add(g);
      parts.push({ g, step, kind, fin: g.position.clone(), state: "hidden", ...extra });
      return g;
    };
    // 1
    const padG = makePad();
    padG.position.set(30, 0, 18);
    padG.position.y = groundY(30, 18);
    add(padG, 0, "pop");
    const lander = (live && live.makeShip?.()) || makeLander(); // from a mission start: the rocket that was just seen flying lands itself
    lander.position.set(30, groundY(30, 18), 18);
    lander.rotation.y = 0.5;
    add(lander, 0, "land", { key: "ship" }); // every delivery comes down in the lander
    anchors.lander = lander;
    // the crates of the stock next to the pad (live: only where stock has been delivered)
    if (live && liveHave().supply > 0) {
      const crates = new THREE.Group();
      const boxMat = new THREE.MeshStandardMaterial({ color: 0xc9cdd3, roughness: 0.6, metalness: 0.4 });
      const stripe = new THREE.MeshStandardMaterial({ color: 0xd2893a, roughness: 0.6 });
      for (const [bx, bz, s] of [[0, 0, 1.6], [1.8, 0.3, 1.3], [0.6, 1.8, 1.5], [0.4, -0.2, 1.1]]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), boxMat);
        b.position.set(bx, s / 2 + (bx === 0.4 ? 1.6 : 0), bz);
        const st = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * 0.18, s * 1.02), stripe);
        st.position.copy(b.position);
        crates.add(b, st);
      }
      crates.position.set(22, groundY(22, 24), 24);
      add(crates, 0, "land", { key: "supply" });
    }
    yield;
    // 2
    if (!live || design.areaM2 > 0) anchors.solar = add(makeSolarField(design.areaM2), 1, "deploy", { key: "solar" });
    if (!live || design.batteryKwh > 0) {
      const bat = makeBatteries(design.batteryKwh);
      bat.position.y = 0;
      add(bat, 1, "land", { key: "bat" });
    }
    if (design.reactor) anchors.reactor = add(makeReactor(), 1, "land", { key: "reactor" });
    yield;
    // 3
    const lived = !live || design.modules > 0; // live: nobody lives there before the first module has landed
    if (lived) anchors.hub = add(makeHub(), 2, "land", { key: "hub" });
    for (let i = 0; i < design.modules; i++) {
      const ring = Math.floor(i / 4);
      const dist = 2.4 + 1.1 + L / 2 + ring * (L + 1.0);
      const m = place(makeModule(i), dist, i);
      m.position.y = R;
      (anchors.modules ??= []).push(add(m, 2, "land", { key: `mod${i}` }));
    }
    yield;
    // 4: the dust over the hub and the modules
    if (lived && design.coverM > 0.05) {
      moundGroup = new THREE.Group();
      const hubM = makeMound("hub", design.coverM);
      moundGroup.add(hubM);
      for (let i = 0; i < design.modules; i++) {
        const ring = Math.floor(i / 4);
        const dist = 2.4 + 1.1 + L / 2 + ring * (L + 1.0);
        const m = place(makeMound("module", design.coverM), dist, i);
        m.position.y = 0;
        moundGroup.add(m);
      }
      moundGroup.visible = dustOn;
      add(moundGroup, 3, "grow", { key: "dust" }); // (a key of its own: with a new module the heap grows after the landing, not before it, alone on the ground)
    }
    yield;
    // 5
    if (lived) {
      add(makeAirlock(), 4, "land", { key: "hub" });
      add(makePlant(), 4, "land", { key: "hub" });
      if (!live || (liveHave().greenhouse ?? 0) > 0) anchors.farm = add(makeGreenhouse(), 4, "land", { key: live ? "farm" : "hub" }); // live: only when the greenhouse mission has landed
    }
    if (design.mine && SITES[design.site].ice) {
      anchors.mine = add(makeMine(), 4, "land", { key: "mine" });
      anchors.excavator = add(makeExcavator(), 4, "land", { key: "excavator" }); // (the digger is a machine of its own)
    }
    yield;
    // 6
    if (lived) add(makeDish(), 5, "land", { key: "hub" });
    rover = !live || (liveHave().rover ?? 0) > 0 ? add(makeRover(), 5, "land", { key: "rover" }) : null;
    if (live && (liveHave().ltv ?? 0) > 0) {
      const car = mars ? makePressRover() : makeLtv(); // (on Mars the crew drives in a closed cabin: the open car of the Moon is not for its cold and dust)
      car.position.set(6, groundY(6, 48), 48);
      car.rotation.y = 0.7;
      anchors.ltv = add(car, 5, "land", { key: "ltv" });
    }
    // (on the mare the telescope does not stay at the base: the rocket takes it on to the far side, see the story of mission 10)
    if (live && (liveHave().telescope ?? 0) > 0 && !onMare) {
      const scope = makeTelescope();
      // not at the base: the moon car takes it over the horizon, on the side away from the Earth, where the radio noise of the Earth does not
      // reach (before it stood beside the tanks, with the Earth in sight)
      const far = new THREE.Vector3(-earthDir.x, 0, -earthDir.z).normalize().multiplyScalar(SCOPE_FAR);
      scope.position.set(far.x, groundY(far.x, far.z), far.z);
      anchors.scope = add(scope, 5, "land", { key: "scope" });
    }
    if (live && (liveHave().oxygen ?? 0) > 0) {
      const ox = makeOxygenPlant();
      ox.position.set(44, groundY(44, -22), -22);
      ox.rotation.y = -0.5;
      anchors.oxygen = add(ox, 5, "land", { key: "oxygen" });
    }
    if (live && (liveHave().plant ?? 0) > 0) {
      const plant = makeFuelPlant();
      plant.position.set(-30, groundY(-30, -66), -66); // next to the ice mine: the water goes straight in
      plant.rotation.y = 0.4;
      anchors.plant = add(plant, 5, "land", { key: "plant" });
    }
    yield;
    const crew = new THREE.Group();
    for (let i = 0; i < Math.min(design.crew, 8); i++) {
      const a = makeAstronaut(i);
      const ang = 0.5 + i * 0.55;
      const r = 12 + (i % 2) * 2.2;
      a.position.set(Math.cos(ang) * r + 4, 0, -Math.sin(ang) * r - 2);
      a.rotation.y = ang + 1.2;
      crew.add(a);
    }
    add(crew, 5, "pop", { key: "crew" });
    if (live) {
      // the places the player chose (edit mode, see below): every part with a key can be moved; the rover drives by itself, the lander stays on its pad
      const seen = {};
      for (const p of parts) {
        if (!p.key || p.key === "ship" || p.key === "crew" || p.key === "rover" || p.key === "dust") continue;
        seen[p.key] = (seen[p.key] ?? 0) + 1;
        p.id = seen[p.key] > 1 ? `${p.key}#${seen[p.key]}` : p.key;
        p.def = { x: p.g.position.x, z: p.g.position.z, ry: p.g.rotation.y, y: p.g.position.y };
        const l = live.layout?.()[p.id];
        if (l) {
          p.g.position.set(l.x, p.def.y + groundY(l.x, l.z) - groundY(p.def.x, p.def.z), l.z);
          p.g.rotation.y = l.ry;
          p.moved = true;
          hideBank(p);
        }
      }
    }
    for (const p of parts) p.fin = p.g.position.clone();
    placeAll(live ? 99 : step);
    // a mission start: what this flight brings (and the rocket itself) is hidden from the first picture on. Before, it stood there during the
    // flight of the camera down to the base, vanished all at once and only then came down
    if (live?.before && !seen && JSON.stringify(live.before) !== JSON.stringify(liveHave())) {
      const keys = newKeys(live.before, liveHave());
      for (const p of parts) if (p.key && keys.has(p.key)) ((p.state = "hidden"), setVisible(p, false));
    }
  }

  // A phone gets the painted pictures at half the size (512 to 256): the base carried 68 pictures of 104 MB, and the page was closed by the system
  // while the graphics card and the canvases together held too much. The old canvas is set to size 0 at once (Safari frees it only then).
  const leaned = new WeakSet();
  function leanTextures() {
    if (!phone) return;
    const swap = new Map(); // (one canvas can serve two pictures, a colour and a relief)
    scene.traverse((o) => {
      for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
        for (const k in m) {
          const t = m[k];
          if (!t?.isTexture || leaned.has(t)) continue;
          leaned.add(t);
          const im = t.image;
          if (!(im instanceof HTMLCanvasElement) || im.width <= 256) continue;
          let c = swap.get(im);
          if (!c) {
            c = document.createElement("canvas");
            c.width = im.width >> 1;
            c.height = im.height >> 1;
            c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
            swap.set(im, c);
          }
          t.dispose();
          t.image = c;
          t.needsUpdate = true;
        }
      }
    });
    for (const old of swap.keys()) old.width = old.height = 0;
  }
  let building = null; // the sections of a base that is still being made (see buildPartsGen)
  function buildParts(design, staged = false) {
    building = null;
    const it = buildPartsGen(design);
    if (staged) {
      building = it;
      stepBuild();
    } else {
      for (const _ of it);
      leanTextures();
    }
  }
  function stepBuild() {
    if (!building) return;
    const fin = building.next().done;
    leanTextures();
    if (fin) building = null;
    else if (!phone) renderer.compileAsync?.(scene, camera)?.catch?.(() => {}); // (the new shaders are made ready without a stop in the flight; a phone does not: it compiles all at once and ran out of room)
  }
  const flushBuild = () => {
    while (building) stepBuild();
  };
  // ---- state of the guide and the animation of the parts
  let step = 0;
  let queue = [];
  let current = null;
  // the flame of a landing or a lift-off: the flickering flame of the rocket workshop (fading along its length, whiter inside), a wide outer
  // part and a bright core, wide at the engines (top) and narrow at the tip (bottom)
  const flameMat = flameMaterial(0xff9a3c);
  const flame = new THREE.Group();
  const flameOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.06, 3.4, 28, 10, true), flameMat);
  const flameCore = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.03, 2.2, 22, 8, true), flameMat);
  flameCore.position.y = 0.6;
  flame.add(flameOuter, flameCore);
  flame.visible = false;
  // the flame never reaches into the ground: it gets shorter the nearer the engines come to it (room = the height of the engines over the ground)
  const putFlame = (x, nozzleY, z, room, width, length, t) => {
    const len = Math.max(0.02, Math.min(length, (room * 0.9) / 3.4)); // (the flame is 3.4 m long at scale 1)
    flame.position.set(x, nozzleY - 1.7 * len, z);
    flame.scale.set(width * (1 + Math.sin(t * 60) * 0.06) * (0.7 + 0.3 * Math.min(1, room / 3)), len + Math.sin(t * 47) * 0.12 * len, width * (1 + Math.sin(t * 53) * 0.06) * (0.7 + 0.3 * Math.min(1, room / 3)));
    flame.rotation.x = 0;
    flameMat.uniforms.uTime.value = performance.now() / 1000;
  };
  scene.add(flame);
  const setVisible = (p, on) => {
    p.g.visible = on;
    if (p.g === moundGroup) p.g.visible = on && dustOn;
  };
  function placeAll(upTo) {
    queue = [];
    current = null;
    flame.visible = false;
    for (const p of parts) {
      p.state = p.step <= upTo ? "placed" : "hidden";
      p.g.position.copy(p.fin);
      p.g.scale.set(1, 1, 1);
      p.g.userData.deploy?.(1);
      setVisible(p, p.state === "placed");
    }
  }
  function goStep(n) {
    n = Math.max(0, Math.min(steps.length - 1, n));
    if (n === step) return false;
    const forward = n > step;
    step = n;
    if (step === steps.length - 1) book?.unlock(1); // the tour is through: the missions open up
    lookAtStep(n);
    if (forward && !reducedMotion) {
      for (const p of parts) if (p.step <= step && p.state === "hidden") queue.push(p);
      queue.sort((a, b) => a.step - b.step);
    } else {
      placeAll(step);
    }
    drawGuide();
    return true;
  }
  // While the guide speaks of the living modules (step 2) the camera flies close to them; leaving that step it goes back.
  let closeUp = false;
  function lookAtStep(n) {
    if (!intro.done) return;
    const box = new THREE.Box3();
    if (n === 2) for (const p of parts) if (p.step === 2) box.expandByObject(p.g);
    if (box.isEmpty()) {
      if (closeUp) fly = { t: reducedMotion ? 1 : 0, from: camera.position.clone(), fromLook: controls.target.clone(), to: HOME.clone(), look: AIM.clone() };
      closeUp = false;
      return;
    }
    const look = box.getCenter(new THREE.Vector3());
    const ball = box.getSize(new THREE.Vector3()).length() / 2;
    const half = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect));
    const dist = Math.max(controls.minDistance, (ball / Math.sin(half)) * 0.85);
    const to = look.clone().addScaledVector(new THREE.Vector3(0.5, 0.55, 0.67).normalize(), dist);
    closeUp = true;
    fly = { t: reducedMotion ? 1 : 0, from: camera.position.clone(), fromLook: controls.target.clone(), to, look };
  }
  const bbox = new THREE.Box3();
  function startPart(p) {
    current = { p, t: 0 };
    p.state = "anim";
    setVisible(p, true);
    p.g.position.copy(p.fin);
    bbox.setFromObject(p.g);
    current.bottom = p.fin.y - bbox.min.y;
    current.mid = new THREE.Vector3().copy(p.fin);
    // the rocket comes down from high up, braking all the way (a constant thrust: the height falls as (1 - t)², the speed to zero at the
    // touch-down). The cargo does not land by itself: it is unloaded from the rocket and brought to its place (before, every module and panel
    // fell from the sky with a flame of its own, as if it were a rocket)
    const ship = parts.find((q) => q.key === "ship");
    current.ship = p.key === "ship" && !!live;
    current.unload = p.kind === "land" && p.key !== "ship" && p.key !== "scope" && ship && ship.state === "placed" && ship.g.visible;
    if (p.key === "scope" && live) current.dur = 0.01; // (far out: the moon car brings it there in the film of the mission)
    if (current.ship) ((current.dur = DEV ? 2 : 7.5), (current.H = 230), (current.puff = 0));
    else if (current.unload) {
      current.dur = DEV ? 0.5 : 1.15;
      current.from = ship.fin.clone().add(new THREE.Vector3(0, Math.min(8, Math.max(2.5, (ship.g.userData.nozzleY ?? 1) * 1.6)), 0)); // (the hatch of the ship)
      current.hop = Math.min(9, 2 + current.from.distanceTo(p.fin) * 0.12);
      // the moon car with its film: only down to the foot of the ship, it drives the rest itself (see startStory)
      current.to = p.key === "ltv" && live?.stories?.ltv ? ship.fin.clone().add(p.fin.clone().sub(ship.fin).setY(0).setLength(12)).setY(p.fin.y) : p.fin;
      p.g.position.copy(current.from);
      p.g.scale.setScalar(0.3);
    } else if (p.kind === "land") current.dur = DEV ? 1 : 2.6;
    else if (p.kind === "grow") current.dur = 2.2;
    else if (p.kind === "deploy") current.dur = 3;
    else current.dur = 0.8;
    if (p.kind === "grow") p.g.scale.set(1, 0.02, 1);
    if (p.kind === "pop") p.g.scale.set(0.01, 0.01, 0.01);
    if (p.kind === "deploy") p.g.userData.deploy?.(0);
  }
  // ---- the story of a mission: when its cargo has landed, a short film with captions (live.stories: the texts, in the language of the page).
  // The camera circles the new part, a light pulses over it, and the part itself acts (the moon car drives in, the reactor and the mine power up).
  let pendingStory = [];
  const storyRay = new THREE.Raycaster();
  let story = null;
  const storyUi = document.createElement("div");
  storyUi.className = "mb-story";
  storyUi.hidden = true;
  storyUi.innerHTML = '<div class="mb-story-bar top"></div><div class="mb-story-bar bottom"></div><div class="mb-story-text"><small></small><b></b><p></p></div><button type="button" class="mb-story-skip">»</button>';
  view.append(storyUi);
  const STORY_COLOR = { relay: 0x9fd0ff, rover: 0xffe0a0, base: 0xffd27d, power: 0xff9a3c, ice: 0x7fd4ff, ltv: 0xffffff, farm: 0x7dff9a, scope: 0x9fb4ff, fuel: 0x9fe8ff, oxygen: 0xbfe8ff };
  const storiesFor = (a, b) => {
    const out = [];
    if ((a.relay ?? 0) <= 0 && (b.relay ?? 0) > 0) out.push("relay");
    if ((a.rover ?? 0) <= 0 && (b.rover ?? 0) > 0) out.push("rover");
    if (((a.crew ?? 0) <= 0 || (a.modules ?? 0) <= 0) && (b.crew ?? 0) > 0 && (b.modules ?? 0) > 0) out.push("base");
    if ((a.reactor ?? 0) <= 0 && (b.reactor ?? 0) > 0) out.push("power");
    if ((a.mine ?? 0) <= 0 && (b.mine ?? 0) > 0) out.push("ice");
    if ((a.ltv ?? 0) <= 0 && (b.ltv ?? 0) > 0) out.push("ltv");
    if ((a.greenhouse ?? 0) <= 0 && (b.greenhouse ?? 0) > 0) out.push("farm");
    if ((a.telescope ?? 0) <= 0 && (b.telescope ?? 0) > 0) out.push("scope");
    if ((a.oxygen ?? 0) <= 0 && (b.oxygen ?? 0) > 0) out.push("oxygen");
    if ((a.plant ?? 0) <= 0 && (b.plant ?? 0) > 0) out.push("fuel");
    return out.filter((id) => live?.stories?.[id]);
  };
  const endStory = () => {
    if (!story) return;
    scene.remove(story.light);
    story.light.dispose?.();
    if (story.car) (story.car.position.copy(story.carFin), (story.car.rotation.y = story.carRot));
    if (story.drive) endDrive(story);
    if (story.id === "scope" && story.node === anchors.scope) story.node.scale.set(1, 1, 1);
    storyUi.hidden = true;
    controls.enabled = true;
    story = null;
    // back up to the view over the whole base: the film ended close to the new part and low, and the base stood out of the picture (the next
    // film, if one waits, takes the camera over at once)
    if (!drive) fly = { t: reducedMotion ? 1 : 0, dur: 2.4, from: camera.position.clone(), fromLook: controls.target.clone(), to: HOME.clone(), look: AIM.clone() };
  };
  function startStory(id) {
    const data = live.stories[id];
    const node = { relay: anchors.lander, base: anchors.hub, power: anchors.reactor, ice: anchors.excavator ?? anchors.mine, rover, ltv: anchors.ltv, farm: anchors.farm, scope: anchors.scope, fuel: anchors.plant, oxygen: anchors.oxygen }[id] ?? anchors.lander;
    if (!data || !node) return false;
    // the middle and the size of the part (a greenhouse reaches far from the point where it stands): the camera keeps its distance by that
    const box = new THREE.Box3().setFromObject(node);
    const target = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();
    const light = new THREE.PointLight(STORY_COLOR[id] ?? 0xffffff, 0, 70, 1.4);
    light.position.copy(target).add(new THREE.Vector3(0, 5, 0));
    scene.add(light);
    const dx = camera.position.x - target.x;
    const dz = camera.position.z - target.z;
    // the moon car drives off the rocket to its place (it was unloaded at the foot of the ship; before, it jumped 55 m away and came from there)
    const carPart = id === "ltv" ? parts.find((q) => q.g === node) : null;
    const carFin = carPart ? carPart.fin.clone() : node.position.clone();
    const carFrom = node.position.distanceTo(carFin) > 1 ? node.position.clone() : carFin.clone().add(new THREE.Vector3(-46, 0, -30));
    story = { id, data, node, t: 0, target, size, dist: 0, light, ang0: Math.atan2(dz, dx), beat: -1, car: id === "ltv" ? node : null, carFin, carFrom, carRot: node.rotation.y };
    // the radio telescope: first the moon car drives off with it, rolled up on its back, towards the horizon away from the Earth (the first
    // line), then the picture is at the far site, where the foil unrolls
    if (id === "scope" && anchors.ltv && node === anchors.scope) {
      const truck = anchors.ltv;
      const pack = new THREE.Group();
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.8, 16), new THREE.MeshStandardMaterial({ color: 0xd9a640, metalness: 0.7, roughness: 0.35, emissive: 0x5a3c10 }));
      roll.rotation.z = Math.PI / 2;
      roll.position.y = 2.4;
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.8, 1.6), M.white);
      box.position.set(0, 2.1, -1.6);
      pack.add(roll, box);
      truck.add(pack);
      const dir = new THREE.Vector3(-earthDir.x, 0, -earthDir.z).normalize();
      story.drive = { truck, pack, from: truck.position.clone(), rot: truck.rotation.y, dir, until: 1.2 + 3.4 };
      node.scale.set(0.12, 1, 0.12); // (rolled up until the car is there)
    }
    const [kick, title] = storyUi.querySelectorAll("small, b");
    kick.textContent = data.k;
    title.textContent = data.t;
    storyUi.querySelector("p").textContent = "";
    storyUi.hidden = false;
    storyUi.querySelector(".mb-story-skip").onclick = endStory;
    controls.enabled = false;
    fly = null; // (the way back to the overview of a film before)
    return true;
  }
  // the end of the drive of the telescope: the car is back at its place (it comes home later, off the picture), the package is gone
  function endDrive(S) {
    const D = S.drive;
    D.trail?.dispose();
    D.truck.remove(D.pack);
    D.pack.traverse((o) => o.geometry?.dispose());
    D.truck.position.copy(D.from);
    D.truck.rotation.y = D.rot;
    S.drive = null;
  }
  function stepStory(dt) {
    const S = story;
    S.t += dt;
    if (S.drive && S.t < S.drive.until) {
      // the car drives off towards the horizon, the camera behind it
      const D = S.drive;
      const p = D.from.clone().addScaledVector(D.dir, S.t * 7);
      p.y = groundY(p.x, p.z) + (D.from.y - groundY(D.from.x, D.from.z));
      D.truck.position.copy(p);
      D.truck.rotation.y = Math.atan2(D.dir.x, D.dir.z);
      (D.trail ??= fx.trail(2.4, 1.8)).update(dt, p.x, p.z, D.dir.x, D.dir.z, S.t > 1.2 ? 7 : 0);
      const cam = p.clone().addScaledVector(D.dir, -13);
      cam.y = Math.max(groundY(cam.x, cam.z) + 2.2, p.y + 9); // (high enough to see the package on the back of the car, over its dish)
      camera.position.copy(cam);
      controls.target.copy(p).addScaledVector(D.dir, 12).add(new THREE.Vector3(0, 2, 0));
      camera.lookAt(controls.target);
      const into = (S.t - 1.2) * 28;
      if (S.t > 1.2) storyUi.querySelector("p").textContent = S.data.l[0].slice(0, Math.max(0, Math.floor(into)));
      S.beat = 0;
      return;
    }
    if (S.drive) ((S.ang0 = Math.atan2(camera.position.z - S.target.z, camera.position.x - S.target.x)), endDrive(S));
    // the foil of the telescope unrolls at the far site
    if (S.id === "scope" && S.node === anchors.scope) {
      const u = Math.min(1, Math.max(0, (S.t - 4.6) / 3.4));
      const s = 0.12 + 0.88 * u * u * (3 - 2 * u);
      S.node.scale.set(s, 1, s);
    }
    const lines = S.data.l;
    const total = 1.2 + lines.length * 3.4 + 1.6;
    const ang = S.ang0 + S.t * 0.14;
    const r0 = Math.min(80, Math.max(24, S.size * 1.2 + 12)); // (a big part, the greenhouse: the camera stays far enough to see it whole)
    const r = Math.max(r0 * 0.6, r0 - S.t * 1.1);
    const want = new THREE.Vector3(S.target.x + Math.cos(ang) * r, S.target.y + 6 + 2.5 * Math.sin(S.t * 0.6), S.target.z + Math.sin(ang) * r);
    // the camera never goes through the buildings: a ray from the part to the wanted place; where something else stands in the way, the camera
    // stays in front of it (and a little higher), and it never goes below the ground
    const dir = want.clone().sub(S.target);
    const full = dir.length();
    dir.normalize();
    storyRay.set(S.target, dir);
    storyRay.far = full;
    let free = full;
    for (const h of storyRay.intersectObjects(parts.map((q) => q.g).filter((g) => g.visible && g !== S.node), true)) {
      let o = h.object;
      let own = false;
      while (o) (own ||= o === S.node), (o = o.parent);
      if (own || h.object.material?.transparent) continue; // (the part itself and glass do not count)
      free = Math.max(5, h.distance - 2.2);
      break;
    }
    S.dist = S.dist ? S.dist + (free - S.dist) * Math.min(1, dt * (free < S.dist ? 6 : 1.5)) : free;
    camera.position.copy(S.target).addScaledVector(dir, S.dist);
    camera.position.y += (full - S.dist) * 0.35; // closer in front of an obstacle: higher up
    camera.position.y = Math.max(camera.position.y, groundY(camera.position.x, camera.position.z) + 2.2);
    controls.target.set(S.target.x, S.target.y + 2.5, S.target.z);
    camera.lookAt(controls.target);
    S.light.intensity = 220 * Math.min(1, S.t) * (0.55 + 0.45 * Math.sin(S.t * 3.2));
    // the captions, one after the other, typed
    const idx = Math.floor((S.t - 1.2) / 3.4);
    if (idx >= 0 && idx < lines.length) {
      const into = (S.t - 1.2 - idx * 3.4) * 28;
      storyUi.querySelector("p").textContent = lines[idx].slice(0, Math.max(0, Math.floor(into)));
      if (idx !== S.beat) {
        S.beat = idx;
        // what happens on the picture with every line
        const key = { power: "reactor", ice: "mine", base: "hub" }[S.id];
        if (key) fx.repair(key);
        else fx.touch(S.target.clone());
      }
    }
    // the moon car drives in from far away during the first seconds
    if (S.car) {
      const u = Math.min(1, S.t / 6);
      S.car.position.lerpVectors(S.carFrom, S.carFin, u * u * (3 - 2 * u));
      S.car.position.y = groundY(S.car.position.x, S.car.position.z) + (S.carFin.y - groundY(S.carFin.x, S.carFin.z));
      S.car.rotation.y = u < 1 ? Math.atan2(S.carFin.x - S.carFrom.x, S.carFin.z - S.carFrom.z) : S.carRot;
    }
    if (S.t > total) endStory();
  }
  // after the delivery the rocket of a mission start lifts off again (it is on its way back and cannot be used for a few minutes)
  let liftWait = null; // { p, t }
  let lift = null; // { p, t }
  function stepLift(dt) {
    if (liftWait && !current && !queue.length && !story && !pendingStory.length) {
      liftWait.t += dt;
      if (liftWait.t >= (DEV ? 2 : 5)) {
        lift = { p: liftWait.p, t: 0 };
        liftWait = null;
        live.makeShip = null;
        endFilm();
        fx.touch(lift.p.fin);
      }
    }
    if (!lift) return;
    lift.t += dt;
    const q = lift.p;
    const y = 0.5 * 5 * lift.t * lift.t; // a gentle start, then faster
    q.g.position.y = q.fin.y + y;
    q.g.position.x = q.fin.x + y * 0.04; // a slight lean on the way up
    const bbox2 = new THREE.Box3().setFromObject(q.g);
    flame.visible = true;
    const ny = q.g.userData.nozzleY;
    const fw = Math.max(1.1, (q.g.userData.radius ?? 0) * 0.55);
    const ys = (q.g.userData.radius ?? 0) > 3 ? 3 : 1.5; // (the flame of the big ship is longer)
    putFlame(q.g.position.x, ny !== undefined ? q.g.position.y + ny : bbox2.min.y, q.fin.z, (ny !== undefined ? y + ny : y) + 0.2, fw, ys, lift.t);
    if (lift.t < 3) controls.target.lerp(new THREE.Vector3(q.fin.x, q.fin.y + 12 + y * 0.5, q.fin.z), 0.04);
    if (y > 420) {
      flame.visible = false;
      setVisible(q, false);
      q.state = "gone";
      lift = null;
      window.dispatchEvent(new CustomEvent("moonbase-liftoff"));
    }
  }
  // the landing of the rocket: a camera at the side of the pad that looks up at it and follows it down, with the base behind, and a read-out
  // of the height and the speed of the descent (the scene is in metres). The dust is blown away by the engine in the last metres.
  const landUi = document.createElement("div");
  landUi.className = "mb-landcap";
  landUi.hidden = true;
  view.append(landUi);
  const LAND_TX = {
    en: { h: "Height", v: "Descent", down: "Touchdown", many: (n) => `${n} flights bring this cargo: shown here as one landing.` },
    de: { h: "Höhe", v: "Sinkrate", down: "Aufgesetzt", many: (n) => `${n} Flüge bringen diese Fracht: hier als eine Landung gezeigt.` },
    ja: { h: "高度", v: "降下速度", down: "着陸", many: (n) => `この貨物は${n}回の飛行で運ばれます。ここでは1回の着陸として表示。` },
    bg: { h: "Височина", v: "Спускане", down: "Кацане", many: (n) => `${n} полета носят този товар: тук показани като едно кацане.` },
  };
  const LT = LAND_TX[lang] ?? LAND_TX.en;
  function landCam(c, p, h, t) {
    if (!c.cam) {
      // beside the pad, a quarter turn away from the middle of the base: the base stands in the picture behind the rocket
      const out = new THREE.Vector3(p.fin.x - AIM.x, 0, p.fin.z - AIM.z).normalize();
      const side = out.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 1.0);
      const big = (p.g.userData.radius ?? 1) > 3; // the big ship of a mission start: the camera stands further away
      c.cam = p.fin.clone().addScaledVector(side, big ? 78 : 36);
      c.look = big ? 13 : 4;
      c.cam.y = groundY(c.cam.x, c.cam.z) + 5;
      fly = null;
      controls.enabled = false;
    }
    camera.position.set(c.cam.x, c.cam.y + h * 0.3, c.cam.z);
    controls.target.set(p.fin.x, p.fin.y + c.look + h * 0.92, p.fin.z);
    camera.lookAt(controls.target);
    const v = (2 * (c.H ?? 42) * (1 - t)) / c.dur;
    const n = live?.launches ?? 1;
    landUi.hidden = false;
    landUi.innerHTML = "";
    const row = document.createElement("b");
    row.textContent = t < 0.995 ? `${LT.h} ${Math.round(h)} m · ${LT.v} ${v.toFixed(1)} m/s` : LT.down;
    landUi.append(row);
    if (n > 1) landUi.append(Object.assign(document.createElement("small"), { textContent: LT.many(n) }));
    // the engine blows the dust away in the last metres
    if (h < 28 && (c.puff -= 1) <= 0) ((c.puff = 18), fx.touch(p.fin));
  }
  function landDone() {
    landUi.firstChild && (landUi.firstChild.textContent = LT.down);
    setTimeout(() => (landUi.hidden = true), 1800);
    // up to the view over the whole base: the cargo is unloaded from there
    controls.enabled = true;
    fly = { t: reducedMotion ? 1 : 0, dur: 2.4, from: camera.position.clone(), fromLook: controls.target.clone(), to: HOME.clone(), look: AIM.clone() };
  }
  function stepAnim(dt) {
    if (pendingStory.length && !story && !current && !queue.length) startStory(pendingStory.shift());
    if (story) stepStory(dt);
    stepLift(dt);
    if (!current) {
      if (!queue.length) return;
      startPart(queue.shift());
    }
    const c = current;
    c.t += dt / c.dur;
    const t = Math.min(1, c.t);
    const p = c.p;
    if (c.unload) {
      const e = ease(t);
      p.g.position.lerpVectors(c.from, c.to, e);
      p.g.position.y += Math.sin(t * Math.PI) * c.hop;
      p.g.scale.setScalar(0.3 + 0.7 * Math.min(1, t * 1.6));
    } else if (p.kind === "land") {
      const h = (c.H ?? 42) * (1 - t) * (1 - t);
      if (c.ship) landCam(c, p, h, t);
      p.g.position.y = p.fin.y + h;
      flame.visible = t < 0.97;
      // the flame starts at the engines of the rocket of the film (userData.nozzleY), not at the feet of its legs
      const ny = p.g.userData.nozzleY;
      const fw = Math.max(1, (p.g.userData.radius ?? 0) * 0.55); // as wide as the engines
      const ys = c.ship ? ((p.g.userData.radius ?? 0) > 3 ? 3.2 : 1.5) : 0.8;
      putFlame(p.fin.x, ny !== undefined ? p.fin.y + h + ny : p.fin.y + h - c.bottom, p.fin.z, ny !== undefined ? h + ny : h, fw, ys * 1.3, c.t * 2.2);
    } else if (p.kind === "grow") p.g.scale.y = 0.02 + ease(t) * 0.98;
    else if (p.kind === "deploy") p.g.userData.deploy?.(t);
    else {
      const s = ease(t) * (1 + Math.sin(t * Math.PI) * 0.08);
      p.g.scale.setScalar(Math.max(0.01, s));
    }
    if (t >= 1) {
      if (p.kind === "land" && live) fx.touch(p.fin);
      if (c.ship) landDone();
      if (p.key === "ship" && live?.makeShip) liftWait = { p, t: 0 }; // the rocket of the film: the cargo is unloaded, then it flies home
      p.state = "placed";
      p.g.position.copy(c.unload ? c.to : p.fin);
      p.g.scale.set(1, 1, 1);
      p.g.userData.deploy?.(1);
      flame.visible = false;
      current = null;
    }
  }

  // ---- a delivery arrives while the base is open: what is new lands one part after the other (the lander's flame, a puff of dust at the touch-down)
  let drawLive = () => {};
  let seen = null; // what the base had when it was drawn last
  let seenAt = 0;
  const snap = () => ({ ...liveHave() });
  function newKeys(a, b) {
    const k = new Set(["ship"]); // a delivery always comes in the lander
    if ((b.supply ?? 0) > (a.supply ?? 0)) k.add("supply");
    const n0 = Math.round(a.modules ?? 0);
    const n1 = Math.round(b.modules ?? 0);
    for (let i = n0; i < n1; i++) k.add(`mod${i}`);
    if (n0 === 0 && n1 > 0) k.add("hub");
    if (n1 > n0) k.add("dust"); // the heap of moon dust over the new module comes after it
    if ((b.solar ?? 0) > (a.solar ?? 0)) k.add("solar");
    if ((b.battery ?? 0) > (a.battery ?? 0)) k.add("bat");
    if ((a.reactor ?? 0) <= 0 && (b.reactor ?? 0) > 0) k.add("reactor");
    if ((a.mine ?? 0) <= 0 && (b.mine ?? 0) > 0) (k.add("mine"), k.add("excavator"));
    if ((a.rover ?? 0) <= 0 && (b.rover ?? 0) > 0) k.add("rover");
    if ((b.crew ?? 0) > (a.crew ?? 0)) k.add("crew");
    if ((a.ltv ?? 0) <= 0 && (b.ltv ?? 0) > 0) k.add("ltv");
    if ((a.greenhouse ?? 0) <= 0 && (b.greenhouse ?? 0) > 0) k.add("farm");
    if ((a.telescope ?? 0) <= 0 && (b.telescope ?? 0) > 0) k.add("scope");
    if ((a.plant ?? 0) <= 0 && (b.plant ?? 0) > 0) k.add("plant");
    if ((a.oxygen ?? 0) <= 0 && (b.oxygen ?? 0) > 0) k.add("oxygen");
    return k;
  }
  function pollDelivery(dt) {
    if (!live || !intro.done) return;
    seenAt += dt;
    if (seenAt < 1) return;
    seenAt = 0;
    const now = snap();
    // (a mission start books its cargo before this scene is built, and says what was there before: the cargo lands as a delivery all the same)
    if (!seen) {
      seen = live.before ? { ...live.before } : now;
      const same = JSON.stringify(seen) === JSON.stringify(now);
      // nothing new to land (the booking did not happen): the film would wait two minutes for a lander that never comes, without the panel
      if (same) endFilm();
      window.dispatchEvent(new CustomEvent("moonbase-ready")); // (the film of a mission start waits for this)
      if (same) return;
    } else if (JSON.stringify(now) === JSON.stringify(seen)) return;
    const keys = newKeys(seen, now);
    for (const id of storiesFor(seen, now)) pendingStory.push(id);
    seen = now;
    drawLive();
    if (!design) return;
    buildParts(liveDesign(design));
    if (reducedMotion || !keys.size) return;
    const fresh = parts.filter((q) => q.key && keys.has(q.key));
    for (const q of fresh) {
      q.state = "hidden";
      setVisible(q, false);
    }
    queue = fresh.sort((a, b) => a.step - b.step);
    if (fresh[0] && fresh[0].key !== "ship") focusOn(fresh[0].g); // (the landing of the rocket has its own camera, see stepAnim)
  }

  // ---- the camera: a flight from far above down to the base
  // Malapert: from the crater side, so that the first picture shows the edge of the summit and the valley behind it
  const HOME = siteId === "malapert" ? new THREE.Vector3(-52, 20, -70) : new THREE.Vector3(46, 22, 62);
  const AIM = new THREE.Vector3(0, 3, 0);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 8;
  controls.maxDistance = 6500;
  controls.maxPolarAngle = 1.5;
  controls.target.copy(AIM);
  controls.enabled = false;
  const START = new THREE.Vector3(160, 900, 1200);
  camera.position.copy(START);
  const introFov = camera.fov;
  let earthLook = onMare; // (from the map the flight comes down from above and goes straight to the base: no look at the Earth first)
  let introLook = null; // the mare: where the camera looks during the flight down (first the Earth high in the sky)
  const intro = { t: reducedMotion ? 99 : 0, dur: onMare ? 7 : 5, began: !opts.go, done: false }; // (the mare: two seconds more for the look at the Earth)
  const introStart = START.clone();
  let introAt = (u) => camera.position.lerpVectors(START, HOME, ease(u));
  const finishIntro = () => {
    flushBuild(); // (the base is complete when the flight ends or is skipped)
    intro.done = true;
    if (onMare) ((camera.fov = introFov), camera.updateProjectionMatrix());
    speakStep(); // the guide reads by itself on arrival (only while the voice switch of the page is on)
    camera.position.copy(HOME);
    controls.target.copy(AIM);
    controls.enabled = true;
    fade.style.opacity = "0";
    skip.hidden = true;
  };
  skip.addEventListener("click", finishIntro);

  // ---- the panel: guide, dust switch, test, simulation
  const guide = document.createElement("div");
  guide.className = "island-guide area-guide";
  const gHead = document.createElement("div");
  gHead.className = "island-guide-head";
  const gTitle = document.createElement("h3");
  const gText = document.createElement("p");
  const gRow = document.createElement("div");
  gRow.className = "island-guide-row";
  const prev = document.createElement("button");
  prev.type = "button";
  prev.className = "uni-link";
  prev.textContent = tx.prev;
  const next = document.createElement("button");
  next.type = "button";
  next.className = "uni-primary";
  const dots = document.createElement("span");
  dots.className = "island-guide-dots";
  const speakStep = () => readAloud(lang, [steps[step].join(". ").replace(/([?!.])\. /g, "$1 ")], null);
  const stepBy = (n) => {
    if (goStep(n)) speakStep();
  };
  prev.addEventListener("click", () => stepBy(step - 1));
  next.addEventListener("click", () => stepBy(step + 1));
  gRow.append(prev, dots, next);
  gHead.append(gTitle, readToggle(lang, () => [steps[step].join(". ").replace(/([?!.])\. /g, "$1 ")])); // start and stop the reading
  guide.append(gHead, gText, gRow);
  function drawGuide() {
    const [name, text] = steps[step];
    gTitle.textContent = `${tx.step} ${step + 1}/${steps.length}: ${name}`;
    gText.textContent = text;
    prev.disabled = step === 0;
    next.disabled = step === steps.length - 1;
    next.textContent = step === steps.length - 1 ? tx.last : tx.next;
    dots.replaceChildren(
      ...steps.map((_, i) => {
        const d = document.createElement("button");
        d.type = "button";
        d.className = `island-guide-dot${i === step ? " on" : i < step ? " done" : ""}`;
        d.setAttribute("aria-label", `${tx.step} ${i + 1}`);
        d.addEventListener("click", () => stepBy(i));
        return d;
      })
    );
  }
  const dustBtn = document.createElement("button");
  dustBtn.type = "button";
  dustBtn.className = "mb-tool mb-dust";
  dustBtn.textContent = tx.hideDust;
  dustBtn.addEventListener("click", () => {
    dustOn = !dustOn;
    dustBtn.textContent = dustOn ? tx.hideDust : tx.showDust;
    for (const p of parts) if (p.g === moundGroup) setVisible(p, p.state !== "hidden");
  });
  const iceBtn = document.createElement("button");
  iceBtn.type = "button";
  iceBtn.className = "mb-tool mb-ice";
  iceBtn.textContent = tx.iceBtn;
  const iceNote = document.createElement("p");
  iceNote.className = "hint";
  iceNote.textContent = tx.iceNote;
  iceNote.hidden = true;
  let fly = null; // the camera flying to the crater
  let atIce = false;
  iceBtn.addEventListener("click", () => {
    iceNote.hidden = false;
    atIce = !atIce; // a second click flies back to the base
    const look = atIce ? new THREE.Vector3(ICE.x, groundY(ICE.x, ICE.z) - 10, ICE.z) : AIM.clone();
    const to = atIce ? new THREE.Vector3(ICE.x + 2500, 2100, ICE.z + 2500) : HOME.clone();
    fly = { t: 0, from: camera.position.clone(), fromLook: controls.target.clone(), to, look };
  });
  let test = null; // the stay that is running as a film
  let sunRun = null; // seconds since the Sun was set going round
  let design = null;
  let analysis = null;
  let book = null; // the chapters of the panel
  const hooks = {
    world: mars ? "mars" : "moon",
    change(d, r) {
      design = d;
      analysis = r;
      if (test) endTest(true);
      buildParts(live ? liveDesign(d) : d, !!live && !intro.done && !reducedMotion);
    },
    check(ok, text) {
      // the film is over and the mission is judged: a miss is told on red, as the blackout is
      if (ok) return;
      message.classList.add("bad");
      if (!message.classList.contains("bad-told")) message.textContent = `${message.textContent} ${text}`.trim();
    },
    showBuild() {
      book?.show(2);
    },
    showTest() {
      book?.show(3);
    },
    run(done) {
      startTest(done);
    },
    skip() {
      endTest(true, true);
    },
  };
  const widget = moonbaseWidget(lang, store, hooks);
  const tile = (cls, text) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `mb-tool ${cls}`;
    b.textContent = text;
    return b;
  };
  // the Sun going once round, low over the horizon, as it does at the south pole
  const sunBtn = tile("mb-sun", tx.sunBtn);
  const sunNote = document.createElement("p");
  sunNote.className = "hint";
  sunNote.textContent = tx.sunNote;
  sunNote.hidden = true;
  const stopSun = () => {
    if (sunRun === null) return;
    sunRun = null;
    sunBtn.textContent = tx.sunBtn;
    Object.assign(want, DAY_LIGHT);
  };
  sunBtn.addEventListener("click", () => {
    if (test) return;
    if (sunRun !== null) return stopSun();
    sunRun = 0;
    sunNote.hidden = false;
    sunBtn.textContent = tx.sunStop;
  });
  // a look straight down on the base
  const topBtn = tile("mb-top", tx.topBtn);
  let above = false;
  topBtn.addEventListener("click", () => {
    above = !above;
    topBtn.textContent = above ? tx.topBack : tx.topBtn;
    const look = above ? new THREE.Vector3(0, 0, 0) : AIM.clone();
    const to = above ? new THREE.Vector3(6, 90, 44) : HOME.clone();
    fly = { t: 0, from: camera.position.clone(), fromLook: controls.target.clone(), to, look };
  });
  // A press on a building: the camera goes to it, and from then on a drag turns round that building. A press on the open ground
  // goes back to the view of the whole base.
  let round = null; // the building the view turns round
  const flyTo = (to, look) => {
    fly = { t: 0, dur: 1.4, from: camera.position.clone(), fromLook: controls.target.clone(), to, look };
    above = atIce = false;
    topBtn.textContent = tx.topBtn;
  };
  onPress({
    dom: renderer.domElement,
    camera,
    controls,
    objects: () => parts.map((p) => p.g),
    whole: (o) => o.parent === base || o.parent === moundGroup, // a part of the base, or one heap of dust
    picked(o) {
      if (!o) {
        if (round) flyTo(HOME.clone(), AIM.clone());
        round = null;
        return;
      }
      round = o;
      const bounds = new THREE.Box3().setFromObject(o);
      const look = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3()).length();
      const away = camera.position.clone().sub(look).setY(0).normalize(); // from the same side as now, a little from above
      const dist = Math.min(90, Math.max(12, size * 1.4));
      flyTo(look.clone().addScaledVector(away, dist * 0.9).setY(look.y + dist * 0.45), look);
    },
  });
  const lookRow = document.createElement("div");
  lookRow.className = "mb-tools"; // the two ways to look closer, side by side
  const driveBtn = tile("mb-drive", DRIVE_TEXT[lang]?.btn ?? DRIVE_TEXT.en.btn);
  driveBtn.addEventListener("click", () => (drive ? stopDrive() : startDrive()));
  lookRow.append(iceBtn, sunBtn, driveBtn);
  // the choice of the rover: each drives on its own (the shape, the speed and how it lies on the ground differ)
  const roverRow = document.createElement("div");
  roverRow.className = "mb-tools mb-rovers";
  const RT = ROVER_TEXT[lang] ?? ROVER_TEXT.en;
  const roverNote = document.createElement("p");
  roverNote.className = "hint";
  const roverBtns = {};
  const pickRover = (kind) => {
    if (drive) stopDrive();
    roverKind = kind;
    const entry = parts.find((p) => p.g === rover);
    if (entry) {
      const old = entry.g;
      const g = makeRover(kind);
      g.position.copy(old.position);
      g.rotation.copy(old.rotation);
      g.scale.copy(old.scale);
      g.visible = old.visible;
      base.remove(old);
      disposeGroup(old);
      base.add(g);
      entry.g = g;
      rover = g;
    }
    for (const [k, b] of Object.entries(roverBtns)) b.classList.toggle("on", k === kind);
    roverNote.textContent = RT[kind][1];
  };
  for (const k of Object.keys(ROVER_KINDS)) {
    roverBtns[k] = tile(`mb-rover-${k}`, RT[k][0]);
    roverBtns[k].addEventListener("click", () => pickRover(k));
    roverRow.append(roverBtns[k]);
  }
  roverBtns[roverKind].classList.add("on");
  if (mars) roverRow.hidden = roverNote.hidden = true; // (the Mars rovers come next: the moon rovers do not belong on Mars)
  roverNote.textContent = RT[roverKind][1];
  const buildRow = document.createElement("div");
  buildRow.className = "mb-tools";
  buildRow.append(dustBtn, topBtn);
  panel.append(guide, lookRow, roverRow, roverNote, iceNote, sunNote, buildRow, widget.root);
  const titleCard = widget.root.querySelector(":scope > .rk-head");
  if (titleCard) panel.prepend(titleCard); // the name of the workshop stands at the top, as with the rocket
  // the panel in four chapters: understand, mission, build, test
  {
    const [understand, mission, build, check] = widget.parts;
    book = chapters(lang, panel, [[guide, lookRow, roverRow, roverNote, iceNote, sunNote, ...understand], [...mission], [buildRow, ...build], [...check]], "moonbase", startLevel(store));
    panel.prepend(book.bar); // the tabs at the very top: every pixel below counts
  }
  if (live) {
    // the panel of the workshop is not needed: this is the base as it is, not a plan
    const L = LIVE_TEXT[lang] ?? LIVE_TEXT.en;
    title.textContent = L.title;
    const info = document.createElement("div");
    info.className = "mb-live";
    // the list is drawn again whenever a delivery lands
    const note = document.createElement("p");
    note.className = "hint";
    const list = document.createElement("ul");
    const OV0 = OV_TEXT[lang] ?? OV_TEXT.en;
    const MO = mars ? MARS_OV[lang] ?? MARS_OV.en : null;
    const OVT = MO ? { ...OV0, name: { ...OV0.name, ...MO.name }, desc: { ...OV0.desc, ...MO.desc } } : OV0;
    const stats = document.createElement("div");
    stats.className = "mb-ov-stats";
    const grid = document.createElement("div");
    grid.className = "mb-ov-grid";
    const ICON = { hub: "🏠", solar: "☀️", battery: "🔋", reactor: "⚛️", mine: "⛏️", farm: "🌱", scope: "📡", plant: "⛽", oxygen: "🫧", rover: "🛞", ltv: "🚙", lander: "🚀" };
    drawLive = () => {
      const h = liveHave();
      drawOverview(h);
      const rows = [["crew", h.crew], ["modules", h.modules], ["solar", h.solar, "m²"], ["battery", h.battery, "kWh"], ["reactor", h.reactor], ["mine", h.mine], ["rover", h.rover], ["ltv", h.ltv], ["greenhouse", h.greenhouse], ["telescope", h.telescope]].filter(([, n]) => n > 0);
      note.textContent = rows.length ? OVT.tap : (h.relay ?? 0) > 0 ? L.orbit : L.empty;
      list.replaceChildren(); // (the overview above replaces the plain list)
    };
    // the node a building stands for (the camera flies there)
    const nodeOf = (kind) => ({ oxygen: anchors.oxygen, plant: anchors.plant, hub: anchors.hub, battery: anchors.hub, solar: anchors.solar, reactor: anchors.reactor, mine: anchors.mine, farm: anchors.farm, scope: anchors.scope, ltv: anchors.ltv, lander: anchors.lander, rover: parts.find((p) => p.key === "rover")?.g }[kind] ?? null);
    const stateOf = (kind, h) => {
      const S = OVT.state;
      if (kind === "hub") return S.crew(Math.round(h.crew ?? 0), Math.round(h.modules ?? 0));
      if (kind === "solar") return `${Math.round(h.solar ?? 0).toLocaleString(lang)} m²`;
      if (kind === "battery") return `${Math.round(h.battery ?? 0).toLocaleString(lang)} kWh`;
      if (kind === "mine") {
        const toStock = Math.min(h.mine ?? 0, 5) - (live?.plant?.state()?.on ? 1 : 0); // (a running propellant plant takes the water of one mine)
        return toStock > 0 ? `+${(toStock * 0.4).toLocaleString(lang, { maximumFractionDigits: 1 })} / ${OVT.stats.day}` : `→ ⛽`;
      }
      if (kind === "farm") {
        const st = live?.farm?.state();
        return !st?.has ? S.ready : !st.watered ? S.empty : st.growth >= 1 ? S.ripe : S.growing(Math.round(st.growth * 100));
      }
      if (kind === "lander") return S.landed;
      if (kind === "plant") {
        const st = live?.plant?.state();
        return st?.has ? `${Math.round(st.depotKg).toLocaleString(lang)} kg${st.on ? "" : " · ⏸"}` : S.ready;
      }
      return S.ready;
    };
    function drawOverview(h) {
      const st = live?.status?.();
      stats.replaceChildren();
      const tile = (label, value, pct, tone) => {
        const t = document.createElement("div");
        t.className = "mb-ov-tile" + (tone ? " " + tone : "");
        const v = document.createElement("b");
        v.textContent = value;
        const l = document.createElement("small");
        l.textContent = label;
        t.append(l, v);
        if (pct !== null) {
          const bar = document.createElement("i");
          const fill = document.createElement("u");
          fill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
          bar.append(fill);
          t.append(bar);
        }
        stats.append(t);
      };
      const T = OVT.stats;
      if (!st) tile(T.day, "–", null);
      else {
        const tone = (p) => (p < 25 ? "bad" : p < 55 ? "warn" : "");
        tile(T.day, String(st.day), null, st.incident ? "bad" : "");
        tile(T.power, `${Math.round(st.energy)} %`, st.energy, tone(st.energy));
        tile(T.air, `${Math.round(st.air)} %`, st.air, tone(st.air));
        tile(T.crew, `${Math.round(st.health)} %`, st.health, tone(st.health));
        tile(T.stock, `${Math.round(st.stock)} ${OVT.days}`, Math.min(100, st.stock * 5), st.stock < 3 ? "bad" : st.stock < 8 ? "warn" : "");
      }
      grid.replaceChildren();
      const kinds = ["lander"];
      if ((h.modules ?? 0) > 0) kinds.push("hub");
      if ((h.solar ?? 0) > 0) kinds.push("solar");
      if ((h.battery ?? 0) > 0) kinds.push("battery");
      if ((h.reactor ?? 0) > 0) kinds.push("reactor");
      if ((h.mine ?? 0) > 0) kinds.push("mine");
      if ((h.greenhouse ?? 0) > 0) kinds.push("farm");
      if ((h.telescope ?? 0) > 0) kinds.push("scope");
      if ((h.plant ?? 0) > 0) kinds.push("plant");
      if ((h.oxygen ?? 0) > 0) kinds.push("oxygen");
      if ((h.rover ?? 0) > 0) kinds.push("rover");
      if ((h.ltv ?? 0) > 0) kinds.push("ltv");
      for (const kind of kinds) {
        const c = document.createElement("button");
        c.type = "button";
        c.className = "mb-ov-card";
        c.innerHTML = `<span class="ic"></span><b></b><small></small>`;
        c.querySelector(".ic").textContent = ICON[kind];
        c.querySelector("b").textContent = OVT.name[kind];
        c.querySelector("small").textContent = stateOf(kind, h);
        c.addEventListener("click", () => openAct(kind, true));
        grid.append(c);
      }
    }
    // the parts a phone does not carry at first: placeholders that look like a hologram scan; a tap loads the real thing (and a second tap takes it away)
    const slots = document.createElement("div");
    slots.className = "mb-gfx";
    if (MB_PHONE) {
      const G = GFX_TEXT[lang] ?? GFX_TEXT.en;
      const head = document.createElement("p");
      head.className = "mb-gfx-head";
      head.textContent = G.head;
      slots.append(head);
      for (const key of ["shadow", "bloom", "rocks"]) {
        const b = document.createElement("button");
        b.type = "button";
        const paint = () => {
          b.className = "mb-gfx-slot " + (MB[key] ? "on" : "off");
          b.innerHTML = `<span class="ic"></span><b></b><small></small>`;
          b.querySelector(".ic").textContent = G.icon[key];
          b.querySelector("b").textContent = G.name[key];
          b.querySelector("small").textContent = MB[key] ? G.on : G.off;
        };
        paint();
        b.addEventListener("click", () => {
          if (b.classList.contains("busy")) return;
          const turnOn = !MB[key];
          b.className = "mb-gfx-slot busy";
          b.querySelector("small").textContent = G.busy;
          // two frames of rest, so that the placeholder is seen before the work (and the graphics card gets its breath)
          requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => (gfx[key](turnOn), paint()), 60)));
        });
        slots.append(b);
      }
    }
    const onBaseDay = () => info.isConnected && drawLive();
    window.addEventListener("basewatch", onBaseDay);
    cleanups.push(() => window.removeEventListener("basewatch", onBaseDay));
    drawLive();
    info.append(note, stats, grid, slots, list);
    // edit mode: the player arranges the parts of the base as they like (saved with the base; "reset" brings the standard places back)
    const E = EDIT_TEXT[lang] ?? EDIT_TEXT.en;
    const bar = document.createElement("div");
    bar.className = "mb-edit";
    const mk = (label, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mb-edit-btn";
      b.textContent = label;
      b.addEventListener("click", fn);
      return b;
    };
    const tools = document.createElement("div");
    tools.className = "mb-edit-tools";
    tools.hidden = true;
    const hint = document.createElement("p");
    hint.className = "hint";
    hint.textContent = E.hint;
    let editing = false;
    let sel = null;
    let drag = null;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 56), new THREE.MeshBasicMaterial({ color: 0x7fd0ff, side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthTest: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 20;
    ring.visible = false;
    scene.add(ring);
    const saveLayout = () => {
      const l = {};
      for (const p of parts) if (p.id && p.moved) l[p.id] = { x: +p.g.position.x.toFixed(2), z: +p.g.position.z.toFixed(2), ry: +p.g.rotation.y.toFixed(3) };
      live.saveLayout?.(l);
    };
    const showRing = () => {
      ring.visible = !!sel && editing;
      if (!sel) return;
      const box = new THREE.Box3().setFromObject(sel.g);
      const c = box.getCenter(new THREE.Vector3());
      const r = Math.max(2.5, Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2 + 1);
      ring.position.set(c.x, groundY(c.x, c.z) + 0.4, c.z);
      ring.scale.set(r, r, r);
    };
    const select = (p) => {
      sel = p;
      showRing();
      rotL.disabled = rotR.disabled = !p;
      hint.textContent = p ? E.picked(p.id) : E.hint;
    };
    const rot = (d) => {
      if (!sel) return;
      sel.g.rotation.y += d;
      sel.moved = true;
      hideBank(sel);
      saveLayout();
      showRing();
    };
    const rotL = mk("⟲", () => rot(Math.PI / 12));
    const rotR = mk("⟳", () => rot(-Math.PI / 12));
    rotL.title = E.rotL;
    rotR.title = E.rotR;
    rotL.disabled = rotR.disabled = true;
    const resetBtn = mk(E.reset, () => {
      for (const p of parts) {
        if (!p.id || !p.def) continue;
        p.g.position.set(p.def.x, p.def.y, p.def.z);
        p.g.rotation.y = p.def.ry;
        p.fin.copy(p.g.position);
        p.moved = false;
      }
      for (const c of moundGroup?.children ?? []) c.visible = true;
      live.saveLayout?.({});
      select(null);
    });
    const toggle = mk(E.edit, () => {
      editing = !editing;
      toggle.textContent = editing ? E.done : E.edit;
      toggle.classList.toggle("on", editing);
      tools.hidden = !editing;
      hint.hidden = !editing;
      renderer.domElement.style.cursor = editing ? "pointer" : "";
      select(null);
    });
    hint.hidden = true;
    tools.append(rotL, rotR, resetBtn);
    bar.append(toggle, tools, hint);
    info.append(bar);
    const ndcRay = new THREE.Raycaster();
    const pointerRay = (ev) => {
      const r = renderer.domElement.getBoundingClientRect();
      ndcRay.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera);
      return ndcRay;
    };
    const movable = () => parts.filter((p) => p.id && p.state === "placed" && p.g.visible);
    renderer.domElement.addEventListener("pointerdown", (ev) => {
      if (!editing || ev.button !== 0) return;
      const list2 = movable();
      const hit = pointerRay(ev).intersectObjects(list2.map((p) => p.g), true)[0];
      if (!hit) return; // empty ground: the camera turns as usual
      const p = list2.find((q) => {
        for (let o = hit.object; o; o = o.parent) if (o === q.g) return true;
        return false;
      });
      if (!p) return;
      ev.stopImmediatePropagation();
      ev.preventDefault();
      select(p);
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -p.g.position.y);
      const at = pointerRay(ev).ray.intersectPlane(plane, new THREE.Vector3());
      if (!at) return;
      drag = { p, plane, off: p.g.position.clone().sub(at), y0: p.g.position.y, g0: groundY(p.g.position.x, p.g.position.z), pid: ev.pointerId };
      controls.enabled = false;
      renderer.domElement.setPointerCapture?.(ev.pointerId);
    }, true);
    renderer.domElement.addEventListener("pointermove", (ev) => {
      if (!drag) return;
      const at = pointerRay(ev).ray.intersectPlane(drag.plane, new THREE.Vector3());
      if (!at) return;
      const x = Math.max(-135, Math.min(135, at.x + drag.off.x));
      const z = Math.max(-135, Math.min(135, at.z + drag.off.z));
      drag.p.g.position.set(x, drag.y0 + groundY(x, z) - drag.g0, z);
      drag.p.moved = true;
      hideBank(drag.p);
      showRing();
    });
    const endDrag = () => {
      if (!drag) return;
      drag.p.fin.copy(drag.p.g.position);
      drag = null;
      controls.enabled = true;
      saveLayout();
    };
    renderer.domElement.addEventListener("pointerup", endDrag);
    renderer.domElement.addEventListener("pointercancel", endDrag);
    // the vehicles of the base can be driven (rover and moon car): W A S D or the stick
    const cars = document.createElement("div");
    cars.className = "mb-edit-tools mb-cars";
    let realRover = null;
    const driveToggle = (g) => {
      if (drive) {
        const same = rover === g;
        stopDrive();
        rover = realRover;
        drawCars();
        if (same) return;
      }
      if (editing) toggle.click();
      realRover = parts.find((p) => p.key === "rover")?.g ?? null;
      rover = g;
      if (!startDrive()) rover = realRover;
      drawCars();
    };
    // a tap on a vehicle itself starts the drive (a drag still turns the camera)
    const vehicleAt = (ev) => {
      const gs = [parts.find((p) => p.key === "rover")?.g, anchors.ltv, anchors.excavator].filter((g) => g && g.parent && g.visible);
      const hit = pointerRay(ev).intersectObjects(gs, true)[0];
      if (!hit) return null;
      return gs.find((g) => {
        for (let o = hit.object; o; o = o.parent) if (o === g) return true;
        return false;
      });
    };
    // a card with the things a building can do (tap the ice mine: fetch ice with the rover)
    const act = document.createElement("div");
    act.className = "mb-act";
    act.hidden = true;
    info.insertBefore(act, note); // (the card is part of the menu of the base, at its top, not a sheet over the picture)
    const closeAct = () => (act.hidden = true);
    let actKind = null;
    // the camera flies to a building
    function focusOn(node) {
      if (!node || !node.parent || !intro.done || drive) return;
      const box = new THREE.Box3().setFromObject(node);
      if (box.isEmpty()) return;
      const look = box.getCenter(new THREE.Vector3());
      const ball = Math.max(4, box.getSize(new THREE.Vector3()).length() / 2);
      const half = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect));
      const dist = Math.max(controls.minDistance, (ball / Math.sin(half)) * 1.1);
      const to = look.clone().addScaledVector(new THREE.Vector3(0.5, 0.55, 0.67).normalize(), dist);
      closeUp = true;
      fly = { t: reducedMotion ? 1 : 0, from: camera.position.clone(), fromLook: controls.target.clone(), to, look };
    }
    // the card of a building: its picture, what it is, how it is, and what it can do
    function openAct(kind, focus = false) {
      actKind = kind;
      const OV0 = OV_TEXT[lang] ?? OV_TEXT.en;
    const MO = mars ? MARS_OV[lang] ?? MARS_OV.en : null;
    const OVT = MO ? { ...OV0, name: { ...OV0.name, ...MO.name }, desc: { ...OV0.desc, ...MO.desc } } : OV0;
      const h = liveHave();
      const el2 = (t, c, txt) => Object.assign(document.createElement(t), { className: c, textContent: txt });
      if (focus) focusOn(nodeOf(kind));
      act.replaceChildren();
      const x = el2("button", "mb-act-x", "×");
      x.type = "button";
      x.addEventListener("click", closeAct);
      const head = el2("div", "mb-act-head", "");
      head.append(el2("span", "mb-act-ic", ICON[kind] ?? "•"), el2("b", "", OVT.name[kind] ?? kind), el2("em", "", stateOf(kind, h)));
      act.append(x, head, el2("p", "", OVT.desc[kind] ?? ""));
      const btn = (label, on, off) => {
        const b2 = el2("button", "mb-act-go", label);
        b2.type = "button";
        b2.disabled = !!off;
        b2.addEventListener("click", on);
        act.append(b2);
      };
      const note = (txt, cls = "") => act.append(el2("small", cls, txt));
      if (kind === "farm") {
        const f = live?.farm;
        const st = f?.state() ?? { has: false };
        act.append(el2("p", "mb-act-rule", DT.farmInfo((f?.costDays ?? 0).toLocaleString(lang), f?.yieldDays, f?.growDays)));
        btn(OVT.inside, () => {
          closeAct();
          // the base below waits: two scenes drawing at once are too much for a phone
          paused = true;
          root.style.visibility = "hidden";
          const back = () => {
            paused = false;
            root.style.visibility = "";
            drawLive();
            openAct("farm");
          };
          import("./greenhouse3d.js").then((m) => m.openGreenhouseIsland(lang, { farm: f, onClose: back })).catch(back);
        }, !st.has);
        if (!st.has) note(DT.noBase);
        else if (st.watered && st.growth >= 1) {
          note(DT.ripe, "ok");
          btn(DT.harvest, () => (f.harvest(), drawLive(), openAct("farm")));
        } else if (st.watered) note(DT.growing(Math.round(st.growth * 100)));
        else {
          btn(DT.water, () => (f.water(), drawLive(), openAct("farm")), st.stock < f.costDays);
          if (st.stock < f.costDays) note(DT.noStock);
        }
      } else if (kind === "mine") {
        const realR = parts.find((p) => p.key === "rover")?.g ?? null;
        const ok = !!realR && (h.crew ?? 0) > 0;
        act.append(el2("p", "mb-act-rule", DT.mineInfo(((h.mine ?? 0) > 0 ? Math.min(h.mine, 5) * 0.4 : 0).toLocaleString(lang, { maximumFractionDigits: 1 }))));
        btn(DT.fetch, () => {
          closeAct();
          if (!drive) driveToggle(realR);
        }, !ok || !!drive);
        // the excavator can be driven too (the same work, on slower tracks): a crew is needed
        if (anchors.excavator)
          btn(`⛏️ ${E.drive.excavator}`, () => {
            closeAct();
            if (!drive) driveToggle(anchors.excavator);
          }, (h.crew ?? 0) <= 0 || !!drive);
        if (!realR) note(DT.noRover);
        else if ((h.crew ?? 0) <= 0) note(DT.noCrew);
      } else if (kind === "reactor") {
        const X = OVT.rx;
        const rx = live?.reactor;
        const st = rx?.state() ?? { has: false };
        const crew = (h.crew ?? 0) > 0;
        if (st.has) {
          act.append(el2("p", "mb-act-rule", st.boost ? X.boost : X.normal));
          note(X.wear(Math.round(st.wear * 100)), st.wear > 0.5 ? "" : "ok");
          if (st.wear > 0.5) note(X.wearBad);
          btn(`⚡ ${st.boost ? X.off : X.on}`, () => (rx.boost(), drawLive(), openAct("reactor")));
          btn(`🔧 ${X.service}`, () => (rx.service(), drawLive(), openAct("reactor")), !crew || st.wear < 0.05);
          if (!crew) note(X.noCrew);
          else if (st.wear < 0.05) note(X.ok);
        }
      } else if (kind === "plant") {
        const X = OVT.pl;
        const st = live?.plant?.state() ?? { has: false };
        if (st.has) {
          const kw = (w) => (w / 1000).toLocaleString(lang, { maximumFractionDigits: 1 });
          act.append(el2("p", "mb-act-rule", X.rule(PLANT.kgFuelDay, kw(PLANT.w))));
          note(X.depot(Math.round(st.depotKg).toLocaleString(lang)), "ok");
          const why = st.why === "stock" ? X.why.stock(live.plant.minStock) : st.why === "power" ? X.why.power(kw(st.needW), st.addSolarM2.toLocaleString(lang)) : st.why ? X.why[st.why] : `✓ ${X.on} · +${st.kgDay} kg`;
          note(why, st.on ? "ok" : "");
          if (st.base) btn(st.why === "off" ? `▶ ${X.onBtn}` : `⏸ ${X.offBtn}`, () => (live.plant.toggle(), drawLive(), openAct("plant")));
          note(X.hint);
        }
      } else if (kind === "scope") {
        const X = OVT.sc;
        const sc = live?.scope;
        const st = sc?.state() ?? { has: false };
        const stat = live?.care?.state() ?? { energy: 0 };
        if (st.has) {
          act.append(el2("p", "mb-act-rule", st.night ? X.night : X.day(st.nightIn)));
          note(X.points(st.science), "ok");
          btn(`📡 ${X.go}`, () => (sc.observe(), drawLive(), openAct("scope")), !st.can);
          if (st.can === false && st.night && st.done) note(X.done);
          else if (st.can === false && st.night) note(X.low);
          note(X.hint);
        }
      } else if (kind === "hub") {
        const C = OVT.cr;
        const care = live?.care;
        const st = care?.state() ?? { has: false };
        if (!st.has) note(C.noBase);
        else {
          const rows = el2("div", "mb-act-bars", "");
          for (const [label, v, unit] of [[C.health, st.health, "%"], [C.air, st.air, "%"], [C.energy, st.energy, "%"], [C.stock, st.stock, OVT.days]]) {
            const r = el2("div", "mb-act-bar", "");
            const pct = unit === "%" ? v : Math.min(100, v * 5);
            const fill = el2("u", pct < 25 ? "bad" : pct < 55 ? "warn" : "", "");
            fill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
            const track = el2("i", "", "");
            track.append(fill);
            r.append(el2("span", "", label), track, el2("b", "", `${Math.round(v)} ${unit}`));
            rows.append(r);
          }
          act.append(rows);
          if (st.incident) note(C.incident);
          act.append(el2("p", "mb-act-rule", C.gain(care.gain)));
          btn(`🛏️ ${C.rest}`, () => (care.rest(), drawLive(), openAct("hub")), !st.can);
          if (!st.can) note(st.left > 0 ? C.wait(st.left) : C.fit, st.left > 0 ? "" : "ok");
        }
      } else if (kind === "solar" || kind === "battery") {
        const P = OVT.pw;
        const pw = live?.panels;
        const st = pw?.state() ?? { has: false };
        const crew = (h.crew ?? 0) > 0;
        const fmt = (w) => (w / 1000).toLocaleString(lang, { maximumFractionDigits: 1 });
        if (st.has) act.append(el2("p", "mb-act-rule", P.made(fmt(st.avgW), fmt(st.loadW))));
        if (kind === "solar") {
          const pct = Math.round(st.dust * 100);
          if (st.has) note(P.dust(pct, Math.round(st.dust * pw.loss * 100)), st.dust > 0.5 ? "" : "ok");
          btn(`🧽 ${P.wipe}`, () => (pw.clean(), drawLive(), openAct("solar")), !st.has || !crew || st.dust < 0.05);
          if (st.has && !crew) note(P.noCrew);
          else if (st.has && st.dust < 0.05) note(P.clean, "ok");
        } else {
          if (st.has) {
            note(P.night(Math.round(st.nightRatio * 100)), st.nightRatio >= 1 ? "ok" : "");
            note(st.nightRatio >= 1 ? P.nightOk : P.nightLow);
            note(st.saver ? P.saverOn : P.saverOff);
          }
          btn(`🔋 ${st.saver ? P.saverStop : P.saver}`, () => (pw.saver(), drawLive(), openAct("battery")), !st.has);
        }
      } else if (kind === "lander") {
        const P = OVT.pad;
        const f = live?.fleet?.() ?? { total: 0, away: [], load: 0 };
        act.append(el2("p", "mb-act-rule", f.total ? P.fleet(f.total, f.away.length, f.load) : P.none));
        if (f.away.length) {
          const s0 = Math.round(Math.min(...f.away));
          note(P.back(`${Math.floor(s0 / 60)}:${String(s0 % 60).padStart(2, "0")}`));
        }
        btn(`📡 ${P.call}`, () => {
          closeAct();
          shut();
          openMission();
        });
        note(P.hint);
      } else if (kind === "rover" || kind === "ltv") {
        const g = nodeOf(kind);
        btn(`${ICON[kind]} ${OVT.drive}`, () => {
          closeAct();
          if (g && !drive) driveToggle(g);
        }, !g || !!drive);
      }
      act.hidden = false;
      act.scrollIntoView?.({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" });
    }
    // the card follows the days of the base while it is open
    const onActDay = () => {
      if (!act.isConnected) return;
      if (!act.hidden && (actKind === "farm" || actKind === "hub" || actKind === "reactor" || actKind === "scope" || actKind === "plant" || actKind === "mine" || actKind === "lander" || actKind === "solar" || actKind === "battery")) openAct(actKind);
    };
    window.addEventListener("basewatch", onActDay);
    cleanups.push(() => window.removeEventListener("basewatch", onActDay));
    let tapAt = null;
    renderer.domElement.addEventListener("pointerdown", (ev) => {
      tapAt = !editing && !drive && ev.button === 0 ? { x: ev.clientX, y: ev.clientY } : null;
    });
    renderer.domElement.addEventListener("pointerup", (ev) => {
      const t = tapAt;
      tapAt = null;
      if (!t || editing || drive || Math.hypot(ev.clientX - t.x, ev.clientY - t.y) > 6) return;
      const g = vehicleAt(ev);
      if (g) return openAct(g === anchors.ltv ? "ltv" : g === anchors.excavator ? "mine" : "rover", true);
      for (const kind of ["mine", "plant", "farm", "hub", "solar", "reactor", "scope", "lander"]) {
        const node = nodeOf(kind);
        if (node && node.parent && node.visible && pointerRay(ev).intersectObject(node, true).length) return openAct(kind, true);
      }
    });
    renderer.domElement.addEventListener("pointermove", (ev) => {
      if (drive || editing || ev.buttons) return;
      renderer.domElement.style.cursor = vehicleAt(ev) ? "pointer" : "";
    });
    const drawCars = () => {
      cars.replaceChildren();
      const list3 = [["rover", parts.find((p) => p.key === "rover")?.g ?? (drive ? realRover : rover) ?? null], ["ltv", anchors.ltv ?? null], ["excavator", anchors.excavator ?? null]];
      for (const [k, g] of list3) {
        if (!g || !g.parent) continue;
        const on = !!drive && rover === g;
        const b = mk(on ? E.stopDrive : E.drive[k], () => driveToggle(g));
        b.classList.toggle("on", on);
        cars.append(b);
      }
    };
    info.insertBefore(cars, bar);
    // the switch for the moon dust over the modules (the same as in the workshop)
    const dustLive = mk(dustBtn.textContent, () => {
      dustBtn.click();
      dustLive.textContent = dustBtn.textContent;
    });
    info.insertBefore(dustLive, bar);
    const drawBase = drawLive;
    drawLive = () => (drawBase(), drawCars());
    drawLive();
    panel.replaceChildren(info);
  }

  // ---- the test: a stay on the Moon in fast motion
  // what the film showed: how far the base came, and how low the battery fell
  const filmOf = (T) => ({ days: Math.min(T.d.days, T.dark ? Math.floor(T.tDay) + 1 : T.d.days), minPct: Math.max(0, T.minPct), dark: !!T.dark });
  function endTest(silent, judge = false) {
    const done = test?.done;
    test = null;
    Object.assign(want, DAY_LIGHT);
    M.window.emissiveIntensity = 0.12;
    if (silent) message.hidden = true;
    message.classList.remove("bad", "bad-told");
    drawGuide();
    done?.(judge);
  }
  function startTest(done) {
    if (!design || test) return done(true);
    goStep(steps.length - 1); // the whole base stands there for its stay
    stopSun();
    const cap = 0.8 * design.batteryKwh;
    test = { D: Math.min(40, Math.max(12, design.days * 0.25)), tDay: 0, soc: cap, cap, minPct: 100, d: design, a: analysis, over: false, since: 0, done };
    message.hidden = false;
    message.classList.remove("bad", "bad-told");
    message.textContent = "";
    camera.position.lerp(HOME, 1);
    controls.target.copy(AIM);
  }
  function stepTest(dt) {
    const T = test;
    if (T.over) {
      T.since += dt;
      if (T.since > 3) {
        Object.assign(want, DAY_LIGHT); // the next morning
        M.window.emissiveIntensity = 0.12;
      }
      if (T.since > 9) {
        endTest(false);
        message.hidden = true;
        message.classList.remove("bad", "bad-told");
      }
      return;
    }
    const days = (dt * T.d.days) / T.D;
    T.tDay += days;
    const site = SITES[T.d.site];
    const phase = (T.tDay % 29.53) / 29.53;
    let az;
    let el;
    let f;
    if (mars) {
      T.shown = (T.shown ?? 0) + dt / 6; // one sol of the picture in six seconds
      const p = T.shown % 1;
      const day = p < 0.5;
      el = day ? 40 * Math.sin(p * 2 * Math.PI) : -10;
      az = 90 + Math.min(1, p / 0.5) * 180;
      f = day && el > 0 ? Math.min(1, Math.sin((el * Math.PI) / 180) * 3) : 0;
    } else if (T.d.site === "equator") {
      const day = phase < 0.5;
      el = day ? 85 * Math.sin(phase * 2 * Math.PI) : -12;
      az = 90 + Math.min(1, phase / 0.5) * 180;
      f = day && el > 0 ? Math.min(1, Math.sin((el * Math.PI) / 180) * 2.5) : 0;
    } else {
      const dark = Math.abs(phase - 0.5) * MONTH_H < site.nightH / 2;
      el = dark ? -8 : 4 + 3 * Math.sin(phase * 12.56);
      az = phase * 360 - 95;
      f = dark ? 0 : 1;
    }
    Object.assign(want, { az, el, k: f });
    M.window.emissiveIntensity = f > 0.2 ? 0.12 : 1.4;
    const hours = days * 24;
    const fill = (sun, h) => {
      const net = T.a.solarW * sun + (T.d.reactor ? REACTOR.w : 0) - T.a.loadW;
      T.soc = net >= 0 ? Math.min(T.cap, T.soc + (net * h * 0.85) / 1000) : Math.max(0, T.soc + (net * h) / 1000);
      T.minPct = Math.min(T.minPct, T.cap > 0 ? Math.round((T.soc / T.cap) * 100) : 0);
      return net;
    };
    let net;
    if (mars) {
      // half of each sol is light (the same rule as the budget), in steps of at most one hour
      for (let left = hours; left > 0; left -= 1) {
        T.hour = (T.hour ?? 0) + Math.min(1, left);
        net = fill(T.hour % SOL_H < SOL_H - site.nightH ? 1 : 0, Math.min(1, left));
      }
      net ??= 0;
    } else net = fill(f, hours);
    const pct = T.cap > 0 ? Math.round((T.soc / T.cap) * 100) : 0;
    const day = Math.min(T.d.days, Math.floor(T.tDay) + 1);
    message.textContent = tx.testDay(day, T.d.days, (Math.max(0, net + T.a.loadW) / 1000).toFixed(1), pct);
    if (T.soc <= 1e-6 && net < 0) {
      T.over = true;
      T.dark = true;
      message.textContent = tx.blackout(day);
      message.classList.add("bad", "bad-told");
      M.window.emissiveIntensity = 0.0;
    } else if (T.tDay >= T.d.days) {
      T.over = true;
      message.textContent = tx.survived(T.d.days, T.minPct);
      Object.assign(want, DAY_LIGHT);
      M.window.emissiveIntensity = 0.12;
    }
    if (T.over) {
      T.done?.(true, filmOf(T)); // the film is over: now the mission is judged
      T.done = null;
    }
  }

  // ---- driving the rover: W A S D or the arrow keys, or the stick on a touch screen. The mission: drive to the blue marker (the ice in the crater),
  // stand still while the drill works, and bring the sample back to the base.
  const DT = DRIVE_TEXT[lang] ?? DRIVE_TEXT.en;
  // the live base stands where Mission Control landed it (the survey), not where the last design of the workshop stood: a design for the equator
  // had made the drive at a polar base the old one without ice
  const hasIce = () => (live?.site ? !!SITES[live.site()]?.ice : !!design && !!SITES[design.site]?.ice);
  const goalPoint = () => {
    if (hasIce()) {
      const far = Math.hypot(ICE.x, ICE.z);
      return { x: (ICE.x / far) * 300, z: (ICE.z / far) * 300 }; // 300 m along the open way, just inside the edge of the crater
    }
    return { x: 260, z: 150 };
  };
  function startDrive() {
    if (!design || test || !rover) return false;
    placeAll(steps.length - 1); // everything stands at once
    step = steps.length - 1;
    stopSun();
    fly = null;
    const digger = !!rover.userData.digger; // the excavator: the same work (to the ice, dig, back to the depot), on a shorter way for its slow tracks
    const goal = digger && hasIce() ? { x: goalPoint().x * 0.5, z: goalPoint().z * 0.5 } : goalPoint();
    const marker = new THREE.Group();
    const crystalMat = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, emissive: 0x2a7cff, emissiveIntensity: 1.3, roughness: 0.25 });
    for (let i = 0; i < 9; i++) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), crystalMat);
      const a = (i / 9) * Math.PI * 2;
      const rr = 3 + (i % 3) * 3;
      crystal.position.set(Math.cos(a) * rr, 1.5 + (i % 4) * 0.5, Math.sin(a) * rr);
      crystal.scale.set(1.1, 2.4 + (i % 3) * 1.2, 1.1);
      crystal.rotation.set(0.2 * i, i, 0.15 * i);
      marker.add(crystal);
    }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 160, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    beam.position.y = 80;
    marker.add(beam);
    marker.position.set(goal.x, groundY(goal.x, goal.z), goal.z);
    scene.add(marker);
    // where the ice is unloaded: at the living modules (it is melted and cleaned there). While the rover carries ice the blue marker moves there:
    // one blue marker always shows the way (at the ice, then at the unloading place)
    const hubAt = (digger ? anchors.mine : anchors.hub)?.getWorldPosition(new THREE.Vector3()) ?? anchors.hub?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3(30, 0, 18);
    const drop = digger ? { x: hubAt.x + 6, z: hubAt.z + 14 } : { x: hubAt.x + 14, z: hubAt.z + 10 }; // (in front of the modules, not inside them; the excavator unloads at the tanks of the ice depot)
    const dropMark = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(5, 6.5, 40), new THREE.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.3;
    const dropBeam = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 160, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
    dropBeam.position.y = 80;
    dropMark.add(ring, dropBeam);
    dropMark.position.set(drop.x, groundY(drop.x, drop.z), drop.z);
    dropMark.visible = false;
    scene.add(dropMark);
    // the load on the rover: blocks of ice in a frame on its back, as many as it carries (they grow while it drills and go while it unloads)
    const rb = new THREE.Box3().setFromObject(rover);
    const cargo = new THREE.Group();
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xcdeeff, emissive: 0x2a7cff, emissiveIntensity: 0.6, roughness: 0.2 });
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 0.62), iceMat);
      b.position.set(((i % 3) - 1) * 0.7, 0.3, (Math.floor(i / 3) - 0.5) * 0.7 - 0.4);
      b.rotation.y = i * 0.4;
      cargo.add(b);
    }
    cargo.position.y = Math.max(1.2, (rb.max.y - rover.position.y) * 0.55) / (rover.scale.y || 1);
    cargo.visible = false;
    rover.add(cargo);
    const hud = document.createElement("div");
    hud.className = "moon-hud";
    if (window.matchMedia?.("(pointer: coarse)").matches || navigator.maxTouchPoints > 0 || window.innerWidth < 640) hud.classList.add("compact"); // (a phone: no key hint, one line)
    hud.innerHTML = '<div class="moon-top"><div class="moon-goal"><b class="moon-arrow">▲</b><span></span></div><div class="moon-load" hidden><small></small><i><b></b></i></div></div><div class="moon-keys">W A S D · ← → ↑ ↓</div><div class="moon-ver"></div><div class="moon-stick" hidden><i></i></div>';
    view.append(hud);
    // the version of this scene (the publishing stamps it into the address): to see on a phone whether an old copy runs
    hud.querySelector(".moon-ver").textContent = `v ${(/[?&]v=(\w+)/.exec(import.meta.url) ?? [])[1] ?? "dev"}`;
    const stickEl = hud.querySelector(".moon-stick");
    const knob = stickEl.querySelector("i");
    if (window.matchMedia?.("(pointer: coarse)").matches || navigator.maxTouchPoints > 0) stickEl.hidden = false;
    drive = { x: rover.position.x, z: rover.position.z, yaw: rover.rotation.y, v: 0, turn: 0, dist: 0, keys: new Set(), stick: { x: 0, y: 0 }, orbit: { az: 0, el: 0.3 }, goal, marker, drop, dropMark, cargo, load: 0, trips: 0, hud, phase: "go", drill: 0, told: 0, home: { pos: rover.position.clone(), rot: rover.rotation.clone() }, cam: camera.position.clone() };
    drive.trail = fx.trail(rover.userData.hl ?? 2, rover.userData.hw ?? 1.6);
    const setStick = (ev) => {
      const r = stickEl.getBoundingClientRect();
      let dx = (ev.clientX - (r.left + r.width / 2)) / (r.width / 2);
      let dy = (ev.clientY - (r.top + r.height / 2)) / (r.height / 2);
      const m = Math.hypot(dx, dy);
      if (m > 1) (dx /= m), (dy /= m);
      drive.stick.x = dx;
      drive.stick.y = -dy;
      knob.style.transform = `translate(${dx * 38}px, ${dy * 38}px)`;
    };
    let held = false;
    stickEl.addEventListener("pointerdown", (ev) => {
      held = true;
      stickEl.setPointerCapture(ev.pointerId);
      setStick(ev);
    });
    stickEl.addEventListener("pointermove", (ev) => held && setStick(ev));
    const let_go = () => {
      held = false;
      if (drive) drive.stick.x = drive.stick.y = 0;
      knob.style.transform = "";
    };
    stickEl.addEventListener("pointerup", let_go);
    stickEl.addEventListener("pointercancel", let_go);
    drive.onKey = (ev) => {
      if (!root.isConnected) return stopDrive();
      if (/INPUT|TEXTAREA|SELECT/.test(ev.target?.tagName ?? "")) return;
      const k = ev.key.toLowerCase();
      if (!["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      if (ev.type === "keydown") drive.keys.add(k);
      else drive.keys.delete(k);
    };
    window.addEventListener("keydown", drive.onKey, true);
    window.addEventListener("keyup", drive.onKey, true);
    controls.enabled = false;
    driveBtn.textContent = DT.stop;
    if (DEV) window.__drive = drive;
    return true;
  }
  function stopDrive() {
    if (!drive) return;
    const d = drive;
    drive = null;
    window.removeEventListener("keydown", d.onKey, true);
    window.removeEventListener("keyup", d.onKey, true);
    d.hud.remove();
    d.trail?.dispose();
    scene.remove(d.marker);
    d.marker.traverse((o) => o.geometry?.dispose?.());
    d.cargo.removeFromParent();
    d.cargo.traverse((o) => (o.geometry?.dispose?.(), o.material?.dispose?.()));
    scene.remove(d.dropMark);
    d.dropMark.traverse((o) => (o.geometry?.dispose?.(), o.material?.dispose?.()));
    rover.position.copy(d.home.pos);
    rover.rotation.copy(d.home.rot);
    for (const w of rover.userData.wheels ?? []) w.rotation.x = 0;
    controls.enabled = true;
    camera.position.lerp(HOME, 1);
    controls.target.copy(AIM);
    driveBtn.textContent = DT.btn;
  }
  function stepDrive(dt) {
    const d = drive;
    const up = d.keys.has("w");
    const down = d.keys.has("s");
    const left = d.keys.has("a");
    const right = d.keys.has("d");
    // the arrow keys turn the view round the rover (left and right) and raise or lower it (up and down); W A S D drive
    d.orbit.az += ((d.keys.has("arrowleft") ? 1 : 0) - (d.keys.has("arrowright") ? 1 : 0)) * 1.7 * dt;
    d.orbit.el = Math.max(-0.3, Math.min(1, d.orbit.el + ((d.keys.has("arrowup") ? 1 : 0) - (d.keys.has("arrowdown") ? 1 : 0)) * 0.8 * dt));
    const thr = Math.max(-1, Math.min(1, (up ? 1 : 0) - (down ? 1 : 0) + d.stick.y));
    const str = Math.max(-1, Math.min(1, (left ? 1 : 0) - (right ? 1 : 0) - d.stick.x));
    const vmax = rover.userData.vmax ?? 16;
    d.v += ((thr > 0 ? thr * vmax : thr * vmax * 0.4) - d.v) * (1 - Math.exp(-dt * 1.5));
    d.turn += (str * 0.8 - d.turn) * (1 - Math.exp(-dt * 4));
    d.yaw += d.turn * dt * Math.min(1, 0.3 + Math.abs(d.v) / 8) * (d.v < -0.01 ? -1 : 1);
    const fx = Math.sin(d.yaw);
    const fz = Math.cos(d.yaw);
    d.x += fx * d.v * dt;
    d.z += fz * d.v * dt;
    d.dist += d.v * dt;
    // the ground under the four corners gives height, pitch and roll (forward is +z, left is +x)
    const lx = fz; // the left side
    const lz = -fx;
    const H = (a, b) => groundY(d.x + fx * a + lx * b, d.z + fz * a + lz * b);
    const HL = rover.userData.hl ?? 1.8; // half the wheelbase and half the track of this rover
    const HW = rover.userData.hw ?? 1.75;
    const hf = H(HL, 0);
    const hb = H(-HL, 0);
    const hl = H(0, HW);
    const hr = H(0, -HW);
    rover.position.set(d.x, (hf + hb + hl + hr) / 4, d.z);
    rover.rotation.set(-Math.atan2(hf - hb, 2 * HL), d.yaw, Math.atan2(hl - hr, 2 * HW), "YXZ");
    for (const w of rover.userData.wheels ?? []) w.rotation.x = d.dist / (rover.userData.wheelR ?? 0.62);
    d.trail?.update(dt, d.x, d.z, fx, fz, d.v);
    // the camera behind and above
    const ca = Math.cos(d.orbit.az);
    const sa = Math.sin(d.orbit.az);
    const camD = 14 * (rover.userData.camScale ?? 1);
    const want = new THREE.Vector3(d.x + (-fx * ca + fz * sa) * camD, rover.position.y + 3.4 * (rover.userData.camScale ?? 1) + d.orbit.el * 12, d.z + (-fx * sa - fz * ca) * camD);
    const gy = groundY(want.x, want.z) + 2.5;
    if (want.y < gy) want.y = gy;
    d.cam.lerp(want, 1 - Math.exp(-dt * 3));
    camera.position.copy(d.cam);
    controls.target.set(d.x + fx * 4, rover.position.y + 1.6, d.z + fz * 4);
    camera.lookAt(controls.target);
    // the mission
    const toDrop = d.phase === "back" || d.phase === "unload";
    const target = toDrop ? d.drop : d.goal;
    // the blue marker shows the way: at the ice, and with a full load at the unloading place
    d.marker.visible = !toDrop;
    d.dropMark.visible = toDrop;
    const dx = target.x - d.x;
    const dz = target.z - d.z;
    const dist = Math.hypot(dx, dz);
    if (d.phase === "go" && dist < 14) {
      d.phase = "drill";
      d.drill = 0;
    }
    if (d.phase === "drill") {
      if (Math.abs(d.v) < 0.6 && dist < 18) d.drill = Math.min(1, d.drill + dt / 3.5);
      else d.drill = Math.max(0, d.drill - dt * 0.5);
      if (hasIce()) d.load = Math.max(d.load, d.drill); // the blocks of ice come on board while it drills
      if (d.drill >= 1) (d.phase = "back"), hasIce() && (d.load = 1);
      else if (dist > 26) d.phase = "go";
    }
    if (d.phase === "back" && dist < 12) d.phase = "unload";
    if (d.phase === "unload") {
      // unloading: stand still in the ring, the blocks go off one after the other
      if (Math.abs(d.v) < 0.6 && dist < 14) d.load = Math.max(0, d.load - dt / 2.5);
      if (dist > 20) d.phase = "back";
      else if (d.load <= 0 || !hasIce()) {
        d.phase = "done";
        d.told = 6;
        d.load = 0;
        d.trips++;
        if (hasIce() && live?.collectIce) {
          live.collectIce(); // the ice is melted and cleaned: the base has more in stock
          d.gained = true;
        }
      }
    }
    // the bucket wheel of the excavator turns while it digs, and a little when it drives
    const bw = rover.userData.bucketWheel;
    if (bw) bw.rotation.z -= ((d.phase === "drill" && d.drill > 0 && d.drill < 1 ? 5 : 0.25 + Math.abs(d.v) * 0.12) * dt);
    // the load: on the rover and as a bar
    d.cargo.visible = d.load > 0.02;
    d.cargo.children.forEach((b, i) => (b.visible = d.load * 6 > i + 0.2));
    const lb = d.hud.querySelector(".moon-load");
    lb.hidden = !hasIce();
    if (!lb.hidden) {
      const pct = Math.round(d.load * 100);
      lb.querySelector("b").style.width = `${pct}%`;
      const t = `${DT.load}: ${pct >= 100 ? DT.full : pct <= 0 ? DT.empty : pct + " %"}`;
      const sm = lb.querySelector("small");
      if (sm.textContent !== t) sm.textContent = t;
      lb.classList.toggle("full", pct >= 100);
    }
    if (d.phase === "done") {
      d.told -= dt;
      if (d.told <= 0) d.phase = "go";
    }
    const ice = hasIce();
    const label =
      d.phase === "go" ? `${ice ? (d.trips ? DT.again : DT.go) : DT.goSurvey} · ${Math.round(dist)} m` : d.phase === "back" ? `${DT.back} · ${Math.round(dist)} m` : d.phase === "unload" ? `${DT.unload} ${Math.round((1 - d.load) * 100)} %` : d.phase === "drill" ? `${DT.drill} ${Math.round(d.drill * 100)} %` : ice ? (d.gained ? `${DT.done} ${DT.gain(live.iceTripDays)}` : DT.done) : DT.doneSurvey;
    // on a phone one short line: what, how far, and the load ("Ice · 240 m · Load 45 %")
    const SH = DRIVE_SHORT[lang] ?? DRIVE_SHORT.en;
    const compactLabel = () => {
      const m = `${Math.round(dist)} m`;
      const head = d.phase === "go" ? `${ice ? SH.ice : SH.survey} · ${m}` : d.phase === "back" ? `${SH.base} · ${m}` : d.phase === "unload" ? `${SH.unload} · ${Math.round((1 - d.load) * 100)} %` : d.phase === "drill" ? `${SH.drill} · ${Math.round(d.drill * 100)} %` : `✓ ${SH.done}${ice && d.gained ? ` · +${live.iceTripDays} d` : ""}`;
      return ice && d.phase !== "done" ? `${head} · ${SH.load} ${Math.round(d.load * 100)} %` : head;
    };
    const text = d.hud.classList.contains("compact") ? compactLabel() : label;
    const span = d.hud.querySelector(".moon-goal span");
    if (span.textContent !== text) span.textContent = text;
    const arrow = d.hud.querySelector(".moon-arrow");
    arrow.style.visibility = d.phase === "go" || d.phase === "back" ? "visible" : "hidden";
    arrow.style.transform = `rotate(${Math.atan2(dx * -lx + dz * -lz, dx * fx + dz * fz)}rad)`;
    d.hud.querySelector(".moon-goal").classList.toggle("done", d.phase === "done");
  }

  // ---- the incidents of the live view: what goes wrong on the base is shown on the base (opts.live.incident() says which)
  // Particles are drawn as small round points; a few lights blink. On the Moon there is no air: gas and dust fly in straight arcs and fall at
  // 1.62 m/s², and there is no wind (so no dust storms: the dust sticks to the panels by static charge). On Mars the storms are real.
  const fx = (() => {
    const g0 = mars ? 3.72 : 1.62;
    const dot = (() => {
      const c = document.createElement("canvas");
      c.width = c.height = 32;
      const x = c.getContext("2d");
      const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = gr;
      x.fillRect(0, 0, 32, 32);
      return new THREE.CanvasTexture(c);
    })();
    let items = []; // {update(dt), dispose()}
    let t = 0;
    const R3 = (a) => (Math.random() - 0.5) * 2 * a;
    // a stream of particles: spawn(i, pos, vel) sets a new one; they fall with gravity (and a wind), and fade when they are additive
    function emitter({ n, rate, life, size, color, additive = false, opacity = 1, gravity = g0, wind = [0, 0], spawn }) {
      const pos = new Float32Array(n * 3);
      const vel = new Float32Array(n * 3);
      const col = new Float32Array(n * 3);
      const age = new Float32Array(n).fill(-1);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      const mat = new THREE.PointsMaterial({ map: dot, size, vertexColors: true, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true });
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false;
      scene.add(pts);
      const c = new THREE.Color(color);
      let acc = 0;
      let on = true;
      pos.fill(-1000);
      return {
        stop: () => (on = false),
        setRate: (r) => (rate = r),
        update(dt) {
          if (on) acc += rate * dt;
          for (let i = 0; i < n && acc >= 1; i++) {
            if (age[i] >= 0) continue;
            spawn(pos, vel, i * 3);
            age[i] = 0;
            acc -= 1;
          }
          acc = Math.min(acc, 5);
          for (let i = 0; i < n; i++) {
            if (age[i] < 0) continue;
            age[i] += dt;
            const k = i * 3;
            if (age[i] > life) {
              age[i] = -1;
              pos[k + 1] = -1000;
              continue;
            }
            vel[k + 1] -= gravity * dt;
            vel[k] += wind[0] * dt;
            vel[k + 2] += wind[1] * dt;
            pos[k] += vel[k] * dt;
            pos[k + 1] += vel[k + 1] * dt;
            pos[k + 2] += vel[k + 2] * dt;
            const gy = groundY(pos[k], pos[k + 2]);
            if (pos[k + 1] < gy) {
              pos[k + 1] = gy;
              vel[k + 1] *= -0.25;
              vel[k] *= 0.6;
              vel[k + 2] *= 0.6;
            }
            const f = additive ? 1 - age[i] / life : 1;
            col[k] = c.r * f;
            col[k + 1] = c.g * f;
            col[k + 2] = c.b * f;
          }
          geo.attributes.position.needsUpdate = true;
          geo.attributes.color.needsUpdate = true;
        },
        dispose() {
          pts.removeFromParent();
          geo.dispose();
          mat.dispose();
        },
      };
    }
    function blink(color, at, power = 60, hz = 3) {
      const l = new THREE.PointLight(color, 0, 40, 1.5);
      l.position.copy(at);
      scene.add(l);
      return {
        update() {
          l.intensity = power * Math.max(0, Math.sin(t * hz * 6.283)) ** 2;
        },
        dispose: () => l.removeFromParent(),
      };
    }
    const where = (g, dy = 0) => {
      const v = new THREE.Vector3();
      if (g) new THREE.Box3().setFromObject(g).getCenter(v);
      else v.set(30, 1, 18);
      v.y += dy;
      return v;
    };
    // the place of the incident: the camera goes there when it begins
    const place = (id) => {
      const a = anchors;
      if (id === "dust") return a.solar ?? a.hub ?? a.lander;
      if (id === "reactor") return a.reactor ?? a.hub;
      if (id === "drill") return a.mine ?? a.hub;
      if (id === "rover") return rover ?? a.hub;
      if (id === "experiment") return a.modules?.[1] ?? a.modules?.[0] ?? a.hub;
      return a.modules?.[0] ?? a.hub ?? a.lander;
    };
    let exposure = 1.1;
    const restore = () => {
      renderer.toneMappingExposure = exposure;
      M.window.emissiveIntensity = 0.12;
    };
    function clear() {
      for (const i of items) i.dispose();
      items = [];
      restore();
    }
    function set(id) {
      clear();
      if (!id) return null;
      const g = place(id);
      const at = where(g);
      const top = where(g, 3.2);
      if (id === "dust") {
        const box = g ? new THREE.Box3().setFromObject(g) : new THREE.Box3(new THREE.Vector3(-15, 0, -15), new THREE.Vector3(15, 0, 15));
        const c = box.getCenter(new THREE.Vector3());
        const sz = Math.max(30, box.getSize(new THREE.Vector3()).length());
        if (mars) {
          // a real dust storm: a thick drifting cloud, the sky darkens
          renderer.toneMappingExposure = 0.6;
          items.push(emitter({ n: 1400, rate: 420, life: 7, size: 4.5, color: 0xb87a4e, opacity: 0.45, gravity: 0.2, wind: [3.2, 0.6], spawn: (P, V, k) => { P[k] = c.x - sz + R3(sz); P[k + 1] = groundY(c.x, c.z) + Math.random() * 6; P[k + 2] = c.z + R3(sz); V[k] = 5 + Math.random() * 4; V[k + 1] = Math.random() * 1.5; V[k + 2] = R3(1.5); } }));
        } else {
          // moon dust: no wind and no storm; the dust is kicked up in puffs, flies in arcs and clings to the panels
          items.push(emitter({ n: 500, rate: 90, life: 5, size: 0.9, color: 0xcfc4b3, opacity: 0.8, spawn: (P, V, k) => { P[k] = c.x + R3(sz * 0.5); P[k + 1] = groundY(c.x, c.z) + 0.2; P[k + 2] = c.z + R3(sz * 0.5); V[k] = R3(2.2); V[k + 1] = 1.5 + Math.random() * 3.2; V[k + 2] = R3(2.2); } }));
        }
      } else if (id === "leak") {
        // gas into the vacuum: straight, fast and wide, in a cone; a red light turns on the module
        items.push(emitter({ n: 700, rate: 260, life: 2.6, size: 0.9, color: 0xdfeaff, additive: true, spawn: (P, V, k) => { P[k] = top.x + R3(0.2); P[k + 1] = top.y; P[k + 2] = top.z + R3(0.2); V[k] = R3(3.2); V[k + 1] = 7 + Math.random() * 5; V[k + 2] = R3(3.2); } }));
        items.push(blink(0xff2a1a, top, 90));
      } else if (id === "reactor") {
        items.push(blink(0xff3a1a, top, 120, 4));
        items.push(emitter({ n: 160, rate: 40, life: 1.2, size: 0.35, color: 0xffb040, additive: true, spawn: (P, V, k) => { P[k] = at.x + R3(0.8); P[k + 1] = at.y + 1; P[k + 2] = at.z + R3(0.8); V[k] = R3(4); V[k + 1] = 2 + Math.random() * 4; V[k + 2] = R3(4); } }));
        items.push({ update: () => (M.window.emissiveIntensity = Math.random() < 0.45 ? 0.01 : 0.12), dispose() {} }); // the lights of the base flicker
      } else if (id === "drill") {
        items.push(emitter({ n: 300, rate: 120, life: 0.9, size: 0.3, color: 0xffa030, additive: true, spawn: (P, V, k) => { P[k] = at.x + R3(0.4); P[k + 1] = at.y + 0.6; P[k + 2] = at.z + R3(0.4); V[k] = R3(5); V[k + 1] = 3 + Math.random() * 6; V[k + 2] = R3(5); } }));
        items.push(emitter({ n: 200, rate: 30, life: 3, size: 1.0, color: 0x9aa0a8, opacity: 0.5, gravity: 0.3, spawn: (P, V, k) => { P[k] = at.x + R3(0.3); P[k + 1] = at.y + 1; P[k + 2] = at.z + R3(0.3); V[k] = R3(0.8); V[k + 1] = 0.8 + Math.random(); V[k + 2] = R3(0.8); } }));
        const j = g;
        if (j) items.push({ update: () => (j.rotation.z = Math.sin(t * 40) * 0.015), dispose: () => (j.rotation.z = 0) }); // the rig shakes
      } else if (id === "rover") {
        const r = rover;
        items.push(emitter({ n: 400, rate: 110, life: 2.4, size: 0.7, color: 0xcfc4b3, opacity: 0.8, spawn: (P, V, k) => { const q = where(r); P[k] = q.x + R3(1.2); P[k + 1] = q.y - 0.4; P[k + 2] = q.z + R3(1.2); V[k] = R3(3); V[k + 1] = 1.5 + Math.random() * 2.5; V[k + 2] = R3(3); } }));
        if (r) items.push({ update: (dt) => { for (const w of r.userData.wheels ?? []) w.rotation.x += dt * 14; r.position.y += Math.sin(t * 50) * 0.002; }, dispose() {} }); // the wheels spin, the rover shakes
      } else if (id === "experiment") {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.9 }));
        orb.position.copy(top);
        scene.add(orb);
        const light = new THREE.PointLight(0xffb040, 0, 30, 1.5);
        light.position.copy(top);
        scene.add(light);
        const arcs = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xbfe6ff }));
        arcs.frustumCulled = false;
        scene.add(arcs);
        let acc = 0;
        items.push({
          update(dt) {
            const s = 1 + 0.35 * Math.sin(t * 9);
            orb.scale.setScalar(s);
            light.intensity = 80 * (0.5 + 0.5 * Math.sin(t * 9));
            acc += dt;
            if (acc > 0.07) {
              acc = 0;
              const pts = [];
              for (let a = 0; a < 5; a++) {
                let q = top.clone();
                const dir = new THREE.Vector3(R3(1), R3(1), R3(1)).normalize();
                for (let n = 0; n < 4; n++) {
                  const q2 = q.clone().addScaledVector(dir, 0.6).add(new THREE.Vector3(R3(0.25), R3(0.25), R3(0.25)));
                  pts.push(q, q2);
                  q = q2;
                }
              }
              arcs.geometry.setFromPoints(pts);
            }
          },
          dispose() {
            for (const o of [orb, light, arcs]) o.removeFromParent();
            orb.geometry.dispose();
            arcs.geometry.dispose();
          },
        });
        items.push(emitter({ n: 300, rate: 50, life: 3.2, size: 1.1, color: 0xcfe8ff, additive: true, gravity: -0.3, spawn: (P, V, k) => { P[k] = top.x + R3(0.5); P[k + 1] = top.y + 0.4; P[k + 2] = top.z + R3(0.5); V[k] = R3(1.2); V[k + 1] = 1 + Math.random() * 1.5; V[k + 2] = R3(1.2); } }));
      } else if (id === "stock") {
        items.push(blink(0xff5a1a, top, 70, 1.2));
        items.push({ update: () => (M.window.emissiveIntensity = 0.03 + 0.03 * Math.sin(t * 2)), dispose() {} }); // the light in the modules is weak
      }
      return g;
    }
    // ---- the repair: what was broken is mended where it happened (welding sparks, then a green ring and light that fade out). These effects
    // live for a short time and clear themselves; they are not cleared with the incident, which is over when they start.
    let once = [];
    function repair(id) {
      const g = place(id);
      const at = where(g);
      const top = where(g, 2.4);
      const born = t;
      const parts = [];
      // 1. sparks of the welding torch, for about one second and a half (white-hot, they fall in the low gravity)
      parts.push({ until: 1.5, em: emitter({ n: 260, rate: 170, life: 0.9, size: 0.28, color: 0xfff0c0, additive: true, spawn: (P, V, k) => { P[k] = at.x + R3(0.5); P[k + 1] = at.y + 0.8; P[k + 2] = at.z + R3(0.5); V[k] = R3(4); V[k + 1] = 1 + Math.random() * 3; V[k + 2] = R3(4); } }) });
      // 2. the ring that spreads over the ground, and a green light that pulses once
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 48), new THREE.MeshBasicMaterial({ color: 0x5dff9a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(at.x, groundY(at.x, at.z) + 0.15, at.z);
      scene.add(ring);
      const light = new THREE.PointLight(0x5dff9a, 0, 45, 1.5);
      light.position.copy(top);
      scene.add(light);
      // 3. green points rise from the place
      const up = emitter({ n: 160, rate: 70, life: 2, size: 0.5, color: 0x7dffb0, additive: true, gravity: -1.2, spawn: (P, V, k) => { P[k] = at.x + R3(1.4); P[k + 1] = at.y + 0.2; P[k + 2] = at.z + R3(1.4); V[k] = R3(0.4); V[k + 1] = 0.6 + Math.random(); V[k + 2] = R3(0.4); } });
      parts.push({ until: 1.6, em: up });
      const done = { life: 3.2 };
      once.push({
        update(dt) {
          const a = t - born;
          for (const q of parts) if (a < q.until) q.em.update(dt);
          if (a > 1.2) {
            const k = Math.min(1, (a - 1.2) / 2);
            const s = 1 + k * 14;
            ring.scale.set(s, s, 1);
            ring.material.opacity = 0.9 * (1 - k);
            light.intensity = 90 * Math.sin(Math.min(1, k * 1.6) * Math.PI) ** 2 * (1 - k * 0.5);
          }
          return a < done.life;
        },
        dispose() {
          for (const q of parts) q.em.dispose();
          for (const o of [ring, light]) o.removeFromParent();
          ring.geometry.dispose();
          ring.material.dispose();
        },
      });
      return g;
    }
    // the touch-down of a part: a ring of dust is blown out, flying low in straight arcs (no air on the Moon, on Mars it hangs a little)
    function touch(at) {
      const born = t;
      // fine: many tiny grains that thin out, and under them a few big soft puffs (before: 220 big round blobs, which looked coarse)
      const col = mars ? 0xb87a4e : 0xcfc4b3;
      const grains = emitter({ n: 900, rate: 2600, life: mars ? 3.4 : 2.2, size: mars ? 0.55 : 0.4, color: col, opacity: 0.6, gravity: mars ? 0.8 : g0, spawn: (P, V, k) => { const a = Math.random() * 6.283; const s = (1 + Math.random() * 7) * (0.5 + Math.random()); P[k] = at.x + Math.cos(a) * 1.5; P[k + 1] = groundY(at.x, at.z) + 0.2 + Math.random() * 0.4; P[k + 2] = at.z + Math.sin(a) * 1.5; V[k] = Math.cos(a) * s; V[k + 1] = 0.2 + Math.random() * 2.2; V[k + 2] = Math.sin(a) * s; } });
      const veil = emitter({ n: 60, rate: 170, life: mars ? 3.6 : 2.4, size: mars ? 3.4 : 2.4, color: col, opacity: 0.14, gravity: mars ? 0.2 : g0 * 0.5, spawn: (P, V, k) => { const a = Math.random() * 6.283; const s = 1 + Math.random() * 4; P[k] = at.x; P[k + 1] = groundY(at.x, at.z) + 0.6; P[k + 2] = at.z; V[k] = Math.cos(a) * s; V[k + 1] = 0.5 + Math.random() * 0.8; V[k + 2] = Math.sin(a) * s; } });
      once.push({
        update(dt) {
          if (t - born > 0.4) (grains.stop(), veil.stop());
          grains.update(dt);
          veil.update(dt);
          return t - born < (mars ? 4.2 : 3);
        },
        dispose: () => (grains.dispose(), veil.dispose()),
      });
    }
    // the wake of a vehicle: a light veil of dust from the wheels and a few stones thrown up behind it. s is read at every spawn, so the caller
    // only says where the vehicle is, which way it points and how fast it goes (no wind on the Moon: the dust flies in arcs and falls at once)
    function trail(halfLen = 2, halfWidth = 1.6) {
      const s = { x: 0, z: 0, fx: 0, fz: 1, v: 0 };
      const at = (P, k, spread) => {
        const side = R3(halfWidth * spread);
        P[k] = s.x - s.fx * halfLen + s.fz * side;
        P[k + 2] = s.z - s.fz * halfLen - s.fx * side;
        P[k + 1] = groundY(P[k], P[k + 2]) + 0.25;
      };
      const dust = emitter({ n: 160, rate: 0, life: mars ? 2.4 : 1.7, size: mars ? 2.6 : 1.7, color: mars ? 0xb87a4e : 0xd8cfc0, opacity: 0.42, gravity: mars ? 1.2 : g0, spawn: (P, V, k) => {
        at(P, k, 1);
        const sp = Math.abs(s.v);
        V[k] = -s.fx * sp * 0.3 + R3(0.5);
        V[k + 1] = 0.6 + Math.random() * 1.2;
        V[k + 2] = -s.fz * sp * 0.3 + R3(0.5);
      } });
      const stones = emitter({ n: 40, rate: 0, life: 1.6, size: 0.42, color: mars ? 0x8a5a3c : 0x9a9386, opacity: 1, gravity: g0 * 1.5, spawn: (P, V, k) => {
        at(P, k, 0.9);
        const sp = Math.abs(s.v);
        V[k] = -s.fx * sp * 0.25 + R3(1.2);
        V[k + 1] = 1.5 + Math.random() * 2.5;
        V[k + 2] = -s.fz * sp * 0.25 + R3(1.2);
      } });
      return {
        update(dt, x, z, fx, fz, v) {
          Object.assign(s, { x, z, fx, fz, v });
          const sp = Math.abs(v);
          dust.setRate(sp > 0.8 ? Math.min(46, sp * 3.2) : 0);
          stones.setRate(sp > 2.5 ? Math.min(5, sp * 0.3) : 0);
          dust.update(dt);
          stones.update(dt);
        },
        dispose() {
          dust.dispose();
          stones.dispose();
        },
      };
    }
    return {
      set,
      repair,
      touch,
      trail,
      clear,
      update(dt) {
        t += dt;
        once = once.filter((o) => {
          const live = o.update(dt);
          if (!live) o.dispose();
          return live;
        });
        for (const i of items) i.update(dt);
      },
    };
  })();
  let fxId = null;
  // where the camera looks when a new incident starts
  function focusOn(g) {
    if (!g) return;
    const box = new THREE.Box3().setFromObject(g);
    const look = box.getCenter(new THREE.Vector3());
    const to = look.clone().add(new THREE.Vector3(16, 8, 18));
    fly = { t: 0, dur: 2, from: camera.position.clone(), fromLook: controls.target.clone(), to, look };
  }
  let focusWait = null;
  // the card of a problem: what happened and the two ways out, as in the tab of the base (opts.live.trouble, from mission control): the crew
  // mends it at once (it costs health), or the parts are put on the loading list and the view closes to the launch
  let troubleEl = null;
  function drawTrouble() {
    const info = live?.trouble?.info?.();
    if (!info) {
      troubleEl?.remove();
      troubleEl = null;
      return;
    }
    if (!troubleEl) {
      troubleEl = document.createElement("div");
      troubleEl.className = "mb-trouble";
      troubleEl.setAttribute("role", "alert");
      view.append(troubleEl);
    }
    const b = document.createElement("b");
    b.textContent = `⚠ ${info.title}`;
    const p = document.createElement("p");
    p.textContent = info.body;
    troubleEl.replaceChildren(b, p);
    if (info.crew) {
      const fix = document.createElement("button");
      fix.type = "button";
      fix.className = "uni-primary";
      fix.textContent = `🔧 ${info.crew}`;
      fix.addEventListener("click", () => {
        live.trouble.crew();
        pollIncident(); // (at once: the repair is shown where it happened, and the card goes)
      });
      troubleEl.append(fix);
    }
    const small = document.createElement("small");
    small.textContent = info.flight;
    const load = document.createElement("button");
    load.type = "button";
    load.className = "mb-trouble-load";
    load.textContent = `🚀 ${info.load}`;
    load.addEventListener("click", () => {
      live.trouble.load(); // (first: closing draws the area anew, with the tab that is kept)
      close.click();
    });
    troubleEl.append(small, load);
  }
  function pollIncident() {
    if (!live?.incident) return;
    const id = live.incident() ?? null;
    if (id === fxId) return;
    const before = fxId;
    fxId = id;
    drawTrouble();
    drawLive(); // (the tiles under the picture: the day is no longer red, the health of the crew after a repair)
    const g = fx.set(id);
    focusWait = id ? g : null;
    // an incident that was there has been mended (by the crew or by a delivery): the repair is shown where it happened
    if (before && !id) {
      const r = fx.repair(before);
      if (r && intro.done) focusWait = r;
    }
  }

  // ---- the frame
  drawGuide();
  const clock = new THREE.Clock();
  let running = true;
  const tmpQ = new THREE.Quaternion();
  // One faulty frame must not stop the picture for good: it is tried again; only when it fails again and again the scene is closed in order.
  let faults = 0;
  const frame = () => {
    try {
      frameInner();
      faults = 0;
    } catch (err) {
      console.error(err);
      memLog(`frame error ${faults + 1}: ${String(err?.message ?? err).slice(0, 80)}`, renderer);
      if (++faults > 12) return (memLog("closing after 12 frame errors", renderer), void shut());
      requestAnimationFrame(frame);
    }
  };
  // the graphics card took the drawing context away (a phone does that when it runs short of memory): the scene is closed in order, so that
  // the page comes back (the delivery of the mission is booked by the list, not by the picture)
  // (the context is not given up at once: iOS takes it away for a moment while the scene before it is let go, and gives it back. Only if it
  // does not come back within five seconds the scene is closed.)
  let lostTimer = 0;
  renderer.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    if (!running) return; // (the scene closes itself and gives the context back: that is no loss, and a timer now would keep the whole scene alive)
    memLog("webgl context lost", renderer);
    clearTimeout(lostTimer);
    lostTimer = setTimeout(() => {
      if (!running) return;
      memLog("context not back: closing", renderer);
      shut();
    }, 5000);
  });
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    clearTimeout(lostTimer);
    memLog("webgl context restored", renderer);
  });
  const frameInner = () => {
    if (!running) return;
    if (renderer.getContext().isContextLost()) return void requestAnimationFrame(frame); // (waits for the context to come back)
    stepBuild(); // (one section of the base per frame, also while the map is still diving)
    if (!intro.began || paused) return void requestAnimationFrame(frame); // from the map: the base waits hidden (or another scene stands on top)
    const dt = Math.min(DEV ? 1 : 0.05, clock.getDelta());
    faceNames(anchors.lander?.userData.rocket, camera); // (the name on the ship turns to the camera)
    if (!intro.done) {
      intro.t += dt;
      const iu = Math.min(1, intro.t / intro.dur);
      introAt(iu);
      controls.target.copy(AIM);
      // on the mare the Earth stands high in the sky, where the camera of the base never looks: the flight down starts with a look up at it,
      // then the picture sinks down to the base
      // (set again after controls.update below, which turns the camera back to the target)
      introLook = earthLook ? earthDir.clone().multiplyScalar(10000).lerp(AIM, smooth(0.2, 0.8, iu)) : null; // (the Earth itself: it stands 10 km away in the scene)
      camera.lookAt(introLook ?? AIM);
      // (and with a long lens at first: the Earth is only 2° wide, as it really is; then the picture widens to the base)
      if (earthLook) ((camera.fov = introFov + (12 - introFov) * (1 - smooth(0.15, 0.6, iu))), camera.updateProjectionMatrix());
      fade.style.opacity = String(Math.max(0, 1 - intro.t * 1.6));
      if (intro.t >= intro.dur) finishIntro();
    }
    if (fly && intro.done) {
      fly.t = Math.min(1, fly.t + dt / (fly.dur ?? 2.4));
      const e = ease(fly.t);
      camera.position.lerpVectors(fly.from, fly.to, e);
      controls.target.lerpVectors(fly.fromLook, fly.look, e);
      if (fly.t >= 1) fly = null;
    }
    stepAnim(dt);
    if (live) {
      pollIncident();
      pollDelivery(dt);
      fx.update(dt);
      if (focusWait && intro.done) {
        focusOn(focusWait);
        focusWait = null;
      }
    }
    if (test) stepTest(dt);
    if (sunRun !== null && !test) {
      sunRun += dt; // one lunar day in half a minute
      const phase = (sunRun / 30) % 1;
      if (mars) {
        const up = 40 * Math.sin(phase * 2 * Math.PI);
        Object.assign(want, { az: 90 + phase * 360, el: up > 0 ? up : -10, k: up > 0 ? Math.min(1, up / 15) : 0 });
      } else if (onMare) {
        // at the equator the Sun rises, goes high over the sky and sets: 14 days of light, then 14 days of night
        const up = 75 * Math.sin(phase * 2 * Math.PI);
        Object.assign(want, { az: 90 + phase * 360, el: up > 0 ? up : -10, k: up > 0 ? Math.min(1, up / 8) : 0 });
      } else Object.assign(want, { az: SUN_AZ + phase * 360, el: 4 + 3 * Math.sin(phase * 12.56), k: 1 });
    }
    easeLight(dt);
    for (const p of parts) {
      if (p.g.children[0]?.userData?.sway !== undefined && p.state !== "hidden") {
        for (const a of p.g.children) a.rotation.z = Math.sin(performance.now() / 1500 + a.userData.sway) * 0.02;
      }
    }
    glow.quaternion.copy(camera.quaternion);
    if (drive) stepDrive(dt);
    controls.update();
    if (introLook && !intro.done) camera.lookAt(introLook);
    // never below the ground
    const gy = groundY(camera.position.x, camera.position.z) + 1.5;
    if (camera.position.y < gy) camera.position.y = gy;
    composer.render(dt);
    requestAnimationFrame(frame);
  };
  if (DEV) window.__mb = { live, get anchors() { return anchors; }, fx: { set: (id) => { if (live) live.incident = () => id; }, repair: (id) => fx.repair(id) }, camera, controls, scene, get step() { return step; }, goStep, get queue() { return queue; }, get parts() { return parts; }, startTest: () => startTest(() => {}), finishIntro };
  resize();
  if (reducedMotion) finishIntro();
  requestAnimationFrame(frame);
  // from the map the world is made ready first, and the flight of the map hands over to the camera with its own speed
  mapGate(opts, {
    // the base is made frame by frame (stepBuild); the gate waits for it (at most the 2.5 s it grants), then the shaders are made ready
    compile: () => new Promise((done) => { const t = setInterval(() => { if (!building) (clearInterval(t), done(renderer.compileAsync?.(scene, camera))); }, 50); }),
    warm: () => (flushBuild(), renderer.render(scene, camera)),
    begin: (rate) => {
      if (rate && !intro.done) {
        earthLook = false;
        const path = diveIntro(introStart, HOME, AIM, rate);
        intro.dur = path.dur;
        introAt = (u) => camera.position.copy(path.at(u));
      }
      intro.began = true;
      root.style.opacity = "1";
    },
  });

  // the numbers of the log: the pictures on the graphics card in megabytes (every picture once, with its smaller copies), and the parts built so far
  const texMB = () => {
    const seenT = new Set();
    let bytes = 0;
    scene.traverse((o) => {
      for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
        for (const k in m) {
          const t = m[k];
          if (t?.isTexture && !seenT.has(t) && t.image?.width) (seenT.add(t), (bytes += t.image.width * t.image.height * 4 * 1.33));
        }
      }
    });
    return `texMB ${Math.round(bytes / 1048576)} parts ${parts.length}${building ? " building" : ""}`;
  };
  const stopMem = memWatch(live ? "moonbase-live" : "moonbase", renderer, texMB);
  const shut = () => {
    clearTimeout(lostTimer);
    stopMem();
    clearTimeout(filmTimer);
    building = null;
    document.removeEventListener("keydown", onKey); // (also when the scene was closed with the button: the listener holds the whole scene)
    stopReading();
    running = false;
    stopDrive();
    for (const f of cleanups.splice(0)) f();
    ro.disconnect();
    controls.dispose();
    composer.dispose();
    renderer.dispose();
    renderer.forceContextLoss(); // gives the drawing context back at once (a phone allows only a few)
    renderer.domElement.width = renderer.domElement.height = 1; // (the drawing buffer of the picture goes at once: a phone keeps it until it cleans up)
    scene.traverse((o) => {
      o.geometry?.dispose?.();
      const m = o.material;
      for (const mm of Array.isArray(m) ? m : m ? [m] : []) {
        for (const k of ["map", "bumpMap", "normalMap", "alphaMap", "envMap"]) mm[k]?.dispose?.();
        mm.dispose?.();
      }
    });
    root.remove();
    onClose?.();
  };
  close.addEventListener("click", shut);
  if (!live) bar.insertBefore(missionButton(lang, shut), close); // the workshop: back to Mission Control, as in the other workshops
  const onKey = (ev) => {
    if (ev.key === "Escape") {
      document.removeEventListener("keydown", onKey);
      shut();
    }
  };
  document.addEventListener("keydown", onKey);
  return { close: shut };
}
