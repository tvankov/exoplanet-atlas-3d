// Films among the stars: into the Orion Nebula, the star that explodes again and again, the echo of a flash of light, and the planet that dives at its star.
import * as THREE from "three";
import { V, rand, noise, smooth, stars } from "./kit.js";
import { rays, sounds, flare, ease, track, lens, tremble } from "./film.js";
import { FILM, filmNoise, makeSun } from "./sunfire.js";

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
  id: "orion", watch: true, brisk: 2.2, runsOn: true, period: 62, exposure: 1,
  shots: [{ t: 2, len: 9 }, { t: 14, len: 8 }, { t: 25, len: 10 }, { t: 40, len: 12 }],
  text: {
    de: { title: "Der Orionnebel von innen", story: [[0, "Eine dunkle Wand", "Vor uns liegt eine Wolke aus Staub, viele Lichtjahre dick. Nur durch einen Riss schimmert Licht. Was ist dahinter?"], [13, "Durch den Riss", "Wir gleiten hinein. Links und rechts türmt sich der Staub, und es wird heller und heller."], [23, "Die leuchtende Halle", "Vier junge Riesensterne haben diese Höhle freigeblasen. In ihrem Licht glüht Wasserstoff rot und Sauerstoff blaugrün."], [38, "Ein Nest für neue Welten", "Um viele der jungen Sterne kreist eine dunkle Scheibe aus Staub. Daraus können Planeten werden."], [50, "So fing es auch bei uns an", "Vor viereinhalb Milliarden Jahren entstand auch unsere Sonne in einer solchen Wolke. Wir sehen hier unsere eigene Kindheit."]] },
    en: { title: "Inside the Orion Nebula", story: [[0, "A dark wall", "Ahead lies a cloud of dust, many light-years thick. Light glimmers only through a crack. What is behind it?"], [13, "Through the crack", "We glide inside. To the left and right the dust towers up, and it grows brighter and brighter."], [23, "The glowing hall", "Four young giant stars have blown this cave clear. In their light hydrogen glows red and oxygen blue-green."], [38, "A nest for new worlds", "Many of the young stars are circled by a dark disc of dust. It can turn into planets."], [50, "This is how we began too", "Four and a half billion years ago our Sun too was born in a cloud like this. We are looking at our own childhood."]] },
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
        h = sqrt(h); float s = max(0.0, -b - h), end = -b + h, n = float(${phone ? 46 : 72});
        float ds = (end - s) / n; s += ds * dither;
        vec3 col = vec3(0.0); float clear = 1.0;
        for (int i = 0; i < ${phone ? 46 : 72}; i++) {
          vec3 p = eye + way * s; vec2 d = cloud(p); float r = d.y;
          vec3 in_ = normalize(C - p); float shade = exp(-max(0.0, cloud(p + in_ * 0.75).x - 0.08) * 2.4);
          float light = 9.0 / (1.0 + r * r * 0.42) * exp(-max(r - 8.5, 0.0) * 0.7);
          float mist = noise(p * 0.8) - 0.5, grit = film4(p * 2.7 + 5.0) - 0.5; d.x = max(0.0, d.x * (1.0 + grit * 1.5));
          vec3 tint = mix(vec3(0.24, 0.8, 0.86), vec3(1.0, 0.3, 0.42), smoothstep(2.4, 5.8, r + mist * 4.6));
          tint = mix(tint, vec3(0.9, 0.2, 0.09), smoothstep(5.2, 8.0, r + mist * 2.0));
          tint = mix(tint, vec3(0.42, 0.4, 1.05), smoothstep(0.56, 0.78, noise(p * 0.34 + 40.0)) * 0.7);
          // where the light of the four eats into the wall, its skin glows almost white
          float skin = smoothstep(0.12, 0.7, d.x) * shade * shade * exp(-r * 0.12);
          vec3 own = tint * light * (d.x * shade * 1.35 + 0.007 * exp(-r * 0.25)) + vec3(1.0, 0.66, 0.5) * light * skin * 0.55
            + vec3(0.62, 0.34, 0.3) * d.x * smoothstep(7.5, 11.5, r) * (0.3 + 1.1 * pow(max(dot(in_, normalize(vec3(0.75, -0.6, -0.1))), 0.0), 1.5)) * (0.4 + 1.2 * noise(p * 1.7));
          float gone = exp(-d.x * ds * 1.9);
          col += own * clear * ds * 0.62; clear *= gone;
          if (clear < 0.01) break;
          s += ds;
        }
        col = max(col - 0.012, 0.0); float grey = dot(col, vec3(0.33)); col = max(mix(vec3(grey), col, 1.12), 0.0); return vec4(col * (0.16 + 1.0 * min(col, vec3(1.0))) * 0.46 * uLift, clear);
      }`, { uLift: { value: 1 } }, { scale: phone ? 0.46 : 0.55, stars: 4, soft: true });
    // the four of the Trapezium, and the crowd round them
    const crowd = [[0, 0, -2, 3, 0xd8e8ff, 3], [0.5, 0.22, -2.3, 1.9, 0xd0e2ff, 2.6], [-0.34, 0.42, -1.8, 1.8, 0xdce8ff, 2.6], [0.28, -0.36, -1.6, 1.6, 0xd4e4ff, 2.6]];
    for (let i = 0; i < (phone ? 80 : 150); i++) { const a = random() * 6.28, b = Math.acos(random() * 2 - 1), r = 0.8 + random() ** 1.6 * 5; crowd.push([Math.cos(a) * Math.sin(b) * r, Math.cos(b) * r * 0.8, -2 + Math.sin(a) * Math.sin(b) * r, 0.16 + random() ** 4 * 0.6, [0xffd8b0, 0xffb888, 0xffffff, 0xc8dcff][Math.floor(random() * 4)], 2 + random() * 2]); }
    const lights = sparks(crowd);
    scene.add(lights);
    // young stars in their discs of dust: the bright rim is blown away from the hot four like the tail of a comet
    const young = [[1.7, 0.42, 1.15, 0.46], [-1.55, 1.5, 0.1, 0.36], [-2.1, -1.0, 0.7, 0.44]].map(([x, y, z, size], i) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        uniforms: { uTime: nebula.uniforms.uTime, uShown: { value: 0 }, uTilt: { value: [0.34, 0.6, 0.22][i] }, uNoise: nebula.uniforms.uNoise }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        vertexShader: "varying vec2 vC; void main() { vC = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `uniform float uTime, uShown, uTilt; varying vec2 vC; ${FILM}
          void main() {
            vec2 p = vC * 1.05; float n = film4(vec3(p * vec2(2.4, 5.0) - vec2(uTime * 0.12, 0.0), 2.0));
            // +x points to the hot stars: a bow there, a tail the other way
            float wide = 0.36 * smoothstep(-1.0, 0.0, p.x) + 0.03, body = length(vec2(max(p.x, 0.0) * 1.05, p.y)) - (p.x > 0.0 ? 0.39 : wide + (n - 0.5) * 0.1 * -p.x);
            float bow = (exp(-pow(body / 0.05, 2.0)) * 0.5 + exp(-abs(body) * 9.0) * 0.35) * (0.05 + 0.95 * smoothstep(-0.3, 0.38, p.x)) * (0.6 + 0.8 * n) * smoothstep(1.0, 0.7, length(vC)), fill = smoothstep(0.03, -0.12, body) * smoothstep(-0.95, 0.0, p.x) * (0.16 + 0.25 * n);
            vec2 q = mat2(0.86, 0.51, -0.51, 0.86) * p; float e = length(q / vec2(0.25, 0.25 * uTilt)) + (n - 0.5) * 0.14, dark = smoothstep(1.08, 0.86, e);
            vec3 col = vec3(1.0, 0.5, 0.32) * bow * 1.5 + vec3(0.6, 0.42, 0.5) * fill;
            col = mix(col, vec3(0.05, 0.022, 0.012) * (0.6 + n), dark);
            float core = exp(-dot(q, q) * 900.0) + 0.3 * exp(-dot(q, q) * 90.0);
            col += vec3(1.0, 0.62, 0.32) * core * 2.2;
            gl_FragColor = vec4(col * uShown, max(dark, fill * 0.3) * uShown);
          }`,
      }));
      mesh.position.set(x, y, z), mesh.scale.setScalar(size), mesh.renderOrder = 7;
      scene.add(mesh);
      return mesh;
    });
    const hot = V(0, 0, -2), a = V(0, 0, 0), b = V(0, 0, 0);
    return {
      bloom: [0.5, 0.6, 0.8],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1;
        const z = track(t, [[0, 18.5], [8, 12.4], [14, 8.2], [19, 5.8], [27, 4.2], [40, 3.0], [54, 2.35]]) - Math.max(0, t - 54) * 0.01, turn = track(t, [[0, -0.12], [20, 0.1], [40, 0.42], [54, 0.52]]);
        cam.position.set(Math.sin(turn) * (z + 2) * 1, Math.sin(t * 0.09) * 0.35 + 0.35, -2 + Math.cos(turn) * (z + 2));
        lens(cam, track(t, [[0, tall ? 64 : 52], [22, tall ? 88 : 72], [40, tall ? 76 : 62], [54, tall ? 62 : 50]]));
        const y = young[0].position, aim = V(0, 0.1, -2).lerp(V(y.x * 0.72, y.y * 0.9, y.z * 0.6), ease(t, 36, 48) * 0.8);
        cam.lookAt(aim);
        cam.rotation.z += Math.sin(t * 0.06) * 0.06;
        const shown = ease(t, 14, 20);
        nebula.uniforms.uLift.value = track(t, [[0, 5.5], [8, 5.5], [14, 2.8], [20, 1.1], [54, 1]]); // the eye gets used to the dark
        lights.children.forEach((s, i) => { s.material.opacity = shown * (i < 4 ? 1 : 0.8 + 0.2 * Math.sin(now * 2 + i)); });
        lights.visible = shown > 0;
        noiseOf.rumble(0.05 + ease(t, 12, 24) * 0.09, 70);
      },
      draw(t, cam) {
        for (const m of young) {
          m.quaternion.copy(cam.quaternion);
          a.copy(hot).project(cam), b.copy(m.position).project(cam);
          m.rotateZ(Math.atan2(a.y - b.y, (a.x - b.x) * cam.aspect));
          m.material.uniforms.uShown.value = ease(t, 24, 32);
        }
        nebula.draw(t, cam);
      },
      dispose: () => (noiseOf.stop(), nebula.dispose()),
    };
  },
};

// ---- T Coronae Borealis
export const nova = {
  id: "nova", watch: true, brisk: 2.2, runsOn: true, period: 60, exposure: 1,
  shots: [{ t: 2, len: 9 }, { t: 14, len: 8 }, { t: 25.6, len: 7 }, { t: 38, len: 12 }],
  text: {
    de: { title: "T Coronae Borealis: Die Bombe im All", story: [[0, "Ein ungleiches Paar", "Ein roter Riese und ein Weißer Zwerg, klein wie die Erde und schwer wie die Sonne. Das geht nicht lange gut."], [12, "Der Dieb", "Der Zwerg saugt dem Riesen Gas ab. Jahr für Jahr wird die Schicht auf ihm dicker und heißer."], [24.6, "Zündung", "Die ganze Hülle explodiert auf einmal, wie eine Wasserstoffbombe von der Größe der Erde."], [36, "Und wieder von vorn", "Der Zwerg überlebt und fängt neu an. Etwa alle 80 Jahre knallt es, zuletzt 1946."], [47, "Die Welt wartet", "Der nächste Ausbruch wird bald erwartet. Dann sieht man ihn von der Erde mit bloßem Auge."]] },
    en: { title: "T Coronae Borealis: the bomb in space", story: [[0, "An unequal pair", "A red giant and a white dwarf, as small as the Earth and as heavy as the Sun. This will not go well for long."], [12, "The thief", "The dwarf sucks gas from the giant. Year after year the layer on it grows thicker and hotter."], [24.6, "Ignition", "The whole shell explodes at once, like a hydrogen bomb the size of the Earth."], [36, "And all over again", "The dwarf survives and starts anew. About every 80 years it goes off, last in 1946."], [47, "The world is waiting", "The next outburst is expected soon. It can then be seen from the Earth with the naked eye."]] },
  },
  build(ctx) {
    const { scene, phone, quiet } = ctx, noiseOf = sounds(quiet), BANG = 25.4;
    scene.add(stars(phone ? 3000 : 5000, 900));
    const big = makeSun(phone), centre = V(-7.2, 0, 0), dwarf = V(5.2, 0, 0);
    big.group.position.copy(centre);
    scene.add(big.group);
    const u = { uTime: { value: 0 }, uNoise: { value: filmNoise() }, uHot: { value: 0 }, uAge: { value: 0 }, uGone: { value: 0 } };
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
      vertexShader: `uniform float uAge; varying vec3 vP, vN, vW; ${FILM} void main() { vP = normalize(position); float lump = (film4(vP * 2.2 + 3.0) - 0.5) * 0.55 + (film4(vP * 7.0) - 0.5) * 0.16; vec4 w = modelMatrix * vec4(position * (1.0 + lump), 1.0); vN = normalize(mat3(modelMatrix) * normal); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uAge, uTime; varying vec3 vP, vN, vW; ${FILM}
        void main() {
          float face = abs(dot(normalize(vN), normalize(cameraPosition - vW))), rim = pow(max(1.0 - face, 0.0), 1.6), far = length(cameraPosition - vW);
          vec3 w = vec3(noise(vP * 4.0), noise(vP * 4.0 + 7.0), noise(vP * 4.0 + 13.0)) - 0.5;
          float n = film5(vP * 5.0 + w * 3.0), knots = film5(vP * 15.0 + w * 9.0); vec3 z = vP * 9.0 + (vec3(n, knots, film4(vP * 8.0 + 4.0)) - 0.5) * 6.0; float web = (pow(ridge(z), 6.0) * 0.8 + pow(ridge(z * 2.3), 6.0) * 0.6) * smoothstep(0.42, 0.68, n) * (0.3 + 1.6 * smoothstep(0.4, 0.7, knots));
          float young = exp(-uAge * 0.8), a = (web * 0.8 + smoothstep(0.42, 0.85, n) * 0.5 * (0.4 + knots) + rim * 0.9 * (0.4 + n)) * (0.1 + 1.5 * young + 0.24 * exp(-uAge * 0.06)) * smoothstep(0.3, 2.5, far);
          // hydrogen glows red, oxygen blue-green, and where it is densest it is gold
          float kind = smoothstep(0.38, 0.62, film4(vP * 2.6 + 21.0) + (knots - 0.5) * 0.4);
          vec3 col = mix(vec3(1.0, 0.2, 0.24), vec3(0.12, 0.72, 0.8), kind) + vec3(0.9, 0.55, 0.2) * pow(web, 1.5) * 0.7; col = mix(col, vec3(1.0, 0.75, 0.5), young) + vec3(0.1, 0.22, 0.55) * rim * (1.0 - young);
          gl_FragColor = vec4(col * a * 0.8, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    shell.position.copy(dwarf), shell.frustumCulled = false;
    // knots of the shell, torn long by their own speed: thousands of glowing splinters
    const count = phone ? 1500 : 3000, way_ = new Float32Array(count * 6), own_ = new Float32Array(count * 6), dice = rand(1946);
    for (let i = 0; i < count; i++) {
      const a = dice() * 6.2832, b = Math.acos(dice() * 2 - 1), p = [Math.sin(b) * Math.cos(a), Math.cos(b) * 0.92, Math.sin(b) * Math.sin(a)], fast = 0.55 + 0.6 * dice() ** 0.6, tone = dice();
      way_.set([...p, ...p], i * 6), own_.set([fast, 0, tone, fast, 1, tone], i * 6);
    }
    const splinters = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
      uniforms: { ...u, uReach: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: "attribute vec3 aOwn; uniform float uReach, uAge; varying float vEnd, vTone, vFar; void main() { float r = uReach * aOwn.x; r -= aOwn.y * min(r * 0.9, 0.25 + r * 0.075); vEnd = 1.0 - aOwn.y; vTone = aOwn.z; vec4 v = modelViewMatrix * vec4(position * r, 1.0); vFar = -v.z; gl_Position = projectionMatrix * v; }",
      fragmentShader: "uniform float uAge; varying float vEnd, vTone, vFar; void main() { vec3 col = mix(mix(vec3(1.0, 0.24, 0.2), vec3(0.3, 0.8, 0.95), step(0.62, vTone)), vec3(1.0, 0.85, 0.6), exp(-uAge * 0.5)); gl_FragColor = vec4(col * vEnd * vEnd * (0.25 + 2.6 * fract(vTone * 17.0) * fract(vTone * 17.0)) * (0.16 + 1.5 * exp(-uAge * 0.22)) * smoothstep(0.5, 4.0, vFar), 1.0);\n#include <colorspace_fragment>\n}",
    }));
    splinters.geometry.setAttribute("position", new THREE.BufferAttribute(way_, 3)), splinters.geometry.setAttribute("aOwn", new THREE.BufferAttribute(own_, 3));
    splinters.position.copy(dwarf), splinters.frustumCulled = false, scene.add(splinters);
    // the glare on the side of the giant that faces the blast
    const lit = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({
      uniforms: { ...u, uFrom: { value: dwarf } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec3 vN, vW, vP; void main() { vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 uFrom; uniform float uHot, uTime; varying vec3 vN, vW, vP; ${FILM} void main() { float d = max(dot(normalize(vN), normalize(uFrom - vW)), 0.0); gl_FragColor = vec4(vec3(1.0, 0.86, 0.72) * pow(d, 0.8) * uHot * (0.4 + film4(vP * 5.0 + uTime * 0.2)), 1.0);\n#include <colorspace_fragment>\n}`,
    }));
    lit.position.copy(centre);
    const star = flare(6, 0xd8e8ff, 6), dazzle = flare(1, 0xfff0e0, 9), white = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: 0xfff6ea, transparent: true, depthTest: false }));
    star.position.copy(dwarf), dazzle.position.copy(dwarf), white.renderOrder = 99;
    scene.add(stream, disc, shell, lit, star, dazzle, white);
    return {
      bloom: [0.45, 0.55, 0.82],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1, age = Math.max(0, t - BANG);
        u.uTime.value = now, u.uAge.value = age;
        big.update(now, cam, 4.1, 1, 0);
        lit.scale.setScalar(4.42);
        u.uGone.value = age > 0 ? 1 - ease(age, 14, 24) : 0; // the disc is swept away, and slowly comes back
        shell.visible = lit.visible = age > 0;
        shell.scale.setScalar(0.15 + age * 3.6 - Math.max(0, age - 8) * 1.4), splinters.visible = age > 0, splinters.material.uniforms.uReach.value = shell.scale.x * 1.02;
        u.uHot.value = age > 0 ? 2.6 * Math.exp(-age * 0.34) : 0;
        // before the blast the dwarf flickers, brighter and brighter
        const fret = ease(t, 19, BANG), flick = 1 + 0.35 * fret * Math.sin(now * 31) * Math.sin(now * 17);
        star.scale.setScalar((1.9 + fret * 5.5) * flick), star.visible = age === 0 || age > 5;
        if (age > 5) star.scale.setScalar(4);
        dazzle.visible = age > 0, dazzle.scale.setScalar(110 * Math.exp(-age * 0.8) + 6.5 * Math.exp(-age * 0.05));
        white.material.opacity = age > 0 ? Math.exp(-age * 1.5) * Math.min(1, age * 30) : 0, white.visible = white.material.opacity > 0.004;
        const a = track(t, [[0, 0.34], [12, 0.16], [24, -0.06], [28, -0.1], [52, 0.42]]) + Math.max(0, t - 52) * 0.004;
        const d = track(t, [[0, tall ? 27 : 17], [10, tall ? 26 : 16], [21, tall ? 9.5 : 7.5], [25.4, tall ? 8.5 : 6.8], [31, tall ? 24 : 15], [52, tall ? 30 : 19]]);
        const at = V(-1.2, 0, 0).lerp(dwarf, track(t, [[0, 0], [10, 0.1], [21, 0.92], [26, 0.9], [32, 0.12], [52, 0]])), up = track(t, [[0, 0.2], [21, 0.36], [30, 0.24], [52, 0.3]]);
        cam.position.set(at.x + Math.sin(a) * Math.cos(up) * d, Math.sin(up) * d, Math.cos(a) * Math.cos(up) * d);
        lens(cam, tall ? 62 : 52);
        const shake = Math.exp(-age * 0.7) * (age > 0 ? 0.35 : 0) + fret * 0.012;
        cam.lookAt(at.x + tremble(now) * shake, at.y + tremble(now + 3) * shake, at.z);
        noiseOf.rumble(0.05 + fret * 0.16 * (age > 0 ? 0 : 1) + (age > 0 ? 0.6 * Math.exp(-age * 0.28) : 0), age > 0 ? 90 : 60);
        noiseOf.hit("bang", t, BANG, { volume: 1, pitch: 60, long: 4, sharp: 900 });
      },
      draw: (t, cam) => white.position.set(0, 0, -0.4).applyQuaternion(white.quaternion.copy(cam.quaternion)).add(cam.position),
      dispose: () => noiseOf.stop(),
    };
  },
};

// ---- the light echo of V838 Monocerotis
export const lightecho = {
  id: "lightecho", watch: true, brisk: 2.2, runsOn: true, period: 60, exposure: 1,
  shots: [{ t: 1, len: 7 }, { t: 14, len: 8 }, { t: 25, len: 10 }, { t: 38, len: 12 }],
  text: {
    de: { title: "Das Lichtecho von V838 Monocerotis", story: [[0, "Januar 2002", "Ein Stern, den niemand beachtet. Dann blitzt er auf, für kurze Zeit hell wie 600.000 Sonnen."], [12, "Dunkel", "Der Blitz ist vorbei. Aber sein Licht rast weiter, in alle Richtungen."], [22, "Das Echo", "Es trifft auf alten Staub, Hülle um Hülle, und jede leuchtet kurz auf. Nichts explodiert hier. Nur das Licht wandert."], [37, "Eine Rose aus Licht", "Jahrelang sah das Hubble-Teleskop ihr beim Aufblühen zu. Hier kannst du sie drehen, ihre Tiefe ist nachgebildet."], [49, "Wie ein Ruf in den Bergen", "Nur kommt hier Licht zurück statt Schall. Darum heißt es Lichtecho."]] },
    en: { title: "The light echo of V838 Monocerotis", story: [[0, "January 2002", "A star nobody takes notice of. Then it flares up, for a short time as bright as 600,000 suns."], [12, "Dark", "The flash is over. But its light races on, in all directions."], [22, "The echo", "It meets old dust, shell after shell, and each lights up for a moment. Nothing is exploding here. Only the light is travelling."], [37, "A rose of light", "For years the Hubble telescope watched it bloom. Here you can turn it round, its depth is a reconstruction."], [49, "Like a shout in the mountains", "Only here it is light that comes back instead of sound. That is why it is called a light echo."]] },
  },
  build(ctx) {
    const { renderer, scene, phone, quiet } = ctx, noiseOf = sounds(quiet), random = rand(838), FLASH = 5.6;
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
    return {
      bloom: [0.45, 0.6, 0.8],
      watch(now, cam) {
        const t = now, tall = cam.aspect < 1, age = t - FLASH;
        // about four years of echo in 40 seconds
        echo.uniforms.uPath.value = Math.max(0, t - 11.5) * 0.098 + Math.max(0, t - 11.5) ** 2 * 0.0014;
        echo.uniforms.uOn.value = ease(t, 12, 16) * 1.05;
        const on = age > 0 ? Math.min(1, age * 14) * Math.exp(-Math.max(0, age - 0.5) * 0.95) : 0;
        burst.scale.setScalar(4 + on * 190), burst.material.opacity = Math.min(1, on * 1.5), burst.visible = on > 0.004;
        white.material.opacity = on * 0.9, white.visible = on > 0.01;
        star.scale.setScalar(age < 0 ? 2.2 : 3.6 + 1.2 * ease(t, 14, 30)), star.material.color.setRGB(1, age < 0 ? 1 : 0.42, age < 0 ? 1 : 0.25);
        const d = track(t, [[0, tall ? 10 : 8], [11, tall ? 9 : 7], [26, tall ? 10.5 : 8.2], [40, tall ? 14 : 10.5], [52, tall ? 15.5 : 11.5]]), a = track(t, [[0, -0.5], [20, -0.1], [52, 1.35]]) + Math.max(0, t - 52) * 0.03;
        cam.position.set(Math.sin(a) * d, 0.9 + t * 0.05, Math.cos(a) * d);
        lens(cam, tall ? 62 : 50);
        const shake = on * 0.09;
        cam.lookAt(tremble(now) * shake, tremble(now + 3) * shake, 0);
        cam.rotation.z += 0.1 - t * 0.002;
        noiseOf.hit("flash", t, FLASH, { volume: 0.85, pitch: 80, long: 3.4, sharp: 1600 });
        noiseOf.rumble(0.03 + ease(t, 14, 40) * 0.09, 80);
      },
      draw: (t, cam) => (white.position.set(0, 0, -0.4).applyQuaternion(white.quaternion.copy(cam.quaternion)).add(cam.position), echo.draw(t, cam)),
      dispose: () => (noiseOf.stop(), echo.dispose()),
    };
  },
};

// ---- HD 80606 b
export const heatwave = {
  id: "heatwave", watch: true, brisk: 2.2, runsOn: true, period: 59, exposure: 1,
  shots: [{ t: 2, len: 9 }, { t: 14, len: 8 }, { t: 24, len: 9 }, { t: 38, len: 12 }],
  text: {
    de: { title: "HD 80606 b: Der Sturz zum Stern", story: [[0, "Weit draußen", "Ein Riese aus Gas, viermal so schwer wie der Jupiter. Noch ist sein Stern klein und mild. Das bleibt nicht so."], [12, "Der Sturz", "Seine Bahn ist lang gezogen wie die eines Kometen. Alle 111 Tage stürzt er auf den Stern zu."], [23, "Glut", "Der Stern steht dreißigmal so breit am Himmel wie unsere Sonne. In wenigen Stunden wird die Luft hunderte Grad heißer."], [36, "Der Sturm", "Die heiße Luft explodiert förmlich und jagt schneller als der Schall um den Planeten."], [47, "Wieder hinaus", "Die Bahn reißt ihn zurück in die Kälte, und die Glut verlischt. Das Teleskop Spitzer hat ihr dabei zugesehen."]] },
    en: { title: "HD 80606 b: the plunge to the star", story: [[0, "Far out", "A giant of gas, four times as heavy as Jupiter. Its star is still small and mild. It will not stay that way."], [12, "The plunge", "Its orbit is drawn out as long as a comet’s. Every 111 days it plunges towards the star."], [23, "Embers", "The star stands thirty times as wide in the sky as our Sun. Within a few hours the air gets hundreds of degrees hotter."], [36, "The storm", "The hot air all but explodes and races round the planet faster than sound."], [47, "Out again", "The orbit pulls it back into the cold, and the embers die. The Spitzer telescope watched it happen."]] },
  },
  build(ctx) {
    const { scene, phone, quiet } = ctx, noiseOf = sounds(quiet), E = 0.9336, NEAR = 24.2;
    scene.add(stars(phone ? 3500 : 6000, 3000));
    const sun = makeSun(phone);
    scene.add(sun.group);
    const u = { uTime: { value: 0 }, uSun: { value: V(0, 0, -1) }, uHeat: { value: 0 }, uWave: { value: 0 }, uPower: { value: 0 }, uHit: { value: V(0, 0, -1) }, uNoise: { value: filmNoise() } };
    const planet = new THREE.Mesh(new THREE.SphereGeometry(1, 160, 110), new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: "varying vec3 vP, vN, vW; void main() { vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform float uTime, uHeat, uWave, uPower; uniform vec3 uSun, uHit; varying vec3 vP, vN, vW; ${FILM}
        void main() {
          vec3 n = normalize(vN), eye = normalize(cameraPosition - vW), p = vP;
          // how far the shock has run from the place under the star
          float off = acos(clamp(dot(p, uHit), -1.0, 1.0)), rag = (film4(p * 3.0 + 2.0) - 0.5) * 0.55, front = off - uWave + rag, behind = smoothstep(0.12, -0.5, front) * uPower;
          vec3 w = vec3(noise(p * 3.0 + uTime * 0.03), noise(p * 3.0 + 9.0), noise(p * 3.0 + 17.0 - uTime * 0.03)) - 0.5;
          // cold and calm: belts and zones that slide past each other, with whirls on their seams
          float lat = p.y + w.x * 0.05, jet = sin(lat * 17.0) * 0.6 + sin(lat * 7.0 + 1.0) * 0.5, turn = uTime * 0.012 * jet + jet * 1.4, ct = cos(turn), st = sin(turn);
          vec3 g = vec3(p.x * ct - p.z * st, p.y, p.x * st + p.z * ct); float seam = film4(vec3(g.x * 5.0, g.y * 13.0, g.z * 5.0) + w * 2.0) - 0.5;
          float belt = 0.5 + 0.5 * sin(lat * 23.0 + seam * 4.2 + sin(lat * 9.0) * 2.0), fine = film5(vec3(g.x * 7.0, g.y * 40.0, g.z * 7.0) + seam * 5.0);
          // behind the front the belts are torn: long streams of cloud, thin bright gaps between them
          vec3 q = vec3(g.x * 2.0, g.y * 7.0, g.z * 2.0) + w * (1.0 + 0.8 * behind) - uHit * uTime * 0.12; vec3 w2 = vec3(film4(q), film4(q + 7.0), film4(q + 19.0)) - 0.5;
          float wild = film5(q * 1.3 + w2 * 1.5) * 0.5 + film5(q * vec3(5.0, 3.4, 5.0) + w2 * 3.4) * 0.5, vein = pow(ridge(q * 2.4 + w2 * 2.6), 8.0) * 0.55 + pow(ridge(q * 6.0 + w2 * 4.0), 6.0) * 0.45;
          float tone = mix(belt * 0.55 + fine * 0.5, smoothstep(0.32, 0.66, wild) * 0.95 - vein * 0.25, clamp(behind * 1.2, 0.0, 1.0));
          vec3 calm = mix(vec3(0.34, 0.2, 0.13), vec3(0.88, 0.76, 0.58), smoothstep(0.2, 0.85, belt * 0.7 + fine * 0.45)); calm = mix(calm, vec3(0.36, 0.46, 0.6), smoothstep(0.55, 1.0, abs(p.y)) * 0.6); calm = mix(calm, vec3(0.62, 0.38, 0.25), smoothstep(0.5, 0.72, fine) * 0.5 * (1.0 - belt));
          float sun = dot(n, uSun), lit = smoothstep(-0.08, 1.0, sun);
          vec3 col = calm * lit * mix(vec3(1.0, 0.97, 0.92), vec3(1.25, 1.0, 0.75), uHeat) * (0.95 - 0.25 * uHeat);
          // its own glow: what is hot shines, deepest in the gaps between the clouds
          float heat = uHeat * (0.22 + 0.55 * smoothstep(-0.6, 0.9, sun)) + behind * (0.2 + 0.3 * exp(-max(uWave - 1.6, 0.0) * 0.8));
          float gap = smoothstep(0.75, 0.2, tone); heat *= 0.2 + 0.72 * gap + 0.45 * vein * behind;
          vec3 glow = mix(vec3(0.5, 0.03, 0.005), vec3(1.6, 0.42, 0.07), smoothstep(0.1, 0.6, heat)) + vec3(1.0, 0.8, 0.5) * smoothstep(0.55, 1.0, heat);
          col *= 1.0 - 0.55 * uHeat; col += glow * smoothstep(0.02, 0.8, heat) * 0.72;
          float crest = exp(-pow((front - 0.02) / 0.075, 2.0)) * uPower; col += vec3(1.7, 0.85, 0.36) * crest * (0.35 + 1.1 * film4(p * 13.0 + w * 3.0));
          float rim = pow(1.0 - max(dot(n, eye), 0.0), 3.2); col += rim * (vec3(0.3, 0.42, 0.7) * lit * 0.8 + vec3(1.2, 0.38, 0.1) * uHeat * (0.2 + 0.8 * smoothstep(-0.7, 0.4, sun)));
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    scene.add(planet);
    // air blown off by the heat
    const gas = new THREE.Mesh(new THREE.SphereGeometry(1.16, 96, 64), new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
      vertexShader: "varying vec3 vP, vN, vW; void main() { vP = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform float uHeat, uTime; uniform vec3 uSun; varying vec3 vP, vN, vW; ${FILM} void main() { float e = max(-dot(normalize(vN), normalize(cameraPosition - vW)), 0.0); gl_FragColor = vec4(vec3(1.0, 0.45, 0.16) * pow(e * 1.9, 3.0) * uHeat * (0.2 + 0.8 * smoothstep(-0.5, 0.8, dot(normalize(vN), uSun))) * (0.5 + film4(vP * 6.0 - uTime * 0.2)) * 0.5, 1.0);\n#include <colorspace_fragment>\n}`,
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
        const t = now, tall = cam.aspect < 1, k = (t - NEAR) / 24, m = Math.sign(k) * (Math.abs(k) * 0.0042 + Math.abs(k) ** 3 * 0.35), { r, a } = orbit(m);
        // the semi-major axis is 0.455 AU: 97 radii of the star; the direction to the star swings round as the planet flies
        const reach = r * 97, near = 1 / reach;
        dir.set(Math.sin(a * 0.42), 0.05, -Math.cos(a * 0.42)).normalize();
        u.uSun.value.copy(dir), u.uTime.value = now;
        const far = 420, size = far * Math.tan(Math.asin(Math.min(0.9, near)));
        sun.group.position.copy(dir).multiplyScalar(far);
        sun.update(now, cam, size, 0, 0);
        glare.position.copy(dir).multiplyScalar(far * 0.93), glare.scale.setScalar(size * 7 + 26), glare.material.opacity = 0.75;
        const heat = ease(t, 17, 27) * (1 - 0.45 * ease(t, 38, 52));
        u.uHeat.value = heat;
        if (t < 24.5) u.uHit.value.copy(dir).applyQuaternion(planet.quaternion.clone().invert());
        u.uPower.value = ease(t, 24.5, 26), u.uWave.value = Math.max(0, t - 24.5) * 0.17;
        planet.rotation.y = now * 0.02, tail.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().negate());
        // we fly along behind its shoulder: the night side near, the star beyond
        const out = track(t, tall ? [[0, 1.25], [9, 1.05], [18, 0.4], [25, 0.4], [34, 0.75], [43, 0.95], [52, 0.42]] : [[0, 1.35], [9, 1.15], [18, 0.5], [25, 0.5], [34, 0.85], [43, 1.05], [52, 0.55]]), d = track(t, [[0, tall ? 5.4 : 3.9], [14, tall ? 4.6 : 3.4], [25, tall ? 4.4 : 3.2], [36, tall ? 3.7 : 2.7], [52, tall ? 5.6 : 4]]);
        side.set(-dir.z, 0, dir.x);
        eye.copy(dir).multiplyScalar(-Math.cos(out)).addScaledVector(side, -Math.sin(out)).multiplyScalar(d), eye.y += 0.55;
        cam.position.copy(eye);
        // (the lens looks between the planet and the star)
        const ahead = eye.clone().negate().normalize(), aim = ahead.lerp(dir, track(t, [[0, 0.1], [9, 0.16], [18, 0.5], [25, 0.52], [34, 0.1], [43, 0.08], [52, 0.5]])).multiplyScalar(d).add(eye);
        const shake = ease(t, 22, 26) * (1 - ease(t, 40, 50)) * 0.018;
        lens(cam, tall ? 62 : 52);
        cam.lookAt(aim.x + tremble(now) * shake, aim.y + tremble(now + 3) * shake, aim.z);
        noiseOf.rumble(0.04 + ease(t, 16, 26) * 0.35 * (1 - 0.7 * ease(t, 42, 52)), 70 + heat * 40), noiseOf.hiss(heat * 0.14, 420);
        noiseOf.hit("front", t, 24.6, { volume: 0.7, pitch: 70, long: 2.6, sharp: 700 });
      },
      dispose: () => noiseOf.stop(),
    };
  },
};
