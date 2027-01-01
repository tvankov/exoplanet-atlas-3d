// A young star in its disc of dust, as they stand in the Orion Nebula: rings that turn, the star inside, two jets of gas,
// gaps with young planets in them, and the skin of glowing gas that the hot stars tear off into a tail. All of it is one
// body, marched through ray by ray. Its own measure: the disc has the radius 1, its axis is y. A depiction.
import * as THREE from "three";
import { makeBurst } from "../burst.js";
import { makeDebris } from "../collision.js";
import { makeSun } from "../sunball.js";
import { FILM, filmNoise } from "./sunfire.js";

// Thousands of sparks that show how all of it moves: grains circling in the disc, clots falling on the star, gas shot
// out along the axis, and what is torn off flying away from the hot stars. Each has its own path, reckoned on the card.
function sparks(count, uniforms) {
  const g = new THREE.BufferGeometry(), own = new Float32Array(count * 4);
  let k = 7;
  const random = () => (k = (k * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < count * 4; i++) own[i] = random();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3)), g.setAttribute("aOwn", new THREE.BufferAttribute(own, 4));
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, depthTest: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `uniform float uTime, uShown, uJets, uWind, uBorn, uHigh, uNear; uniform vec3 uHot; attribute vec4 aOwn; varying vec3 vC;
      void main() {
        float kind = aOwn.w, size = 0.006, light = 1.0; vec3 p, colour;
        if (kind < 0.55) {
          // grains in the disc: the inner ones hurry, the outer ones are slow
          float r = 0.13 + pow(aOwn.x, 1.25) * 0.98, a = aOwn.y * 6.2832 + uTime * 0.55 / pow(r + 0.18, 1.5);
          p = vec3(cos(a) * r, (aOwn.z - 0.5) * (0.03 + 0.14 * r), sin(a) * r);
          colour = mix(vec3(1.0, 0.72, 0.36), vec3(0.9, 0.36, 0.22), smoothstep(0.2, 0.9, r));
          light = (0.05 + pow(0.5 + 0.5 * sin(uTime * (2.0 + aOwn.z * 5.0) + aOwn.y * 60.0), 14.0) * 1.3) * (1.2 - r);
          light *= 1.0 - uBorn * 0.9 * exp(-pow((r - 0.47) / 0.045, 2.0));
          size = 0.0025 + 0.005 * aOwn.z * aOwn.z;
        } else if (kind < 0.68) {
          // clots that spiral in and drop onto the star
          float f = fract(aOwn.x + uTime * (0.09 + 0.05 * aOwn.z)), r = mix(1.15, 0.07, f * f), a = floor(aOwn.y * 3.0) * 2.094 + 3.2 * log(1.2 / r) + uTime * 0.35 + (fract(aOwn.y * 17.0) - 0.5) * (aOwn.z - 0.2) * 3.4;
          r *= 1.0 + (fract(aOwn.z * 13.0) - 0.5) * 0.3; p = vec3(cos(a) * r, (aOwn.z - 0.5) * 0.12 * r, sin(a) * r);
          colour = vec3(1.0, 0.8, 0.5); light = smoothstep(0.0, 0.15, f) * (0.3 + 1.2 * f * f); size = (0.002 + 0.009 * fract(aOwn.z * 29.0) * fract(aOwn.z * 29.0)) * (0.6 + f);
        } else if (kind < 0.82) {
          // shot out along the axis, winding as it goes
          float f = fract(aOwn.x + uTime * (0.42 + 0.2 * aOwn.z)), y = (aOwn.y < 0.5 ? -1.0 : 1.0) * (0.08 + f * 2.2), a = abs(y) * 9.0 - uTime * 4.0 + aOwn.z * 6.2832, wide = 0.01 + 0.075 * abs(y) * aOwn.z;
          p = vec3(cos(a) * wide, y, sin(a) * wide);
          colour = mix(vec3(0.95, 0.98, 1.0), vec3(0.3, 0.7, 1.0), f); light = (1.0 - f) * 0.65 * uJets; size = 0.005 + 0.008 * aOwn.z;
        } else {
          // torn off the front and carried away as a tail
          float f = fract(aOwn.x + uTime * (0.06 + 0.07 * aOwn.z)), a = aOwn.y * 6.2832, wide = 0.6 + 0.75 * aOwn.z;
          vec3 h = uHot, e = normalize(cross(h, abs(h.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), e2 = cross(h, e);
          float along = mix(0.95, -3.0, f), round_ = wide * sqrt(max(0.05, 1.0 - pow(max(along, 0.0) / 1.45, 2.0))) * (1.0 + min(along, 0.0) * 0.22);
          p = h * along + (e * cos(a) + e2 * sin(a)) * max(round_, 0.08) * 1.15 + e * sin(uTime * 0.9 + aOwn.z * 30.0) * 0.05 * f;
          colour = mix(vec3(1.0, 0.75, 0.55), vec3(0.75, 0.35, 0.6), f); light = smoothstep(0.0, 0.12, f) * (1.0 - f) * (0.15 + 0.55 * uWind) * step(0.6, fract(aOwn.z * 7.0)); size = 0.004 + 0.007 * aOwn.z;
        }
        vec4 v = modelViewMatrix * vec4(p, 1.0);
        float px = size * length(modelMatrix[0].xyz) * projectionMatrix[1][1] * uHigh * 0.5 / max(-v.z, 0.05);
        // smaller than a picture dot: it stays one, only fainter
        gl_PointSize = clamp(px * 2.0, 1.5, 22.0); vC = colour * light * uShown * clamp(px * px * 1.6, 0.0, 1.0) * 1.5 * smoothstep(0.08, 0.8, -v.z / length(modelMatrix[0].xyz)) * (1.0 - 0.96 * uNear);
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(vC * (exp(-d * d * 7.0) + 0.1 * (1.0 - d)) * 0.8, 0.0); }`,
  }));
  points.frustumCulled = false, points.renderOrder = 8;
  return points;
}

export function proplyd(size, steps) {
  const uniforms = {
    uNoise: { value: filmNoise() }, uTime: { value: 0 }, uShown: { value: 0 }, uJets: { value: 1 }, uBorn: { value: 0 }, uWind: { value: 0.25 },
    uHot: { value: new THREE.Vector3(1, 0, 0) }, uEye: { value: new THREE.Vector3(0, 0, 5) }, uHigh: { value: 800 }, uNear: { value: 0 }, uBall: { value: 0 },
  };
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(6.4, 6.4, 6.4), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uTime, uShown, uJets, uBorn, uWind, uNear, uBall; uniform vec3 uHot, uEye; varying vec3 vP; ${FILM}
      // the dust: how thick it is here, and how high above the middle of the disc (in its own thickness)
      vec2 dust(vec3 p, float r) {
        float h = 0.018 + 0.085 * r * sqrt(r), up = abs(p.y) / h;
        if (r > 1.3 || up > 3.0) return vec2(0.0, up);
        // two pictures of the whirl fade into each other, so that it never winds itself up
        float a = atan(p.z, p.x), n = 0.0;
        for (int i = 0; i < 2; i++) {
          float f = fract(uTime * 0.07 + float(i) * 0.5), turn = a - (f - 0.5) * 3.2 / pow(r + 0.22, 1.5) + float(i) * 2.4 + log(r + 0.04) * 2.2;
          n += film4(vec3(cos(turn) * r * 4.2, sin(turn) * r * 4.2, p.y * 9.0 + float(i) * 7.0)) * (1.0 - abs(f * 2.0 - 1.0));
        }
        float rings = 0.62 + 0.38 * sin(r * 34.0 + n * 5.0) + 0.16 * sin(r * 83.0 - n * 3.0);
        float arm = 0.5 + 0.5 * sin(2.0 * a - 11.0 * log(r + 0.05) + uTime * 0.75 + n * 2.5), turn2 = a - uTime * 0.16 / pow(r + 0.2, 1.5);
        float fine = noise(vec3(cos(turn2) * r * 17.0, sin(turn2) * r * 17.0, p.y * 30.0));
        rings *= (0.55 + 0.9 * arm * arm) * (0.45 + 1.1 * fine);
        float gap = 1.0 - uBorn * (0.93 * exp(-pow((r - 0.47) / 0.045, 2.0)) + 0.8 * exp(-pow((r - 0.76) / 0.035, 2.0)));
        fine *= uNear > 0.01 ? mix(1.0, 0.35 + 1.3 * film4(vec3(cos(turn2) * r * 75.0, sin(turn2) * r * 75.0, p.y * 90.0)), uNear) : 1.0;
        rings *= uNear > 0.01 ? mix(1.0, 0.4 + 1.2 * noise(vec3(cos(turn2) * r * 190.0, sin(turn2) * r * 190.0, p.y * 190.0)), uNear) : 1.0;
        float d = exp(-up * up * (1.4 - n)) * smoothstep(1.12, 0.72, r + (n - 0.5) * 0.55) * smoothstep(0.075, 0.15, r);
        return vec2(d * rings * gap * (0.1 + 2.3 * n * n), up);
      }
      vec3 planet(float r, float speed, float at) { float a = at + uTime * speed; return vec3(cos(a) * r, 0.0, sin(a) * r); }
      void main() {
        vec3 way = normalize(vP - uEye);
        float b = dot(uEye, way), c = dot(uEye, uEye) - 10.2, q = b * b - c;
        if (q < 0.0) discard;
        q = sqrt(q); float s = max(0.0, -b - q), end = -b + q;
        float dither = fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453);
        vec3 col = vec3(0.0); float clear = 1.0, core = max(-b, 0.0), miss = length(uEye + way * core); bool passed = false;
        vec3 p1 = planet(0.47, 0.21, 1.1), p2 = planet(0.76, 0.1, 4.0);
        s += dither * 0.02;
        for (int i = 0; i < ${steps}; i++) {
          if (s > end || clear < 0.015) break;
          vec3 p = uEye + way * s; float r = length(p.xz), far = length(p);
          float near = max(abs(p.y) - (0.02 + 0.2 * r), 0.0) + max(r - 1.15, 0.0);
          float skinAt = dot(p, uHot) > 0.0 ? abs(far - 1.42) : 1.0;
          float ds = min(clamp(near * 0.55, ${steps > 80 ? "0.016" : "0.03"}, 0.19), 0.045 + skinAt * 0.32) * (0.94 + 0.12 * dither);
          // the star in the middle, dimmed by whatever stands before it
          if (!passed && s + ds >= core) { passed = true; float flick = 0.85 + 0.35 * noise(vec3(uTime * 6.0, 2.0, 5.0)) + 0.7 * exp(-fract(uTime / 5.5) * 9.0); col += clear * flick * (1.0 - 0.85 * uBall) * vec3(1.0, 0.72, 0.42) * (exp(-miss * miss * 900.0) * 7.0 + exp(-miss * miss * 90.0) * 0.55 + exp(-miss * 9.0) * 0.16); }
          vec2 d = dust(p, r);
          if (d.x > 0.001) {
            // its skins catch the light of the star, its middle stays black; close in it glows like embers
            float skin = smoothstep(0.25, 1.5, d.y), light = 1.0 / (0.12 + r * r * 7.0);
            vec3 lit = mix(vec3(1.0, 0.56, 0.2), vec3(0.42, 0.11, 0.07), smoothstep(0.15, 0.95, r)) * skin * light * 0.55
              + vec3(1.0, 0.34, 0.07) * exp(-pow((r - 0.14) / 0.055, 2.0)) * 3.2 + vec3(0.35, 0.17, 0.2) * skin * smoothstep(0.6, 1.0, r) * max(0.0, dot(p / max(far, 0.01), uHot) + 0.35);
            float beat = fract(uTime / 5.5), wave = beat * 1.35;
            lit += vec3(1.0, 0.7, 0.36) * exp(-pow((r - wave) / 0.055, 2.0)) * (1.0 - beat) * (0.25 + skin) * 1.7;
            lit *= 1.0 - 0.8 * uNear;
            float gone = exp(-d.x * ds * 30.0);
            col += clear * (1.0 - gone) * (lit + vec3(0.012, 0.004, 0.002)); clear *= gone;
          }
          // two jets along the axis, in knots that hurry away
          float aside = length(p.xz - vec2(sin(p.y * 4.0 - uTime * 1.6), cos(p.y * 3.3 - uTime * 1.3)) * 0.016 * abs(p.y)), wide = 0.012 + 0.04 * abs(p.y);
          if (aside < wide * 3.0 && abs(p.y) < 2.4) {
            float knot = noise(vec3(p.y * 7.0 - sign(p.y) * uTime * 3.4, p.x * 20.0, p.z * 20.0));
            col += clear * ds * vec3(0.34, 0.82, 1.0) * exp(-aside * aside / (wide * wide)) * (0.25 + 3.6 * knot * knot * knot) * smoothstep(0.06, 0.18, abs(p.y)) * smoothstep(2.4, 0.5, abs(p.y)) * 2.6 * uJets;
            float shot = pow(0.5 + 0.5 * sin(abs(p.y) * 6.5 - uTime * 7.0), 12.0);
            col += clear * ds * vec3(0.8, 0.95, 1.0) * exp(-aside * aside / (wide * wide * 0.35)) * shot * smoothstep(0.1, 0.3, abs(p.y)) * smoothstep(2.3, 1.0, abs(p.y)) * 5.0 * uJets;
          }
          float bowAt = length(vec2(length(p.xz) * 1.9, abs(p.y) - 1.85)) - 0.3;
          if (abs(bowAt) < 0.12 && abs(p.y) > 1.75) col += clear * ds * vec3(0.45, 0.8, 1.0) * exp(-pow(bowAt / 0.04, 2.0)) * (0.1 + 1.6 * noise(p * 14.0 - vec3(0.0, sign(p.y) * uTime * 5.0, 0.0))) * uJets * 0.8;
          // the front where the hard light strikes the gas, and the tail behind, away from the hot four
          float h = dot(p, uHot); vec3 beside = p - uHot * h; float lat = length(beside);
          float body = h > 0.0 ? far - 1.42 : lat - max(1.42 + h * 0.34, 0.12);
          if (body < 0.45 && h > -3.1) {
            float n = noise(beside * 2.6 + uHot * (h * 1.1 + uTime * 0.55) + 7.0) * 0.68 + noise(beside * 5.6 + uHot * (h * 2.0 + uTime * 0.9)) * 0.32, torn = film4(beside * 7.0 + uHot * (h * 2.2 + uTime * 1.3));
            body += (n - 0.5) * 0.34 * smoothstep(0.5, -1.2, h) + (torn - 0.5) * 0.1;
            float face = 0.05 + 0.95 * smoothstep(-0.55, 0.85, h / max(far, 0.01)), fade = smoothstep(-3.1, -0.6, h);
            float shell = exp(-pow(body / 0.07, 2.0)) * 1.5 + exp(-abs(body) * 7.0) * 0.45;
            vec3 glow = mix(vec3(1.0, 0.36, 0.4), vec3(1.0, 0.82, 0.62), exp(-pow(body / 0.07, 2.0)) * face);
            float thread = ridge(beside * 6.5 + uHot * (h * 1.3 + uTime * 0.8) + vec3(torn, n, torn) * 2.2);
            thread = thread * thread * thread * thread;
            col += clear * ds * glow * shell * face * fade * (0.06 + 1.1 * torn * torn + 2.6 * thread) * 0.4;
            // wisps of gas lifted off the disc and carried away
            if (body < 0.0 && h < 0.4) col += clear * ds * vec3(0.85, 0.34, 0.46) * smoothstep(0.54, 0.8, n * 0.6 + torn * 0.45) * smoothstep(0.0, -0.4, body) * smoothstep(0.4, -0.5, h) * fade * uWind * 1.5;
          }
          // the young planets: a bright knot each, with the gas that still falls on it
          if (uBorn > 0.01 && abs(p.y) < 0.2) {
            vec3 e1 = p - p1, e2 = p - p2; float a1 = dot(e1, e1), a2 = dot(e2, e2);
            col += clear * ds * uBorn * (1.0 - uNear) * (vec3(1.0, 0.7, 0.42) * exp(-a1 * 420.0) * 4.0 + vec3(1.0, 0.7, 0.5) * exp(-a2 * 500.0) * 3.0);
          }
          s += ds;
        }
        gl_FragColor = vec4(col * uShown, (1.0 - clear) * uShown);
      }`,
  }));
  mesh.scale.setScalar(size), mesh.renderOrder = 7, mesh.frustumCulled = false;
  // the sparks ride with the disc; the big one has the most of them
  mesh.add(sparks(steps > 70 ? (steps > 90 ? 14000 : 7000) : 2500, uniforms));
  const eye = new THREE.Vector3(), hot = new THREE.Vector3();
  return {
    mesh, uniforms,
    // once the camera stands: where the eye and the hot stars are, in the disc's own measure
    look(cam, hotAt, now) {
      mesh.updateMatrixWorld();
      uniforms.uTime.value = now;
      uniforms.uEye.value.copy(mesh.worldToLocal(eye.setFromMatrixPosition(cam.matrixWorld)));
      uniforms.uHot.value.copy(mesh.worldToLocal(hot.copy(hotAt))).normalize();
      mesh.visible = uniforms.uShown.value > 0.001;
    },
  };
}

// Marching through a disc costs much, so the discs are drawn small into a picture of their own and laid over the rest.
export function layer(renderer, scene, discs, scale) {
  const own = new THREE.Scene(), target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  for (const d of discs) own.add(d.mesh);
  const over = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uMap: { value: target.texture } }, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: "uniform sampler2D uMap; varying vec2 vUv; void main() { vec2 e = 0.6 / vec2(textureSize(uMap, 0)); gl_FragColor = 0.25 * (texture2D(uMap, vUv + e) + texture2D(uMap, vUv - e) + texture2D(uMap, vUv + vec2(e.x, -e.y)) + texture2D(uMap, vUv + vec2(-e.x, e.y)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
  }));
  over.frustumCulled = false, over.renderOrder = 7, scene.add(over);
  const size = new THREE.Vector2(), was = new THREE.Color();
  return {
    // once the camera stands: draw
    add: (...parts) => scene.add(...parts),
    draw(cam) {
      over.visible = discs.some((d) => d.mesh.visible);
      if (!over.visible) return;
      renderer.getDrawingBufferSize(size).multiplyScalar(scale).floor();
      for (const d of discs) d.uniforms.uHigh.value = size.y;
      if (size.x !== target.width || size.y !== target.height) target.setSize(Math.max(4, size.x), Math.max(4, size.y));
      const before = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(), clearing = renderer.autoClear;
      renderer.getClearColor(was);
      renderer.setRenderTarget(target), renderer.setClearColor(0x000000, 0), (renderer.autoClear = true);
      renderer.render(own, cam);
      renderer.setRenderTarget(before), renderer.setClearColor(was, alpha), (renderer.autoClear = clearing);
    },
    dispose() { target.dispose(), over.material.dispose(), over.geometry.dispose(); for (const d of discs) d.mesh.traverse((o) => (o.material?.dispose(), o.geometry?.dispose())); },
  };
}

// A planet that is still being born, close enough to see: a ball of rock that glows from its own birth, a little disc
// of its own, gas and dust streaming onto it, and lumps of rock that strike it in flashes. It circles in a gap of the
// great disc and lives in that disc's measure. A depiction: how this looks nobody has seen close up.
export function youngPlanet(disc, { orbit, speed, at, radius, globe, busy = false, lean = false }) {
  const group = new THREE.Group(), time = disc.uniforms.uTime, toStar = { value: new THREE.Vector3(1, 0, 0) };
  const uniforms = { uNoise: disc.uniforms.uNoise, uTime: time, uStar: toStar, uHigh: disc.uniforms.uHigh };
  const soft = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  // its ground is the young Earth of the opening film: the same rock and the same seas of lava, a globe lent by it
  const ball = globe.mesh;
  unmapped(ball.material);
  ball.material.transparent = true, ball.visible = true, ball.renderOrder = 9;
  const air = ball.children[0];
  Object.assign(air.material, soft), (air.renderOrder = 10);
  globe.u.uShow.value = 1;
  const whirl = new THREE.Mesh(new THREE.RingGeometry(1.35, 4.3, 160, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: "uniform vec3 uStar; varying vec3 vP; varying float vBack; void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vBack = pow(max(0.0, dot(normalize(w.xyz - cameraPosition), normalize(mat3(modelMatrix) * uStar))), 4.0); gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform float uTime; uniform vec3 uStar; varying vec3 vP; varying float vBack; ${FILM}
      ${SHADE}
      void main() {
        float r = length(vP.xz), turn = uTime * 0.35, c = cos(turn), sn = sin(turn);
        vec2 q = mat2(c, sn, -sn, c) * vP.xz;
        // ragged edges: the distance from the planet wanders a little from place to place
        float rr = r + (film4(vec3(q * 2.2, 4.0)) - 0.5) * 0.3;
        float lanes = smoothstep(0.4, 0.6, noise(vec3(rr * 5.5, 0.5, 7.0))) * 0.85 + smoothstep(0.35, 0.75, noise(vec3(rr * 17.0, 3.5, 1.0))) * 0.35;
        float clump = smoothstep(0.28, 0.78, film4(vec3(q * 3.4, rr * 2.0)));
        // grains, fading to their mean where they are finer than a dot of the picture
        float fine = clamp(1.0 - length(fwidth(q)) * 26.0, 0.0, 1.0), finer = clamp(1.0 - length(fwidth(q)) * 70.0, 0.0, 1.0);
        float grain = mix(0.5, noise(vec3(q * 26.0, 2.0)), fine), speck = mix(0.5, noise(vec3(q * 70.0, 9.0)), finer);
        float body = smoothstep(1.35, 1.65, rr) * smoothstep(4.3, 2.4, rr);
        float a = clamp(body * lanes * (0.25 + 1.3 * clump) * smoothstep(0.2, 0.8, grain * 0.6 + speck * 0.55) * 0.95, 0.0, 0.85);
        vec3 tone = mix(vec3(0.36, 0.235, 0.15), vec3(0.17, 0.11, 0.085), smoothstep(1.6, 3.6, r)) * (0.55 + 0.9 * speck);
        vec3 col = tone * (0.25 + 1.5 * shade(vP, uStar) * (0.6 + 2.0 * vBack)) + vec3(0.5, 0.15, 0.04) / (r * r * r);
        gl_FragColor = vec4(col * a, a);
      }`,
  }));
  group.add(ball, air, whirl, ...rubble(uniforms, (busy ? 1 : 0.45) * (lean ? 0.5 : 1), lean));
  let stones = [];
  if (busy) {
    // dust that falls in along two bent streams from the walls of the gap
    const count = 3600, own = new Float32Array(count * 4), g = new THREE.BufferGeometry();
    let k = 11;
    const random = () => (k = (k * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < count * 4; i++) own[i] = random();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3)), g.setAttribute("aOwn", new THREE.BufferAttribute(own, 4));
    const streams = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms, ...soft,
      vertexShader: `uniform float uTime, uHigh; attribute vec4 aOwn; varying vec3 vC;
        void main() {
          float f = fract(aOwn.x + uTime * (0.11 + 0.05 * aOwn.z)), r = mix(9.0, 1.1, pow(f, 0.8));
          float a = step(0.5, aOwn.y) * 3.1416 + 2.4 * log(9.0 / r) + uTime * 0.12 + (fract(aOwn.y * 31.0) - 0.5) * (1.1 - f);
          vec3 p = vec3(cos(a) * r, (aOwn.w - 0.5) * 0.55 * r * (1.0 - f * 0.5), sin(a) * r) + vec3(sin(aOwn.z * 90.0), sin(aOwn.w * 70.0), sin(aOwn.x * 80.0)) * 0.22 * (1.0 - f);
          vec4 v = modelViewMatrix * vec4(p, 1.0);
          float px = (0.01 + 0.04 * pow(fract(aOwn.z * 17.0), 3.0)) * length(modelMatrix[0].xyz) * projectionMatrix[1][1] * uHigh * 0.5 / max(-v.z, 0.001);
          gl_PointSize = clamp(px * 2.0, 1.0, 6.0);
          vC = mix(vec3(0.5, 0.2, 0.12), vec3(1.0, 0.68, 0.36), f) * smoothstep(0.0, 0.2, f) * (0.08 + 0.3 * f * f) * clamp(px, 0.2, 1.0);
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: "varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(vC * exp(-d * d * 4.0), 0.0); }",
    }));
    streams.frustumCulled = false, streams.renderOrder = 11;
    group.add(streams);
    // the lumps that strike it
    const shape = new THREE.IcosahedronGeometry(1, 2), p = shape.attributes.position;
    for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j), q = 0.75 + 0.45 * Math.abs(Math.sin(x * 5.1 + y * 3.3) * Math.cos(z * 4.7 - x * 2.2)); p.setXYZ(j, x * q, y * q * 0.8, z * q); }
    shape.computeVertexNormals();
    const stone = new THREE.ShaderMaterial({
      uniforms: { uStar: toStar }, transparent: true,
      vertexShader: "varying vec3 vV, vO; void main() { vV = (modelViewMatrix * vec4(position, 1.0)).xyz; vO = position; gl_Position = projectionMatrix * vec4(vV, 1.0); }",
      fragmentShader: "uniform vec3 uStar; varying vec3 vV, vO; void main() { vec3 n = normalize(cross(dFdx(vV), dFdy(vV))), s = normalize((viewMatrix * vec4(uStar, 0.0)).xyz); gl_FragColor = vec4(vec3(0.16, 0.09, 0.06) * (0.45 + 5.0 * max(0.0, dot(n, s))) * (0.75 + 0.35 * sin(vO.x * 9.0) * sin(vO.z * 11.0)), 1.0); }",
    });
    stones = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(shape, stone); m.scale.setScalar(0.09 + 0.035 * (i % 3)); group.add(m); return m; });
  }
  whirl.renderOrder = 10;
  group.traverse((o) => (o.frustumCulled = false));
  disc.mesh.add(group);
  const last = new THREE.Vector3(1, 0, 0), dir = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return {
    group, globe,
    phase: (t) => at + t * speed,
    // where it stands at a moment, in the disc's measure
    place(t, out) { const a = at + t * speed; return out.set(Math.cos(a) * orbit, 0, Math.sin(a) * orbit); },
    step(t, shown) {
      this.place(t, group.position);
      group.scale.setScalar(Math.max(0.001, radius * shown)), group.visible = shown > 0.01;
      toStar.value.copy(group.position).negate().normalize();
      let age = 9;
      stones.forEach((m, i) => {
        const turn = t / 2.6 + i / 5, f = turn - Math.floor(turn), n = Math.floor(turn) * 5 + i;
        // each comes from the side of the gap, mostly from above the plane
        const a = n * 2.39996, y = -0.2 + ((n * 0.618) % 1) * 0.9;
        dir.set(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
        const flying = f < 0.8;
        m.visible = flying;
        if (flying) {
          const rest = 1 - f / 0.8;
          side.crossVectors(dir, up).normalize();
          m.position.copy(dir).multiplyScalar(1.02 + rest * rest * 3.5 + rest * 1.2).addScaledVector(side, rest * rest * 1.8);
          m.rotation.set(t * 3 + n, t * 2 + n * 2, n);
        }
        if (!flying && (f - 0.8) * 2.6 < age) (age = (f - 0.8) * 2.6), last.copy(dir);
      });
      ball.updateWorldMatrix(true, false);
      globe.u.uTime.value = t, ball.rotation.y = t * 0.06;
      // where the last lump struck, in the world's measure
      globe.u.uHit.value.copy(last).transformDirection(disc.mesh.matrixWorld);
      globe.u.uWound.value = 0.14 * Math.exp(-age * 4.0), globe.u.uWave.value = 0;
    },
  };
}

// the shaders of the opening film write what the screen shows; here they are drawn into light that is developed afterwards
function unmapped(material) {
  material.fragmentShader = material.fragmentShader.replace(/col = \(col\*\(2\.51\*col\+0\.03\)\)[^\n]*\n\s*gl_FragColor = vec4\(pow\(clamp\(col,0\.0,1\.0\), vec3\(1\.0\/2\.2\)\), 1\.0\);/, "gl_FragColor = vec4(col, 1.0);");
  material.needsUpdate = true;
}

// The young Sun of the opening film as the star in the middle: boiling, with its corona, arches and outbursts.
export function youngStar(disc, radius, phone) {
  let k = 23;
  const T = { value: 0 }, form = { value: 1 };
  const sun = makeSun(() => (k = (k * 16807) % 2147483647) / 2147483647, disc.uniforms.uNoise, phone, radius, T, form);
  sun.group.children.forEach((o, i) => {
    const m = o.material;
    // (its colours are meant for the screen: brought back into light here; and it leaves what lies behind it covered only where it is solid)
    m.fragmentShader = m.fragmentShader.replace(/\}\s*$/, "gl_FragColor.rgb = pow(max(gl_FragColor.rgb, vec3(0.0)), vec3(2.2)) * 1.7; }");
    if (i) Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    m.transparent = true, o.renderOrder = i ? 9 : 8;
  });
  return {
    group: sun.group,
    step(t, high, at, shown) {
      T.value = t, sun.group.position.copy(at), sun.group.visible = shown > 0.01;
      sun.update(high, Math.max(0.001, shown));
    },
  };
}

// The great blow of the opening film, on the planet we visit: a second young world comes in, strikes, and fire, smoke
// and rubble fly. Such a blow is thought to have made our Moon.
export function greatBlow(disc, planet, globe, phone) {
  const trash = [];
  const debris = makeDebris(phone, (x) => (trash.push(x), x));
  debris.mesh.material.fragmentShader = debris.mesh.material.fragmentShader.replace("vec3 col = rock*(0.25 + 2.6*sun)", "vec3 col = rock*(0.5 + 3.5*sun)");
  unmapped(debris.mesh.material);
  debris.mesh.material.transparent = true, debris.mesh.renderOrder = 11;
  debris.mesh.geometry.scale(2.4, 2.4, 2.4);
  const burst = makeBurst(phone ? { fire: 60, smoke: 45, sparks: 130, long: 5 } : { fire: 100, smoke: 70, sparks: 260, long: 5 }, 29);
  burst.points.renderOrder = 13;
  // (its smoke is dark rock dust, not cloud)
  burst.points.material.fragmentShader = burst.points.material.fragmentShader.replace("vec3 col = mix(vec3(0.085,0.065,0.058), vec3(0.46,0.35,0.28), light);", "vec3 col = mix(vec3(0.02,0.012,0.01), vec3(0.17,0.09,0.055), light);");
  const other = globe.mesh;
  unmapped(other.material);
  other.material.transparent = true, other.renderOrder = 9;
  Object.assign(other.children[0].material, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const n = 128, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), v = Math.max(0, 1 - d);
    data.set([255, 200 + 55 * v, 140 + 115 * v * v, 255 * (v * v * v * 0.8 + Math.exp(-d * d * 40) * 0.2)], (y * n + x) * 4);
  }
  const map = new THREE.DataTexture(data, n, n);
  map.magFilter = THREE.LinearFilter, map.needsUpdate = true;
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  flash.renderOrder = 14, other.visible = flash.visible = false;
  const local = new THREE.Vector3(), dir = new THREE.Vector3(), centre = new THREE.Vector3(), hit = new THREE.Vector3(), scale = new THREE.Vector3();
  return {
    parts: [debris.mesh, burst.points, other, flash],
    // t: story time; at: when the blow falls; sun: where the star is; high: height of the picture
    step(t, at, sun, high) {
      const since = t - at, phase = planet.phase(at);
      // from behind, above and outside, as the camera sees it then
      local.set(0.45 * Math.sin(phase) + 0.5 * Math.cos(phase), 0.72, -0.45 * Math.cos(phase) + 0.5 * Math.sin(phase)).normalize();
      dir.copy(local).transformDirection(disc.mesh.matrixWorld);
      planet.group.updateWorldMatrix(true, false);
      planet.group.getWorldPosition(centre);
      const R = planet.group.getWorldScale(scale).x, r = 0.48 * R;
      const coming = since > -6 && since < 0.55;
      // later the rubble has gathered into a moon that goes round it
      const moon = since > 3.5;
      other.visible = (coming || moon) && planet.group.visible;
      if (other.visible && moon) {
        const grown = THREE.MathUtils.smoothstep(since, 3.5, 9), turn = (since - 3.5) * 0.11;
        local.set(Math.sin(phase) * Math.cos(turn) + Math.cos(phase) * Math.sin(turn), 0.62, -Math.cos(phase) * Math.cos(turn) + Math.sin(phase) * Math.sin(turn)).normalize().transformDirection(disc.mesh.matrixWorld);
        other.position.copy(centre).addScaledVector(local, R * 2.15);
        globe.u.uFill.value.copy(local).negate().add(dir).normalize();
        other.scale.setScalar(R * (0.08 + 0.3 * grown));
        other.rotation.set(0, t * 0.1, 0);
        globe.u.uShow.value = 1, globe.u.uTime.value = t, globe.u.uSun.value.copy(sun), (globe.u.uWound.value = 0);
      } else if (other.visible) {
        const way = THREE.MathUtils.clamp(-since / 6, 0, 1), deep = THREE.MathUtils.clamp(since / 0.55, 0, 1);
        other.position.copy(centre).addScaledVector(dir, R + r * 0.8 + R * 5.5 * way * (0.35 + 0.65 * way) - deep * (R * 0.55));
        other.scale.setScalar(r * (1 - deep * 0.6));
        other.rotation.set(t * 0.5, t * 0.3, 0);
        globe.u.uShow.value = 1, globe.u.uTime.value = t, globe.u.uSun.value.copy(sun);
        globe.u.uHit.value.copy(dir).negate(), (globe.u.uWound.value = since > 0 ? 1 : 0);
      }
      hit.copy(centre).addScaledVector(dir, R * 1.02);
      burst.update(since, hit, R * 1.7, dir, high);
      debris.update(t, since, centre, R, dir, sun, planet.group.visible);
      flash.visible = since > 0 && since < 3 && planet.group.visible;
      if (flash.visible) {
        flash.position.copy(hit);
        flash.scale.setScalar(R * (2 + 8 * (1 - Math.exp(-since * 3))));
        flash.material.opacity = Math.exp(-since * 3.2);
      }
      if (since > 0) {
        const u = planet.globe.u;
        u.uHit.value.copy(dir), (u.uWound.value = 0.45 + 0.75 * Math.exp(-since * 0.5)), (u.uWave.value = since * 0.8);
      }
    },
    dispose() { trash.forEach((x) => x.dispose()), burst.dispose(), map.dispose(), flash.material.dispose(); },
  };
}

// whether a place (in planet radii) lies in the planet's shadow
const SHADE = `float shade(vec3 p, vec3 sun) { float along = dot(p, sun); return along > 0.0 ? 1.0 : 0.06 + 0.94 * smoothstep(0.85, 1.25, length(p - sun * along)); }`;

// What circles a world that is still gathering: thousands of broken rocks, few large and very many small, each on its
// own path (faster further in), lit by the star, dark in the planet's shadow, warmed by its glow close in; and between
// them fine dust, which shines most when the star stands behind it.
function rubble(uniforms, share, lean) {
  let k = 41;
  const random = () => (k = (k * 16807) % 2147483647) / 2147483647;
  // (the rocks gather in lanes, with thinner lanes between)
  const lane = () => {
    for (;;) {
      const r = 1.45 + 2.6 * random();
      if (random() < 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(r * 9.0) * Math.sin(r * 3.7 + 1.0), 2)) return r;
    }
  };
  const fill = (count, far) => {
    const own = new Float32Array(count * 4), more = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const stray = random() < 0.12;
      const r = stray ? 1.3 + far * random() : lane();
      own.set([r, random() * 6.2832, (random() + random() + random() - 1.5) * (stray ? 0.7 : 0.11), random()], i * 4);
      more.set([random(), random(), random(), random()], i * 4);
    }
    return [own, more];
  };
  // (a lumpy body: the same push for the same point, so that no seam opens)
  const shape = (detail, seed) => {
    const base = new THREE.IcosahedronGeometry(1, detail), p = base.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const q = 1 + 0.34 * Math.sin(x * 2.3 + seed) * Math.sin(y * 2.9 + seed * 2.0) + 0.24 * Math.sin(z * 4.1 - x * 3.3 + seed) + 0.05 * Math.sin(y * 7.7 + z * 6.1) * Math.sin(x * 8.3 + seed);
      // broken faces: cut flat where it would reach beyond a few planes, as a split stone is
      let k = q;
      for (let c = 1; c <= 5; c++) {
        const a = seed * c * 2.4, b = seed * c * 1.3 + c, dot = x * Math.cos(a) * Math.cos(b) + y * Math.sin(b) + z * Math.sin(a) * Math.cos(b);
        if (dot * k > 0.78) k = 0.78 / dot;
      }
      p.setXYZ(i, x * k, y * k * 0.7, z * k * 0.88);
    }
    return p;
  };
  const PATH = `float a = aOwn.y - uTime * 0.9 / pow(aOwn.x, 1.5); vec3 at = vec3(cos(a) * aOwn.x, aOwn.z, sin(a) * aOwn.x);`;
  const rock = new THREE.ShaderMaterial({
    uniforms, transparent: true,
    vertexShader: `uniform float uTime; uniform vec3 uStar; attribute vec4 aOwn, aMore; varying vec3 vV, vO, vSun, vPlanet, vTone; varying mat3 vM; varying float vShade, vWarm, vSeed; ${SHADE}
      void main() {
        ${PATH}
        float size = 0.007 + 0.016 * aOwn.w * aOwn.w + 0.08 * pow(aOwn.w, 24.0);
        float turn = aMore.x * 6.28 + uTime * (aMore.y - 0.5) * 2.2, c = cos(turn), s = sin(turn);
        vec3 stretch = 0.65 + 0.75 * aMore.yzw;
        mat3 spin = mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c) * mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c);
        vec4 v = modelViewMatrix * vec4(at + spin * (position * stretch) * size, 1.0);
        mat3 view = mat3(modelViewMatrix);
        view[0] = normalize(view[0]), view[1] = normalize(view[1]), view[2] = normalize(view[2]);
        vM = view * spin;
        vV = v.xyz, vO = position * stretch, vSeed = aMore.x * 37.0;
        vSun = normalize(view * uStar), vPlanet = normalize((modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz - v.xyz);
        vTone = mix(vec3(0.085, 0.066, 0.056), vec3(0.27, 0.2, 0.15), aMore.z) * (0.7 + 0.6 * aMore.w);
        vShade = shade(at, uStar), vWarm = 1.0 / (aOwn.x * aOwn.x);
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: `varying vec3 vV, vO, vSun, vPlanet, vTone; varying mat3 vM; varying float vShade, vWarm, vSeed; ${FILM}
      // the skin of the stone: swellings, broken ledges and craters with raised rims
      float skin(vec3 p) {
        float n = noise(p * 2.2) * 0.55 + noise(p * 5.3 + 3.0) * 0.28 + abs(noise(p * 11.0 + 7.0) - 0.5) * 0.34;
        float d = noise(p * 3.1 + 21.0);
        return n - smoothstep(0.66, 0.84, d) * 0.5 + smoothstep(0.58, 0.66, d) * smoothstep(0.74, 0.66, d) * 0.22;
      }
      void main() {
        vec3 p = vO * 1.5 + vSeed;
        float h = skin(p);
        vec3 slope = vec3(skin(p + vec3(0.05, 0.0, 0.0)) - h, skin(p + vec3(0.0, 0.05, 0.0)) - h, skin(p + vec3(0.0, 0.0, 0.05)) - h) / 0.05;
        vec3 flatN = normalize(cross(dFdx(vV), dFdy(vV)));
        vec3 n = normalize(mix(normalize(vM * normalize(vO)), flatN, 0.72) - vM * slope * 0.3);
        float cavity = 0.35 + 0.8 * smoothstep(0.12, 0.75, h);
        float day = max(0.0, dot(n, vSun)) * smoothstep(-0.25, 0.3, dot(flatN, vSun)) * vShade;
        float speck = noise(p * 24.0);
        vec3 col = vTone * (0.7 + 0.6 * speck) * cavity * (vec3(5.2, 4.1, 3.1) * day + vec3(0.07, 0.06, 0.075));
        col += vec3(1.0, 0.3, 0.06) * max(0.0, dot(n, vPlanet)) * vWarm * 0.3 * cavity;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const [own, more] = fill(Math.round(3400 * share), 3.5);
  // the few large ones get the fine shape, the many small ones a simple one
  const lots = [[], [], []];
  for (let i = 0; i < own.length / 4; i++) lots[own[i * 4 + 3] > 0.9 ? i % 2 : 2].push(i);
  const stones = lots.map((list, k) => {
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute("position", shape(k < 2 ? (lean ? 2 : 3) : lean ? 0 : 1, 1.7 + k * 2.9));
    const take = (from) => new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((i) => [...from.subarray(i * 4, i * 4 + 4)])), 4);
    geo.setAttribute("aOwn", take(own)), geo.setAttribute("aMore", take(more)), (geo.instanceCount = list.length);
    const mesh = new THREE.Mesh(geo, rock);
    mesh.renderOrder = 10;
    return mesh;
  });
  const dust = new THREE.BufferGeometry(), count = Math.round(16000 * share);
  const [d1, d2] = fill(count, 4.5);
  dust.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  dust.setAttribute("aOwn", new THREE.BufferAttribute(d1, 4)), dust.setAttribute("aMore", new THREE.BufferAttribute(d2, 4));
  const grains = new THREE.Points(dust, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: `uniform float uTime, uHigh; uniform vec3 uStar; attribute vec4 aOwn, aMore; varying vec3 vC; ${SHADE}
      void main() {
        ${PATH}
        at += (aMore.xyz - 0.5) * vec3(0.16, 0.1, 0.16);
        vec4 w = modelMatrix * vec4(at, 1.0), v = viewMatrix * w;
        float back = pow(max(0.0, dot(normalize(w.xyz - cameraPosition), normalize(mat3(modelMatrix) * uStar))), 4.0);
        float px = 0.006 * length(modelMatrix[0].xyz) * projectionMatrix[1][1] * uHigh * 0.5 / max(-v.z, 0.001);
        gl_PointSize = clamp(px * (1.0 + 1.5 * aMore.w), 1.0, 3.0);
        vC = vec3(0.6, 0.43, 0.29) * (0.05 + 0.22 * aOwn.w * aOwn.w + 0.6 * back) * shade(at, uStar) * clamp(px * 1.5, 0.15, 1.0);
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: "varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(vC * (1.0 - d * d), 0.0); }",
  }));
  grains.renderOrder = 12;
  return [...stones, grains];
}
