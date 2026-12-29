// A great fireball: a white-hot streak that flickers and sheds glowing crumbs, bursts at its end,
// and leaves a thin train of glowing air that the high winds slowly twist.
import * as THREE from "three";
import { V, rand, noise } from "./kit.js";
import { flare } from "./film.js";

const N = 96, FLIES = 1.5, HANGS = 9;

export function bolide(scene, path, seed) {
  const random = rand(seed);
  // a ribbon along the whole path; how wide it is and where it has drifted is reckoned every frame
  const at = new Float32Array((N + 1) * 6), uv = new Float32Array((N + 1) * 4), wide = new Float32Array((N + 1) * 2), index = [];
  for (let i = 0; i <= N; i++) {
    uv.set([i / N, -1, i / N, 1], i * 4);
    if (i < N) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.BufferAttribute(at, 3)), shape.setAttribute("uv", new THREE.BufferAttribute(uv, 2)), shape.setAttribute("aWide", new THREE.BufferAttribute(wide, 1)), shape.setIndex(index);
  const uniforms = { uHead: { value: 0 }, uAge: { value: 0 }, uSeed: { value: seed % 17 } };
  const ribbon = new THREE.Mesh(shape, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: "attribute float aWide; varying vec2 vUv; varying float vWide; void main() { vUv = uv; vWide = aWide; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0); }",
    fragmentShader: `uniform float uHead, uAge, uSeed; varying vec2 vUv; varying float vWide;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float k = vUv.x, off = vUv.y * vWide; // (distance from the middle line, in the sky's own units)
        float own = uAge - k * ${FLIES.toFixed(1)}, back = uHead - k;
        if (back < 0.0 || own < 0.0) discard;
        // the fire itself: a needle of light, swelling towards its front
        float burning = 1.0 - step(${(FLIES + 0.12).toFixed(2)}, uAge);
        float body = pow(max(0.0, 1.0 - back / 0.3), 2.2) * burning * (0.82 + 0.18 * noise(vec2(k * 90.0, uAge * 26.0)));
        float core = exp(-off * off / 7.0), sheath = exp(-off * off / 60.0);
        vec3 fire = (vec3(1.0, 0.98, 0.93) * core * 3.4 + mix(vec3(1.0, 0.45, 0.2), vec3(0.3, 1.0, 0.72), smoothstep(0.0, 0.7, body)) * sheath * 1.1) * body;
        // the train: two thin frayed strands, green at first, then pale and grey
        float fray = noise(vec2(k * 34.0 + uSeed, own * 0.55)), fine = noise(vec2(k * 120.0, off * 0.5 + uSeed));
        float across = off / max(1.0, vWide * 0.3);
        float strands = exp(-pow((across - (fray - 0.5) * 1.3) * 2.3, 2.0)) + 0.6 * exp(-pow((across + (noise(vec2(k * 21.0, own * 0.4 + 5.0)) - 0.5) * 1.6) * 3.6, 2.0));
        float left_ = smoothstep(0.02, 0.3, own) * exp(-own * 0.42) * (1.0 - smoothstep(${(HANGS * 0.7).toFixed(1)}, ${HANGS.toFixed(1)}, own));
        vec3 train = mix(vec3(0.3, 0.95, 0.66), vec3(0.42, 0.52, 0.66), smoothstep(0.2, 3.0, own)) * strands * left_ * (0.25 + 0.75 * fray) * (0.6 + 0.4 * fine) * 0.42;
        train *= smoothstep(0.0, 0.14, k) * (1.0 - smoothstep(0.55, 1.0, abs(vUv.y)));
        gl_FragColor = vec4(fire + train, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  // crumbs that break off and fall behind
  const n = 90, spot = new Float32Array(n * 3), glow = new Float32Array(n * 3);
  const crumbs = Array.from({ length: n }, (_, i) => {
    const late = i >= 55; // (the last ones are thrown out by the burst)
    return { k: late ? 0.84 + random() * 0.14 : 0.12 + random() * 0.72, way: V(random() - 0.5, random() - 0.65, random() - 0.5).multiplyScalar(late ? 46 : 14), life: 0.25 + random() * (late ? 0.9 : 0.55), power: 0.35 + random() * 0.65 };
  });
  const dust = new THREE.BufferGeometry();
  dust.setAttribute("position", new THREE.BufferAttribute(spot, 3)), dust.setAttribute("color", new THREE.BufferAttribute(glow, 3));
  const sparks = new THREE.Points(dust, new THREE.PointsMaterial({ size: 2.6, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  const head = flare(1, 0xdcffee, 5);
  for (const o of [ribbon, sparks, head]) o.frustumCulled = false, (o.renderOrder = 4), scene.add(o);

  const p = V(0, 0, 0), ahead = V(0, 0, 0), side = V(0, 0, 0), q = V(0, 0, 0);
  return {
    head,
    // returns how strongly it lights up the land
    move(age, now) {
      const u = age / FLIES, k = Math.min(1, Math.max(0, u)), flying = u > 0 && u < 1.04;
      ribbon.visible = sparks.visible = age > 0 && age < HANGS + FLIES;
      const burst = Math.exp(-(((u - 0.9) / 0.045) ** 2));
      const power = flying ? Math.sin(Math.min(1, u * 0.96) * Math.PI * 0.5) * (0.62 + 0.14 * Math.sin(now * 57) + 0.1 * Math.sin(now * 131)) * (1 - Math.max(0, u - 0.96) * 12) + burst * 1.5 : 0;
      head.visible = power > 0.01;
      head.position.copy(path(k)), head.scale.setScalar(35 + Math.max(0, power) * 120 + burst * 190);
      if (!ribbon.visible) return 0;
      uniforms.uHead.value = k, uniforms.uAge.value = age;
      for (let i = 0; i <= N; i++) {
        const w = i / N, own = Math.max(0, age - w * FLIES);
        p.copy(path(w)), ahead.copy(path(Math.min(1.01, w + 0.01))).sub(p), side.copy(p).cross(ahead).normalize();
        // the winds up there push the train into slow bends
        p.addScaledVector(side, ((noise(w * 7 + seed, own * 0.16) - 0.5) * 7 + (noise(w * 23, own * 0.3 + seed) - 0.5) * 2) * Math.min(own, 6));
        const half = 15 + own * 3.4;
        for (let s = 0; s < 2; s++) q.copy(p).addScaledVector(side, s ? half : -half), at.set([q.x, q.y, q.z], i * 6 + s * 3), (wide[i * 2 + s] = half);
      }
      shape.attributes.position.needsUpdate = shape.attributes.aWide.needsUpdate = true;
      crumbs.forEach((c, i) => {
        const since = age - c.k * FLIES, left = since > 0 && since < c.life ? (1 - since / c.life) ** 2 * c.power * (0.7 + 0.3 * Math.sin(now * 40 + i * 9)) : 0;
        p.copy(path(c.k)).addScaledVector(c.way, Math.max(0, since)), (p.y -= since * since * 6);
        spot.set([p.x, p.y, p.z], i * 3), glow.set([left * 1.7, left * (0.75 + left * 0.7), left * 0.55], i * 3);
      });
      dust.attributes.position.needsUpdate = dust.attributes.color.needsUpdate = true;
      return Math.max(0, power);
    },
    place(cam) { sparks.position.copy(cam.position); },
  };
}
