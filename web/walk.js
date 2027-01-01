// A world one lands on and walks about in (kepler-land.js, titan-land.js): the full-screen picture, the way down, looking by dragging, walking with
// the circle on the left (or W A S D and the arrows), jumping under that world's gravity, marks one walks up to, and closing. Everything is in metres
// and the camera sits in a rig, so that glasses for VR can come later.
import { story, storyCard, CONTEXT_CSS } from "./worlds/context.js";
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { memWatch } from "./memlog.js";
import { freeModels, freeShared } from "./freemodel.js";
import { readAloud, stopReading, isReading, autoVoice, hasVoice } from "./speak.js";

const EYE = 1.6;

const CSS = `
.kl-hint { position: absolute; left: 12px; right: 12px; bottom: 28px; text-align: center; font-size: 13px; color: #b9c4dc; text-shadow: 0 1px 3px #000; pointer-events: none; }
.kl-view { position: relative; flex: 1; min-height: 0; touch-action: none; user-select: none; -webkit-user-select: none; }
.kl-view canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
.kl-stage { position: fixed; left: 0; top: 0; width: 100%; height: 100%; overflow: hidden; background: #000; animation: kl-in 0.8s ease; }
.kl-stage .kl-view { width: 100%; height: 100%; }
.kl-stage-go { position: absolute; left: 50%; transform: translateX(-50%); padding: 10px 18px; white-space: nowrap; border: 1px solid rgba(125, 216, 255, 0.7);
  border-radius: 999px; background: rgba(14, 30, 52, 0.85); color: #e8f6ff; font: inherit; cursor: pointer; }
@keyframes kl-in { from { opacity: 0; } }
.kl-finder { position: absolute; left: 50%; top: 48%; width: min(78vw, 52vh); aspect-ratio: 1; transform: translate(-50%, -50%); pointer-events: none; z-index: 4; border: 2px solid rgba(255,255,255,0.85); box-shadow: 0 0 0 100vmax rgba(0,0,0,0.55);
  background-image: linear-gradient(#fff, #fff), linear-gradient(#fff, #fff); background-size: 16px 2px, 2px 16px; background-position: center, center; background-repeat: no-repeat; }
.kl-finder::after { content: "+      +      +\A \A +      +      +"; white-space: pre; position: absolute; left: 0; right: 0; top: 24%; text-align: center; color: rgba(255,255,255,0.7); font: 18px/3.2 monospace; }
.kl-flash { position: absolute; inset: 0; background: #fff; pointer-events: none; z-index: 5; animation: kl-flash 0.5s ease-out forwards; }
@keyframes kl-flash { from { opacity: 0.95; } to { opacity: 0; } }
.kl-photo { position: absolute; left: 50%; bottom: 92px; width: min(64vw, 38vh); padding: 10px 10px 34px; background: #f4f1ea; box-shadow: 0 14px 40px rgba(0,0,0,0.6); pointer-events: none; z-index: 4; transform: translateX(-50%) rotate(-2.5deg); animation: kl-print 0.6s ease-out; }
.kl-photo canvas { position: static !important; display: block; width: 100% !important; height: auto !important; }
@keyframes kl-print { from { opacity: 0; transform: translate(-50%, -20vh) scale(1.3); } }
.kl-card { position: absolute; left: 12px; right: 12px; top: 64px; margin: 0 auto; max-width: 460px; padding: 10px 14px; border-radius: 14px;
  background: rgba(8, 12, 26, 0.72); color: #fff; font-size: 15px; line-height: 1.4; text-align: center; pointer-events: none; }
.kl-card b { display: block; color: #7dd8ff; }
.kl-stick { position: absolute; left: 18px; bottom: calc(18px + env(safe-area-inset-bottom)); width: 108px; height: 108px; border-radius: 50%;
  background: rgba(10, 16, 32, 0.45); border: 2px solid rgba(255, 255, 255, 0.45); touch-action: none; }
.kl-stick i { position: absolute; left: 31px; top: 31px; width: 42px; height: 42px; border-radius: 50%; background: rgba(255, 255, 255, 0.75); }
.kl-right { position: absolute; right: 16px; bottom: calc(18px + env(safe-area-inset-bottom)); display: flex; flex-direction: column; gap: 10px; align-items: flex-end; }
.kl-right button { min-width: 96px; min-height: 44px; border-radius: 22px; border: 1px solid rgba(255, 255, 255, 0.4); background: rgba(10, 16, 32, 0.6); color: #fff; font: inherit; }
.kl-right label { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; color: #fff; font-size: 12px; text-shadow: 0 1px 3px #000; }
.kl-right input { width: 150px; accent-color: #ffb060; }
.kl-right button.on { background: #7dd8ff; color: #04101c; border-color: #7dd8ff; }
.kl-lift { display: flex; gap: 10px; }
.kl-lift[hidden] { display: none; }
.kl-lift button { min-width: 56px; font-size: 20px; touch-action: none; }
.kl-view > .island-bar strong { font-size: 13px; line-height: 1.25; }
.kl-credit { position: absolute; left: 50%; transform: translateX(-50%); bottom: 2px; font-size: 10px; color: rgba(255, 255, 255, 0.45); white-space: nowrap; pointer-events: none; }
`;

// a board with words, for the marks
export function sign(text, width = 512, height = 128) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const g = c.getContext("2d");
  g.fillStyle = "rgba(10, 16, 32, 0.85)";
  g.beginPath();
  g.roundRect(4, 4, width - 8, height - 8, 30);
  g.fill();
  g.strokeStyle = "#7dd8ff";
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  let size = 52;
  do g.font = `600 ${size--}px system-ui, sans-serif`;
  while (g.measureText(text).width > width - 50 && size > 20);
  g.fillText(text, width / 2, height / 2 + 2);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// spec: { id, lang, tx (title, back, close, skip, jump, landing, move, note, jumped, spots), gravity, speed, path: [from, over, to], look: [at first, at last],
//   pitch, slider (label or null), build({ renderer, scene, camera, phone }) -> { marks, keep, ground, update, time, dispose } }
export function walkWorld(spec, opts = {}) {
  if (document.querySelector(".kl-view")) return null;
  const { tx } = spec;
  const phone = window.matchMedia?.("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
  const calm = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  window.speechSynthesis?.cancel();

  const el = (tag, className, text) => {
    const e = document.createElement(tag);
    if (className) e.className = className;
    if (text) e.textContent = text;
    return e;
  };
  const style = el("style", "", CSS);
  // as the picture of a discovery (worlds/stage.js): no bar, no stick, no keys; the eye goes where opts.shot says
  const back3d = !!opts.backdrop;
  let shot = opts.shot ?? null;
  const root = el("div", back3d ? "kl-stage" : "island");
  root.setAttribute("role", back3d ? "img" : "dialog");
  root.setAttribute("aria-label", tx.title);
  const view = el("div", "kl-view");
  const bar = el("div", "island-bar");
  const back = el("button", "island-skip", tx.back);
  const close = el("button", "island-close", "×");
  back.type = close.type = "button";
  close.setAttribute("aria-label", tx.close);
  // the words of the card can be read aloud: on from the start where the visitor switched reading on for the page
  const voice = el("button", "island-skip");
  voice.type = "button";
  const lingo = spec.voice ?? "en";
  let voiced = autoVoice(), words = null;
  const speak = () => words && readAloud(lingo, words, null, true);
  const voiceLabel = () => {
    voice.textContent = voiced ? "🔊" : "🔇";
    voice.setAttribute("aria-pressed", String(voiced));
    voice.setAttribute("aria-label", { de: "Vorlesen", en: "Read aloud" }[lingo] ?? "Read aloud");
    voice.hidden = !hasVoice(lingo);
  };
  voice.addEventListener("click", () => {
    voiced = !voiced;
    voiceLabel();
    voiced ? speak() : stopReading();
  });
  voiceLabel();
  window.speechSynthesis?.addEventListener("voiceschanged", voiceLabel);
  bar.append(el("strong", "", tx.title), voice, back, close);
  const card = el("div", "kl-card");
  card.setAttribute("role", "status");
  const stick = el("div", "kl-stick"), knob = el("i");
  stick.append(knob);
  const right = el("div", "kl-right");
  const clock = el("label", "", tx.time), slider = el("input");
  slider.type = "range";
  slider.dataset.nobox = ""; // a time of day has no number to type
  slider.min = "0";
  slider.max = "1000";
  clock.append(slider);
  const jump = el("button", "", tx.jump), skip = el("button", "", tx.skip);
  jump.type = skip.type = "button";
  if (tx.time) right.append(clock);
  if (!spec.watch) right.append(jump, skip);
  // things one can steer here (a rover, a drone): one button each, a second tap goes back on foot
  let ride = null, lift = 0;
  const rides = el("div", "kl-right-rides"), lifts = el("div", "kl-lift");
  lifts.hidden = true;
  for (const [text, dir] of [["▲", 1], ["▼", -1]]) {
    const b = el("button", "", text);
    b.type = "button";
    b.addEventListener("pointerdown", () => (lift = dir));
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(type, () => (lift = 0));
    lifts.append(b);
  }
  if (!back3d) view.append(bar, card, right);
  if (!back3d) view.append(el("span", "kl-credit", "Milchstraße / Milky Way: ESO/S. Brunier, CC BY 4.0"));
  if (!back3d && !spec.watch) view.append(stick); // a world one only watches has nothing to walk with
  if (!back3d) style.textContent += CONTEXT_CSS;
  root.append(style, view);
  // the picture of a discovery lies right on the map and under everything else of the page
  if (back3d) document.getElementById("map") ? document.getElementById("map").after(root) : document.body.prepend(root);
  else document.body.append(root);

  const renderer = new THREE.WebGLRenderer({ antialias: !phone });
  const stopMem = memWatch(spec.id, renderer);
  renderer.setPixelRatio(Math.min(phone ? 1.25 : 1.5, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 3000);
  camera.rotation.order = "YXZ";
  const rig = new THREE.Group(); // the body: glasses for VR will move the head inside it
  rig.add(camera);
  scene.add(rig);
  const world = spec.build({ renderer, scene, camera, phone, slider });
  // how to handle a world one can fly round, told at its foot
  // every watched story can be turned round: where its eye is aimed at something, dragging flies round that thing
  const turnable = world.orbit || (spec.watch && !back3d);
  const TURN = { en: "Drag: turn · Two fingers or wheel: nearer", de: "Ziehen: drehen · Zwei Finger oder Mausrad: näher", ja: "ドラッグ：回転 · 2本指・ホイール：拡大", bg: "Плъзни: въртене · Два пръста или колелце: по-близо" };
  const hint = world.hint ?? (spec.watch ? TURN[spec.voice ?? "en"] ?? TURN.en : "");
  const foot = !back3d && hint ? el("span", "kl-hint", hint) : null;
  if (foot) view.append(foot);
  // (a story told from inside, from a seat, can only be looked round in)
  const LOOK = { en: "Drag: look round", de: "Ziehen: umschauen", ja: "ドラッグ：見回す", bg: "Плъзни: огледай се" };
  const target3 = new THREE.Vector3(), lookAt = camera.lookAt.bind(camera);
  let aimed = false;
  camera.lookAt = (x, y, z) => {
    x?.isVector3 ? target3.copy(x) : target3.set(x, y, z);
    aimed = true;
    lookAt(target3);
  };
  const swing = new THREE.Quaternion(), lean = new THREE.Quaternion(), axis = new THREE.Vector3(), arm = new THREE.Vector3();
  const flyRound = () => {
    swing.setFromAxisAngle(axis.set(0, 1, 0).applyQuaternion(camera.quaternion), -yaw);
    lean.setFromAxisAngle(axis.set(1, 0, 0).applyQuaternion(camera.quaternion), -pitch);
    swing.multiply(lean);
    arm.copy(camera.position).sub(target3).applyQuaternion(swing).multiplyScalar(hand.zoom);
    camera.position.copy(target3).add(arm);
    camera.quaternion.premultiply(swing);
    // where there is water or ground (world.floor), the eye stays above it, however far one drags
    const low = world.floor?.(camera.position.x, camera.position.z);
    if (low != null && camera.position.y < low) (camera.position.y = low), lookAt(target3);
  };
  // bright things shine over their edge (Sun, lights, hot ground), as through a film camera
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: phone ? 0 : 4 });
  const composer = new EffectComposer(renderer, target);
  const [strength, radius, threshold] = world.bloom ?? [0.55, 0.55, 0.86];
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), strength, radius, threshold), output = new OutputPass();
  // a single broken pixel (not a number, or endlessly bright) would be blown up to a white square by the blur
  bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace("vec4 texel = texture2D( tDiffuse, vUv );", "vec4 texel = texture2D( tDiffuse, vUv ); if (any(isnan(texel)) || any(isinf(texel))) texel = vec4(0.0, 0.0, 0.0, 1.0); texel.rgb = min(texel.rgb, vec3(40.0));");
  composer.addPass(new RenderPass(scene, camera));
  // on a world that bakes, the air trembles: most over the ground far off, a little everywhere
  const shimmer = world.heat
    ? new ShaderPass({
        uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uHeat: { value: world.heat } },
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uHeat; varying vec2 vUv;
          void main() {
            float band = exp(-pow((vUv.y - 0.5) * 4.5, 2.0)) + 0.18;
            vec2 wave = vec2(sin(vUv.y * 170.0 - uTime * 7.0 + sin(vUv.x * 23.0 + uTime * 2.0) * 3.0), cos(vUv.x * 90.0 + uTime * 3.0 + vUv.y * 60.0));
            gl_FragColor = texture2D(tDiffuse, vUv + wave * 0.0022 * uHeat * band);
          }`,
      })
    : null;
  if (shimmer && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) composer.addPass(shimmer);
  composer.addPass(bloom);
  composer.addPass(output);
  if (world.vehicles && !back3d) {
    world.vehicles.forEach((v) => {
      const b = el("button", "", v.name);
      b.type = "button";
      b.addEventListener("click", () => {
        endTour();
        ride = ride === v ? null : v;
        for (const other of rides.children) other.classList.toggle("on", other === b && !!ride);
        lifts.hidden = !ride?.flies;
        jump.style.display = ride ? "none" : "";
        yaw = 0; // on a ride, dragging looks round it
        pitch = ride ? -0.12 : (spec.pitch ?? 0.04);
      });
      rides.append(b);
    });
    rides.style.display = "contents";
    right.prepend(rides, lifts);
  }
  let fovNow = 0;
  const lens = (want) => {
    const base = camera.aspect < 1 ? 76 : 62;
    if ((want ?? base) === fovNow) return;
    fovNow = want ?? base;
    camera.fov = fovNow;
    camera.updateProjectionMatrix();
  };

  // where a place asks for it (spec.spare): on a device that cannot keep up the picture is reckoned a little coarser, in steps, rather than that it jerks
  let usual = 16, frames = 0, tick = 0, coarse = 1;
  const spare = () => {
    const t = performance.now(), took = t - tick;
    tick = t;
    if (!spec.spare || back3d || took > 250) return;
    // (a view that is easy to draw again may ask for the full picture back: world.sharp = { ask: true })
    if (world.sharp?.ask && coarse < 1) { renderer.setPixelRatio(renderer.getPixelRatio() / coarse), (coarse = 1), (usual = 16), (frames = -90), (world.sharp.ask = false), resize(); return; }
    usual += (took - usual) * 0.04;
    if (++frames < 60 || usual < 26 || coarse < 0.72) return;
    (frames = 0), (coarse *= 0.88), renderer.setPixelRatio(renderer.getPixelRatio() * 0.88), resize();
  };
  const resize = () => {
    const w = view.clientWidth, h = view.clientHeight;
    renderer.setSize(w, h, false);
    composer?.setPixelRatio(renderer.getPixelRatio() * (phone ? 0.75 : 1));
    composer?.setSize(w, Math.max(1, h));
    fovNow = 0;
    camera.aspect = w / Math.max(1, h);
    camera.fov = camera.aspect < 1 ? 76 : 62;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(view);
  resize();

  // ---- the guided tour of a place one walks: the eye glides from mark to mark and each story is read there. Dragging the picture looks
  // round while it goes on; only walking oneself (the circle, the keys, a vehicle or the button) ends it
  let tour = null, toured = false, muted = false, gauge = null, glass = null, dial = null, lensKey = null;
  const guided = !spec.watch && !back3d && (world.marks?.length ?? 0) > 0 && !!tx.spots;
  const GUIDE = { en: ["▶ Tour", "✋ Walk myself"], de: ["▶ Führung", "✋ Selbst gehen"], ja: ["▶ ガイド", "✋ 自分で歩く"], bg: ["▶ Обиколка", "✋ Сам"] };
  const guide = el("button", "", "");
  guide.type = "button";
  guide.hidden = true;
  const guideLabel = () => (guide.textContent = (GUIDE[lingo] ?? GUIDE.en)[tour ? 1 : 0]);
  if (guided) right.prepend(guide);
  const endTour = () => {
    if (!tour) return;
    tour = null;
    stopReading();
    guideLabel();
    lens(undefined);
  };
  const startTour = () => {
    toured = true;
    tour = { i: -1, since: 0, spot: null };
    ride = null;
    lifts.hidden = true;
    jump.style.display = "";
    for (const b of rides.children) b.classList.toggle("on", false);
    // the tour is told aloud, unless the visitor switched the voice off here
    if (!muted && hasVoice(lingo)) (voiced = true), voiceLabel();
    guideLabel();
  };
  guide.addEventListener("click", () => (tour ? endTour() : startTour()));
  voice.addEventListener("click", () => (muted = !voiced));
  // where the eye stands for mark i: the place's own view of that stage, else a few steps before the mark, towards the landing spot
  const stand = (i) => {
    const own = spec.tourShots?.[i] ?? spec.shots?.[i + 1];
    if (own) return own;
    const m = world.marks[i], dx = m.x, dz = m.z - 4, d = Math.hypot(dx, dz) || 1;
    const back = camera.aspect < 1 ? 5.8 : 4.2; // (an upright picture is narrow: stand farther off, so that the things beside the mark are seen)
    return { x: m.x - (dx / d) * back, z: m.z - (dz / d) * back, yaw: Math.atan2(-dx, -dz), pitch: spec.pitch ?? -0.02 };
  };
  const lead = (dt) => {
    const next = () => {
      tour.i++;
      if (tour.i >= world.marks.length) {
        endTour();
        if (tale && !told) close_();
        return;
      }
      tour.spot = stand(tour.i);
      lookX = lookY = 0; // at the next mark one looks at its thing again
      tour.since = now;
      said = "";
      say(...tx.spots[tour.i]);
    };
    if (tour.i < 0) {
      // the words of the landing are read to their end before the first mark speaks: it would cut them off
      if (voiced ? isReading() && now < 40 : now < tx.landing.length * 0.065) return;
      next();
    }
    if (!tour) return;
    const to = tour.spot, k = calm ? 1 : 1 - Math.exp(-dt * 1.3);
    const far = Math.hypot(to.x - at.x, to.z - at.z), step = far ? Math.min(far * k, calm ? far : 7 * dt) / far : 0;
    [at.x, at.z] = world.keep(at.x + (to.x - at.x) * step, at.z + (to.z - at.z) * step);
    // what the visitor turned away with the finger stays turned until the next mark
    const stay = spec.linger?.[tour.i] ?? 0;
    // (where a picture is taken the eye holds still first, on the one who takes it)
    const still = world.photo?.mark === tour.i ? 14 : 0;
    const aim = to.yaw + lookX + (stay && !spec.tourShots?.[tour.i] ? Math.sin(Math.max(0, now - tour.since - still) * 0.3) * 0.55 : 0); // (a long stay looks round)
    yaw += Math.atan2(Math.sin(aim - yaw), Math.cos(aim - yaw)) * k;
    pitch += (THREE.MathUtils.clamp(to.pitch + lookY, -1.35, 1.35) - pitch) * k;
    lens(to.fov);
    world.marks.forEach((m, i) => (m.ring.material.opacity = i === tour.i ? 1 : 0.35));
    // on to the next one once the words were read to their end (or had time to be read)
    // (read aloud, the voice sets the pace and there is hardly a gap after it)
    const long = tx.spots[tour.i][1].length, read = now - tour.since, need = voiced ? Math.max(4, stay, long * 0.045) : Math.max(7, stay, long * 0.065);
    // (where the picture tells the rest by itself, the words make room once they were read)
    if (spec.hush?.[tour.i] && read > spec.hush[tour.i] && !(voiced && isReading())) card.hidden = true;
    if (read > need && (read > 45 || !(voiced && isReading()))) next();
  };

  // ---- a picture taken at one of the marks: the finder with its little crosses, the click, and the print
  let shoot = null;
  const click = () => {
    try {
      const audio = new AudioContext(), length = Math.round(audio.sampleRate * 0.16);
      const buffer = audio.createBuffer(1, length, audio.sampleRate), data = buffer.getChannelData(0);
      // the shutter opens and, a moment later, closes
      for (let i = 0; i < length; i++) {
        const t = i / audio.sampleRate;
        data[i] = (Math.random() * 2 - 1) * (Math.exp(-t * 160) + (t > 0.07 ? 0.7 * Math.exp(-(t - 0.07) * 120) : 0)) * 0.5;
      }
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      source.onended = () => audio.close();
      source.start();
    } catch {}
  };
  const print = (p) => {
    const keptRig = rig.position.clone(), keptAt = camera.position.clone(), kept = camera.rotation.clone(), fov = camera.fov;
    const gl = renderer.domElement, side = Math.min(gl.width, gl.height);
    p.hide?.(true);
    const boards = (world.marks ?? []).flatMap((m) => m.parts ?? []);
    boards.forEach((o) => (o.visible = false));
    rig.position.set(p.x, 0, p.z);
    camera.position.set(0, (world.ground?.(p.x, p.z) ?? 0) + p.eye, 0);
    camera.rotation.set(p.pitch, p.yaw, 0);
    camera.fov = p.fov;
    camera.updateProjectionMatrix();
    composer.render();
    // the camera on the Moon took square pictures
    const picture = el("canvas");
    picture.width = picture.height = 560;
    picture.getContext("2d").drawImage(gl, (gl.width - side) / 2, (gl.height - side) / 2, side, side, 0, 0, 560, 560);
    p.hide?.(false);
    boards.forEach((o) => (o.visible = true));
    rig.position.copy(keptRig);
    camera.position.copy(keptAt);
    camera.rotation.copy(kept);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    return picture;
  };
  const endPhoto = () => {
    shoot?.nodes.forEach((n) => n.remove());
    shoot = null;
  };
  const photograph = (dt, there) => {
    if (!there) return endPhoto();
    if (!shoot) shoot = { time: 0, nodes: [], step: 0 };
    shoot.time += dt;
    const add = (node) => (view.append(node), shoot.nodes.push(node), node);
    if (shoot.step === 0 && shoot.time > 4.5) (shoot.step = 1), add(el("div", "kl-finder"));
    else if (shoot.step === 1 && shoot.time > 6.5) {
      shoot.step = 2;
      shoot.nodes[0].remove();
      const paper = el("div", "kl-photo");
      paper.append(print(world.photo));
      add(el("div", "kl-flash"));
      add(paper);
      if (voiced) click();
    } else if (shoot.step === 2 && shoot.time > 16) (shoot.step = 3), shoot.nodes.forEach((n) => n.remove());
  };

  // ---- looking (drag), walking, jumping
  const LAND = spec.watch || calm || back3d ? 0.01 : spec.land ?? 6.5;
  let yaw = 0, pitch = 0, drag = null, stickId = null, sx = 0, sy = 0, vy = 0, hop = 0, jumpedUntil = 0, landing = 0, arrived = false;
  let running = true, last = performance.now() / 1000, now = 0, said = "", sayEnd = 0;
  let turned = shot?.yaw ?? 0, tilted = shot?.pitch ?? 0, lookX = 0, lookY = 0, since = 0, circling = false; // circling: a watched story whose eye flies round the thing it looks at
  // a watched world one can fly round (world.orbit): the drag goes to the world, two fingers or the wheel go nearer and farther
  // (the world may set the zoom back, and reads where on the picture one zoomed or tapped)
  const hand = { yaw: 0, pitch: 0, zoom: 1, point: null, tap: false, w: 1, h: 1 };
  let spread = 0, press = null;
  const fingers = new Map();
  const spot = (x, y) => {
    const box = renderer.domElement.getBoundingClientRect();
    Object.assign(hand, { point: { x: x - box.left, y: y - box.top }, w: box.width, h: box.height });
  };
  const nearer = (by, x, y) => (spot(x, y), (hand.zoom = THREE.MathUtils.clamp(hand.zoom * by, 0.45, 2.4)));
  const apart = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const lift_ = (e) => {
    // a short touch that did not move is a tap on what lies there
    if (press?.id === e.pointerId && e.type === "pointerup" && performance.now() - press.t < 500) spot(e.clientX, e.clientY), (hand.tap = true);
    press = null;
    fingers.delete(e.pointerId);
    spread = 0;
    if (drag?.id === e.pointerId) drag = null;
  };
  if (turnable) {
    renderer.domElement.addEventListener("wheel", (e) => (e.preventDefault(), nearer(Math.exp(e.deltaY * 0.001), e.clientX, e.clientY)), { passive: false });
    renderer.domElement.style.cursor = "grab";
  }
  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (turnable) {
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      press = fingers.size === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() } : null;
    }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    renderer.domElement.setPointerCapture(e.pointerId);
  });
  renderer.domElement.addEventListener("pointermove", (e) => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) press = null;
    if (fingers.size > 1) {
      const d = apart(), [a, b] = [...fingers.values()];
      if (spread && d) nearer(spread / d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      spread = d;
      return;
    }
    if (drag?.id !== e.pointerId || landing < 1) return;
    // a finger takes hold of the picture and pulls it; with the mouse one looks to where it moves (what one flies or turns round is taken hold of by both)
    const way = e.pointerType === "mouse" && !world.orbit && !circling && !back3d ? -0.005 : 0.005;
    yaw += (e.clientX - drag.x) * way;
    pitch = THREE.MathUtils.clamp(pitch + (e.clientY - drag.y) * way, -1.35, 1.35);
    lookX += (e.clientX - drag.x) * way;
    lookY += (e.clientY - drag.y) * way;
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  for (const type of ["pointerup", "pointercancel"]) renderer.domElement.addEventListener(type, lift_);
  const push = (e) => {
    const box = stick.getBoundingClientRect();
    let x = (e.clientX - box.left - box.width / 2) / 40, y = (e.clientY - box.top - box.height / 2) / 40;
    const d = Math.hypot(x, y);
    if (d > 1) (x /= d), (y /= d);
    sx = x;
    sy = y;
    knob.style.transform = `translate(${x * 32}px, ${y * 32}px)`;
  };
  stick.addEventListener("pointerdown", (e) => {
    endTour();
    stickId = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    push(e);
  });
  stick.addEventListener("pointermove", (e) => e.pointerId === stickId && push(e));
  for (const type of ["pointerup", "pointercancel"])
    stick.addEventListener(type, () => {
      stickId = null;
      sx = sy = 0;
      knob.style.transform = "";
    });
  const leap = () => {
    if (landing < 1 || hop > 0) return;
    vy = spec.push ?? 3; // the same push as a jump of 46 cm on the Earth (less where that would carry one off the body)
    jumpedUntil = now + Math.min(30, Math.max(6, (2 * vy) / (spec.simGravity ?? spec.gravity)));
  };
  jump.addEventListener("click", leap);
  const keys = new Set();
  const onKey = (ev) => {
    if (ev.key === "Escape") {
      ev.stopImmediatePropagation();
      shut();
      return;
    }
    const k = ev.key.toLowerCase();
    if (!["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k) || ev.target === slider) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    if (ev.type !== "keyup" && k !== " ") endTour();
    if (ev.type === "keyup") keys.delete(k);
    else if (k === " ") leap();
    else keys.add(k);
  };
  if (!back3d) {
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKey, true);
  }
  slider.addEventListener("input", () => world.time?.(slider.value / 1000));
  skip.addEventListener("click", () => (landing = 1));

  // before the story: where we are (the clock waits); after it: a closing thought, read aloud. Where reading is off it
  // stands for a few seconds in the line at the top instead, so that it is not lost
  const tale = back3d ? null : story(String(spec.id).replace(/^world-/, ""), spec.voice ?? "en");
  let waiting = false, told = false, closing = 0, pace = 1, held = 0, on = 0; // on: how long the picture of a story has run on past its clock
  let again = 0; // when a story that begins anew (spec.again, seconds after its last word) does so
  const introduce = () => {
    waiting = true;
    stopReading();
    if (voiced) readAloud(lingo, [tale.name, tale.where], null, true);
    view.append(storyCard(tale, () => ((waiting = false), stopReading(), (said = "")), () => voiced && isReading()));
  };
  const close_ = () => {
    told = true;
    closing = performance.now();
    if (spec.watch) waiting = true; // the last picture stays while it is said
    stopReading();
    words = ["", tale.outro];
    if (voiced) speak();
    card.replaceChildren(document.createTextNode(tale.outro));
    card.hidden = voiced;
  };
  const closed = () => {
    const passed = (performance.now() - closing) / 1000;
    if (voiced ? passed < 18 && (passed < 3 || isReading()) : passed < 7) return;
    closing = 0;
    card.hidden = true;
    if (spec.watch) waiting = false;
    if (spec.again) again = performance.now() / 1000 + spec.again;
  };

  const own = typeof spec.path === "function";
  const [P0, P1, P2] = own ? [null, null, spec.path(1)] : spec.path;
  const look = new THREE.Vector3(), at = P2.clone();
  const say = (title, text) => {
    // (a story one only watches is told once: afterwards the picture goes on without words)
    // nothing else is said while the flight names the place: it would cut that off and then come a second time
    if (waiting || closing || (told && spec.watch) || said === title + text) return;
    // a place one only watches: the next line waits until this one was read to its end
    if (spec.watch && voiced && !back3d && isReading()) return;
    said = title + text;
    words = title || text ? [title, text] : null;
    // about how long the voice needs for it (figures are long when spoken)
    sayEnd = performance.now() / 1000 + 1 + (title.length + text.length + 4 * (title + text).replace(/\D/g, "").length) / 11.5;
    if (voiced && !back3d) speak();
    card.replaceChildren(el("b", "", title), document.createTextNode(text));
    card.hidden = !text && !title;
  };
  const frame = () => {
    if (!running) return;
    requestAnimationFrame(frame);
    const t = performance.now() / 1000, dt = Math.min(0.05, t - last);
    last = t;
    if (!waiting) {
      // a brisk story runs on faster once a line has been read and the next is still a while away
      const at_ = now % (spec.period || 1), next = spec.brisk && voiced && !told && at_ > 3 && !isReading() ? (spec.story.find((s) => s[0] > at_)?.[0] ?? spec.period) - at_ : 0;
      // and where the voice needs longer than the picture, the picture goes a little slower, so that both reach the next line together
      const line = typeof spec.brisk === "number" && voiced && isReading() ? spec.story.find((s) => s[0] > at_)?.[0] : 0;
      const slow = line ? THREE.MathUtils.clamp((line - at_) / (Math.max(0.6, sayEnd - t) + 0.8), 0.45, 1) : 1;
      pace += ((next > 1 ? (spec.brisk === true ? 2.6 : spec.brisk) : slow) - pace) * Math.min(1, dt * 3);
      // a story one watches does not end while its last line is still being read: the picture holds there
      const hold = spec.watch && tale && !told && voiced && held < (spec.runsOn ? 45 : 20) && now + dt * pace > spec.period - 0.4 && isReading();
      if (hold) held += dt, (on += dt);
      else now += dt * pace;
      landing = Math.min(1, landing + dt / LAND);
    }
    if (closing) closed();
    if (again && t > again) (again = now = on = held = since = lookX = lookY = yaw = pitch = 0), (told = false), (said = ""), (words = null), (pace = 1);
    // while the closing words are read, a picture that can run on does not stand still
    if (closing && spec.runsOn) on += dt;
    if (tale && !told && spec.watch && !waiting && now > spec.period - 0.4) close_();
    stick.hidden = jump.hidden = clock.hidden = landing < 1;
    // a story that at some point lets the visitor drive (world.drivable): the circle appears, the keys work, the picture goes on
    if (spec.watch) {
      world.hush?.(muted);
      const reading = back3d ? "" : world.readout?.(lingo) ?? "", specks = back3d ? 0 : world.specks?.() ?? 0;
      if (world.readout) {
        if (!gauge) {
          gauge = document.createElement("div"), glass = document.createElement("div");
          gauge.style.cssText = "position:absolute;left:12px;bottom:56px;pointer-events:none;white-space:pre;font:600 13px/1.5 ui-monospace,monospace;color:#f4efe8;background:rgba(8,10,16,.55);border-left:2px solid #ffb070;border-radius:4px;padding:6px 10px";
          glass.style.cssText = "position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 55%,rgba(10,4,0,.42) 100%)";
          view.append(glass, gauge);
        }
        gauge.hidden = !reading;
        if (gauge.textContent !== reading) gauge.textContent = reading;
        const spots = [[18, 22, 9], [78, 14, 5], [66, 71, 12], [31, 83, 6], [88, 52, 8], [9, 61, 4], [47, 9, 6]].map(([x, y, r]) => `radial-gradient(circle at ${x}% ${y}%,rgba(214,170,130,${(specks * 0.5).toFixed(2)}) 0,rgba(214,170,130,${(specks * 0.22).toFixed(2)}) ${r}px,transparent ${r * 2.2}px)`);
        glass.style.background = `${specks > 0.01 ? spots.join(",") + "," : ""}radial-gradient(ellipse at center,transparent 55%,rgba(10,4,0,.42) 100%)`;
      }
    }
    // ... and a choice of cameras: one button that goes from one to the next
    if (spec.watch && world.view) {
      const eye = back3d ? null : world.view(lingo);
      if (eye && !lensKey) {
        lensKey = document.createElement("button");
        lensKey.type = "button";
        lensKey.style.cssText = "position:absolute;right:12px;bottom:134px;min-width:150px;min-height:44px;font:600 13px system-ui,sans-serif;color:#f4efe8;background:rgba(8,10,16,.62);border:1px solid rgba(255,176,112,.6);border-radius:10px;padding:8px 12px;cursor:pointer;touch-action:manipulation";
        // (the focus goes back to the page, so that space and arrows do not press it again)
        lensKey.addEventListener("click", () => (world.nextView(), lensKey.blur()));
        view.append(lensKey);
      }
      if (lensKey) {
        lensKey.hidden = !eye;
        if (eye && lensKey.textContent !== eye) lensKey.textContent = eye;
      }
    }
    // a scene may hand the visitor the time of day: a slider at the lower right
    if (spec.watch && world.mood) {
      const mood = back3d ? null : world.mood(lingo);
      if (mood && !dial) {
        dial = document.createElement("label");
        dial.style.cssText = "position:absolute;right:12px;bottom:64px;display:flex;flex-direction:column;gap:2px;align-items:stretch;width:150px;font:600 12px/1.4 system-ui,sans-serif;color:#f4efe8;background:rgba(8,10,16,.55);border-radius:10px;padding:6px 10px;touch-action:none";
        const name = document.createElement("span"), range = document.createElement("input");
        Object.assign(range, { type: "range", min: 0, max: 100, step: 1 });
        range.style.cssText = "width:100%;height:28px;accent-color:#ffb070;cursor:pointer";
        range.addEventListener("input", () => world.setMood(range.value / 100));
        // (the arrows belong to driving again as soon as the finger is off)
        range.addEventListener("change", () => range.blur());
        dial.append(name, range);
        view.append(dial);
      }
      if (dial) {
        dial.hidden = !mood;
        if (mood) {
          const [name, range] = dial.children;
          if (name.textContent !== mood.label) (name.textContent = mood.label), range.setAttribute("aria-label", mood.label);
          if (document.activeElement !== range) range.value = Math.round(mood.value * 100);
        }
      }
    }
    if (spec.watch && world.drive && !back3d) {
      const can = !!world.drivable?.();
      if (can && !stick.isConnected) view.append(stick);
      stick.hidden = !can;
      if (foot) foot.hidden = can; // (the line at the foot would lie across the circle)
      if (can) world.drive(dt, (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - sy, (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0) + sx);
    }
    skip.hidden = landing >= 1;
    let time = now;
    if (back3d && !spec.watch && shot) {
      // glide to the view of this stage, then sway a little; dragging looks round from there
      const first = !arrived, k = first || calm ? 1 : 1 - Math.exp(-dt * 1.4);
      arrived = true;
      at.x += (shot.x - at.x) * k;
      at.z += (shot.z - at.z) * k;
      turned += (shot.yaw - turned) * k;
      tilted += (shot.pitch - tilted) * k;
      const sway = calm ? 0 : Math.sin(now * 0.16) * 0.1;
      yaw = turned + sway + lookX;
      pitch = THREE.MathUtils.clamp(tilted + lookY, -1.35, 1.35);
      landing = 1;
      now = Math.max(now, 60); // no words of the landing
      lens(shot.fov);
    }
    if (spec.watch) {
      // the world moves the eye along its story; dragging looks round from there
      if (back3d && shot) time = shot.t + ((now - since) % shot.len);
      else time = spec.runsOn ? now + on : now;
      if (world.orbit) {
        hand.yaw = yaw;
        hand.pitch = pitch;
        world.watch(time, camera, rig, hand);
        (yaw = hand.yaw), (pitch = hand.pitch), (hand.tap = false), (hand.point = null);
      }
      else {
        aimed = false;
        world.watch(time, camera, rig);
        circling = aimed && !back3d && !world.seated?.();
        const hub = circling && world.pivot?.(); // (what one turns about need not stand in the middle of the picture)
        if (hub) target3.copy(hub);
        if (circling) flyRound();
        else {
          if (foot && !world.hint && !foot.dataset.look) (foot.textContent = LOOK[spec.voice ?? "en"] ?? LOOK.en), (foot.dataset.look = "1");
          // (from a seat: all the way round, but not down through one's own knees)
          if (world.seated?.()) pitch = THREE.MathUtils.clamp(pitch, -0.6, 0.85);
          // (inside a room that hangs askew, as a ship does in its orbit, one turns about the room's own edges: those of the
          // window ahead. About the world's upright the room would roll over while one looks round)
          if (world.level) camera.rotateY(yaw), camera.rotateX(pitch);
          else (camera.rotation.y += yaw), (camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x + pitch, -1.5, 1.5));
          world.turned?.(camera, yaw, pitch);
        }
      }
      // pictures that are reckoned from the place of the eye itself: only now does it stand where the hand has turned it
      if (world.draw) camera.updateMatrixWorld(), world.draw(time, camera);
      const at = now % spec.period;
      const line = [...spec.story].reverse().find((s) => at >= s[0]) ?? spec.story[0];
      if (!waiting) say(line[1], line[2]);
    } else if (landing < 1) {
      const u = 1 - Math.pow(1 - landing, 2.2), v = 1 - u;
      const g = landing * landing * (3 - 2 * landing); // (an own way starts and ends softly)
      if (own) rig.position.copy(spec.path(g));
      else rig.position.set(0, 0, 0).addScaledVector(P0, v * v).addScaledVector(P1, 2 * v * u).addScaledVector(P2, u * u);
      camera.position.set(0, EYE + (world.ground?.(rig.position.x, rig.position.z) ?? 0) * (own ? g ** 3 : u), 0);
      if (own) look.copy(spec.aim(g));
      else look.copy(spec.look[0]).lerp(spec.look[1], THREE.MathUtils.smoothstep(u, 0.55, 1));
      // the name boards stay away until one has arrived: one would fly through them
      for (const mark of world.marks ?? []) for (const part of mark.parts ?? []) part.visible = false;
      camera.lookAt(look);
      yaw = camera.rotation.y;
      pitch = camera.rotation.x;
      say(tx.title, tx.landing);
    } else {
      // just landed (also after "Skip"): look ahead
      if (!arrived) (arrived = true), (yaw = 0), (pitch = spec.pitch ?? 0.04), (now = Math.max(now, LAND));
      if (guided) {
        if (!toured) startTour();
        guide.hidden = false;
      }
      lens(back3d ? shot?.fov : tour?.spot?.fov);
      const ahead = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - sy;
      const side = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0) + sx;
      // while the closing words of a tour are read, the eye goes on looking round: the picture must not end before the voice
      if (closing && !tour && !ride && !spec.still) yaw += dt * 0.09; // (still: the last picture is the strongest, the eye stays on it)
      // the name boards would stand right in front of the driver or the flyer
      for (const mark of world.marks ?? []) for (const part of mark.parts ?? []) part.visible = !ride;
      if (ride) {
        // the stick steers the thing, the eye follows behind it; dragging looks round it
        const up = (keys.has("e") ? 1 : 0) - (keys.has("q") ? 1 : 0) + lift;
        ride.drive(dt, ahead, side, up);
        ride.eye(rig, camera, yaw, pitch, dt);
        say(ride.name, ride.hint);
        world.update?.(dt, now, rig);
        if (shimmer) shimmer.uniforms.uTime.value = now;
        composer.render();
        return;
      }
      if (tour && !waiting) lead(dt);
      const speed = (spec.speed ?? 3.2) * dt;
      [at.x, at.z] = world.keep(at.x + (-Math.sin(yaw) * ahead + Math.cos(yaw) * side) * speed, at.z + (-Math.cos(yaw) * ahead - Math.sin(yaw) * side) * speed);
      vy -= (spec.simGravity ?? spec.gravity) * dt;
      hop = Math.max(0, hop + vy * dt);
      if (hop === 0) vy = Math.max(0, vy);
      rig.position.copy(at);
      const step = ahead || side ? Math.abs(Math.sin(now * 7)) * 0.035 : 0;
      camera.position.set(0, EYE + (world.ground?.(at.x, at.z) ?? 0) + hop + step + (back3d ? (shot?.y ?? 0) : 0), 0);
      camera.rotation.set(pitch, yaw, 0);
      let spot = -1;
      if (!tour) world.marks.forEach((m, i) => {
        const near = Math.hypot(at.x - m.x, at.z - m.z) < (m.reach ?? 3.4);
        if (near) spot = i;
        m.ring.material.opacity = near ? 1 : 0.45 + 0.3 * Math.sin(now * 3 + i);
      });
      if (world.photo) photograph(dt, tour ? tour.i === world.photo.mark : spot === world.photo.mark);
      if (tour) {} // the tour tells its own words
      else if (now < jumpedUntil) say(tx.jump, tx.jumped);
      else if (spot >= 0) say(...tx.spots[spot]);
      else if (now < LAND + 12) say(tx.move, tx.note);
      else say("", "");
    }
    spare();
    world.update?.(dt, spec.watch ? time : now, rig);
    // (a place may show a thing only while the tour, or the visitor, is at its mark)
    world.telling?.(dt, tour ? tour.i : landing < 1 ? -1 : world.marks?.findIndex((m) => Math.hypot(rig.position.x - m.x, rig.position.z - m.z) < (m.reach ?? 3.4)), !!tour);
    if (shimmer) shimmer.uniforms.uTime.value = now;
    composer.render();
  };
  requestAnimationFrame(frame);
  if (tale) introduce();

  function shut() {
    if (!running) return;
    running = false;
    window.speechSynthesis?.removeEventListener("voiceschanged", voiceLabel);
    if (!back3d) stopReading();
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("keyup", onKey, true);
    ro.disconnect();
    stopMem();
    world.dispose?.();
    bloom.dispose();
    output.dispose();
    composer.dispose();
    target.dispose();
    // (every texture, also the ones in shaders and the ones several places share: one left over keeps the whole closed place in memory)
    freeModels([scene]);
    freeShared();
    scene.background?.dispose?.();
    scene.environment?.dispose?.();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.width = renderer.domElement.height = 1;
    root.remove();
    opts.onClose?.();
  }
  close.addEventListener("click", shut);
  back.addEventListener("click", shut);
  const setShot = (next) => ((shot = next), (since = now), (lookX = lookY = 0), spec.watch && ((yaw = pitch = 0), (hand.zoom = 1)));
  if (back3d && shot && !spec.watch) at.set(shot.x, 0, shot.z);
  return { root, setShot, close: shut, land: () => (landing = 1), goTo: (x, z, y = 0, p = -0.06) => (at.set(x, 0, z), (yaw = y), (pitch = p)), time: (v) => world.time?.(v) };
}
