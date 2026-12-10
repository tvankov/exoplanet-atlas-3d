// Travel planner (stage 1: planet to planet in the Solar System), flight speeds in multiples of c, spectral
// classes and the texts for them. The maths here is plain and has no three.js in it, so it can be read and
// checked on its own. main.js draws the result.
import { TRAVEL_EXTRA } from "./i18n-extra.js";

export const C_KMS = 299792.458; // speed of light in km/s (exact by definition of the metre)
export const AU_KM = 149597870.7; // astronomical unit in km (exact since 2012)
export const C_AU_PER_DAY = (C_KMS * 86400) / AU_KM;
export const LY_PER_AU = 1 / 63241.077;
export const SECONDS_PER_YEAR = 365.25 * 86400;

// The speed steps of the planner. "kind" decides the label: probes are real, "fast" is far beyond every real
// spacecraft but not forbidden by physics, "limit" is the speed of light itself, "fiction" is faster than
// light, which nothing can do according to what we know today.
export const SPEEDS = [
  { id: "voyager", kms: 17, kind: "probe" }, // Voyager 1 relative to the Sun, about 17 km/s
  { id: "parker", kms: 190, kind: "probe" }, // Parker Solar Probe near the Sun, about 190 km/s at its fastest
  { id: "c01", kms: 0.1 * C_KMS, kind: "fast" },
  { id: "c09", kms: 0.9 * C_KMS, kind: "fast" },
  { id: "c1", kms: C_KMS, kind: "limit" },
  { id: "c10", kms: 10 * C_KMS, kind: "fiction" },
  { id: "c100", kms: 100 * C_KMS, kind: "fiction" },
  { id: "c1000", kms: 1000 * C_KMS, kind: "fiction" }, // between stars: 10 c would still take years
  { id: "c100000", kms: 100000 * C_KMS, kind: "fiction" },
];


// Lorentz factor for a speed given as a fraction of c, below c only.
export const lorentz = (beta) => 1 / Math.sqrt(1 - beta * beta);

// The ship leaves the point "from" at day jd0 and flies in a straight line at constant speed. The target keeps
// moving, so the ship aims at the place where the target will be on arrival (an intercept course): we look
// for the time T where the distance from "from" to the target at jd0 + T equals what the ship covers in T.
// toPos(jd) gives the target position, all in AU and days. The first such time is found by stepping and
// then bisecting. Returns null if there is none within maxDays.
export function solveIntercept(from, toPos, jd0, vAuPerDay, maxDays = 365.25 * 300) {
  const gap = (T) => {
    const p = toPos(jd0 + T);
    return Math.hypot(p.x - from.x, p.y - from.y, p.z - from.z) - vAuPerDay * T;
  };
  const d0 = gap(0);
  const step = Math.max(d0 / vAuPerDay / 40, 1e-9);
  let lo = 0;
  let hi = step;
  while (gap(hi) > 0) {
    lo = hi;
    hi += step;
    if (hi > maxDays) return null;
  }
  for (let i = 0; i < 70; i++) {
    const mid = (lo + hi) / 2;
    if (gap(mid) > 0) lo = mid;
    else hi = mid;
  }
  const days = (lo + hi) / 2;
  return { days, arrive: toPos(jd0 + days) };
}

// Time on board in seconds for a trip of "seconds" in the frame of the Sun. Only defined below c.
export function boardSeconds(seconds, beta) {
  return beta < 1 ? seconds / lorentz(beta) : null;
}

// How long the flight itself runs on the screen, from the real travel time in seconds: the longer the trip, the longer the film, on a
// logarithmic scale like the map, between FILM_MIN and FILM_MAX. Set so that at the speed of light Mars (about 11 light minutes) takes
// 6 s and Kepler-452 (1,800 light years) 40 s: every factor of ten in travel time adds FILM_STEP seconds. Neptune then takes about 12 s,
// Proxima Centauri 29, PDS 70 37. (Until November 2026 every trip ran about 20 seconds, whatever its length.)
export const FILM_MIN = 4;
export const FILM_MAX = 50;
const FILM_STEP = 4.3;
const FILM_MARS = { seconds: 6, log: 2.8 }; // 6 s on the screen for 10^2.8 s, about 10.5 minutes
export function filmSeconds(realSeconds) {
  if (!(realSeconds > 0)) return FILM_MIN;
  return Math.min(FILM_MAX, Math.max(FILM_MIN, FILM_MARS.seconds + FILM_STEP * (Math.log10(realSeconds) - FILM_MARS.log)));
}

// Spectral classes from the effective temperature of the star. The limits are the usual rounded ones of the
// Harvard classes (O, B, A, F, G, K, M). They are applied to st_teff, not to the spectral type of the
// catalogue, which many stars do not have.
export const SPECTRAL = [
  { cls: "O", min: 30000, max: Infinity },
  { cls: "B", min: 10000, max: 30000 },
  { cls: "A", min: 7500, max: 10000 },
  { cls: "F", min: 6000, max: 7500 },
  { cls: "G", min: 5200, max: 6000 },
  { cls: "K", min: 3700, max: 5200 },
  { cls: "M", min: 0, max: 3700 },
];
export function spectralClass(teff) {
  if (!Number.isFinite(teff)) return null;
  return SPECTRAL.find((s) => teff >= s.min && teff < s.max)?.cls ?? null;
}

export const TRAVEL_UI = {
  en: {
    title: "Travel planner",
    from: "From",
    to: "To",
    speed: "Speed",
    go: "Fly",
    route: "Show the route",
    routeHide: "Hide the route",
    routeNote:
      "The course is on the map, nothing flies. Fly it yourself: W and S forward and back, A and D sideways, "
      + "Q and E down and up, the arrow keys turn. The speed follows the distance, Shift is faster.",
    stop: "Stop",
    speedLabel: {
      voyager: "Voyager 1 (17 km/s)",
      parker: "Parker Solar Probe (about 190 km/s)",
      c01: "0.1 c",
      c09: "0.9 c",
      c1: "1 c (light speed)",
      c10: "10 c (FICTIONAL)",
      c100: "100 c (FICTIONAL)",
      c1000: "1,000 c (FICTIONAL)",
      c100000: "100,000 c (FICTIONAL)",
    },
    kind: {
      probe: "A speed that real spacecraft have reached.",
      fast: "Far faster than any real spacecraft. Physics does not forbid it, but nobody can build it today.",
      limit: "1 c is the speed of light. Only light itself travels at it; a ship with mass cannot reach it. Treated as fictional.",
      fiction: "FICTIONAL: nothing can go faster than light, as far as we know today. Shown only to feel the distances.",
    },
    noteTitle: "How the trip is worked out",
    // Four short lines instead of one block: the box is folded away and is read when somebody wants to know,
    // not before every flight.
    note: [
      "Course: a straight line, aimed at the place where the target will be on arrival. The ring marks it. Gravity is left out, the planets stand where they really stand today.",
      "The line looks bent because the map squeezes distances. Between stars the ship flies straight through real space; the stars count as standing still and a planet counts as its star, because planets are tiny against light years.",
      "The trip runs as a short film: the start is in view, the ship turns, jumps into hyperspace and comes out at the target, which is in sight long before and grows during the approach. The film is sped up: the longer the real trip, the longer it runs, from 4 to 50 seconds (every factor of ten in travel time adds about 4 seconds: Mars 6 seconds, Kepler-452 40 at the speed of light). The box shows the real travel time and the length of the film.",
      "Invented: the turn and the hyperspace. Real: the distance, and the travel time for the speed chosen.",
    ],
    view: "View",
    viewThird: "Third person (ship seen from outside)",
    viewEgo: "First person (from the ship)",
    phase: {
      intro: "Departure: the start is in view.",
      depart: "The ship leaves the start system.",
      turn: "The ship turns towards the target.",
      jump: "Jump into hyperspace (FICTIONAL).",
      exit: "Out of hyperspace at the edge of the target system.",
    },
    infoEmpty: "Choose a planet (click it in the picture or use the lists on the left) and its story appears here.",
    realOff: "Trips to stars use the explanation mode: the scale was switched back.",
    tools: "Tools",
    swap: "Swap start and target",
    pick: "Pick",
    pickTitle: "Choose on the map",
    pickHint: "Click a star or a planet on the map.",
    cancel: "Cancel",
    orbitUnknown: "The orbit of this planet is not known. Its place next to the star is only for the picture, it has no orbit line and does not move.",
    stretched: (f) => `The distances of this system are drawn ${f} times wider than on the rule of the Solar System: its planets circle so close to their star that they would otherwise lie inside the drawn star. The proportions within the system stay right.`,
    settings: "Settings",
    zoneOn: "Candidate zone: on",
    zoneOff: "Candidate zone: off",
    close: "Close",
    captionsOn: "Flight captions: on",
    captionsOff: "Flight captions: off",
    unknown: "Unknown place. Type a planet, the Sun or a star name from the list.",
    useMeasure: "Plan a trip between them",
    sun: "Sun",
    between: (a, b) => `${a} to ${b}`,
    distance: "Distance",
    travelTime: "Travel time",
    film: (s) => `film: ${s} s`,
    boardLabel: "On board",
    lightYears: (n) => `${n} light years`,
    parsec: (n) => `${n} parsecs`,
    au: (n) => `${n} AU`,
    lightTravel: (d) => `${d} of light travel`,
    gamma: (g) => `(time dilation, factor ${g})`,
    live: (d) => `${d.percent} % of the way. Time passed: ${d.time}. On board: ${d.board}`,
    arrived: "Arrived.",
    crabName: "Crab Nebula",
    crabNote: "The Crab Nebula, about 6,500 light years away (NASA). The flare of the guest star of 1054, the growing nebula and the beams of the pulsar are an artist's picture, much enlarged and slowed down: the real pulsar pulses 30 times a second. Inside, the rings, the jets and the size of the star are an artist's picture too.",
    trappistNote: "TRAPPIST-1, 40.7 light years away by SIMBAD (NASA says about 40). An artist's picture, not to scale: the planets are drawn 3 times too big and their orbits pushed apart; really all seven would fit inside the orbit of Mercury (NASA). What their surfaces look like nobody knows. The green ring is the habitable zone with e, f and g (ESO). The planets keep their real rhythm, about 10,000 times faster: b goes round in 1.5 days, h in 18.8 (NASA table).",
    plutoHeartNote: "Pluto's heart on the real map of Pluto. On 14 July 2015 New Horizons flew past; a picture from the day before, from 768,000 km, showed the bright heart (NASA). Pluto is 2,377 km across and about 5.9 billion km from the Sun (39 AU); the heart holds plains of nitrogen ice without craters, with mountains of water ice 2 to 3 km high, and a thin nitrogen atmosphere surrounds Pluto (NASA). An artist's picture, not to scale: the probe is far too big and passes far too close, and the colour of the haze is drawn freely. The grey south of the map had no data.",
    ringnebNote: "The Ring Nebula, M57, about 2,500 light years away (ESA/Webb), its place from NASA/IPAC NED. The gas a dying star threw off: a distorted doughnut seen almost from its pole, with a barrel of material stretching away from us, about 20,000 dense clumps rich in molecular hydrogen and about ten faint arcs outside; the star in the middle is becoming a white dwarf (ESA/Webb). Found in 1779 by Antoine Darquier de Pellepoix and Charles Messier (ESA/Webb). An artist's picture, not to scale: the nebula is much enlarged, and its colours are drawn freely. The film at the start, in which the swollen star sheds its layers, squeezes thousands of years into seconds; it was no explosion. The white dwarf is drawn far too big.",
    sl9Note: "Comet Shoemaker-Levy 9 strikes Jupiter. Found on 18 March 1993 by Carolyn and Gene Shoemaker and David Levy; from 16 to 22 July 1994 more than 20 fragments (A to W) hit Jupiter with the force of 300 million atomic bombs, throwing plumes 2,000 to 3,000 km high and leaving dark ringed scars (NASA). An artist's picture, not to scale: the six days are squeezed into 40 seconds, Jupiter turns much faster, and the fragments, flashes and plumes are drawn much bigger. Seen from the side where the strikes show; from the Earth they lay just out of sight.",
    titanNote: "Titan, Saturn's largest moon, wrapped in orange haze. The ground and the landing are an artist's picture, not Huygens' own photos; the descent took about two and a half hours. Place beside Saturn and sizes not to scale. Rivers, lake and rain are shown together as an example, not the real landing place.",
    oumuamuaNote: "The path of 1I/ʻOumuamua past the Sun, from the orbit data of NASA/JPL, with the orbits of Mercury, Venus, the Earth and Mars to the same scale. The time of the film is not to scale. The close view is an artist's picture: nobody has seen its shape, it is read from its changing brightness. Planets as on the day of the closest pass, to within a few degrees; the brightness curve is a sketch.",
    dartNote: "DART strikes Dimorphos, the little moon of the asteroid Didymos (NASA, 26 September 2022). The two bodies are to scale with each other (780 m and 160 m); their distance, the probe, the change of the orbit and the place beside the Earth are not. The fire and the cloud of the impact are drawn to be seen well.",
    gwNote: "Two black holes spiral together and merge (LIGO, 14 September 2015). A picture: the grid stands for space, the film is far slower than the real fraction of a second. Where in the sky it happened is not known exactly (southern sky), so this spot is only a stand-in.",
    m87Note: "M87, a giant galaxy in Virgo, about 55 million light years away (ESO), place from NASA/IPAC NED. An artist's picture: the galaxy, its jet, and a drawing after the 2019 picture of the Event Horizon Telescope (not the original photo). Sizes not to scale. The close view is a simplified model of how light bends, seen from a freely chosen angle.",
    ioNote: "Io, a moon of Jupiter a little larger than our Moon, the most volcanically active world in the Solar System, with hundreds of volcanoes (NASA). Lava fountains rise dozens of km high, and there are lakes of molten silicate lava; Voyager 1 found the first signs in 1979 (NASA). An artist's picture on Io's real map, not to scale: Io is drawn to its real size against Jupiter, but far closer to it; the glowing lava and the plumes are drawn freely and much bigger than they are. Io is not quite round: Jupiter's pull stretches it to 1830 km half-axis towards the planet against 1816 km to the poles, too little to see. It has no impact craters, because lava keeps covering the ground; the craters here are volcanic, drawn freely and far too high, and the lake is modelled on Loki Patera, about 200 km long (NASA, Juno). The named kinds follow Loki (lake), Tvashtar (fountains), Prometheus (flows) and Pele (giant plume with its red ring), but do not stand at their real places.",
    enceladusNote: "Enceladus, a moon of Saturn about 500 km across and the most reflective body in the Solar System (NASA). From four long cracks at its south pole, the tiger stripes, jets of icy particles shoot out at about 400 m/s (Cassini, 2005, NASA); they come from a global ocean under the ice, 1 to 5 km thick there, and feed Saturn's E ring (NASA). An artist's picture, not to scale: Enceladus is drawn to its real size against Saturn, but far closer to it; the jets are drawn much brighter and denser than they look, and the colour of the stripes is drawn freely. The flight behind the button is imagined; the probe Cassini did fly through the fountains (NASA).",
    halleyNote: "Halley's Comet on 14 March 1986, where the JPL data of this map put it. Its nucleus is about 15 by 8 km and one of the darkest bodies in the Solar System (NASA); bright jets of gas and dust spring out of it (ESA). That day the ESA probe Giotto flew past at 596 km (ESA). An artist's picture, not to scale: the nucleus is much enlarged, Giotto passes far closer than in reality, and the coma and the two tails are drawn after the usual look of comets. Halley returns on average every 76 years, next in 2061 (NASA).",
    olympusNote: "Olympus Mons on Mars, the largest volcano in the Solar System (NASA). NASA gives two heights: 27 km, over 600 km wide at the base, with a cliff up to 6 km high round it (Viking 1 caption), and more than 40 km from base to summit (Mars facts). The caldera: almost 3 km deep and 25 km across by the Viking caption, six overlapping pits of about 65 x 80 km by the USGS. An artist's picture on the real map of Mars: all heights are drawn 3 times too high, and Mount Everest, 8,848 m (NASA), beside it just as much. The place on Mars and the shape of the pits are drawn freely.",
    pillarsNote: "The Pillars of Creation in the Eagle Nebula, 6,500 light years away (ESA/Webb, ESA/Hubble). An artist's picture after the famous photos, not a model of the real nebula: the shapes are drawn freely, and the slow turn only shows the 3D. It changes between the look of Hubble in visible light, with a bluish haze where the surface of the pillars evaporates, and the look of Webb in near infrared, where the pillars are semi-transparent, red young stars lie outside them and a crimson glow marks jets and shocks (ESA/Webb). For a clearer picture the view is turned away from the bright band of the Milky Way: from the Earth the sky behind them is another one.",
    saturnringsNote: "The rings of Saturn: billions of chunks of ice and rock, from grains of dust to chunks as big as a house (NASA). An artist's picture, not to scale: the chunks are enormously enlarged, and the layer is far thicker than the real main rings, which are mostly about 10 m thick (NASA). The rings of the map keep their real proportions, with the Cassini Division, 4,700 km wide, between the A and B rings (NASA). The turning is sped up.",
    innerworldsNote: "An artist's picture of Mercury, Venus, Earth and Mars side by side. The sizes are true to each other (diameters from the NASA Planetary Fact Sheet); the gaps are not the distances. Earth, Mercury (colours enhanced) and Mars show real NASA maps; Venus is painted by the program, as there is no usable map.",
    innerinsideNote: "An artist's cut through the four rocky planets, the sizes true to each other. After NASA: Mercury has a core with a radius of about 2,074 km (85 % of its radius, partly molten) and an outer shell of only about 400 km. For Venus NASA gives no sizes (an iron core, a mantle and a thin crust like the Earth): the cut is a sketch with the proportions of the Earth. Earth: inner core 1,221 km radius (solid), outer core 2,300 km thick (liquid), mantle 2,900 km thick, crust 5 to 30 km. Mars: core 1,500 to 2,100 km radius (the picture shows the middle), mantle 1,240 to 1,880 km thick, crust 10 to 50 km. The crust is drawn much thicker than it is.",
    moonsizesNote: "An artist's picture of Europa, our Moon, Mercury, Titan and Ganymede side by side. The sizes are true to each other (NASA: Europa about 3,100 km, Moon 3,475 km, Mercury 4,879 km, Titan about 5,150 km, Ganymede about 5,260 km); the gaps are not distances. The maps are the same as for the moons of the map; Titan's surface is hidden under a thick orange haze in reality.",
    moonlockNote: "An artist's picture: the Moon goes round the Earth and turns once in the same time (27.3 days, here 12 seconds), so the same side always faces the Earth. NASA: the Earth's pull raised bulges on the young Moon, and the kneading slowed its turn until a turn took as long as an orbit (tidal locking). The sizes of the Earth and the Moon are true to each other; the distance is not (really about 60 Earth radii). The button shows the Moon without turning: then the far side would come into view.",
    outerworldsNote: "An artist's picture of Jupiter, Saturn, Uranus and Neptune side by side, with the Earth for comparison. The sizes are true to each other (diameters from the NASA Planetary Fact Sheet); the gaps are not the distances. Jupiter shows a real map; Saturn, Uranus and Neptune are painted by the program. The rings are drawn after the NASA ring data; the rings of Uranus and Neptune are much fainter in reality.",
    outerinsideNote: "An artist's sketch of the inside of the four giants, the sizes true to each other. After NASA: Jupiter and Saturn are mostly hydrogen and helium; deeper down the hydrogen becomes a liquid, and further in (for Jupiter perhaps halfway to the centre) liquid metallic hydrogen. Jupiter's core is, after the Juno data, large, not solid and without a clear edge (\"fuzzy\"); Saturn has a dense core of metal and rock, much smaller. Uranus and Neptune: hydrogen and helium with some methane over a hot dense fluid of water, methane and ammonia (80 % of the mass or more) and a small rocky core. NASA gives no sizes for the layers, so the radii are a sketch.",
    outerflybyNote: "An artist's picture: the four giants go round the Sun with their real years (Jupiter 11.9 Earth years, Saturn 29.4, Uranus 83.7, Neptune 163.7, NASA Planetary Fact Sheet), one second is one Earth year. The distances between the orbits are true to each other; the planets and the Sun are drawn far too large.",
    innerflybyNote: "An artist's picture: the four rocky planets go round the Sun with their real years (Mercury 88 days, Venus 225, Earth 365, Mars 687), one second is 30 days. The distances between the orbits are true to each other; the planets are drawn far too large.",
    sunflareNote: "An artist's picture of a solar eruption: a loop of hot gas, a flash (flare) and a cloud of particles thrown out (coronal mass ejection). NASA: flares are the most powerful explosions in the Solar System, and such clouds can reach the Earth. Much sped up; the sizes are not to scale.",
    sunendNote: "An artist's picture of the end of the Sun in about 5 billion years (NASA): a red giant that engulfs Mercury and Venus, and possibly the Earth (left open here), then it sheds its layers (a planetary nebula) and a white dwarf remains. Not to scale, much sped up.",
    redspotNote: "Jupiter's Great Red Spot, a storm twice as wide as the Earth; the Earth beside it is drawn to that scale (NASA). It has been observed for more than 300 years (NASA). An artist's picture from the real map of Jupiter: the turning of the storm is much sped up, and its red is stronger than in the map; the fine spiral threads, the pale ring and the churning clouds beside it are painted in for effect. How deep it reaches: NASA gives over 350 km in one place and about 500 km from the Juno mission in another. Lightning flashes in the belt west of the spot, where the Galileo probe saw thunderstorms; not inside it. Brightness and pace are free.",
    pds70BirthNote: "An artist's picture of how a gas giant such as PDS 70 b grows, not an image of it: gas and dust of the disc spiral in, a small disc forms round the young planet, lumps strike it, and it grows and glows from the heat. Sped up enormously: in truth this takes a very long time.",
    pds70Note: "PDS 70, 367 light years away by SIMBAD (the NASA table says 369, ESO nearly 400). A young orange dwarf in its disc of gas and dust, with a wide gap that the planet PDS 70 b has sculpted (ESO). PDS 70 b is a gas giant of a few Jupiter masses, about 1000 °C hot (ESO); further out goes PDS 70 c with a disc of its own in which moons may form (ESO). An artist's picture, not to scale: the star and the planets are much enlarged, the turning is sped up, and what the disc looks like up close is drawn freely. The orbits, 20.8 and 34.3 AU, are from the NASA table.",
    paleblueNote: "On 14 February 1990 Voyager 1 turned its camera back. By the JPL data of this map it was 40.6 AU from the Sun that day, 6.1 billion km (NASA: about 6 billion). On its picture the Earth is a bright, softly blue speck in a beam of sunlight (NASA). An artist's picture, not to scale: Voyager 1 is a simple model and far too big, and the distances are those of the squeezed map. The dot and the ring mark where the Earth was on that day. Behind the button the dot is shown from close by with today's Earth; Voyager never saw it like this.",
    andromedaNote: "The Andromeda Galaxy, 2.5 million light years away (NASA). An artist's picture, a simple model and not a simulation of the real galaxies, enlarged and sped up by billions of years. First act: in 2012 NASA predicted a head-on collision in about four billion years and one big elliptical galaxy from both. Second act: in 2025 a study with Hubble and Gaia found only a 50-50 chance of a collision within the next ten billion years; the Large Magellanic Cloud can pull the Milky Way off course (ESA/Hubble). How it ends is open again.",
    betelgeuseNote: "Betelgeuse, a red supergiant: in place of the Sun its surface would reach past the orbit of Jupiter (NASA). The distance is uncertain: NASA says about 725 light years, the parallax at SIMBAD (Hipparcos) gives about 500 with a large error. An artist's picture, slowed down from months to seconds: the star throws out a bubble of hot gas, part of its surface cools, and the gas condenses into a cloud of dust that hides the south of the star (ESO). In February 2020 it had lost more than two thirds of its brightness; by April 2020 it shone as before (NASA, ESO). The explosion behind the button is imagined; when it will come is not known.",
    clipperNote: "Europa Clipper of NASA, launched on 14 October 2024, is to reach Jupiter in April 2030; it is not there yet. A picture of how it will be: the probe is about 30 m wide with its solar wings (NASA), here drawn far too big; the details are simplified.",
    europaNote: "Europa, the fourth largest moon of Jupiter (NASA). An artist's picture: Europa and Jupiter have their real proportion of size (JPL data of the map), but the distance between them is shortened; really it is about 9.6 radii of Jupiter. Its map is real; the colours follow the NASA pictures: light blue and brown ice with reddish brown lines. The window in the ice and the look into the water are imagined, nobody has seen them; a warm vent on the sea floor is only possible, not observed. Under the shell of ice there is strong evidence for an ocean of salt water, which may hold more than twice as much water as all the Earth's oceans (NASA). How thick the ice is, is drawn freely here.",
    proximaWaterNote: "Nobody has seen water on Proxima b. ESO: it cannot be ruled out, and only in the sunniest regions, on the side facing the star or in a belt round the equator. Both possibilities are shown in turn. An artist's picture: land, ice and colours are made up.",
    proximaNote: "Proxima Centauri, 4.25 light years away by SIMBAD (NASA table: 4.24). An artist's picture, not to scale: Proxima b goes round its star at about 7 million km, 5 % of the distance from the Earth to the Sun (ESO); here the orbits are far closer and the planets about 8 times too big. What its surface looks like nobody knows. It lies in a pale red light (ESO). The flares are drawn bigger and more often than they are; the star does send out strong ultraviolet and X-ray flares (ESO). Inside goes the smaller Proxima d (NASA table). A year of 11.2 days takes 60 seconds here.",
    peg51Note: "51 Pegasi, 50.6 light years away by SIMBAD (NASA says about 50). An artist's picture: nobody has seen 51 Pegasi b, its colours are made up. The star and the distance of 0.052 AU are drawn to scale with each other, the planet four times too big; its radius of 1.26 Jupiters is an estimate (NASA). A year of 4.2 days takes 16 seconds here. The wobble of the star and the shift of the dark lines in its spectrum are much exaggerated: this to and fro, towards blue and towards red, is how the planet was found in 1995 (NASA). Its bands, whirls and glow are imagined too.",
    sgrHere: "Sagittarius A*, the black hole at the centre of the Milky Way, about four million times as massive as the Sun (ESO). The black hole with its disc of gas is an artist's picture, not to scale.",
    sgrA: "Sagittarius A*, about 27,000 light years away. It cannot be seen with the eyes: dust in the Milky Way blocks the visible light of its centre; only radio waves, infrared light and X-rays get through (ESO). The black hole with its disc of gas is an artist's picture and far too big: in the sky it is as small as a doughnut on the Moon (ESO). The slow pull is only a picture effect.",
    same: "Choose two different planets.",
    none: "No course found.",
    fictionTag: "(FICTIONAL)",
    spectralMode: { off: "Spectral class: off", highlight: "Spectral class: highlight", isolate: "Spectral class: isolate" },
    spectralNote: (cls, lo, hi, hosts, planets, unknown) =>
      `Class ${cls} (${lo}). ${hosts} host stars with ${planets} planets. Class from the star temperature; ${unknown} stars have none and count as no class.`,
    spectralRange: (min, max) => (max === Infinity ? `above ${min} K` : min === 0 ? `below ${max} K` : `${min} to ${max} K`),
    measure: "Measure distance",
    measureStop: "Stop measuring",
    measureHint: "Click a first star.",
    measureSecond: (a) => `${a}: click a second star.`,
    measureResult: (d) =>
      `${d.a} to ${d.b}: ${d.ly} light years (${d.pc} parsecs). Light needs ${d.ly} years. Straight line in real space, drawn curved because the map is compressed. The catalogue distances have measurement errors.`,
  },
  de: {
    title: "Reiseplaner",
    from: "Von",
    to: "Nach",
    speed: "Tempo",
    go: "Fliegen",
    route: "Route zeigen",
    routeHide: "Route ausblenden",
    routeNote:
      "Die Route liegt auf der Karte, es fliegt nichts. Flieg sie selbst: W und S vor und zurück, A und D zur "
      + "Seite, Q und E runter und hoch, die Pfeiltasten drehen. Das Tempo richtet sich nach dem Abstand, Shift ist schneller.",
    stop: "Stopp",
    speedLabel: {
      voyager: "Voyager 1 (17 km/s)",
      parker: "Parker Solar Probe (etwa 190 km/s)",
      c01: "0,1 c",
      c09: "0,9 c",
      c1: "1 c (Lichtgeschwindigkeit)",
      c10: "10 c (FIKTIV)",
      c100: "100 c (FIKTIV)",
      c1000: "1.000 c (FIKTIV)",
      c100000: "100.000 c (FIKTIV)",
    },
    kind: {
      probe: "Ein Tempo, das echte Raumsonden erreicht haben.",
      fast: "Viel schneller als jede echte Raumsonde. Die Physik verbietet es nicht, aber heute kann es niemand bauen.",
      limit: "1 c ist die Lichtgeschwindigkeit. Nur Licht selbst fliegt so schnell, ein Schiff mit Masse kann sie nicht erreichen. Gilt hier als fiktiv.",
      fiction: "FIKTIV: Nach heutigem Wissen kann nichts schneller als das Licht sein. Nur gezeigt, um die Entfernungen zu spüren.",
    },
    noteTitle: "Wie die Reise gerechnet wird",
    note: [
      "Kurs: eine gerade Linie, gezielt auf die Stelle, wo das Ziel bei der Ankunft steht. Der Ring markiert sie. Schwerkraft bleibt außen vor, die Planeten stehen dort, wo sie heute wirklich stehen.",
      "Die Linie wirkt gebogen, weil die Karte Entfernungen staucht. Zwischen Sternen fliegt das Schiff gerade durch den echten Raum, die Sterne gelten als ruhend und ein Planet zählt als sein Stern, weil Planeten gegen Lichtjahre winzig sind.",
      "Die Reise läuft als kurzer Film: Start im Blick, Drehung, Sprung in den Hyperraum, Ankunft am Ziel, das lange vorher zu sehen ist und beim Anflug wächst. Der Film ist gerafft: Je länger die echte Reise, desto länger läuft er, von 4 bis 50 Sekunden (jede Verzehnfachung der Reisezeit gibt etwa 4 Sekunden mehr: bei Lichtgeschwindigkeit Mars 6 Sekunden, Kepler-452 40). Die Box zeigt die echte Reisezeit und die Länge des Films.",
      "Erfunden: die Drehung und der Hyperraum. Echt: die Entfernung und die Reisezeit für das gewählte Tempo.",
    ],
    view: "Ansicht",
    viewThird: "Dritte Person (Schiff von außen)",
    viewEgo: "Ego (aus dem Schiff)",
    phase: {
      intro: "Abflug: der Start ist im Blick.",
      depart: "Das Schiff verlässt das Startsystem.",
      turn: "Das Schiff dreht sich zum Ziel.",
      jump: "Sprung in den Hyperraum (FIKTIV).",
      exit: "Aus dem Hyperraum am Rand des Zielsystems.",
    },
    infoEmpty: "Wähle einen Planeten (im Bild anklicken oder in den Listen links), dann erscheint hier seine Geschichte.",
    realOff: "Reisen zu Sternen nutzen den Erklärmodus: die Skala wurde zurückgeschaltet.",
    tools: "Werkzeuge",
    swap: "Start und Ziel tauschen",
    pick: "Wählen",
    pickTitle: "Auf der Karte wählen",
    pickHint: "Klicke einen Stern oder Planeten auf der Karte an.",
    cancel: "Abbrechen",
    orbitUnknown: "Die Bahn dieses Planeten ist nicht bekannt. Sein Platz neben dem Stern ist nur zur Darstellung, er hat keine Bahnlinie und bewegt sich nicht.",
    stretched: (f) => `Die Abstände dieses Systems sind ${f}-mal weiter gezeichnet als nach der Regel des Sonnensystems: Seine Planeten kreisen so nah am Stern, dass sie sonst im gezeichneten Stern lägen. Die Verhältnisse innerhalb des Systems bleiben richtig.`,
    settings: "Einstellungen",
    zoneOn: "Kandidatenzone: an",
    zoneOff: "Kandidatenzone: aus",
    close: "Schließen",
    captionsOn: "Flugtexte: an",
    captionsOff: "Flugtexte: aus",
    unknown: "Unbekannter Ort. Tippe einen Planeten, die Sonne oder einen Sternnamen aus der Liste.",
    useMeasure: "Reise zwischen ihnen planen",
    sun: "Sonne",
    between: (a, b) => `${a} nach ${b}`,
    distance: "Entfernung",
    travelTime: "Reisezeit",
    film: (s) => `im Film ${s} s`,
    boardLabel: "An Bord",
    lightYears: (n) => `${n} Lichtjahre`,
    parsec: (n) => `${n} Parsec`,
    au: (n) => `${n} AE`,
    lightTravel: (d) => `${d} Lichtlaufzeit`,
    gamma: (g) => `(Zeitdehnung, Faktor ${g})`,
    live: (d) => `${d.percent} % des Weges. Vergangene Zeit: ${d.time}. An Bord: ${d.board}`,
    arrived: "Angekommen.",
    crabName: "Krebsnebel",
    crabNote: "Der Krebsnebel, etwa 6.500 Lichtjahre entfernt (NASA). Das Aufleuchten des Gaststerns von 1054, der wachsende Nebel und die Lichtkegel des Pulsars sind eine künstlerische Darstellung, stark vergrößert und verlangsamt: Der echte Pulsar pulsiert 30-mal pro Sekunde. Auch die Ringe, die Strahlen und die Größe des Sterns im Inneren sind künstlerisch.",
    trappistNote: "TRAPPIST-1, nach SIMBAD 40,7 Lichtjahre entfernt (die NASA sagt etwa 40). Künstlerische Darstellung, nicht maßstäblich: Die Planeten sind 3-mal zu groß gezeichnet und ihre Bahnen auseinandergezogen, in Wirklichkeit passen alle sieben in die Bahn des Merkur (NASA). Wie ihre Oberflächen aussehen, weiß niemand. Der grüne Ring ist die bewohnbare Zone mit e, f und g (ESO). Die Planeten behalten ihren echten Takt, etwa 10.000-mal schneller: b läuft in 1,5 Tagen um, h in 18,8 (NASA-Tabelle).",
    plutoHeartNote: "Plutos Herz auf der echten Plutokarte. Am 14. Juli 2015 flog New Horizons vorbei; ein Bild vom Vortag aus 768.000 km zeigte das helle Herz (NASA). Pluto ist 2.377 km groß und etwa 5,9 Milliarden km von der Sonne entfernt (39 AE); das Herz enthält Ebenen aus Stickstoffeis ohne Krater mit Bergen aus Wassereis von 2 bis 3 km Höhe, und eine dünne Stickstoffatmosphäre umgibt Pluto (NASA). Künstlerische Darstellung, nicht maßstäblich: Die Sonde ist viel zu groß und fliegt viel zu nah vorbei, die Farbe des Dunstes ist frei gewählt. Der graue Süden der Karte hatte keine Daten.",
    ringnebNote: "Der Ringnebel M57, etwa 2.500 Lichtjahre entfernt (ESA/Webb), seine Position von NASA/IPAC NED. Das Gas, das ein sterbender Stern abgestoßen hat: ein verzerrter Donut, fast von oben gesehen, mit einem Fass aus Material, das sich von uns weg erstreckt, etwa 20.000 dichten Klumpen reich an molekularem Wasserstoff und etwa zehn schwachen Bögen außen herum; der Stern in der Mitte wird zu einem Weißen Zwerg (ESA/Webb). Entdeckt 1779 von Antoine Darquier de Pellepoix und Charles Messier (ESA/Webb). Künstlerische Darstellung, nicht maßstäblich: Der Nebel ist stark vergrößert, seine Farben sind frei gewählt. Der Film am Anfang, in dem der aufgeblähte Stern seine Schichten abstößt, verkürzt Jahrtausende auf Sekunden; es war keine Explosion. Der Weiße Zwerg ist viel zu groß gezeichnet.",
    sl9Note: "Der Komet Shoemaker-Levy 9 schlägt auf Jupiter ein. Am 18. März 1993 von Carolyn und Gene Shoemaker und David Levy entdeckt; vom 16. bis 22. Juli 1994 trafen mehr als 20 Bruchstücke (A bis W) Jupiter mit der Kraft von 300 Millionen Atombomben, warfen Wolken 2.000 bis 3.000 km hoch und hinterließen dunkle ringförmige Narben (NASA). Künstlerische Darstellung, nicht maßstäblich: Die sechs Tage sind auf 40 Sekunden verkürzt, Jupiter dreht sich viel schneller, und Bruchstücke, Blitze und Wolken sind viel größer gezeichnet. Gesehen von der Seite, auf der man die Einschläge sieht; von der Erde aus lagen sie knapp außer Sicht.",
    titanNote: "Titan, Saturns größter Mond, in orangen Dunst gehüllt. Boden und Landung sind eine künstlerische Darstellung, nicht die Fotos von Huygens; der Abstieg dauerte etwa zweieinhalb Stunden. Ort neben Saturn und Größen nicht maßstäblich. Fluss, See und Regen sind als Beispiel zusammen gezeigt, nicht der wirkliche Landeplatz.",
    oumuamuaNote: "Die Bahn von 1I/ʻOumuamua an der Sonne vorbei, aus den Bahndaten von NASA/JPL, mit den Bahnen von Merkur, Venus, Erde und Mars im selben Maßstab. Die Zeit im Film ist nicht maßstäblich. Die Nahansicht ist eine künstlerische Darstellung: Niemand hat die Form gesehen, sie ist aus den Helligkeitsschwankungen erschlossen. Planeten wie am Tag der größten Sonnennähe, auf wenige Grad genau; die Helligkeitskurve ist eine Skizze.",
    dartNote: "DART trifft Dimorphos, den kleinen Mond des Asteroiden Didymos (NASA, 26. September 2022). Die beiden Körper sind zueinander maßstäblich (780 m und 160 m), ihr Abstand, die Sonde, die Bahnänderung und der Ort neben der Erde sind es nicht. Blitz und Wolke beim Einschlag sind zur Anschauung gezeichnet.",
    gwNote: "Zwei Schwarze Löcher umkreisen sich und verschmelzen (LIGO, 14. September 2015). Eine Darstellung: Das Gitter steht für den Raum, der Film ist viel langsamer als der echte Sekundenbruchteil. Wo am Himmel es geschah, ist nicht genau bekannt (Südhimmel), der Ort hier ist nur ein Platzhalter.",
    m87Note: "M87, eine Riesengalaxie in der Jungfrau, etwa 55 Millionen Lichtjahre entfernt (ESO), Position von NASA/IPAC NED. Künstlerische Darstellung: die Galaxie, ihr Strahl und eine Zeichnung nach dem Bild des Event Horizon Telescope von 2019 (nicht das Originalfoto). Größen nicht maßstäblich. Die Nahansicht ist ein vereinfachtes Modell der Lichtkrümmung aus frei gewähltem Blickwinkel.",
    ioNote: "Io, ein Jupitermond etwas größer als unser Mond, die vulkanisch aktivste Welt im Sonnensystem mit Hunderten von Vulkanen (NASA). Lavafontänen steigen Dutzende km hoch, und es gibt Seen aus geschmolzener Silikatlava; Voyager 1 fand 1979 die ersten Anzeichen (NASA). Künstlerische Darstellung auf der echten Karte von Io, nicht maßstäblich: Io hat seine echte Größe im Vergleich zu Jupiter, steht aber viel näher an ihm; die glühende Lava und die Fontänen sind frei und viel größer gezeichnet. Io ist nicht ganz rund: Jupiters Anziehung streckt ihn auf 1830 km Halbachse zum Planeten gegenüber 1816 km zu den Polen, zu wenig, um es zu sehen. Einschlagkrater hat er keine, weil Lava den Boden ständig neu bedeckt; die Krater hier sind vulkanisch, frei gezeichnet und viel zu hoch, der See ist Loki Patera nachempfunden, etwa 200 km lang (NASA, Juno). Die benannten Typen folgen Loki (See), Tvashtar (Fontänen), Prometheus (Ströme) und Pele (Riesenfahne mit rotem Ring), stehen aber nicht an ihren echten Orten.",
    enceladusNote: "Enceladus, ein Saturnmond von etwa 500 km Durchmesser und der am stärksten reflektierende Körper im Sonnensystem (NASA). Aus vier langen Rissen an seinem Südpol, den Tigerstreifen, schießen Fontänen aus Eisteilchen mit etwa 400 m/s (Cassini, 2005, NASA); sie kommen aus einem globalen Ozean unter dem Eis, das dort 1 bis 5 km dick ist, und speisen Saturns E-Ring (NASA). Künstlerische Darstellung, nicht maßstäblich: Enceladus hat seine echte Größe im Vergleich zu Saturn, steht aber viel näher an ihm; die Fontänen sind viel heller und dichter gezeichnet, die Farbe der Streifen ist frei gewählt. Der Flug hinter dem Knopf ist ausgedacht; die Sonde Cassini ist aber wirklich durch die Fontänen geflogen (NASA).",
    halleyNote: "Der Halleysche Komet am 14. März 1986, dort, wo ihn die JPL-Daten dieser Karte hinsetzen. Sein Kern ist etwa 15 mal 8 km groß und einer der dunkelsten Körper im Sonnensystem (NASA); helle Jets aus Gas und Staub schießen aus ihm heraus (ESA). An diesem Tag flog die ESA-Sonde Giotto in 596 km Abstand vorbei (ESA). Künstlerische Darstellung, nicht maßstäblich: Der Kern ist stark vergrößert, Giotto fliegt viel näher vorbei als in Wirklichkeit, und Koma und die zwei Schweife sind nach dem üblichen Aussehen von Kometen gezeichnet. Halley kommt im Mittel alle 76 Jahre wieder, das nächste Mal 2061 (NASA).",
    olympusNote: "Olympus Mons auf dem Mars, der größte Vulkan im Sonnensystem (NASA). Die NASA nennt zwei Höhen: 27 km, am Fuß über 600 km breit, ringsum eine Steilwand bis 6 km hoch (Bildtext Viking 1), und mehr als 40 km vom Fuß bis zum Gipfel (Mars-Fakten). Die Caldera: fast 3 km tief und 25 km breit nach dem Viking-Bildtext, sechs ineinander liegende Krater von zusammen etwa 65 x 80 km nach dem USGS. Künstlerische Darstellung auf der echten Marskarte: Alle Höhen sind 3-mal zu hoch gezeichnet, ebenso der Mount Everest daneben mit 8.848 m (NASA). Der Ort auf dem Mars und die Form der Krater sind frei gezeichnet.",
    pillarsNote: "Die Säulen der Schöpfung im Adlernebel, 6.500 Lichtjahre entfernt (ESA/Webb, ESA/Hubble). Künstlerische Darstellung nach den berühmten Fotos, kein Modell des echten Nebels: Die Formen sind frei gezeichnet, und die langsame Drehung zeigt nur das 3D. Das Bild wechselt zwischen dem Blick von Hubble im sichtbaren Licht, mit bläulichem Dunst, wo die Oberfläche der Säulen verdampft, und dem Blick von Webb im nahen Infrarot, in dem die Säulen halb durchsichtig sind, rote junge Sterne außerhalb liegen und ein karminroter Schein Jets und Stoßwellen zeigt (ESA/Webb). Für ein klareres Bild ist der Blick vom hellen Band der Milchstraße weggedreht: Von der Erde aus liegt hinter ihnen ein anderer Himmel.",
    saturnringsNote: "Die Ringe des Saturn: Milliarden Brocken aus Eis und Gestein, von Staubkörnern bis zu Brocken so groß wie ein Haus (NASA). Künstlerische Darstellung, nicht maßstäblich: Die Brocken sind riesig vergrößert, und die Schicht ist viel dicker als die echten Hauptringe, die meist nur etwa 10 m dick sind (NASA). Die Ringe der Karte haben ihre echten Proportionen, mit der 4.700 km breiten Cassini-Teilung zwischen den Ringen A und B (NASA). Die Drehung ist beschleunigt.",
    innerworldsNote: "Ein künstlerisches Bild von Merkur, Venus, Erde und Mars nebeneinander. Die Größen stimmen zueinander (Durchmesser aus dem NASA Planetary Fact Sheet); die Lücken sind nicht die Abstände. Erde, Merkur (Farben verstärkt) und Mars zeigen echte NASA-Karten; die Venus malt das Programm, weil es keine brauchbare Karte gibt.",
    innerinsideNote: "Ein künstlerischer Schnitt durch die vier Felsenplaneten, die Größen stimmen zueinander. Nach NASA: Der Merkur hat einen Kern mit etwa 2.074 km Radius (85 % seines Radius, teilweise flüssig) und eine äußere Hülle von nur etwa 400 km. Für die Venus nennt die NASA keine Größen (ein Eisenkern, ein Mantel und eine dünne Kruste wie bei der Erde): Der Schnitt ist eine Skizze mit den Proportionen der Erde. Erde: innerer Kern 1.221 km Radius (fest), äußerer Kern 2.300 km dick (flüssig), Mantel 2.900 km dick, Kruste 5 bis 30 km. Mars: Kern 1.500 bis 2.100 km Radius (das Bild zeigt die Mitte), Mantel 1.240 bis 1.880 km dick, Kruste 10 bis 50 km. Die Kruste ist viel dicker gezeichnet, als sie ist.",
    moonsizesNote: "Ein künstlerisches Bild von Europa, unserem Mond, Merkur, Titan und Ganymed nebeneinander. Die Größen stimmen zueinander (NASA: Europa etwa 3.100 km, Mond 3.475 km, Merkur 4.879 km, Titan etwa 5.150 km, Ganymed etwa 5.260 km); die Lücken sind keine Abstände. Die Karten sind dieselben wie für die Monde der Karte; Titans Oberfläche liegt in Wirklichkeit unter einem dichten orangen Dunst.",
    moonlockNote: "Ein künstlerisches Bild: Der Mond umkreist die Erde und dreht sich in derselben Zeit einmal (27,3 Tage, hier 12 Sekunden), darum zeigt er der Erde immer dieselbe Seite. NASA: Die Anziehung der Erde hob auf dem jungen Mond Wölbungen an, und das Durchkneten bremste seine Drehung, bis eine Drehung so lange dauerte wie ein Umlauf (gebundene Rotation). Die Größen von Erde und Mond stimmen zueinander, der Abstand nicht (in Wirklichkeit etwa 60 Erdradien). Der Knopf zeigt den Mond ohne Drehung: Dann käme die Rückseite in den Blick.",
    outerworldsNote: "Ein künstlerisches Bild von Jupiter, Saturn, Uranus und Neptun nebeneinander, mit der Erde zum Vergleich. Die Größen stimmen zueinander (Durchmesser aus dem NASA Planetary Fact Sheet); die Lücken sind nicht die Abstände. Jupiter zeigt eine echte Karte; Saturn, Uranus und Neptun malt das Programm. Die Ringe sind nach den Ringdaten der NASA gezeichnet; die Ringe von Uranus und Neptun sind in Wirklichkeit viel blasser.",
    outerinsideNote: "Eine künstlerische Skizze vom Innern der vier Riesen, die Größen stimmen zueinander. Nach NASA: Jupiter und Saturn bestehen vor allem aus Wasserstoff und Helium; weiter unten wird der Wasserstoff flüssig und noch weiter innen (beim Jupiter vielleicht auf halbem Weg zur Mitte) zu flüssigem metallischem Wasserstoff. Jupiters Kern ist nach den Daten der Sonde Juno groß, nicht fest und ohne klaren Rand (\"verschwommen\"); Saturn hat einen dichten Kern aus Metall und Gestein, viel kleiner. Uranus und Neptun: Wasserstoff und Helium mit etwas Methan über einer heißen, dichten Flüssigkeit aus Wasser, Methan und Ammoniak (80 % der Masse oder mehr) und einem kleinen Kern aus Gestein. Die NASA nennt keine Größen der Schichten, die Radien sind deshalb eine Skizze.",
    outerflybyNote: "Ein künstlerisches Bild: Die vier Riesen umkreisen die Sonne mit ihren echten Jahren (Jupiter 11,9 Erdjahre, Saturn 29,4, Uranus 83,7, Neptun 163,7, NASA Planetary Fact Sheet), eine Sekunde ist ein Erdjahr. Die Abstände der Bahnen stimmen zueinander; die Planeten und die Sonne sind viel zu groß gezeichnet.",
    innerflybyNote: "Ein künstlerisches Bild: Die vier Felsenplaneten umkreisen die Sonne mit ihren echten Jahren (Merkur 88 Tage, Venus 225, Erde 365, Mars 687), eine Sekunde sind 30 Tage. Die Abstände der Bahnen stimmen zueinander; die Planeten sind viel zu groß gezeichnet.",
    sunflareNote: "Ein künstlerisches Bild einer Sonneneruption: ein Bogen aus heißem Gas, ein Lichtblitz (Flare) und eine ausgeschleuderte Wolke aus Teilchen (koronaler Massenauswurf). Laut NASA sind Flares die stärksten Explosionen im Sonnensystem, und solche Wolken können die Erde erreichen. Stark beschleunigt; die Größen sind nicht maßstabsgetreu.",
    sunendNote: "Ein künstlerisches Bild vom Ende der Sonne in etwa 5 Milliarden Jahren (NASA): ein Roter Riese, der Merkur und Venus verschluckt und möglicherweise die Erde (hier offen gelassen), dann stößt er seine Schichten ab (planetarischer Nebel) und ein Weißer Zwerg bleibt. Nicht maßstabsgetreu, stark beschleunigt.",
    redspotNote: "Der Große Rote Fleck des Jupiter, ein Sturm doppelt so breit wie die Erde; die Erde daneben ist in diesem Verhältnis gezeichnet (NASA). Er wird seit mehr als 300 Jahren beobachtet (NASA). Künstlerische Darstellung aus der echten Jupiterkarte: Die Drehung des Sturms ist stark beschleunigt, und sein Rot ist kräftiger als in der Karte; die feinen Spiralfäden, der helle Ring und die verwirbelten Wolken daneben sind zur Verdeutlichung dazugemalt. Wie tief er reicht: Die NASA nennt an einer Stelle über 350 km, an einer anderen etwa 500 km nach der Mission Juno. Westlich des Flecks zucken Blitze: dort sah die Sonde Galileo Gewitter, nicht im Fleck selbst. Helligkeit und Takt sind frei dargestellt.",
    pds70BirthNote: "Eine künstlerische Darstellung, wie ein Gasriese wie PDS 70 b wächst, kein Bild von ihm: Gas und Staub der Scheibe strömen in Spiralen heran, um den jungen Planeten bildet sich eine kleine Scheibe, Brocken schlagen ein, er wächst und glüht von der Hitze. Enorm beschleunigt: in Wahrheit dauert das sehr lange.",
    pds70Note: "PDS 70, nach SIMBAD 367 Lichtjahre entfernt (die NASA-Tabelle sagt 369, die ESO fast 400). Ein junger oranger Zwerg in seiner Scheibe aus Gas und Staub, mit einer breiten Lücke, die der Planet PDS 70 b geformt hat (ESO). PDS 70 b ist ein Gasriese mit einigen Jupitermassen und etwa 1000 °C heiß (ESO); weiter draußen kreist PDS 70 c mit einer eigenen Scheibe, in der Monde entstehen könnten (ESO). Künstlerische Darstellung, nicht maßstäblich: Stern und Planeten sind stark vergrößert, die Drehung ist beschleunigt, und wie die Scheibe aus der Nähe aussieht, ist frei gezeichnet. Die Bahnen, 20,8 und 34,3 AE, stammen aus der NASA-Tabelle.",
    paleblueNote: "Am 14. Februar 1990 drehte Voyager 1 ihre Kamera zurück. Nach den JPL-Daten dieser Karte war sie an diesem Tag 40,6 AE von der Sonne entfernt, 6,1 Milliarden km (NASA: etwa 6 Milliarden). Auf ihrem Bild ist die Erde ein heller, sanft blauer Punkt in einem Strahl aus Sonnenlicht (NASA). Künstlerische Darstellung, nicht maßstäblich: Voyager 1 ist ein einfaches Modell und viel zu groß, und die Abstände sind die der gestauchten Karte. Punkt und Ring zeigen, wo die Erde an diesem Tag stand. Hinter dem Knopf sieht man den Punkt aus der Nähe mit der Erde von heute; so hat Voyager sie nie gesehen.",
    andromedaNote: "Die Andromeda-Galaxie, 2,5 Millionen Lichtjahre entfernt (NASA). Künstlerische Darstellung, ein einfaches Modell und keine Simulation der echten Galaxien, vergrößert und um Milliarden Jahre beschleunigt. Erster Akt: 2012 sagte die NASA einen frontalen Zusammenstoß in etwa vier Milliarden Jahren voraus, aus beiden würde eine große elliptische Galaxie. Zweiter Akt: 2025 fand eine Studie mit Hubble und Gaia nur eine Chance von 50 zu 50 auf einen Zusammenstoß in den nächsten zehn Milliarden Jahren; die Große Magellansche Wolke kann die Milchstraße aus der Bahn ziehen (ESA/Hubble). Wie es ausgeht, ist wieder offen.",
    betelgeuseNote: "Beteigeuze, ein roter Überriese: An Stelle der Sonne reichte seine Oberfläche über die Bahn des Jupiter hinaus (NASA). Die Entfernung ist unsicher: Die NASA sagt etwa 725 Lichtjahre, die Parallaxe bei SIMBAD (Hipparcos) ergibt etwa 500, mit großem Fehler. Künstlerische Darstellung, von Monaten auf Sekunden verkürzt: Der Stern stößt eine Blase aus heißem Gas aus, ein Teil seiner Oberfläche kühlt ab, und das Gas verdichtet sich zu einer Staubwolke, die den Süden des Sterns verdeckt (ESO). Im Februar 2020 hatte er mehr als zwei Drittel seiner Helligkeit verloren, im April 2020 leuchtete er wieder wie zuvor (NASA, ESO). Die Explosion hinter dem Knopf ist ausgedacht; wann sie kommt, ist unbekannt.",
    clipperNote: "Europa Clipper der NASA, gestartet am 14. Oktober 2024, soll Jupiter im April 2030 erreichen; noch ist sie nicht dort. So soll es einmal aussehen: Die Sonde ist mit ihren Sonnensegeln etwa 30 m breit (NASA), hier viel zu groß gezeichnet; Einzelheiten sind vereinfacht.",
    europaNote: "Europa, der viertgrößte Mond des Jupiter (NASA). Künstlerische Darstellung: Europa und Jupiter haben ihr echtes Größenverhältnis (JPL-Daten der Karte), doch der Abstand ist verkürzt; wirklich sind es etwa 9,6 Jupiterradien. Seine Karte ist echt, die Farben folgen den Bildern der NASA: hellblaues und braunes Eis mit rotbraunen Linien. Das Fenster im Eis und der Blick ins Wasser sind ausgedacht, niemand hat sie gesehen; eine warme Quelle am Meeresboden ist nur möglich, nicht beobachtet. Unter der Eisdecke gibt es starke Hinweise auf einen Ozean aus Salzwasser, der mehr als doppelt so viel Wasser enthalten könnte wie alle Ozeane der Erde (NASA). Wie dick das Eis ist, ist hier frei gezeichnet.",
    proximaWaterNote: "Niemand hat auf Proxima b Wasser gesehen. Die ESO: Es lässt sich nicht ausschließen, und nur in den sonnigsten Gegenden, auf der zum Stern gewandten Seite oder in einem Gürtel um den Äquator. Beide Möglichkeiten werden abwechselnd gezeigt. Künstlerische Darstellung: Land, Eis und Farben sind erfunden.",
    proximaNote: "Proxima Centauri, nach SIMBAD 4,25 Lichtjahre entfernt (NASA-Tabelle: 4,24). Künstlerische Darstellung, nicht maßstäblich: Proxima b kreist in etwa 7 Millionen km Abstand um ihren Stern, 5 % des Abstands der Erde zur Sonne (ESO); hier liegen die Bahnen viel enger und die Planeten sind etwa 8-mal zu groß. Wie ihre Oberfläche aussieht, weiß niemand. Sie liegt in blassrotem Licht (ESO). Die Ausbrüche sind größer und häufiger gezeichnet, als sie sind; starke Ultraviolett- und Röntgenausbrüche hat der Stern aber wirklich (ESO). Innen kreist der kleinere Proxima d (NASA-Tabelle). Ein Jahr von 11,2 Tagen dauert hier 60 Sekunden.",
    peg51Note: "51 Pegasi, nach SIMBAD 50,6 Lichtjahre entfernt (die NASA sagt etwa 50). Künstlerische Darstellung: Gesehen hat 51 Pegasi b niemand, seine Farben sind erfunden. Stern und Abstand von 0,052 AE sind im echten Verhältnis gezeichnet, der Planet viermal so groß; sein Radius von 1,26 Jupiterradien ist eine Schätzung (NASA). Ein Jahr von 4,2 Tagen dauert hier 16 Sekunden. Das Wackeln des Sterns und das Wandern der dunklen Linien in seinem Spektrum sind stark übertrieben: Durch dieses Hin und Her, mal ins Blaue, mal ins Rote, wurde der Planet 1995 gefunden (NASA). Auch seine Streifen, Wirbel und das Glühen sind ausgedacht.",
    sgrHere: "Sagittarius A*, das Schwarze Loch im Zentrum der Milchstraße, etwa viermillionenmal so massereich wie die Sonne (ESO). Das Schwarze Loch mit seiner Gasscheibe ist eine künstlerische Darstellung, nicht maßstäblich.",
    sgrA: "Sagittarius A*, etwa 27.000 Lichtjahre entfernt. Mit bloßem Auge ist es nicht zu sehen: Staub in der Milchstraße verschluckt das sichtbare Licht aus ihrem Zentrum, nur Radiowellen, Infrarotlicht und Röntgenstrahlen kommen durch (ESO). Das Schwarze Loch mit seiner Gasscheibe ist eine künstlerische Darstellung und viel zu groß: Am Himmel ist es so klein wie ein Donut auf dem Mond (ESO). Das langsame Hineinziehen ist nur ein Bildeffekt.",
    same: "Wähle zwei verschiedene Planeten.",
    none: "Keine Bahn gefunden.",
    fictionTag: "(FIKTIV)",
    spectralMode: { off: "Spektralklasse: aus", highlight: "Spektralklasse: hervorheben", isolate: "Spektralklasse: isolieren" },
    spectralNote: (cls, lo, hi, hosts, planets, unknown) =>
      `Klasse ${cls} (${lo}). ${hosts} Wirtssterne mit ${planets} Planeten. Die Klasse kommt aus der Sterntemperatur; ${unknown} Sterne haben keine und zählen als ohne Klasse.`,
    spectralRange: (min, max) => (max === Infinity ? `über ${min} K` : min === 0 ? `unter ${max} K` : `${min} bis ${max} K`),
    measure: "Entfernung messen",
    measureStop: "Messen beenden",
    measureHint: "Klicke einen ersten Stern an.",
    measureSecond: (a) => `${a}: klicke einen zweiten Stern an.`,
    measureResult: (d) =>
      `${d.a} nach ${d.b}: ${d.ly} Lichtjahre (${d.pc} Parsec). Das Licht braucht ${d.ly} Jahre. Gerade Linie im echten Raum, auf der Karte gebogen, weil sie gestaucht ist. Die Katalogabstände haben Messfehler.`,
  },
};
// Japanese and Bulgarian: what is not translated shows in English (see i18n-extra.js).
for (const l of Object.keys(TRAVEL_EXTRA)) TRAVEL_UI[l] = { ...TRAVEL_UI.en, ...TRAVEL_EXTRA[l] };
