// What the great film scenes have in common: thunder made on the device, billows of smoke, dust and spray, pictures reckoned ray by ray
// (nebulae, black holes), still water that mirrors the sky, a person in a space suit and a parachute.
import * as THREE from "three";
import { V, rand, materials, parts } from "./kit.js";
import { FILM, filmNoise } from "./sunfire.js";

export const mixer = THREE.MathUtils.lerp;
export const ease = (t, a, b) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
// a value along knots [[time, value], ...], eased from one to the next; a value may be a number or a list of numbers
export function track(t, knots) {
  if (t <= knots[0][0]) return knots[0][1];
  for (let i = 1; i < knots.length; i++)
    if (t < knots[i][0]) {
      const u = ease(t, knots[i - 1][0], knots[i][0]), a = knots[i - 1][1], b = knots[i][1];
      return Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * u) : a + (b - a) * u;
    }
  return knots[knots.length - 1][1];
}
export const lens = (cam, fov) => { if (cam.fov !== fov) (cam.fov = fov), cam.updateProjectionMatrix(); };
// a hand that trembles: added to a place or an angle, strength in the same unit
export const tremble = (now, k = 1) => Math.sin(now * 47 * k) * 0.5 + Math.sin(now * 71 * k + 1.3) * 0.3 + Math.sin(now * 113 * k + 4) * 0.2;

// ---- sound: a rumble that swells and fades, and single blows; nothing plays in the small picture of a discovery (quiet)
let desk = null;
export function sounds(quiet) {
  const Audio_ = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  const silent = { pan() {}, rumble() {}, hiss() {}, boom() {}, hit() {}, music() {}, blip() {}, around() {}, snap() {}, hush() {}, stop() {} };
  if (quiet || !Audio_) return silent;
  desk ??= new Audio_();
  const wake = () => desk.resume?.();
  wake();
  document.addEventListener("pointerup", wake, { once: true, capture: true });
  const n = desk.sampleRate * 3, buffer = desk.createBuffer(1, n, desk.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
  const master = desk.createGain();
  master.connect(desk.destination);
  // the noises of the world pass through here and can be moved to the side they come from
  const side = desk.createStereoPanner?.() ?? desk.createGain();
  side.connect(master);
  let choir = null;
  const loop = (type, frequency) => {
    const source = desk.createBufferSource(), filter = desk.createBiquadFilter(), gain = desk.createGain();
    Object.assign(source, { buffer, loop: true });
    filter.type = type, filter.frequency.value = frequency, gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(side);
    source.start();
    return { source, filter, gain };
  };
  const low = loop("lowpass", 90), high = loop("bandpass", 1400), done = new Set();
  let last = 0, turn_ = 0;
  const seats = new Map(), snaps = [], seat = () => { const s = desk.createPanner(); (s.panningModel = "HRTF"), (s.rolloffFactor = 0), s.connect(master); return s; };
  const sit = (s, p, now) => { if (s.positionX) for (const k of ["x", "y", "z"]) { const at = s["position" + k.toUpperCase()]; if (now) at.setValueAtTime(p[k], desk.currentTime); else at.setTargetAtTime(p[k], desk.currentTime, 0.05); } else s.setPosition(p.x, p.y, p.z); };
  // (the voice must stay above it: nothing gets louder than about half)
  const set = (part, volume, frequency) => {
    part.gain.gain.setTargetAtTime(Math.min(1, volume), desk.currentTime, 0.12);
    if (frequency) part.filter.frequency.setTargetAtTime(frequency, desk.currentTime, 0.2);
  };
  return {
    rumble: (volume, frequency) => set(low, volume * 0.9, frequency),
    hiss: (volume, frequency) => set(high, volume * 0.16, frequency),
    // a single blow, once, when the story passes its moment (at): name, story time, moment, loudness, pitch in Hz, seconds
    hit(name, t, at, { volume = 0.8, pitch = 200, long = 2, sharp = 0 } = {}) {
      if (t < at - 0.5) return void done.delete(name);
      if (t < at || t > at + 0.6 || done.has(name)) return;
      done.add(name);
      const now = desk.currentTime, source = desk.createBufferSource(), filter = desk.createBiquadFilter(), gain = desk.createGain();
      source.buffer = buffer;
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(Math.max(pitch, sharp), now);
      filter.frequency.exponentialRampToValueAtTime(pitch, now + 0.18);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + long);
      source.connect(filter).connect(gain).connect(side);
      source.start(now, (last = (last + 0.37) % 1), long);
    },
    // a mighty blow, once: a whip crack, a drop into the deepest bass, a torn roar, and its thunder rolling back
    boom(t, at) {
      if (t < at - 0.5) return void done.delete("boom");
      if (t < at || t > at + 0.6 || done.has("boom")) return;
      done.add("boom");
      const now = desk.currentTime, press = desk.createDynamicsCompressor(), out = desk.createGain();
      press.threshold.value = -14, press.ratio.value = 6, press.release.value = 0.4, out.gain.value = 0.9;
      press.connect(out).connect(side);
      // noise through a filter whose pitch falls, and swelling and dying at once
      const burst = (when, long, from, to, volume, type = "lowpass", bite = 0.01) => {
        const source = desk.createBufferSource(), filter = desk.createBiquadFilter(), gain = desk.createGain();
        (source.buffer = buffer), (source.loop = true), (filter.type = type);
        filter.frequency.setValueAtTime(from, now + when), filter.frequency.exponentialRampToValueAtTime(to, now + when + long * 0.8);
        gain.gain.setValueAtTime(0.0001, now + when), gain.gain.exponentialRampToValueAtTime(volume, now + when + bite), gain.gain.exponentialRampToValueAtTime(0.0001, now + when + long);
        source.connect(filter).connect(gain).connect(press);
        source.start(now + when, (last = (last + 0.37) % 1)), source.stop(now + when + long + 0.05);
      };
      // a tone that drops, felt more than heard
      const drop = (when, long, from, to, volume) => {
        if (!desk.createOscillator) return;
        const o = desk.createOscillator(), gain = desk.createGain();
        o.frequency.setValueAtTime(from, now + when), o.frequency.exponentialRampToValueAtTime(to, now + when + long * 0.6);
        gain.gain.setValueAtTime(0.0001, now + when), gain.gain.exponentialRampToValueAtTime(volume, now + when + 0.03), gain.gain.exponentialRampToValueAtTime(0.0001, now + when + long);
        o.connect(gain).connect(press);
        o.start(now + when), o.stop(now + when + long + 0.05);
      };
      burst(0, 0.18, 5000, 2500, 1.6, "highpass", 0.002);
      burst(0, 1.6, 7000, 180, 1.4);
      burst(0.03, 6.5, 900, 45, 1.5);
      drop(0, 3.5, 130, 26, 1.3), drop(0.02, 1.2, 310, 45, 0.7), drop(0.55, 4.5, 62, 22, 0.9);
      // the thunder rolling back, again and again, ever duller
      for (const [when, volume, from] of [[0.45, 0.9, 1200], [1.05, 0.7, 700], [1.9, 0.55, 420], [3.1, 0.4, 260], [4.6, 0.25, 180]]) burst(when, 2.2, from, 50, volume, "lowpass", 0.08);
    },
    // held notes under the story: each voice two strings a hair apart, so that it lives
    music(volume, notes) {
      if (!desk.createOscillator) return;
      if (!choir) {
        const soften = desk.createBiquadFilter(), out = desk.createGain();
        soften.type = "lowpass", soften.frequency.value = 900, out.gain.value = 0;
        soften.connect(out).connect(master);
        const voices = notes.map((f) => [-4, 4].map((cents) => { const o = desk.createOscillator(); o.type = "sawtooth", o.frequency.value = f, o.detune.value = cents; o.connect(soften); o.start(); return o; }));
        choir = { out, voices };
      }
      choir.out.gain.setTargetAtTime(Math.min(1, volume) * 0.035, desk.currentTime, 0.6);
      choir.voices.forEach((pair, i) => pair.forEach((o) => o.frequency.setTargetAtTime(notes[i] ?? notes[0], desk.currentTime, 0.35)));
    },
    // a short grain of noise, as often as asked
    blip(volume, pitch = 900, long = 0.08) {
      const now = desk.currentTime, source = desk.createBufferSource(), filter = desk.createBiquadFilter(), gain = desk.createGain();
      source.buffer = buffer, (filter.type = "bandpass"), (filter.frequency.value = pitch);
      gain.gain.setValueAtTime(Math.max(0.0002, volume), now), gain.gain.exponentialRampToValueAtTime(0.0001, now + long);
      source.connect(filter).connect(gain).connect(side);
      source.start(now, (last = (last + 0.37) % 1), long);
    },
    // a wind that has a place: p as the eye sees it (x right, y up, z behind), so that it goes round the head. One voice per name
    around(name, p, volume, frequency) {
      if (!desk.createPanner) return;
      let o = seats.get(name);
      if (!o) { const part = loop("bandpass", frequency); part.gain.disconnect(), (o = { ...part, seat: seat() }), part.gain.connect(o.seat), seats.set(name, o); }
      sit(o.seat, p), set(o, volume * 0.16, frequency);
    },
    // a crackle at a place: a few clicks within a blink
    snap(p, volume, pitch = 3200) {
      if (!desk.createPanner) return;
      const s = (snaps[(turn_ = (turn_ + 1) % 4)] ??= seat()); sit(s, p, true);
      for (let i = 0, when = desk.currentTime; i < 3; i++, when += 0.008 + Math.random() * 0.045) {
        const source = desk.createBufferSource(), filter = desk.createBiquadFilter(), gain = desk.createGain();
        (source.buffer = buffer), (filter.type = "highpass"), (filter.frequency.value = pitch * (0.7 + Math.random() * 0.6));
        gain.gain.setValueAtTime(volume * (1 - i * 0.28), when), gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.012), source.connect(filter).connect(gain).connect(s), source.start(when, Math.random() * 2.5, 0.02);
      }
    },
    // -1: from the left, 1: from the right
    pan(v) { side.pan?.setTargetAtTime(Math.max(-1, Math.min(1, v)), desk.currentTime, 0.1); },
    hush(on) { master.gain.setTargetAtTime(on ? 0 : 1, desk.currentTime, 0.05); },
    stop() {
      for (const pair of choir?.voices ?? []) for (const o of pair) o.stop(desk.currentTime + 0.5);
      choir?.out.gain.setTargetAtTime(0, desk.currentTime, 0.1), (choir = null);
      for (const part of [low, high, ...seats.values()]) part.gain.gain.setTargetAtTime(0, desk.currentTime, 0.1), part.source.stop(desk.currentTime + 0.5);
    },
  };
}

// ---- billows: n soft clouds that always face the eye, each with its own place, size, turn, colour, heat (0..1: from smoke to white fire) and density.
// They are lit from the Sun as if they were balls and drawn from far to near, so that a cloud of them has body.
export function billows(scene, n, { sun = V(0.4, 0.8, 0.3), sunColour = 0xffffff, sky = 0x8090a8, below = 0x403830, glowing = false, fog = 0, fogColour = 0, soft = 1, grain = 1, flat = 1 } = {}) {
  const plane = new THREE.InstancedBufferGeometry();
  plane.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  plane.setIndex([0, 1, 2, 0, 2, 3]);
  const at = new Float32Array(n * 4), look = new Float32Array(n * 4), more = new Float32Array(n * 3);
  const a = new THREE.InstancedBufferAttribute(at, 4), b = new THREE.InstancedBufferAttribute(look, 4), c = new THREE.InstancedBufferAttribute(more, 3);
  plane.setAttribute("aAt", a), plane.setAttribute("aLook", b), plane.setAttribute("aMore", c);
  const col = (v) => ({ value: new THREE.Color(v) });
  const uniforms = { uNoise: { value: filmNoise() }, uSun: { value: sun.clone().normalize() }, uSunColour: col(sunColour), uSky: col(sky), uBelow: col(below), uFog: { value: fog }, uFogColour: col(fogColour), uSoft: { value: soft }, uGrain: { value: grain }, uFire: { value: V(0, 0, 0) }, uFirePower: { value: 0 }, uFlat: { value: flat } };
  const mesh = new THREE.Mesh(plane, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: glowing ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `uniform float uFlat; attribute vec4 aAt, aLook; attribute vec3 aMore; varying vec2 vC; varying vec4 vLook; varying vec3 vMore, vW, vR, vU; varying float vDeep;
      void main() {
        vC = position.xy; vLook = aLook; vMore = aMore;
        vR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]); vU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vW = (modelMatrix * vec4(aAt.xyz, 1.0)).xyz;
        vec3 p = vW + (vR * position.x + vU * position.y * uFlat) * aAt.w;
        vec4 e = viewMatrix * vec4(p, 1.0); vDeep = -e.z;
        gl_Position = projectionMatrix * e;
      }`,
    fragmentShader: `uniform vec3 uSun, uSunColour, uSky, uBelow, uFogColour, uFire; uniform float uFog, uSoft, uGrain, uFirePower;
      varying vec2 vC; varying vec4 vLook; varying vec3 vMore, vW, vR, vU; varying float vDeep; ${FILM}
      void main() {
        float r = length(vC), seed = vMore.x * 91.7;
        if (r > 1.0) discard;
        float cs = cos(vMore.y), sn = sin(vMore.y); vec2 q = mat2(cs, -sn, sn, cs) * vC;
        vec3 at = vec3(q * 1.7, seed);
        float big = film4(at), fine = film4(at * 3.1 + big * 2.0);
        float d = 1.0 - r * r - (1.0 - big) * 1.15 * uGrain - (fine - 0.5) * 0.9 * uGrain;
        float alpha = smoothstep(0.0, 0.42 * uSoft, d + 0.28 * uGrain) * smoothstep(1.0, 0.72, r) * vLook.a;
        if (alpha < 0.004) discard;
        vec3 toEye = cross(vR, vU);
        vec3 n = normalize(vR * (vC.x + (fine - 0.5) * 1.3) + vU * (vC.y + (big - 0.5) * 1.3) + toEye * sqrt(max(0.05, 1.0 - r * r)));
        float lit = smoothstep(-0.55, 0.9, dot(n, uSun));
        vec3 col = vLook.rgb * (uSunColour * lit + mix(uBelow, uSky, n.y * 0.5 + 0.5)) * (0.72 + 0.5 * fine);
        // the glow of a fire near by, from its side
        if (uFirePower > 0.0) { vec3 f = uFire - vW; float far = length(f); col += vLook.rgb * vec3(1.0, 0.5, 0.18) * uFirePower * smoothstep(-0.4, 0.9, dot(n, f / far)) / (1.0 + far * far * 0.0004); }
        float heat = vMore.z * (0.55 + 0.9 * (fine * 0.6 + big * 0.4));
        vec3 fire = heat < 0.45 ? mix(vec3(0.35, 0.03, 0.0), vec3(2.2, 0.55, 0.06), heat / 0.45) : mix(vec3(2.2, 0.55, 0.06), vec3(5.0, 3.4, 1.7), min(1.0, (heat - 0.45) / 0.55));
        col = mix(col, fire, smoothstep(0.08, 0.4, heat));
        col = mix(col, uFogColour, 1.0 - exp(-uFog * vDeep));
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  plane.instanceCount = n;
  scene.add(mesh);
  const all = Array.from({ length: n }, (_, i) => ({ x: 0, y: -9999, z: 0, size: 0, r: 1, g: 1, b: 1, alpha: 0, seed: (i * 0.618) % 1, turn: i * 2.4, heat: 0, far: 0 }));
  const order = all.slice();
  return {
    all, mesh, uniforms,
    done(cam) {
      const p = cam.position;
      for (const o of all) o.far = o.alpha > 0.003 && o.size > 0 ? (o.x - p.x) ** 2 + (o.y - p.y) ** 2 + (o.z - p.z) ** 2 : -1;
      order.sort((x, y) => y.far - x.far);
      let k = 0;
      for (const o of order) {
        if (o.far < 0) break;
        at[k * 4] = o.x, at[k * 4 + 1] = o.y, at[k * 4 + 2] = o.z, at[k * 4 + 3] = o.size;
        look[k * 4] = o.r, look[k * 4 + 1] = o.g, look[k * 4 + 2] = o.b, look[k * 4 + 3] = o.alpha;
        more[k * 3] = o.seed, more[k * 3 + 1] = o.turn, more[k * 3 + 2] = o.heat;
        k++;
      }
      plane.instanceCount = k;
      mesh.visible = k > 0;
      a.needsUpdate = b.needsUpdate = c.needsUpdate = true;
    },
  };
}

// ---- a picture reckoned ray by ray behind everything else. `body` is GLSL with: vec4 look(vec3 eye, vec3 way, float dither) -> colour (light, may exceed 1) and,
// in w, how much of what lies behind (the stars) still shows. It is drawn small and enlarged: soft things do not need every point of the screen.
export function rays(renderer, scene, body, uniforms, { scale = 0.6, stars = null, soft = false } = {}) {
  const own = { uNoise: { value: filmNoise() }, uTime: { value: 0 }, uEye: { value: V(0, 0, 0) }, uInv: { value: new THREE.Matrix4() }, uTurn: { value: new THREE.Matrix3() }, uSize: { value: new THREE.Vector2(1, 1) }, ...uniforms };
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
  const flat = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: own, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 vS; void main() { vS = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `uniform float uTime; uniform vec3 uEye; uniform mat4 uInv; uniform mat3 uTurn; varying vec2 vS; ${FILM} ${body}
      void main() {
        vec4 far = uInv * vec4(vS, 1.0, 1.0);
        vec3 way = normalize(uTurn * (far.xyz / far.w));
        float dither = ${soft === "fine" ? "0.03125 + fract(floor(gl_FragCoord.x) / 2.0 + pow(floor(mod(gl_FragCoord.y, 4.0)), 2.0) * 0.75) + 0.25 * fract(floor(gl_FragCoord.x / 2.0) / 2.0 + pow(floor(mod(gl_FragCoord.y, 4.0) / 2.0), 2.0) * 0.75)" : "fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453)"};
        gl_FragColor = look(uEye, way, dither);
      }`,
  }));
  flat.frustumCulled = false;
  const room = new THREE.Scene(), eye = new THREE.Camera();
  room.add(flat);
  const show = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { uMap: { value: target.texture } }, depthTest: false, depthWrite: false, transparent: stars !== null, // (drawn first of all, or over stars that lie behind it)
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    // soft: four samples, they take out the grain that few steps along each ray leave in a cloud
    // fine: the rays start on a grid of 4 by 4 different places, and the mean over just such a field has no grain left at all
    fragmentShader: soft === "fine" ? "uniform sampler2D uMap; varying vec2 vUv; void main() { vec2 e = 1.0 / vec2(textureSize(uMap, 0)); vec4 sum = vec4(0.0); for (int i = 0; i < 25; i++) { vec2 k = vec2(float(i % 5), float(i / 5)) - 2.0; sum += texture2D(uMap, vUv + k * e) * (abs(k.x) > 1.5 ? 0.5 : 1.0) * (abs(k.y) > 1.5 ? 0.5 : 1.0); } gl_FragColor = sum / 16.0; }" : !soft ? "uniform sampler2D uMap; varying vec2 vUv; void main() { gl_FragColor = texture2D(uMap, vUv); }" : "uniform sampler2D uMap; varying vec2 vUv; void main() { vec2 e = 0.75 / vec2(textureSize(uMap, 0)); gl_FragColor = 0.25 * (texture2D(uMap, vUv + e) + texture2D(uMap, vUv - e) + texture2D(uMap, vUv + vec2(e.x, -e.y)) + texture2D(uMap, vUv + vec2(-e.x, e.y))); }",
  }));
  show.frustumCulled = false;
  show.renderOrder = stars ?? -5;
  scene.add(show);
  const size = new THREE.Vector2();
  return {
    uniforms: own, mesh: show,
    // once the camera stands: draw
    draw(now, cam) {
      renderer.getDrawingBufferSize(size).multiplyScalar(scale).floor();
      if (size.x !== target.width || size.y !== target.height) target.setSize(Math.max(4, size.x), Math.max(4, size.y));
      cam.updateMatrixWorld();
      own.uTime.value = now;
      own.uEye.value.setFromMatrixPosition(cam.matrixWorld);
      own.uInv.value.copy(cam.projectionMatrixInverse);
      own.uTurn.value.setFromMatrix4(cam.matrixWorld);
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.render(room, eye);
      renderer.setRenderTarget(before);
    },
    dispose() { target.dispose(), flat.material.dispose(), flat.geometry.dispose(); },
  };
}

// ---- still water at the height y: it mirrors the picture above it, broken by small waves
export function water(renderer, scene, geometry, y, { deep = 0x04080c, wave = 0.02, size = 512, strength = 1, scale = 1, haze = 0, thick = 0 } = {}) {
  const target = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType }), twin = new THREE.PerspectiveCamera(), matrix = new THREE.Matrix4();
  const uniforms = { uMap: { value: target.texture }, uMatrix: { value: matrix }, uTime: { value: 0 }, uDeep: { value: new THREE.Color(deep) }, uWave: { value: wave }, uNoise: { value: filmNoise() }, uHaze: { value: new THREE.Color(haze) }, uThick: { value: thick }, uStrength: { value: strength }, uScale: { value: scale } };
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms,
    vertexShader: "uniform mat4 uMatrix; varying vec4 vM; varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vM = uMatrix * w; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uDeep, uHaze; uniform float uTime, uWave, uStrength, uScale, uThick; varying vec4 vM; varying vec3 vW; ${FILM}
      void main() {
        vec3 eye = cameraPosition - vW; float far = length(eye); eye /= far;
        vec3 p = vec3(vW.xz * vec2(0.5, 1.6) * uScale, uTime * 0.6);
        vec2 slope = vec2(noise(p) + noise(p * 2.7) * 0.6, noise(p + 31.0) + noise(p * 2.7 + 17.0) * 0.6) - 0.8;
        slope.y = -abs(slope.y); // (never over the edge of the world, where the mirror is empty)
        vec2 uv = vM.xy / vM.w + slope * uWave / (1.0 + far * 0.004);
        float skin = 0.06 + 0.94 * pow(1.0 - max(eye.y, 0.0), 4.0);
        vec3 col = mix(uDeep, texture2D(uMap, clamp(uv, 0.001, 0.999)).rgb, skin * uStrength);
        gl_FragColor = vec4(mix(col, uHaze.rgb, 1.0 - exp(-far * uThick)), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.position.y = y;
  scene.add(mesh);
  const at = V(0, 0, 0), way = V(0, 0, 0), up = V(0, 0, 0), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4();
  return {
    mesh, uniforms,
    draw(now, cam) {
      cam.updateMatrixWorld();
      uniforms.uTime.value = now;
      at.setFromMatrixPosition(cam.matrixWorld);
      cam.getWorldDirection(way);
      up.set(0, 1, 0).applyQuaternion(cam.quaternion);
      twin.position.set(at.x, 2 * y - at.y, at.z);
      twin.up.set(up.x, -up.y, up.z);
      twin.lookAt(at.x + way.x, 2 * y - at.y - way.y, at.z + way.z);
      twin.far = cam.far, twin.near = cam.near;
      twin.projectionMatrix.copy(cam.projectionMatrix);
      twin.updateMatrixWorld();
      matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(twin.projectionMatrix).multiply(twin.matrixWorldInverse);
      // nothing from under the water may show: the near plane lies on it
      plane.set(V(0, 1, 0), -y).applyMatrix4(twin.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const m = twin.projectionMatrix.elements;
      q.set((Math.sign(clip.x) + m[8]) / m[0], (Math.sign(clip.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]);
      clip.multiplyScalar(2 / clip.dot(q));
      m[2] = clip.x, m[6] = clip.y, m[10] = clip.z + 1, m[14] = clip.w;
      const before = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate;
      mesh.visible = false;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, twin);
      renderer.setRenderTarget(before);
      renderer.shadowMap.autoUpdate = shadows;
      mesh.visible = true;
    },
    dispose() { target.dispose(); },
  };
}

// ---- a person in a space suit, about 1.9 m tall, feet at 0. pose: where hands, elbows, knees and feet are (left first, x to the side, y up, z to the front)
export function spaceman({ elbows = [[-0.42, 1.25, 0.1], [0.42, 1.25, 0.1]], hands = [[-0.3, 1.05, 0.36], [0.3, 1.05, 0.36]], knees = [[-0.16, 0.55, 0.14], [0.16, 0.55, 0.14]], feet = [[-0.17, 0.1, 0], [0.17, 0.1, 0]], stripe = 0xb02018, colour = 0xe4e2dc } = {}) {
  const g = new THREE.Group(), m = materials(), p = parts(g);
  const cloth = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.88 }), grey = new THREE.MeshStandardMaterial({ color: 0x70747c, roughness: 0.7 }), red = new THREE.MeshStandardMaterial({ color: stripe, roughness: 0.8 });
  const visor = new THREE.MeshStandardMaterial({ color: 0xd9a63a, roughness: 0.07, metalness: 1 });
  // limbs of cloth under pressure: thick tubes with folds at the joints
  const tube = (a, b, r1, r2, folds) => {
    const from = V(...a), way = V(...b).sub(from), long = way.length(), turn = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), way.clone().normalize());
    const points = Array.from({ length: 23 }, (_, i) => { const u = i / 22; return new THREE.Vector2(mixer(r1, r2, u) * (1 + Math.sin(u * 40) * 0.035 * folds) * (i === 0 || i === 22 ? 0.72 : 1), u * long); });
    const limb = p.add(new THREE.LatheGeometry(points, 18), cloth, a);
    limb.quaternion.copy(turn);
    p.add(new THREE.SphereGeometry(r2 * 0.98, 16, 12), cloth, b);
    return { limb, turn, from, way };
  };
  for (const k of [0, 1]) {
    const s = k ? 1 : -1, shoulder = [s * 0.25, 1.46, 0], hip = [s * 0.13, 0.93, 0];
    p.add(new THREE.SphereGeometry(0.125, 18, 14), cloth, shoulder);
    tube(shoulder, elbows[k], 0.115, 0.092, 1);
    tube(elbows[k], hands[k], 0.09, 0.072, 1.3);
    p.add(new THREE.SphereGeometry(0.066, 14, 10), grey, hands[k]).scale.set(0.9, 1.2, 1);
    const tip = V(...hands[k]).sub(V(...elbows[k])).normalize().multiplyScalar(0.07).add(V(...hands[k]));
    p.add(new THREE.SphereGeometry(0.052, 12, 8), grey, [tip.x, tip.y, tip.z]);
    p.add(new THREE.SphereGeometry(0.13, 16, 12), cloth, hip);
    const thigh = tube(hip, knees[k], 0.135, 0.108, 1);
    const band = p.add(new THREE.CylinderGeometry(0.128, 0.124, 0.05, 20), red, [thigh.from.x + thigh.way.x * 0.5, thigh.from.y + thigh.way.y * 0.5, thigh.from.z + thigh.way.z * 0.5]);
    band.quaternion.copy(thigh.turn);
    tube(knees[k], feet[k], 0.105, 0.09, 1.2);
    p.box(0.15, 0.13, 0.31, cloth, [feet[k][0], feet[k][1] - 0.035, feet[k][2] + 0.06]);
    p.box(0.155, 0.035, 0.32, grey, [feet[k][0], feet[k][1] - 0.09, feet[k][2] + 0.06]);
  }
  p.add(new THREE.SphereGeometry(1, 24, 18), cloth, [0, 1.24, 0]).scale.set(0.27, 0.36, 0.19);
  p.add(new THREE.SphereGeometry(1, 24, 18), cloth, [0, 0.98, 0]).scale.set(0.23, 0.16, 0.18);
  // the pack on the back, the box in front, the helmet with its golden shade
  p.box(0.52, 0.74, 0.26, cloth, [0, 1.3, -0.29]);
  p.box(0.42, 0.14, 0.2, cloth, [0, 1.73, -0.27]);
  p.box(0.36, 0.05, 0.015, red, [0, 1.52, -0.425]);
  p.box(0.3, 0.18, 0.1, grey, [0, 1.3, 0.2]);
  for (const x of [-0.08, 0, 0.08]) p.cyl(0.014, 0.014, 0.03, m.metal, [x, 1.36, 0.255], [Math.PI / 2, 0, 0], 10);
  p.add(new THREE.TorusGeometry(0.135, 0.022, 10, 28), m.metal, [0, 1.575, 0.01], [Math.PI / 2, 0, 0]);
  p.add(new THREE.SphereGeometry(0.175, 32, 24), cloth, [0, 1.74, -0.012]);
  p.add(new THREE.SphereGeometry(0.168, 32, 24, 0, Math.PI, 0.75, 1.35), visor, [0, 1.745, 0.022]);
  for (const s of [-1, 1]) p.box(0.045, 0.06, 0.09, m.white, [s * 0.185, 1.82, 0.03]);
  return g;
}

// ---- an open parachute: gores that bulge between their seams; wide in metres, its lines meet at 0, the cloth hangs `high` above
export function chute(wide, high, colours, { gores = 40, vent = 0.06, flat = 0.55, gap = 0, lines = 0xd8d8d0 } = {}) {
  const g = new THREE.Group(), round = gores * 6, up = 36, r = wide / 2;
  const at = [], tint = [], index = [], c = new THREE.Color();
  for (let j = 0; j <= up; j++) {
    const v = vent + (1 - vent) * (j / up), a = v * 1.62; // from the crown to a rim that turns in a little
    for (let i = 0; i <= round; i++) {
      const u = (i / round) * 6.28318, seam = Math.abs(Math.sin((i / 6) * Math.PI)), out = r * Math.sin(a) * (1 + seam * 0.05 * v);
      at.push(Math.cos(u) * out, high + r * flat * Math.cos(a) + seam * 0.02 * r, Math.sin(u) * out);
      c.set(colours(v, Math.floor(i / 6) % gores)).toArray(tint, tint.length);
      if (i < round && j < up && !(gap && Math.abs(v - gap) < 0.035)) {
        const k = j * (round + 1) + i;
        index.push(k, k + 1, k + round + 1, k + 1, k + round + 2, k + round + 1);
      }
    }
  }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  cloth.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
  cloth.setIndex(index);
  cloth.computeVertexNormals();
  const canopy = new THREE.Mesh(cloth, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.0 }));
  // the Sun shines through thin cloth
  canopy.material.onBeforeCompile = (s) => (s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * 0.16;"));
  canopy.castShadow = true;
  const rim = [], a = 1.62;
  for (let i = 0; i < gores; i++) {
    const u = (i / gores) * 6.28318;
    rim.push(0, 0, 0, Math.cos(u) * r * Math.sin(a), high + r * flat * Math.cos(a), Math.sin(u) * r * Math.sin(a));
  }
  const cords = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(rim, 3)), new THREE.LineBasicMaterial({ color: lines, transparent: true, opacity: 0.75 }));
  g.add(canopy, cords);
  g.userData.canopy = canopy;
  return g;
}

// letters on a transparent sheet, for the side of a ship
export function letters(text, { colour = "#111", font = "700 200px Arial", w = 1024, h = 256, down = false } = {}) {
  const c = document.createElement("canvas");
  c.width = down ? h : w, c.height = down ? w : h;
  const g = c.getContext("2d");
  g.font = font, g.fillStyle = colour, g.textAlign = "center", g.textBaseline = "middle";
  if (down) [...text].forEach((s, i, all) => g.fillText(s, c.width / 2, (c.height * (i + 0.5)) / all.length));
  else g.fillText(text, w / 2, h / 2);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
export { rand };

// ---- people seen from behind, in the dress of their time: coat colour, trousers or skirt, a hat; about 1.75 m
export function figure({ coat = 0x3a4458, legs = 0x2a2420, hat = null, skirt = false, tall = 1, arm = 0 } = {}) {
  const g = new THREE.Group(), p = parts(g), std = (c, r = 0.92) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const cloth = std(coat), low = std(legs), skin = std(0xa87858, 0.7), hair = std(0x2a1c14);
  if (skirt) p.add(new THREE.LatheGeometry([[0.34, 0.02], [0.33, 0.1], [0.24, 0.55], [0.155, 1.0]].map(([r, y]) => new THREE.Vector2(r, y)), 24), low);
  else for (const s of [-1, 1]) p.cyl(0.085, 0.066, 0.9, low, [s * 0.1, 0.47, 0]), p.box(0.1, 0.09, 0.25, hair, [s * 0.1, 0.045, -0.04]);
  p.add(new THREE.LatheGeometry([[0.02, 0.84], [0.2, 0.86], [0.17, 1.08], [0.215, 1.34], [0.19, 1.44], [0.07, 1.5], [0.055, 1.58]].map(([r, y]) => new THREE.Vector2(r, y)), 24), cloth).scale.z = 0.72;
  p.add(new THREE.SphereGeometry(0.108, 20, 16), skin, [0, 1.66, 0]).scale.y = 1.15;
  p.add(new THREE.SphereGeometry(0.119, 20, 14), hair, [0, 1.68, 0.022]);
  for (const s of [-1, 1]) {
    // one arm may point up at the sky
    const up = arm && s === 1, elbow = up ? [0.36, 1.5, -0.12] : [s * 0.27, 1.12, 0.02], hand = up ? [0.45, 1.78, -0.28] : [s * 0.25, 0.86, -0.06];
    p.add(new THREE.SphereGeometry(0.075, 12, 10), cloth, [s * 0.2, 1.39, 0]);
    p.rod([s * 0.2, 1.39, 0], elbow, 0.058, cloth), p.rod(elbow, hand, 0.047, cloth);
    p.add(new THREE.SphereGeometry(0.048, 10, 8), skin, hand);
  }
  if (hat !== null) p.cyl(0.21, 0.22, 0.02, std(hat), [0, 1.75, 0]), p.cyl(0.1, 0.125, 0.13, std(hat), [0, 1.82, 0]);
  g.scale.setScalar(tall);
  return g;
}

// ---- firs: [x, z, tall] each; ragged boughs in many tiers, no two alike
export function firs(scene, height, places, { colour = 0x1c2a1a, tiers = 11 } = {}) {
  const random = rand(83), bough = new THREE.ConeGeometry(1, 1, 13, 2, true), p = bough.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.4) {
    const u = (0.5 - p.getY(i)), ragged = 1 + ((i * 7) % 5) * 0.12 - 0.22;
    p.setXYZ(i, p.getX(i) * (u > 0.8 ? ragged : 1), p.getY(i) - (u > 0.8 ? ((i * 3) % 4) * 0.12 : 0), p.getZ(i) * (u > 0.8 ? ragged : 1));
  }
  bough.computeVertexNormals();
  const crowns = new THREE.InstancedMesh(bough, new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide }), places.length * tiers);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.24, 1, 8), new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 1 }), places.length);
  const seat = new THREE.Object3D(), c = new THREE.Color();
  places.forEach(([x, z, tall], i) => {
    const foot = height(x, z) - 0.25, lean = (random() - 0.5) * 0.05;
    seat.position.set(x, foot + tall * 0.45, z), seat.rotation.set(0, 0, lean), seat.scale.set(tall * 0.13, tall * 0.9, tall * 0.13), seat.updateMatrix();
    trunks.setMatrixAt(i, seat.matrix);
    const full = 0.17 + random() * 0.07;
    for (let k = 0; k < tiers; k++) {
      const u = k / tiers, w = (1 - u) ** 0.85 * tall * full * (0.85 + random() * 0.3) + 0.06;
      seat.position.set(x - lean * tall * u + (random() - 0.5) * w * 0.15, foot + tall * (0.13 + u * 0.85), z + (random() - 0.5) * w * 0.15);
      seat.rotation.set((random() - 0.5) * 0.14, random() * 6.3, (random() - 0.5) * 0.14), seat.scale.set(w, tall * 0.16, w), seat.updateMatrix();
      crowns.setMatrixAt(i * tiers + k, seat.matrix);
      crowns.setColorAt(i * tiers + k, c.set(colour).multiplyScalar(0.7 + random() * 0.7));
    }
  });
  trunks.castShadow = crowns.castShadow = true;
  trunks.frustumCulled = crowns.frustumCulled = false;
  scene.add(trunks, crowns);
  return [trunks, crowns];
}

// ---- a source of light too bright to look at: a hard core and a glare that thins out without an edge; power above 1 dazzles
export function flare(size, colour = 0xffffff, power = 3) {
  // (in half floats: eight bits would show rings)
  const n = 128, data = new Uint16Array(n * n * 4), half = THREE.DataUtils.toHalfFloat, tint = new THREE.Color(colour);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot(x - 63.5, y - 63.5) / 63.5, v = (Math.exp(-((r / 0.045) ** 2)) * 1.6 + 0.4 * Math.exp(-r * 15) + 0.12 * Math.exp(-r * 5)) * Math.max(0, 1 - r) ** 1.2 * power;
    data.set([half(tint.r * v), half(tint.g * v), half(tint.b * v), half(1)], (y * n + x) * 4);
  }
  const map = new THREE.DataTexture(data, n, n, THREE.RGBAFormat, THREE.HalfFloatType);
  map.minFilter = map.magFilter = THREE.LinearFilter, map.needsUpdate = true;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}
