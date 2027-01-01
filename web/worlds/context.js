// Before each story: the Solar System seen from 45 degrees above, then a zoom to the place, so one knows where one is. After it: a closing thought, read aloud (walk.js).
// For every place: [where on the map, closing thought in German, in English]. The start only names the place and how far it is,
// so that nothing is said twice: the scene itself tells the rest.

const PLACES = {
  apollo11: ["moon", "Zwölf Menschen sind bisher auf dem Mond gegangen, der letzte 1972. Bald sollen wieder welche dort landen.", "Twelve people have walked on the Moon, the last in 1972. Soon others are meant to land there again."],
  shackleton: ["moon", "Wasser heißt Trinken, Atemluft und Treibstoff. Darum soll hier einmal eine Station entstehen.", "Water means drink, air to breathe and fuel. That is why a station is meant to be built here one day."],
  farside: ["moon", "2024 brachte die Sonde Chang’e 6 zum ersten Mal Gestein von der Rückseite zur Erde.", "In 2024 the probe Chang’e 6 brought the first rock from the far side back to the Earth."],
  eclipse: ["moon", "Darum leuchtet der Mond bei einer Finsternis, von der Erde aus gesehen, kupferrot.", "That is why the Moon glows copper red during an eclipse, seen from the Earth."],
  bennu: ["earth", "Die Körner aus Bennu werden noch jahrzehntelang untersucht.", "The grains from Bennu will be studied for decades to come."],
  apophis: ["earth", "So nah kommt ein so großer Brocken nur alle paar tausend Jahre.", "A rock this big comes this close only once in a few thousand years."],
  venera: ["venus", "Seit 1985 ist nichts mehr auf der Venus gelandet.", "Nothing has landed on Venus since 1985."],
  venusclouds: ["venus", "Vielleicht fliegen eines Tages Labore durch diese Wolken.", "One day laboratories may float through these clouds."],
  mercury: ["mercury", "Die europäisch-japanische Sonde BepiColombo soll ihn genau erforschen.", "The European and Japanese probe BepiColombo is meant to study it closely."],
  parker: ["sun", "Was Parker misst, hilft, Sonnenstürme vorherzusagen, die Funk und Stromnetze stören können.", "What Parker measures helps to forecast solar storms that can upset radio and power grids."],
  jezero: ["mars", "Die Röhrchen sollen eines Tages zur Erde. Wie und wann, ist noch offen.", "The tubes are meant to reach the Earth one day. How and when is still open."],
  olympus: ["mars", "Er wurde so groß, weil der Mars keine wandernden Platten hat: Die Lava kam immer an derselben Stelle hoch.", "It grew so large because Mars has no moving plates: the lava always came up in the same place."],
  valles: ["mars", "Auf der Erde würde dieser Graben von Lissabon bis Moskau reichen.", "On the Earth this rift would reach from Lisbon to Moscow."],
  marsevening: ["mars", "Auf der Erde ist es umgekehrt: blauer Himmel am Tag, rote Sonne am Abend.", "On the Earth it is the other way round: a blue sky by day, a red Sun in the evening."],
  phobos: ["mars", "Noch hat keine Sonde diesen Mond betreten.", "No probe has yet set down on this moon."],
  beltflight: ["belt", "Alle zusammen wiegen nur etwa 3 Prozent unseres Mondes.", "All together they weigh only about 3 percent of our Moon."],
  vesta: ["belt", "Die Sonde Dawn umkreiste Vesta 2011 und 2012 und vermaß den Berg.", "The Dawn probe orbited Vesta in 2011 and 2012 and measured the mountain."],
  occator: ["belt", "Vielleicht liegt tief unten noch heute salzige Lauge.", "Salty brine may still lie deep down today."],
  ahuna: ["belt", "Ähnliche Eisvulkane vermutet man auf Pluto.", "Similar ice volcanoes are suspected on Pluto."],
  miranda: ["uranus", "Nur eine Sonde war je hier: Voyager 2, 1986. Ein Sturz von der Kante dauerte etwa zwölf Minuten.", "Only one probe has been here: Voyager 2, in 1986. A fall from the edge would take about twelve minutes."],
  triton: ["neptune", "Seit 1989 war keine Sonde mehr hier. Vielleicht gibt es die Fontänen noch heute.", "No probe has been back since 1989. The fountains may still be there today."],
  iapetus: ["saturn", "Eine Idee zur Naht: Vielleicht fiel einst ein Ring auf den Mond.", "One idea about the seam: a ring may once have fallen onto the moon."],
  mimas: ["saturn", "So kann selbst ein kleiner, alt aussehender Mond noch Überraschungen verbergen.", "So even a small, old-looking moon can still hide surprises."],
  arrokoth: ["kuiper", "New Horizons fliegt weiter hinaus und funkt noch immer.", "New Horizons flies on outwards and is still calling home."],
  rosetta: ["belt", "Der Komet zieht weiter seine Runden, etwa alle sechseinhalb Jahre um die Sonne.", "The comet keeps going round, once about every six and a half years."],
  lavatube: ["moon", "2024 zeigten Radardaten, dass von so einem Loch wirklich ein Gang weitergeht.", "In 2024 radar data showed that a passage really does lead on from such a hole."],
  co2jets: ["mars", "Jeden Frühling beginnt das Schauspiel von vorn.", "Every spring the show starts over."],
  aurora: ["earth", "Auch Jupiter und Saturn haben Polarlichter.", "Jupiter and Saturn have auroras too."],
  moonbirth: ["earth", "Der Mond entfernt sich bis heute, rund 3,8 cm im Jahr.", "The Moon is still moving away, about 3.8 cm a year."],
  chelyabinsk: ["earth", "So kleine Brocken sind schwer zu entdecken. Neue Teleskope suchen sie, damit wir früher gewarnt sind.", "Rocks this small are hard to spot. New telescopes look for them, so that we are warned sooner."],
  cassini: ["saturn", "Cassini fand Geysire auf dem Mond Enceladus. Darunter liegt ein Ozean, in dem Leben möglich sein könnte.", "Cassini found geysers on the moon Enceladus. Under them lies an ocean where life might be possible."],
  galileo: ["jupiter", "Sie fand weniger Wasser als erwartet. Solche Messungen helfen zu verstehen, wie Jupiter entstanden ist.", "It found less water than expected. Measurements like these help to understand how Jupiter formed."],
  juno: ["jupiter", "Juno blickt auch unter die Wolken und misst, wie tief die Stürme reichen.", "Juno also looks beneath the clouds and measures how deep the storms go."],
  uranus: ["uranus", "Nur Voyager 2 war dort, 1986. Viele Forscher wünschen sich eine neue Mission.", "Only Voyager 2 has been there, in 1986. Many researchers wish for a new mission."],
  neptune: ["neptune", "Voyager 2 flog 1989 vorbei. Seitdem sehen wir ihn nur aus der Ferne.", "Voyager 2 flew past in 1989. Since then we have only seen it from afar."],
  atlas3i: ["mars", "Er fliegt wieder hinaus und kommt nie zurück. Neue Teleskope werden mehr solche Gäste finden.", "It flies out again and never returns. New telescopes will find more such guests."],
  voyager: ["beyond", "Ihre Instrumente werden nach und nach abgeschaltet. Doch sie und ihre Schallplatte fliegen weiter, für Milliarden Jahre.", "Its instruments are being switched off one by one. Yet it flies on with its golden record for billions of years."],
  redgiant: ["sun", "Aus dem Staub alter Sterne sind neue Sterne, Planeten und wir entstanden. Auch unsere Sonne gibt ihn weiter.", "From the dust of old stars came new stars, planets and us. Our Sun will pass it on as well."],
  saturnfive: ["earth", "Bis heute sind die Fußspuren der Menschen, die sie zum Mond brachte, dort zu sehen.", "The footprints of the people it carried to the Moon are still there today."],
  leonids: ["earth", "Jedes Jahr im November kommen ein paar von ihnen wieder.", "Every year in November a few of them come back."],
  totality: ["earth", "Der Mond entfernt sich langsam. In vielen Millionen Jahren wird er die Sonne nicht mehr ganz verdecken.", "The Moon is slowly moving away. In many millions of years it will no longer cover the Sun completely."],
  spacewalk: ["earth", "Die Station ist oft als heller Punkt zu sehen. Vielleicht zieht sie heute Abend über dich hinweg.", "The station can often be seen as a bright dot. Perhaps it passes over you tonight."],
  reentry: ["earth", "Auch die Menschen, die einmal vom Mars heimkommen, müssen durch dieses Feuer.", "People who one day come home from Mars will have to pass through this fire too."],
  earthrise: ["moon", "Das Bild half, dass Menschen anfingen, ihren Planeten zu schützen.", "The picture helped people begin to protect their planet."],
  skycrane: ["mars", "Du kannst weiterfahren. Irgendwo in diesem Gestein liegt vielleicht die Antwort, ob wir allein sind.", "You can drive on. Somewhere in this rock may lie the answer whether we are alone."],
  marsflood: ["mars", "Ein Teil des Wassers liegt bis heute als Eis im Boden des Mars.", "Part of the water still lies as ice in the ground of Mars."],
  orion: ["beyond", "Mit bloßem Auge siehst du ihn als matten Fleck, im Schwert des Orion.", "You can see it with the naked eye as a faint smudge, in the sword of Orion."],
  omegacen: ["beyond", "Von dort gesehen wäre unsere Sonne nur ein schwacher Punkt unter Millionen.", "Seen from there, our Sun would be a faint dot among millions."],
  nova: ["beyond", "Schau im Sommer zur Nördlichen Krone. Eines Nachts steht dort ein Stern mehr.", "Look at the Northern Crown in summer. One night there will be one star more."],
  lightecho: ["beyond", "Der Blitz von damals ist noch immer unterwegs.", "The flash from back then is still on its way."],
  heatwave: ["beyond", "In 111 Tagen beginnt alles von vorn.", "In 111 days it all begins again."],
  gammaburst: ["beyond", "Sein Licht brach auf, als es auf der Erde nur einfaches, winziges Leben gab.", "Its light set out when there was only simple, tiny life on the Earth."],
  stars2: ["beyond", "2034 kommt er dem Schwarzen Loch wieder ganz nahe.", "In 2034 it will come very close to the black hole again."],
  quasar: ["beyond", "So hell wuchsen Schwarze Löcher vor allem, als das Universum jung war.", "Black holes grew this brightly mostly when the universe was young."],
  plunge: ["beyond", "Die Erde ist sicher. Das nächste bekannte Schwarze Loch ist über tausend Lichtjahre entfernt.", "The Earth is safe. The nearest known black hole is more than a thousand light years away."],
  firststars: ["beyond", "Mit ihnen begann alles, was leuchtet.", "Everything that shines began with them."],
  iofire: ["jupiter", "Die Sonde Juno flog Ende 2023 und Anfang 2024 dicht an Io vorbei und sah dort Seen aus Lava.", "The Juno probe flew close past Io at the end of 2023 and early in 2024 and saw lakes of lava there."],
  daphnis: ["saturn", "Auch junge Planeten ziehen wohl solche Lücken in die Staubscheiben um ihre Sterne.", "Young planets probably plough gaps like this into the discs of dust round their stars too."],
  enceladusjets: ["saturn", "Eine Sonde könnte hier Meerwasser untersuchen, ohne ein einziges Loch zu bohren.", "A probe could study sea water here without drilling a single hole."],
  europaglow: ["jupiter", "Die Sonde Europa Clipper ist unterwegs und soll ab 2030 nachsehen.", "The probe Europa Clipper is on its way and is meant to take a look from 2030 on."],
  dustdevil: ["mars", "Staubteufel fegten sogar die Solarzellen des Rovers Spirit sauber. So konnte er jahrelang weiterfahren.", "Dust devils even swept the solar panels of the Spirit rover clean. So it could drive on for years."],
};

const FAR = {
  de: { sun: "150 Millionen km von der Erde", moon: "384.000 km von der Erde", mercury: "58 Millionen km von der Sonne", venus: "108 Millionen km von der Sonne", earth: "150 Millionen km von der Sonne", mars: "228 Millionen km von der Sonne", belt: "zwischen Mars und Jupiter", jupiter: "778 Millionen km von der Sonne", saturn: "1,4 Milliarden km von der Sonne", uranus: "2,9 Milliarden km von der Sonne", neptune: "4,5 Milliarden km von der Sonne", kuiper: "jenseits von Neptun", beyond: "hinter allen Planeten" },
  en: { sun: "150 million km from the Earth", moon: "384,000 km from the Earth", mercury: "58 million km from the Sun", venus: "108 million km from the Sun", earth: "150 million km from the Sun", mars: "228 million km from the Sun", belt: "between Mars and Jupiter", jupiter: "778 million km from the Sun", saturn: "1.4 billion km from the Sun", uranus: "2.9 billion km from the Sun", neptune: "4.5 billion km from the Sun", kuiper: "beyond Neptune", beyond: "past all the planets" },
};

// bodies whose place is not that of their neighbour on the map
const WHERE = {
  bennu: { de: "Zieht um die Sonne, nahe an der Erdbahn", en: "Circles the Sun, close to the Earth's orbit" },
  apophis: { de: "An diesem Tag nur 32.000 km über der Erde", en: "That day only 32,000 km above the Earth" },
  spacewalk: { de: "400 km über der Erde", en: "400 km above the Earth" },
  orion: { de: "Rund 1.350 Lichtjahre entfernt", en: "About 1,350 light years away" },
  omegacen: { de: "Rund 17.000 Lichtjahre entfernt", en: "About 17,000 light years away" },
  nova: { de: "Rund 3.000 Lichtjahre entfernt", en: "About 3,000 light years away" },
  lightecho: { de: "Rund 20.000 Lichtjahre entfernt", en: "About 20,000 light years away" },
  heatwave: { de: "Rund 217 Lichtjahre entfernt", en: "About 217 light years away" },
  gammaburst: { de: "Rund 2 Milliarden Lichtjahre entfernt", en: "About 2 billion light years away" },
  stars2: { de: "Rund 27.000 Lichtjahre entfernt", en: "About 27,000 light years away" },
  quasar: { de: "Sein Licht war über 12 Milliarden Jahre unterwegs", en: "Its light travelled for more than 12 billion years" },
  plunge: { de: "In der Mitte einer Galaxie", en: "In the middle of a galaxy" },
  firststars: { de: "Über 13 Milliarden Jahre in der Vergangenheit", en: "More than 13 billion years in the past" },
};

// where the place is a body of its own, the start names it, not the planet it belongs to on the map
const NAMES = {
  bennu: "Bennu", apophis: "Apophis", phobos: "Phobos", vesta: "Vesta", occator: "Ceres", ahuna: "Ceres", miranda: "Miranda", triton: "Triton",
  iapetus: "Iapetus", mimas: "Mimas", arrokoth: "Arrokoth", rosetta: { de: "Komet 67P", en: "Comet 67P" }, atlas3i: "3I/ATLAS", voyager: "Voyager 1",
  iofire: "Io", daphnis: "Daphnis", enceladusjets: "Enceladus", europaglow: "Europa",
  quasar: { de: "Weit hinter unserer Galaxie", en: "Far beyond our galaxy" },
  gammaburst: { de: "Weit hinter unserer Galaxie", en: "Far beyond our galaxy" }, firststars: { de: "Im jungen Universum", en: "In the young universe" },
};

const WORDS = {
  de: { skip: "Antippen überspringt", scale: "Größen und Abstände nicht maßstäblich", home: "Erde (hier sind wir)", map: ["Sonne", "Merkur", "Venus", "Erde", "Mars", "Gürtel", "Jupiter", "Saturn", "Uranus", "Neptun", "Kuiper", "Sterne"], moon: "Mond" },
  en: { skip: "Tap to skip", scale: "Sizes and distances not to scale", home: "Earth (we are here)", map: ["Sun", "Mercury", "Venus", "Earth", "Mars", "Belt", "Jupiter", "Saturn", "Uranus", "Neptune", "Kuiper", "Stars"], moon: "Moon" },
};
const LONG = { "Gürtel": "Asteroidengürtel", Belt: "Asteroid belt", Kuiper: "Kuipergürtel", "Sterne": "Zwischen den Sternen", Stars: "Among the stars" };
const STOPS = ["sun", "mercury", "venus", "earth", "mars", "belt", "jupiter", "saturn", "uranus", "neptune", "kuiper", "beyond"];
// the pictures: maps and photographs of the space probes (see THIRD_PARTY_NOTICES.md); "map" is wrapped round a ball
const PICTURES = {
  sun: { photo: "planets/sonne.webp" },
  mercury: { map: "mercury_2k.webp" },
  venus: { clouds: true },
  earth: { map: "earth_day.jpg" },
  moon: { map: "moon.jpg" },
  mars: { map: "mars_2k.jpg" },
  belt: { map: "ceres.jpg", rocks: true },
  jupiter: { map: "jupiter.jpg" },
  saturn: { photo: "planets/saturn.webp" },
  uranus: { photo: "planets/uranus.webp" },
  neptune: { photo: "planets/neptun.webp" },
  kuiper: { map: "pluto_2k.webp" },
  beyond: { sky: "milkyway_2k.jpg" },
  // the moons of other planets, cut out of photographs of the probes
  // Bennu: a spinning top with a ridge round the middle, very dark; Apophis: longish, two bumps, grey brown
  bennu: { rock: 7, colour: [128, 118, 108], axes: [1, 0.9, 1], top: 0.34, rough: 0.16, stones: 190, lean: -0.25 },
  apophis: { rock: 3, colour: [172, 148, 122], axes: [1.28, 0.74, 0.86], waist: 0.3, rough: 0.2, stones: 90, lean: -0.5 },
  phobos: { photo: "monde/phobos.webp" },
  miranda: { photo: "monde/miranda.webp" },
  triton: { photo: "monde/triton.webp" },
  iapetus: { photo: "monde/iapetus.webp" },
  mimas: { photo: "monde/mimas.webp" },
  iofire: { map: "io.jpg" },
  europaglow: { map: "europa_2k.webp" },
  enceladusjets: { map: "enceladus.jpg" },
  // Daphnis: a small bright walnut with a ridge round the middle
  daphnis: { rock: 5, colour: [206, 198, 184], axes: [1.12, 0.74, 0.84], top: 0.12, rough: 0.1, stones: 16, lean: -0.3 },
};

const images = new Map();
function image(file) {
  if (!images.has(file))
    images.set(file, new Promise((done, fail) => {
      const img = new Image();
      img.onload = () => done(img);
      img.onerror = fail;
      img.src = new URL(`../textures/${file}`, import.meta.url).href;
    }));
  return images.get(file);
}

// The map is looked at from 45 degrees above: the orbits are flattened, we see the planets from a little to the north,
// and each one is lit from where the Sun stands on the map (`sun`: its direction there, in radians).
const TILT = Math.SQRT1_2;
const fromSun = (sun) => {
  const x_ = Math.cos(sun), f = Math.sin(sun) * TILT;
  return (x, y, z) => 0.14 + 1.05 * Math.max(0, x * x_ + y * f + z * f);
};

// a ball seen from outside, lit from the upper left (or as lightAt says)
function ball(ctx, x0, y0, size, colourAt, lightAt = (x, y, z) => 0.18 + 0.95 * Math.max(0, -0.45 * x - 0.4 * y + 0.8 * z)) {
  const n = Math.round(size), out = ctx.createImageData(n, n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * 2 - 1, y = ((j + 0.5) / n) * 2 - 1, r = Math.hypot(x, y);
      if (r >= 1) continue;
      const z = Math.sqrt(1 - r * r), light = lightAt(x, y, z);
      const [red, green, blue] = colourAt(x, y, z);
      out.data.set([red * light, green * light, blue * light, Math.min(1, (1 - r) * n * 0.5) * 255], (j * n + i) * 4);
    }
  const layer = document.createElement("canvas");
  layer.width = layer.height = n;
  layer.getContext("2d").putImageData(out, 0, 0);
  ctx.drawImage(layer, x0, y0);
}

// a small asteroid, far too small for any map: its true shape is looked at point by point, with boulders that cast light and shade
function rockPicture(ctx, n, spec, sun) {
  const hash = (x, y, z) => ((Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + spec.rock * 9.1) * 43758.5453) % 1 + 1) % 1;
  const soft = (x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (v) => v * v * (3 - 2 * v);
    const u = f(x - i), v = f(y - j), w = f(z - k), mix = (a, b, t) => a + (b - a) * t;
    const at = (a, b, c) => hash(i + a, j + b, k + c);
    return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v), mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v), w);
  };
  const stones = Array.from({ length: spec.stones }, (_, i) => {
    const y = hash(i, 1, 2) * 2 - 1, a = hash(i, 3, 4) * 6.2832, r = Math.sqrt(1 - y * y);
    return [Math.cos(a) * r, y, Math.sin(a) * r, 0.035 + hash(i, 5, 6) ** 3 * 0.17];
  });
  // the distance of the surface from the middle, in the direction (x, y, z)
  const reach = (x, y, z) => {
    let r = 1 / Math.hypot(x / spec.axes[0], y / spec.axes[1], z / spec.axes[2]);
    if (spec.top) r *= 1 - spec.top / 2 + spec.top * (1 - Math.abs(y));
    if (spec.waist) r *= 1 - spec.waist * Math.exp(-((x - 0.12) ** 2) / 0.05);
    r *= 1 + (soft(x * 2.3, y * 2.3, z * 2.3) - 0.5) * spec.rough * 2 + (soft(x * 7, y * 7, z * 7) - 0.5) * spec.rough * 0.6 + (soft(x * 17, y * 17, z * 17) - 0.5) * 0.05;
    for (const [sx, sy, sz, size] of stones) {
      const d = (x - sx) ** 2 + (y - sy) ** 2 + (z - sz) ** 2;
      if (d < size * size) r += Math.sqrt(size * size - d) * 0.42;
    }
    return r;
  };
  const wide = 1.34, cs = Math.cos(spec.lean), sn = Math.sin(spec.lean), depth = new Float32Array(n * n).fill(NaN), colour = new Float32Array(n * n);
  const inside = (X, Y, Z) => {
    // the body is turned a little, its axis leaning towards us
    const x = X * cs - Y * sn, y0 = X * sn + Y * cs, y = y0 * 0.88 + Z * 0.47, z = Z * 0.88 - y0 * 0.47;
    const d = Math.hypot(x, y, z);
    return d < 1e-4 || d < reach(x / d, y / d, z / d);
  };
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const X = (((i + 0.5) / n) * 2 - 1) * wide, Y = -(((j + 0.5) / n) * 2 - 1) * wide;
      if (X * X + Y * Y > 1.9) continue;
      for (let Z = 1.5; Z > -1.5; Z -= 0.075) {
        if (!inside(X, Y, Z)) continue;
        let out = Z + 0.075, in_ = Z;
        for (let k = 0; k < 6; k++) {
          const half = (out + in_) / 2;
          if (inside(X, Y, half)) in_ = half;
          else out = half;
        }
        depth[j * n + i] = in_;
        colour[j * n + i] = 0.72 + soft(X * 9, Y * 9, in_ * 9) * 0.4 + (hash(i >> 1, j >> 1, 3) - 0.5) * 0.14;
        break;
      }
    }
  const out = ctx.createImageData(n, n), lx = Math.cos(sun) * 0.82, ly = -Math.sin(sun) * 0.82 * TILT, lz = 0.57, pixel = (2 * wide) / n;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const at = j * n + i, Z = depth[at];
      if (Number.isNaN(Z)) continue;
      const z = (k, m) => (k >= 0 && k < n && m >= 0 && m < n && !Number.isNaN(depth[m * n + k]) ? depth[m * n + k] : Z - pixel * 3);
      const nx = z(i - 1, j) - z(i + 1, j), ny = z(i, j + 1) - z(i, j - 1), nz = pixel * 2, len = Math.hypot(nx, ny, nz);
      let lit = Math.max(0, (nx * lx + ny * ly + nz * lz) / len);
      // the shadow of the higher ground towards the Sun
      for (let s = 2; s < n * 0.12 && lit > 0; s += 3) if (z(i + Math.round((lx * s) / 0.82), j - Math.round((ly * s) / 0.82)) > Z + s * pixel * 0.75) lit *= 0.35;
      const light = (0.16 + 1.15 * lit) * colour[at];
      out.data.set([spec.colour[0] * light, spec.colour[1] * light, spec.colour[2] * light, 255], at * 4);
    }
  ctx.putImageData(out, 0, 0);
}

async function picture(name, css, sun = 0) {
  const spec = PICTURES[name], canvas = document.createElement("canvas");
  const n = Math.round(css * Math.min(2, devicePixelRatio || 1));
  canvas.width = n, canvas.height = n;
  Object.assign(canvas.style, { width: `${css}px`, height: `${css}px` });
  const ctx = canvas.getContext("2d");
  if (name === "saturn") {
    const whole = n * 2, mid = whole / 2, R = n * 0.44;
    canvas.width = canvas.height = whole;
    Object.assign(canvas.style, { width: `${css * 2}px`, height: `${css * 2}px` });
    // [inner, outer (in planet radii), colour, how dense]: C ring, B ring, the Cassini gap, A ring with the Encke gap
    const bands = [[1.24, 1.52, "150,138,116", 0.45], [1.53, 1.95, "226,208,168", 0.95], [2.02, 2.2, "206,190,156", 0.8], [2.22, 2.27, "190,176,146", 0.7]];
    // one half of the rings: the far one (behind the planet) or the near one (in front of it)
    const half = (from_, to_) => {
      const layer = document.createElement("canvas");
      layer.width = layer.height = whole;
      const g = layer.getContext("2d");
      g.translate(mid, mid);
      g.scale(1, TILT);
      for (const [from, to, colour, dense] of bands)
        for (let r = from; r < to; r += 0.012) {
          g.strokeStyle = `rgba(${colour},${dense * (0.72 + 0.28 * Math.sin(r * 140) * Math.sin(r * 57))})`;
          g.lineWidth = R * 0.0135;
          g.beginPath(), g.arc(0, 0, R * r, from_, to_), g.stroke();
        }
      // the shadow of the planet falls across the rings, away from the Sun
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = "rgba(0,0,0,0.7)";
      g.rotate(sun + Math.PI);
      g.fillRect(0, -R, mid, R * 2);
      ctx.drawImage(layer, 0, 0);
    };
    half(Math.PI, Math.PI * 2);
    ball(ctx, mid - R, mid - R, R * 2, (x, y, z) => {
      const lat = -y * TILT + z * TILT, k = 1 + 0.09 * Math.sin(lat * 34) + 0.05 * Math.sin(lat * 89);
      return lat > 0.92 ? [168 * k, 150 * k, 122 * k] : [222 * k, 198 * k, 150 * k];
    }, fromSun(sun));
    half(0, Math.PI);
  } else if (spec.rock) {
    rockPicture(ctx, n, spec, sun);
  } else if (spec.clouds) {
    // Venus: thick, pale cream clouds in swirled belts, with the dark sideways Y that probes photograph
    const hash = (i, j) => { const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return h - Math.floor(h); };
    const soft = (x, y) => {
      const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
      return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
    };
    const fine = (x, y) => soft(x, y) * 0.55 + soft(x * 2.3, y * 2.3) * 0.3 + soft(x * 5.1, y * 5.1) * 0.15;
    ball(ctx, 0, 0, n, (x, y, z) => {
      const north = -y * TILT + z * TILT, warp = fine(x * 2.5 + 7, north * 4) - 0.5;
      const band = fine(x * 1.6 + warp * 2, (north + warp * 0.25) * 9) - 0.5;
      const arm = Math.abs(north - 0.42 * Math.max(0, x + 0.25) ** 0.8 * Math.sign(north) + warp * 0.22);
      const dark = Math.exp(-((arm / 0.13) ** 2)) * 0.2 * Math.max(0, 1 - north * north * 2.2);
      const k = 1 + band * 0.3 - dark + Math.max(0, Math.abs(north) - 0.55) * 0.25;
      return [246 * k, 224 * k * (1 - dark * 0.15), 176 * k * (1 - dark * 0.45)];
    }, (x, y, z) => (0.5 + 0.6 * fromSun(sun)(x, y, z)) * (0.62 + 0.38 * Math.sqrt(Math.max(0, z))));
  } else if (spec.photo) {
    // a photograph, already cut out; Saturn is wider than high because of its rings
    const img = await image(spec.photo);
    canvas.width = Math.round((n * img.width) / img.height);
    canvas.style.width = `${(css * img.width) / img.height}px`;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, n);
    if (["uranus", "neptune"].includes(name)) {
      // these are even discs: the side away from the Sun goes into night
      ctx.globalCompositeOperation = "source-atop";
      const w = canvas.width / 2, h = n / 2, dx = Math.cos(sun) * w, dy = Math.sin(sun) * TILT * h;
      const night = ctx.createLinearGradient(w - dx, h - dy, w + dx, h + dy);
      night.addColorStop(0.15, "rgba(0,2,10,0.88)");
      night.addColorStop(0.62, "rgba(0,2,10,0)");
      ctx.fillStyle = night;
      ctx.fillRect(0, 0, canvas.width, n);
    }
  } else {
    const img = await image(spec.map ?? spec.sky);
    if (spec.sky) {
      ctx.beginPath(), ctx.arc(n / 2, n / 2, n / 2, 0, 6.2832), ctx.clip();
      ctx.drawImage(img, img.width * 0.5 - img.height * 0.3, img.height * 0.2, img.height * 0.6, img.height * 0.6, 0, 0, n, n);
    } else {
      const flat = document.createElement("canvas");
      flat.width = 768, flat.height = 384;
      const f = flat.getContext("2d", { willReadFrequently: true });
      f.drawImage(img, 0, 0, 768, 384);
      const pixels = f.getImageData(0, 0, 768, 384).data;
      const onBall = (x0, y0, size, turn) =>
        ball(ctx, x0, y0, size, (x, y, z) => {
          // seen from 45 degrees north of the equator
          const north = -y * TILT + z * TILT, ahead = z * TILT + y * TILT;
          const u = (Math.atan2(x, ahead) / 6.2832 + turn + 1) % 1, v = Math.acos(Math.max(-1, Math.min(1, north))) / Math.PI;
          const at = (Math.min(383, Math.floor(v * 384)) * 768 + Math.min(767, Math.floor(u * 768))) * 4;
          return [pixels[at], pixels[at + 1], pixels[at + 2]];
        }, fromSun(sun));
      if (spec.rocks) {
        // the belt: the dwarf planet Ceres among small rocks
        onBall(n * 0.2, n * 0.2, n * 0.6, 0.5);
        [[0.02, 0.1, 0.17], [0.78, 0.04, 0.12], [0.8, 0.66, 0.2], [0.1, 0.74, 0.13], [0.46, 0.86, 0.09]].forEach(([x, y, size], k) => onBall(n * x, n * y, n * size, k * 0.23));
      } else onBall(0, 0, n, name === "earth" ? 0.55 : 0.5);
    }
  }
  return canvas;
}

export const CONTEXT_CSS = `
.kl-story { position: absolute; inset: 0; color: #eef2fa; text-align: center; box-sizing: border-box; }
.kl-story h3 { color: #fff; }
.kl-view > .kl-story.kl-flight { z-index: 6; display: block; padding: 0; overflow: hidden; cursor: pointer; background: #02040a; transition: opacity 0.7s; }
.kl-view:has(.kl-flight) > .island-bar { z-index: 7; }
.kl-view:has(.kl-flight) > :is(.kl-card, .kl-right, .kl-stick, .kl-credit, .kl-lift) { visibility: hidden; }
.kl-flight > * { transition: opacity 0.6s; }
.kl-flight.loading > * { opacity: 0; }
.kl-flight .kl-sky { position: absolute; inset: 0; background: url("${new URL("../textures/milkyway_2k.jpg", import.meta.url).href}") center / cover; opacity: 0.3; }
.kl-flight .kl-orbits { width: 100%; height: 100%; position: absolute !important; left: 0; top: 0; }
.kl-story .kl-flight-stop { position: absolute; left: 0; top: 0; width: 0; height: 0; padding: 0; border: 0; background: none; max-width: none; overflow: visible; }
.kl-flight-stop canvas { position: absolute !important; left: 0; top: 0; max-width: none; transform-origin: 0 0; filter: drop-shadow(0 0 14px rgba(127,212,255,0.3)); }
.kl-flight-stop b { position: absolute; left: 0; top: 0; white-space: nowrap; font-size: 11px; font-weight: 500; color: #aab6d0; }
.kl-flight-stop.here b { font-size: 14px; font-weight: 700; color: #7fd4ff; }
.kl-flight .kl-words { position: absolute; left: 0; right: 0; bottom: 0; padding: 14px 18px 22px; background: linear-gradient(transparent, rgba(2,4,10,0.9) 40%); opacity: 0; transition: opacity 0.6s; }
.kl-flight .kl-words h3 { font-size: 30px; margin: 0; }
.kl-flight .kl-words p { margin: 6px 0 10px; font-size: 16px; }
.kl-flight .kl-words small { color: #8794b0; font-size: 12px; }
`;

export function story(id, lang) {
  const entry = PLACES[id];
  if (!entry) return null;
  const [spot, de, en] = entry;
  const tongue = lang === "de" ? "de" : "en", words = WORDS[lang] ?? WORDS.en;
  const moon = spot === "moon", stop = STOPS.indexOf(moon ? "earth" : spot);
  const map = words.map[stop], own = NAMES[id];
  const name = own?.[tongue] ?? own ?? (moon ? words.moon : LONG[map] ?? map);
  // the small body the flight ends at, beside its planet
  const sat = moon ? "moon" : PICTURES[id] ? id : null;
  return { words, name, sat, where: WHERE[id]?.[tongue] ?? FAR[tongue][spot], outro: tongue === "de" ? de : en, stop, moon };
}

// where each place lies in the view from above: [distance from the Sun as drawn, direction in degrees, size on screen]; not to scale
const ORBITS = {
  sun: [0, 0, 30], mercury: [0.13, 30, 9], venus: [0.21, 150, 13], earth: [0.29, 250, 15], mars: [0.37, 335, 11], belt: [0.46, 75, 13],
  jupiter: [0.58, 196, 27], saturn: [0.7, 15, 22], uranus: [0.81, 300, 18], neptune: [0.91, 118, 18], kuiper: [1.0, 228, 11], beyond: [1.14, 52, 16],
};

// the Solar System from above, then the zoom to the place; a tap ends it at once
function flight(tale, done, busy) {
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };
  const target = tale.sat ?? STOPS[tale.stop], parent = tale.moon ? "earth" : STOPS[tale.stop];
  const label = (name) => (name === tale.sat ? tale.name : name === "earth" && target !== "earth" && !tale.moon ? tale.words.home : tale.words.map[STOPS.indexOf(name)]);
  const at = (name) => {
    const [far, turn] = ORBITS[name === tale.sat ? parent : name], a = (turn * Math.PI) / 180;
    const x = Math.cos(a) * far, y = Math.sin(a) * far;
    // a moon beside its planet (farther out where rings lie between)
    const out = parent === "saturn" ? 1.3 : 1;
    return name === tale.sat ? [x - 0.1 * out, y + 0.07 * out] : [x, y];
  };
  const shade = make("div", "kl-story kl-flight loading"), sky = make("div", "kl-sky"), lines = make("canvas", "kl-orbits"), words = make("div", "kl-words");
  words.append(make("h3", "", tale.name), make("p", "", tale.where), make("small", "", `${tale.words.scale} · ${tale.words.skip}`));
  shade.append(sky, lines);
  // a flight towards the place: everything comes nearer by the same measure, so the proportions never change (the Moon
  // stays a good quarter of the Earth), and it ends before the place fills the picture
  const sizeOf = (name) => (name === tale.sat ? ORBITS[parent][2] * 0.27 : ORBITS[name][2]);
  const near = Math.min(60, Math.max(2.6, 240 / sizeOf(target)));
  const bodies = [...STOPS, ...(tale.sat ? [tale.sat] : [])].map((name) => {
    const stop = make("div", `kl-flight-stop${name === target ? " here" : ""}`);
    const small = sizeOf(name), full = Math.min(420, Math.ceil(small * near));
    const toSun = ((ORBITS[name === tale.sat ? parent : name][1] + 180) * Math.PI) / 180;
    const ready = picture(name, full, toSun).then((canvas) => stop.prepend(canvas), () => {});
    stop.append(make("b", "", label(name)));
    shade.append(stop);
    return { name, stop, small, full, ready };
  });
  shade.append(words);
  const calm = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const look = 1.1, zoom = 2.6, hold = 0.3;
  let start = null, over = false;
  const end = () => {
    if (over) return;
    over = true;
    shade.style.opacity = "0";
    shade.style.pointerEvents = "none";
    done();
    setTimeout(() => shade.remove(), 700);
  };
  shade.addEventListener("click", end);
  const step = (now) => {
    if (over) return;
    if (start === null) start = now;
    else if (!shade.isConnected) return;
    const t = (now - start) / 1000;
    const u = calm ? 1 : Math.min(1, Math.max(0, (t - look) / zoom)), e = u * u * (3 - 2 * u);
    const w = shade.clientWidth, h = shade.clientHeight, ratio = Math.min(2, devicePixelRatio || 1);
    if (w) {
      // the whole system fits; then the view flies to the place
      const base = Math.min(w * 0.455, h * 0.5), mid = [w / 2, h * 0.45], goal = at(target);
      const grow = Math.pow(near, e);
      const place = [mid[0] + goal[0] * base * (1 - e), mid[1] + goal[1] * TILT * base * (1 - e)];
      const screen = ([x, y]) => [place[0] + (x - goal[0]) * base * grow, place[1] + (y - goal[1]) * TILT * base * grow];
      if (lines.width !== Math.round(w * ratio)) (lines.width = Math.round(w * ratio)), (lines.height = Math.round(h * ratio));
      const g = lines.getContext("2d");
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, w, h);
      const [cx, cy] = screen([0, 0]);
      g.lineWidth = 1;
      for (const name of STOPS.slice(1, -1)) {
        const radius = ORBITS[name][0] * base * grow;
        g.strokeStyle = name === "earth" ? "rgba(127,212,255,0.55)" : "rgba(150,170,210,0.25)";
        g.beginPath(), g.ellipse(cx, cy, radius, radius * TILT, 0, 0, 6.2832), g.stroke();
        // the two belts are swarms of small bodies
        if (name === "belt" || name === "kuiper") {
          g.fillStyle = "rgba(190,180,165,0.65)";
          for (let k = 0; k < 340; k++) {
            const a = k * 2.39996, r = radius * (1 + (((k * 37) % 29) / 29 - 0.5) * 0.09);
            g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r * TILT, 1.3, 1.3);
          }
        }
      }
      if (tale.sat) {
        const [ex, ey] = screen(at(parent));
        g.strokeStyle = "rgba(200,210,230,0.4)";
        const round_ = Math.hypot(0.1, 0.07) * (parent === "saturn" ? 1.3 : 1) * base * grow;
        g.beginPath(), g.ellipse(ex, ey, round_, round_ * TILT, 0, 0, 6.2832), g.stroke();
      }
      for (const body of bodies) {
        const here = body.name === target, [x, y] = screen(at(body.name));
        const size = body.small * grow;
        body.stop.style.transform = `translate(${x}px, ${y}px)`;
        const canvas = body.stop.querySelector("canvas");
        if (canvas) {
          canvas.style.transform = `scale(${size / body.full}) translate(-50%, -50%)`;
        }
        const name = body.stop.lastChild, wide = body.name === "saturn" ? size * 2 : size; // (with its rings)
        // beside the Moon the Earth carries its name above itself
        name.style.transform = `translate(-50%, ${tale.sat && body.name === parent ? -wide / 2 - 16 : wide / 2 + 3}px)`;
        name.style.opacity = String(here ? 1 - Math.max(0, (e - 0.8) * 5) : body.name === tale.sat ? 0 : Math.max(0, 1 - e * 2.5));
        // a ring that beats round the place one is going to
        if (here && e < 0.75) {
          g.strokeStyle = `rgba(127,212,255,${(1 - e / 0.75) * (0.55 + 0.45 * Math.sin(t * 7))})`;
          g.lineWidth = 2;
          g.beginPath(), g.arc(x, y, wide / 2 + 8 + Math.sin(t * 7) * 2, 0, 6.2832), g.stroke();
        }
      }
    }
    words.style.opacity = u > 0.75 ? "1" : "0";
    // only now is everything in its place
    if (w) shade.classList.remove("loading");
    // (it waits for the place to be said to its end, but not for ever)
    if (t > (calm ? 1.5 : look + zoom) + hold && (t > 9 || !busy())) return end();
    requestAnimationFrame(step);
  };
  // the clock starts once the pictures are there, the sky too: until then it is simply dark
  Promise.all([image("milkyway_2k.jpg").catch(() => {}), ...bodies.map((b) => b.ready)]).then(() => requestAnimationFrame(step));
  return shade;
}

// the start of a story; done() is called when the flight has arrived (or was skipped)
export function storyCard(tale, done, busy = () => false) {
  return flight(tale, done, busy);
}
