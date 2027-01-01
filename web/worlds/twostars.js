// Before the outburst of V838 Monocerotis: we hang low over a huge hot blue star. A small star rises behind its
// horizon, trailing a river of fire, comes slowly over us and sinks into it like a sun into the sea. The fire spreads,
// the star swells, a breath of dark, and then the flash. That the two merged is the leading explanation, not proven.
import * as THREE from "three";
import { V } from "./kit.js";
import { rays, flare, ease } from "./film.js";
import { FILM, filmNoise } from "./sunfire.js";

const R = 4, SMALL = 0.44;
// the plane of the orbit: over the top (TOP) and towards us (FORE)
const TOP = V(0.1, 0.97, 0.2).normalize(), FORE = V(0.24, 0, 0.97).addScaledVector(TOP, -V(0.24, 0, 0.97).dot(TOP)).normalize(), SIDE = V(0, 0, 0).crossVectors(TOP, FORE);
const vec = (v) => `vec3(${v.x.toFixed(5)}, ${v.y.toFixed(5)}, ${v.z.toFixed(5)})`;

// where the small star breaks into the large one the gas goes up in single blows, one after the other:
// seconds after the first touch, how far off the point of contact and to which side (radians), size, how long it lasts
export const BLOWS = [[-1.9, 0.0, 0.0, 1.15, 4.6], [-0.3, 0.16, 0.5, 0.4, 2.8], [0.4, 0.17, 4.0, 0.46, 3.0], [1.0, 0.2, 2.2, 0.38, 2.8], [1.9, 0.08, 3.1, 0.6, 4.0], [2.8, 0.27, 1.2, 0.42, 3.0], [3.5, 0.25, 4.6, 0.46, 3.2]];
const angle = (x) => THREE.MathUtils.degToRad(-50 + 64 * x + 27 * x * x), course = (to, psi) => to.copy(TOP).multiplyScalar(Math.cos(psi)).addScaledVector(FORE, Math.sin(psi));

export function twoStars(renderer, scene, phone) {
  const group = new THREE.Group(), time = { value: 0 }, map = { value: filmNoise() };
  const surface = (fine, glow, colours) => {
    const uniforms = {
      uTime: time, uNoise: map, uFine: { value: fine }, uGlow: { value: glow }, uRimmed: { value: fine === 1 ? 1 : 0 }, uDim: { value: 1 }, uTide: { value: 0 }, uFront: { value: -9 }, uHeat: { value: 0 }, uContact: { value: V(0, 1, 0) },
      uLamp: { value: V(0, 9, 0) }, uLampOn: { value: 0 }, uDeep: { value: V(...colours[0]) }, uMid: { value: V(...colours[1]) }, uHot: { value: V(...colours[2]) },
    };
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, phone ? 160 : 256, phone ? 110 : 180), new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `uniform float uTime, uTide; uniform vec3 uContact; varying vec3 vP, vN, vW; ${FILM}
        void main() {
          vP = normalize(position);
          float d = 1.0 - dot(vP, uContact), lift = exp(-d * 26.0) * uTide;
          vec4 w = modelMatrix * vec4(vP * (1.0 + lift + (film4(vP * 3.0 + uTime * 0.05) - 0.5) * 0.012), 1.0);
          vW = w.xyz; vN = normalize(mat3(modelMatrix) * vP);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `uniform float uTime, uFine, uGlow, uRimmed, uDim, uFront, uHeat, uLampOn; uniform vec3 uContact, uLamp, uDeep, uMid, uHot; varying vec3 vP, vN, vW; ${FILM}
        void main() {
          vec3 P = normalize(vP), N = normalize(vN), eye = normalize(cameraPosition - vW);
          float face = max(dot(N, eye), 0.0), T = uTime, c = cos(T * 0.012), s = sin(T * 0.012);
          vec3 q = vec3(c * P.x + s * P.z, P.y, c * P.z - s * P.x) * uFine;
          vec3 w1 = vec3(noise(q * 2.6), noise(q * 2.6 + 7.0), noise(q * 2.6 + 13.0)) - 0.5;
          vec3 w2 = vec3(noise(q * 9.0 + w1 * 4.0 + T * 0.05), noise(q * 9.0 + 5.0), noise(q * 9.0 + 11.0 - T * 0.05)) - 0.5;
          // wide weather, swept threads of gas, and boiling grain down to the finest
          float wide = film5(q * 3.4 + w1 * 2.6), sweep = film4(q * 12.0 + w1 * 9.0 + w2 * 2.2 + T * 0.04);
          float thread = pow(ridge(q * 17.0 + w1 * 14.0 + w2 * 4.0), 3.0) * 0.6 + pow(ridge(q * 41.0 + w1 * 20.0 + w2 * 9.0 + T * 0.1), 3.0) * 0.4;
          float grain = film4(q * 58.0 + w2 * 5.0 + vec3(0.0, T * 0.35, 0.0)), dust = noise(q * 190.0 + T * 0.8);
          float tone = 0.34 + (wide - 0.48) * 0.62 + (sweep - 0.48) * 0.5 + (thread - 0.26) * 0.62 + ((grain - 0.48) * 0.95 + (dust - 0.5) * 0.3) * smoothstep(0.05, 0.4, face);
          float pit = smoothstep(0.6, 0.72, film4(q * 4.6 + 9.0 + w1)); tone -= pit * 0.2;
          tone = clamp(tone, -0.12, 1.15);
          // the fire that spreads from where the small star went in: a ragged front, no ring
          float away = acos(clamp(dot(P, uContact), -1.0, 1.0)), edge = away + (film4(P.yzx * 3.3 + P.zxy * 2.1 + w1 * 2.2 + 3.0) - 0.5) * 1.1 + (sweep - 0.5) * 0.4 + (thread - 0.3) * 0.12;
          float burnt = smoothstep(uFront, uFront - 0.45, edge), lip = burnt * smoothstep(uFront - 0.75, uFront - 0.1, edge);
          vec3 deep = mix(uDeep, vec3(0.07, 0.003, 0.0), burnt), mid = mix(uMid, vec3(0.6, 0.07, 0.006), burnt), hot = mix(uHot, vec3(1.5, 0.6, 0.12), burnt);
          vec3 col = mix(deep, mid, smoothstep(-0.12, 0.62, tone)); col = mix(col, hot, 0.85 * pow(smoothstep(0.42, 1.12, tone), 1.7));
          col += vec3(1.2, 0.5, 0.13) * lip * uHeat * (0.05 + tone * tone * 1.7);
          col *= uGlow * mix(0.22 + 0.85 * pow(face, 0.7), 0.27 + 1.35 * pow(1.0 - face, 1.25), uRimmed * (1.0 - 0.5 * burnt));
          col += mid * pow(1.0 - face, 3.0) * 1.5;
          // the small star shines down on the large one
          vec3 to = uLamp - vW; float near = dot(to, to), lamp = max(dot(N, to / sqrt(near)), 0.0) / (near + 0.12) * uLampOn;
          col += vec3(1.0, 0.36, 0.08) * min(lamp, 3.0) * (0.12 + tone * tone * 2.4) * 1.5;
          gl_FragColor = vec4(col * uDim, 1.0);
          #include <colorspace_fragment>
        }`,
    }));
    mesh.frustumCulled = false;
    group.add(mesh);
    return { mesh, uniforms };
  };
  const big = surface(1, 0.8, [[0.004, 0.012, 0.05], [0.045, 0.135, 0.42], [0.62, 0.84, 1.35]]);
  const small = surface(0.3, 1.25, [[1.1, 0.3, 0.03], [2.1, 1.0, 0.28], [2.8, 2.2, 1.4]]);

  // the burning air above the rim: a sheet through the middle of the star that always faces us
  const crown = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.ShaderMaterial({
    uniforms: { uTime: time, uNoise: map, uDim: { value: 1 }, uTurnRed: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 vU; void main() { vU = (uv - 0.5) * 4.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uTime, uDim, uTurnRed; varying vec2 vU; ${FILM}
      void main() {
        float r = length(vU); if (r < 0.985 || r > 2.0) discard;
        float o = max(r - 0.997, 0.0); vec2 d = vU / r;
        float lean = (noise(vec3(d * 9.0, 3.0)) - 0.5) * o * 5.0; d = vec2(d.x * cos(lean) - d.y * sin(lean), d.x * sin(lean) + d.y * cos(lean));
        float hair = noise(vec3(d * 90.0, o * 9.0 - uTime * 0.12)) * 0.6 + noise(vec3(d * 210.0, o * 16.0 - uTime * 0.2)) * 0.4, tall = film4(vec3(d * 6.0, uTime * 0.05));
        float a = exp(-o / 0.006) * 0.9 + exp(-o / (0.008 + 0.04 * tall * hair)) * hair * 0.8 + exp(-o / 0.05) * 0.2 + exp(-o / 0.3) * 0.085 * (0.5 + tall);
        a *= smoothstep(0.985, 0.999, r) * smoothstep(2.0, 1.3, r);
        gl_FragColor = vec4(mix(vec3(0.3, 0.52, 1.25), vec3(1.3, 0.42, 0.1), uTurnRed) * a * uDim, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  crown.frustumCulled = false;
  const halo = flare(1, 0xffa050, 3);
  group.add(crown, halo);
  scene.add(group);

  // the gas, a true cloud: the river of fire behind the small star, and the flames at the end
  const n = phone ? 44 : 78, thin = phone ? "0.075" : "0.045";
  const gas = rays(renderer, scene, `uniform float uOn, uDim, uPsi, uFar, uLen, uBig, uSmallR, uFront, uHeat; uniform vec3 uSmall, uContact; uniform vec4 uBlow[${BLOWS.length}], uBlowUp[${BLOWS.length}];
    float hit(vec3 o, vec3 way, vec3 at, float r) { vec3 g = o - at; float b = dot(g, way), h = b * b - dot(g, g) + r * r; return h > 0.0 && -b - sqrt(h) > 0.0 ? -b - sqrt(h) : 1e5; }
    vec4 look(vec3 o, vec3 v, float dither) {
      vec4 clear = vec4(0.0, 0.0, 0.0, 1.0);
      if (uOn <= 0.0) return clear;
      float b = dot(o, v), h = b * b - dot(o, o) + 51.0;
      if (h <= 0.0) return clear;
      h = sqrt(h);
      float at = max(-b - h, 0.0) + dither * ${thin} * 2.0, far = min(-b + h, min(hit(o, v, vec3(0.0), uBig), hit(o, v, uSmall, uSmallR)));
      vec3 sum = vec3(0.0); float through = 1.0;
      for (int i = 0; i < ${n}; i++) {
        if (at > far) break;
        vec3 p = o + v * at; float open_ = 9.0, dens = 0.0, warm = 0.0;
        // the river: along the way the small star has come, sinking behind it into the large one
        float x = dot(p, ${vec(TOP)}), y = dot(p, ${vec(FORE)}), z = dot(p, ${vec(SIDE)}), r = length(vec2(x, y)), back = uPsi - atan(y, x), k = clamp(back / uLen, 0.0, 1.0);
        float bed = mix(uFar, ${(R * 1.01).toFixed(2)}, k * k * (3.0 - 2.0 * k)), wide = 0.36 + 0.3 * k, off = length(vec2(r - bed, z)) + max(-back, 0.0) * r;
        open_ = min(open_, off - wide * 2.1);
        if (off < wide * 2.2 && k < 1.0) {
          vec3 f = vec3(back * bed * 0.9 - uTime * 0.16, (r - bed) * 2.3, z * 2.3), w = vec3(noise(f * 1.6), noise(f * 1.6 + 7.0), noise(f * 1.6 + 13.0)) - 0.5;
          f += w * 0.8; float body = film5(f * vec3(1.3, 3.0, 3.0)), thread = pow(ridge(f * vec3(0.9, 6.5, 6.5) + w * 1.6), 5.0), e = off / wide;
          float d = exp(-e * e * 1.1) * (smoothstep(0.46, 0.74, body + thread * 0.1) * 0.7 + thread * 1.1 * smoothstep(0.32, 0.6, body)) * smoothstep(1.0, 0.55, k) * smoothstep(-0.02, 0.03, back);
          dens += d * (3.0 - 1.4 * k); warm = 1.22 - k * 1.1 - e * 0.42 + (body - 0.5) * 1.3 + thread * 0.3;
        }
        vec3 m0 = p - uSmall; float rs = length(m0); open_ = min(open_, rs - 0.95);
        if (rs < 0.95 && uSmallR > 0.0) {
          vec3 u = m0 / rs; vec3 w = vec3(noise(u * 3.0 + uTime * 0.2), noise(u * 3.0 + 7.0), noise(u * 3.0 + 13.0)) - 0.5; float tongue = film4(u * 4.5 + w * 2.0 + vec3(rs * 2.0 - uTime * 0.5)), lit = smoothstep(0.42, 0.7, tongue), top = 0.05 + 0.34 * lit * lit;
          float d = exp(-max(rs - 0.43, 0.0) / (top * 0.45)) * (0.25 + lit); dens += d * 1.7; warm = max(warm, 1.25 - (rs - 0.43) * 2.6);
        }
        // the blows: balls of fire that break out, boil up in fingers, cool to dark red and are torn to rags
        for (int j = 0; j < ${BLOWS.length}; j++) {
          float age = uBlowUp[j].w, size = uBlow[j].w; if (age <= 0.0 || age >= 1.0) continue;
          vec3 g = p - uBlow[j].xyz; g -= uBlowUp[j].xyz * dot(g, uBlowUp[j].xyz) * 0.3; // (drawn upwards)
          float far_ = length(g); open_ = min(open_, far_ - size * 1.45);
          if (far_ > size * 1.45) continue;
          vec3 u = g / max(far_, 0.001), q = g / min(size, 0.55), w = vec3(noise(q * 2.1 + float(j) * 5.0), noise(q * 2.1 + 7.0 + float(j)), noise(q * 2.1 + 13.0)) - 0.5;
          float finger = film4(u * 2.9 + w * 1.5 + float(j) * 3.7), e = far_ / (size * (0.5 + 1.0 * finger)); if (e > 1.1) continue;
          float boil = film5(q * 2.6 + w * 2.2 + float(j) * 9.0 - uBlowUp[j].xyz * uTime * 0.12), crease = pow(ridge(q * 4.2 + w * 3.0 + float(j)), 3.0), torn = mix(0.28, 0.66, smoothstep(0.1, 1.0, age));
          float d = smoothstep(1.1, 0.72, e) * smoothstep(torn, torn + 0.27, boil + crease * 0.07) * smoothstep(1.0, 0.7, age); d *= smoothstep(0.0, 0.07, age); dens += d * mix(5.0, 2.4, age);
          warm = max(warm * step(0.02, dens - d), 0.98 - 1.0 * pow(age, 0.6) - e * 0.26 + (boil - 0.5) * 3.1 + crease * 0.3);
        }
        // the flames where the large star has caught fire
        float len = length(p), alt = len - uBig;
        if (uHeat > 0.0) {
          open_ = min(open_, alt - 0.75);
          if (alt < 0.8) {
            vec3 m = p / len; float away = acos(clamp(dot(m, uContact), -1.0, 1.0)), on = smoothstep(uFront + 0.05, uFront - 0.5, away + (film4(m.yzx * 3.3 + m.zxy * 2.1 + 3.0) - 0.5) * 1.1);
            if (on > 0.0) {
              vec3 w = vec3(noise(p * 2.0), noise(p * 2.0 + 7.0), noise(p * 2.0 + 13.0)) - 0.5; float f = film5(m * 11.0 + w * 2.4 + vec3(alt * 1.4) - uTime * 0.22), top = 0.12 + 0.6 * smoothstep(0.35, 0.7, film4(m.yzx * 3.1 + m.zxy * 1.9 + w * 1.5 + 21.0));
              float d = smoothstep(0.42, 0.7, f) * smoothstep(top, 0.0, alt) * on * uHeat * (1.0 - 0.96 * abs(dot(v, m))); dens += d * 1.5; warm = max(warm, 0.62 - alt * 1.1 + (f - 0.5) * 1.9);
            }
          }
        }
        float stride = max(${thin} + at * 0.002, open_ * 0.75);
        if (dens > 0.004) {
          vec3 col = mix(vec3(0.22, 0.012, 0.01), vec3(0.95, 0.13, 0.02), smoothstep(0.0, 0.42, warm));
          col = mix(col, vec3(1.45, 0.58, 0.12), smoothstep(0.38, 0.8, warm)); col = mix(col, vec3(1.9, 1.5, 1.0), smoothstep(0.8, 1.3, warm));
          float a = 1.0 - exp(-dens * stride * 1.9); sum += through * col * a * 1.35; through *= 1.0 - a;
          if (through < 0.04) break;
        }
        at += stride;
      }
      return vec4(sum * uDim, through);
    }`, { uOn: { value: 1 }, uDim: { value: 1 }, uPsi: { value: 0 }, uFar: { value: 6 }, uLen: { value: 1.3 }, uBig: { value: R }, uSmallR: { value: SMALL }, uFront: { value: -9 }, uHeat: { value: 0 }, uSmall: { value: V(0, 6, 0) }, uContact: { value: V(0, 1, 0) }, uBlow: { value: BLOWS.map(() => new THREE.Vector4()) }, uBlowUp: { value: BLOWS.map(() => new THREE.Vector4()) } }, { scale: phone ? 0.6 : 0.8, stars: 5, soft: true });

  const at = V(0, 0, 0), dir = V(0, 0, 0), foot = V(0, 0, 0), off = V(0, 0, 0);
  return {
    // t: seconds since the start; end: the moment of the flash
    step(t, end, cam) {
      const on = t < end;
      group.visible = gas.mesh.visible = on, gas.uniforms.uOn.value = on ? 1 : 0;
      if (!on) return;
      time.value = t;
      // one single slow pass, without a stop: from behind the horizon over the top and down into the star
      const x = t / (end - 5.5), psi = angle(x), far = R * (1.4 - 0.1 * x - 0.42 * x ** 4);
      course(dir, psi), at.copy(dir).multiplyScalar(far);
      const touch = end - 8.6, heat = ease(t, touch, touch + 3), grown = ease(t, touch + 2, end - 0.2) ** 1.5, dim = 1 - 0.94 * ease(t, end - 1, end - 0.35), size = R * (1 + 0.2 * grown);
      const front = heat > 0 ? 0.05 + 3.4 * ((t - touch) / 7.6) ** 1.6 : -9;
      big.mesh.scale.setScalar(size);
      const b = big.uniforms, s = small.uniforms, g = gas.uniforms;
      b.uContact.value.copy(dir), b.uTide.value = 0.085 * ease(t, touch - 5, touch + 0.6) * (1 - ease(t, touch + 2.5, touch + 6)), b.uFront.value = front, b.uHeat.value = heat * (1 - 0.6 * grown), b.uDim.value = dim;
      b.uLamp.value.copy(at), b.uLampOn.value = 1 - ease(t, touch + 1.5, touch + 4.5);
      small.mesh.position.copy(at), small.mesh.scale.setScalar(SMALL), small.mesh.quaternion.setFromUnitVectors(V(0, -1, 0), dir), small.mesh.visible = far + SMALL > size * 0.98;
      s.uContact.value.set(0, 1, 0), s.uTide.value = 0.3 * ease(t, 4, touch);
      halo.position.copy(at), halo.scale.setScalar(6), halo.material.opacity = 0.55 * (1 - ease(t, touch + 1, touch + 4.5));
      let glare = 0;
      BLOWS.forEach(([when, away, side, large, long], i) => {
        const since = t - touch - when, age = since / long, grow = 1 - Math.exp(-since * (i ? 1.5 : 3.2));
        g.uBlowUp.value[i].w = age;
        if (age <= 0 || age >= 1) return;
        // it stays where it broke out, on the course of the small star
        const turn = angle(Math.min((touch + when + (i ? 1 : 0)) / (end - 5.5), 0.92));
        course(foot, turn), off.copy(TOP).multiplyScalar(-Math.sin(turn)).addScaledVector(FORE, Math.cos(turn)).multiplyScalar(Math.cos(side)).addScaledVector(SIDE, Math.sin(side));
        foot.multiplyScalar(Math.cos(away)).addScaledVector(off, Math.sin(away));
        const r = large * (0.18 + 0.82 * grow) * (1 + 0.12 * age), high = size + large * ((i ? 0.62 : 0.2) * grow - 0.35 * age * age);
        g.uBlow.value[i].set(foot.x * high, foot.y * high, foot.z * high, r), g.uBlowUp.value[i].set(foot.x, foot.y, foot.z, age);
        glare += large * Math.min(1, since * 7) * Math.exp(-since * (i ? 1.5 : 1.1));
      });
      b.uLamp.value.copy(course(foot, angle(Math.min(x, 0.92)))).multiplyScalar(Math.max(far, size + 0.4)), b.uLampOn.value += glare * 1.3;
      halo.scale.setScalar(6 + glare * 1.5), halo.material.opacity = Math.min(0.9, halo.material.opacity + glare * 0.3);
      const d = cam.position.length();
      crown.lookAt(cam.position), crown.scale.setScalar((size * d) / Math.sqrt(d * d - size * size));
      crown.material.uniforms.uDim.value = dim, crown.material.uniforms.uTurnRed.value = ease(t, touch + 1.5, touch + 6);
      g.uDim.value = dim, g.uPsi.value = psi, g.uFar.value = far, g.uBig.value = size * 0.995, g.uSmall.value.copy(at), g.uSmallR.value = small.mesh.visible ? SMALL * 0.98 : 0;
      g.uFront.value = front, g.uHeat.value = heat, g.uContact.value.copy(dir);
    },
    draw(t, cam) { if (group.visible) gas.draw(t, cam); },
    dispose: () => gas.dispose(),
  };
}
