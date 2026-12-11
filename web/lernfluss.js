import { SIMS_EXTRA, WHY_EXTRA } from "./lernfluss-i18n.js";
// Movement in the text of a learning step (used by stepView in learn.js): 1) numbers with a unit that count up from zero when they come
// into view (the text always ends on the exact number of the source); 2) a "why" question that builds its answer in steps. Nothing is stored or
// sent. The pure parts (reading a number, writing it again) are tested in tests/lernfluss.test.mjs.

const el = (tag, cls, content) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (content != null) e.textContent = content;
  return e;
};
const REDUCED = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- 1) numbers that count up
// the number formats: German writes 4.879 and 57,9, English 4,879 and 57.9; other languages are left as they are
const FORMATS = { de: { group: ".", decimal: "," }, en: { group: ",", decimal: "." }, ja: { group: ",", decimal: "." } };
const UNITS = {
  de: "km|Kilometer|Mio\\.|Mrd\\.|Millionen|Milliarden|Tage|Tagen|Erdentage|Erdentagen|Stunden|Minuten|Sekunden|Jahre|Jahren|Lichtjahre|Lichtjahren|°C|%",
  en: "km|kilometers|kilometres|million|billion|days|Earth days|hours|minutes|seconds|years|light years|light-years|°C|%",
};
const TOKEN = "\\d{1,3}(?:[.,]\\d{3})+(?:[.,]\\d+)?|\\d+(?:[.,]\\d+)?";
const patternOf = (lang) => {
  const units = UNITS[lang === "de" ? "de" : "en"];
  return new RegExp(`(${TOKEN})(?=\\s?(?:${units})(?![\\p{L}]))`, "gu");
};
// "4.879" -> { value: 4879, decimals: 0, grouped: true }; null if the writing is not clear for that language
export function readNumber(token, lang) {
  const f = FORMATS[lang];
  if (!f) return null;
  const other = f.group === "." ? "," : ".";
  let grouped = false;
  let decimals = 0;
  let body = token;
  const grp = new RegExp(`^\\d{1,3}(?:\\${f.group}\\d{3})+(?:\\${f.decimal}\\d+)?$`);
  if (grp.test(body)) {
    grouped = true;
    body = body.split(f.group).join("");
  } else if (body.includes(f.group)) return null; // e.g. "1.5" in German: not a number of this language
  if (body.includes(other) && !body.includes(f.decimal)) return null;
  const at = body.lastIndexOf(f.decimal);
  if (at >= 0) decimals = body.length - at - 1;
  const value = Number(body.replace(f.decimal, "."));
  return Number.isFinite(value) ? { value, decimals, grouped } : null;
}
export function writeNumber(value, spec, lang) {
  const f = FORMATS[lang] ?? FORMATS.en;
  const [whole, frac] = value.toFixed(spec.decimals).split(".");
  const withGroups = spec.grouped ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, f.group) : whole;
  return frac ? `${withGroups}${f.decimal}${frac}` : withGroups;
}
// a text cut into pieces: plain strings and { token, spec } for the numbers that count up
export function numberPieces(text, lang) {
  if (!FORMATS[lang]) return [text];
  const out = [];
  let last = 0;
  for (const m of text.matchAll(patternOf(lang))) {
    const spec = readNumber(m[1], lang);
    if (!spec || spec.value === 0) continue;
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push({ token: m[1], spec });
    last = m.index + m[1].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
let counter = null;
const startCount = (span) => {
  const { spec, lang, final } = span._count;
  const t0 = performance.now();
  const run = (now) => {
    if (!span.isConnected) return;
    const k = Math.min(1, (now - t0) / 1100);
    const eased = 1 - Math.pow(1 - k, 3);
    span.textContent = k >= 1 ? final : writeNumber(spec.value * eased, spec, lang);
    if (k < 1) requestAnimationFrame(run);
  };
  requestAnimationFrame(run);
};
// the pieces of a text as nodes: the numbers with a unit become spans that count up once, when they come into view
export function withCounters(text, lang) {
  const pieces = numberPieces(text, lang);
  if (REDUCED() || typeof IntersectionObserver !== "function") return [text];
  return pieces.map((piece) => {
    if (typeof piece === "string") return document.createTextNode(piece);
    const span = el("span", "learn-num", writeNumber(0, piece.spec, lang));
    span.setAttribute("aria-label", piece.token);
    span._count = { spec: piece.spec, lang, final: piece.token };
    counter ??= new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          counter.unobserve(e.target);
          startCount(e.target);
        }
      },
      { threshold: 0.9 }
    );
    counter.observe(span);
    return span;
  });
}

// ---- 2) the "why" question
const WHY = {
  sun: {
    en: {
      q: "Why does the Sun shine for so long?",
      steps: [
        "In the core of the Sun it is about 15 million °C hot, and the pressure is huge.",
        "There hydrogen fuses into helium: nuclear fusion.",
        "With every fusion a tiny part of the mass turns into energy.",
        "The energy travels outwards and leaves the Sun as light and heat.",
        "The Sun has so much hydrogen that it can shine for about 10 billion years in all. About 4.6 billion of them are over.",
      ],
    },
    de: {
      q: "Warum scheint die Sonne so lange?",
      steps: [
        "Im Kern der Sonne ist es etwa 15 Millionen °C heiß, und der Druck ist riesig.",
        "Dort verschmilzt Wasserstoff zu Helium: Kernfusion.",
        "Bei jeder Verschmelzung geht ein winziger Teil der Masse in Energie über.",
        "Die Energie wandert nach außen und verlässt die Sonne als Licht und Wärme.",
        "Die Sonne hat so viel Wasserstoff, dass sie insgesamt etwa 10 Milliarden Jahre scheinen kann. Etwa 4,6 Milliarden davon sind vorbei.",
      ],
    },
  },
  inner: {
    en: {
      q: "Why is Venus hotter than Mercury?",
      steps: [
        "Mercury is closer to the Sun, but it has almost no air to hold the heat. Its mean temperature is 167 °C.",
        "Venus has a very thick air of carbon dioxide. At the ground the pressure is about 92 times that of the Earth.",
        "The sunlight gets in, but the heat cannot get out again: a greenhouse effect.",
        "So it is about 465 °C on Venus, by day and by night, and hotter than on any other planet.",
      ],
    },
    de: {
      q: "Warum ist die Venus heißer als der Merkur?",
      steps: [
        "Der Merkur liegt näher an der Sonne, hat aber fast keine Luft, die die Wärme festhält. Seine mittlere Temperatur beträgt 167 °C.",
        "Die Venus hat eine sehr dicke Luft aus Kohlendioxid. Am Boden ist der Druck etwa 92 mal so hoch wie auf der Erde.",
        "Das Sonnenlicht kommt hinein, aber die Wärme kommt nicht wieder hinaus: ein Treibhauseffekt.",
        "So hat die Venus etwa 465 °C, bei Tag und bei Nacht, und ist heißer als jeder andere Planet.",
      ],
    },
  },
  outer: {
    en: {
      q: "Why would Saturn float?",
      steps: [
        "Saturn is mostly hydrogen and helium, the two lightest elements there are.",
        "Only deep inside is it dense: a core of metal and rock, small for such a big planet.",
        "On average a litre of Saturn weighs only about 0.69 kg. A litre of water weighs 1 kg.",
        "Whatever is lighter than water floats. There is no tub that big, but NASA says Saturn would float in it.",
      ],
    },
    de: {
      q: "Warum würde Saturn schwimmen?",
      steps: [
        "Saturn besteht vor allem aus Wasserstoff und Helium, den beiden leichtesten Stoffen, die es gibt.",
        "Nur ganz innen ist er dicht: ein Kern aus Metall und Gestein, klein für so einen großen Planeten.",
        "Im Mittel wiegt ein Liter Saturn nur etwa 0,69 kg. Ein Liter Wasser wiegt 1 kg.",
        "Was leichter ist als Wasser, schwimmt. So eine Wanne gibt es nicht, aber laut NASA würde Saturn darin schwimmen.",
      ],
    },
  },
  moons: {
    en: {
      q: "Why does the Moon always show us the same side?",
      steps: [
        "Long ago the young Moon turned faster than today.",
        "The Earth's pull raised two small bulges on it and kneaded it as it turned.",
        "The kneading turned energy into heat and slowed the Moon's turn down.",
        "In the end one turn took exactly as long as one orbit: 27.3 days. Since then the same side faces us. Most large moons of the Solar System are locked like this (NASA).",
      ],
    },
    de: {
      q: "Warum zeigt uns der Mond immer dieselbe Seite?",
      steps: [
        "Vor langer Zeit drehte sich der junge Mond schneller als heute.",
        "Die Anziehung der Erde hob auf ihm zwei kleine Wölbungen an und knetete ihn beim Drehen durch.",
        "Das Durchkneten machte aus Bewegung Wärme und bremste die Drehung des Mondes.",
        "Am Ende dauerte eine Drehung genau so lange wie ein Umlauf: 27,3 Tage. Seitdem zeigt immer dieselbe Seite zu uns. Die meisten großen Monde des Sonnensystems sind so gebunden (NASA).",
      ],
    },
  },
  scale: {
    en: {
      q: "Why does a comet's tail point away from the Sun?",
      steps: [
        "A comet is a lump of frozen gases, rock and dust (NASA).",
        "When it comes close to the Sun it warms up. Gas and dust escape and form a glowing head, larger than most planets (NASA).",
        "Sunlight and the solar wind push the gas and the dust away from the Sun.",
        "So the tail always points away from the Sun, millions of kilometres long, even when the comet moves away from the Sun: then the tail flies ahead.",
      ],
    },
    de: {
      q: "Warum zeigt der Schweif eines Kometen von der Sonne weg?",
      steps: [
        "Ein Komet ist ein Brocken aus gefrorenen Gasen, Gestein und Staub (NASA).",
        "Kommt er der Sonne nahe, erwärmt er sich. Gas und Staub entweichen und bilden einen leuchtenden Kopf, größer als die meisten Planeten (NASA).",
        "Sonnenlicht und Sonnenwind drücken Gas und Staub von der Sonne weg.",
        "Darum zeigt der Schweif immer von der Sonne weg, Millionen Kilometer lang, auch wenn sich der Komet von der Sonne entfernt: Dann fliegt der Schweif voraus.",
      ],
    },
  },
  neighbors: {
    en: {
      q: "Why is a light year a distance and not a time?",
      steps: [
        "Light is the fastest thing there is: 299,792 km in every second.",
        "A year has about 31.6 million seconds.",
        "Light times seconds: in one year light goes about 9.5 trillion kilometres. That distance is one light year.",
        "So Proxima Centauri, 4.25 light years away, is about 40 trillion km from us. Its light that we see today left it a good four years ago: looking far is looking back in time.",
      ],
    },
    de: {
      q: "Warum ist ein Lichtjahr eine Strecke und keine Zeit?",
      steps: [
        "Licht ist das Schnellste, was es gibt: 299.792 km in jeder Sekunde.",
        "Ein Jahr hat etwa 31,6 Millionen Sekunden.",
        "Licht mal Sekunden: In einem Jahr kommt das Licht etwa 9,5 Billionen Kilometer weit. Diese Strecke ist ein Lichtjahr.",
        "Proxima Centauri, 4,25 Lichtjahre entfernt, ist also etwa 40 Billionen km von uns weg. Ihr Licht, das wir heute sehen, ist vor gut vier Jahren losgeflogen: In die Ferne schauen heißt in die Vergangenheit schauen.",
      ],
    },
  },
  pair: {
    en: {
      q: "Why do A and B go round a point between them?",
      steps: [
        "A pulls at B, and B pulls just as hard at A. Neither stays still.",
        "Both go round their common centre of gravity, a point on the line between them.",
        "The heavier star, A, is nearer that point and goes round the smaller circle; B, the lighter one, the bigger circle.",
        "One lap takes almost exactly 80 years (ESO). The Earth and the Sun do the same, only the Sun is so much heavier that the point lies inside it.",
      ],
    },
    de: {
      q: "Warum kreisen A und B um einen Punkt zwischen sich?",
      steps: [
        "A zieht an B, und B zieht genauso stark an A. Keiner von beiden bleibt stehen.",
        "Beide kreisen um ihren gemeinsamen Schwerpunkt, einen Punkt auf der Linie zwischen ihnen.",
        "Der schwerere Stern A liegt näher an diesem Punkt und läuft den kleineren Kreis; B, der leichtere, den größeren.",
        "Eine Runde dauert fast genau 80 Jahre (ESO). Erde und Sonne machen es genauso, nur ist die Sonne so viel schwerer, dass der Punkt in ihr liegt.",
      ],
    },
  },
  proxima: {
    en: {
      q: "Why can't we see our nearest star?",
      steps: [
        "Whether we see a star depends not only on how near it is, but on how much light it sends out.",
        "Proxima is a red dwarf: small and cool. It sends out far less light than the Sun (ESO).",
        "Of that little light, only a tiny part reaches us across 40 trillion km.",
        "So it is too faint for the naked eye (ESO). Brighter stars much farther away we see easily.",
      ],
    },
    de: {
      q: "Warum sehen wir unseren nächsten Stern nicht?",
      steps: [
        "Ob wir einen Stern sehen, hängt nicht nur davon ab, wie nah er ist, sondern wie viel Licht er aussendet.",
        "Proxima ist ein Roter Zwerg: klein und kühl. Er sendet viel weniger Licht aus als die Sonne (ESO).",
        "Von dem wenigen Licht kommt über 40 Billionen km nur ein winziger Teil bei uns an.",
        "Darum ist er zu schwach für das bloße Auge (ESO). Hellere Sterne, die viel weiter weg sind, sehen wir dagegen gut.",
      ],
    },
  },
  proximaB: {
    en: {
      q: "How can you find a planet nobody can see?",
      steps: [
        "The planet pulls at its star, so the star also goes round a small circle: it moves to and fro.",
        "When the star comes towards us, its light is squeezed a little: the dark lines in its spectrum shift towards blue. When it goes away, towards red.",
        "With an instrument called HARPS at La Silla in Chile, astronomers measured this shift for Proxima (ESO).",
        "The star moves at only about 5 km/h, a walking pace, and repeats this every 11.2 days. That rhythm gave away the planet.",
      ],
    },
    de: {
      q: "Wie findet man einen Planeten, den niemand sehen kann?",
      steps: [
        "Der Planet zieht an seinem Stern, darum läuft auch der Stern einen kleinen Kreis: Er wackelt hin und her.",
        "Kommt der Stern auf uns zu, wird sein Licht ein wenig gestaucht: Die dunklen Linien in seinem Spektrum wandern ins Blaue. Entfernt er sich, ins Rote.",
        "Mit einem Instrument namens HARPS auf La Silla in Chile haben Astronomen dieses Wandern bei Proxima gemessen (ESO).",
        "Der Stern bewegt sich nur mit etwa 5 km/h, Schritttempo, und das alle 11,2 Tage aufs Neue. Dieser Takt verriet den Planeten.",
      ],
    },
  },
  travel: {
    en: {
      q: "Why would the journey take so long?",
      steps: [
        "Proxima is about 40 trillion km away: 4.25 light years.",
        "Voyager 1 flies about 17 km in every second. A year has about 31.6 million seconds, so it covers about 540 million km a year.",
        "40 trillion divided by 540 million: about 75,000 years.",
        "The light needs 4.25 years. To be there within a human life you would need a good share of the speed of light, which no craft comes close to today.",
      ],
    },
    de: {
      q: "Warum würde die Reise so lange dauern?",
      steps: [
        "Proxima ist etwa 40 Billionen km entfernt: 4,25 Lichtjahre.",
        "Voyager 1 fliegt etwa 17 km in jeder Sekunde. Ein Jahr hat etwa 31,6 Millionen Sekunden, also schafft sie etwa 540 Millionen km im Jahr.",
        "40 Billionen geteilt durch 540 Millionen: etwa 75.000 Jahre.",
        "Das Licht braucht 4,25 Jahre. Um in einem Menschenleben dort zu sein, bräuchte man einen guten Teil der Lichtgeschwindigkeit, und davon ist heute jedes Fahrzeug weit entfernt.",
      ],
    },
  },
  exoWhat: {
    en: { q: "Why did it take until 1992 to find the first exoplanet?", steps: ["A planet does not shine by itself: it only reflects the light of its star.", "Its star is many times brighter and right next to it, from far away almost at the same point.", "So you cannot simply photograph most exoplanets. You need very fine measurements of the star itself: its wobble or the tiny dimming when a planet passes.", "These measurements only became possible in the 1990s. Since then the number has grown to 6,423 in the table of this map."] },
    de: { q: "Warum dauerte es bis 1992, bis man den ersten Exoplaneten fand?", steps: ["Ein Planet leuchtet nicht selbst: Er wirft nur das Licht seines Sterns zurück.", "Sein Stern ist viel heller und direkt daneben, aus großer Ferne fast am selben Punkt.", "Darum kann man die meisten Exoplaneten nicht einfach fotografieren. Man braucht sehr feine Messungen am Stern selbst: sein Wackeln oder das winzige Dunklerwerden, wenn ein Planet vorbeizieht.", "Solche Messungen wurden erst in den 1990er-Jahren möglich. Seitdem ist die Zahl in der Tabelle dieser Karte auf 6.423 gewachsen."] },
  },
  exoHow: {
    en: { q: "Why does the transit method find so many planets?", steps: ["A telescope in space like Kepler can watch the brightness of very many stars at the same time.", "Whenever a planet passes in front of its star, the star gets a little darker, and this repeats every orbit.", "Only planets whose orbit we see edge-on pass in front of their star, but among so many stars there are many such.", "That is why about three quarters of the planets in the table were found this way."] },
    de: { q: "Warum findet die Transitmethode so viele Planeten?", steps: ["Ein Weltraumteleskop wie Kepler kann die Helligkeit sehr vieler Sterne gleichzeitig beobachten.", "Jedes Mal, wenn ein Planet vor seinem Stern vorbeizieht, wird der Stern ein wenig dunkler, und das wiederholt sich bei jeder Runde.", "Nur Planeten, deren Bahn wir von der Kante sehen, ziehen vor ihrem Stern vorbei, aber bei so vielen Sternen sind das viele.", "Darum wurden etwa drei Viertel der Planeten in der Tabelle so gefunden."] },
  },
  exoRocky: {
    en: { q: "Why are there seven planets so close to TRAPPIST-1?", steps: ["TRAPPIST-1 is a small red dwarf: its radius is only about 12 % of the Sun's.", "Such a star gives far less light and warmth than the Sun.", "So its planets can be much closer to it without being burnt: all seven would fit inside the orbit of Mercury (NASA).", "That is why a year there lasts only 1.5 to 19 days."] },
    de: { q: "Warum gibt es so nah an TRAPPIST-1 sieben Planeten?", steps: ["TRAPPIST-1 ist ein kleiner Roter Zwerg: Sein Radius ist nur etwa 12 % des Sonnenradius.", "So ein Stern gibt viel weniger Licht und Wärme als die Sonne.", "Darum können seine Planeten viel näher an ihm sein, ohne zu verglühen: Alle sieben hätten innerhalb der Merkurbahn Platz (NASA).", "Deshalb dauert ein Jahr dort nur 1,5 bis 19 Tage."] },
  },
  exoGiants: {
    en: { q: "Why were hot Jupiters found first?", steps: ["A heavy planet pulls hard at its star, so the star wobbles more.", "A planet close to its star goes round fast, so the wobble repeats within days.", "A big wobble that repeats quickly is the easiest to measure.", "So 51 Pegasi b, heavy and with a year of 4.2 days, was the first found round a star like the Sun (1995)."] },
    de: { q: "Warum fand man heiße Jupiter zuerst?", steps: ["Ein schwerer Planet zieht stark an seinem Stern, darum wackelt der Stern mehr.", "Ein Planet nah an seinem Stern läuft schnell herum, darum wiederholt sich das Wackeln innerhalb von Tagen.", "Ein großes Wackeln, das sich schnell wiederholt, ist am leichtesten zu messen.", "Darum war 51 Pegasi b, schwer und mit einem Jahr von 4,2 Tagen, der erste, den man um einen Stern wie die Sonne fand (1995)."] },
  },
  exoStrange: {
    en: { q: "Why can there be an ocean of lava on 55 Cancri e?", steps: ["55 Cancri e goes round its star at only 0.015 AU, about 2.3 million km.", "Its star is almost as big as the Sun (0.98 of its radius).", "So close, the planet would be about 1,700 °C hot even without air (the table's calculation).", "That is hot enough to melt rock: NASA describes a world covered by an ocean of lava."] },
    de: { q: "Warum kann es auf 55 Cancri e einen Ozean aus Lava geben?", steps: ["55 Cancri e kreist in nur 0,015 AE um seinen Stern, etwa 2,3 Millionen km.", "Sein Stern ist fast so groß wie die Sonne (0,98 ihres Radius).", "So nah wäre der Planet schon ohne Luft etwa 1.700 °C heiß (die Berechnung der Tabelle).", "Das ist heiß genug, um Gestein zu schmelzen: Die NASA beschreibt eine Welt, bedeckt von einem Ozean aus Lava."] },
  },
  exoSystems: {
    en: { q: "Why do the planets of one system all lie in about one plane?", steps: ["Planets form in a flat disc of gas and dust round a young star.", "The disc turns, and so everything that forms in it goes round in the same direction and in about the same plane.", "Our eight planets do that too.", "That is why with the transit method several planets of one star can be seen passing in front of it, as at TRAPPIST-1 and Kepler-90."] },
    de: { q: "Warum liegen die Planeten eines Systems ungefähr in einer Ebene?", steps: ["Planeten entstehen in einer flachen Scheibe aus Gas und Staub um einen jungen Stern.", "Die Scheibe dreht sich, darum läuft alles, was in ihr entsteht, in dieselbe Richtung und ungefähr in derselben Ebene.", "Unsere acht Planeten machen es genauso.", "Darum sieht man mit der Transitmethode bei manchen Sternen mehrere Planeten vorbeiziehen, wie bei TRAPPIST-1 und Kepler-90."] },
  },
  exoFamous: {
    en: { q: "How can a planet go round two stars?", steps: ["The two stars of Kepler-16 go round each other closely, once every 41 days.", "The planet is much farther out: a lap round both takes 229 days.", "From so far out the two stars pull at it almost like one single star in the middle.", "So it can go round both on a steady orbit, with two suns in its sky."] },
    de: { q: "Wie kann ein Planet um zwei Sterne kreisen?", steps: ["Die beiden Sterne von Kepler-16 laufen eng umeinander, alle 41 Tage einmal.", "Der Planet ist viel weiter draußen: Eine Runde um beide dauert 229 Tage.", "Aus dieser Entfernung ziehen die beiden Sterne an ihm fast wie ein einziger Stern in der Mitte.", "So kann er auf einer festen Bahn um beide kreisen, mit zwei Sonnen am Himmel."] },
  },
  habWhat: {
    en: { q: "Why is the Earth warmer than calculated?", steps: ["From its distance to the Sun alone, the Earth would be about -19 °C: all water frozen.", "But its air lets the sunlight in and holds back part of the warmth the ground gives off.", "So the Earth is about 15 °C on average (NASA), and its water is liquid.", "That is why the habitable zone is only a first choice: what a planet's air does, we usually do not know."] },
    de: { q: "Warum ist die Erde wärmer als berechnet?", steps: ["Nur nach ihrem Abstand zur Sonne hätte die Erde etwa -19 °C: alles Wasser gefroren.", "Aber ihre Luft lässt das Sonnenlicht herein und hält einen Teil der Wärme zurück, die der Boden abgibt.", "Darum hat die Erde im Mittel etwa 15 °C (NASA), und ihr Wasser ist flüssig.", "Deshalb ist die bewohnbare Zone nur eine erste Auswahl: Was die Luft eines Planeten tut, wissen wir meist nicht."] },
  },
  habZone: {
    en: { q: "Why is the zone of a red dwarf so close?", steps: ["A red dwarf is small and cool: TRAPPIST-1 has 12 % of the Sun's radius and about 2,570 K instead of 5,772 K.", "So it gives off far less light and warmth.", "A planet has to be much closer to get as warm as the Earth.", "Round TRAPPIST-1 the zone ends at about 0.05 AU, round the Sun only at about 2 AU (calculated as in the map)."] },
    de: { q: "Warum liegt die Zone eines Roten Zwergs so nah?", steps: ["Ein Roter Zwerg ist klein und kühl: TRAPPIST-1 hat 12 % des Sonnenradius und etwa 2.570 K statt 5.772 K.", "Darum gibt er viel weniger Licht und Wärme ab.", "Ein Planet muss viel näher heran, um so warm zu werden wie die Erde.", "Um TRAPPIST-1 endet die Zone bei etwa 0,05 AE, um die Sonne erst bei etwa 2 AE (berechnet wie in der Karte)."] },
  },
  habWater: {
    en: { q: "Why liquid water of all things?", steps: ["In liquid water many substances dissolve and can meet and react.", "So it is the place where the chemistry of life happens.", "Ice holds everything tight, steam lets it fly apart.", "That is why the search for life is first a search for liquid water, on the surface or under ice as on Europa and Enceladus."] },
    de: { q: "Warum gerade flüssiges Wasser?", steps: ["In flüssigem Wasser lösen sich viele Stoffe, sie können sich treffen und miteinander reagieren.", "Darum ist es der Ort, an dem die Chemie des Lebens abläuft.", "Eis hält alles fest, Dampf lässt es auseinanderfliegen.", "Deshalb ist die Suche nach Leben zuerst eine Suche nach flüssigem Wasser, an der Oberfläche oder unter Eis wie auf Europa und Enceladus."] },
  },
  habAtmos: {
    en: { q: "Why is Venus hotter than Mercury?", steps: ["Venus is almost twice as far from the Sun as Mercury.", "Without air it would be only about 26 °C (calculated as in the map).", "But its thick air of carbon dioxide, 92 times the pressure on Earth, traps the heat: the more it warms, the more it holds.", "So its surface is about 464 °C (NASA), hotter than any other planet."] },
    de: { q: "Warum ist die Venus heißer als Merkur?", steps: ["Die Venus ist fast doppelt so weit von der Sonne entfernt wie Merkur.", "Ohne Luft hätte sie nur etwa 26 °C (berechnet wie in der Karte).", "Aber ihre dichte Luft aus Kohlendioxid, mit dem 92-fachen Druck der Erde, hält die Wärme fest: Je wärmer sie wird, desto mehr hält sie zurück.", "Darum ist ihre Oberfläche etwa 464 °C heiß (NASA), heißer als jeder andere Planet."] },
  },
  habIngredients: {
    en: { q: "Why are organic molecules no proof of life?", steps: ["Organic molecules are compounds of carbon, the building blocks of all life we know.", "But they can also form without life, through chemistry alone.", "So finding them only says: the building blocks were there.", "Curiosity's find shows that the old lake in Gale Crater had what life needs (NASA). Whether there was life is open."] },
    de: { q: "Warum sind organische Moleküle kein Beweis für Leben?", steps: ["Organische Moleküle sind Verbindungen des Kohlenstoffs, die Bausteine allen Lebens, das wir kennen.", "Aber sie können auch ohne Leben entstehen, durch Chemie allein.", "Ihr Fund sagt also nur: Die Bausteine waren da.", "Der Fund von Curiosity zeigt, dass der alte See im Gale-Krater alles hatte, was Leben braucht (NASA). Ob es dort Leben gab, ist offen."] },
  },
  habExtreme: {
    en: { q: "How can life live without sunlight?", steps: ["Plants get their energy from sunlight. But at the deep-sea vents it is dark.", "There, hot water brings chemicals out of the ground.", "Bacteria get their energy from chemical reactions with them: chemosynthesis (NOAA).", "Whole communities live from these bacteria. That gives hope that life could also exist in dark oceans under ice, as on Europa."] },
    de: { q: "Wie kann Leben ohne Sonnenlicht leben?", steps: ["Pflanzen gewinnen ihre Energie aus Sonnenlicht. Aber an den Tiefseequellen ist es dunkel.", "Dort bringt heißes Wasser chemische Stoffe aus dem Boden.", "Bakterien gewinnen Energie aus chemischen Reaktionen mit ihnen: Chemosynthese (NOAA).", "Ganze Lebensgemeinschaften leben von diesen Bakterien. Das macht Hoffnung, dass es Leben auch in dunklen Ozeanen unter Eis geben könnte, wie auf Europa."] },
  },
  habLife: {
    en: { q: "How can a telescope see the air of a planet?", steps: ["When a planet passes in front of its star, a little starlight shines through its air.", "Each gas swallows certain colours of the light.", "The James Webb telescope splits the light into its colours and looks for the missing ones.", "So it can find which gases are there. Oxygen, carbon dioxide and methane together would be a strong hint of possible life."] },
    de: { q: "Wie kann ein Teleskop die Luft eines Planeten sehen?", steps: ["Zieht ein Planet vor seinem Stern vorbei, scheint ein wenig Sternenlicht durch seine Luft.", "Jedes Gas schluckt bestimmte Farben des Lichts.", "Das James-Webb-Teleskop zerlegt das Licht in seine Farben und sucht die fehlenden.", "So kann es herausfinden, welche Gase da sind. Sauerstoff, Kohlendioxid und Methan zusammen wären ein starker Hinweis auf mögliches Leben."] },
  },
  zodWhat: {
    en: { q: "Why do stars far apart look like one figure?", steps: ["We see the sky like a dome: every star only as a point in a direction, without its distance.", "Two stars in almost the same direction look close together, even if one is ten times as far away.", "People joined bright stars of similar direction with imagined lines and gave them names.", "In Taurus the stars of the figure are 46 to 484 light years from us (Hipparcos): a figure only from here."] },
    de: { q: "Warum sehen weit entfernte Sterne aus wie eine Figur?", steps: ["Wir sehen den Himmel wie eine Kuppel: jeden Stern nur als Punkt in einer Richtung, ohne seine Entfernung.", "Zwei Sterne in fast derselben Richtung wirken nah beieinander, auch wenn einer zehnmal so weit weg ist.", "Menschen haben helle Sterne ähnlicher Richtung mit gedachten Linien verbunden und ihnen Namen gegeben.", "Im Stier sind die Sterne der Figur 46 bis 484 Lichtjahre von uns entfernt (Hipparcos): eine Figur nur von hier aus."] },
  },
  zodPath: {
    en: { q: "Why does the Sun seem to move through the constellations?", steps: ["The Earth goes round the Sun once a year.", "From the Earth we see the Sun in front of the far stars, always in a different direction.", "After a year the Earth is back where it started, and so is the Sun in front of the same stars.", "On its way the Sun crosses 13 constellations by the IAU boundaries, Ophiuchus among them."] },
    de: { q: "Warum scheint die Sonne durch die Sternbilder zu wandern?", steps: ["Die Erde läuft in einem Jahr einmal um die Sonne.", "Von der Erde aus sehen wir die Sonne vor den fernen Sternen, immer in einer anderen Richtung.", "Nach einem Jahr ist die Erde wieder am Anfang, und die Sonne steht wieder vor denselben Sternen.", "Auf ihrem Weg zieht die Sonne nach den IAU-Grenzen durch 13 Sternbilder, darunter der Schlangenträger."] },
  },
  zodShift: {
    en: { q: "Why does your sign not match the constellation?", steps: ["The signs count the Sun's path from the start of spring, in twelve pieces of 30 degrees each.", "The Earth's axis wobbles like a spinning top, once in about 25,800 years (NASA).", "With it the start of spring moves slowly along the stars, and the signs move with it.", "Since the signs were fixed they have moved by about 24 degrees, almost a whole sign. That is why the Sun usually stands in another constellation than your sign is called."] },
    de: { q: "Warum passt dein Sternzeichen nicht zum Sternbild?", steps: ["Die Sternzeichen zählen den Weg der Sonne vom Frühlingsanfang an, in zwölf Stücken von je 30 Grad.", "Die Erdachse taumelt wie ein Kreisel, einmal in etwa 25.800 Jahren (NASA).", "Mit ihr wandert der Frühlingsanfang langsam an den Sternen entlang, und die Sternzeichen wandern mit.", "Seit die Zeichen festgelegt wurden, haben sie sich um etwa 24 Grad verschoben, fast ein ganzes Zeichen. Darum steht die Sonne meist vor einem anderen Sternbild, als dein Sternzeichen heißt."] },
  },
  zodScience: {
    en: { q: "What makes astronomy a science?", steps: ["A science makes statements that can be checked: with measurements anyone can repeat.", "If the measurements say otherwise, the statement is changed or dropped.", "That the Sun stands in front of Ophiuchus on 1 December anyone can check in the sky.", "The claims of astrology about people, after NASA, do not rest on scientific evidence."] },
    de: { q: "Was macht die Astronomie zur Wissenschaft?", steps: ["Eine Wissenschaft macht Aussagen, die man prüfen kann: mit Messungen, die jeder wiederholen kann.", "Sagen die Messungen etwas anderes, wird die Aussage geändert oder verworfen.", "Dass die Sonne am 1. Dezember vor dem Schlangenträger steht, kann jeder am Himmel nachprüfen.", "Die Aussagen der Astrologie über Menschen beruhen laut NASA nicht auf wissenschaftlichen Belegen."] },
  },
  zodLight: {
    en: { q: "Why do we look into the past?", steps: ["Light is fast, but it needs time: one year for one light year.", "The light of a star 46 light years away has been on its way for 46 years.", "So we see the star as it was when the light set off, not as it is now.", "In one constellation the stars are at different distances: one look shows many different times."] },
    de: { q: "Warum schauen wir in die Vergangenheit?", steps: ["Licht ist schnell, aber es braucht Zeit: ein Jahr für ein Lichtjahr.", "Das Licht eines Sterns, der 46 Lichtjahre entfernt ist, war 46 Jahre unterwegs.", "Darum sehen wir den Stern, wie er war, als das Licht losflog, nicht wie er jetzt ist.", "In einem Sternbild sind die Sterne verschieden weit weg: Ein Blick zeigt viele verschiedene Zeiten."] },
  },
  zodSide: {
    en: { q: "Why does the figure fall apart from the side?", steps: ["From the Earth we see only directions: the stars of a figure seem to lie on one plane.", "In truth they are at very different depths, some near, some far (NASA).", "From the side the depth becomes visible: the stars move far apart.", "So a constellation is no group of stars that belong together, but a picture from one place: ours."] },
    de: { q: "Warum fällt die Figur von der Seite auseinander?", steps: ["Von der Erde aus sehen wir nur Richtungen: Die Sterne einer Figur scheinen auf einer Fläche zu liegen.", "In Wirklichkeit liegen sie verschieden tief, manche nah, manche fern (NASA).", "Von der Seite wird die Tiefe sichtbar: Die Sterne rücken weit auseinander.", "Ein Sternbild ist also keine Gruppe, die zusammengehört, sondern ein Bild von einem Ort aus: unserem."] },
  },
  zodCards: {
    en: { q: "Why do flashcards help you remember?", steps: ["First you try to remember, then you check: that strengthens what you know.", "What you do not know yet comes back at the end of the round.", "So you practise most what is still hard.", "After a few rounds you recognise the twelve figures of the zodiac in the sky."] },
    de: { q: "Warum helfen Karteikarten beim Merken?", steps: ["Erst versuchst du dich zu erinnern, dann prüfst du: Das festigt, was du weißt.", "Was du noch nicht kannst, kommt am Ende der Runde noch einmal.", "So übst du am meisten, was noch schwer ist.", "Nach ein paar Runden erkennst du die zwölf Figuren des Tierkreises am Himmel."] },
  },
  nameLetters: {
    en: { q: "Why is the first planet called b and not a?", steps: ["A planet system has a star and its planets: they share one name.", "The star itself counts as the unspoken A (NASA).", "So the first planet found gets the next letter: b, then c, d, e.", "The letter tells the order of discovery: 55 Cancri e is the innermost, but was found after b (1996) and d (2002)."] },
    de: { q: "Warum heißt der erste Planet b und nicht a?", steps: ["Ein Planetensystem hat einen Stern und seine Planeten: Sie teilen sich einen Namen.", "Der Stern selbst zählt als ungenanntes A (NASA).", "Darum bekommt der erste gefundene Planet den nächsten Buchstaben: b, dann c, d, e.", "Der Buchstabe nennt die Reihenfolge der Entdeckung: 55 Cancri e ist der innerste, wurde aber nach b (1996) und d (2002) gefunden."] },
  },
  nameStars: {
    en: { q: "Why do stars and planets get different letters?", steps: ["Many stars have companions: two, three or more stars that belong together.", "Each of them can have its own planets.", "Capital letters name the stars, small letters the planets (NASA).", "So 16 Cyg B b reads: the planet b of the star B of the system 16 Cygni."] },
    de: { q: "Warum bekommen Sterne und Planeten verschiedene Buchstaben?", steps: ["Viele Sterne haben Begleiter: zwei, drei oder mehr Sterne, die zusammengehören.", "Jeder von ihnen kann eigene Planeten haben.", "Große Buchstaben nennen die Sterne, kleine die Planeten (NASA).", "So liest sich 16 Cyg B b: der Planet b des Sterns B im System 16 Cygni."] },
  },
  nameGreek: {
    en: { q: "Why is alpha not always the brightest star?", steps: ["The Greek letters are old: much older than exact measurements of brightness.", "So they do not always follow the brightness that is measured today.", "Today's measurements (Hipparcos) show: in Orion Rigel (β) is brighter than Betelgeuse (α), in Gemini Pollux (β) brighter than Castor (α).", "The letters stayed anyway: a name is easier to keep than to change."] },
    de: { q: "Warum ist Alpha nicht immer der hellste Stern?", steps: ["Die griechischen Buchstaben sind alt: viel älter als genaue Messungen der Helligkeit.", "Darum folgen sie nicht immer der Helligkeit, die man heute misst.", "Heutige Messungen (Hipparcos) zeigen: Im Orion ist Rigel (β) heller als Beteigeuze (α), in den Zwillingen Pollux (β) heller als Castor (α).", "Die Buchstaben blieben trotzdem: Ein Name ist leichter zu behalten als zu ändern."] },
  },
  nameCatalog: {
    en: { q: "Why do most stars only have a number?", steps: ["Telescopes see millions of stars, far too many for names.", "Catalogues list them with a number: HD, HIP, GJ and many more.", "Surveys like Kepler or TESS give each star they watch their own number.", "So the name of a planet often tells which telescope found it: Kepler alone 2,743 planets of the table."] },
    de: { q: "Warum haben die meisten Sterne nur eine Nummer?", steps: ["Teleskope sehen Millionen Sterne, viel zu viele für Namen.", "Kataloge führen sie mit einer Nummer: HD, HIP, GJ und viele mehr.", "Durchmusterungen wie Kepler oder TESS geben jedem Stern, den sie beobachten, eine eigene Nummer.", "Darum verrät der Name eines Planeten oft, welches Teleskop ihn fand: Kepler allein 2.743 Planeten der Tabelle."] },
  },
  nameStories: {
    en: { q: "Why can no one buy the name of a star?", steps: ["Names in astronomy must be the same for everyone, all over the world.", "That is why one body decides on them: the International Astronomical Union (IAU).", "The IAU sells no names and distances itself from such offers.", "Proper names like Dimidium come from public contests of the IAU and stand beside the scientific names."] },
    de: { q: "Warum kann niemand den Namen eines Sterns kaufen?", steps: ["Namen in der Astronomie müssen für alle gleich sein, auf der ganzen Welt.", "Darum entscheidet eine Stelle darüber: die Internationale Astronomische Union (IAU).", "Die IAU verkauft keine Namen und distanziert sich von solchen Angeboten.", "Eigennamen wie Dimidium kommen aus öffentlichen Wettbewerben der IAU und stehen neben den wissenschaftlichen Namen."] },
  },
  starWhat: {
    en: { q: "Why does a star not collapse?", steps: ["A star is a huge ball of gas: its own gravity pulls everything inwards (NASA).", "In the core the gas is pressed so hard and gets so hot that hydrogen nuclei fuse to helium.", "This fusion releases energy: it heats the gas, and hot gas presses outwards.", "Gravity inwards, pressure outwards: as long as both are equal, the star stays the same size and shines, like the Sun for about 4.6 billion years."] },
    de: { q: "Warum fällt ein Stern nicht in sich zusammen?", steps: ["Ein Stern ist eine riesige Kugel aus Gas: Seine eigene Schwerkraft zieht alles nach innen (NASA).", "Im Kern wird das Gas so stark gepresst und so heiß, dass Wasserstoffkerne zu Helium verschmelzen.", "Diese Fusion setzt Energie frei: Sie heizt das Gas, und heißes Gas drückt nach außen.", "Schwerkraft nach innen, Druck nach außen: Solange beide gleich sind, bleibt der Stern gleich groß und leuchtet, wie die Sonne seit etwa 4,6 Milliarden Jahren."] },
  },
  starColor: {
    en: { q: "Why are hot stars blue and cool stars red?", steps: ["Everything hot glows, like the wire of a toaster or iron in a forge.", "The hotter it is, the shorter the wavelength at which it glows most (Wien's law).", "Short waves look blue to us, long waves red.", "So the Sun, at about 5,800 K, shines most at about 500 nm; TRAPPIST-1, at 2,566 K, most in the infrared, and we see it red."] },
    de: { q: "Warum sind heiße Sterne blau und kühle rot?", steps: ["Alles Heiße glüht, wie der Draht eines Toasters oder Eisen in der Schmiede.", "Je heißer es ist, desto kürzer die Wellenlänge, bei der es am stärksten glüht (Wiensches Gesetz).", "Kurze Wellen sehen für uns blau aus, lange rot.", "Darum leuchtet die Sonne mit etwa 5.800 K am stärksten bei etwa 500 nm; TRAPPIST-1 mit 2.566 K am stärksten im Infrarot, und wir sehen ihn rot."] },
  },
  starClass: {
    en: { q: "How do you know a star's class?", steps: ["The class depends on the temperature of the star's surface.", "The letters go from hot to cool: O, B, A, F, G, K, M.", "The colour fits: O and B stars look blue, M stars red.", "In the table of this map most stars with planets are G, K or M: 585, 453 and 364; there is no O star."] },
    de: { q: "Woran erkennt man die Klasse eines Sterns?", steps: ["Die Klasse hängt an der Temperatur der Oberfläche des Sterns.", "Die Buchstaben gehen von heiß nach kühl: O, B, A, F, G, K, M.", "Die Farbe passt dazu: O- und B-Sterne sehen blau aus, M-Sterne rot.", "In der Tabelle dieser Karte sind die meisten Sterne mit Planeten G, K oder M: 585, 453 und 364; ein O-Stern ist nicht dabei."] },
  },
  starSize: {
    en: { q: "Why are red dwarfs the most common stars?", steps: ["Red dwarfs are born in much greater numbers than more massive stars (NASA).", "They use their fuel very slowly: lower-mass stars burn longer and dimmer (NASA).", "So almost all red dwarfs ever born are still shining today.", "Both together: about three quarters of the stars of the Milky Way are red dwarfs (NASA: 73 % on one page, 75 % on another)."] },
    de: { q: "Warum sind rote Zwerge die häufigsten Sterne?", steps: ["Rote Zwerge entstehen viel häufiger als massereichere Sterne (NASA).", "Sie verbrauchen ihren Brennstoff sehr langsam: Sterne mit wenig Masse leuchten länger und schwächer (NASA).", "Darum leuchten fast alle roten Zwerge, die je entstanden sind, noch heute.", "Beides zusammen: Etwa drei Viertel der Sterne der Milchstraße sind rote Zwerge (NASA: 73 % auf einer Seite, 75 % auf einer anderen)."] },
  },
  starHosts: {
    en: { q: "Why does the kind of star matter for life?", steps: ["A planet needs a star that shines for a long time, so that life has time.", "Massive stars use their fuel faster; some live only a few million years (NASA).", "Red dwarfs live longest, but their zone is very close: planets there can dry out (NASA).", "Orange dwarfs (class K) lie in between: NASA counts them as better for higher life."] },
    de: { q: "Warum ist die Art des Sterns wichtig für Leben?", steps: ["Ein Planet braucht einen Stern, der lange leuchtet, damit Leben Zeit hat.", "Massereiche Sterne verbrauchen ihren Brennstoff schneller; manche leben nur wenige Millionen Jahre (NASA).", "Rote Zwerge leben am längsten, aber ihre Zone liegt sehr nah: Planeten dort können austrocknen (NASA).", "Orange Zwerge (Klasse K) liegen dazwischen: Die NASA zählt sie zu den besseren für höheres Leben."] },
  },
  birthCloud: {
    en: { q: "Why are stars born in cold clouds?", steps: ["Gas particles are always moving: the warmer, the faster.", "Gravity pulls them together, the movement drives them apart.", "In cold clouds the particles are slow, so gravity wins and the gas clumps (NASA).", "At some point gravity makes some clumps collapse: that is the start of a star."] },
    de: { q: "Warum entstehen Sterne in kalten Wolken?", steps: ["Gasteilchen bewegen sich ständig: je wärmer, desto schneller.", "Die Schwerkraft zieht sie zusammen, die Bewegung treibt sie auseinander.", "In kalten Wolken sind die Teilchen langsam: Die Schwerkraft gewinnt, das Gas ballt sich (NASA).", "Irgendwann bringt die Schwerkraft manche Klumpen zum Einstürzen: der Anfang eines Sterns."] },
  },
  birthProto: {
    en: { q: "Why does a collapsing clump get hot?", steps: ["When the clump collapses, its material falls inwards.", "The friction heats the material (NASA).", "The hotter and denser the core gets, the harder hydrogen nuclei are pressed together.", "After millions of years fusion starts: the protostar becomes a shining star."] },
    de: { q: "Warum wird ein einstürzender Klumpen heiß?", steps: ["Stürzt der Klumpen ein, fällt sein Material nach innen.", "Die Reibung heizt das Material auf (NASA).", "Je heißer und dichter der Kern wird, desto stärker werden Wasserstoffkerne zusammengepresst.", "Nach Millionen Jahren beginnt die Kernfusion: Aus dem Protostern wird ein leuchtender Stern."] },
  },
  birthDisk: {
    en: { q: "How do grains become planets?", steps: ["A young star is surrounded by a disk of gas and dust, left over from its birth.", "Solid grains of rock and ice in the disk collide and stick together (NASA).", "The bigger a body grows, the more it gathers.", "So planets grow: PDS 70 b and c are two planets that are still forming (ESO)."] },
    de: { q: "Wie werden aus Körnchen Planeten?", steps: ["Ein junger Stern ist von einer Scheibe aus Gas und Staub umgeben, übrig von seiner Geburt.", "Feste Körnchen aus Gestein und Eis stoßen in der Scheibe zusammen und verschmelzen (NASA).", "Je größer ein Körper wird, desto mehr sammelt er ein.", "So wachsen Planeten: PDS 70 b und c sind zwei Planeten, die noch entstehen (ESO)."] },
  },
  birthCluster: {
    en: { q: "Why are stars born in groups?", steps: ["A molecular cloud is huge: it holds enough gas for many stars.", "Not one clump forms in it, but many.", "Each clump that collapses can become a star, all at about the same time.", "So stars are often born together, as a star cluster, like the Pleiades in Taurus (NASA)."] },
    de: { q: "Warum entstehen Sterne in Gruppen?", steps: ["Eine Molekülwolke ist riesig: Sie enthält Gas für viele Sterne.", "In ihr bildet sich nicht ein Klumpen, sondern viele.", "Jeder Klumpen, der einstürzt, kann ein Stern werden, alle etwa zur selben Zeit.", "Darum entstehen Sterne oft zusammen, als Sternhaufen, wie die Plejaden im Stier (NASA)."] },
  },
  birthSun: {
    en: { q: "Why do the Sun and the Earth have the same age, roughly?", steps: ["About 4.6 billion years ago a huge turning cloud of gas and dust collapsed: the solar nebula (NASA).", "Most of it went into the middle: the Sun.", "From much of the rest the planets formed, the Earth too (NASA).", "So the Sun and its planets come from the same cloud and were born at nearly the same time."] },
    de: { q: "Warum sind Sonne und Erde ungefähr gleich alt?", steps: ["Vor etwa 4,6 Milliarden Jahren stürzte eine riesige, sich drehende Wolke aus Gas und Staub ein: der Sonnennebel (NASA).", "Das meiste davon kam in die Mitte: die Sonne.", "Aus einem Großteil des Rests entstanden die Planeten, auch die Erde (NASA).", "Darum stammen Sonne und Planeten aus derselben Wolke und entstanden fast zur selben Zeit."] },
  },
  lifeMain: {
    en: { q: "Why do most stars sit on one band?", steps: ["On the main sequence a star fuses hydrogen to helium evenly in its core (NASA).", "In the diagram of the table the main sequence runs from hot, bright stars to cool, faint ones.", "This is the longest phase of a star's life, so we catch most stars in it: about 90 % (NASA).", "In the diagram they form the band; giants and white dwarfs are stars before or after their main sequence time is over."] },
    de: { q: "Warum liegen die meisten Sterne auf einem Band?", steps: ["Auf der Hauptreihe verschmilzt ein Stern in seinem Kern gleichmäßig Wasserstoff zu Helium (NASA).", "Im Bild der Tabelle zieht sich die Hauptreihe von heißen, hellen Sternen zu kühlen, schwachen.", "Es ist die längste Phase im Leben eines Sterns, darum treffen wir die meisten Sterne in ihr an: rund 90 % (NASA).", "Im Bild bilden sie das Band; Riesen und Weiße Zwerge sind Sterne, deren Hauptreihenzeit vorbei ist."] },
  },
  lifeMass: {
    en: { q: "Why do heavy stars live shorter?", steps: ["A heavier star has more fuel, but it uses it much faster (NASA).", "Lower-mass stars burn longer, dimmer and cooler than very massive ones (NASA).", "So the heaviest stars live only a few million years.", "Light stars like Proxima Centauri are thrifty: some will shine for trillions of years (NASA)."] },
    de: { q: "Warum leben schwere Sterne kürzer?", steps: ["Ein schwererer Stern hat mehr Brennstoff, aber er verbraucht ihn viel schneller (NASA).", "Sterne mit wenig Masse brennen länger, schwächer und kühler als sehr massereiche (NASA).", "Darum leben die schwersten Sterne nur wenige Millionen Jahre.", "Leichte Sterne wie Proxima Centauri sind sparsam: Manche werden Billionen Jahre leuchten (NASA)."] },
  },
  lifeGiant: {
    en: { q: "Why does a star swell when its fuel runs out?", steps: ["Fusion in the core produces the pressure that holds the star against gravity.", "When the hydrogen in the core runs out, this pressure fails: the core begins to collapse (NASA).", "The star swells slowly: the result is a red giant (NASA).", "It glows red: so its surface is cooler than the Sun's, as you learned in the path about stars."] },
    de: { q: "Warum bläht sich ein Stern auf, wenn sein Brennstoff ausgeht?", steps: ["Die Fusion im Kern erzeugt den Druck, der den Stern gegen die Schwerkraft hält.", "Geht im Kern der Wasserstoff aus, fehlt dieser Druck: Der Kern beginnt einzustürzen (NASA).", "Der Stern bläht sich langsam auf: Das Ergebnis ist ein Roter Riese (NASA).", "Er leuchtet rot: Seine Oberfläche ist also kühler als die der Sonne, wie im Pfad über Sterne."] },
  },
  lifeWhite: {
    en: { q: "Why is a white dwarf so heavy and so small?", steps: ["A red giant pushes off its whole outer layer; it becomes a planetary nebula (NASA).", "Only the core is left; WD 1856+534, for example, has about half the mass of the Sun (NASA table).", "All that mass is pressed together to about the size of the Earth (NASA).", "So its matter is extremely dense: a teaspoon would weigh more than a pickup truck (NASA)."] },
    de: { q: "Warum ist ein Weißer Zwerg so schwer und so klein?", steps: ["Ein Roter Riese stößt seine ganze äußere Hülle ab; sie wird zu einem planetarischen Nebel (NASA).", "Übrig bleibt nur der Kern; WD 1856+534 zum Beispiel hat etwa eine halbe Sonnenmasse (NASA-Tabelle).", "All diese Masse ist auf etwa die Größe der Erde zusammengepresst (NASA).", "Darum ist sein Material extrem dicht: Ein Teelöffel wöge mehr als ein Pick-up (NASA)."] },
  },
  lifeNova: {
    en: { q: "Why are we made of stardust?", steps: ["Many elements, like the oxygen we breathe, are made in stars.", "Stars fuse light elements into heavier ones in their core: carbon into oxygen, neon and magnesium.", "Heavy stars explode at the end as supernovae and scatter these elements into space.", "From such material new stars and planets form, the Earth too: so we are made of elements from stars (NASA)."] },
    de: { q: "Warum bestehen wir aus Sternenstaub?", steps: ["Viele Elemente, wie der Sauerstoff, den wir atmen, entstehen in Sternen.", "Sterne verschmelzen in ihrem Kern leichte Elemente zu schwereren: Kohlenstoff zu Sauerstoff, Neon und Magnesium.", "Schwere Sterne explodieren am Ende als Supernova und verstreuen diese Elemente im All.", "Aus solchem Material entstehen neue Sterne und Planeten, auch die Erde: Darum bestehen wir aus Elementen aus Sternen (NASA)."] },
  },
  nsWhat: {
    en: { q: "Why is a neutron star so dense?", steps: ["When a massive star runs out of fuel, nothing holds its core up any more (NASA).", "The core collapses under its own gravity.", "More mass than the Sun ends up in a ball only about 20 km across (NASA).", "So much mass in so little space: a sugar cube of it would weigh about 1 trillion kg (NASA)."] },
    de: { q: "Warum ist ein Neutronenstern so dicht?", steps: ["Geht einem massereichen Stern der Brennstoff aus, hält nichts mehr seinen Kern (NASA).", "Der Kern stürzt unter seiner eigenen Schwerkraft zusammen.", "Mehr Masse als die Sonne landet in einer Kugel von nur etwa 20 km (NASA).", "So viel Masse auf so wenig Raum: Ein Würfelzucker davon wöge etwa 1 Billion Kilogramm (NASA)."] },
  },
  nsPulsar: {
    en: { q: "Why does a pulsar blink?", steps: ["A pulsar is a turning neutron star that sends out beams of radiation (NASA).", "The beams turn with the star, like the light of a lighthouse.", "Each time a beam sweeps past the Earth, we see a pulse.", "So the pulses come very regularly, every few milliseconds to seconds (NASA)."] },
    de: { q: "Warum blinkt ein Pulsar?", steps: ["Ein Pulsar ist ein sich drehender Neutronenstern, der Strahlung aussendet (NASA).", "Die Strahlen drehen sich mit dem Stern, wie das Licht eines Leuchtturms.", "Jedes Mal, wenn ein Strahl an der Erde vorbeistreicht, sehen wir einen Puls.", "Darum kommen die Pulse sehr regelmäßig, alle paar Millisekunden bis Sekunden (NASA)."] },
  },
  bhWhat: {
    en: { q: "Why does nothing escape from a black hole?", steps: ["To escape from a body, you must be fast enough: from the Sun's surface about 620 km/s (worked out).", "The smaller a body is for its mass, the faster you must be.", "If the Sun were pressed to about 3 km, you would have to be faster than light: impossible (worked out).", "That is a black hole: its gravity is so strong that not even light escapes (NASA). Further away it pulls no harder than any other body of the same mass."] },
    de: { q: "Warum entkommt einem Schwarzen Loch nichts?", steps: ["Um einem Körper zu entkommen, muss man schnell genug sein: von der Oberfläche der Sonne etwa 620 km/s (berechnet).", "Je kleiner ein Körper für seine Masse ist, desto schneller muss man sein.", "Wäre die Sonne auf etwa 3 km zusammengepresst, müsste man schneller als das Licht sein: unmöglich (berechnet).", "Das ist ein Schwarzes Loch: Seine Schwerkraft ist so stark, dass nicht einmal Licht entkommt (NASA). Weiter weg zieht es nicht stärker als jeder andere Körper gleicher Masse."] },
  },
  bhCenter: {
    en: { q: "How do we know that Sagittarius A* is there?", steps: ["We cannot see a black hole itself: no light comes out of it.", "But astronomers measured for 30 years how stars near the centre go round something invisible, compact and very massive (ESO).", "From their paths its mass follows: about 4 million Sun masses (ESO).", "In 2022 the image of the Event Horizon Telescope showed it directly: the shadow of a black hole (ESO)."] },
    de: { q: "Woher wissen wir, dass Sagittarius A* da ist?", steps: ["Ein Schwarzes Loch selbst kann man nicht sehen: Kein Licht kommt heraus.", "Aber Astronomen maßen 30 Jahre lang, wie Sterne nahe dem Zentrum um etwas Unsichtbares, Kompaktes und sehr Massereiches kreisen (ESO).", "Aus ihren Bahnen folgt seine Masse: etwa 4 Millionen Sonnenmassen (ESO).", "2022 zeigte das Bild des Event Horizon Telescope es direkt: den Schatten eines Schwarzen Lochs (ESO)."] },
  },
  bhImage: {
    en: { q: "Why does the image show a ring?", steps: ["The black hole itself is dark: no light comes out.", "Around it, gas glows.", "Its light is bent by the powerful gravity of the black hole, and some is captured (ESO).", "So we see a ring round a dark centre, the shadow, as in the images of M87* (2019) and Sagittarius A* (2022)."] },
    de: { q: "Warum zeigt das Bild einen Ring?", steps: ["Das Schwarze Loch selbst ist dunkel: Kein Licht kommt heraus.", "Um es herum leuchtet Gas.", "Sein Licht wird von der starken Schwerkraft des Schwarzen Lochs gebogen und zum Teil eingefangen (ESO).", "Darum sehen wir einen Ring um eine dunkle Mitte, den Schatten, wie auf den Bildern von M87* (2019) und Sagittarius A* (2022)."] },
  },
  nebWhat: {
    en: { q: "Why are there two kinds of nebulae?", steps: ["A nebula is a huge cloud of dust and gas in space (NASA).", "Stars are born from such clouds: where they clump, new stars form, as in the Orion Nebula.", "At their end stars give gas and dust back: as a planetary nebula or after a supernova.", "So nebulae stand at both ends of a star's life: at its birth and at its end."] },
    de: { q: "Warum gibt es zwei Arten von Nebeln?", steps: ["Ein Nebel ist eine riesige Wolke aus Staub und Gas im All (NASA).", "Aus solchen Wolken entstehen Sterne: Wo sie sich ballen, bilden sich neue Sterne, wie im Orionnebel.", "Am Ende geben Sterne Gas und Staub zurück: als planetarischer Nebel oder nach einer Supernova.", "Darum stehen Nebel an beiden Enden eines Sternlebens: bei der Geburt und am Ende."] },
  },
  nebPillars: {
    en: { q: "Why do we see the Pillars as they were long ago?", steps: ["Light needs one year for one light year.", "The Eagle Nebula is 6,500 (ESA) or 7,000 (NASA) light years away.", "So the light in Webb's image set off about 6,500 to 7,000 years ago.", "We see the Pillars as they were then, not as they are today."] },
    de: { q: "Warum sehen wir die Säulen, wie sie vor langer Zeit waren?", steps: ["Licht braucht ein Jahr für ein Lichtjahr.", "Der Adlernebel ist 6.500 (ESA) oder 7.000 (NASA) Lichtjahre entfernt.", "Das Licht in Webbs Bild flog also vor etwa 6.500 bis 7.000 Jahren los.", "Wir sehen die Säulen so, wie sie damals waren, nicht wie heute."] },
  },
  nebDark: {
    en: { q: "Why are some nebulae dark?", steps: ["Not every cloud of gas and dust glows.", "Dust blocks the light of what lies behind it.", "If a dense cloud stands in front of glowing gas or stars, we see its dark shape.", "The Horsehead in Orion is such a dark nebula, about 1,300 light years away (ESA/Hubble)."] },
    de: { q: "Warum sind manche Nebel dunkel?", steps: ["Nicht jede Wolke aus Gas und Staub leuchtet.", "Staub verdeckt das Licht von dem, was dahinter liegt.", "Steht eine dichte Wolke vor leuchtendem Gas oder Sternen, sehen wir ihre dunkle Form.", "Der Pferdekopf im Orion ist so ein Dunkelnebel, etwa 1.300 Lichtjahre entfernt (ESA/Hubble)."] },
  },
  nebRing: {
    en: { q: "Where does a planetary nebula come from?", steps: ["At its end a star like the Sun throws off its outer layers (NASA).", "They drift away on all sides and form a growing cloud: a planetary nebula.", "The core is left in the middle, a white dwarf.", "The best known is the Ring Nebula in Lyra, about 2,000 light years away (NASA); the Sun will end like this too."] },
    de: { q: "Woher kommt ein planetarischer Nebel?", steps: ["Am Ende stößt ein Stern wie die Sonne seine äußeren Schichten ab (NASA).", "Sie treiben nach allen Seiten davon und bilden eine wachsende Wolke: einen planetarischen Nebel.", "In der Mitte bleibt der Kern, ein Weißer Zwerg.", "Der bekannteste ist der Ringnebel in der Leier, etwa 2.000 Lichtjahre entfernt (NASA); so wird auch die Sonne enden."] },
  },
  nebCrab: {
    en: { q: "Why did the star explode long before 1054?", steps: ["The Crab Nebula is 6,500 light years away (NASA).", "The light of the explosion needed 6,500 years to reach the Earth.", "In 1054 it arrived, and Chinese astronomers saw a new “guest star”.", "So the star really exploded around 5,450 BC; we only saw it 6,500 years later."] },
    de: { q: "Warum explodierte der Stern lange vor 1054?", steps: ["Der Krebsnebel ist 6.500 Lichtjahre entfernt (NASA).", "Das Licht der Explosion brauchte 6.500 Jahre bis zur Erde.", "1054 kam es an, und chinesische Astronomen sahen einen neuen „Gaststern“.", "Der Stern explodierte also wirklich um 5.450 v. Chr.; wir sahen es erst 6.500 Jahre später."] },
  },
  mwWhat: {
    en: { q: "What does the Milky Way look like?", steps: ["The Milky Way is our galaxy: a huge group of stars, gas and dust.", "It is a barred spiral: a disk with spiral arms and a bar of stars in the middle (NASA).", "It is more than 100,000 light years across (NASA) and holds more than a hundred billion stars (ESA).", "The Sun is one of them and travels round the centre with all its planets (NASA)."] },
    de: { q: "Wie sieht die Milchstraße aus?", steps: ["Die Milchstraße ist unsere Galaxie: eine riesige Ansammlung aus Sternen, Gas und Staub.", "Sie ist eine Balkenspirale: eine Scheibe mit Spiralarmen und einem Balken aus Sternen in der Mitte (NASA).", "Sie ist mehr als 100.000 Lichtjahre groß (NASA) und enthält mehr als hundert Milliarden Sterne (ESA).", "Die Sonne ist einer davon und reist mit allen Planeten um die Mitte (NASA)."] },
  },
  mwArm: {
    en: { q: "How can we know where we are when we sit inside?", steps: ["We cannot fly out of the Milky Way to take a photo.", "But telescopes like Gaia measure the positions and distances of very many stars (ESA).", "From them a three-dimensional map of the Milky Way can be made (ESA).", "On it the Sun lies near the small Orion arm, about 26,000 light years from the centre (NASA)."] },
    de: { q: "Woher wissen wir, wo wir sind, wenn wir mittendrin sitzen?", steps: ["Wir können nicht aus der Milchstraße herausfliegen, um ein Foto zu machen.", "Aber Teleskope wie Gaia messen Orte und Entfernungen sehr vieler Sterne (ESA).", "Daraus lässt sich eine dreidimensionale Karte der Milchstraße erstellen (ESA).", "Auf ihr liegt die Sonne nahe dem kleinen Orionarm, etwa 26.000 Lichtjahre von der Mitte (NASA)."] },
  },
  mwOrbit: {
    en: { q: "Why does one lap take so long although the Sun is so fast?", steps: ["The Sun moves at 720,000 km/h on average (NASA).", "But its path round the centre is huge: about 2 × π × 26,000 light years.", "Worked out, one lap takes about 245 million years; NASA and ESA say 230 or 240 million.", "So since its birth the Sun has gone round only about 19 or 20 times."] },
    de: { q: "Warum dauert eine Runde so lange, obwohl die Sonne so schnell ist?", steps: ["Die Sonne bewegt sich im Mittel mit 720.000 km/h (NASA).", "Aber ihr Weg um die Mitte ist riesig: etwa 2 × π × 26.000 Lichtjahre.", "Berechnet dauert eine Runde etwa 245 Millionen Jahre; NASA und ESA nennen 230 oder 240 Millionen.", "Darum ist die Sonne seit ihrer Geburt erst etwa 19- oder 20-mal herumgekommen."] },
  },
  mwBand: {
    en: { q: "Why do we see the Milky Way as a band?", steps: ["The Sun lies inside the flat disk of the Milky Way.", "Looking along the disk, we look through very many stars: they melt into a pale band.", "Looking out of the disk, there are few stars in the way: the sky is darker there.", "So the band is the disk of our own galaxy, seen edge-on from inside (NASA)."] },
    de: { q: "Warum sehen wir die Milchstraße als Band?", steps: ["Die Sonne liegt in der flachen Scheibe der Milchstraße.", "Blicken wir entlang der Scheibe, schauen wir durch sehr viele Sterne: Sie verschmelzen zu einem blassen Band.", "Blicken wir aus der Scheibe heraus, liegen nur wenige Sterne im Weg: Dort ist der Himmel dunkler.", "Darum ist das Band die Scheibe unserer eigenen Galaxie, von innen von der Kante gesehen (NASA)."] },
  },
  mwGaia: {
    en: { q: "How does Gaia measure distances?", steps: ["Hold up a finger and look at it with one eye, then the other: it jumps against the background.", "Gaia does the same with the Earth's orbit: it looks at a star from different places of the orbit.", "Near stars shift a little against far ones; the smaller the shift, the farther the star.", "This shift is called parallax; Gaia measured the positions, parallaxes and motions of stars (ESA) and from them made its 3D map."] },
    de: { q: "Wie misst Gaia Entfernungen?", steps: ["Halt einen Finger hoch und schau ihn mit einem Auge an, dann mit dem anderen: Er springt vor dem Hintergrund.", "Gaia macht dasselbe mit der Erdbahn: Es schaut einen Stern von verschiedenen Orten der Bahn aus an.", "Nahe Sterne verschieben sich ein wenig gegen ferne; je kleiner die Verschiebung, desto weiter der Stern.", "Diese Verschiebung heißt Parallaxe; Gaia maß Orte, Parallaxen und Bewegungen von Sternen (ESA) und erstellte daraus seine 3D-Karte."] },
  },
  locGroup: {
    en: { q: "Why is the Milky Way not alone?", steps: ["The Milky Way is not alone in space: it has neighbours.", "The Milky Way belongs to a group of over 50 galaxies, the Local Group (NASA).", "Its biggest members are Andromeda, the Milky Way and the Triangulum Galaxy.", "The Triangulum Galaxy is about 3 million light years away, and sharp-eyed observers can still see it (NASA)."] },
    de: { q: "Warum ist die Milchstraße nicht allein?", steps: ["Die Milchstraße ist nicht allein im All: Sie hat Nachbarn.", "Die Milchstraße gehört zu einer Gruppe von über 50 Galaxien, der Lokalen Gruppe (NASA).", "Ihre größten Mitglieder sind Andromeda, die Milchstraße und die Dreiecksgalaxie.", "Die Dreiecksgalaxie ist etwa 3 Millionen Lichtjahre entfernt, und scharfäugige Beobachter sehen sie trotzdem (NASA)."] },
  },
  locMagellan: {
    en: { q: "What is a satellite galaxy?", steps: ["A moon travels round a planet; a small galaxy can belong to a big one in a similar way.", "The Large Magellanic Cloud is such a satellite galaxy of the Milky Way (ESA/Hubble).", "The Small Magellanic Cloud lies 200,000 light years away, in the constellation Tucana.", "In the 3D view you can look at Tucana and see where it lies."] },
    de: { q: "Was ist eine Satellitengalaxie?", steps: ["Ein Mond reist um einen Planeten; ähnlich kann eine kleine Galaxie zu einer großen gehören.", "Die Große Magellansche Wolke ist so eine Satellitengalaxie der Milchstraße (ESA/Hubble).", "Die Kleine Magellansche Wolke liegt 200.000 Lichtjahre entfernt im Sternbild Tukan.", "In der 3D-Ansicht kannst du dir den Tukan ansehen und sehen, wo sie liegt."] },
  },
  locAndromeda: {
    en: { q: "Why do we see Andromeda as it was long ago?", steps: ["Light needs time: one light year is the way light travels in one year.", "Andromeda is 2.5 million light years away (NASA).", "So the light we see today set off 2.5 million years ago.", "The farther we look into space, the farther we look into the past."] },
    de: { q: "Warum sehen wir Andromeda, wie sie vor langer Zeit war?", steps: ["Licht braucht Zeit: Ein Lichtjahr ist der Weg, den Licht in einem Jahr zurücklegt.", "Andromeda ist 2,5 Millionen Lichtjahre entfernt (NASA).", "Das Licht, das wir heute sehen, flog also vor 2,5 Millionen Jahren los.", "Je weiter wir ins All schauen, desto weiter schauen wir in die Vergangenheit."] },
  },
  locApproach: {
    en: { q: "Why do two galaxies come nearer at all?", steps: ["Gravity pulls masses towards each other, also whole galaxies.", "Andromeda moves towards the Milky Way at about 400,000 km/h (NASA).", "In 2012 NASA used Hubble data to forecast a head-on collision in about 4 billion years.", "After about 6 billion years the two would have merged into one galaxy (forecast 2012)."] },
    de: { q: "Warum kommen sich zwei Galaxien überhaupt näher?", steps: ["Die Schwerkraft zieht Massen zueinander, auch ganze Galaxien.", "Andromeda bewegt sich mit etwa 400.000 km/h auf die Milchstraße zu (NASA).", "2012 sagte die NASA mit Hubble-Daten einen Frontalzusammenstoß in etwa 4 Milliarden Jahren voraus.", "Nach etwa 6 Milliarden Jahren wären die beiden zu einer Galaxie verschmolzen (Vorhersage 2012)."] },
  },
  locFuture: {
    en: { q: "Why can a forecast change?", steps: ["A forecast is only as good as the measurements it is built on.", "In 2025 a team led by Till Sawala looked again, with data from Hubble and ESA's Gaia.", "With these measurements the chance of a collision in the next 10 billion years is only 50:50 (ESA/Hubble).", "That is how science works: a forecast holds as long as the data support it."] },
    de: { q: "Warum kann sich eine Vorhersage ändern?", steps: ["Eine Vorhersage ist nur so gut wie die Messungen, auf denen sie beruht.", "2025 sah ein Team um Till Sawala noch einmal hin, mit Daten von Hubble und Gaia der ESA.", "Mit diesen Messungen liegt die Chance auf einen Zusammenstoß in den nächsten 10 Milliarden Jahren nur bei 50 zu 50 (ESA/Hubble).", "So arbeitet die Wissenschaft: Eine Vorhersage gilt, solange die Daten sie tragen."] },
  },
  galWhat: {
    en: { q: "What holds a galaxy together?", steps: ["A galaxy is made of stars, planets and huge clouds of gas and dust (NASA).", "Gravity holds all of it together (NASA).", "The Milky Way is one galaxy among many.", "The Sombrero Galaxy, for example, is a spiral galaxy 28 million light years away (NASA)."] },
    de: { q: "Was hält eine Galaxie zusammen?", steps: ["Eine Galaxie besteht aus Sternen, Planeten und riesigen Wolken aus Gas und Staub (NASA).", "Die Schwerkraft hält all das zusammen (NASA).", "Die Milchstraße ist eine Galaxie unter vielen.", "Die Sombrerogalaxie zum Beispiel ist eine Spiralgalaxie, 28 Millionen Lichtjahre entfernt (NASA)."] },
  },
  galTypes: {
    en: { q: "Why do spirals have younger stars?", steps: ["New stars form from gas, as you saw at the birth of stars.", "Spirals have gas-rich arms: there the youngest stars form (NASA).", "The stars of elliptical galaxies are generally older (NASA).", "So the shape of a galaxy also tells something about the age of its stars."] },
    de: { q: "Warum haben Spiralen jüngere Sterne?", steps: ["Neue Sterne entstehen aus Gas, wie du bei der Geburt der Sterne gesehen hast.", "Spiralen haben gasreiche Arme: Dort entstehen die jüngsten Sterne (NASA).", "Die Sterne elliptischer Galaxien sind im Allgemeinen älter (NASA).", "So verrät die Form einer Galaxie auch etwas über das Alter ihrer Sterne."] },
  },
  galWhirl: {
    en: { q: "How can one galaxy pull at another?", steps: ["Gravity acts between all masses, also between whole galaxies.", "The Whirlpool Galaxy (M51) has a close encounter with NGC 5195 (NASA).", "The small yellowish galaxy seems to pull at one of its arms (NASA).", "Galaxies can come close to each other, as Andromeda and the Milky Way may one day."] },
    de: { q: "Wie kann eine Galaxie an einer anderen ziehen?", steps: ["Die Schwerkraft wirkt zwischen allen Massen, auch zwischen ganzen Galaxien.", "Die Whirlpool-Galaxie (M51) hat eine enge Begegnung mit NGC 5195 (NASA).", "Die kleine, gelbliche Galaxie scheint an einem ihrer Arme zu ziehen (NASA).", "Galaxien können einander nahe kommen, wie vielleicht eines Tages Andromeda und die Milchstraße."] },
  },
  galHubble: {
    en: { q: "Why did Hubble look so long at one spot?", steps: ["Very distant galaxies are very faint.", "The longer a telescope collects light, the fainter the things it can see.", "So in 1995 Hubble looked for a long time at a tiny patch of sky in Ursa Major.", "In a patch as big as a pinhead at arm's length it found about 3,000 distant galaxies (NASA)."] },
    de: { q: "Warum schaute Hubble so lange auf eine Stelle?", steps: ["Sehr ferne Galaxien sind sehr lichtschwach.", "Je länger ein Teleskop Licht sammelt, desto schwächere Dinge kann es sehen.", "Darum schaute Hubble 1995 lange auf ein winziges Stück Himmel im Großen Bären.", "In einem Stück so groß wie ein Stecknadelkopf auf Armeslänge fand es rund 3.000 ferne Galaxien (NASA)."] },
  },
  galWebb: {
    en: { q: "Why is looking far also looking back?", steps: ["Light needs time to travel.", "The light of the cluster SMACS 0723 was on its way for 4.6 billion years.", "So Webb sees the cluster as it was then, at about the time the Sun formed.", "The farther away a galaxy is, the older the light we see from it."] },
    de: { q: "Warum ist weit schauen auch zurückschauen?", steps: ["Licht braucht Zeit für seinen Weg.", "Das Licht des Haufens SMACS 0723 war 4,6 Milliarden Jahre unterwegs.", "Darum sieht Webb den Haufen, wie er damals war, etwa als die Sonne entstand.", "Je weiter eine Galaxie entfernt ist, desto älter ist das Licht, das wir von ihr sehen."] },
  },
  clWhat: {
    en: { q: "What holds a galaxy cluster together?", steps: ["A galaxy cluster holds hundreds to thousands of galaxies (NASA).", "Gravity holds them together (NASA).", "So clusters are the largest objects in the universe bound by gravity (NASA Chandra).", "Our neighbour, the Virgo Cluster, has about 2,000 galaxies, with the giant galaxy M87 in the middle."] },
    de: { q: "Was hält einen Galaxienhaufen zusammen?", steps: ["Ein Galaxienhaufen enthält Hunderte bis Tausende Galaxien (NASA).", "Die Schwerkraft hält sie zusammen (NASA).", "Damit sind Haufen die größten durch Schwerkraft gebundenen Objekte im Universum (NASA Chandra).", "Unser Nachbar, der Virgohaufen, hat etwa 2.000 Galaxien, mit der Riesengalaxie M87 in der Mitte."] },
  },
  clGas: {
    en: { q: "Why do we need X-rays to see the gas?", steps: ["The gas between the galaxies of a cluster is very hot and very thin.", "It does not shine in the light our eyes see, only in X-rays.", "X-ray telescopes like NASA's Chandra make it visible.", "They showed: the gas holds more mass than all the galaxies of the cluster (NASA Chandra)."] },
    de: { q: "Warum brauchen wir Röntgenlicht, um das Gas zu sehen?", steps: ["Das Gas zwischen den Galaxien eines Haufens ist sehr heiß und sehr dünn.", "Es leuchtet nicht in dem Licht, das unsere Augen sehen, sondern nur im Röntgenlicht.", "Röntgenteleskope wie Chandra der NASA machen es sichtbar.", "Sie zeigten: Das Gas hat mehr Masse als alle Galaxien des Haufens (NASA Chandra)."] },
  },
  clDark: {
    en: { q: "How do we know about matter we cannot see?", steps: ["Galaxies in a cluster move; gravity holds them in.", "In 1933 Fritz Zwicky saw that the galaxies of the Coma Cluster moved too fast.", "With only the mass that could be seen, they would fly apart: there had to be much more mass.", "This dark matter gives off no light (NASA) and makes up about 27 % of the universe, normal matter only about 5 %."] },
    de: { q: "Woher wissen wir von Materie, die wir nicht sehen?", steps: ["Galaxien in einem Haufen bewegen sich; die Schwerkraft hält sie fest.", "1933 sah Fritz Zwicky, dass sich die Galaxien des Coma-Haufens zu schnell bewegten.", "Mit nur der sichtbaren Masse würden sie auseinanderfliegen: Es musste viel mehr Masse geben.", "Diese Dunkle Materie sendet kein Licht aus (NASA) und macht etwa 27 % des Universums aus, gewöhnliche Materie nur etwa 5 %."] },
  },
  clLens: {
    en: { q: "How can mass bend light?", steps: ["According to Einstein's general relativity, mass distorts space and time (NASA).", "Light travelling past a massive cluster follows this distorted space.", "So the light of galaxies behind it is bent, distorted and magnified (NASA).", "In 2006 NASA's Chandra showed at the Bullet Cluster direct evidence that almost all matter in clusters is dark."] },
    de: { q: "Wie kann Masse Licht ablenken?", steps: ["Nach Einsteins Allgemeiner Relativitätstheorie verzerrt Masse Raum und Zeit (NASA).", "Licht, das an einem massereichen Haufen vorbeifliegt, folgt diesem verzerrten Raum.", "So wird das Licht von Galaxien dahinter abgelenkt, verzerrt und vergrößert (NASA).", "2006 zeigte Chandra der NASA am Bullet-Haufen einen direkten Beleg, dass fast die ganze Materie in den Haufen dunkel ist."] },
  },
  clWeb: {
    en: { q: "What does the universe look like on the largest scale?", steps: ["Stars form galaxies, galaxies form groups and clusters.", "Galaxies and clusters lie in twisted, thread-like structures: the cosmic web (NASA).", "Between the threads lie empty spaces (NASA).", "Groups of superclusters can form walls or sheets of galaxies; superclusters are usually not bound to each other."] },
    de: { q: "Wie sieht das Universum im größten Maßstab aus?", steps: ["Sterne bilden Galaxien, Galaxien bilden Gruppen und Haufen.", "Galaxien und Haufen liegen in verdrehten, fadenartigen Strukturen: dem kosmischen Netz (NASA).", "Zwischen den Fäden liegen leere Räume (NASA).", "Gruppen von Superhaufen können Wände oder Flächen aus Galaxien bilden; Superhaufen sind in der Regel nicht aneinander gebunden."] },
  },
  obsBack: {
    en: { q: "Why is looking far looking back?", steps: ["Light needs time to reach us.", "The light of the Sun needs about 8 minutes, that of Proxima Centauri 4.24 years.", "So we always see things as they were when their light set off.", "The farther away something is, the older its light: looking out is looking back in time (NASA)."] },
    de: { q: "Warum ist ein Blick in die Ferne ein Blick zurück?", steps: ["Licht braucht Zeit, um zu uns zu kommen.", "Das Licht der Sonne braucht etwa 8 Minuten, das von Proxima Centauri 4,24 Jahre.", "Darum sehen wir alles so, wie es war, als sein Licht losflog.", "Je weiter etwas entfernt ist, desto älter ist sein Licht: Ein Blick ins All ist ein Blick zurück in der Zeit (NASA)."] },
  },
  obsExpand: {
    en: { q: "Why is the light of far galaxies redder?", steps: ["The universe expands, and the expansion is getting faster (NASA).", "Light travelling through space is stretched along with it.", "Longer waves are redder: blue light becomes red, red light becomes infrared.", "That is why Webb looks at the earliest galaxies in infrared light."] },
    de: { q: "Warum ist das Licht ferner Galaxien röter?", steps: ["Das Universum dehnt sich aus, und die Ausdehnung wird schneller (NASA).", "Licht, das durch den Raum reist, wird mitgedehnt.", "Längere Wellen sind röter: Blaues Licht wird rot, rotes wird zu Infrarot.", "Darum blickt Webb im Infrarotlicht auf die frühesten Galaxien."] },
  },
  obsCmb: {
    en: { q: "What is the oldest light we can see?", steps: ["Light that set off long ago comes from far away.", "The oldest light we can see comes from about 380,000 years after the Big Bang (NASA, ESA); NASA's WMAP page says about 375,000.", "It is called the cosmic microwave background.", "In 1992 NASA's COBE found tiny patterns in it; WMAP and ESA's Planck mapped them later."] },
    de: { q: "Was ist das älteste Licht, das wir sehen können?", steps: ["Licht, das vor langer Zeit losflog, kommt von weit her.", "Das älteste Licht, das wir sehen können, stammt aus etwa 380.000 Jahren nach dem Urknall (NASA, ESA); die WMAP-Seite der NASA sagt etwa 375.000.", "Es heißt kosmische Hintergrundstrahlung.", "1992 fand COBE der NASA winzige Muster darin; WMAP und Planck der ESA haben sie später kartiert."] },
  },
  obsAge: {
    en: { q: "How old is the universe, and how young is the Sun?", steps: ["The universe is about 13.8 billion years old (NASA); WMAP measured 13.77 billion.", "The Sun is about 4.6 billion years old.", "If the whole life of the universe were one year, the Sun would have formed at the beginning of September (worked out).", "A life of 30 years would be only the last 0.07 seconds before midnight (worked out)."] },
    de: { q: "Wie alt ist das Universum, und wie jung ist die Sonne?", steps: ["Das Universum ist etwa 13,8 Milliarden Jahre alt (NASA); WMAP hat 13,77 Milliarden gemessen.", "Die Sonne ist etwa 4,6 Milliarden Jahre alt.", "Wäre das ganze Leben des Universums ein Jahr, wäre die Sonne Anfang September entstanden (gerechnet).", "Ein Leben von 30 Jahren wäre nur die letzten 0,07 Sekunden vor Mitternacht (gerechnet)."] },
  },
  obsFar: {
    en: { q: "How do we know how far away a galaxy is?", steps: ["The light of a distant galaxy is stretched on its long way to us.", "How much it is stretched is called the redshift.", "The larger the redshift, the longer the light was on its way.", "MoM-z14 has a redshift of 14.44: we see it as it was about 280 million years after the Big Bang (NASA)."] },
    de: { q: "Woher wissen wir, wie weit eine Galaxie entfernt ist?", steps: ["Das Licht einer fernen Galaxie wird auf seinem langen Weg zu uns gedehnt.", "Wie stark es gedehnt ist, heißt Rotverschiebung.", "Je größer die Rotverschiebung, desto länger war das Licht unterwegs.", "MoM-z14 hat eine Rotverschiebung von 14,44: Wir sehen es, wie es etwa 280 Millionen Jahre nach dem Urknall war (NASA)."] },
  },
  bbStart: {
    en: { q: "What was the Big Bang?", steps: ["The universe began about 13.8 billion years ago (NASA).", "It began with a rapid expansion: we call it the Big Bang (NASA).", "One second later the universe was an extremely hot soup of light and particles.", "Since then it has kept expanding and cooling; cosmology thinks it likely that it expands forever (NASA)."] },
    de: { q: "Was war der Urknall?", steps: ["Das Universum begann vor etwa 13,8 Milliarden Jahren (NASA).", "Es begann mit einer schnellen Ausdehnung: Wir nennen sie Urknall (NASA).", "Eine Sekunde danach war das Universum eine extrem heiße Suppe aus Licht und Teilchen.", "Seitdem dehnt es sich aus und kühlt ab; die Kosmologie hält es für wahrscheinlich, dass es sich für immer ausdehnt (NASA)."] },
  },
  bbElements: {
    en: { q: "Why did only the lightest elements form in the Big Bang?", steps: ["In the Big Bang the first elements formed: hydrogen, helium and traces of lithium and beryllium (NASA).", "After five minutes most of today's helium had formed.", "Then the universe had expanded and cooled so much that no more elements formed.", "The heavier elements came later, from the stars, as in the path about the life of stars."] },
    de: { q: "Warum entstanden im Urknall nur die leichtesten Elemente?", steps: ["Im Urknall entstanden die ersten Elemente: Wasserstoff, Helium und Spuren von Lithium und Beryllium (NASA).", "Nach fünf Minuten war das meiste heutige Helium entstanden.", "Dann hatte sich das Universum so weit ausgedehnt und abgekühlt, dass keine weiteren Elemente mehr entstanden.", "Die schwereren Elemente kamen später aus den Sternen, wie im Pfad über das Leben der Sterne."] },
  },
  bbDark: {
    en: { q: "Why was the universe dark?", steps: ["After the oldest light there were no stars yet that could shine.", "So the universe stayed dark for the next 200 million years (NASA).", "Over several hundred million years the first stars gathered into the first galaxies.", "Webb looks for exactly their light."] },
    de: { q: "Warum war das Universum dunkel?", steps: ["Nach dem ältesten Licht gab es noch keine Sterne, die leuchten konnten.", "Darum blieb das Universum die nächsten 200 Millionen Jahre dunkel (NASA).", "Über mehrere hundert Millionen Jahre sammelten sich die ersten Sterne zu den ersten Galaxien.", "Genau nach ihrem Licht sucht Webb."] },
  },
  bbEnergy: {
    en: { q: "Why was the faster expansion a surprise?", steps: ["Gravity pulls all matter together, so one would expect the expansion to slow down.", "But in 1998 two teams found with distant supernovae that it is getting faster.", "Riess, Perlmutter and Schmidt received the Nobel Prize in Physics for it in 2011.", "The cause is called dark energy: about 68 % of the universe (NASA)."] },
    de: { q: "Warum war die schnellere Ausdehnung eine Überraschung?", steps: ["Die Schwerkraft zieht alle Materie zusammen, also würde man erwarten, dass die Ausdehnung langsamer wird.", "Doch 1998 fanden zwei Teams mit fernen Supernovae, dass sie schneller wird.", "Riess, Perlmutter und Schmidt bekamen dafür 2011 den Nobelpreis für Physik.", "Die Ursache heißt Dunkle Energie: etwa 68 % des Universums (NASA)."] },
  },
  bbFuture: {
    en: { q: "How sure can we be about the future?", steps: ["The future is a forecast, built on today's data.", "Cosmology thinks it likely that the universe keeps expanding forever (NASA).", "The Sun becomes a red giant in about 5 billion years.", "For Milky Way and Andromeda the study of 2025 gives only 50:50: a forecast holds as long as the data support it."] },
    de: { q: "Wie sicher können wir über die Zukunft sein?", steps: ["Die Zukunft ist eine Vorhersage, gebaut auf den Daten von heute.", "Die Kosmologie hält es für wahrscheinlich, dass sich das Universum für immer ausdehnt (NASA).", "Die Sonne wird in etwa 5 Milliarden Jahren ein Roter Riese.", "Für Milchstraße und Andromeda gibt die Studie von 2025 nur 50 zu 50: Eine Vorhersage gilt, solange die Daten sie tragen."] },
  },
};
const WHY_UI = {
  en: { show: "Show me why", next: "Next", done: "Got it", again: "Again", label: "Why?" },
  de: { show: "Zeig mir, warum", next: "Weiter", done: "Verstanden", again: "Nochmal", label: "Warum?" },
  ja: { show: "理由を見る", next: "次へ", done: "わかった", again: "もう一度", label: "なぜ？" },
  bg: { show: "Покажи ми защо", next: "Напред", done: "Разбрах", again: "Отново", label: "Защо?" },
};
const whyCache = new Map(); // keeps its state while the step is drawn again
export const hasWhy = (step) => step in WHY;
export function whyBox(step, lang) {
  const key = `${lang}:${step}`;
  if (whyCache.has(key)) return whyCache.get(key);
  const data = WHY[step]?.[lang] ?? WHY[step]?.en;
  if (!data) return null;
  const ui = WHY_UI[lang] ?? WHY_UI.en;
  const root = el("div", "learn-why");
  const head = el("div", "learn-why-head");
  head.append(el("strong", "learn-why-tag", ui.label), el("span", "", data.q));
  const list = el("ol", "learn-why-steps");
  const act = el("button", "uni-primary", ui.show);
  act.type = "button";
  let shown = 0;
  act.addEventListener("click", () => {
    if (shown >= data.steps.length) {
      shown = 0;
      list.replaceChildren();
      act.textContent = ui.show;
      return;
    }
    const li = el("li", "learn-why-step", data.steps[shown]);
    list.append(li);
    requestAnimationFrame(() => li.classList.add("in"));
    shown++;
    act.textContent = shown >= data.steps.length ? ui.again : ui.next;
  });
  root.append(head, list, act);
  whyCache.set(key, root);
  return root;
}

// ---- 3) areas that fold: the head of an area is a button; the rest of the area is hidden while it is folded. The state is kept per area while
// the step is drawn again.
const foldState = new Map();
export function foldable(container, head, key, open = true) {
  if (!container || !head || head.dataset.fold) return;
  head.dataset.fold = "1";
  head.classList.add("fold-head");
  head.setAttribute("role", "button");
  head.tabIndex = 0;
  const apply = (isOpen) => {
    container.classList.toggle("is-folded", !isOpen);
    head.setAttribute("aria-expanded", String(isOpen));
  };
  const toggle = () => {
    const next = container.classList.contains("is-folded");
    foldState.set(key, next);
    apply(next);
  };
  head.addEventListener("click", toggle);
  head.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    toggle();
  });
  apply(foldState.get(key) ?? open);
}

// ---- 4) the five phases of a lesson: Understand, Play, Discover, Simulate, Test. The stepper shows where the visitor is and what is done; a
// phase that has nothing in this lesson is left out.
export const PHASES = ["understand", "play", "discover", "simulate", "test"];
const PHASE_UI = {
  en: { understand: "Understand", play: "Play", discover: "Discover", simulate: "Simulate", test: "Test", next: "Next", phases: "Phases of the lesson", start: "Start in 3D" },
  de: { understand: "Verstehen", play: "Spielen", discover: "Entdecken", simulate: "Simulieren", test: "Testen", next: "Weiter", phases: "Phasen der Lektion", start: "In 3D starten" },
  ja: { understand: "理解", play: "遊ぶ", discover: "発見", simulate: "シミュレーション", test: "テスト", next: "次へ", phases: "レッスンの段階", start: "3Dで始める" },
  bg: { understand: "Разбери", play: "Играй", discover: "Открий", simulate: "Симулирай", test: "Тест", next: "Напред", phases: "Етапи на урока", start: "Старт в 3D" },
};
export const phaseUi = (lang) => PHASE_UI[lang] ?? PHASE_UI.en;
// the stepper: buttons for the phases of this lesson; done: the phases that were opened (and the test once it is passed)
export function phaseStepper(lang, available, active, done, choose) {
  const ui = phaseUi(lang);
  const nav = el("nav", "learn-phases");
  nav.setAttribute("aria-label", ui.phases);
  nav.dataset.active = active; // on a phone the panel takes the whole height while "play" is open (style.css)
  available.forEach((phase, i) => {
    const b = el("button", `learn-phase${phase === active ? " on" : ""}${done.has(phase) && phase !== active ? " done" : ""}`);
    b.type = "button";
    if (phase === active) b.setAttribute("aria-current", "step");
    b.append(el("span", "learn-phase-dot", done.has(phase) && phase !== active ? "✓" : String(i + 1)), el("span", "learn-phase-name", ui[phase]));
    b.addEventListener("click", () => choose(phase));
    nav.append(b);
  });
  return nav;
}
// the simulations (the films and models in 3D) that belong to a lesson
const SIMS = {
  sun: {
    en: [
      { view: "view:sunend", title: "The end of the Sun", text: "A film in 3D: the Sun swells to a red giant, sheds its outer layers and ends as a white dwarf. Much sped up, an artist's picture." },
      { view: "view:sunflare", title: "A solar eruption", text: "A loop of hot gas rises, a flash follows, and a cloud of particles is thrown out. Much sped up, an artist's picture." },
    ],
    de: [
      { view: "view:sunend", title: "Das Ende der Sonne", text: "Ein Film in 3D: Die Sonne bläht sich zum Roten Riesen auf, stößt ihre Hüllen ab und endet als Weißer Zwerg. Stark beschleunigt, ein künstlerisches Bild." },
      { view: "view:sunflare", title: "Eine Sonneneruption", text: "Ein Bogen aus heißem Gas steigt auf, ein Lichtblitz folgt, und eine Wolke aus Teilchen wird hinausgeschleudert. Stark beschleunigt, ein künstlerisches Bild." },
    ],
  },
  inner: {
    en: [{ view: "view:innerflyby", title: "A year on each rocky planet", text: "The four planets go round the Sun with their real years; one second is 30 days. The planets are drawn much too large." }],
    de: [{ view: "view:innerflyby", title: "Ein Jahr auf jedem Felsenplaneten", text: "Die vier Planeten umkreisen die Sonne mit ihren echten Jahren; eine Sekunde sind 30 Tage. Die Planeten sind viel zu groß gezeichnet." }],
  },
};
SIMS.outer = {
  en: [
    { view: "view:outerflyby", title: "A year of the giants", text: "The four giants go round the Sun with their real years; one second is one Earth year. Jupiter goes round almost 14 times while Neptune goes round once. The planets are drawn much too large." },
    { view: "view:outerinside", title: "Inside the giants", text: "A cut through Jupiter, Saturn, Uranus and Neptune: gas, liquid and metallic hydrogen, a hot fluid of water, methane and ammonia, and the cores. A sketch: NASA gives no sizes for the layers." },
  ],
  de: [
    { view: "view:outerflyby", title: "Ein Jahr der Riesen", text: "Die vier Riesen umkreisen die Sonne mit ihren echten Jahren; eine Sekunde ist ein Erdjahr. Jupiter läuft fast 14-mal herum, während Neptun einmal herumläuft. Die Planeten sind viel zu groß gezeichnet." },
    { view: "view:outerinside", title: "Im Innern der Riesen", text: "Ein Schnitt durch Jupiter, Saturn, Uranus und Neptun: Gas, flüssiger und metallischer Wasserstoff, eine heiße Flüssigkeit aus Wasser, Methan und Ammoniak und die Kerne. Eine Skizze: Die NASA nennt keine Größen der Schichten." },
  ],
};
SIMS.moons = {
  en: [{ view: "view:moonlock", title: "The same side", text: "The Moon goes round the Earth and turns once in the same time; one month is 12 seconds. A button shows it without turning: then the far side comes into view. The distance is not to scale." }],
  de: [{ view: "view:moonlock", title: "Immer dieselbe Seite", text: "Der Mond umkreist die Erde und dreht sich in derselben Zeit einmal; ein Monat sind 12 Sekunden. Ein Knopf zeigt ihn ohne Drehung: Dann kommt die Rückseite in den Blick. Der Abstand ist nicht maßstabsgetreu." }],
};
SIMS.scale = {
  en: [
    { view: "view:halley", title: "Halley's Comet up close", text: "The comet on 14 March 1986, when the probe Giotto flew past: the nucleus with its jets, the head and the tails. An artist's picture, the nucleus much enlarged." },
    { view: "view:dart", title: "DART hits an asteroid", text: "In 2022 NASA's probe DART struck Dimorphos, the small moon of the asteroid Didymos, to test whether an asteroid can be pushed aside. The two bodies are to scale with each other." },
    { view: "view:paleblue", title: "The pale blue dot", text: "In 1990 Voyager 1 looked back from about 6 billion km: the Earth is a tiny dot in a ray of sunlight. How empty and big the Solar System is." },
  ],
  de: [
    { view: "view:halley", title: "Der Halleysche Komet aus der Nähe", text: "Der Komet am 14. März 1986, als die Sonde Giotto vorbeiflog: der Kern mit seinen Jets, der Kopf und die Schweife. Ein künstlerisches Bild, der Kern stark vergrößert." },
    { view: "view:dart", title: "DART trifft einen Asteroiden", text: "2022 rammte die NASA-Sonde DART Dimorphos, den kleinen Mond des Asteroiden Didymos, um zu testen, ob man einen Asteroiden zur Seite schieben kann. Die beiden Körper sind zueinander maßstäblich." },
    { view: "view:paleblue", title: "Der blassblaue Punkt", text: "1990 blickte Voyager 1 aus etwa 6 Milliarden km zurück: Die Erde ist ein winziger Punkt in einem Strahl aus Sonnenlicht. So leer und groß ist das Sonnensystem." },
  ],
};
SIMS.neighbors = {
  en: [
    { view: "view:proxima", title: "Proxima Centauri and its planets", text: "Our nearest star, a red dwarf, with its planets and its flares. An artist's picture: the orbits much closer and the planets far too big." },
    { view: "view:paleblue", title: "Looking back with Voyager 1", text: "In 1990 Voyager 1 looked back from about 6 billion km. Today it is one light day away: Proxima is more than 1,500 times as far." },
  ],
  de: [
    { view: "view:proxima", title: "Proxima Centauri und ihre Planeten", text: "Unser nächster Stern, ein Roter Zwerg, mit seinen Planeten und seinen Ausbrüchen. Ein künstlerisches Bild: die Bahnen viel enger und die Planeten viel zu groß." },
    { view: "view:paleblue", title: "Der Blick zurück mit Voyager 1", text: "1990 blickte Voyager 1 aus etwa 6 Milliarden km zurück. Heute ist sie einen Lichttag entfernt: Proxima ist mehr als 1.500-mal so weit." },
  ],
};
SIMS.pair = {
  en: [
    { view: "Alpha Centauri A", title: "To Alpha Centauri A and B", text: "A flight to the two bright stars of Alpha Centauri. The distance between them is drawn smaller than it is." },
    { view: "view:neighborhood", title: "Our neighbourhood", text: "The map of our nearest stars, with their distances." },
  ],
  de: [
    { view: "Alpha Centauri A", title: "Zu Alpha Centauri A und B", text: "Ein Flug zu den beiden hellen Sternen von Alpha Centauri. Der Abstand zwischen ihnen ist kleiner gezeichnet, als er ist." },
    { view: "view:neighborhood", title: "Unsere Nachbarschaft", text: "Die Karte unserer nächsten Sterne, mit ihren Entfernungen." },
  ],
};
SIMS.proxima = {
  en: [{ view: "view:proxima", title: "Proxima Centauri up close", text: "The red dwarf with its planets and its flares. An artist's picture: the orbits much closer and the planets far too big." }],
  de: [{ view: "view:proxima", title: "Proxima Centauri aus der Nähe", text: "Der Rote Zwerg mit seinen Planeten und seinen Ausbrüchen. Ein künstlerisches Bild: die Bahnen viel enger und die Planeten viel zu groß." }],
};
SIMS.proximaB = {
  en: [
    { view: "view:proximawater", title: "Water on Proxima b?", text: "Nobody has seen water there. ESO: it cannot be ruled out, only in the sunniest regions. Both possibilities in turn; an artist's picture." },
    { view: "view:peg51", title: "The wobble of a star", text: "51 Pegasi, the first planet found round a Sun-like star in this way: the star moves to and fro and the lines in its light shift. Much exaggerated." },
  ],
  de: [
    { view: "view:proximawater", title: "Wasser auf Proxima b?", text: "Gesehen hat dort niemand Wasser. Die ESO: nicht auszuschließen, nur in den sonnigsten Gegenden. Beide Möglichkeiten abwechselnd; ein künstlerisches Bild." },
    { view: "view:peg51", title: "Das Wackeln eines Sterns", text: "51 Pegasi, der erste so gefundene Planet um einen sonnenähnlichen Stern: Der Stern wackelt, und die Linien in seinem Licht wandern. Stark übertrieben." },
  ],
};
SIMS.travel = {
  en: [{ view: "view:paleblue", title: "Voyager 1 looks back", text: "In 1990 Voyager 1 looked back from about 6 billion km. Today it is one light day away, and Proxima more than 1,500 times as far." }],
  de: [{ view: "view:paleblue", title: "Voyager 1 blickt zurück", text: "1990 blickte Voyager 1 aus etwa 6 Milliarden km zurück. Heute ist sie einen Lichttag entfernt, und Proxima mehr als 1.500-mal so weit." }],
};
SIMS.exoWhat = {
  en: [{ view: "view:peg51", title: "51 Pegasi b", text: "The first planet round a star like the Sun, with the wobble of its star. An artist's picture." }],
  de: [{ view: "view:peg51", title: "51 Pegasi b", text: "Der erste Planet um einen Stern wie die Sonne, mit dem Wackeln seines Sterns. Ein künstlerisches Bild." }],
};
SIMS.exoHow = {
  en: [{ view: "view:peg51", title: "The wobble method", text: "The star moves to and fro and the lines in its light shift. Much exaggerated." }, { view: "Kepler-22 b", title: "To Kepler-22 b", text: "A planet found by the Kepler telescope with the transit method." }],
  de: [{ view: "view:peg51", title: "Die Wackelmethode", text: "Der Stern wackelt, und die Linien in seinem Licht wandern. Stark übertrieben." }, { view: "Kepler-22 b", title: "Zu Kepler-22 b", text: "Ein Planet, den das Kepler-Teleskop mit der Transitmethode fand." }],
};
SIMS.exoRocky = {
  en: [{ view: "view:trappist", title: "The TRAPPIST-1 system", text: "Seven Earth-sized planets with their real rhythm, much sped up. An artist's picture, the planets drawn too big." }],
  de: [{ view: "view:trappist", title: "Das System TRAPPIST-1", text: "Sieben erdgroße Planeten in ihrem echten Takt, stark beschleunigt. Ein künstlerisches Bild, die Planeten zu groß gezeichnet." }],
};
SIMS.exoGiants = {
  en: [{ view: "view:peg51", title: "A hot Jupiter", text: "51 Pegasi b goes round its star in 4.2 days; star and distance in the real ratio. An artist's picture." }, { view: "HD 209458 b", title: "To HD 209458 b", text: "A gas giant whose year lasts 3.5 days." }],
  de: [{ view: "view:peg51", title: "Ein heißer Jupiter", text: "51 Pegasi b läuft in 4,2 Tagen um seinen Stern; Stern und Abstand im echten Verhältnis. Ein künstlerisches Bild." }, { view: "HD 209458 b", title: "Zu HD 209458 b", text: "Ein Gasriese, dessen Jahr 3,5 Tage dauert." }],
};
SIMS.exoStrange = {
  en: [{ view: "55 Cnc e", title: "To 55 Cancri e", text: "The super-Earth with the ocean of lava and a year of less than 18 hours." }],
  de: [{ view: "55 Cnc e", title: "Zu 55 Cancri e", text: "Die Supererde mit dem Lavaozean und einem Jahr von weniger als 18 Stunden." }],
};
SIMS.exoSystems = {
  en: [{ view: "view:trappist", title: "Seven planets in step", text: "TRAPPIST-1 with its seven planets, much sped up. An artist's picture." }, { view: "KOI-351", title: "To Kepler-90", text: "The star with eight known planets, in the map under its second name KOI-351." }],
  de: [{ view: "view:trappist", title: "Sieben Planeten im Takt", text: "TRAPPIST-1 mit seinen sieben Planeten, stark beschleunigt. Ein künstlerisches Bild." }, { view: "KOI-351", title: "Zu Kepler-90", text: "Der Stern mit acht bekannten Planeten, in der Karte unter seinem zweiten Namen KOI-351." }],
};
SIMS.exoFamous = {
  en: [{ view: "HD 189733 b", title: "To HD 189733 b", text: "The cobalt blue gas giant with clouds containing glass (NASA)." }, { view: "Kepler-16 b", title: "To Kepler-16 b", text: "The planet with two suns." }],
  de: [{ view: "HD 189733 b", title: "Zu HD 189733 b", text: "Der kobaltblaue Gasriese mit Wolken, die Glas enthalten (NASA)." }, { view: "Kepler-16 b", title: "Zu Kepler-16 b", text: "Der Planet mit zwei Sonnen." }],
};
SIMS.habWhat = {
  en: [{ view: "Earth", title: "The Earth", text: "The only planet we know with life." }],
  de: [{ view: "Earth", title: "Die Erde", text: "Der einzige Planet, den wir mit Leben kennen." }],
};
SIMS.habZone = {
  en: [{ view: "view:trappist", title: "The zone of TRAPPIST-1", text: "The green ring is the habitable zone with e, f and g (ESO). An artist's picture." }, { view: "TOI-700 d", title: "To TOI-700 d", text: "A planet in the zone of a small M star, with the green ring." }],
  de: [{ view: "view:trappist", title: "Die Zone von TRAPPIST-1", text: "Der grüne Ring ist die bewohnbare Zone mit e, f und g (ESO). Ein künstlerisches Bild." }, { view: "TOI-700 d", title: "Zu TOI-700 d", text: "Ein Planet in der Zone eines kleinen M-Sterns, mit dem grünen Ring." }],
};
SIMS.habWater = {
  en: [{ view: "view:europa", title: "Europa", text: "The moon of Jupiter with strong signs of a salty ocean under its ice. An artist's picture." }, { view: "view:enceladus", title: "The fountains of Enceladus", text: "Water vapour and ice grains shoot into space from its south pole. An artist's picture." }],
  de: [{ view: "view:europa", title: "Europa", text: "Der Jupitermond mit starken Hinweisen auf einen Salzwasserozean unter dem Eis. Ein künstlerisches Bild." }, { view: "view:enceladus", title: "Die Fontänen von Enceladus", text: "Wasserdampf und Eisteilchen schießen an seinem Südpol ins All. Ein künstlerisches Bild." }],
};
SIMS.habAtmos = {
  en: [{ view: "Venus", title: "To Venus", text: "The planet with too much air." }, { view: "Mars", title: "To Mars", text: "The planet with too little air." }],
  de: [{ view: "Venus", title: "Zur Venus", text: "Der Planet mit zu viel Luft." }, { view: "Mars", title: "Zum Mars", text: "Der Planet mit zu wenig Luft." }],
};
SIMS.habIngredients = {
  en: [{ view: "view:olympus", title: "Olympus Mons on Mars", text: "The biggest volcano in the Solar System. An artist's picture." }],
  de: [{ view: "view:olympus", title: "Olympus Mons auf dem Mars", text: "Der größte Vulkan im Sonnensystem. Ein künstlerisches Bild." }],
};
SIMS.habExtreme = {
  en: [{ view: "view:europaclipper", title: "Europa Clipper", text: "NASA's probe on its way to Europa, to find out whether its ocean could be habitable." }],
  de: [{ view: "view:europaclipper", title: "Europa Clipper", text: "Die NASA-Sonde auf dem Weg zu Europa, um herauszufinden, ob ihr Ozean bewohnbar sein könnte." }],
};
SIMS.habLife = {
  en: [{ view: "view:proximawater", title: "Water on Proxima b?", text: "Nobody has seen water there. ESO: it cannot be ruled out. Both possibilities in turn; an artist's picture." }],
  de: [{ view: "view:proximawater", title: "Wasser auf Proxima b?", text: "Gesehen hat dort niemand Wasser. Die ESO: nicht auszuschließen. Beide Möglichkeiten abwechselnd; ein künstlerisches Bild." }],
};
SIMS.zodWhat = {
  en: [{ view: "sky:Tau", title: "Taurus in the sky", text: "The figure as we see it, with the real stars of the map." }, { view: "sky:Ori", title: "Orion", text: "One of the best-known figures, with stars 26 to almost 2,000 light years away (Hipparcos)." }],
  de: [{ view: "sky:Tau", title: "Der Stier am Himmel", text: "Die Figur, wie wir sie sehen, mit den echten Sternen der Karte." }, { view: "sky:Ori", title: "Orion", text: "Eine der bekanntesten Figuren, mit Sternen von 26 bis fast 2.000 Lichtjahren Entfernung (Hipparcos)." }],
};
SIMS.zodPath = {
  en: [{ view: "sky:Oph", title: "Ophiuchus", text: "The thirteenth constellation on the Sun's path, from about 30 November to 17 December." }],
  de: [{ view: "sky:Oph", title: "Der Schlangenträger", text: "Das dreizehnte Sternbild auf dem Weg der Sonne, etwa vom 30. November bis zum 17. Dezember." }],
};
SIMS.zodShift = {
  en: [{ view: "sky:Ari", title: "Aries", text: "The constellation after which the first sign is named." }],
  de: [{ view: "sky:Ari", title: "Der Widder", text: "Das Sternbild, nach dem das erste Sternzeichen heißt." }],
};
SIMS.zodLight = {
  en: [{ view: "sky:Sgr", title: "Sagittarius", text: "The constellation with the most stars in its figure on the Sun's path." }],
  de: [{ view: "sky:Sgr", title: "Der Schütze", text: "Das Sternbild mit den meisten Sternen in seiner Figur auf dem Weg der Sonne." }],
};
SIMS.zodSide = {
  en: [{ view: "sky:Sco", title: "Scorpius", text: "A figure whose stars lie 64 to almost 2,000 light years away (Hipparcos)." }],
  de: [{ view: "sky:Sco", title: "Der Skorpion", text: "Eine Figur, deren Sterne 64 bis fast 2.000 Lichtjahre entfernt liegen (Hipparcos)." }],
};
SIMS.nameLetters = {
  en: [{ view: "55 Cnc", title: "55 Cancri", text: "Five planets: the innermost is called e, because it was found after b and d." }, { view: "Proxima Cen", title: "Proxima Centauri", text: "b and d: d goes round closer, but was found later (2025)." }],
  de: [{ view: "55 Cnc", title: "55 Cancri", text: "Fünf Planeten: Der innerste heißt e, weil er nach b und d gefunden wurde." }, { view: "Proxima Cen", title: "Proxima Centauri", text: "b und d: d kreist näher, wurde aber später gefunden (2025)." }],
};
SIMS.nameStars = {
  en: [{ view: "Alpha Centauri A", title: "Alpha Centauri A and B", text: "Two stars with capital letters, and Proxima as the third star of the system." }],
  de: [{ view: "Alpha Centauri A", title: "Alpha Centauri A und B", text: "Zwei Sterne mit großen Buchstaben, und Proxima als dritter Stern des Systems." }],
};
SIMS.nameGreek = {
  en: [{ view: "sky:Ori", title: "Orion", text: "α is Betelgeuse, but β, Rigel, shines brighter (Hipparcos)." }, { view: "sky:Cen", title: "Centaurus", text: "The home of Alpha Centauri, the alpha of the Centaur." }],
  de: [{ view: "sky:Ori", title: "Orion", text: "α ist Beteigeuze, aber β, Rigel, leuchtet heller (Hipparcos)." }, { view: "sky:Cen", title: "Der Zentaur", text: "Die Heimat von Alpha Centauri, dem Alpha des Zentauren." }],
};
SIMS.nameCatalog = {
  en: [{ view: "TRAPPIST-1", title: "TRAPPIST-1", text: "Named after a small telescope in Chile." }],
  de: [{ view: "TRAPPIST-1", title: "TRAPPIST-1", text: "Benannt nach einem kleinen Teleskop in Chile." }],
};
SIMS.nameStories = {
  en: [{ view: "51 Peg b", title: "Dimidium", text: "51 Pegasi b, named in a public contest of the IAU; its star is called Helvetios." }],
  de: [{ view: "51 Peg b", title: "Dimidium", text: "51 Pegasi b, benannt in einem öffentlichen Wettbewerb der IAU; sein Stern heißt Helvetios." }],
};
SIMS.starWhat = {
  en: [{ view: "view:sun", title: "The Sun", text: "Our star: a ball of hot gas that has been shining for about 4.6 billion years." }],
  de: [{ view: "view:sun", title: "Die Sonne", text: "Unser Stern: eine Kugel aus heißem Gas, die seit etwa 4,6 Milliarden Jahren leuchtet." }],
};
SIMS.starColor = {
  en: [{ view: "TRAPPIST-1", title: "TRAPPIST-1", text: "A cool red dwarf: 2,566 K." }, { view: "KELT-9", title: "KELT-9", text: "A hot blue-white star: 9,270 K." }],
  de: [{ view: "TRAPPIST-1", title: "TRAPPIST-1", text: "Ein kühler roter Zwerg: 2.566 K." }, { view: "KELT-9", title: "KELT-9", text: "Ein heißer blauweißer Stern: 9.270 K." }],
};
SIMS.starClass = {
  en: [{ view: "51 Peg", title: "51 Pegasi", text: "A G star like the Sun." }],
  de: [{ view: "51 Peg", title: "51 Pegasi", text: "Ein G-Stern wie die Sonne." }],
};
SIMS.starSize = {
  en: [{ view: "Proxima Cen", title: "Proxima Centauri", text: "A red dwarf, about a seventh of the Sun's radius." }, { view: "HD 18438", title: "HD 18438", text: "The biggest star of the map with a planet: about 88 times the Sun." }],
  de: [{ view: "Proxima Cen", title: "Proxima Centauri", text: "Ein roter Zwerg, etwa ein Siebtel des Sonnenradius." }, { view: "HD 18438", title: "HD 18438", text: "Der größte Stern der Karte mit einem Planeten: etwa 88-mal die Sonne." }],
};
SIMS.starHosts = {
  en: [{ view: "TOI-700", title: "TOI-700", text: "A red dwarf with a planet in its habitable zone." }, { view: "eps Eri", title: "Epsilon Eridani", text: "An orange dwarf of class K, one of the nearest stars with a planet." }],
  de: [{ view: "TOI-700", title: "TOI-700", text: "Ein roter Zwerg mit einem Planeten in seiner bewohnbaren Zone." }, { view: "eps Eri", title: "Epsilon Eridani", text: "Ein oranger Zwerg der Klasse K, einer der nächsten Sterne mit einem Planeten." }],
};
SIMS.birthCloud = {
  en: [{ view: "sky:Ori", title: "Orion", text: "The Orion Nebula lies just below the belt: about 1,500 light years away (NASA)." }],
  de: [{ view: "sky:Ori", title: "Orion", text: "Der Orionnebel liegt knapp unter dem Gürtel: etwa 1.500 Lichtjahre entfernt (NASA)." }],
};
SIMS.birthProto = {
  en: [{ view: "AU Mic", title: "AU Mic", text: "A young star, 20 to 30 million years old, with planets (NASA)." }],
  de: [{ view: "AU Mic", title: "AU Mic", text: "Ein junger Stern, 20 bis 30 Millionen Jahre alt, mit Planeten (NASA)." }],
};
SIMS.birthDisk = {
  en: [{ view: "PDS 70", title: "PDS 70", text: "Two planets that are still forming, b and c (ESO)." }],
  de: [{ view: "PDS 70", title: "PDS 70", text: "Zwei Planeten, die noch entstehen, b und c (ESO)." }],
};
SIMS.birthCluster = {
  en: [{ view: "sky:Tau", title: "Taurus", text: "The Pleiades lie in Taurus, about 445 light years away (NASA; not agreed by all)." }],
  de: [{ view: "sky:Tau", title: "Der Stier", text: "Die Plejaden liegen im Stier, rund 445 Lichtjahre entfernt (NASA; nicht allgemein anerkannt)." }],
};
SIMS.birthSun = {
  en: [{ view: "view:solar", title: "The Solar System", text: "The Sun and its planets: born from one cloud about 4.6 billion years ago." }],
  de: [{ view: "view:solar", title: "Das Sonnensystem", text: "Die Sonne und ihre Planeten: aus einer Wolke entstanden vor etwa 4,6 Milliarden Jahren." }],
};
SIMS.lifeMain = {
  en: [{ view: "view:sun", title: "The Sun", text: "About halfway through its 10 billion years on the main sequence (NASA)." }],
  de: [{ view: "view:sun", title: "Die Sonne", text: "Etwa in der Mitte ihrer 10 Milliarden Jahre auf der Hauptreihe (NASA)." }],
};
SIMS.lifeMass = {
  en: [{ view: "Proxima Cen", title: "Proxima Centauri", text: "A light red dwarf, about an eighth of the Sun's mass, with a very long life ahead." }],
  de: [{ view: "Proxima Cen", title: "Proxima Centauri", text: "Ein leichter roter Zwerg, etwa ein Achtel der Sonnenmasse, mit einem sehr langen Leben vor sich." }],
};
SIMS.lifeGiant = {
  en: [{ view: "HD 18438", title: "HD 18438", text: "A giant of the table: about 88 times the radius of the Sun." }],
  de: [{ view: "HD 18438", title: "HD 18438", text: "Ein Riese der Tabelle: etwa 88-mal der Radius der Sonne." }],
};
SIMS.lifeWhite = {
  en: [{ view: "WD 1856+534", title: "WD 1856+534", text: "A white dwarf with a planet that is bigger than the star itself." }],
  de: [{ view: "WD 1856+534", title: "WD 1856+534", text: "Ein Weißer Zwerg mit einem Planeten, der größer ist als der Stern selbst." }],
};
SIMS.lifeNova = {
  en: [{ view: "sky:Tau", title: "Taurus", text: "In Taurus lies the Crab Nebula, the remains of a supernova; more in the path about nebulae." }],
  de: [{ view: "sky:Tau", title: "Der Stier", text: "Im Stier liegt der Krebsnebel, der Rest einer Supernova; mehr im Pfad über Nebel." }],
};
SIMS.nsWhat = {
  en: [{ view: "PSR B0329+54", title: "PSR B0329+54", text: "A neutron star with a planet, about 1,650 light years away (NASA table)." }],
  de: [{ view: "PSR B0329+54", title: "PSR B0329+54", text: "Ein Neutronenstern mit einem Planeten, etwa 1.650 Lichtjahre entfernt (NASA-Tabelle)." }],
};
SIMS.nsPulsar = {
  en: [{ view: "PSR B1257+12", title: "PSR B1257+12", text: "A pulsar with three planets, among the first ever found (NASA)." }],
  de: [{ view: "PSR B1257+12", title: "PSR B1257+12", text: "Ein Pulsar mit drei Planeten, unter den ersten, die je gefunden wurden (NASA)." }],
};
SIMS.bhWhat = {
  en: [{ view: "view:solar", title: "The Solar System", text: "With a black hole of the same mass in place of the Sun, the planets would keep their paths (NASA)." }],
  de: [{ view: "view:solar", title: "Das Sonnensystem", text: "Mit einem Schwarzen Loch gleicher Masse statt der Sonne blieben die Planeten auf ihren Bahnen (NASA)." }],
};
SIMS.bhCenter = {
  en: [{ view: "view:sgrA", title: "Sagittarius A*", text: "The black hole at the centre of the Milky Way, about 27,000 light years away (ESO)." }],
  de: [{ view: "view:sgrA", title: "Sagittarius A*", text: "Das Schwarze Loch im Zentrum der Milchstraße, etwa 27.000 Lichtjahre entfernt (ESO)." }],
};
SIMS.bhImage = {
  en: [{ view: "sky:Vir", title: "Virgo", text: "In this direction lies the galaxy M87, 55 million light years away (ESO)." }],
  de: [{ view: "sky:Vir", title: "Die Jungfrau", text: "In dieser Richtung liegt die Galaxie M87, 55 Millionen Lichtjahre entfernt (ESO)." }],
};
SIMS.nebWhat = {
  en: [{ view: "sky:Ori", title: "Orion", text: "Below the belt lies the Orion Nebula, where stars are born." }],
  de: [{ view: "sky:Ori", title: "Orion", text: "Unter dem Gürtel liegt der Orionnebel, in dem Sterne entstehen." }],
};
SIMS.nebPillars = {
  en: [{ view: "sky:Ser", title: "Serpens", text: "In this direction lies the Eagle Nebula with the Pillars of Creation." }],
  de: [{ view: "sky:Ser", title: "Die Schlange", text: "In dieser Richtung liegt der Adlernebel mit den Säulen der Schöpfung." }],
};
SIMS.nebDark = {
  en: [{ view: "sky:Ori", title: "Orion", text: "The Horsehead lies in Orion too, a little nearer than the Orion Nebula." }],
  de: [{ view: "sky:Ori", title: "Orion", text: "Auch der Pferdekopf liegt im Orion, etwas näher als der Orionnebel." }],
};
SIMS.nebRing = {
  en: [{ view: "sky:Lyr", title: "Lyra", text: "In this direction lies the Ring Nebula, about 2,000 light years away (NASA)." }],
  de: [{ view: "sky:Lyr", title: "Die Leier", text: "In dieser Richtung liegt der Ringnebel, etwa 2.000 Lichtjahre entfernt (NASA)." }],
};
SIMS.nebCrab = {
  en: [{ view: "sky:Tau", title: "Taurus", text: "In Taurus lies the Crab Nebula, 6,500 light years away (NASA)." }],
  de: [{ view: "sky:Tau", title: "Der Stier", text: "Im Stier liegt der Krebsnebel, 6.500 Lichtjahre entfernt (NASA)." }],
};
SIMS.mwWhat = {
  en: [{ view: "sky:Sgr", title: "Sagittarius", text: "In this direction lies the centre of the Milky Way." }],
  de: [{ view: "sky:Sgr", title: "Der Schütze", text: "In dieser Richtung liegt das Zentrum der Milchstraße." }],
};
SIMS.mwArm = {
  en: [{ view: "view:solar", title: "The Sun", text: "Near the Orion arm, about 26,000 light years from the centre." }],
  de: [{ view: "view:solar", title: "Die Sonne", text: "Nahe dem Orionarm, etwa 26.000 Lichtjahre von der Mitte." }],
};
SIMS.mwOrbit = {
  en: [{ view: "view:solar", title: "The Solar System", text: "With all its planets the Sun travels round the centre, at 720,000 km/h (NASA)." }],
  de: [{ view: "view:solar", title: "Das Sonnensystem", text: "Mit allen Planeten reist die Sonne um die Mitte, mit 720.000 km/h (NASA)." }],
};
SIMS.mwBand = {
  en: [{ view: "sky:Sgr", title: "Sagittarius", text: "There the band points to the centre." }],
  de: [{ view: "sky:Sgr", title: "Der Schütze", text: "Dort zeigt das Band zur Mitte." }],
};
SIMS.mwGaia = {
  en: [{ view: "view:solar", title: "The map", text: "Most stars of this map come from Gaia DR3." }],
  de: [{ view: "view:solar", title: "Die Karte", text: "Die meisten Sterne dieser Karte stammen aus Gaia DR3." }],
};
SIMS.locGroup = {
  en: [{ view: "sky:Tri", title: "Triangulum", text: "In it lies the Triangulum Galaxy, about 3 million light years away." }],
  de: [{ view: "sky:Tri", title: "Das Dreieck", text: "Darin liegt die Dreiecksgalaxie, etwa 3 Millionen Lichtjahre entfernt." }],
};
SIMS.locMagellan = {
  en: [{ view: "sky:Tuc", title: "Tucana", text: "In it lies the Small Magellanic Cloud, 200,000 light years away." }],
  de: [{ view: "sky:Tuc", title: "Der Tukan", text: "Darin liegt die Kleine Magellansche Wolke, 200.000 Lichtjahre entfernt." }],
};
SIMS.locAndromeda = {
  en: [{ view: "sky:And", title: "Andromeda", text: "In it lies the Andromeda Galaxy, 2.5 million light years away (NASA)." }],
  de: [{ view: "sky:And", title: "Andromeda", text: "Darin liegt die Andromedagalaxie, 2,5 Millionen Lichtjahre entfernt (NASA)." }],
};
SIMS.locApproach = {
  en: [{ view: "sky:And", title: "Andromeda", text: "From this direction our neighbour comes nearer, at about 400,000 km/h (NASA)." }],
  de: [{ view: "sky:And", title: "Andromeda", text: "Aus dieser Richtung kommt unser Nachbar näher, mit etwa 400.000 km/h (NASA)." }],
};
SIMS.galWhat = {
  en: [{ view: "sky:Vir", title: "Virgo", text: "In this direction lies the Sombrero Galaxy, 28 million light years away (NASA)." }],
  de: [{ view: "sky:Vir", title: "Die Jungfrau", text: "In dieser Richtung liegt die Sombrerogalaxie, 28 Millionen Lichtjahre entfernt (NASA)." }],
};
SIMS.galWhirl = {
  en: [{ view: "sky:CVn", title: "Canes Venatici", text: "In this direction lies the Whirlpool Galaxy, 31 million light years away (NASA)." }],
  de: [{ view: "sky:CVn", title: "Die Jagdhunde", text: "In dieser Richtung liegt die Whirlpool-Galaxie, 31 Millionen Lichtjahre entfernt (NASA)." }],
};
SIMS.galHubble = {
  en: [{ view: "sky:UMa", title: "Ursa Major", text: "Near the handle of the Big Dipper lies the Hubble Deep Field." }],
  de: [{ view: "sky:UMa", title: "Der Große Bär", text: "Nahe dem Griff des Großen Wagens liegt das Hubble Deep Field." }],
};
SIMS.galWebb = {
  en: [{ view: "sky:Vol", title: "Volans", text: "Near it lies Webb's first deep field, around the cluster SMACS 0723." }],
  de: [{ view: "sky:Vol", title: "Der Fliegende Fisch", text: "Nahe dabei liegt Webbs erstes tiefes Feld, um den Haufen SMACS 0723." }],
};
SIMS.clWhat = {
  en: [{ view: "sky:Vir", title: "Virgo", text: "In this direction lies the Virgo Cluster, with M87 in the middle." }],
  de: [{ view: "sky:Vir", title: "Die Jungfrau", text: "In dieser Richtung liegt der Virgohaufen, mit M87 in der Mitte." }],
};
SIMS.clDark = {
  en: [{ view: "sky:Com", title: "Coma Berenices", text: "In this direction lies the Coma Cluster, where Zwicky found the puzzle in 1933." }],
  de: [{ view: "sky:Com", title: "Haar der Berenike", text: "In dieser Richtung liegt der Coma-Haufen, an dem Zwicky 1933 das Rätsel fand." }],
};
SIMS.obsBack = {
  en: [{ view: "Proxima Cen", title: "Proxima Centauri", text: "4.24 light years away (NASA table): we see it as it was 4.24 years ago." }],
  de: [{ view: "Proxima Cen", title: "Proxima Centauri", text: "4,24 Lichtjahre entfernt (NASA-Tabelle): Wir sehen sie, wie sie vor 4,24 Jahren war." }],
};
SIMS.obsAge = {
  en: [{ view: "view:solar", title: "The Solar System", text: "About 4.6 billion years old: it came only in the last third of the time of the universe." }],
  de: [{ view: "view:solar", title: "Das Sonnensystem", text: "Etwa 4,6 Milliarden Jahre alt: Es kam erst im letzten Drittel der Zeit des Universums." }],
};
SIMS.bbFuture = {
  en: [{ view: "view:sunend", title: "The end of the Sun", text: "A film in 3D: the Sun swells to a red giant, in about 5 billion years. Much sped up, an artist's picture." }],
  de: [{ view: "view:sunend", title: "Das Ende der Sonne", text: "Ein Film in 3D: Die Sonne bläht sich zum Roten Riesen auf, in etwa 5 Milliarden Jahren. Stark beschleunigt, ein künstlerisches Bild." }],
};
// Japanese and Bulgarian (lernfluss-i18n.js): the views of the cards come from the English list
for (const [step, langs] of Object.entries(SIMS_EXTRA)) {
  for (const [lang, list] of Object.entries(langs)) {
    if (SIMS[step] && list.length === SIMS[step].en.length) SIMS[step][lang] = SIMS[step].en.map((item, i) => ({ ...item, title: list[i][0], text: list[i][1] }));
  }
}
for (const [step, langs] of Object.entries(WHY_EXTRA)) if (WHY[step]) Object.assign(WHY[step], langs);
export const hasSimulation = (step) => step in SIMS;
export function simulateBox(step, lang, show) {
  const items = SIMS[step]?.[lang] ?? SIMS[step]?.en;
  if (!items) return null;
  const ui = phaseUi(lang);
  const box = el("div", "learn-sim");
  for (const item of items) {
    const card = el("div", "learn-sim-card");
    card.append(el("strong", "", item.title), el("p", "", item.text));
    const go = el("button", "uni-primary", ui.start);
    go.type = "button";
    go.addEventListener("click", () => show?.(item.view));
    card.append(go);
    box.append(card);
  }
  return box;
}

// On a phone the play area is long and the answer to a tap appears below the picture, out of sight. An answer, a score or a fact card
// that appears is therefore scrolled into view (only as far as needed). Once per play area: the area is kept and shown again.
const FOLLOW = ".sun-answer, .sun-score, .sun-card, .sun-info > *";
export function followAnswers(root) {
  if (!root || root.dataset.follow) return root;
  root.dataset.follow = "1";
  new MutationObserver((changes) => {
    if (innerWidth > 640) return;
    for (const c of changes)
      for (const n of c.addedNodes)
        if (n.nodeType === 1 && n.matches(FOLLOW)) {
          const target = n.closest(".sun-stagebox") ?? n;
          requestAnimationFrame(() => target.scrollIntoView({ block: "nearest", behavior: "smooth" }));
          return;
        }
  }).observe(root, { childList: true, subtree: true });
  return root;
}
