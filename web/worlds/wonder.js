// Two more places to walk about in while something huge goes on: the forest of ice on the night side of Europa that glows by itself,
// and the plain on Mars where a dust devil passes right over the visitor.
import * as THREE from "three";
import { V, rand, noise, smooth, heightOf, mirror, airSky } from "./kit.js";
import { giant, swarm } from "./space.js";
import { sounds, billows, flare } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";
import { barren, hung, GROUND, cellTexture } from "./wild.js";
import { astronaut } from "./people.js";

// ---- Europa: the glowing forest of ice
// Rows of blades that run east and west, as the Sun would cut them at the equator. The visitor walks in the lane between two rows.
const lane = (z) => 2.4 * Math.sin(z * 0.045) + 0.9 * Math.sin(z * 0.11 + 1);
const BLADES = (() => {
  const random = rand(618), out = [];
  for (let row = -13; row <= 13; row++) {
    if (row === 0) continue;
    const off = Math.sign(row) * (4.1 + (Math.abs(row) - 1) * 7.2);
    for (let z = -96 + random() * 5; z < 90; z += 5.4 + random() * 2.6) {
      const x = off + lane(z) + (random() - 0.5) * 1.5, far = Math.hypot(x, z);
      if (far > 98 || random() < 0.07 || (Math.abs(row) === 1 && Math.abs(z + 4) < 2.2)) continue; // (a gate to both sides near the landing place)
      const inner = Math.abs(row) === 1;
      out.push({ x, z, row, long: 2.3 + random() * 1.5, tall: (inner ? 5.2 : 6.6) + random() ** 1.6 * (inner ? 5.5 : 8), wide: 0.62 + random() * 0.42, turn: (random() - 0.5) * 0.24, seed: random(), kind: Math.floor(random() * 4) });
    }
  }
  return out;
})();
export const europaglow = {
  id: "europaglow", gravity: 1.314, speed: 2.2, reach: 42, pitch: 0.16, look: V(0, 14, -60),
  blocks: BLADES.filter((b) => Math.hypot(b.x, b.z) < 50).flatMap((b) => [-0.55, 0, 0.55].map((k) => [b.x - Math.sin(b.turn) * -k * b.long, b.z + k * b.long, 1.05])),
  turning: true, spots: [[-0.75, -10.75, 3.5], [-5, -23, 3.5], [1.25, 7, 3.5], [-5.5, -30.5, 3.5]],
  shots: [{ x: lane(3), z: 3, yaw: 0.05, pitch: 0.2 }, { x: lane(-5), z: -5, yaw: -0.1, pitch: 0.16 }, { x: lane(-17), z: -17, yaw: 0.45, pitch: 0.42 }, { x: lane(-24), z: -24, yaw: 0.2, pitch: 0.34 }],
  tourShots: [{ x: lane(-5), z: -5, yaw: -0.1, pitch: 0.16, fov: 78 }, { x: lane(-17), z: -17, yaw: 0.5, pitch: 0.44, fov: 82 }, { x: lane(12), z: 12, yaw: 0.05, pitch: -0.12, fov: 74 }, { x: lane(-24), z: -24, yaw: 0.2, pitch: 0.4, fov: 76 }],
  height: heightOf({ seed: 419, rough: 0.6, bumps: 0, hills: 5, radius: 1560800, shape: (x, z, h) => h - 0.35 * Math.exp(-(((x - lane(z)) / 1.6) ** 2)) + 0.35 }),
  text: {
    de: { title: "Europa: Der leuchtende Eiswald", landing: "Landung auf der Nachtseite des Jupitermonds Europa. Hier leuchtet das Eis wohl von selbst.", note: "Nachts unter −180 °C. Die Strahlung wäre für Menschen tödlich.", jumped: "Etwa 3,4 m hoch: Europa zieht nicht einmal ein Siebtel so stark wie die Erde.",
      spots: [["Das Leuchten", "Aus Jupiters Strahlungsgürtel prasseln ohne Pause schnelle Teilchen auf das Eis. Im Labor schimmert salziges Eis dabei grünlich, bläulich oder weiß. Auf Europa hat es noch niemand gesehen. Hier ist es viel heller gezeigt."], ["Klingen aus Eis", "Forscher halten für möglich, dass nahe am Äquator solche Klingen stehen, bis zu fünfzehn Meter hoch. Bewiesen ist es nicht. Kleinere gibt es in den Anden."], ["Der Ozean unter dir", "Viele Kilometer unter deinen Füßen liegt vermutlich ein Meer. Es hätte mehr Wasser als alle Ozeane der Erde zusammen."], ["Jupiter", "Er ist vierundzwanzigmal so breit wie unser Vollmond. In der Nacht ist er hier die hellste Lampe am Himmel."]] },
    en: { title: "Europa: the glowing forest of ice", landing: "Landing on the night side of Jupiter's moon Europa. Here the ice probably glows by itself.", note: "Below −180 °C at night. The radiation would kill a person.", jumped: "About 3.4 m high: Europa pulls less than a seventh as hard as the Earth.",
      spots: [["The glow", "Fast particles from Jupiter's radiation belt rain down on the ice without a break. In the laboratory salty ice then shimmers greenish, bluish or white. On Europa nobody has seen it yet. Here it is shown much brighter."], ["Blades of ice", "Researchers think that blades like these may stand near the equator, up to fifteen metres high. It is not proven. Smaller ones exist in the Andes."], ["The ocean below you", "Many kilometres under your feet there is probably a sea. It would hold more water than all the oceans of the Earth together."], ["Jupiter", "It is twenty-four times as wide as our full Moon. At night it is the brightest lamp in this sky."]] },
  },
  build(ctx) {
    const { scene, height, phone, renderer, quiet, camera } = ctx, random = rand(23), loud = sounds(quiet), time = { value: 0 };
    const toJupiter = V(-0.2, 0.5, -0.84).normalize(), sun = V(0.62, -0.5, 0.6).normalize();
    const HUE = `vec3 hueOf(vec2 p) { float a = many2(p * 0.021 + 5.0), b = many2(p * 0.034 + 40.0); vec3 g = mix(vec3(0.05, 0.95, 0.62), vec3(0.06, 0.42, 1.0), smoothstep(0.42, 0.6, a)); return mix(g, vec3(0.62, 0.9, 1.0), smoothstep(0.56, 0.74, b) * 0.8); }
      // the rain of particles comes and goes in slow waves
      float waves(vec2 p) { return 0.62 + 0.3 * sin(p.x * 0.05 + p.y * 0.085 - uTime * 0.75 + many2(p * 0.03) * 7.0) + 0.16 * sin(p.y * 0.21 + uTime * 0.5); }`;
    barren(ctx, {
      sun: toJupiter, light: 0.55, lightColour: 0xffd9b0, fill: [0x3a6c78, 0x1c5058, 0.8], maps: { base: [196, 206, 214], spread: 24, stones: 240, pits: 50, regolith: 420, seed: 421 }, rocks: 0x9fb8c4, jagged: true, big: 1.6, many: 0.5,
      relief: {
        strength: 1.2, uniforms: { uTime: time },
        land: "uniform float uTime; float fissure(vec2 p) { return cells2(vec2(p.x * 0.2, p.y * 0.07) + (vec2(soft2(p * 0.5), soft2(p * 0.5 + 30.0)) - 0.5) * 0.2).y; } float land(vec2 p) { return many2(vec2(p.x * 0.9, p.y * 0.35)) * 0.34 + many2(p * 3.1) * 0.05 + smoothstep(0.0, 0.06, fissure(p)) * 0.12; }",
        tone: "float salt = smoothstep(0.5, 0.68, many2(vec2(p.x * 0.09, p.y * 0.03) + 12.0)); c = mix(c * vec3(0.62, 0.82, 0.95), c * vec3(0.62, 0.36, 0.26), salt * 0.75);",
        ember: `float salt = smoothstep(0.5, 0.68, many2(vec2(p.x * 0.09, p.y * 0.03) + 12.0)), seam = smoothstep(0.03 + 0.03 * soft2(p * 1.3), 0.0, fissure(p)) * (0.35 + 0.9 * soft2(p * 2.1)), grainy = many2(p * 1.7);
          vec3 hue = mix(vec3(0.05, 0.95, 0.62), vec3(0.06, 0.42, 1.0), smoothstep(0.42, 0.6, many2(p * 0.021 + 5.0))); float w = 0.62 + 0.3 * sin(p.x * 0.05 + p.y * 0.085 - uTime * 0.75 + many2(p * 0.03) * 7.0);
          e = hue * w * (0.05 + 0.13 * grainy * grainy + 0.62 * seam) * (1.0 - 0.8 * salt);
          vec2 g = p * 17.0; vec3 o = own3(floor(g)); float s = smoothstep(0.4, 0.05, length(fract(g) - 0.3 - 0.4 * o.xy)) * step(0.93, o.z); e += mix(hue, vec3(1.0), 0.5) * s * pow(0.5 + 0.5 * sin(uTime * (1.0 + o.x * 3.0) + o.y * 60.0), 12.0) * 2.4 * smoothstep(22.0, 3.0, far);`,
      },
    });

    // four shapes of blade: thin lenses with a jagged crest, their flanks hollowed out in steps like snow that the Sun has eaten
    const shape = (seed, fine) => {
      const around = fine ? 44 : 18, up = fine ? 60 : 16, at = [], index = [];
      for (let j = 0; j <= up; j++) for (let i = 0; i < around; i++) {
        const h = j / up, a = (i / around) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), crest = 1 - 0.2 * noise(c * 2.2 + seed * 9, seed * 5) - 0.42 * Math.abs(c) ** 1.7 * (0.6 + 0.6 * noise(seed * 31, c * 1.4 + 4));
        const y = h * crest, bite = (noise(y * 9 + seed * 17, c * 2.6 + (s > 0 ? 5 : 0)) - 0.5) * 0.5 + (Math.abs(((y * 6.5 + noise(c * 2 + seed, y * 3) * 1.6 + 10) % 1) - 0.5) - 0.25) * 0.7;
        const w = Math.sign(s) * Math.abs(s) ** 0.8 * ((1 - h) ** 1.15 * 0.9 + 0.035) * (1 + bite), l = c * ((1 - h) ** 0.62 * 0.97 + 0.03) * (1 + (noise(y * 7 + seed * 3, c > 0 ? 2 : 9) - 0.5) * 0.36);
        at.push(w + Math.sin(h * 2.2 + seed * 6) * h * 0.22, y, l);
      }
      for (let j = 0; j < up; j++) for (let i = 0; i < around; i++) { const a = j * around + i, b = j * around + ((i + 1) % around), c = a + around, d = b + around; index.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)), g.setIndex(index), g.computeVertexNormals();
      return g;
    };
    const ice = new THREE.MeshStandardMaterial({ color: 0x5c7c88, roughness: 0.32, side: THREE.DoubleSide });
    const base = height;
    ice.onBeforeCompile = (s) => {
      s.uniforms.uTime = time, s.uniforms.uGrain = { value: filmNoise() }, s.uniforms.uCells = { value: cellTexture() };
      s.vertexShader = s.vertexShader.replace("void main() {", "varying vec3 vIce; varying float vUp; void main() {").replace("#include <begin_vertex>", "#include <begin_vertex>\n vUp = position.y; vIce = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("void main() {", `varying vec3 vIce; varying float vUp; uniform float uTime; ${GROUND} ${HUE}
        float cups(vec2 a) { float d = cells2(a).x, f = cells2(a * 2.7 + 4.0).x; return d * d * 0.62 + f * f * 0.16 + many2(a * 5.0) * 0.045; }
 void main() {`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
          // hollows like cups, with sharp ridges between them, as the Sun eats them into old snow
          float away = length(vViewPosition), e = 0.012 + away * 0.0014; vec2 a = vec2(vIce.z * 1.15 + vIce.x * 0.8, vIce.y * 0.8) + (vec2(soft2(vIce.zy * 0.8), soft2(vIce.zy * 0.8 + 19.0)) - 0.5) * 0.7;
          { float l0 = cups(a), l1 = cups(a + vec2(e, 0.0)), l2 = cups(a + vec2(0.0, e));
            normal = normalize(normal + (viewMatrix * vec4(0.0, l0 - l2, l0 - l1, 0.0)).xyz * 0.42 / e * smoothstep(75.0, 8.0, away) * 0.8); }`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
          { vec3 q = vIce, eye = normalize(vViewPosition), hue = hueOf(q.xz); float rim = pow(1.0 - abs(dot(normal, eye)), 1.8), layers = many2(vec2(q.y * 1.9 + soft2(q.xz * 0.7) * 1.4, q.z * 0.16 + q.x * 0.1)), veins = pow(1.0 - abs(soft2(vec2(q.z * 0.9 + q.x * 0.4, q.y * 0.55)) * 2.0 - 1.0), 7.0);
            float brim = smoothstep(0.16, 0.0, cells2(a).y) * 0.7 + smoothstep(0.14, 0.0, cells2(a * 2.7 + 4.0).y) * 0.3, thin = smoothstep(0.12, 0.95, vUp), salt = smoothstep(0.5, 0.66, layers);
            float lit = (0.05 + 0.5 * rim + 0.4 * thin * thin + 0.3 * veins * (0.3 + thin) + 0.13 * brim * (0.35 + thin)) * (0.3 + 1.2 * layers) * waves(q.xz + q.y * 0.6) * (1.0 - 0.45 * salt * (1.0 - thin));
            totalEmissiveRadiance += hue * lit * 1.9 + mix(hue, vec3(1.0), 0.6) * pow(rim, 3.0) * thin * 0.55;
            // where a heavy particle strikes, a point flashes
            vec3 g = floor(q * 5.0); float f = fract(sin(dot(g, vec3(12.9, 78.2, 37.7))) * 43758.5); totalEmissiveRadiance += vec3(0.7, 1.0, 0.95) * step(0.985, f) * smoothstep(0.35, 0.05, length(fract(q * 5.0) - 0.5)) * pow(0.5 + 0.5 * sin(uTime * (1.5 + f * 40.0 - 39.0) + f * 9000.0), 24.0) * 5.0 * smoothstep(40.0, 5.0, length(vViewPosition)); }`);
    };
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), turn = new THREE.Euler(), at = V(0, 0, 0), size = V(1, 1, 1);
    for (let kind = 0; kind < 4; kind++) for (const near of [true, false]) {
      const list = BLADES.filter((b) => b.kind === kind && Math.hypot(b.x, b.z) < (phone ? 34 : 46) === near);
      if (!list.length) continue;
      const mesh = new THREE.InstancedMesh(shape(kind * 0.37 + 0.11, near && !phone ? true : near), ice, list.length);
      list.forEach((b, i) => {
        // the foot reaches under the lowest ground round about, so that no blade floats
        let low = 1e9; for (const k of [-1, 0, 1]) for (const s of [-1, 1]) low = Math.min(low, base(b.x + s * b.wide, b.z + k * b.long));
        mesh.setMatrixAt(i, m.compose(at.set(b.x, low - 0.45, b.z), q.setFromEuler(turn.set(0, b.turn + (b.seed > 0.5 ? Math.PI : 0), (b.seed - 0.5) * 0.12)), size.set(b.wide, b.tall, b.long)));
      });
      mesh.castShadow = near && !phone, mesh.receiveShadow = true, mesh.frustumCulled = false, scene.add(mesh);
    }

    const spot = hung(toJupiter, 12), jupiter = giant(spot.radius, { colours: ["#323034", "#453c37", "#5c4c3f", "#6e5b47", "#5b3c28", "#796651", "#66442c", "#847663", "#8b816e", "#51301f", "#5d3823", "#81725f", "#8a806d", "#69503b", "#533624", "#766551", "#614d3c", "#4c423b", "#38343a"], turb: 0.045, sun, rim: 0x9a8670, spot: [0.35, -0.36, 0.85, 0.13], spotColour: 0xb0603e, shade: 0.9 });
    jupiter.position.copy(spot.at), jupiter.rotation.set(0.35, 0.2, 0.25), scene.add(jupiter);
    // Io, small and yellow, beside it
    const io = hung(V(-0.42, 0.52, -0.8), 0.9), ball = new THREE.Mesh(new THREE.SphereGeometry(io.radius, 24, 16), new THREE.MeshBasicMaterial({ color: 0xe8cf7a, fog: false }));
    ball.position.copy(io.at), scene.add(ball);
    // the lamp of someone who walks ahead
    const who = astronaut({ hands: [[-0.38, 0.98, 0.3], [0.52, 1.5, 0.42]], elbows: [[-0.44, 1.22, 0.05], [0.5, 1.3, 0.1]] }), wz = -12.6, wx = lane(wz) - 1.1;
    who.position.set(wx, height(wx, wz) - 0.02, wz), who.rotation.y = Math.PI - 0.35, scene.add(who);
    who.traverse((o) => { if (o.isMesh && o.material.emissive) (o.material = o.material.clone()), o.material.emissive.copy(o.material.color).multiply(new THREE.Color(0.035, 0.09, 0.11)); }); // (the ice all round lights the suit)
    const lamp = new THREE.SpotLight(0xffe6c0, 60, 26, 0.5, 0.7, 1.5), beam = flare(0.5, 0xfff0d8, 3);
    lamp.position.set(wx, who.position.y + 1.85, wz - 0.25), lamp.target.position.set(wx - 2.6, who.position.y + 3.4, wz - 9), beam.position.copy(lamp.position), scene.add(lamp, lamp.target, beam);
    const motes = swarm(scene, phone ? 260 : 500, 0.022, 0x9ffff0, { glowing: true, opacity: 0.9 }), fly = Array.from({ length: motes.at.length / 3 }, () => ({ x: random() * 26, y: random() * 7, z: random() * 26, s: random() * 6.28 }));
    mirror(renderer, scene, 0x0c2a30, 0x0e4a48, toJupiter, 0.7);
    const eye = V(0, 0, 0);
    return {
      bloom: [0.7, 0.7, 0.5],
      update(dt, now, rig) {
        time.value = now, jupiter.material.uniforms.uTime.value = now * 0.3;
        camera.getWorldPosition(eye);
        const wrap = (v, e, l) => e + ((((v - e + l / 2) % l) + l) % l) - l / 2, floor = height(rig.position.x, rig.position.z);
        // grains knocked loose from the ice by the particles
        fly.forEach((f, i) => motes.set(i, wrap(f.x + Math.sin(now * 0.2 + f.s) * 0.6, eye.x, 26), floor + ((f.y + now * 0.12) % 7), wrap(f.z + Math.cos(now * 0.17 + f.s) * 0.6, eye.z, 26)));
        motes.done();
        loud.rumble(0.1 + 0.05 * Math.sin(now * 0.5), 70), loud.hiss(0.035 + 0.02 * Math.sin(now * 0.75), 5200);
      },
      dispose: () => loud.stop(),
    };
  },
};

// ---- Mars: inside the dust devil
// It wanders on a long loop and passes over the visitor once each time round. Real ones are some 30 to 100 m wide here and may stand kilometres high.
const LOOP = 66, trail = (k) => { const a = k * Math.PI * 2; return [-120 * (1 - Math.cos(a)) + 22 * Math.sin(a * 2), 330 * Math.sin(a)]; }; // (it comes from ahead and leaves behind one's back)
export const dustdevil = {
  id: "dustdevil", gravity: 3.72, speed: 2.6, reach: 42, pitch: 0.22, look: V(0, 60, -140),
  turning: true, spots: [[0, -8, 4], [7, -3.5, 4], [-3, 5.75, 4], [-8, 7.25, 3.5]],
  shots: [{ x: 0, z: 5, yaw: 0, pitch: 0.24 }, { x: 0, z: -1, yaw: 0, pitch: 0.36 }, { x: 4, z: 2, yaw: -0.5, pitch: 0.1 }, { x: -8, z: 1, yaw: 3.0, pitch: 0.02 }],
  // (it comes from ahead, passes over one, and one watches it go, along the dark track it leaves)
  tourShots: [{ x: 0, z: 3, yaw: 0.1, pitch: 0.3, fov: 80 }, { x: 4, z: 2, yaw: -0.4, pitch: 0.08, fov: 76 }, { x: -1, z: -2, yaw: 2.98, pitch: 0.3, fov: 80 }, { x: -8, z: 1, yaw: 3.0, pitch: 0.04, fov: 72 }],
  linger: [15, 13, 13, 12],
  height: heightOf({ seed: 877, rough: 0.5, bumps: 60, hills: 14, radius: 3389500, shape: (x, z, h) => h + (0.5 + 0.5 * Math.sin((x * 0.5 + z * 0.8) * 0.28 + noise(x / 9, z / 9) * 3)) ** 2 * 0.4 * smooth(noise(x / 40 + 2, z / 40), 0.4, 0.65) * smooth(Math.hypot(x, z), 6, 20) }),
  text: {
    de: { title: "Mars: Im Staubteufel", landing: "Landung in der Ebene Amazonis Planitia auf dem Mars. Achtung: Da vorn zieht ein Staubteufel heran.", note: "Die Luft ist rund sechzigmal dünner als bei uns.", jumped: "Etwa 1,2 m hoch: Der Mars zieht nur gut ein Drittel so stark wie die Erde.",
      spots: [["Der Riese", "Die Sonne heizt den Boden auf. Warme Luft steigt hoch, dreht sich und reißt den Staub mit. In dieser Ebene fotografierte eine Sonde 2012 einen Staubteufel, der rund zwanzig Kilometer hoch war."], ["Funken im Staub", "Staubkörner reiben aneinander und laden sich auf. Das Mikrofon des Rovers Perseverance hat das Knistern kleiner elektrischer Funken aufgenommen, nur Zentimeter lang."], ["Sturm ohne Kraft", "Er sieht wild aus, wirft dich aber nicht um. In der dünnen Luft fühlt sich selbst ein schneller Wind nur wie eine Brise an."], ["Dunkle Spuren", "Wo er entlangzieht, fegt er den hellen Staub weg. Aus dem All sehen diese Spuren aus wie Kritzeleien."]] },
    en: { title: "Mars: inside the dust devil", landing: "Landing on the plain Amazonis Planitia on Mars. Watch out: a dust devil is coming towards you.", note: "The air is about sixty times thinner than ours.", jumped: "About 1.2 m high: Mars pulls only a little more than a third as hard as the Earth.",
      spots: [["The giant", "The Sun heats the ground. Warm air rises, starts to turn and carries the dust up. On this plain a probe photographed a dust devil in 2012 that stood about twenty kilometres high."], ["Sparks in the dust", "Grains of dust rub against each other and become charged. The microphone of the Perseverance rover recorded the crackle of small electric sparks, only centimetres long."], ["A storm without force", "It looks wild but will not knock you over. In the thin air even a fast wind feels like no more than a breeze."], ["Dark tracks", "Where it passes, it sweeps the bright dust away. From space these tracks look like scribbles."]] },
  },
  build(ctx) {
    const { scene, height, phone, renderer, quiet, camera } = ctx, random = rand(63), loud = sounds(quiet), time = { value: 0 };
    const sun = V(0.62, 0.5, -0.42).normalize(), sky = airSky({ low: 0xd0a07a, mid: 0xbb8763, top: 0x7c5848, halo: 0x90a0b8, sun, tight: 14, disc: 0.0032, clouds: 0.2 }), haze = new THREE.Color(0xc4946f);
    scene.add(sky), scene.fog = new THREE.FogExp2(haze.getHex(), 0.0021);
    const path = Array.from({ length: 25 }, (_, i) => trail(i / 24)).map(([x, z]) => new THREE.Vector2(x, z));
    const { lamp } = barren(ctx, {
      sun, stars: false, light: 2.7, lightColour: 0xffe6cc, fill: [0xf0c4a4, 0x7a4830, 1.05], half: 900, maps: { base: [172, 112, 76], spread: 42, stones: 900, pits: 14, regolith: 260, seed: 879 }, rocks: 0x7c4a34, jagged: true, many: 0.5, big: 2.2,
      relief: {
        strength: 1.4, uniforms: { uPath: { value: path } },
        land: `uniform vec2 uPath[25];
          float land(vec2 p) { float w = p.x * 0.8 + p.y * 0.5 + (soft2(p * 0.05) - 0.5) * 26.0, sand = smoothstep(0.42, 0.62, soft2(p * 0.02 + 3.0));
            return pow(0.5 + 0.5 * sin(w * 0.7 + soft2(p * 0.21) * 2.2), 2.0) * 0.5 * sand + (0.5 + 0.5 * sin(w * 7.0 + soft2(p * 1.3) * 3.0)) * 0.018 * sand + bowls(p, 70.0, 0.4) + bowls(p + 31.0, 21.0, 0.4) + many2(p * 0.6) * 0.3; }
          float swept(vec2 p) { p += (vec2(soft2(p * 0.06), soft2(p * 0.06 + 40.0)) - 0.5) * 7.0; float d = 1e9; for (int i = 0; i < 24; i++) { vec2 a = uPath[i], b = uPath[i + 1] - a, q = p - a; d = min(d, length(q - b * clamp(dot(q, b) / dot(b, b), 0.0, 1.0))); } return d; }`,
        tone: `float road = smoothstep(10.5, 8.0, swept(p) + (many2(p * 0.35) - 0.5) * 5.0 + (many2(p * 1.9) - 0.5) * 2.0), old = smoothstep(0.03, 0.0, abs(soft2(p * 0.011 + 5.0) - 0.5)) + smoothstep(0.022, 0.0, abs(soft2(p * 0.017 + 50.0) - 0.47));
          c *= mix(vec3(1.12, 1.05, 0.98), vec3(0.9, 0.86, 0.84), smoothstep(0.4, 0.65, many2(p * 0.045))); c *= mix(vec3(1.0), vec3(0.44, 0.38, 0.38), clamp(max(road, old * 0.6), 0.0, 1.0));`,
      },
    });

    // the column: shells of turning dust, one inside the other. It leans, bends and widens on its way up
    const COLUMN = `uniform float uTime, uTall, uFoot; uniform vec2 uLean;
      vec2 way(float y) { float h = y / uTall; return uLean * y * (0.35 + 0.65 * h) + vec2(sin(y * 0.011 - uTime * 0.42), cos(y * 0.0083 - uTime * 0.33)) * (4.0 + y * 0.055) * smoothstep(0.0, 90.0, y); }
      float girth(float y) { float h = y / uTall; return uFoot * (0.62 + 1.1 * exp(-y / (uFoot * 0.55)) + 2.6 * pow(h, 1.15) + 0.12 * sin(y * 0.05 - uTime * 1.3)); }`;
    const devils = [], tube = new THREE.CylinderGeometry(1, 1, 1, phone ? 40 : 64, phone ? 60 : 110, true).translate(0, 0.5, 0);
    const devil = (foot, tall, shells, spin) => {
      const g = new THREE.Group(), shared = { uTime: time, uTall: { value: tall }, uFoot: { value: foot }, uLean: { value: new THREE.Vector2(0.1, 0.02) }, uSun: { value: sun }, uNoise: { value: filmNoise() }, uHaze: { value: haze }, uFog: { value: 0.00105 }, uGone: { value: 1 } };
      for (let k = 0; k < shells; k++) {
        const mesh = new THREE.Mesh(tube, new THREE.ShaderMaterial({
          uniforms: { ...shared, uShell: { value: 1 - k * 0.24 }, uSpin: { value: spin * (1 + k * 0.5) }, uOwn: { value: k * 7.3 + foot } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
          vertexShader: `${COLUMN} uniform float uShell; varying vec3 vN, vD, vR; varying float vY;
            void main() { float y = position.y * position.y * uTall, r = girth(y) * uShell, a = atan(position.x, position.z); r *= 1.0 + 0.09 * sin(a * 3.0 + y * 0.03 - uTime * 2.2) + 0.05 * sin(a * 5.0 - y * 0.06 - uTime * 3.1);
              vec3 p = vec3(position.x * r, y, position.z * r); p.xz += way(y); vN = vec3(position.x, 0.0, position.z); vR = vec3(position.x, 0.0, position.z); vY = y; vec4 w = modelMatrix * vec4(p, 1.0); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }`,
          fragmentShader: `uniform float uTime, uTall, uShell, uSpin, uOwn, uFog, uFoot, uGone; uniform vec3 uSun, uHaze; varying vec3 vN, vD, vR; varying float vY; ${FILM}
            void main() {
              vec3 e = normalize(vD), n = normalize(vN); float far = length(vD), face = abs(dot(normalize(vec3(e.x, 0.0, e.z)), n)), h = vY / uTall;
              float turn = uTime * uSpin * 1.15 + 0.35 * sin(vY * 0.021 - uTime * 0.4), c = cos(turn), s = sin(turn); vec2 q = mat2(c, -s, s, c) * vR.xz;
              // threads that wind up round the column, and clouds of dust in it
              float y = vY / uFoot, twist = 0.2 * y, c2 = cos(twist), s2 = sin(twist); vec2 t = mat2(c2, -s2, s2, c2) * q;
              float warp = noise(vec3(t * 1.6, y * 1.1 - uTime * 0.2 + uOwn)) - 0.5; vec3 at = vec3(t * 1.9, y * 1.25 - uTime * 0.32 + uOwn) + warp * vec3(0.9, 0.7, 1.4);
              float cloud = film4(at), fine = film4(at * 3.3 + cloud * 2.2);
              float dens = smoothstep(0.26, 0.74, cloud * 0.72 + fine * 0.36), thick = pow(face, 1.25);
              float a = dens * thick * (1.0 * exp(-h * 1.1) + 0.06) * smoothstep(0.0, uFoot * 0.7, vY) * smoothstep(1.0, 0.55, h) * smoothstep(5.0, 30.0, far) * uGone * smoothstep(0.2, 0.52, noise((vD + cameraPosition) * 0.16 + vec3(0.0, -uTime * 0.5, 0.0)) * 0.6 + noise((vD + cameraPosition) * 0.5) * 0.3 + 0.16 * smoothstep(60.0, 260.0, far));
              float out_ = dot(n * (dot(n, e) < 0.0 ? 1.0 : -1.0), uSun), lit = smoothstep(-0.75, 0.95, out_ + (cloud - 0.5) * 2.0 + (fine - 0.5) * 1.4);
              vec3 dust = mix(vec3(0.10, 0.034, 0.013), vec3(0.62, 0.285, 0.128), lit) * (0.35 + 1.3 * fine) + vec3(0.5, 0.27, 0.13) * pow(max(0.0, dot(e, uSun)), 6.0) * 0.55;
              gl_FragColor = vec4(mix(dust, uHaze, 1.0 - exp(-uFog * far)), a);
              #include <colorspace_fragment>
            }`,
        }));
        mesh.frustumCulled = false, mesh.renderOrder = 2 + shells - k, g.add(mesh);
      }
      scene.add(g), devils.push({ g, shared, foot });
      return devils.at(-1);
    };
    const main = devil(17, 1150, 3, 1), small = [devil(9, 700, 1, 1.4), devil(12, 900, 1, 1.1), devil(6, 420, 1, 1.8)];
    // the skirt of dust at its foot, grains and little stones that race round, and the dust that is all about when it passes
    const puffs = billows(scene, phone ? 46 : 80, { sun, sunColour: 0xe8a878, sky: 0x8a5a40, below: 0x4a2818, fog: 0.0012, fogColour: haze.getHex(), soft: 1.6 }), skirt = puffs.all.map(() => ({ a: random() * 6.28, r: 0.5 + random() * 1.5, k: random(), s: 5 + random() * 9 }));
    const n = phone ? 1400 : 2600, grit = swarm(scene, n, 0.13, 0xe0a070, { opacity: 0.85 }), whirl = Array.from({ length: n }, () => ({ a: random() * 6.28, r: 0.25 + random() ** 0.7 * 1.25, y: random() ** 2 * 34, s: 0.7 + random() * 0.8, k: random() }));
    const inside = new THREE.Mesh(new THREE.SphereGeometry(2.2, 40, 24), new THREE.ShaderMaterial({
      uniforms: { uTime: time, uNoise: { value: filmNoise() }, uDeep: { value: 0 }, uSun: { value: sun } }, transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide,
      vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float uTime, uDeep; uniform vec3 uSun; varying vec3 vD; ${FILM}
        void main() { vec3 d = normalize(vD); float up = d.y, a = 0.0, sum = 0.0; vec3 col = vec3(0.0);
          // three veils that race round at their own speeds, drawn out along the way they fly
          for (int i = 0; i < 3; i++) { float k = float(i), t = uTime * (1.5 + k * 0.8), c = cos(t), s = sin(t); vec2 q = mat2(c, -s, s, c) * normalize(d.xz + 1e-4); float v = film4(vec3(q * (1.7 + k * 1.3), up * (3.4 + k * 4.0) - uTime * 0.2 + k * 9.0)), f = noise(vec3(q * (6.0 + k * 5.0), up * (19.0 + k * 16.0) + k * 5.0)); sum += smoothstep(0.32, 0.8, v * 0.8 + f * 0.24) * (0.52 - 0.1 * k); }
          float light = 0.5 + 0.5 * dot(d, uSun); col = mix(vec3(0.12, 0.042, 0.018), vec3(0.50, 0.225, 0.10), light * light * 0.75 + 0.25 * sum) + vec3(0.7, 0.38, 0.18) * pow(max(0.0, dot(d, uSun)), 14.0) * 0.5;
          // the eye of the storm: over one's head it grows lighter
          a = uDeep * clamp(0.36 + sum * 0.8, 0.0, 0.93) * (1.0 - 0.45 * smoothstep(0.55, 0.98, up)); gl_FragColor = vec4(col, a);
          #include <colorspace_fragment>
        }`,
    }));
    inside.renderOrder = 9, inside.frustumCulled = false, scene.add(inside);
    // small sparks between the grains: a jagged thread of light for a blink
    const bolts = Array.from({ length: 5 }, () => {
      const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9 * 3), 3)), l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: new THREE.Color(3.4, 3.8, 6), transparent: true, opacity: 0, fog: false })), halo = flare(0.55, 0xa0b8ff, 2.4);
      halo.material.opacity = 0;
      l.frustumCulled = false, l.renderOrder = halo.renderOrder = 12, scene.add(l, halo);
      return { l, halo, t: -1, wait: random() * 2 };
    });
    const who = astronaut({ hands: [[-0.2, 1.62, 0.42], [0.62, 1.12, 0.2]], elbows: [[-0.42, 1.42, 0.3], [0.5, 1.26, 0.05]], feet: [[-0.2, 0.1, 0.12], [0.2, 0.1, -0.12]] });
    who.position.set(-4.4, height(-4.4, -15) - 0.02, -15), who.rotation.y = 0.35, scene.add(who);
    who.traverse((o) => o.isMesh && (o.castShadow = true));
    mirror(renderer, scene, 0xc08a66, 0x5a2a18, sun, 0.5);
    const eye = V(0, 0, 0), clear = scene.fog.density, light0 = lamp.intensity;
    // where it is: on its loop, and drawn a little towards the visitor when it comes near
    const place = (now, rig) => { const u = ((now + 40) % LOOP) / LOOP, k = u - 0.145 * Math.sin(u * Math.PI * 2), [x, z] = trail(k), near = smooth(Math.cos(k * Math.PI * 2), 0.6, 1); return [x + rig.x * near, z + rig.z * near]; };
    let deep = 0;
    return {
      bloom: [0.3, 0.5, 0.95],
      update(dt, now, rig) {
        time.value = now, sky.material.uniforms.uTime.value = now;
        camera.getWorldPosition(eye);
        const [x, z] = place(now, rig.position), floor = height(x, z), d = Math.hypot(x - eye.x, z - eye.z);
        main.g.position.set(x, floor - 1.5, z);
        small.forEach((s, i) => { const a = now * 0.012 * (i + 1) + i * 2.3, sx = [-330, 250, 420][i] + Math.sin(a) * 70, sz = [-560, -720, -380][i] + Math.cos(a * 1.3) * 60; s.g.position.set(sx, height(sx, sz) - 2, sz); });
        const aim = smooth(d, 30, 11) * (eye.y - floor < 40 ? 1 : 0);
        deep += (aim - deep) * Math.min(1, dt * 2.4);
        inside.position.copy(eye), inside.material.uniforms.uDeep.value = deep, inside.visible = deep > 0.004;
        main.shared.uGone.value = 1 - 0.75 * deep;
        scene.fog.density = clear + deep * 0.03, lamp.intensity = light0 * (1 - 0.62 * deep);
        const R = main.foot;
        skirt.forEach((p, i) => { const o = puffs.all[i], k = (p.k + now * 0.11) % 1, a = p.a + now * (1.5 / p.r), r = R * p.r * (0.9 + k * 0.9), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; o.x = px, o.z = pz, o.y = height(px, pz) + 1 + k * (14 + 26 * p.r / 2), o.size = p.s * (0.7 + k), o.r = 1.05, o.g = 0.8, o.b = 0.62, o.turn = p.a + now * 0.4; o.alpha = 0.5 * Math.sin(k * Math.PI) * smooth(Math.hypot(px - eye.x, pz - eye.z), 5, 16); });
        puffs.done({ position: eye });
        whirl.forEach((g, i) => { const a = g.a - now * (2.4 * g.s) / (0.35 + g.r), r = R * g.r * (0.8 + g.y * 0.012), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; grit.set(i, px, height(px, pz) + 0.15 + ((g.y + now * 2.2 * g.s) % 34) * g.k ** 0.6, pz); });
        grit.done();
        for (const b of bolts) {
          b.wait -= dt;
          if (b.t < 0 && b.wait < 0 && deep > 0.45) {
            b.t = 0;
            const a = Math.atan2(-Math.sin(rig.rotation?.y ?? 0), -1) * 0 + random() * 6.28, r = 1.6 + random() * 3.4, px = eye.x + Math.cos(a) * r, pz = eye.z + Math.sin(a) * r, py = height(px, pz) + 0.3 + random() * 1.7, way = V(random() - 0.5, random() - 0.5, random() - 0.5).normalize(), long = 0.12 + random() * 0.22, at = b.l.geometry.attributes.position;
            for (let i = 0; i < 9; i++) { const k = i / 8 - 0.5, j = i % 8 ? long * 0.13 : 0; at.setXYZ(i, px + way.x * k * long + (random() - 0.5) * j, py + way.y * k * long + (random() - 0.5) * j, pz + way.z * k * long + (random() - 0.5) * j); }
            at.needsUpdate = true, b.halo.position.set(px, py, pz), loud.hit("spark" + Math.round(now * 10), now, now, { volume: 0.16, pitch: 3200, long: 0.07, sharp: 7000 });
          }
          if (b.t >= 0) { b.t += dt; const k = b.t < 0.05 || (b.t > 0.09 && b.t < 0.15) ? 1 : 0.15; b.l.material.opacity = b.halo.material.opacity = b.t < 0.2 ? k : 0; if (b.t > 0.2) b.t = -1, b.wait = 0.25 + random() * 1.3; }
        }
        const close = smooth(d, 220, 12);
        loud.rumble(0.08 + 0.5 * close, 60 + 50 * close), loud.hiss(0.12 + 1.6 * close * (0.8 + 0.2 * Math.sin(now * 3.1)), 700 + 900 * close);
      },
      dispose: () => loud.stop(),
    };
  },
};
