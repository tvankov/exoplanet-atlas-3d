// The learning path "How stars are born", made to play with (the phase "play", see widgetOf in learn.js): five steps with small 2D pictures
// and games. The moving pictures of steps 1, 3, 4 and 5 are simple play models: they show the idea (gravity gathers cold gas, grains stick
// together, a cloud makes many stars at once, a turning cloud becomes a disk), not real sizes or times; the texts say so.
// Numbers: AU Mic is 20 to 30 million years old, the Sun about 4.6 billion (one NASA page says 4.5 in its introduction); the Orion Nebula
// is about 1,500 light years away, the Pleiades about 445 (NASA, a number not agreed by all); PDS 70 b was the first confirmed image of a
// planet forming (ESO, 2018). Distances, orbits and years of discovery of AU Mic and PDS 70: the NASA table of the map (data/stars.json).
// Tests: tests/birthplay.test.mjs.

import { guessGame } from "./guess.js";
import { el, button, still, stage, disc, label, part, chips, truthGame } from "./alphaplay.js";
import { loadTable } from "./exoplay.js";

export const SUN_MYR = 4600;
export const AU_MIC_MYR = [20, 30];
// minutes of a day that an age takes, if the Sun's age were one day
export const dayMinutes = (myr) => (myr / SUN_MYR) * 24 * 60;

// a tiny play model: particles pull each other together; warmth shakes them apart (not to scale)
export function makeCloud(n, seed = 1) {
  let r = seed;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: n }, () => ({ x: rnd(), y: rnd(), vx: 0, vy: 0 }));
}
export function stepCloud(ps, warmth, rnd = Math.random) {
  const G = 0.000003;
  for (const a of ps) {
    let ax = 0;
    let ay = 0;
    for (const b of ps) {
      if (a === b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy + 0.0004;
      const f = G / (d2 * Math.sqrt(d2));
      ax += dx * f;
      ay += dy * f;
    }
    a.vx = (a.vx + ax) * 0.9 + (rnd() - 0.5) * warmth * 0.03;
    a.vy = (a.vy + ay) * 0.9 + (rnd() - 0.5) * warmth * 0.03;
  }
  // the walls of the box send particles back
  for (const a of ps) {
    a.x += a.vx;
    a.y += a.vy;
    if (a.x < 0 || a.x > 1) (a.vx *= -1), (a.x = Math.min(1, Math.max(0, a.x)));
    if (a.y < 0 || a.y > 1) (a.vy *= -1), (a.y = Math.min(1, Math.max(0, a.y)));
  }
}
// how bunched the cloud is: the share of particles with at least 4 neighbours closer than 0.05
export function clumpiness(ps) {
  let n = 0;
  for (const a of ps) {
    let k = 0;
    for (const b of ps) if (a !== b && (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < 0.0025) k++;
    if (k >= 4) n++;
  }
  return n / ps.length;
}

const TEXT = {
  en: {
    nf: "en",
    loading: "Loading …",
    truth: { title: "True or false?", yes: "True", no: "False", right: "Right!", wrong: "Not right.", next: "Next", done: (n, all) => `${n} of ${all} right.`, again: "Start again" },
    guess: { title: "First guess, then find out", ask: "Guess", next: "Next question", again: "Guess again", verdict: { tight: "Nearly exact!", near: "Close.", far: "Far off." }, score: (n, all) => `You were close on ${n} of ${all}.` },
    model: "A simple play model: it shows the idea, not real sizes or times.",
    source: "Numbers: the NASA Exoplanet Archive, the table of this map (October 2026).",
    cloudTitle: "Cold or warm cloud?",
    cloudHint: "Gas in a cloud. Gravity pulls it together; warmth shakes it apart. Make the cloud cold or warm and watch whether clumps form.",
    cold: "cold",
    warm: "warm",
    restart: "New cloud",
    clumps: (p) => `${p} % of the gas sits in clumps`,
    ageTitle: "Young and old",
    ageHint: "If the Sun's age were one day, how long would AU Mic have lived?",
    sun: "Sun",
    ageSun: "Sun: about 4,600 million years = 24 hours",
    ageMic: (a, b) => `AU Mic: 20 to 30 million years = ${a} to ${b} minutes`,
    stagesTitle: "From clump to star",
    stages: ["A cold clump in a cloud", "It collapses and heats up", "A protostar: a baby star", "Fusion begins: the star shines"],
    stageNext: "Next stage",
    diskTitle: "Grains grow into planets",
    diskHint: "Grains of rock and ice go round a young star. When two touch, they stick together. Watch the biggest body grow.",
    bodies: (n, m) => `${n} bodies left, the biggest made of ${m} grains`,
    pdsTitle: "PDS 70: planets being born",
    pdsHint: "The two young planets of PDS 70, as in the NASA table.",
    pdsCard: (name, au, year, rade) => `${name}: ${au} AU from its star (${au} times the Earth–Sun distance), about ${rade} Earth radii, found ${year} by imaging.`,
    pdsDist: (ly) => `The table puts PDS 70 at ${ly} light years; ESO says almost 400.`,
    clusterTitle: "One cloud, many stars",
    clusterHint: "A big cloud breaks up into many clumps: a whole group of stars is born together, a star cluster.",
    clusterAgain: "Once more",
    nebulaTitle: "From cloud to disk",
    nebulaHint: "A turning cloud collapses and becomes a flat disk: in the middle the Sun, around it the material from which the planets grow.",
  },
  de: {
    nf: "de",
    loading: "Wird geladen …",
    truth: { title: "Stimmt das?", yes: "Stimmt", no: "Stimmt nicht", right: "Richtig!", wrong: "Nicht richtig.", next: "Weiter", done: (n, all) => `${n} von ${all} richtig.`, again: "Von vorn" },
    guess: { title: "Erst raten, dann erfahren", ask: "Raten", next: "Nächste Frage", again: "Nochmal raten", verdict: { tight: "Fast genau!", near: "Nah dran.", far: "Weit daneben." }, score: (n, all) => `Du lagst bei ${n} von ${all} nah dran.` },
    model: "Ein einfaches Spielmodell: Es zeigt die Idee, nicht echte Größen oder Zeiten.",
    source: "Zahlen: das Exoplanet Archive der NASA, die Tabelle dieser Karte (Oktober 2026).",
    cloudTitle: "Kalte oder warme Wolke?",
    cloudHint: "Gas in einer Wolke. Die Schwerkraft zieht es zusammen, Wärme schüttelt es auseinander. Mach die Wolke kalt oder warm und sieh, ob Klumpen entstehen.",
    cold: "kalt",
    warm: "warm",
    restart: "Neue Wolke",
    clumps: (p) => `${p} % des Gases sitzen in Klumpen`,
    ageTitle: "Jung und alt",
    ageHint: "Wäre das Alter der Sonne ein einziger Tag: Wie lange hätte AU Mic dann gelebt?",
    sun: "Sonne",
    ageSun: "Sonne: etwa 4.600 Millionen Jahre = 24 Stunden",
    ageMic: (a, b) => `AU Mic: 20 bis 30 Millionen Jahre = ${a} bis ${b} Minuten`,
    stagesTitle: "Vom Klumpen zum Stern",
    stages: ["Ein kalter Klumpen in einer Wolke", "Er stürzt ein und heizt sich auf", "Ein Protostern: ein Sternenbaby", "Die Kernfusion beginnt: Der Stern leuchtet"],
    stageNext: "Nächste Stufe",
    diskTitle: "Körnchen wachsen zu Planeten",
    diskHint: "Körnchen aus Gestein und Eis kreisen um einen jungen Stern. Berühren sich zwei, bleiben sie aneinander haften. Sieh zu, wie der größte Körper wächst.",
    bodies: (n, m) => `${n} Körper übrig, der größte aus ${m} Körnchen`,
    pdsTitle: "PDS 70: Planeten im Entstehen",
    pdsHint: "Die zwei jungen Planeten von PDS 70, wie in der NASA-Tabelle.",
    pdsCard: (name, au, year, rade) => `${name}: ${au} AE von seinem Stern (${au}-mal der Abstand Erde–Sonne), etwa ${rade} Erdradien, gefunden ${year} per Foto.`,
    pdsDist: (ly) => `Die Tabelle nennt für PDS 70 ${ly} Lichtjahre, die ESO fast 400.`,
    clusterTitle: "Eine Wolke, viele Sterne",
    clusterHint: "Eine große Wolke zerfällt in viele Klumpen: Eine ganze Gruppe von Sternen entsteht zusammen, ein Sternhaufen.",
    clusterAgain: "Noch einmal",
    nebulaTitle: "Von der Wolke zur Scheibe",
    nebulaHint: "Eine sich drehende Wolke stürzt ein und wird zu einer flachen Scheibe: in der Mitte die Sonne, rundherum das Material, aus dem die Planeten wachsen.",
  },
};
const textOf = (lang) => TEXT[lang] ?? TEXT.en; // Japanese and Bulgarian show the English text for now
const isDe = (lang) => lang === "de";
const num = (tx, v, d = 0) => v.toLocaleString(tx.nf, { maximumFractionDigits: d });
const W = 320;
const guesses = (tx, items) => guessGame({ text: tx.guess, items });
function loaded(tx, title, hint, fill) {
  const p = part(title, hint);
  const wait = el("p", "hint", tx.loading);
  p.append(wait);
  loadTable()
    .then((stars) => {
      wait.remove();
      fill(p, stars);
    })
    .catch(() => (wait.textContent = "—"));
  return p;
}

// ---- 1. clouds of gas and dust
function cloudPart(tx) {
  const p = part(tx.cloudTitle, tx.cloudHint);
  let ps = makeCloud(90, 7);
  let warmth = 0.05;
  let frame = 0;
  let shown = "";
  const count = el("p", "sun-count");
  const H = 200;
  const canvas = stage(W, H, tx.cloudTitle, (ctx) => {
    if (!still()) stepCloud(ps, warmth);
    for (const q of ps) disc(ctx, 10 + q.x * (W - 20), 10 + q.y * (H - 20), 2.4, warmth < 0.5 ? "#9fd0ff" : "#ffb35c");
    if (frame++ % 20 === 0) {
      const text = tx.clumps(Math.round(clumpiness(ps) * 100));
      if (text !== shown) count.textContent = shown = text;
    }
  });
  const { row, set } = chips(["cold", "warm"], { cold: tx.cold, warm: tx.warm }, { cold: "#9fd0ff", warm: "#ffb35c" }, (id) => (warmth = id === "cold" ? 0.05 : 1));
  set("cold");
  p.append(row, canvas, count, button("uni-link", tx.restart, () => (ps = makeCloud(90, Math.floor(Math.random() * 1e6) + 1))), el("p", "hint", tx.model));
  return p;
}
const CLOUD_TRUTH = {
  en: [
    ["Stars are born in cold clouds of gas and dust.", true, "Yes: in molecular clouds (NASA)."],
    ["Warm gas clumps together more easily than cold gas.", false, "No: the clouds are cold, that is why the gas clumps (NASA)."],
    ["The Orion Nebula is the nearest large region where stars are born.", true, "Yes, about 1,500 light years away (NASA)."],
  ],
  de: [
    ["Sterne entstehen in kalten Wolken aus Gas und Staub.", true, "Ja: in Molekülwolken (NASA)."],
    ["Warmes Gas ballt sich leichter zusammen als kaltes.", false, "Nein: Die Wolken sind kalt, darum ballt sich das Gas (NASA)."],
    ["Der Orionnebel ist das nächste große Sternentstehungsgebiet.", true, "Ja, etwa 1.500 Lichtjahre entfernt (NASA)."],
  ],
};
export function birthCloudWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    cloudPart(tx),
    truthGame(CLOUD_TRUTH[de ? "de" : "en"], tx.truth),
    guesses(tx, [
      { id: "orionNeb", question: de ? "Wie viele Lichtjahre ist der Orionnebel entfernt?" : "How many light years away is the Orion Nebula?", min: 10, max: 100000, log: true, real: 1500, tight: 0.08, near: 0.3, show: (v) => (de ? `${num(tx, v)} Lichtjahre` : `${num(tx, v)} light years`), realText: de ? "Etwa 1.500 Lichtjahre (NASA): Sein Licht, das wir heute sehen, flog um das Jahr 500 los." : "About 1,500 light years (NASA): the light we see today set off around the year 500." },
    ])
  );
  return root;
}

// ---- 2. from clump to protostar
function stagesPart(tx) {
  const p = part(tx.stagesTitle);
  let stage0 = 0;
  const now = el("p", "sun-count");
  const H = 160;
  const canvas = stage(W, H, tx.stagesTitle, (ctx, t) => {
    const cx = W / 2;
    const cy = H / 2;
    const wob = still() ? 0 : Math.sin(t * 3);
    if (stage0 === 0) {
      for (let i = 0; i < 40; i++) {
        const a = i * 2.4;
        const r = 20 + ((i * 37) % 50);
        disc(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, 2, "#6f86b0");
      }
    } else if (stage0 === 1) {
      for (let i = 0; i < 40; i++) {
        const a = i * 2.4 + (still() ? 0 : t);
        const r = (8 + ((i * 37) % 30)) * (0.8 + 0.2 * wob);
        disc(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, 2, "#c98a5a");
      }
    } else if (stage0 === 2) {
      ctx.strokeStyle = "rgba(200, 120, 70, 0.5)";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
      disc(ctx, cx, cy, 12, "#d0603a", 10);
    } else {
      disc(ctx, cx, cy, 16, "#ffd25a", 18 + 4 * wob);
    }
  });
  const show = () => (now.textContent = `${stage0 + 1}/4 · ${tx.stages[stage0]}`);
  show();
  p.append(canvas, now, button("uni-primary", tx.stageNext, () => ((stage0 = (stage0 + 1) % 4), show())));
  return p;
}
function agePart(tx) {
  const p = part(tx.ageTitle, tx.ageHint);
  const [a, b] = AU_MIC_MYR.map((m) => num(tx, dayMinutes(m), 1));
  const H = 90;
  p.append(
    stage(W, H, tx.ageTitle, (ctx) => {
      const x0 = 20;
      const x1 = W - 20;
      ctx.fillStyle = "rgba(255, 210, 90, 0.8)";
      ctx.fillRect(x0, 20, x1 - x0, 16);
      ctx.fillStyle = "#ff7a4a";
      ctx.fillRect(x0, 52, Math.max(2, ((x1 - x0) * 25) / SUN_MYR), 16);
      label(ctx, tx.sun, x0, 14, "left", "#ffd25a");
      label(ctx, "AU Mic", x0 + 8, 64, "left", "#ff7a4a");
    }),
    el("p", "", tx.ageSun),
    el("strong", "", tx.ageMic(a, b))
  );
  return p;
}
export function birthProtoWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    stagesPart(tx),
    agePart(tx),
    guesses(tx, [
      { id: "micAge", question: de ? "Wie viele Millionen Jahre ist AU Mic alt?" : "How many million years old is AU Mic?", min: 1, max: 10000, log: true, real: 25, tight: 0.2, near: 0.6, show: (v) => (de ? `${num(tx, v)} Millionen Jahre` : `${num(tx, v)} million years`), realText: de ? "20 bis 30 Millionen Jahre (NASA)." : "20 to 30 million years (NASA)." },
      { id: "older", question: de ? "Wie viel Mal älter ist die Sonne mindestens als AU Mic?" : "At least how many times older is the Sun than AU Mic?", min: 2, max: 10000, log: true, real: 150, tight: 0.08, near: 0.3, show: (v) => (de ? `${num(tx, v)}-mal` : `${num(tx, v)} times`), realText: de ? "Mindestens 150-mal: 4.600 geteilt durch 30." : "At least 150 times: 4,600 divided by 30." },
    ])
  );
  return root;
}

// ---- 3. the disk and the planets
function diskPart(tx) {
  const p = part(tx.diskTitle, tx.diskHint);
  const count = el("p", "sun-count");
  let shown = "";
  const make = () =>
    Array.from({ length: 70 }, (_, i) => ({ r: 30 + ((i * 53) % 100) + Math.random() * 6, a: Math.random() * Math.PI * 2, m: 1 }));
  let bodies = make();
  const H = 220;
  const canvas = stage(W, H, tx.diskTitle, (ctx) => {
    const cx = W / 2;
    const cy = H / 2;
    const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, 140);
    g.addColorStop(0, "rgba(201, 162, 122, 0.22)");
    g.addColorStop(1, "rgba(201, 162, 122, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 140, 105, 0, 0, Math.PI * 2);
    ctx.fill();
    disc(ctx, cx, cy, 8, "#ffd25a", 10);
    for (const b of bodies) {
      if (!still()) {
        b.a += 0.9 / b.r ** 1.5; // the inner ones go round faster
        b.r += (Math.random() - 0.5) * 1.2;
      }
    }
    // touching bodies stick together
    for (let i = 0; i < bodies.length; i++)
      for (let j = i + 1; j < bodies.length; j++) {
        const A = bodies[i];
        const B = bodies[j];
        const ax = A.r * Math.cos(A.a);
        const ay = A.r * Math.sin(A.a);
        const bx = B.r * Math.cos(B.a);
        const by = B.r * Math.sin(B.a);
        const reach = 5 + Math.sqrt(A.m) + Math.sqrt(B.m);
        if ((ax - bx) ** 2 + (ay - by) ** 2 < reach * reach) {
          A.r = (A.r * A.m + B.r * B.m) / (A.m + B.m);
          A.m += B.m;
          bodies.splice(j, 1);
          j--;
        }
      }
    for (const b of bodies) disc(ctx, cx + b.r * Math.cos(b.a), cy + b.r * Math.sin(b.a) * 0.75, 1.2 + Math.sqrt(b.m) * 1.1, b.m > 1 ? "#c9806a" : "#8aa2c8");
    const text = tx.bodies(bodies.length, Math.max(...bodies.map((b) => b.m)));
    if (text !== shown) count.textContent = shown = text;
  });
  p.append(canvas, count, button("uni-link", tx.clusterAgain, () => (bodies = make())), el("p", "hint", tx.model));
  return p;
}
function pdsPart(tx) {
  return loaded(tx, tx.pdsTitle, tx.pdsHint, (p, stars) => {
    const s = stars.find((x) => x.hostname === "PDS 70");
    const planets = [...s.planets].sort((a, b) => a.pl_orbsmax - b.pl_orbsmax);
    const H = 150;
    const far = Math.max(...planets.map((q) => q.pl_orbsmax));
    p.append(
      stage(W, H, tx.pdsTitle, (ctx, t) => {
        const cx = W / 2;
        const cy = H / 2;
        const k = 60 / far;
        // the planets' orbits (seen from above, drawn round), the gap they clear, and the outer disk
        ctx.fillStyle = "rgba(201, 128, 106, 0.18)";
        ctx.beginPath();
        ctx.ellipse(cx, cy, 140, 66, 0, 0, Math.PI * 2);
        ctx.ellipse(cx, cy, 90, 44, 0, 0, Math.PI * 2, true);
        ctx.fill("evenodd");
        disc(ctx, cx, cy, 6, s.color, 6);
        planets.forEach((q, i) => {
          const r = q.pl_orbsmax * k;
          ctx.strokeStyle = "rgba(138, 162, 200, 0.35)";
          ctx.beginPath();
          ctx.ellipse(cx, cy, r * 1.3, r * 0.65, 0, 0, Math.PI * 2);
          ctx.stroke();
          const a = (still() ? 1 : t * 0.4) / Math.sqrt(q.pl_orbsmax ** 3 / 9000) + i * 2;
          disc(ctx, cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r * 0.65, 4, "#c9806a");
          label(ctx, q.pl_name.split(" ").pop(), cx + Math.cos(a) * r * 1.3 + 8, cy + Math.sin(a) * r * 0.65 - 4, "left", "#ffffff");
        });
      }),
      ...planets.map((q) => el("p", "", tx.pdsCard(q.pl_name, num(tx, q.pl_orbsmax, 1), q.disc_year, num(tx, q.pl_rade)))),
      el("p", "", tx.pdsDist(num(tx, s.dist_ly))),
      el("p", "hint", tx.source)
    );
  });
}
export function birthDiskWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    diskPart(tx),
    pdsPart(tx),
    guesses(tx, [
      { id: "pds2018", question: de ? "In welchem Jahr zeigte die ESO das erste bestätigte Bild eines Planeten im Entstehen?" : "In which year did ESO show the first confirmed image of a planet being born?", min: 1950, max: 2026, real: 2018, tight: 0.001, near: 0.003, show: (v) => String(v), realText: de ? "2018: PDS 70 b." : "2018: PDS 70 b." },
    ])
  );
  return root;
}

// ---- 4. stars are born in groups
function clusterPart(tx) {
  const p = part(tx.clusterTitle, tx.clusterHint);
  let t0 = null;
  const seeds = Array.from({ length: 24 }, (_, i) => ({ x: 0.15 + ((i * 0.618) % 1) * 0.7, y: 0.2 + ((i * 0.382 + 0.1) % 1) * 0.6, c: ["#9fd0ff", "#fff4ea", "#ffd2a1", "#ffad6c"][i % 4] }));
  const H = 180;
  const canvas = stage(W, H, tx.clusterTitle, (ctx, t) => {
    t0 ??= t;
    const k = still() ? 1 : Math.min(1, (t - t0) / 6);
    // the cloud fades as the stars light up
    const g = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 140);
    g.addColorStop(0, `rgba(120, 90, 160, ${0.55 * (1 - k)})`);
    g.addColorStop(1, "rgba(120, 90, 160, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    seeds.forEach((s, i) => {
      const on = Math.min(1, Math.max(0, k * 1.6 - i / 40));
      if (on > 0) disc(ctx, s.x * W, s.y * H, 1 + on * 2.4, s.c, on * 6);
    });
  });
  p.append(canvas, button("uni-link", tx.clusterAgain, () => (t0 = null)), el("p", "hint", tx.model));
  return p;
}
const CLUSTER_TRUTH = {
  en: [
    ["Stars are often born in groups.", true, "Yes: such groups are called star clusters (NASA)."],
    ["The Pleiades lie in the constellation Taurus.", true, "Yes: an open star cluster in Taurus."],
    ["Everyone agrees that the Pleiades are exactly 445 light years away.", false, "No: NASA gives about 445 and adds that this number is not agreed by all."],
  ],
  de: [
    ["Sterne entstehen oft in Gruppen.", true, "Ja: Solche Gruppen heißen Sternhaufen (NASA)."],
    ["Die Plejaden liegen im Sternbild Stier.", true, "Ja: ein offener Sternhaufen im Stier."],
    ["Alle sind sich einig, dass die Plejaden genau 445 Lichtjahre entfernt sind.", false, "Nein: Die NASA nennt rund 445 und fügt hinzu, dass diese Zahl nicht allgemein anerkannt ist."],
  ],
};
export function birthClusterWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    clusterPart(tx),
    truthGame(CLUSTER_TRUTH[de ? "de" : "en"], tx.truth),
    guesses(tx, [
      { id: "pleiades", question: de ? "Wie viele Lichtjahre sind die Plejaden entfernt?" : "How many light years away are the Pleiades?", min: 10, max: 10000, log: true, real: 445, tight: 0.08, near: 0.3, show: (v) => (de ? `${num(tx, v)} Lichtjahre` : `${num(tx, v)} light years`), realText: de ? "Rund 445 Lichtjahre (NASA); die Zahl ist nicht allgemein anerkannt." : "About 445 light years (NASA); the number is not agreed by all." },
    ])
  );
  return root;
}

// ---- 5. the birth of the Sun
function nebulaPart(tx) {
  const p = part(tx.nebulaTitle, tx.nebulaHint);
  let t0 = null;
  const grains = Array.from({ length: 140 }, (_, i) => ({ a: i * 2.39996, r: 20 + ((i * 47) % 110), h: (((i * 31) % 100) / 100 - 0.5) * 2 }));
  const H = 200;
  const canvas = stage(W, H, tx.nebulaTitle, (ctx, t) => {
    t0 ??= t;
    const k = still() ? 1 : Math.min(1, (t - t0) / 8); // 0: round cloud, 1: flat disk
    const cx = W / 2;
    const cy = H / 2;
    for (const g of grains) {
      const a = g.a + (still() ? 0 : t * (0.3 + k) * (40 / g.r));
      const r = g.r * (1 - 0.35 * k);
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r * 0.35 + g.h * r * 0.6 * (1 - k);
      disc(ctx, x, y, 1.6, "#c9a27a");
    }
    disc(ctx, cx, cy, 4 + 8 * k, "#ffd25a", 4 + 12 * k);
  });
  p.append(canvas, button("uni-link", tx.clusterAgain, () => (t0 = null)), el("p", "hint", tx.model));
  return p;
}
const SUN_TRUTH = {
  en: [
    ["The Sun and the Earth were born from the same cloud.", true, "Yes: from much of the rest of the solar nebula came the planets, the Earth too (NASA)."],
    ["The Sun is older than 10 billion years.", false, "No: about 4.6 billion years (NASA; the same page also rounds to 4.5)."],
    ["The cloud from which the Sun was born was turning.", true, "Yes: a huge turning cloud of gas and dust, the solar nebula (NASA)."],
  ],
  de: [
    ["Die Sonne und die Erde entstanden aus derselben Wolke.", true, "Ja: Aus einem Großteil des übrigen Materials des Sonnennebels entstanden die Planeten, auch die Erde (NASA)."],
    ["Die Sonne ist älter als 10 Milliarden Jahre.", false, "Nein: etwa 4,6 Milliarden Jahre (NASA; dieselbe Seite rundet auch auf 4,5)."],
    ["Die Wolke, aus der die Sonne entstand, drehte sich.", true, "Ja: eine riesige, sich drehende Wolke aus Gas und Staub, der Sonnennebel (NASA)."],
  ],
};
export function birthSunWidget(lang) {
  const tx = textOf(lang);
  const de = isDe(lang);
  const root = el("div", "sun-play");
  root.append(
    nebulaPart(tx),
    truthGame(SUN_TRUTH[de ? "de" : "en"], tx.truth),
    guesses(tx, [
      { id: "sunBirth", question: de ? "Vor wie vielen Milliarden Jahren entstand die Sonne?" : "How many billion years ago was the Sun born?", min: 0.1, max: 100, log: true, step: 0.1, real: 4.6, tight: 0.05, near: 0.25, show: (v) => (de ? `${num(tx, v, 1)} Milliarden Jahre` : `${num(tx, v, 1)} billion years`), realText: de ? "Vor etwa 4,6 Milliarden Jahren (NASA)." : "About 4.6 billion years ago (NASA)." },
    ])
  );
  return root;
}
