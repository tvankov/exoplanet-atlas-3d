// Films among the stars: into the Orion Nebula, the star that explodes again and again, the echo of a flash of light, and the planet that dives at its star.
import * as THREE from "three";
import { V, rand, noise, smooth, stars } from "./kit.js";
import { rays, sounds, flare, ease, track, lens, tremble } from "./film.js";
import { FILM, filmNoise, makeSun } from "./sunfire.js";
import { proplyd, layer, youngPlanet, youngStar, greatBlow } from "./proplyd.js";
import { makeCollision } from "../collision.js";
import { nightSky } from "./novafx.js";
import { twoStars, BLOWS } from "./twostars.js";

// a hundred and more stars at given places, drawn as small glares; fade: how clearly they are to be seen
function sparks(list, order = 6) {
  const g = new THREE.Group();
  for (const [x, y, z, size, colour, power] of list) {
    const s = flare(size, colour, power);
    s.position.set(x, y, z), s.renderOrder = order, s.material.depthTest = false, s.userData.at = s.position.clone(), g.add(s);
  }
  return g;
}

// ---- the Orion Nebula
export const orion = {
  id: "orion", watch: true, brisk: 2.2, runsOn: true, period: 112, exposure: 1,
  shots: [{ t: 2, len: 9 }, { t: 14, len: 8 }, { t: 25, len: 10 }, { t: 46, len: 12 }],
  text: {
    de: { title: "Der Orionnebel von innen", story: [
      [0, "Eine dunkle Wand", "Vor uns liegt eine Wolke aus Staub, viele Lichtjahre dick. Nur durch einen Riss schimmert Licht. Was ist dahinter?"],
      [13, "Durch den Riss", "Wir gleiten hinein. Links und rechts türmt sich der Staub, und es wird heller und heller."],
      [25, "Die vier Riesen", "Vier junge Sterne haben diese Höhle freigeblasen. Ihr hartes Licht lässt das Gas rot und blaugrün glühen."],
      [38, "Ein dunkler Fleck", "Doch was ist das? Eine schwarze Scheibe, mitten im Licht. Wir fliegen hin."],
      [50, "Hier entstehen Welten", "Staub kreist in Ringen um einen Babystern. Er schießt zwei Strahlen aus Gas ins All."],
      [62, "Junge Planeten", "Die glühenden Kugeln in den Lücken sind Planeten, die gerade entstehen. Zu einem fliegen wir hin."],
      [74, "Ein Planet wird geboren", "Er glüht noch. Brocken schlagen ein, Staub strömt zu ihm: So wächst er. So stellen wir es uns vor."],
      [82, "Der große Schlag", "Ein zweiter junger Planet rast heran. Ein solcher Zusammenstoß hat wohl unseren Mond entstehen lassen."],
      [97, "Wettlauf mit dem Licht", "Die vier Riesen reißen das Gas von der Scheibe. Es weht davon wie ein Kometenschweif. Auch unsere Sonne begann wohl in so einer Wiege."]] },
    en: { title: "Inside the Orion Nebula", story: [
      [0, "A dark wall", "Ahead lies a cloud of dust, many light-years thick. Light glimmers only through a crack. What is behind it?"],
      [13, "Through the crack", "We glide inside. To the left and right the dust towers up, and it grows brighter and brighter."],
      [25, "The four giants", "Four young stars have blown this cave clear. Their hard light makes the gas glow red and blue-green."],
      [38, "A dark spot", "But what is this? A black disc, right in the light. We fly to it."],
      [50, "Where worlds are born", "Dust circles a baby star in rings. The star shoots two jets of gas into space."],
      [62, "Young planets", "The glowing balls in the gaps are planets in the making. We fly to one of them."],
      [74, "A planet is born", "It still glows. Rocks strike it, dust streams onto it: that is how it grows. That is how we picture it."],
      [82, "The great blow", "A second young planet races in. Such a collision is thought to have given us our Moon."],
      [97, "A race against the light", "The four giants tear the gas off the disc. It blows away like the tail of a comet. Our Sun probably began in such a cradle too."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx, random = rand(42), noiseOf = sounds(quiet);
    scene.add(stars(phone ? 2500 : 4500, 900));
    const nebula = rays(renderer, scene, `
      uniform float uLift; const vec3 C = vec3(0.0, 0.0, -2.0);
      vec2 cloud(vec3 p) {
        vec3 a = p - C; vec3 w = vec3(noise(p * 0.32), noise(p * 0.32 + 11.0), noise(p * 0.32 + 23.0)) - 0.5;
        float r = length(a * vec3(1.0, 1.15, 0.95)), n = film5(p * 0.62 + w * 2.2); vec3 way = a / max(length(a), 0.01);
        // columns that point to the hot stars: where the wall is densest it holds out longest
        float post = film4(way * 1.9 + p * 0.42 + w * 1.6), rough = (n - 0.5) * 3.6;
        float gap = smoothstep(0.78, 0.2, length((way.xy - vec2(0.0, 0.03)) * vec2(1.35, 0.8) + w.xy * 0.9)) * step(0.0, way.z);
        float inner = 7.0 - smoothstep(0.4, 0.72, post) * 4.4 + rough;
        float wall = smoothstep(inner, inner + 1.7, r) * smoothstep(12.8, 10.6, r + rough) * (1.0 - 0.97 * gap);
        float veil = pow(ridge(p * 0.7 + w * 3.4), 7.0) * 0.1 * smoothstep(1.0, 3.5, r) + smoothstep(0.58, 0.85, n) * 0.12 * smoothstep(0.8, 3.0, r);
        return vec2(wall * 2.6 * (0.35 + 1.3 * n) + veil * (1.0 - wall), r);
      }
      vec4 look(vec3 eye, vec3 way, float dither) {
        vec3 o = eye - C; float b = dot(o, way), c = dot(o, o) - 182.0, h = b * b - c;
        if (h < 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
        h = sqrt(h); float s = max(0.0, -b - h), end = -b + h, n = float(${phone ? 52 : 90});
        float ds = (end - s) / n; s += ds * dither;
        vec3 col = vec3(0.0); float clear = 1.0;
        for (int i = 0; i < ${phone ? 52 : 90}; i++) {
          vec3 p = eye + way * s; vec2 d = cloud(p); float r = d.y;
          vec3 in_ = normalize(C - p); float shade = exp(-max(0.0, cloud(p + in_ * 0.75).x - 0.08) * 2.4);
          float light = 9.0 / (1.0 + r * r * 0.42) * exp(-max(r - 8.5, 0.0) * 0.7);
          float mist = noise(p * 0.8) - 0.5, grit = film4(p * 2.7 + 5.0) - 0.5, hair = film4(p * 7.5 + grit * 3.0) - 0.5; d.x = max(0.0, d.x * (1.0 + grit * 1.5 + hair * 1.1));
          float thread = pow(ridge(p * 1.45 + vec3(mist, grit, mist) * 1.6), 5.0);
          // black knots of cold dust that stand before the glow
          float lump = smoothstep(0.66, 0.76, film4(p * 0.95 + 61.0) + grit * 0.14) * smoothstep(2.4, 3.4, r) * smoothstep(7.0, 5.0, r);
          vec3 tint = mix(vec3(0.24, 0.8, 0.86), vec3(1.0, 0.3, 0.42), smoothstep(2.4, 5.8, r + mist * 4.6));
          tint = mix(tint, vec3(0.9, 0.2, 0.09), smoothstep(5.2, 8.0, r + mist * 2.0));
          tint = mix(tint, vec3(0.42, 0.4, 1.05), smoothstep(0.56, 0.78, noise(p * 0.34 + 40.0)) * 0.7);
          // where the light of the four eats into the wall, its skin glows almost white
          float skin = smoothstep(0.12, 0.7, d.x) * shade * shade * exp(-r * 0.12);
          vec3 own = tint * light * (d.x * shade * 1.35 + 0.007 * exp(-r * 0.25)) + vec3(1.0, 0.66, 0.5) * light * skin * 0.55 + tint * light * thread * smoothstep(1.4, 3.4, r) * 0.05
            + vec3(0.62, 0.34, 0.3) * d.x * smoothstep(7.5, 11.5, r) * (0.3 + 1.1 * pow(max(dot(in_, normalize(vec3(0.75, -0.6, -0.1))), 0.0), 1.5)) * (0.4 + 1.2 * noise(p * 1.7));
          float gone = exp(-(d.x * 1.9 + lump * 3.4) * ds);
          col += (own * (1.0 - lump * 0.92) + vec3(1.0, 0.56, 0.34) * light * lump * (1.0 - lump) * shade * 0.9) * clear * ds * 0.62; clear *= gone;
          if (clear < 0.01) break;
          s += ds;
        }
        col = max(col - 0.012, 0.0); float grey = dot(col, vec3(0.33)); col = max(mix(vec3(grey), col, 1.12), 0.0); return vec4(col * (0.16 + 1.0 * min(col, vec3(1.0))) * 0.46 * uLift, clear);
      }`, { uLift: { value: 1 } }, { scale: phone ? 0.48 : 0.62, stars: 4, soft: true });
    // the four of the Trapezium, and the crowd round them
    const crowd = [[0, 0, -2, 3, 0xd8e8ff, 3], [0.5, 0.22, -2.3, 1.9, 0xd0e2ff, 2.6], [-0.34, 0.42, -1.8, 1.8, 0xdce8ff, 2.6], [0.28, -0.36, -1.6, 1.6, 0xd4e4ff, 2.6]];
    for (let i = 0; i < (phone ? 80 : 150); i++) { const a = random() * 6.28, b = Math.acos(random() * 2 - 1), r = 0.8 + random() ** 1.6 * 5; crowd.push([Math.cos(a) * Math.sin(b) * r, Math.cos(b) * r * 0.8, -2 + Math.sin(a) * Math.sin(b) * r, 0.16 + random() ** 4 * 0.6, [0xffd8b0, 0xffb888, 0xffffff, 0xc8dcff][Math.floor(random() * 4)], 2 + random() * 2]); }
    const lights = sparks(crowd);
    scene.add(lights);
    // young stars in their discs of dust: the first is the one we visit, two more stand further off
    const young = [[1.7, 0.42, 1.15, 0.34, 0.25, 0.92, 0.3], [-1.55, 1.5, 0.1, 0.2, -0.45, 0.75, 0.45], [-2.1, -1.0, 0.7, 0.24, 0.3, 0.8, -0.5]].map(([x, y, z, size, nx, ny, nz], i) => {
      const d = proplyd(size, i ? (phone ? 48 : 64) : (phone ? 76 : 120));
      d.mesh.position.set(x, y, z), d.mesh.quaternion.setFromUnitVectors(V(0, 1, 0), V(nx, ny, nz).normalize());
      return d;
    });
    const discs = layer(renderer, scene, young, phone ? 0.55 : 0.62);
    // the two planets in the gaps of the disc we visit
    // (from the opening film: its globe of molten rock, its young Sun and its great blow)
    const forge = makeCollision(renderer, phone);
    const first = youngPlanet(young[0], { orbit: 0.47, speed: 0.21, at: 1.1, radius: 0.028, globe: forge.lend(), busy: true, lean: phone });
    const second = youngPlanet(young[0], { orbit: 0.76, speed: 0.1, at: 4.0, radius: 0.023, globe: forge.lend(), lean: phone });
    const star = youngStar(young[0], 0.024, phone);
    const blow = greatBlow(young[0], first, forge.lend(), phone);
    discs.add(star.group, ...blow.parts);
    const BLOW_AT = 85, sunAt = V(0, 0, 0), size_ = new THREE.Vector2();
    // and their names, so that nobody takes them for more stars
    const tags = [first, second].map(() => {
      const c = document.createElement("canvas"), g = c.getContext("2d");
      c.width = 512, c.height = 160;
      g.font = "600 52px system-ui, sans-serif", g.textAlign = "center", g.fillStyle = "#fff", g.shadowColor = "#000", g.shadowBlur = 12;
      g.fillText(ctx.lang === "de" ? "Junger Planet" : "Young planet", 256, 60);
      g.strokeStyle = "#fff", g.lineWidth = 4, g.beginPath(), g.moveTo(256, 84), g.lineTo(256, 156), g.stroke();
      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, depthWrite: false, transparent: true, sizeAttenuation: false }));
      s.center.set(0.5, -0.12), s.scale.set(0.3, 0.094, 1), s.renderOrder = 12, s.visible = false;
      scene.add(s);
      return s;
    });
    const world_ = V(0, 0, 0), near_ = V(0, 0, 0), spot = V(0, 0, 0), UP = V(0, 1, 0);
    const hot = V(0, 0, -2), a = V(0, 0, 0), b = V(0, 0, 0), aim = V(0, 0, 0), axis = V(0, 1, 0), to = V(1, 0, 0), side = V(0, 0, 1);
    return {
      bloom: [0.5, 0.6, 0.8],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1;
        const z = track(t, [[0, 18.5], [8, 12.4], [14, 8.2], [19, 5.8], [27, 4.2], [40, 3.2]]), turn = track(t, [[0, -0.12], [20, 0.1], [40, 0.42]]);
        cam.position.set(Math.sin(turn) * (z + 2), Math.sin(Math.min(t, 40) * 0.09) * 0.35 + 0.35, -2 + Math.cos(turn) * (z + 2));
        // the way to the disc: round it, down over its rings, out again to see its tail, and back to the whole hall
        const hero = young[0].mesh, size = hero.scale.x, home = ease(t, 103, 112), go = ease(t, 38, 51), dive = ease(t, 63, 75) * (1 - ease(t, 95, 103));
        axis.set(0, 1, 0).applyQuaternion(hero.quaternion);
        to.copy(hot).sub(hero.position).normalize();
        side.crossVectors(to, axis).normalize(); if (side.dot(b.copy(cam.position).sub(hero.position)) < 0) side.negate();
        const round_ = track(t, [[40, 0], [50, 0.05], [62, 0.55], [97, 0.15], [104, -0.05], [112, -0.1]]);
        const up = track(t, [[40, 0.34], [52, 0.2], [60, 0.55], [66, 0.85], [96, 0.95], [101, 0.3], [112, 0.34]]);
        const far = track(t, [[40, 9], [51, 4.6], [58, 3.7], [66, 2.9], [96, 3.2], [102, 6.4], [112, 8]]) * (tall ? 1.4 : 1);
        a.copy(side).multiplyScalar(Math.cos(round_)).addScaledVector(to, -Math.sin(round_)).multiplyScalar(Math.cos(up)).addScaledVector(axis, Math.sin(up)).normalize().multiplyScalar(far * size).add(hero.position);
        cam.position.lerp(a, go);
        cam.position.lerp(b.set(Math.sin(-0.3) * 7.6, 0.7, -2 + Math.cos(-0.3) * 7.6), home);
        lens(cam, track(t, [[0, tall ? 64 : 52], [22, tall ? 88 : 72], [38, tall ? 76 : 62], [50, tall ? 58 : 48]]));
        aim.set(0, 0.1, -2).lerp(hero.position, ease(t, 36, 46) * (1 - home));
        // down into the gap, to the planet: we fly behind it on its way and then swing round to its side
        cam.up.copy(UP);
        hero.updateMatrixWorld();
        first.place(t, spot);
        const swing = track(t, [[63, -0.15], [74, 0.1], [84, 1.05], [96, 1.35]]), off = track(t, [[63, 0.3], [73, 0.15], [78, 0.11], [83, 0.14], [86, 0.135], [96, 0.16]]) * (tall ? 1.55 : 1);
        const phase = 1.1 + t * 0.21;
        near_.set(Math.sin(phase), 0, -Math.cos(phase)).multiplyScalar(Math.cos(swing));
        near_.x += Math.cos(phase) * Math.sin(swing), near_.z += Math.sin(phase) * Math.sin(swing), near_.y = 0.46;
        near_.normalize().multiplyScalar(off).add(spot);
        hero.localToWorld(near_), hero.localToWorld(world_.copy(spot));
        if (dive > 0) {
          cam.position.sub(near_).multiplyScalar((1 - dive) ** 2).add(near_);
          aim.lerp(world_, ease(t, 63, 70) * (1 - ease(t, 95, 102)));
          cam.up.lerp(axis, dive).normalize();
        }
        const close = dive > 0.02 ? 0.0015 : 0.1;
        if (cam.near !== close) (cam.near = close), cam.updateProjectionMatrix();
        // the blow shakes us
        const jolt = t > BLOW_AT ? Math.exp(-(t - BLOW_AT) * 1.4) * dive * 0.0045 : 0;
        cam.position.x += Math.sin(t * 47) * jolt, cam.position.y += Math.sin(t * 61 + 1) * jolt;
        cam.lookAt(aim);
        cam.rotateZ(Math.sin(t * 0.06) * 0.06 * (1 - go * 0.7));
        const shown = ease(t, 14, 20);
        nebula.uniforms.uLift.value = track(t, [[0, 5.5], [8, 5.5], [14, 2.8], [20, 1.1], [40, 1], [52, 0.62], [102, 0.62], [110, 1]]); // the eye gets used to the dark, then to the disc
        lights.children.forEach((s, i) => {
          const d = s.position.distanceTo(cam.position);
          s.material.opacity = shown * (i < 4 ? 1 : (0.8 + 0.2 * Math.sin(now * 2 + i)) * ease(d, 0.7, 2.4));
        });
        lights.visible = shown > 0;
        noiseOf.rumble(0.05 + ease(t, 12, 24) * 0.09 + ease(t, 90, 99) * 0.07, 70 + ease(t, 90, 99) * 45);
        if (t > BLOW_AT - 1) noiseOf.hit("blow", t, BLOW_AT, { volume: 0.95, pitch: 36, long: 5, sharp: 420 });
        // held notes swell as we go down to the planet, air rushes past on the way, and each outburst and strike is heard
        noiseOf.music(ease(t, 60, 74) * (1 - ease(t, 96, 103)) * 0.9, [55, 82.5, 110]);
        noiseOf.hiss(ease(t, 63, 69) * (1 - ease(t, 70, 76)) * 0.7, 700 + ease(t, 63, 74) * 1600);
        const beat = Math.floor(t / 5.5), knock = Math.floor(t / 0.52);
        if (t > 46 && t < 102) noiseOf.hit("flare" + beat, t, beat * 5.5, { volume: 0.34, pitch: 62, long: 2.4, sharp: 260 });
        if (dive > 0.6) noiseOf.hit("strike" + knock, t, knock * 0.52, { volume: 0.16 + 0.14 * ((knock * 0.618) % 1), pitch: 140, long: 0.45, sharp: 900 });

        young.forEach((d, i) => {
          const u = d.uniforms;
          u.uShown.value = ease(t, 20, 30);
          u.uJets.value = i ? 0.45 : 0.15 + 0.85 * ease(t, 46, 55);
          u.uBorn.value = i ? 0.35 : ease(t, 55, 63);
          u.uNear.value = i ? 0 : ease(t, 66, 74) * (1 - ease(t, 95, 101));
          u.uWind.value = i ? 0.3 : 0.25 + 0.75 * ease(t, 94, 102);
        });
        const born = ease(t, 56, 64), named = ease(t, 62, 63.5) * (1 - ease(t, 69, 71.5));
        const hero_ = young[0].mesh, high = young[0].uniforms.uHigh.value;
        hero_.updateMatrixWorld();
        hero_.getWorldPosition(sunAt);
        const lit = young[0].uniforms.uShown.value;
        young[0].uniforms.uBall.value = lit;
        star.step(t, high, sunAt, lit);
        // (the maps of the molten rock are worked out in small pieces while the film begins)
        if (!forge.ready) forge.work(t > 45 ? 24 : phone ? 3 : 5); // (in a hurry if we are nearly there)
        [first, second].forEach((p, i) => {
          p.globe.u.uSun.value.copy(sunAt), p.globe.u.uFill.value.set(0.3, 0.5, 0.4).normalize();
          p.step(t, forge.ready ? born : 0);
          tags[i].visible = named > 0.01, tags[i].material.opacity = named;
          hero.localToWorld(tags[i].position.copy(p.group.position));
        });
        blow.step(t, BLOW_AT, sunAt, high);
      },
      draw(t, cam) {
        for (const d of young) d.look(cam, hot, t);
        discs.draw(cam);
        nebula.draw(t, cam);
      },
      dispose: () => (noiseOf.stop(), nebula.dispose(), discs.dispose(), blow.dispose(), forge.dispose()),
    };
  },
};

// ---- T Coronae Borealis
export const nova = {
  id: "nova", watch: true, brisk: 2.2, runsOn: true, period: 68, exposure: 1,
  shots: [{ t: 2, len: 9 }, { t: 14, len: 8 }, { t: 25.6, len: 7 }, { t: 38, len: 12 }, { t: 59, len: 8 }],
  text: {
    de: { title: "T Coronae Borealis: Die Bombe im All", story: [[0, "Ein ungleiches Paar", "Ein roter Riese und ein Weißer Zwerg, klein wie die Erde und schwer wie die Sonne. Das geht nicht lange gut."], [12, "Der Dieb", "Der Zwerg saugt dem Riesen Gas ab. Jahr für Jahr wird die Schicht auf ihm dicker und heißer."], [24.6, "Zündung", "Die ganze Hülle explodiert auf einmal, wie eine Wasserstoffbombe von der Größe der Erde."], [36, "Und wieder von vorn", "Der Zwerg überlebt und fängt neu an. Etwa alle 80 Jahre knallt es, zuletzt 1946."], [47, "Die Welt wartet", "Der nächste Ausbruch wird bald erwartet. Dann steht er in der Nördlichen Krone, mit bloßem Auge zu sehen."], [57, "Die Glut bleibt", "Zurück bleibt eine leuchtende Hülle aus Gas, und mittendrin das ungleiche Paar. Der Dieb hat schon wieder angefangen."]] },
    en: { title: "T Coronae Borealis: the bomb in space", story: [[0, "An unequal pair", "A red giant and a white dwarf, as small as the Earth and as heavy as the Sun. This will not go well for long."], [12, "The thief", "The dwarf sucks gas from the giant. Year after year the layer on it grows thicker and hotter."], [24.6, "Ignition", "The whole shell explodes at once, like a hydrogen bomb the size of the Earth."], [36, "And all over again", "The dwarf survives and starts anew. About every 80 years it goes off, last in 1946."], [47, "The world is waiting", "The next outburst is expected soon. It will then stand in the Northern Crown, visible to the naked eye."], [57, "The embers stay", "What is left is a glowing shell of gas, and in its midst the unequal pair. The thief has already started again."]] },
  },
  build(ctx) {
    const { scene, phone, quiet } = ctx, noiseOf = sounds(quiet), BANG = 25.4;
    scene.add(stars(phone ? 3000 : 5000, 900));
    const big = makeSun(phone), centre = V(-7.2, 0, 0), dwarf = V(5.2, 0, 0);
    big.group.position.copy(centre);
    scene.add(big.group);
    const u = { uTime: { value: 0 }, uNoise: { value: filmNoise() }, uHot: { value: 0 }, uLate: { value: 0 }, uAge: { value: 0 }, uGone: { value: 0 } };
    // the stream: from the tip of the giant in a bow to the rim of the disc
    const path = new THREE.CatmullRomCurve3([V(-3.9, 0, 0.1), V(-2.2, 0, 0.1), V(0, 0.02, 0.35), V(2.2, 0.02, 1.1), V(3.9, 0, 1.75), V(5.3, 0, 1.75)]);
    const stream = new THREE.Mesh(new THREE.TubeGeometry(path, 160, 1, 28), new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vU; varying vec3 vN, vW, vC; ${FILM} void main() { vU = uv; float k = uv.x, thin = mix(1.35, 0.11, smoothstep(0.0, 0.34, k)) + 0.06 * smoothstep(0.7, 1.0, k); vec3 centre = position - normal; vec3 p = centre + normal * thin; vC = normal; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uTime, uGone; varying vec2 vU; varying vec3 vN, vW, vC; ${FILM}
        void main() {
          float k = vU.x, face = pow(abs(dot(normalize(vN), normalize(cameraPosition - vW))), 1.5);
          float n = film4(vec3(k * 26.0 - uTime * 1.5, vC.yz * 2.4)), a = face * (0.25 + 1.3 * smoothstep(0.3, 0.75, n)) * smoothstep(0.0, 0.16, k) * smoothstep(1.0, 0.93, k);
          gl_FragColor = vec4(mix(vec3(1.0, 0.2, 0.04), vec3(1.0, 0.62, 0.36), smoothstep(0.2, 1.0, k)) * a * 0.95 * (1.0 - uGone), 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    // the disc: gas winding its way in, white-hot in the middle
    const disc = new THREE.Mesh(new THREE.RingGeometry(0.1, 2.25, 160, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `varying vec3 vP; ${FILM} void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uTime, uGone; varying vec3 vP; ${FILM}
        void main() {
          float r = length(vP.xz), a = atan(vP.z, vP.x);
          // two pictures of the whirl fade into each other, so that it never winds itself up
          float sum = 0.0;
          for (int i = 0; i < 2; i++) { float f = fract(uTime * 0.14 + float(i) * 0.5), turn = a + (f + float(i) * 3.0) * 7.0 / pow(r + 0.25, 1.5) * 0.9; vec2 c = vec2(cos(turn + log(r + 0.05) * 2.4), sin(turn + log(r + 0.05) * 2.4)); sum += (1.0 - abs(f * 2.0 - 1.0)) * film5(vec3(c * (1.6 + r * 1.5), r * 6.0 + float(i) * 9.0)); }
          float heat = 1.0 - smoothstep(0.1, 2.2, r), body = smoothstep(2.25, 1.7, r + (sum - 0.5) * 0.9) * smoothstep(0.1, 0.2, r);
          vec3 col = mix(vec3(0.95, 0.22, 0.05), vec3(1.0, 0.72, 0.42), smoothstep(0.1, 0.6, heat)); col = mix(col, vec3(0.8, 0.9, 1.25), smoothstep(0.62, 0.95, heat));
          // where the stream strikes it, it glows
          float spot = exp(-dot(vP.xz - vec2(0.05, 1.72), vP.xz - vec2(0.05, 1.72)) * 9.0);
          float groove = 0.72 + 0.28 * sin(r * 26.0 + (sum - 0.5) * 16.0); col = col * (0.1 + 1.7 * pow(sum, 1.8)) * groove * (0.4 + 2.5 * heat * heat) + vec3(1.0, 0.7, 0.45) * spot * 1.3;
          float on = 1.0 - uGone; gl_FragColor = vec4(col * body * on, body * 0.75 * on);
          #include <colorspace_fragment>
        }`,
    }));
    disc.position.copy(dwarf);
    // the shell of the explosion: seen from outside, and from inside as it passes us
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 110), new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uAge; varying vec3 vP, vN, vW; ${FILM} void main() { vP = normalize(position); float lump = (film4(vP * 1.7 + 3.0) - 0.5) * 0.5 + (film4(vP * 4.0) - 0.5) * 0.1; vec4 w = modelMatrix * vec4(position * (1.0 + lump), 1.0); vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uAge, uTime, uLate; varying vec3 vP, vN, vW; ${FILM}
        void main() {
          float face = abs(dot(normalize(vN), normalize(cameraPosition - vW))), rim = pow(max(1.0 - face, 0.0), 1.6), far = length(cameraPosition - vW);
          vec3 w = vec3(noise(vP * 4.0), noise(vP * 4.0 + 7.0), noise(vP * 4.0 + 13.0)) - 0.5;
          float n = film5(vP * 5.0 + w * 3.0), knots = film5(vP * 15.0 + w * 9.0); vec3 z = vP * 9.0 + (vec3(n, knots, film4(vP * 8.0 + 4.0)) - 0.5) * 6.0; float web = (pow(ridge(z), 6.0) * 0.8 + pow(ridge(z * 2.3), 6.0) * 0.6) * smoothstep(0.42, 0.68, n) * (0.3 + 1.6 * smoothstep(0.4, 0.7, knots));
          float young = exp(-uAge * 0.8), a = (web * 0.8 + smoothstep(0.42, 0.85, n) * 0.5 * (0.4 + knots) + rim * 0.25 * n) * (0.1 + 1.5 * young + 0.24 * exp(-uAge * 0.06) + 0.34 * uLate) * smoothstep(0.3, 2.5, far);
          float wisp = film4(vP * 11.0 + w * 5.0);
          a *= smoothstep(0.02, 0.62, face + (wisp - 0.5) * 0.75 + (n - 0.5) * 0.35);
          // hydrogen glows red, oxygen blue-green, and where it is densest it is gold
          float kind = smoothstep(0.38, 0.62, film4(vP * 2.6 + 21.0) + (knots - 0.5) * 0.4);
          vec3 col = mix(vec3(1.0, 0.2, 0.24), vec3(0.12, 0.72, 0.8), kind) + vec3(0.9, 0.55, 0.2) * pow(web, 1.5) * 0.7; col = mix(col, vec3(1.0, 0.75, 0.5), young);
          gl_FragColor = vec4(col * a * 0.8, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    shell.position.copy(dwarf), shell.frustumCulled = false;
    // a second veil a little further out, turned another way: at the end it frays the outline
    const veil = new THREE.Mesh(shell.geometry, shell.material);
    veil.scale.setScalar(1.13), veil.rotation.set(0.7, 2.1, 0.4), veil.frustumCulled = false;
    shell.add(veil);
    // the glare on the side of the giant that faces the blast
    const lit = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({
      uniforms: { ...u, uFrom: { value: dwarf } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec3 vN, vW, vP; void main() { vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uFrom; uniform float uHot, uTime; varying vec3 vN, vW, vP; ${FILM} void main() { float d = max(dot(normalize(vN), normalize(uFrom - vW)), 0.0); gl_FragColor = vec4(vec3(1.0, 0.86, 0.72) * pow(d, 0.8) * uHot * (0.4 + film4(vP * 5.0 + uTime * 0.2)), 1.0);\n#include <colorspace_fragment>\n}`,
    }));
    lit.position.copy(centre);
    const star = flare(6, 0xd8e8ff, 6), dazzle = flare(1, 0xfff0e0, 9), white = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: 0xfff6ea, transparent: true, depthTest: false }));
    star.position.copy(dwarf), dazzle.position.copy(dwarf), white.renderOrder = 99;
    const night = new THREE.Mesh(white.geometry, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthTest: false }));
    night.renderOrder = 120; // (the short dark between space and the sky of the Earth)
    const sky = nightSky(ctx.lang, phone), up_ = V(0, 0, 0);
    scene.add(stream, disc, shell, lit, star, dazzle, white, night, sky.group);
    return {
      bloom: [0.45, 0.55, 0.82],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1, age = Math.max(0, t - BANG);
        u.uTime.value = now, u.uAge.value = age;
        big.update(now, cam, 4.1, 1, 0);
        lit.scale.setScalar(4.42);
        u.uGone.value = age > 0 ? 1 - ease(age, 14, 24) : 0; // the disc is swept away, and slowly comes back
        shell.visible = lit.visible = age > 0, veil.visible = age > 18;
        shell.scale.setScalar(age < 12 ? 0.15 + age * 3.6 - Math.max(0, age - 8) * 1.4 : 37.75 + 12 * (1 - Math.exp((12 - age) * 0.183)));
        u.uHot.value = age > 0 ? 2.6 * Math.exp(-age * 0.34) : 0;
        // before the blast the dwarf flickers, brighter and brighter
        const fret = ease(t, 19, BANG), flick = 1 + 0.35 * fret * Math.sin(now * 31) * Math.sin(now * 17);
        star.scale.setScalar((1.9 + fret * 5.5) * flick), star.visible = age === 0 || age > 5;
        if (age > 5) star.scale.setScalar(4);
        dazzle.visible = age > 0, dazzle.scale.setScalar(110 * Math.exp(-age * 0.8) + 6.5 * Math.exp(-age * 0.05));
        white.material.opacity = age > 0 ? Math.exp(-age * 1.5) * Math.min(1, age * 30) : 0, white.visible = white.material.opacity > 0.004;
        const a = track(t, [[0, 0.34], [12, 0.16], [24, -0.06], [28, -0.1], [52, 0.42]]) + Math.max(0, t - 52) * 0.004;
        const d = track(t, [[0, tall ? 27 : 17], [10, tall ? 26 : 16], [21, tall ? 9.5 : 7.5], [25.4, tall ? 8.5 : 6.8], [31, tall ? 24 : 15], [50, tall ? 30 : 19], [57, tall ? 100 : 70], [68, tall ? 135 : 95]]);
        const at = V(-1.2, 0, 0).lerp(dwarf, track(t, [[0, 0], [10, 0.1], [21, 0.92], [26, 0.9], [32, 0.12], [52, 0]])), up = track(t, [[0, 0.2], [21, 0.36], [30, 0.24], [52, 0.3], [64, 0.46]]);
        cam.position.set(at.x + Math.sin(a) * Math.cos(up) * d, Math.sin(up) * d, Math.cos(a) * Math.cos(up) * d);
        lens(cam, tall ? 62 : 52);
        const shake = Math.exp(-age * 0.7) * (age > 0 ? 0.35 : 0) + fret * 0.012;
        cam.lookAt(at.x + tremble(now) * shake, at.y + tremble(now + 3) * shake, at.z);
        u.uLate.value = ease(t, 47, 58);
        // for a moment down to the Earth: there the new star will stand, in the Northern Crown
        const above = t > 48 && t < 54.6, dip = Math.max(1 - Math.abs(t - 48) / 0.6, 1 - Math.abs(t - 54.6) / 0.6, 0);
        night.material.opacity = Math.min(1, dip * 1.6), night.visible = dip > 0;
        sky.step(above ? 1 : 0, ease(t, 48.6, 49.6), t - 50.4);
        if (above) {
          const close = 0.65 + 0.35 * ease(t, 48.5, 53.5);
          lens(cam, (tall ? 62 : 46) - close * (tall ? 31 : 22));
          up_.copy(sky.towards), (up_.y -= 0.14 * (1 - close));
          cam.lookAt(up_.normalize().multiplyScalar(60).add(cam.position));
        }
        noiseOf.rumble(0.05 + fret * 0.16 * (age > 0 ? 0 : 1) + (age > 0 ? 0.6 * Math.exp(-age * 0.28) : 0), age > 0 ? 90 : 60);
        noiseOf.boom(t, BANG);
      },
      draw: (t, cam) => {
        sky.group.position.copy(cam.position);
        for (const sheet of [white, night]) sheet.position.set(0, 0, -0.4).applyQuaternion(sheet.quaternion.copy(cam.quaternion)).add(cam.position);
      },
      dispose: () => noiseOf.stop(),
    };
  },
};

// ---- the light echo of V838 Monocerotis
export const lightecho = {
  id: "lightecho", watch: true, brisk: 2.2, runsOn: true, period: 82, exposure: 1,
  shots: [{ t: 8, len: 22 }, { t: 36.4, len: 8 }, { t: 47.4, len: 10 }, { t: 60.4, len: 12 }],
  text: {
    de: { title: "Das Lichtecho von V838 Monocerotis", story: [[0, "Der letzte Umlauf", "Unter uns ein riesiger, heißer Stern. Hinter seinem Horizont geht ein zweiter auf, viel kleiner."], [12, "Der Sturz", "So war es wahrscheinlich: Der kleine kam zu nah und versank im großen."], [26.6, "Januar 2002", "Ein Stern, den niemand beachtet. Dann blitzt er auf, für kurze Zeit hell wie 600.000 Sonnen."], [34.4, "Dunkel", "Der Blitz ist vorbei. Aber sein Licht rast weiter, in alle Richtungen."], [44.4, "Das Echo", "Es trifft auf alten Staub, Hülle um Hülle, und jede leuchtet kurz auf. Nichts explodiert hier. Nur das Licht wandert."], [59.4, "Eine Rose aus Licht", "Jahrelang sah das Hubble-Teleskop ihr beim Aufblühen zu. Hier kannst du sie drehen, ihre Tiefe ist nachgebildet."], [71.4, "Wie ein Ruf in den Bergen", "Nur kommt hier Licht zurück statt Schall. Darum heißt es Lichtecho."]] },
    en: { title: "The light echo of V838 Monocerotis", story: [[0, "The last orbit", "Below us a huge, hot star. Behind its horizon a second one rises, much smaller."], [12, "The plunge", "This is most likely what happened: the small one came too close and sank into the large one."], [26.6, "January 2002", "A star nobody takes notice of. Then it flares up, for a short time as bright as 600,000 suns."], [34.4, "Dark", "The flash is over. But its light races on, in all directions."], [44.4, "The echo", "It meets old dust, shell after shell, and each lights up for a moment. Nothing is exploding here. Only the light is travelling."], [59.4, "A rose of light", "For years the Hubble telescope watched it bloom. Here you can turn it round, its depth is a reconstruction."], [71.4, "Like a shout in the mountains", "Only here it is light that comes back instead of sound. That is why it is called a light echo."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx, noiseOf = sounds(quiet), random = rand(838), SHIFT = 22.4, FLASH = 5.6 + SHIFT; // (first the two stars, then the story of the echo, told SHIFT seconds later)
    scene.add(stars(phone ? 3500 : 6000, 900));
    // the flash runs outwards as a shell of light; what dust it is just passing shines. Reckoned in the round, so one can go round it: every
    // line of sight meets each layer of the shell twice, in front and behind
    const n = phone ? 18 : 28, echo = rays(renderer, scene, `uniform float uPath, uOn;
      float dust(vec3 p) {
        float r = length(p); vec3 w = vec3(noise(p * 0.55), noise(p * 0.55 + 9.0), noise(p * 0.55 + 21.0)) - 0.5;
        // the old shells were twisted as they were shed: the threads wind round the star
        float a = r * 0.42 + w.x * 0.8, ca = cos(a), sa = sin(a); vec3 q = vec3(p.x * ca - p.z * sa, p.y, p.x * sa + p.z * ca) + w * 1.9;
        vec3 w2 = vec3(noise(q * 1.5 + 5.0), noise(q * 1.5 + 17.0), noise(q * 1.5 + 31.0)) - 0.5; q += w2 * 0.75;
        float body = film5(q * 0.95 + 4.0), thread = pow(ridge(q * 1.35 + 2.0), 4.0) * 0.65 + pow(ridge(q * 3.1 + 8.0), 5.0) * 0.45;
        float gaps = smoothstep(0.4, 0.62, film4(p * 0.36 + w * 0.8 + 12.0)); return smoothstep(0.42, 0.74, body + thread * 0.16) * (0.1 + thread * 2.1) * (0.06 + 1.25 * gaps) * (0.62 + 0.38 * sin(r * 3.1 + w.x * 9.0)) * smoothstep(0.35, 1.3, r) * smoothstep(9.5, 5.5, r + w.y * 4.0);
      }
      vec4 look(vec3 eye, vec3 way, float dither) {
        vec3 col = vec3(0.0); float b = dot(eye, way), c = dot(eye, eye), thick = 0.35 + uPath * 0.42;
        for (int i = 0; i < ${n}; i++) {
          float k = (float(i) + dither) / float(${n}), T = uPath - k * thick; if (T <= 0.05) continue;
          float h = b * b - c + T * T; if (h <= 0.0) continue; h = sqrt(h);
          // the first light was bluish, then gold, the last deep red
          vec3 tint = mix(vec3(0.5, 0.68, 1.1), vec3(1.0, 0.7, 0.4), smoothstep(0.03, 0.3, k)); tint = mix(tint, vec3(0.95, 0.2, 0.14), smoothstep(0.35, 0.9, k));
          float power = (exp(-k * 9.0) * 1.9 + exp(-pow((k - 0.38) / 0.17, 2.0)) * 0.9 + 0.6 * exp(-pow((k - 0.8) / 0.16, 2.0))) * min(T / h, 2.1) * thick * ${(1 / n).toFixed(4)};
          for (int j = 0; j < 2; j++) { float s = -b + (j == 0 ? -h : h); if (s < 0.3) continue; col += tint * dust(eye + way * s) * power * (j == 0 ? 1.0 : 0.62) * smoothstep(0.3, 2.5, s) / (1.0 + T * T * 0.055); }
        }
        col *= 1.15; float grey = dot(col, vec3(0.33)); col = max(mix(vec3(grey), col, 1.45), 0.0); col = col * (0.42 + 0.75 * min(col, vec3(1.2))); return vec4(col * uOn, 1.0);
      }`, { uPath: { value: 0 }, uOn: { value: 0 } }, { scale: phone ? 0.55 : 0.66, stars: 4, soft: true });
    // (added over the stars: the alpha of 1 lets them through)
    const star = flare(8, 0xffd0a8, 5), burst = flare(1, 0xfff4e4, 9), cloud = [];
    star.renderOrder = burst.renderOrder = 6;
    scene.add(star, burst);
    const white = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: 0xfff6ea, transparent: true, depthTest: false }));
    white.renderOrder = 99, scene.add(white);
    // a few neighbours between us and the dust
    for (let i = 0; i < 26; i++) { const s = flare(0.25 + random() ** 3 * 1.1, [0xffd8b0, 0xffffff, 0xc8dcff][i % 3], 3); s.position.set((random() - 0.5) * 22, (random() - 0.5) * 22, (random() - 0.5) * 14); s.renderOrder = 6, scene.add(s), cloud.push(s); }
    const pair = twoStars(renderer, scene, phone);
    return {
      bloom: [0.45, 0.6, 0.8],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1, age = t - FLASH, tt = t - SHIFT;
        // about four years of echo in 40 seconds
        echo.uniforms.uPath.value = Math.max(0, tt - 11.5) * 0.098 + Math.max(0, tt - 11.5) ** 2 * 0.0014;
        echo.uniforms.uOn.value = ease(tt, 12, 16) * 1.05;
        const on = age > 0 ? Math.min(1, age * 14) * Math.exp(-Math.max(0, age - 0.5) * 0.95) : 0;
        burst.scale.setScalar(4 + on * 190), burst.material.opacity = Math.min(1, on * 1.5), burst.visible = on > 0.004;
        white.material.opacity = on * 0.9, white.visible = on > 0.01;
        // after the echo has bloomed: the flight into it, between the glowing threads, and back out until it is whole
        const d = track(tt, [[5.6, tall ? 10 : 8], [11, tall ? 9 : 7], [26, tall ? 10.5 : 8.2], [34, tall ? 12.5 : 9.5], [41, tall ? 5.5 : 4.2], [46, tall ? 3.8 : 2.9], [50, tall ? 6 : 4.8], [56, tall ? 19 : 13], [60, tall ? 20 : 14]]);
        const a = track(tt, [[0, -0.5], [20, -0.1], [52, 1.35]]) + Math.max(0, tt - 52) * 0.03 + 0.9 * ease(tt, 37, 52);
        const inside = ease(tt, 35, 43) * (1 - ease(tt, 49, 55));
        cam.position.set(Math.sin(a) * d, (0.9 + tt * 0.05) * Math.min(1, d / 9), Math.cos(a) * d);
        lens(cam, (tall ? 62 : 50) + 12 * inside);
        const shake = on * 0.09;
        cam.lookAt(tremble(now) * shake + Math.cos(a) * 1.3 * inside, tremble(now + 3) * shake, -Math.sin(a) * 1.3 * inside);
        cam.rotation.z += 0.1 - tt * 0.002;
        if (age < 0) {
          // low over the large star, its horizon across the picture; we drift, slowly
          const k = t / FLASH, blow = BLOWS.reduce((sum, [when, , , large]) => { const since = t - (FLASH - 8.6 + when); return since > 0 ? sum + large * Math.exp(-since * 2.6) : sum; }, 0), quake = 0.045 * blow + 0.01 * ease(t, FLASH - 8.4, FLASH - 3) * (1 - ease(t, FLASH - 1, FLASH - 0.4));
          cam.position.set(-0.7 + 1.1 * k, 1.9 + 0.5 * k, 9.5 - 0.9 * k);
          lens(cam, cam.aspect < 0.7 ? 60 : 48);
          cam.lookAt(0.12 + tremble(now, 0.3) * quake, 3.45 - 0.35 * k + tremble(now + 3, 0.3) * quake, 0);
          cam.rotation.z += 0.1 - 0.13 * k;
        }
        cam.updateMatrixWorld(), pair.step(t, FLASH, cam);
        star.visible = age >= 0;
        for (const near of cloud) near.visible = age >= 0;
        star.scale.setScalar((3.6 + 1.2 * ease(tt, 14, 30)) * (1 - 0.6 * inside)), star.material.color.setRGB(1, 0.42, 0.25);
        for (const near of cloud) near.material.opacity = smooth(near.position.distanceTo(cam.position), 2, 4.5); // (no neighbour blocks the way)
        // the blows where the small star goes in: dull and heavy, the largest the deepest
        BLOWS.forEach(([when, , , large], i) => noiseOf.hit("blow" + i, t, FLASH - 8.6 + when, { volume: 0.28 + 0.5 * large, pitch: 82 - 46 * large, long: 1.4 + 2.4 * large, sharp: 260 }));
        noiseOf.hit("flash", t, FLASH, { volume: 0.85, pitch: 80, long: 3.4, sharp: 1600 });
        // the two stars grind together ever louder, then a breath of silence before the flash
        noiseOf.rumble(age < 0 ? (t > FLASH - 0.9 ? 0 : 0.05 + ease(t, 8, 26) * 0.4) : 0.03 + ease(tt, 14, 40) * 0.09, age < 0 ? 55 : 80);
      },
      draw: (t, cam) => (white.position.set(0, 0, -0.4).applyQuaternion(white.quaternion.copy(cam.quaternion)).add(cam.position), echo.draw(t, cam), pair.draw(t, cam)),
      dispose: () => (noiseOf.stop(), echo.dispose(), pair.dispose()),
    };
  },
};

// ---- HD 80606 b
export const heatwave = {
  id: "heatwave", watch: true, brisk: 2.2, runsOn: true, period: 59, exposure: 1,
  shots: [{ t: 2, len: 9 }, { t: 14, len: 8 }, { t: 24, len: 9 }, { t: 32, len: 9 }],
  text: {
    de: { title: "HD 80606 b: Der Sturz zum Stern", story: [[0, "Die Ruhe davor", "Ein Riese aus Gas, viermal so schwer wie Jupiter, treibt durch die Kälte. Sein Stern ist noch ein kleines Licht. Noch."], [12, "Der Sturz", "Dann reißt es ihn hinab. Alle 111 Tage stürzt dieser Planet wie ein Komet auf seine Sonne zu."], [23, "Ins Feuer", "Der Stern füllt den Himmel, dreißigmal so breit wie unsere Sonne. In wenigen Stunden schießt die Hitze um Hunderte Grad hoch."], [36, "Der Sturm", "Die Luft explodiert. Glutstürme jagen schneller als der Schall um die ganze Welt. Doch der Stern wird schon wieder kleiner."], [45, "Die Kälte kehrt zurück", "Der Sturm legt sich, die Glut erlischt. Still treibt der Riese wieder hinaus in die Nacht."]] },
    en: { title: "HD 80606 b: the plunge to the star", story: [[0, "The calm before", "A giant of gas, four times as heavy as Jupiter, drifts through the cold. Its star is only a small light. For now."], [12, "The plunge", "Then it is dragged down. Every 111 days this planet dives at its sun like a comet."], [23, "Into the fire", "The star fills the sky, thirty times as wide as our Sun. Within hours the heat shoots up by hundreds of degrees."], [36, "The storm", "The air explodes. Storms of embers race round the whole world faster than sound. But the star is already shrinking again."], [45, "The cold returns", "The storm dies down, the embers go out. Silently the giant drifts back into the night."]] },
  },
  build(ctx) {
    const { scene, phone, quiet } = ctx, noiseOf = sounds(quiet), E = 0.9336, NEAR = 24.2;
    scene.add(stars(phone ? 3500 : 6000, 3000));
    const sun = makeSun(phone);
    scene.add(sun.group);
    // without the long rays: fine lines across the picture look drawn
    const spokes = sun.group.children[2];
    const u = { uTime: { value: 0 }, uSun: { value: V(0, 0, -1) }, uSunOwn: { value: V(0, 0, -1) }, uHeat: { value: 0 }, uWave: { value: 0 }, uPower: { value: 0 }, uCalm: { value: 0 }, uHit: { value: V(0, 0, -1) }, uNoise: { value: filmNoise() } };
    const planet = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 110), new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: "varying vec3 vP, vN, vW; void main() { vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform float uTime, uHeat, uWave, uPower, uCalm; uniform vec3 uSun, uSunOwn, uHit; varying vec3 vP, vN, vW; ${FILM}
        // clouds never finer than a point of the picture: octaves too small to be drawn fade to their mean, so nothing glitters
        float soft(vec3 p, float size) { float v = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { v += a * mix(0.5, noise(p), smoothstep(0.6, 0.22, size)); p = p * 2.07 + 3.1; size *= 2.07; a *= 0.5; } return v; }
        // how high the clouds stand; torn: 0 calm belts, 1 the storm; fine: width of a point of the picture on the globe
        float high(vec3 p, float torn, float wound, float fine) {
          vec3 w = vec3(noise(p * 3.0), noise(p * 3.0 + 9.0), noise(p * 3.0 + 17.0)) - 0.5;
          float lat = p.y + w.x * 0.05, jet = sin(lat * 17.0) * 0.6 + sin(lat * 7.0 + 1.0) * 0.5, turn = jet * (1.2 + uTime * 0.006), ct = cos(turn), st = sin(turn);
          vec3 g = vec3(p.x * ct - p.z * st, p.y, p.x * st + p.z * ct);
          float seam = soft(vec3(g.x * 4.0, g.y * 11.0, g.z * 4.0) + w, fine * 11.0) - 0.5, belt = 0.5 + 0.5 * sin(lat * 21.0 + seam * 4.0), calm = belt * 0.5 + soft(vec3(g.x * 5.0, g.y * 22.0, g.z * 5.0) + seam * 3.0, fine * 24.0) * 0.5;
          if (torn < 0.01) return calm;
          vec3 s = p;
          for (int i = 0; i < 9; i++) {
            float k = float(i); vec3 c = normalize(vec3(sin(k * 2.4 + 0.5), sin(k * 1.7) * 0.6, cos(k * 2.4 + 0.5))); float d = dot(p - c, p - c), a = wound * (mod(k, 2.0) < 0.5 ? 2.0 : -1.7) * exp(-d * (13.0 + k * 3.5));
            s = s * cos(a) + cross(c, s) * sin(a) + c * dot(c, s) * (1.0 - cos(a));
          }
          vec3 q = vec3(s.x * 3.6, s.y * 8.5, s.z * 3.6) - uHit * uTime * 0.05; q += (vec3(noise(q), noise(q + 7.0), noise(q + 19.0)) - 0.5) * 1.3; q += (vec3(noise(q * 2.7), noise(q * 2.7 + 7.0), noise(q * 2.7 + 19.0)) - 0.5) * 0.5;
          float bank = soft(q * 1.1, fine * 9.5), puff = soft(q * 3.6 + bank * 1.5, fine * 31.0);
          return mix(calm, smoothstep(0.24, 0.72, bank * 0.5 + puff * 0.5), torn);
        }
        void main() {
          vec3 n = normalize(vN), eye = normalize(cameraPosition - vW), p = normalize(vP); float face = max(dot(n, eye), 0.0);
          float fine = length(cameraPosition - vW) * 0.0016 / max(face, 0.25);
          // how far the shock has run from the place under the star
          float off = acos(clamp(dot(p, uHit), -1.0, 1.0)), front = off - uWave + (film4(p * 3.0 + 2.0) - 0.5) * 0.55, wound = smoothstep(0.15, -0.6, front) * uPower;
          // the storm dies down in patches, and the cold belts come through again
          float behind = wound * smoothstep(-0.25, 0.1, film4(p * 2.6 + 11.0) - uCalm * 1.3);
          float top = high(p, behind, wound, fine), sun = dot(n, uSun), lit = smoothstep(-0.08, 1.0, sun);
          // the clouds throw light and shade: a second look a little way towards the star
          vec3 across = uSunOwn - p * dot(uSunOwn, p); float ahead = high(normalize(p + across / max(length(across), 0.2) * 0.014), behind, wound, fine), relief = clamp(1.0 + (top - ahead) * 5.0, 0.35, 1.7);
          vec3 calm = mix(vec3(0.3, 0.17, 0.11), vec3(0.88, 0.76, 0.58), smoothstep(0.25, 0.75, top)); calm = mix(calm, vec3(0.36, 0.46, 0.6), smoothstep(0.55, 1.0, abs(p.y)) * 0.6);
          vec3 wild = mix(vec3(0.05, 0.028, 0.022), vec3(0.56, 0.32, 0.19), smoothstep(0.25, 0.95, top));
          vec3 col = mix(calm, wild, behind) * lit * relief * mix(vec3(1.0, 0.97, 0.92), vec3(1.3, 0.98, 0.7), uHeat);
          // what is hot shines from below, through the gaps between the clouds; the cloud tops stay dark
          float gap = smoothstep(0.55, 0.04, top), heat = uHeat * (0.16 + 0.5 * smoothstep(-0.7, 0.9, sun)) + behind * (0.34 + 0.3 * exp(-max(uWave - 1.6, 0.0) * 0.5)) * (0.45 + 0.55 * uHeat), deep = heat * (0.12 + 1.15 * gap * mix(1.0, 0.8, behind));
          vec3 glow = mix(vec3(0.26, 0.018, 0.004), vec3(1.35, 0.3, 0.04), smoothstep(0.08, 0.5, deep)); glow = mix(glow, vec3(1.9, 1.05, 0.42), smoothstep(0.5, 1.0, deep));
          col += glow * smoothstep(0.0, 0.7, deep) * (0.3 + 0.7 * sqrt(face)) * (0.75 + 0.25 * relief);
          col += vec3(0.16, 0.026, 0.006) * (0.2 + 0.8 * gap) * (1.0 - lit) * (0.3 + uHeat);
          float tuft = soft(p * vec3(11.0, 19.0, 11.0) + top * 2.5 - uHit * uTime * 0.12, fine * 19.0); col += vec3(0.42, 0.1, 0.028) * behind * smoothstep(0.38, 0.72, tuft) * smoothstep(0.35, 0.8, top) * (0.35 + 0.65 * uHeat) * (0.4 + 0.6 * relief) * 0.6 * (0.35 + 0.65 * smoothstep(0.0065, 0.003, fine));
          col += calm * vec3(0.8, 0.9, 1.15) * (1.0 - lit) * (1.0 - behind) * (1.0 - uHeat) * (0.03 + 0.065 * face); // a soft fill, so the night side does not sink into black
          float crest = exp(-pow((front - 0.02) / 0.085, 2.0)) * uPower; col += vec3(1.8, 0.85, 0.32) * crest * (1.0 - uCalm) * (0.06 + 1.25 * smoothstep(0.42, 0.74, soft(p * 9.0 + vec3(0.0, uTime * 0.12, 0.0), fine * 9.0) * 0.75 + top * 0.25));
          float rim = pow(clamp(1.0 - face, 0.0, 1.0), 3.2); col += rim * (vec3(0.3, 0.42, 0.7) * lit * 0.8 + vec3(1.2, 0.38, 0.1) * uHeat * (0.2 + 0.8 * smoothstep(-0.7, 0.4, sun)));
          // the star behind it: its light comes through the air and sets the rim on fire
          float back = pow(max(dot(-eye, uSun), 0.0), 2.0); col += mix(vec3(0.85, 0.6, 0.4), vec3(2.0, 0.75, 0.2), uHeat) * pow(clamp(1.0 - face, 0.0, 1.0), 5.0) * back * smoothstep(-0.45, 0.25, sun) * 1.7;
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    scene.add(planet);
    // air blown off by the heat
    const gas = new THREE.Mesh(new THREE.SphereGeometry(1.16, 96, 64), new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec3 vP, vN, vW; void main() { vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform float uHeat, uTime; uniform vec3 uSun; varying vec3 vP, vN, vW; ${FILM} void main() { float e = max(-dot(normalize(vN), normalize(cameraPosition - vW)), 0.0); gl_FragColor = vec4(vec3(1.0, 0.45, 0.16) * pow(e * 1.9, 3.0) * (0.28 + uHeat) * (0.2 + 0.8 * smoothstep(-0.5, 0.8, dot(normalize(vN), uSun))) * (0.5 + film4(vP * 6.0 - uTime * 0.2)) * 0.5, 1.0);\n#include <colorspace_fragment>\n}`,
    }));
    scene.add(gas);
    // and torn away from it: the light of the star drives it off like the tail of a comet
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 90, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uTime; varying vec3 vP, vN, vW; ${FILM} void main() { float k = position.y, r = 1.04 + k * 1.5 + (noise(vec3(position.x * 1.6, k * 6.0 - uTime * 0.9, position.z * 1.6)) - 0.5) * 2.2 * k; vP = vec3(position.x, k, position.z); vN = normalize(mat3(modelMatrix) * vec3(position.x, 0.0, position.z)); vec4 w = modelMatrix * vec4(position.x * r, k * 13.0, position.z * r, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uTime, uHeat; varying vec3 vP, vN, vW; ${FILM} void main() { float k = vP.y, face = abs(dot(normalize(vN), normalize(cameraPosition - vW))), n = film5(vec3(vP.x * 2.2, k * 5.0 - uTime * 0.8, vP.z * 2.2)), thread = pow(ridge(vec3(vP.x * 4.0, k * 2.4 - uTime * 0.6, vP.z * 4.0) + n), 5.0);
        float a = (smoothstep(0.35, 0.8, n) * 0.7 + thread * 0.6) * exp(-k * 3.2) * smoothstep(0.0, 0.12, k) * pow(face, 1.7) * smoothstep(0.2, 1.0, uHeat);
        gl_FragColor = vec4(mix(vec3(1.0, 0.42, 0.16), vec3(0.5, 0.36, 0.9), smoothstep(0.05, 0.5, k)) * a * 0.6 * smoothstep(1.0, 5.0, length(cameraPosition - vW)), 1.0);\n#include <colorspace_fragment>\n}`,
    }));
    tail.frustumCulled = false, scene.add(tail);
    const glare = flare(1, 0xffe2b8, 5);
    scene.add(glare);
    // Kepler: the true shape of the orbit; time runs slower near the star, or it would be over in a blink
    const orbit = (s) => { let e = s < 0 ? -1 : 1; const m = Math.abs(s); let x = Math.cbrt(6 * m); for (let i = 0; i < 12; i++) x -= (x - E * Math.sin(x) - m) / (1 - E * Math.cos(x)); return { r: 1 - E * Math.cos(x), a: e * 2 * Math.atan(Math.sqrt((1 + E) / (1 - E)) * Math.tan(x / 2)) }; };
    const dir = V(0, 0, -1), side = V(0, 0, 0), eye = V(0, 0, 0);
    return {
      bloom: [0.45, 0.55, 0.82],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1, k = (t - NEAR) / 24, far_ = k < 0.8 ? k : 0.8 + 0.22 * (1 - Math.exp((0.8 - k) / 0.22)), m = Math.sign(k) * (Math.abs(far_) * 0.0042 + Math.abs(far_) ** 3 * 0.35), { r, a } = orbit(m);
        // (far_: outside, the flight comes to rest where it began; the picture may run on for as long as one likes)
        // the semi-major axis is 0.455 AU: 97 radii of the star; the direction to the star swings round as the planet flies
        const reach = r * 97, near = 1 / reach;
        dir.set(Math.sin(a * 0.42), 0.05, -Math.cos(a * 0.42)).normalize();
        u.uSun.value.copy(dir), u.uTime.value = now;
        const far = 420, size = far * Math.tan(Math.asin(Math.min(0.9, near)));
        sun.group.position.copy(dir).multiplyScalar(far);
        sun.update(now, cam, size, 0, 0), spokes.visible = false;
        glare.position.copy(dir).multiplyScalar(far * 0.93), glare.scale.setScalar(size * 7 + 26), glare.material.opacity = 0.75;
        const heat = ease(t, 11, 26) * (1 - ease(t, 39, 54));
        u.uHeat.value = heat;
        if (t < 24.5) u.uHit.value.copy(dir).applyQuaternion(planet.quaternion.clone().invert());
        u.uSunOwn.value.copy(dir).applyQuaternion(planet.quaternion.clone().invert());
        u.uPower.value = ease(t, 24.5, 26), u.uCalm.value = ease(t, 41, 55), u.uWave.value = Math.max(0, t - 24.5) * 0.17;
        planet.rotation.y = now * 0.02, tail.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().negate());
        // we fly along behind its shoulder: the night side near, the star beyond
        const out = track(t, [[0, 0.84], [13, 0.7], [26, 0.6], [40, 0.66], [57, 0.84]]), d = track(t, [[0, tall ? 4.3 : 3.7], [13, tall ? 3.4 : 3], [26, tall ? 2.85 : 2.6], [40, tall ? 2.75 : 2.5], [57, tall ? 4.3 : 3.7]]);
        side.set(-dir.z, 0, dir.x);
        const over = tall ? 0.96 : 0.4, beside = Math.sqrt(1 - over * over);
        eye.copy(dir).multiplyScalar(-Math.cos(out)).addScaledVector(side, -Math.sin(out) * beside), eye.y += Math.sin(out) * over, eye.normalize().multiplyScalar(d);
        cam.position.copy(eye);
        // (the lens looks between the planet and the star)
        const ahead = eye.clone().negate().normalize(), aim = ahead.lerp(dir, track(t, [[0, 0.48], [13, 0.47], [26, 0.5], [40, 0.47], [57, 0.48]])).multiplyScalar(d).add(eye);
        const shake = ease(t, 22, 26) * (1 - ease(t, 30, 40)) * 0.004;
        lens(cam, tall ? track(t, [[0, 76], [15, 62], [40, 62], [57, 76]]) : 52);
        cam.lookAt(aim.x + tremble(now) * shake, aim.y + tremble(now + 3) * shake, aim.z);
        // the lens tilts up a little, so that the star stays below the words and not behind them
        cam.rotateX(track(t, [[0, 0.04], [13, 0.14], [30, 0.13], [44, 0.05], [57, 0.03]]) * (tall ? 1 : 0.7));
        noiseOf.rumble(0.04 + ease(t, 16, 26) * 0.35 * (1 - 0.7 * ease(t, 42, 52)), 70 + heat * 40), noiseOf.hiss(heat * 0.14, 420);
        noiseOf.hit("front", t, 24.6, { volume: 0.7, pitch: 70, long: 2.6, sharp: 700 });
      },
      dispose: () => noiseOf.stop(),
    };
  },
};
