// The words of the "show me" buttons of the workshops.
const TEXT = {
  en: {
    station: {
      day: "Day and night in fast motion",
      dayNote: (min, n, sh, dark) => `${dark ? "Now in the Earth's shadow. " : "Now in sunlight. "}One orbit takes ${min} minutes: about ${n} sunrises a day. ${sh} minutes of each orbit are in the shadow, on battery power.`,
      high: "How high is that really?",
      highNote: (alt, pct) => `To scale: the line is the orbit at ${alt} km. That is only ${pct} % of the Earth's radius, so the station flies just above the air.`,
    },
    sat: {
      apart: "Take it apart",
      apartNote: "Every part has a job: the body holds it all, the wings make power, the battery carries it through the shadow, and the instruments do the work.",
      fold: "Folded as at launch",
      foldNote: "In the rocket the solar wings are folded up. Only in space do they open: if that fails, the satellite has no power.",
    },
    rov: {
      apart: "Take it apart",
      apartNote: "Wheels, body, energy and instruments: on Mars nobody can repair them, so each part is tested for a long time on Earth.",
      man: "A person beside it",
      manNote: (m) => `The figure is 1.75 m tall. This rover is about ${m} m long.`,
    },
    rocket: {
      apart: "Pull the stages apart",
      apartNote: (lines, pct) => `${lines} Propellant is ${pct} % of the mass at the start.`,
      stage: (i, count, engine, t) => `Stage ${i}: ${count} × ${engine}, ${t} t of propellant.`,
      orbit: "View from orbit",
      orbitNote: "In a low orbit you fly at about 7.8 km/s and go round the Earth in about 90 minutes. Only the last stage and the payload get there; the lower stages have been dropped.",
    },
  },
  de: {
    station: {
      day: "Tag und Nacht im Zeitraffer",
      dayNote: (min, n, sh, dark) => `${dark ? "Jetzt im Erdschatten. " : "Jetzt im Sonnenlicht. "}Ein Umlauf dauert ${min} Minuten: rund ${n} Sonnenaufgänge am Tag. ${sh} Minuten jeder Runde liegt die Station im Schatten und lebt von der Batterie.`,
      high: "Wie hoch ist das wirklich?",
      highNote: (alt, pct) => `Maßstabsgetreu: Die Linie ist die Bahn in ${alt} km Höhe. Das sind nur ${pct} % des Erdradius, die Station fliegt also knapp über der Luft.`,
    },
    sat: {
      apart: "Auseinander nehmen",
      apartNote: "Jedes Teil hat eine Aufgabe: Der Körper hält alles, die Flügel machen Strom, die Batterie trägt durch den Schatten, die Instrumente erledigen die Arbeit.",
      fold: "Gefaltet wie beim Start",
      foldNote: "In der Rakete sind die Solarflügel zusammengeklappt. Erst im All gehen sie auf: Klappt das nicht, hat der Satellit keinen Strom.",
    },
    rov: {
      apart: "Auseinander nehmen",
      apartNote: "Räder, Gestell, Energie und Instrumente: Auf dem Mars kann sie niemand reparieren, deshalb wird jedes Teil auf der Erde lange getestet.",
      man: "Mensch daneben",
      manNote: (m) => `Die Figur ist 1,75 m groß. Dieser Rover ist etwa ${m} m lang.`,
    },
    rocket: {
      apart: "Stufen auseinander ziehen",
      apartNote: (lines, pct) => `${lines} Treibstoff macht ${pct} % der Startmasse aus.`,
      stage: (i, count, engine, t) => `Stufe ${i}: ${count} × ${engine}, ${t} t Treibstoff.`,
      orbit: "Blick aus der Umlaufbahn",
      orbitNote: "In einer niedrigen Bahn fliegt man mit etwa 7,8 km/s und umrundet die Erde in rund 90 Minuten. Nur die letzte Stufe mit der Nutzlast kommt an; die unteren sind abgeworfen.",
    },
  },
  ja: {
    station: {
      day: "昼と夜を早回し",
      dayNote: (min, n, sh, dark) => `${dark ? "今は地球の影の中。" : "今は日の当たる側。"}1周は${min}分で、日の出は1日に約${n}回。毎周${sh}分は影に入り、バッテリーで過ごします。`,
      high: "実際どのくらい高い？",
      highNote: (alt, pct) => `実際の縮尺です。線は高度${alt} kmの軌道。地球の半径の${pct} %しかなく、大気のすぐ上を飛んでいます。`,
    },
    sat: {
      apart: "分解して見る",
      apartNote: "どの部品にも役目があります。本体が全体を支え、翼が電気を作り、バッテリーが影の間を支え、観測機器が仕事をします。",
      fold: "打ち上げ時の折りたたみ",
      foldNote: "ロケットの中では太陽電池の翼はたたまれています。宇宙で開かなければ、衛星は電気を得られません。",
    },
    rov: {
      apart: "分解して見る",
      apartNote: "車輪、車体、電源、観測機器。火星では誰も修理できないので、地球で長い時間をかけて試験します。",
      man: "人と比べる",
      manNote: (m) => `人の身長は1.75 m。この探査車の長さは約${m} mです。`,
    },
    rocket: {
      apart: "段を離して見る",
      apartNote: (lines, pct) => `${lines}打ち上げ時の質量の${pct} %が推進剤です。`,
      stage: (i, count, engine, t) => `第${i}段：${engine} × ${count}、推進剤${t} t。`,
      orbit: "軌道からの眺め",
      orbitNote: "低軌道では秒速約7.8 kmで飛び、約90分で地球を1周します。届くのは最後の段と積み荷だけで、下の段は切り離されています。",
    },
  },
  bg: {
    station: {
      day: "Ден и нощ на бързи обороти",
      dayNote: (min, n, sh, dark) => `${dark ? "Сега е в сянката на Земята. " : "Сега е на слънце. "}Една обиколка трае ${min} минути: около ${n} изгрева на ден. ${sh} минути от всяка обиколка са в сянка, на батерия.`,
      high: "Колко високо е това всъщност?",
      highNote: (alt, pct) => `В мащаб: линията е орбитата на ${alt} km. Това е само ${pct} % от радиуса на Земята, станцията лети точно над въздуха.`,
    },
    sat: {
      apart: "Разглоби",
      apartNote: "Всяка част има задача: тялото държи всичко, крилата дават ток, батерията носи през сянката, уредите вършат работата.",
      fold: "Сгънат като при старта",
      foldNote: "В ракетата слънчевите крила са сгънати. Разтварят се чак в космоса: ако не стане, спътникът остава без ток.",
    },
    rov: {
      apart: "Разглоби",
      apartNote: "Колела, шаси, енергия и уреди: на Марс никой не може да ги поправи, затова всяка част се изпитва дълго на Земята.",
      man: "Човек до него",
      manNote: (m) => `Фигурата е висока 1,75 m. Този роувър е дълъг около ${m} m.`,
    },
    rocket: {
      apart: "Раздели степените",
      apartNote: (lines, pct) => `${lines} Горивото е ${pct} % от стартовата маса.`,
      stage: (i, count, engine, t) => `Степен ${i}: ${count} × ${engine}, ${t} t гориво.`,
      orbit: "Изглед от орбитата",
      orbitNote: "В ниска орбита се лети с около 7,8 km/s и Земята се обикаля за около 90 минути. Стигат само последната степен и товарът; долните са отхвърлени.",
    },
  },
};
export const peekText = (lang, kind) => (TEXT[lang] ?? TEXT.en)[kind];
