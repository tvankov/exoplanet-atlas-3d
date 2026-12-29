// Three skies one never forgets: the storm of shooting stars of 1833, the shadow of the Moon over Spain, and a night full of suns in Omega Centauri.
import * as THREE from "three";
import { V, rand, noise, surfaceMaps, ground, stones, stars, sunLight, materials, parts, airSky, mirror } from "./kit.js";
import { light } from "./space.js";
import { water, sounds, billows, firs, ease, track, lens, tremble, flare } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";
import { person } from "./people.js";
import { grass } from "./green.js";
import { farm } from "./cabin.js";
import { family } from "./family.js";
import { badlands } from "./mesas.js";
import { bolide } from "./bolide.js";
import { wildlife } from "./nightlife.js";

const dome = (material, r = 1500) => {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), material);
  material.side = THREE.BackSide, material.depthWrite = false;
  sky.renderOrder = -6, sky.frustumCulled = false;
  return sky;
};
// (the picture of the Milky Way is laid over the sky as light: it must not hide the dawn behind it)
const overSky = (group, power) => { const way = group.children[0].material; way.transparent = true, way.blending = THREE.AdditiveBlending, way.color.setScalar(power); return group; };
const DOME = "varying vec3 vDir; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vDir = position; gl_Position = projectionMatrix * viewMatrix * w; }";

// ---- the night of 13 November 1833
// every streak runs away from one point of the sky, the radiant; reckoned on the graphics chip
function meteors(scene, n, radiant, phone) {
  const quad = new THREE.InstancedBufferGeometry(), random = rand(1833);
  quad.setAttribute("position", new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(n * 4), b = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    // [round the radiant, how far from it, when, how eager to come], [life, brightness, width, colour]
    a.set([random() * 6.2832, 0.12 + random() ** 0.7 * 1.5, random(), i / n], i * 4);
    // most are faint threads, a few are bright: as in a real shower
    const big = random() ** 9;
    b.set([0.3 + random() * 0.45 + big * 0.8, 0.1 + random() ** 3 * 0.85 + big * 2.4, 0.34 + random() ** 2 * 0.3 + big * 1.5, random()], i * 4);
  }
  quad.setAttribute("aA", new THREE.InstancedBufferAttribute(a, 4));
  quad.setAttribute("aB", new THREE.InstancedBufferAttribute(b, 4));
  const side = V(0, 1, 0).cross(radiant).normalize(), up = radiant.clone().cross(side);
  const uniforms = { uTime: { value: 0 }, uMany: { value: 0 }, uR: { value: radiant }, uS: { value: side }, uU: { value: up }, uPixel: { value: 0.0016 } };
  const mesh = new THREE.Mesh(quad, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aA, aB; uniform float uTime, uMany, uPixel; uniform vec3 uR, uS, uU; varying vec2 vC; varying vec4 vLook; varying vec2 vSort;
      vec3 on(float far) { vec3 s = uS * cos(aA.x) + uU * sin(aA.x); return uR * cos(far) + s * sin(far); }
      void main() {
        float round_ = 3.4, k = uTime / round_ + aA.z, turn = floor(k), age = fract(k) * round_ / aB.x;
        // another place every time it comes round
        float jump = fract(sin(turn * 12.9898 + aA.w * 78.233) * 43758.5453), far0 = aA.y;
        float shown = step(aA.w, uMany);
        // a bright one leaves its trail glowing in the thin air a while
        float lasting = step(0.75, aB.z), after = max(age - 1.0, 0.0);
        shown *= step(age, mix(1.25, 3.4, lasting));
        float speed = 0.55 * sin(min(far0 + 0.15, 1.57)), head = far0 + speed * min(age, 1.0), tail = far0 + speed * max(0.0, min(age, 1.25) - 0.8 * (1.0 - step(1.0, age) * lasting));
        tail = min(tail, head - 0.002);
        vec3 h = on(head) * 900.0, t = on(tail) * 900.0;
        vec4 ch = projectionMatrix * viewMatrix * vec4(h + cameraPosition, 1.0), ct = projectionMatrix * viewMatrix * vec4(t + cameraPosition, 1.0);
        if (ch.w < 0.1 || ct.w < 0.1) shown = 0.0;
        float ratio = projectionMatrix[1][1] / projectionMatrix[0][0];
        vec2 along = (ch.xy / ch.w - ct.xy / ct.w) * vec2(ratio, 1.0); along /= max(length(along), 1e-5);
        vec4 p = mix(ct, ch, position.x);
        p.xy += vec2(-along.y / ratio, along.x) * position.y * uPixel * aB.z * (0.35 + 0.65 * position.x) * p.w * 2.4;
        // (low over the land the thick air swallows most of the light and reddens the rest)
        float high = smoothstep(0.015, 0.3, normalize(h).y);
        float bright = aB.y * (1.0 - smoothstep(0.85, 1.25, age)) * smoothstep(0.0, 0.18, age);
        // many end in a little burst, as the last of the grain goes up
        float burst = step(0.62, fract(aB.w * 7.31)) * exp(-pow((age - 0.82) / 0.07, 2.0));
        bright *= 1.0 + burst * 1.7;
        vSort = vec2(lasting, fract(aB.w * 13.7) * 40.0);
        float trail = lasting * step(1.0, age) * 0.16 * exp(-after * 1.3) * (1.0 - smoothstep(2.6, 3.4, age));
        vC = position.xy; vLook = vec4(bright * (0.25 + 0.75 * high), aB.w, trail * high, high);
        gl_Position = shown > 0.5 ? p : vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: `varying vec2 vC; varying vec4 vLook; varying vec2 vSort;
      void main() {
        float x = clamp(vC.x, 0.0, 1.0), y2 = vC.y * vC.y;
        // a fine thread that swells towards its front and dies away softly, no round head
        float a = pow(x, 2.6) * (1.0 - smoothstep(0.9, 1.0, x)) * (exp(-y2 * 9.0) + 0.16 * exp(-y2 * 2.2)) * vLook.x;
        vec3 tint = vLook.y > 0.72 ? vec3(0.62, 1.0, 0.8) : vLook.y < 0.2 ? vec3(1.0, 0.8, 0.55) : vec3(0.82, 0.9, 1.0);
        vec3 col = mix(vec3(1.0, 0.62, 0.36), mix(tint, vec3(1.0), smoothstep(0.75, 0.95, x)), smoothstep(0.05, 0.6, x));
        col = mix(vec3(1.0, 0.55, 0.3) * 0.7, col, 0.35 + 0.65 * vLook.w);
        // the grain tumbles and burns unevenly
        a *= 0.78 + 0.22 * sin(x * 31.0 + vSort.y) * sin(x * 13.0 + vSort.y * 2.0);
        a += vSort.x * exp(-pow((x - 0.91) * 24.0, 2.0) - y2 * 3.0) * vLook.x * 0.75;
        float wake = vLook.z * exp(-y2 * 2.5) * smoothstep(0.0, 0.3, x) * (1.0 - smoothstep(0.75, 1.0, x)) * (0.7 + 0.3 * sin(x * 37.0 + vLook.y * 40.0));
        gl_FragColor = vec4(col * a * 2.6 + vec3(0.5, 0.78, 0.68) * wake, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  scene.add(mesh);
  return uniforms;
}

// November: the oaks and maples stand bare against the sky
function bare(scene, height, places) {
  const random = rand(1113), limbs = [], up = V(0, 1, 0);
  const grow = (from, way, long, thick, depth) => {
    const to = from.clone().addScaledVector(way, long);
    limbs.push([from, to, thick]);
    if (depth <= 0) return;
    for (let k = 0, n = depth > 3 ? 3 : 2 + (random() < 0.6 ? 1 : 0); k < n; k++) {
      const out = V(random() - 0.5, random() - 0.35, random() - 0.5).normalize();
      grow(k ? from.clone().addScaledVector(way, long * (0.55 + random() * 0.45)) : to, way.clone().multiplyScalar(k ? 0.55 : 1).addScaledVector(out, k ? 1 : 0.45).normalize(), long * (0.66 + random() * 0.16), thick * (k ? 0.48 : 0.68), depth - 1);
    }
  };
  const shape = new THREE.CylinderGeometry(0.7, 1, 1, 5, 1, true), skin = new THREE.MeshStandardMaterial({ color: 0x241c17, roughness: 1 });
  return places.map(([x, z, tall], n) => {
  const foot = V(x, height(x, z) - 0.2, z);
  limbs.length = 0;
  grow(V(0, 0, 0), V((random() - 0.5) * 0.16, 1, (random() - 0.5) * 0.16).normalize(), tall * 0.32, tall * 0.028, 6);
  const mesh = new THREE.InstancedMesh(shape, skin, limbs.length);
  const seat = new THREE.Object3D(), way = V(0, 0, 0);
  limbs.forEach(([a, b, r], i) => {
    way.copy(b).sub(a);
    seat.scale.set(r, way.length() * 1.04, r), seat.position.copy(a).add(b).multiplyScalar(0.5), seat.quaternion.setFromUnitVectors(up, way.normalize()), seat.updateMatrix();
    mesh.setMatrixAt(i, seat.matrix);
  });
  mesh.frustumCulled = false, mesh.castShadow = true;
  mesh.position.copy(foot);
  scene.add(mesh);
  return { mesh, foot, limbs: limbs.slice(), phase: n * 1.9 };
  });
}

// hills far off, paler the farther they are, with mist lying at their feet
function ridge(scene, far, tall, seed, crest, foot) {
  const n = 360, at = [], tint = [], index = [], a = new THREE.Color(crest), b = new THREE.Color(foot);
  for (let i = 0; i <= n; i++) {
    const turn = (i / n) * Math.PI * 2, c = Math.cos(turn), d = Math.sin(turn);
    const y = tall * (0.3 + noise(c * 4 + seed, d * 4) * 0.9 + noise(c * 17, d * 17 + seed) * 0.22) + noise(c * 140 + seed, d * 140) * tall * 0.07;
    at.push(c * far, -6, d * far, c * far, y, d * far), tint.push(b.r, b.g, b.b, a.r, a.g, a.b);
    if (i < n) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)), shape.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3)), shape.setIndex(index);
  const mesh = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  scene.add(mesh);
}

export const leonids = {
  id: "leonids", watch: true, brisk: 2.2, runsOn: true, period: 60, exposure: 1.05,
  shots: [{ t: 2, len: 7 }, { t: 13, len: 9 }, { t: 27, len: 7 }, { t: 36, len: 9 }],
  text: {
    de: { title: "Der Sternschnuppen-Sturm von 1833", story: [[0, "Nordamerika, 13. November 1833", "Vor dem Morgen wird Clara wach. Draußen flackert Licht. Brennt die Scheune?"], [8, "Nicht die Scheune", "Es ist der Himmel. Ein Funke, zehn, hundert. Und kein einziger Laut."], [17, "Der Himmel stürzt ein", "Zehntausende in jeder Stunde. Die Mutter kauert sich hin: Ist das das Ende der Welt?"], [27, "Die Nacht wird zum Tag", "Eine Feuerkugel, heller als der Mond, taucht das ganze Land in grünes Licht."], [34, "Clara sieht es", "Schaut! Alle kommen aus demselben Punkt, aus dem Sternbild Löwe. Die Erde rast in eine Staubwolke."], [44, "Kein Stern fehlt", "Als der Morgen graut, steht jeder Stern noch an seinem Platz. Was fiel, war Staub, meist kleiner als Erbsen."], [52, "Die Spur eines Kometen", "Er heißt Tempel-Tuttle und kommt alle 33 Jahre wieder."]] },
    en: { title: "The storm of shooting stars of 1833", story: [[0, "North America, 13 November 1833", "Before dawn Clara wakes. Light flickers outside. Is the barn on fire?"], [8, "Not the barn", "It is the sky. One spark, ten, a hundred. And not a single sound."], [17, "The sky is falling", "Tens of thousands every hour. Her mother crouches down: is this the end of the world?"], [27, "Night turns into day", "A fireball brighter than the Moon bathes the whole land in green light."], [34, "Clara sees it", "Look! They all come from the same point, in the constellation Leo. The Earth is racing into a cloud of dust."], [44, "Not one star is missing", "When dawn breaks, every star is still in its place. What fell was dust, mostly smaller than peas."], [52, "The trail of a comet", "Its name is Tempel-Tuttle, and it returns every 33 years."]] },
  },
  build(ctx) {
    const { renderer, scene, phone } = ctx, random = rand(33), noiseOf = sounds(ctx.quiet);
    const height = (x, z) => {
      const lake = ease(1 - Math.hypot((x - 26) / 84, (z + 78) / 56), 0, 0.28), hill = ease(-z, 125, 420) * 34 * (0.35 + noise(x / 130 + 4, z / 130)) + ease(Math.abs(x), 80, 300) * 16 * noise(x / 90, z / 90);
      return (noise(x / 22, z / 22) - 0.5) * 1.6 * (1 - lake) + (noise(x / 5, z / 5) - 0.5) * 0.22 + hill - lake * 3.2 + 0.55 + 6 * ease(z, -24, 3);
    };
    const uSky = { uTime: { value: 0 }, uGlow: { value: 0 }, uDawn: { value: 1 }, uNoise: { value: filmNoise() } };
    scene.add(dome(new THREE.ShaderMaterial({
      uniforms: uSky, vertexShader: DOME,
      fragmentShader: `uniform float uTime, uGlow, uDawn; varying vec3 vDir; ${FILM}
        void main() {
          vec3 d = normalize(vDir); float y = max(d.y, 0.0);
          vec3 col = mix(vec3(0.030, 0.042, 0.075), vec3(0.004, 0.008, 0.022), smoothstep(0.0, 0.55, y));
          // the first breath of the morning: green blue, then amber at the edge of the land
          float east = smoothstep(-0.35, 0.95, dot(normalize(d.xz + 1e-4), vec2(0.42, -0.91)));
          col += (vec3(0.030, 0.075, 0.11) * exp(-y * 4.2) + vec3(0.34, 0.13, 0.04) * exp(-y * 17.0)) * east * uDawn;
          // a pale band of haze and airglow over the land
          col += vec3(0.014, 0.022, 0.030) * exp(-pow((y - 0.07) / 0.055, 2.0)) + vec3(0.012, 0.016, 0.026) * exp(-y * 11.0);
          // the Milky Way as a broken band
          float band = dot(d, normalize(vec3(0.72, -0.1, 0.55)));
          float w = film5(d * 4.0) - 0.45; float milk = exp(-pow((band + w * 0.22) * 4.6, 2.0)) * (0.35 + film5(d * 9.0)) - smoothstep(0.5, 0.75, film5(d * 6.0 + 5.0)) * exp(-band * band * 70.0) * 0.7;
          col += vec3(0.05, 0.056, 0.08) * max(milk, 0.0) * smoothstep(0.02, 0.25, y);
          gl_FragColor = vec4(col * (1.0 + uGlow * 2.0) + vec3(0.02, 0.035, 0.03) * uGlow, 1.0);
          #include <colorspace_fragment>
        }`,
    })));
    const sky = overSky(stars(phone ? 3500 : 6000, 1300), 0.5);
    sky.children[0].applyQuaternion(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.7)); // the Magellanic Clouds never rise over North America
    scene.add(sky);
    scene.fog = new THREE.FogExp2(0x0a101c, 0.0028);
    const fill = new THREE.HemisphereLight(0x7a94d0, 0x262c38, 3), shine = sunLight(scene, V(0, 1, 0), 0xe2f2ea, 0, phone, 24);
    shine.target.position.set(-1, 5, -9), scene.add(fill, shine.target);
    const maps = surfaceMaps({ base: [92, 98, 70], spread: 44, stones: 200, pits: 30, seed: 1834 }, 110, phone ? 512 : 1024);
    scene.add(ground(height, maps, null, phone, 460));
    const lake = water(renderer, scene, new THREE.PlaneGeometry(300, 132).rotateX(-Math.PI / 2).translate(26, 0, -84), -0.2, { deep: 0x070e1a, wave: 0.013, size: phone ? 512 : 1024, scale: 1.2, strength: 1.35 });
    const wood = [];
    for (let i = 0; i < (phone ? 150 : 300); i++) {
      const x = (random() - 0.5) * 420, z = -132 - random() * 150;
      wood.push([x, z, 7 + random() * 12]);
    }
    for (let i = 0; i < 26; i++) wood.push([(random() < 0.5 ? -1 : 1) * (20 + random() * 60), -14 + random() * 30, 6 + random() * 9]);
    firs(scene, height, wood, { colour: 0x223020 });
    const chimney = farm(scene, height, -8.5, -23);
    const trees = bare(scene, height, [[-6.8, -12.5, 10], [8.6, -17, 11.5], [12.5, -11, 8], [-17, -19, 9], [17, -26, 10], [22, -14, 12]]);
    ridge(scene, 520, 34, 3, 0x0d1522, 0x1b2638), ridge(scene, 780, 74, 11, 0x1a2539, 0x2c3a50);
    const smoke = billows(scene, 18, { sun: V(0.4, 0.5, -0.8), sunColour: 0x2a3440, sky: 0x2a3444, below: 0x241c18, soft: 2.2, grain: 0.9 });
    const kin = family(scene, height);
    const lamp = new THREE.Group(), flame = new THREE.PointLight(0xffb060, 3.4, 7, 1.6), cage = materials().dark;
    { const p = parts(lamp); p.add(new THREE.CylinderGeometry(0.038, 0.045, 0.11, 6), new THREE.MeshBasicMaterial({ color: 0xffc676 })); for (const e of [-0.07, 0.07]) p.add(new THREE.ConeGeometry(0.065, 0.035, 6), cage, [0, e, 0], e < 0 ? [Math.PI, 0, 0] : undefined); p.add(new THREE.TorusGeometry(0.035, 0.006, 6, 16), cage, [0, 0.12, 0]); }
    lamp.add(flare(0.32, 0xffa850, 1), flame), scene.add(lamp);
    // frosty grass up to the shore, reeds in the shallow water
    const meadow = grass(scene, Array.from({ length: phone ? 2600 : 4600 }, () => { const z = 1 - random() ** 0.75 * 30, x = (random() - 0.5) * (10 + (4 - z) * 1.5); return [x, height(x, z) - 0.03, z, 0.12 + random() ** 2 * 0.3]; }), { colour: 0x6a7a58, blades: 11, wide: 0.05, lean: 0.75, spread: 0.6, wind: 0.13, seed: 15 });
    const reed = grass(scene, Array.from({ length: phone ? 260 : 460 }, () => { let x, z; do (x = -16 + random() * 70), (z = -20 - random() * 22); while (height(x, z) < -1 || height(x, z) > 0.4); return [x, height(x, z) - 0.05, z, 1 + random() * 0.8]; }), { colour: 0x55583a, blades: 10, wide: 0.03, lean: 0.4, spread: 0.2, wind: 0.19, seeds: 0.2, seed: 16 });
    const wild = wildlife(scene, height, trees, phone);
    // mist that creeps over the cold lake
    const mist = billows(scene, phone ? 26 : 44, { sun: V(0.4, 0.5, -0.8), sunColour: 0x24303c, sky: 0x1c2634, below: 0x10161e, soft: 2.6, grain: 0.7 });
    mist.all.forEach((o) => Object.assign(o, { px: -46 + random() * 150, pz: -46 - random() * 66, q: random() }));
    const radiant = V(0.1, 0.66, -0.75).normalize(), rain = meteors(scene, phone ? 2600 : 4000, radiant, phone);
    const side = V(0, 1, 0).cross(radiant).normalize(), up = radiant.clone().cross(side), out = V(0, 0, 0);
    const on = (a, far) => out.copy(radiant).multiplyScalar(Math.cos(far)).addScaledVector(side, Math.cos(a) * Math.sin(far)).addScaledVector(up, Math.sin(a) * Math.sin(far)).multiplyScalar(820);
    // a few great fireballs that light up the land
    const great = [[5.6, 4.4, 0.28], [15.2, 4.9, 0.25], [22.4, 4.2, 0.3], [27.4, 0.4, 0.16], [46, 5.1, 0.25]].map(([at, a, far], i) => {
      const spots = Array.from({ length: 103 }, (_, k) => on(a, far + (k / 100) * 0.6).clone());
      return { at, ball: bolide(scene, (k) => spots[Math.min(102, Math.round(k * 100))], 31 + i * 7) };
    });
    return {
      bloom: [0.42, 0.4, 0.8],
      watch(now, cam) {
        const t = now;
        rain.uTime.value = now;
        // one, then ten, then the whole sky
        rain.uMany.value = track(t, [[0, 0.003], [7, 0.006], [12, 0.06], [17, 0.45], [21, 1], [42, 1], [50, 0.22], [58, 0.05]]);
        let flash = 0;
        for (const f of great) {
          const power = f.ball.move(t - f.at, now);
          if (power > flash) (flash = power), shine.position.copy(f.ball.head.position).setY(Math.max(170, f.ball.head.position.y)).normalize().multiplyScalar(90).add(shine.target.position);
        }
        shine.intensity = flash * 3.4;
        const many = rain.uMany.value;
        fill.intensity = 1.9 + many * 1.7 + flash * 1.2;
        uSky.uGlow.value = many * 0.12 + flash * 0.35;
        const tall = cam.aspect < 1;
        // close behind the family first; then the eye rises over their heads, looks up into the storm and comes down again to the lake
        // close on the girl; back as the others come; up into the storm; in again when she finds the point; then out over the morning
        const z = track(t, [[0, -4.5], [8, -4.2], [15, -2.2], [25, -0.2], [31, 0.2], [37, -2.6], [43, -2.8], [52, 2.6], [60, 3.6]]);
        cam.position.set(track(t, [[0, 0.25], [8, 0.45], [16, 1.35], [30, 1.3], [37, 0.9], [44, 1.1], [56, 1.6]]) + Math.sin(now * 0.05) * 0.15, height(0.5, z) + track(t, [[0, 1.05], [8, 1.15], [15, 1.3], [28, 1.35], [37, 0.95], [43, 1.1], [52, 2.6], [60, 3.2]]), z);
        lens(cam, tall ? track(t, [[0, 62], [8, 64], [18, 78], [31, 84], [37, 74], [52, 78]]) : track(t, [[0, 48], [8, 50], [18, 62], [31, 68], [37, 58], [52, 62]]));
        const pitch = track(t, [[0, 0.08], [6, 0.1], [11, 0.24], [17, 0.3], [24, 0.46], [31, 0.42], [34, 0.24], [39, 0.48], [44, 0.42], [50, 0.24], [58, 0.14]]);
        cam.rotation.set(pitch, track(t, [[0, -0.02], [16, -0.05], [28, 0.02], [37, -0.06], [52, -0.1]]) + Math.sin(now * 0.045) * 0.03, 0);
        for (const f of great) f.ball.place(cam); // (they hang in the sky, however one walks)
        lamp.position.copy(kin.move(t, now)), (flame.intensity = 3.4 * (0.92 + 0.05 * Math.sin(now * 17) + 0.04 * Math.sin(now * 41)));
        meadow.uniforms.uTime.value = reed.uniforms.uTime.value = now;
        uSky.uDawn.value = 0.5 + 1.9 * ease(t, 36, 58);
        for (const o of mist.all) o.x = o.px + Math.sin(now * 0.05 + o.q * 9) * 7 + now * 0.12, o.z = o.pz, o.y = 0.7 + o.q * 1.2, o.size = 7 + o.q * 9, o.turn = o.q * 9 + now * 0.01, o.r = o.g = o.b = 1 + flash * 1.6, o.alpha = 0.17;
        mist.done(cam);
        // the fire is still in: a thread of smoke leans away with the night wind
        smoke.all.forEach((o, i) => { const u = (now * 0.07 + i / smoke.all.length) % 1; o.x = chimney.x + u * u * 4.5 + Math.sin(u * 9 + i) * 0.2 * u, o.y = chimney.y + u * 5, o.z = chimney.z, o.size = 0.22 + u * 1.3, o.turn = i + u * 2, o.r = o.g = o.b = 1 + flash, o.alpha = 0.34 * (1 - u) * Math.min(1, u * 9); });
        smoke.done(cam);
        wild.move(now, flash);
        noiseOf.hiss(0.05 + 0.03 * Math.sin(now * 0.6), 300);
        lake.draw(now, cam);
      },
      dispose: () => (noiseOf.stop(), lake.dispose()),
    };
  },
};

// ---- the shadow of the Moon
export const totality = {
  id: "totality", watch: true, brisk: 2.2, runsOn: true, period: 58, exposure: 1,
  shots: [{ t: 2, len: 8 }, { t: 13, len: 6 }, { t: 24, len: 12 }, { t: 41, len: 9 }],
  text: {
    de: { title: "Die totale Sonnenfinsternis", story: [[0, "Südspanien, August 2027", "Ein heißer Morgen, und die Sonne verschwindet. Nur eine schmale Sichel ist noch übrig."], [11, "Der Schatten kommt", "Es wird kühl. Von Westen rast der Mondschatten heran, schneller als der Schall."], [21, "Mitten am Tag wird es Nacht", "Der Mond deckt die Sonne genau zu. Jetzt zeigt sie ihre Krone, heißer als eine Million Grad."], [38, "Der Diamantring", "Ein letzter Blick. Dann bricht der erste Strahl durch ein Tal am Mondrand."], [48, "Der Tag ist zurück", "Gut vier Minuten hat es gedauert. Manche reisen um die halbe Welt, um das noch einmal zu sehen."]] },
    en: { title: "The total solar eclipse", story: [[0, "Southern Spain, August 2027", "A hot morning, and the Sun is vanishing. Only a thin crescent is left."], [11, "The shadow comes", "It grows cool. From the west the shadow of the Moon races in, faster than sound."], [21, "Night in the middle of the day", "The Moon covers the Sun exactly. Now she shows her crown, hotter than a million degrees."], [38, "The diamond ring", "One last look. Then the first ray breaks through a valley at the edge of the Moon."], [48, "The day is back", "It lasted a good four minutes. Some people travel half way round the world to see it once more."]] },
  },
  build(ctx) {
    const { renderer, scene, phone } = ctx, random = rand(27);
    const height = (x, z) => {
      const d = Math.hypot(x, z), hills = ease(d, 40, 260) * (noise(x / 95 + 3, z / 95) - 0.42) * 74 + ease(d, 200, 420) * 26 * noise(x / 160, z / 160 + 7);
      const sea = ease(-x, 60, 170) * (1 - ease(Math.abs(z), 200, 330));
      return THREE.MathUtils.lerp(hills, -9, sea) * ease(d, 8, 60) + (noise(x / 9, z / 9) - 0.5) * 0.7 + 1.2 - ease(d, 14, 80) * 5;
    };
    const sun = V(0.62, 0.62, -0.5).normalize();
    // how far the light has gone: the shadow is a round patch, 260 km wide, that runs over land and sky from the west (-x) to the east
    const eclipse = { uShade: { value: V(-900, 0, 130) }, uDim: { value: 0.3 }, uNear: { value: 0 }, uBands: { value: 0 }, uBandTime: { value: 0 } };
    const SHADE = `uniform vec3 uShade; uniform float uDim;
      float gone(vec2 km) { return 1.0 - smoothstep(uShade.z - 22.0, uShade.z + 26.0, length(km - uShade.xy)); }`;
    const uSky = { ...eclipse, uSun: { value: sun }, uTime: { value: 0 }, uNoise: { value: filmNoise() } };
    const sky = dome(new THREE.ShaderMaterial({
      uniforms: uSky, vertexShader: DOME,
      fragmentShader: `uniform vec3 uSun; uniform float uTime, uNear; varying vec3 vDir; ${FILM} ${SHADE}
        void main() {
          vec3 d = normalize(vDir); float y = max(d.y, 0.012);
          float a = acos(clamp(dot(d, uSun), -1.0, 1.0));
          vec3 day = mix(vec3(0.56, 0.66, 0.78), vec3(0.07, 0.19, 0.46), pow(y, 0.42)) + vec3(0.6, 0.6, 0.55) * exp(-a * 5.0);
          vec2 flat_ = normalize(d.xz + 1e-5);
          // high thin cloud
          vec2 c = d.xz / (y + 0.12); float w = film5(vec3(c * 1.1, 3.0) + film5(vec3(c * 2.2, 8.0)) * 1.2);
          day += vec3(0.32) * smoothstep(0.52, 0.85, w) * smoothstep(0.02, 0.2, y);
          day *= uDim;
          // the air one looks through stands about 9 km high: is it inside the shadow?
          float dark = 0.0; for (int i = 1; i <= 4; i++) dark += gone(flat_ * (float(i) * float(i) * 0.75) / (y / sqrt(1.0 - min(y * y, 0.999)))) * 0.25;
          vec3 night = vec3(0.016, 0.030, 0.078) + vec3(0.05, 0.065, 0.11) * exp(-a * 3.2);
          vec3 col = mix(day, night, dark);
          // far beyond the shadow the day goes on: a ring of evening light all round the horizon
          float ring = exp(-y * 7.6) * dark; col += mix(vec3(0.95, 0.30, 0.10), vec3(1.0, 0.62, 0.26), exp(-y * 16.0)) * ring * (0.62 + 0.3 * film4(vec3(flat_ * 5.0, y * 16.0)));
          col *= 1.0 - 0.9 * uNear; // (the long lens is set for the crown)
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    scene.add(sky);
    const night = overSky(stars(phone ? 500 : 800, 1300), 0.05);
    scene.add(night);
    const venus = light(9, "rgba(255,255,255,1)", "rgba(200,220,255,0)", "rgba(230,240,255,0.25)");
    venus.position.copy(sun.clone().add(V(-0.36, -0.12, 0.1)).normalize().multiplyScalar(1200));
    scene.add(venus);
    const key = sunLight(scene, sun, 0xfff4e0, 3, phone, 40), fill = new THREE.HemisphereLight(0xa8c4ec, 0x7a6a50, 1);
    scene.add(fill);
    const lit = key ?? scene.children.find((o) => o.isDirectionalLight);
    scene.fog = new THREE.FogExp2(0x8ca4bc, 0.0011);
    const maps = surfaceMaps({ base: [150, 128, 92], spread: 46, stones: 700, pits: 60, seed: 28 }, 120, phone ? 512 : 1024);
    const land = ground(height, maps, null, phone, 620), before = land.material.onBeforeCompile;
    // the edge of the shadow is seen running over the hills
    land.material.onBeforeCompile = (s) => {
      before?.(s);
      Object.assign(s.uniforms, eclipse);
      s.fragmentShader = SHADE + "\nuniform float uBands, uBandTime;\n" + s.fragmentShader
        // dry grass and scrub between the stones
        .replace("#include <color_fragment>", "#include <color_fragment>\n { float g = uNoise(vLand.xz * 0.05) * 0.6 + uNoise(vLand.xz * 0.21) * 0.3 + uNoise(vLand.xz * 1.7) * 0.2; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.46, 0.56, 0.27), smoothstep(0.42, 0.66, g)); }")
        .replace("#include <opaque_fragment>", `outgoingLight *= mix(1.0, 0.2, gone(vLand.xz * 0.35));
          // the last sunlight comes through a slit: faint bands of shadow ripple over the ground
          outgoingLight *= 1.0 + uBands * 0.5 * sin((vLand.x * 0.6 + vLand.z * 0.8) * 19.0 + uNoise(vLand.xz * 1.2) * 7.0 + uBandTime * 11.0) * uNoise(vLand.xz * 0.7 + uBandTime * 0.4);
          #include <opaque_fragment>`);
    };
    scene.add(land);
    scene.add(stones(height, { count: phone ? 260 : 520, near: 3, far: 60, small: 0.08, big: 0.7, color: 0xa89878, seed: 29, sharp: true, maps: surfaceMaps({ base: [150, 136, 112], spread: 40, stones: 200, pits: 40, seed: 30 }, 1, 512) }));
    const sea = water(renderer, scene, new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(-430, 0, 0), -5.2, { deep: 0x0a2434, wave: 0.03, size: 512, scale: 0.4 });
    const pines = [];
    for (let i = 0; i < 70; i++) { const a = random() * 6.28, d = 30 + random() * 130, x = Math.cos(a) * d, z = Math.sin(a) * d; if (height(x, z) > -3 && Math.abs(Math.atan2(z, -x)) > 0.35) pines.push([x, z, 3 + random() * 5]); }
    firs(scene, height, pines, { colour: 0x3c4a2c, tiers: 8 });
    const folk = [
      // some look out over the sea to the shadow, the others wait for the Sun
      { coat: 0xd8d2c0, legs: 0x3a4a68, shirt: true, at: [-5.2, -3.6], seed: 31 }, { coat: 0x9a3c38, legs: 0x9a3c38, skirt: true, hair: 0x4a2c18, at: [-6.1, -3.1], pose: "point", seed: 32, tall: 0.95 }, { coat: 0x4a6a8c, legs: 0x4c4438, child: true, shirt: true, tall: 0.68, at: [-5.6, -2.4], seed: 33 },
      { coat: 0x6c7c8c, legs: 0x2c3038, back: 1, at: [4.1, -5.4], seed: 34 }, { coat: 0xc88a44, legs: 0x3c4a66, hair: 0x3a2214, back: 1, pose: "hold", tall: 0.94, at: [4.9, -5.0], seed: 35 }, { coat: 0x38684c, legs: 0x4a4238, child: true, tall: 0.66, pose: "point", back: 1, shirt: true, at: [5.5, -4.5], seed: 36 }, { coat: 0xe0dcd0, legs: 0x343840, shirt: true, pose: "camera", at: [7.0, -3.4], seed: 37 },
    ].slice(0, 7).map(({ at, ...o }, i) => { const g = person({ step: 0.021, ...o }); g.position.set(at[0], height(...at) - 0.02, at[1]), (g.rotation.y = i < 3 ? Math.PI / 2 - 0.3 : -0.89 + (i % 2 ? 0.1 : -0.12)), scene.add(g); return g; });
    // a telescope on its stand, with a filter in front
    const scope = new THREE.Group(), qs = parts(scope), tube = new THREE.MeshStandardMaterial({ color: 0xe8e8e4, roughness: 0.4 }), black = new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.6 });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.2832; qs.rod([Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42], [0, 1.05, 0], 0.018, black); }
    const barrel = new THREE.Group(), qb = parts(barrel);
    qb.cyl(0.075, 0.075, 0.8, tube, [0, 0, 0]), qb.cyl(0.088, 0.088, 0.14, black, [0, 0.44, 0]), qb.cyl(0.03, 0.03, 0.2, black, [0, -0.48, 0]);
    barrel.position.y = 1.12, barrel.quaternion.setFromUnitVectors(V(0, 1, 0), sun), scope.add(barrel);
    scope.position.set(6.3, height(6.3, -4.0) - 0.02, -4.0), scene.add(scope);
    // dry grass between the stones
    const straw = grass(scene, Array.from({ length: phone ? 1500 : 2800 }, () => { const a = random() * 6.2832, d = 2.5 + random() ** 0.7 * 34, k = noise(Math.cos(a) * d * 0.3 + 40, Math.sin(a) * d * 0.3); return [Math.cos(a) * d, height(Math.cos(a) * d, Math.sin(a) * d) - 0.03, Math.sin(a) * d, k > 0.45 ? 0.2 + random() * 0.4 : 0.08]; }), { colour: 0xa8945a, blades: 12, wide: 0.022, lean: 0.7, spread: 0.3, wind: 0.09, seeds: 0.15, seed: 17 });
    // a white village on the slope under the Sun; its lamps go on when the day goes out
    const wall = new THREE.MeshStandardMaterial({ color: 0xf2eee4, roughness: 0.95 }), tiles = new THREE.MeshStandardMaterial({ color: 0xa8603c, roughness: 0.95 }), panes = new THREE.MeshStandardMaterial({ color: 0x2a2c30, emissive: 0xffb050, emissiveIntensity: 0, roughness: 0.5 }), pv = parts(scene), glows = [];
    const VX = 74, VZ = -78, spots = [];
    for (let i = 0; i < 46; i++) {
      const x = VX + (random() - 0.5) * 62, z = VZ + (random() - 0.5) * 46;
      if (spots.some(([a, b]) => Math.hypot(a - x, b - z) < 6.2)) continue;
      spots.push([x, z]);
      const w = 4 + random() * 2.6, d = 4 + random() * 2.4, h = 2.9 + Math.floor(random() * 2) * 2.4, y = Math.min(height(x - 3, z), height(x + 3, z), height(x, z - 3), height(x, z + 3)) - 0.3, turn = Math.atan2(-x, -z) + (random() - 0.5) * 0.7, g = new THREE.Group(), q = parts(g);
      q.add(new THREE.BoxGeometry(w, h + 1.6, d), wall, [0, (h + 1.6) / 2 - 0.8, 0]);
      const gable = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.3, 0), new THREE.Vector2(d / 2 + 0.3, 0), new THREE.Vector2(0, d * 0.26)]);
      q.add(new THREE.ExtrudeGeometry(gable, { depth: w + 0.5, bevelEnabled: false }).translate(0, 0, -(w + 0.5) / 2), tiles, [0, h + 0.8, 0], [0, Math.PI / 2, 0]);
      for (let k = 0; k < h / 2.6; k++) for (const s of [-0.28, 0.28]) if (random() < 0.8) q.add(new THREE.PlaneGeometry(0.62, 0.85), panes, [s * w, 1.7 + k * 2.4, d / 2 + 0.02]);
      g.position.set(x, y, z), g.rotation.y = turn, scene.add(g);
      if (random() < 0.6) { const l = light(5.5, "rgba(255,210,140,0.9)", "rgba(255,140,40,0)", "rgba(255,170,80,0.25)"); l.position.set(x + Math.sin(turn) * 4, y + 3.4, z + Math.cos(turn) * 4), scene.add(l), glows.push([l, random()]); }
    }
    const cy = height(VX + 2, VZ + 4) - 0.4;
    pv.add(new THREE.BoxGeometry(4, 15, 4), wall, [VX + 2, cy + 7.5, VZ + 4]), pv.add(new THREE.ConeGeometry(3.1, 3.4, 4).rotateY(Math.PI / 4), tiles, [VX + 2, cy + 16.7, VZ + 4]);
    // the Sun as one sees it: disc, Moon in front of it, crown, prominences
    const uFace = { uTime: { value: 0 }, uMoon: { value: new THREE.Vector2(0.1, 0.1) }, uTotal: { value: 0 }, uBead: { value: 0 }, uBeads: { value: 0 }, uSide: { value: 1 }, uNoise: { value: filmNoise() } };
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      uniforms: uFace, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: "varying vec2 vC; void main() { vC = (uv - 0.5) * 14.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float uTime, uTotal, uBead, uBeads, uSide; uniform vec2 uMoon; varying vec2 vC; ${FILM}
        void main() {
          float r = length(vC), m = length(vC - uMoon), a = atan(vC.y, vC.x), px = fwidth(r);
          float disc = 1.0 - smoothstep(1.0 - px, 1.0 + px, r), moon = 1.0 - smoothstep(1.04 - px, 1.04 + px, m);
          vec2 e = vec2(cos(a), sin(a));
          float up = max(r - 1.0, 0.0);
          // streamers: pointed helmets at the waist that end in long threads, fine bent brushes at the poles
          float pole = 0.5 - 0.5 * cos(2.0 * (a - 0.35)), waist = 1.0 - pole;
          float bend = a + sin(2.0 * (a - 0.35)) * 0.16 * up / (0.6 + up) + (noise(vec3(e * 1.5, up * 0.22)) - 0.5) * 0.24 * min(up, 2.0); vec2 f = vec2(cos(bend), sin(bend));
          float helmet = film4(vec3(f * 2.0, 2.0)), petals = pow(ridge(vec3(f * 2.6, 7.0)), 3.0);
          float fine = noise(vec3(f * 13.0, 5.0 + up * 0.5)) * 0.42 + noise(vec3(f * 37.0, 9.0 + up * 0.9)) * 0.33 + noise(vec3(f * 90.0, 3.0 + up * 1.6)) * 0.25;
          float reach = 0.16 + (0.2 + 1.35 * pow(helmet, 2.0)) * (0.25 + waist) + 0.55 * petals * waist;
          float crown = exp(-up / 0.055) * 1.7 + exp(-up / reach) * (0.16 + 1.15 * fine * fine) * (0.4 + 0.7 * helmet + 0.5 * petals) + exp(-up / 0.32) * pole * smoothstep(0.42, 0.7, fine) * 0.5 + 0.05 * exp(-up / 1.9);
          // arches of gas over the edge
          crown += pow(ridge(vec3(f * 3.4, up * 3.6 + 4.0)), 9.0) * exp(-up / 0.22) * 0.6;
          crown *= 1.0 - 0.6 * smoothstep(0.5, 0.78, noise(vec3(f * 4.4, 31.0))) * smoothstep(0.02, 0.5, up);
          crown *= smoothstep(6.9, 3.5, r);
          vec3 col = vec3(0.93, 0.96, 1.0) * crown * uTotal * (1.0 - disc);
          // prominences: loops of red hydrogen on the edge
          float loops = smoothstep(0.56, 0.76, noise(vec3(e * 3.6, 61.0))) * (0.25 + 1.3 * pow(ridge(vec3(vC * 9.0, uTime * 0.1)), 3.0));
          col += vec3(1.9, 0.22, 0.32) * loops * exp(-pow(up / 0.085, 2.0)) * uTotal * 2.1 * (1.0 - disc);
          col += vec3(1.5, 0.2, 0.28) * exp(-up / 0.012) * uTotal * 0.9 * (1.0 - disc);
          col += vec3(26.0, 24.0, 21.0) * disc;
          col *= 1.0 - moon;
          // sunlight through the valleys of the edge of the Moon
          vec2 at = normalize(vec2(0.86, 0.5)) * 1.03 * uSide; float b = length(vC - at), clear_ = 1.0 - 0.94 * moon;
          col += (vec3(12.0, 11.4, 10.4) * exp(-b * b * 70.0) * (0.3 + 0.7 * clear_) + vec3(1.3, 1.22, 1.1) * exp(-b * 2.4) * clear_ + (vec3(0.8) * exp(-abs(dot(vC - at, vec2(0.5, -0.86))) * 26.0) + vec3(0.5) * exp(-abs(dot(vC - at, vec2(0.86, 0.5))) * 30.0)) * exp(-b * 1.1) * clear_) * uBead;
          // first a string of pearls: one valley after the other
          for (int i = 0; i < 7; i++) { float k = float(i), g = 0.527 + (k - 3.0) * 0.085 + sin(k * 7.3) * 0.03; vec2 q = vec2(cos(g), sin(g)) * 1.035 * uSide; float o = length(vC - q); col += vec3(6.0, 5.7, 5.2) * exp(-o * o * (900.0 + 500.0 * sin(k * 3.1))) * uBeads * smoothstep(abs(k - 3.0) * 0.24, abs(k - 3.0) * 0.24 + 0.2, uBeads); }
          float cover = max(moon * uTotal, clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0));
          // the dark side of the Moon in the light of the Earth: seas and rays, just to be guessed
          vec2 l = (vC - uMoon) / 1.04; float seas = smoothstep(0.4, 0.62, film5(vec3(l * 1.7, 12.0))), pits = film5(vec3(l * 8.0, 3.0));
          vec3 dim = vec3(0.020, 0.025, 0.036) * (0.45 + 0.75 * seas + 0.35 * pits) * sqrt(max(1.0 - dot(l, l) * 0.6, 0.0));
          gl_FragColor = vec4(col + dim * moon * uTotal, cover);
          #include <colorspace_fragment>
        }`,
    }));
    // drawn a little larger than true, so that a small screen shows its crown
    const radius = 1100 * Math.tan(THREE.MathUtils.degToRad(0.27)) * 1.5;
    face.position.copy(sun).multiplyScalar(1100);
    face.scale.setScalar(radius * 14);
    face.lookAt(0, 0, 0);
    face.renderOrder = -1;
    scene.add(face);
    const glare = flare(1, 0xfff2de, 2.4);
    glare.position.copy(sun).multiplyScalar(1050);
    scene.add(glare);
    const west = new THREE.Vector2(0.14, Math.PI / 2 - 0.35), toSun = new THREE.Vector2(Math.asin(sun.y), Math.atan2(-sun.x, -sun.z)), noiseOf = sounds(ctx.quiet);
    return {
      bloom: [0.38, 0.5, 0.9],
      watch(now, cam) {
        const t = now, total = ease(t, 19.2, 20.6) * (1 - ease(t, 42.4, 45)), back = ease(t, 40.8, 52);
        // the shadow: far out in the west, over us from 19 to 41, then away to the east
        const x = t < 30 ? track(t, [[6, -760], [11, -420], [16, -205], [20.4, 0]]) : ease(t, 41, 49) * 900;
        eclipse.uShade.value.set(x, 0, 130);
        eclipse.uBands.value = ease(t, 12, 16) * (1 - ease(t, 18.6, 19.8)) + ease(t, 43.5, 44.5) * (1 - ease(t, 47, 50)), eclipse.uBandTime.value = now;
        eclipse.uDim.value = t < 30 ? 0.62 - 0.4 * ease(t, 0, 19) : 0.22 + 0.5 * back;
        uSky.uTime.value = uFace.uTime.value = now;
        uFace.uTotal.value = total;
        const slip = t < 30 ? -0.42 * (1 - ease(t, -8, 19.6)) : 0.62 * ease(t, 41, 54);
        uFace.uMoon.value.set(slip * -0.86, slip * -0.5);
        uFace.uBead.value = Math.exp(-(((t - 19.9) / 0.55) ** 2)) + (t < 41.6 ? Math.exp(-(((t - 41.6) / 1) ** 2)) : Math.exp(-(t - 41.6) / 2.2)) * 1.15;
        uFace.uSide.value = t < 30 ? -1 : 1, uFace.uBeads.value = t < 30 ? ease(t, 18.6, 19.4) * (1 - ease(t, 19.7, 20.2)) : ease(t, 40.2, 41.3) * (1 - ease(t, 42.2, 43));
        const strong = t < 30 ? 1 - ease(t, 16, 19.7) : ease(t, 42.8, 47);
        lit.intensity = 0.1 + strong * (t < 30 ? 2.2 - 1.2 * ease(t, 0, 16) : 1.6 * back + 0.4);
        fill.intensity = 0.1 + 0.2 * total + 0.8 * strong * (t < 30 ? 1 - 0.5 * ease(t, 0, 16) : 0.4 + back * 0.6);
        scene.fog.color.setRGB(0.26, 0.34, 0.45).multiplyScalar(0.06 + strong * eclipse.uDim.value * 1.6);
        glare.scale.setScalar(150 + 700 * strong * (t < 30 ? 1 - 0.45 * ease(t, 0, 17) : 0.35 + back * 0.6));
        glare.material.opacity = strong;
        night.children.forEach((o) => (o.material.opacity = total)), (night.visible = total > 0.02), night.children[0].material.color.setScalar(0.05);
        venus.material.opacity = Math.max(ease(t, 15, 19) * (1 - ease(t, 41, 43)), 0);
        const tall = cam.aspect < 1;
        // look west into the shadow, then swing round to the people under the black Sun; then near to it, and back to the land as the day returns
        const turn = ease(t, 16.4, 19.8), zoom = track(t, [[0, 0], [27, 0], [33, 1], [44.4, 1], [50, 0]]), wide = tall ? 0.36 : 0.44, pitch = THREE.MathUtils.lerp(west.x - ease(t, 0, 14) * 0.05, THREE.MathUtils.lerp(wide, toSun.x, ease(t, 26.4, 29.5) * (1 - ease(t, 46.5, 50))), turn), yaw = THREE.MathUtils.lerp(west.y, toSun.y, turn);
        cam.position.set(0, height(0, 0) + 1.8, 0);
        cam.rotation.set(pitch + Math.sin(now * 0.31) * 0.006 * (1 - zoom), yaw + Math.sin(now * 0.23) * 0.02 * (1 - zoom), 0);
        lens(cam, (tall ? 74 + 10 * turn : 60 + 8 * turn) * (1 - zoom) + (tall ? 5.6 : 4.4) * zoom);
        const lampsOn = ease(t, 19.6, 21.5) * (1 - ease(t, 44, 47));
        panes.emissiveIntensity = lampsOn * 1.7, glare.material.opacity = strong * (1 - 0.88 * zoom), eclipse.uNear.value = zoom * zoom * (1 - 0.3 * ease(t, 43, 45));
        for (const [l, k] of glows) l.material.opacity = Math.min(1, Math.max(0, lampsOn * 1.8 - k * 0.8)), l.visible = lampsOn > 0.01;
        straw.uniforms.uTime.value = now;
        folk.forEach((g, i) => (g.rotation.z = Math.sin(now * 0.8 + i * 2) * 0.008));
        if (zoom < 0.6 && t < 24) sea.draw(now, cam);
        noiseOf.hiss(0.5 * ease(t, 12, 19) * (1 - ease(t, 22, 28)), 420); // the wind of the eclipse
      },
      dispose: () => (sea.dispose(), noiseOf.stop()),
    };
  },
};

// ---- a night in the middle of the star cluster Omega Centauri
export const omegacen = {
  id: "omegacen", watch: true, brisk: 2.2, runsOn: true, period: 59, exposure: 1,
  shots: [{ t: 2, len: 7 }, { t: 14, len: 8 }, { t: 25, len: 11 }, { t: 38, len: 12 }],
  text: {
    de: { title: "Omega Centauri: die Nacht der tausend Sonnen", story: [[0, "Diese Welt ist erfunden", "Hier wurde noch kein Planet gefunden. Gäbe es einen, könnte er dem frühen Mars ähneln: roter Fels und Seen. Die Sonne geht unter, du wartest auf die Dunkelheit."], [12, "Eine Nacht muss nicht schwarz sein", "Unsere ist es nur, weil die Sterne so weit auseinander stehen. Hier flammen Tausende auf, viele heller als bei uns die Venus."], [24, "Zehn Millionen Nachbarn", "Im Kern liegt zwischen zwei Sternen im Schnitt nur ein Drittel Lichtjahr. Bei uns sind es vier."], [37, "Das Geheimnis des Haufens", "Er war wohl einmal das Herz einer kleinen Galaxie. Unsere Milchstraße hat sie verschluckt, nur der Kern blieb übrig."], [48, "Nie wieder dunkel", "Wer hier aufwächst, würde unsere dunkle Nacht für ein Märchen halten. Die Sterne folgen Messdaten."]] },
    en: { title: "Omega Centauri: the night of a thousand suns", story: [[0, "This world is invented", "No planet has been found here yet. If there were one, it might resemble early Mars: red rock and lakes. The Sun goes down, you wait for the dark."], [12, "A night need not be black", "Ours is only because the stars are so far apart. Here thousands flare up, many of them brighter than Venus is to us."], [24, "Ten million neighbours", "In the core only a third of a light year lies between two stars on average. With us it is four."], [37, "The secret of the cluster", "It was probably once the heart of a small galaxy. Our Milky Way swallowed it, only the core was left."], [48, "Never dark again", "Whoever grows up here would take our dark night for a fairy tale. The stars follow measured data."]] },
  },
  build(ctx) {
    const { renderer, scene, phone } = ctx, random = rand(5139);
    const height = (x, z) => {
      const lake = ease(1 - Math.hypot((x + 4) / 70, (z + 56) / 40), 0, 0.3), d = Math.hypot(x, z), a = Math.atan2(x, -z);
      // table mountains and needles of rock on the far shore
      const mesa = ease(noise(x / 60 + 11, z / 60 + 2), 0.5, 0.6) * ease(d, 95, 170) * (26 + 30 * noise(x / 140, z / 140)) * (0.4 + 0.6 * ease(Math.abs(a), 0.12, 0.4));
      return mesa * 0.16 * (1 + (noise(x / 9, z / 9) - 0.5) * 0.25) + (noise(x / 14, z / 14) - 0.5) * 1.8 * (1 - lake) + (noise(x / 3, z / 3) - 0.5) * 0.2 - lake * 3 + 0.6;
    };
    const down = V(-0.25, 0, -1).normalize(), uSky = { uTime: { value: 0 }, uLow: { value: 0 }, uSun: { value: down.clone() }, uNoise: { value: filmNoise() } };
    scene.add(dome(new THREE.ShaderMaterial({
      uniforms: uSky, vertexShader: DOME,
      fragmentShader: `uniform float uTime, uLow; uniform vec3 uSun; varying vec3 vDir; ${FILM}
        void main() {
          vec3 d = normalize(vDir); float y = max(d.y, 0.0), a = acos(clamp(dot(d, uSun), -1.0, 1.0));
          vec3 even = mix(vec3(1.1, 0.42, 0.12), vec3(0.24, 0.16, 0.34), smoothstep(0.0, 0.3, y)); even = mix(even, vec3(0.03, 0.05, 0.16), smoothstep(0.2, 0.8, y));
          even += vec3(1.6, 0.75, 0.25) * exp(-a * 3.2);
          vec2 c = d.xz / (y + 0.1); float w = film5(vec3(c * vec2(0.5, 1.6), 1.0) + film5(vec3(c, 4.0)) * 1.3), lit = smoothstep(0.5, 0.78, w) * smoothstep(0.0, 0.1, y) * smoothstep(0.75, 0.2, y);
          even = mix(even, vec3(1.5, 0.5, 0.2) * (0.5 + exp(-a * 1.5)), lit * 0.55);
          // the glow of the countless faint ones, thickest towards the core
          float core = acos(clamp(dot(d, normalize(vec3(0.16, 0.62, -0.76))), -1.0, 1.0));
          vec3 night = vec3(0.016, 0.018, 0.034) + vec3(0.052, 0.038, 0.022) * exp(-core * 1.9) + vec3(0.10, 0.074, 0.042) * exp(-core * core * 16.0);
          night *= 0.75 + 0.5 * film5(d * 5.0);
          night += vec3(0.05, 0.03, 0.02) * exp(-y * 8.0);
          gl_FragColor = vec4(mix(even, night, uLow), 1.0);
          #include <colorspace_fragment>
        }`,
    })));
    // the stars: mostly old and yellowish, many red giants, a few hot blue ones; true points with a glare that grows with their light
    const n = phone ? 5200 : 9000, at = new Float32Array(n * 3), look = new Float32Array(n * 4), core = V(0.16, 0.62, -0.76).normalize(), v = V(0, 0, 0);
    for (let i = 0; i < n; i++) {
      do v.set(random() * 2 - 1, random() * 1.15 - 0.15, random() * 2 - 1); while (v.lengthSq() > 1 || v.lengthSq() < 0.01);
      v.normalize();
      if (random() < 0.45) v.lerp(core, random() ** 0.8).normalize();
      v.toArray(at, i * 3);
      const kind = random(), power = Math.min(1, 0.05 / (random() + 0.012) ** 0.72), c = kind < 0.2 ? [1, 0.36, 0.1] : kind < 0.62 ? [1, 0.74, 0.4] : kind < 0.9 ? [1, 0.95, 0.86] : [0.42, 0.62, 1];
      look.set([...c, power], i * 4);
    }
    const cloud = new THREE.BufferGeometry();
    cloud.setAttribute("position", new THREE.BufferAttribute(at, 3));
    cloud.setAttribute("aLook", new THREE.BufferAttribute(look, 4));
    const uStars = { uOn: { value: 0 }, uTime: { value: 0 }, uSize: { value: 1 } };
    const sky = new THREE.Points(cloud, new THREE.ShaderMaterial({
      uniforms: uStars, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 aLook; uniform float uOn, uTime, uSize; varying vec4 vLook; varying float vBig;
        void main() {
          // the brightest come first
          float on = smoothstep(1.0 - aLook.a - 0.12, 1.0 - aLook.a + 0.06, uOn * 1.15) * smoothstep(-0.02, 0.09, position.y);
          float twinkle = 1.0 + 0.16 * sin(uTime * (5.0 + aLook.a * 9.0) + position.x * 900.0) * (1.0 - smoothstep(0.1, 0.8, position.y));
          vLook = vec4(aLook.rgb, on * twinkle * (0.22 + aLook.a * 1.6)); vBig = aLook.a;
          gl_PointSize = uSize * (2.2 + 34.0 * pow(aLook.a, 1.35));
          gl_Position = projectionMatrix * viewMatrix * vec4(position * 1250.0 + cameraPosition, 1.0);
        }`,
      fragmentShader: `varying vec4 vLook; varying float vBig;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0; float r = length(p); if (r > 1.0) discard;
          float sharp = mix(3.0, 90.0, vBig), a = exp(-r * r * sharp) * 1.6 + exp(-r * 5.0) * 0.22 * vBig * (1.0 - r);
          a += (exp(-abs(p.x) * 60.0) + exp(-abs(p.y) * 60.0)) * pow(1.0 - r, 3.0) * 0.35 * smoothstep(0.35, 0.8, vBig);
          gl_FragColor = vec4(mix(vLook.rgb, vec3(1.0), exp(-r * r * sharp) * 0.55) * a * vLook.a, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    sky.frustumCulled = false;
    sky.renderOrder = -4;
    scene.add(sky);
    scene.fog = new THREE.FogExp2(0x6a3a30, 0.0022);
    const fill = new THREE.HemisphereLight(0xffb080, 0x3a2820, 0.9), key = new THREE.DirectionalLight(0xff9448, 2.4), many = sunLight(scene, core, 0xffe2b8, 0, phone, 27);
    (many.shadow.bias = -0.00006), (many.shadow.normalBias = 0.035); // (shadows that begin right at the foot of every stone)
    scene.add(fill, key);
    const maps = surfaceMaps({ base: [128, 96, 78], spread: 46, stones: 900, pits: 14, seed: 51 }, 110, phone ? 512 : 1024), rock = surfaceMaps({ base: [122, 92, 76], spread: 40, stones: 240, pits: 40, seed: 52 }, 1, 512);
    // where the lake has fallen it leaves a pale crust of salt, and the ground is dark where it is still wet
    const crust = (x, z, y) => { const salt = ease(y, -0.22, -0.02) * (1 - ease(y, 0.06, 0.42 + 0.3 * noise(x / 3, z / 3))) * ease(noise(x / 2.2 + 7, z / 2.2), 0.25, 0.6), damp = 1 - 0.45 * (1 - ease(y, -0.25, 0.05)); return [damp + salt * 1.1, damp + salt * 1.45, damp + salt * 1.75]; };
    scene.add(ground(height, maps, crust, phone, 460));
    scene.add(stones(height, { count: phone ? 360 : 660, near: 2, far: 40, small: 0.05, big: 0.5, color: 0x9a7460, seed: 53, sharp: true, fine: true, maps: rock }));
    scene.add(stones(height, { count: phone ? 40 : 80, near: 9, far: 60, small: 0.3, big: 1.1, color: 0x9a7460, seed: 54, sharp: true, maps: rock }));
    const land = badlands(scene, height, phone, core);
    const lake = water(renderer, scene, new THREE.PlaneGeometry(220, 130).rotateX(-Math.PI / 2).translate(0, 0, -56), -0.25, { deep: 0x0a0a10, wave: 0.018, size: phone ? 512 : 1024, scale: 1.1 });
    const disc = light(120, "rgba(255,244,220,1)", "rgba(255,120,30,0)", "rgba(255,170,80,0.35)"), ball = new THREE.Mesh(new THREE.SphereGeometry(17, 40, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5, 2), fog: false }));
    disc.material.depthTest = true;
    scene.add(ball, disc);
    return {
      bloom: [0.5, 0.45, 0.8],
      watch(now, cam) {
        const t = now, low = ease(t, 2, 15), on = track(t, [[8, 0], [13, 0.12], [22, 0.6], [32, 1]]);
        const alt = 0.075 - 0.135 * ease(t, -4, 14);
        uSky.uSun.value.set(down.x, alt, down.z).normalize();
        ball.position.copy(uSky.uSun.value).multiplyScalar(1150), disc.position.copy(ball.position).multiplyScalar(0.985);
        disc.material.opacity = 1 - low;
        ball.visible = alt > -0.05;
        uSky.uTime.value = uStars.uTime.value = now;
        uSky.uLow.value = ease(t, 5, 21);
        uStars.uOn.value = on;
        uStars.uSize.value = renderer.getPixelRatio() * (cam.aspect < 1 ? 1 : 1.2) * Math.min(1.3, renderer.domElement.clientHeight / 780);
        key.position.copy(uSky.uSun.value).setY(0.09).multiplyScalar(100);
        key.intensity = 2.4 * (1 - low);
        many.intensity = 1.5 * on;
        fill.color.setRGB(1 - 0.1 * on, 0.62 + 0.2 * on, 0.42 + 0.34 * on);
        fill.intensity = 0.9 * (1 - low) + 0.12 + 0.42 * on;
        scene.fog.color.setRGB(0.3 * (1 - low) + 0.03, 0.12 * (1 - low) + 0.026, 0.09 * (1 - low) + 0.03);
        cam.position.set(Math.sin(now * 0.04) * 1.2, height(0, 2) + 1.8, 2 - ease(t, 0, 50) * 3);
        lens(cam, cam.aspect < 1 ? 78 : 62);
        cam.rotation.set(track(t, [[0, 0.1], [12, 0.13], [26, 0.52], [38, 0.6], [50, 0.34]]), track(t, [[0, 0.2], [14, 0.12], [28, -0.16], [50, -0.1]]), 0);
        land.move(now);
        const glass = land.glass;
        (glass.uLow.value = uSky.uLow.value), (glass.uOn.value = on), glass.uSun.value.copy(uSky.uSun.value);
        glass.uAmbient.value.copy(fill.color).multiplyScalar(fill.intensity * 0.22), glass.uKey.value.copy(key.color).multiplyScalar(key.intensity), glass.uMany.value.copy(many.color).multiplyScalar(many.intensity);
        lake.draw(now, cam);
      },
      dispose: () => lake.dispose(),
    };
  },
};
